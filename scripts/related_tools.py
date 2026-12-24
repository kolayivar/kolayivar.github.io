#!/usr/bin/env python3
"""Her araç sayfasına, kategori sayfasındaki alt gruplara dayalı 'İlgili araçlar' bölümü ekler/günceller.
Eski 'Diğer hesaplama araçları / More calculators' bloğu bununla değiştirilir. Tekrar çalıştırılabilir."""
import glob, html, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
def strip(t): return html.unescape(re.sub(r"<[^>]+>", "", t)).strip()
tools = {}   # href -> dict
for cp in glob.glob("**/index.html", recursive=True):
    s = open(cp, encoding="utf-8").read()
    if "subcat-block" not in s: continue
    curl = "/" + cp[:-10]; cname = strip(re.search(r"<h1[^>]*>(.*?)</h1>", s, re.S).group(1))
    for gi, g in enumerate(re.findall(r'<div class="subcat-block [a-z]+" id="sub-\d+"><h2[^>]*>.*?</h2><div class="tool-grid">(.*?)</div></div>', s, re.S)):
        for href, ic, title, desc in re.findall(r'<a class="tool-card" href="([^"]+)"><div class="tc-ic [a-z]+">([^<]*)</div><b>(.*?)</b><p>(.*?)</p></a>', g, re.S):
            title = strip(re.sub(r'<span class="tc-badge.*?</span>', "", title))
            tools.setdefault(href, dict(href=href, ic=ic, title=title, desc=strip(desc), cat=curl, cname=cname, group=(curl, gi)))
H = {"tr": ("İlgili araçlar", "{} kategorisindeki tüm araçlar"), "en": ("Related tools", "All {} tools")}
def esc(t): return html.escape(t, quote=False)
n = 0
for href, t in tools.items():
    f = "." + href + "index.html"
    if not os.path.exists(f) or href == t["cat"]: continue
    s = open(f, encoding="utf-8").read(); lang = "en" if href.startswith("/en/") else "tr"
    same = [x for x in tools.values() if x["group"] == t["group"] and x["href"] != href]
    cat = [x for x in tools.values() if x["cat"] == t["cat"] and x["group"] != t["group"]]
    pick = (same + cat)[:6]
    if not pick: continue
    block = (f'<section class="related-tools"><h2>{H[lang][0]}</h2><div class="grid">' + "".join(
        f'<a class="card" href="{x["href"]}"><span class="ic">{x["ic"]}</span><span><b>{esc(x["title"])}</b><small>{esc(x["desc"])}</small></span></a>' for x in pick)
        + f'</div><p class="related-all"><a href="{t["cat"]}">{esc(H[lang][1].format(t["cname"]))}</a></p></section>')
    o = s
    s = re.sub(r'\n*<section class="related-tools">.*?</section>', "", s, flags=re.S)
    s = re.sub(r'\n?<h2>(?:Diğer hesaplama araçları|Diğer araçlar|More calculators|More tools)</h2><div class="grid">(?:<a class="card[^"]*" href="[^"]+">.*?</a>)*</div>', "", s, flags=re.S)
    s = s.replace("</main>", "\n" + block + "\n</main>", 1) if "</main>" in s else s
    if s != o: open(f, "w", encoding="utf-8").write(s); n += 1
print("güncellenen araç sayfası:", n, "/ bilinen araç:", len(tools))
