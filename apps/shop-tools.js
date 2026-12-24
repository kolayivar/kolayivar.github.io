/* Birim fiyat, sepet karşılaştırma, kâr-maliyet ve teklif oluşturucu — sayfaya göre çalışır. */
(function () {
  "use strict";
  var K = window.KV, EN = K.EN, $ = function (q) { return document.querySelector(q); }, N = K.num;
  /* ---------- Birim fiyat karşılaştırıcı ---------- */
  if ($("#up-rows")) {
    var BASE = { g: ["g", 1], kg: ["g", 1000], ml: ["ml", 1], l: ["ml", 1000], adet: ["adet", 1] };
    function row(v) { v = v || {}; return '<div class="up-row"><input aria-label="' + (EN ? "Product" : "Ürün") + '" placeholder="' + (EN ? "Product / brand" : "Ürün / marka") + '" value="' + K.esc(v.n || "") + '"><input inputmode="decimal" aria-label="' + (EN ? "Price" : "Fiyat") + '" placeholder="' + (EN ? "Price" : "Fiyat") + '" value="' + (v.p || "") + '"><input inputmode="decimal" aria-label="' + (EN ? "Amount per pack" : "Paket miktarı") + '" placeholder="' + (EN ? "Amount" : "Miktar") + '" value="' + (v.a || "") + '"><select aria-label="' + (EN ? "Unit" : "Birim") + '">' + ["g", "kg", "ml", "l", "adet"].map(function (u) { return "<option" + (v.u === u ? " selected" : "") + ' value="' + u + '">' + (u === "adet" && EN ? "pcs" : u) + "</option>"; }).join("") + '</select><input inputmode="numeric" aria-label="' + (EN ? "Packs" : "Paket sayısı") + '" value="' + (v.k || 1) + '" title="' + (EN ? "Number of packs (multipack)" : "Paket sayısı (çoklu paket)") + '"></div>'; }
    function calc() {
      var rows = [].map.call(document.querySelectorAll(".up-row"), function (r) { var i = r.querySelectorAll("input,select"); return { n: i[0].value || "—", p: N(i[1].value), a: N(i[2].value), u: i[3].value, k: N(i[4].value) || 1 }; })
        .filter(function (r) { return r.p > 0 && r.a > 0; });
      if (!rows.length) { $("#up-out").innerHTML = ""; return; }
      var base = BASE[rows[0].u][0], comp = rows.filter(function (r) { return BASE[r.u][0] === base; });
      comp.forEach(function (r) { r.per = r.p / (r.a * BASE[r.u][1] * r.k); });
      comp.sort(function (a, b) { return a.per - b.per; });
      var best = comp[0], mul = base === "adet" ? 1 : 1000, unit = base === "adet" ? (EN ? "pc" : "adet") : base === "g" ? "kg" : "L";
      $("#up-out").innerHTML = "<ol class=\"up-rank\">" + comp.map(function (r, i) {
        var diff = i ? Math.round((r.per / best.per - 1) * 100) : 0;
        return "<li" + (i ? "" : ' class="best"') + "><b>" + K.esc(r.n) + "</b><span>" + K.money(r.per * mul) + " / " + unit + "</span><small>" + (i ? K.pct(diff) + (EN ? " more expensive" : " daha pahalı") : (EN ? "Best value" : "En ekonomik")) + "</small></li>";
      }).join("") + "</ol>" + (comp.length < rows.length ? '<p class="note">' + (EN ? "Rows with a different unit type (weight/volume/pieces) than the first row are left out." : "İlk satırdan farklı birim türündeki (ağırlık/hacim/adet) satırlar karşılaştırmaya alınmadı.") + "</p>" : "");
    }
    $("#up-rows").innerHTML = row({ n: EN ? "Pack A" : "Paket A", u: "g" }) + row({ n: EN ? "Pack B" : "Paket B", u: "g" });
    $("#up-add").addEventListener("click", function () { $("#up-rows").insertAdjacentHTML("beforeend", row({ u: document.querySelector(".up-row select").value })); });
    $("#up-rows").addEventListener("input", calc); $("#up-rows").addEventListener("change", calc);
  }
  /* ---------- Sepet karşılaştırma ---------- */
  if ($("#bk-table")) {
    var KEY = "kv_basket_v1", st = K.load(KEY, null) || { stores: EN ? ["Store 1", "Store 2"] : ["Market 1", "Market 2"], items: [{ n: EN ? "Milk 1 L" : "Süt 1 L", q: 2, p: ["", ""] }, { n: EN ? "Bread" : "Ekmek", q: 1, p: ["", ""] }] };
    function render() {
      var S = st.stores.length;
      var h = "<thead><tr><th scope=\"col\">" + (EN ? "Item" : "Ürün") + '</th><th scope="col">' + (EN ? "Qty" : "Adet") + "</th>" + st.stores.map(function (s, j) { return '<th scope="col"><input data-store="' + j + '" value="' + K.esc(s) + '" aria-label="' + (EN ? "Store name" : "Market adı") + '"></th>'; }).join("") + "<th><span class=\"sr-only\">" + (EN ? "Action" : "İşlem") + "</span></th></tr></thead><tbody>";
      st.items.forEach(function (it, i) {
        h += '<tr><td><input data-i="' + i + '" data-f="n" value="' + K.esc(it.n) + '" aria-label="' + (EN ? "Item" : "Ürün") + '"></td><td><input data-i="' + i + '" data-f="q" inputmode="decimal" value="' + it.q + '" aria-label="' + (EN ? "Quantity" : "Adet") + '"></td>' +
          st.stores.map(function (s, j) { return '<td><input data-i="' + i + '" data-j="' + j + '" inputmode="decimal" value="' + (it.p[j] || "") + '" aria-label="' + K.esc(it.n + " – " + s) + '"></td>'; }).join("") + '<td><button type="button" class="btn ghost sm" data-del="' + i + '" aria-label="' + (EN ? "Remove" : "Sil") + '">×</button></td></tr>';
      });
      $("#bk-table").innerHTML = h + "</tbody>"; totals(); K.save(KEY, st);
    }
    function totals() {
      var t = st.stores.map(function (s, j) { var sum = 0, miss = 0; st.items.forEach(function (it) { var p = N(it.p[j]); if (p > 0) sum += p * (N(it.q) || 1); else if (it.n) miss++; }); return { s: s, sum: sum, miss: miss }; });
      var full = t.filter(function (x) { return !x.miss && x.sum > 0; }), best = full.slice().sort(function (a, b) { return a.sum - b.sum; })[0];
      var mixed = 0, mixOk = st.items.every(function (it) { var ps = it.p.map(N).filter(function (p) { return p > 0; }); if (!ps.length) return !it.n; mixed += Math.min.apply(null, ps) * (N(it.q) || 1); return true; });
      $("#bk-out").innerHTML = '<ul class="bk-totals">' + t.map(function (x) { return "<li" + (best && x === best ? ' class="best"' : "") + "><b>" + K.esc(x.s) + "</b> " + K.money(x.sum, "₺") + (x.miss ? ' <small class="warn">' + x.miss + (EN ? " price(s) missing" : " fiyat eksik") + "</small>" : "") + "</li>"; }).join("") + "</ul>" +
        (best && full.length > 1 ? "<p><b>" + K.esc(best.s) + "</b> " + (EN ? "is the cheapest complete basket" : "eksiksiz sepetler içinde en ucuzu") + " (" + K.money(full.filter(function (x) { return x !== best; }).sort(function (a, b) { return a.sum - b.sum; })[0].sum - best.sum, "₺") + (EN ? " less than the next)." : " daha az).") + "</p>" : "") +
        (mixOk && mixed ? '<p class="note">' + (EN ? "If you buy each item where it is cheapest: " : "Her ürünü en ucuz olduğu yerden alırsan: ") + "<b>" + K.money(mixed, "₺") + "</b></p>" : "");
    }
    $("#bk-table").addEventListener("input", function (e) {
      var d = e.target.dataset; if (d.store != null) st.stores[+d.store] = e.target.value; else if (d.j != null) st.items[+d.i].p[+d.j] = e.target.value; else if (d.f) st.items[+d.i][d.f] = e.target.value;
      totals(); K.save(KEY, st);
    });
    $("#bk-table").addEventListener("click", function (e) { var i = e.target.getAttribute("data-del"); if (i != null) { st.items.splice(+i, 1); render(); } });
    $("#bk-item").addEventListener("click", function () { st.items.push({ n: "", q: 1, p: st.stores.map(function () { return ""; }) }); render(); });
    $("#bk-store").addEventListener("click", function () { if (st.stores.length >= 5) return; st.stores.push((EN ? "Store " : "Market ") + (st.stores.length + 1)); st.items.forEach(function (it) { it.p.push(""); }); render(); });
    $("#bk-clear").addEventListener("click", function () { if (confirm(EN ? "Clear all prices?" : "Tüm fiyatlar silinsin mi?")) { st.items.forEach(function (it) { it.p = it.p.map(function () { return ""; }); }); render(); } });
    render();
  }
  /* ---------- Kâr ve maliyet analizi ---------- */
  if ($("#pm-form")) {
    function v(id) { return N($("#pm-" + id).value) || 0; }
    function calcP() {
      var cost = v("cost"), price = v("price"), vat = v("vat") / 100, com = v("com") / 100, ship = v("ship"), fixed = v("fixed"), qty = v("qty");
      if (!(price > 0)) { $("#pm-out").innerHTML = ""; return; }
      var net = price / (1 + vat), commission = price * com, unitCost = cost + ship + commission, profit = net - unitCost, margin = profit / net * 100, markup = cost ? profit / cost * 100 : 0;
      var be = profit > 0 ? Math.ceil(fixed / profit) : null;
      var rows = [[EN ? "Price excl. VAT" : "KDV hariç satış", K.money(net, "₺")], [EN ? "VAT in the price" : "Fiyattaki KDV", K.money(price - net, "₺")], [EN ? "Commission" : "Komisyon", K.money(commission, "₺")], [EN ? "Total cost per unit" : "Birim toplam maliyet", K.money(unitCost, "₺")],
        [EN ? "Profit per unit" : "Birim kâr", K.money(profit, "₺")], [EN ? "Net margin" : "Net kâr marjı", K.pct(margin, 1)], [EN ? "Markup on cost" : "Maliyet üzerine kâr", K.pct(markup, 1)]];
      if (qty) rows.push([EN ? "Monthly profit (" + qty + " units, after fixed costs)" : "Aylık kâr (" + qty + " adet, sabit giderler düşülmüş)", K.money(profit * qty - fixed, "₺")]);
      if (fixed) rows.push([EN ? "Break-even sales" : "Başa baş satış adedi", be ? be + (EN ? " units / month" : " adet / ay") : (EN ? "Not reachable: each sale loses money" : "Ulaşılamaz: her satış zarar ediyor")]);
      var tm = v("target") / 100, needed = tm > 0 && tm < 1 - com * (1 + vat) ? (cost + ship) / (1 / (1 + vat) - com - tm / (1 + vat)) : null;
      if (tm) rows.push([EN ? "Price for a " + (tm * 100) + "% net margin (incl. VAT)" : "%" + (tm * 100) + " net marj için satış fiyatı (KDV dahil)", needed ? K.money(needed, "₺") : "–"]);
      $("#pm-out").innerHTML = '<table class="kv-table">' + rows.map(function (r) { return '<tr><th scope="row">' + r[0] + "</th><td>" + r[1] + "</td></tr>"; }).join("") + "</table>" + (profit < 0 ? '<p class="warn">' + (EN ? "At this price every sale makes a loss." : "Bu fiyatla her satış zarar ediyor.") + "</p>" : "");
    }
    $("#pm-form").addEventListener("input", calcP); $("#pm-form").addEventListener("submit", function (e) { e.preventDefault(); }); calcP();
  }
  /* ---------- Teklif / fiyat belgesi ---------- */
  if ($("#qt2-form")) {
    var QK = "kv_quote_v1", q = K.load(QK, null) || { from: "", to: "", no: "T-" + K.today().replace(/-/g, "").slice(2) + "-01", date: K.today(), valid: 15, cur: "₺", vat: 20, note: "", items: [{ d: "", q: 1, p: "" }] };
    var F = ["from", "to", "no", "date", "valid", "cur", "vat", "note"];
    function itemsHtml() {
      $("#qt2-items").innerHTML = q.items.map(function (it, i) { return '<div class="qt2-row"><input data-i="' + i + '" data-f="d" value="' + K.esc(it.d) + '" placeholder="' + (EN ? "Description" : "Açıklama") + '" aria-label="' + (EN ? "Description" : "Açıklama") + '"><input data-i="' + i + '" data-f="q" inputmode="decimal" value="' + it.q + '" aria-label="' + (EN ? "Qty" : "Miktar") + '"><input data-i="' + i + '" data-f="p" inputmode="decimal" value="' + it.p + '" placeholder="' + (EN ? "Unit price" : "Birim fiyat") + '" aria-label="' + (EN ? "Unit price" : "Birim fiyat") + '"><button type="button" class="btn ghost sm" data-del="' + i + '" aria-label="' + (EN ? "Remove" : "Sil") + '">×</button></div>'; }).join("");
    }
    function preview() {
      var sub = 0, rows = q.items.filter(function (it) { return it.d || N(it.p); }).map(function (it) { var t = (N(it.q) || 0) * (N(it.p) || 0); sub += t; return "<tr><td>" + K.esc(it.d) + "</td><td>" + K.esc(it.q) + "</td><td>" + K.money(N(it.p), q.cur) + "</td><td>" + K.money(t, q.cur) + "</td></tr>"; }).join("");
      var vat = sub * (N(q.vat) || 0) / 100, until = q.date ? K.addDays(q.date, Math.round(N(q.valid) || 0)) : "";
      $("#qt2-doc").innerHTML = '<header><div><h2>' + (EN ? "Quotation" : "Fiyat Teklifi") + '</h2><p>No: ' + K.esc(q.no) + "<br>" + (EN ? "Date: " : "Tarih: ") + K.esc(q.date) + (until ? "<br>" + (EN ? "Valid until: " : "Geçerlilik: ") + until : "") + '</p></div><div class="qt2-from">' + K.esc(q.from).replace(/\n/g, "<br>") + "</div></header>" +
        '<p class="qt2-to"><b>' + (EN ? "To:" : "Sayın:") + "</b><br>" + K.esc(q.to).replace(/\n/g, "<br>") + "</p>" +
        '<table><thead><tr><th>' + (EN ? "Description" : "Açıklama") + "</th><th>" + (EN ? "Qty" : "Miktar") + "</th><th>" + (EN ? "Unit price" : "Birim fiyat") + "</th><th>" + (EN ? "Total" : "Tutar") + "</th></tr></thead><tbody>" + rows + "</tbody></table>" +
        '<dl class="qt2-sum"><dt>' + (EN ? "Subtotal" : "Ara toplam") + "</dt><dd>" + K.money(sub, q.cur) + "</dd><dt>" + (EN ? "VAT " : "KDV %") + K.esc(q.vat) + (EN ? "%" : "") + "</dt><dd>" + K.money(vat, q.cur) + "</dd><dt><b>" + (EN ? "Total" : "Genel toplam") + "</b></dt><dd><b>" + K.money(sub + vat, q.cur) + "</b></dd></dl>" +
        (q.note ? '<p class="qt2-note">' + K.esc(q.note).replace(/\n/g, "<br>") + "</p>" : "");
      K.save(QK, q);
    }
    F.forEach(function (k) { $("#qt2-" + k).value = q[k]; });
    $("#qt2-form").addEventListener("input", function (e) {
      var d = e.target.dataset; if (d.i != null) q.items[+d.i][d.f] = e.target.value; else { var k = e.target.id.replace("qt2-", ""); if (F.indexOf(k) > -1) q[k] = e.target.value; }
      preview();
    });
    $("#qt2-items").addEventListener("click", function (e) { var i = e.target.getAttribute("data-del"); if (i != null) { q.items.splice(+i, 1); if (!q.items.length) q.items.push({ d: "", q: 1, p: "" }); itemsHtml(); preview(); } });
    $("#qt2-add").addEventListener("click", function () { q.items.push({ d: "", q: 1, p: "" }); itemsHtml(); preview(); });
    $("#qt2-print").addEventListener("click", function () { document.body.classList.add("kv-print-qt2"); window.print(); });
    window.addEventListener("afterprint", function () { document.body.classList.remove("kv-print-qt2"); });
    $("#qt2-form").addEventListener("submit", function (e) { e.preventDefault(); });
    itemsHtml(); preview();
  }
})();
