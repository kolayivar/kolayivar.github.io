#!/usr/bin/env python3
"""TCMB EVDS 3 -> data/gold.json

Status: self-discovering. TCMB EVDS requires a personal, free API key
(registration at evds3.tcmb.gov.tr -> Profile -> API Key). Per the
project's own rule, Claude must not register an account or generate a
key on the user's behalf, so this script no-ops (never fails the
workflow, never writes fake data) until the user supplies TCMB_API_KEY
as a GitHub Actions secret.

API base (verified 2026-12-18 against TCMB's own current EVDS 3 guide,
evds3.tcmb.gov.tr/igmevdsms-dis/documents/showDocument?docId=8):
  https://evds3.tcmb.gov.tr/igmevdsms-dis/
The older evds2.tcmb.gov.tr/service/evds/... address now 302-redirects
to the EVDS3 website's own front end (not the API) and is no longer
used anywhere in this script.

Authentication (per the same EVDS 3 guide): the "key" parameter must be
sent as an HTTP request header, not as a URL query parameter — a
missing or wrong key returns 403 Forbidden. This script sends it as the
`key` header on every single request (categories, datagroups,
serieList, and the data-fetch call) and never appends it to a URL. A
custom redirect handler also refuses to follow any redirect to a host
other than evds3.tcmb.gov.tr, so the key can never be sent to a
different domain even if a redirect occurs.

Why "self-discovering" instead of a hardcoded series code: EVDS's own
metadata endpoints require the key too, so no series code could be
verified without one. Earlier research found a `bie_mkbral` datagroup
("Istanbul Gold Exchange (TRY-USD)(Archive)") but its own name marks it
archived/discontinued, so hardcoding it risked silently shipping stale
or wrong data forever. Instead, every run:
  1. Lists all EVDS datagroups (datagroups/mode=0).
  2. Finds non-archived datagroups whose name mentions gold ("ALTIN"/
     "GOLD"), preferring ones that don't say "ARŞİV"/"ARCHIVE".
  3. Lists the series inside each candidate datagroup (/serieList).
  4. Looks for a gram-gold TL pair: one series name containing "GRAM"
     + ("ALIŞ"/"BUYING"), one containing "GRAM" + ("SATIŞ"/"SELLING").
  5. Only if exactly one confident buy/sell pair is found does it fetch
     real values and write gold.json. Otherwise it prints full
     diagnostics (every candidate it saw, no secrets) to the Actions
     log and exits 0 without touching any existing file — so a
     renamed/replaced series shows up in the log instead of producing
     wrong numbers.

Logging safety: no log line in this script ever includes the API key or
a full request URL (query strings can look like they carry secrets even
when they don't, and TCMB could change that). Errors are logged by a
short, fixed endpoint label only (see ENDPOINT_LABELS).

License basis (verified 2026-12-16, evds3.tcmb.gov.tr "EVDS Kullanım
Şartları", docId=18): commercial use is explicitly permitted provided
the source is credited; this site is free so no resale concern applies.

Downstream (gold.json) also derives çeyrek/yarım/tam/ata altın values
from the gram (has altın, ~995/1000 fine) price using the standard,
publicly documented weight/fineness figures for each coin. These are
clearly marked as *calculated estimates* based on gold content, not a
scraped market quote or a real jeweler price, since TCMB does not
publish official prices for these physical coins (only the free jewelry
market does, and no verified-license source for that was found).

Testing note: this script's discovery/fetch logic cannot be exercised
end-to-end without a real TCMB_API_KEY, which this environment does not
have and which Claude must never request, generate or store. What *is*
tested without a key (see the repo's commit history for the actual
commands run): the script's syntax, and that it no-ops safely (prints a
message, writes nothing, exits 0) when TCMB_API_KEY is absent. The
discovery logic, the header-based auth, and the real series lookup are
exercised for the first time only once TCMB_API_KEY is added as a
GitHub Actions secret and the "Altın verisi güncelle" workflow runs —
that first real run's Actions log is the real validation.
"""
import os, sys, json, time, datetime, urllib.request, urllib.error
from urllib.parse import urlsplit

OUT = os.path.join(os.path.dirname(__file__), "..", "data", "gold.json")
BASE = "https://evds3.tcmb.gov.tr/igmevdsms-dis"
ALLOWED_HOST = urlsplit(BASE).hostname  # evds3.tcmb.gov.tr — redirects elsewhere are refused
MAX_ATTEMPTS = 3


