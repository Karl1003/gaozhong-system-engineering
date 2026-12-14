import os
import sys

import matplotlib.pyplot as plt
import numpy as np
from sympy import Symbol, simplify, symbols

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _common import COLORS, FIGSIZE, save, setup_fonts, style_axes

setup_fonts()

x = Symbol("x")
even = x ** 2
odd = x ** 3
is_even = simplify(even.subs(x, -x) - even) == 0
is_odd = simplify(odd.subs(x, -x) + odd) == 0

fig, (ax1, ax2) = plt.subplots(1, 2, figsize=FIGSIZE)
for ax in (ax1, ax2):
    style_axes(ax)
    ax.set_aspect("equal")
    ax.set_xlim(-2.5, 2.5)
    ax.set_ylim(-3, 3)

xs = np.linspace(-2.5, 2.5, 200)
ax1.plot(xs, xs ** 2, color=COLORS["main"], linewidth=2.2)
ax1.axvline(0, color=COLORS["aux"], linestyle="--", linewidth=1.3)
ax1.set_title("偶函数 f(x)=x^2：关于 y 轴对称", color=COLORS["body"], fontsize=12)
ax1.text(-2.3, 2.4, "f(−x) = f(x)", color=COLORS["sub"], fontsize=12)

ax2.plot(xs, xs ** 3, color=COLORS["main"], linewidth=2.2)
ax2.axvline(0, color=COLORS["aux"], linestyle="--", linewidth=1.3)
ax2.axhline(0, color=COLORS["aux"], linestyle="--", linewidth=1.3)
ax2.set_title("奇函数 g(x)=x^3：关于原点对称", color=COLORS["body"], fontsize=12)
ax2.text(-2.3, 2.4, "g(−x) = −g(x)", color=COLORS["sub"], fontsize=12)

base = os.path.dirname(os.path.abspath(__file__))
save(fig, os.path.join(base, "sx-parity.svg"), os.path.join(base, "preview", "sx-parity.png"),
     "奇偶性", "偶函数图象关于 y 轴对称，奇函数图象关于原点对称。")
