# -*- coding: utf-8 -*-
"""selftest4 —— precheck2 v5 复用检测口径单元自测（ID_REUSE 作用域）

背景：v5 首版把「下一轮起点：KJ-YYYYMMDD-168」这类预告也算作已占用，
      导致第 71 轮占号 168 被误判 ID_REUSE。修正后口径为：
      只有出现在历史「第 N 轮占号留痕」块内的编号才算已占用。

用例：预告不误报 / 占号块内命中要报 / 块内未命中不报 / 多占号块合并 / 空台账不报
运行：python selftest4.py     退出码 0=全通过，1=有失败
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import precheck2 as P

PRIOR_NOTICE = """# 第 70 轮小结

## 五、下段起点
- 下一轮起点：KJ-20261120-168。
- 建议优先级：闭 165-01。

"""

PRIOR_OCCUPIED = """# 第 70 轮小结

## 五、下段起点
- 下一轮起点：KJ-20261120-168。

# 第 71 轮占号留痕（缺口闭口轮）

第 71 轮占号三卡九件，预定路径：
- 资料卡\\KJ-20261120-168_化学_甲.md
- 资料卡\\KJ-20261120-169_英语_乙.md

# 第 72 轮

- 本节结束后本轮无新占号。

"""

PRIOR_TWO_BLOCKS = PRIOR_OCCUPIED + """# 第 72 轮补占号留痕

补占起因：R72-01 前提失效。
- 资料卡\\KJ-20261120-173_生物_丙.md

"""

CASES = [
    ('预告不误报      期望 []', PRIOR_NOTICE, ['168'], []),
    ('占号块命中       期望 [168]', PRIOR_OCCUPIED, ['168'], ['168']),
    ('块内未命中       期望 []', PRIOR_OCCUPIED, ['170'], []),
    ('多占号块合并     期望 [173]', PRIOR_TWO_BLOCKS, ['173'], ['173']),
    ('空台账不报       期望 []', '', ['168'], []),
    ('混合声明         期望 [169]', PRIOR_OCCUPIED, ['170', '169'], ['169']),
]


def main():
    ok = 0
    for title, prior, nums, want in CASES:
        got = P.check_reuse('自测', prior, nums)
        flag = 'PASS' if got == want else 'FAIL'
        ok += 1 if got == want else 0
        print('%-32s 返回=%-10s 期望=%-10s [%s]'
              % (title, got, want, flag))
    print('-' * 70)
    print('自测结果：%d/%d 通过' % (ok, len(CASES)))
    return 0 if ok == len(CASES) else 1


if __name__ == '__main__':
    sys.exit(main())
