/* Ziyaret ölçümü: yalnızca toplam sayılar. IP, konum, cihaz, tarayıcı, dil ve gelinen adres okunup yazılmaz. */
import { now, dayOf, hourOf, all } from "./util.js";
const GUN = 864e5, BOS = 30 * 60e3, AKTIF = 120e3;
/* Günlük üst sınır hem sayacın şişirilmesini hem de ücretsiz veritabanı yazma hakkının (günde 100.000 satır) tükenip panel girişinin durmasını önler: istek başına en çok 5 satır. */
export const GUN_SINIR = 9000, OTURUM_SINIR = 400;
const once = (g, n) => new Date(Date.parse(g + "T00:00:00Z") - n * GUN).toISOString().slice(0, 10);

/* b: { t: hit|ping|bye, sid, u }; yol: sitede gerçekten bulunan sayfa ya da "(diğer)" */
export async function kaydet(env, b, yol) {
  const ts = now(), g = dayOf(ts), q = (s, ...a) => env.DB.prepare(s).bind(...a);
  const [[d], [o]] = await Promise.all([all(env, "SELECT istek FROM olcum_gun WHERE gun=?", g), all(env, "SELECT say, tekil_gun FROM olcum_oturum WHERE sid=?", b.sid)]);
  if (d && d.istek >= GUN_SINIR) return "gunluk-sinir"; if (o && o.say >= OTURUM_SINIR) return "oturum-siniri"; if (b.t === "bye" && !o) return "yok";
  const st = [q("INSERT INTO olcum_gun (gun, istek) VALUES (?,1) ON CONFLICT(gun) DO UPDATE SET istek=istek+1", g)];
  if (b.t === "bye") st.push(q("UPDATE olcum_oturum SET son=?, say=say+1 WHERE sid=?", ts, b.sid));
  else {
    const u = b.t === "hit" && Number.isInteger(b.u) && b.u >= 1 && b.u <= 31 && (!o || o.tekil_gun !== g) ? b.u : 0;
    st.push(q("INSERT INTO olcum_oturum (sid, bas, son, tekil_gun) VALUES (?,?,?,?) ON CONFLICT(sid) DO UPDATE SET son=excluded.son, say=say+1, tekil_gun=COALESCE(excluded.tekil_gun, tekil_gun)", b.sid, ts, ts, u ? g : null));
    if (u) st.push(q("INSERT INTO olcum_tekil (gun, ara, n) VALUES (?,?,1) ON CONFLICT(gun, ara) DO UPDATE SET n=n+1", g, u));
    if (b.t === "hit") st.push(q("INSERT INTO olcum_saat (gun, saat, n) VALUES (?,?,1) ON CONFLICT(gun, saat) DO UPDATE SET n=n+1", g, hourOf(ts)), q("INSERT INTO olcum_sayfa (gun, yol, n) VALUES (?,?,1) ON CONFLICT(gun, yol) DO UPDATE SET n=n+1", g, yol));
  }
  await env.DB.batch(st); return "ok";
}
/* Biten oturumları günlük toplama ekler, rastgele numarayı siler (tek işlem: biri olmadan öteki olmaz). 12 saati aşan oturum da kapatılır. */
export async function kapat(env, t = now()) {
  const k = "WHERE son < ? OR bas < ?", a = [t - BOS, t - 12 * 3600e3];
  await env.DB.batch([env.DB.prepare("INSERT INTO olcum_gun (gun, istek, oturum, sure) SELECT date(bas/1000+10800,'unixepoch'), 0, COUNT(*), SUM((son-bas)/1000) FROM olcum_oturum " + k + " GROUP BY 1 ON CONFLICT(gun) DO UPDATE SET oturum=olcum_gun.oturum+excluded.oturum, sure=olcum_gun.sure+excluded.sure").bind(...a), env.DB.prepare("DELETE FROM olcum_oturum " + k).bind(...a)]);
}
/* Bir ziyaretçi pencerede yalnızca ilk geldiği günde sayılır: önceki ziyareti pencerenin başından eskiyse o gün ilk gelişidir. */
export const tekil = (rows, bugun, n) => { const bas = once(bugun, n - 1); return rows.reduce((s, r) => (r.gun < bas || r.gun > bugun ? s : r.ara > Math.round((Date.parse(r.gun) - Date.parse(bas)) / GUN) ? s + r.n : s), 0); };
export const aktif = async (env) => (await all(env, "SELECT COUNT(*) n FROM olcum_oturum WHERE son > ?", now() - AKTIF))[0].n;
export async function ozet(env, gun) {
  const t = dayOf(now()), n = [1, 7, 30].includes(gun) ? gun : 7, b30 = once(t, 29), bn = once(t, n - 1);
  const [ak, tk, gs, sg, ss, sy, top] = await Promise.all([aktif(env), all(env, "SELECT * FROM olcum_tekil WHERE gun >= ?", b30), all(env, "SELECT * FROM olcum_gun WHERE gun >= ? ORDER BY gun", b30), all(env, "SELECT gun, SUM(n) n FROM olcum_saat WHERE gun >= ? GROUP BY gun", b30),
    all(env, "SELECT saat, SUM(n) n FROM olcum_saat WHERE gun >= ? GROUP BY saat", bn), all(env, "SELECT yol k, SUM(n) n FROM olcum_sayfa WHERE gun >= ? GROUP BY yol ORDER BY n DESC LIMIT 25", bn), all(env, "SELECT COALESCE(SUM(n),0) n, MIN(gun) ilk FROM olcum_saat")]);
  const pv = Object.fromEntries(sg.map((r) => [r.gun, r.n])), toplam = (x) => Array.from({ length: x }, (_, i) => pv[once(t, i)] || 0).reduce((a, c) => a + c, 0), kap = gs.filter((r) => r.gun >= bn), ot = kap.reduce((a, r) => a + r.oturum, 0), bu = gs.find((r) => r.gun === t);
  const pt = tk.filter((r) => r.gun >= bn && r.gun <= t), yeni = pt.filter((r) => r.ara === 31).reduce((a, r) => a + r.n, 0);
  return { gun: n, aktif: ak, yeni, donen: tekil(tk, t, n) - Math.min(yeni, tekil(tk, t, n)), tekil: { 1: tekil(tk, t, 1), dun: tekil(tk, once(t, 1), 1), 7: tekil(tk, t, 7), 30: tekil(tk, t, 30) }, goruntuleme: { 1: toplam(1), 7: toplam(7), 30: toplam(30), hepsi: top[0].n }, ilk: top[0].ilk,
    oturum: ot, sure: ot ? Math.round(kap.reduce((a, r) => a + r.sure, 0) / ot) : null, saatler: Array.from({ length: 24 }, (_, h) => (ss.find((r) => r.saat === h) || { n: 0 }).n),
    gunler: Array.from({ length: 30 }, (_, i) => { const g = once(t, 29 - i); return { gun: g, pv: pv[g] || 0, tekil: tekil(tk, g, 1) }; }), sayfalar: sy, sinir: !!(bu && bu.istek >= GUN_SINIR), at: now() };
}
