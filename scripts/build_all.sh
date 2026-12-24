#!/bin/sh
# Siteyi kaynaklarından yeniden kurar. Kullanım: sh scripts/build_all.sh
# Tasarım: css-src/kv.css · katalog: scripts/catalog.py + catalog-text.json · kabuk ve listeler: scripts/ui.py + ui_home.py
set -e
cd "$(dirname "$0")/.."
python3 scripts/apply_cms.py --reset >/dev/null   # panel eklerini geri al, özgün sayfalar üzerinde çalış
python3 scripts/build_new_apps.py >/dev/null      # uygulama sayfaları (kdv/vat şablonundan)
python3 scripts/seo_enrich.py                     # Search Console verisine dayalı başlık, açıklama, SSS
python3 scripts/apply_cms.py                      # yönetim panelinde yayımlanan içerik
python3 scripts/ui.py                             # menü, ana sayfa, kategoriler, dizin, canlı veri merkezi, ilgili araçlar, arama dizini
python3 scripts/build_css.py                      # css-src → kv.css
python3 scripts/seo_report.py                     # yönetim panelinin okuduğu arama ve sağlık raporu
