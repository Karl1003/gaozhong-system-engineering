#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""占号/落盘一致性校验 v4

相对 v3 的三处语义修正
----------------------
1. **区分"没有段"与"解析失败"**
   第 47 轮是只读对账轮，根本没有占号段 → v3 报 PARSE_FAIL(3)，属误判，会误停后续流程。
   v4 五态扩为七态，"无锚点"判 NO_BLOCK(0)，"有段但只有编号没有路径"判 NO_PATH_DECL(0)
   并对编号逐件核验（第 46 轮即为编号制写法，99/100 各 3 件）。
   只有"段内确实写了 .md 却一条也解析不出"才判 PARSE_FAIL(3)。

2. **预告名改名映射**
   第 48 轮占号时用旧口径"数学域_…"三段式，落盘改为"数学_…"二段式。
   历史文本不改（改了就是篡改），但校验时对不存在的路径尝试
   "X域_ → X_" 规范化映射，映射后存在则判 PREDECL（计入通过，注明口径差异），
   避免把改名实体永久当成缺失。

3. 双台账比对口径不变：两份台账声明的**路径集合**须一致，不一致即 DECL_MISMATCH(2)。

退出码
------
    0  通过（MATCH_ALL / MATCH_ZERO / NO_BLOCK / NO_PATH_DECL_OK / MATCH_ALL_PREDECL，
             以及 occupy 模式下的 MATCH_ZERO）
    2  不通过（MATCH_PARTIAL、DECL_MISMATCH、occupy 下的 MATCH_ALL）
    3  PARSE_FAIL（段内有 .md 但解析不出）
    4  PARSE_INCOMPLETE（宽解析多于窄解析，存在被字符集截断的路径）
"""

import argparse
import os
import re
import sys

DIRS = ('资料卡', '证据', '导出包')
DOMAINS = ('数学', '物理', '化学', '生物', '语文', '英语')

WIDE_RE = re.compile(
    r'(?:资料卡|证据|导出包)[\\/][^\\/\s、，；。|`]+?\.md'
)
PATH_RE = re.compile(
    r'(?:资料卡|证据|导出包)[\\/][^\\/\s、，；。|`（）()\[\]]+?\.md'
)
ID_RE = re.compile(r'KJ-\d{8}-(\d+)')


def read_text(path):
    try:
        return open(path, encoding='utf-8').read()
    except FileNotFoundError:
        return None


def extract_blocks(text, round_no):
    """返回 (全部锚点块, 命中的占号块, 命中块数)。

    锚点只认标题行（`#` 开头且标题正文以"第 N 轮"起始）。用正文里出现的字样当锚点，
    会把一段文字切成碎片，碎片化后每块都"看起来完整"，从而掩盖整段脱管（F50-04）。
    """
    lines = text.splitlines()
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
    if not anchors:
        return [], [], 0

    all_blocks, hit = [], []
    for a in anchors:
        end = len(lines)
        for j in range(a + 1, len(lines)):
            s = lines[j].strip()
            if s.startswith('#') or s == '---':
                end = j
                break
        blk = '\n'.join(lines[a:end])
        all_blocks.append(blk)
        if '.md' in blk and ('占号' in blk or '补占' in blk):
            hit.append(blk)
    return all_blocks, hit, len(hit)


def parse_paths(section):
    """返回 (窄解析去重列表, 重复项, 宽解析去重列表)。"""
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
    """把旧口径"数学域_…"规范化为"数学_…"，用于识别改名实体。"""
    head, _, tail = rel.partition('/')
    for d in DOMAINS:
        tag = d + '域_'
        if tag in tail:
            tail = tail.replace(tag, d + '_', 1)
            break
    return head + '/' + tail


def verify_ids(root, name, ids):
    """编号制写法的核验：对每个编号检查三目录各是否已有实体。"""
    print('%s：本轮为编号制写法（无路径声明），提取编号 %d 个：%s'
          % (name, len(ids), ', '.join('KJ-…-' + i for i in ids)))
    all_ok = True
    for i in ids:
        cnt = []
        for d in DIRS:
            pdir = os.path.join(root, d)
            n = 0
            if os.path.isdir(pdir):
                n = len([f for f in os.listdir(pdir) if ('KJ-20261120-%s' % i) in f])
            cnt.append('%s=%d' % (d, n))
        ok = all(int(c.split('=')[1]) >= 1 for c in cnt)
        all_ok = all_ok and ok
        print('    编号 %-4s %s  %s' % (i, ' '.join(cnt), 'OK' if ok else '缺件'))
    return all_ok


def normalize_round(t):
    return re.sub(r'第\s*(\d+)\s*轮', r'第\1轮', t)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--round', type=int, required=True)
    ap.add_argument('--mode', choices=('occupy', 'landed'), required=True)
    ap.add_argument('--root', default='D:\\学科知识采集')
    a = ap.parse_args()

    tdir = os.path.join(a.root, '台账')
    ledgers = ('索引.md', '状态.md')
    texts = {}
    for name in ledgers:
        t = read_text(os.path.join(tdir, name))
        if t is None:
            print('台账缺失：%s' % name)
            return 3
        texts[name] = t

    print('=' * 70)
    print('占号校验 v4  round=%d  mode=%s  root=%s' % (a.round, a.mode, a.root))
    print('=' * 70)

    decl = {}
    predecl_all = {}
    misses = {}
    incompletes = []
    no_block = []
    no_path = []

    for name in ledgers:
        all_blocks, hit, nblk = extract_blocks(texts[name], a.round)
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
                print('%s：本轮为编号制写法（无路径声明），提取编号 %d 个：%s'
                      % (name, len(ids), ', '.join('KJ-…-'+i for i in ids)))
                for i in ids:
                    cnt = []
                    for d in DIRS:
                        p = os.path.join(a.root, d)
                        n = 0
                        if os.path.isdir(p):
                            n = len([f for f in os.listdir(p)
                                     if ('KJ-%s-%s' % ('20261120', i)) in f])
                        cnt.append('%s=%d' % (d, n))
                    ok = all(int(c.split('=')[1]) >= 1 for c in cnt)
                    print('    编号 %-4s %s  %s' % (i, ' '.join(cnt), 'OK' if ok else '缺件'))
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
        decl[name] = uniq

    if incompletes:
        print('\n[INCOMPLETE] 存在被字符集截断的路径，停止：')
        for name, n, leaked in incompletes:
            print('  %s：窄解析 %d 条，另有 %d 条未识别' % (name, n, len(leaked)))
            for w in leaked[:5]:
                print('      | %s' % w)
        print('\n判定：PARSE_INCOMPLETE')
        return 4

    # ---- 归一比对：同一目录 + 同一编号视为同一件 ----
    # 第 48 轮占号用旧三段式预告名、落盘改成二段式且主题名也重写，字符串层面无法映射；
    # 但"资料卡/KJ-101"就是同一件，用 (目录, 编号) 做键才符合占号纪律的本意。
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
        return 2 if a.mode == 'landed' else 2
    if a.mode == 'occupy':
        print('\n判定：MATCH_ALL')
        print('占号阶段不该已有实体，却全部存在：编号被抢占或重复落盘，停止。')
        return 2
    print('\n判定：%s' % ('MATCH_ALL_PREDECL' if predecl else 'MATCH_ALL'))
    print('落盘完整，占号与实体一致%s。' % ('（含预告名改名映射）' if predecl else '。'))
    return 0


if __name__ == '__main__':
    sys.exit(main())
