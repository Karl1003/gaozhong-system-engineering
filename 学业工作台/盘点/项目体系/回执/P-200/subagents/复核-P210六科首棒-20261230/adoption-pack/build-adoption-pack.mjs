import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const reviewDir = path.resolve(here, '..');
const draftDir = path.join(reviewDir, 'run-cards-draft');
const projectSystem = path.resolve(reviewDir, '../../../..');
const patchesDir = path.join(here, 'patches');
fs.mkdirSync(patchesDir, { recursive: true });

const readText = (p) => fs.readFileSync(p, 'utf8');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const P = (rel) => path.join(projectSystem, rel);
const nl = (s) => s.replace(/\r\n/g, '\n');

const CONF = [
  { sec: 'YW-1-1', code: 'YW', name: '语文', proj: 'P-211', gapItem: 'P-211-E04' },
  { sec: 'YY-0-2', code: 'YY', name: '英语', proj: 'P-213', gapItem: 'P-213-E04' },
  { sec: 'SX-4-4', code: 'SX', name: '数学', proj: 'P-212', gapItem: 'P-212-E05' },
  { sec: 'WL-3-4', code: 'WL', name: '物理', proj: 'P-214', gapItem: 'P-214-E05' },
  { sec: 'HX-1-2', code: 'HX', name: '化学', proj: 'P-215', gapItem: 'P-215-E05' },
  { sec: 'SW-1-2', code: 'SW', name: '生物', proj: 'P-216', gapItem: 'P-216-E05' }
];

function replaceBlock(target, oldS, newS) {
  return `===PATCH target=${target} mode=replace===\n---OLD\n${oldS}\n---NEW\n${newS}\n===END===\n`;
}
function createBlock(target, body) {
  return `===PATCH target=${target} mode=create===\n---NEW\n${body.replace(/\n+$/, '')}\n===END===\n`;
}
function lineOf(text, needle) {
  const lines = text.split(/\r?\n/);
  const hit = lines.filter((l) => l.includes(needle));
  if (hit.length !== 1) throw new Error(`needle not unique (${hit.length}): ${needle}`);
  return hit[0];
}

const p210StatePath = P('状态/P-210.json');
const p210State = readText(p210StatePath);
const p210OldNext = lineOf(p210State, '"nextAction"');
const p210NewNext = '  "nextAction": "六科首棒复核已切正式 v1.1 口径（六节 links=52 可用21/待修17/待接1/无配套13；九面54有据52/缺口2）；六科 §4 学习节运行卡补齐草案已备（回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/，check-run-cards PASS），下一步：六科逐科落卡回执并回写 workItems；待补与外部缺口仍按 owner 催办：WL-3-4 答案/解析归P-402/P-401，待修归P-301/P-303/P-317/P-314/P-312，exam chain 归P-206，准入归P-400；应用竖切归P-300/主线",';
const p210OldUpdAt = lineOf(p210State, '"updatedAt"');
const p210OldUpdBy = lineOf(p210State, '"updatedBy"');
const p210StateTxt = [
  '# P-210 状态补丁草案｜状态/P-210.json',
  '# 依据：状态/P-210.json（只读，2026-12-29 版）；旧口径 nextAction 的 links=50 可用19 → 正式 v1.1 links=52 可用21。',
  '# 用法：解冻后按块 replace（每块 OLD 在当前文件中唯一）。',
  '',
  replaceBlock('状态/P-210.json', p210OldNext, p210NewNext),
  replaceBlock('状态/P-210.json', p210OldUpdAt, '  "updatedAt": "2026-12-30",'),
  replaceBlock('状态/P-210.json', p210OldUpdBy, '  "updatedBy": "P-200 统筹（六科样板对账；2026-12-30 切正式 v1.1）",')
].join('\n');
fs.writeFileSync(path.join(patchesDir, 'p210-state-nextAction.txt'), p210StateTxt, 'utf8');

