/* Kolayı Var — yönetim paneli, ziyaretçi sayacı ve veri kaynağı izleyici (Cloudflare Worker).
 * Güvenlik: auth.js (tek kullanımlık e-posta kodu ya da Cloudflare Access), her yazma isteğinde köken + özel başlık (CSRF),
 * girdi doğrulama (cms.js), sıkı CSP, işlem geçmişi. Sayaç izni reddeden için hiç çağrılmaz, seçim yapmayanı anonim sayar; IP saklanmaz. */
import { now, clip, dayOf, hourOf, SEC, j, all, run, audit, limitedFast, limited } from "./util.js";
import { who, mode, requestCode, verifyCode, logout } from "./auth.js";
import * as C from "./cms.js";
import * as M from "./manage.js";
import { checkAll, listSources, sourceLog, pubQuakes, taskRuns, TRY_HOSTS } from "./monitor.js";
import { searchData, searchReady } from "./gsc.js";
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
const MANIFEST = (env) => JSON.stringify({ id: "/admin", name: "Kolayı Var Yönetim", short_name: "KV Yönetim", lang: "tr", start_url: "/admin", scope: "/admin", display: "standalone", background_color: "#F7F8FA", theme_color: "#F7F8FA", icons: [192, 512].map((n) => ({ src: env.SITE_ORIGIN + "/app-icon-" + n + ".png", sizes: n + "x" + n, type: "image/png" })) });
const SIG = { "image/png": [0x89, 0x50, 0x4e, 0x47], "image/jpeg": [0xff, 0xd8, 0xff], "image/webp": [0x52, 0x49, 0x46, 0x46], "image/avif": null };
const EXT = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/avif": "avif" };
const MAX_D1 = 600 * 1024, MAX_R2 = 2 * 1024 * 1024;
const CORS = (env, req) => (req.headers.get("origin") === env.SITE_ORIGIN ? { "access-control-allow-origin": env.SITE_ORIGIN, "access-control-allow-methods": "GET,POST,OPTIONS", "access-control-allow-headers": "content-type", "access-control-max-age": "86400", vary: "origin" } : {});
/* Kötüye kullanım sınırı: adres yalnızca bellekte, kısa süre durur (her dakika başında silinir); hiçbir yere yazılmaz. */
let CW = 0; const CM = new Map(); const tooMany = (ip) => { const w = Math.floor(now() / 60e3); if (w !== CW) { CM.clear(); CW = w; } const n = (CM.get(ip) || 0) + 1; CM.set(ip, n); return n > 120; };
function device(ua) { ua = ua || ""; if (/iPad|Tablet|Nexus 7|Nexus 10|SM-T|Kindle/i.test(ua)) return "Tablet"; if (/Mobi|Android|iPhone|iPod/i.test(ua)) return "Mobil"; return "Masaüstü"; }
function browser(ua) { ua = ua || ""; if (/Edg\//.test(ua)) return "Edge"; if (/OPR\/|Opera/.test(ua)) return "Opera"; if (/SamsungBrowser/.test(ua)) return "Samsung Internet"; if (/YaBrowser/.test(ua)) return "Yandex"; if (/Firefox\//.test(ua)) return "Firefox"; if (/Chrome\//.test(ua)) return "Chrome"; if (/Safari\//.test(ua)) return "Safari"; return "Diğer"; }
function source(ref, site) {
  if (!ref) return "Doğrudan";
  let h; try { h = new URL(ref).hostname.replace(/^www\./, ""); } catch { return "Doğrudan"; }
  if (h === new URL(site).hostname) return "Site içi";
  if (/(^|\.)google\./.test(h)) return "Google (organik)"; if (/bing\.com$/.test(h)) return "Bing"; if (/yandex\./.test(h)) return "Yandex"; if (/duckduckgo\.com$/.test(h)) return "DuckDuckGo";
  if (/chatgpt\.com|openai\.com|perplexity\.ai|claude\.ai|gemini\.google/.test(h)) return "Yapay zekâ asistanları";
  if (/facebook\.|instagram\.|t\.co$|twitter\.|x\.com$|whatsapp\.|tiktok\.|linkedin\.|reddit\./.test(h)) return "Sosyal medya";
  return h;
}
const CATS = [["Finans", /kdv|kredi|faiz|maas|maaş|doviz|altin|zam|tazminat|butce|odeme|abonelik|fiyat|akaryakit|market|teklif|kar-maliyet|finance|vat|loan|salary|budget|payment|subscription|price|exchange|gold/],
  ["Eğitim", /net-hes|puan|yks|kpss|lgs|ales|obp|ortalama|ders|sinav|soru|deneme|kelime-kart|burs|tatil|education|gpa|grade|study|flashcard|exam/],
  ["Dosya ve PDF", /pdf|jpg|word|gorsel|fotograf|ocr|tarayici|arka-plan|ses-kesme|image|photo|scanner|audio/],
  ["Canlı veriler", /deprem|hava|gundem|uzay|namaz|toplu-tasima|trafik|earthquake|weather|news|space/],
  ["Günlük yaşam", /gunluk|benim|aile|stok|ilac|sayac|arac|kargo|ev-isleri|giysem|yemek|tarif|kolay|e-devlet|kesinti|is-ilan|kariyer|mesai|daily|family|pantry|medication|meter|car|chore|wear|career|shift|my-day/]];
const catOf = (p) => (CATS.find((c) => c[1].test(p)) || ["Diğer"])[0];

/* ---------------- istatistik ---------------- */
const isDay = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "");
const addDay = (d, n) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
async function sum(env, a, b) { const [r] = await all(env, "SELECT COUNT(*) pv, COALESCE(SUM(sess),0) sessions, COALESCE(SUM(is_new),0) fresh, COALESCE(SUM(anon),0) anon FROM hits WHERE day BETWEEN ? AND ?", a, b); return r; }
async function stats(env, from, to) {
  const top = (col, lim) => all(env, `SELECT ${col} k, COUNT(*) n FROM hits WHERE day BETWEEN ? AND ? GROUP BY ${col} ORDER BY n DESC LIMIT ${lim}`, from, to);
  const span = Math.round((Date.parse(to) - Date.parse(from)) / 864e5) + 1;
  const [tot, prev, days, paths, sources, countries, cities, devices, browsers, hours] = await Promise.all([sum(env, from, to), sum(env, addDay(from, -span), addDay(from, -1)),
    all(env, "SELECT day, COUNT(*) pv, SUM(sess) s FROM hits WHERE day BETWEEN ? AND ? GROUP BY day ORDER BY day", from, to), top("path", 400), top("src", 15), top("country", 15), top("city", 15), top("device", 5), top("browser", 8),
    all(env, "SELECT hour k, COUNT(*) n FROM hits WHERE day BETWEEN ? AND ? GROUP BY hour", from, to)]);
  const m = {}; paths.forEach((r) => { const c = catOf(r.k); m[c] = (m[c] || 0) + r.n; });
  const map = Object.fromEntries(days.map((d) => [d.day, d])), full = []; for (let d = from, i = 0; d <= to && i < 400; d = addDay(d, 1), i++) full.push(map[d] || { day: d, pv: 0, s: 0 });
  return { from, to, ...tot, prev, days: full, paths, sources, countries, cities, devices, browsers, hours, categories: Object.entries(m).map(([k, n]) => ({ k, n })).sort((a, b) => b.n - a.n) };
}
/* Günlük / haftalık (pazartesi başlar) / aylık rapor */
async function report(env, period) {
  const today = dayOf(now()), back = { day: 29, week: 7 * 12, month: 366 }[period]; if (back === undefined) return null;
  const rows = await all(env, "SELECT day, COUNT(*) pv, SUM(sess) s, SUM(is_new) f FROM hits WHERE day >= ? GROUP BY day ORDER BY day", addDay(today, -back)), g = new Map();
  const key = (d) => (period === "day" ? d : period === "month" ? d.slice(0, 7) : addDay(d, -((new Date(d + "T00:00:00Z").getUTCDay() + 6) % 7)));
  for (const r of rows) { const k = key(r.day), x = g.get(k) || { k, pv: 0, s: 0, f: 0 }; x.pv += r.pv; x.s += r.s || 0; x.f += r.f || 0; g.set(k, x); }
  return { period, current: key(today), rows: [...g.values()].reverse() };
}
const live = async (env) => { const s = now() - 120e3, [byPath, recent, visits] = await Promise.all([all(env, "SELECT path k, COUNT(*) n FROM live WHERE ts > ? GROUP BY path ORDER BY n DESC LIMIT 100", s), all(env, "SELECT ts, path, src, country, city, device FROM hits ORDER BY ts DESC LIMIT 40"), all(env, "SELECT anon, path, pages, start, last, ended, src, country, city, device FROM visits WHERE last > ? ORDER BY CASE WHEN ended IS NULL AND last > ? THEN 0 ELSE 1 END, last DESC LIMIT 100", now() - 864e5, s)]); return { active: byPath.reduce((a, r) => a + r.n, 0), byPath, recent, visits: visits.map((v) => ({ ...v, active: !v.ended && v.last > s })), at: now() }; };
async function siteJson(env, name) { try { const r = await fetch(env.SITE_ORIGIN + "/data/" + name + "?p=" + Math.floor(now() / 60e3), { signal: AbortSignal.timeout(8000) }); return r.ok ? await r.json() : null; } catch { return null; } }
async function overview(env) {
  const t = dayOf(now()), [d0, d1, w0, w1, lv, src, first, pg, au, cfg, pub, bk, sy, mo] = await Promise.all([sum(env, t, t), sum(env, addDay(t, -1), addDay(t, -1)), sum(env, addDay(t, -6), t), sum(env, addDay(t, -13), addDay(t, -7)), live(env), listSources(env),
    all(env, "SELECT MIN(ts) t FROM hits"), all(env, "SELECT status, COUNT(*) n FROM pages GROUP BY status"), all(env, "SELECT * FROM audit ORDER BY ts DESC LIMIT 6"), C.getConfig(env), siteJson(env, "cms.json"), all(env, "SELECT ts FROM backups ORDER BY id DESC LIMIT 1"), M.syncState(env), stats(env, addDay(t, -27), t)]);
  return { month: { pv: mo.pv, sessions: mo.sessions, prev: mo.prev, days: mo.days, paths: mo.paths.slice(0, 10), sources: mo.sources.slice(0, 6), devices: mo.devices }, today: d0, yesterday: d1, week: w0, prevWeek: w1, active: lv.active, sources: src, since: first[0].t, pages: Object.fromEntries(pg.map((x) => [x.status, x.n])), audit: au, rev: cfg.rev, siteRev: pub ? pub.rev : null, ...sy, backup: bk[0] ? bk[0].ts : null, dispatch: !!env.GH_TOKEN, repo: env.GH_REPO };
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
    if (p === "live") return j(await live(env));
    if (p === "stats") { const to = isDay(url.searchParams.get("to")) ? url.searchParams.get("to") : dayOf(now()); let from = isDay(url.searchParams.get("from")) ? url.searchParams.get("from") : addDay(to, -27); if (from > to) from = to; if (addDay(from, 366) < to) from = addDay(to, -366); return j(await stats(env, from, to)); }
    if (p === "report") { const r = await report(env, url.searchParams.get("period")); return r ? j(r) : j({ error: "Geçersiz dönem." }, 400); }
    if (p === "config") return j(await C.getConfig(env));
    if (p === "index") { const [i, t, c] = await Promise.all([siteJson(env, "site-index.json"), all(env, "SELECT * FROM tools"), all(env, "SELECT * FROM categories")]); return i ? j({ ...i, over: { tools: t, categories: c } }) : j({ error: "Sitenin araç dizinine ulaşılamadı." }, 502); }
    if (p === "pages") return j(await all(env, "SELECT id, lang, slug, kind, cat, icon, title, status, updated FROM pages ORDER BY updated DESC"));
    if (seg[0] === "pages" && /^\d+$/.test(seg[1])) { const [r] = await all(env, "SELECT * FROM pages WHERE id=?", +seg[1]); return r ? j(C.pageRow(r)) : j({ error: "Sayfa bulunamadı." }, 404); }
    if (p === "users") return j(await M.listUsers(env));
    if (p === "system") return j(await M.system(env, me.sid));
    if (p === "revisions") { const k = url.searchParams.get("kind") || "", rf = url.searchParams.get("ref") || ""; return j(await M.revs(env, k, rf)); }
    if (p === "search") return j(searchReady(env) ? await searchData(env) : { ready: false });
    if (p === "seo") { const [rep, ov, ck, vt, tp] = await Promise.all([siteJson(env, "seo-report.json"), all(env, "SELECT * FROM seo"), C.getConfig(env), M.vitals(env), all(env, "SELECT path k, COUNT(*) n FROM hits WHERE ts > ? AND src='Google (organik)' GROUP BY path ORDER BY n DESC LIMIT 30", now() - 28 * 864e5)]); return j({ report: rep, over: ov, check: ck.seocheck || null, vitals: vt, organic: tp }); }
    if (p === "tasks") return j(await taskRuns(env));
    if (p === "measure") { const [[h], sy] = await Promise.all([all(env, "SELECT COUNT(*) n, MIN(ts) a, MAX(ts) b FROM hits"), M.syncState(env)]); return j({ linked: sy.linked, n: h.n, first: h.a, last: h.b }); }
    if (p === "sources") return j({ sources: await listSources(env), log: await sourceLog(env), mail: !!env.RESEND_API_KEY });
    if (p === "images") return j(await all(env, "SELECT * FROM images ORDER BY created DESC"));
    if (p === "audit") return j(await all(env, "SELECT * FROM audit ORDER BY ts DESC LIMIT 200"));
    if (p === "backups") return j(await all(env, "SELECT id, ts, who, note, size FROM backups ORDER BY id DESC"));
    if (seg[0] === "backups" && /^\d+$/.test(seg[1])) { const [r] = await all(env, "SELECT ts, data FROM backups WHERE id=?", +seg[1]); if (!r) return j({ error: "Yedek bulunamadı." }, 404); await audit(env, me.email, "yedek indirme", "#" + seg[1]); return new Response(r.data, { headers: { ...SEC, "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "content-disposition": `attachment; filename="kolayivar-yedek-${dayOf(r.ts)}-${seg[1]}.json"` } }); }
    return j({ error: "Bulunamadı." }, 404);
  }
  if (p === "logout" && m === "POST") { const b = await body(); const h = await logout(req, env, !!b.all, me.email); await audit(env, me.email, "çıkış", b.all ? "Tüm cihazlar" : ""); return j({ ok: true }, 200, h); }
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
  if (p === "users" && m === "DELETE") { const b = await body(), e = clip(b.email, 200).toLowerCase(), r = await all(env, "DELETE FROM users WHERE email=? RETURNING email", e); if (!r.length) return j({ error: "Hesap bulunamadı." }, 404); await run(env, "DELETE FROM sessions WHERE email=?", e); return ok("hesap silme", e); }
  if (p === "sessions" && m === "DELETE") { const b = await body(), id = /^[a-f0-9]{16}$/.test(b.id || "") ? b.id : ""; if (!id) return j({ error: "Oturum bulunamadı." }, 404); const r = await all(env, "DELETE FROM sessions WHERE substr(id_h,1,16)=? RETURNING email", id); return r.length ? ok("oturum kapatma", r[0].email) : j({ error: "Oturum bulunamadı." }, 404); }
  if (p === "sources/check" && m === "POST") { if (await limited(env, "chk", 6, 600)) return j({ error: "Kaynaklar az önce denetlendi; birkaç dakika bekle." }, 429); await checkAll(env); return ok("kaynak denetimi", "Elle", { sources: await listSources(env), log: await sourceLog(env) }); }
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
        const p = C.cleanPath(b.p), sid = /^[a-z0-9]{8,24}$/.test(b.sid || "") ? b.sid : null; if (!p || !sid) return new Response(null, { status: 400, headers: h });
        const ua = req.headers.get("user-agent") || "", cf = req.cf || {}, ts = now(); if (/bot|crawl|spider|slurp|preview|headless|lighthouse/i.test(ua)) return new Response(null, { status: 204, headers: h });
        const an = b.a ? 1 : 0, st = [], from = an ? "" : clip(source(b.r, env.SITE_ORIGIN), 80), ulke = an ? "" : clip(cf.country, 2);   // anonim: konum ve kaynak hiç okunup yazılmaz
        if (!(await M.sys(env)).counting) return new Response(null, { status: 204, headers: h });
        const nn = (x, mx) => (Number.isFinite(+x) && x !== null && +x >= 0 && +x <= mx ? +x : null);
        if (b.t === "v") { st.push(env.DB.prepare("INSERT INTO vitals (ts, path, device, lcp, inp, cls, ttfb) VALUES (?,?,?,?,?,?,?)").bind(ts, p, device(ua), nn(b.lcp, 60000), nn(b.inp, 60000), nn(b.cls, 20), nn(b.ttfb, 60000))); }
        if (b.t === "e") { if (!limitedFast("e:" + p, 5, 3600)) st.push(env.DB.prepare("INSERT INTO errors (ts, kind, path, msg) VALUES (?,?,?,?)").bind(ts, "site", p, clip(b.m, 300))); }
        if (b.t === "hit" || b.t === "ping") st.push(env.DB.prepare("INSERT INTO live (sid, path, ts) VALUES (?,?,?) ON CONFLICT(sid) DO UPDATE SET path=excluded.path, ts=excluded.ts").bind(sid, p, ts));
        if (b.t === "hit") st.push(env.DB.prepare("INSERT INTO visits (vid, anon, path, start, last, src, country, city, device) VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(vid) DO UPDATE SET path=excluded.path, last=excluded.last, pages=visits.pages+1, ended=NULL").bind(sid, an, p, ts, ts, from, ulke, an ? null : clip(cf.city, 60), device(ua)));
        if (b.t === "ping") st.push(env.DB.prepare("UPDATE visits SET last=?, ended=NULL WHERE vid=?").bind(ts, sid));
        if (b.t === "bye") st.push(env.DB.prepare("UPDATE visits SET last=?, ended=? WHERE vid=?").bind(ts, ts, sid), env.DB.prepare("DELETE FROM live WHERE sid=?").bind(sid));
        if (b.t === "hit") { let ref = ""; try { ref = new URL(b.r).hostname; } catch {} st.push(env.DB.prepare("INSERT INTO hits (ts, day, hour, path, ref, src, country, city, device, browser, lang, is_new, sess, anon) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(ts, dayOf(ts), hourOf(ts), p, an ? "" : clip(ref, 80), from, ulke, an ? "" : clip(cf.city, 60), device(ua), an ? "" : browser(ua), clip(b.l, 5), !an && b.n ? 1 : 0, !an && b.s ? 1 : 0, an)); }
        if (st.length) await env.DB.batch(st); return new Response(null, { status: 204, headers: h });
      }
      if (path === "/pub/eq" && m === "GET") { const h = CORS(env, req); try { const r = new Response((await pubQuakes(env)).body, { headers: { ...h, "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=60", vary: "origin" } }); return r; } catch { return j({ error: "Kaynak yanıt vermiyor." }, 502, { ...h, "cache-control": "no-store", vary: "origin" }); } }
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
          if (mode(env) !== "otp") return j({ error: "E-posta koduyla giriş bu kurulumda kapalı." }, 404); const t = await req.text(); if (t.length > 2000) return j({ error: "İstek çok büyük." }, 413); let b; try { b = JSON.parse(t); } catch { return j({ error: "Geçersiz istek." }, 400); }
          const r = path === "/admin/auth/request" ? await requestCode(req, env, b) : path === "/admin/auth/verify" ? await verifyCode(req, env, b) : { status: 404, body: { error: "Bulunamadı." } }; return j(r.body, r.status, r.headers);
        }
        const me = await who(req, env);
        if (!me.ok) {
          if (path.startsWith("/admin/api/")) return j({ error: me.why }, me.setup ? 503 : 401);
          if (path === "/admin/" || path === "/admin" || path === "/admin/login") return mode(env) === "otp" ? page(env, LOGIN_HTML, 200) : page(env, LOGIN_HTML.replace("<!--DURUM-->", `<p class="msg bad">${me.why.replace(/[<>&]/g, "")}</p>`).replace(/<!--FORM-->[\s\S]*<!--\/FORM-->/, ""), me.setup ? 503 : 403);
          return new Response("Giriş gerekli", { status: 401, headers: SEC });
        }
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
    await checkAll(env).catch(async (e) => { await M.logErr(env, "zamanlanmış görev", "kaynak denetimi", String(e && e.message || e)); }); const d = new Date(evt.scheduledTime || now()); if (d.getUTCHours() !== 0 || d.getUTCMinutes() >= 10) return;   // 03:00 (TR): günlük bakım
    const t = now(); await env.DB.batch([["live", "ts", t - 3600e3], ["visits", "last", t - 30 * 864e5], ["hits", "ts", t - 400 * 864e5], ["audit", "ts", t - 730 * 864e5], ["source_log", "ts", t - 180 * 864e5], ["logins", "ts", t - 180 * 864e5], ["errors", "ts", t - 60 * 864e5], ["vitals", "ts", t - 60 * 864e5], ["otp", "exp", t], ["sessions", "exp", t], ["ratelimit", "win", t]].map(([a, b, c]) => env.DB.prepare(`DELETE FROM ${a} WHERE ${b} < ?`).bind(c)));
    await run(env, "DELETE FROM revisions WHERE id NOT IN (SELECT id FROM revisions ORDER BY id DESC LIMIT 1000)");
    await C.takeBackup(env, "sistem", "Günlük otomatik");
  }
};