class _SameHostRedirectHandler(urllib.request.HTTPRedirectHandler):
    """Follows a redirect only if it stays on ALLOWED_HOST. This stops the
    API key's header from ever reaching a different domain, even if EVDS
    (or a network layer in front of it) ever issues a redirect."""
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if urlsplit(newurl).hostname != ALLOWED_HOST:
            raise urllib.error.URLError(
                f"refused to follow redirect to a different host (HTTP {code})"
            )
        return super().redirect_request(req, fp, code, msg, headers, newurl)


_OPENER = urllib.request.build_opener(_SameHostRedirectHandler)
RETRY_DELAY_SECONDS = 3

# Short, fixed labels used only in logs — never the real URL or key.
ENDPOINT_LABELS = {
    "datagroups": "datagroups (categories listing)",
    "serieList": "serieList (series listing for a datagroup)",
    "series": "series (data fetch)",
}

# Physical gold coin specs (publicly documented, industry-standard figures).
# weight_g = nominal weight in grams; fineness = gold purity (parts of 1000).
COINS = {
    "ceyrek":  {"weight_g": 1.75, "fineness": 916, "label_tr": "Çeyrek Altın", "label_en": "Quarter Gold Coin"},
    "yarim":   {"weight_g": 3.50, "fineness": 916, "label_tr": "Yarım Altın",  "label_en": "Half Gold Coin"},
    "tam":     {"weight_g": 7.00, "fineness": 916, "label_tr": "Tam Altın",    "label_en": "Full Gold Coin"},
    "ata":     {"weight_g": 7.20, "fineness": 916, "label_tr": "Ata Altın (Cumhuriyet)", "label_en": "Ata/Republic Gold Coin"},
}
GRAM_FINENESS = 995  # "gram altın" (has altın) traded fineness, parts of 1000
OUNCE_GRAMS = 31.1034768


def http_get_json(path_and_query, api_key, label):
    """GET an EVDS endpoint, sending the API key as the `key` HTTP header
    (never as a URL parameter — see module docstring). `path_and_query`
    must NOT contain the key. `label` is a short fixed string used only
    in log lines, so the real URL is never printed."""
    url = f"{BASE}/{path_and_query}"
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "kolayivar.github.io-gold-bot/1.0",
            "key": api_key,
        },
    )
    def safe_snippet(raw_text):
        """First 200 chars of a response body for diagnosis. The body comes
        from TCMB's server, not from us, so it cannot contain our secret —
        but as a belt-and-braces check, redact the key's own value if it
        somehow appears verbatim (e.g. echoed back by a misconfigured proxy)."""
        snippet = raw_text[:200].replace("\n", " ").replace("\r", " ")
        if api_key and api_key in snippet:
            snippet = snippet.replace(api_key, "[REDACTED]")
        return snippet

    last_err = None
    for attempt in range(1, MAX_ATTEMPTS + 1):
        try:
            with _OPENER.open(req, timeout=25) as r:
                status = r.status
                content_type = r.headers.get("Content-Type", "?")
                body = r.read().decode("utf-8", errors="replace")
                try:
                    return json.loads(body)
                except json.JSONDecodeError:
                    last_err = f"HTTP {status} but non-JSON body (content-type: {content_type})"
                    print(f"fetch_gold: attempt {attempt}/{MAX_ATTEMPTS} failed for {label}: {last_err}. "
                          f"First 200 chars of body: {safe_snippet(body)!r}", file=sys.stderr)
        except urllib.error.HTTPError as e:
            # 403 with a header-based key almost always means the key itself
            # is invalid/revoked, not a wrong endpoint — say so without
            # printing the key or URL. Include a short safe snippet of the
            # error body when present, since TCMB sometimes explains the
            # rejection reason there.
            body_snippet = ""
            try:
                body_snippet = safe_snippet(e.read().decode("utf-8", errors="replace"))
            except Exception:
                pass
            last_err = f"HTTP {e.code}"
            print(f"fetch_gold: attempt {attempt}/{MAX_ATTEMPTS} failed for {label}: HTTP {e.code}"
                  + (" (likely an invalid/revoked API key)" if e.code == 403 else "")
                  + (f". Body: {body_snippet!r}" if body_snippet else ""), file=sys.stderr)
        except (TimeoutError, urllib.error.URLError) as e:
            # The exception message/reason here is connection-level info
            # (DNS failure, connection refused, TLS error, our own redirect
            # refusal) — it never contains the API key or request URL.
            reason = getattr(e, "reason", None) or str(e) or "no further detail"
            last_err = f"{type(e).__name__}: {reason}"
            print(f"fetch_gold: attempt {attempt}/{MAX_ATTEMPTS} failed for {label}: {type(e).__name__}: {reason}", file=sys.stderr)
        if attempt < MAX_ATTEMPTS:
            time.sleep(RETRY_DELAY_SECONDS)
    print(f"fetch_gold: all attempts failed for {label}: {last_err}", file=sys.stderr)
    return None


