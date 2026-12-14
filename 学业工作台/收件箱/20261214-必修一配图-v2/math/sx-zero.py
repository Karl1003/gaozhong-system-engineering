import os
import sys

import matplotlib.pyplot as plt
import numpy as np
from sympy import Rational, S, Symbol, diff, solve, sqrt, symbols

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _common import COLORS, FIGSIZE, save, setup_fonts, style_axes

setup_fonts()

x = Symbol("x")
f = x ** 2 - 2
root = float(sqrt(2))

a, b = S(1), S(2)
steps = []
for _ in range(5):
    m = (a + b) / 2
    fm = f.subs(x, m)
    steps.append((float(m), float(fm)))
    if fm < 0:
        a = m
    else:
        b = m

fig, ax = plt.subplots(figsize=FIGSIZE)
style_axes(ax)
ax.set_xlim(0.5, 2.5)
ax.set_ylim(-1.5, 3)

xs = np.linspace(0.5, 2.5, 300)
ax.plot(xs, xs ** 2 - 2, color=COLORS["main"], linewidth=2.2, label="f(x) = x^2 - 2")
ax.axhline(0, color=COLORS["grid"], linewidth=1)

ax.scatter([root], [0], color=COLORS["aux"], zorder=5)
ax.annotate(f"零点 x = sqrt(2) ≈ {root:.4f}", xy=(root, 0), xytext=(1.55, 1.6),
            color=COLORS["body"], fontsize=12,
            arrowprops=dict(arrowstyle="->", color=COLORS["sub"]))

zero_labels = [(1.55, 0.55), (0.82, -0.78), (1.02, 0.18)]
for i, ((m, fm), (lx, ly)) in enumerate(zip(steps[:3], zero_labels)):
    ax.scatter([m], [fm], color=COLORS["sub"], zorder=4)
    ax.text(lx, ly, f"m{i+1}={m:.3f}", color=COLORS["sub"], fontsize=12)

ax.text(0.6, -1.1, "二分法：每次取区间中点，按 f(a)·f(b)<0 保留含零点的半区间",
        color=COLORS["body"], fontsize=12)
ax.legend(loc="upper left", fontsize=12, frameon=False)

base = os.path.dirname(os.path.abspath(__file__))
save(fig, os.path.join(base, "sx-zero.svg"), os.path.join(base, "preview", "sx-zero.png"),
     "函数零点与二分法", "f(x)=x^2-2 的零点为 sqrt(2)，二分法逐次取中点逼近该零点。")
