from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
EXAM = ROOT / "content" / "exam"
QUIZ = ROOT / "content" / "knowledge" / "quiz.json"
SUBJECTS = ROOT / "content" / "indexes" / "subject-index.v1.json"

SKILL_ID = re.compile(r"^K-SK-(YW|SX|YY|WL|HX|SW)-\d{4}$")
PATH_ID = re.compile(r"^K-PATH-(YW|SX|YY|WL|HX|SW)-\d{4}$")
INTENT_ID = re.compile(r"^X-INTENT-[A-Z0-9-]+$")
BOARD_ID = re.compile(r"^(YW|SX|YY|WL|HX|SW)-B\d{2}$")
SUBJECT = {"YW", "SX", "YY", "WL", "HX", "SW"}
STATUS = {"example", "stub", "drafted", "verified", "deprecated"}


def load(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def strings(value, minimum=1):
    return isinstance(value, list) and len(value) >= minimum and all(
        isinstance(item, str) and item.strip() for item in value
    )


def check_skill(record, boards, questions, skills):
    errors = []
    if record.get("schemaVersion") != "exam-chain/v1":
        errors.append("schemaVersion 应为 exam-chain/v1")
    if record.get("kind") != "skill":
        errors.append("kind 应为 skill")
    if not SKILL_ID.match(str(record.get("skillId", ""))):
        errors.append("skillId 格式不符")
    if record.get("subject") not in SUBJECT:
        errors.append("subject 不在六学科内")
    if record.get("skillType") not in {"thinking", "method"}:
        errors.append("skillType 应为 thinking 或 method")
    if not strings(record.get("preconditions")):
        errors.append("preconditions 至少一条")
    if not isinstance(record.get("goal"), str) or len(record["goal"].strip()) < 4:
        errors.append("goal 缺失或过短")
    if not strings(record.get("steps"), 2):
        errors.append("steps 至少两步")
    if not strings(record.get("failureModes")):
        errors.append("failureModes 至少一条")
    if not isinstance(record.get("examples"), list):
        errors.append("examples 应为数组")
    else:
        for example in record["examples"]:
            question = example.get("questionId") if isinstance(example, dict) else None
            if question not in questions:
                errors.append(f"examples 指向不存在的题 {question}")
    for board in record.get("boardRefs", []):
        if board not in boards:
            errors.append(f"boardRefs 指向不存在的板块 {board}")
    if record.get("status") not in STATUS:
        errors.append("status 不在枚举内")
    if not isinstance(record.get("version"), int):
        errors.append("version 应为整数")
    return errors


def check_path(record, boards, skills):
    errors = []
    if record.get("schemaVersion") != "exam-chain/v1":
        errors.append("schemaVersion 应为 exam-chain/v1")
    if record.get("kind") != "path":
        errors.append("kind 应为 path")
    if not PATH_ID.match(str(record.get("pathId", ""))):
        errors.append("pathId 格式不符")
    if record.get("subject") not in SUBJECT:
        errors.append("subject 不在六学科内")
    if not isinstance(record.get("questionType"), str) or not record["questionType"].strip():
        errors.append("questionType 缺失")
    steps = record.get("skills")
    if not isinstance(steps, list) or not steps:
        errors.append("skills 至少一步")
    else:
        for step in steps:
            if not isinstance(step, dict):
                errors.append("skills 步骤应为对象")
                continue
            if not isinstance(step.get("order"), int):
                errors.append("步骤 order 应为整数")
            if step.get("skillRef") not in skills:
                errors.append(f"skillRef 指向不存在的技能 {step.get('skillRef')}")
            if not step.get("input") or not step.get("output"):
                errors.append("步骤 input/output 缺失")
    for board in record.get("boardRefs", []):
        if board not in boards:
            errors.append(f"boardRefs 指向不存在的板块 {board}")
    if record.get("status") not in STATUS:
        errors.append("status 不在枚举内")
    return errors


def check_intent(record, questions, skills):
    errors = []
    if record.get("schemaVersion") != "exam-chain/v1":
        errors.append("schemaVersion 应为 exam-chain/v1")
    if record.get("kind") != "intent":
        errors.append("kind 应为 intent")
    if not INTENT_ID.match(str(record.get("intentId", ""))):
        errors.append("intentId 格式不符")
    if record.get("questionId") not in questions:
        errors.append(f"questionId 指向不存在的题 {record.get('questionId')}")
    if not strings(record.get("testedSkills")):
        errors.append("testedSkills 至少一项")
    else:
        for skill in record["testedSkills"]:
            if skill not in skills:
                errors.append(f"testedSkills 指向不存在的技能 {skill}")
    if not strings(record.get("traps")):
        errors.append("traps 至少一条")
    if record.get("difficulty") not in {"易", "中", "难"}:
        errors.append("difficulty 应为 易/中/难")
    if record.get("status") not in STATUS:
        errors.append("status 不在枚举内")
    return errors


def main() -> int:
    questions = {item.get("no") for item in load(QUIZ)["questions"]}
    boards = {
        board["id"]
        for subject in load(SUBJECTS)["subjects"]
        for board in subject["boards"]
    }
    skills = {path.stem for path in (EXAM / "skills").glob("*.json")}
    paths = {path.stem for path in (EXAM / "paths").glob("*.json")}
    intents = list((EXAM / "intents").glob("*.json"))

    failures = []
    counts = {"skills": 0, "paths": 0, "intents": 0}
    for path in sorted((EXAM / "skills").glob("*.json")):
        record = load(path)
        counts["skills"] += 1
        for error in check_skill(record, boards, questions, skills):
            failures.append(f"{path.name}: {error}")
    for path in sorted((EXAM / "paths").glob("*.json")):
        record = load(path)
        counts["paths"] += 1
        for error in check_path(record, boards, skills):
            failures.append(f"{path.name}: {error}")
    for path in sorted(intents):
        record = load(path)
        counts["intents"] += 1
        for error in check_intent(record, questions, skills):
            failures.append(f"{path.name}: {error}")

    print(f"技能 {counts['skills']} / 路径 {counts['paths']} / 思路 {counts['intents']}")
    for failure in failures:
        print(f"  - {failure}")
    print("通过" if not failures else f"未过 {len(failures)} 项")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
