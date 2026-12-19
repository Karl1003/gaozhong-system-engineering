# Office 路由与插件分工模式（WorkBuddy 借鉴）

来源：`数据收集\平台资源库\_架构模板库\02-技能模板\workbuddy-skill-template\workbuddy-office-routing\SKILL.md`、`03-插件模板\workbuddy-plugin-samples\{workbuddy-docx,sheetagent,pptx,xmind}`。
用途：写“文档处理/教材处理/表格处理”类项目技能或工作流时，借用它的路由与分工方式；**不照搬腾讯文档 editor_sdk、WorkBuddy 插件路径与默认输出规则**。

## 1. 可借用的四条做法

1. **先门禁路由，再进入子技能**：总入口只判断“文件类型 + 任务性质（读/写/新建/编辑）”，把原始请求和材料路径交给唯一 owner，不自己预解析、不并行试多个技能。
2. **按文件类型分 owner**：
   - Word（doc/docx/wps）→ 文档技能；
   - 表格（xls/xlsx/csv/tsv）→ 表格技能；
   - 演示（ppt/pptx）→ 演示技能；
   - PDF 阅读 → PDF 技能；PDF 生成/编辑若平台不支持则明确告知，不硬用浏览器打印或私装转换器绕。
3. **只读与写入分开**：只读摘要/问答不强制走“编辑/生成”重流程；新建与编辑已有文件分开处理，编辑已有文件沿原 owner 继续，不中途换实现。
4. **插件内按职责分文件**：`plugin.json` 只声明 `skills` / `agents` / `hooks` / `mcpServers`；技能写流程，子智能体写专门角色，钩子写执行前后的检查，不把全部提示词堆进一个 SKILL.md。

## 2. 本工程落地方式

- 项目技能 `description` 先写“何时触发 + 交给谁”，正文只写本技能自己的验收与边界；大流程（如“教材入库”“报告生成”“工作台改版”）在 `config/workflows.json` 或总入口技能里路由，不建多个都能处理同一任务的平级技能。
- 文档/表格/演示任务优先走当前平台已装的 `word` / `sheet` / `ppt` / `pdf` 技能或项目既有脚本；项目自研技能只做教材符号、配图、台账、工作台专属处理。平台技能不在时，在预设里标“需本地替换”，不假装可用。
- 读、写分权：只读审计脚本（如 `textbook-symbols\scripts\ocr_audit.py`）不改原件；写入动作先产出待复核件或收件箱 manifest，由主线接入。
- 子角色用“一个任务一个 owner”：例如 `workbuddy-docx` 内部再分 doc-writer/doc-formatter/doc-converter，但入口仍只有一个；本工程对应为工作流入口 → 单个负责人/子智能体，不并发抢写同一文件。
- 不照搬：WorkBuddy 的 `workbuddy-local-office-edit` 回退链、`file_id` 编辑器池、`editor_sdk` 的 `mind_*` 调用、文本交付默认 DOCX。本工程交付格式按用户当轮要求与平台文档规则走（例如在线文档默认飞书/豆包文档）。

## 3. 自检（新增或改技能时）

- [ ] 从 description 能唯一判断何时触发、转给哪个 owner？
- [ ] 是否存在两个技能都声称处理同一文件类型/同一任务？有则合并或降为子参考。
- [ ] 只读任务是否被误要求走写入/生成流程？写入前是否有确认或收件箱隔离？
- [ ] 平台专有依赖（MCP/editor_sdk/云文档 API）是否已标“需替换/跳过”？
- [ ] 跑 `node 本地AGENTS\.skills\skill-packager\scripts\pack-skills.mjs --validate` 是否 PASS？