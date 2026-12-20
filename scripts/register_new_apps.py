#!/usr/bin/env python3
"""Yeni uygulamaları tüm sayfaların menüsüne, arama verisine ve site haritasına ekler (tekrar çalıştırılabilir)."""
import glob, json, os, re
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
NEW=[  # (anchor href, new href, title, desc, lang)
 ("/deneme-takip/","/sinav-calisma-planlayici/","Sınav Çalışma Planlayıcısı","Sınav tarihine göre gün gün, aralıklı tekrarlı çalışma planı oluştur.","tr"),
 ("/kelime-sayaci/","/cv-hazirlama/","CV Hazırlama","Canlı önizlemeli, ATS uyumlu CV hazırla ve PDF olarak kaydet.","tr"),
 ("/bugun-ne-yesem/","/kiyafet-renk-uyumu/","Kıyafet Renk Uyumu","Ana parçanın rengine uyan kombin renklerini renk çemberiyle bul.","tr"),
 ("/en/final-grade-calculator/","/en/study-planner/","Exam Study Planner","Get a day-by-day study plan with spaced review before your exam.","en"),
 ("/en/word-counter/","/en/resume-builder/","Resume Builder","Build a clean ATS-friendly resume with live preview and save as PDF.","en"),
 ("/en/weather/","/en/outfit-color-matcher/","Outfit Colour Matcher","Find outfit colours that go with your main piece using colour-wheel rules.","en"),
]
pages=[p for p in glob.glob("**/index.html",recursive=True) if not p.startswith(("node_modules","scripts"))]
changed=0
for p in pages:
    s=open(p,encoding="utf-8").read(); o=s
    for anc,new,title,_,_l in NEW:
        if f'<a href="{new}">' in s: continue
        link=f'<a href="{anc}">'
        while True:
            m=re.search(re.escape(link)+r'[^<]*</a>(?!<a href="'+re.escape(new)+')',s)
            if not m: break
            s=s[:m.end()]+f'<a href="{new}">{title}</a>'+s[m.end():]
            end=m.end()+len(new)+len(title)+15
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
for tr,en in [("/sinav-calisma-planlayici/","/en/study-planner/"),("/cv-hazirlama/","/en/resume-builder/"),("/kiyafet-renk-uyumu/","/en/outfit-color-matcher/")]:
    for u in (tr,en):
        if B+u+"</loc>" in sm: continue
        sm=sm.replace("</urlset>",f'<url><loc>{B}{u}</loc><lastmod>2026-12-20</lastmod><xhtml:link rel="alternate" hreflang="tr" href="{B}{tr}"/><xhtml:link rel="alternate" hreflang="en" href="{B}{en}"/></url>\n</urlset>')
        if B+u not in txt: txt=txt.rstrip("\n")+"\n"+B+u+"\n"
open("sitemap.xml","w",encoding="utf-8").write(sm); open("sitemap.txt","w",encoding="utf-8").write(txt)
