#!/usr/bin/env python3
"""CheapShark API -> data/games.json
Free, public, no API key. ToS requirements honored here:
 - uses CheapShark's own redirect/deal links (never a raw store URL)
 - does not bulk-cache the whole catalog; fetches a small, bounded set
 - low frequency (same schedule as the fx job, a few times a day)
 - attribution to CheapShark is rendered on the page, not just stored here
 - 429 / Retry-After is respected (if hit, we just keep the existing file)
Docs: https://apidocs.cheapshark.com/

2026-12-18 hata notu: CheapShark'ın Cloudflare koruması zaman zaman
GitHub Actions gibi veri merkezi IP'lerinden gelen istekleri HTTP 403
ile reddediyor (bu CheapShark'a özgü, bilinen/aralıklı bir davranıştır —
script'teki bir hatadan kaynaklanmaz). Bu durumda script'in yapması
gereken: sonsuz denememek, eski veriyi KORUMAK, ve nedeni GITHUB_STEP_SUMMARY'ye
açıkça yazmaktır — asla sessizce eski veriyi güncelmiş gibi göstermemek.
"""
import json, sys, time, urllib.request, urllib.error, datetime, os
import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
from kiv_io import write_json_atomic

OUT = os.path.join(os.path.dirname(__file__), "..", "data", "games.json")
STORES_CACHE = os.path.join(os.path.dirname(__file__), "..", "data", "_stores_cache.json")
UA = "kolayivar.github.io-games-bot/1.0 (+https://kolayivar.github.io/licenses/)"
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


class FetchFailed(Exception):
    """Belirli, teşhis edilebilir bir nedenle (403/429/5xx/timeout/JSON
    hatası) veri çekilemedi. Çağıran taraf eski veriyi korur."""
    def __init__(self, reason):
        super().__init__(reason)
        self.reason = reason


def fetch(url, label):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    last_reason = None
    for attempt in range(1, MAX_ATTEMPTS + 1):
        try:
            with urllib.request.urlopen(req, timeout=20) as r:
                body = r.read().decode("utf-8", errors="replace")
            try:
                return json.loads(body)
            except json.JSONDecodeError:
                raise FetchFailed(f"{label}: JSON ayrıştırma hatası (geçersiz yanıt gövdesi)")
        except urllib.error.HTTPError as e:
            if e.code == 403:
                # Bilinen CheapShark/Cloudflare davranışı: veri merkezi IP'lerini
                # zaman zaman engelliyor. Tekrar denemek yardımcı olmaz; hemen
                # vazgeç ve eski veriyi koru.
                raise FetchFailed(f"{label}: HTTP 403 Forbidden (CheapShark/Cloudflare bu isteği "
                                  f"reddetti — bilinen, script kaynaklı olmayan bir engelleme; "
                                  f"eski veri korunuyor)")
            if e.code == 429:
                retry = e.headers.get("Retry-After")
                raise FetchFailed(f"{label}: HTTP 429 rate limited (Retry-After={retry}); eski veri korunuyor")
            if 500 <= e.code < 600:
                last_reason = f"{label}: HTTP {e.code} sunucu hatası"
                if attempt < MAX_ATTEMPTS:
                    time.sleep(5 * attempt)
                    continue
                raise FetchFailed(last_reason + " (tüm denemeler başarısız)")
            # Diğer HTTP hataları (401/404 vb.) — tekrar denemenin anlamı yok.
            raise FetchFailed(f"{label}: HTTP {e.code} {e.reason}")
        except (TimeoutError, urllib.error.URLError) as e:
            last_reason = f"{label}: bağlantı hatası ({type(e).__name__}: {getattr(e, 'reason', e)})"
            if attempt < MAX_ATTEMPTS:
                time.sleep(5 * attempt)
                continue
            raise FetchFailed(last_reason + " (tüm denemeler başarısız)")
    raise FetchFailed(last_reason or f"{label}: bilinmeyen hata")


def load_stores():
    # cache store names locally to avoid re-fetching /stores every run
    if os.path.exists(STORES_CACHE):
        age_days = (time.time() - os.path.getmtime(STORES_CACHE)) / 86400
        if age_days < 30:
            with open(STORES_CACHE, encoding="utf-8") as f:
                return json.load(f)
    stores = fetch("https://www.cheapshark.com/api/1.0/stores", "stores")
    mapping = {s["storeID"]: s["storeName"] for s in stores if s.get("isActive")}
    os.makedirs(os.path.dirname(STORES_CACHE), exist_ok=True)
    with open(STORES_CACHE, "w", encoding="utf-8") as f:
        json.dump(mapping, f, ensure_ascii=False, indent=2)
    return mapping


def main():
    old = None
    if os.path.exists(OUT):
        try:
            with open(OUT, encoding="utf-8") as f:
                old = json.load(f)
        except Exception:
            old = None

    try:
        stores = load_stores()
        # Small, bounded requests: top free-to-grab deals, top discounted deals.
        free = fetch("https://www.cheapshark.com/api/1.0/deals?upperPrice=0&pageSize=12&sortBy=recent", "deals (free)")
        hot = fetch("https://www.cheapshark.com/api/1.0/deals?pageSize=12&sortBy=Deal%20Rating", "deals (hot)")
    except FetchFailed as e:
        summary(f"### ⚠️ Oyun fırsatları güncellenemedi\n\n**Neden:** {e.reason}\n\n"
                 + (f"Eski veri (**{old.get('updated_utc', '?')}** tarihli) olduğu gibi korunuyor; "
                    "sitede bayat veri 'güncel' gibi gösterilmiyor (freshness uyarısı devreye girer)."
                    if old else "Daha önce başarılı bir veri de yok; site 'veri bulunamadı' durumunu gösterecek."))
        # Script hatasız çıkar: bu beklenen, ele alınan bir durumdur — iş akışını
        # kırmaya veya tekrarlayan sahte 'build failed' gürültüsüne gerek yok.
        # Hata nedeni hem log'da hem Step Summary'de açıkça görünür durumda.
        return 0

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
        summary("### ⚠️ Oyun fırsatları güncellenemedi\n\n**Neden:** CheapShark boş yanıt döndürdü "
                 "(geçerli JSON ama hiç kayıt yok). Eski veri korunuyor.")
        return 0

    payload = {
        "updated_utc": datetime.datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ"),
        "source_name": "CheapShark API",
        "source_url": "https://www.cheapshark.com/",
        "free_games": free_list,
        "hot_deals": hot_list,
    }

    if old and old.get("free_games") == payload["free_games"] and old.get("hot_deals") == payload["hot_deals"]:
        summary("fetch_games: değişiklik yok, yazılmadı.")
        return 0

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    write_json_atomic(OUT, payload, indent=2)
    summary(f"### ✅ Oyun fırsatları güncellendi\n\n{len(free_list)} ücretsiz, {len(hot_list)} indirimli fırsat yazıldı.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
