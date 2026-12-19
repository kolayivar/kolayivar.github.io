/* kiv-crypto-indicator.js
   Binance'in herkese açık, anahtarsız piyasa verisi uç noktasından
   (data-api.binance.vision) anlık KRİPTO BORSASI fiyatlarını gösteren,
   bağımsız ve görsel olarak ayrı bir gösterge kutusu.

   ÖNEMLİ — bu modülün ürettiği değerler:
   - USDT/TRY  : resmi "USD/TRY" döviz kuru DEĞİLDİR; Tether (USD'ye
     sabitlenmiş bir kripto para) ile TL arasındaki Binance borsası
     emir defteri fiyatıdır.
   - PAXG/USDT, XAUT/USDT : "gram altın", "çeyrek altın" veya
     "cumhuriyet altını" fiyatı DEĞİLDİR; 1 ons altına sabitlenmiş
     tokenlerin (Pax Gold / Tether Gold) Binance borsasındaki emir
     defteri fiyatıdır (USD cinsinden, ons bazlı).
   Bu modül bu ayrımı HER render'da açıkça metinle belirtir ve çağıran
   sayfa bu etiketleri asla kaldırmamalıdır.

   Mevcut gold.json/fx.json (Darphane/Frankfurter) akışına, kiv-freshness.js'e
   veya /data/*.json dosyalarına hiçbir şekilde dokunmaz; tamamen bağımsız,
   istemci tarafı (GitHub Actions'sız) bir gösterge katmanıdır. Binance'e
   ulaşılamazsa yalnızca kendi kutusunu etkiler, sayfanın geri kalanını
   bozmaz. */
