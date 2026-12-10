# -*- coding: utf-8 -*-
"""
lint_cases.py  07 工程案例册七要素与领域计数校验器

用途
    1. 每个案例必须有七要素：背景、边界、分解、接口、反馈、权衡、结果。
       缺任一行该案例不计入合格案例（本包的硬约束）。
    2. 每例还应有「概念落地」「哲学对照」两块（0.7.0 起新增的规范）。
    3. 领域数须不少于 5（本包的达标线）。

运行方式
    python scripts/lint_cases.py

依赖
    仅 Python 3 标准库。
"""

import io
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
TARGET = os.path.join(ROOT, "references", "07-工程实际应用.md")

SEVEN = ["背景", "边界", "分解", "接口", "反馈", "权衡", "结果"]
EXTRA = ["概念落地", "哲学对照"]
MIN_FIELDS = 5


def main():
    if not os.path.exists(TARGET):
        print("[致命] 找不到 %s" % TARGET)
        return 2

    text = io.open(TARGET, encoding="utf-8").read()

    # 以 ### 案例X　领域：名称 切块
    heads = list(re.finditer(r"^### (案例[一二三四五六七八九十])\s*([^\n]*)",
                             text, re.M))
    if not heads:
        print("[致命] 未找到任何案例标题")
        return 2

    blocks = []
    for i, h in enumerate(heads):
        end = heads[i + 1].start() if i + 1 < len(heads) else len(text)
        blocks.append((h.group(1), h.group(2).strip(), text[h.start():end]))

    print("发现案例：%d 个\n" % len(blocks))

    missing7, missing2, no_mao = [], [], []
    for name, domain, body in blocks:
        absent = [f for f in SEVEN
                  if not re.search(r"^\s*%s\s*$" % f, body, re.M)]
        if absent:
            missing7.append("「%s %s」缺七要素：%s" % (name, domain, "、".join(absent)))
        absent2 = [f for f in EXTRA if f not in body]
        if absent2:
            missing2.append("「%s %s」缺：%s" % (name, domain, "、".join(absent2)))
        if "主要矛盾" not in body:
            no_mao.append("「%s %s」哲学对照中缺主要矛盾" % (name, domain))

    domains = []
    for _, domain, _ in blocks:
        d = domain.split("：")[0].strip()
        if d and d not in domains:
            domains.append(d)

    def report(title, items):
        print("── %s ──" % title)
        if not items:
            print("   通过")
        for it in items:
            print("   " + it)
        print()

    report("一、七要素缺失", missing7)
    report("二、概念落地／哲学对照缺失", missing2)
    report("三、哲学对照中缺主要矛盾", no_mao)

    print("── 四、领域计数 ──")
    print("   领域：%s" % "、".join(domains))
    print("   领域数：%d（达标线 %d）" % (len(domains), MIN_FIELDS))
    print()

    problems = len(missing7) + len(missing2) + len(no_mao)
    if len(domains) < MIN_FIELDS:
        problems += 1
        print("[错] 领域数少于达标线")

    print("=" * 46)
    if problems == 0:
        print("结论：通过")
        return 0
    print("结论：发现 %d 处问题" % problems)
    return 1


if __name__ == "__main__":
    sys.exit(main())
