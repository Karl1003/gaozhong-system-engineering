# -*- coding: utf-8 -*-
"""gapstat.py — 缺口台账统计（F277 制度配套）

问题背景：待决.md 无统一状态字段，闭合靠自然语言（「闭合」「已闭」「未闭」）分散表述，
导致「未闭缺口累计 N 条」长期为人工顺延估算，无法机械复核。本脚本给近似值 + 人工复核清单。

统计口径：
  1) 登记集 = 待决.md 中形如 NNN-NN 的唯一编号（含 D31-01 型字母前缀，单独归入 legacy）
  2) 闭合集 = 以「### 第 N 轮闭合」段或含「闭合」且同段出现该编号者
  3) 未闭估计 = 登记集 - 闭合集
输出：登记数 / 闭合数 / 未闭估计 / 分轮分布 / 无状态标记的编号清单

用法：python gapstat.py [--json]
"""
import re, sys, json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LEDGER = os.path.join(ROOT, '台账')

NUM = re.compile(r'(?<![\d-])(\d{3})-(\d{2})(?![\d])')
LEG = re.compile(r'(?<![\w-])([A-Z]{1,2}\d{2})-(\d{2})(?![\d])')

def read(fn):
    p = os.path.join(LEDGER, fn)
    return open(p, encoding='utf-8').read() if os.path.exists(p) else ''

def main():
    dd = read('待决.md')
    reg = {}
    for a, b in NUM.findall(dd):
        reg.setdefault('%s-%s' % (a, b), 0)
        reg['%s-%s' % (a, b)] += 1
    legacy = set('%s-%s' % (a, b) for a, b in LEG.findall(dd))

    closed = set()
    # 闭合段：以「第 N 轮闭合」为标题的整段内出现的编号
    blocks = re.split(r'\n(?=#{2,4}\s*第\s*\d+\s*轮闭合)', dd)
    for blk in blocks:
        if re.match(r'#{2,4}\s*第\s*\d+\s*轮闭合', blk.lstrip('\n')[:40] or ''):
            for a, b in NUM.findall(blk):
                closed.add('%s-%s' % (a, b))
    # 行内闭合：同一行同时出现编号与「闭合」
    for ln in dd.split('\n'):
        if '闭合' in ln:
            for a, b in NUM.findall(ln):
                closed.add('%s-%s' % (a, b))

    open_set = sorted(set(reg) - closed)
    byround = {}
    for k in open_set:
        byround.setdefault(k.split('-')[0], []).append(k)

    print('[待决.md] %d bytes' % len(dd.encode('utf-8')))
    print('[登记] 唯一编号 %d 个（数字型），历史字母型 %d 个' % (len(reg), len(legacy)))
    print('[闭合] 可识别闭合 %d 个（近似，依赖自然语言关键词）' % len(closed & set(reg)))
    print('[未闭估计] %d 个' % len(open_set))
    print('[分轮分布] 轮号:未闭数（前 20）')
    for r in sorted(byround)[:20]:
        print('   %s: %d' % (r, len(byround[r])))
    print('[无状态] 以下编号在待决.md 中未与任何「闭合」字样共现，需人工确认:')
    for k in open_set[:30]:
        print('   ' + k)
    if len(open_set) > 30:
        print('   ...（共 %d 个，仅列前 30）' % len(open_set))
    if '--json' in sys.argv:
        out = os.path.join(ROOT, 'temp') if os.path.isdir(os.path.join(ROOT, 'temp')) else ROOT
        jf = os.path.join(out, 'gapstat.json')
        json.dump({'registered': sorted(reg), 'closed': sorted(closed & set(reg)),
                   'open': open_set, 'legacy': sorted(legacy)},
                  open(jf, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print('[JSON] %s' % jf)
    print('[EXIT] 0')

if __name__ == '__main__':
    main()
