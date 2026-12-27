# -*- coding: utf-8 -*-
"""复核 holds 草稿（421、435、413）里的数值/符号结论，不改候选件。

用法：python scripts/verify_holds.py  → receipts/verify-holds.json
"""
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "receipts" / "verify-holds.json"
LN = math.log
lg = lambda x, b: LN(x) / LN(b)
rep = []


def add(name, ok, detail=""):
    rep.append({"id": name, "status": "PASS" if ok else "FAIL", "detail": detail})


# 421(1) log₂x = x−1：解集 {1,2}
f = lambda x: lg(x, 2) - x + 1
add("421(1) x=1 是解", abs(f(1)) < 1e-12, "f(1)=%g" % f(1))
add("421(1) x=2 是解", abs(f(2)) < 1e-12, "f(2)=%g" % f(2))
add("421(1) (0,1) 上无解", f(0.5) < 0 and f(0.9) < 0, "f(0.5)=%.3f f(0.9)=%.3f" % (f(0.5), f(0.9)))
add("421(1) (1,2) 上无解", f(1.2) > 0 and f(1.5) > 0 and f(1.9) > 0,
    "f(1.2)=%.3f f(1.9)=%.3f" % (f(1.2), f(1.9)))
add("421(1) (2,4) 上无解", all(f(x) < 0 for x in (2.2, 3, 4)),
    "f(2.2)=%.3f f(3)=%.3f" % (f(2.2), f(3)))
# 扫描确认只有两个根
roots = []
prev = None
for i in range(1, 40001):
    x = i / 10000
    v = f(x)
    if abs(v) < 1e-10:
        roots.append(round(x, 4))
    prev = v
add("421(1) 网格扫描根集={1,2}", sorted(set(roots)) == [1.0, 2.0], str(sorted(set(roots))))

# 421(2) log_{1/3}x > −(3/2)(x−1)：解集 (0,1/3)∪(1,+∞)
g = lambda x: lg(x, 1 / 3) + 1.5 * (x - 1)
add("421(2) g(1/3)=0（精确根）", abs(g(1 / 3)) < 1e-12, "g(1/3)=%.3e" % g(1 / 3))
add("421(2) g(1)=0", abs(g(1)) < 1e-12, "g(1)=%g" % g(1))
add("421(2) (0,1/3) 上 g>0", all(g(x) > 0 for x in (0.01, 0.1, 0.2, 0.3)),
    "g(0.2)=%.4f" % g(0.2))
add("421(2) (1/3,1) 上 g<0", all(g(x) < 0 for x in (0.35, 0.5, 0.9)),
    "g(0.9)=%.4f" % g(0.9))
add("421(2) (1,+∞) 上 g>0", all(g(x) > 0 for x in (1.05, 2, 5, 100)),
    "g(2)=%.4f g(100)=%.4f" % (g(2), g(100)))

# 435 分类：同侧 log_m7>log_n7；异侧 <
same = [(0.2, 0.5), (0.5, 0.9), (1.5, 3), (2, 10), (1.01, 1.02)]
cross = [(0.3, 5), (0.9, 1.2), (0.5, 2)]
add("435 同侧（均<1 或均>1）log_m7>log_n7",
    all(lg(7, m) > lg(7, n) for m, n in same),
    "; ".join("m=%.2f,n=%.2f→%.3f>%.3f" % (m, n, lg(7, m), lg(7, n)) for m, n in same[:2]))
add("435 异侧 m<1<n log_m7<log_n7",
    all(lg(7, m) < lg(7, n) for m, n in cross),
    "; ".join("m=%.2f,n=%.2f" % (m, n) for m, n in cross))
add("435 两值不相等", all(abs(lg(7, m) - lg(7, n)) > 1e-9 for m, n in same + cross))

# 413 事实：定义域/值域/单调性
add("413 y=log₃x 在 (0,+∞) 递增",
    all(lg(a, 3) < lg(b, 3) for a, b in ((0.1, 1), (1, 3), (3, 100))))
add("413 y=log_{1/3}x 在 (0,+∞) 递减",
    all(lg(a, 1 / 3) > lg(b, 1 / 3) for a, b in ((0.1, 1), (1, 3), (3, 100))))
add("413 两函数图象关于 x 轴对称（同点取反）",
    all(abs(lg(x, 3) + lg(x, 1 / 3)) < 1e-12 for x in (0.1, 0.5, 1, 2, 9)))
add("413 都过点 (1,0)", abs(lg(1, 3)) < 1e-15 and abs(lg(1, 1 / 3)) < 1e-15)

passed = sum(1 for r in rep if r["status"] == "PASS")
OUT.parent.mkdir(exist_ok=True)
json.dump({"items": len(rep), "pass": passed, "fail": len(rep) - passed, "report": rep},
          open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(json.dumps({"items": len(rep), "pass": passed, "fail": len(rep) - passed}, ensure_ascii=False))
raise SystemExit(0 if passed == len(rep) else 1)
