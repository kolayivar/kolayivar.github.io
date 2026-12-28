/* Günlük bakım: süresi dolan kayıtlar silinir, yedek alınır. Her iş ayrıdır; biri bozulursa ötekiler çalışır.
 * 03:00'ten sonra başarana kadar her çalışmada (10 dakikada bir) yeniden denenir. 24 saattir silinemeyen tablo e-postayla bildirilir. */
import { now, all, run, sendMail, clip } from "./util.js";
import { admins } from "./auth.js";
import * as C from "./cms.js";
import { logErr } from "./manage.js";
import { kapat } from "./olcum.js";
import { temizle } from "./temel.js";
import { kapat as zKapat } from "./ziyaret.js";
const G = 864e5;
export const SAKLA = [["live", "ts", G / 24], ["visits", "last", 30 * G], ["hits", "ts", 400 * G], ["audit", "ts", 730 * G], ["source_log", "ts", 180 * G], ["logins", "ts", 30 * G], ["errors", "ts", 60 * G], ["vitals", "ts", 60 * G], ["otp", "exp", 0], ["sessions", "exp", 0], ["ratelimit", "win", 0], ["pk_soru", "exp", 0]];
export const TOPLAM = ["olcum_gun", "olcum_saat", "olcum_sayfa", "olcum_tekil", "temel", "temel_goz", "temel_butce", "z_gun"];   // kişiye bağlı olmayan toplamlar: 400 gün
const son03 = (t) => { const g = Math.floor(t / G) * G; return t >= g ? g : g - G; };   // 00:00 UTC = 03:00 TR
const isler = (env, t) => [["ziyaret toplama", () => zKapat(env, t), true], ["oturum toplama", () => kapat(env, t), true], ["anlık işaret temizliği", () => temizle(env, t), true], ...SAKLA.map(([tb, k, s]) => [tb, () => run(env, `DELETE FROM ${tb} WHERE ${k} < ?`, t - s)]),
  ...TOPLAM.map((tb) => [tb, () => run(env, `DELETE FROM ${tb} WHERE gun < ?`, new Date(t + 3 * 3600e3 - 400 * G).toISOString().slice(0, 10))]),
  ["z_hll", () => run(env, "DELETE FROM z_hll WHERE (donem LIKE 'H%' AND donem < ?) OR (donem LIKE 'A%' AND donem < ?)", "H" + new Date(t - 60 * G).toISOString().slice(0, 10), "A" + new Date(t - 100 * G).toISOString().slice(0, 7))],
  ["revisions", () => run(env, "DELETE FROM revisions WHERE id NOT IN (SELECT id FROM revisions ORDER BY id DESC LIMIT 1000)")], ["yedek", () => C.takeBackup(env, "sistem", "Günlük otomatik")]];
export async function durum(env) { const [r] = await all(env, "SELECT v FROM settings WHERE k='bakim'"); try { return { son: {}, hata: {}, posta: 0, ...JSON.parse(r.v) }; } catch { return { son: {}, hata: {}, posta: 0 }; } }
export async function bakim(env, t = now()) {
  const d = await durum(env), esik = son03(t); let degisti = false;
  for (const [ad, is, surekli] of isler(env, t)) {
    if (!surekli && d.son[ad] >= esik) continue;
    try { await is(); if (!surekli || d.hata[ad] || !(d.son[ad] >= esik)) { d.son[ad] = t; delete d.hata[ad]; degisti = true; } }
    catch (e) { const m = clip(e && e.message || e, 200), h = d.hata[ad]; if (!h) await logErr(env, "zamanlanmış görev", "bakım: " + ad, m); d.hata[ad] = { ilk: h ? h.ilk : t, msg: m }; degisti = true; }
  }
  const gec = Object.entries(d.hata).filter(([, h]) => t - h.ilk >= G);
  if (gec.length && t - d.posta >= G) { const r = await sendMail(env, admins(env)[0], "Kolayı Var: otomatik silme çalışmıyor", "24 saattir tamamlanamayan bakım işleri:\n- " + gec.map(([k, h]) => k + ": " + h.msg).join("\n- ") + "\n\nBu tablolardaki süresi dolmuş kayıtlar silinmemiş olabilir. Panelde Sistem bölümüne bak."); if (r.ok) { d.posta = t; degisti = true; } }
  if (degisti) await C.setS(env, "bakim", d).run(); return d;
}
