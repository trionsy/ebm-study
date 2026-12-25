# -*- coding: utf-8 -*-
"""
build_site_data.py — 《循证医学与循证护理》复习站正式数据装配脚本（幂等）

输入（只读）：
  work/enriched_batch_1.json ~ enriched_batch_5.json   152 题已医学交叉审计数据
  work/cheatsheets_draft.json                          10 大速查板块 + 36 救命红线 + 36 缩写
  work/flashcards_draft.json                           72 张翻转记忆卡（6 分类）

输出（按 docs/data_schema.md 契约）：
  data/ebm_questions.js    -> window.EBM_QUESTIONS
  data/ebm_cheatsheets.js  -> window.EBM_CHEATSHEETS
  data/ebm_flashcards.js   -> window.EBM_FLASHCARDS
  data/ebm_meta.js         -> window.EBM_META

字段映射要点：
  verifiedAnswer -> answer（多选 list 拼为连续大写字母）
  mnemonic       -> memoryTip
  clozeKeywords  -> keywords
  hasErrata      -> errata{originalAnswer, correctedAnswer, reason, authority, confidence}
  sourceNote     -> sourceNote（前端优雅展示原文备注）
  chapter 中文名 -> ch01~ch08 稳定 ID（EBM_META.chapters 同步生成）

用法：python work/scripts/build_site_data.py [--check]
  --check 只校验不写文件。重复运行输出字节级一致（builtAt 固定取自源数据mtime无关的常量策略：
  使用源文件内容哈希决定 version，builtAt 使用 UTC 当日日期——同一天内幂等）。
"""
import json
import io
import os
import sys
import hashlib
import collections
import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
WORK = os.path.join(ROOT, "work")
DATA = os.path.join(ROOT, "data")

TYPE_MAP = {
    "单选": "SINGLE", "多选": "MULTI", "判断": "JUDGE",
    "名词解释": "TERM", "填空": "BLANK", "简答": "SHORT",
    "论述": "ESSAY", "计算": "CALC", "案例": "CASE",
}

# 章节顺序按教学逻辑固定；ID 一经发布不可变更
CHAPTER_ORDER = [
    ("ch01", "循证医学总论", "总论"),
    ("ch02", "临床问题与PICO", "PICO"),
    ("ch03", "证据分级与检索", "证据分级"),
    ("ch04", "临床研究设计与偏倚", "设计偏倚"),
    ("ch05", "诊断性试验评价", "诊断试验"),
    ("ch06", "系统评价与Meta分析", "Meta分析"),
    ("ch07", "临床实践指南与循证护理", "指南EBN"),
    ("ch08", "病因/预后/卫生经济学评价", "病因HTA"),
]
CHAPTER_NAME_TO_ID = {name: cid for cid, name, _ in CHAPTER_ORDER}

ERRATA_AUTHORITY = "独立医学交叉审计（work/medical_audit_report.md）；人卫版《循证医学》（李幼平主编）/《循证护理学》（胡雁主编）通用教学口径"


def load_json(path):
    with io.open(path, encoding="utf-8") as f:
        return json.load(f)


def norm_answer(q):
    """verifiedAnswer -> 契约 answer 字符串"""
    va = q.get("verifiedAnswer")
    t = q["type"]
    if t == "多选":
        if isinstance(va, list):
            return "".join(sorted({str(x).strip().upper() for x in va}))
        return "".join(sorted(set(str(va).upper().replace(" ", ""))))
    if isinstance(va, list):
        return "；".join(str(x) for x in va)
    return str(va) if va is not None else ""


def norm_options(q):
    opts = []
    for o in q.get("options") or []:
        s = str(o).strip()
        # 形如 "A.xxx" / "A．xxx" / "A、xxx"
        if len(s) > 2 and s[0] in "ABCDE" and s[1] in ".．、:：":
            opts.append({"key": s[0], "text": s[2:].strip()})
        else:
            raise ValueError(f"{q['id']} 选项格式异常: {s[:40]}")
    return opts


