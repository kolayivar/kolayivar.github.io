#!/usr/bin/env python3
"""Ana sayfanın giriş vitrini, günün panosu, kategori mozaiği, iş listesi, kişisel alan (favoriler + öne çıkanlar), kitleye göre vitrinler ve yeni eklenenler bölümlerini ekler.
Tekrar çalıştırılabilir (işaretler arasını yeniden yazar)."""
import html, json, pathlib, re
ROOT = pathlib.Path(__file__).resolve().parent.parent
E = lambda s: html.escape(s, quote=True)
PER = {"tr": [
  ("ogrenci", "🎓", "Öğrenciler için", "Sınav takvimi, çalışma süresi ve puan hesapları tek yerde.", [("Sınav Takvimi 2027", "/sinav-takvimi/"), ("Ders Çalışma Merkezi", "/ders-calisma-merkezi/"), ("YKS Puan Hesaplama", "/yks-puan-hesaplama/"), ("Kelime Kartları", "/kelime-kartlari/"), ("Burs ve Staj Fırsatları", "/burs-staj-firsatlari/"), ("Pomodoro", "/pomodoro-odak-saati/")]),
  ("calisan", "💼", "Çalışanlar için", "Maaş, mesai, izin ve kariyer işlerin bir arada.", [("Brütten Nete Maaş", "/brutten-nete-maas-hesaplama/"), ("Mesai ve Vardiya Takvimi", "/mesai-vardiya-takvimi/"), ("Kariyer Merkezi", "/kariyer-merkezi/"), ("Ödeme Takvimi", "/odeme-takvimi/"), ("Resmî Tatiller 2027", "/resmi-tatiller/"), ("e-Devlet Kısayolları", "/e-devlet-kisayollari/")]),
  ("aile", "👨‍👩‍👧", "Aileler için", "Ev, mutfak, bütçe ve ailenin önemli günleri.", [("Aile Takvimi", "/aile-takvimi/"), ("Akıllı Alışveriş Listesi", "/akilli-alisveris-listesi/"), ("Ev Stok ve SKT", "/ev-stok-skt-takibi/"), ("Ev İşleri Çizelgesi", "/ev-isleri-cizelgesi/"), ("Aylık Bütçe Planı", "/aylik-butce-plani/"), ("Haftalık Yemek Planı", "/haftalik-yemek-plani/")]),
  ("ileri", "🌿", "İleri yaştakiler için", "Büyük yazı, sesli okuma ve en sık kullanılan hizmetler.", [("Kolay Kullanım Modu", "/kolay-kullanim/"), ("İlaç Saatleri", "/ilac-saatleri/"), ("Namaz Vakitleri", "/namaz-vakitleri/"), ("Hava Durumu", "/hava-durumu/"), ("e-Devlet Kısayolları", "/e-devlet-kisayollari/"), ("Kesinti Merkezi", "/kesinti-merkezi/")])],
 "en": [
  ("ogrenci", "🎓", "For students", "Study time, grades and exam prep in one place.", [("Study Hub", "/en/study-hub/"), ("GPA Calculator", "/en/gpa-calculator/"), ("Exam Study Planner", "/en/study-planner/"), ("Flashcards", "/en/flashcards/"), ("Class Timetable", "/en/class-timetable/"), ("Practice Question Tracker", "/en/practice-question-tracker/")]),
  ("calisan", "💼", "For working life", "Hours, payments, budget and your job search together.", [("Shift Tracker", "/en/shift-tracker/"), ("Career Hub", "/en/career-hub/"), ("Payment Calendar", "/en/payment-calendar/"), ("Envelope Budget", "/en/envelope-budget/"), ("Subscription Tracker", "/en/subscription-tracker/"), ("Resume Builder", "/en/resume-builder/")]),
  ("aile", "👨‍👩‍👧", "For families", "Home, kitchen, money and the family's important days.", [("Family Calendar", "/en/family-calendar/"), ("Smart Shopping List", "/en/shopping-list/"), ("Pantry Tracker", "/en/pantry-tracker/"), ("Chore Rota", "/en/chore-rota/"), ("Meal Planner", "/en/meal-planner/"), ("Meter Readings", "/en/meter-readings/")]),
  ("ileri", "🌿", "For older users", "Large text, read-aloud and the tools used most.", [("Easy View", "/en/easy-view/"), ("Medication Schedule", "/en/medication-schedule/"), ("My Day", "/en/my-day/"), ("Weather", "/en/weather/"), ("Family Calendar", "/en/family-calendar/"), ("What to Wear", "/en/what-to-wear/")])]}
