// 批次 2 候选补丁生成器（build-batch2-patches.mjs）——只读 应用/ 与 content/ 原文件，写本目录 6 份 candidate-patch。
// 用法：node build-batch2-patches.mjs ；exit 0/1
// 覆盖：M8 check-refs 工具断言｜M9 panel-slots owner 合法断言｜M10 文档漂移｜M11 gate-catalog 占位+cwd｜M13 64 表 owner/version｜M14 check-connect 六科样本
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
let root = here;
while (!fs.existsSync(path.join(root, '学业工作台', '应用'))) root = path.dirname(root);
const A = '学业工作台/应用';
const C = '学业工作台/content';
const rd = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const uniq = (text, anchor) => text.split(anchor).length - 1;
const eol = (text) => (text.indexOf(String.fromCharCode(13)) >= 0 ? String.fromCharCode(13) + String.fromCharCode(10) : String.fromCharCode(10));
const base = (id, title, why, targets, extra = {}) => ({
  schema: 'shouzhong/candidate-patch/v0.1',
  id,
  from: '法依程式-大项目 长跑批次 20261230（P-400）· build-batch2-patches.mjs',
  date: '2026-12-30',
  status: '候选（未改应用/content；写权在 main 线）',
  basis: `总装长跑批次令 14:55 第 3 条：批次 2 低风险治理脚本与总表口径 patch 文件（${id}）`,
  owner: 'main线（单写者）',
  title,
  why,
  targets,
  ...extra,
});
const fails = [];
const out = (file, obj) => { fs.writeFileSync(path.join(here, file), JSON.stringify(obj, null, 2) + '\n'); };

// —— M8：check-refs 加「契约 tool.* → DATA.tools」断言 ——
{
  const f = `${A}/scripts/check-refs.mjs`;
  const t = rd(f);
  const anchor = "const labels = { tools: '工具 id',";
  if (uniq(t, anchor) !== 1) fails.push('M8 锚点不唯一');
  const insert = [
    '// 契约 module-contract tool.* → DATA.tools（M8；清账裁决 §2.4：tool.console 归工具壳，列例外）',
    '{',
    "  const mcFile = path.join(APP, 'contracts', 'module-contract.json');",
    '  if (fs.existsSync(mcFile)) {',
    '    const mc = readJson(mcFile);',
    "    const EXEMPT = new Set(['tool.console']);",
    "    const missing = (mc.modules || []).filter((m) => String(m.id || '').startsWith('tool.') && !EXEMPT.has(m.id)).map((m) => String(m.id).slice(5)).filter((id) => !toolIds.has(id));",
    "    for (const id of missing) add('tools', 'module-contract.modules', 'tool.' + id);",
    "    if (!missing.length) console.log('PASS 契约 tool.* 模块均能在 DATA.tools 找到（例外 tool.console 归工具壳）');",
    '  }',
    '}',
    '',
  ].join('\n');
  out('candidate-patch-M8-checkrefs-tools.json', base('M8', 'check-refs 加「契约 tool.* → DATA.tools」断言（tool.console 例外）', '机检缺口 #6：契约 22 工具 vs DATA 21，差 tool.console；口径已裁（归工具壳），缺断言', [{ id: 'T1', op: 'insert-before', file: f, anchor, insert, why: '在输出统计之前把契约 tool.* 映射到 DATA.tools；缺一个即计悬空 → exit 1' }], {
    acceptanceCommands: ['node 学业工作台/应用/scripts/check-refs.mjs'],
    rollback: 'git revert 该提交；或删插入的 12 行块',
  }));
}

