#!/usr/bin/env python3
"""brand/icons.svg: kullanılan Tabler ikonları (MIT) tek dosyada. Kullanım: npm i @tabler/icons (geçici klasörde), python3 scripts/build_icons.py <node_modules>"""
import re, sys, pathlib
R = pathlib.Path(__file__).resolve().parent.parent; sys.path.insert(0, str(R / "scripts")); import catalog as K
b = pathlib.Path(sys.argv[1]) / "@tabler/icons/icons"
EXTRA = "temperature umbrella check moon alert-triangle cloud-snow cloud-fog droplet school"
icons = {v["icon"] for v in {**K.tools("tr"), **K.tools("en")}.values()} | {c[5] for c in K.CATS} | set(K.UI_ICONS) | set(EXTRA.split()); o = '<svg xmlns="http://www.w3.org/2000/svg">'
for i in sorted(icons):
    fl = i.endswith("-filled"); f = b / ("filled/" + i[:-7] if fl else "outline/" + i); s = open(str(f) + ".svg").read(); x = re.search(r"<svg[^>]*>(.*)</svg>", s, re.S)[1]
    x = re.sub(r"\s+", " ", re.sub(r'<path stroke="none" d="M0 0h24v24H0z" fill="none"\s*/>', "", x)).strip()
    o += f'<symbol id="{i}" viewBox="0 0 24 24"' + (' fill="currentColor"' if fl else ' fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"') + f">{x}</symbol>"
(R / "brand/icons.svg").write_text(o + "</svg>\n"); print(len(icons), "ikon")
