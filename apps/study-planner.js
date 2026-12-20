/* Sınav Çalışma Planlayıcısı / Study Planner — Kolayı Var
   Tamamen tarayıcıda çalışır; plan yalnızca bu cihazın localStorage'ında tutulur. */
(function () {
  "use strict";
  var EN = document.documentElement.lang === "en";
  var T = EN ? {
    subject: "Subject", topics: "Topics", names: "Topic names (optional, comma-separated)", diff: "Difficulty",
    easy: "Easy", mid: "Medium", hard: "Hard", remove: "Remove", topic: "Topic", review: "Review", final: "General revision",
    eve: "Light review and rest", rest: "Rest day", noSubjects: "Add at least one subject with one or more topics.",
    badDate: "The exam date must be at least 2 days after the start date.", noDays: "No study days left after rest days. Change the rest day or the dates.",
    tight: function (m) { return "Tight schedule: about " + m + " minutes per topic. Consider more daily study time or fewer topics."; },
    summary: function (d, t, r, m) { return d + " study days, " + t + " topics, " + r + " revision days, about " + m + " min per topic."; },
    done: function (a, b) { return a + " of " + b + " tasks done"; },
    min: "min", saved: "Plan saved on this device.", confirmReset: "Delete this plan from this device?", today: "Today",
    weekdays: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], locale: "en-GB",
    exampleName: "Final exams", example: [["Mathematics", 8, 3, ""], ["Physics", 6, 2, ""], ["History", 5, 1, ""]]
  } : {
    subject: "Ders", topics: "Konu sayısı", names: "Konu adları (isteğe bağlı, virgülle)", diff: "Zorluk",
    easy: "Kolay", mid: "Orta", hard: "Zor", remove: "Sil", topic: "Konu", review: "Tekrar", final: "Genel tekrar",
    eve: "Hafif tekrar ve dinlenme", rest: "Dinlenme günü", noSubjects: "En az bir konusu olan bir ders ekle.",
    badDate: "Sınav tarihi, başlangıç tarihinden en az 2 gün sonra olmalı.", noDays: "Dinlenme günleri çıkınca çalışma günü kalmıyor. Dinlenme gününü veya tarihleri değiştir.",
    tight: function (m) { return "Program sıkışık: konu başına yaklaşık " + m + " dakika düşüyor. Günlük süreyi artırmayı ya da konu sayısını azaltmayı düşün."; },
    summary: function (d, t, r, m) { return d + " çalışma günü, " + t + " konu, " + r + " genel tekrar günü; konu başına yaklaşık " + m + " dk."; },
    done: function (a, b) { return b + " görevden " + a + " tamamlandı"; },
    min: "dk", saved: "Plan bu cihaza kaydedildi.", confirmReset: "Bu plan cihazdan silinsin mi?", today: "Bugün",
    weekdays: ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"], locale: "tr-TR",
    exampleName: "YKS", example: [["Matematik", 10, 3, ""], ["Türkçe", 6, 1, ""], ["Fizik", 6, 2, ""], ["Tarih", 5, 1, ""]]
  };
  var KEY = "kv_study_plan_v1";
  var $ = function (s) { return document.querySelector(s); };
  var form = $("#sp-form"), rows = $("#sp-subjects"), out = $("#sp-result"), msg = $("#sp-msg");
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function parse(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }

  var uid = 0;
  function addRow(v) {
    v = v || ["", 5, 2, ""];
    var i = rows.children.length + 1;
    var div = document.createElement("div");
    div.className = "sp-row";
    var u = "sp" + (++uid);
    div.innerHTML =
      '<div class="field"><label for="' + u + 's">' + T.subject + ' ' + i + '</label><input id="' + u + 's" name="s" maxlength="60" required value="' + esc(v[0]) + '"></div>' +
      '<div class="field sp-n"><label for="' + u + 'n">' + T.topics + '</label><input id="' + u + 'n" name="n" type="number" min="1" max="80" inputmode="numeric" value="' + v[1] + '"></div>' +
      '<div class="field sp-d"><label for="' + u + 'd">' + T.diff + '</label><select id="' + u + 'd" name="d"><option value="1">' + T.easy + '</option><option value="2">' + T.mid + '</option><option value="3">' + T.hard + '</option></select></div>' +
      '<div class="field sp-names"><label for="' + u + 't">' + T.names + '</label><input id="' + u + 't" name="t" maxlength="600" value="' + esc(v[3] || "") + '"></div>' +
      '<button type="button" class="btn ghost sp-del" aria-label="' + T.remove + ' ' + i + '">' + T.remove + '</button>';
    div.querySelector("select").value = String(v[2]);
    div.querySelector(".sp-del").onclick = function () { div.remove(); renumber(); };
    rows.appendChild(div);
  }
  function renumber() {
    [].forEach.call(rows.children, function (r, i) {
      r.querySelector("label").textContent = T.subject + " " + (i + 1);
      r.querySelector(".sp-del").setAttribute("aria-label", T.remove + " " + (i + 1));
    });
  }
  function readForm() {
    var subjects = [].map.call(rows.children, function (r) {
      var names = r.querySelector('[name="t"]').value.split(",").map(function (x) { return x.trim(); }).filter(Boolean);
      var n = names.length || Math.max(0, Math.min(80, parseInt(r.querySelector('[name="n"]').value, 10) || 0));
      return { name: r.querySelector('[name="s"]').value.trim(), n: n, d: +r.querySelector('[name="d"]').value, names: names };
    }).filter(function (s) { return s.name && s.n > 0; });
    return {
      exam: $("#sp-exam").value.trim(), start: $("#sp-start").value, date: $("#sp-date").value,
      minutes: Math.max(15, Math.min(720, parseInt($("#sp-min").value, 10) || 120)), rest: $("#sp-rest").value, subjects: subjects
    };
  }

  function build(cfg) {
    if (!cfg.subjects.length) throw new Error(T.noSubjects);
    var start = parse(cfg.start), exam = parse(cfg.date);
    var span = Math.round((exam - start) / 864e5);
    if (!(span >= 2)) throw new Error(T.badDate);
    var days = [];
    for (var i = 0; i < span; i++) {
      var d = addDays(start, i);
      days.push({ date: iso(d), rest: cfg.rest !== "" && d.getDay() === +cfg.rest, items: [] });
    }
    var work = days.filter(function (d) { return !d.rest; });
    if (!work.length) throw new Error(T.noDays);
    var last = work[work.length - 1];
    var revN = work.length >= 10 ? Math.max(2, Math.round(work.length * 0.15)) : (work.length >= 4 ? 1 : 0);
    var learn = work.slice(0, work.length - revN - (work.length >= 3 ? 1 : 0));
    if (!learn.length) learn = work.slice(0, Math.max(1, work.length - 1));
    var revDays = work.slice(learn.length, work.length - (work.length >= 3 ? 1 : 0));
    // konuları ağırlıklı, dersler arasında dönüşümlü sırala (aynı dersi art arda yığmamak için)
    var queues = cfg.subjects.map(function (s) {
      var list = [];
      for (var k = 0; k < s.n; k++) list.push({ subject: s.name, title: s.names[k] || (T.topic + " " + (k + 1)), w: s.d === 3 ? 2 : s.d === 2 ? 1.5 : 1 });
      return list;
    });
    var order = [];
    while (queues.some(function (q) { return q.length; })) queues.forEach(function (q) { if (q.length) order.push(q.shift()); });
    var totalW = order.reduce(function (a, t) { return a + t.w; }, 0);
    var reviewShare = 0.2;
    var perUnit = (learn.length * cfg.minutes * (1 - reviewShare)) / totalW;
    var idx = 0, carry = 0;
    var learnedOn = {};
    learn.forEach(function (day, di) {
      var cap = cfg.minutes * (1 - reviewShare) + carry;
      var target = Math.round(((di + 1) / learn.length) * order.length);
      while (idx < order.length && (idx < target || cap >= order[idx].w * perUnit * 0.6)) {
        var t = order[idx], m = Math.max(10, Math.round(t.w * perUnit));
        day.items.push({ kind: "topic", subject: t.subject, title: t.title, min: m });
        learnedOn[idx] = di;
        cap -= m; idx++;
        if (idx >= target && cap < 10) break;
      }
      carry = Math.max(0, Math.min(cap, cfg.minutes * 0.3));
    });
    while (idx < order.length) { var tt = order[idx]; learn[learn.length - 1].items.push({ kind: "topic", subject: tt.subject, title: tt.title, min: Math.max(10, Math.round(tt.w * perUnit)) }); learnedOn[idx] = learn.length - 1; idx++; }
    // aralıklı tekrar: ertesi gün ve bir hafta sonra kısa tekrar
    Object.keys(learnedOn).forEach(function (k) {
      var t = order[k], di = learnedOn[k];
      [1, 7].forEach(function (gap) {
        var tgt = learn[di + gap];
        if (tgt) tgt.items.push({ kind: "review", subject: t.subject, title: t.title, min: 10 });
      });
    });
    revDays.forEach(function (day, i) {
      var subs = cfg.subjects.filter(function (_, j) { return j % revDays.length === i % revDays.length || revDays.length === 1; });
      if (!subs.length) subs = cfg.subjects;
      subs.forEach(function (s) { day.items.push({ kind: "final", subject: s.name, title: T.final, min: Math.round(cfg.minutes / subs.length) }); });
    });
    if (work.length >= 3) last.items.push({ kind: "eve", subject: "", title: T.eve, min: Math.round(cfg.minutes / 2) });
    var avg = Math.round(perUnit * 1.5);
    return { cfg: cfg, days: days, stats: { learn: learn.length + revDays.length, topics: order.length, rev: revDays.length, avg: avg, tight: perUnit < 20 }, done: {} };
  }

  function render(plan) {
    var total = 0, done = 0, todayIso = iso(new Date());
    var html = '<div class="sp-head"><h2>' + esc(plan.cfg.exam || (EN ? "Your plan" : "Çalışma planın")) + '</h2>' +
      '<p class="note">' + T.summary(plan.stats.learn, plan.stats.topics, plan.stats.rev, plan.stats.avg) + '</p>' +
      (plan.stats.tight ? '<p class="note kiv-stale-warn">⚠️ ' + T.tight(Math.round(plan.stats.avg / 1.5)) + '</p>' : "") +
      '<p class="sp-progress" id="sp-progress"></p></div><ol class="sp-days">';
    plan.days.forEach(function (day, di) {
      var d = parse(day.date);
      var label = d.toLocaleDateString(T.locale, { day: "numeric", month: "long" }) + " · " + T.weekdays[d.getDay()];
      html += '<li class="sp-day' + (day.rest ? " is-rest" : "") + (day.date === todayIso ? " is-today" : "") + '"><div class="sp-date"><b>' + esc(label) + '</b>' + (day.date === todayIso ? ' <span class="sp-today">' + T.today + '</span>' : "") + '</div>';
      if (day.rest) { html += '<p class="note">' + T.rest + '</p></li>'; return; }
      html += '<ul class="sp-items">';
      day.items.forEach(function (it, ii) {
        var id = di + "-" + ii; total++; if (plan.done[id]) done++;
        var tag = it.kind === "review" ? T.review : it.kind === "final" ? T.final : it.kind === "eve" ? "" : "";
        html += '<li class="sp-item k-' + it.kind + '"><label><input type="checkbox" data-id="' + id + '"' + (plan.done[id] ? " checked" : "") + '> <span>' +
          (it.subject ? '<b>' + esc(it.subject) + '</b> · ' : "") + (tag && it.kind === "review" ? tag + ": " : "") + esc(it.title) + '</span> <small>' + it.min + " " + T.min + '</small></label></li>';
      });
      html += "</ul></li>";
    });
    html += "</ol>";
    out.innerHTML = html;
    out.hidden = false;
    current = plan; currentTotal = total; updProgress();
    $("#sp-tools").hidden = false;
  }
  var current = null, currentTotal = 0;
  function updProgress() { var c = out.querySelectorAll("input[type=checkbox]:checked").length; var p = $("#sp-progress"); if (p) p.textContent = T.done(c, currentTotal); }
  out.addEventListener("change", function (e) {
    if (!current || !e.target.matches("input[type=checkbox]")) return;
    current.done[e.target.dataset.id] = e.target.checked; save(current); updProgress();
  });
  function save(plan) { try { localStorage.setItem(KEY, JSON.stringify(plan)); } catch (e) {} }

  // başlangıç
  var today = new Date();
  $("#sp-start").value = iso(today);
  $("#sp-date").value = iso(addDays(today, 30));
  $("#sp-add").onclick = function () { addRow(); rows.lastElementChild.querySelector("input").focus(); };
  $("#sp-example").onclick = function () {
    rows.innerHTML = ""; T.example.forEach(addRow); $("#sp-exam").value = T.exampleName;
  };
  $("#sp-print").onclick = function () { document.body.classList.add("kv-print-sp"); window.print(); };
  $("#sp-reset").onclick = function () {
    if (!confirm(T.confirmReset)) return;
    try { localStorage.removeItem(KEY); } catch (e) {}
    out.hidden = true; out.innerHTML = ""; $("#sp-tools").hidden = true;
  };
  form.addEventListener("submit", function (e) {
    e.preventDefault(); msg.textContent = "";
    try {
      var plan = build(readForm()); save(plan); render(plan); msg.textContent = T.saved;
      out.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    } catch (err) { msg.innerHTML = '<span class="kiv-stale-warn" role="alert">⚠️ ' + esc(err.message) + "</span>"; }
  });
  var saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {}
  if (saved && saved.cfg) {
    $("#sp-exam").value = saved.cfg.exam || ""; $("#sp-start").value = saved.cfg.start; $("#sp-date").value = saved.cfg.date;
    $("#sp-min").value = saved.cfg.minutes; $("#sp-rest").value = saved.cfg.rest;
    saved.cfg.subjects.forEach(function (s) { addRow([s.name, s.n, s.d, s.names.join(", ")]); });
    render(saved);
  } else { addRow(); addRow(); }
  window.addEventListener("afterprint", function () { document.body.classList.remove("kv-print-sp"); });
})();
