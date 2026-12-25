# 《循证医学与循证护理》复习站 · 数据契约（Data Schema v1）

本文件是前端（`index.html` / `app.js`）与数据生产方（提取 Worker、知识核验 Worker）之间的**唯一数据契约**。
所有数据以**纯静态 JS 全局变量**形式交付，零构建、零依赖，`file://` 双击离线可开，GitHub Pages 子路径 `/ebm-study/` 下全部使用相对路径加载。

## 0. 文件与全局变量总览

| 文件 | 挂载全局变量 | 内容 | 生产方 |
| --- | --- | --- | --- |
| `data/ebm_questions.js` | `window.EBM_QUESTIONS` | 全量合并题库（数组） | 由 `work/merged_bank.json` + 专家核验/精讲结果装配 |
| `data/ebm_cheatsheets.js` | `window.EBM_CHEATSHEETS` | 分类速查表合集（对象） | 由 `work/cheatsheets_draft.json` 核验后装配 |
| `data/ebm_flashcards.js` | `window.EBM_FLASHCARDS` | 翻转记忆卡（数组） | 由 `work/flashcards_draft.json` 核验后装配 |
| `data/ebm_meta.js` | `window.EBM_META` | 站点元信息与统计（对象） | 装配脚本自动生成 |

**通用规则**

1. 编码 UTF-8（无 BOM）；每个文件形如 `window.EBM_QUESTIONS = [ ... ];`，不得包含 `import/export`、不得发起网络请求。
2. 所有文本字段为**纯文本**：换行用 `\n`（空行分段），前端负责转义与排版；**禁止内嵌 HTML**。数学式用 Unicode 直接书写（如 `I²`、`Se = a/(a+c)`、`95%CI`），不依赖 LaTeX 渲染。
3. 所有 ID 全站唯一且稳定（一经发布不可变更，学习进度按 ID 持久化）。
4. 缺失值约定：字符串缺失填 `""`，数字页码缺失填 `null`，数组缺失填 `[]`；**不要省略必填键**。
5. 前端对缺字段有兜底（不会崩溃），但缺必填字段会在控制台输出 `console.warn` 数据体检警告——正式数据必须清零警告。
6. 图片资源路径一律相对站点根：`./assets/pdf_pages/page_01.webp`。

---

## 1. `window.EBM_QUESTIONS` —— 题目对象

数组，每个元素为一道题（B 型配伍题按子题拆分，每道子题完整展开共享选项）。

```jsonc
{
  "id": "ebm-001",                  // 必填。全站唯一，格式 ebm-三位以上序号，与 merged_bank.json 一致
  "chapter": "ch06",                // 必填。章节 ID，须存在于 EBM_META.chapters
  "type": "SINGLE",                 // 必填。题型代码，见 §1.1
  "number": 12,                     // 必填。原卷题号（整数；无编号填 1）
  "sources": ["pdf", "docx"],       // 必填。来源数组："pdf" | "docx"；双源重题为两者
  "pdfPage": 3,                     // 必填*。PDF 原卷页码（整数）；跨页填 [3,4]；仅 docx 来源填 null
  "docxIndex": 45,                  // 选填。DOCX 段落/题号定位（整数），无则 null
  "originalNumber": { "pdf": "一、12", "docx": "第6章 第12题" }, // 选填。两份原卷中的原始题号标注
  "isKey": true,                    // 必填。高频重点母题/必考计算/易错题标记（重点题区只展示 true）
  "groupStem": "",                  // 必填。A3/A4/B 型共享题干或配伍提示；其余填 ""
  "stem": "评价诊断试验真实性的指标不包括（  ）", // 必填。完整题干（修复断行，保留医学符号）
  "options": [                      // 必填。客观选择题 [{key,text}]；判断/主观题填 []
    { "key": "A", "text": "灵敏度" },
    { "key": "B", "text": "特异度" },
    { "key": "C", "text": "阳性预测值" },
    { "key": "D", "text": "约登指数" }
  ],
  "answer": "C",                    // 必填。最终采信答案：单选 "B"；多选连续大写 "ABD"；判断 "T"/"F"；主观题为完整参考答案文本
  "answerType": "final",            // 必填。"final"=已核验采信 | "original"=暂用原卷答案待核验
  "originalAnswer": "C",            // 必填。原卷给出的答案原文（无则 ""；主观题可与 answer 相同）
  "explanation": "……",              // 必填。零基础友好精讲：为什么对、干扰项为什么错、计算题逐步演算
  "memoryTip": "口诀：……",           // 必填。一句速记口诀/技巧（可 ""，isKey 题强烈建议非空）
  "pitfall": "易错：……",             // 选填。易错警示（红字展示），无则 ""
  "keywords": ["阳性预测值", "患病率"], // 主观题必填。挖空背诵模式的采分关键词；须为 answer/explanation 中出现的原文子串；客观题填 []
  "errata": null,                   // 选填。勘误对象，见 §1.2；无勘误填 null
  "answerConflict": false,          // 选填。双源答案不一致标记（来自 merged_bank.json）
  "pdfAnswer": "",                  // answerConflict=true 时必填。PDF 原卷答案
  "docxAnswer": "",                 // answerConflict=true 时必填。DOCX 原卷答案
  "tags": ["必考计算"]               // 选填。自由标签（徽章展示），如 "必考计算" "易混辨析" "母题"
}
```

