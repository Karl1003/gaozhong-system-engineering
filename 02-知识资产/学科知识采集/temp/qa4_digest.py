# -*- coding: utf-8 -*-
"""消化抽检：三层互不替代对照表实质、证据定级分布。"""
import os, re, glob, sys

ROOT = r"D:\学科知识采集"
lo, hi = int(sys.argv[1]), int(sys.argv[2])


def pick(d, num):
    fs = [p for p in glob.glob(os.path.join(ROOT, d, "*.md")) if os.path.basename(p).startswith("KJ-20261207-" + str(num))]
    return fs[0] if fs else None


def sec(t, name):
    m = re.search(r"## " + name + r"[\s\S]*?(?=\n## |\Z)", t)
    return m.group(0) if m else ""


for n in range(lo, hi + 1):
    cp = pick("资料卡", n)
    ep = pick("证据", n)
    print("=" * 70)
    print("##", n, os.path.basename(cp)[:60] if cp else "MISSING")
    if cp:
        t = open(cp, encoding="utf-8").read()
        s5 = sec(t, "五")
        for ln in [x for x in s5.split("\n") if x.strip().startswith("|")][:5]:
            print("  T|", re.sub(r"\s+", " ", ln)[:150])
        s1 = sec(t, "一")
        body = [x for x in s1.split("\n") if x.strip() and not x.startswith("##")]
        print("  ONE|", re.sub(r"\s+", " ", " ".join(body))[:300])
    if ep:
        e = open(ep, encoding="utf-8").read()
        g = re.findall(r"\|\s*(A−|A-|A|B\+|B)\s*\|", e)
        from collections import Counter
        print("  GRADE|", dict(Counter(g)), "| 条目数", len(re.findall(r"^\|\s*\d+\s*\|", e, re.M)))
