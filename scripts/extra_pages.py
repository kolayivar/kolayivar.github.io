#!/usr/bin/env python3
"""KPSS önlisans (P93) sayfası: lisans sayfasının kabuğu + kendi hesabı, açıklaması ve soruları. register_new_apps'tan sonra çalışır."""
import html, json, pathlib, re
R = pathlib.Path(__file__).resolve().parent.parent; S = "kpss-onlisans-puan-hesaplama"; U = f"https://kolayivar.github.io/{S}/"
H1 = "KPSS Önlisans Puan Hesaplama (P93)"; T = "KPSS Önlisans Puan Hesaplama – Tahmini P93 Puanı"
D = "KPSS önlisans doğru ve yanlış sayılarını gir; Genel Yetenek ve Genel Kültür netini, tahmini P93 puan aralığını ve kaç netin kaç puan ettiğini gör."
def p93(t): a = 50 + 5 * ((t / 2 - 15.692) / 8.236 + (t / 2 - 17.111) / 9.979); return 70 + 30 * (2 * (a - 50) - 9) / (2 * 48.4 - 9)
ROWS = "".join(f"<tr><td>{t}</td><td>{t // 2} + {t // 2}</td><td>yaklaşık {round(p93(t) - 1.5)} – {round(p93(t) + 1.5)}</td></tr>" for t in (30, 40, 50, 60, 70, 80, 90, 100))
FAQ = [("KPSS önlisans 60 net kaç puan eder?", f"Netler iki teste eşit dağılırsa yaklaşık {round(p93(60) - 1.5)} – {round(p93(60) + 1.5)} P93 puanı eder. Kesin karşılık, o yıl sınava girenlerin ortalamasına göre değişir."),
       ("P93 puanı nedir?", "KPSS önlisans düzeyinde Genel Yetenek ve Genel Kültür testlerinin yüzde 50’şer ağırlığıyla hesaplanan puandır. Önlisans mezunu kadro tercihlerinde kullanılır."),
       ("KPSS önlisansta kaç yanlış bir doğruyu götürür?", "Dört yanlış bir doğruyu götürür. Boş bıraktığın sorular netini etkilemez."),
       ("Önlisans ile lisans puanı neden farklı çıkar?", "Test yapısı aynıdır, ama her düzeyde sınava giren aday kitlesi ve ortalaması farklıdır. Bu yüzden aynı net iki düzeyde farklı puana karşılık gelir."),
       ("Bu sonuç kesin mi?", "Hayır. Kesin puan yalnızca ÖSYM sonuç belgesinde yer alır. Bu sayfa hedef belirlemek ve deneme sonucunu yorumlamak içindir.")]