NEW = {"tr": [("☀️", "Benim Günüm", "/benim-gunum/"), ("🕌", "Namaz Vakitleri", "/namaz-vakitleri/"), ("🧥", "Bugün Ne Giysem?", "/bugun-ne-giysem/"), ("🗓️", "Sınav Takvimi 2027", "/sinav-takvimi/"), ("🚌", "İzmir Canlı Otobüs", "/toplu-tasima/"), ("📅", "Ödeme Takvimi", "/odeme-takvimi/"),
               ("🔁", "Abonelik Takibi", "/abonelik-takibi/"), ("🏛️", "e-Devlet Kısayolları", "/e-devlet-kisayollari/"), ("⚡", "Kesinti Merkezi", "/kesinti-merkezi/"), ("🚗", "Araç Bakım Takibi", "/arac-bakim-takibi/"), ("🏖️", "Resmî Tatiller 2027", "/resmi-tatiller/"), ("🔍", "Kolay Kullanım", "/kolay-kullanim/")],
       "en": [("☀️", "My Day", "/en/my-day/"), ("🧥", "What to Wear", "/en/what-to-wear/"), ("📅", "Payment Calendar", "/en/payment-calendar/"), ("🔁", "Subscription Tracker", "/en/subscription-tracker/"), ("📚", "Study Hub", "/en/study-hub/"), ("🧭", "Career Hub", "/en/career-hub/"),
               ("👨‍👩‍👧", "Family Calendar", "/en/family-calendar/"), ("🥫", "Pantry Tracker", "/en/pantry-tracker/"), ("🚗", "Car Maintenance", "/en/car-maintenance/"), ("💊", "Medication Schedule", "/en/medication-schedule/"), ("🛒", "Shopping List", "/en/shopping-list/"), ("🔍", "Easy View", "/en/easy-view/")]}
T = {"tr": ("Senin için", "Favorilerin ve öne çıkanlar. Bir aracı favorilere eklemek için sayfasındaki ☆ düğmesine bas.", "Kimin için?", "Hayatının bu döneminde en çok işine yarayacak araçlar.", "Yeni eklenenler", "Her gün işine yarayacak yeni araçlar. Kişisel kayıtlar yalnızca cihazında kalır.", "Benim Günüm'ü aç", "Tümünü gör"),
     "en": ("For you", "Your favourites and featured tools. Press ☆ on any tool page to add it.", "Who is it for?", "The tools most useful at this stage of life.", "New", "New tools for every day. Personal entries stay on your device.", "Open My Day", "See all")}



