"""Analyze raw startup texts with Gemini API (google-genai) and merge into frontend/public/data/startups.json."""

from __future__ import annotations

import argparse
import os
import threading
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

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
FALLBACK_MODELS = ("gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite")
VALID_REGIONS = {"uzbekistan", "central_asia", "emerging_local", "global"}
VALID_DEGREES = {"bakalavr", "magistratura"}
VALID_STAGES = {"idea_mvp", "launched", "growth", "unicorn"}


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
    website: str = Field(
        description="Startapning o‘z rasmiy sayti (yoki rasmiy ilova/Telegram-bot havolasi). Agar ma’lum bo‘lmasa bo‘sh satr — yangilik yoki katalog havolasini yozma."
    )
    founded_year: int = Field(description="Tashkil topgan yili (masalan 2022). Noma'lum bo‘lsa 2024.")
    clusters: list[str] = Field(
        description="ADTI 8 ta klasteridan mos keladigan 1-3 ta cluster_id ro‘yxati."
    )
    specialty_codes: list[str] = Field(
        description="Tanlangan klasterlarga mos aniq ADTI bakalavr/magistratura shifrlari (masalan ['60610100', '70610103'])."
    )
    degrees: list[str] = Field(
        description="['bakalavr'], ['magistratura'] yoki ['bakalavr', 'magistratura']."
    )
    tags: list[str] = Field(
        description="4-6 ta qisqa teg (panjara belgisiz va kichik harflarda, masalan: ['iot', 'avto', 'b2b', 'arzon_yechim'])."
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
        description="4. G‘oya: Shu modelni O‘zbekiston va mahalliy bozor sharoitida qanday qo‘llash mumkin? O‘zbek tilida aniq amaliy g‘oya."
    )
    stage: str = Field(
        default="launched",
        description="Bosqichi (faqat bittasi): 'idea_mvp' (g‘oya/MVP), 'launched' (ishga tushgan faol), 'growth' (o‘sish/investitsiya olgan), 'unicorn' ($1B+ gigant).",
    )
    funding_type: str = Field(
        default="",
        description="Mablag‘ manbasi agar matnda aniq bo‘lsa (masalan: 'Venchur fond', 'Akselerator', 'Grant', 'Bootstrapped'), aks holda bo‘sh satr.",
    )
    funding_amount: str = Field(
        default="",
        description="Jalb qilingan aniq investitsiya/grant summasi agar matnda yozilgan bo‘lsa (masalan: '$560 ming', '$5.5M Seed'), aks holda bo‘sh satr.",
    )
    raising_target: str = Field(
        default="",
        description="Hozir izlanayotgan investitsiya maqsadi agar e'lon qilingan bo‘lsa (masalan: '$100 ming'), aks holda bo‘sh satr.",
    )
    traction: str = Field(
        default="",
        description="Mijozlar, foydalanuvchilar yoki daromad ko‘rsatkichi agar matnda bo‘lsa (masalan: '97 000 foydalanuvchi'), aks holda bo‘sh satr.",
    )


class BatchStartupItem(StartupExtraction):
    """Single item inside a multi-startup Gemini extraction batch."""

    item_index: int = Field(description="Kiritilgan ro‘yxatdagi tartib raqami (1 dan boshlab).")


class BatchStartupExtraction(BaseModel):
    """Batch Gemini output schema for processing multiple raw items in one request."""

    results: list[BatchStartupItem]


