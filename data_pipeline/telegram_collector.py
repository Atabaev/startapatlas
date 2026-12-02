"""Collect startup-related posts safely from public Telegram channels/groups using Telethon."""

from __future__ import annotations

import argparse
import asyncio
import os
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from telethon import TelegramClient
from telethon.errors import FloodWaitError

from config import RAW_DIR, merge_raw_items

TELEGRAM_RAW_FILE = RAW_DIR / "telegram_raw.json"


def _extract_urls(text: str) -> list[str]:
    """Extract http/https URLs from message text."""
    return [token.rstrip(".,);]") for token in text.split() if token.startswith(("http://", "https://"))]


async def collect_from_channels(
    channels: list[str],
    limit: int = 30,
    delay_seconds: float = 2.5,
    since_days: int = 90,
    output_path: Path = TELEGRAM_RAW_FILE,
) -> int:
    """Connect via Telethon and gather text posts with safe rate-limit delays."""
    load_dotenv()
    api_id_raw = os.getenv("TELEGRAM_API_ID", "").strip()
    api_hash = os.getenv("TELEGRAM_API_HASH", "").strip()
    session_name = os.getenv("TELEGRAM_SESSION_NAME", "astiedu_collector").strip()

    if not api_id_raw or not api_hash:
        raise RuntimeError(
            "TELEGRAM_API_ID va TELEGRAM_API_HASH .env faylida ko‘rsatilishi shart."
        )

    api_id = int(api_id_raw)
    cutoff = datetime.now(timezone.utc) - timedelta(days=since_days)
    collected: list[dict[str, Any]] = []

    async with TelegramClient(session_name, api_id, api_hash) as client:
        for channel in channels:
            clean_channel = channel.strip().lstrip("@")
            if not clean_channel:
                continue
            print(f"[Telegram] Kanal o‘qilmoqda: @{clean_channel}")
            try:
                entity = await client.get_entity(clean_channel)
                channel_title = getattr(entity, "title", clean_channel)

                async for msg in client.iter_messages(entity, limit=limit):
                    if msg.date and msg.date.replace(tzinfo=timezone.utc) < cutoff:
                        break
                    text = (msg.message or "").strip()
                    if len(text) < 80:
                        await asyncio.sleep(delay_seconds * 0.4)
                        continue

                    post_url = f"https://t.me/{clean_channel}/{msg.id}"
                    collected.append(
                        {
                            "source_type": "telegram",
                            "source_name": channel_title,
                            "channel": clean_channel,
                            "source_url": post_url,
                            "published_at": msg.date.isoformat() if msg.date else None,
                            "urls": _extract_urls(text),
                            "raw_text": text,
                            "collected_at": datetime.now(timezone.utc).isoformat(),
                        }
                    )
                    # Xavfsiz kechikish: Telegram FloodWait blokidan saqlanish uchun
                    await asyncio.sleep(delay_seconds)

                await asyncio.sleep(delay_seconds * 1.5)
            except FloodWaitError as exc:
                wait_for = exc.seconds + 5
                print(f"[Telegram] FloodWait: {wait_for} soniya kutilmoqda...")
                await asyncio.sleep(wait_for)
            except Exception as exc:
                print(f"[Telegram] @{clean_channel} xatosi: {exc}")

    _, added = merge_raw_items(output_path, collected)
    print(f"[Telegram] Yakunlandi: {len(collected)} post ko‘rildi, {added} ta yangi post saqlandi -> {output_path}")
    return added


def main() -> None:
    """CLI entry point for Telegram collector."""
    load_dotenv()
    default_channels = os.getenv("TELEGRAM_CHANNELS", "startupbaseuz,itpark_uz,astanahub")
    default_limit = int(os.getenv("TELEGRAM_LIMIT_PER_CHANNEL", "30"))
    default_delay = float(os.getenv("TELEGRAM_DELAY_SECONDS", "2.5"))

    parser = argparse.ArgumentParser(description="ASTIEDU Telegram startup collector")
    parser.add_argument("--channels", default=default_channels, help="Vergul bilan ajratilgan kanallar")
    parser.add_argument("--limit", type=int, default=default_limit, help="Har bir kanaldan maksimal postlar")
    parser.add_argument("--delay", type=float, default=default_delay, help="Postlar orasidagi kutish (soniya)")
    parser.add_argument("--since-days", type=int, default=90, help="Oxirgi necha kunlik postlarni olish")
    args = parser.parse_args()

    channel_list = [c.strip() for c in args.channels.split(",") if c.strip()]
    asyncio.run(
        collect_from_channels(
            channels=channel_list,
            limit=args.limit,
            delay_seconds=args.delay,
            since_days=args.since_days,
        )
    )


if __name__ == "__main__":
    main()
