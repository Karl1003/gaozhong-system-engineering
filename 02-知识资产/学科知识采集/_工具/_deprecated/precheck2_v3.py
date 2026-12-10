#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""占号一致性校验工具 v2（五态）

为什么有 v2
-----------
v1（precheck.py，保留存档）解决了 F49-01 的"正则转义导致匹配恒为 0"，但它自身
存在一个新缺陷：`parse_paths` 对每个目录名只做一次 `find`，即**每个目录名每行只
认第一条**。第 49 轮占号段是一大段连续文本，其中「补占 KJ-107」的 3 条路径写在
同一段的后续句子中，于是被静默丢弃：工具只解析出 9 条（实为 12 条），且因为磁盘
上这 9 条都存在，仍然自信地判定 MATCH_ALL 并返回 0。

这是一个比 v1 缺陷更危险的错误：**漏解析在输出上与"真的没有冲突"完全一样**。
F49-01 的教训是"匹配到 0 条要停下来"，v2 把它推广为：

    解析条数必须与段内 `.md` 出现次数相互印证；对不上就判定 PARSE_INCOMPLETE
    并停止——宁可误报，不可静默放行。

五态语义
--------
    PARSE_FAIL       段内未解析出任何路径                    -> exit 3，停止
    PARSE_INCOMPLETE 解析数 < 段内 .md 出现数（静默漏解析）  -> exit 4，停止
    MATCH_ZERO       解析 N 条，磁盘命中 0 条                -> 占号后正常 / 落盘后异常
    MATCH_PARTIAL    解析 N 条，磁盘命中 M 条（0<M<N）       -> 落盘残缺，停止
    MATCH_ALL        解析 N 条，磁盘命中 N 条                -> 落盘后正常 / 占号后冲突

退出码
------
    0  期望达成
    2  期望未达成（状态与 mode 不匹配，或两份台账声明不一致）
    3  解析失败（PARSE_FAIL）
    4  解析不完整（PARSE_INCOMPLETE）

用法
----
    python precheck2.py --round 50 --mode occupy
    python precheck2.py --round 50 --mode landed
    python precheck2.py --round 50 --mode landed --root D:\\学科知识采集
