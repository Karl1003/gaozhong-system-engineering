# 知识库影子页（全量 43 板块）

- 打开：`应用/shadow/index.html`（双击即可；无 fetch、无 CDN、无外部依赖）
- 数据：`content/knowledge/boards/*.json`
- 范围：43 个板块（概念 / 方法 / 题型 / 阅读 / 写作 / 实验 + 语言条目）
- 对照报告：`content/reports/m2-shadow-parity.json`

## 已证明

- 43 个板块共 1891 张卡可从源仓单板块 JSON 直接渲染。
- 源仓卡与旧数据逐卡一致：changed 30 / missing 0 / extra 0。
- 每张卡保留 `id / c / disp_name / ex / gsrc / base / prov`，并显示来源与内容债标记。

## 未证明

- 未做旧页面 DOM 的像素级/文本级对比；只核对了源数据。
- 未逐条核对 340 张主题卡和 28 道主观题的内容正确性。
- 未切换生产入口；`学业知识库.html` 仍是生产页。

## 重新生成

```powershell
node content/scripts/render-shadow.mjs
```

生成后看 `content/reports/m2-shadow-parity.json` 的 `totals.pass`。
