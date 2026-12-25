# 任务：Batch 2 全部主观大题专业核验、结构化答案与挖空背诵编写（ebm-036 至 ebm-053）

## 工作目录
`E:\01 课程学习与作业\循证医学复习站`

## 输入（只读）
`work/merged_bank.json` 中 `id` 为 `ebm-036` 至 `ebm-053` 的全部 **18 道主观大题**（名词解释 6 题 + 简答题 9 题 + 论述题 3 题）。

## 输出
`work/enriched_batch_2.json`（JSON 数组，严格包含这 18 道题，顺序与 ID 保持不变）。

## 核心铁律（内容绝对不能错 + 主观题背诵极度实用！）
1. **逐题核验原答案（DOCX 整理答案）**：
   - 核对每道名词解释、简答、论述题的医学定义、分级标准、步骤、概念边界是否准确完整。
   - `verifiedAnswer`：在忠实覆盖原卷全部采分点的基础上，整理成**条理极清晰、可直接照背上考场**的分点标准答案（使用 `1. ... \n2. ...` 清晰分段，绝不丢失原卷关键采分点）。
   - 如发现原答案有明显错误/遗漏：`hasErrata: true` 并在 `errataNote` 注明原答案问题与补充修正。
2. **高质量「关键词挖空背诵」配置 (`clozeKeywords`)**：
   - 每道主观题必须精选 **4~10 个核心采分关键词**放入 `clozeKeywords` 数组；
   - **严格要求**：`clozeKeywords` 中的每一个词都必须是 `verifiedAnswer` 中的**精确子串**（区分标点与字形），且长度 2~14 字，便于前端一键替换成可点击揭晓的挖空遮罩！
3. **每道题必须保留并补充以下完整字段**：
   - 保留原题全部基础字段：`id`, `sources`, `pdfPage`, `rawIds`, `section`, `chapter`, `type`, `stem`, `options`, `originalAnswer`。
   - `verifiedAnswer`, `hasErrata`, `errataNote`, `sourceNote`
   - `explanation`：用大白话拆解答题逻辑框架（“先答定义→再答核心要点→最后答临床意义”），帮助零基础同学理解后再背，不再死记硬背。
   - `mnemonic`：朗朗上口的要点串记口诀（如首字串联法，专门帮背简答和论述）。
   - `pitfall`：考场最容易漏掉的采分点或易混概念警示。
   - `isKey`：主观大题含金量极高，可标 10-14 道最高频必考题为 `true`。
   - `difficulty` (`"基础"` | `"中等"` | `"拔高"`)
   - `clozeKeywords` (string[])
4. **写完后必须用 Python 脚本验证**：合法 JSON、恰好 18 题、`ebm-036`~`ebm-053` 连续完整、且每题 `clozeKeywords` 至少 4 个并全部精确匹配 `verifiedAnswer` 子串！

## 完成后汇报
汇报 18 道主观题核验情况、勘误情况、挖空关键词匹配校验结果。
