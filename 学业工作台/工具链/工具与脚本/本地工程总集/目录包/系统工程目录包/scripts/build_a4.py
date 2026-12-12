# -*- coding: utf-8 -*-
"""
build_a4.py  把源层 markdown 册转为 A4 纯文本层级稿

规则（对齐用户打印偏好）
    一、禁用 #、表格竖线、代码围栏、粗体星号
    二、标题层级 → 一、(一)、1.、(1)、①
    三、每行 ≤ 40 个汉字宽度（中文计 1，ASCII 计 1）
    四、编号可读出信息：册名取自文件名顺序 00→10、05(应用)

输入
    references/00-10（含 04-增补）、applications/05 全六册
输出
    prints/A4-纯文本稿.txt（v0.9.2 起固定落在 prints/，不再写包根）

依赖
    仅 Python 3 标准库
"""

import io
import os
import re

WIDTH = 40

CN_NUM = "零一二三四五六七八九十"
CN_NUM_MAP = {c: i for i, c in enumerate(CN_NUM)}


def cn_to_int(s):
    """把 '十二' 这类中文数字转成 int；失败返回 None。"""
    if not s:
        return None
    if s.isdigit():
        return int(s)
    total, cur, ok = 0, 0, True
    for ch in s:
        if ch in CN_NUM_MAP:
            if ch == "十":
                cur = 10 if cur == 0 else cur * 10
                total += cur
                cur = 0
            else:
                cur = CN_NUM_MAP[ch]
        else:
            ok = False
            break
    if not ok:
        return None
    return total + cur


def strip_leading_num(text):
    """去掉标题里已有的 '一、' '(一)' '1.' 之类前缀，避免重复编号。"""
    return re.sub(r"^\s*([一二三四五六七八九十]+、|（[一二三四五六七八九十]+）|\d+[\.、]\s*)", "", text).strip()


def level_prefix(level, counters):
    """按层级返回中文编号前缀，并维护计数器。"""
    while len(counters) < level:
        counters.append(0)
    counters[level - 1] += 1
    for i in range(level, len(counters)):
        counters[i] = 0
    n = counters[level - 1]
    if level == 1:
        return "一、", n
    if level == 2:
        return "（一）", n
    if level == 3:
        return "%d." % n, n
    if level == 4:
        return "（%d）" % n, n
    return "①", n


def wrap(text, width=WIDTH):
    """中文友好的折行：CJK 逐字断，ASCII 单词整体不断；
    仅当某个 ASCII 词自身超过宽度（如长网址）才硬断。"""
    text = text.rstrip()
    if not text:
        return [""]
    # 切词：CJK 单字 / 不含 CJK 的连续段 / 空白
    tokens = re.findall(r"[\u4e00-\u9fff]|[^\s\u4e00-\u9fff]+|\s+", text)
    out = []
    line = ""
    for tk in tokens:
        if tk.isspace():
            if len(line) + 1 <= width:
                line += " "
            else:
                if line:
                    out.append(line.rstrip())
                line = ""
            continue
        if len(line) + len(tk) <= width:
            line += tk
        else:
            if line:
                out.append(line.rstrip())
            if len(tk) > width:
                for k in range(0, len(tk), width):
                    out.append(tk[k:k + width])
                line = ""
            else:
                line = tk
    if line:
        out.append(line.rstrip())
    return out


def is_table_sep(line):
    return bool(re.match(r"^\s*\|?[\s:\-|]+\|?\s*$", line)) and "-" in line


def parse_table_block(lines):
    """把一段表格转成纯文本行。"""
    rows = []
    for ln in lines:
        ln = ln.strip().strip("|")
        cells = [c.strip() for c in ln.split("|")]
        rows.append(cells)
    # rows[0]=表头, rows[1]=分隔, rows[2:]=数据
    header = rows[0] if rows else []
    data = rows[2:] if len(rows) > 2 else rows[1:]
    out = []
    if header:
        for wl in wrap("表头：" + "、".join(header)):
            out.append(wl)
    for r in data:
        joined = "｜".join(r)
        for wl in wrap("· " + joined):
            out.append(wl)
    return out


