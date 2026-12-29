/* Kolayı Var — yönetim paneli, ziyaretçi sayacı ve veri kaynağı izleyici (Cloudflare Worker).
 * Güvenlik: auth.js (tek kullanımlık e-posta kodu ya da Cloudflare Access), her yazma isteğinde köken + özel başlık (CSRF),
 * girdi doğrulama (cms.js), sıkı CSP, işlem geçmişi. Sayaç yalnızca sayım için ayrıca izin vermiş ziyaretçiden istek alır (olcum.js); kişi başına kayıt ve IP saklanmaz. */
import { now, clip, dayOf, SEC, j, all, run, audit, limited } from "./util.js";
import { who, mode, requestCode, verifyCode, logout } from "./auth.js";
import * as C from "./cms.js";
import * as M from "./manage.js";
import { checkAll, listSources, TARAYICI, sourceLog, pubQuakes, taskRuns, TRY_HOSTS } from "./monitor.js";
import { searchData, searchReady } from "./gsc.js";
import * as O from "./olcum.js";
import * as T from "./temel.js";
import * as Z from "./ziyaret.js";
import * as K from "./passkey.js";
import { topla, pubHaber } from "./haber.js";
import { bakim, durum } from "./bakim.js";
import PANEL_HTML from "./panel/panel.html";
import LOGIN_HTML from "./panel/login.html";
import PANEL_CSS from "./panel/panel.css.txt";
import PANEL_JS from "./panel/panel.js.txt";
import LOGIN_JS from "./panel/login.js.txt";
import CALC_JS from "./panel/calc.js.txt";
import YONET_JS from "./panel/yonet.js.txt";

const csp = (env) => `default-src 'none'; script-src 'self'; style-src 'self'; font-src ${env.SITE_ORIGIN}; img-src 'self' data: blob: ${env.SITE_ORIGIN}; connect-src 'self' ${TRY_HOSTS}; manifest-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`;
const page = (env, html, s = 200) => new Response(html, { status: s, headers: { ...SEC, "content-type": "text/html; charset=utf-8", "content-security-policy": csp(env), "cache-control": "no-store" } });
const asset = (t, type) => new Response(t, { headers: { ...SEC, "content-type": type + "; charset=utf-8", "cache-control": "no-cache" } });
/* iPhone ve Android ana ekranı için uygulama tanımı. Çevrimdışı çalışma ya da bildirim vaat edilmez: panel her zaman güncel veriyle, bağlantı varken çalışır. */
const MANIFEST = (env) => JSON.stringify({ id: "/admin", name: "Kolayı Var Yönetim", short_name: "KV Yönetim", lang: "tr", start_url: "/admin", scope: "/admin", display: "standalone", background_color: "#0F1217", theme_color: "#0F1217", icons: [192, 512].map((n) => ({ src: env.SITE_ORIGIN + "/app-icon-" + n + ".png", sizes: n + "x" + n, type: "image/png" })) });
const SIG = { "image/png": [0x89, 0x50, 0x4e, 0x47], "image/jpeg": [0xff, 0xd8, 0xff], "image/webp": [0x52, 0x49, 0x46, 0x46], "image/avif": null };
const EXT = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/avif": "avif" };
const MAX_D1 = 600 * 1024, MAX_R2 = 2 * 1024 * 1024;
const CORS = (env, req) => (req.headers.get("origin") === env.SITE_ORIGIN ? { "access-control-allow-origin": env.SITE_ORIGIN, "access-control-allow-methods": "GET,POST,OPTIONS", "access-control-allow-headers": "content-type", "access-control-max-age": "86400", vary: "origin" } : {});
/* Kötüye kullanım sınırı: adres yalnızca bellekte, kısa süre durur (her dakika başında silinir); hiçbir yere yazılmaz. */
let CW = 0; const CM = new Map(); const tooMany = (ip) => { const w = Math.floor(now() / 60e3); if (w !== CW) { CM.clear(); CW = w; } const n = (CM.get(ip) || 0) + 1; CM.set(ip, n); return n > 120; };
/* Yalnızca sitede gerçekten bulunan sayfalar ayrı sayılır; uydurma adresler tek satırda toplanır. */
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|monitor|curl|wget|python|axios|java\/|okhttp|facebookexternalhit|scan/i;
let YL = null, YT = 0, AL = new Set();   /* AL: araç sayfaları */
async function yolBul(env, p) { if (!YL || now() - YT > 3600e3) { const [d, x] = await Promise.all([siteJson(env, "seo-report.json"), siteJson(env, "site-index.json")]); if (x && x.tools) AL = new Set(x.tools.map((t) => t.path)); if (d && d.pages) { YL = new Set(d.pages.map((x) => x.p)); YT = now(); } } return YL && YL.has(p) ? p : "(diğer)"; }
async function siteJson(env, name) { try { const r = await fetch(env.SITE_ORIGIN + "/data/" + name + "?p=" + Math.floor(now() / 60e3), { signal: AbortSignal.timeout(8000) }); return r.ok ? await r.json() : null; } catch { return null; } }
async function overview(env) {
  const [ol, src, pg, au, cfg, pub, bk, sy, st, bd] = await Promise.all([O.ozet(env, 7), listSources(env), all(env, "SELECT status, COUNT(*) n FROM pages GROUP BY status"), all(env, "SELECT * FROM audit ORDER BY ts DESC LIMIT 6"), C.getConfig(env), siteJson(env, "cms.json"), all(env, "SELECT ts FROM backups ORDER BY id DESC LIMIT 1"), M.syncState(env), M.sys(env), durum(env)]);
  return { olcum: ol, counting: st.counting, sources: src, pages: Object.fromEntries(pg.map((x) => [x.status, x.n])), audit: au, rev: cfg.rev, siteRev: pub ? pub.rev : null, ...sy, backup: bk[0] ? bk[0].ts : null, bakim: bd.hata, dispatch: !!env.GH_TOKEN, repo: env.GH_REPO };
}

