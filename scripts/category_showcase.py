#!/usr/bin/env python3
"""Kategori sayfalarının üst bandını ürün vitrinine dönüştürür (tekrar çalıştırılabilir).
Her kategoriye özgün bir SVG illüstrasyon, sayılar ve seçilmiş 3 öne çıkan araç ekler.
Alt gruplar ve araç kartları olduğu gibi kalır."""
import glob, html, re, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
E = lambda s: html.escape(s, quote=True)

ART = {  # 320x220 görünüm kutusu; renkler --cat ve --cat-tint değişkenlerinden
 "fin": '<rect x="40" y="130" width="34" height="60" rx="4" class="a1"/><rect x="88" y="100" width="34" height="90" rx="4" class="a2"/><rect x="136" y="70" width="34" height="120" rx="4" class="a1"/><rect x="184" y="40" width="34" height="150" rx="4" class="a3"/><path d="M48 120 L100 92 L150 104 L206 34" class="ln"/><circle cx="262" cy="70" r="34" class="a2"/><circle cx="262" cy="70" r="22" class="a4"/><text x="262" y="79" class="tx">₺</text>',
 "calc": '<rect x="70" y="24" width="180" height="176" rx="18" class="a1"/><rect x="88" y="40" width="144" height="40" rx="8" class="a4"/>' + "".join(f'<rect x="{88+c*38}" y="{92+r*26}" width="30" height="20" rx="5" class="{"a3" if c==3 else "a2"}"/>' for r in range(4) for c in range(4)),
 "edu": '<path d="M40 60 Q100 40 160 64 L160 190 Q100 168 40 186Z" class="a2"/><path d="M280 60 Q220 40 160 64 L160 190 Q220 168 280 186Z" class="a1"/><path d="M60 90 Q100 80 140 94 M60 116 Q100 106 140 120 M180 94 Q220 80 260 90 M180 120 Q220 106 260 116" class="ln"/><path d="M226 18 l8 16 18 3-13 12 3 18-16-9-16 9 3-18-13-12 18-3z" class="a3"/>',
 "tic": '<path d="M60 92 H260 V196 H60Z" class="a1"/><path d="M48 92 L70 40 H250 L272 92Z" class="a2"/><path d="M48 92 H272 M104 40 L94 92 M160 40 V92 M216 40 L226 92" class="ln"/><rect x="82" y="118" width="70" height="52" rx="5" class="a4"/><rect x="176" y="118" width="56" height="78" rx="5" class="a3"/><path d="M176 156 h56" class="ln"/>',
 "ev": '<path d="M46 112 L160 28 L274 112 V196 H46Z" class="a1"/><path d="M30 122 L160 24 L290 122" class="ln w"/><rect x="138" y="136" width="44" height="60" rx="4" class="a4"/><rect x="74" y="128" width="40" height="34" rx="4" class="a2"/><rect x="206" y="128" width="40" height="34" rx="4" class="a2"/><path d="M94 128 v34 M74 145 h40 M226 128 v34 M206 145 h40" class="ln"/><circle cx="173" cy="168" r="3.5" class="a3"/>',
 "sag": '<path d="M160 188 C70 132 60 62 112 48 C138 42 156 60 160 76 C164 60 182 42 208 48 C260 62 250 132 160 188Z" class="a1"/><path d="M36 112 h74 l14-30 22 62 18-46 12 14 h108" class="ln w"/><circle cx="262" cy="50" r="18" class="a3"/><path d="M262 40 v20 M252 50 h20" class="ln"/>',
 "pdf": '<rect x="120" y="40" width="130" height="160" rx="10" class="a2" transform="rotate(8 185 120)"/><rect x="96" y="34" width="130" height="160" rx="10" class="a1" transform="rotate(-4 160 114)"/><path d="M90 30 h92 l34 34 v132 a8 8 0 0 1-8 8 H90 a8 8 0 0 1-8-8 V38 a8 8 0 0 1 8-8z" class="a4"/><path d="M182 30 v34 h34" class="a3"/><path d="M102 96 h90 M102 116 h90 M102 136 h64" class="ln"/><text x="148" y="178" class="tx sm">PDF</text>',
 "life": '<circle cx="96" cy="78" r="40" class="a3"/><path d="M96 20 v12 M96 124 v12 M38 78 h12 M142 78 h12 M55 37 l9 9 M128 110 l9 9 M55 119 l9-9 M128 46 l9-9" class="ln"/><path d="M160 196 V118 l64-52 64 52 v78z" class="a1"/><rect x="208" y="146" width="32" height="50" rx="4" class="a4"/><path d="M146 122 l78-64 78 64" class="ln w"/><path d="M20 196 Q90 170 160 196" class="a2"/>',
 "tech": '<rect x="110" y="60" width="100" height="100" rx="14" class="a1"/><rect x="134" y="84" width="52" height="52" rx="6" class="a4"/>' + "".join(f'<path d="M{x} 60 v-30 M{x} 160 v30" class="ln"/><circle cx="{x}" cy="26" r="6" class="a3"/><circle cx="{x}" cy="194" r="6" class="a2"/>' for x in (130, 160, 190)) + "".join(f'<path d="M110 {y} h-40 M210 {y} h40" class="ln"/><circle cx="64" cy="{y}" r="6" class="a2"/><circle cx="256" cy="{y}" r="6" class="a3"/>' for y in (84, 110, 136)),
 "game": '<rect x="60" y="60" width="96" height="96" rx="18" class="a1" transform="rotate(-12 108 108)"/><circle cx="88" cy="88" r="8" class="a4"/><circle cx="128" cy="128" r="8" class="a4"/><circle cx="108" cy="108" r="8" class="a4"/><rect x="170" y="80" width="90" height="90" rx="18" class="a2" transform="rotate(14 215 125)"/><circle cx="200" cy="110" r="7" class="a4"/><circle cx="230" cy="140" r="7" class="a4"/><circle cx="230" cy="110" r="7" class="a4"/><circle cx="200" cy="140" r="7" class="a4"/>' + "".join(f'<rect x="{x}" y="{y}" width="10" height="10" rx="2" class="a3" transform="rotate({r} {x} {y})"/>' for x, y, r in ((40, 30, 20), (270, 40, 45), (150, 22, 10), (290, 190, 30), (30, 190, 60))),
 "eq": '<path d="M10 120 h60 l12-40 14 90 16-120 18 150 14-110 12 60 10-30 h134" class="ln w"/><circle cx="250" cy="70" r="40" class="a2"/><circle cx="250" cy="70" r="24" class="a1"/><circle cx="250" cy="70" r="8" class="a3"/>',
 "air": '<path d="M30 80 h160 a26 26 0 1 0-26-26" class="ln w"/><path d="M30 120 h220 a24 24 0 1 1-24 24" class="ln w"/><path d="M30 160 h120 a18 18 0 1 0-18-18" class="ln"/><circle cx="262" cy="56" r="30" class="a3"/><path d="M210 190 q20-30 40 0 q20-30 40 0" class="a2"/>',
 "news": '<circle cx="160" cy="110" r="82" class="a1"/><ellipse cx="160" cy="110" rx="36" ry="82" class="ln"/><path d="M78 110 h164 M92 70 h136 M92 150 h136" class="ln"/><circle cx="252" cy="42" r="16" class="a3"/><path d="M40 200 h80 M40 186 h56" class="ln w"/>',
 "space": '<circle cx="150" cy="116" r="58" class="a1"/><ellipse cx="150" cy="116" rx="110" ry="26" class="ln w" transform="rotate(-14 150 116)"/><circle cx="128" cy="98" r="12" class="a4"/><circle cx="270" cy="40" r="10" class="a3"/>' + "".join(f'<circle cx="{x}" cy="{y}" r="2.5" class="a4"/>' for x, y in ((30, 30), (60, 190), (250, 190), (300, 120), (90, 20), (200, 30), (20, 120))),
}
SPOT = {  # (tr yolu, en yolu)
 "fin": (["/brutten-nete-maas-hesaplama/", "/kdv-hesaplama/", "/odeme-takvimi/"], ["/en/vat-calculator/", "/en/payment-calendar/", "/en/envelope-budget/"]),
 "calc": (["/yuzde-hesaplama/", "/yas-hesaplama/", "/vucut-kitle-indeksi-hesaplama/"], ["/en/percentage-calculator/", "/en/age-calculator/", "/en/bmi-calculator/"]),
 "edu": (["/sinav-takvimi/", "/yks-puan-hesaplama/", "/ders-calisma-merkezi/"], ["/en/study-hub/", "/en/gpa-calculator/", "/en/study-planner/"]),
 "pdf": (["/pdf-birlestirme/", "/gorsel-sikistirma/", "/resimden-yaziya-ocr/"], ["/en/merge-pdf/", "/en/image-compressor/", "/en/image-to-text-ocr/"]),
 "life": (["/benim-gunum/", "/namaz-vakitleri/", "/e-devlet-kisayollari/"], ["/en/my-day/", "/en/what-to-wear/", "/en/family-calendar/"]),
 "tech": (["/qr-kod-olusturucu/", "/internet-hiz-testi/", "/cv-hazirlama/"], ["/en/qr-code-generator/", "/en/internet-speed-test/", "/en/resume-builder/"]),
}
L = {"tr": ("araç", "alt grup", "Öne çıkanlar", "Tüm araçlara in"), "en": ("tools", "groups", "Featured", "Jump to all tools")}


