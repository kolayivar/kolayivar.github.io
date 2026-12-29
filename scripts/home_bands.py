#!/usr/bin/env python3
"""Ana sayfada kategoriler: yukarıdan aşağıya akan, her biri kendi rengi, zemini, ikon biçimi ve kart düzeni olan bölümler.
Eski kategori mozaiği ile alttaki uzun katalog aynı bilgiyi iki kez veriyordu; ikisi burada birleşir, hiçbir araç bağlantısı eksilmez.
Ayrıca iki ayrı "Yeni eklenenler" listesini tek listede toplar ve bölümleri sıraya koyar. Tekrar çalıştırılabilir."""
import html, json, pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
R = pathlib.Path(__file__).resolve().parent.parent; E = lambda s: html.escape(s, quote=True)
IC = json.loads((R / "scripts/icons-map.json").read_text(encoding="utf-8"))
_s = (R / "scripts/category_showcase.py").read_text(encoding="utf-8"); _n = {}; exec(_s[_s.index("ART = {"):_s.index("SPOT = {")], _n); ART = _n["ART"]
DESC = json.loads((R / "scripts/home-desc.json").read_text(encoding="utf-8"))   # kısaltılmamış, tek cümlelik açıklamalar
try: CMS = json.loads((R / "data/cms.json").read_text(encoding="utf-8"))
except (OSError, ValueError): CMS = {}
OV = {c["path"]: c for c in CMS.get("categories", []) if isinstance(c, dict) and "path" in c}
ico = lambda n: f'<svg class="ki" aria-hidden="true"><use href="/brand/icons.svg?v=2#{n}"/></svg>'
slug = lambda u: u.strip("/").split("/")[-1]
strip = lambda t: html.unescape(re.sub(r"<[^>]+>", "", t)).strip()
from apply_cms import COLORS
ORDER = ["you", "cats", "live", "explore"]   # "todo" ve "per" kategorilerdeki araçları tekrar ediyordu
C = [("fin", "/finans-ve-para/", "/en/finance-and-money/", "coins"), ("edu", "/egitim-ve-sinav/", "/en/education-and-exams/", "school"), ("life", "/gunluk-yasam-kategori/", "/en/daily-life/", "sun-high"),
     ("tic", "/e-ticaret-araclari/", "/en/ecommerce-tools/", "building-store"), ("ev", "/ev-ve-mutfak/", "/en/home-and-kitchen/", "home-heart"), ("pdf", "/dosya-ve-pdf-araclari/", "/en/pdf-and-file-tools/", "file-text"), ("calc", "/hesaplama-araclari/", "/en/calculators/", "calculator"), ("sag", "/saglik-ve-yasam/", "/en/health-and-wellness/", "stethoscope"), ("tech", "/teknoloji-ve-metin-araclari/", "/en/tech-and-text-tools/", "device-laptop"), ("game", "/oyunlar-ve-eglence/", "/en/games-and-entertainment/", "puzzle")]