H = {"tr": dict(h1="Hesabın, belgen, günlük işin: kolayı burada", lede="Maaşını ve mağazanın kârını hesapla, PDF düzenle, sınava hazırlan, güncel veriye bak. {} araç ücretsiz ve üyelik istemeden çalışır.", guven=[("circle-check", "Üyelik yok", "Aç ve hemen kullan"), ("device-laptop", "Dosyaların sende", "PDF ve fotoğraflar cihazında işlenir"), ("clock", "Güncel veri", "Kaynağı ve saati yanında yazar"), ("calculator", "Açık hesap", "Formül ve örnek sayfada")], tk=("Sıradaki resmî tatil", "Sıradaki sınav", "/resmi-tatiller/", "/sinav-takvimi/"),
                lab="Araç ara", ph="Araç ara ya da hesabını yaz", go="Ara", pop="Sık kullanılanlar", trl="Yazınca cevabı hemen gör:", tr=[("1500 kdv", "1500 kdv"), ("240'ın %15'i", "240'ın %15'i"), ("100 dolar", "100 dolar")],
                popl=[("Brütten nete maaş", "/brutten-nete-maas-hesaplama/"), ("KDV", "/kdv-hesaplama/"), ("Kredi", "/kredi-hesaplama/"), ("YKS puanı", "/yks-puan-hesaplama/"), ("PDF birleştirme", "/pdf-birlestirme/"), ("Pazaryeri kârı", "/pazaryeri-komisyon-hesaplama/")],
                board="Günün panosu", boardp="Yalnızca güncel veri görünür. Kaynağı ve saati üzerinde yazar.", city="Şehir", hol="/resmi-tatiller/",
                cells=[("gold", "Gram altın", "/altin-fiyatlari/"), ("usd", "Dolar", "/doviz-kuru/"), ("eur", "Euro", "/doviz-kuru/"), ("wx", "Hava", "/hava-durumu/"), ("eq", "Son deprem", "/deprem-takip/")],
                load="Yükleniyor", fav="Favorilerin", favE="Henüz favorin yok. Bir aracın sayfasındaki “☆ Favorilere ekle” düğmesine bas, burada dursun.",
                rec="Son kullandıkların", recE="Kullandığın araçlar burada görünür. Liste yalnızca bu tarayıcıda tutulur.", feat="Öne çıkanlar",
                cat="Neye ihtiyacın var?", catp="On iki kategori. Kartın üzerindeki kısayollar doğrudan aracı açar.", n="{} araç",
                do="Bir işin mi var?", dop="Aracın adını bilmen gerekmez; yapmak istediğini seç."),
     "en": dict(h1="Sums, documents, daily jobs: the easy way is here", lede="Work out a loan or your shop’s profit, edit a PDF, plan your day or check live data. {} tools, free and without an account.", guven=[("circle-check", "No account", "Open a tool and start"), ("device-laptop", "Your files stay with you", "PDFs and photos are processed on your device"), ("clock", "Current data", "Shown with its source and time"), ("calculator", "Open maths", "Formula and example on the page")], tk=("Next public holiday in Türkiye", "Day of the year", "/en/countdown/", "/en/printable-calendar/"),
                lab="Search tools", ph="Search a tool or type a sum", go="Search", pop="Popular", trl="Type and get the answer:", tr=[("1500 vat", "1500 vat"), ("15% of 240", "15% of 240"), ("100 usd", "100 usd")],
                popl=[("Percentage", "/en/percentage-calculator/"), ("VAT", "/en/vat-calculator/"), ("Loan", "/en/loan-calculator/"), ("BMI", "/en/bmi-calculator/"), ("Merge PDF", "/en/merge-pdf/"), ("Marketplace fees", "/en/marketplace-fee-calculator/")],
                board="Today's board", boardp="Only current data appears here, with its source and time.", city="City", hol="/en/countdown/",
                cells=[("gold", "Gold, 1 gram", "/en/gold-prices/"), ("usd", "US dollar", "/en/exchange-rate/"), ("eur", "Euro", "/en/exchange-rate/"), ("wx", "Weather", "/en/weather/"), ("eq", "Latest earthquake", "/en/earthquake-tracker/")],
                load="Loading", fav="Your favourites", favE="No favourites yet. Press “☆ Add to favourites” on any tool page to keep it here.",
                rec="Recently used", recE="Tools you use appear here. The list is kept only in this browser.", feat="Featured",
                cat="What do you need?", catp="Twelve categories. The shortcuts on each card open the tool directly.", n="{} tools",
                do="Got something to do?", dop="You don't need to know the tool's name; pick the job.")}
CATS = [("fin", "/finans-ve-para/", "/en/finance-and-money/"), ("calc", "/hesaplama-araclari/", "/en/calculators/"), ("edu", "/egitim-ve-sinav/", "/en/education-and-exams/"),
        ("pdf", "/dosya-ve-pdf-araclari/", "/en/pdf-and-file-tools/"), ("tech", "/teknoloji-ve-metin-araclari/", "/en/tech-and-text-tools/"), ("life", "/gunluk-yasam-kategori/", "/en/daily-life/"),
        ("tic", "/e-ticaret-araclari/", "/en/ecommerce-tools/"), ("ev", "/ev-ve-mutfak/", "/en/home-and-kitchen/"), ("sag", "/saglik-ve-yasam/", "/en/health-and-wellness/"), ("game", "/oyunlar-ve-eglence/", "/en/games-and-entertainment/"), ("eq", "/afet-ve-deprem/", "/en/disaster-and-earthquake/"),]