def clean_inline(text):
    """去掉 ** 粗体、 ` 行内代码、> 引用符。"""
    text = text.replace("**", "").replace("`", "")
    text = re.sub(r"^\s*>\s?", "注：", text)
    return text


def transform_file(path, ceshi_order):
    """转换单个 markdown 文件为行列表。"""
    lines = io.open(path, encoding="utf-8").read().split("\n")
    out = []
    counters = []  # 各层级计数器
    i = 0
    n = len(lines)
    # 册名
    base = os.path.basename(path)
    m = re.match(r"(\d+)-(.+)\.md", base)
    if m:
        out.append("■ " + m.group(2) + "（" + m.group(1) + "册）")
    else:
        out.append("■ " + base)
    out.append("─" * WIDTH)
    while i < n:
        raw = lines[i]
        stripped = raw.strip()
        # 代码围栏
        if stripped.startswith("```"):
            i += 1
            while i < n and not lines[i].strip().startswith("```"):
                for wl in wrap("    " + clean_inline(lines[i])):
                    out.append(wl)
                i += 1
            i += 1
            continue
        # 标题
        hm = re.match(r"^(#{1,6})\s+(.*)$", raw)
        if hm:
            # H1 是册名，已由 transform_file 开头单独输出，跳过，避免"一、00 编号总表"重复
            level = len(hm.group(1)) - 1
            if level < 1:
                i += 1
                continue
            title = clean_inline(strip_leading_num(hm.group(2)))
            prefix, _ = level_prefix(level, counters)
            for wl in wrap(prefix + title):
                out.append(wl)
            i += 1
            continue
        # 表格
        if "|" in stripped and not stripped.startswith("#"):
            block = []
            while i < n and "|" in lines[i] and lines[i].strip():
                block.append(lines[i])
                i += 1
            # 去掉分隔行
            block = [b for b in block if not is_table_sep(b)]
            for wl in parse_table_block(block):
                out.append(wl)
            continue
        # 普通行
        if not stripped:
            out.append("")
            i += 1
            continue
        text = clean_inline(raw)
        # 保留原有缩进含义：以空格开头视为次级，不强行拍平
        indent = len(raw) - len(raw.lstrip(" "))
        prefix_indent = "    " * (indent // 4)
        for wl in wrap(prefix_indent + text):
            out.append(wl)
        i += 1
    return out


def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    order = [
        "references/00-编号总表.md",
        "references/01-原著脉络.md",
        "references/02-核心概念与维度.md",
        "references/03-哲学基础与唯物辩证方法.md",
        "references/04-方法论工具箱.md",
        "references/04-方法论工具箱-增补.md",
        "references/06-学科系统化操作规程.md",
        "references/07-工程实际应用.md",
        "references/08-文献索引.md",
        "references/09-方法族与标准.md",
        "references/10-流派对照.md",
        "applications/05-学科理论应用.md",
        "applications/05-01-理科元层.md",
        "applications/05-02-文科元层.md",
        "applications/05-03-共同层.md",
        "applications/05-04-跨科练习示例.md",
        "applications/05-05-逻辑元层.md",
    ]
    all_lines = []
    for rel in order:
        p = os.path.join(root, rel)
        if not os.path.exists(p):
            print("[跳] 不存在：" + rel)
            continue
        all_lines.append("═" * WIDTH)
        all_lines.append("")
        all_lines.extend(transform_file(p, rel))
        all_lines.append("")
    out_dir = os.path.join(root, "prints")
    if not os.path.isdir(out_dir):
        os.makedirs(out_dir)
    out_path = os.path.join(out_dir, "A4-纯文本稿.txt")
    io.open(out_path, "w", encoding="utf-8").write("\n".join(all_lines))
    # 统计超宽行
    over = [ln for ln in all_lines if len(ln) > WIDTH]
    print("已生成：" + out_path)
    print("总行数：%d，超 %d 字宽行数：%d" % (len(all_lines), WIDTH, len(over)))
    if over:
        print("超宽样例：")
        for ln in over[:5]:
            print("  [%d] %s" % (len(ln), ln))


if __name__ == "__main__":
    main()
