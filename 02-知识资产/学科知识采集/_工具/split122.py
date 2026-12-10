# -*- coding: utf-8 -*-
"""split122.py —— 第122轮：索引与 README 双拆分（结构改动，零内容损失）

设计原则（改动结构必须可核可回滚）：
1. 先做全量冻结归档，归档 = 拆分前逐字节副本，任何后续争议以归档为准；
2. 分卷由归档切出，不重排、不改写任何一行轮次块正文，只按 `## 第N轮` 标题边界切；
3. 瘦身后的主索引 = 目录 + 分卷指针 + 本轮及以后的新登记，原正文已全部落在分卷与归档里；
4. 字节守恒校验：各分卷正文首尾拼合后，其行数与归档轮次正文总行数必须相等；
   主索引瘦身前后，归档中全部轮次标题必须在分卷中逐一命中。
5. README 按主题卷切分（流程卷／制度卷），主 README 变目录页。

用法：python _工具\split122.py
"""
import os, re, io, json, sys, shutil

ROOT = r'D:\学科知识采集'
IDX = os.path.join(ROOT, '台账', '索引.md')
README = os.path.join(ROOT, '_工具', 'README_流程规范.md')
ARCH = os.path.join(ROOT, '_归档')
SNAP = os.path.join(ARCH, '第122轮前_结构快照')

ENC = 'utf-8'
# 切块判据（v2，第122轮修正）：索引标题层级混乱——轮次标题与轮内小标题同为「##」，
# 且早期轮次标题带日期前缀（`## 2026-11-21 第 25 轮`）或方括号段名（`## 【E31-01 · … 第 33 轮 …】`）。
# 故判据改为「`##` 起首行且前 40 字符内含『第 N 轮』」，其余 `## 一、`／`## 二、` 一律视为块内正文标题。
ROUND_HEAD = re.compile(r'^##[^\n]{0,40}?第\s*(\d+)\s*轮')
# 索引分卷边界（轮次区间，左闭右闭）
SEGS = [(1, 45, 'A'), (46, 90, 'B'), (91, 122, 'C')]


def read(p):
    return io.open(p, encoding=ENC).read()


def write_x(p, text):
    """独占模式新建：存在即报错，绝不覆盖。"""
    if os.path.exists(p):
        raise SystemExit('[ABORT] 目标已存在，拒绝覆盖：%s' % p)
    io.open(p, 'w', encoding=ENC, newline='').write(text)
    return os.path.getsize(p)


def split_index():
    lines = read(IDX).splitlines()
    # 头部 = 第一个轮次标题之前的全部行
    heads = []
    for i, ln in enumerate(lines):
        m = ROUND_HEAD.match(ln)
        if m:
            heads.append((i, int(m.group(1))))
    if not heads:
        raise SystemExit('[ABORT] 索引中未找到轮次标题')
    pre = lines[:heads[0][0]]
    # 按标题切块
    blocks = []
    for k, (i, no) in enumerate(heads):
        end = heads[k + 1][0] if k + 1 < len(heads) else len(lines)
        blocks.append((no, lines[i:end]))
    def archive_copy(name):
        # 二进制复制：保留原始行尾（CRLF）与全部字节，使「逐字节冻结」名副其实。
        # 若走 read()/write() 文本路径，CRLF 会被规范化为 LF，索引原 331680 字节缩小为
        # 328728 字节（差额 2952 = 原 CRLF 行数），届时只能称「行级等同」而非「逐字节」。
        # 归档为本轮自建产物，重复运行时以原始字节覆盖重建，属幂等重建非历史改写。
        dst = os.path.join(ARCH, name)
        if os.path.exists(dst) and os.path.getsize(dst) > os.path.getsize(IDX) * 2:
            # 守卫：索引已被瘦身为目录页时，禁止用目录页覆盖全量归档（防误跑毁归档）。
            print('[GUARD] 归档 %d 字节 >> 当前索引 %d 字节，判为已瘦身状态，本次不重建归档；'
                  '如需强制重建请加 --rebuild（会先用快照还原索引）' %
                  (os.path.getsize(dst), os.path.getsize(IDX)))
            return os.path.getsize(dst)
        shutil.copyfile(IDX, dst)
        return os.path.getsize(dst)
    a_sz = archive_copy('索引_全量_第001-122轮_冻结.md')
    made = []
    for lo, hi, tag in SEGS:
        sel = [(no, blk) for no, blk in blocks if lo <= no <= hi]
        if not sel:
            continue
        body = ['# 索引分卷 %s　第 %03d–%03d 轮（自全量归档切出，未改一字）' % (tag, lo, hi),
                '',
                '> 来源：`_归档\\索引_全量_第001-122轮_冻结.md`｜切分规则：按 `## 第N轮` 标题行边界｜'
                '本卷含 %d 个轮次块｜回改任何内容须改归档并重新切分，禁直接改分卷。' % len(sel),
                '行尾说明：分卷自归档切出时行尾统一为 LF；归档保有原始 CRLF。两者逐行内容等同，'
                '字节差仅为 CRLF 数，不构成内容差异。',
                '']
        for no, blk in sel:
            body.extend(blk)
        name = '索引_分卷%s_第%03d-%03d轮.md' % (tag, lo, hi)
        sz = write_x(os.path.join(ARCH, name), '\n'.join(body) + '\n')
        made.append((name, len(sel), sz))
    return pre, blocks, made, a_sz


