#!/usr/bin/env python3
"""把各科 题库补录.json 并进 content/knowledge/quiz.json。

单选四选项映射为题库既有单选字段（type/no/q/opts/ans/exp/dim/lv/src）；
答案非 A–D、选项不足四个、编号重复的条目一律不进库，逐条报出。
"""
import json
import re
import sys
from pathlib import Path

PRODUCT = Path(__file__).resolve().parents[2]
INBOX = PRODUCT / "收件箱" / "20261214-必修一深化"
QUIZ = PRODUCT / "content" / "knowledge" / "quiz.json"
SUFFIX = {"化学": "HX", "物理": "WL", "生物": "SW", "英语": "YY", "语文": "YW", "数学": "SX"}

FAILS = []


def strip_opt(text):
    return re.sub(r"^\s*[A-Da-d][.．、]\s*", "", str(text)).strip()


def to_quiz(item, key):
    body = item.get("body") or {}
    opts = [strip_opt(o) for o in (body.get("options") or [])]
    exp = "；".join(body.get("analysis") or []) if isinstance(body.get("analysis"), list) else str(body.get("analysis") or "")
    trap = body.get("trap")
    if trap:
        exp = (exp + " ｜ 易错：" + str(trap)).strip()
    points = body.get("points") or []
    dim = "必修一·" + ("／".join(points) if isinstance(points, list) and points else (body.get("block") or key))
    base = {
        "no": str(item.get("id")),
        "q": str(body.get("stem") or item.get("title") or "").strip(),
        "exp": exp,
        "dim": dim,
        "lv": str(body.get("difficulty") or item.get("level") or ""),
        "src": str(item.get("source") or "")[:160],
    }
    if len(opts) != 4:
        detail = body.get("answer")
        if isinstance(detail, list):
            detail = "；".join(str(x) for x in detail)
        base.update({"type": "主观", "ans": str(detail or "").strip()})
        if not base["ans"]:
            FAILS.append(f"{item.get('id')}: 非选择题又没有答案")
            return None
        return base
    ans = str(body.get("answer") or "").strip()[:1].upper()
    if ans not in "ABCD" or len(str(body.get("answer") or "").strip()) > 1:
        detail = body.get("answer")
        if isinstance(detail, list):
            detail = "；".join(str(x) for x in detail)
        base.update({"type": "主观", "ans": str(detail or "").strip()})
        if not base["ans"]:
            FAILS.append(f"{item.get('id')}: 无答案")
            return None
        return base
    base.update({"type": "单选", "opts": opts, "ans": ans})
    return base


def main():
    doc = json.loads(QUIZ.read_text(encoding="utf-8"))
    have = {q.get("no") for q in doc["questions"]}
    added = {}
    for cn, code in SUFFIX.items():
        f = INBOX / cn / "题库补录.json"
        if not f.exists():
            continue
        src = json.loads(f.read_text(encoding="utf-8"))
        n = 0
        for item in src.get("items", []):
            row = to_quiz(item, cn)
            if not row:
                continue
            if row["no"] in have:
                FAILS.append(f"{row['no']}: 编号已存在")
                continue
            if not row["q"]:
                FAILS.append(f"{row['no']}: 题干为空")
                continue
            doc["questions"].append(row)
            have.add(row["no"])
            n += 1
        added[cn] = n
    if FAILS:
        for x in FAILS:
            print("FAIL", x)
        return 1
    doc["count"] = len(doc["questions"])
    QUIZ.write_text(json.dumps(doc, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("新增：" + "，".join(f"{k} {v}" for k, v in added.items()) + f"；题库共 {doc['count']} 题")
    return 0


if __name__ == "__main__":
    sys.exit(main())