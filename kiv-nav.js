// Kolayı Var — Aşama 1 nav prototipi (mega menü, mobil panel, arama overlay)
document.addEventListener('DOMContentLoaded', function () {
  // Desktop mega menu toggle
  document.querySelectorAll('.nav-item').forEach(function (item) {
    var btn = item.querySelector('.nav-btn');
    var mega = item.querySelector('.mega');
    if (!btn || !mega) return;
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var isOpen = mega.classList.contains('show');
      document.querySelectorAll('.mega.show').forEach(function (m) { m.classList.remove('show'); });
      document.querySelectorAll('.nav-btn.open').forEach(function (b) { b.classList.remove('open'); });
      if (!isOpen) { mega.classList.add('show'); btn.classList.add('open'); }
    });
  });
  document.addEventListener('click', function () {
    document.querySelectorAll('.mega.show').forEach(function (m) { m.classList.remove('show'); });
    document.querySelectorAll('.nav-btn.open').forEach(function (b) { b.classList.remove('open'); });
  });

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
