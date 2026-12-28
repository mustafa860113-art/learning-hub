/* ===========================================================
   新概念英语 · 学习流增强模块（参考 Magic English Buddy 的学习流）
   提供：全书词典索引 / 词形还原查词 / 句子分词 / 逐词时间戳对齐 /
        Buddy 成长阶段 / 成就定义 / 学习证书绘制
   =========================================================== */
window.NCE_FLOW = (function () {
  'use strict';

  /* ---------- 1. 全书词典索引 ---------- */
  function buildDict(books) {
    var dict = {};
    (books || []).forEach(function (b) {
      (b.lessons || []).forEach(function (l) {
        (l.vocab || []).forEach(function (v) {
          if (!v || !v.w) return;
          var key = String(v.w).toLowerCase().trim();
          if (!key) return;
          if (!dict[key]) {
            dict[key] = { w: v.w, pos: v.pos || '', zh: v.zh || '', id: l.id, book: b.book, no: l.no };
          }
        });
      });
    });
    return dict;
  }

  /* ---------- 2. 词形还原（轻量规则） ---------- */
  function candidates(word) {
    var w = String(word || '').toLowerCase().replace(/[^a-z']/g, '');
    if (!w) return [];
    var out = [w];
    var push = function (x) { if (x && x.length > 1 && out.indexOf(x) < 0) out.push(x); };
    // 名词复数
    if (/ies$/.test(w)) push(w.slice(0, -3) + 'y');
    if (/es$/.test(w)) push(w.slice(0, -2));
    if (/s$/.test(w) && !/ss$/.test(w)) push(w.slice(0, -1));
    // 动词过去式 / 分词
    if (/ied$/.test(w)) push(w.slice(0, -3) + 'y');
    if (/ed$/.test(w)) {
      push(w.slice(0, -2));
      push(w.slice(0, -1));
      if (/(.)\1ed$/.test(w)) push(w.slice(0, -3));
    }
    if (/ing$/.test(w)) {
      push(w.slice(0, -3));
      push(w.slice(0, -3) + 'e');
      if (/(.)\1ing$/.test(w)) push(w.slice(0, -4));
    }
    // 比较级 / 最高级 / 副词
    if (/er$/.test(w)) { push(w.slice(0, -2)); push(w.slice(0, -1)); }
    if (/est$/.test(w)) { push(w.slice(0, -3)); push(w.slice(0, -2)); }
    if (/ly$/.test(w)) push(w.slice(0, -2));
    // 所有格
    if (/'s$/.test(w)) push(w.slice(0, -2));
    return out;
  }

  function lookup(dict, word) {
    var cs = candidates(word);
    for (var i = 0; i < cs.length; i++) {
      if (dict[cs[i]]) return { entry: dict[cs[i]], base: cs[i], matched: i > 0 };
    }
    return null;
  }

  /* ---------- 3. 句子分词（保留标点与空白） ---------- */
  function tokenize(sentence) {
    var out = [], re = /([A-Za-z][A-Za-z'’-]*)|([^A-Za-z]+)/g, m, i = 0;
    while ((m = re.exec(sentence))) {
      if (m[1]) out.push({ i: i++, s: m[1], word: true });
      else out.push({ i: -1, s: m[2], word: false });
    }
    return out;
  }

  /* ---------- 4. 词级时间戳 → 文本词对齐 ---------- */
  function align(tokens, timings) {
    // tokens: tokenize() 结果；timings: [{t,d,w}]；返回 {tokenIndex: {t,d}}
    var map = {}, wi = 0;
    var words = tokens.filter(function (x) { return x.word; });
    (timings || []).forEach(function (tm) {
      var key = String(tm.w || '').toLowerCase().replace(/[^a-z']/g, '');
      if (!key) return;
      for (var k = wi; k < words.length; k++) {
        var tk = String(words[k].s).toLowerCase().replace(/[^a-z']/g, '');
        if (tk === key || tk.indexOf(key) === 0 || key.indexOf(tk) === 0) {
          map[words[k].i] = { t: tm.t, d: tm.d };
          wi = k + 1;
          return;
        }
      }
    });
    return map;
  }

  /* ---------- 5. Buddy 成长阶段 ---------- */
  var STAGES = [
    { key: 'egg', name: '魔法蛋', need: 0, icon: '🥚', desc: '一颗等待孵化的魔法蛋' },
    { key: 'hatch', name: '小雏龙', need: 100, icon: '🐣', desc: '破壳而出，开始好奇张望' },
    { key: 'young', name: '幼龙', need: 500, icon: '🐲', desc: '学会飞行，陪你读遍全书' },
    { key: 'dragon', name: '魔法龙', need: 1500, icon: '🐉', desc: '精通英语的魔法伙伴' }
  ];
  function stageOf(magic) {
    var cur = STAGES[0];
    STAGES.forEach(function (s) { if (magic >= s.need) cur = s; });
    var idx = STAGES.indexOf(cur), next = STAGES[idx + 1] || null;
    return {
      stage: cur, index: idx, next: next,
      pct: next ? Math.round((magic - cur.need) / (next.need - cur.need) * 100) : 100,
      toNext: next ? next.need - magic : 0
    };
  }

  /* ---------- 6. 成就定义 ---------- */
  var ACH = [
    { key: 'first', icon: '🌱', name: '第一步', desc: '完成第 1 课', test: function (s) { return s.done >= 1; } },
    { key: 'ten', icon: '📚', name: '十课达成', desc: '累计完成 10 课', test: function (s) { return s.done >= 10; } },
    { key: 'fifty', icon: '🏅', name: '五十课达成', desc: '累计完成 50 课', test: function (s) { return s.done >= 50; } },
    { key: 'hundred', icon: '👑', name: '百课达成', desc: '累计完成 100 课', test: function (s) { return s.done >= 100; } },
    { key: 'perfect', icon: '💯', name: '满分时刻', desc: '练习拿到 100 分', test: function (s) { return s.best >= 100; } },
    { key: 'words50', icon: '🔤', name: '词汇小能手', desc: '掌握 50 个单词', test: function (s) { return s.mastered >= 50; } },
    { key: 'words300', icon: '📖', name: '词汇达人', desc: '掌握 300 个单词', test: function (s) { return s.mastered >= 300; } },
    { key: 'streak3', icon: '🔥', name: '三天连学', desc: '连续学习 3 天', test: function (s) { return s.streak >= 3; } },
    { key: 'streak7', icon: '⚡', name: '一周不辍', desc: '连续学习 7 天', test: function (s) { return s.streak >= 7; } },
    { key: 'streak30', icon: '🌟', name: '月度坚持', desc: '连续学习 30 天', test: function (s) { return s.streak >= 30; } },
    { key: 'cards20', icon: '🃏', name: '集卡新手', desc: '收藏 20 张词卡', test: function (s) { return s.cards >= 20; } },
    { key: 'book1', icon: '🎓', name: '第一册通关', desc: '完成第一册全部课程', test: function (s) { return s.bookDone[1] >= s.bookTotal[1]; } }
  ];

  /* ---------- 7. 学习证书绘制 ---------- */
  function drawCertificate(canvas, info) {
    var W = 1400, H = 990;
    canvas.width = W; canvas.height = H;
    var g = canvas.getContext('2d');
    var grad = g.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#1a2238'); grad.addColorStop(1, '#0f1526');
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    // 外框
    g.strokeStyle = '#f0a35e'; g.lineWidth = 6; g.strokeRect(40, 40, W - 80, H - 80);
    g.strokeStyle = 'rgba(240,163,94,.35)'; g.lineWidth = 2; g.strokeRect(58, 58, W - 116, H - 116);
    // 标题
    g.fillStyle = '#f0a35e'; g.textAlign = 'center';
    g.font = '700 54px Georgia, "Times New Roman", serif';
    g.fillText('Certificate of Achievement', W / 2, 190);
    g.font = '600 30px "PingFang SC","Microsoft YaHei",sans-serif';
    g.fillStyle = '#e8ecf6';
    g.fillText('新概念英语 · 学习成就证书', W / 2, 250);
    // 主体
    g.fillStyle = '#9aa4bf'; g.font = '400 28px "PingFang SC","Microsoft YaHei",sans-serif';
    g.fillText('兹证明', W / 2, 340);
    g.fillStyle = '#ffffff'; g.font = '700 64px "PingFang SC","Microsoft YaHei",sans-serif';
    g.fillText(info.learner || '学习者', W / 2, 430);
    g.fillStyle = '#9aa4bf'; g.font = '400 28px "PingFang SC","Microsoft YaHei",sans-serif';
    g.fillText('在《新概念英语》学习中取得以下成绩', W / 2, 510);
    // 指标
    var items = [
      ['已完成课程', info.done + ' 课'],
      ['掌握单词', info.mastered + ' 个'],
      ['最高成绩', (info.best || 0) + ' 分'],
      ['连续学习', info.streak + ' 天']
    ];
    var bw = 250, gap = 40, total = items.length * bw + (items.length - 1) * gap;
    var x0 = (W - total) / 2;
    items.forEach(function (it, i) {
      var x = x0 + i * (bw + gap);
      g.fillStyle = 'rgba(255,255,255,.06)';
      g.fillRect(x, 570, bw, 150);
      g.strokeStyle = 'rgba(240,163,94,.4)'; g.lineWidth = 2; g.strokeRect(x, 570, bw, 150);
      g.fillStyle = '#f0a35e'; g.font = '700 46px Georgia, serif';
      g.fillText(it[1], x + bw / 2, 645);
      g.fillStyle = '#9aa4bf'; g.font = '400 24px "PingFang SC","Microsoft YaHei",sans-serif';
      g.fillText(it[0], x + bw / 2, 690);
    });
    // Buddy
    g.font = '64px "Segoe UI Emoji","Apple Color Emoji",sans-serif';
    g.fillText(info.buddyIcon || '🐉', W / 2, 800);
    g.fillStyle = '#9aa4bf'; g.font = '400 24px "PingFang SC","Microsoft YaHei",sans-serif';
    g.fillText('伙伴：' + (info.buddyName || 'Buddy') + ' · ' + (info.stageName || ''), W / 2, 845);
    g.fillStyle = '#6b7590'; g.font = '400 22px "PingFang SC","Microsoft YaHei",sans-serif';
    g.fillText('颁发日期：' + (info.date || ''), W / 2, 900);
  }

  return {
    buildDict: buildDict, candidates: candidates, lookup: lookup,
    tokenize: tokenize, align: align,
    STAGES: STAGES, stageOf: stageOf, ACH: ACH,
    drawCertificate: drawCertificate
  };
})();
