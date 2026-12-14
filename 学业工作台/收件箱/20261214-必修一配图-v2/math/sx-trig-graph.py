import os
import sys

import matplotlib.pyplot as plt
import numpy as np
from sympy import Symbol, pi, sin, cos, symbols

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _common import COLORS, FIGSIZE, save, setup_fonts, style_axes

setup_fonts()

x = Symbol("x")
five = [0, pi / 2, pi, 3 * pi / 2, 2 * pi]
sin_vals = [float(sin(v)) for v in five]
cos_vals = [float(cos(v)) for v in five]

fig, ax = plt.subplots(figsize=FIGSIZE)
style_axes(ax)
ax.set_xlim(-0.3, float(2 * pi) + 0.3)
ax.set_ylim(-1.6, 1.6)

xs = np.linspace(0, 2 * np.pi, 300)
ax.plot(xs, np.sin(xs), color=COLORS["main"], linewidth=2.2, label="y = sin x")
ax.plot(xs, np.cos(xs), color=COLORS["aux"], linewidth=1.8, label="y = cos x")

ticks = list(five)
ax.set_xticks([float(t) for t in ticks])
ax.set_xticklabels(["0", "π/2", "π", "3π/2", "2π"])

for xv, yv in zip(five, sin_vals):
    ax.scatter([float(xv)], [yv], color=COLORS["body"], zorder=5)
    ax.text(float(xv), yv + 0.18, f"{yv:g}", color=COLORS["body"], fontsize=12, ha="center")

ax.text(0.3, 1.25, "五点法：五个关键点已标出",
        color=COLORS["body"], fontsize=12)
ax.legend(loc="lower left", fontsize=12, frameon=False)

base = os.path.dirname(os.path.abspath(__file__))
save(fig, os.path.join(base, "sx-trig-graph.svg"), os.path.join(base, "preview", "sx-trig-graph.png"),
     "正弦余弦图象与五点法", "在 [0,2π] 上画出正弦、余弦曲线，并标出正弦五个关键点。")
