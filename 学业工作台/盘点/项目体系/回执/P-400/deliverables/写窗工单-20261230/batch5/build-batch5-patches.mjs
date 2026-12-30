// 批次 5 候选补丁生成器（build-batch5-patches.mjs）——M12-A（card-content 44）与 M12-B（subview 37）：生成器输出头加 __DATA_META__（schema/version）。
// 用法：node build-batch5-patches.mjs ；exit 0/1
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
let root = here;
while (!fs.existsSync(path.join(root, '学业工作台', '应用'))) root = path.dirname(root);
const A = '学业工作台/应用';
const rd = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const eol = (text) => (text.indexOf(String.fromCharCode(13)) >= 0 ? String.fromCharCode(13) + String.fromCharCode(10) : String.fromCharCode(10));
const uniq = (text, anchor) => text.split(anchor).length - 1;
const fails = [];
const out = (file, obj) => { fs.writeFileSync(path.join(here, file), JSON.stringify(obj, null, 2) + '\n'); };
const base = (id, title, why, targets, extra = {}) => ({
  schema: 'shouzhong/candidate-patch/v0.1', id,
  from: '法依程式-大项目 冲刺 20261230（P-400）· build-batch5-patches.mjs',
  date: '2026-12-30', status: '候选（未改应用；写权在 main 线）',
  basis: '总装冲刺令 15:10「清队后自查补交剩余写窗工单」：M12 调查分批的 A 批（card-content 44）与 B 批（subview 37）',
  owner: 'main线（单写者）', title, why, targets, ...extra,
});
const BS = String.fromCharCode(92); // 反斜杠，用于构造源码里的 \n 字面量

// —— M12-A：build-data.mjs 的 card-content 输出头 ——
{
  const f = `${A}/scripts/build-data.mjs`;
  const t = rd(f);
  const E = eol(t);
  const anchor = "  const body = 'window.__CARD_CONTENT__ = window.__CARD_CONTENT__ || {};" + BS + "n' +" + E + "    `window.__CARD_CONTENT__[${JSON.stringify(boardId)}] = ${stable(cards, null)};" + BS + "n`;" + E;
  if (uniq(t, anchor) !== 1) fails.push('M12A 锚点不唯一 ' + uniq(t, anchor));
  const replace = [
    "  const body = 'window.__CARD_CONTENT__ = window.__CARD_CONTENT__ || {};" + BS + "n' +",
    "    'window.__DATA_META__ = window.__DATA_META__ || {};" + BS + "n' +",
    '    `window.__DATA_META__["card-content/${boardId}"] = {"schema":"workbench/card-content/v1","version":"1.0.0"};' + BS + 'n` +',
    "    `window.__CARD_CONTENT__[${JSON.stringify(boardId)}] = ${stable(cards, null)};" + BS + "n`;",
  ].join(E) + E;
  out('candidate-patch-M12A-card-content-meta.json', base('M12A', 'build-data.mjs：card-content 每个文件加 __DATA_META__（schema workbench/card-content/v1 + version 1.0.0）', 'M12 调查：card-content 44 文件 0 含 schema/version；不改既有 __CARD_CONTENT__ 结构，只多挂一个 __DATA_META__ 全局表', [
    { id: 'T1', op: 'replace', file: f, anchor, replace, why: '在 card-content 模块体最前面多写一行 __DATA_META__（不改 __CARD_CONTENT__ 结构，消费方零改动）' },
  ], {
    acceptanceCommands: ['node 学业工作台/应用/scripts/build-data.mjs', 'node 学业工作台/应用/scripts/check-generated.mjs'],
    rollback: 'git revert 该提交并重跑 node scripts/build-data.mjs（生成物回到无 meta 版本）；或只 revert 生成器',
    note: '套补丁后必须重跑 build-data.mjs（44 个 card-content 生成物会多 1 行 meta；不重跑则 check-generated 的「data（data.js / card-content）」行会差 44 个）',
  }));
}

// —— M12-B：subview 生成器输出头（build-subview.mjs 31 文件 + build-textbook.mjs 6 个 textbook-*.js）——
{
  const f = `${A}/scripts/build-subview.mjs`;
  const t = rd(f);
  const E = eol(t);
  const anchor = "  const body = `window.__SUBVIEW__ = window.__SUBVIEW__ || {};" + BS + "nwindow.__SUBVIEW__[${JSON.stringify(id)}] = ${JSON.stringify(payload)};" + BS + "n`;" + E;
  if (uniq(t, anchor) !== 1) fails.push('M12B 锚点不唯一 ' + uniq(t, anchor));
  const replace = "  const body = `window.__DATA_META__ = window.__DATA_META__ || {};" + BS + 'nwindow.__DATA_META__["subview/${id}"] = {"schema":"workbench/subview/v1","version":"1.0.0"};' + BS + 'nwindow.__SUBVIEW__ = window.__SUBVIEW__ || {};' + BS + "nwindow.__SUBVIEW__[${JSON.stringify(id)}] = ${JSON.stringify(payload)};" + BS + "n`;" + E;
  const f2 = `${A}/scripts/build-textbook.mjs`;
  const t2 = rd(f2);
  const E2 = eol(t2);
  const a2 = "  fs.writeFileSync(rel, `window.__SUBVIEW__=window.__SUBVIEW__||{};window.__SUBVIEW__[${JSON.stringify('textbook-' + code)}]=${JSON.stringify(data)};" + BS + "n`);" + E2;
  if (uniq(t2, a2) !== 1) fails.push('M12B textbook 锚点不唯一 ' + uniq(t2, a2));
  const r2 = "  fs.writeFileSync(rel, `window.__DATA_META__=window.__DATA_META__||{};window.__DATA_META__[\"subview/textbook-${code}\"]={\"schema\":\"workbench/subview/v1\",\"version\":\"1.0.0\"};window.__SUBVIEW__=window.__SUBVIEW__||{};window.__SUBVIEW__[${JSON.stringify('textbook-' + code)}]=${JSON.stringify(data)};" + BS + "n`);" + E2;
  out('candidate-patch-M12B-subview-meta.json', base('M12B', 'subview 生成器输出头加 __DATA_META__（build-subview.mjs + build-textbook.mjs）', 'M12 调查：subview 37 文件 0 含 schema/version；37 = build-subview 31（deepen/exam/map/teach/method/model/experiment/grammar/guwen/vocab/writing）+ build-textbook 6（textbook-*）', [
    { id: 'T1', op: 'replace', file: f, anchor, replace, why: 'build-subview：subview 模块体最前面多写一行 __DATA_META__（不改 __SUBVIEW__ 结构）' },
    { id: 'T2', op: 'replace', file: f2, anchor: a2, replace: r2, why: 'build-textbook：textbook-*.js 同一行前置 __DATA_META__（不改 __SUBVIEW__ 结构）' },
  ], {
    acceptanceCommands: ['node 学业工作台/应用/scripts/build-subview.mjs', 'node 学业工作台/应用/scripts/build-textbook.mjs 学业工作台/应用', 'node 学业工作台/应用/scripts/check-generated.mjs'],
    rollback: 'git revert 该提交并重跑 build-subview.mjs 与 build-textbook.mjs',
    note: '套补丁后必须重跑 build-subview.mjs（31 个 subview）与 build-textbook.mjs（6 个 textbook-*）；不重跑则 check-generated 会差 37 个',
  }));
}

console.log(JSON.stringify({ ok: fails.length === 0, fails, wrote: fs.readdirSync(here).filter((x) => x.startsWith('candidate-patch')) }));
process.exit(fails.length ? 1 : 0);
