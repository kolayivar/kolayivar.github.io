#!/usr/bin/env python3
"""Yeni uygulama sayfalarını mevcut araç şablonundan (KDV / VAT) üretir.
Başlık, menü, alt bilgi ve betikler şablondan aynen alınır; yalnızca <head>
bilgileri ve <main> içeriği sayfaya özgüdür. Tekrar çalıştırılabilir."""
import html, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://kolayivar.github.io"
E = lambda s: html.escape(s, quote=True)

def faq_html(items):
    return '<section class="faq"><h2>{}</h2>'.format(items[0]) + "".join(
        "<details><summary>{}</summary><p>{}</p></details>".format(E(q), E(a)) for q, a in items[1])+ "</section>"

PAGES = []

# ---------------------------------------------------------------- 1) Çalışma planlayıcı
SP_FORM = {
 "tr": dict(exam="Sınav adı", start="Başlangıç tarihi", date="Sınav tarihi", min="Günlük çalışma süresi (dakika)", rest="Haftalık dinlenme günü",
            none="Yok", days=["Pazar","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi"], subjects="Dersler ve konular",
            add="Ders ekle", ex="Örnekle doldur", go="Planı oluştur", print="Yazdır / PDF", reset="Planı sil",
            ph="Örn. YKS, KPSS, dönem sonu"),
 "en": dict(exam="Exam name", start="Start date", date="Exam date", min="Daily study time (minutes)", rest="Weekly rest day",
            none="None", days=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"], subjects="Subjects and topics",
            add="Add subject", ex="Fill with an example", go="Create plan", print="Print / PDF", reset="Delete plan",
            ph="e.g. finals, entrance exam"),
}
def sp_main(l):
    f = SP_FORM[l]
    opts = '<option value="">{}</option>'.format(f["none"]) + "".join('<option value="{}">{}</option>'.format(i, d) for i, d in enumerate(f["days"]))
    return f'''<div class="box">
<form id="sp-form" novalidate><div class="fields">
<div class="field"><label for="sp-exam">{f["exam"]}</label><input id="sp-exam" maxlength="60" placeholder="{f["ph"]}"></div>
<div class="field"><label for="sp-start">{f["start"]}</label><input id="sp-start" type="date" required></div>
<div class="field"><label for="sp-date">{f["date"]}</label><input id="sp-date" type="date" required></div>
<div class="field"><label for="sp-min">{f["min"]}</label><input id="sp-min" type="number" min="15" max="720" step="15" value="120" inputmode="numeric"></div>
<div class="field"><label for="sp-rest">{f["rest"]}</label><select id="sp-rest">{opts}</select></div>
</div>
<h2 class="sp-sub">{f["subjects"]}</h2>
<div id="sp-subjects"></div>
<div class="sp-actions"><button type="button" class="btn ghost" id="sp-add">{f["add"]}</button><button type="button" class="btn ghost" id="sp-example">{f["ex"]}</button><button class="btn" type="submit">{f["go"]}</button></div>
<p id="sp-msg" class="note" aria-live="polite"></p>
</form>
<div id="sp-tools" class="sp-actions" hidden><button type="button" class="btn ghost" id="sp-print">{f["print"]}</button><button type="button" class="btn ghost" id="sp-reset">{f["reset"]}</button></div>
<div id="sp-result" class="sp-result" hidden aria-live="polite"></div>
</div>'''

