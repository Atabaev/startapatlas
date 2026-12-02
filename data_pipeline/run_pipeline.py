"""End-to-end orchestrator for collecting and analyzing startups into frontend/public/data/startups.json."""

from __future__ import annotations

import argparse
import asyncio
import os

from dotenv import load_dotenv

from ai_analyzer import analyze_and_merge
from config import ENV_FILE, RAW_DIR
from telegram_collector import collect_from_channels
from web_collector import collect_web_sources


def main() -> None:
    """Run selected collectors followed by Gemini AI analysis."""
    load_dotenv(ENV_FILE)
    parser = argparse.ArgumentParser(description="ASTIEDU Startap Ensiklopediyasi Data Pipeline")
    parser.add_argument("--skip-telegram", action="store_true", help="Telegram yig‘ishni o‘tkazib yuborish")
    parser.add_argument("--skip-web", action="store_true", help="Veb kataloglardan yig‘ishni o‘tkazib yuborish")
    parser.add_argument("--analyze-only", action="store_true", help="Faqat mavjud xom fayllarni Gemini bilan tahlil qilish")
    parser.add_argument("--limit", type=int, default=20, help="Gemini orqali tahlil qilinadigan maksimal elementlar")
    parser.add_argument("--dry-run", action="store_true", help="startups.json ni o‘zgartirmasdan sinash")
    args = parser.parse_args()

    if not args.analyze_only:
        if not args.skip_telegram:
            channels = [
                c.strip()
                for c in os.getenv("TELEGRAM_CHANNELS", "").split(",")
                if c.strip()
            ]
            folder_urls = [
                f.strip()
                for f in os.getenv("TELEGRAM_FOLDER_URL", "").split(",")
                if f.strip()
            ]
            if not channels and not folder_urls:
                channels = ["startupbaseuz", "itpark_uz", "astanahub"]
            tg_limit = int(os.getenv("TELEGRAM_LIMIT_PER_CHANNEL", "30"))
            tg_delay = float(os.getenv("TELEGRAM_DELAY_SECONDS", "2.5"))
            asyncio.run(
                collect_from_channels(
                    channels=channels,
                    folder_urls=folder_urls,
                    limit=tg_limit,
                    delay_seconds=tg_delay,
                )
            )

        if not args.skip_web:
            asyncio.run(collect_web_sources(max_per_source=15))

    analyze_and_merge(
        input_files=[RAW_DIR / "telegram_raw.json", RAW_DIR / "web_raw.json"],
        limit=args.limit,
        dry_run=args.dry_run,
    )


if __name__ == "__main__":
    main()
