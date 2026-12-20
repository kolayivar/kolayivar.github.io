#!/usr/bin/env python3
"""Frankfurter (ECB reference rates) -> data/fx.json
Free, no API key, explicitly permitted for commercial use per frankfurter.dev FAQ.
Source: https://api.frankfurter.app  (mirrors https://api.frankfurter.dev)
Writes only if values actually changed (avoid no-op commits)."""
import json, sys, time, urllib.request, urllib.error, datetime, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kiv_io import write_json_atomic, warn


class SourceUnavailable(Exception):
    pass

PAIRS = ["USD", "EUR", "GBP"]
OUT = os.path.join(os.path.dirname(__file__), "..", "data", "fx.json")
MAX_ATTEMPTS = 3
RETRY_DELAY_SECONDS = 3

def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "kolayivar.github.io-fx-bot/1.0"})
    last_err = None
    for attempt in range(1, MAX_ATTEMPTS + 1):
        try:
            with urllib.request.urlopen(req, timeout=20) as r:
                return json.loads(r.read().decode("utf-8"))
        except (TimeoutError, urllib.error.URLError) as e:
            last_err = e
            print(f"fetch_fx: attempt {attempt}/{MAX_ATTEMPTS} failed for {url}: {e}", file=sys.stderr)
            if attempt < MAX_ATTEMPTS:
                time.sleep(RETRY_DELAY_SECONDS)
    raise SourceUnavailable(f"Frankfurter/ECB {MAX_ATTEMPTS} denemede yanıt vermedi: {last_err}")

def main():
    latest = fetch("https://api.frankfurter.dev/v1/latest?from=TRY&to=" + ",".join(PAIRS))
    today = latest.get("date")
    rates = latest.get("rates", {})
    if not rates:
        print("fetch_fx: empty rates in response, aborting without touching existing file", file=sys.stderr)
        warn("Frankfurter boş kur yanıtı döndürdü; mevcut fx.json korunuyor.")
        return

    # 7-day history per pair (TRY -> pair), used for simple sparkline/daily change
    start = (datetime.date.today() - datetime.timedelta(days=9)).isoformat()
    end = datetime.date.today().isoformat()
    series = fetch(f"https://api.frankfurter.dev/v1/{start}..{end}?from=TRY&to=" + ",".join(PAIRS))
    history = {p: [] for p in PAIRS}
    for date in sorted(series.get("rates", {}).keys()):
        day = series["rates"][date]
        for p in PAIRS:
            if p in day:
                history[p].append({"date": date, "value": day[p]})
    for p in PAIRS:
        history[p] = history[p][-7:]

    payload = {
        "base": "TRY",
        "updated_utc": datetime.datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ"),
        "rate_date": today,
        "source_name": "Frankfurter API (ECB referans kurları)",
        "source_name_en": "Frankfurter API (ECB reference rates)",
        "source_url": "https://www.frankfurter.app/",
        "note_tr": "Bu kurlar Avrupa Merkez Bankası referans kurlarına dayanır; bankaların alış/satış fiyatı değildir.",
        "note_en": "These rates are European Central Bank reference rates; they are not bank buy/sell prices.",
        "rates": rates,
        "history": history
    }

    old = None
    if os.path.exists(OUT):
        try:
            with open(OUT, encoding="utf-8") as f:
                old = json.load(f)
        except Exception:
            old = None

    if old and old.get("rate_date") == payload["rate_date"] and old.get("rates") == payload["rates"]:
        print("fetch_fx: no change since last run, skipping write")
        return

    write_json_atomic(OUT, payload, indent=2)
    print("fetch_fx: wrote", OUT)

if __name__ == "__main__":
    try:
        main()
    except SourceUnavailable as e:
        # Geçici kaynak kesintisi: eski geçerli veri korunur, iş akışı kırılmaz.
        # Kesinti uzarsa validate_data.py güncellik eşiği gerçek arızayı bildirir.
        warn(f"{e} — mevcut fx.json korunuyor.")
        sys.exit(0)
