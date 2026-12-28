/* Ziyaret ölçümü, 3. sürüm. Cihaza hiçbir şey yazılmaz; oturum, sunucuda her gün değişen tuzla üretilen geçici kodla birleştirilir.
 * Açık oturum 30 dakika hareketsiz kalınca günlük toplama eklenir ve silinir. IP, tarayıcı bilgisi ve kişi başına geçmiş saklanmaz.
 * Sınıflar: g gerçek (insan hareketi görüldü), e etkileşimsiz (hareket yok, ne olduğu bilinmiyor), b otomatik (bot), m panel sahibi. */
import { now, dayOf, hourOf, all, run, rand } from "./util.js";
import { agOneki, KAYNAK, YAZMA } from "./temel.js";
export const BOS = 30 * 60e3, M = 1024;
const GUN = 864e5, SIRA = { m: 0, b: 1, e: 2, g: 3 }, SINIF = ["m", "b", "e", "g"];
const once = (g, n) => new Date(Date.parse(g + "T00:00:00Z") - n * GUN).toISOString().slice(0, 10);
export const haftaOf = (g) => "H" + once(g, (new Date(g + "T00:00:00Z").getUTCDay() + 6) % 7), ayOf = (g) => "A" + g.slice(0, 7);
const TUZ = new Map();
async function tuzAl(env, d) {
  if (TUZ.has(d)) return TUZ.get(d);
  await run(env, "INSERT INTO z_tuz (donem, tuz) VALUES (?,?) ON CONFLICT(donem) DO NOTHING", d, rand(32));
  const [r] = await all(env, "SELECT tuz FROM z_tuz WHERE donem=?", d); if (TUZ.size > 12) TUZ.clear(); TUZ.set(d, r.tuz); return r.tuz;
}
async function hmac(tuz, s) { const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(tuz), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(s))); }
const kim = (ip, ua) => agOneki(ip) + "|" + ua;
export async function kod(env, ip, ua, g = dayOf(now())) { return [...(await hmac(await tuzAl(env, "G" + g), kim(ip, ua))).slice(0, 16)].map((x) => x.toString(16).padStart(2, "0")).join(""); }
async function goz(env, d, ip, ua) { const b = await hmac(await tuzAl(env, d), kim(ip, ua)), v = new DataView(b.buffer); return [v.getUint16(0) % M, Math.clz32(v.getUint32(4)) + 1]; }
export function tahmin(v) { if (!v.length) return 0; let t = M - v.length; for (const x of v) t += 2 ** -x; const e = .7213 / (1 + 1.079 / M) * M * M / t, bos = M - v.length; return Math.round(e <= 2.5 * M && bos ? M * Math.log(M / bos) : e); }