SP_ART = {
"tr": '''<article><h2>Plan nasıl hazırlanıyor?</h2>
<p>Planlayıcı, başlangıç tarihinden sınavın bir gün öncesine kadar olan günleri sayar ve seçtiğin dinlenme gününü çıkarır. Kalan günlerin yaklaşık %15'ini, sınav yaklaştığında tüm dersleri gözden geçirebilmen için <b>genel tekrar</b>a ayırır; sınavdan önceki son günü ise hafif tekrar ve dinlenme günü yapar.</p>
<p>Konular, zorluk derecesine göre ağırlıklandırılır: zor bir konu kolay bir konunun iki katı, orta zorluktaki bir konu bir buçuk katı süre alır. Dersler arka arkaya yığılmaz; her gün farklı derslerden konular dönüşümlü dağıtılır. Bu, aynı konuya saatlerce gömülmek yerine dikkatini taze tutmana yardım eder.</p>
<p>Her yeni konu, öğrendiğin günün ertesinde ve bir hafta sonrasında 10'ar dakikalık kısa <b>tekrar</b> olarak plana eklenir. Aralıklı tekrar adı verilen bu yöntem, bilginin unutulmadan önce yeniden hatırlanmasını sağladığı için ezberden daha kalıcı sonuç verir.</p>
<h2>Planı nasıl kullanırım?</h2>
<p>Bitirdiğin görevleri işaretle; ilerlemen ve plan bu cihazın tarayıcısında saklanır, sayfayı kapatıp açtığında kaldığın yerden devam edersin. Hiçbir bilgi sunucuya gönderilmez. Duvara asmak istersen <b>Yazdır / PDF</b> düğmesiyle planı kâğıda dökebilir ya da PDF olarak kaydedebilirsin.</p>
<p>Programın sıkışık olduğu uyarısını görürsen günlük çalışma süresini artırmayı, dinlenme gününü kaldırmayı veya konu sayısını gözden geçirmeyi düşün. Plan bir başlangıç noktasıdır; deneme sınavı sonuçlarına göre zorlandığın konulara daha fazla yer ayırman en doğrusudur. Netlerini düzenli kaydetmek için <a href="/deneme-takip/">Deneme Takip Defteri</a>ni, odaklı çalışmak için <a href="/pomodoro-odak-saati/">Pomodoro Odak Saati</a>ni kullanabilirsin.</p></article>''',
"en": '''<article><h2>How the plan is built</h2>
<p>The planner counts the days from your start date to the day before the exam and leaves out the weekly rest day you choose. About 15% of the remaining days are kept for <b>general revision</b> close to the exam, and the last day before it is a light review and rest day.</p>
<p>Topics are weighted by difficulty: a hard topic gets twice the time of an easy one and a medium topic one and a half times. Subjects are interleaved rather than stacked, so each day mixes topics from different subjects, which helps keep your attention fresh.</p>
<p>Every new topic comes back as a short 10-minute <b>review</b> the day after you study it and again a week later. This spaced repetition brings information back just before you would forget it, which makes it last longer than cramming.</p>
<h2>Using your plan</h2>
<p>Tick tasks as you finish them. Your plan and progress are stored in this browser on this device only, so you can close the page and continue later; nothing is sent to a server. Use <b>Print / PDF</b> to put the plan on paper or save it as a PDF.</p>
<p>If you see the tight-schedule warning, consider more daily study time, removing the rest day or trimming topics. Treat the plan as a starting point and give more time to topics that your practice tests show are weak. For a focused session timer, try the <a href="/en/final-grade-calculator/">final grade calculator</a> to see the score you need.</p></article>'''
}
SP_FAQ = {
"tr": ("Sık sorulanlar", [("Planım kaybolur mu?", "Plan bu tarayıcının yerel depolamasında tutulur. Tarayıcı verilerini silmezsen kalır; başka cihazda görünmez. Kalıcı bir kopya için Yazdır / PDF ile kaydedebilirsin."),
  ("Konu adlarını yazmak zorunda mıyım?", "Hayır. Yalnızca konu sayısını girersen konular 'Konu 1, Konu 2…' olarak numaralandırılır. Adları virgülle yazarsan plan bu adları kullanır."),
  ("Neden bazı günlerde tekrar görevleri var?", "Öğrendiğin her konu ertesi gün ve bir hafta sonra kısa tekrar olarak gelir. Bu aralıklı tekrar, bilginin kalıcı olmasına yardım eder.")]),
"en": ("Frequently asked questions", [("Will I lose my plan?", "The plan is stored in this browser's local storage. It stays unless you clear browser data, and it does not sync to other devices. Save a copy with Print / PDF."),
  ("Do I have to type topic names?", "No. If you only enter the number of topics they are numbered Topic 1, Topic 2 and so on. If you type names separated by commas, the plan uses them."),
  ("Why do some days have review tasks?", "Each topic returns as a short review the next day and a week later. This spaced repetition helps the information stick.")]),
}
PAGES += [
 dict(lang="tr", slug="sinav-calisma-planlayici", alt="en/study-planner", icon="🗓️", cat=("Eğitim ve Sınav", "/egitim-ve-sinav/"),
      title="Sınav Çalışma Planlayıcısı: Gün Gün Ders Planı | Kolayı Var", h1="Sınav Çalışma Planlayıcısı",
      desc="Sınav tarihini, derslerini ve günlük çalışma süreni gir; aralıklı tekrar ve genel tekrar günleri içeren gün gün çalışma planı oluştur. Ücretsiz, kayıt yok.",
      lede="Sınav tarihini, derslerini ve günlük çalışma süreni gir; konuları dengeli dağıtan, aralıklı tekrar ve genel tekrar günleri içeren gün gün bir plan hazırlayalım.",
      main=sp_main("tr"), art=SP_ART["tr"], faq=SP_FAQ["tr"], js="study-planner.js"),
 dict(lang="en", slug="en/study-planner", alt="sinav-calisma-planlayici", icon="🗓️", cat=("Education & Exams", "/en/education-and-exams/"),
      title="Exam Study Planner: Day-by-Day Revision Schedule", h1="Exam Study Planner",
      desc="Enter your exam date, subjects and daily study time to get a day-by-day plan with spaced review and revision days. Free, private, no sign-up.",
      lede="Enter your exam date, subjects and daily study time, and get a balanced day-by-day plan with spaced review and final revision days.",
      main=sp_main("en"), art=SP_ART["en"], faq=SP_FAQ["en"], js="study-planner.js"),
]

