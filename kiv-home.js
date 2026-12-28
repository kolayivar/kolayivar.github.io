/* Kolayı Var — ana sayfa: günün panosu, takvim yaprağı, favoriler ve son kullanılanlar.
   Her göstergede kaynak ve zaman yazar; güncel ve doğrulanmış veri yoksa gösterge hiç görünmez (kiv-source.js). */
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

  var S = window.KVSource;
  window.KVHome = { city: city };
  function cell(id, big, sub, stamp) { var el = $("#bd-" + id); if (!el) return; el.dataset.state = "ok"; $(".bd-v", el).textContent = big; $(".bd-s", el).textContent = sub || ""; $(".bd-t", el).textContent = stamp; S.card(el, true); }
  function off(id) { S.card($("#bd-" + id), false); }
  var dayf = function (iso) { return new Date(iso + "T12:00:00Z").toLocaleDateString(LOC, { day: "numeric", month: "short" }); };
  function start() {
    S.sub("gold", function (d) { if (!d) return off("gold"); cell("gold", num(d.items.gram.value, 0) + " TL", (d.change >= 0 ? "+" : "−") + tx("%", "") + num(Math.abs(d.change), 2) + tx("", "%") + tx(" son 24 saat", " in 24 hours"), tx("Piyasa · ", "Market · ") + when(d.at)); });
    S.sub("fx", function (d) { [["usd", "USD"], ["eur", "EUR"]].forEach(function (p) { if (!d) return off(p[0]);
      var h = d.history[p[1]] || [], cur = 1 / d.rates[p[1]], prev = h.filter(function (x) { return x.date < d.rate_date; }).pop(), sub = tx("AMB referans kuru", "ECB reference rate");
      if (prev && prev.value) { var ch = (cur * prev.value - 1) * 100; sub = (ch >= 0 ? "+" : "−") + tx("%", "") + num(Math.abs(ch), 2) + tx(" günlük", "% on the day"); }
      cell(p[0], num(cur, 2) + " TL", sub, tx("AMB günlük · ", "ECB daily · ") + dayf(d.rate_date)); }); });
    S.sub("wx", function (d) { if (!d) return off("wx"); var n = $("#bd-wx .bd-n"), x = d.ts[0], n1 = x.data.next_1_hours || x.data.next_6_hours; if (n) n.textContent = d.city;
      cell("wx", Math.round(x.data.instant.details.air_temperature) + "°", sky(n1 && n1.summary && n1.summary.symbol_code), "MET Norway · " + when(d.at).replace(/^(bugün|today) /, "")); });
    S.sub("eq", function (d) { if (!d) return off("eq"); var q = d.turkiye[0], t = q.time_utc; if (!/Z|[+-]\d\d:?\d\d$/.test(t)) t = t.replace(" ", "T") + "Z"; cell("eq", "M" + num(q.mag, 1), q.place, d.src + " · " + when(t)); });
  }
  var SY = { clearsky: ["Açık", "Clear"], fair: ["Az bulutlu", "Fair"], partlycloudy: ["Parçalı bulutlu", "Partly cloudy"], cloudy: ["Bulutlu", "Cloudy"], fog: ["Sisli", "Fog"] };
  function sky(c) { c = String(c || "").replace(/_.*/, ""); if (SY[c]) return tx(SY[c][0], SY[c][1]); if (/thunder/.test(c)) return tx("Gök gürültülü", "Thunder"); if (/sleet/.test(c)) return tx("Karla karışık yağmur", "Sleet"); if (/snow/.test(c)) return tx("Kar yağışlı", "Snow"); if (/rain/.test(c)) return tx("Yağmurlu", "Rain"); return ""; }
  /* ---- takvim yaprağı: bugün, sıradaki resmî tatil ve sınav. Günler Türkiye saatine göre sayılır, gece yarısı kendiliğinden yenilenir. ---- */
  var bugun = function () { return new Date(Date.now() + 108e5).toISOString().slice(0, 10); }, kala = function (g) { return Math.round((Date.parse(g) - Date.parse(bugun())) / 864e5); }, gunS = function (n) { return n === 0 ? tx("bugün", "today") : n === 1 ? tx("yarın", "tomorrow") : n + tx(" gün", " days"); };
  function yaz(el, ad, n) { if (!el) return; el.textContent = ""; var b = document.createElement("b"); b.textContent = gunS(n); el.appendChild(document.createTextNode(ad + " ")); el.appendChild(b); }
  function nextDay() {
    var g = bugun(), d = new Date(g + "T12:00:00Z"), f = function (o) { o.timeZone = "UTC"; return d.toLocaleDateString(LOC, o); }; if (!$("#yp-g")) return;
    $("#yp-ay").textContent = f({ month: "long", year: "numeric" }); $("#yp-g").textContent = d.getUTCDate(); $("#yp-h").textContent = f({ weekday: "long" });
    var h = HOL.filter(function (x) { return x[2] === 1 && x[0] >= g; })[0]; if (h) yaz($("#cal-next"), h[1].replace(/ 1\. gün|, day 1/, ""), kala(h[0])); else $("#cal-next").parentNode.hidden = true;
    if (EN) $("#yp-2").textContent = Math.round((Date.parse(g) - Date.parse(g.slice(0, 4) + "-01-01")) / 864e5) + 1 + " of " + (+g.slice(0, 4) % 4 ? 365 : 366);
    else { var x = EX.filter(function (q) { return q[1] >= g; })[0]; if (x) yaz($("#yp-2"), x[0], kala(x[1])); else $("#yp-2").parentNode.hidden = true; }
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
  /* ---- kategori önizlemeleri: çalışan KDV hesabı ve sıradaki ÖSYM sınavları ---- */
  function kdv() {
    var f = $("#kb-kdv"); if (!f) return;
    var go = function () { var t = $("#kb-a").value.replace(/\s/g, ""), a = parseFloat(EN ? t.replace(/,/g, "") : t.replace(/\./g, "").replace(",", ".")), r = +f.querySelector("input[name=kb-r]:checked").value, ok = a >= 0 && isFinite(a), c = EN ? "" : " TL";
      $("#kb-o").textContent = ok ? num(a * (1 + r / 100), 2) + c : "–"; $("#kb-t").textContent = ok ? $("#kb-t").dataset.l + ": " + num(a * r / 100, 2) + c : ""; };
    f.addEventListener("input", go); go();
  }
  var EX = [["MSÜ", "2027-03-20"], ["ALES/1", "2027-04-18"], ["YKS", "2027-06-19"], ["DGS", "2027-07-18"], ["KPSS Lisans", "2027-09-12"], ["ALES/3", "2027-11-28"]];   /* ÖSYM 2027 takvimi; tamamı /sinav-takvimi/ sayfasında */
  function exams() {
    var z = $("#kb-ex"); if (!z) return; z.textContent = "";
    EX.filter(function (x) { return kala(x[1]) >= 0; }).slice(0, 4).forEach(function (x) {
      var a = document.createElement("a"), b = document.createElement("b"), n = document.createElement("span"), d = document.createElement("small"); a.href = "/sinav-takvimi/"; b.textContent = x[0]; n.textContent = gunS(kala(x[1])); d.textContent = new Date(x[1] + "T12:00:00").toLocaleDateString(LOC, { day: "numeric", month: "long", year: "numeric" }); a.appendChild(b); a.appendChild(n); a.appendChild(d); z.appendChild(a); });
    z.hidden = !z.children.length;
  }
  kdv(); exams();
  /* ---- başlat ve yenile ---- */
  var sel = $("#bd-city");
  if (sel) { CITIES.forEach(function (c) { var o = document.createElement("option"); o.textContent = c[0]; sel.appendChild(o); }); sel.value = city()[0];
    sel.addEventListener("change", function () { try { localStorage.setItem("kv_city_v1", JSON.stringify(sel.value)); } catch (e) {} S.reload("wx"); document.dispatchEvent(new Event("kv-city")); }); }
  nextDay(); you(); var GUN = bugun(); setInterval(function () { if (bugun() !== GUN) { GUN = bugun(); nextDay(); exams(); } }, 15e3); document.addEventListener("visibilitychange", function () { if (!document.hidden) { nextDay(); exams(); GUN = bugun(); } });
  start();
})();
