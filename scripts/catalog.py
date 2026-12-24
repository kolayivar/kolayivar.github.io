#!/usr/bin/env python3
"""Sitenin tek araç kataloğu: kategori, grup, sıra ve ikon. Menü, ana sayfa, kategori sayfaları, dizin ve ilgili araçlar buradan üretilir.
Araç adı ve kısa açıklaması scripts/catalog-text.json'dadır."""
CATS = [  # anahtar, TR/EN adres, menü adı, ikon
 ("fin", "/finans-ve-para/", "/en/finance-and-money/", "Finans", "Finance", "coins"),
 ("calc", "/hesaplama-araclari/", "/en/calculators/", "Hesaplama", "Calculators", "calculator"),
 ("edu", "/egitim-ve-sinav/", "/en/education-and-exams/", "Eğitim", "Education", "school"),
 ("pdf", "/dosya-ve-pdf-araclari/", "/en/pdf-and-file-tools/", "PDF ve dosya", "PDF & files", "file-text"),
 ("life", "/gunluk-yasam-kategori/", "/en/daily-life/", "Günlük yaşam", "Daily life", "home"),
 ("tech", "/teknoloji-ve-metin-araclari/", "/en/tech-and-text-tools/", "Metin ve teknoloji", "Text & tech", "device-laptop"),
 ("game", "/oyunlar-ve-eglence/", "/en/games-and-entertainment/", "Oyunlar", "Games", "puzzle"),
 ("live", "/canli-veriler/", "/en/live-data/", "Canlı veriler", "Live data", "activity"),
]
SUB = {  # canlı verinin eski tekil kategori sayfaları (adresleri korunur)
 "/afet-ve-deprem/": "eq", "/cevre-ve-hava-kalitesi/": "air", "/dunya-gundemi-kategori/": "news", "/uzay-ve-bilim/": "space",
 "/en/disaster-and-earthquake/": "eq", "/en/environment-and-air-quality/": "air", "/en/world-news-category/": "news", "/en/space-and-science/": "space"}