// —— M9：check-architecture 加 panel-slots owner 合法性断言 ——
{
  const f = `${A}/scripts/check-architecture.mjs`;
  const t = rd(f);
  const anchor = "check(new Set(slotKeys).size === slotKeys.length && (slots.groups || []).every((g) => g.sel && g.item && g.owner), '槽位 key 唯一且字段齐全', '槽位 key 重复或缺 sel/item/owner');\n";
  if (uniq(t, anchor) !== 1) fails.push('M9 锚点不唯一');
  const insert = [
    'const ownerSet = new Set([...owners, ...((mc && mc.modules) || []).map((m) => m.id)]);',
    "check((slots.groups || []).every((g) => ownerSet.has(g.owner)), '槽位 owner 合法（属 module-contract owners 或模块 id）', '非法 owner：' + (slots.groups || []).filter((g) => !ownerSet.has(g.owner)).map((g) => g.key + ':' + g.owner).join(', '));",
    '',
  ].join('\n');
  out('candidate-patch-M9-arch-slots-owner.json', base('M9', 'panel-slots owner 合法性断言', '机检缺口 #7：check-architecture:75 只查非空；实测 16 组中 8 组 owner 为 view.* 模块 id，故合法集＝owners ∪ 模块 id', [{ id: 'T1', op: 'insert-after', file: f, anchor, insert, why: '紧跟槽位字段齐全断言之后加合法性断言' }], {
    acceptanceCommands: ['node 学业工作台/应用/scripts/check-architecture.mjs'],
    rollback: 'git revert 该提交；或删插入的 2 行',
  }));
}

// —— M10：文档漂移一句 ——
{
  const f = `${A}/docs/对象连接总表.md`;
  const t = rd(f);
  const anchor = '；已加入 `scripts/check-all.ps1`；真实浏览器可用';
  if (uniq(t, anchor) !== 1) fails.push('M10 锚点不唯一');
  const replace = '（`scripts/check-bridges.mjs` 属技能分包，未入 `scripts/check-all.ps1`；实读该文件不存在于应用 scripts/）；真实浏览器可用';
  out('candidate-patch-M10-doc-bridges.json', base('M10', '对象连接总表:79 改一句（check-bridges 属技能分包，未入 check-all）', '机检缺口 #8：文档称 check-bridges 已入 check-all，实测应用 scripts/ 无该文件', [{ id: 'T1', op: 'replace', file: f, anchor, replace, why: '只改这一句，不改实现' }], {
    acceptanceCommands: ['node -e "const s=require(\'fs\').readFileSync(\'学业工作台/应用/docs/对象连接总表.md\',\'utf8\');console.log(s.includes(\'属技能分包\')?"PASS":"FAIL")"'],
    rollback: 'git revert 该句',
  }));
}

// —— M11：gate-catalog 补 cwd + 展开占位 ——
{
  const f = `${A}/contracts/gate-catalog.json`;
  const t = rd(f);
  const cat = JSON.parse(t);
  const targets = [];
  let i = 0;
  for (const g of cat.gates) {
    i += 1;
    const anchor = `"id": "${g.id}",` + eol(t);
    if (uniq(t, anchor) !== 1) { fails.push(`M11 锚点不唯一 ${g.id}`); continue; }
    targets.push({ id: `T${i}`, op: 'insert-after', file: f, anchor, insert: '      "cwd": "学业工作台/应用",' + eol(t), why: `第 ${i} 门 cwd` });
  }
  const ph = '--out <临时目录>/shouzhong-d05-verify';
  if (uniq(t, ph) !== 1) fails.push('M11 占位锚点不唯一');
  targets.push({ id: 'T29', op: 'replace', file: f, anchor: ph, replace: '--out %TEMP%/shouzhong-d05-verify', why: '展开占位（与 check-all.ps1 第 28 项 $env:TEMP 口径一致）' });
  out('candidate-patch-M11-gate-catalog.json', base('M11', 'gate-catalog 28 门补 cwd + 展开「临时目录」占位', '机检缺口 #10：按 catalog 复跑会失败；实测 28/28 无 cwd 字段、1 项 cmd 含占位', targets, {
    acceptanceCommands: ['node -e "const g=JSON.parse(require(\'fs\').readFileSync(\'学业工作台/应用/contracts/gate-catalog.json\',\'utf8\')).gates;console.log(g.length, g.filter(x=>!x.cwd).length, g.filter(x=>JSON.stringify(x).includes(\'<临时目录>\')).length)"'],
    rollback: 'git revert 该契约提交；或删 28 行 cwd 并还原占位',
  }));
}

