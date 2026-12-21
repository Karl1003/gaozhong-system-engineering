#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import argparse
import bisect
import json
import re
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
MARKDOWN_ROOT = ROOT / "学业工作台" / "料" / "教材资产" / "markdown"
ASSET_DIR = Path(__file__).resolve().parents[1] / "assets"
REL_JSON = ASSET_DIR / "relations.json"

SUBJECT_DIRS = ("语文", "数学", "英语", "物理", "化学", "生物学")

RELATIONS = [
    # 集合与逻辑
    ("∈", ["属于", "元素属于集合"], "set-relation", ["通用", "数学"], "formal", "标准集合记号，读作「属于」"),
    ("∉", ["不属于", "元素不属于集合"], "set-relation", ["通用", "数学"], "formal", "标准集合记号，读作「不属于」"),
    ("∋", ["包含（集合包含元素）", "含有元素"], "set-relation", ["数学"], "formal", "A∋a 读作「集合 A 包含元素 a」，是 ∈ 的反向写法"),
    ("∌", ["不包含（集合不包含元素）"], "set-relation", ["数学"], "formal", "∋ 的否定写法"),
    ("⊆", ["包含于", "子集", "含于", "是…的子集"], "set-relation", ["数学"], "formal", "标准集合记号，读作「包含于」；教材 OCR 常丢字形，回看原页复核"),
    ("⊂", ["真包含于", "真子集", "直线在平面内", "平面经过直线"], "set-relation", ["数学"], "formal", "集合中作子集/真包含于记号（教材真子集另用 ⫋）；立体几何中 l⊂α 表示直线 l 在平面 α 内"),
    ("⊇", ["包含", "超集"], "set-relation", ["数学"], "formal", "标准集合记号，读作「包含」"),
    ("⊃", ["真包含"], "set-relation", ["数学"], "formal", "标准集合记号，读作「真包含」"),
    ("⊊", ["真包含于", "严格子集"], "set-relation", ["数学"], "formal", "严格子集记号，与 ⊂ 同义，国际通用写法"),
    ("⊋", ["真包含", "严格超集"], "set-relation", ["数学"], "formal", "严格超集记号，与 ⊃ 同义，国际通用写法"),
    ("⊄", ["不包含于", "不是子集"], "set-relation", ["数学"], "formal", "⊆ 的否定"),
    ("⫋", ["真包含于", "真子集"], "set-relation", ["数学"], "formal", "真子集记号（人教A版教材口径，同 ⊊）"),
    ("⫌", ["真包含", "真超集"], "set-relation", ["数学"], "formal", "真包含记号（人教A版教材口径，同 ⊋）"),
    ("⊅", ["不包含（超集否定）"], "set-relation", ["数学"], "formal", "⊇ 的否定"),
    ("⊈", ["不包含于（含相等）"], "set-relation", ["数学"], "formal", "⊆ 的否定（不子集）"),
    ("⊉", ["不包含（含相等）"], "set-relation", ["数学"], "formal", "⊇ 的否定"),
    ("∪", ["并集", "并"], "set-operation", ["通用", "数学"], "formal", "标准集合记号，读作「并」"),
    ("∩", ["交集", "交"], "set-operation", ["通用", "数学"], "formal", "标准集合记号，读作「交」"),
    ("∅", ["空集"], "set-notation", ["数学"], "formal", "标准集合记号，读作「空集」；教材 OCR 常丢字形"),
    ("∁", ["补集", "余集"], "set-operation", ["数学"], "formal", "记作 ∁U A，读作「A 在 U 中的补集」"),
    ("∖", ["差集", "除去", "减去集合"], "set-operation", ["数学"], "formal", "差集 A∖B，读作「A 减 B」或「除去 B」"),
    ("∀", ["任意", "对任意", "对所有"], "logic-quantifier", ["通用", "数学"], "formal", "全称量词「对任意」"),
    ("∃", ["存在", "存在一个", "至少有一个"], "logic-quantifier", ["通用", "数学"], "formal", "存在量词「存在」"),
    ("∄", ["不存在"], "logic-quantifier", ["数学"], "formal", "存在量词的否定「不存在」"),
    ("¬", ["非", "否定"], "logic-connective", ["通用", "数学"], "formal", "逻辑否定「非 p」"),
    ("∧", ["且", "并且", "合取"], "logic-connective", ["通用", "数学"], "formal", "逻辑合取「p 且 q」"),
    ("∨", ["或", "或者", "析取"], "logic-connective", ["通用", "数学"], "formal", "逻辑析取「p 或 q」"),
    ("⊕", ["异或", "不重叠并"], "logic-connective", ["数学"], "formal", "逻辑异或；集合中表示对称差"),
    ("⇒", ["推出", "蕴含", "所以", "因此", "充分条件"], "logic-implication", ["通用", "数学"], "formal", "p⇒q 读作「p 推出 q」；笔记中也可代替「所以/因此」；教材印刷体多用 ⇒，OCR 常写作 → 或丢失"),
    ("⇐", ["由…推出", "被推出"], "logic-implication", ["通用", "数学"], "formal", "⇒ 的反向，p⇐q 读作「p 由 q 推出」"),
    ("⇔", ["等价于", "当且仅当", "充要条件"], "logic-implication", ["通用", "数学"], "formal", "p⇔q 读作「p 等价于 q」或「p 当且仅当 q」；OCR 常丢字形"),
    ("↔", ["等价于", "对应", "双向", "互为", "相互"], "logic-implication", ["通用", "数学"], "formal", "双向对应或等价；与 ⇔ 同义，书写更常用"),
    ("∵", ["因为"], "logic-notation", ["通用", "数学"], "formal", "读作「因为」；跨学科笔记可代替「因为」"),
    ("∴", ["所以", "因此"], "logic-notation", ["通用", "数学"], "formal", "读作「所以」；跨学科笔记可代替「所以/因此」"),
    # 大小与数量关系
    ("=", ["等于", "相等", "就是"], "relation", ["通用", "数学", "物理", "化学"], "formal", "等号"),
    ("≠", ["不等于", "不相等", "不是"], "relation", ["通用", "数学"], "formal", "不等号"),
    ("≈", ["约等于", "大约", "近似于", "差不多"], "relation", ["通用", "数学", "物理", "化学"], "formal", "约等号"),
    ("≡", ["恒等于", "同余", "全等", "定义为"], "relation", ["通用", "数学", "化学"], "formal", "恒等/同余记号；化学中也有三键用法，按语境区分"),
    ("≢", ["不恒等于", "不同余"], "relation", ["数学"], "formal", "≡ 的否定"),
    ("≤", ["小于或等于", "不大于", "小于等于"], "relation", ["通用", "数学"], "formal", "不等号「≤」"),
    ("≥", ["大于或等于", "不小于", "大于等于"], "relation", ["通用", "数学"], "formal", "不等号「≥」"),
    ("<", ["小于"], "relation", ["通用", "数学"], "formal", "小于号"),
    (">", ["大于"], "relation", ["通用", "数学"], "formal", "大于号"),
    ("≪", ["远小于"], "relation", ["数学", "物理"], "formal", "远小于记号"),
    ("≫", ["远大于"], "relation", ["数学", "物理"], "formal", "远大于记号"),
    ("±", ["正负", "正或负", "加减", "误差"], "relation", ["通用", "数学", "物理", "化学"], "formal", "正负号；误差或两解写法"),
    ("∓", ["负正", "反号"], "relation", ["数学", "物理"], "formal", "与 ± 相反的下号（如 ∓）"),
    ("∝", ["正比于", "正比", "成正比", "与…成正比"], "relation", ["通用", "数学", "物理"], "formal", "正比记号 y∝x"),
    ("∶", ["比", "比例", "比号"], "relation", ["数学", "化学"], "formal", "比号 a∶b；化学式比例中也常用"),
    ("∼", ["等价于", "相似于", "服从分布"], "relation", ["数学", "物理"], "formal", "等价关系或渐变等价；概率统计中「服从分布」也常用 ∼"),
    ("≃", ["约等于", "渐近等于"], "relation", ["数学", "物理"], "formal", "渐近或近似相等"),
    ("≅", ["同构于", "全等于"], "relation", ["数学"], "formal", "同构/全等记号"),
    # 几何
    ("∽", ["相似于", "相似"], "geometry-relation", ["数学"], "formal", "相似记号 △ABC∽△DEF"),
    ("≌", ["全等于", "全等"], "geometry-relation", ["数学"], "formal", "全等记号；另有 ≅ 写法"),
    ("∥", ["平行于", "平行"], "geometry-relation", ["数学", "物理"], "formal", "平行记号 a∥b；OCR 常与「//」混写"),
    ("∦", ["不平行于", "不平行"], "geometry-relation", ["数学"], "formal", "平行记号的否定"),
    ("⊥", ["垂直于", "垂直", "正交"], "geometry-relation", ["数学", "物理"], "formal", "垂直记号 a⊥b"),
    ("∠", ["角"], "geometry-notation", ["数学"], "formal", "角记号 ∠ABC"),
    ("△", ["三角形", "加热"], "geometry-notation", ["通用", "数学", "化学"], "formal", "数学作三角形记号 △ABC；化学作「加热」条件；按语境区分"),
    ("⊙", ["圆", "以…为圆心的圆"], "geometry-notation", ["数学"], "formal", "圆记号 ⊙O"),
    ("▱", ["平行四边形"], "geometry-notation", ["数学"], "formal", "平行四边形记号 ▱ABCD"),
    ("□", ["四边形", "正方形"], "geometry-notation", ["数学"], "formal", "四边形/矩形记号，按教材口径标注"),
    ("⌒", ["弧", "圆弧"], "geometry-notation", ["数学"], "formal", "弧记号 ⌒AB"),
    ("°", ["度"], "unit-symbol", ["通用", "数学", "物理", "化学"], "formal", "角度或温度单位符号"),
    ("′", ["分", "导数", "角分"], "notation", ["数学", "物理"], "formal", "角的分或导数撇号"),
    ("″", ["秒", "二阶导", "同上"], "notation", ["通用", "数学"], "formal", "角的秒、二阶导撇号；笔记中可作「同上」记号"),
    # 运算与记号
    ("√", ["根号", "算术平方根", "平方根"], "operation", ["数学"], "formal", "根号记号"),
    ("∛", ["立方根"], "operation", ["数学"], "formal", "立方根记号"),
    ("+", ["加", "加上", "正"], "operation", ["通用"], "formal", "加号/正号"),
    ("−", ["减", "减去", "负"], "operation", ["通用"], "formal", "减号/负号"),
    ("×", ["乘号", "乘以", "叉乘", "外积"], "operation", ["通用", "数学", "物理", "化学"], "formal", "乘法/叉乘符号"),
    ("÷", ["除", "除以"], "operation", ["通用", "数学"], "formal", "除号"),
    ("·", ["点乘", "乘号", "结晶水", "中点"], "operation", ["通用", "数学", "物理", "化学"], "formal", "点乘 a·b；化学表示结晶水 CuSO4·5H2O；几何表示中点"),
    ("∑", ["求和", "求和符号", "连加"], "operation", ["通用", "数学"], "formal", "求和记号，也写作 Σ"),
    ("∏", ["求积", "连乘", "求积符号"], "operation", ["数学"], "formal", "连乘记号，也写作 Π"),
    ("∫", ["积分", "积分符号"], "operation", ["数学"], "formal", "积分记号"),
    ("∮", ["环积分", "闭合曲线积分"], "operation", ["数学", "物理"], "formal", "闭合曲线积分记号"),
    ("∞", ["无穷大", "无穷", "趋于无穷"], "operation", ["通用", "数学", "物理"], "formal", "无穷记号"),
    ("Δ", ["变化量", "增量", "改变量", "加热", "变化"], "notation", ["通用", "物理", "化学", "数学"], "formal", "物理读「变化量」；化学反应条件读「加热」；数学读「增量」"),
    ("∂", ["偏导数", "偏导"], "operation", ["数学"], "formal", "偏导数记号 ∂f/∂x"),
    ("∇", ["梯度", "梯度算子", "哈密顿算子"], "operation", ["数学", "物理"], "formal", "梯度算子"),
    ("| |", ["绝对值", "模", "行列式"], "operation", ["数学"], "formal", "绝对值或模，如 |x|、|z|"),
    ("‖ ‖", ["范数", "模长"], "operation", ["数学"], "formal", "范数或模长记号"),
    ("%", ["百分号", "百分之"], "notation", ["通用"], "formal", "百分号"),
    ("‰", ["千分号", "千分之"], "notation", ["通用"], "formal", "千分号"),
    ("℃", ["摄氏度", "℃"], "unit-symbol", ["物理", "化学"], "formal", "摄氏温度单位"),
    # 指向、增减与跨学科关系
    ("→", ["推出", "趋于", "映射到", "转化为", "生成", "导致", "变成"], "relation", ["通用", "数学", "化学", "物理", "生物学"], "formal", "数学读「趋于/映射到」；化学读「生成」；生物学读「变成」；笔记中可作「导致/变为」"),
    ("←", ["由…来", "反向推出", "反向"], "relation", ["通用", "数学"], "formal", "反向箭头；笔记中可作「来自/反向」"),
    ("↑", ["生成气体", "气体逸出", "上升", "增加", "提高"], "chemistry-notation", ["通用", "化学"], "formal", "化学方程式读「生成气体」；笔记中作「上升/增加/提高」"),
    ("↓", ["生成沉淀", "沉淀析出", "下降", "减少", "降低"], "chemistry-notation", ["通用", "化学"], "formal", "化学方程式读「生成沉淀」；笔记中作「下降/减少/降低」"),
    ("⇌", ["可逆反应", "可逆"], "chemistry-relation", ["化学"], "formal", "化学方程式可逆号 ⇌"),
    # 笔记通用规范记号（序号、段落、同上）
    ("①", ["一", "第一", "第一点", "序号1"], "enumeration", ["通用"], "formal", "圈号序号，①–⑳ 代替「一二三…」用于分条笔记"),
    ("②", ["二", "第二", "第二点", "序号2"], "enumeration", ["通用"], "formal", "圈号序号，用法同 ①"),
    ("③", ["三", "第三", "第三点", "序号3"], "enumeration", ["通用"], "formal", "圈号序号，用法同 ①"),
    ("④", ["四", "第四", "第四点", "序号4"], "enumeration", ["通用"], "formal", "圈号序号，用法同 ①"),
    ("⑤", ["五", "第五", "第五点", "序号5"], "enumeration", ["通用"], "formal", "圈号序号，用法同 ①"),
    ("⑥", ["六", "第六", "第六点", "序号6"], "enumeration", ["通用"], "formal", "圈号序号，用法同 ①"),
    ("⑦", ["七", "第七", "第七点", "序号7"], "enumeration", ["通用"], "formal", "圈号序号，用法同 ①"),
    ("⑧", ["八", "第八", "第八点", "序号8"], "enumeration", ["通用"], "formal", "圈号序号，用法同 ①"),
    ("⑨", ["九", "第九", "第九点", "序号9"], "enumeration", ["通用"], "formal", "圈号序号，用法同 ①"),
    ("⑩", ["十", "第十", "第十点", "序号10"], "enumeration", ["通用"], "formal", "圈号序号，用法同 ①"),
    ("…", ["省略", "等等", "继续", "以至"], "notation", ["通用"], "formal", "省略号，笔记中可代替「等等」"),
    ("§", ["节", "条款", "分节"], "notation", ["通用"], "formal", "节号/条款号（如 §1.2）"),
    ("¶", ["段", "段落"], "notation", ["通用"], "formal", "段落记号"),
    ("〃", ["同上", "重复"], "notation", ["通用"], "formal", "同上符号（亦作 ″）"),
    ("※", ["注意", "备注"], "notation", ["通用"], "formal", "注释/参考记号，出版规范常作「注」用"),
    # 个人速记（非规范，仅作笔记约定）
    ("★", ["重点", "重点内容"], "note-shorthand", ["通用"], "informal-shorthand", "个人笔记速记，非规范符号"),
    ("✓", ["正确", "是", "通过"], "note-shorthand", ["通用"], "informal-shorthand", "个人笔记速记，非规范符号"),
    ("✗", ["错误", "否", "不成立"], "note-shorthand", ["通用"], "informal-shorthand", "个人笔记速记，非规范符号"),
    ("?", ["疑问", "待查证", "未懂"], "note-shorthand", ["通用"], "informal-shorthand", "个人笔记速记，非规范符号"),
    ("!", ["重要", "警告", "易错"], "note-shorthand", ["通用"], "informal-shorthand", "个人笔记速记，非规范符号"),
]