HUB = [("eq", "/afet-ve-deprem/", "/en/disaster-and-earthquake/")]
KISA = json.loads((R / "scripts/home-short.json").read_text(encoding="utf-8"))   # ana sayfa kartları: tek satıra sığan açıklama
F = {"tr": {"fin": "brutten-nete-maas-hesaplama kredi-hesaplama mevduat-faizi-hesaplama kidem-tazminati-hesaplama issizlik-maasi-hesaplama altin-fiyatlari doviz-kuru kredi-karti-asgari-odeme-hesaplama", "edu": "yks-puan-hesaplama kpss-puan-hesaplama lgs-puan-hesaplama sinav-takvimi kelime-kartlari universite-ortalama-hesaplama",
            "tic": "pazaryeri-komisyon-hesaplama roas-hesaplama urun-fotografi-boyutlandirma kargo-etiketi-olusturucu", "ev": "boya-hesaplama klima-btu-hesaplama haftalik-yemek-plani tarif-olcekleme", "sag": "vucut-kitle-indeksi-hesaplama gebelik-haftasi-hesaplama nabiz-araligi-hesaplama uyku-saati-hesaplama", "life": "hava-durumu namaz-vakitleri zamanlayici-kronometre yazdirilabilir-takvim", "pdf": "pdf-birlestirme pdf-imzalama pdf-sikistirma pdf-word-cevirme vesikalik-fotograf-yapma belge-tarayici",
            "calc": "yuzde-hesaplama yas-hesaplama birim-cevirici indirim-hesaplama vucut-kitle-indeksi-hesaplama ebob-ekok-hesaplama", "tech": "cv-hazirlama qr-kod-olusturucu klavye-hiz-testi ekran-kaydedici sifre-olusturucu internet-hiz-testi",
            "game": "gunun-kelimesi carkifelek zihin-arenasi gunluk-sudoku gunun-quiz ucretsiz-oyunlar"},
     "en": {"fin": "loan-calculator compound-interest-calculator exchange-rate number-to-words budget-tracker gold-prices iban-checker vat-calculator", "edu": "gpa-calculator final-grade-calculator flashcards study-planner class-timetable study-hub",
            "tic": "marketplace-fee-calculator roas-calculator product-photo-resizer shipping-label-maker", "ev": "paint-calculator ac-btu-calculator recipe-scaler meal-planner", "sag": "bmi-calculator pregnancy-due-date-calculator heart-rate-zone-calculator sleep-calculator", "life": "weather online-timer printable-calendar what-to-wear", "pdf": "merge-pdf sign-pdf compress-pdf pdf-to-word passport-photo-maker document-scanner",
            "calc": "percentage-calculator age-calculator unit-converter fraction-calculator bmi-calculator days-between-dates", "tech": "resume-builder qr-code-generator typing-speed-test screen-recorder json-formatter password-generator",
            "game": "wheel-spinner free-games zodiac-sign-calculator random-draw"}}
W = {"tr": dict(h="Kategoriler", p="Bütün araçlar burada, kategorilerine göre. Birine dokun, hemen kullan.", all="{} araç", fold="Bu kategorideki bütün araçlar ({})", jump="Kategoriye git", hub="Canlı veriler", hubp="Altın, döviz, hava, deprem ve uzay havası. Yalnızca güncel veri görünür; kaynağı ve saati yanında yazar.", hall="Bütün canlı veriler", hu="/canli-veriler/", dir="Bütün araçların listesi", du="/araclar/", play="Bugünün bütün içerikleri", pu="/bugun/", new="Yeni eklenenler"),
     "en": dict(h="Categories", p="Every tool is here, sorted by category. Tap one and start using it.", all="{} tools", fold="Every tool in this category ({})", jump="Jump to a category", hub="Live data", hubp="Gold, currency, weather, earthquakes and space weather. Only current data appears, with its source and time.", hall="All live data", hu="/en/live-data/", dir="List of all tools", du="/en/tools/", play="", pu="", new="Newly added")}


