#!/usr/bin/env python3
"""Ana sayfayı (TR/EN) düzenler: üç kart bölümünü tek 'Keşfet' alanında birleştirir ve uzun araç kataloğunu
kategori sayfalarıyla aynı dili taşıyan kategori kartlarıyla değiştirir. Sayılar ve örnek araçlar kategori
sayfalarından okunur. Tekrar çalıştırılabilir."""
import html, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
CATS = {"tr": [("fin", "💰", "/finans-ve-para/"), ("calc", "🧮", "/hesaplama-araclari/"), ("edu", "🎓", "/egitim-ve-sinav/"), ("pdf", "📄", "/dosya-ve-pdf-araclari/"),
               ("life", "🌤️", "/gunluk-yasam-kategori/"), ("tech", "💻", "/teknoloji-ve-metin-araclari/"), ("tic", "🛍️", "/e-ticaret-araclari/"), ("ev", "🏡", "/ev-ve-mutfak/"), ("sag", "🩺", "/saglik-ve-yasam/"), ("game", "🎮", "/oyunlar-ve-eglence/"),
               ("eq", "🌍", "/afet-ve-deprem/")],
        "en": [("fin", "💰", "/en/finance-and-money/"), ("calc", "🧮", "/en/calculators/"), ("edu", "🎓", "/en/education-and-exams/"), ("pdf", "📄", "/en/pdf-and-file-tools/"),
               ("life", "🌤️", "/en/daily-life/"), ("tech", "💻", "/en/tech-and-text-tools/"), ("tic", "🛍️", "/en/ecommerce-tools/"), ("ev", "🏡", "/en/home-and-kitchen/"), ("sag", "🩺", "/en/health-and-wellness/"), ("game", "🎮", "/en/games-and-entertainment/"),
               ("eq", "🌍", "/en/disaster-and-earthquake/")]}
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
        lede = strip(re.search(r'class="cat-(?:hero|show)[^"]*".*?</h1>\s*(?:</div>)?\s*<p[^>]*>(.*?)</p>', c, re.S).group(1))
        lede = re.split(r"(?<=[.;])\s", lede)[0].rstrip(";.") + "."
        groups = []
        for gi, (gt, body) in enumerate(re.findall(r'<div class="subcat-block [a-z]+" id="sub-\d+"><h2[^>]*>(.*?)</h2><div class="tool-grid">(.*?)</div></div>', c, re.S)):
            items = [(h, ic, strip(re.sub(r'<span class="tc-badge.*?</span>', "", t)), "tc-badge new" in t, "tc-badge live" in t)
                     for h, ic, t in re.findall(r'<a class="tool-card" href="([^"]+)"><div class="tc-ic [a-z]+">([^<]*)</div><b>(.*?)</b>', body, re.S)]
            groups.append((strip(gt), gi, items))
        return name, lede, groups
    NEWW, LIVEW = ("Yeni", "Canlı") if l == "tr" else ("New", "Live")
    TX = dict(tr=dict(h="Tüm araçlar, kategorilere göre", p="Her kategori kendi renginde. Alt gruplar ve araçlar burada; kategoriye girmeden doğrudan açabilirsin.",
                      all="Tüm {} aracı gör", fold="Tüm alt gruplar ve araçlar ({})", jump="Kategoriye git", livename="Canlı veri merkezleri",
                      livedesc="Deprem, dünya gündemi ve uzay havası; veriler kaynağından düzenli güncellenir."),
              en=dict(h="Every tool, by category", p="Each category has its own colour. Groups and tools are listed right here, so you can open any tool directly.",
                      all="See all {} tools", fold="All groups and tools ({})", jump="Jump to a category", livename="Live data hubs",
                      livedesc="Earthquakes, world news and space weather, refreshed from their sources."))[l]
    def tag(nw, lv):
        return f' <span class="cx-new">{NEWW}</span>' if nw else (f' <span class="cx-live">{LIVEW}</span>' if lv else "")
    def li(h, ic, t, nw, lv):
        return f'<li><a href="{h}">{html.escape(t)}{tag(nw, lv)}</a></li>'
    rows = []; jump = []; live = []
    for key, icon, url in CATS[l]:
        name, lede, groups = bandinfo(url)
        total = sum(len(g[2]) for g in groups)
        if key in ("eq", "news", "space"):
            live.append((key, icon, url, name, lede, [it for g in groups for it in g[2]])); continue
        jump.append(f'<a class="hc-{key}" href="#kat-{key}"><i aria-hidden="true"></i>{html.escape(name)}</a>')
        picks = [g[2][0] for g in groups if g[2]][:3]
        if len(picks) < 3:
            for g in groups:
                for it in g[2]:
                    if it not in picks and len(picks) < 3: picks.append(it)
        pk = "".join(f'<li><a href="{h}"><span class="cx-pic" aria-hidden="true">{ic}</span><span>{html.escape(t)}{tag(nw, lv)}</span></a></li>' for h, ic, t, nw, lv in picks)
        gr = "".join(f'<div class="cx-group"><h4><a href="{url}#sub-{gi}">{html.escape(gt if gt not in ("Tüm Araçlar", "All Tools") else name)}</a></h4><ul>' + "".join(li(*it) for it in items) + "</ul></div>" for gt, gi, items in groups)
        rows.append(f'<section class="cx-row hc-{key}" id="kat-{key}" aria-labelledby="cx-{key}"><div class="cx-id" data-ic="{icon}"><span class="cx-ic" aria-hidden="true">{icon}</span>'
                    f'<h3 id="cx-{key}"><a href="{url}">{html.escape(name)}</a></h3><p>{html.escape(lede)}</p><a class="cx-all" href="{url}">{TX["all"].format(total)}<span aria-hidden="true"> →</span></a></div>'
                    f'<div class="cx-body"><ul class="cx-picks">{pk}</ul><details class="cx-fold" open><summary>{TX["fold"].format(total)}</summary><div class="cx-groups">{gr}</div></details></div></section>')
    lg = "".join(f'<div class="cx-group cx-hub hc-{k}"><h4><a href="{u}">{html.escape(n)}</a></h4><p>{html.escape(ld)}</p><ul>' + "".join(li(*it) for it in items) + "</ul></div>" for k, ic, u, n, ld, items in live)
    jump.append(f'<a class="hc-eq" href="#kat-live"><i aria-hidden="true"></i>{TX["livename"]}</a>')
    rows.append(f'<section class="cx-row cx-liverow" id="kat-live" aria-labelledby="cx-live"><div class="cx-id" data-ic="📡"><span class="cx-ic" aria-hidden="true">📡</span><h3 id="cx-live">{TX["livename"]}</h3><p>{TX["livedesc"]}</p></div>'
                f'<div class="cx-body"><div class="cx-groups cx-hubs">{lg}</div></div></section>')
    tiles = rows
    catsec = (f'<div class="home-section home-categories"><div class="cx-intro"><h2>{TX["h"]}</h2><p>{TX["p"]}</p>'
              f'<nav class="cx-jump" aria-label="{TX["jump"]}">{"".join(jump)}</nav></div>'
              f'<div class="cx-wrap">{"".join(rows)}</div>'
              '<script>(function(){if(!matchMedia("(max-width:700px)").matches)return;var d=document.querySelectorAll(".cx-fold");for(var i=0;i<d.length;i++)d[i].open=false;})();</script></div>\n')
    m = re.search(r'<div class="home-section home-categories"[^>]*>.*?(?=<div class="daily-wrap">|<div class="home-section|</main>|<footer)', s, re.S)
    s = s[:m.start()] + catsec + s[m.end():]
    # 3) Sıra: Keşfet canlı verilerden önce kalsın (zaten öyle)
    open(f, "w", encoding="utf-8").write(s)
    print(f, "kategori kartı:", len(tiles))
