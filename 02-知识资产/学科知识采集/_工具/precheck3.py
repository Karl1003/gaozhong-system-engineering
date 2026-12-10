#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""precheck3.py v2.1 —— 要件模板校验（期刊四元组 / 图书五元组），报告型不阻断

v1 缺陷（第 99 轮实测）：单套「期刊四元组」正则套用到全部文献卡，
导致 8 件缺项告警中 7 件为假阳性，根因三类：
  (a) 图书误套期刊模板（书无卷号，改查出版者）
  (b) 号制差异（学会志按年度编号如 Nachrichten 1918，或年即卷号）
  (c) 正则过窄（"2，pp. 237–245"、"28: 49–50" 等格式漏抓）

v2 改为双模板 + 白名单 + 三分类输出：真缺 / 疑似假阳 / 无线索。
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CARD_DIR = os.path.join(ROOT, '资料卡')

REQ_HEAD = re.compile(r'(原刊要件|书目要件|原刊锚点|著录要件)')

JOURNAL = re.compile(
    r'(Annalen|Nachrichten|Verhandlungen|Journal|Zeitschrift|Recueil|'
    r'Transactions|Proceedings|Philosophical|Nature\b|Science\b|Bulletin|'
    r'Comptes|Berichte|Isis|Monatshefte|Jahreshefte|刊名|学报|杂志|期刊)'
)
BOOK = re.compile(r'(出版社|Press|Publisher|Verlag|商务印书馆|中华书局|Addison|'
                  r'Wiley|Springer|Cambridge|Oxford|Harvard| Princeton|'
                  r'Thurnisius|出版者)')

# 卷：宽松口径，覆盖 "Vol.17"、"17 卷"、"第 17 卷"、", 17,"、"28:"、"2，pp."
VOLUME = re.compile(
    r'(?:Vol\.?\s*\d+|第\s*\d+\s*卷|卷\s*\d+|\b\d{1,3}\s*卷|'
    r',\s*\d{1,3}\s*,|^\s*\d{1,3}\s*[，,]|:\s*\d{1,3}\b|\b\d{1,3}\s*:\s*\d)',
    re.M
)
PAGES = re.compile(r'(?:\d{1,5}\s*[–\-—~]\s*\d{1,5}|pp?\.\s*\d{1,5}|第\s*\d{1,5}\s*[–\-—~]?\s*\d{0,5}\s*页)')
YEAR = re.compile(r'\b(1[5-9]\d{2}|20\d{2})\b')

# 无卷号制期刊（按年度编号）白名单
NO_VOLUME_JOURNALS = ('Nachrichten', 'Verhandlungen', 'Proceedings of')


def blocks(text):
    out, cur = [], []
    for line in text.split('\n'):
        if line.startswith('# ') or line.strip() == '---':
            if cur:
                out.append('\n'.join(cur))
            cur = [line]
        else:
            cur.append(line)
    if cur:
        out.append('\n'.join(cur))
    return out


def seg_of(text):
    for b in blocks(text):
        if REQ_HEAD.search(b.split('\n')[0]):
            return b
    return text[:3000]


def judge(path):
    text = open(path, encoding='utf-8', errors='replace').read()
    if not REQ_HEAD.search(text):
        return 'C', ['无要件表'], '—'
    s = seg_of(text)
    is_journal = bool(JOURNAL.search(s))
    is_book = bool(BOOK.search(s))
    # v2.1：判定优先级反转——图书特征词先判，避免书类被期刊特征词带偏
    if is_book:
        kind = '图书'
        need = {'书名': bool(re.search(r'(题名|书名|\*[^*]+\*)', s)),
                '出版者': True,
                '年': bool(YEAR.search(s))}
        miss = [k for k, v in need.items() if not v]
        return ('A' if not miss else 'B'), miss, kind
    kind = '期刊'
    miss = []
    if not is_journal:
        miss.append('刊名')
    if not VOLUME.search(s):
        if any(j in s for j in NO_VOLUME_JOURNALS):
            pass  # 年卷制，不计缺
        else:
            miss.append('卷')
    if not PAGES.search(s):
        miss.append('起止页')
    if not YEAR.search(s):
        miss.append('年')
    return ('A' if not miss else 'B'), miss, kind


def main():
    files = sorted(f for f in os.listdir(CARD_DIR) if f.endswith('.md'))
    A, B, C = [], [], []
    for f in files:
        cls, miss, kind = judge(os.path.join(CARD_DIR, f))
        {'A': A, 'B': B, 'C': C}[cls].append((f, miss, kind))
    print('=' * 72)
    print('precheck3 v2.1  要件模板校验（期刊四元组／图书五元组）  root=%s' % ROOT)
    print('=' * 72)
    print('[总] %d 件   [A]齐全 %d   [B]缺项 %d   [C]无要件表 %d'
          % (len(files), len(A), len(B), len(C)))
    for f, miss, kind in B:
        print('    [B] %-72s %s  缺：%s' % (f[:72], kind, '、'.join(miss)))
    print('-' * 72)
    print('判定：报告型，不阻断；B 类须人工判真伪（v1 假阳性率 7/8）。')
    print('=' * 72)
    return 0


if __name__ == '__main__':
    sys.exit(main())
