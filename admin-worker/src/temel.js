/* Temel istatistik (A katmanı): ziyaretçinin cihazına hiçbir şey yazmaz, tercihini okumak dışında cihazdan bir şey almaz; yalnızca günlük toplam tutar.
 * İzinli ölçümle (olcum.js, B katmanı) tabloları, isteği ve ekranı ayrıdır; sayıları hiç birleştirilmez. */
import { now, dayOf, hourOf, all, run, rand } from "./util.js";
const GUN = 864e5, M = 256;
/* Ücretsiz veritabanı günde 100.000 satır yazar; bu katman en çok 45.000'ini kullanır. Aşılırsa gün sonuna dek durur ve panel bunu yazar. */
export const YAZMA = 45000;
export const KAYNAK = ["google", "arama", "sosyal", "yapay", "site", "dogrudan"];
const once = (g, n) => new Date(Date.parse(g + "T00:00:00Z") - n * GUN).toISOString().slice(0, 10);

let TUZ = { gun: "", tuz: "" };
async function tuzAl(env, g) {
  if (TUZ.gun === g) return TUZ.tuz;
  await run(env, "INSERT INTO temel_tuz (gun, tuz) VALUES (?,?) ON CONFLICT(gun) DO NOTHING", g, rand(32)); await run(env, "DELETE FROM temel_tuz WHERE gun < ?", g);
  const [r] = await all(env, "SELECT tuz FROM temel_tuz WHERE gun=?", g); TUZ = { gun: g, tuz: r.tuz }; return r.tuz;
}
/* IPv6'da ağ öneki (64 bit) alınır: aynı evdeki cihazın adresi gün içinde değişir. */
export const agOneki = (ip) => { if (!ip.includes(":")) return ip; const [a, b] = ip.toLowerCase().split("::"), l = a ? a.split(":") : [], r = b ? b.split(":") : []; const t = ip.includes("::") ? [...l, ...Array(Math.max(0, 8 - l.length - r.length)).fill("0"), ...r] : l; return t.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "")).join(":"); };
export async function goz(tuz, ip) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(tuz), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const h = new DataView(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(agOneki(ip)))); return [h.getUint8(0), Math.clz32(h.getUint32(4)) + 1];
}
export function tahmin(v) { if (!v.length) return 0; let t = M - v.length; for (const x of v) t += 2 ** -x; const e = .7213 / (1 + 1.079 / M) * M * M / t, bos = M - v.length; return Math.round(e <= 2.5 * M && bos ? M * Math.log(M / bos) : e); }

/* b: { t: ac|bak|cik, p, z: ziyaret mi, c: m|d, r: kaynak, s: görünür saniye, e: araç kullanıldı mı } */
export async function kaydet(env, b, yol, ip, ulke) {
  const ts = now(), g = dayOf(ts), q = (s, ...a) => env.DB.prepare(s).bind(...a), st = [];
  const art = (tur, k, n = 1, s = 0) => st.push(q("INSERT INTO temel (gun, tur, k, n, s) VALUES (?,?,?,?,?) ON CONFLICT(gun, tur, k) DO UPDATE SET n=n+excluded.n, s=s+excluded.s", g, tur, k, n, s));
  if (b.t === "cik") {
    const s = Math.min(1800, Math.max(0, Math.round(+b.s || 0))), yeni = b.f === 1 ? 1 : 0;   // f: bu açılışın ilk bildirimi; sonraki bildirimler yalnızca süreyi artırır
    if (s || yeni) { art("sayfa", yol, 0, s); art("toplam", "sure", yeni, s); }
    if (b.e === 1) { art("arac", yol); art("toplam", "kullanim"); }
    if (!st.length) return "yok";
  } else {
    st.push(q("INSERT INTO temel_an (dilim, n) VALUES (?,1) ON CONFLICT(dilim) DO UPDATE SET n=n+1", Math.floor(ts / 1e4)));
    if (b.t === "ac") {
      art("toplam", "pv"); art("sayfa", yol); art("saat", String(hourOf(ts)));
      if (b.z === 1) { art("toplam", "ziyaret"); art("cihaz", b.c === "m" ? "mobil" : "masaustu"); art("kaynak", KAYNAK.includes(b.r) ? b.r : "site"); art("ulke", /^[A-Z]{2}$/.test(ulke || "") && ulke !== "XX" ? ulke : "?"); }
      if (ip) { const [i, v] = await goz(await tuzAl(env, g), ip); st.push(q("INSERT INTO temel_goz (gun, goz, v) VALUES (?,?,?) ON CONFLICT(gun, goz) DO UPDATE SET v=excluded.v WHERE excluded.v > v", g, i, v)); }
    }
  }
  const [bt] = await all(env, "INSERT INTO temel_butce (gun, yazma) VALUES (?,?) ON CONFLICT(gun) DO UPDATE SET yazma=yazma+excluded.yazma WHERE yazma < ? RETURNING yazma", g, st.length + 1, YAZMA);
  if (!bt) return "gunluk-sinir";
  await env.DB.batch(st); return "ok";
}
/* Görünür her sekme açılışta ve dakikada bir işaret gönderir: son 60 saniyenin toplamı açık sekme sayısını verir. */
export const aktif = async (env) => (await all(env, "SELECT COALESCE(SUM(n),0) n FROM temel_an WHERE dilim > ?", Math.floor(now() / 1e4) - 6))[0].n;
export const temizle = (env, t) => env.DB.batch([env.DB.prepare("DELETE FROM temel_an WHERE dilim < ?").bind(Math.floor(t / 1e4) - 60), env.DB.prepare("DELETE FROM temel_tuz WHERE gun < ?").bind(dayOf(t))]);

