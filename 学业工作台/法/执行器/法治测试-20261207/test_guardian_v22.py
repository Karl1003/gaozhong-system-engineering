# -*- coding: utf-8 -*-
"""守宪与回执法 v2.4 验收：结构、引用、案例、去重、回执/验收回放。"""
import os, re
from difflib import SequenceMatcher
from pathlib import Path as _P
_LAWDIR = _P(__file__).resolve().parents[2]

B = str(_LAWDIR / "下位法")
LAW = os.path.join(B, "守宪与回执法.md")
LEDGER = os.path.join(B, "法条空转案例台账.md")
TEST = os.path.join(B, "测试与验收法.md")
UPDATE = os.path.join(B, "更新与版本演进法.md")
LEGIS = os.path.join(B, "工程立法法.md")

law = open(LAW, encoding="utf8").read()
ledger = open(LEDGER, encoding="utf8").read()
test = open(TEST, encoding="utf8").read()
update = open(UPDATE, encoding="utf8").read()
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
ck("17 条", len(uniq) == 17 and uniq == list(range(1,18)), "实测 %d 条，编号 %s" % (len(uniq), uniq))
chaps = len(re.findall(r"## 第[一二三四五]章", law))
ck("5 章", chaps == 5, "实测 %d 章" % chaps)
m = re.search(r"已定粒度\s*\|\s*(\d+)\s*章\s*(\d+)\s*条", law)
ck("状态块 5章17条", bool(m) and m.group(1) == "5" and m.group(2) == "17", str(m.groups() if m else None))

for r in ["《测试与验收法》第十九条", "《外包交付法》", "《更新与版本演进法》", "《工程立法法 v2.2》第二十二条"]:
    ck("引用 " + r, r in law)

nums = sorted(set(int(x) for x in re.findall(r"案例\s*(\d+)", law)))
have = sorted(set(int(x) for x in re.findall(r"###\s*案例\s*(\d+)", ledger)))
ck("案例映射", all(n in have for n in nums), "引用 %s / 台账有 %s" % (nums, have))

def art(text, num):
    m = re.search(r"\*\*第%s条[^\n]*\*\*(.*?)(?=\n\*\*第|\n---|\Z)" % num, text, re.S)
    return re.sub(r"\s+", "", m.group(1)) if m else ""

pairs = [
    ("验收登记 vs 测试法第十九条", art(law, "十"), art(test, "十九")),
    ("回执 vs 更新法第七条", art(law, "六"), art(update, "七")),
    ("责任 vs 立法法第十七条", art(law, "十三"), art(legis, "十七")),
]
for name, a, b in pairs:
    r = SequenceMatcher(None, a, b).ratio() if a and b else 0
    ck("去重 " + name, r < 0.50, "相似度 %.3f" % r)

# 回放：只有回执、没有验收登记 → 不得进已验收
def next_state(receipt, checklist, adoption, acceptance):
    if not receipt or not checklist:
        return "未交"
    if not adoption:
        return "已转交-待回执"
    if not acceptance:
        return "已回执-待验收"
    return "已验收"

ck("回执无清单→未交", next_state(True, False, False, False) == "未交")
ck("有回执无 adoption→待回执", next_state(True, True, False, False) == "已转交-待回执")
ck("有回执有 adoption 无验收→待验收", next_state(True, True, True, False) == "已回执-待验收")
ck("有验收登记→已验收", next_state(True, True, True, True) == "已验收")
ck("回执不得代替验收", "回执不得代替验收" in law)
ck("案例6 26 包判未完成", "26 个是未完成" in law)
ck("已删除 48 小时硬时限", "四十八小时" not in law and "48 小时" not in law)
ck("附则不写替代 v2.0", "替代 v2.0" not in law)

print("\n合计 %d 项，失败 %d 项" % (len(res), sum(1 for x in res if not x)))
raise SystemExit(0 if all(res) else 1)
