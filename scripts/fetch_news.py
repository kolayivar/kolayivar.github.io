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
import gdelt_ham
from datetime import datetime, timezone

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(REPO)
UA = "kolayivar.github.io-news-bot/1.0 (+https://kolayivar.github.io/)"
BASE = "https://api.gdeltproject.org/api/v2/doc/doc"
MAX_ATTEMPTS = 4
GAP = 8            # GDELT "5 saniyede en çok 1 istek" diyor; pay bırakılır
BUDGET = 12 * 60   # bütün çalışmanın süre sınırı (sn)
_last = [0.0]
_start = time.monotonic()


def left():
    return BUDGET - (time.monotonic() - _start)


def summary(text):
    print(text)
    p = os.environ.get("GITHUB_STEP_SUMMARY")
    if p:
        with open(p, "a", encoding="utf-8") as f:
            f.write(text + "\n")


def gdelt_query(query, maxrecords=40):
    params = {
        "query": query, "mode": "ArtList", "maxrecords": str(maxrecords),
        "format": "json", "sort": "DateDesc", "timespan": "1d",
    }
    url = BASE + "?" + urllib.parse.urlencode(params)
    last_err = None
    for attempt in range(1, MAX_ATTEMPTS + 1):
        if left() < 30:
            last_err = (last_err or "") + " süre sınırı doldu"
            break
        time.sleep(max(0, GAP - (time.monotonic() - _last[0])))
        _last[0] = time.monotonic()
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=20) as r:
                body = r.read().decode("utf-8", errors="replace")
                if not body.strip():
                    return []
                data = json.loads(body)
                return data.get("articles", [])
        except urllib.error.HTTPError as e:
            last_err = f"HTTP {e.code}"
            if e.code == 429:   # istek sınırı: her denemede daha uzun bekle
                ra = str(e.headers.get("Retry-After") or "")
                time.sleep(min(int(ra) if ra.isdigit() else 15 * attempt, max(0, left())))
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

    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    results = {}
    any_ok = False
    # Türkiye her zaman önce; kalanlar en uzun süredir yenilenmeyenden başlar. Sınıra takılan bölüm sonraki çalışmada öne geçer.
    seen = lambda slug: ((old.get("categories") or {}).get(slug) or {}).get("fetched_utc", "")
    en = gdelt_ham.bolumler(yaz=summary, onceki={k: v.get("articles", []) for k, v in (old.get("categories") or {}).items() if k != "turkiye"})
    for slug, label, queries in sorted(CATS, key=lambda c: (c[0] != "turkiye", seen(c[0]))):
        arts = None
        if slug == "turkiye":   # önce ham dosyalar: istek sınırı yok. Okunamazsa arama servisine düşülür
            ham, _ = gdelt_ham.turkiye(yaz=summary)
            if ham is not None:   # okundu ama yeterli haber yoksa eski başlıklar güncelmiş gibi tutulmaz; site 3 haberin altında kartı gizler
                results[slug] = {"label": label, "articles": ham, "count": len(ham), "fetched_utc": now}
                any_ok = any_ok or bool(ham)
                continue
        if en is not None and slug != "turkiye":   # yalnızca konusu yayıncının kendi bölümünden belli haberler; az haber varsa site bölümü gizler
            results[slug] = {"label": label, "articles": en.get(slug, []), "count": len(en.get(slug, [])), "fetched_utc": now}
            any_ok = any_ok or bool(en.get(slug))
            continue
        if slug != "turkiye":   # ham dosyalar okunamadı: arama servisinin konu dışı sonuçları kullanılmaz, öncekiler kendi tarihiyle kalır
            results[slug] = old.get("categories", {}).get(slug, {"label": label, "articles": []})
            continue
        for q in queries:
            arts = gdelt_query(q, 30)
            if arts or arts is None:   # hata aldıysa başka sorgu denemek sınırı büyütür
                break
        if not arts:   # yeni veri yok: eski başlıklar kendi tarihleriyle kalır, bölümün alım saati ilerlemez
            results[slug] = old.get("categories", {}).get(slug, {"label": label, "articles": []})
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
        results[slug] = {"label": label, "articles": items, "count": len(items), "fetched_utc": now}

    if not any_ok and not old:
        summary("⚠️ GDELT'ten hiç veri alınamadı ve önceki veri yok; data/news.json yazılmadı.")
        return 0

    if not any_ok:   # hiçbir bölüm yenilenmedi: dosyanın saati ilerlemez, 6 saati aşınca denetim adımı gerçek arıza bildirir
        summary("⚠️ GDELT'ten yeni veri alınamadı; mevcut dosya olduğu gibi korundu.")
        return 0

    payload = {
        "updated_utc": now,
        "source": {"name": "GDELT Project", "url": "https://www.gdeltproject.org/"},
        "categories": {slug: results[slug] for slug, _, _ in CATS},
        "note_tr": "Başlıklar ve metadata GDELT'in açık veri servisinden alınır; tam haber metni veya görseli kopyalanmaz. Her haberin orijinaline yayıncının kendi sitesinden ulaşabilirsiniz.",
        "note_en": "Headlines and metadata come from GDELT's open data service; full article text or images are never copied. Each item links to the original publisher.",
    }
    os.makedirs("data", exist_ok=True)
    write_json_atomic("data/news.json", payload, indent=1)
    total = sum(len(v.get("articles", [])) for v in results.values())
    fresh = [label for slug, label, _ in CATS if results[slug].get("fetched_utc") == now]
    summary(f"Yenilenen bölümler ({len(fresh)}/{len(CATS)}): " + ", ".join(fresh))
    summary(f"✅ Haber verisi güncellendi: {total} başlık, {len(CATS)} kategori, {payload['updated_utc']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
