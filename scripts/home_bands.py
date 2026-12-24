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
ico = lambda n: f'<svg class="ki" aria-hidden="true"><use href="/brand/icons.svg?v=1#{n}"/></svg>'
slug = lambda u: u.strip("/").split("/")[-1]
strip = lambda t: html.unescape(re.sub(r"<[^>]+>", "", t)).strip()
from apply_cms import COLORS
ORDER = ["you", "cats", "todo", "live", "per", "explore"]
C = [("fin", "/finans-ve-para/", "/en/finance-and-money/", "coins"), ("edu", "/egitim-ve-sinav/", "/en/education-and-exams/", "school"), ("life", "/gunluk-yasam-kategori/", "/en/daily-life/", "home"),
     ("pdf", "/dosya-ve-pdf-araclari/", "/en/pdf-and-file-tools/", "file-text"), ("calc", "/hesaplama-araclari/", "/en/calculators/", "calculator"), ("tech", "/teknoloji-ve-metin-araclari/", "/en/tech-and-text-tools/", "device-laptop"), ("game", "/oyunlar-ve-eglence/", "/en/games-and-entertainment/", "puzzle")]
HUB = [("eq", "/afet-ve-deprem/", "/en/disaster-and-earthquake/"), ("air", "/cevre-ve-hava-kalitesi/", "/en/environment-and-air-quality/"), ("news", "/dunya-gundemi-kategori/", "/en/world-news-category/"), ("space", "/uzay-ve-bilim/", "/en/space-and-science/")]
F = {"tr": {"fin": "brutten-nete-maas-hesaplama kredi-hesaplama kdv-hesaplama kidem-tazminati-hesaplama altin-fiyatlari", "calc": "yuzde-hesaplama yas-hesaplama birim-cevirici indirim-hesaplama vucut-kitle-indeksi-hesaplama iki-tarih-arasi-gun-hesaplama metrekare-hesaplama desi-hesaplama",
            "edu": "yks-puan-hesaplama sinav-takvimi kpss-puan-hesaplama ders-calisma-merkezi lgs-puan-hesaplama kelime-kartlari", "pdf": "pdf-birlestirme pdf-sikistirma pdf-word-cevirme belge-tarayici resimden-yaziya-ocr",
            "life": [("Sabah", "sun", "hava-durumu bugun-ne-giysem benim-gunum"), ("Gün içinde", "clock", "namaz-vakitleri toplu-tasima e-devlet-kisayollari"), ("Akşam", "moon", "bugun-ne-yesem haftalik-yemek-plani film-secici")],
            "tech": "cv-hazirlama qr-kod-olusturucu internet-hiz-testi sifre-olusturucu kelime-sayaci kamera-mikrofon-testi", "game": "gunun-kelimesi zihin-arenasi gunun-quiz hizli-matematik-meydan-okumasi gunluk-sudoku ucretsiz-oyunlar"},
     "en": {"fin": "vat-calculator loan-calculator exchange-rate envelope-budget gold-prices", "calc": "percentage-calculator age-calculator unit-converter discount-calculator bmi-calculator days-between-dates square-meter-calculator calorie-calculator",
            "edu": "gpa-calculator study-hub flashcards class-timetable study-planner practice-question-tracker", "pdf": "merge-pdf compress-pdf pdf-to-word document-scanner image-to-text-ocr",
            "life": [("Morning", "sun", "weather what-to-wear my-day"), ("During the day", "clock", "shopping-list medication-schedule family-calendar"), ("Evening", "moon", "meal-planner chore-rota pantry-tracker")],
            "tech": "resume-builder qr-code-generator internet-speed-test password-generator word-counter camera-microphone-test", "game": "free-games zodiac-sign-calculator random-draw"}}
