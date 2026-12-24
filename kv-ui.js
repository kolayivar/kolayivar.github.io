/* Kolayı Var — ortak arayüz: menü, arama, kategori süzgeci, çerez ayarı. */
(function () {
  "use strict";
  var EN = document.documentElement.lang === "en", tx = function (a, b) { return EN ? b : a; }, LOC = EN ? "en-GB" : "tr-TR", $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  /* "maas", "doviz", "ihbar tazminati" gibi Türkçe karaktersiz yazımlar da eşleşir */
  var fold = function (s) { return String(s || "").toLocaleLowerCase(LOC).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i"); };
  var icon = function (n) { return '<svg class="i" aria-hidden="true"><use href="/brand/icons.svg?v=1#' + n + '"/></svg>'; }, esc = function (s) { return String(s || "").replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); };

  /* ---- masaüstü menü ---- */
  var items = $$(".nav-item"), closeAll = function (x) { items.forEach(function (i) { if (i !== x) { i.classList.remove("open"); $(".nav-btn", i).setAttribute("aria-expanded", "false"); } }); }, tm;
  items.forEach(function (i) { var b = $(".nav-btn", i); var set = function (o) { closeAll(i); i.classList.toggle("open", o); b.setAttribute("aria-expanded", String(o)); };
    b.addEventListener("click", function () { set(!i.classList.contains("open") || i.dataset.h === "1"); i.dataset.h = ""; });
    if (matchMedia("(hover:hover)").matches) { i.addEventListener("pointerenter", function () { clearTimeout(tm); tm = setTimeout(function () { set(true); i.dataset.h = "1"; }, $(".nav-item.open") ? 60 : 160); }); i.addEventListener("pointerleave", function () { clearTimeout(tm); tm = setTimeout(function () { set(false); }, 220); }); } });
  document.addEventListener("click", function (e) { if (!e.target.closest(".nav-item")) closeAll(); });

  /* ---- katmanlar (arama, mobil menü): odak içeride kalır, Esc kapatır, odak geri döner ---- */
  var openL = null, back = null;
  function layer(el, on, foc) { if (!el) return; if (on) { back = document.activeElement; el.hidden = false; openL = el; document.documentElement.classList.add("kv-lock"); setTimeout(function () { (foc || $("a,button,input", el)).focus(); }, 30); } else { el.hidden = true; openL = null; document.documentElement.classList.remove("kv-lock"); if (back && back.focus) back.focus(); } var m = $("[data-open-mobile]"); if (m) m.setAttribute("aria-expanded", String(!!on && el.id === "mobilePanel")); }
  var so = $("#searchOverlay"), mo = $("#mobilePanel");
  document.addEventListener("click", function (e) { var t = e.target;
    if (t.closest("[data-open-search]")) return layer(so, true, $("input", so)); if (t.closest("[data-open-mobile]")) return layer(mo, true, $("[data-close-mobile]", mo));
    if (t.closest("[data-close-search]") || t === so) return layer(so, false); if (t.closest("[data-close-mobile]") || t === mo) return layer(mo, false);
    if (t.closest("[data-kv-cookies]")) { var c = $("#kv-consent-tab"); if (c) c.click(); else { var p = $("#kv-consent"); if (p) p.hidden = false; } } });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { if (openL) layer(openL, false); else { var o = $(".nav-item.open"); closeAll(); if (o) $(".nav-btn", o).focus(); } $$(".kv-sr").forEach(function (r) { r.classList.remove("on"); }); }
    if (e.key === "/" && !openL && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName) && !(document.activeElement || {}).isContentEditable) { e.preventDefault(); layer(so, true, $("input", so)); }
    if (e.key === "Tab" && openL) { var f = $$("a[href],button,input", openL).filter(function (x) { return x.offsetParent; }), a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } });

  /* ---- arama ---- */
  var DATA = null, wait = null; function load() { return wait || (wait = fetch("/data/tools-" + (EN ? "en" : "tr") + ".json?v=10").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { DATA = d.map(function (x) { return { u: x[0], t: x[1], d: x[2], i: x[3], c: x[4], fs: fold(x[1]), ft: fold(x[1] + " " + x[5]), fd: fold(x[2] + " " + x[4] + " " + x[0].replace(/[\/-]/g, " ")) }; }); }).catch(function (e) { wait = null; throw e; })); }
  function find(q) { q = fold(q).trim(); if (!q) return []; var w = q.split(/\s+/); return DATA.map(function (x, n) { var s = 0; if (x.ft.indexOf(q) === 0) s = 100; else if (x.ft.indexOf(" " + q) > -1) s = 80; else if (w.every(function (y) { return x.ft.indexOf(y) > -1; })) s = 60; else if (w.every(function (y) { return (x.ft + " " + x.fd).indexOf(y) > -1; })) s = 30; else { var h = w.filter(function (y) { return y.length > 3 && x.ft.indexOf(y.slice(0, Math.max(4, y.length - 2))) > -1; }).length; s = h ? 8 + h : 0; } if (s > 20 && w.every(function (y) { return (" " + x.fs).indexOf(" " + y) > -1; })) s += 15; return [s - n / 100, x, s]; }).filter(function (r) { return r[2] > 0; }).sort(function (a, b) { return b[0] - a[0]; }).slice(0, 8).map(function (r) { return r[1]; }); }
  $$("[data-kv-search]").forEach(function (inp, n) {
    var box = inp.closest(".hq,.kv-sd").querySelector("[data-kv-results]"), cur = -1, id = "kvr" + n; box.id = id; box.setAttribute("role", "listbox"); inp.setAttribute("role", "combobox"); inp.setAttribute("aria-controls", id); inp.setAttribute("aria-expanded", "false"); inp.setAttribute("aria-autocomplete", "list");
    function draw() { var q = inp.value; cur = -1; inp.removeAttribute("aria-activedescendant"); if (!q.trim()) { box.innerHTML = ""; box.classList.remove("on"); inp.setAttribute("aria-expanded", "false"); return; }
      load().then(function () { if (inp.value !== q) return; var r = find(q); box.innerHTML = r.length ? r.map(function (x, k) { return '<a role="option" aria-selected="false" id="' + id + "-" + k + '" href="' + x.u + '"><span class="ti">' + icon(x.i) + "</span><span><b>" + esc(x.t) + "</b><small>" + esc(x.d) + "</small></span><em>" + esc(x.c) + "</em></a>"; }).join("") : '<p class="note">' + tx("Bu aramayla eşleşen araç yok. ", "No tool matches this search. ") + '<a href="' + tx("/araclar/", "/en/tools/") + '">' + tx("Tüm araçlara bak", "Browse all tools") + "</a></p>"; box.classList.add("on"); inp.setAttribute("aria-expanded", "true"); }).catch(function () { box.innerHTML = '<p class="note">' + tx("Arama listesi yüklenemedi. Bağlantını kontrol et.", "The search list could not load. Check your connection.") + "</p>"; box.classList.add("on"); }); }
    inp.addEventListener("focus", function () { load().catch(function () {}); if (inp.value) draw(); }); inp.addEventListener("input", draw);
    inp.addEventListener("keydown", function (e) { var o = $$("a[role=option]", box); if (e.key === "ArrowDown" || e.key === "ArrowUp") { if (!o.length) return; e.preventDefault(); cur = (cur + (e.key === "ArrowDown" ? 1 : -1) + o.length) % o.length; o.forEach(function (a, k) { a.setAttribute("aria-selected", String(k === cur)); }); inp.setAttribute("aria-activedescendant", o[cur].id); o[cur].scrollIntoView({ block: "nearest" }); } else if (e.key === "Enter") { e.preventDefault(); go(); } });
    function go() { var o = $$("a[role=option]", box); if (o.length) location.href = o[Math.max(0, cur)].href; else inp.focus(); }
    var g = inp.parentNode.querySelector("[data-kv-go]"); if (g) g.addEventListener("click", go);
    if (inp.closest(".hq")) document.addEventListener("click", function (e) { if (!e.target.closest(".hq")) box.classList.remove("on"); });
  });
  /* son kullanılanlar (yalnızca bu tarayıcıda) */
  if (document.body.classList.contains("pg-tool")) try { var h1 = $("h1"), l = JSON.parse(localStorage.getItem("kv_recent_tools_v1") || "[]"); l = (Array.isArray(l) ? l : []).filter(function (x) { return x && x.href !== location.pathname; }); l.unshift({ href: location.pathname, title: h1 ? h1.textContent.trim() : document.title }); localStorage.setItem("kv_recent_tools_v1", JSON.stringify(l.slice(0, 8))); } catch (e) {}

  /* ---- kategori ve dizin: ara, süz, sırala ---- */
  $$("[data-kv-filter]").forEach(function (bar) { var root = bar.parentNode, secs = $$(".cats-l .cg", root), none = $(".none", root), inp = $("input", bar), sel = $("select", bar), g = "", orig = secs.map(function (s) { return $$(".tr", s); });
    function run() { var q = fold(inp.value).trim().split(/\s+/).filter(Boolean), any = false; secs.forEach(function (s, k) { var list = $(".tl", s), rows = orig[k].slice(), n = 0; if (sel.value === "az") rows.sort(function (a, b) { return a.dataset.n.localeCompare(b.dataset.n, LOC); }); if (sel.value === "new") rows.sort(function (a, b) { return b.dataset.new - a.dataset.new; }); rows.forEach(function (r) { list.appendChild(r); var t = r._f || (r._f = fold(r.textContent)), on = q.every(function (w) { return t.indexOf(w) > -1; }); r.hidden = !on; if (on) n++; }); s.hidden = !n || (g && s.id !== g); if (!s.hidden) any = true; }); none.hidden = any; }
    inp.addEventListener("input", run); sel.addEventListener("change", run); $$("button[data-g]", bar).forEach(function (b) { b.addEventListener("click", function () { g = b.dataset.g; $$("button[data-g]", bar).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); run(); }); }); if (inp.value || sel.value) run(); });
})();
