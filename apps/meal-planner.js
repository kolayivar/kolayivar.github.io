/* Haftalık Yemek Planı / Weekly Meal Planner — plandan otomatik alışveriş listesi. */
(function () {
  "use strict";
  var K = window.KV, EN = K.EN, $ = function (q) { return document.querySelector(q); };
  var KEY = "kv_mealplan_v1";
  var DAYS = EN ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] : ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
  var DAYSL = EN ? ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] : ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
  var MEALS = EN ? ["Breakfast", "Lunch", "Dinner"] : ["Kahvaltı", "Öğle", "Akşam"];
  var T = EN ? { shop: "Shopping list", none: "Plan some meals that have ingredients to build your list.", copy: "Copy list", copied: "Copied", del: "Delete",
    recipes: "My meals", noRec: "No saved meals yet.", times: "×", confirmClear: "Clear this week's plan?", ing: "ingredients", fill: "Unknown meal — add it below to include its ingredients.",
    starter: [["Lentil soup", "red lentils\nonion\ncarrot\nbutter\ncumin"], ["Menemen", "eggs\ntomatoes\ngreen peppers\nolive oil"], ["Bulgur pilaf", "bulgur\nonion\ntomato paste\nbutter"], ["Chicken and vegetables", "chicken breast\npotatoes\ncarrot\nolive oil"], ["Oat porridge", "oats\nmilk\nbanana"]] }
  : { shop: "Alışveriş listesi", none: "Malzemesi kayıtlı yemekleri plana ekledikçe liste burada oluşur.", copy: "Listeyi kopyala", copied: "Kopyalandı", del: "Sil",
    recipes: "Yemeklerim", noRec: "Henüz kayıtlı yemek yok.", times: "×", confirmClear: "Bu haftanın planı silinsin mi?", ing: "malzeme", fill: "Kayıtlı olmayan yemek — malzemelerinin listeye girmesi için aşağıdan ekle.",
    starter: [["Mercimek çorbası", "kırmızı mercimek\nsoğan\nhavuç\ntereyağı\nkimyon"], ["Menemen", "yumurta\ndomates\nsivri biber\nzeytinyağı"], ["Bulgur pilavı", "bulgur\nsoğan\ndomates salçası\ntereyağı"], ["Tavuk sote", "tavuk göğsü\nbiber\nsoğan\ndomates"], ["Yulaf lapası", "yulaf\nsüt\nmuz"]] };
  var st = K.load(KEY, null) || { plan: {}, recipes: T.starter.map(function (r) { return { n: r[0], i: r[1] }; }), checked: {} };
  function save() { K.save(KEY, st); }
  function norm(s) { return s.trim().toLocaleLowerCase(EN ? "en" : "tr").replace(/\s+/g, " "); }
  function recipe(name) { var n = norm(name); return st.recipes.filter(function (r) { return norm(r.n) === n; })[0]; }
  function renderGrid() {
    var h = '<table class="mp-table"><thead><tr><th scope="col"><span class="sr-only">' + (EN ? "Day" : "Gün") + "</span></th>" + MEALS.map(function (m) { return '<th scope="col">' + m + "</th>"; }).join("") + "</tr></thead><tbody>";
    DAYS.forEach(function (d, i) {
      h += '<tr><th scope="row"><abbr title="' + DAYSL[i] + '">' + d + "</abbr></th>" + MEALS.map(function (m, j) {
        var v = st.plan[i + "-" + j] || "", unknown = v && !recipe(v);
        return '<td><input data-k="' + i + "-" + j + '" value="' + K.esc(v) + '" list="mp-names" maxlength="60" aria-label="' + DAYSL[i] + " " + m + '"' + (unknown ? ' class="is-unknown" title="' + T.fill + '"' : "") + "></td>";
      }).join("") + "</tr>";
    });
    $("#mp-grid").innerHTML = h + "</tbody></table>";
  }
  function renderNames() { $("#mp-names").innerHTML = st.recipes.map(function (r) { return '<option value="' + K.esc(r.n) + '">'; }).join(""); }
  function shopping() {
    var count = {}, order = [];
    Object.keys(st.plan).forEach(function (k) {
      var r = st.plan[k] && recipe(st.plan[k]); if (!r) return;
      r.i.split("\n").forEach(function (line) { var n = line.trim(); if (!n) return; var key = norm(n); if (!count[key]) { count[key] = { n: n, c: 0 }; order.push(key); } count[key].c++; });
    });
    return order.sort(function (a, b) { return a.localeCompare(b, EN ? "en" : "tr"); }).map(function (k) { return count[k]; });
  }
  function renderShop() {
    var items = shopping();
    $("#mp-shop").innerHTML = items.length ? items.map(function (x) {
      var id = "mp-s-" + norm(x.n).replace(/[^a-z0-9ğüşöçı]+/g, "-");
      return '<li><input type="checkbox" id="' + id + '" data-n="' + K.esc(norm(x.n)) + '"' + (st.checked[norm(x.n)] ? " checked" : "") + '><label for="' + id + '">' + K.esc(x.n) + (x.c > 1 ? ' <small>' + T.times + x.c + "</small>" : "") + "</label></li>";
    }).join("") : '<li class="kv-empty">' + T.none + "</li>";
  }
  function renderRecipes() {
    $("#mp-recipes").innerHTML = st.recipes.length ? st.recipes.map(function (r, i) {
      var n = r.i.split("\n").filter(function (x) { return x.trim(); }).length;
      return '<li><span><b>' + K.esc(r.n) + "</b> <small>" + n + " " + T.ing + '</small></span><button type="button" class="btn ghost sm" data-edit="' + i + '">' + (EN ? "Edit" : "Düzenle") + '</button><button type="button" class="btn ghost sm" data-del="' + i + '" aria-label="' + T.del + ": " + K.esc(r.n) + '">' + T.del + "</button></li>";
    }).join("") : "<li>" + T.noRec + "</li>";
  }
  function all() { renderNames(); renderGrid(); renderShop(); renderRecipes(); save(); }
  $("#mp-grid").addEventListener("change", function (e) {
    var k = e.target.dataset.k; if (!k) return;
    var v = e.target.value.trim(); if (v) st.plan[k] = v.slice(0, 60); else delete st.plan[k];
    var r = v && recipe(v); e.target.classList.toggle("is-unknown", !!(v && !r)); e.target.title = v && !r ? T.fill : "";
    save(); renderShop();
  });
  $("#mp-shop").addEventListener("change", function (e) { var n = e.target.dataset.n; if (n == null) return; if (e.target.checked) st.checked[n] = 1; else delete st.checked[n]; save(); });
  $("#mp-rform").addEventListener("submit", function (e) {
    e.preventDefault();
    var n = $("#mp-rname").value.trim(), i = $("#mp-ring").value.trim(); if (!n) return;
    var ex = recipe(n); if (ex) { ex.n = n.slice(0, 60); ex.i = i.slice(0, 2000); } else st.recipes.push({ n: n.slice(0, 60), i: i.slice(0, 2000) });
    $("#mp-rname").value = ""; $("#mp-ring").value = ""; all();
  });
  $("#mp-recipes").addEventListener("click", function (e) {
    var d = e.target.getAttribute("data-del"), ed = e.target.getAttribute("data-edit");
    if (d != null) { st.recipes.splice(+d, 1); all(); }
    if (ed != null) { var r = st.recipes[+ed]; $("#mp-rname").value = r.n; $("#mp-ring").value = r.i; $("#mp-rname").focus(); }
  });
  $("#mp-copy").addEventListener("click", function () {
    var txt = shopping().filter(function (x) { return !st.checked[norm(x.n)]; }).map(function (x) { return "- " + x.n + (x.c > 1 ? " (" + T.times + x.c + ")" : ""); }).join("\n");
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { K.toast($("#mp-msg"), T.copied); }, function () {});
  });
  $("#mp-clear").addEventListener("click", function () { if (confirm(T.confirmClear)) { st.plan = {}; st.checked = {}; all(); } });
  $("#mp-print").addEventListener("click", function () { document.body.classList.add("kv-print-mp"); window.print(); });
  window.addEventListener("afterprint", function () { document.body.classList.remove("kv-print-mp"); });
  $("#mp-export").addEventListener("click", function () { K.backup("mealplan", st, EN ? "meal-plan" : "yemek-plani"); });
  $("#mp-import").addEventListener("change", function (e) { var f = e.target.files[0]; if (f) K.restore("mealplan", f, function (d) { if (d.recipes) { st = d; st.checked = st.checked || {}; all(); } }); e.target.value = ""; });
  all();
})();
