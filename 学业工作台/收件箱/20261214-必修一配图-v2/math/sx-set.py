import os
import sys

import matplotlib.pyplot as plt
from matplotlib.patches import Circle
from sympy import Circle as SymCircle, N, Point, acos, sqrt

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _common import COLORS, FIGSIZE, save, setup_fonts, style_axes

setup_fonts()

R = 0.9
r = 1.4
c1 = SymCircle(Point(-R, 0), r)
c2 = SymCircle(Point(R, 0), r)
cross = c1.intersection(c2)
chord_x = float(cross[0].x)

d = 2 * R
lens = 2 * r ** 2 * acos(d / (2 * r)) - (d / 2) * sqrt(4 * r ** 2 - d ** 2)
lens_area = float(N(lens))

fig, ax = plt.subplots(figsize=FIGSIZE)
style_axes(ax, grid=False)
ax.set_aspect("equal")
ax.set_xlim(-2.8, 2.8)
ax.set_ylim(-1.9, 1.9)
ax.axis("off")

ax.add_patch(Circle((-R, 0), r, facecolor=COLORS["main"], alpha=0.18,
                    edgecolor=COLORS["main"], linewidth=2))
ax.add_patch(Circle((R, 0), r, facecolor=COLORS["aux"], alpha=0.16,
                    edgecolor=COLORS["aux"], linewidth=2))

ax.text(-1.55, 0.75, "集合 A = {1, 2, 3}", color=COLORS["body"], fontsize=12)
ax.text(0.35, 0.75, "集合 B = {3, 4, 5}", color=COLORS["body"], fontsize=12)
ax.text(-1.75, -0.35, "A 独有 {1, 2}", color=COLORS["sub"], fontsize=12)
ax.text(1.05, -0.35, "B 独有 {4, 5}", color=COLORS["sub"], fontsize=12)
ax.text(chord_x, -0.35, "交集 {3}", color=COLORS["body"], fontsize=12,
        ha="center")
ax.text(0, -1.45, f"A∩B 区域面积 ≈ {lens_area:.3f}（两圆半径 {r}，圆心距 {d}）",
        color=COLORS["sub"], fontsize=12, ha="center")

base = os.path.dirname(os.path.abspath(__file__))
save(fig, os.path.join(base, "sx-set.svg"), os.path.join(base, "preview", "sx-set.png"),
     "集合与韦恩图", "两个相交圆表示集合 A 与 B，重叠部分即交集 A∩B。")