# ---------------------------------------------------------------- 2) CV
CV = {
 "tr": dict(personal="Kişisel bilgiler", name="Ad soyad", title="Unvan / hedef pozisyon", email="E-posta", phone="Telefon", city="Şehir", link="Web sitesi veya LinkedIn",
            summary="Kısa profil (2-3 cümle)", exp="Deneyim", edu="Eğitim", skills="Beceriler (virgülle)", langs="Diller (virgülle)", certs="Sertifikalar (virgülle, isteğe bağlı)",
            add_exp="Deneyim ekle", add_edu="Eğitim ekle", accent="Vurgu rengi", acc=[("ink","Mürekkep"),("red","Kırmızı"),("teal","Petrol")],
            print="PDF olarak kaydet / yazdır", sample="Örnekle doldur", clear="Temizle", export="Yedeği indir (.json)", imp="Yedeği yükle", preview="Önizleme"),
 "en": dict(personal="Personal details", name="Full name", title="Title / target role", email="Email", phone="Phone", city="City", link="Website or LinkedIn",
            summary="Short profile (2-3 sentences)", exp="Experience", edu="Education", skills="Skills (comma-separated)", langs="Languages (comma-separated)", certs="Certificates (comma-separated, optional)",
            add_exp="Add experience", add_edu="Add education", accent="Accent colour", acc=[("ink","Ink"),("red","Red"),("teal","Teal")],
            print="Save as PDF / print", sample="Fill with an example", clear="Clear", export="Download backup (.json)", imp="Load backup", preview="Preview"),
}
def cv_main(l):
    c = CV[l]
    inp = lambda n, lab, t="text", ac="": f'<div class="field"><label for="cv-{n}">{lab}</label><input id="cv-{n}" name="{n}" type="{t}" maxlength="120"{ac}></div>'
    acc = "".join(f'<option value="{v}">{t}</option>' for v, t in c["acc"])
    return f'''<div class="cv-layout">
<div class="box cv-editor"><form id="cv-form" autocomplete="on">
<h2 class="cv-sub">{c["personal"]}</h2><div class="fields">
{inp("name", c["name"], ac=' autocomplete="name"')}{inp("title", c["title"])}{inp("email", c["email"], "email", ' autocomplete="email"')}{inp("phone", c["phone"], "tel", ' autocomplete="tel"')}{inp("city", c["city"])}{inp("link", c["link"])}
<div class="field wide"><label for="cv-summary">{c["summary"]}</label><textarea id="cv-summary" name="summary" rows="3" maxlength="600"></textarea></div></div>
<h2 class="cv-sub">{c["exp"]}</h2><div id="cv-exp"></div><button type="button" class="btn ghost" id="cv-add-exp">{c["add_exp"]}</button>
<h2 class="cv-sub">{c["edu"]}</h2><div id="cv-edu"></div><button type="button" class="btn ghost" id="cv-add-edu">{c["add_edu"]}</button>
<div class="fields cv-lists">
<div class="field wide"><label for="cv-skills">{c["skills"]}</label><input id="cv-skills" name="skills" maxlength="300"></div>
<div class="field"><label for="cv-langs">{c["langs"]}</label><input id="cv-langs" name="langs" maxlength="200"></div>
<div class="field"><label for="cv-certs">{c["certs"]}</label><input id="cv-certs" name="certs" maxlength="300"></div>
<div class="field"><label for="cv-accent">{c["accent"]}</label><select id="cv-accent" name="accent">{acc}</select></div></div>
<div class="sp-actions"><button type="button" class="btn" id="cv-print">{c["print"]}</button><button type="button" class="btn ghost" id="cv-sample">{c["sample"]}</button>
<button type="button" class="btn ghost" id="cv-export">{c["export"]}</button><label class="btn ghost cv-file">{c["imp"]}<input type="file" id="cv-import" accept="application/json,.json" class="sr-only"></label>
<button type="button" class="btn ghost" id="cv-clear">{c["clear"]}</button></div>
<p id="cv-status" class="note" aria-live="polite"></p>
</form></div>
<div class="cv-preview-wrap"><p class="cv-preview-label">{c["preview"]}</p><div id="cv-preview" class="cv-page" aria-label="{c["preview"]}"></div></div>
</div>'''
CV_ART = {
"tr": '''<article><h2>İyi bir CV için kısa rehber</h2>
<p><b>Tek sayfa yeter.</b> Yeni mezun ya da birkaç yıllık deneyime sahipsen bir sayfa, işverenin seni hızla tanıması için idealdir. Bu araçtaki sade, tek sütunlu düzen hem insanların hem de başvuru sistemlerinin (ATS) kolayca okuyabileceği şekilde tasarlandı; tablo, simge veya fotoğraf kullanmaz.</p>
<p><b>Görevleri değil, sonuçları yaz.</b> "Rapor hazırladım" yerine "3 bölge müdürünün kullandığı haftalık raporu hazırladım" gibi, mümkünse sayıyla ölçülen sonuçlar yaz. Her maddeye güçlü bir fiille başla ve iki satırı geçmemeye çalış.</p>
<p><b>Her başvuruya uyarla.</b> İlandaki anahtar becerileri profil ve beceriler bölümünde, gerçekten sahip olduğun ölçüde kullan. Tarihleri ve iletişim bilgilerini son kez kontrol et; e-posta adresinin profesyonel görünmesine dikkat et.</p>
<h2>Gizlilik ve kaydetme</h2>
<p>Yazdıkların yalnızca bu cihazın tarayıcısında saklanır ve hiçbir sunucuya gönderilmez. <b>PDF olarak kaydet</b> düğmesi tarayıcının yazdırma penceresini açar; hedef olarak "PDF olarak kaydet"i seçmen yeterli. Başka bir cihazda devam etmek istersen yedeği .json olarak indirip orada yükleyebilirsin.</p></article>''',
"en": '''<article><h2>A short guide to a good CV</h2>
<p><b>One page is enough.</b> For graduates and early-career roles, a single page lets an employer understand you quickly. The plain, single-column layout here is easy to read for people and for applicant tracking systems (ATS); it uses no tables, icons or photos.</p>
<p><b>Write results, not duties.</b> Instead of "prepared reports", write "built a weekly report used by three regional managers", with numbers where you can. Start each point with a strong verb and keep it under two lines.</p>
<p><b>Tailor it to each application.</b> Use the key skills from the job advert in your profile and skills sections, as far as they are true for you. Check dates and contact details one last time and use a professional email address.</p>
<h2>Privacy and saving</h2>
<p>What you type is stored only in this browser on this device and is never sent to a server. <b>Save as PDF</b> opens your browser's print dialog; choose "Save as PDF" as the destination. To continue on another device, download the .json backup and load it there.</p></article>'''
}
CV_FAQ = {
"tr": ("Sık sorulanlar", [("CV'm bir yere yükleniyor mu?", "Hayır. Bilgiler yalnızca bu tarayıcıda saklanır; araç tamamen cihazında çalışır."),
  ("PDF nasıl oluşturulur?", "PDF olarak kaydet / yazdır düğmesine bas, açılan pencerede hedef olarak 'PDF olarak kaydet'i seç. Yalnızca CV sayfası yazdırılır."),
  ("Fotoğraf eklemeli miyim?", "Türkiye'de bazı işverenler fotoğraf istese de birçok başvuru sistemi fotoğrafı okumaz. İlan özellikle istemiyorsa sade CV daha güvenlidir.")]),
"en": ("Frequently asked questions", [("Is my CV uploaded anywhere?", "No. Everything stays in this browser; the tool runs entirely on your device."),
  ("How do I make a PDF?", "Press Save as PDF / print and choose 'Save as PDF' as the destination in the print dialog. Only the CV page is printed."),
  ("Should I add a photo?", "Many applicant tracking systems ignore photos, and in many countries photos are not expected. Leave it out unless the advert asks for one.")]),
}
PAGES += [
 dict(lang="tr", slug="cv-hazirlama", alt="en/resume-builder", icon="📄", cat=("Teknoloji ve Metin Araçları", "/teknoloji-ve-metin-araclari/"),
      title="Ücretsiz CV Hazırlama: Canlı Önizleme ve PDF | Kolayı Var", h1="CV Hazırlama",
      desc="Bilgilerini gir, sade ve ATS uyumlu CV'ni canlı önizlemeyle hazırla, PDF olarak kaydet. Veriler cihazında kalır; kayıt ve ücret yok.",
      lede="Bilgilerini gir, sade ve başvuru sistemlerinin okuyabildiği CV'ni canlı önizlemeyle hazırla, tek tıkla PDF olarak kaydet. Yazdıkların cihazından çıkmaz.",
      main=cv_main("tr"), art=CV_ART["tr"], faq=CV_FAQ["tr"], js="cv-builder.js"),
 dict(lang="en", slug="en/resume-builder", alt="cv-hazirlama", icon="📄", cat=("Tech & Text Tools", "/en/tech-and-text-tools/"),
      title="Free Resume Builder with Live Preview and PDF", h1="Resume Builder",
      desc="Fill in your details, see a clean ATS-friendly resume update live and save it as a PDF. Your data stays on your device; no sign-up.",
      lede="Fill in your details, watch a clean resume that applicant tracking systems can read update as you type, and save it as a PDF. Nothing leaves your device.",
      main=cv_main("en"), art=CV_ART["en"], faq=CV_FAQ["en"], js="cv-builder.js"),
]

