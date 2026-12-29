/* Yönetim merkezi: yetkiler, sürüm geçmişi, arama görünümü, performans, sistem durumu. */
import { now, clip, dayOf, all, run } from "./util.js";
import { admins } from "./auth.js";
import { SOURCES, pubQuakes, TARAYICI } from "./monitor.js";
import { topla } from "./haber.js";
import { kaynakBildir } from "./ziyaret.js";
import * as C from "./cms.js";
export const SYS = { alerts: true, hours: 12, counting: false, temel: true };   // ayar okunamazsa sayım kapalı kalır
export async function sys(env) { const [r] = await all(env, "SELECT v FROM settings WHERE k='sys'"); try { return { ...SYS, ...JSON.parse(r.v) }; } catch { return { ...SYS }; } }
export const vSys = (b) => ({ alerts: !!b.alerts, counting: !!b.counting, temel: b.temel !== false, hours: [4, 12, 24].includes(+b.hours) ? +b.hours : 12 });

/* ---- yetki: hangi rol neyi yazabilir ---- */
const OWNER = [/^users/, /^restore$/, /^sessions/, /^system$/];
export function may(role, method, p) {
  if (role === "owner") return true;
  if (method === "GET") return !/^(users|system|backups)/.test(p);
  if (p === "logout" || p === "passkeys" || p === "passkeys/new") return true;   // herkes yalnızca kendi cihazını yönetir
  return role === "editor" && !OWNER.some((r) => r.test(p));
}
export const listUsers = async (env) => [...admins(env).map((email) => ({ email, role: "owner", active: 1, fixed: true })), ...(await all(env, "SELECT email, role, active, added, by_who FROM users ORDER BY added")).filter((u) => !admins(env).includes(u.email))];
export function vUser(env, b) {
  const email = clip(b.email, 200).trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Geçerli bir e-posta yaz." };
  if (admins(env).includes(email)) return { error: "Bu adres sahip hesabı; yetkisi GitHub'daki ADMIN_EMAILS değerinden gelir." };
  if (!["editor", "viewer"].includes(b.role)) return { error: "Yetki seç." };
  return { user: { email, role: b.role, active: b.active === false ? 0 : 1 } };
}

/* ---- sürüm geçmişi ---- */
export async function rev(env, who, kind, ref, label, next, prev) {
  ref = String(ref); const st = [], ins = (w, d) => env.DB.prepare("INSERT INTO revisions (ts, who, kind, ref, label, data) VALUES (?,?,?,?,?,?)").bind(now(), w, kind, ref, clip(label, 120), JSON.stringify(d));
  if (prev !== undefined && !(await all(env, "SELECT 1 x FROM revisions WHERE kind=? AND ref=? LIMIT 1", kind, ref)).length) st.push(ins("özgün hâl", prev));
  st.push(ins(who, next)); await env.DB.batch(st);
}
export const revs = (env, kind, ref) => kind ? all(env, "SELECT id, ts, who, kind, ref, label FROM revisions WHERE kind=? AND ref=? ORDER BY id DESC LIMIT 50", kind, ref) : all(env, "SELECT id, ts, who, kind, ref, label FROM revisions ORDER BY id DESC LIMIT 150");
export async function revert(env, who, id) {
  const [r] = await all(env, "SELECT * FROM revisions WHERE id=?", id); if (!r) return { error: "Sürüm bulunamadı.", status: 404 }; const d = JSON.parse(r.data), st = [];
  if (r.kind === "page") {
    if (d) { const v = C.vPage(d); if (v.error) return { error: v.error, status: 400 }; const [o] = await all(env, "SELECT id FROM pages WHERE id=?", +r.ref); const [clash] = await all(env, "SELECT id FROM pages WHERE lang=? AND slug=? AND id<>?", v.page.lang, v.page.slug, +r.ref); if (clash) return { error: "Bu adresi artık başka bir sayfa kullanıyor.", status: 409 }; if (o) await C.savePage(env, v.page, +r.ref); else await C.insPage(env, v.page, +r.ref).run(); }
  } else if (r.kind === "config") for (const [k, v] of Object.entries(C.vConfig(d))) st.push(C.setS(env, k, v));
  else if (r.kind === "tool") { const t = C.vTool({ ...d, path: r.ref }); st.push(C.putTool(env, t)); }
  else if (r.kind === "category") { const c = C.vCat({ ...d, path: r.ref }); st.push(C.putCat(env, c)); }
  else if (r.kind === "seo") st.push(C.putSeo(env, C.vSeo({ ...d, path: r.ref })));
  else return { error: "Bu kayıt türü geri alınamaz.", status: 400 };
  st.push(C.bump(env)); await env.DB.batch(st); await rev(env, who, r.kind, r.ref, (r.label || "").replace(/ \(geri alındı\)$/, "") + " (geri alındı)", d); return { ok: true, kind: r.kind, ref: r.ref };
}

