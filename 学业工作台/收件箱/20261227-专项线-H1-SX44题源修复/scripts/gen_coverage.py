# -*- coding: utf-8 -*-
"""由 question-map 的 38 条 SX-4-4 与候选文件生成 coverage-38.jsonl（不写产品）。"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WS = ROOT.parents[2]
CAND = ROOT / "candidates" / "sx44-candidates.jsonl"
OUT = ROOT / "candidates" / "coverage-38.jsonl"

HOLD = {
    "TEXTBOOK-B-SX-413": "答案含图象（需在同一坐标系作出两条对数曲线），目录级候选给不出可机检的图形答案；待图形资源或另定作图题口径",
    "TEXTBOOK-B-SX-421": "第（2）问 log₁/₃x＞−(3/2)(x−1) 需图象＋数值求解，超出本批「可机检答案」口径；待主线定解答题口径",
    "TEXTBOOK-B-SX-429": "第（4）问 OCR 为 log₁/₂(x^{−1}−1) 一类根式排版，分式/根号边界未逐字核清，不猜题面",
    "TEXTBOOK-B-SX-434": "第（2）—（4）问根号位置 OCR 不清（8log₂√x、log₀.₅(4x−3√) 等），不猜题面，待核",
    "TEXTBOOK-B-SX-435": "0＜m＜n 比较 log_m7 与 log_n7 需按 0＜m＜n＜1／m＜1＜n／1＜m＜n 分类，答案非单一形态；待主线确认解答题口径",
    "TEXTBOOK-B-SX-438": "题干 OCR 丢失系数（原文为 [f(x₁)+f(x₂)]/2 与 f((x₁+x₂)/2) 比较并证明），题面须人工确认后修",
    "TEXTBOOK-B-SX-446": "第（1）问为分式 y=1/(x+2)−1，OCR 与原文分式边界未逐字核对，待核",
    "TEXTBOOK-SX-60": "A 版第 4 题为「三条对数曲线与函数对应」题，答案依赖图象，本批不产图形答案",
    "TEXTBOOK-SX-62": "A 版第 6 题为图象选择题（A—D 四图），需图形资源，本批不产图形答案",
}


def main():
    qm = json.load((WS / "学业工作台" / "content" / "learning" / "question-map.json").open(encoding="utf-8"))
    scope = [x for x in qm["entries"] if x["secId"] == "SX-4-4"]
    cand = {}
    for line in CAND.open(encoding="utf-8"):
        if line.strip():
            it = json.loads(line)
            cand[it["id"]] = it
    rows = []
    for x in scope:
        i = x["id"]
        c = cand.get(i)
        row = {"id": i, "subject": x["subject"], "source": x["source"], "typeId": x["typeId"],
               "level": x["level"], "secId": x["secId"], "state": "candidate-active" if c else "hold"}
        if c:
            row["edition"] = c["edition"]
            row["sourceRef"] = c["sourceRef"]
            row["candidateFile"] = "candidates/sx44-candidates.jsonl"
        else:
            row["reason"] = HOLD.get(i, "未列入本批（原因待补）")
        rows.append(row)
    with OUT.open("w", encoding="utf-8") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
    print("rows", len(rows), "active", sum(1 for r in rows if r["state"] == "candidate-active"),
          "hold", sum(1 for r in rows if r["state"] == "hold"))


if __name__ == "__main__":
    main()
