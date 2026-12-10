# -*- coding: utf-8 -*-
"""常识性核对：历史重号/缺号溯源、本批主题全库查重、缺口总量。"""
import os, re, glob, collections

ROOT = r"D:\学科知识采集"
CARD = os.path.join(ROOT, "资料卡")

allc = glob.glob(os.path.join(CARD, "*.md"))


def num_of(f):
    m = re.search(r"KJ-\d{8}-(\d{3})", os.path.basename(f))
    return int(m.group(1)) if m else None


by = collections.defaultdict(list)
for f in allc:
    n = num_of(f)
    if n:
        by[n].append(os.path.basename(f))

print("== 重号明细 ==")
for n in sorted(by):
    if len(by[n]) > 1:
        print(n, len(by[n]))
        for f in by[n]:
            print("   ", f[:110])

print("== 487/488 任意命名检索 ==")
hit = [os.path.basename(p) for p in glob.glob(os.path.join(CARD, "*")) if ("487" in os.path.basename(p) or "488" in os.path.basename(p))]
print(len(hit))
for h in hit[:10]:
    print("   ", h[:120])

print("== 本批主题全库命中（排除本批号）==")
TOPICS = [
    ("493", ["信号转导", "第二信使", "受体酪氨酸激酶"]),
    ("494", ["同调", "链复形", "单纯复形"]),
    ("495", ["布朗运动", "伊藤", "随机微分"]),
    ("496", ["音节", "音位配列", "响度"]),
    ("497", ["纠错码", "汉明", "码距"]),
    ("498", ["相变", "临界指数", "普适类", "重整化"]),
    ("499", ["晶体场", "分裂能", "配体"]),
    ("500", ["物种形成", "生殖隔离", "基因流"]),
    ("501", ["期权", "无套利", "布朗"]),
    ("502", ["通感", "移觉", "移就"]),
]
batch = set("KJ-20261207-" + s for s in [str(i) for i in range(493, 503)])
for num, kws in TOPICS:
    print("--", num)
    for kw in kws:
        hits = []
        for f in allc:
            if os.path.basename(f).startswith("KJ-20261207-" + num):
                continue
            try:
                t = open(f, encoding="utf-8", errors="ignore").read()
            except Exception:
                continue
            c = t.count(kw)
            if c:
                hits.append((c, os.path.basename(f)[:80]))
        hits.sort(reverse=True)
        print("   %s: %d 文件 / %d 处 | top: %s" % (kw, len(hits), sum(h[0] for h in hits), [h[1][:46] for h in hits[:2]]))

print("== 缺口总量 ==")
wg = collections.Counter()
tot = 0
for f in allc:
    t = open(f, encoding="utf-8", errors="ignore").read()
    m = re.findall(r"W-(\d{3})-(\d{2})", t)
    if m:
        tot += len(set(m))
print("缺口条目合计约", tot)

print("== 本批卡字节与行数复算 ==")
for n in [str(i) for i in range(493, 503)]:
    fs = [p for p in allc if os.path.basename(p).startswith("KJ-20261207-" + n)]
    for p in fs:
        b = open(p, "rb").read()
        print(n, os.path.basename(p).split("_")[-1][:22], len(b), "B", b.count(b"\r\n"), "行")