PICK = {"tr": {"fin": ["/brutten-nete-maas-hesaplama/", "/kdv-hesaplama/", "/kredi-hesaplama/", "/altin-fiyatlari/"], "calc": ["/yuzde-hesaplama/", "/yas-hesaplama/", "/birim-cevirici/"], "edu": ["/sinav-takvimi/", "/yks-puan-hesaplama/", "/kpss-puan-hesaplama/"],
               "pdf": ["/pdf-birlestirme/", "/pdf-sikistirma/", "/resimden-yaziya-ocr/"], "life": ["/benim-gunum/", "/namaz-vakitleri/", "/hava-durumu/", "/e-devlet-kisayollari/"], "tech": ["/cv-hazirlama/", "/qr-kod-olusturucu/", "/internet-hiz-testi/"], "game": ["/gunun-kelimesi/", "/gunluk-sudoku/", "/ucretsiz-oyunlar/"]},
        "en": {"fin": ["/en/vat-calculator/", "/en/loan-calculator/", "/en/envelope-budget/", "/en/exchange-rate/"], "calc": ["/en/percentage-calculator/", "/en/age-calculator/", "/en/bmi-calculator/"], "edu": ["/en/gpa-calculator/", "/en/study-hub/", "/en/flashcards/"],
               "pdf": ["/en/merge-pdf/", "/en/compress-pdf/", "/en/image-to-text-ocr/"], "life": ["/en/my-day/", "/en/weather/", "/en/family-calendar/", "/en/shopping-list/"], "tech": ["/en/resume-builder/", "/en/qr-code-generator/", "/en/internet-speed-test/"], "game": []}}
DO = {"tr": [("Elime geçecek maaşı öğrenmek", "/brutten-nete-maas-hesaplama/"), ("İşten çıkınca ne alacağımı görmek", "/kidem-tazminati-hesaplama/"), ("Kira artışını hesaplamak", "/kira-artis-hesaplama/"), ("Kredi taksitini bulmak", "/kredi-hesaplama/"),
             ("Belgeyi telefonla taramak", "/belge-tarayici/"), ("Birkaç PDF'i tek dosya yapmak", "/pdf-birlestirme/"), ("Fotoğraftaki yazıyı kopyalamak", "/resimden-yaziya-ocr/"), ("İş başvurusu için CV hazırlamak", "/cv-hazirlama/"),
             ("Sınava kalan günü planlamak", "/sinav-calisma-planlayici/"), ("Faturaları unutmamak", "/odeme-takvimi/"), ("Akşama ne pişireceğime karar vermek", "/bugun-ne-yesem/"), ("Elektrik ya da su kesintisine bakmak", "/kesinti-merkezi/")],
      "en": [("Add or remove VAT from a price", "/en/vat-calculator/"), ("Work out a loan payment", "/en/loan-calculator/"), ("Scan a document with my phone", "/en/document-scanner/"), ("Join several PDFs into one", "/en/merge-pdf/"),
             ("Copy text out of a photo", "/en/image-to-text-ocr/"), ("Write a resume", "/en/resume-builder/"), ("Plan the days before an exam", "/en/study-planner/"), ("Remember when bills are due", "/en/payment-calendar/"),
             ("Plan this week's meals", "/en/meal-planner/"), ("Decide what to wear today", "/en/what-to-wear/"), ("Remove a photo background", "/en/background-remover/")]}
CMS = {}
try:
    CMS = json.loads((ROOT / "data" / "cms.json").read_text(encoding="utf-8"))
except Exception:
    pass
OV = {c["path"]: c for c in CMS.get("categories", []) if isinstance(c, dict) and "path" in c}
exists = lambda u: (ROOT / u.strip("/") / "index.html").exists()
SRC = (ROOT / "scripts" / "category_showcase.py").read_text(encoding="utf-8")
_ns = {}; exec(SRC[SRC.index("ART = {"):SRC.index("SPOT = {")], _ns); ART = _ns["ART"]


def h1of(u):
    s = (ROOT / u.strip("/") / "index.html").read_text(encoding="utf-8")
    return html.unescape(re.sub(r"<[^>]+>", "", re.search(r"<h1[^>]*>(.*?)</h1>", s, re.S).group(1))).strip()