/* ---- arama görünümü ve performans ---- */
const get = (u, o) => fetch(u, { ...o, headers: { "user-agent": "kolayivar.github.io durum denetimi" }, signal: AbortSignal.timeout(9000) });
export async function seoCheck(env) {
  const S = env.SITE_ORIGIN, items = [], add = (name, state, msg) => items.push({ name, state, msg }); let urls = [];
  try { const r = await get(S + "/sitemap.xml?m=" + now()); const t = await r.text(); urls = [...t.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]); const foreign = urls.filter((u) => !u.startsWith("https://kolayivar.github.io/")).length; add("Site haritası", r.ok && urls.length && !foreign ? "ok" : "down", r.ok ? urls.length + " adres" + (foreign ? ", " + foreign + " yabancı adres" : "") + (new Set(urls).size !== urls.length ? ", yinelenen var" : "") : "HTTP " + r.status); } catch { add("Site haritası", "down", "Ulaşılamadı"); }
  try { const r = await get(S + "/robots.txt"), t = await r.text(); add("robots.txt", r.ok && /sitemap:/i.test(t) && !/^disallow:\s*\/\s*$/im.test(t) ? "ok" : "down", !r.ok ? "HTTP " + r.status : /^disallow:\s*\/\s*$/im.test(t) ? "Bütün site taramaya kapalı" : /sitemap:/i.test(t) ? "Tarama açık, site haritası bildirilmiş" : "Site haritası satırı yok"); } catch { add("robots.txt", "down", "Ulaşılamadı"); }
  try { const r = await get(S + "/ads.txt"), t = await r.text(); add("ads.txt", r.ok && /google\.com,\s*pub-\d+/.test(t) ? "ok" : "down", r.ok ? (/google\.com,\s*pub-\d+/.test(t) ? "Google satırı var" : "Google satırı yok") : "HTTP " + r.status); } catch { add("ads.txt", "down", "Ulaşılamadı"); }
  const pick = urls.map((u) => [Math.random(), u]).sort((a, b) => a[0] - b[0]).slice(0, 30).map((x) => S + new URL(x[1]).pathname), bad = [];
  await Promise.all(pick.map(async (u) => { try { const r = await get(u, { method: "HEAD", redirect: "manual" }); if (r.status !== 200) bad.push(new URL(u).pathname + " (" + r.status + ")"); } catch { bad.push(new URL(u).pathname + " (yanıt yok)"); } }));
  add("Sayfa örneklemi", !pick.length ? "none" : bad.length ? "down" : "ok", !pick.length ? "Site haritası okunamadı" : bad.length ? bad.length + " sayfa açılmadı: " + bad.slice(0, 5).join(", ") : "Rastgele " + pick.length + " sayfanın tamamı açılıyor");
  const out = { at: now(), items }; await C.setS(env, "seocheck", out).run(); return out;
}
export async function vitals(env) {
  const rows = await all(env, "SELECT path, device, lcp, inp, cls, ttfb FROM vitals WHERE ts > ? ORDER BY ts DESC LIMIT 20000", now() - 28 * 864e5), g = {}, p75 = (l) => { l = l.filter((x) => x != null).sort((a, b) => a - b); return l.length ? l[Math.min(l.length - 1, Math.ceil(l.length * .75) - 1)] : null; };
  for (const r of rows) for (const k of ["*", r.path]) (g[k] = g[k] || []).push(r);
  const f = (k) => ({ path: k, n: g[k].length, lcp: p75(g[k].map((r) => r.lcp)), inp: p75(g[k].map((r) => r.inp)), cls: p75(g[k].map((r) => r.cls)), ttfb: p75(g[k].map((r) => r.ttfb)) });
  return { total: g["*"] ? f("*") : null, pages: Object.keys(g).filter((k) => k !== "*").map(f).sort((a, b) => b.n - a.n).slice(0, 100) };
}

