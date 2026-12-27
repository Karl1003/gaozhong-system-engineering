# -*- coding: utf-8 -*-
"""生成 FL-S1 合并交接包：25 卷包对照表、11 卷合并清单、13 卷所需输入。

只读本包 flash-batches/ 与卷库清单，只写本目录（merge/）。
用法：python scripts/gen_merge_handoff.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "merge"
SPECS = ROOT / "flash-batches" / "_specs"

# 25 个卷包：键＝00-清单.md 明细行的文件基名（不含 .pdf），值＝(paperId, 状态, 说明)
PLAN = {
    "2024-2025_武汉市统考_语文": ("wh111-g1s-2024-2025-tk-yw", "blocked", "文本层 CID 乱码，需可读文本或 OCR 授权"),
    "2024-2025_武汉六校_语文": ("wh111-g1s-2024-2025-lx-yw", "done", "第 2 批 PASS"),
    "2024-2025_江岸区_语文": ("wh111-g1s-2024-2025-ja-yw", "blocked", "目录内无答案文件"),
    "2023-2024_华师一_语文": ("wh111-g1s-2023-2024-hsy-yw", "blocked", "8 页全试题、无答案页"),
    "2023-2024_黄冈市_语文": ("wh111-g1s-2023-2024-hg-yw", "blocked", "文本层 CID 乱码"),
    "2022-2023_江岸区_语文": ("wh111-g1s-2022-2023-ja-yw", "done", "第 3 批 PASS"),
    "2022-2023_荆州八县市_语文": ("wh111-g1s-2022-2023-jz-yw", "done", "第 2 批 PASS"),
    "2021-2022_武汉六校_语文": ("wh111-g1s-2021-2022-lx-yw", "blocked", "文本层 CID 乱码"),
    "2025-2026_武汉外校_数学": ("wh111-g1s-2025-2026-wx-sx", "blocked", "手写答案 4 页，需人工核对口径"),
    "2024-2025_武汉六校_数学": ("wh111-g1s-2024-2025-lx-sx", "blocked", "无答案"),
    "2024-2025_江岸区_数学": ("wh111-g1s-2024-2025-ja-sx", "blocked", "无答案"),
    "2024-2025_华师一_数学": ("wh111-g1s-2024-2025-hsy-sx", "blocked", "空白卷（无手写无印刷答案）"),
    "2023-2024_常青联合体_数学": ("wh111-g1s-2023-2024-cj-sx", "ext_c_sample", "EXT-C 小样已覆盖，本线不重复"),
    "2023-2024_华师一_数学": ("wh111-g1s-2023-2024-hsy-sx", "blocked", "无答案"),
    "2025-2026_黄冈市_英语": ("wh111-g1s-2025-2026-hg-yy", "done", "第 5 批 PASS"),
    "2024-2025_武汉六校_英语": ("wh111-g1s-2024-2025-lx-yy", "done", "第 4 批 PASS"),
    "2024-2025_江岸区_英语": ("wh111-g1s-2024-2025-ja-yy", "blocked", "无答案且 12 页全扫描"),
    "2022-2023_江岸区_物理": ("wh111-g1s-2022-2023-ja-wl", "blocked", "PDF 缺卷面第 5 页（13、14 题）"),
    "2024-2025_武汉六校_化学": ("wh111-g1s-2024-2025-lx-hx", "done_pending_contract", "已编 19 题 raw（答案全缺失），机检仅 answer 必填一项 FAIL，等契约"),
    "2023-2024_武汉六校_化学": ("wh111-g1s-2023-2024-lx-hx", "done", "第 1 批 PASS"),
    "2022-2023_江岸区_化学": ("wh111-g1s-2022-2023-ja-hx", "done", "第 1 批 PASS"),
    "2022-2023_荆州八县市_化学": ("wh111-g1s-2022-2023-jz-hx", "done", "第 1 批 PASS"),
    "2024-2025_武汉六校_生物": ("wh111-g1s-2024-2025-lx-sw", "blocked", "无答案"),
    "2023-2024_武汉六校_生物": ("wh111-g1s-2023-2024-lx-sw", "done", "第 1 批 PASS"),
    "2022-2023_江岸区_生物": ("wh111-g1s-2022-2023-ja-sw", "done", "第 1 批 PASS"),
}

NEED = {
    "blocked_cid": "可读文本（换源）或 OCR 授权（本机已装 PyMuPDF，未装 OCR 引擎）",
    "blocked_no_answer": "答案源（教师用书/解析版），或主线裁定「无答案卷」验收契约（answer 允许显式缺失）",
    "blocked_handwriting": "「手写答案核对」口径：谁核、核到什么程度、basis 如何记",
    "blocked_missing_page": "补原卷（缺卷面第 5 页）",
}


def main():
    idx = {r["paperId"]: r for r in
           (json.loads(l) for l in open(ROOT / "flash-batches" / "index.jsonl", encoding="utf-8"))}
    rows = []
    for base, (pid, status, note) in PLAN.items():
        row = {"listRow": base, "paperId": pid, "status": status, "note": note}
        if pid in idx:
            r = idx[pid]
            row.update({"itemCount": r["itemCount"], "scoreTotal": r["scoreTotal"],
                        "validationStatus": r["validationStatus"],
                        "candidateDir": "flash-batches/" + pid})
        rows.append(row)
    assert len(rows) == 25, len(rows)
    done = [r for r in rows if r["status"] in ("done", "done_pending_contract")]
    blocked = [r for r in rows if r["status"] == "blocked"]
    sample = [r for r in rows if r["status"] == "ext_c_sample"]
    OUT.mkdir(exist_ok=True)
    plan = {"schema": "workbench/fls1-merge-plan/v1", "generatedAt": "2026-12-27",
            "paperPacks": len(rows), "done": len(done), "blocked": len(blocked),
            "extCSample": len(sample), "rows": rows}
    json.dump(plan, open(OUT / "merge-plan.json", "w", encoding="utf-8"),
              ensure_ascii=False, indent=2)

    md = ["# FL-S1 合并交接包（专项线 → 主线 FL-M2）", "",
          "- 生成：`scripts/gen_merge_handoff.py`（只读本包 index 与卷库清单）",
          "- 规模：25 个卷包＝**%d 已编**（10 PASS＋1 待契约）＋**%d blocked**＋**1 由 EXT-C 小样覆盖**" % (
              len(done), len(blocked)), "",
          "## 一、10 卷 PASS：可直接进合并评审（状态一律 raw，不得直接 active）", "",
          "| paperId | 科目 | 题数 | 分值 | 目录 |", "|---|---|---|---|---|"]
    subj = {"HX": "化学", "SW": "生物", "WL": "物理", "SX": "数学", "YW": "语文", "YY": "英语"}
    for r in done:
        if r["validationStatus"] != "PASS":
            continue
        md.append("| %s | %s | %d | %g | `%s` |" % (
            r["paperId"], subj[r["paperId"].split("-")[-1].upper()], r["itemCount"],
            r["scoreTotal"], r["candidateDir"]))
    md += ["", "## 二、1 卷待契约：已编但机检单项 FAIL", "",
           "| paperId | 科目 | 题数 | 分值 | 机检 | FAIL 项 |", "|---|---|---|---|---|---|"]
    for r in done:
        if r["validationStatus"] == "PASS":
            continue
        md.append("| %s | %s | %d | %g | %s | 19 题 answer=null（无答案卷），其余检查全过 |" % (
            r["paperId"], subj[r["paperId"].split("-")[-1].upper()], r["itemCount"],
            r["scoreTotal"], r["validationStatus"]))
    md += ["", "## 三、13 个 blocked 卷包与所需输入", "",
           "| paperId | 清单行 | 原因 | 需要什么 |", "|---|---|---|---|"]
    for r in blocked:
        note = r["note"]
        need = (NEED["blocked_cid"] if "乱码" in note else
                NEED["blocked_missing_page"] if "缺" in note and "页" in note else
                NEED["blocked_handwriting"] if "手写答案 4 页" in note else
                NEED["blocked_no_answer"])
        md.append("| %s | %s | %s | %s |" % (r["paperId"], r["listRow"], note, need))
    md += ["", "## 四、25 卷包对照（`00-清单.md` 明细行 → paperId → 状态）", "",
           "| 清单行（文件基名） | paperId | 状态 | 备注 |", "|---|---|---|---|"]
    for r in plan["rows"]:
        md.append("| %s | %s | %s | %s |" % (r["listRow"], r["paperId"], r["status"], r["note"]))
    md += ["", "## 五、合并口径（本线建议，写权归主线）", "",
           "1. 只读候选件，不改 `content/`；合并时 `contentState` 保持 `raw`，不得直接 active。",
           "2. 每题带 `sourceRef`（书/节/题组/题号/页）与 `source.sha256`，可回原卷复核；`unitRefs=[]＋unmapped` 不得凭题意造 secId。",
           "3. 语文主观题为参考答案要点摘录；英语写作两题为范文指针；均不得当作可机判答案。",
           "4. 英语听力 40 题（两卷各 20）有答案无音频、题干未转写，**不得据此判定已听懂**。",
           "5. 单卷校验：`python scripts/validate_catalog.py --batch flash-batches/<paperId> --verify-source`。", "",
           "## 六、复跑与自检", "", "```bash",
           "python scripts/check_merge_ready.py      # 交接包与 index.jsonl 一致性",
           "python scripts/revalidate.py             # 逐卷复跑验收器",
           "python scripts/summarize.py              # 重算 index/feedback", "```", ""]
    (OUT / "合并清单.md").write_text("\n".join(md), encoding="utf-8")
    print("rows", len(rows), "done", len(done), "blocked", len(blocked), "sample", len(sample))


if __name__ == "__main__":
    main()