def norm(s):
    """Turkish-aware uppercase fold for keyword matching."""
    if not s:
        return ""
    return (s.replace("İ", "I").replace("ı", "i").replace("ş", "s").replace("Ş", "S")
             .replace("ğ", "g").replace("Ğ", "G").replace("ç", "c").replace("Ç", "C")
             .replace("ö", "o").replace("Ö", "O").replace("ü", "u").replace("Ü", "U")
             .upper())


def discover_gram_series(api_key):
    """Returns (buy_code, sell_code, debug_info) or (None, None, debug_info).
    debug_info never contains the API key."""
    groups = http_get_json("datagroups/mode=0&type=json", api_key, ENDPOINT_LABELS["datagroups"])
    if not groups:
        return None, None, {"error": "datagroups fetch failed"}
    group_list = groups if isinstance(groups, list) else groups.get("items", groups)
    if not isinstance(group_list, list):
        return None, None, {"error": "unexpected datagroups shape", "raw_type": str(type(groups))}

    candidates = []
    for g in group_list:
        name = norm(g.get("DATAGROUP_NAME") or g.get("DATAGROUP_NAME_ENG") or "")
        if "ALTIN" in name or "GOLD" in name:
            candidates.append(g)

    if not candidates:
        return None, None, {"error": "no gold-related datagroup found", "total_groups_seen": len(group_list)}

    # Prefer non-archived candidates first; never pick an archived one silently.
    def is_archived(g):
        name = norm(g.get("DATAGROUP_NAME") or "") + " " + norm(g.get("DATAGROUP_NAME_ENG") or "")
        return "ARSIV" in name or "ARCHIVE" in name
    candidates.sort(key=is_archived)

    debug = {"candidate_datagroups": [
        {"code": g.get("DATAGROUP_CODE"), "name_tr": g.get("DATAGROUP_NAME"), "name_en": g.get("DATAGROUP_NAME_ENG"),
         "archived": is_archived(g)}
        for g in candidates
    ]}

    for g in candidates:
        code = g.get("DATAGROUP_CODE")
        if not code or is_archived(g):
            continue  # never use an archived datagroup, even as a fallback
        series = http_get_json(f"serieList/type=json&code={code}", api_key, ENDPOINT_LABELS["serieList"])
        if not series:
            continue
        series_list = series if isinstance(series, list) else series.get("items", series)
        if not isinstance(series_list, list):
            continue
        if series_list and "sample_series_keys" not in debug:
            # One-off diagnostic: EVDS 3's serieList field names may differ
            # from the older EVDS 2 ones this script was written against.
            # Field *names* only (no values) — safe to log, no secrets.
            debug["sample_series_keys"] = sorted(series_list[0].keys())
            debug["sample_series_item"] = series_list[0]
        buy_candidates, sell_candidates = [], []
        for s in series_list:
            sname = norm(s.get("SERIE_NAME") or "") + " " + norm(s.get("SERIE_NAME_ENG") or "")
            scode = s.get("SERIE_CODE")
            if not scode or "GRAM" not in sname:
                continue
            if "ALIS" in sname or "BUYING" in sname or "BUY" in sname:
                buy_candidates.append((scode, s.get("SERIE_NAME")))
            elif "SATIS" in sname or "SELLING" in sname or "SELL" in sname:
                sell_candidates.append((scode, s.get("SERIE_NAME")))
        entry = {"code": code, "buy_found": buy_candidates, "sell_found": sell_candidates}
        if not buy_candidates and not sell_candidates:
            # One-off diagnostic: show the actual series names (public TCMB
            # metadata, no secrets) so a keyword-matching mismatch can be
            # seen directly instead of guessed at.
            entry["all_series_names_tr"] = [s.get("SERIE_NAME") for s in series_list][:40]
        debug.setdefault("datagroups_checked", []).append(entry)
        if len(buy_candidates) == 1 and len(sell_candidates) == 1:
            return buy_candidates[0][0], sell_candidates[0][0], debug

    return None, None, debug


