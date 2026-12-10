# -*- coding: utf-8 -*-
"""listclosure.py —— 名单式闭合归属补标（325-05 修法）
背景：待决.md 存在「实质闭合四条旧缺口——263-01（…）、265-02（…）、269-01（…）、267-02（…）」形态，
      编号位于「闭合」之后、以「——」引出、顿号分隔，距「闭合」超出切片归属窗口，
      故 slicelabel3 判为 no_own_segment_shared → HOLD（289-02 已记录该缺陷致未闭数虚高）。
修法：仅识别「闭合/实质闭合 + —— + 顿号名单（每一项为 编号（…））」结构，名单内编号判 CLOSED。
      名单外、冒号后「新增：」段一律不吸收，避免过度闭合。
用法：python listclosure.py --map 缺口状态映射_v6.json --out 缺口状态映射_v7.json [--dry]
退出码：0 正常；2 无触发；3 读写异常
"""
import argparse
import io
import json
import os
import re
import sys

ROOT = r"D:\学科知识采集"
PEND = os.path.join(ROOT, "台账", "待决.md")
TOK = re.compile(r"(?<![\d-])(\d{3}-\d{2})(?![\d-])")
# 名单式闭合：闭合 + 可选中英破折号 + 名单，名单止于「；」或「新增」
LIST = re.compile(r"(?:实质)?闭合[^；;：:—–-]{0,12}[：:—–-]{1,4}([^；;]{1,200})")
NEG = re.compile(r"(未|不|仍|仅|部分|歧义|待|缺|无)")


def scan(lines):
    """返回 {编号: (行号, 依据片段)}"""
    out = {}
    for i, ln in enumerate(lines, 1):
        if "闭合" not in ln:
            continue
        for m in LIST.finditer(ln):
            body = m.group(1)
            # 名单以「新增」截断（防把新增缺口误当闭合项）
            body = re.split(r"新增", body)[0]
            # 名单项须形如 编号（…；排除「式引用」（如「新开缺口：132-01（…）」）
            for t in re.finditer(TOK.pattern + r"\s*[（(]?", body):
                k = t.group(1)
                front = ln[max(0, m.start(1) + t.start() - 6): m.start(1) + t.start()]
                if re.search(r"[「“（(]|式|例|引用|候选", front):
                    continue
                ctx = ln[max(0, m.start() - 2): m.start() + 2]
                if NEG.search(ctx):
                    continue
                out.setdefault(k, (i, ln[max(0, m.start() - 10): m.start() + 60]))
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
        if k not in v:
            continue
        if v[k]["status"] == "CLOSED":
            continue
        old = v[k]["status"]
        v[k]["status"] = "CLOSED"
        v[k]["basis"] = "v7:list_closure/line%d" % ln
        v[k]["own"] = 1
        changed.append((k, old, ln, frag[:70]))
    print("名单式命中 %d 个编号；状态变更 %d 条" % (len(hit), len(changed)))
    for k, old, ln, frag in changed:
        print("  %s %s→CLOSED  L%d  %s" % (k, old, ln, frag))
    if not changed:
        print("NO_TRIGGER")
        return 2
    if a.dry:
        print("DRY_RUN 未写盘")
        return 0
    from collections import Counter
    cnt = Counter(x["status"] for x in v.values())
    if os.path.exists(a.out):
        print("OUT_EXISTS 拒绝覆写：%s" % a.out)
        return 3
    with io.open(a.out, "w", encoding="utf-8", newline="") as f:
        json.dump(v, f, ensure_ascii=False, indent=1)
    print("已写入 %s（%d 字节）  统计 OPEN=%d HOLD=%d CLOSED=%d"
          % (a.out, os.path.getsize(a.out), cnt["OPEN"], cnt["HOLD"], cnt["CLOSED"]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
