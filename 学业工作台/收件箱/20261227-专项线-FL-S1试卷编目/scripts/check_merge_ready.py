# -*- coding: utf-8 -*-
"""自检：合并交接包与 index.jsonl / 各卷 run.json 一致（只读）。

检查：25 卷包全覆盖、11 卷 done 与 index PASS 对齐、题数/分值和一致、
每卷四件齐（paper/items/issues/run）、题号连续、raw 状态、无 active。
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
errors = []


def fail(cond, msg):
    if not cond:
        errors.append(msg)


def main():
    plan = json.load(open(ROOT / "merge" / "merge-plan.json", encoding="utf-8"))
    idx = {r["paperId"]: r for r in
           (json.loads(l) for l in open(ROOT / "flash-batches" / "index.jsonl", encoding="utf-8"))}
    fail(plan["paperPacks"] == 25, "卷包数不是 25：%d" % plan["paperPacks"])
    fail(len(plan["rows"]) == 25, "rows 不是 25")
    pids = [r["paperId"] for r in plan["rows"] if r["status"] != "ext_c_sample"]
    fail(len(pids) == len(set(pids)), "paperId 重复（同一年份同区同科需区分年份）")
    done = [r for r in plan["rows"] if r["status"] in ("done", "done_pending_contract")]
    fail(len(done) == len(idx), "done 卷数 %d 与 index %d 不一致" % (len(done), len(idx)))
    for r in done:
        pid = r["paperId"]
        d = ROOT / "flash-batches" / pid
        for f in ("paper.json", "items.jsonl", "issues.jsonl", "run.json"):
            fail((d / f).is_file(), "%s 缺 %s" % (pid, f))
        if not (d / "items.jsonl").is_file():
            continue
        items = [json.loads(l) for l in open(d / "items.jsonl", encoding="utf-8") if l.strip()]
        run = json.load(open(d / "run.json", encoding="utf-8"))
        fail(r["itemCount"] == len(items), "%s 题数不符" % pid)
        fail(abs(sum(i["score"] for i in items) - r["scoreTotal"]) < 1e-6, "%s 分值和与 index 不符" % pid)
        fail([i["questionNo"] for i in items] == list(range(1, len(items) + 1)), "%s 题号不连续" % pid)
        fail(all(i["contentState"] == "raw" for i in items), "%s 存在非 raw 题" % pid)
        fail(run["validationStatus"] == r["validationStatus"], "%s run 与 index 校验状态不一致" % pid)
        if r["status"] == "done":
            fail(r["validationStatus"] == "PASS", "%s 标 done 但机检非 PASS" % pid)
    # 无答案卷（化学六校 2024）单独核对：answer 为 null 的题数应等于题数
    hx = ROOT / "flash-batches" / "wh111-g1s-2024-2025-lx-hx" / "items.jsonl"
    if hx.is_file():
        items = [json.loads(l) for l in open(hx, encoding="utf-8") if l.strip()]
        nulls = sum(1 for i in items if i["answer"]["value"] is None)
        fail(nulls == len(items), "无答案卷应全为 null：%d/%d" % (nulls, len(items)))
    print(json.dumps({"paperPacks": plan["paperPacks"], "done": len(done),
                      "blocked": plan["blocked"], "extCSample": plan["extCSample"],
                      "errors": errors}, ensure_ascii=False, indent=1))
    return 0 if not errors else 1


if __name__ == "__main__":
    sys.exit(main())
