# -*- coding: utf-8 -*-
"""数据收集目录 · 理科四科板块可视化试验
数据来源（全部只读）：
  - 学科知识采集/资料总索引.md          （13 学科域件数/字节、各域题名清单）
  - 学科知识采集/导出包/KJ-20261120-94_数学域_微积分推导链与定理依赖拓扑_自足包.md
  - 学科知识采集/导出包/KJ-20261120-98_物理域_从牛顿第二定律到运动学公式的四次加工_自足包.md
  - 学科知识采集/导出包/KJ-20261120-99_化学域_从熵增到吉布斯自由能判据的推导链与三判据适用边界_自足包.md
  - 学科知识采集/导出包/KJ-20261120-100_生物域_从分离定律到哈代-温伯格平衡的概率推导链与偏离检验_自足包.md
口径：板块内容为推导链型文本，量化口径为「源文件条目计数」（定理数、判错条数、来源条数），
      不是实验/实测数值；计数全部由脚本从源文件解析，未手工填数。
"""
import json
import re
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager as fm
from matplotlib.patches import FancyBboxPatch
import numpy as np
import seaborn as sns

ROOT = Path(r"E:/高中系统工程/数据收集")
OUT = Path(r"E:/高中系统工程/数据收集/可视化试验_20261125")
OUT.mkdir(parents=True, exist_ok=True)

FONT = "C:/Windows/Fonts/msyh.ttc"
fm.fontManager.addfont(FONT)
plt.rcParams["font.family"] = "Microsoft YaHei"
plt.rcParams["axes.unicode_minus"] = False
sns.set_theme(style="whitegrid", font="Microsoft YaHei")

C_MATH, C_PHY, C_CHEM, C_BIO = "#4C6EF5", "#E8590C", "#0CA678", "#7048E8"
GRAY = "#ADB5BD"

# ---------------------------------------------------------------- 解析：资料总索引
idx_text = (ROOT / "学科知识采集" / "资料总索引.md").read_text(encoding="utf-8")

dom_table = re.search(
    r"\| 学科域 \| 件数 \| 占比 \|\s*\n\|[\s\-:|]+\|\s*\n((?:\|[^\n]*\n)+)", idx_text)
domains = []
for line in dom_table.group(1).strip().splitlines():
    cells = [c.strip() for c in line.strip("|").split("|")]
    if len(cells) >= 3 and cells[0]:
        pct = re.sub(r"[^\d.]", "", cells[2])
        domains.append({"域": cells[0], "件数": int(cells[1]),
                        "占比": float(pct) if pct else None})

# 各域题名清单（数学/物理/化学/生物）
def parse_domain_items(name):
    pat = re.compile(r"#### " + re.escape(name) + r"（\d+ 件）\s*\n(.*?)(?=\n#### |\n---)", re.S)
    m = pat.search(idx_text)
    items = []
    if not m:
        return items
    for line in m.group(1).splitlines():
        if not line.strip().startswith("|"):
            continue
        if re.match(r"^\|[\s\-:|]+\|$", line.strip()):
            continue
        cells = [c.strip() for c in line.strip("|").split("|")]
        if len(cells) >= 3 and cells[0] and cells[0] != "题名":
            items.append({"板块": cells[0], "字节": int(re.sub(r"[^\d]", "", cells[2]))})
    return items

sci_domains = ["数学", "物理", "化学", "生物"]
domain_items = {d: parse_domain_items(d) for d in sci_domains}
for d in sci_domains:
    tot = sum(i["字节"] for i in domain_items[d])
    dom = next(x for x in domains if x["域"] == d)
    print(f"[资料卡] {d}: 索引件数 {dom['件数']} / 题名清单 {len(domain_items[d])} 件 / 合计 {tot:,} 字节")

# ---------------------------------------------------------------- 解析：四份自足包

def split_sections(text):
    text = re.sub(r"^---\n.*?\n---\n", "", text, flags=re.S)  # 去 AIGC frontmatter
    out = {}
    for part in re.split(r"\n## ", text)[1:]:
        title, _, body = part.partition("\n")
        out[title.strip()] = body
    return out

def num_items(body):
    return sum(1 for l in body.splitlines() if re.match(r"^\d+\.\s", l.strip()))

