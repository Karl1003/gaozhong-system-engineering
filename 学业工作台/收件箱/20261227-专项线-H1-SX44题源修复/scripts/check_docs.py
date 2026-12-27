# -*- coding: utf-8 -*-
"""文档对账：README 里写的数字必须与 receipts/候选件一致（只读，防止文档过期）。

用法：python scripts/check_docs.py
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
errs = []


def need(cond, msg):
    if not cond:
        errs.append(msg)


def main():
    readme = (ROOT / "README-交付说明.md").read_text(encoding="utf-8")
    cand = [json.loads(l) for l in open(ROOT / "candidates" / "sx44-candidates.jsonl", encoding="utf-8") if l.strip()]
    cov = [json.loads(l) for l in open(ROOT / "candidates" / "coverage-38.jsonl", encoding="utf-8") if l.strip()]
    vr = json.load(open(ROOT / "receipts" / "verify-report.json", encoding="utf-8"))
    cr = json.load(open(ROOT / "receipts" / "check-report.json", encoding="utf-8"))
    vd = json.load(open(ROOT / "receipts" / "verify-domains.json", encoding="utf-8"))
    vh = json.load(open(ROOT / "receipts" / "verify-holds.json", encoding="utf-8"))

    n = len(cand)
    active = sum(1 for c in cov if c.get("state") == "candidate-active")
    hold = sum(1 for c in cov if c.get("state") == "hold")

    need(n == 33, "候选数 %d ≠ 33" % n)
    need(len(cov) == 38, "覆盖数 %d ≠ 38" % len(cov))
    need(active == n, "active %d ≠ 候选 %d" % (active, n))
    need(hold == 5, "hold %d ≠ 5" % hold)
    need(vr["items"] == n and vr["fail"] == 0, "verify_answers 与候选数不符：%s" % vr)
    need(cr["errors"] == [], "check_candidates 有错误：%s" % cr["errors"][:3])
    need(cr["candidates"] == n, "check_report 候选数与候选件不符")

    checks = [
        ("| **%d**（B 版" % n, "§一 候选数"),
        ("**%d/%d PASS**" % (vr["pass"], vr["items"]), "§一 verify_answers"),
        ("**%d/%d PASS**" % (vd["pass"], vd["items"]), "§十 verify_domains"),
        ("**%d/%d PASS**" % (vh["pass"], vh["items"]), "§十二 verify_holds"),
        ("coverage-38.jsonl`，%d/%d" % (len(cov), len(cov)), "§一 覆盖数"),
        ("| %d（另有 4 道 OCR" % hold, "§一 hold 数"),
    ]
    for frag, label in checks:
        need(frag in readme, "README 缺或过期的%s（找不到「%s」）" % (label, frag))

    multi = sum(1 for r in cand if r.get("answerParts"))
    need(("其中 %d 条多小问题全部带 parts" % multi) in readme,
         "§十三 多小问条数 %d 与 README 不符" % multi)

    for r in cand:
        need(bool(r.get("answer")) and bool(r.get("solution")), "%s 答案/解析为空" % r["id"])
        need(r.get("unitMap", {}).get("status") in ("mapped", "待核"), "%s unitMap 状态非法" % r["id"])

    print(json.dumps({"candidates": n, "coverage": len(cov), "active": active, "hold": hold,
                      "verify": "%d/%d" % (vr["pass"], vr["items"]),
                      "domains": "%d/%d" % (vd["pass"], vd["items"]),
                      "holds": "%d/%d" % (vh["pass"], vh["items"]),
                      "multiPart": multi, "errors": errs}, ensure_ascii=False, indent=1))
    return 0 if not errs else 1


if __name__ == "__main__":
    sys.exit(main())
