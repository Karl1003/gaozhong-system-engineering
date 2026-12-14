import os
import sys

import matplotlib.pyplot as plt
import numpy as np
from sympy import Symbol, sqrt, symbols

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _common import COLORS, FIGSIZE, save, setup_fonts, style_axes

setup_fonts()

# 椭圆 x²/a² + y²/b² = 1
ae, be = 3, 2
ce = float(sqrt(ae ** 2 - be ** 2))
# 双曲线 x²/a² − y²/b² = 1
ah, bh = 2, 1
ch = float(sqrt(ah ** 2 + bh ** 2))
# 抛物线 y² = 4px，取 p = 1
p = 1
focus_p = p

fig, axes = plt.subplots(1, 3, figsize=FIGSIZE)
for ax in axes:
    style_axes(ax)
    ax.set_aspect("equal")

# 椭圆
ax = axes[0]
t = np.linspace(0, 2 * np.pi, 300)
ax.plot(ae * np.cos(t), be * np.sin(t), color=COLORS["main"], linewidth=2)
ax.scatter([-ce, ce], [0, 0], color=COLORS["aux"], zorder=5)
ax.text(-ce, -0.55, f"F1(-{ce:.2f}, 0)", color=COLORS["body"], fontsize=12, ha="center")
ax.text(ce, -0.55, f"F2({ce:.2f}, 0)", color=COLORS["body"], fontsize=12, ha="center")
ax.set_title(f"椭圆 a={ae}, b={be}, c={ce:.2f}", color=COLORS["body"], fontsize=12)
ax.set_xlim(-4, 4)
ax.set_ylim(-3, 3)

# 双曲线
ax = axes[1]
u = np.linspace(-1.5, 1.5, 200)
ax.plot(ah * np.cosh(u), bh * np.sinh(u), color=COLORS["main"], linewidth=2)
ax.plot(-ah * np.cosh(u), bh * np.sinh(u), color=COLORS["main"], linewidth=2)
ax.scatter([-ch, ch], [0, 0], color=COLORS["aux"], zorder=5)
ax.text(-ch, -0.55, f"F1(-{ch:.2f}, 0)", color=COLORS["body"], fontsize=12, ha="center")
ax.text(ch, -0.55, f"F2({ch:.2f}, 0)", color=COLORS["body"], fontsize=12, ha="center")
ax.set_title(f"双曲线 a={ah}, b={bh}, c={ch:.2f}", color=COLORS["body"], fontsize=12)
ax.set_xlim(-3.5, 3.5)
ax.set_ylim(-2.5, 2.5)

# 抛物线 y² = 4x
ax = axes[2]
v = np.linspace(-2, 2, 200)
ax.plot(v ** 2, 2 * v, color=COLORS["main"], linewidth=2)
ax.scatter([focus_p], [0], color=COLORS["aux"], zorder=5)
ax.text(focus_p + 0.1, 0.2, f"焦点 ({focus_p}, 0)", color=COLORS["body"], fontsize=12)
ax.axvline(-p, color=COLORS["sub"], linestyle="--", linewidth=1.2)
ax.text(-p - 0.05, 1.6, "准线 x=-1", color=COLORS["sub"], fontsize=12, ha="right")
ax.set_title("抛物线 y^2 = 4x", color=COLORS["body"], fontsize=12)
ax.set_xlim(-1.5, 4.5)
ax.set_ylim(-2.5, 2.5)

base = os.path.dirname(os.path.abspath(__file__))
save(fig, os.path.join(base, "sx-conic.svg"), os.path.join(base, "preview", "sx-conic.png"),
     "圆锥曲线", "椭圆、双曲线、抛物线并列，标出 a、b、c 与焦点位置。")
