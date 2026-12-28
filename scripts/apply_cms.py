#!/usr/bin/env python3
"""Yönetim panelinde yayımlanan içeriği siteye işler (data/cms.json → sayfalar, kartlar, menü araması, site haritası).
Kullanım: apply_cms.py [--fetch]   (--fetch: paketi data/admin-config.json'daki panel adresinden çeker)
Panelden gelen her alan burada yeniden doğrulanır ve kaçışlanır; ham HTML kabul edilmez. Her çalıştırma öncekinin izini
geri alıp baştan uygular; bu yüzden panelden kaldırılan her şey siteden de kalkar ve elle yazılmış sayfalara dokunulmaz."""
import base64, glob, html, json, os, pathlib, re, shutil, sys, urllib.request
ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
BASE = "https://kolayivar.github.io"
E = lambda s: html.escape(str(s), quote=True)
PATH = re.compile(r"^/([a-z0-9-]+/)+$"); SLUG = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$"); IMG = re.compile(r"^[a-z0-9-]+\.(png|jpg|webp|avif)$")
LINK = re.compile(r"^(/([a-z0-9-]+/)*|https://[^\s\"'<>\\]{3,300})$")
CMSF, LISTF = ROOT / "data" / "cms.json", ROOT / "data" / "cms-pages.json"
MARK = "<!--cms-page-->"
EMPTY = {"v": 1, "rev": 0, "announce": {"on": False}, "featured": [], "showcase": {}, "images": [], "pages": [], "tools": [], "categories": []}
FN = {"min", "max", "round", "abs", "sqrt", "pow", "floor", "ceil", "pi", "if"}


def load(p, d):
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except Exception:
        return d


def line(v, n):
    return re.sub(r"[\x00-\x1f\x7f\u2028\u2029]+", " ", str(v or "")).strip()[:n]


def get(url, limit):
    r = urllib.request.urlopen(urllib.request.Request(url, headers={"user-agent": "kolayivar-sync"}), timeout=30)
    b = r.read(limit + 1)
    if len(b) > limit:
        raise ValueError("çok büyük")
    return b


def fetch():
    ep = load(ROOT / "data" / "admin-config.json", {}).get("endpoint", "")
    if not re.fullmatch(r"https://[a-z0-9-]+(\.[a-z0-9-]+)+", ep or ""):
        print("Panel kurulu değil; içerik çekilmedi."); return False
    d = json.loads(get(ep + "/api/public/site.json", 6_000_000).decode("utf-8"))
    if d.get("v") != 1 or not isinstance(d.get("rev"), int) or not all(isinstance(d.get(k), list) for k in ("pages", "tools", "categories", "images")):
        raise SystemExit("Panelden beklenmeyen veri geldi; site değiştirilmedi.")
    media = ROOT / "media"; keep = set()
    sig = {"png": b"\x89PNG", "jpg": b"\xff\xd8\xff", "webp": b"RIFF"}
    for k in d["images"][:60]:
        if not isinstance(k, str) or not IMG.match(k):
            continue
        keep.add(k)
        if not (media / k).exists():
            b = get(ep + "/img/" + k, 2_200_000); ext = k.rsplit(".", 1)[1]
            if not (b[4:12] == b"ftypavif" if ext == "avif" else b.startswith(sig[ext])):
                raise SystemExit("Görsel içeriği türüyle uyuşmuyor: " + k)
            media.mkdir(exist_ok=True); (media / k).write_bytes(b)
    if media.exists():
        for f in media.iterdir():
            if f.name not in keep:
                f.unlink()
    CMSF.write_text(json.dumps(d, ensure_ascii=False, indent=1, sort_keys=True) + "\n", encoding="utf-8")
    return True


