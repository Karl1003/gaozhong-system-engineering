// 批次 6 候选补丁生成器（build-batch6-patches.mjs）——M12-C 第一批：6 个生成器 → 8 个根目录 data 文件加 __DATA_META__。
// 用法：node build-batch6-patches.mjs ；exit 0/1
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
const fails = [];
const out = (file, obj) => { fs.writeFileSync(path.join(here, file), JSON.stringify(obj, null, 2) + '\n'); };
const base = (id, title, why, targets, extra = {}) => ({
  schema: 'shouzhong/candidate-patch/v0.1', id,
  from: '法依程式-大项目 冲刺 20261230（P-400）· build-batch6-patches.mjs',
  date: '2026-12-30', status: '候选（未改应用；写权在 main 线）',
  basis: '总装冲刺令 15:10「清队后自查补交剩余写窗工单」：M12 调查分批的 C 批第一批（根目录 20 文件里的 8 个）',
  owner: 'main线（单写者）', title, why, targets, ...extra,
});
const meta = (key, schema) => `window.__DATA_META__=window.__DATA_META__||{};window.__DATA_META__["${key}"]={"schema":"${schema}","version":"1.0.0"};`;
const add = (file, id, key, schema, anchor, replace) => {
  const t = rd(file);
  if (uniq(t, anchor) !== 1) { fails.push(`${id} 锚点不唯一 ${uniq(t, anchor)}`); return null; }
  return { id, op: 'replace', file, anchor, replace, why: `${key} 前置 ${schema}` };
};
const targets = [];

// 1) assistant-admission.js ← build-assistant-admission.mjs
targets.push(add(`${A}/scripts/build-assistant-admission.mjs`, 'T1', 'assistant-admission', 'workbench/assistant-admission/v1',
  `*/${N}window.WB_ASSIST_ADMISSION = ' + JSON.stringify(map) + ';${N}';`,
  `*/${N}${meta('assistant-admission', 'workbench/assistant-admission/v1')}${N}window.WB_ASSIST_ADMISSION = ' + JSON.stringify(map) + ';${N}';`));
// 2) recitation-policy.js ← build-recitation.mjs
targets.push(add(`${A}/scripts/build-recitation.mjs`, 'T2', 'recitation-policy', 'workbench/recitation-policy/v1',
  `*/${N}window.WB_RECITATION_POLICY = ' + JSON.stringify(payload, null, 2) + ';${N}';`,
  `*/${N}${meta('recitation-policy', 'workbench/recitation-policy/v1')}${N}window.WB_RECITATION_POLICY = ' + JSON.stringify(payload, null, 2) + ';${N}';`));
// 3) figures.js ← build-figures.mjs（模板字符串内）
targets.push(add(`${A}/scripts/build-figures.mjs`, 'T3', 'figures', 'workbench/figures/v1',
  'window.WB_FIGURES = ${JSON.stringify(map, null, 0)};',
  `${meta('figures', 'workbench/figures/v1')}${N}window.WB_FIGURES = \${JSON.stringify(map, null, 0)};`));
// 4) card-book.js ← build-card-book.mjs
targets.push(add(`${A}/scripts/build-card-book.mjs`, 'T4', 'card-book', 'workbench/card-book/v1',
  "const body = 'window.__CARD_BOOK__=' + JSON.stringify(map) + ';" + N + "';",
  "const body = '" + meta('card-book', 'workbench/card-book/v1') + N + "' + 'window.__CARD_BOOK__=' + JSON.stringify(map) + ';" + N + "';"));
// 5) face.js ← build-face.mjs
targets.push(add(`${A}/scripts/build-face.mjs`, 'T5', 'face', 'workbench/face/v1',
  "const text = 'window.WB_FACE = ' + JSON.stringify(payload, null, 2) + ';" + N + "';",
  "const text = '" + meta('face', 'workbench/face/v1') + N + "' + 'window.WB_FACE = ' + JSON.stringify(payload, null, 2) + ';" + N + "';"));
// 6) engineering-library.js ← build-face.mjs
targets.push(add(`${A}/scripts/build-face.mjs`, 'T6', 'engineering-library', 'workbench/engineering-library/v1',
  "const libText = 'window.WB_ENGINEERING_LIBRARY = ' + JSON.stringify(libDoc, null, 2) + ';" + N + "';",
  "const libText = '" + meta('engineering-library', 'workbench/engineering-library/v1') + N + "' + 'window.WB_ENGINEERING_LIBRARY = ' + JSON.stringify(libDoc, null, 2) + ';" + N + "';"));
// 7) card-brief.js ← build-card-brief.mjs（模板字符串）
targets.push(add(`${A}/scripts/build-card-brief.mjs`, 'T7', 'card-brief', 'workbench/card-brief/v1',
  'window.WB_CARD_BRIEF = ${JSON.stringify(briefOut)};',
  `${meta('card-brief', 'workbench/card-brief/v1')}${N}window.WB_CARD_BRIEF = \${JSON.stringify(briefOut)};`));
// 8) resources.js ← build-card-brief.mjs（模板字符串）
targets.push(add(`${A}/scripts/build-card-brief.mjs`, 'T8', 'resources', 'workbench/resources/v1',
  'window.WB_RESOURCES = ${JSON.stringify(resOut)};',
  `${meta('resources', 'workbench/resources/v1')}${N}window.WB_RESOURCES = \${JSON.stringify(resOut)};`));

const ok = targets.filter(Boolean);
if (ok.length === 8) {
  out('candidate-patch-M12C1-root-data-meta.json', base('M12C1', 'M12-C 第一批：6 个生成器 → 8 个根目录 data 文件加 __DATA_META__', 'M12 调查：根目录 20 个 data/*.js 缺 schema/version；第一批取 6 个生成器产出的 8 个文件（assistant-admission、recitation-policy、figures、card-book、face、engineering-library、card-brief、resources）', ok, {
    acceptanceCommands: [
      'node 学业工作台/应用/scripts/build-assistant-admission.mjs',
      'node 学业工作台/应用/scripts/build-recitation.mjs',
      'node 学业工作台/应用/scripts/build-figures.mjs',
      'node 学业工作台/应用/scripts/build-card-book.mjs',
      'node 学业工作台/应用/scripts/build-face.mjs',
      'node 学业工作台/应用/scripts/build-card-brief.mjs',
      'node 学业工作台/应用/scripts/check-generated.mjs',
    ],
    rollback: 'git revert 该提交并重跑上述 6 个生成器',
    note: '套补丁后必须重跑 6 个生成器（不重跑 → check-generated 差 8 个）；第二批（answer-bank、sections-content、recite-extra、topic-* 9 个、tri-bridge）另出',
  }));
}
console.log(JSON.stringify({ ok: fails.length === 0 && ok.length === 8, fails, targets: ok.length, wrote: fs.readdirSync(here).filter((x) => x.startsWith('candidate-patch')) }));
process.exit(fails.length === 0 && ok.length === 8 ? 0 : 1);
