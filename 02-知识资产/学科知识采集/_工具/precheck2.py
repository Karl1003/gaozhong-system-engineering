#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""占号/落盘一致性校验 v5

v5 相对 v4 的三处算法修正
------------------------
1. **去掉日期前缀硬编码**
   v4 在 main() 与 verify_ids() 里把 '20261120' 写死，跨日/跨批次时编号核验会全判缺件，
   且换了前缀就会静默失效。v5 一律用 `KJ-(\\d{8})-(\\d+)` 现取现用，不再假设批次日期。

2. **新增 ID_REUSE 复用检测（退出码 2）**
   占号纪律的实质不是"文件存在"，而是"这个编号此前没被别人用过"。
   v4 只能发现"落盘阶段文件缺失"，发现不了"占了一个历史已用过的号又落盘成功"这种越权。
   v5 取本轮最小锚点之前的台账正文，若本轮声明编号在其中已以 `KJ-<日期>-<号>`
   出现过，即判 ID_REUSE。台账里"下一轮起点 168"这类不带前缀的提法不误报。

3. **宽窄解析差集全量输出**
   v4 只打印前 5 条被截断路径，样本不足会掩盖系统性字符集问题；v5 全列。

退出码
------
    0  MATCH_ALL / MATCH_ZERO / NO_BLOCK / NO_PATH_DECL_OK / MATCH_ALL_PREDECL
    2  MATCH_PARTIAL / DECL_MISMATCH / ID_REUSE（及 occupy 下的 MATCH_ALL）
    3  PARSE_FAIL
    4  PARSE_INCOMPLETE
