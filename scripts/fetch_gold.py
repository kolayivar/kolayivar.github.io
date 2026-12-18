#!/usr/bin/env python3
"""Mehis Kuyumculuk fiyat API -> data/gold.json

Kolayı Var'ın altın fiyatları sayfaları (TR: /altin-fiyatlari/, EN:
/en/gold-prices/) ve ana sayfadaki "Bugün" veri şeridi bu dosyayı okur.

TCMB EVDS'in gram altın için AYRI bir alış/satış serisi yayınlamadığı
(yalnızca tek taraflı bir "satış fiyatı" referansı olduğu, bkz. bie_mkaltytl)
2026-12-18'de doğrulanmış bir gerçekti. Bu yüzden altın verisi artık
TCMB EVDS yerine Mehis Kuyumculuk'un kendi fiyat tahtası API'sinden
(https://mehis.com.tr/fiyat-api) alınır — kullanım şartları ücretsiz ve
ticari kullanıma izin veriyor (bkz. https://mehis.com.tr/fiyat-api/sartlar).

Önemli: bu, TÜRKİYE GENELİNİN veya resmî bir piyasa ortalamasının fiyatı
DEĞİLDİR — tek bir kuyumcunun (Mehis Kuyumculuk) kendi fiyat tahtasıdır.
Sayfalarda bu açıkça belirtilir ve kaynağa tıklanabilir bir atıf linki
(şartların zorunlu kıldığı gibi) eklenir.

Güvenlik:
  - API anahtarı yalnızca `X-Mehis-Anahtar` HTTP header'ı ile gönderilir,
    asla URL'ye eklenmez.
  - Hiçbir log satırı anahtarı, tam URL'yi veya API yanıtının tamamını
    içermez (yalnızca HTTP durum kodu + içerik türü + güvenli kısa özet).
  - Yönlendirmeler yalnızca api.mehis.com.tr üzerinde kalırsa izlenir;
    başka bir domaine giden bir yönlendirme reddedilir (anahtar sızmaz).

Kalemler: API'nin gerçekten listelediği ürün kodları kullanılır
(/v1/kalemler ile doğrulanır); olmayan bir ürün asla uydurulmaz. Bir kod
API'nin kalem listesinde yoksa o kalem sessizce atlanır ve teşhis
bilgisine (loglara) yazılır.

Önbellekleme/limit: Mehis CDN'i fiyatları 20 saniye önbelleğe alıyor ve
bizden de en az 20 saniye önbellekleme bekliyor; bu script günde 2 kez
(cron) çalıştığı için limitin (dakikada 10 istek) çok altındadır.

API başarısız olursa veya 503 "fiyatlar_durduruldu" dönerse hiçbir veri
yazılmaz / eski veri olduğu gibi bırakılır — asla sahte veya bayat veri
"güncel" gibi sunulmaz.
"""
import os
import sys
import json
import time
import datetime
import urllib.request
import urllib.error
from urllib.parse import urlsplit

OUT = os.path.join(os.path.dirname(__file__), "..", "data", "gold.json")
BASE = "https://api.mehis.com.tr"
ALLOWED_HOST = urlsplit(BASE).hostname  # api.mehis.com.tr — başka domaine giden yönlendirme reddedilir
MAX_ATTEMPTS = 3
RETRY_DELAY_SECONDS = 5

# Kolayı Var'ın kart adları -> Mehis'in gerçek kalem kodları (doküman ve
# /v1/kalemler ile doğrulanmıştır, bkz. docId yok ama https://mehis.com.tr/fiyat-api.md).
# "gram" burada 22 ayar işlenmiş gram altını, "kulce" ise 24 ayar (has) külçe
# altını temsil eder — ikisi farklı ürünlerdir, birbirine karıştırılmaz.
WANTED_ITEMS = {
    "gram": "islenmis-gram22",
    "kulce": "kulce-kulce-1",
    "bilezik22": "islenmis-bilezik22",
    "ceyrek": "zyeni-ceyrek",
    "yarim": "zyeni-yarim",
    "tam": "zyeni-tam",
    "ata": "zyeni-ata",
    "gremse": "zyeni-gremse",
}

LABELS_TR = {
    "gram": "Gram Altın (22 Ayar)", "kulce": "Külçe Altın (24 Ayar)",
    "bilezik22": "22 Ayar Bilezik", "ceyrek": "Çeyrek Altın",
    "yarim": "Yarım Altın", "tam": "Tam Altın", "ata": "Ata Altın",
    "gremse": "Gremse Altın",
}
LABELS_EN = {
    "gram": "Gram Gold (22K)", "kulce": "Bullion Gold (24K)",
    "bilezik22": "22K Bracelet Gold", "ceyrek": "Quarter Gold Coin",
    "yarim": "Half Gold Coin", "tam": "Full Gold Coin", "ata": "Ata Gold Coin",
    "gremse": "Gremse Gold Coin",
}

