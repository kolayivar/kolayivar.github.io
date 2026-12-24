#!/usr/bin/env python3
"""Kolayı Var arayüz oluşturucu: üst menü, alt bilgi, ana sayfa, kategori sayfaları, araç dizini, canlı veri merkezi, ilgili araçlar.
Tek kaynak: catalog.py + catalog-text.json; yönetim panelindeki düzenlemeler data/cms.json'dan eklenir. Tekrar çalıştırılabilir."""
import glob, hashlib, html, json, pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent; sys.path.insert(0, str(ROOT / "scripts"))
import catalog as K
V = "10.0.0"; BASE = "https://kolayivar.github.io"
E = lambda s: html.escape(str(s), quote=True)
rd = lambda p: (ROOT / p).read_text(encoding="utf-8")
def wr(p, s):
    f = ROOT / p; f.parent.mkdir(parents=True, exist_ok=True)
    if not f.exists() or f.read_text(encoding="utf-8") != s: f.write_text(s, encoding="utf-8"); return 1
    return 0
def js(p, d):
    try: return json.loads(rd(p))
    except Exception: return d
TXT = json.loads(rd("scripts/catalog-text.json")); CMS = js("data/cms.json", {})
OVT = {t["path"]: t for t in CMS.get("tools", []) if isinstance(t, dict) and "path" in t}; OVC = {c["path"]: c for c in CMS.get("categories", []) if isinstance(c, dict) and "path" in c}
cut = lambda v, n: re.sub(r"\s+", " ", str(v or "")).strip()[:n]
okp = lambda u: isinstance(u, str) and re.fullmatch(r"/([a-z0-9-]+/)*", u) is not None
okl = lambda u: isinstance(u, str) and re.fullmatch(r"(/([a-z0-9-]+/)*|https://[^\s\"'<>\\]{3,300})", u) is not None
exists = lambda u: (ROOT / u.strip("/") / "index.html").exists()
def I(n, c=""): return f'<svg class="i{" " + c if c else ""}" aria-hidden="true"><use href="/brand/icons.svg?v=1#{n}"/></svg>'
W = {
 "tr": dict(all="Tüm araçlar", allu="/araclar/", home="/", hn="Ana sayfa", search="Araç ara", ph="Ne yapmak istiyorsun? Örn. maaş, kdv, pdf birleştir", phs="Araç ara…", go="Ara", menu="Menü", close="Kapat", easy="Kolay görünüm: büyük yazı ve yüksek kontrast", lang="English", langs="EN", skip="İçeriğe geç",
            n="{} araç", new="Yeni", live="Canlı", rel="Bunlar da işine yarayabilir", relall="Tüm {} araçları", feat="En çok işe yarayanlar", find="Bu kategoride ara", sort="Sırala", s0="Önerilen", s1="A–Z", s2="Önce yeniler", none="Eşleşen araç yok. Yazımı değiştir ya da tüm araçlarda ara.", others="Diğer kategoriler", allg="Hepsi",
            foot="Günlük hesapların, belgelerin ve takip işlerin için ücretsiz araçlar. Kayıt gerekmez.", fc="Kategoriler", fl="Canlı veriler", fk="Kolayı Var", cookie="Çerez ayarları", copy="Hesaplamalar bilgilendirme amaçlıdır; resmî işlemlerde ilgili kurumun verisini esas al.",
            corp=[("Hakkımızda", "/hakkimizda/"), ("İletişim", "/iletisim/"), ("Gizlilik Politikası", "/gizlilik-politikasi/"), ("Kullanım Koşulları", "/kullanim-kosullari/"), ("Lisanslar", "/licenses/")],
            lives=[("Altın fiyatları", "/altin-fiyatlari/"), ("Döviz kuru", "/doviz-kuru/"), ("Hava durumu", "/hava-durumu/"), ("Son depremler", "/deprem-takip/"), ("Trafik durumu", "/yol-trafik-durumu/"), ("Dünya gündemi", "/dunya-gundemi/")], today=("Bugün", "/bugun/")),
 "en": dict(all="All tools", allu="/en/tools/", home="/en/", hn="Home", search="Search tools", ph="What do you need? e.g. vat, loan, merge pdf", phs="Search tools…", go="Search", menu="Menu", close="Close", easy="Easy view: large text and high contrast", lang="Türkçe", langs="TR", skip="Skip to content",
            n="{} tools", new="New", live="Live", rel="You may also need", relall="All {} tools", feat="Most useful here", find="Search this category", sort="Sort", s0="Suggested", s1="A–Z", s2="Newest first", none="No matching tool. Try another word or search all tools.", others="Other categories", allg="All",
            foot="Free tools for everyday sums, documents and planning. No sign-up needed.", fc="Categories", fl="Live data", fk="Kolayı Var", cookie="Cookie settings", copy="Results are for information only; rely on the official source for formal decisions.",
            corp=[("About", "/en/about/"), ("Contact", "/en/contact/"), ("Privacy Policy", "/en/privacy-policy/"), ("Terms of Use", "/en/terms-of-use/"), ("Licences", "/en/licenses/")],
            lives=[("Gold prices", "/en/gold-prices/"), ("Exchange rate", "/en/exchange-rate/"), ("Weather", "/en/weather/"), ("Earthquakes", "/en/earthquake-tracker/"), ("World news", "/en/world-news/"), ("Space weather", "/en/space-weather/")], today=None)}
