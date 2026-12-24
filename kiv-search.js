/* Kolayı Var — site geneli arama entegrasyonu (gerçek projeye uygulama)
   Gerçek app.js'teki arama mantığı aynen yeniden kullanılır:
   - locale-aware küçük harfe çevirme: s.toLocaleLowerCase(loc) (loc = tr-TR / en-US)
   - "son kullanılan araçlar" için aynı localStorage anahtarı: kv_recent_tools_v1
   Veri kaynağı: kiv-tools-data.tr.js / kiv-tools-data.en.js (canlı index.html'den
   çıkarılmış gerçek başlık/açıklama/URL listesi). */
(function () {
  'use strict';
  var L = document.documentElement.lang === 'tr' ? 'tr' : 'en';
  var LOC = L === 'tr' ? 'tr-TR' : 'en-US';
  var RECENT_KEY = 'kv_recent_tools_v1';
  var DATA = (L === 'tr' ? window.KIV_TOOLS_TR : window.KIV_TOOLS_EN) || [];
  var MAX_RESULTS = 8;
  var STR = L === 'tr'
    ? { empty: function (q) { return '"' + q + '" için sonuç bulunamadı. Farklı bir kelime deneyin.'; }, recentNone: 'Henüz son kullanılan aracın yok.', recentPrefix: 'Son: ' }
    : { empty: function (q) { return 'No results for "' + q + '". Try a different word.'; }, recentNone: 'No recently used tools yet.', recentPrefix: 'Recent: ' };

  /* "maas", "doviz", "ihbar tazminati" gibi Türkçe karaktersiz yazımlar da bulunur */
  function fold(s) { return (s || '').toLocaleLowerCase(LOC).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i'); }

  function search(query) {
    var q = fold(query).trim();
    if (!q) return [];
    var titleHits = [], descHits = [], words = q.split(/\s+/);
    for (var i = 0; i < DATA.length; i++) {
      var item = DATA[i], t = fold(item.title), all = t + ' ' + fold(item.desc);
      if (t.indexOf(q) === 0) { titleHits.unshift(item); continue; }
      if (words.every(function (w) { return t.indexOf(w) !== -1; })) { titleHits.push(item); continue; }
      if (words.every(function (w) { return all.indexOf(w) !== -1; })) descHits.push(item);
    }
    return titleHits.concat(descHits).slice(0, MAX_RESULTS);
  }

  function getRecent() {
    try {
      var items = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
      return Array.isArray(items) ? items.filter(function (it) { return it && (L === 'tr' ? !it.href.startsWith('/en/') : it.href.startsWith('/en/')); }).slice(0, 6) : [];
    } catch (_) { return []; }
  }

  function rememberTool(href, title) {
    try {
      var prev = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
      var items = (Array.isArray(prev) ? prev : []).filter(function (it) { return it && it.href !== href; });
      items.unshift({ href: href, title: title });
      localStorage.setItem(RECENT_KEY, JSON.stringify(items.slice(0, 8)));
    } catch (_) { /* gizli gezinti / depolama kısıtlı olabilir */ }
  }

  function esc(s) {
    return (s || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function renderResults(container, items, query) {
    container.innerHTML = '';
    if (!query.trim()) { container.classList.remove('show'); return; }
    container.classList.add('show');
    if (!items.length) {
      container.innerHTML = '<div class="sr-empty">' + esc(STR.empty(query)) + '</div>';
      return;
    }
    items.forEach(function (item, i) {
      var a = document.createElement('a');
      a.className = 'sr-item' + (i === 0 ? ' active' : '');
      a.href = item.href;
      a.innerHTML = '<b>' + esc(item.title) + '</b><small>' + esc(item.desc) + '</small>';
      a.addEventListener('click', function () { rememberTool(item.href, item.title); });
      container.appendChild(a);
    });
  }

  function renderRecentChips(row) {
    if (!row) return;
    var recent = getRecent();
    row.innerHTML = '';
    if (!recent.length) {
      row.innerHTML = '<span class="sr-recent-empty">' + esc(STR.recentNone) + '</span>';
      return;
    }
    recent.forEach(function (item) {
      var a = document.createElement('a');
      a.href = item.href;
      a.textContent = STR.recentPrefix + item.title;
      row.appendChild(a);
    });
  }

  function wireSearchField(input) {
    if (!input || input.dataset.kivWired) return;
    input.dataset.kivWired = '1';
    var results = document.createElement('div');
    results.className = 'search-results';
    var host = input.closest('.search-row, .search-box, .mobile-search');
    (host && host.parentNode ? host.parentNode : input.parentNode).insertBefore(results, host ? host.nextSibling : input.nextSibling);

    var recentRow = host && host.parentNode ? host.parentNode.querySelector('.recent-row') : null;
    if (recentRow) renderRecentChips(recentRow);

    var timer;
    function doSearch() {
      var q = input.value;
      var items = search(q);
      renderResults(results, items, q);
      if (recentRow) recentRow.style.display = q.trim() ? 'none' : '';
    }
    input.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(doSearch, 80);
    });
    input.addEventListener('keydown', function (e) {
      var items = results.querySelectorAll('.sr-item');
      if (!items.length) return;
      var activeIdx = -1;
      items.forEach(function (it, i) { if (it.classList.contains('active')) activeIdx = i; });
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        activeIdx = (activeIdx + 1) % items.length;
        items.forEach(function (it, i) { it.classList.toggle('active', i === activeIdx); });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        activeIdx = (activeIdx - 1 + items.length) % items.length;
        items.forEach(function (it, i) { it.classList.toggle('active', i === activeIdx); });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        var target = items[activeIdx >= 0 ? activeIdx : 0];
        if (target) {
          rememberTool(target.getAttribute('href'), target.querySelector('b').textContent);
          location.href = target.getAttribute('href');
        }
      } else if (e.key === 'Escape') {
        input.value = '';
        doSearch();
      }
    });
  }

  function wireGoButton(btn) {
    if (!btn || btn.dataset.kivWired) return;
    btn.dataset.kivWired = '1';
    btn.addEventListener('click', function () {
      var row = btn.closest('.search-row');
      var input = row && row.querySelector('input');
      if (!input) return;
      var items = search(input.value);
      if (items[0]) { rememberTool(items[0].href, items[0].title); location.href = items[0].href; }
      else input.focus();
    });
  }

  function init() {
    document.querySelectorAll('.search-row input, .search-box input, .mobile-search input').forEach(wireSearchField);
    document.querySelectorAll('.search-go').forEach(wireGoButton);
    var overlay = document.getElementById('searchOverlay');
    if (overlay) {
      var obs = new MutationObserver(function () {
        if (overlay.classList.contains('show')) {
          var row = overlay.querySelector('.recent-row');
          if (row) renderRecentChips(row);
        }
      });
      obs.observe(overlay, { attributes: true, attributeFilter: ['class'] });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
