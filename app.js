'use strict';

// Kana Drill — pure frontend Hiragana/Katakana chart, stroke-order tracing, Web Speech, and quiz.
// Only getItem/setItem/removeItem storage calls are used so archived builds stay isolated.
const el = id => document.getElementById(id);
const STORAGE_LANG = 'kana-drill.language';
const STORAGE_STATE = 'kana-drill.state.v1';
const ROUND_SIZE = 10;

const toast = el('toast');
let toastTimer = 0;
function showToast(msg, ms = 1800) {
  if (!toast) return;
  clearTimeout(toastTimer);
  toast.textContent = String(msg ?? '');
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, ms);
}

// Safe key-value storage helpers (isolated per archived build)
function readStorage(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function writeStorage(key, val) {
  try { localStorage.setItem(key, val); } catch {}
}
function removeStorage(key) {
  try { localStorage.removeItem(key); } catch {}
}

// Language setup
let langChoice = matchLanguage(new URLSearchParams(location.search).get('lang'));
if (!langChoice) langChoice = matchLanguage(readStorage(STORAGE_LANG));
const languageSelect = el('language');
languageSelect.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) languageSelect.add(new Option(text.name, code));

function currentLang() {
  return langChoice || detectLanguage(navigator.languages, navigator.language);
}
function tr(key) {
  const t = messages[currentLang()] || messages.en;
  return t[key] ?? messages.en[key] ?? key;
}

// Persistent state with strict validation & corrupt-storage self-healing
function defaultState() {
  return {
    v: 1,
    script: 'h',
    group: 'basic',
    chartGroup: 'basic',
    kanaId: 'a',
    guide: true,
    practiced: {},
    stats: {}, // id -> { a: attempts, c: correct }
    bestStreak: 0,
    totalA: 0,
    totalC: 0
  };
}

function sanitizeState(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  if (raw.script === 'h' || raw.script === 'k') base.script = raw.script;
  if (['basic', 'voiced', 'combo'].includes(raw.group)) base.group = raw.group;
  if (['basic', 'voiced', 'combo'].includes(raw.chartGroup)) base.chartGroup = raw.chartGroup;
  if (typeof raw.kanaId === 'string' && KANA_BY_ID[raw.kanaId]) base.kanaId = raw.kanaId;
  if (typeof raw.guide === 'boolean') base.guide = raw.guide;
  if (raw.practiced && typeof raw.practiced === 'object' && !Array.isArray(raw.practiced)) {
    for (const k of Object.keys(raw.practiced)) {
      if (KANA_BY_ID[k] && raw.practiced[k]) base.practiced[k] = 1;
    }
  }
  if (raw.stats && typeof raw.stats === 'object' && !Array.isArray(raw.stats)) {
    for (const [k, v] of Object.entries(raw.stats)) {
      if (KANA_BY_ID[k] && v && typeof v === 'object') {
        const a = Math.max(0, Math.min(100000, Math.floor(Number(v.a) || 0)));
        const c = Math.max(0, Math.min(a, Math.floor(Number(v.c) || 0)));
        if (a > 0) base.stats[k] = { a, c };
      }
    }
  }
  base.bestStreak = Math.max(0, Math.min(100000, Math.floor(Number(raw.bestStreak) || 0)));
  base.totalA = Math.max(0, Math.min(1000000, Math.floor(Number(raw.totalA) || 0)));
  base.totalC = Math.max(0, Math.min(base.totalA, Math.floor(Number(raw.totalC) || 0)));
  return base;
}

let state = (() => {
  const txt = readStorage(STORAGE_STATE);
  if (!txt) return defaultState();
  try { return sanitizeState(JSON.parse(txt)); } catch { return defaultState(); }
})();

function saveState() {
  writeStorage(STORAGE_STATE, JSON.stringify(state));
}

// Runtime view & quiz state
let activeMode = 'trace'; // 'trace' | 'chart' | 'quiz'
let userStrokes = [];     // array of arrays of [x,y] in [0..100] canvas space
let drawing = false;
let currentPoints = [];
let matchedCount = 0;
let animRaf = 0;
let statusTimer = 0;
let jaVoice = null;
let voicesChecked = false;
let speechAvailable = typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance === 'function';

const quiz = {
  type: 'listen',   // 'listen' | 'read'
  script: 'h',      // 'h' | 'k' | 'm'
  scope: 'basic',   // 'basic' | 'voiced' | 'combo' | 'all'
  pool: [],
  idx: 0,
  answered: false,
  correct: 0,
  streak: 0,
  roundBest: 0,
  missed: [],
  current: null,
  currentScript: 'h',
  hintShown: false,
  inRound: false,
  summary: false
};

// Expose guard for site.js manual updates
window.canSafelyReload = () => !(activeMode === 'quiz' && quiz.inRound && !quiz.summary && quiz.idx > 0);

