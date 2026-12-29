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
code = lambda: re.search(r"\d{4} \d{4}", mail()[-1]["text"])[0].replace(" ", "")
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
c = code(); wrong = str((int(c) + 1) % 100000000).zfill(8)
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
o = G("overview")[1]["olcum"]; t("veri yokken istatistik sıfır, süre uydurulmaz", o["goruntuleme"]["hepsi"] == 0 and o["ilk"] is None and o["sure"] is None)
# --- sayaç ---
S = "http://localhost:8971"; UA = "Mozilla/5.0 (Windows NT 10.0) Chrome/140.0 Safari/537"; SID = lambda n: format(n, "024x")
def hit(p, n=1, ty="hit", u=None, ua=UA, o=S, iz=1, sid=None, ip=None): b = {"t": ty, "p": p, "sid": sid or SID(n), "iz": iz, **({"u": u} if u is not None else {})}; return req("POST", "/c", b, {"origin": o, "user-agent": ua, **({"cf-connecting-ip": ip} if ip else {})})[0]
O = lambda g=7: G("olcum?gun=%d" % g)[1]
t("sayım ilk kurulumda kapalı: kayıt oluşmaz", hit("/kdv-hesaplama/", u=31) == 202 and O()["goruntuleme"]["hepsi"] == 0 and O()["aktif"] == 0 and O()["counting"] is False)
W("PUT", "system", {"hours": 12, "alerts": True, "counting": True})
t("izinsiz istek 403", hit("/kdv-hesaplama/", iz=0) == 403 and req("POST", "/c", {"t": "hit", "p": "/kdv-hesaplama/", "sid": "abcdef123456", "a": 1}, {"origin": S, "user-agent": UA})[0] == 403 and O()["goruntuleme"]["hepsi"] == 0)
t("izinli kayıt", hit("/kdv-hesaplama/", 1, u=31) == 204); hit("/kdv-hesaplama/", 1, u=31); hit("/benim-gunum/", 1); hit("/kdv-hesaplama/", 2, u=5); hit("/", 3, u=30); hit("/uydurma-sayfa/", 3)
t("yabancı köken 403", hit("/x/", o="https://kotu.example") == 403); t("geçersiz yol 400", hit("javascript:alert(1)") == 400); t("geçersiz numara 400", hit("/", sid="abc") == 400); hit("/kdv-hesaplama/", 9, u=31, ua="Googlebot/2.1")
o = O(1); t("tekil: 3 kişi, aynı oturum bir kez, bot yok", o["tekil"]["1"] == 3 and o["aktif"] == 3 and o["goruntuleme"]["1"] == 6, o); t("5 gün önce de gelen 7 günde, 30 gün önce gelen 30 günde sayılır", o["tekil"]["7"] == 2 and o["tekil"]["30"] == 2, o["tekil"])
t("sayfa sıralaması, uydurma adres ayrı satır açmaz", o["sayfalar"][0] == {"k": "/kdv-hesaplama/", "n": 3} and {"k": "(diğer)", "n": 1} in o["sayfalar"] and "uydurma" not in json.dumps(o), o["sayfalar"]); t("saat ve gün grafikleri", sum(o["saatler"]) == 6 and len(o["gunler"]) == 30 and o["gunler"][-1]["pv"] == 6 and o["gunler"][-1]["tekil"] == 3)
t("yanıtta numara, IP, konum, cihaz yok", not re.search(r'"(sid|ip|city|country|device|browser|ua|lang|ref|src)"', json.dumps(o)) and SID(1) not in json.dumps(o)); hit("/", 1, "bye"); hit("/", 77, "bye"); t("çıkış yeni oturum açmaz", O()["aktif"] == 3)
t("eski uçlar kaldırıldı", all(G(x)[0] == 404 for x in ("live", "stats", "report?period=day", "measure")))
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
s, d, _ = W("POST", "publish", {}); t("yayın görevi kapalıysa ya da anahtar yoksa açık bilgi", s == 409 and "sync-content" in d.get("manual", "") + d["error"], d)
# --- yedek ---
t("yedek alma", W("POST", "backups", {})[0] == 200); bid = G("backups")[1][0]["id"]; s, bk, h = G(f"backups/{bid}"); t("yedek indirme", bk["format"] == "kolayivar-yedek" and len(bk["pages"]) == 2 and "attachment" in h["content-disposition"])
t("sayfa silme", W("DELETE", f"pages/{pid}")[0] == 200 and len(G("pages")[1]) == 1); s, d, _ = W("POST", "restore", {"id": bid}); t("geri yükleme", s == 200 and len(G("pages")[1]) == 2 and len(G("backups")[1]) == 2, d)
bad = json.loads(json.dumps(bk)); bad["pages"][0]["slug"] = "../../x"; s, d, _ = W("POST", "restore", {"data": bad}); t("bozuk yedek reddedilir, veri korunur", s == 400 and len(G("pages")[1]) == 2); t("yabancı dosya reddedilir", W("POST", "restore", {"data": {"a": 1}})[0] == 400)
# --- kaynaklar ---
s, d, _ = W("POST", "sources/check", {}); src = {x["id"]: x for x in d["sources"]}; t("kaynak denetimi: dosyalar gerçek zamanlı ölçülür", s == 200 and src["news"]["data_time"] and src["news"]["state"] in ("ok", "stale"), d if s != 200 else src["news"]); t("tarayıcı kaynağı sunucudan ölçülmez, sorun sayılmaz", src["traffic"]["state"] == "wait" and not src["traffic"]["sorun"] and src["traffic"]["try"]); t("durum kayıtları yalnızca sunucu kaynakları", {x["id"] for x in d["log"]} == {"eq", "newstr", "news", "izstop"}, d["log"])
Tt = lambda b, ip="85.1.1.1", ua=UA, o=S, **h: req("POST", "/t", b, {"origin": o, "user-agent": ua, "cf-connecting-ip": ip, **h})[0]
t("ziyaret: açılış yazılır", Tt({"t": "ac", "p": "/kdv-hesaplama/", "r": "google"}) == 204 and Tt({"t": "cik", "p": "/kdv-hesaplama/", "s": 12, "i": 1, "e": 1}) == 204); t("ziyaret: yabancı köken, bozuk tür, izlenmeme sinyali", Tt({"t": "ac", "p": "/"}, o="https://x.com") == 403 and Tt({"t": "zz", "p": "/"}) == 400 and Tt({"t": "ac", "p": "/"}, ip="8.8.1.1", **{"sec-gpc": "1"}) == 202)
Tt({"t": "ac", "p": "/"}, "66.249.1.1", "Mozilla/5.0 (compatible; Googlebot/2.1)"); Tt({"t": "kay", "p": "/", "k": {"ok": ["fx", "zzz"], "no": []}}); z = G("ziyaret")[1]; t("ziyaret raporu sınıflı", z["toplam"]["g"] == {"tekil": 1, "oturum": 1, "pv": 1, "kullanim": 1, "sure": 12} and z["toplam"]["b"]["oturum"] == 1 and z["botlar"][0]["k"] == "Google" and z["araclar"][0]["k"] == "/kdv-hesaplama/", z["toplam"]); t("ziyaretçi sonucu kaynağa işlenir", {x["id"]: x["state"] for x in G("sources")[1]["sources"]}["fx"] == "ok")
print("     durumlar:", {k: v["state"] for k, v in src.items()})
s, _, _ = req("GET", "/__scheduled?cron=*/30+*+*+*+*"); s, _, _ = req("GET", "/__scheduled?cron=*/30+*+*+*+*"); al = [m for m in mail() if "kaynağı sorunu" in m["subject"]]; t("iki başarısız ölçümde tek uyarı e-postası", len(al) == 1, len(al))
t("işlem geçmişi", {"giriş", "sayfa ekleme", "yedekten geri yükleme", "görsel yükleme"} <= {x["action"] for x in G("audit")[1]}); t("bozuk JSON 400", req("PUT", "/admin/api/config", "{", A, jar, True)[0] == 400); t("bilinmeyen uç 404", G("yok")[0] == 404)
# --- yönetim merkezi ---
t("genel bakış", G("overview")[1]["olcum"]["tekil"]["1"] == 3 and "sync" in G("overview")[1] and "sayac" in G("overview")[1])
HM = {"tr": {"h1": "Yeni <b>başlık</b>", "lede": "Kısa tanıtım", "popular": ["/kdv-hesaplama/", "javascript:x"], "order": ["explore", "live", "yok"], "hidden": ["you", "x"]}}
s, d, _ = W("PUT", "config", {"home": HM}); h = d["config"]["home"]["tr"]; t("ana sayfa düzeni doğrulanır", s == 200 and h["popular"] == ["/kdv-hesaplama/"] and h["order"][:2] == ["explore", "live"] and len(h["order"]) == 4 and h["hidden"] == ["you"], h)
t("yayın paketinde ana sayfa var, sistem ayarı yok", (lambda b: b["home"]["tr"]["order"][0] == "explore" and "sys" not in b and "seocheck" not in b)(req("GET", "/api/public/site.json")[1]))
t("kategori rengi kaydı ve yayın paketi", W("PUT", "categories", {"path": "/egitim-ve-sinav/", "color": "petrol", "ord": 10})[0] == 200 and any(c["path"] == "/egitim-ve-sinav/" and c["color"] == "petrol" for c in req("GET", "/api/public/site.json")[1]["categories"])); W("PUT", "categories", {"path": "/hesaplama-araclari/", "color": "url(x)", "name": "Hesap"}); t("listede olmayan renk alınmaz", [c["color"] for c in req("GET", "/api/public/site.json")[1]["categories"] if c["path"] == "/hesaplama-araclari/"] == [""])
rv = G("revisions?kind=config&ref=home")[1]; t("sürüm: ilk kayıtta özgün hâl de saklanır", len(rv) == 2 and rv[1]["who"] == "özgün hâl"); t("sürüme dönüş", W("POST", "revisions/restore", {"id": rv[1]["id"]})[0] == 200 and G("config")[1]["home"]["tr"]["h1"] == "")
W("PUT", "config", {"home": HM})
rv = G(f"revisions?kind=page&ref={pid}")[1]; W("DELETE", f"pages/{pid}"); dl = [x for x in G("revisions")[1] if "silindi" in x["label"]][0]; t("silinen sayfa geçmişten geri gelir", W("POST", "revisions/restore", {"id": dl["id"]})[0] == 200 and G(f"pages/{pid}")[0] == 200); t("olmayan sürüm 404", W("POST", "revisions/restore", {"id": 99999})[0] == 404)
t("arama başlığı kaydı", W("PUT", "seo", {"path": "/kdv-hesaplama/", "title": "KDV Hesaplama: Dahil ve Hariç Tutar", "descr": "Kısa"})[0] == 200 and req("GET", "/api/public/site.json")[1]["seo"][0]["path"] == "/kdv-hesaplama/"); t("bilinmeyen sayfaya arama başlığı 400", W("PUT", "seo", {"path": "/yok/", "title": "x"})[0] == 400)
sq = G("seo")[1]; t("arama raporu okunur", sq["report"]["total"] > 200); s, d, _ = W("POST", "seo/check", {}); t("canlı arama denetimi", s == 200 and {x["name"] for x in d["check"]["items"]} == {"Site haritası", "robots.txt", "ads.txt", "Sayfa örneklemi"} and all(x["state"] == "ok" for x in d["check"]["items"]), d)
V = lambda b: req("POST", "/c", {"p": "/kdv-hesaplama/", "sid": SID(1), "iz": 1, **b}, {"origin": S, "user-agent": UA})[0]
t("hız ve hata türü artık kabul edilmez", V({"t": "v", "lcp": 1800}) == 400 and V({"t": "e", "m": "x"}) == 400)
sy = G("system")[1]; t("sistem: oturum, giriş ve bakım kayıtları", any(x["me"] for x in sy["sessions"]) and any(not x["ok"] for x in sy["logins"]) and "id_h" not in json.dumps(sy) and sy["bakim"]["son"].get("visits") and not sy["bakim"]["hata"], sy["bakim"])
n0 = O()["goruntuleme"]["hepsi"]; W("PUT", "system", {"hours": 12, "alerts": True, "counting": False}); [hit("/", 50, x, u=31) for x in ("hit", "ping", "bye")]; t("sayaç kapatılınca kayıt durur", O()["goruntuleme"]["hepsi"] == n0 and O()["aktif"] <= 3 and O()["counting"] is False); W("PUT", "system", {"hours": 12, "alerts": True, "counting": True})
an = {"on": True, "text": "Eski", "from": "2020-01-01", "to": "2020-02-01"}; W("PUT", "config", {"announce": an}); t("süresi geçen duyuru yayına çıkmaz", req("GET", "/api/public/config")[1]["announce"] is None)
for q in ("overview", "olcum", "olcum/aktif", "sources", "tasks", "users", "backups", "system", "audit", "config", "seo", "revisions", "pages", "images"):
    r0 = req("GET", "/admin/api/" + q); t("girişsiz kapalı: " + q, r0[0] == 401 and "Giriş" in json.dumps(r0[1], ensure_ascii=False), r0[0])
