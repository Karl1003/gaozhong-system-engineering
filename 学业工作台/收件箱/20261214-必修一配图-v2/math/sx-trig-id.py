import os
import sys

import matplotlib.pyplot as plt
import numpy as np
from sympy import N, Symbol, cos, pi, sin, simplify, symbols

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _common import COLORS, FIGSIZE, save, setup_fonts, style_axes

setup_fonts()

alpha = pi / 6
c = float(N(cos(alpha)))
s = float(N(sin(alpha)))
identity = simplify(sin(alpha) ** 2 + cos(alpha) ** 2)

fig, (ax1, ax2) = plt.subplots(1, 2, figsize=FIGSIZE)
for ax in (ax1, ax2):
    style_axes(ax, grid=False)
    ax.set_aspect("equal")
    ax.set_xlim(-0.3, 1.3)
    ax.set_ylim(-0.3, 1.1)

ax1.plot([0, c], [0, 0], color=COLORS["aux"], linewidth=2.4)
ax1.plot([c, c], [0, s], color=COLORS["main"], linewidth=2.4)
ax1.plot([0, c], [0, s], color=COLORS["body"], linewidth=1.8)
ax1.text(c / 2, -0.16, f"邻边 cosα = {c:.3f}", color=COLORS["aux"], fontsize=12, ha="center")
ax1.text(0.98, 0.28, f"对边 sinα = {s:.3f}", color=COLORS["main"], fontsize=12, ha="left")
ax1.text(0.18, 0.45, "斜边 1", color=COLORS["body"], fontsize=12, rotation=30)
ax1.set_title("直角三角形（斜边为 1）", color=COLORS["body"], fontsize=12)

circle = plt.Circle((0, 0), 1, fill=False, edgecolor=COLORS["main"], linewidth=2)
ax2.add_patch(circle)
ax2.plot([0, c], [0, 0], color=COLORS["aux"], linewidth=2.4)
ax2.plot([c, c], [0, s], color=COLORS["main"], linewidth=2.4)
ax2.plot([0, c], [0, s], color=COLORS["body"], linewidth=1.6)
ax2.set_title("单位圆对照", color=COLORS["body"], fontsize=12)

fig.text(0.5, 0.06, f"同角基本关系：sin^2 α + cos^2 α = 1（代入 α=30°，左边 = {identity}）",
         color=COLORS["body"], fontsize=12, ha="center")

base = os.path.dirname(os.path.abspath(__file__))
save(fig, os.path.join(base, "sx-trig-id.svg"), os.path.join(base, "preview", "sx-trig-id.png"),
     "同角三角函数基本关系", "由斜边为 1 的直角三角形得 sin^2 α+cos^2 α=1，并与单位圆对照。")