"""

import argparse
import os
import re
import sys

DIRS = ('资料卡', '证据', '导出包')
DOMAINS = ('数学', '物理', '化学', '生物', '语文', '英语')

WIDE_RE = re.compile(r'(?:资料卡|证据|导出包)[\\/][^\\/\s、，；。|`]+?\.md')
PATH_RE = re.compile(r'(?:资料卡|证据|导出包)[\\/][^\\/\s、，；。|`（）()\[\]]+?\.md')
ID_RE = re.compile(r'KJ-\d{8}-(\d+)')
ID_ANY_RE = re.compile(r'KJ-(\d{8})-(\d+)')


def _with_index_volumes(root, base):
    """索引.md 瘦身后，把 _归档 下三卷正文前置拼接，还原拆分前文本时序。"""
    if '分卷目录' not in (base or ''):
        return base                      # 未拆分，保持原样
    arch = os.path.join(root, '_归档')
    if not os.path.isdir(arch):
        return base
    parts = []
    for tag in ('A', 'B', 'C'):
        for fn in sorted(os.listdir(arch)):
            if fn.startswith('索引_分卷') and fn.endswith('.md') and fn.split('_')[1].endswith(tag):
                v = read_text(os.path.join(arch, fn))
                if v:
                    parts.append(v)
    if not parts:
        return base
    return '\n'.join(parts) + '\n' + base


def read_text(path):
    try:
        return open(path, encoding='utf-8').read()
    except FileNotFoundError:
        return None


def find_anchors(lines, round_no):
    tags = ('第 %d 轮' % round_no, '第%d轮' % round_no)

    def is_anchor(i):
        s = lines[i].strip()
        if not s.startswith('#'):
            return False
        core = s.lstrip('#').strip()
        return core.startswith(tags[0]) or core.startswith(tags[1])

    anchors = [i for i in range(len(lines)) if is_anchor(i)]
    if not anchors:
        for i, ln in enumerate(lines):
            s = ln.strip()
            if s.startswith(tags[0]) or s.startswith(tags[1]):
                anchors.append(i)
    return anchors


def _is_round_head(line):
    """判定是否为「第 N 轮」轮次锚点标题（325-06 修法：块不越过下一轮锚点）。"""
    core = line.strip().lstrip('#').strip()
    return bool(re.match(r'第\s*\d+\s*轮', core))


def extract_blocks(text, round_no):
    """返回 (全部锚点块, 命中占号块, 命中块数, 最小锚点行号)。"""
    lines = text.splitlines()
    anchors = find_anchors(lines, round_no)
    if not anchors:
        return [], [], 0, None
    all_blocks, hit = [], []
    for a in anchors:
        end = len(lines)
        for j in range(a + 1, len(lines)):
            s = lines[j].strip()
            # v6：仅一级标题与分隔线截断块；'## ' 及更深子标题不再截断
            if s == '---' or (s.startswith('#') and
                              (not s.startswith('##') or _is_round_head(s))):
                end = j
                break
        blk = '\n'.join(lines[a:end])
        all_blocks.append(blk)
        if '.md' in blk and ('占号' in blk or '补占' in blk):
            hit.append(blk)
    return all_blocks, hit, len(hit), min(anchors)


def parse_paths(section):
    norm = section.replace('\\', '/')

    def collect(rx):
        out = []
        for m in rx.finditer(norm):
            for d in DIRS:
                if m.group(0).startswith(d + '/'):
                    out.append(m.group(0))
                    break
        return out

    def uniq(seq):
        seen, keep, dup = set(), [], []
        for p in seq:
            if p in seen:
                dup.append(p)
                continue
            seen.add(p)
            keep.append(p)
        return keep, dup

    n_keep, n_dup = uniq(collect(PATH_RE))
    w_keep, _ = uniq(collect(WIDE_RE))
    return n_keep, n_dup, w_keep


def to_abs(root, rel):
    return os.path.join(root, *rel.split('/'))


def norm_name(rel):
    head, _, tail = rel.partition('/')
    for d in DOMAINS:
        tag = d + '域_'
        if tag in tail:
            tail = tail.replace(tag, d + '_', 1)
            break
    return head + '/' + tail


def count_id(root, num):
    """按编号统计三目录件数（不假设日期前缀）。"""
    out = {}
    pat = re.compile(r'KJ-\d{8}-0*%d(?!\d)' % num)
    for d in DIRS:
        p = os.path.join(root, d)
        n = 0
        if os.path.isdir(p):
            n = len([f for f in os.listdir(p) if pat.search(f)])
        out[d] = n
    return out


def verify_ids(root, name, ids):
    print('%s：本轮为编号制写法（无路径声明），提取编号 %d 个：%s'
          % (name, len(ids), ', '.join('KJ-…-' + i for i in ids)))
    all_ok = True
    for i in ids:
        cnt = count_id(root, int(i))
        ok = all(v >= 1 for v in cnt.values())
        all_ok = all_ok and ok
        print('    编号 %-4s %s  %s'
              % (i, ' '.join('%s=%d' % (d, cnt[d]) for d in DIRS), 'OK' if ok else '缺件'))
    return all_ok


OCCUPY_HEAD_RE = re.compile(r'^#+\s*第\s*\d+\s*轮.*占号留痕')


def occupy_scope(text):
    """只取历史台账里「第 N 轮占号留痕」块的正文。

    口径：编号是否被真正占用过，只看向前轮次的占号留痕段；
    「下一轮起点：KJ-…-168」这类预告只是起点建议，不构成占用，不能判复用。
    """
    if not text:
        return ''
    out, inside = [], False
    for ln in text.splitlines():
        if ln.startswith('#'):
            inside = bool(OCCUPY_HEAD_RE.match(ln))
            if inside:
                out.append(ln)
            continue
        if inside:
            out.append(ln)
    return '\n'.join(out)


def check_reuse(name, prior_text, nums, known_dates=None):
    """本轮声明的编号是否在此前轮次的占号留痕段里已被 KJ-<日期>-<号> 形式占用过。"""
    bad = []
    if not prior_text:
        return bad
    scope = occupy_scope(prior_text)
    if not scope:
        return bad
    prior = set(int(m.group(2)) for m in ID_ANY_RE.finditer(scope))
    for n in nums:
        if int(n) in prior:
            bad.append(n)
    return bad


def normalize_round(t):
    return re.sub(r'第\s*(\d+)\s*轮', r'第\1轮', t)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--round', type=int, required=True)
    ap.add_argument('--mode', choices=('occupy', 'landed'), required=True)
    ap.add_argument('--root', default='D:\\学科知识采集')
    ap.add_argument('--allow-reuse', action='store_true',
                    help='显式允许复用历史编号（默认不允许，命中即判 ID_REUSE）')
    a = ap.parse_args()

    tdir = os.path.join(a.root, '台账')
    ledgers = ('索引.md', '状态.md')
    texts = {}
    for name in ledgers:
        t = read_text(os.path.join(tdir, name))
        if t is None:
            print('台账缺失：%s' % name)
            return 3
        # v6 适配（第122轮索引拆分）：索引.md 已瘦身为目录页，历史轮次正文迁至
        # _归档\索引_分卷A|B|C。此处把三卷按 A→B→C 前置拼接到目录页之前，恢复
        # 「历史在前、本轮新登记在后」的原时序，使锚点查找与占号比对口径不变。
        if name == '索引.md':
            t = _with_index_volumes(a.root, t)
        texts[name] = t

    print('=' * 70)
    print('占号校验 v5  round=%d  mode=%s  root=%s' % (a.round, a.mode, a.root))
    print('=' * 70)

    decl, misses, incompletes, no_block, no_path = {}, {}, [], [], []
    declared_nums = {}

    for name in ledgers:
        all_blocks, hit, nblk, amin = extract_blocks(texts[name], a.round)
        if not hit:
            if not all_blocks:
                no_block.append(name)
                print('%s：本轮无占号段（只读轮或空轮）' % name)
                decl[name] = []
                continue
            blob = '\n'.join(all_blocks)
            ids = sorted(set(ID_RE.findall(blob)))
            if ids:
                no_path.append((name, ids))
                declared_nums[name] = ids
                verify_ids(a.root, name, ids)
                decl[name] = []
                continue
            print('%s：段内无路径也无编号（PARSE_FAIL）' % name)
            return 3

        sec = '\n'.join(hit)
        uniq, dup, wide = parse_paths(sec)
        if not uniq:
            ids = sorted(set(ID_RE.findall(sec)))
            if ids:
                no_path.append((name, ids))
                declared_nums[name] = ids
                verify_ids(a.root, name, ids)
                decl[name] = []
                continue
            print('%s：段内写有 .md 但既无路径也无编号（PARSE_FAIL）' % name)
            return 3
        leaked = [w for w in wide if w not in uniq]
        if leaked:
            incompletes.append((name, len(uniq), leaked))
        print('%s：%d 段合并，窄解析 %d 条，宽解析 %d 条%s'
              % (name, nblk, len(uniq), len(wide),
                 '，重复 %d 条' % len(dup) if dup else ''))
        declared_nums[name] = [m.group(1) for m in ID_RE.finditer(sec)]
        decl[name] = uniq

    # ---- v5 新增：编号复用检测 ----
    reuse_hits = []
    if not a.allow_reuse:
        for name in ledgers:
            lines = texts[name].splitlines()
            anchors = find_anchors(lines, a.round)
            prior_text = '\n'.join(lines[:anchors[0]]) if anchors else texts[name]
            nums = sorted(set(declared_nums.get(name) or []), key=lambda x: int(x))
            if nums:
                bad = check_reuse(name, prior_text, nums)
                if bad:
                    reuse_hits.append((name, bad))
        if reuse_hits:
            print('\n[ID_REUSE] 本轮编号此前已被使用，停止：')
            for name, bad in reuse_hits:
                print('  %s：编号 %s 在历史台账中已出现' % (name, ', '.join(bad)))
            print('\n判定：ID_REUSE')
            return 2

    if incompletes:
        print('\n[INCOMPLETE] 存在被字符集截断的路径，停止：')
        for name, n, leaked in incompletes:
            print('  %s：窄解析 %d 条，另有 %d 条未识别' % (name, n, len(leaked)))
            for w in leaked:
                print('      | %s' % w)
        print('\n判定：PARSE_INCOMPLETE')
        return 4

    def key(p):
        d, _, fn = p.partition('/')
        m = ID_RE.search(fn)
        return (d, 'KJ-' + m.group(1)) if m else (d, fn)

    groups = {}
    for n in ledgers:
        for q in decl.get(n) or []:
            groups.setdefault(key(q), []).append((n, q))

    k1 = {key(q) for q in decl.get(ledgers[0]) or []}
    k2 = {key(q) for q in decl.get(ledgers[1]) or []}
    if k1 and k2 and k1 != k2:
        print('\n判定：DECL_MISMATCH')
        print('两份台账的占号声明不一致（目录+编号归一后比较）：')
        for x in sorted(k1 - k2):
            print('  仅%s：%s' % (ledgers[0], x))
        for x in sorted(k2 - k1):
            print('  仅%s：%s' % (ledgers[1], x))
        return 2

    if not groups:
        if no_block and len(no_block) == len(ledgers):
            print('\n判定：NO_BLOCK')
            print('本轮无占号段，无声明可校验（只读轮/空轮属正常）。')
            return 0
        if no_path:
            print('\n判定：NO_PATH_DECL_OK')
            print('本轮采用编号制写法，已按编号逐件核验（见上），无路径声明需比对。')
            return 0
        print('\n判定：PARSE_FAIL')
        return 3

    hit, miss, predecl = [], [], []
    for k in sorted(groups):
        paths = [q for _, q in groups[k]]
        exist = [q for q in paths if os.path.exists(to_abs(a.root, q))]
        if exist:
            hit.append(k)
            for q in paths:
                if q not in exist:
                    alt = next((e for e in exist if e != q), None)
                    if alt:
                        predecl.append((q, alt))
        else:
            miss.append(k)
            print('  [MISS   ] %s -> %s' % (k[0], ', '.join(paths)))

    print('\n声明 %d 条（归一 %d 件）｜命中 %d 件｜口径差异 %d 条｜缺失 %d 件'
          % (sum(len(v) for v in groups.values()), len(groups), len(hit), len(predecl), len(miss)))
    for q, alt in predecl:
        print('  [PREDECL] %s' % q)
        print('            实体为 %s（旧口径名，历史文本不改）' % alt)

    if a.mode == 'occupy' and not hit:
        print('\n判定：MATCH_ZERO')
        print('占号阶段：声明的实体均未落盘，符合"占号在先"的纪律。')
        return 0

    if miss:
        print('\n判定：MATCH_PARTIAL')
        return 2
    if a.mode == 'occupy':
        print('\n判定：MATCH_ALL')
        print('占号阶段不该已有实体，却全部存在：编号被抢占或重复落盘，停止。')
        return 2
    print('\n判定：%s' % ('MATCH_ALL_PREDECL' if predecl else 'MATCH_ALL'))
    print('落盘完整，占号与实体一致%s。' % ('（含预告名改名映射）' if predecl else '。'))
    return 0


if __name__ == '__main__':
    sys.exit(main())
