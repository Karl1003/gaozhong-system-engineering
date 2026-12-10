# -*- coding: utf-8 -*-
"""domjudge.py — 域归属与 BIB 回指门禁（只读检查，不修改任何文件）

裁决依据：output\方法论支线归属与书志段处置裁决_20261201.md
新增四条断言：
  A1 域标签合法性：只允许 8 学科域 + 非学科标签「规程」；禁用「方法」「方法论」
  A2 规程不计配额：六科统计分母排除「规程」件
  A3 BIB 回指：自 --since 起新落的卡，若所处理文献命中 BIB 族，卡内须含该 BIB 号
  A4 书志卡禁令：自 --since 起新落的卡，标题命中纯书目体例即判违规

用法：
  python domjudge.py                 # 全量体检，只报告 A1/A2，输出分布
  python domjudge.py --since 441     # 只检查 >=441 号的新卡，含 A3/A4，违规非零退出
退出码：0 = PASS，2 = 有 WARN，3 = 有 BLOCK
"""
import os, re, sys, csv, json, argparse

ROOT = r'D:\学科知识采集'
CARD_DIR = os.path.join(ROOT, '资料卡')
# 口径同源：BIB 族计数必须与人工核验后的最新权威表一致。
# 旧版 书志主表.csv 含 3 条已剔除伪族（BIB-ZH:四型著录体例 / BIB-ZH:版本与篇幅核 / BIB-ZH:编目记录作书），
# 直接读旧表会使 BIB族 报 58 而与主表 v4 的 55 族失配。按版本优先级取最新存在的表。
BIB_CSV_CANDIDATES = [
    os.path.join(ROOT, '台账', '书志主表_v4_补采.csv'),
    os.path.join(ROOT, '台账', '书志主表_v3_实测.csv'),
    os.path.join(ROOT, '台账', '书志主表_v2.csv'),
    os.path.join(ROOT, '台账', '书志主表.csv'),
]
BIB_CSV = next((p for p in BIB_CSV_CANDIDATES if os.path.exists(p)), BIB_CSV_CANDIDATES[-1])

DOMAINS = {'数学', '物理', '化学', '生物', '语文', '英语', '文献学', '史学', '跨学科', '规范与标准'}
DISCIPLINE = {'数学', '物理', '化学', '生物', '语文', '英语'}
NON_DISC = {'规程'}
BANNED = {'方法', '方法论'}

FNAME = re.compile(r'^KJ-(\d{8})-(\d{2,3})(a?)_(.+?)\.md$')
BIBONLY = re.compile(r'(书目|书志|著录)$|书志与三条判读|书目锚点')
DOI = re.compile(r'10\.\d{4,9}/[A-Za-z0-9._\-()/;:]+')


def load_bib():
    """BIB 族：键 -> 关联编号集合；编号 -> BIB 键"""
    fam, num2bib = {}, {}
    if not os.path.exists(BIB_CSV):
        return fam, num2bib
    with open(BIB_CSV, encoding='utf-8-sig') as fh:
        for r in csv.DictReader(fh):
            key = r['BIB']
            nums = [x.strip() for x in (r.get('关联编号') or '').split(';') if x.strip()]
            fam[key] = set(nums)
            for n in nums:
                num2bib.setdefault(re.sub(r'a$', '', n), set()).add(key)
    return fam, num2bib


def load_judge():
    """历史件重判映射：编号 -> 生效归属。文件名标签不改，避免撕裂台账引用与审计可回溯性。"""
    judge = {}
    p = os.path.join(ROOT, '台账', '域归属重判_方法论支线.csv')
    if os.path.exists(p):
        with open(p, encoding='utf-8-sig') as fh:
            for r in csv.DictReader(fh):
                judge[re.sub(r'a$', '', r['编号'].strip())] = r['重判归属'].strip()
    # 归一映射 v2：逐件目标域，优先级低于逐件重判
    p2 = os.path.join(ROOT, '台账', '域标签归一映射_v2.csv')
    if os.path.exists(p2):
        with open(p2, encoding='utf-8-sig') as fh:
            for r in csv.DictReader(fh):
                n = re.sub(r'a$', '', str(r['序号']).strip())
                tgt = (r['归一目标'] or '').strip()
                if n and tgt:
                    judge.setdefault(n, tgt)
    return judge


