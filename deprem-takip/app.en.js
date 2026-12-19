(function(){
  var LANG = "en";
  var el = {
    summary: document.getElementById('eq-summary'),
    list: document.getElementById('eq-list'),
    map: document.getElementById('eq-map'),
    minmag: document.getElementById('eq-minmag'),
    search: document.getElementById('eq-search')
  };
  var DATA = null, leafletMap = null, markers = [];

  function fmtTime(t) {
    try {
      var d = new Date(t.replace(' ', 'T') + (t.indexOf('Z') === -1 && t.indexOf('+') === -1 ? 'Z' : ''));
      return d.toLocaleString(LANG === 'tr' ? 'tr-TR' : 'en-US', {dateStyle:'medium', timeStyle:'short'});
    } catch(e) { return t; }
  }

  var lastGoodAt = null;
  function renderSummary(d, checkedAt) {
    if (!d) { el.summary.innerHTML = '<p class="note">Data is temporarily unavailable. Please try again later.</p>'; return; }
    var up = fmtTime(d.updated_utc);
    var staleHtml = (window.kivFreshness && window.kivFreshness.staleWarningHtml(d.updated_utc, 6, 'en')) || '';
    var checkedHtml = (checkedAt && window.kivFreshness) ? (' · ' + window.kivFreshness.checkedLabel(checkedAt, 'en')) : '';
    lastGoodAt = checkedAt || new Date();
    el.summary.innerHTML =
      '<div class="row" style="gap:18px;flex-wrap:wrap">' +
      '<div><b>Last 24h (Türkiye)</b><br>' + (d.summary_tr_24h.count) + ' earthquakes, largest ' + (d.summary_tr_24h.max_mag ?? '—') + '</div>' +
      '<div><b>Last 7 days (Türkiye)</b><br>' + (d.summary_tr_7d.count) + ' earthquakes, largest ' + (d.summary_tr_7d.max_mag ?? '—') + '</div>' +
      '<div><b>Last 24h (World, 4.0+)</b><br>' + (d.summary_world_24h.count) + ' earthquakes, largest ' + (d.summary_world_24h.max_mag ?? '—') + '</div>' +
      '</div><p class="note">Updated: ' + up + checkedHtml + ' · Source: <a href="' + d.source_tr.url + '" target="_blank" rel="noopener">' + d.source_tr.name + '</a> and <a href="' + d.source_world.url + '" target="_blank" rel="noopener">' + d.source_world.name + '</a></p>' + staleHtml;
  }
  function appendConnErr() {
    var errHtml = (window.kivFreshness && window.kivFreshness.connectionErrorHtml(lastGoodAt, 'en', 'Earthquake data')) ||
      '<p class="note kiv-stale-warn">⚠️ Earthquake data could not be refreshed right now.</p>';
    el.summary.innerHTML += errHtml;
  }

  function matches(ev, minmag, q) {
    if ((ev.mag || 0) < minmag) return false;
    if (!q) return true;
    var hay = ((ev.place || '') + ' ' + (ev.province || '') + ' ' + (ev.district || '')).toLowerCase();
    return hay.indexOf(q.toLowerCase()) !== -1;
  }

  function renderList() {
    if (!DATA) return;
    var minmag = parseFloat(el.minmag.value || '0');
    var q = el.search.value.trim();
    var all = (DATA.turkiye || []).concat(DATA.dunya || []);
    var filtered = all.filter(function(ev){ return matches(ev, minmag, q); }).slice(0, 150);
    if (!filtered.length) { el.list.innerHTML = '<p class="note">No earthquakes match this filter.</p>'; return; }
    var html = '<table class="data-table"><thead><tr><th>Time</th><th>Place</th><th>Magnitude</th><th>Depth</th></tr></thead><tbody>';
    filtered.forEach(function(ev){
      html += '<tr><td>' + fmtTime(ev.time_utc) + '</td><td>' + (ev.place || '—') + '</td><td><b>' + (ev.mag != null ? ev.mag.toFixed(1) : '—') + '</b></td><td>' + (ev.depth_km != null ? ev.depth_km + ' km' : '—') + '</td></tr>';
    });
    html += '</tbody></table>';
    el.list.innerHTML = html;
    renderMap(filtered);
  }

  function renderMap(events) {
    if (typeof L === 'undefined') return;
    if (!leafletMap) {
      leafletMap = L.map(el.map).setView([39.0, 35.0], 5);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors', maxZoom: 12
      }).addTo(leafletMap);
    }
    markers.forEach(function(m){ leafletMap.removeLayer(m); });
    markers = [];
    events.forEach(function(ev){
      if (ev.lat == null || ev.lon == null) return;
      var r = Math.max(4, (ev.mag || 1) * 3);
      var c = (ev.mag || 0) >= 5 ? '#ff4d4f' : (ev.mag || 0) >= 4 ? '#ff9f43' : '#ffd43b';
      var m = L.circleMarker([ev.lat, ev.lon], {radius: r, color: c, fillColor: c, fillOpacity: 0.6}).addTo(leafletMap);
      m.bindPopup('<b>' + (ev.place || '—') + '</b><br>M' + (ev.mag != null ? ev.mag.toFixed(1) : '—') + ' · ' + fmtTime(ev.time_utc));
      markers.push(m);
    });
  }

  el.minmag.addEventListener('change', renderList);
  el.search.addEventListener('input', function(){ clearTimeout(window.__eqT); window.__eqT = setTimeout(renderList, 250); });

  if (window.kivFreshness) {
    window.kivFreshness.watch('/data/earthquakes.json', function(d, meta){
      if (meta.error) {
        if (!DATA) { renderSummary(null); el.list.innerHTML = '<p class="note">Data could not be loaded right now.</p>'; }
        else { appendConnErr(); }
        return;
      }
      DATA = d; renderSummary(d, meta.checkedAt); renderList();
    }, { intervalMs: 5 * 60 * 1000 });
  } else {
    fetch('/data/earthquakes.json', {cache: 'no-store'})
      .then(function(r){ if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function(d){ DATA = d; renderSummary(d); renderList(); })
      .catch(function(){ renderSummary(null); el.list.innerHTML = '<p class="note">Data could not be loaded right now.</p>'; });
  }
})();
