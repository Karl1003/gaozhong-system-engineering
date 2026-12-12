# -*- coding: utf-8 -*-
"""现行法条文编号与状态块条数一致性检查。"""
import os, re
from pathlib import Path as _P
_LAWDIR = _P(__file__).resolve().parents[2]

B = str(_LAWDIR / "下位法")
files = [
    "工程立法法.md",
    "守宪与回执法.md",
    "裁定法.md",
    "测试与验收法.md",
    "外包交付法.md",
    "更新与版本演进法.md",
    "数据接口与信息治理法.md",
]

D = {'零':0,'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9}
def cn2int(s):
    if s == '十': return 10
    if '十' in s:
        a,b = s.split('十',1)
        return (D[a] if a else 1)*10 + (D[b] if b else 0)
    return D.get(s, 999)

for fn in files:
    p = os.path.join(B, fn)
    t = open(p, encoding='utf8').read()
    nums = [cn2int(x) for x in re.findall(r"\*\*第([一二三四五六七八九十]+)条", t)]
    uniq = sorted(set(nums))
    gaps = [n for n in range(1, max(uniq)+1) if n not in uniq] if uniq else []
    m = re.search(r"已定粒度\s*\|\s*(\d+)\s*章\s*(\d+)\s*条", t)
    claim = (int(m.group(1)), int(m.group(2))) if m else None
    chaps = len(re.findall(r"## 第[一二三四五六七八九十]+章", t))
    print(fn)
    print("  条：%d 个，编号 %d–%d，缺 %s" % (len(nums), min(uniq) if uniq else 0, max(uniq) if uniq else 0, gaps or "无"))
    print("  章：正文 %d，状态块 %s" % (chaps, claim[0] if claim else "未写"))
    print("  条数：正文 %d，状态块 %s" % (max(uniq) if uniq else 0, claim[1] if claim else "未写"))
    if claim and (chaps != claim[0] or (max(uniq) if uniq else 0) != claim[1] or gaps):
        print("  [FAIL] 状态块与正文不一致")
    else:
        print("  [PASS]")
