import os
import sys

import matplotlib.pyplot as plt
import numpy as np
from sympy import Rational, Symbol, symbols

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _common import COLORS, FIGSIZE, save, setup_fonts, style_axes

setup_fonts()

n = Symbol("n")
a1, d = Rational(2), Rational(3)
b1, q = Rational(3), Rational(2)
a = a1 + (n - 1) * d
b = b1 * q ** (n - 1)
ns = [1, 2, 3, 4, 5]
a_vals = [float(a.subs(n, k)) for k in ns]
b_vals = [float(b.subs(n, k)) for k in ns]

fig, (ax1, ax2) = plt.subplots(1, 2, figsize=FIGSIZE)
for ax in (ax1, ax2):
    style_axes(ax)
    ax.set_xlim(0.5, 5.5)
    ax.set_xticks(ns)

ax1.scatter(ns, a_vals, color=COLORS["main"], zorder=5)
for k, v in zip(ns, a_vals):
    ax1.text(k, v + 0.6, f"{v:g}", color=COLORS["body"], fontsize=12, ha="center")
ax1.set_ylim(0, 17)
ax1.set_title("等差数列：a_n = 2 + 3(n-1)", color=COLORS["body"], fontsize=12)
ax1.text(0.7, 14.5, "公差 d = 3", color=COLORS["sub"], fontsize=12)

ax2.scatter(ns, b_vals, color=COLORS["aux"], zorder=5)
for k, v in zip(ns, b_vals):
    ax2.text(k, v + 1.2, f"{v:g}", color=COLORS["body"], fontsize=12, ha="center")
ax2.set_ylim(0, 55)
ax2.set_title("等比数列：b_n = 3·2^(n-1)", color=COLORS["body"], fontsize=12)
ax2.text(0.7, 47, "公比 q = 2", color=COLORS["sub"], fontsize=12)

base = os.path.dirname(os.path.abspath(__file__))
save(fig, os.path.join(base, "sx-seq.svg"), os.path.join(base, "preview", "sx-seq.png"),
     "数列与等差等比通项", "等差数列通项 a_n=a_1+(n-1)d，等比数列通项 b_n=b_1 q^(n-1)，前五项如图。")
