#!/usr/bin/env python3
"""Tüm araçlar dizini ve canlı veri merkezi (TR/EN). Menü, alt bilgi ve kart görünümü kategori sayfalarıyla aynıdır; araç listesi kategori sayfalarından okunur."""
import html, json, pathlib, re
R = pathlib.Path(__file__).resolve().parent.parent; B = "https://kolayivar.github.io"; E = html.escape
rd = lambda u: (R / u.strip("/") / "index.html").read_text(encoding="utf-8")
PG = {"tr": [("/araclar/", "Tüm Araçlar", "Tüm Araçlar: Ücretsiz Hesaplama ve Araç Listesi | Kolayı Var", "Kolayı Var'daki bütün ücretsiz araçların kategorilere göre tam listesi: finans, eğitim, PDF, günlük yaşam, oyun ve canlı veriler."),
             ("/canli-veriler/", "Canlı Veriler", "Canlı Veriler: Altın, Döviz, Hava, Deprem ve Trafik | Kolayı Var", "Gram altın, döviz kuru, hava durumu, son depremler, İstanbul trafiği ve gündem tek sayfada. Her verinin kaynağı ve son güncelleme saati yazar.")],
      "en": [("/en/tools/", "All Tools", "All Tools: Free Calculators and Everyday Tools | Kolayı Var", "The full list of free tools on Kolayı Var, sorted by category: finance, education, PDF, daily life, games and live data."),
             ("/en/live-data/", "Live Data", "Live Data: Gold, Currency, Weather and Earthquakes | Kolayı Var", "Gold per gram, exchange rates, weather, latest earthquakes, Istanbul traffic and headlines on one page, each with its source and update time.")]}
LIVE = {"tr": [("Altın", "gold", "/altin-fiyatlari/"), ("Döviz", "fxchart", "/doviz-kuru/"), ("Hava", "weather", "/hava-durumu/"), ("İstanbul trafiği", "traffic", "/yol-trafik-durumu/"), ("Son depremler", "quakes", "/deprem-takip/"), ("Gündem", "news", "/dunya-gundemi/"), ("Uzay havası", "space", "/uzay-havasi/"), ("Ücretsiz oyunlar", "games", "/ucretsiz-oyunlar/")],
        "en": [("Gold", "gold", "/en/gold-prices/"), ("Exchange rate", "fxchart", "/en/exchange-rate/"), ("Weather", "weather", "/en/weather/"), ("Istanbul traffic", "traffic", ""), ("Latest earthquakes", "quakes", "/en/earthquake-tracker/"), ("Headlines", "news", "/en/world-news/"), ("Space weather", "space", "/en/space-weather/"), ("Free games", "games", "/en/free-games/")]}