def build_questions():
    allq = []
    for i in range(1, 6):
        batch = load_json(os.path.join(WORK, f"enriched_batch_{i}.json"))
        allq.extend(batch)
    allq.sort(key=lambda q: q["id"])

    ids = [q["id"] for q in allq]
    assert len(ids) == 152, f"题数 {len(ids)} != 152"
    assert ids == [f"ebm-{n:03d}" for n in range(1, 153)], "ID 不连续或有缺失"

    out = []
    for q in allq:
        tcode = TYPE_MAP[q["type"]]
        ans = norm_answer(q)
        opts = norm_options(q)
        chapter = CHAPTER_NAME_TO_ID[q["chapter"]]

        # 客观题答案字母必须都在选项中
        if tcode in ("SINGLE", "MULTI"):
            keys = {o["key"] for o in opts}
            assert set(ans) <= keys, f"{q['id']} 答案 {ans} 超出选项 {keys}"
            assert len(ans) >= 1
            if tcode == "SINGLE":
                assert len(ans) == 1, f"{q['id']} 单选答案非单字母: {ans}"

        # 挖空关键词必须命中 answer
        kws = [k for k in (q.get("clozeKeywords") or []) if k]
        for kw in kws:
            assert kw in ans, f"{q['id']} 关键词未命中答案: {kw}"

        errata = None
        if q.get("hasErrata"):
            errata = {
                "originalAnswer": q.get("originalAnswer") or "",
                "correctedAnswer": ans,
                "reason": q.get("errataNote") or "",
                "authority": ERRATA_AUTHORITY,
                "confidence": "high",
            }

        pdf_page = q.get("pdfPage")
        if isinstance(pdf_page, list):
            pdf_page = [int(p) for p in pdf_page]
        elif pdf_page is not None:
            pdf_page = int(pdf_page)

        item = {
            "id": q["id"],
            "chapter": chapter,
            "type": tcode,
            "number": int(q.get("originalNumber") or 1),
            "sources": q.get("sources") or [],
            "pdfPage": pdf_page,
            "docxIndex": q.get("docxIndex"),
            "rawIds": q.get("rawIds") or [],
            "section": q.get("section") or "",
            "originalNumber": {
                "pdf": (q.get("pdfOriginalNumbers") or [None])[0],
                "docx": (q.get("docxOriginalNumbers") or [None])[0],
            },
            "isKey": bool(q.get("isKey")),
            "difficulty": q.get("difficulty") or "",
            "groupStem": "",
            "stem": q["stem"],
            "options": opts,
            "answer": ans,
            "answerType": "final",
            "originalAnswer": q.get("originalAnswer") or "",
            "explanation": q.get("explanation") or "",
            "memoryTip": q.get("mnemonic") or "",
            "pitfall": q.get("pitfall") or "",
            "keywords": kws,
            "errata": errata,
            "answerConflict": bool(q.get("answerConflict")),
            "pdfAnswer": q.get("pdfAnswer") or "",
            "docxAnswer": q.get("docxAnswer") or "",
            "sourceNote": q.get("sourceNote") or "",
            "tags": [],
        }
        # 标签：难度 + 双源 + 勘误
        if item["difficulty"]:
            item["tags"].append(item["difficulty"])
        if set(item["sources"]) == {"pdf", "docx"}:
            item["tags"].append("双源重题")
        if errata:
            item["tags"].append("已勘误")
        out.append(item)
    return out


