"""20 yeni uygulamanın sayfa içerikleri (TR + EN). build_new_apps.py tarafından kullanılır."""
from build_daily_apps import io

CATS = {"pdf": (("Dosya ve PDF Araçları", "/dosya-ve-pdf-araclari/"), ("PDF & File Tools", "/en/pdf-and-file-tools/")),
        "tech": (("Teknoloji ve Metin Araçları", "/teknoloji-ve-metin-araclari/"), ("Tech & Text Tools", "/en/tech-and-text-tools/")),
        "fin": (("Finans ve Para", "/finans-ve-para/"), ("Finance & Money", "/en/finance-and-money/")),
        "life": (("Günlük Yaşam", "/gunluk-yasam-kategori/"), ("Daily Life", "/en/daily-life/"))}
PDFLIBS = ["/lib/pdf.js", "/lib/pdf-lib.min.js"]
H = {"tr": ("Nasıl kullanılır?", "Nasıl çalışır?", "Sınırlar ve gizlilik", "Sık sorulanlar"), "en": ("How to use it", "How it works", "Limits and privacy", "Frequently asked questions")}

def f(id_, label, inp):
    return f'<div class="field"><label for="{id_}">{label}</label>{inp}</div>'

def fileinp(id_, label, accept, multiple=False, capture=False):
    return (f'<label class="kv-drop" for="{id_}"><span class="kv-drop-ic" aria-hidden="true">⬆</span><b>{label}</b>'
            f'<input type="file" id="{id_}" accept="{accept}"{" multiple" if multiple else ""}{" capture=\"environment\"" if capture else ""} class="sr-only"></label>')

def art(l, steps, how, limits):
    h = H[l]
    return (f'<article><h2>{h[0]}</h2><ol class="kv-steps">' + "".join(f"<li>{s}</li>" for s in steps) + f'</ol>'
            f'<h2>{h[1]}</h2><p>{how}</p><h2>{h[2]}</h2><p>{limits}</p></article>')

PAGES = []
def add(key, slug_tr, slug_en, cat, icon, js, tr, en):
    for l, d, slug, alt in (("tr", tr, slug_tr, slug_en), ("en", en, slug_en, slug_tr)):
        PAGES.append(dict(lang=l, slug=slug, alt=alt, icon=icon, cat=CATS[cat][0 if l == "tr" else 1], title=d["title"], h1=d["h1"], desc=d["desc"], lede=d["lede"],
                          main=d["main"], js=js, faq=(H[l][3], d["faq"]), art=art(l, d["steps"], d["how"], d["lim"])))

# 1 ---------------------------------------------------------------- Görsel sıkıştırma
def ic(l):
    t = {"tr": ("Görselleri seç (birden çok olabilir)", "Biçim", "Kalite", "En fazla genişlik (px)", "En fazla yükseklik (px)", "Boş bırakırsan boyut değişmez", "Tümünü indir (ZIP)"),
         "en": ("Choose images (several allowed)", "Format", "Quality", "Max width (px)", "Max height (px)", "Leave empty to keep the size", "Download all (ZIP)")}[l]
    return (f'<div class="box">{fileinp("ic-file", t[0], "image/*", True)}<p id="ic-count" class="note"></p>'
            f'<form id="ic-opts" class="fields" onsubmit="return false">' + f("ic-format", t[1], '<select id="ic-format"><option value="image/webp">WebP</option><option value="image/jpeg">JPEG</option><option value="image/png">PNG</option></select>')
            + f("ic-q", t[2] + ' <output id="ic-qv">80</output>', '<input id="ic-q" type="range" min="30" max="95" value="80">') + f("ic-w", t[3], f'<input id="ic-w" inputmode="numeric" placeholder="{t[5]}">')
            + f("ic-h", t[4], f'<input id="ic-h" inputmode="numeric" placeholder="{t[5]}">') + f'</form><p id="ic-msg" class="note" aria-live="polite"></p><ul id="ic-list" class="kv-files"></ul><button type="button" class="btn" id="ic-all" hidden>{t[6]}</button></div>')
add("ic", "gorsel-sikistirma", "en/image-compressor", "pdf", "🗜️", ["/lib/jszip.min.js", "kv-store.js", "image-compressor.js"],
 dict(title="Görsel Sıkıştırma ve Boyutlandırma (JPG, PNG, WebP) | Kolayı Var", h1="Görsel Sıkıştırma ve Boyutlandırma",
      desc="Fotoğrafları yüklemeden, tarayıcıda küçült ve yeniden boyutlandır. JPG, PNG ve WebP; toplu işlem ve ZIP indirme. Ücretsiz, kayıt yok.",
      lede="Fotoğrafları sunucuya göndermeden küçült, boyutlandır ve WebP, JPEG ya da PNG olarak kaydet. Toplu işlem desteklenir.", main=ic("tr"),
      steps=["Görselleri seç; birden çok dosyayı aynı anda ekleyebilirsin.", "Biçimi ve kaliteyi seç; gerekiyorsa en fazla genişlik ve yüksekliği yaz.", "Her dosyanın önce/sonra boyutunu gör, tek tek ya da ZIP olarak indir."],
      how="Görsel tarayıcının çizim yüzeyine (canvas) yeniden çizilir ve seçtiğin biçim ve kalitede kodlanır. En boy oranı korunur; yalnızca belirttiğin sınırı aşan görseller küçültülür. WebP genellikle aynı görünüşte JPEG'den daha küçük dosya verir; şeffaf arka plan gerekiyorsa PNG ya da WebP seç.",
      lim="Dosyalar cihazından çıkmaz. Yeniden kodlama EXIF bilgilerini (konum, kamera modeli) kaldırır; bu çoğu zaman gizlilik açısından iyidir. Zaten çok sıkıştırılmış görseller daha da büyüyebilir; araç bu durumda seni uyarır. Telefonlarda çok büyük (50 MP üzeri) fotoğraflar yavaş işlenebilir.",
      faq=[("Kaliteyi kaç yapmalıyım?", "Web ve mesajlaşma için 70–85 arası çoğu zaman gözle fark edilmeyen bir kayıpla ciddi küçülme sağlar. Baskı için 90 ve üzeri tercih edilir."), ("Fotoğraflarım bir yere yükleniyor mu?", "Hayır. Tüm işlem tarayıcında yapılır; sayfa dosyalarını sunucuya göndermez."), ("Konum bilgisi silinir mi?", "Evet. Yeniden kodlanan görsel EXIF bilgilerini taşımaz.")]),
 dict(title="Image Compressor and Resizer (JPG, PNG, WebP)", h1="Image Compressor and Resizer",
      desc="Compress and resize photos in your browser without uploading them. JPG, PNG and WebP, batch processing and ZIP download. Free, no sign-up.",
      lede="Shrink, resize and convert photos to WebP, JPEG or PNG without sending them to a server. Batch processing included.", main=ic("en"),
      steps=["Choose your images; you can add several at once.", "Pick the format and quality, and optionally a maximum width and height.", "See each file's before/after size and download one by one or as a ZIP."],
      how="Each image is redrawn on a canvas and encoded in the format and quality you choose. The aspect ratio is kept and only images larger than your limits are scaled down. WebP usually gives smaller files than JPEG at the same visual quality; choose PNG or WebP if you need transparency.",
      lim="Files never leave your device. Re-encoding removes EXIF data such as location and camera model, which is usually good for privacy. Images that are already heavily compressed can get bigger; the tool warns you when that happens. Very large photos (over 50 MP) can be slow on phones.",
      faq=[("What quality should I use?", "For the web and messaging, 70–85 usually gives a big saving with little visible loss. Use 90 or more for printing."), ("Are my photos uploaded?", "No. Everything runs in your browser and nothing is sent to a server."), ("Is location data removed?", "Yes. The re-encoded image does not carry EXIF data.")]))

# 2 ---------------------------------------------------------------- QR
def qr(l):
    t = {"tr": dict(type="QR türü", url="Bağlantı (URL)", text="Metin", wifi="Wi-Fi ağı", tel="Telefon", sms="SMS", mail="E-posta", vcard="Kartvizit", content="İçerik", ssid="Ağ adı (SSID)", pw="Şifre", sec="Güvenlik", hid="Gizli ağ",
                    phone="Telefon", msg="Mesaj", email="E-posta", subj="Konu", name="Ad soyad", org="Kurum", ec="Hata düzeltme", fg="Ön renk", bg="Arka renk", px="PNG boyutu (px)", ph="https://"),
         "en": dict(type="QR type", url="Link (URL)", text="Text", wifi="Wi-Fi network", tel="Phone", sms="SMS", mail="Email", vcard="Contact card", content="Content", ssid="Network name (SSID)", pw="Password", sec="Security", hid="Hidden network",
                    phone="Phone", msg="Message", email="Email", subj="Subject", name="Full name", org="Organisation", ec="Error correction", fg="Foreground", bg="Background", px="PNG size (px)", ph="https://")}[l]
    opts = "".join(f'<option value="{k}">{t[k]}</option>' for k in ("url", "text", "wifi", "tel", "sms", "mail", "vcard"))
    return (f'<div class="box kv-split"><form id="qr-form" class="fields">' + f("qr-type", t["type"], f'<select id="qr-type">{opts}</select>')
      + f'<div class="field wide" data-for="url text"><label for="qr-text">{t["content"]}</label><textarea id="qr-text" rows="3" placeholder="{t["ph"]}">https://kolayivar.github.io/</textarea></div>'
      + f'<div class="field" data-for="wifi"><label for="qr-ssid">{t["ssid"]}</label><input id="qr-ssid"></div><div class="field" data-for="wifi"><label for="qr-pass">{t["pw"]}</label><input id="qr-pass"></div>'
      + f'<div class="field" data-for="wifi"><label for="qr-sec">{t["sec"]}</label><select id="qr-sec"><option>WPA</option><option>WEP</option><option value="nopass">—</option></select></div><div class="field" data-for="wifi"><label><input type="checkbox" id="qr-hidden"> {t["hid"]}</label></div>'
      + f'<div class="field" data-for="tel sms vcard"><label for="qr-phone">{t["phone"]}</label><input id="qr-phone" type="tel"></div><div class="field wide" data-for="sms"><label for="qr-msg">{t["msg"]}</label><input id="qr-msg"></div>'
      + f'<div class="field" data-for="mail vcard"><label for="qr-email">{t["email"]}</label><input id="qr-email" type="email"></div><div class="field" data-for="mail"><label for="qr-subj">{t["subj"]}</label><input id="qr-subj"></div>'
      + f'<div class="field" data-for="vcard"><label for="qr-name">{t["name"]}</label><input id="qr-name"></div><div class="field" data-for="vcard"><label for="qr-org">{t["org"]}</label><input id="qr-org"></div>'
      + f("qr-ec", t["ec"], '<select id="qr-ec"><option value="L">L (7%)</option><option value="M" selected>M (15%)</option><option value="Q">Q (25%)</option><option value="H">H (30%)</option></select>')
      + f("qr-fg", t["fg"], '<input type="color" id="qr-fg" value="#1B2430">') + f("qr-bg", t["bg"], '<input type="color" id="qr-bg" value="#FFFFFF">')
      + f("qr-px", t["px"], '<select id="qr-px"><option>512</option><option selected>1024</option><option>2048</option></select>')
      + f'</form><div class="kv-preview"><div id="qr-out" class="qr-out" aria-live="polite"></div><p id="qr-warn" class="warn"></p><div class="sp-actions"><button type="button" class="btn" id="qr-png">PNG</button><button type="button" class="btn ghost" id="qr-svg">SVG</button></div></div></div>')
_qr0 = qr
def qr(l):
    import re as _re
    return _re.sub(r'data-for="(?!url)([^"]*)"', r'data-for="\1" hidden', _qr0(l))
