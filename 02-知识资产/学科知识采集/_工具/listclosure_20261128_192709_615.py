# -*- coding: utf-8 -*-
"""listclosure.py —— 名单式/段首式闭合归属补标（325-05 修法，v7 生成器）
背景：待决.md 存在四类闭合宣告形态，slicelabel3 的切片归属均取不到，致 v6 漏闭合（假阴性）：
  ① 段首名单：`闭合：167-01（高）、151-01（高，仅书目层）。`
  ② 段首名单（限定）：`闭合书目层：144-01、153-01。`
  ③ 间隔名单：`方法卡271实质闭合四条旧缺口——263-01（…）、265-02（…）`
  ④ 阶段收口：`本阶段闭合267-01（高）、271-01、271-02`
准入：仅上述四形态；名单以「新增」「另立」「留痕」为界截断。
排除：引号内引用（「…」）、"式"举例、计划性表述（优先/拟/计划/将/待）、假阳性讨论行（假阳性/须逐条/进展/候选）。
用法：python listclosure.py [--dry]
退出码：0 正常；2 无变更；3 读写异常/输出已存在
"""
import argparse
import io
import json
import os
import re
import sys
from collections import Counter

ROOT = r"D:\学科知识采集"
PEND = os.path.join(ROOT, "台账", "待决.md")
TOK = re.compile(r"(?<![\d-])(\d{3}-\d{2})(?![\d-])")
PAT = re.compile(
    r"(?:闭合书目层|本阶段闭合|(?:实质)?闭合(?:了|数|[一二三四五六七八九十]+条[^；;：:]{0,10})?)\s*[：:—–-]\s*([^；;]{1,200})")
PAT2 = re.compile(r"本阶段闭合\s*(\d{3}-\d{2}[^；;]{0,160})")
CUT = re.compile(r"新增|另立|留痕|扣留")
REJECT_LINE = re.compile(r"(假阳性|须逐条|进展：|候选|计划|优先|拟于|部分闭合)") 
REJECT_ITEM = re.compile(r"[「“”」]|式|例")


def scan(lines):
    out = {}
    for i, ln in enumerate(lines, 1):
        if "闭合" not in ln or REJECT_LINE.search(ln):
            continue
        for m in list(PAT.finditer(ln)) + list(PAT2.finditer(ln)):
            body = CUT.split(m.group(1))[0]
            for t in TOK.finditer(body):
                k = t.group(1)
                front = body[max(0, t.start() - 6): t.start()]
                if REJECT_ITEM.search(front):
                    continue
                out.setdefault(k, (i, ln[max(0, m.start() - 8): m.start() + 56]))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--map", default=os.path.join(ROOT, "_工具", "缺口状态映射_v6.json"))
    ap.add_argument("--out", default=os.path.join(ROOT, "_工具", "缺口状态映射_v7.json"))
    ap.add_argument("--dry", action="store_true")
    a = ap.parse_args()
    try:
        v = json.load(io.open(a.map, encoding="utf-8"))
        lines = io.open(PEND, encoding="utf-8").read().splitlines()
    except Exception as e:  # noqa
        print("READ_FAIL", e)
        return 3
    hit = scan(lines)
    changed = []
    for k, (ln, frag) in sorted(hit.items()):
        if k not in v or v[k]["status"] == "CLOSED":
            continue
        old = v[k]["status"]
        v[k]["status"] = "CLOSED"
        v[k]["basis"] = "v7:list_closure/line%d" % ln
        v[k]["own"] = 1
        changed.append((k, old, ln, frag[:64]))
    print("名单式命中 %d 个编号；状态变更 %d 条" % (len(hit), len(changed)))
    for k, old, ln, frag in changed:
        print("  %s %-5s→CLOSED  L%-5d %s" % (k, old, ln, frag))
    if not changed:
        print("NO_TRIGGER")
        return 2
    cnt = Counter(x["status"] for x in v.values())
    print("统计：OPEN=%d HOLD=%d CLOSED=%d 合计=%d"
          % (cnt["OPEN"], cnt["HOLD"], cnt["CLOSED"], len(v)))
    if a.dry:
        print("DRY_RUN 未写盘")
        return 0
    if os.path.exists(a.out):
        print("OUT_EXISTS 拒绝覆写：%s" % a.out)
        return 3
    with io.open(a.out, "w", encoding="utf-8", newline="") as f:
        json.dump(v, f, ensure_ascii=False, indent=1)
    print("已写入 %s（%d 字节）" % (a.out, os.path.getsize(a.out)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