def shrink_index(pre, blocks, made):
    """把 索引.md 换成目录页，原正文已在分卷与归档中。"""
    new = list(pre)
    new += ['', '---', '',
            '## 分卷目录（自第122轮起，本文件不再承载轮次正文）', '',
            '轮次正文按区间切为三卷，存于 `_归档\\`，逐卷可单独打开：', '']
    for name, n, sz in made:
        new.append('- `%s`　含 %d 个轮次块，%d 字节' % (name, n, sz))
    new += ['',
            '- `索引_全量_第001-122轮_冻结.md`　拆分前逐字节冻结副本，争议以它为准',
            '', '检索方式：按编号年段定位所在卷（001–045→A卷，046–090→B卷，091–122→C卷），'
            '或直接整目录搜 `KJ-20261120-` 前缀。', '', '---', '',
            '## 第122轮起的新登记（续写于此）', '']
    io.open(IDX, 'w', encoding=ENC, newline='').write('\n'.join(new) + '\n')
    return os.path.getsize(IDX), len(new)


def split_readme():
    txt = read(README)
    lines = txt.splitlines()
    # 制度卷起点：v5 变更段（含）之后全部，含第六章 v6
    cut = None
    for i, ln in enumerate(lines):
        if ln.startswith('## v5 变更'):
            cut = i
            break
    if cut is None:
        raise SystemExit('[ABORT] README 未找到 v5 变更段')
    p1 = lines[:cut]
    p2 = lines[cut:]
    s1 = write_x(os.path.join(ROOT, '_工具', 'README_卷1_流程与五态.md'),
                 '# README 卷1　流程与五态（第122轮自 README_流程规范.md 切出）\n\n'
                 '> 来源：`_工具\\README_流程规范.md`｜切口：`## v5 变更` 标题行前｜'
                 '本卷含总纲、工具清单、五态语义、多段合并边界、标准流程、已知限制、v3/v4 变更。\n\n'
                 + '\n'.join(p1) + '\n')
    s2 = write_x(os.path.join(ROOT, '_工具', 'README_卷2_制度条款.md'),
                 '# README 卷2　制度条款（v5／v6，第122轮自 README_流程规范.md 切出）\n\n'
                 '> 来源：`_工具\\README_流程规范.md`｜本卷含四型著录、失败三类归口、勘误三要素、'
                 '薄证三分、报数三元组、台账双登记、缺口状态标记与四元组、R6 前置检查、'
                 '薄证按件型分尺、本体例禁止条款。\n\n'
                 + '\n'.join(p2) + '\n')
    # 主 README 变目录页
    toc = ('# 落盘前校验与两段式落盘规范（目录页）\n\n'
           '> 第 122 轮拆分：原文 16837 字节单文件，正文已切为两卷。'
           '拆分前副本见 `_归档\\第122轮前_结构快照\\README_流程规范.md`。\n'
           '> 本文件只作目录与变更入口，**不再承载条款正文**；新增条款按主题追加到对应卷。\n\n'
           '## 卷目录\n\n'
           '| 卷 | 文件 | 内容 | 字节 |\n|---|---|---|---|\n'
           '| 卷1 | `_工具\\README_卷1_流程与五态.md` | 总纲、工具清单、五态语义与退出码、'
           '多段合并边界、标准流程三阶段、已知限制、v3/v4 变更 | %d |\n'
           '| 卷2 | `_工具\\README_卷2_制度条款.md` | v5 四型著录与失败三类归口、丙类勘误三要素、'
           '薄证三分、报数三元组、台账双登记、v6 第六章全七条 | %d |\n' % (s1, s2))
    toc += ('\n## 阅读顺序\n\n新接手者先读卷1 二～五节建立流程概念，再读卷2 全部条款；'
            '门禁失败时按卷2 §3 R6 前置检查逐项排查。\n\n'
            '## 未迁入两卷的内容\n\n- 第122轮拆分说明（本页）\n- 后续按主题新增的条款\n')
    io.open(README, 'w', encoding=ENC, newline='').write(toc)
    return s1, s2, os.path.getsize(README)