const oldReconcile = nl(readText(P('回执/P-210/check-p210-reconcile.mjs')));
const recOld1 = `const v1 = JSON.parse(fs.readFileSync(path.join(p205, 'unitId-targetId-map.json'), 'utf8'));
const v11 = JSON.parse(fs.readFileSync(path.join(p205, '四科新节-unitId-targetId-map.v1.1-draft.json'), 'utf8'));`;
const recNew1 = `const v11 = JSON.parse(fs.readFileSync(path.join(p205, 'unitId-targetId-map.v1.1.json'), 'utf8'));`;
const recOld2 = `const allLinks = [...v1.links, ...v11.links].filter(r => units.includes(r.unitId));`;
const recNew2 = `const allLinks = v11.links.filter(r => units.includes(r.unitId));`;
const recOld3 = `if (summary.total !== 50) errors.push(\`六节 links 总数 \${summary.total} ≠ 50\`);
if (summary.available !== 19) errors.push(\`可用 \${summary.available} ≠ 19\`);`;
const recNew3 = `if (summary.total !== 52) errors.push(\`六节 links 总数 \${summary.total} ≠ 52\`);
if (summary.available !== 21) errors.push(\`可用 \${summary.available} ≠ 21\`);`;
for (const s of [recOld1, recOld2, recOld3]) if (!oldReconcile.includes(s)) throw new Error('reconcile old block not found: ' + s.slice(0, 40));

const tableRel = '回执/P-210/20261229-P210-六科样板对账表.md';
const tableTxt = nl(readText(P(tableRel)));
const tL4 = lineOf(tableTxt, '- 依据：`回执/P-205/unitId-targetId-map.json`');
const tL5 = lineOf(tableTxt, '- 校验：`node 回执/P-210/check-p210-reconcile.mjs`');
const tL12 = lineOf(tableTxt, '| YY-0-2 | 英语 |');
const tL13 = lineOf(tableTxt, '| SX-4-4 | 数学 |');
const tL17 = lineOf(tableTxt, '| **六节合计** |');
const tL19 = lineOf(tableTxt, '> 注：v1 的 WL-3-1');
const tL24 = lineOf(tableTxt, '2. **深链差距**：');

const tablePatchFile = path.join(patchesDir, 'P-210-reconcile-alignment.draft.md');
const tablePatchTxt = [
  '# P-210 对账口径对齐草案（旧 50 → 正式 v1.1 52）',
  '',
  '- 依据：`回执/P-205/unitId-targetId-map.v1.1.json`（正式 v1.1，sha256 `a12edbd44d692feb36c17411d54129d51fa1929a9267314f53f03cb4ba386297`，六节 52＝可用21/待修17/待接1/无配套13）；`回执/P-200/proposals/20261230-P210六科学习运行只读对账-v1.1正式口径.md`；`回执/P-200/subagents/复核-P210六科首棒-20261230/findings.md`（A-03/B-07/C-02、A-04、A-06）。',
  '- 口径差：旧 `check-p210-reconcile.mjs` 用 `unitId-targetId-map.json`(v1) + `四科新节-unitId-targetId-map.v1.1-draft.json` 合计 50（19/17/1/13）；正式 v1.1 六节 52（21/17/1/13）。差值只有 SX-4-4 新增 resource #51/#199 两条「可用」；YW-1-1、YY-0-2、WL-3-4、HX-1-2、SW-1-2 五节新旧逐条一致。',
  '- 用法：解冻后① `回执/P-210/check-p210-reconcile.mjs` 二选一——推荐用 `patches/check-p210-reconcile.v1.1.draft.mjs` 整体覆盖；或按下列 3 块 replace 就地改；② 对账表按下列 7 块 replace；③ 状态见 `patches/p210-state-nextAction.txt`。',
  '',
  '## A. check-p210-reconcile.mjs（就地最小改动，3 块）',
  '',
  replaceBlock('回执/P-210/check-p210-reconcile.mjs', recOld1, recNew1),
  replaceBlock('回执/P-210/check-p210-reconcile.mjs', recOld2, recNew2),
  replaceBlock('回执/P-210/check-p210-reconcile.mjs', recOld3, recNew3),
  '## B. 20261229-P210-六科样板对账表.md（7 块）',
  '',
  replaceBlock(tableRel, tL4, '- 依据：`回执/P-205/unitId-targetId-map.v1.1.json`（正式 v1.1，sha256 a12edbd4…6297；旧 v1 与第四棒草案不再作为口径）、`回执/P-209/六科九面样板数据-v0.1.json`（第二棒）、`状态/P-211.json`—`P-216.json`'),
  replaceBlock(tableRel, tL5, tL5 + '\n- 口径：2026-12-30 切正式 v1.1；六节深链 52＝可用21/待修17/待接1/无配套13（较旧口径 50 多 SX-4-4 resource #51/#199 两条可用）；只读复核 `node 回执/P-200/subagents/复核-P210六科首棒-20261230/check-p210-six-subjects-review.mjs`'),
  replaceBlock(tableRel, tL12, '| YY-0-2 | 英语 | P-213 只读样板已交 | 4：0/0/0/4 | 9/0 | 四类全无配套（pairingState=no_pairing，如实不硬凑） | P-402/P-301 |'),
  replaceBlock(tableRel, tL13, '| SX-4-4 | 数学 | P-212 运行样板已交 | 5：2/2/1/0 | 9/0 | 2 条待修（graph/formula）＋1 条待接（#explog）＋2 条可用资源（#51/#199） | P-301/P-303/P-315 |'),
  replaceBlock(tableRel, tL17, '| **六节合计** | — | 6/6 已有样板回执 | **52：21/17/1/13** | **52/2** | — | — |'),
  replaceBlock(tableRel, tL19, '> 注：v1 的 WL-3-1 不属于 P-210 第二波六节，未计入上表；六节深链合计取自正式 v1.1（52 条＝可用21/待修17/待接1/无配套13）。另：WL-3-1 实测 12 条（3 可用/8 待修/0 待接/1 无配套），旧提案「8 条（5/3/0/0）」附注作废。'),
  replaceBlock(tableRel, tL24, '2. **深链差距**：六节 52 条深链中可用 21、待修 17、待接 1、无配套 13；无配套以语文/英语为主（语 3、英 4），不硬凑。'),
  '## C. 验收（应用后）',
  '',
  '- `node 回执/P-210/check-p210-reconcile.mjs` → 期望 `check-p210-reconcile: PASS 六节 links=52（可用21/待修17/待接1/无配套13），九面=54（有据52/缺口2）`（exit 0）。',
  '- `node 回执/P-200/subagents/复核-P210六科首棒-20261230/check-p210-six-subjects-review.mjs` → 仍 `PASS`（exit 0）。',
  '- 对账表兜底检查：`Select-String -Path 回执/P-210/20261229-P210-六科样板对账表.md -Pattern \'50：19/17/1/13\'` 应无匹配；`\'52：21/17/1/13\'` 应命中 1 处。'
].join('\n');
fs.writeFileSync(tablePatchFile, tablePatchTxt, 'utf8');

