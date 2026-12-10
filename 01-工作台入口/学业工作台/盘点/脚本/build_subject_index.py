from __future__ import annotations

import json
import sys
from collections import Counter, OrderedDict
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CARDS = ROOT / "content" / "knowledge" / "card-index.json"
QUIZ = ROOT / "content" / "knowledge" / "quiz.json"
OUT = ROOT / "content" / "indexes" / "subject-index.v1.json"

SUBJECTS = [
    ("YW", "语文"),
    ("SX", "数学"),
    ("YY", "英语"),
    ("WL", "物理"),
    ("HX", "化学"),
    ("SW", "生物"),
]

PREFIX = {"YW": "语文", "SX": "数学", "YY": "英语", "WL": "物理", "HX": "化学", "SW": "生物"}
BY_NAME = {name: code for code, name in SUBJECTS}
VIEW_BOARD_PREFIX = "★"


def load(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def question_subject(question: dict) -> str | None:
    declared = question.get("s")
    if declared in BY_NAME:
        return BY_NAME[declared]
    parts = str(question.get("no", "")).split("-")
    if len(parts) > 1 and parts[1] in PREFIX:
        return parts[1]
    return None


def main() -> int:
    cards = load(CARDS)["cards"]
    questions = load(QUIZ)["questions"]

    subjects = OrderedDict()
    for code, name in SUBJECTS:
        subjects[code] = {
            "code": code,
            "name": name,
            "order": len(subjects) + 1,
            "cards": 0,
            "unassignedCards": 0,
            "questions": 0,
            "questionsWithBoard": 0,
            "boards": OrderedDict(),
        }

    for card in cards:
        subject = BY_NAME.get(card.get("subject"))
        if not subject:
            continue
        subjects[subject]["cards"] += 1
        board = card.get("board") or ""
        if not board or board.startswith(VIEW_BOARD_PREFIX):
            subjects[subject]["unassignedCards"] += 1
            continue
        entry = subjects[subject]["boards"].setdefault(
            board, {"id": card.get("bid") or "", "name": board, "cards": 0, "questions": 0}
        )
        if not entry["id"] and card.get("bid"):
            entry["id"] = card["bid"]
        entry["cards"] += 1

    without_board = 0
    for question in questions:
        subject = question_subject(question)
        if not subject:
            continue
        subjects[subject]["questions"] += 1
        board = question.get("bn") or ""
        if board and board in subjects[subject]["boards"]:
            subjects[subject]["questionsWithBoard"] += 1
            subjects[subject]["boards"][board]["questions"] += 1
        else:
            without_board += 1

    payload_subjects = []
    for subject in subjects.values():
        boards = []
        for index, board in enumerate(subject["boards"].values(), start=1):
            board_id = board["id"] or f"{subject['code']}-B{index:02d}"
            boards.append(
                {
                    "id": board_id,
                    "name": board["name"],
                    "cards": board["cards"],
                    "questions": board["questions"],
                    "route": f"workbench://board/{board_id}",
                    "href": f"#/board/{board_id}",
                }
            )
        payload_subjects.append(
            {
                "code": subject["code"],
                "name": subject["name"],
                "order": subject["order"],
                "route": f"workbench://subject/{subject['code']}",
                "href": f"#/subject/{subject['code']}",
                "cards": subject["cards"],
                "unassignedCards": subject["unassignedCards"],
                "questions": subject["questions"],
                "questionsWithBoard": subject["questionsWithBoard"],
                "boards": boards,
            }
        )

    board_total = sum(len(subject["boards"]) for subject in payload_subjects)
    report = {
        "schema": "subject-index/v1",
        "generatedAt": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "source": {
            "cards": "content/knowledge/card-index.json",
            "questions": "content/knowledge/quiz.json",
        },
        "rule": "学科为一级，板块为二级；题目先归学科，板块待补；八台是内容类型视图，不是目录层级。",
        "stats": {
            "subjects": len(payload_subjects),
            "boards": board_total,
            "cards": sum(subject["cards"] for subject in payload_subjects),
            "unassignedCards": sum(subject["unassignedCards"] for subject in payload_subjects),
            "questions": sum(subject["questions"] for subject in payload_subjects),
            "questionsWithBoard": sum(subject["questionsWithBoard"] for subject in payload_subjects),
            "questionsWithoutBoard": without_board,
        },
        "subjects": payload_subjects,
    }

    OUT.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    stats = report["stats"]
    print(f"学科 {stats['subjects']} / 板块 {stats['boards']} / 卡 {stats['cards']} / 题 {stats['questions']}")
    print(f"题目有板块 {stats['questionsWithBoard']}，待补 {stats['questionsWithoutBoard']}")
    for subject in payload_subjects:
        print(
            f"  {subject['name']}: 卡 {subject['cards']}（未归板块 {subject['unassignedCards']}）"
            f" 板块 {len(subject['boards'])} 题 {subject['questions']}（有板块 {subject['questionsWithBoard']}）"
        )
    print(f"写 {OUT}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
