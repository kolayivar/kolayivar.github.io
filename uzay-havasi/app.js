(function(){
  var box = document.getElementById('sw-box');
  var LANG = 'tr';
  function fmtTime(t) {
    try { return new Date(t).toLocaleString(LANG==='tr'?'tr-TR':'en-US',{dateStyle:'medium',timeStyle:'short'}); }
    catch(e){ return t || '—'; }
  }
  function kpLevel(kp) {
    if (kp == null) return '—';
    if (kp >= 7) return (LANG==='tr'?'Şiddetli jeomanyetik fırtına':'Severe geomagnetic storm');
    if (kp >= 5) return (LANG==='tr'?'Jeomanyetik fırtına':'Geomagnetic storm');
    if (kp >= 4) return (LANG==='tr'?'Aktif':'Active');
    return (LANG==='tr'?'Sakin':'Quiet');
  }
  var lastGoodAt = null;
  function render(d, checkedAt) {
    var kp = d.kp_latest ? d.kp_latest.kp : null;
    var alerts = (d.alerts || []).slice(-3).reverse();
    var staleHtml = (window.kivFreshness && window.kivFreshness.staleWarningHtml(d.updated_utc, 3, LANG)) || '';
    var checkedHtml = (checkedAt && window.kivFreshness) ? (' · ' + window.kivFreshness.checkedLabel(checkedAt, LANG)) : '';
    var html = '<div class="row" style="gap:24px;flex-wrap:wrap;margin-bottom:16px">';
    html += '<div><b>' + (LANG==='tr'?'Güncel Kp indeksi':'Current Kp index') + '</b><br><span style="font-size:28px;font-weight:700">' + (kp != null ? kp.toFixed(2) : '—') + '</span><br><span class="note">' + kpLevel(kp) + '</span></div>';
    html += '<div><b>' + (LANG==='tr'?'X-ray akısı':'X-ray flux') + '</b><br>' + (d.xray_latest && d.xray_latest.flux != null ? Number(d.xray_latest.flux).toExponential(2) : '—') + '</div>';
    html += '</div>';
    if (alerts.length) {
      html += '<h3>' + (LANG==='tr'?'Son jeomanyetik uyarılar':'Recent geomagnetic alerts') + '</h3><ul>';
      alerts.forEach(function(a){ html += '<li><b>' + (a.product_id||'') + '</b> — ' + (a.message||'').split('\n')[0] + '</li>'; });
      html += '</ul>';
    }
    html += '<img src="' + d.aurora_map_url + '" alt="' + (LANG==='tr'?'NOAA kuzey ışığı tahmin haritası':'NOAA aurora forecast map') + '" style="max-width:100%;border-radius:14px;margin-top:10px">';
    html += '<p class="note">' + (LANG==='tr'?'Güncelleme':'Updated') + ': ' + fmtTime(d.updated_utc) + checkedHtml + ' · ' + (LANG==='tr'?'Kaynak':'Source') + ': <a href="' + d.source.url + '" target="_blank" rel="noopener">' + d.source.name + '</a></p>' + staleHtml;
    lastGoodAt = checkedAt || new Date();
    box.innerHTML = html;
  }
  function appendConnErr() {
    var errHtml = (window.kivFreshness && window.kivFreshness.connectionErrorHtml(lastGoodAt, LANG, LANG==='tr'?'Uzay havası verisi':'Space weather data')) ||
      '<p class="note kiv-stale-warn">⚠️ ' + (LANG==='tr'?'Veri şu anda güncellenemiyor.':'Data could not be refreshed right now.') + '</p>';
    box.innerHTML += errHtml;
  }

  if (window.kivFreshness) {
    window.kivFreshness.watch('/data/space_weather.json', function(d, m){
      if (m.error) {
        if (!box.innerHTML) box.innerHTML = '<p class="note">' + (LANG==='tr'?'Veri şu anda yüklenemiyor.':'Data could not be loaded right now.') + '</p>';
        else appendConnErr();
        return;
      }
      render(d, m.checkedAt);
    }, { intervalMs: 5 * 60 * 1000 });
  } else {
    fetch('/data/space_weather.json', {cache:'no-store'})
      .then(function(r){ if(!r.ok) throw new Error('http'); return r.json(); })
      .then(function(d){ render(d); })
      .catch(function(){
        box.innerHTML = '<p class="note">' + (LANG==='tr'?'Veri şu anda yüklenemiyor.':'Data could not be loaded right now.') + '</p>';
      });
  }
})();
