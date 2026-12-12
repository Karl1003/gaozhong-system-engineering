# -*- coding: utf-8 -*-
"""六科栏目词表单一源：栏目写法 → 类别。目录与正文分流都查这里。"""

TYPES = {
    "knowledge": "知识正文",
    "exercise": "例题与习题",
    "inquiry": "探究实践",
    "resource": "方法与资料",
    "summary": "小结复习",
    "appendix": "附录",
}

COLUMNS = {
    "数学": [
        ("阅读与思考", "resource"),
        ("文献阅读与数学写作", "resource"),
        ("文献阅读", "resource"),
        ("探究与发现", "inquiry"),
        ("信息技术应用", "inquiry"),
        ("数学建模", "inquiry"),
        ("小结", "summary"),
        ("本章知识结构", "summary"),
        ("复习参考题", "exercise"),
        ("复习题", "exercise"),
        ("练习", "exercise"),
        ("习题", "exercise"),
        ("中英文索引", "appendix"),
        ("词汇索引", "appendix"),
        ("索引", "appendix"),
    ],
    "物理": [
        ("问题", "resource"),
        ("思考与讨论", "resource"),
        ("科学漫步", "resource"),
        ("STSE", "resource"),
        ("拓展学习", "resource"),
        ("实验", "inquiry"),
        ("演示", "inquiry"),
        ("做一做", "inquiry"),
        ("课题研究", "inquiry"),
        ("学生实验", "inquiry"),
        ("练习与应用", "exercise"),
        ("复习与提高", "exercise"),
        ("章小结", "summary"),
        ("小结", "summary"),
        ("索引", "appendix"),
    ],
    "化学": [
        ("方法导引", "resource"),
        ("思考与讨论", "resource"),
        ("科学史话", "resource"),
        ("资料卡片", "resource"),
        ("化学与职业", "resource"),
        ("科学·技术·社会", "resource"),
        ("科学技术社会", "resource"),
        ("信息搜索", "resource"),
        ("实验活动", "inquiry"),
        ("探究", "inquiry"),
        ("研究与实践", "inquiry"),
        ("实验", "inquiry"),
        ("整理与提升", "summary"),
        ("复习与提高", "exercise"),
        ("练习与应用", "exercise"),
        ("习题", "exercise"),
        ("附录", "appendix"),
        ("元素周期表", "appendix"),
        ("中英名称对照", "appendix"),
    ],
    "生物": [
        ("探究・实践", "inquiry"),
        ("探究·实践", "inquiry"),
        ("探究与实践", "inquiry"),
        ("思考・讨论", "resource"),
        ("思考·讨论", "resource"),
        ("资料分析", "resource"),
        ("生物科技进展", "resource"),
        ("生物科学史话", "resource"),
        ("与生物学有关的职业", "resource"),
        ("科学・技术・社会", "resource"),
        ("科学·技术·社会", "resource"),
        ("练习与应用", "exercise"),
        ("章末练习", "exercise"),
        ("本章小结", "summary"),
        ("小结", "summary"),
        ("附录", "appendix"),
    ],
    "英语": [
        ("Listening and Speaking", "knowledge"),
        ("Reading and Thinking", "knowledge"),
        ("Discovering Useful Structures", "knowledge"),
        ("Reading for Writing", "knowledge"),
        ("Pronunciation", "knowledge"),
        ("Project", "inquiry"),
        ("Video Time", "resource"),
        ("Workbook", "exercise"),
        ("Assessing Your Progress", "exercise"),
        ("Words and Expressions", "appendix"),
        ("Vocabulary", "appendix"),
        ("Appendices", "appendix"),
        ("Irregular Verbs", "appendix"),
    ],
    "语文": [
        ("单元导语", "knowledge"),
        ("单元学习任务", "exercise"),
        ("学习活动", "inquiry"),
        ("古诗词诵读", "knowledge"),
        ("词语积累与词语解释", "resource"),
        ("整本书阅读", "resource"),
        ("附录", "appendix"),
        ("后记", "appendix"),
    ],
}


def classify(subject: str, title: str) -> tuple[str, str]:
    t = title.replace(" ", "").replace("　", "")
    for word, typ in COLUMNS.get(subject, []):
        if word.replace(" ", "") in t:
            return typ, word
    return "knowledge", ""


def classify_prefix(subject: str, line: str) -> tuple[str, str]:
    t = line.strip().replace(" ", "").replace("　", "")
    for word, typ in COLUMNS.get(subject, []):
        w = word.replace(" ", "")
        if w and w != "索引" and t.startswith(w):
            return typ, word
    return "knowledge", ""


def words_of(subject: str) -> list[tuple[str, str]]:
    return list(COLUMNS.get(subject, []))


def as_regex(subject: str) -> str:
    words = [w for w, _ in COLUMNS.get(subject, [])]
    words.sort(key=len, reverse=True)
    return "|".join(words)