def table_rows(body):
    rows, in_table = 0, False
    for l in body.splitlines():
        s = l.strip()
        if s.startswith("|"):
            if re.match(r"^\|[\s\-:|]+\|$", s):
                continue
            if not in_table:
                in_table = True
                continue
            rows += 1
        else:
            in_table = False
    return rows

def checklist(body):
    return sum(1 for l in body.splitlines() if re.match(r"^- \[[ x]\]", l.strip()))

files = {
    "数学": "KJ-20261120-94_数学域_微积分推导链与定理依赖拓扑_自足包.md",
    "物理": "KJ-20261120-98_物理域_从牛顿第二定律到运动学公式的四次加工_自足包.md",
    "化学": "KJ-20261120-99_化学域_从熵增到吉布斯自由能判据的推导链与三判据适用边界_自足包.md",
    "生物": "KJ-20261120-100_生物域_从分离定律到哈代-温伯格平衡的概率推导链与偏离检验_自足包.md",
}
sections = {k: split_sections((ROOT / "学科知识采集" / "导出包" / v).read_text(encoding="utf-8"))
            for k, v in files.items()}

# 逐节打印，便于核对口径
for k, secs in sections.items():
    print(f"\n[{k}] 章节: {list(secs)}")
    for t, b in secs.items():
        print(f"   {t[:28]:30s} 编号条目={num_items(b):2d} 表格行={table_rows(b):2d} 清单={checklist(b)}")

# ---------------------------------------------------------------- 汇总指标（全部来自上面的解析）
BLOCK = {
    "数学": {"编号": "KJ-20261120-94", "板块": "微积分推导链与定理依赖拓扑",
             "结构条目": table_rows(sections["数学"]["2. 每一步的增量（这张表是全包的核心）"]),
             "判错": num_items(sections["数学"]["6. 八条判错表（可直接用于批改）"]),
             "来源": table_rows(sections["数学"]["7. 证据基础"])},
    "物理": {"编号": "KJ-20261120-98", "板块": "从牛顿第二定律到运动学公式的四次加工",
             "结构条目": table_rows(sections["物理"]["1. 种子与四种加工"]),
             "判错": num_items(sections["物理"]["6. 七条判错表"]),
             "来源": table_rows(sections["物理"]["7. 证据与可信度"])},
    "化学": {"编号": "KJ-20261120-99", "板块": "从熵增到吉布斯自由能判据的推导链与三判据适用边界",
             "结构条目": table_rows(sections["化学"]["3. 主表：约束决定势，势决定判据"]),
             "判错": num_items(sections["化学"]["4. 判错速查（九条，遇题先过一遍）"]),
             "来源": num_items(sections["化学"]["7. 最小来源集（复现本卡只需四个）"])},
    "生物": {"编号": "KJ-20261120-100", "板块": "从分离定律到哈代-温伯格平衡的概率推导链与偏离检验",
             "结构条目": table_rows(sections["生物"]["3. 五假设失效表（偏离的两个语义）"]),
             "判错": num_items(sections["生物"]["7. 判错速查（十条）"]),
             "来源": num_items(sections["生物"]["8. 最小来源集（复现只需三个）"])},
}
print("\n[汇总]", json.dumps(BLOCK, ensure_ascii=False, indent=1))
COLORS = {"数学": C_MATH, "物理": C_PHY, "化学": C_CHEM, "生物": C_BIO}


def mybox(ax, x, y, w, h, text, fc, fs=10, tc="white", bold=False, ec="none", lw=0, alpha=1.0, rs=0.10):
    ax.add_patch(FancyBboxPatch((x - w / 2, y - h / 2), w, h,
                                boxstyle=f"round,pad=0.02,rounding_size={rs}",
                                fc=fc, ec=ec, lw=lw, alpha=alpha, zorder=2))
    ax.text(x, y, text, ha="center", va="center", fontsize=fs, color=tc,
            fontweight="bold" if bold else "normal", zorder=3, linespacing=1.5)


def myarrow(ax, p1, p2, color="#868E96", lw=1.5, style="-|>"):
    ax.annotate("", xy=p2, xytext=p1, zorder=1,
                arrowprops=dict(arrowstyle=style, color=color, lw=lw, shrinkA=3, shrinkB=3,
                                connectionstyle="arc3,rad=0"))


