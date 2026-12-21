# 知识板块文件说明

- 本目录一板块一 JSON；`board.template` 是**卡片版式/渲染模板**（`concept / reading / method / problem / writing / experiment`），不是内容类型全集。
- `template=experiment` 只说明该板块用实验型卡片版式；目前化学 `HX-B07` 是实验型概念卡板，**不代表实验内容都在这里**。
- 实验内容入口在应用层，不在本目录：
  - 学科页「实验卡」视图数据：`应用/data/labs.js`（必修一实验卡）；
  - 「实验室与模型」工具区：`应用/zones/lab/`（实验目录、交互实验台、模型演示；实时清单看 `lab-manifest.js`）。
- 判断实验内容规模或找实验数据时，先看上述两处，不要按本目录 `template=experiment` 的板块数量估算。