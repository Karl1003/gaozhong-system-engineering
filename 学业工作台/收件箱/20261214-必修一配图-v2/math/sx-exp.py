import os
import sys

import matplotlib.pyplot as plt
import numpy as np
from sympy import Rational, Symbol, evalf, symbols

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _common import COLORS, FIGSIZE, save, setup_fonts, style_axes

setup_fonts()

x = Symbol("x")
f = 2 ** x
pts = {v: f.subs(x, v).evalf() for v in [Rational(-1), 0, 1]}

fig, ax = plt.subplots(figsize=FIGSIZE)
style_axes(ax)
ax.set_xlim(-3, 3)
ax.set_ylim(-0.5, 5)

xs = np.linspace(-3, 3, 300)
ys = 2 ** xs
ax.plot(xs, ys, color=COLORS["main"], linewidth=2.2, label="y = 2^x")
ax.axhline(0, color=COLORS["aux"], linestyle="--", linewidth=1.4)
ax.text(1.6, 0.2, "渐近线 y = 0（x 轴）", color=COLORS["aux"], fontsize=12)

for xv, yv in pts.items():
    ax.scatter([float(xv)], [float(yv)], color=COLORS["aux"], zorder=5)
    ax.text(float(xv) + 0.08, float(yv) + 0.18,
            f"({float(xv):g}, {float(yv):.4g})",
            color=COLORS["body"], fontsize=12)

ax.text(-2.8, 4.2, "底数 2 > 1，在 R 上单调递增", color=COLORS["body"], fontsize=12)
ax.legend(loc="upper left", fontsize=12, frameon=False)

base = os.path.dirname(os.path.abspath(__file__))
save(fig, os.path.join(base, "sx-exp.svg"), os.path.join(base, "preview", "sx-exp.png"),
     "指数函数", "y=2^x 的图象过 (0,1)，以 x 轴为渐近线，在 R 上单调递增。")
