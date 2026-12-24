/* Google Search Console, yalnızca OKUMA yetkisiyle. Sahibin Google parolası ya da oturumu kullanılmaz:
   Search Console'da "Kısıtlı" kullanıcı olarak eklenen bir hizmet hesabının anahtarı Worker secret'ında (GSC_KEY) durur.
   Anahtar yoksa hiçbir istek yapılmaz ve panel "bağlı değil" der. Yanıt 3 saat bellekte tutulur. */
import { now } from "./util.js";
const b64 = (b) => btoa(typeof b === "string" ? unescape(encodeURIComponent(b)) : String.fromCharCode(...new Uint8Array(b))).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
let tok = null, memo = null;
export const searchReady = (env) => !!env.GSC_KEY;
async function token(env) {
  if (tok && tok.exp > now() + 60e3) return tok.t; let k; try { k = JSON.parse(env.GSC_KEY); } catch { throw { status: 503, msg: "Search Console anahtarı okunamadı. GSC_KEY, indirilen JSON dosyasının tamamı olmalı." }; }
  const t = Math.floor(now() / 1000), head = b64(JSON.stringify({ alg: "RS256", typ: "JWT" })) + "." + b64(JSON.stringify({ iss: k.client_email, scope: "https://www.googleapis.com/auth/webmasters.readonly", aud: "https://oauth2.googleapis.com/token", iat: t, exp: t + 3600 }));
  const der = Uint8Array.from(atob(k.private_key.replace(/-----[^-]+-----|\s/g, "")), (c) => c.charCodeAt(0)), key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const jwt = head + "." + b64(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(head)));
  const r = await fetch(env.GSC_TOKEN || "https://oauth2.googleapis.com/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=" + jwt, signal: AbortSignal.timeout(9000) }), d = await r.json().catch(() => ({}));
  if (!r.ok || !d.access_token) throw { status: 502, msg: "Google anahtarı kabul etmedi. Hizmet hesabını ve anahtarı denetle." }; tok = { t: d.access_token, exp: now() + (d.expires_in || 3600) * 1e3 }; return tok.t;
}
export async function searchData(env) {
  if (memo && now() - memo.at < 3 * 3600e3) return memo;
  const site = encodeURIComponent(env.GSC_SITE || env.SITE_ORIGIN + "/"), api = (env.GSC_API || "https://www.googleapis.com/webmasters/v3") + "/sites/" + site, auth = { authorization: "Bearer " + (await token(env)), "content-type": "application/json" };
  const day = (n) => new Date(now() - n * 864e5).toISOString().slice(0, 10), get = async (u, b) => { const r = await fetch(api + u, { method: b ? "POST" : "GET", headers: auth, body: b ? JSON.stringify(b) : undefined, signal: AbortSignal.timeout(9000) }); if (r.status === 403 || r.status === 404) throw { status: 502, msg: "Search Console bu mülke izin vermedi. Hizmet hesabının e-postasını Search Console'da kullanıcı olarak ekle." }; if (!r.ok) throw { status: 502, msg: "Search Console yanıt vermedi (" + r.status + ")." }; return r.json(); };
  const q = (from, to, dim, n) => get("/searchAnalytics/query", { startDate: day(from), endDate: day(to), dimensions: dim ? [dim] : [], rowLimit: n || 1 });
  /* Google son 2-3 günü geç yayımlar; dönem bu yüzden 3 gün önce biter */
  const [cur, prev, pages, queries, maps] = await Promise.all([q(30, 3), q(58, 31), q(30, 3, "page", 20), q(30, 3, "query", 30), get("/sitemaps").catch(() => ({}))]);
  const one = (r) => (r.rows && r.rows[0]) || { clicks: 0, impressions: 0, ctr: 0, position: 0 }, list = (r) => (r.rows || []).map((x) => ({ k: x.keys[0], c: x.clicks, i: x.impressions, r: x.ctr, p: x.position }));
  memo = { ready: true, at: now(), from: day(30), to: day(3), cur: one(cur), prev: one(prev), pages: list(pages), queries: list(queries), maps: (maps.sitemap || []).map((m) => ({ path: m.path, read: m.lastDownloaded || null, errors: +m.errors || 0, warnings: +m.warnings || 0, sent: (m.contents || []).reduce((a, c) => a + (+c.submitted || 0), 0) })) };
  return memo;
}
