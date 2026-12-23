#!/usr/bin/env python3
"""Yönetim API'sinin uçtan uca testi (gerçek Workers çalışma ortamı: `wrangler dev --local`).
Gerekenler: site http://localhost:8971, sahte e-posta sunucusu :8990 (/tmp/mail.jsonl'e yazar), panel :8787, ADMIN_EMAILS=yonetici@ornek.com"""
import http.client, json, re, sys
OK = BAD = 0
def t(name, cond, info=""):
    global OK, BAD
    if cond: OK += 1; print("OK   ", name)
    else: BAD += 1; print("HATA ", name, info)
def req(m, p, body=None, h=None, jar=None, raw=False):
    c = http.client.HTTPConnection("localhost", 8787, timeout=60); h = dict(h or {})
    if jar: h["cookie"] = "; ".join(f"{k}={v}" for k, v in jar.items())
    if body is not None and not raw: body = json.dumps(body)
    c.request(m, p, body, h); r = c.getresponse(); d = r.read()
    for v in r.headers.get_all("set-cookie") or []:
        k, x = v.split(";")[0].split("=", 1)
        if jar is not None: jar[k] = x
    try: d = json.loads(d)
    except Exception: pass
    return r.status, d, r.headers
A = {"origin": "http://localhost:8787", "x-kv-admin": "1", "content-type": "application/json"}
mail = lambda: [json.loads(l) for l in open("/tmp/mail.jsonl")] if __import__("os").path.exists("/tmp/mail.jsonl") else []
code = lambda: re.search(r"\d{6}", mail()[-1]["text"])[0]
jar = {}
# --- giriş ---
t("kimliksiz API 401", req("GET", "/admin/api/overview")[0] == 401)
t("kimliksiz panel.js 401", req("GET", "/admin/panel.js")[0] == 401)
t("uydurma oturum çerezi 401", req("GET", "/admin/api/me", jar={"__Host-kv_s": "a" * 64})[0] == 401)
t("yabancı kökenden kod isteği 403", req("POST", "/admin/auth/request", {"email": "yonetici@ornek.com"}, {**A, "origin": "https://kotu.example"})[0] == 403)
t("özel başlıksız kod isteği 403", req("POST", "/admin/auth/request", {"email": "yonetici@ornek.com"}, {"origin": A["origin"]})[0] == 403)
n = len(mail()); s1, b1, _ = req("POST", "/admin/auth/request", {"email": "baskasi@ornek.com"}, A, {})
t("yetkisiz adrese kod gitmez, yanıt aynıdır", s1 == 200 and len(mail()) == n)
s2, b2, h2 = req("POST", "/admin/auth/request", {"email": "Yonetici@ornek.com"}, A, jar)
t("yetkili adrese kod gider", s2 == 200 and len(mail()) == n + 1 and b1 == b2)
t("istek çerezi HttpOnly+Secure+Strict", all(x in h2["set-cookie"] for x in ("HttpOnly", "Secure", "SameSite=Strict")))
c = code(); wrong = str((int(c) + 1) % 1000000).zfill(6)
t("başka tarayıcıda doğru kod geçmez", req("POST", "/admin/auth/verify", {"code": c}, A, {})[0] == 401)
t("yanlış kod 401", req("POST", "/admin/auth/verify", {"code": wrong}, A, jar)[0] == 401)
for _ in range(4): req("POST", "/admin/auth/verify", {"code": wrong}, A, jar)
t("5 yanlıştan sonra doğru kod da geçmez", req("POST", "/admin/auth/verify", {"code": c}, A, jar)[0] == 401)
req("POST", "/admin/auth/request", {"email": "yonetici@ornek.com"}, A, jar); c = code(); old = dict(jar)
s, _, h = req("POST", "/admin/auth/verify", {"code": c}, A, jar)
t("doğru kodla giriş", s == 200 and "__Host-kv_s" in jar)
t("kod ikinci kez kullanılamaz", req("POST", "/admin/auth/verify", {"code": c}, A, old)[0] == 401)
G = lambda p: req("GET", "/admin/api/" + p, jar=jar)
W = lambda m, p, b=None, h=None: req(m, "/admin/api/" + p, b, h or A, jar)
t("oturumla kimlik", G("me")[1]["email"] == "yonetici@ornek.com")
s, d, h = req("GET", "/admin", jar=jar); t("panel sayfası + CSP", s == 200 and "frame-ancestors 'none'" in h["content-security-policy"] and "unsafe" not in h["content-security-policy"])
t("CSRF: başlıksız yazma 403", W("PUT", "config", {"featured": []}, {"origin": A["origin"]})[0] == 403)
t("CSRF: yabancı köken 403", W("PUT", "config", {"featured": []}, {**A, "origin": "https://kotu.example"})[0] == 403)
# --- boş durum ---
o = G("overview")[1]; t("veri yokken istatistik sıfır, başlangıç yok", o["today"]["pv"] == 0 and o["since"] is None and o["active"] == 0)
# --- sayaç ---
S = "http://localhost:8971"; hit = lambda p, ref="", ua="Mozilla/5.0 (Windows NT 10.0) Chrome/140.0 Safari/537", sid="abcdef123456", o=S, n=1: req("POST", "/c", {"t": "hit", "p": p, "r": ref, "n": n, "s": 1, "sid": sid, "l": "tr"}, {"origin": o, "user-agent": ua})[0]
t("sayaç: site kökeni 204", hit("/kdv-hesaplama/", "https://www.google.com/") == 204); hit("/benim-gunum/", ua="Mozilla/5.0 (iPhone) Mobile Safari/604.1", sid="zzzzzz123456", n=0)
t("sayaç: yabancı köken 403", hit("/x/", o="https://kotu.example") == 403); t("sayaç: geçersiz yol 400", hit("javascript:alert(1)") == 400); hit("/bot/", ua="Googlebot/2.1", sid="botbotbot1")
st = G("stats")[1]; t("istatistik: 2 görüntüleme, 1 yeni, bot yok", st["pv"] == 2 and st["fresh"] == 1 and {x["k"] for x in st["sources"]} == {"Google (organik)", "Doğrudan"} and len(st["days"]) == 28)
for p in ("day", "week", "month"): r = G("report?period=" + p)[1]; t("rapor: " + p, r["rows"][0]["pv"] == 2 and r["rows"][0]["k"] == r["current"])
t("rapor: geçersiz dönem 400", G("report?period=yil")[0] == 400); t("canlı: 2 aktif", G("live")[1]["active"] == 2)
# --- içerik ---
BODY = "## Nasıl çalışır?\n\nBu araç **yakıt payını** hesaplar. [KDV aracı](/kdv-hesaplama/) da işine yarayabilir.\n\n- Bir\n- İki\n\n<script>alert(1)</script> " + "Açıklama metni burada devam ediyor. " * 10
P = dict(kind="tool", lang="tr", cat="/finans-ve-para/", title="Yol Paylaşım Hesabı", slug="yol-paylasim-hesabi", icon="🚗", descr="Yolculuk masrafını kişi sayısına böl; yakıt, köprü ve otoyol ücretini tek seferde paylaştır.", body=BODY, status="published",
         calc={"inputs": [{"k": "a", "label": "Toplam masraf", "unit": "TL", "def": 1200}, {"k": "kisi", "label": "Kişi sayısı", "def": 4}], "outputs": [{"label": "Kişi başı", "f": "a / max(kisi, 1)", "unit": "TL", "dec": 2}]})
