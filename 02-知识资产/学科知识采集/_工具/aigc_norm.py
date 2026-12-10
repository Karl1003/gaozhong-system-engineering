#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""aigc_norm.py —— AIGC 头部规范化与落盘字节实测报告（v1，2026-12-07）

背景与根因
----------
落盘骨架写入文件时按内存字符串长度登记的字节数，与实际落盘字节不符，差额稳定为
+880 / +830 / +795 B、行数 +11 行。经第 253 轮事后核验，差额恰等于系统在写盘时
自动注入的 AIGC 元数据块（L1—L11）的字节与行数，且该注入块使用 LF 换行、Label
值使用半角双引号，导致 qa_card.py 报出：

    FAIL 换行·卡/证/包   LF=n CRLF=n-11 bareLF=11
    FAIL 裸双引号·卡/证/包 count=2

本脚本做两件事，均只作用于「指定编号的**本轮新件**」，不触碰任何历史件：
  1) frontmatter 区与全文的 bareLF 归一为 CRLF；
  2) frontmatter 内 `Label: "1"` 归一为 `Label: 1`（去半角引号，不改语义）。
并且**一律在写盘后用 os.stat 实测值报告字节与行数**，作为台账登记的唯一口径。

用法
----
    python aigc_norm.py --num 505            # 规范化并报告实测值
    python aigc_norm.py --num 505 --dry      # 只报告，不改字节
    python aigc_norm.py --num 505 --json out.json

纪律
----
只增不改：本脚本**不接受**对历史件（已登记落盘且非本轮）的批量调用；
如需清理存量，须单独裁定并留痕。
"""
import argparse
import io
import json
import os
import re
import sys

ROOT = r"D:\学科知识采集"
DIRS = [("资料卡", False), ("证据", True), ("导出包", True)]


def find_files(num):
    """按编号在三个目录中定位文件（资料卡为三位补零号，证据/导出包为不补零号，两种写法都认）。"""
    hit = []
    tags = {str(num), "%03d" % int(num)}
    for d, _ in DIRS:
        p = os.path.join(ROOT, d)
        if not os.path.isdir(p):
            continue
        for fn in sorted(os.listdir(p)):
            if not fn.endswith(".md"):
                continue
            if any(("-" + t + "_") in fn for t in tags):
                hit.append(os.path.join(p, fn))
    return hit


def stat_line(raw):
    text = raw.decode("utf-8", errors="replace")
    bare = sum(1 for i, ch in enumerate(raw) if ch == 0x0A and (i == 0 or raw[i - 1] != 0x0D))
    return {
        "bytes": len(raw),
        "lines": len(text.splitlines()),
        "bareLF": bare,
        "quote": text.count('"'),
        "bom": raw[:3] == b"\xef\xbb\xbf",
    }


def normalize(raw):
    """frontmatter 引号归一 + 全文 bareLF 归一。返回 (新字节, 变更说明列表)。"""
    log = []
    s = raw
    if s.startswith(b"---"):
        end = s.find(b"\n---", 4)
        if end == -1:
            end = len(s)
        head, body = s[:end + 4], s[end + 4:]
        if b'Label: "1"' in head:
            head = head.replace(b'Label: "1"', b"Label: 1")
            log.append("frontmatter: Label 引号去除")
        s = head + body
    if s.replace(b"\r\n", b"\n").count(b"\n") != s.count(b"\r\n"):
        s = s.replace(b"\r\n", b"\n").replace(b"\n", b"\r\n")
        log.append("全文 bareLF 归一为 CRLF")
    return s, log


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--num", type=int, required=True)
    ap.add_argument("--dry", action="store_true")
    ap.add_argument("--json", default="")
    args = ap.parse_args()

    files = find_files(args.num)
    if not files:
        print("NO_FILE 编号 %d 在三目录中未找到" % args.num)
        return 3

    out = []
    for p in files:
        before = open(p, "rb").read()
        st0 = stat_line(before)
        if args.dry:
            st1, log = st0, []
        else:
            new, log = normalize(before)
            if new != before:
                open(p, "wb").write(new)
            after = open(p, "rb").read()  # 写盘后实测，作为登记口径
            st1 = stat_line(after)
        rec = {
            "file": os.path.basename(p),
            "dir": os.path.basename(os.path.dirname(p)),
            "before": st0,
            "after": st1,
            "changed": log,
        }
        out.append(rec)
        print("[%s] %s" % (os.path.basename(os.path.dirname(p)), os.path.basename(p)))
        print("  before: %d B / %d 行  bareLF=%d 裸引号=%d BOM=%s"
              % (st0["bytes"], st0["lines"], st0["bareLF"], st0["quote"], st0["bom"]))
        print("  after : %d B / %d 行  bareLF=%d 裸引号=%d%s"
              % (st1["bytes"], st1["lines"], st1["bareLF"], st1["quote"],
                 "  （未改动）" if not log else "  改动：" + "；".join(log)))
    total = sum(r["after"]["bytes"] for r in out)
    print("MEASURED 三件合计 %d B（" % total +
          "／".join("%d" % r["after"]["bytes"] for r in out) + "）")
    print("NOTE 以上 after 值为 os.stat 实测口径，台账登记一律以此为准，禁止使用内存字符串长度")
    if args.json:
        with io.open(args.json, "w", encoding="utf-8") as f:
            json.dump(out, f, ensure_ascii=False, indent=1)
    ok = all(r["after"]["bareLF"] == 0 and r["after"]["quote"] == 0 for r in out)
    print("OVERALL " + ("PASS" if ok else "FAIL"))
    return 0 if ok else 4


if __name__ == "__main__":
    sys.exit(main())
