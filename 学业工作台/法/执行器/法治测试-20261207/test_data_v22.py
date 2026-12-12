# -*- coding: utf-8 -*-
"""数据接口与信息治理法 v2.4 验收：结构、引用、案例、去重、数据规则回放。"""
import os, re
from difflib import SequenceMatcher
from pathlib import Path as _P
_LAWDIR = _P(__file__).resolve().parents[2]

B = str(_LAWDIR / "下位法")
LAW = os.path.join(B, "数据接口与信息治理法.md")
LEDGER = os.path.join(B, "法条空转案例台账.md")
UPDATE = os.path.join(B, "更新与版本演进法.md")
TEST = os.path.join(B, "测试与验收法.md")
CONFLICT = os.path.join(B, "数据冲突登记.md")

law = open(LAW, encoding="utf8").read()
ledger = open(LEDGER, encoding="utf8").read()
update = open(UPDATE, encoding="utf8").read()
test = open(TEST, encoding="utf8").read()
conflict = open(CONFLICT, encoding="utf8").read()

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
ck("20 条", len(uniq) == 20 and uniq == list(range(1,21)), "实测 %d 条，编号 %s" % (len(uniq), uniq))
chaps = len(re.findall(r"## 第[一二三四五六]章", law))
ck("6 章", chaps == 6, "实测 %d 章" % chaps)
m = re.search(r"已定粒度\s*\|\s*(\d+)\s*章\s*(\d+)\s*条", law)
ck("状态块 6章20条", bool(m) and m.group(1) == "6" and m.group(2) == "20", str(m.groups() if m else None))

for r in ["《更新与版本演进法》", "《测试与验收法》第十九条", "《测试与验收法》第二十一条", "《工程立法法 v2.2》第二十二条", "《数据冲突登记 v1.0》"]:
    ck("引用 " + r, r in law)

nums = sorted(set(int(x) for x in re.findall(r"案例\s*(\d+)", law)))
have = sorted(set(int(x) for x in re.findall(r"###\s*案例\s*(\d+)", ledger)))
ck("案例映射", all(n in have for n in nums), "引用 %s / 台账有 %s" % (nums, have))

def art(text, num):
    m = re.search(r"\*\*第%s条[^\n]*\*\*(.*?)(?=\n\*\*第|\n---|\Z)" % num, text, re.S)
    return re.sub(r"\s+", "", m.group(1)) if m else ""

pairs = [
    ("数据版本 vs 更新法第十条", art(law, "十"), art(update, "十")),
    ("删除 vs 更新法第十五条", art(law, "十五"), art(update, "十五")),
    ("档级 vs 测试法第二十一条", art(law, "九"), art(test, "二十一")),
]
for name, a, b in pairs:
    r = SequenceMatcher(None, a, b).ratio() if a and b else 0
    ck("去重 " + name, r < 0.50, "相似度 %.3f" % r)

# 规则回放
ck("C 档不进正式位", "C 档只作线索，不进正式位" in law)
ck("自述与实测冲突以实测", "以实测为准" in law)
ck("未入图不算正式位", "未入图的数据件不算正式位" in law)
ck("同源件键集合检查", "键集合" in law and "字段数" in law)
ck("冲突不静默抹平", "不静默抹平" in law)
ck("冲突样本 3 条", conflict.count("| 1 |") == 1 and conflict.count("| 2 |") == 1 and conflict.count("| 3 |") == 1)
ck("删除依更新法＋字段级清单", "《更新与版本演进法》第十五条" in law and "字段／表级" in law)
ck("附则不写替代 v2.0", "替代 v2.0" not in law)

print("\n合计 %d 项，失败 %d 项" % (len(res), sum(1 for x in res if not x)))
raise SystemExit(0 if all(res) else 1)
