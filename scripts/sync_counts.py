#!/usr/bin/env python3
"""Menülerdeki "tüm araçlar (N)" ve "Tümü (N)" sayılarını kategori sayfalarındaki gerçek kart sayısıyla eşitler,
ortak dosya sürümlerini günceller ve yönetim panelinin okuduğu araç dizinini (data/site-index.json) yazar. Tekrar çalıştırılabilir."""
import glob, html, json, pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from apply_cms import clean
VER = {"kiv-theme.css": "9.0.0", "kiv-search.js": "4"}
strip = lambda t: html.unescape(re.sub(r"<[^>]+>", "", t)).strip()
pages = [f for f in glob.glob(str(ROOT / "**/index.html"), recursive=True) if "/node_modules/" not in f and "/scripts/" not in f]
src = {f: open(f, encoding="utf-8").read() for f in pages}
CARD = r'<a class="tool-card" href="([^"]+)">.*?<b>(.*?)</b><p>(.*?)</p>'
cats, tools = {}, {}
for f, s in src.items():
    m = re.search(r'class="cat-show ([a-z]+)"', s)
    if not m:
        continue
    u = "/" + str(pathlib.Path(f).parent.relative_to(ROOT)) + "/"
    n_live = len(set(h for h, _, _ in re.findall(CARD, s, re.S)))   # menüde görünen: gerçekten yayındaki kartlar
    s = clean(s); cards = re.findall(CARD, s, re.S)                  # dizin: özgün adlar, yayından kaldırılanlar dahil
    lede = re.search(r'<p class="cs-lede">(.*?)</p>', s, re.S)
    cats[u] = {"path": u, "key": m.group(1), "lang": "en" if u.startswith("/en/") else "tr", "name": strip(re.search(r"<h1[^>]*>(.*?)</h1>", s, re.S).group(1)), "lede": strip(lede.group(1)) if lede else "", "n": n_live}
    for h, t, d in cards:
        tools.setdefault(h, {"path": h, "title": strip(re.sub(r'<span class="tc-badge.*?</span>', "", t)), "desc": strip(d), "cat": u, "lang": cats[u]["lang"]})
n = 0
for f, s in src.items():
    o = s
    for u, c in cats.items():
        s = re.sub(r'(<div class="mega-foot"><a href="' + re.escape(u) + r'">[^<]*?\()\d+(\)</a>)', rf"\g<1>{c['n']}\2", s)
        s = re.sub(r'(<a href="' + re.escape(u) + r'"><b>[^<(]*\()\d+(\)</b></a>)', rf"\g<1>{c['n']}\2", s)
    for k, v in VER.items():
        s = re.sub(re.escape("/" + k) + r"\?v=[^\"']*", f"/{k}?v={v}", s)
    if s != o:
        open(f, "w", encoding="utf-8").write(s); n += 1
idx = {"categories": sorted(cats.values(), key=lambda c: (c["lang"] != "tr", c["path"])), "tools": sorted(tools.values(), key=lambda t: t["path"])}
(ROOT / "data" / "site-index.json").write_text(json.dumps(idx, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
print("sync_counts:", n, "sayfa ·", len(cats), "kategori ·", len(tools), "araç")