### 1.1 题型代码（`type`）

| 代码 | 中文名 | options | answer 格式 | 判分方式 |
| --- | --- | --- | --- | --- |
| `SINGLE` | 单选题（含 A1/A2/A3/A4/B 型） | 必填 A–E | 单个大写字母 | 即时自动判分 |
| `MULTI` | 多选题（X 型） | 必填 | 连续大写字母如 `"ABD"` | 勾选后提交判分（全对才得分） |
| `JUDGE` | 判断题 | `[]` | `"T"` 或 `"F"` | 即时自动判分 |
| `TERM` | 名词解释 | `[]` | 完整参考答案 | 自评（已掌握/模糊/再背一遍） |
| `BLANK` | 填空题 | `[]` | 参考答案（多空用 `；` 分隔） | 自评 |
| `SHORT` | 简答题 | `[]` | 分点参考答案 | 自评 |
| `ESSAY` | 论述题 | `[]` | 分点参考答案 | 自评 |
| `CALC` | 计算题 | `[]` | 含完整演算步骤的参考答案 | 自评 |
| `CASE` | 案例分析题 | `[]` | 分点参考答案 | 自评 |

- 主观题 = `TERM/BLANK/SHORT/ESSAY/CALC/CASE`，全部支持「关键词挖空背诵模式」。
- `keywords` 匹配规则：前端在 **answer（参考答案）文本**中查找每个关键词的**全部出现位置**并生成遮罩块（精讲解析单独展示、不挖空）；关键词必须是 answer 的原文精确子串（区分标点），长度建议 2–12 字，每题 3–10 个。

### 1.2 勘误对象（`errata`）

原卷答案存疑/有误时填写，前端展示「原卷答案 vs 医学勘误答案」双轨徽章：

```jsonc
{
  "originalAnswer": "B",            // 必填。原卷答案（与题目 originalAnswer 一致）
  "correctedAnswer": "D",           // 必填。医学勘误后的正确答案（此时题目 answer 应等于 correctedAnswer）
  "reason": "……",                   // 必填。勘误理由（通俗+专业）
  "authority": "人卫版《循证医学》第X章 / Cochrane Handbook §X.X", // 必填。权威依据出处
  "confidence": "high"              // 选填。"high"|"medium"，默认 high；medium 显示「待进一步核验」
}
```

### 1.3 章节 ID（`chapter`，与 `EBM_META.chapters` 对齐，正式数据为 8 章）

| ID | 章节名 | 题数 |
| --- | --- | --- |
| `ch01` | 循证医学总论 | 30 |
| `ch02` | 临床问题与PICO | 6 |
| `ch03` | 证据分级与检索 | 11 |
| `ch04` | 临床研究设计与偏倚 | 14 |
| `ch05` | 诊断性试验评价 | 2 |
| `ch06` | 系统评价与Meta分析 | 43 |
| `ch07` | 临床实践指南与循证护理 | 27 |
| `ch08` | 病因/预后/卫生经济学评价 | 19 |

