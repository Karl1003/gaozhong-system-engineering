#!/usr/bin/env python3
"""P-209 v44 D4 外部独立复核（Python jsonschema，draft 2020-12）。

用法:
  python meta_check_jsonschema.py <report_out.json> <v2_schema.json> <v2_instance.json> \
      <exam_schema.json> <v39_instance.json> <v40_instance.json>

只做只读校验，不修改任何输入。报告 JSON 写到第一个参数。
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VENDOR = ROOT / "vendor" / "py"
if VENDOR.exists():
    sys.path.insert(0, str(VENDOR))

import jsonschema  # noqa: E402
from jsonschema import Draft202012Validator  # noqa: E402


def load_json(path: str):
    with open(path, "r", encoding="utf-8") as fh:
        return json.load(fh)


def error_brief(err, limit=20):
    return {
        "keyword": err.validator,
        "schemaPath": list(err.absolute_schema_path),
        "instancePath": list(err.absolute_path),
        "message": err.message,
    }


def meta_check(schema):
    errors = []
    try:
        Draft202012Validator.check_schema(schema)
    except jsonschema.SchemaError as exc:
        errors.append({
            "keyword": "meta-schema",
            "schemaPath": list(exc.absolute_schema_path),
            "instancePath": [],
            "message": exc.message,
        })
    return {"valid": not errors, "errorCount": len(errors), "errors": errors[:50]}


def instance_check(schema, instance):
    validator = Draft202012Validator(schema)
    errors = sorted(validator.iter_errors(instance), key=lambda e: list(e.absolute_path))
    return {
        "valid": not errors,
        "errorCount": len(errors),
        "errors": [error_brief(e) for e in errors[:50]],
    }


def main(argv):
    report_out, v2_schema_p, v2_inst_p, exam_schema_p, v39_p, v40_p = argv[1:7]

    v2_schema = load_json(v2_schema_p)
    v2_instance = load_json(v2_inst_p)
    exam_schema = load_json(exam_schema_p)
    v39 = load_json(v39_p)
    v40 = load_json(v40_p)

    report = {
        "validator": "python-jsonschema",
        "jsonschemaVersion": jsonschema.__version__,
        "draft": "2020-12",
        "checks": {
            "v2SchemaMeta": meta_check(v2_schema),
            "v2InstanceV37": instance_check(v2_schema, v2_instance),
            "examSchemaMeta": meta_check(exam_schema),
            "v39ExamInstance": instance_check(exam_schema, v39),
            "v40ExamInstance": instance_check(exam_schema, v40),
        },
    }
    report["overallPass"] = all(c["valid"] for c in report["checks"].values())

    out = Path(report_out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({
        "overallPass": report["overallPass"],
        "v2Meta": report["checks"]["v2SchemaMeta"]["valid"],
        "v37": report["checks"]["v2InstanceV37"]["valid"],
        "examMeta": report["checks"]["examSchemaMeta"]["valid"],
        "v39": report["checks"]["v39ExamInstance"]["valid"],
        "v40": report["checks"]["v40ExamInstance"]["valid"],
    }, ensure_ascii=False))
    return 0 if report["overallPass"] else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
