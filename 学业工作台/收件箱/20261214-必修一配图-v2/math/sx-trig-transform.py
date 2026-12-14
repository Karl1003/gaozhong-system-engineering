import os
import sys

import matplotlib.pyplot as plt
import numpy as np
from sympy import Rational, Symbol, pi, sin, symbols

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _common import COLORS, FIGSIZE, save, setup_fonts, style_axes

setup_fonts()

cases = [
    ("y = sin x", 1, 1, 0),
    ("y = 2sin x（振幅）", 2, 1, 0),
    ("y = sin(x/2)（周期）", 1, Rational(1, 2), 0),
    ("y = sin(x+π/3)（相位）", 1, 1, pi / 3),
]

fig, axes = plt.subplots(2, 2, figsize=FIGSIZE)
axes = axes.flatten()
xs = np.linspace(-2 * np.pi, 2 * np.pi, 300)

for ax, (title, A, omega, phi) in zip(axes, cases):
    style_axes(ax)
    ax.set_xlim(-2 * np.pi, 2 * np.pi)
    ax.set_ylim(-2.4, 2.4)
    period = 2 * pi / omega
    shift = -phi / omega
    ys = float(A) * np.sin(float(omega) * xs + float(phi))
    ax.plot(xs, ys, color=COLORS["main"], linewidth=2)
    ax.axhline(0, color=COLORS["grid"], linewidth=1)
    ax.set_title(title, color=COLORS["body"], fontsize=12)
    ax.text(-5.8, -1.9, f"振幅 A={float(A):g}，周期 T={float(period):.3f}，相移 {float(shift):.3f}",
            color=COLORS["sub"], fontsize=12)

base = os.path.dirname(os.path.abspath(__file__))
save(fig, os.path.join(base, "sx-trig-transform.svg"),
     os.path.join(base, "preview", "sx-trig-transform.png"),
     "图象变换", "由 y=sin x 分别调整振幅、周期、相位得到 y=Asin(ωx+φ)。")