CD = {  # kategori tanıtımı ve öne çıkan üç araç
 "tr": {"fin": ("Maaşın, haklarının, bütçenin ve alışverişin hesabı.", ["/brutten-nete-maas-hesaplama/", "/kdv-hesaplama/", "/altin-fiyatlari/"]), "calc": ("Oran, ölçü, tarih ve sağlık için tek adımlık hesaplar.", ["/yuzde-hesaplama/", "/yas-hesaplama/", "/birim-cevirici/"]),
        "edu": ("Puanını hesapla, çalışmanı planla, sınav tarihini kaçırma.", ["/yks-puan-hesaplama/", "/sinav-takvimi/", "/ders-calisma-merkezi/"]), "pdf": ("Belgelerini cihazından çıkarmadan düzenle ve dönüştür.", ["/pdf-birlestirme/", "/resimden-yaziya-ocr/", "/pdf-sikistirma/"]),
        "life": ("Günün, evin, yolun ve resmî işlerin tek yerde.", ["/benim-gunum/", "/namaz-vakitleri/", "/e-devlet-kisayollari/"]), "tech": ("CV'den QR koda, hız testinden güçlü şifreye.", ["/cv-hazirlama/", "/qr-kod-olusturucu/", "/internet-hiz-testi/"]),
        "game": ("Her gün yenilenen kısa zekâ molaları.", ["/gunun-kelimesi/", "/gunluk-sudoku/", "/gunun-quiz/"]), "live": ("Kaynağı ve saati üzerinde yazan güncel veriler.", [])},
 "en": {"fin": ("Pay, tax, budgets and shopping, worked out clearly.", ["/en/vat-calculator/", "/en/loan-calculator/", "/en/envelope-budget/"]), "calc": ("One-step answers for percentages, dates and health.", ["/en/percentage-calculator/", "/en/age-calculator/", "/en/bmi-calculator/"]),
        "edu": ("Work out grades and plan your study time.", ["/en/gpa-calculator/", "/en/study-hub/", "/en/flashcards/"]), "pdf": ("Edit and convert documents without uploading them.", ["/en/merge-pdf/", "/en/image-to-text-ocr/", "/en/compress-pdf/"]),
        "life": ("Your day, home and family in one place.", ["/en/my-day/", "/en/family-calendar/", "/en/weather/"]), "tech": ("Resumes, QR codes, speed tests and strong passwords.", ["/en/resume-builder/", "/en/qr-code-generator/", "/en/internet-speed-test/"]),
        "game": ("Free games and something light.", ["/en/free-games/", "/en/zodiac-sign-calculator/"]), "live": ("Current figures with source and time on each one.", [])}}


class Site:
    def __init__(s, l):
        s.l, s.w = l, W[l]; s.t = K.tools(l); hid = {u for u, t in OVT.items() if t.get("hidden")}; s.hidden = hid
        s.cats = []
        for k, a, b, na, nb, ic in K.CATS:
            u = a if l == "tr" else b; o = OVC.get(u, {}); s.cats.append(dict(k=k, u=u, n=cut(o.get("name"), 50) or (na if l == "tr" else nb), i=ic, d=cut(o.get("lede"), 240) or CD[l][k][0], ord=o.get("ord") or 50, off=bool(o.get("hidden"))))
        s.cats.sort(key=lambda c: c["ord"]); s.by = {c["k"]: c for c in s.cats}
        pre = "/en/" if l == "en" else "/"; new, live = K.NEW[l], K.LIVE[l]; s.groups = {}
        for u, t in s.t.items():
            x = TXT[u]; o = OVT.get(u, {}); t.update(u=u, t=cut(o.get("title"), 70) or x.get("s") or x["t"], full=x["t"], d=cut(o.get("descr"), 200) or x["d"], live=t["slug"] in live, new=t["slug"] in new)
            if o.get("badge") == "new": t["new"] = True
            if o.get("badge") == "none": t["new"] = False
        for p in CMS.get("pages", []):   # panelden eklenen sayfalar
            u = pre + str(p.get("slug", "")) + "/"
            if p.get("lang") != l or not okp(u) or not exists(u): continue
            c = next((c for c in s.cats if c["u"] == p.get("cat")), None) or s.by["live" if K.SUB.get(p.get("cat")) else "life"]
            g = next((v["group"] for v in s.t.values() if v["cat"] == c["k"]), "")
            s.t[u] = dict(cat=c["k"], group=g, slug=p["slug"], icon="file-text" if p.get("kind") != "tool" else "calculator", emoji=cut(p.get("icon"), 8), u=u, t=cut(p["title"], 70), full=cut(p["title"], 70), d=cut(p["descr"], 160), live=False, new=True)
        for u in list(s.t):
            if u in hid or not exists(u): del s.t[u]
        for u, t in s.t.items(): s.groups.setdefault(t["cat"], {}).setdefault(t["group"], []).append(t)
        s.count = len(s.t)
    def of(s, k): return [t for t in s.t.values() if t["cat"] == k]
    def pick(s, us): return [s.t[u] for u in us if u in s.t]
S = {l: Site(l) for l in ("tr", "en")}
tag = lambda t, w: f'<em class="tg live">{w["live"]}</em>' if t["live"] else f'<em class="tg">{w["new"]}</em>' if t["new"] else ""


