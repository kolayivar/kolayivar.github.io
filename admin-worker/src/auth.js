/* Yönetici girişi, parola yoktur. Geçiş anahtarı (parmak izi, yüz, ekran kilidi) passkey.js'tedir; ilk kurulumu ve yedeği e-posta kodudur:
 *  A) E-posta kodu: yalnızca ADMIN_EMAILS'teki adrese 8 haneli, 10 dakika geçerli, tek kullanımlık kod gider (Resend).
 *     Kod ve oturum anahtarı veritabanında karma olarak durur; 5 yanlış denemede kod yanar.
 *  B) Cloudflare Access: ACCESS_TEAM ve ACCESS_AUD tanımlıysa yalnızca Access'in imzalı kimliği kabul edilir.
 * Hiçbiri yapılandırılmadıysa panel kapalıdır. */
import { sys } from "./manage.js";
import { now, sha, rand, same, all, run, limited, sendMail, audit, clip } from "./util.js";
const OTP_MIN = 10, SES_H = 12, COOKIE = "__Host-kv_s", RID = "__Host-kv_r";
export const admins = (env) => (env.ADMIN_EMAILS || "").toLowerCase().split(",").map((x) => x.trim()).filter(Boolean);
/* Sahipler ADMIN_EMAILS'ten gelir; panelden eklenen hesaplar "editor" ya da "viewer" olur. */
export async function roleOf(env, email) { if (admins(env).includes(email)) return "owner"; const [u] = await all(env, "SELECT role FROM users WHERE email=? AND active=1", email); return u && ["editor", "viewer"].includes(u.role) ? u.role : null; }
export const logIn = (req, env, email, ok, why) => run(env, "INSERT INTO logins (ts,email,ok,why,place,ua) VALUES (?,?,?,?,?,?)", now(), clip(email, 200), ok ? 1 : 0, why, clip([req.cf && req.cf.city, req.cf && req.cf.country].filter(Boolean).join(", "), 80), clip(req.headers.get("user-agent"), 160)).catch(() => {});
export function mode(env) { if (!admins(env).length) return "none"; if (env.ACCESS_TEAM && env.ACCESS_AUD) return "access"; if (env.RESEND_API_KEY) return "otp"; return "none"; }
export const cookie = (req, n) => { const m = (req.headers.get("cookie") || "").match(new RegExp("(?:^|; )" + n + "=([a-f0-9]{16,128})(?:;|$)")); return m ? m[1] : ""; };
export const setC = (n, v, sec) => `${n}=${v}; Path=/; Max-Age=${sec}; HttpOnly; Secure; SameSite=Strict`;

