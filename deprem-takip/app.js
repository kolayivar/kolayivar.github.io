(function(){
  var LANG = 'tr';
  /* İki ayrı resmî kaynak, iki ayrı güncellik bilgisi:
     - Türkiye: AFAD — sunucu tarafında (GitHub Actions) çekilip
       /data/earthquakes.json'a yazılır (AFAD servisi CORS'a kapalı).
     - Dünya: USGS — resmi M4.5+ haftalık besleme doğrudan tarayıcıdan
       okunur (kiv-live-sources.js), Actions ile ayrıca çekilmez.
     Her kaynağın verisi, zamanı ve hata durumu kendi satırında gösterilir. */
  var T = {
    tr: { tr24:'Son 24 saat (Türkiye · AFAD)', tr7:'Son 7 gün (Türkiye · AFAD)', w24:'Son 24 saat (Dünya · USGS, M4.5+)',
      eq:' deprem, en büyük ', afadUpd:'Türkiye verisi (AFAD) güncelleme', usgsUpd:'Dünya verisi (USGS) besleme zamanı',
      src:'Kaynak', afadErr:'Türkiye (AFAD) verisi', usgsErr:'Dünya (USGS) verisi', loading:'yükleniyor…',
      afadNone:'Türkiye (AFAD) verisi şu anda yüklenemiyor.', usgsNone:'Dünya (USGS) verisine şu anda ulaşılamıyor; henüz hiç veri alınamadı.',
      noMatch:'Bu filtreye uyan deprem bulunamadı.', none:'Veri şu anda yüklenemiyor.',
      th:['Zaman','Yer','Büyüklük','Derinlik','Kaynak'], osm:'&copy; OpenStreetMap katkıda bulunanlar',
      usgsNote:'Dünya listesi USGS\'nin M4.5 ve üzeri resmi beslemesidir; Türkiye için resmî kaynak AFAD\'dır.' },
    en: { tr24:'Last 24h (Türkiye · AFAD)', tr7:'Last 7 days (Türkiye · AFAD)', w24:'Last 24h (World · USGS, M4.5+)',
      eq:' earthquakes, largest ', afadUpd:'Türkiye data (AFAD) updated', usgsUpd:'World data (USGS) feed time',
      src:'Source', afadErr:'Türkiye (AFAD) data', usgsErr:'World (USGS) data', loading:'loading…',
      afadNone:'Türkiye (AFAD) data cannot be loaded right now.', usgsNone:'World (USGS) data cannot be reached right now; no data has been fetched yet.',
      noMatch:'No earthquakes match this filter.', none:'Data is temporarily unavailable.',
      th:['Time','Place','Magnitude','Depth','Source'], osm:'&copy; OpenStreetMap contributors',
      usgsNote:'The world list is USGS\'s official M4.5+ feed; the official source for Türkiye is AFAD.' }
  }[LANG];
  var loc = LANG === 'tr' ? 'tr-TR' : 'en-US';
  var el = {
    summary: document.getElementById('eq-summary'),
    list: document.getElementById('eq-list'),
    map: document.getElementById('eq-map'),
    minmag: document.getElementById('eq-minmag'),
    search: document.getElementById('eq-search')
  };
  var AFAD = null, afadAt = null, afadErr = false;
  var USGS = null, usgsErr = false;
  var leafletMap = null, markers = [];
  var F = window.kivFreshness;

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  function toDate(t) {
    if (!t) return null;
    if (t instanceof Date) return t;
    var s = String(t).replace(' ', 'T');
    if (!/[zZ]|[+-]\d\d:\d\d$/.test(s)) s += 'Z';
    var d = new Date(s); return isNaN(d.getTime()) ? null : d;
  }
  function fmtTime(t) { var d = toDate(t); return d ? d.toLocaleString(loc, {dateStyle:'medium', timeStyle:'short'}) : (t || '—'); }
  function stat(events, hours) {
    var cut = Date.now() - hours * 3600e3, n = 0, mx = null;
    (events || []).forEach(function(e){ var d = toDate(e.time_utc); if (d && d.getTime() >= cut) { n++; if (mx == null || e.mag > mx) mx = e.mag; } });
    return { count: n, max: mx };
  }
  function block(title, s) { return '<div><b>' + title + '</b><br>' + s.count + T.eq + (s.max != null ? Number(s.max).toFixed(1) : '—') + '</div>'; }

  function renderSummary() {
    var html = '<div class="row" style="gap:18px;flex-wrap:wrap">';
    if (AFAD) {
      html += block(T.tr24, {count: AFAD.summary_tr_24h.count, max: AFAD.summary_tr_24h.max_mag});
      html += block(T.tr7, {count: AFAD.summary_tr_7d.count, max: AFAD.summary_tr_7d.max_mag});
    } else {
      html += '<div><b>' + T.tr24 + '</b><br>' + (afadErr ? '—' : T.loading) + '</div>';
    }
    html += USGS ? block(T.w24, stat(USGS.events, 24)) : '<div><b>' + T.w24 + '</b><br>' + (usgsErr ? '—' : T.loading) + '</div>';
    html += '</div>';
    // AFAD satırı
    if (AFAD) {
      html += '<p class="note">' + T.afadUpd + ': ' + fmtTime(AFAD.updated_utc) + (afadAt && F ? ' · ' + F.checkedLabel(afadAt, LANG) : '') +
        ' · ' + T.src + ': <a href="https://deprem.afad.gov.tr/" target="_blank" rel="noopener">AFAD Deprem Dairesi Başkanlığı</a></p>';
      html += (F && F.staleWarningHtml(AFAD.updated_utc, 6, LANG)) || '';
      if (afadErr) html += (F && F.connectionErrorHtml(afadAt, LANG, T.afadErr)) || '';
    } else if (afadErr) {
      html += '<p class="note kiv-stale-warn">⚠️ ' + T.afadNone + '</p>';
    }
    // USGS satırı
    if (USGS) {
      html += '<p class="note">' + T.usgsUpd + ': ' + (USGS.generated ? fmtTime(USGS.generated) : '—') + (F ? ' · ' + F.checkedLabel(USGS.fetchedAt, LANG) : '') +
        ' · ' + T.src + ': <a href="https://earthquake.usgs.gov/" target="_blank" rel="noopener">USGS Earthquake Hazards Program</a>. ' + T.usgsNote + '</p>';
      if (USGS.generated && F) html += F.sourceDateWarningHtml(USGS.generated.toISOString(), 'Z', 1, LANG);
      if (usgsErr) html += (F && F.connectionErrorHtml(USGS.fetchedAt, LANG, T.usgsErr)) || '';
    } else if (usgsErr) {
      html += '<p class="note kiv-stale-warn">⚠️ ' + T.usgsNone + '</p>';
    }
    el.summary.innerHTML = html;
  }

  function matches(ev, minmag, q) {
    if ((ev.mag || 0) < minmag) return false;
    if (!q) return true;
    var hay = ((ev.place || '') + ' ' + (ev.province || '') + ' ' + (ev.district || '')).toLowerCase();
    return hay.indexOf(q.toLowerCase()) !== -1;
  }

  function renderList() {
    if (!AFAD && !USGS) { if (afadErr && usgsErr) el.list.innerHTML = '<p class="note">' + T.none + '</p>'; return; }
    var minmag = parseFloat(el.minmag.value || '0');
    var q = el.search.value.trim();
    var all = ((AFAD && AFAD.turkiye) || []).map(function(e){ var c = Object.assign({}, e); c._src = 'AFAD'; return c; })
      .concat(((USGS && USGS.events) || []).map(function(e){ var c = Object.assign({}, e); c._src = 'USGS'; return c; }));
    all.sort(function(a, b){ var x = toDate(a.time_utc), y = toDate(b.time_utc); return (y ? y.getTime() : 0) - (x ? x.getTime() : 0); });
    var filtered = all.filter(function(ev){ return matches(ev, minmag, q); }).slice(0, 150);
    if (!filtered.length) { el.list.innerHTML = '<p class="note">' + T.noMatch + '</p>'; renderMap([]); return; }
    var html = '<div style="overflow-x:auto;max-width:100%"><table class="data-table"><thead><tr>' + T.th.map(function(h){ return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>';
    filtered.forEach(function(ev){
      var mag = ev.mag != null ? Number(ev.mag).toFixed(1) : '—';
      html += '<tr><td>' + fmtTime(ev.time_utc) + '</td><td>' + esc(ev.place || '—') + '</td><td><b>' + mag + '</b></td><td>' + (ev.depth_km != null ? esc(ev.depth_km) + ' km' : '—') + '</td><td>' + ev._src + '</td></tr>';
    });
    html += '</tbody></table></div>';
    el.list.innerHTML = html;
    renderMap(filtered);
  }

  function renderMap(events) {
    if (typeof L === 'undefined') return;
    if (!leafletMap) {
      leafletMap = L.map(el.map).setView([39.0, 35.0], 5);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: T.osm, maxZoom: 12 }).addTo(leafletMap);
    }
    markers.forEach(function(m){ leafletMap.removeLayer(m); });
    markers = [];
    events.forEach(function(ev){
      var lat = parseFloat(ev.lat), lon = parseFloat(ev.lon);
      if (isNaN(lat) || isNaN(lon)) return;
      var r = Math.max(4, (ev.mag || 1) * 3);
      var c = (ev.mag || 0) >= 5 ? '#ff4d4f' : (ev.mag || 0) >= 4 ? '#ff9f43' : '#ffd43b';
      var m = L.circleMarker([lat, lon], {radius: r, color: c, fillColor: c, fillOpacity: 0.6}).addTo(leafletMap);
      m.bindPopup('<b>' + esc(ev.place || '—') + '</b><br>M' + (ev.mag != null ? Number(ev.mag).toFixed(1) : '—') + ' · ' + fmtTime(ev.time_utc) + ' · ' + ev._src);
      markers.push(m);
    });
  }

  el.minmag.addEventListener('change', renderList);
  el.search.addEventListener('input', function(){ clearTimeout(window.__eqT); window.__eqT = setTimeout(renderList, 250); });

  function refresh(){ renderSummary(); renderList(); }
  refresh();

  if (F) {
    F.watch('/data/earthquakes.json', function(d, meta){
      if (meta.error || !d || !Array.isArray(d.turkiye) || !d.summary_tr_24h) { afadErr = true; refresh(); return; }
      AFAD = d; afadAt = meta.checkedAt; afadErr = false; refresh();
    }, { intervalMs: 5 * 60 * 1000 });
  }
  if (window.kivLive) {
    window.kivLive.watchUsgs(function(st, meta){
      USGS = st; usgsErr = !!meta.error; refresh();
    }, 5 * 60 * 1000);
  } else { usgsErr = true; refresh(); }
})();
