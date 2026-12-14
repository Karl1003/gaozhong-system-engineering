import os
import sys

import matplotlib.pyplot as plt
import numpy as np
from sympy import Rational, Symbol, sqrt, symbols

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _common import COLORS, FIGSIZE, save, setup_fonts, style_axes

setup_fonts()

x = Symbol("x")
funcs = [
    ("y = x", x, lambda t: t, COLORS["main"]),
    ("y = x^2", x ** 2, lambda t: t ** 2, COLORS["aux"]),
    ("y = x^3", x ** 3, lambda t: np.clip(t ** 3, 0, 4.5), COLORS["sub"]),
    ("y = sqrt(x)", sqrt(x), lambda t: np.sqrt(t), COLORS["main"]),
    ("y = 1/x", 1 / x, lambda t: np.clip(1 / t, 0, 4.5), COLORS["aux"]),
]
sample = 4
values = {name: float(expr.subs(x, sample)) for name, expr, _, _ in funcs}

fig, ax = plt.subplots(figsize=FIGSIZE)
style_axes(ax)
ax.set_xlim(0, 4.5)
ax.set_ylim(0, 4.5)

xs = np.linspace(0.05, 4.5, 300)
for name, _, numpy_fn, color in funcs:
    ax.plot(xs, numpy_fn(xs), color=color, linewidth=2, label=name)

ax.scatter([sample], [values["y = x"]], color=COLORS["body"], zorder=5)
ax.text(2.6, 3.7, f"x=4 处 y=x 取值 {values['y = x']:g}",
        color=COLORS["body"], fontsize=12)
ax.legend(loc="upper left", fontsize=12, frameon=False)

base = os.path.dirname(os.path.abspath(__file__))
save(fig, os.path.join(base, "sx-power.svg"), os.path.join(base, "preview", "sx-power.png"),
     "幂函数", "五种常见幂函数 y=x、x^2、x^3、sqrt(x)、1/x 在第一象限的图象对比。")
