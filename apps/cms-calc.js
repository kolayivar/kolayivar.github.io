/* Kolayı Var — panelden eklenen hesaplama araçlarının motoru. eval kullanılmaz: formül küçük bir ayrıştırıcıyla okunur. */
(function (g) {
  "use strict";
  var FN = { min: Math.min, max: Math.max, abs: Math.abs, sqrt: Math.sqrt, pow: Math.pow, floor: Math.floor, ceil: Math.ceil, round: function (x, d) { var p = Math.pow(10, d || 0); return Math.round((x + (x < 0 ? -1 : 1) * Number.EPSILON) * p) / p; }, "if": function (c, a, b) { return c ? a : b; } };
  function run(src, vars) {
    var t = String(src).match(/\d+(?:\.\d+)?|[a-z][a-z0-9_]*|<=|>=|==|[-+*\/^(),<>]|\S/g) || [], i = 0;
    var eat = function (x) { if (t[i] !== x) throw new Error("Beklenen: " + x); i++; };
    function cmp() { var a = add(); while (/^(<|>|<=|>=|==)$/.test(t[i] || "")) { var o = t[i++], b = add(); a = +(o === "<" ? a < b : o === ">" ? a > b : o === "<=" ? a <= b : o === ">=" ? a >= b : a === b); } return a; }
    function add() { var a = mul(); while (t[i] === "+" || t[i] === "-") { if (t[i++] === "+") a += mul(); else a -= mul(); } return a; }
    function mul() { var a = una(); while (t[i] === "*" || t[i] === "/") { if (t[i++] === "*") a *= una(); else a /= una(); } return a; }
    function una() { if (t[i] === "-") { i++; return -una(); } if (t[i] === "+") { i++; return una(); } return pw(); }
    function pw() { var a = atom(); if (t[i] === "^") { i++; return Math.pow(a, una()); } return a; }
    function atom() {
      var x = t[i++]; if (x === undefined) throw new Error("Formül eksik");
      if (x === "(") { var v = cmp(); eat(")"); return v; } if (/^\d/.test(x)) return parseFloat(x);
      if (Object.prototype.hasOwnProperty.call(FN, x)) { eat("("); var a = [cmp()]; while (t[i] === ",") { i++; a.push(cmp()); } eat(")"); return FN[x].apply(null, a); }
      if (x === "pi") return Math.PI; if (Object.prototype.hasOwnProperty.call(vars, x)) return vars[x]; throw new Error("Tanımsız: " + x);
    }
    var r = cmp(); if (i < t.length) throw new Error("Beklenmeyen: " + t[i]); return r;
  }
  /* 1.234,56 · 1234.56 · 1234,5 yazımlarını okur */
  function num(s) { s = String(s).replace(/[\s%₺$€]/g, ""); if (/,/.test(s) && /\./.test(s)) s = s.lastIndexOf(",") > s.lastIndexOf(".") ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, ""); else if (/^-?\d{1,3}(\.\d{3})+$/.test(s) && document.documentElement.lang !== "en") s = s.replace(/\./g, ""); else s = s.replace(",", "."); return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? parseFloat(s) : NaN; }
  function mount(el, def, en) {
    el.textContent = ""; var f = document.createElement("form"), out = document.createElement("div"), ins = {}; f.className = "box cms-form"; out.className = "cms-out"; out.setAttribute("aria-live", "polite");
    def.inputs.forEach(function (x, n) { var d = document.createElement("div"), l = document.createElement("label"), i = document.createElement("input"); d.className = "field"; i.id = "cc" + n; l.htmlFor = i.id; l.textContent = x.label + (x.unit ? " (" + x.unit + ")" : ""); i.type = "text"; i.inputMode = "decimal"; i.value = String(x.def).replace(".", en ? "." : ","); i.autocomplete = "off"; ins[x.k] = i; d.append(l, i); f.appendChild(d); });
    function calc() {
      var v = {}, bad = false; Object.keys(ins).forEach(function (k) { v[k] = num(ins[k].value); var b = !isFinite(v[k]); ins[k].setAttribute("aria-invalid", String(b)); bad = bad || b; }); out.textContent = "";
      if (bad) { var p = document.createElement("p"); p.className = "note"; p.textContent = en ? "Fill in every field with a number." : "Tüm alanlara sayı gir."; out.appendChild(p); return; }
      def.outputs.forEach(function (o) { var r; try { r = run(o.f, v); } catch (e) { r = NaN; } var d = document.createElement("div"), s = document.createElement("span"), b = document.createElement("b"); s.textContent = o.label; b.textContent = isFinite(r) ? Number(r).toLocaleString(en ? "en-GB" : "tr-TR", { minimumFractionDigits: o.dec, maximumFractionDigits: o.dec }) + (o.unit ? " " + o.unit : "") : (en ? "Cannot be calculated" : "Hesaplanamıyor"); d.append(s, b); out.appendChild(d); });
    }
    f.addEventListener("input", calc); f.addEventListener("submit", function (e) { e.preventDefault(); calc(); }); el.append(f, out); calc();
  }
  g.KVCalc = { run: run, num: num, mount: mount };
  var el = document.getElementById("cms-calc"), d = document.getElementById("cms-calc-def"); if (el && d) try { mount(el, JSON.parse(d.textContent), document.documentElement.lang === "en"); } catch (e) {}
})(window);
