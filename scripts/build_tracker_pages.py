#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build the 4 new tracker content pages (TR+EN) using the site's own
header/footer generator, so nav/footer stay perfectly in sync with the
rest of the site. Run from the repo root."""
import os

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(REPO)

lines = open("/tmp/kiv-prototype-v2/build_pages.py", encoding="utf-8").read().splitlines(keepends=True)
src = "".join(lines[0:214]) + "".join(lines[316:365])
ns = {}
exec(compile(src, "assembled.py", "exec"), ns)
header_html, footer_html, head_html = ns["header_html"], ns["footer_html"], ns["head_html"]


def write_page(path, head, header, body_inner, footer, scripts_extra):
    # head_html() ends with "...</head>\n<body>" already; make sure /style.css
    # (which holds .wrap/.box/.sec-head/.faq/.fx-row etc — the layout classes
    # this page relies on) loads before kiv-system.css, same as every other
    # content page on the site.
    head = head.replace(
        '<link rel="stylesheet" href="/kiv-system.css?v=2026-12-16">',
        '<link rel="stylesheet" href="/style.css?v=2026-12-16">\n<link rel="stylesheet" href="/kiv-system.css?v=2026-12-16">',
    )
    full = f'''{head}
{header}
{body_inner}
{footer}
<script src="/kiv-nav.js"></script>
<script src="/kiv-search.js"></script>
<script src="/kiv-freshness.js"></script>
{scripts_extra}
</body>
</html>'''
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(full)
    print("wrote", path)


# ---------- 1. Deprem Takip Merkezi ----------
head_tr = head_html(
    "Deprem Takip Merkezi – Türkiye ve Dünya Son Depremler",
    "AFAD ve USGS'in resmi verisiyle Türkiye ve dünya genelindeki son depremleri büyüklük, derinlik, il/ilçe ve zamanla görün.",
    "https://kolayivar.github.io/deprem-takip/",
    [("tr", "https://kolayivar.github.io/deprem-takip/"), ("en", "https://kolayivar.github.io/en/earthquake-tracker/"), ("x-default", "https://kolayivar.github.io/deprem-takip/")],
    "tr", breadcrumb="Deprem Takip Merkezi")
head_tr = head_tr.replace("</head>", '''<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebApplication","name":"Deprem Takip Merkezi","url":"https://kolayivar.github.io/deprem-takip/","description":"AFAD ve USGS verisiyle son depremleri takip edin.","applicationCategory":"UtilitiesApplication","operatingSystem":"Any","inLanguage":"tr","offers":{"@type":"Offer","price":"0","priceCurrency":"TRY"}}</script><script type="application/ld+json">{"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":"Bu sayfadaki depremler ne kadar günceldir?","acceptedAnswer":{"@type":"Answer","text":"Türkiye verisi AFAD'ın resmi servisinden, dünya verisi USGS'ten saatte bir güncellenir. Son güncelleme zamanı sayfada gösterilir."}},{"@type":"Question","name":"Bu sayfa deprem tahmini yapıyor mu?","acceptedAnswer":{"@type":"Answer","text":"Hayır. Bu sayfa yalnızca ölçülmüş, gerçekleşmiş depremleri gösterir; deprem tahmini veya bilimsel risk değerlendirmesi yapmaz."}}]}</script><script type="application/ld+json">{"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Ana sayfa","item":"https://kolayivar.github.io/"},{"@type":"ListItem","position":2,"name":"Deprem Takip Merkezi","item":"https://kolayivar.github.io/deprem-takip/"}]}</script>\n</head>''')

body_tr = '''<div class="wrap">
<section class="sec-head"><div><span class="sec-eyebrow">🌍 Afet ve Deprem</span><h1>Deprem Takip Merkezi</h1><p>Türkiye ve dünya genelindeki <b>ölçülmüş</b> son depremleri AFAD ve USGS'in resmi verisiyle görün. Bu sayfa bir deprem tahmini değildir.</p></div></section>
<div class="box" id="eq-summary"><p class="note">Yükleniyor…</p></div>
<div class="box">
<div class="row" style="gap:10px;flex-wrap:wrap;margin-bottom:12px">
<label>Minimum büyüklük <select id="eq-minmag"><option value="0">Tümü</option><option value="2">2.0+</option><option value="3" selected>3.0+</option><option value="4">4.0+</option><option value="5">5.0+</option></select></label>
<input id="eq-search" type="text" placeholder="İl veya ilçe ara (örn. İstanbul)" style="flex:1;min-width:180px;padding:8px 12px;border-radius:10px;border:1px solid var(--line);background:var(--card-soft);color:var(--text)">
</div>
<div id="eq-map" style="height:360px;border-radius:14px;overflow:hidden;margin-bottom:14px"></div>
<div id="eq-list"><p class="note">Depremler yükleniyor…</p></div>
</div>
<article><h2>Bu veriler nereden geliyor?</h2><p>Türkiye depremleri <b>AFAD Deprem Dairesi Başkanlığı</b>'nın resmi servisinden, dünya genelindeki depremler ise <b>USGS Earthquake Hazards Program</b>'dan (ABD Jeoloji Araştırmaları Kurumu, kamu malı veri) alınır. Veriler saatte bir güncellenir.</p>
<p class="note">Bu sayfa yalnızca ölçülmüş, gerçekleşmiş depremleri gösterir. Deprem tahmini, kesin tehlike öngörüsü veya bilimsel dayanağı olmayan risk uyarısı içermez.</p></article>
<section class="faq"><h2>Sıkça Sorulan Sorular</h2><details><summary>Bu sayfadaki depremler ne kadar günceldir?</summary><p>Türkiye verisi AFAD'ın resmi servisinden, dünya verisi USGS'ten saatte bir güncellenir.</p></details><details><summary>Bu sayfa deprem tahmini yapıyor mu?</summary><p>Hayır. Yalnızca ölçülmüş, gerçekleşmiş depremleri gösterir.</p></details></section>
</div>'''

scripts_tr = '''<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<script src="/deprem-takip/app.js"></script>'''

write_page("deprem-takip/index.html", head_tr, header_html("tr", "/en/earthquake-tracker/"), body_tr, footer_html("tr", "/en/earthquake-tracker/"), scripts_tr)

# ---------- 1b. Earthquake Tracker (EN) ----------
head_en = head_html(
    "Earthquake Tracker – Recent Earthquakes in Türkiye and Worldwide",
    "See recent, measured earthquakes in Türkiye and worldwide from official AFAD and USGS data — magnitude, depth, location and time.",
    "https://kolayivar.github.io/en/earthquake-tracker/",
    [("en", "https://kolayivar.github.io/en/earthquake-tracker/"), ("tr", "https://kolayivar.github.io/deprem-takip/"), ("x-default", "https://kolayivar.github.io/en/earthquake-tracker/")],
    "en", breadcrumb="Earthquake Tracker")
head_en = head_en.replace("</head>", '''<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebApplication","name":"Earthquake Tracker","url":"https://kolayivar.github.io/en/earthquake-tracker/","description":"Track recent earthquakes with AFAD and USGS data.","applicationCategory":"UtilitiesApplication","operatingSystem":"Any","inLanguage":"en","offers":{"@type":"Offer","price":"0","priceCurrency":"USD"}}</script><script type="application/ld+json">{"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":"How current is this earthquake data?","acceptedAnswer":{"@type":"Answer","text":"Türkiye data comes from AFAD's official service, world data from USGS, both updated hourly. The last update time is shown on the page."}},{"@type":"Question","name":"Does this page predict earthquakes?","acceptedAnswer":{"@type":"Answer","text":"No. This page only shows measured, already-occurred earthquakes; it does not predict earthquakes or provide scientific hazard assessments."}}]}</script><script type="application/ld+json">{"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":"https://kolayivar.github.io/en/"},{"@type":"ListItem","position":2,"name":"Earthquake Tracker","item":"https://kolayivar.github.io/en/earthquake-tracker/"}]}</script>\n</head>''')

body_en = '''<div class="wrap">
<section class="sec-head"><div><span class="sec-eyebrow">🌍 Disaster &amp; Earthquake</span><h1>Earthquake Tracker</h1><p>See recent, <b>measured</b> earthquakes in Türkiye and worldwide from official AFAD and USGS data. This page is not an earthquake prediction.</p></div></section>
<div class="box" id="eq-summary"><p class="note">Loading…</p></div>
<div class="box">
<div class="row" style="gap:10px;flex-wrap:wrap;margin-bottom:12px">
<label>Minimum magnitude <select id="eq-minmag"><option value="0">All</option><option value="2">2.0+</option><option value="3" selected>3.0+</option><option value="4">4.0+</option><option value="5">5.0+</option></select></label>
<input id="eq-search" type="text" placeholder="Search province/place (e.g. Istanbul)" style="flex:1;min-width:180px;padding:8px 12px;border-radius:10px;border:1px solid var(--line);background:var(--card-soft);color:var(--text)">
</div>
<div id="eq-map" style="height:360px;border-radius:14px;overflow:hidden;margin-bottom:14px"></div>
<div id="eq-list"><p class="note">Loading earthquakes…</p></div>
</div>
<article><h2>Where does this data come from?</h2><p>Earthquakes in Türkiye come from <b>AFAD</b> (Turkish Disaster and Emergency Management Presidency)'s official service; worldwide earthquakes come from the <b>USGS Earthquake Hazards Program</b> (U.S. Geological Survey, public-domain data). Data refreshes hourly.</p>
<p class="note">This page only shows measured, already-occurred earthquakes. It does not predict earthquakes or provide scientific hazard assessments.</p></article>
<section class="faq"><h2>Frequently Asked Questions</h2><details><summary>How current is this earthquake data?</summary><p>Türkiye data comes from AFAD, world data from USGS, both updated hourly.</p></details><details><summary>Does this page predict earthquakes?</summary><p>No. It only shows measured, already-occurred earthquakes.</p></details></section>
</div>'''

scripts_en = '''<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<script src="/deprem-takip/app.en.js"></script>'''

write_page("en/earthquake-tracker/index.html", head_en, header_html("en", "/deprem-takip/"), body_en, footer_html("en", "/deprem-takip/"), scripts_en)

# ---------- 3. Dünya Gündemi ve Haber Radarı ----------
head_news_tr = head_html(
    "Dünya Gündemi ve Haber Radarı – Türkiye ve Dünya Gündemi",
    "GDELT açık veri projesinden Türkiye ve dünya gündemindeki güncel haber başlıklarını, konu yoğunluğunu ve kategorilere göre gündemi takip edin.",
    "https://kolayivar.github.io/dunya-gundemi/",
    [("tr", "https://kolayivar.github.io/dunya-gundemi/"), ("en", "https://kolayivar.github.io/en/world-news/"), ("x-default", "https://kolayivar.github.io/dunya-gundemi/")],
    "tr", breadcrumb="Dünya Gündemi ve Haber Radarı")
body_news_tr = '''<div class="wrap">
<section class="sec-head"><div><span class="sec-eyebrow">📰 Dünya Gündemi</span><h1>Dünya Gündemi ve Haber Radarı</h1><p>GDELT açık veri projesinden Türkiye ve dünya gündemindeki güncel haber başlıklarını kategorilere göre takip edin. Haber metinleri kopyalanmaz; her başlık orijinal yayıncıya bağlanır.</p></div></section>
<div id="news-meta" class="box"><p class="note">Yükleniyor…</p></div>
<div class="row" id="news-tabs" style="gap:8px;flex-wrap:wrap;margin:14px 0"></div>
<div id="news-list"></div>
<section class="faq"><h2>Sıkça Sorulan Sorular</h2><details><summary>Haberlerin tam metnini burada okuyabilir miyim?</summary><p>Hayır. Telif haklarına uymak için yalnızca başlık ve kısa bilgiler gösterilir; tam haberi okumak için yayıncının orijinal sayfasına yönlendirilirsiniz.</p></details><details><summary>Bu veriler ne sıklıkla güncellenir?</summary><p>GDELT'ten saatlik olarak güncellenir.</p></details></section>
</div>'''
write_page("dunya-gundemi/index.html", head_news_tr, header_html("tr", "/en/world-news/"), body_news_tr, footer_html("tr", "/en/world-news/"),
           '<script src="/dunya-gundemi/app.js"></script>')

head_news_en = head_html(
    "World News & Agenda Radar – Türkiye and World Headlines",
    "Track current Türkiye and world news headlines and topic volume by category, from the open GDELT Project.",
    "https://kolayivar.github.io/en/world-news/",
    [("en", "https://kolayivar.github.io/en/world-news/"), ("tr", "https://kolayivar.github.io/dunya-gundemi/"), ("x-default", "https://kolayivar.github.io/en/world-news/")],
    "en", breadcrumb="World News & Agenda Radar")
body_news_en = '''<div class="wrap">
<section class="sec-head"><div><span class="sec-eyebrow">📰 World Agenda</span><h1>World News &amp; Agenda Radar</h1><p>Track current Türkiye and world news headlines by category from the open GDELT Project. Article text is never copied; each headline links to the original publisher.</p></div></section>
<div id="news-meta" class="box"><p class="note">Loading…</p></div>
<div class="row" id="news-tabs" style="gap:8px;flex-wrap:wrap;margin:14px 0"></div>
<div id="news-list"></div>
<section class="faq"><h2>Frequently Asked Questions</h2><details><summary>Can I read the full article here?</summary><p>No. Only the headline and short metadata are shown, out of copyright respect; you're linked to the original publisher to read the full piece.</p></details><details><summary>How often is this updated?</summary><p>Hourly, from GDELT.</p></details></section>
</div>'''
write_page("en/world-news/index.html", head_news_en, header_html("en", "/dunya-gundemi/"), body_news_en, footer_html("en", "/dunya-gundemi/"),
           '<script src="/dunya-gundemi/app.en.js"></script>')

# ---------- 4. Uzay Havası ve Kuzey Işıkları Merkezi ----------
head_sw_tr = head_html(
    "Uzay Havası ve Kuzey Işıkları Merkezi – Güncel Kp İndeksi",
    "NOAA'nın resmi uzay havası verisiyle güncel Kp indeksi, jeomanyetik uyarılar ve kuzey ışığı tahmin haritasını görün.",
    "https://kolayivar.github.io/uzay-havasi/",
    [("tr", "https://kolayivar.github.io/uzay-havasi/"), ("en", "https://kolayivar.github.io/en/space-weather/"), ("x-default", "https://kolayivar.github.io/uzay-havasi/")],
    "tr", breadcrumb="Uzay Havası ve Kuzey Işıkları Merkezi")
body_sw_tr = '''<div class="wrap">
<section class="sec-head"><div><span class="sec-eyebrow">🌌 Uzay ve Bilim</span><h1>Uzay Havası ve Kuzey Işıkları Merkezi</h1><p>NOAA Uzay Havası Tahmin Merkezi'nin resmi verisiyle güncel Kp indeksi, jeomanyetik durum ve kuzey ışığı tahmin haritasını görün.</p></div></section>
<div id="sw-box" class="box"><p class="note">Yükleniyor…</p></div>
<article><h2>Kuzey ışıkları ne zaman görülür?</h2><p>Bu sayfa yalnızca NOAA'nın resmi tahmin haritasını gösterir. Kuzey ışıklarının kesin olarak nerede ve ne zaman görüleceğine dair garanti verilemez; harita olasılık tahminidir.</p></article>
</div>'''
write_page("uzay-havasi/index.html", head_sw_tr, header_html("tr", "/en/space-weather/"), body_sw_tr, footer_html("tr", "/en/space-weather/"),
           '<script src="/uzay-havasi/app.js"></script>')

head_sw_en = head_html(
    "Space Weather & Aurora Tracker – Current Kp Index",
    "See the current Kp index, geomagnetic alerts and aurora forecast map from NOAA's official space weather data.",
    "https://kolayivar.github.io/en/space-weather/",
    [("en", "https://kolayivar.github.io/en/space-weather/"), ("tr", "https://kolayivar.github.io/uzay-havasi/"), ("x-default", "https://kolayivar.github.io/en/space-weather/")],
    "en", breadcrumb="Space Weather & Aurora Tracker")
body_sw_en = '''<div class="wrap">
<section class="sec-head"><div><span class="sec-eyebrow">🌌 Space &amp; Science</span><h1>Space Weather &amp; Aurora Tracker</h1><p>See the current Kp index, geomagnetic status and aurora forecast map from NOAA's official Space Weather Prediction Center data.</p></div></section>
<div id="sw-box" class="box"><p class="note">Loading…</p></div>
<article><h2>When will the aurora be visible?</h2><p>This page only shows NOAA's own official forecast map. Exact aurora visibility by place and time cannot be guaranteed; the map is a probability forecast.</p></article>
</div>'''
write_page("en/space-weather/index.html", head_sw_en, header_html("en", "/uzay-havasi/"), body_sw_en, footer_html("en", "/uzay-havasi/"),
           '<script src="/uzay-havasi/app.en.js"></script>')

# ---------- 5. Hava Kalitesi Takip Merkezi (araştırma aşamasında) ----------
head_aq_tr = head_html(
    "Hava Kalitesi Takip Merkezi – Yakında",
    "Şehrinizin hava kalitesini (PM2.5, PM10, ozon) gösterecek merkez; güvenilir, anahtarsız ve ticari kullanıma açık bir veri kaynağı araştırması sürüyor.",
    "https://kolayivar.github.io/hava-kalitesi/",
    [("tr", "https://kolayivar.github.io/hava-kalitesi/"), ("en", "https://kolayivar.github.io/en/air-quality/"), ("x-default", "https://kolayivar.github.io/hava-kalitesi/")],
    "tr", breadcrumb="Hava Kalitesi Takip Merkezi")
body_aq_tr = '''<div class="wrap">
<section class="sec-head"><div><span class="sec-eyebrow">🌬️ Çevre ve Hava Kalitesi</span><h1>Hava Kalitesi Takip Merkezi</h1><p>Bu merkez yakında şehrinizin PM2.5, PM10, ozon ve diğer hava kalitesi ölçümlerini gösterecek.</p></div></section>
<div class="box"><p class="note"><b>Bu özellik henüz yayında değil.</b> Güvenilir, anahtarsız/kayıtsız ve ticari kullanıma açık, lisansı net bir hava kalitesi veri kaynağı araştırması devam ediyor. Bulana kadar sahte veya tahmini bir ölçüm göstermiyoruz. Bu sayfayı takip edebilirsiniz; kaynak bulunduğunda gerçek verilerle güncellenecektir.</p></div>
</div>'''
write_page("hava-kalitesi/index.html", head_aq_tr, header_html("tr", "/en/air-quality/"), body_aq_tr, footer_html("tr", "/en/air-quality/"), "")

head_aq_en = head_html(
    "Air Quality Tracker – Coming Soon",
    "A center to show your city's air quality (PM2.5, PM10, ozone); we're researching a reliable, keyless, commercial-use-licensed data source.",
    "https://kolayivar.github.io/en/air-quality/",
    [("en", "https://kolayivar.github.io/en/air-quality/"), ("tr", "https://kolayivar.github.io/hava-kalitesi/"), ("x-default", "https://kolayivar.github.io/en/air-quality/")],
    "en", breadcrumb="Air Quality Tracker")
body_aq_en = '''<div class="wrap">
<section class="sec-head"><div><span class="sec-eyebrow">🌬️ Environment &amp; Air Quality</span><h1>Air Quality Tracker</h1><p>This center will soon show your city's PM2.5, PM10, ozone and other air quality measurements.</p></div></section>
<div class="box"><p class="note"><b>This feature is not live yet.</b> We're researching a reliable, keyless/registration-free, commercial-use-licensed air quality data source. We never show fabricated or estimated measurements. Check back — this page will update with real data once a source is found.</p></div>
</div>'''
write_page("en/air-quality/index.html", head_aq_en, header_html("en", "/hava-kalitesi/"), body_aq_en, footer_html("en", "/hava-kalitesi/"), "")

print("Hava Kalitesi (araştırma aşaması) sayfaları yazıldı.")
print("Dünya Gündemi ve Uzay Havası sayfaları yazıldı.")
print("Deprem sayfaları (TR+EN) yazıldı.")
