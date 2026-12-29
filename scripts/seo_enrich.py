#!/usr/bin/env python3
"""Search Console sorgu verisine dayalı küçük SEO iyileştirmeleri (22 Aralık 2026).

- Belirli sayfaların <title> ve meta açıklamasını (og:/twitter: eşleriyle) günceller.
- SSS bölümüne yeni soru-cevaplar ekler; aynı soruyu FAQPage JSON-LD'ye de ekler.
- Kısa bir bilgi bloğunu (ör. soru dağılımı tablosu) SSS bölümünden hemen önce ekler.
Tekrar çalıştırmak güvenlidir: var olan soru veya blok yeniden eklenmez.
Hesaplama mantığına ve sayfa betiklerine dokunmaz.
"""
import html, json, re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent

META = {
    "": (None, "Yaklaşık 100 ücretsiz araç: maaş, KDV, kredi, sınav puanı, PDF, hava durumu ve deprem takibi. Kayıt gerekmez, hesaplamalar tarayıcında yapılır."),
    "en": (None, "More than 60 free online tools: percentage, VAT, loan, BMI, grade and PDF tools, plus weather and earthquake tracking. No sign-up; everything runs in your browser."),
    "brutten-nete-maas-hesaplama": (
        "Brütten Nete Maaş Hesaplama 2027 – 12 Aylık Net Maaş Tablosu",
        "Brüt maaşınızı girin; 2027 ve 2026 için SGK, işsizlik, kümülatif gelir vergisi ve damga vergisi kesintileriyle 12 aylık brütten nete maaş tablonuzu anında görün."),
    "kpss-puan-hesaplama": (
        "KPSS Puan Hesaplama 2026 – Tahmini KPSS P3 Puanı (Lisans)",
        "KPSS Genel Yetenek ve Genel Kültür doğru-yanlış sayılarınızı girin; netlerinizi ve geçmiş yıl verilerine dayalı tahmini KPSS P3 (lisans) puan aralığınızı görün."),
    "lgs-net-hesaplama": (
        "LGS Net Hesaplama 2027 – Ders Ders Net (3 Yanlış 1 Doğru)",
        "LGS doğru ve yanlış sayılarınızı girin; Türkçe, Matematik, Fen, İnkılap, Din ve İngilizce netlerinizi 3 yanlış 1 doğru kuralıyla ders ders hesaplayın."),
    "yks-net-hesaplama": (
        "YKS Net Hesaplama – TYT (120 Soru) ve AYT Net Hesaplayıcı",
        "TYT ve AYT doğru-yanlış sayılarınızı girin; 4 yanlış 1 doğru kuralıyla Türkçe, Matematik, Fen, Sosyal ve tüm AYT testleri için netinizi anında görün."),
    "vucut-kitle-indeksi-hesaplama": (None,
        "Boy ve kilonuzu girin; vücut kitle indeksinizi (VKİ / BMI), sınıfınızı ve boyunuza göre sağlıklı kilo aralığını öğrenin. Yaşa göre yorum notlarıyla."),
    "ales-net-hesaplama": (None,
        "ALES sayısal ve sözel doğru-yanlış sayılarınızı girin; 4 yanlış 1 doğru kuralıyla test test ve toplam ALES netinizi anında hesaplayın."),
    "burc-hesaplama": (None,
        "Doğum tarihinizi girin; güneş burcunuzu, elementini ve burcunuzun tarih aralığını anında öğrenin. Burç sınırındaki günler için not içerir."),
    "desi-hesaplama": (None,
        "Paketinizin en, boy ve yüksekliğini girin; kargo desisini ve gerçek ağırlıkla karşılaştırarak ücretlendirmeye esas ağırlığı anında hesaplayın."),
    "en/calculators": (None,
        "Free everyday calculators for percentages, age, dates, fractions, shoe and ring sizes and unit conversion. No sign-up."),
    "en/finance-and-money": (None,
        "Free calculators for VAT, loans, compound interest, salary raises, overtime and live exchange rates. Everything runs in your browser."),
    "en/games-and-entertainment": (None,
        "A zodiac-sign calculator and a tracker of free PC game deals with the source and date shown for every offer. Free, no sign-up."),
    "en/bmi-calculator": (None,
        "Enter your height and weight to get your body mass index (BMI), its category and the healthy weight range for your height, with notes on age."),
}

