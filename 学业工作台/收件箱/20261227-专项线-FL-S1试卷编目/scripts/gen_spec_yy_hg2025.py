# -*- coding: utf-8 -*-
"""生成 wh111-g1s-2025-2026-hg-yy 的 spec（67 题）。

数据来源（均已核对）：
- 试题 10 页扫描：p1（1—6）、p2（7—20）、p3（21—23 A）、p4（24—27 B）、p5（28—31 C）、
  p6（32—35 D）、p7（36—40 七选五）、p8（41—51 完形）、p9（52—55 完形续＋56—65 语法＋66 应用文）、
  p10（67 读后续写）
- 答案 7 页文字层：听力答案＋听力原文、阅读/完形/语法答案、应用文与读后续写范文
用法：python scripts/gen_spec_yy_hg2025.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "flash-batches" / "_specs" / "wh111-g1s-2025-2026-hg-yy.json"

LISTEN = list("CAABB" "CACBC" "AABBA" "CCBCA")
READ = {"A": ("BCA", 3), "B": ("CABC", 4), "C": ("CDCB", 5), "D": ("ACBD", 6)}
SEVEN = ("CGEBD", 7)
CLOZE = list("BCADA" "CBADC" "DABDA")
CLOZE_PAGE = {41: 8, 42: 8, 43: 8, 44: 8, 45: 8, 46: 8, 47: 8, 48: 8, 49: 8, 50: 8, 51: 8,
              52: 9, 53: 9, 54: 9, 55: 9}
GRAM = ["an", "travelers", "placed", "for", "that/which",
        "comfortable", "curiously", "influences", "adaptation", "carrying"]

items = []


def add(no, page, kind, score, tags, answer, subparts=None, issue=None):
    it = {"questionNo": no, "pdfPage": page, "kind": kind, "score": score,
          "locator": "题%d" % no, "topicTags": tags, "stemStatus": "not_transcribed",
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
               "detail": "听力题干为音频材料，本目录无音频、题干未转写；答案取自答案页 1—20 答案行，听力原文见答案页第16—17页",
               "severity": "medium"} if i == 1 else None)

offset = 0
for letter in "ABCD":
    ans, page = READ[letter]
    for k, a in enumerate(ans):
        add(21 + offset + k, page, "single_choice", 2.5, ["阅读理解", "%s篇" % letter], a)
    offset += len(ans)

for k, a in enumerate(SEVEN[0]):
    add(36 + k, SEVEN[1], "single_choice", 2.5, ["七选五", "语篇衔接"], a)

for k, a in enumerate(CLOZE):
    no = 41 + k
    add(no, CLOZE_PAGE[no], "single_choice", 1.0, ["完形填空", "词汇辨析"], a)

for k, a in enumerate(GRAM):
    add(56 + k, 9, "fill_blank", 1.5, ["语法填空", "词形变化"], a)

add(66, 9, "solution", 15, ["写作", "应用文", "英文报道"],
    "参考范文见答案页（From Wasteland to Plantation）；要点：①改造过程；②同学表现与收获；③你的感想；词数 80 左右。",
    subparts=["英文报道"])
add(67, 10, "solution", 25, ["写作", "读后续写"],
    "参考范文见答案页；两段开头语为「I stood at the front, hands a little shaky, regretting what I had said.」「I walked to Mark's desk and knelt down, looking him in the eyes.」，续写词数 150 左右。",
    subparts=["Paragraph 1", "Paragraph 2"])

spec = {
    "paperId": "wh111-g1s-2025-2026-hg-yy",
    "title": "2025年秋季高一年级期末考试英语（黄冈市）",
    "subjectCode": "YY",
    "academicYear": "2025-2026",
    "region": "黄冈市",
    "source": {
        "site": "武汉教育资源网（wh111.com）",
        "pageUrl": "https://www.wh111.com/yingyu/jingxuanshiti/gaozhongyingyu/gaoyiyingyuqimo/2026-02-04/84522.html",
        "rightsNote": "本地个人学习编目；可下载≠可再发布，公开传播与再授权范围待核",
        "files": [
            {"role": "questions+answers", "relativePath": "数据收集/题库与真题/题库/真题卷库/期末-2026-高一上/英语/2025-2026_黄冈市_英语_试题+答案.pdf"},
        ],
    },
    "exam": {"date": None, "dateStatus": "not_seen", "durationMin": 120,
             "durationStatus": "seen", "totalScore": 150,
             "scoreBasis": "卷面第1页「本试卷共10页。全卷满分150分。考试用时120分钟」；听力30＋阅读50＋语言运用30＋写作40＝150"},
    "pages": {"questionPages": [1, 10], "answerPages": [11, 17],
              "pageLabel": "高一英语试卷 第N页(共10页)；参考答案无统一页脚",
              "pageNumberBasis": "pdf_page（试题 1—10、答案 11—17）"},
    "structure": [
        {"section": "第一部分（一）", "kind": "single_choice", "questionNos": [1, 5], "scoreEach": 1.5, "subtotal": 7.5, "basis": "卷面第1页（第一节 5小题 每小题1.5分）"},
        {"section": "第一部分（二）", "kind": "single_choice", "questionNos": [6, 20], "scoreEach": 1.5, "subtotal": 22.5, "basis": "卷面第1—2页（第二节 15小题 每小题1.5分）"},
        {"section": "第二部分（一）", "kind": "single_choice", "questionNos": [21, 35], "scoreEach": 2.5, "subtotal": 37.5, "basis": "卷面第3—6页（第一节 15小题 每小题2.5分）"},
        {"section": "第二部分（二）", "kind": "single_choice", "questionNos": [36, 40], "scoreEach": 2.5, "subtotal": 12.5, "basis": "卷面第7页（第二节 5小题 每小题2.5分）"},
        {"section": "第三部分（一）", "kind": "single_choice", "questionNos": [41, 55], "scoreEach": 1, "subtotal": 15, "basis": "卷面第8—9页（第一节 15小题 每小题1分）"},
        {"section": "第三部分（二）", "kind": "fill_blank", "questionNos": [56, 65], "scoreEach": 1.5, "subtotal": 15, "basis": "卷面第9页（第二节 10小题 每小题1.5分）"},
        {"section": "第四部分（一）", "kind": "solution", "questionNos": [66, 66], "subtotal": 15, "basis": "卷面第9页（应用文 满分15分）"},
        {"section": "第四部分（二）", "kind": "solution", "questionNos": [67, 67], "subtotal": 25, "basis": "卷面第10页（读后续写 满分25分）"},
    ],
    "method": "local_render_visual_catalog_v1",
    "catalogStatus": "visual_indexed",
    "catalogNotes": "试题 10 页为扫描页（文本层 0 字符），本机 PyMuPDF 90dpi 渲染后逐页核对部分与题号分布；答案 7 页有文字层（含听力原文），答案值取自文本层；听力题干未转写；未做 OCR、未联网。",
    "textLayerPages": [11, 12, 13, 14, 15, 16, 17],
    "localRenderedPages": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    "issues": [
        {"code": "audio_material_missing", "pdfPage": 1, "questionNo": None,
         "detail": "听力 20 题题干为音频材料，本目录无音频文件，题干未转写；答案取自答案页，听力原文在答案页第16—17页（可作听读材料，但不是题干）", "severity": "medium"},
        {"code": "writing_answer_is_model", "pdfPage": 13, "questionNo": 66,
         "detail": "66/67 答案页给的是参考范文，不是评分细则；本批只记范文指针与要点，未代写", "severity": "low"},
    ],
    "items": items,
}

OUT.parent.mkdir(parents=True, exist_ok=True)
json.dump(spec, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print("items", len(items), "score", sum(i["score"] for i in items))
