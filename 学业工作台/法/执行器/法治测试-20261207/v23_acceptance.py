# -*- coding: utf-8 -*-
"""v2.3 验收：条数、引用、案例、模板、登记、历史备份六项。"""
import os, re
from pathlib import Path as _P
_LAWDIR = _P(__file__).resolve().parents[2]

B = str(_LAWDIR / "下位法")
LAW = os.path.join(B, "外包交付法.md")
TPL = os.path.join(B, "外包派单包模板.md")
REG = os.path.join(B, "工程法登记表.md")
IDX = os.path.join(B, "历史", "INDEX.md")
LEDGER = os.path.join(B, "法条空转案例台账.md")

law = open(LAW, encoding="utf8").read()
tpl = open(TPL, encoding="utf8").read()
reg = open(REG, encoding="utf8").read()
idx = open(IDX, encoding="utf8").read()
ledger = open(LEDGER, encoding="utf8").read()

res = []
def ck(name, ok, detail=""):
    res.append(ok)
    print("[%s] %s %s" % ("PASS" if ok else "FAIL", name, detail))

arts = re.findall(r"\*\*第([一二三四五六七八九十]+)条", law)
ck("24 条", len(arts) == 24, "实测 %d 条" % len(arts))

chaps = re.findall(r"## (第[一二三四五六七]章)", law)
ck("7 章", len(chaps) == 7, "实测 %d 章" % len(chaps))

for ref in ["《测试与验收法》第十五条", "《测试与验收法》第十八条", "《测试与验收法》第二十一条", "《测试与验收法》第二十二条", "《工程立法法 v2.2》第二十二条"]:
    ck("引用 " + ref, ref in law)

nums = sorted(set(int(x) for x in re.findall(r"案例\s*(\d+)", law)))
have = sorted(set(int(x) for x in re.findall(r"###\s*案例\s*(\d+)", ledger)))
ck("案例映射", all(n in have for n in nums), "引用 %s / 台账有 %s" % (nums, have))

need_tpl = ["【执行者与路由理由】", "【交付形态】", "证据件", "落位声明须列", "报告最小化", "脚本复跑", "二次处理后收下", "不入库"]
miss = [x for x in need_tpl if x not in tpl]
ck("模板 v1.2 字段", not miss, "缺 %s" % miss if miss else "八项齐")

ck("登记表 v2.5", "外包交付法 | 专项法律 | **v2.5**" in reg and "外包交付法 v2.5" in reg)
ck("登记表无 v2.2 现行行", "外包交付法 v2.2 |" not in reg)
ck("历史 v2.2 备份", os.path.exists(os.path.join(B, "历史", "外包交付法-v2.2.md")))
ck("历史 v2.3 备份", os.path.exists(os.path.join(B, "历史", "外包交付法-v2.3.md")))
ck("根目录 v2.2 已移走", not os.path.exists(os.path.join(B, "外包交付法-v2.2.md")))
ck("历史 INDEX 记 v2.2", "外包交付法 v2.2（2026-12-07 升 v2.3）" in idx)

print("\n合计 %d 项，失败 %d 项" % (len(res), sum(1 for x in res if not x)))
raise SystemExit(0 if all(res) else 1)