s, d, _ = W("POST", "pages", P); pid = d.get("id"); t("araç ekleme", s == 200 and pid, d)
t("aynı adres 409", W("POST", "pages", P)[0] == 409); t("sitede var olan adres 409", W("POST", "pages", {**P, "slug": "kdv-hesaplama"})[0] == 409)
for nm, ch in (("kısa içerikle yayın", {"body": "kısa"}), ("bozuk adres", {"slug": "../x"}), ("yabancı kategori", {"cat": "/yok/"}), ("tehlikeli formül", {"calc": {**P["calc"], "outputs": [{"label": "x", "f": "fetch('x')"}]}}), ("tanımsız kod", {"calc": {**P["calc"], "outputs": [{"label": "x", "f": "b+1"}]}})):
    s, d, _ = W("POST", "pages", {**P, "slug": "deneme-x", **ch}); t("reddedildi: " + nm, s == 400 and d["error"], d)
s, d, _ = W("POST", "pages", {**P, "kind": "page", "slug": "gizli-taslak", "status": "draft", "body": "", "descr": ""}); t("taslak sayfa", s == 200); did = d["id"]
t("düzenleme", W("PUT", f"pages/{pid}", {**P, "title": "Yol Masrafı Paylaştırma"})[0] == 200 and G(f"pages/{pid}")[1]["title"] == "Yol Masrafı Paylaştırma")
t("araç düzenleme", W("PUT", "tools", {"path": "/kredi-hesaplama/", "title": "Kredi Taksit <b>Hesabı</b>", "badge": "new"})[0] == 200); t("araç yayından kaldırma", W("PUT", "tools", {"path": "/refleks-testi/", "hidden": True})[0] == 200)
t("kategori düzenleme", W("PUT", "categories", {"path": "/finans-ve-para/", "name": "Para ve Finans", "lede": "Yeni tanıtım metni.", "ord": 2})[0] == 200); t("bilinmeyen kategori 400", W("PUT", "categories", {"path": "/yok/", "name": "x"})[0] == 400)
# --- görsel ---
def up(data, ty, name="Örnek Görsel.png"):
    b = "XX"; q = f'--{b}\r\ncontent-disposition: form-data; name="file"; filename="{name}"\r\ncontent-type: {ty}\r\n\r\n'.encode() + data + f"\r\n--{b}--\r\n".encode(); return req("POST", "/admin/api/images", q, {**A, "content-type": "multipart/form-data; boundary=XX"}, jar, True)