> 章节 ID 一经发布不可复用/改义。装配脚本 `work/scripts/build_site_data.py` 中的 `CHAPTER_ORDER` 是唯一权威映射。

### 1.4 正式数据扩展字段（v1.0 装配新增，前端已支持）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `sourceNote` | `string` | 原文备注（遮挡/拼写/选项残缺/合并说明等）。含「遮挡/拼写/残缺/仅四项/已合并」等关键词时前端以醒目琥珀卡直接展示，其余折叠展示 |
| `difficulty` | `string` | `"基础" \| "中等" \| "拔高"`，同时进入 tags 徽章 |
| `section` | `string` | 原卷大题/章节测试定位（如 `"课程章节测试 8.4"`） |
| `rawIds` | `string[]` | 合并前的原始记录 ID（pdf-*/docx-p*） |
| `tags` | `string[]` | 装配自动生成：难度 + `"双源重题"`（如双源）+ `"已勘误"`（如有 errata） |

### 1.5 速查 block 扩展类型（v1.0）

除 `table` / `list` / `formula` 外，正式数据新增：

- `{ kind: "abbr", title, items: [{abbr, en, zh}] }` — 36 个高频英文缩写卡片网格
- `{ kind: "redlines", title, items: [{id: "red-NN", rule, explanation}] }` — 36 条考前救命红线编号清单
- `{ kind: "worked", title, pairs: {table?, results?, benefit?, harm?} }` — 经典例题演算块

---

## 2. `window.EBM_CHEATSHEETS` —— 速查表合集

对象：`{ sections: [ ... ] }`。每个 section 渲染为工具区一张速查卡（可搜索、可折叠）。

```jsonc
{
  "sections": [
    {
      "id": "cs-pico",              // 必填。唯一，cs- 前缀
      "title": "PICO 问题构建速查",   // 必填
      "icon": "🧩",                  // 选填。单个 emoji
      "plain": "大白话：把临床疑问拆成四个零件……", // 必填。小白大白话解释（可 ""）
      "mnemonic": "口诀：……",        // 选填。整板块记忆口诀（可 ""）
      "blocks": [                    // 必填。内容块数组，按序渲染，三种 block 类型：
        { "kind": "table",           // ① 对比表格
          "title": "PICO 四要素",
          "headers": ["要素", "含义", "示例"],
          "rows": [["P", "患者/人群", "老年髋部骨折术后患者"]] },
        { "kind": "list",            // ② 要点列表（红线/口诀清单）
          "title": "考前救命红线",
          "tone": "danger",          // 选填。"info"(默认)|"warn"|"danger"|"success"，决定卡片色调
          "items": ["分配隐藏 ≠ 盲法：前者防选择偏倚，后者防实施/测量偏倚"] },
        { "kind": "formula",         // ③ 公式卡
          "title": "诊断四格表核心公式",
          "items": [
            { "name": "灵敏度 Se", "expr": "a/(a+c)", "note": "真阳性率；漏诊率 = 1−Se" }
          ] }
      ]
    }
  ]
}
```

必备板块（正式版至少覆盖）：5A 五步法、PICO/PICOS、证据金字塔与 GRADE、研究设计全对比、偏倚与控制、诊断试验公式、治疗效应量公式、Meta 分析判读、指南与循证护理（AGREE II/JBI/FAME）、英文缩写 25+、考前救命红线。

---

## 3. `window.EBM_FLASHCARDS` —— 翻转记忆卡

数组，每张：

```jsonc
{
  "id": "fc-001",                   // 必填。唯一，fc- 前缀
  "category": "计算公式",            // 必填。分类（自由字符串，前端按出现顺序生成分组筛选）
  "front": "NNT 的定义与公式？",      // 必填。正面提问/缩写/场景
  "back": "需治疗人数……NNT = 1/ARR，向上取整", // 必填。背面精准答案（可 \n 分点）
  "tip": "秒记：绝对降低取倒数，进一不进零",   // 选填。一句口诀/避坑（可 ""）
  "relatedQuestionId": "ebm-021"    // 选填。关联题目 ID，卡片上提供「去练这题」跳转
}
```