def cards_of(u):
    s = (ROOT / u.strip("/") / "index.html").read_text(encoding="utf-8")
    return [(h, html.unescape(re.sub(r"<[^>]+>", "", re.sub(r'<span class="tc-badge.*?</span>', "", t))).strip()) for h, t in re.findall(r'<a class="tool-card" href="([^"]+)">.*?<b>(.*?)</b>', s, re.S)]


def total(l):
    return len({h for _, a, b in CATS if exists(a if l == "tr" else b) for h, _ in cards_of(a if l == "tr" else b)})


def hero(l):
    t = H[l]; n = total(l)
    cells = "".join(f'<div class="bd-c" id="bd-{k}" data-state="load"><a href="{u}"><span class="bd-n">{E(nm)}</span><b class="bd-v">—</b><span class="bd-s">{t["load"]}</span><span class="bd-t">&nbsp;</span></a>'
                    + (f'<label class="bd-cl"><span class="sr-only">{t["city"]}</span><select id="bd-city"></select></label>' if k == "wx" else "") + "</div>" for k, nm, u in t["cells"])
    IC = json.loads((ROOT / "scripts/icons-map.json").read_text(encoding="utf-8")); ico = lambda x: f'<svg class="ki" aria-hidden="true"><use href="/brand/icons.svg?v=2#{x}"/></svg>'
    a, b, ua, ub = t["tk"]
    yaprak = (f'<aside class="yp" aria-label="{"Bugün" if l == "tr" else "Today"}"><p class="yp-ay"><i></i><i></i><span id="yp-ay">&nbsp;</span></p><p class="yp-g"><b id="yp-g">&nbsp;</b><span id="yp-h">&nbsp;</span></p>'
              f'<a href="{ua}" class="yp-s"><small>{E(a)}</small><span id="cal-next">&nbsp;</span></a><a href="{ub}" class="yp-s"><small>{E(b)}</small><span id="yp-2">&nbsp;</span></a></aside>')
    return (f'<!--hero--><section class="cal-hero kh"><div class="wrap kh-in"><div class="kh-l"><h1 class="cal-title">{E(t["h1"])}</h1><p class="cal-lede">{E(t["lede"].format(n))}</p>'
            f'<div class="kh-s"><div class="search-row" role="search">{ico("search")}<label class="sr-only" for="home-q">{t["lab"]}</label><input id="home-q" type="text" placeholder="{E(t["ph"])}" autocomplete="off" enterkeyhint="search"><button class="search-go">{t["go"]}</button></div></div>'
            f'<p class="kh-try"><span>{t["trl"]}</span>' + "".join(f'<button type="button" data-try="{E(v)}">{E(x)}</button>' for x, v in t["tr"]) + "</p>"
            f'<nav class="cal-popular" aria-label="{t["pop"]}"><span>{t["pop"]}</span>' + "".join(f'<a href="{u}">{E(x)}</a>' for x, u in t["popl"]) + f"</nav></div>{yaprak}</div>"
            f'<div class="wrap bd-wrap"><section class="bd" aria-labelledby="bd-h"><div class="bd-head"><h2 id="bd-h">{E(t["board"])}</h2><p>{E(t["boardp"])}</p></div><div class="bd-row">{cells}</div></section></div></section>'
            f'<div class="wrap"><ul class="gv">' + "".join(f'<li>{ico(i)}<span><b>{E(x)}</b><small>{E(y)}</small></span></li>' for i, x, y in t["guven"]) + '</ul></div><!--/hero-->')


def mosaic(l):
    t = H[l]; items = []
    for i, (k, a, b) in enumerate(CATS):
        u = a if l == "tr" else b
        if not exists(u):
            continue
        ov = OV.get(u, {})
        if ov.get("hidden"):
            continue
        cards = cards_of(u); names = dict(cards)
        picks = [p for p in PICK[l].get(k, []) if p in names] or [h for h, _ in cards[:3]]
        big = k in ("fin", "life"); small = k in ("eq", "air", "news", "space")
        li = "".join(f'<li><a href="{p}">{E(re.sub(chr(32)+"[(].*", "", names[p]))}</a></li>' for p in picks[:4 if big else 3])
        items.append((ov.get("ord") or 100 + i, f'<section class="hm hm-{k} {"hm-big" if big else "hm-sm" if small else "hm-md"}"><svg class="cs-art" viewBox="0 0 320 220" aria-hidden="true" focusable="false">{ART[k]}</svg>'
                     f'<h3><a href="{u}">{E(h1of(u))}</a></h3><p class="hm-n">{t["n"].format(len(cards)) if len(cards) > 1 or l == "tr" else "1 tool"}</p><ul>{li}</ul></section>'))
    items.sort(key=lambda x: x[0])
    return (f'<div class="home-section hm-sec"><section class="sec-head"><div><h2>{E(t["cat"])}</h2><p>{E(t["catp"])}</p></div></section><div class="hm-grid">' + "".join(x for _, x in items) + "</div></div>")


