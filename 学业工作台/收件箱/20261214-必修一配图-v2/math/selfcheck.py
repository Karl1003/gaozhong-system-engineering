import json
import os
import re
import sys

BASE = os.path.dirname(os.path.abspath(__file__))

IDS = [
    "sx-set", "sx-func", "sx-domain", "sx-mono", "sx-parity",
    "sx-exp", "sx-log", "sx-power", "sx-zero", "sx-trig-def",
    "sx-trig-id", "sx-trig-graph", "sx-trig-transform", "sx-seq",
    "sx-deriv", "sx-conic",
]

LIMIT_BYTES = 80 * 1024
failures = []
report = []

for id_ in IDS:
    svg_path = os.path.join(BASE, f"{id_}.svg")
    png_path = os.path.join(BASE, "preview", f"{id_}.png")
    if not os.path.exists(svg_path):
        failures.append(f"{id_}: SVG 不存在")
        continue
    if not os.path.exists(png_path):
        failures.append(f"{id_}: PNG 预览不存在")

    text = open(svg_path, encoding="utf-8").read()
    root = re.search(r"<svg\b[^>]*>", text)
    if not root:
        failures.append(f"{id_}: 未找到 SVG 根元素")
        continue
    root_tag = root.group(0)
    body = re.sub(r'\sxmlns="[^"]*"', "", root_tag)

    plain = re.sub(r'\sxmlns(:\w+)?="[^"]*"', "", text)
    checks = [
        ("根元素含 xmlns", 'xmlns="http://www.w3.org/2000/svg"' in root_tag),
        ("viewBox 为 0 0 800 500", 'viewBox="0 0 800 500"' in root_tag),
        ("根元素无 width/height", not re.search(r'\s(?:width|height)="', body)),
        ("无 <image>/<script>/<foreignObject>",
         not re.search(r"<image|<script|<foreignObject", text)),
        ("无 http 外链", not re.search(r'href="https?://|xlink:href="https?://', plain)),
        ("单文件 ≤80KB", os.path.getsize(svg_path) <= LIMIT_BYTES),
        ("<text> 数 ≥2", len(re.findall(r"<text", text)) >= 2),
        ("含 <title>", "<title>" in text),
        ("含 <desc>", "<desc>" in text),
    ]
    for name, ok in checks:
        if not ok:
            failures.append(f"{id_}: {name}")
    report.append((id_, os.path.getsize(svg_path), len(re.findall(r"<text", text))))

manifest_path = os.path.join(BASE, "manifest.json")
if not os.path.exists(manifest_path):
    failures.append("manifest.json 不存在")
else:
    manifest = json.load(open(manifest_path, encoding="utf-8"))
    items = manifest.get("items", [])
    if len(items) != 16:
        failures.append(f"manifest 条目数为 {len(items)}，应为 16")
    manifest_ids = [item.get("id") for item in items]
    if sorted(manifest_ids) != sorted(IDS):
        failures.append("manifest id 与 16 张清单不一致")
    for item in items:
        if not item.get("license") or not item.get("attribution"):
            failures.append(f"{item.get('id')}: license/attribution 为空")

print("=== math selfcheck ===")
for id_, size, n_text in report:
    print(f"{id_}: svg={size}B text={n_text}")

if failures:
    print("\nFAIL:")
    for f in failures:
        print(" - " + f)
    sys.exit(1)

print("\nPASS: 16 张 SVG 全部合规，manifest 一致。")
sys.exit(0)
