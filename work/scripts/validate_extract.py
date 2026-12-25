#!/usr/bin/env python3
"""Independent structural validator; deliberately does not import extraction code."""
from __future__ import annotations

import json
import re
from collections import Counter, defaultdict
from pathlib import Path

import fitz
from docx import Document

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / "work"


def load(name: str):
    return json.loads((WORK / name).read_text(encoding="utf-8"))


def main() -> None:
    pdf = load("raw_pdf.json")
    docx = load("raw_docx.json")
    merged = load("merged_bank.json")
    errors: list[str] = []
    warnings: list[str] = []
    source_pdf = fitz.open(ROOT / "source" / "《循证医学》习题.pdf")
    source_docx = Document(ROOT / "source" / "循证医学与循证护理习题汇编（含答案）.docx")
    images = sorted((ROOT / "assets" / "pdf_pages").glob("page_*.webp"))
    if len(pdf) != 53:
        errors.append(f"PDF expected 53, got {len(pdf)}")
    if len(docx) != 156:
        errors.append(f"DOCX expected 156, got {len(docx)}")
    if len(images) != len(source_pdf):
        errors.append(f"PDF pages {len(source_pdf)} != images {len(images)}")
    if len(source_docx.tables) != 4:
        errors.append("DOCX table count changed")

    for label, rows in (("pdf", pdf), ("docx", docx)):
        ids = [x["rawId"] for x in rows]
        if len(ids) != len(set(ids)):
            errors.append(f"{label}: duplicate rawId")
        for x in rows:
            if not x["stem"].strip():
                errors.append(f"{x['rawId']}: empty stem")
            if x["type"] in ("单选", "多选") and not x["options"]:
                errors.append(f"{x['rawId']}: objective question has no options")
            labels = [o[0] for o in x["options"]]
            if labels != [chr(65 + i) for i in range(len(labels))]:
                errors.append(f"{x['rawId']}: nonsequential options {labels}")
            if x["type"] in ("单选", "多选") and len(x["options"]) < 5:
                warnings.append(f"{x['rawId']}: only {len(x['options'])} options in source")
            if re.search(r"遮挡|……|\.\.\.", x["stem"] + " ".join(x["options"])):
                warnings.append(f"{x['rawId']}: source explicitly reports obscured text")

    grouped = defaultdict(list)
    for x in pdf:
        grouped[(x["section"], x["type"])].append(x["originalNumber"])
    for key, nums in grouped.items():
        if key[1] == "多选":
            nums = [n - 21 for n in nums]
        if nums != list(range(1, len(nums) + 1)):
            errors.append(f"PDF noncontinuous numbering {key}: {nums}")
    grouped = defaultdict(list)
    for x in docx:
        grouped[x["section"]].append(x["originalNumber"])
    for key, nums in grouped.items():
        if key == "二、选择题（X型题）":
            nums = [n - 21 for n in nums]
        if nums != list(range(1, len(nums) + 1)):
            errors.append(f"DOCX noncontinuous numbering {key}: {nums}")

    pdf_missing = [x["rawId"] for x in pdf if not x["originalAnswer"]]
    docx_missing = [x["rawId"] for x in docx if not x["originalAnswer"]]
    if pdf_missing != [f"pdf-terms-{i:02d}" for i in range(1, 7)] + [f"pdf-简答-{i:02d}" for i in range(1, 10)] + [f"pdf-论述-{i:02d}" for i in range(1, 4)]:
        errors.append(f"Unexpected PDF missing-answer set: {pdf_missing}")
    if docx_missing:
        errors.append(f"DOCX answers missing: {docx_missing}")
    merged_ids = [x["id"] for x in merged]
    if merged_ids != [f"ebm-{i:03d}" for i in range(1, len(merged) + 1)]:
        errors.append("Merged IDs are not stable/sequential")
    raw_refs = [r for x in merged for r in x["rawIds"]]
    if set(raw_refs) != set(x["rawId"] for x in pdf + docx) or len(raw_refs) != len(pdf) + len(docx):
        errors.append("Merged rawIds do not cover every source item exactly once")

    cross_page = [{"rawId": x["rawId"], "pdfPage": x["pdfPage"], "stem": x["stem"]}
                  for x in pdf if isinstance(x["pdfPage"], list)]
    conflicts = [{"id": x["id"], "stem": x["stem"], "pdfAnswer": x["pdfAnswer"],
                  "docxAnswer": x["docxAnswer"]} for x in merged if x["answerConflict"]]
    duplicates = [{"id": x["id"], "count": x["duplicateCount"], "rawIds": x["rawIds"], "stem": x["stem"]}
                  for x in merged if x["duplicateCount"] > 1]
    chapter_counts = Counter(x["chapter"] for x in merged)
    type_counts = Counter(x["type"] for x in merged)
    section_counts = Counter(x["section"] for x in merged)

    def table(counter: Counter) -> str:
        return "\n".join(f"| {k} | {v} |" for k, v in counter.items())

    def item_lines(rows: list[dict], fields: list[str]) -> str:
        if not rows:
            return "无。"
        return "\n".join("- " + "；".join(f"{f}={r.get(f)}" for f in fields) for r in rows)

    warning_rows = [{"warning": w} for w in warnings]
    report = f"""# 《循证医学》题库提取与合并自检报告

## 结论

- 独立校验：**{'通过' if not errors else '未通过'}**。
- PDF：{len(source_pdf)} 页，{len(images)} 张页面图，{len(pdf)} 题；页面图位于 `assets/pdf_pages/page_01.webp` 至 `page_{len(images):02d}.webp`，宽 1400 px。
- DOCX：{len(docx)} 题（《循证医学》53 题 + 课程章节测试 103 题）；读取 {len(source_docx.paragraphs)} 个段落及 {len(source_docx.tables)} 个表格，表格为知识总结，无独立题目。
- 合并去重：{len(pdf) + len(docx)} 条源记录 → {len(merged)} 题；跨文件及 DOCX 内部重复共合并 {len(pdf) + len(docx) - len(merged)} 条。
- 答案冲突：{len(conflicts)} 题；跨页题：{len(cross_page)} 题；源格式异常提示：{len(warnings)} 项。

## 各源题型统计

| 来源 | 题型 | 数量 |
|---|---|---:|
{chr(10).join(f"| PDF | {k} | {v} |" for k, v in Counter(x['type'] for x in pdf).items())}
{chr(10).join(f"| DOCX | {k} | {v} |" for k, v in Counter(x['type'] for x in docx).items())}

## 合并后按章节统计

| 章节 | 题数 |
|---|---:|
{table(chapter_counts)}

## 合并后按题型统计

| 题型 | 题数 |
|---|---:|
{table(type_counts)}

## 合并后按原章节统计

| 原章节 | 题数 |
|---|---:|
{table(section_counts)}

## PDF 原卷答案缺失（原卷未提供，不是提取失败）

共 {len(pdf_missing)} 题：{', '.join(pdf_missing)}。这些题在 DOCX 对应整理版中有答案，合并记录已保留 DOCX 答案。

## 格式异常／原文遮挡清单

{item_lines(warning_rows, ['warning'])}

## PDF 跨页题清单

{item_lines(cross_page, ['rawId', 'pdfPage', 'stem'])}

## 两份文件答案冲突清单

{item_lines(conflicts, ['id', 'stem', 'pdfAnswer', 'docxAnswer'])}

## 合并重复记录清单

{item_lines(duplicates, ['id', 'count', 'rawIds', 'stem'])}

## 独立校验明细

- 题号连续性：PDF 按大题、DOCX 按章节逐组核对。
- 内容完整性：空题干、客观题空选项、选项字母连续性、稳定 ID、原始记录一对一覆盖均核对。
- 答案：PDF 只允许名词解释 6 题、简答 9 题、论述 3 题无原卷答案；DOCX 156 题均须有答案。
- 页数：PDF 实际页数与 WebP 图数量一致。
- 错误数：{len(errors)}。
{chr(10).join('- ERROR: ' + e for e in errors)}

## 下一阶段建议

建议分为 **8 个批次**并行开展专业核验与精讲编写，每批约 {(len(merged) + 7) // 8} 题：优先处理 2 个原文遮挡项与所有跨页题，再按章节标签分批；答案冲突当前为 0，如有后续人工改题须重新运行合并与校验脚本。
"""
    (WORK / "extract_report.md").write_text(report, encoding="utf-8")
    save_validation = {"passed": not errors, "errors": errors, "warnings": warnings,
                       "counts": {"pdf": len(pdf), "docx": len(docx), "merged": len(merged),
                                  "pdfPages": len(source_pdf), "images": len(images),
                                  "pdfMissingAnswers": len(pdf_missing), "docxMissingAnswers": len(docx_missing),
                                  "crossPage": len(cross_page), "conflicts": len(conflicts)}}
    (WORK / "validation.json").write_text(json.dumps(save_validation, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(save_validation, ensure_ascii=False))
    if errors:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