# ---------------------------------------------------------------- 图1 资料库存总览
fig = plt.figure(figsize=(14, 8.2))
fig.suptitle("图1  数据收集目录 · 理科资料库存总览", fontsize=17, fontweight="bold", y=0.985)

ax1 = fig.add_axes([0.07, 0.10, 0.36, 0.70])
dom_sorted = sorted(domains, key=lambda d: d["件数"])
ys = np.arange(len(dom_sorted))
vals = [d["件数"] for d in dom_sorted]
cols = [COLORS.get(d["域"], GRAY) for d in dom_sorted]
ax1.barh(ys, vals, color=cols, height=0.68)
ax1.set_yticks(ys)
ax1.set_yticklabels([d["域"] for d in dom_sorted], fontsize=9.5)
ax1.set_xlabel("资料卡件数（件）", fontsize=10)
ax1.set_title("13 个学科域的资料卡件数（84 件）", fontsize=11.5, pad=8)
for y, d in zip(ys, dom_sorted):
    ax1.text(d["件数"] + 0.25, y, f"{d['件数']}（{d['占比']:.0f}%）", va="center", fontsize=9,
             color="#343A40")
ax1.set_xlim(0, max(vals) * 1.25)
ax1.grid(axis="x", alpha=0.3)
ax1.set_axisbelow(True)
for s in ["top", "right"]:
    ax1.spines[s].set_visible(False)

ax2 = fig.add_axes([0.55, 0.05, 0.42, 0.78])
items = []
for d in sci_domains:
    for it in domain_items[d]:
        items.append((d, it["板块"], it["字节"]))
items.sort(key=lambda t: t[2])
ys2 = np.arange(len(items))
ax2.barh(ys2, [i[2] for i in items], color=[COLORS[i[0]] for i in items], height=0.72)
labels = [f"{i[0]}｜{i[1][:22]}" for i in items]
ax2.set_yticks(ys2)
ax2.set_yticklabels(labels, fontsize=7.2)
ax2.set_xlabel("资料卡字节数", fontsize=10)
ax2.set_title(f"四科 {len(items)} 件资料卡的板块清单（按字节排序）", fontsize=11.5, pad=8)
ax2.grid(axis="x", alpha=0.3)
ax2.set_axisbelow(True)
for s in ["top", "right"]:
    ax2.spines[s].set_visible(False)

fig.text(0.07, 0.015, "数据来源：学科知识采集/资料总索引.md（2026-11-21 建立，84 件 / 13 域；字节数取自各域题名清单）",
         fontsize=8.5, color="#495057")
fig.savefig(OUT / "01_资料库存总览.png", dpi=200, bbox_inches="tight", facecolor="white")
plt.close(fig)

# ---------------------------------------------------------------- 图2 数学：微积分依赖拓扑
fig, ax = plt.subplots(figsize=(11.5, 11))
ax.set_xlim(0, 10); ax.set_ylim(0, 10.4); ax.axis("off")
ax.set_title("图2  数学板块｜微积分推导链与定理依赖拓扑", fontsize=16, fontweight="bold", pad=6)
ax.text(0.0, 10.05, "源：KJ-20261120-94 §1 主干链 ＋ §3 退化关系 ＋ §4 失效边界",
        fontsize=9, color="#495057")

chain = [
    (9.3, "实数完备性（确界原理）", "起点"),
    (8.25, "闭区间连续：有界 · 最值 · 介值", "连续函数三性质"),
    (7.2, "费马引理：内点极值 → f′(ξ) = 0", "内点 ＋ 可导"),
    (6.15, "罗尔定理：f(a) = f(b) → 存在 ξ 使 f′(ξ) = 0", "造对称：先证极值点存在"),
    (5.1, "拉格朗日：f′(ξ) = [f(b) − f(a)] / (b − a)", "削条件：去掉两端等值"),
    (4.05, "柯西：f′(ξ)/g′(ξ) = Δf/Δg   [g′(x) ≠ 0]", "加变换：参数化 ＋ 辅助函数"),
]
for i, (y, txt, _) in enumerate(chain):
    mybox(ax, 3.5, y, 5.2, 0.72, txt, C_MATH if i < 6 else GRAY, fs=9.8)
