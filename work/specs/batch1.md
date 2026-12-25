# 任务：Batch 1 医学专业逐题核验与精讲编写（ebm-001 至 ebm-035）

## 工作目录
`E:\01 课程学习与作业\循证医学复习站`

## 输入（只读）
`work/merged_bank.json` 中 `id` 为 `ebm-001` 至 `ebm-035` 的全部 **35 道题**（涵盖 PDF/DOCX 填空题 7 题、单选题 21 题、多选题 7 题）。

## 输出
`work/enriched_batch_1.json`（JSON 数组，严格包含这 35 道题，顺序与 ID 保持不变）。

## 核心铁律（内容绝对不能错！）
1. **逐题医学专业核验**：对照权威教材（人卫版《循证医学》李幼平、《循证护理学》胡雁、《临床流行病学》）逐题核对 `originalAnswer` 是否正确、选项表述是否严谨。
   - 若原卷答案无误：`verifiedAnswer` 与原答案一致，`hasErrata: false`，`errataNote: ""`。
   - 若原卷答案**确有明显错误、漏选、多选或过时争议**：`hasErrata: true`，`verifiedAnswer` 填权威正确答案，并在 `errataNote` 中清楚说明「原卷给的是 X，但根据循证医学标准应为 Y，原因是……（考试若按原题库机改需留意原卷口径）」。
   - **绝不凭感觉篡改本来正确的答案，也绝不放过真正的错题！**
2. **每道题必须保留并补充以下完整字段**：
   - 保留原题全部基础字段：`id`, `sources`, `pdfPage`, `rawIds`, `section`, `chapter`, `type`, `stem`, `options`, `originalAnswer`（绝不删改 `stem` 和 `options` 原文，仅修正明显 OCR/排版乱码且在 `sourceNote` 说明）。
   - `verifiedAnswer`：单选用单个大写字母如 `"A"`；多选用排序大写字母数组如 `["A","B","D"]`；填空题用标准答案文本。
   - `hasErrata` (boolean) & `errataNote` (string)
   - `sourceNote` (string, 无异常则 `""`)
   - `explanation` (string)：小白也能看懂的细致解析；选择题必须点出正确项依据及关键干扰项错因。
   - `mnemonic` (string)：一句实用秒记口诀或核心抓手（不硬凑尴尬打油诗）。
   - `pitfall` (string)：一句话易错点/避坑提示。
   - `isKey` (boolean)：标出约 12-16 道期末最高频重点题。
   - `difficulty` (`"基础"` | `"中等"` | `"拔高"`)
   - `clozeKeywords` (string[])：填空题给出 2-5 个在 `verifiedAnswer` 中精确出现的采分关键词（用于一键挖空背诵）；选择题填 `[]`。
3. **写完后必须用 Python 脚本验证**：`work/enriched_batch_1.json` 为合法 JSON、恰好 35 题、ID 从 `ebm-001` 到 `ebm-035` 连续无缺失、所有必填字段非空。

## 完成后汇报
汇报核验完成题数、重点题数、发现的勘误题列表（若有）及 JSON 校验结果。