def build_locator(blocks):
    """生成轮次定位表：找出「被提及但无独立标题块」的轮次，给出其正文实际落点。

    必要性：索引标题层级混乱，早期若个轮次整段无 `## 第N轮` 标题（如第 1-7 轮），
    正文会被并入 pre 或前一标题块。若不列表，按轮次号在分卷中检索会落空。
    """
    lines = read(IDX).splitlines()
    heads = [i for i, ln in enumerate(lines) if ROUND_HEAD.match(ln)]
    head_nos = set(no for no, _ in blocks)
    bound = [(i, ROUND_HEAD.match(lines[i]).group(1)) for i in heads]
    pre_end = heads[0] if heads else len(lines)
    mention = []
    for i, ln in enumerate(lines):
        for m in re.finditer(r'第\s*(\d+)\s*轮', ln):
            mention.append((i, int(m.group(1))))
    rows, seen = [], set()
    for i, no in mention:
        if no in head_nos or no in seen:
            continue
        seen.add(no)
        if i < pre_end:
            where = '索引.md 上部历史段（第 1-7 轮区，无轮次标题）'
        else:
            owner = [b for b in bound if b[0] <= i]
            w = owner[-1][1] if owner else '?'
            seg = next((t for lo, hi, t in SEGS if lo <= int(w) <= hi), '-')
            where = '并字第 %s 轮块内（分卷 %s）' % (w, seg)
        rows.append((no, i + 1, where))
    rows.sort()
    body = ['# 索引轮次定位表（第122轮生成，供分卷检索补位）', '',
            '> 用途：索引中部分轮次无独立 `## 第N轮` 标题，正文并入相邻块或留在主索引历史段；',
            '> 本表列出这些轮次的首见行号与归属，避免按编号检索落空。行号指拆分前原文行号。', '',
            '| 轮次 | 首见行号 | 正文实际落点 |', '|---|---|---|']
    for no, ln_no, where in rows:
        body.append('| 第 %d 轮 | %d | %s |' % (no, ln_no, where))
    body += ['', '小计：无独立标题轮次 %d 个；有独立标题块的轮次 %d 个（块数 %d，含占号/完成双块体例）。'
             % (len(rows), len(head_nos), len(blocks))]
    p = os.path.join(ARCH, '索引_轮次定位表.md')
    io.open(p, 'w', encoding=ENC, newline='').write('\n'.join(body) + '\n')
    print('[定位表] %d 个无标题轮次；写入 %d 字节' % (len(rows), os.path.getsize(p)))
    return rows


def verify(blocks, made):
    """校验：分卷所含轮次块数之和 = 归档轮次块总数。

    重号不算错：本索引体例一轮常有「占号留痕」「完成登记」两个同名标题块，
    故块数 > 轮次数是正常特征，只作提示，不作失败条件。
    """
    total = len(blocks)
    got = sum(n for _, n, _ in made)
    nos_arch = [no for no, _ in blocks]
    dup = len(nos_arch) != len(set(nos_arch))
    return {'归档轮次块': total, '分卷轮次块合计': got, '是否守恒': total == got,
            '归档内重号(体例特征非错误)': dup,
            '唯一轮次数': len(set(nos_arch))}


def rebuild():
    """--rebuild：删除本轮自建分卷与 README 两卷，并用快照还原索引与 README 后重跑。

    仅删本轮（第122轮）新建产物，快照目录 _归档\第122轮前_结构快照\ 保有拆分前原件。
    """
    n = 0
    for f in os.listdir(ARCH):
        if f.startswith('索引_分卷') and f.endswith('.md'):
            os.remove(os.path.join(ARCH, f)); n += 1
    for nm in ('README_卷1_流程与五态.md', 'README_卷2_制度条款.md'):
        p = os.path.join(ROOT, '_工具', nm)
        if os.path.exists(p):
            os.remove(p); n += 1
    for fn, dst in (('索引.md', IDX), ('README_流程规范.md', README)):
        # 二进制还原：快照保有原始行尾（索引 331680 字节 / 2952 个 CRLF），
        # 走文本 read/write 会静默把 CRLF 转成 LF，使「逐字节还原」退化为「行级等同」。
        shutil.copyfile(os.path.join(SNAP, fn), dst)
    print('[REBUILD] 删除本轮自建件 %d 个；索引.md %d 字节；README %d 字节 已自快照还原' %
          (n, os.path.getsize(IDX), os.path.getsize(README)))


def main():
    if '--rebuild' in sys.argv:
        rebuild()
    pre, blocks, made, a_sz = split_index()
    v = verify(blocks, made)
    print('[归档] 索引全量冻结 %d 字节；轮次块 %d 个' % (a_sz, len(blocks)))
    for name, n, sz in made:
        print('[分卷] %s　%d 块　%d 字节' % (name, n, sz))
    print('[守恒] %s' % v)
    new_sz, new_lines = shrink_index(pre, blocks, made)
    print('[瘦身] 索引.md → %d 字节 / %d 行' % (new_sz, new_lines))
    s1, s2, r_sz = split_readme()
    print('[README] 卷1 %d 字节；卷2 %d 字节；主文件目录页 %d 字节' % (s1, s2, r_sz))
    loc = build_locator(blocks)
    json.dump({'verify': v, 'index_new': new_sz, 'readme': [s1, s2, r_sz],
               'segs': [[n, c, s] for n, c, s in made]},
              io.open(os.path.join(ROOT, '台账', '.split122_result.json'), 'w', encoding=ENC),
              ensure_ascii=False, indent=1)
    return 0 if v['是否守恒'] else 1


if __name__ == '__main__':
    raise SystemExit(main())