def _build_system_instruction() -> str:
    """Create system instruction embedding the 8 ADTI clusters and specialty codes."""
    taxonomy_block = format_taxonomy_for_prompt()
    return (
        "Sen Andijon davlat texnika instituti (ADTI) Startaplar klubi uchun startaplarni "
        "tahlil qiluvchi Senior Startap Arxitektori va AI tahlilchisan.\n\n"
        "Vazifang:\n"
        "1. Berilgan xom matn haqiqiy startap/innovatsion loyiha haqida ekanini tekshir. "
        "Agar post dayjest yoki investitsiya ro‘yxati bo‘lib bir nechta startapni sanagan bo‘lsa, "
        "uni rad etma — ro‘yxatdagi har bir haqiqiy startapni alohida yozuv sifatida ajratib ol. "
        "Faqat tadbir e'loni, vakansiya, reklama yoki oddiy yangilik bo‘lsa `is_startup=false` qaytar.\n"
        "2. Haqiqiy startap bo‘lsa, barcha matnli maydonlarni ravon, tushunarli O‘ZBEK tilida yoz.\n"
        "3. `region` maydonini faqat quyidagi 4 qiymatdan biri sifatida tanla:\n"
        "   - `uzbekistan`: O‘zbekistondagi startaplar\n"
        "   - `central_asia`: Qozog‘iston, Qirg‘iziston, Tojikiston, Turkmaniston startaplari\n"
        "   - `emerging_local`: Hindiston, Turkiya, Indoneziya, Misr, Braziliya, Keniya kabi rivojlanayotgan davlatlardagi mahalliy muammoni arzon yechgan startaplar\n"
        "   - `global`: AQSh, Yevropa, Janubiy Koreya, Yaponiya va global miqyosdagi startaplar\n"
        "4. Quyidagi 8 ta ADTI klasteri va aniq mutaxassislik shifrlari asosida `clusters` va `specialty_codes` ni aniq tanla:\n\n"
        f"{taxonomy_block}\n\n"
        "5. Har bir startap uchun `andijan_adaptation` bo‘limida ADTI muhandislik, energetika, avtomobilsozlik, "
        "tekstil, kimyo, biotibbiyot yoki iqtisodiyot talabalari O‘zbekiston va mahalliy bozor sharoitida amalga oshira oladigan "
        "real, arzon va amaliy g‘oyani yoz.\n"
        "6. `website` maydoniga faqat startapning haqiqiy rasmiy sayti (yoki ilova/bot havolasi)ni yoz. "
        "Katalog (kunstartapi.uz, uzcombinator.uz, ycombinator.com/companies), yangilik maqolasi (the-tech.kz, techcrunch.com, wsj.com) "
        "yoki Telegram kanal postini `website` ga yozma; agar rasmiy sayt aniq bo‘lmasa bo‘sh satr (`\"\"`) qoldir."
    )


_NON_OFFICIAL_HOSTS = (
    "kunstartapi.uz",
    "uzcombinator.uz",
    "startupbase.uz",
    "startupgarage.uz",
    "the-tech.kz",
    "the-tech.media",
    "stanbase.tech",
    "techcrunch.com",
    "wsj.com",
    "fortune.com",
    "globenewswire.com",
    "techfundingnews.com",
    "news.crunchbase.com",
    "a16z.com",
    "youtube.com",
    "youtu.be",
    "spot.uz",
    "kun.uz",
    "kursiv.media",
)


def _is_official_product_url(url: str) -> bool:
    """Return True only when url looks like a startup's own website, repo, or bot."""
    cleaned = url.strip()
    if not cleaned.startswith(("http://", "https://")):
        return False
    parsed = urlparse(cleaned)
    host = parsed.netloc.lower()
    if not host or any(bad in host for bad in _NON_OFFICIAL_HOSTS):
        return False
    if "ycombinator.com" in host and "/companies/" in parsed.path.lower():
        return False
    if "producthunt.com" in host and "/posts/" in parsed.path.lower():
        return False
    # Reject Telegram channel/post links such as t.me/channel/123, allow dedicated product bots/apps
    if host == "t.me":
        parts = [p for p in parsed.path.split("/") if p]
        if len(parts) != 1 or not parts[0].lower().endswith("bot"):
            return False
    return True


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

    tags = list(
        dict.fromkeys(
            tag.lstrip("#").strip().replace(" ", "_").lower()
            for tag in extracted.tags
            if tag.strip()
        )
    )[:6]
    raw_official = str(raw_item.get("official_website", "")).strip()
    extracted_web = extracted.website.strip()
    website = ""
    if _is_official_product_url(extracted_web):
        website = extracted_web
    elif _is_official_product_url(raw_official):
        website = raw_official
    elif _is_official_product_url(str(raw_item.get("source_url", ""))):
        website = str(raw_item.get("source_url", "")).strip()
    year = extracted.founded_year if 1995 <= extracted.founded_year <= 2030 else datetime.now().year
    stage = extracted.stage.strip().lower()
    if stage not in VALID_STAGES:
        stage = "launched"

    record: dict[str, Any] = {
        "id": startup_id,
        "name": extracted.name.strip(),
        "tagline": extracted.tagline.strip(),
        "country": extracted.country.strip(),
        "country_flag": extracted.country_flag.strip() or "🌐",
        "region": region,
        "website": website,
        "founded_year": year,
        "stage": stage,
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
    for field_name in ("funding_type", "funding_amount", "raising_target", "traction"):
        val = str(getattr(extracted, field_name, "") or "").strip()
        if val:
            record[field_name] = val
    return record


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
        "title": "ADTI Startap Atlas",
        "institution": "Andijon davlat texnika instituti (ADTI) Startaplar klubi",
        "version": db.get("meta", {}).get("version", "1.0.0"),
        "updated_at": datetime.now(timezone.utc).date().isoformat(),
        "total_count": len(startups),
    }
    db["startups"] = startups
    save_json(OUTPUT_JSON, db)
    save_json(PROCESSED_INDEX, sorted(processed_urls))


