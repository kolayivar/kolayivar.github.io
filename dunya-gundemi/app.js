(function(){
  var meta = document.getElementById('news-meta');
  var tabs = document.getElementById('news-tabs');
  var list = document.getElementById('news-list');
  var LANG = 'tr';
  var DATA = null, active = 'turkiye';

  function fmtTime(t) {
    if (!t) return '—';
    try {
      // GDELT seendate: "20261219T012000Z" -> ISO 8601: "2026-12-19T01:20:00Z"
      var s = String(t);
      var m = s.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z?$/);
      var iso = m ? (m[1]+'-'+m[2]+'-'+m[3]+'T'+m[4]+':'+m[5]+':'+m[6]+'Z') : s;
      var d = new Date(iso);
      if (isNaN(d.getTime())) return s;
      return d.toLocaleString(LANG==='tr'?'tr-TR':'en-US',{dateStyle:'medium',timeStyle:'short'});
    } catch(e){ return String(t); }
  }

  function renderTabs() {
    tabs.innerHTML = '';
    Object.keys(DATA.categories).forEach(function(slug){
      var c = DATA.categories[slug];
      var b = document.createElement('button');
      b.className = 'cat-quick' + (slug === active ? ' active' : '');
      b.style.cursor = 'pointer';
      b.textContent = c.label + ' (' + (c.articles ? c.articles.length : 0) + ')';
      b.onclick = function(){ active = slug; renderTabs(); renderList(); };
      tabs.appendChild(b);
    });
  }

  function renderList() {
    var c = DATA.categories[active];
    if (!c || !c.articles || !c.articles.length) {
      list.innerHTML = '<p class="note">Bu kategoride şu anda haber bulunamadı.</p>';
      return;
    }
    var html = '<div class="tool-grid">';
    c.articles.forEach(function(a){
      html += '<a class="tool-card" href="' + a.url + '" target="_blank" rel="noopener nofollow"><b>' + (a.title || '—') + '</b><p>' + (a.domain || '') + ' · ' + fmtTime(a.date) + '</p></a>';
    });
    html += '</div>';
    list.innerHTML = html;
  }

  var lastGoodAt = null;
  function renderMeta(d, checkedAt) {
    var staleHtml = (window.kivFreshness && window.kivFreshness.staleWarningHtml(d.updated_utc, 3, 'tr')) || '';
    var checkedHtml = (checkedAt && window.kivFreshness) ? (' · ' + window.kivFreshness.checkedLabel(checkedAt, 'tr')) : '';
    lastGoodAt = checkedAt || new Date();
    meta.innerHTML = '<p class="note">Güncelleme: ' + fmtTime(d.updated_utc) + checkedHtml + ' · Kaynak: <a href="' + d.source.url + '" target="_blank" rel="noopener">' + d.source.name + '</a></p>' + staleHtml;
  }
  function appendConnErr() {
    var errHtml = (window.kivFreshness && window.kivFreshness.connectionErrorHtml(lastGoodAt, 'tr', 'Haber verisi')) ||
      '<p class="note kiv-stale-warn">⚠️ Haber verisi şu anda güncellenemiyor.</p>';
    meta.innerHTML += errHtml;
  }

  if (window.kivFreshness) {
    window.kivFreshness.watch('/data/news.json', function(d, m){
      if (m.error) {
        if (!DATA) meta.innerHTML = '<p class="note">Haber verisi şu anda yüklenemiyor.</p>';
        else appendConnErr();
        return;
      }
      var firstLoad = !DATA;
      DATA = d;
      renderMeta(d, m.checkedAt);
      if (firstLoad || m.changed) { renderTabs(); renderList(); }
    }, { intervalMs: 15 * 60 * 1000 });
  } else {
    fetch('/data/news.json', {cache:'no-store'})
      .then(function(r){ if(!r.ok) throw new Error('http'); return r.json(); })
      .then(function(d){ DATA = d; renderMeta(d); renderTabs(); renderList(); })
      .catch(function(){ meta.innerHTML = '<p class="note">Haber verisi şu anda yüklenemiyor.</p>'; });
  }
})();
