(()=>{'use strict';
// Hava durumu verisi: MET Norway Locationforecast 2.0 (api.met.no) — ücretsiz,
// anahtarsız, ticari kullanıma açık (CC BY 4.0, atıf şartıyla). Şehir arama
// (geocoding): OpenStreetMap Nominatim — ücretsiz, anahtarsız, atıf şartıyla.
// Daha önce kullanılan Open-Meteo'nun ücretsiz katmanı reklam gösteren/abonelikli
// siteler için "ticari kullanım" sayıldığından ve bunu yasakladığından kaldırıldı.
const $=s=>document.querySelector(s),form=$('#weather-form'),city=$('#city'),status=$('#weather-status'),result=$('#weather-result'),suggestions=$('#suggestions'),en=document.documentElement.lang==='en';let locations=[],controller=null;
const tx=(tr,eng)=>en?eng:tr;const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// MET Norway symbol_code -> [TR etiket, EN etiket, emoji]
const SYM={
  clearsky:['Açık','Clear','☀️'],fair:['Az bulutlu','Fair','🌤️'],partlycloudy:['Parçalı bulutlu','Partly cloudy','⛅'],
  cloudy:['Kapalı','Cloudy','☁️'],fog:['Sisli','Fog','🌫️'],
  lightrain:['Hafif yağmur','Light rain','🌦️'],rain:['Yağmur','Rain','🌧️'],heavyrain:['Kuvvetli yağmur','Heavy rain','🌧️'],
  lightrainshowers:['Hafif sağanak','Light showers','🌦️'],rainshowers:['Sağanak','Showers','🌧️'],heavyrainshowers:['Kuvvetli sağanak','Heavy showers','⛈️'],
  lightsleet:['Hafif sulu kar','Light sleet','🌨️'],sleet:['Sulu kar','Sleet','🌨️'],heavysleet:['Kuvvetli sulu kar','Heavy sleet','🌨️'],
  lightsnow:['Hafif kar','Light snow','🌨️'],snow:['Kar','Snow','❄️'],heavysnow:['Kuvvetli kar','Heavy snow','❄️'],
  lightsnowshowers:['Hafif kar sağanağı','Light snow showers','🌨️'],snowshowers:['Kar sağanağı','Snow showers','❄️'],heavysnowshowers:['Kuvvetli kar sağanağı','Heavy snow showers','❄️'],
  rainandthunder:['Gök gürültülü yağmur','Rain and thunder','⛈️'],heavyrainandthunder:['Gök gürültülü kuvvetli yağmur','Heavy rain and thunder','⛈️'],
  sleetandthunder:['Gök gürültülü sulu kar','Sleet and thunder','⛈️'],snowandthunder:['Gök gürültülü kar','Snow and thunder','⛈️'],
};
function symbolInfo(code){if(!code)return[tx('Değişken','Variable'),'🌡️'];const base=code.replace(/_(day|night|polartwilight)$/,'');const m=SYM[base];if(!m)return[tx('Değişken','Variable'),'🌡️'];return[en?m[1]:m[0],m[2]]}

async function searchLocations(q){
  if(q.trim().length<2){suggestions.innerHTML='';return[]}
  const u=new URL('https://nominatim.openstreetmap.org/search');
  u.search=new URLSearchParams({q,format:'jsonv2',addressdetails:'1','accept-language':en?'en':'tr',limit:'7'});
  const r=await fetch(u,{signal:controller?.signal,headers:{'Accept':'application/json'}});
  if(!r.ok)throw Error(tx('Şehir araması şu anda yanıt vermiyor.','City search is temporarily unavailable.'));
  const arr=await r.json();
  return arr.map(it=>({name:it.name||(it.display_name||'').split(',')[0],admin1:it.address&&(it.address.state||it.address.province||it.address.region)||'',country:it.address&&it.address.country||'',latitude:parseFloat(it.lat),longitude:parseFloat(it.lon)}));
}
function placeName(p){return[p.name,p.admin1,p.country].filter((v,i,a)=>v&&a.indexOf(v)===i).join(', ')}
async function chooseFirst(q){status.textContent=tx('Şehir aranıyor…','Searching cities…');try{const found=await searchLocations(q);if(!found.length){status.innerHTML=`<span class="wx-error">${tx('Bu şehir bulunamadı. Adını kontrol edip yeniden dene.','City not found. Check the spelling and try again.')}</span>`;return}await loadWeather(found[0])}catch(e){status.innerHTML=`<span class="wx-error">${safe((!(e instanceof TypeError)&&e.name!=="AbortError"&&e.message)||tx('Şehir araması başarısız oldu. Lütfen yeniden dene.','City search failed. Please try again.'))}</span>`}}

async function loadWeather(p){
  suggestions.innerHTML='';city.value=placeName(p);
  status.textContent=tx(`${placeName(p)} için tahmin yükleniyor…`,`Loading forecast for ${placeName(p)}…`);
  result.hidden=true;
  const u=new URL('https://api.met.no/weatherapi/locationforecast/2.0/compact');
  u.search=new URLSearchParams({lat:p.latitude.toFixed(4),lon:p.longitude.toFixed(4)});
  try{
    const r=await fetch(u);
    if(!r.ok)throw Error(tx('Tahmin servisi yanıt vermedi.','The forecast service did not respond.'));
    const d=await r.json();
    const up=Date.parse(d.properties&&d.properties.meta&&d.properties.meta.updated_at);
    if(!(Date.now()-up<9*36e5))throw Error(tx('Bu konum için güncel tahmin bulunamadı.','No current forecast is available for this location.'));
    const ts=((d.properties&&d.properties.timeseries)||[]).filter(e=>Date.parse(e.time)>Date.now()-36e5);
    last={p,t:Date.now()};
    if(!ts||!ts.length)throw Error(tx('Bu konum için tahmin bulunamadı.','No forecast is available for this location.'));
    // "Son kontrol" (bu tarayıcının MET Norway'den veriyi az önce ne zaman
    // aldığı) ile tahmin satırlarının kendi geçerlilik saatini (wx-time,
    // wx-hour) karıştırmamak için ayrı tutuyoruz: biri "ne zaman kontrol
    // ettik", diğeri "bu tahmin hangi saat için".
    const checkedAt=new Date();
    render(p,ts,checkedAt);
    if(!en&&qCity)document.title=`${p.name} Hava Durumu: Bugün, Saatlik ve 5 Günlük | Kolayı Var`;
    status.textContent=tx(`${placeName(p)} için son tahmin`,`Latest forecast for ${placeName(p)}`);
  }catch(e){
    status.innerHTML=`<span class="wx-error">${safe((!(e instanceof TypeError)&&e.name!=="AbortError"&&e.message)||tx('Tahmin alınamadı. İnternet bağlantını kontrol edip yeniden dene.','Could not load the forecast. Check your connection and try again.'))}</span>`;
  }
}

// Açık kalan sayfa: 30 dakikayı geçen tahmin kendiliğinden yenilenir.
let last=null;
const renew=()=>{if(last&&!document.hidden&&Date.now()-last.t>18e5){last.t=Date.now();loadWeather(last.p)}};
setInterval(renew,6e4);document.addEventListener('visibilitychange',renew);

function render(p,ts,checkedAt){
  const now=ts[0], nd=now.data, inst=nd.instant.details;
  const next1=nd.next_1_hours||nd.next_6_hours||{};
  const cond=symbolInfo(next1.summary&&next1.summary.symbol_code);
  // Saatlik: ilk 8 timeseries girdisi (genelde saatlik çözünürlük ilk ~48 saat)
  const hourHtml=ts.slice(1,9).map(e=>{
    const d=e.data,i=d.instant.details,n1=d.next_1_hours||d.next_6_hours||{};
    const w=symbolInfo(n1.summary&&n1.summary.symbol_code);
    const precip=n1.details&&n1.details.precipitation_amount;
    const t=new Date(e.time);
    return `<div class="wx-hour"><span>${t.toLocaleTimeString(en?'en-GB':'tr-TR',{hour:'2-digit',minute:'2-digit'})}</span><span class="wx-hour-icon" aria-label="${w[0]}">${w[1]}</span><b>${Math.round(i.air_temperature)}°</b><small>☂ ${precip!=null?precip+'mm':'—'}</small></div>`;
  }).join('');
  // Günlük: önümüzdeki 5 takvim günü için min/max ve next_6_hours sembolü
  const byDay={};
  ts.forEach(e=>{
    const t=new Date(e.time), key=t.toISOString().slice(0,10), temp=e.data.instant.details.air_temperature;
    if(!byDay[key])byDay[key]={min:temp,max:temp,symbols:[]};
    byDay[key].min=Math.min(byDay[key].min,temp);byDay[key].max=Math.max(byDay[key].max,temp);
    const n6=e.data.next_6_hours;
    if(n6&&n6.summary&&n6.summary.symbol_code)byDay[key].symbols.push(n6.summary.symbol_code);
  });
  const days=Object.keys(byDay).sort().slice(0,5);
  const dayHtml=days.map((key,i)=>{
    const d=byDay[key];const symCode=d.symbols[Math.floor(d.symbols.length/2)]||d.symbols[0];const w=symbolInfo(symCode);
    const dt=new Date(key+'T12:00:00Z');
    const label=i===0?tx('Bugün','Today'):i===1?tx('Yarın','Tomorrow'):dt.toLocaleDateString(en?'en-GB':'tr-TR',{weekday:'short',day:'numeric',month:'short'});
    return `<article class="wx-day"><b class="wx-day-name">${label}</b><span class="wx-day-icon" aria-label="${w[0]}">${w[1]}</span><span class="wx-day-condition">${w[0]}</span><div class="wx-range"><span>${Math.round(d.min)}°</span><b>${Math.round(d.max)}°</b></div></article>`;
  }).join('');
  // "Son kontrol": bu tarayıcının MET Norway'e az önce ne zaman sorduğu
  // (checkedAt) — üstteki "wx-time" (tahminin geçerli olduğu saat) ile
  // karıştırılmasın diye ayrı, açık etiketli bir satırda gösteriliyor.
  const checkedHtml=checkedAt?`<p class="wx-updated">${tx('Son kontrol','Last checked')}: ${checkedAt.toLocaleTimeString(en?'en-GB':'tr-TR',{hour:'2-digit',minute:'2-digit'})}</p>`:'';
  result.innerHTML=`<div class="wx-current"><div><div class="wx-city">${safe(placeName(p))}</div><div class="wx-condition">${cond[0]}</div><div class="wx-time">${new Date(now.time).toLocaleString(en?'en-GB':'tr-TR',{weekday:'long',hour:'2-digit',minute:'2-digit'})} ${tx('yerel saat (tahminin geçerli olduğu saat)','local time (the forecast\'s own valid time)')}</div></div><div class="wx-temp">${Math.round(inst.air_temperature)}°</div><div class="wx-metrics"><div class="wx-metric"><span>${tx('Nem','Humidity')}</span><b>${inst.relative_humidity!=null?Math.round(inst.relative_humidity):'—'}%</b></div><div class="wx-metric"><span>${tx('Rüzgâr','Wind')}</span><b>${inst.wind_speed!=null?Math.round(inst.wind_speed*3.6):'—'} ${tx('km/sa','km/h')}</b></div><div class="wx-metric"><span>${tx('Basınç','Pressure')}</span><b>${inst.air_pressure_at_sea_level!=null?Math.round(inst.air_pressure_at_sea_level):'—'} hPa</b></div></div></div><section class="wx-section"><h2>${tx('Saatlik tahmin','Hourly forecast')}</h2><div class="wx-hours">${hourHtml}</div></section><section class="wx-section"><h2>${tx('5 günlük tahmin','5-day forecast')}</h2><div class="wx-days">${dayHtml}</div></section><p class="wx-updated">${tx('Veri: MET Norway (CC BY 4.0) · Şehir arama: OpenStreetMap Nominatim · Tahminler değişebilir.','Data: MET Norway (CC BY 4.0) · City search: OpenStreetMap Nominatim · Forecasts may change.')}</p>${checkedHtml}`;
  result.hidden=false;if(window.kvTrack)window.kvTrack('weather_forecast_loaded');
}

city.addEventListener('input',()=>{clearTimeout(city._timer);if(controller)controller.abort();controller=new AbortController();city._timer=setTimeout(async()=>{try{locations=await searchLocations(city.value);suggestions.innerHTML=locations.map((p,i)=>`<button type="button" role="option" data-i="${i}">${safe(placeName(p))}</button>`).join('');suggestions.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>loadWeather(locations[Number(b.dataset.i)])))}catch(e){if(e.name!=='AbortError')suggestions.innerHTML=''}},600)});
form.addEventListener('submit',e=>{e.preventDefault();const q=city.value.trim();if(!q)return;const k=il(q);k?loadWeather(k):chooseFirst(q)});
// 81 il: koordinatlar sabit, şehir araması servisine gitmeden doğrudan tahmin açılır.
const IL='Adana,37.0,35.32|Adıyaman,37.76,38.28|Afyonkarahisar,38.76,30.54|Ağrı,39.72,43.05|Aksaray,38.37,34.03|Amasya,40.65,35.83|Ankara,39.93,32.86|Antalya,36.9,30.7|Ardahan,41.11,42.7|Artvin,41.18,41.82|Aydın,37.85,27.84|Balıkesir,39.65,27.88|Bartın,41.64,32.34|Batman,37.89,41.13|Bayburt,40.26,40.23|Bilecik,40.14,29.98|Bingöl,38.88,40.5|Bitlis,38.4,42.11|Bolu,40.74,31.61|Burdur,37.72,30.29|Bursa,40.19,29.06|Çanakkale,40.15,26.41|Çankırı,40.6,33.62|Çorum,40.55,34.95|Denizli,37.78,29.09|Diyarbakır,37.91,40.23|Düzce,40.84,31.16|Edirne,41.68,26.56|Elazığ,38.68,39.22|Erzincan,39.75,39.49|Erzurum,39.9,41.27|Eskişehir,39.78,30.52|Gaziantep,37.07,37.38|Giresun,40.91,38.39|Gümüşhane,40.46,39.48|Hakkari,37.58,43.74|Hatay,36.2,36.16|Iğdır,39.92,44.04|Isparta,37.76,30.55|İstanbul,41.01,28.98|İzmir,38.42,27.14|Kahramanmaraş,37.58,36.94|Karabük,41.2,32.63|Karaman,37.18,33.22|Kars,40.6,43.1|Kastamonu,41.38,33.78|Kayseri,38.73,35.48|Kırıkkale,39.85,33.51|Kırklareli,41.74,27.23|Kırşehir,39.15,34.16|Kilis,36.72,37.12|Kocaeli,40.77,29.92|Konya,37.87,32.48|Kütahya,39.42,29.98|Malatya,38.35,38.31|Manisa,38.61,27.43|Mardin,37.31,40.74|Mersin,36.81,34.64|Muğla,37.22,28.36|Muş,38.74,41.49|Nevşehir,38.62,34.71|Niğde,37.97,34.68|Ordu,40.98,37.88|Osmaniye,37.07,36.25|Rize,41.02,40.52|Sakarya,40.76,30.4|Samsun,41.29,36.33|Siirt,37.93,41.94|Sinop,42.03,35.15|Sivas,39.75,37.02|Şanlıurfa,37.16,38.79|Şırnak,37.52,42.46|Tekirdağ,40.98,27.51|Tokat,40.31,36.55|Trabzon,41.0,39.72|Tunceli,39.11,39.55|Uşak,38.68,29.41|Van,38.49,43.38|Yalova,40.65,29.27|Yozgat,39.82,34.81|Zonguldak,41.45,31.79'.split('|').map(x=>{const[a,b,c]=x.split(',');return{name:a,admin1:'',country:'',latitude:+b,longitude:+c}}),low=x=>x.trim().toLocaleLowerCase('tr'),il=q=>en?null:IL.find(p=>low(p.name)===low(q));
if(!en){const h=$('#wx-il');if(h){const btn=n=>`<button type="button" data-il="${n}">${n}</button>`;h.innerHTML=`<div class="wx-pop">${['İstanbul','Ankara','İzmir','Bursa','Antalya','Adana','Konya','Gaziantep','Diyarbakır','Batman'].map(btn).join('')}</div><details><summary>81 ilin tamamı</summary><div class="wx-all">${IL.map(p=>btn(p.name)).join('')}</div></details>`;
h.addEventListener('click',e=>{const b=e.target.closest('[data-il]');if(!b)return;history.replaceState(null,'','?sehir='+encodeURIComponent(b.dataset.il));loadWeather(il(b.dataset.il));$('.weather-box').scrollIntoView({block:'start'})})}}
const qCity=new URLSearchParams(location.search).get('sehir')||new URLSearchParams(location.search).get('city');
{const q=qCity||(en?'London':'İstanbul'),k=il(q);k?loadWeather(k):chooseFirst(q)}
})();
