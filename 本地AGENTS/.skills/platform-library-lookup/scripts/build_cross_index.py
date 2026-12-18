#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import csv, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from lookup import collect, DC

out_dir = DC / "平台资源库" / "_综合索引"
out_dir.mkdir(parents=True, exist_ok=True)
csv_path = out_dir / "跨平台能力索引.csv"
rows = collect()
cols = ["type", "platform", "sub", "name", "desc", "path", "entry"]
with csv_path.open("w", encoding="utf-8-sig", newline="") as f:
    w = csv.DictWriter(f, fieldnames=cols, extrasaction="ignore")
    w.writeheader()
    for r in rows:
        w.writerow({k: str(r.get(k, "")).replace("\n", " ") for k in cols})
from collections import Counter
c = Counter((r["type"], r["platform"]) for r in rows)
lines = ["# 跨平台能力索引", "", f"共 {len(rows)} 条：技能索引 + 各平台能力/包/工作台/映射 + 实现原理文档 + 架构模板。", "", "| 类型 | 平台 | 数量 |", "| --- | --- | ---: |"]
for (t, p), n in sorted(c.items()):
    lines.append(f"| {t} | {p} | {n} |")
lines += ["", "重建：`python 本地AGENTS\\.skills\\platform-library-lookup\\scripts\\build_cross_index.py`", "检索：`python 本地AGENTS\\.skills\\platform-library-lookup\\scripts\\lookup.py <关键词>`"]
(out_dir / "README.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
print("rows", len(rows), "->", csv_path)
print("\n".join(lines[4:]))
