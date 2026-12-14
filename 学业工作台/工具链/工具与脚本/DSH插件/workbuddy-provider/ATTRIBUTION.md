# 开源借鉴与署名记录

> 本文件记录本项目**实际复制、派生或参考**的开源项目。将来若对外开源，本文件必须与代码一同发布，并保留各上游的 `LICENSE` / `NOTICE`。
>
> 记录原则：能查到提交号就写提交号；只看了资料没复制源码的，写明「仅调研」，不冒充借鉴。

## 0. 项目定位（长期）

最终目标是做一个 **DSH 的统一模型提供方（provider）框架**：在 DSH 里调用多个智能体平台/订阅渠道的模型，积分按各平台自身账户结算，而工具定义与执行仍走 DSH 原生链路。

- **不是** Agent 编排插件，也暂不做子代理/A2A/IM 入口。
- **不绑定具体模型**：模型目录由各平台适配器动态发现；HY4 Flash 只是当前验证用的一个样例模型 id，不是目标边界。
- 当前阶段为 WorkBuddy MVP；后续按统一适配器接口 `listModels / chat / credits / checkin` 扩展其他平台。

## 1. 已复制 / 派生的源码

| 上游项目 | 作者 / 组织 | 许可 | 精确版本 | 借鉴形态 | 具体内容 | 本项目改动 |
|---|---|---|---|---|---|---|
| `chengshenyangtai/dsh-workbuddy-trae-qoder-connect` | @chengshenyangtai | MIT | commit `2b4f433f005b4622303b8539c1b2800e3a2fa56d`（2026-10-21） | **整仓复制派生** | `lib/**`（provider 注册、WorkBuddy/Trae/Qoder 三渠道协议翻译、本地回环 shim、配对修复）、`scripts/**`、`cordis.patch.yml`、`probes/**`、`docs/**`、`package.json`、`LICENSE`、`NOTICE` | `package.json`：version → `0.3.3-workbuddy-mvp.1`，新增 `engines.dsh: ">=0.2.2-rc.5 <0.3.1"`，displayName/description 改为多平台框架表述；新增 `probes/verify-workbuddy-tool-forwarding.mjs` |
| `yembors64632/dsh-connect` | @yembors64632 | MIT | PR #3 基线（上游 NOTICE 记载，未独立核对提交号） | **间接上游（经上一项 NOTICE 声明）** | 四插件合并为单一 connect 插件的架构、`dsh-connect` 运行时插件 id 与面板路由约定 | 本项目未直接复制该仓库；因派生链要求在此登记并保留致谢 |

**许可义务**：以上均为 MIT。已保留上游 `LICENSE`（纯 MIT 模板）与 `NOTICE`；本项目不主张对原始代码的独家权利。后续若在 `LICENSE` 与 `Permission is hereby granted ...` 之间插入额外段落，会导致机器许可证检测失败（上游已踩过），致谢一律写在本文件。

## 2. 仅参考设计 / 接口结论（未复制源码）

| 项目 | 许可 | 参考内容 | 是否复制代码 |
|---|---|---|---|
| `dingminhua/dsh-connect-workbuddy` | MIT | WorkBuddy 连接插件的形态（本机登录态接入、只读额度、模型管理）；其 peer 声明 `>=0.1.7-rc.1 <0.3.0-0` 会排除 0.3.0-rc.1，促成我们改用 `engines.dsh` | 否（仓库克隆失败，仅读公开页面/README） |
| `XDTrees/dsh-xdpool` | MIT | `engines.dsh` 优先于 peerDependencies 的门控规则；多账号池 / 76 家聚合 / 本地 OpenAI 网关的架构；pi-ai 代际对齐坑 | 否（仓库克隆失败，仅读公开页面/README） |
| `shkzhang/dsh-together` | MIT | 多引擎统一选择器与同对话接力的产品形态；确认「统一调用」不等于「统一 provider」 | 否 |
| `HanphoneJan/dsh-a2a` | MIT | A2A 1.0.1 双向协议、harness 版本耦合面清单（peer / 构建布局 / manifest / 运行时 API / 事件流） | 否（后续若引入其代码须另行登记） |
| `shaokeyibb/dsh-plugin-product-subagents` | MIT | 外部 Agent CLI / ACP 作为子代理的形态；确认与本项目目标不同，暂不采用 | 否 |
| `keli-wen/cospan` | MIT | 跨 harness 异步编排 / 工作流层；确认与本项目目标不同，暂不采用 | 否 |
| `xmanrui/dsh-im` | 未核实 | IM 入口统一；仅作为生态调研，不采用 | 否 |

## 2b. 内部资料参考（非开源，不进入开源署名）

| 资料 | 借用了什么 | 是否复制代码 |
|---|---|---|
| `E:/高中系统工程/学业工作台/规划/DSH适配层契约-v0.1.md` | 「能力注册表 + 契约测试」「稳定 ID 不随插件内部路径变」「插件不得成为第二份事实」三条纪律；映射到 `lib/adapters/registry.js` | 否 |
| `E:/高中系统工程/学业工作台/收件箱/20261213-开源复用/报告.md` | 候选平台线索：百度搭子 = opencode 内核 + 本地千帆代理 + `dumate-opencode.exe run`；WorkBuddy 模型经 CC Switch/Wetokens | 否（只登记为 `planned`） |
| DSH 0.3.0-rc.1 内置源码（`D:\Deepseek Harness\resources\app.asar`，只读检查） | `plugin-compatibility.ts` 确认 `engines.dsh` 优先与预发布参与匹配；宿主包导出由探针直接 import 核验 | 否（只读，未复制进本仓库） |

## 3. 本项目自行编写的部分

- `probes/verify-workbuddy-tool-forwarding.mjs`：离线断言 `tools` 原样转发、`tool_choice:none` 才移除工具定义、上游 `tool_calls` 流原样透传。本机 3 通过 / 0 失败。
- `package.json` 中的 `engines.dsh` 兼容声明与版本 bump。
- 本文件。

## 4. 开源发布前检查清单

- [ ] 保留上游 `LICENSE` 与 `NOTICE`，不在 LICENSE 正文中追加致谢段落。
- [ ] 在 README 末尾链接本文件。
- [ ] 若后续引入新的第三方源码（哪怕只复制一个函数），先在本文件登记：作者、仓库、许可、提交号、复制的文件、改动内容。
- [ ] 若引入非 MIT 许可代码，先确认条款兼容再合并，不得默认按 MIT 处理。
- [ ] 发布前用 `dsh plugin --profile <profile> add file:<path>` 做一次干净安装验证，并记录版本号与验证过的 DSH 版本。
- [ ] 不宣称与腾讯、WorkBuddy、DeepSeek 有官方关联或背书。
