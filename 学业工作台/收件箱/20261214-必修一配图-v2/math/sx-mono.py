import os
import sys

import matplotlib.pyplot as plt
import numpy as np
from sympy import Rational, Symbol, diff, solve, symbols

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _common import COLORS, FIGSIZE, save, setup_fonts, style_axes

setup_fonts()

x = Symbol("x")
f = x ** 3 - 3 * x
fp = diff(f, x)
crit = sorted(float(v) for v in solve(fp, x))
x_left, x_right = crit
f_left = float(f.subs(x, x_left))
f_right = float(f.subs(x, x_right))

fig, ax = plt.subplots(figsize=FIGSIZE)
style_axes(ax)
ax.set_xlim(-3, 3)
ax.set_ylim(-4, 4)

xs = np.linspace(-3, 3, 300)
ys = xs ** 3 - 3 * xs
ax.plot(xs, ys, color=COLORS["main"], linewidth=2.2, label="f(x) = x^3 - 3x")

ax.scatter([x_left, x_right], [f_left, f_right], color=COLORS["aux"], zorder=5)
ax.annotate(f"极大值点 ({x_left:.0f}, {f_left:.0f})", xy=(x_left, f_left),
            xytext=(-2.8, 3.1), color=COLORS["body"], fontsize=12,
            arrowprops=dict(arrowstyle="->", color=COLORS["sub"]))
ax.annotate(f"极小值点 ({x_right:.0f}, {f_right:.0f})", xy=(x_right, f_right),
            xytext=(1.1, -3.2), color=COLORS["body"], fontsize=12,
            arrowprops=dict(arrowstyle="->", color=COLORS["sub"]))

ax.text(-2.9, -3.4, "单调递增：(−∞, −1]", color=COLORS["body"], fontsize=12)
ax.text(-0.6, 2.4, "单调递减：[−1, 1]", color=COLORS["body"], fontsize=12)
ax.text(1.2, 3.1, "单调递增：[1, +∞)", color=COLORS["body"], fontsize=12)
ax.legend(loc="lower right", fontsize=12, frameon=False)

base = os.path.dirname(os.path.abspath(__file__))
save(fig, os.path.join(base, "sx-mono.svg"), os.path.join(base, "preview", "sx-mono.png"),
     "单调性", "f(x)=x^3-3x 的导数零点在 ±1，两侧递增、中间递减。")
