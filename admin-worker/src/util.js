export const now = () => Date.now();
export const clip = (s, n) => String(s == null ? "" : s).slice(0, n);
export const dayOf = (ts) => new Date(ts + 3 * 3600e3).toISOString().slice(0, 10);   // Türkiye günü (UTC+3)
export const hourOf = (ts) => new Date(ts + 3 * 3600e3).getUTCHours();
export const SEC = { "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "x-frame-options": "DENY", "permissions-policy": "camera=(), microphone=(), geolocation=()",
  "strict-transport-security": "max-age=31536000", "cross-origin-opener-policy": "same-origin", "x-robots-tag": "noindex, nofollow" };
export const j = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...SEC, ...h } });
export async function sha(s) { const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join(""); }
export const rand = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, "0")).join("");
export const same = (a, b) => { if (a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; };
export const all = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).all().then((r) => r.results || []);
export const run = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).run();
export const audit = (env, who, action, detail) => run(env, "INSERT INTO audit (ts, who, action, detail) VALUES (?,?,?,?)", now(), who, action, clip(detail, 500));

/* Sayaç için hızlı sınır (isolate belleği); giriş için kalıcı sınır (D1). Anahtar karmadır, IP saklanmaz. */
const RL = new Map();
export function limitedFast(key, max, winSec) { const k = key + ":" + Math.floor(now() / (winSec * 1000)); const n = (RL.get(k) || 0) + 1; if (RL.size > 5000) RL.clear(); RL.set(k, n); return n > max; }
export async function limited(env, key, max, winSec) {
  const win = Math.floor(now() / (winSec * 1000)), k = (await sha(key + ":" + win)).slice(0, 24);
  const r = await all(env, "INSERT INTO ratelimit (k, n, win) VALUES (?,1,?) ON CONFLICT(k) DO UPDATE SET n = n + 1 RETURNING n", k, now() + winSec * 1000);
  return r[0].n > max;
}
export async function sendMail(env, to, subject, text) {
  if (!env.RESEND_API_KEY) return { ok: false, why: "E-posta servisi tanımlı değil." };
  try {
    const r = await fetch(env.MAIL_API, { method: "POST", headers: { authorization: "Bearer " + env.RESEND_API_KEY, "content-type": "application/json" }, body: JSON.stringify({ from: env.MAIL_FROM, to: [to], subject, text }), signal: AbortSignal.timeout(10000) });
    return r.ok ? { ok: true } : { ok: false, why: "E-posta servisi " + r.status + " döndürdü." };
  } catch { return { ok: false, why: "E-posta servisine ulaşılamadı." }; }
}