add("qr", "qr-kod-olusturucu", "en/qr-code-generator", "tech", "🔳", ["/lib/qrcode.js", "kv-store.js", "qr-studio.js"],
 dict(title="QR Kod Oluşturucu: Link, Wi-Fi, Kartvizit (Ücretsiz) | Kolayı Var", h1="QR Kod Stüdyosu",
      desc="Bağlantı, metin, Wi-Fi, telefon, SMS, e-posta ve kartvizit için QR kod oluştur; rengini seç, PNG veya SVG indir. Süresiz, yönlendirmesiz ve ücretsiz.",
      lede="Bağlantı, Wi-Fi, kartvizit ve daha fazlası için QR kod oluştur. Kodlar doğrudan içeriği taşır; arada yönlendirme ya da süre sınırı yoktur.", main=qr("tr"),
      steps=["QR türünü seç ve bilgileri gir; kod yazdıkça güncellenir.", "Gerekirse renkleri ve hata düzeltme seviyesini değiştir.", "Baskı için SVG, ekran ve mesaj için PNG indir; kullanmadan önce telefonla test et."],
      how="Kod, açık kaynaklı qrcode-generator kütüphanesiyle (MIT) tamamen tarayıcında üretilir. Wi-Fi kodu telefonların tanıdığı standart WIFI biçimini, kartvizit ise vCard 3.0 biçimini kullanır. Hata düzeltme seviyesi yükseldikçe kod daha dayanıklı ama daha sık desenli olur.",
      lim="Birçok QR sitesinden farklı olarak bağlantın bir yönlendirme sunucusundan geçmez; bu yüzden kod hiçbir zaman süresi dolup bozulmaz, ancak sonradan düzenlenemez ve taranma istatistiği tutulmaz. Çok uzun metinler QR'a sığmaz. Açık ön plan ile koyu arka plan bazı tarayıcı uygulamalarında okunmayabilir.",
      faq=[("QR kodun süresi dolar mı?", "Hayır. İçerik doğrudan koda yazıldığı için bir sunucuya bağlı değildir."), ("Wi-Fi şifrem bir yere gönderiliyor mu?", "Hayır. Kod tarayıcında oluşturulur; şifre sayfadan dışarı çıkmaz. Kodu paylaştığın herkesin şifreyi görebileceğini unutma."), ("Baskı için hangi biçim uygun?", "SVG vektördür ve her boyutta keskin kalır. Matbaa ve büyük baskılar için SVG'yi seç.")]),
 dict(title="QR Code Generator: Link, Wi-Fi, vCard (Free, No Expiry)", h1="QR Code Studio",
      desc="Create QR codes for links, text, Wi-Fi, phone, SMS, email and contact cards; pick colours and download PNG or SVG. No redirects, no expiry, free.",
      lede="Create QR codes for links, Wi-Fi, contact cards and more. The code holds the content itself: no redirect service and no expiry date.", main=qr("en"),
      steps=["Choose the QR type and enter the details; the code updates as you type.", "Change the colours or the error-correction level if needed.", "Download SVG for print or PNG for screens and messages, and test it with your phone before use."],
      how="The code is generated entirely in your browser with the open-source qrcode-generator library (MIT). Wi-Fi codes use the standard WIFI format phones recognise, and contact cards use vCard 3.0. A higher error-correction level makes the code more robust but denser.",
      lim="Unlike many QR sites, your link does not pass through a redirect server, so the code never expires, but it cannot be edited later and scans are not counted. Very long text will not fit. Light-on-dark codes may not scan in some reader apps.",
      faq=[("Do the QR codes expire?", "No. The content is written into the code, so it does not depend on any server."), ("Is my Wi-Fi password sent anywhere?", "No. The code is generated in your browser. Remember that anyone you share the code with can read the password."), ("Which format is best for print?", "SVG is a vector format and stays sharp at any size, so use it for print.")]))

# 3 ---------------------------------------------------------------- PDF sıkıştırma
def pc(l):
    t = {"tr": ("PDF dosyası seç", "Çözünürlük", "Kalite", "Gri tonlamaya çevir", "Sıkıştır", "Ekran (96 dpi)", "Dengeli (120 dpi)", "Baskı (150 dpi)"),
         "en": ("Choose a PDF", "Resolution", "Quality", "Convert to greyscale", "Compress", "Screen (96 dpi)", "Balanced (120 dpi)", "Print (150 dpi)")}[l]
    return (f'<div class="box">{fileinp("pc-file", t[0], "application/pdf")}<div class="fields">' + f("pc-dpi", t[1], f'<select id="pc-dpi"><option value="96">{t[5]}</option><option value="120" selected>{t[6]}</option><option value="150">{t[7]}</option></select>')
            + f("pc-q", t[2] + ' <output id="pc-qv">70</output>', '<input id="pc-q" type="range" min="40" max="90" value="70">') + f'<div class="field"><label><input type="checkbox" id="pc-gray"> {t[3]}</label></div></div>'
            + f'<button type="button" class="btn" id="pc-go" disabled>{t[4]}</button><progress id="pc-bar" hidden value="0"></progress><p id="pc-msg" class="note" aria-live="polite"></p><div id="pc-res"></div></div>')
add("pc", "pdf-sikistirma", "en/compress-pdf", "pdf", "📉", PDFLIBS + ["kv-store.js", "pdf-compress.js"],
 dict(title="PDF Sıkıştırma: Dosya Boyutunu Küçült (Yüklemeden) | Kolayı Var", h1="PDF Sıkıştırma",
      desc="Taranmış ve görsel ağırlıklı PDF'lerin boyutunu tarayıcıda küçült. Çözünürlük ve kalite seç, gri tonlama uygula. Dosya yüklenmez, ücretsiz.",
      lede="Taranmış belge ve fotoğraf içeren PDF'leri e-posta ve başvuru sistemlerinin kabul edeceği boyuta indir. Dosya cihazından çıkmaz.", main=pc("tr"),
      steps=["PDF dosyanı seç.", "Çözünürlük ve kaliteyi seç; yalnızca okunacak belgeler için 'Ekran' genellikle yeterlidir.", "Sıkıştır'a bas, kazanılan boyutu gör ve yeni PDF'i indir."],
      how="Her sayfa pdf.js ile seçtiğin çözünürlükte görüntüye dönüştürülür, JPEG olarak sıkıştırılır ve pdf-lib ile yeni bir PDF'e yerleştirilir. Bu yöntem özellikle taranmış belgelerde ve fotoğraf ağırlıklı dosyalarda büyük kazanç sağlar.",
      lim="Sonuç PDF'te sayfalar görüntüye dönüştüğü için metin seçilemez, aranamaz ve bağlantılar çalışmaz. Zaten küçük, yalnızca metin içeren PDF'lerde kazanç olmayabilir; araç bu durumda dosyayı indirmeyi önermez. Parola korumalı PDF'ler açılamaz. Çok sayfalı büyük dosyalar telefonda uzun sürebilir.",
      faq=[("PDF'im bir sunucuya yükleniyor mu?", "Hayır. Sıkıştırma tarayıcında yapılır."), ("Sıkıştırılan PDF'te yazıyı seçebilir miyim?", "Hayır. Sayfalar görüntüye dönüştüğü için metin seçilemez. Metin gerekiyorsa orijinali sakla ya da OCR aracını kullan."), ("Hangi ayar e-devlet ve başvurular için uygun?", "Çoğu başvuru için 120 dpi ve 60–70 kalite okunaklı ve küçük bir dosya verir. Yüklemeden önce sonucu açıp kontrol et.")]),
 dict(title="Compress PDF: Reduce File Size Without Uploading", h1="Compress PDF",
      desc="Reduce the size of scanned and image-heavy PDFs in your browser. Pick resolution and quality, optionally greyscale. No upload, free.",
      lede="Shrink scanned documents and photo-heavy PDFs to a size email and upload forms accept. The file never leaves your device.", main=pc("en"),
      steps=["Choose your PDF.", "Pick a resolution and quality; 'Screen' is usually enough for documents that are only read on screen.", "Press Compress, check the saving and download the new PDF."],
      how="Each page is rendered with pdf.js at the resolution you choose, compressed as JPEG and placed into a new PDF with pdf-lib. This gives large savings for scans and image-heavy files.",
      lim="Because pages become images, text in the result cannot be selected or searched and links stop working. Small text-only PDFs may not shrink; the tool then does not offer the download. Password-protected PDFs cannot be opened. Long files can take a while on phones.",
      faq=[("Is my PDF uploaded?", "No. Compression runs in your browser."), ("Can I still select text?", "No, pages become images. Keep the original, or use the OCR tool if you need the text."), ("Which setting suits online applications?", "120 dpi with quality 60–70 is readable and small for most forms. Open the result to check before uploading.")]))

# 4 ---------------------------------------------------------------- OCR
def ocr(l):
    t = {"tr": ("Fotoğraf ya da PDF seç", "Dil", "Türkçe", "İngilizce", "Türkçe + İngilizce", "Yazıyı oku", "Okunan metin", "Kopyala", ".txt indir"),
         "en": ("Choose a photo or PDF", "Language", "Turkish", "English", "Turkish + English", "Read text", "Recognised text", "Copy", "Download .txt")}[l]
    return (f'<div class="box">{fileinp("ocr-file", t[0], "image/*,application/pdf")}<div class="fields">' + f("ocr-lang", t[1], f'<select id="ocr-lang"><option value="{"tur" if l == "tr" else "eng"}">{t[2] if l == "tr" else t[3]}</option><option value="{"eng" if l == "tr" else "tur"}">{t[3] if l == "tr" else t[2]}</option><option value="tur+eng">{t[4]}</option></select>')
            + f'</div><button type="button" class="btn" id="ocr-go" disabled>{t[5]}</button><progress id="ocr-bar" hidden max="1" value="0"></progress><p id="ocr-msg" class="note" aria-live="polite"></p>'
            + f'<label for="ocr-out" class="cv-sub">{t[6]}</label><textarea id="ocr-out" rows="10" class="kv-mono"></textarea><div class="sp-actions"><button type="button" class="btn ghost" id="ocr-copy">{t[7]}</button><button type="button" class="btn ghost" id="ocr-txt">{t[8]}</button></div></div>')
add("ocr", "resimden-yaziya-ocr", "en/image-to-text-ocr", "pdf", "🔤", ["/lib/pdf.js", "kv-store.js", "ocr.js"],
 dict(title="Resimden Yazıya Çevirme (OCR): Fotoğraf ve PDF | Kolayı Var", h1="Fotoğraf ve PDF'den Yazı Okuma (OCR)",
      desc="Fotoğraf, ekran görüntüsü ve taranmış PDF'teki yazıyı Türkçe ve İngilizce olarak metne çevir. Tanıma tarayıcında yapılır, görsel yüklenmez.",
      lede="Fotoğraftaki, ekran görüntüsündeki ya da taranmış PDF'teki yazıyı düzenlenebilir metne çevir. Tanıma cihazında yapılır.", main=ocr("tr"),
      steps=["Fotoğraf ya da PDF seç (PDF'lerde ilk 20 sayfa okunur).", "Belgenin dilini seç; karışık metinlerde Türkçe + İngilizce'yi kullan.", "Yazıyı oku'ya bas, sonucu kontrol et, kopyala ya da .txt olarak indir."],
      how="Tanıma, açık kaynaklı Tesseract motorunun tarayıcı sürümü tesseract.js (Apache-2.0) ile yapılır. Motor ve dil verileri ilk kullanımda jsDelivr üzerinden bir kez indirilir, sonra tarayıcı önbelleğinden kullanılır. Görselin kendisi hiçbir sunucuya gönderilmez.",
      lim="El yazısı, eğik çekilmiş, bulanık veya düşük ışıklı fotoğraflarda hata oranı artar; sonucu mutlaka kontrol et. Tablolar ve sütunlu sayfalar düz metne dönüşür. İlk kullanım yaklaşık 10–15 MB indirme gerektirir; mobil veride bunu göz önünde bulundur.",
      faq=[("Fotoğrafım bir yere gönderiliyor mu?", "Hayır. Yalnızca tanıma motoru ve dil dosyaları indirilir; görselin cihazında işlenir."), ("El yazısını okur mu?", "Düzgün büyük harflerde kısmen okuyabilir, ancak el yazısı için güvenilir değildir."), ("Daha iyi sonuç için ne yapmalıyım?", "Belgeyi düz tut, gölge olmadan ve yakından çek. Gerekirse önce Belge Tarayıcı ile kırpıp siyah-beyaz yap.")]),
 dict(title="Image to Text (OCR): Photos and PDFs, In Your Browser", h1="Image and PDF to Text (OCR)",
      desc="Turn text in photos, screenshots and scanned PDFs into editable text in English or Turkish. Recognition runs in your browser; images are not uploaded.",
      lede="Convert text in a photo, screenshot or scanned PDF into editable text. Recognition happens on your device.", main=ocr("en"),
      steps=["Choose a photo or PDF (the first 20 pages of a PDF are read).", "Pick the document language; use both for mixed text.", "Press Read text, check the result, then copy it or download a .txt file."],
      how="Recognition uses tesseract.js (Apache-2.0), the browser version of the open-source Tesseract engine. The engine and language data are downloaded once from jsDelivr on first use and then served from your browser cache. The image itself is never sent to a server.",
      lim="Handwriting, skewed, blurry or dark photos increase errors, so always check the result. Tables and multi-column pages become plain text. The first run needs a 10–15 MB download, which matters on mobile data.",
      faq=[("Is my image uploaded?", "No. Only the engine and language files are downloaded; your image is processed on your device."), ("Can it read handwriting?", "Neat block capitals partly, but it is not reliable for handwriting."), ("How do I get better results?", "Keep the page flat, avoid shadows and shoot close. If needed, crop and convert it to black and white with the Document Scanner first.")]))

# 5 ---------------------------------------------------------------- Arka plan
def bg(l):
    t = {"tr": ("Fotoğraf seç", "Silinecek alan", "Yalnızca kenarlara bağlı arka plan", "Bu renkteki tüm pikseller", "Tolerans", "Yumuşak kenar", "Arka plan rengi", "Köşe rengine dön", "PNG indir", "Önizlemede arka plana tıklayarak silinecek rengi değiştirebilirsin."),
         "en": ("Choose a photo", "What to remove", "Background connected to the edges", "Every pixel of this colour", "Tolerance", "Soft edge", "Background colour", "Back to corner colour", "Download PNG", "Click the background in the preview to pick the colour to remove.")}[l]
    return (f'<div class="box">{fileinp("bg-file", t[0], "image/*")}<form id="bg-opts" class="fields" onsubmit="return false">' + f("bg-mode", t[1], f'<select id="bg-mode"><option value="edge">{t[2]}</option><option value="all">{t[3]}</option></select>')
            + f("bg-tol", t[4], '<input id="bg-tol" type="range" min="5" max="160" value="45">') + f("bg-soft", t[5], '<input id="bg-soft" type="range" min="0" max="80" value="25">')
            + f'<div class="field"><span class="lbl">{t[6]}</span><span id="bg-key" class="cc-sw big"></span></div></form><p class="note">{t[9]}</p>'
            + f'<div class="bg-stage"><canvas id="bg-canvas" width="10" height="10" aria-label="{t[0]}"></canvas></div><div class="sp-actions"><button type="button" class="btn" id="bg-dl" disabled>{t[8]}</button><button type="button" class="btn ghost" id="bg-reset">{t[7]}</button></div></div>')
