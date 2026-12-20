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

# ---------- fetch_space_weather.py ----------
import fetch_space_weather

@with_tmp_data
def test_space_weather_alerts_sorted_newest_first_even_if_source_is_not(tmp):
    out = os.path.join(tmp, "data", "space_weather.json")

    def fake_fetch(url, label):
        if "alerts" in url:
            # Kasıtlı olarak KARIŞIK sırada (NOAA'nın her zaman en yeniden en
            # eskiye sıralı verdiğine güvenmiyoruz): en eski önce, en yeni
            # ortada, bir tane de ortada bir tarih -- script kendi sıralamasını
            # yapmalı, kaynağın sırasına güvenmemeli.
            return [
                {"product_id": "OLD1", "issue_datetime": "2026-11-24 14:19:26.753", "message": "eski-1"},
                {"product_id": "NEW1", "issue_datetime": "2026-12-18 14:57:31.720", "message": "en-yeni"},
                {"product_id": "MID1", "issue_datetime": "2026-12-01 05:01:48.073", "message": "orta"},
                {"product_id": "NEW2", "issue_datetime": "2026-12-17 08:36:08.173", "message": "ikinci-yeni"},
                {"product_id": "BAD1", "issue_datetime": None, "message": "tarihsiz-kayit"},
                {"product_id": "BAD2", "issue_datetime": "bozuk-tarih-formati", "message": "ayristirilamayan"},
            ]
        if "planetary_k_index" in url:
            return [{"time_tag": "2026-12-19T22:00:00", "kp_index": 2.0}, {"time_tag": "2026-12-19T22:18:00", "kp_index": 2.0}]
        if "xrays" in url:
            return [{"time_tag": "2026-12-19T22:19:00Z", "flux": 9e-8, "energy": "0.1-0.8nm"}]
        return None

    fetch_space_weather.fetch = fake_fetch
    import io, contextlib
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        fetch_space_weather.main()
    data = json.load(open(out, encoding="utf-8"))
    ids_in_order = [a["product_id"] for a in data["alerts"]]
    check("space_weather: newest alert (NEW1, 18 Dec) is first, not the oldest",
          ids_in_order[0] == "NEW1")
    check("space_weather: second-newest (NEW2, 17 Dec) is second",
          ids_in_order[1] == "NEW2")
    check("space_weather: unparseable/missing dates are NOT promoted to the top",
          ids_in_order[0] not in ("BAD1", "BAD2") and ids_in_order[1] not in ("BAD1", "BAD2"))
    check("space_weather: 18-day-old alert (OLD1) is NOT in the top-10 ahead of newer ones"
          " -- it's ranked after every real dated alert",
          ids_in_order.index("OLD1") > ids_in_order.index("MID1"))

@with_tmp_data
def test_space_weather_handles_noaa_native_newest_first_order_too(tmp):
    # NOAA'nın bilinen gerçek davranışı: zaten en yeniden en eskiye sıralı
    # veriyor. Script bunu da doğru işlemeli (ters sıralamamalı).
    out = os.path.join(tmp, "data", "space_weather.json")

    def fake_fetch(url, label):
        if "alerts" in url:
            return [
                {"product_id": "NEWEST", "issue_datetime": "2026-12-18 14:57:31.720", "message": "m"},
                {"product_id": "SECOND", "issue_datetime": "2026-12-17 08:36:08.173", "message": "m"},
                {"product_id": "OLDEST", "issue_datetime": "2026-11-24 14:19:26.753", "message": "m"},
            ]
        return None

    fetch_space_weather.fetch = fake_fetch
    import io, contextlib
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        fetch_space_weather.main()
    data = json.load(open(out, encoding="utf-8"))
    ids_in_order = [a["product_id"] for a in data["alerts"]]
    check("space_weather: already-sorted (newest-first) NOAA order is preserved correctly",
          ids_in_order == ["NEWEST", "SECOND", "OLDEST"])

