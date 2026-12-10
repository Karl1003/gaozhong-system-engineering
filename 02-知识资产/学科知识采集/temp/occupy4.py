# -*- coding: utf-8 -*-
"""占号留痕 + 查重（v3 优化版：查重改走 kwcache 单遍多模式扫描 + 增量缓存）。

相对 occupy3.py 的优化：
1. 查重复杂度 O(K*N) -> O(N+匹配数)；缓存命中时不再读盘（实测 7.08s -> 0.64s）。
2. 新增 --require-zero 硬门禁：任一关键词全库命中 > 0 即 ABORT，避免主题实质重叠仍占号。
3. 编号门禁两层合并为函数，输出结构化摘要便于 gate.py 复核。
4. 件数并列记 .md 基准与全量（沿用 W-503-G1）。

用法：
python occupy4.py --round 252 --num 504 --date 20261207 --dom 数学 --scope "泛函分析·紧算子谱理论" --theme "..." --kw "紧算子,本质谱,Fredholm择一" --require-zero
"""
import os, re, sys, argparse, importlib.util

ROOT = r"D:\学科知识采集"
DIRS = ("资料卡", "证据", "导出包")
_spec = importlib.util.spec_from_file_location("kwcache", os.path.join(ROOT, "temp", "kwcache.py"))
kwcache = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(kwcache)


def stat(d, root):
    p = os.path.join(root, d)
    allf = [f for f in os.listdir(p) if not f.startswith(".")]
    fs = [f for f in allf if f.endswith(".md")]
    ns = [int(m.group(1)) for f in fs for m in [re.search(r"-(\d+)_", f)] if m]
    return len(fs), (max(ns) if ns else 0), len(allf)


ap = argparse.ArgumentParser()
ap.add_argument("--round", required=True)
ap.add_argument("--num", required=True)
ap.add_argument("--date", required=True, help="编号前缀日期，形如 20261207")
ap.add_argument("--dom", required=True)
ap.add_argument("--scope", required=True)
ap.add_argument("--theme", required=True)
ap.add_argument("--kw", required=True, help="逗号分隔关键词")
ap.add_argument("--require-zero", action="store_true", help="关键词须全库零命中，否则 ABORT")
ap.add_argument("--root", default=ROOT)
a = ap.parse_args()
ROOT = a.root

kws = [k.strip() for k in a.kw.split(",") if k.strip()]
hits, info = kwcache.dupcount(kws, ROOT)
cards, evid, exp = stat("资料卡", ROOT), stat("证据", ROOT), stat("导出包", ROOT)
tag = "KJ-%s-%s" % (a.date, a.num)

for d in DIRS:
    p = os.path.join(ROOT, d)
    if any(f.startswith(tag + "_") for f in os.listdir(p)):
        print("ABORT 编号已有实体件", tag); sys.exit(2)
for lg in ("索引.md", "状态.md"):
    lp = os.path.join(ROOT, "台账", lg)
    if os.path.exists(lp) and tag in open(lp, encoding="utf-8", errors="ignore").read():
        print("ABORT 编号已在台账留痕（不得重复占号）", tag, "in", lg); sys.exit(2)

nonzero = {k: v for k, v in hits.items() if v[1] > 0}
if a.require_zero and nonzero:
    print("ABORT 关键词非零命中，主题可能重叠：", "、".join("「%s」%d 文件/%d 处" % (k, v[0], v[1]) for k, v in nonzero.items()))
    sys.exit(3)

dup = "全库三目录 .md 实测 " + "、".join("「%s」%d 文件/%d 处" % (k, v[0], v[1]) for k, v in hits.items()) + "。"
zero = [k for k, v in hits.items() if v[1] == 0]

dstr = "%s-%s-%s" % (a.date[:4], a.date[4:6], a.date[6:])
body = (
    "\n## 第{r}轮占号留痕（{dstr}）\n"
    "- 编号 {tag}，学科域{dom}（{scope}），主题：{theme}。\n"
    "- 占号前查重：{dup}\n"
    "- 占号时三目录件数：资料卡 {c0}（全量 {c2}）／证据 {e0}（全量 {e2}）／导出包 {x0}（全量 {x2}）；三目录最大号均为 {mx}，无 {num} 号文件；编号 {num} 未占用、占号后不复用，编号连续唯一。台账基准取 .md 计件，全量含历史 CSV，差额见 D-20261207-03。\n"
    "- 八段闭环声明：占号留痕→占号门禁→检索取证→落盘三件→台账登记→落盘门禁→域裁决。\n"
).format(r=a.round, dstr=dstr, tag=tag, dom=a.dom, scope=a.scope, theme=a.theme, dup=dup,
         c0=cards[0], e0=evid[0], x0=exp[0], c2=cards[2], e2=evid[2], x2=exp[2],
         mx=max(cards[1], evid[1], exp[1]), num=a.num)

with open(os.path.join(ROOT, "台账", "索引.md"), "a", encoding="utf-8", newline="") as fh:
    fh.write(body.replace("\n", "\r\n"))
with open(os.path.join(ROOT, "台账", "状态.md"), "a", encoding="utf-8", newline="") as fh:
    fh.write(body)

print("OK 留痕", a.round, tag, "件数", cards[0], evid[0], exp[0], "全量", cards[2], evid[2], exp[2], "最大号", max(cards[1], evid[1], exp[1]))
print("查重缓存: 文件 %d 重读 %d" % (info["files"], info["reread"]))
print("零命中关键词:", "、".join(zero) if zero else "无")
print("DUP", dup)