add("bg", "arka-plan-temizleme", "en/background-remover", "pdf", "✂️", ["kv-store.js", "bg-remover.js"],
 dict(title="Arka Plan Temizleme: Düz Renk Arka Planı Sil (PNG) | Kolayı Var", h1="Fotoğraf Arka Plan Temizleyici",
      desc="Beyaz ya da düz renkli arka planı tek tıkla şeffaf yap: ürün fotoğrafı, imza, logo ve vesikalık için. Yapay zekâ iddiası yok, tarayıcıda çalışır.",
      lede="Ürün fotoğrafı, imza, logo ve vesikalık gibi düz renkli arka planlı görselleri şeffaf PNG'ye çevir. Fotoğraf cihazından çıkmaz.", main=bg("tr"),
      steps=["Fotoğrafını seç; araç köşelerdeki rengi arka plan kabul eder.", "Gerekirse önizlemede arka plana tıklayarak doğru rengi seç ve toleransı ayarla.", "Sonucu kontrol et ve şeffaf PNG olarak indir."],
      how="Araç seçilen arka plan rengine yakın pikselleri şeffaf yapar. Varsayılan modda yalnızca görselin kenarlarına bağlı alanlar silinir; böylece nesnenin içindeki benzer renkler korunur. Yumuşak kenar ayarı geçişi doğal gösterir.",
      lim="Bu araç bir yapay zekâ modeli kullanmaz. Düz ve nesneden belirgin şekilde farklı renkte arka planlarda iyi sonuç verir; karmaşık arka planlı portre fotoğraflarında beklenen sonucu vermez. Görsel en fazla 1600 piksele küçültülerek işlenir.",
      faq=[("Karmaşık arka planlı fotoğraflarda çalışır mı?", "Hayır. Bu araç düz renkli arka planlar için tasarlandı. Desenli ya da manzaralı arka planları ayıramaz."), ("İmzamı şeffaf yapabilir miyim?", "Evet. Beyaz kâğıda atılmış imzanın fotoğrafında beyaz alan silinir; belgelerde kullanabileceğin şeffaf PNG elde edersin."), ("Fotoğraf yükleniyor mu?", "Hayır, işlem tarayıcında yapılır.")]),
 dict(title="Background Remover for Solid Colours (Transparent PNG)", h1="Photo Background Remover",
      desc="Make a white or solid-colour background transparent in one click: product photos, signatures, logos. No AI claims, runs in your browser.",
      lede="Turn product photos, signatures, logos and ID photos with a plain background into transparent PNGs. The photo never leaves your device.", main=bg("en"),
      steps=["Choose your photo; the corner colour is treated as background.", "If needed, click the background in the preview to pick the right colour and adjust tolerance.", "Check the result and download a transparent PNG."],
      how="Pixels close to the chosen background colour become transparent. By default only areas connected to the image edges are removed, so similar colours inside the object are kept. The soft-edge setting makes the transition look natural.",
      lim="This tool does not use an AI model. It works well when the background is plain and clearly different from the subject; it will not separate a person from a busy scene. Images are processed at up to 1600 pixels.",
      faq=[("Does it work on busy backgrounds?", "No. It is designed for plain, solid-colour backgrounds and cannot separate patterns or scenery."), ("Can I make my signature transparent?", "Yes. Photograph your signature on white paper; the white is removed and you get a transparent PNG."), ("Is my photo uploaded?", "No, everything runs in your browser.")]))

# 6 ---------------------------------------------------------------- Fotoğraf düzenleme
def pe(l):
    t = {"tr": ("Fotoğraf seç", "Parlaklık", "Kontrast", "Doygunluk", "Bulanıklık", "Sepya", "Döndür", "Yansıt", "Sıfırla", "Filigran metni", "Konum", "Döşe (çapraz)", "Sol üst", "Sağ üst", "Orta", "Sol alt", "Sağ alt", "Boyut", "Opaklık", "Renk", "En uzun kenar (px)", "Biçim", "İndir", "Örn. © Adın"),
         "en": ("Choose a photo", "Brightness", "Contrast", "Saturation", "Blur", "Sepia", "Rotate", "Flip", "Reset", "Watermark text", "Position", "Tile (diagonal)", "Top left", "Top right", "Centre", "Bottom left", "Bottom right", "Size", "Opacity", "Colour", "Longest side (px)", "Format", "Download", "e.g. © Your name")}[l]
    rng = lambda i, lab, mn, mx, v: f(f"pe-{i}", lab, f'<input id="pe-{i}" type="range" min="{mn}" max="{mx}" value="{v}">')
    return (f'<div class="box">{fileinp("pe-file", t[0], "image/*")}<div id="pe-tools" hidden><div class="kv-split"><div><div class="fields">' + rng("br", t[1], 30, 200, 100) + rng("ct", t[2], 30, 200, 100) + rng("sat", t[3], 0, 250, 100) + rng("blur", t[4], 0, 10, 0) + rng("sep", t[5], 0, 100, 0)
            + f'</div><div class="sp-actions"><button type="button" class="btn ghost sm" id="pe-rot">↻ {t[6]}</button><button type="button" class="btn ghost sm" id="pe-flip">⇋ {t[7]}</button><button type="button" class="btn ghost sm" id="pe-reset">{t[8]}</button></div>'
            + '<div class="fields">' + f("pe-wm", t[9], f'<input id="pe-wm" maxlength="60" placeholder="{t[23]}">') + f("pe-wpos", t[10], f'<select id="pe-wpos"><option value="br">{t[16]}</option><option value="tile">{t[11]}</option><option value="tl">{t[12]}</option><option value="tr">{t[13]}</option><option value="c">{t[14]}</option><option value="bl">{t[15]}</option></select>')
            + rng("wsize", t[17], 2, 15, 5) + rng("wop", t[18], 10, 100, 60) + f("pe-wcol", t[19], '<input id="pe-wcol" type="color" value="#FFFFFF">') + f("pe-max", t[20], '<input id="pe-max" inputmode="numeric" value="2400">')
            + f("pe-fmt", t[21], '<select id="pe-fmt"><option value="image/jpeg">JPEG</option><option value="image/webp">WebP</option><option value="image/png">PNG</option></select>')
            + f'</div><button type="button" class="btn" id="pe-dl">{t[22]}</button></div><div class="kv-preview"><canvas id="pe-canvas" width="10" height="10"></canvas><p id="pe-size" class="note"></p></div></div></div></div>')
add("pe", "fotograf-duzenleme", "en/photo-editor", "pdf", "🖼️", ["kv-store.js", "photo-editor.js"],
 dict(title="Online Fotoğraf Düzenleme ve Filigran Ekleme | Kolayı Var", h1="Fotoğraf Düzenleme ve Filigran",
      desc="Fotoğrafın parlaklık, kontrast ve doygunluğunu ayarla, döndür, boyutlandır ve metin filigranı ekle. Tarayıcıda çalışır, fotoğraf yüklenmez.",
      lede="Parlaklık, kontrast ve renk ayarı yap, döndür ve fotoğrafına metin filigranı ekle. Paylaşmadan önce fotoğrafını koru.", main=pe("tr"),
      steps=["Fotoğrafını seç.", "Kaydırıcılarla görüntüyü ayarla, gerekirse döndür ya da yansıt.", "Filigran metnini, konumunu ve opaklığını seç; istediğin biçimde indir."],
      how="Ayarlar tarayıcının görüntü filtreleriyle önizlemede anında uygulanır, indirirken aynı ayarlarla tam çözünürlükte (en uzun kenar sınırına kadar) yeniden çizilir. 'Döşe' seçeneği filigranı fotoğrafın tamamına çapraz olarak tekrarlar; bu, kırpılarak kaldırılmasını zorlaştırır.",
      lim="Fotoğraf cihazından çıkmaz ve indirilen dosya EXIF/konum bilgisi taşımaz. Filigran caydırıcıdır ama kesin koruma değildir. Katman, kırpma çerçevesi ve rötuş gibi gelişmiş düzenleme özellikleri yoktur.",
      faq=[("Filigran neden önemli?", "Satış ilanı, kimlik fotokopisi ya da portfolyo görsellerinde izinsiz kullanımı zorlaştırır. Kimlik belgelerine 'Yalnızca X başvurusu içindir' yazmak iyi bir alışkanlıktır."), ("Kalite düşer mi?", "JPEG ve WebP kayıplı biçimlerdir; araç %90 kaliteyle kaydeder. Kayıpsız sonuç için PNG seç."), ("Fotoğrafım yükleniyor mu?", "Hayır, tüm işlem tarayıcında yapılır.")]),
 dict(title="Online Photo Editor and Watermark Tool", h1="Photo Editor and Watermark",
      desc="Adjust brightness, contrast and saturation, rotate, resize and add a text watermark to your photo. Runs in your browser; nothing is uploaded.",
      lede="Adjust brightness, contrast and colour, rotate and add a text watermark. Protect your photos before sharing them.", main=pe("en"),
      steps=["Choose your photo.", "Adjust the image with the sliders, and rotate or flip it if needed.", "Set the watermark text, position and opacity, then download in the format you want."],
      how="Adjustments are applied live with the browser's image filters, and the download is redrawn at full resolution (up to the longest-side limit) with the same settings. The Tile option repeats the watermark diagonally across the whole photo, which makes it harder to crop out.",
      lim="The photo never leaves your device and the download carries no EXIF or location data. A watermark deters misuse but is not absolute protection. There are no layers, crop frames or retouching tools.",
      faq=[("Why add a watermark?", "It makes unauthorised reuse of listings, ID copies or portfolio images harder. Writing 'For X application only' on ID copies is a good habit."), ("Will quality drop?", "JPEG and WebP are lossy; the tool saves at 90% quality. Choose PNG for a lossless result."), ("Is my photo uploaded?", "No, everything happens in your browser.")]))

# 7 ---------------------------------------------------------------- Barkod
def bc(l):
    t = {"tr": ("Barkod türü", "Değer", "Oluştur", "Barkod oku", "Barkod ya da QR fotoğrafı seç"), "en": ("Barcode type", "Value", "Create", "Read a barcode", "Choose a photo of a barcode or QR code")}[l]
    return (f'<div class="box"><h2 class="sp-sub">{t[2]}</h2><form id="bc-form" class="fields">' + f("bc-type", t[0], '<select id="bc-type"><option value="c128">Code 128</option><option value="ean">EAN-13</option></select>')
            + f("bc-val", t[1], '<input id="bc-val" value="KOLAYIVAR-2027" maxlength="48">') + f'</form><p id="bc-msg" class="warn" aria-live="polite"></p><div id="bc-out" class="bc-out"></div>'
            + '<div class="sp-actions"><button type="button" class="btn" id="bc-png">PNG</button><button type="button" class="btn ghost" id="bc-svg">SVG</button></div>'
            + f'<h2 class="sp-sub">{t[3]}</h2><p id="bc-support" class="note"></p><label class="kv-drop" for="bc-read"><span class="kv-drop-ic" aria-hidden="true">📷</span><b>{t[4]}</b><input type="file" id="bc-read" accept="image/*" capture="environment" class="sr-only"></label><ul id="bc-result" class="kv-list" aria-live="polite"></ul></div>')
add("bc", "barkod-olusturucu", "en/barcode-generator", "tech", "▦", ["kv-store.js", "barcode.js"],
 dict(title="Barkod Oluşturucu ve Okuyucu (EAN-13) | Kolayı Var", h1="Barkod Oluşturucu ve Okuyucu",
      desc="Code 128 ve EAN-13 barkod oluştur, kontrol basamağını otomatik hesapla, PNG ya da SVG indir. Destekleyen tarayıcılarda fotoğraftan barkod ve QR oku.",
      lede="Ürün, stok ve etiketler için Code 128 ve EAN-13 barkod oluştur; destekleyen tarayıcılarda fotoğraftan barkod oku.", main=bc("tr"),
      steps=["Barkod türünü seç ve değeri yaz; EAN-13 için 12 rakam yeterlidir, kontrol basamağı hesaplanır.", "Baskı için SVG, ekran için PNG indir.", "Okumak için barkodun net bir fotoğrafını seç."],
      how="Code 128 ve EAN-13 kodlaması bu sayfadaki kendi kodumuzla, standarttaki desen tablolarına göre yapılır. Okuma, tarayıcının yerleşik BarcodeDetector özelliğini kullanır ve görüntü cihazda işlenir.",
      lim="Satışta kullanılacak EAN-13 numaraları GS1 Türkiye'den alınmalıdır; bu araç numara tahsis etmez, yalnızca verdiğin numaranın barkodunu çizer. Barkod okuma her tarayıcıda yoktur (Firefox ve iPhone Safari'de çoğunlukla bulunmaz); bu durumda sayfa bunu açıkça belirtir.",
      faq=[("Ürünüm için EAN-13 numarasını buradan alabilir miyim?", "Hayır. Perakende satış için numaralar GS1 Türkiye üyeliğiyle verilir. İç stok takibi için Code 128 kullanabilirsin."), ("Code 128'de Türkçe karakter kullanabilir miyim?", "Hayır. Code 128 standart ASCII karakterleri kodlar; ç, ğ, ı, ö, ş, ü desteklenmez."), ("Okuyucu neden çalışmıyor?", "Tarayıcın BarcodeDetector'ı desteklemiyor olabilir. Android'de Chrome ile dene.")]),
 dict(title="Barcode Generator (Code 128, EAN-13) and Barcode Reader", h1="Barcode Generator and Reader",
      desc="Create Code 128 and EAN-13 barcodes with automatic check digits and download PNG or SVG. Read barcodes and QR codes from photos in supported browsers.",
      lede="Create Code 128 and EAN-13 barcodes for products, stock and labels, and read barcodes from photos in supported browsers.", main=bc("en"),
      steps=["Choose the barcode type and enter the value; for EAN-13, 12 digits are enough and the check digit is calculated.", "Download SVG for print or PNG for screens.", "To read a code, choose a sharp photo of it."],
      how="Code 128 and EAN-13 are encoded by this page's own code using the pattern tables from the standards. Reading uses the browser's built-in BarcodeDetector, and the image is processed on your device.",
      lim="EAN-13 numbers for retail must come from GS1; this tool does not assign numbers, it only draws the one you enter. Barcode reading is not available in every browser (often missing in Firefox and iPhone Safari); the page tells you when it is not.",
      faq=[("Can I get an EAN-13 number here?", "No. Retail numbers are issued through GS1 membership. For internal stock, use Code 128."), ("Can Code 128 hold accented letters?", "No. Code 128 encodes standard ASCII characters only."), ("Why is the reader not working?", "Your browser may not support BarcodeDetector. Try Chrome on Android.")]))

