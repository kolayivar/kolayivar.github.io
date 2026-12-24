/* kiv-freshness.js
   Canlı veri panellerinde (döviz, oyun fırsatları, vb.) "son güncelleme"
   bilgisinin yanına, veri gerçekten bayatladığında görünür bir uyarı
   eklemek için ortak yardımcı. Veri hâlâ taze görünüyormuş gibi
   sunulmaması için: fetch başarılı olsa bile tarih eskiyse kullanıcı
   bunu normal metinle karıştırmasın diye ayrı, dikkat çeken bir
   biçimde gösterilir.
   Hiçbir sayfanın mevcut davranışını bu dosya olmadan değiştirmez;
   yalnızca eklendiği sayfalarda kullanılır. */
(function (global) {
  "use strict";

  /* Zaman aşımlı fetch: AbortController ile, varsayılan 8 saniye.
     Normal durumda aynı-origin /data/*.json isteği çok hızlı döner; bu yalnızca
     isteğin "askıda" kalıp (ne başarı ne hata) sonsuza dek bekletmesini
     önlemek için bir güvenlik sınırı. Zaman aşımı, diğer ağ hatalarıyla
     aynı şekilde (catch) işlenir; eski veri asla "yeni" gibi gösterilmez. */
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

  function hoursSince(isoTimestamp) {
    if (!isoTimestamp) return null;
    var t = Date.parse(isoTimestamp);
    if (isNaN(t)) return null;
    return (Date.now() - t) / 36e5;
  }

  /**
   * @param {string} isoTimestamp - verinin "updated_utc" (tam ISO 8601) alanı
   * @param {number} maxHours - bu saatten eskiyse "bayat" sayılır
   * @param {"tr"|"en"} lang
   * @returns {string} boş string (taze) veya bir uyarı <p> HTML'i (bayat/bilinmiyor)
   */
  function staleWarningHtml(isoTimestamp, maxHours, lang) {
    var hrs = hoursSince(isoTimestamp);
    var isTr = lang !== "en";
    if (hrs === null) {
      // Zaman damgası okunamadı: "güncel" demek yerine durumu belirt.
      return (
        '<p class="note kiv-stale-warn">⚠️ ' +
        (isTr
          ? "Bu verinin ne zaman güncellendiği şu anda doğrulanamıyor."
          : "We could not verify when this data was last updated.") +
        "</p>"
      );
    }
    if (hrs <= maxHours) return "";
    var roundedHrs = Math.round(hrs);
    return (
      '<p class="note kiv-stale-warn">⚠️ ' +
      (isTr
        ? "Bu veri yaklaşık " + roundedHrs + " saattir güncellenmedi; otomatik güncelleme geçici olarak aksamış olabilir. Güncel olmayabilir."
        : "This data has not refreshed for about " + roundedHrs + " hours; the automatic update may be temporarily stalled. It may be out of date.") +
      "</p>"
    );
  }

  /*
   * Ziyaretçi odaklı yenileme: statik GitHub Pages mimarisinde sunucu
   * olmadığı için, dış API'leri (GDELT/AFAD/NOAA/Darphane) doğrudan
   * tarayıcıdan sorgulamak yerine kendi /data/*.json dosyalarımızı
   * (GitHub Pages CDN üzerinden, ücretsiz ve sınırsız, CORS sorunsuz)
   * belirli aralıklarla cache atlayarak (cache:'no-store') yeniden
   * kontrol ederiz. Böylece ziyaretçi sekmeyi açık tutarsa veri
   * otomatik tazelenir; onlarca ziyaretçi aynı anda olsa bile yalnızca
   * kendi statik dosyamıza istek gider, dış kaynağa yük binmez.
   *
   * url: '/data/X.json' gibi bir yol
   * onData(data|null, meta): her kontrolde çağrılır. meta = {changed, checkedAt, error}
   * opts.intervalMs: varsayılan 5 dakika
   * opts.getVersion(data): karşılaştırma anahtarı (varsayılan updated_utc/rate_date)
   */
  function watch(url, onData, opts) {
    opts = opts || {};
    var intervalMs = opts.intervalMs || 5 * 60 * 1000;
    var getVersion =
      opts.getVersion ||
      function (d) {
        return d && (d.updated_utc || d.rate_date || null);
      };
    var lastVersion = null;
    var timer = null;
    var inFlight = false; // önceki istek (zaman aşımı dahil) bitmeden yenisi başlamasın

    function tick() {
      if (inFlight) return; // üst üste biriken istek yok
      inFlight = true;
      fetchWithTimeout(url, { cache: "no-store" }, opts.timeoutMs || 8000)
        .then(function (r) {
          if (!r.ok) throw new Error("http " + r.status);
          return r.json();
        })
        .then(function (data) {
          var v = getVersion(data);
          var changed = v !== lastVersion;
          lastVersion = v;
          onData(data, { changed: changed, checkedAt: new Date() });
        })
        .catch(function () {
          onData(null, { changed: false, checkedAt: new Date(), error: true });
        })
        .finally(function () {
          inFlight = false;
        });
    }

    tick();
    timer = setInterval(tick, intervalMs);

    // Sekme arka plana alınınca gereksiz isteği durdur, öne dönünce devam et.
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

    return {
      stop: function () {
        if (timer) clearInterval(timer);
      },
    };
  }

  /**
   * Bir yenileme denemesi başarısız olduğunda gösterilecek, dikkat çeken
   * bağlantı hatası notu. Eski veri varsa silinmez, bu not onun ALTINA
   * eklenir ki kullanıcı eski verinin güncelmiş gibi sunulmadığını görsün.
   * @param {Date|null} lastGoodAt - en son başarılı kontrolün zamanı (hiç
   *   başarılı olunmadıysa null)
   * @param {"tr"|"en"} lang
   * @param {string} [what] - TR/EN'de hangi verinin alınamadığını belirten
   *   kısa ifade (örn. "veri", "kurlar"); verilmezse genel ifade kullanılır
   */
  function connectionErrorHtml(lastGoodAt, lang, what) {
    var isTr = lang !== "en";
    var when = null;
    if (lastGoodAt) {
      try {
        when = checkedLabel(lastGoodAt, lang).replace(/^(Son kontrol|Last checked): /, "");
      } catch (e) {
        when = null;
      }
    }
    var subject = what || (isTr ? "Veri" : "Data");
    if (when) {
      return (
        '<p class="note kiv-stale-warn">⚠️ ' +
        (isTr
          ? "Bağlantı hatası — " + subject.toLowerCase() + " şu anda alınamıyor. Son başarılı güncelleme: " + when + "."
          : subject + " could not be fetched right now due to a connection error. Last successful update: " + when + ".") +
        "</p>"
      );
    }
    return (
      '<p class="note kiv-stale-warn">⚠️ ' +
      (isTr ? "Henüz hiç veri alınamadı." : "No data has been fetched yet.") +
      "</p>"
    );
  }

  function checkedLabel(date, lang) {
    var t;
    try {
      t = date.toLocaleTimeString(lang === "en" ? "en-US" : "tr-TR", { hour: "2-digit", minute: "2-digit" });
    } catch (e) {
      t = "";
    }
    return lang === "en" ? "Last checked: " + t : "Son kontrol: " + t;
  }

  /**
   * Kaynağın KENDİ veri tarihine göre (bizim kontrol zamanımıza göre değil)
   * bayatlık uyarısı. Ör. Darphane "rate_date" alanı Türkiye saatiyle
   * yazılır: "2026-12-19 17:18:54" -> tzOffset "+03:00".
   */
  function sourceDateWarningHtml(dateStr, tzOffset, maxHours, lang) {
    var isTr = lang !== "en";
    if (!dateStr) return staleWarningHtml(null, maxHours, lang);
    var s = String(dateStr).trim().replace(" ", "T");
    if (!/[zZ]|[+-]\d\d:\d\d$/.test(s)) s += tzOffset || "Z";
    var hrs = hoursSince(s);
    if (hrs === null) return staleWarningHtml(null, maxHours, lang);
    if (hrs <= maxHours) return "";
    var h = Math.round(hrs);
    return (
      '<p class="note kiv-stale-warn">⚠️ ' +
      (isTr
        ? "Kaynağın yayımladığı en son veri yaklaşık " + h + " saat önceki tarihli; kaynak o zamandan beri yeni veri yayımlamadı veya alınamadı. Güncel durumdan farklı olabilir."
        : "The newest data published by the source is about " + h + " hours old; the source has not published newer data since, or it could not be fetched. It may differ from the current situation.") +
      "</p>"
    );
  }

  /**
   * ECB referans kurunun tarihini, ECB'nin yayın takvimine göre değerlendirir.
   * ECB yalnızca iş günlerinde (~15:00-16:00 UTC) yayımlar; hafta sonu kuru
   * Cuma tarihli kalır ve bu bir arıza değildir. Tatilleri (TARGET) bilmediğimiz
   * için beklenen tarih geçildiyse "tatil veya gecikme olabilir" denir.
   */
  function ecbStatusHtml(rateDate, lang) {
    var isTr = lang !== "en";
    if (!rateDate || !/^\d{4}-\d{2}-\d{2}$/.test(rateDate)) return staleWarningHtml(null, 0, lang);
    var now = new Date();
    var exp = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    var dow = exp.getUTCDay();
    // Bugünün kuru, yayın + yansıma payıyla ~17:00 UTC'den sonra beklenir.
    if (dow === 0 || dow === 6 || now.getUTCHours() < 17) {
      do { exp.setUTCDate(exp.getUTCDate() - 1); } while (exp.getUTCDay() === 0 || exp.getUTCDay() === 6);
    }
    var expStr = exp.toISOString().slice(0, 10);
    if (rateDate >= expStr) {
      return (
        '<p class="note">ℹ️ ' +
        (isTr
          ? "Bu, ECB'nin yayımladığı en son referans kurdur (" + rateDate + " tarihli). ECB hafta sonu ve resmî tatillerde kur yayımlamaz; anlık piyasa kuru değildir."
          : "This is the latest ECB reference rate (dated " + rateDate + "). The ECB does not publish on weekends or holidays; it is not a live market rate.") +
        "</p>"
      );
    }
    return (
      '<p class="note kiv-stale-warn">⚠️ ' +
      (isTr
        ? "Gösterilen kur " + rateDate + " tarihli; normalde " + expStr + " tarihli ECB kuru beklenirdi. Resmî tatil olabilir veya güncelleme gecikmiş olabilir."
        : "The rate shown is dated " + rateDate + "; an ECB rate dated " + expStr + " would normally be expected. It may be a holiday, or the update may be delayed.") +
      "</p>"
    );
  }

  /* Kural (24.12.2026): güncel olmayan veri hiç gösterilmez, bu yüzden bayatlık ve
     bağlantı uyarısı da üretilmez. İlgili kart KVSource tarafından gizlenir. */
  var none = function () { return ""; };
  var ecbInfo = function (d, lang) { var h = ecbStatusHtml(d, lang); return h.indexOf("kiv-stale-warn") === -1 ? h : ""; };
  /* /data/*.json izleyicileri güncellik katmanına (kiv-source.js) bağlanır */
  var MANAGED = { "/data/gold.json": ["gold", "#home-gold-mini,#gold-panel"], "/data/fx.json": ["fx", "#home-fx-mini,#fx-panel"], "/data/earthquakes.json": ["eq", "#home-eq-mini"], "/data/news.json": ["news", "#home-news-mini,#news-meta"], "/data/games.json": ["games", "#home-games-mini,#games-panel"] };
  function managed(url, onData, opts) {
    var m = MANAGED[url], S = global.KVSource;
    if (!m || !S) return watch(url, onData, opts);
    S.sub(m[0], function (v, at) {
      var els = [].slice.call(document.querySelectorAll(m[1]));
      if (v) onData(v, { changed: true, checkedAt: at });
      else { els.forEach(function (e) { e.innerHTML = ""; }); if (opts && opts.onGone) opts.onGone(); }
      els.forEach(function (e) { S.card(e, !!v); });
    });
  }

  global.kivFreshness = {
    fetchWithTimeout: fetchWithTimeout,
    sourceDateWarningHtml: none,
    ecbStatusHtml: ecbInfo,
    staleWarningHtml: none,
    hoursSince: hoursSince,
    watch: managed,
    checkedLabel: checkedLabel,
    connectionErrorHtml: none,
  };
})(window);
