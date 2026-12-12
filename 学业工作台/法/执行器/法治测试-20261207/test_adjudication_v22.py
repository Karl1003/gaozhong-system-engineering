# -*- coding: utf-8 -*-
"""裁定法 v2.4 验收：结构、引用、案例、去重、P/U/台账回放。"""
import os, re
from difflib import SequenceMatcher
from pathlib import Path as _P
_LAWDIR = _P(__file__).resolve().parents[2]

B = str(_LAWDIR / "下位法")
LAW = os.path.join(B, "裁定法.md")
LEDGER = os.path.join(B, "法条空转案例台账.md")
LEGIS = os.path.join(B, "工程立法法.md")

law = open(LAW, encoding="utf8").read()
ledger = open(LEDGER, encoding="utf8").read()
legis = open(LEGIS, encoding="utf8").read()

res = []
def ck(name, ok, detail=""):
    res.append(ok)
    print("[%s] %s %s" % ("PASS" if ok else "FAIL", name, detail))

D = {'零':0,'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9}
def cn(s):
    if s == '十': return 10
    if '十' in s:
        a,b = s.split('十',1)
        return (D[a] if a else 1)*10 + (D[b] if b else 0)
    return D.get(s, 999)

arts = [cn(x) for x in re.findall(r"\*\*第([一二三四五六七八九十]+)条", law)]
uniq = sorted(set(arts))
ck("14 条", len(uniq) == 14 and uniq == list(range(1,15)), "实测 %d 条，编号 %s" % (len(uniq), uniq))
chaps = len(re.findall(r"## 第[一二三四]章", law))
ck("4 章", chaps == 4, "实测 %d 章" % chaps)
m = re.search(r"已定粒度\s*\|\s*(\d+)\s*章\s*(\d+)\s*条", law)
ck("状态块 4章14条", bool(m) and m.group(1) == "4" and m.group(2) == "14", str(m.groups() if m else None))

for r in ["宪法 v3.0 第八、九、十八条", "《工程立法法 v2.2》第二十二条"]:
    ck("引用 " + r, r in law)
ck("引用立法法责任条", "第十七" in law or "第十七、十八条" in law)

nums = sorted(set(int(x) for x in re.findall(r"案例\s*(\d+)", law)))
have = sorted(set(int(x) for x in re.findall(r"###\s*案例\s*(\d+)", ledger)))
ck("案例映射", all(n in have for n in nums), "引用 %s / 台账有 %s" % (nums, have))

def art(text, num):
    m = re.search(r"\*\*第%s条[^\n]*\*\*(.*?)(?=\n\*\*第|\n---|\Z)" % num, text, re.S)
    return re.sub(r"\s+", "", m.group(1)) if m else ""

pairs = [
    ("责任 vs 立法法第十七条", art(law, "十一"), art(legis, "十七")),
    ("救济 vs 立法法第十八条", art(law, "十二"), art(legis, "十八")),
]
for name, a, b in pairs:
    r = SequenceMatcher(None, a, b).ratio() if a and b else 0
    ck("去重 " + name, r < 0.50, "相似度 %.3f" % r)

# 回放
ck("P 五条件齐", all(x in law for x in ["①", "②", "③", "④", "⑤"]))
ck("两次推翻升 U", "同一问题被两次推翻" in law and "升为 U 类" in law)
ck("复核人不得自任", "不得由原裁定人自任" in law)
ck("无台账不算裁定", ("无台账不算裁定" in law) or ("无留痕、无台账的裁定不作依据" in law))
ck("H2 只动作前停", "H2 只在动作前停，其余部分继续" in law)
ck("附则不写替代 v1.0", "替代裁定法 v1.0" not in law)

print("\n合计 %d 项，失败 %d 项" % (len(res), sum(1 for x in res if not x)))
raise SystemExit(0 if all(res) else 1)