# 25 Aralık 2026: kategori ve hedef sayfalar
META.update({
 "finans-ve-para": [
  "Finans ve Para: Maaş, KDV, Kredi, Altın ve Döviz | Kolayı Var",
  "Net maaş, KDV, kredi, tazminat, kira artışı hesaplama; altın fiyatları, döviz kuru ve bütçe araçları tek sayfada. Ücretsiz, kayıt gerekmez."
 ],
 "egitim-ve-sinav": [
  "Sınav Hesaplama Araçları: YKS, KPSS, LGS Puan ve Net | Kolayı Var",
  "YKS, KPSS lisans ve önlisans, LGS, ALES net ve puan hesaplama, not ortalaması, sınav takvimi, çalışma planı ve kelime kartları. Kayıt gerekmez."
 ],
 "hesaplama-araclari": [
  "Hesaplama Araçları: Yüzde, Yaş, Tarih, Birim | Kolayı Var",
  "Yüzde, yaş, tarihe gün ekleme, desi, ayakkabı numarası, yüzük ölçüsü, kesir ve birim çevirme hesapları. Sonucu tarayıcında anında gör, kayıt gerekmez."
 ],
 "dosya-ve-pdf-araclari": [
  "PDF Araçları: Birleştir, Böl, Sıkıştır, Word’e Çevir | Kolayı Var",
  "PDF birleştirme, bölme, sıkıştırma, Word ve JPG çevirme, belge tarama ve resimden yazıya. Dosyaların cihazından çıkmaz, yükleme yapılmaz."
 ],
 "gunluk-yasam-kategori": [
  "Günlük Yaşam Araçları: Hava, Namaz Vakti, Planlama | Kolayı Var",
  "Hava durumu, namaz vakitleri, yemek planı, geri sayım, kargo takibi, aile takvimi ve ev işleri. Notların yalnızca kendi cihazında kalır."
 ],
 "teknoloji-ve-metin-araclari": [
  "QR Kod, CV, Şifre ve Metin Araçları | Kolayı Var",
  None
 ],
 "oyunlar-ve-eglence": [
  "Ücretsiz Günlük Oyunlar: Sudoku, Kelime, Bilgi | Kolayı Var",
  "Günün sudokusu, kelime bulmacası, bilgi yarışması, hafıza ve refleks oyunları. Her gün yenilenir, tarayıcıda açılır, kayıt gerekmez."
 ],
 "e-ticaret-araclari": [
  "E-ticaret Araçları: Komisyon, Kâr, Stok, Kargo | Kolayı Var",
  "Trendyol, Hepsiburada ve kendi mağazan için ücretsiz satıcı araçları: komisyon ve kâr, ROAS, stok kodu, ürün fotoğrafı, kargo etiketi, kampanya."
 ],
 "en/ecommerce-tools": [
  "E-commerce Tools: Fees, Profit, SKU, Labels | Kolayı Var",
  "Free tools for online sellers: marketplace fees and profit, ROAS, break-even, reorder point, SKU generator, product photos and shipping labels."
 ],
 "ev-ve-mutfak": [
  "Ev ve Mutfak Hesapları: Boya, Fayans, Klima, Tarif | Kolayı Var",
  "Odaya kaç litre boya, kaç fayans, kaç BTU klima gerekir? Pilav ve kahve ölçüsü, tarif ölçekleme, haftalık yemek planı ve fatura takibi."
 ],
 "en/home-and-kitchen": [
  "Home & Kitchen Calculators: Paint, Tiles, AC | Kolayı Var",
  "How much paint, how many tiles, what size air conditioner? Plus rice and coffee ratios, recipe scaling, meal planning and meter readings."
 ],
 "saglik-ve-yasam": [
  "Sağlık Hesaplama: VKİ, Nabız, Gebelik, Uyku | Kolayı Var",
  "Vücut kitle indeksi, ideal kilo, nabız aralığı, gebelik haftası, uyku saati, nefes egzersizi ve ilaç saatleri. Bilgilerin cihazından çıkmaz."
 ],
 "en/health-and-wellness": [
  "Health Calculators: BMI, Heart Rate, Sleep | Kolayı Var",
  "BMI, healthy weight, heart rate zones, due date, sleep times, breathing exercises and a medication schedule. Your details stay on your device."
 ],
 "afet-ve-deprem": [
  "Deprem Çantası, Hazırlık ve Son Depremler | Kolayı Var",
  "Deprem öncesinde, sırasında ve sonrasında yapılacaklar, deprem çantası listesi ve toplanma alanı bilgisi. Son depremleri aynı yerden izle."
 ],
 "hava-durumu": [
  "Hava Durumu: 81 İl, Saatlik ve 5 Günlük Tahmin | Kolayı Var",
  "İstanbul, Ankara, İzmir, Batman ve 81 ilin tamamı için saatlik ve 5 günlük hava durumu: sıcaklık, yağış, rüzgâr ve nem. Şehrine dokun, hemen gör."
 ],
 "doviz-kuru": [
  "Döviz Kuru ve Çevirici: Dolar, Euro, Sterlin | Kolayı Var",
  "Dolar, euro ve sterlini Türk lirasına çevir, kur tarihini gör. Kurlar Avrupa Merkez Bankası’nın iş günlerinde yayımladığı referans değerleridir."
 ],
 "deprem-takip": [
  "Son Depremler: Türkiye ve Dünya Deprem Listesi | Kolayı Var",
  "Türkiye ve dünyadaki son depremler: büyüklük, derinlik, yer ve saat. Kayıtlar AFAD, EMSC ve USGS verisinden gelir, yinelenenler birleştirilir."
 ],
 "kidem-tazminati-hesaplama": [
  None,
  "İşe giriş ve çıkış tarihini, brüt ücretini gir; kıdem tazminatını güncel tavan ve damga vergisi kesintisiyle brüt ve net olarak gör."
 ],
 "ihbar-tazminati-hesaplama": [
  None,
  "Çalışma sürene göre ihbar süresini ve brüt ücretinden ihbar tazminatının net tutarını hesapla. Gelir ve damga vergisi kesintileri ayrı görünür."
 ],
 "zam-hesaplama": [
  None,
  "Maaşına yapılan zam oranını ya da zamlı yeni maaşını hesapla. Eski ve yeni ücreti gir, artışı tutar ve yüzde olarak anında gör."
 ],
 "kira-artis-hesaplama": [
  None,
  "Mevcut kiranı ve TÜFE 12 aylık ortalama oranını gir; yasal üst sınıra göre yeni kiranı ve aylık artış tutarını anında hesapla."
 ],
 "yillik-izin-hesaplama": [
  None,
  "İşe giriş tarihini ve yaşını gir; İş Kanunu’na göre kaç gün yıllık izin hakkın olduğunu ve bir sonraki izin tarihini öğren."
 ],
 "pdf-bolme": [
  None,
  "PDF’den istediğin sayfaları ayır ya da her sayfayı ayrı dosya olarak kaydet. İşlem tarayıcında yapılır, dosyan hiçbir sunucuya yüklenmez."
 ],
 "pdf-jpg-cevirme": [
  None,
  "PDF sayfalarını yüksek kaliteli JPG resimlere çevir, hepsini ZIP olarak indir. Dosyan cihazında işlenir, sunucuya yüklenmez."
 ],
 "pdf-word-cevirme": [
  None,
  "PDF’deki metni düzenlenebilir Word (DOCX) dosyasına çevir. Dosyan cihazında işlenir, sunucuya yüklenmez. Ücretsiz, kayıt gerekmez."
 ],
 "jpg-pdf-cevirme": [
  None,
  "JPG, PNG ve WebP fotoğraflarını tek PDF dosyasında birleştir, sırasını ve sayfa boyutunu seç. Fotoğrafların cihazından çıkmaz."
 ],
 "en/calculators": [
  "Free Calculators: Percentage, Age, Dates, Units | Kolayı Var",
  None
 ],
 "en/finance-and-money": [
  "Finance Calculators: VAT, Loan, Interest, Rates | Kolayı Var",
  None
 ],
 "en/education-and-exams": [
  "Study Tools: GPA, Flashcards, Exam Planner | Kolayı Var",
  None
 ],
 "en/daily-life": [
  "Daily Life Tools: Weather, Meals, Countdown | Kolayı Var",
  None
 ],
 "en/pdf-and-file-tools": [
  "PDF Tools: Merge, Split, Compress, Convert | Kolayı Var",
  "Merge, split, compress, rotate and convert PDFs, scan documents and edit photos. Everything runs in your browser, so files are never uploaded."
 ],
 "en/tech-and-text-tools": [
  "Text and Tech Tools: QR Code, Resume, Password | Kolayı Var",
  None
 ],
 "en/games-and-entertainment": [
  "Free PC Games and Fun Tools | Kolayı Var",
  None
 ],
 "en/disaster-and-earthquake": [
  "Latest Earthquakes: Türkiye and Worldwide | Kolayı Var",
  "See recent earthquakes in Türkiye and worldwide with magnitude, place and time. Data comes from AFAD, EMSC and USGS, with the source on every record."
 ],
})