@with_tmp_data
def test_space_weather_keeps_old_alerts_when_source_unreachable(tmp):
    out = os.path.join(tmp, "data", "space_weather.json")
    old_payload = {"updated_utc": "2026-12-19T00:00:00Z", "alerts": [{"product_id": "OLD-GOOD", "issue_datetime": "x", "message": "m"}],
                   "kp_latest": {"time_tag": "x", "kp": 1.0}, "xray_latest": None,
                   "source": {}, "aurora_map_url": "", "note_tr": "", "note_en": ""}
    with open(out, "w", encoding="utf-8") as f:
        json.dump(old_payload, f)

    def fake_fetch(url, label):
        return None  # tüm NOAA uçları erişilemez

    fetch_space_weather.fetch = fake_fetch
    import io, contextlib
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        fetch_space_weather.main()
    data = json.load(open(out, encoding="utf-8"))
    check("space_weather: alerts untouched (old preserved) when NOAA totally unreachable",
          data["alerts"] == old_payload["alerts"])

test_space_weather_alerts_sorted_newest_first_even_if_source_is_not()
test_space_weather_handles_noaa_native_newest_first_order_too()
test_space_weather_keeps_old_alerts_when_source_unreachable()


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
    def fake_fetch(url, *args, **kwargs):  # fetch_games.fetch(url, label) imzasına uyum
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
    def fake_fetch(url, *args, **kwargs):  # fetch_games.fetch(url, label) imzasına uyum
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
    def fake_fetch(url, *args, **kwargs):  # fetch_games.fetch(url, label) imzasına uyum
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

# ---------- fetch_gold.py ----------
import fetch_gold

@with_tmp_data
def test_gold_skips_rewrite_when_source_unchanged(tmp):
    from datetime import datetime, timedelta
    code = next(iter(fetch_gold.MAP))
    stamp = (datetime.utcnow() + timedelta(hours=3) - timedelta(hours=1)).strftime("%Y-%m-%d %H:%M:%S")
    fetch_gold.fetch = lambda: {"son_guncelleme": stamp, "altin_ve_emtia": {code: {"alis": "100", "satis": "101"}}}
    import io, contextlib
    with contextlib.redirect_stdout(io.StringIO()):
        fetch_gold.main()
    out = os.path.join(tmp, "data", "gold.json")
    first = open(out, encoding="utf-8").read()
    import time; time.sleep(1.1)
    with contextlib.redirect_stdout(io.StringIO()):
        fetch_gold.main()
    check("gold: unchanged source -> file not rewritten (no updated_utc-only commit)", open(out, encoding="utf-8").read() == first)
    fetch_gold.fetch = lambda: {"son_guncelleme": stamp, "altin_ve_emtia": {code: {"alis": "200", "satis": "201"}}}
    with contextlib.redirect_stdout(io.StringIO()):
        fetch_gold.main()
    check("gold: changed prices -> file rewritten", open(out, encoding="utf-8").read() != first)

test_gold_skips_rewrite_when_source_unchanged()

# ---------- fetch_earthquakes.py ----------
import fetch_earthquakes

@with_tmp_data
def test_earthquakes_afad_only(tmp):
    out = os.path.join(tmp, "data", "earthquakes.json")
    fetch_earthquakes.OUT = out
    called = []
    def fake_fetch(url, label):
        called.append(url)
        return [{"eventID": "1", "date": "2026-12-19T21:49:22", "latitude": "38.9", "longitude": "43.6",
                 "depth": "7", "magnitude": "2.4", "type": "ML", "province": "Van", "district": "Muradiye"}]
    fetch_earthquakes.fetch = fake_fetch
    import io, contextlib
    with contextlib.redirect_stdout(io.StringIO()):
        fetch_earthquakes.main()
    data = json.load(open(out, encoding="utf-8"))
    check("earthquakes: only AFAD is requested server-side (USGS moved to browser)", len(called) == 1 and "afad" in called[0])
    check("earthquakes: no stale world fields written", "dunya" not in data and "summary_world_24h" not in data)
    check("earthquakes: AFAD events written", len(data["turkiye"]) == 1)

@with_tmp_data
def test_earthquakes_keeps_old_when_afad_down(tmp):
    out = os.path.join(tmp, "data", "earthquakes.json")
    fetch_earthquakes.OUT = out
    old = {"turkiye": [{"id": "old"}], "updated_utc": "2026-12-19T00:00:00Z"}
    json.dump(old, open(out, "w", encoding="utf-8"))
    fetch_earthquakes.fetch = lambda url, label: None
    import io, contextlib
    with contextlib.redirect_stdout(io.StringIO()):
        fetch_earthquakes.main()
    check("earthquakes: old data preserved when AFAD unreachable", json.load(open(out, encoding="utf-8")) == old)

