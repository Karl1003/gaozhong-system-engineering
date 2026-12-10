#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""落盘门禁 v2：把「占号 / 落盘 / 自测 / 件数核验 / 台账登记」五件事合成一条命令

v2 相对 v1 的修正
----------------
1. **件数核验从"数总数"改成"按编号逐件核"**
   v1 的 [3] 步只统计三目录总件数，用一句"各应含本轮 K 件"提示人工判断；
   代码里 nxt/ids 两个变量算完即弃，等于没有校验。v2 从台账本轮锚点块解析编号集合，
   逐号核三目录件数：落盘阶段要求各 =1（>1 即重复落盘），占号阶段要求各 =0。

2. **新增台账登记核验**
   落盘了但台账漏登记，是这条流水线最容易发生的静默故障。v2 在落盘阶段核验
   索引.md 与 状态.md 的本轮块内是否出现该编号，缺失即 BLOCK。

3. **--expect-cards 真正生效**
   与解析出的编号个数比对，不一致即 BLOCK（v1 只影响打印文案）。

退出码：0 = PASS；1 = BLOCK；5 = 内部异常
"""

import argparse
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
DIRS = ('资料卡', '证据', '导出包')
ID_ANY_RE = re.compile(r'KJ-\d{8}-(\d+)')


def run(cmd, cwd):
    r = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True,
                       encoding='utf-8', errors='replace')
    return r.returncode, (r.stdout or '') + (r.stderr or '')


def read_text(p):
    try:
        return open(p, encoding='utf-8').read()
    except FileNotFoundError:
        return None


def _with_index_volumes(root, base):
    """索引.md 瘦身后（第122轮拆分），把 _归档 下三卷正文前置拼接，还原拆分前时序。"""
    if '分卷目录' not in (base or ''):
        return base
    arch = os.path.join(root, '_归档')
    if not os.path.isdir(arch):
        return base
    parts = []
    for tag in ('A', 'B', 'C'):
        for fn in sorted(os.listdir(arch)):
            if fn.startswith('索引_分卷') and fn.endswith('.md') \
                    and fn.split('_')[1].endswith(tag):
                v = read_text(os.path.join(arch, fn))
                if v:
                    parts.append(v)
    return ('\n'.join(parts) + '\n' + base) if parts else base


def _is_round_head(line):
    """判定是否为「第 N 轮」轮次锚点标题（用于块截断，325-06 修法）。"""
    core = line.strip().lstrip('#').strip()
    return bool(re.match(r'第\s*\d+\s*轮', core))


def round_block(text, round_no):
    """返回本轮所有锚点块拼接文本（锚点=# 开头且以「第 N 轮」起始的标题行）。"""
    if not text:
        return ''
    lines = text.splitlines()
    tags = ('第 %d 轮' % round_no, '第%d轮' % round_no)
    starts = []
    for i, ln in enumerate(lines):
        s = ln.strip()
        if s.startswith('#'):
            core = s.lstrip('#').strip()
            if core.startswith(tags[0]) or core.startswith(tags[1]):
                starts.append(i)
    if not starts:
        return ''
    chunks = []
    for a in starts:
        end = len(lines)
        for j in range(a + 1, len(lines)):
            s = lines[j].strip()
            # v6：仅一级标题与分隔线截断块；'## ' 及更深子标题不再截断
            if s == '---' or (s.startswith('#') and
                              (not s.startswith('##') or _is_round_head(s))):
                end = j
                break
        chunks.append('\n'.join(lines[a:end]))
    return '\n'.join(chunks)


def count_id(root, num):
    pat = re.compile(r'KJ-\d{8}-0*%d(?!\d)' % num)
    out = {}
    for d in DIRS:
        p = os.path.join(root, d)
        n = 0
        if os.path.isdir(p):
            n = len([f for f in os.listdir(p) if pat.search(f)])
        out[d] = n
    return out


