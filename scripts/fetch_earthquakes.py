#!/usr/bin/env python3
"""AFAD (Türkiye) + USGS (dünya) -> data/earthquakes.json

Kaynaklar:
  - Türkiye: AFAD Deprem Dairesi resmi servisi (servisnet.afad.gov.tr),
    ücretsiz, anahtar gerektirmez. Eski deprem.afad.gov.tr adresi
    KULLANILMAZ.
  - Dünya: USGS Earthquake Hazards Program FDSNWS event API
    (earthquake.usgs.gov), kamu malı (public domain), ücretsiz,
    anahtar gerektirmez.

Yalnızca ÖLÇÜLMÜŞ (gerçekleşmiş) olaylar gösterilir; hiçbir tahmin,
kesin tehlike öngörüsü veya bilimsel dayanağı olmayan risk uyarısı
üretilmez.

Önbellek: cron en sık saatte bir çalışır; AFAD/USGS'e 10 saniyeden
sık istek gönderilmez (tek script çalıştırması başına birkaç istek).
API başarısız olursa eski veri korunur, sahte veri asla yazılmaz.
"""
import json, sys, time, urllib.request, urllib.error, datetime, os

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

    usgs_start = (now - datetime.timedelta(days=7)).strftime("%Y-%m-%dT%H:%M:%S")
    usgs = fetch(
        "https://earthquake.usgs.gov/fdsnws/event/1/query"
        f"?format=geojson&starttime={usgs_start}&minmagnitude=4.0&orderby=time&limit=200",
        "USGS",
    )

    old = None
    if os.path.exists(OUT):
        try:
            with open(OUT, encoding="utf-8") as f:
                old = json.load(f)
        except Exception:
            old = None

    if afad is None and usgs is None:
        summary("### ⚠️ Deprem verisi güncellenemedi\n\nHem AFAD hem USGS'e erişilemedi. "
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

    world_events = []
    if isinstance(usgs, dict) and isinstance(usgs.get("features"), list):
        for f in usgs["features"]:
            props = f.get("properties") or {}
            geom = f.get("geometry") or {}
            coords = geom.get("coordinates") or [None, None, None]
            mag = props.get("mag")
            if mag is None:
                continue
            world_events.append({
                "id": f.get("id"),
                "time_utc": datetime.datetime.fromtimestamp(props["time"] / 1000, datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ") if props.get("time") else None,
                "lat": coords[1], "lon": coords[0], "depth_km": coords[2],
                "mag": mag, "mag_type": props.get("magType"),
                "place": props.get("place"),
                "url": props.get("url"),
            })
    elif usgs is not None:
        summary("### ⚠️ USGS yanıtı beklenmeyen biçimde — dünya verisi atlandı (eski veri korunuyor).")

    if not tr_events and not world_events:
        summary("### ⚠️ Her iki kaynaktan da geçerli olay gelmedi — eski veri korunuyor.")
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
    world_events.sort(key=lambda e: e.get("time_utc") or "", reverse=True)

    payload = {
        "updated_utc": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "source_tr": {"name": "AFAD Deprem Dairesi Başkanlığı", "url": "https://deprem.afad.gov.tr/"},
        "source_world": {"name": "USGS Earthquake Hazards Program", "url": "https://earthquake.usgs.gov/"},
        "summary_tr_24h": summarize(tr_events, 24),
        "summary_tr_7d": summarize(tr_events, 24 * 7),
        "summary_world_24h": summarize(world_events, 24),
        "turkiye": tr_events[:300],
        "dunya": world_events[:150],
        "note_tr": "Yalnızca ölçülmüş depremler gösterilir. Bu sayfa bir deprem tahmini veya bilimsel risk değerlendirmesi değildir.",
        "note_en": "Only measured earthquakes are shown. This page is not an earthquake prediction or scientific hazard assessment.",
    }

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    summary(f"### ✅ Deprem verisi güncellendi\n\nTürkiye: {len(tr_events)} olay · Dünya: {len(world_events)} olay (M4.0+)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
