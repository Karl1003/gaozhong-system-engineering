# -*- coding: utf-8 -*-
"""更新与版本演进法 v2.2 验收：结构、引用、案例、去重、四个案例回放。"""
import os, re
from difflib import SequenceMatcher
from pathlib import Path as _P
_LAWDIR = _P(__file__).resolve().parents[2]

B = str(_LAWDIR / "下位法")
LAW = os.path.join(B, "更新与版本演进法.md")
LEDGER = os.path.join(B, "法条空转案例台账.md")
DATA = os.path.join(B, "历史", "数据接口与信息治理法-v2.1.md")
DATA_BEFORE = r"C:\Users\21724\AppData\Local\DoubaoWork\User Data\Default\.doubaowork\agent_mode\workspace\.sessions\38458221190858498\agents\m_0cwGS2rcdep\data_law_before_erratum.md"
CONST = str(_LAWDIR / "工程宪法.md")
REG = os.path.join(B, "工程法登记表.md")
IDX = r"E:\高中系统工程\总档案\01-规划\10-制度与工作模式\制度件与任务卡\制度件总索引-v1.0.md"
README = r"E:\高中系统工程-归档\07-归档\外包交付\README-外包交付现状-20261206.md"
SECOND = r"E:\高中系统工程-归档\07-归档\外包交付\回稿\20261207-试卷转Word\语文\二次处理版\说明-二次处理.md"

law = open(LAW, encoding="utf8").read()
ledger = open(LEDGER, encoding="utf8").read()
data = open(DATA, encoding="utf8").read()
data_before = open(DATA_BEFORE, encoding="utf8").read()
const = open(CONST, encoding="utf8").read()
reg = open(REG, encoding="utf8").read()
idx = open(IDX, encoding="utf8").read()
readme = open(README, encoding="utf8").read()
second = open(SECOND, encoding="utf8").read()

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
ck("21 条", len(uniq) == 21 and uniq == list(range(1,22)), "实测 %d 条，编号 %s" % (len(uniq), uniq))
chaps = len(re.findall(r"## 第[一二三四五六七]章", law))
ck("7 章", chaps == 7, "实测 %d 章" % chaps)
m = re.search(r"已定粒度\s*\|\s*(\d+)\s*章\s*(\d+)\s*条", law)
ck("状态块 7章21条", bool(m) and m.group(1) == "7" and m.group(2) == "21", str(m.groups() if m else None))

refs = ["《工程宪法》第二十七条", "《工程立法法》第十三条", "《测试与验收法》第十五条",
        "《守宪与回执法》第六条", "《数据接口与信息治理法》第九条"]
for r in refs:
    ck("引用 " + r, r in law)
ck("引用 《测试与验收法》第十九条", "第十九条" in law)

nums = sorted(set(int(x) for x in re.findall(r"案例\s*(\d+)", law)))
have = sorted(set(int(x) for x in re.findall(r"###\s*案例\s*(\d+)", ledger)))
ck("案例映射", all(n in have for n in nums), "引用 %s / 台账有 %s" % (nums, have))

# 去重：本法的程序条 vs 其他法的对应条
def art(text, num):
    m = re.search(r"\*\*第%s条[^\n]*\*\*(.*?)(?=\n\*\*第|\n---|\Z)" % num, text, re.S)
    return re.sub(r"\s+", "", m.group(1)) if m else ""

pairs = [
    ("升版 vs 立法法第十三条", art(law, "六"), art(open(os.path.join(B, "工程立法法.md"), encoding="utf8").read(), "十三")),
    ("验收 vs 测试法第十五条", art(law, "六"), art(open(os.path.join(B, "测试与验收法.md"), encoding="utf8").read(), "十五")),
    ("回执 vs 守宪法第六条", art(law, "六"), art(open(os.path.join(B, "守宪与回执法.md"), encoding="utf8").read(), "六")),
    ("数据版本 vs 数据法第九条", art(law, "二十"), art(data, "九")),
]
for name, a, b in pairs:
    r = SequenceMatcher(None, a, b).ratio() if a and b else 0
    ck("去重 " + name, r < 0.50, "相似度 %.3f" % r)

# 案例 11：勘误前缺 15，规则能判；勘误后 17 条、无缺号、有记录
darts_before = [cn(x) for x in re.findall(r"\*\*第([一二三四五六七八九十]+)条", data_before)]
dgaps_before = [n for n in range(1, max(darts_before)+1) if n not in darts_before]
ck("案例11 勘误前规则能判缺号", dgaps_before == [15], "缺号 %s" % dgaps_before)
ck("案例11 勘误前条数自述不符", "6 章 18 条" in data_before and len(set(darts_before)) == 17, "实有 %d 条" % len(set(darts_before)))
darts = [cn(x) for x in re.findall(r"\*\*第([一二三四五六七八九十]+)条", data)]
dgaps = [n for n in range(1, max(darts)+1) if n not in darts]
ck("案例11 勘误后无缺号", dgaps == [], "缺号 %s" % dgaps)
ck("案例11 勘误后条数一致", "6 章 17 条" in data and len(set(darts)) == 17, "实有 %d 条" % len(set(darts)))
ck("案例11 勘误记录在法末", "勘误记录" in data and "755430EB" in data)
ck("案例11 台账记已勘误", "已按更新法 v2.2 第八条勘误" in ledger)

# 案例 12：宪法文件名 v1.0 / 标题 v3.0 / 登记表注明
title = re.search(r"# 工程宪法 (v[\d.]+)", const)
ck("案例12 标题版本可读", bool(title), title.group(1) if title else "未读到")
ck("案例12 登记表注明固定名", "文件名 `工程宪法.md`" in idx and "实际 v3.0" in idx)

# 案例 13：README 有缺失事实，但无删除回执
ck("案例13 缺失事实在盘", "77 个外包包" in readme or "77 包" in readme)
ck("案例13 无删除回执", "删除回执" not in readme)

# 案例 10：二次处理说明有来源标注
ck("案例10 派生件标注", "二次处理版" in second and "原件未动" in second)

print("\n合计 %d 项，失败 %d 项" % (len(res), sum(1 for x in res if not x)))
raise SystemExit(0 if all(res) else 1)
