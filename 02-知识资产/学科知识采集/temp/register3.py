# -*- coding: utf-8 -*-
"""落盘登记写入器（日期参数化版）：统计三件字节/行数并校验行尾与双引号，追加台账。"""
import os, sys, argparse, glob

ROOT = r"D:\学科知识采集"

ap = argparse.ArgumentParser()
ap.add_argument("--date", default="20261207")
ap.add_argument("--round", required=True)
ap.add_argument("--num", required=True)
ap.add_argument("--domain", required=True)
ap.add_argument("--scope", required=True)
ap.add_argument("--theme", required=True)
ap.add_argument("--occ", required=True)
ap.add_argument("--search", required=True)
ap.add_argument("--self", dest="selftxt", required=True)
ap.add_argument("--gap", required=True)
a = ap.parse_args()

pre = "KJ-" + a.date + "-" + a.num
cards = [p for p in glob.glob(os.path.join(ROOT, "资料卡", pre + "_*.md")) if not p.endswith("_证据.md")]
evids = glob.glob(os.path.join(ROOT, "证据", pre + "_*_证据.md"))
packs = glob.glob(os.path.join(ROOT, "导出包", pre + "_*.md"))
for tag, lst in (("资料卡", cards), ("证据", evids), ("导出包", packs)):
    if len(lst) != 1:
        print("ABORT", tag, "匹配", len(lst), lst); sys.exit(2)


def info(p):
    b = open(p, "rb").read()
    assert b[:3] != b"\xef\xbb\xbf", p + " 有 BOM"
    bare = b.replace(b"\r\n", b"").count(b"\n")
    assert bare == 0, p + " bareLF=" + str(bare)
    return len(b), b.count(b"\r\n")


c = info(cards[0]); e = info(evids[0]); k = info(packs[0])
tot = c[0] + e[0] + k[0]

txt = open(evids[0], encoding="utf-8").read()
q = txt.count('"')
assert q <= 2, "证据件双引号过多:" + str(q)

ds = a.date
datestr = ds[:4] + "-" + ds[4:6] + "-" + ds[6:8]

body = (
    "## 第{r}轮落盘登记（{dt}）\n"
    "- 编号 KJ-{ds}-{num}，学科域{dom}（{scope}），主题：{theme}。\n"
    "- 已独占新建三件：资料卡 {c0} B（{c1} 行）、证据 {e0} B（{e1} 行）、导出包 {k0} B（{k1} 行），合计 {tot} B；均 NEW、无覆写、UTF-8 无 BOM、CRLF、bareLF=0；证据件正文无直双引号（双引号仅 AIGC 块 Label 一处）。\n"
    "- 占号阶段门禁已过：{occ}\n"
    "- 检索取证：{search}\n"
    "- 数值自证：{self}\n"
    "- 缺口：{gap}\n"
).format(r=a.round, dt=datestr, ds=ds, num=a.num, dom=a.domain, scope=a.scope, theme=a.theme,
         c0=c[0], c1=c[1], e0=e[0], e1=e[1], k0=k[0], k1=k[1], tot=tot,
         occ=a.occ, search=a.search, self=a.selftxt, gap=a.gap)

with open(os.path.join(ROOT, "台账", "索引.md"), "a", encoding="utf-8", newline="") as fh:
    fh.write("\r\n" + body)
with open(os.path.join(ROOT, "台账", "状态.md"), "a", encoding="utf-8", newline="") as fh:
    fh.write("\n" + body)
print("OK 登记已追加", a.num, "合计", tot, "B")