// === Web Speech (ja-JP) ===
function detectJapaneseVoice() {
  if (!speechAvailable) return;
  try {
    const list = window.speechSynthesis.getVoices() || [];
    if (list.length > 0) voicesChecked = true;
    jaVoice = list.find(v => /^ja[-_]JP$/i.test(v.lang)) ||
              list.find(v => /^ja/i.test(v.lang)) || null;
  } catch {
    speechAvailable = false;
  }
  updateAudioNotices();
}

function updateAudioNotices() {
  const noVoice = !speechAvailable || (voicesChecked && !jaVoice);
  const note = el('audioNotice');
  if (note) {
    note.hidden = !noVoice;
    note.textContent = noVoice ? tr('audioUnavailable') : '';
  }
  const qNote = el('quizFallbackNote');
  if (qNote) {
    const show = activeMode === 'quiz' && quiz.type === 'listen' && !quiz.summary && noVoice;
    qNote.hidden = !show;
    qNote.textContent = show ? tr('audioUnavailable') : '';
  }
  if (noVoice && activeMode === 'quiz' && quiz.type === 'listen' && quiz.current && !quiz.summary) {
    quiz.hintShown = true;
    el('quizHintText').hidden = false;
    el('quizHintText').textContent = quiz.current.r;
  }
}

function speakJapanese(text, rate = 0.92) {
  if (!speechAvailable) {
    updateAudioNotices();
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ja-JP';
    u.rate = rate;
    if (jaVoice) u.voice = jaVoice;
    window.speechSynthesis.speak(u);
    return true;
  } catch {
    return false;
  }
}

if (speechAvailable) {
  detectJapaneseVoice();
  try {
    if ('onvoiceschanged' in window.speechSynthesis) {
      window.speechSynthesis.addEventListener('voiceschanged', detectJapaneseVoice);
    }
  } catch {}
}

// === Translation ===
function applyTranslations() {
  const code = currentLang();
  const t = messages[code] || messages.en;
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  document.title = t.appName;
  const appleMeta = document.querySelector('meta[name="apple-mobile-web-app-title"]');
  if (appleMeta) appleMeta.setAttribute('content', t.appName);

  languageSelect.options[0].textContent = t.auto;
  languageSelect.value = langChoice || 'auto';
  for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', t[id]);
  el('drawCanvas').setAttribute('aria-label', t.canvasLabel);
  el('btnSpeakExample').setAttribute('aria-label', t.exampleSpeakLabel);
  el('btnSpeak').setAttribute('aria-label', t.speakLabel);
  el('version').textContent = (typeof RELEASE === 'string' ? RELEASE : 'v001') + ' · Beta';

  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (t[key]) node.textContent = t[key];
  }
  const fb = el('feedback');
  if (fb) {
    const params = new URLSearchParams({
      app: 'kana-drill',
      v: typeof RELEASE === 'string' ? RELEASE : '',
      lang: code
    });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }

  renderTraceHeader();
  renderTracePicker();
  renderChart();
  renderQuizState();
  updateAudioNotices();
}

languageSelect.onchange = () => {
  langChoice = matchLanguage(languageSelect.value);
  if (langChoice) writeStorage(STORAGE_LANG, langChoice);
  else removeStorage(STORAGE_LANG);
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  applyTranslations();
};
window.addEventListener('languagechange', () => { if (!langChoice) applyTranslations(); });

// === Mode switching ===
function setMode(mode) {
  activeMode = mode;
  stopAnimation();
  const map = { trace: ['tabTrace', 'viewTrace'], chart: ['tabChart', 'viewChart'], quiz: ['tabQuiz', 'viewQuiz'] };
  for (const [m, [tabId, viewId]] of Object.entries(map)) {
    const on = m === mode;
    el(tabId).setAttribute('aria-selected', on ? 'true' : 'false');
    el(viewId).hidden = !on;
  }
  if (mode === 'trace') {
    resizeCanvas();
    renderGuide();
    redrawCanvas();
  } else if (mode === 'chart') {
    renderChart();
  } else if (mode === 'quiz') {
    if (!quiz.inRound && !quiz.summary) startQuizRound();
    else renderQuizState();
  }
  updateAudioNotices();
}

el('tabTrace').onclick = () => setMode('trace');
el('tabChart').onclick = () => setMode('chart');
el('tabQuiz').onclick = () => setMode('quiz');

// === Trace View ===
function currentKana() {
  return KANA_BY_ID[state.kanaId] || KANA_DATA[0];
}
function activeStrokes() {
  return getKanaStrokes(currentKana(), state.script);
}
function groupItems(group) {
  if (group === 'all') return KANA_DATA;
  return KANA_DATA.filter(k => k.group === group);
}
function practicedCount() {
  return Object.keys(state.practiced).length;
}
function totalAccuracyText() {
  if (!state.totalA) return '—';
  return Math.round((state.totalC / state.totalA) * 100) + '%';
}

