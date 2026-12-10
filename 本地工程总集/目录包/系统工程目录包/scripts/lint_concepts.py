# -*- coding: utf-8 -*-
"""
lint_concepts.py  02 概念册结构与类型计数校验器

用途
    1. 每个概念条目必须是六行：概念、定义、维度、生活类比、工程实例、
       出处或待查证。缺任一行该概念不计入合格条目。
    2. 每个概念的「出处」非空的才算有出处；
       标了「待查证」的单独计数，供 08 册对照。
    3. 概念总数须不少于 30（本包的达标线）。
    4. 每个概念必须挂 EN 编号。

运行方式
    python scripts/lint_concepts.py

依赖
    仅 Python 3 标准库。
"""

import io
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
TARGET = os.path.join(ROOT, "references", "02-核心概念与维度.md")

FIELDS = ["概念", "定义", "维度", "生活类比", "工程实例", "出处"]
FIELD_ALT = {"出处或待查证": "出处"}
# v0.9.0 起 02 册改用新字段体系（六行制不变，字段名变）：
#    内涵／外延／判定／易混／出处／失效
# 本脚本两套并存，旧格式（概念：xxx）与新格式（### （一）xxx [EN-nn]）都识别，
# 否则换体系即报 0 条，等于把"体系变了"误报成"没内容"。
FIELDS_V09 = ["内涵", "外延", "判定", "易混", "出处", "失效"]
FIELDS_ALL = FIELDS + FIELDS_V09
MIN_CONCEPTS = 30
EN_RE = re.compile(r"\[(EN-\d{2})\]")
# 出处允许写成 出处 / 出处一 / 出处二 …，因为一个概念可能有多个出处
OUT_RE = re.compile(r"^\s*出处[一二三四五六七八九十]?\s*[：:]")
# 新格式的条目起点：三级标题且挂 EN 编号
ENTRY_V09_RE = re.compile(r"^###\s*（[一二三四五六七八九十]{1,3}）.*\[EN-\d{2}\]")
# 两种字段写法：带冒号（旧）与独占一行不带冒号（新）
FIELD_COLON_RE = re.compile(r"^\s*(%s)\s*[：:](.*)$" % "|".join(FIELDS_ALL))
FIELD_BARE_RE = re.compile(r"^\s*(%s)\s*$" % "|".join(FIELDS_ALL))


def read_lines(path):
    return io.open(path, encoding="utf-8").read().split("\n")


def parse_concepts(lines):
    """两种条目起点都识别：

    旧格式（v0.8.0 及以前）：`    概念：系统 [EN-01]` 起，字段写成 `字段：内容`
    新格式（v0.9.0 起）：`### （一）系统 [EN-01]` 起，字段为独占一行的标签，
                        内容在下一行起（无冒号）
    块在遇到下一个标题或下一个（一）级条目时结束。
    """
    blocks = []
    cur = None
    for i, line in enumerate(lines, 1):
        # 新格式条目起点优先判定（该行本身以 # 开头，若先走终止判断会被误判为块结束）
        if ENTRY_V09_RE.match(line):
            if cur:
                blocks.append(cur)
            cur = {"lineno": i, "raw": [line],
                   "fields": {"概念": line.strip()}, "schema": "v09"}
            continue
        if re.match(r"^\s*概念：", line):
            if cur:
                blocks.append(cur)
            cur = {"lineno": i, "raw": [line],
                   "fields": {"概念": line.strip()}, "schema": "v08"}
            continue
        if cur is None:
            continue
        # 遇到下一个 ## 或 （一） 级条目则结束当前块
        if re.match(r"^#|^\s*（[一二三四五六七八九十]{1,3}）", line) and not line.strip().startswith("概念："):
            blocks.append(cur)
            cur = None
            continue
        cur["raw"].append(line)
        if OUT_RE.match(line):
            cur["fields"].setdefault("出处", line.strip())
            continue
        # 新格式：标签独占一行，内容在后续行；以标签名记位，内容由 raw 累积
        mb = FIELD_BARE_RE.match(line)
        if mb:
            cur["fields"].setdefault(mb.group(1), line.strip())
            continue
        m = FIELD_COLON_RE.match(line)
        if m:
            key = FIELD_ALT.get(m.group(1), m.group(1))
            cur["fields"].setdefault(key, line.strip())
    if cur:
        blocks.append(cur)
    return blocks


def main():
    if not os.path.exists(TARGET):
        print("[致命] 找不到 %s" % TARGET)
        return 2
    lines = read_lines(TARGET)
    blocks = parse_concepts(lines)

    print("发现概念条目：%d 个（达标线 %d）\n" % (len(blocks), MIN_CONCEPTS))

    missing = []
    no_en = []
    dai = 0
    ok = 0
    for b in blocks:
        # 按条目自身所用字段体系判"六行齐备"，不跨体系混判
        need = FIELDS_V09 if b.get("schema") == "v09" else FIELDS
        absent = [f for f in need if f not in b["fields"]]
        if absent:
            missing.append("第 %d 行「%s」缺：%s"
                           % (b["lineno"], b["fields"].get("概念", "?")[:20],
                              "、".join(absent)))
        text = "\n".join(b["raw"])
        if not EN_RE.search(text):
            name = b["fields"].get("概念", "?")[:20]
            no_en.append("第 %d 行「%s」未挂 EN 编号" % (b["lineno"], name))
        if "待查证" in text:
            dai += 1
        if not absent and EN_RE.search(text):
            ok += 1

    def report(title, items):
        print("── %s ──" % title)
        if not items:
            print("   通过")
        for it in items:
            print("   " + it)
        print()

    report("一、六行缺失", missing)
    report("二、未挂 EN 编号", no_en)

    print("── 三、计数 ──")
    print("   合格条目：%d / %d" % (ok, len(blocks)))
    print("   含待查证标记的条目：%d" % dai)
    print("   （待查证不是错误，是如实标注；但须与 08 册条目逐条对应）")
    print()

    problems = len(missing) + len(no_en)
    if len(blocks) < MIN_CONCEPTS:
        problems += 1
        print("[错] 概念总数 %d 少于达标线 %d" % (len(blocks), MIN_CONCEPTS))

    print("=" * 46)
    if problems == 0:
        print("结论：通过")
        return 0
    print("结论：发现 %d 处问题" % problems)
    return 1


if __name__ == "__main__":
    sys.exit(main())