TR = {
 "fin": [("Maaş ve haklar", "brutten-nete-maas-hesaplama:cash zam-hesaplama:trending-up fazla-mesai-hesaplama:clock-plus yillik-izin-hesaplama:beach kidem-tazminati-hesaplama:briefcase ihbar-tazminati-hesaplama:mail-opened mesai-vardiya-takvimi:calendar-time"),
         ("Vergi, kredi ve birikim", "kdv-hesaplama:receipt-tax kredi-hesaplama:building-bank bilesik-faiz-hesaplama:chart-line kira-artis-hesaplama:home-dollar birikim-meydan-okumasi:pig-money"),
         ("Altın ve döviz", "altin-fiyatlari:coin doviz-kuru:currency-dollar"),
         ("Bütçe ve ödemeler", "gelir-gider-takibi:wallet aylik-butce-plani:chart-pie odeme-takvimi:calendar-dollar abonelik-takibi:repeat hesap-bolustur:receipt"),
         ("Alışveriş ve fiyat", "akilli-alisveris-listesi:shopping-cart birim-fiyat-karsilastirma:scale sepet-karsilastirma:basket fiyat-takip-defteri:chart-dots market-firsatlari:building-store akaryakit-fiyatlari:gas-station"),
         ("İşletme", "kar-maliyet-analizi:report-money teklif-olusturucu:file-invoice")],
 "calc": [("Oran ve ölçü", "yuzde-hesaplama:percentage indirim-hesaplama:discount birim-cevirici:ruler-2 metrekare-hesaplama:ruler-measure desi-hesaplama:package yakit-tuketimi-hesaplama:gas-station"),
          ("Tarih ve saat", "yas-hesaplama:cake iki-tarih-arasi-gun-hesaplama:calendar-stats saat-dilimi-karsilastirici:world"),
          ("Sağlık", "vucut-kitle-indeksi-hesaplama:heart-rate-monitor ideal-kilo-hesaplama:target gunluk-kalori-ihtiyaci-hesaplama:flame gebelik-haftasi-hesaplama:baby-carriage")],
 "edu": [("Puan hesaplama", "yks-puan-hesaplama:school kpss-puan-hesaplama:building-community lgs-puan-hesaplama:star obp-hesaplama:backpack"),
         ("Net hesaplama", "yks-net-hesaplama:checklist kpss-net-hesaplama:list-check lgs-net-hesaplama:pencil ales-net-hesaplama:book"),
         ("Not ortalaması", "universite-ortalama-hesaplama:award karne-ortalamasi-hesaplama:certificate vize-final-ortalama-hesaplama:writing"),
         ("Çalışma ve takip", "ders-calisma-merkezi:books sinav-calisma-planlayici:calendar-event ders-programi:table kelime-kartlari:cards soru-takip:circle-check deneme-takip:chart-bar"),
         ("Takvim ve fırsatlar", "sinav-takvimi:calendar resmi-tatiller:beach burs-staj-firsatlari:gift")],
 "pdf": [("PDF düzenle", "pdf-birlestirme:files pdf-bolme:cut pdf-dondurme:rotate-clockwise pdf-sikistirma:file-zip"),
         ("PDF dönüştür", "pdf-word-cevirme:file-text word-pdf-cevirme:file-type-pdf pdf-jpg-cevirme:photo-down jpg-pdf-cevirme:photo-up"),
         ("Tara ve oku", "belge-tarayici:scan resimden-yaziya-ocr:text-scan-2"),
         ("Fotoğraf ve ses", "gorsel-sikistirma:photo-minus fotograf-duzenleme:adjustments arka-plan-temizleme:background ses-kesme:music")],
 "life": [("Bugün", "benim-gunum:sun gunluk-plan:notes gunluk-yasam:layout-dashboard namaz-vakitleri:building-mosque hava-durumu:cloud bugun-ne-giysem:jacket kolay-kullanim:accessible"),
          ("Planlama", "geri-sayim:hourglass kontrol-listesi:checkbox pomodoro-odak-saati:clock"),
          ("Ev ve aile", "aile-takvimi:users ev-isleri-cizelgesi:wash ev-stok-skt-takibi:fridge ilac-saatleri:pill sayac-fatura-takibi:bolt"),
          ("Mutfak ve stil", "haftalik-yemek-plani:tools-kitchen-2 bugun-ne-yesem:soup tarif-olcekleme:chef-hat kiyafet-renk-uyumu:hanger"),
          ("Ulaşım ve araç", "toplu-tasima:bus yol-trafik-durumu:traffic-lights arac-bakim-takibi:car kargo-takip:truck-delivery"),
          ("Kamu, iş ve hizmetler", "e-devlet-kisayollari:building-monument kesinti-merkezi:plug-connected-x is-ilanlari:briefcase kariyer-merkezi:compass"),
          ("Keyif ve etkinlik", "film-secici:movie spor-merkezi:ball-football piksel-atolyesi:palette kura-cekilis:ticket etiket-tasarimci:tag")],
 "tech": [("Metin ve belge", "cv-hazirlama:id kelime-sayaci:letter-case buyuk-kucuk-harf-cevirme:typography"),
          ("Kod, renk ve güvenlik", "qr-kod-olusturucu:qrcode barkod-olusturucu:barcode sifre-olusturucu:lock renk-paleti-olusturucu:brush renk-kontrast-kontrolu:contrast"),
          ("Bağlantı ve cihaz", "internet-hiz-testi:wifi ip-adresim:network kamera-mikrofon-testi:microphone")],
 "game": [("Her gün yeni", "gunun-kelimesi:abc gunun-quiz:trophy gunluk-sudoku:grid-dots zihin-arenasi:brain"),
          ("Kelime ve zekâ", "kelime-avi:search kelime-karistirmaca:arrows-shuffle hafiza-kartlari:copy hizli-matematik-meydan-okumasi:math-symbols refleks-testi:bolt"),
          ("Eğlence", "tabu-gecesi:masks-theater ucretsiz-oyunlar:device-gamepad-2 burc-hesaplama:zodiac-aries")],
 "live": [("Tek kaynaktan izle", "deprem-takip:activity-heartbeat hava-kalitesi:wind dunya-gundemi:news uzay-havasi:planet")],
}
EN = {
 "fin": [("Pay and hours", "raise-calculator:trending-up overtime-pay-calculator:clock-plus shift-tracker:calendar-time"),
         ("Tax, loans and saving", "vat-calculator:receipt-tax loan-calculator:building-bank compound-interest-calculator:chart-line"),
         ("Gold and currency", "gold-prices:coin exchange-rate:currency-dollar"),
         ("Budgets and payments", "budget-tracker:wallet envelope-budget:chart-pie payment-calendar:calendar-dollar subscription-tracker:repeat tip-calculator:receipt"),
         ("Shopping and prices", "shopping-list:shopping-cart unit-price-comparison:scale basket-comparison:basket price-tracker:chart-dots"),
         ("Business", "profit-margin-calculator:report-money quote-maker:file-invoice")],
 "calc": [("Percentages and measures", "percentage-calculator:percentage discount-calculator:discount unit-converter:ruler-2 square-meter-calculator:ruler-measure dimensional-weight-calculator:package fuel-cost-calculator:gas-station"),
          ("Dates", "age-calculator:cake days-between-dates:calendar-stats"),
          ("Health", "bmi-calculator:heart-rate-monitor ideal-weight-calculator:target calorie-calculator:flame pregnancy-due-date-calculator:baby-carriage")],
 "edu": [("Grades", "gpa-calculator:award final-grade-calculator:writing"), ("Study", "study-hub:books study-planner:calendar-event class-timetable:table flashcards:cards practice-question-tracker:circle-check")],
 "pdf": [("Edit PDFs", "merge-pdf:files split-pdf:cut rotate-pdf:rotate-clockwise compress-pdf:file-zip"), ("Convert PDFs", "pdf-to-word:file-text word-to-pdf:file-type-pdf pdf-to-jpg:photo-down jpg-to-pdf:photo-up"),
         ("Scan and read", "document-scanner:scan image-to-text-ocr:text-scan-2"), ("Photos and audio", "image-compressor:photo-minus photo-editor:adjustments background-remover:background audio-trimmer:music")],
 "life": [("Today", "my-day:sun weather:cloud what-to-wear:jacket easy-view:accessible countdown:hourglass"), ("Home and family", "family-calendar:users chore-rota:wash pantry-tracker:fridge medication-schedule:pill meter-readings:bolt"),
          ("Kitchen and style", "meal-planner:tools-kitchen-2 recipe-scaler:chef-hat outfit-color-matcher:hanger"), ("Car and career", "car-maintenance:car career-hub:compass"), ("Events and crafts", "random-draw:ticket label-maker:tag")],
 "tech": [("Text and documents", "resume-builder:id word-counter:letter-case case-converter:typography"), ("Codes, colour and security", "qr-code-generator:qrcode barcode-generator:barcode password-generator:lock color-contrast-checker:contrast"),
          ("Connection and devices", "internet-speed-test:wifi what-is-my-ip:network camera-mic-test:microphone")],
 "game": [("Fun", "free-games:device-gamepad-2 zodiac-sign-calculator:zodiac-aries")],
 "live": [("Follow at the source", "earthquake-tracker:activity-heartbeat air-quality:wind world-news:news space-weather:planet")],
}
LIVE = {"tr": "altin-fiyatlari doviz-kuru hava-durumu namaz-vakitleri bugun-ne-giysem benim-gunum toplu-tasima yol-trafik-durumu deprem-takip hava-kalitesi dunya-gundemi uzay-havasi ucretsiz-oyunlar".split(),
        "en": "gold-prices exchange-rate weather what-to-wear my-day earthquake-tracker air-quality world-news space-weather free-games".split()}
