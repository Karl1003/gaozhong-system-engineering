# -*- coding: utf-8 -*-
"""
make_query.py  可复现检索式生成器

用途
    输入一个中文检索意图，输出四个平台的检索式，
    结果可直接粘贴到检索框，下次别人重跑能得到同一批结果。

为什么要这个脚本
    08 文献索引册要求"检索式可复现"。
    手写检索式容易在不同批次里写成不同样子，无法对照。
    同一条意图生成同一串式子，才是可复现。

运行方式
    python scripts/make_query.py "钱学森 开放的复杂巨系统 1990"
    python scripts/make_query.py --file 词表.txt
    python scripts/make_query.py --demo

依赖
    仅 Python 3 标准库。
"""

import io
import os
import sys

PLATFORMS = [
    ("中国知网 CNKI", "SU='{0}' AND FT='{1}'", "分主题与全文两段"),
    ("万方 Wanfang", "{0} AND {1}", "空格即默认 AND"),
    ("读秀 Duxiu", "({0})*{1}", "星号为逻辑与"),
    ("谷歌学术 Google Scholar", '"{0}" "{1}"', "完整子句加引号，命中率最高"),
]

HELP = """
════════════════════════════════════════════════
 make_query.py  可复现检索式生成器
════════════════════════════════════════════════

用法
  python scripts/make_query.py "检索词1 检索词2"
  python scripts/make_query.py "话语完整子句" "定位词"
  python scripts/make_query.py --demo

为什么走"完整子句 + 篇名 + 第 页"这一条最长命中
  概括式提问（如"某某思想 页码"）在搜索引擎里命中率极低。
  真正有效的是拿原话里一个完整子句去搜，
  后接篇名与"第 页"三个字，往往第一条就带出确切页码。

本包曾用这条方法把六条待查证清到只剩一条，故固化为脚本。
"""

# 只给一个检索词时，各平台模板退化成的单槽写法
SINGLE = {
    "SU='{0}' AND FT='{1}'": "SU='{0}'",
    "{0} AND {1}": "{0}",
    "({0})*{1}": "({0})",
    '"{0}" "{1}"': '"{0}"',
}


def emit(terms):
    terms = [t for t in terms if t and t.strip()]
    if not terms:
        print("[错] 未提供检索词")
        return 1
    head = terms[0]
    tail = " ".join(terms[1:]) if len(terms) > 1 else ""
    print("=" * 54)
    print(" 检索意图：" + "  ／  ".join(terms))
    print("=" * 54)
    for name, tpl, note in PLATFORMS:
        if tail:
            q = tpl.format(head, tail)
        else:
            # 只给一个词时，各模板退化为单槽写法，保证引号/括号一定闭合
            q = SINGLE.get(tpl, "{0}").format(head)
        print("\n【%s】  %s" % (name, note))
        print("   " + q)
    print("\n" + "-" * 54)
    print("提示：把上面整段连同本行一起存进 08 册，即构成可复现记录。")
    return 0


def demo():
    cases = [
        ["系统本身与系统周围的环境有物质的交换", "再谈开放的复杂巨系统 第 页"],
        ["真理的标准只能是社会的实践", "毛泽东选集 第一卷 第 页"],
    ]
    for c in cases:
        emit(c)
        print()
    return 0


def main():
    args = sys.argv[1:]
    if not args or args[0] in ("-h", "--help"):
        print(HELP)
        return 0
    if args[0] == "--demo":
        return demo()
    if args[0] == "--file":
        if len(args) < 2:
            print("[错] --file 后需给出文件路径")
            return 1
        path = args[1]
        if not os.path.exists(path):
            print("[错] 文件不存在：%s" % path)
            return 1
        lines = [l.strip() for l in io.open(path, encoding="utf-8") if l.strip()]
        rc = 0
        for line in lines:
            rc |= emit(line.split())
            print()
        return rc
    return emit(args)


if __name__ == "__main__":
    sys.exit(main())