class Doc:
    def __init__(self, md: Path):
        self.md = md
        self.text = md.read_text(encoding="utf-8")
        self.lines = self.text.splitlines()
        self.line_starts = []
        self.page_of = []
        pos = 0
        page = 0
        for line in self.lines:
            self.line_starts.append(pos)
            mm = re.search(r"<!--\s*p\.(\d+)\s*-->", line)
            if mm:
                page = int(mm.group(1))
            self.page_of.append(page)
            pos += len(line) + 1

    def line_index(self, pos: int) -> int:
        i = bisect.bisect_right(self.line_starts, pos) - 1
        return max(0, min(i, len(self.lines) - 1))


def rel(path: Path) -> str:
    return path.relative_to(ROOT).as_posix()


def collect_docs():
    docs = {}
    if not MARKDOWN_ROOT.exists():
        return docs
    for subj in SUBJECT_DIRS:
        d = MARKDOWN_ROOT / subj
        if d.exists():
            docs[subj] = [Doc(p) for p in sorted(d.rglob("*.md"))]
    return docs


def good_context(symbol: str, line: str, col: int, subj: str = "") -> bool:
    if "<!--" in line or "-->" in line:
        return False
    if symbol == "□" and subj == "英语":
        return False
    if symbol in ("·", "×", "+", "−"):
        left = line[col - 1] if col > 0 else ""
        right = line[col + len(symbol)] if col + len(symbol) < len(line) else ""
        if any("\u4e00" <= ch <= "\u9fff" for ch in (left, right)):
            return False
        if symbol in ("+", "−"):
            if re.search(r"\d{2}:\d{2}", line) or re.search(r"[A-Za-z]{4,}", line):
                return False
        return (left.isascii() and (left.isalnum() or left in "])）")) or (right.isascii() and (right.isalnum() or right in "[(（"))
    return True


