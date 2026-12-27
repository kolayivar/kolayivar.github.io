/* Gündem başlıklarının ikinci yolu. GitHub, 15 dakikalık haber görevini 3-7 saatte bir çalıştırabiliyor; bu yüzden Worker, GDELT'in
 * herkese açık haber listesini (GAL, her çeyrek saatin 1-2. dakikaları) kendisi okur. Anahtar ve istek sınırı yoktur, GDELT'e atıf şarttır.
 * Bir çalışmada tek dosya okunur; seçim ölçüleri scripts/gdelt_ham.py ile aynıdır. Yayın saati bilinmeyen haber alınmaz. */
import { now, all, run } from "./util.js";
const M = 60e3, H = 3600e3, KOK = "https://data.gdeltproject.org/gdeltv3/gal/", SINIR = 6 * H;
const YAYIN = new Set("sondakika.com haberaktuel.com haberport.com turktime.com haberler.com hurriyet.com.tr ensonhaber.com haber7.com yenisafak.com haberturk.com cnnturk.com ahaber.com t24.com.tr bianet.org trthaber.com denizhaber.com".split(" "));
const EN = new Set("bbc.com bbc.co.uk reuters.com apnews.com theguardian.com aljazeera.com cnn.com cbsnews.com nbcnews.com abcnews.go.com npr.org france24.com dw.com euronews.com news.sky.com independent.co.uk cbc.ca abc.net.au straitstimes.com channelnewsasia.com thehindu.com japantimes.co.jp scmp.com upi.com politico.eu time.com usatoday.com irishtimes.com rte.ie thenationalnews.com arabnews.com rnz.co.nz globalnews.ca".split(" "));
const ILAN = /resm[iî][-_]?ilan|\/ilan(lar)?\/|foto-?galeri|\/galeri|\/video|\/astroloji|\/burc/i, TUR = /\/(live|video|videos|gallery|pictures|podcasts?|opinion|commentisfree|commentary|horoscopes?|crosswords?|sponsored|deals|coupons)\//, DUNYA = /^(world|international|global|asia|europe|africa|middle-?east|americas|us-news|world-news)$/;
const EK = /\s+[-–|]\s+[^-–|]*(haber|gazete|son dakika|\.com|star|türkiye)[^|]*$/i;
const ent = (s) => s.replace(/&(#\d+|#x[\da-f]+|amp|quot|apos|lt|gt|nbsp);/gi, (m, e) => (e[0] === "#" ? String.fromCodePoint(/x/i.test(e[1]) ? parseInt(e.slice(2), 16) : +e.slice(1)) : { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " " }[e.toLowerCase()]));
const damga = (t) => new Date(t).toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
export const dosyaAdi = (t) => damga(t).replace(/\D/g, "").slice(0, 12) + "00";
const AY = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
function adresGunu(url, t) { const m = /\/(20\d\d)[/-](\d\d|[a-z]{3})[/-](\d\d)(?=[/-])/.exec(url.toLowerCase()); if (!m) return false; const ay = AY.indexOf(m[2]) + 1 || +m[2]; return [t, t - 3 * H].some((x) => { const d = new Date(x); return d.getUTCFullYear() === +m[1] && d.getUTCMonth() + 1 === ay && d.getUTCDate() === +m[3]; }); }
/* Liste satırı -> [bölüm, haber] ya da null. Dosyanın dakikasıyla aynı saat, yayıncının saat bildirmediğini gösterir. */
export function satir(a, dosyaT, t = now()) {
  const dom = String(a.domain || "").toLowerCase().replace(/^www\./, ""), url = String(a.url || ""), tr = a.lang === "tr" && (dom.endsWith(".tr") || YAYIN.has(dom)), en = EN.has(dom);
  let s = Date.parse(a.date);
  if (!tr && !en || !/^https?:\/\/[^\s"'<>]+$/.test(url) || (tr ? ILAN : TUR).test(url)) return null;
  if (en && !/^https?:\/\/(www\.)?aljazeera\.com\/news\//.test(url) && !url.split("/").slice(3, -1).slice(0, 4).some((x) => DUNYA.test(x.toLowerCase()))) return null;
  if (!Number.isFinite(s) || Math.floor(s / M) === Math.floor(dosyaT / M)) { if (!adresGunu(url, dosyaT)) return null; s = dosyaT; }   /* saat yoksa yalnızca adresinde o günün tarihi olan haber alınır; saati GDELT'in ilk gördüğü andır */
  if (s < t - SINIR || s > t + 5 * M) return null;
  let b = ent(String(a.title || "")).replace(/\s+/g, " ").trim(); if (tr) while (EK.test(b) && b.replace(EK, "").length >= 20) b = b.replace(EK, "").trim(); else b = b.replace(/\s+[|–-]\s+[^|–-]{2,40}$/, "").trim();
  const harf = [...b].filter((c) => /\p{L}/u.test(c)); if (b.length < 20 || b.split(" ").length < 4 || b.includes("\ufffd") || /[<>]/.test(b) || harf.filter((c) => c !== c.toLowerCase()).length > .7 * harf.length) return null;
  return [tr ? "turkiye" : "dunya", { title: b.slice(0, 220), url, domain: dom, date: damga(s), lang: tr ? "Turkish" : "English" }];
}
const saat = (d) => Date.parse(d.replace(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/, "$1-$2-$3T$4:$5:$6Z"));
/* Yeniden eskiye; aynı adres ya da çok benzeyen başlık bir kez, bir yayıncıdan en çok altı haber. */
export function sec(l, t = now(), n = 30) {
  const out = [], url = new Set(), iz = [], say = {};
  for (const h of l.filter((x) => saat(x.date) > t - SINIR).sort((a, b) => (a.date < b.date ? 1 : -1))) {
    const w = new Set((h.title.toLowerCase().match(/[\p{L}\d]{4,}/gu) || []).map((x) => x.slice(0, 5)));
    if (url.has(h.url) || (say[h.domain] || 0) >= 6 || iz.some((o) => [...w].filter((x) => o.has(x)).length >= .6 * Math.max(1, Math.min(w.size, o.size)))) continue;
    url.add(h.url); iz.push(w); say[h.domain] = (say[h.domain] || 0) + 1; out.push(h); if (out.length >= n) break;
  } return out;
}
/* Akış olarak okunur; yalnızca aranan yayıncıların satırları çözülür (ücretsiz plandaki işlem süresi sınırı için). */
export async function oku(govde, dosyaT, t = now()) {
  const rd = govde.pipeThrough(new DecompressionStream("gzip")).pipeThrough(new TextDecoderStream()).getReader(), out = { turkiye: [], dunya: [] }; let kal = "", n = 0;
  const isle = (s) => { let i = 0; while ((i = s.indexOf('"domain": "', i)) >= 0) {
    const e = s.indexOf('"', i + 11), dom = s.slice(i + 11, e).replace(/^www\./, ""); n++;
    if (dom.endsWith(".tr") || YAYIN.has(dom) || EN.has(dom)) { let b = s.lastIndexOf("\n", i) + 1, z = s.indexOf("\n", i); if (z < 0) z = s.length; try { const r = satir(JSON.parse(s.slice(b, z)), dosyaT, t); if (r) out[r[0]].push(r[1]); } catch { /* bozuk satır atlanır */ } }
    i = e; } };
  for (;;) { const { done, value } = await rd.read(); if (done) break; const s = kal + value, k = s.lastIndexOf("\n"); if (k < 0) { kal = s; continue; } isle(s.slice(0, k)); kal = s.slice(k + 1); }
  isle(kal); return { ...out, satir: n };
}
export async function durumOku(env) { const [r] = await all(env, "SELECT ts, veri FROM haber WHERE k='son'"); if (!r) return null; try { return { ts: r.ts, ...JSON.parse(r.veri) }; } catch { return null; } }
const yaz = (env, d) => run(env, "INSERT INTO haber (k,ts,veri) VALUES ('son',?,?) ON CONFLICT(k) DO UPDATE SET ts=excluded.ts, veri=excluded.veri", d.ts, JSON.stringify({ turkiye: d.turkiye, dunya: d.dunya, okunan: d.okunan }));
export async function topla(env, t = now()) {
  const d = (await durumOku(env)) || { ts: 0, turkiye: [], dunya: [], okunan: [] }, aday = [];
  for (let m = 1; m <= 130 && aday.length < 24; m++) { const x = Math.floor(t / M) * M - m * M, dk = new Date(x).getUTCMinutes() % 15; if ((dk === 1 || dk === 2) && !d.okunan.includes(dosyaAdi(x))) aday.push(x); }
  let hata = null;
  for (const x of aday.slice(0, 6)) {
    let r; try { r = await fetch((env.GDELT_GAL || KOK) + dosyaAdi(x) + ".gal.json.gz", { headers: { "user-agent": "kolayivar.github.io-news-bot/1.0 (+https://kolayivar.github.io/)" }, signal: AbortSignal.timeout(25000) }); } catch (e) { hata = String((e && e.name) || e); continue; }
    if (!r.ok) { if (r.body) await r.body.cancel().catch(() => {}); if (r.status !== 404) hata = "HTTP " + r.status; continue; }
    d.okunan = [dosyaAdi(x), ...d.okunan].slice(0, 40); await yaz(env, d);   /* önce işaretlenir: yarım kalan dosya sonraki çalışmaları kilitlemez */
    const y = await oku(r.body, x, t); d.turkiye = sec([...y.turkiye, ...d.turkiye], t, 40); d.dunya = sec([...y.dunya, ...d.dunya], t, 40); d.ts = t; await yaz(env, d);
    return { dosya: dosyaAdi(x), satir: y.satir, turkiye: d.turkiye.length, dunya: d.dunya.length };
  }
  if (hata) throw new Error("GDELT listesi okunamadı: " + hata); return null;
}
export async function pubHaber(env, t = now()) {
  const d = await durumOku(env); if (!d || !d.ts) throw new Error("Henüz haber toplanmadı");
  const c = (k, ad) => { const a = sec(d[k], t); return { label: ad, articles: a, count: a.length }; };
  return JSON.stringify({ updated_utc: new Date(d.ts).toISOString(), source: { name: "GDELT Project", url: "https://www.gdeltproject.org/" }, categories: { turkiye: c("turkiye", "Türkiye"), dunya: c("dunya", "Dünya") } });
}