export async function who(req, env) {
  const m = mode(env);
  if (m === "access") return verifyAccess(req, env);
  if (m !== "otp") return { ok: false, why: "Yönetim paneli henüz yapılandırılmadı.", setup: true };
  const t = cookie(req, COOKIE); if (!t) return { ok: false, why: "Giriş gerekli." };
  const [s] = await all(env, "SELECT email, exp FROM sessions WHERE id_h = ?", await sha(t));
  if (!s || s.exp < now()) return { ok: false, why: "Oturum süresi doldu." };
  const role = await roleOf(env, s.email); if (!role) return { ok: false, why: "Bu hesap yönetici değil." };
  return { ok: true, email: s.email, role, sid: await sha(t) };
}
/* Eşit olasılıklı rakamlar: 250 ve üstü bayt atılır. 8 hane, adresi bilen birinin art arda kod isteyip denemesini anlamsız kılar. */
export const rakam = (n) => { let s = ""; while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(16))) if (b < 250 && s.length < n) s += b % 10; return s; };
export async function requestCode(req, env, body) {
  const ip = req.headers.get("cf-connecting-ip") || "", email = clip(body.email, 200).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { status: 400, body: { error: "Geçerli bir e-posta yaz." } };
  if (await limited(env, "otp-ip:" + ip, 8, 900)) return { status: 429, body: { error: "Çok fazla deneme. 15 dakika sonra yeniden dene." } };
  const rid = rand(24), headers = { "set-cookie": setC(RID, rid, OTP_MIN * 60) };
  /* Adres yönetici değilse de aynı yanıt verilir; hangi adresin yetkili olduğu sızmaz. */
  const generic = { status: 200, headers, body: { ok: true, message: "Adres yetkiliyse kod gönderildi. 10 dakika geçerli." } };
  if (!await roleOf(env, email)) { await logIn(req, env, email, false, "Yetkisiz adres kod istedi"); return generic; }
  if (await limited(env, "otp-mail:" + email, 6, 900)) return generic;
  const code = rakam(8), salt = rand(12);
  await run(env, "INSERT INTO otp (rid, email, salt, code_h, exp, created) VALUES (?,?,?,?,?,?)", await sha(rid), email, salt, await sha(salt + code), now() + OTP_MIN * 60e3, now());
  const r = await sendMail(env, email, "Kolayı Var yönetim giriş kodu", `Giriş kodun: ${code.slice(0, 4)} ${code.slice(4)}\n\nKod 10 dakika geçerlidir ve yalnızca kodu istediğin tarayıcıda çalışır.\nBu girişi sen istemediysen bir şey yapman gerekmez.`);
  if (!r.ok) { await audit(env, "sistem", "giriş kodu gönderilemedi", r.why); return { status: 502, body: { error: "Kod gönderilemedi: e-posta servisi yanıt vermedi. Biraz sonra yeniden dene." } }; }
  return generic;
}
export async function verifyCode(req, env, body) {
  const ip = req.headers.get("cf-connecting-ip") || "", rid = cookie(req, RID), code = clip(body.code, 12).replace(/\D/g, "");
  const bad = { status: 401, body: { error: "Kod hatalı ya da süresi dolmuş. Yeni kod isteyebilirsin." } };
  if (await limited(env, "ver-ip:" + ip, 20, 900)) return { status: 429, body: { error: "Çok fazla deneme. 15 dakika sonra yeniden dene." } };
  if (!rid || code.length !== 8) return bad;
  const id = await sha(rid);   // önce deneme sayılır, sonra karşılaştırılır: eşzamanlı denemeler sınırı aşamaz
  const [o] = await all(env, "UPDATE otp SET tries = tries + 1 WHERE rid = ? AND exp > ? AND tries < 5 RETURNING email, salt, code_h", id, now());
  if (!o || !same(await sha(o.salt + code), o.code_h) || !await roleOf(env, o.email)) { await logIn(req, env, o ? o.email : "", false, o ? "Yanlış kod" : "Süresi dolmuş ya da kilitlenmiş kod"); return bad; }
  const used = await all(env, "DELETE FROM otp WHERE rid = ? RETURNING rid", id); if (!used.length) return bad;   // tek kullanımlık
  return oturumAc(req, env, o.email, "E-posta koduyla");
}
export async function oturumAc(req, env, email, nasil, pk = null) {
  const eski = cookie(req, COOKIE); if (eski) await run(env, "DELETE FROM sessions WHERE id_h = ?", await sha(eski));   // yeni girişte bu tarayıcının önceki oturumu kapanır
  const tok = rand(32), H = (await sys(env)).hours || SES_H;
  await run(env, "INSERT INTO sessions (id_h, email, created, exp, ua, pk) VALUES (?,?,?,?,?,?)", await sha(tok), email, now(), now() + H * 3600e3, clip(req.headers.get("user-agent"), 120), pk);
  await audit(env, email, "giriş", nasil); await logIn(req, env, email, true, nasil);
  return { status: 200, headers: { "set-cookie": setC(COOKIE, tok, H * 3600) }, body: { ok: true } };
}
export async function logout(req, env, everywhere, email) {
  if (everywhere) await run(env, "DELETE FROM sessions WHERE email = ?", email); else await run(env, "DELETE FROM sessions WHERE id_h = ?", await sha(cookie(req, COOKIE)));
  return { "set-cookie": setC(COOKIE, "", 0) };
}

/* ---- Cloudflare Access imzalı kimliği ---- */
let JWKS = null, JWKS_AT = 0;
const b64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
async function keys(env, force) { if (force || !JWKS || now() - JWKS_AT > 3600e3) { const r = await fetch(`https://${env.ACCESS_TEAM}.cloudflareaccess.com/cdn-cgi/access/certs`); JWKS = (await r.json()).keys; JWKS_AT = now(); } return JWKS; }
async function verifyAccess(req, env) {
  const no = (why) => ({ ok: false, why }), tok = req.headers.get("cf-access-jwt-assertion"); if (!tok) return no("Cloudflare Access kimliği yok.");
  try {
    const [h, p, s] = tok.split("."); if (!s) return no("Geçersiz kimlik.");
    const head = JSON.parse(new TextDecoder().decode(b64u(h))), body = JSON.parse(new TextDecoder().decode(b64u(p)));
    if (head.alg !== "RS256") return no("Bilinmeyen imza.");
    let jwk = (await keys(env)).find((k) => k.kid === head.kid); if (!jwk && now() - JWKS_AT > 60e3) jwk = (await keys(env, true)).find((k) => k.kid === head.kid); if (!jwk) return no("Bilinmeyen imza anahtarı.");
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    if (!await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64u(s), new TextEncoder().encode(h + "." + p))) return no("İmza doğrulanamadı.");
    if (!(Array.isArray(body.aud) ? body.aud : [body.aud]).includes(env.ACCESS_AUD)) return no("Hedef kitle uyuşmuyor.");
    if (!(body.exp * 1000 > now())) return no("Oturum süresi doldu.");
    if (body.iss !== `https://${env.ACCESS_TEAM}.cloudflareaccess.com`) return no("Yayımlayıcı uyuşmuyor.");
    const email = String(body.email || "").toLowerCase(); const role = await roleOf(env, email); if (!role) return no("Bu hesap yönetici değil.");
    return { ok: true, email, role };
  } catch { return no("Kimlik doğrulanamadı."); }
}