ENDPOINT_LABELS = {
    "kalemler": "kalemler (ürün listesi)",
    "fiyatlar": "fiyatlar (anlık fiyatlar)",
}


class _SameHostRedirectHandler(urllib.request.HTTPRedirectHandler):
    """Yalnızca ALLOWED_HOST'a giden bir yönlendirmeyi izler. Böylece
    anahtarın HTTP header'ı, bir yönlendirme olsa bile başka bir domaine
    asla gönderilmez."""
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if urlsplit(newurl).hostname != ALLOWED_HOST:
            raise urllib.error.URLError(
                f"farklı bir host'a yönlendirme reddedildi (HTTP {code})"
            )
        return super().redirect_request(req, fp, code, msg, headers, newurl)


_OPENER = urllib.request.build_opener(_SameHostRedirectHandler)


def safe_snippet(raw_text, api_key=None):
    """Teşhis için yanıtın ilk 200 karakteri. Yanıt Mehis'in sunucusundan
    geldiği için normalde anahtarımızı içermez; yine de bir önlem olarak
    anahtar değeri varsa redakte edilir."""
    snippet = raw_text[:200].replace("\n", " ").replace("\r", " ")
    if api_key and api_key in snippet:
        snippet = snippet.replace(api_key, "[REDACTED]")
    return snippet


def http_get_json(path, api_key, label, retry_on_429=True):
    """GET https://api.mehis.com.tr{path}. Anahtar varsa header ile gönderilir.
    Hiçbir log satırı anahtarı, tam URL'yi veya yanıtın tamamını içermez."""
    url = BASE + path
    headers = {"Accept": "application/json"}
    if api_key:
        headers["X-Mehis-Anahtar"] = api_key
    req = urllib.request.Request(url, headers=headers, method="GET")

    last_err = None
    for attempt in range(1, MAX_ATTEMPTS + 1):
        try:
            with _OPENER.open(req, timeout=20) as r:
                status = r.status
                content_type = r.headers.get("Content-Type", "")
                body = r.read().decode("utf-8", errors="replace")
            try:
                return json.loads(body)
            except json.JSONDecodeError:
                print(f"fetch_gold: HTTP {status} but non-JSON body for {label} "
                      f"(content-type: {content_type}). Snippet: {safe_snippet(body, api_key)!r}",
                      file=sys.stderr)
                return None
        except urllib.error.HTTPError as e:
            body = ""
            try:
                body = e.read().decode("utf-8", errors="replace")
            except Exception:
                pass
            err_code = None
            try:
                err_code = json.loads(body).get("hata", {}).get("kod")
            except Exception:
                pass
            retry_after = e.headers.get("Retry-After") if e.headers else None
            print(f"fetch_gold: attempt {attempt}/{MAX_ATTEMPTS} failed for {label}: "
                  f"HTTP {e.code} ({err_code or 'kod yok'})"
                  + (f", Retry-After: {retry_after}s" if retry_after else ""), file=sys.stderr)
            if e.code == 503 and err_code == "fiyatlar_durduruldu":
                # Mehis fiyatları kasıtlı olarak durdurmuş: eski veriyi asla
                # "güncel" gibi göstermemeliyiz. Hemen vazgeç.
                return {"_paused": True, "retry_after": retry_after}
            if e.code == 429 and retry_on_429 and attempt < MAX_ATTEMPTS:
                wait = int(retry_after) if retry_after and retry_after.isdigit() else RETRY_DELAY_SECONDS
                time.sleep(min(wait, 60))
                continue
            if e.code in (401, 403):
                # Anahtar sorunu: tekrar denemenin anlamı yok.
                return None
            last_err = f"HTTP {e.code}"
        except (TimeoutError, urllib.error.URLError) as e:
            reason = getattr(e, "reason", None) or str(e) or "detay yok"
            last_err = f"{type(e).__name__}: {reason}"
            print(f"fetch_gold: attempt {attempt}/{MAX_ATTEMPTS} failed for {label}: {last_err}", file=sys.stderr)
        if attempt < MAX_ATTEMPTS:
            time.sleep(RETRY_DELAY_SECONDS)
    print(f"fetch_gold: all attempts failed for {label}: {last_err}", file=sys.stderr)
    return None