const p210CheckNew = `import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(here, '../..');
const p205 = path.join(root, '回执/P-205');
const p209 = path.join(root, '回执/P-209');
const v11 = JSON.parse(fs.readFileSync(path.join(p205, 'unitId-targetId-map.v1.1.json'), 'utf8'));
const nine = JSON.parse(fs.readFileSync(path.join(p209, '六科九面样板数据-v0.1.json'), 'utf8'));

const units = ['YW-1-1', 'YY-0-2', 'SX-4-4', 'WL-3-4', 'HX-1-2', 'SW-1-2'];
const perSection = {
  'YW-1-1': { total: 4, '可用': 1, '待修': 0, '待接': 0, '无配套': 3 },
  'YY-0-2': { total: 4, '可用': 0, '待修': 0, '待接': 0, '无配套': 4 },
  'SX-4-4': { total: 5, '可用': 2, '待修': 2, '待接': 1, '无配套': 0 },
  'WL-3-4': { total: 10, '可用': 3, '待修': 4, '待接': 0, '无配套': 3 },
  'HX-1-2': { total: 16, '可用': 9, '待修': 6, '待接': 0, '无配套': 1 },
  'SW-1-2': { total: 13, '可用': 6, '待修': 5, '待接': 0, '无配套': 2 }
};
const allLinks = v11.links.filter(r => units.includes(r.unitId));
const count = (arr, fn) => arr.filter(fn).length;
const summary = {
  total: allLinks.length,
  available: count(allLinks, r => r.status === '可用'),
  repair: count(allLinks, r => r.status === '待修'),
  waiting: count(allLinks, r => r.status === '待接'),
  none: count(allLinks, r => r.status === '无配套')
};
const errors = [];
if (summary.total !== 52) errors.push(\`六节 links 总数 \${summary.total} ≠ 52\`);
if (summary.available !== 21) errors.push(\`可用 \${summary.available} ≠ 21\`);
if (summary.repair !== 17) errors.push(\`待修 \${summary.repair} ≠ 17\`);
if (summary.waiting !== 1) errors.push(\`待接 \${summary.waiting} ≠ 1\`);
if (summary.none !== 13) errors.push(\`无配套 \${summary.none} ≠ 13\`);
if (nine.summary.filledFaces !== 52 || nine.summary.gapFaces !== 2) errors.push('九面摘要不是 52/2');
for (const u of units) {
  const rows = allLinks.filter(r => r.unitId === u);
  const exp = perSection[u];
  const got = { total: rows.length, '可用': count(rows, r => r.status === '可用'), '待修': count(rows, r => r.status === '待修'), '待接': count(rows, r => r.status === '待接'), '无配套': count(rows, r => r.status === '无配套') };
  for (const k of ['total', '可用', '待修', '待接', '无配套']) if (got[k] !== exp[k]) errors.push(\`\${u} \${k} 期望 \${exp[k]}，实得 \${got[k]}\`);
  if (!nine.summary.bySection?.[u]) errors.push(\`九面缺节 \${u}\`);
}
if (errors.length) { console.error('FAIL:', errors.join(' ; ')); process.exit(1); }
console.log(\`check-p210-reconcile: PASS 六节 links=\${summary.total}（可用\${summary.available}/待修\${summary.repair}/待接\${summary.waiting}/无配套\${summary.none}），九面=\${nine.summary.filledFaces + nine.summary.gapFaces}（有据\${nine.summary.filledFaces}/缺口\${nine.summary.gapFaces}）\`);
`;
fs.writeFileSync(path.join(patchesDir, 'check-p210-reconcile.v1.1.draft.mjs'), p210CheckNew, 'utf8');