翻卡自评（已掌握/模糊/再背一遍）按卡片 ID 持久化，与题目自评共用同一进度存储。

---

## 4. `window.EBM_META` —— 站点元信息

```jsonc
{
  "siteTitle": "循证医学与循证护理",
  "subtitle": "期末复习 · 临床循证工作台",
  "version": "1.0.0",               // 数据版本
  "builtAt": "2026-01-01 12:00",    // 数据装配时间（字符串）
  "totalQuestions": 8,              // 必填。EBM_QUESTIONS.length（装配脚本校验一致）
  "keyQuestionCount": 4,            // isKey=true 数量
  "errataCount": 1,                 // errata!=null 数量
  "conflictCount": 0,               // answerConflict=true 数量
  "pdfTotalPages": 6,               // PDF 原卷总页数（灯箱翻页上限）
  "pdfPagePattern": "./assets/pdf_pages/page_{nn}.webp", // 页图路径模板，{nn}=两位零填充页码
  "pdfPageExt": "webp",             // 页图扩展名（webp/png/jpg）
  "sources": {
    "pdf": "《循证医学》习题.pdf",
    "docx": "循证医学与循证护理习题汇编（含答案）.docx"
  },
  "chapters": [                     // 必填。与题目 chapter 字段对齐
    { "id": "ch01", "title": "循证医学总论", "shortTitle": "总论" }
  ],
  "typeLabels": {                   // 选填。覆盖默认题型中文名
    "SINGLE": "单选题"
  },
  "examPresets": [                  // 选填。模拟考预设（缺省前端内置 15/30/50 题）
    { "label": "快速小测", "count": 15, "minutes": 20 }
  ],
  "placeholder": true               // 选填。true=当前为示例占位数据（前端显示醒目提示条）；正式数据删除或置 false
}
```

---

## 5. 前端持久化键（localStorage，供导出/导入与调试参考）

| 键 | 内容 |
| --- | --- |
| `ebm.progress.v1` | `{ records: {qid:{status,userAnswer,updatedAt}}, wrongIds:[], favoriteIds:[], selfRatings:{qidOrFcId:"mastered"|"fuzzy"|"again"}, flashRatings:{}, lastQuestionId, examHistory:[] }` |
| `ebm.ui.v1` | `{ theme:"light"|"dark", headerCollapsed:bool, filtersCollapsed:bool, view, mode:"practice"|"recite", clozeMode:bool, filters:{key:{...},bank:{...}}, activeQuestionId:{key,bank}, bankLayout:"chapter"|"page" }` |

- 导出 JSON = `{ app:"ebm-study", schemaVersion:1, exportedAt, progress }`；导入时校验 `app` 与 `schemaVersion` 后整体替换并刷新。
- `records[qid].status`：`"correct" | "wrong" | "revealed"`（revealed=背诵模式直接看答案，不计对错）。

## 6. 装配与自检清单（数据生产方必读）

正式装配命令（幂等，重复运行字节级一致）：

```powershell
python work/scripts/build_site_data.py          # 生成 data/*.js
python work/scripts/build_site_data.py --check  # 只校验不写文件
```

1. `EBM_QUESTIONS` 题数 = 152（enriched_batch_1~5 合计），ID `ebm-001`~`ebm-152` 连续无重复；`chapter` 全部能在 `EBM_META.chapters`（ch01~ch08）找到。
2. 客观题 `answer` 字母必须都在 `options[].key` 中；多选题答案字母升序去重。
3. `pdfPage` ≤ `EBM_META.pdfTotalPages`；对应页图文件必须存在（`assets/pdf_pages/`）。
4. 每题 `keywords` 均能在 `answer` 文本中精确命中（否则挖空模式会跳过该词并 warn）。
5. `errata.correctedAnswer === answer`；`answerConflict=true` 时 `pdfAnswer/docxAnswer` 非空。
6. `EBM_META` 各计数与数组实际长度一致；`placeholder` 正式数据必须移除。
7. 浏览器打开 `index.html`：控制台 0 error、0 数据体检 warn。