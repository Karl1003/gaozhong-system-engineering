#!/usr/bin/env python3
"""把 20261214-必修一逻辑地图 与 20261214-必修一深化 两包回料并成子台数据。

输入：收件箱下两包（只读）
输出：子台数据/curriculum-map.v1.json、子台数据/deepen-<CODE>.v1.json
校验：节数对齐目录、每节有链、条目出处非空、重名清零
"""
import json
import re
import sys
from collections import Counter, OrderedDict
from pathlib import Path

PRODUCT = Path(__file__).resolve().parents[2]
INBOX = PRODUCT / "收件箱"
MAP_DIR = INBOX / "20261214-必修一逻辑地图"
DEEP_DIR = INBOX / "20261214-必修一深化"
OUT = PRODUCT / "子台数据"

CODES = {"语文": "YW", "数学": "SX", "英语": "YY", "物理": "WL", "化学": "HX", "生物": "SW"}

FAILS = []
WARNS = []


def fail(msg):
    FAILS.append(msg)


def warn(msg):
    WARNS.append(msg)


def as_num(v):
    try:
        return int(str(v).strip())
    except (TypeError, ValueError):
        return None


QUOTED = re.compile(r'"(.*?)"')


def node_label(chunk):
    got = QUOTED.findall(chunk)
    if got:
        return got[0].strip()
    chunk = re.sub(r"\(\(|\)\)|\(|\)|\[|\]", "", chunk)
    return chunk.strip()


def parse_mermaid(block):
    lines = [l for l in block.splitlines() if l.strip()]
    if not lines:
        return []
    kind = lines[0].strip().split()[0]
    edges = []
    if kind == "mindmap":
        stack = []
        for line in lines[1:]:
            indent = len(line) - len(line.lstrip())
            raw = line.strip()
            m = re.match(r'^([\w\u4e00-\u9fa5]+)\(\((.*)\)\)$', raw)
            label = (m.group(2) if m else node_label(raw)).strip()
            if not label:
                continue
            while stack and stack[-1][0] >= indent:
                stack.pop()
            if stack:
                edges.append([stack[-1][1], label])
            stack.append((indent, label))
        return edges
    if kind == "timeline":
        root = ""
        items = []
        for line in lines[1:]:
            raw = line.strip()
            m = re.match(r"^title\s*:?\s*(.+)$", raw)
            if m:
                root = node_label(m.group(1))
                continue
            parts = re.split(r"[:：]", raw, maxsplit=1)
            name = parts[0].strip()
            rest = parts[1].strip() if len(parts) > 1 else ""
            if not name:
                continue
            items.append(f"{name}｜{rest}" if rest else name)
        head = root or "要点"
        return [[head, it] for it in items]
    for line in lines[1:]:
        if "-->" not in line:
            continue
        parts = re.split(r"\s*-->\s*(?:\|[^|]*\|\s*)?", line)
        got = [node_label(p) for p in parts]
        got = [g for g in got if g]
        if len(got) >= 2:
            edges.append([got[0], got[-1]])
    if edges:
        return edges
    seq = []
    for line in lines[1:]:
        seq.extend(QUOTED.findall(line))
    return [[seq[i], seq[i + 1]] for i in range(len(seq) - 1)]


def parse_section(path):
    text = path.read_text(encoding="utf-8")
    block = re.search(r"```mermaid\n(.*?)```", text, re.S)
    edges = parse_mermaid(block.group(1)) if block else []

    def bullets(head):
        m = re.search(r"##\s*" + head + r"[^\n]*\n(.*?)(?=\n##\s|\Z)", text, re.S)
        if not m:
            return []
        body = m.group(1)
        out = []
        for line in body.splitlines():
            s = line.strip()
            s = re.sub(r"^[-*]\s+", "", s)
            s = re.sub(r"^\d+[.、]\s*", "", s)
            if s:
                out.append(s)
        return out

    title = re.sub(r"^#\s*", "", text.splitlines()[0]).strip() if text.strip() else path.stem
    return {
        "title": title,
        "edges": edges,
        "up": bullets("上游"),
        "down": bullets("下游"),
        "pit": bullets("易错点"),
    }


def outline(edges):
    nodes = OrderedDict()
    for a, b in edges:
        nodes.setdefault(a, None)
        nodes.setdefault(b, None)
    indeg = Counter()
    for a, b in edges:
        indeg[b] += 1
    roots = [n for n in nodes if indeg[n] == 0] or list(nodes)[:1]
    depth = {r: 0 for r in roots}
    queue = list(roots)
    while queue:
        cur = queue.pop(0)
        for a, b in edges:
            if a == cur and (b not in depth or depth[b] < depth[cur] + 1):
                depth[b] = depth[cur] + 1
                queue.append(b)
    groups = OrderedDict()
    for n in nodes:
        groups.setdefault(depth.get(n, 0), []).append(n)
    return [{"d": d, "nodes": ns} for d, ns in sorted(groups.items())]


