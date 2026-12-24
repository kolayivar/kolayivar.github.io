#!/usr/bin/env python3
"""css-src/*.css → kv.css. Eski katmanlardan yeni arayüzün sınıflarına ait ve artık hiçbir sayfada kullanılmayan kurallar atılır."""
import pathlib, re, subprocess, tempfile, os
R = pathlib.Path(__file__).resolve().parent.parent
def mini(src):
    t = tempfile.mktemp(suffix=".css"); subprocess.run(["npx", "-y", "lightningcss-cli@1.28.2", "--minify", str(src), "-o", t], check=True, capture_output=True); s = open(t, encoding="utf-8").read(); os.unlink(t); return s
kv = (R / "css-src/kv.css").read_text(encoding="utf-8")
SHELL = set("site header-inner logo main-nav nav-item nav-btn mega header-actions hero hs crumb cat-show cs-lede wn mg ch cg cf tr tl co us bd dd dl qc st related-tools related-all kv-easy-fab kv-consent-tab kv-fav-btn note-x".split())
used = set()
for f in list(R.glob("**/index.html")) + list(R.glob("*.js")) + list(R.glob("*.html")) + list((R / "scripts").glob("*.py")) + list(R.glob("*/*.js")) + list(R.glob("en/*/*.js")):
    if "node_modules" in str(f) or "admin-worker" in str(f): continue
    used |= set(re.findall(r"[A-Za-z_][\w-]*", f.read_text(encoding="utf-8", errors="ignore")))
def split(sel):
    out, d, c = [], 0, ""
    for ch in sel:
        d += ch in "(["; d -= ch in ")]"
        if ch == "," and not d: out.append(c); c = ""
        else: c += ch
    return out + [c]
def purge(s):
    out, i = "", 0
    while i < len(s):
        j = s.find("{", i)
        if j < 0: break
        k = s.find(";", i, j)
        if k >= 0 and s[i] == "@": out += s[i:k + 1]; i = k + 1; continue
        head, d, e = s[i:j], 1, j + 1
        while d: d += s[e] == "{"; d -= s[e] == "}"; e += 1
        body = s[j + 1:e - 1]; i = e
        if head.startswith(("@media", "@supports", "@container", "@layer")):
            b = purge(body); out += f"{head}{{{b}}}" if b else ""
        elif head.startswith("@font-face") and "Archivo" in body: continue
        elif head.startswith("@"): out += f"{head}{{{body}}}"
        else:
            keep = []
            for x in split(head):
                pos = re.sub(r":not\((?:[^()]|\([^()]*\))*\)", "", x); cl = re.findall(r"\.(-?[A-Za-z_][\w-]*)", pos)
                if any(c in SHELL for c in cl) or re.search(r"(^|[\s>])footer|header\.site", pos): continue
                if all(c in used for c in cl): keep.append(x)
            if keep: out += ",".join(keep) + f"{{{body}}}"
    return out
old = "".join(purge(mini(R / f"css-src/{f}.css")) for f in ("style", "yeni-ozellikler", "kiv-system", "kiv-theme"))
old = re.sub(r"([^{}]+)\{([^{}]*)\}", lambda m: m[0] if re.search(r"cd-|qt-ring|timer|hms|clock", m[1]) else m[1] + "{" + re.sub(r"font-variant-numeric:tabular-nums;?", "", m[2]) + "}", old)
old = re.sub(r"[^{}]+\{\}", "", old)
def recolor(m):   # eski mürekkep düğmeler ve kırmızı vurgular yeni palete geçer; kırmızı yalnızca hata ve uyarıda kalır
    b = re.sub(r"(background(?:-color)?|border-color):var\(--t-ink\)", r"\1:var(--k)", m[2])
    if not re.search(r"warn|err|invalid|danger|bad|neg|loss|today|late|due|over", m[1]): b = b.replace("var(--t-red-dark)", "var(--k-d)").replace("var(--t-red)", "var(--k)")
    return m[1] + "{" + b + "}"
old = re.sub(r"([^{}]+)\{([^{}]*)\}", recolor, old)
t = R / "kv.css"; t.write_text(old + kv, encoding="utf-8"); s = mini(t); t.write_text(s, encoding="utf-8"); print("kv.css", len(s))
