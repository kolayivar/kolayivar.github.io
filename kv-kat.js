/* Kategori sayfası: bu kategoride ara. Yazdıkça eşleşen araçlar kalır; hiçbir şey gönderilmez. */
(function () {
  "use strict";
  var EN = document.documentElement.lang === "en", h = document.querySelector(".cat-show .cs-jump"), K = [].slice.call(document.querySelectorAll(".subcat-block .tool-card")); if (!h || K.length < 6) return;
  var sade = function (s) { return s.toLocaleLowerCase("tr").replace(/ı/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }, V = K.map(function (k) { return sade(k.textContent); });
  var f = document.createElement("div"); f.className = "kat-ara"; f.setAttribute("role", "search");
  f.innerHTML = '<svg class="ki" aria-hidden="true"><use href="/brand/icons.svg?v=2#search"/></svg><input type="search" autocomplete="off" enterkeyhint="search"><p role="status" aria-live="polite"></p>';
  var q = f.querySelector("input"), d = f.querySelector("p"); q.placeholder = EN ? "Search these " + K.length + " tools" : "Bu " + K.length + " araçta ara"; q.setAttribute("aria-label", q.placeholder);
  h.parentNode.insertBefore(f, h); h.hidden = true; h.style.display = "none";
  var B = [].slice.call(document.querySelectorAll(".subcat-block")), diger = document.querySelectorAll(".cs-spot,.subcat-tabs,.cat-guide");
  var ara = function () {
    var w = sade(q.value).split(/\s+/).filter(Boolean), n = 0; K.forEach(function (k, i) { var ok = w.every(function (x) { return V[i].indexOf(x) > -1; }); k.classList.toggle("kat-yok", !ok); if (ok) n++; });
    B.forEach(function (b) { b.classList.toggle("kat-yok", !b.querySelector(".tool-card:not(.kat-yok)")); }); [].forEach.call(diger, function (x) { x.classList.toggle("kat-yok", w.length > 0); });
    d.textContent = !w.length ? "" : n ? n + (EN ? (n === 1 ? " tool found" : " tools found") : " araç bulundu") : EN ? "Nothing here. Try the site search at the top." : "Bu kategoride yok. Üstteki aramayı dene.";
  };
  q.addEventListener("input", ara); q.addEventListener("keydown", function (e) { if (e.key === "Enter") { var k = K.filter(function (x) { return !x.classList.contains("kat-yok"); }); if (q.value && k.length) { e.preventDefault(); if (k.length === 1) location.href = k[0].href; else k[0].focus(); } } });
})();