function showTraceStatus(text) {
  const box = el('traceStatus');
  if (!box) return;
  clearTimeout(statusTimer);
  box.textContent = text;
  box.classList.add('show');
  statusTimer = setTimeout(() => box.classList.remove('show'), 1400);
}

function renderTraceHeader() {
  const item = currentKana();
  const isH = state.script === 'h';
  const mainChar = isH ? item.h : item.k;
  const pairChar = isH ? item.k : item.h;
  const strokes = activeStrokes();

  el('traceMainGlyph').textContent = mainChar;
  el('tracePairGlyph').textContent = pairChar;
  el('traceRomaji').textContent = item.r;
  const shownIdx = Math.min(strokes.length, matchedCount + (matchedCount < strokes.length ? 1 : 0));
  el('traceStrokeCount').textContent = strokes.length
    ? (state.guide ? `${shownIdx} / ${strokes.length}` : `${strokes.length}`)
    : '—';

  el('traceExample').textContent = `${item.ex} · ${item.exR}`;
  const lang = currentLang();
  el('traceExampleGloss').textContent = (lang === 'zh-TW' || lang === 'zh-CN') ? item.exZh : item.exEn;

  el('scriptH').classList.toggle('active', isH);
  el('scriptH').setAttribute('aria-pressed', isH ? 'true' : 'false');
  el('scriptK').classList.toggle('active', !isH);
  el('scriptK').setAttribute('aria-pressed', !isH ? 'true' : 'false');

  el('btnGuide').setAttribute('aria-pressed', state.guide ? 'true' : 'false');
  el('btnGuide').querySelector('span').textContent = state.guide ? tr('guide') : tr('freehand');

  const done = Boolean(state.practiced[item.id]);
  el('btnMarkDone').setAttribute('aria-pressed', done ? 'true' : 'false');
  el('markDoneLabel').textContent = done ? tr('markedDone') : tr('markPracticed');

  el('guideWatermark').textContent = mainChar;
  el('guideWatermark').setAttribute('font-size', mainChar.length > 1 ? '48' : '82');
  el('guideWatermark').style.display = state.guide ? '' : 'none';

  const count = practicedCount();
  el('traceProgressVal').textContent = `${count} / ${KANA_DATA.length}`;
  el('traceProgressBar').style.width = `${Math.round((count / KANA_DATA.length) * 100)}%`;

  renderGuide();
}

function pointsToPath(pts) {
  if (!pts.length) return '';
  if (pts.length === 1) return `M ${pts[0][0]} ${pts[0][1]}`;
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = ((pts[i][0] + pts[i + 1][0]) / 2).toFixed(1);
    const my = ((pts[i][1] + pts[i + 1][1]) / 2).toFixed(1);
    d += ` Q ${pts[i][0]} ${pts[i][1]} ${mx} ${my}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${last[0]} ${last[1]}`;
  return d;
}

function svgEl(tag, attrs) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

function renderGuide() {
  const g = el('guidePaths');
  g.textContent = '';
  if (!state.guide) return;
  const strokes = activeStrokes();
  strokes.forEach((pts, i) => {
    const isNext = i === matchedCount;
    const isDone = i < matchedCount;
    const path = svgEl('path', {
      d: pointsToPath(pts),
      fill: 'none',
      stroke: isNext ? '#a84232' : isDone ? '#2e6b4e' : '#b7b0a2',
      'stroke-width': isNext ? 2.4 : 1.4,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'stroke-dasharray': isNext ? '3.5 3' : isDone ? 'none' : '1.5 2.5',
      opacity: isDone ? 0.35 : isNext ? 0.92 : 0.55
    });
    g.appendChild(path);

    if (isNext || !isDone) {
      const [sx, sy] = pts[0];
      g.appendChild(svgEl('circle', {
        cx: sx, cy: sy, r: isNext ? 4.2 : 3.2,
        fill: isNext ? '#a84232' : '#8d8678',
        opacity: isNext ? 0.96 : 0.72
      }));
      const txt = svgEl('text', {
        x: sx, y: sy + 0.4,
        'text-anchor': 'middle',
        'dominant-baseline': 'central',
        fill: '#ffffff',
        'font-size': isNext ? 4.8 : 3.8,
        'font-weight': 700
      });
      txt.textContent = String(i + 1);
      g.appendChild(txt);
    }
  });
}

function stopAnimation() {
  if (animRaf) {
    cancelAnimationFrame(animRaf);
    animRaf = 0;
  }
  const layer = el('animLayer');
  if (layer) layer.textContent = '';
}

