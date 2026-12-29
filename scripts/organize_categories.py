#!/usr/bin/env python3
"""Kategori sayfalarını amaç odaklı alt gruplara düzenler; yeni araç kartlarını ekler ve Yeni/Canlı etiketleri koyar.
Mevcut kartların HTML'i olduğu gibi korunur; hiçbir kart silinmez (her çalıştırmada doğrulanır). Tekrar çalıştırılabilir."""
import os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT); sys.path.insert(0, "scripts")
from build_pro_apps import PAGES as PRO0
from build_life_apps import PAGES as LIFE
from build_a30_apps import PAGES as A30
from build_b30_apps import PAGES as B30
from build_c30_apps import PAGES as C30
from build_d30_apps import PAGES as D30
from tasinan import uygula
PRO = uygula(PRO0 + LIFE + A30 + B30 + C30 + D30)
CATKEY = {"/en/education-and-exams/": "edu", "/dosya-ve-pdf-araclari/": "pdf", "/en/pdf-and-file-tools/": "pdf", "/teknoloji-ve-metin-araclari/": "tech", "/en/tech-and-text-tools/": "tech",
          "/finans-ve-para/": "fin", "/en/finance-and-money/": "fin", "/gunluk-yasam-kategori/": "life", "/en/daily-life/": "life", "/egitim-ve-sinav/": "edu", "/hesaplama-araclari/": "calc", "/en/calculators/": "calc", "/oyunlar-ve-eglence/": "game", "/en/games-and-entertainment/": "game", "/ev-ve-mutfak/": "ev", "/en/home-and-kitchen/": "ev", "/saglik-ve-yasam/": "sag", "/en/health-and-wellness/": "sag", "/e-ticaret-araclari/": "tic", "/en/ecommerce-tools/": "tic"}
NEWSET = {"/" + p["slug"] + "/" for p in D30}
LIVE = {"/futbol-puan-durumu/", "/en/football-standings/", "/namaz-vakitleri/", "/bugun-ne-giysem/", "/en/what-to-wear/", "/benim-gunum/", "/en/my-day/", "/toplu-tasima/", "/deprem-takip/", "/hava-durumu/", "/dunya-gundemi/", "/uzay-havasi/", "/en/earthquake-tracker/", "/en/weather/", "/en/world-news/", "/en/space-weather/"}
# sayfa -> [(grup başlığı, [href...])]; listede olmayan mevcut kartlar ilk gruba değil "Diğer"e değil, ilgili gruba konur
G = {
 "dosya-ve-pdf-araclari": [("PDF düzenleme ve dönüştürme", ["/pdf-birlestirme/", "/pdf-bolme/", "/pdf-dondurme/", "/pdf-sikistirma/", "/pdf-jpg-cevirme/", "/jpg-pdf-cevirme/", "/pdf-word-cevirme/", "/word-pdf-cevirme/"]),
                           ("Tarama ve yazı tanıma", ["/belge-tarayici/", "/resimden-yaziya-ocr/"]),
                           ("Fotoğraf ve görsel", ["/gorsel-sikistirma/", "/fotograf-duzenleme/", "/arka-plan-temizleme/"]), ("Ses", ["/ses-kesme/"])],
 "en/pdf-and-file-tools": [("Edit and convert PDFs", ["/en/merge-pdf/", "/en/split-pdf/", "/en/rotate-pdf/", "/en/compress-pdf/", "/en/pdf-to-jpg/", "/en/jpg-to-pdf/", "/en/pdf-to-word/", "/en/word-to-pdf/"]),
                           ("Scanning and text recognition", ["/en/document-scanner/", "/en/image-to-text-ocr/"]),
                           ("Photos and images", ["/en/image-compressor/", "/en/photo-editor/", "/en/background-remover/"]), ("Audio", ["/en/audio-trimmer/"])],
 "teknoloji-ve-metin-araclari": [("Metin ve belge", ["/cv-hazirlama/", "/kelime-sayaci/", "/buyuk-kucuk-harf-cevirme/"]), ("Kod, renk ve tasarım", ["/qr-kod-olusturucu/", "/barkod-olusturucu/", "/renk-kontrast-kontrolu/", "/renk-paleti-olusturucu/", "/sifre-olusturucu/"]),
                                 ("Bağlantı ve cihaz testleri", ["/internet-hiz-testi/", "/ip-adresim/", "/kamera-mikrofon-testi/"])],
 "en/tech-and-text-tools": [("Text and documents", ["/en/resume-builder/", "/en/word-counter/", "/en/case-converter/"]), ("Codes, colour and design", ["/en/qr-code-generator/", "/en/barcode-generator/", "/en/color-contrast-checker/", "/en/password-generator/"]),
                            ("Connection and device tests", ["/en/internet-speed-test/", "/en/what-is-my-ip/", "/en/camera-mic-test/"])],
 "finans-ve-para": [("İşletme ve alışveriş", ["/kar-maliyet-analizi/", "/teklif-olusturucu/", "/birim-fiyat-karsilastirma/", "/sepet-karsilastirma/", "/hesap-bolustur/"])],
 "en/finance-and-money": [("Business and shopping", ["/en/profit-margin-calculator/", "/en/quote-maker/", "/en/unit-price-comparison/", "/en/basket-comparison/"])],
 "en/education-and-exams": [("Grade calculators", ["/en/gpa-calculator/", "/en/final-grade-calculator/"]), ("Study tools", ["/en/study-planner/", "/en/flashcards/", "/en/practice-question-tracker/", "/en/class-timetable/"])],
 "gunluk-yasam-kategori": [("Mutfak ve stil", ["/tarif-olcekleme/"]), ("Etkinlik, hediye ve el işi", ["/kura-cekilis/", "/etiket-tasarimci/"])],
 "en/daily-life": [("Planning", ["/en/countdown/"]), ("Kitchen and style", ["/en/meal-planner/", "/en/recipe-scaler/", "/en/outfit-color-matcher/"]), ("Events and crafts", ["/en/random-draw/", "/en/label-maker/"]), ("Weather", ["/en/weather/"])],
}