W = {"tr": dict(h="Kategoriler", p="Aradığın iş hangi başlıktaysa oradan başla. Her kategorinin en çok kullanılanları önde, tamamı bir dokunuş altında.", all="{} aracı gör", fold="Bu kategorideki bütün araçlar ({})", jump="Kategoriye git", hub="Canlı veriler", hubp="Deprem, hava kalitesi, dünya gündemi ve uzay havası. Veriler resmî kaynaklardan düzenli yenilenir.", hall="Bütün canlı veriler", hu="/canli-veriler/", dir="Bütün araçların listesi", du="/araclar/", play="Bugünün bütün içerikleri", pu="/bugun/", new="Yeni eklenenler"),
     "en": dict(h="Categories", p="Start from the heading your job belongs to. The most used tools come first; the rest are one tap away.", all="All {} tools", fold="Every tool in this category ({})", jump="Jump to a category", hub="Live data", hubp="Earthquakes, air quality, world news and space weather, refreshed from official sources.", hall="All live data", hu="/en/live-data/", dir="List of all tools", du="/en/tools/", play="", pu="", new="Newly added")}


def info(u):
    s = (R / u.strip("/") / "index.html").read_text(encoding="utf-8"); g = []
    for t, b in re.findall(r'<div class="subcat-block [a-z]+" id="sub-\d+"><h2[^>]*>(.*?)</h2><div class="tool-grid">(.*?)</div></div>', s, re.S):
        g.append((strip(t), [(h, strip(re.sub(r'<span class="tc-badge.*?</span>', "", n)), strip(d), "tc-badge new" in n, "tc-badge live" in n) for h, n, d in re.findall(r'<a class="tool-card" href="([^"]+)">.*?<b>(.*?)</b>\s*<p>(.*?)</p>', b, re.S)]))
    lede = strip((re.search(r'class="cs-lede"[^>]*>(.*?)</p>', s, re.S) or re.search(r'<h1.*?</h1>\s*<p[^>]*>(.*?)</p>', s, re.S))[1])
    return strip(re.search(r"<h1[^>]*>(.*?)</h1>", s, re.S)[1]), re.split(r"(?<=[.;])\s", lede)[0].rstrip(";.") + ".", g


