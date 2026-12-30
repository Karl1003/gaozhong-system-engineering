// 批次 7 候选补丁生成器（build-batch7-patches.mjs）——M12-C2：剩 12 个根目录 data 文件加 __DATA_META__。
// 用法：node build-batch7-patches.mjs ；exit 0/1
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
let root = here;
while (!fs.existsSync(path.join(root, '学业工作台', '应用'))) root = path.dirname(root);
const A = '学业工作台/应用';
const rd = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const uniq = (text, anchor) => text.split(anchor).length - 1;
const BS = String.fromCharCode(92);
const N = BS + 'n';
const E = String.fromCharCode(13) + String.fromCharCode(10);
const fails = [];
const out = (file, obj) => { fs.writeFileSync(path.join(here, file), JSON.stringify(obj, null, 2) + '\n'); };
const meta = (key, schema) => `window.__DATA_META__=window.__DATA_META__||{};window.__DATA_META__["${key}"]={"schema":"${schema}","version":"1.0.0"};`;
const T = [];
const chk = (label, t, anchor) => { if (uniq(t, anchor) !== 1) fails.push(`${label} 锚点不唯一 ${uniq(t, anchor)}`); };

// 1) build-topics.mjs → topic-index.js
{
  const f = `${A}/scripts/build-topics.mjs`; const t = rd(f);
  const a = `*/${N}window.WB_TOPIC_INDEX = \${JSON.stringify(index, null, 2)};`;
  chk('T1', t, a);
  T.push({ id: 'T1', op: 'replace', file: f, anchor: a, replace: `*/${N}${meta('topic-index', 'workbench/topic-index/v1')}${N}window.WB_TOPIC_INDEX = \${JSON.stringify(index, null, 2)};`, why: 'topic-index.js 前置 meta' });
}
// 2) build-topics.mjs → topic-<code>.js
{
  const f = `${A}/scripts/build-topics.mjs`; const t = rd(f);
  const a = `*/${N}window.WB_TOPICS = window.WB_TOPICS || {};${N}window.WB_TOPICS[\${JSON.stringify(code)}] = \${JSON.stringify(data, null, 2)};`;
  chk('T2', t, a);
  T.push({ id: 'T2', op: 'replace', file: f, anchor: a, replace: `*/${N}window.__DATA_META__=window.__DATA_META__||{};window.__DATA_META__["topic-\${code}"]={"schema":"workbench/topics/v1","version":"1.0.0"};${N}window.WB_TOPICS = window.WB_TOPICS || {};${N}window.WB_TOPICS[\${JSON.stringify(code)}] = \${JSON.stringify(data, null, 2)};`, why: 'topic-<code>.js 前置 meta（6 科）' });
}
// 3) build-topics.mjs → topic-tools.js
{
  const f = `${A}/scripts/build-topics.mjs`; const t = rd(f);
  const a = `*/${N}window.WB_TOPIC_TOOLS = \${JSON.stringify(topicTools, null, 2)};`;
  chk('T3', t, a);
  T.push({ id: 'T3', op: 'replace', file: f, anchor: a, replace: `*/${N}${meta('topic-tools', 'workbench/topic-tools/v1')}${N}window.WB_TOPIC_TOOLS = \${JSON.stringify(topicTools, null, 2)};`, why: 'topic-tools.js 前置 meta' });
}
// 4) build-tri-bridge.mjs → tri-bridge.js
{
  const f = `${A}/scripts/build-tri-bridge.mjs`; const t = rd(f);
  const a = `*/${N}window.WB_TRI_BRIDGE = \${JSON.stringify(data, null, 2)};`;
  chk('T4', t, a);
  T.push({ id: 'T4', op: 'replace', file: f, anchor: a, replace: `*/${N}${meta('tri-bridge', 'workbench/tri-bridge/v1')}${N}window.WB_TRI_BRIDGE = \${JSON.stringify(data, null, 2)};`, why: 'tri-bridge.js 前置 meta' });
}
// 5) extract-sections.mjs → sections-content.js
{
  const f = `${A}/scripts/extract-sections.mjs`; const t = rd(f);
  const a = `const body = 'window.__SECTIONS_CONTENT__=' + JSON.stringify(map) + ';${N}';`;
  chk('T5', t, a);
  T.push({ id: 'T5', op: 'replace', file: f, anchor: a, replace: `const body = '${meta('sections-content', 'workbench/sections-content/v1')}${N}' + 'window.__SECTIONS_CONTENT__=' + JSON.stringify(map) + ';${N}';`, why: 'sections-content.js 前置 meta' });
}
// 6) answer-bank.js（手写数据文件，无生成器）
{
  const f = `${A}/data/answer-bank.js`; const t = rd(f);
  const a = 'window.WB_ANSWER = {';
  chk('T6', t, a);
  T.push({ id: 'T6', op: 'insert-before', file: f, anchor: a, insert: `${meta('answer-bank', 'workbench/answer-bank/v1')}${E}`, why: '手写数据文件：在 window.WB_ANSWER 之前插一行 meta' });
}
// 7) recite-extra.js（手写数据文件，无生成器）
{
  const f = `${A}/data/recite-extra.js`; const t = rd(f);
  const a = 'window.WB_RECITE_EXTRA = {';
  chk('T7', t, a);
  T.push({ id: 'T7', op: 'insert-before', file: f, anchor: a, insert: `${meta('recite-extra', 'workbench/recite-extra/v1')}${E}`, why: '手写数据文件：在 window.WB_RECITE_EXTRA 之前插一行 meta' });
}

if (fails.length === 0) {
  out('candidate-patch-M12C2-root-data-meta.json', {
    schema: 'shouzhong/candidate-patch/v0.1', id: 'M12C2',
    from: '法依程式-大项目 冲刺 20261230（P-400）· build-batch7-patches.mjs',
    date: '2026-12-30', status: '候选（未改应用；写权在 main 线）',
    basis: '总装冲刺令 15:10「清队后自查补交剩余写窗工单」：M12 调查分批的 C 批第二批（根目录剩 12 个 data 文件）',
    owner: 'main线（单写者）',
    title: 'M12-C2：topic-*（8）+ tri-bridge + sections-content + answer-bank + recite-extra 加 __DATA_META__',
    why: '根目录 20 个 data/*.js 缺 schema/version；C1 已交 8 个，本件交剩 12 个（3 个生成器 + 2 个手写文件）',
    targets: T,
    acceptanceCommands: [
      'node 学业工作台/应用/scripts/build-topics.mjs',
      'node 学业工作台/应用/scripts/build-tri-bridge.mjs',
      'node 学业工作台/应用/scripts/extract-sections.mjs',
      'node 学业工作台/应用/scripts/check-generated.mjs',
    ],
    rollback: 'git revert 该提交并重跑 build-topics / build-tri-bridge / extract-sections；两个手写文件删插入的 1 行',
    note: '套补丁后重跑 3 个生成器（不重跑 → check-generated 差 10 个：topic-* 8、tri-bridge、sections-content）；answer-bank / recite-extra 为手写文件，补丁直接插 1 行，不依赖生成器',
  });
}
console.log(JSON.stringify({ ok: fails.length === 0, fails, targets: T.length, wrote: fs.readdirSync(here).filter((x) => x.startsWith('candidate-patch')) }));
process.exit(fails.length === 0 ? 0 : 1);
