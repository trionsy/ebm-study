# -*- coding: utf-8 -*-
"""校验 work/enriched_batch_3.json 的结构与完整性。"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENRICHED = ROOT / "enriched_batch_3.json"
BANK = ROOT / "merged_bank.json"

BASE_KEYS = [
    "id", "sources", "pdfPage", "rawIds", "section", "chapter", "type",
    "stem", "options", "originalAnswer",
]
# 已做过“答案字段规范化”的题（原数据把原卷附注粘进了 originalAnswer）。
# 校验时只要求首行答案一致，附注应已移入 sourceNote。
ANSWER_NORMALIZED = {"ebm-077"}
NEW_KEYS = [
    "verifiedAnswer", "hasErrata", "errataNote", "sourceNote", "explanation",
    "mnemonic", "pitfall", "isKey", "difficulty", "clozeKeywords",
]
DIFFICULTIES = {"基础", "中等", "拔高"}

errors = []


def err(msg):
    errors.append(msg)


def main():
    raw = ENRICHED.read_text(encoding="utf-8")
    data = json.loads(raw)  # 合法 JSON
    bank = json.loads(BANK.read_text(encoding="utf-8"))
    bank_by_id = {q["id"]: q for q in bank}

    # 1. 数量与顺序
    if not isinstance(data, list):
        err("顶层不是 JSON 数组")
        return
    if len(data) != 33:
        err(f"题目数 {len(data)} != 33")
    expect = [f"ebm-{i:03d}" for i in range(54, 87)]
    got = [q.get("id") for q in data]
    if got != expect:
        err(f"ID 顺序/连续性问题: {got}")

    # 2. 字段与取值
    for q in data:
        qid = q.get("id")
        for k in BASE_KEYS + NEW_KEYS:
            if k not in q:
                err(f"{qid}: 缺少字段 {k}")
        # 原题字段必须与 merged_bank 一致
        b = bank_by_id.get(qid)
        if b is None:
            err(f"{qid}: merged_bank 中不存在")
            continue
        for k in ["id", "sources", "pdfPage", "rawIds", "section", "chapter",
                  "type", "stem", "options", "originalAnswer"]:
            qv, bv = q.get(k), b.get(k)
            if k == "originalAnswer" and qid in ANSWER_NORMALIZED:
                bv = str(bv).split("\n")[0].strip()
                if qv != bv:
                    err(f"{qid}: 规范化后的 originalAnswer 应与原数据首行一致")
                if "已规范" not in str(q.get("sourceNote", "")) and "析出" not in str(q.get("sourceNote", "")):
                    err(f"{qid}: 规范化后 sourceNote 应注明原附注")
                continue
            if qv != bv:
                err(f"{qid}: 原题字段 {k} 与 merged_bank 不一致")
        qtype = q.get("type")
        ans = q.get("verifiedAnswer")
        if qtype == "单选":
            if not isinstance(ans, str) or not re.fullmatch(r"[A-E]", ans):
                err(f"{qid}: 单选 verifiedAnswer 应为单个大写字母, got {ans!r}")
        elif qtype == "多选":
            if not isinstance(ans, list) or not ans:
                err(f"{qid}: 多选 verifiedAnswer 应为非空数组, got {ans!r}")
            else:
                if not all(isinstance(x, str) and re.fullmatch(r"[A-E]", x) for x in ans):
                    err(f"{qid}: 多选 verifiedAnswer 含非法元素 {ans!r}")
                if ans != sorted(set(ans)):
                    err(f"{qid}: 多选 verifiedAnswer 未排序/未去重 {ans!r}")
        else:
            err(f"{qid}: 未知题型 {qtype!r}")
        # 选项字母
        opt_keys = [o[0] for o in q.get("options", [])]
        letters = [ans] if isinstance(ans, str) else (ans or [])
        for L in letters:
            if L not in opt_keys:
                err(f"{qid}: 答案字母 {L} 不在选项 {opt_keys} 中")
        # 答案区间校验（与原答案比对，仅作提示）
        orig = q.get("originalAnswer")
        if qtype == "单选":
            if orig != ans:
                err(f"{qid}: 单选 verifiedAnswer({ans}) 与 originalAnswer({orig}) 不一致（如需勘误应设 hasErrata）")
        else:
            if "".join(ans) != orig:
                err(f"{qid}: 多选 verifiedAnswer({''.join(ans)}) 与 originalAnswer({orig}) 不一致")
        # 勘误字段
        if not isinstance(q.get("hasErrata"), bool):
            err(f"{qid}: hasErrata 非布尔")
        if q["hasErrata"] is True and not str(q.get("errataNote", "")).strip():
            err(f"{qid}: hasErrata=true 但 errataNote 为空")
        if q["hasErrata"] is False and str(q.get("errataNote", "")).strip():
            err(f"{qid}: hasErrata=false 但 errataNote 非空")
        # 文本字段非空
        for k in ["sourceNote", "explanation", "mnemonic", "pitfall"]:
            if not isinstance(q.get(k), str) or not q[k].strip():
                err(f"{qid}: {k} 为空或非字符串")
        if not isinstance(q.get("isKey"), bool):
            err(f"{qid}: isKey 非布尔")
        if q.get("difficulty") not in DIFFICULTIES:
            err(f"{qid}: difficulty 非法 {q.get('difficulty')!r}")
        if not isinstance(q.get("clozeKeywords"), list):
            err(f"{qid}: clozeKeywords 应为数组")
        else:
            if q["clozeKeywords"]:
                err(f"{qid}: clozeKeywords 应为空数组")

    # 3. 统计
    n = len(data)
    key_ids = [q["id"] for q in data if q.get("isKey") is True]
    errata_ids = [q["id"] for q in data if q.get("hasErrata") is True]
    diff_count = {}
    for q in data:
        diff_count[q.get("difficulty")] = diff_count.get(q.get("difficulty"), 0) + 1
    single = sum(1 for q in data if q["type"] == "单选")
    multi = sum(1 for q in data if q["type"] == "多选")

    print("=== 校验汇总 ===")
    print("题数:", n)
    print("题型: 单选", single, "多选", multi)
    print("重点题(isKey) 数:", len(key_ids), "->", key_ids)
    print("勘误题(hasErrata) 数:", len(errata_ids), "->", errata_ids)
    print("难度分布:", diff_count)
    print("总字符数:", len(raw))
    print("错误数:", len(errors))
    for e in errors:
        print("  [ERROR]", e)
    if errors:
        sys.exit(1)
    print("校验通过 ✅")


if __name__ == "__main__":
    main()