BLOCKS = {
    "lgs-net-hesaplama": ("lgs-dagilim", """<section class="seo-extra" id="lgs-dagilim"><h2>LGS soru dağılımı</h2>
<p>LGS iki oturumda toplam 90 sorudan oluşur. Netler ders ders hesaplanır; her derste 3 yanlış 1 doğruyu götürür.</p>
<table><thead><tr><th>Oturum</th><th>Ders</th><th>Soru</th></tr></thead><tbody>
<tr><td>Sözel</td><td>Türkçe</td><td>20</td></tr>
<tr><td>Sözel</td><td>T.C. İnkılap Tarihi ve Atatürkçülük</td><td>10</td></tr>
<tr><td>Sözel</td><td>Din Kültürü ve Ahlak Bilgisi</td><td>10</td></tr>
<tr><td>Sözel</td><td>Yabancı Dil</td><td>10</td></tr>
<tr><td>Sayısal</td><td>Matematik</td><td>20</td></tr>
<tr><td>Sayısal</td><td>Fen Bilimleri</td><td>20</td></tr>
</tbody></table>
<p>Netlerinizi bulduktan sonra tahmini puanınızı <a href="/lgs-puan-hesaplama/">LGS puan hesaplama</a> aracıyla görebilirsiniz.</p></section>"""),
    "yks-net-hesaplama": ("tyt-dagilim", """<section class="seo-extra" id="tyt-dagilim"><h2>TYT'de 120 soru nasıl dağılır?</h2>
<table><thead><tr><th>Test</th><th>Soru</th></tr></thead><tbody>
<tr><td>Türkçe</td><td>40</td></tr><tr><td>Sosyal Bilimler</td><td>20</td></tr>
<tr><td>Temel Matematik</td><td>40</td></tr><tr><td>Fen Bilimleri</td><td>20</td></tr>
</tbody></table>
<p>Hem TYT'de hem AYT'de net, Doğru − (Yanlış / 4) formülüyle bulunur. Netten tahmini puana geçmek için <a href="/yks-puan-hesaplama/">YKS puan hesaplama</a> aracını kullanabilirsiniz.</p></section>"""),
}