def count_all(root):
    out = {}
    for d in DIRS:
        p = os.path.join(root, d)
        out[d] = len(os.listdir(p)) if os.path.isdir(p) else None
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--round', type=int, required=True)
    ap.add_argument('--stage', choices=('occupy', 'landed'), required=True)
    ap.add_argument('--root', default='D:\\学科知识采集')
    ap.add_argument('--expect-cards', type=int, default=0)
    ap.add_argument('--with-selftest', action='store_true')
    ap.add_argument('--struct', action='store_true',
                    help='结构改动轮：本轮不落学科卡，逐件核验允许三目录 0 件（>1 仍判重复落盘）')
    a = ap.parse_args()

    fails = []
    print('=' * 70)
    print('门禁 v2  第 %d 轮  stage=%s  root=%s' % (a.round, a.stage, a.root))
    print('=' * 70)

    # 步骤 1：占号一致性校验（七态）
    code, out = run([sys.executable, 'precheck2.py', '--round', str(a.round),
                     '--mode', a.stage, '--root', a.root], HERE)
    state = next((l.split('：')[-1] for l in out.splitlines() if l.startswith('判定：')), '(无)')
    print('[1] 占号一致性校验  退出码=%d  判定=%s' % (code, state))
    if code != 0:
        fails.append('占号一致性校验未通过（退出码 %d，判定 %s）' % (code, state))
        for l in out.splitlines():
            if l.startswith(('  [INCOMPLETE]', '  [MISS', '  [ID_REUSE', '  仅')):
                print('     ' + l.strip())

    # 步骤 2：自测（工具改动后必须跑）
    if a.with_selftest:
        for st, extra in (('selftest2.py', []), ('selftest3.py', []), ('dupcheck.py', ['--selftest'])):
            if not os.path.exists(os.path.join(HERE, st)):
                continue
            c2, o2 = run([sys.executable, st] + extra, HERE)
            tail = o2.strip().splitlines()[-1] if o2.strip() else ''
            print('[2] 工具自测 %-13s 退出码=%d  %s' % (st, c2, tail))
            if c2 != 0:
                fails.append('%s 未全通过：%s' % (st, tail))
    else:
        print('[2] 工具自测        跳过（工具未改动可略；改动后必须加 --with-selftest）')

    # 步骤 3：按编号逐件核验
    tdir = os.path.join(a.root, '台账')
    blocks, nums = {}, set()
    for name in ('索引.md', '状态.md'):
        raw = read_text(os.path.join(tdir, name))
        if name == '索引.md':
            raw = _with_index_volumes(a.root, raw)
        blk = round_block(raw, a.round)
        blocks[name] = blk
        nums |= set(ID_ANY_RE.findall(blk))
    nums = sorted(nums, key=lambda x: int(x))
    print('[3] 编号解析        本轮声明编号 %d 个：%s'
          % (len(nums), ', '.join(nums) if nums else '(无)'))
    if a.expect_cards > 0 and len(nums) != a.expect_cards:
        fails.append('--expect-cards=%d 与台账解析出的编号数 %d 不一致'
                     % (a.expect_cards, len(nums)))
    bad = []
    for n in nums:
        cnt = count_id(a.root, int(n))
        vals = [cnt[d] for d in DIRS]
        desc = ' '.join('%s=%d' % (d, cnt[d]) for d in DIRS)
        if a.stage == 'landed':
            if a.struct:
                if any(v > 1 for v in vals):
                    bad.append('编号 %s 重复落盘：%s' % (n, desc))
            elif any(v == 0 for v in vals):
                bad.append('编号 %s 缺件：%s' % (n, desc))
            elif any(v > 1 for v in vals):
                bad.append('编号 %s 重复落盘：%s' % (n, desc))
        else:
            if any(v != 0 for v in vals):
                bad.append('编号 %s 占号阶段已有实体（抢占）：%s' % (n, desc))
    if bad:
        for b in bad:
            print('     ' + b)
        fails.append('逐件核验未通过 %d 项' % len(bad))
    else:
        print('     逐件核验 OK（%s）' % ('结构轮：本轮无卡，允许三目录 0 件' if a.struct
                                        else '落盘阶段三目录各 1 件' if a.stage == 'landed'
                                        else '占号阶段三目录均 0 件'))

    # 步骤 4：台账登记核验（仅落盘阶段）
    if a.stage == 'landed' and nums:
        miss_reg = []
        for name in ('索引.md', '状态.md'):
            for n in nums:
                if not re.search(r'KJ-\d{8}-0*%s(?!\d)' % n, blocks[name]):
                    miss_reg.append('%s 未登记编号 %s' % (name, n))
        if miss_reg:
            for m in miss_reg:
                print('     ' + m)
            fails.append('台账登记不全 %d 处' % len(miss_reg))
        else:
            print('[4] 台账登记核验    OK（索引／状态均含本轮全部编号）')
    else:
        print('[4] 台账登记核验    跳过（占号阶段或本轮无编号）')

    cnt = count_all(a.root)
    print('[5] 目录总件数        资料卡=%s 证据=%s 导出包=%s'
          % (cnt['资料卡'], cnt['证据'], cnt['导出包']))
    print('-' * 70)
    if fails:
        print('终态：BLOCK')
        for f in fails:
            print('  原因：' + f)
        return 1
    print('终态：PASS')
    print('  %s' % ('占号合法，可进入检索与写卡阶段。' if a.stage == 'occupy'
                    else '落盘完整且台账已登记。'))
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except Exception as e:  # noqa
        print('门禁内部异常：%r' % (e,))
        sys.exit(5)
