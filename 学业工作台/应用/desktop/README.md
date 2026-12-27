# 守中致通 · Windows 桌面版

Electron 薄壳，不重写现有页面：开发态直接加载工程内唯一产品源 `学业工作台/应用`；发布时安装包内置由同一应用源构建的网页版工作台内容（`resources/web`），用户电脑无需原工程目录即可独立运行。网页版与桌面版共用一套源码，版本号以 `应用/VERSION` 为准。

## 组成

| 文件 | 作用 |
| --- | --- |
| `main.js` | 主进程：单实例、固定 8772 本地静态服务、窗口状态、托盘、关闭到托盘、旧数据迁移、备份/恢复、开机自启、系统通知与到期复习提醒、全局快捷键 `Ctrl+Alt+S`、后台播放（`backgroundThrottling: false`）与托盘/媒体键音乐控制；6.1 起补关于对话框、版本构建号、更新说明、`F11`／`Ctrl + +/-/0`／`Ctrl+R`、托盘软件子菜单、设置内重启／退出／诊断日志（数据目录 `logs/desktop.log`）；朗读功能已于 2026-12-27 下掉（`msedge-tts` 与 `desktop:tts` IPC 已移除，不再联网合成语音） |
| `preload.js` | contextBridge 暴露 `window.WBDesktop`（通知/备份/恢复/信息/声音状态上报/关于/更新说明/日志/诊断/重启/退出等） |
| `更新说明.md` | 随安装包内置的本版更新说明，关于对话框与设置页读取；不联网拉取 |

> 软件设置不另开窗口：统一并入工作台「设置 → 通用」页的「桌面软件」区，沿用通用页同一套分组、行与开关控件。托盘「软件设置…」直接打开该页。

## 运行方式与数据

- **数据目录**：优先 D 盘 `Data\ShouzhongZhitong`（代码内不含盘符字面量，由 `pathForDrive('D')` 组装；无 D 盘回退系统 appData）。
- **旧数据迁移**：首次启动从旧 Edge 应用窗口配置目录（与 8772 同 origin `http://127.0.0.1:8772`）复制 `Local Storage` 与 `IndexedDB` 到数据目录，删除复制出的 `LOCK`，写 `legacy-migration.json`；已迁移有标记，不重复覆盖。
- **单源页面**：开发态取 `desktop/..`；打包后优先取安装包内置的 `process.resourcesPath/web`（由 `scripts/build-desktop.ps1` 从 `网页版/workbench` 复制并去掉网站专用总站返回条），不再依赖用户电脑上的 `E:\高中系统工程` 等工程路径；可用环境变量 `SZT_APP_ROOT` 覆盖。
- **端口**：固定 8772 以保住旧数据 origin；被旧版 Python 静态服务或其它程序占用时提示先退出占用程序。
- **后台播放**：窗口最小化、失焦、被其他窗口遮挡或关闭收进托盘时，背景音乐保持播放；`backgroundThrottling: false` 保证后台切歌与淡入淡出定时器不被节流。系统托盘「背景音乐」子菜单与键盘媒体键（播放/暂停、上一首、下一首）可控制当前 BGM，并同步显示当前曲目；系统媒体会话（MediaSession）同时提供标题与播放状态。
- **后台行为**：关闭主窗口默认最小化到托盘（可在「设置 → 通用 → 桌面软件」关闭为直接退出）；开机自启注册到当前用户 Run 键并带 `--hidden` 启动到托盘；全局快捷键 `Ctrl+Alt+S` 呼出/收起；托盘菜单可打开今日学习、学情与指标报告（直接展开指标报告）、软件设置（打开「设置 → 通用」并定位到桌面软件区）、软件子菜单（重新加载／重启／关于／打开数据目录）或退出。
- **标准快捷键**：`F11` 全屏／退出全屏；`Ctrl + +`、`Ctrl + -`、`Ctrl + 0` 缩放与重置；`Ctrl + R` 重新加载界面；不开放开发者调试入口。
- **诊断日志**：启动、版本、本地端口失败、渲染进程异常退出、手动重载／重启／缩放等写入 `<数据目录>/logs/desktop.log`，超过 1MB 轮转为 `desktop.log.1`；设置页可打开日志目录或复制诊断信息，不联网上传。
- **通知**：托盘提示与到期复习提醒；后台且非聚焦时每 5 分钟检查 `WB.LS.query.dueQueue({})`，同一天同数量只提醒一次，点击打开 `#progress`。

## 构建与安装

在 `学业工作台/应用` 下：

```powershell
pwsh -NoProfile -File scripts\build-desktop.ps1 -SkipInstall    # 先重建网页版，再生成含内置页面的安装包到 %TEMP%\shouzhong-desktop-dist
```

- 脚本先校验 `desktop/package.json` 版本与 `VERSION` 语义版本一致；缺依赖时按镜像安装 Electron；缺 NSIS/签名/7zip 工具包时从 npmmirror 镜像补齐到当前用户 electron-builder 缓存；使用 `electronDist` 指向本地 `node_modules/electron/dist`，不重复下载 Electron。
- 脚本默认先调用 `build-web.ps1`（不带上线交接/出包参数），再从 `网页版/workbench` 复制到 `desktop/build/web-runtime`（去掉总站返回条与网页下载入口指向），由 electron-builder 作为 `extraResources` 打进安装包的 `resources/web`；打包后断言 `win-unpacked/resources/web` 含 `index.html`、`VERSION`、`src/app.js`、`src/data.js`。可加 `-SkipWebBuild` 跳过重建、复用现有 `网页版`。
- 构建完成后安装包同时归档到 `学业工作台/发布/桌面安装包/守中致通-<语义版本>-setup.exe`，并再次运行 `build-web.ps1` 把安装包复制到 `网页版/download/`，供网页端「安装软件」入口下载；未加 `-SkipWebBuild` 时网页版与安装包始终同版本。
- 构建脚本只产出安装包并归档，**不自动安装、不出上线包、不部署**。

静默安装到 D 盘（示例）：

```powershell
Start-Process "E:\高中系统工程\学业工作台\发布\桌面安装包\守中致通-6.0.1-setup.exe" -ArgumentList '/S','/D=D:\Apps\守中致通' -Wait
```

安装后生成桌面快捷方式、开始菜单快捷方式与当前用户卸载项（`Uninstall 守中致通.exe`）。

## 验证口径

- 安装版以 `--remote-debugging-port=<port>` 启动后，检查 `http://127.0.0.1:8772/` 页面标题、`WBDesktop.info()`（`webRoot` 应为安装目录下 `resources\web`、版本、数据目录、迁移 copied）、`localStorage.length`、设置「通用 → 桌面软件」控件与调用 `WBDesktop.quit()` 后释放 8772。
- 修改 `main.js` 后先 `node --check main.js`；发布前在 `应用` 跑 `build-all.ps1 -VerifyIdempotent` 与 `check-all.ps1`，末行 FAIL 0。
- 后台播放验证：以 `SZT_APP_ROOT=应用目录`、`SZT_DATA_DIR=临时数据目录` 启动开发态 Electron，调用 `WBDesktop.soundCommand('play')` 后把窗口 `hide()`，再读取 `WBSound.state()`：`playing` 应为 true、`hidden` 为 true、`bgmTrack` 不应为空；连续两次采样播放进度应前进。
- 未自动化项：原生保存/打开对话框（备份/恢复需真实点击选择路径）、托盘图标鼠标点击与系统通知弹窗的真实桌面交互。