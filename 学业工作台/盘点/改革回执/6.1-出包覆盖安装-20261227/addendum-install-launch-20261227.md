# 安装版真实启动观测（2026-12-27 17:21，只读补记）

- 观测方式：只读查看 `D:\Data\ShouzhongZhitong\logs\desktop.log`、`window-state.json` 与进程列表，未启动/关闭安装版、未改写用户数据。
- `logs/desktop.log` 全文仅 1 行：`[2026-12-27T08:56:48.286Z] [INFO] start version=6.1.0-M5D179 packaged=true webRoot=D:\Apps\守中致通\resources\web`（无 ERROR）。
- 安装版进程（PID 206180／218536／202312）自 16:56:48 起运行；`window-state.json` 于 17:20:31 更新（x=80, y=26, 1440×900）。
- 数据目录文件数 681、38,866,921 字节；较 `post-install.json` 的 564 文件增加来自 Chromium 启动后写入缓存/索引（Cache／Code Cache／GrShaderCache／IndexedDB／WebStorage 等），目录与用户数据未被清空或删除。
- 口径：这只能说明已安装的 6.1.0-M5D179 可在本机真实数据目录正常启动并持续运行；**不构成确认五步第 5 步（真实次日看到变化）的证据**，也不替代验收线只读复核。