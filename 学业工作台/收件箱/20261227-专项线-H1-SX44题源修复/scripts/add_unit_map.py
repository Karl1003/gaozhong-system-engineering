# -*- coding: utf-8 -*-
"""给 H1 的 29 条候选补 Unit 映射（B 版题按知识点挂 A 版节），并回填 A 版 5 题的印刷页。

依据（本轮逐页实读人教A版必修第一册 PDF）：
- 4.4.1 对数函数的概念：PDF p137—138／印刷 229—230（含例1 定义域）
- 4.4.2 对数函数的图象和性质：PDF p139—142／印刷 231—235
  · PDF p142／印刷 235：正文「指数函数 y=a^x 与对数函数 y=log_a x 互为反函数，定义域与值域正好互换」
    ＋「探究与发现：互为反函数的两个函数图象间的关系（关于直线 y=x 对称）」
  · PDF p141／印刷 233：例4 溶液酸碱度（pH＝−lg[H⁺]）
- 4.4.3 不同函数增长的差异：PDF p143—146
- 习题4.4：PDF p147—148／印刷 140—141（第8题用反函数；第1—7题在第140页）

小节标题在 PDF 文本层为 CID 乱码，故只按节号＋正文实读内容归属，不改写标题。
用法：python scripts/add_unit_map.py   （就地更新 candidates/sx44-candidates.jsonl）
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CAND = ROOT / "candidates" / "sx44-candidates.jsonl"

S441 = ("4.4.1 对数函数的概念", "PDF p137—138／印刷 229—230", "mapped")
S442 = ("4.4.2 对数函数的图象和性质", "PDF p139—142／印刷 231—235", "mapped")
S442R = ("4.4.2 对数函数的图象和性质（互为反函数：正文＋探究与发现）",
         "PDF p142／印刷 235", "mapped")
S442A = ("4.4 对数函数（定义域）＋3.2.2 函数的基本性质·奇偶性（奇偶性部分）",
         "PDF p137—138／印刷 229—230；奇偶性 PDF p90—92／印刷 83—85（p91 例6 判断奇偶性）", "mapped")
S442P = ("4.4.2 对数函数的图象和性质（例4 溶液酸碱度）", "PDF p141／印刷 233", "mapped")
X44 = ("习题4.4（A 版原题所在处）", "PDF p147—148／印刷 140—141", "mapped")
TBD = ("待核：A 版无「位数估计」例题（全书文本层检索仅命中习题4.4 第5题内的「单位数」）",
       "已检索 PDF 全书；最接近 4.3.2 对数运算", "待核")

MAP = {
    "对数函数的定义域": S441,
    "对数函数的解析式": S441,
    "对数函数的单调性": S442,
    "对数函数的单调性与比较大小": S442,
    "对数函数的值域": S442,
    "对数函数的值域与二次函数": S442,
    "对数函数的实际应用": S442P,
    "指数函数与对数函数互为反函数": S442R,
    "指数函数与反函数": S442R,
    "反函数的存在性与求法": S442R,
    "反函数的存在性": S442R,
    "反函数图象的对称性": S442R,
    "反函数图象关于 y=x 对称": S442R,
    "反函数与单调性的关系": S442R,
    "反函数图象与交点": S442R,
    "互为反函数的复合恒等": S442R,
    "互为反函数的判定与定义域值域": S442R,
    "一次函数的反函数": S442R,
    "限定定义域后的反函数": S442R,
    "对数函数的定义域与奇偶性": S442A,
    "奇函数与对数不等式": S442A,
    "对数运算与位数估计": TBD,
}

# A 版 5 题：本轮已读到原书印刷页 140（习题4.4 第1—7题同页）
A_PAGE = {"TEXTBOOK-SX-57": 140, "TEXTBOOK-SX-58": 140, "TEXTBOOK-SX-59": 140,
          "TEXTBOOK-SX-61": 140, "TEXTBOOK-SX-63": 140}


def main():
    rows = [json.loads(l) for l in open(CAND, encoding="utf-8") if l.strip()]
    unknown, pending = [], 0
    for r in rows:
        k = r["knowledge"]
        if k not in MAP:
            unknown.append((r["id"], k))
            continue
        sub, ev, st = MAP[k]
        if r["source"] != "textbook-b":
            sub, ev, st = X44
            r["sourceRef"]["page"] = A_PAGE.get(r["id"], r["sourceRef"].get("page"))
            r["sourceRef"]["pageBasis"] = "原书印刷页 140（PDF p147，习题4.4 第1—7题同页）"
        r["unitMap"] = {"secId": "SX-4-4", "aVersionBook": "人教A版 必修第一册 第四章 4.4 对数函数",
                        "aVersionSubsection": sub, "aVersionEvidence": ev,
                        "knowledge": k, "status": st,
                        "note": "B 版题按知识点挂 A 版节；小节标题在文本层为 CID 乱码，按节号＋正文实读归属"}
        if st == "待核":
            pending += 1
    if unknown:
        raise SystemExit("未覆盖的知识点：%r" % unknown)
    rows.sort(key=lambda r: r["id"])
    with open(CAND, "w", encoding="utf-8", newline="\n") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
    print("rows", len(rows), "pending", pending)


if __name__ == "__main__":
    main()
