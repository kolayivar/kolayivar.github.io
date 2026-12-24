/* Veri kaynaklarının gerçek durumu. 10 dakikada bir ölçülür; tahmin ya da örnek değer yazılmaz.
   Sınırlar sitedeki kiv-source.js ile aynıdır: sınırı aşan verinin kartı ziyaretçiye gösterilmez. */
import { now, all, run, sendMail } from "./util.js";
import { admins } from "./auth.js";
import { sys } from "./manage.js";
const M = 60e3, H = 3600e3, T = (x) => Date.parse(x), Z = (x) => T(String(x).replace(" ", "T") + "Z"), maxOf = (a) => (a.length ? Math.max(...a) : NaN);
const each = (txt, re, f) => maxOf([...txt.matchAll(re)].map((m) => f(m[1])).filter(Number.isFinite));
const gd = (x) => T(x.replace(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z?$/, "$1-$2-$3T$4:$5:$6Z"));
/* pub: kaynağın gerçek yayın sıklığı. every: sitenin denetleme aralığı. max: kabul edilen en büyük veri yaşı. at: yayım saatini yanıttan okur (yoksa kaynak saat vermiyor demektir). */
export const SOURCES = [
  { id: "binance", name: "Binance göstergesi", src: "Binance", page: "/", pub: "Anlık", every: "Anlık akış (WebSocket)", max: M, url: "https://data-api.binance.vision/api/v3/ticker/bookTicker?symbol=USDTTRY", need: "bidPrice" },
  { id: "noaa", name: "Uzay havası", src: "NOAA SWPC", page: "/uzay-havasi/", pub: "Dakikada bir", every: "1 dakika", max: 20 * M, url: "https://services.swpc.noaa.gov/json/planetary_k_index_1m.json", n: 90000, need: "kp_index", at: (t) => each(t, /"time_tag":\s*"([^"]+)"/g, Z) },
  { id: "traffic", name: "İstanbul trafiği", src: "İBB trafik servisi", page: "/yol-trafik-durumu/", pub: "5 dakikada bir", every: "1 dakika", max: 20 * M, url: "https://tkmservices.ibb.gov.tr/web/api/TrafficData/v1/TrafficIndexHistory/1/5M", n: 90000, need: "TrafficIndex", at: (t) => each(t, /"TrafficIndexDate":\s*"([^"]+)"/g, (x) => T(x + "+03:00")) },
  { id: "emsc", name: "Depremler (Türkiye)", src: "EMSC: AFAD ve Kandilli ölçümleri", page: "/deprem-takip/", pub: "Ölçüm yayımlandıkça", every: "1 dakika", max: 6 * H, url: "https://www.seismicportal.eu/fdsnws/event/1/query?format=json&orderby=time&limit=40&minlat=35.5&maxlat=42.5&minlon=25.5&maxlon=45", n: 60000, need: "FeatureCollection", at: (t) => each(t, /"lastupdate":\s*"([^"]+)"/g, T), bk: { name: "AFAD dosyası", url: "SITE/data/earthquakes.json", need: "updated_utc" } },
  { id: "eq", name: "Depremler (AFAD dosyası)", src: "AFAD", page: "/deprem-takip/", pub: "Ölçüm yayımlandıkça", every: "GitHub görevi, 10 dakikaya ayarlı ama gecikiyor", max: 30 * M, soft: true, file: "earthquakes.json", wf: "update-earthquakes.yml", bk: { name: "EMSC", url: "https://www.seismicportal.eu/fdsnws/event/1/query?format=json&limit=1", need: "FeatureCollection" } },
  { id: "usgs", name: "Dünya depremleri", src: "USGS", page: "/deprem-takip/", pub: "Dakikada bir", every: "1 dakika", max: 20 * M, url: "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson", need: "FeatureCollection", at: (t) => each(t, /"generated":\s*(\d+)/g, Number) },
  { id: "met", name: "Hava tahmini", src: "MET Norway", page: "/hava-durumu/", pub: "Günde birkaç kez", every: "10 dakika", max: 9 * H, url: "https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=41.01&lon=28.98", need: "timeseries", at: (t) => each(t, /"updated_at":\s*"([^"]+)"/g, T) },
  { id: "fx", name: "Döviz kuru", src: "Avrupa Merkez Bankası (Frankfurter)", page: "/doviz-kuru/", pub: "İş günlerinde bir", every: "15 dakika", max: null, limit: "Yeni kurun çıkması gereken saat", url: "https://api.frankfurter.dev/v1/latest?base=EUR&symbols=TRY", need: "TRY", at: (t) => each(t, /"date":\s*"([^"]+)"/g, (x) => T(x + "T14:00:00Z")), late: (dt) => new Date(dt).toISOString().slice(0, 10) < ecbDay(), wf: "update-fx.yml", bk: { name: "Sitedeki kur dosyası", url: "SITE/data/fx.json", need: "rate_date" } },
  { id: "gold", name: "Altın fiyatları", src: "Darphane verisi", page: "/altin-fiyatlari/", pub: "Günde bir", every: "10 dakika", max: 24 * H, url: "https://raw.githubusercontent.com/kessinc/darphane/main/altin.json", need: "GRAM_ALTIN", at: (t) => each(t, /"son_guncelleme":\s*"([^"]+)"/g, Z), wf: "update-gold.yml", bk: { name: "Sitedeki altın dosyası", url: "SITE/data/gold.json", need: "rate_date" } },
  { id: "news", name: "Gündem", src: "GDELT", page: "/dunya-gundemi/", pub: "Düzensiz", every: "GitHub görevi, 15 dakikaya ayarlı ama gecikiyor", max: 6 * H, file: "news.json", n: 9000, need: "categories", at: (t) => each(t, /"date":\s*"([^"]+)"/g, gd), wf: "update-news.yml" },
  { id: "games", name: "Ücretsiz oyunlar", src: "CheapShark", page: "/ucretsiz-oyunlar/", pub: "Değişken", every: "30 dakika", max: 75 * M, url: "https://www.cheapshark.com/api/1.0/deals?upperPrice=0&pageSize=3", need: "dealID", wf: "update-games.yml", bk: { name: "Sitedeki oyun dosyası", url: "SITE/data/games.json", need: "updated_utc" } },
  { id: "pray", name: "Namaz vakitleri", src: "AlAdhan", page: "/namaz-vakitleri/", pub: "Hesaplanır", every: "6 saat", max: null, limit: "İçinde bulunulan gün", url: "https://api.aladhan.com/v1/timings?latitude=41.01&longitude=28.98&method=13", need: "Fajr" },
  { id: "izbus", name: "İzmir canlı otobüs", src: "ESHOT", page: "/toplu-tasima/", pub: "Anlık", every: "30 saniye", max: 30e3, url: "https://openapi.izmir.bel.tr/api/iztek/duragayaklasanotobusler/10005", need: "[" },
  { id: "izstop", name: "İzmir durak listesi", src: "İzmir BB açık veri", page: "/toplu-tasima/", pub: "Seyrek", every: "GitHub görevi, günde bir", max: 10 * 24 * H, file: "izmir_stops.json", wf: "update-opendata.yml" }
];
/* Avrupa Merkez Bankası: hafta sonu ve TARGET tatillerinde kur yayımlanmaz (kiv-source.js ile aynı takvim). */
function easter(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), h = (19 * a + b - d - Math.floor((b - f + 1) / 3) + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114; return Date.UTC(y, Math.floor(n / 31) - 1, (n % 31) + 1); }
export function ecbDay(t = now()) { const D = 864e5, shut = (d) => { const w = d.getUTCDay(), e = easter(d.getUTCFullYear()); return w === 0 || w === 6 || /^(01-01|05-01|12-25|12-26)$/.test(d.toISOString().slice(5, 10)) || +d === e - 2 * D || +d === e + D; }; const n = new Date(t); let d = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate())); if (shut(d) || n.getUTCHours() < 17) do d = new Date(+d - D); while (shut(d)); return d.toISOString().slice(0, 10); }
const span = (x) => (x < H ? Math.round(x / M) + " dakika" : Math.round(x / H) + " saat");
async function head(res, n) { const rd = res.body.getReader(), dec = new TextDecoder(); let s = ""; while (s.length < n) { const { done, value } = await rd.read(); if (done) break; s += dec.decode(value, { stream: true }); } rd.cancel().catch(() => {}); return s; }
export function readStamp(txt) { const m = txt.match(/"(?:updated_utc|updated)"\s*:\s*"([^"]{10,40})"/); const t = m ? Date.parse(m[1]) : NaN; return Number.isFinite(t) ? t : null; }
async function probe(env, s) {
  const t0 = now();
  try {
    const r = await fetch(s.file ? env.SITE_ORIGIN + "/data/" + s.file + "?m=" + Math.floor(t0 / 60e3) : s.url.replace("SITE", env.SITE_ORIGIN), { headers: { "user-agent": "kolayivar.github.io durum denetimi", accept: "application/json" }, signal: AbortSignal.timeout(9000) });
    if (!r.ok) return { state: "down", err: "HTTP " + r.status, ms: now() - t0 };
    const txt = await head(r, s.n || 6000), ms = now() - t0;
    if (s.need && !txt.includes(s.need)) return { state: "down", err: "Beklenen içerik gelmedi", ms };
    const dt = s.at ? s.at(txt) : s.file ? readStamp(txt) : null;
    if ((s.at || s.file) && !Number.isFinite(dt)) return { state: "down", err: s.file ? "Henüz başarılı güncelleme yok" : "Yayım saati okunamadı", ms };
    if (dt && dt > now() + 10 * M) return { state: "down", err: "Yayım saati ileri tarihli", ms };
    if (dt && (s.late ? s.late(dt) : s.max && now() - dt > s.max)) return { state: "stale", err: s.late ? "Yeni kur henüz gelmedi" : "Veri " + span(now() - dt) + "lik, sınır " + span(s.max), dt, ms };
    return { state: "ok", dt, ms };
  } catch (e) { return { state: "down", err: e && e.name === "TimeoutError" ? "Zaman aşımı (9 sn)" : "Bağlantı kurulamadı", ms: now() - t0 }; }
}
/* AFAD kayıtlarını dakikalık ve herkese açık verir: AFAD tarayıcıdan okunmaya izin vermiyor. Yanıt 60 sn önbellekte durur, AFAD'a en çok dakikada bir istek gider. */
export async function pubQuakes(env) {
  const key = new Request("https://pub.local/eq"), c = typeof caches !== "undefined" && caches.default; let hit = c && (await c.match(key)); if (hit) return hit;
  const iso = (t) => new Date(t).toISOString().slice(0, 19), r = await fetch((env.AFAD_API || "https://servisnet.afad.gov.tr/apigateway/deprem/apiv2/event/filter") + "?start=" + iso(now() - 7 * 24 * H) + "&end=" + iso(now()) + "&minmag=0&limit=500&orderby=timedesc", { headers: { accept: "application/json", "user-agent": "kolayivar.github.io deprem" }, signal: AbortSignal.timeout(9000) });
  if (!r.ok) throw new Error("AFAD " + r.status); const d = await r.json(); if (!Array.isArray(d) || !d.length) throw new Error("AFAD boş yanıt");
  const l = d.map((e) => ({ id: String(e.eventID || ""), time_utc: String(e.date || "").replace(" ", "T"), lat: +e.latitude, lon: +e.longitude, depth_km: +e.depth, mag: +e.magnitude, place: [e.district, e.province].filter(Boolean).join(", ") || String(e.location || "") })).filter((e) => e.time_utc && Number.isFinite(e.mag) && Number.isFinite(e.lat));
  hit = new Response(JSON.stringify({ updated_utc: new Date(now()).toISOString(), turkiye: l }), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=60" } });
  if (c) await c.put(key, hit.clone()); return hit;
}
export async function checkAll(env) {
  const old = Object.fromEntries((await all(env, "SELECT * FROM sources")).map((r) => [r.id, r])), st = [], alerts = [], back = [];
  const res = await Promise.all(SOURCES.map(async (s) => { let r = await probe(env, s); if (r.state === "down" && r.err !== "Henüz başarılı güncelleme yok") r = await probe(env, s); const b = s.bk ? (await probe(env, s.bk)).state : null; return [s, r, b]; }));   // geçici hata için bir yeniden deneme
  for (const [s, r, b] of res) {
    const o = old[s.id] || { state: "", fails: 0, alerted: 0 }, bad = r.state !== "ok", quiet = s.soft || (s.id === "news" && r.state === "stale"), fails = bad ? o.fails + 1 : 0; let alerted = o.alerted;
    if (o.state !== r.state) st.push(env.DB.prepare("INSERT INTO source_log (ts,id,state,msg) VALUES (?,?,?,?)").bind(now(), s.id, r.state, r.err || (o.state ? "Yeniden çalışıyor" : "İlk ölçüm")));
    if (fails >= 2 && !alerted && !quiet) { alerts.push(s.name + " (" + s.src + "): " + r.err); alerted = 1; } if (!bad && alerted) { back.push(s.name); alerted = 0; }
    st.push(env.DB.prepare("INSERT INTO sources (id,state,checked,last_ok,data_time,ms,err,fails,alerted,b_state,last_err,err_ts) VALUES (?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET state=excluded.state, checked=excluded.checked, last_ok=COALESCE(excluded.last_ok, sources.last_ok), data_time=COALESCE(excluded.data_time, sources.data_time), ms=excluded.ms, err=excluded.err, fails=excluded.fails, alerted=excluded.alerted, b_state=excluded.b_state, last_err=COALESCE(excluded.last_err, sources.last_err), err_ts=COALESCE(excluded.err_ts, sources.err_ts)")
      .bind(s.id, r.state, now(), bad ? null : now(), r.dt || null, r.ms, r.err || "", fails, alerted, b, bad ? r.err || "" : null, bad ? now() : null));
  }
  await env.DB.batch(st);
  if ((alerts.length || back.length) && env.RESEND_API_KEY && (await sys(env)).alerts) await sendMail(env, admins(env)[0], alerts.length ? "Kolayı Var: veri kaynağı kesintisi" : "Kolayı Var: kaynak düzeldi", (alerts.length ? "Sorunlu kaynaklar:\n- " + alerts.join("\n- ") + "\n\nSite bu veriler için eski değeri güncelmiş gibi göstermez.\n" : "") + (back.length ? "Düzelen kaynaklar: " + back.join(", ") : ""));
  return { alerts, back };
}
export async function listSources(env) { const m = Object.fromEntries((await all(env, "SELECT * FROM sources")).map((r) => [r.id, r])); return SOURCES.map(({ id, name, src, page, pub, every, limit, file, at, max, bk, wf }) => ({ id, name, src, page, pub, every, limit: limit || (max ? (max < M ? Math.round(max / 1e3) + " saniye" : max === M ? "1 dakika" : max >= 48 * H ? Math.round(max / 24 / H) + " gün" : span(max)) : "—"), stamped: !!(at || file), backup: bk ? bk.name : null, refresh: !!wf, max: max || null, ...(m[id] || { state: "none" }) })); }
export const sourceLog = (env) => all(env, "SELECT * FROM source_log ORDER BY ts DESC LIMIT 100");
