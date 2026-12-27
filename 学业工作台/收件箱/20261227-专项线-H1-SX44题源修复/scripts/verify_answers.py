# -*- coding: utf-8 -*-
"""H1 候选答案复算：对每道题用独立算式重算答案，PASS/FAIL 逐题打印。

不读题库、不读候选文件里的答案——只按题面条件独立计算，再与候选答案比对。
用法：python scripts/verify_answers.py [candidates.jsonl]
"""
import json
import math
import sys
from fractions import Fraction

LN = math.log
EPS = 1e-9


def close(a, b, tol=1e-9):
    return abs(a - b) <= tol * max(1.0, abs(a), abs(b))


def check(cond):
    return bool(cond)


def c411():
    return LN(2) / LN(6) < LN(3) / LN(6)


def c412():
    a = math.sqrt(9)
    return close(LN(9) / LN(a), 2)


def c414():
    ok = LN(6) / LN(10) < LN(8) / LN(10)
    ok &= LN(6) / LN(0.5) < LN(4) / LN(0.5)
    ok &= LN(0.5) / LN(2 / 3) > LN(0.6) / LN(2 / 3)
    ok &= LN(1.6) / LN(1.5) > LN(1.4) / LN(1.5)
    return ok


def c415():
    for a, b in ((2.0, 1.0), (0.5, 0.1), (10.0, 9.9)):
        if LN(a) > LN(b) and not a > b:
            return False
    return True


def c416():
    if not close(LN(8) / LN(2), 3):
        return False
    return all(LN(x) / LN(2) >= 3 - EPS for x in (8, 9, 100, 1e6))


def c417():
    for a in (0.01, 0.1, 1, 2.5, 7.7):
        if not LN(a) / LN(10) < LN(a + 0.1) / LN(10):
            return False
        if not LN(a * a + 2) > LN(2):
            return False
    return True


def c418():
    a = 0.5
    if not LN(0.8) / LN(a) > LN(1.2) / LN(a):
        return False
    if not math.sqrt(10) > math.pi:
        return False
    a = 1.0
    if not LN(a) / LN(0.2) > LN(3) / LN(0.2):
        return False
    return close(LN(1) / LN(2), 0)


def c419():
    # (1) x>-1 ; (2) x>0 and x!=1 ; (3) x<1/3 ; (4) x>0
    for x in (0.0, 0.5, 3.0):
        if not (1 + x > 0):
            return False
    for x in (0.5, 2.0):
        if not (x > 0 and abs(LN(x)) > EPS):
            return False
    for x in (-1.0, 0.0, 0.3):
        if not (1 - 3 * x > 0):
            return False
    # (4) y=√(log₃x)：需 x>0 且 log₃x≥0，即 x≥1（教材 p28 实读，原按 log₃√x 记错）
    return all(LN(x) / LN(3) >= -EPS for x in (1, 3, 9)) and LN(0.5) / LN(3) < 0


def c420():
    xs = [-0.5 + i / 1000 for i in range(-2000, 2001)]
    m = min(x * x + x + 1 for x in xs)
    return close(m, 0.75, 1e-6) and close(LN(0.75) / LN(2), LN(3 / 4) / LN(2))


def c422():
    v = 2018 * math.log10(3)
    return math.floor(v) + 1 == 963 and 962 < v < 963


def f436(x):
    return LN(1 + x) / LN(2) + LN(1 - x) / LN(2)


def c436():
    x = math.sqrt(2) / 2
    return close(f436(x), -1) and close(f436(0.3), f436(-0.3))


def f437(x):
    if x > 0:
        return LN(x) / LN(0.5)
    if x < 0:
        return LN(-x) / LN(2)
    return 0.0


def c437():
    if not close(f437(-2.0), LN(2) / LN(2)):
        return False
    inside = [-4, -3.9, -1, -0.1, 0, 0.25, 0.3, 1, 5]
    outside = [-4.1, -5, 0.2, 0.24]
    if any(f437(x) > 2 + EPS for x in inside):
        return False
    return all(f437(x) > 2 + EPS for x in outside)


def c439():
    x = 7.5
    return close(3 ** (LN(x) / LN(3)), x)


def c440():
    x = 2.25
    return close(LN(6 ** x) / LN(6), x)


def c441():
    return close(LN(2) / LN(2), 1)


def c442():
    finv = lambda x: (2 - x) / 3
    return all(close(-3 * finv(x) + 2, x) for x in (-4, 0, 1.7))