ART = f"""<article><h2>P93 puanı nasıl hesaplanır?</h2><p>Önce her testte net bulunur: <b>doğru − yanlış / 4</b>. Netler, sınava giren adayların ortalaması ve standart sapmasıyla standart puana çevrilir. İki standart puanın yarısı alınıp toplanır ve ÖSYM’nin formülüyle 100 üzerinden P93 puanına dönüşür.</p>
<h2>Kaç net kaç puan?</h2><table><thead><tr><th>Toplam net</th><th>Dağılım (GY + GK)</th><th>Tahmini P93</th></tr></thead><tbody>{ROWS}</tbody></table>
<p>Tablo, netlerin iki teste eşit dağıldığını varsayar. Genel Yetenek ortalaması daha düşük olduğu için oradaki bir net, puana biraz daha fazla katkı yapar.</p>
<h2>Tahmin hangi veriye dayanıyor?</h2><p>ÖSYM önlisans düzeyi için test ortalaması ve standart sapmasını en son 2018 sınavında yayımladı: Genel Yetenek 15,69 (8,24), Genel Kültür 17,11 (9,98). Hesap bu değerleri kullanır. Tüm adayların puan dağılımı ve en yüksek puan yayımlanmadığı için bunlar varsayımdır, sonuç da bu yüzden aralık olarak verilir.</p>
<p class="note">Lisans mezunuysan <a href="/kpss-puan-hesaplama/">KPSS lisans (P3) puan hesaplama</a>, yalnızca netini görmek istiyorsan <a href="/kpss-net-hesaplama/">KPSS net hesaplama</a> sayfasını kullan. Sınav tarihleri için <a href="/sinav-takvimi/">sınav takvimine</a> bak.</p></article>
"""
WX = "<style>.weather-form>.field,.weather-result,.weather-result>*{min-width:0}.weather-form{grid-template-columns:minmax(0,1fr)}.wx-form-row input{flex:1;min-width:0}@media(max-width:700px){.wx-form-row{flex-direction:column}}.wx-hours{max-width:100%}.wx-il{margin-top:16px}.wx-pop,.wx-all{display:flex;flex-wrap:wrap;gap:8px}.wx-all{padding:14px 0 4px}.wx-il button{min-height:44px;padding:0 16px;border:1px solid #DDE1E7;border-radius:12px;background:#fff;color:#12161D;font:600 15px/1 inherit;font-family:inherit;cursor:pointer}.wx-il button:hover{background:#F2F4F7}.wx-il summary{display:inline-flex;padding:0 16px;border-radius:12px;background:#F2F4F7;align-items:center;min-height:44px;margin-top:6px;font-weight:650;cursor:pointer}</style>"
WT = """<h2>İl il hava durumu</h2><p>İstanbul hava durumu, Batman hava durumu ya da başka bir il: hepsi aynı kaynaktan, il merkezinin koordinatı için hesaplanan tahminle gelir. Yüksek ilçelerde sıcaklık merkezden belirgin biçimde düşük olabilir; ilçe adını yazarsan tahmin o noktaya göre açılır. Bir şehri seçtikten sonra sayfayı yer imlerine eklersen sonraki açılışta aynı şehir gelir.</p>"""
def FX(en):
    l = lambda a, b: b if en else a
    o = "".join(f'<option value="{k}">{n}</option>' for k, n in (("USD", l("ABD doları", "US dollar")), ("EUR", "Euro"), ("GBP", l("İngiliz sterlini", "British pound")), ("TRY", l("Türk lirası", "Turkish lira"))))
    return f"""<div id="fxc" class="fxc" hidden><style>.fxc{{margin-bottom:24px}}.fxc[hidden]{{display:none}}.fxc-g{{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px}}.fxc label{{font-weight:650}}.fxc input,.fxc select{{display:block;width:100%;min-height:52px;margin-top:6px;font-size:17px}}.fxc output{{display:block;margin-top:18px;font-size:34px;font-weight:750;letter-spacing:-.02em;overflow-wrap:anywhere}}.fxc small{{color:#566070}}@media(max-width:700px){{.fxc-g{{grid-template-columns:1fr 1fr}}.fxc-g label:first-child{{grid-column:1/-1}}}}</style>
<h2>{l("Döviz çevirici", "Currency converter")}</h2><div class="fxc-g"><label>{l("Tutar", "Amount")}<input id="fxa" type="text" inputmode="decimal" value="100"></label><label>{l("Bundan", "From")}<select id="fxf">{o}</select></label><label>{l("Buna", "To")}<select id="fxt">{o}</select></label></div><output id="fxo" for="fxa fxf fxt"></output><small id="fxs"></small></div>"""
def FXJ(en):
    return """<script data-fxc>(function(){var $=function(i){return document.getElementById(i)},R=null,T="%s",f=function(x,n){return x.toLocaleString(T,{minimumFractionDigits:2,maximumFractionDigits:n||2})};$("fxt").value="TRY";
function go(){if(!R)return;var s=$("fxa").value.replace(/\\s/g,"");s=T==="tr-TR"?s.replace(/\\.(?=\\d{3}(\\D|$))/g,"").replace(",","."):s.replace(/,/g,"");var a=parseFloat(s),x=$("fxf").value,y=$("fxt").value,k=function(c){return c==="TRY"?1:1/R.rates[c]};if(!(a>=0)){$("fxo").textContent="—";return}var r=k(x)/k(y);$("fxo").textContent=f(a*r)+" "+y;$("fxs").textContent="1 "+x+" = "+f(r,4)+" "+y+". %s: "+(T==="tr-TR"?R.rate_date.split("-").reverse().join("."):R.rate_date)+"%s"}
["fxa","fxf","fxt"].forEach(function(i){$(i).addEventListener("input",go)});window.KVSource&&KVSource.sub("fx",function(d){R=d&&d.rates?d:null;$("fxc").hidden=!R;go()})})()</script>""" % (("en-GB", "European Central Bank reference rate, date", "") if en else ("tr-TR", "Avrupa Merkez Bankası referans kuru, tarih", ""))
def build(s):
    e = html.escape
    s = s.replace("https://kolayivar.github.io/kpss-puan-hesaplama/", U)
    for p, v in ((r"(<title>)[^<]*", T), (r'((?:og|twitter):title" content=")[^"]*', T), (r'(name="description" content=")[^"]*', D), (r'((?:og|twitter):description" content=")[^"]*', D)): s = re.sub(p, lambda m: m[1] + e(v), s)
    def ld(m):
        d = json.loads(m[1]); k = d.get("@type")
        if k == "FAQPage": d["mainEntity"] = [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in FAQ]
        elif k == "BreadcrumbList": d["itemListElement"][-1]["name"] = H1
        elif k == "WebApplication": d["name"] = H1; d["description"] = D
        return '<script type="application/ld+json">' + json.dumps(d, ensure_ascii=False) + "</script>"
    s = re.sub(r'<script type="application/ld\+json">(.*?)</script>', ld, s, flags=re.S)
    s = re.sub(r"(<h1>)[^<]*", lambda m: m[1] + H1, s, count=1); s = re.sub(r"(</h1></div>\s*<p>)[^<]*", lambda m: m[1] + D, s, count=1)
    s = s.replace('data-score="kpss"', 'data-score="kpss93"').replace("/app.js?v=2026-11-16", "/app.js?v=2026-12-25")
    s = re.sub(r"<article>.*?</article>", lambda m: ART, s, count=1, flags=re.S)
    return re.sub(r'<section class="faq">.*?</section>', lambda m: '<section class="faq"><h2>Sıkça Sorulan Sorular</h2>' + "".join(f"<details><summary>{e(q)}</summary><p>{e(a)}</p></details>" for q, a in FAQ) + "</section>", s, count=1, flags=re.S)
