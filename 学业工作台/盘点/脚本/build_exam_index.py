from __future__ import annotations

import json
import sys
from collections import Counter
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
EXAM = ROOT / "content" / "exam"
OUT = ROOT / "content" / "indexes" / "exam-chain.v1.json"


def load(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def main() -> int:
    skills = [load(path) for path in sorted((EXAM / "skills").glob("*.json"))]
    paths = [load(path) for path in sorted((EXAM / "paths").glob("*.json"))]
    intents = [load(path) for path in sorted((EXAM / "intents").glob("*.json"))]

    subject_counter = Counter()
    for record in skills + paths:
        subject_counter[record.get("subject")] += 1

    payload = {
        "schema": "exam-chain-index/v1",
        "generatedAt": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "source": {
            "skills": "content/exam/skills/*.json",
            "paths": "content/exam/paths/*.json",
            "intents": "content/exam/intents/*.json",
            "schema": "content/schemas/exam-chain.schema.json",
        },
        "stats": {
            "skills": len(skills),
            "paths": len(paths),
            "intents": len(intents),
            "questionsWithIntent": len({item.get("questionId") for item in intents}),
            "bySubject": dict(subject_counter),
        },
        "skills": [
            {
                "skillId": item["skillId"],
                "title": item["title"],
                "subject": item["subject"],
                "skillType": item["skillType"],
                "status": item["status"],
                "boardRefs": item.get("boardRefs", []),
                "route": f"workbench://skill/{item['skillId']}",
                "href": f"#/skill/{item['skillId']}",
            }
            for item in skills
        ],
        "paths": [
            {
                "pathId": item["pathId"],
                "title": item["title"],
                "subject": item["subject"],
                "questionType": item["questionType"],
                "skillRefs": [step["skillRef"] for step in item["skills"]],
                "status": item["status"],
                "route": f"workbench://path/{item['pathId']}",
                "href": f"#/path/{item['pathId']}",
            }
            for item in paths
        ],
        "intents": [
            {
                "intentId": item["intentId"],
                "questionId": item["questionId"],
                "testedSkills": item["testedSkills"],
                "difficulty": item["difficulty"],
                "dim": item.get("dim", ""),
                "status": item["status"],
                "route": f"workbench://question/{item['questionId']}",
                "href": f"#/question/{item['questionId']}",
            }
            for item in intents
        ],
    }

    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    stats = payload["stats"]
    print(
        f"技能 {stats['skills']} / 路径 {stats['paths']} / 思路 {stats['intents']} / "
        f"有思路的题 {stats['questionsWithIntent']}"
    )
    print(f"写 {OUT}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
