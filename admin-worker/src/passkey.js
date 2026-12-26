/* Geçiş anahtarı (passkey / WebAuthn): telefonun parmak izi, yüz tanıma ya da ekran kilidiyle giriş. E-posta kodu gerekmez.
 * Anahtar yalnızca e-posta koduyla ya da başka bir geçiş anahtarıyla yeni girilmiş oturumdan eklenir. Sunucuda yalnızca genel anahtar durur; sızsa bile giriş yapılamaz. */
import { now, sha, rand, same, all, run, limited, audit, clip, sendMail } from "./util.js";
import { roleOf, mode, cookie, setC, logIn, oturumAc } from "./auth.js";
const WID = "__Host-kv_w", SURE = 5 * 60e3, TAZE = 30 * 60e3, EN_COK = 10;
const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const coz = (s) => { if (typeof s !== "string" || s.length > 4000 || !/^[A-Za-z0-9_-]*$/.test(s)) throw new Error("biçim"); return Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0)); };
const bit = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const ALG = { "-7": [{ name: "ECDSA", namedCurve: "P-256" }, { name: "ECDSA", hash: "SHA-256" }], "-257": [{ name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, "RSASSA-PKCS1-v1_5"] };
/* Tarayıcının verdiği genel anahtar, cihazın kimlik verisindeki (COSE) anahtarla aynı mı? Araya giren bir betik başka anahtar kaydettiremesin. */
const kullaniciNo = async (email) => b64(new TextEncoder().encode((await sha("kv:" + email)).slice(0, 32)));
export function coseOku(d) {
  let i = 0; const uz = (k) => { if (k < 24) return k; if (k === 24) return d[i++]; if (k === 25) { i += 2; return d[i - 2] * 256 + d[i - 1]; } throw new Error("cbor"); };
  const al = () => { if (i >= d.length) throw new Error("cbor"); const x = d[i++], t = x >> 5, n = uz(x & 31); if (t === 0) return n; if (t === 1) return -1 - n; if (t === 2) { if (i + n > d.length) throw new Error("cbor"); i += n; return d.slice(i - n, i); } if (t === 5) { const m = new Map(); for (let k = 0; k < n; k++) { const a = al(); m.set(a, al()); } return m; } throw new Error("cbor"); };
  const m = al(); if (!(m instanceof Map)) throw new Error("cbor"); return m;
}
async function anahtarAyni(k, alg, cose) {
  const m = coseOku(cose), w = await crypto.subtle.exportKey("jwk", k); if (m.get(3) !== alg) return false;
  return alg === -7 ? m.get(1) === 2 && m.get(-1) === 1 && b64(m.get(-2)) === w.x && b64(m.get(-3)) === w.y : m.get(1) === 3 && b64(m.get(-1)) === w.n && b64(m.get(-2)) === w.e;
}
/* ECDSA imzası DER biçiminde gelir; WebCrypto r||s ister. */
export function derHam(d) { let i = 2; if (d[0] !== 0x30 || d[1] & 0x80) throw new Error("der"); const al = () => { if (d[i++] !== 2) throw new Error("der"); const n = d[i++]; let x = d.slice(i, i + n); i += n; while (x.length > 32 && x[0] === 0) x = x.slice(1); if (x.length > 32 || !n) throw new Error("der"); const o = new Uint8Array(32); o.set(x, 32 - x.length); return o; }; const r = al(), s = al(); if (i !== d.length) throw new Error("der"); const o = new Uint8Array(64); o.set(r); o.set(s, 32); return o; }
async function soruAc(env, tur, email) { const rid = rand(24), soru = b64(crypto.getRandomValues(new Uint8Array(32))); await run(env, "INSERT INTO pk_soru (rid, soru, tur, email, exp) VALUES (?,?,?,?,?)", await sha(rid), soru, tur, email, now() + SURE); return { soru, h: { "set-cookie": setC(WID, rid, SURE / 1000) } }; }
const soruAl = async (req, env, tur) => { const r = cookie(req, WID); return r ? (await all(env, "DELETE FROM pk_soru WHERE rid=? AND tur=? AND exp > ? RETURNING soru, email", await sha(r), tur, now()))[0] : null; };   // tek kullanımlık
async function denetle(url, cdj, ad, tur, soru) {
  const c = JSON.parse(new TextDecoder().decode(cdj)); if (c.type !== tur || c.challenge !== soru || c.origin !== url.origin || c.crossOrigin === true) throw new Error("bağlam");
  if (ad.length < 37 || !bit(ad.slice(0, 32), new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(url.hostname))))) throw new Error("alan");
  if ((ad[32] & 5) !== 5) throw new Error("kullanıcı doğrulanmadı");   // UP + UV: cihaz kilidi, parmak izi ya da yüz zorunlu
  if ((ad[32] & 16) && !(ad[32] & 8)) throw new Error("bayrak");   // yedeklenmiş ama yedeklenebilir değil: standart dışı
}
/* ---- giriş (oturumsuz) ---- */
export async function girisSor(req, env, url) {
  if (await limited(env, "pk-ip:" + (req.headers.get("cf-connecting-ip") || ""), 30, 900)) return { status: 429, body: { error: "Çok fazla deneme. 15 dakika sonra yeniden dene." } };
  const { soru, h } = await soruAc(env, "giris", null); return { status: 200, headers: h, body: { challenge: soru, rpId: url.hostname, timeout: SURE, userVerification: "required" } };
}
export async function girisDogrula(req, env, url, b) {
  const no = async (why, email = "") => { await logIn(req, env, email, false, "Geçiş anahtarı: " + why); return { status: 401, body: { error: "Geçiş anahtarı kabul edilmedi. Yeniden dene ya da e-posta koduyla gir." } }; };
  if (await limited(env, "pkv-ip:" + (req.headers.get("cf-connecting-ip") || ""), 20, 900)) return { status: 429, body: { error: "Çok fazla deneme. 15 dakika sonra yeniden dene." } };
  const q = await soruAl(req, env, "giris"); if (!q) return no("süresi dolmuş istek");
  const [p] = await all(env, "SELECT * FROM passkeys WHERE id=?", clip(b.id, 1400)); if (!p) return no("tanınmayan anahtar"); if (!await roleOf(env, p.email)) return no("yetkisi kaldırılmış hesap", p.email);
  if (b.user && !same(String(b.user), await kullaniciNo(p.email))) return no("anahtar başka hesaba ait", p.email);
  try {
    const cdj = coz(b.client), ad = coz(b.auth); await denetle(url, cdj, ad, "webauthn.get", q.soru);
    const [imp, ver] = ALG[p.alg], k = await crypto.subtle.importKey("spki", coz(p.spki), imp, false, ["verify"]), hh = new Uint8Array(await crypto.subtle.digest("SHA-256", cdj)), m = new Uint8Array(ad.length + 32); m.set(ad); m.set(hh, ad.length);
    const sig = coz(b.sig); if (!await crypto.subtle.verify(ver, k, p.alg === -7 ? derHam(sig) : sig, m)) return no("imza geçersiz", p.email);
    const n = new DataView(ad.buffer, ad.byteOffset).getUint32(33); if ((n || p.sayac) && n <= p.sayac) return no("sayaç geriledi; anahtar kopyalanmış olabilir", p.email);
    await run(env, "UPDATE passkeys SET sayac=?, used=? WHERE id=?", n, now(), p.id);
  } catch (e) { return no("doğrulanamadı", p.email); }
  return oturumAc(req, env, p.email, "Geçiş anahtarıyla", p.id);
}
/* ---- yönetim (oturumlu) ---- */
export const liste = (env, email) => all(env, "SELECT id, ad, created, used FROM passkeys WHERE email=? ORDER BY created DESC", email);
export async function ekleSor(req, env, url, me) {
  if (mode(env) !== "otp") return { status: 409, body: { error: "Bu kurulumda giriş Cloudflare Access ile yapılıyor." } };
  const [s] = await all(env, "SELECT created FROM sessions WHERE id_h=?", me.sid); if (!s || now() - s.created > TAZE) return { status: 403, body: { error: "Güvenlik için yeni girilmiş oturum gerekir. Çıkıp yeniden gir, sonra ilk 30 dakika içinde ekle." } };
  const l = await liste(env, me.email); if (l.length >= EN_COK) return { status: 409, body: { error: "En çok " + EN_COK + " cihaz eklenebilir. Önce kullanmadığını kaldır." } };
  const { soru, h } = await soruAc(env, "ekle", me.email);
  return { status: 200, headers: h, body: { challenge: soru, rp: { id: url.hostname, name: "Kolayı Var Yönetim" }, user: { id: await kullaniciNo(me.email), name: me.email, displayName: me.email }, pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }], excludeCredentials: l.map((x) => ({ type: "public-key", id: x.id })), authenticatorSelection: { residentKey: "required", requireResidentKey: true, userVerification: "required" }, attestation: "none", timeout: SURE } };
}
export async function ekle(req, env, url, me, b) {
  const q = await soruAl(req, env, "ekle"); if (!q || q.email !== me.email) return { status: 400, body: { error: "İsteğin süresi doldu. Yeniden dene." } };
  try {
    const cdj = coz(b.client), ad = coz(b.auth), id = coz(b.id), spki = coz(b.key), alg = +b.alg; await denetle(url, cdj, ad, "webauthn.create", q.soru); if (!ALG[alg] || !(ad[32] & 64)) throw new Error("anahtar yok");
    const n = ad[53] * 256 + ad[54]; if (!n || !bit(ad.slice(55, 55 + n), id)) throw new Error("kimlik uyuşmuyor"); const k = await crypto.subtle.importKey("spki", spki, ALG[alg][0], true, ["verify"]); if (!await anahtarAyni(k, alg, ad.slice(55 + n))) throw new Error("anahtar uyuşmuyor");
    await run(env, "INSERT INTO passkeys (id, email, alg, spki, sayac, ad, created) VALUES (?,?,?,?,?,?,?)", b.id, me.email, alg, b.key, new DataView(ad.buffer, ad.byteOffset).getUint32(33), clip(b.ad, 60).replace(/[\u0000-\u001f<>]/g, "").trim() || "Cihaz", now());
  } catch (e) { return { status: 400, body: { error: /UNIQUE/.test(String(e)) ? "Bu cihaz zaten ekli." : "Cihazın yanıtı doğrulanamadı. Yeniden dene." } }; }
  await audit(env, me.email, "geçiş anahtarı ekleme", clip(b.ad, 60));
  await sendMail(env, me.email, "Kolayı Var: panele yeni cihaz eklendi", "Yönetim paneline kodsuz giriş için yeni bir cihaz eklendi: " + (clip(b.ad, 60).replace(/[\u0000-\u001f<>]/g, "") || "Cihaz") + "\n\nBunu sen yapmadıysan panelde Güvenlik sayfasından cihazı kaldır ve bütün oturumları kapat.").catch(() => {}); return { status: 200, body: { ok: true } };
}
export async function kaldir(env, me, id) { const r = await all(env, "DELETE FROM passkeys WHERE id=? AND email=? RETURNING ad", clip(id, 1400), me.email); if (!r.length) return { status: 404, body: { error: "Cihaz bulunamadı." } }; const o = await all(env, "DELETE FROM sessions WHERE pk=? AND id_h<>? RETURNING id_h", clip(id, 1400), me.sid || ""); await audit(env, me.email, "geçiş anahtarı kaldırma", r[0].ad + (o.length ? " · " + o.length + " oturumu kapatıldı" : "")); return { status: 200, body: { ok: true } }; }