# 8 ---------------------------------------------------------------- Hız testi
def st(l):
    t = {"tr": ("Testi başlat", "Gecikme (ping)", "Dalgalanma (jitter)", "İndirme hızı"), "en": ("Start test", "Latency (ping)", "Jitter", "Download speed")}[l]
    return (f'<div class="box"><div class="st-grid"><div><span>{t[3]}</span><b id="st-down">–</b></div><div><span>{t[1]}</span><b id="st-ping">–</b></div><div><span>{t[2]}</span><b id="st-jit">–</b></div></div>'
            f'<button type="button" class="btn" id="st-go">{t[0]}</button><p id="st-msg" class="note" aria-live="polite"></p><p id="st-info" class="note"></p></div>')
add("st", "internet-hiz-testi", "en/internet-speed-test", "tech", "📶", ["kv-store.js", "net-tools.js"],
 dict(title="İnternet Hız Testi: İndirme Hızı ve Ping Ölçümü | Kolayı Var", h1="İnternet Hız ve Bağlantı Testi",
      desc="İndirme hızını, gecikmeyi (ping) ve dalgalanmayı tarayıcında ölç. Ne ölçtüğünü açıkça anlatan, reklamsız ve kayıtsız basit bir bağlantı testi.",
      lede="İndirme hızını, gecikmeyi ve dalgalanmayı ölç. Test yaklaşık 10 saniye sürer ve ne ölçtüğünü açıkça gösterir.", main=st("tr"),
      steps=["Diğer indirmeleri ve video akışlarını durdur.", "Testi başlat'a bas ve yaklaşık 10 saniye bekle.", "Sonucu farklı saatlerde ve Wi-Fi ile kablolu bağlantıda tekrarlayarak karşılaştır."],
      how="Gecikme, sitenin sunucusuna yapılan altı küçük isteğin ortanca süresidir; dalgalanma bu süreler arasındaki ortalama farktır. İndirme hızı, sitenin kendi dosyalarının yaklaşık 8 saniye boyunca önbelleksiz indirilmesiyle ölçülür. Dosyalar GitHub Pages'in dağıtım ağından gelir.",
      lim="Bu test yükleme (upload) hızını ölçmez, çünkü sitenin veri kabul eden bir sunucusu yoktur. Sonuç, GitHub'ın dağıtım ağına olan bağlantını gösterir; çok yüksek hızlı (500 Mbps üzeri) hatlarda gerçek hızın altında kalabilir. İnternet sağlayıcın ile resmî bir uyuşmazlıkta BTK'nın onaylı ölçüm araçlarını kullan.",
      faq=[("Yükleme hızımı neden göstermiyor?", "Yükleme ölçümü için verini kabul eden bir sunucu gerekir. Kolayı Var sunucusuz çalıştığı için yalnızca indirme ölçülür."), ("Sonuç neden diğer testlerden farklı?", "Her test farklı bir sunucuya bağlanır. Bu test GitHub'ın dağıtım ağını ölçer; hız sunucunun konumuna ve yoğunluğuna göre değişir."), ("İyi bir ping kaç olmalı?", "Web gezintisi için 100 ms altı yeterlidir; çevrim içi oyun ve görüntülü görüşme için 50 ms altı tercih edilir.")]),
 dict(title="Internet Speed Test: Download Speed and Ping", h1="Internet Speed and Connection Test",
      desc="Measure download speed, latency (ping) and jitter in your browser. A simple, ad-free connection test that tells you exactly what it measures.",
      lede="Measure download speed, latency and jitter. The test takes about 10 seconds and shows clearly what it measures.", main=st("en"),
      steps=["Pause other downloads and video streams.", "Press Start test and wait about 10 seconds.", "Repeat at different times, and on Wi-Fi versus cable, to compare."],
      how="Latency is the median of six small requests to the site's server; jitter is the average difference between them. Download speed is measured by fetching the site's own files without cache for about 8 seconds. The files come from GitHub Pages' delivery network.",
      lim="This test does not measure upload speed, because the site has no server that accepts data. The result reflects your connection to GitHub's network and can read below your real speed on very fast lines (above 500 Mbps).",
      faq=[("Why is there no upload speed?", "Measuring upload needs a server that accepts your data. Kolayı Var runs without a server, so only download is measured."), ("Why does it differ from other tests?", "Each test connects to a different server. Speed depends on the server's location and load."), ("What is a good ping?", "Under 100 ms is fine for browsing; under 50 ms is better for gaming and video calls.")]))

# 9 ---------------------------------------------------------------- IP
def ip(l):
    t = {"tr": ("Genel IP adresimi göster", "Bu cihaz ve tarayıcı", "IP adresi ve sağlayıcı"), "en": ("Show my public IP", "This device and browser", "IP address and provider")}[l]
    return (f'<div class="box"><h2 class="sp-sub">{t[2]}</h2><button type="button" class="btn" id="ip-go">{t[0]}</button><p id="ip-msg" class="note" aria-live="polite"></p><table class="kv-table ip-t"><tbody id="ip-public"></tbody></table>'
            f'<h2 class="sp-sub">{t[1]}</h2><table class="kv-table ip-t"><tbody id="ip-local"></tbody></table></div>')
add("ip", "ip-adresim", "en/what-is-my-ip", "tech", "🌐", ["kv-store.js", "net-tools.js"],
 dict(title="IP Adresim Nedir? IP, Sağlayıcı ve Bağlantı Bilgisi | Kolayı Var", h1="IP ve Ağ Bilgisi Sorgulama",
      desc="Genel IP adresini, yaklaşık konumunu ve internet sağlayıcını gör; tarayıcı dili, saat dilimi ve bağlantı türü gibi bilgileri kontrol et.",
      lede="Genel IP adresini, internet sağlayıcını ve tarayıcının paylaştığı bağlantı bilgilerini tek sayfada gör.", main=ip("tr"),
      steps=["Sayfa açılınca cihaz ve tarayıcı bilgileri hemen gösterilir.", "Genel IP adresimi göster'e bas.", "VPN kullanıyorsan IP ve konumun VPN sunucusunu gösterip göstermediğini kontrol et."],
      how="Cihaz bilgileri tarayıcının kendi verilerinden okunur. Genel IP adresini görmek için dışarıdan bakan bir sunucu gerekir: bu sayfa yalnızca sen düğmeye bastığında ücretsiz ipify servisine, konum ve sağlayıcı için ipapi.co'ya istek gönderir. Kolayı Var bu bilgileri saklamaz.",
      lim="IP'den bulunan konum yaklaşıktır; çoğu zaman yalnızca şehir ya da bölge düzeyindedir ve mobil hatlarda başka bir şehir görünebilir. Reklam engelleyiciler bu servisleri engelleyebilir; o durumda sayfa bunu belirtir. ipapi.co'nun günlük ücretsiz kullanım sınırı vardır.",
      faq=[("IP adresim kaydediliyor mu?", "Kolayı Var kaydetmez. İstek ipify ve ipapi.co'ya gider; bu servislerin kendi gizlilik politikaları geçerlidir."), ("Konum neden yanlış görünüyor?", "IP adresleri sağlayıcıların ağ merkezlerine kayıtlıdır; bu yüzden konum çoğu zaman evinin değil, sağlayıcının bölgesini gösterir."), ("VPN'imin çalıştığını nasıl anlarım?", "VPN açıkken burada görünen IP ve sağlayıcı, VPN şirketine ait olmalıdır.")]),
 dict(title="What Is My IP? IP Address, Provider and Connection Info", h1="IP and Network Information",
      desc="See your public IP address, approximate location and internet provider, plus browser language, time zone and connection type.",
      lede="See your public IP address, internet provider and the connection details your browser shares, all on one page.", main=ip("en"),
      steps=["Device and browser details appear as soon as the page opens.", "Press Show my public IP.", "If you use a VPN, check that the IP and location belong to the VPN server."],
      how="Device details are read from your browser. Seeing your public IP needs an outside server, so this page contacts the free ipify service, and ipapi.co for location and provider, only when you press the button. Kolayı Var does not store this information.",
      lim="Location from an IP address is approximate, often only city or region level, and mobile lines may show another city. Ad blockers can block these services; the page tells you when that happens. ipapi.co has a daily free usage limit.",
      faq=[("Is my IP stored?", "Kolayı Var does not store it. The request goes to ipify and ipapi.co, whose own privacy policies apply."), ("Why is the location wrong?", "IP addresses are registered to providers' network hubs, so the location often shows the provider's region rather than your home."), ("How do I check my VPN works?", "With the VPN on, the IP and provider shown here should belong to the VPN company.")]))

# 10 --------------------------------------------------------------- Kamera/mikrofon
def cm(l):
    t = {"tr": ("Kamerayı test et", "Mikrofonu test et", "İkisini birden", "Durdur", "Kamera", "Mikrofon", "Fotoğraf çek", "5 sn kaydet", "Ses seviyesi"),
         "en": ("Test camera", "Test microphone", "Both", "Stop", "Camera", "Microphone", "Take photo", "Record 5 s", "Sound level")}[l]
    return (f'<div class="box"><div class="sp-actions"><button type="button" class="btn" id="cm-cam">{t[0]}</button><button type="button" class="btn" id="cm-mic">{t[1]}</button><button type="button" class="btn ghost" id="cm-both">{t[2]}</button><button type="button" class="btn ghost" id="cm-stop" disabled>{t[3]}</button></div>'
            f'<p id="cm-msg" class="warn" aria-live="polite"></p><div class="kv-split"><div><video id="cm-video" class="cm-video" autoplay playsinline muted></video><p id="cm-vinfo" class="note"></p><div class="fields">' + f("cm-vsel", t[4], '<select id="cm-vsel"></select>') + f'</div><button type="button" class="btn ghost sm" id="cm-snap">{t[6]}</button></div>'
            f'<div><label for="cm-meter" class="cv-sub">{t[8]}</label><meter id="cm-meter" min="0" max="1" low=".05" high=".8" optimum=".4" value="0"></meter><p id="cm-ainfo" class="note" aria-live="polite"></p><div class="fields">' + f("cm-asel", t[5], '<select id="cm-asel"></select>') + f'</div><button type="button" class="btn ghost sm" id="cm-rec">{t[7]}</button><audio id="cm-play" controls hidden></audio></div></div></div>')