def scan(since=None):
    out = []
    for f in sorted(os.listdir(CARD_DIR)):
        m = FNAME.match(f)
        if not m:
            if f.endswith('.md') and since is None:
                out.append({'num': None, 'dom': None, 'title': f, 'file': f, 'unparsed': True})
            continue
        num = int(m.group(2))
        if since is not None and num < since:
            continue
        rest = m.group(4)
        dom = rest.split('_')[0] if '_' in rest else ''
        title = rest.split('_', 1)[1] if '_' in rest else rest
        out.append({'num': num, 'suf': m.group(3), 'dom': dom, 'title': title,
                    'file': f, 'unparsed': dom == ''})
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--since', type=int, default=None)
    ap.add_argument('--json', action='store_true')
    a = ap.parse_args()

    fam, num2bib = load_bib()
    judge = load_judge()
    cards = scan(a.since)
    block, warn = [], []
    dom_count = {}
    rejudged = 0

    for c in cards:
        if c.get('unparsed'):
            # 历史件（旧制“二机_”前缀与无域段件）不可改写，只登记为待办；新增件不可解析才阻断
            (block if a.since is not None else warn).append(
                f"A1 域段缺失/不可解析：{c['file']}")
            continue
        eff = judge.get(str(c['num']), c['dom'])
        if eff != c['dom']:
            rejudged += 1
        c['eff'] = eff
        dom_count[eff] = dom_count.get(eff, 0) + 1
        if eff in BANNED:
            block.append(f"A1 禁用域标签「{eff}」：KJ-{c['num']}{c['suf']} {c['file']}")
        elif eff not in DOMAINS and eff not in NON_DISC:
            warn.append(f"A1 非词表域标签「{eff}」：KJ-{c['num']}{c['suf']}")
        if a.since is not None:
            if BIBONLY.search(c['title']) and eff not in NON_DISC:
                block.append(f"A4 新增纯书目卡（应写书志主表）：KJ-{c['num']}{c['suf']} {c['title'][:40]}")
            keys = num2bib.get(str(c['num']), set())
            if keys and eff in DISCIPLINE:
                body = ''
                try:
                    body = open(os.path.join(CARD_DIR, c['file']), encoding='utf-8', errors='replace').read()
                except OSError:
                    pass
                if not any(k in body for k in keys):
                    warn.append(f"A3 缺 BIB 回指（应为 {'/'.join(sorted(keys))}）：KJ-{c['num']}{c['suf']}")

    disc = sum(v for k, v in dom_count.items() if k in DISCIPLINE)
    proc = sum(v for k, v in dom_count.items() if k in NON_DISC)
    report = {
        'scope': '全量' if a.since is None else f'>={a.since}',
        'cards': len([c for c in cards if not c.get('unparsed')]),
        'domain_count': dom_count,
        'discipline_total': disc,
        'procedure_total': proc,
        'rejudged': rejudged,
        'bib_families': len(fam),
        'BLOCK': block,
        'WARN': warn,
        'verdict': 'BLOCK' if block else ('WARN' if warn else 'PASS'),
    }
    if a.json:
        print(json.dumps(report, ensure_ascii=False, indent=1))
    else:
        print(f"范围={report['scope']} 卡件={report['cards']} 学科域合计={disc}（规程{proc}不计入） BIB族={len(fam)}")
        print('域分布：', '、'.join(f'{k}{v}' for k, v in sorted(dom_count.items(), key=lambda x: -x[1])))
        for x in block:
            print('BLOCK', x)
        for x in warn[:40]:
            print('WARN ', x)
        if len(warn) > 40:
            print(f'... 另有 {len(warn)-40} 条 WARN')
        print('终态：', report['verdict'])
    sys.exit(3 if block else (2 if warn else 0))


if __name__ == '__main__':
    main()
