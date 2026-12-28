(() => {
  'use strict';
  const KEY = 'kv_privacy_choice_v1';
  const GA_ID = 'G-SS2CQNBL83';
  /* true: ziyaret sayımı için ayrı izin sorulur. Kaydı yönetim panelindeki "Ziyaret sayacı açık" ayarı açıp kapatır; ayar kapalıyken sunucu hiçbir şey yazmaz.
     false yapılırsa izin hiç sorulmaz ve sayaca istek gitmez. Google Analytics'ten ve onun izninden bağımsızdır. */
  const SAYIM_ACIK = true;
  const SAYIM_KEY = 'kv_sayim_izni_v1', SAYIM_METIN = 1;
  const en = document.documentElement.lang === 'en';
  const copy = en ? {
    title: 'Your privacy choices', kisa: 'We count visits without cookies, as daily totals. Google Analytics and our own detailed visit counter run only if you allow them; with “Necessary only” we add just an anonymous “+1”. The site works the same whatever you choose.', ayrinti: 'What each choice means', body: 'We count visits without cookies and without writing anything to your device; only daily totals are kept. Optional Google Analytics helps us understand which tools are useful. If you choose “Necessary only”, analytics stops and only anonymous numbers are added: that a page was opened and for how long. No code is made for you and nothing links your pages together. Advertising is currently disabled. You can change your analytics choice at any time.',
    necessary: 'Necessary only', stats: 'Allow analytics', settings: 'Cookie settings', close: 'Close',
    heading: 'Optional technologies', analytics: 'Analytics: page and feature usage measurements, approximate city. Calculator inputs and files are not collected.', save: 'Save choices',
    basic: 'Visit totals: pages and tools opened, active time, device class, country and the site you came from are added to daily totals. To tell one visit from another and people from bots, our server turns your IP address and browser type into a temporary code that is deleted the next day; the IP address itself is not saved. Nothing is stored on your device. If you untick this, no code is made and only an anonymous “+1” is added for each page.',
    countBtn: 'Allow visit counting only', countBody: ' Our own visit counter has a separate permission.',
    count: 'Visit counting: the page you open and the time you spend are added to totals only. Your tab keeps a temporary random number and your browser keeps the day of your last visit. Location, device, name and email are not recorded. Your IP address reaches Cloudflare, which runs the counter, when you connect.'
  } : {
    title: 'Gizlilik tercihin', kisa: 'Ziyaretleri çerezsiz, günlük toplam olarak sayarız. Google Analytics ve ayrıntılı ziyaret sayacımız yalnızca izin verirsen çalışır; “Yalnızca gerekli” dersen yalnızca isimsiz “+1” ekleriz. Hangisini seçersen seç site aynı çalışır.', ayrinti: 'Seçenekler ne anlama geliyor?', body: 'Ziyaretleri çerez kullanmadan ve cihazına bir şey yazmadan sayarız; yalnızca günlük toplamlar kalır. İsteğe bağlı Google Analytics, hangi araçların yararlı olduğunu anlamamıza yardımcı olur. “Yalnızca gerekli” dersen analitik durur; yalnızca bir sayfanın açıldığı ve ne kadar açık kaldığı isimsiz sayılara eklenir. Senin için kod üretilmez, açtığın sayfalar birbirine bağlanmaz. Reklamlar şu anda etkin değil. Analitik tercihini istediğin zaman değiştirebilirsin.',
    necessary: 'Yalnızca gerekli', stats: 'Analitiğe izin ver', settings: 'Çerez ayarları', close: 'Kapat',
    heading: 'İsteğe bağlı teknolojiler', analytics: 'Analitik: sayfa ve özellik kullanım ölçümleri, yaklaşık şehir. Hesaplama girdileri ve dosyalar toplanmaz.', save: 'Tercihleri kaydet',
    basic: 'Ziyaret toplamları: açılan sayfa ve araçlar, etkin süre, cihaz türü, ülke ve geldiğin site günlük toplamlara eklenir. Bir ziyareti diğerinden, insanı bottan ayırabilmek için sunucumuz IP adresin ile tarayıcı türünden ertesi gün silinen geçici bir kod üretir; IP adresinin kendisi kaydedilmez. Cihazına hiçbir şey yazılmaz. İşareti kaldırırsan kod üretilmez; açtığın her sayfa için yalnızca isimsiz “+1” eklenir.',
    countBtn: 'Yalnızca ziyaret sayımına izin ver', countBody: ' Kendi ziyaret sayacımızın izni bundan ayrıdır.',
    count: 'Ziyaret sayımı: açtığın sayfa ve sitede geçirdiğin süre yalnızca toplam sayılara eklenir. Sekmende geçici rastgele bir numara, tarayıcında son ziyaret günün tutulur. Konum, cihaz, ad ve e-posta kaydedilmez. IP adresin bağlantı sırasında sayacın çalıştığı Cloudflare’e ulaşır.'
  };

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function(){ window.dataLayer.push(arguments); };
  window.gtag('consent', 'default', {analytics_storage:'denied', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied', functionality_storage:'granted', security_storage:'granted'});

  const uiStyle = document.createElement('style');
  uiStyle.textContent = '.kv-consent-tab.kv-tab-foot{position:static!important;display:inline-flex;align-items:center;min-height:44px;margin:14px 0 0;box-shadow:none!important;transform:none!important}.kv-consent[hidden]{display:none!important}.kv-consent-card h3{color:var(--t-ink,#F4F2EA)!important}.kv-consent.ilk{background:none!important;inset:auto 0 0!important;padding:12px!important;pointer-events:none}.kv-consent.ilk .kv-consent-card{pointer-events:auto;width:min(100%,680px);padding:16px 18px;max-height:70vh;overflow:auto;font-size:14.5px}.kv-consent.ilk h2{font-size:18px!important;margin:0 36px 4px 0!important}.kv-consent.ilk p,.kv-consent.ilk details{margin:0 0 12px!important}.kv-consent.ilk summary{cursor:pointer;font-weight:700;padding:4px 0}.kv-consent.ilk .kv-button{flex:1 1 auto;padding:10px 12px!important;min-height:44px}.kv-consent{position:fixed;z-index:10000;inset:0;background:rgba(5,7,14,.72);display:grid;place-items:end center;padding:18px}.kv-consent-card{position:relative;width:min(100%,740px);padding:26px;background:#131A2B;color:#F4F2EA;border:1px solid rgba(244,242,234,.10);border-radius:20px;box-shadow:0 20px 70px rgba(0,0,0,.55);font:500 15px/1.55 system-ui,sans-serif}.kv-consent-card h2,.kv-consent-card h3{margin:0 36px 8px 0;color:#F4F2EA}.kv-consent-card p{margin:0 0 18px;color:#B9BFD6}.kv-consent-card a{color:#E8A93C;font-weight:700}.kv-actions{display:flex;flex-wrap:wrap;gap:9px}.kv-button{border:1px solid rgba(244,242,234,.10);border-radius:11px;padding:11px 15px;background:#1B2338;color:#F4F2EA;font:700 14px system-ui,sans-serif;cursor:pointer}.kv-button:hover{border-color:#E8A93C}.kv-button.kv-primary{background:#E8A93C;color:#0A0E1A;border-color:#E8A93C}.kv-close{position:absolute;right:16px;top:14px;border:0;background:transparent;color:#B9BFD6;font-size:26px;cursor:pointer}.kv-consent-settings{display:grid;gap:12px;margin:10px 0 18px}.kv-consent-settings label{display:flex;gap:8px;align-items:flex-start;color:#F4F2EA}.kv-consent-settings input{accent-color:#E8A93C;margin-top:5px}.kv-consent-tab{position:fixed;z-index:9999;bottom:14px;left:14px;border:1px solid rgba(244,242,234,.10);border-radius:999px;padding:9px 13px;background:#131A2B;color:#F4F2EA;box-shadow:0 5px 18px rgba(0,0,0,.4);font:700 12px system-ui,sans-serif;cursor:pointer}@media(max-width:600px){.kv-consent{padding:8px}.kv-consent-card{padding:22px 16px;border-radius:16px}.kv-actions{display:grid}.kv-button{width:100%}}';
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

  /* Sayım izni ayrı anahtarda durur. Okunamıyorsa, yazılamıyorsa ya da başka bir metin sürümüne aitse izin yok sayılır. */
  function sayimIzni() { if (!SAYIM_ACIK) return false; try { const c = JSON.parse(localStorage.getItem(SAYIM_KEY)); return !!c && c.ok === true && c.metin === SAYIM_METIN; } catch (_) { return false; } }
  function sayimKaydet(ok) {
    try {
      if (ok) localStorage.setItem(SAYIM_KEY, JSON.stringify({ok:true, metin:SAYIM_METIN, savedAt:new Date().toISOString()}));
      else if (SAYIM_ACIK) localStorage.setItem(SAYIM_KEY, JSON.stringify({ok:false, metin:SAYIM_METIN, savedAt:new Date().toISOString()}));
      else localStorage.removeItem(SAYIM_KEY);
    } catch (_) { try { localStorage.removeItem(SAYIM_KEY); } catch (_) {} }
    document.dispatchEvent(new CustomEvent('kv-sayim'));
  }
  /* Temel istatistik (çerezsiz toplam sayılar) izin gerektirmez ama reddeden için geçici kod da üretilmez: yalnızca isimsiz adet gider (isimsiz). */
  function temelAcik() { try { const c = JSON.parse(localStorage.getItem(KEY)); if (!c) return true; return typeof c.temel === 'boolean' ? c.temel : !!c.analytics || sayimIzni(); } catch (_) { return false; } }
  /* İsimsiz adet, yalnızca bunu anlatan metni (4. sürüm) görenlerde gider. Eski metinle "sayılmazsın" denenler yeni metni görene kadar hiç sayılmaz. */
  function isimsiz() { try { const c = JSON.parse(localStorage.getItem(KEY)); return !c || c.metin >= 4; } catch (_) { return false; } }
  window.kvSayim = {izin: sayimIzni, temel: temelAcik, isimsiz: isimsiz, KEY: SAYIM_KEY};

  function openPanel(saved) {
    let wrap = document.getElementById('kv-consent');
    if (!wrap) {
      wrap = document.createElement('section'); wrap.id = 'kv-consent'; wrap.className = 'kv-consent';
      wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-labelledby', 'kv-consent-title');
      document.body.appendChild(wrap);
    }
    /* İlk soru sayfayı kapatmaz: seçim yapmadan da site kullanılır. Ayarlar kullanıcı açtığında pencere olarak gelir. */
    wrap.classList.toggle('ilk', !saved); if (saved) wrap.setAttribute('aria-modal', 'true'); else wrap.removeAttribute('aria-modal');
    const panel = saved ? `<div class="kv-consent-settings"><h3>${copy.heading}</h3><label><input id="kv-basic" type="checkbox"> ${copy.basic}</label><label><input id="kv-analytics" type="checkbox"> ${copy.analytics}</label>${SAYIM_ACIK?`<label><input id="kv-count" type="checkbox"> ${copy.count}</label>`:''}<button class="kv-button kv-primary" id="kv-save">${copy.save}</button></div>` : '';
    wrap.innerHTML = `<div class="kv-consent-card"><button class="kv-close" id="kv-close" aria-label="${copy.close}">×</button><h2 id="kv-consent-title">${copy.title}</h2>${saved?`<p>${copy.body}`:`<p>${copy.kisa}</p><details><summary>${copy.ayrinti}</summary>${copy.body}${SAYIM_ACIK?copy.countBody+' '+copy.count:''}</details><p>`} <a href="${en?'/en/privacy-policy/':'/gizlilik-politikasi/'}">${en?'Privacy policy':'Gizlilik Politikası'}</a></p>${panel}<div class="kv-actions">${saved?'':`<button class="kv-button" id="kv-necessary">${copy.necessary}</button>${SAYIM_ACIK?`<button class="kv-button" id="kv-count-only">${copy.countBtn}</button>`:''}<button class="kv-button kv-primary" id="kv-stats">${copy.stats}</button>`}</div></div>`;
    wrap.hidden = false;
    if (saved) {
      let current = {}; try { current = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) {}
      wrap.querySelector('#kv-analytics').checked = !!current.analytics; wrap.querySelector('#kv-basic').checked = temelAcik();
      const say = wrap.querySelector('#kv-count'); if (say) say.checked = sayimIzni();
      wrap.querySelector('#kv-save').onclick = () => { const ok = !!say && say.checked; save({analytics:wrap.querySelector('#kv-analytics').checked, temel:wrap.querySelector('#kv-basic').checked}); sayimKaydet(ok); };
    } else {
      wrap.querySelector('#kv-necessary').onclick = () => { save({analytics:false, temel:false}); sayimKaydet(false); };
      const only = wrap.querySelector('#kv-count-only'); if (only) only.onclick = () => { save({analytics:false, temel:true}); sayimKaydet(true); };
      wrap.querySelector('#kv-stats').onclick = () => { save({analytics:true, temel:true}); sayimKaydet(false); };
    }
    wrap.querySelector('#kv-close').onclick = () => { wrap.hidden = true; if (!saved) { try { sessionStorage.setItem('kv_onay_kapandi', '1'); } catch (_) {} openTab(); } };
  }
  /* metin: kullanıcının gördüğü izin metninin sürümü. 2 = ziyaret sayacını da anlatan metin, 3 = çerezsiz toplamlar, 4 = reddedende isimsiz adet. */
  function save(choice) { try { localStorage.setItem(KEY, JSON.stringify({...choice, metin:4, savedAt:new Date().toISOString()})); } catch (_) {} apply(choice); openTab(); document.getElementById('kv-consent').hidden = true; }
  function openTab() {
    let tab = document.getElementById('kv-consent-tab'); if (!tab) { tab = document.createElement('button'); tab.id = 'kv-consent-tab'; tab.className = 'kv-consent-tab'; tab.textContent = copy.settings; tab.onclick = () => openPanel(true); const ft = document.querySelector('footer .copy'); if (ft) { tab.classList.add('kv-tab-foot'); ft.insertAdjacentElement('afterend', tab); } else document.body.appendChild(tab); }
  }
  let saved; try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (_) {}
  const sinyal = navigator.globalPrivacyControl || navigator.doNotTrack === '1', yenile = !!saved && !(saved.metin >= 4) && (!temelAcik() || sinyal);
  if (saved) apply(saved);
  if (saved && !yenile) openTab(); else { let kapandi = false; try { kapandi = sessionStorage.getItem('kv_onay_kapandi') === '1'; } catch (_) {} if (kapandi) openTab(); else openPanel(false); }
})();
