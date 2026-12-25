/* ==========================================================================
   《循证医学与循证护理》期末复习工作台 · 核心交互脚本 v1
   纯原生 ES6 | 零构建零依赖 | localStorage 持久化 | 桌面 & 平板自适应
   数据契约见 docs/data_schema.md（window.EBM_QUESTIONS / CHEATSHEETS / FLASHCARDS / META）
   ========================================================================== */
(function () {
  "use strict";

  /* ==================== 常量与工具 ==================== */
  const PROGRESS_KEY = "ha_sprint_progress_v1";
  const UI_KEY = "ha_sprint_ui_v2";

  const TYPE_LABELS = {
    SINGLE: "单选题", MULTI: "多选题", JUDGE: "判断题", TERM: "名词解释",
    BLANK: "填空题", SHORT: "简答题", ESSAY: "论述题", CALC: "计算题", CASE: "案例分析"
  };
  const TYPE_ORDER = ["SINGLE", "MULTI", "JUDGE", "TERM", "BLANK", "SHORT", "ESSAY", "CALC", "CASE"];
  const SUBJECTIVE_TYPES = new Set(["TERM", "BLANK", "SHORT", "ESSAY", "CALC", "CASE"]);
  const OBJECTIVE_TYPES = new Set(["SINGLE", "MULTI", "JUDGE"]);
  const STATUS_FILTERS = [
    { value: "ALL", label: "全部状态" },
    { value: "unanswered", label: "未做" },
    { value: "wrong", label: "错题本" },
    { value: "fav", label: "已收藏" },
    { value: "errata", label: "有勘误" },
    { value: "mastered", label: "已掌握/答对" }
  ];
  const SOURCE_FILTERS = [
    { value: "ALL", label: "全部来源" },
    { value: "pdf", label: "PDF 原卷" },
    { value: "docx", label: "DOCX 汇编" },
    { value: "both", label: "双源重题" }
  ];
  const VIEWS = ["tools", "key", "bank", "cards", "exam"];

  function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function formatMultiline(str) {
    const safe = escapeHtml(str || "").trim();
    if (!safe) return "";
    return safe.split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`).join("");
  }
  function safeJsonParse(raw, fallback) {
    try { const p = JSON.parse(raw); return p && typeof p === "object" ? p : fallback; }
    catch { return fallback; }
  }
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function pct(x, digits = 1) { return Number.isFinite(x) ? (x * 100).toFixed(digits) + "%" : "—"; }
  function num(x, digits = 2) { return Number.isFinite(x) ? x.toFixed(digits) : "—"; }
  function normalizeKeys(ans) {
    return String(ans || "").toUpperCase().replace(/[^A-Z]/g, "").split("").sort().join("");
  }
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function debounce(fn, ms) {
    let t = null;
    return function (...args) { clearTimeout(t); t = setTimeout(() => fn.apply(this, args), ms); };
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }

  /* ==================== 数据载入与体检 ==================== */
  const META = window.EBM_META || {};
  const RAW_QUESTIONS = Array.isArray(window.EBM_QUESTIONS) ? window.EBM_QUESTIONS : [];
  const CHEATSHEETS = (window.EBM_CHEATSHEETS && Array.isArray(window.EBM_CHEATSHEETS.sections)) ? window.EBM_CHEATSHEETS.sections : [];
  const FLASHCARDS = Array.isArray(window.EBM_FLASHCARDS) ? window.EBM_FLASHCARDS : [];
  const CHAPTERS = Array.isArray(META.chapters) ? META.chapters : [];
  const chapterMap = new Map(CHAPTERS.map((c) => [c.id, c]));
  const typeLabels = Object.assign({}, TYPE_LABELS, META.typeLabels || {});
  const PDF_TOTAL = Number(META.pdfTotalPages) || 0;

  const questions = RAW_QUESTIONS.map((q) => {
    const n = Object.assign({
      id: "", chapter: "", type: "SINGLE", number: 1, sources: [], pdfPage: null,
      isKey: false, groupStem: "", stem: "", options: [], answer: "", answerType: "final",
      originalAnswer: "", explanation: "", memoryTip: "", pitfall: "", keywords: [],
      errata: null, answerConflict: false, tags: [], sourceNote: "", difficulty: "", section: "", rawIds: []
    }, q);
    if (!Array.isArray(n.options)) n.options = [];
    if (!Array.isArray(n.sources)) n.sources = [];
    if (!Array.isArray(n.keywords)) n.keywords = [];
    if (!Array.isArray(n.tags)) n.tags = [];
    if (!Array.isArray(n.rawIds)) n.rawIds = [];
    return n;
  });
  const questionMap = new Map(questions.map((q) => [q.id, q]));
  const keyQuestions = questions.filter((q) => q.isKey);

  // 数据体检：只 warn 不 throw，保证占位/正式数据都能跑
  (function audit() {
    const seen = new Set();
    questions.forEach((q) => {
      if (!q.id || seen.has(q.id)) console.warn("[EBM 数据体检] 题目 ID 缺失或重复:", q.id);
      seen.add(q.id);
      if (!chapterMap.has(q.chapter)) console.warn(`[EBM 数据体检] ${q.id} 章节 ${q.chapter} 不在 EBM_META.chapters`);
      if (!q.stem) console.warn(`[EBM 数据体检] ${q.id} 题干为空`);
      if (OBJECTIVE_TYPES.has(q.type) && q.type !== "JUDGE") {
        const keys = q.options.map((o) => String(o.key).toUpperCase());
        normalizeKeys(q.answer).split("").forEach((k) => {
          if (k && !keys.includes(k)) console.warn(`[EBM 数据体检] ${q.id} 答案字母 ${k} 不在选项中`);
        });
      }
      if (SUBJECTIVE_TYPES.has(q.type)) {
        // 挖空只作用于参考答案文本（精讲不挖空），关键词须在 answer 中命中
        const hay = q.answer || "";
        q.keywords.forEach((kw) => {
          if (kw && !hay.includes(kw)) console.warn(`[EBM 数据体检] ${q.id} 关键词「${kw}」未在参考答案中命中`);
        });
      }
    });
    if (META.totalQuestions != null && META.totalQuestions !== questions.length) {
      console.warn(`[EBM 数据体检] META.totalQuestions=${META.totalQuestions} 与实际 ${questions.length} 不一致`);
    }
    const keyN = questions.filter((q) => q.isKey).length;
    if (META.keyQuestionCount != null && META.keyQuestionCount !== keyN) {
      console.warn(`[EBM 数据体检] META.keyQuestionCount=${META.keyQuestionCount} 与实际 ${keyN} 不一致`);
    }
    const errataN = questions.filter((q) => q.errata).length;
    if (META.errataCount != null && META.errataCount !== errataN) {
      console.warn(`[EBM 数据体检] META.errataCount=${META.errataCount} 与实际 ${errataN} 不一致`);
    }
  })();

  function isSubjective(q) { return SUBJECTIVE_TYPES.has(q.type); }
  function chapterTitle(id) { const c = chapterMap.get(id); return c ? c.title : (id || "未分章"); }
  function chapterShort(id) { const c = chapterMap.get(id); return c ? (c.shortTitle || c.title) : (id || "未分章"); }
  function sourceLabel(q) {
    const s = q.sources || [];
    if (s.includes("pdf") && s.includes("docx")) return "双源";
    if (s.includes("pdf")) return "PDF";
    if (s.includes("docx")) return "DOCX";
    return "—";
  }
  function pdfPageOf(q) {
    if (Array.isArray(q.pdfPage)) return Number(q.pdfPage[0]) || null;
    return Number(q.pdfPage) || null;
  }
  function pdfPageUrl(page) {
    const nn = String(page).padStart(2, "0");
    const pattern = META.pdfPagePattern || "./assets/pdf_pages/page_{nn}.webp";
    return pattern.replace("{nn}", nn);
  }

  /* ==================== 持久化状态 ==================== */
  function defaultProgress() {
    return { records: {}, wrongIds: [], favoriteIds: [], selfRatings: {}, flashRatings: {}, lastQuestionId: "", examHistory: [] };
  }
  function defaultUi() {
    return {
      theme: "light", headerCollapsed: false, filtersCollapsed: false,
      view: "tools", mode: "practice", clozeMode: true, bankLayout: "chapter",
      filters: {
        key: { chapter: "ALL", type: "ALL", status: "ALL", search: "" },
        bank: { source: "ALL", chapter: "ALL", type: "ALL", status: "ALL", search: "" }
      },
      activeQuestionId: { key: "", bank: "" },
      cardsCategory: "ALL", cardsIndex: 0
    };
  }
  const savedProgress = safeJsonParse(localStorage.getItem(PROGRESS_KEY), null);
  const progress = Object.assign(defaultProgress(), savedProgress || {});
  if (!progress.records || typeof progress.records !== "object") progress.records = {};
  ["wrongIds", "favoriteIds", "examHistory"].forEach((k) => { if (!Array.isArray(progress[k])) progress[k] = []; });
  if (!progress.selfRatings || typeof progress.selfRatings !== "object") progress.selfRatings = {};
  if (!progress.flashRatings || typeof progress.flashRatings !== "object") progress.flashRatings = {};

  const savedUi = safeJsonParse(localStorage.getItem(UI_KEY), null);
  const ui = Object.assign(defaultUi(), savedUi || {});
  ui.filters = {
    key: Object.assign(defaultUi().filters.key, savedUi && savedUi.filters && savedUi.filters.key),
    bank: Object.assign(defaultUi().filters.bank, savedUi && savedUi.filters && savedUi.filters.bank)
  };
  ui.activeQuestionId = Object.assign({ key: "", bank: "" }, savedUi && savedUi.activeQuestionId);
  if (!VIEWS.includes(ui.view)) ui.view = "tools";
  if (!["practice", "recite"].includes(ui.mode)) ui.mode = "practice";
  if (!["chapter", "page"].includes(ui.bankLayout)) ui.bankLayout = "chapter";

  // 运行期临时状态（不持久化）
  const runtime = {
    multiDraft: {},          // qid -> Set(keys)
    revealedIds: new Set(),  // 主动显示答案的题
    hiddenAnswers: new Set(), // 主观题「隐藏重背」临时收起
    revealedClozes: new Map(), // qid -> Set(maskIdx)
    closedChapters: new Set(),
    closedCsSections: new Set(),
    bankPage: 1,
    bankExpanded: new Set(),
    examReviewOpen: new Set(),
    flashFlipped: false,
    exam: null,              // {ids, answers, currentIndex, endsAt, submitted, score...}
    examTimer: null,
    pdf: { open: false, page: 1, originPage: 1, zoom: "fit" },
    pyramidLevel: 4,
    csSearch: "",
    toastTimer: null
  };

  function saveProgress() {
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)); }
    catch { showToast("本地存储空间不足，建议导出 JSON 备份进度"); }
  }
  function saveUi() {
    try { localStorage.setItem(UI_KEY, JSON.stringify(ui)); } catch { /* 忽略 */ }
  }

  /* ==================== 进度辅助 ==================== */
  function isFavorite(id) { return progress.favoriteIds.includes(id); }
  function isInWrongBook(id) { return progress.wrongIds.includes(id); }
  function toggleFavorite(id) {
    const i = progress.favoriteIds.indexOf(id);
    if (i >= 0) { progress.favoriteIds.splice(i, 1); showToast("已取消收藏"); }
    else { progress.favoriteIds.push(id); showToast("已加入收藏夹 ★"); }
    saveProgress();
  }
  function addToWrongBook(id) { if (!progress.wrongIds.includes(id)) progress.wrongIds.push(id); }
  function removeFromWrongBook(id, silent) {
    const i = progress.wrongIds.indexOf(id);
    if (i >= 0) { progress.wrongIds.splice(i, 1); saveProgress(); if (!silent) showToast("已移出错题本"); return true; }
    return false;
  }
  function recordAnswer(qid, status, userAnswer) {
    progress.records[qid] = { status, userAnswer: userAnswer || "", updatedAt: Date.now() };
    progress.lastQuestionId = qid;
    if (status === "wrong") addToWrongBook(qid);
    if (status === "correct") removeFromWrongBook(qid, true);
    saveProgress();
  }
  function rateSelf(id, rating, isFlash) {
    const store = isFlash ? progress.flashRatings : progress.selfRatings;
    store[id] = rating;
    if (!isFlash) {
      if (rating === "again") addToWrongBook(id);
      else removeFromWrongBook(id, true);
      progress.records[id] = { status: rating === "mastered" ? "correct" : rating === "again" ? "wrong" : "revealed", userAnswer: "", updatedAt: Date.now() };
    }
    saveProgress();
    showToast(rating === "mastered" ? "已标记「已掌握」✓" : rating === "fuzzy" ? "已标记「模糊」，稍后再巩固" : "已加入再背队列，错题本同步收录");
  }
  function doneCount() { return Object.keys(progress.records).length; }

  /* ==================== 筛选 ==================== */
  function getFilteredQuestions(viewKey) {
    const f = ui.filters[viewKey] || {};
    let list = viewKey === "key" ? keyQuestions : questions;
    if (f.source && f.source !== "ALL") {
      list = list.filter((q) => {
        const s = q.sources || [];
        if (f.source === "both") return s.includes("pdf") && s.includes("docx");
        return s.includes(f.source);
      });
    }
    if (f.chapter && f.chapter !== "ALL") list = list.filter((q) => q.chapter === f.chapter);
    if (f.type && f.type !== "ALL") list = list.filter((q) => q.type === f.type);
    if (f.status && f.status !== "ALL") {
      list = list.filter((q) => {
        const rec = progress.records[q.id];
        switch (f.status) {
          case "unanswered": return !rec;
          case "wrong": return isInWrongBook(q.id);
          case "fav": return isFavorite(q.id);
          case "errata": return Boolean(q.errata) || q.answerConflict;
          case "mastered": return rec && rec.status === "correct";
          default: return true;
        }
      });
    }
    const kw = (f.search || "").trim().toLowerCase();
    if (kw) {
      list = list.filter((q) => {
        const hay = [q.stem, q.groupStem, q.answer, q.explanation, q.memoryTip, ...(q.options || []).map((o) => o.text), ...(q.tags || [])].join("\n").toLowerCase();
        return hay.includes(kw);
      });
    }
    // 按章节顺序 → 题号排序，保证列表稳定可预期
    const chOrder = new Map(CHAPTERS.map((c, i) => [c.id, i]));
    return list.slice().sort((a, b) => (chOrder.get(a.chapter) ?? 99) - (chOrder.get(b.chapter) ?? 99) || a.number - b.number || a.id.localeCompare(b.id));
  }

  /* ==================== 通用渲染骨架 ==================== */
  const $main = $("#main");
  const $dialog = $("#appDialog");
  const $dialogContent = $("#dialogContent");
  const $toast = $("#toast");
  const $pdfLightbox = $("#pdfLightbox");

  function showToast(msg) {
    if (!$toast) return;
    $toast.textContent = msg;
    $toast.classList.add("show");
    clearTimeout(runtime.toastTimer);
    runtime.toastTimer = setTimeout(() => $toast.classList.remove("show"), 2200);
  }
  function openDialog(html) {
    $dialogContent.innerHTML = html;
    if (!$dialog.open) $dialog.showModal();
  }
  function closeDialog() { if ($dialog.open) $dialog.close(); }

  function syncHeader() {
    const header = $("#siteHeader");
    header.classList.toggle("is-collapsed", ui.headerCollapsed);
    document.body.classList.toggle("header-collapsed", ui.headerCollapsed);
    $("#headerCollapsedBar").hidden = !ui.headerCollapsed;
    $("#headerCollapseBtn").setAttribute("aria-expanded", String(!ui.headerCollapsed));
    $all(".nav-tab").forEach((b) => b.classList.toggle("active", b.dataset.view === ui.view));
    $all(".mini-tab").forEach((b) => b.classList.toggle("active", b.dataset.view === ui.view));
    const cp = $("#collapsedProgress");
    if (cp) cp.textContent = `已做 ${doneCount()}/${questions.length} · 错题 ${progress.wrongIds.length}`;
    measureHeader();
  }
  // 实测头部高度写入 CSS 变量，保证 sticky 题干/筛选栏在任何换行布局下都不被遮挡
  function measureHeader() {
    const header = $("#siteHeader");
    if (!header) return;
    const h = Math.ceil(header.getBoundingClientRect().height);
    document.documentElement.style.setProperty("--header-h", h + "px");
  }
  window.addEventListener("resize", debounce(measureHeader, 120));
  function applyTheme() {
    document.documentElement.setAttribute("data-theme", ui.theme);
    const dark = ui.theme === "dark";
    const btn = $("#themeToggleBtn");
    btn.setAttribute("aria-pressed", String(dark));
    $(".theme-icon", btn).textContent = dark ? "☀" : "☾";
    $(".theme-label", btn).textContent = dark ? "浅色纸白" : "深色护眼";
    $("#themeToggleBtnMini").textContent = dark ? "☀" : "☾";
    const tc = document.querySelector('meta[name="theme-color"]');
    if (tc) tc.setAttribute("content", dark ? "#101817" : "#0F5C5C");
  }
  function setView(view) {
    if (!VIEWS.includes(view)) return;
    if (runtime.exam && !runtime.exam.submitted && view !== "exam") {
      showToast("模拟考计时仍在后台继续，随时可回到「模拟自测」Tab 继续作答");
    }
    ui.view = view;
    saveUi();
    render();
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function render() {
    syncHeader();
    applyTheme();
    $("#placeholderBanner").hidden = !META.placeholder;
    $("#footerMeta").textContent = `${META.version || ""} · 题库 ${questions.length} 题 · 重点 ${keyQuestions.length} · 勘误 ${questions.filter((q) => q.errata).length} · 更新 ${META.builtAt || "—"}`;
    switch (ui.view) {
      case "tools": renderToolsView(); break;
      case "key": renderPracticeView("key"); break;
      case "bank": renderBankView(); break;
      case "cards": renderCardsView(); break;
      case "exam": renderExamView(); break;
    }
    measureHeader();
  }

  /* ==================== 视图Ⅰ：速查与实战工具 ==================== */
  const PYRAMID_LEVELS = [
    { level: 6, name: "系统评价 / Meta 分析", sub: "Systematic Review · Meta", strength: 6, color: "#0B4A4A",
      types: ["多个 RCT 的系统评价与定量合并", "Cochrane 系统评价"], note: "证据金字塔塔尖：按预先方案全面检索、严格评价并合并同类研究，结论最稳健。注意：质量差的 Meta 分析未必优于单个大样本 RCT。",
      exam: "异质性 I² 判读、森林图/漏斗图元素、固定 vs 随机效应选择", qids: ["ebm-026", "ebm-032"] },
    { level: 5, name: "随机对照试验 RCT", sub: "Randomized Controlled Trial", strength: 5, color: "#0F5C5C",
      types: ["单个大样本 RCT", "RCT 的亚组分析"], note: "治疗性问题的金标准：随机化 + 分配隐藏 + 盲法 + ITT 四大护法，因果论证强度最高。",
      exam: "分配隐藏≠盲法、ITT 含义、RR/ARR/NNT 计算", qids: ["ebm-084", "ebm-108"] },
    { level: 4, name: "队列研究", sub: "Cohort Study", strength: 4, color: "#1E7E5A",
      types: ["前瞻性队列", "回顾性队列"], note: "由因到果，可计算发病率与 RR；病因/预后问题的重要设计，耗时长、易失访。",
      exam: "队列算 RR、失访偏倚", qids: ["ebm-083"] },
    { level: 3, name: "病例对照研究", sub: "Case-Control Study", strength: 3, color: "#B4690E",
      types: ["病例对照", "巢式病例对照"], note: "由果溯因，省时省钱适合罕见病；只能算 OR，不能直接算 RR；易回忆偏倚。",
      exam: "OR=ad/bc、罕见病时 OR≈RR", qids: ["ebm-045"] },
    { level: 2, name: "横断面研究 / 病例系列", sub: "Cross-sectional · Case Series", strength: 2, color: "#C98A3D",
      types: ["现况调查", "病例系列报告"], note: "某一时点的快照，提供患病率；不能确定因果时序。",
      exam: "患病率 vs 发病率", qids: ["ebm-087"] },
    { level: 1, name: "病例报告 / 专家意见", sub: "Case Report · Expert Opinion", strength: 1, color: "#C83E37",
      types: ["个案报告", "叙述性综述", "专家经验与基础研究推论"], note: "塔底：提出假说的起点，偏倚风险最高，不能单独作为临床决策依据。",
      exam: "传统综述 vs 系统评价的区别", qids: ["ebm-096"] }
  ];

  function pyramidSvg() {
    const W = 470, H = 352, cx = 190, topY = 18, botY = H - 16;
    const n = PYRAMID_LEVELS.length;
    const layerH = (botY - topY) / n;
    const halfAt = (y) => ((y - topY) / (botY - topY)) * 165;
    let layers = "";
    PYRAMID_LEVELS.forEach((lv, i) => {
      const y0 = topY + i * layerH, y1 = y0 + layerH - 3;
      const h0 = halfAt(y0), h1 = halfAt(y1);
      const pts = `${cx - h0},${y0} ${cx + h0},${y0} ${cx + h1},${y1} ${cx - h1},${y1}`;
      const midY = (y0 + y1) / 2;
      const sel = runtime.pyramidLevel === lv.level;
      // 顶部窄层：标签放右侧引线外，避免文字溢出塔身
      const inside = h1 > 105;
      const labelX = inside ? cx : cx + halfAt(midY) + 16;
      const anchor = inside ? "middle" : "start";
      const leader = inside ? "" : `<line x1="${cx + halfAt(midY) + 3}" y1="${midY}" x2="${labelX - 5}" y2="${midY}" class="svg-line" stroke-width="1"/>`;
      const nameSize = inside ? 12 : 11.5;
      const subSize = inside ? 10 : 8.5;
      layers += `<g class="pyr-layer${sel ? " selected" : ""}" data-pyramid="${lv.level}" role="button" tabindex="0" aria-label="${escapeHtml(lv.name)}">
        <polygon points="${pts}" fill="${lv.color}"></polygon>${leader}
        <text x="${labelX}" y="${midY - 1}" text-anchor="${anchor}" font-size="${nameSize}"${inside ? "" : ' class="pyr-outside"'}>${escapeHtml(lv.name)}</text>
        <text x="${labelX}" y="${midY + 13}" text-anchor="${anchor}" font-size="${subSize}" class="pyr-sub${inside ? "" : " pyr-outside"}">${escapeHtml(lv.sub)}</text>
      </g>`;
    });
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="证据分级金字塔，点击各层查看详情">${layers}
      <text x="${cx}" y="${H - 2}" text-anchor="middle" font-size="10" class="svg-muted">▲ 越往上证据强度越高 · 点击每一层</text></svg>`;
  }

  function pyramidDetail() {
    const lv = PYRAMID_LEVELS.find((l) => l.level === runtime.pyramidLevel) || PYRAMID_LEVELS[0];
    const bars = Array.from({ length: 6 }, (_, i) => `<i class="${i < lv.strength ? "on" : ""}"></i>`).join("");
    const links = (lv.qids || []).filter((id) => questionMap.has(id)).map((id) => {
      const q = questionMap.get(id);
      return `<button class="btn btn-xs" data-action="goto-question" data-qid="${escapeHtml(id)}" type="button">→ 练这题：${escapeHtml(q.stem.slice(0, 16))}…</button>`;
    }).join("");
    return `<div class="pyr-detail-head"><h3>${escapeHtml(lv.name)}</h3><span class="badge badge-type">${escapeHtml(lv.sub)}</span></div>
      <div style="display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--muted);">证据强度 <span class="pyr-strength">${bars}</span> ${lv.strength}/6</div>
      <div class="pyr-detail-body"><p>${escapeHtml(lv.note)}</p>
        <ul>${lv.types.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>
        <p><strong style="color:var(--amber);">代表考点：</strong>${escapeHtml(lv.exam)}</p></div>
      ${links ? `<div class="pyr-q-links">${links}</div>` : ""}`;
  }

  /* ---- 诊断四格表计算器 ---- */
  const DIAG_PRESETS = [
    { label: "经典例题 TP80/FP20/FN10/TN90", tp: 80, fp: 20, fn: 10, tn: 90 },
    { label: "高灵敏筛查 TP95/FP40/FN5/TN60", tp: 95, fp: 40, fn: 5, tn: 60 },
    { label: "高特异确诊 TP60/FP5/FN40/TN95", tp: 60, fp: 5, fn: 40, tn: 95 }
  ];
  function diagCalcHtml() {
    return `<div class="calc-grid">
      <div class="calc-inputs">
        <table class="four-table" aria-label="诊断试验四格表输入">
          <tr><th></th><th>金标准·患病</th><th>金标准·非患病</th></tr>
          <tr><th>试验阳性</th><td><input id="diagTP" type="number" min="0" step="1" value="80" aria-label="真阳性 TP (a)"></td><td><input id="diagFP" type="number" min="0" step="1" value="20" aria-label="假阳性 FP (b)"></td></tr>
          <tr><th>试验阴性</th><td><input id="diagFN" type="number" min="0" step="1" value="10" aria-label="假阴性 FN (c)"></td><td><input id="diagTN" type="number" min="0" step="1" value="90" aria-label="真阴性 TN (d)"></td></tr>
        </table>
        <div class="calc-presets">${DIAG_PRESETS.map((p, i) => `<button class="btn btn-xs" data-action="diag-preset" data-idx="${i}" type="button">${escapeHtml(p.label)}</button>`).join("")}</div>
        <div class="formula-strip"><span>Se=a/(a+c)</span><span>Sp=d/(b+d)</span><span>PPV=a/(a+b)</span><span>NPV=d/(c+d)</span><span>+LR=Se/(1−Sp)</span><span>−LR=(1−Se)/Sp</span><span>Youden=Se+Sp−1</span><span>Acc=(a+d)/N</span></div>
        <div class="calc-interpret" style="margin-top:0;"><strong>口诀：</strong>灵敏特异竖着除（按金标准列），预测值横着除（按试验行）。SnNout：高灵敏阴性可排除；SpPin：高特异阳性可确诊。</div>
      </div>
      <div><div class="calc-results" id="diagResults"></div><div class="calc-interpret" id="diagInterpret"></div></div>
    </div>`;
  }
  function readDiagInputs() {
    const v = (id) => Math.max(0, Number($("#" + id).value) || 0);
    return { a: v("diagTP"), b: v("diagFP"), c: v("diagFN"), d: v("diagTN") };
  }
  function updateDiagCalc() {
    const box = $("#diagResults"); if (!box) return;
    const { a, b, c, d } = readDiagInputs();
    const N = a + b + c + d;
    const se = (a + c) > 0 ? a / (a + c) : NaN;
    const sp = (b + d) > 0 ? d / (b + d) : NaN;
    const ppv = (a + b) > 0 ? a / (a + b) : NaN;
    const npv = (c + d) > 0 ? d / (c + d) : NaN;
    const plr = Number.isFinite(se) && Number.isFinite(sp) && sp < 1 ? se / (1 - sp) : NaN;
    const nlr = Number.isFinite(se) && Number.isFinite(sp) && sp > 0 ? (1 - se) / sp : NaN;
    const youden = Number.isFinite(se) && Number.isFinite(sp) ? se + sp - 1 : NaN;
    const acc = N > 0 ? (a + d) / N : NaN;
    const prev = N > 0 ? (a + c) / N : NaN;
    const metrics = [
      { name: "灵敏度 Se", value: pct(se), formula: `${a}/${a + c}`, note: "漏诊率 " + pct(1 - se) },
      { name: "特异度 Sp", value: pct(sp), formula: `${d}/${b + d}`, note: "误诊率 " + pct(1 - sp) },
      { name: "阳性预测值 PPV", value: pct(ppv), formula: `${a}/${a + b}`, note: "受患病率影响" },
      { name: "阴性预测值 NPV", value: pct(npv), formula: `${d}/${c + d}`, note: "受患病率影响" },
      { name: "阳性似然比 +LR", value: num(plr), formula: "Se/(1−Sp)", note: plr >= 10 ? "≥10 强确诊价值" : "中等确诊价值", cls: plr >= 10 ? "good" : "" },
      { name: "阴性似然比 −LR", value: num(nlr, 3), formula: "(1−Se)/Sp", note: nlr <= 0.1 ? "≤0.1 强排除价值" : "排除价值一般", cls: nlr <= 0.1 ? "good" : "" },
      { name: "约登指数", value: num(youden, 3), formula: "Se+Sp−1", note: "越接近 1 越好" },
      { name: "准确度", value: pct(acc), formula: `${a + d}/${N}`, note: "粗一致性" },
      { name: "患病率（本样本）", value: pct(prev), formula: `${a + c}/${N}`, note: "影响 PPV/NPV" }
    ];
    box.innerHTML = metrics.map((m) => `<div class="metric ${m.cls || ""}"><span class="metric-name">${escapeHtml(m.name)}</span><span class="metric-value">${escapeHtml(m.value)}</span><span class="metric-formula">${escapeHtml(m.formula)}</span><span class="metric-note">${escapeHtml(m.note)}</span></div>`).join("");
    const it = $("#diagInterpret");
    if (!N) { it.innerHTML = "请输入四格表数值（至少一格 > 0）。"; return; }
    let msg = `<strong>临床解读：</strong>该试验灵敏度 ${pct(se)}、特异度 ${pct(sp)}。`;
    if (Number.isFinite(plr)) msg += plr >= 10 ? "+LR≥10，阳性结果对确诊有较强价值；" : "+LR 未达 10，阳性确诊价值中等，需结合临床；";
    if (Number.isFinite(nlr)) msg += nlr <= 0.1 ? "−LR≤0.1，阴性结果可较可靠地排除疾病。" : "−LR>0.1，阴性排除能力有限。";
    msg += ` 本样本患病率 ${pct(prev)}——若用于患病率更低的人群，PPV 会下降、NPV 会上升，而 Se/Sp/LR 不变。`;
    it.innerHTML = msg;
  }

  /* ---- 治疗效应量计算器 ---- */
  function effectCalcHtml() {
    return `<div class="calc-grid">
      <div class="calc-inputs">
        <div class="calc-row2">
          <div class="calc-field"><label for="effCtrlN">对照组总人数</label><input id="effCtrlN" type="number" min="1" step="1" value="200"></div>
          <div class="calc-field"><label for="effCtrlE">对照组事件数</label><input id="effCtrlE" type="number" min="0" step="1" value="40"></div>
        </div>
        <div class="calc-row2">
          <div class="calc-field"><label for="effTrtN">试验组总人数</label><input id="effTrtN" type="number" min="1" step="1" value="200"></div>
          <div class="calc-field"><label for="effTrtE">试验组事件数</label><input id="effTrtE" type="number" min="0" step="1" value="20"></div>
        </div>
        <div class="calc-presets">
          <button class="btn btn-xs" data-action="effect-preset" data-preset="classic" type="button">经典例题 40/200 vs 20/200</button>
          <button class="btn btn-xs" data-action="effect-preset" data-preset="lowrisk" type="button">低危人群 4/200 vs 2/200</button>
          <button class="btn btn-xs" data-action="effect-preset" data-preset="harm" type="button">不良事件 NNH 示例</button>
        </div>
        <div class="formula-strip"><span>CER=对照事件/对照总数</span><span>EER=试验事件/试验总数</span><span>RR=EER/CER</span><span>RRR=1−RR</span><span>ARR=CER−EER</span><span>NNT=⌈1/ARR⌉</span></div>
        <div class="calc-interpret" style="margin-top:0;"><strong>口诀：</strong>RR 除一除，RRR 一减 RR，ARR 直接减，NNT 取倒数再进一。事件可以是「坏结局」（卒中）也可以是「好结局」（治愈），解读方向随之反转。</div>
      </div>
      <div><div class="calc-results" id="effectResults"></div><div class="calc-interpret" id="effectInterpret"></div></div>
    </div>`;
  }
  function updateEffectCalc() {
    const box = $("#effectResults"); if (!box) return;
    const cn = Math.max(0, Number($("#effCtrlN").value) || 0);
    const ce = Math.max(0, Number($("#effCtrlE").value) || 0);
    const tn = Math.max(0, Number($("#effTrtN").value) || 0);
    const te = Math.max(0, Number($("#effTrtE").value) || 0);
    const cer = cn > 0 ? ce / cn : NaN;
    const eer = tn > 0 ? te / tn : NaN;
    const rr = Number.isFinite(cer) && cer > 0 ? eer / cer : NaN;
    const rrr = Number.isFinite(rr) ? 1 - rr : NaN;
    const arr = Number.isFinite(cer) && Number.isFinite(eer) ? cer - eer : NaN;
    const nnt = Number.isFinite(arr) && arr > 0 ? Math.ceil(1 / arr) : NaN;
    const nnh = Number.isFinite(arr) && arr < 0 ? Math.ceil(1 / -arr) : NaN;
    const metrics = [
      { name: "CER 对照组事件率", value: pct(cer), formula: `${ce}/${cn}` },
      { name: "EER 试验组事件率", value: pct(eer), formula: `${te}/${tn}` },
      { name: "RR 相对危险度", value: num(rr), formula: "EER/CER", note: rr < 1 ? "试验组风险更低" : rr > 1 ? "试验组风险更高" : "" },
      { name: "RRR 相对降低", value: pct(rrr), formula: "1−RR", note: "相对值，易夸大感受" },
      { name: "ARR 绝对降低", value: pct(arr), formula: "CER−EER", note: "负值=绝对增加 ARI" },
      { name: "NNT 需治疗人数", value: Number.isFinite(nnt) ? String(nnt) : "—", formula: "⌈1/ARR⌉", cls: "good", note: Number.isFinite(nnt) ? `每治 ${nnt} 人多避免 1 例事件` : "ARR≤0 时无获益 NNT" },
      { name: "NNH 需伤害人数", value: Number.isFinite(nnh) ? String(nnh) : "—", formula: "⌈1/ARI⌉", cls: Number.isFinite(nnh) ? "warn" : "", note: Number.isFinite(nnh) ? `每治 ${nnh} 人多出现 1 例事件` : "试验组事件更少时无 NNH" }
    ];
    box.innerHTML = metrics.map((m) => `<div class="metric ${m.cls || ""}"><span class="metric-name">${escapeHtml(m.name)}</span><span class="metric-value">${escapeHtml(m.value)}</span><span class="metric-formula">${escapeHtml(m.formula)}</span>${m.note ? `<span class="metric-note">${escapeHtml(m.note)}</span>` : ""}</div>`).join("");
    const it = $("#effectInterpret");
    if (!cn || !tn) { it.innerHTML = "请输入两组人数（>0）与事件数。"; return; }
    if (ce > cn || te > tn) { it.innerHTML = '<strong style="color:var(--coral);">事件数不能大于该组总人数，请检查输入。</strong>'; return; }
    let msg = "";
    if (Number.isFinite(arr) && arr > 0) {
      msg = `<strong>临床解读：</strong>干预使事件绝对风险下降 ${pct(arr)}（相对下降 ${pct(rrr)}）。NNT=${nnt}：每治疗 ${nnt} 名患者可多避免 1 例事件。`;
      msg += cer <= 0.05 ? " 注意：基线风险很低时，即使 RRR 可观，绝对获益仍小、NNT 偏大——这正是「RRR 相同而 NNT 不同」的考点。" : " 若把同样 RRR 用于低危人群，ARR 会缩小、NNT 会增大。";
    } else if (Number.isFinite(arr) && arr < 0) {
      msg = `<strong style="color:var(--coral);">警示：</strong>试验组事件率高于对照组（ARI=${pct(-arr)}），若事件为不良结局则提示伤害，NNH=${nnh}：每治疗 ${nnh} 人多出现 1 例事件。`;
    } else {
      msg = "<strong>临床解读：</strong>两组事件率相同，ARR=0，无绝对获益，NNT 不存在（∞）。";
    }
    it.innerHTML = msg;
  }

  /* ---- Meta 分析图解 SVG ---- */
  function forestSvg() {
    const rows = [
      { name: "Study A (2018)", w: 14, est: 0.72, lo: 0.52, hi: 0.98 },
      { name: "Study B (2019)", w: 20, est: 0.85, lo: 0.66, hi: 1.09 },
      { name: "Study C (2020)", w: 26, est: 0.68, lo: 0.54, hi: 0.86 },
      { name: "Study D (2021)", w: 16, est: 0.95, lo: 0.70, hi: 1.29 },
      { name: "Study E (2022)", w: 24, est: 0.78, lo: 0.62, hi: 0.98 }
    ];
    const W = 460, H = 250, x0 = 150, x1 = 430;
    const sx = (v) => x0 + ((Math.log(v) - Math.log(0.4)) / (Math.log(2.0) - Math.log(0.4))) * (x1 - x0);
    let g = "";
    rows.forEach((r, i) => {
      const y = 34 + i * 32;
      const half = 3 + r.w / 6;
      g += `<text x="8" y="${y + 4}" font-size="11" class="svg-ink">${escapeHtml(r.name)}</text>
        <line x1="${sx(r.lo)}" y1="${y}" x2="${sx(r.hi)}" y2="${y}" class="svg-primary" stroke-width="1.6"/>
        <line x1="${sx(r.lo)}" y1="${y - 4}" x2="${sx(r.lo)}" y2="${y + 4}" class="svg-primary" stroke-width="1.6"/>
        <line x1="${sx(r.hi)}" y1="${y - 4}" x2="${sx(r.hi)}" y2="${y + 4}" class="svg-primary" stroke-width="1.6"/>
        <rect x="${sx(r.est) - half}" y="${y - half}" width="${half * 2}" height="${half * 2}" class="svg-primary-fill"/>
        <text x="${x1 + 6}" y="${y + 4}" font-size="10" class="svg-muted">${r.w}%</text>`;
    });
    const py = 34 + rows.length * 32 + 6;
    const pe = 0.78, plo = 0.69, phi = 0.88;
    g += `<line x1="${sx(1)}" y1="20" x2="${sx(1)}" y2="${py + 14}" class="svg-coral" stroke-width="1.4" stroke-dasharray="5 4"/>
      <polygon points="${sx(plo)},${py} ${sx(pe)},${py - 8} ${sx(phi)},${py} ${sx(pe)},${py + 8}" class="svg-amber-fill"/>
      <text x="8" y="${py + 4}" font-size="11.5" font-weight="700" class="svg-ink">合并效应 (菱形)</text>
      <text x="${sx(1)}" y="14" font-size="10" text-anchor="middle" class="svg-muted">无效线 RR=1</text>
      <text x="${x0}" y="${H - 8}" font-size="10" class="svg-muted">0.4</text>
      <text x="${sx(1)}" y="${H - 8}" font-size="10" text-anchor="middle" class="svg-muted">1</text>
      <text x="${x1}" y="${H - 8}" font-size="10" text-anchor="end" class="svg-muted">2.0</text>
      <text x="${(x0 + x1) / 2}" y="${H - 8}" font-size="10" text-anchor="middle" class="svg-muted">←  favour 试验组 ｜ favour 对照组 →</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="森林图示意">${g}</svg>`;
  }
  function funnelSvg() {
    const W = 460, H = 250, cx = 230, topY = 30, botY = 210;
    const pts = [
      [230, 42, 5], [218, 60, 4.4], [243, 66, 4.2], [200, 92, 3.8], [258, 98, 3.6],
      [178, 128, 3.2], [282, 134, 3.1], [150, 164, 2.8], [310, 170, 2.7], [122, 196, 2.5], [338, 198, 2.4]
    ];
    let g = `<line x1="${cx}" y1="${topY - 8}" x2="${cx}" y2="${botY}" class="svg-coral" stroke-width="1.4" stroke-dasharray="5 4"/>
      <line x1="${cx}" y1="${topY}" x2="${cx - 130}" y2="${botY}" class="svg-line" stroke-width="1.2"/>
      <line x1="${cx}" y1="${topY}" x2="${cx + 130}" y2="${botY}" class="svg-line" stroke-width="1.2"/>
      <text x="${cx}" y="16" font-size="10" text-anchor="middle" class="svg-muted">合并效应</text>
      <text x="14" y="${topY + 4}" font-size="10" class="svg-muted">精确度高</text>
      <text x="14" y="${botY}" font-size="10" class="svg-muted">精确度低</text>
      <text x="${cx}" y="${botY + 22}" font-size="10" text-anchor="middle" class="svg-muted">效应量 (如 log RR) →</text>`;
    pts.forEach(([x, y, r]) => { g += `<circle cx="${x}" cy="${y}" r="${r}" class="svg-primary-fill" opacity="0.85"/>`; });
    g += `<text x="${cx + 132}" y="${botY - 40}" font-size="10.5" class="svg-muted">对称倒漏斗 = 理想</text>
      <text x="${cx + 132}" y="${botY - 24}" font-size="10.5" class="svg-muted">左下缺角 → 疑发表偏倚</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="漏斗图示意">${g}</svg>`;
  }

  function metaSectionHtml() {
    return `<div class="card" id="metaCard">
      <h2 class="card-title"><span class="ct-icon">🌲</span>系统评价与 Meta 分析 · 图解速查</h2>
      <p class="card-sub">森林图看「单个研究与合并效应」，漏斗图看「发表偏倚」，I² 看「异质性大小」。</p>
      <div class="meta-figs">
        <div class="fig-card"><h4>森林图 Forest Plot</h4>${forestSvg()}
          <ul class="fig-legend">
            <li><strong>方块</strong>＝单个研究效应量，大小＝权重（样本/精度）</li>
            <li><strong>横线</strong>＝该研究 95%CI，跨过无效线则该研究无统计学意义</li>
            <li><strong>菱形</strong>＝合并效应量，左右端点为其 95%CI；跨无效线→合并无意义</li>
            <li><strong>竖直虚线</strong>＝无效线：RR/OR 为 1，MD/ARR 为 0</li>
          </ul>
        </div>
        <div class="fig-card"><h4>漏斗图 Funnel Plot</h4>${funnelSvg()}
          <ul class="fig-legend">
            <li>横轴＝效应量，纵轴＝精确度（样本量/标准误倒数）</li>
            <li>理想呈<strong>对称倒漏斗</strong>；明显不对称提示<strong>发表偏倚</strong>可能</li>
            <li>不对称也可由小样本效应、异质性、方法学质量差导致，不能一口咬定</li>
            <li>可用 Egger 检验等定量评估；研究数 &lt;10 时判断力有限</li>
          </ul>
        </div>
      </div>
      <hr class="section-rule">
      <h4 style="font-size:14.5px;">I² 异质性阈值与模型选择</h4>
      <div class="threshold-bar" role="img" aria-label="I平方阈值：0到25%低，25到50%中，大于50%高"><span class="tb-low">0–25% 低</span><span class="tb-mid">25–50% 中</span><span class="tb-high">&gt;50% 高</span></div>
      <div class="calc-interpret"><strong>选择口诀：</strong>Q 检验定「有无」（P 值，常取 α=0.10），I² 定「大小」。<strong>P&gt;0.10 且 I²&lt;50%</strong> → 固定效应模型；否则先找异质性来源（亚组分析 / 敏感性分析 / Meta 回归），仍不可解释 → 随机效应模型（结论保守）或仅描述不合并。<br><strong>红线：</strong>随机效应模型不是异质性的「免死金牌」；实质性异质性过大时不应强行合并。</div>
    </div>`;
  }

  /* ---- 速查表渲染 ---- */
  function csBlockHtml(b) {
    if (b.kind === "table") {
      return `<div class="cs-block"><div class="cs-block-title">${escapeHtml(b.title || "")}</div>
        <div class="table-wrap"><table class="cs-table"><thead><tr>${(b.headers || []).map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead>
        <tbody>${(b.rows || []).map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></div>`;
    }
    if (b.kind === "list") {
      const tone = ["info", "warn", "danger", "success"].includes(b.tone) ? b.tone : "";
      return `<div class="cs-block"><div class="cs-block-title">${escapeHtml(b.title || "")}</div>
        <ul class="cs-list ${tone ? "tone-" + tone : ""}">${(b.items || []).map((it) => `<li>${escapeHtml(it)}</li>`).join("")}</ul></div>`;
    }
    if (b.kind === "formula") {
      return `<div class="cs-block"><div class="cs-block-title">${escapeHtml(b.title || "")}</div>
        <div class="formula-cards">${(b.items || []).map((f) => `<div class="formula-card"><div class="fc-name">${escapeHtml(f.name)}</div><div class="fc-expr">${escapeHtml(f.expr)}</div><div class="fc-note">${escapeHtml(f.note || "")}</div></div>`).join("")}</div></div>`;
    }
    if (b.kind === "abbr") {
      const items = b.items || [];
      return `<div class="cs-block"><div class="cs-block-title">${escapeHtml(b.title || "")} <span class="badge badge-type">${items.length} 个</span></div>
        <div class="abbr-grid">${items.map((a) => `<div class="abbr-card"><div class="abbr-key">${escapeHtml(a.abbr)}</div><div class="abbr-en">${escapeHtml(a.en)}</div><div class="abbr-zh">${escapeHtml(a.zh)}</div></div>`).join("")}</div></div>`;
    }
    if (b.kind === "redlines") {
      const items = b.items || [];
      return `<div class="cs-block"><div class="cs-block-title">${escapeHtml(b.title || "")} <span class="badge badge-errata">${items.length} 条</span></div>
        <ol class="redline-list">${items.map((r) => `<li class="redline-item"><span class="rl-num">${escapeHtml(String(r.id || "").replace(/^red-/, ""))}</span><div class="rl-body"><div class="rl-rule">${escapeHtml(r.rule)}</div><div class="rl-explain">${escapeHtml(r.explanation || "")}</div></div></li>`).join("")}</ol></div>`;
    }
    if (b.kind === "worked") {
      const pairs = b.pairs || {};
      const labelMap = { table: "四格表数据", results: "逐步演算", benefit: "获益示例（NNT）", harm: "伤害示例（NNH）" };
      return `<div class="cs-block"><div class="cs-block-title">${escapeHtml(b.title || "")}</div>
        <div class="worked-box">${Object.entries(pairs).map(([k, v]) => `<div class="worked-row"><span class="worked-label">${escapeHtml(labelMap[k] || k)}</span><span class="worked-text">${escapeHtml(v)}</span></div>`).join("")}</div></div>`;
    }
    return "";
  }
  function csSectionHtml(sec) {
    const closed = runtime.closedCsSections.has(sec.id);
    return `<div class="card cs-section${closed ? " closed" : ""}" data-cs="${escapeHtml(sec.id)}">
      <div class="cs-head" data-action="toggle-cs" data-cs="${escapeHtml(sec.id)}" role="button" tabindex="0" aria-expanded="${!closed}">
        <span style="font-size:18px;">${escapeHtml(sec.icon || "📋")}</span><h3>${escapeHtml(sec.title)}</h3><span class="cs-chevron">▼</span>
      </div>
      <div class="cs-body">
        ${sec.plain ? `<div class="cs-plain">${escapeHtml(sec.plain)}</div>` : ""}
        ${sec.mnemonic ? `<div class="cs-mnemonic">🧠 ${escapeHtml(sec.mnemonic)}</div>` : ""}
        ${(sec.blocks || []).map(csBlockHtml).join("")}
      </div>
    </div>`;
  }
  function csBlockText(b) {
    const parts = [b.title || ""];
    (b.items || []).forEach((x) => {
      if (typeof x === "string") parts.push(x);
      else if (x.abbr) parts.push(x.abbr, x.en, x.zh);
      else if (x.rule) parts.push(x.rule, x.explanation || "");
      else parts.push(x.name || "", x.expr || "", x.note || "");
    });
    (b.rows || []).forEach((r) => parts.push(...r));
    (b.headers || []).forEach((h) => parts.push(h));
    if (b.pairs) Object.values(b.pairs).forEach((v) => parts.push(v));
    return parts;
  }
  function csMatchesSearch(sec, kw) {
    if (!kw) return true;
    const hay = [sec.title, sec.plain, sec.mnemonic, ...(sec.blocks || []).flatMap(csBlockText)].join("\n").toLowerCase();
    return hay.includes(kw);
  }

  function renderToolsView() {
    const kw = runtime.csSearch.trim().toLowerCase();
    const visible = CHEATSHEETS.filter((s) => csMatchesSearch(s, kw));
    $main.innerHTML = `
      <div class="view-head">
        <div><h1 class="view-title"><span class="vt-idx">SECTION Ⅰ</span>速查与实战工具</h1>
        <p class="view-sub">小白救命区：证据金字塔 · 两大必考计算器 · Meta 图解 · 分类速查表。考前 10 分钟只看这一页也够。</p></div>
        <div class="view-head-actions">
          <button class="btn btn-sm" data-action="goto-view" data-view="key" type="button">→ 高频重点题</button>
          <button class="btn btn-sm" data-action="goto-view" data-view="exam" type="button">→ 限时模拟自测</button>
        </div>
      </div>

      <div class="card">
        <h2 class="card-title"><span class="ct-icon">🔺</span>证据分级金字塔（点击每一层）</h2>
        <p class="card-sub">传统证据金字塔（自上而下强度递减）；GRADE 另按「高/中/低/极低」四级评价证据质量，可因偏倚风险等降级、因大效应等升级。</p>
        <div class="pyramid-layout">
          <div class="pyramid-svg-wrap" id="pyramidWrap">${pyramidSvg()}</div>
          <div class="pyr-detail" id="pyramidDetail">${pyramidDetail()}</div>
        </div>
      </div>

      <div class="grid-2" style="margin-top:16px;">
        <div class="card">
          <h2 class="card-title"><span class="ct-icon">🧮</span>诊断试验四格表计算器</h2>
          <p class="card-sub">输入 TP/FP/FN/TN 即时出全部指标；一键填入经典考试例题。</p>
          ${diagCalcHtml()}
        </div>
        <div class="card">
          <h2 class="card-title"><span class="ct-icon">💊</span>治疗研究效应量计算器</h2>
          <p class="card-sub">输入两组人数与事件数，即时算 CER/EER/RR/RRR/ARR/NNT（含 NNH）。</p>
          ${effectCalcHtml()}
        </div>
      </div>

      <div style="margin-top:16px;">${metaSectionHtml()}</div>

      <div class="view-head" style="margin-top:26px;">
        <div><h2 class="view-title" style="font-size:20px;"><span class="vt-idx">CHEAT SHEETS</span>分类速查表</h2>
        <p class="view-sub">${CHEATSHEETS.length} 大板块 · ${META.stats ? META.stats.lifeSavingRedLines : 36} 条考前救命红线 · ${META.stats ? META.stats.abbreviations : 36} 个高频英文缩写，全部可搜索。</p></div>
      </div>
      <div class="cs-toolbar">
        <div class="cs-search"><input id="csSearchInput" type="search" placeholder="搜索速查内容：如 NNT、分配隐藏、I²、PRISMA…" value="${escapeHtml(runtime.csSearch)}" aria-label="搜索速查表"></div>
        <button class="btn btn-sm" data-action="cs-expand-all" type="button">全部展开</button>
        <button class="btn btn-sm" data-action="cs-collapse-all" type="button">全部收起</button>
      </div>
      <div id="csList">${visible.length ? visible.map(csSectionHtml).join("") : `<div class="empty-state"><div class="es-icon">🔍</div>没有匹配「${escapeHtml(runtime.csSearch)}」的速查内容</div>`}</div>
    `;
    updateDiagCalc();
    updateEffectCalc();
    ["diagTP", "diagFP", "diagFN", "diagTN"].forEach((id) => $("#" + id).addEventListener("input", updateDiagCalc));
    ["effCtrlN", "effCtrlE", "effTrtN", "effTrtE"].forEach((id) => $("#" + id).addEventListener("input", updateEffectCalc));
    $("#csSearchInput").addEventListener("input", debounce((e) => {
      runtime.csSearch = e.target.value;
      const kw2 = runtime.csSearch.trim().toLowerCase();
      const vis = CHEATSHEETS.filter((s) => csMatchesSearch(s, kw2));
      $("#csList").innerHTML = vis.length ? vis.map(csSectionHtml).join("") : `<div class="empty-state"><div class="es-icon">🔍</div>没有匹配「${escapeHtml(runtime.csSearch)}」的速查内容</div>`;
    }, 160));
  }

  /* ==================== 单题渲染（共用组件） ==================== */
  function qBadgesHtml(q, opts) {
    const o = opts || {};
    let h = `<span class="badge badge-type">${escapeHtml(typeLabels[q.type] || q.type)}</span>`;
    h += `<span class="badge badge-src">${escapeHtml(sourceLabel(q))}</span>`;
    h += `<span class="badge">${escapeHtml(chapterShort(q.chapter))}</span>`;
    if (q.isKey) h += `<span class="badge badge-key">★ 高频重点</span>`;
    if (q.errata) h += `<span class="badge badge-errata">勘误</span>`;
    if (q.answerConflict) h += `<span class="badge badge-conflict">双源答案冲突</span>`;
    (q.tags || []).forEach((t) => { h += `<span class="badge badge-tag">${escapeHtml(t)}</span>`; });
    if (o.showPdf && pdfPageOf(q)) {
      const cross = Array.isArray(q.pdfPage) && q.pdfPage.length > 1;
      const label = cross ? `📄 原卷 P.${q.pdfPage[0]}–${q.pdfPage[q.pdfPage.length - 1]}` : `📄 原卷 P.${pdfPageOf(q)}`;
      h += `<button class="btn btn-xs" data-action="open-pdf" data-page="${pdfPageOf(q)}" type="button" title="${cross ? "本题跨页，点击查看原卷 PDF 页（可翻页）" : "查看原卷 PDF 页"}">${label}</button>`;
    }
    return h;
  }

  function buildCloze(q) {
    // 只在参考答案文本上挖空（精讲单独展示，不挖空）；返回 {html, total}
    const text = q.answer || "";
    const kws = (q.keywords || []).filter((k) => k && text.includes(k));
    const ranges = [];
    kws.forEach((kw) => {
      let idx = 0;
      while ((idx = text.indexOf(kw, idx)) !== -1) {
        ranges.push({ start: idx, end: idx + kw.length });
        idx += kw.length;
      }
    });
    ranges.sort((a, b) => a.start - b.start || b.end - a.end);
    const merged = [];
    ranges.forEach((r) => {
      const last = merged[merged.length - 1];
      if (last && r.start < last.end) { if (r.end > last.end) last.end = r.end; }
      else merged.push(Object.assign({}, r));
    });
    const revealed = runtime.revealedClozes.get(q.id) || new Set();
    let html = "", cursor = 0, maskIdx = 0;
    const esc = (s) => escapeHtml(s).replace(/\n/g, "<br>");
    merged.forEach((r) => {
      html += esc(text.slice(cursor, r.start));
      const word = text.slice(r.start, r.end);
      const isRev = revealed.has(maskIdx);
      html += `<span class="cloze-mask${isRev ? " revealed" : ""}" data-action="reveal-cloze" data-qid="${escapeHtml(q.id)}" data-mask="${maskIdx}" role="button" tabindex="0" aria-label="点击揭晓采分点">${esc(word)}</span>`;
      maskIdx++;
      cursor = r.end;
    });
    html += esc(text.slice(cursor));
    return { html, total: maskIdx, revealedCount: revealed.size };
  }

  function errataHtml(q) {
    let h = "";
    if (q.errata) {
      const e = q.errata;
      const long = String(e.originalAnswer || "").length > 60 || String(e.correctedAnswer || "").length > 60;
      if (long) {
        // 主观题长答案：折叠式双轨，避免大段文字撑爆卡片
        h += `<div class="errata-long">
          <div class="errata-long-head"><span class="badge badge-errata">勘误</span><strong>原卷答案存疑，已按医学审计修正</strong>${e.confidence === "medium" ? `<span class="badge badge-conflict">待进一步核验</span>` : ""}</div>
          <div class="errata-reason">${escapeHtml(e.reason || "")}</div>
          <details class="errata-details"><summary>查看「原卷答案」全文</summary><div class="errata-original-text">${formatMultiline(e.originalAnswer || q.originalAnswer || "—")}</div></details>
          <div class="errata-authority">权威依据：${escapeHtml(e.authority || "—")}</div>
        </div>`;
      } else {
        h += `<div class="errata-dual">
          <div class="errata-track original"><span class="et-label">原卷答案（存疑/有误）</span><span class="et-answer">${escapeHtml(e.originalAnswer || q.originalAnswer || "—")}</span></div>
          <div class="errata-track corrected"><span class="et-label">医学勘误答案 ✓${e.confidence === "medium" ? "（待进一步核验）" : ""}</span><span class="et-answer">${escapeHtml(e.correctedAnswer || q.answer)}</span>
            <div style="margin-top:6px;">${escapeHtml(e.reason || "")}</div>
            <div class="errata-authority">权威依据：${escapeHtml(e.authority || "—")}</div></div>
        </div>`;
      }
    }
    if (q.answerConflict) {
      h += `<div class="conflict-note">⚠ 双源答案不一致：PDF 原卷给「${escapeHtml(q.pdfAnswer || "—")}」，DOCX 汇编给「${escapeHtml(q.docxAnswer || "—")}」。当前采信答案：${escapeHtml(q.answer)}（${q.answerType === "final" ? "已专家核验" : "暂用原卷，待核验"}）。</div>`;
    }
    return h;
  }

  function sourceNoteHtml(q) {
    if (!q.sourceNote) return "";
    const note = String(q.sourceNote);
    // 重要原文备注（遮挡/拼写/选项残缺等）直接展示；常规核验说明折叠
    const important = /遮挡|拼写|残缺|仅.*[四4].*选项|仅含|未能完整|录入说明|重复出现|已合并/.test(note);
    if (important) {
      return `<div class="source-note important"><span class="sn-tag">📎 原文备注</span><div class="sn-text">${escapeHtml(note)}</div></div>`;
    }
    return `<details class="source-note"><summary><span class="sn-tag">📎 原文备注</span><span class="sn-preview">${escapeHtml(note.slice(0, 42))}${note.length > 42 ? "…" : ""}</span></summary><div class="sn-text">${escapeHtml(note)}</div></details>`;
  }

  function answerPanelHtml(q) {
    const subjective = isSubjective(q);
    const rec = progress.records[q.id];
    // 客观题作答后保持答案展示；主观题「隐藏重背」时收起；主动显示答案可覆盖历史记录
    const hidden = runtime.hiddenAnswers.has(q.id) && !runtime.revealedIds.has(q.id);
    const showAnswer = !hidden && (Boolean(rec) || ui.mode === "recite" || runtime.revealedIds.has(q.id));
    if (!showAnswer) {
      return `<div class="cloze-toolbar"><button class="btn btn-sm" data-action="reveal-answer" data-qid="${escapeHtml(q.id)}" type="button">👁 显示答案与解析（Space）</button>
        ${subjective ? `<span style="font-size:12.5px;color:var(--muted);">主观题：先自己默背，再揭晓对照采分点</span>` : ""}</div>`;
    }
    let inner = "";
    if (subjective && ui.clozeMode && (q.keywords || []).length) {
      const cloze = buildCloze(q);
      inner += `<div class="answer-label">🎯 参考答案 · 关键词挖空背诵 <span class="badge badge-key">${cloze.revealedCount}/${cloze.total} 已揭晓</span></div>
        <div class="cloze-text answer-text">${cloze.html}</div>
        <div class="cloze-toolbar">
          <button class="btn btn-xs" data-action="cloze-reveal-next" data-qid="${escapeHtml(q.id)}" type="button">逐个揭晓</button>
          <button class="btn btn-xs" data-action="cloze-reveal-all" data-qid="${escapeHtml(q.id)}" type="button">一键全显</button>
          <button class="btn btn-xs" data-action="cloze-reset" data-qid="${escapeHtml(q.id)}" type="button">重新遮罩</button>
          <button class="btn btn-xs ${ui.clozeMode ? "is-active" : ""}" data-action="toggle-cloze-mode" type="button">挖空模式：${ui.clozeMode ? "开" : "关"}</button>
        </div>`;
    } else {
      inner += `<div class="answer-label">✓ 参考答案</div><div class="answer-text">${formatMultiline(q.answer)}</div>`;
      if (subjective && (q.keywords || []).length) {
        inner += `<div class="cloze-toolbar"><button class="btn btn-xs" data-action="toggle-cloze-mode" type="button">切换挖空背诵模式</button></div>`;
      }
    }
    if (q.explanation) {
      inner += `<div class="explain-block"><div class="answer-label">📖 精讲解析</div>${formatMultiline(q.explanation)}</div>`;
    }
    if (q.memoryTip) inner += `<div class="tip-block">🧠 ${escapeHtml(q.memoryTip)}</div>`;
    if (q.pitfall) inner += `<div class="pitfall-block">⚠ ${escapeHtml(q.pitfall)}</div>`;
    inner += errataHtml(q);
    inner += sourceNoteHtml(q);
    if (subjective) {
      const r = progress.selfRatings[q.id];
      inner += `<div class="self-rate"><span class="sr-label">自评（快捷键 1/2/3）：</span>
        <button class="rate-btn mastered${r === "mastered" ? " active" : ""}" data-action="rate" data-qid="${escapeHtml(q.id)}" data-rating="mastered" type="button">✓ 已掌握</button>
        <button class="rate-btn fuzzy${r === "fuzzy" ? " active" : ""}" data-action="rate" data-qid="${escapeHtml(q.id)}" data-rating="fuzzy" type="button">〜 模糊</button>
        <button class="rate-btn again${r === "again" ? " active" : ""}" data-action="rate" data-qid="${escapeHtml(q.id)}" data-rating="again" type="button">↻ 再背一遍</button></div>`;
    }
    const hideBtn = subjective ? `<div class="cloze-toolbar"><button class="btn btn-xs" data-action="hide-answer" data-qid="${escapeHtml(q.id)}" type="button">隐藏答案重背（Space）</button></div>` : "";
    return `<div class="answer-scroll">${inner}</div>${hideBtn}`;
  }

  function optionsHtml(q) {
    const rec = progress.records[q.id];
    // 客观题一旦作答即锁定选项并高亮对错；「看答案」(revealed) 也展示正确项便于背诵
    const answered = Boolean(rec);
    const correctKeys = normalizeKeys(q.answer);
    if (q.type === "JUDGE") {
      const mk = (val, label) => {
        let cls = "judge-btn";
        if (answered) {
          if (val === q.answer) cls += " is-correct";
          else if (rec.userAnswer === val) cls += " is-wrong";
        }
        return `<button class="${cls}" data-action="pick-judge" data-qid="${escapeHtml(q.id)}" data-val="${val}" type="button" ${answered ? "disabled" : ""}>${label}</button>`;
      };
      return `<div class="judge-row">${mk("T", "✓ 正确（T）")}${mk("F", "✗ 错误（F）")}</div>`;
    }
    const draft = runtime.multiDraft[q.id] || new Set();
    return `<div class="q-options">` + q.options.map((o) => {
      const key = String(o.key).toUpperCase();
      let cls = "opt-btn";
      if (answered) {
        if (correctKeys.includes(key)) cls += " is-correct";
        else if (String(rec.userAnswer || "").toUpperCase().includes(key)) cls += " is-wrong";
        else cls += " is-dim";
      } else if (q.type === "MULTI" && draft.has(key)) cls += " is-picked";
      return `<button class="${cls}" data-action="pick-option" data-qid="${escapeHtml(q.id)}" data-key="${key}" type="button" ${answered ? "disabled" : ""}>
        <span class="opt-key">${escapeHtml(key)}</span><span>${escapeHtml(o.text)}</span></button>`;
    }).join("") + `</div>` +
      (q.type === "MULTI" && !answered ? `<div class="cloze-toolbar"><button class="btn btn-primary btn-sm" data-action="submit-multi" data-qid="${escapeHtml(q.id)}" type="button">提交多选答案（Enter）</button><span style="font-size:12px;color:var(--muted);">勾选所有正确项后提交，全对才得分</span></div>` : "");
  }

  function verdictHtml(q) {
    const rec = progress.records[q.id];
    if (!rec) return "";
    if (isSubjective(q)) {
      const r = progress.selfRatings[q.id];
      if (!r) return `<div class="verdict info">📝 主观题：对照采分点后自评（已掌握 / 模糊 / 再背一遍）</div>`;
      return r === "mastered" ? `<div class="verdict ok">✓ 自评已掌握</div>` : r === "fuzzy" ? `<div class="verdict info">〜 自评模糊，建议稍后再巩固</div>` : `<div class="verdict no">↻ 已加入再背队列与错题本</div>`;
    }
    if (rec.status === "revealed") return `<div class="verdict info">👁 已查看答案（不计对错，背诵模式）</div>`;
    if (ui.mode === "recite") return `<div class="verdict info">📖 背诵模式：直接对照答案与解析记忆</div>`;
    if (rec.status === "correct") return `<div class="verdict ok">✓ 回答正确！${isInWrongBook(q.id) ? "" : "（若在错题本中已自动移出）"}</div>`;
    if (rec.status === "wrong") return `<div class="verdict no">✗ 回答错误，正确答案：${escapeHtml(q.answer)}。已自动收入错题本。</div>`;
    return `<div class="verdict info">👁 已查看答案（不计对错）</div>`;
  }

  function questionCardHtml(q, viewKey, posText, embedded) {
    const subjective = isSubjective(q);
    const fav = isFavorite(q.id);
    const inWrong = isInWrongBook(q.id);
    return `<article class="q-card${embedded ? " q-card-embedded" : ""}" data-qcard="${escapeHtml(q.id)}">
      <div class="q-stem-zone">
        <div class="q-meta-row">${qBadgesHtml(q, { showPdf: true })}<span class="spacer"></span>
          <button class="btn btn-xs ${fav ? "is-active" : ""}" data-action="fav" data-qid="${escapeHtml(q.id)}" type="button" title="收藏（S）">${fav ? "★ 已收藏" : "☆ 收藏"}</button>
          <button class="btn btn-xs ${inWrong ? "is-active" : ""}" data-action="wrong-toggle" data-qid="${escapeHtml(q.id)}" type="button" title="手动加入/移出错题本">${inWrong ? "✗ 错题本中" : "＋错题本"}</button>
        </div>
        ${q.groupStem ? `<div class="q-group-stem">${escapeHtml(q.groupStem)}</div>` : ""}
        <div class="q-stem-text">${escapeHtml(q.stem)}</div>
      </div>
      <div class="q-body">
        ${subjective ? "" : optionsHtml(q)}
        ${verdictHtml(q)}
        ${answerPanelHtml(q)}
        ${embedded ? "" : `<div class="q-footer-nav">
          <button class="btn btn-sm" data-action="step-question" data-view="${viewKey}" data-dir="-1" type="button">← 上一题</button>
          <span class="q-pos">${escapeHtml(posText || "")}</span>
          <button class="btn btn-primary btn-sm" data-action="step-question" data-view="${viewKey}" data-dir="1" type="button">下一题 →（Enter）</button>
          <span class="kbd-hint"><kbd>A</kbd>–<kbd>E</kbd>/<kbd>1</kbd>–<kbd>5</kbd> 选项 · <kbd>Space</kbd> 答案 · <kbd>Enter</kbd> 下一题 · <kbd>S</kbd> 收藏 · <kbd>H</kbd> 收起导航</span>
        </div>`}
      </div>
    </article>`;
  }

  /* ==================== 视图Ⅱ/Ⅲ：刷题 ==================== */
  function filterBarHtml(viewKey) {
    const f = ui.filters[viewKey];
    const list = getFilteredQuestions(viewKey);
    const collapsed = ui.filtersCollapsed;
    const chapterOpts = [`<option value="ALL">全部章节</option>`].concat(CHAPTERS.map((c) => {
      const n = (viewKey === "key" ? keyQuestions : questions).filter((q) => q.chapter === c.id).length;
      return `<option value="${escapeHtml(c.id)}" ${f.chapter === c.id ? "selected" : ""}>${escapeHtml(c.title)}（${n}）</option>`;
    })).join("");
    const typeOpts = [`<option value="ALL">全部题型</option>`].concat(TYPE_ORDER.filter((t) => (viewKey === "key" ? keyQuestions : questions).some((q) => q.type === t)).map((t) => `<option value="${t}" ${f.type === t ? "selected" : ""}>${escapeHtml(typeLabels[t])}</option>`)).join("");
    const statusOpts = STATUS_FILTERS.map((s) => `<option value="${s.value}" ${f.status === s.value ? "selected" : ""}>${s.label}</option>`).join("");
    const sourceField = viewKey === "bank" ? `<label class="filter-field"><span>来源</span><select data-filter="source" data-view="${viewKey}">${SOURCE_FILTERS.map((s) => `<option value="${s.value}" ${f.source === s.value ? "selected" : ""}>${s.label}</option>`).join("")}</select></label>` : "";
    return `<div class="filter-bar${collapsed ? " filters-collapsed" : ""}" id="filterBar">
      <div class="filter-bar-head">
        <span class="filter-bar-title">⚙ 筛选</span>
        <span class="filter-count">命中 <strong>${list.length}</strong> 题 · 已做 ${doneCount()}/${questions.length} · 错题 ${progress.wrongIds.length} · 收藏 ${progress.favoriteIds.length}</span>
        <div class="mode-switch" role="group" aria-label="刷题/背诵模式">
          <button class="${ui.mode === "practice" ? "active" : ""}" data-action="set-mode" data-mode="practice" type="button">刷题模式</button>
          <button class="${ui.mode === "recite" ? "active" : ""}" data-action="set-mode" data-mode="recite" type="button">背诵模式</button>
        </div>
        <button class="btn btn-ghost btn-xs filter-bar-toggle" data-action="toggle-filters" type="button" aria-expanded="${!collapsed}">${collapsed ? "▼ 展开筛选" : "▲ 收起筛选"}</button>
      </div>
      <div class="filter-fields">
        ${sourceField}
        <label class="filter-field"><span>章节</span><select data-filter="chapter" data-view="${viewKey}">${chapterOpts}</select></label>
        <label class="filter-field"><span>题型</span><select data-filter="type" data-view="${viewKey}">${typeOpts}</select></label>
        <label class="filter-field"><span>状态</span><select data-filter="status" data-view="${viewKey}">${statusOpts}</select></label>
        <label class="filter-field filter-search"><span>关键词搜索</span><input type="search" data-filter="search" data-view="${viewKey}" placeholder="搜题干/选项/解析/口诀…" value="${escapeHtml(f.search)}"></label>
        <button class="btn btn-sm" data-action="reset-filters" data-view="${viewKey}" type="button">重置</button>
      </div>
    </div>`;
  }

  function sidebarHtml(viewKey, list, activeId) {
    const byChapter = ui.bankLayout === "chapter" && viewKey === "bank";
    let items = "";
    if (byChapter) {
      CHAPTERS.forEach((c) => {
        const qs = list.filter((q) => q.chapter === c.id);
        if (!qs.length) return;
        items += `<div class="q-group-label">${escapeHtml(c.shortTitle || c.title)} · ${qs.length}</div>`;
        items += qs.map((q) => qItemHtml(q, activeId)).join("");
      });
    } else {
      items = list.map((q) => qItemHtml(q, activeId)).join("");
    }
    return `<aside class="q-sidebar" aria-label="题目列表">
      <div class="q-sidebar-head"><strong>题目导航（${list.length}）</strong>
        ${viewKey === "bank" ? `<button class="btn btn-xs" data-action="toggle-bank-layout" type="button" title="切换章节分组/平铺">${ui.bankLayout === "chapter" ? "按章节" : "平铺"}</button>` : ""}
      </div>
      <div class="q-list" id="qList">${items || `<div class="empty-state" style="padding:20px;">无命中题目</div>`}</div>
    </aside>`;
  }
  function qItemHtml(q, activeId) {
    const rec = progress.records[q.id];
    const dotCls = rec ? rec.status : "";
    return `<button class="q-item${q.id === activeId ? " active" : ""}" data-action="select-question" data-view="${ui.view}" data-qid="${escapeHtml(q.id)}" type="button">
      <span class="q-dot ${dotCls}"></span><span class="q-item-idx">${escapeHtml(q.id.replace(/^ebm-/, ""))}</span>
      <span class="q-item-stem">${escapeHtml(q.stem)}</span>
      ${q.isKey ? `<span class="q-item-fav" title="高频重点">★</span>` : ""}${isFavorite(q.id) ? `<span class="q-item-fav" title="已收藏">♥</span>` : ""}
    </button>`;
  }

  function currentQuestion(viewKey, list) {
    let id = ui.activeQuestionId[viewKey];
    if (!id || !list.some((q) => q.id === id)) {
      id = list.length ? list[0].id : "";
      ui.activeQuestionId[viewKey] = id;
    }
    return questionMap.get(id) || null;
  }

  function renderPracticeView(viewKey, preserveScroll) {
    const scrollPos = preserveScroll ? { x: window.scrollX, y: window.scrollY } : null;
    const list = getFilteredQuestions(viewKey);
    const q = currentQuestion(viewKey, list);
    const idx = q ? list.findIndex((x) => x.id === q.id) : -1;
    const title = viewKey === "key" ? "高频重点题" : "全部综合题库";
    const idxLabel = viewKey === "key" ? "SECTION Ⅱ" : "SECTION Ⅲ";
    const sub = viewKey === "key"
      ? `共 ${keyQuestions.length} 道高频母题 / 必考计算 / 易错题（isKey 标记）：重点徽章 + 速记口诀 + 易错警示，先啃这一区。`
      : `单题刷视图：${questions.length} 题全量覆盖两份附件，来源 / 题型 / 章节 / 状态多维筛选 + 实时搜索；题干固定顶部，长答案独立滚动。`;
    $main.innerHTML = `
      <div class="view-head">
        <div><h1 class="view-title"><span class="vt-idx">${idxLabel}</span>${title}</h1><p class="view-sub">${sub}</p></div>
        <div class="view-head-actions">
          ${viewKey === "bank" ? `<button class="btn btn-sm" data-action="toggle-bank-layout" type="button">切换到分页浏览</button>` : ""}
          ${viewKey === "bank" ? `<button class="btn btn-sm" data-action="goto-view" data-view="key" type="button">→ 只看重点题</button>` : `<button class="btn btn-sm" data-action="goto-view" data-view="bank" type="button">→ 全部题库</button>`}
          <button class="btn btn-sm" data-action="export-progress" type="button">⇩ 导出进度</button>
        </div>
      </div>
      ${filterBarHtml(viewKey)}
      ${q ? `<div class="practice-layout">${sidebarHtml(viewKey, list, q.id)}<div>${questionCardHtml(q, viewKey, `第 ${idx + 1} / ${list.length} 题`)}</div></div>`
          : `<div class="empty-state card"><div class="es-icon">🗂</div>当前筛选条件下没有题目。试试重置筛选，或切换状态过滤。</div>`}
    `;
    bindFilterEvents(viewKey);
    const activeItem = $(".q-item.active");
    if (activeItem) activeItem.scrollIntoView({ block: "nearest" });
    if (scrollPos) window.scrollTo(scrollPos.x, scrollPos.y);
  }

  function bindFilterEvents(viewKey) {
    $all(`[data-filter][data-view="${viewKey}"]`).forEach((el) => {
      const evt = el.tagName === "INPUT" ? "input" : "change";
      const handler = evt === "input" ? debounce((e) => { ui.filters[viewKey][el.dataset.filter] = e.target.value; saveUi(); refreshAfterFilter(viewKey); }, 200)
        : (e) => { ui.filters[viewKey][el.dataset.filter] = e.target.value; saveUi(); refreshAfterFilter(viewKey); };
      el.addEventListener(evt, handler);
    });
  }
  function refreshAfterFilter(viewKey) {
    runtime.bankPage = 1;
    if (viewKey === "bank" && ui.bankLayout === "page") renderBankView(true);
    else renderPracticeView(viewKey, true);
  }

  function stepCurrentQuestion(viewKey, dir) {
    const list = getFilteredQuestions(viewKey);
    if (!list.length) return;
    const cur = ui.activeQuestionId[viewKey] || list[0].id;
    let idx = list.findIndex((q) => q.id === cur);
    idx = clamp(idx + dir, 0, list.length - 1);
    ui.activeQuestionId[viewKey] = list[idx].id;
    runtime.hiddenAnswers.delete(list[idx].id);
    saveUi();
    renderPracticeView(viewKey, true);
  }

  /* ---- 题库「分页浏览」布局 ---- */
  const BANK_PAGE_SIZE = 20;
  function renderBankView(preserveScroll) {
    if (ui.bankLayout !== "page") { renderPracticeView("bank", preserveScroll); return; }
    const scrollPos = preserveScroll ? { x: window.scrollX, y: window.scrollY } : null;
    const list = getFilteredQuestions("bank");
    const totalPages = Math.max(1, Math.ceil(list.length / BANK_PAGE_SIZE));
    runtime.bankPage = clamp(runtime.bankPage, 1, totalPages);
    const slice = list.slice((runtime.bankPage - 1) * BANK_PAGE_SIZE, runtime.bankPage * BANK_PAGE_SIZE);
    const groups = [];
    CHAPTERS.forEach((c) => {
      const qs = slice.filter((q) => q.chapter === c.id);
      if (qs.length) groups.push({ ch: c, qs });
    });
    const rowsHtml = groups.map(({ ch, qs }) => {
      const closed = runtime.closedChapters.has(ch.id);
      return `<div class="card bank-chapter${closed ? " closed" : ""}" style="padding:0;">
        <div class="bank-ch-head" data-action="toggle-chapter" data-ch="${escapeHtml(ch.id)}" role="button" tabindex="0" aria-expanded="${!closed}">
          <h3>${escapeHtml(ch.title)}</h3><span class="bank-ch-count">本页 ${qs.length} 题</span><span class="cs-chevron">▼</span>
        </div>
        <div class="bank-ch-body">${qs.map((q) => bankRowHtml(q)).join("")}</div>
      </div>`;
    }).join("");
    $main.innerHTML = `
      <div class="view-head">
        <div><h1 class="view-title"><span class="vt-idx">SECTION Ⅲ</span>全部综合题库</h1>
        <p class="view-sub">分页浏览模式：按章节折叠，点行展开详情（题干固定 + 长答案独立滚动）。共 ${questions.length} 题。</p></div>
        <div class="view-head-actions">
          <button class="btn btn-sm" data-action="toggle-bank-layout" type="button">${ui.bankLayout === "page" ? "切换到单题刷视图" : "切换到分页浏览"}</button>
          <button class="btn btn-sm" data-action="export-progress" type="button">⇩ 导出进度</button>
        </div>
      </div>
      ${filterBarHtml("bank")}
      ${rowsHtml || `<div class="empty-state card"><div class="es-icon">🗂</div>当前筛选条件下没有题目。</div>`}
      <div class="pager">
        <button class="btn btn-sm" data-action="bank-page" data-dir="-1" type="button" ${runtime.bankPage <= 1 ? "disabled" : ""}>← 上一页</button>
        <span class="page-info">第 ${runtime.bankPage} / ${totalPages} 页 · 每页 ${BANK_PAGE_SIZE} 题</span>
        <button class="btn btn-sm" data-action="bank-page" data-dir="1" type="button" ${runtime.bankPage >= totalPages ? "disabled" : ""}>下一页 →</button>
      </div>`;
    bindFilterEvents("bank");
    if (scrollPos) window.scrollTo(scrollPos.x, scrollPos.y);
  }
  function bankRowHtml(q) {
    const expanded = runtime.bankExpanded.has(q.id);
    const rec = progress.records[q.id];
    return `<div class="bank-row">
      <button class="bank-row-head" data-action="toggle-bank-row" data-qid="${escapeHtml(q.id)}" type="button" aria-expanded="${expanded}">
        <span class="q-dot ${rec ? rec.status : ""}"></span>
        <span class="bank-row-id">${escapeHtml(q.id.replace(/^ebm-/, ""))}</span>
        <span class="badge badge-type">${escapeHtml(typeLabels[q.type] || q.type)}</span>
        ${q.isKey ? `<span class="badge badge-key">★</span>` : ""}
        ${q.errata ? `<span class="badge badge-errata">勘误</span>` : ""}
        <span class="bank-row-stem">${escapeHtml(q.stem)}</span>
        <span class="cs-chevron" style="${expanded ? "" : "transform:rotate(-90deg);"}">▼</span>
      </button>
      ${expanded ? `<div class="bank-row-detail">${questionCardHtml(q, "bank", "", true)}</div>` : ""}
    </div>`;
  }

  /* ==================== 视图Ⅳ：翻转记忆卡 ==================== */
  function cardCategories() {
    const seen = [];
    FLASHCARDS.forEach((c) => { if (!seen.includes(c.category)) seen.push(c.category); });
    return seen;
  }
  function filteredCards() {
    return ui.cardsCategory === "ALL" ? FLASHCARDS : FLASHCARDS.filter((c) => c.category === ui.cardsCategory);
  }
  function renderCardsView() {
    const cats = cardCategories();
    const list = filteredCards();
    ui.cardsIndex = clamp(ui.cardsIndex, 0, Math.max(0, list.length - 1));
    const card = list[ui.cardsIndex];
    const rated = Object.keys(progress.flashRatings).length;
    const mastered = Object.values(progress.flashRatings).filter((r) => r === "mastered").length;
    const chips = [`<button class="chip${ui.cardsCategory === "ALL" ? " active" : ""}" data-action="cards-cat" data-cat="ALL" type="button">全部（${FLASHCARDS.length}）</button>`]
      .concat(cats.map((c) => `<button class="chip${ui.cardsCategory === c ? " active" : ""}" data-action="cards-cat" data-cat="${escapeHtml(c)}" type="button">${escapeHtml(c)}（${FLASHCARDS.filter((x) => x.category === c).length}）</button>`)).join("");
    const rating = card ? progress.flashRatings[card.id] : "";
    $main.innerHTML = `
      <div class="view-head">
        <div><h1 class="view-title"><span class="vt-idx">SECTION Ⅳ</span>翻转记忆卡</h1>
        <p class="view-sub">正面提问 → 点击翻面看精准答案 → 自评掌握度。碎片时间刷概念、公式与缩写。</p></div>
        <div class="view-head-actions"><button class="btn btn-sm" data-action="cards-shuffle" type="button">🔀 乱序抽卡</button></div>
      </div>
      <div class="filter-chips" style="margin-bottom:14px;">${chips}</div>
      ${card ? `<div class="cards-layout">
        <div>
          <div class="flash-stage">
            <div class="flash-card${runtime.flashFlipped ? " flipped" : ""}" id="flashCard" data-action="flip-card" role="button" tabindex="0" aria-label="点击翻转记忆卡">
              <div class="flash-face flash-front">
                <div class="flash-cat">${escapeHtml(card.category)} · ${ui.cardsIndex + 1}/${list.length}</div>
                <div class="flash-front-text">${escapeHtml(card.front)}</div>
                <div class="flash-hint">点击卡片或按 Space 翻面 ↻</div>
              </div>
              <div class="flash-face flash-back">
                <div class="flash-cat">答案 · ${escapeHtml(card.category)}</div>
                <div class="flash-back-text">${escapeHtml(card.back)}</div>
                ${card.tip ? `<div class="flash-tip">🧠 ${escapeHtml(card.tip)}</div>` : ""}
              </div>
            </div>
          </div>
          <div class="flash-controls">
            <button class="btn btn-sm" data-action="cards-step" data-dir="-1" type="button">← 上一张</button>
            <button class="rate-btn mastered${rating === "mastered" ? " active" : ""}" data-action="rate-card" data-rating="mastered" type="button">✓ 已掌握</button>
            <button class="rate-btn fuzzy${rating === "fuzzy" ? " active" : ""}" data-action="rate-card" data-rating="fuzzy" type="button">〜 模糊</button>
            <button class="rate-btn again${rating === "again" ? " active" : ""}" data-action="rate-card" data-rating="again" type="button">↻ 再背一遍</button>
            <button class="btn btn-primary btn-sm" data-action="cards-step" data-dir="1" type="button">下一张 →</button>
          </div>
          ${card.relatedQuestionId && questionMap.has(card.relatedQuestionId) ? `<div class="flash-hint"><button class="btn btn-xs" data-action="goto-question" data-qid="${escapeHtml(card.relatedQuestionId)}" type="button">→ 去练关联题：${escapeHtml(questionMap.get(card.relatedQuestionId).stem.slice(0, 20))}…</button></div>` : ""}
        </div>
        <aside class="cards-side">
          <div class="card">
            <h3 style="font-size:15px;">背卡进度</h3>
            <div class="card-stat"><span>卡片总数</span><b>${FLASHCARDS.length}</b></div>
            <div class="card-stat"><span>已自评</span><b>${rated}</b></div>
            <div class="card-stat"><span>已掌握</span><b style="color:var(--jade);">${mastered}</b></div>
            <div class="card-stat"><span>待巩固（模糊+再背）</span><b style="color:var(--amber);">${rated - mastered}</b></div>
            <div class="dialog-actions" style="justify-content:flex-start;">
              <button class="btn btn-xs" data-action="cards-reset-ratings" type="button">清空本组自评</button>
            </div>
          </div>
          <div class="card"><h3 style="font-size:15px;">快捷键</h3>
            <p style="font-size:12.5px;color:var(--muted);margin:0;"><kbd>Space</kbd> 翻面 · <kbd>←</kbd><kbd>→</kbd> 切换 · <kbd>1</kbd> 已掌握 · <kbd>2</kbd> 模糊 · <kbd>3</kbd> 再背</p>
          </div>
        </aside>
      </div>` : `<div class="empty-state card"><div class="es-icon">🃏</div>该分类下暂无卡片。</div>`}
    `;
  }

  /* ==================== 视图Ⅴ：模拟自测 ==================== */
  function examPresets() {
    const base = Array.isArray(META.examPresets) && META.examPresets.length ? META.examPresets : [
      { label: "快速小测", count: 15, minutes: 20 }, { label: "标准冲刺", count: 30, minutes: 40 }, { label: "全真模拟", count: 50, minutes: 60 }
    ];
    return base.map((p) => Object.assign({}, p, { count: Math.min(p.count, questions.length) }));
  }
  function startExam(count, minutes, chapterId) {
    let pool = questions.filter((q) => OBJECTIVE_TYPES.has(q.type));
    if (chapterId && chapterId !== "ALL") pool = pool.filter((q) => q.chapter === chapterId);
    if (!pool.length) { showToast("该范围内没有客观题，无法组卷"); return; }
    const picked = shuffle(pool).slice(0, Math.min(count, pool.length));
    runtime.exam = {
      ids: picked.map((q) => q.id), answers: {}, currentIndex: 0,
      endsAt: Date.now() + minutes * 60000, minutes, submitted: false, result: null, chapterId: chapterId || "ALL"
    };
    clearInterval(runtime.examTimer);
    runtime.examTimer = setInterval(tickExam, 1000);
    ui.view = "exam"; saveUi(); render();
    showToast(`已组卷 ${picked.length} 题，限时 ${minutes} 分钟，开始！`);
  }
  function tickExam() {
    const ex = runtime.exam;
    if (!ex || ex.submitted) { clearInterval(runtime.examTimer); return; }
    const left = ex.endsAt - Date.now();
    if (left <= 0) { submitExam(true); return; }
    const el = $("#examTimer");
    if (el) {
      el.textContent = fmtTime(left);
      el.classList.toggle("urgent", left < 60000);
    }
  }
  function fmtTime(ms) {
    const s = Math.ceil(ms / 1000);
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  }
  function submitExam(auto) {
    const ex = runtime.exam;
    if (!ex || ex.submitted) return;
    clearInterval(runtime.examTimer);
    let correct = 0;
    const detail = ex.ids.map((id) => {
      const q = questionMap.get(id);
      const ua = ex.answers[id] || "";
      const ok = q.type === "MULTI" ? normalizeKeys(ua) === normalizeKeys(q.answer) : ua.toUpperCase() === String(q.answer).toUpperCase();
      if (ok) correct++;
      if (ua) recordAnswer(id, ok ? "correct" : "wrong", ua);
      return { id, ua, ok };
    });
    ex.submitted = true;
    ex.result = { correct, total: ex.ids.length, detail, auto: Boolean(auto), at: Date.now() };
    progress.examHistory.unshift({ at: Date.now(), correct, total: ex.ids.length, minutes: ex.minutes, auto: Boolean(auto) });
    progress.examHistory = progress.examHistory.slice(0, 20);
    saveProgress();
    render();
    showToast(auto ? "时间到，已自动交卷" : "交卷成功，成绩已出");
  }
  function renderExamView() {
    const ex = runtime.exam;
    if (!ex) { renderExamSetup(); return; }
    if (ex.submitted) { renderExamResult(); return; }
    const q = questionMap.get(ex.ids[ex.currentIndex]);
    const answeredCount = Object.keys(ex.answers).length;
    const sheet = ex.ids.map((id, i) => `<button class="sheet-dot${ex.answers[id] ? " answered" : ""}${i === ex.currentIndex ? " current" : ""}" data-action="exam-goto" data-idx="${i}" type="button">${i + 1}</button>`).join("");
    const ua = ex.answers[q.id];
    // 已确认的多选答案回填到草稿，便于修改
    if (q.type === "MULTI" && ua && !runtime.multiDraft["exam:" + q.id]) {
      runtime.multiDraft["exam:" + q.id] = new Set(ua.split(""));
    }
    const draftNow = runtime.multiDraft["exam:" + q.id] || new Set();
    let body = "";
    if (q.type === "JUDGE") {
      body = `<div class="judge-row">${["T", "F"].map((v) => `<button class="judge-btn${ua === v ? " is-correct" : ""}" data-action="exam-answer" data-qid="${escapeHtml(q.id)}" data-val="${v}" type="button">${v === "T" ? "✓ 正确（T）" : "✗ 错误（F）"}</button>`).join("")}</div>`;
    } else {
      body = `<div class="q-options">` + q.options.map((o) => {
        const key = String(o.key).toUpperCase();
        const picked = q.type === "MULTI" ? draftNow.has(key) : ua === key;
        return `<button class="opt-btn${picked ? " is-picked" : ""}" data-action="exam-answer" data-qid="${escapeHtml(q.id)}" data-val="${key}" type="button"><span class="opt-key">${key}</span><span>${escapeHtml(o.text)}</span></button>`;
      }).join("") + `</div>` + (q.type === "MULTI" ? `<div class="cloze-toolbar"><button class="btn btn-primary btn-sm" data-action="exam-submit-multi" data-qid="${escapeHtml(q.id)}" type="button">确认多选答案</button></div>` : "");
    }
    $main.innerHTML = `
      <div class="exam-topbar">
        <span class="exam-timer" id="examTimer">${fmtTime(Math.max(0, ex.endsAt - Date.now()))}</span>
        <span class="exam-progress-text">已答 ${answeredCount}/${ex.ids.length} · 第 ${ex.currentIndex + 1} 题</span>
        <div class="exam-sheet">${sheet}</div>
        <span style="flex:1;"></span>
        <button class="btn btn-danger btn-sm" data-action="exam-submit" type="button">交卷出分</button>
        <button class="btn btn-ghost btn-xs" data-action="exam-abandon" type="button">放弃本次</button>
      </div>
      <article class="q-card" data-qcard="${escapeHtml(q.id)}">
        <div class="q-stem-zone">
          <div class="q-meta-row"><span class="badge badge-type">${escapeHtml(typeLabels[q.type])}</span><span class="badge">${escapeHtml(chapterShort(q.chapter))}</span><span class="spacer"></span><span class="badge">模拟考 · 不即时判分</span></div>
          ${q.groupStem ? `<div class="q-group-stem">${escapeHtml(q.groupStem)}</div>` : ""}
          <div class="q-stem-text">${escapeHtml(q.stem)}</div>
        </div>
        <div class="q-body">${body}
          <div class="q-footer-nav">
            <button class="btn btn-sm" data-action="exam-goto" data-idx="${ex.currentIndex - 1}" type="button" ${ex.currentIndex <= 0 ? "disabled" : ""}>← 上一题</button>
            <button class="btn btn-primary btn-sm" data-action="exam-goto" data-idx="${ex.currentIndex + 1}" type="button" ${ex.currentIndex >= ex.ids.length - 1 ? "disabled" : ""}>下一题 →</button>
            <span class="kbd-hint"><kbd>A</kbd>–<kbd>E</kbd>/<kbd>1</kbd>–<kbd>5</kbd> 作答 · <kbd>←</kbd><kbd>→</kbd> 切题</span>
          </div>
        </div>
      </article>`;
    tickExam();
  }
  function renderExamSetup() {
    const presets = examPresets();
    const history = progress.examHistory.slice(0, 5).map((h) => {
      const d = new Date(h.at);
      return `<div class="card-stat"><span>${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")} · ${h.total} 题${h.auto ? "（超时自动交卷）" : ""}</span><b>${h.correct}/${h.total}（${Math.round(h.correct / h.total * 100)} 分）</b></div>`;
    }).join("");
    const chOpts = [`<option value="ALL">全书范围</option>`].concat(CHAPTERS.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.title)}</option>`)).join("");
    $main.innerHTML = `
      <div class="view-head">
        <div><h1 class="view-title"><span class="vt-idx">SECTION Ⅴ</span>期末模拟自测</h1>
        <p class="view-sub">限时组卷 → 统一交卷 → 出分复盘。客观题自动判分，错题自动入错题本；主观题请到题库区用挖空背诵自评。</p></div>
      </div>
      <div class="card">
        <h2 class="card-title"><span class="ct-icon">📝</span>选择组卷方式</h2>
        <div class="exam-setup-grid" style="margin-top:10px;">
          ${presets.map((p, i) => `<button class="exam-preset" data-action="exam-start" data-preset="${i}" type="button"><h3>${escapeHtml(p.label)}</h3><p>${p.count} 道客观题 · 限时 ${p.minutes} 分钟</p></button>`).join("")}
        </div>
        <hr class="section-rule">
        <div class="filter-fields" style="margin-top:0;">
          <label class="filter-field"><span>自定义章节范围</span><select id="examChapterSel">${chOpts}</select></label>
          <label class="filter-field"><span>题量</span><input id="examCountInput" type="number" min="1" max="${questions.length}" value="${Math.min(10, questions.length)}"></label>
          <label class="filter-field"><span>限时（分钟）</span><input id="examMinutesInput" type="number" min="1" max="180" value="15"></label>
          <button class="btn btn-primary" data-action="exam-start-custom" type="button" style="align-self:flex-end;">开始自定义模考</button>
        </div>
      </div>
      ${history ? `<div class="card"><h2 class="card-title"><span class="ct-icon">📈</span>最近成绩</h2>${history}</div>` : ""}`;
  }
  function renderExamResult() {
    const ex = runtime.exam, r = ex.result;
    const score = Math.round(r.correct / r.total * 100);
    const usedMin = Math.max(0, Math.round((r.at - (ex.endsAt - ex.minutes * 60000)) / 60000));
    const review = r.detail.map((d, i) => {
      const q = questionMap.get(d.id);
      const open = runtime.examReviewOpen.has(d.id);
      return `<div class="exam-review-item">
        <button class="exam-review-head" data-action="exam-review-toggle" data-qid="${escapeHtml(d.id)}" type="button">
          <span class="badge ${d.ok ? "badge-jade" : "badge-coral"}">${d.ok ? "✓ 对" : "✗ 错"}</span>
          <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${i + 1}. ${escapeHtml(q.stem)}</span>
          <span class="cs-chevron" style="${open ? "" : "transform:rotate(-90deg);"}">▼</span>
        </button>
        ${open ? `<div class="exam-review-body">
          <p style="font-size:13px;color:var(--muted);">你的答案：<strong style="color:${d.ok ? "var(--jade)" : "var(--coral)"};">${escapeHtml(d.ua || "（未作答）")}</strong> · 正确答案：<strong style="color:var(--jade);">${escapeHtml(q.answer)}</strong></p>
          <div class="answer-scroll" style="max-height:32vh;margin-top:8px;"><div class="answer-text">${formatMultiline(q.explanation || q.answer)}</div>
          ${q.memoryTip ? `<div class="tip-block">🧠 ${escapeHtml(q.memoryTip)}</div>` : ""}${errataHtml(q)}</div>
        </div>` : ""}
      </div>`;
    }).join("");
    $main.innerHTML = `
      <div class="card exam-result-hero">
        <div class="exam-score">${score}<small> 分</small></div>
        <div class="exam-result-stats">
          <span>答对 <strong style="color:var(--jade);">${r.correct}</strong> / ${r.total}</span>
          <span>用时约 ${usedMin} 分钟${r.auto ? "（超时自动交卷）" : ""}</span>
          <span>错题已自动收入错题本</span>
        </div>
        <div class="dialog-actions" style="justify-content:center;">
          <button class="btn btn-primary" data-action="exam-again" type="button">再来一卷</button>
          <button class="btn" data-action="goto-view" data-view="bank" type="button">去错题本复盘</button>
          <button class="btn btn-ghost" data-action="exam-close" type="button">关闭成绩</button>
        </div>
      </div>
      <div class="card"><h2 class="card-title"><span class="ct-icon">🔍</span>逐题复盘（点击展开解析）</h2>${review}</div>`;
  }

  /* ==================== PDF 灯箱 ==================== */
  function openPdfLightbox(page) {
    const p = clamp(Number(page) || 1, 1, Math.max(1, PDF_TOTAL));
    runtime.pdf = { open: true, page: p, originPage: p, zoom: runtime.pdf.zoom || "fit" };
    renderPdfLightbox();
  }
  function closePdfLightbox() {
    runtime.pdf.open = false;
    $pdfLightbox.hidden = true;
    $pdfLightbox.innerHTML = "";
  }
  function renderPdfLightbox() {
    if (!runtime.pdf.open) return;
    const { page, originPage, zoom } = runtime.pdf;
    const total = Math.max(1, PDF_TOTAL);
    const url = pdfPageUrl(page);
    $pdfLightbox.hidden = false;
    $pdfLightbox.innerHTML = `
      <div class="pdf-lb-bar">
        <div class="pdf-lb-info"><span>📄 原卷第 ${page} / ${total} 页</span>${page === originPage ? `<span class="badge badge-key">原题所在页</span>` : ""}</div>
        <div class="pdf-lb-controls">
          <button class="btn btn-xs" data-pdf="prev" type="button" ${page <= 1 ? "disabled" : ""}>← 上一页</button>
          <button class="btn btn-xs" data-pdf="next" type="button" ${page >= total ? "disabled" : ""}>下一页 →</button>
          ${page !== originPage ? `<button class="btn btn-xs" data-pdf="origin" type="button">↩ 回到原题页 P.${originPage}</button>` : ""}
          <button class="btn btn-xs ${zoom === "fit" ? "is-active" : ""}" data-pdf="zoom" data-zoom="fit" type="button">适配宽度</button>
          <button class="btn btn-xs ${zoom === "100" ? "is-active" : ""}" data-pdf="zoom" data-zoom="100" type="button">100%</button>
          <button class="btn btn-xs ${zoom === "150" ? "is-active" : ""}" data-pdf="zoom" data-zoom="150" type="button">150%</button>
          <button class="btn btn-xs" data-pdf="close" type="button" title="Esc 关闭">✕ 关闭</button>
        </div>
      </div>
      <div class="pdf-lb-stage" id="pdfLbStage">
        <img class="pdf-lb-img zoom-${escapeHtml(zoom)}" id="pdfLbImg" src="${escapeHtml(url)}" alt="原卷第 ${page} 页">
      </div>`;
    const img = $("#pdfLbImg");
    img.addEventListener("error", () => {
      const stage = $("#pdfLbStage");
      if (stage) stage.innerHTML = `<div class="pdf-lb-fallback"><div style="font-size:34px;">📄</div><h3 style="color:#fff;">原卷第 P.${page} 页图片暂未就绪</h3><p style="font-size:13px;opacity:0.85;">未找到 ${escapeHtml(url)}。正式页图由提取流程渲染到 assets/pdf_pages/ 后即可显示；站内题干与解析不受影响。</p></div>`;
    }, { once: true });
  }

  /* ==================== 进度导出 / 导入 ==================== */
  function exportProgressJson() {
    const payload = { app: "ebm-study", schemaVersion: 1, exportedAt: new Date().toISOString(), progress };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `ebm-progress-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    showToast("学习进度已导出为 JSON");
  }
  function importProgressJson(file) {
    const reader = new FileReader();
    reader.onload = () => {
      const data = safeJsonParse(String(reader.result), null);
      if (!data || data.app !== "ebm-study" || data.schemaVersion !== 1 || !data.progress) {
        showToast("导入失败：不是本站导出的进度文件（app/schemaVersion 校验未通过）");
        return;
      }
      const p = data.progress;
      progress.records = p.records && typeof p.records === "object" ? p.records : {};
      progress.wrongIds = Array.isArray(p.wrongIds) ? p.wrongIds : [];
      progress.favoriteIds = Array.isArray(p.favoriteIds) ? p.favoriteIds : [];
      progress.selfRatings = p.selfRatings && typeof p.selfRatings === "object" ? p.selfRatings : {};
      progress.flashRatings = p.flashRatings && typeof p.flashRatings === "object" ? p.flashRatings : {};
      progress.examHistory = Array.isArray(p.examHistory) ? p.examHistory : [];
      progress.lastQuestionId = p.lastQuestionId || "";
      saveProgress();
      render();
      showToast("进度导入成功，已恢复做题记录 / 错题本 / 收藏 / 自评");
    };
    reader.onerror = () => showToast("读取文件失败");
    reader.readAsText(file, "utf-8");
  }
  function openProgressMenu() {
    openDialog(`
      <div class="dialog-head"><h2 id="dialogTitle">⇅ 学习进度管理</h2><button class="btn btn-ghost btn-xs" data-action="close-dialog" type="button">✕</button></div>
      <div class="dialog-body">
        <p style="font-size:13.5px;color:var(--ink-2);">当前：已做 <strong>${doneCount()}</strong>/${questions.length} 题 · 错题本 <strong>${progress.wrongIds.length}</strong> · 收藏 <strong>${progress.favoriteIds.length}</strong> · 模考 <strong>${progress.examHistory.length}</strong> 次。全部保存在本机浏览器 localStorage。</p>
        <div class="dialog-actions" style="justify-content:flex-start;">
          <button class="btn btn-primary" data-action="export-progress" type="button">⇩ 导出进度 JSON</button>
          <button class="btn" data-action="import-progress" type="button">⇧ 导入进度 JSON</button>
          <button class="btn btn-danger" data-action="clear-progress" type="button">清空全部进度</button>
        </div>
        <p style="font-size:12px;color:var(--muted);margin-top:12px;">换电脑 / 换浏览器前请先导出；导入会整体覆盖当前进度。</p>
      </div>`);
  }

  /* ==================== 交互动作 ==================== */
  function handlePickOption(qid, key) {
    const q = questionMap.get(qid);
    if (!q || ui.mode === "recite") return;
    if (progress.records[qid]) return;
    if (q.type === "MULTI") {
      if (!runtime.multiDraft[qid]) runtime.multiDraft[qid] = new Set();
      const s = runtime.multiDraft[qid];
      if (s.has(key)) s.delete(key); else s.add(key);
      refreshPracticeKeepScroll();
      return;
    }
    const ok = key === String(q.answer).toUpperCase();
    recordAnswer(qid, ok ? "correct" : "wrong", key);
    runtime.revealedIds.add(qid);
    runtime.hiddenAnswers.delete(qid);
    refreshPracticeKeepScroll();
  }
  function refreshPracticeKeepScroll() {
    if (ui.view === "bank" && ui.bankLayout === "page") renderBankView(true);
    else renderPracticeView(ui.view === "key" ? "key" : "bank", true);
  }
  function handleSubmitMulti(qid) {
    const q = questionMap.get(qid);
    const draft = runtime.multiDraft[qid];
    if (!q || !draft || !draft.size) { showToast("请先勾选至少一个选项"); return; }
    const ua = Array.from(draft).sort().join("");
    const ok = normalizeKeys(ua) === normalizeKeys(q.answer);
    recordAnswer(qid, ok ? "correct" : "wrong", ua);
    runtime.revealedIds.add(qid);
    runtime.hiddenAnswers.delete(qid);
    delete runtime.multiDraft[qid];
    refreshPracticeKeepScroll();
  }
  function handleRevealAnswer(qid) {
    const q = questionMap.get(qid);
    if (!q) return;
    runtime.hiddenAnswers.delete(qid);
    if (!progress.records[qid]) {
      progress.records[qid] = { status: "revealed", userAnswer: "", updatedAt: Date.now() };
      saveProgress();
    }
    runtime.revealedIds.add(qid);
    refreshPracticeKeepScroll();
  }
  function handleHideAnswer(qid) {
    runtime.revealedIds.delete(qid);
    runtime.hiddenAnswers.add(qid);
    refreshPracticeKeepScroll();
  }
  function revealNextCloze(qid) {
    const q = questionMap.get(qid);
    if (!q) return;
    const cloze = buildCloze(q);
    if (!runtime.revealedClozes.has(qid)) runtime.revealedClozes.set(qid, new Set());
    const s = runtime.revealedClozes.get(qid);
    for (let k = 0; k < cloze.total; k++) { if (!s.has(k)) { s.add(k); break; } }
    refreshPracticeKeepScroll();
  }
  function revealAllClozes(qid) {
    const q = questionMap.get(qid);
    if (!q) return;
    const cloze = buildCloze(q);
    const s = new Set();
    for (let k = 0; k < cloze.total; k++) s.add(k);
    runtime.revealedClozes.set(qid, s);
    refreshPracticeKeepScroll();
  }

  function gotoQuestion(qid) {
    const q = questionMap.get(qid);
    if (!q) { showToast("该关联题目尚未入库"); return; }
    ui.view = q.isKey ? "key" : "bank";
    if (ui.view === "bank") ui.bankLayout = "chapter"; // 单题刷视图才能定位到具体题
    ui.activeQuestionId[ui.view] = qid;
    runtime.hiddenAnswers.delete(qid);
    // 确保筛选不会把目标题滤掉
    const f = ui.filters[ui.view];
    f.chapter = "ALL"; f.type = "ALL"; f.status = "ALL"; f.search = "";
    if (f.source) f.source = "ALL";
    saveUi();
    render();
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  /* ==================== 事件委托 ==================== */
  document.addEventListener("click", (e) => {
    const pdfBtn = e.target.closest("[data-pdf]");
    if (pdfBtn) {
      const act = pdfBtn.dataset.pdf;
      if (act === "close") closePdfLightbox();
      else if (act === "prev" && runtime.pdf.page > 1) { runtime.pdf.page--; renderPdfLightbox(); }
      else if (act === "next" && runtime.pdf.page < PDF_TOTAL) { runtime.pdf.page++; renderPdfLightbox(); }
      else if (act === "origin") { runtime.pdf.page = runtime.pdf.originPage; renderPdfLightbox(); }
      else if (act === "zoom") { runtime.pdf.zoom = pdfBtn.dataset.zoom; renderPdfLightbox(); }
      return;
    }
    const pyr = e.target.closest("[data-pyramid]");
    if (pyr) {
      runtime.pyramidLevel = Number(pyr.dataset.pyramid);
      $("#pyramidWrap").innerHTML = pyramidSvg();
      $("#pyramidDetail").innerHTML = pyramidDetail();
      return;
    }
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const act = el.dataset.action;
    const qid = el.dataset.qid;
    switch (act) {
      case "goto-view": setView(el.dataset.view); break;
      case "goto-question": gotoQuestion(qid); break;
      case "toggle-filters": ui.filtersCollapsed = !ui.filtersCollapsed; saveUi(); render(); break;
      case "set-mode": ui.mode = el.dataset.mode; runtime.hiddenAnswers.clear(); saveUi(); render(); break;
      case "reset-filters": {
        const vk = el.dataset.view;
        ui.filters[vk] = defaultUi().filters[vk];
        saveUi(); refreshAfterFilter(vk); break;
      }
      case "select-question": {
        const vk = el.dataset.view === "key" ? "key" : "bank";
        ui.activeQuestionId[vk] = qid; runtime.hiddenAnswers.delete(qid); saveUi();
        renderPracticeView(vk, true);
        break;
      }
      case "step-question": stepCurrentQuestion(el.dataset.view, Number(el.dataset.dir)); break;
      case "pick-option": handlePickOption(qid, el.dataset.key); break;
      case "pick-judge": {
        const q = questionMap.get(qid);
        if (!q || progress.records[qid] || ui.mode === "recite") break;
        const ok = el.dataset.val === q.answer;
        recordAnswer(qid, ok ? "correct" : "wrong", el.dataset.val);
        runtime.revealedIds.add(qid);
        runtime.hiddenAnswers.delete(qid);
        refreshPracticeKeepScroll();
        break;
      }
      case "submit-multi": handleSubmitMulti(qid); break;
      case "reveal-answer": handleRevealAnswer(qid); break;
      case "hide-answer": handleHideAnswer(qid); break;
      case "reveal-cloze": {
        if (!runtime.revealedClozes.has(qid)) runtime.revealedClozes.set(qid, new Set());
        runtime.revealedClozes.get(qid).add(Number(el.dataset.mask));
        refreshPracticeKeepScroll();
        break;
      }
      case "cloze-reveal-next": revealNextCloze(qid); break;
      case "cloze-reveal-all": revealAllClozes(qid); break;
      case "cloze-reset": runtime.revealedClozes.delete(qid); refreshPracticeKeepScroll(); break;
      case "toggle-cloze-mode": ui.clozeMode = !ui.clozeMode; saveUi(); render(); break;
      case "rate": rateSelf(qid, el.dataset.rating, false); refreshPracticeKeepScroll(); break;
      case "fav": toggleFavorite(qid); render(); break;
      case "wrong-toggle": {
        if (isInWrongBook(qid)) removeFromWrongBook(qid);
        else { addToWrongBook(qid); saveProgress(); showToast("已手动加入错题本"); }
        render(); break;
      }
      case "toggle-bank-layout": ui.bankLayout = ui.bankLayout === "page" ? "chapter" : "page"; saveUi(); renderBankView(true); break;
      case "toggle-chapter": {
        const ch = el.dataset.ch;
        if (runtime.closedChapters.has(ch)) runtime.closedChapters.delete(ch); else runtime.closedChapters.add(ch);
        renderBankView(true); break;
      }
      case "toggle-bank-row": {
        if (runtime.bankExpanded.has(qid)) runtime.bankExpanded.delete(qid);
        else { runtime.bankExpanded.add(qid); ui.activeQuestionId.bank = qid; saveUi(); }
        renderBankView(true); break;
      }
      case "bank-page": runtime.bankPage += Number(el.dataset.dir); renderBankView(); window.scrollTo({ top: 0 }); break;
      case "toggle-cs": {
        const id = el.dataset.cs;
        if (runtime.closedCsSections.has(id)) runtime.closedCsSections.delete(id); else runtime.closedCsSections.add(id);
        const sec = $(`.cs-section[data-cs="${CSS.escape(id)}"]`);
        if (sec) { sec.classList.toggle("closed"); el.setAttribute("aria-expanded", String(!sec.classList.contains("closed"))); }
        break;
      }
      case "cs-expand-all": runtime.closedCsSections.clear(); renderToolsView(); break;
      case "cs-collapse-all": CHEATSHEETS.forEach((s) => runtime.closedCsSections.add(s.id)); renderToolsView(); break;
      case "diag-preset": {
        const p = DIAG_PRESETS[Number(el.dataset.idx)];
        if (!p) break;
        $("#diagTP").value = p.tp; $("#diagFP").value = p.fp; $("#diagFN").value = p.fn; $("#diagTN").value = p.tn;
        updateDiagCalc(); showToast("已填入：" + p.label); break;
      }
      case "effect-preset": {
        const map = { classic: [200, 40, 200, 20], lowrisk: [200, 4, 200, 2], harm: [200, 10, 200, 25] };
        const v = map[el.dataset.preset];
        if (!v) break;
        $("#effCtrlN").value = v[0]; $("#effCtrlE").value = v[1]; $("#effTrtN").value = v[2]; $("#effTrtE").value = v[3];
        updateEffectCalc(); showToast("已填入示例数据"); break;
      }
      case "open-pdf": openPdfLightbox(el.dataset.page); break;
      case "cards-cat": ui.cardsCategory = el.dataset.cat; ui.cardsIndex = 0; runtime.flashFlipped = false; saveUi(); renderCardsView(); break;
      case "cards-step": {
        const list = filteredCards();
        ui.cardsIndex = clamp(ui.cardsIndex + Number(el.dataset.dir), 0, list.length - 1);
        runtime.flashFlipped = false; saveUi(); renderCardsView(); break;
      }
      case "cards-shuffle": {
        const list = filteredCards();
        if (list.length) { ui.cardsIndex = Math.floor(Math.random() * list.length); runtime.flashFlipped = false; saveUi(); renderCardsView(); showToast("已随机抽一张"); }
        break;
      }
      case "flip-card": runtime.flashFlipped = !runtime.flashFlipped; $("#flashCard").classList.toggle("flipped", runtime.flashFlipped); break;
      case "rate-card": {
        const list = filteredCards();
        const card = list[ui.cardsIndex];
        if (card) { rateSelf(card.id, el.dataset.rating, true); renderCardsView(); }
        break;
      }
      case "cards-reset-ratings": {
        filteredCards().forEach((c) => { delete progress.flashRatings[c.id]; });
        saveProgress(); renderCardsView(); showToast("已清空本组卡片自评"); break;
      }
      case "exam-start": {
        const p = examPresets()[Number(el.dataset.preset)];
        if (p) startExam(p.count, p.minutes, "ALL");
        break;
      }
      case "exam-start-custom": {
        const count = clamp(Number($("#examCountInput").value) || 10, 1, questions.length);
        const minutes = clamp(Number($("#examMinutesInput").value) || 15, 1, 180);
        startExam(count, minutes, $("#examChapterSel").value);
        break;
      }
      case "exam-goto": {
        const ex = runtime.exam;
        if (ex && !ex.submitted) { ex.currentIndex = clamp(Number(el.dataset.idx), 0, ex.ids.length - 1); renderExamView(); }
        break;
      }
      case "exam-answer": {
        const ex = runtime.exam;
        if (!ex || ex.submitted) break;
        const q = questionMap.get(el.dataset.qid);
        const val = el.dataset.val;
        if (q.type === "MULTI") {
          const k = "exam:" + q.id;
          if (!runtime.multiDraft[k]) runtime.multiDraft[k] = new Set();
          const s = runtime.multiDraft[k];
          if (s.has(val)) s.delete(val); else s.add(val);
        } else {
          ex.answers[q.id] = val;
        }
        renderExamView();
        break;
      }
      case "exam-submit-multi": {
        const ex = runtime.exam;
        if (!ex) break;
        const s = runtime.multiDraft["exam:" + el.dataset.qid];
        if (!s || !s.size) { showToast("请先勾选选项"); break; }
        ex.answers[el.dataset.qid] = Array.from(s).sort().join("");
        delete runtime.multiDraft["exam:" + el.dataset.qid];
        renderExamView(); break;
      }
      case "exam-submit": {
        const ex = runtime.exam;
        if (!ex) break;
        const un = ex.ids.length - Object.keys(ex.answers).length;
        if (un > 0 && !window.confirm(`还有 ${un} 题未作答，确定交卷？`)) break;
        submitExam(false); break;
      }
      case "exam-abandon": {
        if (window.confirm("确定放弃本次模拟考？已作答记录不会计入成绩。")) {
          clearInterval(runtime.examTimer); runtime.exam = null; render();
        }
        break;
      }
      case "exam-again": runtime.exam = null; render(); break;
      case "exam-close": runtime.exam = null; setView("bank"); break;
      case "exam-review-toggle": {
        if (runtime.examReviewOpen.has(qid)) runtime.examReviewOpen.delete(qid); else runtime.examReviewOpen.add(qid);
        renderExamResult(); break;
      }
      case "export-progress": closeDialog(); exportProgressJson(); break;
      case "import-progress": closeDialog(); $("#importFileInput").click(); break;
      case "clear-progress": {
        if (window.confirm("确定清空全部学习进度（做题记录/错题本/收藏/自评/模考历史）？此操作不可撤销，建议先导出备份。")) {
          Object.assign(progress, defaultProgress());
          saveProgress(); closeDialog(); render(); showToast("进度已清空");
        }
        break;
      }
      case "close-dialog": closeDialog(); break;
    }
  });

  // 键盘可达性：role=button 的 div/span 支持 Enter/Space 触发 click
  document.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches('[role="button"][data-action], [role="button"][data-pyramid]')) {
      e.preventDefault();
      e.target.click();
    }
  });

  $("#importFileInput").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) importProgressJson(file);
    e.target.value = "";
  });

  /* ---- 顶部控制 ---- */
  $("#headerCollapseBtn").addEventListener("click", () => { ui.headerCollapsed = true; saveUi(); syncHeader(); });
  $("#headerExpandBtn").addEventListener("click", () => { ui.headerCollapsed = false; saveUi(); syncHeader(); });
  $("#themeToggleBtn").addEventListener("click", () => { ui.theme = ui.theme === "dark" ? "light" : "dark"; saveUi(); applyTheme(); });
  $("#themeToggleBtnMini").addEventListener("click", () => { ui.theme = ui.theme === "dark" ? "light" : "dark"; saveUi(); applyTheme(); });
  $("#progressMenuBtn").addEventListener("click", openProgressMenu);
  $("#brandHome").addEventListener("click", (e) => { e.preventDefault(); setView("tools"); });
  $all(".nav-tab, .mini-tab").forEach((b) => b.addEventListener("click", () => setView(b.dataset.view)));
  $dialog.addEventListener("click", (e) => { if (e.target === $dialog) closeDialog(); });

  /* ---- 全局快捷键 ---- */
  document.addEventListener("keydown", (e) => {
    // PDF 灯箱优先
    if (runtime.pdf.open) {
      if (e.key === "Escape") { e.preventDefault(); closePdfLightbox(); }
      else if (e.key === "ArrowLeft" && runtime.pdf.page > 1) { e.preventDefault(); runtime.pdf.page--; renderPdfLightbox(); }
      else if (e.key === "ArrowRight" && runtime.pdf.page < PDF_TOTAL) { e.preventDefault(); runtime.pdf.page++; renderPdfLightbox(); }
      return;
    }
    if ($dialog.open) return;
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    // H：一键收起/展开顶部导航（全局）
    if (e.key.toLowerCase() === "h") {
      e.preventDefault();
      ui.headerCollapsed = !ui.headerCollapsed; saveUi(); syncHeader();
      return;
    }

    if (ui.view === "cards") {
      const list = filteredCards();
      if (!list.length) return;
      if (e.key === " " || e.code === "Space") { e.preventDefault(); runtime.flashFlipped = !runtime.flashFlipped; $("#flashCard").classList.toggle("flipped", runtime.flashFlipped); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); ui.cardsIndex = clamp(ui.cardsIndex - 1, 0, list.length - 1); runtime.flashFlipped = false; saveUi(); renderCardsView(); }
      else if (e.key === "ArrowRight") { e.preventDefault(); ui.cardsIndex = clamp(ui.cardsIndex + 1, 0, list.length - 1); runtime.flashFlipped = false; saveUi(); renderCardsView(); }
      else if (["1", "2", "3"].includes(e.key)) {
        e.preventDefault();
        const card = list[ui.cardsIndex];
        if (card) { rateSelf(card.id, { 1: "mastered", 2: "fuzzy", 3: "again" }[e.key], true); renderCardsView(); }
      }
      return;
    }

    if (ui.view === "exam" && runtime.exam && !runtime.exam.submitted) {
      const ex = runtime.exam;
      const q = questionMap.get(ex.ids[ex.currentIndex]);
      if (e.key === "ArrowLeft") { e.preventDefault(); if (ex.currentIndex > 0) { ex.currentIndex--; renderExamView(); } return; }
      if (e.key === "ArrowRight") { e.preventDefault(); if (ex.currentIndex < ex.ids.length - 1) { ex.currentIndex++; renderExamView(); } return; }
      const numMap = { 1: "A", 2: "B", 3: "C", 4: "D", 5: "E" };
      const upper = e.key.toUpperCase();
      const targetKey = numMap[e.key] || (/^[A-E]$/.test(upper) ? upper : "");
      if (targetKey && q.type !== "JUDGE" && q.options.some((o) => String(o.key).toUpperCase() === targetKey)) {
        e.preventDefault();
        if (q.type === "MULTI") {
          const k = "exam:" + q.id;
          if (!runtime.multiDraft[k]) runtime.multiDraft[k] = new Set();
          const s = runtime.multiDraft[k];
          if (s.has(targetKey)) s.delete(targetKey); else s.add(targetKey);
        } else ex.answers[q.id] = targetKey;
        renderExamView();
      } else if (q.type === "JUDGE" && (upper === "T" || upper === "F")) {
        e.preventDefault(); ex.answers[q.id] = upper; renderExamView();
      } else if (e.key === "Enter" && q.type === "MULTI") {
        const s = runtime.multiDraft["exam:" + q.id];
        if (s && s.size) {
          e.preventDefault();
          ex.answers[q.id] = Array.from(s).sort().join("");
          delete runtime.multiDraft["exam:" + q.id];
          renderExamView();
        }
      }
      return;
    }

    if (ui.view !== "key" && ui.view !== "bank") return;
    if (ui.view === "bank" && ui.bankLayout === "page") {
      // 分页浏览：只对当前展开的题响应选项/答案快捷键
      const openId = Array.from(runtime.bankExpanded).pop();
      if (!openId) return;
      const oq = questionMap.get(openId);
      if (!oq) return;
      const upper0 = e.key.toUpperCase();
      const numMap0 = { 1: "A", 2: "B", 3: "C", 4: "D", 5: "E" };
      const tk = numMap0[e.key] || (/^[A-E]$/.test(upper0) ? upper0 : "");
      if (tk && !isSubjective(oq) && oq.type !== "JUDGE" && !progress.records[oq.id]) { e.preventDefault(); handlePickOption(oq.id, tk); }
      else if (e.key === " " || e.code === "Space") { e.preventDefault(); if (runtime.hiddenAnswers.has(oq.id)) handleRevealAnswer(oq.id); else if (isSubjective(oq) && (progress.records[oq.id] || runtime.revealedIds.has(oq.id))) handleHideAnswer(oq.id); else handleRevealAnswer(oq.id); }
      return;
    }
    const viewKey = ui.view;
    const list = getFilteredQuestions(viewKey);
    if (!list.length) return;
    const q = questionMap.get(ui.activeQuestionId[viewKey] || list[0].id);
    if (!q) return;
    const subjective = isSubjective(q);
    const rec = progress.records[q.id];
    const showAnswer = (!runtime.hiddenAnswers.has(q.id) || runtime.revealedIds.has(q.id)) && (Boolean(rec) || ui.mode === "recite" || runtime.revealedIds.has(q.id));

    if (e.key === "ArrowLeft") { e.preventDefault(); stepCurrentQuestion(viewKey, -1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); stepCurrentQuestion(viewKey, 1); }
    else if (e.key === " " || e.code === "Space") {
      e.preventDefault();
      if (subjective) { if (showAnswer) handleHideAnswer(q.id); else handleRevealAnswer(q.id); }
      else if (!rec) handleRevealAnswer(q.id); // 客观题未作答：Space 直接看答案（计为 revealed）
    }
    else if (e.key.toLowerCase() === "s") { e.preventDefault(); toggleFavorite(q.id); render(); }
    else if (e.key === "Enter") {
      if (q.type === "MULTI" && !rec && runtime.multiDraft[q.id] && runtime.multiDraft[q.id].size) { e.preventDefault(); handleSubmitMulti(q.id); }
      else if (rec || ui.mode === "recite" || subjective) { e.preventDefault(); stepCurrentQuestion(viewKey, 1); }
    }
    else if (subjective && showAnswer && ["1", "2", "3"].includes(e.key)) {
      e.preventDefault();
      rateSelf(q.id, { 1: "mastered", 2: "fuzzy", 3: "again" }[e.key], false);
      refreshPracticeKeepScroll();
    }
    else {
      const numMap = { 1: "A", 2: "B", 3: "C", 4: "D", 5: "E" };
      const upper = e.key.toUpperCase();
      const targetKey = numMap[e.key] || (/^[A-E]$/.test(upper) ? upper : "");
      if (targetKey && !subjective && q.type !== "JUDGE" && q.options.some((o) => String(o.key).toUpperCase() === targetKey)) {
        e.preventDefault(); handlePickOption(q.id, targetKey);
      } else if (q.type === "JUDGE" && (upper === "T" || upper === "F") && !rec && ui.mode === "practice") {
        e.preventDefault();
        const ok = upper === q.answer;
        recordAnswer(q.id, ok ? "correct" : "wrong", upper);
        runtime.revealedIds.add(q.id);
        runtime.hiddenAnswers.delete(q.id);
        refreshPracticeKeepScroll();
      }
    }
  });

  /* ==================== 启动 ==================== */
  render();
})();