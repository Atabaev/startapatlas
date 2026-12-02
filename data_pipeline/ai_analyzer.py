"""Analyze raw startup texts with Gemini API (google-genai) and merge into frontend/public/data/startups.json."""

from __future__ import annotations

import argparse
import os
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from google import genai
from pydantic import BaseModel, Field

from config import (
    ENV_FILE,
    OUTPUT_JSON,
    PROCESSED_INDEX,
    RAW_DIR,
    SEED_JSON,
    ensure_dirs,
    format_taxonomy_for_prompt,
    load_json,
    save_json,
    slugify,
    valid_cluster_ids,
    valid_specialty_codes,
)

DEFAULT_MODEL = "gemini-3.8-flash"
VALID_REGIONS = {"uzbekistan", "central_asia", "emerging_local", "global"}
VALID_DEGREES = {"bakalavr", "magistratura"}


class StartupExtraction(BaseModel):
    """Structured Gemini output schema for filtering and enriching a raw startup post."""

    is_startup: bool = Field(
        description="True faqat matn haqiqiy startap, texnologik mahsulot yoki biznes loyihasi haqida bo‘lsa; tadbir e'loni, vakansiya, reklama yoki oddiy yangilik bo‘lsa False."
    )
    rejection_reason: str = Field(
        description="Agar is_startup False bo‘lsa qisqa sababi, aks holda bo‘sh satr."
    )
    name: str = Field(description="Startapning rasmiy nomi.")
    tagline: str = Field(description="O‘zbek tilida 1 jumlalik aniq tavsif.")
    country: str = Field(description="Davlati (o‘zbek tilida, masalan: O‘zbekiston, Qozog‘iston, Hindiston, AQSh).")
    country_flag: str = Field(description="Davlat bayrog‘i emojisi, masalan 🇺🇿, 🇰🇿, 🇮🇳, 🇺🇸.")
    region: str = Field(
        description="Faqat bittasi: 'uzbekistan', 'central_asia', 'emerging_local' yoki 'global'."
    )
    website: str = Field(description="Rasmiy sayti yoki manba havolasi.")
    founded_year: int = Field(description="Tashkil topgan yili (masalan 2022). Noma'lum bo‘lsa 2024.")
    clusters: list[str] = Field(
        description="ASTIEDU 8 ta klasteridan mos keladigan 1-3 ta cluster_id ro‘yxati."
    )
    specialty_codes: list[str] = Field(
        description="Tanlangan klasterlarga mos aniq ASTIEDU bakalavr/magistratura shifrlari (masalan ['60610100', '70610103'])."
    )
    degrees: list[str] = Field(
        description="['bakalavr'], ['magistratura'] yoki ['bakalavr', 'magistratura']."
    )
    tags: list[str] = Field(
        description="4-6 ta qisqa teg (panjara belgisiz, masalan: ['IoT', 'avto', 'B2B', 'arzon_yechim'])."
    )
    problem: str = Field(
        description="1. Muammo (Problem): Qanday og‘riqli muammo bor edi? O‘zbek tilida 2-4 jumla."
    )
    customer_discovery: str = Field(
        description="2. Muammoni qanday topishgan? (Customer Discovery): Asoschilar bu muammoni qayerda va qanday payqashgan? O‘zbek tilida 2-4 jumla."
    )
    solution: str = Field(
        description="3. Yechim va Qanday ishlaydi: Oddiy va tushunarli tilda texnik/biznes mexanizmi. O‘zbek tilida 2-4 jumla."
    )
    andijan_adaptation: str = Field(
        description="4. ASTIEDU talabasi uchun Andijoncha moslashtirish g‘oyasi: Shu modelni Andijon yoki O‘zbekiston sharoitida qanday qo‘llash mumkin? O‘zbek tilida aniq amaliy g‘oya."
    )


def _build_system_instruction() -> str:
    """Create system instruction embedding the 8 ASTIEDU clusters and specialty codes."""
    taxonomy_block = format_taxonomy_for_prompt()
    return (
        "Sen Andijon davlat texnika instituti (ASTIEDU) Startap klubi uchun startaplarni "
        "tahlil qiluvchi Senior Startap Arxitektori va AI tahlilchisan.\n\n"
        "Vazifang:\n"
        "1. Berilgan xom matn haqiqiy startap/innovatsion loyiha haqida ekanini tekshir. "
        "Oddiy tadbir e'loni, grant e'loni, vakansiya yoki umumiy yangilik bo‘lsa `is_startup=false` qaytar.\n"
        "2. Haqiqiy startap bo‘lsa, barcha matnli maydonlarni ravon, tushunarli O‘ZBEK tilida yoz.\n"
        "3. `region` maydonini faqat quyidagi 4 qiymatdan biri sifatida tanla:\n"
        "   - `uzbekistan`: O‘zbekistondagi startaplar\n"
        "   - `central_asia`: Qozog‘iston, Qirg‘iziston, Tojikiston, Turkmaniston startaplari\n"
        "   - `emerging_local`: Hindiston, Turkiya, Indoneziya, Misr, Braziliya, Keniya kabi rivojlanayotgan davlatlardagi mahalliy muammoni arzon yechgan startaplar\n"
        "   - `global`: AQSh, Yevropa, Janubiy Koreya, Yaponiya va global miqyosdagi startaplar\n"
        "4. Quyidagi 8 ta ASTIEDU klasteri va aniq mutaxassislik shifrlari asosida `clusters` va `specialty_codes` ni aniq tanla:\n\n"
        f"{taxonomy_block}\n\n"
        "5. Har bir startap uchun `andijan_adaptation` bo‘limida ASTIEDU muhandislik, energetika, avtomobilsozlik, "
        "tekstil, kimyo, biotibbiyot yoki iqtisodiyot talabalari Andijon/Farg‘ona vodiysi sharoitida amalga oshira oladigan "
        "real, arzon va amaliy g‘oyani yoz."
    )