def main():
    api_key = os.environ.get("MEHIS_API_KEY")
    if not api_key:
        print("fetch_gold: MEHIS_API_KEY tanımlı değil — hatasız çıkılıyor. "
              "Mevcut veri (varsa) olduğu gibi bırakılır. Hiçbir istek yapılmaz, "
              "anahtar hiçbir yerde loglanmaz.")
        return 0

    # 1) Gerçek ürün listesini doğrula (anahtar gerektirmez). Olmayan bir
    # kodu asla kullanmamak için her WANTED_ITEMS kodunun gerçekten var
    # olduğunu burada teyit ediyoruz.
    kalemler = http_get_json("/v1/kalemler", None, ENDPOINT_LABELS["kalemler"])
    if not kalemler:
        print("fetch_gold: /v1/kalemler alınamadı — veri yazılmadan çıkılıyor.", file=sys.stderr)
        return 0
    kalem_list = kalemler.get("kalemler") if isinstance(kalemler, dict) else kalemler
    if not isinstance(kalem_list, list):
        print("fetch_gold: /v1/kalemler beklenmeyen biçimde — veri yazılmadan çıkılıyor.", file=sys.stderr)
        return 0
    real_codes = {k.get("kod") for k in kalem_list if isinstance(k, dict)}

    active_items = {}
    for key, code in WANTED_ITEMS.items():
        if code in real_codes:
            active_items[key] = code
        else:
            print(f"fetch_gold: uyarı — beklenen kalem kodu '{code}' ({key}) "
                  f"Mehis'in güncel /v1/kalemler listesinde bulunamadı; bu kalem atlanıyor.",
                  file=sys.stderr)
    if not active_items:
        print("fetch_gold: hiçbir beklenen kalem bulunamadı — veri yazılmadan çıkılıyor.", file=sys.stderr)
        return 0

    # 2) Gerçek fiyatları çek.
    codes_param = ",".join(active_items.values())
    data = http_get_json(f"/v1/fiyatlar?kalemler={codes_param}", api_key, ENDPOINT_LABELS["fiyatlar"])
    if not data:
        print("fetch_gold: /v1/fiyatlar alınamadı (anahtar sorunu veya ağ hatası olabilir) "
              "— veri yazılmadan çıkılıyor. Bu bir no-op'tur, başarı değildir.", file=sys.stderr)
        return 0
    if data.get("_paused"):
        print("fetch_gold: Mehis fiyatları şu anda durdurulmuş (fiyatlar_durduruldu) "
              "— eski veri yazılmadan/değiştirilmeden çıkılıyor.", file=sys.stderr)
        return 0

    kalem_rows = data.get("kalemler")
    if not isinstance(kalem_rows, list) or not kalem_rows:
        print("fetch_gold: /v1/fiyatlar yanıtında 'kalemler' listesi bulunamadı — "
              "veri yazılmadan çıkılıyor.", file=sys.stderr)
        return 0

    by_code = {row.get("kod"): row for row in kalem_rows if isinstance(row, dict)}

    items_out = {}
    for key, code in active_items.items():
        row = by_code.get(code)
        if not row:
            continue
        try:
            buy = float(row.get("alis"))
            sell = float(row.get("satis"))
        except (TypeError, ValueError):
            continue
        if buy <= 0 or sell <= 0:
            continue
        items_out[key] = {
            "buy": buy, "sell": sell,
            "unit": row.get("birim"),
            "mehis_code": code,
            "mehis_name": row.get("ad"),
            "change_pct_24h": row.get("degisimYuzde"),
            "label_tr": LABELS_TR.get(key, key),
            "label_en": LABELS_EN.get(key, key),
        }

    if not items_out:
        print("fetch_gold: /v1/fiyatlar hiçbir geçerli (pozitif) alış/satış fiyatı "
              "döndürmedi — veri yazılmadan çıkılıyor.", file=sys.stderr)
        return 0

    kaynak = data.get("kaynak") or {}
    guncelleme = data.get("guncelleme") or datetime.datetime.now(datetime.timezone.utc).isoformat()

    payload = {
        "updated_utc": guncelleme,
        "rate_date": guncelleme,
        "source_name": kaynak.get("ad") or "Mehis Kuyumculuk",
        "source_name_en": "Mehis Kuyumculuk",
        "source_url": kaynak.get("url") or "https://mehis.com.tr/fiyatlar",
        "attribution_html": kaynak.get("atifHtml")
            or '<a href="https://mehis.com.tr/fiyatlar" rel="nofollow">Kaynak: Mehis Kuyumculuk</a>',
        "is_single_jeweler_board": True,
        "note_tr": "Bu fiyatlar Türkiye genelinin veya resmî bir piyasa ortalamasının değil, "
                   "tek bir kuyumcunun (Mehis Kuyumculuk) kendi fiyat tahtasıdır. "
                   "Yatırım tavsiyesi değildir.",
        "note_en": "These prices are a single jeweler's (Mehis Kuyumculuk) own price board, "
                   "not a nationwide or official market average for Türkiye. Not investment advice.",
        # Geriye dönük uyumluluk: eski sayfalar/kartlar gram_tl.buy/sell okur.
        "gram_tl": {"buy": items_out["gram"]["buy"], "sell": items_out["gram"]["sell"]}
            if "gram" in items_out else None,
        "items": items_out,
    }

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f"fetch_gold: {len(items_out)} kalem için gerçek fiyat yazıldı -> {OUT} "
          f"(kalemler: {', '.join(items_out.keys())})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
