# 任务：全量提取与交叉比对《循证医学》两份源题库文件

## 工作目录
`E:\01 课程学习与作业\循证医学复习站`

## 源文件（只读，禁止修改）
1. `source/《循证医学》习题.pdf`
2. `source/循证医学与循证护理习题汇编（含答案）.docx`

## 目标与严格要求（内容不能错、零遗漏）
1. **100% 逐题提取 `《循证医学》习题.pdf`**：
   - 使用 Python（优先 `fitz`/PyMuPDF 或 `pdfplumber`/`pypdf`）逐页解析，绝不能漏页、漏题、漏选项、漏答案。
   - 同时将 PDF 的每一页渲染为清晰图片（WebP 或 PNG，宽度约 1200-1400px，兼顾清晰度与体积）保存到 `assets/pdf_pages/page_01.webp`（或 `.png`）等，并记录每道题对应的精确页码 `pdfPage`（如跨页记录 `[startPage, endPage]`）。
   - 输出 `work/raw_pdf.json`，每条记录包含：`rawId`, `source: "pdf"`, `pdfPage`, `section`（原卷章节或大题标题）, `type`（单选/多选/判断/填空/名词解释/简答/论述/计算/案例等）, `stem`（完整题干）, `options`（数组，客观题保留 `A. ...` 等）, `originalAnswer`（原卷答案，若无则标 `null`）, `originalExplanation`（原卷解析，若有）。
2. **100% 逐题提取 `循证医学与循证护理习题汇编（含答案）.docx`**：
   - 使用 `python-docx` 完整读取段落与表格（注意不要漏掉表格内的题目或答案、以及答案集中在文末/章末的情况！先检查文档结构再写解析脚本）。
   - 输出 `work/raw_docx.json`，字段同上（含 `docxIndex` 段落/题号定位、`section`、`type`、`stem`、`options`、`originalAnswer`、`originalExplanation`）。
3. **交叉比对与合并去重**：
   - 编写 Python 脚本 `work/scripts/extract_and_merge.py` 生成 `work/merged_bank.json`：
     - 自动检测两份文件中高度相似/相同的题目并合并（保留 `sources: ["pdf", "docx"]`、`pdfPage`、两份原题号）。
     - 若两份文件对同一题给出的答案不一致，务必标记 `answerConflict: true`，保留 `pdfAnswer` 与 `docxAnswer` 供后续专家核验。
     - 为所有题目分配稳定规范的 ID（如 `ebm-001`, `ebm-002`, ...）和初步章节主题标签 `chapter`（例如：循证医学总论、临床问题与PICO、证据分级与检索、临床研究设计与偏倚、诊断性试验评价、治疗性研究与效应量、系统评价与Meta分析、临床实践指南与循证护理、病因/预后/卫生经济学评价 等）。
4. **严格自检与统计报告**：
   - 用独立校验脚本核对：提取出的题号是否连续、是否有空题干/空答案/残缺选项、PDF 总页数与渲染图数量是否一致。
   - 输出 `work/extract_report.md`，清晰列出：
     - 两份文件各自总题数、各题型数量、合并去重后总题数；
     - 按章节/题型的分布统计；
     - 所有答案缺失、格式异常、跨页、或两份文件答案冲突的题目清单；
     - 建议下一阶段按多少个批次并行进行专业核验与精讲编写。

## 完成后汇报
汇报：`raw_pdf.json`、`raw_docx.json`、`merged_bank.json` 的准确题数、PDF 页数与图片路径、冲突/异常题清单摘要，以及验证脚本通过情况。