test_earthquakes_afad_only()
test_earthquakes_keeps_old_when_afad_down()

# ---------- sağlamlaştırma: kesinti, doğrulama, atomik yazım ----------
import subprocess, kiv_io

@with_tmp_data
def test_fx_network_outage_keeps_old_and_exits_zero(tmp):
    out = os.path.join(tmp, "data", "fx.json"); fetch_fx.OUT = out
    old = {"rate_date": "2026-12-18", "rates": {"USD": 0.0194, "EUR": 0.0181, "GBP": 0.0152}}
    json.dump(old, open(out, "w", encoding="utf-8"))
    def boom(url):
        raise fetch_fx.SourceUnavailable("test: zaman aşımı")
    fetch_fx.fetch = boom
    code = 0
    try:
        fetch_fx.main()
    except fetch_fx.SourceUnavailable:
        code = "raised"   # __main__ bloğu bunu yakalayıp 0 ile çıkar
    check("fx: outage raises SourceUnavailable (handled as soft failure in __main__)", code == "raised")
    check("fx: outage leaves old fx.json untouched", json.load(open(out, encoding="utf-8")) == old)

@with_tmp_data
def test_atomic_write_never_leaves_partial_file(tmp):
    path = os.path.join(tmp, "data", "x.json")
    kiv_io.write_json_atomic(path, {"a": 1})
    class Bad: pass
    try:
        kiv_io.write_json_atomic(path, {"a": Bad()})
    except TypeError:
        pass
    leftovers = [f for f in os.listdir(os.path.dirname(path)) if f.startswith(".tmp-")]
    check("atomic: failed serialization keeps previous valid file", json.load(open(path)) == {"a": 1})
    check("atomic: no temp files left behind", not leftovers)

def test_validate_rejects_and_restores_broken_file():
    d = tempfile.mkdtemp()
    run = lambda *a: subprocess.run(list(a), cwd=d, capture_output=True, text=True)
    run("git", "init", "-q"); run("git", "config", "user.email", "t@t"); run("git", "config", "user.name", "t")
    os.makedirs(os.path.join(d, "data"))
    good = {"updated_utc": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "turkiye": [{"id": "1"}], "summary_tr_24h": {"count": 1}}
    f = os.path.join(d, "data", "earthquakes.json")
    json.dump(good, open(f, "w")); run("git", "add", "."); run("git", "commit", "-qm", "init")
    open(f, "w").write('{"turkiye": [')  # yarım/bozuk JSON
    r = run(sys.executable, "-I", os.path.join(os.path.abspath(HERE), "validate_data.py"), "earthquakes", "data/earthquakes.json")
    check("validate: broken JSON -> exit 1", r.returncode == 1)
    check("validate: broken JSON restored to last valid version", json.load(open(f)) == good)
    json.dump({"turkiye": [], "summary_tr_24h": {}, "updated_utc": good["updated_utc"]}, open(f, "w"))
    r = run(sys.executable, "-I", os.path.join(os.path.abspath(HERE), "validate_data.py"), "earthquakes", "data/earthquakes.json")
    check("validate: empty event list rejected (does not overwrite valid data)", r.returncode == 1 and json.load(open(f)) == good)
    old = dict(good, updated_utc="2026-01-01T00:00:00Z"); json.dump(old, open(f, "w"))
    r = run(sys.executable, "-I", os.path.join(os.path.abspath(HERE), "validate_data.py"), "earthquakes", "data/earthquakes.json")
    check("validate: long-stale data -> exit 2 (real outage is reported)", r.returncode == 2)

test_fx_network_outage_keeps_old_and_exits_zero()
test_atomic_write_never_leaves_partial_file()
test_validate_rejects_and_restores_broken_file()

print()
failed = [n for n, ok in results if not ok]
print(f"{len(results)-len(failed)}/{len(results)} passed")
if failed:
    print("FAILED:", failed)
    sys.exit(1)