def scan_symbol(docs, symbol: str, prefer: list[str], limit: int = 3, status: str = "formal") -> list[dict]:
    if " " in symbol or status == "informal-shorthand":
        return []
    sources: list[dict] = []
    order = [s for s in prefer if s in docs] + [s for s in docs if s not in prefer]
    for subj in order:
        for doc in docs.get(subj, []):
            start = 0
            while len(sources) < limit:
                i = doc.text.find(symbol, start)
                if i < 0:
                    break
                start = i + len(symbol)
                idx = doc.line_index(i)
                line = doc.lines[idx]
                col = i - doc.line_starts[idx]
                if not good_context(symbol, line, col, subj):
                    continue
                snippet = line[max(0, col - 18): col + 18].replace("\t", " ").strip()
                sources.append(
                    {
                        "subject": subj,
                        "file": rel(doc.md),
                        "line": idx + 1,
                        "page": doc.page_of[idx],
                        "snippet": snippet[:64],
                    }
                )
                break
        if len(sources) >= limit:
            break
    return sources


def build() -> dict:
    docs = collect_docs()
    entries = []
    for symbol, phrases, kind, subjects, status, note in RELATIONS:
        clean_phrases = [p for p in phrases if not p.endswith("?")]
        sources = scan_symbol(docs, symbol, subjects, status=status)
        confidence = "B" if sources else "C"
        if status == "formal" and not sources:
            note = (note + "；本地教材 Markdown 未检出该字形（需回看原页或按通用规范记号待核）").strip("；")
        entries.append(
            {
                "schema": "workbench/academic-relations/v1",
                "symbol": symbol,
                "phrases": clean_phrases,
                "kind": kind,
                "subjects": subjects,
                "crossSubject": "通用" in subjects,
                "status": status,
                "confidence": confidence,
                "note": note,
                "sources": sources,
            }
        )
    by_kind: dict[str, int] = {}
    by_status: dict[str, int] = {}
    for e in entries:
        by_kind[e["kind"]] = by_kind.get(e["kind"], 0) + 1
        by_status[e["status"]] = by_status.get(e["status"], 0) + 1
    payload = {
        "schema": "workbench/academic-relations/v1",
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "stats": {
            "entries": len(entries),
            "withSource": sum(1 for e in entries if e["sources"]),
            "crossSubject": sum(1 for e in entries if e["crossSubject"]),
            "byKind": by_kind,
            "byStatus": by_status,
        },
        "entries": entries,
    }
    ASSET_DIR.mkdir(parents=True, exist_ok=True)
    REL_JSON.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return payload