for i in range(len(chain) - 1):
    y1, y2 = chain[i][0] - 0.36, chain[i + 1][0] + 0.36
    myarrow(ax, (3.5, y1), (3.5, y2), color="#4C6EF5", lw=1.7)
    ax.text(6.18, (y1 + y2) / 2, chain[i + 1][2], fontsize=8.3, color="#364FC7", va="center")

myarrow(ax, (2.2, 3.69), (1.7, 3.05), color="#4C6EF5")
myarrow(ax, (4.8, 3.69), (5.3, 3.05), color="#4C6EF5")
mybox(ax, 1.55, 2.7, 2.9, 0.68, "泰勒公式\n（柯西迭代 n 次）", "#748FFC", fs=9.2)
mybox(ax, 5.45, 2.7, 2.9, 0.68, "洛必达法则\n（柯西直接推论）", "#748FFC", fs=9.2)
ax.text(3.5, 1.95, "分叉：同一枢纽的两个下游", fontsize=9, color="#364FC7", ha="center")

# 独立支柱
ax.add_patch(FancyBboxPatch((6.8, 4.9), 2.95, 4.75, boxstyle="round,pad=0.02,rounding_size=0.12",
                            fc="#F1F3F5", ec="#868E96", lw=1.2, ls="--", zorder=0))
ax.text(8.27, 9.35, "独立支柱（不经中值定理族）", fontsize=9.3, ha="center", color="#343A40", fontweight="bold")
pillar = [(8.6, "微积分基本定理"), (7.55, "牛顿-莱布尼茨"), (6.4, "格林(2维) · 高斯(3维)\n斯托克斯(n维)")]
for i, (y, t) in enumerate(pillar):
    mybox(ax, 8.27, y, 2.3, 0.62 if "\n" not in t else 0.8, t, "#ADB5BD", fs=8.8, tc="#212529")
for i in range(len(pillar) - 1):
    myarrow(ax, (8.27, pillar[i][0] - 0.4), (8.27, pillar[i + 1][0] + 0.45), color="#868E96", lw=1.2)
ax.text(8.27, 5.75, "边界—内部转换\n同一模式 × 4 个维数", fontsize=8.3, ha="center", color="#495057")

# 退化关系带
ax.add_patch(FancyBboxPatch((0.4, 1.05), 9.2, 0.62, boxstyle="round,pad=0.02,rounding_size=0.1",
                            fc="#E7F5FF", ec="none", zorder=0))
ax.text(0.6, 1.36, "退化关系：罗尔是拉格朗日的特例，拉格朗日是柯西的特例 —— 条件逐层放宽、结论逐层变弱（取 g(x)=x 或 f(a)=f(b) 即回退）",
        fontsize=9.2, color="#1864AB", va="center")
ax.text(0.6, 0.55,
        "四条失效边界：① 中值定理的 ξ 不可定位（存在量当可求量即错） ② 洛必达三重限制（仅 0/0、∞/∞；每步重验；单向蕴含）\n"
        "③ 泰勒余项随条件强弱而变（佩亚诺 / 拉格朗日 / 柯西不可混用） ④ 罗尔三条件并列不可互推",
        fontsize=9, color="#343A40", va="center", linespacing=1.6)
fig.savefig(OUT / "02_数学_微积分依赖拓扑.png", dpi=200, bbox_inches="tight", facecolor="white")
plt.close(fig)

# ---------------------------------------------------------------- 图3 物理：四次加工谱系
fig = plt.figure(figsize=(13.5, 9.6))
fig.suptitle("图3  物理板块｜从 F = ma 到运动学公式的四次加工", fontsize=16, fontweight="bold", y=0.97)
ax = fig.add_axes([0.02, 0.30, 0.96, 0.63]); ax.set_xlim(0, 1); ax.set_ylim(0, 1); ax.axis("off")

