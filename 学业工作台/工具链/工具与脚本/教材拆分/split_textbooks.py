# -*- coding: utf-8 -*-
"""
教材 PDF -> Markdown -> 按章节/内容类型拆分（v1 自动初拆）

用法：
  python split_textbooks.py
  python split_textbooks.py --only 数学-必修第一册 化学-必修第一册

说明：
- 只做文本抽取，不做 OCR；2 本混合教材的低文本页会单独列出。
- 公式、图、页眉页脚会有噪声；v1 是“可读初拆”，不是终稿。
- 输出：
  02-知识资产/教材Markdown拆分-v1/
    01-按教材/<学科>/<书>/<章>/<节>/01-知识正文.md ...
    02-按内容类型/<类型>/<学科>/<书>/<章>/<节>.md  （硬链接）
    03-按板块/<学科>/<书>/<章>/<节>/00-章节全览.md （索引）
    00-总索引.md
    99-校验/...
"""
from __future__ import annotations

import argparse
import csv
import logging
import os
import re
import shutil
import sys
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

LIB_DIR = Path(r"D:\高中系统工程\python-libs")
if LIB_DIR.exists():
    sys.path.insert(0, str(LIB_DIR))
try:
    import fitz  # type: ignore
except Exception:
    fitz = None

sys.path.insert(0, str(Path(__file__).resolve().parent))
try:
    import pagemd  # type: ignore
except Exception:
    pagemd = None

import columns as COLS

from pypdf import PdfReader

logging.getLogger("pypdf").setLevel(logging.ERROR)

ROOT = Path(__file__).resolve().parents[4]
SRC_CSV = ROOT / "学业工作台" / "料" / "学习运营" / "交接包" / "OCR路径索引包-2026-12-09" / "02-可直接转Markdown清单.csv"
OUT = ROOT / "学业工作台" / "料" / "知识资产" / "教材Markdown拆分-v1"
CANON = OUT / "01-按教材"
TYPE_DIR = OUT / "02-按内容类型"
BOARD_DIR = OUT / "03-按板块"
QA = OUT / "99-校验"

MATH_GLYPH_MAP = {
    "槡": "√", "瓓": "∁",
    "烄": "{", "烅": "{", "烆": "{", "烌": "}", "烍": "}", "烎": ")",
    "犃": "A", "犅": "B", "犆": "C", "犇": "D", "犈": "E", "犉": "F",
    "犌": "G", "犎": "H", "犐": "I", "犑": "J", "犓": "K", "犔": "L",
    "犕": "M", "犖": "N", "犗": "O", "犘": "P", "犙": "Q", "犚": "R",
    "犛": "S", "犜": "T", "犝": "U", "犞": "V", "犠": "W", "犡": "X",
    "犢": "Y", "犣": "Z",
    "犪": "a", "犫": "b", "犮": "c", "犱": "d", "犲": "e", "犳": "f",
    "犵": "g", "犺": "h", "犻": "i", "犼": "j", "犽": "k", "犾": "l",
    "犿": "m", "狀": "n", "狆": "p", "狇": "q", "狓": "x", "狔": "y", "狕": "z",
}

SUBJECT_MAP = {
    "生物学": "生物",
    "数学": "数学",
    "物理": "物理",
    "化学": "化学",
    "语文": "语文",
    "英语": "英语",
}

CHAPTER_RE = re.compile(
    r"^(第[一二三四五六七八九十百零〇0-9]+\s*(?:章|单元)|WELCOME\s+UNIT|UNIT\s+\d+|Chapter\s+\d+|WORKBOOK)",
    re.I,
)
SECTION_RE = re.compile(
    r"^(第[一二三四五六七八九十百零〇0-9]+\s*节|\d+(?:[\ue000-\uf8ff.]\d+)+\s+[\u4e00-\u9fff]|"
    r"Section\s+[A-Z]|\d+\s+[^\d\s]|"
    r"Listening and Speaking|Reading and Thinking|Reading for Writing|"
    r"Discovering Useful Structures|Assessing Your Progress|Video Time|Project|Workbook|"
    r"[\u4e00-\u9fff][\u4e00-\u9fff·—－\-]{1,11}|"
    r"[\u4e00-\u9fff][\u4e00-\u9fff\s·—－\-]{1,24}\d{1,2})",
    re.I,
)
MATH_SEC_RE = re.compile(r"^\d{1,2}(?:[\ue000-\uf8ff.]\d{1,2})+\s+(?!号|年|月|日)[\u4e00-\u9fff]")
PHY_SEC_RE = re.compile(r"^[\u4e00-\u9fff][\u4e00-\u9fff\s·—－\-]{1,24}\d{1,2}$")
PHY_PLAIN_RE = re.compile(r"^[\u4e00-\u9fff][\u4e00-\u9fff·—－\-：:、]{1,16}$")
ENG_SEC_RE = re.compile(
    r"^(Listening and Speaking|Reading and Thinking|Reading for Writing|"
    r"Discovering Useful Structures|Assessing Your Progress|Video Time|Project|Workbook)",
    re.I,
)

APPENDIX_RE = re.compile(r"^(附录|Appendices|Vocabulary|Irregular\s+Verbs|Notes|Grammar)", re.I)
APPENDIX_HEAD_RE = re.compile(r"^(附录|APPENDICES)", re.I)
INDEX_RE = re.compile(r"^(索引|后记|名词索引|词汇索引|Index)$", re.I)
PREFACE_RE = re.compile(r"^(绪言|前言|序言|Preface|Introduction)$", re.I)
EXERCISE_RE = re.compile(
    r"^(例题|例\s*\d+|练习与应用|复习参考题|复习与提高|习题\s*\d*|练习\s*\d*|"
    r"Workbook|Exercises?|Practice|Assessing\s+Your\s+Progress|Self-check|单元学习任务|学习任务)",
    re.I,
)
SUMMARY_RE = re.compile(
    r"^(小结|本章小结|整理与提升|复习提纲|内容小结)",
    re.I,
)
INQUIRY_RE = re.compile(
    r"^(探究与发现|探究|研究与实践|探究·实践|实践|实验|实验活动|演示|做一做|"
    r"课题研究|数学建模|信息技术应用|综合实践活动|Project|项目式学习|调查)",
    re.I,
)
RESOURCE_RE = re.compile(
    r"^(阅读与思考|文献阅读|阅读材料|拓展学习|方法导引|科学方法|资料卡片|资料|"
    r"科学史话|化学与职业|信息搜索|科学[·.、]?技术[·.、]?社会|科学漫步|科学技术社会|"
    r"生物科技进展|科学家访谈|思考与讨论|STSE)",
    re.I,
)

WATERMARK = "仅供个人学习使用"


