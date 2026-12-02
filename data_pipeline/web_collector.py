"""Collect startup descriptions from KunStartapi.uz, StartupBase.uz, Astana Hub, IT Park, YC, Product Hunt, and Show HN."""

from __future__ import annotations

import argparse
import asyncio
import re
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urljoin, urlparse

import httpx
from bs4 import BeautifulSoup

from config import RAW_DIR, merge_raw_items

WEB_RAW_FILE = RAW_DIR / "web_raw.json"

DEFAULT_HEADERS = {
    "User-Agent": "ASTI-StartupAtlas-Collector/1.0 (+https://github.com/Atabaev/startapatlas)"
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

        summary_el = entry.find("{http://www.w3.org/2005/Atom}content")
        if summary_el is None:
            summary_el = entry.find("{http://www.w3.org/2005/Atom}summary")
        if summary_el is None:
            summary_el = entry.find("description")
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


def _extract_official_links(
    soup: BeautifulSoup,
    source_domain: str,
) -> tuple[str, list[str]]:
    """Extract the startup's real official URL and secondary links before stripping HTML."""
    social_hosts = (
        "instagram.com",
        "facebook.com",
        "fb.com",
        "linkedin.com",
        "x.com",
        "twitter.com",
        "youtube.com",
        "youtu.be",
        "tiktok.com",
    )
    directory_social_markers = ("uzcombinator", "kunstartapi", "startupbase")

    candidates: list[tuple[str, str]] = []
    seen_urls: set[str] = set()
    for anchor in soup.find_all("a", href=True):
        href = str(anchor.get("href", "")).strip()
        if not href.startswith(("http://", "https://")):
            continue
        parsed = urlparse(href)
        host = parsed.netloc.lower()
        if not host or source_domain in host:
            continue
        if any(marker in href.lower() for marker in directory_social_markers):
            continue
        if href in seen_urls:
            continue
        seen_urls.add(href)
        label = _clean_text(anchor.get_text(" ", strip=True)).lower()
        candidates.append((label, href))

    official = ""
    for label, href in candidates:
        host = urlparse(href).netloc.lower()
        is_social = any(s in host for s in social_hosts) or "t.me" in host
        if any(k in label for k in ("saytga", "sayt", "website", "official")) and not is_social:
            official = href
            break

    if not official:
        for _label, href in candidates:
            host = urlparse(href).netloc.lower()
            is_social_or_store = any(s in host for s in social_hosts) or any(
                k in host for k in ("t.me", "play.google.com", "apps.apple.com")
            )
            if not is_social_or_store:
                official = href
                break

    if not official:
        for _label, href in candidates:
            if "play.google.com" in href or "apps.apple.com" in href or (
                "t.me/" in href and href.lower().endswith("bot")
            ):
                official = href
                break

    return official, [href for _label, href in candidates]


async def collect_uzcombinator(
    client: httpx.AsyncClient,
    max_items: int,
    delay_seconds: float,
) -> list[dict[str, Any]]:
    """Collect Uzbek startup detail pages listed in uzcombinator.uz sitemap."""
    sitemap_xml = await _fetch_text(client, "https://uzcombinator.uz/sitemap.xml")
    if not sitemap_xml:
        return []

    urls = re.findall(r"<loc>(https://uzcombinator\.uz/startup-directory/[^<]+)</loc>", sitemap_xml)
    startup_urls = [u for u in dict.fromkeys(urls) if "/jobs/" not in u][:max_items]
    items: list[dict[str, Any]] = []

    for idx, url in enumerate(startup_urls, start=1):
        html = await _fetch_text(client, url)
        if html:
            soup = BeautifulSoup(html, "html.parser")
            official_url, all_links = _extract_official_links(soup, "uzcombinator.uz")
            for tag in soup(["script", "style", "nav", "footer"]):
                tag.decompose()
            text = _clean_text(soup.get_text(" ", strip=True))
            if len(text) >= 80:
                prefix = f"Official Website: {official_url}\n" if official_url else ""
                links_line = f"\nExternal Links: {', '.join(all_links[:5])}" if all_links else ""
                items.append(
                    {
                        "source_type": "web",
                        "source_name": "UzCombinator.uz",
                        "region_hint": "uzbekistan",
                        "source_url": url,
                        "official_website": official_url,
                        "raw_text": f"{prefix}{text[:3300]}{links_line}"[:3500],
                        "collected_at": datetime.now(timezone.utc).isoformat(),
                    }
                )
        if idx < len(startup_urls):
            await asyncio.sleep(min(delay_seconds, 0.3))

    return items


async def collect_kunstartapi(
    client: httpx.AsyncClient,
    max_items: int,
    delay_seconds: float,
) -> list[dict[str, Any]]:
    """Collect Uzbek startup detail pages listed in kunstartapi.uz sitemap."""
    sitemap_xml = await _fetch_text(client, "https://kunstartapi.uz/sitemap.xml")
    if not sitemap_xml:
        return []

    urls = re.findall(r"<loc>(https://kunstartapi\.uz/startups/[^<]+)</loc>", sitemap_xml)
    unique_urls = list(dict.fromkeys(urls))[:max_items]
    items: list[dict[str, Any]] = []

    for idx, url in enumerate(unique_urls, start=1):
        html = await _fetch_text(client, url)
        if html:
            soup = BeautifulSoup(html, "html.parser")
            official_url, all_links = _extract_official_links(soup, "kunstartapi.uz")
            for tag in soup(["script", "style", "nav", "footer"]):
                tag.decompose()
            text = _clean_text(soup.get_text(" ", strip=True))
            if len(text) >= 80:
                prefix = f"Official Website: {official_url}\n" if official_url else ""
                links_line = f"\nExternal Links: {', '.join(all_links[:5])}" if all_links else ""
                items.append(
                    {
                        "source_type": "web",
                        "source_name": "KunStartapi.uz",
                        "region_hint": "uzbekistan",
                        "source_url": url,
                        "official_website": official_url,
                        "raw_text": f"{prefix}{text[:2800]}{links_line}"[:3000],
                        "collected_at": datetime.now(timezone.utc).isoformat(),
                    }
                )
        if idx < len(unique_urls):
            await asyncio.sleep(min(delay_seconds, 0.6))

    return items


async def collect_yc_companies(
    client: httpx.AsyncClient,
    max_items: int,
) -> list[dict[str, Any]]:
    """Collect global Y Combinator startups from public all.json (with top.json fallback)."""
    items: list[dict[str, Any]] = []
    for endpoint in (
        "https://yc-oss.github.io/api/companies/all.json",
        "https://yc-oss.github.io/api/companies/top.json",
    ):
        try:
            resp = await client.get(endpoint, timeout=30.0)
            if resp.status_code != 200:
                continue
            data = resp.json()
            for company in data:
                if len(items) >= max_items:
                    break
                name = (company.get("name") or "").strip()
                one_liner = (company.get("one_liner") or "").strip()
                long_desc = (company.get("long_description") or "").strip()
                website = (company.get("website") or company.get("url") or "").strip()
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
                            f"Country/Regions: {', '.join(company.get('regions', []))}\n"
                            f"Batch: {company.get('batch', '')}\n"
                            f"Industry: {company.get('industry', '')} / {company.get('subindustry', '')}\n"
                            f"Website: {website}\n"
                            f"Tags: {', '.join(company.get('tags', []))}\n"
                            f"One-liner: {one_liner}\n"
                            f"Description: {long_desc}"
                        )[:2500],
                        "collected_at": datetime.now(timezone.utc).isoformat(),
                    }
                )
            if items:
                return items
        except Exception as exc:
            print(f"[Web] YC JSON yuklashda xatolik ({endpoint}): {exc}")

    return items


