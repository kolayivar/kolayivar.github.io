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
async function chooseFirst(q){status.textContent=tx('Şehir aranıyor…','Searching cities…');try{const found=await searchLocations(q);if(!found.length){status.innerHTML=`<span class="wx-error">${tx('Bu şehir bulunamadı. Adını kontrol edip yeniden dene.','City not found. Check the spelling and try again.')}</span>`;return}await loadWeather(found[0])}catch(e){status.innerHTML=`<span class="wx-error">${safe(e.message||tx('Şehir araması başarısız oldu. Lütfen yeniden dene.','City search failed. Please try again.'))}</span>`}}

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
    status.textContent=tx(`${placeName(p)} için son tahmin`,`Latest forecast for ${placeName(p)}`);
  }catch(e){
    status.innerHTML=`<span class="wx-error">${safe(e.message||tx('Tahmin alınamadı. İnternet bağlantını kontrol edip yeniden dene.','Could not load the forecast. Check your connection and try again.'))}</span>`;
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
form.addEventListener('submit',e=>{e.preventDefault();const q=city.value.trim();if(!q)return;chooseFirst(q)});
const qCity=new URLSearchParams(location.search).get('sehir')||new URLSearchParams(location.search).get('city');
chooseFirst(qCity||(en?'London':'İstanbul'));
})();
