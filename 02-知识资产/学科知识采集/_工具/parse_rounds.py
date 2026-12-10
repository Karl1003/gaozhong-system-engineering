# -*- coding: utf-8 -*-
"""parse_rounds.py — 台账轮次分块解析（修正 F269-03 口径缺陷）

旧脚本只匹配 "## 第N轮（日期）占号X/Y"，漏收三类真实存在的标题形态：
  1) 前置日期型：    "## 2026-11-21 第 25 轮(占号 ...)"
  2) 方括号包裹型：  "## 【E31-01 ... 第 33 轮 ...】"
  3) 合并节点块：    "## 第98-109轮（报告节点）"  ← 旧脚本视为非轮头，轮号整体丢失
  4) 标题级别漂移：  "# 第 71 轮占号留痕"（一级）、"### 第 23 轮完成登记"（三级）
     旧脚本硬编码 "## " 前缀，导致 71-91、23、24 等轮整体漏收
另需排除正文章节头，如 "## 一、本轮落盘件"（含"轮"字但非轮次标题）。

用法：python parse_rounds.py [--file 索引.md]
输出：轮号清单、缺轮、非标头明细。
"""
import re, sys, os

CN = '一二三四五六七八九十'

def is_section_heading(line):
    body = line.lstrip('#').strip()
    # 以中文序号 + 、/．/. 开头的视为正文章节头
    if body and body[0] in CN and len(body) > 1 and body[1] in '、．.':
        return True
    if body.startswith('附录') or body.startswith('附记'):
        return True
    return False

def parse_rounds(text):
    rounds, merged, nonstandard = [], [], []
    for ln in text.split('\n'):
        if not ln.startswith('#'):
            continue
        if is_section_heading(ln):
            continue
        # 合并块：第A-B轮
        m = re.search(r'第\s*(\d+)\s*[-–—~]\s*(\d+)\s*轮', ln)
        if m:
            a, b = int(m.group(1)), int(m.group(2))
            merged.append((a, b, ln.strip()))
            rounds.extend(range(a, b + 1))
            continue
        m = re.search(r'第\s*(\d+)\s*轮', ln)
        if m:
            n = int(m.group(1))
            rounds.append(n)
            if not re.match(r'^##\s*第\s*\d+\s*轮', ln):
                nonstandard.append((n, ln.strip()))
    return sorted(set(rounds)), merged, nonstandard

def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    fn = os.path.join(root, '台账', '索引.md')
    for i, a in enumerate(sys.argv):
        if a == '--file' and i + 1 < len(sys.argv):
            fn = sys.argv[i + 1]
    text = open(fn, encoding='utf-8').read()
    rounds, merged, nonstd = parse_rounds(text)
    print('[FILE] %s  %d bytes' % (fn, os.path.getsize(fn)))
    print('[ROUNDS] 解析轮数=%d  区间=%d-%d' % (len(rounds), min(rounds), max(rounds)))
    print('[MERGED] 合并块 %d 个:' % len(merged))
    for a, b, ln in merged:
        print('   %d-%d  %s' % (a, b, ln))
    print('[NONSTD] 非标准轮头 %d 个（已计入，旧脚本会漏收）:' % len(nonstd))
    for n, ln in nonstd:
        print('   第%d轮  %s' % (n, ln))
    miss = sorted(set(range(min(rounds), max(rounds) + 1)) - set(rounds))
    print('[MISS] 缺轮 %d 个: %s' % (len(miss), miss))
    print('[EXIT] %d' % (0 if not miss else 2))

if __name__ == '__main__':
    main()
