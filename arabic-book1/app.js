(() => {
  const DATA = window.ARABIC_COURSE_DATA || {};
  // 兼容单册旧结构与全 5 册新结构
  const BOOKS = Array.isArray(DATA.books) && DATA.books.length
    ? DATA.books
    : [{
        bookId: 1,
        name: "第 1 册",
        fullTitle: DATA.bookTitle || "新编阿拉伯语 · 第1册",
        titleAr: DATA.bookTitleAr || "اللُّغَةُ الْعَرَبِيَّةُ الْجَدِيدَةُ — الْجُزْءُ الْأَوَّلُ",
        lessons: DATA.lessons || []
      }];

  const ALPHABET_28 = [
    { g: "أ / ا", name: "الْأَلِفُ", forms: "ا ـا", place: "后喉音（声门塞音）", ipa: "[ʔ] / [a:]", sun: false },
    { g: "ب", name: "الْبَاءُ", forms: "ب بـ ـبـ ـب", place: "双唇浊塞音", ipa: "[b]", sun: false },
    { g: "ت", name: "التَّاءُ", forms: "ت تـ ـتـ ـت", place: "舌端齿龈清塞音", ipa: "[t]", sun: true },
    { g: "ث", name: "الثَّاءُ", forms: "ث ثـ ـثـ ـث", place: "齿间清擦音", ipa: "[θ]", sun: true },
    { g: "ج", name: "الْجِيمُ", forms: "ج جـ ـجـ ـج", place: "舌面浊塞擦音", ipa: "[dʒ]", sun: false },
    { g: "ح", name: "الْحَاءُ", forms: "ح حـ ـحـ ـح", place: "上喉壁清擦音", ipa: "[ħ]", sun: false },
    { g: "خ", name: "الْخَاءُ", forms: "خ خـ ـخـ ـخ", place: "软腭清擦音", ipa: "[x]", sun: false },
    { g: "د", name: "الدَّالُ", forms: "د ـد", place: "舌端齿龈浊塞音", ipa: "[d]", sun: true },
    { g: "ذ", name: "الذَّالُ", forms: "ذ ـذ", place: "齿间浊擦音", ipa: "[ð]", sun: true },
    { g: "ر", name: "الرَّاءُ", forms: "ر ـر", place: "舌尖前颤音", ipa: "[r]", sun: true },
    { g: "ز", name: "الزَّايُ", forms: "ز ـز", place: "舌端齿龈浊擦音", ipa: "[z]", sun: true },
    { g: "س", name: "السِّينُ", forms: "س سـ ـسـ ـس", place: "舌端齿龈清擦音", ipa: "[s]", sun: true },
    { g: "ش", name: "الشِّينُ", forms: "ش شـ ـشـ ـش", place: "舌面清擦音", ipa: "[ʃ]", sun: true },
    { g: "ص", name: "الصَّادُ", forms: "ص صـ ـصـ ـص", place: "舌端顶音清擦音", ipa: "[sˤ]", sun: true },
    { g: "ض", name: "الضَّادُ", forms: "ض ضـ ـضـ ـض", place: "舌尖顶音浊塞音", ipa: "[dˤ]", sun: true },
    { g: "ط", name: "الطَّاءُ", forms: "ط طـ ـطـ ـط", place: "舌尖顶音清塞音", ipa: "[tˤ]", sun: true },
    { g: "ظ", name: "الظَّاءُ", forms: "ظ ظـ ـظـ ـظ", place: "齿间顶音浊擦音", ipa: "[ðˤ]", sun: true },
    { g: "ع", name: "الْعَيْنُ", forms: "ع عـ ـعـ ـع", place: "上喉壁浊擦音", ipa: "[ʕ]", sun: false },
    { g: "غ", name: "الْغَيْنُ", forms: "غ غـ ـغـ ـغ", place: "软腭浊擦音", ipa: "[ɣ]", sun: false },
    { g: "ف", name: "الْفَاءُ", forms: "ف فـ ـفـ ـف", place: "唇齿清擦音", ipa: "[f]", sun: false },
    { g: "ق", name: "الْقَافُ", forms: "ق قـ ـقـ ـق", place: "舌根小舌清塞音", ipa: "[q]", sun: false },
    { g: "ك", name: "الْكَافُ", forms: "ك كـ ـكـ ـك", place: "软腭清塞音", ipa: "[k]", sun: false },
    { g: "ل", name: "اللَّامُ", forms: "ل لـ ـلـ ـل", place: "舌尖前颚边音", ipa: "[l]", sun: true },
    { g: "م", name: "الْمِيمُ", forms: "م مـ ـمـ ـم", place: "双唇鼻音", ipa: "[m]", sun: false },
    { g: "ن", name: "النُّونُ", forms: "ن نـ ـنـ ـن", place: "舌尖齿龈鼻音", ipa: "[n]", sun: true },
    { g: "ه", name: "الْهَاءُ", forms: "ه هـ ـهـ ـه", place: "后喉清擦音", ipa: "[h]", sun: false },
    { g: "و", name: "الْوَاوُ", forms: "و ـو", place: "双唇浊擦音/长音", ipa: "[w] / [u:]", sun: false },
    { g: "ي", name: "الْيَاءُ", forms: "ي يـ ـيـ ـي", place: "舌面浊擦音/长音", ipa: "[j] / [i:]", sun: false }
  ];

  const SIGNS_13 = [
    { cat: "静符 (1)", sym: "بْ", name: "السُّكُونُ", ipa: "无元音", desc: "加在字母上方，表示只发该辅音本音（静音）" },
    { cat: "动符 (3)", sym: "بَ", name: "الْفَتْحَةُ（开口符）", ipa: "[a / ʌ]", desc: "半开口，舌面自然，短元音" },
    { cat: "动符 (3)", sym: "بِ", name: "الْكَسْرَةُ（齐齿符）", ipa: "[i]", desc: "唇型扁平，舌位高抬，短元音" },
    { cat: "动符 (3)", sym: "بُ", name: "الضَّمَّةُ（合口符）", ipa: "[u]", desc: "双唇收圆前突，舌位高抬，短元音" },
    { cat: "长音符 (3)", sym: "بَا", name: "الْفَتْحَةُ الْمَمْدُودَةُ", ipa: "[a:]", desc: "开口长音，约为开口符三倍时长" },
    { cat: "长音符 (3)", sym: "بِي", name: "الْكَسْرَةُ الْمَمْدُودَةُ", ipa: "[i:]", desc: "齐齿长音，约为齐齿符三倍时长" },
    { cat: "长音符 (3)", sym: "بُو", name: "الضَّمَّةُ الْمَمْدُودَةُ", ipa: "[u:]", desc: "合口长音，约为合口符三倍时长" },
    { cat: "软音符 (2)", sym: "بَيْ", name: "اللَّيْنُ (ـَيْ)", ipa: "[ai / ei]", desc: "开口符 + يْ 合成，口型由半张转扁平" },
    { cat: "软音符 (2)", sym: "بَوْ", name: "اللَّيْنُ (ـَوْ)", ipa: "[au]", desc: "开口符 + وْ 合成，口型由半张转收圆" },
    { cat: "鼻音符 (3)", sym: "بًا", name: "تَنْوِينُ الْفَتْحِ", ipa: "[an]", desc: "开口符 + نْ 合成，泛指宾格标志" },
    { cat: "鼻音符 (3)", sym: "بٍ", name: "تَنْوِينُ الْكَسْرِ", ipa: "[in]", desc: "齐齿符 + نْ 合成，泛指属格标志" },
    { cat: "鼻音符 (3)", sym: "بٌ", name: "تَنْوِينُ الضَّمِّ", ipa: "[un]", desc: "合口符 + نْ 合成，泛指主格标志" },
    { cat: "叠音符 (1)", sym: "بَّ", name: "الشَّدَّةُ（第3课）", ipa: "[bb]", desc: "表示同一辅音“静符+动符”重叠连读" }
  ];

  // 迁移旧版第1册完成状态与学习记忆点数据
  const legacyDone = JSON.parse(localStorage.getItem("ar_completed") || "[]");
  const savedV2 = JSON.parse(localStorage.getItem("ar_completed_v2") || "null");
  const initialCompleted = savedV2 || legacyDone.map(id => `1:${id}`);
  function safeLoadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  const state = {
    currentBookId: BOOKS[0]?.bookId || 1,
    currentLessonId: null, // null = 首页
    activeTab: "all",
    navFilter: "all", // all | unread | in-progress | done
    showTashkeel: true,
    vocabQuizMode: false,
    showAnswers: false,
    audioTrackIndex: 0,
    audioRate: parseFloat(localStorage.getItem("ar_audio_rate") || "1"),
    arScale: parseFloat(localStorage.getItem("ar_scale") || "1"),
    theme: localStorage.getItem("ar_theme") || "light",
    completed: new Set(initialCompleted),
    visited: new Set(safeLoadJson("ar_visited_v1", [])),
    secDone: new Set(safeLoadJson("ar_sec_done_v1", [])),
    bookmark: safeLoadJson("ar_bookmark_v1", null),
    lastStudy: safeLoadJson("ar_last_study_v1", null),
    audioPos: safeLoadJson("ar_audio_pos_v1", {}),
    flashcards: [],
    cardIndex: 0
  };

  function getCurrentBook() {
    return BOOKS.find(b => b.bookId === state.currentBookId) || BOOKS[0];
  }

  function unitKey(bookId, lessonId) {
    return `${bookId}:${lessonId}`;
  }

  function secDoneKey(bookId, lessonId, secKey) {
    return `${bookId}:${lessonId}:${secKey}`;
  }

  function getSectionDoneStats(bookId, lesson) {
    const secs = lesson?.sections || [];
    const total = secs.length;
    const done = secs.filter(s => state.secDone.has(secDoneKey(bookId, lesson.id, s.key))).length;
    return { done, total };
  }

  function getUnitStatus(bookId, lesson) {
    const key = unitKey(bookId, lesson.id);
    if (state.completed.has(key)) return "done";
    const { done } = getSectionDoneStats(bookId, lesson);
    if (done > 0 || state.visited.has(key)) return "in-progress";
    return "unread";
  }

  function formatTimeAgo(ts) {
    if (!ts) return "";
    const diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diff < 60) return "刚刚";
    if (diff < 3600) return `${Math.floor(diff / 60)} 分钟前`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} 小时前`;
    return `${Math.floor(diff / 86400)} 天前`;
  }

  function formatAudioSec(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, "0")}`;
  }

  function saveLastStudy(patch = {}) {
    if (!state.currentLessonId) return;
    const prev = state.lastStudy && state.lastStudy.bookId === state.currentBookId && state.lastStudy.lessonId === state.currentLessonId
      ? state.lastStudy
      : {};
    state.lastStudy = {
      ...prev,
      bookId: state.currentBookId,
      lessonId: state.currentLessonId,
      time: Date.now(),
      ...patch
    };
    localStorage.setItem("ar_last_study_v1", JSON.stringify(state.lastStudy));
    updateResumeButton();
  }

  function getResumeTarget() {
    // 优先使用用户手动设置的书签，其次使用自动记录的上次学习位置
    const candidate = state.bookmark || state.lastStudy;
    if (!candidate) return null;
    const book = BOOKS.find(b => b.bookId === candidate.bookId);
    const lesson = book?.lessons.find(l => l.id === candidate.lessonId);
    if (!book || !lesson) return null;
    return {
      ...candidate,
      isBookmark: Boolean(state.bookmark),
      book,
      lesson
    };
  }

  function updateResumeButton() {
    const btn = document.getElementById("resumeStudyBtn");
    if (!btn) return;
    const target = getResumeTarget();
    if (!target) {
      btn.classList.add("hidden");
      return;
    }
    btn.classList.remove("hidden");
    const secLabel = target.secTitle ? ` · ${target.secTitle}` : "";
    btn.textContent = target.isBookmark ? "🔖 回到书签" : "📍 继续学习";
    btn.title = `${target.book.name} ${target.lesson.lesson_num}：${target.lesson.title_zh}${secLabel}`;
  }

  function jumpToResumeTarget() {
    const target = getResumeTarget();
    if (!target) return;
    openLesson(target.bookId, target.lessonId, {
      scrollToSecKey: target.secKey || null,
      scrollY: target.secKey ? null : (target.scrollY || 0)
    });
  }

  const TASHKEEL_RE = /[\u064B-\u065F\u0670]/g;
  const ARABIC_RUN_RE = /([\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]+(?:[\s\u060C\u061B\u061F\u0640\u064B-\u065F\u0670،؛؟!.,\-:：«»—]+[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]+)*)/g;

  function stripTashkeel(str) {
    return state.showTashkeel ? str : str.replace(TASHKEEL_RE, "");
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function speakArabic(text) {
    if (!("speechSynthesis" in window)) return;
    const clean = text.replace(/[^\u0600-\u06FF\s،؟!]/g, " ").trim();
    if (!clean) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = "ar-SA";
    utter.rate = 0.85;
    window.speechSynthesis.speak(utter);
  }

  function cleanSpeakText(raw) {
    return String(raw || "")
      .replace(/<br\s*\/?>/gi, " ")
      .replace(/[`*_~]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function formatInline(raw) {
    // 过滤行尾附带的（【校补说明】...）及斜体 *【校补说明】...* 注记
    const cleaned = String(raw || "")
      .replace(/\s*[（(]【(?:缺页)?(?:校补|校对|勘误)说明】[^）)]*[）)]/g, "")
      .replace(/[，,；;]?\s*\*【(?:缺页)?(?:校补|校对|勘误)说明】[^*]*\*/g, "");
    let s = escapeHtml(stripTashkeel(cleaned));
    // 还原 Markdown 单元格/对话中的 <br> 换行标签
    s = s.replace(/&lt;br\s*\/?&gt;/gi, "<br />");
    s = s.replace(/`([^`]+)`/g, (_, code) => {
      if (/[\u0600-\u06FF]/.test(code)) {
        return `<code class="ar-span" dir="rtl">${code}</code>`;
      }
      return `<code>${code}</code>`;
    });
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/\*([^*]+)\*/g, "<em>$1</em>");
    const parts = s.split(/(<[^>]+>)/g);
    let inCode = false;
    return parts.map(part => {
      if (part.startsWith("<code")) inCode = true;
      else if (part.startsWith("</code")) inCode = false;
      if (part.startsWith("<") || inCode) return part;
      return part.replace(ARABIC_RUN_RE, m => `<span class="ar-span" dir="rtl">${m}</span>`);
    }).join("");
  }

  function isPureArabic(text) {
    const t = String(text || "");
    return /[\u0600-\u06FF]/.test(t) && !/[\u4e00-\u9fff]/.test(t);
  }

  // 识别“纯阿语主句/题干 + 末尾括号中文译注”结构（兼容加粗与末尾冒号），拆分为双层分行块
  function splitArabicWithTrailingZh(text) {
    const raw = String(text || "").trim();
    const unwrapped = /^\*\*([\s\S]+)\*\*$/.test(raw) ? raw.slice(2, -2).trim() : raw;
    const m = unwrapped.match(/^(.+?)\s*[（(]([^（）()]*[\u4e00-\u9fff][^（）()]*)[）)]\s*[:：.。]?\s*$/);
    if (!m) return null;
    const arPart = m[1].trim().replace(/[:：]\s*$/, "").trim();
    const zhPart = m[2].trim();
    if (!isPureArabic(arPart)) return null;
    return { arPart, zhPart };
  }

  function renderBilingualBlock(arPart, zhPart) {
    const speakBtn = /[\u0600-\u06FF]/.test(arPart)
      ? ` <button class="speak-inline" data-speak="${escapeHtml(cleanSpeakText(arPart))}" title="朗读">🔊</button>`
      : "";
    return `<div class="bilingual-line"><div class="ar-line" dir="rtl">${formatInline(arPart)}${speakBtn}</div><div class="zh-sub">${formatInline(zhPart)}</div></div>`;
  }

  function classifyTableCol(header, rows, colIdx) {
    const h = String(header || "").trim();
    const isZhHeader = /(中文|释义|翻译|译文|说明|备注|课次|语法|词性|音标|要点|功能|序号|编号|类别|操作)/.test(h)
      && !/(阿拉伯语|阿语|阿文|原文)/.test(h);
    if (isZhHeader) return "ltr";

    let nonEmpty = 0;
    let hasArCount = 0;
    let pureArCount = 0;
    let pureArLenSum = 0;
    for (const r of rows) {
      const cell = (r[colIdx] || "").trim();
      if (!cell || cell === "—" || cell === "-" || cell === "/") continue;
      nonEmpty++;
      if (/[\u0600-\u06FF]/.test(cell)) hasArCount++;
      if (isPureArabic(cell)) {
        pureArCount++;
        const stripped = cell.replace(TASHKEEL_RE, "").replace(/[`*_~()\s،؛؟.,\-—/]/g, "");
        pureArLenSum += stripped.length;
      }
    }

    const isCenterHeader = /^(字母|符号|静音|静符|短音|动符|长音|软音|鼻音|叠音|单写|与后连写|与前后连写|与前连写|词首|词中|词尾|独立|过去式|现在式|命令式|双数|复数|单数|阴性|阳性|词根|词形|示例)$/.test(h)
      || /(单写|与后连写|与前后连写|与前连写|静音|短音|长音|软音|鼻音)/.test(h);
    if (isCenterHeader && hasArCount > 0) return "ar-center";

    const isArProseHeader = isPureArabic(h)
      || /(阿拉伯语|阿语|阿文|原文|圣训|经文|例句|例词|句子|课文|对话|词条|词汇|词组|短语|谚语|格言)/.test(h);
    if (isArProseHeader) return "ar-col";

    if (nonEmpty > 0 && pureArCount / nonEmpty >= 0.7) {
      const avgLen = pureArLenSum / pureArCount;
      return avgLen <= 6 ? "ar-center" : "ar-col";
    }
    return "ltr";
  }

  function renderMarkdown(md, secKey = "") {
    // 过滤所有校补/校对/勘误说明行（含引用块、缩进引用行与独立说明条目），其余内容原样保留
    const lines = md
      .replace(/\r\n/g, "\n")
      .split("\n")
      .filter(l => !/^\s*(?:>|[-*•]|\d+\.)\s*\*{0,2}【(?:缺页)?(?:校补|校对|勘误)说明】/.test(l));
    const out = [];
    // 课前概览固定为中文主导的统一左对齐导读区
    const allowRtlBlock = secKey !== "overview";
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();
      if (!trimmed) { i++; continue; }
      if (/^---+$/.test(trimmed)) { out.push("<hr />"); i++; continue; }
      const headingMatch = trimmed.match(/^(#{1,6})\s+(.*)$/);
      if (headingMatch) {
        const tag = headingMatch[1].length >= 4 ? "h4" : "h3";
        out.push(`<${tag}>${formatInline(headingMatch[2])}</${tag}>`);
        i++;
        continue;
      }

      if (trimmed.startsWith("```")) {
        i++;
        const codeLines = [];
        while (i < lines.length && !lines[i].trim().startsWith("```")) {
          codeLines.push(lines[i]);
          i++;
        }
        if (i < lines.length) i++;
        out.push(`<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
        continue;
      }

      if (trimmed.startsWith(">")) {
        const qLines = [];
        while (i < lines.length && lines[i].trim().startsWith(">")) {
          qLines.push(lines[i].trim().replace(/^>\s?/, ""));
          i++;
        }
        const qJoined = qLines.join(" ").trim();
        // 删除校补/校对说明引用块，其余引用块保持不变
        if (/^\*{0,2}【(?:缺页)?(?:校补|校对|勘误)说明】/.test(qJoined)) {
          continue;
        }
        if (allowRtlBlock && isPureArabic(qJoined)) {
          out.push(`<blockquote class="ar-quote" dir="rtl">${qLines.map(formatInline).join("<br />")}</blockquote>`);
        } else if (allowRtlBlock && qLines.some(isPureArabic) && qLines.some(l => /[\u4e00-\u9fff]/.test(l))) {
          // 双语引用块（如阿语旁白/出处 + 中文翻译）：阿语行独立右对齐，中文行左对齐
          const inner = qLines.map(ql => {
            if (isPureArabic(ql)) return `<div class="quote-ar" dir="rtl">${formatInline(ql)}</div>`;
            return `<div class="quote-zh">${formatInline(ql)}</div>`;
          }).join("");
          out.push(`<blockquote>${inner}</blockquote>`);
        } else {
          out.push(`<blockquote>${qLines.map(formatInline).join("<br />")}</blockquote>`);
        }
        continue;
      }

      if (trimmed.startsWith("|") && i + 1 < lines.length && /^\|[\s\-:|]+\|$/.test(lines[i + 1].trim())) {
        const headerCells = trimmed.slice(1, -1).split("|").map(c => c.trim());
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim().startsWith("|")) {
          const rCells = lines[i].trim().slice(1, -1).split("|").map(c => c.trim());
          rows.push(rCells);
          i++;
        }
        // 严格按整列判定对齐方式，绝不在同一列内逐格左右跳动
        const colTypes = headerCells.map((h, colIdx) => classifyTableCol(h, rows, colIdx));
        const colIsZhMeaning = headerCells.map(h =>
          /(中文|释义|词义|翻译|译文|意思|含义)/.test(h) && !/(阿拉伯语|阿语|阿文|原文)/.test(h)
        );

        let html = '<div class="table-wrap"><table><thead><tr>';
        headerCells.forEach((c, idx) => {
          const t = colTypes[idx];
          const cls = t === "ar-col" ? ' class="ar-col" dir="rtl"' : t === "ar-center" ? ' class="ar-center" dir="rtl"' : "";
          html += `<th${cls}>${formatInline(c)}</th>`;
        });
        html += "</tr></thead><tbody>";
        rows.forEach(r => {
          html += "<tr>";
          r.forEach((c, idx) => {
            const t = colTypes[idx] || "ltr";
            const classes = [];
            if (t === "ar-col") classes.push("ar-col");
            else if (t === "ar-center") classes.push("ar-center");
            if (colIsZhMeaning[idx]) classes.push("zh-meaning-col");
            const dirAttr = (t === "ar-col" || t === "ar-center") ? ' dir="rtl"' : "";
            const clsAttr = classes.length ? ` class="${classes.join(" ")}"` : "";
            const hasAr = /[\u0600-\u06FF]/.test(c);
            const speakBtn = hasAr && (t === "ar-col" || t === "ar-center")
              ? `<button class="speak-inline" data-speak="${escapeHtml(cleanSpeakText(c))}" title="朗读">🔊</button>`
              : "";
            html += `<td${clsAttr}${dirAttr}>${formatInline(c)}${speakBtn}</td>`;
          });
          html += "</tr>";
        });
        html += "</tbody></table></div>";
        out.push(html);
        continue;
      }

      if (/^[-*•]\s+/.test(trimmed) || /^\d+[.)]\s+/.test(trimmed)) {
        const isOrdered = /^\d+[.)]\s+/.test(trimmed);
        const startNum = isOrdered ? parseInt(trimmed.match(/^(\d+)[.)]/)[1], 10) : 1;
        const baseIndent = line.length - line.trimStart().length;
        const itemRe = isOrdered ? /^\d+[.)]\s+/ : /^[-*•]\s+/;
        const items = [];
        while (i < lines.length) {
          const rawLine = lines[i];
          const tLine = rawLine.trim();
          const indent = rawLine.length - rawLine.trimStart().length;
          if (indent <= baseIndent && itemRe.test(tLine)) {
            items.push({ text: tLine.replace(itemRe, ""), continuations: [], subItems: [], subOrdered: false, subStart: 1 });
            i++;
            // 收集属于该条目的缩进续行与嵌套子列表（兼容无序 -/* 和有序 1./1)）
            while (i < lines.length) {
              const nextRaw = lines[i];
              const nextTrim = nextRaw.trim();
              if (!nextTrim) {
                if (i + 1 < lines.length && (lines[i + 1].length - lines[i + 1].trimStart().length) >= baseIndent + 2 && lines[i + 1].trim()) {
                  i++;
                  continue;
                }
                break;
              }
              const nextIndent = nextRaw.length - nextRaw.trimStart().length;
              if (nextIndent >= baseIndent + 2) {
                const cur = items[items.length - 1];
                if (/^[-*•]\s+/.test(nextTrim)) {
                  cur.subItems.push(nextTrim.replace(/^[-*•]\s+/, ""));
                } else if (/^(\d+)[.)]\s+/.test(nextTrim)) {
                  if (cur.subItems.length === 0) {
                    cur.subOrdered = true;
                    cur.subStart = parseInt(nextTrim.match(/^(\d+)[.)]/)[1], 10);
                  }
                  cur.subItems.push(nextTrim.replace(/^\d+[.)]\s+/, ""));
                } else {
                  cur.continuations.push(nextTrim);
                }
                i++;
              } else {
                break;
              }
            }
          } else {
            break;
          }
        }

        // 检查是否为“主行纯阿语 + 缩进中文翻译（无论无符号续行还是 - 子项）”的双语对话/例句列表
        const hasBilingualPairs = allowRtlBlock && items.some(it =>
          isPureArabic(it.text) && (
            (it.continuations.length > 0 && it.continuations.some(c => /[\u4e00-\u9fff]/.test(c))) ||
            (it.subItems.length > 0 && !it.subOrdered && it.subItems.every(s => /[\u4e00-\u9fff]/.test(s)))
          )
        );
        if (hasBilingualPairs) {
          out.push(items.map(it => {
            const zhParts = [
              ...it.continuations,
              ...(!it.subOrdered ? it.subItems : [])
            ];
            if (isPureArabic(it.text) && zhParts.length > 0) {
              return renderBilingualBlock(it.text, zhParts.join("<br />"));
            }
            const fullText = [it.text, ...zhParts].join(" ");
            if (isPureArabic(fullText)) {
              return `<div class="ar-block" dir="rtl">${formatInline(fullText)} <button class="speak-inline" data-speak="${escapeHtml(cleanSpeakText(fullText))}" title="朗读">🔊</button></div>`;
            }
            return `<p>${formatInline(fullText)}</p>`;
          }).join("\n"));
          continue;
        }

        // 严格整表级判定：仅当 ≥80% 条目为纯阿语（且无嵌套子列表）时整张列表右对齐
        const hasSubItems = items.some(it => it.subItems.length > 0);
        const pureArCount = items.filter(it => isPureArabic(it.text) && it.continuations.length === 0).length;
        const isRtlList = allowRtlBlock && !hasSubItems && items.length > 0 && (pureArCount / items.length >= 0.8);
        const tag = isOrdered ? "ol" : "ul";
        const startAttr = isOrdered && startNum !== 1 ? ` start="${startNum}"` : "";
        const listCls = isRtlList ? ' class="ar-list" dir="rtl"' : "";
        out.push(`<${tag}${startAttr}${listCls}>` + items.map(it => {
          let innerHtml = "";
          if (isRtlList) {
            const fullText = [it.text, ...it.continuations].join(" ");
            const speakBtn = /[\u0600-\u06FF]/.test(fullText)
              ? ` <button class="speak-inline" data-speak="${escapeHtml(cleanSpeakText(fullText))}" title="朗读">🔊</button>`
              : "";
            innerHtml = `${formatInline(fullText)}${speakBtn}`;
          } else {
            const bi = allowRtlBlock ? splitArabicWithTrailingZh(it.text) : null;
            if (bi) {
              innerHtml = renderBilingualBlock(bi.arPart, bi.zhPart);
            } else if (allowRtlBlock && isPureArabic(it.text)) {
              // 防止 LTR 列表中的纯阿语主行（如带子项的纯阿语对话/题干）因父级 LTR 导致人名/语序左右颠倒
              const speakBtn = /[\u0600-\u06FF]/.test(it.text)
                ? ` <button class="speak-inline" data-speak="${escapeHtml(cleanSpeakText(it.text))}" title="朗读">🔊</button>`
                : "";
              innerHtml = `<div class="ar-line" dir="rtl">${formatInline(it.text)}${speakBtn}</div>`;
            } else {
              innerHtml = formatInline(it.text);
            }
            // 缩进续行独立换行展示，绝不与主行粘连成一坨
            if (it.continuations.length > 0) {
              innerHtml += it.continuations.map(cont => {
                if (allowRtlBlock && isPureArabic(cont)) {
                  return `<div class="ar-block" dir="rtl">${formatInline(cont)} <button class="speak-inline" data-speak="${escapeHtml(cleanSpeakText(cont))}" title="朗读">🔊</button></div>`;
                }
                const cBi = allowRtlBlock ? splitArabicWithTrailingZh(cont) : null;
                if (cBi) return renderBilingualBlock(cBi.arPart, cBi.zhPart);
                return `<div class="li-cont">${formatInline(cont)}</div>`;
              }).join("");
            }
          }
          if (it.subItems.length > 0) {
            const subPureAr = it.subItems.filter(isPureArabic).length;
            const subRtl = allowRtlBlock && (subPureAr / it.subItems.length >= 0.8);
            const subTag = it.subOrdered ? "ol" : "ul";
            const subStartAttr = it.subOrdered && it.subStart !== 1 ? ` start="${it.subStart}"` : "";
            const subCls = subRtl ? ' class="ar-list" dir="rtl"' : "";
            innerHtml += `<${subTag}${subStartAttr}${subCls}>` + it.subItems.map(si => {
              if (subRtl) {
                const sBtn = /[\u0600-\u06FF]/.test(si)
                  ? ` <button class="speak-inline" data-speak="${escapeHtml(cleanSpeakText(si))}" title="朗读">🔊</button>`
                  : "";
                return `<li>${formatInline(si)}${sBtn}</li>`;
              }
              const sBi = allowRtlBlock ? splitArabicWithTrailingZh(si) : null;
              return `<li>${sBi ? renderBilingualBlock(sBi.arPart, sBi.zhPart) : formatInline(si)}</li>`;
            }).join("") + `</${subTag}>`;
          }
          return `<li>${innerHtml}</li>`;
        }).join("") + `</${tag}>`);
        continue;
      }

      const pLines = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !lines[i].trim().startsWith("#") &&
        !lines[i].trim().startsWith(">") &&
        !lines[i].trim().startsWith("|") &&
        !lines[i].trim().startsWith("```") &&
        !/^[-*•]\s+/.test(lines[i].trim()) &&
        !/^\d+[.)]\s+/.test(lines[i].trim()) &&
        !/^---+$/.test(lines[i].trim())
      ) {
        pLines.push(lines[i].trim());
        i++;
      }
      // 兜底消费（如孤立的 '|' 行或未带空格的 '#' 行），确保游标必然前进，杜绝死循环
      if (pLines.length === 0) {
        pLines.push(trimmed);
        i++;
      }
      const pText = pLines.join(" ");
      if (allowRtlBlock && isPureArabic(pText)) {
        const joinedAr = pLines.length > 1 ? pLines.map(formatInline).join("<br />") : formatInline(pText);
        out.push(`<div class="ar-block" dir="rtl">${joinedAr} <button class="speak-inline" data-speak="${escapeHtml(cleanSpeakText(pText))}" title="朗读">🔊</button></div>`);
      } else if (pLines.length > 1) {
        out.push(`<p>${pLines.map(formatInline).join("<br />")}</p>`);
      } else {
        const bi = allowRtlBlock ? splitArabicWithTrailingZh(pText) : null;
        if (bi) {
          out.push(renderBilingualBlock(bi.arPart, bi.zhPart));
        } else {
          out.push(`<p>${formatInline(pText)}</p>`);
        }
      }
    }

    return out.join("\n");
  }

  function renderBookSwitcher() {
    const sw = document.getElementById("bookSwitcher");
    if (!sw) return;
    sw.innerHTML = BOOKS.map(b => `
      <button class="book-pill ${b.bookId === state.currentBookId ? "active" : ""}" data-switch-book="${b.bookId}">${b.name}</button>
    `).join("");
    sw.querySelectorAll("[data-switch-book]").forEach(btn => {
      btn.onclick = () => {
        const bid = parseInt(btn.dataset.switchBook, 10);
        if (bid === state.currentBookId) return;
        state.currentBookId = bid;
        state.currentLessonId = null;
        renderBookSwitcher();
        renderHome();
      };
    });
  }

  function renderSidebar() {
    const nav = document.getElementById("courseNav");
    nav.innerHTML = "";
    const book = getCurrentBook();
    const lessons = book.lessons || [];

    // 按 stage 动态分组
    const stageMap = new Map();
    lessons.forEach(l => {
      const stKey = l.stage || 1;
      if (!stageMap.has(stKey)) {
        stageMap.set(stKey, { id: stKey, name: l.stage_name || `第 ${stKey} 阶段`, items: [] });
      }
      stageMap.get(stKey).items.push(l);
    });

    for (const st of stageMap.values()) {
      const filteredItems = st.items.filter(lesson => {
        if (state.navFilter === "all") return true;
        return getUnitStatus(book.bookId, lesson) === state.navFilter;
      });
      if (!filteredItems.length) continue;

      const group = document.createElement("div");
      group.className = "stage-group";
      group.innerHTML = `<div class="stage-heading">${st.name}</div>`;

      filteredItems.forEach(lesson => {
        const btn = document.createElement("button");
        const key = unitKey(book.bookId, lesson.id);
        const status = getUnitStatus(book.bookId, lesson);
        const isBookmarked = state.bookmark && state.bookmark.bookId === book.bookId && state.bookmark.lessonId === lesson.id;
        const isLast = state.lastStudy && state.lastStudy.bookId === book.bookId && state.lastStudy.lessonId === lesson.id;
        btn.className = `nav-item${state.currentLessonId === lesson.id ? " active" : ""}${status === "done" ? " done" : status === "in-progress" ? " in-progress" : ""}`;
        const badgeText = String(lesson.lesson_num || "").includes("附录") ? "附" : String(lesson.id).padStart(2, "0");
        const badgeIcon = status === "done" ? "✓" : status === "in-progress" ? "📖" : badgeText;
        const pinTag = isBookmarked
          ? `<span class="nav-pin-tag">🔖 书签</span>`
          : isLast
            ? `<span class="nav-pin-tag">📍 上次</span>`
            : "";
        btn.innerHTML = `
          <span class="nav-badge">${badgeIcon}</span>
          <div class="nav-titles">
            <div class="nav-zh">${lesson.lesson_num} · ${lesson.title_zh}${window.ARABIC_AUDIO_MAP?.[key] ? " 🎧" : ""}${pinTag}</div>
            <div class="nav-ar" dir="rtl">${stripTashkeel(lesson.title_ar || "")}</div>
          </div>
        `;
        btn.onclick = () => {
          openLesson(book.bookId, lesson.id);
          document.getElementById("sidebar").classList.remove("open");
        };
        group.appendChild(btn);
      });

      nav.appendChild(group);
    }

    if (!nav.children.length) {
      nav.innerHTML = `<div style="padding:18px 10px;text-align:center;color:var(--text-muted);font-size:0.84rem;">当前筛选下暂无课程</div>`;
    }

    updateProgress();
    updateResumeButton();
  }

  function updateProgress() {
    const book = getCurrentBook();
    const lessons = book.lessons || [];
    const total = lessons.length || 1;
    let doneCount = 0;
    let inProgCount = 0;
    lessons.forEach(l => {
      const st = getUnitStatus(book.bookId, l);
      if (st === "done") doneCount++;
      else if (st === "in-progress") inProgCount++;
    });
    const unreadCount = Math.max(0, lessons.length - doneCount - inProgCount);
    const pct = Math.round((doneCount / total) * 100);
    document.getElementById("progressText").textContent = `${book.name}：${doneCount} / ${total}`;
    document.getElementById("progressBar").style.width = `${pct}%`;
    const subEl = document.getElementById("progressSub");
    if (subEl) {
      subEl.innerHTML = `<span>📖 学习中 ${inProgCount} 课</span><span>未学习 ${unreadCount} 课</span>`;
    }
  }

  function renderHome() {
    state.currentLessonId = null;
    renderBookSwitcher();
    renderSidebar();
    const main = document.getElementById("mainContent");
    const book = getCurrentBook();
    const totalAllUnits = BOOKS.reduce((s, b) => s + b.lessons.length, 0);
    const totalAllVocab = BOOKS.reduce((s, b) => s + (b.totalVocab || 0), 0);

    const resumeTarget = getResumeTarget();
    const resumeHtml = resumeTarget ? (() => {
      const secStats = getSectionDoneStats(resumeTarget.bookId, resumeTarget.lesson);
      const savedAudioSec = state.audioPos[`${resumeTarget.bookId}:${resumeTarget.lessonId}:0`];
      const metaParts = [
        resumeTarget.secTitle ? `当前位置：${resumeTarget.secTitle}` : `已打卡 ${secStats.done}/${secStats.total} 个模块`,
        savedAudioSec > 3 ? `🎧 听力停在 ${formatAudioSec(savedAudioSec)}` : "",
        resumeTarget.time ? `记录于 ${formatTimeAgo(resumeTarget.time)}` : ""
      ].filter(Boolean).join(" · ");
      return `
        <section class="resume-banner">
          <div class="resume-info">
            <div class="resume-kicker">${resumeTarget.isBookmark ? "🔖 我的当前学习书签" : "📍 上次学到这里"}</div>
            <div class="resume-title">${resumeTarget.book.name} · ${resumeTarget.lesson.lesson_num}：${escapeHtml(resumeTarget.lesson.title_zh)}</div>
            <div class="resume-meta">${escapeHtml(metaParts)}</div>
          </div>
          <div class="resume-actions">
            <button id="homeResumeBtn" class="pill-btn primary" type="button">继续学习 →</button>
            ${resumeTarget.isBookmark ? `<button id="clearBookmarkBtn" class="pill-btn" type="button">清除书签</button>` : ""}
          </div>
        </section>
      `;
    })() : "";

    main.innerHTML = `
      <section class="hero-banner">
        <div class="hero-ar" dir="rtl">${stripTashkeel(book.titleAr || "")}</div>
        <h1>${book.fullTitle} · 交互式学习平台</h1>
        <p>已完整收录《新编阿拉伯语》第 1–5 册全部课程与附录（共 ${BOOKS.length} 册、${totalAllUnits} 个课程单元、${totalAllVocab}+ 词条闪卡），完成标音（تَشْكِيل）开关、听力录音、朗读、自测与学习断点记忆功能。</p>
        <div class="hero-stats">
          <span class="stat-chip">📚 全系列 ${BOOKS.length} 册（${totalAllUnits} 单元）</span>
          <span class="stat-chip">📖 本册 ${book.lessons.length} 单元</span>
          <span class="stat-chip">🗂 本册 ${book.totalVocab || 0} 词条 / 全书 ${totalAllVocab}+ 词条</span>
          <span class="stat-chip">🔤 28 字母 · 13 符号速查</span>
        </div>
      </section>

      ${resumeHtml}

      <div class="stage-cards-grid">
        ${BOOKS.map(b => {
          const done = b.lessons.filter(l => state.completed.has(unitKey(b.bookId, l.id))).length;
          const inProg = b.lessons.filter(l => getUnitStatus(b.bookId, l) === "in-progress").length;
          return `
            <div class="stage-card">
              <div class="stage-card-num">${b.name} · 已学 ${done}/${b.lessons.length}${inProg ? `（学习中 ${inProg}）` : ""}</div>
              <h3>${b.fullTitle}</h3>
              <p>共 ${b.lessons.length} 个课程单元 · ${b.totalVocab || 0} 个核心词条。${b.bookId === 1 ? "语音字母入门与基础句法" : b.bookId === 2 ? "基础句法拓展、词典使用与阿拉伯风貌" : b.bookId === 3 ? "中级语篇阅读、新闻媒体与文化专题" : b.bookId === 4 ? "中高级精读、文学修辞与社会专题" : "高级文学名篇、数字时代、古兰经与圣训选读"}</p>
              <button class="pill-btn ${b.bookId === state.currentBookId ? "primary" : ""}" data-enter-book="${b.bookId}">进入${b.name}第1课 →</button>
            </div>
          `;
        }).join("")}
      </div>

      <section class="module-card">
        <div class="module-card-header">
          <h2>当前分册课程目录（${book.fullTitle}）</h2>
        </div>
        <div class="md-body">
          <div class="table-wrap">
            <table>
              <thead><tr><th>课次</th><th>状态</th><th>中文标题</th><th class="ar-col" dir="rtl">阿文标题</th><th>词条数</th><th>操作</th></tr></thead>
              <tbody>
                ${book.lessons.map(l => {
                  const st = getUnitStatus(book.bookId, l);
                  const secStats = getSectionDoneStats(book.bookId, l);
                  const isPin = (state.bookmark && state.bookmark.bookId === book.bookId && state.bookmark.lessonId === l.id)
                    || (!state.bookmark && state.lastStudy && state.lastStudy.bookId === book.bookId && state.lastStudy.lessonId === l.id);
                  const statusHtml = st === "done"
                    ? `<span class="status-badge done">✓ 已学完</span>`
                    : st === "in-progress"
                      ? `<span class="status-badge in-progress">📖 学习中${secStats.done ? ` (${secStats.done}/${secStats.total})` : ""}</span>`
                      : `<span class="status-badge unread">未学习</span>`;
                  return `
                    <tr>
                      <td><strong>${l.lesson_num}</strong>${isPin ? `<span class="nav-pin-tag">📍</span>` : ""}</td>
                      <td>${statusHtml}</td>
                      <td>${escapeHtml(l.title_zh)}</td>
                      <td class="ar-col" dir="rtl"><span class="ar-span" dir="rtl">${stripTashkeel(l.title_ar || "")}</span></td>
                      <td>${l.vocab?.length || 0}</td>
                      <td><button class="pill-btn ${st === "in-progress" ? "primary" : ""}" data-open-unit="${l.id}">${st === "in-progress" ? "继续" : st === "done" ? "复习" : "学习"}</button></td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    `;

    const homeResumeBtn = document.getElementById("homeResumeBtn");
    if (homeResumeBtn) homeResumeBtn.onclick = jumpToResumeTarget;
    const clearBmBtn = document.getElementById("clearBookmarkBtn");
    if (clearBmBtn) {
      clearBmBtn.onclick = () => {
        state.bookmark = null;
        localStorage.removeItem("ar_bookmark_v1");
        renderHome();
      };
    }

    main.querySelectorAll("[data-enter-book]").forEach(btn => {
      btn.onclick = () => {
        const bid = parseInt(btn.dataset.enterBook, 10);
        const target = BOOKS.find(x => x.bookId === bid);
        if (target && target.lessons.length) {
          openLesson(bid, target.lessons[0].id);
        }
      };
    });
    main.querySelectorAll("[data-open-unit]").forEach(btn => {
      btn.onclick = () => openLesson(book.bookId, parseInt(btn.dataset.openUnit, 10));
    });
  }

  function openLesson(bookId, lessonId, opts = {}) {
    const book = BOOKS.find(b => b.bookId === bookId) || getCurrentBook();
    state.currentBookId = book.bookId;
    const lesson = book.lessons.find(l => l.id === lessonId);
    if (!lesson) return renderHome();

    state.currentLessonId = lessonId;
    state.activeTab = "all";
    state.vocabQuizMode = false;
    state.showAnswers = false;
    state.audioTrackIndex = 0;

    // 自动标记为“学习中”并记录上次学习位置
    const uKey = unitKey(book.bookId, lessonId);
    if (!state.visited.has(uKey)) {
      state.visited.add(uKey);
      localStorage.setItem("ar_visited_v1", JSON.stringify([...state.visited]));
    }
    saveLastStudy({ scrollY: opts.scrollY || 0, secKey: opts.scrollToSecKey || null });

    renderBookSwitcher();
    renderSidebar();
    renderLessonView(book, lesson);

    if (opts.scrollToSecKey) {
      requestAnimationFrame(() => {
        const el = document.querySelector(`.module-card[data-sec-key="${opts.scrollToSecKey}"]`);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } else if (typeof opts.scrollY === "number" && opts.scrollY > 0) {
      requestAnimationFrame(() => window.scrollTo({ top: opts.scrollY, behavior: "smooth" }));
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function renderExerciseAnswersBlock(ansMd) {
    if (!ansMd) return "";
    if (!state.showAnswers) {
      return `
        <div class="exercise-answers-box">
          <div class="ans-collapsed-bar" id="expandAnswersBar">
            <span>✅ 本课「综合练习与拓展」参考答案已隐藏（先独立练习，需要时点击核对）</span>
            <button class="pill-btn primary" type="button">👁 显示参考答案</button>
          </div>
        </div>
      `;
    }
    // 按 ### 拆分为可逐组折叠的答案面板
    const parts = ansMd.replace(/\r\n/g, "\n").split(/(?=^###\s+)/m).map(s => s.trim()).filter(Boolean);
    const groupsHtml = parts.length > 1
      ? parts.map(part => {
          const nl = part.indexOf("\n");
          const heading = (nl >= 0 ? part.slice(0, nl) : part).replace(/^###\s+/, "").trim();
          const body = nl >= 0 ? part.slice(nl + 1).trim() : "";
          if (!part.startsWith("###")) {
            return `<div class="ans-group-body">${renderMarkdown(part, "exercises")}</div>`;
          }
          return `
            <details class="ans-group" open>
              <summary>${formatInline(heading)}</summary>
              <div class="ans-group-body">${renderMarkdown(body, "exercises")}</div>
            </details>
          `;
        }).join("")
      : `<div class="ans-group-body">${renderMarkdown(ansMd, "exercises")}</div>`;

    return `
      <div class="exercise-answers-box">
        <div class="ans-panel-header">
          <span class="ans-panel-title">✅ 本课综合练习参考答案（点击各小节标题可单独折叠/展开）</span>
          <button class="pill-btn active" id="hideAnswersInlineBtn" type="button">🙈 隐藏全部答案</button>
        </div>
        ${groupsHtml}
      </div>
    `;
  }

  function renderAudioCard(uKey) {
    const tracks = window.ARABIC_AUDIO_MAP?.[uKey];
    if (!tracks || !tracks.length) return "";
    const idx = Math.min(state.audioTrackIndex, tracks.length - 1);
    const cur = tracks[idx];
    const rates = [0.75, 1, 1.25, 1.5];
    return `
      <section class="lesson-audio-card" aria-label="本课配套听力录音">
        <div class="audio-top-row">
          <div class="audio-title">
            🎧 本课配套听力
            <span class="audio-file-hint">（${escapeHtml(cur.label)} · ${escapeHtml(cur.fileName)}）</span>
          </div>
          <div class="audio-speed-group" title="调节播放倍速">
            ${rates.map(r => `<button class="speed-btn ${state.audioRate === r ? "active" : ""}" data-audio-rate="${r}" type="button">${r}×</button>`).join("")}
          </div>
        </div>
        ${tracks.length > 1 ? `
          <div class="audio-tracks">
            ${tracks.map((t, i) => `<button class="track-btn ${i === idx ? "active" : ""}" data-track-idx="${i}" type="button">${escapeHtml(t.label)}</button>`).join("")}
          </div>
        ` : ""}
        <audio id="lessonAudioEl" class="lesson-audio-player" controls preload="metadata" src="${cur.src}">
          您的浏览器不支持音频播放。
        </audio>
      </section>
    `;
  }

  function renderLessonView(book, lesson) {
    const main = document.getElementById("mainContent");
    const uKey = unitKey(book.bookId, lesson.id);
    const isDone = state.completed.has(uKey);
    const idx = book.lessons.findIndex(l => l.id === lesson.id);
    const prevLesson = idx > 0 ? book.lessons[idx - 1] : null;
    const nextLesson = idx < book.lessons.length - 1 ? book.lessons[idx + 1] : null;

    const secStats = getSectionDoneStats(book.bookId, lesson);
    const secPct = secStats.total ? Math.round((secStats.done / secStats.total) * 100) : 0;

    const tabs = [{ key: "all", label: "全部模块" }];
    lesson.sections.forEach(sec => {
      const shortLabel = sec.title.replace(/（.*?）/g, "").replace(/\(.*?\)/g, "").trim();
      const sDone = state.secDone.has(secDoneKey(book.bookId, lesson.id, sec.key));
      const sBm = state.bookmark && state.bookmark.bookId === book.bookId && state.bookmark.lessonId === lesson.id && state.bookmark.secKey === sec.key;
      const prefix = sBm ? "🔖 " : sDone ? "✓ " : "";
      tabs.push({ key: sec.key + "::" + sec.title, label: prefix + shortLabel, sec });
    });

    const visibleSections = state.activeTab === "all"
      ? lesson.sections
      : lesson.sections.filter(s => (s.key + "::" + s.title) === state.activeTab);

    main.innerHTML = `
      <header class="lesson-header">
        <div class="lesson-meta-row">
          <span class="stage-pill">${book.name} · ${lesson.stage_name || ""}</span>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${lesson.vocab && lesson.vocab.length ? `<button id="lessonFlashcardBtn" class="pill-btn">🃏 本课闪卡 (${lesson.vocab.length}词)</button>` : ""}
            <button id="toggleCompleteBtn" class="pill-btn ${isDone ? "primary" : ""}">${isDone ? "✓ 已学完本课" : "标记为已学完"}</button>
          </div>
        </div>
        <div class="lesson-title-grid">
          <h1 class="lesson-title-zh">${lesson.lesson_num}：${lesson.title_zh}</h1>
          <div class="lesson-title-ar" dir="rtl">${stripTashkeel(lesson.title_ar || "")}</div>
        </div>
        <div class="lesson-tags">
          ${(lesson.letters || []).map(ch => `<span class="tag-chip ar-chip" dir="rtl">${ch}</span>`).join("")}
          ${(lesson.pronunciation_rules || []).map(r => `<span class="tag-chip">🔊 ${r}</span>`).join("")}
          ${(lesson.grammar_topics || []).map(g => `<span class="tag-chip">📘 ${g}</span>`).join("")}
        </div>
        <div class="lesson-sec-progress">
          <span>本课模块打卡：<strong>${secStats.done} / ${secStats.total}</strong></span>
          <span class="lesson-sec-bar"><span class="lesson-sec-bar-fill" style="width:${secPct}%"></span></span>
          <span>${isDone ? "✓ 整课已学完" : secStats.done > 0 ? "📖 学习中" : "点击各模块右上角「已学」或「书签」记录进度"}</span>
        </div>
      </header>

      ${renderAudioCard(uKey)}

      <div class="module-tabs">
        ${tabs.map(t => `<button class="tab-btn ${state.activeTab === t.key ? "active" : ""}" data-tab="${escapeHtml(t.key)}">${t.label}</button>`).join("")}
      </div>

      <div class="modules-container">
        ${visibleSections.map(sec => {
          const isVocab = sec.key === "vocab";
          const isExercises = sec.key === "exercises";
          const ansMd = isExercises ? (window.ARABIC_EXERCISE_ANSWERS?.[uKey] || "") : "";
          const sDone = state.secDone.has(secDoneKey(book.bookId, lesson.id, sec.key));
          const sBm = state.bookmark && state.bookmark.bookId === book.bookId && state.bookmark.lessonId === lesson.id && state.bookmark.secKey === sec.key;
          const shortTitle = sec.title.replace(/（.*?）/g, "").replace(/\(.*?\)/g, "").trim();
          return `
            <section class="module-card ${isVocab && state.vocabQuizMode ? "vocab-quiz-mode" : ""} ${sDone ? "sec-done" : ""} ${sBm ? "sec-bookmarked" : ""}" data-sec-key="${sec.key}">
              <div class="module-card-header">
                <h2>${formatInline(sec.title)}</h2>
                <div class="module-tools">
                  ${isVocab ? `<button class="pill-btn ${state.vocabQuizMode ? "active" : ""}" id="vocabMaskBtn">${state.vocabQuizMode ? "👁 显示中文释义" : "🙈 遮罩中文自测"}</button>` : ""}
                  ${isExercises && ansMd ? `<button class="pill-btn ${state.showAnswers ? "active" : ""}" id="toggleAnswersBtn">${state.showAnswers ? "🙈 隐藏参考答案" : "👁 显示参考答案"}</button>` : ""}
                  <button class="pill-btn sec-check-btn ${sDone ? "done" : ""}" data-sec-check="${escapeHtml(sec.key)}" type="button" title="标记此模块已学">${sDone ? "☑ 已学" : "☐ 已学"}</button>
                  <button class="pill-btn bookmark-btn ${sBm ? "active" : ""}" data-sec-bookmark="${escapeHtml(sec.key)}" data-sec-title="${escapeHtml(shortTitle)}" type="button" title="把这里设为当前学习书签，下次打开一键回到此处">${sBm ? "📍 学到这里" : "🔖 书签"}</button>
                </div>
              </div>
              <div class="md-body">
                ${renderMarkdown(sec.content, sec.key)}
                ${isExercises && ansMd ? renderExerciseAnswersBlock(ansMd) : ""}
              </div>
            </section>
          `;
        }).join("")}
      </div>

      <div class="lesson-footer-nav">
        ${prevLesson ? `
          <button class="footer-nav-btn prev" data-go="${prevLesson.id}">
            <div class="footer-nav-label">← 上一课</div>
            <div class="footer-nav-title">${prevLesson.lesson_num} · ${prevLesson.title_zh}</div>
          </button>` : "<div></div>"}
        ${nextLesson ? `
          <button class="footer-nav-btn next" data-go="${nextLesson.id}">
            <div class="footer-nav-label">下一课 →</div>
            <div class="footer-nav-title">${nextLesson.lesson_num} · ${nextLesson.title_zh}</div>
          </button>` : ""}
      </div>
    `;

    main.querySelectorAll(".tab-btn").forEach(btn => {
      btn.onclick = () => {
        state.activeTab = btn.dataset.tab;
        renderLessonView(book, lesson);
      };
    });

    const toggleBtn = document.getElementById("toggleCompleteBtn");
    if (toggleBtn) {
      toggleBtn.onclick = () => {
        if (state.completed.has(uKey)) state.completed.delete(uKey);
        else state.completed.add(uKey);
        localStorage.setItem("ar_completed_v2", JSON.stringify([...state.completed]));
        renderSidebar();
        renderLessonView(book, lesson);
      };
    }

    const maskBtn = document.getElementById("vocabMaskBtn");
    if (maskBtn) {
      maskBtn.onclick = () => {
        state.vocabQuizMode = !state.vocabQuizMode;
        renderLessonView(book, lesson);
      };
    }

    const toggleAnsAction = () => {
      state.showAnswers = !state.showAnswers;
      renderLessonView(book, lesson);
    };
    const toggleAnsBtn = document.getElementById("toggleAnswersBtn");
    if (toggleAnsBtn) toggleAnsBtn.onclick = toggleAnsAction;
    const expandBar = document.getElementById("expandAnswersBar");
    if (expandBar) expandBar.onclick = toggleAnsAction;
    const hideInlineBtn = document.getElementById("hideAnswersInlineBtn");
    if (hideInlineBtn) hideInlineBtn.onclick = toggleAnsAction;

    const lessonFcBtn = document.getElementById("lessonFlashcardBtn");
    if (lessonFcBtn) {
      lessonFcBtn.onclick = () => openFlashcards(`${book.bookId}:${lesson.id}`);
    }

    main.querySelectorAll(".vocab-quiz-mode td.zh-meaning-col").forEach(td => {
      td.onclick = () => td.classList.toggle("revealed");
    });

    main.querySelectorAll("[data-speak]").forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        speakArabic(btn.dataset.speak);
      };
    });

    // 模块级打卡
    main.querySelectorAll("[data-sec-check]").forEach(btn => {
      btn.onclick = () => {
        const sk = btn.dataset.secCheck;
        const fullKey = secDoneKey(book.bookId, lesson.id, sk);
        if (state.secDone.has(fullKey)) state.secDone.delete(fullKey);
        else state.secDone.add(fullKey);
        localStorage.setItem("ar_sec_done_v1", JSON.stringify([...state.secDone]));
        // 若本课所有模块均已打卡，自动标记整课已学完
        const st = getSectionDoneStats(book.bookId, lesson);
        if (st.total > 0 && st.done === st.total && !state.completed.has(uKey)) {
          state.completed.add(uKey);
          localStorage.setItem("ar_completed_v2", JSON.stringify([...state.completed]));
        }
        renderSidebar();
        renderLessonView(book, lesson);
      };
    });

    // 模块级「当前学到这里」精准书签
    main.querySelectorAll("[data-sec-bookmark]").forEach(btn => {
      btn.onclick = () => {
        const sk = btn.dataset.secBookmark;
        const stitle = btn.dataset.secTitle || "";
        const isSame = state.bookmark && state.bookmark.bookId === book.bookId && state.bookmark.lessonId === lesson.id && state.bookmark.secKey === sk;
        if (isSame) {
          state.bookmark = null;
          localStorage.removeItem("ar_bookmark_v1");
        } else {
          state.bookmark = { bookId: book.bookId, lessonId: lesson.id, secKey: sk, secTitle: stitle, time: Date.now() };
          localStorage.setItem("ar_bookmark_v1", JSON.stringify(state.bookmark));
        }
        renderSidebar();
        renderLessonView(book, lesson);
      };
    });

    const audioEl = document.getElementById("lessonAudioEl");
    if (audioEl) {
      audioEl.playbackRate = state.audioRate;
      const tracks = window.ARABIC_AUDIO_MAP?.[uKey] || [];
      const restoreAudioTime = tIdx => {
        const posKey = `${uKey}:${tIdx}`;
        const saved = state.audioPos[posKey];
        if (typeof saved === "number" && saved > 2) {
          const apply = () => {
            if (audioEl.duration && saved < audioEl.duration - 2) {
              audioEl.currentTime = saved;
            }
          };
          if (audioEl.readyState >= 1) apply();
          else audioEl.addEventListener("loadedmetadata", apply, { once: true });
        }
      };
      restoreAudioTime(state.audioTrackIndex);
      let lastSaveAt = 0;
      audioEl.addEventListener("timeupdate", () => {
        const now = Date.now();
        if (now - lastSaveAt < 3000) return;
        lastSaveAt = now;
        const posKey = `${uKey}:${state.audioTrackIndex}`;
        state.audioPos[posKey] = Math.floor(audioEl.currentTime);
        localStorage.setItem("ar_audio_pos_v1", JSON.stringify(state.audioPos));
      });
      main.querySelectorAll("[data-track-idx]").forEach(btn => {
        btn.onclick = () => {
          const nextIdx = parseInt(btn.dataset.trackIdx, 10);
          const nextTrack = tracks[nextIdx];
          if (!nextTrack) return;
          state.audioTrackIndex = nextIdx;
          main.querySelectorAll("[data-track-idx]").forEach((b, bi) => b.classList.toggle("active", bi === nextIdx));
          const hint = main.querySelector(".audio-file-hint");
          if (hint) hint.textContent = `（${nextTrack.label} · ${nextTrack.fileName}）`;
          audioEl.src = nextTrack.src;
          audioEl.playbackRate = state.audioRate;
          restoreAudioTime(nextIdx);
          audioEl.play().catch(() => {});
        };
      });
      main.querySelectorAll("[data-audio-rate]").forEach(btn => {
        btn.onclick = () => {
          const r = parseFloat(btn.dataset.audioRate);
          state.audioRate = r;
          localStorage.setItem("ar_audio_rate", String(r));
          audioEl.playbackRate = r;
          main.querySelectorAll("[data-audio-rate]").forEach(b => b.classList.toggle("active", parseFloat(b.dataset.audioRate) === r));
        };
      });
    }

    main.querySelectorAll("[data-go]").forEach(btn => {
      btn.onclick = () => openLesson(book.bookId, parseInt(btn.dataset.go, 10));
    });
  }

  function renderReferenceModal(tab = "letters") {
    const body = document.getElementById("refBody");
    document.querySelectorAll("[data-ref-tab]").forEach(b => {
      b.classList.toggle("active", b.dataset.refTab === tab);
    });

    if (tab === "letters") {
      body.innerHTML = `
        <div class="letter-grid">
          ${ALPHABET_28.map(l => `
            <div class="letter-tile" data-speak-letter="${l.name}">
              <div class="letter-glyph" dir="rtl">${l.g}</div>
              <div class="letter-name" dir="rtl">${stripTashkeel(l.name)}</div>
              <div class="letter-forms" dir="rtl">${l.forms}</div>
              <div class="letter-ipa">${l.place}<br/>${l.ipa}</div>
            </div>
          `).join("")}
        </div>
      `;
      body.querySelectorAll("[data-speak-letter]").forEach(el => {
        el.onclick = () => speakArabic(el.dataset.speakLetter);
      });
    } else if (tab === "signs") {
      body.innerHTML = `
        <div class="table-wrap md-body">
          <table>
            <thead><tr><th>类别</th><th>示例</th><th>阿语名称</th><th>参考音标</th><th>发音与用法说明</th></tr></thead>
            <tbody>
              ${SIGNS_13.map(s => `
                <tr>
                  <td><strong>${s.cat}</strong></td>
                  <td><span class="ar-span" dir="rtl" style="font-size:1.7rem">${s.sym}</span></td>
                  <td><span class="ar-span" dir="rtl">${s.name}</span></td>
                  <td><code>${s.ipa}</code></td>
                  <td>${s.desc}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
    } else {
      const sun = ALPHABET_28.filter(l => l.sun);
      const moon = ALPHABET_28.filter(l => !l.sun);
      body.innerHTML = `
        <div class="md-body">
          <h3>☀️ 太阳字母（14个）：冠词 الْ 中的 ل 不发音，太阳字母读叠音</h3>
          <div class="letter-grid" style="margin-bottom:20px;">
            ${sun.map(l => `<div class="letter-tile" data-speak-letter="${l.name}"><div class="letter-glyph" dir="rtl">${l.g}</div><div class="letter-name" dir="rtl">${l.name}</div></div>`).join("")}
          </div>
          <h3>🌙 太阴字母（14个）：冠词 الْ 中的 ل 清晰读出静音 لْ</h3>
          <div class="letter-grid">
            ${moon.map(l => `<div class="letter-tile" data-speak-letter="${l.name}"><div class="letter-glyph" dir="rtl">${l.g}</div><div class="letter-name" dir="rtl">${l.name}</div></div>`).join("")}
          </div>
        </div>
      `;
      body.querySelectorAll("[data-speak-letter]").forEach(el => {
        el.onclick = () => speakArabic(el.dataset.speakLetter);
      });
    }
  }

  function openFlashcards(scopeVal = `book:${state.currentBookId}`) {
    const scopeSel = document.getElementById("flashcardScope");
    const opts = [`<option value="all">全套 1–5 册全部词汇</option>`];
    BOOKS.forEach(b => {
      if (b.totalVocab) {
        opts.push(`<option value="book:${b.bookId}">${b.name} 全部词汇 (${b.totalVocab}词)</option>`);
      }
      b.lessons.filter(l => l.vocab && l.vocab.length).forEach(l => {
        opts.push(`<option value="${b.bookId}:${l.id}">${b.name} · ${l.lesson_num}：${l.title_zh} (${l.vocab.length}词)</option>`);
      });
    });
    scopeSel.innerHTML = opts.join("");
    scopeSel.value = scopeVal;
    if (!scopeSel.value) scopeSel.value = `book:${state.currentBookId}`;
    loadFlashcardDeck(scopeSel.value);
    document.getElementById("flashcardModal").classList.remove("hidden");
  }

  function loadFlashcardDeck(scopeVal) {
    let cards = [];
    if (scopeVal === "all") {
      BOOKS.forEach(b => {
        b.lessons.forEach(l => {
          (l.vocab || []).forEach(v => cards.push({ ...v, lesson: `${b.name} · ${l.lesson_num}` }));
        });
      });
    } else if (scopeVal.startsWith("book:")) {
      const bid = parseInt(scopeVal.split(":")[1], 10);
      const b = BOOKS.find(x => x.bookId === bid);
      if (b) {
        b.lessons.forEach(l => {
          (l.vocab || []).forEach(v => cards.push({ ...v, lesson: `${b.name} · ${l.lesson_num}` }));
        });
      }
    } else {
      const [bid, lid] = scopeVal.split(":").map(Number);
      const b = BOOKS.find(x => x.bookId === bid);
      const l = b?.lessons.find(x => x.id === lid);
      if (l) cards = (l.vocab || []).map(v => ({ ...v, lesson: `${b.name} · ${l.lesson_num} · ${l.title_zh}` }));
    }
    state.flashcards = cards;
    state.cardIndex = 0;
    renderCurrentCard();
  }

  function renderCurrentCard() {
    const cardEl = document.getElementById("flashcardCard");
    cardEl.classList.remove("flipped");
    const total = state.flashcards.length;
    document.getElementById("cardCounter").textContent = total ? `${state.cardIndex + 1} / ${total}` : "0 / 0";
    if (!total) {
      document.getElementById("cardAr").textContent = "暂无词条";
      document.getElementById("cardForm").textContent = "";
      document.getElementById("cardZh").textContent = "请切换其他课程范围";
      document.getElementById("cardArBack").textContent = "";
      document.getElementById("cardLessonBadge").textContent = "";
      return;
    }
    const c = state.flashcards[state.cardIndex];
    document.getElementById("cardLessonBadge").textContent = c.lesson;
    document.getElementById("cardAr").textContent = stripTashkeel(c.ar);
    document.getElementById("cardForm").textContent = stripTashkeel(c.form || "");
    document.getElementById("cardZh").textContent = c.zh || "（无释义）";
    document.getElementById("cardArBack").textContent = stripTashkeel(c.ar);
  }

  function initSearch() {
    const input = document.getElementById("globalSearch");
    const dropdown = document.getElementById("searchResults");

    input.addEventListener("input", () => {
      const q = input.value.trim().toLowerCase();
      if (!q) {
        dropdown.classList.add("hidden");
        return;
      }
      const qNoTashkeel = q.replace(TASHKEEL_RE, "");
      const hits = [];

      BOOKS.forEach(b => {
        b.lessons.forEach(l => {
          const hay = `${l.lesson_num} ${l.title_zh} ${l.title_ar} ${(l.grammar_topics || []).join(" ")}`.toLowerCase();
          if (hay.includes(q) || hay.replace(TASHKEEL_RE, "").includes(qNoTashkeel)) {
            hits.push({ type: "课程", title: `${b.name} · ${l.lesson_num}：${l.title_zh}`, sub: l.title_ar, bookId: b.bookId, lessonId: l.id });
          }
          (l.vocab || []).forEach(v => {
            const vAr = v.ar.replace(TASHKEEL_RE, "").toLowerCase();
            if (vAr.includes(qNoTashkeel) || v.zh.toLowerCase().includes(q)) {
              hits.push({ type: "词汇", title: `${v.ar} — ${v.zh}`, sub: `${b.name} · ${l.lesson_num} · ${l.title_zh}`, bookId: b.bookId, lessonId: l.id });
            }
          });
        });
      });

      if (!hits.length) {
        dropdown.innerHTML = `<div class="search-item"><span class="search-item-meta">未找到匹配结果</span></div>`;
      } else {
        dropdown.innerHTML = hits.slice(0, 20).map(h => `
          <div class="search-item" data-hit-book="${h.bookId}" data-hit-lesson="${h.lessonId}">
            <div>
              <strong>${escapeHtml(h.title)}</strong>
              <div class="search-item-meta">${escapeHtml(h.sub)}</div>
            </div>
            <span class="tag-chip">${h.type}</span>
          </div>
        `).join("");
        dropdown.querySelectorAll("[data-hit-lesson]").forEach(el => {
          el.onclick = () => {
            openLesson(parseInt(el.dataset.hitBook, 10), parseInt(el.dataset.hitLesson, 10));
            dropdown.classList.add("hidden");
            input.value = "";
          };
        });
      }
      dropdown.classList.remove("hidden");
    });

    document.addEventListener("click", e => {
      if (!e.target.closest(".topbar-search")) dropdown.classList.add("hidden");
    });
  }

  function init() {
    document.body.dataset.theme = state.theme;
    document.documentElement.style.setProperty("--ar-scale", String(state.arScale));

    document.getElementById("homeBtn").onclick = renderHome;
    const resumeBtn = document.getElementById("resumeStudyBtn");
    if (resumeBtn) resumeBtn.onclick = jumpToResumeTarget;

    document.querySelectorAll("[data-nav-filter]").forEach(btn => {
      btn.onclick = () => {
        state.navFilter = btn.dataset.navFilter;
        document.querySelectorAll("[data-nav-filter]").forEach(b => b.classList.toggle("active", b === btn));
        renderSidebar();
      };
    });

    // 滚动阅读时节流自动记忆阅读位置
    let scrollTimer = null;
    window.addEventListener("scroll", () => {
      if (!state.currentLessonId) return;
      if (scrollTimer) return;
      scrollTimer = setTimeout(() => {
        scrollTimer = null;
        saveLastStudy({ scrollY: Math.round(window.scrollY) });
      }, 800);
    }, { passive: true });
    document.getElementById("sidebarToggle").onclick = () => {
      document.getElementById("sidebar").classList.toggle("open");
    };

    document.getElementById("tashkeelToggle").onclick = () => {
      state.showTashkeel = !state.showTashkeel;
      const btn = document.getElementById("tashkeelToggle");
      btn.classList.toggle("active", state.showTashkeel);
      btn.innerHTML = `<span class="pill-dot"></span>标音：${state.showTashkeel ? "开" : "关"}`;
      if (state.currentLessonId) {
        const book = getCurrentBook();
        const l = book.lessons.find(x => x.id === state.currentLessonId);
        if (l) renderLessonView(book, l);
      } else {
        renderHome();
      }
      renderSidebar();
    };

    document.getElementById("fontInc").onclick = () => {
      state.arScale = Math.min(1.45, +(state.arScale + 0.1).toFixed(2));
      localStorage.setItem("ar_scale", String(state.arScale));
      document.documentElement.style.setProperty("--ar-scale", String(state.arScale));
    };

    document.getElementById("fontDec").onclick = () => {
      state.arScale = Math.max(0.8, +(state.arScale - 0.1).toFixed(2));
      localStorage.setItem("ar_scale", String(state.arScale));
      document.documentElement.style.setProperty("--ar-scale", String(state.arScale));
    };

    const themes = ["light", "sepia", "dark"];
    const themeIcons = { light: "☀", sepia: "📜", dark: "🌙" };
    const themeBtn = document.getElementById("themeToggle");
    themeBtn.textContent = themeIcons[state.theme] || "☀";
    themeBtn.onclick = () => {
      const next = themes[(themes.indexOf(state.theme) + 1) % themes.length];
      state.theme = next;
      localStorage.setItem("ar_theme", next);
      document.body.dataset.theme = next;
      themeBtn.textContent = themeIcons[next];
    };

    document.getElementById("alphabetBtn").onclick = () => {
      renderReferenceModal("letters");
      document.getElementById("alphabetModal").classList.remove("hidden");
    };
    document.querySelectorAll("[data-ref-tab]").forEach(b => {
      b.onclick = () => renderReferenceModal(b.dataset.refTab);
    });

    document.getElementById("vocabDeckBtn").onclick = () => {
      const scope = state.currentLessonId ? `${state.currentBookId}:${state.currentLessonId}` : `book:${state.currentBookId}`;
      openFlashcards(scope);
    };
    document.getElementById("flashcardScope").onchange = e => loadFlashcardDeck(e.target.value);
    document.getElementById("shuffleCardsBtn").onclick = () => {
      state.flashcards.sort(() => Math.random() - 0.5);
      state.cardIndex = 0;
      renderCurrentCard();
    };
    document.getElementById("flashcardCard").onclick = e => {
      if (e.target.closest("#cardSpeakBtn")) return;
      document.getElementById("flashcardCard").classList.toggle("flipped");
    };
    document.getElementById("flipCardBtn").onclick = () => {
      document.getElementById("flashcardCard").classList.toggle("flipped");
    };
    document.getElementById("cardSpeakBtn").onclick = e => {
      e.stopPropagation();
      const c = state.flashcards[state.cardIndex];
      if (c) speakArabic(c.ar);
    };
    document.getElementById("prevCardBtn").onclick = () => {
      if (!state.flashcards.length) return;
      state.cardIndex = (state.cardIndex - 1 + state.flashcards.length) % state.flashcards.length;
      renderCurrentCard();
    };
    document.getElementById("nextCardBtn").onclick = () => {
      if (!state.flashcards.length) return;
      state.cardIndex = (state.cardIndex + 1) % state.flashcards.length;
      renderCurrentCard();
    };

    document.querySelectorAll(".close-modal").forEach(btn => {
      btn.onclick = () => document.getElementById(btn.dataset.close).classList.add("hidden");
    });
    document.querySelectorAll(".modal-backdrop").forEach(bg => {
      bg.onclick = e => { if (e.target === bg) bg.classList.add("hidden"); };
    });

    document.addEventListener("keydown", e => {
      const fcOpen = !document.getElementById("flashcardModal").classList.contains("hidden");
      if (!fcOpen) return;
      if (e.code === "Space") {
        e.preventDefault();
        document.getElementById("flashcardCard").classList.toggle("flipped");
      } else if (e.code === "ArrowRight") {
        document.getElementById("nextCardBtn").click();
      } else if (e.code === "ArrowLeft") {
        document.getElementById("prevCardBtn").click();
      } else if (e.code === "Escape") {
        document.getElementById("flashcardModal").classList.add("hidden");
      }
    });

    initSearch();
    renderHome();
  }

  init();
})();