EMERGING_REGION_KEYWORDS = {
    "india",
    "turkey",
    "türkiye",
    "indonesia",
    "egypt",
    "brazil",
    "nigeria",
    "kenya",
    "pakistan",
    "bangladesh",
    "vietnam",
    "mexico",
    "colombia",
    "kazakhstan",
    "uzbekistan",
    "kyrgyzstan",
    "tajikistan",
    "middle east and north africa",
    "latin america",
    "south asia",
    "southeast asia",
    "africa",
}


async def collect_yc_emerging(
    client: httpx.AsyncClient,
    max_items: int,
) -> list[dict[str, Any]]:
    """Collect Y Combinator startups from emerging markets & Central Asia."""
    items: list[dict[str, Any]] = []
    try:
        resp = await client.get("https://yc-oss.github.io/api/companies/all.json", timeout=30.0)
        if resp.status_code != 200:
            return items
        for company in resp.json():
            if len(items) >= max_items:
                break
            regions = [str(r).lower() for r in company.get("regions", [])]
            location = str(company.get("all_locations", "")).lower()
            combined_loc = " ".join(regions) + " " + location
            if not any(kw in combined_loc for kw in EMERGING_REGION_KEYWORDS):
                continue

            name = (company.get("name") or "").strip()
            one_liner = (company.get("one_liner") or "").strip()
            long_desc = (company.get("long_description") or "").strip()
            website = (company.get("website") or company.get("url") or "").strip()
            if not name or not (one_liner or long_desc):
                continue

            region_hint = (
                "central_asia"
                if any(ca in combined_loc for ca in ("kazakhstan", "kyrgyzstan", "tajikistan"))
                else "uzbekistan"
                if "uzbekistan" in combined_loc
                else "emerging_local"
            )
            items.append(
                {
                    "source_type": "web",
                    "source_name": "Y Combinator Emerging",
                    "region_hint": region_hint,
                    "source_url": website or f"https://www.ycombinator.com/companies/{company.get('slug', '')}",
                    "raw_text": (
                        f"Name: {name}\n"
                        f"Country/Regions: {', '.join(company.get('regions', []))} | {company.get('all_locations', '')}\n"
                        f"Industry: {company.get('industry', '')} / {company.get('subindustry', '')}\n"
                        f"Website: {website}\n"
                        f"Tags: {', '.join(company.get('tags', []))}\n"
                        f"One-liner: {one_liner}\n"
                        f"Description: {long_desc}"
                    )[:2500],
                    "collected_at": datetime.now(timezone.utc).isoformat(),
                }
            )
    except Exception as exc:
        print(f"[Web] YC Emerging yuklashda xatolik: {exc}")
    return items


