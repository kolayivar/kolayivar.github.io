#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Uzay Havası ve Kuzey Işıkları Merkezi — NOAA Space Weather Prediction
Center'ın kamuya açık (public domain, anahtarsız) JSON servislerinden Kp
indeksi, jeomanyetik uyarılar, güneş rüzgarı ve X-ray flux verisi çeker.
Hata durumunda eski veri korunur, hiçbir tahmin/ölçüm uydurulmaz."""
import json, os, sys, time, urllib.request, urllib.error
import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
from kiv_io import write_json_atomic
from datetime import datetime, timezone

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(REPO)
UA = "kolayivar.github.io-spaceweather-bot/1.0 (+https://kolayivar.github.io/)"
MAX_ATTEMPTS = 3

ENDPOINTS = {
    "kp": "https://services.swpc.noaa.gov/json/planetary_k_index_1m.json",
    "alerts": "https://services.swpc.noaa.gov/products/alerts.json",
    "xray": "https://services.swpc.noaa.gov/json/goes/primary/xrays-6-hour.json",
    "aurora": "https://services.swpc.noaa.gov/json/ovation_aurora_latest.json",
}


def summary(text):
    print(text)
    p = os.environ.get("GITHUB_STEP_SUMMARY")
    if p:
        with open(p, "a", encoding="utf-8") as f:
            f.write(text + "\n")


def fetch(url, label):
    for attempt in range(1, MAX_ATTEMPTS + 1):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=20) as r:
                return json.loads(r.read().decode("utf-8", errors="replace"))
        except urllib.error.HTTPError as e:
            if 500 <= e.code < 600:
                time.sleep(3 * attempt); continue
            summary(f"⚠️ {label}: HTTP {e.code}"); return None
        except (TimeoutError, urllib.error.URLError) as e:
            summary(f"⚠️ {label}: {type(e).__name__} {getattr(e,'reason',e)}")
            time.sleep(3 * attempt); continue
        except json.JSONDecodeError as e:
            summary(f"⚠️ {label}: JSON hatası {e}"); return None
    summary(f"⚠️ {label}: {MAX_ATTEMPTS} denemeden sonra başarısız.")
    return None


def main():
    old = {}
    if os.path.exists("data/space_weather.json"):
        try:
            old = json.load(open("data/space_weather.json", encoding="utf-8"))
        except Exception:
            old = {}

    kp_raw = fetch(ENDPOINTS["kp"], "Kp index")
    alerts_raw = fetch(ENDPOINTS["alerts"], "Jeomanyetik uyarılar")
    xray_raw = fetch(ENDPOINTS["xray"], "X-ray flux")

    if kp_raw is None and alerts_raw is None and xray_raw is None:
        summary("⚠️ Hiçbir NOAA kaynağına ulaşılamadı; eski veri korunuyor (varsa).")
        return 0

    kp_latest = None
    if isinstance(kp_raw, list) and len(kp_raw) > 1:
        last = kp_raw[-1]
        try:
            kp_latest = {"time_tag": last.get("time_tag"), "kp": float(last.get("kp_index", last.get("estimated_kp", 0)) or 0)}
        except Exception:
            kp_latest = None

    def _alert_sort_key(a):
        # NOAA genelde en yeniden en eskiye sıralı veriyor, ama bu sıralamaya
        # körü körüne güvenmiyoruz: "issue_datetime" alanını açıkça ayrıştırıp
        # kendimiz en yeniden en eskiye sıralıyoruz. Ayrıştırılamayan bir kayıt,
        # en eski kabul edilip listenin sonuna düşer (yanlışlıkla "en yeni 10"a
        # girip gösterilmesin diye).
        raw = (a or {}).get("issue_datetime")
        if not raw:
            return datetime.min.replace(tzinfo=timezone.utc)
        raw = str(raw).strip()
        for fmt in ("%Y-%m-%d %H:%M:%S.%f", "%Y-%m-%d %H:%M:%S"):
            try:
                return datetime.strptime(raw, fmt).replace(tzinfo=timezone.utc)
            except ValueError:
                continue
        return datetime.min.replace(tzinfo=timezone.utc)

    alerts = []
    if isinstance(alerts_raw, list):
        sorted_alerts = sorted(alerts_raw, key=_alert_sort_key, reverse=True)
        for a in sorted_alerts[:10]:
            alerts.append({
                "product_id": a.get("product_id"),
                "issue_datetime": a.get("issue_datetime"),
                "message": (a.get("message") or "")[:400],
            })

    xray_latest = None
    if isinstance(xray_raw, list) and xray_raw:
        last = xray_raw[-1]
        xray_latest = {"time_tag": last.get("time_tag"), "flux": last.get("flux"), "energy": last.get("energy")}

    payload = {
        "updated_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "source": {"name": "NOAA Space Weather Prediction Center", "url": "https://www.swpc.noaa.gov/"},
        "kp_latest": kp_latest if kp_latest else old.get("kp_latest"),
        "alerts": alerts if alerts else old.get("alerts", []),
        "xray_latest": xray_latest if xray_latest else old.get("xray_latest"),
        "aurora_map_url": "https://services.swpc.noaa.gov/images/aurora-forecast-northern-hemisphere.png",
        "note_tr": "Değerler NOAA'nın resmi, ölçülmüş ve kısa vadeli tahmin verileridir. Kuzey ışıklarının kesin görüleceği yer/zaman garanti edilemez; yalnızca NOAA'nın tahmin haritası gösterilir.",
        "note_en": "Values are NOAA's official measured and short-term forecast data. Exact aurora visibility cannot be guaranteed; only NOAA's own forecast map is shown.",
    }
    os.makedirs("data", exist_ok=True)
    write_json_atomic("data/space_weather.json", payload, indent=1)
    summary(f"✅ Uzay havası verisi güncellendi: Kp={kp_latest}, {len(alerts)} uyarı, {payload['updated_utc']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