G["finans-ve-para"] = G["finans-ve-para"] + [("Bütçe ve ödeme takibi", ["/aylik-butce-plani/", "/odeme-takvimi/", "/abonelik-takibi/", "/mesai-vardiya-takvimi/"]),
                                             ("Alışveriş ve fiyat", ["/akilli-alisveris-listesi/", "/fiyat-takip-defteri/", "/market-firsatlari/", "/akaryakit-fiyatlari/"])]
G["en/finance-and-money"] = G["en/finance-and-money"] + [("Budgets and payments", ["/en/envelope-budget/", "/en/payment-calendar/", "/en/subscription-tracker/", "/en/shift-tracker/"]),
                                                         ("Shopping and prices", ["/en/shopping-list/", "/en/price-tracker/"])]
G["gunluk-yasam-kategori"] = [("Her gün", ["/benim-gunum/", "/namaz-vakitleri/", "/bugun-ne-giysem/", "/kolay-kullanim/"]),
                              ("Ev ve aile", ["/aile-takvimi/", "/ev-isleri-cizelgesi/", "/ev-stok-skt-takibi/", "/ilac-saatleri/", "/sayac-fatura-takibi/"]),
                              ("Ulaşım, araç ve kargo", ["/toplu-tasima/", "/yol-trafik-durumu/", "/arac-bakim-takibi/", "/kargo-takip/"]),
                              ("Kamu, iş ve hizmetler", ["/e-devlet-kisayollari/", "/kesinti-merkezi/", "/is-ilanlari/", "/kariyer-merkezi/", "/spor-merkezi/"])] + G["gunluk-yasam-kategori"]
G["en/daily-life"] = [("Every day", ["/en/my-day/", "/en/what-to-wear/", "/en/easy-view/"]), ("Home and family", ["/en/family-calendar/", "/en/chore-rota/", "/en/pantry-tracker/", "/en/medication-schedule/", "/en/meter-readings/"]),
                      ("Car and career", ["/en/car-maintenance/", "/en/career-hub/"])] + G["en/daily-life"]
