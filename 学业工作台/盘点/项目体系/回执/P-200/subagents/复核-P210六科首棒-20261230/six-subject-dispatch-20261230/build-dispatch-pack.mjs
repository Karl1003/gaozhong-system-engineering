import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const parent = path.resolve(here, '..');
const out = here;

const MAP = [
  { sec: 'YW-1-1', proj: 'P-211', code: 'YW', name: '语文', gapItem: 'E04' },
  { sec: 'YY-0-2', proj: 'P-213', code: 'YY', name: '英语', gapItem: 'E04' },
  { sec: 'SX-4-4', proj: 'P-212', code: 'SX', name: '数学', gapItem: 'E05' },
  { sec: 'WL-3-4', proj: 'P-214', code: 'WL', name: '物理', gapItem: 'E05' },
  { sec: 'HX-1-2', proj: 'P-215', code: 'HX', name: '化学', gapItem: 'E05' },
  { sec: 'SW-1-2', proj: 'P-216', code: 'SW', name: '生物', gapItem: 'E05' }
];

function parseBlocks(text) {
  const re = /===PATCH target=([^\s]+) mode=(create|replace)===\r?\n---(?:OLD|NEW)\r?\n/g;
  const starts = [];
  let m;
  while ((m = re.exec(text))) starts.push({ index: m.index, target: m[1], mode: m[2], afterHead: re.lastIndex });
  const blocks = [];
  for (const s of starts) {
    const end = text.indexOf('===END===', s.afterHead);
    blocks.push({ target: s.target, mode: s.mode, raw: text.slice(s.index, end).trim() });
  }
  return blocks;
}

fs.mkdirSync(path.join(out, 'cards'), { recursive: true });
fs.mkdirSync(path.join(out, 'state-patches'), { recursive: true });

const targets = [];
for (const x of MAP) {
  const pfile = path.join(parent, 'adoption-pack', 'patches', `${x.proj}-run-card-append.md`);
  const text = fs.readFileSync(pfile, 'utf8');
  const blocks = parseBlocks(text);
  const create = blocks.find((b) => b.mode === 'create');
  if (!create) throw new Error('no create block: ' + x.proj);
  const ni = create.raw.indexOf('---NEW');
  const ei = create.raw.indexOf('===END===');
  let cardBody = create.raw.slice(ni + '---NEW'.length, ei).replace(/^\r?\n/, '').replace(/\r?\n$/, '') + '\n';
  const cardName = `${x.sec}-学习节运行卡.md`;
  cardBody = cardBody.replace(
    /\| (\d+) \| cardStatus \| 草案 v0\.1，未落回正式回执目录 \| (P-\d{3}) \| 确认后写入 `回执\/[^`]+`，符合冻结 §4 位置与 ≤3 主文件限制\s*\|?/,
    `| $1 | cardStatus | v1.0 正式文本已由派工包备好，待复制到 \`回执/${x.proj}/${cardName}\` 并过 P-210 验收 | ${x.proj} | 落盘且 P-210 验收后闭环 |`
  );
  fs.writeFileSync(path.join(out, 'cards', cardName), cardBody, 'utf8');

  const repl = blocks.filter((b) => b.mode === 'replace');
  if (repl.length !== 4) throw new Error(`replace blocks count ${x.proj}=${repl.length}`);
  const targetRel = `回执/${x.proj}/${cardName}`;
  const stateRel = `状态/${x.proj}.json`;
  const workList = [`${x.proj}-E01`, `${x.proj}-${x.gapItem}`];
  targets.push({
    sectionId: x.sec,
    subjectCode: x.code,
    subjectName: x.name,
    projectId: x.proj,
    cardSource: `cards/${cardName}`,
    targetPath: targetRel,
    statePatch: `state-patches/${x.proj}-state-patch.md`,
    statePath: stateRel,
    workItems: workList
  });

  const readback = `node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('E:/高中系统工程/学业工作台/盘点/项目体系/${stateRel}','utf8'));console.log(JSON.stringify({projectId:j.projectId,updatedAt:j.updatedAt,nextAction:j.nextAction,workItems:j.workItems.filter(w=>${JSON.stringify(workList)}.includes(w.id)).map(w=>({id:w.id,status:w.status}))},null,2));"`;
  const md = `# 状态补丁 · ${x.proj}（${x.name} · ${x.sec}）

- 目标文件：\`${stateRel}\`
- 适用对象：**仅 ${x.proj} 窗口**（P-200 无 ${x.proj} 状态写权，只出派工包）
- 配套运行卡：新建 \`${targetRel}\`（内容取自 \`cards/${cardName}\`，v1.0 正式文本）
- 补丁内容：4 块 replace —— \`nextAction\`（写明运行卡已落、待 P-210 验收）、\`updatedAt\`（2026-12-30）、\`${workList[0]}\`（→进行中）、\`${workList[1]}\`（→进行中）；不把任何项标「已完成」

## 精确 old→new 补丁块（4 块）

\`\`\`text
${repl.map((b) => b.raw + '\n===END===').join('\n\n')}
\`\`\`

## 落盘说明

1. 先确认当前 \`${stateRel}\` 中每个 OLD 串都恰好出现 1 次；若出现 0 次且 NEW 已存在，视为已应用，不重复改；若 0 次且 NEW 也不存在，停止并回报（可能被别的窗口改过），不得强行覆盖。
2. 按 4 块逐一替换为 NEW，保存为合法 JSON（UTF-8 无 BOM）。
3. 只改 \`${stateRel}\` 与新建 \`${targetRel}\`；不改其他状态/回执/P-210/应用/content。

## 验后回读命令

\`\`\`powershell
${readback}
\`\`\`

期望看到：\`updatedAt\` 为 \`2026-12-30\`；\`workItems\` 中 \`${workList[0]}\` 与 \`${workList[1]}\` 均为 \`进行中\`；\`nextAction\` 含 \`${cardName}\`。

## 验收命令

\`\`\`powershell
node "E:\\高中系统工程\\学业工作台\\盘点\\项目体系\\回执\\P-200\\subagents\\复核-P210六科首棒-20261230\\six-subject-dispatch-20261230\\check-dispatch-pack.mjs" --only=${x.sec}
\`\`\`
`;
  fs.writeFileSync(path.join(out, 'state-patches', `${x.proj}-state-patch.md`), md, 'utf8');
}

fs.writeFileSync(
  path.join(out, 'target-paths.json'),
  JSON.stringify({ generatedFor: '六科 §4 学习节运行卡落卡派工包（供 P-211—P-216 各自窗口执行）', dispatchDate: '2026-12-30', targets }, null, 2) + '\n',
  'utf8'
);
console.log(`build-dispatch-pack: cards=${fs.readdirSync(path.join(out, 'cards')).length} statePatches=${fs.readdirSync(path.join(out, 'state-patches')).length} targets=${targets.length}`);
for (const x of MAP) {
  const c = fs.readFileSync(path.join(out, 'cards', `${x.sec}-学习节运行卡.md`), 'utf8');
  console.log(x.sec, c.split(/\r?\n/)[0], c.includes('cardStatus | v1.0') ? 'formal-v1.0' : 'BAD', c.includes('草案 v0.1') ? 'HAS-DRAFT' : 'no-draft');
}