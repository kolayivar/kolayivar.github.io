(() => {
  'use strict';
  const KEY = 'kv_privacy_choice_v1';
  const GA_ID = 'G-SS2CQNBL83';
  const en = document.documentElement.lang === 'en';
  const copy = en ? {
    title: 'Your privacy choices', body: 'Optional Google Analytics and our own visit counter help us understand which tools are useful. If you allow it, the counter also records your approximate city, the pages you visit and entry and exit times. If you choose “Necessary only” you are not counted at all. Advertising is currently disabled. You can change your analytics choice at any time.',
    necessary: 'Necessary only', stats: 'Allow analytics', settings: 'Cookie settings', close: 'Close',
    heading: 'Optional technologies', analytics: 'Analytics: page and feature usage measurements, approximate city, entry and exit times. Calculator inputs and files are not collected.', save: 'Save choices'
  } : {
    title: 'Gizlilik tercihin', body: 'İsteğe bağlı Google Analytics ve kendi ziyaret sayacımız, hangi araçların yararlı olduğunu anlamamıza yardımcı olur. İzin verirsen sayaç yaklaşık şehrini, gezdiğin sayfaları ve giriş-çıkış saatini de kaydeder. “Yalnızca gerekli” dersen hiç sayılmazsın. Reklamlar şu anda etkin değil. Analitik tercihini istediğin zaman değiştirebilirsin.',
    necessary: 'Yalnızca gerekli', stats: 'Analitiğe izin ver', settings: 'Çerez ayarları', close: 'Kapat',
    heading: 'İsteğe bağlı teknolojiler', analytics: 'Analitik: sayfa ve özellik kullanım ölçümleri, yaklaşık şehir, giriş-çıkış saati. Hesaplama girdileri ve dosyalar toplanmaz.', save: 'Tercihleri kaydet'
  };

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function(){ window.dataLayer.push(arguments); };
  window.gtag('consent', 'default', {analytics_storage:'denied', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied', functionality_storage:'granted', security_storage:'granted'});

  const uiStyle = document.createElement('style');
  uiStyle.textContent = '.kv-consent[hidden]{display:none}.kv-consent{position:fixed;z-index:10000;inset:0;background:rgba(5,7,14,.72);display:grid;place-items:end center;padding:18px}.kv-consent-card{position:relative;width:min(100%,740px);padding:26px;background:#131A2B;color:#F4F2EA;border:1px solid rgba(244,242,234,.10);border-radius:20px;box-shadow:0 20px 70px rgba(0,0,0,.55);font:500 15px/1.55 system-ui,sans-serif}.kv-consent-card h2,.kv-consent-card h3{margin:0 36px 8px 0;color:#F4F2EA}.kv-consent-card p{margin:0 0 18px;color:#B9BFD6}.kv-consent-card a{color:#E8A93C;font-weight:700}.kv-actions{display:flex;flex-wrap:wrap;gap:9px}.kv-button{border:1px solid rgba(244,242,234,.10);border-radius:11px;padding:11px 15px;background:#1B2338;color:#F4F2EA;font:700 14px system-ui,sans-serif;cursor:pointer}.kv-button:hover{border-color:#E8A93C}.kv-button.kv-primary{background:#E8A93C;color:#0A0E1A;border-color:#E8A93C}.kv-close{position:absolute;right:16px;top:14px;border:0;background:transparent;color:#B9BFD6;font-size:26px;cursor:pointer}.kv-consent-settings{display:grid;gap:12px;margin:10px 0 18px}.kv-consent-settings label{display:flex;gap:8px;align-items:flex-start;color:#F4F2EA}.kv-consent-settings input{accent-color:#E8A93C;margin-top:5px}.kv-consent-tab{position:fixed;z-index:9999;bottom:14px;left:14px;border:1px solid rgba(244,242,234,.10);border-radius:999px;padding:9px 13px;background:#131A2B;color:#F4F2EA;box-shadow:0 5px 18px rgba(0,0,0,.4);font:700 12px system-ui,sans-serif;cursor:pointer}@media(max-width:600px){.kv-consent{padding:8px}.kv-consent-card{padding:22px 16px;border-radius:16px}.kv-actions{display:grid}.kv-button{width:100%}}';
  document.head.appendChild(uiStyle);

  function loadAnalytics() {
    if (document.querySelector('script[data-kv-analytics]')) return;
    const s = document.createElement('script'); s.async = true; s.dataset.kvAnalytics = '1';
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID; document.head.appendChild(s);
    window.gtag('js', new Date()); window.gtag('config', GA_ID);
  }
  function apply(choice) {
    window.gtag('consent', 'update', {
      analytics_storage: choice.analytics ? 'granted' : 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    if (choice.analytics) loadAnalytics();
  }
  window.kvTrack = (name, params = {}) => {
    let choice; try { choice = JSON.parse(localStorage.getItem(KEY)); } catch (_) {}
    if (choice && choice.analytics) window.gtag('event', name, params);
  };

  function openPanel(saved) {
    let wrap = document.getElementById('kv-consent');
    if (!wrap) {
      wrap = document.createElement('section'); wrap.id = 'kv-consent'; wrap.className = 'kv-consent';
      wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); wrap.setAttribute('aria-labelledby', 'kv-consent-title');
      document.body.appendChild(wrap);
    }
    const panel = saved ? `<div class="kv-consent-settings"><h3>${copy.heading}</h3><label><input id="kv-analytics" type="checkbox"> ${copy.analytics}</label><button class="kv-button kv-primary" id="kv-save">${copy.save}</button></div>` : '';
    wrap.innerHTML = `<div class="kv-consent-card"><button class="kv-close" id="kv-close" aria-label="${copy.close}">×</button><h2 id="kv-consent-title">${copy.title}</h2><p>${copy.body} <a href="${en?'/en/privacy-policy/':'/gizlilik-politikasi/'}">${en?'Privacy policy':'Gizlilik Politikası'}</a></p>${panel}<div class="kv-actions">${saved?'':`<button class="kv-button" id="kv-necessary">${copy.necessary}</button><button class="kv-button kv-primary" id="kv-stats">${copy.stats}</button>`}</div></div>`;
    wrap.hidden = false;
    if (saved) {
      let current = {}; try { current = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) {}
      wrap.querySelector('#kv-analytics').checked = !!current.analytics;
      wrap.querySelector('#kv-save').onclick = () => save({analytics:wrap.querySelector('#kv-analytics').checked});
    } else {
      wrap.querySelector('#kv-necessary').onclick = () => save({analytics:false});
      wrap.querySelector('#kv-stats').onclick = () => save({analytics:true});
    }
    wrap.querySelector('#kv-close').onclick = () => { wrap.hidden = true; };
  }
  /* metin: kullanıcının gördüğü izin metninin sürümü. 2 = ziyaret sayacını da anlatan metin. */
  function save(choice) { try { localStorage.setItem(KEY, JSON.stringify({...choice, metin:2, savedAt:new Date().toISOString()})); } catch (_) {} apply(choice); openTab(); document.getElementById('kv-consent').hidden = true; }
  function openTab() {
    let tab = document.getElementById('kv-consent-tab'); if (!tab) { tab = document.createElement('button'); tab.id = 'kv-consent-tab'; tab.className = 'kv-consent-tab'; tab.textContent = copy.settings; tab.onclick = () => openPanel(true); document.body.appendChild(tab); }
  }
  let saved; try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (_) {}
  if (saved) { apply(saved); openTab(); } else { openPanel(false); }
})();