def _normalize_record(
    extracted: StartupExtraction,
    raw_item: dict[str, Any],
    allowed_clusters: set[str],
    allowed_codes: set[str],
) -> dict[str, Any] | None:
    """Validate and convert Gemini extraction into the canonical startups.json record."""
    if not extracted.is_startup or not extracted.name.strip():
        return None

    region = extracted.region.strip().lower()
    if region not in VALID_REGIONS:
        hint = str(raw_item.get("region_hint", "global")).lower()
        region = hint if hint in VALID_REGIONS else "global"

    clusters = [c for c in extracted.clusters if c in allowed_clusters]
    if not clusters:
        clusters = ["it_ai"]

    codes = [code.strip() for code in extracted.specialty_codes if code.strip() in allowed_codes]
    degrees = [d.strip().lower() for d in extracted.degrees if d.strip().lower() in VALID_DEGREES]
    if not degrees:
        degrees = ["bakalavr"]

    region_prefix = {
        "uzbekistan": "uz",
        "central_asia": "ca",
        "emerging_local": "el",
        "global": "gl",
    }[region]
    startup_id = f"{region_prefix}-{slugify(extracted.name)}"

    tags = [tag.lstrip("#").strip().replace(" ", "_") for tag in extracted.tags if tag.strip()][:6]
    website = extracted.website.strip() or raw_item.get("source_url", "")
    year = extracted.founded_year if 1995 <= extracted.founded_year <= 2030 else datetime.now().year

    return {
        "id": startup_id,
        "name": extracted.name.strip(),
        "tagline": extracted.tagline.strip(),
        "country": extracted.country.strip(),
        "country_flag": extracted.country_flag.strip() or "🌐",
        "region": region,
        "website": website,
        "founded_year": year,
        "clusters": clusters,
        "specialty_codes": codes,
        "degrees": degrees,
        "tags": tags,
        "problem": extracted.problem.strip(),
        "customer_discovery": extracted.customer_discovery.strip(),
        "solution": extracted.solution.strip(),
        "andijan_adaptation": extracted.andijan_adaptation.strip(),
        "source": {
            "type": raw_item.get("source_type", "web"),
            "name": raw_item.get("source_name", "Collector"),
            "url": raw_item.get("source_url", website),
        },
        "added_at": datetime.now(timezone.utc).date().isoformat(),
    }


def _load_raw_candidates(input_files: list[Path]) -> list[dict[str, Any]]:
    """Load raw items from Telegram and Web raw JSON files."""
    candidates: list[dict[str, Any]] = []
    for path in input_files:
        data = load_json(path, default=[])
        if isinstance(data, list):
            candidates.extend(data)
    return candidates


def _persist_progress(
    db: dict[str, Any],
    startups: list[dict[str, Any]],
    processed_urls: set[str],
) -> None:
    """Save current startups database and processed URL index to disk."""
    db["meta"] = {
        "title": "ASTIEDU Startap Ensiklopediyasi",
        "institution": "Andijon davlat texnika instituti (ASTIEDU) Startap klubi",
        "version": db.get("meta", {}).get("version", "1.0.0"),
        "updated_at": datetime.now(timezone.utc).date().isoformat(),
        "total_count": len(startups),
    }
    db["startups"] = startups
    save_json(OUTPUT_JSON, db)
    save_json(PROCESSED_INDEX, sorted(processed_urls))


