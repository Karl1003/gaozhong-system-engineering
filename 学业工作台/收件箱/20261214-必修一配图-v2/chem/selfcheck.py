# -*- coding: utf-8 -*-
"""chem 批次自检：SVG 结构、禁标签、外链、体积、manifest 字段与 PNG 预览。"""
import json
import re
import sys
from pathlib import Path

from rdkit import Chem

BASE = Path(__file__).resolve().parent
PREVIEW = BASE / "preview"
LIMIT = 80 * 1024

EXPECTED = [
    "ch-na", "ch-baso4", "ch-hcl", "ch-naoh", "ch-na2co3", "ch-nahco3",
    "ch-na2o2", "ch-cl2", "ch-hclo", "ch-fecl3", "ch-feso4", "ch-feoh2",
    "ch-feoh3", "ch-cuso4", "ch-h2so4", "ch-hno3", "ch-kclo3", "ch-h2o2",
    "ch-al2o3", "ch-fe2o3",
]

FORBIDDEN = ["<image", "<script", "<foreignObject", "@import",
             "xlink:href", "href="]


def check_svg(path, item):
    errors = []
    if not path.exists():
        return ["SVG 缺失"]
    raw = path.read_text(encoding="utf-8")
    size = path.stat().st_size
    if size > LIMIT:
        errors.append(f"体积 {size}B > 80KB")

    m = re.search(r"<svg\b[^>]*>", raw, re.S)
    root = m.group(0) if m else ""
    if 'xmlns="http://www.w3.org/2000/svg"' not in root:
        errors.append("缺 xmlns")
    if 'viewBox="0 0 800 500"' not in root:
        errors.append("viewBox 不对")
    if re.search(r"\bwidth=", root) or re.search(r"\bheight=", root):
        errors.append("根元素残留 width/height")

    for tag in FORBIDDEN:
        if tag in raw:
            errors.append(f"含禁项 {tag}")

    if raw.count("<text") < 2:
        errors.append("<text> 少于 2 处")
    if "<title>" not in raw:
        errors.append("缺 <title>")
    if "<desc>" not in raw:
        errors.append("缺 <desc>")

    smiles = item.get("smiles", "")
    if not smiles:
        errors.append("manifest 缺 smiles")
    elif Chem.MolFromSmiles(smiles) is None:
        errors.append(f"smiles 解析失败: {smiles}")
    if item.get("license") != "自生成(无第三方素材)":
        errors.append("license 字段不符")
    if not item.get("attribution"):
        errors.append("attribution 为空")
    if "RDKit" not in item.get("source", ""):
        errors.append("source 未标 RDKit")

    png = PREVIEW / f"{item['id']}.png"
    if not png.exists() or png.stat().st_size == 0:
        errors.append("PNG 预览缺失或为空")
    return errors


def main():
    manifest_path = BASE / "manifest.json"
    if not manifest_path.exists():
        print("FAIL: manifest.json 缺失")
        sys.exit(1)

    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    if manifest.get("kind") != "chem":
        print("FAIL: manifest kind 不是 chem")
        sys.exit(1)

    items = manifest.get("items", [])
    got_ids = [i["id"] for i in items]
    if sorted(got_ids) != sorted(EXPECTED):
        print(f"FAIL: id 清单不符\n  期望: {EXPECTED}\n  实际: {got_ids}")
        sys.exit(1)

    failures = 0
    total_bytes = 0
    for item in items:
        errs = check_svg(BASE / item["file"], item)
        total_bytes += (BASE / item["file"]).stat().st_size
        if errs:
            failures += 1
            print(f"FAIL {item['id']}: " + "; ".join(errs))
        else:
            print(f"PASS {item['id']} ({item['file']}, "
                  f"{(BASE / item['file']).stat().st_size}B)")

    print("-" * 48)
    print(f"items: {len(items)}  FAIL: {failures}  SVG 总字节: {total_bytes}")
    if failures:
        sys.exit(1)
    print("SELFCHECK OK")


if __name__ == "__main__":
    main()