def main():
    (R / S).mkdir(exist_ok=True); (R / S / "index.html").write_text(build((R / "kpss-puan-hesaplama/index.html").read_text(encoding="utf-8")), encoding="utf-8")
    f = R / "egitim-ve-sinav/index.html"; s = f.read_text(encoding="utf-8")
    if f'<a class="tool-card" href="/{S}/"' not in s:
        c = re.search(r'<a class="tool-card" href="/kpss-puan-hesaplama/">.*?</a>', s, re.S)[0]
        n = re.sub(r"<p>.*?</p>", f"<p>{D}</p>", re.sub(r"<b>.*?</b>", f"<b>{H1}</b>", c.replace("/kpss-puan-hesaplama/", f"/{S}/"), count=1), count=1, flags=re.S)
        f.write_text(s.replace(c, c + n, 1), encoding="utf-8")
    f = R / "hava-durumu/index.html"; s = f.read_text(encoding="utf-8")   # 81 il seçici
    if 'id="wx-il"' not in s:
        s = s.replace("<h1>Şehrinde hava nasıl?</h1>", "<h1>Hava durumu</h1>").replace('<div class="pill"><b></b> GÜNCEL TAHMİN · ÜCRETSİZ · KONUM İZNİ GEREKMEZ</div>', "").replace("<p>Şehir adını yazıp seç. ", "<p>İline dokun ya da şehir ve ilçe adını yaz. ")
        s = s.replace('</form><p id="weather-status"', '</form><div id="wx-il" class="wx-il"></div><p id="weather-status"', 1)
        s = s.replace("</head>", WX + "</head>", 1)
        s = s.replace("<h2>Tahmini nasıl okuyayım?</h2>", WT + "<h2>Tahmini nasıl okuyayım?</h2>", 1)
    f.write_text(re.sub(r"/hava-durumu/app\.js\?v=\w+", "/hava-durumu/app.js?v=20261226", s).replace('role="listbox"></div>', 'role="listbox" aria-label="Şehir önerileri"></div>'), encoding="utf-8")
    f = R / "en/weather/index.html"; f.write_text(re.sub(r"/hava-durumu/app\.js\?v=\w+", "/hava-durumu/app.js?v=20261226", f.read_text(encoding="utf-8")).replace('role="listbox"></div>', 'role="listbox" aria-label="City suggestions"></div>'), encoding="utf-8")
    for f, en in ((R / "doviz-kuru/index.html", 0), (R / "en/exchange-rate/index.html", 1)):
        s = f.read_text(encoding="utf-8")
        if 'id="fxc"' not in s: s = s.replace('<div id="fx-panel"', FX(en) + '\n<div id="fx-panel"', 1).replace("</body>", FXJ(en) + "\n</body>", 1)
        f.write_text(s, encoding="utf-8")
    print("extra_pages: KPSS önlisans")
if __name__ == "__main__": main()
