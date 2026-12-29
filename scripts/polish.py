#!/usr/bin/env python3
"""Ortak tasarım katmanı: bütün sayfalara kv-ui.css'i bağlar, üst menüyü tek "Kategoriler" panelinde toplar,
araç kartlarındaki emojileri çizgi ikonlara, "…" ile kesilmiş açıklamaları tam cümleye çevirir.
--reset yaptığı değişiklikleri geri alır; build_all önce onu çağırır, böylece diğer betikler özgün sayfayı görür."""
import html, json, pathlib, re, subprocess, sys
R = pathlib.Path(__file__).resolve().parent.parent; V = "8"
IC = json.loads((R / "scripts/icons-map.json").read_text(encoding="utf-8")); DESC = json.loads((R / "scripts/home-desc.json").read_text(encoding="utf-8"))
def _kisa(d):  # kart açıklaması: "…" ile kesmek yerine tam cümle
    c = re.split(r"(?<=[.!?])\s", d); o = c[0]
    for x in c[1:]:
        if len(o) >= 70 or len(o) + len(x) > 150: break
        o += " " + x
    return o
import build_new_apps as _B
for _p in _B.PAGES: DESC.setdefault("/" + _p["slug"] + "/", _kisa(_p["desc"]))
slug = lambda u: u.strip("/").split("/")[-1]
ico = lambda n: f'<svg class="ki" aria-hidden="true"><use href="/brand/icons.svg?v=2#{n}"/></svg>'
CARD = r'<a class="(?:tool-card|card|cs-card)" href="([^"]+)">'
PNG = '\n<link rel="icon" type="image/png" sizes="192x192" href="/app-icon-192.png">'
def reset(s, home=False):
    s = re.sub(r'<script src="/kv-(?:sonuc|kat)\.js[^>]*></script>\n?', "", s)
    s = re.sub(r'<link rel="stylesheet" href="/kv-ui\.css[^>]*>\n?', "", s)
    s = s.replace(PNG, "").replace("/apple-touch-icon.png?v=2", "/apple-touch-icon.png")
    m = re.search(r'<!--live-->(.+?)<!--/live-->', s, re.S)   # ana sayfanın canlı kartları kategori içinden eski yerine
    if m and home: s = s.replace(m[0], '', 1); i = s.find('<div class="home-section hd-sec'); i = i if i >= 0 else s.index('<div class="home-section home-explore'); s = s[:i] + m[1] + '\n' + s[i:]
    s = re.sub(r"<!--ui-->.*?<!--/ui-->", "", s, flags=re.S)
    s = re.sub(r'(<(?:div|span) class="(?:tc-ic [a-z]+|ic|cs-ic)"(?: aria-hidden="true")?) data-e="([^"]*)">.*?</svg>', lambda m: f"{m[1]}>{html.unescape(m[2])}", s, flags=re.S)
    return s.replace('<a class="nav-today" href="/bugun/">Bugün</a>', '<a class="nav-today" href="/bugun/">🎁 Bugün</a>')
def icon(m, name): return f'{m[1]} data-e="{html.escape(m[2], quote=True)}">{ico(name)}'
def card(m):
    u, b = m[1], m[0]; n = IC.get(slug(u))
    if n: b = re.sub(r'(<(?:div|span) class="(?:tc-ic [a-z]+|ic|cs-ic)"(?: aria-hidden="true")?)>([^<]+)(?=</)', lambda x: icon(x, n), b, count=1)
    if u in DESC: b = re.sub(r"(<(p|small|span)>)[^<]*…(</\2>)", lambda x: x[1] + html.escape(DESC[u], quote=False) + x[3], b, count=1)
    return b
