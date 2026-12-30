# 守中致通 · 学业工作台（工作台子站）

- 版本：6.2.1-M5D181
- 入口：`index.html`
- 返回总站：`../index.html`
- 结构：解行相应（学什么）· 巧传成范（怎么做）· 法依程式（怎么建）
- 本目录由同一套源与总站一起生成；可以整体随总站部署在 `/workbench/`，也可以把本目录全部文件单独上传到独立子域名。
- `manifest.webmanifest` + `sw.js` 提供 PWA 安装与离线壳；Service Worker 作用域仅限本目录（`/workbench/`），不会接管总站或实验室子站。
- 三位以副本形式放在 `zones/` 下；`zones/lab/` 为工作台内嵌实验台副本，独立实验室入口在 `../lab/`。
- 体检点：`runtime/health.js` 为准；`runtime/health.json` 为兼容别名。
- 旧根地址过渡页由总站目录生成并统一指向本目录；全局校验见总站根目录 `SHA256SUMS.txt`。