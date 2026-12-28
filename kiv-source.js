/* Kolayı Var: canlı verinin tek güncellik katmanı.
   Kural: güncel ve doğrulanmış veri yoksa kart da yok. Bütün sayfalar veriyi buradan alır.
   - Tarayıcıya açık kaynaklar doğrudan okunur; GitHub görevlerinin yazdığı dosyalar yalnızca süresi geçmemişse kullanılır.
   - Süre, bizim denetim saatimize göre değil verinin KENDİ saatine göre işler. Saati olmayan ya da ileri tarihli veri geçersizdir.
   - Süre dolunca abonelere null gider ve kart gizlenir; veri düzelince kart kendiliğinden geri gelir. */
(function (g) {
  "use strict";
  var EN = document.documentElement.lang === "en", MIN = 6e4, HOUR = 36e5;
  var CITIES = [["Adana",37.00,35.32],["Adıyaman",37.76,38.28],["Afyonkarahisar",38.76,30.54],["Ağrı",39.72,43.05],["Aksaray",38.37,34.03],["Amasya",40.65,35.83],["Ankara",39.93,32.86],["Antalya",36.90,30.70],["Ardahan",41.11,42.70],["Artvin",41.18,41.82],["Aydın",37.85,27.84],["Balıkesir",39.65,27.88],["Bartın",41.64,32.34],["Batman",37.89,41.13],["Bayburt",40.26,40.23],["Bilecik",40.14,29.98],["Bingöl",38.88,40.50],["Bitlis",38.40,42.11],["Bolu",40.74,31.61],["Burdur",37.72,30.29],["Bursa",40.19,29.06],["Çanakkale",40.15,26.41],["Çankırı",40.60,33.62],["Çorum",40.55,34.95],["Denizli",37.78,29.09],["Diyarbakır",37.91,40.23],["Düzce",40.84,31.16],["Edirne",41.68,26.56],["Elazığ",38.68,39.22],["Erzincan",39.75,39.49],["Erzurum",39.90,41.27],["Eskişehir",39.78,30.52],["Gaziantep",37.07,37.38],["Giresun",40.91,38.39],["Gümüşhane",40.46,39.48],["Hakkari",37.58,43.74],["Hatay",36.20,36.16],["Iğdır",39.92,44.04],["Isparta",37.76,30.55],["İstanbul",41.01,28.98],["İzmir",38.42,27.14],["Kahramanmaraş",37.58,36.94],["Karabük",41.20,32.63],["Karaman",37.18,33.22],["Kars",40.60,43.10],["Kastamonu",41.38,33.78],["Kayseri",38.73,35.48],["Kırıkkale",39.85,33.51],["Kırklareli",41.74,27.23],["Kırşehir",39.15,34.16],["Kilis",36.72,37.12],["Kocaeli",40.77,29.92],["Konya",37.87,32.48],["Kütahya",39.42,29.98],["Malatya",38.35,38.31],["Manisa",38.61,27.43],["Mardin",37.31,40.74],["Mersin",36.81,34.64],["Muğla",37.22,28.36],["Muş",38.74,41.49],["Nevşehir",38.62,34.71],["Niğde",37.97,34.68],["Ordu",40.98,37.88],["Osmaniye",37.07,36.25],["Rize",41.02,40.52],["Sakarya",40.76,30.40],["Samsun",41.29,36.33],["Siirt",37.93,41.94],["Sinop",42.03,35.15],["Sivas",39.75,37.02],["Şanlıurfa",37.16,38.79],["Şırnak",37.52,42.46],["Tekirdağ",40.98,27.51],["Tokat",40.31,36.55],["Trabzon",41.00,39.72],["Tunceli",39.11,39.55],["Uşak",38.68,29.41],["Van",38.49,43.38],["Yalova",40.65,29.27],["Yozgat",39.82,34.81],["Zonguldak",41.45,31.79]];
  function city() { var c = "İstanbul"; try { c = JSON.parse(localStorage.getItem("kv_city_v1") || "null") || c; } catch (e) {} return CITIES.filter(function (x) { return x[0] === c; })[0] || CITIES.filter(function (x) { return x[0] === "İstanbul"; })[0]; }
  var ms = function (s) { s = String(s == null ? "" : s).trim().replace(" ", "T"); if (!/[zZ]$|[+-]\d\d:?\d\d$/.test(s)) s += "Z"; return Date.parse(s); };
  var clean = function (s) { return String(s == null ? "" : s).replace(/[<>"]/g, "").trim(); };
  var web = function (u) { return /^https?:\/\/[^\s"'<>]+$/.test(u || "") ? u : ""; };
  function must(x, why) { if (!x) throw new Error(why); return x; }
  /* verinin kendi saatinden bitiş anı: okunamayan, ileri tarihli ya da süresi geçmiş veri reddedilir */
  function until(t, max) { must(t > 0 && t < Date.now() + 10 * MIN, "saat"); must(Date.now() < t + max, "eski"); return t + max; }
  function json(url, mode) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 9000);
    return fetch(url, { signal: c.signal, cache: mode || "no-store" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).finally(function () { clearTimeout(t); });
  }
  /* sırayla dener, ilk geçerli sonucu döndürür */
  function first(fs) { return fs.reduce(function (p, f) { return p.catch(f); }, Promise.reject(new Error("-"))); }
  var ist = function (t) { return new Date(t + 3 * HOUR).toISOString().slice(0, 16).replace("T", " "); };   /* Türkiye sabit UTC+3 */

  /* ---- altın: dakikalık piyasa. İki ayrı altın göstergesi (PAXG ve XAUT, 1 birim = 1 ons) ve dolar/TL okunur; ikisi %1,5'ten fazla ayrışırsa ya da
     dolar, Avrupa Merkez Bankası kurundan %6'dan fazla saparsa veri doğrulanmamış sayılır ve gösterilmez. Sikke değerleri yasal has altın ağırlığından hesaplanır. ---- */
  var ONS = 31.1034768, GK = [["gram", 1, "Gram altın (24 ayar, has)", "Gold, 1 gram (24 carat)"], ["bilezik22", .9166, "22 ayar, 1 gram", "22 carat, 1 gram"], ["ayar18", .75, "18 ayar, 1 gram", "18 carat, 1 gram"], ["ayar14", .585, "14 ayar, 1 gram", "14 carat, 1 gram"], ["ceyrek", 1.754 * .9166, "Çeyrek altın", "Quarter gold coin"], ["yarim", 3.508 * .9166, "Yarım altın", "Half gold coin"], ["tam", 7.016 * .9166, "Tam altın", "Full gold coin"], ["ata", 7.216 * .9166, "Ata (Cumhuriyet) altını", "Ata (Republic) coin"]], ECB = null;
  function gold() { return Promise.all([json("https://data-api.binance.vision/api/v3/ticker/24hr?symbols=" + encodeURIComponent('["PAXGUSDT","XAUTUSDT","USDTTRY"]')), ECB || (ECB = fx().then(function (x) { return 1 / x.v.rates.USD; }).catch(function () { ECB = null; return 0; }))]).then(function (r) {
    var m = {}, eski = Infinity; r[0].forEach(function (x) { m[x.symbol] = x; eski = Math.min(eski, x.closeTime); }); var p = +m.PAXGUSDT.lastPrice, x = +m.XAUTUSDT.lastPrice, t = +m.USDTTRY.lastPrice, e = r[1];
    must(p > 0 && x > 0 && t > 0 && Math.abs(p / x - 1) < .015, "göstergeler uyuşmuyor"); must(!e || Math.abs(t / e - 1) < .06, "dolar uyuşmuyor");
    var g = (p + x) / 2 * t / ONS, d = ((1 + m.PAXGUSDT.priceChangePercent / 100) * (1 + m.USDTTRY.priceChangePercent / 100) - 1) * 100, it = {}; GK.forEach(function (k) { it[k[0]] = { label_tr: k[2], label_en: k[3], value: g * k[1] }; });
    return { exp: until(eski, 10 * MIN), v: { items: it, change: d, ounce: (p + x) / 2, usdtry: t, at: new Date(eski).toISOString(), updated_utc: new Date(eski).toISOString() } }; }); }

  /* ---- döviz: Avrupa Merkez Bankası iş günlerinde bir kez yayımlar. En son yayımlanması gereken gün elde yoksa geçersizdir. ---- */
  function easter(y) { var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), h = (19 * a + b - d - Math.floor((b - f + 1) / 3) + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114; return Date.UTC(y, Math.floor(n / 31) - 1, n % 31 + 1); }
  function closed(d) { var w = d.getUTCDay(), s = d.toISOString().slice(5, 10), e = easter(d.getUTCFullYear()), t = d.getTime(); return w === 0 || w === 6 || /^(01-01|05-01|12-25|12-26)$/.test(s) || t === e - 2 * 864e5 || t === e + 864e5; }
  var DUE = 17;   /* 16.00 Orta Avrupa yayını + yansıma payı, UTC */
  function ecbDay(now) { now = new Date(now || Date.now()); var d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())); if (closed(d) || now.getUTCHours() < DUE) do { d = new Date(d.getTime() - 864e5); } while (closed(d)); return d.toISOString().slice(0, 10); }
  function ecbEnd(day) { var d = new Date(day + "T00:00:00Z"); do { d = new Date(d.getTime() + 864e5); } while (closed(d)); return d.getTime() + DUE * HOUR; }
  function fxOut(rates, history, day) {
    must(/^\d{4}-\d\d-\d\d$/.test(day) && day >= ecbDay() && ms(day + "T00:00:00") < Date.now(), "eski"); ["USD", "EUR", "GBP"].forEach(function (k) { must(rates[k] > 0 && rates[k] < 1, "kur"); });
    return { exp: ecbEnd(day), v: { base: "TRY", rates: rates, history: history, rate_date: day, updated_utc: day + "T14:00:00Z", source_name: "Frankfurter API (" + (EN ? "ECB reference rates" : "ECB referans kurları") + ")", source_name_en: "Frankfurter API (ECB reference rates)", note_tr: "Bu kurlar Avrupa Merkez Bankası referans kurlarına dayanır; bankaların alış/satış fiyatı değildir.", note_en: "These rates are European Central Bank reference rates; they are not bank buy/sell prices." } };
  }
  function fx() { return first([
    function () { return json("https://api.frankfurter.dev/v1/" + new Date(Date.now() - 12 * 864e5).toISOString().slice(0, 10) + "..?base=EUR&symbols=TRY,USD,GBP", "no-cache").then(function (d) {
      var days = Object.keys(d.rates).sort().slice(-7), h = { USD: [], EUR: [], GBP: [] }; days.forEach(function (k) { var r = d.rates[k]; must(r.TRY > 0 && r.USD > 0 && r.GBP > 0, "kur"); h.USD.push({ date: k, value: r.USD / r.TRY }); h.EUR.push({ date: k, value: 1 / r.TRY }); h.GBP.push({ date: k, value: r.GBP / r.TRY }); });
      var l = days.length - 1; return fxOut({ USD: h.USD[l].value, EUR: h.EUR[l].value, GBP: h.GBP[l].value }, h, days[l]); }); },
    function () { return json("/data/fx.json").then(function (d) { return fxOut(d.rates, d.history || {}, d.rate_date); }); }]); }

  /* ---- hava: MET Norway tahmini günde birkaç kez yenilenir ---- */
  function wx() { var c = city(); return json("https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=" + c[1].toFixed(2) + "&lon=" + c[2].toFixed(2), "no-cache").then(function (d) {
    must(c[0] === city()[0], "şehir değişti"); var at = d.properties.meta.updated_at, exp = until(ms(at), 9 * HOUR), ts = d.properties.timeseries.filter(function (x) { return ms(x.time) > Date.now() - HOUR; });
    must(ts.length > 12 && ms(ts[0].time) < Date.now() + HOUR && isFinite(ts[0].data.instant.details.air_temperature), "saat"); d.properties.timeseries = ts; return { exp: Math.min(exp, Date.now() + 45 * MIN), v: { raw: d, ts: ts, city: c[0], at: at } }; }); }

  /* ---- deprem: AFAD dosyası gerçekten tazeyse o; değilse AFAD ve Kandilli ölçümlerini toplayan EMSC doğrudan ---- */
  function near(lat, lon) { var b = null; CITIES.forEach(function (c) { var y = (lat - c[1]) * 111.2, x = (lon - c[2]) * 111.2 * Math.cos(lat * Math.PI / 180), k = Math.sqrt(x * x + y * y); if (!b || k < b[1]) b = [c[0], k]; }); return b; }
  function sum(l, h) { var n = 0, m = null; l.forEach(function (q) { if (ms(q.time_utc) > Date.now() - h * HOUR) { n++; if (m == null || q.mag > m) m = q.mag; } }); return { count: n, max_mag: m == null ? 0 : m }; }
  /* Aynı deprem iki kaynakta da olabilir: 60 saniye, 60 km ve 1 büyüklük içindeki kayıtlar tek sayılır; öndeki liste (AFAD) kazanır. */
  function merge(a, b) { var out = a.slice(); b.forEach(function (q) { var t = ms(q.time_utc); if (!a.some(function (p) { var y = (p.lat - q.lat) * 111.2, x = (p.lon - q.lon) * 111.2 * Math.cos(q.lat * Math.PI / 180); return Math.abs(ms(p.time_utc) - t) < MIN && x * x + y * y < 3600 && Math.abs(p.mag - q.mag) < 1; })) out.push(q); }); return out.sort(function (p, q) { return ms(q.time_utc) - ms(p.time_utc); }); }
  function afad(d) { d.turkiye = d.turkiye.filter(function (q) { return typeof q.mag === "number" && ms(q.time_utc) < Date.now() + 5 * MIN; }).map(function (q) { q.src = "AFAD"; return q; }); must(d.turkiye.length, "boş"); return d; }
  function emsc(h, cap) { return json("https://www.seismicportal.eu/fdsnws/event/1/query?format=json&orderby=time&minlat=35.5&maxlat=42.5&minlon=25.5&maxlon=45&limit=" + cap + "&start=" + new Date(Date.now() - h * HOUR).toISOString().slice(0, 19)).then(function (d) {
    var last = 0, l = d.features.map(function (f) { return f.properties; }).filter(function (p) { last = Math.max(last, ms(p.lastupdate) || 0); return p.evtype === "ke" && /TURKEY|TURKIYE|TÜRKIYE/.test(p.flynn_region) && typeof p.mag === "number" && ms(p.time) < Date.now() + 5 * MIN; })
      .map(function (p) { var c = near(p.lat, p.lon); return { id: p.unid, src: "EMSC", time_utc: p.time, lat: p.lat, lon: p.lon, depth_km: p.depth, mag: p.mag, province: c[0], place: EN ? Math.round(c[1]) + " km from " + c[0] : c[0] + ", il merkezine " + Math.round(c[1]) + " km" }; });
    must(l.length, "boş"); until(last, 6 * HOUR); return { l: l, at: last, capped: d.features.length >= cap }; }); }
  /* Sıra: AFAD (kendi aktarıcımız, 60 sn önbellek) + EMSC birlikte; AFAD yoksa EMSC; ikisi de yoksa tazeyse GitHub dosyası. Hiçbiri güncel değilse liste gösterilmez. */
  var API = "https://kolayivar-admin.mrhmtsz24.workers.dev";
  function eq() { var wide = !!document.getElementById("eq-list"), h = wide ? 168 : 24, cap = wide ? 1500 : 400, no = function () { return null; };
    return Promise.all([json(API + "/pub/eq").then(afad).catch(no), emsc(h, cap).catch(no)]).then(function (r) { return r[0] ? r : json("/data/earthquakes.json").then(afad).catch(no).then(function (d) { return [d, r[1]]; }); }).then(function (r) {
      var f = r[0], e = r[1], t = f ? ms(f.updated_utc) : 0, fresh = t > Date.now() - 30 * MIN && t < Date.now() + 10 * MIN;
      must(fresh || e, "güncel kaynak yok");   /* olmuş deprem kaydı eskimez; listenin güncelliğini ise taze kaynak sağlar */
      var l = merge(f ? f.turkiye : [], e ? e.l : []).filter(function (q) { return ms(q.time_utc) > Date.now() - h * HOUR; }), at = Math.max(fresh ? t : 0, e ? e.at : 0); must(l.length, "boş");
      return { exp: e ? Date.now() + 10 * MIN : t + 30 * MIN, v: { turkiye: l, summary_tr_24h: sum(l, 24), summary_tr_7d: wide ? sum(l, 168) : null, updated_utc: new Date(at).toISOString(), src: fresh ? "AFAD" : "EMSC", src2: fresh && e ? "EMSC" : null, src_url: fresh ? "https://deprem.afad.gov.tr/" : "https://www.seismicportal.eu/", capped: !!(e && e.capped) || !!(!e && f.turkiye.length >= 300) } }; }); }

  /* ---- gündem: dosyanın değil, her başlığın kendi saati denetlenir ---- */
  var nt = function (s) { var m = String(s).match(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z?$/); return m ? Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5], m[6]) : ms(s); };
  /* İki yol birlikte okunur: GitHub görevinin yazdığı dosya ve kendi aktarıcımız (GDELT listesini 15 dakikada bir okur). Biri aksarsa diğeri yeter; ikisinde de her başlık kendi saatine göre elenir. */
  function news() { var no = function () { return null; }; return Promise.all([json("/data/news.json").catch(no), json(API + "/pub/news").catch(no)]).then(function (r) {
    r = r.filter(function (d) { return d && d.categories && ms(d.updated_utc) < Date.now() + 10 * MIN; }); must(r.length, "kaynak yok"); var c = {}, exp = Infinity, keys = {}; r.forEach(function (d) { Object.keys(d.categories).forEach(function (k) { keys[k] = d.categories[k].label || keys[k]; }); });
    Object.keys(keys).forEach(function (k) { var main = /^(turkiye|dunya)$/.test(k), max = main ? 6 * HOUR : 24 * HOUR, seen = {}, say = {}, a = [].concat.apply([], r.map(function (d) { return (d.categories[k] || {}).articles || []; })).filter(function (x) { var t = nt(x.date); return web(x.url) && t > Date.now() - max + 10 * MIN && t < Date.now() + 30 * MIN; })
      .sort(function (p, q) { return nt(q.date) - nt(p.date); }).filter(function (x) { var u = x.url.replace(/[?#].*$/, ""), b = clean(x.title).toLowerCase().replace(/[^0-9a-zçğıöşü]/g, "").slice(0, 45); if (seen[u] || seen[b] || (main && say[x.domain] >= 6)) return false; seen[u] = seen[b] = 1; say[x.domain] = (say[x.domain] || 0) + 1; return true; }).slice(0, 30)
      .map(function (x) { return { title: clean(x.title), url: web(x.url), domain: clean(x.domain), date: x.date, lang: x.lang }; });
      if (a.length >= 3) { c[k] = { label: keys[k], articles: a, count: a.length }; if (main) { exp = Math.min(exp, nt(a[a.length - 1].date) + max); } } });
    must(c.turkiye || c.dunya, "boş"); var d = r[0], out = {}, at = Math.max.apply(null, r.map(function (x) { return ms(x.updated_utc); })); Object.keys(d).forEach(function (k) { out[k] = d[k]; }); out.updated_utc = new Date(at).toISOString(); out.categories = c; return { exp: exp, v: out }; }); }

  /* ---- ücretsiz oyunlar: kampanya hâlâ sürüyor mu diye CheapShark'a doğrudan sorulur ---- */
  function gamesOut(d, t, max) { var f = function (l) { return (l || []).filter(function (x) { return x.title && web(x.dealLink); }); }; d.free_games = f(d.free_games); d.hot_deals = f(d.hot_deals); must(d.free_games.length || d.hot_deals.length, "boş"); return { exp: until(t, max), v: d }; }
  function games() { var B = "https://www.cheapshark.com/api/1.0/deals?pageSize=12&", hot = !!document.getElementById("games-panel"); return first([
    function () { return Promise.all([json(B + "upperPrice=0&sortBy=recent", "default"), json("/data/_stores_cache.json", "default"), hot ? json(B + "sortBy=Deal%20Rating", "default") : []]).then(function (r) {
      var sh = function (d) { return { title: clean(d.title), store: clean(r[1][d.storeID] || ""), salePrice: String(+d.salePrice === 0 ? "0.00" : clean(d.salePrice)), normalPrice: clean(d.normalPrice), savings: Math.round(d.savings * 10) / 10, dealLink: "https://www.cheapshark.com/redirect?dealID=" + String(d.dealID).replace(/[^\w%+=\/.-]/g, "") }; }, now = Date.now();
      return gamesOut({ updated_utc: new Date(now).toISOString(), source_name: "CheapShark API", source_url: "https://www.cheapshark.com/", free_games: r[0].filter(function (d) { return +d.salePrice === 0 && r[1][d.storeID]; }).map(sh).slice(0, 10), hot_deals: r[2].filter(function (d) { return r[1][d.storeID]; }).map(sh).slice(0, 10) }, now, 75 * MIN); }); },
    function () { return json("/data/games.json").then(function (d) { return gamesOut(d, ms(d.updated_utc), 3 * HOUR); }); }]); }

  /* ---- İstanbul trafiği: İBB 5 dakikada bir ölçer ---- */
  function tr() { var U = "https://tkmservices.ibb.gov.tr/web/api/TrafficData/v1/"; return Promise.all([json(U + "TrafficIndexHistory/1/5M"), json(U + "TrafficIndex_Sc1_Cont")]).then(function (r) {
    var ok = function (x) { return typeof x === "number" && x >= 0 && x <= 100; }, h = r[0].map(function (x) { return [x.TrafficIndexDate + "+03:00", x.TrafficIndex]; }).filter(function (x) { return ok(x[1]); }).sort(function (a, b) { return a[0] < b[0] ? -1 : 1; }), n = r[1]; must(h.length > 2 && ok(n.TI) && ok(n.TI_An) && ok(n.TI_Av), "değer");
    var at = h[h.length - 1][0]; return { exp: until(ms(at), 20 * MIN), v: { now: n.TI, an: n.TI_An, av: n.TI_Av, hist: h, at: at } }; }); }

  /* ---- uzay havası: NOAA dakikada bir ölçer ---- */
  function space() { return json("https://services.swpc.noaa.gov/json/planetary_k_index_1m.json").then(function (d) { var x = d[d.length - 1], v = parseFloat(x.estimated_kp != null ? x.estimated_kp : x.kp_index); must(v >= 0 && v <= 9, "kp"); var t = ms(x.time_tag); return { exp: until(t, 20 * MIN), v: { kp: v, at: new Date(t).toISOString() } }; }); }

  /* [okuyucu, denetleme aralığı]: aralık bizim sorma sıklığımızdır; kaynağın yayın sıklığını değiştirmez */
  var AD = { gold: "gold", fx: "fx", wx: "met", games: "games", tr: "traffic", space: "noaa" }, S = { gold: [gold, MIN], fx: [fx, 15 * MIN], wx: [wx, 10 * MIN], eq: [eq, MIN], news: [news, 5 * MIN], games: [games, 30 * MIN], tr: [tr, 3 * MIN], space: [space, MIN] }, R = {};
  function emit(r) { var v = r.v; r.subs.forEach(function (f) { try { f(v, r.at); } catch (e) { if (g.console) console.error("KVSource", e); } }); }
  function load(k) { var r = R[k]; if (r.busy) return; r.busy = true; var n = ++r.seq;
    S[k][0]().then(function (x) { if (n !== r.seq) return; r.fail = 0; r.v = x.v; r.exp = x.exp; r.at = new Date(); r.next = Date.now() + S[k][1]; emit(r); })
      .catch(function () { if (n !== r.seq) return; r.fail++; r.next = Date.now() + Math.min(5 * MIN, r.fail === 1 ? 5e3 : r.fail * 20e3); if (r.fail > 1 || !r.v) { r.v = null; emit(r); } })   /* veri hiç yoksa kart hemen, varsa ikinci aksamada kapanır */
      .finally(function () { if (n === r.seq) r.busy = false; }); }
  function tick() { Object.keys(R).forEach(function (k) { var r = R[k]; if (r.v && Date.now() >= r.exp) { r.v = null; emit(r); r.next = 0; } if (!document.hidden && Date.now() >= r.next) load(k); }); }
  setInterval(tick, 5e3); document.addEventListener("visibilitychange", tick); g.addEventListener("pageshow", tick); g.addEventListener("online", function () { Object.keys(R).forEach(function (k) { R[k].next = 0; }); tick(); });

  /* ---- kart gizleme: ekrandan ve erişilebilirlik ağacından tamamen çıkar; boşalan bölüm de kapanır ---- */
  var CARD = ".bd-c,.today-data-card,.lv-card,.crypto-indicator-box,section.box,.box", GROUP = ".bd-row,.vitrine-grid,.live-grid,.lv-grid";
  function set(e, on) { if (on) e.style.removeProperty("display"); else e.style.setProperty("display", "none", "important"); e.dataset.kvOff = on ? "" : "1"; }
  var isOff = function (e) { return e.dataset.kvOff === "1"; };
  function card(e, on) { if (!e) return; var c = e.closest(CARD) || e; if (isOff(c) === !on) return; set(c, on);
    var p = c.closest(GROUP); if (p) { var kids = [].slice.call(p.children), live = kids.filter(function (x) { return !isOff(x); }); set(p, live.length > 0); p.classList.toggle("kv-part", live.length < kids.length); var w = p.closest(".bd-wrap"); if (w) set(w, live.length > 0); }
    var h = c.closest(".home-live"); if (h) { var any = [].some.call(h.querySelectorAll(".today-data-card,.crypto-indicator-box"), function (x) { return !isOff(x) && x.childElementCount; }); set(h, any); } }
  g.KVSource = { sonuc: function () { var o = { ok: [], no: [] }; Object.keys(R).forEach(function (k) { if (AD[k] && navigator.onLine !== false) { if (R[k].v) o.ok.push(AD[k]); else if (R[k].fail) o.no.push(AD[k]); } }); return o; }, card: card, city: city, cities: CITIES, ecbDay: ecbDay,
    sub: function (k, f) { var r = R[k]; if (!r) { r = R[k] = { subs: [], fail: 0, next: 0, seq: 0, v: null }; } r.subs.push(f); if (r.v) f(r.v, r.at); else if (r.fail) f(null); else load(k); },
    reload: function (k) { var r = R[k]; if (r) { r.v = null; r.busy = false; r.fail = 0; load(k); } } };
})(window);
