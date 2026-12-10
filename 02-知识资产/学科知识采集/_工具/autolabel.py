# -*- coding: utf-8 -*-
"""autolabel.py —— 历史缺口批量补标（R 前置检查的配套工具）

用途：把 待决.md 中从未入映射的历史编号一次性补标，使「未闭 N 条」由下界变为可信值。

判定原则（可复现）：
1. 待决.md 是「按轮次追加登记」结构，同一编号会在后续轮次被再次提及，
   故必须对同一编号的**全部出现行**聚合判定，不能取第一行。
2. 取该编号出现的**最大轮次行**为最新状态（后登记覆盖先登记，符合只增不改的台账语义）。
3. 最新行命中完成式短语 → CLOSED；命中未完成式短语 → OPEN；都不命中 → UNKNOWN（不写 CLOSED）。
4. 映射中已有人工条目一律不覆盖（人工优先），仅记录与自动判定冲突者，供人工复核。
5. UNKNOWN 不进 status 统计，单独报数，避免虚增覆盖率。

用法：
    python _工具\autolabel.py                # 只报告，不写
    python _工具\autolabel.py --write        # 写入映射（新增条目）
    python _工具\autolabel.py --json x.json  # 输出统计
"""
import os, re, sys, json

ROOT = r'D:\学科知识采集'
DAILY = os.path.join(ROOT, '台账', '待决.md')
MAP = os.path.join(ROOT, '_工具', '缺口状态映射.json')

ID_RE = re.compile(r'(?<![\d-])(\d{3})-(\d{2})(?![\d])')
ROUND_RE = re.compile(r'第\s*(\d+)\s*轮')
# 强完成式（v121 收紧）：只认能落到具体轮次/卡号的闭合登记，其余一律不当闭合
# 收紧理由：干跑发现 78 条人工条目与关键词自动判定冲突 38 条，其中 CLOSED 侧误判集中于
# 「已修/已补/已落地」这类弱完成词——它们说的是动作完成，不是该缺口闭合。
STRONG_CLOSED_PAT = [
    re.compile(r'\[CLOSED\]'),
    re.compile(r'已(?:由|经)\s*\d{3}\s*卡[^。；\n]{0,20}?闭合'),
    re.compile(r'实质闭合'),
]
# 弱完成词：仅作人工复核线索，不写 CLOSED
WEAK_CLOSED_PAT = [
    re.compile(r'已(?:完成)?闭合|本轮闭合|据此闭合|予以闭合'),
    re.compile(r'已落地|已写入规范|已修(?:复|改)|已补(?:写|标|登)'),
]
# 未完成式：明确表示仍开着
OPEN_PAT = [
    re.compile(r'\[OPEN\]'),
    re.compile(r'未闭合|保持未闭|仍为未闭|不闭|未闭'),
    re.compile(r'待复|未取|未查实|待查|仍缺|未见'),
    re.compile(r'部分推进|部分闭合'),
]
LEVEL_RE = re.compile(r'[（(｜|]\s*(高|中|低)\s*[）)｜|]')


def parse():
    lines = open(DAILY, encoding='utf-8').read().splitlines()
    cur = 0
    rec = {}   # id -> list of (round, line)
    lv = {}
    for ln in lines:
        m = ROUND_RE.search(ln)
        if m:
            cur = int(m.group(1))
        for mm in ID_RE.finditer(ln):
            g = mm.group(0)
            rec.setdefault(g, []).append((cur, ln))
            if g not in lv:
                lm = LEVEL_RE.search(ln)
                if lm:
                    lv[g] = lm.group(1)
    return rec, lv


def judge(line):
    """返回 CLOSED / OPEN / UNKNOWN。只有强完成式才给 CLOSED。

    「部分闭合」必须判 OPEN——它是部分推进，不是闭合。干跑中 135-03 被
    「已由 138 卡部分闭合」误判为 CLOSED 即此坑，故对强完成式命中再验含不含「部分」。
    """
    for p in STRONG_CLOSED_PAT:
        mt = p.search(line)
        if mt and '部分' not in mt.group(0):
            return 'CLOSED'
    if any(p.search(line) for p in OPEN_PAT) or any(p.search(line) for p in WEAK_CLOSED_PAT):
        return 'OPEN'
    return 'UNKNOWN'


def conservative(v):
    """保守口径：凡是拿不准的，一律算未闭。宁多报未闭，不可虚减。"""
    return 'CLOSED' if v == 'CLOSED' else 'OPEN'


def main():
    write = '--write' in sys.argv
    rec, lv = parse()
    m = json.load(open(MAP, encoding='utf-8')) if os.path.exists(MAP) else {}
    auto = {}
    conflict = []
    for gid, items in rec.items():
        if gid in m:
            # 人工优先，只核对冲突
            verdict = judge(max(items, key=lambda x: x[0])[1])
            if verdict != 'UNKNOWN' and verdict != m[gid].get('status'):
                conflict.append((gid, m[gid].get('status'), verdict, m[gid].get('round')))
            continue
        latest = max(items, key=lambda x: x[0])
        v = judge(latest[1])
        if v == 'UNKNOWN':
            for _, ln in sorted(items, key=lambda x: -x[0]):
                v = judge(ln)
                if v != 'UNKNOWN':
                    break
        raw = v
        v = conservative(v)
        auto[gid] = {'status': v, 'round': latest[0], 'level': lv.get(gid, '未标'),
                     'basis': 'auto:autolabel.py 最新登记行判定(保守口径,原判=%s)' % raw}
    stat = {}
    for v in auto.values():
        stat[v['status']] = stat.get(v['status'], 0) + 1
    print('[PARSE] 待决.md 唯一编号 %d；映射已有 %d；本次可自动判定 %d' %
          (len(rec), len(m), len(auto)))
    print('[AUTO]  %s' % stat)
    print('[STRONG-CLOSED 明细] %s' %
          [g for g, v in auto.items() if v['status'] == 'CLOSED'])
    print('[CONFLICT] 人工与自动判定不一致 %d 条%s' %
          (len(conflict), '：' + str(conflict[:5]) if conflict else ''))
    if write and auto:
        # 只写 OPEN：CLOSED 一律留给人工复核，宁可虚高未闭，绝不虚减。
        open_only = {g: v for g, v in auto.items() if v['status'] == 'OPEN'}
        held = {g: v for g, v in auto.items() if v['status'] == 'CLOSED'}
        m.update(open_only)
        json.dump(m, open(MAP, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        op = sum(1 for v in m.values() if v['status'] == 'OPEN')
        cl = sum(1 for v in m.values() if v['status'] == 'CLOSED')
        cov = len(m) / len(rec) * 100
        print('[WRITE] 写入 OPEN %d；扣留 CLOSED 候选 %d（%s）待人工复核' %
              (len(open_only), len(held), list(held)))
        print('[WRITE] 映射条目 %d（OPEN %d／CLOSED %d）；覆盖率 %.1f%%' %
              (len(m), op, cl, cov))
    if '--json' in sys.argv:
        out = sys.argv[sys.argv.index('--json') + 1]
        json.dump({'auto': auto, 'stat': stat, 'conflict': conflict},
                  open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print('[JSON] %s' % out)
    return 0


if __name__ == '__main__':
    sys.exit(main())