const TARIH = /^20\d\d-\d\d-\d\d$/;
export function aralik(bas, son, bugun = dayOf(now())) {
  if (!TARIH.test(son || "") || !(son <= bugun)) son = bugun; if (!TARIH.test(bas || "") || !(Date.parse(bas) <= Date.parse(son))) bas = once(son, 6);
  const enc = once(son, 399); if (bas < enc) bas = enc; return { bas, son, n: Math.round((Date.parse(son) - Date.parse(bas)) / GUN) + 1 };
}
async function toplam(env, bas, son) {
  const r = Object.fromEntries((await all(env, "SELECT k, SUM(n) n, SUM(s) s FROM temel WHERE tur='toplam' AND gun BETWEEN ? AND ? GROUP BY k", bas, son)).map((x) => [x.k, x])), v = (k, a = "n") => (r[k] ? r[k][a] : 0);
  /* süre yalnızca kapanışta bildirilir; bildirimi gelmeyen açılışlar ortalamaya katılmaz */
  const pv = v("pv"), z = v("ziyaret"), sn = v("sure", "s"), bil = v("sure");
  return { pv, ziyaret: z, kullanim: v("kullanim"), sayfaSure: bil ? Math.round(sn / bil) : null, ziyaretSure: bil && z && pv ? Math.round(sn / bil * pv / z) : null };
}
export async function ozet(env, bas0, son0) {
  const bugun = dayOf(now()), { bas, son, n } = aralik(bas0, son0, bugun), pb = once(bas, n), ps = once(bas, 1), liste = (tur, lim) => all(env, "SELECT k, SUM(n) n, SUM(s) s FROM temel WHERE tur=? AND gun BETWEEN ? AND ? GROUP BY k HAVING SUM(n) > 0 ORDER BY n DESC LIMIT ?", tur, bas, son, lim);
  const [t, p, gn, gz, saat, sayfa, arac, cihaz, kaynak, ulke, ak, bt, ilk] = await Promise.all([toplam(env, bas, son), toplam(env, pb, ps), all(env, "SELECT gun, k, n FROM temel WHERE tur='toplam' AND k IN ('pv','ziyaret') AND gun BETWEEN ? AND ?", bas, son), all(env, "SELECT gun, v FROM temel_goz WHERE gun BETWEEN ? AND ?", pb, son),
    liste("saat", 24), liste("sayfa", 20), liste("arac", 20), liste("cihaz", 5), liste("kaynak", 10), liste("ulke", 60), aktif(env), all(env, "SELECT yazma FROM temel_butce WHERE gun=?", bugun), all(env, "SELECT MIN(gun) g FROM temel WHERE tur='toplam'")]);
  const goz = {}; for (const r of gz) (goz[r.gun] = goz[r.gun] || []).push(r.v); const G = {}; for (const r of gn) (G[r.gun] = G[r.gun] || {})[r.k] = r.n;
  const gunler = Array.from({ length: n }, (_, i) => { const g = once(son, n - 1 - i); return { gun: g, pv: (G[g] || {}).pv || 0, ziyaret: (G[g] || {}).ziyaret || 0, tekil: tahmin(goz[g] || []) }; });
  const buyuk = ulke.filter((x) => x.k !== "?" && x.n >= 3).slice(0, 12), diger = ulke.reduce((a, x) => a + x.n, 0) - buyuk.reduce((a, x) => a + x.n, 0);   // 3'ten az ziyaretli ülke adıyla gösterilmez
  const oncekiTam = !!(ilk[0] && ilk[0].g && ilk[0].g <= pb);
  return { bas, son, n, bugun, ...t, tekil: gunler.reduce((a, x) => a + x.tekil, 0), onceki: oncekiTam ? { ...p, tekil: Array.from({ length: n }, (_, i) => tahmin(goz[once(ps, i)] || [])).reduce((a, x) => a + x, 0) } : null,
    aktif: ak, gunler, saatler: Array.from({ length: 24 }, (_, h) => (saat.find((x) => +x.k === h) || { n: 0 }).n), sayfalar: sayfa, araclar: arac, cihaz, kaynak, ulke: diger ? [...buyuk, { k: "Diğer", n: diger }] : buyuk, ilk: ilk[0] ? ilk[0].g : null, sinir: !!(bt[0] && bt[0].yazma >= YAZMA), yazma: bt[0] ? bt[0].yazma : 0, at: now() };
}
