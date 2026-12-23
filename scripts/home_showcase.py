#!/usr/bin/env python3
"""Ana sayfaya kişisel alan (favoriler + öne çıkanlar), kitleye göre vitrinler ve yeni eklenenler bölümlerini ekler.
Tekrar çalıştırılabilir (işaretler arasını yeniden yazar)."""
import html, pathlib, re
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


def block(l):
    t = T[l]
    fav = (f'<div class="home-section hs-you" id="hs-you" hidden><section class="sec-head"><div><h2>{t[0]}</h2><p>{t[1]}</p></div><a class="hs-cta" href="{"/benim-gunum/" if l == "tr" else "/en/my-day/"}">{t[6]} →</a></section>'
           f'<div class="hs-favs" id="hs-favs"></div><div id="kv-featured" class="hs-favs" hidden></div></div>')
    per = (f'<div class="home-section hs-per"><section class="sec-head"><div><h2>{t[2]}</h2><p>{t[3]}</p></div></section><div class="hs-per-grid">'
           + "".join(f'<section class="hs-p p-{k}"><span class="hs-p-ic" aria-hidden="true">{ic}</span><h3>{E(h)}</h3><p>{E(d)}</p><ul>' + "".join(f'<li><a href="{u}">{E(n)}</a></li>' for n, u in links) + "</ul></section>" for k, ic, h, d, links in PER[l]) + "</div></div>")
    new = (f'<div class="home-section hs-new"><section class="sec-head"><div><h2>{t[4]}</h2><p>{t[5]}</p></div></section><div class="hs-new-row">'
           + "".join(f'<a class="hs-n" href="{u}"><span aria-hidden="true">{ic}</span>{E(n)}</a>' for ic, n, u in NEW[l]) + "</div></div>")
    script = ('<script>(function(){try{var f=JSON.parse(localStorage.getItem("kv_favs_v1")||"[]");if(!f.length)return;var b=document.getElementById("hs-favs");'
              'f.slice(0,12).forEach(function(x){if(!/^\\/[a-z0-9\\-\\/]*$/i.test(x.u))return;var a=document.createElement("a");a.href=x.u;a.textContent="★ "+x.t;b.appendChild(a)});document.getElementById("hs-you").hidden=false}catch(e){}'
              'document.addEventListener("kv-featured",function(e){var z=document.getElementById("kv-featured");(e.detail||[]).forEach(function(u){var a=document.querySelector(\'a[href="\'+u+\'"]\');var x=document.createElement("a");x.href=u;x.textContent=a?a.textContent.trim():u;z.appendChild(x)});z.hidden=false;document.getElementById("hs-you").hidden=false})})();</script>')
    return "<!--hs-->" + fav + new + per + script + "<!--/hs-->"


for rel, l in (("index.html", "tr"), ("en/index.html", "en")):
    f = ROOT / rel; s = f.read_text(encoding="utf-8")
    s = re.sub(r"<!--hs-->.*?<!--/hs-->", "", s, flags=re.S)
    anchor = '<div class="home-section home-explore">'
    assert anchor in s, rel
    s = s.replace(anchor, block(l) + anchor, 1)
    f.write_text(s, encoding="utf-8")
print("home_showcase: 2 ana sayfa")
