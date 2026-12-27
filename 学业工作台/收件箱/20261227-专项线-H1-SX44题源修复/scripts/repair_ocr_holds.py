# -*- coding: utf-8 -*-
"""把 4 道 OCR 边界待核的 B 版题按教材页实读更正后转成候选。

实读证据（人教B版 必修第二册，PDF 页＝页脚页）：
- p29 习题4-2A 第7题：求定义域 4 小问
- p30 习题4-2B 第5题：求定义域 4 小问（第(2)问原 OCR「8log₂√x」实为 **8 次根号** y=⁸√(log₂x)）
- p30 习题4-2C 第2题：比较 [f(x₁)+f(x₂)]/2 与 f((x₁+x₂)/2) 并证明
- p33 习题4-3B 第3题：判断是否存在反函数
答案由本线推导，独立数值复核见 scripts/verify_domains.py。
用法：python scripts/repair_ocr_holds.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CAND = ROOT / "candidates" / "sx44-candidates.jsonl"
COV = ROOT / "candidates" / "coverage-38.jsonl"

PAGE_BASIS = "PDF 页＝书页（页脚 p%d）"
RECORDS = [
    {
        "id": "TEXTBOOK-B-SX-429", "typeId": "SX-4-4-T2", "kind": "exercise",
        "stem": "求下列函数的定义域：（1）y=√(lg x)；（2）y=ln(x−1)²；（3）y=√(1−log₂x）；（4）y=1/√(log_{1/2}x−1）．",
        "answer": "（1）[1,+∞)；（2）x≠1；（3）(0,2]；（4）(0,1/2)．",
        "solution": "（1）需 lg x≥0，即 x≥1．（2）需 (x−1)²>0，即 x≠1．（3）需 x>0 且 1−log₂x≥0，即 log₂x≤1，得 0<x≤2．（4）需 x>0 且 log_{1/2}x−1>0；因 y=log_{1/2}x 递减，log_{1/2}x>1⇔0<x<1/2．",
        "knowledge": "对数函数的定义域",
        "block": "习题4-2A", "qNo": 7, "page": 29,
        "note": "原 OCR 把第(4)问读成 log_{1/2}(x^{−1}−1)，按教材 p29 实读更正为 1/√(log_{1/2}x−1)",
    },
    {
        "id": "TEXTBOOK-B-SX-434", "typeId": "SX-4-4-T2", "kind": "exercise",
        "stem": "求下列函数的定义域：（1）y=log₂x+log₂(3−x)；（2）y=⁸√(log₂x）；（3）y=√(log_{0.5}(4x−3））；（4）y=√(x²−x+1)+log₂(3x)．",
        "answer": "（1）(0,3)；（2）[1,+∞)；（3）(3/4,1]；（4）(0,+∞)．",
        "solution": "（1）x>0 且 3−x>0，得 0<x<3．（2）偶次根号需被开方数非负：log₂x≥0，得 x≥1．（3）需 4x−3>0 且 log_{0.5}(4x−3)≥0；后者因 log_{0.5} 递减等价于 4x−3≤1，故 3/4<x≤1．（4）x²−x+1=(x−1/2)²+3/4>0 恒成立，只需 3x>0，得 x>0．",
        "knowledge": "对数函数的定义域",
        "block": "习题4-2B", "qNo": 5, "page": 30,
        "note": "原 OCR 把第(2)问读成 8log₂√x，按教材 p30 放大实读更正为 8 次根号 y=⁸√(log₂x)；第(3)问根号覆盖整个 log_{0.5}(4x−3)",
    },
    {
        "id": "TEXTBOOK-B-SX-438", "typeId": "SX-4-4-T3", "kind": "exercise",
        "stem": "设 f(x)=log_a x，其中 a>0 且 a≠1，比较 [f(x₁)+f(x₂)]/2 与 f((x₁+x₂)/2) 的大小，并证明（x₁,x₂>0）．",
        "answer": "当 a>1 时 [f(x₁)+f(x₂)]/2 ≤ f((x₁+x₂)/2)；当 0<a<1 时 [f(x₁)+f(x₂)]/2 ≥ f((x₁+x₂)/2)；两种情形都是 x₁=x₂ 时取等号．",
        "solution": "由基本不等式 √(x₁x₂)≤(x₁+x₂)/2（x₁,x₂>0，等号当且仅当 x₁=x₂）．当 a>1 时 y=log_a x 递增，故 log_a√(x₁x₂)≤log_a((x₁+x₂)/2)，即 [f(x₁)+f(x₂)]/2=log_a√(x₁x₂)≤f((x₁+x₂)/2)．当 0<a<1 时 y=log_a x 递减，不等号反向，得 ≥．",
        "knowledge": "对数函数的单调性与比较大小",
        "block": "习题4-2C", "qNo": 2, "page": 30,
        "note": "原 OCR 丢失中括号与 1/2 系数；按教材 p30 实读补全为 [f(x₁)+f(x₂)]/2 与 f((x₁+x₂)/2)",
    },
    {
        "id": "TEXTBOOK-B-SX-446", "typeId": "SX-4-4-T4", "kind": "exercise",
        "stem": "判断下列函数是否存在反函数：（1）y=1/(x+2)−1；（2）y=x²+2x．",
        "answer": "（1）存在，反函数为 y=1/(x+1)−2（x≠−1）；（2）不存在．",
        "solution": "（1）定义域 x≠−2；若 1/(x₁+2)=1/(x₂+2) 则 x₁=x₂，故在定义域上一一对应，存在反函数．由 y=1/(x+2)−1 解出 x=1/(y+1)−2，交换字母得 y=1/(x+1)−2，其定义域为 x≠−1（即原函数值域 y≠−1）．（2）f(0)=f(−2)=0，不同自变量对应同一函数值，不是一一对应，故不存在反函数（需限定定义域后才可能有）．",
        "knowledge": "反函数的存在性与求法",
        "block": "习题4-3B", "qNo": 3, "page": 33,
        "note": "原 OCR 分式边界不清；按教材 p33 实读更正为 y=1/(x+2)−1 与 y=x²+2x",
    },
]


def main():
    rows = [json.loads(l) for l in open(CAND, encoding="utf-8") if l.strip()]
    have = {r["id"] for r in rows}
    added = []
    for rec in RECORDS:
        if rec["id"] in have:
            continue
        rows.append({
            "id": rec["id"], "source": "textbook-b", "edition": "人教B版", "subject": "SX",
            "secId": "SX-4-4", "typeId": rec["typeId"], "kind": rec["kind"],
            "stem": rec["stem"], "answer": rec["answer"], "solution": rec["solution"],
            "knowledge": rec["knowledge"],
            "sourceRef": {"book": "人教B版 必修第二册", "chapter": "第四章 指数函数、对数函数与幂函数",
                          "section": "4.2 对数与对数函数", "block": rec["block"], "qNo": rec["qNo"],
                          "page": rec["page"], "pageBasis": PAGE_BASIS % rec["page"],
                          "bank": "content/quiz/banks/textbook-b-SX.json#" + rec["id"]},
            "unitMap": {"secId": "SX-4-4", "aVersionBook": "人教A版 必修第一册 第四章 4.4 对数函数",
                        "aVersionSubsection": {"SX-4-4-T2": "4.4.1 对数函数的概念",
                                               "SX-4-4-T3": "4.4.2 对数函数的图象和性质",
                                               "SX-4-4-T4": "4.4.2 对数函数的图象和性质（互为反函数：正文＋探究与发现）"}[rec["typeId"]],
                        "aVersionEvidence": {"SX-4-4-T2": "PDF p137—138／印刷 229—230",
                                             "SX-4-4-T3": "PDF p139—142／印刷 231—235",
                                             "SX-4-4-T4": "PDF p142／印刷 235"}[rec["typeId"]],
                        "knowledge": rec["knowledge"], "status": "mapped",
                        "note": "B 版题按知识点挂 A 版节；题面已按教材页实读更正"},
            "state": "candidate-active",
            "admission": {"hasAnswer": True, "hasSolution": True, "answerFromSource": False,
                          "answerDerived": "本线推导＋独立数值复核（scripts/verify_domains.py）",
                          "sourceTraceable": True, "editionTagged": True, "independentReview": False},
            "review": {"independent": False, "method": "教材页 150—300dpi 实读题面＋数值/符号复核",
                       "pendingBy": "验收线/主线异源复核"},
            "notes": rec["note"],
        })
        added.append(rec["id"])
    rows.sort(key=lambda r: r["id"])
    with open(CAND, "w", encoding="utf-8", newline="\n") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")

    cov = [json.loads(l) for l in open(COV, encoding="utf-8") if l.strip()]
    flipped = []
    for c in cov:
        if c["id"] in added and c.get("state") == "hold":
            c["state"] = "candidate-active"
            c["reason"] = "OCR 边界已按教材页实读更正并转候选（见 README §九）"
            flipped.append(c["id"])
    with open(COV, "w", encoding="utf-8", newline="\n") as f:
        for c in cov:
            f.write(json.dumps(c, ensure_ascii=False) + "\n")
    act = sum(1 for c in cov if c.get("state") == "candidate-active")
    hold = sum(1 for c in cov if c.get("state") == "hold")
    print(json.dumps({"added": added, "flipped": flipped, "coverage": len(cov),
                      "active": act, "hold": hold}, ensure_ascii=False))


if __name__ == "__main__":
    main()
