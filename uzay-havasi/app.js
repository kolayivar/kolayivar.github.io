(function(){
  var LANG = 'tr';
  /* Veri doğrudan NOAA SWPC'den tarayıcıda okunur (kiv-live-sources.js).
     Her değerin yanında NOAA'nın KENDİ ölçüm zamanı ve bizim son kontrol
     zamanımız ayrı gösterilir; bir parça alınamazsa son başarılı değer
     korunur ve açıkça uyarılır. */
  var box = document.getElementById('sw-box');
  var T = {
    tr: { kp:'Güncel Kp indeksi', xray:'X-ray akısı (0,1–0,8 nm)', measured:'NOAA ölçüm zamanı', alerts:'Son NOAA uyarıları',
      issued:'yayım', noAlerts:'NOAA şu anda listede uyarı yayımlamıyor.', mapAlt:'NOAA kuzey ışığı tahmin haritası',
      source:'Kaynak', loading:'NOAA verisi yükleniyor…', none:'NOAA verisine şu anda ulaşılamıyor ve henüz hiç veri alınamadı. Lütfen daha sonra tekrar deneyin.',
      partial:function(p){ return 'Bazı NOAA verileri ('+p+') bu kontrolde alınamadı; bu değerler için son başarılı veri gösteriliyor.'; },
      allFail:'NOAA şu anda yanıt vermiyor; aşağıdaki değerler son başarılı kontrolden.',
      names:{kp:'Kp', xray:'X-ray', alerts:'uyarılar'},
      lvl:['Sakin','Aktif','Jeomanyetik fırtına','Şiddetli jeomanyetik fırtına'],
      refresh:'Sayfa açıkken 5 dakikada bir NOAA\'dan yeniden kontrol edilir.' },
    en: { kp:'Current Kp index', xray:'X-ray flux (0.1–0.8 nm)', measured:'NOAA measurement time', alerts:'Latest NOAA alerts',
      issued:'issued', noAlerts:'NOAA currently lists no alerts.', mapAlt:'NOAA aurora forecast map',
      source:'Source', loading:'Loading NOAA data…', none:'NOAA data cannot be reached right now and no data has been fetched yet. Please try again later.',
      partial:function(p){ return 'Some NOAA data ('+p+') could not be fetched in this check; the last successful values are shown for them.'; },
      allFail:'NOAA is not responding right now; the values below are from the last successful check.',
      names:{kp:'Kp', xray:'X-ray', alerts:'alerts'},
      lvl:['Quiet','Active','Geomagnetic storm','Severe geomagnetic storm'],
      refresh:'While this page is open, NOAA is re-checked every 5 minutes.' }
  }[LANG];
  var loc = LANG === 'tr' ? 'tr-TR' : 'en-US';
  function fmt(d){ try { return d.toLocaleString(loc,{dateStyle:'medium',timeStyle:'short'}); } catch(e){ return '—'; } }
  function esc(s){ return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  function kpLevel(kp){ return kp >= 7 ? T.lvl[3] : kp >= 5 ? T.lvl[2] : kp >= 4 ? T.lvl[1] : T.lvl[0]; }
  function srcAge(date, maxH){
    if (!date || !window.kivFreshness) return '';
    return window.kivFreshness.sourceDateWarningHtml(date.toISOString(), 'Z', maxH, LANG);
  }
  function alertTitle(msg){
    var lines = msg.split(/\r?\n/).map(function(l){return l.trim();}).filter(Boolean);
    var hit = lines.filter(function(l){ return /^(ALERT|WARNING|WATCH|SUMMARY|CONTINUED ALERT|EXTENDED WARNING|CANCEL)/i.test(l); })[0];
    return hit || lines[0] || '';
  }

  box.innerHTML = '<p class="note">' + T.loading + '</p>';

  if (!window.kivLive) { box.innerHTML = '<p class="note">' + T.none + '</p>'; return; }
  window.kivLive.watchNoaa(function(st, meta){
    if (!st.kp && !st.xray && !st.alerts) { box.innerHTML = '<p class="note kiv-stale-warn">⚠️ ' + T.none + '</p>'; return; }
    var html = '<div class="row" style="gap:24px;flex-wrap:wrap;margin-bottom:16px">';
    if (st.kp) {
      html += '<div><b>' + T.kp + '</b><br><span style="font-size:28px;font-weight:700">' + st.kp.kp.toFixed(2) + '</span><br><span class="note">' + kpLevel(st.kp.kp) + '</span><br><small>' + T.measured + ': ' + fmt(st.kp.time) + '</small></div>';
    } else {
      html += '<div><b>' + T.kp + '</b><br>—</div>';
    }
    if (st.xray) {
      html += '<div><b>' + T.xray + '</b><br>' + st.xray.flux.toExponential(2) + ' W/m²<br><small>' + T.measured + ': ' + fmt(st.xray.time) + '</small></div>';
    } else {
      html += '<div><b>' + T.xray + '</b><br>—</div>';
    }
    html += '</div>';
    html += srcAge(st.kp && st.kp.time, 1);
    html += '<h3>' + T.alerts + '</h3>';
    if (st.alerts && st.alerts.list.length) {
      html += '<ul>';
      st.alerts.list.slice(0, 5).forEach(function(a){
        html += '<li><b>' + esc(a.product_id || '') + '</b> — ' + esc(alertTitle(a.message)) + (a.issued ? ' <small>(' + T.issued + ': ' + fmt(a.issued) + ')</small>' : '') + '</li>';
      });
      html += '</ul>';
    } else if (st.alerts) {
      html += '<p class="note">' + T.noAlerts + '</p>';
    } else {
      html += '<p class="note">—</p>';
    }
    html += '<img src="https://services.swpc.noaa.gov/images/aurora-forecast-northern-hemisphere.png" alt="' + T.mapAlt + '" style="max-width:100%;border-radius:14px;margin-top:10px" loading="lazy">';
    var checked = window.kivFreshness ? window.kivFreshness.checkedLabel(meta.checkedAt, LANG) : '';
    html += '<p class="note">' + checked + ' · ' + T.source + ': <a href="https://www.swpc.noaa.gov/" target="_blank" rel="noopener">NOAA Space Weather Prediction Center</a> · ' + T.refresh + '</p>';
    if (meta.allFailed) {
      html += '<p class="note kiv-stale-warn">⚠️ ' + T.allFail + '</p>';
    } else if (meta.failed.length) {
      html += '<p class="note kiv-stale-warn">⚠️ ' + T.partial(meta.failed.map(function(n){return T.names[n];}).join(', ')) + '</p>';
    }
    box.innerHTML = html;
  }, 5 * 60 * 1000);
})();