# ------------------------------------------------------------------ üst menü, arama, mobil menü, alt bilgi
def top(l, alt, cur):
    s, w = S[l], W[l]; nav = mob = ""
    for c in s.cats:
        gs = s.groups.get(c["k"], {}); act = ' aria-current="true"' if cur == c["k"] else ""
        extra = [(w["fl"], [dict(u=u, t=n) for n, u in w["lives"]])] if c["k"] == "live" else []
        lists = (extra if c["k"] == "live" else []) + [(g, ts) for g, ts in gs.items()]
        cols = "".join(f'<div class="mg-c"><p>{E(g)}</p>' + "".join(f'<a href="{t["u"]}">{E(t["t"])}</a>' for t in ts if not (c["k"] == "live" and g != w["fl"] and any(t["u"] == x[1] for x in w["lives"]))) + "</div>" for g, ts in lists)
        nav += f'<div class="nav-item"><button class="nav-btn" type="button" aria-expanded="false"{act}>{E(c["n"])}{I("chevron-down")}</button><div class="mega"><div class="mg-h"><img src="/brand/tiles/{c["k"]}.svg" width="72" height="72" alt="" loading="lazy"><div><b>{E(c["n"])}</b><span>{E(c["d"])}</span><a href="{c["u"]}">{E(w["relall"].format(c["n"]))}{I("arrow-right")}</a></div></div><div class="mg-g">{cols}</div></div></div>'
        mob += f'<a href="{c["u"]}"{act}>{I(c["i"])}<span>{E(c["n"])}</span><small>{len(s.of(c["k"])) if c["k"] != "live" else ""}</small></a>'
    return (f'<!--ui:top--><a class="skip" href="#icerik">{w["skip"]}</a><header class="site"><div class="header-inner"><a class="logo" href="{w["home"]}" aria-label="Kolayı Var, {w["hn"].lower()}"><img src="/brand/icon.svg" width="34" height="34" alt=""><span>Kolayı Var</span></a>'
            f'<nav class="main-nav" aria-label="{w["fc"]}">{nav}</nav><div class="header-actions"><button class="hd-s" type="button" data-open-search aria-label="{w["phs"]}">{I("search")}<span>{w["phs"]}</span><kbd>/</kbd></button>'
            f'<button class="hd-i" type="button" id="kv-easy-fab" aria-pressed="false" aria-label="{w["easy"]}" title="{w["easy"].split(":")[0]}">{I("accessible")}</button><a class="hd-l" href="{alt}" lang="{"en" if l == "tr" else "tr"}" aria-label="{w["langs"]}, {w["lang"]}">{w["langs"]}</a>'
            f'<button class="hd-i hd-m" type="button" data-open-mobile aria-label="{w["menu"]}" aria-expanded="false">{I("menu-2")}</button></div></div></header>'
            f'<div class="kv-so" id="searchOverlay" hidden><div class="kv-sd" role="dialog" aria-modal="true" aria-label="{w["search"]}"><div class="kv-sf">{I("search")}<input type="search" placeholder="{w["ph"]}" aria-label="{w["search"]}" autocomplete="off" data-kv-search><button type="button" data-close-search aria-label="{w["close"]}">{I("x")}</button></div><div class="kv-sr" data-kv-results></div></div></div>'
            f'<div class="kv-mo" id="mobilePanel" hidden><div class="kv-mp" role="dialog" aria-modal="true" aria-label="{w["menu"]}"><div class="kv-mh"><b>{w["menu"]}</b><button type="button" class="hd-i" data-close-mobile aria-label="{w["close"]}">{I("x")}</button></div><nav aria-label="{w["menu"]}">{mob}<a class="all" href="{w["allu"]}">{I("list-details")}<span>{w["all"]}</span><small>{s.count}</small></a>'
            + (f'<a href="{w["today"][1]}">{I("calendar")}<span>{w["today"][0]}</span></a>' if w["today"] else "") + f'<a href="{alt}">{I("language")}<span>{w["lang"]}</span></a></nav></div></div><span id="icerik" tabindex="-1"></span><!--/ui:top-->')


def foot(l, alt):
    s, w = S[l], W[l]; li = lambda xs: "".join(f'<li><a href="{u}">{E(n)}</a></li>' for n, u in xs)
    return (f'<footer class="kf"><div class="kf-b" aria-hidden="true"></div><div class="kf-in"><div class="kf-a"><a class="logo" href="{w["home"]}"><img src="/brand/icon.svg" width="38" height="38" alt="" loading="lazy"><span>Kolayı Var</span></a><p>{w["foot"]}</p><a class="kf-all" href="{w["allu"]}">{w["all"]} ({s.count}){I("arrow-right")}</a></div>'
            f'<div><h2>{w["fc"]}</h2><ul>{li([(c["n"], c["u"]) for c in s.cats])}</ul></div><div><h2>{w["fl"]}</h2><ul>{li(w["lives"])}</ul></div><div><h2>{w["fk"]}</h2><ul>{li(([w["today"]] if w["today"] else []) + w["corp"])}<li><a href="{alt}">{w["lang"]}</a></li><li><button type="button" data-kv-cookies>{w["cookie"]}</button></li></ul></div></div>'
            f'<div class="kf-c"><p>© 2026 Kolayı Var</p><p>{w["copy"]}</p></div></footer>')


# ------------------------------------------------------------------ satırlar
def row(t, w, h="h3"): return f'<a class="tr" href="{t["u"]}" data-n="{E(t["t"].lower())}" data-new="{int(t["new"])}"><span class="ti">{I(t["icon"])}</span><span><b>{E(t["t"])}{tag(t, w)}</b><small>{E(t["d"])}</small></span></a>'
def mini(t, w): return f'<a class="tm" href="{t["u"]}">{I(t["icon"])}<span>{E(t["t"])}</span></a>'


