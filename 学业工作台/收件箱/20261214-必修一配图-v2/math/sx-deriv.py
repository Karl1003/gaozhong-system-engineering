import os
import sys

import matplotlib.pyplot as plt
import numpy as np
from sympy import Rational, Symbol, diff, simplify, symbols

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _common import COLORS, FIGSIZE, save, setup_fonts, style_axes

setup_fonts()

x = Symbol("x")
f = x ** 2
fp = diff(f, x)
x0 = 1
f0 = float(f.subs(x, x0))
slope_tan = float(fp.subs(x, x0))

hs = [1, Rational(1, 2), Rational(1, 4)]
secant = []
for h in hs:
    slope = simplify((f.subs(x, x0 + h) - f0) / h)
    secant.append((float(h), float(slope)))

fig, ax = plt.subplots(figsize=FIGSIZE)
style_axes(ax)
ax.set_xlim(-0.5, 3)
ax.set_ylim(-1, 7)

xs = np.linspace(-0.5, 3, 300)
ax.plot(xs, xs ** 2, color=COLORS["main"], linewidth=2.2, label="f(x) = x^2")

label_pos = [(2.1, 4.4), (1.6, 2.7), (1.32, 1.85)]
for (h, slope), (lx, ly) in zip(secant, label_pos):
    y = f0 + slope * (xs - x0)
    ax.plot(xs, y, color=COLORS["sub"], linewidth=1.2, linestyle="--")
    ax.text(lx, ly, f"h={h:g} 斜率 {slope:g}",
            color=COLORS["sub"], fontsize=12)

tan_y = f0 + slope_tan * (xs - x0)
ax.plot(xs, tan_y, color=COLORS["aux"], linewidth=2.2, label="切线（h→0）")
ax.scatter([x0], [f0], color=COLORS["body"], zorder=5)
ax.text(x0 - 0.35, f0 + 0.3, f"({x0}, {f0})", color=COLORS["body"], fontsize=12)

ax.text(1.5, 6.4, f"导数 f'(1) = {slope_tan:g}，切线 y = 2x - 1",
        color=COLORS["body"], fontsize=12)
ax.legend(loc="upper left", fontsize=12, frameon=False)

base = os.path.dirname(os.path.abspath(__file__))
save(fig, os.path.join(base, "sx-deriv.svg"), os.path.join(base, "preview", "sx-deriv.png"),
     "导数与切线", "割线斜率随 h→0 逼近切线斜率，f(x)=x^2 在 x=1 处导数为 2。")
