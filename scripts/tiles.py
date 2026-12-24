#!/usr/bin/env python3
"""Kolayı Var marka desenleri: çini karoları, zemin deseni ve logo işareti. Hepsi buradaki geometriyle üretilir (hazır görsel yok)."""
import math, pathlib
OUT = pathlib.Path(__file__).resolve().parent.parent / "brand"
C = dict(k="#1F3FA6", d="#0F2263", t="#13A3A0", w="#FFFFFF", r="#D9432F", s="#E4ECF8", m="#6F8BDD")
f = lambda v: f"{v:.2f}".rstrip("0").rstrip(".")
def star(n, R, r, rot=0, cx=60, cy=60):
    return " ".join(f(cx + (R if i % 2 == 0 else r) * math.sin(rot + math.pi * i / n)) + "," + f(cy - (R if i % 2 == 0 else r) * math.cos(rot + math.pi * i / n)) for i in range(2 * n))
def poly(p, fill, **k): return f'<polygon points="{p}" fill="{fill}"' + "".join(f' {a.replace("_","-")}="{v}"' for a, v in k.items()) + "/>"
def petal(n, R0, R1, w, fill, rot=0):
    out = ""
    for i in range(n):
        a = rot + 2 * math.pi * i / n; P = lambda r, t: (60 + r * math.sin(a + t), 60 - r * math.cos(a + t)); m = (R0 + R1) / 2
        x0, x1, l, q = P(R0, 0), P(R1, 0), P(m, -w), P(m, w)
        out += f'<path d="M{f(x0[0])} {f(x0[1])}Q{f(l[0])} {f(l[1])} {f(x1[0])} {f(x1[1])}Q{f(q[0])} {f(q[1])} {f(x0[0])} {f(x0[1])}Z" fill="{fill}"/>'
    return out
def dots(n, R, r, fill, rot=0): return "".join(f'<circle cx="{f(60 + R * math.sin(rot + 2 * math.pi * i / n))}" cy="{f(60 - R * math.cos(rot + 2 * math.pi * i / n))}" r="{r}" fill="{fill}"/>' for i in range(n))
def corners(fill, kind="q"):
    o = ""
    for x, y in ((0, 0), (120, 0), (0, 120), (120, 120)):
        o += f'<circle cx="{x}" cy="{y}" r="{30 if kind == "q" else 22}" fill="{fill}"/>' if kind != "s" else poly(star(8, 30, 21, 0, x, y), fill)
    return o
S8 = math.cos(math.pi / 4) / math.cos(math.pi / 8)
rt = lambda R: R * 0.7654   # iki karenin kesişiminden doğan sekiz köşeli yıldız
pi = math.pi
T = {
 "fin": (C["k"], corners(C["t"], "s") + poly(star(8, 50, rt(50)), C["w"]) + poly(star(8, 38, rt(38), pi / 8), C["k"]) + petal(8, 8, 30, .42, C["t"]) + poly(star(8, 11, rt(11)), C["w"])),
 "calc": (C["s"], corners(C["k"], "q") + corners(C["w"], "c") + poly(star(4, 56, 30), C["k"]) + poly(star(4, 44, 24, pi / 4), C["t"]) + poly(star(8, 24, rt(24)), C["w"]) + dots(8, 12, 2.6, C["k"]) + dots(1, 0, 4, C["r"])),
 "edu": (C["t"], corners(C["d"], "q") + petal(12, 16, 54, .2, C["w"]) + petal(12, 14, 42, .17, C["d"], pi / 12) + '<circle cx="60" cy="60" r="17" fill="#FFFFFF"/>' + poly(star(8, 13, rt(13)), C["k"])),
 "pdf": (C["w"], corners(C["t"], "s") + poly(star(8, 54, rt(54), pi / 8), C["d"]) + poly(star(8, 43, rt(43)), C["w"]) + poly(star(8, 33, rt(33), pi / 8), C["k"]) + poly(star(8, 20, rt(20)), C["s"]) + dots(1, 0, 6, C["r"])),
 "life": (C["d"], corners(C["k"], "q") + petal(8, 18, 56, .34, C["t"]) + petal(8, 18, 48, .3, C["w"], pi / 8) + dots(8, 45, 3, C["r"], 0) + '<circle cx="60" cy="60" r="18" fill="#1F3FA6"/>' + petal(6, 3, 15, .6, C["w"])),
 "tech": (C["k"], "".join(f'<rect x="{x*30}" y="{y*30}" width="30" height="30" fill="{C["d"]}"/>' for x in range(4) for y in range(4) if (x + y) % 2) + poly(star(4, 58, 41), C["s"]) + poly(star(8, 36, rt(36), pi / 8), C["k"]) + poly(star(8, 25, rt(25)), C["t"]) + poly(star(4, 15, 6), C["w"])),
 "game": (C["s"], corners(C["t"], "q") + poly(star(10, 56, 42), C["k"]) + poly(star(10, 44, 33, pi / 10), C["w"]) + petal(5, 6, 34, .5, C["r"]) + petal(5, 6, 26, .4, C["d"], pi / 5) + dots(1, 0, 6, C["w"])),
 "live": (C["t"], corners(C["w"], "s") + "".join(f'<circle cx="60" cy="60" r="{r}" fill="{c}"/>' for r, c in ((52, C["d"]), (43, C["t"]), (35, C["w"]), (27, C["k"]))) + poly(star(8, 22, rt(22)), C["w"]) + dots(1, 0, 6, C["r"]) + dots(8, 47.5, 2.4, C["w"])),
}
def tile(k): bg, b = T[k]; return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="{bg}"/>{b}</svg>'
def ground(line, fill):
    """Yıldız ve haç örgüsü: Selçuklu duvar çinilerindeki temel düzen, 96 birimde kusursuz tekrar eder."""
    a = 48; R = a; p = star(8, R, rt(R), 0, a, a)
    corner = "".join(poly(star(8, 15, rt(15), 0, x, y), "none", stroke=line, stroke_width="1") for x, y in ((0, 0), (96, 0), (0, 96), (96, 96)))
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">{poly(p, fill, stroke=line, stroke_width="1")}{poly(star(8, 29, rt(29), pi / 8, a, a), "none", stroke=line, stroke_width="1")}{poly(star(8, 12, rt(12), 0, a, a), line, fill_opacity=".55")}{corner}</svg>'
def mark(bg=C["k"], star_c=C["w"], tick=C["k"], r=26):
    """Logo: çini karosunda sekiz köşeli yıldız ve onay işareti."""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="{r}" fill="{bg}"/>{poly(star(8, 49, rt(49)), star_c)}'
            f'<path d="M42 61.5 55 74.5 80 47" fill="none" stroke="{tick}" stroke-width="11" stroke-linecap="square" stroke-linejoin="miter"/></svg>')
if __name__ == "__main__":
    for k in T: (OUT / "tiles" / f"{k}.svg").write_text(tile(k), encoding="utf-8")
    (OUT / "tiles" / "zemin-koyu.svg").write_text(ground("#2F4DAF", "#142A75"), encoding="utf-8")
    (OUT / "tiles" / "zemin-acik.svg").write_text(ground("#DCE5F2", "#F1F5FB"), encoding="utf-8")
    (OUT / "icon.svg").write_text(mark(), encoding="utf-8")
    print("tiles:", len(T), "karo, 2 zemin, 1 logo")
