#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""学科教材 Markdown 符号统一处理：数学乱码、物理量下标、化学式下标、语文角标注释。
用法: python symbols.py <markdown根目录> [数学 物理 化学 语文 ...]
幂等；不碰图片行与页标记。
"""
import re, sys
from pathlib import Path

# ---------- 数学 ----------
MATH_MAP = str.maketrans({
    "\u7283":"A","\u7285":"B","\u7286":"C","\u7287":"D","\u7288":"E","\u7289":"F",
    "\u728c":"G","\u728e":"H","\u7290":"I","\u7291":"J","\u7293":"K","\u7294":"L",
    "\u7295":"M","\u7296":"N","\u7297":"O","\u7298":"P","\u7299":"Q","\u729a":"R",
    "\u729b":"S","\u729c":"T","\u729d":"U","\u729e":"V","\u72a0":"W","\u72a1":"X",
    "\u72a2":"Y","\u72a3":"Z",
    "\u72aa":"a","\u72ab":"b","\u72ae":"c","\u72b1":"d","\u72b2":"e","\u72b3":"f",
    "\u72b5":"g","\u72ba":"h","\u72bb":"i","\u72bc":"j","\u72bd":"k","\u72be":"l",
    "\u72bf":"m","\u72c0":"n","\u72c5":"o","\u72c6":"p","\u72c7":"q","\u72c9":"r",
    "\u72ca":"s","\u72cb":"t","\u72cc":"u","\u72cf":"v","\u72d1":"w","\u72d3":"x",
    "\u72d4":"y","\u72d5":"z","\u69e1":"\u221a","\ue010":".",
})
FW = {c: chr(c - 0xFEE0) for c in range(0xFF01, 0xFF5F)}
FW[0x3000] = 0x20; FW[0x3002] = 0x2E

def fix_math(s):
    return re.sub(r"(?:/G[0-9A-Fa-f]{2,})+", "", s.translate(MATH_MAP).translate(FW))

# ---------- 物理 ----------
SUB = str.maketrans("0123456789", "₀₁₂₃₄₅₆₇₈₉")
PHY = re.compile(r"(?<![A-Za-z0-9])([A-Za-z])([0-9])(?![0-9A-Za-z])")
def fix_phys(s):
    return PHY.sub(lambda m: m.group(1) + m.group(2).translate(SUB), s)

# ---------- 化学 ----------
FORMULA = re.compile(r"(?<![A-Za-z0-9])((?:[A-Z][a-z]?\d*){1,})(?![A-Za-z0-9])")
PAREN = re.compile(r"(\([A-Za-z0-9]+\))(\d+)")
def chem_sub(m):
    tok = m.group(1)
    if not re.search(r"\d", tok) or len(tok) < 3: return tok
    if not re.match(r"^[A-Z][a-z]?\d*[A-Z]", tok) and not re.search(r"[A-Z][a-z]?\d+$", tok): return tok
    return tok.translate(SUB)
def fix_chem(s):
    s = PAREN.sub(lambda m: m.group(1) + m.group(2).translate(SUB), s)
    return FORMULA.sub(chem_sub, s)

# ---------- 语文角标注释 ----------
PG = re.compile(r"^<!-- p\.(\d+) -->$")
FN_START = re.compile(r"^([a-z])\s+(.+)$")
MARK = re.compile(r"(?<!\[)\^([a-z])(?![A-Za-z0-9])")
def _split_fn(letter, text):
    items = []
    cur = letter
    rest = text
    while True:
        nxt = chr(ord(cur) + 1)
        m = re.search(r"(?<![A-Za-z0-9])" + nxt + r"\s*(?=[〔(（])", rest)
        if not m:
            items.append((cur, rest.strip()))
            break
        items.append((cur, rest[:m.start()].strip()))
        rest = rest[m.end():]
        cur = nxt
    return items


def edit_chinese(lines):
    out, page = [], 0
    for l in lines:
        m = PG.match(l.strip())
        if m:
            page = int(m.group(1)); out.append(l); continue
        if l.startswith("![") or l.startswith("---") or l.startswith("subject:") or l.startswith("book:") or l.startswith("section:") or l.startswith("pdfPage") or l.startswith("sourcePdf") or l.startswith("extractedAt"):
            out.append(l); continue
        fm = FN_START.match(l)
        if fm and not l.startswith("[^"):
            for letter, txt in _split_fn(fm.group(1), fm.group(2).strip()):
                if txt:
                    out.append(f"[^p{page}{letter}]: {txt}")
            continue
        out.append(MARK.sub(lambda x: f"[^p{page}{x.group(1)}]", l))
    return out


def run(root, subjects):
    root = Path(root)
    for subj in subjects:
        d = root / subj
        if not d.exists(): continue
        for md in sorted(d.rglob("*.md")):
            t = md.read_text(encoding="utf-8")
            parts = t.split("\n---\n", 1)
            fm = parts[0] + "\n---\n" if len(parts) == 2 else ""
            body = parts[1] if len(parts) == 2 else t
            lines = body.splitlines()
            if subj == "数学":
                lines = [l if l.startswith("![") or l.startswith("<!--") else fix_math(l) for l in lines]
            elif subj == "物理":
                lines = [l if l.startswith("![") or l.startswith("<!--") else fix_phys(l) for l in lines]
            elif subj == "化学":
                lines = [l if l.startswith("![") or l.startswith("<!--") else fix_chem(l) for l in lines]
            elif subj == "语文":
                lines = edit_chinese(lines)
            md.write_text(fm + "\n".join(lines).rstrip() + "\n", encoding="utf-8")

if __name__ == "__main__":
    root = sys.argv[1]
    subs = sys.argv[2:] or ["数学", "物理", "化学", "语文"]
    run(root, subs)


