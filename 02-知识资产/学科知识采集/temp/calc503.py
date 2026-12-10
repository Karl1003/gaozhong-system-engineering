# -*- coding: utf-8 -*-
"""第251轮（KJ-20261207-503）塞曼效应八项数值自证，纯 math 实现。"""
import math

e = 1.602176634e-19
h = 6.62607015e-34
hbar = 1.054571817e-34
me = 9.1093837015e-31
c = 2.99792458e8

muB = e * hbar / (2 * me)                 # J/T
muB_eV = muB / e                          # eV/T
muB_cm = muB / (h * c * 100)              # cm^-1/T  (c in m/s, /100 -> per cm)
nu_per_T = muB / h                        # Hz/T

print("1 muB = %.6e J/T | %.6e eV/T | %.6f cm-1/T" % (muB, muB_eV, muB_cm))
print("2 L(B=1T) = %.6f cm-1 ; nu = %.6f GHz" % (muB_cm, nu_per_T / 1e9))

lam = 500e-9
dlam = lam ** 2 * nu_per_T / c
print("3 dlam(500nm,1T) = %.6e m = %.6f nm = %.5f A" % (dlam, dlam * 1e9, dlam * 1e10))


def gl(L, S, J):
    return 1 + (J * (J + 1) + S * (S + 1) - L * (L + 1)) / (2 * J * (J + 1))


g_P12 = gl(1, 0.5, 0.5)
g_P32 = gl(1, 0.5, 1.5)
g_S12 = gl(0, 0.5, 0.5)
print("4 g: 2P1/2=%.6f 2P3/2=%.6f 2S1/2=%.6f" % (g_P12, g_P32, g_S12))


def lines(g1, J1, g2, J2):
    out = []
    n1 = int(round(2 * J1 + 1)); n2 = int(round(2 * J2 + 1))
    for i in range(n1):
        M1 = -J1 + i
        for j in range(n2):
            M2 = -J2 + j
            dM = M2 - M1
            if abs(dM - 0) < 1e-9 or abs(abs(dM) - 1) < 1e-9:
                if J1 == J2 and abs(M1) < 1e-9 and abs(M2) < 1e-9:
                    continue
                out.append((round(dM, 3), g2 * M2 - g1 * M1))
    out.sort(key=lambda x: x[1])
    return out


d1 = lines(g_S12, 0.5, g_P12, 0.5)
print("5 D1 589.6nm -> %d lines: %s" % (len(d1), ["%+.4f" % x[1] for x in d1]))
d2 = lines(g_S12, 0.5, g_P32, 1.5)
print("6 D2 589.0nm -> %d lines: %s" % (len(d2), ["%+.4f" % x[1] for x in d2]))

so_Na = 17.2  # cm-1, 3p 精细结构间隔
Bc = so_Na / muB_cm
print("7 Bc = %.2f T (so=%s cm-1, muB/hc=%.5f cm-1/T)" % (Bc, so_Na, muB_cm))

# 3j 解析值：<0 1 1; 0 q -q>^2 = 1/3 (q=0), 1/6 (q=±1)
I0to1 = [(2 * 1 + 1) * (2 * 0 + 1) * v for v in (1 / 6, 1 / 3, 1 / 6)]
# <1 1 0; M -M 0>^2 = 1/3 for M=0,±1
I1to0 = [(2 * 0 + 1) * (2 * 1 + 1) * (1 / 3) for _ in range(3)]
print("8 J=0->1 强度(sigma-,pi,sigma+) = %s 归一 %.4f ; J=1->0 = %s 归一 %.4f"
      % ([round(x, 4) for x in I0to1], sum(I0to1), [round(x, 4) for x in I1to0], sum(I1to0)))
print("8b 比例 J=0->1 : pi/sigma = %.4f ; J=1->0 各分量比 = %.4f"
      % (I0to1[1] / I0to1[0], I1to0[0] / I1to0[0]))

res = [r for r in ([1.0])]
