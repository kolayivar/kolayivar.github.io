/* Kolayı Var — site geneli: Kolay görünüm (erişilebilirlik modu), sesli okuma ve favoriler.
   Tercihler yalnızca bu tarayıcıda saklanır. */
(function () {
  "use strict";
  var EN = document.documentElement.lang === "en", tx = function (a, b) { return EN ? b : a; };
  var KEY = "kv_easy_v1", FAV = "kv_favs_v1", root = document.documentElement;
  var get = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
  var set = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  function apply(on) { root.classList.toggle("kv-easy", !!on); document.querySelectorAll(".ez-toggle").forEach(function (b) { b.textContent = on ? b.dataset.off : b.dataset.on; b.setAttribute("aria-pressed", String(!!on)); }); var f = document.getElementById("kv-easy-fab"); if (f) f.setAttribute("aria-pressed", String(!!on)); }
  apply(get(KEY, false));
  function toggle() { var on = !root.classList.contains("kv-easy"); set(KEY, on); apply(on); }
  /* sesli okuma */
  var speaking = false;
  function readAloud(btn) {
    if (!("speechSynthesis" in window)) { alert(tx("Tarayıcın sesli okumayı desteklemiyor.", "Your browser does not support reading aloud.")); return; }
    if (speaking) { speechSynthesis.cancel(); speaking = false; if (btn) btn.textContent = "🔊 " + btn.dataset.read; return; }
    var main = document.querySelector("main") || document.body, parts = [];
    main.querySelectorAll("h1, h2, h3, p, li, td, th, summary, .md-big, .pr-next").forEach(function (el) { if (el.closest("script, style, [hidden], nav, .ez-ctl") || !el.offsetParent) return; var t = el.innerText.trim(); if (t && parts.indexOf(t) < 0) parts.push(t); });
    var text = parts.join(". ").slice(0, 12000); if (!text) return;
    var chunks = text.match(/[^.!?]{1,220}[.!?]?/g) || [text], voices = speechSynthesis.getVoices(), lang = EN ? "en" : "tr", v = voices.filter(function (x) { return x.lang && x.lang.toLowerCase().indexOf(lang) === 0; })[0];
    speechSynthesis.cancel(); speaking = true; if (btn) btn.textContent = "⏹ " + btn.dataset.stop;
    chunks.forEach(function (c, i) { var u = new SpeechSynthesisUtterance(c.trim()); u.lang = EN ? "en-GB" : "tr-TR"; if (v) u.voice = v; u.rate = 0.95; if (i === chunks.length - 1) u.onend = function () { speaking = false; if (btn) btn.textContent = "🔊 " + btn.dataset.read; }; speechSynthesis.speak(u); });
  }
  document.addEventListener("click", function (e) {
    var t = e.target.closest(".ez-toggle, #kv-easy-fab"); if (t) { toggle(); return; }
    var r = e.target.closest(".ez-read"); if (r) { readAloud(r); return; }
    var f = e.target.closest(".kv-fav-btn"); if (f) { favToggle(f); }
  });
  /* yüzen düğme: her sayfada */
  function fab() {
    if (document.getElementById("kv-easy-fab")) return;
    var b = document.createElement("button"); b.type = "button"; b.id = "kv-easy-fab"; b.className = "kv-easy-fab";
    b.setAttribute("aria-label", tx("Kolay görünüm: büyük yazı ve yüksek kontrast", "Easy view: large text and high contrast")); b.setAttribute("aria-pressed", String(root.classList.contains("kv-easy")));
    b.title = tx("Kolay görünüm", "Easy view"); b.textContent = "Aa"; document.body.appendChild(b);
  }
  /* favoriler: araç sayfalarında başlığın yanına */
  function favs() { return get(FAV, []); }
  function favToggle(btn) {
    var list = favs(), u = location.pathname, i = list.findIndex(function (x) { return x.u === u; });
    if (i > -1) list.splice(i, 1); else list.unshift({ u: u, t: (document.querySelector("h1") || {}).textContent || document.title });
    set(FAV, list.slice(0, 30)); paintFav(btn);
  }
  function paintFav(btn) { var on = favs().some(function (x) { return x.u === location.pathname; }); btn.setAttribute("aria-pressed", String(on)); btn.textContent = on ? tx("★ Favorilerde", "★ In favourites") : tx("☆ Favorilere ekle", "☆ Add to favourites"); }
  function favBtn() {
    var row = document.querySelector(".thead .row, .cat-hero h1, .hero-tool h1"); if (!row || document.querySelector(".kv-fav-btn")) return;
    if (/^\/(en\/)?$/.test(location.pathname)) return;
    var b = document.createElement("button"); b.type = "button"; b.className = "kv-fav-btn"; paintFav(b);
    (row.classList.contains("row") ? row : row.parentNode).appendChild(b);
  }
  /* Yönetim paneli bağlantısı: duyuru, gizlenen araçlar, öne çıkanlar ve izinli, çerezsiz sayım.
     Panel kurulmadıysa (endpoint boş) hiçbir istek gönderilmez. */
  /* Ziyaret sayımı: yalnızca consent.js'teki ayrı sayım izni açıkça verilmişse çalışır (Google Analytics izni yetmez).
     İzin yoksa, okunamıyorsa, tarayıcı saklama yapamıyorsa ya da "beni izleme" sinyali varsa hiçbir istek gitmez. İzin her gönderimden önce yeniden okunur. */
  function sayac(ep) {
    var K = window.kvSayim, bos = 18e5, DUR = "kv_sayac_dur", OT = "kv_oturum", SON = "kv_son_gun"; if (!K) return;
    var izin = function () { return K.izin() && !navigator.globalPrivacyControl && navigator.doNotTrack !== "1"; };
    var unut = function () { try { sessionStorage.removeItem(OT); sessionStorage.removeItem(DUR); sessionStorage.removeItem("kv_sid"); } catch (e) {} try { localStorage.removeItem(SON); localStorage.removeItem("kv_seen_v1"); } catch (e) {} };
    var gun = function () { return new Date(Date.now() + 108e5).toISOString().slice(0, 10); };
    var no = function () { var o = null; try { o = JSON.parse(sessionStorage.getItem(OT)); } catch (e) {}
      if (!o || !/^[a-f0-9]{24}$/.test(o.id) || !(Date.now() - o.t < bos)) o = { id: Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(12)), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("") };
      o.t = Date.now(); sessionStorage.setItem(OT, JSON.stringify(o)); return o.id; };
    var yolla = function (t) { if (!izin()) { unut(); return; } try {
      if (Date.now() - (+sessionStorage.getItem(DUR) || 0) < bos) return;   /* panelde sayım kapalıysa bu sekme 30 dakika hiç istek göndermez */
      var id = no(), g = gun(), b = { t: t, p: location.pathname, sid: id, iz: 1 };   /* saklama çalışmıyorsa no() hata verir, istek gitmez */
      if (t === "bye" && navigator.sendBeacon) { navigator.sendBeacon(ep + "/c", JSON.stringify(b)); return; }
      if (t === "hit") { var s = localStorage.getItem(SON), f = s ? Math.round((Date.parse(g) - Date.parse(s)) / 864e5) : 31; if (s !== g) b.u = f >= 1 && f <= 30 ? f : 31; }
      fetch(ep + "/c", { method: "POST", body: JSON.stringify(b), headers: { "content-type": "text/plain" }, keepalive: true, credentials: "omit", referrerPolicy: "origin" }).then(function (r) { if (r.status === 202 && izin()) sessionStorage.setItem(DUR, Date.now()); if (r.status === 204 && b.u && izin()) localStorage.setItem(SON, g); }).catch(function () {});
    } catch (e) {} };
    var acik = false, bak = function () { var z = izin(); if (!z) unut(); if (z && !acik) yolla("hit"); acik = z; };
    bak(); document.addEventListener("kv-sayim", bak); addEventListener("storage", function (e) { if (!e.key || e.key === K.KEY) bak(); });
    setInterval(function () { if (acik && document.visibilityState === "visible") yolla("ping"); }, 60000);
    addEventListener("pagehide", function () { if (acik && izin()) yolla("bye"); }); addEventListener("pageshow", function (e) { if (e.persisted) { acik = false; bak(); } });
  }
  /* Temel istatistik: cihaza hiçbir şey yazmaz, kimlik üretmez; sunucu yalnızca günlük toplamları artırır.
     "Yalnızca gerekli" diyen, sayılmak istemeyen ya da takip koruması sinyali açık ziyaretçide hiç çalışmaz. Yenileme ve geri tuşu yeni görüntüleme sayılmaz. */
  function temel(ep) {
    var K = window.kvSayim; if (!K || !K.temel) return; var dur = false;
    var izin = function () { return !dur && K.temel() && !navigator.globalPrivacyControl && navigator.doNotTrack !== "1" && !navigator.webdriver; };
    var nav = (performance.getEntriesByType && performance.getEntriesByType("navigation")[0] || {}).type || "navigate", ref = "", ac = nav === "navigate"; try { ref = document.referrer ? new URL(document.referrer).hostname.toLowerCase() : ""; } catch (e) {}
    var kay = !ref ? "dogrudan" : /(^|\.)google\./.test(ref) || ref === "com.google.android.googlequicksearchbox" ? "google" : /(^|\.)(bing|yandex|duckduckgo|ecosia|yahoo|brave|startpage|qwant|baidu)\./.test(ref) ? "arama" : /(^|\.)(chatgpt|openai|claude|perplexity|gemini|copilot)\./.test(ref) ? "yapay" : /(^|\.)(facebook|instagram|twitter|x|t|youtube|linkedin|lnkd|reddit|pinterest|tiktok|whatsapp|telegram|threads)\.(com|co|net|org|me|in)$/.test(ref) ? "sosyal" : "site";
    var yolla = function (b, son) { if (!izin()) return; b.p = location.pathname; var j = JSON.stringify(b);
      try { if (son && navigator.sendBeacon) { navigator.sendBeacon(ep + "/t", j); return; } fetch(ep + "/t", { method: "POST", body: j, headers: { "content-type": "text/plain" }, keepalive: true, credentials: "omit", referrerPolicy: "origin" }).then(function (r) { if (r.status === 202) dur = true; }).catch(function () {}); } catch (e) {} };
    var bas = document.visibilityState === "visible" ? Date.now() : 0, ilk = ac, kul = 0;
    if (ac) yolla({ t: "ac", z: ref === location.hostname ? 0 : 1, c: matchMedia("(max-width:900px)").matches ? "m" : "d", r: kay }); else yolla({ t: "bak" });
    var cik = function () { if (!bas) return; var s = Math.round((Date.now() - bas) / 1000); bas = 0; yolla({ t: "cik", s: s, f: ilk ? 1 : 0, e: kul === 1 ? 1 : 0 }, true); ilk = false; if (kul === 1) kul = 2; };
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") cik(); else if (!bas) bas = Date.now(); }); addEventListener("pagehide", cik); addEventListener("pageshow", function (e) { if (e.persisted && !bas) bas = Date.now(); });
    var et = function (e) { if (!kul && e.isTrusted && e.target.closest && e.target.closest("main") && (e.type === "input" || e.type === "change" || e.target.closest("button:not(.kv-fav-btn):not(.ez-toggle):not(.ez-read)"))) kul = 1; };
    ["input", "change", "click"].forEach(function (t) { document.addEventListener(t, et, true); });
    setInterval(function () { if (document.visibilityState === "visible") yolla({ t: "bak" }); }, 60000);
  }
  function admin() {
    fetch("/data/admin-config.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (c) {
      var ep = c && c.endpoint; if (!ep || !/^https:\/\/[a-z0-9.-]+$/i.test(ep)) return;
      /* Duyuru, gizleme ve öne çıkarma panelden siteye kendiliğinden işlemez; yalnızca admin-config.json içinde "content": true varsa okunur. */
      if (c.content === true) fetch(ep + "/api/public/config").then(function (r) { return r.json(); }).then(function (pc) {
        (pc.hidden || []).forEach(function (h) { if (h === location.pathname) return; document.querySelectorAll('a[href="' + h + '"]').forEach(function (a) { var card = a.closest(".tool-card, .card, li"); (card || a).style.display = "none"; }); });
        if (pc.announce && pc.announce.text && !sessionStorage.getItem("kv_ann_closed")) {
          var d = document.createElement("div"); d.className = "kv-ann " + (pc.announce.tone || "info"); d.setAttribute("role", "status");
          var t = document.createElement(pc.announce.link ? "a" : "span"); t.textContent = pc.announce.text; if (pc.announce.link) t.href = pc.announce.link;
          var x = document.createElement("button"); x.type = "button"; x.setAttribute("aria-label", tx("Duyuruyu kapat", "Close")); x.textContent = "×"; x.onclick = function () { d.remove(); sessionStorage.setItem("kv_ann_closed", "1"); };
          d.appendChild(t); d.appendChild(x); var m = document.querySelector("main"); if (m) m.parentNode.insertBefore(d, m);
        }
        if (pc.featured && pc.featured.length) { document.dispatchEvent(new CustomEvent("kv-featured", { detail: pc.featured })); }
      }).catch(function () {});
      temel(ep);
      sayac(ep);
    }).catch(function () {});
  }
  var go = function () { fab(); favBtn(); apply(root.classList.contains("kv-easy")); admin(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();