def main():
    for l in ("tr", "en"):
        base = "/hesaplama-araclari/" if l == "tr" else "/en/calculators/"; T = rd(base)
        foot = T[T.index("<footer"):T.index("</footer>")]; cats = [u for u in dict.fromkeys(re.findall(r'<a href="(/[^"]+/)"', foot)) if u.startswith("/en/") == (l == "en") and (R / u.strip("/") / "index.html").exists() and 'class="tool-card"' in rd(u)]
        for i, (u, h, t, d) in enumerate(PG[l]):
            alt = PG["en" if l == "tr" else "tr"][i][0]; s = T
            if i == 0:
                seen, body = set(), ""
                for c in cats:
                    p = rd(c); n = html.unescape(re.sub("<[^>]+>", "", re.search(r"<h1[^>]*>(.*?)</h1>", p, re.S)[1])); k = (re.search(r'class="cat-show (\w+)', p) or [0, "calc"])[1]; cards = []
                    for m in re.finditer(r'<a class="tool-card" href="([^"]+)".*?<b>(.*?)</b>', p, re.S):
                        if m[1] not in seen: seen.add(m[1]); cards.append(f'<li><a href="{m[1]}">{re.sub(chr(32) + "*<span.*?</span>", "", m[2])}</a></li>')
                    if cards: body += f'<div class="subcat-block {k}"><h2 data-n="{len(cards)} {"araç" if l == "tr" else "tools"}"><a href="{c}">{E(n)}</a></h2><ul class="dir-l">{"".join(cards)}</ul></div>'
                lead = f"Kolayı Var’daki {len(seen)} aracın tamamı, kategorilere göre. Adını biliyorsan yukarıdaki aramayı kullan; açıklamalarını okumak için kategori başlığına dokun." if l == "tr" else f"All {len(seen)} tools on Kolayı Var, by category. Know the name? Use the search above. Tap a category heading to read what each tool does."
            else:
                lead = "Altın, döviz, hava, deprem, trafik ve gündem. Her birinin kaynağı ve saati yanında." if l == "tr" else "Gold, currency, weather, earthquakes, traffic and headlines, each with its source and time."
                th = ("Veri", "Kaynak", "Yenilenme", "Verinin zamanı") if l == "tr" else ("Data", "Source", "Update frequency", "Data time")
                body = f'<p class="lv-city"><label for="bd-city">{"Şehir" if l == "tr" else "City"}</label> <select id="bd-city"></select></p><div class="lv-grid live-page">' + "".join(f'<section class="lv-card"><h2>{E(n)}</h2><div data-kv-{k}{"=8" if k in ("quakes", "news") else ""}></div>' + (f'<p><a href="{x}">{"Ayrıntılar" if l == "tr" else "Details"}</a></p>' if x else "") + "</section>" for n, k, x in LIVE[l]) + f'</div><section class="lv-card"><h2>{"Kaynaklar ve yenilenme sıklığı" if l == "tr" else "Sources and update frequency"}</h2><div style="overflow-x:auto"><table class="st"><thead><tr>{"".join(f"<th>{x}</th>" for x in th)}</tr></thead><tbody data-kv-status></tbody></table></div></section>'
            a = s.index('<div class="wrap">'); b = s.index("<footer")
            s = s[:a] + f'<main class="wrap dir-page"><div class="crumb"><a href="{"/" if l == "tr" else "/en/"}">{"Ana sayfa" if l == "tr" else "Home"}</a> › {E(h)}</div><h1>{E(h)}</h1><p class="dir-lead">{E(lead)}</p>{body}</main>\n' + s[b:]
            s = re.sub(r"<title>.*?</title>", f"<title>{E(t)}</title>", s); s = re.sub(r'(<meta (?:name="description"|property="og:description"|name="twitter:description") content=")[^"]*', lambda m: m[1] + E(d), s); s = re.sub(r'(<meta (?:property="og:title"|name="twitter:title") content=")[^"]*', lambda m: m[1] + E(t), s)
            s = re.sub(r'<link rel="canonical"[^>]*>', f'<link rel="canonical" href="{B}{u}">', s); s = re.sub(r'(<meta property="og:url" content=")[^"]*', lambda m: m[1] + B + u, s)
            s = re.sub(r'(?:<link rel="alternate" hreflang[^>]*>\s*)+', "".join(f'<link rel="alternate" hreflang="{x}" href="{B}{y}">' for x, y in (("tr", u if l == "tr" else alt), ("en", alt if l == "tr" else u), ("x-default", u if l == "tr" else alt))) + "\n", s, count=1)
            ld = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Ana sayfa" if l == "tr" else "Home", "item": B + ("/" if l == "tr" else "/en/")}, {"@type": "ListItem", "position": 2, "name": h, "item": B + u}]}
            s = re.sub(r'(?:<script type="application/ld\+json">.*?</script>\s*)+', lambda m: f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>\n', s, count=1, flags=re.S)
            s = re.sub(r'(<a class="pill-btn" href=")[^"]*', lambda m: m[1] + alt, s); s = re.sub(r'(<a class="m-today-link" style="[^"]*" href=")[^"]*', lambda m: m[1] + alt, s); s = re.sub(r'(<li><a href=")[^"]*(">(?:English|Türkçe)</a>)', lambda m: m[1] + alt + m[2], s)
            s = s.replace("</head>", '<link rel="stylesheet" href="/kv-live.css?v=1">\n</head>', 1)
            if i: s = s.replace("</body>", '<script src="/kiv-source.js?v=20261228" defer></script>\n<script src="/kv-home.js?v=20261228" defer></script>\n</body>', 1)
            f = R / u.strip("/") / "index.html"; f.parent.mkdir(parents=True, exist_ok=True); f.write_text(s, encoding="utf-8")
    x = R / "sitemap.xml"; s = x.read_text(encoding="utf-8"); y = R / "sitemap.txt"; q = y.read_text(encoding="utf-8").strip().split("\n")
    for l in PG:
        for u, *_ in PG[l]:
            if B + u + "<" not in s: s = s.replace("</urlset>", f"<url><loc>{B}{u}</loc></url>\n</urlset>")
            if B + u not in q: q.append(B + u)
    x.write_text(s, encoding="utf-8"); y.write_text("\n".join(q) + "\n", encoding="utf-8")
def traffic():
    """Uygulama üreticisi trafik sayfasını baştan yazar; canlı İstanbul trafiği için gereken stil ve betik burada geri eklenir."""
    f = R / "yol-trafik-durumu/index.html"; s = f.read_text(encoding="utf-8").replace("&#x27;", "'")
    if "/kv-live.css" not in s: s = s.replace("</head>", '<link rel="stylesheet" href="/kv-live.css?v=1">\n</head>', 1)
    if "/kv-home.js" not in s: s = s.replace("</body>", '<script src="/kiv-source.js?v=20261228" defer></script>\n<script src="/kv-home.js?v=20261228" defer></script>\n</body>', 1)
    f.write_text(s, encoding="utf-8")
if __name__ == "__main__": main(); traffic()