def bands(l):
    w = W[l]; out = []; jump = []; T = {}
    tg = lambda t: f' <em>{"Yeni" if l == "tr" else "New"}</em>' if t[3] else f' <em class="lv">{"Canlı" if l == "tr" else "Live"}</em>' if t[4] else ""
    short = lambda n: re.sub(r"\s*\(.*", "", n)
    first = lambda d: re.split(r"(?<=[.!?;])\s", d)[0].rstrip(";…") if len(re.split(r"(?<=[.!?;])\s", d)[0]) < 135 else d[:88].rsplit(" ", 1)[0].rstrip(",;") + "…"
    art = lambda k: f'<svg class="kb-art cs-art" viewBox="0 0 320 220" aria-hidden="true" focusable="false">{ART[k]}</svg>'
    for i, (k, a, b, ic) in enumerate(C):
        u = a if l == "tr" else b; ov = OV.get(u, {})
        if ov.get("hidden") or not (R / u.strip("/") / "index.html").exists(): continue
        name, lede, gs = info(u); T = {slug(t[0]): t for _, ts in gs for t in ts}; n = len(T); TO = {x["path"] for x in CMS.get("tools", []) if isinstance(x, dict) and x.get("descr")}
        pick = lambda q: [T[x] for x in q.split() if x in T]
        card = lambda t, d=True: f'<a class="kb-c" href="{t[0]}"><span class="kb-i">{ico(IC.get(slug(t[0]), ic))}</span><span class="kb-t"><b>{E(short(t[1]))}{tg(t)}</b>{f"<small>{E(first(t[2] if t[0] in TO or t[0] not in DESC else DESC[t[0]]))}</small>" if d else ""}</span></a>'
        if k == "life": f = "".join(f'<section class="kb-part"><h4>{ico(pi)}{E(pn)}</h4>{"".join(card(t) for t in pick(q))}</section>' for pn, pi, q in F[l][k])
        else: f = "".join(card(t, k != "calc") for t in pick(F[l][k]))
        more = "".join(f'<section><h4>{E(gt if gt not in ("Tüm Araçlar", "All Tools") else name)}</h4><ul>' + "".join(f'<li><a href="{t[0]}">{E(t[1])}</a>{tg(t)}</li>' for t in ts) + "</ul></section>" for gt, ts in gs)
        extra = f'<a class="kb-all kb-alt" href="{w["pu"]}">{w["play"]}{ico("arrow-right")}</a>' if k == "game" and w["play"] else ""
        jump.append((ov.get("ord") or (i + 1) * 10, f'<a class="hc-{k}" href="#kat-{k}">{ico(ic)}{E(name)}</a>'))
        tone = COLORS.get(ov.get("color")); st = f' style="--cat:{tone[0]};--cat-tint:{tone[1]}"' if tone else ""
        out.append((ov.get("ord") or (i + 1) * 10, f'<section class="kb kb-{k} hc-{k}{" kb-tone" if tone else ""}"{st} id="kat-{k}" aria-labelledby="kb-{k}"><div class="kb-h">{art(k)}<h3 id="kb-{k}"><a href="{u}">{E(name)}</a></h3><p>{E(lede)}</p><a class="kb-all" href="{u}">{w["all"].format(n)}{ico("arrow-right")}</a>{extra}</div><div class="kb-f">{f}</div>'
                    f'<details class="kb-more"><summary>{w["fold"].format(n)}{ico("chevron-down")}</summary><div class="kb-g">{more}</div></details></section>'))
    hubs = ""
    for k, a, b in HUB:
        u = a if l == "tr" else b
        if (R / u.strip("/") / "index.html").exists() and not OV.get(u, {}).get("hidden"):
            name, lede, gs = info(u); t = [t for _, ts in gs for t in ts]
            hubs += f'<section class="hc-{k}">{art(k)}<h4><a href="{u}">{E(name)}</a></h4><p>{E(lede)}</p>' + "".join(f'<a class="kb-go" href="{x[0]}">{E(short(x[1]))}{ico("arrow-right")}</a>' for x in t) + "</section>"
    jump.append((900, f'<a class="hc-live" href="#kat-live">{ico("activity")}{w["hub"]}</a>'))
    out.append((900, f'<section class="kb kb-live hc-live" id="kat-live" aria-labelledby="kb-live"><div class="kb-h"><h3 id="kb-live"><a href="{w["hu"]}">{w["hub"]}</a></h3><p>{w["hubp"]}</p><a class="kb-all" href="{w["hu"]}">{w["hall"]}{ico("arrow-right")}</a><svg class="kb-seis" viewBox="0 0 600 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30h150l8-14 9 30 10-40 11 46 9-28 7 6h110l6-8 7 14 6-6h267"/></svg></div><div class="kb-hubs">{hubs}</div></section>'))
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


LIVE = {"gold": "coin", "fx": "currency-dollar", "weather": "cloud", "games": "device-gamepad-2", "eq": "activity-heartbeat", "news": "news", "space": "planet"}
WHO = {"ogrenci": "school", "calisan": "briefcase", "aile": "home", "ileri": "accessible"}
def icons(s):
    """Ana sayfanın alt bölümlerindeki emoji simgeleri kategorilerle aynı çizgi ikon setine geçirir."""
    s = re.sub(r'(<a class="ex-item[^"]*" href="([^"]+)"><span class="hc-ic" aria-hidden="true">)[^<]+(</span>)', lambda m: m[1] + ico(IC.get(slug(m[2]), "star")) + m[3], s)
    s = re.sub(r'(<section class="hs-p p-(\w+)"><span class="hs-p-ic" aria-hidden="true">)[^<]+(</span>)', lambda m: m[1] + ico(WHO[m[2]]) + m[3], s)
    return re.sub(r'(class="today-data-card (\w+)".*?<span class="tdc-ic">)[^<]+(</span>)', lambda m: m[1] + ico(LIVE[m[2]]) + m[3], s, flags=re.S)


