# -*- coding: utf-8 -*-
"""Validate work/enriched_batch_1.json per task requirements."""
import json, io, sys

BASE = r"E:\01 课程学习与作业\循证医学复习站"
OUT = BASE + r"\work\enriched_batch_1.json"
SRC = BASE + r"\work\merged_bank.json"

errors = []

with io.open(OUT, "r", encoding="utf-8") as f:
    data = json.load(f)  # raises if invalid JSON

if not isinstance(data, list):
    errors.append("root is not a JSON array")
if len(data) != 35:
    errors.append(f"expected 35 items, got {len(data)}")

expected_ids = [f"ebm-{i:03d}" for i in range(1, 36)]
actual_ids = [r.get("id") for r in data]
if actual_ids != expected_ids:
    errors.append(f"IDs not continuous/ordered ebm-001..ebm-035: {actual_ids}")

with io.open(SRC, "r", encoding="utf-8") as f:
    bank = {q["id"]: q for q in json.load(f)}

base_fields = ["id", "sources", "pdfPage", "rawIds", "section", "chapter",
               "type", "stem", "options", "originalAnswer"]
required_new = ["verifiedAnswer", "hasErrata", "errataNote", "sourceNote",
                "explanation", "mnemonic", "pitfall", "isKey", "difficulty",
                "clozeKeywords"]

key_count = 0
for r in data:
    qid = r.get("id", "?")
    # base fields preserved verbatim
    src = bank.get(qid)
    if src is None:
        errors.append(f"{qid}: not found in merged_bank")
        continue
    for k in base_fields:
        if k not in r:
            errors.append(f"{qid}: missing base field {k}")
        elif r[k] != src[k]:
            errors.append(f"{qid}: base field {k} altered")
    # required new fields present & non-empty where applicable
    for k in required_new:
        if k not in r:
            errors.append(f"{qid}: missing field {k}")
    for k in ["explanation", "mnemonic", "pitfall"]:
        v = r.get(k)
        if not (isinstance(v, str) and v.strip()):
            errors.append(f"{qid}: {k} empty or not string")
    va0 = r.get("verifiedAnswer")
    if not ((isinstance(va0, str) and va0.strip())
            or (isinstance(va0, list) and len(va0) > 0)):
        errors.append(f"{qid}: verifiedAnswer empty")
    for k in ["errataNote", "sourceNote"]:
        if not isinstance(r.get(k), str):
            errors.append(f"{qid}: {k} not string")
    if not isinstance(r.get("hasErrata"), bool):
        errors.append(f"{qid}: hasErrata not boolean")
    if not isinstance(r.get("isKey"), bool):
        errors.append(f"{qid}: isKey not boolean")
    if r.get("isKey"):
        key_count += 1
    if r.get("difficulty") not in ("基础", "中等", "拔高"):
        errors.append(f"{qid}: bad difficulty {r.get('difficulty')}")
    # verifiedAnswer format by type
    t = r.get("type")
    va = r.get("verifiedAnswer")
    if t == "单选":
        if not (isinstance(va, str) and len(va) == 1 and va in "ABCDE"):
            errors.append(f"{qid}: single-choice answer format bad: {va!r}")
        if va != r.get("originalAnswer") and not r.get("hasErrata"):
            errors.append(f"{qid}: answer changed without errata flag")
        if r.get("clozeKeywords") != []:
            errors.append(f"{qid}: choice question clozeKeywords must be []")
    elif t == "多选":
        if not (isinstance(va, list) and len(va) >= 2
                and all(isinstance(x, str) and x in "ABCDE" for x in va)
                and va == sorted(va)):
            errors.append(f"{qid}: multi-choice answer format bad: {va!r}")
        if "".join(va) != r.get("originalAnswer") and not r.get("hasErrata"):
            errors.append(f"{qid}: answer changed without errata flag")
        if r.get("clozeKeywords") != []:
            errors.append(f"{qid}: choice question clozeKeywords must be []")
    elif t == "填空":
        ck = r.get("clozeKeywords")
        # task asks 2-5 keywords; single-word answers ("大"/"四") physically
        # allow only 1 exact-match keyword -> accept 1 for those, flag others.
        lo = 1 if len(va.strip()) <= 2 else 2
        if not (isinstance(ck, list) and lo <= len(ck) <= 5):
            errors.append(f"{qid}: clozeKeywords count {len(ck) if isinstance(ck, list) else '?'} outside {lo}-5")
        if isinstance(ck, list):
            for kw in ck:
                if not isinstance(kw, str) or kw not in va:
                    errors.append(f"{qid}: cloze keyword {kw!r} not exactly in verifiedAnswer")
    # errata consistency
    if r.get("hasErrata") and not r.get("errataNote", "").strip():
        errors.append(f"{qid}: hasErrata true but errataNote empty")
    if not r.get("hasErrata") and r.get("errataNote", "") != "":
        errors.append(f"{qid}: hasErrata false but errataNote non-empty")

print("=" * 50)
print(f"items: {len(data)}  isKey: {key_count}  errata: {sum(1 for r in data if r.get('hasErrata'))}")
types = {}
for r in data:
    types[r["type"]] = types.get(r["type"], 0) + 1
print("types:", types)
if errors:
    print(f"FAILED with {len(errors)} problem(s):")
    for e in errors:
        print(" -", e)
    sys.exit(1)
print("ALL CHECKS PASSED")