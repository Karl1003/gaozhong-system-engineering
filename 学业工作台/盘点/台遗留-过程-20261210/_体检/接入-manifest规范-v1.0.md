# 摄取批次 manifest 规范 v1.0

适用：目录投放（接入方式 A）。文件名固定 `_manifest.json`，放在批次目录根。

~~~json
{
  "manifestVersion": "1.0",
  "batchId": "IN-20261124-001",
  "submittedAt": "2026-11-24T21:10:00+08:00",
  "intent": "review|index-only|promote",
  "files": [
    { "rel": "物理/课标实验目录.pdf", "subject": "物理", "title": "…", "claim": {"url":"…","org":"…","checkedAt":"…"}, "rights": {"license":"public"}, "targetHint": {"tai":"experiment","dataKey":"physicsMust"}, "tags": ["必做实验"] }
  ]
}
~~~

规则：files[] 之外的文件标 X01 只读不转；claim/rights/targetHint 缺省按方案 §2.2 降级。
