/* İçerik: doğrulama, kayıt, yayın paketi, yedek. Buradaki kurallar scripts/apply_cms.py içinde yayından önce bir kez daha uygulanır. */
import { now, clip, all, run } from "./util.js";
export const cleanPath = (p) => { p = clip(p, 200); return /^\/([a-z0-9-]+\/)*$/.test(p) ? p : null; };
const link = (l) => (/^(\/([a-z0-9-]+\/)*|https:\/\/[^\s"'<>\\]{3,300})$/.test(l || "") ? l : "");
const line = (s, n) => clip(s, n * 2).replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ").trim().slice(0, n);
const imgKey = (k) => (/^[a-z0-9-]+\.(png|jpg|webp|avif)$/.test(k || "") ? k : "");
export const SECS = ["you", "cats", "todo", "live", "per", "explore"];
const HOME = () => ({ h1: "", lede: "", popular: [], order: [...SECS], hidden: [] }), isDay = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(d || "") ? d : "");
export const DEF = { home: { tr: HOME(), en: HOME() }, announce: { on: false, text: "", link: "", tone: "info", from: "", to: "" }, featured: [], showcase: { tr: { on: false, title: "", text: "", link: "", button: "", image: "" }, en: { on: false, title: "", text: "", link: "", button: "", image: "" } } };

export function vConfig(b) {
  const out = {};
  if (b.announce) { const a = b.announce; out.announce = { on: !!a.on, text: line(a.text, 220), link: link(a.link), tone: ["info", "warn", "ok"].includes(a.tone) ? a.tone : "info", from: isDay(a.from), to: isDay(a.to) }; }
  if (b.home) { out.home = {}; for (const l of ["tr", "en"]) { const h = b.home[l] || {}, arr = (x) => (Array.isArray(x) ? x : []), o = arr(h.order).filter((k, i, a) => SECS.includes(k) && a.indexOf(k) === i); out.home[l] = { h1: line(h.h1, 80), lede: line(h.lede, 240), popular: [...new Set(arr(h.popular).map(cleanPath).filter(Boolean))].slice(0, 5), order: [...o, ...SECS.filter((k) => !o.includes(k))], hidden: SECS.filter((k) => arr(h.hidden).includes(k)) }; } }
  if (Array.isArray(b.featured)) out.featured = [...new Set(b.featured.map(cleanPath).filter(Boolean))].slice(0, 12);
  if (b.showcase) { out.showcase = {}; for (const l of ["tr", "en"]) { const s = b.showcase[l] || {}; out.showcase[l] = { on: !!s.on && !!line(s.title, 80), title: line(s.title, 80), text: line(s.text, 260), link: link(s.link), button: line(s.button, 30), image: imgKey(s.image) }; } }
  return out;
}
export function vCalc(c) {
  if (!c || !Array.isArray(c.inputs) || !Array.isArray(c.outputs)) return { error: "Hesap tanımı eksik." };
  const inputs = [], keys = new Set();
  for (const i of c.inputs.slice(0, 12)) {
    const k = String(i.k || ""); if (!/^[a-z][a-z0-9_]{0,15}$/.test(k) || keys.has(k) || ["min", "max", "round", "abs", "sqrt", "pow", "floor", "ceil", "pi", "if"].includes(k)) return { error: "Girdi kodu geçersiz ya da yineleniyor: " + clip(k, 20) };
    if (!line(i.label, 60)) return { error: "Girdi adı boş: " + k };
    keys.add(k); inputs.push({ k, label: line(i.label, 60), unit: line(i.unit, 12), def: Number.isFinite(+i.def) ? +i.def : 0 });
  }
  const outputs = [];
  for (const o of c.outputs.slice(0, 8)) {
    const f = clip(o.f, 300).trim(); if (!f || !/^[a-z0-9_+\-*/^().,<>=\s]+$/.test(f)) return { error: "Formül yalnızca sayı, girdi kodu ve + - * / ^ ( ) içerebilir: " + clip(o.label, 40) };
    const un = (f.match(/[a-z][a-z0-9_]*/g) || []).filter((w) => !keys.has(w) && !["min", "max", "round", "abs", "sqrt", "pow", "floor", "ceil", "pi", "if"].includes(w)); if (un.length) return { error: "Formülde tanımsız kod: " + un[0] };
    if (!line(o.label, 60)) return { error: "Sonuç adı boş." };
    outputs.push({ label: line(o.label, 60), f, unit: line(o.unit, 12), dec: Math.max(0, Math.min(6, Math.round(+o.dec || 0))) });
  }
  if (!inputs.length || !outputs.length) return { error: "En az bir girdi ve bir sonuç gerekli." };
  return { calc: { inputs, outputs } };
}
export function vPage(b, cats) {
  const p = { lang: b.lang === "en" ? "en" : "tr", kind: b.kind === "tool" ? "tool" : "page", slug: clip(b.slug, 80), icon: line(b.icon, 8) || "•", title: line(b.title, 70), descr: line(b.descr, 160), body: clip(b.body, 40000).replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b-\u001f]/g, ""), status: b.status === "published" ? "published" : "draft", calc: null, cat: cleanPath(b.cat) || "" };
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug) || p.slug.length < 3) return { error: "Adres yalnızca küçük harf, rakam ve tire içerebilir (en az 3 karakter)." };
  if (p.title.length < 5) return { error: "Başlık en az 5 karakter olmalı." };
  if (cats && !cats.includes(p.cat)) return { error: "Kategori seç." };
  if (p.kind === "tool") { const c = vCalc(b.calc); if (c.error) return c; p.calc = c.calc; }
  if (p.status === "published") { if (p.descr.length < 50) return { error: "Yayınlamak için açıklama en az 50 karakter olmalı (arama sonuçlarında görünür)." }; if (p.body.trim().length < 300) return { error: "Yayınlamak için içerik en az 300 karakter olmalı; zayıf sayfalar aramaya ve reklam onayına zarar verir." }; }
  return { page: p };
}
export const vTool = (b) => ({ path: cleanPath(b.path), title: line(b.title, 70), descr: line(b.descr, 200), badge: ["", "new", "none"].includes(b.badge) ? b.badge : "", hidden: b.hidden ? 1 : 0 });
export const COLORS = ["yesil", "petrol", "mavi", "gece", "mor", "pembe", "kirmizi", "turuncu"];
export const vCat = (b) => ({ path: cleanPath(b.path), name: line(b.name, 50), lede: line(b.lede, 240), ord: Number.isInteger(+b.ord) && +b.ord > 0 && +b.ord < 100 ? +b.ord : null, color: COLORS.includes(b.color) ? b.color : "", hidden: b.hidden ? 1 : 0 });

