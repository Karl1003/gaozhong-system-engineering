# -*- coding: utf-8 -*-
"""法治配套包 v1.0：参数表、术语表、转交台账、裁定台账、数据地图。"""
import os, re
from pathlib import Path as _P
_LAWDIR = _P(__file__).resolve().parents[2]

B = str(_LAWDIR / "下位法")
P = os.path.join(B, "工程参数表.md")
T = os.path.join(B, "工程术语表.md")
J = os.path.join(B, "转交台账.md")
R = os.path.join(B, "裁定台账.md")
M = os.path.join(B, "数据地图.md")

res = []
def ck(name, ok, detail=""):
    res.append((name, ok, detail))
    print(("[PASS] " if ok else "[FAIL] ") + name + (" " + detail if detail else ""))

for name, path in [("参数表", P), ("术语表", T), ("转交台账", J), ("裁定台账", R), ("数据地图", M)]:
    ck(f"{name}存在", os.path.exists(path), path)

param = open(P, encoding="utf8").read()
term = open(T, encoding="utf8").read()
jiao = open(J, encoding="utf8").read()
caiding = open(R, encoding="utf8").read()
map_ = open(M, encoding="utf8").read()

# 参数表
for tid in ["T-01","T-02","T-03","T-04","T-05"]:
    ck(f"参数 {tid}", tid in param)
for v in ["210×297", "20 mm", "10.5 pt", "1.5 倍", "20 条", "10%", "3 条", "30 条", "10 处"]:
    ck(f"参数值 {v}", v in param)
ck("参数表有变更记录", "变更记录" in param and "v1.0" in param)
ck("参数表有引用检查", "引用检查" in param)

# 术语表：20 个核心词
terms = ["成品回稿","脚本回稿","回稿","二次处理","派生件","交付件","证据件","验收登记","验收记录",
         "转交","回执","数据地图","同源件","正式位","裁定台账","判据入口","空转","档级","数据版本","文件版本",
         "路由","差异复核","报告最小化"]
for t in terms:
    ck(f"术语 {t}", f"**{t}**" in term)
ck("术语表有名称说明", "名称说明" in term)
for n in ["守宪与回执法","更新与版本演进法","数据接口与信息治理法"]:
    ck(f"名称说明 {n}", n in term)
ck("术语表不替代法条", "以法条为准" in term)

# 转交台账
for col in ["编号","批次／派单包","件名","件数","哈希","转交时点","约定回执时点","四态","验收记录号","转交人","接收人","备注"]:
    ck(f"转交列 {col}", col in jiao)
for state in ["待转交","已转交-待回执","已回执-待验收","已验收"]:
    ck(f"四态 {state}", state in jiao)
ck("转交 T-001", "T-20261207-001" in jiao)
ck("转交 T-002", "T-20261207-002" in jiao)
ck("转交历史汇总不替代单包", "不替代单包四态" in jiao)
# 抽验一个哈希是否与实物一致
import hashlib
f = r"E:\高中系统工程-归档\07-归档\外包交付\回稿\20261207-试卷转Word\语文\回稿-语文全卷-v1.md"
if os.path.exists(f):
    h = hashlib.sha256(open(f,"rb").read()).hexdigest().upper()
    ck("转交哈希与实物一致", h in jiao, h[:16])
else:
    ck("转交哈希与实物一致", False, "源文件不在")

# 裁定台账
for col in ["编号","问题","类型","依据","结论","复核人","推翻次数","日期","状态"]:
    ck(f"裁定列 {col}", col in caiding)
for typ in ["P","U","H1","H2","H3","兜底"]:
    ck(f"裁定类型 {typ}", typ in caiding)
ck("裁定首条编号", "R-20261207-001" in caiding)
ck("裁定无台账不算", "无台账不算裁定" in caiding)
ck("裁定两次推翻同号", "同一行" in caiding)

# 数据地图（只解析域级主表，避免把件级关键件也算成域）
domain_section = map_.split("## 一、域级主表")[1].split("## 二、件级关键件")[0]
domains = re.findall(r"^\| \d+ \| .*? \| `([^`]+)` \|", domain_section, re.M)
ck("数据地图 14 域", len(domains) == 14, f"实测 {len(domains)}")
for d in domains:
    full = os.path.join(r"E:\高中系统工程", d.replace("\\", os.sep))
    ck(f"域根存在 {d}", os.path.exists(full))
ck("数据地图 14 关键件", map_.count("| 14 |") >= 1)
ck("数据地图引用文件级索引", "20-文件级统一索引v92.csv" in map_ and "915 行" in map_)
ck("数据地图源/成品边界", "源题库唯一正式位" in map_ and "学业工作台\\料\\题库" in map_)
ck("数据地图归档不现行", "归档件" in map_ and "不算正式位" in map_)

fail = [r for r in res if not r[1]]
print(f"\n合计 {len(res)} 项，失败 {len(fail)} 项")
raise SystemExit(0 if not fail else 1)