def md(t):
    def inl(s):
        s = E(s)
        s = re.sub(r"!\[([^\]]*)\]\(media:([a-z0-9-]+\.(?:png|jpg|webp|avif))\)", lambda m: f'<img src="/media/{m[2]}" alt="{m[1]}" loading="lazy" decoding="async" class="cms-img">' if (ROOT / "media" / m[2]).exists() else "", s)
        s = re.sub(r"\[([^\]]+)\]\((/(?:[a-z0-9-]+/)*)\)", r'<a href="\2">\1</a>', s)
        s = re.sub(r"\[([^\]]+)\]\((https://[^\s)<>&]+)\)", r'<a href="\2" rel="noopener">\1</a>', s)
        return re.sub(r"\*\*([^*]+)\*\*", r"<b>\1</b>", s)
    out = []
    for b in re.split(r"\n{2,}", str(t).replace("\r", "")):
        b = b.strip()
        if not b: continue
        if b.startswith("### "): out.append("<h3>" + inl(b[4:]) + "</h3>")
        elif b.startswith("## "): out.append("<h2>" + inl(b[3:]) + "</h2>")
        elif b.startswith("- "): out.append("<ul>" + "".join("<li>" + inl(re.sub(r"^- ", "", l)) + "</li>" for l in b.split("\n")) + "</ul>")
        else: out.append("<p>" + inl(b).replace("\n", "<br>") + "</p>")
    return "<article>" + "".join(out) + "</article>"


def calc_ok(c):
    try:
        ins = [{"k": i["k"], "label": line(i["label"], 60), "unit": line(i.get("unit"), 12), "def": float(i.get("def") or 0)} for i in c["inputs"][:12]]
        ks = {i["k"] for i in ins}; assert ins and all(re.fullmatch(r"[a-z][a-z0-9_]{0,15}", k) and k not in FN for k in ks)
        outs = [{"label": line(o["label"], 60), "f": str(o["f"])[:300], "unit": line(o.get("unit"), 12), "dec": max(0, min(6, int(o.get("dec") or 0)))} for o in c["outputs"][:8]]
        assert outs and all(re.fullmatch(r"[a-z0-9_+\-*/^().,<>=\s]+", o["f"]) and set(re.findall(r"[a-z][a-z0-9_]*", o["f"])) <= ks | FN for o in outs)
        for i in ins:
            if i["def"] == int(i["def"]): i["def"] = int(i["def"])
        return {"inputs": ins, "outputs": outs}
    except Exception:
        return None


def cat_name(u):
    s = (ROOT / u.strip("/") / "index.html").read_text(encoding="utf-8")
    return html.unescape(re.sub(r"<[^>]+>", "", re.search(r"<h1[^>]*>(.*?)</h1>", s, re.S).group(1))).strip()


def clean(s):
    """Önceki çalıştırmanın eklerini kaldırır, değiştirdiği metinleri özgün hâline döndürür."""
    s = re.sub(r"<!--cms:x-->.*?<!--/cms:x-->", "", s, flags=re.S)
    return re.sub(r"<!--cms:o:([A-Za-z0-9+/=]*)-->.*?<!--/cms:o-->", lambda m: base64.b64decode(m[1]).decode("utf-8"), s, flags=re.S)


def swap(old, new):
    return f"<!--cms:o:{base64.b64encode(old.encode()).decode()}-->{new}<!--/cms:o-->"


COLORS = {"yesil": ("#077A4B", "#E3F6EC"), "petrol": ("#007283", "#DFF5F8"), "mavi": ("#1859E6", "#E6EFFF"), "gece": ("#3F5474", "#E9EEF6"), "mor": ("#6D3BEA", "#F0EAFE"), "pembe": ("#BA1A83", "#FCE7F4"), "kirmizi": ("#C41C42", "#FDE8ED"), "turuncu": ("#B83A07", "#FFEDE3"), "sari": ("#935600", "#FFF3DC")}


