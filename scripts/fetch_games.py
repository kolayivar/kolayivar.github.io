#!/usr/bin/env python3
"""CheapShark API -> data/games.json
Free, public, no API key. ToS requirements honored here:
 - uses CheapShark's own redirect/deal links (never a raw store URL)
 - does not bulk-cache the whole catalog; fetches a small, bounded set
 - low frequency (same schedule as the fx job, a few times a day)
 - attribution to CheapShark is rendered on the page, not just stored here
 - 429 / Retry-After is respected (if hit, we just keep the existing file)
Docs: https://apidocs.cheapshark.com/
"""
import json, sys, time, urllib.request, urllib.error, datetime, os

OUT = os.path.join(os.path.dirname(__file__), "..", "data", "games.json")
STORES_CACHE = os.path.join(os.path.dirname(__file__), "..", "data", "_stores_cache.json")
UA = "kolayivar.github.io-games-bot/1.0 (+https://kolayivar.github.io/licenses/)"

def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        if e.code == 429:
            retry = e.headers.get("Retry-After")
            print(f"fetch_games: rate limited (429), Retry-After={retry}; leaving existing data untouched", file=sys.stderr)
            sys.exit(0)  # not an error for the workflow — just skip this run
        raise

def load_stores():
    # cache store names locally to avoid re-fetching /stores every run
    if os.path.exists(STORES_CACHE):
        age_days = (time.time() - os.path.getmtime(STORES_CACHE)) / 86400
        if age_days < 30:
            with open(STORES_CACHE, encoding="utf-8") as f:
                return json.load(f)
    stores = fetch("https://www.cheapshark.com/api/1.0/stores")
    mapping = {s["storeID"]: s["storeName"] for s in stores if s.get("isActive")}
    os.makedirs(os.path.dirname(STORES_CACHE), exist_ok=True)
    with open(STORES_CACHE, "w", encoding="utf-8") as f:
        json.dump(mapping, f, ensure_ascii=False, indent=2)
    return mapping

def main():
    stores = load_stores()

    # Small, bounded requests: top free-to-grab deals, top discounted deals.
    free = fetch("https://www.cheapshark.com/api/1.0/deals?upperPrice=0&pageSize=12&sortBy=recent")
    hot = fetch("https://www.cheapshark.com/api/1.0/deals?pageSize=12&sortBy=Deal%20Rating")

    def shape(d):
        return {
            "title": d.get("title"),
            "store": stores.get(d.get("storeID"), "Bilinmeyen mağaza"),
            "salePrice": d.get("salePrice"),
            "normalPrice": d.get("normalPrice"),
            "savings": round(float(d.get("savings", 0)), 1),
            "thumb": d.get("thumb"),
            "dealLink": f"https://www.cheapshark.com/redirect?dealID={d.get('dealID')}",
            "dealRating": d.get("dealRating"),
        }

    free_list = [shape(d) for d in free if float(d.get("salePrice", 1)) == 0.0][:10]
    hot_list = [shape(d) for d in hot][:10]

    if not free_list and not hot_list:
        print("fetch_games: empty response from CheapShark, keeping existing data", file=sys.stderr)
        return

    payload = {
        "updated_utc": datetime.datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ"),
        "source_name": "CheapShark API",
        "source_url": "https://www.cheapshark.com/",
        "free_games": free_list,
        "hot_deals": hot_list,
    }

    old = None
    if os.path.exists(OUT):
        try:
            with open(OUT, encoding="utf-8") as f:
                old = json.load(f)
        except Exception:
            old = None

    if old and old.get("free_games") == payload["free_games"] and old.get("hot_deals") == payload["hot_deals"]:
        print("fetch_games: no change since last run, skipping write")
        return

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    print("fetch_games: wrote", OUT)

if __name__ == "__main__":
    main()
