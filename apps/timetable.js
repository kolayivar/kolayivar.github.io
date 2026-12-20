/* Haftalık Ders Programı / Class Timetable */
(function () {
  "use strict";
  var K = window.KV, EN = K.EN, $ = function (q) { return document.querySelector(q); };
  var KEY = "kv_timetable_v1";
  var DAYS = EN ? ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] : ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
  var T = EN ? { p: "Lesson", now: "Now", next: "Next", noLesson: "No lessons today.", done: "Lessons are over for today.", room: "room / teacher",
    course: "Course", free: "Free", today: "Today", rest: "Break", until: "until", confirmClear: "Clear the whole timetable?" }
  : { p: "Ders", now: "Şimdi", next: "Sıradaki", noLesson: "Bugün ders yok.", done: "Bugünkü dersler bitti.", room: "derslik / öğretmen",
    course: "Ders", free: "Boş", today: "Bugün", rest: "Teneffüs", until: "bitiş", confirmClear: "Tüm program silinsin mi?" };
  var PAL = ["#E8F0FB", "#E6F4EE", "#F0EAFB", "#FBF0E3", "#FAE8F2", "#E3F4F6", "#EAECFA", "#FBF6DA", "#EAF4EA", "#F2EDE6"];
  var st = K.load(KEY, null) || { start: "08:30", len: 40, brk: 10, lunchAfter: 4, lunch: 40, count: 7, days: 5, cells: {} };
  function save() { K.save(KEY, st); }
  function mins(t) { var p = t.split(":"); return +p[0] * 60 + +p[1]; }
  function hm(m) { return String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); }
  function slots() {
    var out = [], t = mins(st.start);
    for (var i = 0; i < st.count; i++) {
      out.push([t, t + st.len]); t += st.len + (i + 1 === +st.lunchAfter ? st.lunch : st.brk);
    }
    return out;
  }
  function colorOf(name) {
    var h = 0; for (var i = 0; i < name.length; i++) h = (h * 31 + name.toLocaleLowerCase().charCodeAt(i)) >>> 0;
    return PAL[h % PAL.length];
  }
  function cell(d, i) { return st.cells[d + "-" + i] || { c: "", r: "" }; }
  function renderGrid() {
    var sl = slots(), nd = +st.days;
    var h = '<table class="tt-table"><caption class="sr-only">' + document.title + '</caption><thead><tr><th scope="col">' + T.p + "</th>" +
      DAYS.slice(0, nd).map(function (d, i) { return '<th scope="col"' + (todayIdx() === i ? ' class="is-today"' : "") + ">" + d + "</th>"; }).join("") + "</tr></thead><tbody>";
    sl.forEach(function (s, i) {
      h += '<tr><th scope="row"><b>' + (i + 1) + "</b><small>" + hm(s[0]) + "–" + hm(s[1]) + "</small></th>";
      for (var d = 0; d < nd; d++) {
        var c = cell(d, i), lab = DAYS[d] + " " + (i + 1) + ". " + T.p.toLowerCase();
        h += '<td style="background:' + (c.c ? colorOf(c.c) : "transparent") + '"><input aria-label="' + lab + " — " + T.course + '" data-k="' + d + "-" + i + '" data-f="c" value="' + K.esc(c.c) + '" maxlength="40" list="tt-courses">' +
          '<input class="tt-room" aria-label="' + lab + " — " + T.room + '" data-k="' + d + "-" + i + '" data-f="r" value="' + K.esc(c.r) + '" maxlength="40" placeholder="' + T.room + '"></td>';
      }
      h += "</tr>";
    });
    $("#tt-grid").innerHTML = h + "</tbody></table>";
    renderCourses();
  }
  function renderCourses() {
    var names = {}; Object.keys(st.cells).forEach(function (k) { if (st.cells[k].c) names[st.cells[k].c] = 1; });
    $("#tt-courses").innerHTML = Object.keys(names).map(function (n) { return '<option value="' + K.esc(n) + '">'; }).join("");
  }
  function todayIdx() { return (new Date().getDay() + 6) % 7; }
  function renderToday() {
    var d = todayIdx(), sl = slots(), now = new Date(), m = now.getHours() * 60 + now.getMinutes(), box = $("#tt-today");
    var items = sl.map(function (s, i) { return { s: s, c: cell(d, i), i: i }; }).filter(function (x) { return x.c.c; });
    if (d >= st.days || !items.length) { box.innerHTML = "<p><b>" + T.today + ":</b> " + T.noLesson + "</p>"; return; }
    var cur = items.filter(function (x) { return m >= x.s[0] && m < x.s[1]; })[0], nxt = items.filter(function (x) { return x.s[0] > m; })[0];
    var h = "";
    if (cur) h += '<p class="tt-now"><span>' + T.now + "</span><b>" + K.esc(cur.c.c) + "</b> " + (cur.c.r ? "· " + K.esc(cur.c.r) + " " : "") + "· " + T.until + " " + hm(cur.s[1]) + "</p>";
    if (nxt) h += '<p class="tt-next"><span>' + T.next + "</span><b>" + K.esc(nxt.c.c) + "</b> · " + hm(nxt.s[0]) + (nxt.c.r ? " · " + K.esc(nxt.c.r) : "") + "</p>";
    if (!cur && !nxt) h = "<p>" + T.done + "</p>";
    h += '<ol class="tt-chips">' + items.map(function (x) { return '<li style="background:' + colorOf(x.c.c) + '"><small>' + hm(x.s[0]) + "</small> " + K.esc(x.c.c) + "</li>"; }).join("") + "</ol>";
    box.innerHTML = h;
  }
  function settingsToForm() { ["start", "len", "brk", "lunchAfter", "lunch", "count", "days"].forEach(function (k) { $("#tt-" + k).value = st[k]; }); }
  $("#tt-settings").addEventListener("change", function () {
    st.start = $("#tt-start").value || "08:30";
    [["len", 10, 120], ["brk", 0, 60], ["lunchAfter", 0, 12], ["lunch", 0, 120], ["count", 1, 12], ["days", 5, 7]].forEach(function (k) {
      var v = Math.round(+$("#tt-" + k[0]).value); st[k[0]] = isNaN(v) ? st[k[0]] : Math.min(k[2], Math.max(k[1], v));
    });
    settingsToForm(); save(); renderGrid(); renderToday();
  });
  $("#tt-grid").addEventListener("input", function (e) {
    var k = e.target.dataset.k; if (!k) return;
    var c = st.cells[k] || { c: "", r: "" }; c[e.target.dataset.f] = e.target.value.trim();
    if (!c.c && !c.r) delete st.cells[k]; else st.cells[k] = c;
    if (e.target.dataset.f === "c") e.target.parentNode.style.background = c.c ? colorOf(c.c) : "transparent";
    save(); renderToday();
  });
  $("#tt-grid").addEventListener("change", renderCourses);
  $("#tt-print").addEventListener("click", function () { document.body.classList.add("kv-print-tt"); window.print(); });
  window.addEventListener("afterprint", function () { document.body.classList.remove("kv-print-tt"); });
  $("#tt-clear").addEventListener("click", function () { if (confirm(T.confirmClear)) { st.cells = {}; save(); renderGrid(); renderToday(); } });
  $("#tt-export").addEventListener("click", function () { K.backup("timetable", st, EN ? "timetable" : "ders-programi"); });
  $("#tt-import").addEventListener("change", function (e) { var f = e.target.files[0]; if (f) K.restore("timetable", f, function (d) { if (d.cells) { st = d; settingsToForm(); save(); renderGrid(); renderToday(); } }); e.target.value = ""; });
  settingsToForm(); renderGrid(); renderToday(); setInterval(function () { if (!document.hidden) renderToday(); }, 30000);
})();