def nfkc(s: str) -> str:
    s = unicodedata.normalize("NFKC", s)
    s = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", s)
    s = s.replace("\ue010", ".").replace("\ue011", "、")
    s = s.replace("\ue012", " ").replace("\ue5c6", "")
    s = re.sub(r"[\ue000-\uf8ff]", "", s)
    for k, v in MATH_GLYPH_MAP.items():
        s = s.replace(k, v)
    return s.replace("\u3000", " ").replace("\xa0", " ").strip()


def clean_lines(text: str) -> list[str]:
    lines: list[str] = []
    for raw in (text or "").splitlines():
        s = nfkc(raw)
        if not s:
            continue
        if WATERMARK in s:
            continue
        if re.fullmatch(r"[\d\s\-–—·.]+", s) and len(s) <= 8:
            continue
        lines.append(s)
    return lines


def is_toc_line(s: str) -> bool:
    if re.search(r"(?:\.{3,}|…{2,})\s*\d{1,3}\s*$", s):
        return True
    if re.search(r"\t\s*\d+\s*$", s):
        return True
    if re.search(r"\bp\.\s*\d+\s*$", s, re.I):
        return True
    return False


INTERNAL_LABEL_RE = re.compile(
    r"^(思考与讨论|科学漫步|练习与应用|复习与提高|演示|实验|问题|方法导引|研究与实践|"
    r"化学与职业|科学方法|课题研究|索引|目录|资料|小贴士|拓展|实验活动|探究)$"
)


def collect_toc_titles(pages: list[list[str]]) -> set[str]:
    titles: set[str] = set()
    for lines in pages:
        for raw in lines:
            s = clean_heading(raw)
            m = re.match(r"^(?:第[一二三四五六七八九十百零〇0-9]+\s*节|\d+\.)\s*(.+)$", s)
            if m:
                titles.add(clean_heading(m.group(1)))
    return titles


def collect_toc_chapter_map(pages: list[list[str]]) -> dict[str, str]:
    mapping: dict[str, str] = {}
    for lines in pages:
        for raw in lines:
            s = clean_heading(raw)
            m = re.match(r"^(第[一二三四五六七八九十百零〇0-9]+(?:章|单元))\s+(.+)$", s)
            if m:
                mapping[m.group(1)] = clean_heading(m.group(2))
            m = re.match(r"^(UNIT\s+\d+|WELCOME\s+UNIT)\s+(.+)$", s, re.I)
            if m:
                mapping[m.group(1).upper()] = clean_heading(m.group(2))
    return mapping


def page_toc_like(lines: list[str]) -> bool:
    title_re = re.compile(
        r"^(第[一二三四五六七八九十百零〇0-9]+[章节单元]|附录|Appendices|UNIT|Chapter|"
        r"Listening and Speaking|Reading and Thinking|Reading for Writing|"
        r"Discovering Useful Structures|Assessing Your Progress|Video Time|Project|Workbook|Notes|Grammar|Vocabulary)",
        re.I,
    )
    title_count = sum(1 for s in lines if title_re.match(s))
    long_lines = sum(1 for s in lines if len(s) > 35)
    dot_lines = sum(1 for s in lines if is_toc_line(s))
    slash_lines = sum(1 for s in lines if "/" in s and len(s) <= 30)
    leader_lines = sum(1 for s in lines if re.fullmatch(r"[.\u2026…\s]+", s))
    return ((title_count >= 2 and slash_lines >= 3) or
            (title_count >= 3 and long_lines <= 2) or dot_lines >= 3 or leader_lines >= 3)


def is_heading_noise(s: str) -> bool:
    # 目录行、纯页码、过短符号
    if is_toc_line(s):
        return True
    if len(s) < 2:
        return True
    return False


def strip_trailing_page(s: str) -> str:
    # 只去掉“第一节 物质的分类及转化 7”这种中文标题后的页码；保留 UNIT 1
    if re.search(r"[\u4e00-\u9fff]\s+\d{1,3}\s*$", s):
        return re.sub(r"\s+\d{1,3}\s*$", "", s).strip()
    return s.strip()


def clean_heading(s: str) -> str:
    s = strip_trailing_page(s).strip()
    s = re.sub(r"^\d{1,3}\s+", "", s).strip()
    for k, v in MATH_GLYPH_MAP.items():
        s = s.replace(k, v)
    # 数学 PDF 常用 PUA 字符表示小数点，如 1<U+E010>1
    s = re.sub(r"[\ue000-\uf8ff]", ".", s)
    s = re.sub(r"\.{2,}", ".", s)
    # 第2节 ...ATP87 这类页眉页码
    if re.match(r"^第", s):
        s = re.sub(r"\d{1,3}$", "", s).strip()
    # 附录II 125 这类页眉页码
    if re.match(r"^附录", s):
        s = re.sub(r"\s+\d{1,3}$", "", s).strip()
        s = re.sub(r"(?<=[A-Za-z\u4e00-\u9fff])\d{1,3}$", "", s).strip()
    s = re.sub(r"(?<=[\u4e00-\u9fff])\d{1,3}$", "", s).strip()
    # 英语页眉里的 UNIT 1 p. 61
    s = re.sub(r"\s+p\.?\s*\d{1,3}\s*$", "", s, flags=re.I)
    # 标题尾部残留的非标准字形（数学斜体/乱码字体）
    s = re.sub(r"[܀-ݿࠀ-࠿က-႟𑀀-𑊿᥀-᥿ꡀ-ꡟ]+$", "", s).strip()
    s = re.sub(r"[.。·]+$", "", s).strip()
    # 中文标题里的多余空格：第1节  细胞 -> 第1节 细胞；主 动 -> 主动
    if re.search(r"[\u4e00-\u9fff]", s):
        s = re.sub(r"\s+", " ", s).strip()
        s = re.sub(r"(?<=[\u4e00-\u9fff])\s+(?=[\u4e00-\u9fff])", "", s)
        if re.match(r"^第", s):
            s = re.sub(r"\s+", "", s)
            s = re.sub(r"^(第[一二三四五六七八九十百零〇0-9]+(?:章|节|单元))", r"\1 ", s)
    # 英语重复标题
    if s.count("Listening and Speaking") > 1:
        s = "Listening and Speaking"
    return s.strip()


def chapter_key(title: str) -> str:
    m = re.match(r"^(第[一二三四五六七八九十百零〇0-9]+(?:章|单元))", title)
    if m:
        return m.group(1)
    m = re.match(r"^(UNIT\s+\d+|WELCOME\s+UNIT|Chapter\s+\d+|WORKBOOK)", title, re.I)
    if m:
        return m.group(1).upper()
    if re.match(r"^APPENDICES", title, re.I):
        return "APPENDIX"
    m = re.match(r"^(附录\s*(?:[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]+|[IVX]{1,4}|[0-9]{1,2}|[一二三四五六七八九十]{1,3}))", title)
    if m:
        return m.group(1).replace(" ", "")
    if re.match(r"^附录", title):
        return "APPENDIX"
    return title