def main():
    for rel, l in (("index.html", "tr"), ("en/index.html", "en")):
        f = R / rel; s = f.read_text(encoding="utf-8"); B = {}
        for k in ("hm-sec", "home-categories", "hs-new", "hd-sec", "hs-per", "home-live", "home-explore", "daily-wrap"):
            s, B[k] = cut(s, k)   # ilk kopya günceldir; önceki kurulumdan kalan kopyalar atılır
            while (x := cut(s, k))[1]: s = x[0]
        ex = B["home-explore"]; have = set(re.findall(r'href="([^"]+)"', ex)); add = [x for x in re.findall(r'<a class="hs-n" href="([^"]+)"><span aria-hidden="true">(.*?)</span>(.*?)</a>', B["hs-new"]) if x[0] not in have]
        if add:   # iki ayrı "yeni" listesi tek listede; ilk 6'sı açık, kalanı açılır
            li = lambda x: f'<li><a class="ex-item" href="{x[0]}"><span class="hc-ic" aria-hidden="true">{x[1]}</span><span><b>{x[2]}</b></span></a></li>'
            ex = re.sub(r'(?:<h3 class="ex-h">.*?</h3>)?<ul class="ex-new"[^>]*>.*?</ul>', "", ex, flags=re.S); i = ex.rindex("</div></div>"); ex = ex[:i] + f'</div><h3 class="ex-h">{"Yeni: her gün için" if l == "tr" else "New: for every day"}</h3><ul class="ex-new">{"".join(li(x) for x in add)}</ul></div>' + ex[i + 12:]
        s, B["you"] = cut(s, "hs-you")
        while (x := cut(s, "hs-you"))[1]: s = x[0]
        c = (CMS.get("home") or {}).get(l) or {}; blk = dict(you=B["you"], cats=bands(l), todo=B["hd-sec"], live=B["home-live"], per=B["hs-per"], explore=ex)
        order = [k for k in c.get("order") or [] if k in ORDER]; order += [k for k in ORDER if k not in order]; off = set(c.get("hidden") or [])
        # gizlenen bölüm silinmez, yalnızca görünmez: sonraki kurulum ve sayfa betikleri onu bulabilsin
        hid = lambda x: re.sub(r'^(\s*<div class="[^"]*")', r"\1 hidden", x, count=1)
        s = s.replace("<!--/hs-->", "\n".join(hid(blk[k]) if k in off else blk[k] for k in order if k == "you") + "<!--/hs-->\n" + "\n".join(re.sub(r'^(\s*<div class="[^"]*"[^>]*?) hidden>', r"\1>", blk[k], count=1) if k not in off else hid(re.sub(r'^(\s*<div class="[^"]*"[^>]*?) hidden>', r"\1>", blk[k], count=1)) for k in order if k != "you") + "\n", 1)
        clean = lambda v, n: re.sub(r"\s+", " ", str(v or "")).strip()[:n]
        if clean(c.get("h1"), 80): s = re.sub(r'(<h1 class="cal-title">)[^<]*', lambda m: m[1] + E(clean(c["h1"], 80)), s, count=1)
        if clean(c.get("lede"), 240): s = re.sub(r'(<p class="cal-lede">)[^<]*', lambda m: m[1] + E(clean(c["lede"], 240)), s, count=1)
        pop = [u for u in c.get("popular") or [] if re.fullmatch(r"/([a-z0-9-]+/)+", str(u)) and (R / u.strip("/") / "index.html").exists()][:5]
        if pop: s = re.sub(r'(<nav class="cal-popular"[^>]*><span>[^<]*</span>).*?</nav>', lambda m: m[1] + "".join(f'<a href="{u}">{E(re.sub(r" *[(].*", "", strip(re.search(r"<h1[^>]*>(.*?)</h1>", (R / u.strip("/") / "index.html").read_text(encoding="utf-8"), re.S)[1])))}</a>' for u in pop) + "</nav>", s, count=1, flags=re.S)
        s = re.sub(r'<link rel="stylesheet" href="/kiv-bands\.css[^>]*>\n?', "", s).replace("</head>", '<link rel="stylesheet" href="/kiv-bands.css?v=1">\n</head>', 1)
        s = icons(s); s = re.sub(r"\n{3,}", "\n\n", s); s = re.sub(r"\n+<!--hs-->", "\n<!--hs-->", s)
        f.write_text(s, encoding="utf-8"); print(rel, {k: len(v) for k, v in B.items()})
if __name__ == "__main__": main()
