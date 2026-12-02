"""Shared configuration and taxonomy helpers for the ASTIEDU data pipeline."""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

PIPELINE_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = PIPELINE_DIR.parent
RAW_DIR = PIPELINE_DIR / "raw"
SEED_JSON = PIPELINE_DIR / "seed_startups.json"
OUTPUT_JSON = PROJECT_ROOT / "frontend" / "public" / "data" / "startups.json"
TAXONOMY_JSON = PROJECT_ROOT / "frontend" / "src" / "data" / "taxonomy.json"
PROCESSED_INDEX = RAW_DIR / "processed_sources.json"


def ensure_dirs() -> None:
    """Create raw and output directories if they do not exist."""
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT_JSON.parent.mkdir(parents=True, exist_ok=True)


def load_json(path: Path, default: Any = None) -> Any:
    """Load JSON file safely, returning default when missing."""
    if not path.exists():
        return default
    with path.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def save_json(path: Path, payload: Any) -> None:
    """Write JSON payload with UTF-8 encoding and readable indentation."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as fh:
        json.dump(payload, fh, ensure_ascii=False, indent=2)
        fh.write("\n")


def slugify(text: str) -> str:
    """Create a URL-safe lowercase slug."""
    cleaned = re.sub(r"[^a-zA-Z0-9]+", "-", text.strip().lower()).strip("-")
    return cleaned or "startup"


def load_taxonomy() -> dict[str, Any]:
    """Load the single-source-of-truth ASTIEDU taxonomy."""
    data = load_json(TAXONOMY_JSON)
    if not data:
        raise FileNotFoundError(f"Taxonomy file not found: {TAXONOMY_JSON}")
    return data


def valid_cluster_ids() -> set[str]:
    """Return valid ASTIEDU cluster identifiers."""
    taxonomy = load_taxonomy()
    return {c["id"] for c in taxonomy["clusters"]}


def valid_specialty_codes() -> set[str]:
    """Return all valid bachelor and master specialty codes."""
    taxonomy = load_taxonomy()
    codes: set[str] = set()
    for cluster in taxonomy["clusters"]:
        for level in ("bakalavr", "magistratura"):
            for major in cluster["majors"].get(level, []):
                codes.update(major.get("codes", []))
    return codes


def format_taxonomy_for_prompt() -> str:
    """Format the 8 ASTIEDU clusters and specialty codes for Gemini system instructions."""
    taxonomy = load_taxonomy()
    lines: list[str] = []
    for cluster in taxonomy["clusters"]:
        lines.append(f"{cluster['number']}. cluster_id='{cluster['id']}' — {cluster['name']}:")
        for level in ("bakalavr", "magistratura"):
            majors = cluster["majors"].get(level, [])
            if not majors:
                continue
            major_str = "; ".join(
                f"{m['name']} ({', '.join(m['codes'])})" for m in majors
            )
            lines.append(f"   - {level.capitalize()}: {major_str}")
    return "\n".join(lines)


def merge_raw_items(path: Path, new_items: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], int]:
    """Append deduplicated raw collector items to a JSON file and return (all_items, added_count)."""
    ensure_dirs()
    existing: list[dict[str, Any]] = load_json(path, default=[]) or []
    seen_urls = {item.get("source_url") for item in existing if item.get("source_url")}
    added = 0
    for item in new_items:
        url = item.get("source_url")
        if url and url in seen_urls:
            continue
        if url:
            seen_urls.add(url)
        existing.append(item)
        added += 1
    save_json(path, existing)
    return existing, added
