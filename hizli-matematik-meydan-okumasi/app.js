(() => {'use strict';
const $ = s => document.querySelector(s), TZ = 'Europe/Istanbul', key = 'kv-hizli-matematik-v1';
const ROUNDS = 10, TIME_LIMIT = 8000;
let profile = { best: 0, streak: 0, last: '' }, questions = [], index = 0, score = 0, answers = [], timer = null, qStart = 0;

const dateKey = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let x = seed || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; }; }
function dayNo(d) { return Math.floor(Date.parse(d + 'T00:00:00Z') / 86400000); }

try { profile = { ...profile, ...JSON.parse(localStorage.getItem(key) || '{}') }; } catch (_) {}
$('#streak').textContent = profile.streak || 0;
$('#best').textContent = profile.best || 0;

function buildQuestion(r) {
  const opIdx = Math.floor(r() * 4);
  const ops = ['+', '-', '×', '÷'];
  const op = ops[opIdx];
  let a, b, answer;
  if (op === '+') { a = 10 + Math.floor(r() * 80); b = 10 + Math.floor(r() * 80); answer = a + b; }
  else if (op === '-') { a = 20 + Math.floor(r() * 80); b = 5 + Math.floor(r() * (a - 5)); answer = a - b; }
  else if (op === '×') { a = 2 + Math.floor(r() * 11); b = 2 + Math.floor(r() * 11); answer = a * b; }
  else { b = 2 + Math.floor(r() * 11); answer = 2 + Math.floor(r() * 11); a = b * answer; }
  const wrongSet = new Set([answer]);
  while (wrongSet.size < 4) {
    const delta = 1 + Math.floor(r() * 9);
    const sign = r() < 0.5 ? -1 : 1;
    const w = answer + sign * delta;
    if (w !== answer && w > -999) wrongSet.add(w);
  }
  const choices = [...wrongSet];
  // deterministic shuffle of choices using r()
  for (let i = choices.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [choices[i], choices[j]] = [choices[j], choices[i]]; }
  return { text: `${a} ${op} ${b} = ?`, answer, choices };
}

function prepare() {
  const day = dateKey();
  const r = rng(hash(day + '|hizli-matematik'));
  questions = Array.from({ length: ROUNDS }, () => buildQuestion(r));
  index = 0; score = 0; answers = [];
}

function clearTimer() { if (timer) { clearInterval(timer); timer = null; } }

function draw() {
  clearTimer();
  const q = questions[index];
  $('#counter').textContent = `SORU ${index + 1} / ${ROUNDS}`;
  $('#score').textContent = `${score} puan`;
  $('#bar').style.width = `${index / ROUNDS * 100}%`;
  $('#question').textContent = q.text;
  $('#timerbar').style.width = '100%';
  const box = $('#choices');
  box.innerHTML = q.choices.map((c, i) => `<button class="math-choice" data-i="${i}">${c}</button>`).join('');
  box.querySelectorAll('button').forEach(b => b.addEventListener('click', () => choose(Number(b.dataset.i))));
  qStart = Date.now();
  timer = setInterval(() => {
    const elapsed = Date.now() - qStart;
    const pct = Math.max(0, 100 - (elapsed / TIME_LIMIT) * 100);
    $('#timerbar').style.width = pct + '%';
    if (elapsed >= TIME_LIMIT) { choose(-1); }
  }, 60);
}

function pointsFor(elapsedMs) {
  const frac = Math.max(0, Math.min(1, elapsedMs / TIME_LIMIT));
  return Math.round(100 - frac * 80); // 100 at 0ms, 20 at TIME_LIMIT
}

function choose(n) {
  if (answers[index] !== undefined) return;
  clearTimer();
  const q = questions[index], elapsed = Date.now() - qStart;
  const correctIdx = q.choices.indexOf(q.answer);
  const right = n === correctIdx;
  const pts = right ? pointsFor(elapsed) : 0;
  answers[index] = { chosen: n, right, pts };
  score += pts;
  const buttons = [...$('#choices').querySelectorAll('button')];
  buttons.forEach((b, i) => {
    b.disabled = true;
    if (i === correctIdx) b.classList.add('correct');
    if (i === n && !right) b.classList.add('wrong');
  });
  $('#score').textContent = `${score} puan`;
  setTimeout(() => { if (index === ROUNDS - 1) finish(); else { index++; draw(); } }, 650);
}

function finish() {
  clearTimer();
  if (window.kvTrack) window.kvTrack('daily_math_completed');
  const day = dateKey(), yesterday = new Date((dayNo(day) - 1) * 86400000).toISOString().slice(0, 10);
  profile.best = Math.max(Number(profile.best) || 0, score);
  if (profile.last !== day) { profile.streak = profile.last === yesterday ? (Number(profile.streak) || 0) + 1 : 1; profile.last = day; }
  try { localStorage.setItem(key, JSON.stringify(profile)); } catch (_) {}
  $('#streak').textContent = profile.streak; $('#best').textContent = profile.best;
  $('#counter').textContent = 'BUGÜNÜN SONUCU'; $('#bar').style.width = '100%'; $('#timerbar').style.width = '0%';
  const correctCount = answers.filter(a => a && a.right).length;
  $('#question').textContent = correctCount === ROUNDS ? 'Kusursuz tur!' : correctCount >= ROUNDS * 0.6 ? 'Güzel skor!' : 'Yarın bir tur daha!';
  const grid = answers.map(a => a && a.right ? '🟩' : '⬜').join('');
  $('#choices').innerHTML = `<div class="math-result"><div class="big-score">${score}<span style="font-size:1.2rem;color:var(--muted)"> puan</span></div><h2>${correctCount}/${ROUNDS} doğru</h2><p>Günlük serin: ${profile.streak} gün · Kişisel rekorun: ${profile.best} puan</p><div class="math-summary">${grid}</div><button class="math-btn" id="share" style="margin-top:16px;background:#0f9b6c;color:#fff">Sonucunu paylaş ↗</button></div>`;
  $('#share').addEventListener('click', async () => {
    const msg = `🔢 Hızlı Matematik Meydan Okuması — ${day}\n${grid} ${score} puan (${correctCount}/${ROUNDS} doğru)\n🔥 ${profile.streak} günlük seri\nSen de bugünkü turu çöz: https://kolayivar.github.io/hizli-matematik-meydan-okumasi/`;
    try {
      if (navigator.share) await navigator.share({ title: 'Hızlı Matematik Meydan Okuması', text: msg });
      else { await navigator.clipboard.writeText(msg); $('#share').textContent = 'Kopyalandı ✓'; }
    } catch (_) {}
  });
}

$('#start').addEventListener('click', () => { prepare(); $('#quiz').scrollIntoView({ behavior: 'smooth', block: 'start' }); draw(); });
})();