def analyze_and_merge(
    input_files: list[Path],
    limit: int = 20,
    delay_seconds: float = 1.0,
    dry_run: bool = False,
    model: str = DEFAULT_MODEL,
) -> int:
    """Filter and analyze raw items with Gemini API and append valid startups to startups.json."""
    load_dotenv(ENV_FILE)
    ensure_dirs()

    if not OUTPUT_JSON.exists() and SEED_JSON.exists():
        seed_data = load_json(SEED_JSON)
        save_json(OUTPUT_JSON, seed_data)

    db = load_json(OUTPUT_JSON, default={"meta": {}, "startups": []})
    startups: list[dict[str, Any]] = db.get("startups", [])
    existing_ids = {s.get("id") for s in startups}
    existing_names = {s.get("name", "").strip().lower() for s in startups}
    processed_urls: set[str] = set(load_json(PROCESSED_INDEX, default=[]) or [])

    candidates = _load_raw_candidates(input_files)
    pending = [
        item
        for item in candidates
        if item.get("raw_text") and item.get("source_url") not in processed_urls
    ][:limit]

    if not pending:
        print("[AI] Tahlil qilish uchun yangi xom yozuvlar topilmadi.")
        return 0

    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY .env faylida ko‘rsatilishi shart.")

    client = genai.Client(api_key=api_key)
    system_instruction = _build_system_instruction()
    schema = StartupExtraction.model_json_schema()
    allowed_clusters = valid_cluster_ids()
    allowed_codes = valid_specialty_codes()

    added_count = 0
    for idx, item in enumerate(pending, start=1):
        source_url = item.get("source_url", "")
        prompt_text = (
            f"Manba turi: {item.get('source_type', 'unknown')}\n"
            f"Manba nomi: {item.get('source_name', 'unknown')}\n"
            f"Hudud ishorasi: {item.get('region_hint', 'unknown')}\n"
            f"Manba havolasi: {source_url}\n\n"
            f"Xom matn:\n{item.get('raw_text', '')}"
        )
        print(f"[AI] ({idx}/{len(pending)}) Tahlil qilinmoqda: {source_url or 'noma‘lum manba'}")

        for attempt in range(3):
            try:
                interaction = client.interactions.create(
                    model=model,
                    input=prompt_text,
                    system_instruction=system_instruction,
                    generation_config={"temperature": 0.2},
                    response_format={
                        "type": "text",
                        "mime_type": "application/json",
                        "schema": schema,
                    },
                    store=False,
                )
                parsed = StartupExtraction.model_validate_json(interaction.output_text or "{}")
                record = _normalize_record(parsed, item, allowed_clusters, allowed_codes)

                if source_url:
                    processed_urls.add(source_url)

                if not record:
                    print(f"  -> O‘tkazib yuborildi (startap emas): {parsed.rejection_reason}")
                elif record["id"] in existing_ids or record["name"].lower() in existing_names:
                    print(f"  -> Allaqachon bazada mavjud: {record['name']}")
                else:
                    startups.append(record)
                    existing_ids.add(record["id"])
                    existing_names.add(record["name"].lower())
                    added_count += 1
                    print(f"  -> Qo‘shildi: {record['name']} [{record['region']}] {record['clusters']}")
                break
            except Exception as exc:
                msg = str(exc)
                if ("429" in msg or "RESOURCE_EXHAUSTED" in msg or "503" in msg) and attempt < 2:
                    wait_sec = 20 * (attempt + 1)
                    print(f"  -> Limit/vaqtinchalik xato, {wait_sec} soniya kutilmoqda...")
                    time.sleep(wait_sec)
                    continue
                print(f"  -> Gemini tahlil xatosi: {exc}")
                break

        if not dry_run and idx % 5 == 0:
            _persist_progress(db, startups, processed_urls)

        if idx < len(pending):
            time.sleep(delay_seconds)

    if not dry_run:
        _persist_progress(db, startups, processed_urls)
        print(f"[AI] Saqlandi: +{added_count} ta yangi startap (jami {len(startups)} ta) -> {OUTPUT_JSON}")
    else:
        print(f"[AI] Dry-run yakunlandi: {added_count} ta yangi startap topildi (faylga yozilmadi).")

    return added_count


def reset_from_seed() -> None:
    """Restore frontend/public/data/startups.json from seed_startups.json."""
    seed = load_json(SEED_JSON)
    if not seed:
        raise FileNotFoundError(f"Seed fayli topilmadi: {SEED_JSON}")
    save_json(OUTPUT_JSON, seed)
    print(f"[Seed] Baza boshlang‘ich holatga tiklandi ({len(seed.get('startups', []))} ta startap) -> {OUTPUT_JSON}")


def main() -> None:
    """CLI entry point for AI analyzer."""
    parser = argparse.ArgumentParser(description="ASTIEDU Gemini Startup Analyzer")
    parser.add_argument("--seed-reset", action="store_true", help="Boshlang‘ich seed_startups.json dan bazani tiklash")
    parser.add_argument("--input", nargs="*", help="Maxsus xom JSON fayllar yo‘li")
    parser.add_argument("--limit", type=int, default=20, help="Bir martada tahlil qilinadigan maksimal xom yozuvlar")
    parser.add_argument("--delay", type=float, default=1.0, help="API so‘rovlari orasidagi kutish (soniya)")
    parser.add_argument("--model", default=DEFAULT_MODEL, help="Gemini modeli nomi")
    parser.add_argument("--dry-run", action="store_true", help="Faylga yozmasdan sinovdan o‘tkazish")
    args = parser.parse_args()

    if args.seed_reset:
        reset_from_seed()
        return

    default_inputs = [RAW_DIR / "telegram_raw.json", RAW_DIR / "web_raw.json"]
    input_paths = [Path(p) for p in args.input] if args.input else default_inputs
    analyze_and_merge(
        input_files=input_paths,
        limit=args.limit,
        delay_seconds=args.delay,
        dry_run=args.dry_run,
        model=args.model,
    )


if __name__ == "__main__":
    main()
