#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""precheck2.py 回归自测（故障注入）

背景
----
F49-01 的根因不是"某一行写错"，而是**没有测试**：一个恒返回 0 的匹配器，与
"真的没有冲突"，在输出上完全一样。v1 修了正则，但没有测试；v2 又引入了新的
静默失败模式（只取单段 → 补占段脱管）。所以工具必须配故障注入测试，且测试
本身要明确"哪种故障必须让工具**拒绝通过**"。

覆盖状态
--------
    MATCH_ZERO        声明 N 条，磁盘 0 条        occupy -> 0（合法）
    MATCH_ALL         声明 N 条，磁盘 N 条        landed -> 0（完整）
    MATCH_PARTIAL     声明 N 条，磁盘 M 条        landed -> 2（残缺）
    MATCH_ALL         但 mode=occupy              occupy -> 2（冲突）
    PARSE_FAIL        段内无路径                  -> 3
    PARSE_INCOMPLETE  段内 .md 多于解析数         -> 4
    DECL_MISMATCH     索引与状态声明不一致        -> 2
    MULTI_BLOCK       占号段 + 补占段必须合并     -> 解析数应含两段

用法：python selftest2.py   退出码 0 表示全通过。
"""

import os
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
TARGET = os.path.join(HERE, 'precheck2.py')

SEG_A = """## 第 9 轮 · 占号留痕（自测）

- 占号前判存：路径均不存在，可占。最大编号 898。
- 预定落盘路径：
  - 资料卡\\KJ-99999999-901_自测_甲.md
  - 证据\\KJ-99999999-901_证据_甲.md
- 状态：占号完成。

"""

SEG_B = """## 第 9 轮 · 补占留痕（自测）

- 预定落盘路径：
  - 导出包\\KJ-99999999-901_自足包_甲.md
- 状态：补占完成。

"""

SEG_EMPTY = """## 第 9 轮 · 占号留痕（自测）

- 本段故意不含任何路径声明。

"""

SEG_TRUNC = """## 第 9 轮 · 占号留痕（自测）

- 预定落盘路径：
  - 资料卡\\KJ-99999999-901_自测_甲.md

"""

P1 = '资料卡/KJ-99999999-901_自测_甲.md'
P2 = '证据/KJ-99999999-901_证据_甲.md'
P3 = '导出包/KJ-99999999-901_自足包_甲.md'


def build(root, seg_idx, seg_state, existing):
    for name, seg in (('索引.md', seg_idx), ('状态.md', seg_state)):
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
    cmd = [sys.executable, TARGET, '--round', '9', '--mode', mode, '--root', root]
    r = subprocess.run(cmd, capture_output=True, text=True,
                       encoding='utf-8', errors='replace')
    return r.returncode, (r.stdout or '')


SEG_WIDE = """## 第 9 轮 · 占号留痕（自测）

- 预定落盘路径：
  - 资料卡\\KJ-99999999-901_自测_（甲）.md
  - 证据\\KJ-99999999-901_证据_甲.md

"""


SEG_ID = """## 第 9 轮 · 占号留痕（自测）

- 占号前判存：路径均不存在，可占。最大编号 898。
- 本轮占号（编号制写法，不写路径）：KJ-99999999-901。
- 状态：占号完成。

"""

SEG_PRE = """## 第 9 轮 · 占号留痕（自测）

- 占号前判存：均不存在，可占。最大编号 898。
- 预定落盘路径（旧口径）：资料卡\\KJ-99999999-901_数学域_自测_甲.md

"""

SEG_PRE_IDX = """## 第 9 轮 · 占号留痕（自测）

- 预定落盘路径（旧口径）：资料卡\\KJ-99999999-901_数学域_自测_甲.md
- 落盘实体：资料卡\\KJ-99999999-901_自测_甲.md
- 状态：落盘完成。

"""

CASES = [
    ('MATCH_ZERO   occupy 期望 0', SEG_A, SEG_A, [], 'occupy', 0),
    ('MATCH_ALL    landed 期望 0', SEG_A, SEG_A, [P1, P2], 'landed', 0),
    ('MATCH_PARTIAL landed 期望 2', SEG_A, SEG_A, [P1], 'landed', 2),
    ('MATCH_ALL    occupy 期望 2', SEG_A, SEG_A, [P1, P2], 'occupy', 2),
    ('PARSE_FAIL   期望 3', SEG_EMPTY, SEG_EMPTY, [], 'occupy', 3),
    ('DECL_MISMATCH 期望 2', SEG_A, SEG_TRUNC, [], 'occupy', 2),
    ('PARSE_INCOMPLETE 期望 4', SEG_WIDE, SEG_WIDE, [], 'occupy', 4),
    ('MULTI_BLOCK 合并 期望 0', SEG_A + SEG_B, SEG_A + SEG_B, [P1, P2, P3], 'landed', 0),
    ('NO_PATH_DECL 编号制 期望 0', SEG_ID, SEG_ID, [P1, P2, P3], 'landed', 0),
    ('KEY_NORM 口径归一 期望 0', SEG_PRE_IDX, SEG_PRE, [P1], 'landed', 0),
]


def main():
    ok = 0
    for title, si, ss, existing, mode, want in CASES:
        root = tempfile.mkdtemp(prefix='pre2_selftest_')
        try:
            build(root, si, ss, existing)
            code, out = run(root, mode)
            got = [l for l in out.splitlines() if l.startswith('判定：')]
            state = got[0].split('：')[-1] if got else '(exit %d)' % code
            flag = 'PASS' if code == want else 'FAIL'
            ok += 1 if code == want else 0
            print('%-30s 判定=%-17s exit=%d 期望=%d [%s]'
                  % (title, state, code, want, flag))
            if code != want:
                for l in out.splitlines()[:6]:
                    print('      | ' + l)
        finally:
            shutil.rmtree(root, ignore_errors=True)

    print('-' * 70)
    print('自测结果：%d/%d 通过' % (ok, len(CASES)))
    return 0 if ok == len(CASES) else 1

if __name__ == '__main__':
    sys.exit(main())
