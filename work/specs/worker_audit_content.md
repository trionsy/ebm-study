# 任务：独立医学专业交叉审计（152 题 + 速查体系 + 72 张记忆卡，确保内容 100% 严谨无错）

## 工作目录
`E:\01 课程学习与作业\循证医学复习站`

## 背景
前序 5 路 worker 已完成全部 152 题核验精讲（`work/enriched_batch_1.json` ~ `work/enriched_batch_5.json`），另有 `work/cheatsheets_draft.json` 和 `work/flashcards_draft.json`。
主人明确要求：**「内容不能错」**。请你作为**独立的医学与循证医学专业审校专家**，对全部产出做严格交叉审计。

## 审计重点
1. **客观题答案与逻辑核验（重点排查所有 79 单选 + 48 多选 + 7 填空）**：
   - 核查每道题的 `verifiedAnswer` 与 `explanation` 是否自洽、是否与医学/循证护理权威教材（人卫版《循证医学》李幼平、《循证护理学》胡雁、《临床流行病学》）一致；
   - 特别警惕多选题漏选/多选、反向提问（「下列哪项**错误/不属于/不是**」）看反、以及解析与选项字母张冠李戴（比如答案写 B 但解析写的是 C 的内容）；
   - 核查已标记的勘误（尤其是 Batch 2 的 5 处主观题勘误）是否合理、是否既保留原卷采分点又给出科学说明。
2. **公式与统计学概念核验**：
   - 重点检查 `work/cheatsheets_draft.json` 和 `work/flashcards_draft.json` 中每一条公式（Se/Sp/PPV/NPV/+LR/-LR/约登指数/RR/RRR/ARR/NNT/NNH/OR/95%CI 无效值/$I^2$ 与 Q 检验/固定与随机效应模型/漏斗图/失效安全数/GRADE 升降级/JBI/AGREE II/PICO/CONSORT/PRISMA）是否绝对准确无笔误。
3. **数据规范检查**：
   - 检查 5 份 `enriched_batch_*.json` 合并后 ID 是否严格为 `ebm-001` ~ `ebm-152`（共 152 题），单选 `verifiedAnswer` 为单个大写字母，多选为大写字母数组，所有填空与主观题的 `clozeKeywords` 是否均为 `verifiedAnswer` 的精确子串。

## 修复与输出
- 如发现任何确凿的医学内容错误、字母对应错误、公式笔误或格式瑕疵，**直接就地修正对应的 `work/enriched_batch_*.json`、`work/cheatsheets_draft.json` 或 `work/flashcards_draft.json`**，并运行校验脚本确认全部合法无误。
- 输出简洁清晰的审校报告 `work/medical_audit_report.md`：列出核查范围、发现并修正的问题清单（逐条标明 ID 与前后对比）、以及“通过/未通过”结论。

## 约束
- 不要修改 `source/`、`index.html`、`styles.css`、`app.js` 或 `data/`（前端 worker 正在运行）。

## 完成后汇报
汇报独立审校发现并修复的问题数量与明细，以及最终质量结论。