G["egitim-ve-sinav"] = [("Takvim ve fırsatlar", ["/sinav-takvimi/", "/resmi-tatiller/", "/burs-staj-firsatlari/"]), ("Takip", ["/ders-calisma-merkezi/"])]
G["en/education-and-exams"] = G["en/education-and-exams"][:1] + [(G["en/education-and-exams"][1][0], ["/en/study-hub/"] + G["en/education-and-exams"][1][1])]
def _ek(sayfa, *gr): G[sayfa] = [(b, h) for b, h in gr] + G.get(sayfa, [])
_ek("finans-ve-para", ("Banka, kredi ve kart", ["/mevduat-faizi-hesaplama/", "/kredi-karti-asgari-odeme-hesaplama/", "/kredi-erken-kapama-hesaplama/", "/iban-dogrulama/", "/sayiyi-yaziya-cevirme/"]), ("İş, vergi ve ev giderleri", ["/issizlik-maasi-hesaplama/", "/serbest-meslek-makbuzu-hesaplama/", "/tapu-harci-hesaplama/", "/elektrik-tuketimi-hesaplama/", "/zekat-hesaplama/"]))
_ek("en/finance-and-money", ("Banking", ["/en/iban-checker/", "/en/number-to-words/"]))
_ek("hesaplama-araclari", ("Matematik", ["/ebob-ekok-hesaplama/", "/kesir-hesaplama/", "/standart-sapma-hesaplama/"]), ("Vücut ve takvim", ["/vucut-yag-orani-hesaplama/", "/kan-grubu-hesaplama/", "/hicri-takvim-cevirme/"]))
_ek("en/calculators", ("Maths", ["/en/gcf-lcm-calculator/", "/en/fraction-calculator/", "/en/standard-deviation-calculator/"]), ("Body and calendar", ["/en/body-fat-calculator/", "/en/blood-type-calculator/", "/en/hijri-date-converter/"]))
_ek("teknoloji-ve-metin-araclari", ("Yazı ve dönüştürme", ["/klavye-hiz-testi/", "/metin-karsilastirma/", "/json-duzenleyici/", "/mors-alfabesi-ceviri/", "/romen-rakami-cevirme/"]), ("Kayıt", ["/ses-kaydedici/", "/ekran-kaydedici/"]))
_ek("en/tech-and-text-tools", ("Typing and converting", ["/en/typing-speed-test/", "/en/text-compare/", "/en/json-formatter/", "/en/morse-code-translator/", "/en/roman-numeral-converter/"]), ("Recording", ["/en/voice-recorder/", "/en/screen-recorder/"]))
G["dosya-ve-pdf-araclari"][0][1].extend(["/pdf-imzalama/", "/pdf-sayfa-silme/"]); G["en/pdf-and-file-tools"][0][1].extend(["/en/sign-pdf/", "/en/delete-pdf-pages/"])
G["dosya-ve-pdf-araclari"][2][1].insert(0, "/vesikalik-fotograf-yapma/"); G["en/pdf-and-file-tools"][2][1].insert(0, "/en/passport-photo-maker/")
_ek("gunluk-yasam-kategori", ("Zaman, uyku ve spor", ["/zamanlayici-kronometre/", "/uyku-saati-hesaplama/", "/yumurtlama-hesaplama/", "/futbol-puan-durumu/"]))
_ek("en/daily-life", ("Time, sleep and sport", ["/en/online-timer/", "/en/sleep-calculator/", "/en/ovulation-calculator/", "/en/football-standings/"]))
_ek("oyunlar-ve-eglence", ("Karar ver", ["/carkifelek/"])); _ek("en/games-and-entertainment", ("Decide", ["/en/wheel-spinner/"]))
G["ev-ve-mutfak"] = [("Tadilat ve ölçü", ["/boya-hesaplama/", "/fayans-hesaplama/", "/duvar-kagidi-hesaplama/", "/klima-btu-hesaplama/"]), ("Yemek ve mutfak", ["/pilav-su-orani/", "/kahve-olcusu/"])]
G["en/home-and-kitchen"] = [("Decorating and measuring", ["/en/paint-calculator/", "/en/tile-calculator/", "/en/wallpaper-calculator/", "/en/ac-btu-calculator/"]), ("Cooking", ["/en/rice-water-ratio/", "/en/coffee-ratio-calculator/"])]
G["saglik-ve-yasam"] = [("Vücut ölçüleri", ["/nabiz-araligi-hesaplama/"]), ("Uyku, nefes ve ilaç", ["/nefes-egzersizi/"])]
G["en/health-and-wellness"] = [("Body measurements", ["/en/heart-rate-zone-calculator/"]), ("Sleep, breathing and medicine", ["/en/breathing-exercise/"])]
_ek("finans-ve-para", ("Döviz, altın ve bütçe", ["/borc-kapatma-plani/"]), ("Kredi &amp; Yatırım", ["/reel-getiri-hesaplama/"]), ("Maaş &amp; İşçilik Hakları", ["/saatlik-ucret-hesaplama/"]), ("Alışveriş ve fiyat", ["/elektrikli-arac-sarj-maliyeti/"]))
_ek("en/finance-and-money", ("Currency, gold and budgets", ["/en/debt-payoff-calculator/"]), ("Loans, banking and savings", ["/en/real-return-calculator/"]), ("Salary &amp; Labor Rights", ["/en/salary-to-hourly-calculator/"]), ("Shopping and prices", ["/en/ev-charging-cost-calculator/"]))
_ek("hesaplama-araclari", ("Ölçü &amp; Dönüştürme", ["/ayakkabi-numarasi-cevirme/", "/yuzuk-olcusu-hesaplama/"]), ("Tarih &amp; Zaman", ["/tarihe-gun-ekleme/"]))
_ek("en/calculators", ("Measure &amp; Convert", ["/en/shoe-size-converter/", "/en/ring-size-converter/"]), ("Date &amp; Time", ["/en/add-days-to-date/"]))
_ek("dosya-ve-pdf-araclari", ("Fotoğraf ve görsel", ["/resim-birlestirme/"])); _ek("en/pdf-and-file-tools", ("Photos and images", ["/en/image-merger/"]))
_ek("dosya-ve-pdf-araclari", ("PDF düzenleme ve dönüştürme", ["/pdf-sayfa-numarasi-ekleme/", "/pdf-filigran-ekleme/"])); _ek("en/pdf-and-file-tools", ("Edit and convert PDFs", ["/en/add-page-numbers-to-pdf/", "/en/watermark-pdf/"]))
_ek("teknoloji-ve-metin-araclari", ("Kod, renk ve tasarım", ["/resimden-renk-bulma/", "/mail-imzasi-olusturma/"]), ("Metin ve belge", ["/yaziyi-sese-cevirme/", "/istifa-dilekcesi-olusturma/", "/unix-zaman-cevirme/"]), ("Kayıt", ["/metronom/", "/desibel-olcer/"]))
_ek("en/tech-and-text-tools", ("Codes, colour and design", ["/en/color-picker-from-image/", "/en/email-signature-generator/"]), ("Text and documents", ["/en/text-to-speech/", "/en/resignation-letter-generator/", "/en/unix-timestamp-converter/"]), ("Recording", ["/en/metronome/", "/en/decibel-meter/"]))
_ek("egitim-ve-sinav", ("Takip", ["/kaynakca-olusturma/", "/carpim-tablosu/", "/sinif-oturma-plani/"])); _ek("en/education-and-exams", ("Study tools", ["/en/citation-generator/", "/en/times-table-practice/", "/en/seating-chart-maker/"]))
_ek("gunluk-yasam-kategori", ("Planlama ve takip", ["/yazdirilabilir-takvim/", "/bavul-hazirlama-listesi/"])); _ek("en/daily-life", ("Planning", ["/en/printable-calendar/", "/en/packing-list-generator/"]))
# 29 Aralık 2026 paketi
_ek("dosya-ve-pdf-araclari", ("Fotoğraf ve görsel", ["/fotograf-konum-bilgisi-silme/", "/resim-sansurleme/", "/yuvarlak-profil-resmi/", "/resim-bolme/", "/gif-yapma/", "/favicon-olusturucu/"]), ("PDF düzenleme ve dönüştürme", ["/pdf-sayfa-siralama/", "/zip-acma/"]))
_ek("en/pdf-and-file-tools", ("Photos and images", ["/en/remove-photo-location/", "/en/blur-image/", "/en/circle-crop-image/", "/en/image-splitter/", "/en/gif-maker/", "/en/favicon-generator/"]), ("Edit and convert PDFs", ["/en/reorder-pdf-pages/", "/en/zip-file-opener/"]))
_ek("teknoloji-ve-metin-araclari", ("İnternet ve güvenlik", ["/supheli-link-kontrolu/", "/sifre-gucu-testi/", "/link-temizleyici/", "/whatsapp-mesaj-linki/", "/dosya-dogrulama/"]), ("Yazı araçları", ["/sekilli-yazi/", "/sembol-kopyala/", "/metin-temizleyici/", "/satir-siralama/", "/markdown-html-cevirme/"]), ("Geliştirici araçları", ["/base64-cevirme/", "/csv-json-cevirme/", "/regex-test/", "/cron-ifadesi-aciklama/"]), ("Bağlantı ve cihaz testleri", ["/ekran-testi/"]))
_ek("en/tech-and-text-tools", ("Internet and security", ["/en/suspicious-link-checker/", "/en/password-strength-checker/", "/en/url-cleaner/", "/en/whatsapp-link-generator/", "/en/file-hash-checker/"]), ("Writing tools", ["/en/fancy-text-generator/", "/en/copy-paste-symbols/", "/en/text-cleaner/", "/en/sort-lines/", "/en/markdown-to-html/"]), ("Developer tools", ["/en/base64-encoder-decoder/", "/en/csv-to-json/", "/en/regex-tester/", "/en/cron-expression-explainer/"]), ("Connection and device tests", ["/en/screen-test/"]))
_ek("gunluk-yasam-kategori", ("Planlama ve takip", ["/oncelik-matrisi/", "/kanban-panosu/", "/takvim-daveti-olusturma/", "/beyaz-gurultu/"])); _ek("en/daily-life", ("Planning", ["/en/eisenhower-matrix/", "/en/kanban-board/", "/en/calendar-invite-maker/", "/en/white-noise/"]))
_ek("egitim-ve-sinav", ("Takip", ["/periyodik-tablo/", "/kareli-kagit-yazdir/"])); _ek("en/education-and-exams", ("Study tools", ["/en/periodic-table/", "/en/printable-graph-paper/"]))
_ek("hesaplama-araclari", ("Ölçü &amp; Dönüştürme", ["/online-cetvel/"])); _ek("en/calculators", ("Measure &amp; Convert", ["/en/online-ruler/"]))
# 29 Aralık 2026, ikinci paket: e-ticaret kategorisi ve çok aranan araçlar
G["e-ticaret-araclari"] = [("Kâr ve fiyat", ["/pazaryeri-komisyon-hesaplama/", "/kampanya-hesaplama/", "/sanal-pos-komisyon-hesaplama/", "/basabas-noktasi-hesaplama/"]), ("Ürün, stok ve kargo", ["/urun-fotografi-boyutlandirma/", "/kargo-etiketi-olusturucu/", "/stok-kodu-olusturucu/", "/stok-takip-hesaplama/"]), ("Reklam ve müşteri", ["/roas-hesaplama/", "/utm-link-olusturucu/", "/veresiye-defteri/"])]
G["en/ecommerce-tools"] = [("Profit and pricing", ["/en/marketplace-fee-calculator/", "/en/buy-one-get-one-calculator/", "/en/payment-fee-calculator/", "/en/break-even-calculator/"]), ("Products, stock and shipping", ["/en/product-photo-resizer/", "/en/shipping-label-maker/", "/en/sku-generator/", "/en/reorder-point-calculator/"]), ("Ads and customers", ["/en/roas-calculator/", "/en/utm-link-builder/", "/en/customer-credit-ledger/"])]
_ek("finans-ve-para", ("İş, vergi ve ev giderleri", ["/kdv-tevkifati-hesaplama/"])); _ek("en/finance-and-money", ("Salary &amp; Labor Rights", ["/en/turkey-vat-withholding-calculator/"]))
_ek("teknoloji-ve-metin-araclari", ("Yazı araçları", ["/online-not-defteri/"]), ("Geliştirici araçları", ["/uuid-olusturucu/", "/sayi-tabani-cevirme/", "/slug-olusturucu/", "/google-arama-onizleme/"]), ("Kod, renk ve tasarım", ["/renk-kodu-cevirme/"]))
_ek("en/tech-and-text-tools", ("Writing tools", ["/en/online-notepad/"]), ("Developer tools", ["/en/uuid-generator/", "/en/number-base-converter/", "/en/slug-generator/", "/en/serp-preview/"]), ("Codes, colour and design", ["/en/color-code-converter/"]))
_ek("dosya-ve-pdf-araclari", ("Fotoğraf ve görsel", ["/resim-formati-cevirme/", "/sosyal-medya-gorsel-boyutlandirma/", "/online-imza-olusturma/"])); _ek("en/pdf-and-file-tools", ("Photos and images", ["/en/image-converter/", "/en/social-media-image-resizer/", "/en/signature-maker/"]))
_ek("hesaplama-araclari", ("Matematik", ["/alan-hacim-hesaplama/", "/oran-oranti-hesaplama/", "/denklem-cozucu/"])); _ek("en/calculators", ("Maths", ["/en/area-volume-calculator/", "/en/proportion-calculator/", "/en/quadratic-equation-solver/"]))
_ek("saglik-ve-yasam", ("Uyku, nefes ve ilaç", ["/gunluk-su-ihtiyaci-hesaplama/", "/sigara-birakma-sayaci/"]), ("Vücut ölçüleri", ["/kosu-tempo-hesaplama/"])); _ek("en/health-and-wellness", ("Sleep, breathing and medicine", ["/en/water-intake-calculator/", "/en/quit-smoking-tracker/"]), ("Body measurements", ["/en/running-pace-calculator/"]))
_ek("ev-ve-mutfak", ("Tadilat ve ölçü", ["/beton-hesaplama/"])); _ek("en/home-and-kitchen", ("Decorating and measuring", ["/en/concrete-calculator/"]))
_ek("gunluk-yasam-kategori", ("Ev ve aile", ["/kopek-yasi-hesaplama/"])); _ek("en/daily-life", ("Home and family", ["/en/dog-age-calculator/"]))
_ek("oyunlar-ve-eglence", ("Karar ver", ["/yilan-oyunu/", "/mayin-tarlasi/", "/xox-oyunu/", "/yazi-tura-zar-atma/"])); _ek("en/games-and-entertainment", ("Decide", ["/en/snake-game/", "/en/minesweeper/", "/en/tic-tac-toe/", "/en/coin-flip-dice-roller/"]))
# Az araçlı ya da birbirine yakın gruplar tek başlıkta toplanır; TASI tek tek aracı doğru gruba alır.
BIRLES = {"finans-ve-para": {"Vergi &amp; Fiyat": "Alışveriş ve fiyat", "Kredi &amp; Yatırım": "Kredi, banka ve yatırım", "Banka, kredi ve kart": "Kredi, banka ve yatırım", "Maaş &amp; İşçilik Hakları": "Maaş, iş ve vergi", "İş, vergi ve ev giderleri": "Maaş, iş ve vergi", "Döviz &amp; Bütçe": "Döviz, altın ve bütçe", "Bütçe ve ödeme takibi": "Döviz, altın ve bütçe"},
 "hesaplama-araclari": {"Sağlık": "Sağlık ve vücut", "Vücut ve takvim": "Sağlık ve vücut"}, "dosya-ve-pdf-araclari": {"Ses": "Tarama, yazı ve ses", "Tarama ve yazı tanıma": "Tarama, yazı ve ses"}, "oyunlar-ve-eglence": {"Karar ver": "Eğlence ve arkadaşlarla"},
 "gunluk-yasam-kategori": {"Etkinlik, hediye ve el işi": "Keyif, etkinlik ve el işi", "Hava, keyif ve yaratıcılık": "Keyif, etkinlik ve el işi", "Zaman, uyku ve spor": "Planlama, zaman ve uyku", "Planlama ve takip": "Planlama, zaman ve uyku"},
 "teknoloji-ve-metin-araclari": {"Kayıt": "Cihaz, kayıt ve bağlantı", "Bağlantı ve cihaz testleri": "Cihaz, kayıt ve bağlantı", "Metin ve belge": "Metin, belge ve dönüştürme", "Yazı ve dönüştürme": "Metin, belge ve dönüştürme"},
 "en/finance-and-money": {"Tax &amp; Price": "Shopping and prices", "Credit &amp; Investing": "Loans, banking and savings", "Banking": "Loans, banking and savings", "Currency &amp; Budget": "Currency, gold and budgets", "Budgets and payments": "Currency, gold and budgets"},
 "en/calculators": {"Health": "Health and body", "Body and calendar": "Health and body"}, "en/pdf-and-file-tools": {"Audio": "Scanning, text and audio", "Scanning and text recognition": "Scanning, text and audio"},
 "en/games-and-entertainment": {"Decide": "Games and fun", "More tools": "Games and fun"}, "en/daily-life": {"Planning": "Planning, time and sleep", "Time, sleep and sport": "Planning, time and sleep", "Weather": "Every day", "Events and crafts": "Kitchen, events and crafts", "Kitchen and style": "Kitchen, events and crafts"},
 "en/tech-and-text-tools": {"Recording": "Devices, recording and connection", "Connection and device tests": "Devices, recording and connection", "Text and documents": "Text, documents and converting", "Typing and converting": "Text, documents and converting"}}
