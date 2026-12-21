/* İnternet Hız Testi + IP ve Ağ Bilgisi — sayfa hangi araçsa (data-tool) onu çalıştırır. */
(function () {
  "use strict";
  var K = window.KV, EN = K.EN, $ = function (q) { return document.querySelector(q); };
  function nc() { var c = navigator.connection || {}; return c; }
  /* ---------- Hız testi: sitenin kendi sunucusundan (GitHub Pages CDN) dosya indirir ---------- */
  if ($("#st-go")) {
    var FILES = ["/lib/pdf.worker.js", "/lib/pdf.js", "/lib/pdf-lib.min.js", "/lib/jszip.min.js"];
    async function ping() {
      var t = [];
      for (var i = 0; i < 6; i++) { var s = performance.now(); await fetch("/favicon.ico?p=" + Date.now() + i, { cache: "no-store", method: "HEAD" }); t.push(performance.now() - s); }
      t.sort(function (a, b) { return a - b; }); var med = t[Math.floor(t.length / 2)], jit = t.slice(1).reduce(function (a, v, i) { return a + Math.abs(v - t[i]); }, 0) / (t.length - 1);
      return { ping: med, jitter: jit };
    }
    async function dl(onp) {
      var bytes = 0, start = performance.now(), deadline = start + 8000, i = 0;
      while (performance.now() < deadline && i < 24) {
        var r = await fetch(FILES[i % FILES.length] + "?st=" + Date.now() + "-" + i, { cache: "no-store" }), rd = r.body.getReader();
        for (;;) { var x = await rd.read(); if (x.done) break; bytes += x.value.length; onp(bytes * 8 / ((performance.now() - start) / 1000) / 1e6); if (performance.now() > deadline) { rd.cancel(); break; } }
        i++;
      }
      return { mbps: bytes * 8 / ((performance.now() - start) / 1000) / 1e6, bytes: bytes };
    }
    $("#st-go").addEventListener("click", async function () {
      var b = this; b.disabled = true; $("#st-msg").textContent = EN ? "Measuring latency…" : "Gecikme ölçülüyor…";
      try {
        var p = await ping(); $("#st-ping").textContent = Math.round(p.ping) + " ms"; $("#st-jit").textContent = Math.round(p.jitter) + " ms";
        $("#st-msg").textContent = EN ? "Measuring download speed (about 8 seconds)…" : "İndirme hızı ölçülüyor (yaklaşık 8 saniye)…";
        var d = await dl(function (m) { $("#st-down").textContent = m.toFixed(1) + " Mbps"; });
        $("#st-down").textContent = d.mbps.toFixed(1) + " Mbps";
        $("#st-msg").textContent = (EN ? "Done. Downloaded " : "Tamamlandı. İndirilen veri: ") + K.fmtBytes(d.bytes) + ".";
      } catch (e) { $("#st-msg").textContent = EN ? "The test could not finish. Check your connection and try again." : "Test tamamlanamadı. Bağlantını kontrol edip tekrar dene."; }
      b.disabled = false;
    });
    var c = nc(); $("#st-info").textContent = c.effectiveType ? (EN ? "Browser estimate: " : "Tarayıcı tahmini: ") + c.effectiveType.toUpperCase() + (c.downlink ? " · ~" + c.downlink + " Mbps" : "") + (c.rtt ? " · ~" + c.rtt + " ms" : "") : "";
  }
  /* ---------- IP ve ağ bilgisi ---------- */
  if ($("#ip-go")) {
    function row(k, v) { return "<tr><th scope=\"row\">" + k + "</th><td>" + K.esc(v == null || v === "" ? "–" : v) + "</td></tr>"; }
    function local() {
      var c = nc(), tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      return row(EN ? "Browser language" : "Tarayıcı dili", navigator.language) + row(EN ? "Time zone" : "Saat dilimi", tz) + row(EN ? "Screen" : "Ekran", screen.width + "×" + screen.height + " @" + (window.devicePixelRatio || 1) + "x") +
        row(EN ? "Connection (estimate)" : "Bağlantı (tahmin)", c.effectiveType ? c.effectiveType.toUpperCase() + (c.downlink ? ", ~" + c.downlink + " Mbps" : "") : "") + row(EN ? "Online" : "Çevrim içi", navigator.onLine ? (EN ? "Yes" : "Evet") : (EN ? "No" : "Hayır")) +
        row(EN ? "Cookies enabled" : "Çerezler açık", navigator.cookieEnabled ? (EN ? "Yes" : "Evet") : (EN ? "No" : "Hayır")) + row("User agent", navigator.userAgent);
    }
    $("#ip-local").innerHTML = local();
    $("#ip-go").addEventListener("click", async function () {
      var b = this; b.disabled = true; $("#ip-msg").textContent = EN ? "Asking ipify and ipapi.co…" : "ipify ve ipapi.co'ya soruluyor…";
      var html = "";
      try {
        var ctl = new AbortController(), to = setTimeout(function () { ctl.abort(); }, 8000);
        var r4 = await fetch("https://api.ipify.org?format=json", { signal: ctl.signal }).then(function (r) { return r.json(); }); clearTimeout(to);
        html += row(EN ? "Public IP address" : "Genel IP adresin", r4.ip);
        try {
          var g = await fetch("https://ipapi.co/json/").then(function (r) { if (!r.ok) throw 0; return r.json(); });
          if (!g.error) html += row(EN ? "Approximate location" : "Yaklaşık konum", [g.city, g.region, g.country_name].filter(Boolean).join(", ")) + row(EN ? "Internet provider" : "İnternet sağlayıcı", g.org) + row("ASN", g.asn);
        } catch (e) { html += row(EN ? "Location / provider" : "Konum / sağlayıcı", EN ? "Not available right now (service limit)." : "Şu an alınamadı (servis sınırı)."); }
        $("#ip-msg").textContent = EN ? "Location is estimated from the IP address and is often only city-level or less." : "Konum IP adresinden tahmin edilir; çoğunlukla şehir düzeyinde ya da daha az kesindir.";
      } catch (e) { $("#ip-msg").textContent = EN ? "The IP service could not be reached (an ad blocker or network filter may block it)." : "IP servisine ulaşılamadı (reklam engelleyici ya da ağ filtresi engelliyor olabilir)."; }
      $("#ip-public").innerHTML = html; b.disabled = false;
    });
  }
})();
