#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""precheck.py 回归自测

目的
----
F49-01 的根因不是"比对写错了一行"，而是**没有任何测试**：一个恒返回 0 的匹配器
和"真的没有冲突"在输出上完全一样。因此修复不能止于换算法，必须补上故障注入测试。

覆盖四种判定态
--------------
    MATCH_ZERO     声明 N 条，磁盘命中 0 条      -> 占号场景的期望态
    MATCH_PARTIAL  声明 N 条，磁盘命中 M 条(0<M<N) -> 落盘残缺，必须报错
    MATCH_ALL      声明 N 条，磁盘命中 N 条      -> 落盘场景的期望态
    PARSE_FAIL     占号段解析不出路径            -> 必须报错，禁止默认通过

用法
----
    python selftest.py
退出码 0 表示四项全通过。
"""

import os
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
PRECHECK = os.path.join(HERE, 'precheck.py')

SEG = """## 第 9 轮 · 占号留痕（自测构造）

- **预定落盘路径**：
  - 资料卡\\KJ-99999999-901_自测_甲.md
  - 证据\\KJ-99999999-901_证据_甲.md
  - 导出包\\KJ-99999999-901_自足包_甲.md
- **状态**：自测。

---
"""

BAD_SEG = """## 第 9 轮 · 占号留痕（自测构造）

- 本段故意不含任何路径声明。

---
"""


def build(root, seg, existing):
    for name in ('索引.md', '状态.md'):
        p = os.path.join(root, '台账', name)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, 'w', encoding='utf-8') as f:
            f.write('# 自测台账\n\n' + seg)
    for rel in existing:
        p = os.path.join(root, *rel.split('/'))
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, 'w', encoding='utf-8') as f:
            f.write('x')


def run(root, mode):
    cmd = [sys.executable, PRECHECK, '--round', '9', '--mode', mode, '--root', root]
    r = subprocess.run(cmd, capture_output=True, text=True)
    return r.returncode, r.stdout


P1 = '资料卡/KJ-99999999-901_自测_甲.md'
P2 = '证据/KJ-99999999-901_证据_甲.md'
P3 = '导出包/KJ-99999999-901_自足包_甲.md'

CASES = [
    ('MATCH_ZERO   -> occupy 期望 0', [], 'occupy', 0),
    ('MATCH_PARTIAL-> landed 期望 2', [P1], 'landed', 2),
    ('MATCH_ALL    -> landed 期望 0', [P1, P2, P3], 'landed', 0),
    ('MATCH_ALL    -> occupy 期望 2', [P1, P2, P3], 'occupy', 2),
]


def main():
    ok = 0
    for title, existing, mode, want in CASES:
        root = tempfile.mkdtemp(prefix='precheck_selftest_')
        try:
            build(root, SEG, existing)
            code, out = run(root, mode)
            got = [l for l in out.splitlines() if l.startswith('判定：')]
            state = got[0].split('：')[-1] if got else '?'
            flag = 'PASS' if code == want else 'FAIL'
            if code == want:
                ok += 1
            print('%-34s 判定=%-14s exit=%d 期望=%d  [%s]'
                  % (title, state, code, want, flag))
        finally:
            shutil.rmtree(root, ignore_errors=True)

    # 空占号段 -> 必须 PARSE_FAIL
    root = tempfile.mkdtemp(prefix='precheck_selftest_bad_')
    try:
        build(root, BAD_SEG, [])
        code, out = run(root, 'occupy')
        flag = 'PASS' if code == 3 else 'FAIL'
        if code == 3:
            ok += 1
        print('%-34s 判定=%-14s exit=%d 期望=3  [%s]'
              % ('PARSE_FAIL   -> 期望 3', 'PARSE_FAIL', code, flag))
    finally:
        shutil.rmtree(root, ignore_errors=True)

    total = len(CASES) + 1
    print('-' * 66)
    print('自测结果：%d/%d 通过' % (ok, total))
    return 0 if ok == total else 1


if __name__ == '__main__':
    sys.exit(main())