def related(u, l):
    s, w = S[l], W[l]; t = s.t.get(u)
    if not t: return ""
    same = [x for x in s.of(t["cat"]) if x["group"] == t["group"] and x is not t]; rest = [x for x in s.of(t["cat"]) if x["group"] != t["group"]]
    if t["cat"] == "live": rest += s.pick([x[1] for x in w["lives"]])
    pick = []; [pick.append(x) for x in same + s.pick(CD[l][t["cat"]][1]) + rest if x is not t and x not in pick]; c = s.by[t["cat"]]
    return f'<section class="related-tools"><h2>{w["rel"]}</h2><div class="rl">{"".join(mini(x, w) for x in pick[:7])}</div><p class="related-all"><a href="{c["u"]}">{E(w["relall"].format(c["n"]))}{I("arrow-right")}</a></p></section>'


def catpage(u, k, l):
    s, w = S[l], W[l]; c = s.by[k]; ts = s.of(k); gs = s.groups[k]; f = s.pick(CD[l][k][1])[:3]; old = rd(u.strip("/") + "/index.html")
    h1 = cut(OVC.get(u, {}).get("name"), 50) or TITLES[u]
    fe = f'<div class="cf"><h2 class="sr-only">{w["feat"]}</h2>' + "".join(f'<a href="{t["u"]}"><span class="ti">{I(t["icon"])}</span><b>{E(t["t"])}{tag(t, w)}</b><small>{E(t["d"])}</small></a>' for t in f) + "</div>" if len(ts) > 6 and len(f) == 3 else ""
    bar = (f'<div class="cb" data-kv-filter><label class="cb-q">{I("search")}<span class="sr-only">{w["find"]}</span><input type="search" placeholder="{w["find"]}" autocomplete="off"></label><div class="cb-g" role="group" aria-label="{w["fc"]}"><button type="button" aria-pressed="true" data-g="">{w["allg"]}</button>' + "".join(f'<button type="button" aria-pressed="false" data-g="g{i}">{E(g)}</button>' for i, g in enumerate(gs))
           + f'</div><label class="cb-s">{w["sort"]}<select><option value="">{w["s0"]}</option><option value="az">{w["s1"]}</option><option value="new">{w["s2"]}</option></select></label></div>') if len(ts) > 6 else ""
    body = "".join(f'<section class="cg" id="g{i}"><h2>{E(g)}</h2><div class="tl">{"".join(row(t, w) for t in x)}</div></section>' for i, (g, x) in enumerate(gs.items()))
    oth = "".join(f'<a href="{x["u"]}"><img src="/brand/tiles/{x["k"]}.svg" width="56" height="56" alt="" loading="lazy"><span>{E(x["n"])}</span></a>' for x in s.cats if x["k"] != k)
    return (f'<main class="cat-page"><section class="cat-show {k}"><div class="ch"><div><div class="crumb"><a href="{w["home"]}">{w["hn"]}</a>{I("chevron-right")}<span>{E(c["n"])}</span></div><h1>{E(h1)}</h1><p class="cs-lede">{E(c["d"])}</p><p class="ch-n">{w["n"].format(len(ts))}</p></div><img src="/brand/tiles/{k}.svg" width="220" height="220" alt=""></div></section><!--/cat-show-->'
            f'<div class="wrap">{fe}{bar}<div class="cats-l">{body}</div><p class="none" hidden>{w["none"]}</p><section class="co"><h2>{w["others"]}</h2><div>{oth}</div></section></div></main>')


