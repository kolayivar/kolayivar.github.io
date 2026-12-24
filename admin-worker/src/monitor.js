/* Veri kaynaklarının gerçek durumu. 30 dakikada bir ölçülür; tahmin ya da örnek değer yazılmaz. */
import { now, all, run, sendMail } from "./util.js";
import { admins } from "./auth.js";
import { sys } from "./manage.js";
const H = 3600e3;
/* file: sitedeki veri dosyasının kendi zaman damgası okunur. live: kaynağa doğrudan istek yapılır. max: bu yaştan eski veri "eski" sayılır. */
export const SOURCES = [
  { id: "gold", name: "Altın fiyatları", src: "Darphane verisi", page: "/altin-fiyatlari/", file: "gold.json", max: 26 * H, wf: "update-gold.yml" },
  { id: "fx", name: "Döviz kuru", src: "Frankfurter (AMB)", page: "/doviz-kuru/", file: "fx.json", max: 30 * H, wf: "update-fx.yml", bk: { name: "Frankfurter API", url: "https://api.frankfurter.dev/v1/latest?base=TRY&symbols=USD", need: "USD" } },
  { id: "eq", name: "Depremler", src: "AFAD", page: "/deprem-takip/", file: "earthquakes.json", max: 14 * H, wf: "update-earthquakes.yml", bk: { name: "USGS", url: "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_week.geojson", need: "FeatureCollection" } },
  { id: "news", name: "Dünya gündemi", src: "GDELT", page: "/dunya-gundemi/", file: "news.json", max: 14 * H, wf: "update-news.yml" },
  { id: "games", name: "Ücretsiz oyunlar", src: "CheapShark", page: "/ucretsiz-oyunlar/", file: "games.json", max: 36 * H, wf: "update-games.yml" },
  { id: "izstop", name: "İzmir durak listesi", src: "İzmir BB açık veri", page: "/toplu-tasima/", file: "izmir_stops.json", max: 10 * 24 * H, wf: "update-opendata.yml" },
  { id: "traffic", name: "İstanbul trafiği", src: "İBB trafik servisi", page: "/yol-trafik-durumu/", url: "https://tkmservices.ibb.gov.tr/web/api/TrafficData/v1/TrafficIndex_Sc1_Cont", need: "\"TI\"" },
  { id: "met", name: "Hava durumu", src: "MET Norway", page: "/hava-durumu/", url: "https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=41.01&lon=28.98", need: "timeseries" },
  { id: "pray", name: "Namaz vakitleri", src: "AlAdhan", page: "/namaz-vakitleri/", url: "https://api.aladhan.com/v1/timings?latitude=41.01&longitude=28.98&method=13", need: "Fajr" },
  { id: "izbus", name: "İzmir canlı otobüs", src: "ESHOT", page: "/toplu-tasima/", url: "https://openapi.izmir.bel.tr/api/iztek/duragayaklasanotobusler/10005", need: "[" },
  { id: "noaa", name: "Uzay havası", src: "NOAA SWPC", page: "/uzay-havasi/", url: "https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json", need: "[" },
  { id: "usgs", name: "Dünya depremleri", src: "USGS", page: "/deprem-takip/", url: "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson", need: "FeatureCollection" }
];
async function head(res, n) { const rd = res.body.getReader(), dec = new TextDecoder(); let s = ""; while (s.length < n) { const { done, value } = await rd.read(); if (done) break; s += dec.decode(value, { stream: true }); } rd.cancel().catch(() => {}); return s; }
export function readStamp(txt) { const m = txt.match(/"(?:updated_utc|updated)"\s*:\s*"([^"]{10,40})"/); const t = m ? Date.parse(m[1]) : NaN; return Number.isFinite(t) ? t : null; }
async function probe(env, s) {
  const t0 = now();
  try {
    const r = await fetch(s.file ? env.SITE_ORIGIN + "/data/" + s.file + "?m=" + Math.floor(t0 / 60e3) : s.url, { headers: { "user-agent": "kolayivar.github.io durum denetimi", accept: "application/json" }, signal: AbortSignal.timeout(9000) });
    if (!r.ok) return { state: "down", err: "HTTP " + r.status, ms: now() - t0 };
    const txt = await head(r, 6000), ms = now() - t0;
    if (s.file) { const dt = readStamp(txt); if (!dt) return { state: "down", err: "Henüz başarılı güncelleme yok", ms }; const age = now() - dt; return age > s.max ? { state: "stale", err: "Veri " + Math.round(age / H) + " saatlik (sınır " + Math.round(s.max / H) + ")", dt, ms } : { state: "ok", dt, ms }; }
    return txt.includes(s.need) ? { state: "ok", dt: now(), ms } : { state: "down", err: "Beklenen içerik gelmedi", ms };
  } catch (e) { return { state: "down", err: e && e.name === "TimeoutError" ? "Zaman aşımı (9 sn)" : "Bağlantı kurulamadı", ms: now() - t0 }; }
}
export async function checkAll(env) {
  const old = Object.fromEntries((await all(env, "SELECT * FROM sources")).map((r) => [r.id, r])), st = [], alerts = [], back = [];
  const res = await Promise.all(SOURCES.map(async (s) => { let r = await probe(env, s); if (r.state === "down" && r.err !== "Henüz başarılı güncelleme yok") r = await probe(env, s); const b = s.bk ? (await probe(env, s.bk)).state : null; return [s, r, b]; }));   // geçici hata için bir yeniden deneme
  for (const [s, r, b] of res) {
    const o = old[s.id] || { state: "", fails: 0, alerted: 0 }, bad = r.state !== "ok", fails = bad ? o.fails + 1 : 0; let alerted = o.alerted;
    if (o.state !== r.state) st.push(env.DB.prepare("INSERT INTO source_log (ts,id,state,msg) VALUES (?,?,?,?)").bind(now(), s.id, r.state, r.err || (o.state ? "Yeniden çalışıyor" : "İlk ölçüm")));
    if (fails >= 2 && !alerted) { alerts.push(s.name + " (" + s.src + "): " + r.err); alerted = 1; } if (!bad && alerted) { back.push(s.name); alerted = 0; }
    st.push(env.DB.prepare("INSERT INTO sources (id,state,checked,last_ok,data_time,ms,err,fails,alerted,b_state,last_err,err_ts) VALUES (?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET state=excluded.state, checked=excluded.checked, last_ok=COALESCE(excluded.last_ok, sources.last_ok), data_time=COALESCE(excluded.data_time, sources.data_time), ms=excluded.ms, err=excluded.err, fails=excluded.fails, alerted=excluded.alerted, b_state=excluded.b_state, last_err=COALESCE(excluded.last_err, sources.last_err), err_ts=COALESCE(excluded.err_ts, sources.err_ts)")
      .bind(s.id, r.state, now(), bad ? null : now(), r.dt || null, r.ms, r.err || "", fails, alerted, b, bad ? r.err || "" : null, bad ? now() : null));
  }
  await env.DB.batch(st);
  if ((alerts.length || back.length) && env.RESEND_API_KEY && (await sys(env)).alerts) await sendMail(env, admins(env)[0], alerts.length ? "Kolayı Var: veri kaynağı kesintisi" : "Kolayı Var: kaynak düzeldi", (alerts.length ? "Sorunlu kaynaklar:\n- " + alerts.join("\n- ") + "\n\nSite bu veriler için eski değeri güncelmiş gibi göstermez.\n" : "") + (back.length ? "Düzelen kaynaklar: " + back.join(", ") : ""));
  return { alerts, back };
}
export async function listSources(env) { const m = Object.fromEntries((await all(env, "SELECT * FROM sources")).map((r) => [r.id, r])); return SOURCES.map(({ id, name, src, page, file, max, bk, wf }) => ({ id, name, src, page, backup: bk ? bk.name : null, refresh: !!wf, kind: file ? "Zamanlanmış dosya" : "Doğrudan bağlantı", max: max || null, ...(m[id] || { state: "none" }) })); }
export const sourceLog = (env) => all(env, "SELECT * FROM source_log ORDER BY ts DESC LIMIT 100");