add("cm", "kamera-mikrofon-testi", "en/camera-mic-test", "tech", "🎙️", ["kv-store.js", "media-tools.js"],
 dict(title="Kamera ve Mikrofon Testi: Webcam Kontrolü | Kolayı Var", h1="Kamera ve Mikrofon Testi",
      desc="Toplantıdan önce kameranın görüntüsünü, çözünürlüğünü ve mikrofonunun sesi alıp almadığını kontrol et. Kayıt yapılmaz, hiçbir şey yüklenmez.",
      lede="Görüntülü görüşmeden ya da sınavdan önce kameranı ve mikrofonunu saniyeler içinde kontrol et. Görüntü ve ses cihazından çıkmaz.", main=cm("tr"),
      steps=["Test etmek istediğin cihazın düğmesine bas ve tarayıcının izin sorusuna izin ver.", "Birden fazla kameran ya da mikrofonun varsa listeden seç.", "Mikrofonu 5 saniye kaydedip dinleyerek ses kalitesini kontrol et; bitince Durdur'a bas."],
      how="Sayfa tarayıcının getUserMedia özelliğiyle kameraya ve mikrofona erişir. Ses seviyesi, mikrofondan gelen sinyalin anlık gücünden hesaplanır. Kısa kayıt yalnızca tarayıcının belleğinde tutulur ve sayfayı kapatınca silinir.",
      lim="Görüntü ve ses hiçbir sunucuya gönderilmez. İzni reddettiysen adres çubuğundaki kamera simgesinden yeniden açabilirsin. Başka bir uygulama (Zoom, Teams) kamerayı kullanıyorsa test başlamayabilir; sayfa bu durumda seni uyarır.",
      faq=[("Görüntüm kaydediliyor mu?", "Hayır. Görüntü yalnızca ekranında gösterilir. Fotoğraf çek ve 5 sn kaydet düğmeleri de dosyayı yalnızca senin cihazında oluşturur."), ("Kamera neden siyah görünüyor?", "Kamera kapağını, başka bir uygulamanın kamerayı kullanıp kullanmadığını ve tarayıcı iznini kontrol et."), ("Mikrofon ses almıyor, ne yapmalıyım?", "Listeden doğru mikrofonu seç, işletim sisteminin ses ayarlarında giriş seviyesini kontrol et ve kulaklık mikrofonunun takılı olduğundan emin ol.")]),
 dict(title="Camera and Microphone Test (Webcam and Mic Check)", h1="Camera and Microphone Test",
      desc="Check your webcam picture and resolution, and whether your microphone picks up sound, before a meeting. Nothing is recorded or uploaded.",
      lede="Check your camera and microphone in seconds before a video call or online exam. Video and audio never leave your device.", main=cm("en"),
      steps=["Press the button for the device you want to test and allow the browser permission.", "If you have more than one camera or microphone, choose it from the list.", "Record 5 seconds and play it back to check sound quality; press Stop when done."],
      how="The page uses the browser's getUserMedia feature to access the camera and microphone. The sound level is calculated from the live signal strength. The short recording stays in browser memory and is gone when you close the page.",
      lim="Video and audio are never sent to a server. If you blocked the permission, re-enable it from the camera icon in the address bar. If another app such as Zoom or Teams is using the camera, the test may not start; the page tells you.",
      faq=[("Is my video recorded?", "No. It is only shown on your screen. Take photo and Record create files only on your device."), ("Why is the camera black?", "Check the privacy shutter, whether another app is using the camera, and the browser permission."), ("The microphone shows no sound. What now?", "Choose the right microphone, check the input level in your system's sound settings and make sure a headset mic is plugged in.")]))

# 11 --------------------------------------------------------------- Teklif
def q2(l):
    t = {"tr": ("Teklifi veren (firma, adres, iletişim)", "Teklif verilen", "Teklif no", "Tarih", "Geçerlilik (gün)", "Para birimi", "KDV %", "Kalemler", "Kalem ekle", "Notlar / ödeme koşulları", "Yazdır / PDF"),
         "en": ("From (company, address, contact)", "To", "Quote no.", "Date", "Valid for (days)", "Currency", "VAT %", "Items", "Add item", "Notes / payment terms", "Print / PDF")}[l]
    return (f'<div class="kv-split"><div class="box"><form id="qt2-form"><div class="fields">' + f'<div class="field wide"><label for="qt2-from">{t[0]}</label><textarea id="qt2-from" rows="3"></textarea></div><div class="field wide"><label for="qt2-to">{t[1]}</label><textarea id="qt2-to" rows="2"></textarea></div>'
            + f("qt2-no", t[2], '<input id="qt2-no">') + f("qt2-date", t[3], '<input id="qt2-date" type="date">') + f("qt2-valid", t[4], '<input id="qt2-valid" inputmode="numeric">') + f("qt2-cur", t[5], '<select id="qt2-cur"><option>₺</option><option>$</option><option>€</option><option>£</option></select>') + f("qt2-vat", t[6], '<input id="qt2-vat" inputmode="decimal">')
            + f'</div><h2 class="sp-sub">{t[7]}</h2><div id="qt2-items"></div><button type="button" class="btn ghost sm" id="qt2-add">{t[8]}</button><div class="field wide"><label for="qt2-note">{t[9]}</label><textarea id="qt2-note" rows="3"></textarea></div>'
            + f'<button type="button" class="btn" id="qt2-print">{t[10]}</button></form></div><div class="qt2-wrap"><div id="qt2-doc" class="qt2-doc"></div></div></div>')
add("q2", "teklif-olusturucu", "en/quote-maker", "fin", "🧾", ["kv-store.js", "/apps/shop-tools.js?v=3"],
 dict(title="Fiyat Teklifi Hazırlama: Ücretsiz Teklif Formu (PDF) | Kolayı Var", h1="Teklif ve Fiyat Belgesi Oluşturucu",
      desc="Kalemleri, KDV'yi ve geçerlilik süresini gir; düzenli bir fiyat teklifini anında hazırla ve PDF olarak kaydet. Esnaf ve serbest çalışanlar için ücretsiz.",
      lede="Esnaf, serbest çalışan ve küçük işletmeler için düzenli bir fiyat teklifi hazırla; ara toplam, KDV ve genel toplam otomatik hesaplansın.", main=q2("tr"),
      steps=["Firma bilgilerini ve teklif verilen kişiyi yaz.", "Kalemleri miktar ve birim fiyatlarıyla ekle; KDV oranını kontrol et.", "Önizlemeyi kontrol et ve Yazdır / PDF ile kaydet."],
      how="Her kalemin tutarı miktar ile birim fiyatın çarpımıdır. Ara toplam üzerinden seçtiğin oranda KDV eklenir; geçerlilik tarihi teklif tarihine gün sayısı eklenerek bulunur. Bilgiler bu cihazda saklanır, böylece firma bilgilerini her seferinde yeniden yazmazsın.",
      lim="Bu belge bir fiyat teklifidir; fatura ya da e-fatura yerine geçmez ve resmî bir belge numarası üretmez. Tevkifat, ÖTV ve farklı KDV oranlı kalemler gibi özel durumlar için mali müşavirine danış.",
      faq=[("Teklif ile fatura arasındaki fark nedir?", "Teklif satıştan önce fiyatı bildirir ve bağlayıcılığı taraflar arasındaki anlaşmaya bağlıdır. Fatura ise satış gerçekleştikten sonra düzenlenen vergi belgesidir."), ("Logomu ekleyebilir miyim?", "Bu sürümde logo eklenmez; firma adını ve iletişim bilgilerini üst kısma yazabilirsin."), ("Bilgilerim nerede saklanıyor?", "Yalnızca bu tarayıcıda. Sunucuya gönderilmez.")]),
 dict(title="Free Quote Maker: Create a Price Quotation (PDF)", h1="Quote and Price Document Maker",
      desc="Enter items, VAT and validity period to create a tidy price quotation instantly and save it as PDF. Free for freelancers and small businesses.",
      lede="Create a tidy price quotation for freelance work or a small business; subtotal, VAT and total are calculated for you.", main=q2("en"),
      steps=["Enter your business details and the customer.", "Add items with quantities and unit prices, and check the VAT rate.", "Review the preview and save with Print / PDF."],
      how="Each line total is quantity times unit price. VAT is added to the subtotal at the rate you choose, and the expiry date is the quote date plus the number of days. Details are saved on this device so you do not retype your business info.",
      lim="This is a quotation, not an invoice, and it does not create an official document number. For special tax cases, ask your accountant.",
      faq=[("What is the difference between a quote and an invoice?", "A quote states the price before the sale; an invoice is the tax document issued after the sale."), ("Can I add a logo?", "Not in this version; put your business name and contact details at the top."), ("Where is my data stored?", "Only in this browser. It is not sent to a server.")]))

# 12 --------------------------------------------------------------- Birim fiyat
def up(l):
    t = {"tr": ("Ürünleri gir: fiyat, paket miktarı ve birim. Çoklu paketlerde son kutuya paket sayısını yaz.", "Ürün ekle"), "en": ("Enter products: price, pack amount and unit. For multipacks, put the number of packs in the last box.", "Add product")}[l]
    return f'<div class="box"><p class="note">{t[0]}</p><div id="up-rows" class="up-rows"></div><button type="button" class="btn ghost sm" id="up-add">{t[1]}</button><div id="up-out" aria-live="polite"></div></div>'
add("up", "birim-fiyat-karsilastirma", "en/unit-price-comparison", "fin", "⚖️", ["kv-store.js", "/apps/shop-tools.js?v=3"],
 dict(title="Birim Fiyat Hesaplama: Hangi Paket Daha Ucuz? | Kolayı Var", h1="Market Birim Fiyat Karşılaştırıcı",
      desc="Farklı gramaj ve litredeki ürünlerin kilogram, litre ya da adet fiyatını hesapla; hangi paketin gerçekten daha ucuz olduğunu yüzde farkıyla gör.",
      lede="Büyük paket her zaman daha ucuz değildir. Ürünlerin kilo, litre ya da adet başı fiyatını karşılaştır, en ekonomik olanı gör.", main=up("tr"),
      steps=["Her ürün için fiyatı, paket miktarını ve birimini gir.", "Çoklu paketlerde (ör. 4×1 L) paket sayısını son kutuya yaz.", "Sıralamada en ekonomik ürünü ve diğerlerinin yüzde kaç pahalı olduğunu gör."],
      how="Tüm miktarlar ortak birime (gram, mililitre ya da adet) çevrilir; fiyat toplam miktara bölünerek birim fiyat bulunur ve kilogram, litre ya da adet başına gösterilir. Ağırlık ile hacim birbirine çevrilmez, çünkü bu ürünün yoğunluğuna bağlıdır.",
      lim="Hesap senin girdiğin fiyatlara dayanır; raf etiketindeki birim fiyatla karşılaştırarak kontrol edebilirsin. Ürün kalitesi, son kullanma tarihi ve israf payı hesaba katılmaz: büyük paket bitmeden bozulacaksa ucuz olmayabilir.",
      faq=[("Raf etiketinde zaten birim fiyat yazıyor, neden bu araç?", "Kampanyalı fiyatlarda, çoklu paketlerde ve farklı mağazalardaki ürünleri karşılaştırırken etiket her zaman yanında olmaz ya da güncel olmayabilir."), ("Gram ile mililitreyi karşılaştırabilir miyim?", "Hayır. Yoğunluk ürüne göre değiştiği için ağırlık ve hacim ayrı karşılaştırılır."), ("Veriler saklanıyor mu?", "Bu araç veri saklamaz; sayfayı yenileyince sıfırlanır.")]),
 dict(title="Unit Price Calculator: Which Pack Is Cheaper?", h1="Supermarket Unit Price Comparison",
      desc="Work out the price per kilogram, litre or piece for products in different sizes and see which pack is really cheaper, with the percentage difference.",
      lede="The bigger pack is not always cheaper. Compare price per kilo, litre or piece and find the best value.", main=up("en"),
      steps=["Enter the price, pack amount and unit for each product.", "For multipacks (e.g. 4×1 L), put the number of packs in the last box.", "See the best value and how much more the others cost, in percent."],
      how="All amounts are converted to a common unit (grams, millilitres or pieces); the price is divided by the total amount and shown per kilogram, litre or piece. Weight and volume are not converted into each other, because that depends on the product's density.",
      lim="The result depends on the prices you enter. Quality, expiry and waste are not considered: a big pack that spoils before you finish it may not be a bargain.",
      faq=[("Shelf labels show unit prices already. Why use this?", "For promotions, multipacks and comparing across shops, a label is not always at hand or up to date."), ("Can I compare grams with millilitres?", "No. Density differs by product, so weight and volume are compared separately."), ("Is anything saved?", "No. The tool resets when you reload the page.")]))

# 13 --------------------------------------------------------------- Sepet
def bk(l):
    t = {"tr": ("Ürün ekle", "Market ekle", "Fiyatları temizle", "Ürünlerini ve her marketteki fiyatı gir; toplamlar ve en ucuz sepet anında hesaplanır."), "en": ("Add item", "Add store", "Clear prices", "Enter your items and each store's price; totals and the cheapest basket update instantly.")}[l]
    return (f'<div class="box"><p class="note">{t[3]}</p><div class="tt-wrap"><table id="bk-table" class="bk-table"></table></div><div class="sp-actions"><button type="button" class="btn ghost sm" id="bk-item">{t[0]}</button><button type="button" class="btn ghost sm" id="bk-store">{t[1]}</button><button type="button" class="btn ghost sm" id="bk-clear">{t[2]}</button></div><div id="bk-out" class="kv-panel" aria-live="polite"></div></div>')