FAQ = {
    "lgs-net-hesaplama": [
        ("LGS kaç soru ve kaç dakika?", "LGS toplam 90 sorudur: sözel oturumda 50 soru (75 dakika), sayısal oturumda 40 soru (80 dakika)."),
        ("LGS neti puana nasıl çevrilir?", "Puan, derslerin katsayıları ve MEB'in o yılki standartlaştırmasıyla 100–500 arasında hesaplanır. Tahmini değer için LGS puan hesaplama aracını kullanabilirsiniz."),
    ],
    "yks-net-hesaplama": [
        ("TYT kaç soru?", "TYT 120 sorudur: Türkçe 40, Sosyal Bilimler 20, Temel Matematik 40, Fen Bilimleri 20."),
        ("AYT neti nasıl hesaplanır?", "AYT'de de 4 yanlış 1 doğruyu götürür. Her testin neti Doğru − (Yanlış / 4) ile ayrı bulunur; alanınıza giren testlerin netleri toplanır."),
    ],
    "kpss-puan-hesaplama": [
        ("KPSS tahmini sıralamam kaç olur?", "Sıralama, o yıl sınava giren adayların puan dağılımına bağlıdır ve ÖSYM sonuçlarla birlikte açıklar. Bu araç sıralama tahmini yapmaz; yalnızca geçmiş yıl istatistiklerine dayalı tahmini P3 puan aralığını gösterir."),
        ("KPSS P3 hangi adaylar için kullanılır?", "P3 puanı, KPSS lisans düzeyinde Genel Yetenek ve Genel Kültür testlerinden hesaplanan ve lisans mezunu kadro tercihlerinde kullanılan puan türüdür."),
    ],
    "vucut-kitle-indeksi-hesaplama": [
        ("VKİ yaşa göre değişir mi?", "Yetişkinlerde (18 yaş ve üzeri) aynı sınırlar kullanılır. Çocuk ve ergenlerde VKİ, yaşa ve cinsiyete göre persentil tablolarıyla yorumlanır; bu araç yetişkin sınıflandırmasını gösterir. İleri yaşta ideal aralık kişiye göre değişebileceği için doktor değerlendirmesi önemlidir."),
    ],
    "yas-hesaplama": [
        ("1990 doğumlu 2026'da kaç yaşında?", "2026'da doğum gününüz geçtiyse 36, henüz gelmediyse 35 yaşındasınız. Gün gün kesin sonuç için doğum tarihinizi araca girin."),
        ("Doğum yılından yaş nasıl hesaplanır?", "Hesaplanan yıldan doğum yılını çıkarın; doğum gününüz o yıl henüz gelmediyse sonuçtan 1 eksiltin. Örneğin 2026'da 2000 doğumlu biri 25 ya da 26 yaşındadır."),
    ],
    "en/bmi-calculator": [
        ("Does BMI change with age?", "Adults (18 and over) use the same BMI categories. For children and teens, BMI is read against age- and sex-specific percentile charts; this calculator shows the adult classification. In older age a healthy range can differ from person to person, so a doctor's view matters."),
    ],
    "en/age-calculator": [
        ("How old is someone born in 1990 in 2026?", "In 2026 they are 36 if their birthday has already passed, or 35 if it has not. Enter the exact date of birth for a day-by-day result."),
    ],
}


