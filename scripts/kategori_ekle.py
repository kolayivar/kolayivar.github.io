"""E-ticaret ve Satış kategorisi (29 Aralık 2026): sayfayı bir kez kurar, menülere ve alt bilgiye ekler. Tekrar çalıştırılabilir; build_all.sh register_new_apps'ten önce çağırır."""
import glob, os, re, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(R); sys.path.insert(0, "scripts")
B = "https://kolayivar.github.io"; OK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M6 9l6 6 6-6"/></svg>'
K = {"tr": dict(u="/e-ticaret-araclari/", a="E-ticaret ve Satış", ilk=("/pazaryeri-komisyon-hesaplama/", "Pazaryeri Komisyon ve Kâr Hesaplama"), kay="ev-ve-mutfak", ev="/ev-ve-mutfak/", sag="Sağlık ve Yaşam", foot="E-ticaret ve Satış: tüm araçlar (1)", tum="Tümü (1)", col="Tüm Araçlar", g="Satıcı araçları",
             p="Pazaryeri kârı, reklam, stok, stok kodu, kargo etiketi ve ürün fotoğrafı: internetten satış yapanların her gün kullandığı araçlar. Bu kategoride 1 ücretsiz araç var."),
     "en": dict(u="/en/ecommerce-tools/", a="E-commerce &amp; Sales", ilk=("/en/marketplace-fee-calculator/", "Marketplace Fee and Profit Calculator"), kay="en/home-and-kitchen", ev="/en/home-and-kitchen/", sag="Health &amp; Wellness", foot="All E-commerce &amp; Sales tools (1)", tum="See all (1)", col="All Tools", g="Seller tools",
             p="Marketplace profit, ads, stock, SKUs, shipping labels and product photos: the tools online sellers use every day. 1 free tools in this category.")}
for l, k in K.items():
    f = k["u"].strip("/") + "/index.html"
    if os.path.exists(f): continue
    s = open(k["kay"] + "/index.html", encoding="utf-8").read(); a, b = re.search(r'(?:<main[^>]*>\n)?<div class="wrap">\n<div class="crumb">', s).start(), s.index("<footer"); tr, en = K["tr"]["u"], K["en"]["u"]; ad = k["a"].replace("&amp;", "&")
    bas = s[:a]; esk = re.search(r'"position": 2, "name": "([^"]*)"', bas)[1]; h = bas[:bas.index("<body")]; h2 = h.replace('"name": "' + esk + '"', '"name": "' + ad + '"').replace("/ev-ve-mutfak/", tr).replace("/en/home-and-kitchen/", en); bas = h2 + bas[len(h):]
    # dil düğmesi karşı dildeki kategoriye gitsin
    kar = K["en" if l == "tr" else "tr"]; son = s[b:]
    hed = lambda x: re.sub(r'href="' + re.escape(kar["ev"]) + r'">((?:🌐 )?(?:English|Türkçe)<)', lambda m: f'href="{kar["u"]}">{m[1]}', x)
    crumb = f'<div class="crumb"><a href="{"/" if l == "tr" else "/en/"}">{"Ana sayfa" if l == "tr" else "Home"}</a> <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 18 6-6-6-6"/></svg> {k["a"]}</div>'
    main = f'<div class="wrap">\n{crumb}\n<div class="cat-hero tic"><div class="cat-ic">🛍️</div><div><h1>{k["a"]}</h1><p>{k["p"]}</p></div></div>\n<div class="subcat-tabs"><button class="subcat-tab active" data-target="sub-0">{k["g"]}</button></div>\n<div class="subcat-block tic" id="sub-0"><h2>{k["g"]}</h2><div class="tool-grid"></div></div>\n</div>\n'
    os.makedirs(os.path.dirname(f), exist_ok=True); open(f, "w", encoding="utf-8").write(hed(bas) + main + hed(son)); print("kuruldu:", f)
n = 0
for p in glob.glob("**/*.html", recursive=True):
    if p.startswith(("node_modules", "scripts", "admin-worker")): continue
    s = o = open(p, encoding="utf-8").read(); l = "en" if '<html lang="en"' in s[:300] else "tr"; k = K[l]
    if f'<a href="{k["u"]}">{k["foot"][:12]}' in s or 'class="main-nav"' not in s: continue
    lk = f'<a href="{k["ilk"][0]}">{k["ilk"][1]}</a>'
    i = s.find('<div class="nav-item"><button class="nav-btn">' + k["sag"])
    if i > 0: s = s[:i] + f'<div class="nav-item"><button class="nav-btn">{k["a"]} {OK}</button><div class="mega"><div class="mega-col"><p class="h4">{k["col"]}</p>{lk}</div><div class="mega-foot"><a href="{k["u"]}">{k["foot"]}</a></div></div></div>' + s[i:]
    i = s.find('<div class="m-acc-item"><button class="m-acc-btn">' + k["sag"])
    if i > 0: s = s[:i] + f'<div class="m-acc-item"><button class="m-acc-btn">{k["a"]} {OK}</button><div class="m-acc-panel">{lk}<a href="{k["u"]}"><b>{k["tum"]}</b></a></div></div>' + s[i:]
    li = re.search(r'<li><a href="' + re.escape(k["ev"]) + r'">[^<]*</a></li>', s)
    if li: s = s[:li.end()] + f'<li><a href="{k["u"]}">{k["a"]}</a></li>' + s[li.end():]
    if s != o: open(p, "w", encoding="utf-8").write(s); n += 1
print("menüye eklendi:", n)