FLOW = {"tr": [("PDF + PDF", "PDF"), ("PDF", "Küçük PDF"), ("PDF", "Word"), ("Kamera", "PDF"), ("Fotoğraf", "Metin")], "en": [("PDF + PDF", "PDF"), ("PDF", "Smaller PDF"), ("PDF", "Word"), ("Camera", "PDF"), ("Photo", "Text")]}
def kdv(l):
    """Finans bölümünün örnek hesabı: aynı KDV formülü (kdv-hesaplama sayfasıyla aynı), kiv-home.js çalıştırır."""
    a = dict(h="KDV'yi burada hesapla", t="Tutar", inc="KDV dahil", tax="KDV", u="/kdv-hesaplama/", m="KDV hariç fiyat ve diğer oranlar", c="TL") if l == "tr" else dict(h="Work out VAT here", t="Amount", inc="Including VAT", tax="VAT", u="/en/vat-calculator/", m="Prices before VAT and other rates", c="")
    r = "".join(f'<label><input type="radio" name="kb-r" value="{x}"{" checked" if x == 20 else ""}><span>{"%" if l == "tr" else ""}{x}{"" if l == "tr" else "%"}</span></label>' for x in (1, 10, 20))
    return f'<form class="kb-kdv" id="kb-kdv" onsubmit="return false"><h4>{a["h"]}</h4><label class="kb-amt"><span>{a["t"]}</span><input type="text" inputmode="decimal" id="kb-a" aria-label="{a["t"]}" value="{"1.500" if l == "tr" else "1,500"}" autocomplete="off"></label><div class="kb-rates" role="radiogroup" aria-label="{a["tax"]}">{r}</div><output for="kb-a"><span>{a["inc"]}</span><b id="kb-o"></b><small id="kb-t" data-l="{a["tax"]}"></small></output><a href="{a["u"]}">{a["m"]}{ico("arrow-right")}</a></form>'
KDV = {x: kdv(x) for x in ("tr", "en")}


def info(u):
    s = (R / u.strip("/") / "index.html").read_text(encoding="utf-8"); g = []
    for t, b in re.findall(r'<div class="subcat-block [a-z]+" id="sub-\d+"><h2[^>]*>(.*?)</h2><div class="tool-grid">(.*?)</div></div>', s, re.S):
        g.append((strip(t), [(h, strip(re.sub(r'<span class="tc-badge.*?</span>', "", n)), strip(d), "tc-badge new" in n, "tc-badge live" in n) for h, n, d in re.findall(r'<a class="tool-card" href="([^"]+)">.*?<b>(.*?)</b>\s*<p>(.*?)</p>', b, re.S)]))
    lede = strip((re.search(r'class="cs-lede"[^>]*>(.*?)</p>', s, re.S) or re.search(r'<h1.*?</h1>\s*<p[^>]*>(.*?)</p>', s, re.S))[1])
    return strip(re.search(r"<h1[^>]*>(.*?)</h1>", s, re.S)[1]), re.split(r"(?<=[.;])\s", lede)[0].rstrip(";.") + ".", g