/* ---- otomatik istek ayrımı ---- */
const AD = [[/googlebot|google-inspectiontool|storebot|adsbot|mediapartners/i, "Google"], [/bingbot|bingpreview|msnbot/i, "Bing"], [/yandex/i, "Yandex"], [/gptbot|oai-searchbot|chatgpt/i, "OpenAI"], [/claudebot|claude-|anthropic/i, "Anthropic tarayıcısı"], [/claude\//i, "Claude uygulaması"], [/perplexity/i, "Perplexity"], [/lighthouse|pagespeed|gtmetrix|pingdom/i, "Hız ölçüm araçları"], [/headless|puppeteer|playwright|selenium|phantom|electron/i, "Otomatik tarayıcı"], [/ahrefs|semrush|mj12|dotbot|dataforseo/i, "SEO tarayıcıları"], [/facebookexternalhit|twitterbot|linkedinbot|whatsapp|telegrambot|slackbot|discordbot/i, "Bağlantı ön izlemesi"], [/bot|crawl|spider|slurp|preview|monitor|curl|wget|python|axios|java\/|okhttp|scan|fetch/i, "Diğer botlar"]];
/* Barındırma şirketlerinin ağları. VPN kullanan gerçek kişi de buradan gelebilir; bu yüzden insan hareketi görülürse gerçek, görülmezse otomatik sayılır. */
const VM = /amazon|aws|google cloud|google llc|microsoft|azure|digitalocean|hetzner|ovh|linode|vultr|choopa|contabo|scaleway|oracle|alibaba|tencent|leaseweb|hostinger|ionos|netcup|fly\.io|github/i;
export function botAdi(ua, wd, org) { if (!ua) return "Kimliksiz istek"; for (const [r, a] of AD) if (r.test(ua)) return a; return wd ? "Otomatik tarayıcı" : org && VM.test(org) ? VMAD : ""; }
const VMAD = "Veri merkezi ağı";
const HOST = /^(?=.{4,60}$)[a-z0-9-]+(\.[a-z0-9-]+)+$/;

/* ---- kayıt ----
 * b: { t: ac (sayfa açıldı) | bak (sekme görünür) | cik (sayfadan ayrıldı), s: son bildirimden bu yana etkin saniye, i: insan hareketi, e: araç kullanıldı,
 *      r: kaynak türü, h: geldiği site, c: m|d, w: otomasyon işareti, m: "beni sayma" cihazı } */
export async function kaydet(env, b, yol, arac, { ip, ua, ulke, org }) {
  const ts = now(), g = dayOf(ts), h = await kod(env, ip, ua, g), s = Math.min(300, Math.max(0, Math.round(+b.s || 0))), i = b.i === 1 ? 1 : 0, e = b.e === 1 && arac ? 1 : 0, ac = b.t === "ac";
  const q = (x, ...a) => env.DB.prepare(x).bind(...a), st = [];
  const [[o], bt] = await Promise.all([all(env, "SELECT son, sinif FROM z_oturum WHERE h=?", h), all(env, "INSERT INTO temel_butce (gun, yazma) VALUES (?,4) ON CONFLICT(gun) DO UPDATE SET yazma=yazma+4 WHERE yazma < ? RETURNING yazma", g, YAZMA)]);
  if (!bt.length) return "gunluk-sinir";
  let yeni = !o; if (o && ts - o.son > BOS) { await kapat(env, ts, h); yeni = true; }
  if (yeni) {
    if (!ac && !s) return "yok";
    const ben = b.m === 1 || (await all(env, "SELECT 1 x FROM z_ben WHERE h=?", h)).length > 0, bot = ben ? "" : botAdi(ua, b.w === 1, org), sinif = ben ? "m" : bot === VMAD ? "d" : bot ? "b" : "";
    const ayr = { gi: yol, ka: KAYNAK.includes(b.r) ? b.r : "dogrudan", ge: b.r !== "dogrudan" && HOST.test(b.h || "") ? b.h : "", ul: /^[A-Z]{2}$/.test(ulke || "") && ulke !== "XX" && ulke !== "T1" ? ulke : "?", ci: b.c === "m" ? "mobil" : "masaustu", bo: bot }; if (!sinif || sinif === "d") ayr.g = [await goz(env, haftaOf(g), ip, ua), await goz(env, ayOf(g), ip, ua)];
    st.push(q("INSERT INTO z_oturum (h,gun,bas,son,gor,pv,sn,etk,sinif,ayr) VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(h) DO UPDATE SET son=excluded.son, gor=excluded.gor, pv=pv+excluded.pv, sn=sn+excluded.sn, etk=MAX(etk,excluded.etk)", h, g, ts, ts, b.t === "cik" ? 0 : ts, ac ? 1 : 0, s, i, sinif, JSON.stringify(ayr)));
  } else st.push(q("UPDATE z_oturum SET son=CASE WHEN ?1 THEN ?2 ELSE son END, gor=?3, pv=pv+?4, sn=sn+?5, etk=MAX(etk,?6) WHERE h=?7", ac || s || i ? 1 : 0, ts, b.t === "cik" ? 0 : ts, ac ? 1 : 0, s, i, h));
  if (ac || s || e) st.push(q("INSERT INTO z_sayfa (h,yol,n,sn,arac) VALUES (?,?,?,?,?) ON CONFLICT(h,yol) DO UPDATE SET n=n+excluded.n, sn=sn+excluded.sn, arac=MAX(arac,excluded.arac)", h, yol, ac ? 1 : 0, s, e));
  await env.DB.batch(st); return "ok";
}
/* ---- isimsiz adet: "Yalnızca gerekli" diyen ya da takip koruması açık olan ziyaretçi ----
 * Kapı sayacı gibi yalnızca artırır: IP'den kod üretilmez, oturum tutulmaz, iki istek birbirine bağlanmaz. Bu yüzden kişi değil geliş sayılır.
 * b: { a: sayfa açıldı, y: dışarıdan geliş, n: sekme açık (dakikada bir), s: etkin saniye, e: araç kullanıldı } */
export async function isimsiz(env, b, yol, arac, ua, org) {
  if (botAdi(ua, b.w === 1, org)) return "bot"; const ts = now(), g = dayOf(ts), s = Math.min(300, Math.max(0, Math.round(+b.s || 0))), a = b.a === 1 ? 1 : 0, y = a && b.y === 1 ? 1 : 0, st = [];
  const E = (tur, k, n, sn = 0) => st.push(env.DB.prepare("INSERT INTO z_gun (gun,sinif,tur,k,n,s) VALUES (?,'a',?,?,?,?) ON CONFLICT(gun,sinif,tur,k) DO UPDATE SET n=n+excluded.n, s=s+excluded.s").bind(g, tur, k, n, sn));
  if (y || s) E("top", "oturum", y, s); if (a) E("top", "pv", 1); if (a || s) E("sayfa", yol, a, s); if (y) E("saat", String(hourOf(ts)), 1); if (b.e === 1 && arac) { E("top", "kullanim", 1); E("arac", yol, 1); }
  if (b.n === 1) st.push(env.DB.prepare("INSERT INTO temel_an (dilim, n) VALUES (?,1) ON CONFLICT(dilim) DO UPDATE SET n=n+1").bind(Math.floor(ts / 1e4)));
  if (!st.length) return "yok"; const bt = await all(env, "INSERT INTO temel_butce (gun, yazma) VALUES (?,?) ON CONFLICT(gun) DO UPDATE SET yazma=yazma+excluded.yazma WHERE yazma < ? RETURNING yazma", g, st.length, YAZMA); if (!bt.length) return "gunluk-sinir"; await env.DB.batch(st); return "ok";
}
/* Panele giren cihaz: açık oturumu ve o günün sonraki ziyaretleri "senin ziyaretin" sayılır. */
const BEN = new Set();
export async function benim(env, ip, ua) { if (!ip) return; const g = dayOf(now()), h = await kod(env, ip, ua, g); if (BEN.has(h)) return; await env.DB.batch([env.DB.prepare("INSERT INTO z_ben (h,gun) VALUES (?,?) ON CONFLICT(h) DO NOTHING").bind(h, g), env.DB.prepare("UPDATE z_oturum SET sinif='m' WHERE h=?").bind(h)]); if (BEN.size > 50) BEN.clear(); BEN.add(h); }

/* ---- oturumdan günlük toplama ---- */
const sinifOf = (o) => (o.sinif === "d" ? (o.etk ? "g" : "b") : o.sinif || (o.etk ? "g" : "e"));
function topla(o, sayfa, ekle) {
  const c = sinifOf(o), a = JSON.parse(o.ayr || "{}"), E = (tur, k, n = 1, s = 0) => ekle(o.gun, c, tur, k, n, s), ar = sayfa.filter((x) => x.arac);
  E("top", "oturum", 1, o.sn); E("top", "pv", o.pv); if (ar.length) E("top", "kullanim", ar.length); if (c === "b") E("bot", a.bo || "Diğer botlar");
  E("saat", String(hourOf(o.bas))); E("ulke", a.ul || "?"); E("cihaz", a.ci || "masaustu"); E("kaynak", a.ka || "dogrudan"); if (a.ge) E("gelen", a.ge); if (a.gi) E("giris", a.gi);
  E("aracsay", ar.length > 4 ? "5+" : String(ar.length)); for (const x of sayfa) E("sayfa", x.yol, x.n, x.sn); for (const x of ar) E("arac", x.yol, 1, x.sn);
}
/* Biten oturumlar toplama eklenir ve silinir; dünün görülen kodları sayıya çevrilir. h verilirse yalnızca o oturum kapanır. */
export async function kapat(env, t = now(), h = null) {
  const l = h ? await all(env, "SELECT * FROM z_oturum WHERE h=?", h) : await all(env, "SELECT * FROM z_oturum WHERE son < ? ORDER BY son LIMIT 60", t - BOS), q = (x, ...a) => env.DB.prepare(x).bind(...a), T = new Map(), G = new Map(), st = [];
  for (const o of l) {
    const p = await all(env, "SELECT yol, n, sn, arac FROM z_sayfa WHERE h=?", o.h); topla(o, p, (...a) => { const k = a.slice(0, 4).join("\u0001"), v = T.get(k) || [0, 0]; v[0] += a[4]; v[1] += a[5]; T.set(k, v); });
    const c = sinifOf(o), a = JSON.parse(o.ayr || "{}"); G.set(o.h, [o.gun, SIRA[c]]); if (c === "g" && a.g) [haftaOf(o.gun), ayOf(o.gun)].forEach((d, i) => st.push(q("INSERT INTO z_hll (donem,goz,v) VALUES (?,?,?) ON CONFLICT(donem,goz) DO UPDATE SET v=excluded.v WHERE excluded.v > v", d, a.g[i][0], a.g[i][1])));
    st.push(q("DELETE FROM z_sayfa WHERE h=?", o.h), q("DELETE FROM z_oturum WHERE h=?", o.h));
  }
  for (const [k, v] of T) st.push(q("INSERT INTO z_gun (gun,sinif,tur,k,n,s) VALUES (?,?,?,?,?,?) ON CONFLICT(gun,sinif,tur,k) DO UPDATE SET n=n+excluded.n, s=s+excluded.s", ...k.split("\u0001"), ...v));
  for (const [k, v] of G) st.push(q("INSERT INTO z_goren (gun,h,s) VALUES (?,?,?) ON CONFLICT(gun,h) DO UPDATE SET s=CASE WHEN excluded.s=0 THEN 0 ELSE MAX(s,excluded.s) END", v[0], k, v[1]));
  if (st.length) await env.DB.batch(st); if (h) return l.length;
  const g = dayOf(t), eski = dayOf(t - BOS);   /* gece yarısından sonra dünün açık oturumu kalmayınca */
  if (eski === g) {
    const d = await all(env, "SELECT gun, s, COUNT(*) n FROM z_goren WHERE gun < ? GROUP BY gun, s", g);
    if (d.length && !(await all(env, "SELECT 1 x FROM z_oturum WHERE gun < ? LIMIT 1", g)).length) await env.DB.batch([...d.map((r) => q("INSERT INTO z_gun (gun,sinif,tur,k,n,s) VALUES (?,?,'top','tekil',?,0) ON CONFLICT(gun,sinif,tur,k) DO UPDATE SET n=n+excluded.n", r.gun, SINIF[r.s], r.n)), q("DELETE FROM z_goren WHERE gun < ?", g), q("DELETE FROM z_ben WHERE gun < ?", g), q("DELETE FROM z_tuz WHERE donem < ? AND donem LIKE 'G%' OR donem LIKE 'H%' AND donem < ? OR donem LIKE 'A%' AND donem < ?", "G" + g, haftaOf(g), ayOf(g))]);
    else if (!d.length) await run(env, "DELETE FROM z_tuz WHERE donem LIKE 'G%' AND donem < ?", "G" + g);
  }
  return l.length;
}
/* Son 90 saniyede görünür olan sekmesi bulunan oturumlar: kişi başına bir kez. */
export async function aktif(env) { const o = { g: 0, e: 0, b: 0, m: 0, a: (await all(env, "SELECT COALESCE(SUM(n),0) n FROM temel_an WHERE dilim > ?", Math.floor(now() / 1e4) - 6))[0].n }; for (const r of await all(env, "SELECT sinif, etk, COUNT(*) n FROM z_oturum WHERE gor > ? GROUP BY sinif, etk", now() - 90e3)) o[sinifOf(r)] += r.n; return o; }

/* ---- rapor ---- */
const TARIH = /^20\d\d-\d\d-\d\d$/;
export function aralik(bas, son, bugun = dayOf(now())) { if (!TARIH.test(son || "") || !(son <= bugun)) son = bugun; if (!TARIH.test(bas || "") || !(Date.parse(bas) <= Date.parse(son))) bas = once(son, 6); const enc = once(son, 399); if (bas < enc) bas = enc; return { bas, son, n: Math.round((Date.parse(son) - Date.parse(bas)) / GUN) + 1 }; }
export async function ozet(env, bas0, son0) {
  const bugun = dayOf(now()), { bas, son, n } = aralik(bas0, son0, bugun), pb = once(bas, n), ps = once(bas, 1), hf = haftaOf(bugun), ay = ayOf(bugun), hf1 = haftaOf(once(bugun, 7)), ay1 = ayOf(once(bugun.slice(0, 8) + "01", 1));
  const [top, liste, acik, asayfa, goren, hll, ak, bt, ilk, hep, tumAcik, tumGoren, isz] = await Promise.all([
    all(env, "SELECT gun, sinif, k, n, s FROM z_gun WHERE tur='top' AND gun BETWEEN ? AND ?", pb, son), all(env, "SELECT sinif, tur, k, SUM(n) n, SUM(s) s FROM z_gun WHERE tur<>'top' AND gun BETWEEN ? AND ? GROUP BY sinif, tur, k", bas, son),
    all(env, "SELECT * FROM z_oturum WHERE gun BETWEEN ? AND ?", bas, son), all(env, "SELECT h, yol, n, sn, arac FROM z_sayfa"), all(env, "SELECT gun, h, s FROM z_goren WHERE gun BETWEEN ? AND ?", bas, son), all(env, "SELECT donem, v FROM z_hll WHERE donem IN (?,?,?,?)", hf, ay, hf1, ay1), aktif(env), all(env, "SELECT yazma FROM temel_butce WHERE gun=?", bugun), all(env, "SELECT MIN(gun) g FROM (SELECT MIN(gun) gun FROM z_gun UNION ALL SELECT MIN(gun) FROM z_oturum)"),
    all(env, "SELECT sinif, k, SUM(n) n FROM z_gun WHERE tur='top' AND sinif IN ('g','a') GROUP BY sinif, k"), all(env, "SELECT gun, h, sinif, etk FROM z_oturum"), all(env, "SELECT gun, h, s FROM z_goren"), all(env, "SELECT gun, n FROM z_gun WHERE sinif='a' AND tur='top' AND k='oturum' AND gun >= ?", hf.slice(1) < ay.slice(1) + "-01" ? hf.slice(1) : ay.slice(1) + "-01")]);
  const D = {}, gunu = (g) => (D[g] = D[g] || { g: {}, e: {}, b: {}, m: {}, a: {} }), art = (g, c, k, a, s = 0) => { const x = gunu(g)[c]; x[k] = (x[k] || 0) + a; if (k === "oturum") x.sn = (x.sn || 0) + s; }, L = {}, lis = (c, tur, k, a, s) => { const y = ((L[c] = L[c] || {})[tur] = L[c][tur] || {}), v = (y[k] = y[k] || [0, 0]); v[0] += a; v[1] += s; };
  for (const r of top) art(r.gun, r.sinif, r.k, r.n, r.s); for (const r of liste) lis(r.sinif === "a" ? "g" : r.sinif, r.tur, r.k, r.n, r.s);
  const S = {}; for (const r of asayfa) (S[r.h] = S[r.h] || []).push(r); const gor = {}; for (const r of goren) (gor[r.gun] = gor[r.gun] || {})[r.h] = r.s;
  for (const o of acik) { topla(o, S[o.h] || [], (g, c, tur, k, a, s) => (tur === "top" ? art(g, c, k, a, s) : lis(c, tur, k, a, s))); const x = (gor[o.gun] = gor[o.gun] || {}), y = SIRA[sinifOf(o)]; x[o.h] = y === 0 ? 0 : Math.max(x[o.h] ?? 1, y); }
  for (const g in gor) for (const h in gor[g]) art(g, SINIF[gor[g][h]], "tekil", 1);
  const birles = (b, s) => { const t = { g: {}, e: {}, b: {}, m: {}, a: {} }; for (let g = b; g <= s; g = once(g, -1)) if (D[g]) for (const c in t) for (const k in D[g][c]) t[c][k] = (t[c][k] || 0) + D[g][c][k]; const f = (c) => { const x = t[c], o = x.oturum || 0; return { tekil: x.tekil || 0, oturum: o, pv: x.pv || 0, kullanim: x.kullanim || 0, sure: o ? Math.round((x.sn || 0) / o) : null }; }; const g = f("g"), a = f("a"), o2 = g.oturum + a.oturum;
    /* g: kodla sayılan gerçek ziyaretçi + isimsiz geliş; a: bunun isimsiz kısmı; kodlu: isimsizler hariç */
    return { g: { tekil: g.tekil + a.oturum, oturum: o2, pv: g.pv + a.pv, kullanim: g.kullanim + a.kullanim, sure: o2 ? Math.round(((t.g.sn || 0) + (t.a.sn || 0)) / o2) : null }, a, kodlu: g, e: f("e"), b: f("b"), m: f("m") }; };
  const sirala = (c, tur, lim) => Object.entries((L[c] || {})[tur] || {}).map(([k, v]) => ({ k, n: v[0], s: v[1] })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n || (a.k < b.k ? -1 : 1)).slice(0, lim), T = (d) => tahmin(hll.filter((x) => x.donem === d).map((x) => x.v));
  /* açık gerçek oturumlar henüz haftalık ve aylık özete işlenmedi; birleşik tahmine kayıt yazmadan eklenir */
  const U = async (d, i) => { const r = new Map((await all(env, "SELECT goz, v FROM z_hll WHERE donem=?", d)).map((x) => [x.goz, x.v])); for (const o of acik) if (sinifOf(o) === "g") { const a = JSON.parse(o.ayr).g; if (a) r.set(a[i][0], Math.max(r.get(a[i][0]) || 0, a[i][1])); } return tahmin([...r.values()]); };
  const saat = sirala("g", "saat", 24), oncekiTam = !!(ilk[0] && ilk[0].g && ilk[0].g <= pb), us = sirala("g", "ulke", 80), buyuk = us.filter((x) => x.k !== "?" && x.n >= 3).slice(0, 12), diger = us.reduce((a, x) => a + x.n, 0) - buyuk.reduce((a, x) => a + x.n, 0);
  const as = sirala("g", "aracsay", 9), arOt = as.filter((x) => x.k !== "0").reduce((a, x) => a + x.n, 0), top1 = birles(bas, son);
  /* hepsi: ölçüm başından bugüne. Her günün kişileri toplanır; başka gün yeniden gelen kişi yeniden sayılır, çünkü günler birbirine bağlanmaz */
  const hp = (c, k) => (hep.find((r) => r.sinif === c && r.k === k) || { n: 0 }).n, ac2 = {}; for (const r of tumGoren) ac2[r.gun + r.h] = r.s; for (const o of tumAcik) { const k = o.gun + o.h, y = SIRA[sinifOf(o)]; ac2[k] = y === 0 || ac2[k] === 0 ? 0 : Math.max(ac2[k] || 1, y); }
  const hepsi = { kisi: hp("g", "tekil") + hp("a", "oturum") + Object.values(ac2).filter((x) => x === 3).length, ilk: ilk[0] ? ilk[0].g : null }, isT = (d) => isz.filter((r) => r.gun >= d).reduce((a, r) => a + r.n, 0);
  const bg = bugun >= bas && bugun <= son ? birles(bugun, bugun) : (await ozet(env, bugun, bugun)).toplam;
  return { bas, son, n, bugun, toplam: top1, hepsi, bugunku: bg.g, onceki: oncekiTam ? birles(pb, ps) : null, aktif: ak, hafta: (await U(hf, 0)) + isT(hf.slice(1)), ay: (await U(ay, 1)) + isT(ay.slice(1) + "-01"), hafta1: T(hf1) || null, ay1: T(ay1) || null,
    gunler: Array.from({ length: n }, (_, i) => { const g = once(son, n - 1 - i), x = birles(g, g); return { gun: g, gercek: x.g.tekil, isimsiz: x.a.oturum, oturum: x.g.oturum, pv: x.g.pv, sure: x.g.sure, kullanim: x.g.kullanim, etkilesimsiz: x.e.oturum, bot: x.b.oturum, ben: x.m.oturum }; }),
    saatler: Array.from({ length: 24 }, (_, h) => (saat.find((x) => +x.k === h) || { n: 0 }).n), sayfalar: sirala("g", "sayfa", 20), araclar: sirala("g", "arac", 20), giris: sirala("g", "giris", 10), kaynak: sirala("g", "kaynak", 10), gelen: sirala("g", "gelen", 15), cihaz: sirala("g", "cihaz", 5), ulke: diger ? [...buyuk, { k: "Diğer", n: diger }] : buyuk, botlar: sirala("b", "bot", 15),
    aracsay: as, aracOturum: arOt, aracOrt: arOt ? Math.round(top1.kodlu.kullanim / arOt * 10) / 10 : null, ilk: ilk[0] ? ilk[0].g : null, sinir: !!(bt[0] && bt[0].yazma >= YAZMA), at: now() };
}
/* ---- ziyaretçi tarayıcısının kaynak sonucu ---- */
export async function kaynakBildir(env, k, izinli) {
  const t = now(), s = (l) => [...new Set(Array.isArray(l) ? l : [])].filter((x) => izinli.has(x)).slice(0, 20), st = [...s(k && k.ok).map((x) => env.DB.prepare("INSERT INTO z_kaynak (id,ok_ts,art) VALUES (?,?,0) ON CONFLICT(id) DO UPDATE SET ok_ts=excluded.ok_ts, art=0 WHERE art > 0 OR excluded.ok_ts - COALESCE(ok_ts,0) > 300000").bind(x, t)), ...s(k && k.no).map((x) => env.DB.prepare("INSERT INTO z_kaynak (id,hata_ts,art) VALUES (?,?,1) ON CONFLICT(id) DO UPDATE SET hata_ts=excluded.hata_ts, art=art+1").bind(x, t))];
  if (!st.length) return "yok"; const bt = await all(env, "INSERT INTO temel_butce (gun, yazma) VALUES (?,?) ON CONFLICT(gun) DO UPDATE SET yazma=yazma+excluded.yazma WHERE yazma < ? RETURNING yazma", dayOf(t), st.length, YAZMA); if (!bt.length) return "gunluk-sinir"; await env.DB.batch(st); return "ok";
}