def section_base(title: str) -> str:
    m = re.match(r"^(第[一二三四五六七八九十百零〇0-9]+\s*节)", title)
    if m:
        return m.group(1).replace(" ", "")
    m = re.match(r"^(\d+(?:[\ue000-\uf8ff.]\d+)+)", title)
    if m:
        return m.group(1)
    return title


def safe_chapter_title(title: str) -> str:
    m = re.match(r"^(第[一二三四五六七八九十百零〇0-9]+(?:章|单元))", title)
    if m:
        rest = re.split(r"[【】《》A-Za-z0-9:：;；,，。.．·]", title[m.end():], maxsplit=1)[0].strip()
        if 2 <= len(rest) <= 16:
            return f"{m.group(1)} {rest}"
        return m.group(1)
    return title


def looks_like_chapter(s: str) -> bool:
    if len(s) > 45:
        return False
    if re.search(r"[。；：/]", s):
        return False
    if "图" in s:
        return False
    if re.search(r"第[一二三四五六七八九十百零〇0-9]+\s*章[^\n]{0,8}第[一二三四五六七八九十百零〇0-9]+\s*[章节]", s):
        return False
    if re.search(r"《|必修|参见|本书|节和|参见本书", s):
        return False
    return True


def heading_title(lines: list[str], idx: int, level: str = "chapter") -> str:
    s = clean_heading(lines[idx])
    if level == "chapter":
        # 语文“第一单元”不合并下一行，避免把诗句当单元名；课文由节级处理
        if re.fullmatch(r"第[一二三四五六七八九十百零〇0-9]+单元", s):
            return s
        if re.fullmatch(r"第[一二三四五六七八九十百零〇0-9]+章", s):
            for nxt in lines[idx + 1: idx + 4]:
                nxt = clean_heading(nxt)
                if not (2 <= len(nxt) <= 16) or is_heading_noise(nxt):
                    continue
                if re.match(r"^[图●●\dA-Za-z]", nxt):
                    continue
                if re.search(r"[A-Za-z0-9:：;；,，。.．·【】《》]", nxt):
                    continue
                if CHAPTER_RE.match(nxt):
                    continue
                return clean_heading(f"{s} {nxt}")
        return s

    pattern = r"第[一二三四五六七八九十百零〇0-9]+\s*节"
    if re.fullmatch(pattern, s):
        for nxt in lines[idx + 1: idx + 4]:
            nxt = clean_heading(nxt)
            if not (2 <= len(nxt) <= 16) or is_heading_noise(nxt):
                continue
            if re.match(r"^[图●●\d]", nxt):
                continue
            if re.search(r"[0-9:：;；,，。.．·、【】《》]", nxt):
                continue
            if CHAPTER_RE.match(nxt):
                continue
            return clean_heading(f"{s} {nxt}")
    if PHY_SEC_RE.match(s):
        return re.sub(r"\d{1,2}$", "", s).strip()
    return s


def looks_like_section(s: str, chapter: str = "", subject: str = "", toc_titles: set[str] | None = None) -> bool:
    s = clean_heading(s)
    toc_titles = toc_titles or set()
    if is_heading_noise(s):
        return False
    if INTERNAL_LABEL_RE.match(s):
        return False
    if re.match(r"^(图研|图\s*\d)", s):
        return False
    if re.search(r"[，,。；：]", s):
        return False
    if re.match(r"^图", s) or re.search(r"图\s*\d", s):
        return False
    if re.search(r"(本题|可得|游戏|表现|计算器|样本量|资料|接通|级是|可能按|个基因|突变频率)", s):
        return False
    if len(s) > 12 and re.search(r"(着|或|只有|机会|竟然|最大时)", s):
        return False
    # 第X节：只有独立编号允许合并下一行标题；编号后直接挂正文句时按目录标题收口
    sec_m = re.match(r"^(第[一二三四五六七八九十百零〇0-9]+\s*节)\s*(.*)$", s)
    if sec_m:
        rem = clean_heading(sec_m.group(2))
        if not rem:
            return len(s) <= 8
        if re.search(r"[“”\"‘’]", rem):
            return False
        return rem in toc_titles and len(s) <= 32
    # 数学 1.1 集合的概念：数字后必须是中文标题，排除 0.2 0.4 这类数据行
    if MATH_SEC_RE.match(s):
        after = re.sub(r"^\d{1,2}(?:[\ue000-\uf8ff.]\d{1,2})+\s+", "", s)
        if re.match(r"^(年|世纪|年代|月|日)", after) or re.search(r"(年|世纪|年代)", s):
            return False
        return len(s) <= 32
    if subject == "物理" and PHY_PLAIN_RE.match(s):
        norm = re.sub(r"[\s:：]+", "", s)
        if any(re.sub(r"[\s:：]+", "", t) == norm for t in toc_titles):
            return len(s) <= 18
    if ENG_SEC_RE.match(s):
        return True
    # 中文课文编号只在“单元”下启用，避免化学“4 绪言”之类误判
    if "单元" not in chapter:
        return False
    if re.match(r"^\d+\s+[^\d\s]", s):
        if not re.fullmatch(r"\d+\s+[\u4e00-\u9fff·]{2,12}", s):
            return False
        after = re.sub(r"^\d+\s+", "", s)
        if re.match(r"^(年|月|日|世纪|年代|是指|可以|我们|如图|下列|中的|绪言|前言|目录|附录)", after):
            return False
        if re.search(r"(的|是|在|有|为|与|和|或|调查|体现|分析|任务|活动|学习|我们|你|他|她|它|这|那|中|其|此|该)", after):
            return False
        return True
    return False


def line_type(s: str, subject: str = "") -> str | None:
    typ, word = COLS.classify_prefix(subject, s)
    if typ != "knowledge":
        return typ
    return None


def safe_name(s: str, maxlen: int = 60) -> str:
    s = re.sub(r'[<>:"/\\|?*]', " ", s)
    s = re.sub(r"\s+", " ", s).strip().strip(".")
    if len(s) > maxlen:
        s = s[:maxlen].rstrip()
    return s or "未命名"


def link_or_copy(src: Path, dst: Path) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    if dst.exists():
        dst.unlink()
    try:
        os.link(src, dst)
    except OSError:
        shutil.copy2(src, dst)


