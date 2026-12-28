/* 吉利控股集团介绍 · 阿语/英语讲述训练营
   核心：FSRS 间隔重复 + 主动回忆 + 填空/重组/听写/回忆 + 讲述输出 + 掌握检测 */
(() => {
'use strict';

/* ================= 数据 ================= */
const META = window.COURSE_META;
const UNITS = window.COURSE_UNITS.slice().sort((a, b) => a.id - b.id);
UNITS.forEach(u => { u.notes = (window.COURSE_NOTES || {})[u.id] || null; });
const UNIT = {};
UNITS.forEach(u => { UNIT[u.id] = u; });
const DAY = 86400000;
const LS_PREFIX = 'geely_course_';
const LS_META = LS_PREFIX + 'meta_v1';

/* ================= 界面文案 ================= */
const I18N = {
  zh: { learn: '学习', vocab: '生词', sentence: '整句', practice: '练习', retell: '讲述', test: '检测',
    learnD: '读要点·听朗读', vocabD: '添加·解释·练习', sentenceD: '展示·理解·练习', practiceD: '填空·重组·听写', retellD: '看提示·完整讲述', testD: '最终掌握检测',
    dash: '总览', review: '今日复习', mastered: '已掌握', due: '待复习', streak: '连续学习',
    start: '开始学习', next: '下一步', prev: '上一步', done: '完成', save: '保存', add: '添加生词', speak: '朗读',
    units: '学习单元', methods: '记忆方法', nothing: '暂无待复习内容', again: '重来', hard: '困难', good: '良好', easy: '简单' },
  en: { learn: 'Learn', vocab: 'Vocabulary', sentence: 'Sentences', practice: 'Practice', retell: 'Retell', test: 'Mastery',
    learnD: 'Read & listen', vocabD: 'Add · explain · drill', sentenceD: 'Show · understand · drill', practiceD: 'Cloze · reorder · dictation', retellD: 'Cues → full narration', testD: 'Final mastery check',
    dash: 'Overview', review: 'Today', mastered: 'Mastered', due: 'Due', streak: 'Streak',
    start: 'Start', next: 'Next', prev: 'Back', done: 'Done', save: 'Save', add: 'Add word', speak: 'Speak',
    units: 'Units', methods: 'Method', nothing: 'Nothing due', again: 'Again', hard: 'Hard', good: 'Good', easy: 'Easy' },
  ar: { learn: 'التَّعَلُّمُ', vocab: 'الْمُفْرَدَاتُ', sentence: 'الْجُمَلُ', practice: 'التَّدْرِيبُ', retell: 'التَّقْدِيمُ', test: 'الِاخْتِبَارُ',
    learnD: 'اِقْرَأْ وَاسْتَمِعْ', vocabD: 'أَضِفْ · اشْرَحْ · تَدَرَّبْ', sentenceD: 'اعْرِضْ · افْهَمْ · تَدَرَّبْ', practiceD: 'فَرَّغْ · رَتِّبْ · اُكْتُبْ', retellD: 'مِنَ الْإِشَارَاتِ إِلَى السَّرْدِ', testD: 'اخْتِبَارُ التَّمَكُّنِ',
    dash: 'نَظْرَةٌ عَامَّةٌ', review: 'مُرَاجَعَةُ الْيَوْمِ', mastered: 'مُتْقَنٌ', due: 'مُسْتَحِقٌّ', streak: 'سِلْسِلَةٌ',
    start: 'اِبْدَأْ', next: 'التَّالِي', prev: 'السَّابِقُ', done: 'تَمَّ', save: 'حِفْظٌ', add: 'أَضِفْ كَلِمَةً', speak: 'اِقْرَأْ',
    units: 'الْوَحَدَاتُ', methods: 'الطَّرِيقَةُ', nothing: 'لَا شَيْءَ مُسْتَحِقٌّ', again: 'أَعِدْ', hard: 'صَعْبٌ', good: 'جَيِّدٌ', easy: 'سَهْلٌ' }
};
const t = k => (I18N[state.uiLang] && I18N[state.uiLang][k]) || I18N.zh[k] || k;

/* ================= 全局状态 ================= */
const state = {
  section: 'ar', uiLang: 'zh', tashkeel: true, scale: 1, theme: 'light',
  view: 'dash', unitId: null, tab: 'learn',
  store: null, quiz: null, retell: null, session: null
};

/* ================= 工具 ================= */
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const now = () => Date.now();
const TASH = /[\u064B-\u0652\u0670]/g;
const stripTash = s => String(s).replace(TASH, '');

/** 文本规范化：用于比对（去标音、统一字母变体、去标点、小写） */
function norm(s, sec) {
  let x = String(s || '');
  if (sec === 'ar') {
    x = stripTash(x)
      .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
      .replace(/\u0629/g, '\u0647')
      .replace(/\u0649/g, '\u064A')
      .replace(/\u0624/g, '\u0648')
      .replace(/\u0626/g, '\u064A');
  }
  return x
    .replace(/[\u0640]/g, '')
    .replace(/[.,;:!?؟،؛"'«»“”()\[\]—–\-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}
function lev(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n; if (!n) return m;
  const d = Array.from({ length: m + 1 }, (_, i) => [i]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}
const similarity = (a, b) => { a = norm(a, state.section); b = norm(b, state.section); if (!a && !b) return 1; const L = Math.max(a.length, b.length) || 1; return 1 - lev(a, b) / L; };

function speak(text) {
  if (!('speechSynthesis' in window)) { toast('当前浏览器不支持语音朗读'); return; }
  const clean = String(text).replace(/\s+/g, ' ').trim();
  if (!clean) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = state.section === 'ar' ? 'ar-SA' : 'en-US';
  u.rate = 0.9;
  window.speechSynthesis.speak(u);
}
let toastTimer = null;
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.remove('hidden');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.add('hidden'), 2200);
}
function disp(text) { return state.section === 'ar' && !state.tashkeel ? stripTash(text) : text; }

/* ================= 存储 ================= */
function loadStore(sec) {
  try { return JSON.parse(localStorage.getItem(LS_PREFIX + sec + '_v1')) || null; } catch (e) { return null; }
}
function blankStore() {
  return { cards: {}, custom: [], prog: {}, streak: { last: '', count: 0 }, reviews: 0 };
}
function save() {
  try { localStorage.setItem(LS_PREFIX + state.section + '_v1', JSON.stringify(state.store)); } catch (e) {}
  try { localStorage.setItem(LS_META, JSON.stringify({ section: state.section, uiLang: state.uiLang, tashkeel: state.tashkeel, scale: state.scale, theme: state.theme })); } catch (e) {}
}
function loadMeta() {
  try { return JSON.parse(localStorage.getItem(LS_META)) || {}; } catch (e) { return {}; }
}

/* ================= FSRS（间隔重复调度） ================= */
const W = [0.4072, 1.1829, 3.1262, 15.4722, 7.2102, 0.5316, 1.0651, 0.0046, 1.5418, 0.1367, 1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755];
const DECAY = -0.5, FACTOR = 19 / 81, RETENTION = 0.9;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const initS = g => Math.max(0.1, W[g - 1]);
const initD = g => clamp(W[4] - Math.exp(W[5] * (g - 1)) + 1, 1, 10);
const retriev = (days, S) => Math.pow(1 + FACTOR * days / Math.max(0.1, S), DECAY);
const nextIvl = S => Math.max(1, Math.round(S / FACTOR * (Math.pow(RETENTION, 1 / DECAY) - 1)));
function nextD(D, g) {
  const d0 = initD(g);
  const damped = D + (-W[6] * (g - 3)) * (10 - D) / 9;
  return clamp(W[7] * d0 + (1 - W[7]) * damped, 1, 10);
}
const nextSRecall = (D, S, R, g) => S * (1 + Math.exp(W[8]) * (11 - D) * Math.pow(S, -W[9]) * (Math.exp(W[10] * (1 - R)) - 1) * (g === 2 ? W[15] : 1) * (g === 4 ? W[16] : 1));
const nextSForget = (D, S, R) => W[11] * Math.pow(D, -W[12]) * (Math.pow(S + 1, W[13]) - 1) * Math.exp(W[14] * (1 - R));

/** 评分后重排：g=1 重来 / 2 困难 / 3 良好 / 4 简单 */
function schedule(card, g) {
  const tnow = now(), isNew = card.state === 'new';
  const elapsed = isNew ? 0 : Math.max(0, (tnow - card.last) / DAY);
  const R = isNew ? 0 : retriev(elapsed, card.s);
  let S, D;
  if (isNew) { S = initS(g); D = initD(g); }
  else { D = nextD(card.d, g); S = g === 1 ? nextSForget(card.d, card.s, R) : nextSRecall(card.d, card.s, R, g); }
  S = clamp(S, 0.1, 36500);
  const out = Object.assign({}, card, { s: S, d: D, reps: (card.reps || 0) + 1, last: tnow });
  if (g === 1) {
    out.state = 'learning'; out.due = tnow + (isNew ? 60e3 : 10 * 60e3); out.lapses = (card.lapses || 0) + 1;
  } else {
    out.state = 'review'; out.due = tnow + nextIvl(S) * DAY;
  }
  return out;
}
function preview(card, g) {
  const c = schedule(card, g);
  const d = (c.due - now()) / DAY;
  return d < 1 ? Math.max(1, Math.round(d * 1440)) + ' 分钟' : (d < 30 ? Math.round(d) + ' 天' : (d / 30).toFixed(1) + ' 个月');
}
const newCard = () => ({ s: 0, d: 0, due: 0, reps: 0, lapses: 0, state: 'new', last: 0 });
function getCard(id) { return state.store.cards[id] || (state.store.cards[id] = newCard()); }

/* ================= 学习条目（词 / 句） ================= */
function unitVocab(u) {
  const list = u.vocab.map((v, i) => ({ id: `v${u.id}_${i}`, unit: u.id, kind: 'vocab', tl: v[state.section], alt: v[state.section === 'ar' ? 'en' : 'ar'], zh: v.zh, note: v.pos || '' }));
  state.store.custom.filter(c => c.unit === u.id).forEach(c => list.push(customToItem(c)));
  return list;
}
function customToItem(c) {
  return { id: c.id, unit: c.unit, kind: 'vocab', tl: c.word, alt: c.alt || '', zh: c.zh, note: c.note || '', custom: true };
}
function unitSentences(u) {
  const list = u.points.map((p, i) => ({ id: `s${u.id}_p${i}`, unit: u.id, kind: 'sentence', tl: p[state.section], alt: p[state.section === 'ar' ? 'en' : 'ar'], zh: p.zh }));
  list.push({ id: `s${u.id}_n`, unit: u.id, kind: 'sentence', tl: u.narration[state.section], alt: u.narration[state.section === 'ar' ? 'en' : 'ar'], zh: u.narration.zh, narration: true });
  return list;
}
function allItems() { const out = []; UNITS.forEach(u => { out.push(...unitVocab(u), ...unitSentences(u)); }); return out; }
const itemById = id => allItems().find(x => x.id === id);

/* 待复习队列：先到期旧卡，再穿插新卡 */
function dueQueue(opts) {
  const o = Object.assign({ unitId: null, kind: null, limit: 30, newLimit: 12 }, opts || {});
  const items = allItems().filter(it => (!o.unitId || it.unit === o.unitId) && (!o.kind || it.kind === o.kind));
  const due = [], fresh = [];
  items.forEach(it => {
    const c = getCard(it.id);
    if (c.state === 'new') fresh.push(it);
    else if (c.due <= now()) due.push(it);
  });
  due.sort((a, b) => getCard(a.id).due - getCard(b.id).due);
  return due.concat(fresh.slice(0, o.newLimit)).slice(0, o.limit);
}

/* ================= 进度 ================= */
function prog(u) {
  const p = state.store.prog[u] || (state.store.prog[u] = { read: 0, vocab: 0, sent: 0, practice: 0, retell: 0, test: 0 });
  return p;
}
function unitPct(u) {
  const p = prog(u);
  return Math.round((p.read ? 20 : 0) + (p.vocab ? 15 : 0) + (p.sent ? 15 : 0) + p.practice * 0.2 + p.retell * 0.15 + p.test * 0.15);
}
function isMastered(u) { const p = prog(u); return p.test >= 80 && p.retell >= 70 && unitPct(u) >= 80; }
function masteredCount() { return UNITS.filter(isMastered).length; }
function dueCount() { return allItems().filter(it => { const c = getCard(it.id); return c.state !== 'new' && c.due <= now(); }).length; }
function touchStreak() {
  const d = new Date().toISOString().slice(0, 10), s = state.store.streak;
  if (s.last === d) return;
  const y = new Date(Date.now() - DAY).toISOString().slice(0, 10);
  s.count = s.last === y ? s.count + 1 : 1; s.last = d;
}

/* ================= 渲染：外壳 ================= */
function render() {
  document.body.dataset.section = state.section;
  document.documentElement.dataset.theme = state.theme;
  document.documentElement.style.setProperty('--ar-scale', state.scale);
  document.querySelectorAll('#sectionSwitch .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.section === state.section));
  $('#uiLangBtn').textContent = '界面：' + ({ zh: '中文', en: 'English', ar: 'العربية' }[state.uiLang]);
  $('#tashkeelBtn').textContent = '标音：' + (state.tashkeel ? '开' : '关');
  $('#tashkeelBtn').classList.toggle('active', state.tashkeel);
  $('#tashkeelBtn').classList.toggle('hidden', state.section !== 'ar');
  renderSidebar();
  if (state.view === 'unit' && UNIT[state.unitId]) renderUnit(); else renderDash();
}

function renderSidebar() {
  const total = UNITS.length, mc = masteredCount();
  const pct = Math.round(mc / total * 100);
  $('#progressRing').style.setProperty('--p', pct);
  $('#progressPct').textContent = pct + '%';
  $('#masteredCount').textContent = mc;
  $('#dueCount').textContent = dueCount();
  $('#streak').textContent = state.store.streak.count || 0;

  const nav = $('#unitNav'); let html = '';
  META.groups.forEach(g => {
    html += `<div class="group-title"><span>${esc(g.zh)}</span><span>${g.units.length}</span></div>`;
    g.units.forEach(id => {
      const u = UNIT[id]; if (!u) return;
      const p = unitPct(u), done = isMastered(id);
      html += `<div class="unit-item ${state.unitId === id && state.view === 'unit' ? 'active' : ''} ${done ? 'done' : ''}" data-unit="${id}">
        <div class="unit-no">${id}</div>
        <div class="unit-info">
          <div class="unit-t">${esc(disp(u.title[state.section]))}</div>
          <div class="unit-s">${esc(u.title.zh)}</div>
          <div class="unit-bar"><i style="width:${p}%"></i></div>
        </div></div>`;
    });
  });
  nav.innerHTML = html;
  nav.querySelectorAll('.unit-item').forEach(el => el.onclick = () => openUnit(+el.dataset.unit));
}

function openUnit(id, tab) {
  state.view = 'unit'; state.unitId = id; state.tab = tab || 'learn'; state.quiz = null; state.retell = null;
  $('#sidebar').classList.remove('open');
  render(); $('#main').scrollTop = 0;
}

/* ================= 渲染：总览 ================= */
function renderDash() {
  const items = allItems();
  const learned = items.filter(it => getCard(it.id).state !== 'new').length;
  const mastered = masteredCount();
  const cards = UNITS.map(u => {
    const p = unitPct(u), m = isMastered(u.id);
    return `<div class="ucard" data-unit="${u.id}">
      <div class="uc-no">第 ${u.id} 页 · ${esc(META.groups.find(g => g.key === u.group).zh)}</div>
      <div class="uc-t">${esc(disp(u.title[state.section]))}</div>
      <div class="uc-zh">${esc(u.title.zh)}</div>
      <div class="uc-bar"><i style="width:${p}%"></i></div>
      <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
        <span class="chip ${m ? 'ok' : ''}">${m ? '已掌握' : '进度 ' + p + '%'}</span>
        <span class="chip">${u.points.length} 句 · ${u.vocab.length} 词</span>
      </div></div>`;
  }).join('');

  $('#main').innerHTML = `<div class="view">
    <div class="dash-hero">
      <h2>${state.section === 'ar' ? '用阿拉伯语完整讲述吉利控股集团' : '用英语完整讲述吉利控股集团'}</h2>
      <p>31 页 PPT 拆分为 31 个独立学习单元 · 每个单元都走完「学习 → 生词 → 整句 → 练习 → 讲述 → 检测」六步 · 全部基于 FSRS 间隔重复</p>
      <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">
        <button class="btn" id="heroReview">开始今日复习（${dueCount()} 项待复习）</button>
        <button class="btn" id="heroStart">从第 1 单元开始</button>
      </div>
    </div>

    <div class="dash-stats">
      <div class="stat"><div class="sv">${mastered}<span style="font-size:14px;color:var(--muted)"> / 31</span></div><div class="sl">单元已掌握</div></div>
      <div class="stat"><div class="sv">${learned}<span style="font-size:14px;color:var(--muted)"> / ${items.length}</span></div><div class="sl">已学条目（词+句）</div></div>
      <div class="stat"><div class="sv">${dueCount()}</div><div class="sl">今日待复习</div></div>
      <div class="stat"><div class="sv">${state.store.reviews || 0}</div><div class="sl">累计复习次数</div></div>
      <div class="stat"><div class="sv">${state.store.streak.count || 0}</div><div class="sl">连续学习天数</div></div>
    </div>

    <div class="card">
      <div class="card-h"><h3>记忆方法（贯穿全流程）</h3><span class="hint">从首次接触到最终掌握</span></div>
      <div class="method-grid">
        <div class="method"><h4>① FSRS 间隔重复</h4><p>每条词、每句话都有独立的稳定性 S 与难度 D，按「重来/困难/良好/简单」四档重排到期时间，遗忘曲线自动适配。</p></div>
        <div class="method"><h4>② 主动回忆优先</h4><p>先回忆再看答案：填空、句子重组、听写、看中文说外语，检索练习比重复阅读强数倍。</p></div>
        <div class="method"><h4>③ 交叉穿插</h4><p>复习队列把不同单元、不同类型的条目混排，避免"背完一页就忘"。</p></div>
        <div class="method"><h4>④ 讲述输出</h4><p>每单元都要看提示完整讲述，关键词覆盖率自动评分，输出才是真正的掌握。</p></div>
        <div class="method"><h4>⑤ 掌握检测</h4><p>10 题自动判分 + 讲述达标，双通过才算"已掌握"，并进入更长间隔。</p></div>
        <div class="method"><h4>⑥ 遗忘预警</h4><p>连续答错的条目会被标记为易忘词，优先出现在复习队列。</p></div>
      </div>
    </div>

    <div class="card">
      <div class="card-h"><h3>31 个学习单元</h3><span class="hint">点击进入 · 阿拉伯语与英语板块结构完全一致</span></div>
      <div class="unit-cards">${cards}</div>
    </div>
  </div>`;
  $('#heroReview').onclick = () => startSession({ limit: 40 });
  $('#heroStart').onclick = () => openUnit(1);
  $('#main').querySelectorAll('.ucard').forEach(el => el.onclick = () => openUnit(+el.dataset.unit));
}

/* ================= 渲染：单元 ================= */
const TABS = ['learn', 'vocab', 'sentence', 'practice', 'retell', 'test'];
function renderUnit() {
  const u = UNIT[state.unitId], p = prog(u.id), pct = unitPct(u.id);
  const steps = TABS.map((k, i) => {
    const done = { learn: p.read, vocab: p.vocab, sentence: p.sent, practice: p.practice >= 60, retell: p.retell >= 70, test: p.test >= 80 }[k];
    return `<button class="step ${state.tab === k ? 'active' : ''} ${done ? 'done' : ''}" data-tab="${k}">
      <span class="step-n">${i + 1}</span><span class="step-t">${t(k)}</span><span class="step-d">${t(k + 'D')}</span></button>`;
  }).join('');

  $('#main').innerHTML = `<div class="view">
    <div class="unit-head">
      <span class="kicker">第 ${u.id} 页 · ${esc(META.groups.find(g => g.key === u.group).zh)}</span>
      <div class="unit-title tl">${esc(disp(u.title[state.section]))}</div>
      <div class="unit-sub">${esc(u.title.zh)} · 进度 ${pct}% ${isMastered(u.id) ? '· ✅ 已掌握' : ''}</div>
      <div class="stepper">${steps}</div>
    </div>
    <div id="tabBody"></div>
  </div>`;
  $('#main').querySelectorAll('.step').forEach(b => b.onclick = () => { state.tab = b.dataset.tab; state.quiz = null; state.retell = null; renderUnit(); });
  const body = $('#tabBody');
  ({ learn: tabLearn, vocab: tabVocab, sentence: tabSentence, practice: tabPractice, retell: tabRetell, test: tabTest })[state.tab](body, u);
  bindSpeak(body);
}
function bindSpeak(root) {
  root.querySelectorAll('[data-speak]').forEach(b => b.onclick = e => { e.stopPropagation(); speak(b.dataset.speak); });
}
function hl(text, u) {
  // 高亮本单元关键词
  let out = esc(disp(text));
  const vocab = u.vocab.map(v => v[state.section]).filter(Boolean).sort((a, b) => b.length - a.length);
  vocab.forEach(w => {
    const w1 = esc(disp(w));
    if (w1 && out.includes(w1)) out = out.split(w1).join(`<mark class="k">${w1}</mark>`);
  });
  return out;
}

/* ---- 1 学习 ---- */
function notesCard(u) {
  if (!u.notes || !u.notes.main) return '';
  const sec = state.section;
  const main = u.notes.main, extra = u.notes.extra || [];
  const extraHtml = extra.length ? `
    <details class="extra">
      <summary>补充内容（选择性解说）· ${extra.length} 条</summary>
      <div class="extra-body">
        ${extra.map((x, i) => `<div class="point">
          <div class="point-top"><div class="point-no">+</div>
            <div class="point-body">
              <div class="point-tl tl">${hl(x[sec], u)}</div>
              <div class="point-zh">${esc(x.zh)}</div>
            </div></div>
          <div class="point-actions"><button class="btn ghost sm" data-speak="${esc(x[sec])}">🔊 朗读</button></div>
        </div>`).join('')}
      </div>
    </details>` : '';
  return `<div class="card">
    <div class="card-h"><h3>讲稿备注（演讲提示）</h3><span class="hint">正式汇报时的口语讲法 · 可折叠补充段落</span></div>
    <div class="point" style="background:var(--brand-soft);border-color:var(--brand-line)">
      <div class="point-tl tl">${hl(main[sec], u)}</div>
      <div class="point-zh">${esc(main.zh)}</div>
      <div class="point-actions">
        <button class="btn ghost sm" data-speak="${esc(main[sec])}">🔊 朗读讲稿</button>
      </div>
    </div>
    ${extraHtml}
  </div>`;
}
function tabLearn(body, u) {
  const pts = u.points.map((p, i) => `<div class="point">
      <div class="point-top"><div class="point-no">${i + 1}</div>
        <div class="point-body">
          <div class="point-tl tl">${hl(p[state.section], u)}</div>
          <div class="point-zh">${esc(p.zh)}</div>
        </div></div>
      <div class="point-actions">
        <button class="btn ghost sm" data-speak="${esc(p[state.section])}">🔊 朗读</button>
        <button class="btn ghost sm" data-add="${i}">+ 生词</button>
      </div></div>`).join('');
  body.innerHTML = `
    <div class="card">
      <div class="card-h"><h3>本页要点（${u.points.length} 条）</h3><span class="hint">高亮处为本单元关键词，可一键加入生词本</span></div>
      ${pts}
    </div>
    <div class="card">
      <div class="card-h"><h3>完整讲述稿</h3><span class="hint">先听 2 遍，再跟读，最后脱稿</span></div>
      <div class="point" style="background:var(--brand-soft);border-color:var(--brand-line)">
        <div class="point-tl tl">${hl(u.narration[state.section], u)}</div>
        <div class="point-zh">${esc(u.narration.zh)}</div>
        <div class="point-actions">
          <button class="btn ghost sm" data-speak="${esc(u.narration[state.section])}">🔊 朗读讲述稿</button>
        </div>
      </div>
    </div>
    ${notesCard(u)}
    <div style="display:flex;gap:8px;justify-content:flex-end">
      <button class="btn primary" id="learnDone">标记已学完 → 生词</button>
    </div>`;
  body.querySelectorAll('[data-add]').forEach(b => b.onclick = () => {
    const i = +b.dataset.add, p = u.points[i];
    openVocabModal({ word: p[state.section], zh: p.zh, alt: p[state.section === 'ar' ? 'en' : 'ar'], unit: u.id });
  });
  $('#learnDone').onclick = () => { prog(u.id).read = 1; save(); state.tab = 'vocab'; renderUnit(); };
}

/* ---- 2 生词 ---- */
function tabVocab(body, u) {
  const list = unitVocab(u);
  const cards = list.map(v => {
    const c = getCard(v.id);
    const st = c.state === 'new' ? '未学' : (c.lapses >= 2 ? '易忘词' : (c.due <= now() ? '待复习' : '已排期'));
    return `<div class="vitem">
      <div class="v-word tl">${esc(disp(v.tl))}</div>
      <div class="v-en">${esc(v.alt)}</div>
      <div class="v-zh">${esc(v.zh)}</div>
      <div class="v-foot">
        <span class="chip">${esc(v.note || '词条')}</span>
        <span class="chip ${c.lapses >= 2 ? 'warn' : (c.state === 'new' ? '' : 'ok')}">${st}</span>
        <button class="btn ghost sm" data-speak="${esc(v.tl)}">🔊</button>
        ${v.custom ? `<button class="btn ghost sm" data-del="${v.id}">删除</button>` : ''}
      </div></div>`;
  }).join('');
  body.innerHTML = `
    <div class="card">
      <div class="card-h">
        <h3>本单元生词（${list.length}）</h3>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn sm" id="vAdd">+ 添加生词</button>
          <button class="btn sm primary" id="vDrill">练习本单元生词</button>
        </div>
      </div>
      <div class="vgrid">${cards}</div>
    </div>
    <div style="display:flex;gap:8px;justify-content:flex-end">
      <button class="btn primary" id="toSent">下一步 → 整句</button>
    </div>`;
  $('#vAdd').onclick = () => openVocabModal({ unit: u.id });
  $('#vDrill').onclick = () => startSession({ unitId: u.id, kind: 'vocab', limit: 30 });
  $('#toSent').onclick = () => { state.tab = 'sentence'; renderUnit(); };
  body.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
    state.store.custom = state.store.custom.filter(c => c.id !== b.dataset.del);
    delete state.store.cards[b.dataset.del]; save(); renderUnit();
  });
}

/* ---- 3 整句 ---- */
function tabSentence(body, u) {
  const list = unitSentences(u);
  const rows = list.map((s, i) => `<div class="sent">
      <div class="s-tl tl">${hl(s.tl, u)}</div>
      <div class="s-zh" data-zh>${esc(s.zh)}</div>
      <div class="s-row">
        <button class="btn ghost sm" data-speak="${esc(s.tl)}">🔊 朗读</button>
        <button class="btn ghost sm" data-hide>隐藏中文</button>
        ${s.narration ? '<span class="chip brand">讲述稿</span>' : ''}
      </div></div>`).join('');
  body.innerHTML = `
    <div class="card">
      <div class="card-h">
        <h3>整句学习（${list.length} 句）</h3>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn sm" id="sHideAll">全部隐藏中文</button>
          <button class="btn sm primary" id="sDrill">练习本单元句子</button>
        </div>
      </div>
      <p class="muted" style="margin-top:0;font-size:13px">先「展示」听读，再点「隐藏中文」做「理解」自测；关键词已高亮，可点击朗读。</p>
      ${rows}
    </div>
    <div style="display:flex;gap:8px;justify-content:flex-end">
      <button class="btn primary" id="toPractice">下一步 → 练习</button>
    </div>`;
  let hidden = false;
  const setHide = () => {
    hidden = !hidden;
    body.querySelectorAll('[data-zh]').forEach(el => el.style.visibility = hidden ? 'hidden' : 'visible');
    body.querySelectorAll('[data-hide]').forEach(b => b.textContent = hidden ? '显示中文' : '隐藏中文');
    $('#sHideAll').textContent = hidden ? '全部显示中文' : '全部隐藏中文';
  };
  body.querySelectorAll('[data-hide]').forEach(b => b.onclick = setHide);
  $('#sHideAll').onclick = setHide;
  $('#sDrill').onclick = () => startSession({ unitId: u.id, kind: 'sentence', limit: 30 });
  $('#toPractice').onclick = () => { state.tab = 'practice'; state.quiz = null; renderUnit(); };
}

/* ================= 练习引擎 ================= */
function unitPool(u) { return unitVocab(u).map(v => v.tl); }
function allVocabPool() { const out = []; UNITS.forEach(u => u.vocab.forEach(v => out.push(v[state.section]))); return out; }

/** 在句子中定位关键词（返回 token 下标区间） */
function findTerm(tokens, term) {
  const tn = norm(term, state.section);
  if (!tn) return null;
  const tw = tn.split(' ');
  for (let i = 0; i + tw.length <= tokens.length; i++) {
    const seg = norm(tokens.slice(i, i + tw.length).join(' '), state.section);
    if (seg === tn || seg.includes(tn)) return [i, i + tw.length - 1];
  }
  return null;
}
function makeCloze(u, s) {
  const tokens = s.tl.split(/\s+/);
  const vocab = unitVocab(u).map(v => v.tl).sort((a, b) => b.length - a.length);
  for (const term of vocab) {
    const r = findTerm(tokens, term);
    if (r) {
      const pool = allVocabPool().filter(x => norm(x, state.section) !== norm(term, state.section));
      const distract = pool.sort(() => Math.random() - 0.5).slice(0, 3);
      const opts = [term, ...distract].sort(() => Math.random() - 0.5);
      return { type: 'cloze', unit: u.id, stem: tokens.map((t, i) => (i >= r[0] && i <= r[1]) ? '___' : t).join(' '), zh: s.zh, answer: term, options: opts };
    }
  }
  return null;
}
function makeReorder(u, s) {
  const tokens = s.tl.split(/\s+/).filter(Boolean);
  if (tokens.length < 3) return null;
  return { type: 'reorder', unit: u.id, zh: s.zh, answer: s.tl, tokens: tokens.slice().sort(() => Math.random() - 0.5) };
}
function makeMatch(u) {
  const vocab = unitVocab(u).slice().sort(() => Math.random() - 0.5).slice(0, 5);
  if (vocab.length < 3) return null;
  return { type: 'match', unit: u.id, pairs: vocab.map(v => ({ l: v.tl, r: v.zh })), rights: vocab.map(v => v.zh).sort(() => Math.random() - 0.5) };
}
function makeDictation(u, s) {
  if (s.tl.length > 140) return null;
  return { type: 'dictation', unit: u.id, audio: s.tl, answer: s.tl, zh: s.zh };
}
function makeRecall(u, s) {
  return { type: 'recall', unit: u.id, zh: s.zh, answer: s.tl };
}
function buildQuiz(u, n) {
  const sents = unitSentences(u);
  const qs = [];
  // 每个句子都可生成多种题型，保证短单元也能凑满题量
  sents.forEach(s => { [makeCloze, makeReorder, makeRecall, makeDictation].forEach(m => { const q = m(u, s); if (q) qs.push(q); }); });
  const match = makeMatch(u);
  if (match) qs.push(match);
  const out = [], seen = new Set();
  qs.sort(() => Math.random() - 0.5).forEach(q => {
    const k = q.type + '|' + (q.stem || q.answer || '') + '|' + (q.audio || '');
    if (!seen.has(k) && out.length < n) { seen.add(k); out.push(q); }
  });
  // 保证至少有一道配对题（若存在）
  if (match && !out.some(q => q.type === 'match')) out[out.length - 1] = match;
  return out;
}
function startQuiz(u, n, isTest) {
  state.quiz = { unit: u.id, qs: buildQuiz(u, n), idx: 0, right: 0, answered: 0, isTest: !!isTest, picked: null, built: null };
  renderQuiz();
}
function renderQuiz() {
  const body = $('#tabBody'); if (!body || !state.quiz) return;
  const q = state.quiz, cur = q.qs[q.idx];
  if (!cur) return finishQuiz();
  const head = `<div class="q-meta"><span>${q.isTest ? '掌握检测' : '练习'} · 第 ${q.idx + 1} / ${q.qs.length} 题</span><span>正确 ${q.right} / ${q.answered}</span></div>`;
  let html = '';
  if (cur.type === 'cloze') {
    html = `<div class="q-stem tl">${esc(disp(cur.stem)).replace('___', '<span class="blank">？</span>')}</div>
      <div class="muted" style="font-size:13px;margin-bottom:12px">${esc(cur.zh)}</div>
      <div class="opts">${cur.options.map((o, i) => `<button class="opt" data-opt="${i}"><span class="opt-k">${'ABCD'[i]}</span><span class="tl" style="font-size:1em">${esc(disp(o))}</span></button>`).join('')}</div>`;
  } else if (cur.type === 'reorder') {
    html = `<div class="q-stem">按正确顺序排列（中文提示）：<span class="muted">${esc(cur.zh)}</span></div>
      <div class="answer-box" id="ansBox"></div>
      <div class="tokens" id="tokBox">${cur.tokens.map((t, i) => `<button class="token tl" data-tok="${i}" style="font-size:1em">${esc(disp(t))}</button>`).join('')}</div>`;
  } else if (cur.type === 'match') {
    html = `<div class="q-stem">点击配对：左侧词条 ↔ 右侧释义</div>
      <div class="match-grid"><div class="match-col">${cur.pairs.map((p, i) => `<button class="opt" data-l="${i}"><span class="tl" style="font-size:1em">${esc(disp(p.l))}</span></button>`).join('')}</div>
      <div class="match-col">${cur.rights.map((r, i) => `<button class="opt" data-r="${i}"><span>${esc(r)}</span></button>`).join('')}</div></div>`;
  } else if (cur.type === 'dictation') {
    html = `<div class="q-stem">听写：点击播放，写下你听到的句子</div>
      <div style="margin-bottom:12px"><button class="btn sm" id="dictPlay">🔊 播放</button></div>
      <textarea class="retell-area" id="dictIn" rows="3" placeholder="在此输入…"></textarea>`;
  } else {
    html = `<div class="q-stem">看中文，写出${state.section === 'ar' ? '阿拉伯语' : '英语'}：</div>
      <div class="muted" style="font-size:14px;margin-bottom:12px">${esc(cur.zh)}</div>
      <textarea class="retell-area" id="recIn" rows="3" placeholder="在此输入…"></textarea>`;
  }
  body.innerHTML = `<div class="quiz">${head}${html}
    <div class="q-feedback" id="fb"></div>
    <div class="q-nav"><button class="btn" id="qSkip">跳过</button><button class="btn primary" id="qNext" disabled>下一题</button></div></div>`;
  bindQuiz(cur);
}
function bindQuiz(cur) {
  const q = state.quiz, fb = $('#fb'), next = $('#qNext');
  const mark = (ok, msg) => {
    fb.className = 'q-feedback show ' + (ok ? 'ok' : 'bad');
    fb.innerHTML = msg; q.answered++; if (ok) q.right++; next.disabled = false; next.textContent = '下一题';
  };
  if (cur.type === 'cloze') {
    document.querySelectorAll('[data-opt]').forEach(b => b.onclick = () => {
      if (q.picked) return; q.picked = b.dataset.opt;
      const ok = norm(cur.options[+b.dataset.opt], state.section) === norm(cur.answer, state.section);
      document.querySelectorAll('[data-opt]').forEach(x => {
        if (norm(cur.options[+x.dataset.opt], state.section) === norm(cur.answer, state.section)) x.classList.add('correct');
        else if (x === b) x.classList.add('wrong');
      });
      mark(ok, (ok ? '✅ 正确。' : '❌ 正确答案：') + `<b class="tl" style="font-size:1em">${esc(disp(cur.answer))}</b>`);
    });
  } else if (cur.type === 'reorder') {
    const picked = [];   // 记录已选 token 的位置下标（避免重复词互相影响）
    const sync = () => {
      $('#ansBox').innerHTML = picked.map((ti, i) => `<button class="token ans tl" data-un="${i}" style="font-size:1em">${esc(disp(cur.tokens[ti]))}</button>`).join('');
      $('#ansBox').querySelectorAll('[data-un]').forEach(b => b.onclick = () => { if (q.picked) return; picked.splice(+b.dataset.un, 1); sync(); });
      $('#tokBox').querySelectorAll('[data-tok]').forEach(b => b.classList.toggle('used', picked.includes(+b.dataset.tok)));
    };
    $('#tokBox').querySelectorAll('[data-tok]').forEach(b => b.onclick = () => {
      if (q.picked) return;
      const ti = +b.dataset.tok;
      if (picked.includes(ti)) return;
      picked.push(ti); sync();
      if (picked.length === cur.tokens.length) {
        const ok = norm(picked.map(i => cur.tokens[i]).join(' '), state.section) === norm(cur.answer, state.section);
        q.picked = '1';
        mark(ok, (ok ? '✅ 正确。' : '❌ 正确顺序：') + `<b class="tl" style="font-size:1em">${esc(disp(cur.answer))}</b>`);
      }
    });
    sync();
  } else if (cur.type === 'match') {
    let selL = null, left = cur.pairs.length, good = 0;
    const done = new Set();
    const upd = () => { if (left === 0) { q.picked = '1'; mark(good === cur.pairs.length, `配对完成：${good} / ${cur.pairs.length} 正确`); } };
    document.querySelectorAll('[data-l]').forEach(b => b.onclick = () => {
      if (q.picked || done.has('l' + b.dataset.l)) return;
      document.querySelectorAll('[data-l]').forEach(x => x.style.borderColor = '');
      selL = +b.dataset.l; b.style.borderColor = 'var(--brand)';
    });
    document.querySelectorAll('[data-r]').forEach(b => b.onclick = () => {
      if (q.picked || selL === null || done.has('r' + b.dataset.r)) return;
      const ok = cur.pairs[selL].r === cur.rights[+b.dataset.r];
      const lb = document.querySelector(`[data-l="${selL}"]`);
      lb.classList.add(ok ? 'correct' : 'wrong'); b.classList.add(ok ? 'correct' : 'wrong');
      if (ok) good++;
      done.add('l' + selL); done.add('r' + b.dataset.r); selL = null; left--;
      if (!ok) { setTimeout(() => { lb.classList.remove('wrong'); b.classList.remove('wrong'); }, 900); }
      upd();
    });
  } else {
    const btn = $('#qNext');
    const inp = $(cur.type === 'dictation' ? '#dictIn' : '#recIn');
    if (cur.type === 'dictation') { $('#dictPlay').onclick = () => speak(cur.audio); speak(cur.audio); }
    btn.disabled = false; btn.textContent = '提交';
    btn.onclick = () => {
      if (q.picked) { step(); return; }
      q.picked = '1';
      const sim = similarity(inp.value, cur.answer);
      const ok = sim >= 0.85;
      mark(ok, `相似度 ${(sim * 100).toFixed(0)}% · 参考答案：<b class="tl" style="font-size:1em">${esc(disp(cur.answer))}</b>`);
    };
  }
  $('#qSkip').onclick = () => { q.answered++; step(); };
  next.onclick = () => { if (!q.picked && (cur.type === 'reorder' || cur.type === 'match')) { q.answered++; } step(); };
  function step() { q.idx++; q.picked = null; renderQuiz(); }
}
function finishQuiz() {
  const q = state.quiz, u = UNIT[q.unit];
  const score = q.qs.length ? Math.round(q.right / q.qs.length * 100) : 0;
  const p = prog(u.id);
  if (q.isTest) p.test = Math.max(p.test, score); else p.practice = Math.max(p.practice, score);
  touchStreak(); save();
  const body = $('#tabBody');
  const pass = q.isTest ? (score >= 80 && p.retell >= 70) : score >= 60;
  body.innerHTML = `<div class="quiz" style="text-align:center">
    <div style="font-size:40px;font-weight:800;line-height:1.2">${score}%</div>
    <div class="muted">${q.isTest ? '掌握检测' : '练习'}得分 · 答对 ${q.right} / ${q.qs.length}</div>
    <div class="score-bar"><i style="width:${score}%"></i></div>
    <div style="margin:14px 0;font-size:14px">${pass ? '🎉 达标！' : (q.isTest ? '需同时满足：检测 ≥ 80% 且 讲述 ≥ 70%' : '建议再练一轮')}</div>
    <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
      <button class="btn" id="again">再来一轮</button>
      <button class="btn primary" id="goOn">${q.isTest ? '回到单元' : '下一步 → 讲述'}</button>
    </div></div>`;
  $('#again').onclick = () => startQuiz(u, q.qs.length, q.isTest);
  $('#goOn').onclick = () => {
    if (q.isTest) { state.tab = 'learn'; } else { state.tab = 'retell'; }
    state.quiz = null; renderUnit();
  };
  state.quiz = null;
}

/* ---- 4 练习 ---- */
function tabPractice(body, u) {
  const p = prog(u.id);
  if (state.quiz) return renderQuiz();
  body.innerHTML = `<div class="card">
      <div class="card-h"><h3>综合练习</h3><span class="hint">最高分 ${p.practice}%</span></div>
      <p class="muted" style="margin-top:0">随机抽取本单元句子，混合四种题型：<b>填空</b>（关键词挖空四选一）、<b>句子重组</b>、<b>配对</b>、<b>听写 / 看中文回忆</b>。全部自动判分。</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn primary" id="pStart">开始练习（10 题）</button>
        <button class="btn" id="pStart8">快速 6 题</button>
      </div></div>`;
  $('#pStart').onclick = () => startQuiz(u, 10, false);
  $('#pStart8').onclick = () => startQuiz(u, 6, false);
}

/* ---- 5 讲述 ---- */
function tabRetell(body, u) {
  const p = prog(u.id);
  const hasNote = !!(u.notes && u.notes.main);
  const refKey = (state.retellRef === 'note' && hasNote) ? 'note' : 'narration';
  const ref = refKey === 'note' ? u.notes.main : u.narration;
  const refTl = ref[state.section], refZh = ref.zh;
  const cues = u.points.map((pt, i) => `<div class="cue"><b>${i + 1}.</b> ${esc(pt.zh)}</div>`).join('');
  body.innerHTML = `<div class="card">
      <div class="card-h"><h3>完整讲述训练</h3><span class="hint">历史最佳 ${p.retell}% · 达标线 70%</span></div>
      <p class="muted" style="margin-top:0">只看下方中文提示，用${state.section === 'ar' ? '阿拉伯语' : '英语'}把这一页完整讲出来（可写可说）。提交后按关键词覆盖率自动评分。</p>
      <div style="display:flex;gap:8px;align-items:center;margin-bottom:10px;flex-wrap:wrap">
        <span class="muted" style="font-size:12.5px">参考文本：</span>
        <button class="btn sm ${refKey === 'narration' ? 'primary' : ''}" data-ref="narration">讲述稿</button>
        ${hasNote ? `<button class="btn sm ${refKey === 'note' ? 'primary' : ''}" data-ref="note">讲稿备注</button>` : ''}
      </div>
      <div class="cue-list">${cues}</div>
      <textarea class="retell-area" id="retellIn" placeholder="${state.section === 'ar' ? 'اُكْتُبْ مَا تَقُولُهُ هُنَا…' : 'Write your narration here…'}"></textarea>
      <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
        <button class="btn primary" id="retellGo">提交评分</button>
        <button class="btn" id="retellListen">🔊 听参考讲述</button>
        <button class="btn ghost" id="retellShow">显示参考讲述</button>
      </div>
      <div id="retellOut"></div>
    </div>`;
  body.querySelectorAll('[data-ref]').forEach(b => b.onclick = () => { state.retellRef = b.dataset.ref; renderUnit(); });
  $('#retellListen').onclick = () => speak(refTl);
  $('#retellShow').onclick = () => {
    $('#retellOut').innerHTML = `<div class="point" style="margin-top:14px;background:var(--brand-soft);border-color:var(--brand-line)">
      <div class="point-tl tl">${hl(refTl, u)}</div><div class="point-zh">${esc(refZh)}</div></div>`;
  };
  $('#retellGo').onclick = () => {
    const text = $('#retellIn').value;
    if (!text.trim()) { toast('先写一段讲述内容'); return; }
    const keys = unitVocab(u).map(v => v.tl);
    const hit = keys.filter(k => norm(text, state.section).includes(norm(k, state.section)));
    const cov = keys.length ? Math.round(hit.length / keys.length * 100) : 0;
    const sim = Math.round(similarity(text, refTl) * 100);
    const score = Math.round(cov * 0.6 + sim * 0.4);
    p.retell = Math.max(p.retell, score); touchStreak(); save();
    const miss = keys.filter(k => !hit.includes(k)).slice(0, 12);
    $('#retellOut').innerHTML = `<div class="card" style="margin-top:14px">
        <div style="display:flex;justify-content:space-between;align-items:baseline">
          <b>本次得分</b><span style="font-size:26px;font-weight:800">${score}%</span></div>
        <div class="score-bar"><i style="width:${score}%"></i></div>
        <div class="muted" style="font-size:13px">关键词覆盖 ${cov}%（${hit.length}/${keys.length}） · 与参考文本相似度 ${sim}% · 达标线 70%</div>
        ${miss.length ? `<div style="margin-top:10px"><b style="font-size:13px">还需覆盖的关键词：</b><div class="tokens">${miss.map(m => `<span class="token tl" style="font-size:1em">${esc(disp(m))}</span>`).join('')}</div></div>` : ''}
        <div class="point" style="margin-top:12px;background:var(--brand-soft);border-color:var(--brand-line)">
          <div class="point-tl tl">${hl(refTl, u)}</div><div class="point-zh">${esc(refZh)}</div></div>
      </div>`;
    toast(score >= 70 ? '讲述达标 🎉' : '再补充关键词，争取达标');
    renderSidebar();
  };
}

/* ---- 6 检测 ---- */
function tabTest(body, u) {
  const p = prog(u.id);
  if (state.quiz) return renderQuiz();
  const ok = isMastered(u.id);
  body.innerHTML = `<div class="card">
      <div class="card-h"><h3>最终掌握检测</h3><span class="hint">最高分 ${p.test}% · 讲述最佳 ${p.retell}%</span></div>
      <p class="muted" style="margin-top:0">达标条件：<b>检测 ≥ 80%</b> 且 <b>讲述 ≥ 70%</b>。检测为 10 道自动判分题（填空 / 重组 / 配对 / 听写 / 回忆），全部来自本单元。</p>
      <div class="dash-stats" style="margin:10px 0">
        <div class="stat"><div class="sv">${p.test}%</div><div class="sl">检测最高分（需 ≥80%）</div></div>
        <div class="stat"><div class="sv">${p.retell}%</div><div class="sl">讲述最高分（需 ≥70%）</div></div>
        <div class="stat"><div class="sv">${ok ? '✅' : '—'}</div><div class="sl">掌握状态</div></div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn primary" id="tStart">开始检测（10 题）</button>
        <button class="btn" id="tRetell">先练讲述</button>
      </div></div>`;
  $('#tStart').onclick = () => startQuiz(u, 10, true);
  $('#tRetell').onclick = () => { state.tab = 'retell'; renderUnit(); };
}

/* ================= 闪卡复习 ================= */
function startSession(opts) {
  const items = dueQueue(opts);
  if (!items.length) { toast(t('nothing') + '，可先学习新单元'); return; }
  state.session = { items, idx: 0, opts, done: 0 };
  $('#cardModal').classList.remove('hidden');
  renderCard();
}
function renderCard() {
  const s = state.session; if (!s) return;
  const it = s.items[s.idx];
  if (!it) {
    $('#cardModal').classList.add('hidden');
    const o = s.opts || {};
    if (o.unitId) { const p = prog(o.unitId); if (o.kind === 'vocab') p.vocab = 1; else if (o.kind === 'sentence') p.sent = 1; }
    touchStreak(); save(); state.session = null; render();
    toast(`本轮完成：${s.done} 项`);
    return;
  }
  const c = getCard(it.id);
  $('#cardPos').textContent = `${s.idx + 1} / ${s.items.length} · ${it.kind === 'vocab' ? '生词' : '整句'} · 第 ${it.unit} 单元`;
  $('#fcTag').textContent = it.kind === 'vocab' ? (it.note || '生词') : (it.narration ? '讲述稿' : '整句');
  const front = $('#fcFront'), back = $('#fcBack');
  front.className = 'fc-main tl'; front.innerHTML = esc(disp(it.tl));
  $('#fcFrontSub').textContent = it.kind === 'vocab' ? '回忆中文释义' : '回忆中文意思';
  back.className = 'fc-main'; back.textContent = it.zh;
  $('#fcBackSub').innerHTML = `<span class="tl" style="font-size:1em">${esc(disp(it.alt || ''))}</span>`;
  $('#flashcard').classList.remove('flipped');
  $('#fcSpeak').onclick = e => { e.stopPropagation(); speak(it.tl); };
  [1, 2, 3, 4].forEach(g => { $('#r' + g + 't').textContent = preview(c, g); });
  $('#flashcard').onclick = () => $('#flashcard').classList.toggle('flipped');
}
function rate(g) {
  const s = state.session; if (!s) return;
  const it = s.items[s.idx];
  state.store.cards[it.id] = schedule(getCard(it.id), g);
  state.store.reviews = (state.store.reviews || 0) + 1;
  s.done++; s.idx++; save(); renderCard();
}

/* ================= 添加生词 ================= */
function openVocabModal(pre) {
  const sel = $('#vfUnit');
  sel.innerHTML = UNITS.map(u => `<option value="${u.id}">第 ${u.id} 页 · ${esc(u.title.zh)}</option>`).join('');
  $('#vfWord').value = pre && pre.word || '';
  $('#vfZh').value = pre && pre.zh || '';
  $('#vfAlt').value = pre && pre.alt || '';
  $('#vfNote').value = pre && pre.note || '';
  sel.value = pre && pre.unit || state.unitId || 1;
  $('#vocabModal').classList.remove('hidden');
}
function saveVocab() {
  const word = $('#vfWord').value.trim();
  if (!word) { toast('请填写词形'); return; }
  const c = { id: 'c' + now(), word, zh: $('#vfZh').value.trim() || '（未填释义）', alt: $('#vfAlt').value.trim(), note: $('#vfNote').value.trim(), unit: +$('#vfUnit').value };
  state.store.custom.push(c); save();
  $('#vocabModal').classList.add('hidden');
  toast('已保存到生词本');
  if (state.view === 'unit') renderUnit(); else render();
}

/* ================= 搜索 ================= */
function search(q) {
  const k = q.trim().toLowerCase(); if (!k) return [];
  const out = [];
  UNITS.forEach(u => {
    const hay = [u.title.zh, u.title[state.section], u.narration.zh, u.narration[state.section], ...u.points.map(p => p.zh + ' ' + p[state.section]), ...u.vocab.map(v => v.zh + ' ' + v.ar + ' ' + v.en)].join(' ').toLowerCase();
    if (hay.includes(k)) out.push(u);
  });
  return out.slice(0, 12);
}

/* ================= 事件绑定 ================= */
function init() {
  const m = loadMeta();
  state.section = m.section === 'en' ? 'en' : 'ar';
  state.uiLang = m.uiLang || 'zh';
  state.tashkeel = m.tashkeel !== false;
  state.scale = m.scale || 1;
  state.theme = m.theme || 'light';
  state.store = loadStore(state.section) || blankStore();

  $('#sectionSwitch').querySelectorAll('.seg-btn').forEach(b => b.onclick = () => {
    state.section = b.dataset.section;
    state.store = loadStore(state.section) || blankStore();
    state.quiz = null; state.retell = null;
    save(); render();
    toast(state.section === 'ar' ? '已切换到阿拉伯语板块' : 'Switched to the English section');
  });
  $('#brandBtn').onclick = () => { state.view = 'dash'; state.unitId = null; render(); };
  $('#menuBtn').onclick = () => $('#sidebar').classList.toggle('open');
  $('#uiLangBtn').onclick = () => {
    state.uiLang = { zh: 'en', en: 'ar', ar: 'zh' }[state.uiLang]; save(); render();
  };
  $('#tashkeelBtn').onclick = () => { state.tashkeel = !state.tashkeel; save(); render(); };
  $('#themeBtn').onclick = () => { state.theme = state.theme === 'dark' ? 'light' : 'dark'; save(); render(); };
  $('#fontDec').onclick = () => { state.scale = Math.max(0.8, +(state.scale - 0.1).toFixed(2)); save(); render(); };
  $('#fontInc').onclick = () => { state.scale = Math.min(1.5, +(state.scale + 0.1).toFixed(2)); save(); render(); };
  $('#startReviewBtn').onclick = () => startSession({ limit: 40 });
  $('#vfSave').onclick = saveVocab;
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => $('#' + b.dataset.close).classList.add('hidden'));
  document.querySelectorAll('.rate').forEach(b => b.onclick = () => rate(+b.dataset.rate));
  document.addEventListener('keydown', e => {
    if (!$('#cardModal').classList.contains('hidden') && state.session) {
      if (e.key === ' ') { e.preventDefault(); $('#flashcard').classList.toggle('flipped'); }
      if (e.key === 'ArrowRight') { rate(3); }
      if (e.key === 'ArrowLeft') { rate(1); }
      if (['1', '2', '3', '4'].includes(e.key)) rate(+e.key);
    }
    if (e.key === 'Escape') { document.querySelectorAll('.modal').forEach(m => m.classList.add('hidden')); }
  });
  $('#searchInput').addEventListener('input', e => {
    const res = search(e.target.value), drop = $('#searchDrop');
    if (!e.target.value.trim()) { drop.classList.add('hidden'); return; }
    drop.classList.remove('hidden');
    drop.innerHTML = res.length ? res.map(u => `<div class="sd-item" data-unit="${u.id}">
        <div class="sd-t">第 ${u.id} 页 · ${esc(u.title.zh)}</div>
        <div class="sd-s tl" style="font-size:1em">${esc(disp(u.title[state.section]))}</div></div>`).join('')
      : '<div class="sd-empty">没有找到匹配的单元</div>';
    drop.querySelectorAll('.sd-item').forEach(el => el.onclick = () => { drop.classList.add('hidden'); e.target.value = ''; openUnit(+el.dataset.unit); });
  });
  document.addEventListener('click', e => { if (!e.target.closest('.search')) $('#searchDrop').classList.add('hidden'); });
  render();
}
document.addEventListener('DOMContentLoaded', init);
})();
