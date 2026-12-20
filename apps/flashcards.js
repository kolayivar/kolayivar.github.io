/* Kelime Kartları / Flashcards — Leitner kutu sistemiyle aralıklı tekrar. */
(function () {
  "use strict";
  var K = window.KV, EN = K.EN, $ = function (q) { return document.querySelector(q); };
  var KEY = "kv_flashcards_v1", INT = [0, 1, 2, 4, 8, 16]; // kutu -> gün
  var T = EN ? {
    deckN: "New deck", due: "due today", total: "cards", box: "Box", empty: "No cards are due. Add cards or come back tomorrow.",
    noCards: "This deck has no cards yet. Add your first card below.", show: "Show answer", knew: "I knew it", forgot: "I didn't know",
    done: "Session finished", right: "correct", again: "to repeat", streak: "day streak", del: "Delete", confirmDel: "Delete this deck and all its cards?",
    added: "added", bulkHelp: "Each line: front ; back", sample: "Sample deck: everyday Turkish", startN: "Start review", left: "left",
    sampleCards: [["Merhaba", "Hello"], ["Teşekkür ederim", "Thank you"], ["Lütfen", "Please"], ["Evet / Hayır", "Yes / No"], ["Ne kadar?", "How much?"], ["Nerede?", "Where?"], ["Su", "Water"], ["Ekmek", "Bread"], ["Bugün", "Today"], ["Yarın", "Tomorrow"]]
  } : {
    deckN: "Yeni deste", due: "bugün tekrar", total: "kart", box: "Kutu", empty: "Bugün tekrar edilecek kart yok. Kart ekle ya da yarın tekrar gel.",
    noCards: "Bu destede henüz kart yok. İlk kartını aşağıdan ekle.", show: "Cevabı göster", knew: "Bildim", forgot: "Bilemedim",
    done: "Tekrar bitti", right: "doğru", again: "yeniden sorulacak", streak: "günlük seri", del: "Sil", confirmDel: "Bu deste ve tüm kartları silinsin mi?",
    added: "kart eklendi", bulkHelp: "Her satıra: ön yüz ; arka yüz", sample: "Örnek deste: Günlük İngilizce", startN: "Tekrara başla", left: "kaldı",
    sampleCards: [["Hello", "Merhaba"], ["Thank you", "Teşekkür ederim"], ["Please", "Lütfen"], ["Appointment", "Randevu"], ["Receipt", "Fiş, makbuz"], ["Available", "Uygun, müsait"], ["Delay", "Gecikme"], ["Improve", "Geliştirmek"], ["Although", "-e rağmen"], ["Borrow", "Ödünç almak"]]
  };
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  var st = K.load(KEY, null);
  if (!st || !st.decks || !st.decks.length) {
    var today0 = K.today();
    st = { cur: 0, streak: { last: "", n: 0 }, decks: [{ id: uid(), name: T.sample, cards: T.sampleCards.map(function (c) { return { id: uid(), f: c[0], b: c[1], box: 1, due: today0 }; }) }] };
  }
  function save() { K.save(KEY, st); }
  function deck() { return st.decks[st.cur] || st.decks[0]; }
  function dueCards(d) { var t = K.today(); return d.cards.filter(function (c) { return c.due <= t; }); }

  function renderDecks() {
    $("#fc-deck").innerHTML = st.decks.map(function (d, i) {
      return '<option value="' + i + '"' + (i === st.cur ? " selected" : "") + ">" + K.esc(d.name) + " (" + dueCards(d).length + "/" + d.cards.length + ")</option>";
    }).join("");
  }
  function renderStats() {
    var d = deck(), boxes = [0, 0, 0, 0, 0, 0];
    d.cards.forEach(function (c) { boxes[c.box]++; });
    var max = Math.max(1, Math.max.apply(null, boxes));
    $("#fc-stats").innerHTML =
      '<p class="kv-kpis"><span><b>' + dueCards(d).length + "</b> " + T.due + "</span><span><b>" + d.cards.length + "</b> " + T.total + "</span><span><b>" + (st.streak.n || 0) + "</b> " + T.streak + "</span></p>" +
      '<div class="kv-bars" aria-hidden="true">' + [1, 2, 3, 4, 5].map(function (b) {
        return '<div class="kv-bar"><span>' + T.box + " " + b + '</span><i style="width:' + Math.round(boxes[b] / max * 100) + '%"></i><b>' + boxes[b] + "</b></div>";
      }).join("") + "</div>";
    $("#fc-start").disabled = !dueCards(d).length;
  }
  function renderList() {
    var d = deck();
    $("#fc-list").innerHTML = d.cards.length ? d.cards.map(function (c) {
      return '<li><span><b>' + K.esc(c.f) + "</b> — " + K.esc(c.b) + '</span><small>' + T.box + " " + c.box + '</small><button type="button" class="btn ghost sm" data-del="' + c.id + '" aria-label="' + T.del + ": " + K.esc(c.f) + '">' + T.del + "</button></li>";
    }).join("") : "<li>" + T.noCards + "</li>";
  }
  function all() { renderDecks(); renderStats(); renderList(); save(); }

  /* Tekrar oturumu */
  var queue = [], right = 0, wrongs = 0;
  function startSession() {
    queue = dueCards(deck()).slice().sort(function () { return Math.random() - .5; });
    right = 0; wrongs = 0; $("#fc-study").hidden = false; next();
    $("#fc-study").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }
  function next() {
    var box = $("#fc-card");
    if (!queue.length) {
      box.innerHTML = '<p class="fc-done"><b>' + T.done + "</b><br>" + right + " " + T.right + (wrongs ? " · " + wrongs + " " + T.again : "") + "</p>";
      $("#fc-actions").hidden = true; markStreak(); all(); return;
    }
    var c = queue[0];
    box.innerHTML = '<p class="fc-left">' + queue.length + " " + T.left + '</p><p class="fc-front">' + K.esc(c.f) + '</p><p class="fc-back" hidden>' + K.esc(c.b) + "</p>";
    $("#fc-actions").hidden = false; $("#fc-show").hidden = false; $("#fc-knew").hidden = true; $("#fc-forgot").hidden = true; $("#fc-show").focus();
  }
  function reveal() { $(".fc-back").hidden = false; $("#fc-show").hidden = true; $("#fc-knew").hidden = false; $("#fc-forgot").hidden = false; $("#fc-knew").focus(); }
  function answer(ok) {
    var c = queue.shift(), t = K.today();
    if (ok) { c.box = Math.min(5, c.box + 1); c.due = K.addDays(t, INT[c.box]); right++; }
    else { c.box = 1; c.due = t; wrongs++; queue.push(c); if (queue.filter(function (x) { return x.id === c.id; }).length > 1) queue.pop(); }
    save(); renderStats(); renderDecks(); next();
  }
  function markStreak() {
    var t = K.today();
    if (st.streak.last === t) return;
    st.streak.n = st.streak.last === K.addDays(t, -1) ? (st.streak.n || 0) + 1 : 1; st.streak.last = t;
  }

  $("#fc-deck").addEventListener("change", function () { st.cur = +this.value; $("#fc-study").hidden = true; all(); });
  $("#fc-newdeck").addEventListener("click", function () {
    var n = ($("#fc-deckname").value || "").trim() || T.deckN + " " + (st.decks.length + 1);
    st.decks.push({ id: uid(), name: n.slice(0, 60), cards: [] }); st.cur = st.decks.length - 1; $("#fc-deckname").value = ""; all();
  });
  $("#fc-deldeck").addEventListener("click", function () {
    if (!confirm(T.confirmDel)) return;
    st.decks.splice(st.cur, 1);
    if (!st.decks.length) st.decks.push({ id: uid(), name: T.deckN, cards: [] });
    st.cur = 0; all();
  });
  $("#fc-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = $("#fc-front").value.trim(), b = $("#fc-back").value.trim();
    if (!f || !b) return;
    deck().cards.push({ id: uid(), f: f.slice(0, 200), b: b.slice(0, 400), box: 1, due: K.today() });
    $("#fc-front").value = ""; $("#fc-back").value = ""; $("#fc-front").focus(); K.toast($("#fc-msg"), "1 " + T.added); all();
  });
  $("#fc-bulkadd").addEventListener("click", function () {
    var n = 0;
    $("#fc-bulk").value.split("\n").forEach(function (l) {
      var p = l.split(/\s*[;\t]\s*/); if (p.length < 2 || !p[0].trim() || !p[1].trim()) return;
      deck().cards.push({ id: uid(), f: p[0].trim().slice(0, 200), b: p.slice(1).join("; ").trim().slice(0, 400), box: 1, due: K.today() }); n++;
    });
    $("#fc-bulk").value = ""; K.toast($("#fc-msg"), n + " " + T.added); all();
  });
  $("#fc-list").addEventListener("click", function (e) {
    var id = e.target.getAttribute("data-del"); if (!id) return;
    deck().cards = deck().cards.filter(function (c) { return c.id !== id; }); all();
  });
  $("#fc-start").addEventListener("click", startSession);
  $("#fc-show").addEventListener("click", reveal);
  $("#fc-knew").addEventListener("click", function () { answer(true); });
  $("#fc-forgot").addEventListener("click", function () { answer(false); });
  document.addEventListener("keydown", function (e) {
    if ($("#fc-study").hidden || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === " " && !$("#fc-show").hidden) { e.preventDefault(); reveal(); }
    else if ($("#fc-show").hidden && !$("#fc-actions").hidden) { if (e.key === "1") answer(false); if (e.key === "2") answer(true); }
  });
  $("#fc-export").addEventListener("click", function () { K.backup("flashcards", st, EN ? "flashcards" : "kelime-kartlari"); });
  $("#fc-import").addEventListener("change", function (e) {
    var f = e.target.files[0]; if (!f) return;
    K.restore("flashcards", f, function (d) { if (d.decks && d.decks.length) { st = d; st.cur = 0; all(); } });
    e.target.value = "";
  });
  all();
})();
