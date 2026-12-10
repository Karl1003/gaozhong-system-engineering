# -*- coding: utf-8 -*-
"""缺号溯源：487/488 归属、49-99 号段构成、台账与目录一致性。"""
import os, re, glob, collections

ROOT = r"D:\学科知识采集"
CARD = os.path.join(ROOT, "资料卡")
idx = open(os.path.join(ROOT, "台账", "索引.md"), encoding="utf-8").read()
sta = open(os.path.join(ROOT, "台账", "状态.md"), encoding="utf-8").read()

print("== 索引中 225-250 轮登记块 ==")
for m in re.finditer(r"## 第(\d+)轮落盘登记（([\d-]+)）\n- 编号 KJ-(\d{8})-(\d{3})", idx):
    r, dt, ds, num = int(m.group(1)), m.group(2), m.group(3), m.group(4)
    if 225 <= r <= 250:
        print("轮%d 日期%s 编号 KJ-%s-%s" % (r, dt, ds, num))

print("== 索引中提及 487/488 ==")
print("487:", idx.count("487"), "488:", idx.count("488"))

print("== 资料卡目录命名构成 ==")
allc = glob.glob(os.path.join(CARD, "*.md"))
kjk = [p for p in allc if re.search(r"KJ-\d{8}-\d{3}", os.path.basename(p))]
other = [p for p in allc if p not in set(kjk)]
print("总", len(allc), "KJ规范名", len(kjk), "其他", len(other))
pref = collections.Counter(os.path.basename(p).split("_")[0] for p in other)
print("其他前缀 top:", pref.most_common(8))
for p in other[:5]:
    print("   样例:", os.path.basename(p)[:100])

print("== 号段分布 ==")
ids = sorted({int(re.search(r"KJ-\d{8}-(\d{3})", os.path.basename(p)).group(1)) for p in kjk})
seg = []
s = ids[0]
prev = ids[0]
for v in ids[1:]:
    if v != prev + 1:
        seg.append((s, prev))
        s = v
    prev = v
seg.append((s, prev))
print("连续段:", seg)

print("== 状态件末三块 ==")
parts = sta.split("## 第")
print("状态块数", len(parts) - 1)
print(("## 第" + parts[-1])[:600])
