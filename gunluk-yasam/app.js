(() => {
  'use strict';
  const KEY = 'kv-daily-life-v1';
  const $ = id => document.getElementById(id);
  const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Istanbul' }).format(new Date());
  const dateLabel = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'full', timeZone: 'Europe/Istanbul' }).format(new Date());
  const money = value => Number(value || 0).toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' });
  const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const initial = () => ({ date: today(), habits: [{ id: 1, name: 'Biraz hareket et' }, { id: 2, name: 'Kısa bir mola ver' }, { id: 3, name: 'Günün bir işini tamamla' }, { id: 4, name: 'Sevdiğin biriyle konuş' }, { id: 5, name: 'Biraz oku' }], habitDone: [], water: 0, waterGoal: 8, expenses: [], shopping: [], meals: {}, reading: [], readingDone: false, mood: '', moodNote: '', gratitude: ['', '', ''], reflection: '', breathDone: false });
  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      const base = saved && typeof saved === 'object' ? { ...initial(), ...saved } : initial();
      if (base.date !== today()) { base.date = today(); base.habitDone = []; base.water = 0; base.expenses = []; base.reading = []; base.readingDone = false; base.mood = ''; base.moodNote = ''; base.gratitude = ['', '', '']; base.reflection = ''; base.breathDone = false; }
      if (!Array.isArray(base.habits)) base.habits = initial().habits;
      if (!Array.isArray(base.habitDone)) base.habitDone = [];
      if (!Array.isArray(base.expenses)) base.expenses = [];
      if (!Array.isArray(base.shopping)) base.shopping = [];
      if (!Array.isArray(base.reading)) base.reading = [];
      if (!base.meals || typeof base.meals !== 'object') base.meals = {};
      if (!Array.isArray(base.gratitude)) base.gratitude = ['', '', ''];
      return base;
    } catch (_) { return initial(); }
  }
  let state = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) { /* Private mode or full storage: keep the current page usable. */ } updateProgress(); };
  $('life-date').textContent = dateLabel;

  function isDone(id) { return state.habitDone.includes(id); }
  function renderHabits() {
    $('habit-list').innerHTML = state.habits.map(h => `<li class="habit-row ${isDone(h.id) ? 'is-done' : ''}"><input class="habit-check" type="checkbox" data-habit="${esc(h.id)}" aria-label="${esc(h.name)} tamamlandı" ${isDone(h.id) ? 'checked' : ''}><span class="habit-name">${esc(h.name)}</span><button class="delete-button" data-delete-habit="${esc(h.id)}" type="button" aria-label="${esc(h.name)} alışkanlığını sil">Sil</button></li>`).join('');
    $('habit-empty').hidden = state.habits.length > 0;
    $('habit-count').textContent = `${state.habitDone.filter(id => state.habits.some(h => h.id === id)).length} / ${state.habits.length}`;
  }
  $('habit-form').addEventListener('submit', event => { event.preventDefault(); const name = $('habit-input').value.trim(); if (!name || state.habits.length >= 12) return; state.habits.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, name }); $('habit-input').value = ''; renderHabits(); save(); });
  $('habit-list').addEventListener('change', event => { const box = event.target.closest('[data-habit]'); if (!box) return; const id = state.habits.find(h => String(h.id) === box.dataset.habit)?.id; if (id === undefined) return; state.habitDone = box.checked ? [...new Set([...state.habitDone, id])] : state.habitDone.filter(x => x !== id); renderHabits(); save(); });
  $('habit-list').addEventListener('click', event => { const button = event.target.closest('[data-delete-habit]'); if (!button) return; const id = state.habits.find(h => String(h.id) === button.dataset.deleteHabit)?.id; state.habits = state.habits.filter(h => h.id !== id); state.habitDone = state.habitDone.filter(x => x !== id); renderHabits(); save(); });

  function renderWater() {
    const count = Math.max(0, Math.min(30, Number(state.water) || 0)), goal = Math.max(1, Math.min(30, Number(state.waterGoal) || 8));
    $('water-count').textContent = `${count} / ${goal} bardak`;
    $('water-goal').value = goal;
    $('water-glasses').innerHTML = Array.from({ length: goal }, (_, i) => `<span class="water-glass ${i < count ? 'filled' : ''}" aria-label="${i < count ? 'İçildi' : 'İçilmedi'}">${i < count ? '✓' : '·'}</span>`).join('');
    $('water-message').textContent = count >= goal ? 'Kendi belirlediğin günlük hedefe ulaştın.' : count ? `Hedefine ${goal - count} bardak kaldı.` : 'İçtiğin her bardağı + düğmesiyle ekleyebilirsin.';
  }
  $('water-goal').addEventListener('change', () => { state.waterGoal = Math.max(1, Math.min(30, Number($('water-goal').value) || 8)); renderWater(); save(); });
  $('water-plus').addEventListener('click', () => { state.water = Math.min(30, Number(state.water || 0) + 1); renderWater(); save(); });
  $('water-minus').addEventListener('click', () => { state.water = Math.max(0, Number(state.water || 0) - 1); renderWater(); save(); });

  function renderExpenses() {
    const total = state.expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
    $('expense-total').textContent = money(total);
    $('expense-list').innerHTML = [...state.expenses].reverse().map(e => `<li class="simple-row"><div class="row-copy"><div class="row-title">${esc(e.name)}</div><div class="row-subtitle">${esc(e.category)}</div></div><span class="row-amount">${money(e.amount)}</span><button class="delete-button" type="button" data-remove-expense="${esc(e.id)}" aria-label="${esc(e.name)} harcamasını sil">Sil</button></li>`).join('');
    $('expense-empty').hidden = state.expenses.length > 0;
  }
  $('expense-form').addEventListener('submit', event => { event.preventDefault(); const name = $('expense-name').value.trim(), amount = Number($('expense-amount').value); if (!name || !Number.isFinite(amount) || amount <= 0) return; state.expenses.push({ id: `${Date.now()}-${Math.random()}`, name, amount: Math.round(amount * 100) / 100, category: $('expense-category').value }); $('expense-name').value = ''; $('expense-amount').value = ''; renderExpenses(); save(); });
  $('expense-list').addEventListener('click', event => { const button = event.target.closest('[data-remove-expense]'); if (!button) return; state.expenses = state.expenses.filter(e => String(e.id) !== button.dataset.removeExpense); renderExpenses(); save(); });

  function renderShopping() {
    $('shopping-list').innerHTML = state.shopping.map(item => `<li class="habit-row ${item.done ? 'is-done' : ''}"><input class="habit-check" type="checkbox" data-shopping-check="${esc(item.id)}" aria-label="${esc(item.name)} alındı" ${item.done ? 'checked' : ''}><span class="habit-name">${esc(item.name)}</span><button class="delete-button" type="button" data-remove-shopping="${esc(item.id)}" aria-label="${esc(item.name)} ürününü sil">Sil</button></li>`).join('');
    $('shopping-count').textContent = `${state.shopping.filter(x => !x.done).length} ürün kaldı`;
    $('shopping-empty').hidden = state.shopping.length > 0;
  }
  $('shopping-form').addEventListener('submit', event => { event.preventDefault(); const name = $('shopping-input').value.trim(); if (!name || state.shopping.length >= 100) return; state.shopping.push({ id: `${Date.now()}-${Math.random()}`, name, done: false }); $('shopping-input').value = ''; renderShopping(); save(); });
  $('shopping-list').addEventListener('change', event => { const box = event.target.closest('[data-shopping-check]'); if (!box) return; const item = state.shopping.find(x => String(x.id) === box.dataset.shoppingCheck); if (item) item.done = box.checked; renderShopping(); save(); });
  $('shopping-list').addEventListener('click', event => { const button = event.target.closest('[data-remove-shopping]'); if (!button) return; state.shopping = state.shopping.filter(x => String(x.id) !== button.dataset.removeShopping); renderShopping(); save(); });
  $('shopping-clear').addEventListener('click', () => { state.shopping = state.shopping.filter(x => !x.done); renderShopping(); save(); });

  const week = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
  const mealKey = () => { const d = new Date(); const localDay = new Date(d.toLocaleString('en-US', { timeZone: 'Europe/Istanbul' })); localDay.setDate(localDay.getDate() - ((localDay.getDay() + 6) % 7)); return `${localDay.getFullYear()}-${String(localDay.getMonth() + 1).padStart(2, '0')}-${String(localDay.getDate()).padStart(2, '0')}`; };
  function renderMeals() {
    const values = state.meals[mealKey()] || Array(7).fill('');
    $('meal-grid').innerHTML = week.map((day, i) => `<label class="meal-row"><strong>${day}</strong><textarea data-meal="${i}" maxlength="180" rows="2" placeholder="Kahvaltı · öğle · akşam">${esc(values[i] || '')}</textarea></label>`).join('');
  }
  $('meal-save').addEventListener('click', () => { state.meals[mealKey()] = [...$('meal-grid').querySelectorAll('[data-meal]')].map(el => el.value.trim()); save(); $('meal-saved').textContent = 'Bu haftanın öğün notları kaydedildi.'; setTimeout(() => { $('meal-saved').textContent = ''; }, 2200); });

  function renderReading() {
    const total = state.reading.reduce((sum, x) => sum + Number(x.pages || 0), 0);
    $('reading-total').textContent = `Bugün ${total} sayfa`;
    $('reading-list').innerHTML = [...state.reading].reverse().map(x => `<li class="simple-row"><div class="row-copy"><div class="row-title">${esc(x.book)}</div><div class="row-subtitle">${esc(x.time)}</div></div><span class="row-amount">${esc(x.pages)} sayfa</span><button class="delete-button" type="button" data-remove-reading="${esc(x.id)}" aria-label="${esc(x.book)} okuma kaydını sil">Sil</button></li>`).join('');
    $('reading-empty').hidden = state.reading.length > 0;
  }
  $('reading-form').addEventListener('submit', event => { event.preventDefault(); const book = $('reading-book').value.trim(), pages = Number($('reading-pages').value); if (!book || !Number.isInteger(pages) || pages < 1) return; state.reading.push({ id: `${Date.now()}-${Math.random()}`, book, pages, time: new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' }).format(new Date()) }); $('reading-book').value = ''; $('reading-pages').value = ''; renderReading(); save(); });
  $('reading-list').addEventListener('click', event => { const button = event.target.closest('[data-remove-reading]'); if (!button) return; state.reading = state.reading.filter(x => String(x.id) !== button.dataset.removeReading); renderReading(); save(); });
  let readingInterval = 0, readingLeft = 1500;
  function drawReadClock() { $('reading-clock').textContent = `${String(Math.floor(readingLeft / 60)).padStart(2, '0')}:${String(readingLeft % 60).padStart(2, '0')}`; }
  $('reading-minutes').addEventListener('change', () => { if (readingInterval) return; readingLeft = Number($('reading-minutes').value) * 60; drawReadClock(); });
  $('reading-start').addEventListener('click', () => { if (readingInterval) return; readingLeft = Number($('reading-minutes').value) * 60; drawReadClock(); $('reading-start').disabled = true; $('reading-stop').disabled = false; readingInterval = setInterval(() => { readingLeft -= 1; drawReadClock(); if (readingLeft <= 0) { clearInterval(readingInterval); readingInterval = 0; state.readingDone = true; $('reading-start').disabled = false; $('reading-stop').disabled = true; $('reading-clock').textContent = 'Bitti!'; save(); } }, 1000); });
  $('reading-stop').addEventListener('click', () => { clearInterval(readingInterval); readingInterval = 0; readingLeft = Number($('reading-minutes').value) * 60; drawReadClock(); $('reading-start').disabled = false; $('reading-stop').disabled = true; });

  function renderMood() { document.querySelectorAll('[data-mood]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mood === state.mood))); $('mood-status').textContent = state.mood ? `${state.mood} seçildi` : 'Henüz seçilmedi'; $('mood-note').value = state.moodNote || ''; }
  document.querySelector('.mood-options').addEventListener('click', event => { const button = event.target.closest('[data-mood]'); if (!button) return; state.mood = button.dataset.mood; renderMood(); $('mood-saved').textContent = 'Seçimin bu cihazda saklandı.'; save(); setTimeout(() => { $('mood-saved').textContent = ''; }, 2000); });
  $('mood-note').addEventListener('input', () => { state.moodNote = $('mood-note').value.slice(0, 240); save(); });
  function renderGratitude() { document.querySelectorAll('[data-gratitude]').forEach((input, i) => { input.value = state.gratitude[i] || ''; }); $('gratitude-count').textContent = `${state.gratitude.filter(x => String(x).trim()).length} / 3`; }
  document.querySelectorAll('[data-gratitude]').forEach(input => input.addEventListener('input', () => { state.gratitude[Number(input.dataset.gratitude)] = input.value.slice(0, 120); $('gratitude-count').textContent = `${state.gratitude.filter(x => String(x).trim()).length} / 3`; save(); $('gratitude-saved').textContent = 'Notun cihazında saklandı.'; }));

  $('reflection-note').value = state.reflection || '';
  $('reflection-note').addEventListener('input', () => { state.reflection = $('reflection-note').value.slice(0, 500); $('reflection-status').textContent = state.reflection ? 'Kaydedildi' : 'İsteğe bağlı'; save(); $('reflection-saved').textContent = 'Notun bu cihazda saklandı.'; });

  let breathInterval = 0, breathLeft = 60, breathPhase = 0;
  const phase = () => { const schedule = [{ label: 'Nefes al', duration: 4, cls: 'breathe-in' }, { label: 'Bekle', duration: 2, cls: 'breathe-in' }, { label: 'Nefes ver', duration: 6, cls: 'breathe-out' }]; return schedule[breathPhase % schedule.length]; };
  function drawBreath() { $('breath-timer').textContent = `${String(Math.floor(breathLeft / 60)).padStart(2, '0')}:${String(breathLeft % 60).padStart(2, '0')}`; }
  $('breath-start').addEventListener('click', () => { if (breathInterval) return; breathLeft = 60; breathPhase = 0; $('breath-start').disabled = true; $('breath-stop').disabled = false; const apply = () => { const p = phase(); $('breath-instruction').textContent = p.label; $('breath-orb').classList.remove('breathe-in', 'breathe-out'); $('breath-orb').classList.add(p.cls); breathPhase++; }; apply(); let phaseCounter = 0; breathInterval = setInterval(() => { breathLeft--; phaseCounter++; drawBreath(); if (phaseCounter >= phase().duration) { phaseCounter = 0; apply(); } if (breathLeft <= 0) stopBreath(true); }, 1000); });
  function stopBreath(finished = false) { clearInterval(breathInterval); breathInterval = 0; $('breath-orb').classList.remove('breathe-in', 'breathe-out'); $('breath-instruction').textContent = finished ? 'Mola tamamlandı' : 'Hazır olduğunda başlat'; $('breath-start').disabled = false; $('breath-stop').disabled = true; if (finished) { breathLeft = 0; state.breathDone = true; save(); } drawBreath(); }
  $('breath-stop').addEventListener('click', () => stopBreath());

  function updateProgress() {
    const completed = [state.habits.some(h => state.habitDone.includes(h.id)), Number(state.water) > 0, state.expenses.length > 0, state.shopping.length > 0, Boolean((state.meals[mealKey()] || []).some(x => x)), state.reading.length > 0 || state.readingDone, Boolean(state.mood), Boolean(state.gratitude.some(x => String(x).trim())), state.breathDone, Boolean(state.reflection.trim())].filter(Boolean).length;
    const percentage = completed * 10;
    $('progress-count').textContent = `${completed} / 10 tamamlandı`;
    $('progress-label').textContent = completed === 10 ? 'Bugünün panosu tamamlandı ✨' : completed ? 'Güzel gidiyorsun' : 'Bugünün başlangıcı';
    $('progress-bar').style.width = `${percentage}%`;
    document.querySelector('.progress-track').setAttribute('aria-valuenow', String(completed));
    $('progress-note').textContent = completed === 10 ? 'Bugün için kendine ayırdığın zamanı tamamladın.' : 'Bu gösterge sadece kişisel bir hatırlatmadır; hiçbir hedefi tamamlamak zorunda değilsin.';
  }
  $('habit-list').setAttribute('aria-live', 'polite');
  renderHabits(); renderWater(); renderExpenses(); renderShopping(); renderMeals(); renderReading(); renderMood(); renderGratitude(); drawReadClock(); drawBreath(); updateProgress();
})();
