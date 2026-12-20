#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Dünya Gündemi ve Haber Radarı — GDELT Project DOC 2.0 API'den haber
başlıkları ve konu yoğunluğu. GDELT'in açık verisi akademik/ticari/kamu
kullanımına ücretsizdir (gdeltproject.org/about.html), atıf şartıyla.
Hiçbir haber metni/fotoğrafı kopyalanmaz; yalnızca başlık + yayıncı + tarih
+ orijinal link gösterilir. API hata verirse eski veri korunur, sahte haber
veya sayı asla üretilmez."""
import json, os, sys, time, urllib.request, urllib.parse, urllib.error
import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
from kiv_io import write_json_atomic
from datetime import datetime, timezone

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(REPO)
UA = "kolayivar.github.io-news-bot/1.0 (+https://kolayivar.github.io/)"
BASE = "https://api.gdeltproject.org/api/v2/doc/doc"
MAX_ATTEMPTS = 3


def summary(text):
    print(text)
    p = os.environ.get("GITHUB_STEP_SUMMARY")
    if p:
        with open(p, "a", encoding="utf-8") as f:
            f.write(text + "\n")


def gdelt_query(query, maxrecords=40):
    params = {
        "query": query, "mode": "ArtList", "maxrecords": str(maxrecords),
        "format": "json", "sort": "DateDesc",
    }
    url = BASE + "?" + urllib.parse.urlencode(params)
    last_err = None
    for attempt in range(1, MAX_ATTEMPTS + 1):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=20) as r:
                body = r.read().decode("utf-8", errors="replace")
                if not body.strip():
                    return []
                data = json.loads(body)
                return data.get("articles", [])
        except urllib.error.HTTPError as e:
            if e.code == 429:
                time.sleep(int(e.headers.get("Retry-After", "5")))
                continue
            if 500 <= e.code < 600:
                time.sleep(3 * attempt)
                continue
            last_err = f"HTTP {e.code}"
            break
        except (TimeoutError, urllib.error.URLError) as e:
            last_err = f"{type(e).__name__}: {getattr(e, 'reason', e)}"
            time.sleep(3 * attempt)
            continue
        except json.JSONDecodeError as e:
            last_err = f"JSON hatası: {e}"
            break
    summary(f"⚠️ GDELT sorgusu başarısız ({query}): {last_err}")
    return None


CATS = [
    ("turkiye", "Türkiye", ["sourcecountry:TU"]),
    ("dunya", "Dünya", ["sourcelang:eng"]),
    ("teknoloji", "Teknoloji", ["technology"]),
    ("ekonomi", "Ekonomi", ["(economic OR financial)", "economy", "business news", "stock market", "inflation"]),
    ("bilim", "Bilim", ["(scientific OR research)", "science", "space research"]),
    ("cevre", "Çevre", ["(climate OR environment)"]),
    ("saglik", "Sağlık", ["health"]),
    ("spor", "Spor", ["sports"]),
]


def main():
    old = {}
    if os.path.exists("data/news.json"):
        try:
            old = json.load(open("data/news.json", encoding="utf-8"))
        except Exception:
            old = {}

    results = {}
    any_ok = False
    for slug, label, queries in CATS:
        arts = None
        for q in queries:
            arts = gdelt_query(q, 30)
            if arts:
                break
        if not arts:
            results[slug] = old.get("categories", {}).get(slug, {"label": label, "articles": []})
            if arts is None:
                continue
        any_ok = True
        seen_urls = set()
        items = []
        for a in (arts or [])[:40]:
            url = a.get("url", "")
            if url in seen_urls:
                continue
            seen_urls.add(url)
            items.append({
                "title": a.get("title", "")[:220],
                "url": url,
                "domain": a.get("domain", ""),
                "date": a.get("seendate", ""),
                "lang": a.get("language", ""),
            })
            if len(items) >= 30:
                break
        results[slug] = {"label": label, "articles": items, "count": len(items)}

    if not any_ok and not old:
        summary("⚠️ GDELT'ten hiç veri alınamadı ve önceki veri yok; data/news.json yazılmadı.")
        return 0

    payload = {
        "updated_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "source": {"name": "GDELT Project", "url": "https://www.gdeltproject.org/"},
        "categories": results,
        "note_tr": "Başlıklar ve metadata GDELT'in açık veri servisinden alınır; tam haber metni veya görseli kopyalanmaz. Her haberin orijinaline yayıncının kendi sitesinden ulaşabilirsiniz.",
        "note_en": "Headlines and metadata come from GDELT's open data service; full article text or images are never copied. Each item links to the original publisher.",
    }
    os.makedirs("data", exist_ok=True)
    write_json_atomic("data/news.json", payload, indent=1)
    total = sum(len(v.get("articles", [])) for v in results.values())
    summary(f"✅ Haber verisi güncellendi: {total} başlık, {len(CATS)} kategori, {payload['updated_utc']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