function animateStrokes() {
  stopAnimation();
  const strokes = activeStrokes();
  if (!strokes.length) return;
  const layer = el('animLayer');
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const paths = strokes.map(pts => {
    const p = svgEl('path', {
      d: pointsToPath(pts),
      fill: 'none',
      stroke: '#2c4a6e',
      'stroke-width': 5.2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      opacity: 0.9
    });
    layer.appendChild(p);
    return p;
  });

  if (reduce) {
    setTimeout(() => { if (layer) layer.textContent = ''; }, 900);
    return;
  }

  const lengths = paths.map(p => {
    try { return Math.max(1, p.getTotalLength()); } catch { return 100; }
  });
  paths.forEach((p, i) => {
    p.style.strokeDasharray = `${lengths[i]}`;
    p.style.strokeDashoffset = `${lengths[i]}`;
  });

  let idx = 0;
  let start = 0;
  const perStroke = 520;
  function step(now) {
    if (!start) start = now;
    const elapsed = now - start;
    const ratio = Math.min(1, elapsed / perStroke);
    paths[idx].style.strokeDashoffset = String(lengths[idx] * (1 - ratio));
    if (ratio >= 1) {
      idx++;
      start = now;
      if (idx >= paths.length) {
        animRaf = 0;
        setTimeout(() => { if (!animRaf && layer) layer.textContent = ''; }, 500);
        return;
      }
    }
    animRaf = requestAnimationFrame(step);
  }
  animRaf = requestAnimationFrame(step);
}

// === Canvas Drawing ===
const canvas = el('drawCanvas');
const ctx = canvas.getContext('2d');
let logicalSize = 320;

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width) return;
  logicalSize = Math.round(rect.width);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(logicalSize * dpr);
  canvas.height = Math.round(logicalSize * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  redrawCanvas();
}

function redrawCanvas() {
  ctx.clearRect(0, 0, logicalSize, logicalSize);
  const scale = logicalSize / 100;
  ctx.strokeStyle = '#252b27';
  ctx.lineWidth = Math.max(5.5, logicalSize * 0.032);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const drawOne = pts => {
    if (!pts.length) return;
    ctx.beginPath();
    if (pts.length === 1) {
      ctx.arc(pts[0][0] * scale, pts[0][1] * scale, ctx.lineWidth * 0.45, 0, Math.PI * 2);
      ctx.fillStyle = '#252b27';
      ctx.fill();
      return;
    }
    ctx.moveTo(pts[0][0] * scale, pts[0][1] * scale);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = ((pts[i][0] + pts[i + 1][0]) / 2) * scale;
      const my = ((pts[i][1] + pts[i + 1][1]) / 2) * scale;
      ctx.quadraticCurveTo(pts[i][0] * scale, pts[i][1] * scale, mx, my);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last[0] * scale, last[1] * scale);
    ctx.stroke();
  };

  for (const s of userStrokes) drawOne(s);
  if (currentPoints.length) drawOne(currentPoints);
}

function canvasPoint(ev) {
  const rect = canvas.getBoundingClientRect();
  return [
    +(((ev.clientX - rect.left) / rect.width) * 100).toFixed(1),
    +(((ev.clientY - rect.top) / rect.height) * 100).toFixed(1)
  ];
}

function checkStrokeAgainstGuide(pts) {
  const strokes = activeStrokes();
  if (!state.guide || matchedCount >= strokes.length || pts.length < 2) return;
  const mapPt = ([x, y]) => [(x - 50) * 0.84 + 50, (y - 50) * 0.84 + 51];
  const expected = strokes[matchedCount];
  const s0 = mapPt(expected[0]);
  const sEnd = mapPt(expected[expected.length - 1]);
  const distStart = Math.hypot(pts[0][0] - s0[0], pts[0][1] - s0[1]);
  const distEnd = Math.hypot(
    pts[pts.length - 1][0] - sEnd[0],
    pts[pts.length - 1][1] - sEnd[1]
  );
  if (distStart <= 34 && distEnd <= 40) {
    matchedCount++;
    if (matchedCount >= strokes.length) {
      state.practiced[state.kanaId] = 1;
      saveState();
      showTraceStatus(tr('strokeDone'));
      renderTracePicker();
    } else {
      showTraceStatus(tr('strokeGood'));
    }
    renderTraceHeader();
  } else {
    showTraceStatus(tr('strokeTry'));
  }
}

canvas.addEventListener('pointerdown', ev => {
  if (ev.button !== 0 && ev.pointerType === 'mouse') return;
  stopAnimation();
  drawing = true;
  try { canvas.setPointerCapture(ev.pointerId); } catch {}
  currentPoints = [canvasPoint(ev)];
  redrawCanvas();
});
canvas.addEventListener('pointermove', ev => {
  if (!drawing) return;
  currentPoints.push(canvasPoint(ev));
  redrawCanvas();
});
function finishStroke() {
  if (!drawing) return;
  drawing = false;
  if (currentPoints.length) {
    const stroke = currentPoints.slice();
    userStrokes.push(stroke);
    currentPoints = [];
    redrawCanvas();
    checkStrokeAgainstGuide(stroke);
  }
}
canvas.addEventListener('pointerup', finishStroke);
canvas.addEventListener('pointercancel', finishStroke);
window.addEventListener('resize', () => { if (activeMode === 'trace') resizeCanvas(); });

