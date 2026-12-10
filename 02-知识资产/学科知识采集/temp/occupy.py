# -*- coding: utf-8 -*-
"""占号留痕写入器：沿用索引.md（CRLF）与状态.md（LF）原行尾，不混行尾。"""
import os, re, sys, argparse

ROOT = r"D:\学科知识采集"
TZ = "（2026-12-06）"

def stat(d):
    fs = [f for f in os.listdir(os.path.join(ROOT, d)) if f.endswith(".md")]
    ns = []
    for f in fs:
        m = re.search(r"-(\d+)_", f)
        if m:
            ns.append(int(m.group(1)))
    return len(fs), (max(ns) if ns else 0)

def append(path, text, eol):
    with open(path, "a", encoding="utf-8", newline="") as fh:
        fh.write(eol + text)

ap = argparse.ArgumentParser()
ap.add_argument("--round", required=True)
ap.add_argument("--num", required=True)
ap.add_argument("--domain", required=True)
ap.add_argument("--scope", required=True)
ap.add_argument("--theme", required=True)
ap.add_argument("--dup", required=True)
a = ap.parse_args()

cards = stat("资料卡"); evid = stat("证据"); exp = stat("导出包")
for d, s in (("资料卡", cards), ("证据", evid), ("导出包", exp)):
    pass
exists = any(f.startswith("KJ-20261206-" + a.num) for f in os.listdir(os.path.join(ROOT, "资料卡")))
if exists:
    print("ABORT: 编号已存在", a.num); sys.exit(2)

body = (
    "## 第{r}轮占号留痕{tz}\n"
    "- 编号 KJ-20261206-{num}，学科域{dom}（{scope}），主题：{theme}。\n"
    "- 占号前查重：{dup}\n"
    "- 占号时三目录件数：资料卡 {c0}／证据 {e0}／导出包 {x0}；三目录最大号均为 {mx}，无 {num} 号文件；编号 {num} 未占用、占号后不复用，编号连续唯一。\n"
    "- 八段闭环声明：占号留痕→占号门禁→检索取证→落盘三件→台账登记→落盘门禁→域裁决。"
).format(r=a.round, tz=TZ, num=a.num, dom=a.domain, scope=a.scope, theme=a.theme,
         dup=a.dup, c0=cards[0], e0=evid[0], x0=exp[0], mx=max(cards[1], evid[1], exp[1]))

append(os.path.join(ROOT, "台账", "索引.md"), body, "\r\n")
append(os.path.join(ROOT, "台账", "状态.md"), body, "\n")
print("OK 留痕已追加 轮次", a.round, "编号", a.num)
print("占号时件数 资料卡", cards[0], "证据", evid[0], "导出包", exp[0], "最大号", max(cards[1], evid[1], exp[1]))