async def collect_hackernews_show_hn(
    client: httpx.AsyncClient,
    max_items: int,
) -> list[dict[str, Any]]:
    """Collect global maker startups from Hacker News Show HN public Algolia API."""
    hits_limit = min(max(max_items, 1), 100)
    url = f"https://hn.algolia.com/api/v1/search?tags=show_hn&hitsPerPage={hits_limit}"
    items: list[dict[str, Any]] = []
    try:
        resp = await client.get(url, timeout=20.0)
        resp.raise_for_status()
        hits = resp.json().get("hits", [])
        for hit in hits[:max_items]:
            title = (hit.get("title") or "").strip()
            story_text = _clean_text(
                BeautifulSoup(hit.get("story_text") or "", "html.parser").get_text(" ", strip=True)
            )
            item_url = (hit.get("url") or f"https://news.ycombinator.com/item?id={hit.get('objectID', '')}").strip()
            if not title or len(title) < 12:
                continue
            items.append(
                {
                    "source_type": "web",
                    "source_name": "Hacker News Show HN",
                    "region_hint": "global",
                    "source_url": item_url,
                    "raw_text": f"Title: {title}\nURL: {item_url}\nDetails: {story_text}"[:2500],
                    "collected_at": datetime.now(timezone.utc).isoformat(),
                }
            )
    except Exception as exc:
        print(f"[Web] Show HN API xatoligi: {exc}")
    return items


async def collect_web_sources(
    max_per_source: int = 30,
    extra_urls: list[str] | None = None,
    delay_seconds: float = 1.0,
    output_path: Path = WEB_RAW_FILE,
) -> int:
    """Gather startup postings from KunStartapi.uz, StartupBase.uz, Astana Hub, IT Park, Product Hunt, YC, and Show HN."""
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
        print("[Web] Manba tekshirilmoqda: UzCombinator.uz (sitemap + katalog)")
        uzc_items = await collect_uzcombinator(client, max_per_source, delay_seconds)
        print(f"[Web] UzCombinator.uz: {len(uzc_items)} ta startap sahifasi olindi")
        collected.extend(uzc_items)

        print("[Web] Manba tekshirilmoqda: KunStartapi.uz (sitemap + batafsil sahifalar)")
        kun_items = await collect_kunstartapi(client, max_per_source, delay_seconds)
        print(f"[Web] KunStartapi.uz: {len(kun_items)} ta startap sahifasi olindi")
        collected.extend(kun_items)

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

        print("[Web] Manba tekshirilmoqda: Y Combinator (Global all.json)")
        yc_items = await collect_yc_companies(client, max_per_source)
        print(f"[Web] Y Combinator: {len(yc_items)} ta nomzod topildi")
        collected.extend(yc_items)

        print("[Web] Manba tekshirilmoqda: Y Combinator (Rivojlanayotgan davlatlar)")
        yc_em_items = await collect_yc_emerging(client, max_per_source)
        print(f"[Web] Y Combinator Emerging: {len(yc_em_items)} ta nomzod topildi")
        collected.extend(yc_em_items)

        print("[Web] Manba tekshirilmoqda: Hacker News Show HN")
        hn_items = await collect_hackernews_show_hn(client, max_per_source)
        print(f"[Web] Hacker News Show HN: {len(hn_items)} ta nomzod topildi")
        collected.extend(hn_items)

    _, added = merge_raw_items(output_path, collected)
    print(f"[Web] Yakunlandi: jami {len(collected)} nomzod, {added} ta yangi yozuv saqlandi -> {output_path}")
    return added


def main() -> None:
    """CLI entry point for Web collector."""
    parser = argparse.ArgumentParser(description="ASTI Web startup collector")
    parser.add_argument("--limit", type=int, default=30, help="Har bir manbadan maksimal yozuvlar soni")
    parser.add_argument("--delay", type=float, default=1.0, help="So‘rovlar orasidagi kutish (soniya)")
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