function clearCanvas() {
  stopAnimation();
  userStrokes = [];
  currentPoints = [];
  matchedCount = 0;
  redrawCanvas();
  renderTraceHeader();
}

function selectKana(id, opts = {}) {
  const item = KANA_BY_ID[id];
  if (!item) return;
  state.kanaId = item.id;
  state.group = item.group;
  saveState();
  clearCanvas();
  renderTracePicker();
  if (opts.speak) speakJapanese(state.script === 'h' ? item.h : item.k);
}

function renderTracePicker() {
  for (const [grp, btnId] of [['basic', 'grpBasic'], ['voiced', 'grpVoiced'], ['combo', 'grpCombo']]) {
    const on = state.group === grp;
    el(btnId).classList.toggle('active', on);
    el(btnId).setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  const activeItem = currentKana();
  const rows = KANA_ROWS[state.group] || KANA_ROWS.basic;
  const activeRow = activeItem.group === state.group ? activeItem.row : rows[0];

  const rowPicker = el('rowPicker');
  rowPicker.textContent = '';
  for (const r of rows) {
    const first = KANA_DATA.find(k => k.group === state.group && k.row === r);
    if (!first) continue;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'row-btn' + (r === activeRow ? ' active' : '');
    btn.textContent = state.script === 'h' ? first.h : first.k;
    btn.setAttribute('aria-label', `${first.r} row`);
    btn.onclick = () => selectKana(first.id, { speak: true });
    rowPicker.appendChild(btn);
  }

  const strip = el('rowKanaPicker');
  strip.textContent = '';
  const items = KANA_DATA.filter(k => k.group === state.group && k.row === activeRow);
  for (const item of items) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'kana-chip' + (item.id === state.kanaId ? ' active' : '') + (state.practiced[item.id] ? ' done' : '');
    const g = document.createElement('span');
    g.className = 'g';
    g.textContent = state.script === 'h' ? item.h : item.k;
    const rm = document.createElement('span');
    rm.className = 'rm';
    rm.textContent = item.r;
    btn.append(g, rm);
    btn.onclick = () => selectKana(item.id, { speak: true });
    strip.appendChild(btn);
  }
}

// Trace button bindings
el('scriptH').onclick = () => { state.script = 'h'; saveState(); clearCanvas(); renderTracePicker(); };
el('scriptK').onclick = () => { state.script = 'k'; saveState(); clearCanvas(); renderTracePicker(); };
el('btnSpeak').onclick = () => speakJapanese(state.script === 'h' ? currentKana().h : currentKana().k);
el('btnSpeakExample').onclick = () => speakJapanese(currentKana().ex, 0.85);
el('btnAnimate').onclick = animateStrokes;
el('btnGuide').onclick = () => { state.guide = !state.guide; saveState(); renderTraceHeader(); };
el('btnUndo').onclick = () => {
  if (userStrokes.length) {
    userStrokes.pop();
    if (matchedCount > userStrokes.length) matchedCount = userStrokes.length;
    redrawCanvas();
    renderTraceHeader();
  }
};
el('btnClear').onclick = clearCanvas;
el('btnMarkDone').onclick = () => {
  const id = state.kanaId;
  if (state.practiced[id]) delete state.practiced[id];
  else state.practiced[id] = 1;
  saveState();
  renderTraceHeader();
  renderTracePicker();
};
el('btnPrevKana').onclick = () => {
  const list = groupItems(state.group);
  const idx = list.findIndex(k => k.id === state.kanaId);
  const next = list[(idx <= 0 ? list.length : idx) - 1];
  selectKana(next.id);
};
el('btnNextKana').onclick = () => {
  const list = groupItems(state.group);
  const idx = list.findIndex(k => k.id === state.kanaId);
  const next = list[(idx + 1) % list.length];
  selectKana(next.id);
};
for (const [grp, btnId] of [['basic', 'grpBasic'], ['voiced', 'grpVoiced'], ['combo', 'grpCombo']]) {
  el(btnId).onclick = () => {
    state.group = grp;
    const first = groupItems(grp)[0];
    if (first) selectKana(first.id);
  };
}

