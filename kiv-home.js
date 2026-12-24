/* Kolayı Var — ana sayfa: günün panosu, takvim yaprağı, favoriler ve son kullanılanlar.
   Her göstergede kaynak ve zaman yazar; veri alınamazsa sayı yerine durum gösterilir, eskiyse "güncel değil" işaretlenir. */
(function () {
  "use strict";
  var EN = document.documentElement.lang === "en", tx = function (a, b) { return EN ? b : a; }, LOC = EN ? "en-GB" : "tr-TR";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var get = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
  var CITIES = [["Adana",37.00,35.32],["Adıyaman",37.76,38.28],["Afyonkarahisar",38.76,30.54],["Ağrı",39.72,43.05],["Aksaray",38.37,34.03],["Amasya",40.65,35.83],["Ankara",39.93,32.86],["Antalya",36.90,30.70],["Ardahan",41.11,42.70],["Artvin",41.18,41.82],["Aydın",37.85,27.84],["Balıkesir",39.65,27.88],["Bartın",41.64,32.34],["Batman",37.89,41.13],["Bayburt",40.26,40.23],["Bilecik",40.14,29.98],["Bingöl",38.88,40.50],["Bitlis",38.40,42.11],["Bolu",40.74,31.61],["Burdur",37.72,30.29],["Bursa",40.19,29.06],["Çanakkale",40.15,26.41],["Çankırı",40.60,33.62],["Çorum",40.55,34.95],["Denizli",37.78,29.09],["Diyarbakır",37.91,40.23],["Düzce",40.84,31.16],["Edirne",41.68,26.56],["Elazığ",38.68,39.22],["Erzincan",39.75,39.49],["Erzurum",39.90,41.27],["Eskişehir",39.78,30.52],["Gaziantep",37.07,37.38],["Giresun",40.91,38.39],["Gümüşhane",40.46,39.48],["Hakkari",37.58,43.74],["Hatay",36.20,36.16],["Iğdır",39.92,44.04],["Isparta",37.76,30.55],["İstanbul",41.01,28.98],["İzmir",38.42,27.14],["Kahramanmaraş",37.58,36.94],["Karabük",41.20,32.63],["Karaman",37.18,33.22],["Kars",40.60,43.10],["Kastamonu",41.38,33.78],["Kayseri",38.73,35.48],["Kırıkkale",39.85,33.51],["Kırklareli",41.74,27.23],["Kırşehir",39.15,34.16],["Kilis",36.72,37.12],["Kocaeli",40.77,29.92],["Konya",37.87,32.48],["Kütahya",39.42,29.98],["Malatya",38.35,38.31],["Manisa",38.61,27.43],["Mardin",37.31,40.74],["Mersin",36.81,34.64],["Muğla",37.22,28.36],["Muş",38.74,41.49],["Nevşehir",38.62,34.71],["Niğde",37.97,34.68],["Ordu",40.98,37.88],["Osmaniye",37.07,36.25],["Rize",41.02,40.52],["Sakarya",40.76,30.40],["Samsun",41.29,36.33],["Siirt",37.93,41.94],["Sinop",42.03,35.15],["Sivas",39.75,37.02],["Şanlıurfa",37.16,38.79],["Şırnak",37.52,42.46],["Tekirdağ",40.98,27.51],["Tokat",40.31,36.55],["Trabzon",41.00,39.72],["Tunceli",39.11,39.55],["Uşak",38.68,29.41],["Van",38.49,43.38],["Yalova",40.65,29.27],["Yozgat",39.82,34.81],["Zonguldak",41.45,31.79]];
  var HOL = [["2027-01-01", tx("Yılbaşı", "New Year's Day"), 1], ["2027-03-08", tx("Ramazan Bayramı arefesi (yarım gün)", "Eve of Eid al-Fitr (half day)"), 0.5], ["2027-03-09", tx("Ramazan Bayramı 1. gün", "Eid al-Fitr, day 1"), 1], ["2027-03-10", tx("Ramazan Bayramı 2. gün", "Eid al-Fitr, day 2"), 1], ["2027-03-11", tx("Ramazan Bayramı 3. gün", "Eid al-Fitr, day 3"), 1],
    ["2027-04-23", tx("Ulusal Egemenlik ve Çocuk Bayramı", "National Sovereignty and Children's Day"), 1], ["2027-05-01", tx("Emek ve Dayanışma Günü", "Labour and Solidarity Day"), 1], ["2027-05-15", tx("Kurban Bayramı arefesi (yarım gün)", "Eve of Eid al-Adha (half day)"), 0.5],
    ["2027-05-16", tx("Kurban Bayramı 1. gün", "Eid al-Adha, day 1"), 1], ["2027-05-17", tx("Kurban Bayramı 2. gün", "Eid al-Adha, day 2"), 1], ["2027-05-18", tx("Kurban Bayramı 3. gün", "Eid al-Adha, day 3"), 1], ["2027-05-19", tx("Kurban Bayramı 4. gün · Atatürk'ü Anma, Gençlik ve Spor Bayramı", "Eid al-Adha, day 4 · Atatürk Commemoration, Youth and Sports Day"), 1],
    ["2027-07-15", tx("Demokrasi ve Millî Birlik Günü", "Democracy and National Unity Day"), 1], ["2027-08-30", tx("Zafer Bayramı", "Victory Day"), 1], ["2027-10-28", tx("Cumhuriyet Bayramı arefesi (yarım gün)", "Eve of Republic Day (half day)"), 0.5], ["2027-10-29", tx("Cumhuriyet Bayramı", "Republic Day"), 1]];
  var num = function (n, d) { return Number(n).toLocaleString(LOC, { minimumFractionDigits: d, maximumFractionDigits: d }); };
  var clock = function (d) { return new Date(d).toLocaleTimeString(LOC, { hour: "2-digit", minute: "2-digit" }); };
  var when = function (d) { d = new Date(d); var t = new Date(); return d.toDateString() === t.toDateString() ? tx("bugün ", "today ") + clock(d) : d.toLocaleDateString(LOC, { day: "numeric", month: "short" }) + " " + clock(d); };
  function city() { var c = get("kv_city_v1", "İstanbul"); return CITIES.filter(function (x) { return x[0] === c; })[0] || CITIES.filter(function (x) { return x[0] === "İstanbul"; })[0]; }

  /* ---- zaman aşımlı, yeniden denemeli istek ---- */
  function req(url, tries) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 9000);
    return fetch(url, { signal: c.signal, cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).finally(function () { clearTimeout(t); })
      .catch(function (e) { if (tries > 0) return new Promise(function (ok) { setTimeout(ok, 1500 * (3 - tries)); }).then(function () { return req(url, tries - 1); }); throw e; });
  }
  /* ---- hava: pano ve ayrıntı kartı aynı isteği paylaşır ---- */
  var wx = { at: 0, key: "", p: null };
  window.KVHome = {
    city: city,
    weather: function () {
      var c = city(); if (wx.p && wx.key === c[0] && Date.now() - wx.at < 5 * 60e3) return wx.p;
      wx.key = c[0]; wx.at = Date.now();
      wx.p = req("https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=" + c[1].toFixed(2) + "&lon=" + c[2].toFixed(2), 1).catch(function (e) { wx.p = null; throw e; });
      return wx.p;
    }
  };
  function cell(id, big, sub, stamp, state) {
    var el = $("#bd-" + id); if (!el) return;
    el.dataset.state = state || "ok";
    $(".bd-v", el).textContent = big; $(".bd-s", el).textContent = sub || ""; $(".bd-t", el).textContent = (state === "stale" ? tx("Güncel değil · ", "Not current · ") : "") + stamp;
  }
  function fail(id, src) { var el = $("#bd-" + id); if (!el) return;
    if (el.dataset.state === "ok" || el.dataset.state === "stale") { el.dataset.state = "stale"; var t = $(".bd-t", el); if (!/^(Güncel değil|Not current)/.test(t.textContent)) t.textContent = tx("Güncel değil · ", "Not current · ") + t.textContent; return; }
    cell(id, "—", tx("Şu an alınamıyor", "Unavailable right now"), src + tx(" · yeniden denenecek", " · will retry"), "err"); }
  var hours = function (iso) { return (Date.now() - new Date(iso).getTime()) / 36e5; };

  function gold() {
    return req("/data/gold.json", 2).then(function (d) {
      var g = d.items && d.items.gram; if (!g || !d.rate_date) throw 0;
      var ts = d.rate_date.replace(" ", "T") + "+03:00";
      cell("gold", num(g.sell, 2) + " TL", tx("Alış ", "Buy ") + num(g.buy, 2), when(ts), hours(ts) > 36 ? "stale" : "ok");
    }).catch(function () { fail("gold", "Darphane"); });
  }
  function fx() {
    return req("/data/fx.json", 2).then(function (d) {
      if (!d.rates || !d.rates.USD) throw 0;
      /* AMB yalnızca iş günleri yayımlar: 5 günü aşan tarih "güncel değil" sayılır */
      var old = hours(d.rate_date + "T14:00:00Z") > 120, day = new Date(d.rate_date + "T12:00:00Z").toLocaleDateString(LOC, { day: "numeric", month: "short" });
      [["usd", "USD"], ["eur", "EUR"]].forEach(function (p) {
        var h = (d.history && d.history[p[1]]) || [], cur = 1 / d.rates[p[1]], prev = h.filter(function (x) { return x.date < d.rate_date; }).pop(), sub = tx("AMB referans kuru", "ECB reference rate");
        if (prev && prev.value) { var ch = (cur / (1 / prev.value) - 1) * 100; sub = (ch >= 0 ? "+" : "−") + tx("%", "") + num(Math.abs(ch), 2) + tx(" günlük", "% on the day"); }
        cell(p[0], num(cur, 2) + " TL", sub, tx("AMB · ", "ECB · ") + day, old ? "stale" : "ok");
      });
    }).catch(function () { fail("usd", "Frankfurter"); fail("eur", "Frankfurter"); });
  }
  var SY = { clearsky: ["Açık", "Clear"], fair: ["Az bulutlu", "Fair"], partlycloudy: ["Parçalı bulutlu", "Partly cloudy"], cloudy: ["Bulutlu", "Cloudy"], fog: ["Sisli", "Fog"] };
  function sky(c) { c = String(c || "").replace(/_.*/, ""); if (SY[c]) return tx(SY[c][0], SY[c][1]); if (/thunder/.test(c)) return tx("Gök gürültülü", "Thunder"); if (/sleet/.test(c)) return tx("Karla karışık yağmur", "Sleet"); if (/snow/.test(c)) return tx("Kar yağışlı", "Snow"); if (/rain/.test(c)) return tx("Yağmurlu", "Rain"); return ""; }
  function weather() {
    var c = city(), n = $("#bd-wx .bd-n"); if (n) n.textContent = c[0];
    return window.KVHome.weather().then(function (d) {
      var ts = d.properties.timeseries, now = ts.filter(function (x) { return new Date(x.time) <= new Date(Date.now() + 18e5); }).pop() || ts[0], i = now.data.instant.details, n1 = now.data.next_1_hours || now.data.next_6_hours;
      var stamp = d.properties.meta && d.properties.meta.updated_at;
      cell("wx", Math.round(i.air_temperature) + "°", sky(n1 && n1.summary && n1.summary.symbol_code), "MET Norway · " + when(stamp || now.time).replace(/^(bugün|today) /, ""), stamp && hours(stamp) > 12 ? "stale" : "ok");
    }).catch(function () { fail("wx", "MET Norway"); });
  }
  function quake() {
    return req("/data/earthquakes.json", 2).then(function (d) {
      var q = (d.turkiye || [])[0]; if (!q) throw 0;
      var t = q.time_utc; if (!/Z|[+-]\d\d:?\d\d$/.test(t)) t = t.replace(" ", "T") + "Z";
      cell("eq", "M" + num(q.mag, 1), q.place, "AFAD · " + when(d.updated_utc), hours(d.updated_utc) > 12 ? "stale" : "ok");
      $("#bd-eq .bd-s").title = when(t);
    }).catch(function () { fail("eq", "AFAD"); });
  }
  /* ---- takvim yaprağı: sıradaki resmî tatil ---- */
  function nextDay() {
    var el = $("#cal-next"); if (!el) return; var t = new Date(); t.setHours(0, 0, 0, 0);
    var h = HOL.filter(function (x) { return x[2] === 1 && new Date(x[0] + "T00:00:00") >= t; })[0]; if (!h) return;
    var n = Math.round((new Date(h[0] + "T00:00:00") - t) / 864e5), name = h[1].replace(/ 1\. gün|, day 1/, "");
    el.textContent = n === 0 ? tx("Bugün ", "Today: ") + name : EN ? n + (n === 1 ? " day" : " days") + " to " + name : name + ": " + n + " gün";
    el.hidden = false;
  }
  /* ---- senin için ---- */
  var ok = function (u) { return typeof u === "string" && /^\/[a-z0-9\-\/]*$/i.test(u) && (EN ? u.indexOf("/en/") === 0 : u.indexOf("/en/") !== 0); };
  function links(box, list, star) { box.textContent = ""; list.forEach(function (x) { var a = document.createElement("a"); a.href = x.u; if (star) { var s = document.createElement("span"); s.textContent = "★"; s.setAttribute("aria-hidden", "true"); a.appendChild(s); } a.appendChild(document.createTextNode(x.t)); box.appendChild(a); }); }
  function you() {
    var f = (get("kv_favs_v1", []) || []).filter(function (x) { return x && ok(x.u); }).slice(0, 12), r = (get("kv_recent_tools_v1", []) || []).filter(function (x) { return x && ok(x.href); }).slice(0, 6).map(function (x) { return { u: x.href, t: x.title }; });
    if (f.length) { links($("#hs-favs"), f, true); $("#hs-fav-empty").hidden = true; }
    if (r.length) { links($("#hs-recent"), r); $("#hs-recent-empty").hidden = true; }
  }
  document.addEventListener("kv-featured", function (e) {
    var z = $("#kv-featured"); if (!z) return;
    links(z, (e.detail || []).filter(ok).map(function (u) { var a = document.querySelector('.home-categories a[href="' + u + '"], a[href="' + u + '"]'); return { u: u, t: a ? a.textContent.trim() : u.replace(/^\/(en\/)?|\/$/g, "").replace(/-/g, " ") }; }));
    z.parentNode.hidden = !z.children.length;
  });
  /* ---- başlat ve yenile ---- */
  var sel = $("#bd-city");
  if (sel) { CITIES.forEach(function (c) { var o = document.createElement("option"); o.textContent = c[0]; sel.appendChild(o); }); sel.value = city()[0];
    sel.addEventListener("change", function () { try { localStorage.setItem("kv_city_v1", JSON.stringify(sel.value)); } catch (e) {} $("#bd-wx").dataset.state = "load"; weather(); document.dispatchEvent(new Event("kv-city")); }); }
  nextDay(); you();
  var last = 0;
  function all() { last = Date.now(); gold(); fx(); weather(); quake(); }
  /* ilk açılışta önce küçük dosyalar; büyük deprem dosyası sayfa yüklendikten sonra */
  last = Date.now(); gold(); fx(); weather(); if (document.readyState === "complete") quake(); else window.addEventListener("load", function () { setTimeout(quake, 0); }); setInterval(function () { if (!document.hidden) all(); }, 10 * 60e3);
  document.addEventListener("visibilitychange", function () { if (!document.hidden && Date.now() - last > 5 * 60e3) all(); });
  window.addEventListener("online", all);
})();