def bands(l):
    w = W[l]; out = []; jump = []; T = {}
    tg = lambda t: f' <em>{"Yeni" if l == "tr" else "New"}</em>' if t[3] else f' <em class="lv">{"Canlı" if l == "tr" else "Live"}</em>' if t[4] else ""
    short = lambda n: re.sub(r"\s*\([^)]*\)$", "", n); kis = lambda n: re.sub(r"(?<! ve)(?<! and)( Hesaplama(?: 20\d\d)?| Calculator| Merkezi| Oluşturma| Çevirme)$", r"<i>\1</i>", n)
    first = lambda d: re.split(r"(?<=[.!?;])\s", d)[0].rstrip(";…") if len(re.split(r"(?<=[.!?;])\s", d)[0]) < 150 else d[:88].rsplit(" ", 1)[0].rstrip(",;") + "…"
    for i, (k, a, b, ic) in enumerate(C):
        u = a if l == "tr" else b; ov = OV.get(u, {})
        if ov.get("hidden") or not (R / u.strip("/") / "index.html").exists(): continue
        name, lede, gs = info(u); T = {slug(t[0]): t for _, ts in gs for t in ts}; n = len(T); TO = {x["path"] for x in CMS.get("tools", []) if isinstance(x, dict) and x.get("descr")}
        pick = lambda q: [T[x] for x in q.split() if x in T]
        desc = lambda t: t[2] if t[0] in TO or t[0] not in DESC else DESC[t[0]]
        ls = pick(F[l][k]); ls = ls[:4]; one = len(ls); ls += [t for t in T.values() if t not in ls]   # önce öne çıkanlar, sonra kategorinin geri kalanı
        card = lambda t, on: f'<a class="kc-c{" on" if on else ""}" href="{t[0]}"><span class="kc-i">{ico(IC.get(slug(t[0]), ic))}</span><span class="kc-t"><b>{kis(E(short(t[1])))}{tg(t)}</b>' + (f'<small>{E(KISA[l].get(slug(t[0])) if t[0] not in TO and slug(t[0]) in KISA[l] else first(desc(t)))}</small>' if on else "") + '</span></a>'
        extra = KDV[l] if k == "fin" else '<div class="kb-ex" id="kb-ex" hidden></div>' if k == "edu" and l == "tr" else f'<a class="kc-alt" href="{w["pu"]}">{w["play"]}{ico("arrow-right")}</a>' if k == "game" and w["play"] else ""
        jump.append((ov.get("ord") or (i + 1) * 10, f'<a class="hc-{k}" href="#kat-{k}">{ico(ic)}<span>{E(name)}</span></a>'))
        tone = COLORS.get(ov.get("color")); st = f' style="--cat:{tone[0]};--cat-tint:{tone[1]}"' if tone else ""
        out.append((ov.get("ord") or (i + 1) * 10, f'<section class="kg kc-{k} hc-{k}"{st} id="kat-{k}" aria-labelledby="kc-{k}"><div class="kc-p"><div class="kc-h"><span class="kc-ic">{ico(ic)}</span><h3 id="kc-{k}"><a href="{u}">{E(name)}</a></h3><p>{E(lede)}</p></div><a class="kc-all" href="{u}">{w["all"].format(n)}{ico("arrow-right")}</a>{extra}</div><div class="kc-g">{"".join(card(t, i < one) for i, t in enumerate(ls))}</div></section>'))
    hubs = ""
    for k, a, b in HUB:
        u = a if l == "tr" else b
        if (R / u.strip("/") / "index.html").exists() and not OV.get(u, {}).get("hidden"):
            name, lede, gs = info(u); t = [t for _, ts in gs for t in ts]
            hubs += f'<section class="hc-{k}"><h4><a href="{u}">{E(name)}</a></h4>' + "".join(f'<a class="kb-go" href="{x[0]}">{E(short(x[1]))}{ico("chevron-right")}</a>' for x in t) + "</section>"
    jump.append((900, f'<a class="hc-live" href="#kat-live">{ico("activity")}<span>{w["hub"]}</span></a>'))
    out.append((900, f'<section class="kb kb-live hc-live" id="kat-live" aria-labelledby="kb-live"><div class="kb-h"><span class="kb-ic">{ico("activity")}</span><div><h3 id="kb-live"><a href="{w["hu"]}">{w["hub"]}</a></h3><p>{w["hubp"]}</p></div><div class="kb-act"><a class="kb-all" href="{w["hu"]}">{w["hall"]}{ico("arrow-right")}</a></div></div><!--live--><div class="kb-hubs">{hubs}</div></section>'))
    srt = lambda x: "".join(y for _, y in sorted(x, key=lambda z: z[0]))
    return f'<div class="home-section home-categories" id="kategoriler"><section class="sec-head"><div><h2>{w["h"]}</h2><p>{w["p"]}</p></div><a class="hs-cta" href="{w["du"]}">{w["dir"]}</a></section><nav class="kb-jump" aria-label="{w["jump"]}">{srt(jump)}</nav><div class="kb-flow">{srt(out)}</div></div>\n'


def cut(s, cls):
    """<div class="home-section CLS">…</div> bloğunu çıkarır; (kalan, blok) döndürür."""
    m = re.search(rf'<div class="(?:home-section )?{cls}"[^>]*>', s)
    if not m: return s, ""
    d = 0
    for x in re.finditer(r"<(/?)div\b", s[m.start():]):
        d += -1 if x[1] else 1
        if not d: e = m.start() + x.end() + 1; return s[:m.start()] + s[e:].lstrip("\n"), s[m.start():e]