"""

import argparse
import os
import re
import sys

DIRS = ('资料卡', '证据', '导出包')

# 全量匹配：目录名 + 分隔符 + 不含分隔/标点的文件名 + .md
WIDE_RE = re.compile(
    r'(?:资料卡|证据|导出包)[\\/][^\\/\s、，；。|`]+?\.md'
)

PATH_RE = re.compile(
    r'(?:资料卡|证据|导出包)[\\/][^\\/\s、，；。|`（）()\[\]]+?\.md'
)

STATE_OK = {
    ('occupy', 'MATCH_ZERO'): '占号合法，无冲突。',
    ('landed', 'MATCH_ALL'): '落盘完整，占号与实体逐字一致。',
}
STATE_BAD = {
    ('occupy', 'MATCH_ALL'): '占号冲突——声明路径已有实体，必须换号，禁止落盘。',
    ('occupy', 'MATCH_PARTIAL'): '占号冲突——部分路径已有实体，必须换号，禁止落盘。',
    ('landed', 'MATCH_ZERO'): '一件未落，停止后续操作并人工核查。',
    ('landed', 'MATCH_PARTIAL'): '落盘残缺，停止后续操作并人工核查。',
}


def read_text(path):
    with open(path, 'r', encoding='utf-8', errors='replace') as f:
        return f.read()


def extract_blocks(text, round_no):
    """收集同一轮内的**全部**占号相关块（占号留痕 + 补占），返回 (合并文本, 块数)。

    为什么不能只取一段：第 49 轮的 107 卡是以「补占」形式单独成段的，若只取
    「占号留痕」那一段，补占声明的 3 条路径就落在校验视野之外——这属于覆盖盲区，
    与漏解析同样危险。故本轮把同一轮的所有占号/补占块合并后再解析。

    为什么锚点必须是"标题行"而不是"任意出现第 N 轮"：正文行内也会出现"第 50 轮"
    （如"编号沿用第 50 轮规则"），若按字符串出现位置切块，一个完整段落会被切碎成
    若干碎片，工具只录取其中恰好命中的一块，其余连同路径一起被丢弃——这等于把
    F50-01 的覆盖盲区重演一遍。故锚点限定为 markdown 标题行（# 开头）。
    """
    lines = text.splitlines()
    tags = ('第 %d 轮' % round_no, '第%d轮' % round_no)

    def is_anchor(i):
        s = lines[i].strip()
        if not s.startswith('#'):
            return False
        core = s.lstrip('#').strip()
        return core.startswith(tags[0]) or core.startswith(tags[1])

    anchors = [i for i in range(len(lines)) if is_anchor(i)]
    if not anchors:
        # 历史段可能没有井号标题，退回"行首即轮次标记"的宽松判定
        for i, ln in enumerate(lines):
            s = ln.strip()
            if s.startswith(tags[0]) or s.startswith(tags[1]):
                anchors.append(i)
    if not anchors:
        return None, 0

    blocks = []
    for a in anchors:
        end = len(lines)
        for j in range(a + 1, len(lines)):
            s = lines[j].strip()
            if s.startswith('#') or s == '---':
                end = j
                break
        blk = '\n'.join(lines[a:end])
        if '.md' in blk and ('占号' in blk or '补占' in blk):
            blocks.append(blk)
    if not blocks:
        return None, 0
    return '\n'.join(blocks), len(blocks)


def parse_paths(section):
    """双锚点解析，返回 (窄解析去重列表, 重复项, 宽解析去重列表)。

    窄解析排除括号等字符（避免把说明性文字吞进文件名）；宽解析不排除括号，
    用来发现"文件名含括号被窄解析截断"的情形。两者做差集即可判定静默漏解析，
    且不受同一路径被重复声明影响。
    """
    norm = section.replace('\\', '/')
    narrow = []
    for m in PATH_RE.finditer(norm):
        for d in DIRS:
            if m.group(0).startswith(d + '/'):
                narrow.append(m.group(0))
                break
    wide = []
    for m in WIDE_RE.finditer(norm):
        for d in DIRS:
            if m.group(0).startswith(d + '/'):
                wide.append(m.group(0))
                break

    def uniq(seq):
        seen, out, dup = set(), [], []
        for p in seq:
            if p in seen:
                dup.append(p)
                continue
            seen.add(p)
            out.append(p)
        return out, dup

    n_uniq, n_dup = uniq(narrow)
    w_uniq, _ = uniq(wide)
    return n_uniq, n_dup, w_uniq


def to_abs(root, rel):
    return os.path.join(root, *rel.split('/'))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--round', type=int, required=True)
    ap.add_argument('--mode', choices=('occupy', 'landed'), required=True)
    ap.add_argument('--root', default='D:\\学科知识采集')
    a = ap.parse_args()

    print('第 %d 轮占号校验 v2  mode=%s  root=%s' % (a.round, a.mode, a.root))

    decl = {}
    incompletes = []
    for name in ('索引.md', '状态.md'):
        p = os.path.join(a.root, '台账', name)
        if not os.path.exists(p):
            print('台账缺失：%s' % p)
            return 3
        sec, nblk = extract_blocks(read_text(p), a.round)
        if sec is None:
            print('%s 中未找到第 %d 轮的占号段' % (name, a.round))
            return 3
        uniq, dup, wide = parse_paths(sec)
        if not uniq:
            print('%s：段内未解析出任何路径（PARSE_FAIL）' % name)
            return 3
        leaked = [w for w in wide if w not in uniq]
        if leaked:
            incompletes.append((name, len(uniq), leaked))
        print('%s：%d 段合并，窄解析 %d 条，宽解析 %d 条%s'
              % (name, nblk, len(uniq), len(wide),
                 '，重复 %d 条' % len(dup) if dup else ''))
        decl[name] = uniq

    if incompletes:
        print('-' * 68)
        for name, n, leaked in incompletes:
            print('  [INCOMPLETE] %s：窄解析 %d 条，另有 %d 条被字符集截断未识别'
                  % (name, n, len(leaked)))
            for w in leaked[:5]:
                print('      | %s' % w)
        print('判定：PARSE_INCOMPLETE')
        print('结论：解析不完整，声明可能被吞。停止落盘，先修正解析或人工核对占号段。')
        return 4

    s1, s2 = decl['索引.md'], decl['状态.md']
    if s1 != s2:
        print('-' * 68)
        print('判定：DECL_MISMATCH')
        print('结论：两份台账的占号声明不一致，停止落盘并人工核对。')
        only1 = [x for x in s1 if x not in s2]
        only2 = [x for x in s2 if x not in s1]
        for x in only1:
            print('  仅索引.md：%s' % x)
        for x in only2:
            print('  仅状态.md：%s' % x)
        return 2

    hit = 0
    print('-' * 68)
    for rel in s1:
        ok = os.path.exists(to_abs(a.root, rel))
        hit += 1 if ok else 0
        print('  [%s] %s' % ('EXIST' if ok else 'MISS ', rel))

    n = len(s1)
    state = 'MATCH_ZERO' if hit == 0 else ('MATCH_PARTIAL' if hit < n else 'MATCH_ALL')
    print('-' * 68)
    print('声明 %d 条，磁盘命中 %d 条，缺失 %d 条' % (n, hit, n - hit))
    print('判定：%s' % state)

    key = (a.mode, state)
    if key in STATE_OK:
        print('结论：%s' % STATE_OK[key])
        return 0
    print('结论：%s' % STATE_BAD.get(
        key, '状态与 mode 不匹配（%s / %s），按保守方向停止。' % (a.mode, state)))
    return 2


if __name__ == '__main__':
    sys.exit(main())
