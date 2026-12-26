#!/usr/bin/env python3
"""data/seo-report.json: sitenin kendi sayfalarından ölçülen arama ve sağlık raporu (yönetim paneli okur). Tahmin yok; her satır dosyadan sayılır."""
import datetime, html, json, pathlib, re
R = pathlib.Path(__file__).resolve().parent.parent; B = "https://kolayivar.github.io"
files = {"/" + str(f.parent.relative_to(R)).strip(".") + "/" if f.parent != R else "/": f for f in R.glob("**/index.html") if not {"node_modules", "admin-worker"} & set(f.parts)}
sm = set(re.findall(r"<loc>" + re.escape(B) + r"([^<]*)</loc>", (R / "sitemap.xml").read_text(encoding="utf-8")))
g = lambda p, s: (html.unescape(m[1]) if (m := re.search(p, s)) else "")
pages, broken, imgs, seen = [], [], [], {}
for u, f in sorted(files.items()):
    s = f.read_text(encoding="utf-8")
    if 'http-equiv="refresh"' in s: continue   # taşınmış adres: yönlendirir, denetlenecek içerik değildir
    i = []; b = re.sub(r"<script.*?</script>", "", s, flags=re.S)
    t, d, c = g(r"<title>([^<]*)", s), g(r'<meta name="description" content="([^"]*)', s), g(r'<link rel="canonical" href="([^"]*)', s); ni = bool(re.search(r'name="robots" content="[^"]*noindex', s))
    if not t: i.append("başlık yok")
    elif len(t) > 70: i.append("başlık uzun")
    elif len(t) < 20: i.append("başlık kısa")
    if not d: i.append("açıklama yok")
    elif len(d) > 170: i.append("açıklama uzun")
    elif len(d) < 70: i.append("açıklama kısa")
    if not ni and c != B + u: i.append("canonical yok ya da farklı")
    if len(re.findall(r"<h1\b", b)) != 1: i.append("h1 sayısı 1 değil")
    if not ni and u not in sm: i.append("site haritasında yok")
    if ni and u in sm: i.append("noindex ama site haritasında")
    if "/consent.js" not in s: i.append("onay kipi betiği yok")
    if not re.search(r'property="og:image"', s): i.append("paylaşım görseli yok")
    for x in re.findall(r'<script type="application/ld\+json">(.*?)</script>', s, re.S):
        try: json.loads(x)
        except Exception: i.append("yapısal veri bozuk")
    if not ni:
        if t in seen: i.append("başlık yineleniyor: " + seen[t])
        seen.setdefault(t, u)
    for h in set(re.findall(r'<a\b[^>]*href="(/[^"#?]*)', b)):
        x = R / h.strip("/")
        if not (x.is_file() or (x / "index.html").exists() or h == "/"): broken.append([u, h])
    for tag in re.findall(r"<img\b[^>]*>", b):
        if "alt=" not in tag: i.append("görselde alt metin yok")
        if (m := re.search(r'src="(/[^"?]*)', tag)) and not (R / m[1].strip("/")).exists(): imgs.append([u, m[1]])
    pages.append(dict(p=u, t=t, d=d, ix=not ni, i=sorted(set(i))))
miss = sorted(x for x in sm if x not in files)
out = dict(at=datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"), total=len(pages), indexable=sum(p["ix"] for p in pages), sitemap=len(sm), sitemap_missing=miss, consent=sum("onay kipi betiği yok" not in p["i"] for p in pages), broken=broken[:100], images=imgs[:100], pages=pages)
f = R / "data/seo-report.json"
try:
    o = json.loads(f.read_text(encoding="utf-8")); o["at"] = out["at"]
    if o == out: print("seo_report: değişiklik yok"); raise SystemExit
except (OSError, ValueError): pass
f.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
import collections
print("seo_report:", len(pages), "sayfa,", len(broken), "kırık bağlantı,", len(imgs), "kırık görsel,", len(miss), "eksik harita adresi;", collections.Counter(x.split(":")[0] for p in pages for x in p["i"]).most_common())