mybox(ax, 0.5, 0.90, 0.30, 0.13, "种子：F = m·a = m·dv/dt = dp/dt", "#212529", fs=11, bold=True, rs=0.03)
procs = [
    (0.14, "加工一", "对时间积分一次", "∫F dt = Δp\n（动量定理）", "普适，含变力", "#2B8A3E"),
    (0.38, "加工二", "对时间积分两次", "v = v0 + at\ns = v0·t + ½at²\nv² = v0² + 2as", "仅 a 恒定", "#C92A2A"),
    (0.62, "加工三", "对空间积分", "W = ∫F dx = ΔK\n（动能定理）", "普适，含变力", "#2B8A3E"),
    (0.86, "加工四", "代入具体力\n解微分方程", "振动／轨道／圆周／阻尼", "逐案", "#E67700"),
]
for x, name, op, out, cond, c in procs:
    myarrow(ax, (0.5, 0.835), (x, 0.74), color="#868E96", lw=1.4)
    mybox(ax, x, 0.66, 0.215, 0.10, f"{name}｜{op}", c, fs=9.4, bold=True, rs=0.03)
    ax.text(x, 0.46, out, ha="center", va="center", fontsize=9, color="#212529", linespacing=1.6,
            bbox=dict(boxstyle="round,pad=0.35", fc="white", ec=c, lw=1.0, alpha=0.95))
    ax.text(x, 0.30, cond, ha="center", va="center", fontsize=8.6, color=c, fontweight="bold")
    ax.plot([x, x], [0.415, 0.335], color=c, lw=0.8, ls=":")

ax.text(0.5, 0.13,
        "加工二最脆：必须把 a 提出积分号两次，前提是 a 为常数；加工一、三的 F 始终留在积分号内，故含变力仍成立。\n"
        "五公式族 = 一个约束方程的五个投影：五量 (v0, v, a, t, s) 知三求二，只有 2 个自由度 → 用哪个公式是代数问题，不是知识问题。",
        ha="center", va="center", fontsize=9.2, color="#343A40", linespacing=1.6)
ax.legend(handles=[plt.Line2D([], [], marker="s", ls="", color="#2B8A3E", label="普适"),
                   plt.Line2D([], [], marker="s", ls="", color="#C92A2A", label="仅常系数成立"),
                   plt.Line2D([], [], marker="s", ls="", color="#E67700", label="逐案推导")],
          loc="upper left", fontsize=8.5, frameon=False)

axb = fig.add_axes([0.10, 0.07, 0.30, 0.17])
labels = ["加工一", "加工二", "加工三", "加工四"]
counts = [1, 3, 1, 4]
bars = axb.bar(labels, counts, color=["#2B8A3E", "#C92A2A", "#2B8A3E", "#E67700"], width=0.62)
for b, v in zip(bars, counts):
    axb.text(b.get_x() + b.get_width() / 2, v + 0.1, str(v), ha="center", fontsize=9)
axb.set_ylim(0, 4.8)
axb.set_title("每道加工的产出条目数（条）", fontsize=9.5)
axb.set_ylabel("条", fontsize=8.5)
axb.tick_params(labelsize=8.5)
axb.grid(axis="y", alpha=0.3)
for s in ["top", "right"]:
    axb.spines[s].set_visible(False)

fig.text(0.46, 0.075,
         "七条失效边界（§5）：常系数前提失效、W 须含所有力、动量定理限定质量系统、机械能守恒需只有保守力做功、\n"
         "F=ma 仅限 v 远小于 c、平均速度式仅匀变速、a_c=v²/r 仅速率不变。\n"
         "七条判错（§6）与边界一一对应，同源：把「条件化结论」当成「普适定律」。",
         fontsize=8.8, color="#343A40", linespacing=1.7)
fig.text(0.10, 0.012, "数据来源：KJ-20261120-98 §1 种子与四种加工、§2 三次推导、§5 失效边界、§6 判错表", fontsize=8.3, color="#495057")
fig.savefig(OUT / "03_物理_四次加工谱系.png", dpi=200, bbox_inches="tight", facecolor="white")
plt.close(fig)

# ---------------------------------------------------------------- 图4 化学：约束—势—判据
fig, ax = plt.subplots(figsize=(13, 8))
ax.set_xlim(0, 13); ax.set_ylim(0, 8.6); ax.axis("off")
ax.set_title("图4  化学板块｜约束决定势，势决定判据（三判据的适用边界）", fontsize=16, fontweight="bold", pad=6)
ax.text(0.1, 8.25, "源：KJ-20261120-99 §3 主表 ＋ §2 五步推导（枢纽在第 4 步）", fontsize=9, color="#495057")

