import os
import sys

import matplotlib.pyplot as plt
from matplotlib.patches import Ellipse, FancyArrow
from sympy import Rational, Symbol, simplify, symbols

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _common import COLORS, FIGSIZE, save, setup_fonts, style_axes

setup_fonts()

x = Symbol("x")
f = x ** 2 + 1
xs = [Rational(0), Rational(1), Rational(2)]
ys = [simplify(f.subs(x, v)) for v in xs]

fig, ax = plt.subplots(figsize=FIGSIZE)
style_axes(ax, grid=False)
ax.set_xlim(-3.2, 3.2)
ax.set_ylim(-2.2, 2.2)
ax.axis("off")

ax.add_patch(Ellipse((-1.8, 0), 1.7, 3.4, facecolor=COLORS["main"], alpha=0.12,
                     edgecolor=COLORS["main"], linewidth=2))
ax.add_patch(Ellipse((1.8, 0), 1.7, 3.4, facecolor=COLORS["aux"], alpha=0.12,
                     edgecolor=COLORS["aux"], linewidth=2))
ax.text(-1.8, 1.6, "定义域 X", color=COLORS["body"], fontsize=12, ha="center")
ax.text(1.8, 1.6, "值域 Y", color=COLORS["body"], fontsize=12, ha="center")

left_y = [1.0, 0.0, -1.0]
right_y = [1.0, 0.35, -1.0]
for xv, yv, ly, ry in zip(xs, ys, left_y, right_y):
    ax.text(-1.95, ly, f"x = {xv}", color=COLORS["body"], fontsize=12, ha="right")
    ax.text(1.95, ry, f"f({xv}) = {yv}", color=COLORS["body"],
            fontsize=12, ha="left")
    ax.add_patch(FancyArrow(-1.1, ly, 2.0, ry - ly, width=0.015,
                            head_width=0.08, length_includes_head=True,
                            color=COLORS["sub"]))

ax.text(0, -1.85, "函数 f：X → Y，每个 x 在 Y 中有唯一确定的 f(x) 与之对应",
        color=COLORS["sub"], fontsize=12, ha="center")

base = os.path.dirname(os.path.abspath(__file__))
save(fig, os.path.join(base, "sx-func.svg"), os.path.join(base, "preview", "sx-func.png"),
     "函数的概念", "从定义域 X 到值域 Y 的对应：每个自变量唯一确定一个函数值。")