add("bk", "sepet-karsilastirma", "en/basket-comparison", "fin", "🛒", ["kv-store.js", "/apps/shop-tools.js?v=3"],
 dict(title="Market Sepeti Karşılaştırma: Hangi Market Daha Ucuz? | Kolayı Var", h1="Alışveriş Sepeti Karşılaştırma",
      desc="Alışveriş listenin her marketteki toplamını karşılaştır; en ucuz sepeti ve her ürünü en ucuz yerden alırsan ödeyeceğin tutarı gör. Veriler cihazında kalır.",
      lede="Aynı alışveriş listesinin farklı marketlerde kaç tuttuğunu karşılaştır. Eksik fiyatlar ayrıca işaretlenir, böylece yanlış karşılaştırma yapmazsın.", main=bk("tr"),
      steps=["Ürünleri ve adetlerini gir, market adlarını düzenle (en fazla 5 market).", "Her marketteki fiyatı yaz; boş bırakılan fiyatlar 'eksik' olarak işaretlenir.", "Eksiksiz sepetler arasındaki en ucuzu ve karma alışveriş toplamını gör."],
      how="Her market için toplam, fiyat × adet olarak hesaplanır. Bir markette fiyatı girilmemiş ürün varsa o sepet 'eksik' sayılır ve en ucuz seçiminde kullanılmaz. Karma toplam, her ürünün en düşük fiyatlı marketten alınması durumunu gösterir. Liste bu cihazda saklanır.",
      lim="Fiyatları sen girersin; araç marketlerden fiyat çekmez. Kampanya koşulları, kart indirimleri ve yol masrafı hesaba katılmaz. Karma alışverişin birden fazla markete gitmeyi gerektirdiğini unutma.",
      faq=[("Fiyatlar otomatik geliyor mu?", "Hayır. Marketlerin resmî ve ücretsiz fiyat servisi olmadığı için fiyatları sen girersin; böylece veriler de güncel ve sana özel olur."), ("Listem kaybolur mu?", "Bu tarayıcıda saklanır. Tarayıcı verilerini silersen kaybolur."), ("Kaç market ekleyebilirim?", "En fazla beş market karşılaştırılabilir.")]),
 dict(title="Shopping Basket Comparison: Which Store Is Cheaper?", h1="Shopping Basket Comparison",
      desc="Compare the total of your shopping list at different stores; see the cheapest basket and what you would pay buying each item where it is cheapest.",
      lede="Compare what the same shopping list costs at different stores. Missing prices are flagged so you never compare unfairly.", main=bk("en"),
      steps=["Enter items and quantities and rename the stores (up to five).", "Type each store's price; blanks are flagged as missing.", "See the cheapest complete basket and the mixed-shopping total."],
      how="Each store's total is price × quantity. If an item has no price at a store, that basket is marked incomplete and left out of the cheapest pick. The mixed total shows buying each item at its lowest price. Your list is saved on this device.",
      lim="You enter the prices; the tool does not fetch prices from stores. Promotions, card discounts and travel costs are not considered.",
      faq=[("Are prices fetched automatically?", "No. Stores offer no free official price feed, so you enter the prices and they stay current and personal."), ("Will I lose my list?", "It is saved in this browser and lost only if you clear browser data."), ("How many stores can I add?", "Up to five.")]))

# 14 --------------------------------------------------------------- Etiket
def lb(l):
    t = {"tr": ("Üst yazı", "Alt yazı", "Simge (emoji)", "Biçim", "Yuvarlak", "Dikdörtgen", "Kapsül", "Genişlik (mm)", "Yükseklik (mm)", "Zemin", "Yazı rengi", "İç çerçeve", "A4'e yazdır", "Önizleme"),
         "en": ("Top text", "Bottom text", "Icon (emoji)", "Shape", "Round", "Rectangle", "Pill", "Width (mm)", "Height (mm)", "Background", "Text colour", "Inner frame", "Print on A4", "Preview")}[l]
    return (f'<div class="kv-split"><div class="box"><form id="lb-form" class="fields">' + f("lb-t1", t[0], '<input id="lb-t1" maxlength="40">') + f("lb-t2", t[1], '<input id="lb-t2" maxlength="60">') + f("lb-icon", t[2], '<input id="lb-icon" maxlength="4">')
            + f("lb-shape", t[3], f'<select id="lb-shape"><option value="round">{t[4]}</option><option value="rect">{t[5]}</option><option value="pill">{t[6]}</option></select>') + f("lb-w", t[7], '<input id="lb-w" type="number" min="15" max="190">')
            + f'<div class="field" id="lb-hrow"><label for="lb-h">{t[8]}</label><input id="lb-h" type="number" min="10" max="270"></div>' + f("lb-bg", t[9], '<input id="lb-bg" type="color">') + f("lb-fg", t[10], '<input id="lb-fg" type="color">')
            + f'<div class="field"><label><input type="checkbox" id="lb-border"> {t[11]}</label></div></form><p id="lb-fit" class="note"></p><button type="button" class="btn" id="lb-print">{t[12]}</button></div>'
            + f'<div class="kv-preview"><p class="cv-preview-label">{t[13]}</p><div id="lb-one" class="lb-one"></div></div></div><div id="lb-sheet" class="lb-sheet" aria-hidden="true"></div>')
add("lb", "etiket-tasarimci", "en/label-maker", "life", "🏷️", ["kv-store.js", "life-tools.js"],
 dict(title="Etiket ve Sticker Tasarla, A4'e Yazdır (Ücretsiz) | Kolayı Var", h1="Etiket ve Sticker Tasarımcısı",
      desc="Kavanoz, hediye, dosya ve ürün etiketlerini tasarla; yuvarlak, dikdörtgen ya da kapsül biçimini, renkleri ve ölçüyü seç, A4 sayfaya sığacak kadar yazdır.",
      lede="Reçel kavanozu, hediye paketi, okul dosyası ya da küçük işletmen için etiket tasarla; A4 sayfaya otomatik dizilip yazdırılsın.", main=lb("tr"),
      steps=["Yazıları, simgeyi ve renkleri gir; önizleme anında güncellenir.", "Biçimi ve ölçüyü milimetre olarak seç; A4'e kaç etiket sığacağı gösterilir.", "A4'e yazdır'a bas; yazıcı ayarında ölçeği %100 (gerçek boyut) seç."],
      how="Etiketler milimetre ölçüsüyle çizilir ve 8 mm kenar boşluğu bırakılarak A4 sayfaya sığabilecek en fazla sayıda dizilir. Tasarımın bu tarayıcıda saklanır, böylece aynı etiketi daha sonra yeniden basabilirsin.",
      lim="Hazır etiket kâğıtlarının (ör. Avery) kesim çizgileriyle birebir eşleşme garanti edilmez; önce düz kâğıda deneme baskısı al. Yazıcıların kenar boşlukları farklı olabilir. Görsel/logo yükleme bu sürümde yok; emoji simgesi kullanılabilir.",
      faq=[("Hazır sticker kâğıdına basabilir miyim?", "Evet, ama kesim şablonuyla birebir uyum garanti değildir. Önce düz kâğıda basıp sticker kâğıdının üstüne koyarak kontrol et."), ("Etiketler gerçek boyutta mı çıkar?", "Yazdırma penceresinde ölçek %100 ya da 'Gerçek boyut' seçiliyse evet. 'Sayfaya sığdır' seçeneği ölçüyü değiştirir."), ("Tasarımım kaydediliyor mu?", "Evet, yalnızca bu tarayıcıda.")]),
 dict(title="Label and Sticker Maker: Print on A4 (Free)", h1="Label and Sticker Maker",
      desc="Design labels for jars, gifts, folders and products: pick round, rectangle or pill shapes, colours and size, and print as many as fit on an A4 sheet.",
      lede="Design labels for jam jars, gifts, school folders or your small business; they are arranged on an A4 sheet automatically.", main=lb("en"),
      steps=["Enter the text, icon and colours; the preview updates instantly.", "Choose the shape and size in millimetres; the page shows how many fit on A4.", "Press Print on A4 and set scale to 100% (actual size) in the print dialog."],
      how="Labels are drawn in millimetres and arranged with an 8 mm margin to fit as many as possible on an A4 page. Your design is saved in this browser so you can reprint it later.",
      lim="An exact match with pre-cut label sheets is not guaranteed; print a test on plain paper first. Printer margins vary. Image or logo upload is not included in this version; you can use an emoji icon.",
      faq=[("Can I print on sticker sheets?", "Yes, but alignment with pre-cut templates is not guaranteed. Test on plain paper first."), ("Will labels print at actual size?", "Yes if scale is 100% or 'Actual size' in the print dialog. 'Fit to page' changes the size."), ("Is my design saved?", "Yes, in this browser only.")]))

# 15 --------------------------------------------------------------- Kâr/maliyet
def pm(l):
    t = {"tr": ("Ürün maliyeti (₺)", "Satış fiyatı, KDV dahil (₺)", "KDV oranı (%)", "Pazaryeri / ödeme komisyonu (%)", "Kargo ve paketleme (₺ / adet)", "Aylık sabit giderler (₺)", "Aylık satış adedi", "Hedef net kâr marjı (%)"),
         "en": ("Product cost", "Selling price incl. VAT", "VAT rate (%)", "Marketplace / payment fee (%)", "Shipping and packing (per unit)", "Monthly fixed costs", "Units sold per month", "Target net margin (%)")}[l]
    ids = ["cost", "price", "vat", "com", "ship", "fixed", "qty", "target"]; vals = ["120", "299", "20", "15", "25", "8000", "150", "20"]
    return f'<div class="box"><form id="pm-form" class="fields">' + "".join(f(f"pm-{i}", t[k], f'<input id="pm-{i}" inputmode="decimal" value="{vals[k]}">') for k, i in enumerate(ids)) + '</form><div id="pm-out" aria-live="polite"></div></div>'
add("pm", "kar-maliyet-analizi", "en/profit-margin-calculator", "fin", "📈", ["kv-store.js", "/apps/shop-tools.js?v=3"],
 dict(title="Kâr Marjı ve Maliyet Hesaplama: Başa Baş Noktası | Kolayı Var", h1="İşletme Kâr ve Maliyet Analizörü",
      desc="KDV, pazaryeri komisyonu ve kargo dahil birim kârını, net kâr marjını, başa baş satış adedini ve hedef marj için gereken fiyatı hesapla.",
      lede="Bir ürünü sattığında gerçekte ne kadar kazandığını gör: KDV, komisyon, kargo ve sabit giderler düşüldükten sonra birim kâr, marj ve başa baş noktası.", main=pm("tr"),
      steps=["Ürün maliyetini ve KDV dahil satış fiyatını gir.", "Komisyon, kargo, aylık sabit giderler ve satış adedini ekle.", "Birim kârı, marjı, başa baş adedini ve hedef marj için gereken fiyatı oku."],
      how="KDV hariç satış = fiyat ÷ (1 + KDV oranı). Komisyon KDV dahil fiyat üzerinden hesaplanır (pazaryerlerinde yaygın uygulama). Birim kâr = KDV hariç satış − maliyet − kargo − komisyon. Net marj = birim kâr ÷ KDV hariç satış. Başa baş adedi = aylık sabit giderler ÷ birim kâr.",
      lim="Maliyetin KDV hariç girildiği ve indirilecek KDV'nin ayrıca mahsup edildiği varsayılır. Gelir/kurumlar vergisi, iade oranı, reklam maliyeti ve stopaj hesaba katılmaz. Vergi planlaması için mali müşavirine danış.",
      faq=[("Kâr marjı ile kâr oranı (markup) arasındaki fark nedir?", "Marj kârın satış fiyatına oranıdır; markup kârın maliyete oranıdır. 100 ₺'ye alıp 150 ₺'ye (KDV hariç) satarsan marj %33, markup %50 olur."), ("Komisyon neden KDV dahil fiyattan hesaplanıyor?", "Türkiye'deki büyük pazaryerleri komisyonu genellikle KDV dahil satış tutarı üzerinden keser. Platformunun sözleşmesini kontrol et."), ("Hedef marj için fiyat nasıl bulunuyor?", "Maliyet ve kargo sabit tutulup komisyon ve KDV dikkate alınarak, istenen marjı veren fiyat ters hesapla bulunur.")]),
 dict(title="Profit Margin and Cost Calculator with Break-Even", h1="Business Profit and Cost Analyser",
      desc="Work out profit per unit, net margin, break-even sales and the price needed for a target margin, including VAT, marketplace fees and shipping.",
      lede="See what you really earn per sale after VAT, fees, shipping and fixed costs: unit profit, margin and break-even point.", main=pm("en"),
      steps=["Enter the product cost and the selling price including VAT.", "Add fees, shipping, monthly fixed costs and units sold.", "Read unit profit, margin, break-even units and the price for your target margin."],
      how="Price excl. VAT = price ÷ (1 + VAT rate). The fee is taken from the VAT-inclusive price, as most marketplaces do. Unit profit = price excl. VAT − cost − shipping − fee. Net margin = unit profit ÷ price excl. VAT. Break-even units = fixed costs ÷ unit profit.",
      lim="Cost is assumed to be entered excluding VAT. Income tax, returns, advertising and withholding taxes are not included. Ask an accountant for tax planning.",
      faq=[("What is the difference between margin and markup?", "Margin is profit divided by price; markup is profit divided by cost. Buying at 100 and selling at 150 (excl. VAT) gives a 33% margin and a 50% markup."), ("Why is the fee based on the VAT-inclusive price?", "Most large marketplaces charge their fee on the full sale amount. Check your platform's terms."), ("How is the target price found?", "Cost and shipping are held fixed and the price that gives the chosen margin after fees and VAT is solved for.")]))

