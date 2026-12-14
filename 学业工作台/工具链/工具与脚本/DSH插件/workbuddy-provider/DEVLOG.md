# 改动记录（本分支）

> 只记**我们这个分支**的改动。上游自己的修复按时间倒序保留在 `CHANGELOG.md`。
> 每条格式：日期 / 版本 / 改了什么 / 为什么 / 验证方式。

## 2026-12-13

### `0.3.3-workbuddy-mvp.1`

| 字段 | 内容 |
|---|---|
| 来源 | 整仓复制 `chengshenyangtai/dsh-workbuddy-trae-qoder-connect` @ `2b4f433f…`（MIT），去掉 `.git` |
| 改动 1 | `package.json` 新增 `engines.dsh: ">=0.2.2-rc.5 <0.3.1"` |
| 原因 1 | 0.2.1-alpha.4 起 `engines.dsh` 优先于 peerDependencies；原项目只写 peer，0.3.0-rc.1 会被门控拒绝 |
| 改动 2 | 新建 `probes/verify-workbuddy-tool-forwarding.mjs`（3 项断言） |
| 原因 2 | 验证「在 DSH 里用平台模型跑 DSH 工具」的协议前提：tools 透传、tool_choice 语义、tool_calls 回流 |
| 验证 2 | `node probes/verify-workbuddy-tool-forwarding.mjs` → 3 通过 / 0 失败（离线、零额度） |
| 改动 3 | `package.json` displayName / description 改为多平台框架表述；探针模型 id 改为 `ANY_MODEL` |
| 原因 3 | 用户明确：目标是多智能体平台统一接入，不绑定 HY4 Flash 或任何具体模型 |
| 改动 4 | 安装到 DSH **web profile**（`dsh plugin --profile web add file:<path>`） |
| 验证 4 | `dsh --profile web --dump-config` 出现插件与 bundle 条目，无 `incompatible-version`；零额度消耗 |
| 改动 5 | 新建 `ATTRIBUTION.md`、`STATUS.md`、`DEVLOG.md` |
| 原因 5 | 用户要求：记录借鉴来源以便将来开源；保留状态与改动记录以辅助后续编程 |

### 同日后续（框架骨架与记录）

| 字段 | 内容 |
|---|---|
| 改动 1 | 新建 `STATUS.md`（两列表格：当前定位 / 已验证 / 未验证 / 下一步 / 禁止事项） |
| 改动 2 | 新建 `DEVLOG.md`（本文件），不覆盖上游 `CHANGELOG.md` |
| 改动 3 | 新建 `lib/adapters/registry.js`：平台描述符 + `validateAdapter` / `validateAll`，声明 `modelIdSource: dynamic-catalog`，禁止写死模型 id |
| 验证 3 | `probes/verify-adapter-registry.mjs` → 4 通过 / 0 失败 |
| 改动 4 | 新建 `scripts/verify-dsh-load.mjs`：调用 `--dump-config` 做零额度装载检查，可用环境变量覆盖路径 |
| 验证 4 | 实跑 → 4 通过 / 0 失败（DSH `0.3.0-rc.1`、web profile、插件在 bundle 链、无 `incompatible-version`） |
| 改动 5 | 参考内部资料 `DSH适配层契约-v0.1.md` 与 `收件箱/20261213-开源复用/报告.md`；在 registry 增加 `CANDIDATE_PLATFORMS` / `validateCandidate`，登记 `dumate`、`codebuddy` 为 `planned` |
| 验证 5 | `verify-adapter-registry` 增至 5 项，实跑 5 通过 / 0 失败；不把未验证能力写进正式适配器表 |
| 改动 6 | `STATUS.md` 增「内部资料参考」「候选平台」两节；`ATTRIBUTION.md` 增「2b 内部资料参考（非开源）」 |
| 改动 7 | 新增 `CANDIDATE-SCREENING.md`：按 C1/C2/C3 重筛原报告 33 项候选；结论 0 项可直接作为平台适配器，6 项未来工具面，3 项线索，24 项排除；不引入代码，`ATTRIBUTION.md` 不变 |
| 改动 8 | 新增 `probes/verify-dsh-runtime-api.mjs`：用 DSH 内置 Node 从 app.asar import 宿主包，核对四个关键导出；6/6 通过 |
| 改动 9 | 新增 `probes/verify-workbuddy-apply.mjs`：桩宿主 + 临时 `DSH_HOME` 沙箱调 `apply()`，不读真实凭据、不发模型请求；5/5 通过（4 adapter / 20 路由 / 0 错误） |
| 依据 | 12-13 20:28 只读核对当时安装包内置 `plugin-compatibility.ts`：`engines.dsh` 单独判定、`includePrerelease: true`；已在 `ATTRIBUTION.md` 登记为只读参考 |
| 版本异常 | 12-14 11:4x 全量复测时，本机注册表 / CLI / 运行中进程一致显示 **0.2.2-rc.5**，与 12-13 的 `0.3.0-rc.1` 口径冲突；未查清切换原因。当前 `engines.dsh` 仍覆盖两者，验证结果只对应本机当前版本 |
| 改动 10 | 新增 `probes/probe-workbuddy-catalog.mjs`（L3）：用真实凭据解封 + 上游只读 `/v3/config` 拉真实模型目录，不打印令牌、不写文件、不调用模型 |
| L3 结果 | 读到 17 个模型；HY4 实际 id=`hy4std`/`hy4flash`/`hy4flash-free`（含免费档），DeepSeek-V4.1-Flash=`deepseek-v4.1-flash` 命中；内置兜底 16 个 id 已过时（仍写 hy4-preview/hy3），需更新 |
| 0.3.0-rc.1 评估 | 官方 release notes 已核对：破坏项集中在 Node/React/agent-loop/声明式 agents/PTC；本插件依赖面为 `llm.registerAdapter` + pi-ai adapter，未命中被移除接口；但无 0.3.0 实机 L5，仍标未验证 |

## 待办（按优先级）

| 字段 | 内容 |
|---|---|
| P0 | 真实宿主 `apply` 阶段加载验证（启动 web profile、不发提问、看日志） |
| P1 | 模型选择器可见性检查（不触发计费） |
| P1 | 按 `lib/adapters/registry.js` 接入第二个平台，先更新 `ATTRIBUTION.md` |
| P2 | 真实上游 function calling 冒烟（需用户明确授权，会消耗额度或免费额度） |