HIGH_SIGNAL_CA_CHANNELS = {"thetechkz", "stanbasetech"}
HIGH_SIGNAL_TG_CHANNELS = {
    "startupbaseuz",
    "startup_choyxona",
    "startupchoyxona",
    "pivotuzbekistan",
    "startupbeaker",
    "startuplens",
    "yunikornuz",
    "startupgarage_uz",
    "startupper_uz",
    "startuptash",
    "uzcombinator",
    "umedschannel",
    "aica_org",
    "yoshlarventures",
    "unicornettas",
}


def _priority_score(item: dict[str, Any]) -> int:
    """Rank higher-signal startup directories ahead of generic news feeds."""
    source_name = str(item.get("source_name", ""))
    source_url = str(item.get("source_url", ""))
    channel = str(item.get("channel", "")).lower()

    if source_name in ("KunStartapi.uz", "UzCombinator.uz"):
        return 0
    if channel in HIGH_SIGNAL_CA_CHANNELS:
        return 1
    if source_name == "Y Combinator Emerging":
        return 2
    if channel in HIGH_SIGNAL_TG_CHANNELS:
        return 3
    if source_name in ("Y Combinator", "Y Combinator Engineering"):
        return 4
    if source_name in ("Product Hunt", "Hacker News Show HN"):
        return 5
    if "it-park.uz" in source_url and "/news" in source_url:
        return 7
    return 6


