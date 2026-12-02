"""Collect startup descriptions from StartupBase.uz, Astana Hub, IT Park, Product Hunt, YC, and custom URLs."""

from __future__ import annotations

import argparse
import asyncio
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urljoin

import httpx
from bs4 import BeautifulSoup

from config import RAW_DIR, merge_raw_items

WEB_RAW_FILE = RAW_DIR / "web_raw.json"

DEFAULT_HEADERS = {
    "User-Agent": "ASTIEDU-StartupAtlas-Collector/1.0 (+https://github.com/astiedu-startup-club)"
}


def _clean_text(text: str) -> str:
    """Collapse excessive whitespace into clean readable text."""
    return " ".join(text.split())


async def _fetch_text(client: httpx.AsyncClient, url: str) -> str | None:
    """Fetch URL body safely with error handling."""
    try:
        response = await client.get(url, follow_redirects=True, timeout=20.0)
        response.raise_for_status()
        return response.text
    except Exception as exc:
        print(f"[Web] Yuklashda xatolik ({url}): {exc}")
        return None


def _parse_html_cards(
    html: str,
    base_url: str,
    source_name: str,
    region_hint: str,
    max_items: int,
) -> list[dict[str, Any]]:
    """Extract startup-like cards/articles from public HTML directories."""
    soup = BeautifulSoup(html, "html.parser")
    items: list[dict[str, Any]] = []
    seen_links: set[str] = set()

    selectors = [
        "article",
        "[class*='startup']",
        "[class*='project']",
        "[class*='card']",
        "a[href*='startup']",
        "a[href*='project']",
    ]
    candidates = soup.select(", ".join(selectors))

    for node in candidates:
        if len(items) >= max_items:
            break
        text = _clean_text(node.get_text(" ", strip=True))
        if len(text) < 40:
            continue

        link_el = node if node.name == "a" else node.find("a", href=True)
        href = link_el["href"] if link_el and link_el.has_attr("href") else base_url
        full_url = urljoin(base_url, href)
        if full_url in seen_links:
            continue
        seen_links.add(full_url)

        items.append(
            {
                "source_type": "web",
                "source_name": source_name,
                "region_hint": region_hint,
                "source_url": full_url,
                "raw_text": text[:2500],
                "collected_at": datetime.now(timezone.utc).isoformat(),
            }
        )
    return items


def _parse_rss_or_atom(
    xml_text: str,
    source_name: str,
    region_hint: str,
    max_items: int,
) -> list[dict[str, Any]]:
    """Parse RSS 2.0 or Atom feeds such as Product Hunt feed."""
    items: list[dict[str, Any]] = []
    try:
        root = ET.fromstring(xml_text)
    except ET.ParseError as exc:
        print(f"[Web] XML/RSS tahlil xatosi ({source_name}): {exc}")
        return items

    # Atom (<entry>) va RSS (<item>) teglarini bir xil qayta ishlash
    entries = root.findall(".//{http://www.w3.org/2005/Atom}entry") or root.findall(".//item")
    for entry in entries[:max_items]:
        title_el = entry.find("{http://www.w3.org/2005/Atom}title")
        if title_el is None:
            title_el = entry.find("title")
        title = _clean_text(title_el.text or "") if title_el is not None else ""

        link = ""
        atom_link = entry.find("{http://www.w3.org/2005/Atom}link")
        if atom_link is not None and atom_link.attrib.get("href"):
            link = atom_link.attrib["href"]
        else:
            rss_link = entry.find("link")
            if rss_link is not None and rss_link.text:
                link = rss_link.text.strip()

        summary_el = (
            entry.find("{http://www.w3.org/2005/Atom}content")
            or entry.find("{http://www.w3.org/2005/Atom}summary")
            or entry.find("description")
        )
        summary_html = summary_el.text or "" if summary_el is not None else ""
        summary_text = _clean_text(BeautifulSoup(summary_html, "html.parser").get_text(" ", strip=True))

        combined = f"{title}. {summary_text}".strip()
        if len(combined) < 30 or not link:
            continue

        items.append(
            {
                "source_type": "web",
                "source_name": source_name,
                "region_hint": region_hint,
                "source_url": link,
                "raw_text": combined[:2500],
                "collected_at": datetime.now(timezone.utc).isoformat(),
            }
        )
    return items


