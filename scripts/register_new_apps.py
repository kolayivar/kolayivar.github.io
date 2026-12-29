#!/usr/bin/env python3
"""Yeni uygulamaları tüm sayfaların menüsüne, arama verisine ve site haritasına ekler (tekrar çalıştırılabilir)."""
import glob, json, os, re
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
NEW=[  # (anchor href, new href, title, desc, lang)
 ("/kpss-puan-hesaplama/","/kpss-onlisans-puan-hesaplama/","KPSS Önlisans Puan Hesaplama (P93)","KPSS önlisans doğru ve yanlış sayılarını gir; netini ve tahmini P93 puan aralığını gör.","tr"),
 ("/deneme-takip/","/sinav-calisma-planlayici/","Sınav Çalışma Planlayıcısı","Sınav tarihine göre gün gün, aralıklı tekrarlı çalışma planı oluştur.","tr"),
 ("/kelime-sayaci/","/cv-hazirlama/","CV Hazırlama","Canlı önizlemeli, ATS uyumlu CV hazırla ve PDF olarak kaydet.","tr"),
 ("/bugun-ne-yesem/","/kiyafet-renk-uyumu/","Kıyafet Renk Uyumu","Ana parçanın rengine uyan kombin renklerini renk çemberiyle bul.","tr"),
 ("/en/final-grade-calculator/","/en/study-planner/","Exam Study Planner","Get a day-by-day study plan with spaced review before your exam.","en"),
 ("/en/word-counter/","/en/resume-builder/","Resume Builder","Build a clean ATS-friendly resume with live preview and save as PDF.","en"),
 ("/en/weather/","/en/outfit-color-matcher/","Outfit Colour Matcher","Find outfit colours that go with your main piece using colour-wheel rules.","en"),
 ("/sinav-calisma-planlayici/","/kelime-kartlari/","Kelime Kartları","Kendi kartlarını oluştur, aralıklı tekrarla her gün zamanı gelenleri çalış.","tr"),
 ("/kelime-kartlari/","/soru-takip/","Günlük Soru Takipçisi","Çözdüğün soruları ders ders kaydet; hedef, seri ve doğruluğunu gör.","tr"),
 ("/soru-takip/","/ders-programi/","Haftalık Ders Programı","Ders programını hazırla, şimdiki ve sıradaki dersi gör, yazdır.","tr"),
 ("/pomodoro-odak-saati/","/geri-sayim/","Geri Sayım","Sınav ve etkinliklere kaç gün, saat ve iş günü kaldığını gör.","tr"),
 ("/bugun-ne-yesem/","/haftalik-yemek-plani/","Haftalık Yemek Planı","Haftanın yemeklerini planla, alışveriş listesi otomatik oluşsun.","tr"),
 ("/en/study-planner/","/en/flashcards/","Flashcards","Make your own cards and review the ones due today with spaced repetition.","en"),
 ("/en/flashcards/","/en/practice-question-tracker/","Practice Question Tracker","Log practice questions by subject and track your goal, streak and accuracy.","en"),
 ("/en/practice-question-tracker/","/en/class-timetable/","Weekly Class Timetable","Build your class timetable, see the current and next lesson, print it.","en"),
 ("/en/outfit-color-matcher/","/en/countdown/","Countdown","See days, hours and weekdays left until your exam or event.","en"),
 ("/en/countdown/","/en/meal-planner/","Weekly Meal Planner","Plan the week's meals and get an automatic shopping list.","en"),
]
# --- 20 uygulama: build_pro_apps'tan otomatik zincir (kategori başına bir çapa) ---
import sys as _s; _s.path.insert(0, os.path.join(ROOT, "scripts"))
from build_pro_apps import PAGES as _PRO0
from build_life_apps import PAGES as _LIFE
from build_a30_apps import PAGES as _A30
from build_b30_apps import PAGES as _B30
from build_c30_apps import PAGES as _C30
from build_d30_apps import PAGES as _D30
from tasinan import uygula
_PRO = uygula(_PRO0 + _LIFE + _A30 + _B30 + _C30 + _D30)
_ANCH = {("tr","/dosya-ve-pdf-araclari/"):"/pdf-dondurme/",("tr","/teknoloji-ve-metin-araclari/"):"/cv-hazirlama/",("tr","/finans-ve-para/"):"/gelir-gider-takibi/",("tr","/gunluk-yasam-kategori/"):"/haftalik-yemek-plani/",
         ("en","/en/pdf-and-file-tools/"):"/en/rotate-pdf/",("en","/en/tech-and-text-tools/"):"/en/resume-builder/",("en","/en/finance-and-money/"):"/en/budget-tracker/",("en","/en/daily-life/"):"/en/meal-planner/"}
_ANCH.update({("tr","/egitim-ve-sinav/"):"/ders-programi/", ("en","/en/education-and-exams/"):"/en/class-timetable/"})
_ANCH.update({("tr","/hesaplama-araclari/"):"/birim-cevirici/", ("en","/en/calculators/"):"/en/unit-converter/", ("tr","/oyunlar-ve-eglence/"):"/refleks-testi/", ("en","/en/games-and-entertainment/"):"/en/free-games/"})
_ANCH.update({("tr","/ev-ve-mutfak/"):"/metrekare-hesaplama/", ("en","/en/home-and-kitchen/"):"/en/square-meter-calculator/", ("tr","/saglik-ve-yasam/"):"/uyku-saati-hesaplama/", ("en","/en/health-and-wellness/"):"/en/sleep-calculator/"})
_ANCH.update({("tr","/e-ticaret-araclari/"):"/pazaryeri-komisyon-hesaplama/", ("en","/en/ecommerce-tools/"):"/en/marketplace-fee-calculator/"})
_last = dict(_ANCH)
for _p in _PRO:
    _k = (_p["lang"], _p["cat"][1]); _h = "/" + _p["slug"] + "/"
    NEW.append((_last[_k], _h, _p["h1"], _p["desc"][:110].rsplit(" ",1)[0] + "…" if len(_p["desc"]) > 110 else _p["desc"], _p["lang"]))
    _last[_k] = _h