def _analyze_single_item(
    idx: int,
    total: int,
    item: dict[str, Any],
    api_key: str,
    thread_local: threading.local,
    system_instruction: str,
    schema: dict[str, Any],
    allowed_clusters: set[str],
    allowed_codes: set[str],
    model_chain: list[str],
    delay_seconds: float,
) -> tuple[int, str, dict[str, Any] | None, str, str]:
    """Call Gemini API for one raw item with automatic fallback and rate-limit retries."""
    client = getattr(thread_local, "client", None)
    if client is None:
        client = genai.Client(api_key=api_key, http_options={"timeout": 45000})
        thread_local.client = client

    source_url = item.get("source_url", "")
    prompt_text = (
        f"Manba turi: {item.get('source_type', 'unknown')}\n"
        f"Manba nomi: {item.get('source_name', 'unknown')}\n"
        f"Hudud ishorasi: {item.get('region_hint', 'unknown')}\n"
        f"Manba havolasi: {source_url}\n\n"
        f"Xom matn:\n{item.get('raw_text', '')}"
    )

    for attempt in range(len(model_chain) + 2):
        active_model = model_chain[min(attempt, len(model_chain) - 1)]
        try:
            interaction = client.interactions.create(
                model=active_model,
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
            if delay_seconds > 0:
                time.sleep(delay_seconds)
            return idx, source_url, record, parsed.rejection_reason, active_model
        except Exception as exc:
            msg = str(exc)
            if ("429" in msg or "RESOURCE_EXHAUSTED" in msg or "503" in msg) and attempt < len(model_chain) + 1:
                wait_sec = 2 if "503" in msg and attempt + 1 < len(model_chain) else 10 * (attempt + 1)
                time.sleep(wait_sec)
                continue
            return idx, source_url, None, f"API xato: {exc}", active_model

    return idx, source_url, None, "Urinishlar tugadi", model_chain[-1]


def _analyze_batch(
    batch_items: list[dict[str, Any]],
    client: genai.Client,
    system_instruction: str,
    batch_schema: dict[str, Any],
    allowed_clusters: set[str],
    allowed_codes: set[str],
    model_chain: list[str],
) -> tuple[list[tuple[str, dict[str, Any] | None, str]], str]:
    """Analyze up to batch_size items in a single Gemini structured output request."""
    blocks = []
    for pos, item in enumerate(batch_items, start=1):
        blocks.append(
            f"=== ITEM {pos} ===\n"
            f"Manba turi: {item.get('source_type', 'unknown')}\n"
            f"Manba nomi: {item.get('source_name', 'unknown')}\n"
            f"Hudud ishorasi: {item.get('region_hint', 'unknown')}\n"
            f"Manba havolasi: {item.get('source_url', '')}\n"
            f"Xom matn:\n{str(item.get('raw_text', ''))[:1600]}"
        )
    prompt_text = (
        f"Quyidagi {len(batch_items)} ta alohida xom yozuvni (ITEM 1 .. ITEM {len(batch_items)}) "
        "har birini mustaqil tahlil qilib, `results` ro‘yxatida mos `item_index` bilan qaytar:\n\n"
        + "\n\n".join(blocks)
    )

    for attempt in range(len(model_chain) + 2):
        active_model = model_chain[min(attempt, len(model_chain) - 1)]
        try:
            interaction = client.interactions.create(
                model=active_model,
                input=prompt_text,
                system_instruction=system_instruction,
                generation_config={"temperature": 0.2},
                response_format={
                    "type": "text",
                    "mime_type": "application/json",
                    "schema": batch_schema,
                },
                store=False,
            )
            parsed_batch = BatchStartupExtraction.model_validate_json(interaction.output_text or '{"results":[]}')
            by_idx: dict[int, list[BatchStartupItem]] = {}
            for entry in parsed_batch.results:
                by_idx.setdefault(entry.item_index, []).append(entry)
            outcomes: list[tuple[str, dict[str, Any] | None, str]] = []
            for pos, item in enumerate(batch_items, start=1):
                url = item.get("source_url", "")
                entries = by_idx.get(pos, [])
                if not entries:
                    outcomes.append((url, None, "Batch javobida topilmadi"))
                    continue
                for entry in entries:
                    record = _normalize_record(entry, item, allowed_clusters, allowed_codes)
                    outcomes.append((url, record, entry.rejection_reason))
            return outcomes, active_model
        except Exception as exc:
            msg = str(exc)
            if ("429" in msg or "RESOURCE_EXHAUSTED" in msg or "503" in msg or "timeout" in msg.lower()) and attempt < len(model_chain) + 1:
                wait_sec = 2 if "503" in msg and attempt + 1 < len(model_chain) else 8 * (attempt + 1)
                time.sleep(wait_sec)
                continue
            return [(item.get("source_url", ""), None, f"API xato: {exc}") for item in batch_items], active_model

    return [(item.get("source_url", ""), None, "Urinishlar tugadi") for item in batch_items], model_chain[-1]


def analyze_and_merge(
    input_files: list[Path],
    limit: int = 20,
    delay_seconds: float = 0.5,
    dry_run: bool = False,
    model: str = DEFAULT_MODEL,
    workers: int = 1,
    batch_size: int = 5,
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
    unprocessed = [
        item
        for item in candidates
        if item.get("raw_text") and item.get("source_url") not in processed_urls
    ]
    unprocessed.sort(key=_priority_score)
    pending = unprocessed[:limit]

    if not pending:
        print("[AI] Tahlil qilish uchun yangi xom yozuvlar topilmadi.")
        return 0

    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY .env faylida ko‘rsatilishi shart.")

    system_instruction = _build_system_instruction()
    schema = StartupExtraction.model_json_schema()
    allowed_clusters = valid_cluster_ids()
    allowed_codes = valid_specialty_codes()
    model_chain = [model] + [m for m in FALLBACK_MODELS if m != model]
    thread_local = threading.local()
    lock = threading.Lock()

    added_count = 0
    completed_count = 0

    if batch_size > 1:
        client = genai.Client(api_key=api_key, http_options={"timeout": 45000})
        batch_schema = BatchStartupExtraction.model_json_schema()
        print(f"[AI] {len(pending)} ta nomzod batch={batch_size} rejimida ({model}) tahlil qilinmoqda...")
        for start in range(0, len(pending), batch_size):
            chunk = pending[start : start + batch_size]
            outcomes, used_model = _analyze_batch(
                chunk,
                client,
                system_instruction,
                batch_schema,
                allowed_clusters,
                allowed_codes,
                model_chain,
            )
            for source_url, record, reason in outcomes:
                completed_count += 1
                if source_url and not reason.startswith("API xato:"):
                    processed_urls.add(source_url)
                if not record:
                    print(f"[AI] ({completed_count}/{len(pending)}) O‘tkazildi: {reason[:90]}")
                elif record["id"] in existing_ids or record["name"].lower() in existing_names:
                    print(f"[AI] ({completed_count}/{len(pending)}) Mavjud: {record['name']}")
                else:
                    startups.append(record)
                    existing_ids.add(record["id"])
                    existing_names.add(record["name"].lower())
                    added_count += 1
                    print(
                        f"[AI] ({completed_count}/{len(pending)}) [{used_model}] + {record['name']} "
                        f"[{record['region']}] {record['clusters']}"
                    )
            if not dry_run:
                _persist_progress(db, startups, processed_urls)
            if delay_seconds > 0 and start + batch_size < len(pending):
                time.sleep(delay_seconds)
    else:
        max_workers = max(1, workers)
        print(f"[AI] {len(pending)} ta nomzod {max_workers} ta oqimda ({model}) tahlil qilinmoqda...")

        with ThreadPoolExecutor(max_workers=max_workers) as executor:
            futures = [
                executor.submit(
                    _analyze_single_item,
                    idx,
                    len(pending),
                    item,
                    api_key,
                    thread_local,
                    system_instruction,
                    schema,
                    allowed_clusters,
                    allowed_codes,
                    model_chain,
                    delay_seconds,
                )
                for idx, item in enumerate(pending, start=1)
            ]

            for future in as_completed(futures):
                idx, source_url, record, reason, used_model = future.result()
                with lock:
                    completed_count += 1
                    if source_url and not reason.startswith("API xato:"):
                        processed_urls.add(source_url)

                    if not record:
                        print(f"[AI] ({completed_count}/{len(pending)}) O‘tkazildi: {reason[:90]}")
                    elif record["id"] in existing_ids or record["name"].lower() in existing_names:
                        print(f"[AI] ({completed_count}/{len(pending)}) Mavjud: {record['name']}")
                    else:
                        startups.append(record)
                        existing_ids.add(record["id"])
                        existing_names.add(record["name"].lower())
                        added_count += 1
                        print(
                            f"[AI] ({completed_count}/{len(pending)}) [{used_model}] + {record['name']} "
                            f"[{record['region']}] {record['clusters']}"
                        )

                    if not dry_run and completed_count % 10 == 0:
                        _persist_progress(db, startups, processed_urls)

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
    parser = argparse.ArgumentParser(description="ADTI Gemini Startup Analyzer")
    parser.add_argument("--seed-reset", action="store_true", help="Boshlang‘ich seed_startups.json dan bazani tiklash")
    parser.add_argument("--input", nargs="*", help="Maxsus xom JSON fayllar yo‘li")
    parser.add_argument("--limit", type=int, default=20, help="Bir martada tahlil qilinadigan maksimal xom yozuvlar")
    parser.add_argument("--delay", type=float, default=0.5, help="API so‘rovlari orasidagi kutish (soniya)")
    parser.add_argument("--workers", type=int, default=1, help="Parallel oqimlar soni")
    parser.add_argument("--batch-size", type=int, default=5, help="Bitta so‘rovda tahlil qilinadigan yozuvlar soni")
    parser.add_argument("--model", default=DEFAULT_MODEL, help="Gemini modeli nomi")
    parser.add_argument("--dry-run", action="store_true", help="Faylga yozmasdan sinovdan o‘tkazish")
    args = parser.parse_args()

    if args.seed_reset:
        reset_from_seed()
        return

    default_inputs = [RAW_DIR / "web_raw.json", RAW_DIR / "telegram_raw.json"]
    input_paths = [Path(p) for p in args.input] if args.input else default_inputs
    analyze_and_merge(
        input_files=input_paths,
        limit=args.limit,
        delay_seconds=args.delay,
        dry_run=args.dry_run,
        model=args.model,
        workers=args.workers,
        batch_size=args.batch_size,
    )


if __name__ == "__main__":
    main()
