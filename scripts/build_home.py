#!/usr/bin/env python3
"""Ana sayfayı (TR/EN) düzenler: üç kart bölümünü tek 'Keşfet' alanında birleştirir ve uzun araç kataloğunu
kategori sayfalarıyla aynı dili taşıyan kategori kartlarıyla değiştirir. Sayılar ve örnek araçlar kategori
sayfalarından okunur. Tekrar çalıştırılabilir."""
import html, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
CATS = {"tr": [("fin", "💰", "/finans-ve-para/"), ("calc", "🧮", "/hesaplama-araclari/"), ("edu", "🎓", "/egitim-ve-sinav/"), ("pdf", "📄", "/dosya-ve-pdf-araclari/"),
               ("life", "🌤️", "/gunluk-yasam-kategori/"), ("tech", "💻", "/teknoloji-ve-metin-araclari/"), ("game", "🎮", "/oyunlar-ve-eglence/"),
               ("eq", "🌍", "/afet-ve-deprem/"), ("news", "📰", "/dunya-gundemi-kategori/"), ("space", "🛰️", "/uzay-ve-bilim/")],
        "en": [("fin", "💰", "/en/finance-and-money/"), ("calc", "🧮", "/en/calculators/"), ("edu", "🎓", "/en/education-and-exams/"), ("pdf", "📄", "/en/pdf-and-file-tools/"),
               ("life", "🌤️", "/en/daily-life/"), ("tech", "💻", "/en/tech-and-text-tools/"), ("game", "🎮", "/en/games-and-entertainment/"),
               ("eq", "🌍", "/en/disaster-and-earthquake/"), ("news", "📰", "/en/world-news-category/"), ("space", "🛰️", "/en/space-and-science/")]}
L = {"tr": dict(ex="Keşfet", exp="Her gün kullanılan, öğrenciler için ve yeni eklenen araçlar.", d="Her gün kullan", s="Öğrenciler ve sınav", n="Yeni eklenenler",
                cat="Kategoriler", catp="Her kategori kendi rengiyle; içeride araçlar kullanım amacına göre gruplu.", tools="araç", all="Tümünü gör", live="Canlı"),
     "en": dict(ex="Explore", exp="Everyday tools, study tools and the newest additions.", d="Use every day", s="Students and exams", n="Newly added",
                cat="Categories", catp="Each category has its own colour; inside, tools are grouped by what you want to do.", tools="tools", all="See all", live="Live")}
def strip(t): return html.unescape(re.sub(r"<[^>]+>", "", t)).strip()
def catinfo(url):
    s = open("." + url + "index.html", encoding="utf-8").read()
    name = strip(re.search(r"<h1[^>]*>(.*?)</h1>", s, re.S).group(1))
    titles = [strip(re.sub(r'<span class="tc-badge.*?</span>', "", b)) for b in re.findall(r'<a class="tool-card" href="[^"]+">.*?<b>(.*?)</b>', s, re.S)]
    groups = [strip(g) for g in re.findall(r'<div class="subcat-block [a-z]+" id="sub-\d+"><h2[^>]*>(.*?)</h2>', s)]
    return name, len(titles), titles, groups
for f, l in [("index.html", "tr"), ("en/index.html", "en")]:
    s = open(f, encoding="utf-8").read(); T = L[l]
    # 1) Keşfet: mevcut üç bölümdeki kartları al
    def cards(cls):
        m = re.search(r'<div class="home-section ' + cls + r'">.*?<ul class="hc-grid">(.*?)</ul></div>\n?', s, re.S)
        return m, re.findall(r'<a class="hc-card (hc-[a-z]+)" href="([^"]+)"><span class="hc-ic" aria-hidden="true">([^<]*)</span><span class="hc-t"><b>([^<]*)</b>(.*?)<small>([^<]*)</small>', m.group(1), re.S) if m else []
    md, D = cards("home-daily"); ms, S = cards("home-students"); mn, N = cards("home-new")
    if not md:  # zaten dönüştürülmüş
        mk = re.search(r'<div class="home-section home-explore">.*?</div></div></div>\n', s, re.S)
    pick = re.search(r'<p class="hc-pick" id="hc-pick" hidden></p>', s)
    def col(title, items):
        return (f'<section class="ex-col"><h3>{title}</h3><ul>' + "".join(
            f'<li><a class="ex-item {c}" href="{h}"><span class="hc-ic" aria-hidden="true">{i}</span><span><b>{t}</b>{" <em class=hc-new>" + ("Yeni" if l == "tr" else "New") + "</em>" if "hc-new" in mid else ""}<small>{d}</small></span></a></li>'
            for c, h, i, t, mid, d in items) + "</ul></section>")
    if md:
        explore = (f'<div class="home-section home-explore"><section class="sec-head"><div><h2>{T["ex"]}</h2><p>{T["exp"]}</p></div></section><p class="hc-pick" id="hc-pick" hidden></p>'
                   f'<div class="ex-grid">{col(T["d"], D)}{col(T["s"], S)}{col(T["n"], N)}</div></div>\n')
        s = s.replace(md.group(0), explore, 1)
        s = s.replace(ms.group(0), "", 1) if ms else s
        s = s.replace(mn.group(0), "", 1) if mn else s
    # 2) Kategoriler
    tiles = []
    for key, icon, url in CATS[l]:
        name, n, titles, groups = catinfo(url)
        live = key in ("eq", "news", "space")
        ex = ", ".join(titles[:3]) if n > 1 else ""
        tiles.append(f'<li><a class="cat-tile hc-{key}" href="{url}"><span class="ct-ic" aria-hidden="true">{icon}</span><span class="ct-name">{html.escape(name)}</span>'
                     f'<span class="ct-count">{T["live"] if live else str(n) + " " + T["tools"]}</span>'
                     + (f'<span class="ct-groups">{html.escape(" · ".join(groups))}</span>' if len(groups) > 1 else (f'<span class="ct-groups">{html.escape(ex)}</span>' if ex else ""))
                     + "</a></li>")
    catsec = (f'<div class="home-section home-categories"><section class="sec-head"><div><h2>{T["cat"]}</h2><p>{T["catp"]}</p></div></section>'
              f'<ul class="cat-tiles">{"".join(tiles)}</ul></div>\n')
    m = re.search(r'<div class="home-section home-categories">.*?(?=<div class="daily-wrap">|<div class="home-section|</main>|<footer)', s, re.S)
    s = s[:m.start()] + catsec + s[m.end():]
    # 3) Sıra: Keşfet canlı verilerden önce kalsın (zaten öyle)
    open(f, "w", encoding="utf-8").write(s)
    print(f, "kategori kartı:", len(tiles))
