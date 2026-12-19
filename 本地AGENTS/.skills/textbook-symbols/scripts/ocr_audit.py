#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import argparse
import csv
import json
import re
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path

PAGE_RE = re.compile(r"^<!--\s*(?:p\.(\d+)|image-page:\s*(\d+))\s*-->$")
IMG_RE = re.compile(r"!\[[^\]]*\]\(([^)]+)\)")
PUA_RE = re.compile(r"[\ue000-\uf8ff]")
BAD_CHAR_RE = re.compile(r"\uFFFD")
RARE_RE = re.compile(r"[\u0600-\u06FF\u0700-\u074F\u0780-\u07BF\u0400-\u04FF\u0D80-\u0DFF\u0530-\u058F]")
FN_DEF_RE = re.compile(r"^\[\^([^\]]+)\]:")
FN_REF_RE = re.compile(r"\[\^([^\]]+)\](?!:)")
SUBJECT_DIRS = ["语文", "数学", "英语", "物理", "化学", "生物", "生物学"]

SUGGEST = {
    "pua_glyph": "回看原 PDF 对应页，核对字体符号后补映射或人工改本行；不猜符号",
    "replacement_char": "确认原编码/导出源后重新抽取该页；不自动修复",
    "suspected_cmap_gibberish": "回看原 PDF 对应页确认是否字体映射错误；不直接采用乱码",
    "empty_page": "回看原 PDF 该页是否为空白页/扫描页；若为扫描页需 OCR 并保留页锚",
    "image_only_page": "回看原 PDF 该页是否只有图片；如含扫描文字需 OCR 并人工复核",
    "missing_image": "检查配图抽取与相对路径；缺失图需重跑配图抽取并回读",
    "table_ragged": "核对原表行列与单元格边界；不得删格补格伪造整齐",
    "footnote_unresolved": "核对原页角标与页底注释；原书漏抽则保留现状不造数据",
    "footnote_unused": "核对原页角标是否漏标；确认后人工补引用，不猜",
}


def frontmatter(text):
    if not text.startswith("---"):
        return {}, text
    parts = text.split("\n---\n", 1)
    if len(parts) != 2:
        return {}, text
    meta = {}
    for line in parts[0].splitlines()[1:]:
        if ":" in line:
            k, v = line.split(":", 1)
            meta[k.strip()] = v.strip()
    return meta, parts[1]


def snippet(s, limit=140):
    s = re.sub(r"\s+", " ", s).strip()
    return s[:limit]


def add_issue(issues, severity, typ, subject, rel, page, line_no, text, extra=""):
    issues.append({
        "severity": severity,
        "type": typ,
        "subject": subject,
        "file": rel,
        "page": page if page else "",
        "line": line_no,
        "snippet": snippet(text),
        "detail": extra,
        "suggestion": SUGGEST.get(typ, ""),
        "status": "待人工复核",
    })


