(function(){
  var meta = document.getElementById('news-meta');
  var tabs = document.getElementById('news-tabs');
  var list = document.getElementById('news-list');
  var LANG = 'en';
  var DATA = null, active = 'turkiye';

  function fmtTime(t) {
    try { return new Date(t).toLocaleString(LANG==='tr'?'tr-TR':'en-US',{dateStyle:'medium',timeStyle:'short'}); }
    catch(e){ return t; }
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
      list.innerHTML = '<p class="note">No news found in this category right now.</p>';
      return;
    }
    var html = '<div class="tool-grid">';
    c.articles.forEach(function(a){
      html += '<a class="tool-card" href="' + a.url + '" target="_blank" rel="noopener nofollow"><b>' + (a.title || '—') + '</b><p>' + (a.domain || '') + ' · ' + fmtTime(a.date) + '</p></a>';
    });
    html += '</div>';
    list.innerHTML = html;
  }

  fetch('/data/news.json', {cache:'no-store'})
    .then(function(r){ if(!r.ok) throw new Error('http'); return r.json(); })
    .then(function(d){
      DATA = d;
      meta.innerHTML = '<p class="note">Updated: ' + fmtTime(d.updated_utc) + ' · Source: <a href="' + d.source.url + '" target="_blank" rel="noopener">' + d.source.name + '</a></p>';
      renderTabs(); renderList();
    })
    .catch(function(){
      meta.innerHTML = '<p class="note">News data could not be loaded right now.</p>';
    });
})();
