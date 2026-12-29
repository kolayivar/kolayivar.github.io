#!/bin/sh
# Üretilen sayfaları doğru sırayla yeniden kurar. Kullanım: sh scripts/build_all.sh
set -e
cd "$(dirname "$0")/.."
python3 scripts/polish.py --reset >/dev/null      # ortak tasarım katmanını geri al
python3 scripts/apply_cms.py --reset >/dev/null   # önce panel eklerini geri al, özgün sayfalar üzerinde çalış
python3 scripts/build_new_apps.py >/dev/null      # uygulama sayfaları (kdv/vat şablonundan)
python3 scripts/kategori_ekle.py                  # E-ticaret kategorisi: sayfa ve menü
python3 scripts/register_new_apps.py              # menü, arama, sitemap
python3 scripts/extra_pages.py                    # KPSS önlisans (P93)
python3 scripts/organize_categories.py >/dev/null # kategori grupları, Yeni/Canlı etiketleri
python3 scripts/category_showcase.py              # kategori vitrinleri
python3 scripts/related_tools.py                  # ilgili araçlar
python3 scripts/inject_sitewide.py                # site geneli: Kolay görünüm + favoriler
python3 scripts/seo_enrich.py                     # Search Console verisine dayalı başlık/açıklama/SSS
python3 scripts/apply_cms.py                     # yönetim panelinde yayımlanan içerik
python3 scripts/build_home.py                     # ana sayfa keşfet + kategori kartları
python3 scripts/home_showcase.py                  # ana sayfa: senin için, yeni, kitle vitrinleri
python3 scripts/sync_counts.py                   # menü sayıları, dosya sürümleri, araç dizini
python3 scripts/home_bands.py                    # dikey kategori bölümleri, bölüm sırası
python3 scripts/live_pages.py                    # tüm araçlar dizini ve canlı veriler
python3 scripts/kategori_rehberi.py              # kategori rehberleri, canlı sayfa açıklamaları, çözülmüş örnekler
python3 scripts/polish.py                         # ortak tasarım katmanı: menü, ikonlar, tam açıklamalar
python3 scripts/seo_report.py                    # panelin okuduğu arama raporu
npx -y lightningcss-cli@1.28.2 --minify css-src/kiv-theme.css -o kiv-theme.css
npx -y lightningcss-cli@1.28.2 --minify css-src/kiv-system.css -o kiv-system.css
npx -y lightningcss-cli@1.28.2 --minify --targets ">= 0.3%, safari >= 14" css-src/kv-ui.css -o kv-ui.css
npx -y lightningcss-cli@1.28.2 --minify --targets ">= 0.3%, safari >= 14" css-src/kiv-bands.css -o kiv-bands.css
npx -y lightningcss-cli@1.28.2 --minify --targets ">= 0.3%, safari >= 14" css-src/a30.css -o a30.css
