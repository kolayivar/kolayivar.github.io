/* kiv-live-sources.js
   CORS'a açık, anahtarsız ve kamu malı resmî kaynakları doğrudan
   ziyaretçinin tarayıcısından okuyan ortak katman:
   - NOAA SWPC (uzay havası): Kp (1 dk), GOES X-ray (1 dk), uyarılar.
   - USGS (dünya depremleri): resmi "4.5_week" GeoJSON beslemesi
     (USGS'nin sık sorgulama için önerdiği, dakikada bir yenilenen,
     CDN önbellekli besleme).
   Neden tarayıcıda: GitHub Actions zamanlanmış çalıştırmaları belgelenmiş
   şekilde gecikebilir/atlanabilir; bu kaynaklar CORS'a açık olduğundan
   aracısız okunabilir. Aynı veri artık GitHub Actions ile çekilmiyor.
   AFAD (CORS başlığı yok), GDELT (ziyaretçi başına yük), Darphane ve ECB
   (zaten günlük kaynaklar) bilinçli olarak burada DEĞİL.

   Güvenceler: 8 sn zaman aşımı (kiv-freshness.js), üst üste binmeyen
   istekler, sekme arka plandayken duraklama, cache:'no-store', bozuk/boş
   yanıtın hata sayılması ve son başarılı verinin korunması. Hiçbir değer
   uydurulmaz. kiv-freshness.js'ten SONRA yüklenmelidir. */
