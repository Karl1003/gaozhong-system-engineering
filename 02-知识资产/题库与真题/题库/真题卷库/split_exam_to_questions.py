# -*- coding: utf-8 -*-
"""Tier1 自动拆分器：把 题目库/raw/ 下文本型试卷原文切成逐题结构化记录。
输出：题目库/json/<场次>__<文件>.json  +  题目库/00-题目库索引.md
字段：{subject, paper, qid, qtype, score, text}
题型判定为启发式（选择题/填空/解答/实验/作文/读后续写/其他），供后续人工/外包校正。"""
import os, re, json, glob

RAW = r"E:/高中系统工程/工作空间/习题负责人/题库/真题卷库/题目库/raw"
JSON_DIR = r"E:/高中系统工程/工作空间/习题负责人/题库/真题卷库/题目库/json"
os.makedirs(JSON_DIR, exist_ok=True)

SUBJECTS = ["数学","物理","化学","生物","语文","英语"]
SECTIONS_SKIP = ["注意事项","答题前","一、单项选择题","二、多项选择题","三、非选择题",
                 "四、写作","第Ⅰ卷","第Ⅱ卷","可能用到的","姓名","准考证"]

def detect_subject(name):
    for s in SUBJECTS:
        if s in name:
            return s
    return "其他"

def detect_type(block):
    b = block
    if re.search(r"写作|作文|书面表达|读后续写", b[:400]):
        return "作文/读后续写"
    if re.search(r"[A-D][\.．、](?!\d)", b) and "填空" not in b[:200]:
        # 有 A. B. C. D. 选项（行内或换行均可，且非 A1/B2 类编号）→ 选择题
        return "选择题"
    if "实验" in b[:300]:
        return "实验题"
    if re.search(r"填空", b[:200]):
        return "填空题"
    if re.search(r"解答|计算|证明|本题|综合", b[:200]):
        return "解答/计算题"
    return "非选择题/其他"

def detect_score(block):
    m = re.search(r"[（(]?\s*(\d{1,2})\s*分\s*[）)]?", block[:120])
    if m:
        return int(m.group(1))
    return None

def split_blocks(text):
    """按顶层编号 1. 2. … 或 一、二、切分；识别选择题区块。"""
    # 顶层题号：数字加点/顿号，位于行首
    pat = re.compile(r"(?m)^\s*(\d{1,2})\s*[\.．、]")
    matches = list(pat.finditer(text))
    blocks = []
    for i, m in enumerate(matches):
        start = m.start()
        end = matches[i+1].start() if i+1 < len(matches) else len(text)
        seg = text[start:end].strip()
        if len(seg) < 8:
            continue
        blocks.append(seg)
    return blocks

summary = []
for txtf in sorted(glob.glob(os.path.join(RAW, "*.txt"))):
    base = os.path.basename(txtf)[:-4]
    with open(txtf, encoding="utf-8") as f:
        text = f.read()
    subject = detect_subject(base)
    blocks = split_blocks(text)
    recs = []
    for b in blocks:
        # 跳过明显的页眉/说明
        if any(s in b[:30] for s in SECTIONS_SKIP):
            continue
        recs.append({
            "subject": subject,
            "paper": base,
            "qid": len(recs)+1,
            "qtype": detect_type(b),
            "score": detect_score(b),
            "text": b[:1200],
        })
    out = os.path.join(JSON_DIR, base + ".json")
    with open(out, "w", encoding="utf-8") as f:
        json.dump(recs, f, ensure_ascii=False, indent=1)
    n_types = {}
    for r in recs:
        n_types[r["qtype"]] = n_types.get(r["qtype"],0)+1
    summary.append((base, subject, len(recs), n_types))
    print(f"[OK] {base[:50]:<52} 题数={len(recs):<3} 题型={n_types}")

# 写主索引
idx = ["# 00 · 题目库索引（Tier1 文本型自动拆分）\n",
       "> 生成：2026-11-14 ｜ 拆分器：split_exam_to_questions.py ｜ 题型为启发式，待人工/外包校正\n",
       f"> 覆盖：{len(summary)} 份文本型试卷（八校5科全套、楚天数/语、圆创化/数）\n",
       "\n| 试卷(场次__文件) | 科目 | 题数 | 题型分布 |\n|---|---|---|---|"]
for base, subject, n, nt in summary:
    dist = "、".join(f"{k}:{v}" for k,v in nt.items())
    idx.append(f"| {base} | {subject} | {n} | {dist} |")
with open(os.path.join(os.path.dirname(JSON_DIR), "00-题目库索引.md"), "w", encoding="utf-8") as f:
    f.write("\n".join(idx) + "\n")
print(f"\n主索引已写：题目库/00-题目库索引.md ｜ 共 {len(summary)} 份试卷、{sum(s[2] for s in summary)} 条题目记录")
