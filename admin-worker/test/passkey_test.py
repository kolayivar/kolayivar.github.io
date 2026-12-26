"""WebAuthn denetimi: yazılımla taklit edilen bir doğrulayıcı sunucuya geçerli ve bozuk yanıtlar gönderir.
Çalıştırma: yerel wrangler (8787) ve sahte e-posta sunucusu (8990) açıkken  python3 test/passkey_test.py
Hiçbir istek canlı panele gitmez."""
import base64, hashlib, json, os, re, struct, urllib.request
from cryptography.hazmat.primitives import hashes, serialization as S
from cryptography.hazmat.primitives.asymmetric import ec, padding, rsa
B = "http://localhost:8787"; RP = "localhost"; MAIL = os.environ.get("MAIL_LOG", "/tmp/mail.jsonl"); ok = bad = 0
def t(n, c, x=""):
    global ok, bad
    if c: ok += 1
    else: bad += 1; print("HATA", n, x)
b64 = lambda b: base64.urlsafe_b64encode(b).decode().rstrip("="); sha = lambda b: hashlib.sha256(b).digest()
def req(m, p, body=None, jar=None, ip="1.1.1.1"):
    h = {"origin": B, "x-kv-admin": "1", "content-type": "application/json", "cf-connecting-ip": ip, "user-agent": "kv-test"}
    if jar: h["cookie"] = "; ".join(f"{k}={v}" for k, v in jar.items())
    r = urllib.request.Request(B + p, None if body is None else json.dumps(body).encode(), h, method=m)
    try: x = urllib.request.urlopen(r)
    except urllib.error.HTTPError as e: x = e
    for c in x.headers.get_all("set-cookie") or []:
        k, v = c.split(";")[0].split("=", 1)
        if jar is not None: jar[k] = v
    d = x.read(); return x.status, json.loads(d) if d[:1] in b"{[" and d else {}
code = lambda: re.search(r"\d{4} \d{4}", [json.loads(x) for x in open(MAIL)][-1]["text"])[0].replace(" ", "")
def otp(ip): j = {}; req("POST", "/admin/auth/request", {"email": "yonetici@ornek.com"}, j, ip); s = req("POST", "/admin/auth/verify", {"code": code()}, j, ip); assert s[0] == 200, s; return j
def cb(x):  # küçük CBOR yazıcı
    h = lambda t, n: bytes([t << 5 | n]) if n < 24 else bytes([t << 5 | 24, n]) if n < 256 else bytes([t << 5 | 25]) + struct.pack(">H", n)
    if isinstance(x, int): return h(0, x) if x >= 0 else h(1, -1 - x)
    if isinstance(x, bytes): return h(2, len(x)) + x
    return h(5, len(x)) + b"".join(cb(k) + cb(v) for k, v in x.items())
class Anahtar:
    def __init__(s, tur="ec"):
        s.tur, s.id, s.n = tur, os.urandom(32), 0; s.k = ec.generate_private_key(ec.SECP256R1()) if tur == "ec" else rsa.generate_private_key(65537, 2048); p = s.k.public_key().public_numbers(); i = lambda v, n: v.to_bytes(n, "big")
        s.cose = cb({1: 2, 3: -7, -1: 1, -2: i(p.x, 32), -3: i(p.y, 32)} if tur == "ec" else {1: 3, 3: -257, -1: i(p.n, 256), -2: i(p.e, 3)}); s.alg = -7 if tur == "ec" else -257
        s.spki = s.k.public_key().public_bytes(S.Encoding.DER, S.PublicFormat.SubjectPublicKeyInfo)
    def kayit(s, o, **q):
        cd = json.dumps({"type": q.get("type", "webauthn.create"), "challenge": q.get("ch", o["challenge"]), "origin": q.get("origin", B), "crossOrigin": q.get("cross", False)}).encode()
        ad = sha(q.get("rp", RP).encode()) + bytes([q.get("fl", 0x45)]) + struct.pack(">I", s.n) + bytes(16) + struct.pack(">H", 32) + s.id + s.cose
        return {"id": b64(s.id), "client": b64(cd), "auth": b64(ad), "key": b64(q.get("spki", s.spki)), "alg": s.alg, "ad": q.get("ad", "Deneme")}
    def giris(s, o, **q):
        if "n" not in q: s.n += 1
        cd = json.dumps({"type": q.get("type", "webauthn.get"), "challenge": q.get("ch", o["challenge"]), "origin": q.get("origin", B), "crossOrigin": q.get("cross", False)}).encode(); ad = sha(q.get("rp", RP).encode()) + bytes([q.get("fl", 5)]) + struct.pack(">I", q.get("n", s.n)); m = ad + sha(cd); k = q.get("k", s.k)
        sig = k.sign(m, ec.ECDSA(hashes.SHA256())) if s.tur == "ec" else k.sign(m, padding.PKCS1v15(), hashes.SHA256())
        return {"id": b64(s.id), "client": b64(cd), "auth": b64(ad), "sig": b64(sig), **({"user": q["user"]} if "user" in q else {})}
