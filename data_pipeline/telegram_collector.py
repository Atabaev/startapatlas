"""Collect startup-related posts safely from Telegram channels and chat-folder (addlist) links using Telethon."""

from __future__ import annotations

import argparse
import asyncio
import os
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from telethon import TelegramClient
from telethon.errors import FloodWaitError
from telethon.tl.functions.chatlists import CheckChatlistInviteRequest

from config import ENV_FILE, PIPELINE_DIR, RAW_DIR, merge_raw_items

TELEGRAM_RAW_FILE = RAW_DIR / "telegram_raw.json"


def _extract_urls(text: str) -> list[str]:
    """Extract http/https URLs from message text."""
    return [token.rstrip(".,);]") for token in text.split() if token.startswith(("http://", "https://"))]


def _parse_folder_slug(folder_input: str) -> str:
    """Extract the slug from a t.me/addlist/<slug> or tg://addlist?slug=<slug> link."""
    text = folder_input.strip()
    match = re.search(r"(?:addlist/|slug=)([A-Za-z0-9_-]+)", text)
    return match.group(1) if match else text


def _normalize_channel_ref(channel: str) -> str:
    """Normalize @channel or https://t.me/channel into a Telethon username."""
    text = channel.strip()
    match = re.search(r"t\.me/([A-Za-z0-9_]+)", text)
    if match:
        return match.group(1)
    return text.lstrip("@")


async def _resolve_folder_entities(client: TelegramClient, folder_urls: list[str]) -> list[Any]:
    """Resolve Telegram addlist folder links into channel/chat entities."""
    entities: list[Any] = []
    seen_ids: set[int] = set()
    usernames: list[str] = []

    for raw_url in folder_urls:
        slug = _parse_folder_slug(raw_url)
        if not slug:
            continue
        print(f"[Telegram] Papka (addlist) tekshirilmoqda: {slug}")
        try:
            invite = await client(CheckChatlistInviteRequest(slug=slug))
            chats = getattr(invite, "chats", []) or []
            for chat in chats:
                chat_id = getattr(chat, "id", None)
                if chat_id and chat_id in seen_ids:
                    continue
                if chat_id:
                    seen_ids.add(chat_id)
                entities.append(chat)
                username = getattr(chat, "username", None)
                title = getattr(chat, "title", str(chat_id))
                if username:
                    usernames.append(username)
                    print(f"  - @{username} ({title})")
                else:
                    print(f"  - [id:{chat_id}] {title}")
        except Exception as exc:
            print(f"[Telegram] Papkani o‘qishda xatolik ({slug}): {exc}")

    if usernames:
        print("\n[Telegram] .env uchun kanallar ro‘yxati (nusxa olish mumkin):")
        print(",".join(usernames))
        print()
    return entities


