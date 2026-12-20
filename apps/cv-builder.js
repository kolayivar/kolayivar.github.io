/* CV Hazırlayıcı / Resume Builder — Kolayı Var
   Bilgiler yalnızca bu cihazda (localStorage) tutulur; hiçbir sunucuya gönderilmez.
   PDF, tarayıcının "PDF olarak kaydet" yazdırma özelliğiyle oluşturulur. */
(function () {
  "use strict";
  var EN = document.documentElement.lang === "en";
  var T = EN ? {
    exp: "Experience", edu: "Education", skills: "Skills", langs: "Languages", certs: "Certificates", summary: "Profile",
    role: "Position", org: "Company", dates: "Dates", desc: "What you did and achieved (one point per line)",
    school: "School", field: "Field of study", year: "Years", add: "Add", remove: "Remove",
    confirmClear: "Clear all fields on this device?", badFile: "This file is not a Kolayı Var CV backup.", saved: "Saved on this device",
    sample: { name: "Elif Yılmaz", title: "Junior Data Analyst", email: "elif@example.com", phone: "+90 5xx xxx xx xx", city: "İzmir", link: "linkedin.com/in/elifyilmaz",
      summary: "Statistics graduate who turns messy data into clear weekly reports. Comfortable with SQL, spreadsheets and Python; looking for an analyst role in a product team.",
      exp: [{ role: "Data Analysis Intern", org: "Example Logistics", dates: "Jun 2025 – Sep 2025", desc: "Built a weekly delivery report used by 3 regional managers\nCleaned 40,000 order records and documented the steps" }],
      edu: [{ school: "Example University", field: "B.Sc. Statistics", year: "2021 – 2025" }],
      skills: "SQL, Excel, Python (pandas), Data visualisation, Report writing", langs: "Turkish (native), English (B2)", certs: "" }
  } : {
    exp: "Deneyim", edu: "Eğitim", skills: "Beceriler", langs: "Diller", certs: "Sertifikalar", summary: "Profil",
    role: "Pozisyon", org: "Kurum / şirket", dates: "Tarih aralığı", desc: "Yaptıkların ve sonuçların (her satıra bir madde)",
    school: "Okul", field: "Bölüm", year: "Yıllar", add: "Ekle", remove: "Sil",
    confirmClear: "Bu cihazdaki tüm alanlar temizlensin mi?", badFile: "Bu dosya bir Kolayı Var CV yedeği değil.", saved: "Bu cihaza kaydedildi",
    sample: { name: "Elif Yılmaz", title: "Yeni Mezun Veri Analisti", email: "elif@ornek.com", phone: "0 5xx xxx xx xx", city: "İzmir", link: "linkedin.com/in/elifyilmaz",
      summary: "Dağınık veriyi anlaşılır haftalık raporlara dönüştüren istatistik mezunuyum. SQL, Excel ve Python ile rahat çalışıyorum; ürün ekibinde analist rolü arıyorum.",
      exp: [{ role: "Veri Analizi Stajyeri", org: "Örnek Lojistik A.Ş.", dates: "Haz 2025 – Eyl 2025", desc: "3 bölge müdürünün kullandığı haftalık teslimat raporunu hazırladım\n40.000 sipariş kaydını temizleyip adımları belgeledim" }],
      edu: [{ school: "Örnek Üniversitesi", field: "İstatistik (Lisans)", year: "2021 – 2025" }],
      skills: "SQL, Excel, Python (pandas), Veri görselleştirme, Rapor yazımı", langs: "Türkçe (ana dil), İngilizce (B2)", certs: "" }
  };
  var KEY = "kv_cv_v1";
  var $ = function (s) { return document.querySelector(s); };
  var form = $("#cv-form"), prev = $("#cv-preview"), status = $("#cv-status");
  var SIMPLE = ["name", "title", "email", "phone", "city", "link", "summary", "skills", "langs", "certs"];
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  function group(kind, data) {
    var box = document.getElementById("cv-" + kind);
    var div = document.createElement("fieldset");
    div.className = "cv-entry";
    var f = kind === "exp"
      ? [["role", T.role], ["org", T.org], ["dates", T.dates], ["desc", T.desc, 1]]
      : [["school", T.school], ["field", T.field], ["year", T.year]];
    div.innerHTML = '<legend class="sr-only">' + (kind === "exp" ? T.exp : T.edu) + "</legend>" + f.map(function (x) {
      var id = "cv-" + kind + "-" + Math.random().toString(36).slice(2, 8) + "-" + x[0];
      return '<div class="field' + (x[2] ? " wide" : "") + '"><label for="' + id + '">' + x[1] + "</label>" +
        (x[2] ? '<textarea id="' + id + '" data-k="' + x[0] + '" rows="3" maxlength="800"></textarea>' : '<input id="' + id + '" data-k="' + x[0] + '" maxlength="120">') + "</div>";
    }).join("") + '<button type="button" class="btn ghost cv-del">' + T.remove + "</button>";
    f.forEach(function (x) { div.querySelector('[data-k="' + x[0] + '"]').value = (data && data[x[0]]) || ""; });
    div.querySelector(".cv-del").onclick = function () { div.remove(); update(); };
    box.appendChild(div);
  }
  function read() {
    var d = {};
    SIMPLE.forEach(function (k) { d[k] = (form.elements[k].value || "").trim(); });
    ["exp", "edu"].forEach(function (kind) {
      d[kind] = [].map.call(document.querySelectorAll("#cv-" + kind + " .cv-entry"), function (e) {
        var o = {}; [].forEach.call(e.querySelectorAll("[data-k]"), function (i) { o[i.dataset.k] = i.value.trim(); }); return o;
      }).filter(function (o) { return Object.keys(o).some(function (k) { return o[k]; }); });
    });
    d.accent = form.elements.accent.value;
    return d;
  }
  function fill(d) {
    SIMPLE.forEach(function (k) { form.elements[k].value = d[k] || ""; });
    form.elements.accent.value = d.accent || "ink";
    ["exp", "edu"].forEach(function (kind) {
      document.getElementById("cv-" + kind).innerHTML = "";
      (d[kind] && d[kind].length ? d[kind] : [{}]).forEach(function (x) { group(kind, x); });
    });
  }
  function list(s) { return s.split(",").map(function (x) { return x.trim(); }).filter(Boolean); }
  function render(d) {
    var contact = [d.email && '<a href="mailto:' + esc(d.email) + '">' + esc(d.email) + "</a>", d.phone && esc(d.phone), d.city && esc(d.city), d.link && esc(d.link)].filter(Boolean).join(" · ");
    var h = '<header><h2 class="cv-name">' + (esc(d.name) || (EN ? "Your name" : "Adın Soyadın")) + "</h2>" +
      (d.title ? '<p class="cv-title">' + esc(d.title) + "</p>" : "") + (contact ? '<p class="cv-contact">' + contact + "</p>" : "") + "</header>";
    if (d.summary) h += "<section><h3>" + T.summary + "</h3><p>" + esc(d.summary) + "</p></section>";
    if (d.exp.length) h += "<section><h3>" + T.exp + "</h3>" + d.exp.map(function (x) {
      var pts = (x.desc || "").split("\n").map(function (l) { return l.replace(/^[-•*]\s*/, "").trim(); }).filter(Boolean);
      return '<div class="cv-item"><div class="cv-row"><b>' + esc(x.role) + "</b>" + (x.org ? " — " + esc(x.org) : "") + '<span class="cv-when">' + esc(x.dates) + "</span></div>" +
        (pts.length ? "<ul>" + pts.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul>" : "") + "</div>";
    }).join("") + "</section>";
    if (d.edu.length) h += "<section><h3>" + T.edu + "</h3>" + d.edu.map(function (x) {
      return '<div class="cv-item"><div class="cv-row"><b>' + esc(x.school) + "</b>" + (x.field ? " — " + esc(x.field) : "") + '<span class="cv-when">' + esc(x.year) + "</span></div></div>";
    }).join("") + "</section>";
    [["skills", T.skills], ["langs", T.langs], ["certs", T.certs]].forEach(function (p) {
      var l = list(d[p[0]]); if (l.length) h += "<section><h3>" + p[1] + "</h3><p>" + l.map(esc).join(" · ") + "</p></section>";
    });
    prev.innerHTML = h;
    prev.dataset.accent = d.accent;
  }
  var t = null;
  function update() {
    var d = read(); render(d);
    clearTimeout(t);
    t = setTimeout(function () { try { localStorage.setItem(KEY, JSON.stringify(d)); status.textContent = T.saved; } catch (e) {} }, 400);
  }
  form.addEventListener("input", update);
  form.addEventListener("change", update);
  form.addEventListener("submit", function (e) { e.preventDefault(); });
  $("#cv-add-exp").onclick = function () { group("exp"); update(); };
  $("#cv-add-edu").onclick = function () { group("edu"); update(); };
  $("#cv-print").onclick = function () { update(); document.body.classList.add("kv-print-cv"); window.print(); };
  $("#cv-sample").onclick = function () { fill(T.sample); update(); };
  $("#cv-clear").onclick = function () {
    if (!confirm(T.confirmClear)) return;
    try { localStorage.removeItem(KEY); } catch (e) {}
    fill({}); update(); status.textContent = "";
  };
  $("#cv-export").onclick = function () {
    var blob = new Blob([JSON.stringify({ kolayivar_cv: 1, data: read() }, null, 2)], { type: "application/json" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = EN ? "resume-backup.json" : "cv-yedek.json"; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  };
  $("#cv-import").onchange = function (e) {
    var f = e.target.files[0]; if (!f) return;
    f.text().then(function (txt) {
      var j = JSON.parse(txt); if (!j || j.kolayivar_cv !== 1 || !j.data) throw new Error();
      fill(j.data); update();
    }).catch(function () { alert(T.badFile); });
    e.target.value = "";
  };
  var saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {}
  fill(saved || {});
  render(read());
  window.addEventListener("afterprint", function () { document.body.classList.remove("kv-print-cv"); });
})();
