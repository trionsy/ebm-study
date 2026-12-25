#!/usr/bin/env python3
"""Lossless structured extraction and conservative deduplication of both banks."""
from __future__ import annotations

import json
import io
import re
import unicodedata
from collections import Counter
from copy import deepcopy
from difflib import SequenceMatcher
from pathlib import Path

import fitz
from docx import Document
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / "work"
ASSETS = ROOT / "assets" / "pdf_pages"
PDF_PATH = ROOT / "source" / "《循证医学》习题.pdf"
DOCX_PATH = ROOT / "source" / "循证医学与循证护理习题汇编（含答案）.docx"


def clean(text: str) -> str:
    text = unicodedata.normalize("NFKC", text).replace("\u3000", " ")
    return re.sub(r"[ \t]+", " ", text).strip()


def save(name: str, value: object) -> None:
    (WORK / name).write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding="utf-8")


def split_options(text: str) -> list[str]:
    """Split options without discarding their original labels."""
    matches = list(re.finditer(r"(?:^|\s)([A-E])[.．、]", text))
    return [clean(text[m.start(1): (matches[i + 1].start(1) if i + 1 < len(matches) else len(text))])
            for i, m in enumerate(matches)]


def extract_pdf() -> tuple[list[dict], int]:
    doc = fitz.open(PDF_PATH)
    ASSETS.mkdir(parents=True, exist_ok=True)
    pages = [p.get_text("text") for p in doc]
    for old in ASSETS.glob("page_*.webp"):
        old.unlink()
    for i, page in enumerate(doc):
        # 1400 px wide; lossless-ish WebP preserves small Chinese glyphs.
        scale = 1400 / page.rect.width
        pix = page.get_pixmap(matrix=fitz.Matrix(scale, scale), alpha=False)
        with Image.open(io.BytesIO(pix.tobytes("png"))) as image:
            image.save(ASSETS / f"page_{i + 1:02d}.webp", "WEBP", quality=92, method=6)

    marked = "\n".join(f"\n@@PAGE_{i + 1}@@\n{text}" for i, text in enumerate(pages[:5]))
    section_specs = [
        ("一、填空题", "填空", "一、填空题", "二、选择题"),
        ("二、选择题（A型题）", "单选", "【A型题】", "【X型题】"),
        ("二、选择题（X型题）", "多选", "【X型题】", "三、名词解释"),
        ("三、名词解释", "名词解释", "三、名词解释", "四、简答题"),
        ("四、简答题", "简答", "四、简答题", "五、论述题"),
        ("五、论述题", "论述", "五、论述题", "六、答案"),
    ]
    # Actual PDF headings differ slightly from the semantic section labels above.
    bounds = [("一、填空题", "填空", "一、填空题", "二、选择题"),
              ("二、选择题（A型题）", "单选", "【A型题】", "【X型题】"),
              ("二、选择题（X型题）", "多选", "【X型题】", "三、名词解释"),
              ("三、名词解释", "名词解释", "三、名词解释", "四、简答题"),
              ("四、简答题", "简答", "四、简答题", "五、论述题"),
              ("五、论述题", "论述", "五、论述题", None)]
    del section_specs
    answers = {"填空": {}, "单选": {}, "多选": {}}
    answer_text = pages[5]
    fill_part = answer_text.split("填空题参考答案", 1)[1].split("选择题参考答案", 1)[0]
    for m in re.finditer(r"(?m)^(\d+)[.．]\s*(.*?)(?=^\d+[.．]|\Z)", fill_part, re.S):
        answers["填空"][int(m.group(1))] = clean(m.group(2).replace("\n", ""))
    choice_part = answer_text.split("选择题参考答案", 1)[1]
    for n, ans in re.findall(r"(?m)^(\d+)[.．]\s*([A-E]+)", choice_part):
        answers["多选" if len(ans) > 1 or int(n) >= 22 else "单选"][int(n)] = ans

    records: list[dict] = []

    def page_span(fragment: str, preceding: str = "") -> int | list[int]:
        previous = re.findall(r"@@PAGE_(\d+)@@", preceding)
        internal = [int(m.group(1)) for m in re.finditer(r"@@PAGE_(\d+)@@", fragment)
                    if fragment[m.end():].strip()]
        nums = ([int(previous[-1])] if previous else []) + internal
        start, end = min(nums), max(nums)
        return start if start == end else [start, end]

    for section, qtype, start_marker, end_marker in bounds:
        start = marked.index(start_marker) + len(start_marker)
        end = marked.index(end_marker, start) if end_marker else len(marked)
        block = marked[start:end]
        if qtype == "名词解释":
            body = re.sub(r"@@PAGE_\d+@@", "", block).replace("Meta 分析", "Meta分析")
            terms = [clean(x) for x in body.split() if clean(x)]
            for n, term in enumerate(terms, 1):
                records.append({"rawId": f"pdf-terms-{n:02d}", "source": "pdf", "pdfPage": 5,
                                "section": section, "type": qtype, "originalNumber": n,
                                "stem": term, "options": [], "originalAnswer": None,
                                "originalExplanation": None})
            continue
        matches = list(re.finditer(r"(?m)^(\d+)[.．]\s*", block))
        for i, m in enumerate(matches):
            end_pos = matches[i + 1].start() if i + 1 < len(matches) else len(block)
            raw = clean(block[m.end():end_pos].replace("\n", " "))
            raw = re.sub(r"@@PAGE_\d+@@", "", raw).strip()
            number = int(m.group(1))
            options = split_options(raw) if qtype in ("单选", "多选") else []
            stem = clean(raw[:raw.index(options[0])]) if options else raw
            records.append({"rawId": f"pdf-{qtype}-{number:02d}", "source": "pdf",
                            "pdfPage": page_span(block[m.start():end_pos], marked[:start + m.start()]),
                            "section": section, "type": qtype, "originalNumber": number,
                            "stem": stem, "options": options,
                            "originalAnswer": answers.get(qtype, {}).get(number),
                            "originalExplanation": None})
    return records, len(doc)