LAZY = ('<!--lz--><script>(function(){var q=[],on=false,z=document.querySelector(".home-live");if(!z||!("IntersectionObserver" in window))return;'
        'function w(o,k){if(!o||!o[k])return;var f=o[k];o[k]=function(){var a=arguments,t=this;if(on)return f.apply(t,a);q.push(function(){f.apply(t,a)})}}'
        'w(window.kivFreshness,"watch");w(window.kivLive,"watchNoaa");w(window.kivCrypto,"mount");'
        'function go(){if(on)return;on=true;io.disconnect();q.forEach(function(f){try{f()}catch(e){}})}'
        'var io=new IntersectionObserver(function(e){if(e.some(function(x){return x.isIntersecting}))go()},{rootMargin:"900px 0px"});io.observe(z);'
        'addEventListener("scroll",function(){if(z.getBoundingClientRect().top<innerHeight+900)go()},{passive:true});addEventListener("load",function(){setTimeout(go,5000)})})();</script><!--/lz-->\n')


def promo(l):
    """Panelden yönetilen ana sayfa vitrini; kapalıysa hiç yer kaplamaz."""
    c = (CMS.get("showcase") or {}).get(l) or {}; cut = lambda v, n: re.sub(r"\s+", " ", str(v or "")).strip()[:n]
    if not c.get("on") or not cut(c.get("title"), 80):
        return ""
    link = c.get("link") if re.match(r"^(/([a-z0-9-]+/)*|https://[^\s\"'<>\\]{3,300})$", str(c.get("link") or "")) else ""
    img = c.get("image") if re.match(r"^[a-z0-9-]+\.(png|jpg|webp|avif)$", str(c.get("image") or "")) and (ROOT / "media" / c["image"]).exists() else ""
    return (f'<section class="home-section pv{" pv-img" if img else ""}"><div><h2>{E(cut(c["title"], 80))}</h2><p>{E(cut(c.get("text"), 260))}</p>' + (f'<a class="pv-b" href="{E(link)}">{E(cut(c.get("button"), 30) or ("İncele" if l == "tr" else "Open"))}</a>' if link else "")
            + "</div>" + (f'<img src="/media/{img}" alt="" loading="lazy" decoding="async">' if img else "") + "</section>")


def block(l):
    t = T[l]; h = H[l]
    you = (f'<div class="home-section hs-you" id="hs-you"><section class="sec-head"><div><h2>{t[0]}</h2></div><a class="hs-cta" href="{"/benim-gunum/" if l == "tr" else "/en/my-day/"}">{t[6]}</a></section><div class="hs-you-g">'
           f'<section><h3>{h["fav"]}</h3><div class="hs-favs" id="hs-favs"></div><p class="note" id="hs-fav-empty">{h["favE"]}</p></section>'
           f'<section><h3>{h["rec"]}</h3><div class="hs-favs" id="hs-recent"></div><p class="note" id="hs-recent-empty">{h["recE"]}</p></section>'
           f'<section hidden><h3>{h["feat"]}</h3><div id="kv-featured" class="hs-favs"></div></section></div></div>')
    todo = (f'<div class="home-section hd-sec"><section class="sec-head"><div><h2>{E(h["do"])}</h2><p>{E(h["dop"])}</p></div></section><ul class="hd-list">'
            + "".join(f'<li><a href="{u}">{E(x)}</a></li>' for x, u in DO[l] if exists(u)) + "</ul></div>")
    per = (f'<div class="home-section hs-per"><section class="sec-head"><div><h2>{t[2]}</h2><p>{t[3]}</p></div></section><div class="hs-per-grid">'
           + "".join(f'<section class="hs-p p-{k}"><span class="hs-p-ic" aria-hidden="true">{ic}</span><h3>{E(hh)}</h3><p>{E(d)}</p><ul>' + "".join(f'<li><a href="{u}">{E(n)}</a></li>' for n, u in links) + "</ul></section>" for k, ic, hh, d, links in PER[l]) + "</div></div>")
    new = (f'<div class="home-section hs-new"><section class="sec-head"><div><h2>{t[4]}</h2><p>{t[5]}</p></div></section><div class="hs-new-row">'
           + "".join(f'<a class="hs-n" href="{u}"><span aria-hidden="true">{ic}</span>{E(n)}</a>' for ic, n, u in NEW[l]) + "</div></div>")
    return "<!--hs-->" + promo(l) + you + mosaic(l) + todo + per + new + "<!--/hs-->"


