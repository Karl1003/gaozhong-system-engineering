# -*- coding: utf-8 -*-
"""生成 wh111-g1s-2024-2025-lx-yy 的 spec（67 题）。

数据来源（均已核对）：
- 试题 10 页扫描：页 1（1—6）、2（7—20）、3（21—23 A）、4（24—27 B）、5（28—31 C）、
  6（32—35 D）、7（36—40 七选五）、8（41—55 完形）、9（56—65 语法＋66 应用文）、10（67 读后续写）
- 答案 5 页文字层：听力 1—20、阅读 21—40、完形 41—55、语法 56—65、写作 66/67 范文
用法：python scripts/gen_spec_yy_lx2024.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "flash-batches" / "_specs" / "wh111-g1s-2024-2025-lx-yy.json"

LISTEN = ["C", "A", "B", "B", "C", "A", "A", "B", "C", "C",
          "A", "B", "A", "A", "B", "C", "A", "C", "B", "C"]
READ = {"A": ("BAC", 3), "B": ("BBCD", 4), "C": ("CADB", 5), "D": ("ADBC", 6)}
SEVEN = ("CABFE", 7)
CLOZE = ("BACCCAABBDDDABC", 8)  # 41-45 BACCC / 46-50 AABBD / 51-55 DDABC
GRAM = [("a", 9), ("dates", 9), ("specifically", 9), ("based", 9), ("increasing", 9),
        ("Despite", 9), ("but", 9), ("requirements", 9), ("allowing", 9), ("which", 9)]

items = []


def add(no, page, kind, score, tags, answer, subparts=None, issue=None, stem="not_transcribed"):
    it = {"questionNo": no, "pdfPage": page, "kind": kind, "score": score,
          "locator": "题%d" % no, "topicTags": tags, "stemStatus": stem,
          "answer": {"value": answer, "pdfPage": 11, "basis": "embedded_reference",
                     "independentReview": False}}
    if subparts:
        it["subparts"] = subparts
    if issue:
        it["issues"] = [issue]
    items.append(it)


for i, a in enumerate(LISTEN, start=1):
    page = 1 if i <= 6 else 2
    tag = ["听力理解", "短对话"] if i <= 5 else ["听力理解", "长对话或独白"]
    add(i, page, "single_choice", 1.5, tag, a,
        issue={"code": "audio_material_missing", "pdfPage": page,
               "detail": "听力题干为音频材料，本 PDF 无音频、题干未转写；答案取自答案页 1—20 答案行",
               "severity": "medium"} if i == 1 else None)

for letter, (ans, page) in READ.items():
    for k, a in enumerate(ans):
        no = 21 + sum(len(READ[x][0]) for x in "ABCD"[:list("ABCD").index(letter)]) + k
        add(no, page, "single_choice", 2.5, ["阅读理解", "%s篇" % letter], a)

for k, a in enumerate(SEVEN[0]):
    add(36 + k, SEVEN[1], "single_choice", 2.5, ["七选五", "语篇衔接"], a)

for k, a in enumerate(CLOZE[0]):
    add(41 + k, CLOZE[1], "single_choice", 1.0, ["完形填空", "词汇辨析"], a)

for k, (a, page) in enumerate(GRAM):
    add(56 + k, page, "fill_blank", 1.5, ["语法填空", "词形变化"], a)

add(66, 9, "solution", 15, ["写作", "应用文", "演讲稿"],
    "参考范文见答案页 Possible version（Dear fellow students,…），要点：①保护文化遗产的意义；②如何保护文化遗产的建议；词数 80 左右。",
    subparts=["演讲稿"], stem="not_transcribed")
add(67, 10, "solution", 25, ["写作", "读后续写"],
    "参考范文见答案页；两段开头语为「Mike raised his head and found the other runners running at full speed.」「Full of happiness, Mike went home hurriedly.」，续写词数 150 左右。",
    subparts=["Paragraph 1", "Paragraph 2"], stem="not_transcribed")

spec = {
    "paperId": "wh111-g1s-2024-2025-lx-yy",
    "title": "武汉市部分重点中学2024—2025学年度上学期期末联考高一英语试卷",
    "subjectCode": "YY",
    "academicYear": "2024-2025",
    "region": "武汉市（部分重点中学联考）",
    "source": {
        "site": "武汉教育资源网（wh111.com）",
        "pageUrl": "https://www.wh111.com/yingyu/jingxuanshiti/gaozhongyingyu/gaoyiyingyuqimo/2025-01-17/77800.html",
        "rightsNote": "本地个人学习编目；可下载≠可再发布，公开传播与再授权范围待核",
        "files": [
            {"role": "questions", "relativePath": "数据收集/题库与真题/题库/真题卷库/期末-2026-高一上/英语/2024-2025_武汉六校_英语_试题.pdf"},
            {"role": "answers", "relativePath": "数据收集/题库与真题/题库/真题卷库/期末-2026-高一上/英语/2024-2025_武汉六校_英语_答案.pdf"},
        ],
    },
    "exam": {"date": "2025-01-16", "dateStatus": "seen", "durationMin": 120,
             "durationStatus": "seen", "totalScore": 150,
             "scoreBasis": "卷面第1页「本试卷共10页，满分150分。考试用时120分钟」；听力30＋阅读50＋语言运用30＋写作40＝150",
             "timeText": "考试时间：2025年1月16日下午14:00—16:00"},
    "pages": {"questionPages": [1, 10], "answerPages": [11, 15],
              "pageLabel": "高一英语试卷 第N页(共10页)；参考答案 第N页(共5页)",
              "pageNumberBasis": "combined_index_two_files（试题PDF第1—10页记1—10，答案PDF第1—5页记11—15）"},
    "structure": [
        {"section": "第一部分（一）", "kind": "single_choice", "questionNos": [1, 5], "scoreEach": 1.5, "subtotal": 7.5, "basis": "卷面第1页（第一节 5小题 每小题1.5分）"},
        {"section": "第一部分（二）", "kind": "single_choice", "questionNos": [6, 20], "scoreEach": 1.5, "subtotal": 22.5, "basis": "卷面第1—2页（第二节 15小题 每小题1.5分）"},
        {"section": "第二部分（一）", "kind": "single_choice", "questionNos": [21, 35], "scoreEach": 2.5, "subtotal": 37.5, "basis": "卷面第3—6页（第一节 15小题 每小题2.5分）"},
        {"section": "第二部分（二）", "kind": "single_choice", "questionNos": [36, 40], "scoreEach": 2.5, "subtotal": 12.5, "basis": "卷面第7页（第二节 5小题 每小题2.5分）"},
        {"section": "第三部分（一）", "kind": "single_choice", "questionNos": [41, 55], "scoreEach": 1, "subtotal": 15, "basis": "卷面第8页（第一节 15小题 每小题1分）"},
        {"section": "第三部分（二）", "kind": "fill_blank", "questionNos": [56, 65], "scoreEach": 1.5, "subtotal": 15, "basis": "卷面第9页（第二节 10小题 每小题1.5分）"},
        {"section": "第四部分（一）", "kind": "solution", "questionNos": [66, 66], "subtotal": 15, "basis": "卷面第9页（应用文 满分15分）"},
        {"section": "第四部分（二）", "kind": "solution", "questionNos": [67, 67], "subtotal": 25, "basis": "卷面第10页（读后续写 满分25分）"},
    ],
    "method": "local_render_visual_catalog_v1",
    "catalogStatus": "visual_indexed",
    "catalogNotes": "试题 10 页为扫描页（文本层 117 字符/页），本机 PyMuPDF 100dpi 渲染后逐页核对部分与题号分布；答案 5 页有文字层，答案值取自文本层；听力 20 题有答案但无音频、题干未转写，已显式记录；未做 OCR、未联网。",
    "textLayerPages": [11, 12, 13, 14, 15],
    "localRenderedPages": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    "issues": [
        {"code": "audio_material_missing", "pdfPage": 1, "questionNo": None,
         "detail": "听力 20 题（1—20）题干为音频材料，本目录无音频文件，题干未转写；答案来自答案页 1—20 答案行，不能据此判断「已听懂」", "severity": "medium"},
        {"code": "writing_answer_is_model", "pdfPage": 13, "questionNo": 66,
         "detail": "66/67 答案页给的是 Possible version 范文，不是评分细则；本批只记范文指针与要点，未代写", "severity": "low"},
    ],
    "items": items,
}

OUT.parent.mkdir(parents=True, exist_ok=True)
json.dump(spec, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print("items", len(items), "score", sum(i["score"] for i in items))