# ---------------------------------------------------------------- 3) Renk uyumu
OC = {"tr": ("Ana parçanın rengini seç", "Ya da istediğin rengi seç"), "en": ("Choose the main piece's colour", "Or pick any colour")}
def oc_main(l):
    a, b = OC[l]
    js = open(os.path.join(ROOT, "apps", "outfit-colors.js"), encoding="utf-8").read()
    idx = 0 if l == "tr" else 1
    sw = "".join('<button type="button" class="oc-sw" data-hex="{0}" aria-pressed="false"><i style="background:{0}"></i><span>{1}</span></button>'.format(n[2], n[idx])
                 for n in re.findall(r'\["([^"]+)", "([^"]+)", "(#[0-9a-f]{6})"\]', js))
    return f'''<div class="box"><h2 class="oc-h">{a}</h2><div id="oc-grid" class="oc-grid">{sw}</div>
<div class="field oc-custom"><label for="oc-custom">{b}</label><input id="oc-custom" type="color" value="#1f2a44"></div>
<div id="oc-result" aria-live="polite"></div></div>'''
OC_ART = {
"tr": '''<article><h2>Renk uyumu nasıl çalışır?</h2>
<p>Bu araç, ressamların ve tasarımcıların yüzyıllardır kullandığı <b>renk çemberi</b>ne dayanır. Seçtiğin rengin çember üzerindeki yerini bulur, kurallara göre uyumlu renkleri hesaplar ve sonucu gardıroplarda yaygın olan renk adlarına (lacivert, bej, hardal gibi) en yakın olanla eşleştirir.</p>
<p><b>Nötrler</b> (siyah, beyaz, krem, gri, lacivert, bej, deve tüyü) hemen her renkle uyumlu olduğu için kombinin dayanağıdır. <b>Ton sür ton</b>, aynı rengin farklı açıklıklarını kullanır ve sade, düzenli bir görünüm verir. <b>Komşu renkler</b> çemberde yan yana durduğu için yumuşak geçiş sağlar. <b>Zıt renk</b> en dikkat çekici eşleşmedir; bu yüzden küçük alanlarda kullanmak daha dengeli sonuç verir.</p>
<h2>60–30–10 kuralı</h2>
<p>Kombinin yaklaşık %60'ını ana renk (ceket, elbise ya da pantolon), %30'unu ikinci renk ve %10'unu vurgu rengi (şal, çanta, ayakkabı, takı) oluşturduğunda göz rahatsız olmadan renklerin tamamını algılar. Öneriler bir başlangıç noktasıdır: kumaş dokusu, desen, ten rengi ve ortam ışığı sonucu etkiler. En doğru karar, parçaları gün ışığında yan yana tutarak verilir.</p>
<p>Ekran renkleri cihaza göre biraz farklı görünebilir. Bir rengin kodunu paylaşmak ya da alışverişte kullanmak için "Renk kodlarını kopyala" düğmesini kullanabilirsin. Kendi paletini oluşturmak istersen <a href="/renk-paleti-olusturucu/">Renk Paleti Oluşturucu</a>ya da göz at.</p></article>''',
"en": '''<article><h2>How colour matching works</h2>
<p>This tool is based on the <b>colour wheel</b> that painters and designers have used for centuries. It finds where your colour sits on the wheel, works out harmonious colours with classic rules and maps each result to the closest everyday clothing colour, such as navy, beige or mustard.</p>
<p><b>Neutrals</b> (black, white, cream, grey, navy, beige, camel) go with almost anything, so they anchor an outfit. <b>Tone on tone</b> uses lighter and darker shades of one colour for a calm, tidy look. <b>Neighbouring colours</b> sit next to each other on the wheel and blend softly. The <b>complementary</b> colour is the most striking match, so it works best in small doses.</p>
<h2>The 60–30–10 guide</h2>
<p>When about 60% of an outfit is the main colour (a coat, dress or trousers), 30% the second colour and 10% an accent (a scarf, bag, shoes or jewellery), the eye takes in every colour without feeling overwhelmed. Treat the suggestions as a starting point: fabric texture, pattern, skin tone and lighting all change the result, so the best test is holding the pieces together in daylight.</p>
<p>Screen colours vary slightly between devices. Use "Copy colour codes" to share a palette or take it shopping.</p></article>'''
}
OC_FAQ = {
"tr": ("Sık sorulanlar", [("Öneriler neden bazen farklı bir renk adı gösteriyor?", "Hesaplanan renk, gardıroplarda yaygın 28 renk arasından algısal olarak en yakın olanla eşleştirilir. Kodun yanında gerçek renk değeri de gösterilir."),
  ("Siyah veya beyaz seçince neden daha az öneri var?", "Nötr renklerin renk çemberinde belirgin bir yeri olmadığı için zıt, komşu ve üçlü uyum hesaplanmaz; nötr ve ton sür ton önerileri gösterilir."),
  ("Seçtiğim rengi paylaşabilir miyim?", "Evet. Seçtiğin rengin kodu sayfa adresine eklenir; adresi paylaştığında aynı öneriler açılır.")]),
"en": ("Frequently asked questions", [("Why is a different colour name sometimes shown?", "Each calculated colour is matched to the perceptually closest of 28 common clothing colours. The exact colour code is shown next to it."),
  ("Why are there fewer ideas for black or white?", "Neutrals have no clear place on the colour wheel, so complementary, neighbouring and triadic matches are not calculated; neutral and tone-on-tone ideas are shown."),
  ("Can I share my colour?", "Yes. The colour code is added to the page address, so sharing the link opens the same suggestions.")]),
}
PAGES += [
 dict(lang="tr", slug="kiyafet-renk-uyumu", alt="en/outfit-color-matcher", icon="👗", cat=("Günlük Yaşam", "/gunluk-yasam-kategori/"),
      title="Kıyafet Renk Uyumu: Kombin Renk Önerileri | Kolayı Var", h1="Kıyafet Renk Uyumu",
      desc="Ana parçanın rengini seç; nötr, ton sür ton, komşu ve zıt renk kurallarıyla uyumlu kombin renklerini ve 60-30-10 dağılımını gör. Ücretsiz.",
      lede="Ana parçanın rengini seç; renk çemberi kurallarına göre uyumlu kombin renklerini, hangi parçada kullanacağınla birlikte gösterelim.",
      main=oc_main("tr"), art=OC_ART["tr"], faq=OC_FAQ["tr"], js="outfit-colors.js"),
 dict(lang="en", slug="en/outfit-color-matcher", alt="kiyafet-renk-uyumu", icon="👗", cat=("Daily Life", "/en/daily-life/"),
      title="Outfit Colour Matcher: What Colours Go Together", h1="Outfit Colour Matcher",
      desc="Pick the colour of your main piece and see matching outfit colours using neutral, tone-on-tone, neighbouring and complementary rules. Free.",
      lede="Pick the colour of your main piece and see which colours go with it, based on colour-wheel rules, with a suggested role for each piece.",
      main=oc_main("en"), art=OC_ART["en"], faq=OC_FAQ["en"], js="outfit-colors.js"),
]