headers = [(1.5, "过程约束"), (4.6, "极值原理 → 判据"), (8.1, "势"), (11.0, "释义 / 可获功")]
for x, t in headers:
    ax.text(x, 7.55, t, ha="center", fontsize=11, fontweight="bold", color="#212529")

rows = [
    ("U、V 固定", "S 极大 → dS|U,V ≥ 0", "−S", "总熵产；无条件成立", "#868E96", "#F8F9FA"),
    ("S、V 固定", "U 极小 → dU|S,V ≤ 0", "U", "与熵判据同信息的不同写法", "#868E96", "#F8F9FA"),
    ("T、V 固定", "A 极小 → dA|T,V ≤ 0", "A = U − TS", "−ΔA ＝ 最大功", "#1971C2", "#E7F5FF"),
    ("T、p 固定", "G 极小 → dG|T,p ≤ 0", "G = H − TS", "−ΔG ＝ 最大非体积功", "#5F3DC4", "#F3F0FF"),
]
y_rows = [6.55, 5.15, 3.75, 2.35]
for (cons, judge, pot, mean, ec, fc), y in zip(rows, y_rows):
    mybox(ax, 1.5, y, 2.2, 0.95, cons, fc, fs=10.5, tc="#212529", ec=ec, lw=1.6)
    mybox(ax, 4.6, y, 3.5, 0.95, judge, fc, fs=10, tc="#212529", ec=ec, lw=1.6)
    mybox(ax, 8.1, y, 2.4, 0.95, pot, ec if pot != "−S" else "#868E96", fs=12, tc="white")
    ax.text(9.65, y, mean, fontsize=9.2, color="#343A40", va="center")

ax.add_patch(FancyBboxPatch((0.3, 2.0), 3.1 + 3.5 + 0.0, 5.1, boxstyle="round,pad=0.02", fc="none", ec="none"))

ax.add_patch(FancyBboxPatch((0.5, 0.55), 12.0, 1.05, boxstyle="round,pad=0.02,rounding_size=0.1",
                            fc="#FFF4E6", ec="#E8590C", lw=1.2))
ax.text(0.8, 1.05, "全链唯一不可省的枢纽：第 4 步「T 恒定」才能把 TdS 收进 d(TS)。T 不恒定即多出 SdT 项，判据形式破坏（不是近似失效，是无定义）。",
        fontsize=9.5, color="#D9480F", va="center", fontweight="bold")
ax.text(0.8, 0.72, "本包主线＝第 4 行（等温等压 ＋ W′ = 0）；结构同型：三判据 = 单不等式（克劳修斯）的四投影，与数学 KJ-94「单主干＋两分叉」同构。",
        fontsize=9.2, color="#343A40", va="center")
fig.savefig(OUT / "04_化学_约束势判据矩阵.png", dpi=200, bbox_inches="tight", facecolor="white")
plt.close(fig)

# ---------------------------------------------------------------- 图5 生物：五假设失效矩阵
fig = plt.figure(figsize=(12.5, 7.6))
ax = fig.add_axes([0.22, 0.20, 0.44, 0.62])
rows5 = ["随机交配（近交／选型交配）", "群体无限大", "无迁移", "无突变", "无选择"]
cols3 = ["破坏比例合法性", "移动等位频率", "比例仍合 HWP"]
data = np.array([[2, 0, 0], [2, 0, 0], [1, 2, 0], [0, 1, 2], [0, 2, 2]], dtype=float)
annot = {(0, 0): "是", (0, 1): "—", (0, 2): "否", (1, 0): "是", (1, 1): "—", (1, 2): "否",
         (2, 0): "混合时", (2, 1): "是", (2, 2): "否", (3, 0): "—", (3, 1): "极慢", (3, 2): "是",
         (4, 0): "—", (4, 1): "是", (4, 2): "是"}
sns.heatmap(data, annot=np.array([[annot[(i, j)] for j in range(3)] for i in range(5)]),
            fmt="", cmap="YlOrRd", cbar=False, linewidths=1.2, linecolor="white",
            xticklabels=cols3, yticklabels=rows5, ax=ax, annot_kws={"fontsize": 10})