/* ---- sistem ---- */
export async function syncState(env) {
  try { const [w, c, k] = await Promise.all([get(`https://raw.githubusercontent.com/${env.GH_REPO}/main/.github/workflows/sync-content.yml`), get(env.SITE_ORIGIN + "/data/admin-config.json?p=" + Math.floor(now() / 60e3)), get(env.SITE_ORIGIN + "/consent.js?p=" + Math.floor(now() / 60e3))]); const t = w.ok ? await w.text() : "", e = c.ok ? (await c.json()).endpoint : ""; return { sync: !t ? "unknown" : /^\s*if:\s*false\s*$/m.test(t) ? "off" : /schedule:\s*\n/.test(t.replace(/#.*$/gm, "")) ? "auto" : "manual", linked: !!e, sayac: k.ok ? /SAYIM_ACIK = true;/.test(await k.text()) : null }; } catch { return { sync: "unknown", linked: null, sayac: null }; }
}
export async function system(env, sess) {
  const T = ["olcum_oturum", "olcum_gun", "olcum_saat", "olcum_sayfa", "olcum_tekil", "temel", "temel_goz", "passkeys", "hits", "visits", "pages", "revisions", "audit", "logins", "errors", "vitals", "backups", "images", "source_log"];
  const [counts, ses, log, err, s, ck, size, sy] = await Promise.all([Promise.all(T.map((t) => all(env, `SELECT COUNT(*) n FROM ${t}`).then((r) => [t, r[0].n]))), all(env, "SELECT id_h, email, created, exp, ua FROM sessions WHERE exp > ? ORDER BY created DESC LIMIT 50", now()), all(env, "SELECT * FROM logins ORDER BY ts DESC LIMIT 100"), all(env, "SELECT * FROM errors ORDER BY ts DESC LIMIT 100"), sys(env), all(env, "SELECT MAX(checked) t FROM sources"), env.DB.prepare("SELECT 1").all().then((r) => (r.meta && r.meta.size_after) || null).catch(() => null), syncState(env)]);
  return { counts: Object.fromEntries(counts), sessions: ses.map((x) => ({ id: x.id_h.slice(0, 16), email: x.email, created: x.created, exp: x.exp, ua: x.ua, me: x.id_h === sess })), logins: log, errors: err, settings: s, cron: ck[0].t, size, ...sy, mail: !!env.RESEND_API_KEY, dispatch: !!env.GH_TOKEN, store: env.IMAGES ? "R2" : "D1", repo: env.GH_REPO, sender: env.MAIL_FROM };
}
/* Zamanlanmış dosyaların elle yenilenmesi: GitHub görevi. Anahtar yoksa görevin sayfası açılır. */
export async function refresh(env, id) {
  const s = SOURCES.find((x) => x.id === id); if (!s || !s.wf) return { status: 400, error: "Bu kaynak ziyaretçinin tarayıcısında doğrudan okunur; elle yenileme gerekmez." }; const manual = `https://github.com/${env.GH_REPO}/actions/workflows/${s.wf}`;
  if (!env.GH_TOKEN) return { status: 409, error: "Panelde GitHub anahtarı tanımlı değil. Açılan sayfada “Run workflow” düğmesiyle " + s.name + " görevini başlatabilirsin.", manual };
  const r = await fetch(`https://api.github.com/repos/${env.GH_REPO}/actions/workflows/${s.wf}/dispatches`, { method: "POST", headers: { authorization: "Bearer " + env.GH_TOKEN, accept: "application/vnd.github+json", "user-agent": "kolayivar-admin", "content-type": "application/json" }, body: '{"ref":"main"}', signal: AbortSignal.timeout(10000) }).catch(() => null);
  return r && r.ok ? { ok: true } : { status: 502, error: "GitHub görevi başlatmadı (" + (r ? r.status : "bağlantı yok") + ").", manual };
}
/* Paneldeki "Canlı verileri yenile": sunucunun kendi topladığı veriyi (deprem, haber) sırasını beklemeden kaynağından yeniden alır.
   Tarayıcıdan okunan kaynaklar panelin açık olduğu cihazda yeniden denenir; ulaşılanlar burada "çalışıyor" diye işaretlenir. GitHub anahtarı varsa dosya görevleri de başlatılır. */
export async function yenile(env, b) {
  const id = String(b.id || ""), hepsi = !id, s = SOURCES.find((x) => x.id === id), sonuc = []; if (id && !s) return { status: 400, error: "Kaynak bulunamadı." };
  const dene = async (k, ad, f) => { try { sonuc.push({ id: k, ad, ok: true, msg: await f() }); } catch (e) { sonuc.push({ id: k, ad, ok: false, msg: /TimeoutError|aborted|timeout/i.test(String(e && (e.name + e.message))) ? "Kaynak zamanında yanıt vermedi" : /network|fetch failed|lookup|internal error|: Error$/i.test(String(e && e.message)) ? "Kaynağa bağlanılamadı" : clip(String(e && e.message || e), 140) }); } };
  const eq = () => dene("eq", "Türkiye depremleri", async () => { const d = await (await pubQuakes(env, true)).json(); return d.turkiye.length + " kayıt alındı"; });
  const nw = () => dene("news", "Haber başlıkları", async () => { const r = await topla(env); if (r && !r.turkiye && !r.dunya) throw new Error("Listede güncel başlık çıkmadı"); return r ? r.turkiye + " Türkiye, " + r.dunya + " dünya başlığı hazır" : "En yeni liste zaten alınmış"; });
  if (hepsi) await Promise.all([eq(), nw()]); else if (id === "eq") await eq(); else if (id === "news" || id === "newstr") await nw();
  if (Array.isArray(b.ok) && b.ok.length) await kaynakBildir(env, { ok: b.ok, no: [] }, TARAYICI);
  let gorev = 0; const dosya = !hepsi && s && !s.via && !s.fn && s.file && !/^news/.test(id);
  if (env.GH_TOKEN) for (const x of hepsi ? SOURCES.filter((y, i, l) => y.wf && l.findIndex((z) => z.wf === y.wf) === i) : s && s.wf ? [s] : []) { if ((await refresh(env, x.id)).ok) gorev++; }
  else if (dosya) return refresh(env, id);
  return { sonuc, gorev };
}
export const logErr = (env, kind, path, msg) => run(env, "INSERT INTO errors (ts, kind, path, msg) VALUES (?,?,?,?)", now(), kind, clip(path, 200), clip(msg, 300)).catch(() => {});