def tool_info(path):
    f = ROOT / path.strip("/") / "index.html"
    if not f.exists():
        return None
    s = f.read_text(encoding="utf-8")
    h1 = re.search(r"<h1>(.*?)</h1>", s, re.S); d = re.search(r'<meta name="description" content="([^"]*)"', s); ic = re.search(r'<span class="ic">([^<]*)</span>', s)
    if not h1:
        return None
    desc = html.unescape(d.group(1)) if d else ""
    desc = desc if len(desc) <= 115 else desc[:113].rsplit(" ", 1)[0] + "…"
    return {"h": html.unescape(re.sub(r"<[^>]+>", "", h1.group(1))), "d": desc, "ic": ic.group(1) if ic else "•"}


n = 0
for f in sorted(glob.glob(str(ROOT / "**/index.html"), recursive=True)):
    s = open(f, encoding="utf-8").read()
    m = re.search(r'<div class="cat-hero ([a-z]+)">(.*?)</div></div>', s, re.S)
    mv = re.search(r'<section class="cat-show ([a-z]+)".*?</section><!--/cat-show-->', s, re.S)
    if not m and not mv:
        continue
    lang = "en" if "/en/" in f.replace(str(ROOT), "") else "tr"
    if mv:  # önceki vitrini, saklanan özgün bandı kullanarak yeniden kur
        orig = re.search(r"<!--cat-hero-orig:(.*?)-->", mv.group(0), re.S)
        old = html.unescape(orig.group(1)) if orig else None
        if not old:
            continue
        s = s.replace(mv.group(0), old); m = re.search(r'<div class="cat-hero ([a-z]+)">(.*?)</div></div>', s, re.S)
    key, inner = m.group(1), m.group(2)
    ic = re.search(r'<div class="cat-ic">(.*?)</div>', inner).group(1)
    h1 = re.search(r"<h1>(.*?)</h1>", inner).group(1)
    p = re.search(r"<p>(.*?)</p>", inner, re.S).group(1)
    tools = len(re.findall(r'<a class="tool-card"', s)); groups = len(re.findall(r'class="subcat-block', s))
    spot = ""
    if key in SPOT:
        items = [(u, tool_info(u)) for u in SPOT[key][0 if lang == "tr" else 1]]
        items = [(u, t) for u, t in items if t]
        if items:
            spot = (f'<div class="cs-spot" aria-label="{L[lang][2]}"><p class="cs-spot-h">{L[lang][2]}</p><div class="cs-spot-grid">'
                    + "".join(f'<a class="cs-card" href="{u}"><span class="cs-ic" aria-hidden="true">{t["ic"]}</span><b>{E(t["h"])}</b><span>{E(t["d"])}</span></a>' for u, t in items) + "</div></div>")
    art = ART.get(key, ART["life"])
    new = (f'<section class="cat-show {key}"><!--cat-hero-orig:{E(m.group(0))}--><div class="cs-wrap"><div class="cs-text"><p class="cs-kicker">{tools} {L[lang][0]}, {groups} {L[lang][1]}</p>'
           f'<h1>{h1}</h1><p class="cs-lede">{p}</p><a class="cs-jump" href="#sub-0">{L[lang][3]} ↓</a></div>'
           f'<svg class="cs-art" viewBox="0 0 320 220" aria-hidden="true" focusable="false">{art}</svg></div>{spot}</section><!--/cat-show-->')
    s = s.replace(m.group(0), new, 1)
    open(f, "w", encoding="utf-8").write(s); n += 1
print("category_showcase:", n, "kategori sayfası")