TASI = {"/hicri-takvim-cevirme/": "Tarih &amp; Zaman", "/en/hijri-date-converter/": "Date &amp; Time", "/futbol-puan-durumu/": "Keyif, etkinlik ve el işi", "/zekat-hesaplama/": "Döviz, altın ve bütçe", "/elektrik-tuketimi-hesaplama/": "Ev düzeni ve faturalar"}
def topla(page, allg):
    b = BIRLES.get(page, {}); out = {}
    for t, it in allg:
        for c in it: out.setdefault(TASI.get(re.search(r'href="([^"]+)"', c).group(1), b.get(t, b.get(t.replace("&amp;", "&"), t))), []).append(c)
    return list(out.items())
NEWW = {"tr": "Yeni", "en": "New"}; LIVEW = {"tr": "Canlı", "en": "Live"}
def card(p, ck):
    d = p["desc"] if len(p["desc"]) <= 120 else p["desc"][:118].rsplit(" ", 1)[0] + "…"
    return f'<a class="tool-card" href="/{p["slug"]}/"><div class="tc-ic {ck}">{p["icon"]}</div><b>{p["h1"]}</b><p>{d}</p></a>'
total_before = total_after = 0
for page, groups in G.items():
    f = page + "/index.html"; s = open(f, encoding="utf-8").read(); lang = "en" if page.startswith("en/") else "tr"
    ck = re.search(r'<div class="subcat-block ([a-z]+)"', s).group(1)
    blocks = list(re.finditer(r'<div class="subcat-block [a-z]+" id="sub-\d+"><h2(?: data-n="[^"]*")?>(.*?)</h2><div class="tool-grid">(.*?)</div></div>', s, re.S))
    cards = {}; order = []
    for b in blocks:
        for c in re.findall(r'<a class="tool-card" href="[^"]+">.*?</a>', b.group(2), re.S):
            h = re.search(r'href="([^"]+)"', c).group(1); cards[h] = c; order.append((b.group(1), h))
    before = len(cards); total_before += before
    for p in PRO:
        if p["lang"] == lang and CATKEY.get(p["cat"][1]) and p["cat"][1].strip("/") == page and ("/" + p["slug"] + "/") not in cards:
            cards["/" + p["slug"] + "/"] = card(p, ck)
    # grupları kur: tanımlı gruplar + tanımsız kalan mevcut kartlar kendi eski grubunda
    placed = set(); out = []
    existing_titles = [b.group(1) for b in blocks]
    def grp(title, hs):
        items = [cards[h] for h in hs if h in cards and h not in placed]; placed.update(h for h in hs if h in cards); return (title, items)
    newgroups = [grp(t, hs) for t, hs in groups]
    keep = []
    for t in existing_titles:
        if t in ("Tüm Araçlar", "All Tools"): continue
        keep.append((t, [cards[h] for (bt, h) in order if bt == t and h not in placed]))
        placed.update(h for (bt, h) in order if bt == t)
    rest = [cards[h] for h in cards if h not in placed]
    # sıra: finans/yaşam gibi zaten gruplu sayfalarda eski gruplar önce, yeni gruplar sonra; diğerlerinde tanımlı gruplar
    if keep:
        merged = []
        for t, items in keep:
            extra = [g for g in newgroups if g[0] == t]
            merged.append((t, items + [c for g in extra for c in g[1]]))
        merged += [g for g in newgroups if g[0] not in dict(keep)]
        allg = merged
    else:
        allg = newgroups
    if rest:
        allg.append(("Diğer araçlar" if lang == "tr" else "More tools", rest))
    allg = topla(page, [(t, it) for t, it in allg if it])
    def badge(c):
        h = re.search(r'href="([^"]+)"', c).group(1); c = re.sub(r'\s*<span class="tc-badge[^"]*">[^<]*</span>', "", c)
        if h in NEWSET: c = c.replace("</b>", f' <span class="tc-badge new">{NEWW[lang]}</span></b>', 1)
        elif h in LIVE: c = c.replace("</b>", f' <span class="tc-badge live">{LIVEW[lang]}</span></b>', 1)
        return c
    html = "".join(f'<div class="subcat-block {ck}" id="sub-{i}"><h2 data-n="{len(it)} {("tool" if len(it) == 1 else "tools") if lang == "en" else "araç"}">{t}</h2><div class="tool-grid">' + "".join(badge(c) for c in it) + "</div></div>" for i, (t, it) in enumerate(allg))
    start, end = blocks[0].start(), blocks[-1].end()
    s = s[:start] + html + s[end:]
    tabs = "".join(f'<button class="subcat-tab{" active" if i == 0 else ""}" data-target="sub-{i}">{t}</button>' for i, (t, _) in enumerate(allg))
    s = re.sub(r'<div class="subcat-tabs">.*?</div>', '<div class="subcat-tabs">' + tabs + "</div>", s, count=1, flags=re.S)
    n = sum(len(it) for _, it in allg); total_after += n
    assert n == len(cards), (page, n, len(cards))
    # kategori açıklamasındaki araç sayısı
    s = re.sub(r"(Bu kategoride )\d+( ücretsiz araç var\.)", lambda m: m.group(1) + str(n) + m.group(2), s)
    s = re.sub(r"(\b)\d+( free tools? in this category\.)", lambda m: m.group(1) + str(n) + " free tools in this category.", s)
    open(f, "w", encoding="utf-8").write(s)
    print(f"{page}: {before} -> {n} kart, gruplar: {[t for t, _ in allg]}")
# canlı etiketi diğer kategori sayfalarındaki kartlara da
for page in ["afet-ve-deprem", "en/disaster-and-earthquake", "ev-ve-mutfak", "en/home-and-kitchen"]:
    f = page + "/index.html"
    if not os.path.exists(f): continue
    s = open(f, encoding="utf-8").read(); lang = "en" if page.startswith("en/") else "tr"
    def lb(m):
        c = m.group(0); h = re.search(r'href="([^"]+)"', c).group(1)
        if h in LIVE and "tc-badge" not in c: c = c.replace("</b>", f' <span class="tc-badge live">{LIVEW[lang]}</span></b>', 1)
        return c
    open(f, "w", encoding="utf-8").write(re.sub(r'<a class="tool-card" href="[^"]+">.*?</a>', lb, s, flags=re.S))