def esc(s):
    return html.escape(s, quote=True)


def set_meta(h, title, desc):
    if title:
        h = re.sub(r"<title>.*?</title>", f"<title>{esc(title)}</title>", h, count=1, flags=re.S)
        for p in ('property="og:title"', 'name="twitter:title"'):
            h = re.sub(rf'(<meta {p} content=")[^"]*(")', lambda m: m[1] + esc(title) + m[2], h)
    if desc:
        for p in ('name="description"', 'property="og:description"', 'name="twitter:description"'):
            h = re.sub(rf'(<meta {p} content=")[^"]*(")', lambda m: m[1] + esc(desc) + m[2], h)
    return h


def add_faq(h, items):
    sec = re.search(r'<section class="faq">.*?</section>', h, re.S)
    if not sec:
        return h, 0
    added = 0
    block = sec.group(0)
    for q, a in items:
        if esc(q) in block or q in block:
            continue
        block = block.replace("</section>", f"<details><summary>{esc(q)}</summary><p>{esc(a)}</p></details></section>", 1)
        added += 1
    h = h[:sec.start()] + block + h[sec.end():]
    # JSON-LD
    for m in re.finditer(r'(<script type="application/ld\+json">)(.*?)(</script>)', h, re.S):
        try:
            data = json.loads(m.group(2))
        except Exception:
            continue
        nodes = data if isinstance(data, list) else data.get("@graph", [data]) if isinstance(data, dict) else []
        faq = next((n for n in nodes if isinstance(n, dict) and n.get("@type") == "FAQPage"), None)
        if not faq:
            continue
        have = {q.get("name") for q in faq["mainEntity"]}
        for q, a in items:
            if q not in have:
                faq["mainEntity"].append({"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}})
        new = m.group(1) + json.dumps(data, ensure_ascii=False) + m.group(3)
        h = h[:m.start()] + new + h[m.end():]
        break
    return h, added


def add_block(h, key, block):
    if f'id="{key}"' in h:
        return h
    return h.replace('<section class="faq">', block + "\n" + '<section class="faq">', 1)


def main():
    changed = 0
    for slug in sorted(set(META) | set(FAQ) | set(BLOCKS)):
        f = ROOT / slug / "index.html"
        h0 = h = f.read_text(encoding="utf-8")
        if slug in META:
            h = set_meta(h, *META[slug])
        if slug in BLOCKS:
            h = add_block(h, *BLOCKS[slug])
        if slug in FAQ:
            h, _ = add_faq(h, FAQ[slug])
        if h != h0:
            f.write_text(h, encoding="utf-8")
            changed += 1
    print(f"seo_enrich: {changed} sayfa güncellendi")


if __name__ == "__main__":
    main()
