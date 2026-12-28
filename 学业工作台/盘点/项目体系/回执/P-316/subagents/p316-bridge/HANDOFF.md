# HANDOFF · p316-bridge → P-316 主对话

- 产物：`回执/P-316/subagents/p316-bridge/findings.md`（已回读核对）
- 结论：工程联动可判定到代码层（实验目录深链 `full-lab-bridge.js:99`、`wb-open-tool` L113-117 仅嵌入态发消息）；安全三项（PPE `full-lab.js:43-49/112-118/873`、危废 L375-429、引导任务 L510-550）均可判定；常量单一源在位 `full-lab-physics.js:3`（g 9.8→fmtG 显示 9.80、hcEVnm 1240）；`LabConst.get` 门面**待建**；第一人称站点 chem6+bio6+phy7=**19**（`full-lab-fp-data.js:26-31/46-51/66-72`）。
- 待修/待核（不阻断本棒）：① `wb-open-tool` 父壳监听与 `工具链/巧传成范/site/index.html` 路径未核（owner P-303）；② 实验目录 `#exp-<id>` 页面级锚点未实测（owner P-303）；③ `full-lab-fp-stations.js:9,12` 缺省回退硬编码 9.8/1240，单一源有退化风险；④ v2 三科 15 分区（`full-lab-data.js:12/175/277`）与 fp 站点 `zone` 映射待逐条核（owner P-316）；⑤ 各科引导任务定义条数未读。
- 未做：回归脚本（归 run-fulllab-regression 子任务）；未改任何产品文件与常量。
