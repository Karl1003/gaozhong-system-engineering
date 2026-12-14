import os
import sys

import matplotlib.pyplot as plt
import numpy as np
from sympy import N, Symbol, cos, pi, sin, tan, symbols

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _common import COLORS, FIGSIZE, save, setup_fonts, style_axes

setup_fonts()

alpha = pi / 6
c = float(N(cos(alpha)))
s = float(N(sin(alpha)))
t = float(N(tan(alpha)))

fig, ax = plt.subplots(figsize=FIGSIZE)
style_axes(ax, grid=False)
ax.set_aspect("equal")
ax.set_xlim(-1.6, 1.8)
ax.set_ylim(-1.3, 1.5)

circle = plt.Circle((0, 0), 1, fill=False, edgecolor=COLORS["main"], linewidth=2)
ax.add_patch(circle)

ax.plot([0, c], [0, 0], color=COLORS["aux"], linewidth=2.4)
ax.plot([c, c], [0, s], color=COLORS["main"], linewidth=2.4)
ax.plot([0, c], [0, s], color=COLORS["body"], linewidth=1.6)
ax.plot([1, 1], [0, t], color=COLORS["aux"], linewidth=2.0)
ax.plot([0, 1], [0, 0], color=COLORS["grid"], linewidth=1)
ax.plot([0, 0], [-1, 1], color=COLORS["grid"], linewidth=1)

arc = np.linspace(0, float(alpha), 50)
ax.plot(0.22 * np.cos(arc), 0.22 * np.sin(arc), color=COLORS["sub"], linewidth=1.4)
ax.text(0.3, 0.1, "α = 30°", color=COLORS["body"], fontsize=12)

ax.scatter([c], [s], color=COLORS["body"], zorder=5)
ax.text(0.96, 0.58, "P", color=COLORS["body"], fontsize=12)
ax.text(c / 2, -0.16, f"cosα = {c:.3f}", color=COLORS["aux"], fontsize=12, ha="center")
ax.text(0.72, 0.28, f"sinα = {s:.3f}", color=COLORS["main"], fontsize=12, ha="right")
ax.text(1.1, 0.35, f"tanα = {t:.3f}", color=COLORS["aux"], fontsize=12)

base = os.path.dirname(os.path.abspath(__file__))
save(fig, os.path.join(base, "sx-trig-def.svg"), os.path.join(base, "preview", "sx-trig-def.png"),
     "三角函数定义", "单位圆上角 α 的终边交圆于 P，正弦、余弦、正切线段如图标注。")
