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
    if (!titleHits.length && !descHits.length && words.length > 1) {   /* hiçbiri tam uymuyorsa en çok kelimesi tutanlar */
      var best = DATA.map(function (it) { var t = fold(it.title), d = fold(it.desc), n = 0; words.forEach(function (w) { if (w.length > 1) n += t.indexOf(w) !== -1 ? 2 : d.indexOf(w) !== -1 ? 1 : 0; }); return [n, it]; }).filter(function (x) { return x[0]; }).sort(function (a, b) { return b[0] - a[0]; });
      return best.filter(function (x) { return x[0] === best[0][0]; }).map(function (x) { return x[1]; }).slice(0, MAX_RESULTS);
    }
    return titleHits.concat(descHits).slice(0, MAX_RESULTS);
  }

  /* ---- anında cevap: "1500 kdv", "240'ın %15'i", "100 dolar", "12*45" ---- */
  var EN = L === 'en', U = EN ? '/en/' : '/';
  function numOf(t) { t = String(t).replace(/\s/g, ''); if (EN) t = t.replace(/,/g, ''); else if (/,/.test(t)) t = t.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, ''); return parseFloat(t); }
  function fmt(n, d) { return n.toLocaleString(LOC, { minimumFractionDigits: d == null ? 0 : d, maximumFractionDigits: d == null ? 6 : d }); }
  function calc(x) {   /* yalnızca sayı ve dört işlem; eval kullanılmaz */
    var t = x.match(/\d+(?:[.,]\d+)*|[-+*\/()]/g) || [], i = 0;
    if (t.join('') !== x.replace(/\s/g, '')) return NaN;
    function f() { var k = t[i++]; if (k === '(') { var v = e(); if (t[i++] !== ')') return NaN; return v; } if (k === '-') return -f(); return /^\d/.test(k || '') ? numOf(k) : NaN; }
    function m() { var v = f(); while (t[i] === '*' || t[i] === '/') { var o = t[i++], w = f(); v = o === '*' ? v * w : v / w; } return v; }
    function e() { var v = m(); while (t[i] === '+' || t[i] === '-') { var o = t[i++], w = m(); v = o === '+' ? v + w : v - w; } return v; }
    var r = e(); return i === t.length ? r : NaN;
  }
  var N = '(\\d[\\d.,]*)';
  function answer(query, cb) {
    var q = fold(query).trim().replace(/[’']/g, "'").replace(/×|x(?=\s*\d)/g, '*').replace(/÷/g, '/'), m, a, r;
    if ((m = q.match(new RegExp('^' + N + "\\s*(?:tl)?\\s*(?:'\\S+)?\\s*(?:%\\s*(\\d+)|(\\d+)\\s*%)?\\s*(?:kdv|vat)\\S*(?:\\s*%?\\s*(\\d+)%?)?$")))) {
      a = numOf(m[1]); r = +(m[2] || m[3] || m[4] || 20); if (!(a >= 0) || r > 100) return cb(null);
      return cb({ big: fmt(a * (1 + r / 100), 2) + (EN ? '' : ' TL'), sub: EN ? fmt(a, 2) + ' + ' + r + '% VAT (' + fmt(a * r / 100, 2) + ')' : fmt(a, 2) + ' TL + %' + r + ' KDV (' + fmt(a * r / 100, 2) + ' TL)', href: U + (EN ? 'vat-calculator/' : 'kdv-hesaplama/') });
    }
    if ((m = q.match(new RegExp('^' + N + "\\s*(?:tl)?\\s*'?(?:n?[iu]n)?\\s*(?:yuzde\\s*|%\\s*)" + N + "\\s*('?\\s*\\S{1,3})?$"))) || (r = q.match(new RegExp('^(?:%\\s*|yuzde\\s*)?' + N + '\\s*(?:%|percent)?\\s*(?:of|/)\\s*' + N + '$')) && /%|yuzde|percent/.test(q) && q.match(new RegExp('^(?:%\\s*|yuzde\\s*)?' + N + '\\s*(?:%|percent)?\\s*(?:of|/)\\s*' + N + '$')))) {
      if (m) { a = numOf(m[1]); r = numOf(m[2]); } else { a = numOf(r[2]); r = numOf(r[1]); }
      return cb({ big: fmt(a * r / 100), sub: EN ? r + '% of ' + fmt(a) : fmt(a) + ' sayısının %' + fmt(r) + "'i", href: U + (EN ? 'percentage-calculator/' : 'yuzde-hesaplama/') });
    }
    if ((m = q.match(new RegExp('^' + N + '\\s*(dolar|usd|\\$|euro|avro|eur|€|sterlin|gbp|£|pounds?|dollars?|euros?)(?:\\s*(?:kac|to|in)?\\s*(?:tl|try|lira)?)?$')))) {
      var S = window.KVSource; if (!S) return cb(null); var k = /dol|usd|\$/.test(m[2]) ? 'USD' : /eur|avro|€/.test(m[2]) ? 'EUR' : 'GBP'; a = numOf(m[1]);
      return S.sub('fx', function (d) { cb(d ? { big: fmt(a / d.rates[k], 2) + ' TL', sub: fmt(a) + ' ' + k + ' · ' + (EN ? 'ECB daily reference rate, ' : 'Avrupa Merkez Bankası günlük kuru, ') + new Date(d.rate_date + 'T12:00:00Z').toLocaleDateString(LOC, { day: 'numeric', month: 'long' }), href: U + (EN ? 'exchange-rate/' : 'doviz-kuru/') } : null); });
    }
    if (/^[\d\s.,()+*\/-]+$/.test(q) && /\d\s*[+*\/-]\s*[\d(]/.test(q)) { r = calc(q.replace(/\s/g, '')); if (isFinite(r)) return cb({ big: fmt(r), sub: query.trim() + ' =' }); }
    cb(null);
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

    var timer, turn = 0;
    function doSearch() {
      var q = input.value;
      var items = search(q), mine = ++turn;
      renderResults(results, items, q);
      answer(q, function (r) {
        if (mine !== turn) return; var old = results.querySelector('.sr-ans'); if (old) old.remove(); if (!r) return;
        var a = document.createElement(r.href ? 'a' : 'div'); a.className = 'sr-ans'; if (r.href) a.href = r.href; a.setAttribute('role', 'status');
        a.innerHTML = '<b>' + esc(r.big) + '</b><small>' + esc(r.sub) + '</small>';
        var none = results.querySelector('.sr-empty'); if (none) none.remove(); results.insertBefore(a, results.firstChild);
      });
      if (recentRow) recentRow.style.display = q.trim() ? 'none' : '';
    }
    input.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(doSearch, 80);
    });
    if (host && host.classList.contains('search-row')) {
      document.addEventListener('pointerdown', function (e) { if (!results.contains(e.target) && !host.contains(e.target)) results.classList.remove('show'); });
      input.addEventListener('focus', function () { if (input.value.trim() && results.childElementCount) results.classList.add('show'); });
    }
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

  function wireTry() {   /* örnek düğmeleri aramayı doldurur */
    document.querySelectorAll('[data-try]').forEach(function (b) { b.addEventListener('click', function () { var i = document.getElementById('home-q'); i.value = b.getAttribute('data-try'); i.focus(); i.dispatchEvent(new Event('input')); }); });
  }

  function init() {
    wireTry();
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