def build_cheatsheets():
    cs = load_json(os.path.join(WORK, "cheatsheets_draft.json"))
    sections = []
    icons = ["🧭", "🧩", "🔺", "🔬", "🛡️", "🧮", "💊", "🌲", "📋", "🚨"]
    for idx, s in enumerate(cs["sections"]):
        blocks = []
        # 标准定义 -> table（术语/定义）
        if s.get("standard"):
            blocks.append({
                "kind": "table", "title": "标准定义与要点",
                "headers": ["术语", "定义"],
                "rows": [[x["term"], x["definition"]] for x in s["standard"]],
            })
        # 公式
        if s.get("formulas"):
            blocks.append({
                "kind": "formula", "title": "公式与表达",
                "items": [{"name": f["name"], "expr": f["expression"], "note": f.get("notes", "")} for f in s["formulas"]],
            })
        # 临床实例（PICO）
        if s.get("clinicalExamples"):
            rows = []
            for ex in s["clinicalExamples"]:
                rows.append([ex.get("type", ""), ex.get("P", ""), ex.get("I", ""), ex.get("C", ""), ex.get("O", ""), ex.get("question", "")])
            blocks.append({
                "kind": "table", "title": "典型临床/护理实例（PICO 拆解）",
                "headers": ["问题类型", "P", "I", "C", "O", "完整问题"],
                "rows": rows,
            })
        # 最佳设计对应
        if s.get("bestDesignByQuestion"):
            blocks.append({
                "kind": "table", "title": "不同临床问题的最佳研究设计",
                "headers": ["临床问题", "最佳设计"],
                "rows": [[x["question"], x["design"]] for x in s["bestDesignByQuestion"]],
            })
        # 偏倚控制方法
        if s.get("controlMethods"):
            blocks.append({
                "kind": "table", "title": "偏倚与混杂的控制方法",
                "headers": ["方法", "作用与边界"],
                "rows": [[x["method"], x["purpose"]] for x in s["controlMethods"]],
            })
        #  workedExample
        if s.get("workedExample"):
            we = s["workedExample"]
            items = [{"name": k, "expr": "", "note": v} for k, v in we.items()]
            blocks.append({"kind": "worked", "title": "经典例题演算", "pairs": we})
        # workflow
        if s.get("workflow"):
            blocks.append({"kind": "list", "title": "系统评价/Meta 分析流程", "tone": "info", "items": s["workflow"]})
        # 高频考点
        if s.get("highFrequency"):
            blocks.append({"kind": "list", "title": "高频考点", "tone": "warn", "items": s["highFrequency"]})
        # 板块内红线
        if s.get("redLines"):
            blocks.append({"kind": "list", "title": "本板块易错红线", "tone": "danger", "items": s["redLines"]})
        # 缩写表（cs-10）
        if s.get("abbreviations"):
            blocks.append({
                "kind": "abbr", "title": "必背高频英文缩写（36 个）",
                "items": s["abbreviations"],
            })
        # 救命红线（cs-10）
        if s.get("lifeSavingRedLines"):
            blocks.append({
                "kind": "redlines", "title": "考前救命红线（36 条）",
                "items": s["lifeSavingRedLines"],
            })
        sections.append({
            "id": s["id"],
            "title": s["title"],
            "icon": icons[idx] if idx < len(icons) else "📋",
            "plain": s.get("layman", ""),
            "mnemonic": s.get("mnemonic", ""),
            "blocks": blocks,
        })
    return {"description": cs.get("description", ""), "sections": sections}


def build_flashcards():
    fc = load_json(os.path.join(WORK, "flashcards_draft.json"))
    cards = []
    for c in fc["cards"]:
        cards.append({
            "id": c["id"],
            "category": c["category"],
            "front": c["front"],
            "back": c["back"],
            "tip": c.get("tip", ""),
            "relatedQuestionId": c.get("relatedQuestionId", ""),
        })
    assert len(cards) == 72, f"翻卡数 {len(cards)} != 72"
    return cards


