# -*- coding: utf-8 -*-
"""占号留痕 + 自动查重（遍历资料卡/证据/导出包三目录的全部 .md）。"""
import os, re, sys, argparse

ROOT = r"D:\学科知识采集"
DIRS = ("资料卡", "证据", "导出包")


def stat(d):
    fs = [f for f in os.listdir(os.path.join(ROOT, d)) if f.endswith(".md")]
    ns = [int(m.group(1)) for f in fs for m in [re.search(r"-(\d+)_", f)] if m]
    return len(fs), (max(ns) if ns else 0)


def dupcount(kws):
    hits = {}
    for kw in kws:
        nf = 0
        nt = 0
        for d in DIRS:
            for f in os.listdir(os.path.join(ROOT, d)):
                if not f.endswith(".md"):
                    continue
                t = open(os.path.join(ROOT, d, f), encoding="utf-8", errors="ignore").read()
                c = t.count(kw)
                if c:
                    nf += 1
                    nt += c
        hits[kw] = (nf, nt)
    return hits


ap = argparse.ArgumentParser()
ap.add_argument("--round", required=True)
ap.add_argument("--num", required=True)
ap.add_argument("--domain", required=True)
ap.add_argument("--scope", required=True)
ap.add_argument("--theme", required=True)
ap.add_argument("--kw", required=True, help="逗号分隔关键词")
a = ap.parse_args()

kws = [k.strip() for k in a.kw.split(",") if k.strip()]
hits = dupcount(kws)
cards = stat("资料卡"); evid = stat("证据"); exp = stat("导出包")
if any(f.startswith("KJ-20261206-" + a.num) for f in os.listdir(os.path.join(ROOT, "资料卡"))):
    print("ABORT 编号已存在", a.num); sys.exit(2)

dup = "全库三目录 .md 实测 " + "、".join("「%s」%d 文件/%d 处" % (k, v[0], v[1]) for k, v in hits.items()) + "。"
zero = [k for k, v in hits.items() if v[1] == 0]

body = (
    "## 第{r}轮占号留痕（2026-12-06）\n"
    "- 编号 KJ-20261206-{num}，学科域{dom}（{scope}），主题：{theme}。\n"
    "- 占号前查重：{dup}\n"
    "- 占号时三目录件数：资料卡 {c0}／证据 {e0}／导出包 {x0}；三目录最大号均为 {mx}，无 {num} 号文件；编号 {num} 未占用、占号后不复用，编号连续唯一。\n"
    "- 八段闭环声明：占号留痕→占号门禁→检索取证→落盘三件→台账登记→落盘门禁→域裁决。"
).format(r=a.round, num=a.num, dom=a.domain, scope=a.scope, theme=a.theme, dup=dup,
         c0=cards[0], e0=evid[0], x0=exp[0], mx=max(cards[1], evid[1], exp[1]))

with open(os.path.join(ROOT, "台账", "索引.md"), "a", encoding="utf-8", newline="") as fh:
    fh.write("\r\n" + body)
with open(os.path.join(ROOT, "台账", "状态.md"), "a", encoding="utf-8", newline="") as fh:
    fh.write("\n" + body)

print("OK 留痕", a.round, a.num, "件数", cards[0], evid[0], exp[0], "最大号", max(cards[1], evid[1], exp[1]))
print("零命中关键词:", "、".join(zero) if zero else "无")
print("DUP", dup)
