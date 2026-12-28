// Kolayı Var — Aşama 1 nav prototipi (mega menü, mobil panel, arama overlay)
document.addEventListener('DOMContentLoaded', function () {
  // Masaüstü menü: tek "Kategoriler" düğmesi; solda kategoriler, sağda seçili kategorinin araçları
  var all = document.querySelector('.nav-all'), nav = document.getElementById('kvNav');
  if (all && nav) {
    var items = [].slice.call(nav.querySelectorAll('.nav-item')), timer;
    var pick = function (it) { items.forEach(function (x) { var on = x === it; x.classList.toggle('on', on); x.querySelector('.nav-btn').setAttribute('aria-expanded', on); }); };
    var open = function (on) { nav.classList.toggle('show', on); all.setAttribute('aria-expanded', on); };
    items.forEach(function (it) {
      var b = it.querySelector('.nav-btn'); b.type = 'button';
      b.addEventListener('click', function () { pick(it); });
      b.addEventListener('focus', function () { pick(it); });
      b.addEventListener('mouseenter', function () { clearTimeout(timer); timer = setTimeout(function () { pick(it); }, 90); });
    });
    if (items[0]) pick(items[0]);
    all.addEventListener('click', function () { open(!nav.classList.contains('show')); });
    document.addEventListener('click', function (e) { if (!nav.contains(e.target) && !all.contains(e.target)) open(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('show')) { open(false); all.focus(); } });
    nav.addEventListener('focusout', function (e) { if (e.relatedTarget && !nav.contains(e.relatedTarget) && e.relatedTarget !== all) open(false); });
  }

  // Search overlay
  var searchBtns = document.querySelectorAll('[data-open-search]');
  var searchOverlay = document.getElementById('searchOverlay');
  searchBtns.forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      searchOverlay.classList.add('show');
      var input = searchOverlay.querySelector('input');
      if (input) setTimeout(function () { input.focus(); }, 50);
    });
  });
  if (searchOverlay) {
    searchOverlay.addEventListener('click', function (e) {
      if (e.target === searchOverlay) searchOverlay.classList.remove('show');
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && searchOverlay) searchOverlay.classList.remove('show');
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
    var h = document.getElementById('home-q'); e.preventDefault();
    if (h && scrollY < 600) h.focus(); else if (searchBtns[0]) searchBtns[0].click();
  });

  // Mobile panel
  var mobileBtn = document.querySelector('[data-open-mobile]');
  var mobilePanel = document.getElementById('mobilePanel');
  var mobileScrim = document.getElementById('mobileScrim');
  function closeMobile() {
    if (mobilePanel) mobilePanel.classList.remove('show');
    if (mobileScrim) mobileScrim.classList.remove('show');
  }
  if (mobileBtn) {
    mobileBtn.addEventListener('click', function () {
      mobilePanel.classList.add('show');
      mobileScrim.classList.add('show');
    });
  }
  if (mobileScrim) mobileScrim.addEventListener('click', closeMobile);
  var mobileClose = document.querySelector('[data-close-mobile]');
  if (mobileClose) mobileClose.addEventListener('click', closeMobile);

  // Mobile accordion
  document.querySelectorAll('.m-acc-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var item = btn.closest('.m-acc-item');
      var wasOpen = item.classList.contains('open');
      document.querySelectorAll('.m-acc-item.open').forEach(function (i) { i.classList.remove('open'); });
      if (!wasOpen) item.classList.add('open');
    });
  });

  // Category page subcat tabs (scroll-to)
  document.querySelectorAll('.subcat-tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      document.querySelectorAll('.subcat-tab').forEach(function (t) { t.classList.remove('active'); });
      tab.classList.add('active');
      var target = document.getElementById(tab.dataset.target);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
});

// Gece yarısı: tarihe bağlı sayfalar açık kalmışsa yeni günle bir kez yenilenir. Kayıtlar cihazda durduğu için bir şey kaybolmaz;
// yarım yazılmış form varken ya da son iki dakikada sayfa kullanılıyorsa beklenir.
(function () {
  var S = ' sinav-takvimi resmi-tatiller benim-gunum gunluk-plan gunluk-yasam bugun gunun-kelimesi gunun-quiz gunluk-sudoku zihin-arenasi odeme-takvimi abonelik-takibi aile-takvimi ev-isleri-cizelgesi ev-stok-skt-takibi ilac-saatleri arac-bakim-takibi birikim-meydan-okumasi mesai-vardiya-takvimi sinav-calisma-planlayici ders-programi soru-takip kelime-kartlari haftalik-yemek-plani tarihe-gun-ekleme yas-hesaplama gebelik-haftasi-hesaplama my-day family-calendar payment-calendar subscription-tracker chore-rota pantry-tracker medication-schedule car-maintenance shift-tracker study-planner class-timetable practice-question-tracker flashcards meal-planner add-days-to-date age-calculator pregnancy-due-date-calculator ';
  var ad = location.pathname.replace(/\/$/, '').split('/').pop(); if (S.indexOf(' ' + ad + ' ') < 0) return;
  var gun = function () { var d = new Date(); return d.toDateString() + new Date(+d + 108e5).toISOString().slice(0, 10); }, ilk = gun(), son = Date.now(), kirli = false;
  ['pointerdown', 'keydown', 'scroll'].forEach(function (t) { addEventListener(t, function () { son = Date.now(); }, { passive: true }); });
  document.addEventListener('input', function () { kirli = true; }); document.addEventListener('submit', function () { kirli = false; });
  var bak = function (geldi) { if (gun() !== ilk && !kirli && (geldi || Date.now() - son > 12e4)) location.reload(); };
  setInterval(bak, 2e4, false); document.addEventListener('visibilitychange', function () { if (!document.hidden) bak(true); });
})();