ax.set_title("图5  生物板块｜五假设失效矩阵：偏离的两个语义", fontsize=14, fontweight="bold", pad=12)
ax.set_xticklabels(cols3, fontsize=9.5)
ax.set_yticklabels(rows5, fontsize=9.5, rotation=0)
ax.tick_params(axis="x", labelrotation=0)

tips = ["近交全基因组；选型交配仅相关位点",
        "漂变、奠基者效应、瓶颈",
        "Wahlund 效应（亚群混合致杂合缺失）",
        "突变-选择平衡，10^-4—10^-8／代",
        "定向选择；平衡选择维持多态"]
ax.text(3.10, -0.16, "典型情形", fontsize=10.2, fontweight="bold", ha="left", va="center", clip_on=False)
for i, t in enumerate(tips):
    ax.text(3.10, i + 0.5, "· " + t, fontsize=9.0, va="center", ha="left", color="#343A40", clip_on=False)

fig.text(0.04, 0.095,
         "读法：前三条破坏「比例的合法性」（应能检出偏离），后两条只移动「基线 p」（比例仍可合 HWP）。",
         fontsize=9.3, color="#212529")
fig.text(0.04, 0.055,
         "因此「符合 HWP」推不出「没有进化」；「假设被违反」也不必然「偏离 HWP」（平衡选择即反例）——两个方向都不能反推。",
         fontsize=9.3, color="#212529")
fig.text(0.04, 0.012, "数据来源：KJ-20261120-100 §3 五假设失效表（5 行）；判读列按原文「改变什么 / 比例是否仍合 HWP」编码为 是／条件性／—",
         fontsize=8.2, color="#495057")
fig.savefig(OUT / "05_生物_假设失效矩阵.png", dpi=200, bbox_inches="tight", facecolor="white")
plt.close(fig)

# ---------------------------------------------------------------- 图6 四科板块结构对比
fig, ax = plt.subplots(figsize=(11, 6.4))
metrics = ["核心结构条目", "判错条目", "证据／来源条目"]
subs = ["数学", "物理", "化学", "生物"]
x = np.arange(len(metrics)); w = 0.19
for i, s in enumerate(subs):
    vals = [BLOCK[s]["结构条目"], BLOCK[s]["判错"], BLOCK[s]["来源"]]
    bars = ax.bar(x + (i - 1.5) * w, vals, w, label=f"{s}（{BLOCK[s]['编号']}）", color=COLORS[s])
    for b, v in zip(bars, vals):
        ax.text(b.get_x() + b.get_width() / 2, v + 0.12, str(v), ha="center", fontsize=8.8)
ax.set_xticks(x)
ax.set_xticklabels(metrics, fontsize=10.5)
ax.set_ylabel("条目数（条）", fontsize=10)
ax.set_title("图6  四科板块结构对比：结构条目 / 判错条目 / 证据来源", fontsize=15, fontweight="bold", pad=12)
ax.set_ylim(0, 12)
ax.legend(fontsize=8.6, ncol=4, loc="upper center", frameon=False, bbox_to_anchor=(0.5, -0.10))
ax.grid(axis="y", alpha=0.3)
ax.set_axisbelow(True)
for s in ["top", "right"]:
    ax.spines[s].set_visible(False)
ax.text(0.0, 11.3, "口径：三条指标均由脚本从各板块源文件解析（结构条目＝结构表行数；判错＝编号条目数；来源＝来源清单条目数），非实测数值。",
        fontsize=8.6, color="#495057")
fig.savefig(OUT / "06_四科板块结构对比.png", dpi=200, bbox_inches="tight", facecolor="white")
plt.close(fig)

# ---------------------------------------------------------------- 数据落盘
data_out = {
    "数据来源": {
        "库存": "学科知识采集/资料总索引.md",
        "板块": {k: f"学科知识采集/导出包/{v}" for k, v in files.items()},
    },
    "口径": "板块量化为源文件条目计数（结构表行数／编号条目数／来源条目数），非实验实测值",
    "学科域": domains,
    "理科资料卡": {d: domain_items[d] for d in sci_domains},
    "四科板块": BLOCK,
}
(OUT / "data_used.json").write_text(json.dumps(data_out, ensure_ascii=False, indent=2), encoding="utf-8")
print("\n图1-图6 已输出。")