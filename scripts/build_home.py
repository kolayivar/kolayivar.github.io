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
                cat="Kategoriler", catp="Her kategori kendi renginde; alt gruplar ve araçlar doğrudan burada.", tools="araç", all="Tümü", live="Canlı", show="{} alt grup · {} aracı göster"),
     "en": dict(ex="Explore", exp="Everyday tools, study tools and the newest additions.", d="Use every day", s="Students and exams", n="Newly added",
                cat="Categories", catp="Each category in its own colour, with its groups and tools right here.", tools="tools", all="See all", live="Live", show="Show {} groups · {} tools")}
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
    # 2) Kategori bantları: her kategori kendi renginde; alt gruplar sütun, araçlar doğrudan bağlantı
    def bandinfo(url):
        c = open("." + url + "index.html", encoding="utf-8").read()
        name = strip(re.search(r"<h1[^>]*>(.*?)</h1>", c, re.S).group(1))
        lede = strip(re.search(r'class="cat-hero[^"]*".*?</h1>\s*(?:</div>)?\s*<p>(.*?)</p>', c, re.S).group(1))
        lede = re.split(r"(?<=[.;])\s", lede)[0].rstrip(";.") + "."
        groups = []
        for gi, (gt, body) in enumerate(re.findall(r'<div class="subcat-block [a-z]+" id="sub-\d+"><h2[^>]*>(.*?)</h2><div class="tool-grid">(.*?)</div></div>', c, re.S)):
            items = [(h, ic, strip(re.sub(r'<span class="tc-badge.*?</span>', "", t)), "tc-badge new" in t, "tc-badge live" in t)
                     for h, ic, t in re.findall(r'<a class="tool-card" href="([^"]+)"><div class="tc-ic [a-z]+">([^<]*)</div><b>(.*?)</b>', body, re.S)]
            groups.append((strip(gt), gi, items))
        return name, lede, groups
    NEWW, LIVEW, MORE = ("Yeni", "Canlı", "+{} araç") if l == "tr" else ("New", "Live", "+{} more")
    def toolli(h, ic, t, nw, lv):
        tag = f' <em class="cb-tag new">{NEWW}</em>' if nw else (f' <em class="cb-tag live">{LIVEW}</em>' if lv else "")
        return f'<li><a href="{h}"><span class="cb-ic" aria-hidden="true">{ic}</span><span class="cb-t">{html.escape(t)}{tag}</span></a></li>'
    bands = []; live = []
    for key, icon, url in CATS[l]:
        name, lede, groups = bandinfo(url)
        total = sum(len(g[2]) for g in groups)
        if key in ("eq", "news", "space"):
            live.append((key, icon, url, name, lede, [it for g in groups for it in g[2]])); continue
        cols = "".join(f'<div class="cb-group"><h4><a href="{url}#sub-{gi}">{html.escape(gt if gt not in ("Tüm Araçlar", "All Tools") else name)}</a></h4><ul>'
                       + "".join(toolli(*it) for it in items) + "</ul>"
                       + (f'<a class="cb-more" href="{url}#sub-{gi}">{MORE.format(len(items) - 4)}</a>' if len(items) > 4 else "") + "</div>" for gt, gi, items in groups)
        bands.append(f'<section class="cat-band2 hc-{key}" data-ic="{icon}" aria-labelledby="cb-{key}"><header class="cb-head"><span class="cb-icon" aria-hidden="true">{icon}</span><div><h3 id="cb-{key}"><a href="{url}">{html.escape(name)}</a></h3><p>{html.escape(lede)}</p></div>'
                     f'<a class="cb-all" href="{url}">{T["all"]} <span>({total})</span></a></header><details class="cb-fold" open><summary>{T["show"].format(len(groups), total)}</summary><div class="cb-groups" style="--n:{len(groups)}">{cols}</div></details></section>')
    LT = ("Canlı veri merkezleri", "Deprem, dünya gündemi ve uzay havası; veriler kaynağından düzenli güncellenir.") if l == "tr" else ("Live data hubs", "Earthquakes, world news and space weather, refreshed from their sources.")
    lcols = "".join(f'<div class="cb-live hc-{k}"><h4><span aria-hidden="true">{ic}</span> <a href="{u}">{html.escape(n)}</a></h4><p>{html.escape(ld)}</p><ul>' + "".join(toolli(*it) for it in items) + "</ul></div>" for k, ic, u, n, ld, items in live)
    bands.append(f'<section class="cat-band2 cb-livewrap" aria-labelledby="cb-live"><header class="cb-head"><span class="cb-icon" aria-hidden="true">📡</span><div><h3 id="cb-live">{LT[0]}</h3><p>{LT[1]}</p></div></header><div class="cb-groups cb-livegrid">{lcols}</div></section>')
    tiles = bands
    catsec = (f'<div class="home-section home-categories"><section class="sec-head"><div><h2>{T["cat"]}</h2><p>{T["catp"]}</p></div></section>'
              f'<div class="cat-bands2">{"".join(bands)}</div>'
              '<script>(function(){if(!matchMedia("(max-width:640px)").matches)return;var d=document.querySelectorAll(".cb-fold");for(var i=1;i<d.length;i++)d[i].open=false;})();</script></div>\n')
    m = re.search(r'<div class="home-section home-categories">.*?(?=<div class="daily-wrap">|<div class="home-section|</main>|<footer)', s, re.S)
    s = s[:m.start()] + catsec + s[m.end():]
    # 3) Sıra: Keşfet canlı verilerden önce kalsın (zaten öyle)
    open(f, "w", encoding="utf-8").write(s)
    print(f, "kategori kartı:", len(tiles))
