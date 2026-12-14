import os
import sys

import matplotlib.pyplot as plt
import numpy as np
from sympy import Rational, Symbol, log, symbols

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _common import COLORS, FIGSIZE, save, setup_fonts, style_axes

setup_fonts()

x = Symbol("x")
g = log(x, 2)
pts = {v: g.subs(x, v).evalf() for v in [Rational(1), 2, 4]}

fig, ax = plt.subplots(figsize=FIGSIZE)
style_axes(ax)
ax.set_aspect("equal")
ax.set_xlim(-1, 5)
ax.set_ylim(-3, 3)

xs_inv = np.linspace(-1, 2.6, 200)
ax.plot(xs_inv, 2 ** xs_inv, color=COLORS["sub"], linewidth=1.4, linestyle=":")
xs = np.linspace(0.05, 5, 300)
ax.plot(xs, np.log2(xs), color=COLORS["main"], linewidth=2.2, label="y = log2 x")
ax.plot(xs, xs, color=COLORS["aux"], linestyle="--", linewidth=1.3)
ax.text(3.1, 3.35, "y = x（对称轴）", color=COLORS["aux"], fontsize=12)
ax.text(-0.9, 1.6, "y = 2^x（反函数）", color=COLORS["sub"], fontsize=12)

ax.axvline(0, color=COLORS["aux"], linestyle="--", linewidth=1.2)
for xv, yv in pts.items():
    ax.scatter([float(xv)], [float(yv)], color=COLORS["aux"], zorder=5)
    ax.text(float(xv) + 0.08, float(yv) - 0.3,
            f"({float(xv):g}, {float(yv):.4g})",
            color=COLORS["body"], fontsize=12)

ax.text(0.3, -2.4, "互为反函数，两图象关于 y = x 对称",
        color=COLORS["body"], fontsize=12)
ax.legend(loc="lower right", fontsize=12, frameon=False)

base = os.path.dirname(os.path.abspath(__file__))
save(fig, os.path.join(base, "sx-log.svg"), os.path.join(base, "preview", "sx-log.png"),
     "对数函数", "y=log2 x 与 y=2^x 互为反函数，两图象关于直线 y=x 对称。")
