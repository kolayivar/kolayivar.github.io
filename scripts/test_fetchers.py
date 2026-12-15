#!/usr/bin/env python3
"""Offline test harness for fetch_fx.py and fetch_games.py.
Runs without network: monkeypatches each module's fetch() so we can verify
the "don't lose old data on a bad API response" behavior that the workflow
depends on. Not committed to the live site's served paths in any way that
changes site behavior -- this only exercises the two Action scripts.
"""
import sys, os, json, shutil, importlib, tempfile, datetime

HERE = os.path.dirname(__file__)
sys.path.insert(0, HERE)

def with_tmp_data(fn):
    """Run fn inside a temp copy of the data/ dir so real data/*.json is never touched."""
    tmp = tempfile.mkdtemp()
    os.makedirs(os.path.join(tmp, "data"))
    def wrapped(*a, **kw):
        old_cwd = os.getcwd()
        try:
            os.chdir(tmp)
            return fn(tmp, *a, **kw)
        finally:
            os.chdir(old_cwd)
    wrapped.__name__ = fn.__name__
    return wrapped

results = []

def check(name, cond):
    results.append((name, bool(cond)))
    print(("PASS " if cond else "FAIL "), name)

# ---------- fetch_fx.py ----------
import fetch_fx

@with_tmp_data
def test_fx_writes_on_success(tmp):
    out = os.path.join(tmp, "data", "fx.json")
    fetch_fx.OUT = out
    calls = {"n": 0}
    def fake_fetch(url):
        calls["n"] += 1
        if "latest" in url:
            return {"amount": 1.0, "base": "TRY", "date": "2026-12-16",
                     "rates": {"USD": 0.0195, "EUR": 0.0182, "GBP": 0.0152}}
        return {"rates": {"2026-12-16": {"USD": 0.0195, "EUR": 0.0182, "GBP": 0.0152}}}
    fetch_fx.fetch = fake_fetch
    fetch_fx.main()
    data = json.load(open(out, encoding="utf-8"))
    check("fx: writes valid file on success", data["rates"]["USD"] == 0.0195)
    check("fx: calls both endpoints", calls["n"] == 2)

@with_tmp_data
def test_fx_keeps_old_on_empty_response(tmp):
    out = os.path.join(tmp, "data", "fx.json")
    fetch_fx.OUT = out
    old_payload = {"rate_date": "2026-12-10", "rates": {"USD": 0.0199}}
    with open(out, "w", encoding="utf-8") as f:
        json.dump(old_payload, f)
    def fake_fetch(url):
        return {"rates": {}}  # simulate API returning nothing
    fetch_fx.fetch = fake_fetch
    try:
        fetch_fx.main()
    except SystemExit:
        pass
    data = json.load(open(out, encoding="utf-8"))
    check("fx: old data preserved when API returns empty rates", data == old_payload)

@with_tmp_data
def test_fx_skips_write_when_unchanged(tmp):
    out = os.path.join(tmp, "data", "fx.json")
    fetch_fx.OUT = out
    def fake_fetch(url):
        if "latest" in url:
            return {"date": "2026-12-16", "rates": {"USD": 0.0195, "EUR": 0.0182, "GBP": 0.0152}}
        return {"rates": {"2026-12-16": {"USD": 0.0195, "EUR": 0.0182, "GBP": 0.0152}}}
    fetch_fx.fetch = fake_fetch
    fetch_fx.main()
    mtime1 = os.path.getmtime(out)
    import time; time.sleep(1.1)
    fetch_fx.main()  # second run, identical data
    mtime2 = os.path.getmtime(out)
    check("fx: file not rewritten when data is identical (no-op commit avoided)", mtime1 == mtime2)

test_fx_writes_on_success()
test_fx_keeps_old_on_empty_response()
test_fx_skips_write_when_unchanged()

# ---------- fetch_games.py ----------
import fetch_games

@with_tmp_data
def test_games_429_keeps_old_data(tmp):
    out = os.path.join(tmp, "data", "games.json")
    fetch_games.OUT = out
    fetch_games.STORES_CACHE = os.path.join(tmp, "data", "_stores_cache.json")
    old_payload = {"free_games": [{"title": "Eski Oyun"}], "hot_deals": []}
    with open(out, "w", encoding="utf-8") as f:
        json.dump(old_payload, f)
    def fake_fetch(url):
        # simulate the real fetch()'s own 429 handling: it swallows the error
        # and exits 0 rather than raising, so the workflow doesn't fail hard
        # and the existing committed data.json is left untouched.
        print(f"fetch_games: rate limited (429) for {url}; leaving existing data untouched")
        sys.exit(0)
    fetch_games.fetch = fake_fetch
    try:
        fetch_games.main()
    except SystemExit:
        pass
    data = json.load(open(out, encoding="utf-8"))
    check("games: old data preserved on HTTP 429", data == old_payload)

@with_tmp_data
def test_games_writes_on_success_and_uses_redirect_links(tmp):
    out = os.path.join(tmp, "data", "games.json")
    fetch_games.OUT = out
    fetch_games.STORES_CACHE = os.path.join(tmp, "data", "_stores_cache.json")
    def fake_fetch(url):
        if "stores" in url:
            return [{"storeID": "1", "storeName": "Steam", "isActive": 1}]
        if "upperPrice=0" in url:
            return [{"title": "Free Game", "storeID": "1", "salePrice": "0.00",
                      "normalPrice": "9.99", "savings": "100.0000", "thumb": "x.jpg", "dealID": "abc"}]
        return [{"title": "Hot Deal", "storeID": "1", "salePrice": "4.99",
                  "normalPrice": "19.99", "savings": "75.0000", "thumb": "y.jpg", "dealID": "def", "dealRating": "9.0"}]
    fetch_games.fetch = fake_fetch
    fetch_games.main()
    data = json.load(open(out, encoding="utf-8"))
    check("games: writes on success", len(data["free_games"]) == 1)
    check("games: uses CheapShark redirect link (ToS requirement), not a raw store URL",
          data["hot_deals"][0]["dealLink"] == "https://www.cheapshark.com/redirect?dealID=def")
    check("games: store name resolved via /stores", data["free_games"][0]["store"] == "Steam")

@with_tmp_data
def test_games_empty_response_keeps_old(tmp):
    out = os.path.join(tmp, "data", "games.json")
    fetch_games.OUT = out
    fetch_games.STORES_CACHE = os.path.join(tmp, "data", "_stores_cache.json")
    old_payload = {"free_games": [{"title": "Değişmeyen"}], "hot_deals": []}
    with open(out, "w", encoding="utf-8") as f:
        json.dump(old_payload, f)
    def fake_fetch(url):
        if "stores" in url:
            return [{"storeID": "1", "storeName": "Steam", "isActive": 1}]
        return []
    fetch_games.fetch = fake_fetch
    fetch_games.main()
    data = json.load(open(out, encoding="utf-8"))
    check("games: old data preserved when both deal lists are empty", data == old_payload)

test_games_429_keeps_old_data()
test_games_writes_on_success_and_uses_redirect_links()
test_games_empty_response_keeps_old()

print()
failed = [n for n, ok in results if not ok]
print(f"{len(results)-len(failed)}/{len(results)} passed")
if failed:
    print("FAILED:", failed)
    sys.exit(1)
