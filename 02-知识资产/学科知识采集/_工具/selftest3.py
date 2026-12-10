#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""gate.py v2 故障注入自测（5 例）

为什么单独测 gate：gate 是最后一道门，它自己判错比 precheck 判错更危险。
case2「落盘缺一件」正是 v1 会漏放的场景（v1 只看总数、不做逐件比对）。

自测根目录落在项目 temp 下，脚本只创建不删除（删除动作不走脚本，避免误删）。
"""

import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.join(os.path.dirname(HERE), 'temp', 'gate_selftest')
DIRS = ('资料卡', '证据', '导出包')


def build(root, stage, files, nums, extra, register):
    tdir = os.path.join(root, '台账')
    os.makedirs(tdir, exist_ok=True)
    for d in DIRS:
        os.makedirs(os.path.join(root, d), exist_ok=True)
    head = []
    if extra:
        head = ['# 第 899 轮占号留痕', '', '第 899 轮补占留痕：', extra, '', '---', '']
    blk = head + ['# 第 900 轮占号留痕', '', '第 900 轮占号 %d 件：' % len(nums)]
    if register:
        for n in nums:
            blk.append('- %s/KJ-99990101-%s_自测_甲.md' % (DIRS[0], n))
            blk.append('- %s/KJ-99990101-%s_证据_甲.md' % (DIRS[1], n))
            blk.append('- %s/KJ-99990101-%s_自足包_甲.md' % (DIRS[2], n))
    blk += ['', '---']
    body = '\n'.join(blk) + '\n'
    for name in ('索引.md', '状态.md'):
        with open(os.path.join(tdir, name), 'w', encoding='utf-8') as fp:
            fp.write(body)
    for f in files:
        p = os.path.join(root, *f.split('/'))
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, 'w', encoding='utf-8') as fp:
            fp.write('x')
    r = subprocess.run([sys.executable, 'gate.py', '--round', '900', '--stage', stage,
                        '--root', root, '--expect-cards', str(len(nums))],
                       cwd=HERE, capture_output=True, text=True,
                       encoding='utf-8', errors='replace')
    return r.returncode, (r.stdout or '') + (r.stderr or '')


def main():
    three = ['资料卡/KJ-99990101-901_自测_甲.md', '证据/KJ-99990101-901_证据_甲.md',
             '导出包/KJ-99990101-901_自足包_甲.md']
    cases = [
        ('LANDED_OK', 'landed', 0, three, ['901'], '', True),
        ('LANDED_MISS', 'landed', 1, three[:2], ['901'], '', True),
        ('OCCUPY_CONFLICT', 'occupy', 1, three[:1], ['901'], '', True),
        ('ID_REUSE', 'landed', 1, three, ['901'], '第 899 轮曾用 KJ-99990101-901_旧件', True),
        ('LEDGER_UNREG', 'landed', 1, three, ['901'], '', False),
    ]
    ok = 0
    for i, (name, stage, want, files, nums, extra, reg) in enumerate(cases):
        root = os.path.join(BASE, 'case%d_%s' % (i + 1, name.lower()))
        code, out = build(root, stage, files, nums, extra, reg)
        good = (code == want)
        ok += 1 if good else 0
        print('%-16s stage=%-7s 期望=%d 实际=%d  %s'
              % (name, stage, want, code, 'OK' if good else 'FAIL'))
        if not good:
            for l in out.strip().splitlines()[-8:]:
                print('    | ' + l)
    print('gate 自测结果：%d/%d 通过' % (ok, len(cases)))
    return 0 if ok == len(cases) else 1


if __name__ == '__main__':
    sys.exit(main())
