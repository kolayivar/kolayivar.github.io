/* Kolayı Var — Günlük yaşam araçlarının tanımları (life-engine.js ile çalışır).
   Her tanım yalnızca kendi sayfasında arayüz çizer; "Benim Günüm" tüm tanımları
   yaklaşan tarihleri toplamak için kullanır. Veriler yalnızca bu tarayıcıda saklanır. */
(function () {
  "use strict";
  if (!window.LIFE) return;
  var D = LIFE.define, EN = LIFE.EN, esc = LIFE.esc, money = LIFE.money, num = LIFE.num;
  var tx = function (tr, en) { return EN ? en : tr; };
  var today = function () { return LIFE.iso(new Date()); };
  var ym = function (s) { return String(s || "").slice(0, 7); };
  var bar = function (v, max, tone) { var p = max > 0 ? Math.min(100, Math.round(v / max * 100)) : 0; return '<span class="lf-bar' + (tone ? " " + tone : "") + '"><i style="width:' + p + '%"></i></span>'; };
  var card = function (label, value, sub, tone) { return '<div class="lf-kpi' + (tone ? " " + tone : "") + '"><span>' + label + "</span><b>" + value + "</b>" + (sub ? "<small>" + sub + "</small>" : "") + "</div>"; };
  var kpis = function (arr) { return '<div class="lf-kpis">' + arr.join("") + "</div>"; };
  var opt = function (k, tr, en) { return [k, { tr: tr, en: en }]; };
  var lab = function (tr, en) { return { tr: tr, en: en }; };
  var optLabel = function (opts, k) { var o = opts.filter(function (x) { return x[0] === k; })[0]; return o ? LIFE.L(o[1]) : k; };
  var monthName = function (s) { var d = LIFE.parse((s || today()).slice(0, 7) + "-01"); return d.toLocaleDateString(EN ? "en-GB" : "tr-TR", { month: "long", year: "numeric" }); };
  /* küçük ay takvimi: işaretli günler {gün: [renk sınıfı, başlık]} */
  function monthGrid(ymStr, marks) {
    var p = ymStr.split("-"), first = new Date(+p[0], p[1] - 1, 1), days = new Date(+p[0], +p[1], 0).getDate();
    var start = (first.getDay() + 6) % 7, h = '<div class="lf-cal" role="grid">';
    var wd = EN ? ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] : ["Pt", "Sa", "Ça", "Pe", "Cu", "Ct", "Pz"];
    h += wd.map(function (w) { return '<span class="lf-wd">' + w + "</span>"; }).join("");
    for (var i = 0; i < start; i++) h += "<span></span>";
    var t = today();
    for (var dd = 1; dd <= days; dd++) {
      var key = ymStr + "-" + String(dd).padStart(2, "0"), m = marks[key];
      h += '<span class="lf-day' + (key === t ? " now" : "") + (m ? " " + m[0] : "") + '"' + (m ? ' title="' + esc(m[1]) + '"' : "") + ">" + dd + "</span>";
    }
    return h + "</div>";
  }

  /* 1) Akıllı alışveriş listesi -------------------------------------------------- */
  var SHOPCAT = [opt("manav", "Meyve ve sebze", "Fruit and veg"), opt("kahvalti", "Süt ve kahvaltılık", "Dairy and breakfast"), opt("et", "Et, tavuk, balık", "Meat and fish"),
    opt("temel", "Temel gıda", "Pantry staples"), opt("firin", "Fırın", "Bakery"), opt("icecek", "İçecek", "Drinks"), opt("atistirmalik", "Atıştırmalık", "Snacks"),
    opt("temizlik", "Temizlik", "Cleaning"), opt("bakim", "Kişisel bakım", "Personal care"), opt("bebek", "Bebek", "Baby"), opt("diger", "Diğer", "Other")];
  var BKEY = "kv_life_alisveris_budget";
  D({
    id: "alisveris", color: "#0B7250", formTitle: lab("Listeye ürün ekle", "Add an item"), filterBy: "cat",
    empty: lab("Listen boş. Ürün adını yazıp Ekle'ye bas; kategori ve tahmini fiyat isteğe bağlı.", "Your list is empty. Type an item and press Add; category and estimated price are optional."),
    fields: [{ k: "name", label: lab("Ürün", "Item"), req: true, ph: lab("ör. Domates", "e.g. Tomatoes") }, { k: "qty", label: lab("Miktar", "Quantity"), ph: lab("ör. 1 kg", "e.g. 1 kg") },
      { k: "cat", label: lab("Kategori", "Category"), type: "select", opts: SHOPCAT, def: "temel" }, { k: "price", label: lab("Tahmini fiyat", "Estimated price"), type: "money" }],
    toggle: { k: "got", label: lab("Alındı", "Got it") },
    sort: function (a, b) { return (a.got ? 1 : 0) - (b.got ? 1 : 0) || SHOPCAT.findIndex(function (c) { return c[0] === a.cat; }) - SHOPCAT.findIndex(function (c) { return c[0] === b.cat; }); },
    row: function (it) { return { title: esc(it.name), sub: [it.qty ? esc(it.qty) : "", optLabel(SHOPCAT, it.cat)].filter(Boolean).join(" · "), side: it.price ? money(it.price) : "", done: it.got }; },
    summary: function (items) {
      var total = 0, got = 0, left = 0; items.forEach(function (i) { var p = num(i.price); total += p; if (i.got) got += p; else left += p; });
      var b = num(localStorage.getItem(BKEY) || 0), rest = items.filter(function (i) { return !i.got; }).length;
      return kpis([card(tx("Kalan ürün", "Items left"), rest + " / " + items.length), card(tx("Tahmini toplam", "Estimated total"), money(total)),
        card(tx("Sepette", "In the basket"), money(got)), b ? card(tx("Bütçe", "Budget"), money(b), total > b ? tx("Bütçeyi " + money(total - b) + " aşıyor", "Over budget by " + money(total - b)) : tx(money(b - total) + " kalıyor", money(b - total) + " left"), total > b ? "bad" : "ok") : ""]) +
        '<div class="lf-inline"><label>' + tx("Bütçe", "Budget") + ' <input class="lf-budget" inputmode="decimal" value="' + (b || "") + '" placeholder="' + tx("ör. 1500", "e.g. 60") + '"></label>' +
        '<button type="button" class="btn ghost lf-share">' + tx("Listeyi metin olarak kopyala", "Copy list as text") + '</button><button type="button" class="btn ghost lf-clear">' + tx("Alınanları temizle", "Clear ticked items") + "</button></div>";
    },
    init: function (root, H) {
      root.addEventListener("change", function (e) { if (e.target.classList.contains("lf-budget")) { localStorage.setItem(BKEY, String(num(e.target.value))); H.redraw(); } });
      root.addEventListener("click", function (e) {
        if (e.target.classList.contains("lf-share")) {
          var groups = {}; H.items().filter(function (i) { return !i.got; }).forEach(function (i) { (groups[i.cat] = groups[i.cat] || []).push("• " + i.name + (i.qty ? " (" + i.qty + ")" : "")); });
          var txt = Object.keys(groups).map(function (k) { return optLabel(SHOPCAT, k) + "\n" + groups[k].join("\n"); }).join("\n\n");
          (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { e.target.textContent = tx("Kopyalandı", "Copied"); }, function () { prompt(tx("Listeyi kopyala:", "Copy the list:"), txt); });
        }
        if (e.target.classList.contains("lf-clear")) { var keep = H.items().filter(function (i) { return !i.got; }); LIFE.store("kv_life_alisveris", keep); location.reload(); }
      });
    }
  });

  /* 2) Ürün fiyat takip defteri -------------------------------------------------- */
  D({
    id: "fiyat", color: "#7A3FB0", formTitle: lab("Gördüğün fiyatı kaydet", "Log a price you saw"),
    empty: lab("Henüz fiyat kaydı yok. Takip etmek istediğin ürünü ve bugün gördüğün fiyatı ekle; geçmişi senin kayıtlarından oluşur.", "No prices yet. Add a product and the price you saw today; the history is built only from your own entries."),
    fields: [{ k: "product", label: lab("Ürün", "Product"), req: true, ph: lab("ör. 1 L zeytinyağı", "e.g. 1 L olive oil") }, { k: "store", label: lab("Mağaza / site", "Shop / site") },
      { k: "price", label: lab("Fiyat", "Price"), type: "money", req: true }, { k: "date", label: lab("Tarih", "Date"), type: "date", def: today, req: true },
      { k: "url", label: lab("Bağlantı (isteğe bağlı)", "Link (optional)"), type: "url", wide: true }],
    sort: function (a, b) { return (b.date || "").localeCompare(a.date || ""); },
    row: function (it, H) {
      var prev = H.items().filter(function (x) { return x.product.toLowerCase() === it.product.toLowerCase() && x.date < it.date; }).sort(function (a, b) { return b.date.localeCompare(a.date); })[0];
      var d = prev ? num(it.price) - num(prev.price) : 0;
      return { title: esc(it.product), sub: [it.store ? esc(it.store) : "", H.fmtDate(it.date), it.url && /^https?:\/\//.test(it.url) ? '<a href="' + esc(it.url) + '" target="_blank" rel="noopener nofollow">' + tx("bağlantı", "link") + "</a>" : ""].filter(Boolean).join(" · "),
        side: money(it.price) + (prev && d ? '<small class="' + (d > 0 ? "up" : "down") + '">' + (d > 0 ? "▲ " : "▼ ") + money(Math.abs(d)) + "</small>" : "") };
    },
    summary: function (items, H) {
      var by = {}; items.forEach(function (i) { var k = i.product.trim().toLowerCase(); (by[k] = by[k] || { name: i.product, rows: [] }).rows.push(i); });
      var keys = Object.keys(by); if (!keys.length) return "";
      return '<div class="lf-prods">' + keys.slice(0, 8).map(function (k) {
        var r = by[k].rows.slice().sort(function (a, b) { return a.date.localeCompare(b.date); }), ps = r.map(function (x) { return num(x.price); });
        var mn = Math.min.apply(null, ps), mx = Math.max.apply(null, ps), last = ps[ps.length - 1];
        var spark = "";
        if (ps.length > 1) {
          var w = 120, hgt = 32, pts = ps.map(function (p, i) { return (i / (ps.length - 1) * w).toFixed(1) + "," + (mx === mn ? hgt / 2 : (hgt - (p - mn) / (mx - mn) * hgt)).toFixed(1); }).join(" ");
          spark = '<svg viewBox="-2 -2 124 36" class="lf-spark" aria-hidden="true"><polyline points="' + pts + '"/></svg>';
        }
        return '<div class="lf-prod"><b>' + esc(by[k].name) + "</b>" + spark + "<span>" + tx("Son", "Latest") + ": " + money(last) + "</span><small>" + tx("En düşük", "Lowest") + " " + money(mn) + " · " + tx("en yüksek", "highest") + " " + money(mx) + " · " + r.length + " " + tx("kayıt", "entries") + "</small></div>";
      }).join("") + "</div>";
    }
  });

  /* 3) Aylık bütçe planı (zarf yöntemi) ------------------------------------------ */
  var BCAT = [opt("market", "Market", "Groceries"), opt("kira", "Kira / konut", "Rent / housing"), opt("fatura", "Faturalar", "Bills"), opt("ulasim", "Ulaşım", "Transport"),
    opt("yemek", "Dışarıda yemek", "Eating out"), opt("saglik", "Sağlık", "Health"), opt("egitim", "Eğitim", "Education"), opt("giyim", "Giyim", "Clothing"),
    opt("eglence", "Eğlence", "Fun"), opt("cocuk", "Çocuk", "Children"), opt("birikim", "Birikim", "Savings"), opt("diger", "Diğer", "Other")];
  D({
    id: "butce", color: "#0F5E9C", formTitle: lab("Zarf limiti ya da harcama ekle", "Add an envelope limit or a spend"), filterBy: "kind",
    empty: lab("Önce her kategori için bu ayın limitini (zarfını) ekle, sonra harcadıkça harcama kaydı gir.", "First add this month's limit (envelope) for each category, then log spending as you go."),
    fields: [{ k: "kind", label: lab("Tür", "Type"), type: "select", opts: [opt("spend", "Harcama", "Spend"), opt("limit", "Aylık limit (zarf)", "Monthly limit (envelope)")], def: "spend" },
      { k: "cat", label: lab("Kategori", "Category"), type: "select", opts: BCAT, def: "market" }, { k: "amount", label: lab("Tutar", "Amount"), type: "money", req: true },
      { k: "date", label: lab("Tarih", "Date"), type: "date", def: today, req: true }, { k: "note", label: lab("Not", "Note"), wide: true }],
    sort: function (a, b) { return (b.date || "").localeCompare(a.date || ""); },
    row: function (it, H) { return { title: optLabel(BCAT, it.cat) + (it.note ? " · " + esc(it.note) : ""), sub: (it.kind === "limit" ? tx("Limit", "Limit") + " · " + monthName(it.date) : H.fmtDate(it.date)), side: (it.kind === "limit" ? "⊡ " : "−") + money(it.amount), tone: it.kind === "limit" ? "info" : "" }; },
    summary: function (items) {
      var m = ym(today()), lim = {}, sp = {}, tl = 0, ts = 0;
      items.forEach(function (i) { if (ym(i.date) !== m) return; var a = num(i.amount); if (i.kind === "limit") { lim[i.cat] = (lim[i.cat] || 0) + a; tl += a; } else { sp[i.cat] = (sp[i.cat] || 0) + a; ts += a; } });
      var cats = BCAT.map(function (c) { return c[0]; }).filter(function (c) { return lim[c] || sp[c]; });
      var dLeft = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate() - new Date().getDate() + 1;
      return '<h2 class="lf-h">' + monthName(m) + "</h2>" + kpis([card(tx("Toplam limit", "Total limit"), money(tl)), card(tx("Harcanan", "Spent"), money(ts), tl ? Math.round(ts / tl * 100) + "%" : "", tl && ts > tl ? "bad" : ""),
        card(tx("Kalan", "Left"), money(tl - ts), tl - ts > 0 ? tx("Günlük " + money((tl - ts) / dLeft), money((tl - ts) / dLeft) + " a day") : "", tl - ts < 0 ? "bad" : "ok")]) +
        (cats.length ? '<ul class="lf-env">' + cats.map(function (c) { var l = lim[c] || 0, s = sp[c] || 0; return "<li><span>" + optLabel(BCAT, c) + "</span>" + bar(s, l || s, l && s > l ? "bad" : s > l * .85 ? "warn" : "") + "<b>" + money(s) + (l ? " / " + money(l) : "") + "</b></li>"; }).join("") + "</ul>" : "");
    }
  });

  /* ay adımı: ayın günü yoksa (ör. 31) ayın son günü */
  function stepM(d, n, day) { var x = new Date(d.getFullYear(), d.getMonth() + n, 1); x.setDate(Math.min(day, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate())); return x; }
  /* 4) Ödeme takvimi ------------------------------------------------------------- */
  var PTYPE = [opt("kira", "Kira", "Rent"), opt("fatura", "Fatura", "Bill"), opt("kredi", "Kredi / taksit", "Loan / instalment"), opt("kart", "Kredi kartı", "Credit card"),
    opt("aidat", "Aidat", "Service charge"), opt("vergi", "Vergi / harç", "Tax / fee"), opt("sigorta", "Sigorta", "Insurance"), opt("gelir", "Maaş / gelir", "Salary / income"), opt("diger", "Diğer", "Other")];
  D({
    id: "odeme", color: "#B4234A", formTitle: lab("Ödeme ya da maaş günü ekle", "Add a payment or payday"), filterBy: "type", horizon: 45,
    fields: [{ k: "name", label: lab("Ad", "Name"), req: true, ph: lab("ör. Ev kirası", "e.g. Rent") }, { k: "type", label: lab("Tür", "Type"), type: "select", opts: PTYPE, def: "fatura" },
      { k: "amount", label: lab("Tutar", "Amount"), type: "money" }, { k: "date", label: lab("Sıradaki tarih", "Next date"), type: "date", req: true },
      { k: "rep", label: lab("Tekrar", "Repeats"), type: "repeat", def: "monthly" }, { k: "note", label: lab("Not", "Note"), wide: true }],
    toggle: { k: "paid", label: lab("Ödendi", "Paid"), on: function (it, on, H) { if (on && it.rep && it.rep !== "none") { var d = H.parse(it.date); if (it.rep === "weekly") d.setDate(d.getDate() + 7); else if (it.rep === "monthly") d = new Date(d.getFullYear(), d.getMonth() + 1, Math.min(d.getDate(), new Date(d.getFullYear(), d.getMonth() + 2, 0).getDate())); else d = new Date(d.getFullYear() + 1, d.getMonth(), d.getDate()); it.date = H.iso(d); it.paid = false; it.lastPaid = H.iso(new Date()); } } },
    sort: function (a, b) { return LIFE.nextOcc(a.date, a.rep).localeCompare(LIFE.nextOcc(b.date, b.rep)); },
    row: function (it, H) { var n = LIFE.nextOcc(it.date, it.rep), dd = H.diffDays(it.date); return { title: esc(it.name), sub: optLabel(PTYPE, it.type) + " · " + H.fmtDate(n) + " (" + H.rel(n) + ")" + (it.rep !== "none" ? " · " + H.T.rep[it.rep] : "") + (it.lastPaid ? " · " + tx("son ödeme ", "last paid ") + H.fmtDate(it.lastPaid) : ""), side: it.amount ? (it.type === "gelir" ? "+" : "−") + money(it.amount) : "", done: it.paid, tone: dd < 0 && it.type !== "gelir" ? "bad" : dd <= 3 ? "warn" : "" }; },
    dates: function (it) { return [{ date: it.rep && it.rep !== "none" && LIFE.diffDays(it.date) < 0 ? it.date : LIFE.nextOcc(it.date, it.rep), title: it.name + (it.amount ? " · " + money(it.amount) : ""), rep: it.rep, keepOverdue: it.type !== "gelir" }]; },
    summary: function (items, H) {
      var m = ym(today()), out = 0, inc = 0, marks = {};
      items.forEach(function (i) {
        /* bu ay içindeki tekrarlar */
        var d = H.parse(i.date); if (!d) return; var dd0 = d.getDate(), s = new Date(d), end = new Date(+m.slice(0, 4), +m.slice(5) , 0), start = new Date(+m.slice(0, 4), +m.slice(5) - 1, 1), g = 0;
        while (s > start && i.rep && i.rep !== "none" && g++ < 60) { if (i.rep === "weekly") s.setDate(s.getDate() - 7); else if (i.rep === "monthly") s = stepM(s, -1, dd0); else s = stepM(s, -12, dd0); }
        g = 0; while (s <= end && g++ < 60) { if (s >= start) { var k = H.iso(s); marks[k] = [i.type === "gelir" ? "inc" : "pay", (marks[k] ? marks[k][1] + ", " : "") + i.name]; if (i.type === "gelir") inc += num(i.amount); else out += num(i.amount); } if (!i.rep || i.rep === "none") break; if (i.rep === "weekly") s.setDate(s.getDate() + 7); else if (i.rep === "monthly") s = stepM(s, 1, dd0); else s = stepM(s, 12, dd0); }
      });
      return '<div class="lf-two"><div><h2 class="lf-h">' + monthName(m) + "</h2>" + kpis([card(tx("Bu ayki ödemeler", "Payments this month"), money(out)), card(tx("Bu ayki gelir", "Income this month"), money(inc)), card(tx("Fark", "Difference"), money(inc - out), "", inc - out < 0 ? "bad" : "ok")]) + "</div>" + monthGrid(m, marks) + "</div>";
    }
  });

  /* 5) Abonelik takipçisi -------------------------------------------------------- */
  var SCAT = [opt("dizi", "Dizi ve film", "TV and film"), opt("muzik", "Müzik ve podcast", "Music and podcasts"), opt("internet", "İnternet ve telefon", "Internet and phone"), opt("bulut", "Bulut ve yazılım", "Cloud and software"),
    opt("oyun", "Oyun", "Gaming"), opt("spor", "Spor salonu", "Gym"), opt("haber", "Haber ve dergi", "News and magazines"), opt("alisveris", "Alışveriş üyeliği", "Shopping membership"), opt("diger", "Diğer", "Other")];
  var perMonth = function (i) { return i.period === "yearly" ? num(i.price) / 12 : i.period === "weekly" ? num(i.price) * 52 / 12 : num(i.price); };
  D({
    id: "abonelik", color: "#C2410C", formTitle: lab("Abonelik ekle", "Add a subscription"), filterBy: "cat",
    fields: [{ k: "name", label: lab("Hizmet", "Service"), req: true, ph: lab("ör. Müzik uygulaması", "e.g. Music app") }, { k: "cat", label: lab("Kategori", "Category"), type: "select", opts: SCAT, def: "dizi" },
      { k: "price", label: lab("Ücret", "Price"), type: "money", req: true }, { k: "period", label: lab("Dönem", "Billing"), type: "select", opts: [opt("monthly", "Aylık", "Monthly"), opt("yearly", "Yıllık", "Yearly"), opt("weekly", "Haftalık", "Weekly")], def: "monthly" },
      { k: "date", label: lab("Sonraki yenileme", "Next renewal"), type: "date", req: true }, { k: "used", label: lab("Son kullandığın gün", "Last time you used it"), type: "date", def: today },
      { k: "note", label: lab("Not (ör. iptal yolu)", "Note (e.g. how to cancel)"), wide: true }],
    sort: function (a, b) { return perMonth(b) - perMonth(a); },
    row: function (it, H) {
      var idle = it.used ? -H.diffDays(it.used) : null, rep = it.period === "yearly" ? "yearly" : it.period === "weekly" ? "weekly" : "monthly", n = LIFE.nextOcc(it.date, rep);
      return { title: esc(it.name), sub: optLabel(SCAT, it.cat) + " · " + tx("yenileme ", "renews ") + H.fmtDate(n) + (idle != null ? " · " + (idle >= 30 ? '<b class="warn">' + tx(idle + " gündür kullanılmadı", "unused for " + idle + " days") + "</b>" : tx("son kullanım " + H.rel(it.used), "used " + H.rel(it.used))) : "") + ' · <button type="button" class="linkbtn lf-used">' + tx("Bugün kullandım", "Used today") + "</button>",
        side: money(it.price) + "<small>/" + (it.period === "yearly" ? tx("yıl", "yr") : it.period === "weekly" ? tx("hafta", "wk") : tx("ay", "mo")) + "</small>", tone: idle != null && idle >= 30 ? "warn" : "" };
    },
    dates: function (it) { var rep = it.period === "yearly" ? "yearly" : it.period === "weekly" ? "weekly" : "monthly"; return [{ date: LIFE.nextOcc(it.date, rep), title: tx("Yenileme: ", "Renewal: ") + it.name + " · " + money(it.price), rep: rep }]; },
    summary: function (items, H) {
      var m = 0; items.forEach(function (i) { m += perMonth(i); });
      var idle = items.filter(function (i) { return i.used && -H.diffDays(i.used) >= 30; }), save = 0; idle.forEach(function (i) { save += perMonth(i); });
      return kpis([card(tx("Aylık toplam", "Per month"), money(m)), card(tx("Yıllık toplam", "Per year"), money(m * 12)), card(tx("30+ gün kullanılmayan", "Unused 30+ days"), String(idle.length), idle.length ? tx("İptal edersen ayda " + money(save) + " kalır", "Cancelling saves " + money(save) + " a month") : tx("Hepsi kullanılıyor", "All in use"), idle.length ? "warn" : "ok")]);
    },
    onClick: function (e, it, H) { if (e.target.classList.contains("lf-used") && it) { it.used = H.iso(new Date()); H.set(it); } }
  });

  /* 6) İlaç ve vitamin saatleri çizelgesi ---------------------------------------- */
  D({
    id: "ilac", color: "#0E7490", formTitle: lab("İlaç ya da vitamin ekle", "Add a medicine or supplement"),
    empty: lab("Doktorunun ya da eczacının söylediği şekilde ekle. Bu araç doz önermez; yalnızca senin yazdığın planı düzenli gösterir.", "Add it exactly as your doctor or pharmacist told you. This tool never suggests doses; it only shows the plan you enter."),
    fields: [{ k: "name", label: lab("İlaç / vitamin", "Medicine / supplement"), req: true }, { k: "dose", label: lab("Doz (reçetedeki gibi)", "Dose (as prescribed)"), ph: lab("ör. 1 tablet", "e.g. 1 tablet") },
      { k: "times", label: lab("Saatler", "Times"), req: true, ph: lab("ör. 08:00, 20:00", "e.g. 08:00, 20:00"), hint: lab("Virgülle ayır", "Separate with commas") },
      { k: "food", label: lab("Yemekle ilişkisi", "With food"), type: "select", opts: [opt("", "Belirtilmedi", "Not specified"), opt("tok", "Tok karnına", "With food"), opt("ac", "Aç karnına", "On an empty stomach"), opt("once", "Yemekten önce", "Before meals"), opt("sonra", "Yemekten sonra", "After meals")] },
      { k: "start", label: lab("Başlangıç", "Start"), type: "date", def: today }, { k: "end", label: lab("Bitiş (varsa)", "End (if any)"), type: "date" }, { k: "note", label: lab("Not", "Note"), wide: true }],
    row: function (it, H) { var over = it.end && H.diffDays(it.end) < 0; return { title: esc(it.name) + (it.dose ? " · " + esc(it.dose) : ""), sub: esc(it.times) + (it.food ? " · " + optLabel([["tok", lab("Tok karnına", "With food")], ["ac", lab("Aç karnına", "On an empty stomach")], ["once", lab("Yemekten önce", "Before meals")], ["sonra", lab("Yemekten sonra", "After meals")]], it.food) : "") + (it.end ? " · " + tx("bitiş ", "ends ") + H.fmtDate(it.end) : ""), done: over }; },
    dates: function (it) { return it.end ? [{ date: it.end, title: tx("Bitiyor: ", "Ends: ") + it.name }] : []; },
    summary: function (items, H) {
      var t = today(), slots = {};
      items.filter(function (i) { return (!i.start || i.start <= t) && (!i.end || i.end >= t); }).forEach(function (i) { String(i.times || "").split(/[,;\s]+/).forEach(function (s) { var m = s.match(/^(\d{1,2})[:.](\d{2})$/); if (m) { var k = m[1].padStart(2, "0") + ":" + m[2]; (slots[k] = slots[k] || []).push(i.name + (i.dose ? " (" + i.dose + ")" : "")); } }); });
      var ks = Object.keys(slots).sort(); if (!ks.length) return "";
      var now = new Date(), nk = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
      return '<h2 class="lf-h">' + tx("Bugünkü çizelge", "Today's schedule") + '</h2><ol class="lf-timeline">' + ks.map(function (k) { return '<li class="' + (k < nk ? "past" : "") + '"><time>' + k + "</time><span>" + slots[k].map(esc).join("<br>") + "</span></li>"; }).join("") + '</ol><button type="button" class="btn ghost" onclick="window.print()">' + tx("Çizelgeyi yazdır", "Print the schedule") + "</button>";
    }
  });

  /* 7) Sayaç ve fatura takibi ---------------------------------------------------- */
  var MT = [opt("elektrik", "Elektrik (kWh)", "Electricity (kWh)"), opt("dogalgaz", "Doğalgaz (m³)", "Natural gas (m³)"), opt("su", "Su (m³)", "Water (m³)")];
  var unit = function (t) { return t === "elektrik" ? "kWh" : "m³"; };
  D({
    id: "sayac", color: "#A16207", formTitle: lab("Sayaç okuması ekle", "Add a meter reading"), filterBy: "type",
    empty: lab("Sayaçtaki değeri ve tarihi gir. İki okumadan sonra tüketimini ve günlük ortalamanı hesaplarız.", "Enter the meter value and date. After two readings you will see your consumption and daily average."),
    fields: [{ k: "type", label: lab("Sayaç", "Meter"), type: "select", opts: MT, def: "elektrik" }, { k: "date", label: lab("Okuma tarihi", "Reading date"), type: "date", def: today, req: true },
      { k: "value", label: lab("Sayaç değeri", "Meter value"), type: "number", req: true }, { k: "bill", label: lab("Fatura tutarı (varsa)", "Bill amount (if any)"), type: "money" }],
    sort: function (a, b) { return a.type.localeCompare(b.type) || b.date.localeCompare(a.date); },
    row: function (it, H) {
      var prev = H.items().filter(function (x) { return x.type === it.type && x.date < it.date; }).sort(function (a, b) { return b.date.localeCompare(a.date); })[0];
      var use = prev ? num(it.value) - num(prev.value) : null, days = prev ? Math.max(1, Math.round((H.parse(it.date) - H.parse(prev.date)) / 864e5)) : null;
      return { title: optLabel(MT, it.type) + " · " + num(it.value).toLocaleString(EN ? "en-GB" : "tr-TR"), sub: H.fmtDate(it.date) + (use != null ? " · " + tx("önceki okumadan bu yana ", "since previous reading ") + use.toLocaleString(EN ? "en-GB" : "tr-TR", { maximumFractionDigits: 2 }) + " " + unit(it.type) + " (" + (use / days).toLocaleString(EN ? "en-GB" : "tr-TR", { maximumFractionDigits: 2 }) + " " + unit(it.type) + tx("/gün", "/day") + ")" : ""), side: it.bill ? money(it.bill) : "" };
    },
    summary: function (items, H) {
      return '<div class="lf-kpis">' + MT.map(function (m) {
        var r = items.filter(function (i) { return i.type === m[0]; }).sort(function (a, b) { return a.date.localeCompare(b.date); });
        if (r.length < 2) return card(LIFE.L(m[1]), r.length ? tx("1 okuma", "1 reading") : "—", tx("Ortalama için 2 okuma gerekir", "Two readings needed for an average"));
        var a = r[r.length - 2], b = r[r.length - 1], use = num(b.value) - num(a.value), days = Math.max(1, Math.round((H.parse(b.date) - H.parse(a.date)) / 864e5));
        var bill = r.filter(function (x) { return num(x.bill) > 0; }).pop(), per = "";
        if (bill) { var pv = r[r.indexOf(bill) - 1]; if (pv) { var u2 = num(bill.value) - num(pv.value); if (u2 > 0) per = tx("Son faturada birim maliyet ", "Unit cost on last bill ") + money(num(bill.bill) / u2) + "/" + unit(m[0]); } }
        return card(LIFE.L(m[1]), (use / days).toLocaleString(EN ? "en-GB" : "tr-TR", { maximumFractionDigits: 2 }) + " " + unit(m[0]) + tx("/gün", "/day"), tx("Son " + days + " günde " + use.toLocaleString("tr-TR", { maximumFractionDigits: 2 }) + " " + unit(m[0]), use.toLocaleString("en-GB", { maximumFractionDigits: 2 }) + " " + unit(m[0]) + " in the last " + days + " days") + (per ? "<br>" + per : ""));
      }).join("") + "</div>";
    }
  });

  /* 8) Kariyer merkezi: başvuru takibi ------------------------------------------- */
  var JST = [opt("plan", "Başvuracağım", "To apply"), opt("sent", "Başvurdum", "Applied"), opt("interview", "Mülakat", "Interview"), opt("offer", "Teklif", "Offer"), opt("no", "Olumsuz", "Rejected"), opt("drop", "Vazgeçtim", "Withdrawn")];
  D({
    id: "kariyer", color: "#1D4ED8", formTitle: lab("Başvuru ekle", "Add an application"), filterBy: "status",
    fields: [{ k: "company", label: lab("Şirket / kurum", "Company"), req: true }, { k: "role", label: lab("Pozisyon", "Role"), req: true },
      { k: "status", label: lab("Durum", "Status"), type: "select", opts: JST, def: "sent" }, { k: "applied", label: lab("Başvuru tarihi", "Applied on"), type: "date", def: today },
      { k: "next", label: lab("Sıradaki adım tarihi", "Next step date"), type: "date" }, { k: "nextwhat", label: lab("Sıradaki adım", "Next step"), ph: lab("ör. Teknik mülakat", "e.g. Technical interview") },
      { k: "url", label: lab("İlan bağlantısı", "Job link"), type: "url" }, { k: "contact", label: lab("İrtibat kişisi", "Contact") }, { k: "note", label: lab("Notlar", "Notes"), type: "textarea", wide: true }],
    sort: function (a, b) { var o = ["interview", "offer", "sent", "plan", "no", "drop"]; return o.indexOf(a.status) - o.indexOf(b.status) || (b.applied || "").localeCompare(a.applied || ""); },
    row: function (it, H) { return { title: esc(it.role) + " · " + esc(it.company), sub: optLabel(JST, it.status) + (it.applied ? " · " + tx("başvuru ", "applied ") + H.fmtDate(it.applied) : "") + (it.next ? " · " + esc(it.nextwhat || tx("sıradaki adım", "next step")) + ": " + H.fmtDate(it.next) : "") + (it.url && /^https?:\/\//.test(it.url) ? ' · <a href="' + esc(it.url) + '" target="_blank" rel="noopener nofollow">' + tx("ilan", "posting") + "</a>" : ""), done: it.status === "no" || it.status === "drop", tone: it.status === "offer" ? "ok" : it.status === "interview" ? "info" : "" }; },
    dates: function (it) { return it.next && ["no", "drop"].indexOf(it.status) < 0 ? [{ date: it.next, title: (it.nextwhat || tx("Sıradaki adım", "Next step")) + " · " + it.company }] : []; },
    summary: function (items) { return '<div class="lf-pipe">' + JST.map(function (s) { var c = items.filter(function (i) { return i.status === s[0]; }).length; return '<div class="lf-stage s-' + s[0] + '"><b>' + c + "</b><span>" + LIFE.L(s[1]) + "</span></div>"; }).join("") + "</div>"; }
  });

  /* 9) Mesai ve vardiya takvimi -------------------------------------------------- */
  var WT = [opt("normal", "Normal mesai", "Regular"), opt("fazla", "Fazla mesai", "Overtime"), opt("gece", "Gece vardiyası", "Night shift"), opt("haftasonu", "Hafta sonu çalışması", "Weekend work"),
    opt("tatil", "Resmî tatilde çalışma", "Public holiday work"), opt("izin", "Yıllık izin", "Annual leave"), opt("rapor", "Rapor", "Sick leave"), opt("off", "Hafta tatili", "Day off")];
  var hrs = function (it) { if (num(it.hours)) return num(it.hours); var a = (it.start || "").split(":"), b = (it.end || "").split(":"); if (a.length < 2 || b.length < 2) return 0; var m = (+b[0] * 60 + +b[1]) - (+a[0] * 60 + +a[1]); if (m < 0) m += 1440; return Math.max(0, (m - num(it.brk)) / 60); };
  D({
    id: "mesai", color: "#475569", formTitle: lab("Çalışma günü ekle", "Add a work day"), filterBy: "type",
    fields: [{ k: "date", label: lab("Tarih", "Date"), type: "date", def: today, req: true }, { k: "type", label: lab("Tür", "Type"), type: "select", opts: WT, def: "normal" },
      { k: "start", label: lab("Başlangıç", "Start"), type: "time" }, { k: "end", label: lab("Bitiş", "End"), type: "time" }, { k: "brk", label: lab("Mola (dakika)", "Break (minutes)"), type: "number", def: "" },
      { k: "hours", label: lab("Saat (elle)", "Hours (manual)"), type: "number", hint: lab("Boş bırakırsan saatlerden hesaplanır", "Leave empty to calculate from the times") }, { k: "note", label: lab("Not", "Note"), wide: true }],
    sort: function (a, b) { return b.date.localeCompare(a.date); },
    row: function (it, H) { var h = hrs(it); return { title: H.fmtDate(it.date) + " · " + optLabel(WT, it.type), sub: [it.start && it.end ? it.start + "–" + it.end : "", num(it.brk) ? tx("mola " + num(it.brk) + " dk", num(it.brk) + " min break") : "", it.note ? esc(it.note) : ""].filter(Boolean).join(" · "), side: h ? h.toLocaleString(EN ? "en-GB" : "tr-TR", { maximumFractionDigits: 2 }) + tx(" sa", " h") : "", tone: it.type === "fazla" || it.type === "tatil" ? "warn" : it.type === "izin" || it.type === "rapor" || it.type === "off" ? "info" : "" }; },
    summary: function (items) {
      var m = ym(today()), by = {}, tot = 0, marks = {};
      items.filter(function (i) { return ym(i.date) === m; }).forEach(function (i) { var h = hrs(i); by[i.type] = (by[i.type] || 0) + h; if (["izin", "rapor", "off"].indexOf(i.type) < 0) tot += h; marks[i.date] = [["fazla", "tatil", "haftasonu"].indexOf(i.type) > -1 ? "pay" : ["izin", "rapor", "off"].indexOf(i.type) > -1 ? "inc" : "work", optLabel(WT, i.type)]; });
      var ot = (by.fazla || 0) + (by.tatil || 0) + (by.haftasonu || 0), f = function (n) { return (n || 0).toLocaleString(EN ? "en-GB" : "tr-TR", { maximumFractionDigits: 1 }) + tx(" sa", " h"); };
      var leave = items.filter(function (i) { return ym(i.date) === m && i.type === "izin"; }).length;
      return '<div class="lf-two"><div><h2 class="lf-h">' + monthName(m) + "</h2>" + kpis([card(tx("Çalışılan", "Worked"), f(tot)), card(tx("Fazla / tatil / hafta sonu", "Overtime / holiday / weekend"), f(ot), "", ot ? "warn" : ""), card(tx("Yıllık izin", "Annual leave"), leave + tx(" gün", " days"))]) +
        '<p class="note">' + tx('Ücret karşılığını hesaplamak için <a href="/fazla-mesai-hesaplama/">fazla mesai hesaplama</a> aracını kullanabilirsin.', 'Use the <a href="/en/overtime-calculator/">overtime calculator</a> to work out the pay.') + "</p></div>" + monthGrid(m, marks) + "</div>";
    }
  });

  /* 10) Aile takvimi ------------------------------------------------------------- */
  var FK = [opt("dogum", "Doğum günü", "Birthday"), opt("yildonumu", "Yıl dönümü", "Anniversary"), opt("randevu", "Randevu", "Appointment"), opt("okul", "Okul", "School"),
    opt("gorev", "Ortak görev", "Shared task"), opt("odeme", "Ödeme", "Payment"), opt("kutlama", "Kutlama / davet", "Celebration"), opt("diger", "Diğer", "Other")];
  D({
    id: "aile", color: "#BE185D", formTitle: lab("Aile takvimine ekle", "Add to the family calendar"), filterBy: "kind",
    fields: [{ k: "title", label: lab("Başlık", "Title"), req: true, ph: lab("ör. Annemin doğum günü", "e.g. Mum's birthday") }, { k: "who", label: lab("Kim", "Who"), ph: lab("ör. Annem", "e.g. Mum") },
      { k: "kind", label: lab("Tür", "Type"), type: "select", opts: FK, def: "dogum" }, { k: "date", label: lab("Tarih", "Date"), type: "date", req: true, hint: lab("Doğum günlerinde doğum yılını girersen kaç yaşına gireceği gösterilir", "Enter the birth year for birthdays to see the age they turn") },
      { k: "rep", label: lab("Tekrar", "Repeats"), type: "repeat", def: "none" }, { k: "time", label: lab("Saat", "Time"), type: "time" }, { k: "note", label: lab("Not", "Note"), wide: true }],
    onForm: function (form) { var k = form.elements.kind, r = form.elements.rep; k.addEventListener("change", function () { if (/dogum|yildonumu/.test(k.value)) r.value = "yearly"; }); if (/dogum|yildonumu/.test(k.value) && r.value === "none") r.value = "yearly"; },
    sort: function (a, b) { return LIFE.nextOcc(a.date, a.rep).localeCompare(LIFE.nextOcc(b.date, b.rep)); },
    row: function (it, H) {
      var n = LIFE.nextOcc(it.date, it.rep), age = (it.kind === "dogum" || it.kind === "yildonumu") && it.rep === "yearly" ? (+n.slice(0, 4) - +it.date.slice(0, 4)) : 0;
      return { title: esc(it.title), sub: optLabel(FK, it.kind) + (it.who ? " · " + esc(it.who) : "") + " · " + H.fmtDate(n) + (it.time ? " " + it.time : "") + " (" + H.rel(n) + ")" + (age > 0 ? " · " + (it.kind === "dogum" ? tx(age + " yaşına giriyor", "turns " + age) : tx(age + ". yıl", age + " years")) : ""), tone: H.diffDays(n) <= 7 ? "warn" : "" };
    },
    dates: function (it) { return [{ date: LIFE.nextOcc(it.date, it.rep), title: it.title + (it.who ? " · " + it.who : ""), rep: it.rep }]; },
    summary: function (items) { var up = LIFE.upcoming(LIFE.REG.aile, items, 30); return kpis([card(tx("Önümüzdeki 30 gün", "Next 30 days"), String(up.length), up[0] ? esc(up[0].title) + " · " + LIFE.rel(up[0].date) : ""), card(tx("Kayıtlı gün", "Saved dates"), String(items.length))]); }
  });

  /* 11) Ev işleri paylaşım çizelgesi --------------------------------------------- */
  var EVERY = [opt("daily", "Her gün", "Daily"), opt("weekly", "Her hafta", "Weekly"), opt("monthly", "Her ay", "Monthly")];
  function rota(it) {
    var ppl = String(it.people || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean); if (!ppl.length) return { who: "", next: it.start || today() };
    var s = LIFE.parse(it.start || today()), t = new Date(); t.setHours(0, 0, 0, 0);
    var per = it.every === "daily" ? Math.floor((t - s) / 864e5) : it.every === "weekly" ? Math.floor((t - s) / (7 * 864e5)) : (t.getFullYear() - s.getFullYear()) * 12 + t.getMonth() - s.getMonth();
    per = Math.max(0, per);
    var nx = new Date(s); if (it.every === "daily") nx.setDate(s.getDate() + per + 1); else if (it.every === "weekly") nx.setDate(s.getDate() + (per + 1) * 7); else nx = new Date(s.getFullYear(), s.getMonth() + per + 1, s.getDate());
    return { who: ppl[per % ppl.length], after: ppl[(per + 1) % ppl.length], next: LIFE.iso(nx) };
  }
  D({
    id: "evisleri", color: "#15803D", formTitle: lab("Görev ekle", "Add a chore"),
    empty: lab("Görevi ve sırayla yapacak kişileri yaz (virgülle). Sıra her dönemde kendiliğinden döner.", "Enter the chore and the people taking turns (comma separated). The turn rotates automatically each period."),
    fields: [{ k: "task", label: lab("Görev", "Chore"), req: true, ph: lab("ör. Bulaşık", "e.g. Dishes") }, { k: "people", label: lab("Sırayla yapacaklar", "People taking turns"), req: true, ph: lab("ör. Ayşe, Mert, Can", "e.g. Amy, Ben, Cal") },
      { k: "every", label: lab("Ne sıklıkla", "How often"), type: "select", opts: EVERY, def: "weekly" }, { k: "start", label: lab("Sıranın başladığı gün", "Rota starts on"), type: "date", def: today }],
    toggle: { k: "done", label: lab("Bu dönem yapıldı", "Done this period"), on: function (it, on, H) { it.doneFor = on ? rota(it).next : ""; } },
    row: function (it, H) { var r = rota(it), done = it.done && it.doneFor === r.next; if (it.done && !done) it.done = false; return { title: esc(it.task) + " · <span class=\"lf-who\">" + esc(r.who) + "</span>", sub: optLabel(EVERY, it.every) + " · " + tx("sonra: ", "next: ") + esc(r.after || "") + " (" + H.fmtDate(r.next) + ")", done: done }; },
    dates: function (it) { var r = rota(it); return [{ date: r.next, title: it.task + " → " + (r.after || "") }]; },
    summary: function (items) {
      var by = {}; items.forEach(function (i) { var r = rota(i); if (r.who) (by[r.who] = by[r.who] || []).push(i.task); });
      var ks = Object.keys(by); return ks.length ? '<h2 class="lf-h">' + tx("Bu dönem kimde ne var?", "Who does what now?") + '</h2><div class="lf-people">' + ks.map(function (k) { return '<div class="lf-person"><b>' + esc(k) + "</b><span>" + by[k].map(esc).join(", ") + "</span></div>"; }).join("") + "</div>" : "";
    }
  });

  /* 12) Ev stok ve son kullanma tarihi ------------------------------------------- */
  var PLACE = [opt("mutfak", "Mutfak dolabı", "Kitchen cupboard"), opt("buzdolabi", "Buzdolabı", "Fridge"), opt("dondurucu", "Dondurucu", "Freezer"), opt("temizlik", "Temizlik", "Cleaning"),
    opt("banyo", "Banyo", "Bathroom"), opt("ilac", "İlaç dolabı", "Medicine cabinet"), opt("diger", "Diğer", "Other")];
  D({
    id: "stok", color: "#B45309", formTitle: lab("Ürün ekle", "Add an item"), filterBy: "place",
    fields: [{ k: "name", label: lab("Ürün", "Item"), req: true }, { k: "place", label: lab("Yer", "Where"), type: "select", opts: PLACE, def: "mutfak" },
      { k: "qty", label: lab("Adet / miktar", "Quantity"), type: "number", def: 1 }, { k: "min", label: lab("En az kaç olsun?", "Keep at least"), type: "number", hint: lab("Bunun altına düşünce alışveriş önerisi çıkar", "Below this it is suggested for shopping") },
      { k: "exp", label: lab("Son kullanma tarihi", "Use-by date"), type: "date" }, { k: "note", label: lab("Not", "Note"), wide: true }],
    sort: function (a, b) { return (a.exp || "9999").localeCompare(b.exp || "9999"); },
    row: function (it, H) { var n = it.exp ? H.diffDays(it.exp) : null, low = it.min !== "" && it.min != null && num(it.qty) < num(it.min); return { title: esc(it.name) + ' <span class="lf-qty">×' + (num(it.qty) || 0) + "</span>", sub: optLabel(PLACE, it.place) + (it.exp ? " · SKT " + H.fmtDate(it.exp) + " (" + (n < 0 ? tx("geçti", "expired") : H.rel(it.exp)) + ")" : "") + (low ? " · " + tx("azaldı", "running low") : "") + ' · <button type="button" class="linkbtn lf-minus">−1</button> <button type="button" class="linkbtn lf-plus">+1</button>', tone: n != null && n < 0 ? "bad" : (n != null && n <= 7) || low ? "warn" : "" }; },
    dates: function (it) { return it.exp ? [{ date: it.exp, title: tx("SKT: ", "Use by: ") + it.name, keepOverdue: true }] : []; },
    summary: function (items, H) {
      var exp = items.filter(function (i) { return i.exp && H.diffDays(i.exp) < 0; }), soon = items.filter(function (i) { return i.exp && H.diffDays(i.exp) >= 0 && H.diffDays(i.exp) <= 7; }), low = items.filter(function (i) { return i.min !== "" && i.min != null && num(i.qty) < num(i.min); });
      return kpis([card(tx("Süresi geçen", "Expired"), String(exp.length), "", exp.length ? "bad" : "ok"), card(tx("7 gün içinde", "Within 7 days"), String(soon.length), soon.slice(0, 3).map(function (i) { return esc(i.name); }).join(", "), soon.length ? "warn" : ""),
        card(tx("Azalan", "Running low"), String(low.length), low.length ? '<button type="button" class="linkbtn lf-toshop">' + tx("Alışveriş listesine ekle", "Add to shopping list") + "</button>" : "")]);
    },
    onClick: function (e, it, H) {
      if (it && (e.target.classList.contains("lf-minus") || e.target.classList.contains("lf-plus"))) { it.qty = Math.max(0, num(it.qty) + (e.target.classList.contains("lf-plus") ? 1 : -1)); H.set(it); }
      if (e.target.classList.contains("lf-toshop")) {
        var shop = LIFE.load("kv_life_alisveris"), have = shop.map(function (s) { return s.name.toLowerCase(); }), added = 0;
        H.items().filter(function (i) { return i.min !== "" && i.min != null && num(i.qty) < num(i.min) && have.indexOf(i.name.toLowerCase()) < 0; }).forEach(function (i) { shop.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: i.name, qty: String(num(i.min) - num(i.qty)), cat: i.place === "temizlik" ? "temizlik" : i.place === "banyo" ? "bakim" : "temel", got: false }); added++; });
        LIFE.store("kv_life_alisveris", shop); e.target.textContent = added ? tx(added + " ürün eklendi", added + " added") : tx("Zaten listede", "Already on the list");
      }
    }
  });

  /* 13) Araç sahibi kontrol merkezi ---------------------------------------------- */
  var CK = [opt("muayene", "Araç muayenesi", "Vehicle inspection"), opt("trafik", "Trafik sigortası", "Compulsory insurance"), opt("kasko", "Kasko", "Comprehensive insurance"),
    opt("mtv", "Motorlu Taşıtlar Vergisi", "Vehicle tax"), opt("yag", "Yağ değişimi", "Oil change"), opt("lastik", "Lastik değişimi", "Tyre change"), opt("bakim", "Periyodik bakım", "Service"),
    opt("onarim", "Onarım", "Repair"), opt("yakit", "Yakıt", "Fuel"), opt("diger", "Diğer", "Other")];
  D({
    id: "arac", color: "#334155", formTitle: lab("Kayıt ekle", "Add a record"), filterBy: "kind",
    fields: [{ k: "kind", label: lab("İşlem", "Type"), type: "select", opts: CK, def: "bakim" }, { k: "date", label: lab("Yapıldığı tarih", "Done on"), type: "date", def: today },
      { k: "km", label: lab("Kilometre", "Odometer (km)"), type: "number" }, { k: "cost", label: lab("Tutar", "Cost"), type: "money" },
      { k: "next", label: lab("Sonraki tarih", "Next due date"), type: "date" }, { k: "nextkm", label: lab("Sonraki km", "Next due at (km)"), type: "number" }, { k: "note", label: lab("Not / servis", "Note / garage"), wide: true }],
    sort: function (a, b) { return (b.date || "").localeCompare(a.date || ""); },
    row: function (it, H) { return { title: optLabel(CK, it.kind) + (it.note ? " · " + esc(it.note) : ""), sub: [it.date ? H.fmtDate(it.date) : "", num(it.km) ? num(it.km).toLocaleString("tr-TR") + " km" : "", it.next ? tx("sonraki ", "next ") + H.fmtDate(it.next) + " (" + H.rel(it.next) + ")" : "", num(it.nextkm) ? tx("sonraki ", "next at ") + num(it.nextkm).toLocaleString("tr-TR") + " km" : ""].filter(Boolean).join(" · "), side: it.cost ? money(it.cost) : "", tone: it.next && H.diffDays(it.next) < 0 ? "bad" : it.next && H.diffDays(it.next) <= 30 ? "warn" : "" }; },
    dates: function (it) { return it.next ? [{ date: it.next, title: optLabel(CK, it.kind), keepOverdue: true }] : []; },
    summary: function (items, H) {
      var y = String(new Date().getFullYear()), cost = 0, km = 0; items.forEach(function (i) { if ((i.date || "").slice(0, 4) === y) cost += num(i.cost); km = Math.max(km, num(i.km)); });
      var due = items.filter(function (i) { return num(i.nextkm) && km && num(i.nextkm) - km <= 1000; });
      return kpis([card(tx(y + " masrafı", y + " costs"), money(cost)), card(tx("Son kilometre", "Latest odometer"), km ? km.toLocaleString("tr-TR") + " km" : "—"),
        card(tx("Kilometresi yaklaşan", "Due by km"), String(due.length), due.map(function (i) { return optLabel(CK, i.kind) + " (" + (num(i.nextkm) - km).toLocaleString("tr-TR") + " km)"; }).join(", "), due.length ? "warn" : "")]);
    }
  });

  /* 14) Kargo takip defteri ------------------------------------------------------ */
  var CARRIERS = {
    yurtici: ["Yurtiçi Kargo", "https://www.yurticikargo.com/tr/online-servisler/gonderi-sorgula?code={n}"],
    aras: ["Aras Kargo", "https://kargotakip.araskargo.com.tr/mainpage.aspx?code={n}"],
    dhlecom: ["DHL eCommerce (MNG Kargo)", "https://www.dhlecommerce.com.tr/"],
    ptt: ["PTT Kargo", "https://gonderitakip.ptt.gov.tr/Track/Verify?q={n}"],
    surat: ["Sürat Kargo", "https://www.suratkargo.com.tr/"],
    hepsijet: ["HepsiJET", "https://www.hepsijet.com/"],
    trendyol: ["Trendyol Express", "https://www.trendyol.com/kargo-takip"],
    ups: ["UPS", "https://www.ups.com/track?loc=tr_TR&tracknum={n}"],
    dhl: ["DHL Express", "https://www.dhl.com/tr-tr/home/tracking/tracking-express.html?tracking-id={n}"],
    fedex: ["FedEx", "https://www.fedex.com/fedextrack/?trknbr={n}"],
    other: [tx("Diğer", "Other"), ""]
  };
  D({
    id: "kargo", color: "#9A3412", formTitle: lab("Gönderi ekle", "Add a parcel"),
    empty: lab("Takip numarasını ve kargo firmasını ekle. Durum, firmanın kendi takip sayfasında gösterilir; numara yalnızca bu cihazda saklanır.", "Add the tracking number and carrier. The status is shown on the carrier's own tracking page; the number stays on this device."),
    fields: [{ k: "carrier", label: lab("Kargo firması", "Carrier"), type: "select", opts: Object.keys(CARRIERS).map(function (k) { return [k, CARRIERS[k][0]]; }), def: "yurtici" },
      { k: "code", label: lab("Takip numarası", "Tracking number"), req: true }, { k: "what", label: lab("Ne geliyor / gidiyor?", "What is it?"), ph: lab("ör. Kulaklık", "e.g. Headphones") },
      { k: "dir", label: lab("Yön", "Direction"), type: "select", opts: [opt("in", "Bana geliyor", "Incoming"), opt("out", "Ben gönderdim", "Outgoing")], def: "in" }, { k: "date", label: lab("Tarih", "Date"), type: "date", def: today }],
    toggle: { k: "done", label: lab("Teslim edildi", "Delivered") },
    sort: function (a, b) { return (a.done ? 1 : 0) - (b.done ? 1 : 0) || (b.date || "").localeCompare(a.date || ""); },
    row: function (it, H) { var c = CARRIERS[it.carrier] || CARRIERS.other, u = c[1] ? c[1].replace("{n}", encodeURIComponent(it.code)) : ""; return { title: esc(it.what || c[0]) + ' <code class="lf-code">' + esc(it.code) + "</code>", sub: c[0] + " · " + (it.dir === "out" ? tx("gönderdim", "sent") : tx("geliyor", "incoming")) + (it.date ? " · " + H.fmtDate(it.date) : ""), side: (u ? '<a class="btn small" href="' + esc(u) + '" target="_blank" rel="noopener nofollow">' + tx("Takip sayfası", "Track") + "</a>" : "") + ' <button type="button" class="btn ghost small lf-copy">' + tx("Kopyala", "Copy") + "</button>", done: it.done }; },
    onClick: function (e, it) { if (e.target.classList.contains("lf-copy") && it) (navigator.clipboard ? navigator.clipboard.writeText(it.code) : Promise.reject()).then(function () { e.target.textContent = tx("Kopyalandı", "Copied"); }, function () {}); },
    summary: function (items) { var open = items.filter(function (i) { return !i.done; }).length; return kpis([card(tx("Yoldaki gönderi", "In transit"), String(open)), card(tx("Teslim edilen", "Delivered"), String(items.length - open))]); }
  });

  /* 15) Kişisel yakıt defteri (Akaryakıt merkezi içinde) ------------------------- */
  var FT = [opt("benzin", "Benzin", "Petrol"), opt("motorin", "Motorin", "Diesel"), opt("lpg", "LPG", "LPG")];
  D({
    id: "yakit", color: "#B91C1C", formTitle: lab("Yakıt alımını kaydet", "Log a fill-up"), filterBy: "fuel",
    empty: lab("Her yakıt alımında litre fiyatını, litreyi ve kilometreyi yaz. Ortalamalar yalnızca senin kayıtlarından hesaplanır.", "Log the price per litre, litres and odometer at every fill-up. Averages are calculated only from your entries."),
    fields: [{ k: "date", label: lab("Tarih", "Date"), type: "date", def: today, req: true }, { k: "fuel", label: lab("Yakıt", "Fuel"), type: "select", opts: FT, def: "benzin" },
      { k: "lprice", label: lab("Litre fiyatı", "Price per litre"), type: "money", req: true }, { k: "liters", label: lab("Litre", "Litres"), type: "number", req: true },
      { k: "km", label: lab("Kilometre", "Odometer (km)"), type: "number" }, { k: "full", label: lab("Depoyu doldurdum", "Filled the tank"), type: "check", def: true },
      { k: "station", label: lab("İstasyon / şehir", "Station / city") }],
    sort: function (a, b) { return b.date.localeCompare(a.date) || num(b.km) - num(a.km); },
    row: function (it, H) { return { title: H.fmtDate(it.date) + " · " + optLabel(FT, it.fuel), sub: num(it.liters).toLocaleString("tr-TR", { maximumFractionDigits: 2 }) + " L × " + money(it.lprice) + (num(it.km) ? " · " + num(it.km).toLocaleString("tr-TR") + " km" : "") + (it.station ? " · " + esc(it.station) : ""), side: money(num(it.liters) * num(it.lprice)) }; },
    summary: function (items, H) {
      var y = new Date(Date.now() - 30 * 864e5), last30 = items.filter(function (i) { return H.parse(i.date) >= y; }), spent = 0; last30.forEach(function (i) { spent += num(i.liters) * num(i.lprice); });
      var full = items.filter(function (i) { return i.full && num(i.km); }).sort(function (a, b) { return num(a.km) - num(b.km); }), cons = "";
      if (full.length >= 2) { var a = full[full.length - 2], b = full[full.length - 1], lit = 0; items.forEach(function (i) { if (num(i.km) > num(a.km) && num(i.km) <= num(b.km)) lit += num(i.liters); }); var dkm = num(b.km) - num(a.km); if (dkm > 0 && lit > 0) cons = (lit / dkm * 100).toLocaleString(EN ? "en-GB" : "tr-TR", { maximumFractionDigits: 1 }) + " L/100 km"; }
      var lastP = {}; items.slice().sort(function (a, b) { return a.date.localeCompare(b.date); }).forEach(function (i) { lastP[i.fuel] = i; });
      return kpis([card(tx("Son 30 gün", "Last 30 days"), money(spent)), card(tx("Son ölçülen tüketim", "Latest measured use"), cons || "—", cons ? "" : tx("İki dolu depo arası gerekir", "Needs two full fill-ups")),
        card(tx("Son ödediğin litre fiyatı", "Last price you paid"), Object.keys(lastP).map(function (k) { return optLabel(FT, k) + " " + money(lastP[k].lprice); }).join("<br>") || "—", Object.keys(lastP).length ? tx("Senin kaydın, güncel pompa fiyatı değil", "Your own entry, not today's pump price") : "")]);
    }
  });
})();
