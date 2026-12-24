/* Kolayı Var — canlı veri kullanan ve özel davranışlı günlük araçlar.
   Kaynaklar: MET Norway (hava), AlAdhan (namaz vakitleri, Diyanet yöntemi), İzmir Büyükşehir açık veri (otobüs),
   ÖSYM 2027 takvimi ve 2429 sayılı Kanun + Diyanet takvimi (statik, sayfada kaynaklı).
   Her canlı veri: son başarılı güncelleme zamanını gösterir, hata olursa eski veriyi "eski" diye işaretler ve
   artan aralıklarla yeniden dener. Kişisel tercihler yalnızca bu tarayıcıda saklanır. */
(function () {
  "use strict";
  var EN = document.documentElement.lang === "en", tx = function (a, b) { return EN ? b : a; };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var get = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
  var set = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  var pad = function (n) { return String(n).padStart(2, "0"); };
  var hm = function (d) { return pad(d.getHours()) + ":" + pad(d.getMinutes()); };
  var fmtTime = function (ts) { var d = new Date(ts); return d.toLocaleString(EN ? "en-GB" : "tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); };

  /* 81 il merkezi: [ad, enlem, boylam] (hava durumu için yaklaşık merkez koordinatları) */
  var CITIES = [["Adana",37.00,35.32],["Adıyaman",37.76,38.28],["Afyonkarahisar",38.76,30.54],["Ağrı",39.72,43.05],["Aksaray",38.37,34.03],["Amasya",40.65,35.83],["Ankara",39.93,32.86],["Antalya",36.90,30.70],["Ardahan",41.11,42.70],["Artvin",41.18,41.82],["Aydın",37.85,27.84],["Balıkesir",39.65,27.88],["Bartın",41.64,32.34],["Batman",37.89,41.13],["Bayburt",40.26,40.23],["Bilecik",40.14,29.98],["Bingöl",38.88,40.50],["Bitlis",38.40,42.11],["Bolu",40.74,31.61],["Burdur",37.72,30.29],["Bursa",40.19,29.06],["Çanakkale",40.15,26.41],["Çankırı",40.60,33.62],["Çorum",40.55,34.95],["Denizli",37.78,29.09],["Diyarbakır",37.91,40.23],["Düzce",40.84,31.16],["Edirne",41.68,26.56],["Elazığ",38.68,39.22],["Erzincan",39.75,39.49],["Erzurum",39.90,41.27],["Eskişehir",39.78,30.52],["Gaziantep",37.07,37.38],["Giresun",40.91,38.39],["Gümüşhane",40.46,39.48],["Hakkari",37.58,43.74],["Hatay",36.20,36.16],["Iğdır",39.92,44.04],["Isparta",37.76,30.55],["İstanbul",41.01,28.98],["İzmir",38.42,27.14],["Kahramanmaraş",37.58,36.94],["Karabük",41.20,32.63],["Karaman",37.18,33.22],["Kars",40.60,43.10],["Kastamonu",41.38,33.78],["Kayseri",38.73,35.48],["Kırıkkale",39.85,33.51],["Kırklareli",41.74,27.23],["Kırşehir",39.15,34.16],["Kilis",36.72,37.12],["Kocaeli",40.77,29.92],["Konya",37.87,32.48],["Kütahya",39.42,29.98],["Malatya",38.35,38.31],["Manisa",38.61,27.43],["Mardin",37.31,40.74],["Mersin",36.81,34.64],["Muğla",37.22,28.36],["Muş",38.74,41.49],["Nevşehir",38.62,34.71],["Niğde",37.97,34.68],["Ordu",40.98,37.88],["Osmaniye",37.07,36.25],["Rize",41.02,40.52],["Sakarya",40.76,30.40],["Samsun",41.29,36.33],["Siirt",37.93,41.94],["Sinop",42.03,35.15],["Sivas",39.75,37.02],["Şanlıurfa",37.16,38.79],["Şırnak",37.52,42.46],["Tekirdağ",40.98,27.51],["Tokat",40.31,36.55],["Trabzon",41.00,39.72],["Tunceli",39.11,39.55],["Uşak",38.68,29.41],["Van",38.49,43.38],["Yalova",40.65,29.27],["Yozgat",39.82,34.81],["Zonguldak",41.45,31.79]];
  var asciiCity = function (s) { return s.replace(/İ/g, "I").replace(/ı/g, "i").replace(/[Şş]/g, function (c) { return c === "Ş" ? "S" : "s"; }).replace(/[Ğğ]/g, function (c) { return c === "Ğ" ? "G" : "g"; }).replace(/[Üü]/g, function (c) { return c === "Ü" ? "U" : "u"; }).replace(/[Öö]/g, function (c) { return c === "Ö" ? "O" : "o"; }).replace(/[Çç]/g, function (c) { return c === "Ç" ? "C" : "c"; }); };
  var CITY_KEY = "kv_city_v1";
  var city = function () { var c = get(CITY_KEY, "İstanbul"); return CITIES.filter(function (x) { return x[0] === c; })[0] || CITIES[39]; };
  function citySelect(id, onChange) {
    var sel = $("#" + id); if (!sel) return;
    sel.innerHTML = CITIES.map(function (c) { return '<option value="' + c[0] + '"' + (c[0] === city()[0] ? " selected" : "") + ">" + c[0] + "</option>"; }).join("");
    sel.addEventListener("change", function () { set(CITY_KEY, sel.value); onChange(city()); });
  }

  /* ---- Canlı veri yardımcısı: önbellek, tazelik, artan aralıkla yeniden deneme, yedek kaynak ---- */
  function live(opt) {
    /* opt: {key, ttl(ms), fetchers:[fn->Promise], onData(data, meta), onState(state, meta), refresh(ms)} */
    var cache = get(opt.key, null), timer = null, fails = 0;
    function show(data, meta) { opt.onData(data, meta); }
    function run() {
      var i = 0;
      var tryNext = function () {
        if (i >= opt.fetchers.length) return Promise.reject(new Error("all"));
        var f = opt.fetchers[i++];
        return f().catch(function () { return tryNext(); }).then(function (d) { return { d: d, src: i - 1 }; });
      };
      return tryNext().then(function (r) {
        fails = 0; cache = { t: Date.now(), d: r.d, src: r.src }; set(opt.key, cache);
        show(r.d, { fresh: true, t: cache.t, src: r.src });
        schedule(opt.refresh);
      }).catch(function () {
        fails++;
        if (cache) show(cache.d, { fresh: false, t: cache.t, src: cache.src, error: true });
        else opt.onState("error", {});
        schedule(Math.min(opt.refresh, 30000 * Math.pow(2, fails - 1)));
      });
    }
    function schedule(ms) { clearTimeout(timer); timer = setTimeout(function () { if (document.visibilityState === "visible") run(); else schedule(60000); }, ms); }
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible" && cache && Date.now() - cache.t > opt.ttl) run(); });
    if (cache && Date.now() - cache.t < opt.ttl) { show(cache.d, { fresh: true, t: cache.t, src: cache.src, cached: true }); schedule(opt.ttl - (Date.now() - cache.t)); }
    else { if (cache) show(cache.d, { fresh: false, t: cache.t, src: cache.src, loading: true }); run(); }
    return { reload: function () { run(); }, setKey: function (k) { opt.key = k; cache = get(k, null); if (cache && Date.now() - cache.t < opt.ttl) show(cache.d, { fresh: true, t: cache.t, src: cache.src, cached: true }); else run(); } };
  }
  function stamp(el, meta, src) {
    if (!el) return;
    if (meta.loading) { el.innerHTML = tx("Güncelleniyor… Aşağıdaki veri ", "Updating… The data below is from ") + fmtTime(meta.t) + tx(" tarihli.", "."); el.className = "lv-stamp warn"; return; }
    el.className = "lv-stamp" + (meta.fresh ? "" : " warn");
    el.innerHTML = (meta.fresh ? tx("Son güncelleme: ", "Last updated: ") : tx("Bağlantı kurulamadı. Gösterilen veri eski: ", "Could not connect. The data shown is out of date: ")) + fmtTime(meta.t) + " · " + tx("Kaynak: ", "Source: ") + src + (meta.fresh ? "" : tx(" · Otomatik olarak yeniden deneniyor.", " · Retrying automatically."));
  }

  /* ---- Hava (MET Norway) ---- */
  var SYM = { clearsky: ["sun-high", tx("Açık", "Clear")], fair: ["sun-high", tx("Az bulutlu", "Fair")], partlycloudy: ["cloud", tx("Parçalı bulutlu", "Partly cloudy")], cloudy: ["cloud", tx("Bulutlu", "Cloudy")], fog: ["cloud-fog", tx("Sisli", "Fog")],
    lightrain: ["cloud-rain", tx("Hafif yağmur", "Light rain")], rain: ["cloud-rain", tx("Yağmur", "Rain")], heavyrain: ["cloud-rain", tx("Kuvvetli yağmur", "Heavy rain")], lightrainshowers: ["cloud-rain", tx("Hafif sağanak", "Light showers")], rainshowers: ["cloud-rain", tx("Sağanak", "Showers")], heavyrainshowers: ["cloud-storm", tx("Kuvvetli sağanak", "Heavy showers")],
    lightsnow: ["cloud-snow", tx("Hafif kar", "Light snow")], snow: ["cloud-snow", tx("Kar", "Snow")], heavysnow: ["cloud-snow", tx("Yoğun kar", "Heavy snow")], sleet: ["cloud-snow", tx("Karla karışık yağmur", "Sleet")], lightsleet: ["cloud-snow", tx("Hafif sulu kar", "Light sleet")], snowshowers: ["cloud-snow", tx("Kar sağanağı", "Snow showers")],
    rainandthunder: ["cloud-storm", tx("Gök gürültülü yağmur", "Rain and thunder")], heavyrainandthunder: ["cloud-storm", tx("Gök gürültülü kuvvetli yağmur", "Heavy rain and thunder")], rainshowersandthunder: ["cloud-storm", tx("Gök gürültülü sağanak", "Thundery showers")] };
  function sym(code) { var k = String(code || "").replace(/_(day|night|polartwilight)$/, ""); return SYM[k] || ["temperature", k]; }
  function weatherFetcher(c) {
    return function () {
      return fetch("https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=" + c[1].toFixed(2) + "&lon=" + c[2].toFixed(2), { headers: { Accept: "application/json" } })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (j) {
          var ts = j.properties.timeseries, now = Date.now(), cur = ts.filter(function (x) { return new Date(x.time).getTime() >= now - 36e5; })[0] || ts[0];
          var next12 = ts.filter(function (x) { var t = new Date(x.time).getTime(); return t >= now - 36e5 && t <= now + 12 * 36e5; });
          var temps = next12.map(function (x) { return x.data.instant.details.air_temperature; }), rain = 0, maxRainH = 0;
          next12.forEach(function (x) { var p = x.data.next_1_hours && x.data.next_1_hours.details.precipitation_amount || 0; rain += p; maxRainH = Math.max(maxRainH, p); });
          var d = cur.data.instant.details, s1 = (cur.data.next_1_hours || cur.data.next_6_hours || {}).summary || {};
          return { t: d.air_temperature, wind: d.wind_speed, hum: d.relative_humidity, sym: s1.symbol_code, min: Math.min.apply(null, temps), max: Math.max.apply(null, temps), rain12: Math.round(rain * 10) / 10, gust: d.wind_speed_of_gust, uv: d.ultraviolet_index_clear_sky, validAt: cur.time };
        });
    };
  }

  /* ================= 1) Benim Günüm ================= */
  function myDay() {
    var root = $("#myday"); if (!root) return;
    var PREF = "kv_myday_prefs_v1", prefs = get(PREF, { cards: { weather: true, prayer: true, upcoming: true, favs: true, note: true, outfit: true } });
    citySelect("md-city", function (c) { w.setKey("kv_live_wx_" + c[0]); p.setKey("kv_live_pr_" + c[0] + "_" + new Date().toDateString()); });
    var hello = new Date().getHours(); $("#md-hello").textContent = hello < 5 ? tx("İyi geceler", "Good night") : hello < 12 ? tx("Günaydın", "Good morning") : hello < 18 ? tx("İyi günler", "Good afternoon") : tx("İyi akşamlar", "Good evening");
    $("#md-date").textContent = new Date().toLocaleDateString(EN ? "en-GB" : "tr-TR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    /* kart görünürlüğü */
    var box = $("#md-prefs");
    box.innerHTML = Object.keys(prefs.cards).map(function (k) { return '<label><input type="checkbox" data-k="' + k + '"' + (prefs.cards[k] ? " checked" : "") + "> " + { weather: tx("Hava", "Weather"), prayer: tx("Namaz vakti", "Prayer time"), upcoming: tx("Yaklaşanlar", "Coming up"), favs: tx("Favoriler", "Favourites"), note: tx("Günün notu", "Note"), outfit: tx("Ne giysem", "What to wear") }[k] + "</label>"; }).join("");
    var apply = function () { Object.keys(prefs.cards).forEach(function (k) { var c = $('[data-card="' + k + '"]', root); if (c) c.hidden = !prefs.cards[k]; }); };
    box.addEventListener("change", function (e) { prefs.cards[e.target.dataset.k] = e.target.checked; set(PREF, prefs); apply(); }); apply();
    /* hava */
    var w = live({ key: "kv_live_wx_" + city()[0], ttl: 30 * 60e3, refresh: 30 * 60e3, fetchers: [weatherFetcher(city())],
      onData: function (d, m) { var s = sym(d.sym); $("#md-wx").innerHTML = '<div class="md-big"><span class="md-ico" aria-hidden="true"><svg class="i" aria-hidden="true"><use href="/brand/icons.svg?v=1#' + s[0] + '"/></svg>' + "</span><b>" + Math.round(d.t) + "°</b><span>" + esc(s[1]) + "</span></div><p>" + tx("Önümüzdeki 12 saat: ", "Next 12 hours: ") + Math.round(d.min) + "° / " + Math.round(d.max) + "° · " + tx("yağış ", "rain ") + d.rain12 + " mm · " + tx("rüzgâr ", "wind ") + Math.round(d.wind * 3.6) + tx(" km/sa", " km/h") + "</p>"; stamp($("#md-wx-st"), m, "MET Norway"); outfit(d, $("#md-outfit")); },
      onState: function () { $("#md-wx").innerHTML = '<p class="warn">' + tx("Hava durumu şu an alınamıyor. Otomatik yeniden denenecek.", "Weather is unavailable right now. It will retry automatically.") + "</p>"; } });
    /* namaz */
    var p = live({ key: "kv_live_pr_" + city()[0] + "_" + new Date().toDateString(), ttl: 6 * 36e5, refresh: 6 * 36e5, fetchers: [prayerFetcher(function () { return city(); })],
      onData: function (d, m) { renderNext($("#md-prayer"), d); stamp($("#md-pr-st"), m, "AlAdhan · " + tx("Diyanet yöntemi", "Diyanet method")); },
      onState: function () { $("#md-prayer").innerHTML = '<p class="warn">' + tx("Vakitler şu an alınamıyor.", "Times are unavailable right now.") + "</p>"; } });
    setInterval(function () { var c = get("kv_live_pr_" + city()[0] + "_" + new Date().toDateString(), null); if (c) renderNext($("#md-prayer"), c.d); }, 30000);
    /* yaklaşanlar: tüm yaşam araçlarından */
    var up = [];
    if (window.LIFE) Object.keys(LIFE.REG).forEach(function (k) { up = up.concat(LIFE.upcoming(LIFE.REG[k], null, 14)); });
    (get("kv_countdowns_v1", []) || []).forEach(function (c) { if (c && c.date) { var n = LIFE.diffDays(String(c.date).slice(0, 10)); if (n != null && n >= 0 && n <= 14) up.push({ date: String(c.date).slice(0, 10), n: n, title: c.title || c.name || tx("Geri sayım", "Countdown"), app: "geri-sayim" }); } });
    up.sort(function (a, b) { return a.n - b.n; });
    var APPURL = { alisveris: "akilli-alisveris-listesi", fiyat: "fiyat-takip-defteri", butce: "aylik-butce-plani", odeme: "odeme-takvimi", abonelik: "abonelik-takibi", ilac: "ilac-saatleri", sayac: "sayac-fatura-takibi", kariyer: "kariyer-merkezi", mesai: "mesai-vardiya-takvimi", aile: "aile-takvimi", evisleri: "ev-isleri-cizelgesi", stok: "ev-stok-skt-takibi", arac: "arac-bakim-takibi", kargo: "kargo-takip", yakit: "akaryakit-fiyatlari", "geri-sayim": "geri-sayim" };
    $("#md-up").innerHTML = up.length ? '<ul class="md-list">' + up.slice(0, 10).map(function (u) { return '<li class="' + (u.n < 0 ? "late" : u.n <= 1 ? "soon" : "") + '"><a href="' + (EN ? "/en/" : "/") + (APPURL[u.app] || "") + '/"><b>' + esc(u.title) + "</b><span>" + (u.n < 0 ? tx("gecikti · ", "overdue · ") : "") + LIFE.rel(u.date) + "</span></a></li>"; }).join("") + "</ul>"
      : '<p class="note">' + tx("Önümüzdeki 14 günde kayıtlı bir şey yok. Ödeme takvimi, aile takvimi, abonelikler, araç ve stok araçlarına eklediğin tarihler burada toplanır.", "Nothing in the next 14 days. Dates you add to the payment, family, subscription, car and pantry tools appear here.") + "</p>";
    /* favoriler */
    var favs = get("kv_favs_v1", []);
    $("#md-favs").innerHTML = favs.length ? '<div class="md-favs">' + favs.slice(0, 12).map(function (f) { return '<a href="' + esc(f.u) + '">' + esc(f.t) + "</a>"; }).join("") + "</div>" : '<p class="note">' + tx("Henüz favorin yok. Herhangi bir araç sayfasında “Favorilere ekle” düğmesine bas.", "No favourites yet. Press ☆ Add to favourites on any tool page.") + "</p>";
    /* not */
    var note = $("#md-note"); note.value = get("kv_myday_note_v1", ""); note.addEventListener("input", function () { set("kv_myday_note_v1", note.value); });
  }

  /* ================= 2) Namaz vakitleri ================= */
  var PN = [["Fajr", tx("İmsak", "Fajr")], ["Sunrise", tx("Güneş", "Sunrise")], ["Dhuhr", tx("Öğle", "Dhuhr")], ["Asr", tx("İkindi", "Asr")], ["Maghrib", tx("Akşam", "Maghrib")], ["Isha", tx("Yatsı", "Isha")]];
  function prayerFetcher(getCity) {
    return function () {
      var c = getCity();
      var a = function (u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) { if (!j || j.code !== 200) throw new Error("bad"); var t = j.data.timings, o = {}; PN.forEach(function (p) { o[p[0]] = String(t[p[0]]).slice(0, 5); }); o.date = j.data.date.gregorian.date; o.hijri = j.data.date.hijri.day + " " + j.data.date.hijri.month.en + " " + j.data.date.hijri.year; return o; }); };
      /* önce şehir adıyla, olmazsa koordinatla (ikinci yol) */
      return a("https://api.aladhan.com/v1/timingsByCity?city=" + encodeURIComponent(asciiCity(c[0])) + "&country=Turkey&method=13").catch(function () {
        return a("https://api.aladhan.com/v1/timings?latitude=" + c[1] + "&longitude=" + c[2] + "&method=13&timezonestring=Europe/Istanbul");
      });
    };
  }
  function nextPrayer(d) {
    var now = new Date(), nk = hm(now);
    for (var i = 0; i < PN.length; i++) if (d[PN[i][0]] > nk) return { i: i, name: PN[i][1], at: d[PN[i][0]] };
    return { i: 0, name: PN[0][1], at: d.Fajr, tomorrow: true };
  }
  function untilStr(at, tomorrow) { var p = at.split(":"), now = new Date(), t = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (tomorrow ? 1 : 0), +p[0], +p[1]); var m = Math.max(0, Math.round((t - now) / 60000)); return (m >= 60 ? Math.floor(m / 60) + tx(" sa ", " h ") : "") + (m % 60) + tx(" dk", " min"); }
  function renderNext(el, d) { if (!el || !d) return; var n = nextPrayer(d); el.innerHTML = '<div class="md-big"><span class="md-ico" aria-hidden="true"><svg class="i" aria-hidden="true"><use href="/brand/icons.svg?v=1#building-mosque"/></svg></span><b>' + n.at + "</b><span>" + esc(n.name) + (n.tomorrow ? tx(" (yarın)", " (tomorrow)") : "") + "</span></div><p>" + tx("Kalan: ", "In ") + untilStr(n.at, n.tomorrow) + "</p>"; }
  function prayer() {
    var root = $("#prayer"); if (!root) return;
    var notifyOn = get("kv_prayer_notify_v1", false), notified = {};
    citySelect("pr-city", function (c) { lv.setKey("kv_live_pr_" + c[0] + "_" + new Date().toDateString()); month(); });
    var lv = live({ key: "kv_live_pr_" + city()[0] + "_" + new Date().toDateString(), ttl: 6 * 36e5, refresh: 6 * 36e5, fetchers: [prayerFetcher(city)],
      onData: function (d, m) { draw(d); stamp($("#pr-stamp"), m, "AlAdhan API · " + tx("Diyanet İşleri Başkanlığı hesaplama yöntemi", "Diyanet calculation method")); },
      onState: function () { $("#pr-today").innerHTML = '<p class="warn">' + tx("Vakitler şu an alınamıyor. İnternet bağlantını kontrol et; sayfa otomatik olarak yeniden deneyecek.", "Prayer times are unavailable. Check your connection; the page will retry automatically.") + "</p>"; } });
    var cur = null;
    function draw(d) {
      cur = d; var n = nextPrayer(d);
      $("#pr-today").innerHTML = '<div class="pr-next"><span>' + tx("Sıradaki vakit", "Next") + "</span><b>" + esc(n.name) + " · " + n.at + "</b><em>" + untilStr(n.at, n.tomorrow) + tx(" kaldı", " left") + "</em></div>" +
        '<ol class="pr-times">' + PN.map(function (p, i) { return '<li class="' + (i === n.i && !n.tomorrow ? "on" : "") + '"><span>' + p[1] + "</span><b>" + d[p[0]] + "</b></li>"; }).join("") + "</ol>" +
        '<p class="note">' + esc(d.date) + " · " + tx("Hicri: ", "Hijri: ") + esc(d.hijri) + "</p>";
    }
    setInterval(function () {
      if (!cur) return; draw(cur);
      if (notifyOn && "Notification" in window && Notification.permission === "granted") { var n = nextPrayer(cur), left = untilStr(n.at, n.tomorrow); var mins = (function () { var p = n.at.split(":"), now = new Date(); return (+p[0] * 60 + +p[1]) - (now.getHours() * 60 + now.getMinutes()); })(); if (mins === 10 && !notified[n.at]) { notified[n.at] = 1; try { new Notification(tx("10 dakika sonra ", "In 10 minutes: ") + n.name, { body: city()[0] + " · " + n.at }); } catch (e) {} } }
    }, 30000);
    var nb = $("#pr-notify");
    if (nb) { nb.checked = notifyOn; nb.addEventListener("change", function () { notifyOn = nb.checked; set("kv_prayer_notify_v1", notifyOn); if (notifyOn && "Notification" in window && Notification.permission !== "granted") Notification.requestPermission(); }); }
    function month() {
      var c = city(), now = new Date(), key = "kv_live_prm_" + c[0] + "_" + now.getFullYear() + "_" + (now.getMonth() + 1), cached = get(key, null), out = $("#pr-month");
      var draw2 = function (rows) { out.innerHTML = '<table class="pr-tab"><thead><tr><th>' + tx("Gün", "Day") + "</th>" + PN.map(function (p) { return "<th>" + p[1] + "</th>"; }).join("") + "</tr></thead><tbody>" + rows.map(function (r) { var isT = +r.d === now.getDate(); return "<tr" + (isT ? ' class="on"' : "") + "><td>" + r.d + "</td>" + PN.map(function (p) { return "<td>" + r[p[0]] + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>"; };
      if (cached) { draw2(cached); return; }
      out.innerHTML = '<p class="note">' + tx("Aylık takvim yükleniyor…", "Loading the monthly calendar…") + "</p>";
      fetch("https://api.aladhan.com/v1/calendarByCity/" + now.getFullYear() + "/" + (now.getMonth() + 1) + "?city=" + encodeURIComponent(asciiCity(c[0])) + "&country=Turkey&method=13")
        .then(function (r) { return r.json(); }).then(function (j) { var rows = j.data.map(function (x) { var o = { d: x.date.gregorian.day }; PN.forEach(function (p) { o[p[0]] = String(x.timings[p[0]]).slice(0, 5); }); return o; }); set(key, rows); draw2(rows); })
        .catch(function () { out.innerHTML = '<p class="warn">' + tx("Aylık takvim alınamadı. Sayfayı daha sonra yeniden açtığında otomatik denenecek.", "The monthly calendar could not be loaded. It will retry when you reopen the page.") + "</p>"; });
    }
    month();
  }

  /* ================= 3) Hava durumuna göre giyim ================= */
  function outfit(d, el) {
    if (!el || !d) return;
    var feels = d.t - (d.wind > 5 ? (d.wind - 5) * 0.7 : 0), s = String(d.sym || ""), wet = /rain|sleet|shower|thunder/.test(s) || d.rain12 >= 1, snow = /snow/.test(s);
    var layers;
    if (feels <= 0) layers = [tx("Termal içlik", "Thermal base layer"), tx("Kalın kazak ya da polar", "Thick jumper or fleece"), tx("Uzun, kalın mont", "Long warm coat"), tx("Bere, atkı, eldiven", "Hat, scarf and gloves"), tx("Kalın çorap ve bot", "Warm socks and boots")];
    else if (feels <= 7) layers = [tx("Uzun kollu tişört", "Long-sleeve top"), tx("Kazak", "Jumper"), tx("Mont ya da kaban", "Coat or jacket"), tx("Atkı", "Scarf"), tx("Kapalı ayakkabı", "Closed shoes")];
    else if (feels <= 14) layers = [tx("Uzun kollu tişört ya da gömlek", "Long-sleeve top or shirt"), tx("İnce kazak ya da hırka", "Light jumper or cardigan"), tx("Hafif ceket", "Light jacket"), tx("Kot ya da kumaş pantolon", "Jeans or trousers")];
    else if (feels <= 20) layers = [tx("Tişört ya da gömlek", "T-shirt or shirt"), tx("Yanına ince hırka", "A light cardigan to carry"), tx("Pantolon", "Trousers")];
    else if (feels <= 27) layers = [tx("Tişört", "T-shirt"), tx("İnce pantolon ya da etek", "Light trousers or skirt"), tx("Nefes alan ayakkabı", "Breathable shoes")];
    else layers = [tx("İnce, açık renkli, keten/pamuk giysi", "Light, pale linen or cotton clothes"), tx("Şort ya da ince etek", "Shorts or a light skirt"), tx("Şapka ve güneş gözlüğü", "Hat and sunglasses"), tx("Su şişesi", "A water bottle")];
    var extra = [];
    if (wet) extra.push(tx("Şemsiye ya da su geçirmez mont al; yağış bekleniyor (" + d.rain12 + " mm / 12 sa).", "Take an umbrella or waterproof; rain is expected (" + d.rain12 + " mm / 12 h)."));
    if (snow) extra.push(tx("Kar var: kaymayan tabanlı ayakkabı giy.", "Snow: wear shoes with a good grip."));
    if (d.wind >= 8) extra.push(tx("Rüzgâr kuvvetli (" + Math.round(d.wind * 3.6) + " km/sa): rüzgâr kesen bir katman iyi olur.", "Strong wind (" + Math.round(d.wind * 3.6) + " km/h): a windproof layer helps."));
    if (d.max - d.min >= 8) extra.push(tx("Gün içinde sıcaklık " + Math.round(d.min) + "° ile " + Math.round(d.max) + "° arasında değişiyor: kat kat giyin.", "Temperature ranges from " + Math.round(d.min) + "° to " + Math.round(d.max) + "° today: dress in layers."));
    if (d.uv != null && d.uv >= 6) extra.push(tx("UV yüksek (" + Math.round(d.uv) + "): güneş kremi ve şapka.", "High UV (" + Math.round(d.uv) + "): sunscreen and a hat."));
    el.innerHTML = '<p class="of-feel">' + tx("Hissedilen yaklaşık ", "Feels like about ") + Math.round(feels) + "°</p><ul class=\"of-list\">" + layers.map(function (l) { return "<li>" + esc(l) + "</li>"; }).join("") + "</ul>" + (extra.length ? '<ul class="of-extra">' + extra.map(function (l) { return "<li>" + esc(l) + "</li>"; }).join("") + "</ul>" : "");
  }
  function wearPage() {
    var root = $("#wear"); if (!root) return;
    var ev = $("#wr-event"); var EV = get("kv_wear_event_v1", "gunluk"); if (ev) { ev.value = EV; ev.addEventListener("change", function () { set("kv_wear_event_v1", ev.value); if (last) paint(last.d, last.m); }); }
    var last = null;
    citySelect("wr-city", function (c) { lv.setKey("kv_live_wx_" + c[0]); });
    var paint = function (d, m) {
      last = { d: d, m: m }; var s = sym(d.sym);
      $("#wr-now").innerHTML = '<div class="md-big"><span class="md-ico" aria-hidden="true"><svg class="i" aria-hidden="true"><use href="/brand/icons.svg?v=1#' + s[0] + '"/></svg>' + "</span><b>" + Math.round(d.t) + "°</b><span>" + esc(s[1]) + "</span></div><p>" + tx("12 saat içinde ", "Next 12 h: ") + Math.round(d.min) + "°–" + Math.round(d.max) + "° · " + tx("yağış ", "rain ") + d.rain12 + " mm · " + tx("rüzgâr ", "wind ") + Math.round(d.wind * 3.6) + tx(" km/sa", " km/h") + "</p>";
      outfit(d, $("#wr-out"));
      var tips = { gunluk: tx("Rahat ve kat kat: tişört üstüne çıkarılabilir bir katman en esnek seçenek.", "Comfortable and layered: a removable layer over a T-shirt is the most flexible."), is: tx("İş için: düz renk gömlek ya da bluz, kumaş pantolon; serinse blazer ya da ince kazak.", "For work: a plain shirt or blouse with trousers; add a blazer or light jumper if cool."),
        spor: tx("Spor için: ter atan sentetik tişört; soğuksa ince termal ve rüzgârlık, pamuktan kaçın.", "For exercise: a wicking synthetic top; in cold weather a thin thermal and windbreaker; avoid cotton."), ozel: tx("Özel gün için: hava serinse kombinin üstüne şık bir kaban ya da trençkot planla; yağış varsa ayakkabıyı ona göre seç.", "For a special occasion: plan a smart coat or trench if it is cool; choose shoes for the rain if needed."),
        gezi: tx("Gezi için: rahat yürüyüş ayakkabısı, katlanabilir yağmurluk ve küçük bir sırt çantası.", "For a day out: comfy walking shoes, a packable rain jacket and a small backpack.") };
      $("#wr-tip").textContent = tips[(ev && ev.value) || "gunluk"];
      stamp($("#wr-stamp"), m, "MET Norway (CC BY 4.0)");
    };
    var lv = live({ key: "kv_live_wx_" + city()[0], ttl: 30 * 60e3, refresh: 30 * 60e3, fetchers: [function () { return weatherFetcher(city())(); }], onData: paint,
      onState: function () { $("#wr-now").innerHTML = '<p class="warn">' + tx("Hava verisi şu an alınamıyor; otomatik yeniden denenecek.", "Weather is unavailable; retrying automatically.") + "</p>"; } });
  }

  /* ================= 4) Resmî tatiller ve köprü günleri 2027 ================= */
  /* Kaynak: 2429 sayılı Kanun; dini bayramlar Diyanet İşleri Başkanlığı 2027 takvimi. Arefe günleri 13.00'ten sonra tatildir. */
  var HOL = [["2027-01-01", tx("Yılbaşı", "New Year's Day"), 1], ["2027-03-08", tx("Ramazan Bayramı arefesi (yarım gün)", "Eve of Eid al-Fitr (half day)"), 0.5], ["2027-03-09", tx("Ramazan Bayramı 1. gün", "Eid al-Fitr, day 1"), 1], ["2027-03-10", tx("Ramazan Bayramı 2. gün", "Eid al-Fitr, day 2"), 1], ["2027-03-11", tx("Ramazan Bayramı 3. gün", "Eid al-Fitr, day 3"), 1],
    ["2027-04-23", tx("Ulusal Egemenlik ve Çocuk Bayramı", "National Sovereignty and Children's Day"), 1], ["2027-05-01", tx("Emek ve Dayanışma Günü", "Labour and Solidarity Day"), 1], ["2027-05-15", tx("Kurban Bayramı arefesi (yarım gün)", "Eve of Eid al-Adha (half day)"), 0.5],
    ["2027-05-16", tx("Kurban Bayramı 1. gün", "Eid al-Adha, day 1"), 1], ["2027-05-17", tx("Kurban Bayramı 2. gün", "Eid al-Adha, day 2"), 1], ["2027-05-18", tx("Kurban Bayramı 3. gün", "Eid al-Adha, day 3"), 1], ["2027-05-19", tx("Kurban Bayramı 4. gün · Atatürk'ü Anma, Gençlik ve Spor Bayramı", "Eid al-Adha, day 4 · Atatürk Commemoration, Youth and Sports Day"), 1],
    ["2027-07-15", tx("Demokrasi ve Millî Birlik Günü", "Democracy and National Unity Day"), 1], ["2027-08-30", tx("Zafer Bayramı", "Victory Day"), 1], ["2027-10-28", tx("Cumhuriyet Bayramı arefesi (yarım gün)", "Eve of Republic Day (half day)"), 0.5], ["2027-10-29", tx("Cumhuriyet Bayramı", "Republic Day"), 1]];
  function holidays() {
    var root = $("#holidays"); if (!root) return;
    var D = function (s) { var p = s.split("-"); return new Date(+p[0], p[1] - 1, +p[2]); }, today = new Date(); today.setHours(0, 0, 0, 0);
    var isOff = function (d) { var k = d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()), h = HOL.filter(function (x) { return x[0] === k; })[0]; return d.getDay() === 0 || d.getDay() === 6 || (h && h[2] === 1); };
    var wd = function (d) { return d.toLocaleDateString(EN ? "en-GB" : "tr-TR", { weekday: "long" }); };
    var fd = function (d) { return d.toLocaleDateString(EN ? "en-GB" : "tr-TR", { day: "numeric", month: "long" }); };
    var next = HOL.filter(function (h) { return D(h[0]) >= today; })[0];
    $("#hd-next").innerHTML = next ? '<div class="pr-next"><span>' + tx("Sıradaki tatil", "Next holiday") + "</span><b>" + esc(next[1]) + "</b><em>" + fd(D(next[0])) + " " + wd(D(next[0])) + " · " + Math.round((D(next[0]) - today) / 864e5) + tx(" gün kaldı", " days to go") + "</em></div>" : "";
    $("#hd-list").innerHTML = HOL.map(function (h) { var d = D(h[0]), past = d < today, we = d.getDay() === 0 || d.getDay() === 6; return '<tr class="' + (past ? "past" : "") + '"><td>' + fd(d) + "</td><td>" + wd(d) + "</td><td>" + esc(h[1]) + (we ? ' <span class="tag">' + tx("hafta sonu", "weekend") + "</span>" : "") + "</td></tr>"; }).join("");
    /* köprü: tatil bloklarının arasında kalan 1–2 iş günü (yıllık izinle uzun tatil) */
    var bridges = [], start = new Date(2027, 0, 1), end = new Date(2027, 11, 31);
    for (var d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      if (isOff(d)) continue;
      /* ardışık iş günü bloğu */
      var s = new Date(d), e = new Date(d), n = 0; while (!isOff(e) && n < 3) { e.setDate(e.getDate() + 1); n++; }
      if (n <= 2) {
        var before = new Date(s); before.setDate(before.getDate() - 1); var after = new Date(e);
        var hasHol = function (x) { var k = x.getFullYear() + "-" + pad(x.getMonth() + 1) + "-" + pad(x.getDate()); return HOL.some(function (h) { return h[0] === k; }); };
        if (isOff(before) && isOff(after) && (hasHol(before) || hasHol(after) || hasHol(new Date(before.getTime() - 864e5)) || hasHol(new Date(after.getTime() + 864e5)))) {
          var a = new Date(before), b = new Date(after); while (isOff(new Date(a.getTime() - 864e5))) a.setDate(a.getDate() - 1); while (isOff(new Date(b.getTime() + 864e5))) b.setDate(b.getDate() + 1);
          var total = Math.round((b - a) / 864e5) + 1; bridges.push({ from: new Date(s), days: n, a: new Date(a), b: new Date(b), total: total });
        }
      }
      d = new Date(e); d.setDate(d.getDate() - 1);
    }
    $("#hd-bridge").innerHTML = bridges.filter(function (b) { return b.b >= today; }).map(function (b) { return "<li><b>" + b.days + tx(" gün izin", " day(s) off") + "</b> (" + fd(b.from) + (b.days > 1 ? " +" + (b.days - 1) : "") + ") → " + tx("toplam ", "total ") + b.total + tx(" gün tatil: ", " days off: ") + fd(b.a) + " – " + fd(b.b) + "</li>"; }).join("") || "<li>" + tx("Bu yıl için kalan köprü fırsatı yok.", "No bridge opportunities left this year.") + "</li>";
    var ib = $("#hd-ics"); if (ib) ib.addEventListener("click", function () { if (!window.LIFE) return; LIFE.dl("resmi-tatiller-2027.ics", LIFE.ics(HOL.map(function (h, i) { return { date: h[0], title: h[1], uid: "hol" + i }; }), "tatil"), "text/calendar"); });
  }

  /* ================= 5) Sınav ve başvuru takvimi 2027 (ÖSYM, 28 Ekim 2026 tarihli takvim) ================= */
  var EXAMS = [["MEB-EKYS", "2027-02-21", "2027-01-06", "2027-01-13", "2027-03-19", "meb"], ["YÖKDİL/1", "2027-02-28", "2027-01-12", "2027-01-20", "2027-03-26", "dil"], ["MSÜ", "2027-03-20", "2027-01-13", "2027-02-10", "2027-04-15", "lise"],
    ["TUS 1. Dönem", "2027-03-27", "2027-02-02", "2027-02-10", "2027-04-22", "saglik"], ["YDS/1", "2027-03-28", "2027-02-03", "2027-02-11", "2027-04-21", "dil"], ["TR-YÖS/1", "2027-04-11", "2027-01-14", "2027-02-03", "2027-05-06", "lise"],
    ["ALES/1", "2027-04-18", "2027-02-24", "2027-03-04", "2027-05-07", "lisans"], ["HMGS/1", "2027-04-25", "2027-03-05", "2027-03-17", "2027-05-14", "lisans"], ["YDUS", "2027-05-02", "2027-03-17", "2027-03-25", "2027-06-04", "saglik"],
    ["MEB-AGS", "2027-05-08", "2027-03-19", "2027-03-29", "2027-06-11", "meb"], ["MEB-ÖABT", "2027-05-09", "2027-03-19", "2027-03-29", "2027-06-11", "meb"], ["YKS (TYT)", "2027-06-19", "2027-02-04", "2027-03-02", "2027-07-21", "lise"],
    ["YKS (AYT, YDT)", "2027-06-20", "2027-02-04", "2027-03-02", "2027-07-21", "lise"], ["ALES/2", "2027-07-11", "2027-05-25", "2027-06-02", "2027-07-30", "lisans"], ["DGS", "2027-07-18", "2027-05-26", "2027-06-03", "2027-08-12", "onlisans"],
    ["ÖZYES", "2027-07-21", "2027-06-01", "2027-06-10", "2027-08-18", "lise"], ["YÖKDİL/2", "2027-07-25", "2027-06-08", "2027-06-16", "2027-08-13", "dil"], ["TUS 2. Dönem", "2027-08-22", "2027-07-05", "2027-07-13", "2027-09-16", "saglik"],
    ["KPSS A Grubu GY-GK", "2027-09-12", "2027-07-08", "2027-07-19", "2027-10-13", "lisans"], ["KPSS Alan Bilgisi 1. gün", "2027-09-18", "2027-07-08", "2027-07-19", "2027-10-13", "lisans"], ["KPSS Alan Bilgisi 2. gün", "2027-09-19", "2027-07-08", "2027-07-19", "2027-10-13", "lisans"],
    ["HMGS/2", "2027-09-26", "2027-08-10", "2027-08-18", "2027-10-20", "lisans"], ["İYÖS", "2027-09-26", "2027-08-10", "2027-08-18", "2027-10-20", "lisans"], ["TR-YÖS/2", "2027-10-10", "2027-07-07", "2027-08-02", "2027-11-04", "lise"],
    ["DUS", "2027-10-24", "2027-09-07", "2027-09-15", "2027-11-18", "saglik"], ["EUS", "2027-11-06", "2027-09-22", "2027-09-30", "2027-11-25", "saglik"], ["YDS/2", "2027-11-21", "2027-10-05", "2027-10-13", "2027-12-10", "dil"], ["ALES/3", "2027-11-28", "2027-10-12", "2027-10-20", "2027-12-17", "lisans"]];
  var EXG = { lise: tx("Lise ve üniversiteye giriş", "University entrance"), onlisans: tx("Ön lisans", "Associate degree"), lisans: tx("Lisans ve kamu", "Graduate and public sector"), dil: tx("Yabancı dil", "Language"), meb: tx("Öğretmenlik (MEB)", "Teaching (MEB)"), saglik: tx("Sağlıkta uzmanlık", "Medical specialty") };
  function exams() {
    var root = $("#exams"); if (!root) return;
    var today = new Date(); today.setHours(0, 0, 0, 0); var D = function (s) { var p = s.split("-"); return new Date(+p[0], p[1] - 1, +p[2]); };
    var fd = function (s) { return D(s).toLocaleDateString(EN ? "en-GB" : "tr-TR", { day: "numeric", month: "short" }); };
    var dd = function (s) { return Math.round((D(s) - today) / 864e5); };
    var MY = "kv_exams_mine_v1", mine = get(MY, []), grp = "";
    var chips = $("#ex-chips"); chips.innerHTML = '<button type="button" class="lf-chip" data-g="" aria-pressed="true">' + tx("Tümü", "All") + "</button>" + Object.keys(EXG).map(function (k) { return '<button type="button" class="lf-chip" data-g="' + k + '" aria-pressed="false">' + EXG[k] + "</button>"; }).join("") + '<button type="button" class="lf-chip" data-g="mine" aria-pressed="false">★ ' + tx("Takip ettiklerim", "My exams") + "</button>";
    function draw() {
      var rows = EXAMS.filter(function (e) { return grp === "mine" ? mine.indexOf(e[0]) > -1 : (!grp || e[5] === grp); });
      $("#ex-list").innerHTML = rows.map(function (e) {
        var n = dd(e[1]), appOpen = dd(e[2]) <= 0 && dd(e[3]) >= 0, appSoon = dd(e[2]) > 0 && dd(e[2]) <= 30, done = n < 0, star = mine.indexOf(e[0]) > -1;
        var status = done ? (dd(e[4]) >= 0 ? tx("Sonuç: ", "Results: ") + fd(e[4]) + " (" + dd(e[4]) + tx(" gün", " days") + ")" : tx("Sonuçlar açıklandı", "Results published")) : appOpen ? '<b class="ok">' + tx("Başvuru açık · son gün ", "Applications open · closes ") + fd(e[3]) + "</b>" : appSoon ? tx("Başvuru " + dd(e[2]) + " gün sonra başlıyor", "Applications open in " + dd(e[2]) + " days") : dd(e[3]) < 0 ? tx("Normal başvuru kapandı", "Regular applications closed") : tx("Başvuru: ", "Applications: ") + fd(e[2]) + "–" + fd(e[3]);
        return '<li class="ex' + (done ? " past" : "") + (appOpen ? " open" : "") + '"><button type="button" class="ex-star" data-x="' + esc(e[0]) + '" aria-pressed="' + star + '" aria-label="' + tx("Takip et", "Follow") + '">' + (star ? "★" : "☆") + '</button><div class="ex-main"><b>' + esc(e[0]) + "</b><span>" + EXG[e[5]] + " · " + tx("Sınav: ", "Exam: ") + fd(e[1]) + "</span><small>" + status + '</small></div><div class="ex-cd">' + (done ? "✓" : "<b>" + n + "</b><span>" + tx("gün", "days") + "</span>") + "</div></li>";
      }).join("") || '<li class="lf-empty">' + tx("Henüz takip ettiğin sınav yok. Listede ☆ işaretine bas.", "You are not following any exams yet. Press ☆ on an exam.") + "</li>";
      var nextApp = EXAMS.filter(function (e) { return dd(e[3]) >= 0; }).sort(function (a, b) { return a[2].localeCompare(b[2]); })[0], nextEx = EXAMS.filter(function (e) { return dd(e[1]) >= 0; })[0];
      $("#ex-summary").innerHTML = '<div class="lf-kpis">' + (nextEx ? '<div class="lf-kpi"><span>' + tx("Sıradaki sınav", "Next exam") + "</span><b>" + esc(nextEx[0]) + "</b><small>" + fd(nextEx[1]) + " · " + dd(nextEx[1]) + tx(" gün", " days") + "</small></div>" : "") + (nextApp ? '<div class="lf-kpi"><span>' + (dd(nextApp[2]) <= 0 ? tx("Açık başvuru", "Open applications") : tx("Sıradaki başvuru", "Next applications")) + "</span><b>" + esc(nextApp[0]) + "</b><small>" + fd(nextApp[2]) + "–" + fd(nextApp[3]) + "</small></div>" : "") + "</div>";
    }
    chips.addEventListener("click", function (e) { var b = e.target.closest(".lf-chip"); if (!b) return; grp = b.dataset.g; chips.querySelectorAll(".lf-chip").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); draw(); });
    $("#ex-list").addEventListener("click", function (e) { var b = e.target.closest(".ex-star"); if (!b) return; var k = b.dataset.x, i = mine.indexOf(k); if (i > -1) mine.splice(i, 1); else mine.push(k); set(MY, mine); draw(); });
    var ib = $("#ex-ics"); if (ib) ib.addEventListener("click", function () { var list = EXAMS.filter(function (e) { return !mine.length || mine.indexOf(e[0]) > -1; }), ev = []; list.forEach(function (e, i) { ev.push({ date: e[1], title: e[0] + tx(" sınavı", " exam"), uid: "ex" + i }); ev.push({ date: e[3], title: e[0] + tx(" başvuru son gün", " applications close"), uid: "exa" + i }); ev.push({ date: e[4], title: e[0] + tx(" sonuç", " results"), uid: "exr" + i }); }); LIFE.dl("sinav-takvimi-2027.ics", LIFE.ics(ev, "sinav"), "text/calendar"); });
    draw();
  }

  /* ================= 6) Ders çalışma merkezi ================= */
  function study() {
    var root = $("#study"); if (!root) return;
    var K = "kv_study_hub_v1", st = get(K, { goal: 120, subjects: [], log: [] }), todayK = new Date().toISOString().slice(0, 10);
    var localDay = function (d) { d = d || new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
    todayK = localDay();
    var save = function () { set(K, st); };
    var running = null, tick = null;
    var sel = $("#st-sub"), goal = $("#st-goal");
    goal.value = st.goal; goal.addEventListener("change", function () { st.goal = Math.max(10, Math.min(900, +goal.value || 120)); save(); draw(); });
    function subs() { sel.innerHTML = (st.subjects.length ? st.subjects : [tx("Genel", "General")]).map(function (s) { return "<option>" + esc(s) + "</option>"; }).join(""); }
    $("#st-addsub").addEventListener("submit", function (e) { e.preventDefault(); var v = $("#st-newsub").value.trim(); if (v && st.subjects.indexOf(v) < 0) { st.subjects.push(v); save(); subs(); sel.value = v; } $("#st-newsub").value = ""; });
    var btn = $("#st-start"), clock = $("#st-clock");
    function fmt(s) { return pad(Math.floor(s / 3600)) + ":" + pad(Math.floor(s % 3600 / 60)) + ":" + pad(s % 60); }
    btn.addEventListener("click", function () {
      if (!running) { running = { t: Date.now(), sub: sel.value }; set("kv_study_running_v1", running); btn.textContent = tx("Bitir ve kaydet", "Stop and save"); btn.classList.add("on"); tick = setInterval(function () { clock.textContent = fmt(Math.round((Date.now() - running.t) / 1000)); }, 1000); }
      else { var min = Math.round((Date.now() - running.t) / 60000); if (min >= 1) { st.log.push({ d: todayK, s: running.sub, m: min }); save(); } running = null; localStorage.removeItem("kv_study_running_v1"); clearInterval(tick); clock.textContent = "00:00:00"; btn.textContent = tx("Çalışmaya başla", "Start studying"); btn.classList.remove("on"); draw(); }
    });
    var was = get("kv_study_running_v1", null); if (was) { running = was; sel.value = was.sub; btn.textContent = tx("Bitir ve kaydet", "Stop and save"); btn.classList.add("on"); tick = setInterval(function () { clock.textContent = fmt(Math.round((Date.now() - running.t) / 1000)); }, 1000); }
    $("#st-manual").addEventListener("submit", function (e) { e.preventDefault(); var m = Math.round(+$("#st-min").value); if (m > 0) { st.log.push({ d: todayK, s: sel.value, m: m }); save(); $("#st-min").value = ""; draw(); } });
    function draw() {
      var tmin = 0, bySub = {}; st.log.filter(function (l) { return l.d === todayK; }).forEach(function (l) { tmin += l.m; bySub[l.s] = (bySub[l.s] || 0) + l.m; });
      var pct = Math.min(100, Math.round(tmin / st.goal * 100));
      /* seri: hedefin en az yarısına ulaşılan ardışık günler */
      var days = {}; st.log.forEach(function (l) { days[l.d] = (days[l.d] || 0) + l.m; });
      var streak = 0, d = new Date(); if (!(days[localDay(d)] >= st.goal / 2)) d.setDate(d.getDate() - 1);
      while (days[localDay(d)] >= st.goal / 2) { streak++; d.setDate(d.getDate() - 1); }
      /* son 7 gün */
      var w = []; for (var i = 6; i >= 0; i--) { var x = new Date(); x.setDate(x.getDate() - i); w.push([x, days[localDay(x)] || 0]); }
      var mx = Math.max(st.goal, Math.max.apply(null, w.map(function (z) { return z[1]; })));
      /* soru takipçisinden bugünkü sorular (varsa) */
      var q = get("kv_questions_v1", null), qToday = 0; try { (q && (q.entries || q.log || q.items || []) || []).forEach(function (e) { if ((e.date || e.d) === todayK) qToday += +(e.total || e.count || ((+e.correct || 0) + (+e.wrong || 0) + (+e.empty || 0)) || 0); }); } catch (e2) {}
      $("#st-today").innerHTML = '<div class="st-ring" style="--p:' + pct + '"><b>' + tmin + "</b><span>/ " + st.goal + tx(" dk", " min") + "</span></div>" +
        '<div class="lf-kpis"><div class="lf-kpi"><span>' + tx("Seri", "Streak") + "</span><b>" + streak + tx(" gün", " days") + "</b><small>" + tx("Hedefin en az yarısına ulaşılan ardışık günler", "Days in a row with at least half your goal") + "</small></div>" +
        (qToday ? '<div class="lf-kpi"><span>' + tx("Bugün çözülen soru", "Questions today") + "</span><b>" + qToday + '</b><small><a href="/soru-takip/">' + tx("Soru takipçisi", "Question tracker") + "</a></small></div>" : "") + "</div>" +
        (Object.keys(bySub).length ? '<ul class="lf-env">' + Object.keys(bySub).map(function (k) { return "<li><span>" + esc(k) + '</span><span class="lf-bar"><i style="width:' + Math.round(bySub[k] / Math.max(tmin, 1) * 100) + '%"></i></span><b>' + bySub[k] + tx(" dk", " min") + "</b></li>"; }).join("") + "</ul>" : "");
      $("#st-week").innerHTML = w.map(function (z) { return '<div class="st-col' + (z[1] >= st.goal ? " ok" : "") + '"><i style="height:' + Math.round(z[1] / mx * 100) + '%"></i><b>' + z[1] + "</b><span>" + z[0].toLocaleDateString(EN ? "en-GB" : "tr-TR", { weekday: "short" }) + "</span></div>"; }).join("");
    }
    subs(); draw();
  }

  /* ================= 7) İzmir canlı otobüs (İzmir Büyükşehir açık veri) ================= */
  function izmirBus() {
    var root = $("#izbus"); if (!root) return;
    var form = $("#iz-form"), out = $("#iz-out"), stampEl = $("#iz-stamp"), stops = null, timer = null, cur = null;
    var loadStops = function () { return stops ? Promise.resolve(stops) : fetch("/data/izmir_stops.json").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { stops = j; $("#iz-stops-meta").textContent = tx("Durak listesi: ", "Stop list: ") + j.stops.length + tx(" durak · güncelleme ", " stops · updated ") + fmtTime(j.updated) + tx(" · kaynak İzmir Büyükşehir Belediyesi Açık Veri Portalı", " · source İzmir Metropolitan Municipality Open Data"); return j; }); };
    var norm = function (s) { return String(s || "").toLocaleLowerCase("tr").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i"); };
    $("#iz-q").addEventListener("input", function () {
      var q = norm(this.value.trim()); if (q.length < 2) { $("#iz-res").innerHTML = ""; return; }
      loadStops().then(function (j) {
        var r = j.stops.filter(function (s) { return norm(s[1]).indexOf(q) > -1 || String(s[0]) === q; }).slice(0, 12);
        $("#iz-res").innerHTML = r.map(function (s) { return '<li><button type="button" data-id="' + s[0] + '" data-n="' + esc(s[1]) + '">' + esc(s[1]) + " <small>#" + s[0] + (s[2] ? " · " + esc(s[2]) : "") + "</small></button></li>"; }).join("") || '<li class="note">' + tx("Durak bulunamadı.", "No stop found.") + "</li>";
      }).catch(function () { $("#iz-res").innerHTML = '<li class="warn">' + tx("Durak listesi yüklenemedi; durak numarasını biliyorsan doğrudan yazabilirsin.", "The stop list could not be loaded; you can type the stop number directly.") + "</li>"; });
    });
    $("#iz-res").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; pick(b.dataset.id, b.dataset.n); });
    form.addEventListener("submit", function (e) { e.preventDefault(); var v = $("#iz-q").value.trim(); if (/^\d+$/.test(v)) pick(v, "#" + v); });
    function pick(id, name) { cur = { id: id, name: name }; set("kv_izbus_last_v1", cur); $("#iz-res").innerHTML = ""; $("#iz-title").textContent = name; poll(); }
    var fails = 0;
    function poll() {
      clearTimeout(timer); if (!cur) return;
      out.innerHTML = '<p class="note">' + tx("Yükleniyor…", "Loading…") + "</p>";
      fetch("https://openapi.izmir.bel.tr/api/iztek/duragayaklasanotobusler/" + encodeURIComponent(cur.id)).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (list) {
        fails = 0; list = Array.isArray(list) ? list : [];
        out.innerHTML = list.length ? '<ul class="iz-list">' + list.sort(function (a, b) { return (a.KalanDurakSayisi || 0) - (b.KalanDurakSayisi || 0); }).map(function (b) { return "<li><b>" + esc(b.HatNumarasi) + "</b><span>" + esc(b.HatAdi || "") + "</span><em>" + (b.KalanDurakSayisi != null ? b.KalanDurakSayisi + tx(" durak kaldı", " stops away") : "") + "</em>" + (b.EngelliMi ? '<small aria-label="' + tx("Engelli erişimine uygun", "Wheelchair accessible") + '">♿</small>' : "") + "</li>"; }).join("") + "</ul>"
          : '<p class="note">' + tx("Şu an bu durağa yaklaşan otobüs görünmüyor. Gece saatlerinde ya da seferin olmadığı saatlerde liste boş olur.", "No bus is approaching this stop right now. The list is empty at night or when no service runs.") + "</p>";
        stampEl.className = "lv-stamp"; stampEl.textContent = tx("Canlı · son sorgu ", "Live · last checked ") + hm(new Date()) + tx(" · 30 saniyede bir yenilenir · kaynak: İzmir Büyükşehir Belediyesi (ESHOT) açık veri", " · refreshes every 30 seconds · source: İzmir Metropolitan Municipality (ESHOT) open data");
        timer = setTimeout(poll, 30000);
      }).catch(function () {
        fails++; stampEl.className = "lv-stamp warn"; stampEl.textContent = tx("Servise ulaşılamadı; ", "Service unreachable; ") + Math.min(300, 30 * fails) + tx(" saniye sonra yeniden denenecek.", " seconds until the next retry.");
        out.innerHTML = '<p class="warn">' + tx("Canlı veri şu an alınamıyor. Eski sonuç gösterilmiyor.", "Live data is unavailable right now. Old results are not shown.") + "</p>";
        timer = setTimeout(poll, Math.min(300000, 30000 * fails));
      });
    }
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible" && cur) poll(); else clearTimeout(timer); });
    var last = get("kv_izbus_last_v1", null); if (last) pick(last.id, last.name);
  }

  window.KV_FEED_RENDER = window.KV_FEED_RENDER || {};
  window.KV_FEED_RENDER.traffic = function (el, j, ok) {
    var rows = j.rows || []; if (!rows.length) { el.innerHTML = '<p class="warn">' + tx("İBB açık veri sunucusuna şu an ulaşılamıyor; günlük otomatik görev her gün yeniden deniyor. Veri gelene kadar sayı göstermiyoruz.", "The İBB open data server cannot be reached; a daily job keeps retrying. No numbers are shown until data arrives.") + "</p>"; return; }
    var last = rows[rows.length - 1], mx = Math.max.apply(null, rows.map(function (r) { return +r.avg || 0; }).concat([1]));
    var fd = function (s) { var p = s.split("-"); return new Date(+p[0], p[1] - 1, +p[2]).toLocaleDateString(EN ? "en-GB" : "tr-TR", { day: "numeric", month: "short" }); };
    el.innerHTML = (ok ? "" : '<p class="warn">' + tx("Kaynak son 7 günde yeni veri yayımlamadı; aşağıdaki değerler ", "The source has not published new data in 7 days; values below are from ") + fd(last.d) + tx(" tarihine kadardır ve güncel değildir.", " and are not current.") + "</p>") +
      '<div class="lf-kpis"><div class="lf-kpi"><span>' + fd(last.d) + tx(" ortalaması", " average") + "</span><b>" + last.avg + '</b><small>' + tx("En düşük ", "Min ") + last.min + " · " + tx("en yüksek ", "max ") + last.max + "</small></div></div>" +
      '<div class="st-week tr-week">' + rows.slice(-14).map(function (r) { return '<div class="st-col"><i style="height:' + Math.round((+r.avg || 0) / mx * 100) + '%"></i><b>' + Math.round(r.avg) + "</b><span>" + fd(r.d) + "</span></div>"; }).join("") + "</div>";
  };

  /* ================= 8) Veri dosyası tazelik rozetleri (GitHub görevleriyle güncellenen JSON) ================= */
  function dataFeeds() {
    document.querySelectorAll("[data-feed]").forEach(function (el) {
      var url = el.getAttribute("data-feed"), maxAge = +(el.getAttribute("data-maxage") || 36) * 36e5, render = window.KV_FEED_RENDER && window.KV_FEED_RENDER[el.getAttribute("data-render")];
      fetch(url + "?t=" + Math.floor(Date.now() / 6e5)).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
        var age = j.updated ? Date.now() - new Date(j.updated).getTime() : Infinity, ok = j.ok !== false && age < maxAge;
        if (render) render(el, j, ok);
        var st = el.parentNode.querySelector(".lv-stamp"); if (st) { st.className = "lv-stamp" + (ok ? "" : " warn"); st.textContent = (j.updated ? (ok ? tx("Son güncelleme: ", "Last updated: ") : tx("Veri güncel değil. Son başarılı güncelleme: ", "Data is not current. Last successful update: ")) + fmtTime(j.updated) : tx("Henüz başarılı güncelleme yok. Son deneme: ", "No successful update yet. Last attempt: ") + (j.last_attempt ? fmtTime(j.last_attempt) : "—")) + tx(" · Kaynak: ", " · Source: ") + (j.source || "") + (ok ? "" : tx(" · Otomatik görev yeniden deneyecek.", " · The scheduled job will retry.")); }
      }).catch(function () { var st = el.parentNode.querySelector(".lv-stamp"); if (st) { st.className = "lv-stamp warn"; st.textContent = tx("Veri dosyası okunamadı.", "The data file could not be read."); } });
    });
  }

  var go = function () { myDay(); prayer(); wearPage(); holidays(); exams(); study(); izmirBus(); dataFeeds(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
  window.KV_LIVE = { live: live, CITIES: CITIES };
})();