for (const c of CONF) {
  const stRel = `状态/${c.proj}.json`;
  const stTxt = readText(P(stRel));
  const st = readJson(P(stRel));
  const draft = nl(readText(path.join(draftDir, `${c.sec}-学习节运行卡.md`))).replace(/\n+$/, '');
  const r1old = '# 学习节运行卡（草案 v0.1）·';
  const r1new = '# 学习节运行卡 v1.0 ·';
  const r2old = `- 草案性质：P-200 冻结期补齐草案（2026-12-30），按 \`盘点/项目体系/回执/P-210/边界与接口冻结.md\` §4「学习节运行卡 v1」起草；**不是正式交付**，待 ${c.proj} 下一棒确认后落回 \`回执/${c.proj}/\` 并过 P-210 验收。`;
  const r2new = `- 交付性质：${c.proj} 首棒补卡 v1.0（2026-12-30 落盘，依据 P-200 补齐草案 \`回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/${c.sec}-学习节运行卡.md\` 经 ${c.proj} 确认）；按 \`盘点/项目体系/回执/P-210/边界与接口冻结.md\` §4「学习节运行卡 v1」交付，待 P-210 验收。`;
  const r3old = `| cardStatus | 草案 v0.1（待 ${c.proj} 下一棒确认并落回 \`回执/${c.proj}/\`） |`;
  const r3new = `| cardStatus | v1.0（已落回 回执/${c.proj}/，待 P-210 验收） |`;
  for (const s of [r1old, r2old, r3old]) if (!draft.includes(s)) throw new Error(`${c.sec} draft missing replace anchor: ${s.slice(0, 30)}`);
  const finalCard = draft.split(r1old).join(r1new).split(r2old).join(r2new).split(r3old).join(r3new);

  const oldNext = lineOf(stTxt, '"nextAction"');
  const newNextReason = {
    'YW-1-1': '待补：evidence.self、运行路径六步实跑、types 定义与客观题（P-206/P-402/P-401）、P-209 gap impact/nextCheck。',
    'YY-0-2': '待补：evidence.self、运行路径六步实跑、types 定义与客观题（P-206/P-402/P-401）、P-209 gap impact/nextCheck。',
    'SX-4-4': '待补：evidence.self、六步实跑、P-203 25 候选独立验收、links 待修/待接（P-301/P-303/P-315）。',
    'WL-3-4': '待补：evidence.self、六步实跑、WL 7 题答案/解析（P-402/P-401）、九面 2 面 gap、nodes 空与 links 待修（P-301/P-312/P-402）。',
    'HX-1-2': '待补：evidence.self、六步实跑、node-card 3 节点无卡（P-206/P-402）、P-209 gap impact/nextCheck。',
    'SW-1-2': '待补：evidence.self、六步实跑、nodes/节点卡空（P-402/P-206）、SW-01.lab.related 无 prokcell（P-314）。'
  }[c.sec];
  const newNext = `  "nextAction": "首棒${c.sec === 'SX-4-4' || c.sec === 'WL-3-4' ? '运行' : '只读'}样板＋§4 运行卡已落（回执/${c.proj}/${c.sec}-学习节运行卡.md，v1.0，来源 P-200 补齐草案经本棒确认），待 P-210 验收；${newNextReason} 外部缺口仍按 owner 等回执，暂无可做项。",`;

  const e01 = st.workItems.find((w) => w.id === `${c.proj}-E01`);
  const gapItem = st.workItems.find((w) => w.id === c.gapItem);
  const itemBlock = (w) => `      "id": "${w.id}",\n      "name": "${w.name}",\n      "acceptance": "${w.acceptance}",\n      "status": "待启动"`;
  const itemBlockNew = (w) => `      "id": "${w.id}",\n      "name": "${w.name}",\n      "acceptance": "${w.acceptance}",\n      "status": "进行中"`;

  const patch = [
    `# ${c.proj} 运行卡落盘＋状态补丁草案｜${c.name} ${c.sec}`,
    '',
    `- 依据：\`回执/${c.proj}/${path.basename(st.lastReceipt)}\`（只读首棒回执）、\`状态/${c.proj}.json\`（只读，2026-12-29 版）、\`回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/${c.sec}-学习节运行卡.md\`（草案 v0.1）。`,
    `- 落盘目标：新建 \`回执/${c.proj}/${c.sec}-学习节运行卡.md\`（v1.0，文件名不带版本号；≤3 主文件口径见《边界与接口冻结.md》§4）。`,
    '- 落盘三处替换（CREATE 体已是替换后的正式文本；与 run-cards-draft 草案的差异仅此三处）：',
    `  1. \`${r1old}\` → \`${r1new}\``,
    `  2. 草案性质整行 → 交付性质整行（见 CREATE 体第 3 行）`,
    `  3. cardStatus 行：\`${r3old}\` → \`${r3new}\``,
    '',
    '## 1) 新建运行卡',
    '',
    createBlock(`回执/${c.proj}/${c.sec}-学习节运行卡.md`, finalCard),
    `## 2) 状态补丁｜${stRel}`,
    '',
    replaceBlock(stRel, oldNext, newNext),
    replaceBlock(stRel, lineOf(stTxt, '"updatedAt"'), '  "updatedAt": "2026-12-30",'),
    replaceBlock(stRel, itemBlock(e01), itemBlockNew(e01)),
    replaceBlock(stRel, itemBlock(gapItem), itemBlockNew(gapItem)),
    '## 3) 验收',
    '',
    `- \`node 回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/check-run-cards.mjs 回执/${c.proj}\` → 该科 \`PASS\`（需 P-200 复核脚本支持目录参数，已在 run-cards-draft 更新）。`,
    `- \`Get-Content 状态/${c.proj}.json -Raw | ConvertFrom-Json | Out-Null\`（或 node 读 JSON.parse）→ 解析成功，\`workItems\` 中 ${e01.id}、${gapItem.id} 为「进行中」，nextAction 含 \`${c.sec}-学习节运行卡.md\`。`,
    '- 全部六科完成后：`node 回执/P-200/subagents/复核-P210六科首棒-20261230/check-p210-six-subjects-review.mjs` → 仍 PASS（exit 0）。'
  ].join('\n');
  fs.writeFileSync(path.join(patchesDir, `${c.proj}-run-card-append.md`), patch, 'utf8');
  console.log('wrote', path.join(patchesDir, `${c.proj}-run-card-append.md`));
}
console.log('wrote', path.join(patchesDir, 'p210-state-nextAction.txt'), path.join(patchesDir, 'P-210-reconcile-alignment.draft.md'), path.join(patchesDir, 'check-p210-reconcile.v1.1.draft.mjs'));