def ekle(j, a, **q): s, o = req("POST", "/admin/api/passkeys/new", {}, j); assert s == 200, o; return req("POST", "/admin/api/passkeys", a.kayit(o, **q), j), o
N = [10]
def gir(a, jar=None, **q): N[0] += 1; j = {} if jar is None else jar; ip = f"2.2.{N[0]}.1"; s, o = req("POST", "/admin/auth/pk", {}, j, ip); return req("POST", "/admin/auth/pk-verify", a.giris(o, **q), j, ip), j, o, ip
uid = b64(hashlib.sha256(b"kv:yonetici@ornek.com").hexdigest()[:32].encode())
j = otp("3.3.3.1"); a = Anahtar()
for n, q in (("başka site kökeni", {"origin": "https://kotu.example"}), ("başka alan adı (RP ID)", {"rp": "kotu.example"}), ("kullanıcı doğrulaması yok", {"fl": 0x41}), ("başka soru", {"ch": b64(os.urandom(32))}), ("giriş yanıtı kayıtta", {"type": "webauthn.get"}), ("başka çerçeveden", {"cross": True}), ("uyuşmayan genel anahtar", {"spki": Anahtar().spki}), ("anahtar verisi yok", {"fl": 5}), ("tutarsız yedek bayrağı", {"fl": 0x55})):
    r, _ = ekle(j, a, **q); t("kayıtta reddedilir: " + n, r[0] == 400, r)
r, o = ekle(j, a); t("geçerli kayıt", r[0] == 200, r); t("aynı yanıt ikinci kez kullanılamaz", req("POST", "/admin/api/passkeys", a.kayit(o), j)[0] == 400)
t("yeni cihaz e-postayla bildirilir", "yeni cihaz" in [json.loads(x) for x in open(MAIL)][-1]["subject"])
t("kayıtta yalnızca genel anahtar istenir", o["authenticatorSelection"]["userVerification"] == "required" and o["attestation"] == "none" and len(base64.urlsafe_b64decode(o["challenge"] + "==")) == 32); t("kullanıcı kimliğinde e-posta yok", o["user"]["id"] == uid)
rk = Anahtar("rsa"); r, _ = ekle(j, rk, ad="<b>Windows</b>"); t("RSA anahtarı (Windows Hello)", r[0] == 200, r); l = req("GET", "/admin/api/passkeys", None, j)[1]; t("cihaz adı temizlenir, anahtar verilmez", all("<" not in x["ad"] and set(x) == {"id", "ad", "created", "used"} for x in l), l)
r, jp, o, ip = gir(a, user=uid); t("geçerli giriş", r[0] == 200, r); t("oturum açıldı", req("GET", "/admin/api/me", None, jp)[0] == 200); t("RSA ile giriş", gir(rk)[0][0] == 200)
son = a.giris(o, n=a.n); t("aynı yanıt yeniden gönderilemez", req("POST", "/admin/auth/pk-verify", son, dict(jp), ip)[0] == 401)
for n, q in (("başka site kökeni", {"origin": "https://kotu.example"}), ("başka alan adı", {"rp": "kotu.example"}), ("kullanıcı doğrulaması yok", {"fl": 1}), ("başka soru", {"ch": b64(os.urandom(32))}), ("kayıt yanıtı girişte", {"type": "webauthn.create"}), ("başka anahtarın imzası", {"k": ec.generate_private_key(ec.SECP256R1())}), ("sayaç geriledi (kopya anahtar)", {"n": 1}), ("başka hesabın kimliği", {"user": b64(b"x" * 32)})):
    r = gir(a, **q)[0]; t("girişte reddedilir: " + n, r[0] == 401, r)
t("tanınmayan anahtar", gir(Anahtar())[0][0] == 401)
s, o = req("POST", "/admin/auth/pk", {}, {}, "4.4.4.4"); t("soru başka tarayıcıda geçmez", req("POST", "/admin/auth/pk-verify", a.giris(o), {}, "4.4.4.4")[0] == 401)
s, o = req("POST", "/admin/api/passkeys/new", {}, j); jj = dict(j); t("kayıt sorusu girişte kullanılamaz", req("POST", "/admin/auth/pk-verify", a.giris(o), jj, "4.4.4.5")[0] == 401)
eski = dict(jp); r, jp, _, _ = gir(a, jp); t("yeni girişte oturum anahtarı değişir, eskisi kapanır", r[0] == 200 and eski["__Host-kv_s"] != jp["__Host-kv_s"] and req("GET", "/admin/api/me", None, eski)[0] == 401)
t("oturumsuz cihaz eklenemez", req("POST", "/admin/api/passkeys/new", {}, {})[0] == 401)
r = req("DELETE", "/admin/api/passkeys", {"id": b64(a.id)}, j); t("cihaz kaldırılır", r[0] == 200, r); t("kaldırılan cihazın açık oturumu kapanır", req("GET", "/admin/api/me", None, jp)[0] == 401); t("öteki oturum açık kalır", req("GET", "/admin/api/me", None, j)[0] == 200); t("kaldırılan cihaz giremez", gir(a)[0][0] == 401)
d = [req("POST", "/admin/auth/pk-verify", {"id": "AA"}, {}, "5.5.5.5")[0] for _ in range(22)]; t("hız sınırı", d[-1] == 429, d); d = [req("POST", "/admin/auth/pk", {}, {}, "5.5.5.6")[0] for _ in range(32)]; t("soru hız sınırı", d[-1] == 429)
m = [json.loads(x) for x in open(MAIL)]; t("giriş kodu e-posta konusunda görünmez", all(not re.search(r"\d{4}", x["subject"]) for x in m))
print(ok, "başarılı,", bad, "başarısız")
raise SystemExit(bool(bad))