NEW = {"tr": "benim-gunum namaz-vakitleri sinav-takvimi toplu-tasima odeme-takvimi abonelik-takibi e-devlet-kisayollari kesinti-merkezi arac-bakim-takibi resmi-tatiller aile-takvimi kolay-kullanim ilac-saatleri kariyer-merkezi ev-stok-skt-takibi akilli-alisveris-listesi".split(),
       "en": "my-day what-to-wear payment-calendar subscription-tracker study-hub career-hub family-calendar pantry-tracker car-maintenance medication-schedule shopping-list easy-view".split()}
UI_ICONS = "search menu-2 x chevron-down chevron-right arrow-right arrow-up-right star star-filled clock sparkles shield-check device-desktop database refresh alert-triangle language external-link share-3 printer download trash plus map-pin flask filter sort-ascending-letters mood-smile volume player-stop cookie history folder upload circle-dot bulb list-details world-check droplet snowflake cloud-rain cloud-storm mist sun-high info-circle currency-euro".split()

def tools(lang):
    """{adres: {cat, group, slug, icon}} — sıra korunur"""
    out = {}
    for k, groups in (TR if lang == "tr" else EN).items():
        for g, items in groups:
            for it in items.split():
                s, i = it.split(":"); out[("/" if lang == "tr" else "/en/") + s + "/"] = {"cat": k, "group": g, "slug": s, "icon": i}
    return out
