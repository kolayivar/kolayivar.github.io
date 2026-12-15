#!/usr/bin/env python3
"""TCMB EVDS -> data/gold.json  (GOLD MODULE — AWAITING API KEY)

Status: NOT YET ACTIVE. TCMB EVDS requires a personal, free API key
(registration at evds2.tcmb.gov.tr -> Profile -> API Key). Per the
project's own rule, Claude must not register an account or generate a
key on the user's behalf, so this script intentionally no-ops until the
user supplies TCMB_API_KEY as a GitHub Actions secret.

License basis (verified 2026-12-16, evds3.tcmb.gov.tr "EVDS Kullanım
Şartları", docId=18): commercial use is explicitly permitted provided
the source is credited; the data must not be resold to end users as a
separate paid add-on (not applicable here — this site is free). No
advertising restriction exists in these terms (unlike Open-Meteo).

Once a key is available:
  1. Set it as the GitHub Actions secret TCMB_API_KEY (never commit it).
  2. Use the key to browse EVDS categories/series (requires auth) and
     confirm the exact current series code for gram altın (TRY) —
     the old archived series seen during research (bie_mkbral,
     "Arşiv") looked discontinued and should NOT be used without
     checking for its current replacement.
  3. Replace the SERIES placeholder below and remove the early-exit.
  4. Re-run scripts/test_fetchers.py-style tests before wiring the page.
"""
import os, sys, json, datetime

OUT = os.path.join(os.path.dirname(__file__), "..", "data", "gold.json")
SERIES = None  # TODO: confirm real EVDS series code once API key is available

def main():
    api_key = os.environ.get("TCMB_API_KEY")
    if not api_key or not SERIES:
        print("fetch_gold: no TCMB_API_KEY / series code configured yet — "
              "skipping without error. Existing data (if any) is left untouched.",
              file=sys.stderr)
        return  # exit 0 on purpose: this must never fail the workflow run

    # --- intentionally not implemented further until the key exists ---
    # The real fetch will follow the exact same pattern as fetch_fx.py:
    # fetch -> validate non-empty -> compare to existing file -> write
    # only on change -> never raise on a bad/empty API response.
    raise NotImplementedError("Gold fetch logic pending TCMB_API_KEY + series confirmation")

if __name__ == "__main__":
    main()
