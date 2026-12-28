/* ===========================================================
   新概念英语 · 沉浸学习台
   数据: window.NCE_DATA (book1..4.js)
   =========================================================== */
(function () {
'use strict';

var DATA = window.NCE_DATA || [];
var BOOK_META = window.NCE_BOOK_META || {};

/* ---------------- 工具 ---------------- */
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function pick(arr, n) { return shuffle(arr.slice()).slice(0, n); }
function fmtDate(ts) { var d = new Date(ts); var p = function (x) { return (x < 10 ? '0' : '') + x; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
function fmtClock(ts) { var d = new Date(ts); var p = function (x) { return (x < 10 ? '0' : '') + x; }; return p(d.getHours()) + ':' + p(d.getMinutes()); }
function norm(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
function splitSentences(txt) {
  var out = [], re = /[^.!?。！？]+[.!?。！？]*["'”’]?/g, m;
  while ((m = re.exec(txt))) { var s = m[0].trim(); if (s) out.push(s); }
  return out.length ? out : [txt];
}

/* ---------------- 本地存储 ---------------- */
var LS = {
  get: function (k, def) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } },
  set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
var K = { srs: 'nce.srs.v1', prog: 'nce.progress.v1', set: 'nce.settings.v1', stat: 'nce.stats.v1', wrong: 'nce.wrong.v1',
  buddy: 'nce.buddy.v1', ach: 'nce.ach.v1', cards: 'nce.cards.v1' };

var State = {
  books: DATA,
  bi: 0, li: 0, tab: 'map',
  theme: LS.get(K.set, {}).theme || 'dark',
  settings: LS.get(K.set, { theme: 'dark', rate: 0.9, voiceEn: '', voiceZh: '', loop: 1, showZh: false, unlockAll: false }),
  srs: LS.get(K.srs, {}),
  progress: LS.get(K.prog, {}),
  wrong: LS.get(K.wrong, {}),
  stats: LS.get(K.stat, { quiz: 0, qRight: 0, spoken: 0, days: [], minutes: 0 }),
  buddy: LS.get(K.buddy, { magic: 0, name: 'Buddy', learner: '' }),
  ach: LS.get(K.ach, {}),
  cards: LS.get(K.cards, {}),
  dict: null,
  voices: [], speakQueue: [], speaking: false, audioEl: null, audioURL: {},
  audioMap: null, audioMapNames: {}, audioFiles: null
};

/* ---------------- 语音（网络语音优先，系统语音兜底） ---------------- */
/* 引擎优先级：本地 /tts（微软 Edge 神经网络语音）→ Google → 百度 → 浏览器系统语音 */
var TTS_PRESETS = {
  en: [
    { id: 'en-GB-SoniaNeural', label: '英式 · 女声 Sonia（推荐）' },
    { id: 'en-GB-RyanNeural', label: '英式 · 男声 Ryan' },
    { id: 'en-GB-LibbyNeural', label: '英式 · 女声 Libby' },
    { id: 'en-US-AriaNeural', label: '美式 · 女声 Aria' },
    { id: 'en-US-GuyNeural', label: '美式 · 男声 Guy' },
    { id: 'en-US-JennyNeural', label: '美式 · 女声 Jenny' },
    { id: 'en-AU-NatashaNeural', label: '澳式 · 女声 Natasha' }
  ],
  zh: [
    { id: 'zh-CN-XiaoxiaoNeural', label: '中文 · 女声 晓晓' },
    { id: 'zh-CN-YunxiNeural', label: '中文 · 男声 云希' },
    { id: 'zh-CN-YunyangNeural', label: '中文 · 播音 云扬' }
  ]
};

var Speech = {
  ready: false,
  local: null,          // 本地 /tts 服务是否可用（null=检测中）
  engine: '检测中',
  cache: {},            // 文本+音色+语速 -> 音频 URL
  cur: null,            // 当前 Audio
  seq: 0,               // 播放令牌：用于取消

  base: function () {
    return location.protocol === 'file:' ? 'http://127.0.0.1:8899/' : '';
  },

  init: function () {
    if ('speechSynthesis' in window) {
      var load = function () { State.voices = window.speechSynthesis.getVoices() || []; };
      load();
      window.speechSynthesis.onvoiceschanged = load;
    }
    var self = this;
    fetch(this.base() + 'tts/ping', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { self.local = !!(j && j.ok); self.ready = true; self.engine = self.local ? 'Edge 神经网络语音' : '在线语音（Google/百度）'; self.refreshUI(); })
      .catch(function () { self.local = false; self.ready = true; self.engine = '在线语音（Google/百度）'; self.refreshUI(); });
  },

  refreshUI: function () {
    var b = $('#ttsBadge');
    if (b) b.textContent = '🔊 ' + (State.settings.ttsMode === 'system' ? '系统语音' : this.engine);
  },

  pickVoice: function (lang) {
    var vs = State.voices.filter(function (v) { return (v.lang || '').toLowerCase().indexOf(lang) === 0; });
    if (!vs.length) return null;
    var pref = lang === 'zh' ? State.settings.voiceZh : State.settings.voiceEn;
    if (pref) { var hit = vs.filter(function (v) { return v.voiceURI === pref; })[0]; if (hit) return hit; }
    var prefer = lang === 'zh' ? ['zh-CN', 'zh_CN', 'zh-TW'] : ['en-GB', 'en-GB-SCTH', 'en-US'];
    for (var i = 0; i < prefer.length; i++) {
      var h = vs.filter(function (v) { return (v.lang || '').toLowerCase().replace('_', '-') === prefer[i].toLowerCase(); })[0];
      if (h) return h;
    }
    return vs[0];
  },

  netVoice: function (lang) {
    return lang === 'zh'
      ? (State.settings.netVoiceZh || 'zh-CN-XiaoxiaoNeural')
      : (State.settings.netVoiceEn || 'en-GB-SoniaNeural');
  },

  /* 把长文本按句子切成 ≤max 字符的片段 */
  chunk: function (text, max) {
    var sents = splitSentences(text), out = [], cur = '';
    sents.forEach(function (s) {
      if (!s) return;
      if (cur && (cur.length + s.length + 1) > max) { out.push(cur); cur = s; }
      else cur = cur ? cur + ' ' + s : s;
    });
    if (cur) out.push(cur);
    return out;
  },

  halt: function () {
    if (this.cur) { try { this.cur.pause(); this.cur.removeAttribute('src'); this.cur.load(); } catch (e) {} this.cur = null; }
    try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) {}
  },

  stop: function () { this.seq++; this.halt(); },

  /* 播放一个 URL；done(ok) 只会被调用一次 */
  play: function (url, pr, token, done, onStart) {
    var self = this, a = new Audio(), called = false;
    var fin = function (ok) { if (called) return; called = true; done(ok); };
    a.preload = 'auto';
    a.playbackRate = pr || 1;
    a.onplaying = function () { onStart && onStart(); };
    a.onended = function () { if (self.cur === a) self.cur = null; fin(true); };
    a.onerror = function () { fin(false); };
    self.cur = a;
    a.src = url;
    var p = a.play();
    if (p && p.catch) p.catch(function () { fin(false); });
  },

  /* 依次尝试：本地 Edge → Google → 百度 */
  playPiece: function (text, lang, rate, mode, token, done, onStart) {
    var self = this;
    if (mode === 'system') return done(false);
    var voice = this.netVoice(lang);
    var pct = Math.round((rate - 1) * 100);
    var rateStr = (pct >= 0 ? '+' : '') + pct + '%';
    var key = voice + '|' + rateStr + '|' + text;
    var pub = [
      'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=' + (lang === 'zh' ? 'zh-CN' : 'en') + '&q=' + encodeURIComponent(text),
      'https://fanyi.baidu.com/gettts?lan=' + (lang === 'zh' ? 'zh' : 'uk') + '&spd=5&source=web&text=' + encodeURIComponent(text)
    ];
    var cached = this.cache[key];
    if (cached) return this.play(cached.url, cached.pr, token, done, onStart);

    var queue = [];
    if (this.local) {
      queue.push(function (next) {
        fetch(self.base() + 'tts?text=' + encodeURIComponent(text) + '&voice=' + encodeURIComponent(voice) + '&rate=' + encodeURIComponent(rateStr))
          .then(function (r) { if (!r.ok) throw new Error('tts ' + r.status); return r.blob(); })
          .then(function (b) {
            var url = URL.createObjectURL(b);
            self.cache[key] = { url: url, pr: 1 };
            self.play(url, 1, token, next, onStart);
          })
          .catch(function () { next(false); });
      });
    }
    pub.forEach(function (u) {
      queue.push(function (next) { self.play(u, rate, token, next, onStart); });
    });

    var i = 0;
    (function step() {
      if (token !== self.seq) return;                 // 已被取消
      if (i >= queue.length) return done(false);
      var fn = queue[i++];
      var called = false;
      fn(function (ok) { if (called) return; called = true; if (ok) done(true); else step(); });
    })();
  },

  sysSpeak: function (text, lang, rate, token, next) {
    if (!('speechSynthesis' in window)) { next(); return; }
    var u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'zh' ? 'zh-CN' : 'en-GB';
    var v = this.pickVoice(lang); if (v) u.voice = v;
    u.rate = rate;
    u.onend = function () { if (token === Speech.seq) next(); };
    u.onerror = function () { if (token === Speech.seq) next(); };
    window.speechSynthesis.speak(u);
  },

  speak: function (text, opts) {
    opts = opts || {};
    var self = this;
    this.halt();
    var token = ++this.seq;
    var lang = opts.lang || 'en';
    var rate = opts.rate || State.settings.rate || 0.9;
    var mode = State.settings.ttsMode || 'auto';
    var chunks = this.chunk(String(text == null ? '' : text).replace(/\s+/g, ' ').trim(), 220);
    if (!chunks.length) { opts.onEnd && opts.onEnd(); return; }
    var i = 0, started = false;
    function next() {
      if (token !== self.seq) return;
      if (i >= chunks.length) { opts.onEnd && opts.onEnd(); return; }
      var piece = chunks[i++];
      self.playPiece(piece, lang, rate, mode, token, function (ok) {
        if (token !== self.seq) return;
        if (ok) next(); else self.sysSpeak(piece, lang, rate, token, next);
      }, function () { if (!started) { started = true; opts.onStart && opts.onStart(); } });
    }
    next();
  },

  /* 带词级时间戳的朗读（逐词高亮）：opts.onWord(当前词序号, 词表) */
  speakTimed: function (text, opts) {
    opts = opts || {};
    var self = this;
    var mode = State.settings.ttsMode || 'auto';
    if (mode === 'system' || !this.local) return this.speak(text, opts);   /* 无时间戳时降级为普通朗读 */
    this.halt();
    var token = ++this.seq;
    var lang = opts.lang || 'en';
    var rate = opts.rate || State.settings.rate || 0.9;
    var voice = this.netVoice(lang);
    var pct = Math.round((rate - 1) * 100);
    var rateStr = (pct >= 0 ? '+' : '') + pct + '%';
    var key = 'T|' + voice + '|' + rateStr + '|' + text;

    var go = function (item) {
      if (token !== self.seq) return;
      var timer = null;
      self.play(item.url, 1, token, function (ok) {
        if (timer) clearInterval(timer);
        if (token !== self.seq) return;
        if (!ok) { self.speak(text, opts); return; }
        opts.onEnd && opts.onEnd();
      }, function () {
        opts.onStart && opts.onStart();
        var words = item.timings || [];
        if (!words.length || !opts.onWord) return;
        var t0 = Date.now();
        timer = setInterval(function () {
          if (token !== self.seq) { clearInterval(timer); return; }
          var el = (Date.now() - t0) / 1000, idx = -1;
          for (var i = 0; i < words.length; i++) { if (el >= words[i].t) idx = i; else break; }
          opts.onWord(idx, words);
          var last = words[words.length - 1];
          if (el > last.t + last.d + 0.4) clearInterval(timer);
        }, 50);
      });
    };

    var cached = this.cache[key];
    if (cached) return go(cached);
    fetch(this.base() + 'tts?json=1&text=' + encodeURIComponent(text) + '&voice=' + encodeURIComponent(voice) + '&rate=' + encodeURIComponent(rateStr))
      .then(function (r) { if (!r.ok) throw new Error('tts ' + r.status); return r.json(); })
      .then(function (j) {
        if (!j || !j.ok || !j.audio) throw new Error('bad payload');
        var bin = atob(j.audio), buf = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
        var item = { url: URL.createObjectURL(new Blob([buf], { type: 'audio/mpeg' })), pr: 1, timings: j.timings || [] };
        self.cache[key] = item;
        go(item);
      })
      .catch(function () { self.speak(text, opts); });
  }
};

/* ---------------- 进度 / 统计 ---------------- */
function lessonKey(b, l) { return 'B' + b + '-L' + l; }
/* 音频映射键：与数据 id 及音频文件名 b1/01.mp3 一致，统一补零两位 */
function audioKey(b, l) { return 'B' + b + '-L' + (l < 10 ? '0' + l : String(l)); }
function progOf(les) { return State.progress[lessonKey(les.book, les.no)] || { done: false, best: 0, quiz: 0, last: 0 }; }
function setProg(les, patch) {
  var k = lessonKey(les.book, les.no), p = Object.assign({ done: false, best: 0, quiz: 0, last: 0 }, State.progress[k]);
  Object.assign(p, patch); p.last = Date.now();
  State.progress[k] = p; LS.set(K.prog, State.progress);
}
function bumpStat(patch) { Object.assign(State.stats, patch); LS.set(K.stat, State.stats); }
function markDay() {
  var d = fmtDate(Date.now());
  if (State.stats.days.indexOf(d) < 0) { State.stats.days.push(d); LS.set(K.stat, State.stats); }
}
function currentLesson() {
  var b = State.books[State.bi]; if (!b) return null;
  return b.lessons[State.li] || null;
}
function allVocab() {
  var out = [];
  State.books.forEach(function (b) {
    b.lessons.forEach(function (l) {
      (l.vocab || []).forEach(function (v) { out.push({ w: v.w, pos: v.pos, zh: v.zh, book: b.book, lesson: l.no, id: lessonKey(b.book, l.no) }); });
    });
  });
  return out;
}

/* ---------------- 学习流：解锁 / 魔力 / 成就 / 词卡 ---------------- */
var FLOW = window.NCE_FLOW || {};
function ensureDict() { if (!State.dict) State.dict = FLOW.buildDict(State.books); return State.dict; }

/* 闯关解锁：每册第 1 课默认解锁，册内按顺序解锁（练习 ≥60 分即通关） */
function isUnlocked(bi, li) {
  if (State.settings.unlockAll) return true;
  if (li === 0) return true;
  var prev = State.books[bi].lessons[li - 1];
  return !!(prev && progOf(prev).done);
}

function addMagic(n) {
  var before = State.buddy.magic || 0;
  State.buddy.magic = Math.max(0, before + n);
  LS.set(K.buddy, State.buddy);
  var s0 = FLOW.stageOf(before), s1 = FLOW.stageOf(State.buddy.magic);
  if (s1.index > s0.index) toast('🎉 Buddy 进化为「' + s1.stage.name + '」！');
  return State.buddy.magic;
}

function flowStats() {
  var done = 0, total = 0, bookDone = {}, bookTotal = {}, best = 0;
  State.books.forEach(function (b) {
    bookDone[b.book] = 0; bookTotal[b.book] = b.lessons.length;
    b.lessons.forEach(function (l) {
      total++;
      var p = progOf(l);
      if (p.done) { done++; bookDone[b.book]++; }
      if ((p.best || 0) > best) best = p.best;
    });
  });
  var mastered = 0;
  Object.keys(State.srs).forEach(function (k) { if (State.srs[k].box >= 3) mastered++; });
  return { done: done, total: total, bookDone: bookDone, bookTotal: bookTotal, best: best,
           mastered: mastered, streak: calcStreak(), cards: Object.keys(State.cards).length };
}

function checkAch() {
  var s = flowStats(), got = [];
  (FLOW.ACH || []).forEach(function (a) {
    if (!State.ach[a.key] && a.test(s)) { State.ach[a.key] = Date.now(); got.push(a); }
  });
  if (got.length) {
    LS.set(K.ach, State.ach);
    got.forEach(function (a, i) { setTimeout(function () { toast('🏆 成就解锁：' + a.name); }, 700 * (i + 1)); });
  }
  return got;
}

/* 词卡收藏（查词时收藏，供复习） */
function saveCard(w, meta) {
  var k = norm(w); if (!k) return false;
  if (State.cards[k]) { delete State.cards[k]; LS.set(K.cards, State.cards); return false; }
  State.cards[k] = { w: w, zh: (meta && meta.zh) || '', pos: (meta && meta.pos) || '', t: Date.now() };
  LS.set(K.cards, State.cards);
  addMagic(1);
  return true;
}

/* ---------------- SRS（间隔重复） ---------------- */
var BOX_DAYS = [1, 2, 4, 8, 15];
function cardOf(w) { return State.srs[norm(w)] || null; }
function ensureCard(w, meta) {
  var k = norm(w); if (!k) return null;
  if (!State.srs[k]) {
    State.srs[k] = { w: w, zh: (meta && meta.zh) || '', pos: (meta && meta.pos) || '', id: (meta && meta.id) || '', ease: 2.5, interval: 0, due: Date.now(), reps: 0, lapses: 0, box: 0, created: Date.now(), last: 0 };
    LS.set(K.srs, State.srs);
  } else if (meta && meta.zh && !State.srs[k].zh) { State.srs[k].zh = meta.zh; LS.set(K.srs, State.srs); }
  return State.srs[k];
}
function gradeCard(card, g) {
  var now = Date.now();
  if (g <= 1) { card.reps = 0; card.lapses++; card.box = Math.max(0, card.box - 1); card.interval = g === 0 ? 0.0002 : 0.5; card.ease = Math.max(1.3, card.ease - 0.2); }
  else { card.reps++; card.ease = Math.min(3.2, card.ease + (g === 3 ? 0.12 : 0)); card.box = Math.min(BOX_DAYS.length - 1, card.box + (g === 3 ? 2 : 1)); card.interval = BOX_DAYS[card.box]; }
  card.last = now;
  card.due = now + card.interval * 86400000;
  LS.set(K.srs, State.srs);
}
function dueCards() {
  var now = Date.now();
  return Object.keys(State.srs).map(function (k) { return State.srs[k]; })
    .filter(function (c) { return c.due <= now; })
    .sort(function (a, b) { return a.due - b.due; });
}
function masteredCount() {
  var n = 0; Object.keys(State.srs).forEach(function (k) { var c = State.srs[k]; if (c.box >= 3) n++; }); return n;
}
function addWrong(w, zh) {
  var k = norm(w); State.wrong[k] = { w: w, zh: zh || '', n: (State.wrong[k] ? State.wrong[k].n : 0) + 1, at: Date.now() };
  LS.set(K.wrong, State.wrong);
}

/* ---------------- 侧栏 ---------------- */
function renderSidebar() {
  var el = $('#sidebar'); if (!el) return;
  var html = '<div class="sb-title">课程目录</div>';
  State.books.forEach(function (b, bi) {
    var meta = BOOK_META[b.book] || {};
    var done = 0, total = b.lessons.length;
    b.lessons.forEach(function (l) { if (progOf(l).done) done++; });
    var pct = total ? Math.round(done * 100 / total) : 0;
    html += '<div class="book-group' + (bi === State.bi ? ' open' : '') + '" data-bi="' + bi + '">';
    html += '<div class="book-head"><span class="book-dot" style="background:' + (meta.color || '#f0a35e') + '"></span>' +
      '<b>' + esc(meta.title || ('第' + b.book + '册')) + '<small>' + esc(meta.subtitle || '') + '</small></b>' +
      '<span class="book-pct">' + done + '/' + total + '</span></div><div class="book-body">';
    b.lessons.forEach(function (l, li) {
      var p = progOf(l);
      var dot = p.done ? 'done' : (p.quiz ? 'partial' : '');
      var active = (bi === State.bi && li === State.li) ? ' active' : '';
      html += '<div class="lesson-row' + active + '" data-bi="' + bi + '" data-li="' + li + '">' +
        '<span class="lno">' + l.no + '</span><span class="lti">' + esc(l.enTitle) + '</span><span class="lvdot ' + dot + '"></span></div>';
    });
    html += '</div></div>';
  });
  el.innerHTML = html;
  $$('.book-head', el).forEach(function (h) {
    h.addEventListener('click', function () { h.parentElement.classList.toggle('open'); });
  });
  $$('.lesson-row', el).forEach(function (r) {
    r.addEventListener('click', function () { selectLesson(+r.dataset.bi, +r.dataset.li); });
  });
}

/* ---------------- 课文面板 ---------------- */
function renderText(les) {
  var html = '';
  html += '<div class="card accent"><h3>📌 本课导读 <span class="tag">先看问题，再听录音</span></h3>';
  (les.instructions || []).forEach(function (x) { html += '<div style="font-size:13.5px;color:var(--text-dim);margin-bottom:6px">' + esc(x) + '</div>'; });
  if ((les.instrZh || []).length) html += '<div style="font-size:12.5px;color:var(--text-faint);margin-bottom:8px">' + esc(les.instrZh.join(' ')) + '</div>';
  (les.questions || []).forEach(function (q) {
    html += '<div class="q-box"><b>Question</b><div style="font-family:var(--font-en);font-size:16px;margin-top:4px">' + esc(q) + '</div></div>';
  });
  html += '</div>';

  html += '<div class="ctrl-bar">' +
    '<button class="ctrl primary" id="btnPlay">▶ 播放全文</button>' +
    '<button class="ctrl" id="btnPrev">⏮ 上一句</button>' +
    '<button class="ctrl" id="btnNext">⏭ 下一句</button>' +
    '<button class="ctrl" id="btnStop">⏹ 停止</button>' +
    '<span class="ctrl-sep"></span>' +
    '<span class="speed-seg" id="speedSeg">' +
    [0.8, 1.0, 1.2].map(function (r) {
      return '<button class="seg-btn' + (Math.abs((State.settings.rate || 0.9) - r) < 0.03 ? ' on' : '') + '" data-rate="' + r + '">' + r + '×</button>';
    }).join('') + '</span>' +
    '<label>语速 <input type="range" id="rate" min="0.5" max="1.4" step="0.05" value="' + (State.settings.rate || 0.9) + '" style="width:110px"></label>' +
    '<label>音色 <select id="voiceEn"></select></label>' +
    '<label>复读 <select id="loopSel"><option value="1">1遍</option><option value="2">2遍</option><option value="3">3遍</option></select></label>' +
    '<span class="ctrl-sep"></span>' +
    '<label><input type="checkbox" id="toggleZh"> 显示译文</label>' +
    '<span class="ctrl-sep"></span>' +
    '<button class="ctrl" id="btnFile">📁 本地音频</button>' +
    '<button class="ctrl" id="btnFolder">📂 音频文件夹</button>' +
    '<button class="ctrl" id="btnAuto" style="display:none">🎧 官方音频</button>' +
    '<span class="tts-badge" id="ttsBadge">🔊 语音</span>' +
    '</div>';

  html += '<div class="card"><h3>📖 课文原文 <span class="tag">点单词查释义 · 点标点或空格朗读整句 · 播放全文逐词高亮</span></h3><div class="reader" id="reader">';
  (les.text || []).forEach(function (para, pi) {
    var sents = splitSentences(para);
    html += '<p data-p="' + pi + '">';
    sents.forEach(function (s, si) {
      html += '<span class="sent" data-p="' + pi + '" data-s="' + si + '">';
      FLOW.tokenize(s).forEach(function (t) {
        html += t.word ? '<span class="w" data-w="' + esc(t.s) + '">' + esc(t.s) + '</span>' : esc(t.s);
      });
      html += '</span> ';
    });
    html += '</p>';
  });
  html += '</div></div>';

  html += '<div class="card"><h3>🎤 分段跟读 <span class="tag">听示范 → 录音 → 回放对比</span></h3>' +
    '<div class="ctrl-bar" style="margin-bottom:0">' +
    '<label>段落 <select id="shPara"></select></label>' +
    '<button class="ctrl" id="shListen">🔊 听示范</button>' +
    '<button class="ctrl primary" id="shRec">⏺ 开始录音</button>' +
    '<button class="ctrl" id="shPlay" disabled>▶ 回放我的录音</button>' +
    '<span class="hint" id="shHint" style="margin:0">录音只保存在当前页面，不上传</span>' +
    '</div></div>';

  if ((les.translation || []).length) {
    html += '<div class="card"><h3>🇨🇳 参考译文 <span class="tag">对照理解，检验听说</span></h3>';
    (les.translation || []).forEach(function (t) { html += '<p style="font-size:14px;color:var(--text-dim);line-height:1.9;margin:0 0 10px">' + esc(t) + '</p>'; });
    html += '</div>';
  }
  var p = progOf(les);
  html += '<div class="card" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">' +
    '<button class="tbtn accent" id="btnDone">' + (p.done ? '✅ 已完成本课（点击取消）' : '🏁 标记本课已学') + '</button>' +
    '<button class="tbtn" id="btnReadAll">🔊 中英对照连读</button>' +
    '<span style="font-size:12.5px;color:var(--text-faint)">最佳成绩 ' + (p.best || 0) + '% · 练习 ' + (p.quiz || 0) + ' 次 · 最近 ' + (p.last ? fmtDate(p.last) : '—') + '</span>' +
    '</div>';
  return html;
}

/* ---------------- 生词面板 ---------------- */
function renderWords(les) {
  var html = '<div class="ctrl-bar">' +
    '<button class="ctrl primary" id="wSpeakAll">🔊 逐词朗读</button>' +
    '<label><input type="checkbox" id="wMask"> 遮挡释义（遮盖记忆）</label>' +
    '<label><input type="checkbox" id="wOnlyNew"> 只看未掌握</label>' +
    '<span style="margin-left:auto;font-size:12.5px;color:var(--text-faint)" id="wStat"></span></div>';
  html += '<div class="card"><h3>🔤 本课生词与短语 <span class="tag">点击卡片朗读 · 点 ★ 加入错词本</span></h3><div class="word-grid" id="wGrid">';
  (les.vocab || []).forEach(function (v) {
    var c = cardOf(v.w);
    var mastered = c && c.box >= 3;
    var isWrong = !!State.wrong[norm(v.w)];
    html += '<div class="word' + (isWrong ? ' starred' : '') + '" data-w="' + esc(v.w) + '" data-zh="' + esc(v.zh) + '">' +
      '<div class="w">' + esc(v.w) + (v.pos ? '<span class="pos">' + esc(v.pos) + '</span>' : '') + '</div>' +
      '<div class="zh' + (isWrong ? '' : '') + '">' + esc(v.zh) + '</div>' +
      '<span class="speak">🔊</span>' +
      '<span class="star">' + (isWrong ? '★' : '☆') + '</span>' +
      '<span class="master">' + (c ? (c.box >= 3 ? '已掌握' : '熟练度 ' + (c.box + 1) + '/5') : '未学习') + '</span>' +
      '</div>';
  });
  html += '</div></div>';
  return html;
}

/* ---------------- 练习面板 ---------------- */
var QUIZ_MODES = [
  { k: 'en2zh', n: '英译中（选择）' },
  { k: 'zh2en', n: '中译英（选择）' },
  { k: 'spell', n: '拼写' },
  { k: 'cloze', n: '课文填空' },
  { k: 'dictation', n: '听写' },
  { k: 'order', n: '句子排序' }
];
var Quiz = { mode: 'en2zh', items: [], idx: 0, right: 0, answered: false, pool: [] };

function buildQuiz(les, mode, n) {
  n = n || 10;
  var poolV = (les.vocab || []).slice();
  var allV = allVocab();
  var items = [];
  var sentences = [];
  (les.text || []).forEach(function (p) { splitSentences(p).forEach(function (s) { if (s.split(/\s+/).length >= 5 && s.length < 220) sentences.push(s); }); });

  function distractVocab(word, count) {
    var cand = allV.filter(function (v) { return norm(v.w) !== norm(word); });
    return pick(cand, count).map(function (v) { return v.zh; });
  }
  for (var i = 0; i < n; i++) {
    if (mode === 'en2zh' && poolV.length) {
      var v = poolV[Math.floor(Math.random() * poolV.length)];
      var opts = shuffle([v.zh].concat(distractVocab(v.w, 3)));
      items.push({ type: 'choice', q: v.w, sub: v.pos || '', opts: opts, ans: v.zh, word: v.w, zh: v.zh });
    } else if (mode === 'zh2en' && poolV.length) {
      var v2 = poolV[Math.floor(Math.random() * poolV.length)];
      var words = [v2.w].concat(pick(allV.filter(function (x) { return norm(x.w) !== norm(v2.w); }), 3).map(function (x) { return x.w; }));
      items.push({ type: 'choice', q: v2.zh, sub: v2.pos || '', zh: true, opts: shuffle(words), ans: v2.w, word: v2.w, zh: v2.zh });
    } else if (mode === 'spell' && poolV.length) {
      var v3 = poolV[Math.floor(Math.random() * poolV.length)];
      items.push({ type: 'input', q: v3.zh, sub: v3.pos || '', hint: v3.w.length > 3 ? v3.w[0] + '·'.repeat(Math.min(6, v3.w.length - 1)) : '', ans: v3.w, word: v3.w, zh: v3.zh });
    } else if (mode === 'cloze' && sentences.length) {
      var s = sentences[Math.floor(Math.random() * sentences.length)];
      var toks = s.split(/\s+/);
      var cand = toks.filter(function (t) { return /^[A-Za-z]{4,}$/.test(t); });
      if (!cand.length) { i--; continue; }
      var target = cand[Math.floor(Math.random() * cand.length)];
      var masked = toks.map(function (t) { return t === target ? '______' : t; }).join(' ');
      var others = pick(allV.map(function (x) { return x.w; }).filter(function (w) { return norm(w) !== norm(target); }), 3);
      items.push({ type: 'choice', q: masked, sub: '选出缺失的单词', opts: shuffle([target].concat(others)), ans: target, word: target, zh: '', src: s });
    } else if (mode === 'dictation' && sentences.length) {
      var s2 = sentences[Math.floor(Math.random() * sentences.length)];
      items.push({ type: 'input', q: '🔊 播放录音，把句子写下来', sub: '', audio: s2, ans: s2, word: '', zh: '' });
    } else if (mode === 'order') {
      var units = [];
      for (var pi = 0; pi < (les.text || []).length; pi++) {
        var ss = splitSentences(les.text[pi]).filter(function (x) { return x.length > 2; });
        if (ss.length >= 3) { units = ss.slice(0, 5); break; }
      }
      if (units.length < 3) units = (les.text || []).slice(0, 5).filter(function (x) { return x.length > 2; });
      if (units.length < 2) { i--; continue; }
      items.push({ type: 'order', q: '把句子排成正确顺序', parts: shuffle(units.slice()), ans: units.join(' '), word: '', zh: '' });
    }
  }
  return items;
}

function renderQuiz(les) {
  var html = '<div class="quiz-head">' +
    QUIZ_MODES.map(function (m) {
      return '<button class="tbtn' + (Quiz.mode === m.k ? ' accent' : '') + '" data-qm="' + m.k + '">' + m.n + '</button>';
    }).join('') +
    '<button class="tbtn" id="qNew">🔄 换一批题</button></div>';
  html += '<div id="quizBody"></div>';
  return html;
}

function renderQuizItem() {
  var box = $('#quizBody'); if (!box) return;
  if (!Quiz.items.length) { box.innerHTML = '<div class="card empty"><div class="big">📝</div>本课暂无可出题内容，换一课试试</div>'; return; }
  if (Quiz.idx >= Quiz.items.length) { renderQuizResult(); return; }
  var it = Quiz.items[Quiz.idx];
  var pct = Math.round(Quiz.idx * 100 / Quiz.items.length);
  var html = '<div class="progress" style="margin-bottom:16px"><i style="width:' + pct + '%"></i></div>';
  html += '<div class="qcard">';
  html += '<div class="quiz-head" style="margin-bottom:8px"><span style="font-size:12px;color:var(--text-faint)">第 ' + (Quiz.idx + 1) + ' / ' + Quiz.items.length + ' 题</span><span style="font-size:12px;color:var(--text-dim);margin-left:auto">✅ ' + Quiz.right + '</span></div>';
  html += '<div class="qstem' + (it.q && /[\u4e00-\u9fff]/.test(it.q) ? ' zh' : '') + '">' + esc(it.q) + '</div>';
  if (it.sub) html += '<div style="font-size:12.5px;color:var(--text-faint);margin:-12px 0 16px">' + esc(it.sub) + '</div>';
  if (it.type === 'choice') {
    html += it.opts.map(function (o, i) {
      return '<button class="opt" data-opt="' + esc(o) + '"><span class="k">' + 'ABCD'[i] + '</span><span>' + esc(o) + '</span></button>';
    }).join('');
  } else if (it.type === 'input') {
    if (it.audio) html += '<button class="ctrl primary" id="qPlay" style="margin-bottom:14px">🔊 播放句子</button><button class="ctrl" id="qPlaySlow" style="margin-bottom:14px">🐢 慢速</button>';
    html += '<input class="answer-input" id="qInput" placeholder="' + (it.hint ? '提示：' + esc(it.hint) : '输入答案后回车') + '" autocomplete="off" spellcheck="false">';
  } else if (it.type === 'order') {
    html += '<div id="orderBox">' + it.parts.map(function (p, i) {
      return '<button class="opt" data-part="' + i + '" style="font-family:var(--font-en)"><span class="k">' + (i + 1) + '</span><span>' + esc(p) + '</span></button>';
    }).join('') + '</div><div style="display:flex;gap:10px;align-items:center;margin-top:8px"><button class="ctrl primary" id="qSubmit">✓ 提交顺序</button><span style="font-size:12px;color:var(--text-faint)">依次点击句子可调整顺序</span></div>';
  }
  html += '<div id="qFeed"></div></div>';
  box.innerHTML = html;

  $$('#quizBody .opt').forEach(function (b) {
    b.addEventListener('click', function () {
      if (Quiz.answered) return;
      if (b.dataset.part !== undefined) { movePart(b); return; }
      answerChoice(b);
    });
  });
  var inp = $('#qInput');
  if (inp) {
    inp.focus();
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') checkInput(); });
  }
  var pb = $('#qPlay'); if (pb) pb.addEventListener('click', function () { Speech.speak(it.audio, { rate: State.settings.rate }); });
  var ps = $('#qPlaySlow'); if (ps) ps.addEventListener('click', function () { Speech.speak(it.audio, { rate: Math.max(0.5, State.settings.rate - 0.3) }); });
  var sub = $('#qSubmit'); if (sub) sub.addEventListener('click', checkOrder);
}
function checkOrder() {
  var it = Quiz.items[Quiz.idx]; if (!it || Quiz.answered) return;
  var ok = norm(it.parts.join(' ')) === norm(it.ans);
  Quiz.answered = true;
  $$('#quizBody .opt').forEach(function (b) { b.classList.add('disabled'); });
  finishItem(ok, ok ? '' : ('正确顺序：' + it.ans));
}

function movePart(btn) {
  var it = Quiz.items[Quiz.idx]; if (!it || Quiz.answered) return;
  var parts = it.parts.slice();
  var i = +btn.dataset.part; var txt = parts.splice(i, 1)[0];
  parts.push(txt); it.parts = parts;
  renderQuizItem();
}
function answerChoice(btn) {
  var it = Quiz.items[Quiz.idx]; Quiz.answered = true;
  var chosen = btn.dataset.opt, ok = norm(chosen) === norm(it.ans);
  $$('#quizBody .opt').forEach(function (b) {
    b.classList.add('disabled');
    if (norm(b.dataset.opt) === norm(it.ans)) b.classList.add('correct');
    else if (b === btn) b.classList.add('wrong');
  });
  finishItem(ok, ok ? '' : ('正确答案：' + it.ans));
}
function checkInput() {
  var it = Quiz.items[Quiz.idx]; if (!it || Quiz.answered) return;
  var val = $('#qInput').value;
  var ok = false;
  if (it.audio) {
    var a = norm(val).split(' '), b = norm(it.ans).split(' ');
    var same = a.filter(function (x, i2) { return b[i2] === x; }).length;
    ok = same >= Math.max(2, Math.floor(b.length * 0.75));
  } else { ok = norm(val) === norm(it.ans); }
  Quiz.answered = true;
  var inp = $('#qInput'); if (inp) inp.disabled = true;
  finishItem(ok, ok ? '' : ('正确答案：' + it.ans));
}
function finishItem(ok, note) {
  if (ok) Quiz.right++;
  else if (Quiz.items[Quiz.idx].word) addWrong(Quiz.items[Quiz.idx].word, Quiz.items[Quiz.idx].zh);
  bumpStat({ quiz: (State.stats.quiz || 0) + 1, qRight: (State.stats.qRight || 0) + (ok ? 1 : 0) });
  var les = currentLesson();
  var p = progOf(les);
  var score = Math.round(Quiz.right * 100 / Quiz.items.length);
  setProg(les, { quiz: (p.quiz || 0) + 1, best: Math.max(p.best || 0, score) });
  var feed = $('#qFeed');
  if (feed) feed.innerHTML = '<div class="feedback ' + (ok ? 'ok' : 'no') + '"><span>' + (ok ? '✅' : '❌') + '</span><span>' + (ok ? '回答正确！' : note) + '</span></div>' +
    '<button class="ctrl primary" id="qNext" style="margin-top:14px">' + (Quiz.idx + 1 >= Quiz.items.length ? '查看结果 →' : '下一题 →') + '</button>';
  var nb = $('#qNext'); if (nb) nb.addEventListener('click', function () { Quiz.idx++; Quiz.answered = false; renderQuizItem(); });
}
function renderQuizResult() {
  var les = currentLesson();
  var score = Math.round(Quiz.right * 100 / Quiz.items.length);
  var p = progOf(les);
  var wasDone = !!p.done;
  if (score >= 60) setProg(les, { done: true, best: Math.max(p.best || 0, score) });
  var gain = Quiz.right * 3;
  addMagic(gain);
  checkAch();
  var unlockNote = (score >= 60 && !wasDone) ? ' · 🎉 通关，已解锁下一课' : '';
  var html = '<div class="card score"><div class="big">' + score + '%</div><p>本轮 ' + Quiz.items.length + ' 题，答对 ' + Quiz.right + ' 题 · 魔力 +' + gain + unlockNote + '</p>' +
    '<div style="display:flex;gap:10px;justify-content:center;margin-top:18px;flex-wrap:wrap">' +
    '<button class="tbtn accent" id="qAgain">🔄 再来一轮</button>' +
    '<button class="tbtn" id="qGoWord">📚 去背生词</button>' +
    '<button class="tbtn" id="qGoMap">🗺️ 回地图</button></div></div>';
  var wrongs = Quiz.items.filter(function (it, i) { return i < Quiz.right; });
  $('#quizBody').innerHTML = html;
  var a = $('#qAgain'); if (a) a.addEventListener('click', function () { startQuiz(); });
  var b = $('#qGoWord'); if (b) b.addEventListener('click', function () { setTab('words'); });
  var m = $('#qGoMap'); if (m) m.addEventListener('click', function () { setTab('map'); });
}

/* ---------------- 记忆面板 ---------------- */
function renderMemory(les) {
  var due = dueCards();
  var today = fmtDate(Date.now());
  var streak = calcStreak();
  var html = '';
  html += '<div class="grid3" style="margin-bottom:16px">' +
    '<div class="card stat"><div class="v" style="color:var(--accent)">' + due.length + '</div><div class="k">今日待复习卡片</div></div>' +
    '<div class="card stat"><div class="v" style="color:var(--accent-2)">' + masteredCount() + '</div><div class="k">已掌握词汇</div></div>' +
    '<div class="card stat"><div class="v" style="color:var(--accent-3)">' + streak + '</div><div class="k">连续学习天数</div></div>' +
    '</div>';

  html += '<div class="card accent"><h3>🧠 间隔重复 · 今日复习队列 <span class="tag">艾宾浩斯遗忘曲线 + Leitner 盒</span></h3>';
  if (!due.length) {
    html += '<div class="empty"><div class="big">🎉</div>今天没有到期的卡片。去「练习」或「生词」里学习新词吧。</div>';
  } else {
    var c = due[0];
    html += '<div class="memcard" id="memCard" style="max-width:420px;margin:0 auto 6px"><div class="w" id="memW">' + esc(c.w) + '</div>' +
      '<div class="zh blur" id="memZh">' + esc(c.zh || '') + '</div></div>' +
      '<div style="text-align:center;font-size:12px;color:var(--text-faint)">剩余 ' + (due.length - 1) + ' 张 · 点击卡片显示释义</div>';
    html += '<div class="grade-row" id="gradeRow">' +
      '<button class="gbtn g0" data-g="0">忘记<small>10 分钟后再来</small></button>' +
      '<button class="gbtn g1" data-g="1">困难<small>半天后再来</small></button>' +
      '<button class="gbtn g2" data-g="2">一般<small>' + BOX_DAYS[Math.min(4, (c.box || 0) + 1)] + ' 天后</small></button>' +
      '<button class="gbtn g3" data-g="3">简单<small>' + BOX_DAYS[Math.min(4, (c.box || 0) + 2)] + ' 天后</small></button>' +
      '</div>';
  }
  html += '</div>';

  var boxes = [0, 0, 0, 0, 0]; Object.keys(State.srs).forEach(function (k) { var b = State.srs[k].box || 0; boxes[Math.min(4, b)]++; });
  html += '<div class="card"><h3>📦 Leitner 记忆盒 <span class="tag">盒子越深，间隔越长</span></h3><div class="leitner">';
  BOX_DAYS.forEach(function (d, i) {
    html += '<div class="lbox"><b>' + boxes[i] + '</b><small>第 ' + (i + 1) + ' 盒 · ' + d + ' 天</small></div>';
  });
  html += '</div><div class="hint">① 卡片从第 1 盒开始，答对进入下一盒（间隔 1→2→4→8→15 天）；答错则退回前一盒。<br>② 「练习」里的错词会自动进入错词本，并按 10 分钟 / 半天 / 1 天 / … 的节奏重现。<br>③ 结合「课文填空」与「听写」做主动回忆，比反复朗读的记忆效率高 3–5 倍。</div></div>';

  var wrongKeys = Object.keys(State.wrong);
  html += '<div class="card"><h3>📕 错词本 <span class="tag">共 ' + wrongKeys.length + ' 个</span></h3>';
  if (!wrongKeys.length) html += '<div style="color:var(--text-faint);font-size:13px">暂无错词，保持住！</div>';
  else {
    html += '<div class="word-grid">' + wrongKeys.slice(0, 60).map(function (k) {
      var w = State.wrong[k];
      return '<div class="word starred" data-w="' + esc(w.w) + '"><div class="w">' + esc(w.w) + '</div><div class="zh">' + esc(w.zh) + '</div><span class="speak">🔊</span><span class="master">错 ' + w.n + ' 次</span></div>';
    }).join('') + '</div>';
  }
  html += '</div>';

  /* 语境记忆：在本课课文中定位生词 */
  html += '<div class="card"><h3>🧩 语境记忆卡片 <span class="tag">把单词放回原句，联结记忆</span></h3>';
  var ctx = [];
  (les.vocab || []).slice(0, 12).forEach(function (v) {
    var s = null;
    (les.text || []).forEach(function (p) {
      if (!s && new RegExp('\\b' + v.w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(p)) {
        s = splitSentences(p).filter(function (x) { return new RegExp('\\b' + v.w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(x); })[0] || p.slice(0, 160);
      }
    });
    ctx.push('<div class="memcard" data-w="' + esc(v.w) + '" data-zh="' + esc(v.zh) + '" style="text-align:left">' +
      '<div class="w" style="font-size:16px">' + esc(v.w) + ' <span class="pos">' + esc(v.zh) + '</span></div>' +
      '<div style="font-family:var(--font-en);font-size:13px;color:var(--text-dim);margin-top:6px;line-height:1.6">' + esc(s || '（本课未在原文中出现该词）') + '</div></div>');
  });
  html += '<div class="mem-grid">' + ctx.join('') + '</div></div>';
  return html;
}

function calcStreak() {
  var days = (State.stats.days || []).slice().sort();
  if (!days.length) return 0;
  var n = 0, cur = new Date();
  var set = {}; days.forEach(function (d) { set[d] = 1; });
  for (var i = 0; i < 400; i++) {
    var key = fmtDate(cur.getTime());
    if (set[key]) { n++; cur.setDate(cur.getDate() - 1); }
    else if (i === 0) { cur.setDate(cur.getDate() - 1); } else break;
  }
  return n;
}

/* ---------------- 学习地图（闯关解锁） ---------------- */
function renderMap() {
  checkAch();
  var st = flowStats();
  var stage = FLOW.stageOf(State.buddy.magic || 0);
  var pct = st.total ? Math.round(st.done * 100 / st.total) : 0;
  var html = '<div class="card accent"><h3>🗺️ 学习地图 <span class="tag">练习 ≥60 分通关，自动解锁下一课</span></h3>' +
    '<div class="map-top">' +
    '<div class="buddy-mini"><span class="buddy-ico">' + stage.stage.icon + '</span>' +
    '<div><b>' + esc(State.buddy.name || 'Buddy') + '</b><small>' + stage.stage.name + ' · 魔力 ' + (State.buddy.magic || 0) + '</small></div></div>' +
    '<div class="map-stats"><span>已完成 <b>' + st.done + '</b> / ' + st.total + ' 课</span>' +
    '<span>掌握词汇 <b>' + st.mastered + '</b></span><span>连续 <b>' + st.streak + '</b> 天</span></div>' +
    '</div>' +
    '<div class="progress" style="margin-top:12px"><i style="width:' + pct + '%;background:linear-gradient(90deg,var(--accent),var(--accent-2))"></i></div>' +
    '<div class="hint" style="margin-top:8px">总进度 ' + pct + '%' + (State.settings.unlockAll ? ' · 已开启「全部解锁」' : '') + '</div>' +
    '</div>';

  State.books.forEach(function (b, bi) {
    var meta = BOOK_META[b.book] || {};
    var d = st.bookDone[b.book] || 0;
    html += '<div class="card"><h3><span class="book-dot" style="background:' + (meta.color || '#f0a35e') + '"></span> ' +
      esc(meta.title || ('第' + b.book + '册')) + ' <span class="tag">' + d + ' / ' + b.lessons.length + '</span></h3><div class="map-grid">';
    b.lessons.forEach(function (l, li) {
      var p = progOf(l), open = isUnlocked(bi, li), cur = (bi === State.bi && li === State.li);
      var cls = p.done ? 'done' : (open ? 'open' : 'locked');
      html += '<button class="mnode ' + cls + (cur ? ' cur' : '') + '" data-bi="' + bi + '" data-li="' + li + '"' + (open ? '' : ' disabled') + '>' +
        '<span class="mno">' + l.no + '</span><span class="mti">' + esc(l.enTitle) + '</span>' +
        '<span class="mst">' + (p.done ? '✅ ' + (p.best || 0) + '%' : (open ? '可学习' : '🔒 未解锁')) + '</span></button>';
    });
    html += '</div></div>';
  });
  return html;
}

/* ---------------- 成长面板（Buddy / 成就 / 词卡 / 证书） ---------------- */
function renderGrowth() {
  checkAch();
  var st = flowStats();
  var stage = FLOW.stageOf(State.buddy.magic || 0);
  var total = st.total, done = st.done;
  var pct = total ? Math.round(done * 100 / total) : 0;
  var masteredTotal = Object.keys(State.srs).length;
  var wpct = masteredTotal ? Math.round(st.mastered * 100 / masteredTotal) : 0;
  var html = '';

  html += '<div class="card accent"><h3>🐣 Buddy 成长 <span class="tag">魔力来自：答题、收藏词卡、完成课程</span></h3>' +
    '<div class="buddy">' +
    '<div class="buddy-ico big">' + stage.stage.icon + '</div>' +
    '<div class="buddy-info"><b>' + esc(State.buddy.name || 'Buddy') + '</b>' +
    '<div class="buddy-stage">' + stage.stage.name + ' · ' + stage.stage.desc + '</div>' +
    '<div class="progress" style="margin:10px 0"><i style="width:' + stage.pct + '%;background:linear-gradient(90deg,var(--accent),var(--accent-3))"></i></div>' +
    '<div class="hint" style="margin:0">魔力 ' + (State.buddy.magic || 0) +
    (stage.next ? ' · 再得 ' + stage.toNext + ' 魔力进化为「' + stage.next.name + '」' : ' · 已是最终形态') + '</div></div></div>' +
    '<div class="name-row">' +
    '<label>学习者名字 <input id="learnerName" type="text" value="' + esc(State.buddy.learner || '') + '" placeholder="写上你的名字"></label>' +
    '<label>Buddy 名字 <input id="buddyName" type="text" value="' + esc(State.buddy.name || 'Buddy') + '"></label>' +
    '</div></div>';

  html += '<div class="grid3" style="margin-bottom:16px">';
  html += '<div class="card"><div class="ring" style="background:conic-gradient(var(--accent) ' + pct * 3.6 + 'deg, var(--panel-2) 0)"><span>' + pct + '%</span></div>' +
    '<div style="text-align:center;font-size:13px;color:var(--text-dim)">课程完成度 ' + done + '/' + total + '</div></div>';
  html += '<div class="card"><div class="ring" style="background:conic-gradient(var(--accent-2) ' + wpct * 3.6 + 'deg, var(--panel-2) 0)"><span>' + st.mastered + '</span></div>' +
    '<div style="text-align:center;font-size:13px;color:var(--text-dim)">已掌握词汇 / ' + masteredTotal + '</div></div>';
  html += '<div class="card"><div class="ring" style="background:conic-gradient(var(--accent-3) ' + Math.min(100, (State.stats.qRight || 0)) * 3.6 + 'deg, var(--panel-2) 0)"><span>' + (State.stats.qRight || 0) + '</span></div>' +
    '<div style="text-align:center;font-size:13px;color:var(--text-dim)">累计答对题数 / 共练 ' + (State.stats.quiz || 0) + ' 题</div></div>';
  html += '</div>';

  var got = Object.keys(State.ach).length;
  html += '<div class="card"><h3>🏆 成就 <span class="tag">已解锁 ' + got + ' / ' + FLOW.ACH.length + '</span></h3><div class="ach-grid">';
  FLOW.ACH.forEach(function (a) {
    var on = !!State.ach[a.key];
    html += '<div class="ach' + (on ? ' on' : '') + '"><span class="ai">' + a.icon + '</span><b>' + esc(a.name) + '</b><small>' + esc(a.desc) + '</small></div>';
  });
  html += '</div></div>';

  var cardKeys = Object.keys(State.cards);
  html += '<div class="card"><h3>🃏 词卡收藏 <span class="tag">共 ' + cardKeys.length + ' 张 · 在课文里点单词即可收藏</span></h3>';
  if (!cardKeys.length) html += '<div style="color:var(--text-faint);font-size:13px">还没有词卡。在「课文」里点击任意单词，查到释义后点「☆ 收藏词卡」。</div>';
  else html += '<div class="word-grid">' + cardKeys.slice(0, 60).map(function (k) {
    var c = State.cards[k];
    return '<div class="word" data-w="' + esc(c.w) + '"><div class="w">' + esc(c.w) + '</div><div class="zh">' + esc(c.zh || '') + '</div><span class="speak">🔊</span></div>';
  }).join('') + '</div>';
  html += '</div>';

  html += '<div class="card"><h3>🎓 学习证书</h3>' +
    '<div class="hint" style="margin-top:0">完成任意课程后即可生成当前档案的学习证书（PNG 图片，可保存或打印）。</div>' +
    '<button class="tbtn accent" id="btnCert">🖼 生成学习证书</button></div>';

  html += '<div class="card"><h3>📚 分册进度</h3>';
  State.books.forEach(function (b) {
    var meta = BOOK_META[b.book] || {};
    var d = st.bookDone[b.book] || 0;
    var p = b.lessons.length ? Math.round(d * 100 / b.lessons.length) : 0;
    html += '<div style="margin-bottom:14px"><div style="display:flex;font-size:13px;margin-bottom:6px"><span style="flex:1">' + esc(meta.title || ('第' + b.book + '册')) + '</span><span style="color:var(--text-faint)">' + d + '/' + b.lessons.length + ' · ' + p + '%</span></div>' +
      '<div class="progress"><i style="width:' + p + '%;background:linear-gradient(90deg,' + (meta.color || '#f0a35e') + ',rgba(255,255,255,.25))"></i></div></div>';
  });
  html += '</div>';

  html += '<div class="card"><h3>🗂 最近学习</h3>';
  var recent = Object.keys(State.progress).map(function (k) { return { k: k, p: State.progress[k] }; })
    .filter(function (x) { return x.p.last; }).sort(function (a, b) { return b.p.last - a.p.last; }).slice(0, 12);
  if (!recent.length) html += '<div style="color:var(--text-faint);font-size:13px">还没有学习记录</div>';
  else recent.forEach(function (x) {
    html += '<div class="sr-item" data-goto="' + x.k + '"><span class="bk">' + x.k + '</span><span style="flex:1">' + (x.p.done ? '✅ ' : '') + '最近 ' + fmtDate(x.p.last) + '</span><span style="color:var(--text-faint)">最佳 ' + (x.p.best || 0) + '%</span></div>';
  });
  html += '</div>';
  html += '<div class="card"><h3>⌨️ 快捷键</h3><div class="hint">' +
    '<kbd>←</kbd> / <kbd>→</kbd> 上一课 / 下一课 · <kbd>1</kbd>–<kbd>6</kbd> 切换标签 · <kbd>空格</kbd> 播放/停止课文 · <kbd>Ctrl</kbd>+<kbd>K</kbd> 搜索</div></div>';
  return html;
}

function makeCertificate() {
  var st = flowStats(), stage = FLOW.stageOf(State.buddy.magic || 0);
  var cv = document.createElement('canvas');
  FLOW.drawCertificate(cv, {
    learner: State.buddy.learner || '学习者', done: st.done, mastered: st.mastered, best: st.best,
    streak: st.streak, buddyName: State.buddy.name || 'Buddy', buddyIcon: stage.stage.icon,
    stageName: stage.stage.name, date: fmtDate(Date.now())
  });
  var a = document.createElement('a');
  a.download = '新概念英语-学习证书-' + fmtDate(Date.now()) + '.png';
  a.href = cv.toDataURL('image/png');
  document.body.appendChild(a); a.click(); a.remove();
  toast('🎓 证书已生成并下载');
}
/* ---------------- 渲染主区 ---------------- */
function renderLesson() {
  var les = currentLesson(); if (!les) return;
  var meta = BOOK_META[les.book] || {};
  document.title = '第' + les.book + '册 第' + les.no + '课 · ' + les.enTitle + ' — 新概念英语学习台';
  var hero = '<div class="lesson-hero">' +
    '<div class="crumb"><span class="chip" style="background:' + (meta.color || '#f0a35e') + '22;color:' + (meta.color || '#f0a35e') + '">' + esc(meta.title || ('第' + les.book + '册')) + '</span>' +
    '<span>Lesson ' + les.no + '</span><span>·</span><span>' + esc(les.zhTitle || '') + '</span></div>' +
    '<div class="hero-title"><h2>' + esc(les.enTitle) + '</h2><span class="zh">' + esc(les.zhTitle || '') + '</span>' +
    '<div class="hero-actions">' +
    '<button class="tbtn" id="prevL">← 上一课</button><button class="tbtn" id="nextL">下一课 →</button>' +
    '</div></div>' +
    '<div class="hero-meta">' +
    '<span class="meta-chip">📚 ' + (les.vocab || []).length + ' 个生词</span>' +
    '<span class="meta-chip">📄 ' + (les.text || []).length + ' 段课文</span>' +
    '<span class="meta-chip">❓ ' + (les.questions || []).length + ' 个问题</span>' +
    '<span class="meta-chip">🇨🇳 ' + (les.translation || []).length + ' 段译文</span>' +
    '</div></div>';

  var tabs = [['map', '🗺️ 地图'], ['text', '📖 课文'], ['words', '🔤 生词'], ['quiz', '✍️ 练习'], ['memory', '🧠 记忆'], ['growth', '🏆 成长']];
  var tabHtml = '<div class="tabs">' + tabs.map(function (t, i) {
    return '<button class="tab' + (State.tab === t[0] ? ' active' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>';
  }).join('') + '</div>';

  var body = '';
  if (State.tab === 'map') body = renderMap();
  else if (State.tab === 'text') body = renderText(les);
  else if (State.tab === 'words') body = renderWords(les);
  else if (State.tab === 'quiz') body = renderQuiz(les);
  else if (State.tab === 'memory') body = renderMemory(les);
  else body = renderGrowth();

  $('#main').innerHTML = (State.tab === 'map' ? '' : hero) + tabHtml + '<div class="panel" id="panel">' + body + '</div>';
  renderSidebar();
  bindLessonEvents(les);
  if (State.tab === 'quiz') {
    if (!Quiz.items.length || Quiz.lessonId !== les.id) startQuiz();
    else renderQuizItem();
  }
}

function setTab(t) { State.tab = t; renderLesson(); }

function bindLessonEvents(les) {
  $$('.tab').forEach(function (b) { b.addEventListener('click', function () { setTab(b.dataset.tab); }); });
  var p = $('#prevL'); if (p) p.addEventListener('click', function () { selectLesson(State.bi, State.li - 1); });
  var n = $('#nextL'); if (n) n.addEventListener('click', function () { selectLesson(State.bi, State.li + 1); });

  /* 课文交互：点单词查词，点标点/空格朗读整句 */
  var reader = $('#reader');
  if (reader) {
    $$('.sent', reader).forEach(function (s) {
      s.addEventListener('click', function (e) {
        if (e.target && e.target.classList.contains('w')) return;
        playSentenceEl(s);
        bumpStat({ spoken: (State.stats.spoken || 0) + 1 });
      });
    });
    $$('.w', reader).forEach(function (w) {
      w.addEventListener('click', function (e) { e.stopPropagation(); openWordPop(w); });
    });
  }
  bindSpeedSeg();
  bindShadow(les);
  var bp = $('#btnPlay'); if (bp) bp.addEventListener('click', function () { playLesson(les); });
  var bs = $('#btnStop'); if (bs) bs.addEventListener('click', function () { Speech.stop(); $$('.speaking').forEach(function (e) { e.classList.remove('speaking'); }); });
  var bpr = $('#btnPrev'); if (bpr) bpr.addEventListener('click', function () { stepSentence(les, -1); });
  var bnx = $('#btnNext'); if (bnx) bnx.addEventListener('click', function () { stepSentence(les, 1); });
  var rt = $('#rate'); if (rt) rt.addEventListener('input', function () { State.settings.rate = +rt.value; LS.set(K.set, State.settings); });
  var vs = $('#voiceEn'); if (vs) {
    var curV = State.settings.netVoiceEn || 'en-GB-SoniaNeural';
    vs.innerHTML = TTS_PRESETS.en.map(function (p) {
      return '<option value="' + esc(p.id) + '"' + (curV === p.id ? ' selected' : '') + '>' + esc(p.label) + '</option>';
    }).join('');
    vs.addEventListener('change', function () { State.settings.netVoiceEn = vs.value; LS.set(K.set, State.settings); });
  }
  Speech.refreshUI();
  var lp = $('#loopSel'); if (lp) { lp.value = String(State.settings.loop || 1); lp.addEventListener('change', function () { State.settings.loop = +lp.value; LS.set(K.set, State.settings); }); }
  var tz = $('#toggleZh'); if (tz) {
    tz.checked = !!State.settings.showZh;
    tz.addEventListener('change', function () { State.settings.showZh = tz.checked; LS.set(K.set, State.settings); renderLesson(); });
  }
  var bf = $('#btnFile'); if (bf) bf.addEventListener('click', function () { pickLocalAudio(les); });
  var bfo = $('#btnFolder'); if (bfo) bfo.addEventListener('click', pickAudioFolder);
  var ba = $('#btnAuto');
  if (ba) {
    var akey = audioKey(les.book, les.no);
    if (State.audioMap && State.audioMap[akey]) {
      ba.style.display = 'inline-flex';
      ba.addEventListener('click', function () {
        if (State.audioEl) { try { State.audioEl.pause(); } catch (e) {} }
        State.audioEl = new Audio(State.audioMap[akey]);
        State.audioEl.play();
        toast('🎧 播放官方音频：' + State.audioMapNames[akey]);
      });
    } else {
      /* 官方音频：一次性读取 audio/ 目录列表，避免逐课探测产生 404 */
      ba.style.display = 'none';
      probeAudioFiles().then(function (map) {
        var src = map[akey];
        if (!src) return;
        ba.style.display = 'inline-flex';
        ba.addEventListener('click', function () {
          if (State.audioEl) { try { State.audioEl.pause(); } catch (e) {} }
          State.audioEl = new Audio(src);
          State.audioEl.play();
          toast('🎧 播放官方音频：' + src);
        });
      });
    }
  }
  var bd = $('#btnDone'); if (bd) bd.addEventListener('click', function () {
    var pr = progOf(les); setProg(les, { done: !pr.done }); markDay(); toast(!pr.done ? '✅ 已标记完成' : '已取消完成标记'); renderLesson();
  });
  var bra = $('#btnReadAll'); if (bra) bra.addEventListener('click', function () { readBoth(les); });

  /* 生词交互 */
  var wg = $('#wGrid');
  if (wg) {
    var wstat = $('#wStat');
    var upd = function () {
      var n = $$('.word', wg).length, m = $$('.word', wg).filter(function (w) { return (cardOf(w.dataset.w) || {}).box >= 3; }).length;
      if (wstat) wstat.textContent = '共 ' + n + ' 词 · 已掌握 ' + m;
    };
    upd();
    var mask = $('#wMask'); if (mask) mask.addEventListener('change', function () { $$('.word .zh', wg).forEach(function (z) { z.classList.toggle('mask', mask.checked); }); });
    var only = $('#wOnlyNew'); if (only) only.addEventListener('change', function () {
      $$('.word', wg).forEach(function (w) { var c = cardOf(w.dataset.w); var ok = !c || c.box < 3; w.style.display = only.checked && ok ? 'none' : ''; });
    });
    $$('.word', wg).forEach(function (w) {
      w.addEventListener('click', function (e) {
        if (e.target.classList.contains('star')) {
          var isW = !!State.wrong[norm(w.dataset.w)];
          if (isW) { delete State.wrong[norm(w.dataset.w)]; toast('已移出错词本'); }
          else { addWrong(w.dataset.w, w.dataset.zh); toast('已加入错词本'); }
          LS.set(K.wrong, State.wrong); renderLesson(); return;
        }
        Speech.speak(w.dataset.w);
        ensureCard(w.dataset.w, { zh: w.dataset.zh, id: lessonKey(les.book, les.no) });
      });
    });
    var ws = $('#wSpeakAll'); if (ws) ws.addEventListener('click', function () {
      var list = $$('.word', wg).map(function (w) { return w.dataset.w; });
      speakSequence(list, function () {});
    });
  }

  /* 练习模式切换 */
  $$('[data-qm]').forEach(function (b) { b.addEventListener('click', function () { Quiz.mode = b.dataset.qm; Quiz.items = []; renderLesson(); }); });
  var qn = $('#qNew'); if (qn) qn.addEventListener('click', function () { startQuiz(); });

  /* 记忆面板 */
  var mc = $('#memCard');
  if (mc) mc.addEventListener('click', function () { $('#memZh').classList.toggle('blur'); });
  $$('#gradeRow .gbtn').forEach(function (b) {
    b.addEventListener('click', function () {
      var due = dueCards(); if (!due.length) return;
      gradeCard(due[0], +b.dataset.g); markDay();
      toast('已记录，下次复习：' + fmtDate(due[0].due));
      renderLesson();
    });
  });
  $$('[data-goto]').forEach(function (r) {
    r.addEventListener('click', function () {
      var id = r.dataset.goto, m2 = /B(\d+)-L(\d+)/.exec(id); if (!m2) return;
      for (var i = 0; i < State.books.length; i++) {
        if (State.books[i].book === +m2[1]) { selectLesson(i, +m2[2] - 1); return; }
      }
    });
  });
  /* 记忆面板中的词卡朗读 */
  $$('.memcard[data-w]').forEach(function (c) {
    c.addEventListener('click', function () { Speech.speak(c.dataset.w); ensureCard(c.dataset.w, { zh: c.dataset.zh }); });
  });
  /* 错词本朗读 */
  $$('.word[data-w]').forEach(function (w) {
    if (!$('#wGrid')) w.addEventListener('click', function () { Speech.speak(w.dataset.w); });
  });

  /* 学习地图：点击节点进入课程 */
  $$('.mnode').forEach(function (n) {
    n.addEventListener('click', function () {
      if (n.disabled) { toast('🔒 该课尚未解锁，先完成上一课的练习（≥60 分）'); return; }
      selectLesson(+n.dataset.bi, +n.dataset.li);
      setTab('text');
    });
  });

  /* 成长面板：改名 / 证书 */
  var ln = $('#learnerName'); if (ln) ln.addEventListener('change', function () { State.buddy.learner = ln.value.trim(); LS.set(K.buddy, State.buddy); toast('已保存名字'); });
  var bn = $('#buddyName'); if (bn) bn.addEventListener('change', function () { State.buddy.name = bn.value.trim() || 'Buddy'; LS.set(K.buddy, State.buddy); renderSidebar(); toast('Buddy 已改名'); });
  var bc = $('#btnCert'); if (bc) bc.addEventListener('click', makeCertificate);
}

function startQuiz() {
  var les = currentLesson();
  Quiz.lessonId = les ? les.id : '';
  Quiz.items = buildQuiz(les, Quiz.mode, 10);
  Quiz.idx = 0; Quiz.right = 0; Quiz.answered = false;
  renderQuizItem();
}

/* ---------------- 播放 ---------------- */
function lessonSentences(les) {
  var out = [];
  (les.text || []).forEach(function (p, pi) { splitSentences(p).forEach(function (s, si) { out.push({ s: s, p: pi, si: si }); }); });
  return out;
}
function highlightSentence(item) {
  $$('.sent').forEach(function (x) { x.classList.remove('speaking'); });
  var el = $('.sent[data-p="' + item.p + '"][data-s="' + item.si + '"]');
  if (el) { el.classList.add('speaking'); }
}
/* ---------------- 学习流：逐词高亮 / 点词查词 / 跟读录音 ---------------- */
function sentElOf(item) { return $('.sent[data-p="' + item.p + '"][data-s="' + item.si + '"]'); }

/* 朗读一个句子（带逐词高亮） */
function playSentenceEl(sentEl, opts) {
  opts = opts || {};
  var scope = $('#reader') || document;
  $$('.sent', scope).forEach(function (x) { x.classList.remove('speaking'); });
  $$('.w.hl', scope).forEach(function (x) { x.classList.remove('hl'); });
  if (!sentEl) return;
  sentEl.classList.add('speaking');
  var spans = $$('.w', sentEl);
  var tokens = FLOW.tokenize(sentEl.textContent);
  var wordTokens = tokens.filter(function (t) { return t.word; });
  var spanByTok = {};
  wordTokens.forEach(function (t, j) { spanByTok[t.i] = spans[j]; });
  var mapCache = null;
  Speech.speakTimed(sentEl.textContent, {
    rate: opts.rate,
    onWord: function (idx, list) {
      if (!mapCache) mapCache = FLOW.align(tokens, list);
      spans.forEach(function (x) { x.classList.remove('hl'); });
      if (idx < 0 || !list[idx]) return;
      var target = list[idx], tokIdx = null;
      Object.keys(mapCache).forEach(function (k) { if (mapCache[k].t === target.t) tokIdx = +k; });
      var sp = tokIdx !== null ? spanByTok[tokIdx] : null;
      if (sp) sp.classList.add('hl');
    },
    onEnd: function () {
      sentEl.classList.remove('speaking');
      spans.forEach(function (x) { x.classList.remove('hl'); });
      opts.onEnd && opts.onEnd();
    }
  });
}
function playSentenceItem(item, opts) {
  var el = sentElOf(item);
  if (el) playSentenceEl(el, opts); else Speech.speak(item.s, opts || {});
}

/* 点词查词弹窗 */
function closeWordPop() { var p = $('#wordPop'); if (p) p.classList.remove('on'); }
function openWordPop(wEl) {
  var word = wEl.dataset.w || wEl.textContent;
  var hit = FLOW.lookup(ensureDict(), word);
  var pop = $('#wordPop');
  if (!pop) {
    pop = document.createElement('div');
    pop.id = 'wordPop'; pop.className = 'word-pop';
    pop.addEventListener('click', function (e) { e.stopPropagation(); });
    document.body.appendChild(pop);
  }
  var sent = wEl.closest('.sent');
  var base = hit ? hit.entry.w : word;
  var inCards = !!State.cards[norm(base)];
  pop.innerHTML = '<div class="wp-head"><b class="wp-word">' + esc(word) + '</b>' +
    (hit && hit.entry.pos ? '<span class="wp-pos">' + esc(hit.entry.pos) + '</span>' : '') +
    '<button class="wp-x" id="wpClose" aria-label="关闭">✕</button></div>' +
    (hit
      ? '<div class="wp-zh">' + esc(hit.entry.zh) + '</div>' +
        (hit.matched ? '<div class="wp-base">原型：' + esc(hit.entry.w) + '</div>' : '') +
        '<div class="wp-from">第 ' + hit.entry.book + ' 册 · 第 ' + hit.entry.no + ' 课</div>'
      : '<div class="wp-zh wp-none">全书词表里没有这个词</div>') +
    '<div class="wp-actions">' +
    '<button class="ctrl" id="wpSay">🔊 读单词</button>' +
    (sent ? '<button class="ctrl" id="wpSent">▶ 读整句</button>' : '') +
    (hit ? '<button class="ctrl' + (inCards ? ' primary' : '') + '" id="wpCard">' + (inCards ? '★ 已收藏' : '☆ 收藏词卡') + '</button>' : '') +
    '</div>';
  var r = wEl.getBoundingClientRect();
  pop.classList.add('on');
  pop.style.top = (r.bottom + window.scrollY + 8) + 'px';
  pop.style.left = Math.max(8, Math.min(r.left + window.scrollX, window.innerWidth - 320)) + 'px';
  $('#wpClose').onclick = closeWordPop;
  $('#wpSay').onclick = function () { Speech.speak(base); };
  if (sent) $('#wpSent').onclick = function () { closeWordPop(); playSentenceEl(sent); };
  if (hit) $('#wpCard').onclick = function () {
    var added = saveCard(base, hit.entry);
    toast(added ? '⭐ 已加入词卡（魔力 +1）' : '已从词卡移除');
    closeWordPop();
  };
}

/* 分段跟读：听示范 → 录音 → 回放 */
function bindShadow(les) {
  var sel = $('#shPara'); if (!sel) return;
  sel.innerHTML = (les.text || []).map(function (p, i) { return '<option value="' + i + '">第 ' + (i + 1) + ' 段</option>'; }).join('');
  var rec = null, chunks = [], url = null, recording = false;
  var hint = $('#shHint'), btnRec = $('#shRec'), btnPlay = $('#shPlay');
  $('#shListen').onclick = function () { Speech.speak((les.text || [])[+sel.value] || ''); };
  btnRec.onclick = function () {
    if (recording) { if (rec) rec.stop(); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast('当前浏览器不支持录音'); return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      chunks = [];
      rec = new MediaRecorder(stream);
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = function () {
        stream.getTracks().forEach(function (t) { t.stop(); });
        if (url) URL.revokeObjectURL(url);
        url = URL.createObjectURL(new Blob(chunks, { type: 'audio/webm' }));
        btnPlay.disabled = false;
        btnRec.textContent = '⏺ 开始录音';
        hint.textContent = '录音完成，点「回放我的录音」听自己';
        recording = false;
      };
      rec.start(); recording = true;
      btnRec.textContent = '⏹ 停止录音';
      hint.textContent = '正在录音…请朗读所选段落';
    }).catch(function () { toast('需要允许麦克风权限才能录音'); });
  };
  btnPlay.onclick = function () { if (url) new Audio(url).play(); };
}

/* 三档语速 */
function bindSpeedSeg() {
  $$('#speedSeg .seg-btn').forEach(function (b) {
    b.onclick = function () {
      State.settings.rate = +b.dataset.rate; LS.set(K.set, State.settings);
      $$('#speedSeg .seg-btn').forEach(function (x) { x.classList.toggle('on', x === b); });
      var rt = $('#rate'); if (rt) rt.value = State.settings.rate;
    };
  });
}

function playLesson(les) {
  Speech.stop();
  var sents = lessonSentences(les), i = 0;
  var loop = State.settings.loop || 1;
  function speakAt(idx) {
    if (idx >= sents.length) { $$('.speaking').forEach(function (e) { e.classList.remove('speaking'); }); toast('✅ 全文朗读完成'); return; }
    var cur = sents[idx];
    var rounds = 0;
    function nextRound() {
      if (rounds >= loop) { i = idx + 1; setTimeout(function () { speakAt(i); }, 300); return; }
      rounds++;
      playSentenceItem(cur, { onEnd: function () { setTimeout(nextRound, 380); } });
    }
    nextRound();
  }
  speakAt(0);
}
function stepSentence(les, dir) {
  var sents = lessonSentences(les); if (!sents.length) return;
  State._sentIdx = Math.max(0, Math.min(sents.length - 1, (State._sentIdx || 0) + dir));
  var cur = sents[State._sentIdx];
  Speech.stop();
  playSentenceItem(cur);
}
function speakSequence(list, done) {
  var i = 0;
  (function next() {
    if (i >= list.length) { done && done(); return; }
    var t = list[i++];
    Speech.speak(t, { onEnd: function () { setTimeout(next, 260); } });
  })();
}
function readBoth(les) {
  var items = [];
  (les.text || []).forEach(function (p) { splitSentences(p).forEach(function (s) { items.push({ t: s, l: 'en' }); }); });
  var i = 0;
  (function next() {
    if (i >= items.length) { toast('✅ 中英对照朗读完成'); return; }
    var it = items[i++];
    Speech.speak(it.t, { onEnd: function () { setTimeout(next, 320); } });
  })();
}
function pickLocalAudio(les) {
  var inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'audio/*';
  inp.onchange = function () {
    var f = inp.files[0]; if (!f) return;
    if (State.audioEl) { try { State.audioEl.pause(); } catch (e) {} }
    State.audioEl = new Audio(URL.createObjectURL(f));
    State.audioEl.play();
    toast('🎧 播放本地音频：' + f.name);
  };
  inp.click();
}
/* 选择整个音频文件夹：audio/b1/01.mp3 形式，自动映射到对应课程 */
function pickAudioFolder() {
  var inp = document.createElement('input');
  inp.type = 'file'; inp.webkitdirectory = true; inp.multiple = true;
  inp.onchange = function () {
    var map = {}, names = {}, n = 0;
    for (var i = 0; i < inp.files.length; i++) {
      var f = inp.files[i];
      var rel = f.webkitRelativePath || f.name;
      var m = /b(\d)[^\d]{1,6}(\d{1,3})\.(mp3|m4a|wav|ogg|aac)$/i.exec(rel);
      if (!m) m = /b(\d)-(\d{1,3})\.(mp3|m4a|wav|ogg|aac)$/i.exec(f.name);
      if (!m) m = /[^\d](\d{1,3})\.(mp3|m4a|wav|ogg|aac)$/i.exec(f.name);
      if (!m) continue;
      var key = 'B' + m[1] + '-L' + (m[2].length < 2 ? '0' + m[2] : m[2]);
      if (map[key]) continue;
      map[key] = URL.createObjectURL(f); names[key] = rel; n++;    }
    State.audioMap = map; State.audioMapNames = names;
    toast('已载入 ' + n + ' 个音频（刷新页面后需重新选择）');
    renderLesson();
  };
  inp.click();
}
/* 一次性读取 audio/ 目录树，解析出各册各课已存在的音频文件。
   避免逐课 new Audio() 探测导致大量 404；结果缓存在 State.audioFiles。
   支持两种命名：
     1) audio\b1\01.mp3     （分册子目录，课号两位）
     2) audio\b1-01.mp3     （扁平命名）
*/
function probeAudioFiles() {
  if (State.audioFiles) return Promise.resolve(State.audioFiles);
  var empty = {};
  if (location.protocol === 'file:') {
    State.audioFiles = empty;           // file:// 下无法列目录，用「📂 音频文件夹」替代
    return Promise.resolve(empty);
  }
  var get = function (u) {
    return fetch(u, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.text() : ''; })
      .catch(function () { return ''; });
  };
  var parse = function (html, book) {
    var out = {}, re = /href="([^"]+\.(?:mp3|m4a|wav|ogg|aac))"/gi, m;
    while ((m = re.exec(html || '')) !== null) {
      var full = m[1].replace(/^\.\//, '');
      var nm = decodeURIComponent(full.split('/').pop());
      var mm = book ? /^(\d{1,3})\./.exec(nm) : /^b(\d)[^\d]{1,6}(\d{1,3})\./i.exec(nm);
      if (!mm) continue;
      var bk = book, no = mm[1];
      if (!book) { bk = mm[1]; no = mm[2]; }
      var key = 'B' + bk + '-L' + (no.length < 2 ? '0' + no : no);
      if (!out[key]) out[key] = 'audio/' + full;
    }
    return out;
  };
  return get('audio/').then(function (root) {
    var subs = [], re = /href="(b\d+)\/"/gi, m;
    while ((m = re.exec(root || '')) !== null) {
      var bk = /^b(\d+)$/i.exec(m[1]);
      if (bk) subs.push({ dir: m[1], book: bk[1] });
    }
    var flat = parse(root, null);
    return Promise.all(subs.map(function (s) {
      return get('audio/' + s.dir + '/').then(function (h) { return parse(h, s.book); });
    })).then(function (list) {
      var map = flat;
      list.forEach(function (o) { for (var k in o) { if (!map[k]) map[k] = o[k]; } });
      State.audioFiles = map;
      return map;
    });
  }).catch(function () {
    State.audioFiles = empty; return empty;
  });
}

/* ---------------- 导航 ---------------- */
function selectLesson(bi, li) {
  var b = State.books[bi]; if (!b) return;
  li = Math.max(0, Math.min(b.lessons.length - 1, li));
  if (!isUnlocked(bi, li)) { toast('🔒 该课尚未解锁，先完成上一课的练习（≥60 分）'); return; }
  State.bi = bi; State.li = li; State._sentIdx = 0;
  Speech.stop();
  markDay();
  renderLesson();
  $('#main').scrollTop = 0;
  var sb = $('#sidebar'); if (sb) sb.classList.remove('open');   /* 移动端选课后自动收起目录 */
}

/* ---------------- 搜索 ---------------- */
function doSearch(q) {
  q = norm(q); if (!q || q.length < 1) { $('#searchPanel').classList.remove('on'); return; }
  var res = [];
  State.books.forEach(function (b) {
    b.lessons.forEach(function (l) {
      if (norm(l.enTitle).indexOf(q) >= 0 || norm(l.zhTitle).indexOf(q) >= 0) {
        res.push({ b: b.book, n: l.no, t: l.enTitle, z: l.zhTitle, kind: 'lesson' });
      }
      (l.vocab || []).forEach(function (v) {
        if (norm(v.w).indexOf(q) >= 0 || norm(v.zh).indexOf(q) >= 0) {
          res.push({ b: b.book, n: l.no, t: v.w, z: v.zh, kind: 'word' });
        }
      });
    });
  });
  var html = res.slice(0, 40).map(function (r) {
    return '<div class="sr-item" data-b="' + r.b + '" data-n="' + r.n + '" data-kind="' + r.kind + '"><span class="bk">' + (r.kind === 'word' ? '词' : '课') + '</span>' +
      '<span style="flex:1"><b>' + esc(r.t) + '</b> <span style="color:var(--text-faint)">' + esc(r.z) + '</span></span>' +
      '<span style="color:var(--text-faint)">B' + r.b + '-L' + r.n + '</span></div>';
  }).join('') || '<div class="empty" style="padding:20px">无匹配结果</div>';
  var p = $('#searchPanel');
  p.innerHTML = '<div class="card" style="margin:0;max-height:60vh;overflow:auto">' + html + '</div>';
  p.classList.add('on');
  $$('.sr-item', p).forEach(function (it) {
    it.addEventListener('click', function () {
      for (var i = 0; i < State.books.length; i++) {
        if (State.books[i].book === +it.dataset.b) { selectLesson(i, +it.dataset.n - 1); break; }
      }
      p.classList.remove('on'); $('#q').value = '';
    });
  });
}

/* ---------------- 提示 ---------------- */
function toast(msg) {
  var wrap = $('#toasts');
  var el = document.createElement('div');
  el.className = 'toast'; el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(function () { el.style.opacity = '0'; el.style.transform = 'translateX(20px)'; el.style.transition = '.3s'; }, 2200);
  setTimeout(function () { el.remove(); }, 2600);
}

/* ---------------- 主题 / 设置 ---------------- */
function applyTheme() {
  document.documentElement.setAttribute('data-theme', State.theme);
  var b = $('#themeBtn'); if (b) b.textContent = State.theme === 'dark' ? '☀️' : '🌙';
}
function openSettings() {
  var m = $('#settingsModal');
  var mode = State.settings.ttsMode || 'auto';
  var curEn = State.settings.netVoiceEn || 'en-GB-SoniaNeural';
  var curZh = State.settings.netVoiceZh || 'zh-CN-XiaoxiaoNeural';
  var optEn = TTS_PRESETS.en.map(function (p) { return '<option value="' + esc(p.id) + '"' + (curEn === p.id ? ' selected' : '') + '>' + esc(p.label) + '</option>'; }).join('');
  var optZh = TTS_PRESETS.zh.map(function (p) { return '<option value="' + esc(p.id) + '"' + (curZh === p.id ? ' selected' : '') + '>' + esc(p.label) + '</option>'; }).join('');
  m.innerHTML = '<div class="modal"><h3>⚙️ 设置</h3>' +
    '<div class="set-row"><div class="lbl">语音引擎</div><select id="setTtsMode">' +
    '<option value="auto"' + (mode === 'auto' ? ' selected' : '') + '>网络语音优先（推荐）</option>' +
    '<option value="online"' + (mode === 'online' ? ' selected' : '') + '>仅用网络语音</option>' +
    '<option value="system"' + (mode === 'system' ? ' selected' : '') + '>仅用系统语音（离线）</option>' +
    '</select></div>' +
    '<div class="set-row"><div class="lbl">英语音色（朗读课文）</div><select id="setNetEn">' + optEn + '</select></div>' +
    '<div class="set-row"><div class="lbl">中文音色（译文朗读）</div><select id="setNetZh">' + optZh + '</select></div>' +
    '<div class="set-row"><div class="lbl">默认语速 <b id="rateVal">' + (State.settings.rate || 0.9) + '</b></div><input type="range" id="setRate" min="0.5" max="1.4" step="0.05" value="' + (State.settings.rate || 0.9) + '" style="width:160px"></div>' +
    '<div class="set-row"><div class="lbl">朗读重复遍数</div><select id="setLoop"><option value="1">1 遍</option><option value="2">2 遍</option><option value="3">3 遍</option></select></div>' +
    '<div class="set-row"><div class="lbl">解锁全部课程（跳过闯关限制）</div><label style="display:flex;align-items:center;gap:8px;font-size:13px"><input type="checkbox" id="setUnlockAll"' + (State.settings.unlockAll ? ' checked' : '') + '> 允许直接学习任意一课</label></div>' +
    '<div class="set-row"><div class="lbl">立即复习当前课生词（加入记忆库）</div><button class="tbtn accent" id="seedAll">加入</button></div>' +
    '<div class="hint">🔊 当前引擎：<b>' + esc(Speech.engine) + '</b>。朗读优先使用微软 Edge 神经网络语音（需启动本地服务「启动学习台.cmd」），不可用时自动降级到 Google / 百度在线语音，最后才用浏览器系统语音。若你有正版教材配套 MP3，可在「课文」页点击「📁 本地音频」直接载入播放。</div>' +
    '<div style="margin-top:18px;display:flex;gap:9px;justify-content:flex-end"><button class="tbtn" id="setClose">关闭</button></div></div>';
  m.classList.add('on');
  $('#setLoop').value = String(State.settings.loop || 1);
  $('#setRate').addEventListener('input', function () { $('#rateVal').textContent = this.value; State.settings.rate = +this.value; LS.set(K.set, State.settings); });
  $('#setTtsMode').addEventListener('change', function () { State.settings.ttsMode = this.value; LS.set(K.set, State.settings); Speech.refreshUI(); });
  $('#setNetEn').addEventListener('change', function () { State.settings.netVoiceEn = this.value; LS.set(K.set, State.settings); });
  $('#setNetZh').addEventListener('change', function () { State.settings.netVoiceZh = this.value; LS.set(K.set, State.settings); });
  $('#setLoop').addEventListener('change', function () { State.settings.loop = +this.value; LS.set(K.set, State.settings); });
  var ua = $('#setUnlockAll');
  if (ua) ua.addEventListener('change', function () { State.settings.unlockAll = ua.checked; LS.set(K.set, State.settings); toast(ua.checked ? '已解锁全部课程' : '已恢复闯关解锁'); renderLesson(); });
  $('#setClose').addEventListener('click', function () { m.classList.remove('on'); });
  $('#seedAll').addEventListener('click', function () {
    var les = currentLesson(); if (!les) return;
    (les.vocab || []).forEach(function (v) { ensureCard(v.w, { zh: v.zh, pos: v.pos, id: lessonKey(les.book, les.no) }); });
    toast('✅ 已加入 ' + (les.vocab || []).length + ' 个词到记忆库');
  });
}

/* ---------------- 全局错误显示 ---------------- */
function showError(msg) {
  var el = document.getElementById('errbar');
  if (!el) {
    el = document.createElement('div');
    el.id = 'errbar';
    el.style.cssText = 'position:fixed;left:0;right:0;top:64px;z-index:99;background:#f2726b;color:#1b0b09;padding:9px 16px;font-size:12.5px;font-family:var(--font-mono);white-space:pre-wrap';
    document.body.appendChild(el);
  }
  el.textContent = '⚠️ ' + msg;
}

/* ---------------- 初始化 ---------------- */
function init() {
  window.addEventListener('error', function (e) { showError('脚本错误: ' + (e.message || '') + '  @' + (e.filename || '').split('/').pop() + ':' + (e.lineno || '')); });
  State.theme = (LS.get(K.set, {}).theme) || 'dark';
  applyTheme();
  Speech.init();
  renderSidebar();
  renderLesson();
  markDay();

  $('#themeBtn').addEventListener('click', function () {
    State.theme = State.theme === 'dark' ? 'light' : 'dark';
    State.settings.theme = State.theme; LS.set(K.set, State.settings); applyTheme();
  });
  $('#setBtn').addEventListener('click', openSettings);
  $('#reviewBtn').addEventListener('click', function () { setTab('memory'); });
  $('#progBtn').addEventListener('click', function () { setTab('growth'); });
  var menuBtn = $('#menuBtn');
  if (menuBtn) menuBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    $('#sidebar').classList.toggle('open');
  });
  document.addEventListener('click', function (e) {
    var sb = $('#sidebar');
    if (sb && sb.classList.contains('open') && !e.target.closest('#sidebar') && !e.target.closest('#menuBtn')) sb.classList.remove('open');
  });
  var q = $('#q');
  q.addEventListener('input', function () { doSearch(q.value); });
  q.addEventListener('focus', function () { if (q.value) doSearch(q.value); });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.top-search') && !e.target.closest('#searchPanel')) $('#searchPanel').classList.remove('on');
  });
  $('#settingsModal').addEventListener('click', function (e) { if (e.target.id === 'settingsModal') e.currentTarget.classList.remove('on'); });

  document.addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (e.ctrlKey && e.key.toLowerCase() === 'k') { e.preventDefault(); q.focus(); return; }
    if (e.key === 'ArrowLeft') { selectLesson(State.bi, State.li - 1); }
    else if (e.key === 'ArrowRight') { selectLesson(State.bi, State.li + 1); }
    else if (e.key === ' ') { e.preventDefault(); var les = currentLesson(); if (les) playLesson(les); }
    else if (['1', '2', '3', '4', '5'].indexOf(e.key) >= 0) {
      var tabs = ['map', 'text', 'words', 'quiz', 'memory', 'growth'];
      setTab(tabs[+e.key - 1]);
    }
  });
  window.addEventListener('beforeunload', function () { LS.set(K.set, State.settings); });
}

document.addEventListener('DOMContentLoaded', init);
})();