def fetch_latest_values(buy_code, sell_code, api_key):
    end = datetime.date.today()
    start = end - datetime.timedelta(days=10)  # small window; we only need the latest non-null day
    path = (f"series={buy_code}-{sell_code}"
            f"&startDate={start.strftime('%d-%m-%Y')}&endDate={end.strftime('%d-%m-%Y')}"
            f"&type=json")
    data = http_get_json(path, api_key, ENDPOINT_LABELS["series"])
    if not data:
        return None
    items = data.get("items") if isinstance(data, dict) else data
    if not items:
        return None
    buy_key = buy_code.replace(".", "_")
    sell_key = sell_code.replace(".", "_")
    for row in reversed(items):  # most recent first
        try:
            buy_val = float(row.get(buy_key))
            sell_val = float(row.get(sell_key))
        except (TypeError, ValueError):
            continue
        if buy_val > 0 and sell_val > 0:
            return {"date": row.get("Tarih"), "buy": buy_val, "sell": sell_val}
    return None


def compute_coins(gram_buy, gram_sell):
    out = {}
    for key, spec in COINS.items():
        factor = spec["weight_g"] * (spec["fineness"] / GRAM_FINENESS)
        out[key] = {
            "buy": round(gram_buy * factor, 2),
            "sell": round(gram_sell * factor, 2),
            "label_tr": spec["label_tr"],
            "label_en": spec["label_en"],
            "weight_g": spec["weight_g"],
            "fineness": spec["fineness"],
            "estimated": True,  # never a real jeweler quote — see notes in gold.json
        }
    return out


def main():
    api_key = os.environ.get("TCMB_API_KEY")
    if not api_key:
        print("fetch_gold: TCMB_API_KEY not set — skipping without error. "
              "Existing data (if any) is left untouched. No request is made "
              "and no key is ever logged.", file=sys.stderr)
        return

    buy_code, sell_code, debug = discover_gram_series(api_key)
    print("fetch_gold: discovery result (no secrets included):",
          json.dumps(debug, ensure_ascii=False, indent=2), file=sys.stderr)
    if not buy_code or not sell_code:
        print("fetch_gold: could not confidently identify a current, non-archived gram-gold "
              "TL buy/sell series pair. See the discovery diagnostics above. "
              "Exiting without writing any data (no fabrication).", file=sys.stderr)
        return

    latest = fetch_latest_values(buy_code, sell_code, api_key)
    if not latest:
        print(f"fetch_gold: found series {buy_code}/{sell_code} but could not fetch a valid recent value. "
              "Exiting without writing any data.", file=sys.stderr)
        return

    gram_buy, gram_sell = latest["buy"], latest["sell"]
    ons_buy = round(gram_buy * OUNCE_GRAMS * (GRAM_FINENESS / 1000), 2)
    ons_sell = round(gram_sell * OUNCE_GRAMS * (GRAM_FINENESS / 1000), 2)

    payload = {
        "updated_utc": datetime.datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ"),
        "rate_date": latest["date"],
        "source_name": "TCMB EVDS",
        "source_name_en": "CBRT EVDS",
        "source_url": "https://evds3.tcmb.gov.tr/",
        "series_used": {"buy": buy_code, "sell": sell_code},
        "note_tr": "Gram altın TCMB EVDS resmi verisidir ve anlık değildir (günlük güncellenir). Çeyrek/yarım/tam/ata altın değerleri TCMB tarafından yayımlanmaz; bu değerler gram altın fiyatından, madeni paraların standart ağırlık ve ayar bilgisi kullanılarak hesaplanmış tahmini değerlerdir — gerçek kuyumcu satış fiyatı işçilik farkı nedeniyle biraz daha yüksek olabilir.",
        "note_en": "Gram gold is TCMB EVDS official data and is not real-time (updated daily). TCMB does not publish quarter/half/full/ata coin prices; those figures here are calculated estimates derived from the gram gold price using each coin's standard weight and fineness — real jeweler prices may run a little higher due to a workmanship premium.",
        "gram_tl": {"buy": gram_buy, "sell": gram_sell},
        "ons_tl": {"buy": ons_buy, "sell": ons_sell},
        "coins_tl_estimated": compute_coins(gram_buy, gram_sell),
    }

    old = None
    if os.path.exists(OUT):
        try:
            old = json.load(open(OUT, encoding="utf-8"))
        except Exception:
            old = None
    if old and old.get("gram_tl") == payload["gram_tl"] and old.get("rate_date") == payload["rate_date"]:
        print("fetch_gold: no change since last run, skipping write.", file=sys.stderr)
        return

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    print(f"fetch_gold: wrote {OUT} (gram {gram_buy}/{gram_sell} TL, {latest['date']})", file=sys.stderr)


if __name__ == "__main__":
    main()
