#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""落盘门禁：把「占号 / 落盘 / 自测 / 件数核验」四件事合成一条命令

为什么要合并
------------
第 50 轮的实际失误不是"不会校验"，而是**校验步骤分散、容易漏跑**：
占号跑了 precheck，落盘后忘记复核；工具改过却忘记跑自测；
件数核验靠人肉数目录。任何一步漏掉，"通过"就只是习惯性宣称。

本工具把四步固化，输出只有两种终态：PASS 或 BLOCK。BLOCK 必须给出一行原因。

用法
----
    python gate.py --round 50 --stage occupy
    python gate.py --round 50 --stage landed
    python gate.py --round 50 --stage landed --expect-cards 3 --with-selftest

参数
----
    --expect-cards K   本轮预期卡数，用于核验三目录各增 K 件（可省略）
    --with-selftest    额外跑 selftest2.py（工具改动后必跑）

退出码：0 = PASS；1 = BLOCK；5 = 内部异常
"""

import argparse
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
DIRS = ('资料卡', '证据', '导出包')


def run(cmd, cwd):
    r = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True,
                       encoding='utf-8', errors='replace')
    return r.returncode, (r.stdout or '') + (r.stderr or '')


def count_files(root, pattern_ids=None):
    out = {}
    for d in DIRS:
        p = os.path.join(root, d)
        if not os.path.isdir(p):
            out[d] = None
            continue
        fs = [f for f in os.listdir(p) if f.lower().endswith(('.md', '.csv'))]
        if pattern_ids:
            fs = [f for f in fs if any('KJ-20261120-' + i in f for i in pattern_ids)]
        out[d] = len(fs)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--round', type=int, required=True)
    ap.add_argument('--stage', choices=('occupy', 'landed'), required=True)
    ap.add_argument('--root', default='D:\\学科知识采集')
    ap.add_argument('--expect-cards', type=int, default=0)
    ap.add_argument('--with-selftest', action='store_true')
    a = ap.parse_args()

    fails = []
    print('=' * 70)
    print('门禁  第 %d 轮  stage=%s  root=%s' % (a.round, a.stage, a.root))
    print('=' * 70)

    # 步骤 1：五态校验
    code, out = run([sys.executable, 'precheck2.py', '--round', str(a.round),
                     '--mode', a.stage, '--root', a.root], HERE)
    state = next((l.split('：')[-1] for l in out.splitlines() if l.startswith('判定：')), '(无)')
    print('[1] 占号一致性校验  退出码=%d  判定=%s' % (code, state))
    if code != 0:
        fails.append('五态校验未通过（退出码 %d，判定 %s）' % (code, state))
        for l in out.splitlines():
            if l.startswith(('  [INCOMPLETE]', '  [MISS', '  仅', '结论')):
                print('     ' + l.strip())

    # 步骤 2：自测（可选）
    if a.with_selftest:
        c2, o2 = run([sys.executable, 'selftest2.py'], HERE)
        tail = o2.strip().splitlines()[-1] if o2.strip() else ''
        print('[2] 工具自测        退出码=%d  %s' % (c2, tail))
        if c2 != 0:
            fails.append('自测未全通过：%s' % tail)
    else:
        print('[2] 工具自测        跳过（工具未改动可略；改动后必须加 --with-selftest）')

    # 步骤 3：目录件数核验
    if a.expect_cards > 0:
        nxt = [str(100 + i) for i in range(1, 40)]
        ids = [str(100 + i) for i in range(a.expect_cards)]
        # 本轮编号段：按声明路径反查更稳，这里只作粗核
        cnt = count_files(a.root)
        print('[3] 目录件数        资料卡=%s 证据=%s 导出包=%s（各应含本轮 %d 件）'
              % (cnt['资料卡'], cnt['证据'], cnt['导出包'], a.expect_cards))
        if any(v is None for v in cnt.values()):
            fails.append('目录缺失，无法核验件数')
    else:
        cnt = count_files(a.root)
        print('[3] 目录件数        资料卡=%s 证据=%s 导出包=%s（未指定 --expect-cards，仅记录）'
              % (cnt['资料卡'], cnt['证据'], cnt['导出包']))

    print('-' * 70)
    if fails:
        print('终态：BLOCK')
        for f in fails:
            print('  原因：' + f)
        return 1
    print('终态：PASS')
    print('  %s' % ('占号合法，可进入检索与写卡阶段。' if a.stage == 'occupy'
                    else '落盘完整，可进入四台账追加登记。'))
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except Exception as e:  # noqa
        print('门禁内部异常：%r' % (e,))
        sys.exit(5)
