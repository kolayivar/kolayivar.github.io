#!/usr/bin/env python3
"""gdelt_ham.py sınaması. Ağ kullanmaz; scripts/testdata içindeki örnek, 2026-12-24 21:45 UTC dosyasındaki gerçek Türkçe kayıtların kısaltılmış hâlidir."""
import io, json, os, sys, urllib.error, zipfile
from datetime import datetime, timedelta, timezone
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D); import gdelt_ham as G
OK = BAD = 0
def t(n, c, x=""):
    global OK, BAD
    if c: OK += 1
    else: BAD += 1; print("HATA", n, x)
S = datetime(2026, 12, 24, 21, 58, tzinfo=timezone.utc); K = json.load(open(os.path.join(D, "testdata", "gdelt_tur_20261224214500.json"), encoding="utf-8"))
def ham(dom, url, title, ts, tu, dil="tur"): return ["x", "20261224214500", "1", dom, url] + [""] * 4 + ["1#Ankara, Turkey#TU#TU68" if tu else "1#Romania#RO#RO", ""] + [""] * 14 + [f"srclc:{dil};eng:GT-TUR 1.0", f"<PAGE_TITLE>{title}</PAGE_TITLE>" + (f"<PAGE_PRECISEPUBTIMESTAMP>{ts}</PAGE_PRECISEPUBTIMESTAMP>" if ts else "")]
R = [ham(*k) for k in K]
l, n = G.sec(R, S); urls = {k[1] for k in K}; T = [h["title"] for h in l]
if "-v" in sys.argv: print(n); [print(h["date"][9:13], h["domain"], "|", h["title"]) for h in l]
t("yeterli haber", len(l) >= 10, len(l)); t("bağlantılar kaynaktaki gibi", all(h["url"] in urls for h in l))
t("resmî ilan yok", not any("resmi" in h["url"] and "ilan" in h["url"] for h in l) and not any("MAHKEME" in x for x in T)); t("bozuk harf yok", not any(c in x for x in T for c in "ÝýÞþÐð"))
t("harf onarımı", G.baslik("Baþkan Erdoðan imzaladý: Atama kararlarý yayýmlandý") == "Başkan Erdoğan imzaladı: Atama kararları yayımlandı"); t("site adı eki atılır", G.baslik("BDDK'dan kredi kartı limitlerine yeni düzenleme - Yeni Konya Gazetesi") == "BDDK'dan kredi kartı limitlerine yeni düzenleme")
t("Yunan sitesi yok", not any(h["domain"] == "thetoc.gr" for h in l)); t("saatsiz haber yok", not any("haberport" in h["domain"] or "aa.com.tr" == h["domain"] for h in l)); t("yayıncı başına en çok 4", max([sum(h["domain"] == d for h in l) for d in {h["domain"] for h in l}]) <= 4)
t("yeniden eskiye", [h["date"] for h in l] == sorted([h["date"] for h in l], reverse=True)); t("7 saat sonra hepsi eski", G.sec(R, S + timedelta(hours=7))[0] == []); t("ileri saatli reddedilir", G.satir(ham("a.com.tr", "https://a.com.tr/x", "Ankara'da yeni bir haber başlığı", "20261224230000", 1), S)[1] == "eski")
t("tehlikeli adres reddedilir", G.satir(ham("a.com.tr", "javascript:alert(1)", "Ankara'da yeni bir haber başlığı", "20261224210000", 1), S)[1] == "ilan/galeri"); t("aynı haber iki kez girmez", len(G.sec(R + R, S)[0]) == len(l))
def zp(rows): b = io.BytesIO(); z = zipfile.ZipFile(b, "w", zipfile.ZIP_DEFLATED); z.writestr("a.csv", "\n".join("\t".join(r) for r in rows)); z.close(); return b.getvalue()
def sun(kod=None, ver=zp(R)):
    def f(u):
        if kod or "2145" not in u: raise urllib.error.HTTPError(u, kod or 404, "", {}, None)
        return ver
    return f
q = lambda *a: None
a, y = G.turkiye(S, sun(), q); t("henüz yüklenmemiş dosya atlanır", len(a) == len(l) and y.strftime("%H%M") == "2145"); t("hiç dosya yoksa None", G.turkiye(S, sun(429), q) == (None, None)); t("yarım dosya None", G.turkiye(S, sun(ver=zp(R)[:900]), q) == (None, None))
print(OK, "başarılı,", BAD, "başarısız"); sys.exit(1 if BAD else 0)
