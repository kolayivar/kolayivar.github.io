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
    if (speaking) { speechSynthesis.cancel(); speaking = false; if (btn) btn.textContent = btn.dataset.read; return; }
    var main = document.querySelector("main") || document.body, parts = [];
    main.querySelectorAll("h1, h2, h3, p, li, td, th, summary, .md-big, .pr-next").forEach(function (el) { if (el.closest("script, style, [hidden], nav, .ez-ctl") || !el.offsetParent) return; var t = el.innerText.trim(); if (t && parts.indexOf(t) < 0) parts.push(t); });
    var text = parts.join(". ").slice(0, 12000); if (!text) return;
    var chunks = text.match(/[^.!?]{1,220}[.!?]?/g) || [text], voices = speechSynthesis.getVoices(), lang = EN ? "en" : "tr", v = voices.filter(function (x) { return x.lang && x.lang.toLowerCase().indexOf(lang) === 0; })[0];
    speechSynthesis.cancel(); speaking = true; if (btn) btn.textContent = btn.dataset.stop;
    chunks.forEach(function (c, i) { var u = new SpeechSynthesisUtterance(c.trim()); u.lang = EN ? "en-GB" : "tr-TR"; if (v) u.voice = v; u.rate = 0.95; if (i === chunks.length - 1) u.onend = function () { speaking = false; if (btn) btn.textContent = btn.dataset.read; }; speechSynthesis.speak(u); });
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
  function paintFav(btn) { var on = favs().some(function (x) { return x.u === location.pathname; }); btn.setAttribute("aria-pressed", String(on)); btn.innerHTML = '<svg class="i" aria-hidden="true"><use href="/brand/icons.svg?v=1#' + (on ? "star-filled" : "star") + '"/></svg>' + (on ? tx("Favorilerde", "In favourites") : tx("Favorilere ekle", "Add to favourites")); }
  function favBtn() {
    var row = document.querySelector(".thead .row, .cat-hero h1, .hero-tool h1"); if (!row || document.querySelector(".kv-fav-btn")) return;
    if (/^\/(en\/)?$/.test(location.pathname)) return;
    var b = document.createElement("button"); b.type = "button"; b.className = "kv-fav-btn"; paintFav(b);
    (row.classList.contains("row") ? row : row.parentNode).appendChild(b);
  }
  /* Yönetim paneli bağlantısı: duyuru, gizlenen araçlar, öne çıkanlar ve izinli, çerezsiz sayım.
     Panel kurulmadıysa (endpoint boş) hiçbir istek gönderilmez. */
  function admin() {
    fetch("/data/admin-config.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (c) {
      var ep = c && c.endpoint; if (!ep || !/^https:\/\/[a-z0-9.-]+$/i.test(ep)) return;
      fetch(ep + "/api/public/config").then(function (r) { return r.json(); }).then(function (pc) {
        (pc.hidden || []).forEach(function (h) { if (h === location.pathname) return; document.querySelectorAll('a[href="' + h + '"]').forEach(function (a) { var card = a.closest(".tool-card, .card, li"); (card || a).style.display = "none"; }); });
        if (pc.announce && pc.announce.text && !sessionStorage.getItem("kv_ann_closed")) {
          var d = document.createElement("div"); d.className = "kv-ann " + (pc.announce.tone || "info"); d.setAttribute("role", "status");
          var t = document.createElement(pc.announce.link ? "a" : "span"); t.textContent = pc.announce.text; if (pc.announce.link) t.href = pc.announce.link;
          var x = document.createElement("button"); x.type = "button"; x.setAttribute("aria-label", tx("Duyuruyu kapat", "Close")); x.textContent = "×"; x.onclick = function () { d.remove(); sessionStorage.setItem("kv_ann_closed", "1"); };
          d.appendChild(t); d.appendChild(x); var m = document.querySelector("main"); if (m) m.parentNode.insertBefore(d, m);
        }
        if (pc.featured && pc.featured.length) { document.dispatchEvent(new CustomEvent("kv-featured", { detail: pc.featured })); }
      }).catch(function () {});
      var choice = get("kv_privacy_choice_v1", null); if (!choice || !choice.analytics) return;   /* yalnızca analitik izni varsa */
      var sid = sessionStorage.getItem("kv_sid"), newSess = !sid; if (!sid) { sid = Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-6); sessionStorage.setItem("kv_sid", sid); }
      var isNew = !localStorage.getItem("kv_seen_v1"); try { localStorage.setItem("kv_seen_v1", "1"); } catch (e) {}
      var send = function (t, x) { var body = JSON.stringify(Object.assign({ t: t, p: location.pathname, r: t === "hit" ? document.referrer : "", n: t === "hit" && isNew ? 1 : 0, s: t === "hit" && newSess ? 1 : 0, sid: sid, l: document.documentElement.lang }, x || {}));
        try { fetch(ep + "/c", { method: "POST", body: body, headers: { "content-type": "text/plain" }, keepalive: true, credentials: "omit" }); } catch (e) {} };
      send("hit"); isNew = false; newSess = false;
      setInterval(function () { if (document.visibilityState === "visible") send("ping"); }, 60000);
      /* sayfa hızı (LCP, INP, CLS, TTFB): sayfa gizlenince bir kez gönderilir */
      var v = { cls: 0 }, sent = false, ob = function (t, f, o) { try { new PerformanceObserver(function (l) { l.getEntries().forEach(f); }).observe(Object.assign({ type: t, buffered: true }, o || {})); } catch (e) {} };
      ob("largest-contentful-paint", function (e) { v.lcp = Math.round(e.startTime); }); ob("layout-shift", function (e) { if (!e.hadRecentInput) v.cls += e.value; }); ob("event", function (e) { if (e.interactionId) v.inp = Math.max(v.inp || 0, Math.round(e.duration)); }, { durationThreshold: 40 });
      var nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0]; if (nav) v.ttfb = Math.round(nav.responseStart);
      document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden" && !sent && v.lcp) { sent = true; v.cls = Math.round(v.cls * 1000) / 1000; send("v", v); } });
      var errs = 0; window.addEventListener("error", function (e) { if (e.message && String(e.filename || "").indexOf(location.origin) === 0 && errs++ < 2) send("e", { m: e.message.slice(0, 200) + " (" + e.filename.replace(location.origin, "").replace(/\?.*/, "") + ":" + e.lineno + ")" }); });
    }).catch(function () {});
  }
  var go = function () { fab(); favBtn(); apply(root.classList.contains("kv-easy")); admin(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();