export const vSeo = (b) => ({ path: b.path === "/" ? "/" : cleanPath(b.path), title: line(b.title, 70), descr: line(b.descr, 170) });
/* Duyuru yalnızca açıkken ve seçilen tarih aralığında görünür (Türkiye günü) */
export const annOn = (a, today) => !!(a && a.on && a.text && (!a.from || a.from <= today) && (!a.to || a.to >= today));
export async function getConfig(env) {
  const c = JSON.parse(JSON.stringify(DEF)); c.rev = 0;
  for (const r of await all(env, "SELECT k, v FROM settings")) try { c[r.k] = JSON.parse(r.v); } catch {}
  return c;
}
export const setS = (env, k, v) => env.DB.prepare("INSERT INTO settings (k, v, updated) VALUES (?,?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, updated=excluded.updated").bind(k, JSON.stringify(v), now());
export const bump = (env) => env.DB.prepare("INSERT INTO settings (k, v, updated) VALUES ('rev','1',?) ON CONFLICT(k) DO UPDATE SET v=CAST(CAST(v AS INTEGER)+1 AS TEXT), updated=excluded.updated").bind(now());
export const pageRow = (r) => ({ ...r, calc: r.calc ? JSON.parse(r.calc) : null });
export const upTool = (env, t) => env.DB.prepare("INSERT INTO tools (path,title,descr,badge,hidden,updated) VALUES (?,?,?,?,?,?) ON CONFLICT(path) DO UPDATE SET title=excluded.title, descr=excluded.descr, badge=excluded.badge, hidden=excluded.hidden, updated=excluded.updated").bind(t.path, t.title, t.descr, t.badge, t.hidden, now());
export const upCat = (env, c) => env.DB.prepare("INSERT INTO categories (path,name,lede,ord,color,hidden,updated) VALUES (?,?,?,?,?,?,?) ON CONFLICT(path) DO UPDATE SET name=excluded.name, lede=excluded.lede, ord=excluded.ord, color=excluded.color, hidden=excluded.hidden, updated=excluded.updated").bind(c.path, c.name, c.lede, c.ord, c.color, c.hidden, now());
export const upSeo = (env, s) => env.DB.prepare("INSERT INTO seo (path,title,descr,updated) VALUES (?,?,?,?) ON CONFLICT(path) DO UPDATE SET title=excluded.title, descr=excluded.descr, updated=excluded.updated").bind(s.path, s.title, s.descr, now());
/* tüm alanlar boşsa kayıt silinir: özgün metin geri gelir */
export const putTool = (env, t) => (t.title || t.descr || t.badge || t.hidden ? upTool(env, t) : env.DB.prepare("DELETE FROM tools WHERE path=?").bind(t.path));
export const putCat = (env, c) => (c.name || c.lede || c.ord || c.color || c.hidden ? upCat(env, c) : env.DB.prepare("DELETE FROM categories WHERE path=?").bind(c.path));
export const putSeo = (env, s) => (s.title || s.descr ? upSeo(env, s) : env.DB.prepare("DELETE FROM seo WHERE path=?").bind(s.path));
export const insPage = (env, p, id) => env.DB.prepare("INSERT INTO pages (id,lang,slug,kind,cat,icon,title,descr,body,calc,status,created,updated) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(id ?? null, p.lang, p.slug, p.kind, p.cat, p.icon, p.title, p.descr, p.body, p.calc ? JSON.stringify(p.calc) : null, p.status, p.created || now(), now());
export async function savePage(env, p, id) {
  if (id) return run(env, "UPDATE pages SET lang=?,slug=?,kind=?,cat=?,icon=?,title=?,descr=?,body=?,calc=?,status=?,updated=? WHERE id=?", p.lang, p.slug, p.kind, p.cat, p.icon, p.title, p.descr, p.body, p.calc ? JSON.stringify(p.calc) : null, p.status, now(), id);
  return insPage(env, p).run();
}
/* Sitenin GitHub Actions ile çektiği paket: yalnızca yayımlanmış, herkese açık içerik */
export async function bundle(env) {
  const [c, pages, tools, categories, seo] = await Promise.all([getConfig(env), all(env, "SELECT * FROM pages WHERE status='published' ORDER BY id"), all(env, "SELECT * FROM tools ORDER BY path"), all(env, "SELECT * FROM categories ORDER BY path"), all(env, "SELECT path, title, descr FROM seo ORDER BY path")]);
  const img = new Set(Object.values(c.showcase).map((s) => s.image).filter(Boolean)); pages.forEach((p) => { for (const m of p.body.matchAll(/\]\(media:([a-z0-9-]+\.(?:png|jpg|webp|avif))\)/g)) img.add(m[1]); });
  return { v: 1, rev: c.rev, announce: c.announce, featured: c.featured, showcase: c.showcase, home: c.home, seo, images: [...img].slice(0, 60), pages: pages.map(pageRow).map(({ id, status, created, ...p }) => p), tools: tools.map(({ updated, ...t }) => t), categories: categories.map(({ updated, ...t }) => t) };
}
export async function snapshot(env) {
  const [c, pages, tools, categories, images, seo] = await Promise.all([getConfig(env), all(env, "SELECT * FROM pages ORDER BY id"), all(env, "SELECT * FROM tools"), all(env, "SELECT * FROM categories"), all(env, "SELECT key,name,type,size FROM images"), all(env, "SELECT * FROM seo")]);
  return { format: "kolayivar-yedek", v: 1, at: new Date().toISOString(), config: { announce: c.announce, featured: c.featured, showcase: c.showcase, home: c.home }, pages: pages.map(pageRow), tools, categories, seo, images };
}
export async function takeBackup(env, who, note) {
  const data = JSON.stringify(await snapshot(env)); if (data.length > 1800000) throw new Error("Yedek D1 satır sınırını aşıyor.");
  await run(env, "INSERT INTO backups (ts, who, note, size, data) VALUES (?,?,?,?,?)", now(), who, note, data.length, data);
  await run(env, "DELETE FROM backups WHERE id NOT IN (SELECT id FROM backups ORDER BY id DESC LIMIT 30)");
}
export async function restore(env, d) {
  if (!d || d.format !== "kolayivar-yedek" || d.v !== 1 || !Array.isArray(d.pages) || !Array.isArray(d.tools) || !Array.isArray(d.categories)) return { error: "Bu dosya bir Kolayı Var yedeği değil." };
  if (d.pages.length > 500) return { error: "Yedekte çok fazla sayfa var." };
  const st = ["pages", "tools", "categories"].map((t) => env.DB.prepare("DELETE FROM " + t)), seen = new Set(), ids = new Set();
  for (const p of d.pages) { const v = vPage(p); if (v.error) return { error: "Yedekteki sayfa geçersiz (" + clip(p && p.slug, 40) + "): " + v.error }; const k = v.page.lang + v.page.slug; if (seen.has(k)) return { error: "Yedekte yinelenen adres: " + v.page.slug }; seen.add(k); v.page.created = +p.created || now(); const pid = Number.isInteger(p.id) && p.id > 0 && !ids.has(p.id) ? p.id : null; ids.add(pid); st.push(insPage(env, v.page, pid)); }
  for (const t of d.tools.slice(0, 600).map(vTool)) if (t.path) st.push(upTool(env, t));
  for (const c of d.categories.slice(0, 60).map(vCat)) if (c.path) st.push(upCat(env, c));
  if (Array.isArray(d.seo)) { st.push(env.DB.prepare("DELETE FROM seo")); for (const s of d.seo.slice(0, 600).map(vSeo)) if (s.path) st.push(upSeo(env, s)); }
  for (const [k, v] of Object.entries(vConfig(d.config || {}))) st.push(setS(env, k, v));
  st.push(bump(env)); await env.DB.batch(st);   // tek işlem: biri başarısız olursa hiçbiri uygulanmaz
  return { ok: true, pages: d.pages.length };
}
