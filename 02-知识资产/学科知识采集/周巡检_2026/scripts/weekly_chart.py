# -*- coding: utf-8 -*-
"""周巡检盘点图：存储区体量 / 六科分布 / 文件类型构成。数据读自 scan/inventory.json。"""
import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager as fm
import numpy as np

OUT = Path(r"E:/高中系统工程/数据收集/周巡检_2026")
inv = json.loads((OUT / "scan" / "inventory.json").read_text(encoding="utf-8"))

fm.fontManager.addfont("C:/Windows/Fonts/msyh.ttc")
plt.rcParams["font.family"] = "Microsoft YaHei"
plt.rcParams["axes.unicode_minus"] = False

SCI = {"数学": "#4C6EF5", "物理": "#E8590C", "化学": "#0CA678", "生物": "#7048E8"}
GRAY = "#ADB5BD"

fig = plt.figure(figsize=(15, 7.2))
fig.suptitle(f"数据仓库周巡检 · 本期基线盘点（{inv['扫描时间']}）", fontsize=17, fontweight="bold", y=0.98)

# (a) 存储区
ax1 = fig.add_axes([0.05, 0.12, 0.26, 0.72])
stores = sorted(inv["存储区"].items(), key=lambda kv: kv[1]["文件数"])
names = [k if len(k) < 10 else k[:9] + "…" for k, _ in stores]
vals = [v["文件数"] for _, v in stores]
ax1.barh(np.arange(len(stores)), vals, color=["#4C6EF5" if k == "数据收集" else GRAY for k, _ in stores], height=0.68)
ax1.set_yticks(np.arange(len(stores)))
ax1.set_yticklabels(names, fontsize=9.5)
for i, (k, v) in enumerate(stores):
    ax1.text(v["文件数"] + 30, i, f"{v['文件数']}（{v['字节']/1e6:.0f}MB）", va="center", fontsize=8.6, color="#343A40")
ax1.set_xlim(0, max(vals) * 1.42)
ax1.set_title("各存储区文件数与体量", fontsize=12, pad=8)
ax1.set_xlabel("文件数", fontsize=9.5)
ax1.grid(axis="x", alpha=0.3); ax1.set_axisbelow(True)
for s in ["top", "right"]:
    ax1.spines[s].set_visible(False)

# (b) 六科分布
ax2 = fig.add_axes([0.37, 0.12, 0.26, 0.72])
subs = sorted(inv["六科分布"].items(), key=lambda kv: kv[1]["文件数"])
vals2 = [v["文件数"] for _, v in subs]
cols2 = [SCI.get(k, GRAY) for k, _ in subs]
bars = ax2.bar(np.arange(len(subs)), vals2, color=cols2, width=0.62)
ax2.set_xticks(np.arange(len(subs)))
ax2.set_xticklabels([k for k, _ in subs], fontsize=10)
for b, v in zip(bars, vals2):
    ax2.text(b.get_x() + b.get_width() / 2, v + 5, str(v), ha="center", fontsize=9.5)
ax2.set_title("六科文件命中数（文件名口径）", fontsize=12, pad=8)
ax2.set_ylabel("文件数", fontsize=9.5)
ax2.set_ylim(0, max(vals2) * 1.18)
ax2.grid(axis="y", alpha=0.3); ax2.set_axisbelow(True)
for s in ["top", "right"]:
    ax2.spines[s].set_visible(False)
ax2.text(0.02, 0.95, "深色为理科四科重心", transform=ax2.transAxes, fontsize=8.5, color="#495057")

# (c) 类型构成
ax3 = fig.add_axes([0.69, 0.12, 0.28, 0.72])
types = list(inv["类型统计"].items())[:9][::-1]
ax3.barh(np.arange(len(types)), [v for _, v in types], color="#868E96", height=0.66)
ax3.set_yticks(np.arange(len(types)))
ax3.set_yticklabels([k for k, _ in types], fontsize=9)
for i, (k, v) in enumerate(types):
    ax3.text(v + max(v2 for _, v2 in types) * 0.02, i, str(v), va="center", fontsize=8.6)
ax3.set_xlim(0, max(v for _, v in types) * 1.2)
ax3.set_title("文件类型构成（前 9）", fontsize=12, pad=8)
ax3.set_xlabel("文件数", fontsize=9.5)
ax3.grid(axis="x", alpha=0.3); ax3.set_axisbelow(True)
for s in ["top", "right"]:
    ax3.spines[s].set_visible(False)

fig.text(0.05, 0.02,
         "口径：目录递归全量统计（含隐藏目录）；六科为文件名关键词命中，非内容判定，同一文件可命中多科；数据源 scan/inventory.json。",
         fontsize=8.5, color="#495057")
fig.savefig(OUT / "01_巡检盘点.png", dpi=200, bbox_inches="tight", facecolor="white")
print("saved 01_巡检盘点.png")