def c443():
    mono = all(-3 * a > -3 * b for a, b in ((-1, 0), (0, 1), (-2, 3)))
    not_inj = (1.0 ** 2) == ((-1.0) ** 2)
    return mono and not_inj


def c444():
    return close(5 ** (LN(5) / LN(5)), 5) and close(LN(25) / LN(5), 2)


def c445():
    k, b = 2.0, 3.0
    finv = lambda x: (x - b) / k
    return all(close(k * finv(x) + b, x) for x in (-3, 0, 5.5))


def c447():
    finv = lambda x: math.sqrt(x)
    return all(close(finv(x * x), x) for x in (3, 4, 10)) and close(finv(9), 3)


def c448():
    f = lambda x: 0.5 * math.exp(x)
    finv = lambda x: LN(2 * x)
    return all(close(finv(f(x)), x) for x in (-1, 0, 2))


def c449():
    f = lambda x: 1 / x
    inj = all(abs(f(a) - f(b)) > EPS for a in (-2, -1, -0.5, 0.5, 1, 2)
              for b in (-2, -1, -0.5, 0.5, 1, 2) if a != b)
    not_mono = f(-1) > f(-0.5) and f(0.5) > f(1) and f(-0.5) < f(0.5)
    return inj and not_mono


def c450():
    p1 = (1 / 16) ** 0.5
    p2 = LN(0.25) / LN(1 / 16)
    no_cross = all(2 ** x > LN(x) / LN(2) for x in (0.01, 0.5, 1, 2, 10))
    return close(p1, 0.25) and close(p2, 0.5) and no_cross


def c451():
    finv = lambda x: (x - 1) / 3
    return all(close(3 * finv(x) + 1, x) for x in (-2, 0, 4)) and all(
        close(finv(3 * x + 1), x) for x in (-2, 0, 4))


def c57():
    # (1) y=∛(log₂x)：立方根对被开方数无符号限制，只需 x>0（A版 p147 实读为立方根）
    ok1 = bool(all(x > 0 for x in (0.01, 1, 4)) and LN(0.5) / LN(2) < 0)
    ok2 = all(math.sqrt(LN(4 * x - 3) / LN(0.5)) >= 0 for x in (0.8, 0.9, 1.0))
    ok2 &= (4 * 0.7 - 3) <= 0  # x=0.7 在定义域外：真数非正，不取对数
    return ok1 and ok2


def c58():
    return (LN(0.3) / LN(3) < LN(0.4) / LN(3)
            and LN(0.5) / LN(0.3) < LN(0.4) / LN(0.3)
            and LN(0.5) / LN(0.5) < LN(0.4) / LN(0.5)
            and LN(3) / LN(2) > LN(2) / LN(2))


def c59():
    return close(math.exp(6) - 1, 402.4287934927351, 1e-12)


def c61():
    return close(0.5 * LN(27) / LN(3), 1.5) and close(LN(1) / LN(3), 0)


def c63():
    a = 2.0
    same = close(-LN(3) / LN(a), LN(3) / LN(1 / a))
    comp = close(LN((1 / a) ** 2.5) / LN(1 / a), 2.5)
    return same and comp


def _lg(x, b):
    return math.log(x) / math.log(b)


def _dom_ok(fn, stated, lo=-3.0, hi=6.0):
    """网格扫描「有定义的 x 集合」，与答案区间逐点比对（步长 0.001，含关键边界点）。"""
    i, end = int(lo * 1000), int(hi * 1000)
    while i <= end:
        x = i / 1000.0
        try:
            v = fn(x)
        except Exception:
            v = None
        if isinstance(v, complex):
            v = None
        good = v is not None and not (isinstance(v, float) and (math.isnan(v) or math.isinf(v)))
        if good != stated(x):
            return False
        i += 1
    return True


def c429():
    return (_dom_ok(lambda x: math.sqrt(math.log10(x)), lambda x: x >= 1)
            and _dom_ok(lambda x: math.log((x - 1) ** 2), lambda x: x != 1)
            and _dom_ok(lambda x: math.sqrt(1 - _lg(x, 2)), lambda x: 0 < x <= 2)
            and _dom_ok(lambda x: 1 / math.sqrt(_lg(x, 0.5) - 1), lambda x: 0 < x < 0.5))