def extract_docx() -> tuple[list[dict], dict]:
    doc = Document(DOCX_PATH)
    paragraphs = doc.paragraphs
    records: list[dict] = []
    section = ""
    qtype = ""
    i = 3
    while i <= 509:
        text = clean(paragraphs[i].text)
        if i == 4:
            section, qtype = "一、填空题", "填空"
        elif i == 12:
            section, qtype = "二、选择题（A型题）", "单选"
        elif i == 76:
            section, qtype = "二、选择题（X型题）", "多选"
        elif i == 98:
            section, qtype = "三、名词解释", "名词解释"
        elif i == 111:
            section, qtype = "四、简答题", "简答"
        elif i == 164:
            section, qtype = "五、论述题", "论述"
        else:
            hm = re.match(r"^[（(][一二三四五六七八九十]+[）)]([\d.]+)\s*(?:章节)?测试", text)
            if hm:
                section, qtype = f"课程章节测试 {hm.group(1)}", "单选"
        qm = re.match(r"^(\d+)[.．]\s*(.*)$", text)
        if not qm or not qtype:
            i += 1
            continue
        number = int(qm.group(1))
        stem_inline = qm.group(2)
        qtype_current = qtype
        start_index = i
        i += 1
        body: list[str] = []
        while i <= 509:
            t = clean(paragraphs[i].text)
            if i in {12, 76, 98, 111, 164, 187, 510} or re.match(r"^\d+[.．]", t) or re.match(r"^[（(][一二三四五六七八九十]+[）)][\d.]+\s*(?:章节)?测试", t) or t.startswith("三、考点归纳"):
                break
            if t.startswith("注：") or re.match(r"^[一二三四五六七八九十]+、", t):
                break
            body.append(t)
            i += 1
        if qtype == "填空":
            answer_parts = [clean(r.text) for r in paragraphs[start_index].runs if r.underline and clean(r.text)]
            stem_for_output = stem_inline
            answer = "；".join(answer_parts)
            options: list[str] = []
        else:
            all_text = "\n".join([stem_inline] + body)
            answer_match = re.search(r"【(?:参考答案|答案|答题要点)】\s*(.*)", all_text, re.S)
            answer = clean(answer_match.group(1)) if answer_match else None
            before_answer = all_text[:answer_match.start()] if answer_match else all_text
            lines = before_answer.splitlines()
            stem = clean(lines[0])
            if "【多选】" in stem:
                qtype_current = "多选"
                stem = clean(stem.replace("【多选】", ""))
            elif section.startswith("课程章节"):
                qtype_current = "单选"
            options = split_options(" ".join(lines[1:])) if qtype in ("单选", "多选") else []
            if options:
                # Any text before A is a continuation of the stem.
                prefix = " ".join(lines[1:]).split(options[0], 1)[0]
                stem = clean(stem + " " + prefix)
            stem_for_output = stem
        records.append({"rawId": f"docx-p{start_index:04d}", "source": "docx",
                        "docxIndex": start_index, "section": section, "type": qtype_current,
                        "originalNumber": number, "stem": stem_for_output,
                        "options": options, "originalAnswer": answer,
                        "originalExplanation": None})
    structure = {"paragraphs": len(paragraphs), "tables": len(doc.tables),
                 "tableRows": [len(t.rows) for t in doc.tables],
                 "tableQuestions": 0, "questionParagraphRange": [5, 509]}
    return records, structure


def norm(text: str, answered_fill: bool = False) -> str:
    text = unicodedata.normalize("NFKC", text).lower()
    text = re.sub(r"[（(][\s_　]*[）)]", "", text)
    text = re.sub(r"[\s_—－-]+", "", text)
    text = re.sub(r"[\W_]+", "", text, flags=re.UNICODE)
    return text


