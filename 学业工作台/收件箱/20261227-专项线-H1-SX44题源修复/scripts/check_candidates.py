# -*- coding: utf-8 -*-
"""H1 候选结构机检：只读候选与覆盖清单，不写产品。

检查项：
 A 文件可解析、id 唯一、条数 ≥ 20
 B 必填字段齐（含 secId=SX-4-4、typeId 前缀、edition、来源定位）
 C 每题有答案与解析；多小问题 answerParts 条数与题面小问数一致
 D 不伪称异源复核（admission.independentReview / review.independent 均 false）
 E 来源可追：sourceRef.bank 指向的题库文件存在，且 id 真在该题库里
 F 覆盖清单覆盖 question-map 的 38 个 SX-4-4 题，hold 必写 reason
用法：python scripts/check_candidates.py
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WS = ROOT.parents[2]
CAND = ROOT / "candidates" / "sx44-candidates.jsonl"
COV = ROOT / "candidates" / "coverage-38.jsonl"
QM = WS / "学业工作台" / "content" / "learning" / "question-map.json"

errors = []


def fail(cond, msg):
    if not cond:
        errors.append(msg)


def load_jsonl(path):
    return [json.loads(line) for line in path.open(encoding="utf-8") if line.strip()]


def main():
    items = load_jsonl(CAND)
    cov = load_jsonl(COV)
    fail(len(items) >= 20, "候选不足 20 道：%d" % len(items))
    ids = [x["id"] for x in items]
    fail(len(ids) == len(set(ids)), "候选 id 重复")
    cids = [x["id"] for x in cov]
    fail(len(cids) == len(set(cids)), "覆盖清单 id 重复")

    qm = json.load(QM.open(encoding="utf-8"))
    scope = [x for x in qm["entries"] if x["secId"] == "SX-4-4"]
    fail(len(scope) == 38, "question-map SX-4-4 应为 38 条，实测 %d" % len(scope))
    fail(set(cids) == set(x["id"] for x in scope), "覆盖清单与 question-map 的 38 条不一致")
    for x in scope:
        c = next((y for y in cov if y["id"] == x["id"]), None)
        if c is None:
            continue
        fail(c.get("state") in ("candidate-active", "hold"), "覆盖状态非法：%s" % x["id"])
        if c.get("state") == "hold":
            fail(bool(c.get("reason")), "hold 未写原因：%s" % x["id"])
        if c.get("state") == "candidate-active":
            fail(x["id"] in ids, "覆盖标 active 但候选里没有：%s" % x["id"])

    banks = {}
    for f in ("textbook-SX", "textbook-b-SX"):
        p = WS / "学业工作台" / "content" / "quiz" / "banks" / (f + ".json")
        banks[f] = {it["id"] for it in json.load(p.open(encoding="utf-8"))["items"]}

    for it in items:
        i = it["id"]
        for key in ("source", "edition", "subject", "secId", "typeId", "stem",
                    "answer", "solution", "knowledge", "sourceRef", "state", "admission", "review"):
            fail(key in it, "%s 缺字段 %s" % (i, key))
        fail(it.get("secId") == "SX-4-4", "%s secId 不是 SX-4-4" % i)
        fail(str(it.get("typeId", "")).startswith("SX-4-4-"), "%s typeId 未挂 SX-4-4" % i)
        fail(it.get("edition") in ("人教A版", "人教B版"), "%s edition 非法" % i)
        fail(bool(it.get("answer")) and bool(it.get("solution")), "%s 答案或解析为空" % i)
        fail(it.get("state") == "candidate-active", "%s state 非 candidate-active" % i)
        adm = it.get("admission", {})
        rev = it.get("review", {})
        fail(adm.get("independentReview") is False, "%s admission 伪称异源复核" % i)
        fail(rev.get("independent") is False, "%s review 伪称独立复核" % i)
        fail(adm.get("hasAnswer") is True and adm.get("hasSolution") is True, "%s 准入标记缺答案/解析" % i)
        if adm.get("answerFromSource") is False:
            fail(bool(adm.get("answerDerived")), "%s 自产答案未写推导方式" % i)
        # 来源可追
        bank = it.get("sourceRef", {}).get("bank", "")
        bname, _, bid = bank.partition("#")
        fname = bname.split("/")[-1].replace(".json", "")
        fail(fname in banks, "%s 题库名无法解析：%s" % (i, bank))
        if fname in banks:
            fail(bid in banks[fname], "%s 不在题库 %s 中" % (i, fname))
        # 小问条数
        parts = it.get("answerParts") or []
        stems = re.findall(r"（[1-9]）", it["stem"])
        fail(len(stems) < 2 or bool(parts),
             "%s 题面有 %d 个小问但缺 answerParts" % (i, len(stems)))
        if parts:
            fail(len(parts) == len(stems),
                 "%s answerParts=%d 与题面小问 %d 不一致" % (i, len(parts), len(stems)))

    active = [x for x in cov if x.get("state") == "candidate-active"]
    hold = [x for x in cov if x.get("state") == "hold"]
    report = {"candidates": len(items), "coverage": len(cov),
              "active": len(active), "hold": len(hold), "errors": errors}
    print(json.dumps(report, ensure_ascii=False, indent=1))
    return 0 if not errors else 1


if __name__ == "__main__":
    sys.exit(main())
