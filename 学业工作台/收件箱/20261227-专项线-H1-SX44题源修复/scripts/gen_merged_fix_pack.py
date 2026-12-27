# -*- coding: utf-8 -*-
"""生成「已合入答案更正包」：主线已合入产品的 3 道题，用的是本线更正前的题面/答案。

只读 content/quiz/banks/*.json 与本线候选件，写 merge/ 下的两个文件；不改产品。
用法：python scripts/gen_merged_fix_pack.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WS = ROOT.parents[1]          # 学业工作台
BANK_B = WS / "content" / "quiz" / "banks" / "textbook-b-SX.json"
BANK_A = WS / "content" / "quiz" / "banks" / "textbook-SX.json"
CAND = ROOT / "candidates" / "sx44-candidates.jsonl"
OUT = ROOT / "merge"
IDS = ["TEXTBOOK-B-SX-419", "TEXTBOOK-SX-57", "TEXTBOOK-B-SX-443"]


def main():
    cand = {r["id"]: r for r in (json.loads(l) for l in open(CAND, encoding="utf-8") if l.strip())}
    banks = {"content/quiz/banks/textbook-b-SX.json": json.load(open(BANK_B, encoding="utf-8")),
             "content/quiz/banks/textbook-SX.json": json.load(open(BANK_A, encoding="utf-8"))}
    idx = {}
    for f, d in banks.items():
        for n, it in enumerate(d["items"]):
            idx[it["id"]] = (f, n, it)

    rows = []
    for i in IDS:
        f, n, cur = idx[i]
        new = cand[i]
        for field in ("stem", "answer", "solution"):
            old_v, new_v = cur.get(field), new.get(field)
            if old_v != new_v:
                rows.append({
                    "itemId": i, "file": f, "jsonPath": "items[%d].%s" % (n, field),
                    "field": field, "oldValue": old_v, "newValue": new_v,
                    "reason": {"stem": "题库 OCR 题面错读（见 README §十）",
                               "answer": "答案随题面错读而错，本线已按教材页实读重算",
                               "solution": "解析随题面/答案同步更正"}[field],
                    "evidence": new.get("sourceRef", {}).get("pageBasis", ""),
                })
    OUT.mkdir(exist_ok=True)
    with open(OUT / "fix-merged-answers.jsonl", "w", encoding="utf-8", newline="\n") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")

    md = ["# 已合入答案更正包（专项线 → 主线）", "",
          "## 为什么要有这份东西", "",
          "主线 commit `a55a93d7` 把 H1 的 29 道合入 active（`question-map`／`admission-status`／`content/quiz/banks/*.json`，并生成 `应用/data/quiz/*.js`）。",
          "**但其中 3 道用的是本线更正前的题面与答案**——本线在合入之后又按教材页实读抓出错读（见 `README-交付说明.md` §十）。",
          "产品里现在这 3 道是错的，用户会看到错题面/错答案，建议优先修。", "",
          "## 要改的三道（逐字段给出旧值→新值）", ""]
    for i in IDS:
        md.append("### %s" % i)
        md.append("")
        md.append("| 文件 | 字段 | 旧值 | 新值 |")
        md.append("|---|---|---|---|")
        for r in rows:
            if r["itemId"] != i:
                continue
            md.append("| `%s` %s | %s | %s | %s |" % (
                r["file"], r["jsonPath"], r["field"],
                str(r["oldValue"]).replace("|", "\\|"), str(r["newValue"]).replace("|", "\\|")))
        md.append("")
    md += ["## 顺带提醒：合入时点已经落后于候选件", "",
           "主线合入的是 **29 道**（commit `a55a93d7`）；本线候选件现在是 **33 道**，差的 7 道如下：", "",
           "| id | 状态 | 说明 |", "|---|---|---|",
           "| TEXTBOOK-B-SX-429 | 候选（新转） | 4 小问定义域；题面按 B版 p29 实读重写 |",
           "| TEXTBOOK-B-SX-434 | 候选（新转） | 4 小问定义域；第(2)问确认是 8 次根号 |",
           "| TEXTBOOK-B-SX-438 | 候选（新转） | 比较 [f(x₁)+f(x₂)]/2 与 f((x₁+x₂)/2) 并证明 |",
           "| TEXTBOOK-B-SX-446 | 候选（新转） | 判断反函数存在性；第(1)问 y=1/(x+2)−1 |",
           "| TEXTBOOK-B-SX-421 | hold 草稿 | 解集 {1，2} 与 (0,1/3)∪(1,+∞)，等口径 |",
           "| TEXTBOOK-B-SX-435 | hold 草稿 | 分类两情形，等口径 |",
           "| TEXTBOOK-B-SX-413 | hold 草稿（部分） | 除作图外可答，等图形答案写法 |", "",
           "前 4 道已按候选字段齐全、`verify_answers` 33/33 覆盖，可直接走主线的合入流程；后 3 道见 `holds/drafts.md`。", "",
           "## 还要同步的地方（生成物，别手改）", "",
           "| 文件 | 说明 |", "|---|---|",
           "| `应用/data/quiz/textbook-b-SX.js`、`应用/data/quiz/textbook-SX.js` | 由 `content/quiz/banks/*.json` 生成的运行期副本，改完源后按主线流水线重生成 |",
           "| `应用/desktop/build/web-runtime/data/quiz/*.js` | 桌面构建副本，随构建刷新 |",
           "| `question-map.json`／`admission-status.json` | **不用改**：状态仍为 active、证据仍成立（题面与答案更正不改变「可读、有答案、可溯」） |", "",
           "## 本线做过什么验证", "",
           "- `scripts/verify_answers.py`：c419、c57 按更正后题面独立重算，33/33 PASS",
           "- `scripts/verify_domains.py`：419(4)、57(1)、57(2) 按 x∈[−3,6] 步长 0.001 网格逐点比对，14/14 PASS",
           "- 教材页证据：B版 p28（420dpi）确认 (4) 是 √(log₃x)、A版 p147（400dpi）确认 (1) 是 ∛(log₂x)、B版 p33（350dpi）确认 (1) 是 −3/x；页图在 `qa-spotcheck/`", "",
           "## 本线没做什么", "",
           "- 没有改 `content/`、`应用/` 任何文件（写权归主线），只出这份 patch 清单；", "",
           "## 复跑", "", "```bash",
           "python scripts/gen_merged_fix_pack.py   # 重新生成本包（只读 banks + 候选件）",
           "python scripts/check_docs.py            # 文档数字对账", "```", ""]
    (OUT / "已合入答案更正-给主线.md").write_text("\n".join(md), encoding="utf-8")
    print(json.dumps({"items": len(rows), "ids": IDS}, ensure_ascii=False))


if __name__ == "__main__":
    main()