import struct, zlib
ch = lambda k, d: struct.pack(">I", len(d)) + k + d + struct.pack(">I", zlib.crc32(k + d)); PNG = b"\x89PNG\r\n\x1a\n" + ch(b"IHDR", struct.pack(">IIBBBBB", 40, 30, 8, 2, 0, 0, 0)) + ch(b"IDAT", zlib.compress(b"".join(b"\0" + bytes((210, 35, 42)) * 40 for _ in range(30)))) + ch(b"IEND", b"")
s, d, _ = up(PNG, "image/png"); key = d.get("key", ""); t("görsel yükleme", s == 200 and re.fullmatch(r"ornek-gorsel-[a-z0-9]+\.png", key), d)
t("sahte PNG 415", up(b"<svg onload=alert(1)>", "image/png")[0] == 415); t("SVG 415", up(b"<svg/>", "image/svg+xml")[0] == 415); t("büyük dosya 413", up(PNG + b"\0" * 700000, "image/png")[0] == 413)
s, d, h = req("GET", "/img/" + key); t("görsel aynen döner", s == 200 and d == PNG and h["content-type"] == "image/png"); t("görsel yolu kaçağı 404", req("GET", "/img/..%2f..%2fx.png")[0] == 404)
s, d, _ = W("PUT", "config", {"announce": {"on": True, "text": "Merhaba <script>", "link": "javascript:alert(1)", "tone": "ok"}, "featured": ["/benim-gunum/", "kötü yol"], "showcase": {"tr": {"on": True, "title": "Yeni yıl planı", "text": "2027 tatillerini gör.", "link": "/resmi-tatiller/", "button": "Tatillere bak", "image": key}, "en": {}}})
t("vitrin: kötü bağlantı ve yol ayıklanır", s == 200 and d["config"]["announce"]["link"] == "" and d["config"]["featured"] == ["/benim-gunum/"]); t("kullanılan görsel silinemez 409", W("DELETE", "images/" + key)[0] == 409)
# --- herkese açık ---
s, d, h = req("GET", "/api/public/config", h={"origin": S}); t("genel ayar + CORS yalnızca siteye", h["access-control-allow-origin"] == S and d["hidden"] == ["/refleks-testi/"] and req("GET", "/api/public/config", h={"origin": "https://x.y"})[2]["access-control-allow-origin"] is None)
s, bun, _ = req("GET", "/api/public/site.json"); t("yayın paketi: taslak sızmaz", [p["slug"] for p in bun["pages"]] == ["yol-paylasim-hesabi"] and bun["images"] == [key] and "gizli-taslak" not in json.dumps(bun)); json.dump(bun, open("/tmp/bundle.json", "w")); open("/tmp/" + key, "wb").write(PNG)
s, d, _ = W("POST", "publish", {}); t("yayın anahtarı yoksa açık yönlendirme", s == 409 and "sync-content" in d["manual"])
# --- yedek ---
t("yedek alma", W("POST", "backups", {})[0] == 200); bid = G("backups")[1][0]["id"]; s, bk, h = G(f"backups/{bid}"); t("yedek indirme", bk["format"] == "kolayivar-yedek" and len(bk["pages"]) == 2 and "attachment" in h["content-disposition"])
t("sayfa silme", W("DELETE", f"pages/{pid}")[0] == 200 and len(G("pages")[1]) == 1); s, d, _ = W("POST", "restore", {"id": bid}); t("geri yükleme", s == 200 and len(G("pages")[1]) == 2 and len(G("backups")[1]) == 2, d)
bad = json.loads(json.dumps(bk)); bad["pages"][0]["slug"] = "../../x"; s, d, _ = W("POST", "restore", {"data": bad}); t("bozuk yedek reddedilir, veri korunur", s == 400 and len(G("pages")[1]) == 2); t("yabancı dosya reddedilir", W("POST", "restore", {"data": {"a": 1}})[0] == 400)
# --- kaynaklar ---
s, d, _ = W("POST", "sources/check", {}); src = {x["id"]: x for x in d["sources"]}; t("kaynak denetimi: dosyalar gerçek zamanlı ölçülür", s == 200 and src["gold"]["data_time"] and src["gold"]["state"] in ("ok", "stale"), d if s != 200 else src["gold"]); t("İBB: başarısız kaynak kesinti görünür", src["traffic"]["state"] == "down"); t("durum kayıtları", len(d["log"]) == len(src))
print("     durumlar:", {k: v["state"] for k, v in src.items()})
s, _, _ = req("GET", "/__scheduled?cron=*/30+*+*+*+*"); s, _, _ = req("GET", "/__scheduled?cron=*/30+*+*+*+*"); al = [m for m in mail() if "kesinti" in m["subject"]]; t("iki başarısız ölçümde tek uyarı e-postası", len(al) == 1, len(al))
t("işlem geçmişi", {"giriş", "sayfa ekleme", "yedekten geri yükleme", "görsel yükleme"} <= {x["action"] for x in G("audit")[1]}); t("bozuk JSON 400", req("PUT", "/admin/api/config", "{", A, jar, True)[0] == 400); t("bilinmeyen uç 404", G("yok")[0] == 404)
if "--keep" not in sys.argv: t("çıkış oturumu kapatır", W("POST", "logout", {})[0] == 200 and req("GET", "/admin/api/me", jar={"__Host-kv_s": jar.get("__Host-kv_s") or "a" * 64})[0] == 401)
lim = [req("POST", "/admin/auth/request", {"email": "baskasi@ornek.com"}, A)[0] for _ in range(10)]; t("kod isteği hız sınırı 429", 429 in lim)
print(f"\n{OK} başarılı, {BAD} başarısız"); sys.exit(1 if BAD else 0)