# 16 --------------------------------------------------------------- Kura
def dr(l):
    t = {"tr": ("Katılımcılar (her satıra bir isim)", "Ne yapılsın?", "Kazanan seç", "Takımlara ayır", "Sırayı karıştır", "Kazanan / takım sayısı", "Yedek sayısı", "Aynı isimleri bir kez say", "Çek", "Sonucu kopyala", "Hızlı araçlar", "Zar", "Zar sayısı", "Yazı tura", "Sayı", "En az", "En çok", "Ali\nAyşe\nMehmet\nZeynep\nCan\nElif"),
         "en": ("Entries (one name per line)", "What to do", "Pick winners", "Split into teams", "Shuffle order", "Winners / teams", "Reserves", "Count duplicate names once", "Draw", "Copy result", "Quick tools", "Dice", "Number of dice", "Coin flip", "Number", "Min", "Max", "Alex\nSam\nJordan\nTaylor\nMorgan\nRiley")}[l]
    return (f'<div class="kv-split"><div class="box"><div class="field wide"><label for="dr-names">{t[0]}</label><textarea id="dr-names" rows="8">{t[17]}</textarea><small id="dr-count" class="note"></small></div><div class="fields">'
            + f("dr-mode", t[1], f'<select id="dr-mode"><option value="win">{t[2]}</option><option value="teams">{t[3]}</option><option value="order">{t[4]}</option></select>') + f("dr-n", t[5], '<input id="dr-n" type="number" min="1" value="1">') + f("dr-res", t[6], '<input id="dr-res" type="number" min="0" value="0">')
            + f'<div class="field"><label><input type="checkbox" id="dr-dedupe" checked> {t[7]}</label></div></div><div class="sp-actions"><button type="button" class="btn" id="dr-go">{t[8]}</button><button type="button" class="btn ghost" id="dr-copy">{t[9]}</button></div><p id="dr-msg" class="note" aria-live="polite"></p></div>'
            + f'<div><div id="dr-out" class="kv-panel dr-out" aria-live="polite"></div><div class="kv-panel"><h2>{t[10]}</h2><div class="fields">' + f("dr-dn", t[12], '<input id="dr-dn" type="number" min="1" max="6" value="2">') + f("dr-min", t[15], '<input id="dr-min" type="number" value="1">') + f("dr-max", t[16], '<input id="dr-max" type="number" value="100">')
            + f'</div><div class="sp-actions"><button type="button" class="btn ghost sm" id="dr-dice">🎲 {t[11]}</button><button type="button" class="btn ghost sm" id="dr-coin">🪙 {t[13]}</button><button type="button" class="btn ghost sm" id="dr-num"># {t[14]}</button></div><p id="dr-quick" class="dr-quick" aria-live="polite"></p></div></div></div>')
add("dr", "kura-cekilis", "en/random-draw", "life", "🎟️", ["kv-store.js", "life-tools.js"],
 dict(title="Kura Çekme ve Çekiliş Yapma: İsim Seç, Takım Kur | Kolayı Var", h1="Kura ve Çekiliş Merkezi",
      desc="İsim listesinden adil şekilde kazanan ve yedek seç, takımlara ayır ya da sırayı karıştır; zar, yazı tura ve rastgele sayı da tek sayfada.",
      lede="Sosyal medya çekilişi, sınıf kurası ya da maç takımları için adil ve tekrarlanabilir şekilde rastgele seçim yap.", main=dr("tr"),
      steps=["İsimleri her satıra bir tane gelecek şekilde yapıştır (virgülle de ayırabilirsin).", "Kazanan, takım ya da karışık sıra seçeneğini ve sayıları belirle.", "Çek'e bas; sonuç, çekiliş zamanı ve katılımcı sayısıyla birlikte gösterilir."],
      how="Seçim, tarayıcının kriptografik rastgele sayı üreticisi crypto.getRandomValues ile yapılır; Fisher–Yates karıştırma algoritması her sıralamaya eşit olasılık verir. Takımlarda karıştırılan liste sırayla dağıtılır, böylece takım büyüklükleri en fazla bir kişi farklı olur.",
      lim="Çekiliş bu cihazda yapılır ve hiçbir yere kaydedilmez; bu yüzden sonradan bağımsız olarak doğrulanamaz. Resmî ve yasal yükümlülüğü olan çekilişler (ör. ticari kampanyalar) için Millî Piyango İdaresi'nin izin ve noter koşullarını incele.",
      faq=[("Seçim gerçekten rastgele mi?", "Evet. Kriptografik rastgele sayı üreteci ve önyargısız karıştırma kullanılır; her katılımcının eşit şansı vardır."), ("Aynı kişi iki kez yazılmışsa?", "'Aynı isimleri bir kez say' açıkken büyük/küçük harf fark etmeksizin tekrarlar bir kez sayılır."), ("Instagram çekilişi için kullanabilir miyim?", "Evet. Yorum yapanların listesini yapıştırıp kazanan ve yedek seçebilirsin. Şeffaflık için ekranı kaydederek çekmeni öneririz.")]),
 dict(title="Random Name Picker and Draw: Winners, Teams, Dice", h1="Random Draw Centre",
      desc="Fairly pick winners and reserves from a list of names, split people into teams or shuffle an order; dice, coin flip and random numbers on the same page.",
      lede="Make fair random picks for giveaways, classroom draws or match teams.", main=dr("en"),
      steps=["Paste names one per line (commas also work).", "Choose winners, teams or shuffled order and set the numbers.", "Press Draw; the result shows the time and number of entries."],
      how="Picks use the browser's cryptographic random number generator, crypto.getRandomValues, with the Fisher–Yates shuffle, which gives every order an equal chance. For teams the shuffled list is dealt in turn, so team sizes differ by at most one.",
      lim="The draw happens on this device and is not stored, so it cannot be independently verified later. For official promotional draws, follow your country's legal requirements.",
      faq=[("Is it really random?", "Yes. A cryptographic random generator and an unbiased shuffle are used, so every entry has an equal chance."), ("What if someone is entered twice?", "With 'Count duplicate names once' on, duplicates are counted once regardless of letter case."), ("Can I use it for a social media giveaway?", "Yes. Paste the commenters' names and pick winners and reserves. Record your screen for transparency.")]))

# 17 --------------------------------------------------------------- Tarif ölçekleme
def rs(l):
    t = {"tr": ("Tarif malzemeleri (her satıra bir tane)", "Tarif kaç kişilik?", "Kaç kişilik yapacaksın?", "Yeni miktarlar", "Mutfak ölçü dönüştürücü", "Miktar", "Birimden", "Birime", "Malzeme", "gram", "su bardağı (200 ml)", "çay bardağı (100 ml)", "yemek kaşığı", "tatlı kaşığı", "ml", "cup (240 ml)",
                    [("su", "Su"), ("un", "Un"), ("seker", "Toz şeker"), ("pudra", "Pudra şekeri"), ("pirinc", "Pirinç"), ("yag", "Sıvı yağ"), ("sut", "Süt"), ("bal", "Bal"), ("tuz", "Tuz"), ("kakao", "Kakao"), ("irmik", "İrmik")],
                    "2 su bardağı un\n1 su bardağı şeker\n3 adet yumurta\n½ çay bardağı sıvı yağ\n1 paket kabartma tozu\n1 tutam tuz"),
         "en": ("Ingredients (one per line)", "Recipe serves", "You want to serve", "New amounts", "Kitchen converter", "Amount", "From", "To", "Ingredient", "grams", "Turkish glass (200 ml)", "tea glass (100 ml)", "tablespoon", "teaspoon", "ml", "cup (240 ml)",
                    [("su", "Water"), ("un", "Flour"), ("seker", "Sugar"), ("pudra", "Icing sugar"), ("pirinc", "Rice"), ("yag", "Oil"), ("sut", "Milk"), ("bal", "Honey"), ("tuz", "Salt"), ("kakao", "Cocoa"), ("irmik", "Semolina")],
                    "2 cups flour\n1 cup sugar\n3 eggs\n½ cup oil\n2 tsp baking powder\n1 pinch salt")}[l]
    units = [("g", t[9]), ("sb", t[10]), ("cb", t[11]), ("yk", t[12]), ("tk", t[13]), ("ml", t[14]), ("cup", t[15])]
    uo = lambda sel: "".join(f'<option value="{v}"{" selected" if v == sel else ""}>{n}</option>' for v, n in units)
    return (f'<div class="kv-split"><div class="box"><div class="field wide"><label for="rs-in">{t[0]}</label><textarea id="rs-in" rows="8">{t[17]}</textarea></div><div class="fields">' + f("rs-from", t[1], '<input id="rs-from" type="number" min="1" value="4">') + f("rs-to", t[2], '<input id="rs-to" type="number" min="1" value="6">')
            + f'</div></div><div class="box"><h2 class="sp-sub">{t[3]} <span id="rs-k" class="hc-new"></span></h2><ul id="rs-out" class="kv-list rs-out" aria-live="polite"></ul></div></div>'
            + f'<div class="box"><h2 class="sp-sub">{t[4]}</h2><form id="kc-form" class="fields">' + f("kc-a", t[5], '<input id="kc-a" inputmode="decimal" value="1">') + f("kc-from", t[6], f'<select id="kc-from">{uo("sb" if l == "tr" else "cup")}</select>') + f("kc-to", t[7], f'<select id="kc-to">{uo("g")}</select>')
            + f("kc-ing", t[8], '<select id="kc-ing">' + "".join(f'<option value="{v}"{" selected" if v == "un" else ""}>{n}</option>' for v, n in t[16]) + "</select>") + '</form><p id="kc-out" class="kc-out" aria-live="polite"></p></div>')
add("rs", "tarif-olcekleme", "en/recipe-scaler", "life", "🥣", ["kv-store.js", "life-tools.js"],
 dict(title="Tarif Ölçekleme ve Mutfak Ölçü Dönüştürücü | Kolayı Var", h1="Tarif Ölçekleme ve Mutfak Dönüştürücü",
      desc="Tarifi kişi sayısına göre büyüt ya da küçült; su bardağı, çay bardağı ve kaşık ölçülerini malzemeye göre grama çevir. Kesirleri doğru okur.",
      lede="4 kişilik tarifi 6 kişiye uyarla, su bardağı unu grama çevir. Kesirli miktarlar (½, 1 ¼) doğru hesaplanır.", main=rs("tr"),
      steps=["Malzemeleri her satıra bir tane gelecek şekilde yapıştır.", "Tarifin ve senin yapacağın kişi sayısını gir; yeni miktarlar anında hesaplanır.", "Ölçü dönüştürücüde bardak ve kaşık ölçülerini malzemeye göre grama çevir."],
      how="Her satırın başındaki sayı (tam sayı, ondalık, 1/2 ya da ½ gibi kesir) okunur ve kişi oranıyla çarpılır; sonuç kolay ölçülebilsin diye en yakın ¼, ⅓, ½ veya ¾ kesrine yuvarlanır. Dönüştürücü 1 su bardağını 200 ml kabul eder ve hacmi malzemenin yaklaşık yoğunluğuyla (ör. un ≈ 0,55 g/ml) grama çevirir.",
      lim="Yoğunluk değerleri ortalamadır; unun elenip elenmediği ya da bardağın nasıl doldurulduğu sonucu ±%15 değiştirebilir. Hassas hamur işlerinde mutfak terazisi kullan. Mayalı tariflerde ve fırın süresinde ölçekleme birebir doğrusal değildir.",
      faq=[("1 su bardağı un kaç gram?", "200 ml'lik su bardağı esas alınırsa elenmemiş un yaklaşık 110 gramdır. Bardağın dolma şekline göre 100–125 g arasında değişebilir."), ("Yumurta sayısı küsuratlı çıkarsa?", "Örneğin 4,5 yumurta çıktıysa 4 yumurta ve 1 yumurta sarısı ya da 5 küçük yumurta kullanabilirsin."), ("Pişirme süresi de değişir mi?", "Hacim değiştiği için değişebilir. Fırın sıcaklığını aynı tut, süreyi gözle ve kürdan testiyle kontrol et.")]),
 dict(title="Recipe Scaler and Kitchen Measurement Converter", h1="Recipe Scaler and Kitchen Converter",
      desc="Scale a recipe up or down by servings and convert cups and spoons to grams by ingredient. Reads fractions like ½ and 1 1/4 correctly.",
      lede="Adapt a recipe for 4 to serve 6 and convert cups of flour into grams. Fractions such as ½ and 1 ¼ are handled.", main=rs("en"),
      steps=["Paste the ingredients, one per line.", "Enter the recipe's servings and yours; new amounts update instantly.", "Use the converter to turn cups and spoons into grams for a given ingredient."],
      how="The number at the start of each line (whole, decimal, or fractions like 1/2 or ½) is multiplied by the serving ratio and rounded to the nearest ¼, ⅓, ½ or ¾ so it is easy to measure. The converter uses approximate densities (e.g. flour ≈ 0.55 g/ml).",
      lim="Densities are averages; sifting and how the cup is filled can change results by ±15%. Use a kitchen scale for baking. Yeast doughs and baking times do not scale linearly.",
      faq=[("How many grams is a cup of flour?", "A US cup (240 ml) of unsifted flour is roughly 130 grams, but it varies with how you fill the cup."), ("What if I get half an egg?", "Use a whole small egg, or beat an egg and use half of it."), ("Does baking time change?", "It can. Keep the temperature the same and check doneness with a skewer.")]))

# 18 --------------------------------------------------------------- Kontrast
def cc(l):
    t = {"tr": ("Yazı rengi", "Arka plan rengi", "Renkleri değiştir", "Örnek metin: Hızlı kahverengi tilki tembel köpeğin üzerinden atlar.", "Büyük başlık örneği"), "en": ("Text colour", "Background colour", "Swap colours", "Sample text: The quick brown fox jumps over the lazy dog.", "Large heading sample")}[l]
    return (f'<div class="box"><div class="fields">' + f("cc-fgt", t[0], '<span class="cc-pair"><input type="color" id="cc-fg" value="#5B6573" aria-label="' + t[0] + '"><input id="cc-fgt" value="#5B6573" maxlength="7"></span>')
            + f("cc-bgt", t[1], '<span class="cc-pair"><input type="color" id="cc-bg" value="#F6F7F4" aria-label="' + t[1] + '"><input id="cc-bgt" value="#F6F7F4" maxlength="7"></span>') + f'</div><button type="button" class="btn ghost sm" id="cc-swap">⇄ {t[2]}</button>'
            + f'<div id="cc-prev" class="cc-prev"><p class="cc-big">{t[4]}</p><p>{t[3]}</p></div><div id="cc-out" aria-live="polite"></div><div id="cc-sug"></div></div>')
