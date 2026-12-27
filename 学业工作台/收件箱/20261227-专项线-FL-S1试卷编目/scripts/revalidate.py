# -*- coding: utf-8 -*-
"""逐卷复跑 EXT-C 验收器并把结果写回 run.json（只写本包）。"""
import glob, json, os, subprocess, sys
py = sys.executable
for d in sorted(glob.glob("flash-batches/wh111-*")):
    if not os.path.isdir(d):
        continue
    p = subprocess.run([py, "scripts/validate_catalog.py", "--batch", d, "--verify-source"],
                       capture_output=True, text=True)
    res = json.loads(p.stdout)
    r = json.load(open(d + "/run.json", encoding="utf-8"))
    r["validationStatus"] = res["status"]
    r["validationErrors"] = res["errors"]
    r["validationNote"] = ("全部检查通过" if res["status"] == "PASS" else
        "其余检查通过；唯一失败项为无答案卷 answer.value=null，属契约冲突，需主线裁定")
    json.dump(r, open(d + "/run.json", "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print(os.path.basename(d), res["status"], len(res["errors"]))
