# -*- coding: utf-8 -*-
"""第233轮：KJ-20261206-483 物理 定态微扰论三层判据分层。先实算数值，再落盘三件（CRLF，无 BOM）。"""
import os, math

ROOT = r"D:\学科知识采集"
NUM = "483"
STEM = "KJ-20261206-483_物理_定态微扰论三层判据分层_小参数收敛层一阶修正层与高阶及简并处理层的互不替代"


def jacobi(a):
    """纯 math 对称矩阵 Jacobi 对角化，返回特征值（升序）。"""
    n = len(a)
    m = [row[:] for row in a]
    for _ in range(200):
        off = sum(m[i][j] * m[i][j] for i in range(n) for j in range(n) if i != j)
        if off < 1e-24:
            break
        for p in range(n - 1):
            for q in range(p + 1, n):
                if abs(m[p][q]) < 1e-18:
                    continue
                th = 0.5 * math.atan2(2 * m[p][q], m[q][q] - m[p][p])
                c, s = math.cos(th), math.sin(th)
                for k in range(n):
                    akp, akq = m[k][p], m[k][q]
                    m[k][p] = c * akp - s * akq
                    m[k][q] = s * akp + c * akq
                for k in range(n):
                    apk, aqk = m[p][k], m[q][k]
                    m[p][k] = c * apk - s * aqk
                    m[q][k] = s * apk + c * aqk
    return sorted(m[i][i] for i in range(n))


# 1) 非简并 2x2：一阶、二阶与精确值
H0a = [1.0, 3.0]
Va = [[0.2, 0.1], [0.1, -0.1]]
Ha = [[H0a[i] + Va[i][j] if i == j else Va[i][j] for j in range(2)] for i in range(2)]
ex_a = jacobi(Ha)
e1 = [Va[0][0], Va[1][1]]
e2 = [abs(Va[0][1]) ** 2 / (H0a[0] - H0a[1]), abs(Va[0][1]) ** 2 / (H0a[1] - H0a[0])]

# 2) 简并 2x2：非简并公式分母为零，久期方程给出分裂
Vd = [[0.1, 0.2], [0.2, -0.1]]
split = [math.sqrt((Vd[0][0] - Vd[1][1]) ** 2 / 4 + Vd[0][1] ** 2), ]
lamp = [(Vd[0][0] + Vd[1][1]) / 2 + split[0], (Vd[0][0] + Vd[1][1]) / 2 - split[0]]
ex_d = jacobi([[1.0 + Vd[0][0], Vd[0][1]], [Vd[0][1], 1.0 + Vd[1][1]]])

# 3) 一阶为零而二阶非零（对角元为零）
H0c = [1.0, 3.0]
ex_c = jacobi([[1.0, 0.1], [0.1, 3.0]])

# 4) 三态求和项与数值对角化
H0e = [1.0, 3.0, 6.0]
Ve = [[0.0, 0.1, 0.05], [0.1, 0.0, 0.2], [0.05, 0.2, 0.0]]
He = [[H0e[i] + Ve[i][j] if i == j else Ve[i][j] for j in range(3)] for i in range(3)]
ex_e = jacobi(He)
sec_e = [sum(abs(Ve[n][k]) ** 2 / (H0e[n] - H0e[k]) for k in range(3) if k != n) for n in range(3)]

# 5) 近简并：|V| >> gap 时二阶公式失效
gap = 0.1
Hn = [[1.0, 0.5], [0.5, 1.1]]
ex_n = jacobi(Hn)
sec_n = 0.25 / (1.0 - 1.1)

# 6) 谐振子线性微扰：二阶即全部
lam = 0.1
ho2 = -0.5 * lam * lam
ho_ex = 0.5 - lam * lam / 2

# 7) 收敛半径：分支点 lam_c = gap/(2|V|)
H0r = [0.0, 1.0]
lam_c = 1.0 / (2 * 0.5)
ser = []
for l in (0.2, 0.5, 0.8, 0.99):
    ex = jacobi([[H0r[0], 0.5 * l], [0.5 * l, H0r[1]]])[0]
    s2 = 0.0 - (0.5 * l) ** 2 / 1.0          # E0 一阶为 0，二阶
    ser.append((l, ex, s2, abs(ex - s2)))

v = dict(
    ex1a=ex_a[0], ex2a=ex_a[1], e1a=e1[0], e1b=e1[1], e2a=e2[0], e2b=e2[1],
    s1a=H0a[0] + e1[0] + e2[0], s2a=H0a[1] + e1[1] + e2[1],
    d1a=abs(ex_a[0] - (H0a[0] + e1[0] + e2[0])), d2a=abs(ex_a[1] - (H0a[1] + e1[1] + e2[1])),
    lam1=lamp[0], lam2=lamp[1], splitd=lamp[0] - lamp[1], exd1=ex_d[0], exd2=ex_d[1],
    exc1=ex_c[0], exc2=ex_c[1],
    se1=sec_e[0], se2=sec_e[1], se3=sec_e[2],
    exe1=ex_e[0], exe2=ex_e[1], exe3=ex_e[2],
    ea1=H0e[0] + se_e1 if False else H0e[0] + sec_e[0],
    ea2=H0e[1] + sec_e[1], ea3=H0e[2] + sec_e[2],
    exn=ex_n[0], exn2=ex_n[1], secn=sec_n, near1=1.0 + sec_n,
    ho2=ho2, hoex=ho_ex, lamc=lam_c,
)
v["ea1"] = H0e[0] + sec_e[0]

print("1 非简并", v["ex1a"], v["ex2a"], "一阶", v["e1a"], v["e1b"], "二阶", v["e2a"], v["e2b"],
      "一阶预测", H0a[0] + e1[0], "二阶预测", v["s1a"], v["s2a"], "差", v["d1a"], v["d2a"])
print("2 简并", v["lam1"], v["lam2"], "分裂", v["splitd"], "精确", v["exd1"], v["exd2"])
print("3 一阶零", v["exc1"], v["exc2"])
print("4 三态 二阶", v["se1"], v["se2"], v["se3"], "精确", v["exe1"], v["exe2"], v["exe3"],
      "二阶预测", v["ea1"], v["ea2"], v["ea3"])
print("5 近简并", v["exn"], v["exn2"], "二阶公式得", v["near1"])
print("6 谐振子", v["ho2"], v["hoex"])
print("7 收敛半径", v["lamc"], ser)
