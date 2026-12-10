# -*- coding: utf-8 -*-
"""
merge_outsource.py — 把 __外包录入__/ 的外包回件合并进正式题目库 json/

策略（2026-11-15 用户确认）：
- Tier1（json/ 下 18 份 list 结构）原样保留，不覆盖（过程资产/追溯链）。
- Tier2（外包 42 份 {meta, questions}）规范化后写入 json/，每题补 tier/source_file 标记。
- 刷新 00-题目库索引.md 为全库版（两层明细 + 统计）。
- 去重：按 paper 名比对，重复则报告并跳过（不覆盖已有）。
- 回滚：暂存区原件不删；索引覆盖前存 .bak。

用法：
  python merge_outsource.py --dry-run   # 只预演，不写盘
  python merge_outsource.py             # 实际合并
"""
import os, sys, json, glob, shutil
from collections import Counter, defaultdict

BASE = os.path.dirname(os.path.abspath(__file__))
SRC  = os.path.join(BASE, "__外包录入__")
DST  = os.path.join(BASE, "json")
INDEX = os.path.join(BASE, "00-题目库索引.md")
DRY = "--dry-run" in sys.argv

STD_FIELDS = ["qid","qtype","score","knowledge","stem","answer","solution","page",
              "subject","grade","paper","year","source_path"]

def load_json(p):
    with open(p, encoding="utf-8") as f:
        return json.load(f)

def norm_questions(obj):
    """把 {meta, questions} 或 list 统一成 list，补标准字段占位。"""
    if isinstance(obj, list):
        qs = obj
    elif isinstance(obj, dict):
        qs = obj.get("questions", [])
    else:
        qs = []
    out = []
    for q in qs:
        nq = dict(q)
        for k in STD_FIELDS:
            nq.setdefault(k, None)
        out.append(nq)
    return out

def main():
    # 1. 暂存区回件
    src_files = [f for f in glob.glob(os.path.join(SRC, "*.json"))
                 if not os.path.basename(f).startswith("00-manifest")]
    # 2. 现有正式库
    dst_files = sorted(glob.glob(os.path.join(DST, "*.json")))

    # 现有 paper 名集合（用于去重）
    existing_papers = {}
    for f in dst_files:
        try:
            obj = load_json(f)
            qs = norm_questions(obj)
            for q in qs[:1]:
                if q.get("paper"):
                    existing_papers[str(q["paper"]).strip()] = os.path.basename(f)
        except Exception as e:
            print(f"[WARN] 读取现有文件失败 {os.path.basename(f)}: {e}")

    print(f"暂存区回件: {len(src_files)} 份")
    print(f"现有正式库: {len(dst_files)} 份 / {len(existing_papers)} 个 paper 名")
    print(f"模式: {'DRY-RUN 预演（不写盘）' if DRY else '实际合并'}\n")

    merged = []       # (src_file, dst_name, n_q, paper)
    skipped_dup = []
    meta_list = []    # 索引用

    for f in sorted(src_files):
        obj = load_json(f)
        meta = obj.get("meta", {}) if isinstance(obj, dict) else {}
        qs = norm_questions(obj)
        paper = str(meta.get("paper") or (qs[0].get("paper") if qs else "")).strip()
        subject = meta.get("subject") or (qs[0].get("subject") if qs else "?")
        grade = meta.get("grade") or (qs[0].get("grade") if qs else "?")
        year = meta.get("year") or (qs[0].get("year") if qs else "?")

        # 去重：paper 名已存在则跳过
        if paper and paper in existing_papers:
            skipped_dup.append((os.path.basename(f), paper, existing_papers[paper]))
            continue

        # 规范化：保留 {meta, questions}，meta 补入库标记
        m = dict(meta)
        m["tier"] = "Tier2-外包录入"
        m["merged_at"] = "2026-11-15"
        m["source_file"] = os.path.basename(f)
        for q in qs:
            q["tier"] = "Tier2-外包录入"
            q["source_file"] = os.path.basename(f)

        dst_name = os.path.basename(f)
        out_obj = {"meta": m, "questions": qs}
        merged.append((f, dst_name, len(qs), paper, subject, grade, year, out_obj))
        meta_list.append({"name": dst_name, "paper": paper, "subject": subject,
                          "grade": grade, "year": year, "n": len(qs),
                          "qtypes": Counter(str(q.get("qtype")) for q in qs)})

    print(f"待合并: {len(merged)} 份")
    if skipped_dup:
        print(f"去重跳过: {len(skipped_dup)} 份")
        for a,b,c in skipped_dup:
            print(f"  DUP {a} <-> 已有 {c} | {b[:50]}")

    # 写盘
    if not DRY:
        for f, dst_name, n, paper, subj, grade, year, out_obj in merged:
            with open(os.path.join(DST, dst_name), "w", encoding="utf-8") as fo:
                json.dump(out_obj, fo, ensure_ascii=False, indent=2)
        print(f"\n已写入 {len(merged)} 份到 {DST}")

    # 刷新索引
    build_index(dst_files, meta_list, DRY)

    print("\n=== 汇总 ===")
    print(f"合并后正式库卷数: {len(dst_files) + (0 if DRY else len(merged))}")
    print(f"本次新增题目: {sum(x[2] for x in merged)} 题（另有 Tier1 既有 449 题不重复计）")

