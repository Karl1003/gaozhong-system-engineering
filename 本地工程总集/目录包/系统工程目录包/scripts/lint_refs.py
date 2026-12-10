#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
lint_refs.py  —  系统工程目录包 引用机检脚本（v0.9.2）
用法：
    python lint_refs.py <包根目录>
例：
    python lint_refs.py E:\\高中系统工程\\本地工程总集\\目录包\\系统工程目录包

检查七项（对应 SKILL.md 第三节自检第 2、3、4、5 条与 00 册第十一节）：
    0. 编号重号：同一编号在 00 册出现两条定义行（严格判定，见 find_duplicate_defs）
    1. 悬空引用：正文出现的 [XX-nn] 或裸写 XX-nn 是否都在 00 册有定义
       （STD 与 XY 两类允许裸写，见 00 册一（四）1 的例外条款，故一并检查）
    2. 未用编号：00 册定义了但全包从未被引用的编号（提示，非错误）
    3. 跨层越界：references/ 内出现 PHY/CHE/CHEM/BIO/MAT/CHI/ENG/HIS/POL/GEO 学科码
    4. 不可判定词：优秀/深刻/流畅/精彩/完善/丰富/深入/透彻 等
    5. 伪验收表述："理解即可" / "掌握 XX" / "熟悉 XX"
    6. 引文四项缺失迹象：出现"第 X 页"但同段落无年份或卷期

不参与机检的目录（施工件与历史件，非当前交付内容）：
    patch/  backups/  prints/

