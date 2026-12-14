# 双版本部署与验证说明（涿郡刘伯）

用途：在装有 DSH `0.2.3-alpha.4` 与 `0.3.0-rc.1` 的设备上验证本插件。
原则：**全程零额度**。只安装、只 `--dump-config`、只读目录；不发任何模型调用。

## 一、准备

1. 把 `workbuddy-provider` 目录放到目标机任意稳定路径，例如
   `D:\DSH插件\workbuddy-provider`。
2. 确认 Node ≥22.19（本机实测 v22.23.4 可用；0.3.0 官方要求更高，用 DSH 自带 Node 更稳）。
3. 确认 pnpm 可用；若不在 PATH：
   `corepack enable --install-directory <某个目录>`，并把该目录加入本次会话的 PATH。

## 二、两版各装一次（分别用不同 profile，互不干扰）

```bat
REM 0.2.3-alpha.4：装进 web023 profile
dsh plugin --profile web023 add "file:D:/DSH插件/workbuddy-provider"

REM 0.3.0-rc.1：装进 web030 profile
dsh plugin --profile web030 add "file:D:/DSH插件/workbuddy-provider"
```

把 `dsh` 换成对应版本的 CLI 调用方式即可；两版不要混用同一个 profile。

## 三、零额度验证（每个版本各跑一次）

```bat
REM A. 装载与门控：应全 PASS，且显示对应版本号
set DSH_EXE=<该版 DeepSeek Harness.exe 完整路径>
set DSH_BIN=<该版 app.asar 内 dsh/lib/bin.js 完整路径>
set DSH_PROFILE=web023
node scripts/verify-dsh-load.mjs

REM B. 宿主 API 导出：应 6/6
set DSH_ASAR=<该版 app.asar 完整路径>
node probes/verify-dsh-runtime-api.mjs

REM C. 沙箱 apply：应 5/5，不读真实凭据
node probes/verify-workbuddy-apply.mjs

REM D. 工具透传：应 3/3
node probes/verify-workbuddy-tool-forwarding.mjs
```

关注点：0.3.0-rc.1 上若 B 失败，说明宿主包导出发生变化，是真正的兼容性断点；
若只有 C 失败，说明 React 19 / 面板注入层需要适配。

## 四、L3 真实目录（可选，只读零额度）

```bat
node probes/probe-workbuddy-catalog.mjs
```

脚本自动探测 Electron 与凭据路径；若探测失败，显式设置：
`WORKBUDDY_ELECTRON_BIN` 与 `WORKBUDDY_AUTH_FILE`。
令牌不打印、不写文件，只读上游 `/v3/config`。

## 五、禁止事项

- 不启动任何会话、不发送任何提问或模型请求。
- 不把两版插件装进同一个 profile；不覆盖 desktop profile。
- 结果为 WARN/FAIL 时如实记录，不重试绕过。