def build_index(existing_dst_files, meta_list, dry):
    """生成全库索引。"""
    L = []
    L.append("# 00 · 题目库索引（全库 · Tier1 自动拆分 + Tier2 外包录入）\n")
    L.append("> 更新：2026-11-15 ｜ Tier1 由 `split_exam_to_questions.py` 拆（启发式、无答案）；"
             "Tier2 由外包逐图录入（`merge_outsource.py` 合并，含答案解析给分点）。\n")

    # 统计
    tier2_n = sum(m["n"] for m in meta_list)
    tier2_subj = Counter()
    tier2_grade = Counter()
    for m in meta_list:
        tier2_subj[m["subject"]] += m["n"]
        tier2_grade[m["grade"]] += m["n"]
    L.append("## 全库统计\n")
    L.append("| 指标 | 数值 |")
    L.append("|---|---|")
    L.append(f"| Tier1 卷 / 题 | {len(existing_dst_files)} 份 / （见下表合计） |")
    L.append(f"| Tier2 卷 / 题 | {len(meta_list)} 份 / **{tier2_n} 题** |")
    L.append(f"| Tier2 学科分布 | " + "、".join(f"{k}{v}" for k,v in tier2_subj.most_common()) + " |")
    L.append(f"| Tier2 年级分布 | " + "、".join(f"{k}{v}" for k,v in tier2_grade.most_common()) + " |")
    L.append(f"| 更新方式 | `merge_outsource.py --dry-run` 预演 → 实跑；回件原件留 `__外包录入__/` 不删 |")
    L.append("")

    # Tier2 明细
    L.append(f"## Tier2 · 外包录入（{len(meta_list)} 份 / {tier2_n} 题）\n")
    L.append(r"> 格式 `{meta, questions}`，每题含 subject/grade/paper/year/qid/qtype/score/knowledge/stem/answer/solution/page/source_path。" + "\n")
    L.append("| 卷名 | 科目 | 年级 | 年份 | 题数 | 题型分布 |")
    L.append("|---|---|---|---|---|---|")
    for m in sorted(meta_list, key=lambda x: (str(x["grade"]), str(x["subject"]), x["name"])):
        qd = "、".join(f"{k}:{v}" for k,v in m["qtypes"].most_common())
        L.append(f"| {m['name'].replace('.json','')} | {m['subject']} | {m['grade']} | {m['year']} | {m['n']} | {qd} |")
    L.append("")

    # Tier1 明细（保留原表）
    L.append(f"## Tier1 · 文本型自动拆分（{len(existing_dst_files)} 份，启发式待校正）\n")
    L.append("| 试卷(场次__文件) | 科目 | 题数 | 题型分布 |")
    L.append("|---|---|---|---|")
    tier1_total = 0
    for f in existing_dst_files:
        try:
            obj = load_json(f)
            qs = norm_questions(obj)
            tier1_total += len(qs)
            qd = Counter(str(q.get("qtype")) for q in qs)
            qd_s = "、".join(f"{k}:{v}" for k,v in qd.most_common())
            subj = qs[0].get("subject") if qs else "?"
            name = os.path.basename(f).replace(".json","")
            L.append(f"| {name} | {subj} | {len(qs)} | {qd_s} |")
        except Exception as e:
            L.append(f"| {os.path.basename(f)} | ? | 0 | 读取失败: {e} |")
    # 回填 tier1 题数
    for i,line in enumerate(L):
        if "Tier1 卷 / 题" in line:
            L[i] = f"| Tier1 卷 / 题 | {len(existing_dst_files)} 份 / {tier1_total} 题 |"
    L.append("")
    L.append(f"**全库题目总数：{tier1_total}（Tier1）+ {tier2_n}（Tier2）= {tier1_total + tier2_n} 题**\n")

    content = "\n".join(L)
    if dry:
        print("\n[DRY-RUN] 索引预览（前 12 行）:")
        print("\n".join(L[:12]))
    else:
        if os.path.exists(INDEX):
            shutil.copy2(INDEX, INDEX + ".bak")
        with open(INDEX, "w", encoding="utf-8") as fo:
            fo.write(content)
        print(f"\n索引已刷新: {INDEX}（旧版存 .bak）")

if __name__ == "__main__":
    main()
