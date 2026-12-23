/* Kolayı Var — Günlük yaşam araçları motoru.
   Her araç LIFE.define({...}) ile alanlarını ve kurallarını tanımlar; motor formu, listeyi,
   özetleri, yaklaşan tarihleri, dışa aktarmayı ve yedeklemeyi üretir.
   Veriler yalnızca bu tarayıcıda (localStorage) tutulur; hiçbir sunucuya gönderilmez. */
(function () {
  "use strict";
  var EN = document.documentElement.lang === "en";
  var L = function (o) { return o == null ? "" : (typeof o === "string" ? o : (EN ? o.en : o.tr)); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var T = EN ? {
    add: "Add", save: "Save", cancel: "Cancel", edit: "Edit", del: "Delete", undo: "Undo", deleted: "Deleted.", saved: "Saved.",
    empty: "Nothing here yet. Add your first entry with the form.", all: "All", search: "Search", upcoming: "Coming up", none: "No upcoming dates in the next 60 days.",
    today: "today", tomorrow: "tomorrow", inDays: "in {n} days", ago: "{n} days ago", overdue: "overdue",
    csv: "Download CSV", json: "Back up (JSON)", imp: "Restore backup", ics: "Add to calendar (.ics)", wipe: "Delete all data",
    wipeQ: "Delete all entries in this tool on this device? This cannot be undone. Download a backup first if you need one.",
    badFile: "This file is not a backup of this tool.", restored: "Backup restored.", req: "Please fill in: ", local: "Saved only on this device. Nothing is uploaded.",
    count: "{n} entries", rep: { none: "Does not repeat", weekly: "Every week", monthly: "Every month", yearly: "Every year" }
  } : {
    add: "Ekle", save: "Kaydet", cancel: "Vazgeç", edit: "Düzenle", del: "Sil", undo: "Geri al", deleted: "Silindi.", saved: "Kaydedildi.",
    empty: "Henüz kayıt yok. İlk kaydını formdan ekle.", all: "Tümü", search: "Ara", upcoming: "Yaklaşanlar", none: "Önümüzdeki 60 günde yaklaşan tarih yok.",
    today: "bugün", tomorrow: "yarın", inDays: "{n} gün sonra", ago: "{n} gün önce", overdue: "gecikti",
    csv: "CSV indir", json: "Yedek al (JSON)", imp: "Yedeği geri yükle", ics: "Takvime ekle (.ics)", wipe: "Tüm verileri sil",
    wipeQ: "Bu araçtaki tüm kayıtlar bu cihazdan silinsin mi? Bu işlem geri alınamaz. Gerekirse önce yedek indir.",
    badFile: "Bu dosya bu aracın yedeği değil.", restored: "Yedek geri yüklendi.", req: "Lütfen doldur: ", local: "Yalnızca bu cihazda saklanır, hiçbir yere yüklenmez.",
    count: "{n} kayıt", rep: { none: "Tekrarlanmaz", weekly: "Her hafta", monthly: "Her ay", yearly: "Her yıl" }
  };
  /* ---- tarih yardımcıları (yerel saat) ---- */
  function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function parse(s) { if (!s) return null; var p = String(s).split("-"); return p.length === 3 ? new Date(+p[0], p[1] - 1, +p[2]) : null; }
  function todayD() { var d = new Date(); d.setHours(0, 0, 0, 0); return d; }
  function diffDays(s) { var d = parse(s); return d ? Math.round((d - todayD()) / 864e5) : null; }
  function addMonths(d, n) { var x = new Date(d.getFullYear(), d.getMonth() + n, 1), last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); x.setDate(Math.min(d.getDate(), last)); return x; }
  /* Tekrarlayan bir tarihin bugünden itibaren ilk geçerli tekrarı */
  function nextOcc(s, rep) {
    var d = parse(s), t = todayD(); if (!d) return null;
    if (!rep || rep === "none" || d >= t) return iso(d);
    var guard = 0;
    while (d < t && guard++ < 2000) {
      if (rep === "weekly") d.setDate(d.getDate() + 7);
      else if (rep === "monthly") d = addMonths(d, 1);
      else if (rep === "yearly") d = new Date(d.getFullYear() + 1, d.getMonth(), Math.min(d.getDate(), new Date(d.getFullYear() + 1, d.getMonth() + 1, 0).getDate()));
      else break;
    }
    return iso(d);
  }
  function rel(s) {
    var n = diffDays(s); if (n == null) return "";
    if (n === 0) return T.today; if (n === 1) return T.tomorrow;
    return n > 0 ? T.inDays.replace("{n}", n) : T.ago.replace("{n}", -n);
  }
  function fmtDate(s) { var d = parse(s); return d ? d.toLocaleDateString(EN ? "en-GB" : "tr-TR", { day: "numeric", month: "short", year: "numeric" }) : ""; }
  function num(v) { v = String(v == null ? "" : v).trim().replace(/\s/g, ""); if (/,\d+$/.test(v) && v.indexOf(".") > -1) v = v.replace(/\./g, ""); var n = parseFloat(v.replace(",", ".")); return isFinite(n) ? n : 0; }
  function money(n) { return (isFinite(n) ? n : 0).toLocaleString(EN ? "en-GB" : "tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + (EN ? "" : " ₺"); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function load(k) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function dl(name, text, type) { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); }

  var REG = {};
  /* ---- ICS (RFC 5545) ---- */
  function ics(events, name) {
    var lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Kolayi Var//" + name + "//TR", "CALSCALE:GREGORIAN"];
    var stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
    var e = function (s) { return String(s).replace(/\\/g, "\\\\").replace(/[,;]/g, function (c) { return "\\" + c; }).replace(/\n/g, "\\n"); };
    events.forEach(function (ev) {
      var d = ev.date.replace(/-/g, ""), nx = iso(new Date(parse(ev.date).getTime() + 864e5)).replace(/-/g, "");
      lines.push("BEGIN:VEVENT", "UID:" + ev.uid + "@kolayivar.github.io", "DTSTAMP:" + stamp, "DTSTART;VALUE=DATE:" + d, "DTEND;VALUE=DATE:" + nx, "SUMMARY:" + e(ev.title));
      var rr = { weekly: "WEEKLY", monthly: "MONTHLY", yearly: "YEARLY" }[ev.rep];
      if (rr) lines.push("RRULE:FREQ=" + rr);
      if (ev.note) lines.push("DESCRIPTION:" + e(ev.note));
      lines.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + e(ev.title), "TRIGGER:-PT12H", "END:VALARM", "END:VEVENT");
    });
    lines.push("END:VCALENDAR");
    return lines.join("\r\n");
  }

  function define(cfg) {
    cfg.key = "kv_life_" + cfg.id;
    REG[cfg.id] = cfg;
    var mount = document.getElementById("life-" + cfg.id);
    if (mount) render(cfg, mount);
    return cfg;
  }
  /* Bir aracın yaklaşan tarihleri (Benim Günüm de kullanır) */
  function upcoming(cfg, items, days) {
    days = days == null ? 60 : days;
    var out = [];
    (items || load(cfg.key)).forEach(function (it) {
      var list = cfg.dates ? cfg.dates(it, { nextOcc: nextOcc, diffDays: diffDays }) : [];
      (list || []).forEach(function (x) {
        if (!x || !x.date) return;
        var n = diffDays(x.date);
        if (n != null && n <= days && (n >= -(x.keepOverdue ? 30 : 0))) out.push({ date: x.date, n: n, title: x.title, rep: x.rep, tone: x.tone, app: cfg.id, uid: it.id + "-" + (x.k || "d"), note: x.note });
      });
    });
    return out.sort(function (a, b) { return a.n - b.n; });
  }

  function fieldHtml(f, v) {
    var id = "lf-" + f.k, lab = L(f.label) + (f.req ? " *" : ""), ph = f.ph ? ' placeholder="' + esc(L(f.ph)) + '"' : "", val = v == null ? (f.def != null ? (typeof f.def === "function" ? f.def() : f.def) : "") : v;
    var inp;
    if (f.type === "select" || f.type === "repeat") {
      var opts = f.type === "repeat" ? ["none", "weekly", "monthly", "yearly"].map(function (k) { return [k, T.rep[k]]; }) : f.opts.map(function (o) { return Array.isArray(o) ? [o[0], L(o[1])] : [o, o]; });
      inp = '<select id="' + id + '" name="' + f.k + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(val) === String(o[0]) ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("") + "</select>";
    } else if (f.type === "textarea") inp = '<textarea id="' + id + '" name="' + f.k + '" rows="2"' + ph + ">" + esc(val) + "</textarea>";
    else if (f.type === "check") inp = '<label class="lf-check"><input type="checkbox" id="' + id + '" name="' + f.k + '"' + (val ? " checked" : "") + "> " + esc(L(f.label)) + "</label>";
    else {
      var t = { date: "date", money: "text", number: "text", url: "url", time: "time", tel: "tel" }[f.type] || "text";
      var im = (f.type === "money" || f.type === "number") ? ' inputmode="decimal"' : "";
      inp = '<input id="' + id + '" name="' + f.k + '" type="' + t + '"' + im + ph + ' value="' + esc(val) + '"' + (f.type === "url" ? ' autocomplete="off"' : "") + ">";
    }
    return '<div class="field' + (f.wide ? " wide" : "") + '">' + (f.type === "check" ? "" : '<label for="' + id + '">' + esc(lab) + "</label>") + inp + (f.hint ? '<small class="lf-hint">' + esc(L(f.hint)) + "</small>" : "") + "</div>";
  }

  function render(cfg, root) {
    var items = load(cfg.key), editing = null, filter = "", q = "", lastDel = null;
    root.innerHTML =
      '<div class="lf-app" style="--lf:' + (cfg.color || "#0B7250") + '">' +
      '<section class="lf-summary" aria-live="polite"></section>' +
      '<div class="lf-grid"><form class="lf-form box" novalidate><h2 class="lf-ft">' + esc(L(cfg.formTitle) || T.add) + '</h2><div class="fields"></div>' +
      '<div class="lf-actions"><button type="submit" class="btn lf-submit">' + esc(L(cfg.addLabel) || T.add) + '</button><button type="button" class="btn ghost lf-cancel" hidden>' + T.cancel + '</button></div>' +
      '<p class="lf-msg note" role="status"></p></form>' +
      '<section class="lf-listwrap"><div class="lf-tools"></div><ul class="lf-list"></ul></section></div>' +
      (cfg.dates ? '<section class="lf-up box"><h2>' + T.upcoming + '</h2><ul class="lf-uplist"></ul><button type="button" class="btn ghost lf-ics">' + T.ics + "</button></section>" : "") +
      '<details class="lf-data"><summary>' + (EN ? "Data and backup" : "Veri ve yedek") + '</summary><p class="note">' + T.local + '</p><div class="lf-actions">' +
      '<button type="button" class="btn ghost lf-csv">' + T.csv + '</button><button type="button" class="btn ghost lf-json">' + T.json + '</button>' +
      '<label class="btn ghost">' + T.imp + '<input type="file" class="sr-only lf-imp" accept=".json,application/json"></label>' +
      '<button type="button" class="btn ghost lf-wipe">' + T.wipe + "</button></div></details></div>";
    var $ = function (s) { return root.querySelector(s); };
    var form = $(".lf-form"), fields = $(".fields"), list = $(".lf-list"), msg = $(".lf-msg");
    function drawForm(it) {
      fields.innerHTML = cfg.fields.map(function (f) { return fieldHtml(f, it ? it[f.k] : null); }).join("");
      $(".lf-submit").textContent = it ? T.save : (L(cfg.addLabel) || T.add);
      $(".lf-cancel").hidden = !it;
      $(".lf-ft").textContent = it ? T.edit : (L(cfg.formTitle) || T.add);
      if (cfg.onForm) cfg.onForm(form, it);
    }
    function read() {
      var o = {};
      cfg.fields.forEach(function (f) {
        var el = form.elements[f.k]; if (!el) return;
        var v = f.type === "check" ? el.checked : el.value.trim();
        if ((f.type === "money" || f.type === "number") && v !== "") v = num(v);
        o[f.k] = v;
      });
      return o;
    }
    function persist() { if (!store(cfg.key, items)) msg.textContent = EN ? "Could not save: browser storage is full or disabled." : "Kaydedilemedi: tarayıcı depolaması dolu ya da kapalı."; }
    function draw() {
      var shown = items.filter(function (it) {
        if (filter && cfg.filterBy && String(it[cfg.filterBy]) !== filter) return false;
        if (q) { var hay = cfg.fields.map(function (f) { return it[f.k]; }).join(" ").toLocaleLowerCase(EN ? "en" : "tr"); if (hay.indexOf(q) < 0) return false; }
        return true;
      });
      if (cfg.sort) shown.sort(cfg.sort);
      $(".lf-summary").innerHTML = cfg.summary ? cfg.summary(items, H) : "";
      var tools = "";
      if (cfg.filterBy) {
        var f = cfg.fields.filter(function (x) { return x.k === cfg.filterBy; })[0];
        tools += '<div class="lf-chips" role="group">' + [["", T.all]].concat(f.opts.map(function (o) { return Array.isArray(o) ? [o[0], L(o[1])] : [o, o]; })).map(function (o) {
          var c = o[0] === "" ? items.length : items.filter(function (it) { return String(it[cfg.filterBy]) === String(o[0]); }).length;
          return (o[0] === "" || c) ? '<button type="button" class="lf-chip" data-f="' + esc(o[0]) + '" aria-pressed="' + (filter === o[0]) + '">' + esc(o[1]) + " <span>" + c + "</span></button>" : "";
        }).join("") + "</div>";
      }
      if (items.length > 6) tools += '<input type="search" class="lf-search" placeholder="' + T.search + '" value="' + esc(q) + '" aria-label="' + T.search + '">';
      var tl = $(".lf-tools"); if (!tl.contains(document.activeElement)) tl.innerHTML = tools;
      list.innerHTML = shown.length ? shown.map(function (it) {
        var r = cfg.row(it, H);
        return '<li class="lf-item' + (r.done ? " done" : "") + (r.tone ? " t-" + r.tone : "") + '" data-id="' + it.id + '">' +
          (cfg.toggle ? '<input type="checkbox" class="lf-tg" aria-label="' + esc(L(cfg.toggle.label)) + '"' + (it[cfg.toggle.k] ? " checked" : "") + ">" : "") +
          '<div class="lf-main"><b>' + r.title + "</b>" + (r.sub ? '<span class="lf-sub">' + r.sub + "</span>" : "") + "</div>" +
          (r.side ? '<div class="lf-side">' + r.side + "</div>" : "") +
          '<div class="lf-btns"><button type="button" class="lf-e" aria-label="' + T.edit + '">✎</button><button type="button" class="lf-d" aria-label="' + T.del + '">✕</button></div></li>';
      }).join("") : '<li class="lf-empty">' + (items.length ? (EN ? "No entries match." : "Eşleşen kayıt yok.") : (L(cfg.empty) || T.empty)) + "</li>";
      if (cfg.dates) {
        var up = upcoming(cfg, items, cfg.horizon || 60);
        $(".lf-uplist").innerHTML = up.length ? up.slice(0, 12).map(function (u) {
          return '<li class="' + (u.n < 0 ? "late" : u.n <= 3 ? "soon" : "") + '"><time datetime="' + u.date + '">' + fmtDate(u.date) + "</time><b>" + esc(u.title) + "</b><span>" + (u.n < 0 ? T.overdue + " · " : "") + rel(u.date) + "</span></li>";
        }).join("") : '<li class="lf-empty">' + T.none + "</li>";
        $(".lf-ics").hidden = !up.length;
      }
      if (cfg.after) cfg.after(root, items, H);
    }
    var H = { esc: esc, money: money, num: num, fmtDate: fmtDate, rel: rel, diffDays: diffDays, nextOcc: nextOcc, L: L, EN: EN, T: T, iso: iso, parse: parse, todayD: todayD, items: function () { return items; }, set: function (it) { var i = items.findIndex(function (x) { return x.id === it.id; }); if (i > -1) items[i] = it; persist(); draw(); }, redraw: function () { draw(); } };
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var o = read(), miss = cfg.fields.filter(function (f) { return f.req && (o[f.k] === "" || o[f.k] == null); }).map(function (f) { return L(f.label); });
      if (miss.length) { msg.textContent = T.req + miss.join(", "); var first = form.elements[cfg.fields.filter(function (f) { return f.req && (o[f.k] === "" || o[f.k] == null); })[0].k]; if (first) first.focus(); return; }
      if (cfg.prepare) o = cfg.prepare(o, editing, H) || o;
      if (editing) { Object.assign(editing, o); editing.updated = new Date().toISOString(); }
      else { o.id = uid(); o.created = new Date().toISOString(); items.unshift(o); }
      editing = null; persist(); drawForm(null); draw(); msg.textContent = T.saved;
      var f0 = form.elements[cfg.fields[0].k]; if (f0) f0.focus();
    });
    $(".lf-cancel").addEventListener("click", function () { editing = null; drawForm(null); msg.textContent = ""; });
    root.addEventListener("click", function (e) {
      var li = e.target.closest(".lf-item"), it = li && items.filter(function (x) { return x.id === li.dataset.id; })[0];
      if (e.target.closest(".lf-e") && it) { editing = it; drawForm(it); form.scrollIntoView({ behavior: "smooth", block: "start" }); var f0 = form.elements[cfg.fields[0].k]; if (f0) f0.focus(); }
      else if (e.target.closest(".lf-d") && it) {
        var ix = items.indexOf(it); lastDel = { it: it, ix: ix }; items.splice(ix, 1); persist(); draw();
        msg.innerHTML = T.deleted + ' <button type="button" class="linkbtn lf-undo">' + T.undo + "</button>";
      } else if (e.target.closest(".lf-undo") && lastDel) { items.splice(lastDel.ix, 0, lastDel.it); lastDel = null; persist(); draw(); msg.textContent = ""; }
      else if (e.target.closest(".lf-chip")) { filter = e.target.closest(".lf-chip").dataset.f; $(".lf-tools").innerHTML = ""; draw(); }
      else if (cfg.onClick) cfg.onClick(e, it, H);
    });
    root.addEventListener("change", function (e) {
      if (e.target.classList.contains("lf-tg")) {
        var li = e.target.closest(".lf-item"), it = items.filter(function (x) { return x.id === li.dataset.id; })[0];
        if (it) { it[cfg.toggle.k] = e.target.checked; if (cfg.toggle.on) cfg.toggle.on(it, e.target.checked, H); persist(); draw(); }
      }
    });
    root.addEventListener("input", function (e) { if (e.target.classList.contains("lf-search")) { q = e.target.value.trim().toLocaleLowerCase(EN ? "en" : "tr"); draw(); } });
    $(".lf-csv").addEventListener("click", function () {
      var cols = cfg.fields.map(function (f) { return f.k; }), head = cfg.fields.map(function (f) { return L(f.label); });
      var q2 = function (v) { v = v == null ? "" : String(v); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
      dl(cfg.id + "-" + iso(new Date()) + ".csv", "\ufeff" + [head.map(q2).join(";")].concat(items.map(function (it) { return cols.map(function (c) { return q2(it[c]); }).join(";"); })).join("\n"), "text/csv;charset=utf-8");
    });
    $(".lf-json").addEventListener("click", function () { dl(cfg.id + "-yedek-" + iso(new Date()) + ".json", JSON.stringify({ kolayivar: "life-" + cfg.id, v: 1, data: items }, null, 2), "application/json"); });
    $(".lf-imp").addEventListener("change", function (e) {
      var f = e.target.files[0]; if (!f) return;
      f.text().then(function (t) { var j = JSON.parse(t); if (!j || j.kolayivar !== "life-" + cfg.id || !Array.isArray(j.data)) throw 0; items = j.data; persist(); draw(); msg.textContent = T.restored; })
        .catch(function () { msg.textContent = T.badFile; });
      e.target.value = "";
    });
    $(".lf-wipe").addEventListener("click", function () { if (confirm(T.wipeQ)) { items = []; persist(); draw(); } });
    if (cfg.dates) $(".lf-ics").addEventListener("click", function () { dl("kolayivar-" + cfg.id + ".ics", ics(upcoming(cfg, items, 400), cfg.id), "text/calendar"); });
    drawForm(null); draw();
    if (cfg.init) cfg.init(root, H);
  }
  window.LIFE = { define: define, REG: REG, upcoming: upcoming, load: load, store: store, nextOcc: nextOcc, diffDays: diffDays, rel: rel, fmtDate: fmtDate, iso: iso, parse: parse, money: money, num: num, esc: esc, L: L, EN: EN, ics: ics, dl: dl, T: T };
})();
