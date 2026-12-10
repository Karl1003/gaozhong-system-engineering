# -*- coding: utf-8 -*-
"""
build_cheatsheet.py  核心速查折页（约 20 页随身打印版）

只收四类速查内容，其余留给全本 A4-纯文本稿.txt：
    一、编号总表（00 册全部表格：文献编号 + EN 术语编号）
    二、概念词典（02 册全册：33 概念六行制，条数由脚本实读统计）
    三、方法总览（04 册：方法总览表，条数由脚本实读统计）
    四、案例横表（07 册：横向对照表 6 例）

依赖
    复用 build_a4 的 wrap / parse_table_block / transform_file
"""

import io
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_a4

WIDTH = 40
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def collect_table_blocks(path):
    """收集文件里所有表格块（连续含 | 的非标题行）。"""
    lines = io.open(path, encoding="utf-8").read().split("\n")
    blocks, cur = [], []
    for ln in lines:
        s = ln.strip()
        if "|" in s and not s.startswith("#") and not s.startswith(">"):
            cur.append(ln)
        else:
            if cur:
                blocks.append(cur)
                cur = []
    if cur:
        blocks.append(cur)
    return blocks


def block_header(blk):
    for ln in blk:
        if not build_a4.is_table_sep(ln):
            s = ln.strip().strip("|")
            if s:
                return [c.strip() for c in s.split("|")]
    return []


def main():
    out = []
    out.append("═" * WIDTH)
    out.append("核心速查折页（约 20 页随身打印版）")
    out.append("═" * WIDTH)
    out.append("")
    out.append("说明：本折页只收四类速查——编号总表、概念")
    out.append("词典、方法总览、案例横表。深查请翻全本")
    out.append("A4-纯文本稿.txt 与各源层分册。")
    out.append("")

    # 一、编号总表（00 的全部表格，按表头去重）
    out.append("■ 一、编号总表（来自 00 册）")
    out.append("─" * WIDTH)
    seen = set()
    for blk in collect_table_blocks(os.path.join(ROOT, "references/00-编号总表.md")):
        h = block_header(blk)
        key = "、".join(h)
        if key in seen:
            continue
        seen.add(key)
        out.extend(build_a4.parse_table_block(blk))
    out.append("")

    # 二、概念词典（02 全册）
    c02 = io.open(os.path.join(ROOT, "references/02-核心概念与维度.md"), encoding="utf-8").read()
    n_con = len(re.findall(r"^### （[一二三四五六七八九十]+）", c02, re.M))
    out.append("■ 二、概念词典（%d · 来自 02 册）" % n_con)
    out.append("─" * WIDTH)
    out.extend(build_a4.transform_file(os.path.join(ROOT, "references/02-核心概念与维度.md"), ""))
    out.append("")

    # 三、方法总览（04 的方法总览表）
    n_m = 0
    for blk in collect_table_blocks(os.path.join(ROOT, "references/04-方法论工具箱.md")):
        ht = "、".join(block_header(blk))
        if "方法" in ht and "一句话" in ht:
            n_m = max(n_m, len([b for b in blk if not build_a4.is_table_sep(b)]) - 1)
    out.append("■ 三、方法总览（%d · 来自 04 册）" % n_m)
    out.append("─" * WIDTH)
    for blk in collect_table_blocks(os.path.join(ROOT, "references/04-方法论工具箱.md")):
        ht = "、".join(block_header(blk))
        if "方法" in ht and "一句话" in ht:
            out.extend(build_a4.parse_table_block(blk))
    out.append("")

    # 四、案例横表（07 的案例横表）
    n_case = 0
    for blk in collect_table_blocks(os.path.join(ROOT, "references/07-工程实际应用.md")):
        ht = "、".join(block_header(blk))
        if "案例" in ht and "领域" in ht:
            n_case = max(n_case, len([b for b in blk if not build_a4.is_table_sep(b)]) - 1)
    out.append("■ 四、案例横表（%d · 来自 07 册）" % n_case)
    out.append("─" * WIDTH)
    for blk in collect_table_blocks(os.path.join(ROOT, "references/07-工程实际应用.md")):
        ht = "、".join(block_header(blk))
        if "案例" in ht and "领域" in ht:
            out.extend(build_a4.parse_table_block(blk))
    out.append("")

    out_dir = os.path.join(ROOT, "prints")
    if not os.path.isdir(out_dir):
        os.makedirs(out_dir)
    path = os.path.join(out_dir, "A4-核心速查折页.txt")
    io.open(path, "w", encoding="utf-8").write("\n".join(out))
    over = [l for l in out if len(l) > WIDTH]
    print("已生成：" + path)
    print("总行数：%d，超 %d 字宽行数：%d" % (len(out), WIDTH, len(over)))


if __name__ == "__main__":
    main()