for rel, l in (("index.html", "tr"), ("en/index.html", "en")):
    f = ROOT / rel; s = f.read_text(encoding="utf-8")
    s = re.sub(r"<!--hs-->.*?<!--/hs-->", "", s, flags=re.S)
    if "<!--hero-->" in s:
        s = re.sub(r"<!--hero-->.*?<!--/hero-->", lambda m: hero(l), s, count=1, flags=re.S)
    else:
        s, n = re.subn(r'<section class="cal-hero">.*?</section>\s*<script>.*?</script>', lambda m: hero(l), s, count=1, flags=re.S); assert n == 1
    # hava kartı: sabit şehir yerine kullanıcının seçtiği şehir, panoyla ortak istek
    s = re.sub(r"fetch\('https://api\.met\.no/weatherapi/locationforecast/2\.0/compact\?lat=[\d.]+&lon=[\d.]+',\{cache:'no-store'\}\)\s*\.then\(function\(r\)\{[^\n]*\n?", "window.KVHome.weather()\n", s)
    s = re.sub(r"'<p class=\"note\">[A-Za-zıİşŞ]+ · MET Norway'", "'<p class=\"note\">'+window.KVHome.city()[0]+' · MET Norway'", s)
    s = re.sub(r'<script src="/(?:kiv-home|kiv-source)\.js[^"]*"></script>\n?', "", s)
    s = s.replace('<script src="/kiv-freshness.js', '<script src="/kiv-source.js?v=20270101"></script>\n<script src="/kiv-home.js?v=20270101"></script>\n<script src="/kiv-freshness.js', 1)
    # aşağıdaki canlı kartlar, görünmeye yaklaşınca veri indirir (pano verisi hemen yüklenir)
    s = re.sub(r"<!--lz-->.*?<!--/lz-->\n?", "", s, flags=re.S)
    s = re.sub(r'(<script src="/kiv-live-sources\.js[^"]*"></script>\n)', lambda m: m[1] + LAZY, s, count=1)
    if l == "tr" and "archivo-latin-ext.woff2\" as" not in s:   # Türkçe harfler ilk boyamada hazır olsun
        s = s.replace('<link rel="preload" href="/fonts/archivo-latin.woff2"', '<link rel="preload" href="/fonts/archivo-latin-ext.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/fonts/archivo-latin.woff2"', 1)
    # menüdeki "tüm araçlar (N)" ve açıklamadaki yaklaşık sayı gerçek sayıyla eşitlenir
    k = total(l) // 10 * 10
    suf = {0: "den", 1: "dan", 2: "den", 3: "dan", 4: "tan", 5: "den", 6: "tan", 7: "ten", 8: "den", 9: "dan"}[k // 10 % 10]
    s = re.sub(r"(?:Yaklaşık \d+|\d+'[dt][ae]n fazla) ücretsiz araç", f"{k}'{suf} fazla ücretsiz araç", s)
    s = re.sub(r"More than \d+ free online tools", f"More than {k} free online tools", s)
    anchor = '<div class="home-section home-explore">'
    assert anchor in s, rel
    s = s.replace(anchor, block(l) + anchor, 1)
    f.write_text(s, encoding="utf-8")
print("home_showcase: 2 ana sayfa ·", total("tr"), "TR ·", total("en"), "EN araç")