add("cc", "renk-kontrast-kontrolu", "en/color-contrast-checker", "tech", "🌗", ["kv-store.js", "life-tools.js"],
 dict(title="Renk Kontrastı Kontrolü (WCAG AA/AAA) | Kolayı Var", h1="Renk Kontrastı ve Erişilebilirlik Kontrolü",
      desc="Yazı ve arka plan renginin kontrast oranını hesapla, WCAG 2.2 AA ve AAA eşiklerini geçip geçmediğini gör, geçen en yakın rengi öneri olarak al.",
      lede="Yazı ile arka plan arasındaki kontrastı ölç; WCAG AA ve AAA eşiklerini geçip geçmediğini ve geçen en yakın rengi gör.", main=cc("tr"),
      steps=["Yazı ve arka plan rengini seç ya da HEX kodunu yaz (#333 kısa biçimi de olur).", "Oranı ve dört WCAG kontrolünün sonucunu oku.", "Geçmiyorsa önerilen en yakın rengi tek tıkla uygula."],
      how="Kontrast oranı WCAG 2.2'deki formülle hesaplanır: (L1 + 0,05) ÷ (L2 + 0,05); L, renklerin göreli parlaklığıdır. Normal metin için en az 4,5:1, büyük metin (24 px ya da 18,7 px kalın) ve arayüz öğeleri için en az 3:1 gerekir. Öneri, yazı renginin tonunu koruyup yalnızca açıklığını değiştirerek bulunur.",
      lim="Araç düz renkleri ölçer; gradyan, görsel üzerindeki yazı ve yarı saydam renklerde gerçek kontrast farklı olabilir. Kontrast erişilebilirliğin yalnızca bir parçasıdır; yazı boyutu, odak göstergesi ve klavye kullanımı da önemlidir.",
      faq=[("AA ile AAA arasındaki fark nedir?", "AA çoğu sitenin hedeflediği temel düzeydir (normal metin 4,5:1). AAA daha katıdır (normal metin 7:1) ve özellikle uzun okuma metinleri için iyidir."), ("Büyük metin ne demek?", "WCAG'de 18 punto (yaklaşık 24 px) ya da 14 punto kalın (yaklaşık 18,7 px) ve üzeri metin büyük sayılır."), ("Logolar için de geçerli mi?", "Hayır. WCAG logolar ve yalnızca süs amaçlı metinler için kontrast şartı koymaz.")]),
 dict(title="Colour Contrast Checker (WCAG AA/AAA)", h1="Colour Contrast and Accessibility Checker",
      desc="Calculate the contrast ratio of text and background colours, see whether they pass WCAG 2.2 AA and AAA, and get the closest passing colour.",
      lede="Measure contrast between text and background, see whether it passes WCAG AA and AAA, and get the nearest passing colour.", main=cc("en"),
      steps=["Pick text and background colours or type HEX codes (short #333 works).", "Read the ratio and the four WCAG checks.", "If it fails, apply the suggested closest colour with one click."],
      how="The ratio uses the WCAG 2.2 formula: (L1 + 0.05) ÷ (L2 + 0.05), where L is relative luminance. Normal text needs at least 4.5:1, and large text (24 px, or 18.7 px bold) and UI parts need 3:1. The suggestion keeps the text colour's hue and only changes its lightness.",
      lim="The tool measures flat colours; gradients, text over images and semi-transparent colours can differ in practice. Contrast is only one part of accessibility; text size, focus indicators and keyboard use matter too.",
      faq=[("What is the difference between AA and AAA?", "AA is the common target (4.5:1 for normal text). AAA is stricter (7:1) and good for long reading text."), ("What counts as large text?", "In WCAG, 18 pt (about 24 px) or 14 pt bold (about 18.7 px) and above."), ("Does it apply to logos?", "No. WCAG sets no contrast requirement for logos or purely decorative text.")]))

# 19 --------------------------------------------------------------- Ses kesme
def at(l):
    t = {"tr": ("Ses dosyası seç (MP3, M4A, WAV, OGG)", "Başlangıç (sn)", "Bitiş (sn)", "Başta ve sonda yumuşak geçiş", "Dinle", "WAV olarak indir"), "en": ("Choose an audio file (MP3, M4A, WAV, OGG)", "Start (s)", "End (s)", "Fade in and out", "Preview", "Download WAV")}[l]
    return (f'<div class="box">{fileinp("at-file", t[0], "audio/*,.mp3,.m4a,.wav,.ogg")}<p id="at-msg" class="note" aria-live="polite"></p><div id="at-tools" hidden><canvas id="at-wave" class="at-wave" aria-hidden="true"></canvas><p id="at-range" class="kv-kpis"></p><div class="fields">'
            + f("at-s", t[1], '<input id="at-s" type="range" min="0" step="0.1" value="0">') + f("at-e", t[2], '<input id="at-e" type="range" min="0" step="0.1" value="0">') + f'<div class="field"><label><input type="checkbox" id="at-fade" checked> {t[3]}</label></div></div>'
            + f'<div class="sp-actions"><button type="button" class="btn ghost" id="at-preview">▶ {t[4]}</button><button type="button" class="btn" id="at-dl">{t[5]}</button></div><audio id="at-audio" controls hidden></audio></div></div>')
add("at", "ses-kesme", "en/audio-trimmer", "pdf", "🎵", ["kv-store.js", "media-tools.js"],
 dict(title="Online Ses Kesme: MP3 Kesici ve Zil Sesi Yapma | Kolayı Var", h1="Ses Kesme ve Dönüştürme",
      desc="MP3, M4A, WAV veya OGG dosyasından istediğin bölümü dalga formu üzerinde seç, yumuşak geçiş ekle ve WAV olarak indir. Dosya yüklenmez.",
      lede="Bir şarkıdan zil sesi, bir kayıttan önemli bölüm çıkar: başlangıç ve bitişi seç, yumuşak geçiş ekle ve WAV olarak indir.", main=at("tr"),
      steps=["Ses dosyanı seç; dalga formu ve toplam süre gösterilir.", "Başlangıç ve bitiş kaydırıcılarıyla bölümü seç, Dinle ile kontrol et.", "WAV olarak indir."],
      how="Dosya tarayıcının ses motoru (Web Audio) ile çözülür, seçilen aralık örnek düzeyinde kesilir ve isteğe bağlı olarak 0,5 saniyelik açılış/kapanış geçişi uygulanır. Sonuç kayıpsız 16 bit WAV olarak oluşturulur.",
      lim="Bu araç yalnızca ses dosyalarıyla çalışır; video kesme ve MP3 olarak kaydetme tarayıcıda büyük ek kütüphaneler gerektirdiği için şu an yok. WAV dosyaları MP3'ten büyüktür (dakikada yaklaşık 10 MB). Telif hakkıyla korunan içerikleri yalnızca kişisel kullanım için kes.",
      faq=[("Neden MP3 olarak indiremiyorum?", "Tarayıcılar MP3 kodlamayı yerleşik olarak desteklemez. Kayıpsız WAV her cihazda açılır; gerekirse sonradan dönüştürebilirsin."), ("Video dosyasından ses kesebilir miyim?", "Tarayıcın video dosyasının sesini çözebiliyorsa (çoğu MP4'te çalışır) evet; sonuç yine ses dosyası olur. Video kesme desteklenmez."), ("Dosyam yükleniyor mu?", "Hayır. Tüm işlem tarayıcında yapılır.")]),
 dict(title="Online Audio Trimmer: Cut MP3 and Make Ringtones", h1="Audio Cutter and Converter",
      desc="Select a part of an MP3, M4A, WAV or OGG file on the waveform, add fades and download it as WAV. Files are not uploaded.",
      lede="Make a ringtone from a song or keep the key part of a recording: choose start and end, add fades and download as WAV.", main=at("en"),
      steps=["Choose your audio file; the waveform and duration appear.", "Set start and end with the sliders and check with Preview.", "Download as WAV."],
      how="The file is decoded with the browser's Web Audio engine, the selected range is cut at sample level and an optional 0.5-second fade is applied. The result is a lossless 16-bit WAV.",
      lim="Only audio files are supported; video trimming and MP3 export need large extra libraries in the browser and are not available. WAV files are larger than MP3 (about 10 MB per minute). Only trim copyrighted content for personal use.",
      faq=[("Why can't I download MP3?", "Browsers have no built-in MP3 encoder. WAV opens on every device and can be converted later."), ("Can I cut audio from a video?", "If your browser can decode the video's audio (most MP4s work), yes; the result is still an audio file. Video trimming is not supported."), ("Is my file uploaded?", "No. Everything runs in your browser.")]))

# 20 --------------------------------------------------------------- Belge tarayıcı
def ds(l):
    t = {"tr": ("Sayfa fotoğrafı çek ya da seç", "Görünüm", "Siyah-beyaz belge", "Gri tonlu", "Renkli (iyileştirilmiş)", "Orijinal", "PDF oluştur"), "en": ("Take or choose page photos", "Look", "Black and white document", "Greyscale", "Colour (enhanced)", "Original", "Create PDF")}[l]
    return (f'<div class="box">{fileinp("ds-file", t[0], "image/*", True, True)}<div class="fields">' + f("ds-mode", t[1], f'<select id="ds-mode"><option value="bw">{t[2]}</option><option value="gray">{t[3]}</option><option value="color">{t[4]}</option><option value="none">{t[5]}</option></select>')
            + f'</div><ul id="ds-list" class="ds-list"></ul><button type="button" class="btn" id="ds-make" disabled>{t[6]}</button><p id="ds-msg" class="note" aria-live="polite"></p></div>')
add("ds", "belge-tarayici", "en/document-scanner", "pdf", "📄", ["/lib/pdf-lib.min.js", "kv-store.js", "doc-scanner.js"],
 dict(title="Telefonla Belge Tarama ve PDF Yapma (Ücretsiz) | Kolayı Var", h1="Belge Tarayıcı ve Sayfa Düzeltici",
      desc="Belge fotoğraflarını döndür, kenarlarını kırp, siyah-beyaz tarama görünümüne çevir ve sırala; tek bir A4 PDF olarak indir. Uygulama kurmadan, yüklemeden.",
      lede="Telefonunla çektiğin belge fotoğraflarını düzgün bir tarama PDF'ine çevir. Uygulama kurman gerekmez, dosyalar cihazından çıkmaz.", main=ds("tr"),
      steps=["Sayfaların fotoğrafını çek ya da galeriden seç; birden çok sayfa ekleyebilirsin.", "Her sayfayı gerekirse döndür, kenarlarını kırp ve sırasını değiştir.", "Görünümü seç ve PDF oluştur'a bas."],
      how="Her fotoğraf seçtiğin görünüme göre kontrast ve parlaklık filtresiyle iyileştirilir, döndürülüp kırpılır ve pdf-lib ile A4 sayfaya ortalanarak yerleştirilir. Yatay fotoğraflar yatay A4 sayfaya konur.",
      lim="Araç perspektif düzeltme (eğik çekilmiş sayfayı dikdörtgene çevirme) yapmaz; en iyi sonuç için sayfayı tam üstten ve düz çek. Kırpma dört kenardan eşit yapılır. Fotoğraflar 2000 piksele küçültülerek PDF'e eklenir.",
      faq=[("Dosyalarım bir yere yükleniyor mu?", "Hayır. Tarama ve PDF oluşturma tarayıcında yapılır."), ("Eğik çektiğim sayfa düzelir mi?", "Hayır, bu sürüm perspektif düzeltme yapmaz. Telefonu sayfaya paralel tutarak üstten çek."), ("PDF'teki yazıyı aranabilir yapabilir miyim?", "Bu araç görüntü PDF'i üretir. Metne ihtiyacın varsa OCR aracıyla yazıyı ayrıca çıkarabilirsin.")]),
 dict(title="Scan Documents with Your Phone to PDF (Free)", h1="Document Scanner and Page Fixer",
      desc="Rotate, trim and clean up photos of documents into a black-and-white scan look, reorder pages and download a single A4 PDF. No app, no upload.",
      lede="Turn photos of documents taken with your phone into a tidy scanned PDF. No app to install, and files never leave your device.", main=ds("en"),
      steps=["Take photos of the pages or choose them from your gallery; you can add several.", "Rotate, trim the edges and reorder each page as needed.", "Pick the look and press Create PDF."],
      how="Each photo is enhanced with contrast and brightness filters for the chosen look, rotated, trimmed and centred on an A4 page with pdf-lib. Landscape photos go on landscape pages.",
      lim="There is no perspective correction; for best results shoot straight from above. Trimming is equal on all four edges. Photos are scaled to 2000 pixels in the PDF.",
      faq=[("Are my files uploaded?", "No. Scanning and PDF creation happen in your browser."), ("Will a skewed photo be straightened?", "No, this version has no perspective correction. Hold the phone parallel to the page."), ("Can I make the PDF searchable?", "This tool creates an image PDF. Use the OCR tool to extract the text if you need it.")]))