w_new = {"tr": ("Yeni eklenenler", "29 Aralık 2026’da eklenen 33 araçtan öne çıkanlar."), "en": ("Newly added", "Highlights from the 33 tools added on 29 December 2026.")}
LIVE = {"gold": "coin", "fx": "currency-dollar", "weather": "cloud", "games": "device-gamepad-2", "eq": "activity-heartbeat", "news": "news", "space": "planet"}
WHO = {"ogrenci": "school", "calisan": "briefcase", "aile": "home", "ileri": "accessible"}
def icons(s):
    """Ana sayfanın alt bölümlerindeki emoji simgeleri kategorilerle aynı çizgi ikon setine geçirir."""
    s = re.sub(r'(<a class="ex-item[^"]*" href="([^"]+)"><span class="hc-ic" aria-hidden="true">)[^<]+(</span>)', lambda m: m[1] + ico(IC.get(slug(m[2]), "star")) + m[3], s)
    s = re.sub(r'(<section class="hs-p p-(\w+)"><span class="hs-p-ic" aria-hidden="true">)[^<]+(</span>)', lambda m: m[1] + ico(WHO[m[2]]) + m[3], s)
    return re.sub(r'(class="today-data-card (\w+)".*?<span class="tdc-ic">)[^<]+(</span>)', lambda m: m[1] + ico(LIVE[m[2]]) + m[3], s, flags=re.S)


def _yeni(l):
    import build_d30_apps as A; G = {v[0 if l == "tr" else 1][1]: k for k, v in A.CATS.items()}; say = {}; o = []
    sec = "pazaryeri-komisyon-hesaplama online-not-defteri yilan-oyunu resim-formati-cevirme online-imza-olusturma kargo-etiketi-olusturucu sosyal-medya-gorsel-boyutlandirma sigara-birakma-sayaci mayin-tarlasi" if l == "tr" else "marketplace-fee-calculator online-notepad snake-game image-converter signature-maker shipping-label-maker social-media-image-resizer quit-smoking-tracker minesweeper"
    P = {p["slug"].split("/")[-1]: p for p in A.PAGES if p["lang"] == l}
    for x in sec.split():
        p = P[x]; u = "/" + p["slug"] + "/"
        if (R / p["slug"] / "index.html").exists(): o.append(f'<a class="kc-c hc-{G[p["cat"][1]]}" href="{u}"><span class="kc-i">{ico(IC[x])}</span><span class="kc-t"><b>{E(p["h1"])}</b><small>{E(KISA[l].get(x) or p["lede"].split(";")[0].rstrip("."))}</small></span><span class="kc-go" aria-hidden="true">{ico("chevron-right")}</span></a>')
    return o
