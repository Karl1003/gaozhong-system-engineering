# -*- coding: utf-8 -*-
"""目录与现有拆分对账：列出目录有而拆分无、拆分有而目录无的条目。"""
from __future__ import annotations

import csv
import re
from pathlib import Path

ROOT = Path(r"E:\高中系统工程\学业工作台\料\知识资产\教材Markdown拆分-v1")
QA = ROOT / "99-校验"
MAP = {
    "数学-必修第一册（人教A版）": ("数学", "数学-必修第一册（人教A版）"),
    "物理-必修第一册": ("物理", "物理-必修第一册"),
    "化学-必修第一册": ("化学", "化学-必修第一册"),
    "生物学-必修1-分子与细胞": ("生物", "生物学-必修1-分子与细胞"),
    "语文-必修上册": ("语文", "语文-必修上册"),
    "英语-必修第一册": ("英语", "英语-必修第一册"),
}


def squash(s: str) -> str:
    s = re.sub(r"[\s　·.…]+", "", s)
    s = re.sub(r"[（(].*?[）)]", "", s)
    return s


def sections(subject: str, book: str) -> list[tuple[str, str]]:
    base = ROOT / "01-按教材" / subject / book
    out = []
    if not base.exists():
        return out
    for chap in sorted(p for p in base.iterdir() if p.is_dir()):
        cname = re.sub(r"^\d+-", "", chap.name)
        for sec in sorted(p for p in chap.iterdir() if p.is_dir()):
            sname = re.sub(r"^\d+-", "", sec.name)
            out.append((cname, sname))
    return out


def main() -> None:
    rows = []
    for book, (subject, folder) in MAP.items():
        have = sections(subject, book)
        have_keys = {squash(c + s) for c, s in have}
        toc = []
        with (QA / "目录对齐.csv").open(encoding="utf-8-sig") as f:
            for r in csv.DictReader(f):
                if r["教材"] == folder:
                    toc.append(r)
        for r in toc:
            k = squash(r["目录标题"])
            hit = any(k and (k in h or h in k) for h in have_keys)
            rows.append({
                "教材": folder,
                "目录标题": r["目录标题"],
                "目录页码": r["目录页码"],
                "PDF页": r["PDF页"],
                "页校验": r["页校验"],
                "拆分中是否有": "有" if hit else "缺",
            })
        for c, s in have:
            k = squash(c + s)
            if not any(k and (k in squash(r["目录标题"]) or squash(r["目录标题"]) in k) for r in toc):
                rows.append({
                    "教材": folder,
                    "目录标题": f"{c} / {s}",
                    "目录页码": "",
                    "PDF页": "",
                    "页校验": "",
                    "拆分中是否有": "目录无此条",
                })
    with (QA / "目录对账.csv").open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["教材", "目录标题", "目录页码", "PDF页", "页校验", "拆分中是否有"])
        w.writeheader()
        w.writerows(rows)
    books = sorted({r["教材"] for r in rows})
    lines = ["# 目录对账 · 必修一", "", "> 目录来自各书前置页文本层；页校验=该 PDF 页正文是否含该标题原文。", ""]
    lines += ["| 教材 | 目录条目 | 目录有拆分缺 | 拆分有余目录无 | 页校验通过 |", "| --- | ---: | ---: | ---: | ---: |"]
    for b in books:
        sub = [r for r in rows if r["教材"] == b]
        toc_rows = [r for r in sub if r["目录页码"] or r["页校验"]]
        miss = sum(1 for r in toc_rows if r["拆分中是否有"] == "缺")
        extra = sum(1 for r in sub if r["拆分中是否有"] == "目录无此条")
        ok = sum(1 for r in sub if r["页校验"] == "含标题")
        lines.append(f"| {b} | {len(toc_rows)} | {miss} | {extra} | {ok} |")
    (QA / "目录对账.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("\n".join(lines))


if __name__ == "__main__":
    main()