def build_map():
    books = []
    for cn, code in CODES.items():
        d = MAP_DIR / cn
        index = json.loads((d / f"目录-{cn}.json").read_text(encoding="utf-8"))
        book = index["book"]
        raw_chapters = index.get("chapters") or book.get("chapters") or []
        files = {}
        appendix = []
        for f in sorted(d.glob("节-*.md")):
            m = re.match(r"节-(\d+)-(\d+)-", f.name)
            if m:
                files[(int(m.group(1)), int(m.group(2)))] = f
            else:
                appendix.append(f)
        chapters = []
        for order, ch in enumerate(raw_chapters, start=1):
            secs = []
            ci = as_num(ch.get("n")) or order
            for sorder, sec in enumerate(ch.get("sections", []), start=1):
                title = sec["title"]
                tail = str(sec.get("n") or "").split(".")[-1]
                si = as_num(tail) or sorder
                cand = files.get((ci, si))
                if not cand and as_num(ch.get("n")) is None and appendix:
                    cand = appendix.pop(0)
                if not cand:
                    fail(f"{cn}: 目录有节「{title}」但没有对应 md")
                    continue
                parsed = parse_section(cand)
                if not parsed["edges"]:
                    fail(f"{cn}/{cand.name}: 无导图连线")
                secs.append({
                    "title": title,
                    "path": sec.get("path"),
                    "file": cand.name,
                    "edges": parsed["edges"],
                    "outline": outline(parsed["edges"]),
                    "up": parsed["up"],
                    "down": parsed["down"],
                    "pit": parsed["pit"],
                })
            chapters.append({"title": ch["title"], "path": ch.get("path"), "sections": secs})
        total = sum(len(c["sections"]) for c in chapters)
        books.append({"subject": cn, "code": code, "book": book.get("title"), "chapters": chapters, "sections": total})
    return {
        "id": "curriculum-map",
        "version": "1.0.0",
        "updated": "2026-12-14",
        "source": "收件箱/20261214-必修一逻辑地图（六科逐节目录＋节图）",
        "note": "六科必修一逐节导图：每节给要点链、上游、下游与易错点；节数与目录对齐，未写页码。",
        "books": books,
    }


def normalize(item):
    body = item.get("body") or {}
    parts = [item.get("definition") or ""]
    if item.get("exam"):
        parts.append(item["exam"])
    text = " ｜ ".join(p.strip() for p in parts if p and p.strip())
    if body:
        for key in ("stem", "phenomenon", "conclusion", "operation", "formula", "sense"):
            v = body.get(key)
            if isinstance(v, list):
                v = "；".join(str(x) for x in v)
            if v:
                text += f" ｜ {key}: {v}"
        opts = body.get("options")
        if isinstance(opts, list) and opts:
            text += " ｜ 选项: " + " ".join(str(o) for o in opts)
    ans = body.get("answer") or body.get("equation") or body.get("error") or ""
    if isinstance(ans, list):
        ans = "；".join(str(x) for x in ans)
    if body.get("analysis"):
        a = body["analysis"]
        ans = (ans + " ｜ 解析: " + ("；".join(a) if isinstance(a, list) else str(a))).strip(" ｜")
    if body.get("error") and ans and body.get("error") is not ans:
        pass
    if item.get("position"):
        text += " ｜ " + item["position"]
    meta = " ｜ ".join(x for x in [item.get("textbook"), item.get("source"), item.get("verify")] if x)
    return {"title": item.get("title") or item.get("id"), "text": text.strip(" ｜ "), "ans": str(ans), "meta": meta}


def build_deepen():
    out = []
    for cn, code in CODES.items():
        d = DEEP_DIR / cn
        files = [f for f in sorted(d.glob("*.json")) if f.name.startswith(cn)]
        if not files:
            warn(f"{cn}: 深化目录暂无 JSON，本包缺这一科")
            continue
        items, seen = [], set()
        for f in files:
            doc = json.loads(f.read_text(encoding="utf-8"))
            for it in doc.get("items", []):
                row = normalize(it)
                key = (row["title"] or "").strip()
                if not key:
                    fail(f"{cn}/{f.name}: 有条目无标题")
                    continue
                if key in seen:
                    fail(f"{cn}: 重名「{key}」")
                    continue
                seen.add(key)
                if not row["meta"].strip(" ｜"):
                    fail(f"{cn}: 条目「{key}」缺出处")
                items.append(row)
        out.append({"subject": cn, "code": code, "dimension": files and json.loads(files[0].read_text(encoding="utf-8")).get("dimension") or "", "items": items})
    extra = DEEP_DIR / "跨科"
    if extra.exists():
        files = [f for f in sorted(extra.glob("*.json")) if f.name != "manifest.json"]
        items, seen = [], set()
        for f in files:
            doc = json.loads(f.read_text(encoding="utf-8"))
            for it in doc.get("items", []):
                row = normalize(it)
                key = (row["title"] or "").strip()
                if key in seen:
                    fail(f"跨科: 重名「{key}」")
                    continue
                seen.add(key)
                row["meta"] = (row["meta"] + " ｜ 科目: " + str(it.get("subject") or "")).strip(" ｜")
                items.append(row)
        out.append({"subject": "跨科", "code": "KK", "dimension": "板块题组", "items": items})
    return out


def main():
    books = build_map()
    deep = build_deepen()
    if FAILS:
        for f in FAILS:
            print("FAIL", f)
        return 1

    OUT.mkdir(exist_ok=True)
    (OUT / "curriculum-map.v1.json").write_text(json.dumps(books, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    for group in deep:
        doc = {
            "id": f"deepen-{group['code']}",
            "version": "1.0.0",
            "updated": "2026-12-14",
            "subject": group["subject"],
            "dimension": group["dimension"],
            "note": "必修一深化条目：标题、要点、答案或易错、出处；未核页码的条目在出处里带「待核」。",
            "count": len(group["items"]),
            "items": group["items"],
        }
        (OUT / f"deepen-{group['code']}.v1.json").write_text(json.dumps(doc, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    print("map:", ", ".join(f"{b['subject']} {b['sections']}" for b in books["books"]),
          "总", sum(b["sections"] for b in books["books"]))
    print("deepen:", ", ".join(f"{g['subject']} {len(g['items'])}" for g in deep),
          "总", sum(len(g["items"]) for g in deep))
    return 0


if __name__ == "__main__":
    sys.exit(main())