async def collect_yc_companies(
    client: httpx.AsyncClient,
    max_items: int,
) -> list[dict[str, Any]]:
    """Collect public Y Combinator directory entries via public OSS JSON mirror or HTML fallback."""
    yc_oss_url = "https://yc-oss.github.io/api/companies/top.json"
    items: list[dict[str, Any]] = []
    try:
        resp = await client.get(yc_oss_url, timeout=20.0)
        if resp.status_code == 200:
            data = resp.json()
            for company in data[:max_items]:
                name = company.get("name", "")
                one_liner = company.get("one_liner", "")
                long_desc = company.get("long_description", "")
                website = company.get("website") or company.get("url") or ""
                if not name or not (one_liner or long_desc):
                    continue
                items.append(
                    {
                        "source_type": "web",
                        "source_name": "Y Combinator",
                        "region_hint": "global",
                        "source_url": website or f"https://www.ycombinator.com/companies/{company.get('slug', '')}",
                        "raw_text": (
                            f"Name: {name}\n"
                            f"Website: {website}\n"
                            f"Tags: {', '.join(company.get('tags', []))}\n"
                            f"One-liner: {one_liner}\n"
                            f"Description: {long_desc}"
                        )[:2500],
                        "collected_at": datetime.now(timezone.utc).isoformat(),
                    }
                )
            return items
    except Exception as exc:
        print(f"[Web] YC JSON yuklashda xatolik: {exc}")

    html = await _fetch_text(client, "https://www.ycombinator.com/companies")
    if html:
        return _parse_html_cards(html, "https://www.ycombinator.com", "Y Combinator", "global", max_items)
    return items


async def collect_web_sources(
    max_per_source: int = 15,
    extra_urls: list[str] | None = None,
    delay_seconds: float = 1.5,
    output_path: Path = WEB_RAW_FILE,
) -> int:
    """Gather startup postings from StartupBase.uz, Astana Hub, IT Park, Product Hunt, and YC."""
    sources = [
        ("StartupBase.uz", "https://startupbase.uz/oz/startups", "uzbekistan", "html"),
        ("IT Park Uzbekistan", "https://it-park.uz/uz/itpark/news", "uzbekistan", "html"),
        ("Astana Hub", "https://astanahub.com/en/project/", "central_asia", "html"),
        ("Product Hunt", "https://www.producthunt.com/feed", "global", "feed"),
    ]
    if extra_urls:
        for idx, custom_url in enumerate(extra_urls, start=1):
            sources.append((f"Custom Source #{idx}", custom_url, "emerging_local", "html"))

    collected: list[dict[str, Any]] = []
    async with httpx.AsyncClient(headers=DEFAULT_HEADERS) as client:
        for name, url, region_hint, mode in sources:
            print(f"[Web] Manba tekshirilmoqda: {name} ({url})")
            body = await _fetch_text(client, url)
            if body:
                if mode == "feed":
                    parsed = _parse_rss_or_atom(body, name, region_hint, max_per_source)
                else:
                    parsed = _parse_html_cards(body, url, name, region_hint, max_per_source)
                print(f"[Web] {name}: {len(parsed)} ta nomzod topildi")
                collected.extend(parsed)
            await asyncio.sleep(delay_seconds)

        print("[Web] Manba tekshirilmoqda: Y Combinator")
        yc_items = await collect_yc_companies(client, max_per_source)
        print(f"[Web] Y Combinator: {len(yc_items)} ta nomzod topildi")
        collected.extend(yc_items)

    _, added = merge_raw_items(output_path, collected)
    print(f"[Web] Yakunlandi: jami {len(collected)} nomzod, {added} ta yangi yozuv saqlandi -> {output_path}")
    return added


def main() -> None:
    """CLI entry point for Web collector."""
    parser = argparse.ArgumentParser(description="ASTIEDU Web startup collector")
    parser.add_argument("--limit", type=int, default=15, help="Har bir manbadan maksimal yozuvlar soni")
    parser.add_argument("--delay", type=float, default=1.5, help="So‘rovlar orasidagi kutish (soniya)")
    parser.add_argument("--urls", nargs="*", default=[], help="Qo‘shimcha katalog URL manzillari")
    args = parser.parse_args()

    asyncio.run(
        collect_web_sources(
            max_per_source=args.limit,
            extra_urls=args.urls,
            delay_seconds=args.delay,
        )
    )


if __name__ == "__main__":
    main()