def similarity(a: dict, b: dict) -> float:
    sa, sb = norm(a["stem"]), norm(b["stem"])
    ratio = SequenceMatcher(None, sa, sb).ratio()
    # The first 53 DOCX items are the answered transcription of this PDF;
    # matching section + original number preserves source variants such as
    # “真实度/真实性” and the PDF's “不可以是” versus DOCX's “不可是”.
    if (a["source"] != b["source"] and a["section"] == b["section"]
            and a["originalNumber"] == b["originalNumber"]):
        return 1.0
    # PDF fill blanks correspond to answers already inserted in DOCX.
    if a["type"] == b["type"] == "填空" and a.get("originalNumber") == b.get("originalNumber"):
        return 1.0
    return ratio


def chapter_for(item: dict) -> str:
    s = item["section"] + " " + item["stem"]
    if "21.2" in s or re.search(r"卫生技术|成本[-—]?效果|成本[-—]?效用|公平性", s):
        return "病因/预后/卫生经济学评价"
    if re.search(r"12\.2|指南|AGREE", s):
        return "临床实践指南与循证护理"
    if re.search(r"13\.2|证据总结|PIPOST|临床转化", s):
        return "临床实践指南与循证护理"
    if re.search(r"诊断|金标准", s):
        return "诊断性试验评价"
    if re.search(r"9\.4|Meta|系统评价|系统综述|传统文献综述|发表偏倚|漏斗图|森林图|异质性|失效安全|敏感性分析", s, re.I):
        return "系统评价与Meta分析"
    if re.search(r"7\.2|分配隐藏|盲法|队列|横断面|质性研究|真实性|偏倚|意向性分析", s):
        return "临床研究设计与偏倚"
    if re.search(r"6\.3|检索|数据库|Cochrane|CINAHL|6S|证据资源|11\.2|证据等级|证据分级|原始研究证据", s, re.I):
        return "证据分级与检索"
    if re.search(r"5\.2|PICO|PICOS|PEO|循证问题|问题来源", s, re.I):
        return "临床问题与PICO"
    if re.search(r"4\.3|循证护理", s):
        return "临床实践指南与循证护理"
    return "循证医学总论"


def merge(pdf: list[dict], docx: list[dict]) -> list[dict]:
    all_items = deepcopy(pdf) + deepcopy(docx)
    groups: list[list[dict]] = []
    for item in all_items:
        candidates = []
        for gi, group in enumerate(groups):
            if group[0]["type"] != item["type"]:
                continue
            best = max(similarity(item, old) for old in group)
            # Very high stem identity is sufficient; objective duplicates also need compatible options.
            option_ok = True
            if item["type"] in ("单选", "多选"):
                oa = [norm(x) for x in item["options"]]
                ob = [norm(x) for x in group[0]["options"]]
                option_ok = oa == ob or SequenceMatcher(None, "".join(oa), "".join(ob)).ratio() >= 0.94
            if best >= 0.965 and option_ok:
                candidates.append((best, gi))
        if candidates:
            groups[max(candidates)[1]].append(item)
        else:
            groups.append([item])

    merged = []
    for n, group in enumerate(groups, 1):
        pdfs = [x for x in group if x["source"] == "pdf"]
        docxs = [x for x in group if "docx" in x["source"]]
        base = deepcopy(docxs[0] if docxs else group[0])
        base["id"] = f"ebm-{n:03d}"
        base["sources"] = sorted({x["source"] for x in group})
        base["rawIds"] = [x["rawId"] for x in group]
        base["pdfPage"] = next((x["pdfPage"] for x in pdfs), None)
        base["pdfOriginalNumbers"] = [x["originalNumber"] for x in pdfs]
        base["docxOriginalNumbers"] = [x["originalNumber"] for x in docxs]
        base["docxIndices"] = [x["docxIndex"] for x in docxs]
        base["chapter"] = chapter_for(base)
        pa = next((x.get("originalAnswer") for x in pdfs if x.get("originalAnswer")), None)
        da = next((x.get("originalAnswer") for x in docxs if x.get("originalAnswer")), None)
        base["pdfAnswer"] = pa
        base["docxAnswer"] = da
        base["answerConflict"] = bool(pa and da and norm(pa) != norm(da))
        base["duplicateCount"] = len(group)
        merged.append(base)
    return merged


def main() -> None:
    WORK.mkdir(exist_ok=True)
    pdf, page_count = extract_pdf()
    docx, structure = extract_docx()
    merged = merge(pdf, docx)
    save("raw_pdf.json", pdf)
    save("raw_docx.json", docx)
    save("merged_bank.json", merged)
    save("extraction_metadata.json", {"pdfPages": page_count, "docxStructure": structure,
                                     "counts": {"pdf": len(pdf), "docx": len(docx), "merged": len(merged)},
                                     "pdfTypes": Counter(x["type"] for x in pdf),
                                     "docxTypes": Counter(x["type"] for x in docx)})
    print(json.dumps({"pdf": len(pdf), "docx": len(docx), "merged": len(merged),
                      "pages": page_count, "images": len(list(ASSETS.glob('page_*.webp'))),
                      "conflicts": sum(x["answerConflict"] for x in merged)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
