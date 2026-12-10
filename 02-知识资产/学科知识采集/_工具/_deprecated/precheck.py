#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""占号一致性三态校验工具（precheck）

由来
----
F49-01 失败留痕：第 49 轮占号后，用正则比对台账声明路径与磁盘实体，
因 Windows 反斜杠在正则中的转义层级写错，匹配数恒为 0，12 条路径全被判
"不一致"，虽未致错（脚本默认不一致即停止落盘），但校验手段本身失效。
本工具即为该教训的固化：比对一律走"逐行提取 + 集合逐字相等"，不引入正则。

三态语义（对应 F49-01 教训第三条：脚本必须区分三态）
--------------------------------------------------------
- PARSE_FAIL      未从占号段解析出任何路径  -> 立即停止，人工介入
- MATCH_ZERO      解析到 N 条，磁盘命中 0 条  -> 占号后属正常；落盘后属异常
- MATCH_PARTIAL   解析到 N 条，磁盘命中 M 条（0<M<N） -> 落盘残缺，停止
- MATCH_ALL       解析到 N 条，磁盘命中 N 条  -> 落盘后属正常；占号后属冲突

用法
----
    python precheck.py --round 50 --mode occupy
    python precheck.py --round 50 --mode landed
    python precheck.py --round 50 --mode landed --root D:\学科知识采集

退出码
------
    0 期望达成    2 期望未达成（附明细）    3 解析失败
"""

import argparse
import os
import sys

DIRS = ('资料卡', '证据', '导出包')
LEDGERS = ('索引.md', '状态.md')


def read_text(path):
    with open(path, encoding='utf-8') as f:
        return f.read()


def extract_section(text, round_no):
    """按轮次号定位最后一个「第 N 轮 · 占号留痕」段。

    段边界取「下一个二级标题」或「下一个分隔线」中较早者。
    不使用正则，纯字符串查找。
    """
    anchor = '第 %d 轮 · 占号留痕' % round_no
    k = text.rfind(anchor)
    if k < 0:
        return None
    ends = []
    for marker in ('\n## ', '\n---'):
        j = text.find(marker, k + len(anchor))
        if j > 0:
            ends.append(j)
    end = min(ends) if ends else len(text)
    return text[k:end]


def parse_paths(section):
    """逐行提取声明路径。

    规则：一行中含有「资料卡/」「证据/」「导出包/」且含 ".md" 即视为一条声明。
    先把反斜杠与斜杠统一为 '/'，再以目录名定位、以 ".md" 收尾截断。
    """
    paths = []
    for line in section.splitlines():
        raw = line.strip().lstrip('-').strip()
        if not raw or '.md' not in raw:
            continue
        norm = raw.replace('\\', '/')
        for d in DIRS:
            head = d + '/'
            i = norm.find(head)
            if i < 0:
                continue
            frag = norm[i:]
            j = frag.find('.md')
            if j < 0:
                continue
            paths.append(frag[:j + 3])
    # 保序去重
    seen = set()
    uniq = []
    dup = []
    for p in paths:
        if p in seen:
            dup.append(p)
            continue
        seen.add(p)
        uniq.append(p)
    return uniq, dup


def to_abs(root, rel):
    return os.path.join(root, *rel.split('/'))


def main():
    ap = argparse.ArgumentParser(add_help=True)
    ap.add_argument('--round', type=int, required=True, help='轮次号，如 50')
    ap.add_argument('--mode', choices=('occupy', 'landed'), required=True,
                    help='occupy=占号后应全不存在；landed=落盘后应全存在')
    ap.add_argument('--root', default=r'D:\学科知识采集', help='采集根目录')
    args = ap.parse_args()

    root = args.root
    rows = []
    for name in LEDGERS:
        p = os.path.join(root, '台账', name)
        if not os.path.exists(p):
            print('[ERR] 台账缺失: %s' % p)
            return 3
        sec = extract_section(read_text(p), args.round)
        if sec is None:
            print('[ERR] %s 中未找到「第 %d 轮 · 占号留痕」段' % (name, args.round))
            return 3
        paths, dup = parse_paths(sec)
        if not paths:
            print('[ERR] %s 占号段解析出 0 条路径' % name)
            return 3
        rows.append((name, paths, dup))

    # 两份台账声明必须逐字相等
    base_name, base_paths, _ = rows[0]
    consistent = True
    for name, paths, dup in rows[1:]:
        if paths != base_paths:
            consistent = False
            print('[WARN] %s 与 %s 声明不一致' % (name, base_name))

    if not consistent:
        return 2

    paths = base_paths
    exist = [r for r in paths if os.path.exists(to_abs(root, r))]
    missing = [r for r in paths if not os.path.exists(to_abs(root, r))]

    n, m = len(paths), len(exist)
    print('第 %d 轮占号校验  mode=%s  root=%s' % (args.round, args.mode, root))
    print('声明 %d 条，磁盘命中 %d 条，缺失 %d 条' % (n, m, len(missing)))
    print('-' * 68)
    for r in paths:
        flag = 'EXIST' if os.path.exists(to_abs(root, r)) else 'MISS '
        print('  [%s] %s' % (flag, r.replace('/', os.sep)))
    if rows[0][2]:
        print('  [WARN] 占号段内重复声明 %d 条' % len(rows[0][2]))

    if m == 0:
        state = 'MATCH_ZERO'
    elif m < n:
        state = 'MATCH_PARTIAL'
    else:
        state = 'MATCH_ALL'
    print('-' * 68)
    print('判定：%s' % state)

    if args.mode == 'occupy':
        if state == 'MATCH_ZERO':
            print('结论：占号合法，无冲突。')
            return 0
        print('结论：占号冲突——声明路径已有实体，必须换号，禁止落盘。')
        return 2

    if state == 'MATCH_ALL':
        print('结论：落盘完整，占号与实体逐字一致。')
        return 0
    if state == 'MATCH_PARTIAL':
        print('结论：落盘残缺，停止后续操作并人工核查。')
        return 2
    print('结论：一件未落，停止后续操作并人工核查。')
    return 2


if __name__ == '__main__':
    sys.exit(main())