def main():
    if "--fetch" in sys.argv and not fetch():
        return 0
    d = {**EMPTY, **(EMPTY if "--reset" in sys.argv else load(CMSF, EMPTY))}
    if not CMSF.exists():
        CMSF.write_text(json.dumps(EMPTY, ensure_ascii=False, indent=1, sort_keys=True) + "\n", encoding="utf-8")
    # 1) önceki sayfaları kaldır (yalnızca işaretli olanlar)
    for u in load(LISTF, []):
        f = ROOT / u.strip("/") / "index.html"
        if PATH.match(u) and f.exists() and MARK in f.read_text(encoding="utf-8"):
            shutil.rmtree(f.parent)
    files = [pathlib.Path(p) for p in glob.glob(str(ROOT / "**/index.html"), recursive=True) if "/node_modules/" not in p and "/scripts/" not in p]
    # 2) mevcut sayfaları özgün hâline döndür
    for f in files:
        s = f.read_text(encoding="utf-8")
        if "<!--cms:" in s:
            f.write_text(clean(s), encoding="utf-8")
    cats = {"/" + str(f.parent.relative_to(ROOT)) + "/" for f in files if 'class="cat-show ' in f.read_text(encoding="utf-8")}
    # 3) yeni sayfalar
    from build_new_apps import build
    made, cards, skipped = [], {}, []
    for p in d["pages"][:500]:
        try:
            lang = "en" if p.get("lang") == "en" else "tr"; slug = p["slug"]; assert SLUG.match(slug) and 3 <= len(slug) <= 80
            cat = p["cat"]; assert cat in cats and cat.startswith("/en/") == (lang == "en")
            path = ("en/" if lang == "en" else "") + slug; assert not (ROOT / path).exists(), "adres dolu"
            title, desc = line(p["title"], 70), line(p["descr"], 160); assert len(title) >= 5 and len(desc) >= 50 and len(str(p["body"]).strip()) >= 300
            calc = calc_ok(p["calc"]) if p.get("kind") == "tool" else None; assert p.get("kind") != "tool" or calc, "hesap geçersiz"
        except (AssertionError, KeyError, TypeError) as e:
            skipped.append(f"{p.get('slug') if isinstance(p, dict) else p}: {e}"); continue
        main_html = ('<div id="cms-calc"></div><script type="application/json" id="cms-calc-def">' + json.dumps(calc, ensure_ascii=False).replace("<", "\\u003c") + "</script>") if calc else ""
        build(dict(lang=lang, slug=path, alt=path, tronly=True, icon=E(line(p.get("icon"), 8) or "•"), cat=(cat_name(cat), cat), title=title if len(title) > 52 else title + " | Kolayı Var", h1=title, desc=desc, lede=desc,
                   main=main_html, art=md(p["body"][:40000]), faq=("", []), js=["/apps/cms-calc.js?v=1"] if calc else []))
        f = ROOT / path / "index.html"; s = f.read_text(encoding="utf-8")
        s = s.replace('<section class="faq"><h2></h2></section>', "").replace("<body>", "<body>" + MARK, 1)
        s = re.sub(r'<script type="application/ld\+json">\{"@context": "https://schema.org", "@type": "FAQPage".*?</script>', "", s, flags=re.S)
        other = "/" if lang == "en" else "/en/"
        s = re.sub(r'(<a[^>]*href=")/' + re.escape(path) + r'/("[^>]*>(?:English|Türkçe|🌐 English|🌐 Türkçe)</a>)', rf"\g<1>{other}\2", s)
        if not calc:
            s = s.replace('"@type": "WebApplication"', '"@type": "WebPage"', 1)
            s = re.sub(r', "applicationCategory": "UtilitiesApplication", "operatingSystem": "Any"', "", s); s = re.sub(r', "offers": \{[^}]*\}', "", s, count=1)
        s = s.replace("</body>", '<script src="/kiv-life.js?v=20270102" defer></script>\n</body>', 1) if "/kiv-life.js" not in s else s
        f.write_text(s, encoding="utf-8")
        made.append("/" + path + "/"); cards.setdefault(cat, []).append(("/" + path + "/", line(p.get("icon"), 8) or "•", title, desc))
    LISTF.write_text(json.dumps(made) + "\n", encoding="utf-8")
    # 4) araç kartı ve kategori düzenlemeleri, yayından kaldırma
    tools = {t["path"]: t for t in d["tools"] if isinstance(t, dict) and PATH.match(str(t.get("path", "")))}
    cov = {c["path"]: c for c in d["categories"] if isinstance(c, dict) and c.get("path") in cats}
    hidden = {u for u, t in tools.items() if t.get("hidden")}
    for u in cats:
        f = ROOT / u.strip("/") / "index.html"; s = f.read_text(encoding="utf-8"); o = s

        def card(m):
            t = tools.get(m[1])
            if not t: return m[0]
            if t.get("hidden"): return swap(m[0], "")
            c = m[0]
            if line(t.get("title"), 70): c = re.sub(r"<b>.*?(\s*<span class=\"tc-badge.*?</span>)?</b>", lambda x: "<b>" + E(line(t["title"], 70)) + (x[1] or "") + "</b>", c, count=1, flags=re.S)
            if line(t.get("descr"), 200): c = re.sub(r"<p>.*?</p>", lambda x: "<p>" + E(line(t["descr"], 200)) + "</p>", c, count=1, flags=re.S)
            if t.get("badge") in ("new", "none"):
                c = re.sub(r'\s*<span class="tc-badge new">.*?</span>', "", c)
                if t["badge"] == "new": c = c.replace("</b>", f' <span class="tc-badge new">{"New" if u.startswith("/en/") else "Yeni"}</span></b>', 1)
            return swap(m[0], c) if c != m[0] else m[0]
        s = re.sub(r'<a class="tool-card" href="([^"]+)">.*?</a>', card, s, flags=re.S)
        if cards.get(u):
            k = re.search(r'class="cat-show ([a-z]+)"', s)[1]
            s = re.sub(r'(<div class="subcat-block [a-z]+" id="sub-0">.*?<div class="tool-grid">)', lambda m: m[1] + "<!--cms:x-->" + "".join(f'<a class="tool-card" href="{h}"><div class="tc-ic {k}">{E(i)}</div><b>{E(t)} <span class="tc-badge new">{"New" if u.startswith("/en/") else "Yeni"}</span></b><p>{E(ds)}</p></a>' for h, i, t, ds in cards[u]) + "<!--/cms:x-->", s, count=1, flags=re.S)
        c = cov.get(u, {})
        if line(c.get("name"), 50): s = re.sub(r"(<!--cat-hero-orig:.*?-->.*?)<h1>(.*?)</h1>", lambda m: m[1] + "<h1>" + swap(m[2], E(line(c["name"], 50))) + "</h1>", s, count=1, flags=re.S)
        if line(c.get("lede"), 240): s = re.sub(r'<p class="cs-lede">(.*?)</p>', lambda m: '<p class="cs-lede">' + swap(m[1], E(line(c["lede"], 240))) + "</p>", s, count=1, flags=re.S)
        if c.get("color") in COLORS:   # renk panelden seçilir; hepsi beyaz yazıyla okunaklı
            a, b = COLORS[c["color"]]; s = s.replace("</head>", f"<!--cms:x--><style>.cat-show,.subcat-block,.tc-ic{{--cat:{a}!important;--cat-tint:{b}!important}}</style><!--/cms:x--></head>", 1)
        if s != o: f.write_text(s, encoding="utf-8")
    for u in hidden:
        f = ROOT / u.strip("/") / "index.html"
        if not f.exists(): continue
        s = f.read_text(encoding="utf-8"); en = u.startswith("/en/")
        s = s.replace("</head>", '<!--cms:x--><meta name="robots" content="noindex"><!--/cms:x--></head>', 1)
        s = re.sub(r"<main[^>]*>", lambda m: m[0] + f'<!--cms:x--><div class="wrap"><p class="cms-off">{"This tool is not available at the moment." if en else "Bu araç şu an yayında değil."} <a href="{"/en/" if en else "/"}">{"All tools" if en else "Tüm araçlar"}</a></p></div><!--/cms:x-->', s, count=1)
        f.write_text(s, encoding="utf-8")
    # 5) arama verisi (elle yazılmış liste bozulmaz; ekler ayrı satırda)
    for l in ("tr", "en"):
        f = ROOT / f"kiv-tools-data.{l}.js"; s = re.sub(r"\n?/\*cms\*/.*?/\*/cms\*/", "", f.read_text(encoding="utf-8"), flags=re.S)
        add = [{"href": h, "title": t, "desc": ds} for c in cards.values() for h, i, t, ds in c if h.startswith("/en/") == (l == "en")]
        ren = {u: line(t.get("title"), 70) for u, t in tools.items() if line(t.get("title"), 70) and u.startswith("/en/") == (l == "en")}; hid = sorted(u for u in hidden if u.startswith("/en/") == (l == "en"))
        if add or ren or hid:
            J = lambda x: json.dumps(x, ensure_ascii=False).replace("<", "\\u003c"); v = "window.KIV_TOOLS_" + l.upper()
            s += f"\n/*cms*/{v}={J(add)}.concat({v}).filter(function(t){{return {J(hid)}.indexOf(t.href)<0}}).map(function(t){{var n={J(ren)}[t.href];return n?{{href:t.href,title:n,desc:t.desc}}:t}});/*/cms*/"
        f.write_text(s, encoding="utf-8")
    # 5b) arama sonucu başlığı ve açıklaması: özgün değerler data/cms-seo.json'da saklanır, panelden silinince geri gelir
    seof = ROOT / "data" / "cms-seo.json"; orig = load(seof, {})
    def setm(u, t, ds):
        f = ROOT / u.strip("/") / "index.html" if u != "/" else ROOT / "index.html"
        if not f.exists(): return None
        s = f.read_text(encoding="utf-8"); o = (html.unescape(re.search(r"<title>([^<]*)", s)[1]), html.unescape(re.search(r'<meta name="description" content="([^"]*)', s)[1]))
        for pat, v in ((r"(<title>)[^<]*", t), (r'(<meta name="description" content=")[^"]*', ds), (r'(property="og:title" content=")[^"]*', t), (r'(property="og:description" content=")[^"]*', ds), (r'(name="twitter:title" content=")[^"]*', t), (r'(name="twitter:description" content=")[^"]*', ds)):
            if v: s = re.sub(pat, lambda m: m[1] + E(v), s, count=1)
        f.write_text(s, encoding="utf-8"); return list(o)
    for u, o in orig.items():
        if PATH.match(u) or u == "/": setm(u, line(o[0], 200), line(o[1], 400))
    orig = {}
    for x in (d.get("seo") or [])[:600]:
        u = str(x.get("path")) if isinstance(x, dict) else ""
        if (PATH.match(u) or u == "/") and u not in made:
            o = setm(u, line(x.get("title"), 70), line(x.get("descr"), 170))
            if o: orig[u] = o
    seof.write_text(json.dumps(orig, ensure_ascii=False) + "\n", encoding="utf-8")
    # 6) site haritası
    offf = ROOT / "data" / "cms-sitemap-off.json"; off = load(offf, [])
    sm, tx = (ROOT / "sitemap.xml").read_text(encoding="utf-8"), (ROOT / "sitemap.txt").read_text(encoding="utf-8")
    sm = sm.replace("</url><url>", "</url>\n<url>")   # her adres kendi satırında
    sm = re.sub(r"<!--cms-->.*?<!--/cms-->\n?", "", sm, flags=re.S)
    for u in load(ROOT / "data" / "cms-sitemap-add.json", []): tx = tx.replace(BASE + u + "\n", "")
    for l in off: sm = sm.replace("</urlset>", l + "\n</urlset>", 1); tx = tx.rstrip("\n") + "\n" + re.search(r"<loc>(.*?)</loc>", l)[1] + "\n"
    off = []
    for u in sorted(hidden):
        m = re.search(r"<url><loc>" + re.escape(BASE + u) + r"</loc>.*?</url>", sm, re.S)
        if m: off.append(m[0]); sm = sm.replace(m[0] + "\n", ""); tx = tx.replace(BASE + u + "\n", "")
    upd = {("/en/" if p.get("lang") == "en" else "/") + str(p.get("slug")) + "/": p.get("updated") for p in d["pages"] if isinstance(p, dict)}
    if made:
        import datetime
        day = lambda u: datetime.datetime.fromtimestamp((upd.get(u) or 0) / 1000, datetime.timezone.utc).strftime("%Y-%m-%d")
        sm = sm.replace("</urlset>", "<!--cms-->" + "\n".join(f"<url><loc>{BASE}{u}</loc><lastmod>{day(u)}</lastmod></url>" for u in made) + "<!--/cms-->\n</urlset>", 1); tx = tx.rstrip("\n") + "\n" + "".join(BASE + u + "\n" for u in made)
    (ROOT / "sitemap.xml").write_text(sm, encoding="utf-8"); (ROOT / "sitemap.txt").write_text(tx, encoding="utf-8")
    offf.write_text(json.dumps(off) + "\n", encoding="utf-8"); (ROOT / "data" / "cms-sitemap-add.json").write_text(json.dumps(made) + "\n", encoding="utf-8")
    print(f"apply_cms: sürüm {d['rev']} · {len(made)} sayfa · {len(tools)} araç düzenlemesi ({len(hidden)} yayından kaldırıldı) · {len(cov)} kategori" + ("".join("\n  ATLANDI " + x for x in skipped)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
