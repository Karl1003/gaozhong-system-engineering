# -*- coding: utf-8 -*-
"""修正两处「根号覆盖范围被题库 OCR 读错」的候选（本轮 400dpi 实读教材页发现）。

证据：
- 人教B版 必修第二册 p28 练习B 第3题(4)：印的是 **y=√(log₃x)**（根号盖住 log₃x），
  原候选写作 y=log₃√x（根号只盖 x），答案随题面错成 (0,+∞)，正确为 [1,+∞)。
- 人教A版 必修第一册 PDF p147／印刷 140 习题4.4 第1题(1)：印的是 **y=∛(log₂x)**（立方根），
  原候选写作 y=√(log₂x)，答案随题面错成 [1,+∞)，正确为 (0,+∞)（立方根对被开方数无符号限制）。
  同题(2) 确为 y=√(log₀.₅(4x−3))，原写法与答案 (3/4,1] 正确，不改。
用法：python scripts/fix_root_misread.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CAND = ROOT / "candidates" / "sx44-candidates.jsonl"

FIX = {
    "TEXTBOOK-B-SX-419": {
        "stem": "求下列函数的定义域：（1）y=log₅（1+x）；（2）y=1/log₂x；（3）y=log₇（1/（1−3x））；（4）y=√(log₃x)．",
        "answer": "（1）（−1，+∞）；（2）（0，1）∪（1，+∞）；（3）（−∞，1/3）；（4）[1，+∞）",
        "solution": "（1）1+x＞0，故 x＞−1．（2）需 x＞0 且 log₂x≠0，即 x＞0 且 x≠1．（3）需 1/（1−3x）＞0，即 1−3x＞0，故 x＜1/3．（4）需 x＞0 且 log₃x≥0，即 x≥1，故定义域 [1，+∞）．",
        "parts": {"（4）": "[1，+∞）"},
        "note": "题库 OCR 把根号只盖在 x 上（log₃√x），按教材 p28 400dpi 实读更正为 √(log₃x)，答案随之由 (0,+∞) 改为 [1,+∞)",
    },
    "TEXTBOOK-SX-57": {
        "stem": "求下列函数的定义域：（1）y=∛(log₂x)；（2）y=√(log₀.₅(4x−3))．",
        "answer": "（1）（0，+∞）；（2）（3/4，1］",
        "solution": "（1）立方根对被开方数没有符号限制，只需 log₂x 有意义，故 x＞0，定义域（0，+∞）．（2）需 log₀.₅(4x−3)≥0 且 4x−3＞0；由 y=log₀.₅u 递减，log₀.₅(4x−3)≥0=log₀.₅1 得 0＜4x−3≤1，即 3/4＜x≤1．",
        "parts": {"（1）": "（0，+∞）"},
        "note": "第(1)问实为立方根 ∛(log₂x)（A版 PDF p147／印刷 140，400dpi 实读）；原按平方根处理导致答案误作 [1,+∞)，现更正为 (0,+∞)",
    },
    "TEXTBOOK-B-SX-443": {
        "stem": "判断下列函数是否存在反函数：（1）y=−3/x；（2）y=x²．",
        "answer": "（1）存在，反函数为 y=−3/x（x≠0）；（2）不存在．",
        "solution": "（1）定义域 x≠0；若 −3/x₁=−3/x₂ 则 x₁=x₂，故一一对应，存在反函数，且反函数为 y=−3/x（x≠0）．（2）f(1)=f(−1)=1，不是一一对应，不存在反函数（限定 x≥0 或 x≤0 后才存在）．",
        "parts": {"（1）": "存在，反函数为 y=−3/x（x≠0）"},
        "note": "题库 OCR 漏掉分母，原写作 y=−3x；按教材 p33 习题4-3A 第5题(1) 350dpi 实读更正为 y=−3/x（结论仍为「存在」，反函数同为 y=−3/x）",
    },
}


def main():
    rows = [json.loads(l) for l in open(CAND, encoding="utf-8") if l.strip()]
    changed = []
    for r in rows:
        fx = FIX.get(r["id"])
        if not fx:
            continue
        r["stem"], r["answer"], r["solution"] = fx["stem"], fx["answer"], fx["solution"]
        for p in r.get("answerParts", []):
            if p["part"] in fx["parts"]:
                p["answer"] = fx["parts"][p["part"]]
        r["notes"] = fx["note"]
        r["review"]["method"] = "教材页 150—400dpi 实读题面＋独立数值/符号复核"
        changed.append(r["id"])
    with open(CAND, "w", encoding="utf-8", newline="\n") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
    print(json.dumps({"changed": changed, "candidates": len(rows)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