// —— M13：64 表补 owner/version（verifiedAt 留 null 不编造）——
{
  const f = `${C}/build/tables.json`;
  const t = rd(f);
  const tb = JSON.parse(t).tables;
  const targets = tb.map((x, n) => {
    const anchor = `      "id": "${x.id}",` + eol(t);
    if (uniq(t, anchor) !== 1) fails.push(`M13 锚点不唯一 ${x.id}`);
    return { id: `T${n + 1}`, op: 'insert-after', file: f, anchor, insert: '      "owner": "main线（单写者）",' + eol(t) + '      "version": "1.0.0",' + eol(t) + '      "verifiedAt": null,' + eol(t), why: `${x.id} 补 owner/version；verifiedAt 未核 → null（不编造日期）` };
  });
  out('candidate-patch-M13-tables-meta.json', base('M13', '64 表补 owner/version（verifiedAt 未核 → null）', '机检缺口 #2：64 表 owner/version/verifiedAt 0/64；E01 口径待用户裁，故 verifiedAt 不填日期只填 null', targets, {
    acceptanceCommands: ['node -e "const t=JSON.parse(require(\'fs\').readFileSync(\'学业工作台/content/build/tables.json\',\'utf8\')).tables;console.log(t.length, t.filter(x=>x.owner).length, t.filter(x=>x.version).length, t.filter(x=>\'verifiedAt\' in x).length)"'],
    rollback: 'git revert 该数据提交；或删 64×3 行',
    note: 'verifiedAt=null 表示未核；E01 判据口径（参考层 64 表 or 运行数据域）仍待用户裁定，裁完再决定是否填日期或改判据',
  }));
}

// —— M14：check-connect 扩为六科 + 逻辑与思维样本 ——
{
  const f = `${A}/scripts/check-connect.mjs`;
  const t = rd(f);
  const anchor = "const keys = (g) => g.items.map((x) => x.id || x.href || x.action);" + eol(t);
  if (uniq(t, anchor) !== 1) fails.push('M14 锚点不唯一');
  const insert = [
    '// 六科 + 逻辑与思维：全学科交叉样本（M14；原样本只测 HX/WL）',
    'for (const code of Object.keys(SUBJECT_CODE)) {',
    "  const gs = connect.groups('#/subject/' + code);",
    '  ok(gs.length >= 5, `学科 ${code} 全局连接分组不足（${gs.length}）`);',
    "  ok(gs.some((g) => g.id === 'labs') && gs.some((g) => g.id === 'context-objects') && gs.some((g) => g.id === 'panels'), `学科 ${code} 缺少 labs/context-objects/panels 分组`);",
    "  ok(groupOf('#/subject/' + code, 'labs').items.length >= 3, `学科 ${code} 本科连接不足 3 条`);",
    "  ok(groupOf('#/subject/' + code, 'context-objects').items.some((x) => x.href === '#figures/' + code), `学科 ${code} 缺少本科配图库连接`);",
    "  ok(groupOf('#/subject/' + code, 'context-objects').items.some((x) => x.href === '#map/' + code), `学科 ${code} 缺少本科逻辑地图连接`);",
    '}',
    '',
  ].join('\n');
  out('candidate-patch-M14-connect-six-subjects.json', base('M14', 'check-connect 固定样本（仅 HX/WL）→ 六科 + 逻辑与思维循环样本', '机检缺口 #9：其他科连接错误会漏检；先 Q1 合入再套本补丁（同文件）', [{ id: 'T1', op: 'insert-after', file: f, anchor, insert, why: '在 WB.connect 暴露断言之后追加全学科循环' }], {
    acceptanceCommands: ['node 学业工作台/应用/scripts/check-connect.mjs'],
    rollback: 'git revert 该提交；或删插入的 11 行',
    dependsOn: ['Q1'],
  }));
}

console.log(JSON.stringify({ ok: fails.length === 0, fails, wrote: fs.readdirSync(here).filter((x) => x.startsWith('candidate-patch-M')) }));
process.exit(fails.length ? 1 : 0);