TEMPLATES = {"tr": ("kdv-hesaplama", "en/vat-calculator"), "en": ("en/vat-calculator", "kdv-hesaplama")}

def build(p):
    tpl_slug, tpl_alt = TEMPLATES[p["lang"]]
    s = open(os.path.join(ROOT, tpl_slug, "index.html"), encoding="utf-8").read()
    url, alt_url = f"{BASE}/{p['slug']}/", f"{BASE}/{p['alt']}/"
    tr_url, en_url = (url, alt_url) if p["lang"] == "tr" else (alt_url, url)
    s = re.sub(r"<title>.*?</title>", "<title>" + html.escape(p["title"], quote=False) + "</title>", s, count=1, flags=re.S)
    for pat, val in [(r'(<meta name="description" content=")[^"]*', p["desc"]), (r'(<meta property="og:description" content=")[^"]*', p["desc"]),
                     (r'(<meta name="twitter:description" content=")[^"]*', p["desc"]), (r'(<meta property="og:title" content=")[^"]*', p["title"]),
                     (r'(<meta name="twitter:title" content=")[^"]*', p["title"]), (r'(<link rel="canonical" href=")[^"]*', url), (r'(<meta property="og:url" content=")[^"]*', url),
                     (r'(<link rel="alternate" hreflang="tr" href=")[^"]*', tr_url), (r'(<link rel="alternate" hreflang="en" href=")[^"]*', en_url),
                     (r'(<link rel="alternate" hreflang="x-default" href=")[^"]*', en_url)]:
        s, n = re.subn(pat, lambda m: m.group(1) + E(val), s, count=1); assert n == 1, pat
    # JSON-LD: şablonunkileri kaldır, sayfaya özgü ekle
    s = re.sub(r'<script type="application/ld\+json">.*?</script>', "", s, flags=re.S)
    crumbs = [("Ana sayfa" if p["lang"] == "tr" else "Home", BASE + ("/" if p["lang"] == "tr" else "/en/")), (p["cat"][0], BASE + p["cat"][1]), (p["h1"], url)]
    ld = [{"@context": "https://schema.org", "@type": "WebApplication", "name": p["h1"], "url": url, "description": p["desc"], "applicationCategory": "UtilitiesApplication",
           "operatingSystem": "Any", "inLanguage": p["lang"], "isAccessibleForFree": True, "offers": {"@type": "Offer", "price": "0", "priceCurrency": "TRY"}},
          {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": n, "item": u} for i, (n, u) in enumerate(crumbs)]},
          {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in p["faq"][1]]}]
    s = s.replace("</head>", "".join('<script type="application/ld+json">' + json.dumps(x, ensure_ascii=False) + "</script>" for x in ld) + "\n</head>", 1)
    # dil bağlantıları: şablonun karşı dil sayfası -> yeni sayfanın karşılığı
    s = s.replace(f'href="/{tpl_alt}/"', f'href="/{p["alt"]}/"')
    home = "/" if p["lang"] == "tr" else "/en/"
    main = (f'<main>\n<section class="thead"><div class="wrap"><div class="crumb"><a href="{home}">{crumbs[0][0]}</a> › <a href="{p["cat"][1]}">{E(p["cat"][0])}</a></div>\n'
            f'<div class="row"><span class="ic">{p["icon"]}</span><h1>{E(p["h1"])}</h1></div>\n<p>{E(p["lede"])}</p></div></section>\n'
            f'<div class="wrap app-page">\n{p["main"]}\n{p["art"]}\n{faq_html(p["faq"])}\n</div>\n</main>')
    s = re.sub(r"<main>.*</main>", lambda m: main, s, count=1, flags=re.S)
    js = p["js"] if isinstance(p["js"], list) else [p["js"]]
    s = s.replace("</body>", "".join((f'<script src="{j}" defer></script>\n' if j.startswith("/") else f'<script src="/apps/{j}?v={3 if j in ('countdown.js', 'ocr.js', 'pdf-compress.js') else 2}" defer></script>\n') for j in js) + "</body>", 1)
    if p.get("a30"): s = s.replace("</head>", '<link rel="stylesheet" href="/a30.css?v=20270104">\n</head>', 1)
    if p.get("tronly"):  # yalnızca Türkçe sayfa: karşı dil bağlantıları kaldırılır, dil düğmesi İngilizce ana sayfaya gider
        s = re.sub(r'<link rel="alternate" hreflang="[^"]+" href="[^"]*">\n?', "", s)
    out = os.path.join(ROOT, p["slug"], "index.html")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, "w", encoding="utf-8").write(s)
    return p["slug"]

for _m in ("build_daily_apps", "build_pro_apps", "build_life_apps", "build_a30_apps", "build_b30_apps", "build_c30_apps", "build_d30_apps"):
    try:
        PAGES += __import__(_m).PAGES
    except ImportError:
        pass

from tasinan import uygula
uygula(PAGES)
if __name__ == "__main__":
    for p in PAGES:
        print("yazıldı:", build(p))