def load_payload() -> dict:
    if not REL_JSON.exists():
        return build()
    return json.loads(REL_JSON.read_text(encoding="utf-8"))


def lookup(query: str, kind: str, cross: bool) -> list[dict]:
    payload = load_payload()
    q = query.lower()
    rows = []
    for item in payload["entries"]:
        if kind and item["kind"] != kind:
            continue
        if cross and not item.get("crossSubject"):
            continue
        hay = " ".join([item["symbol"], *item["phrases"], item.get("note", "")]).lower()
        if q in hay:
            rows.append(item)
    return rows


def main() -> None:
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("build")
    lp = sub.add_parser("lookup")
    lp.add_argument("query")
    lp.add_argument("--kind", default="")
    lp.add_argument("--cross", action="store_true")
    args = parser.parse_args()

    if args.command == "build":
        payload = build()
        print(f"rels: {payload['stats']['entries']} entries")
        print(json.dumps(payload["stats"], ensure_ascii=False, indent=2))
        return

    rows = lookup(args.query, args.kind, getattr(args, "cross", False))
    for row in rows:
        src = ""
        if row["sources"]:
            s = row["sources"][0]
            src = f" [{s['subject']}] {s['file'].split('/')[-1]}:{s['line']} p.{s['page']}"
        print(f"[{row['kind']}|{row['status']}|{'通用' if row.get('crossSubject') else '学科'}] {row['symbol']} = {' / '.join(row['phrases'])}{src}")
    print(f"matched: {len(rows)}")


if __name__ == "__main__":
    main()