(function (global) {
  "use strict";

  var NOAA = {
    kp: "https://services.swpc.noaa.gov/json/planetary_k_index_1m.json",
    xray: "https://services.swpc.noaa.gov/json/goes/primary/xrays-6-hour.json",
    alerts: "https://services.swpc.noaa.gov/products/alerts.json",
  };
  var USGS_URL = "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_week.geojson";

  function getJson(url) {
    var F = global.kivFreshness;
    var p = F && F.fetchWithTimeout ? F.fetchWithTimeout(url, { cache: "no-store" }, 8000) : fetch(url, { cache: "no-store" });
    return p.then(function (r) {
      if (!r.ok) throw new Error("http " + r.status);
      return r.json();
    });
  }

  function settle(p) {
    return p.then(
      function (v) { return { ok: true, value: v }; },
      function (e) { return { ok: false, error: e }; }
    );
  }

  /* Periyodik görev: üst üste binmez, sekme gizliyken durur. */
  function poll(task, intervalMs) {
    var timer = null, busy = false;
    function tick() {
      if (busy) return;
      busy = true;
      Promise.resolve()
        .then(task)
        .catch(function () {})
        .then(function () { busy = false; });
    }
    function start() { if (task.purge) task.purge(); tick(); timer = setInterval(tick, intervalMs); }
    start();
    global.addEventListener("online", tick);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        if (timer) { clearInterval(timer); timer = null; }
      } else if (!timer) {
        start();
      }
    });
  }

  function parseUtc(s) {
    if (s == null) return null;
    var str = String(s).trim();
    if (!str) return null;
    str = str.replace(" ", "T");
    if (!/[zZ]|[+-]\d\d:\d\d$/.test(str)) str += "Z";
    var t = Date.parse(str);
    return isNaN(t) ? null : new Date(t);
  }

  function pickKp(raw) {
    if (!Array.isArray(raw) || !raw.length) throw new Error("kp: boş/geçersiz yanıt");
    for (var i = raw.length - 1; i >= 0; i--) {
      var e = raw[i] || {};
      var v = parseFloat(e.estimated_kp != null ? e.estimated_kp : e.kp_index);
      var t = parseUtc(e.time_tag);
      if (!isNaN(v) && t) return { kp: v, time: t };
    }
    throw new Error("kp: geçerli kayıt yok");
  }

  function pickXray(raw) {
    if (!Array.isArray(raw) || !raw.length) throw new Error("xray: boş/geçersiz yanıt");
    // 0.1-0.8 nm uzun dalga kanalı, NOAA'nın flare sınıflandırmasında kullandığı kanaldır.
    for (var i = raw.length - 1; i >= 0; i--) {
      var e = raw[i] || {};
      var f = parseFloat(e.flux);
      var t = parseUtc(e.time_tag);
      if (e.energy === "0.1-0.8nm" && !isNaN(f) && f > 0 && t) return { flux: f, time: t };
    }
    throw new Error("xray: 0.1-0.8nm kaydı yok");
  }

  function pickAlerts(raw) {
    if (!Array.isArray(raw)) throw new Error("alerts: geçersiz yanıt");
    // NOAA'nın sırasına güvenmeden, issue_datetime'a göre en yeniden eskiye.
    return raw
      .map(function (a) {
        return {
          product_id: a && a.product_id,
          issued: parseUtc(a && a.issue_datetime),
          message: String((a && a.message) || "").slice(0, 600),
        };
      })
      .sort(function (x, y) { return (y.issued ? y.issued.getTime() : 0) - (x.issued ? x.issued.getTime() : 0); })
      .slice(0, 10);
  }

  /**
   * onUpdate(state, meta)
   *  state = { kp:{kp,time,fetchedAt}|null, xray:{flux,time,fetchedAt}|null, alerts:{list,fetchedAt}|null }
   *  meta  = { checkedAt, failed:[...parça adları], allFailed:boolean }
   * Başarısız bir parça için son başarılı değer korunur (state'te kalır).
   */
  function watchNoaa(onUpdate, intervalMs) {
    var state = { kp: null, xray: null, alerts: null }, misses = 0;
    /* Ölçümü 20 dakikayı, uyarı listesi 30 dakikayı geçen parça silinir. */
    function fresh() { var n = Date.now(); if (state.kp && n - state.kp.time > 12e5) state.kp = null; if (state.xray && n - state.xray.time > 12e5) state.xray = null; if (state.alerts && n - state.alerts.fetchedAt > 18e5) state.alerts = null; }
    var round = 0, big = !!document.getElementById("sw-box");
    var task = function () {
      var slow = round++ % 5 === 0, keep = function (k) { return Promise.resolve({ ok: true, value: null, keep: true }); };   /* büyük dosyalar 5 turda bir */
      return Promise.all([settle(getJson(NOAA.kp)), slow && big ? settle(getJson(NOAA.xray)) : keep(), slow ? settle(getJson(NOAA.alerts)) : keep()]).then(function (rs) {
        var now = new Date(), failed = [];
        function apply(name, r, pick) {
          if (r.keep) return;
          if (!r.ok) { failed.push(name); if (name === "kp") { if (++misses > 1) state.kp = null; } return; }
          if (name === "kp") misses = 0;
          try {
            var v = pick(r.value);
            if (name === "alerts") v = { list: v };
            v.fetchedAt = now;
            state[name] = v;
          } catch (e) { failed.push(name); }
        }
        apply("kp", rs[0], pickKp);
        apply("xray", rs[1], pickXray);
        apply("alerts", rs[2], pickAlerts);
        fresh();
        onUpdate(state, { checkedAt: now, failed: failed, allFailed: false });
      });
    };
    task.purge = function () { var had = state.kp; fresh(); if (had && !state.kp) onUpdate(state, { checkedAt: new Date(), failed: [], allFailed: false }); };
    poll(task, intervalMs || 60 * 1000);
  }

  /**
   * onUpdate(state, meta)
   *  state = { events:[{id,time_utc,lat,lon,depth_km,mag,place,url}], generated:Date|null, fetchedAt } | null
   *  meta  = { checkedAt, error:boolean }
   * Hata durumunda son başarılı state korunur ve meta.error=true gelir.
   */
  function watchUsgs(onUpdate, intervalMs) {
    var state = null, misses = 0;
    var old = function () { return state && Date.now() - state.generated > 20 * 60 * 1000; };
    var task = function () {
      return getJson(USGS_URL).then(
        function (d) {
          if (!d || !Array.isArray(d.features)) throw new Error("usgs: geçersiz yanıt");
          var events = [];
          d.features.forEach(function (f) {
            var p = (f && f.properties) || {};
            var c = (f && f.geometry && f.geometry.coordinates) || [];
            if (typeof p.mag !== "number" || typeof p.time !== "number") return;
            events.push({
              id: f.id,
              time_utc: new Date(p.time).toISOString(),
              lat: typeof c[1] === "number" ? c[1] : null,
              lon: typeof c[0] === "number" ? c[0] : null,
              depth_km: typeof c[2] === "number" ? Math.round(c[2] * 10) / 10 : null,
              mag: p.mag,
              place: p.place || null,
              url: p.url || null,
            });
          });
          events.sort(function (a, b) { return a.time_utc < b.time_utc ? 1 : -1; });
          var gen = d.metadata && typeof d.metadata.generated === "number" ? new Date(d.metadata.generated) : null;
          if (!gen) throw new Error("usgs: zaman yok");
          misses = 0; state = { events: events, generated: gen, fetchedAt: new Date() }; if (old()) state = null;
          onUpdate(state, { checkedAt: new Date(), error: false });
        },
        function () {
          throw new Error("usgs");
        }
      ).catch(function () { if (++misses > 1 || old()) state = null; onUpdate(state, { checkedAt: new Date(), error: !state }); });
    };
    task.purge = function () { if (old()) { state = null; onUpdate(null, { checkedAt: new Date(), error: true }); } };
    poll(task, intervalMs || 60 * 1000);
  }

  global.kivLive = {
    watchNoaa: watchNoaa,
    watchUsgs: watchUsgs,
    sources: { noaa: NOAA, usgs: USGS_URL },
    _internal: { pickKp: pickKp, pickXray: pickXray, pickAlerts: pickAlerts, parseUtc: parseUtc },
  };
})(window);