import sys as _s; _s.path.insert(0, str(R / "scripts"))
YENI = {x: _yeni(x) for x in ("tr", "en")}
def main():
    for rel, l in (("index.html", "tr"), ("en/index.html", "en")):
        f = R / rel; s = f.read_text(encoding="utf-8"); B = {}
        for k in ("home-live", "hm-sec", "home-categories", "hs-new", "hd-sec", "hs-per", "home-explore", "daily-wrap"):
            s, B[k] = cut(s, k)   # ilk kopya günceldir; önceki kurulumdan kalan kopyalar atılır
            while (x := cut(s, k))[1]: s = x[0]
        ex = B["home-explore"]; have = set(re.findall(r'href="([^"]+)"', ex)); add = [x for x in re.findall(r'<a class="hs-n" href="([^"]+)"><span aria-hidden="true">(.*?)</span>(.*?)</a>', B["hs-new"]) if x[0] not in have]
        if add:   # iki ayrı "yeni" listesi tek listede; ilk 6'sı açık, kalanı açılır
            li = lambda x: f'<li><a class="ex-item" href="{x[0]}"><span class="hc-ic" aria-hidden="true">{x[1]}</span><span><b>{x[2]}</b></span></a></li>'
            ex = re.sub(r'(?:<h3 class="ex-h">.*?</h3>)?<ul class="ex-new"[^>]*>.*?</ul>', "", ex, flags=re.S); i = ex.rindex("</div></div>"); ex = ex[:i] + f'</div><h3 class="ex-h">{"Yeni: her gün için" if l == "tr" else "New: for every day"}</h3><ul class="ex-new">{"".join(li(x) for x in add)}</ul></div>' + ex[i + 12:]
        s, B["you"] = cut(s, "hs-you")
        while (x := cut(s, "hs-you"))[1]: s = x[0]
        c = (CMS.get("home") or {}).get(l) or {}; blk = dict(you=B["you"], cats=bands(l), live=B["home-live"], explore=ex)
        if "live" not in (c.get("hidden") or []):
            lv = re.sub(r'<section class="sec-head">.*?</section>\n?', "", blk["live"], count=1, flags=re.S); blk["cats"] = blk["cats"].replace("<!--live-->", "<!--live-->" + lv + "<!--/live-->", 1); blk["live"] = ""
        yeni = YENI[l]; blk["explore"] = f'<div class="home-section home-explore"><section class="sec-head"><div><h2>{w_new[l][0]}</h2><p>{w_new[l][1]}</p></div><a class="hs-cta" href="{W[l]["du"]}">{W[l]["dir"]}</a></section><p class="hc-pick" id="hc-pick" hidden></p><div class="kc-g kc-g3">' + "".join(yeni) + "</div></div>\n"
        order = [k for k in c.get("order") or [] if k in ORDER]; order += [k for k in ORDER if k not in order]; off = set(c.get("hidden") or [])
        # gizlenen bölüm silinmez, yalnızca görünmez: sonraki kurulum ve sayfa betikleri onu bulabilsin
        hid = lambda x: re.sub(r'^(\s*<div class="[^"]*")', r"\1 hidden", x, count=1)
        s = s.replace("<!--/hs-->", "\n".join(hid(blk[k]) if k in off else blk[k] for k in order if k == "you") + "<!--/hs-->\n" + "\n".join(re.sub(r'^(\s*<div class="[^"]*"[^>]*?) hidden>', r"\1>", blk[k], count=1) if k not in off else hid(re.sub(r'^(\s*<div class="[^"]*"[^>]*?) hidden>', r"\1>", blk[k], count=1)) for k in order if k != "you") + "\n", 1)
        clean = lambda v, n: re.sub(r"\s+", " ", str(v or "")).strip()[:n]
        if clean(c.get("h1"), 80): s = re.sub(r'(<h1 class="cal-title">)[^<]*', lambda m: m[1] + E(clean(c["h1"], 80)), s, count=1)
        if clean(c.get("lede"), 240): s = re.sub(r'(<p class="cal-lede">)[^<]*', lambda m: m[1] + E(clean(c["lede"], 240)), s, count=1)
        pop = [u for u in c.get("popular") or [] if re.fullmatch(r"/([a-z0-9-]+/)+", str(u)) and (R / u.strip("/") / "index.html").exists()][:5]
        if pop: s = re.sub(r'(<nav class="cal-popular"[^>]*><span>[^<]*</span>).*?</nav>', lambda m: m[1] + "".join(f'<a href="{u}">{E(re.sub(r" *[(].*", "", strip(re.search(r"<h1[^>]*>(.*?)</h1>", (R / u.strip("/") / "index.html").read_text(encoding="utf-8"), re.S)[1])))}</a>' for u in pop) + "</nav>", s, count=1, flags=re.S)
        s = re.sub(r'<link rel="stylesheet" href="/kiv-bands\.css[^>]*>\n?', "", s).replace("</head>", '<link rel="stylesheet" href="/kiv-bands.css?v=20270104">\n</head>', 1)
        s = icons(s); s = re.sub(r"\n{3,}", "\n\n", s); s = re.sub(r"\n+<!--hs-->", "\n<!--hs-->", s)
        f.write_text(s, encoding="utf-8"); print(rel, {k: len(v) for k, v in B.items()})
if __name__ == "__main__": main()
