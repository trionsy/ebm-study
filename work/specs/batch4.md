# 任务：Batch 4 医学专业逐题核验与精讲编写（ebm-087 至 ebm-120）

## 工作目录
`E:\01 课程学习与作业\循证医学复习站`

## 输入（只读）
`work/merged_bank.json` 中 `id` 为 `ebm-087` 至 `ebm-120` 的全部 **34 道题**（DOCX 课程章节测试 8.4 / 9.4 / 11.2 / 12.2）。

## 输出
`work/enriched_batch_4.json`（JSON 数组，严格包含这 34 道题，顺序与 ID 保持不变）。

## 核心铁律（内容绝对不能错！）
1. **逐题医学与循证护理专业核验**：核对每题 `originalAnswer` 是否符合循证医学/循证护理权威标准。
   - 特别关注 `docx-p0327`（8.4 第 8 题原文仅 A-D 四项）：核实该题完整性，在 `sourceNote` 中注明原文仅含 4 个选项即可。
   - 若原卷答案确有明显错误或漏选多选：`hasErrata: true`，`verifiedAnswer` 填权威正确答案，并在 `errataNote` 中清楚说明原卷答案、错误原因与权威依据；若无误则 `hasErrata: false, errataNote: ""`。
2. **每道题必须保留并补充以下完整字段**：
   - 保留原题基础字段：`id`, `sources`, `pdfPage`, `rawIds`, `section`, `chapter`, `type`, `stem`, `options`, `originalAnswer`。
   - `verifiedAnswer`：单选用单个大写字母如 `"A"`；多选用排序大写字母数组如 `["A","B","C"]`。
   - `hasErrata` (boolean), `errataNote` (string), `sourceNote` (string)
   - `explanation` (string)：小白秒懂的逐项细致解析（讲清正确项依据与关键干扰项错因）。
   - `mnemonic` (string)：一句实用记忆口诀或核心抓手。
   - `pitfall` (string)：一句话易错点避坑提示。
   - `isKey` (boolean)：标出约 10-14 道高频重点题。
   - `difficulty` (`"基础"` | `"中等"` | `"拔高"`)
   - `clozeKeywords` (`[]`)
3. **写完后必须用 Python 脚本验证**：`work/enriched_batch_4.json` 为合法 JSON、恰好 34 题、ID 从 `ebm-087` 到 `ebm-120` 连续完整、所有字段格式规范无空缺。

## 完成后汇报
汇报核验完成题数、重点题数、勘误题列表及 JSON 校验结果。