def audit_file(md, root, issues):
    raw = md.read_text(encoding="utf-8", errors="replace")
    meta, body = frontmatter(raw)
    rel = md.relative_to(root).as_posix()
    subject = meta.get("subject") or rel.split("/", 1)[0]
    lines = body.splitlines()
    page = 0
    pages = defaultdict(lambda: {"text": 0, "image": 0, "has_marker": False})
    fn_defs, fn_refs = set(), defaultdict(list)
    table_block = []

    def flush_table():
        if len(table_block) < 2:
            table_block.clear()
            return
        counts = [len(x[1]) for x in table_block]
        if len(set(counts)) > 1:
            first_line, first_page = table_block[0][0], table_block[0][2]
            add_issue(issues, "medium", "table_ragged", subject, rel, first_page, first_line, table_block[0][3], f"表格行单元格数不一致：{counts}")
        table_block.clear()

    for idx, line in enumerate(lines, 1):
        s = line.strip()
        m = PAGE_RE.match(s)
        if m:
            page = int(m.group(1) or m.group(2))
            pages[page]["has_marker"] = True
            flush_table()
            continue
        if s.startswith("|") and s.endswith("|") and s.count("|") >= 2:
            cells = [c.strip() for c in s.strip("|").split("|")]
            table_block.append((idx, cells, page, line))
        else:
            flush_table()
        if s.startswith("!["):
            im = IMG_RE.search(s)
            if im and page:
                pages[page]["image"] += 1
            if im:
                target = im.group(1).split()[0].strip("<>")
                if not re.match(r"^[a-z]+://", target, re.I):
                    if not (md.parent / target).exists():
                        add_issue(issues, "high", "missing_image", subject, rel, page, idx, line, f"图片不存在：{target}")
            continue
        if s.startswith("<!--"):
            continue
        text_len = len(re.sub(r"\s+", "", s))
        if text_len:
            if page:
                pages[page]["text"] += text_len
        if PUA_RE.search(line):
            cps = Counter(f"U+{ord(c):04X}" for c in PUA_RE.findall(line))
            add_issue(issues, "high", "pua_glyph", subject, rel, page, idx, line, "PUA 字符：" + " ".join(f"{k}×{v}" for k, v in cps.most_common(8)))
        if BAD_CHAR_RE.search(line):
            add_issue(issues, "high", "replacement_char", subject, rel, page, idx, line, "含 U+FFFD")
        rare = RARE_RE.findall(line)
        if len(rare) >= 3:
            add_issue(issues, "medium", "suspected_cmap_gibberish", subject, rel, page, idx, line, "疑似字体映射乱码字符：" + " ".join(f"U+{ord(c):04X}" for c in rare[:8]))
        dm = FN_DEF_RE.match(s)
        if dm:
            fn_defs.add(dm.group(1))
        else:
            for r in FN_REF_RE.findall(s):
                fn_refs[r].append((idx, page, line))
    flush_table()
    if subject in ("语文", "语文"):
        for key, locs in fn_refs.items():
            if key not in fn_defs:
                idx, pg, line = locs[0]
                add_issue(issues, "low", "footnote_unresolved", subject, rel, pg, idx, line, f"引用 [^{key}] 无对应定义")
        for key in sorted(fn_defs):
            if key not in fn_refs:
                add_issue(issues, "low", "footnote_unused", subject, rel, "", 0, "", f"定义 [^{key}] 无正文引用")
    for pg in sorted(pages):
        st = pages[pg]
        if not st["has_marker"]:
            continue
        if st["text"] == 0 and st["image"] == 0:
            add_issue(issues, "high", "empty_page", subject, rel, pg, 0, "", "该页无正文、无配图")
        elif st["text"] <= 2 and st["image"] > 0:
            add_issue(issues, "medium", "image_only_page", subject, rel, pg, 0, "", f"该页正文仅 {st['text']} 字、配图 {st['image']} 张")
    return {"file": rel, "subject": subject, "pages": len(pages), "issues": 0}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("root")
    ap.add_argument("--out", required=True)
    ap.add_argument("--subject", action="append", default=[])
    args = ap.parse_args()
    root = Path(args.root).resolve()
    out = Path(args.out).resolve()
    out.mkdir(parents=True, exist_ok=True)
    files = []
    for subj in SUBJECT_DIRS:
        d = root / subj
        if d.is_dir():
            files.extend(sorted(d.rglob("*.md")))
    if args.subject:
        allowed = set(args.subject)
        files = [f for f in files if f.relative_to(root).parts[0] in allowed]
    if not files:
        raise SystemExit("未找到教材 Markdown 文件")
    issues = []
    file_stats = []
    for md in files:
        st = audit_file(md, root, issues)
        st["issues"] = sum(1 for x in issues if x["file"] == st["file"])
        file_stats.append(st)
    issues.sort(key=lambda x: ({"high": 0, "medium": 1, "low": 2}.get(x["severity"], 9), x["subject"], x["file"], int(x["page"] or 0), x["line"]))
    by_type = Counter(x["type"] for x in issues)
    by_sev = Counter(x["severity"] for x in issues)
    by_subj = Counter(x["subject"] for x in issues)
    data = {
        "schema": "workbench/textbook-ocr-audit/v1",
        "generatedAt": datetime.now().astimezone().isoformat(timespec="seconds"),
        "root": root.name,
        "files": len(files),
        "issues": issues,
        "summary": {"total": len(issues), "bySeverity": dict(by_sev), "byType": dict(by_type), "bySubject": dict(by_subj), "filesWithIssues": sum(1 for x in file_stats if x["issues"])},
    }
    (out / "ocr-review.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    with (out / "ocr-review.csv").open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(["序号", "严重度", "类型", "科目", "文件", "PDF页", "行号", "片段", "细节", "处理建议", "状态"])
        for i, x in enumerate(issues, 1):
            w.writerow([i, x["severity"], x["type"], x["subject"], x["file"], x["page"], x["line"], x["snippet"], x["detail"], x["suggestion"], x["status"]])
    lines = ["# 教材 Markdown OCR/质量复核清单", "", f"- 生成时间：{data['generatedAt']}", f"- 根目录：`{root.name}`", f"- 文件：{len(files)} 份；问题：{len(issues)} 条（high {by_sev.get('high', 0)} / medium {by_sev.get('medium', 0)} / low {by_sev.get('low', 0)}）", "", "## 按类型", ""]
    for k, v in by_type.most_common():
        lines.append(f"- {k}：{v}")
    lines += ["", "## 按科目", ""]
    for k, v in by_subj.most_common():
        lines.append(f"- {k}：{v}")
    lines += ["", "## 问题最多的文件", ""]
    for st in sorted(file_stats, key=lambda x: -x["issues"])[:20]:
        if st["issues"]:
            lines.append(f"- {st['file']}：{st['issues']} 条")
    page_groups = defaultdict(lambda: {"n": 0, "types": Counter()})
    for x in issues:
        key = (x["subject"], x["file"], x["page"] or "?")
        page_groups[key]["n"] += 1
        page_groups[key]["types"][x["type"]] += 1
    lines += ["", "## 按文件与页聚合（前 30，优先回看这些页）", "", "| 科目 | 文件 | 页 | 问题数 | 主要类型 |", "| --- | --- | --- | --- | --- |"]
    for (subj, rel, pg), g in sorted(page_groups.items(), key=lambda kv: -kv[1]["n"])[:30]:
        top = "、".join(f"{k}×{v}" for k, v in g["types"].most_common(3))
        lines.append(f"| {subj} | {rel} | {pg} | {g['n']} | {top} |")
    lines += ["", "## 按类型样例（每类前 3 条，完整见 ocr-review.csv）", ""]
    shown = Counter()
    lines += ["| 类型 | 严重度 | 科目 | 文件 | 页 | 行 | 片段 | 细节 |", "| --- | --- | --- | --- | --- | --- | --- | --- |"]
    for x in issues:
        if shown[x["type"]] >= 3:
            continue
        shown[x["type"]] += 1
        sn = x["snippet"].replace("|", "\\|")[:70]
        detail = x["detail"].replace("|", "\\|")[:80]
        lines.append(f"| {x['type']} | {x['severity']} | {x['subject']} | {x['file']} | {x['page']} | {x['line']} | {sn} | {detail} |")
    lines += ["", "## 边界", "", "- 只读审计，不修改 Markdown、原 PDF 或符号映射；所有问题默认「待人工复核」。", "- PUA 字形、U+FFFD、疑似乱码、空页/图片页必须回看原 PDF 对应页确认；不猜符号、不补空行、不自动替换。", "- 表格行列不一致按原页核对，不删格补格；语文脚注缺口按原书角标核对，原书漏抽不造数据。", "- 修复后重跑本脚本并复看对应页，再跑 `textbook-symbols` 符号处理与下游构建。"]
    (out / "ocr-review.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"OCR 审计：{len(files)} 文件，{len(issues)} 条待复核（high {by_sev.get('high',0)} / medium {by_sev.get('medium',0)} / low {by_sev.get('low',0)}）；输出 {out}")


if __name__ == "__main__":
    main()