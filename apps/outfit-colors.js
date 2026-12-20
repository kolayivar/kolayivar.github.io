/* Kıyafet Renk Uyumu / Outfit Color Matcher — Kolayı Var
   Renk çemberi kurallarıyla (nötr, ton sür ton, analog, tamamlayıcı, üçlü) seçilen
   parçaya uyan renkleri önerir. Öneriler, gardıroplarda yaygın renk adlarına eşlenir. */
(function () {
  "use strict";
  var EN = document.documentElement.lang === "en";
  // [tr ad, en ad, hex] — gardıroplarda yaygın renkler
  var NAMED = [
    ["Siyah", "Black", "#1c1c1e"], ["Beyaz", "White", "#f7f7f5"], ["Krem", "Cream", "#efe6d2"], ["Açık gri", "Light grey", "#c9cbcd"],
    ["Antrasit", "Charcoal", "#4a4d52"], ["Lacivert", "Navy", "#1f2a44"], ["Kot mavisi", "Denim blue", "#3c5a80"], ["Açık mavi", "Light blue", "#a9c7e3"],
    ["Bej", "Beige", "#d8c3a5"], ["Deve tüyü", "Camel", "#b88a5a"], ["Kahverengi", "Brown", "#6b4a33"], ["Haki", "Khaki", "#8a8558"],
    ["Zeytin yeşili", "Olive", "#6b6b3a"], ["Zümrüt", "Emerald", "#1f7a5a"], ["Mint", "Mint", "#a8dcc4"], ["Bordo", "Burgundy", "#6e1f2e"],
    ["Kırmızı", "Red", "#c8282e"], ["Mercan", "Coral", "#ee7b62"], ["Pudra pembe", "Dusty pink", "#e3b5b0"], ["Fuşya", "Fuchsia", "#c2307a"],
    ["Lila", "Lilac", "#b9a6d6"], ["Mor", "Purple", "#5d3a7e"], ["Hardal", "Mustard", "#c99a2e"], ["Sarı", "Yellow", "#f0cf45"],
    ["Turuncu", "Orange", "#e0742a"], ["Taba", "Tan", "#a8693a"], ["Petrol mavisi", "Teal", "#1f6670"], ["Gül kurusu", "Rose brown", "#b07a7a"]
  ];
  var NEUTRAL = ["#1c1c1e", "#f7f7f5", "#efe6d2", "#c9cbcd", "#4a4d52", "#1f2a44", "#d8c3a5", "#b88a5a", "#3c5a80"];
  var T = EN ? {
    pick: "Choose the main piece's colour", schemes: {
      neutral: ["Safe with neutrals", "The easiest combination: your colour stays the focus and neutrals calm it down. Good for work and everyday wear."],
      mono: ["Tone on tone", "Lighter and darker shades of the same colour. Looks long and tidy; vary the fabric texture so it does not look flat."],
      analog: ["Neighbouring colours", "Colours next to each other on the colour wheel. Soft and harmonious; let one of them lead."],
      comp: ["Contrast (complementary)", "The opposite colour on the wheel. Striking; use it in small amounts such as a scarf, bag or shoes."],
      triad: ["Three-way balance (triadic)", "Three colours evenly spaced on the wheel. Lively and bold; keep two of them muted."]
    }, roles: ["Main piece", "Second piece", "Accessory"], rule: "60–30–10 guide: about 60% main colour, 30% second colour, 10% accent.",
    custom: "Or pick any colour", nearest: "closest named colour", copy: "Copy colour codes", copied: "Copied"
  } : {
    pick: "Ana parçanın rengini seç", schemes: {
      neutral: ["Nötrlerle güvenli uyum", "En kolay kombin: senin rengin öne çıkar, nötr renkler onu dengeler. İş ve günlük kullanım için uygun."],
      mono: ["Ton sür ton", "Aynı rengin açık ve koyu tonları. Boyu uzun ve düzenli gösterir; düz görünmemesi için kumaş dokusunu değiştir."],
      analog: ["Komşu renkler (analog)", "Renk çemberinde yan yana duran renkler. Yumuşak ve uyumludur; birini ön plana çıkar."],
      comp: ["Zıt renk (tamamlayıcı)", "Renk çemberindeki karşıt renk. Dikkat çekicidir; şal, çanta veya ayakkabı gibi küçük alanlarda kullan."],
      triad: ["Üçlü denge", "Çember üzerinde eşit aralıklı üç renk. Canlı ve cesurdur; ikisini daha soluk tonlarda seç."]
    }, roles: ["Ana parça", "İkinci parça", "Aksesuar"], rule: "60–30–10 kuralı: yaklaşık %60 ana renk, %30 ikinci renk, %10 vurgu rengi.",
    custom: "Ya da istediğin rengi seç", nearest: "en yakın adlandırılmış renk", copy: "Renk kodlarını kopyala", copied: "Kopyalandı"
  };
  function hex2rgb(h) { h = h.replace("#", ""); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function rgb2hex(r) { return "#" + r.map(function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"); }).join(""); }
  function rgb2hsl(r) {
    var R = r[0] / 255, G = r[1] / 255, B = r[2] / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B), l = (mx + mn) / 2, h = 0, s = 0, d = mx - mn;
    if (d) { s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === R ? (G - B) / d + (G < B ? 6 : 0) : mx === G ? (B - R) / d + 2 : (R - G) / d + 4; h *= 60; }
    return [h, s, l];
  }
  function hsl2hex(h, s, l) {
    h = ((h % 360) + 360) % 360; s = Math.max(0, Math.min(1, s)); l = Math.max(0, Math.min(1, l));
    var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2, r = [0, 0, 0];
    if (h < 60) r = [c, x, 0]; else if (h < 120) r = [x, c, 0]; else if (h < 180) r = [0, c, x]; else if (h < 240) r = [0, x, c]; else if (h < 300) r = [x, 0, c]; else r = [c, 0, x];
    return rgb2hex(r.map(function (v) { return (v + m) * 255; }));
  }
  function lin(c) { c /= 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }
  function lab(hex) { // sRGB -> CIELAB (D65), algısal uzaklık için
    var r = hex2rgb(hex).map(lin), X = (r[0] * .4124 + r[1] * .3576 + r[2] * .1805) / .95047, Y = r[0] * .2126 + r[1] * .7152 + r[2] * .0722, Z = (r[0] * .0193 + r[1] * .1192 + r[2] * .9505) / 1.08883;
    var f = function (t) { return t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; };
    return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
  }
  function nearest(hex, exclude) {
    var a = lab(hex), best = null, bd = 1e9;
    NAMED.forEach(function (n) {
      if (exclude && exclude.indexOf(n[2]) !== -1) return;
      var b = lab(n[2]), d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (d < bd) { bd = d; best = n; }
    });
    return best;
  }
  function textOn(hex) { var r = hex2rgb(hex).map(lin), Y = .2126 * r[0] + .7152 * r[1] + .0722 * r[2]; return (1.05 / (Y + .05)) >= ((Y + .05) / (.0222 + .05)) ? "#FFFFFF" : "#1B2430"; }
  function nameOf(n) { return EN ? n[1] : n[0]; }

  function schemes(base) {
    var hsl = rgb2hsl(hex2rgb(base)), h = hsl[0], s = hsl[1], l = hsl[2];
    var lowSat = s < .18;
    var pick = function (hexes) { var used = [base]; return hexes.map(function (x) { var n = nearest(x, used); used.push(n[2]); return n; }); };
    var neutralPick = NEUTRAL.filter(function (x) { return Math.abs(lab(x)[0] - lab(base)[0]) > 18; })
      .sort(function (a, b) { return Math.abs(lab(b)[0] - lab(base)[0]) - Math.abs(lab(a)[0] - lab(base)[0]); });
    var out = {
      neutral: pick([neutralPick[0] || "#f7f7f5", neutralPick[1] || "#1c1c1e"]),
      mono: pick([hsl2hex(h, s * .8, l > .5 ? l - .28 : l + .28), hsl2hex(h, s * .5, l > .5 ? l - .45 : l + .45)])
    };
    if (!lowSat) {
      out.analog = pick([hsl2hex(h + 30, s * .85, l), hsl2hex(h - 30, s * .7, Math.min(.85, l + .12))]);
      out.comp = pick([hsl2hex(h, s * .25, l > .5 ? .25 : .9), hsl2hex(h + 180, Math.max(.45, s), .5)]);
      out.triad = pick([hsl2hex(h + 120, s * .6, l), hsl2hex(h + 240, s * .5, Math.min(.8, l + .1))]);
    }
    return out;
  }
  var $ = function (q) { return document.querySelector(q); };
  var grid = $("#oc-grid"), res = $("#oc-result"), custom = $("#oc-custom");
  if (!grid.children.length) grid.innerHTML = NAMED.map(function (n) {
    return '<button type="button" class="oc-sw" data-hex="' + n[2] + '" aria-pressed="false"><i style="background:' + n[2] + '"></i><span>' + nameOf(n) + "</span></button>";
  }).join("");
  function show(base, label) {
    [].forEach.call(grid.querySelectorAll(".oc-sw"), function (b) { b.setAttribute("aria-pressed", String(b.dataset.hex === base)); });
    var sc = schemes(base), html = '<p class="oc-base"><span class="oc-dot" style="background:' + base + '"></span><b>' + label + "</b> <small>" + base.toUpperCase() + "</small></p>";
    Object.keys(T.schemes).forEach(function (k) {
      if (!sc[k]) return;
      var cols = [[label, base]].concat(sc[k].map(function (n) { return [nameOf(n), n[2]]; }));
      html += '<section class="oc-scheme"><h3>' + T.schemes[k][0] + "</h3><p class=\"note\">" + T.schemes[k][1] + '</p><div class="oc-outfit">' +
        cols.map(function (c, i) {
          return '<div class="oc-piece r' + i + '" style="background:' + c[1] + ";color:" + textOn(c[1]) + '"><b>' + c[0] + "</b><small>" + T.roles[i] + " · " + c[1].toUpperCase() + "</small></div>";
        }).join("") + '</div><button type="button" class="btn ghost oc-copy" data-c="' + cols.map(function (c) { return c[0] + " " + c[1].toUpperCase(); }).join(", ") + '">' + T.copy + "</button></section>";
    });
    html += '<p class="note">' + T.rule + "</p>";
    res.innerHTML = html; res.hidden = false;
    try { history.replaceState(null, "", "#" + base.slice(1)); } catch (e) {}
  }
  grid.addEventListener("click", function (e) {
    var b = e.target.closest(".oc-sw"); if (!b) return;
    var n = NAMED.filter(function (x) { return x[2] === b.dataset.hex; })[0]; show(n[2], nameOf(n));
  });
  custom.addEventListener("input", function () { var n = nearest(custom.value); show(custom.value, nameOf(n) + " (" + T.nearest + ")"); });
  res.addEventListener("click", function (e) {
    var b = e.target.closest(".oc-copy"); if (!b) return;
    (navigator.clipboard ? navigator.clipboard.writeText(b.dataset.c) : Promise.reject()).then(function () {
      var o = b.textContent; b.textContent = T.copied + " ✓"; setTimeout(function () { b.textContent = o; }, 1500);
    }).catch(function () {});
  });
  var start = (location.hash.match(/^#([0-9a-f]{6})$/i) || [])[1];
  if (start) { var n0 = nearest("#" + start.toLowerCase()); show("#" + start.toLowerCase(), nameOf(n0)); custom.value = "#" + start.toLowerCase(); }
  else show(NAMED[5][2], nameOf(NAMED[5]));
})();
