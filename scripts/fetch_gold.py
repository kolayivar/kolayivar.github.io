#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Altın Fiyatları — Darphane projesinin (github.com/kessinc/darphane) MIT
lisanslı, tamamen ücretsiz, anahtarsız, ticari kullanıma açık JSON veri
kaynağından gram/çeyrek/yarım/tam/Ata/gremse/22 ayar bilezik ve gram has
altın (külçe referansı) alış-satış fiyatlarını çeker.

Önceki Mehis Kuyumculuk API entegrasyonu, GitHub Secret olarak kalıcı bir
API anahtarı gerektirdiği için kullanıcının "API anahtarı isteme" kuralı
gereği kaldırılmıştır. Darphane tamamen anahtarsızdır.

Kaynağın kendi verisi 36 saatten eski ise (Darphane'in günlük güncelleme
taahhüdüne rağmen durabilir), veri güncel kabul edilmez ve sayfa "veri
bulunamadı" durumuna düşer — asla bayat veri güncelmiş gibi gösterilmez.
API'ye hiçbir şekilde erişilemezse eski (son geçerli) veri korunur."""
import json, os, sys, time, urllib.request, urllib.error
import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
from kiv_io import write_json_atomic
from datetime import datetime, timezone, timedelta

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(REPO)
UA = "kolayivar.github.io-gold-bot/1.0 (+https://kolayivar.github.io/)"
URL = "https://raw.githubusercontent.com/kessinc/darphane/main/altin.json"
MAX_ATTEMPTS = 3
STALE_HOURS = 36

# Darphane kodu -> (site içi anahtar, Türkçe etiket)
MAP = {
    "GRAM_ALTIN": ("gram", "Gram Altın", "Gram Gold"),
    "GRAM_HAS_ALTIN": ("kulce", "Gram Has Altın (Külçe referansı)", "Gram Fine Gold (bullion reference)"),
    "22_AYAR_BILEZIK": ("bilezik22", "22 Ayar Bilezik", "22 Carat Bracelet Gold"),
    "CEYREK_ALTIN": ("ceyrek", "Çeyrek Altın", "Quarter Gold Coin"),
    "YARIM_ALTIN": ("yarim", "Yarım Altın", "Half Gold Coin"),
    "TAM_ALTIN": ("tam", "Tam Altın", "Full Gold Coin"),
    "ATA_ALTIN": ("ata", "Ata Altın", "Ata Gold Coin"),
    "GREMSE_ALTIN": ("gremse", "Gremse Altın", "Gremse Gold Coin"),
}


def summary(text):
    print(text)
    p = os.environ.get("GITHUB_STEP_SUMMARY")
    if p:
        with open(p, "a", encoding="utf-8") as f:
            f.write(text + "\n")


def fetch():
    for attempt in range(1, MAX_ATTEMPTS + 1):
        try:
            req = urllib.request.Request(URL, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=20) as r:
                return json.loads(r.read().decode("utf-8", errors="replace"))
        except urllib.error.HTTPError as e:
            if 500 <= e.code < 600:
                time.sleep(3 * attempt); continue
            summary(f"⚠️ Darphane kaynağı HTTP {e.code} döndürdü."); return None
        except (TimeoutError, urllib.error.URLError) as e:
            summary(f"⚠️ Ağ hatası: {type(e).__name__} {getattr(e,'reason',e)}")
            time.sleep(3 * attempt); continue
        except json.JSONDecodeError as e:
            summary(f"⚠️ JSON ayrıştırma hatası: {e}"); return None
    summary(f"⚠️ {MAX_ATTEMPTS} denemeden sonra Darphane kaynağına ulaşılamadı.")
    return None


def main():
    old = {}
    if os.path.exists("data/gold.json"):
        try:
            old = json.load(open("data/gold.json", encoding="utf-8"))
        except Exception:
            old = {}

    raw = fetch()
    if raw is None:
        summary("Eski veri korunuyor (varsa); yeni dosya yazılmadı.")
        return 0

    data = raw.get("altin_ve_emtia") or raw.get("data") or {}
    if not isinstance(data, dict) or not data:
        summary("⚠️ Darphane yanıtı beklenen şekilde değil (altin_ve_emtia bulunamadı); eski veri korunuyor.")
        return 0

    rate_date_raw = raw.get("son_guncelleme") or raw.get("last_updated") or raw.get("tarih")
    is_stale = True
    rate_date_dt = None
    if rate_date_raw:
        for fmt in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%dT%H:%M:%S"):
            try:
                rate_date_dt = datetime.strptime(str(rate_date_raw)[:19], fmt)
                break
            except ValueError:
                continue
    if rate_date_dt:
        age = datetime.now(timezone.utc) - rate_date_dt.replace(tzinfo=timezone.utc)
        is_stale = age > timedelta(hours=STALE_HOURS)

    if is_stale:
        summary(f"⚠️ Darphane verisi {STALE_HOURS} saatten eski görünüyor (kaynak tarihi: {rate_date_raw}); "
                f"bayat veri canlı fiyat gibi gösterilmeyecek, sayfa 'veri bulunamadı' durumuna düşecek.")
        if os.path.exists("data/gold.json"):
            os.remove("data/gold.json")
        else:
            summary("Zaten veri yoktu, değişiklik yapılmadı.")
        return 0

    items = {}
    for code, (key, label_tr, label_en) in MAP.items():
        it = data.get(code)
        if not it:
            continue
        try:
            buy, sell = float(it["alis"]), float(it["satis"])
        except (KeyError, TypeError, ValueError):
            continue
        items[key] = {"label_tr": label_tr, "label_en": label_en, "buy": buy, "sell": sell}

    if not items:
        summary("⚠️ Darphane yanıtında beklenen kalemlerden hiçbiri bulunamadı; eski veri korunuyor.")
        return 0

    payload = {
        "updated_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "rate_date": str(rate_date_raw),
        "items": items,
        "attribution_html": '<a href="https://github.com/kessinc/darphane" target="_blank" rel="noopener">Kaynak: Darphane (MIT lisanslı açık veri projesi)</a>',
        "attribution_html_en": '<a href="https://github.com/kessinc/darphane" target="_blank" rel="noopener">Source: Darphane (MIT-licensed open data project)</a>',
        "note_tr": "Bu veri Darphane adlı açık kaynak, MIT lisanslı bir projeden alınmaktadır; resmî bir kurumun piyasa fiyatı değildir ve yatırım tavsiyesi niteliği taşımaz.",
        "note_en": "This data comes from Darphane, an open-source, MIT-licensed project; it is not an official institution's market price and does not constitute investment advice.",
    }
    # Darphane kaynağı günde yaklaşık bir kez güncelleniyor. Kaynak tarihi ve
    # fiyatlar değişmediyse dosyayı yeniden yazmıyoruz: aksi hâlde her
    # çalıştırmada yalnızca "updated_utc" değişip gereksiz commit oluşur.
    # Arayüz güncelliği zaten kaynak tarihine (rate_date) göre değerlendirir.
    try:
        with open("data/gold.json", encoding="utf-8") as f:
            old = json.load(f)
        if old.get("rate_date") == payload["rate_date"] and old.get("items") == payload["items"]:
            summary(f"ℹ️ Darphane verisi değişmemiş (kaynak tarihi {rate_date_raw}); dosya yeniden yazılmadı.")
            return 0
    except (OSError, ValueError):
        pass
    os.makedirs("data", exist_ok=True)
    write_json_atomic("data/gold.json", payload, indent=1)
    summary(f"✅ Altın fiyatları güncellendi: {len(items)} kalem, kaynak tarihi {rate_date_raw}, {payload['updated_utc']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
