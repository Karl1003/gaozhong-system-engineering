import fs from 'node:fs';
const R = 'E:/高中系统工程/';
const read = (p) => fs.readFileSync(R + p, 'utf8');
const write = (p, s) => fs.writeFileSync(R + p, s, 'utf8');
function repLine(p, prefix, newLine) {
  const s = read(p);
  const lines = s.split('\n');
  const i = lines.findIndex((l) => l.startsWith(prefix));
  if (i < 0) throw new Error('line prefix missing in ' + p + ': ' + prefix);
  lines[i] = newLine;
  write(p, lines.join('\n'));
}
function append(p, s) { write(p, read(p).replace(/\s*$/, '\n') + s); }

// 文件与分工 line 41
repLine('学业工作台/盘点/改革接力台/文件与分工-主线整理-20261226.md', '- **主线下一棒**：', '- **主线下一棒**：T-067 技能分包与目录收口（`dev-quality-kit` 入 `core-engineering`、能力总目录 413 条/项目技能 38、`check-all` 28/28 PASS）已收尾；前承 T-066 巧传成范 18 面板拆分（U-99 收口：index 225.5KB→28.9KB、18 个 `panels/panel-*.js`、`check-architecture` 29 项、`check-modules` 防回落）与 T-065 架构层升级（模块契约 v2 56/56、面板槽位契约 16 组、视图注册单一源、实时架构总览、16 节点、28 闸门）及语文必背 60/60；用户审阅已同步 T-066/T-067 的 `盘点/改革成果验收清单-20261226.md` 确认 OK 后再更新守中致通；下一棒按用户架构反馈继续加码（候选：架构层下一切口／新增 44 篇注译/句式/朗读分批／U-94）。按用户 19:29 指示，主线聚焦整个守中智通改革，实验室单点由专项线负责。');

// 现在.md T-066 historical note
{
  const p = '本地AGENTS/现在.md';
  let s = read(p);
  s = s.replace('`check-all` 28 项中 27 PASS／1 FAIL 仍为并行线 `dev-quality-kit` 契约项；不打包不部署不动安装版与用户数据。', '`check-all` 当时 27/28（1 FAIL 为 `dev-quality-kit` 未入分包，已由 T-067 收口为 28/28 PASS）；不打包不部署不动安装版与用户数据。');
  write(p, s);
}

// 更新日志
{
  const p = '学业工作台/更新日志.md';
  let s = read(p);
  const marker = '## 2026-12-27 · 巧传成范子站 18 面板拆分（T-066，6.0.1-M5D178 同版本）';
  if (!s.includes(marker)) throw new Error('更新日志 marker missing');
  const block = `## 2026-12-27 · 技能分包与目录收口（T-067，6.0.1-M5D178 同版本）

### 做了什么

- **分包收口**：把并行线新建的 \`dev-quality-kit\` 登记进 \`本地AGENTS/skill-packs.json\` 的 \`core-engineering\` 核心工程包（核心包 14→15 项，清单 \`updated\` 改为 2026-12-27）；项目技能 38/38 全部入包、无多余条目，清掉 \`check-all\` 契约项唯一 FAIL。
- **能力总目录同步**：\`本地AGENTS/工具/build_capability_catalog.py\` 的 \`PROJECT_NAMES\` 补「开发质量工具箱」，重生成 \`本地AGENTS/能力总目录.md/.csv\`（项目技能 37→38、总条目 412→413）；\`platform-skill-router/SKILL.md\` 描述计数同步。
- **文档与停点同步**：\`现在.md\`、\`工程现状.md\`、\`上下文入口.md\`、\`重启包.md\`、\`接手卡.json\`、\`决策台账.md\`、\`规划/治理索引.md\`、\`盘点/改革成果验收清单-20261226.md\`、\`接力台.md\`、\`状态-主线.md\`、\`文件与分工-主线整理-20261226.md\`、\`改革执行台账-20261224.md\` 同步 T-067 与 38/413 口径；验收线第 19 批结论同步为 T-062～T-065 通过、T-066/T-067 在途。

### 验证

- \`python scripts/check-engineering-contract.py\`：**PASS 100 / FAIL 0**（含「项目技能均已归入分包」「技能分包条目均存在」两项 PASS）。
- \`node scripts/check-modules.mjs\`：PASS（五项 5/5＋体系化缺口 0＋工程化 16 节点/28 闸门）。
- \`pwsh -NoProfile -File scripts/check-all.ps1\`：**28 项，28/28 PASS（FAIL 0）**；未改产品代码，未重跑 build-all（无构建输入变化）。

### 边界

- 只改技能分包清单、目录生成器/生成物与主线文档；不改产品代码与考核口径；不动基底/音频、安装版、用户数据、手机版；不打包不部署；未 \`git add -A\`。

### 留痕

- \`盘点/改革回执/T-067-技能分包收口/\`（backup、patch_skill_packs.mjs、sync_docs 脚本、check-contract/check-modules/check-all 日志）；\`收件箱/20261227-主线-技能分包收口/\`（交付回执、manifest）。

---

`;
  s = s.replace(marker, block + marker);
  write(p, s);
}