// === Chart View ===
function renderChart() {
  for (const [grp, btnId] of [['basic', 'chartGrpBasic'], ['voiced', 'chartGrpVoiced'], ['combo', 'chartGrpCombo']]) {
    const on = state.chartGroup === grp;
    el(btnId).classList.toggle('active', on);
    el(btnId).setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  el('chartPracticed').textContent = `${practicedCount()}/${KANA_DATA.length}`;
  el('chartAccuracy').textContent = totalAccuracyText();
  el('chartBestStreak').textContent = String(state.bestStreak);

  const grid = el('chartGrid');
  grid.textContent = '';
  const rows = KANA_ROWS[state.chartGroup] || KANA_ROWS.basic;
  const cols = state.chartGroup === 'combo' ? 3 : 5;

  for (const r of rows) {
    const rowEl = document.createElement('div');
    rowEl.className = 'chart-row' + (cols === 3 ? ' combo-row' : '');
    const items = KANA_DATA.filter(k => k.group === state.chartGroup && k.row === r);
    for (let c = 0; c < cols; c++) {
      const item = items.find(k => k.col === c);
      if (!item) {
        const empty = document.createElement('div');
        empty.className = 'chart-cell empty';
        empty.setAttribute('aria-hidden', 'true');
        rowEl.appendChild(empty);
        continue;
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chart-cell' + (state.practiced[item.id] ? ' done' : '');
      const pair = document.createElement('span');
      pair.className = 'pair';
      const hc = document.createElement('span'); hc.className = 'h-char'; hc.textContent = item.h;
      const kc = document.createElement('span'); kc.className = 'k-char'; kc.textContent = item.k;
      pair.append(hc, kc);
      const rm = document.createElement('span');
      rm.className = 'r-lbl';
      rm.textContent = item.r;
      btn.append(pair, rm);
      btn.setAttribute('aria-label', `${item.h} ${item.k} ${item.r}`);
      btn.onclick = () => speakJapanese(item.h);
      btn.ondblclick = () => {
        selectKana(item.id);
        setMode('trace');
      };
      rowEl.appendChild(btn);
    }
    grid.appendChild(rowEl);
  }
}

for (const [grp, btnId] of [['basic', 'chartGrpBasic'], ['voiced', 'chartGrpVoiced'], ['combo', 'chartGrpCombo']]) {
  el(btnId).onclick = () => {
    state.chartGroup = grp;
    saveState();
    renderChart();
  };
}

// === Quiz View ===
function pickWeighted(items, n) {
  const pool = items.slice();
  const chosen = [];
  while (chosen.length < n && pool.length) {
    let totalW = 0;
    const weights = pool.map(item => {
      const st = state.stats[item.id];
      const w = !st ? 2.2 : (1 + ((st.a - st.c + 0.5) / (st.a + 1)) * 3.0);
      totalW += w;
      return w;
    });
    let r = Math.random() * totalW;
    let pick = pool.length - 1;
    for (let i = 0; i < weights.length; i++) {
      r -= weights[i];
      if (r <= 0) { pick = i; break; }
    }
    chosen.push(pool.splice(pick, 1)[0]);
  }
  return chosen;
}

function startQuizRound(customItems = null) {
  const source = customItems && customItems.length ? customItems : groupItems(quiz.scope);
  quiz.pool = pickWeighted(source, Math.min(ROUND_SIZE, source.length));
  quiz.idx = 0;
  quiz.correct = 0;
  quiz.streak = 0;
  quiz.roundBest = 0;
  quiz.missed = [];
  quiz.answered = false;
  quiz.inRound = true;
  quiz.summary = false;
  loadQuizQuestion(true);
}

function buildOptions(target) {
  const sameGroup = groupItems(target.group).filter(k => k.id !== target.id && k.r !== target.r);
  const shuffled = sameGroup.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const opts = [target, ...shuffled.slice(0, 3)];
  for (let i = opts.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [opts[i], opts[j]] = [opts[j], opts[i]];
  }
  return opts;
}

function loadQuizQuestion(autoPlay = false) {
  const target = quiz.pool[quiz.idx];
  if (!target) return finishQuizRound();
  quiz.current = target;
  quiz.currentScript = quiz.script === 'm' ? (Math.random() < 0.5 ? 'h' : 'k') : quiz.script;
  quiz.currentOptions = buildOptions(target);
  quiz.answered = false;
  quiz.hintShown = false;
  renderQuizState();
  if (autoPlay && activeMode === 'quiz' && quiz.type === 'listen') {
    speakJapanese(quiz.currentScript === 'h' ? target.h : target.k);
  }
}

function renderQuizState() {
  for (const [val, id] of [['listen', 'qTypeListen'], ['read', 'qTypeRead']]) {
    const on = quiz.type === val;
    el(id).classList.toggle('active', on);
    el(id).setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  for (const [val, id] of [['h', 'qScriptH'], ['k', 'qScriptK'], ['m', 'qScriptM']]) {
    const on = quiz.script === val;
    el(id).classList.toggle('active', on);
    el(id).setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  for (const [val, id] of [['basic', 'qScopeBasic'], ['voiced', 'qScopeVoiced'], ['combo', 'qScopeCombo'], ['all', 'qScopeAll']]) {
    const on = quiz.scope === val;
    el(id).classList.toggle('active', on);
    el(id).setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  el('quizCard').hidden = quiz.summary;
  el('quizSummary').hidden = !quiz.summary;

  if (quiz.summary) {
    const total = quiz.pool.length || 1;
    el('sumScore').textContent = `${quiz.correct} / ${total}`;
    el('sumAcc').textContent = `${Math.round((quiz.correct / total) * 100)}%`;
    el('sumStreak').textContent = String(quiz.roundBest);
    const hasMissed = quiz.missed.length > 0;
    el('sumMissedWrap').hidden = !hasMissed;
    el('btnQuizRetryMissed').hidden = !hasMissed;
    const list = el('sumMissedList');
    list.textContent = '';
    for (const item of quiz.missed) {
      const chip = document.createElement('span');
      chip.className = 'missed-chip';
      chip.textContent = `${item.h} / ${item.k} · ${item.r}`;
      list.appendChild(chip);
    }
    return;
  }

  if (!quiz.current) return;
  const target = quiz.current;
  const isListen = quiz.type === 'listen';
  const total = quiz.pool.length || 1;
  el('quizCounter').textContent = `${quiz.idx + 1} / ${total}`;
  el('quizStreakBadge').textContent = `${quiz.streak} ★`;
  el('quizAccBadge').textContent = quiz.idx === 0 && !quiz.answered ? '—' : `${Math.round((quiz.correct / (quiz.idx + (quiz.answered ? 1 : 0))) * 100)}%`;
  el('quizProgressBar').style.width = `${Math.round(((quiz.idx + (quiz.answered ? 1 : 0)) / total) * 100)}%`;

  el('quizAudioPrompt').hidden = !isListen;
  el('quizGlyphPrompt').hidden = isListen;
  el('quizHintRow').hidden = !isListen;
  if (!isListen) el('quizGlyphPrompt').textContent = quiz.currentScript === 'h' ? target.h : target.k;
  el('quizHintText').hidden = !(quiz.hintShown || quiz.answered);
  el('quizHintText').textContent = target.r;

  const optsWrap = el('quizOptions');
  optsWrap.textContent = '';
  for (const [i, opt] of (quiz.currentOptions || []).entries()) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'quiz-opt' + (isListen ? '' : ' romaji-mode');
    btn.textContent = isListen ? (quiz.currentScript === 'h' ? opt.h : opt.k) : opt.r;
    if (quiz.answered) {
      btn.disabled = true;
      if (opt.id === target.id) btn.classList.add('correct');
      else if (opt.id === quiz.selectedId) btn.classList.add('wrong');
      const sub = document.createElement('span');
      sub.className = 'sub';
      sub.textContent = isListen ? opt.r : `${opt.h} / ${opt.k}`;
      btn.appendChild(sub);
    } else {
      btn.onclick = () => answerQuiz(opt);
    }
    btn.setAttribute('aria-label', `${i + 1}: ${isListen ? (quiz.currentScript === 'h' ? opt.h : opt.k) : opt.r}`);
    optsWrap.appendChild(btn);
  }

  const fb = el('quizFeedback');
  fb.hidden = !quiz.answered;
  fb.classList.remove('ok', 'bad');
  if (quiz.answered) {
    const ok = quiz.selectedId === target.id;
    fb.classList.add(ok ? 'ok' : 'bad');
    el('quizFeedbackText').textContent = ok
      ? `${tr('correctMsg')} ${target.h} / ${target.k} · ${target.r}`
      : `${tr('wrongMsg')} ${target.h} / ${target.k} · ${target.r}`;
  }
  updateAudioNotices();
}

function answerQuiz(opt) {
  if (quiz.answered || !quiz.current) return;
  const target = quiz.current;
  quiz.answered = true;
  quiz.selectedId = opt.id;
  const ok = opt.id === target.id;

  const st = state.stats[target.id] || { a: 0, c: 0 };
  st.a++;
  state.totalA++;
  if (ok) {
    st.c++;
    state.totalC++;
    quiz.correct++;
    quiz.streak++;
    if (quiz.streak > quiz.roundBest) quiz.roundBest = quiz.streak;
    if (quiz.streak > state.bestStreak) state.bestStreak = quiz.streak;
  } else {
    quiz.streak = 0;
    if (!quiz.missed.some(m => m.id === target.id)) quiz.missed.push(target);
  }
  state.stats[target.id] = st;
  saveState();
  renderQuizState();
  if (quiz.type === 'read') speakJapanese(target.h);
}

function finishQuizRound() {
  quiz.inRound = false;
  quiz.summary = true;
  renderQuizState();
}

function nextQuizQuestion() {
  if (!quiz.answered) return;
  quiz.idx++;
  if (quiz.idx >= quiz.pool.length) finishQuizRound();
  else loadQuizQuestion(true);
}

// Quiz bindings
el('qTypeListen').onclick = () => { quiz.type = 'listen'; startQuizRound(); };
el('qTypeRead').onclick = () => { quiz.type = 'read'; startQuizRound(); };
el('qScriptH').onclick = () => { quiz.script = 'h'; startQuizRound(); };
el('qScriptK').onclick = () => { quiz.script = 'k'; startQuizRound(); };
el('qScriptM').onclick = () => { quiz.script = 'm'; startQuizRound(); };
for (const [val, id] of [['basic', 'qScopeBasic'], ['voiced', 'qScopeVoiced'], ['combo', 'qScopeCombo'], ['all', 'qScopeAll']]) {
  el(id).onclick = () => { quiz.scope = val; startQuizRound(); };
}
el('btnQuizPlay').onclick = () => {
  if (quiz.current) speakJapanese(quiz.currentScript === 'h' ? quiz.current.h : quiz.current.k, 0.92);
};
el('btnQuizSlow').onclick = () => {
  if (quiz.current) speakJapanese(quiz.currentScript === 'h' ? quiz.current.h : quiz.current.k, 0.62);
};
el('btnQuizHint').onclick = () => { quiz.hintShown = true; renderQuizState(); };
el('btnQuizNext').onclick = nextQuizQuestion;
el('btnQuizTrace').onclick = () => {
  if (quiz.current) {
    state.script = quiz.currentScript;
    selectKana(quiz.current.id);
    setMode('trace');
  }
};
el('btnQuizNewRound').onclick = () => startQuizRound();
el('btnQuizRetryMissed').onclick = () => {
  const missed = quiz.missed.slice();
  if (missed.length) startQuizRound(missed);
};
el('btnShareResult').onclick = async () => {
  const total = quiz.pool.length || 1;
  const pct = Math.round((quiz.correct / total) * 100);
  const text = `${tr('appName')} — ${quiz.correct}/${total} (${pct}%) · ${tr('bestStreak')}: ${quiz.roundBest}`;
  if (navigator.share) {
    try { await navigator.share({ title: tr('appName'), text }); return; } catch {}
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try { await navigator.clipboard.writeText(text); showToast(tr('shareCopied')); return; } catch {}
  }
  showToast(text);
};

// Keyboard shortcuts for Quiz
document.addEventListener('keydown', ev => {
  if (ev.target && /^(INPUT|SELECT|TEXTAREA)$/.test(ev.target.tagName)) return;
  if (dialog.open || activeMode !== 'quiz' || quiz.summary) return;
  if (!quiz.answered && ['1', '2', '3', '4'].includes(ev.key)) {
    const opt = quiz.currentOptions && quiz.currentOptions[Number(ev.key) - 1];
    if (opt) answerQuiz(opt);
  } else if (ev.key.toLowerCase() === 'r' && quiz.current && quiz.type === 'listen') {
    speakJapanese(quiz.currentScript === 'h' ? quiz.current.h : quiz.current.k);
  } else if (ev.key === 'Enter' && quiz.answered) {
    ev.preventDefault();
    nextQuizQuestion();
  }
});

// === Help dialog & JSON backup ===
const dialog = document.querySelector('dialog');
el('help').onclick = () => {
  el('btnResetConfirm').hidden = true;
  el('btnResetCancel').hidden = true;
  el('btnResetProgress').hidden = false;
  dialog.showModal();
};

el('btnExportJson').onclick = () => {
  const payload = {
    app: 'kana-drill',
    schema: 1,
    exportedAt: new Date().toISOString(),
    data: state
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.setAttribute('href', url);
  a.download = `kana-drill-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(tr('exported'));
};

el('btnImportJson').onclick = () => el('importJsonInput').click();
el('importJsonInput').onchange = async ev => {
  const file = ev.target.files && ev.target.files[0];
  ev.target.value = '';
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    if (!parsed || typeof parsed !== 'object' || parsed.app !== 'kana-drill' || !parsed.data) {
      throw Error('Invalid backup');
    }
    state = sanitizeState(parsed.data);
    saveState();
    applyTranslations();
    showToast(tr('imported'));
  } catch {
    showToast(tr('importInvalid'));
  }
};

el('btnResetProgress').onclick = () => {
  el('btnResetProgress').hidden = true;
  el('btnResetConfirm').hidden = false;
  el('btnResetCancel').hidden = false;
};
el('btnResetCancel').onclick = () => {
  el('btnResetConfirm').hidden = true;
  el('btnResetCancel').hidden = true;
  el('btnResetProgress').hidden = false;
};
el('btnResetConfirm').onclick = () => {
  state = defaultState();
  removeStorage(STORAGE_STATE);
  el('btnResetConfirm').hidden = true;
  el('btnResetCancel').hidden = true;
  el('btnResetProgress').hidden = false;
  clearCanvas();
  renderTracePicker();
  renderChart();
  quiz.inRound = false;
  quiz.summary = false;
  if (activeMode === 'quiz') startQuizRound();
  else renderQuizState();
  showToast(tr('resetDone'));
};

// Initial boot
applyTranslations();
resizeCanvas();
renderGuide();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
