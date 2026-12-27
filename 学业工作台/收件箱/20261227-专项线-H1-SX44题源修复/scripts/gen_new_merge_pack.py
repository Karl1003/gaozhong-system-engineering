# -*- coding: utf-8 -*-
"""生成「新候选合入包」：本线已转候选、但主线尚未合入的 4 道（429／434／438／446）。

这 4 道在题库里已存在（原 needs-repair 条目），所以合入＝按 id 更新字段，不是新增。
只读 content/quiz/banks/*.json 与候选件，写 merge/；不改产品。
用法：python scripts/gen_new_merge_pack.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WS = ROOT.parents[1]
BANKS = ["content/quiz/banks/textbook-b-SX.json", "content/quiz/banks/textbook-SX.json"]
CAND = ROOT / "candidates" / "sx44-candidates.jsonl"
QM = WS / "content" / "learning" / "question-map.json"
OUT = ROOT / "merge"
IDS = ["TEXTBOOK-B-SX-429", "TEXTBOOK-B-SX-434", "TEXTBOOK-B-SX-438", "TEXTBOOK-B-SX-446"]
FIELDS = ("stem", "answer", "solution", "hasAnswer", "hasSolution", "quality", "answerSource")


def main():
    cand = {r["id"]: r for r in (json.loads(l) for l in open(CAND, encoding="utf-8") if l.strip())}
    bank, pos = {}, {}
    for f in BANKS:
        for n, it in enumerate(json.load(open(WS / f, encoding="utf-8"))["items"]):
            bank[it["id"]] = it
            pos[it["id"]] = (f, n)
    qm = {e["id"]: e for e in json.load(open(QM, encoding="utf-8"))["entries"]}

    rows = []
    for i in IDS:
        c, b = cand[i], bank[i]
        f, n = pos[i]
        new_vals = {"stem": c["stem"], "answer": c["answer"], "solution": c["solution"],
                    "hasAnswer": True, "hasSolution": True,
                    "quality": "教材原题（人教B版 · OCR 摘录）；题面按教材页实读更正＋答案推导＋专项线数值复核 2026-12-27",
                    "answerSource": "derived-verified"}
        for fld in FIELDS:
            old, new = b.get(fld), new_vals[fld]
            if old != new:
                rows.append({"itemId": i, "file": f, "jsonPath": "items[%d].%s" % (n, fld),
                             "field": fld, "oldValue": old, "newValue": new})
    OUT.mkdir(exist_ok=True)
    with open(OUT / "new-candidates-patch.jsonl", "w", encoding="utf-8", newline="\n") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")

    md = ["# 新候选合入包（专项线 → 主线）", "",
          "## 范围", "",
          "本线已转候选、主线**尚未合入**的 4 道（题库里已有同 id 条目，属 needs-repair，合入＝按 id 更新字段）：", "",
          "| id | 教材位置 | 题型 | 本线答案要点 |", "|---|---|---|---|"]
    for i in IDS:
        c = cand[i]
        sr = c["sourceRef"]
        md.append("| %s | %s %s 第%s题（p%s） | %s | %s |" % (
            i, sr["book"], sr.get("block"), sr.get("qNo"), sr.get("page"),
            c["typeId"], c["answer"][:60]))
    md += ["", "## 字段改动（%d 条，逐条 old→new 见 `new-candidates-patch.jsonl`）" % len(rows), "",
           "| id | 改动字段 |", "|---|---|"]
    for i in IDS:
        fl = [r["field"] for r in rows if r["itemId"] == i]
        md.append("| %s | %s |" % (i, "、".join(fl) or "无（已一致）"))
    md += ["", "## 还要同步的元数据（写权归主线）", "",
           "- `content/learning/question-map.json`：4 条的 `status` 由 `needs-repair` → `active`，`statusReason` 建议写明「题面按教材页实读更正＋答案推导＋数值复核 2026-12-27」，`statusEvidence` 置 readable/hasAnswer/hasSolution/attached 全 true；",
           "- `content/learning/admission-status.json`：同上 4 条同步；",
           "- 生成物 `应用/data/quiz/*.js`、`应用/desktop/build/web-runtime/data/quiz/*.js`：按主线流水线重生成，别手改。", "",
           "## 合入后的验收", "", "```bash",
           "python scripts/check_merged_vs_candidates.py   # 期望 diffCount 0、notMerged []",
           "python scripts/verify_answers.py               # 期望 33/33 PASS",
           "```", "",
           "## 本线证据", "",
           "- 题面：429（B版 p29 习题4-2A 第7题）、434（B版 p30 习题4-2B 第5题，(2) 为 8 次根号）、438（B版 p30 习题4-2C 第2题）、446（B版 p33 习题4-3B 第3题），均 150—420dpi 实读；页图 `qa-spotcheck/`；",
           "- 答案：`scripts/verify_answers.py`（含 c429／c434／c438／c446 独立重算）与 `scripts/verify_domains.py`（定义域网格比对）双重复核；",
           "- 本线未改 `content/`、`应用/`。", ""]
    (OUT / "新候选合入包-给主线.md").write_text("\n".join(md), encoding="utf-8")
    print(json.dumps({"ids": IDS, "fieldChanges": len(rows),
                      "qmStatus": {i: qm[i].get("status") for i in IDS}}, ensure_ascii=False))


if __name__ == "__main__":
    main()