def build_meta(questions, cheatsheets, flashcards, content_hash):
    chapters = [{"id": cid, "title": name, "shortTitle": short} for cid, name, short in CHAPTER_ORDER]
    key_n = sum(1 for q in questions if q["isKey"])
    errata_n = sum(1 for q in questions if q["errata"])
    conflict_n = sum(1 for q in questions if q["answerConflict"])
    red_n = sum(len(b["items"]) for s in cheatsheets["sections"] for b in s["blocks"] if b["kind"] == "redlines")
    abbr_n = sum(len(b["items"]) for s in cheatsheets["sections"] for b in s["blocks"] if b["kind"] == "abbr")
    today = datetime.date.today().isoformat()
    return {
        "siteTitle": "循证医学与循证护理",
        "subtitle": "期末复习 · 临床循证工作台",
        "version": "1.0.0+" + content_hash[:8],
        "builtAt": today,
        "totalQuestions": len(questions),
        "keyQuestionCount": key_n,
        "errataCount": errata_n,
        "conflictCount": conflict_n,
        "pdfTotalPages": 8,
        "pdfPagePattern": "./assets/pdf_pages/page_{nn}.webp",
        "pdfPageExt": "webp",
        "sources": {
            "pdf": "《循证医学》习题.pdf",
            "docx": "循证医学与循证护理习题汇编（含答案）.docx",
        },
        "chapters": chapters,
        "typeLabels": {},
        "examPresets": [
            {"label": "快速小测", "count": 15, "minutes": 20},
            {"label": "标准冲刺", "count": 30, "minutes": 40},
            {"label": "全真模拟", "count": 50, "minutes": 60},
        ],
        "stats": {
            "cheatsheetSections": len(cheatsheets["sections"]),
            "lifeSavingRedLines": red_n,
            "abbreviations": abbr_n,
            "flashcards": len(flashcards),
            "flashcardCategories": sorted({c["category"] for c in flashcards}),
        },
        "placeholder": False,
    }


def js_dump(varname, obj, header):
    body = json.dumps(obj, ensure_ascii=False, indent=1, separators=(",", ": "))
    return f"/* {header} */\nwindow.{varname} = {body};\n"


def main():
    check_only = "--check" in sys.argv
    questions = build_questions()
    cheatsheets = build_cheatsheets()
    flashcards = build_flashcards()

    h = hashlib.sha256()
    for p in [os.path.join(WORK, f"enriched_batch_{i}.json") for i in range(1, 6)] + [
        os.path.join(WORK, "cheatsheets_draft.json"), os.path.join(WORK, "flashcards_draft.json")
    ]:
        with open(p, "rb") as f:
            h.update(f.read())
    meta = build_meta(questions, cheatsheets, flashcards, h.hexdigest())

    files = {
        "ebm_questions.js": js_dump("EBM_QUESTIONS", questions, "正式全量题库 152 题 · 由 work/scripts/build_site_data.py 装配 · 契约见 docs/data_schema.md"),
        "ebm_cheatsheets.js": js_dump("EBM_CHEATSHEETS", cheatsheets, "速查知识体系 10 板块 + 36 救命红线 + 36 缩写 · 由 build_site_data.py 装配"),
        "ebm_flashcards.js": js_dump("EBM_FLASHCARDS", flashcards, "翻转记忆卡 72 张 · 由 build_site_data.py 装配"),
        "ebm_meta.js": js_dump("EBM_META", meta, "站点元信息 · 由 build_site_data.py 装配"),
    }

    print(f"题目 {len(questions)} | 重点 {meta['keyQuestionCount']} | 勘误 {meta['errataCount']} | 冲突 {meta['conflictCount']}")
    print(f"速查板块 {meta['stats']['cheatsheetSections']} | 救命红线 {meta['stats']['lifeSavingRedLines']} | 缩写 {meta['stats']['abbreviations']} | 翻卡 {meta['stats']['flashcards']}")
    print("章节分布:", dict(collections.Counter(q["chapter"] for q in questions)))
    print("题型分布:", dict(collections.Counter(q["type"] for q in questions)))
    print("来源: PDF+DOCX 双源", sum(1 for q in questions if set(q["sources"]) == {"pdf", "docx"}),
          "| 仅DOCX", sum(1 for q in questions if q["sources"] == ["docx"]),
          "| 有PDF页码", sum(1 for q in questions if q["pdfPage"] is not None))

    if check_only:
        print("--check 模式：校验通过，未写文件")
        return

    os.makedirs(DATA, exist_ok=True)
    for name, content in files.items():
        path = os.path.join(DATA, name)
        old = None
        if os.path.exists(path):
            with io.open(path, encoding="utf-8") as f:
                old = f.read()
        if old == content:
            print("unchanged:", name)
        else:
            with io.open(path, "w", encoding="utf-8", newline="\n") as f:
                f.write(content)
            print("written:", name, len(content.encode("utf-8")), "bytes")
    print("装配完成")


if __name__ == "__main__":
    main()