def apply(s, u):
    s = s.replace('<link rel="icon" href="/favicon.svg" type="image/svg+xml">', '<link rel="icon" href="/favicon.svg" type="image/svg+xml">' + PNG, 1).replace('href="/apple-touch-icon.png"', 'href="/apple-touch-icon.png?v=2"')
    en = u.startswith("/en/"); l = lambda a, b: b if en else a
    s = re.sub(CARD + r".*?</a>", card, s, flags=re.S)
    if IC.get(slug(u)): s = re.sub(r'(<div class="row"><span class="ic")>([^<]+)(?=</span><h1)', lambda x: icon(x, IC[slug(u)]), s, count=1)
    s = s.replace('<a class="nav-today" href="/bugun/">🎁 Bugün</a>', '<a class="nav-today" href="/bugun/">Bugün</a>')
    a = f'<!--ui--><button class="nav-all" type="button" aria-expanded="false" aria-controls="kvNav">{l("Kategoriler", "Categories")}{ico("chevron-down")}</button><!--/ui-->'
    b = f'<!--ui--><a class="nav-top" href="{l("/canli-veriler/", "/en/live-data/")}">{l("Canlı veriler", "Live data")}</a><a class="nav-top" href="{l("/araclar/", "/en/tools/")}">{l("Tüm araçlar", "All tools")}</a><!--/ui-->'
    s = s.replace('in ↓</a>', 'in</a>').replace('tools ↓</a>', 'tools</a>')
    if '<nav class="main-nav">' in s:
        i = s.index('<nav class="main-nav">'); j = s.index("</nav>", i) + 6
        s = s[:i] + a + s[i:j].replace('<nav class="main-nav">', '<nav class="main-nav" id="kvNav">', 1) + b + s[j:]
    s = re.sub(r'(<button class="icon-btn search-desktop"[^>]*>.*?</svg>)(</button>)', lambda m: m[1] + f'<!--ui--><span>{l("Araç ara", "Search tools")}</span><kbd>/</kbd><!--/ui-->' + m[2], s, count=1, flags=re.S)
    s = re.sub(r"/kiv-nav\.js\?v=\d+", "/kiv-nav.js?v=20270101", s); s = re.sub(r"/kiv-search\.js\?v=\d+", "/kiv-search.js?v=6", s); s = re.sub(r"/kiv-tools-data\.(tr|en)\.js\?v=\d+", r"/kiv-tools-data.\1.js?v=7", s)
    if 'class="cat-show' in s and 'class="subcat-block' in s: s = s.replace("</body>", f'<script src="/kv-kat.js?v={V}" defer></script>\n</body>', 1)
    s = s.replace('<footer><div class="foot-grid">', '<footer>' + ft(en) + '<div class="foot-grid">', 1)
    s = s.replace('<meta name="viewport"', CSP + '<meta name="viewport"', 1)
    if 'id="result"' in s or "data-a30=" in s: s = s.replace("</body>", f'<script src="/kv-sonuc.js?v={V}" defer></script>\n</body>', 1)
    return s.replace("</head>", f'<link rel="stylesheet" href="/kv-ui.css?v={V}">\n</head>', 1)
def ana(s):
    """Her sayfada tek bir <main>: üreticiler ekleyip kaldırsa da son hâl aynıdır."""
    s = s.replace('<main data-ana>\n', "").replace("</main><!--ana-->\n", "")
    if "<main" in s or 'class="mobile-panel' not in s: return s
    m = s.index('class="mobile-panel'); k = [x for x in (s.find('<section class="cal-hero', m), s.find('<div class="wrap', m)) if x > 0]; j = s.rfind("<footer")
    return s[:min(k)] + "<main data-ana>\n" + s[min(k):j] + "</main><!--ana-->\n" + s[j:] if k and j > min(k) else s
MAIL = "kolayivaroffical@gmail.com"
CSP = """<!--ui--><meta http-equiv="Content-Security-Policy" content="object-src 'none'; base-uri 'self'; form-action 'self'"><!--/ui-->"""
def ft(en):
    d = lambda a, b: b if en else a
    return (f'<!--ui--><div class="ft-ust"><div><p class="ft-b">{d("Bize ulaş", "Get in touch")}</p><p>{d("Yanlış bir sonuç mu gördün, aradığın aracı mı bulamadın? Yaz, okuyoruz.", "Seen a wrong result, or missing a tool? Write to us. We read every message.")}</p></div>'
            f'<div class="ft-d"><a class="ft-p" href="mailto:{MAIL}">{ico("mail-opened")}{d("E-posta gönder", "Send an email")}</a><a href="{d("/iletisim/", "/en/contact/")}">{d("İletişim sayfası", "Contact page")}</a></div></div><!--/ui-->')
def main():
    rs = "--reset" in sys.argv; n = 0
    for f in subprocess.run(["git", "ls-files", "-co", "--exclude-standard", "*.html"], cwd=R, capture_output=True, text=True).stdout.split():
        if f.startswith(("admin-worker", "scripts")) or re.match(r"google[0-9a-f]{8,}\.html$", f): continue
        p = R / f
        if not p.exists(): continue
        o = p.read_text(encoding="utf-8")
        if "kiv-theme.css" not in o: continue
        s = reset(o, rs).replace('<nav class="main-nav" id="kvNav">', '<nav class="main-nav">')
        s = ana(s) if not rs else s.replace('<main data-ana>\n', "").replace("</main><!--ana-->\n", "")
        if not rs: s = apply(s, "/" + f.replace("index.html", ""))
        if s != o: p.write_text(s, encoding="utf-8"); n += 1
    for l in ("tr", "en"):   # arama sonuçlarındaki kesik açıklamalar
        p = R / f"kiv-tools-data.{l}.js"; o = p.read_text(encoding="utf-8")
        s = re.sub(r'("href": "([^"]+)", "title": "[^"]*", "desc": ")((?:[^"\\]|\\.)*…)"', lambda m: m[1] + json.dumps(DESC[m[2]], ensure_ascii=False)[1:-1] + '"' if m[2] in DESC else m[0], o)
        if s != o: p.write_text(s, encoding="utf-8")
    print("polish:", "geri alındı" if rs else "uygulandı", n, "sayfa")
if __name__ == "__main__": main()