async def collect_from_channels(
    channels: list[str],
    folder_urls: list[str] | None = None,
    limit: int = 30,
    delay_seconds: float = 2.5,
    since_days: int = 90,
    list_only: bool = False,
    output_path: Path = TELEGRAM_RAW_FILE,
) -> int:
    """Connect via Telethon and gather text posts with safe rate-limit delays."""
    load_dotenv(ENV_FILE)
    api_id_raw = os.getenv("TELEGRAM_API_ID", "").strip()
    api_hash = os.getenv("TELEGRAM_API_HASH", "").strip()
    session_raw = os.getenv("TELEGRAM_SESSION_NAME", "astiedu_collector").strip()
    session_path = str((PIPELINE_DIR / session_raw) if not Path(session_raw).is_absolute() else Path(session_raw))

    if not api_id_raw or not api_hash:
        raise RuntimeError(
            "TELEGRAM_API_ID va TELEGRAM_API_HASH .env faylida ko‘rsatilishi shart."
        )

    api_id = int(api_id_raw)
    cutoff = datetime.now(timezone.utc) - timedelta(days=since_days)
    collected: list[dict[str, Any]] = []

    async with TelegramClient(session_path, api_id, api_hash) as client:
        targets: list[Any] = []
        seen_ids: set[int] = set()

        if folder_urls:
            folder_entities = await _resolve_folder_entities(client, folder_urls)
            for ent in folder_entities:
                ent_id = getattr(ent, "id", None)
                if ent_id:
                    seen_ids.add(ent_id)
                targets.append(ent)

        if list_only:
            return 0

        for channel in channels:
            clean_channel = _normalize_channel_ref(channel)
            if not clean_channel:
                continue
            try:
                entity = await client.get_entity(clean_channel)
                ent_id = getattr(entity, "id", None)
                if ent_id and ent_id in seen_ids:
                    continue
                if ent_id:
                    seen_ids.add(ent_id)
                targets.append(entity)
            except Exception as exc:
                print(f"[Telegram] @{clean_channel} topilmadi: {exc}")

        for entity in targets:
            username = getattr(entity, "username", None)
            channel_id = getattr(entity, "id", "unknown")
            channel_label = f"@{username}" if username else f"id:{channel_id}"
            channel_title = getattr(entity, "title", channel_label)
            print(f"[Telegram] Kanal o‘qilmoqda: {channel_label} ({channel_title})")

            try:
                fetched_in_channel = 0
                async for msg in client.iter_messages(entity, limit=limit):
                    fetched_in_channel += 1
                    if fetched_in_channel % 100 == 0:
                        await asyncio.sleep(delay_seconds)
                    if msg.date and msg.date.replace(tzinfo=timezone.utc) < cutoff:
                        break
                    text = (msg.message or "").strip()
                    if len(text) < 80:
                        continue

                    post_url = (
                        f"https://t.me/{username}/{msg.id}"
                        if username
                        else f"https://t.me/c/{channel_id}/{msg.id}"
                    )
                    collected.append(
                        {
                            "source_type": "telegram",
                            "source_name": channel_title,
                            "channel": username or str(channel_id),
                            "source_url": post_url,
                            "published_at": msg.date.isoformat() if msg.date else None,
                            "urls": _extract_urls(text),
                            "raw_text": text,
                            "collected_at": datetime.now(timezone.utc).isoformat(),
                        }
                    )
                    await asyncio.sleep(0.05)

                # Kanallar orasida xavfsiz kechikish (FloodWait blokidan saqlanish)
                await asyncio.sleep(delay_seconds)
            except FloodWaitError as exc:
                wait_for = exc.seconds + 5
                print(f"[Telegram] FloodWait: {wait_for} soniya kutilmoqda...")
                await asyncio.sleep(wait_for)
            except Exception as exc:
                print(f"[Telegram] {channel_label} xatosi: {exc}")

    _, added = merge_raw_items(output_path, collected)
    print(f"[Telegram] Yakunlandi: {len(collected)} post ko‘rildi, {added} ta yangi post saqlandi -> {output_path}")
    return added


def main() -> None:
    """CLI entry point for Telegram collector."""
    load_dotenv(ENV_FILE)
    default_channels = os.getenv("TELEGRAM_CHANNELS", "")
    default_folder_url = os.getenv("TELEGRAM_FOLDER_URL", "")
    default_limit = int(os.getenv("TELEGRAM_LIMIT_PER_CHANNEL", "30"))
    default_delay = float(os.getenv("TELEGRAM_DELAY_SECONDS", "2.5"))

    parser = argparse.ArgumentParser(description="ASTIEDU Telegram startup collector")
    parser.add_argument("--channels", default=default_channels, help="Vergul bilan ajratilgan kanallar")
    parser.add_argument(
        "--folder-url",
        default=default_folder_url,
        help="Telegram addlist papka havolasi (masalan https://t.me/addlist/...)",
    )
    parser.add_argument(
        "--list-folder",
        action="store_true",
        help="Faqat papkadagi kanallar nomini chiqarish (post yig‘masdan)",
    )
    parser.add_argument("--limit", type=int, default=default_limit, help="Har bir kanaldan maksimal postlar")
    parser.add_argument("--delay", type=float, default=default_delay, help="Postlar orasidagi kutish (soniya)")
    parser.add_argument("--since-days", type=int, default=90, help="Oxirgi necha kunlik postlarni olish")
    args = parser.parse_args()

    channel_list = [c.strip() for c in args.channels.split(",") if c.strip()]
    folder_list = [f.strip() for f in args.folder_url.split(",") if f.strip()]
    if not channel_list and not folder_list:
        channel_list = ["startupbaseuz", "itpark_uz", "astanahub"]

    asyncio.run(
        collect_from_channels(
            channels=channel_list,
            folder_urls=folder_list,
            limit=args.limit,
            delay_seconds=args.delay,
            since_days=args.since_days,
            list_only=args.list_folder,
        )
    )


if __name__ == "__main__":
    main()
