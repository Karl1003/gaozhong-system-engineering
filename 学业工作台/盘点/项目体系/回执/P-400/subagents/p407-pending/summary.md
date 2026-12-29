# summary · p407-pending（P-407 待核项收口 · 2026-12-29）

> 父项目：P-400 法依程式 ｜ 子智能体：p407-pending ｜ 性质：只读收口，未下载/未安装/未改产品·content·法·状态
> 写权范围：`学业工作台/盘点/项目体系/回执/P-400/subagents/p407-pending/`（仅三件）
> 逐条收口表见 `待核收口.md`；交接见 `HANDOFF.md`。

## 一、一句话结论

6 项待核里 **3 项已核**（ts-fsrs Node 要求与本机版本、EduGraph 许可边界、试用是否需授权）、**1 项部分已核**（MarkItDown README 范围已核，Azure 合规/驻留/单价待核）、**1 项仍待核**（EduGraph tarball 本地重算，受不下载约束未做）、**1 项维持原建议去向**。

## 二、逐项结论速览

| 编号 | 待核项 | 原状态 | 本轮（2026-12-29） | 结论 |
|---|---|---|---|---|
| T-01 | ts-fsrs Node ≥24 与本机 Node | 要求已核；本机版本未核 | `node -v` = v24.15.0（托管）；`D:\Tools\nodejs\node.exe` = v26.13.0；根无 package.json/.nvmrc | **已核（满足 ≥24.0.0）**；未安装，不宣称跑通 |
| T-02 | EduGraph tarball SHA-256 本地重算 | 值已核；重算待核 | 重读 `.sha256`（90 B）仍为 `8775f24a…5fbd`；只读 tarball 元数据（14,849,864 B），未取包体；本机无该文件 | **待核**（未下载、未重算） |
| T-03 | EduGraph 数据 CC BY-SA 4.0 / 代码 Apache-2.0 边界 | 已核（V-01） | 重读 `LICENSE-DATA`（20,138 B，CC BY-SA 4.0 全文，含 Sui Generis）与 12-28 一致 | **已核（边界明确）** |
| T-04 | MarkItDown OCR/Azure 合规与数据驻留 | README 范围已核；合规/驻留待核 | 重读 README（21,575 B）：residency/GDPR/DPA/compliance/region 命中 0；Azure 数据驻留页 404 | **部分已核**；合规/驻留/单价仍待核 |
| T-05 | 是否需用户授权才能试用 | 需有写权者交办 | 调度/P-407 边界「不自动下载未核验工具」；本轮只读无安装写权 | **是——需用户授权** |
| T-06 | 建议去向 | 三条均已定 | 无新证据改变去向 | **维持原建议去向** |

## 三、风险

1. **Node 运行时是宿主托管**（v24.15.0 在 `.office-raccoon` 路径下），不是项目依赖；试用必须在隔离环境单独安装，不得装进产品环境。
2. **EduGraph 数据为 public-preview**，且 CC BY-SA 4.0 含 ShareAlike 与 Sui Generis 数据库权利（含实质部分的数据库属 Adapted Material）→ 只做外置只读对照，不整库并入产品数据层；教材正文/封面图归出版社，不在 CC BY-SA 内。
3. **MarkItDown 的 OCR/图像/语音/Azure 路线会把内容发往外部服务**（LLM Vision 或 Azure），数据驻留与合规条款 README 未载、本轮未取得官方条款 → 默认只用本地内置转换器（Local compute only），不启用插件、不装 Azure extras。
4. **未经授权安装依赖即越界**（调度/P-407「不自动下载未核验工具」）。

## 四、建议

1. **ts-fsrs（首选闭环）**：授权后交解行相应·巩固机器——隔离环境装 `ts-fsrs@6.0.1`，核是否依赖 `binding`，跑 10 条合成 Review 的 `preview()`/`review()` 映射单测；验收＝单测全绿且不改现有数据结构。
2. **EduGraph**：交 P-401 内容准入做只读对照（抽检 20 条数学必修一知识点与先修边）；若后续要取包，先按 `8775f24a…5fbd` 校验；不 clone、不装 MCP、不并入数据层。
3. **MarkItDown**：仅作 MinerU 的对照候选；小样只用本地内置转换器，不启用插件、不接 Azure。
4. **授权口径**：下载/安装/试用须用户明确授权或主对话落正式回执交办；P-407 只交建议不代施工。

## 五、仍待核（交下一棒）

1. EduGraph tarball 本地重算（需下载）。
2. Azure 官方合规/数据驻留/DPA/定价（README 未载）。
3. ts-fsrs 实际安装与单测试跑（需授权）。
4. MarkItDown 小样对比 MinerU（需授权）。
5. 调度/P-407 第 5 项（10 个高考题库仓库许可核验）不属本轮范围，未做。
