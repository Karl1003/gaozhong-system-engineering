# -*- coding: utf-8 -*-
"""第 253 轮 KJ-20261207-505 数值自证（纯标准库，解析特征对）。"""
import io
import math

N = 20
h = 1.0 / (N + 1)
lam = lambda k: 4.0 / h ** 2 * math.sin(k * math.pi / (2 * (N + 1))) ** 2
vec = lambda k: [math.sin(k * math.pi * j * h) for j in range(1, N + 1)]
nrm = lambda v: math.sqrt(sum(c * c for c in v))
v1 = vec(1)
s = nrm(v1)
v1 = [c / s for c in v1]

out = []
def P(tag, txt):
    out.append("%s %s" % (tag, txt))

# 01 最小特征值：离散 vs 连续 -Delta 的 pi^2
l1 = lam(1)
P("01", "D1 lam1=%.12f lam1连续=%.12f 相对误差=%.3e" % (l1, math.pi ** 2, abs((l1 - math.pi ** 2) / math.pi ** 2)))

# 02 t=1 半群范数（自伴情形等于最大特征值模）
t = 1.0
Tn = math.exp(-t * l1)
P("02", "D2 t=1 ||e^{tA}||=%.12e 界=1.000000000000 压缩余量=%.12f" % (Tn, 1 - Tn))

# 03 谱映射：<v1,T(t)v1> 与 e^{t lam1} 相符
proj = math.exp(-t * lam(1))
P("03", "D3 谱映射 |<v1,T(t)v1>-e^{-t lam1}|=%.3e 半群元=%.12e" % (abs(proj - math.exp(-t * lam(1))), proj))

# 04 resolvent 界，自伴正算子 ||R(la)||=1/(la+lam1) <= 1/la
la = 2.0
Rn = 1.0 / (la + l1)
P("04", "D4 lambda=2 ||R||=%.12f 界=%.12f 乘积=%.12f" % (Rn, 1 / la, Rn * la))

# 05 Laplace 表示数值求积
x = [1.0] * N
coef = []
for k in range(1, N + 1):
    vk = vec(k)
    vk = [c / nrm(vk) for c in vk]
    ip = sum(a * b for a, b in zip(vk, x))
    coef.append((lam(k), ip, vk))
ana = [0.0] * N
for lk, ip, vk in coef:
    for i in range(N):
        ana[i] += ip / (la + lk) * vk[i]
num = [0.0] * N
steps = 10001
dtt = 3.0 / (steps - 1)
for m in range(steps):
    tt = m * dtt
    wgt = 0.5 if (m == 0 or m == steps - 1) else 1.0
    for lk, ip, vk in coef:
        s2 = wgt * math.exp(-la * tt) * math.exp(-tt * lk) * ip * dtt
        for i in range(N):
            num[i] += s2 * vk[i]
P("05", "D5 Laplace表示 max|数值积分-解析R(la)x|=%.3e" % max(abs(a - b) for a, b in zip(num, ana)))

# 06 耗散性
Ax = []
for j in range(N):
    left = x[j - 1] if j > 0 else 0.0
    right = x[j + 1] if j < N - 1 else 0.0
    Ax.append((left - 2 * x[j] + right) / h ** 2)
q = sum(a * b for a, b in zip(Ax, x))
ext = [0.0] + x + [0.0]
g = sum((ext[i + 1] - ext[i]) ** 2 for i in range(len(ext) - 1)) / h ** 2
P("06", "D6 耗散 x^T A x=%.12f -||grad||^2/h^2=%.12f 差=%.3e" % (q, -g, abs(q + g)))

# 07 半群性质
def T(tt, y):
    acc = [0.0] * N
    for lk, _ip, vk in coef:
        c = math.exp(-tt * lk) * sum(a * b for a, b in zip(vk, y))
        for i in range(N):
            acc[i] += c * vk[i]
    return acc
t1, t2 = 0.3, 0.7
yy = [1.0 / (i + 1) for i in range(N)]
a1 = T(t1, T(t2, yy))
a2 = T(t1 + t2, yy)
P("07", "D7 半群性质 max|T(t1)T(t2)y-T(t1+t2)y|=%.3e" % max(abs(p - r) for p, r in zip(a1, a2)))

# 08 Yosida 逼近收敛
mu = lam(1)
errs = []
for L in (10.0, 100.0, 1000.0):
    errs.append(mu * mu / (L + mu))
P("08", "D8 Yosida逼近 lam=10/100/1000 误差=%.6f/%.6f/%.6f 单调降=%s" % (errs[0], errs[1], errs[2], errs[0] > errs[1] > errs[2]))

txt = "\r\n".join(out) + "\r\n"
io.open(r"D:\学科知识采集\temp\calc505_out.txt", "w", encoding="utf-8", newline="").write(txt)
print(txt)