_YENI = {"/" + p["slug"] + "/" for p in _B30}; _SON = {"/" + p["slug"] + "/" for p in _C30 + _D30} | {"/e-ticaret-araclari/"}
PAIRS = [("/" + p["slug"] + "/", "/" + p["alt"] + "/") for p in _PRO if p["lang"] == "tr" and not p.get("tronly")]
TRONLY = ["/" + p["slug"] + "/" for p in _PRO if p.get("tronly")] + ["/kpss-onlisans-puan-hesaplama/"]

def regions(s):
    r=[]
    a=s.find('<nav class="main-nav"')
    if a>=0: r.append((a,s.find("</nav>",a)))
    a=s.find('class="m-acc-item"')
    if a>=0:
        b=s.find("</div></div>",s.rfind('m-acc-panel')); r.append((a,b if b>0 else a))
    return r
pages=[p for p in glob.glob("**/index.html",recursive=True) if not p.startswith(("node_modules","scripts"))]
changed=0
for p in pages:
    s=open(p,encoding="utf-8").read(); o=s
    for anc,new,title,_,_l in NEW:
        if f'<a href="{new}">' in s: continue
        link=f'<a href="{anc}">'
        pos=0
        while True:
            m=re.compile(re.escape(link)+r'[^<]*</a>(?!<a href="'+re.escape(new)+')').search(s,pos)
            if not m: break
            # yalnızca masaüstü menüsü ve mobil menü panellerine ekle (makale/alt bilgi bağlantılarına asla)
            if not any(x<=m.start()<=y for x,y in regions(s)): pos=m.end(); continue
            s=s[:m.end()]+f'<a href="{new}">{title}</a>'+s[m.end():]
            end=m.end()+len(new)+len(title)+15; pos=end
            nxt=re.compile(r'(Tümü|See all) \((\d+)\)').search(s,end); div=s.find('</div>',end)
            if nxt and nxt.start()<div:
                s=s[:nxt.start()]+f'{nxt.group(1)} ({int(nxt.group(2))+1})'+s[nxt.end():]
    if s!=o: open(p,"w",encoding="utf-8").write(s); changed+=1
print("güncellenen sayfa:",changed)
for lang in ("tr","en"):
    f=f"kiv-tools-data.{lang}.js"; s=open(f,encoding="utf-8").read()
    for _,new,title,desc,l in NEW:
        if l==lang and f'"{new}"' not in s:
            s=s.replace("= [", "= ["+json.dumps({"href":new,"title":title,"desc":desc},ensure_ascii=False)+", ",1)
    open(f,"w",encoding="utf-8").write(s)
sm=open("sitemap.xml",encoding="utf-8").read(); txt=open("sitemap.txt",encoding="utf-8").read()
B="https://kolayivar.github.io"
for tr,en in [("/sinav-calisma-planlayici/","/en/study-planner/"),("/cv-hazirlama/","/en/resume-builder/"),("/kiyafet-renk-uyumu/","/en/outfit-color-matcher/"),("/kelime-kartlari/","/en/flashcards/"),("/geri-sayim/","/en/countdown/"),("/ders-programi/","/en/class-timetable/"),("/soru-takip/","/en/practice-question-tracker/"),("/haftalik-yemek-plani/","/en/meal-planner/"),("/ev-ve-mutfak/","/en/home-and-kitchen/"),("/saglik-ve-yasam/","/en/health-and-wellness/"),("/e-ticaret-araclari/","/en/ecommerce-tools/")]+PAIRS:
    for u in (tr,en):
        if B+u+"</loc>" in sm: continue
        sm=sm.replace("</urlset>",f'<url><loc>{B}{u}</loc><lastmod>{"2026-12-29" if tr in _SON else "2026-12-27" if tr in _YENI or tr in ("/ev-ve-mutfak/","/saglik-ve-yasam/") else "2026-12-26"}</lastmod><xhtml:link rel="alternate" hreflang="tr" href="{B}{tr}"/><xhtml:link rel="alternate" hreflang="en" href="{B}{en}"/></url>\n</urlset>')
        if B+u not in txt: txt=txt.rstrip("\n")+"\n"+B+u+"\n"
for u in TRONLY:  # yalnızca Türkçe sayfalar: hreflang yok
    if B+u+"</loc>" not in sm:
        sm=sm.replace("</urlset>",f'<url><loc>{B}{u}</loc><lastmod>{"2026-12-26" if u in _YENI else "2026-12-24"}</lastmod></url>\n</urlset>')
    if B+u not in txt: txt=txt.rstrip("\n")+"\n"+B+u+"\n"
open("sitemap.xml","w",encoding="utf-8").write(sm); open("sitemap.txt","w",encoding="utf-8").write(txt)