(function (global) {
  "use strict";

  var BASE = "https://data-api.binance.vision/api/v3/ticker/bookTicker?symbol=";

  /* Zaman aşımlı fetch: AbortController ile, varsayılan 8 saniye (10 sn'lik
     yenileme aralığından kısa tutuluyor ki bir istek "askıda" kalırsa bir
     sonraki tur üst üste binmesin). Zaman aşımı, diğer bağlantı hatalarıyla
     aynı şekilde işlenir: eski (son başarılı) fiyat korunur, yeniymiş gibi
     gösterilmez. */
  function fetchWithTimeout(url, fetchOpts, timeoutMs) {
    var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    var opts = fetchOpts || {};
    if (controller) opts.signal = controller.signal;
    var timer = controller
      ? setTimeout(function () {
          controller.abort();
        }, timeoutMs || 8000)
      : null;
    return fetch(url, opts).finally(function () {
      if (timer) clearTimeout(timer);
    });
  }

  var TXT = {
    tr: {
      title: "⚡ Anlık Piyasa Göstergesi (Binance)",
      buy: "Alış",
      sell: "Satış",
      checked: "Güncellik",
      ago: function (s) {
        if (s < 2) return "az önce";
        if (s < 60) return s + " sn önce";
        var m = Math.round(s / 60);
        return m + " dk önce";
      },
      marketOpen: "Piyasa: Kripto borsası, 7/24 açık",
      disclaimerUsdt:
        "USDT/TRY resmi döviz kuru değildir; Tether (USD'ye sabit kripto para birimi) ile TL arasındaki Binance borsası fiyatıdır.",
      disclaimerGold:
        "PAXG ve XAUT, 1 ons altına sabitlenmiş kripto tokenlerdir; gram, çeyrek veya cumhuriyet altını fiyatı değildir. Fiyatlar ons (USD) bazlıdır.",
      err: "⚠️ Bağlantı hatası — Binance verisine şu anda ulaşılamıyor.",
      errNoData: "⚠️ Henüz hiç veri alınamadı.",
      lastGood: "Son başarılı veri: ",
      label: {
        USDTTRY: "USDT/TRY (Tether/TL, kripto borsası)",
        PAXGUSDT: "PAXG/USDT (tokenize ons altın)",
        XAUTUSDT: "XAUT/USDT (tokenize ons altın)",
      },
    },
    en: {
      title: "⚡ Live Market Indicator (Binance)",
      buy: "Bid",
      sell: "Ask",
      checked: "Freshness",
      ago: function (s) {
        if (s < 2) return "just now";
        if (s < 60) return s + "s ago";
        var m = Math.round(s / 60);
        return m + "m ago";
      },
      marketOpen: "Market: crypto exchange, open 24/7",
      disclaimerUsdt:
        "USDT/TRY is not an official exchange rate; it is the Binance exchange price between Tether (a USD-pegged cryptocurrency) and the Turkish lira.",
      disclaimerGold:
        "PAXG and XAUT are crypto tokens pegged to 1 troy ounce of gold; they are not gram, quarter, or republic gold coin prices. Prices are per troy ounce, in USD.",
      err: "⚠️ Connection error — Binance data is not reachable right now.",
      errNoData: "⚠️ No data has been fetched yet.",
      lastGood: "Last successful data: ",
      label: {
        USDTTRY: "USDT/TRY (Tether/TRY, crypto exchange)",
        PAXGUSDT: "PAXG/USDT (tokenized troy-ounce gold)",
        XAUTUSDT: "XAUT/USDT (tokenized troy-ounce gold)",
      },
    },
  };

  function fmt(n, lang) {
    var v = parseFloat(n);
    if (isNaN(v)) return "—";
    var locale = lang === "en" ? "en-US" : "tr-TR";
    return v.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  }

  /**
   * @param {string} containerId - gösterge kutusunun yerleştirileceği element id
   * @param {object} opts
   *   lang: "tr"|"en"
   *   symbols: ["USDTTRY", "PAXGUSDT", "XAUTUSDT"] gibi bir alt küme
   *   intervalMs: varsayılan 10000 (10 sn)
   */
  function mount(containerId, opts) {
    var el = document.getElementById(containerId);
    if (!el) return;
    opts = opts || {};
    var lang = opts.lang === "en" ? "en" : "tr";
    var t = TXT[lang];
    var symbols = opts.symbols || ["USDTTRY", "PAXGUSDT", "XAUTUSDT"];
    var intervalMs = opts.intervalMs || 10000;

    var state = {};
    symbols.forEach(function (s) {
      state[s] = { bid: null, ask: null, lastGoodAt: null, error: false };
    });

    var timer = null;

    function renderAll() {
      var rows = symbols
        .map(function (s) {
          var st = state[s];
          var label = t.label[s] || s;
          if (st.bid == null) {
            return (
              '<div class="crypto-row crypto-row-empty"><b>' +
              label +
              "</b> — " +
              (st.error ? t.errNoData : "…") +
              "</div>"
            );
          }
          var secs = st.lastGoodAt ? Math.round((Date.now() - st.lastGoodAt.getTime()) / 1000) : null;
          var ageHtml = secs != null ? ' <span class="crypto-age">(' + t.ago(secs) + ")</span>" : "";
          var errHtml = st.error
            ? '<div class="note kiv-stale-warn">' + t.err + " " + t.lastGood + (secs != null ? t.ago(secs) : "—") + "</div>"
            : "";
          return (
            '<div class="crypto-row"><b>' +
            label +
            "</b> " +
            t.buy +
            ": <b>" +
            fmt(st.bid, lang) +
            "</b> · " +
            t.sell +
            ": <b>" +
            fmt(st.ask, lang) +
            "</b>" +
            ageHtml +
            "</div>" +
            errHtml
          );
        })
        .join("");

      var hasFx = symbols.indexOf("USDTTRY") !== -1;
      var hasGold = symbols.indexOf("PAXGUSDT") !== -1 || symbols.indexOf("XAUTUSDT") !== -1;
      var disclaimers =
        (hasFx ? '<p class="note crypto-disclaimer">' + t.disclaimerUsdt + "</p>" : "") +
        (hasGold ? '<p class="note crypto-disclaimer">' + t.disclaimerGold + "</p>" : "");

      el.innerHTML =
        '<div class="crypto-head"><b>' +
        t.title +
        '</b><span class="note crypto-market">' +
        t.marketOpen +
        "</span></div>" +
        rows +
        disclaimers;
    }

    function tickOne(sym) {
      return fetchWithTimeout(BASE + sym, { cache: "no-store" }, Math.min(8000, intervalMs))
        .then(function (r) {
          if (!r.ok) throw new Error("http " + r.status);
          return r.json();
        })
        .then(function (d) {
          var st = state[sym];
          st.bid = d.bidPrice;
          st.ask = d.askPrice;
          st.lastGoodAt = new Date();
          st.error = false;
        })
        .catch(function () {
          state[sym].error = true;
        });
    }

    var inFlight = false; // önceki tur (zaman aşımı dahil) bitmeden yenisi başlamasın

    function tick() {
      if (inFlight) return; // üst üste biriken istek yok
      inFlight = true;
      Promise.all(symbols.map(tickOne))
        .then(renderAll)
        .finally(function () {
          inFlight = false;
        });
    }

    tick();
    timer = setInterval(tick, intervalMs);

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        if (timer) {
          clearInterval(timer);
          timer = null;
        }
      } else if (!timer) {
        tick();
        timer = setInterval(tick, intervalMs);
      }
    });

    // Yalnızca görünürken "(N sn önce)" etiketini tazelemek için hafif bir
    // sayaç; yeni ağ isteği yapmaz.
    setInterval(function () {
      if (!document.hidden) renderAll();
    }, 1000);

    return {
      stop: function () {
        if (timer) clearInterval(timer);
      },
    };
  }

  global.kivCrypto = { mount: mount };
})(window);