TITLES = {}
def sync_main(s, new): return re.sub(r"<main[^>]*>.*</main>", lambda m: new, s, count=1, flags=re.S)
def meta(s, title, desc, url, alts, ld):
    for pat, v in [(r"(<title>)[^<]*", title), (r'(<meta name="description" content=")[^"]*', desc), (r'(property="og:description" content=")[^"]*', desc), (r'(name="twitter:description" content=")[^"]*', desc), (r'(property="og:title" content=")[^"]*', title), (r'(name="twitter:title" content=")[^"]*', title), (r'(rel="canonical" href=")[^"]*', BASE + url), (r'(property="og:url" content=")[^"]*', BASE + url),
                   (r'(hreflang="tr" href=")[^"]*', BASE + alts[0]), (r'(hreflang="en" href=")[^"]*', BASE + alts[1]), (r'(hreflang="x-default" href=")[^"]*', BASE + alts[1])]: s, n = re.subn(pat, lambda m: m[1] + E(v), s, count=1); assert n, pat
    s = re.sub(r'<script type="application/ld\+json">.*?</script>\n?', "", s, flags=re.S)
    return s.replace("</head>", '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False).replace("<", "\\u003c") + "</script>\n</head>", 1)


def itemlist(name, url, l, ts): return {"@context": "https://schema.org", "@graph": [{"@type": "CollectionPage", "name": name, "url": BASE + url, "inLanguage": l, "mainEntity": {"@type": "ItemList", "numberOfItems": len(ts), "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": t["full"], "url": BASE + t["u"]} for i, t in enumerate(ts)]}},
                                 {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": W[l]["hn"], "item": BASE + W[l]["home"]}, {"@type": "ListItem", "position": 2, "name": name, "item": BASE + url}]}]}


def directory(l):
    s, w = S[l], W[l]; tr = l == "tr"; n = s.count
    chips = f'<button type="button" aria-pressed="true" data-g="">{w["allg"]}</button>' + "".join(f'<button type="button" aria-pressed="false" data-g="c-{c["k"]}">{E(c["n"])}</button>' for c in s.cats)
    body = "".join(f'<section class="cg" id="c-{c["k"]}"><h2><img src="/brand/tiles/{c["k"]}.svg" width="40" height="40" alt="" loading="lazy"><a href="{c["u"]}">{E(c["n"])}</a></h2><div class="tl">{"".join(row(t, w) for t in s.of(c["k"]))}</div></section>' for c in s.cats)
    h, d = ("Tüm araçlar", f"{n} ücretsiz araç. Adını yaz, kategorisini seç ya da alfabetik sırala.") if tr else ("All tools", f"{n} free tools. Type a name, pick a category or sort alphabetically.")
    m = (f'<main class="cat-page"><section class="cat-show all"><div class="ch"><div><div class="crumb"><a href="{w["home"]}">{w["hn"]}</a>{I("chevron-right")}<span>{h}</span></div><h1>{h}</h1><p class="cs-lede">{d}</p></div></div></section><div class="wrap"><div class="cb" data-kv-filter><label class="cb-q">{I("search")}<span class="sr-only">{w["search"]}</span><input type="search" placeholder="{w["phs"]}" autocomplete="off"></label>'
         f'<div class="cb-g" role="group" aria-label="{w["fc"]}">{chips}</div><label class="cb-s">{w["sort"]}<select><option value="">{w["s0"]}</option><option value="az">{w["s1"]}</option><option value="new">{w["s2"]}</option></select></label></div><div class="cats-l">{body}</div><p class="none" hidden>{w["none"]}</p></div></main>')
    k = n // 10 * 10
    return m, (f"Tüm Araçlar: {k}+ Ücretsiz Hesaplama ve Günlük Araç | Kolayı Var" if tr else f"All Tools: {k}+ Free Calculators and Everyday Tools"), (f"Kolayı Var'daki {n} ücretsiz aracın tam listesi: maaş, KDV, sınav puanı, PDF, takip ve canlı veri araçlarını ara, filtrele, sırala." if tr else f"The full list of {n} free tools: VAT, loans, grades, PDFs, planners and live data. Search, filter and sort them."), itemlist(h, w["allu"], l, list(s.t.values()))


import ui_home   # noqa: E402
ui_home.__dict__.update({k: v for k, v in globals().items() if k in ("S", "W", "I", "E", "K", "CD", "CMS", "TITLES", "ROOT", "cut", "okp", "okl", "js", "tag", "row", "mini", "sync_main", "itemlist", "re", "json", "html", "rd", "exists")}); home, livehub = ui_home.home, ui_home.livehub


def main():
    pages = [p for p in glob.glob("**/index.html", root_dir=ROOT, recursive=True) if not p.startswith(("node_modules", "admin-worker", "scripts"))] + ["404.html"]
    TITLES.update(json.loads(rd("scripts/catalog-titles.json")))   # kategori sayfalarının özgün başlıkları
    catu = {(c[1] if l == "tr" else c[2]): (c[0], l) for c in K.CATS for l in ("tr", "en")}
    made = {"/araclar/": ("tr", directory), "/en/tools/": ("en", directory), "/canli-veriler/": ("tr", livehub), "/en/live-data/": ("en", livehub)}
    pair = {"/araclar/": "/en/tools/", "/canli-veriler/": "/en/live-data/"}; tpl = {"tr": "kdv-hesaplama", "en": "en/vat-calculator"}
    for u, (l, fn) in made.items():
        s = rd(tpl[l] + "/index.html"); m, title, desc, ld = fn(l); a = [(x, y) for x, y in pair.items() if u in (x, y)][0]
        s = sync_main(s, m); s = re.sub(r'<script src="/app\.js[^"]*"[^>]*></script>\n?', "", s); s = meta(s, title, desc, u, a, ld); s = re.sub(r'<!--ui:alt [^>]*-->', "", s).replace("<body>", f"<body><!--ui:alt {a[1] if l == 'tr' else a[0]}-->", 1); wr(u.strip("/") + "/index.html", s)
        if u.strip("/") + "/index.html" not in pages: pages.append(u.strip("/") + "/index.html")
    ch = 0
    for p in pages:
        s = rd(p); u = "/" + p[:-10] if p != "404.html" else "/404/"; l = "en" if u.startswith("/en/") else "tr"; o = s; t = S[l].t.get(u)
        am = re.search(r"<!--ui:alt ([^ ]*)-->", s) or re.search(r'<a class="(?:pill-btn|hd-l)" href="([^"]+)"', s); alt = am[1] if am else ""
        hl = re.search(r'hreflang="%s" href="%s([^"]*)"' % ("en" if l == "tr" else "tr", re.escape(BASE)), s)
        if hl and exists(hl[1]): alt = hl[1]
        if alt.startswith("/en/") == (l == "en") or not alt: alt = "/en/" if l == "tr" else "/"
        cur = catu[u][0] if u in catu else "live" if u in K.SUB else t["cat"] if t else ""
        if u in ("/", "/en/"): s = home(l, s)
        elif u in catu and u not in made: s = sync_main(s, catpage(u, catu[u][0], l)) if "<main" in s else re.sub(r'(<!--/ui:top-->|<a class="m-today-link" style="[^"]*"[^>]*>.*?</a>\s*</div>).*?(?=<footer)', lambda m: m[1] + catpage(u, catu[u][0], l), s, count=1, flags=re.S)
        elif u in K.SUB: s = subcat(s, u, l)
        T, F = top(l, alt, cur), foot(l, alt)
        if "<!--ui:top-->" in s: s = re.sub(r"<!--ui:top-->.*?<!--/ui:top-->", lambda m: T, s, count=1, flags=re.S)
        elif '<header class="site">' in s: s, n = re.subn(r'<header class="site">.*?<a class="m-today-link" style="[^"]*"[^>]*>.*?</a>\s*</div>', lambda m: T, s, count=1, flags=re.S); assert n, p
        elif p == "404.html": s, n = re.subn(r'<header class="top">.*?</header>', lambda m: T, s, count=1, flags=re.S)
        else: s, n = re.subn(r'<header class="topbar">(\s*<script src="/consent[^>]*></script>)?.*?</header>', lambda m: (m[1] or "").strip() + T, s, count=1, flags=re.S); assert n, p
        s, n = re.subn(r"<footer.*?</footer>", lambda m: F, s, count=1, flags=re.S); assert n, p
        if t or u == "/bugun/": s = unify(s, u, l)
        s = tool(s, u, l, t)
        s = demoji(s, l)
        s = re.sub(r'<link rel="stylesheet" href="/(?:kiv-system|kiv-theme|kv|style|yeni-ozellikler)\.css[^"]*">\n?', "", s); s = re.sub(r'<link rel="preload" href="/fonts/[^>]*>', "", s)
        s = s.replace("</head>", f'<link rel="preload" href="/fonts/schibsted-latin.woff2" as="font" type="font/woff2" crossorigin>' + (f'<link rel="preload" href="/fonts/schibsted-latin-ext.woff2" as="font" type="font/woff2" crossorigin>' if l == "tr" else "") + f'<link rel="stylesheet" href="/kv.css?v={V}">\n</head>', 1)
        s = re.sub(r'<meta name="theme-color" content="[^"]*">', '<meta name="theme-color" content="#0F2263">', s)
        s = re.sub(r'<script src="/(?:kiv-tools-data\.(?:tr|en)|kiv-nav|kiv-search|kiv-life|kv-ui)\.js[^"]*"[^>]*></script>\n?', "", s); s = s.replace("</body>", f'<script src="/kv-ui.js?v={V}" defer></script>\n<script src="/kiv-life.js?v={V}" defer></script>\n</body>', 1)
        s = re.sub(r'<script src="/kv-home\.js[^"]*"[^>]*></script>\n?', "", s)
        if re.search(r"data-kv-(?:traffic|gold|quakes|fxchart|quick|status)", s): s = s.replace("</body>", f'<script src="/kv-home.js?v={V}" defer></script>\n</body>', 1)
        s = re.sub(r'(<script[^>]*src=")(/(?!consent\.js|kv-ui|kv-home|kiv-life|lib/)[\w./-]+\.js)(?:\?v=[^"]*)?"', lambda m: f'{m[1]}{m[2]}{ver(m[2])}"', s)
        s = re.sub(r"\n{3,}", "\n\n", s); s = re.sub(r"\n\n(</head>|</body>)", r"\n\1", s)
        if s != o: ch += wr(p, s)
    for l in ("tr", "en"):   # arama dizini: ilk odaklanmada indirilir
        s = S[l]; wr(f"data/tools-{l}.json", json.dumps([[t["u"], t["t"], t["d"], t["icon"], s.by[t["cat"]]["n"], t["full"] if t["full"] != t["t"] else ""] for t in s.t.values()], ensure_ascii=False, separators=(",", ":")) + "\n")
    idx = {"categories": [dict(path=c["u"], key=c["k"], lang=l, name=TITLES.get(c["u"], c["n"]), lede=CD[l][c["k"]][0], n=len(S[l].of(c["k"]))) for l in ("tr", "en") for c in S[l].cats], "tools": [dict(path=u, title=TXT[u].get("s") or TXT[u]["t"], desc=TXT[u]["d"], cat=[c for c in S[l].cats if c["k"] == t["cat"]][0]["u"], lang=l) for l in ("tr", "en") for u, t in K.tools(l).items()]}
    wr("data/site-index.json", json.dumps(idx, ensure_ascii=False, separators=(",", ":")) + "\n")
    sitemap(made, pair); print(f"ui: {ch} sayfa güncellendi · {S['tr'].count} TR, {S['en'].count} EN araç")


def sitemap(made, pair):
    x, t = rd("sitemap.xml"), rd("sitemap.txt")
    for a, b in pair.items():
        for u in (a, b):
            if f"<loc>{BASE}{u}</loc>" not in x: x = x.replace("</urlset>", f'<url><loc>{BASE}{u}</loc><lastmod>2026-12-24</lastmod><xhtml:link rel="alternate" hreflang="tr" href="{BASE}{a}"/><xhtml:link rel="alternate" hreflang="en" href="{BASE}{b}"/></url>\n</urlset>')
            if BASE + u + "\n" not in t: t = t.rstrip("\n") + "\n" + BASE + u + "\n"
    wr("sitemap.xml", x); wr("sitemap.txt", t)


def subcat(s, u, l):
    """Tek araçlı eski kategori sayfaları: adresi ve başlığı korunur, araca ve canlı veri merkezine götürür."""
    w = W[l]; k = K.SUB[u]; tu = {"eq": ("/deprem-takip/", "/en/earthquake-tracker/"), "air": ("/hava-kalitesi/", "/en/air-quality/"), "news": ("/dunya-gundemi/", "/en/world-news/"), "space": ("/uzay-havasi/", "/en/space-weather/")}[k][l == "en"]
    t = S[l].t.get(tu) or dict(u=tu, icon="activity", t=TXT[tu]["t"], d=TXT[tu]["d"], live=True, new=False); live = S[l].by["live"]; more = [x for x in S[l].of("live") if x["u"] != tu] + S[l].pick([x[1] for x in w["lives"]]); seen = set(); more = [x for x in more if x["u"] != tu and not (x["u"] in seen or seen.add(x["u"]))]
    d = html.unescape(re.search(r'<meta name="description" content="([^"]*)', s)[1])
    m = (f'<main class="cat-page"><section class="cat-show live"><div class="ch"><div><div class="crumb"><a href="{w["home"]}">{w["hn"]}</a>{I("chevron-right")}<a href="{live["u"]}">{E(live["n"])}</a>{I("chevron-right")}<span>{E(TITLES[u])}</span></div><h1>{E(TITLES[u])}</h1><p class="cs-lede">{E(d)}</p></div><img src="/brand/tiles/live.svg" width="220" height="220" alt=""></div></section><!--/cat-show--><div class="wrap"><div class="cf one"><a href="{t["u"]}"><span class="ti">{I(t["icon"])}</span><b>{E(t["t"])}{tag(t, w)}</b><small>{E(t["d"])}</small></a></div>'
         f'<section class="cg"><h2>{E(w["relall"].format(live["n"]))}</h2><div class="tl">{"".join(row(x, w) for x in more[:8])}</div></section></div></main>')
    return sync_main(s, m) if "<main" in s else re.sub(r'(<!--/ui:top-->|<a class="m-today-link" style="[^"]*"[^>]*>.*?</a>\s*</div>).*?(?=<footer)', lambda x: x[1] + m, s, count=1, flags=re.S)


WIDE = "cv-hazirlama resume-builder teklif-olusturucu quote-maker etiket-tasarimci label-maker piksel-atolyesi fotograf-duzenleme photo-editor belge-tarayici document-scanner ders-programi class-timetable deprem-takip earthquake-tracker dunya-gundemi world-news gunluk-yasam zihin-arenasi haftalik-yemek-plani meal-planner hava-kalitesi air-quality gunun-kelimesi gunluk-plan".split()
def block(s, m):
    """m ile başlayan öğenin kapanışına kadar olan aralığı döndürür."""
    n = re.match(r"<(\w+)", s[m:])[1]; d = 0
    for x in re.finditer(rf"<(/?){n}\b[^>]*>", s[m:]):
        d += -1 if x[1] else 1
        if not d: return m, m + x.end()
def drop(s, pat):
    while (m := re.search(pat, s)):
        a, b = block(s, m.start()); s = s[:a] + s[b:]
    return s
def unify(s, u, l):
    """Kendi karşılama alanı olan eski sayfaları ortak araç başlığına geçirir; betiklerin kullandığı kimlikli öğeler korunur."""
    if 'class="thead' in s: return s
    m = re.search(r'<(?:section|div)[^>]*class="(?:fresh-hero|sec-head|wx-intro|quiz-hero|math-hero|plan-hero|life-hero|today-hero|arena-hero|hero)"[^>]*>', s)
    if not m: return s
    a, b = block(s, m.start()); x = s[a:b]; x = x[x.index(">") + 1:x.rindex("<")]
    h = re.search(r"<h1([^>]*)>(.*?)</h1>\s*(<p[^>]*>.*?</p>)?", x, re.S); ttl = re.sub(r"<[^>]+>", "", h[2]).strip().rstrip("."); p = re.sub(r"<p[^>]*>", "<p>", h[3] or "")
    x = x.replace(h[0], ""); keep = "".join(re.findall(r'<(?:span|div|p|b)[^>]*\bid="[^"]*(?:date|today)"[^>]*>\s*</(?:span|div|p|b)>', x))
    for d in (r'<\w+[^>]*class="[^"]*(?:eyebrow|pill|-tag|orb|plan-date|hero-art|pulse)[^"]*"[^>]*>', r'<\w+[^>]*aria-hidden="true"[^>]*>', r'<\w+[^>]*\bid="[^"]*(?:date|today)"[^>]*>\s*</'): x = drop(x, d)
    x = re.sub(r"<div>\s*</div>", "", x).strip()
    i = re.search(r'id="[^"]*"', h[1]); i = " " + i[0] if i else ""
    th = f'<section class="thead"><div class="wrap"><div class="crumb"></div>\n<div class="row"><span class="ic"></span><h1{i}>{ttl}</h1></div>\n{p}' + (f'<p class="tmeta">{re.sub(r"<(/?)(?:div|p)", "<\\1span", keep)}</p>' if keep else "") + "</div></section>"
    s = s[:a] + (f'<div class="tstart">{x}</div>' if re.sub(r"<[^>]+>|\s", "", x) or "id=" in x else "") + s[b:]
    s = re.sub(r'<nav[^>]*(?:Sayfa konumu|fresh-muted)[^>]*>.*?</nav>', "", s, count=1, flags=re.S); j = re.search(r"<main[^>]*>", s) or re.search(r"<!--/ui:top-->", s)
    return s[:j.end()] + (th if j[0].startswith("<main") else "<main>" + th) + s[j.end():]
EMO = r"(?:[\U0001F000-\U0001FAFF\u2600-\u27BF\u2B00-\u2BFF\u231A-\u23FF\u2190-\u21FF][\uFE0F\u200D\U0001F3FB-\U0001F3FF]*)+"
EM = {"⬆": "upload", "📂": "folder", "🌙": "moon", "🎓": "school", "💧": "droplet", "🛒": "shopping-cart", "🍲": "tools-kitchen-2", "📚": "book", "☁": "cloud", "✨": "sparkles", "📝": "file-text", "✓": "check", "🎮": "device-gamepad-2", "☀": "sun-high"}
def demoji(s, l):
    """Durağan sayfalardaki emoji simgeleri tek çizgi ikon setine çevirir; oyun içeriği ve paylaşım metinleri değişmez."""
    ps = re.split(r"(<script.*?</script>)", s, flags=re.S)
    for i in range(0, len(ps), 2):
        x = ps[i]
        def r(m):
            e = m[3].strip().replace("\ufe0f", ""); u = re.search(r'<a\b[^>]*href="([^"]+)"[^>]*>(?:(?!</a>).)*$', x[max(0, m.start() - 400):m.start()], re.S)
            n = (S[l].t.get(u[1], {}).get("icon") if u else None) or EM.get(e); return f"<{m[1]}{m[2]}>{I(n)}</{m[1]}>" if n else ""
        x = re.sub(rf"<(span|i|div)([^>]*)>\s*({EMO})\s*</\1>", lambda m: m[0] if re.search(r"id=|key|tile|cell", m[2]) else r(m), x)
        x = re.sub(rf"\s*🔒️?\s*(?=<|[A-ZÇĞİÖŞÜa-z])", " ", x) if "🔒" in x else x
        ps[i] = re.sub(rf"(<(?:h2|h3|h4|button|summary|legend|label|a|option|b|strong|p)\b[^>]*>)\s*{EMO}\s+(?=\w)", r"\1", x)
    s = "".join(ps)
    s = re.sub(r'<h2[^>]*>(?:Başka bir şey dene|Diğer araçlar)</h2>\s*<nav class="fresh-links".*?</nav>', "", s, flags=re.S)
    for a, b in (("sağ alt köşesindeki 🔍 düğmesiyle", "üst menüsündeki erişilebilirlik düğmesiyle"), ("Sağ alttaki 🔍 düğmesine", "Üst menüdeki erişilebilirlik düğmesine"), ("Use the 🔍 button at the bottom right of any page", "Use the accessibility button in the top bar of any page"), ("Press the 🔍 button at the bottom right,", "Press the accessibility button in the top bar,")): s = s.replace(a, b)
    return s
_v = {}
def ver(u):
    """Betik değişince adresi de değişsin; tarayıcı eski sürümü önbellekten vermesin."""
    if u not in _v: f = ROOT / u.lstrip("/"); _v[u] = "?v=" + hashlib.sha1(f.read_bytes()).hexdigest()[:8] if f.exists() else ""
    return _v[u]
def body(s, cls="", **d):
    """body etiketinin sınıfını yazar; sayfa betiklerinin okuduğu diğer nitelikleri korur."""
    def r(m):
        a = re.sub(r'\s(?:class|data-cat)="([^"]*)"', "", m[1]); own = [c for c in re.findall(r'class="([^"]*)"', m[1])]; own = [c for c in (own[0].split() if own else []) if c not in ("pg-tool", "wide", "pg-home")]
        k = " ".join((cls.split() + own)); return "<body" + (f' class="{k}"' if k else "") + "".join(f' data-{x}="{y}"' for x, y in d.items()) + a + ">"
    return re.sub(r"<body([^>]*)>", r, s, count=1)
def tool(s, u, l, t):
    """Araç sayfası: ikon, ekmek kırıntısı, ilgili araçlar ve sayfa sınıfı."""
    s = re.sub(r'\n*<section class="related-tools">.*?</section>', "", s, flags=re.S)
    if u == "/bugun/": s = re.sub(r'<div class="crumb">.*?</div>', lambda m: f'<div class="crumb"><a href="/">{W[l]["hn"]}</a>{I("chevron-right")}<span>Bugün</span></div>', s, count=1, flags=re.S); s = re.sub(r'<span class="ic">.*?</span>', lambda m: f'<span class="ic">{I("calendar")}</span>', s, count=1, flags=re.S); return body(s, "pg-tool wide")
    if not t: return body(s, "pg-home" if u in ("/", "/en/") else "")
    w = W[l]; c = S[l].by[t["cat"]]; b = "pg-tool" + (" wide" if u.strip("/").split("/")[-1] in WIDE else "")
    s = body(s, b, cat=t["cat"])
    crumb = f'<div class="crumb"><a href="{w["home"]}">{w["hn"]}</a>{I("chevron-right")}<a href="{c["u"]}">{E(c["n"])}</a></div>'
    s = re.sub(r'<div class="crumb">.*?</div>', lambda m: crumb, s, count=1, flags=re.S)
    s = re.sub(r'(<section class="thead">.*?)<span class="ic">.*?</span>(?=\s*<h1)', lambda m: m[1] + f'<span class="ic">{I(t["icon"])}</span>', s, count=1, flags=re.S)
    if "</main>" not in s: s = re.sub(r"(<!--/ui:top-->)(.*?)(?=<footer)", lambda m: m[1] + ("" if "<main>" in m[2] else "<main>") + m[2] + "</main>\n", s, count=1, flags=re.S)
    s = re.sub(r'(<section class="thead[^>]*>.*?<div class="row">)<div>\s*<div class="pill">.*?</div>\s*(<h1.*?</h1>)(.*?)</div></div>', lambda m: m[1] + f'<span class="ic">{I(t["icon"])}</span>' + m[2] + "</div>" + m[3], s, count=1, flags=re.S)
    s = s.replace("<th></th>", '<th><span class="sr-only">%s</span></th>' % ("İşlem" if l == "tr" else "Action")).replace('id="suggestions" class="wx-suggestions" role="listbox">', 'id="suggestions" class="wx-suggestions" role="listbox" aria-label="%s">' % ("Şehir önerileri" if l == "tr" else "City suggestions")).replace('id="pixel-grid" role="grid"', 'id="pixel-grid" role="group"')
    r = related(u, l)
    return s.replace("</main>", "\n" + r + "\n</main>", 1) if "</main>" in s else s


if __name__ == "__main__":
    main()
