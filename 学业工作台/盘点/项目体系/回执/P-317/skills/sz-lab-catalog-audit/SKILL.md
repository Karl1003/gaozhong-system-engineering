---
name: sz-lab-catalog-audit
description: 实验目录与外部拓展（P-317）首棒盘点：核 103 实验卡三处计数、科目×配套覆盖矩阵、WeduLab 46 卡映射与 26 官网直达的 link-only 合规、双向联动静态死链，并跑离线外链巡检 dry-run。用于目录核验/覆盖统计/外链合规/失效巡检；触发词：实验目录、103 卡、覆盖矩阵、WeduLab、外链巡检、lab catalog audit。
---

# sz-lab-catalog-audit

- 项目号：P-317 外部拓展与实验目录（P-310 实验室 → P-317）｜成熟度：**草稿**（首棒产出，未验收）
- 何时用：核目录计数与覆盖、查 WeduLab 合规、跑外链巡检（离线 dry-run）、查目录↔实验室联动死链
- 输入：`应用/zones/lab/experiments-data.js`（`LAB_CATALOG` + `LAB_EXTERNAL`）、`catalog.js`、`plugin.json`（`externalResources` / `hashRoutes['实验目录.html']`）、`实验目录.html`、`演示总台.html`、`lab-tools.js`
- 输出：`回执/P-317/subagents/p317-audit/audit.md`、`check-external-links.draft.mjs`

## 工作流步骤

1. 解析 `LAB_CATALOG`：核 `labs.length` = 103 = `bySubject` 合计 = `byBook` 合计；id 无重复。
2. 覆盖矩阵：按科目统计 `visual.type`（exam/demo/bench/model/reaction/compare）、`href`、`labNote`、`related`；**数字如实，0 写 0**。
3. WeduLab：`LAB_EXTERNAL` 键数（46）全部命中 catalog；总台 `#external-wedulab` 26 条（物 6/化 8/生 8/数 4）；`plugin.json externalResources` 逐字段（`mode=link-only`、`mirrorAllowed=false`、`embedAllowed=false`）；查 `应用/zones/lab/` 无 wedu 命名资源文件。
4. 双向联动：`catalog.js` `#exp-` 前缀解析、`lab-tools.js visualHref` 支持类型、`应用/data/labs.js` bridge；静态死链按目标文件存在性判。
5. 巡检：`node check-external-links.draft.mjs --dry-run`（离线，只列清单与待检数，不联网）。
6. 写回执 + 更新 `状态/P-317.json`。

## 自动化命令

```powershell
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-317\subagents\p317-audit\check-external-links.draft.mjs" --dry-run
node "E:\高中系统工程\学业工作台\盘点\项目体系\relay-dispatch.mjs" --check
```

## 数据反馈字段

成功/失败｜labs.length（应 103）｜LAB_EXTERNAL 键数（应 46）｜总台/目录链接数（应 26/26）｜dry-run 待检数（28）｜静态死链数（应 0）｜卡点（联网/浏览器）｜耗时｜下一步

## 来源借鉴与许可

- `sourceRefs: []`；WeduLab 仅 link-only（许可 `https://wedulab.com/LICENSE.txt`，作者 WY），不镜像、不内嵌、不复制。

## 常见坑

- `experiments-data.js` 有两个赋值，不能整文件 JSON.parse。
- 「目录 103 张」≠「103 个交互台」：覆盖矩阵要写清 exam 80 / demo 8 / bench 11 / model 2 / reaction 1 / compare 1。
- 6 条仅官网无卡映射（gas/immune/geo/conic/func/construct）、2 条仅卡映射（sulfur/stem）是映射缺口，不要补成覆盖。
- 联网 HEAD 需网络授权，本机未跑；`--dry-run` 未检 ≠ 链接有效。
