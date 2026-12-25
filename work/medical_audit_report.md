# 独立医学专业交叉审计报告

## 1. 审计结论

**结论：通过（PASS）**

- **严重错误（答案错、正反题看反、公式算错）**：0 项
- **中等瑕疵（术语混用、四格表行列注释自相矛盾、选项字母漏写）**：3 项（已全部就地修复）
- **轻微笔误/说明补充**：2 项（已全部就地修复）
- **数据格式校验**：`FORMAT ERRORS: 0`，`FORMAT WARNINGS: 0`；全部公式数值算例复算通过。

---

## 2. 核查范围

| 文件 | 条目数 / 范围 | 核查内容 |
|---|---|---|
| `work/enriched_batch_1.json` | 35 题（`ebm-001` ~ `ebm-035`：填空 7、单选 21、多选 7） | 答案、反向题干、选项字母对应、解析自洽性、`clozeKeywords` |
| `work/enriched_batch_2.json` | 18 题（`ebm-036` ~ `ebm-053`：名词解释 6、简答 9、论述 3） | 主观题医学准确性、5 处已有勘误合理性、`clozeKeywords` |
| `work/enriched_batch_3.json` | 33 题（`ebm-054` ~ `ebm-086`：单选 16、多选 17） | 答案、反向题干、选项字母对应、解析自洽性、PICO/6S/JBI/偏倚 |
| `work/enriched_batch_4.json` | 34 题（`ebm-087` ~ `ebm-120`：单选 24、多选 10） | 答案、反向题干、Meta 分析/SR/指南原则、选项字母对应 |
| `work/enriched_batch_5.json` | 32 题（`ebm-121` ~ `ebm-152`：单选 12、多选 20） | 答案、反向题干、指南改编/证据总结/HTA/卫生经济学 |
| `work/cheatsheets_draft.json` | 10 个板块（含 36 条考前红线、全部公式与缩写表） | Se/Sp/PPV/NPV/+LR/-LR/约登指数/DOR/RR/RRR/ARR/ARI/NNT/NNH/OR/MD/Q/I²/AGREE II/GRADE/CONSORT/PRISMA/STROBE/STARD |
| `work/flashcards_draft.json` | 6 类共 72 张记忆卡 | 概念准确性、公式与算例、辨析逻辑、缩写全称 |

合并核验：题库总数 **152 题**，ID 严格为 `ebm-001` ~ `ebm-152` 无缺失/重复；题型分布为填空 7、单选 79、多选 48、名词解释 6、简答 9、论述 3。全部单选 `verifiedAnswer` 为单个大写字母，全部多选为有序去重大写字母数组，全部主观题与填空题的 `clozeKeywords` 均为 `verifiedAnswer` 的精确子串。

---

## 3. 发现并就地修复的问题清单（共 5 项）

| 编号 | 文件 / ID | 类别 | 修改前 | 修改后 | 审校依据 |
|---|---|---|---|---|---|
| 1 | `work/cheatsheets_draft.json` / `cs-04` (`formulas[1].notes`) | 表头行列描述矛盾 | `此处字母按“结局行、暴露列”的四格表定义，不要与诊断或治疗四格表混用。` | `此处字母按“暴露行、结局列”的四格表定义（第1行暴露：a, b；第2行未暴露：c, d），不要与诊断或治疗四格表混用。` | 原公式括号定义为 `a=病例且暴露，b=对照且暴露，c=病例且未暴露，d=对照且未暴露`，对应“暴露行、结局列”；原注释误写为“结局行、暴露列”。 |
| 2 | `work/enriched_batch_3.json` / `ebm-068` (`explanation`) | 术语精确性 | `B PEO：人群（Population）—暴露/感兴趣的现象（Exposure）—结局（Outcome），常用于质性研究、观察性研究问题；` | `B PEO：人群（Population）—暴露（Exposure）—结局（Outcome），常用于病因/观察性研究问题（质性研究则多采用相近的 PICo：人群—感兴趣的现象—情境，部分中文教材亦将 PEO 泛指质性问题框架）；` | 严格区分 `PEO`（Exposure = 暴露，用于病因/观察性研究）与 `PICo`（Interest of phenomena = 感兴趣的现象，Context = 情境，用于质性研究）。 |
| 3 | `work/enriched_batch_1.json` / `ebm-008` (`explanation`) | 选项字母漏写 | `B、C、D、四项均为原文要素` | `B、C、D、E四项均为原文要素` | 漏写选项 `E`（必要的医疗环境和条件）。 |
| 4 | `work/enriched_batch_3.json` / `ebm-058` (`explanation`) | 排版括号错位 | `B SWOT 是战略管理的（Strengths）优势—（Weaknesses）劣势—（Opportunities）机会—（Threats）威胁分析` | `B SWOT 是战略管理的优势（Strengths）—劣势（Weaknesses）—机会（Opportunities）—威胁（Threats）分析` | 修正中英文括号位置笔误。 |
| 5 | `work/enriched_batch_4.json` / `ebm-109` (`explanation`) | 原卷缩写误拼提示 | `A WMD（加权均数差，Weighted Mean Difference）` | `A WMD（加权均数差，Weighted Mean Difference；注：原卷选项误拼为“WDM”）` | 明确提示题干 A 项“WDM”系原卷拼写笔误，避免记忆错误。 |

---

## 4. 重点复核但无需改动项

1. **Batch 2 的 5 处主观题勘误（`ebm-040`、`ebm-045`、`ebm-049`、`ebm-052`、`ebm-053`）**：均判定为合理且严谨，既保留了原卷核心采分点，又纠正了绝对化表述（如发表偏倚排名、机械按 P 值/I² 选模型、遗漏灰色文献、传统与循证医学绝对二分）。
2. **`ebm-101` 的 `originalAnswer` 字段**：保留了原 PDF 页脚注释（`注:本章第 8 题在原截图中仅显示 A—D...`）作为原始留痕；`verifiedAnswer` 已清洗为 `["A", "B", "C"]`，格式合规、解析正确。
3. **`ebm-150`（急性心梗安全性评估指标除外）**：原卷答案为 `C（胸痛发生率）`，前序解析已明确指出 `B（冠脉再通率）` 实为有效/过程指标而非纯粹安全指标，兼顾考试口径与医学严谨性。
4. **公式与算例数值复核**：
   - 诊断四格表（`a=80, b=40, c=20, d=60`）：`Se=0.80`、`Sp=0.60`、`PPV=0.667`、`NPV=0.75`、`+LR=2.00`、`-LR=0.333`、`J=0.40`、`DOR=6.00=ad/bc` ✅
   - 治疗效应量（`CER=0.20, EER=0.10`）：`RR=0.50`、`RRR=50%`、`ARR=0.10`、`NNT=10`、`OR=0.444` ✅
   - 伤害指标（`EER=0.06, CER=0.04`）：`ARI=0.02`、`NNH=50` ✅
   - 异质性与工具：`Q = Σwi(θi-θ̄)²`、`I² = max[0, (Q-df)/Q]×100%`、`wi = 1/SEi²`、AGREE II 标准化得分公式及 23 条目/6 领域/2 总体评价、GRADE 4 级/5 降/3 升、6S 顺序、CONSORT/PRISMA/STROBE/STARD 全部准确 ✅

---

## 5. 约束合规确认

本次审计仅修改了 `work/enriched_batch_1.json`、`work/enriched_batch_3.json`、`work/enriched_batch_4.json`、`work/cheatsheets_draft.json` 并新增本报告 `work/medical_audit_report.md`；未触碰 `source/`、`index.html`、`styles.css`、`app.js` 或 `data/`。
