#!/usr/bin/env python3
"""Site geneli betiği (Kolay görünüm, sesli okuma, favoriler) tüm sayfalara ekler; tekrar çalıştırılabilir."""
import glob, re, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
TAG = '<script src="/kiv-life.js?v=20270101" defer></script>'
n = 0
for f in glob.glob(str(ROOT / "**/index.html"), recursive=True):
    if "/node_modules/" in f or "/scripts/" in f:
        continue
    s = open(f, encoding="utf-8").read(); o = s
    s = re.sub(r'<script src="/kiv-life\.js\?v=[^"]*" defer></script>\n?', "", s)
    s = s.replace("</body>", TAG + "\n</body>", 1)
    if s != o:
        open(f, "w", encoding="utf-8").write(s); n += 1
print("inject_sitewide:", n, "sayfa")