tk = G("tasks"); t("görev durumu uydurulmaz", tk[0] == 200 and (tk[1].get("err") or tk[1]["tasks"]), tk)
_y = W("POST", "sources/yenile", {"ok": ["fx", "zzz"]}); t("canlı verileri yenile: deprem ve haber yeniden alınır, sonuç kaynak kaynak döner", _y[0] == 200 and {x["id"] for x in _y[1]["sonuc"]} == {"eq", "news"} and _y[1]["gorev"] == 0, _y); t("yenile: tek kaynak, bilinmeyen kaynak, dosya görevi", W("POST", "sources/yenile", {"id": "gold", "ok": ["gold"]})[1]["sonuc"] == [] and W("POST", "sources/yenile", {"id": "yok"})[0] == 400 and "update-opendata.yml" in W("POST", "sources/yenile", {"id": "izstop"})[1]["manual"]); t("kaynak yenileme: anahtar yoksa görev bağlantısı", (lambda r: r[0] == 409 and "update-news.yml" in r[1]["manual"])(W("POST", "sources/refresh", {"id": "news"}))); t("doğrudan kaynakta yenileme 400", W("POST", "sources/refresh", {"id": "met"})[0] == 400)
# --- yetkiler ---
t("hesap ekleme", W("PUT", "users", {"email": "Editor@ornek.com", "role": "editor"})[0] == 200 and W("PUT", "users", {"email": "izle@ornek.com", "role": "viewer"})[0] == 200); t("sahip hesabı değiştirilemez", W("PUT", "users", {"email": "yonetici@ornek.com", "role": "viewer"})[0] == 400); t("geçersiz yetki 400", W("PUT", "users", {"email": "a@b.co", "role": "owner"})[0] == 400)
def login(e): q = {}; req("POST", "/admin/auth/request", {"email": e}, {**A, "cf-connecting-ip": e}, q); req("POST", "/admin/auth/verify", {"code": code()}, A, q); return q
ed, vi = login("editor@ornek.com"), login("izle@ornek.com"); X = lambda q, m, p, b=None: req(m, "/admin/api/" + p, b, A, q)[0]
t("editör içerik yazar", X(ed, "PUT", "tools", {"path": "/kredi-hesaplama/", "title": "Kredi"}) == 200); t("editör yetki, yedek, sistem göremez", [X(ed, "GET", p) for p in ("users", "backups", "system")] == [403] * 3 and X(ed, "PUT", "users", {"email": "x@y.zz", "role": "editor"}) == 403 and X(ed, "POST", "restore", {}) == 403)
t("izleyici bakar, yazamaz", X(vi, "GET", "overview") == 200 and X(vi, "PUT", "config", {"featured": []}) == 403 and X(vi, "POST", "publish", {}) == 403)
W("PUT", "users", {"email": "editor@ornek.com", "role": "editor", "active": False}); t("kapatılan hesabın oturumu düşer", X(ed, "GET", "me") == 401); sid2 = [x for x in G("system")[1]["sessions"] if x["email"] == "izle@ornek.com"][0]["id"]; t("oturum uzaktan kapatılır", W("DELETE", "sessions", {"id": sid2})[0] == 200 and X(vi, "GET", "me") == 401)
t("yedek yeni alanları taşır", (W("POST", "backups", {}), (lambda b: b["seo"] and b["config"]["home"]["tr"]["order"][0] == "explore")(G("backups/" + str(G("backups")[1][0]["id"]))[1]))[1])
json.dump(req("GET", "/api/public/site.json")[1], open("/tmp/bundle.json", "w"))
if "--keep" not in sys.argv: t("çıkış oturumu kapatır", W("POST", "logout", {})[0] == 200 and req("GET", "/admin/api/me", jar={"__Host-kv_s": jar.get("__Host-kv_s") or "a" * 64})[0] == 401)
t("dakikada 120 istekten sonrası reddedilir", 429 in [hit("/", 60, "ping", ip="203.0.113.9") for _ in range(130)])
lim = [req("POST", "/admin/auth/request", {"email": "baskasi@ornek.com"}, A)[0] for _ in range(10)]; t("kod isteği hız sınırı 429", 429 in lim)
print(f"\n{OK} başarılı, {BAD} başarısız"); sys.exit(1 if BAD else 0)
