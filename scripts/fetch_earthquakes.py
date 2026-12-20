#!/usr/bin/env python3
"""AFAD (Türkiye) -> data/earthquakes.json

Kaynaklar:
  - Türkiye: AFAD Deprem Dairesi resmi servisi (servisnet.afad.gov.tr),
    ücretsiz, anahtar gerektirmez. Eski deprem.afad.gov.tr adresi
    KULLANILMAZ.
  - Dünya depremleri (USGS) artık burada ÇEKİLMEZ: USGS'nin resmi,
    dakikada bir yenilenen GeoJSON beslemesi CORS'a açık olduğu için
    deprem-takip sayfası onu doğrudan ziyaretçinin tarayıcısından okur
    (kiv-live-sources.js). Aynı veriyi hem burada hem tarayıcıda çekmemek
    için USGS bu script'ten çıkarıldı. AFAD'ın servisi CORS başlığı
    göndermediği için Türkiye verisi sunucu tarafında (bu script) kalır.

Yalnızca ÖLÇÜLMÜŞ (gerçekleşmiş) olaylar gösterilir; hiçbir tahmin,
kesin tehlike öngörüsü veya bilimsel dayanağı olmayan risk uyarısı
üretilmez.

Önbellek: cron 10 dakikada bir (saat başı dışında) tetiklenir; AFAD'a 10 saniyeden
sık istek gönderilmez (tek script çalıştırması başına birkaç istek).
API başarısız olursa eski veri korunur, sahte veri asla yazılmaz.
"""
import json, sys, time, urllib.request, urllib.error, datetime, os
import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
from kiv_io import write_json_atomic

OUT = os.path.join(os.path.dirname(__file__), "..", "data", "earthquakes.json")
UA = "kolayivar.github.io-earthquake-bot/1.0 (+https://kolayivar.github.io/)"
MAX_ATTEMPTS = 3
SUMMARY_PATH = os.environ.get("GITHUB_STEP_SUMMARY")


def summary(text):
    print(text)
    if SUMMARY_PATH:
        try:
            with open(SUMMARY_PATH, "a", encoding="utf-8") as f:
                f.write(text + "\n")
        except Exception:
            pass


def fetch(url, label):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    last = None
    for attempt in range(1, MAX_ATTEMPTS + 1):
        try:
            with urllib.request.urlopen(req, timeout=25) as r:
                return json.loads(r.read().decode("utf-8", errors="replace"))
        except urllib.error.HTTPError as e:
            last = f"HTTP {e.code}"
            if e.code == 429 or 500 <= e.code < 600:
                if attempt < MAX_ATTEMPTS:
                    time.sleep(5 * attempt)
                    continue
            print(f"fetch_earthquakes: {label} failed: {last}", file=sys.stderr)
            return None
        except (TimeoutError, urllib.error.URLError) as e:
            last = f"{type(e).__name__}: {getattr(e, 'reason', e)}"
            if attempt < MAX_ATTEMPTS:
                time.sleep(5 * attempt)
                continue
            print(f"fetch_earthquakes: {label} failed: {last}", file=sys.stderr)
            return None
    return None


def main():
    now = datetime.datetime.now(datetime.timezone.utc)
    start_tr = (now - datetime.timedelta(days=7)).strftime("%Y-%m-%dT%H:%M:%S")
    end_tr = now.strftime("%Y-%m-%dT%H:%M:%S")

    afad = fetch(
        f"https://servisnet.afad.gov.tr/apigateway/deprem/apiv2/event/filter"
        f"?start={start_tr}&end={end_tr}&minmag=0&limit=500&orderby=timedesc",
        "AFAD",
    )

    old = None
    if os.path.exists(OUT):
        try:
            with open(OUT, encoding="utf-8") as f:
                old = json.load(f)
        except Exception:
            old = None

    if afad is None:
        summary("### ⚠️ Deprem verisi güncellenemedi\n\nAFAD'a erişilemedi. "
                 + ("Eski veri korunuyor." if old else "Daha önce başarılı veri de yok."))
        return 0

    tr_events = []
    if isinstance(afad, list):
        for e in afad:
            try:
                mag = float(e.get("magnitude") or 0)
            except (TypeError, ValueError):
                continue
            if mag <= 0:
                continue
            tr_events.append({
                "id": e.get("eventID"),
                "time_utc": e.get("date"),
                "lat": e.get("latitude"), "lon": e.get("longitude"),
                "depth_km": e.get("depth"),
                "mag": mag, "mag_type": e.get("type"),
                "place": ", ".join(x for x in [e.get("neighborhood"), e.get("district"), e.get("province")] if x) or e.get("location"),
                "province": e.get("province"), "district": e.get("district"),
            })
    elif afad is not None:
        summary("### ⚠️ AFAD yanıtı beklenmeyen biçimde — Türkiye verisi atlandı (eski veri korunuyor).")

    if not tr_events:
        summary("### ⚠️ AFAD'dan geçerli olay gelmedi — eski veri korunuyor.")
        return 0

    def summarize(events, hours):
        cutoff = now - datetime.timedelta(hours=hours)
        count, max_mag = 0, 0
        for e in events:
            t = e.get("time_utc")
            if not t:
                continue
            try:
                et = datetime.datetime.strptime(t, "%Y-%m-%dT%H:%M:%SZ" if t.endswith("Z") else "%Y-%m-%dT%H:%M:%S.%f%z" if "+" in t or t.count(":") > 3 else "%Y-%m-%dT%H:%M:%S")
                if et.tzinfo is None:
                    et = et.replace(tzinfo=datetime.timezone.utc)
            except Exception:
                continue
            if et >= cutoff:
                count += 1
                max_mag = max(max_mag, e.get("mag") or 0)
        return {"count": count, "max_mag": round(max_mag, 1)}

    tr_events.sort(key=lambda e: e.get("time_utc") or "", reverse=True)

    payload = {
        "updated_utc": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "source_tr": {"name": "AFAD Deprem Dairesi Başkanlığı", "url": "https://deprem.afad.gov.tr/"},
        "summary_tr_24h": summarize(tr_events, 24),
        "summary_tr_7d": summarize(tr_events, 24 * 7),
        "turkiye": tr_events[:300],
        "note_tr": "Yalnızca ölçülmüş depremler gösterilir. Bu sayfa bir deprem tahmini veya bilimsel risk değerlendirmesi değildir.",
        "note_en": "Only measured earthquakes are shown. This page is not an earthquake prediction or scientific hazard assessment.",
    }

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    write_json_atomic(OUT, payload, indent=2)
    summary(f"### ✅ Deprem verisi güncellendi\n\nTürkiye (AFAD): {len(tr_events)} olay")
    return 0


if __name__ == "__main__":
    sys.exit(main())