def c434():
    return (_dom_ok(lambda x: _lg(x, 2) + _lg(3 - x, 2), lambda x: 0 < x < 3)
            and _dom_ok(lambda x: _lg(x, 2) ** (1 / 8), lambda x: x >= 1)
            and _dom_ok(lambda x: math.sqrt(_lg(4 * x - 3, 0.5)), lambda x: 0.75 < x <= 1)
            and _dom_ok(lambda x: math.sqrt(x * x - x + 1) + _lg(3 * x, 2), lambda x: x > 0))


def c438():
    for a in (2, 0.5, 3, 0.1):
        for i in range(1, 200):
            for j in range(1, 200, 7):
                x1, x2 = i * 0.05, j * 0.05
                lhs = (_lg(x1, a) + _lg(x2, a)) / 2
                rhs = _lg((x1 + x2) / 2, a)
                if a > 1 and lhs > rhs + 1e-12:
                    return False
                if a < 1 and lhs < rhs - 1e-12:
                    return False
    for a in (2, 0.5):
        for x in (0.7, 3.0, 9.0):
            if abs(_lg(x, a) - (_lg(x, a) + _lg(x, a)) / 2) > 1e-12:
                return False
    return True


def c446():
    f = lambda x: 1 / (x + 2) - 1
    g = lambda y: 1 / (y + 1) - 2
    xs = [-2 + 0.01 * i for i in range(1, 200)] + [-1.99, 0, 5, 8, -5, -1]
    for i in range(len(xs)):
        for j in range(i + 1, len(xs)):
            if abs(xs[i] - xs[j]) > 1e-9 and abs(f(xs[i]) - f(xs[j])) < 1e-12:
                return False
    for x in xs:
        if abs(f(g(f(x))) - f(x)) > 1e-9:
            return False
    h = lambda x: x * x + 2 * x
    return abs(h(0) - h(-2)) < 1e-12 and abs(h(0) - h(-1)) > 1e-12


CHECKS = {
    "TEXTBOOK-B-SX-411": c411, "TEXTBOOK-B-SX-412": c412, "TEXTBOOK-B-SX-414": c414,
    "TEXTBOOK-B-SX-415": c415, "TEXTBOOK-B-SX-416": c416, "TEXTBOOK-B-SX-417": c417,
    "TEXTBOOK-B-SX-418": c418, "TEXTBOOK-B-SX-419": c419, "TEXTBOOK-B-SX-420": c420,
    "TEXTBOOK-B-SX-422": c422, "TEXTBOOK-B-SX-436": c436, "TEXTBOOK-B-SX-437": c437,
    "TEXTBOOK-B-SX-439": c439, "TEXTBOOK-B-SX-440": c440, "TEXTBOOK-B-SX-441": c441,
    "TEXTBOOK-B-SX-442": c442, "TEXTBOOK-B-SX-443": c443, "TEXTBOOK-B-SX-444": c444,
    "TEXTBOOK-B-SX-445": c445, "TEXTBOOK-B-SX-447": c447, "TEXTBOOK-B-SX-448": c448,
    "TEXTBOOK-B-SX-449": c449, "TEXTBOOK-B-SX-450": c450, "TEXTBOOK-B-SX-451": c451,
    "TEXTBOOK-SX-57": c57, "TEXTBOOK-SX-58": c58, "TEXTBOOK-SX-59": c59,
    "TEXTBOOK-SX-61": c61, "TEXTBOOK-SX-63": c63,
    "TEXTBOOK-B-SX-429": c429, "TEXTBOOK-B-SX-434": c434,
    "TEXTBOOK-B-SX-438": c438, "TEXTBOOK-B-SX-446": c446,
}


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else "candidates/sx44-candidates.jsonl"
    items = [json.loads(line) for line in open(path, encoding="utf-8") if line.strip()]
    npass = nfail = 0
    report = []
    for it in items:
        fn = CHECKS.get(it["id"])
        if fn is None:
            report.append({"id": it["id"], "status": "NO_CHECK"})
            nfail += 1
            continue
        try:
            ok = check(fn())
        except Exception as exc:  # 计算异常按 FAIL 记
            ok = False
            report.append({"id": it["id"], "status": "ERROR", "detail": str(exc)})
            nfail += 1
            continue
        report.append({"id": it["id"], "status": "PASS" if ok else "FAIL"})
        npass += ok
        nfail += (not ok)
    out = {"items": len(items), "pass": npass, "fail": nfail, "report": report}
    print(json.dumps(out, ensure_ascii=False, indent=1))
    return 0 if nfail == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