退出码：0 = 无 ERROR；1 = 有 ERROR。WARN 不影响退出码。
"""

import os
import re
import sys
import collections

# ---------- 配置 ----------

# 文献类前缀（00 册第六至十二节定义）
DOC_PREFIXES = ["ZZ", "LW", "JD", "XY", "CK", "STD"]
# 术语前缀
TERM_PREFIX = "EN"
# 方法前缀
METHOD_PREFIX = "M"
# 哲学范畴前缀
CATEGORY_PREFIX = "C"

# 待查证条目编号形如 01-1 / 07-3，出现在 08 册，不计入悬空引用
PENDING_PAT = re.compile(r"^\d{2}-\d$")

# 应用层学科码（源层不得出现）
DISCIPLINE_CODES = [
    "PHY", "CHE", "CHEM", "BIO", "MAT",
    "CHI", "ENG", "HIS", "POL", "GEO",
]

# 不可判定词（风格锁第 4 条）
VAGUE_WORDS = [
    "优秀", "深刻", "流畅", "精彩", "完善", "丰富",
    "深入", "透彻", "卓越", "出色", "良好", "较好",
]

# 伪验收表述（风格锁第 5 条）
FAKE_ACCEPT = [
    r"理解即可",
    r"掌握\s*[A-Za-z\u4e00-\u9fa5]{1,12}(?![，。、；])",
    r"熟悉\s*[A-Za-z\u4e00-\u9fa5]{1,12}(?![，。、；])",
]

# 引用标记： [ZZ-01] [LW-02] [EN-09] [M1] [C1] [STD-04]
REF_PAT = re.compile(
    r"\[(" + "|".join(DOC_PREFIXES) + r")-(\d{2,3})\]"
    r"|\[(EN)-(\d{2})\]"
    r"|\[(M)(\d{1,2})\]"
    r"|\[(C)(\d{1,2})\]"
)

# 裸写引用： STX-01 形态（不加方括号）。00 册一（四）1 允许 STD/XY 裸写，
# 其余四类亦一并纳入，避免"换一种写法即逃检"。
# 前置断言排除方括号形式（避免与 REF_PAT 重复计数），后置断言排除更长数字与右方括号。
BARE_PAT = re.compile(
    r"(?<!\[)(?<![A-Za-z])(" + "|".join(DOC_PREFIXES) + r")-(\d{2,3})(?![\d\]])"
)

# 方法号 M1—M14 与范畴号 C1—C10 按约定裸写，且定义分散在 04 册第五节、03 册第四节，
# 不在 00 册。故只统计用量（供"未用"判断），不作悬空判定。
BARE_MC_PAT = re.compile(r"(?<![A-Za-z\[])(M\d{1,2}|C\d{1,2})(?![\d\]])")

# 不参与机检的目录名（相对包根的任一路径段命中即跳过）
SKIP_DIRS = {"patch", "backups", "prints"}

# 00 册里定义行的形态： ZZ-01 / EN-09 / M1 / C1 ...
DEF_PAT = re.compile(
    r"^\s*\|?\s*((?:ZZ|LW|JD|XY|CK|STD)-\d{2,3})\s*\|"
    r"|^\s*((?:ZZ|LW|JD|XY|CK|STD)-\d{2,3})\b"
)

# 严格的"定义头"：出现在行首的前缀-编号
STRICT_DEF = re.compile(
    r"^\s{0,8}((?:ZZ|LW|JD|XY|CK|STD)-\d{2,3}|EN-\d{2}|M\d{1,2}|C\d{1,2})(?![0-9])"
)

PAGE_PAT = re.compile(r"第\s*\d+\s*[—\-~]\s*\d+\s*页|第\s*\d+\s*页")
YEAR_PAT = re.compile(r"(19|20)\d{2}")
# 卷期：英文 13(1) 形态 + 中文"第 55 卷／选集第 2 卷／第 3 册"
VOL_PAT = re.compile(r"\d+\s*\(\s*\d+\s*\)|第\s*\d+\s*[卷集册编]")


def read_text(path):
    with open(path, "r", encoding="utf-8", errors="replace") as f:
        return f.read()


def collect_files(root):
    """收集待检 md 文件：references/*.md, applications/**/*.md, skills 主文件

    跳过 SKIP_DIRS 中的目录（patch 为施工件，backups 与 prints 为历史件）。
    """
    out = []
    for base, dirs, names in os.walk(root):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for n in names:
            if not n.endswith(".md"):
                continue
            if n.endswith(".v080.md") or n.startswith("_"):
                continue
            out.append(os.path.join(base, n))
    return sorted(out)


def find_index(root):
    p = os.path.join(root, "references", "00-编号总表.md")
    return p if os.path.exists(p) else None


def parse_definitions(index_path):
    """从 00 册抽取已定义编号集合"""
    defs = set()
    if not index_path:
        return defs
    for line in read_text(index_path).splitlines():
        m = STRICT_DEF.match(line)
        if m:
            defs.add(m.group(1))
            continue
        # 表格形式 | ZZ-01 | ... 或 | **ZZ-01** |
        for cell in line.split("|"):
            c = cell.strip().strip("*").strip()
            mm = re.fullmatch(
                r"((?:ZZ|LW|JD|XY|CK|STD)-\d{2,3}|EN-\d{2}|M\d{1,2}|C\d{1,2})",
                c,
            )
            if mm:
                defs.add(mm.group(1))
    return defs


def norm(tag):
    return tag


def find_duplicate_defs(index_path):
    """严格判定"定义行"并找出重号。

    判定规则（两条之一即算定义行，避免把正文说明句误计）：
        1. 表格首列：| ZZ-01 | ... 或 | **ZZ-01** | ...
        2. 缩进条目：行首编号后紧跟全角空格（如 "    ZZ-07　《…》"）
    说明句如 "    STD-01、STD-02…的现行状态" 后接顿号、
    "    C5 无对应概念编号" 后接半角空格，均不计入。
    """
    if not index_path:
        return []
    ID = r"(?:ZZ|LW|JD|XY|CK|STD)-\d{2,3}|EN-\d{2}|M\d{1,2}|C\d{1,2}"
    pat_tab = re.compile(r"^\|\s*\**(" + ID + r")\**\s*\|")
    pat_line = re.compile(r"^\s{2,8}(" + ID + r")\u3000")
    pos = collections.defaultdict(list)
    for i, line in enumerate(read_text(index_path).splitlines(), 1):
        for pat in (pat_tab, pat_line):
            m = pat.match(line)
            if m:
                pos[m.group(1)].append(i)
                break  # 同一行只计一次
    return [(k, v) for k, v in pos.items() if len(v) > 1]


def main():
    if len(sys.argv) < 2:
        print("用法: python3 lint_refs.py <包根目录>")
        return 2
    root = os.path.abspath(sys.argv[1])
    if not os.path.isdir(root):
        print("目录不存在: %s" % root)
        return 2

    index_path = find_index(root)
    defs = parse_definitions(index_path)
    files = collect_files(root)

    errors = []
    warns = []
    used = collections.Counter()
    used_where = collections.defaultdict(set)

    # 0) 编号重号（同一编号在 00 册出现两条定义行）
    for tag, lns in find_duplicate_defs(index_path):
        errors.append(
            "[重号] 00 册 %s 定义了 %d 次，行 %s" % (tag, len(lns), "、".join(str(x) for x in lns))
        )

    for fp in files:
        rel = os.path.relpath(fp, root)
        is_index = (index_path and os.path.abspath(fp) == os.path.abspath(index_path))
        lines = read_text(fp).splitlines()
        in_app_layer = rel.startswith("applications")

        # 段落级年份/卷期标记：判据是"同段落"，不是"同一行"。
        # 多行引注（篇名一行、页码一行、卷次一行）只有段落判才不误报。
        seg_has_ref = {}
        _seg = 1
        for _ln in lines:
            if _ln.strip() == "":
                _seg += 1
            seg_has_ref.setdefault(_seg, False)
            if YEAR_PAT.search(_ln) or VOL_PAT.search(_ln):
                seg_has_ref[_seg] = True

        segno = 1
        for i, line in enumerate(lines, 1):
            if line.strip() == "":
                segno += 1
            # 1) 引用收集
            for m in REF_PAT.finditer(line):
                if m.group(1):
                    tag = "%s-%s" % (m.group(1), m.group(2))
                elif m.group(3):
                    tag = "EN-%s" % m.group(4)
                elif m.group(5):
                    tag = "M%s" % m.group(6)
                else:
                    tag = "C%s" % m.group(7)
                used[tag] += 1
                used_where[tag].add(rel)

            if is_index:
                continue  # 索引册本身不做其余检查

            # 2) 悬空引用（含裸写形式）
            #    方括号形式
            for m in REF_PAT.finditer(line):
                if m.group(1):
                    tag = "%s-%s" % (m.group(1), m.group(2))
                elif m.group(3):
                    tag = "EN-%s" % m.group(4)
                elif m.group(5):
                    tag = "M%s" % m.group(6)
                else:
                    tag = "C%s" % m.group(7)
                if tag not in defs:
                    errors.append("[悬空] %s:%d  %s  → 00 册未定义" % (rel, i, tag))
            #    裸写形式：仅六类文献前缀（M/C 按约定裸写，定义散在各册，不在此检）
            for m in BARE_PAT.finditer(line):
                tag = "%s-%s" % (m.group(1), m.group(2))
                used[tag] += 1
                used_where[tag].add(rel)
                if tag not in defs:
                    errors.append("[悬空·裸写] %s:%d  %s  → 00 册未定义" % (rel, i, tag))
            #    方法号与范畴号：只计用量，不判悬空
            for m in BARE_MC_PAT.finditer(line):
                used[m.group(1)] += 1
                used_where[m.group(1)].add(rel)

            # 3) 跨层越界（源层 references/ 与根目录 md 不得出现学科码）
            #    例外：体例说明行（写"编号格式为…，例 PHY-MEC-01"之类）不是跨层输出，
            #    是在规定编号格式本身，故按行跳过。
            is_format_rule = ("编号格式" in line) or ("格式为" in line)
            if not in_app_layer and not is_format_rule:
                for code in DISCIPLINE_CODES:
                    if re.search(r"\b%s-[A-Z]{2,3}-\d{2}\b" % code, line):
                        errors.append(
                            "[跨层] %s:%d  源层出现应用层学科知识点编号 %s" % (rel, i, code)
                        )

            # 4) 不可判定词
            #    a) 规则说明行本身列举这些词（如"禁'优秀／深刻'等"），不算违规
            #    b) 名词化用法（流畅度、深刻性）属学科术语，不算评价
            #    c) 专有名词（SSM 的"丰富图"rich picture）先剥离再判
            s = line
            for pt in ("丰富图", "流畅度", "深刻性", "完整性"):
                s = s.replace(pt, "")
            meta = ("不可判定" in line) or ("禁" in line and ("／" in line or "/" in line))
            for w in VAGUE_WORDS:
                if w in s and not meta:
                    warns.append("[措辞] %s:%d  含不可判定词「%s」" % (rel, i, w))

            # 5) 伪验收
            for pat in FAKE_ACCEPT:
                if re.search(pat, line):
                    # a) 规则说明行本身提及（禁/"表述"/"凡是"举例）
                    if any(k in line for k in ("禁", "不许", "不写", "禁止", "表述", "凡是")):
                        continue
                    # b) "理解即可"被引号括起 → 是在谈论该说法，不是在用
                    if '"理解即可"' in line or "“理解即可”" in line:
                        continue
                    # c) "掌握"名词化：已掌握的知识点／掌握不全／掌握了
                    if re.search(r"掌握[的了不]", line):
                        continue
                    # d) 课标课次枚举（一行列多课名，如"第五课…；第六课 掌握演绎推理"）
                    if line.count("课") >= 2:
                        continue
                    # e) 反面举例行：正在说明"这样写是错的"，本身不是伪验收
                    if "写成" in line or "当判据" in line or "表现：" in line:
                        continue
                    warns.append("[验收] %s:%d  疑似伪验收表述：%s" % (rel, i, line.strip()[:40]))

            # 6) 引文四项迹象：有页码但同段落无年份/卷期
            if PAGE_PAT.search(line):
                if not seg_has_ref.get(segno, False):
                    if "待纸本" in line or "待查证" in line or "大意如下" in line:
                        continue
                    if "第" in line and "步" in line:
                        continue  # "第三步"之类
                    warns.append("[引文] %s:%d  有页码但未见年份/卷期：%s" % (rel, i, line.strip()[:40]))

    # 7) 未使用编号
    for d in sorted(defs):
        if d not in used:
            warns.append("[未用] %s 在 00 册有定义，但全包正文未引用" % d)

    # ---------- 输出 ----------
    print("=" * 68)
    print("系统工程目录包 引用机检  v0.9.2")
    print("包根目录: %s" % root)
    print("索引册  : %s" % (os.path.relpath(index_path, root) if index_path else "未找到"))
    print("已定义编号: %d 个" % len(defs))
    print("被检文件  : %d 份" % len(files))
    print("=" * 68)

    if errors:
        print("\n【ERROR】%d 条（须修）" % len(errors))
        for e in errors:
            print("  " + e)
    else:
        print("\n【ERROR】0 条 —— 无悬空引用、无跨层越界")

    if warns:
        print("\n【WARN】%d 条（提示，可接受）" % len(warns))
        seen = set()
        n = 0
        for w in warns:
            if w in seen:
                continue
            seen.add(w)
            print("  " + w)
            n += 1
            if n >= 60:
                print("  ...（其余略）")
                break
    else:
        print("\n【WARN】0 条")

    print("\n" + "-" * 68)
    print("结论：%s" % ("PASS（无 ERROR）" if not errors else "FAIL（有 %d 条 ERROR）" % len(errors)))
    return 0 if not errors else 1


if __name__ == "__main__":
    sys.exit(main())
