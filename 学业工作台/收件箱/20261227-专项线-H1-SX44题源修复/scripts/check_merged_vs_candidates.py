# -*- coding: utf-8 -*-
"""对比「已合入题库的答案」与本线候选件：主线照 patch 改完后，本脚本应输出 diffs 0。

只读 content/quiz/banks/*.json 与 candidates/sx44-candidates.jsonl；写 receipts/merged-diff.json。
用法：python scripts/check_merged_vs_candidates.py   （有差异时退出码 1）
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WS = ROOT.parents[1]
BANKS = ["content/quiz/banks/textbook-b-SX.json", "content/quiz/banks/textbook-SX.json"]
CAND = ROOT / "candidates" / "sx44-candidates.jsonl"
OUT = ROOT / "receipts" / "merged-diff.json"


def main():
    cand = {r["id"]: r for r in (json.loads(l) for l in open(CAND, encoding="utf-8") if l.strip())}
    bank = {}
    for f in BANKS:
        for it in json.load(open(WS / f, encoding="utf-8"))["items"]:
            bank[it["id"]] = (f, it)
    merged = [i for i in cand if i in bank and bank[i][1].get("answer")]
    diffs = []
    for i in merged:
        f, b = bank[i]
        c = cand[i]
        for fld in ("stem", "answer", "solution"):
            old, new = (b.get(fld) or "").strip(), (c.get(fld) or "").strip()
            if old != new:
                diffs.append({"itemId": i, "file": f, "field": fld, "merged": old, "candidate": new})
    report = {"candidateTotal": len(cand), "mergedTotal": len(merged),
              "notMerged": sorted(set(cand) - set(merged)),
              "diffCount": len(diffs), "diffs": diffs,
              "verdict": "一致" if not diffs else "有差异，需按 merge/已合入答案更正-给主线.md 更正"}
    OUT.parent.mkdir(exist_ok=True)
    json.dump(report, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(json.dumps({"candidateTotal": len(cand), "mergedTotal": len(merged),
                      "diffCount": len(diffs), "diffIds": sorted({d["itemId"] for d in diffs}),
                      "notMerged": report["notMerged"]}, ensure_ascii=False))
    return 0 if not diffs else 1


if __name__ == "__main__":
    sys.exit(main())
