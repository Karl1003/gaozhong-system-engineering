# -*- coding: utf-8 -*-
"""独立数值复核 4 道「OCR 更正后」候选的答案（不改候选件，只出报告）。

做法：把题面写成 Python 表达式，用网格扫描「有定义的 x 集合」，与答案区间逐点比对；
比较大小题按 a>1／0<a<1 两种情形抽随机点验证不等号方向与取等条件；
反函数题验证一一对应、反函数往返、以及第(2)问的碰撞点。
用法：python scripts/verify_domains.py
"""
import json
import math
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "receipts" / "verify-domains.json"
report = []


def log(x, base):
    if x <= 0:
        raise ValueError("log domain")
    return math.log(x) / math.log(base)


def ok(fn, x):
    try:
        v = fn(x)
    except (ValueError, ZeroDivisionError):
        return False
    if isinstance(v, complex):  # 负底数开偶次根 → 非实数，视为无定义
        return False
    return v is not None and not (isinstance(v, float) and (math.isnan(v) or math.isinf(v)))


def grid(lo=-3.0, hi=6.0, n=3001):
    step = (hi - lo) / (n - 1)
    pts = [lo + i * step for i in range(n)]
    # 显式补关键边界点
    for b in (-2, -1, 0, 0.5, 0.75, 1, 1.5, 2, 3, 4):
        pts += [b, b - 1e-9, b + 1e-9]
    return sorted(set(pts))


def cmp_domain(name, fn, stated):
    bad = []
    for x in grid():
        if ok(fn, x) != stated(x):
            bad.append(round(x, 9))
    report.append({"id": name, "check": "domain-grid", "points": len(grid()),
                   "mismatch": bad[:5], "status": "PASS" if not bad else "FAIL"})


def main():
    cmp_domain("TEXTBOOK-B-SX-429(1) y=√(lg x)", lambda x: math.sqrt(math.log10(x)),
               lambda x: x >= 1)
    cmp_domain("TEXTBOOK-B-SX-429(2) y=ln(x−1)²", lambda x: math.log((x - 1) ** 2),
               lambda x: x != 1)
    cmp_domain("TEXTBOOK-B-SX-429(3) y=√(1−log₂x)", lambda x: math.sqrt(1 - log(x, 2)),
               lambda x: 0 < x <= 2)
    cmp_domain("TEXTBOOK-B-SX-429(4) y=1/√(log_{1/2}x−1)",
               lambda x: 1 / math.sqrt(log(x, 0.5) - 1),
               lambda x: 0 < x < 0.5)
    cmp_domain("TEXTBOOK-B-SX-434(1) log₂x+log₂(3−x)", lambda x: log(x, 2) + log(3 - x, 2),
               lambda x: 0 < x < 3)
    cmp_domain("TEXTBOOK-B-SX-434(2) y=⁸√(log₂x)", lambda x: log(x, 2) ** (1 / 8),
               lambda x: x >= 1)
    cmp_domain("TEXTBOOK-B-SX-434(3) y=√(log_{0.5}(4x−3))",
               lambda x: math.sqrt(log(4 * x - 3, 0.5)),
               lambda x: 0.75 < x <= 1)
    cmp_domain("TEXTBOOK-B-SX-434(4) √(x²−x+1)+log₂(3x)",
               lambda x: math.sqrt(x * x - x + 1) + log(3 * x, 2),
               lambda x: x > 0)

    # 419(4) 与 57(1)(2)：本轮 400dpi 实读更正题面后的复核
    cmp_domain("TEXTBOOK-B-SX-419(4) y=√(log₃x)", lambda x: math.sqrt(log(x, 3)),
               lambda x: x >= 1)
    cbrt = lambda v: math.copysign(abs(v) ** (1 / 3), v)
    cmp_domain("TEXTBOOK-SX-57(1) y=∛(log₂x)", lambda x: cbrt(log(x, 2)),
               lambda x: x > 0)
    cmp_domain("TEXTBOOK-SX-57(2) y=√(log₀.₅(4x−3))", lambda x: math.sqrt(log(4 * x - 3, 0.5)),
               lambda x: 0.75 < x <= 1)

    # 438：比较 [f(x₁)+f(x₂)]/2 与 f((x₁+x₂)/2)
    random.seed(20261227)
    bad438 = []
    for a in (2, 3, 10, 0.5, 0.1, 0.3):
        for _ in range(400):
            x1 = random.uniform(1e-3, 10)
            x2 = random.uniform(1e-3, 10)
            lhs = (log(x1, a) + log(x2, a)) / 2
            rhs = log((x1 + x2) / 2, a)
            if a > 1 and lhs > rhs + 1e-12:
                bad438.append((a, x1, x2))
            if 0 < a < 1 and lhs < rhs - 1e-12:
                bad438.append((a, x1, x2))
    for a in (2, 0.5):
        for x in (0.7, 3.0, 9.0):
            lhs = (log(x, a) + log(x, a)) / 2
            rhs = log(x, a)
            if abs(lhs - rhs) > 1e-12:
                bad438.append(("equality", a, x))
    report.append({"id": "TEXTBOOK-B-SX-438 比较大小（a>1 与 0<a<1 各 400 点＋取等）",
                   "check": "inequality-sampling", "points": 6 * 400 + 6,
                   "mismatch": bad438[:5], "status": "PASS" if not bad438 else "FAIL"})

    # 446(1)：一一对应＋反函数往返
    f = lambda x: 1 / (x + 2) - 1
    g = lambda y: 1 / (y + 1) - 2
    bad446 = []
    for _ in range(400):
        x1 = random.uniform(-1.99, 8) if random.random() < 0.5 else random.uniform(-8, -2.01)
        x2 = random.uniform(-1.99, 8) if random.random() < 0.5 else random.uniform(-8, -2.01)
        if abs(x1 - x2) > 1e-9 and abs(f(x1) - f(x2)) < 1e-12:
            bad446.append(("collision", x1, x2))
        if abs(f(g(f(x1))) - f(x1)) > 1e-9:
            bad446.append(("roundtrip", x1))
    report.append({"id": "TEXTBOOK-B-SX-446(1) y=1/(x+2)−1 存在反函数 y=1/(x+1)−2",
                   "check": "injective+inverse-roundtrip", "points": 800,
                   "mismatch": bad446[:5], "status": "PASS" if not bad446 else "FAIL"})

    # 446(2)：碰撞 f(0)=f(-2)
    h = lambda x: x * x + 2 * x
    coll = abs(h(0) - h(-2)) < 1e-12 and 0 != -2
    report.append({"id": "TEXTBOOK-B-SX-446(2) y=x²+2x 不存在反函数（f(0)=f(−2)=0）",
                   "check": "non-injective-witness", "points": 2,
                   "mismatch": [] if coll else [("expected", 0, -2)],
                   "status": "PASS" if coll else "FAIL"})

    passed = sum(1 for r in report if r["status"] == "PASS")
    OUT.parent.mkdir(exist_ok=True)
    json.dump({"items": len(report), "pass": passed,
               "fail": len(report) - passed, "report": report},
              open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(json.dumps({"items": len(report), "pass": passed,
                      "fail": len(report) - passed}, ensure_ascii=False))
    return 0 if passed == len(report) else 1


if __name__ == "__main__":
    raise SystemExit(main())
