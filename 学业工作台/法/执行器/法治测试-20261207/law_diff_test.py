# -*- coding: utf-8 -*-
import re, os, difflib
from pathlib import Path as _P
_LAWDIR = _P(__file__).resolve().parents[2]

BASE = str(_LAWDIR / "下位法")
OUT22 = os.path.join(BASE, "历史", "外包交付法-v2.2.md")
OUT23 = os.path.join(BASE, "外包交付法.md")
TEST = os.path.join(BASE, "测试与验收法.md")
LEDGER = os.path.join(BASE, "法条空转案例台账.md")

def arts(path):
    t = open(path, encoding="utf8").read()
    ms = re.findall(r"\*\*(第[一二三四五六七八九十]+条[^*]*)\*\*(.*?)(?=\n\*\*第|\n---|\Z)", t, re.S)
    return {m[0].split("（")[0]: re.sub(r"\s+", "", m[1]) for m in ms}

def ratio(a, b):
    return round(difflib.SequenceMatcher(None, a, b, autojunk=False).ratio(), 3)

A22, A23, T = arts(OUT22), arts(OUT23), arts(TEST)
pairs = [
    ("三步验收", "第十三条", "第十五条"),
    ("抽核", "第十四条", "第十八条"),
    ("自述与实测", "第十五条", "第二十一条"),
    ("救济", "第二十一条", "第二十二条"),
]
print("== 重复度（1.0=同文） ==")
for name, oa, ta in pairs:
    print("%-8s v2.2 %s vs 测试法 %s = %.3f | v2.5 = %.3f" % (
        name, oa, ta, ratio(A22.get(oa, ""), T.get(ta, "")), ratio(A23.get(oa, ""), T.get(ta, ""))))

print("\n== v2.5 条款引用检查 ==")
t23 = open(OUT23, encoding="utf8").read()
for ref in ["《测试与验收法》第十五条", "《测试与验收法》第十八条", "《测试与验收法》第二十一条", "《测试与验收法》第二十二条", "《工程立法法 v2.2》第二十二条"]:
    print(ref, ref in t23)

print("\n== 案例映射 ==")
nums = sorted(set(int(x) for x in re.findall(r"案例\s*(\d+)", t23)))
lt = open(LEDGER, encoding="utf8").read()
have = sorted(set(int(x) for x in re.findall(r"###\s*案例\s*(\d+)", lt)))
print("v2.5 引用", nums, "台账有", have, "缺", [n for n in nums if n not in have])
