#!/usr/bin/env python3
"""Commit öncesi veri dosyası doğrulaması ve gerçek kesinti tespiti.

Kullanım: validate_data.py <tür> <dosya>

İki iş yapar:
1. YAPI: Dosya geçerli JSON mu, beklenen alanlar dolu mu? Değilse dosya
   git'teki son geçerli sürüme geri alınır ve çıkış kodu 1 olur. Böylece bozuk,
   boş veya eksik bir yanıt yayındaki geçerli dosyayı ASLA ezemez.
2. GÜNCELLİK: Verinin kendi zaman damgası, kaynağın gerçek yayın sıklığına
   göre belirlenen eşikten eskiyse çıkış kodu 2 olur. Tek seferlik geçici bir ağ
   hatası (betik eski veriyi koruyup uyarıyla çıkar) iş akışını kırmaz; ama
   kaynak saatlerce/günlerce gerçekten erişilemezse bu adım başarısız olur ve
   bildirim açılır. Yani geçici gürültü azalır, gerçek arıza gizlenmez.
"""
import json
import subprocess
import sys
from datetime import datetime, timezone

# tür: (zorunlu kontrol, zaman alanı, en fazla yaş saat)
#   eşikler kaynakların gerçek yayın sıklığından türetilmiştir:
#   - AFAD: dakikalar; 10 dk'lık zamanlama + GitHub gecikmeleri -> 6 sa
#   - GDELT: ~15 dk; -> 6 sa
#   - Darphane: günde ~1 kez -> 72 sa (hafta sonu + bayram payı)
#   - ECB: yalnızca iş günü -> 130 sa (Noel gibi TARGET tatilleri hafta sonuna bitişince ~5 gün)
#   - CheapShark: günde 2 çalıştırma, ara sıra 403 -> 72 sa
RULES = {
    "earthquakes": (lambda d: isinstance(d.get("turkiye"), list) and len(d["turkiye"]) > 0 and "summary_tr_24h" in d, "updated_utc", 6),
    "news": (lambda d: isinstance(d.get("categories"), dict) and sum(len((c or {}).get("articles") or []) for c in d["categories"].values()) > 0, "updated_utc", 6),
    "gold": (lambda d: isinstance(d.get("items"), dict) and len(d["items"]) > 0 and all("buy" in v and "sell" in v for v in d["items"].values()), "rate_date", 72),
    "fx": (lambda d: isinstance(d.get("rates"), dict) and all(k in d["rates"] for k in ("USD", "EUR", "GBP")), "rate_date", 130),
    "games": (lambda d: isinstance(d.get("free_games"), list) and isinstance(d.get("hot_deals"), list) and (d["free_games"] or d["hot_deals"]), "updated_utc", 72),
    "space_weather": (lambda d: "kp_latest" in d and isinstance(d.get("alerts"), list), None, None),
}


def parse_time(value, field):
    s = str(value).strip()
    if field == "rate_date" and len(s) == 10:  # ECB "YYYY-MM-DD": günün sonu kabul edilir
        s += "T23:59:59+01:00"
    elif field == "rate_date":  # Darphane: Türkiye saati
        s = s.replace(" ", "T")[:19] + "+03:00"
    s = s.replace("Z", "+00:00")
    return datetime.fromisoformat(s)


def restore(path):
    r = subprocess.run(["git", "checkout", "--", path], capture_output=True, text=True)
    return r.returncode == 0


def main():
    kind, path = sys.argv[1], sys.argv[2]
    check, field, max_h = RULES[kind]
    try:
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
        ok = bool(check(data))
        reason = "beklenen alanlar eksik veya boş"
    except FileNotFoundError:
        print(f"::warning::{path} henüz yok (ilk çalıştırma olabilir).")
        return 0
    except (ValueError, TypeError, AttributeError) as e:
        ok, data, reason = False, None, f"geçersiz JSON ({e})"
    if not ok:
        restored = restore(path)
        print(f"::error::{path} doğrulamadan geçmedi: {reason}. "
              + ("Git'teki son geçerli sürüm geri yüklendi; bozuk veri commit edilmeyecek." if restored else "Geri yükleme yapılamadı."))
        return 1
    if field and max_h:
        try:
            age_h = (datetime.now(timezone.utc) - parse_time(data[field], field)).total_seconds() / 3600
        except Exception as e:
            print(f"::error::{path}: '{field}' zaman damgası okunamadı ({e}).")
            return 2
        if age_h > max_h:
            print(f"::error::{path} verisi {age_h:.1f} saattir yenilenmedi (eşik {max_h} sa). "
                  "Bu tek seferlik bir hata değil; kaynak uzun süredir erişilemiyor olabilir.")
            return 2
        print(f"✅ {path}: yapı geçerli, veri yaşı {age_h:.1f} sa (eşik {max_h} sa).")
    else:
        print(f"✅ {path}: yapı geçerli.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