/* ---------------- yönetim API'si ---------------- */
async function api(req, env, url, me) {
  const p = url.pathname.slice("/admin/api/".length), m = req.method, seg = p.split("/");
  const body = async () => { const t = await req.text(); if (t.length > 1900000) throw { status: 413, msg: "İstek çok büyük." }; try { return JSON.parse(t || "{}"); } catch { throw { status: 400, msg: "Geçersiz JSON." }; } };
  const cats = async () => ((await siteJson(env, "site-index.json")) || { categories: [] }).categories.map((c) => c.path);
  const ok = async (action, detail, extra = {}) => { await audit(env, me.email, action, detail); return j({ ok: true, ...extra }); };
  if (!M.may(me.role, m, p)) return j({ error: "Bu işlem için yetkin yok. Sahip hesabından yetki iste." }, 403);
  if (m === "GET") {
    if (p === "me") return j({ email: me.email, role: me.role, mode: mode(env), max: env.IMAGES ? MAX_R2 : MAX_D1, repo: env.GH_REPO });
    if (p === "overview") return j(await overview(env));
    if (p === "olcum") { const [o, y, t] = await Promise.all([O.ozet(env, +url.searchParams.get("gun")), M.sys(env), M.syncState(env)]); return j({ ...o, counting: y.counting, sayac: t.sayac, linked: t.linked }); }
    if (p === "temel") { const [o, y] = await Promise.all([T.ozet(env, url.searchParams.get("bas"), url.searchParams.get("son")), M.sys(env)]); return j({ ...o, acik: y.temel }); }
    if (p === "ziyaret") { const [o, y] = await Promise.all([Z.ozet(env, url.searchParams.get("bas"), url.searchParams.get("son")), M.sys(env)]); return j({ ...o, acik: y.temel }); }
    if (p === "temel/aktif") return j({ aktif: await T.aktif(env), at: now() });
    if (p === "passkeys") return j(await K.liste(env, me.email));
    if (p === "olcum/aktif") return j({ aktif: await O.aktif(env), at: now() });
    if (p === "config") return j(await C.getConfig(env));
    if (p === "index") { const [i, t, c] = await Promise.all([siteJson(env, "site-index.json"), all(env, "SELECT * FROM tools"), all(env, "SELECT * FROM categories")]); return i ? j({ ...i, over: { tools: t, categories: c } }) : j({ error: "Sitenin araç dizinine ulaşılamadı." }, 502); }
    if (p === "pages") return j(await all(env, "SELECT id, lang, slug, kind, cat, icon, title, status, updated FROM pages ORDER BY updated DESC"));
    if (seg[0] === "pages" && /^\d+$/.test(seg[1])) { const [r] = await all(env, "SELECT * FROM pages WHERE id=?", +seg[1]); return r ? j(C.pageRow(r)) : j({ error: "Sayfa bulunamadı." }, 404); }
    if (p === "users") return j(await M.listUsers(env));
    if (p === "system") return j({ ...(await M.system(env, me.sid)), bakim: await durum(env) });
    if (p === "revisions") { const k = url.searchParams.get("kind") || "", rf = url.searchParams.get("ref") || ""; return j(await M.revs(env, k, rf)); }
    if (p === "search") return j(searchReady(env) ? await searchData(env) : { ready: false });
    if (p === "seo") { const [rep, ov, ck, vt] = await Promise.all([siteJson(env, "seo-report.json"), all(env, "SELECT * FROM seo"), C.getConfig(env), M.vitals(env)]); return j({ report: rep, over: ov, check: ck.seocheck || null, vitals: vt }); }
    if (p === "tasks") return j(await taskRuns(env));
    if (p === "sources") return j({ sources: await listSources(env), log: await sourceLog(env), mail: !!env.RESEND_API_KEY });
    if (p === "images") return j(await all(env, "SELECT * FROM images ORDER BY created DESC"));
    if (p === "audit") return j(await all(env, "SELECT * FROM audit ORDER BY ts DESC LIMIT 200"));
    if (p === "backups") return j(await all(env, "SELECT id, ts, who, note, size FROM backups ORDER BY id DESC"));
    if (seg[0] === "backups" && /^\d+$/.test(seg[1])) { const [r] = await all(env, "SELECT ts, data FROM backups WHERE id=?", +seg[1]); if (!r) return j({ error: "Yedek bulunamadı." }, 404); await audit(env, me.email, "yedek indirme", "#" + seg[1]); return new Response(r.data, { headers: { ...SEC, "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "content-disposition": `attachment; filename="kolayivar-yedek-${dayOf(r.ts)}-${seg[1]}.json"` } }); }
    return j({ error: "Bulunamadı." }, 404);
  }
  if (p === "logout" && m === "POST") { const b = await body(); const h = await logout(req, env, !!b.all, me.email); await audit(env, me.email, "çıkış", b.all ? "Tüm cihazlar" : ""); return j({ ok: true }, 200, h); }
  if (p === "passkeys/new" && m === "POST") { const r = await K.ekleSor(req, env, url, me); return j(r.body, r.status, r.headers); }
  if (p === "passkeys" && m === "POST") { const r = await K.ekle(req, env, url, me, await body()); return j(r.body, r.status); }
  if (p === "passkeys" && m === "DELETE") { const r = await K.kaldir(env, me, (await body()).id); return j(r.body, r.status); }
  if (p === "config" && m === "PUT") { const v = C.vConfig(await body()), ks = Object.keys(v); if (!ks.length) return j({ error: "Kaydedilecek alan yok." }, 400); const o = await C.getConfig(env), sub = (x) => Object.fromEntries(ks.map((k) => [k, x[k]])); await env.DB.batch([...ks.map((k) => C.setS(env, k, v[k])), C.bump(env)]); for (const k of ks) await M.rev(env, me.email, "config", k, { announce: "Duyuru", featured: "Öne çıkan araçlar", showcase: "Kampanya alanı", home: "Ana sayfa düzeni" }[k], { [k]: v[k] }, { [k]: sub(o)[k] }); return ok("ana sayfa ve duyuru", ks.join(", "), { config: await C.getConfig(env) }); }
  if (p === "pages" && m === "POST" || seg[0] === "pages" && /^\d+$/.test(seg[1]) && m === "PUT") {
    const id = m === "PUT" ? +seg[1] : 0, b = await body(), ix = await siteJson(env, "site-index.json"); if (!ix) return j({ error: "Sitenin kategori listesine ulaşılamadı; biraz sonra yeniden dene." }, 502);
    const v = C.vPage(b, ix.categories.filter((c) => c.lang === (b.lang === "en" ? "en" : "tr")).map((c) => c.path)); if (v.error) return j({ error: v.error }, 400);
    const path = (v.page.lang === "en" ? "/en/" : "/") + v.page.slug + "/"; let o = null;
    if (id) { [o] = await all(env, "SELECT * FROM pages WHERE id=?", id); if (!o) return j({ error: "Sayfa bulunamadı." }, 404); }
    if (!(o && o.slug === v.page.slug && o.lang === v.page.lang)) { const r = await fetch(env.SITE_ORIGIN + path, { method: "HEAD", signal: AbortSignal.timeout(8000) }).catch(() => null); if (r && r.ok) return j({ error: "Sitede bu adreste zaten bir sayfa var: " + path }, 409); }
    try { const r = await C.savePage(env, v.page, id); await C.bump(env).run(); await M.rev(env, me.email, "page", id || r.meta.last_row_id, v.page.title + (v.page.status === "published" ? " · yayında" : " · taslak"), v.page, o ? C.pageRow(o) : undefined); return ok(id ? "sayfa düzenleme" : "sayfa ekleme", path + " · " + (v.page.status === "published" ? "yayında" : "taslak"), { id: id || r.meta.last_row_id }); }
    catch (e) { if (/UNIQUE/.test(String(e))) return j({ error: "Bu adresi kullanan başka bir sayfa var." }, 409); throw e; }
  }
  if (seg[0] === "pages" && /^\d+$/.test(seg[1]) && m === "DELETE") { const [r] = await all(env, "DELETE FROM pages WHERE id=? RETURNING *", +seg[1]); if (!r) return j({ error: "Sayfa bulunamadı." }, 404); await M.rev(env, me.email, "page", seg[1], r.title + " · silindi", C.pageRow(r)); await C.bump(env).run(); return ok("sayfa silme", r.lang + "/" + r.slug); }
  if (p === "tools" && m === "PUT") { const t = C.vTool(await body()); if (!t.path) return j({ error: "Geçersiz araç adresi." }, 400); const [o] = await all(env, "SELECT * FROM tools WHERE path=?", t.path); await env.DB.batch([C.putTool(env, t), C.bump(env)]); await M.rev(env, me.email, "tool", t.path, t.path, t, o || { path: t.path }); return ok(t.hidden ? "aracı yayından kaldırma" : "araç düzenleme", t.path); }
  if (p === "categories" && m === "PUT") { const c = C.vCat(await body()); if (!c.path || !(await cats()).includes(c.path)) return j({ error: "Geçersiz kategori." }, 400); const [o] = await all(env, "SELECT * FROM categories WHERE path=?", c.path); await env.DB.batch([C.putCat(env, c), C.bump(env)]); await M.rev(env, me.email, "category", c.path, c.path, c, o || { path: c.path }); return ok("kategori düzenleme", c.path); }
  if (p === "seo" && m === "PUT") { const s = C.vSeo(await body()), rp = await siteJson(env, "seo-report.json"); if (!s.path || !rp || !rp.pages.some((x) => x.p === s.path)) return j({ error: "Sayfa bulunamadı." }, 400); const [o] = await all(env, "SELECT * FROM seo WHERE path=?", s.path); await env.DB.batch([C.putSeo(env, s), C.bump(env)]); await M.rev(env, me.email, "seo", s.path, s.path, s, o || { path: s.path }); return ok("arama başlığı", s.path); }
  if (p === "seo/check" && m === "POST") { if (await limited(env, "seo", 6, 600)) return j({ error: "Az önce denetlendi; birkaç dakika bekle." }, 429); const r = await M.seoCheck(env); return ok("arama denetimi", "Elle", { check: r }); }
  if (p === "revisions/restore" && m === "POST") { const b = await body(), r = await M.revert(env, me.email, +b.id); return r.error ? j({ error: r.error }, r.status) : ok("sürüme dönüş", r.kind + " " + r.ref); }
  if (p === "sources/refresh" && m === "POST") { const b = await body(), r = await M.refresh(env, b.id); return r.error ? j({ error: r.error, manual: r.manual }, r.status) : ok("kaynak yenileme", b.id); }
  if (p === "system" && m === "PUT") { const v = M.vSys(await body()); await C.setS(env, "sys", v).run(); return ok("sistem ayarı", JSON.stringify(v)); }
  if (p === "users" && m === "PUT") { const v = M.vUser(env, await body()); if (v.error) return j({ error: v.error }, 400); const u = v.user; await run(env, "INSERT INTO users (email,role,active,added,by_who) VALUES (?,?,?,?,?) ON CONFLICT(email) DO UPDATE SET role=excluded.role, active=excluded.active", u.email, u.role, u.active, now(), me.email); if (!u.active) await run(env, "DELETE FROM sessions WHERE email=?", u.email); return ok("yetki", u.email + " · " + u.role + (u.active ? "" : " · kapalı")); }
  if (p === "users" && m === "DELETE") { const b = await body(), e = clip(b.email, 200).toLowerCase(), r = await all(env, "DELETE FROM users WHERE email=? RETURNING email", e); if (!r.length) return j({ error: "Hesap bulunamadı." }, 404); await env.DB.batch(["sessions", "passkeys"].map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE email=?`).bind(e))); return ok("hesap silme", e); }
  if (p === "sessions" && m === "DELETE") { const b = await body(), id = /^[a-f0-9]{16}$/.test(b.id || "") ? b.id : ""; if (!id) return j({ error: "Oturum bulunamadı." }, 404); const r = await all(env, "DELETE FROM sessions WHERE substr(id_h,1,16)=? RETURNING email", id); return r.length ? ok("oturum kapatma", r[0].email) : j({ error: "Oturum bulunamadı." }, 404); }
  if (p === "sources/yenile" && m === "POST") { if (await limited(env, "yen", 12, 600)) return j({ error: "Kısa sürede çok kez yenilendi; birkaç dakika bekle." }, 429); const r = await M.yenile(env, await body()); return r.error ? j({ error: r.error, manual: r.manual }, r.status) : ok("canlı veri yenileme", r.sonuc.map((x) => x.ad + (x.ok ? ": tamam" : ": " + x.msg)).join(", ") || "Bu cihazdan denendi", r); }
  if (p === "sources/check" && m === "POST") { if (await limited(env, "chk", 15, 600)) return j({ error: "Kaynaklar az önce denetlendi; birkaç dakika bekle." }, 429); await checkAll(env); return ok("kaynak denetimi", "Elle", { sources: await listSources(env), log: await sourceLog(env) }); }
  if (p === "publish" && m === "POST") {
    if ((await M.syncState(env)).sync === "off") return j({ error: "Siteye yayın görevi (sync-content) GitHub'da kapalı tutuluyor. Değişikliklerin panelde kayıtlı; görev açılınca siteye işlenir." }, 409);
    if (!env.GH_TOKEN) return j({ error: "Panelde GitHub anahtarı tanımlı değil. Yayın görevini GitHub'daki sayfasından elle başlatabilirsin.", manual: `https://github.com/${env.GH_REPO}/actions/workflows/sync-content.yml` }, 409);
    const r = await fetch(`https://api.github.com/repos/${env.GH_REPO}/actions/workflows/sync-content.yml/dispatches`, { method: "POST", headers: { authorization: "Bearer " + env.GH_TOKEN, accept: "application/vnd.github+json", "user-agent": "kolayivar-admin", "content-type": "application/json" }, body: '{"ref":"main"}', signal: AbortSignal.timeout(10000) }).catch(() => null);
    if (!r || !r.ok) return j({ error: "GitHub yayını başlatmadı (" + (r ? r.status : "bağlantı yok") + "). Anahtarın süresi dolmuş olabilir." }, 502); return ok("yayın başlatma", "sync-content.yml");
  }
  if (p === "backups" && m === "POST") { await C.takeBackup(env, me.email, "Elle"); return ok("yedek alma", "Elle"); }
  if (p === "restore" && m === "POST") {
    const b = await body(); let d = b.data; if (b.id) { const [r] = await all(env, "SELECT data FROM backups WHERE id=?", +b.id); if (!r) return j({ error: "Yedek bulunamadı." }, 404); d = JSON.parse(r.data); }
    await C.takeBackup(env, me.email, "Geri yükleme öncesi"); const r = await C.restore(env, d); if (r.error) return j(r, 400); return ok("yedekten geri yükleme", (b.id ? "#" + b.id : "Dosyadan") + " · " + r.pages + " sayfa", { pages: r.pages });
  }
  if (p === "images" && m === "POST") {
    if (+(req.headers.get("content-length") || 0) > MAX_R2 + 20000) return j({ error: "Dosya çok büyük." }, 413);
    let form; try { form = await req.formData(); } catch { return j({ error: "Form okunamadı." }, 400); } const f = form.get("file"), max = env.IMAGES ? MAX_R2 : MAX_D1;
    if (!f || typeof f === "string") return j({ error: "Dosya yok." }, 400); if (!(f.type in SIG)) return j({ error: "Yalnızca PNG, JPEG, WebP veya AVIF yüklenebilir." }, 415); if (f.size > max) return j({ error: "Dosya en fazla " + Math.round(max / 1024) + " KB olabilir." }, 413);
    const buf = new Uint8Array(await f.arrayBuffer()), sig = SIG[f.type], str = (a, b) => String.fromCharCode(...buf.slice(a, b));
    if (sig && !sig.every((b, i) => buf[i] === b) || f.type === "image/webp" && str(8, 12) !== "WEBP" || f.type === "image/avif" && str(4, 12) !== "ftypavif") return j({ error: "Dosya içeriği bildirilen türle uyuşmuyor." }, 415);
    const base = clip(String(f.name || "gorsel").toLowerCase().replace(/\.[^.]*$/, "").replace(/ı/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""), 40) || "gorsel", key = base + "-" + now().toString(36) + "." + EXT[f.type];
    if (env.IMAGES) await env.IMAGES.put(key, buf, { httpMetadata: { contentType: f.type } }); else { let s = ""; for (let i = 0; i < buf.length; i += 32768) s += String.fromCharCode.apply(null, buf.subarray(i, i + 32768)); await run(env, "INSERT INTO blobs (key,type,b64) VALUES (?,?,?)", key, f.type, btoa(s)); }
    await run(env, "INSERT INTO images (key,name,type,size,slot,created) VALUES (?,?,?,?,?,?)", key, clip(f.name, 120), f.type, f.size, "", now()); return ok("görsel yükleme", key + " (" + Math.round(f.size / 1024) + " KB)", { key });
  }
  if (seg[0] === "images" && m === "DELETE") {
    const key = seg[1] || ""; if (!/^[a-z0-9-]+\.(png|jpg|webp|avif)$/.test(key)) return j({ error: "Geçersiz görsel." }, 400);
    const c = await C.getConfig(env), used = Object.values(c.showcase).some((s) => s.image === key) || (await all(env, "SELECT 1 x FROM pages WHERE instr(body, ?) > 0 LIMIT 1", "media:" + key)).length; if (used) return j({ error: "Görsel vitrinde ya da bir sayfada kullanılıyor; önce oradan kaldır." }, 409);
    if (env.IMAGES) await env.IMAGES.delete(key); await env.DB.batch([env.DB.prepare("DELETE FROM blobs WHERE key=?").bind(key), env.DB.prepare("DELETE FROM images WHERE key=?").bind(key)]); return ok("görsel silme", key);
  }
  return j({ error: "Bulunamadı." }, 404);
}

/* ---------------- yönlendirici ---------------- */
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), path = url.pathname, m = req.method;
    try {
      if (path === "/c") {
        const h = CORS(env, req); if (m === "OPTIONS") return new Response(null, { status: 204, headers: h }); if (m !== "POST") return new Response(null, { status: 405 }); if (req.headers.get("origin") !== env.SITE_ORIGIN) return new Response(null, { status: 403 });
        if (tooMany(req.headers.get("cf-connecting-ip") || "")) return new Response(null, { status: 429, headers: h });
        const t = await req.text(); if (t.length > 2000) return new Response(null, { status: 413, headers: h }); let b; try { b = JSON.parse(t); } catch { return new Response(null, { status: 400, headers: h }); }
        if (req.headers.get("sec-gpc") === "1") return new Response(null, { status: 204, headers: h });
        if (b.iz !== 1) return new Response(null, { status: 403, headers: h });   // sayım izni bildirilmemiş istek (eski sürüm sayfalar dahil) kaydedilmez
        const p = C.cleanPath(b.p); if (!p || !/^[a-f0-9]{24}$/.test(b.sid || "") || !["hit", "ping", "bye"].includes(b.t)) return new Response(null, { status: 400, headers: h });
        if (BOT.test(req.headers.get("user-agent") || "")) return new Response(null, { status: 202, headers: h });
        if (!(await M.sys(env)).counting) return new Response(null, { status: 202, headers: h });
        const r = await O.kaydet(env, b, b.t === "hit" ? await yolBul(env, p) : ""); return new Response(null, { status: r === "ok" ? 204 : 202, headers: h });   // 204: yazıldı, 202: yazılmadı
      }
      if (path === "/t") {   // temel istatistik: çerezsiz toplam sayılar (temel.js)
        const h = CORS(env, req), ip = req.headers.get("cf-connecting-ip") || ""; if (m === "OPTIONS") return new Response(null, { status: 204, headers: h }); if (m !== "POST") return new Response(null, { status: 405 }); if (req.headers.get("origin") !== env.SITE_ORIGIN) return new Response(null, { status: 403 });
        if (tooMany(ip)) return new Response(null, { status: 429, headers: h }); const t = await req.text(); if (t.length > 1000) return new Response(null, { status: 413, headers: h }); let b; try { b = JSON.parse(t); } catch { return new Response(null, { status: 400, headers: h }); }
        const p = C.cleanPath(b.p); if (!p || !["ac", "bak", "cik", "kay", "say"].includes(b.t)) return new Response(null, { status: 400, headers: h });
        if ((b.t !== "say" && (req.headers.get("sec-gpc") === "1" || req.headers.get("dnt") === "1")) || !(await M.sys(env)).temel) return new Response(null, { status: 202, headers: h });
        if (b.t === "kay") return new Response(null, { status: (await Z.kaynakBildir(env, b.k, TARAYICI)) === "ok" ? 204 : 202, headers: h });
        const yol = await yolBul(env, p); if (b.t === "say") return new Response(null, { status: (await Z.isimsiz(env, b, yol, AL.has(yol), clip(req.headers.get("user-agent"), 400), String(req.cf && req.cf.asOrganization || ""))) === "ok" ? 204 : 202, headers: h });
        const r = await Z.kaydet(env, b, yol, AL.has(yol), { ip, ua: clip(req.headers.get("user-agent"), 400), ulke: req.cf && req.cf.country, org: String(req.cf && req.cf.asOrganization || "") }); return new Response(null, { status: r === "ok" ? 204 : 202, headers: h });
      }
      if (path === "/pub/eq" && m === "GET") { const h = CORS(env, req); try { const r = new Response((await pubQuakes(env)).body, { headers: { ...h, "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=60", vary: "origin" } }); return r; } catch { return j({ error: "Kaynak yanıt vermiyor." }, 502, { ...h, "cache-control": "no-store", vary: "origin" }); } }
      if (path === "/pub/news" && m === "GET") { const h = CORS(env, req); try { return new Response(await pubHaber(env), { headers: { ...h, "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=120", vary: "origin" } }); } catch { return j({ error: "Güncel haber yok." }, 503, { ...h, "cache-control": "no-store", vary: "origin" }); } }
      if (path === "/api/public/config" && m === "GET") { const c = await C.getConfig(env), hid = await all(env, "SELECT path FROM tools WHERE hidden=1"); return j({ announce: C.annOn(c.announce, dayOf(now())) ? c.announce : null, featured: c.featured, hidden: hid.map((x) => x.path) }, 200, { ...CORS(env, req), "cache-control": "public, max-age=300", vary: "origin" }); }
      if (path === "/api/public/site.json" && m === "GET") return j(await C.bundle(env), 200, { "cache-control": "no-cache" });
      if (path.startsWith("/img/") && m === "GET") {
        const key = path.slice(5), nf = () => new Response("Bulunamadı", { status: 404, headers: SEC }); if (!/^[a-z0-9-]+\.(png|jpg|webp|avif)$/.test(key)) return nf(); const h = (t) => ({ ...SEC, "content-type": t, "cache-control": "public, max-age=31536000, immutable" });
        if (env.IMAGES) { const o = await env.IMAGES.get(key); if (o) return new Response(o.body, { headers: h(o.httpMetadata?.contentType || "application/octet-stream") }); }
        const [r] = await all(env, "SELECT type, b64 FROM blobs WHERE key=?", key); return r ? new Response(Uint8Array.from(atob(r.b64), (c) => c.charCodeAt(0)), { headers: h(r.type) }) : nf();
      }
      if (path === "/admin" || path.startsWith("/admin/")) {
        if (path === "/admin/app.webmanifest") return asset(MANIFEST(env), "application/manifest+json"); if (path === "/admin/panel.css") return asset(PANEL_CSS, "text/css"); if (path === "/admin/login.js") return asset(LOGIN_JS, "text/javascript");
        /* yazma isteklerinde CSRF koruması: aynı köken + özel başlık (CORS izni hiç verilmez) */
        if (m !== "GET" && m !== "HEAD" && (req.headers.get("origin") !== url.origin || req.headers.get("x-kv-admin") !== "1")) return j({ error: "İstek reddedildi (köken)." }, 403);
        if (path.startsWith("/admin/auth/") && m === "POST") {
          if (mode(env) !== "otp") return j({ error: "E-posta koduyla giriş bu kurulumda kapalı." }, 404); const t = await req.text(); if (t.length > 8000) return j({ error: "İstek çok büyük." }, 413); let b; try { b = JSON.parse(t); } catch { return j({ error: "Geçersiz istek." }, 400); }
          const r = path === "/admin/auth/request" ? await requestCode(req, env, b) : path === "/admin/auth/verify" ? await verifyCode(req, env, b) : path === "/admin/auth/pk" ? await K.girisSor(req, env, url) : path === "/admin/auth/pk-verify" ? await K.girisDogrula(req, env, url, b) : { status: 404, body: { error: "Bulunamadı." } }; return j(r.body, r.status, r.headers);
        }
        const me = await who(req, env);
        if (!me.ok) {
          if (path.startsWith("/admin/api/")) return j({ error: me.why }, me.setup ? 503 : 401);
          if (path === "/admin/" || path === "/admin" || path === "/admin/login") return mode(env) === "otp" ? page(env, LOGIN_HTML, 200) : page(env, LOGIN_HTML.replace("<!--DURUM-->", `<p class="msg bad">${me.why.replace(/[<>&]/g, "")}</p>`).replace(/<!--FORM-->[\s\S]*<!--\/FORM-->/, ""), me.setup ? 503 : 403);
          return new Response("Giriş gerekli", { status: 401, headers: SEC });
        }
        if (m === "GET" && (path === "/admin/api/me" || path === "/admin/api/ziyaret")) ctx.waitUntil(Z.benim(env, req.headers.get("cf-connecting-ip") || "", clip(req.headers.get("user-agent"), 400)).catch(() => {}));
        if (path.startsWith("/admin/api/")) return await api(req, env, url, me);
        if (path === "/admin/login") return new Response(null, { status: 302, headers: { ...SEC, location: "/admin" } });
        if (path === "/admin" || path === "/admin/") return page(env, PANEL_HTML);
        if (path === "/admin/panel.js") return asset(PANEL_JS, "text/javascript"); if (path === "/admin/calc.js") return asset(CALC_JS, "text/javascript"); if (path === "/admin/yonet.js") return asset(YONET_JS, "text/javascript");
        return new Response("Bulunamadı", { status: 404, headers: SEC });
      }
      if (path === "/health") return j({ ok: true, service: "kolayivar-admin", login: mode(env) });
      if (path === "/") return new Response(null, { status: 302, headers: { ...SEC, location: "/admin" } });
      return new Response("Bulunamadı", { status: 404, headers: SEC });
    } catch (e) {
      if (e && e.status && e.msg) return j({ error: e.msg }, e.status); console.error("hata", path, e && e.stack); ctx.waitUntil(M.logErr(env, "panel", path, String(e && e.message || e)));
      return path === "/c" ? new Response(null, { status: 503, headers: CORS(env, req) }) : j({ error: "Sunucu hatası. İşlem uygulanmadı; biraz sonra yeniden dene." }, 500);
    }
  },
  async scheduled(evt, env) {
    /* Haber okuma ayrı saattedir: kaynak denetiminin işlem süresini kullanmaz. */
    if (String(evt.cron || "").startsWith("4,7,")) { await topla(env).catch((e) => M.logErr(env, "zamanlanmış görev", "gündem", String(e && e.message || e))); return; }
    await checkAll(env).catch(async (e) => { await M.logErr(env, "zamanlanmış görev", "kaynak denetimi", String(e && e.message || e)); }); await bakim(env, evt.scheduledTime || now()).catch((e) => M.logErr(env, "zamanlanmış görev", "bakım", String(e && e.message || e)));
  }
};
