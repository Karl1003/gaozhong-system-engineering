import os
import sys

import matplotlib.pyplot as plt
import numpy as np
from sympy import Interval, Symbol, sqrt, symbols

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _common import COLORS, FIGSIZE, save, setup_fonts, style_axes

setup_fonts()

x = Symbol("x")
f = sqrt(x - 2) + 1
domain = Interval(2, float("inf"))
y = f.subs(x, 2)
y_min = float(y)

fig, ax = plt.subplots(figsize=FIGSIZE)
style_axes(ax)
ax.set_xlim(-1, 6)
ax.set_ylim(-1, 4)

xs = np.linspace(2, 6, 200)
ys = np.sqrt(xs - 2) + 1
ax.plot(xs, ys, color=COLORS["main"], linewidth=2.2, label="f(x) = sqrt(x-2) + 1")

ax.axvspan(2, 6, color=COLORS["main"], alpha=0.08)
ax.axhline(1, xmin=0, xmax=1, color=COLORS["aux"], linewidth=1.4, linestyle="--")
ax.scatter([2], [y_min], color=COLORS["aux"], zorder=5)
ax.text(2.1, 0.55, "端点 x = 2 可取", color=COLORS["aux"], fontsize=12)

ax.text(4.2, 1.35, "定义域：x ≥ 2", color=COLORS["body"], fontsize=12)
ax.text(0.15, 2.6, "值域：y ≥ 1", color=COLORS["body"], fontsize=12)
ax.text(2.1, y_min + 0.25, "(2, 1)", color=COLORS["body"], fontsize=12)
ax.legend(loc="upper left", fontsize=12, frameon=False)

base = os.path.dirname(os.path.abspath(__file__))
save(fig, os.path.join(base, "sx-domain.svg"), os.path.join(base, "preview", "sx-domain.png"),
     "定义域与值域", "f(x)=sqrt(x-2)+1 的定义域为 x≥2，值域为 y≥1，端点均可取。")