def parse_books(only: list[str] | None = None) -> list[dict]:
    rows = []
    with SRC_CSV.open("r", encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            if row.get("用途") != "教材原文":
                continue
            p = Path(row["来源路径"])
            if not p.exists():
                rel = Path(row.get("相对路径") or "")
                if len(rel.parts) > 1:
                    cand = ROOT / "学业工作台" / "料" / Path(*rel.parts[1:])
                    if cand.exists():
                        p = cand
            stem = p.stem
            if only and not any(k in stem for k in only):
                continue
            subject = SUBJECT_MAP.get(row.get("学科", ""), row.get("学科", "其他"))
            rows.append({
                "subject": subject,
                "book": stem,
                "pdf": p,
                "pages": int(row.get("页数") or 0),
                "size_mb": row.get("大小MB", ""),
            })
    return rows


def extract_pages(pdf: Path, subject: str = "") -> list[list[str]]:
    if fitz is not None:
        doc = fitz.open(str(pdf))
        if subject in ("数学", "物理", "化学", "生物学") and pagemd is not None:
            pages = [clean_lines("\n".join(pagemd.render_page(page))) for page in doc]
        else:
            pages = [clean_lines(page.get_text("text") or "") for page in doc]
        doc.close()
        return pages
    reader = PdfReader(str(pdf))
    return [clean_lines(p.extract_text() or "") for p in reader.pages]


def extract_book(book: dict) -> dict:
    pages = extract_pages(book["pdf"], book["subject"])
    n = len(pages)

    # 统计重复行，作为页眉/页脚候选
    freq = Counter()
    for lines in pages:
        for s in set(lines):
            if len(s) <= 60:
                freq[s] += 1
    repeated = {s for s, c in freq.items() if c >= max(4, int(n * 0.12))}

    # 目录页：从首个目录页开始，连续到第一个非目录页
    toc_start = None
    for i in range(min(20, n)):
        toc_like = any(re.search(r"目\s*录\s*\d*$|CONTENTS", s, re.I) for s in pages[i])
        page_no_lines = sum(1 for s in pages[i] if is_toc_line(s))
        if toc_like or page_no_lines >= 3:
            toc_start = i
            break
    toc_end = toc_start or 0
    if toc_start is not None:
        for i in range(toc_start + 1, min(20, n)):
            if page_toc_like(pages[i]):
                toc_end = i
            else:
                break

    # 正文起点：目录后第一张有实质文本的页，以及第一个章标题页，取较早者
    content_start = None
    chapter_page = None
    for i in range(toc_end + 1, n):
        if content_start is None and sum(len(x) for x in pages[i]) >= 200:
            content_start = i
        if chapter_page is None and any(
            CHAPTER_RE.match(s) or APPENDIX_HEAD_RE.match(s) or PREFACE_RE.match(s)
            for s in pages[i]
        ):
            chapter_page = i
        if content_start is not None and chapter_page is not None:
            break
    body_start = min([x for x in (content_start, chapter_page) if x is not None], default=min(toc_end + 1, n - 1))

    front_pages = pages[: max(1, toc_end + 1 if toc_end is not None else 6)]
    toc_titles = collect_toc_titles(front_pages)
    toc_chapter_map = collect_toc_chapter_map(front_pages)

    # 事件：章 / 节 / 附录
    events: list[dict] = []
    cur_chapter = "前置"
    cur_section = "整章"
    for i in range(body_start, n):
        if page_toc_like(pages[i]):
            continue
        for j, s in enumerate(pages[i]):
            is_appendix = bool(APPENDIX_HEAD_RE.match(clean_heading(s)))
            is_index = bool(INDEX_RE.match(clean_heading(s)))
            is_preface = i < 50 and bool(PREFACE_RE.match(clean_heading(s)))
            is_workbook = bool(re.match(r"^WORKBOOK", clean_heading(s), re.I))
            cur_is_appendix = bool(re.search(r"APPENDICES|附录|索引|后记", cur_chapter, re.I))
            cur_is_workbook = bool(re.search(r"WORKBOOK", cur_chapter, re.I))
            if (CHAPTER_RE.match(s) or is_appendix or is_index or is_preface) and looks_like_chapter(clean_heading(s)) and not is_toc_line(s):
                # 语文单元内的“第二章 优胜记略”是课文内部标题，不当成教材章
                if "单元" in cur_chapter and re.match(r"^第[一二三四五六七八九十百零〇0-9]+章", clean_heading(s)):
                    continue
                # 进入附录/练习册后，忽略正文单元页眉
                if cur_is_appendix and not is_appendix:
                    continue
                if cur_is_workbook and not (is_workbook or is_appendix):
                    continue
                title = safe_chapter_title(heading_title(pages[i], j, "chapter"))
                base_m = re.match(r"^(第[一二三四五六七八九十百零〇0-9]+(?:章|单元))", title)
                if not base_m:
                    base_m = re.match(r"^(UNIT\s+\d+|WELCOME\s+UNIT)", title, re.I)
                if base_m:
                    base_key = base_m.group(1).upper() if base_m.group(1).startswith("UNIT") else base_m.group(1)
                    if base_key in toc_chapter_map:
                        title = f"{base_m.group(1)} {toc_chapter_map[base_key]}"
                if is_appendix:
                    title = clean_heading(s)
                    for nxt in pages[i][j + 1: j + 3]:
                        nxt = clean_heading(nxt)
                        if not nxt or len(nxt) < 4 or len(nxt) > 24 or re.search(r"[0-9。；，、]", nxt) or is_heading_noise(nxt):
                            continue
                        title = f"{title} {nxt}"
                        break
                elif is_preface or is_workbook:
                    title = clean_heading(s)
                if re.search(r"第[一二三四五六七八九十百零〇0-9]+章\s*(总则|附则|说明)$", title):
                    continue
                if title != cur_chapter:
                    cur_chapter = title
                    cur_section = "整章"
                    events.append({"page": i, "level": "chapter", "title": title})
            elif SECTION_RE.match(s) and looks_like_section(s, cur_chapter, book["subject"], toc_titles) and not cur_is_appendix and not cur_is_workbook:
                title = heading_title(pages[i], j, "section")
                if title != cur_section:
                    cur_section = title
                    events.append({"page": i, "level": "section", "title": title})

    # 如果正文起点早于第一个章事件（如语文单元扉页），把首章前移到正文起点
    first_chapter = next((e for e in events if e["level"] == "chapter"), None)
    if first_chapter and first_chapter["page"] > body_start:
        events.insert(0, {"page": body_start, "level": "chapter", "title": first_chapter["title"]})
    elif not first_chapter and events:
        events.insert(0, {"page": body_start, "level": "chapter", "title": "全书"})

    # 同一章的不同页眉写法（短标题/长标题）统一为最长标题
    best_chapter: dict[str, str] = {}
    for ev in events:
        if ev["level"] != "chapter":
            continue
        k = chapter_key(ev["title"])
        if k not in best_chapter or len(ev["title"]) > len(best_chapter[k]):
            best_chapter[k] = ev["title"]
    for ev in events:
        if ev["level"] == "chapter":
            ev["title"] = best_chapter.get(chapter_key(ev["title"]), ev["title"])

    # 组装 sections：按页归属
    sections: list[dict] = []
    if not events:
        sections.append({"chapter": "全书", "section": "全书", "start": body_start, "end": n - 1})
    else:
        cur = {"chapter": "前置", "section": "前置", "start": body_start, "end": body_start, "ck": ""}
        for ev in events:
            if ev["page"] < cur["start"]:
                continue
            ck = chapter_key(ev["title"]) if ev["level"] == "chapter" else cur["ck"]
            # 同一章的页眉重复：只更新标题，不切段
            if ev["level"] == "chapter" and ck == cur["ck"]:
                cur["chapter"] = ev["title"]
                continue
            # 关闭上一段
            if cur["section"] != "前置" or cur["chapter"] != "前置":
                cur["end"] = ev["page"] - 1
                if cur["end"] >= cur["start"]:
                    sections.append(cur)
            if ev["level"] == "chapter":
                cur = {"chapter": ev["title"], "section": "整章", "start": ev["page"], "end": ev["page"], "ck": ck}
            else:
                ev_base = section_base(ev["title"])
                cur_base = section_base(cur["section"])
                if cur["section"] != "整章" and ev_base == cur_base and len(cur["section"]) < len(ev["title"]):
                    cur["section"] = ev["title"]
                    continue
                cur = {"chapter": cur["chapter"], "section": ev["title"], "start": ev["page"], "end": ev["page"], "ck": cur["ck"]}
        cur["end"] = n - 1
        if cur["end"] >= cur["start"]:
            sections.append(cur)

    # 去掉重复/空的 section，合并同名
    merged: list[dict] = []
    for sec in sections:
        if merged and merged[-1]["chapter"] == sec["chapter"] and merged[-1]["section"] == sec["section"]:
            merged[-1]["end"] = max(merged[-1]["end"], sec["end"])
        else:
            merged.append(sec)

    return {
        "book": book,
        "pages": pages,
        "repeated": repeated,
        "body_start": body_start,
        "sections": merged,
        "n_pages": n,
    }


def display_line(s: str) -> str:
    # 只修正式标题里的 PUA 小数点，避免改动正文公式
    if re.match(r"^\d+[\ue000-\uf8ff]\d+\s+", s):
        return clean_heading(s)
    return s


def classify_page(lines: list[str], chapter: str, repeated: set[str], subject: str = "") -> list[tuple[str, list[str]]]:
    default_type = "appendix" if re.search(r"附录|APPENDICES", chapter, re.I) else (
        "exercise" if re.search(r"WORKBOOK", chapter, re.I) else "knowledge"
    )
    groups: list[tuple[str, list[str]]] = []
    cur_type = default_type
    cur: list[str] = []

    def flush():
        nonlocal cur
        if cur:
            groups.append((cur_type, cur))
            cur = []

    for s in lines:
        s = display_line(s)
        t = line_type(s, subject)
        if t and t != cur_type:
            flush()
            cur_type = t
            cur = [s]
        else:
            # 去掉重复页眉页脚，但保留类型标记和标题
            if s in repeated and not t and len(s) <= 60:
                continue
            cur.append(s)
    flush()
    return groups


GUWEN_BOOK = "语文-必修上册"
GUWEN_ROWS = [
    ("第一单元", "沁园春·长沙", "毛泽东", "词", "p2", "正文标注“背诵课文”"),
    ("第二单元", "芣苢", "《诗经·周南》", "古诗", "p53", ""),
    ("第二单元", "插秧歌", "杨万里", "古诗", "p53", ""),
    ("第三单元", "短歌行", "曹操", "古诗", "p58", ""),
    ("第三单元", "归园田居（其一）", "陶渊明", "古诗", "p59", "自读"),
    ("第三单元", "梦游天姥吟留别", "李白", "古诗", "p60", ""),
    ("第三单元", "登高", "杜甫", "古诗", "p61", ""),
    ("第三单元", "琵琶行并序", "白居易", "古诗", "p62", "自读"),
    ("第三单元", "念奴娇·赤壁怀古", "苏轼", "词", "p65", ""),
    ("第三单元", "永遇乐·京口北固亭怀古", "辛弃疾", "词", "p66", "自读"),
    ("第三单元", "声声慢（寻寻觅觅）", "李清照", "词", "p67", "自读"),
    ("第六单元", "劝学", "《荀子》", "古文", "p84", ""),
    ("第六单元", "师说", "韩愈", "古文", "p85", "自读"),
    ("第七单元", "赤壁赋", "苏轼", "古文", "p118", ""),
    ("第七单元", "登泰山记", "姚鼐", "古文", "p120", "自读"),
    ("古诗词诵读", "静女", "《诗经·邶风》", "古诗", "p140", ""),
    ("古诗词诵读", "涉江采芙蓉", "《古诗十九首》", "古诗", "p141", ""),
    ("古诗词诵读", "虞美人（春花秋月何时了）", "李煜", "词", "p142", ""),
    ("古诗词诵读", "鹊桥仙（纤云弄巧）", "秦观", "词", "p143", ""),
]


def write_guwen_index(book_dir: Path) -> None:
    lines = [
        f"# {GUWEN_BOOK} · 古诗文索引",
        "",
        "> 口径：依据教材目录与正文篇目整理；备注“自读”为教材标注的自读课文。"
        "背诵要求需再对照考试大纲核验，不在本索引中假定为必考篇目。",
        "",
        "| 单元 | 篇目 | 作者/出处 | 类别 | 教材页 | 备注 |",
        "| --- | --- | --- | --- | --- | --- |",
    ]
    for unit, title, author, kind, page, note in GUWEN_ROWS:
        lines.append(f"| {unit} | {title} | {author} | {kind} | {page} | {note} |")
    lines += [
        "",
        "## 待人工校对",
        "",
        "- 诗句、注释、平仄和断句必须回原 PDF 校对；本索引只做篇目定位，不替代正文。",
        "- 现代文篇目未列入本表；如后续需要，可按“现代散文/小说/实用类文本/议论文”另建索引。",
        "",
    ]
    (book_dir / "00-背诵篇目索引.md").write_text("\n".join(lines), encoding="utf-8")


def load_toc_index() -> dict[tuple[str, str, str], tuple[str, str]]:
    path = QA / "目录对齐.csv"
    out: dict[tuple[str, str, str], tuple[str, str]] = {}
    if not path.exists():
        return out
    with path.open(encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            word = (row.get("栏目") or "").strip()
            if not word:
                continue
            key = (row.get("学科", ""), row.get("教材", ""), word)
            out.setdefault(key, (row.get("目录页码", ""), row.get("目录标题", "")))
    return out


def write_column_index(
    book_dir: Path,
    subject: str,
    hits: dict[str, tuple[str, str, str, int, str]],
    book_stem: str = "",
    toc_index: dict[tuple[str, str, str], tuple[str, str]] | None = None,
) -> None:
    toc_index = toc_index or {}
    order = {t: i for i, t in enumerate(COLS.TYPES)}
    words: dict[str, str] = {}
    for word, typ in COLS.words_of(subject):
        words.setdefault(word, typ)
    for word, (typ, *_rest) in hits.items():
        words.setdefault(word, typ)
    toc_seen: dict[str, tuple[str, str]] = {}
    for word in words:
        got = toc_index.get((subject, book_stem, word))
        if got:
            toc_seen[word] = got
    rows = []
    for word, typ in words.items():
        if word in hits or word in toc_seen:
            rows.append((word, typ))
    rows.sort(key=lambda kv: (order.get(kv[1], 99), -len(kv[0])))
    lines = [
        "# 栏目定位",
        "",
        f"> 依据 `columns.py` 的{subject}词表。目录页来自 `99-校验/目录对齐.csv`；正文位置为逐页扫描首个命中行。",
        "",
        "| 六类 | 栏目 | 目录页 | 正文首次出现 | PDF p | 位置 |",
        "| --- | --- | ---: | --- | ---: | --- |",
    ]
    for word, typ in rows:
        hit = hits.get(word)
        toc_page = toc_seen.get(word, ("", ""))[0]
        if hit:
            _t, chapter, section, page, rel = hit
            where = f"[{chapter} / {section}](<{rel}>)"
            lines.append(f"| {COLS.TYPES[typ]} | {word} | {toc_page} | {chapter} / {section} | {page} | {where} |")
        else:
            lines.append(f"| {COLS.TYPES[typ]} | {word} | {toc_page} | 正文标题为图形，未命中文字 | | — |")
    if not rows:
        lines.append("| — | 未命中 | | — | — | — |")
    lines += [
        "",
        "## 词表全集",
        "",
        "| 栏目 | 六类 | 本书是否命中 |",
        "| --- | --- | --- |",
    ]
    for word, typ in COLS.words_of(subject):
        mark = "命中" if (word in hits or word in toc_seen) else ""
        lines.append(f"| {word} | {COLS.TYPES[typ]} | {mark} |")
    lines.append("")
    (book_dir / "00-栏目索引.md").write_text("\n".join(lines), encoding="utf-8")


def write_book(data: dict, stats: list[dict], low_pages: list[dict], toc_index: dict | None = None) -> None:
    book = data["book"]
    subject = book["subject"]
    toc_index = toc_index or {}
    book_name = safe_name(book["book"], 80)
    book_dir = CANON / subject / book_name
    book_dir.mkdir(parents=True, exist_ok=True)

    # 前置/目录
    front = data["pages"][: data["body_start"]]
    if front:
        text = ["# 前置与目录", "", f"> 来源：`{book['pdf']}`", ""]
        for i, lines in enumerate(front, start=1):
            text.append(f"<!-- page_src: {i} -->")
            text.append(f"## PDF p{i}")
            text.extend(lines)
            text.append("")
        (book_dir / "00-前置与目录.md").write_text("\n".join(text), encoding="utf-8")

    # 章节索引
    toc_lines = [
        f"# {book['book']} · 拆分目录",
        "",
        f"- 学科：{subject}",
        f"- 源文件：`{book['pdf']}`",
        f"- 总页数：{data['n_pages']}",
        f"- 正文起点：PDF p{data['body_start'] + 1}",
        "- 说明：v1 自动初拆；公式、图、页眉页脚需人工校对。",
    ]
    if book["book"] == GUWEN_BOOK:
        write_guwen_index(book_dir)
        toc_lines.append("- 古诗文定位：[00-背诵篇目索引](<00-背诵篇目索引.md>)")
    toc_lines += [
        "",
        "| 章 | 节 | 起始页 | 结束页 | 文件 |",
        "| --- | --- | --- | --- | --- |",
    ]

    chapter_counters: dict[str, int] = defaultdict(int)
    section_counters: dict[tuple[str, str], int] = defaultdict(int)
    column_hits: dict[str, tuple[str, str, str, int, str]] = {}
    for sec in data["sections"]:
        chapter = safe_name(sec["chapter"], 60)
        section = safe_name(sec["section"], 60)
        if chapter not in chapter_counters:
            chapter_counters[chapter] = len(chapter_counters) + 1
        section_counters[chapter] += 1
        chap_no = chapter_counters[chapter]
        sec_no = section_counters[chapter]

        chap_dir = book_dir / f"{chap_no:02d}-{chapter}"
        sec_dir = chap_dir / f"{sec_no:02d}-{section}"
        sec_dir.mkdir(parents=True, exist_ok=True)

        blocks: dict[str, list[str]] = defaultdict(list)
        for p in range(sec["start"], sec["end"] + 1):
            page_words = set()
            for line in data["pages"][p]:
                typ, word = COLS.classify_prefix(subject, display_line(line))
                if word:
                    page_words.add(word)
            explain_page = len(page_words) >= 4
            for line in data["pages"][p]:
                typ, word = COLS.classify_prefix(subject, display_line(line))
                if word and not explain_page and word not in column_hits:
                    rel = f"{chap_dir.name}/{sec_dir.name}/00-章节索引.md"
                    column_hits[word] = (typ, sec["chapter"], sec["section"], p + 1, rel)
            for t, lines in classify_page(data["pages"][p], sec["chapter"], data["repeated"], subject):
                blocks[t].append(f"<!-- page_src: {p + 1} -->")
                blocks[t].append(f"## PDF p{p + 1}")
                blocks[t].extend(lines)
                blocks[t].append("")

        file_map = {
            "knowledge": "01-知识正文.md",
            "exercise": "02-例题与习题.md",
            "inquiry": "03-探究实践.md",
            "resource": "04-方法与资料.md",
            "summary": "05-小结复习.md",
            "appendix": "06-附录.md",
        }
        type_names = {
            "knowledge": "知识正文",
            "exercise": "例题与习题",
            "inquiry": "探究实践",
            "resource": "方法与资料",
            "summary": "小结复习",
            "appendix": "附录",
        }
        present = []
        for t, fname in file_map.items():
            body = blocks.get(t, [])
            if not body:
                continue
            header = [
                f"# {sec['chapter']} / {sec['section']} · {type_names[t]}",
                "",
                f"> 来源：`{book['pdf']}`",
                f"> 页码：PDF p{sec['start'] + 1}—p{sec['end'] + 1}",
                f"> 类型：{type_names[t]}",
                "",
            ]
            (sec_dir / fname).write_text("\n".join(header + body), encoding="utf-8")
            present.append((t, fname, len(body)))

            # 按内容类型视图：硬链接
            type_path = TYPE_DIR / type_names[t] / subject / book_name / chapter / f"{sec_no:02d}-{section}.md"
            link_or_copy(sec_dir / fname, type_path)

        # 章节索引
        idx = [
            f"# {sec['chapter']} / {sec['section']}",
            "",
            f"- 源文件：`{book['pdf']}`",
            f"- 页码：PDF p{sec['start'] + 1}—p{sec['end'] + 1}",
            "",
            "## 拆分文件",
        ]
        for t, fname, _ in present:
            idx.append(f"- [{type_names[t]}]({fname})")
        if not present:
            idx.append("- 无文本内容（可能为图片页）")
        idx.append("")
        idx.append("> v1 自动初拆；图片、公式、表格需回原 PDF 校对。")
        (sec_dir / "00-章节索引.md").write_text("\n".join(idx), encoding="utf-8")

        # 按板块索引
        board_dir = BOARD_DIR / subject / book_name / chapter / f"{sec_no:02d}-{section}"
        board_dir.mkdir(parents=True, exist_ok=True)
        board_lines = [
            f"# {sec['chapter']} / {sec['section']}",
            "",
            f"- 源文件：`{book['pdf']}`",
            f"- 页码：PDF p{sec['start'] + 1}—p{sec['end'] + 1}",
            "",
            "## 六类内容",
        ]
        for t, fname, _ in present:
            rel = os.path.relpath(sec_dir / fname, board_dir).replace("\\", "/")
            board_lines.append(f"- [{type_names[t]}](<{rel}>)")
        if not present:
            board_lines.append("- 无文本内容（可能为图片页）")
        board_lines.append("")
        board_lines.append("> 本页只做索引；原文在 `01-按教材`。")
        (board_dir / "00-章节全览.md").write_text("\n".join(board_lines), encoding="utf-8")

        toc_lines.append(
            f"| {sec['chapter']} | {sec['section']} | p{sec['start'] + 1} | p{sec['end'] + 1} | "
            f"[{chap_no:02d}-{sec_no:02d}](<{chap_dir.name}/{sec_dir.name}/00-章节索引.md>) |"
        )
        stats.append({
            "学科": subject,
            "教材": book["book"],
            "章": sec["chapter"],
            "节": sec["section"],
            "起始PDF页": sec["start"] + 1,
            "结束PDF页": sec["end"] + 1,
            "知识正文": "有" if any(t == "knowledge" for t, _, _ in present) else "",
            "例题与习题": "有" if any(t == "exercise" for t, _, _ in present) else "",
            "探究实践": "有" if any(t == "inquiry" for t, _, _ in present) else "",
            "方法与资料": "有" if any(t == "resource" for t, _, _ in present) else "",
            "小结复习": "有" if any(t == "summary" for t, _, _ in present) else "",
            "附录": "有" if any(t == "appendix" for t, _, _ in present) else "",
        })

    toc_lines.append("")
    write_column_index(book_dir, subject, column_hits, book["book"], toc_index)
    head_at = toc_lines.index("| 章 | 节 | 起始页 | 结束页 | 文件 |")
    toc_lines.insert(head_at, "- 栏目定位：[00-栏目索引](<00-栏目索引.md>)")
    toc_lines.insert(head_at + 1, "")
    (book_dir / "00-目录.md").write_text("\n".join(toc_lines), encoding="utf-8")

    # 低文本页
    for i, lines in enumerate(data["pages"], start=1):
        count = sum(len(x) for x in lines)
        if count < 20:
            low_pages.append({
                "学科": subject,
                "教材": book["book"],
                "PDF页": i,
                "字符数": count,
                "备注": "疑似图片页/空白页，需回原 PDF 校对",
            })


def build_index(stats: list[dict], books: list[dict], low_pages: list[dict]) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    by_subject = defaultdict(list)
    for b in books:
        by_subject[b["subject"]].append(b)

    type_counts = {}
    for d in ("知识正文", "例题与习题", "探究实践", "方法与资料", "小结复习", "附录"):
        p = TYPE_DIR / d
        type_counts[d] = sum(1 for _ in p.rglob("*.md")) if p.exists() else 0

    lines = [
        "# 教材 Markdown 拆分 v1 · 总索引",
        "",
        "> 自动初拆：PDF 文本层 → 按章/节 → 按知识正文/例题与习题/探究实践/方法与资料/小结复习/附录。",
        "> 不是终稿；公式、图、表格、页眉页脚需要人工校对。",
        "",
        "## 统计",
        "",
        f"- 教材：{len(books)} 本",
        f"- 章节片段：{len(stats)} 个",
        f"- 低文本页：{len(low_pages)} 页",
        f"- 知识正文：{type_counts['知识正文']} 个文件",
        f"- 例题与习题：{type_counts['例题与习题']} 个文件",
        f"- 探究实践：{type_counts['探究实践']} 个文件",
        f"- 方法与资料：{type_counts['方法与资料']} 个文件",
        f"- 小结复习：{type_counts['小结复习']} 个文件",
        f"- 附录：{type_counts['附录']} 个文件",
        "",
        "## 按学科",
        "",
    ]
    for subject, items in sorted(by_subject.items()):
        lines.append(f"### {subject}（{len(items)} 本）")
        lines.append("")
        for b in sorted(items, key=lambda x: x["book"]):
            lines.append(f"- [{b['book']}](01-按教材/{subject}/{safe_name(b['book'],80)}/00-目录.md) — {b['pages']} 页")
        lines.append("")

    lines += [
        "## 多维视图",
        "",
        "- `01-按教材/`：书 → 章 → 节 → 六类文件（canonical）",
        "- `02-按内容类型/`：知识正文 / 例题与习题 / 探究实践 / 方法与资料 / 小结复习 / 附录（硬链接）",
        "- `03-按板块/`：每节一个 `00-章节全览.md`，链接回原文",
        "- `99-校验/`：拆分清单、低文本页、报告",
        "",
    ]
    (OUT / "00-总索引.md").write_text("\n".join(lines), encoding="utf-8")

    readme = [
        "# 教材 Markdown 拆分 v1",
        "",
        "这套目录把 33 本高中教材从 PDF 文本层拆成 Markdown，按“教材 → 章 → 节 → 内容类型”四层落盘，供后续模块化处理。",
        "",
        "## 目录结构",
        "",
        "- `01-按教材/<学科>/<书>/<章>/<节>/`：canonical 原文",
        "  - `00-目录.md`：本章节索引，顶部有「栏目定位」「背诵篇目」（语文）入口",
        "  - `00-栏目索引.md`：本书栏目 → 目录页 / 正文首次出现 / 链接，按 `columns.py` 词表登记",
        "  - `01-知识正文.md`：概念、定义、原理、正文叙述",
        "  - `02-例题与习题.md`：例题、练习、习题、复习题、单元任务",
        "  - `03-探究实践.md`：实验、演示、探究、实践、课题研究、模型与调查活动",
        "  - `04-方法与资料.md`：方法导引、资料卡片、科学史话、职业、阅读与思考等",
        "  - `05-小结复习.md`：本章小结、整理与提升、复习提纲",
        "  - `06-附录.md`：附录、词汇表、索引等",
        "- `02-按内容类型/`：同一批文件按六类横向聚合（硬链接，不占额外空间）",
        "- `03-按板块/`：每节一个 `00-章节全览.md`，从板块视角回链六类原文",
        "- `99-校验/拆分清单.csv`：逐节页码与六类是否命中",
        "- `99-校验/低文本页.csv`：疑似图片页/空白页，优先回原 PDF 校对",
        "",
        "## 统计",
        "",
        f"- 教材：{len(books)} 本",
        f"- 章节片段：{len(stats)} 个",
        f"- 低文本页：{len(low_pages)} 页",
        f"- 知识正文：{type_counts['知识正文']} 个",
        f"- 例题与习题：{type_counts['例题与习题']} 个",
        f"- 探究实践：{type_counts['探究实践']} 个",
        f"- 方法与资料：{type_counts['方法与资料']} 个",
        f"- 小结复习：{type_counts['小结复习']} 个",
        f"- 附录：{type_counts['附录']} 个",
        "",
        "## 口径",
        "",
        "- 章节边界来自 PDF 文本层标题行；没有书签目录，所以不是出版社目录的精确复制。",
        "- 六类切分与 `00-栏目索引.md` 只查 `columns.py` 一张栏目词表；没有的书才走默认知识正文。",
        "- 附录按「附录Ⅰ…Ⅵ」逐条独立成章（化学 6 个），不再合并成一个「附录」。",
        "- 数学、物理、化学、生物走坐标级版面重建：分式、根号、上下标转成 LaTeX，插图内的零散标注按图区剔除；图本身不在 Markdown 内，看图回原 PDF。",
        "- 语文 v1 以“单元”为板块，不强行拆课文；避免把诗句/正文误判成课文标题。",
        "- 英语以“单元 + 单元内板块 + WORKBOOK + APPENDICES”为板块。",
        "",
        "## 已知限制",
        "",
        "1. 只抽文本层，不做 OCR；扫描页、图片页会缺失。",
        "2. 公式、表格、装置图、地图必须回原 PDF 校对；插图中的曲线、坐标轴不在正文里。",
        "3. 例题/习题/拓展按标题关键词切分，边界可能混入正文。",
        "4. 语文必修上、物理选择性必修一是混合件，优先校对。",
        "",
        "## 下一步",
        "",
        "1. 先抽查数学必修一、化学必修一、语文必修上三本。",
        "2. 确认章节边界后，把 `01-按教材` 接入 `content/library`。",
        "3. 公式/图块用原 PDF 截图或 OCR 补，不直接信任文本层。",
        "",
    ]
    (OUT / "README.md").write_text("\n".join(readme), encoding="utf-8")

    QA.mkdir(parents=True, exist_ok=True)
    with (QA / "拆分清单.csv").open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(stats[0].keys()) if stats else ["学科"])
        w.writeheader()
        w.writerows(stats)
    with (QA / "低文本页.csv").open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["学科", "教材", "PDF页", "字符数", "备注"])
        w.writeheader()
        w.writerows(low_pages)

    report = [
        "# 拆分报告 v1",
        "",
        f"- 教材：{len(books)} 本",
        f"- 章节片段：{len(stats)} 个",
        f"- 低文本页：{len(low_pages)} 页",
        f"- 知识正文：{type_counts['知识正文']} 个文件",
        f"- 例题与习题：{type_counts['例题与习题']} 个文件",
        f"- 探究实践：{type_counts['探究实践']} 个文件",
        f"- 方法与资料：{type_counts['方法与资料']} 个文件",
        f"- 小结复习：{type_counts['小结复习']} 个文件",
        f"- 附录：{type_counts['附录']} 个文件",
        "",
        "## 生成物",
        "",
        "- `01-按教材/`：canonical 拆分",
        "- `02-按内容类型/`：硬链接视图",
        "- `03-按板块/`：章节索引",
        "- `99-校验/拆分清单.csv`：逐节清单",
        "- `99-校验/低文本页.csv`：疑似图片页",
        "",
        "## 已知局限",
        "",
        "1. 只抽文本层，不做 OCR；扫描页/公式/图会缺失或乱码。",
        "2. 章节边界按标题行检测；页眉重复、跨页标题可能误判。",
        "3. 内容类型按标题关键词切分；“例题/习题/拓展”可能混入正文。",
        "4. 2 本混合教材（语文必修上、物理选择性必修一）需优先人工校对。",
        "",
        "## 建议",
        "",
        "1. 先抽查数学必修一、化学必修一、语文必修上三本。",
        "2. 数学公式、物理图、化学装置图必须回原 PDF 对照。",
        "3. 确认章节边界后，再把 `01-按教材` 接入 `content/library`。",
    ]
    (QA / "拆分报告.md").write_text("\n".join(report), encoding="utf-8")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", nargs="*", default=None, help="只处理文件名包含这些关键词的教材")
    args = ap.parse_args()

    books = parse_books(args.only)
    if not books:
        raise SystemExit("没有找到教材")

    toc_csv = QA / "目录对齐.csv"
    toc_text = toc_csv.read_text(encoding="utf-8-sig") if toc_csv.exists() else ""
    TOC_INDEX = load_toc_index()

    # 只清理本脚本自己的输出，不碰源 PDF
    for d in (CANON, TYPE_DIR, BOARD_DIR, QA):
        if d.exists():
            shutil.rmtree(d)
    for d in (OUT, CANON, TYPE_DIR, BOARD_DIR, QA):
        d.mkdir(parents=True, exist_ok=True)
    if toc_text:
        toc_csv.write_text(toc_text, encoding="utf-8-sig")

    stats: list[dict] = []
    low_pages: list[dict] = []
    for i, book in enumerate(books, start=1):
        print(f"[{i}/{len(books)}] {book['subject']} / {book['book']}")
        data = extract_book(book)
        write_book(data, stats, low_pages, TOC_INDEX)

    build_index(stats, books, low_pages)
    print(f"完成：{len(books)} 本，{len(stats)} 个章节片段，{len(low_pages)} 个低文本页")
    print(f"输出：{OUT}")


if __name__ == "__main__":
    main()