// 决策台账
{
  const p = '本地AGENTS/决策台账.md';
  append(p, `\n## 2026-12-27 · 技能分包与目录收口（T-067）\n\n- 决策：将并行线新建的 \`dev-quality-kit\` 正式登记进 \`本地AGENTS/skill-packs.json\` 的 \`core-engineering\` 核心工程包（14→15），并在 \`build_capability_catalog.py\` 补中文名后重生成 \`能力总目录.md/.csv\`（项目技能 37→38、总条目 412→413）；\`platform-skill-router\` 描述计数同步。\n- 原因：\`check-all\` 28 项唯一 FAIL 是 \`dev-quality-kit\` 未入分包；该技能目录与工具均已存在，登记进唯一分包清单即可让工程契约恢复 100/0，同时让能力总目录与实际技能数一致。\n- 边界：只改技能分包清单、目录生成器/生成物与主线文档；不改产品代码、考纲口径、基底/音频、安装版、用户数据、手机版；不打包不部署；不 \`git add -A\`。\n- 状态：T-067 落地；check-engineering-contract PASS 100/0、check-modules PASS、check-all 28/28 PASS（FAIL 0）；ML-20261227-27 已释放。\n`);
}

// 治理索引
{
  const p = '学业工作台/规划/治理索引.md';
  let s = read(p);
  s = s.replace('## 二、现行结论（2026-12-26，M5D178）', '## 二、现行结论（2026-12-27，M5D178）');
  s = s.replace('三线制主线已落 T-044～T-066', '三线制主线已落 T-044～T-067');
  s = s.replace('T-066 巧传成范 18 面板拆分（U-99 收口：index 225.5KB→28.9KB', 'T-066 巧传成范 18 面板拆分（U-99 收口：index 225.5KB→28.9KB');
  // append T-067 mention at end of first bullet if possible
  const lines = s.split('\n');
  const i = lines.findIndex((l) => l.startsWith('- **2026-12-26 改革进展**'));
  if (i < 0) throw new Error('治理索引 progress line missing');
  lines[i] = lines[i].replace(/。$/, '；T-067 技能分包与目录收口（`dev-quality-kit` 入 `core-engineering`、能力总目录 413 条/项目技能 38、`check-all` 28/28 PASS）。');
  s = lines.join('\n');
  write(p, s);
}

// 改革执行台账
{
  const p = '学业工作台/盘点/改革执行台账-20261224.md';
  append(p, `\n## 25. 2026-12-27 · 技能分包与目录收口（T-067 / ML-20261227-27）\n\n- **登记分包**：\`本地AGENTS/skill-packs.json\` 的 \`core-engineering\` 加入 \`dev-quality-kit\`（核心包 14→15），\`updated\` 改 2026-12-27；项目技能 38/38 全部入包。\n- **目录同步**：\`build_capability_catalog.py\` 的 \`PROJECT_NAMES\` 补「开发质量工具箱」，重生成 \`能力总目录.md/.csv\`（项目技能 37→38、总条目 412→413）；\`platform-skill-router\` 描述计数同步。\n- **验证**：check-engineering-contract PASS 100/0；check-modules PASS（五项 5/5＋体系化缺口 0＋工程化 16 节点/28 闸门）；check-all 28 项 **28/28 PASS（FAIL 0）**；未改产品代码，未重跑 build-all（无构建输入变化）。\n- **留痕**：\`盘点/改革回执/T-067-技能分包收口/\`、\`收件箱/20261227-主线-技能分包收口/\`；同步接力台、状态-主线、总控台、锁表、流水、现在、更新日志、决策台账、验收清单、治理索引、文件与分工、上下文入口、工程现状、重启包、接手卡。\n- **下一步**：用户审阅 T-065/T-066 架构成果与同步后的验收清单；OK 后更新 \`D:\\Apps\\守中致通\`（数据目录不动）；下一棒按用户架构反馈继续加码（候选：架构层下一切口／新增 44 篇注译/句式/朗读分批／U-94）。\n`);
}
console.log('docs2 synced');