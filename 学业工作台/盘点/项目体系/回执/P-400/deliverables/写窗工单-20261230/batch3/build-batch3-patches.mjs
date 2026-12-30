// 批次 3 候选补丁生成器（build-batch3-patches.mjs）——只读 应用/ 原文件，写本目录 5 份 candidate-patch（M0 台账、M1 备份/回滚、M2 一致性提示、M4 id 唯一、M5 版本同步）。
// 用法：node build-batch3-patches.mjs ；exit 0/1
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
let root = here;
while (!fs.existsSync(path.join(root, '学业工作台', '应用'))) root = path.dirname(root);
const A = '学业工作台/应用';
const PS = '学业工作台/盘点/项目体系';
const D = `${PS}/回执/P-400/deliverables`;
const rd = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const eol = (text) => (text.indexOf(String.fromCharCode(13)) >= 0 ? String.fromCharCode(13) + String.fromCharCode(10) : String.fromCharCode(10));
const uniq = (text, anchor) => text.split(anchor).length - 1;
const fails = [];
const out = (file, obj) => { fs.writeFileSync(path.join(here, file), JSON.stringify(obj, null, 2) + '\n'); };
const base = (id, title, why, targets, extra = {}) => ({
  schema: 'shouzhong/candidate-patch/v0.1', id,
  from: '法依程式-大项目 冲刺 20261230（P-400）· build-batch3-patches.mjs',
  date: '2026-12-30', status: '候选（未改应用；写权在 main 线）',
  basis: '总装冲刺令 15:10「清队后按低风险顺序自查补交剩余写窗工单」：迁移回滚 M0—M5 剩余项落成可执行 patch',
  owner: 'main线（单写者）', title, why, targets, ...extra,
});

// —— M0：迁移台账（实跑证据 + 首行）——
out('candidate-patch-M0-migration-ledger.json', base('M0', '迁移回滚 A1—A14 实跑 + 迁移台账首行（MIG-20261230-01）', '机检缺口 #0：migrate-state 无备份/回滚/台账；A1—A14 已在临时目录实跑 17/17（见 result-a1-a14.json）', [
  { id: 'T1', op: 'create', file: `${A}/docs/迁移台账.md`, from: `${D}/P-403/迁移回滚-patch队列-20261230/迁移台账-MIG-20261230-01.md`, why: '人读台账：首行 MIG-20261230-01 + 字段定义指引' },
  { id: 'T2', op: 'create', file: `${A}/docs/迁移台账.jsonl`, from: `${D}/P-403/迁移回滚-patch队列-20261230/a1-a14-ledger.jsonl`, why: '机读台账：一条迁移一行（10 字段）' },
], {
  evidence: { a1ToA14: `${D}/P-403/迁移回滚-patch队列-20261230/result-a1-a14.json`, runner: `${D}/P-403/迁移回滚-patch队列-20261230/run-a1-a14.mjs` },
  acceptanceCommands: [
    `node ${D}/P-403/迁移回滚-patch队列-20261230/run-a1-a14.mjs`,
    'node 学业工作台/应用/scripts/check-state.mjs',
  ],
  rollback: 'git revert 合入提交；或删 应用/docs/迁移台账.md 与 .jsonl（实跑只在 %TEMP%，未触真实用户状态）',
}));

// —— M1：migrate-state 加 --backup / --rollback / --expect ——
{
  const f = `${A}/scripts/migrate-state.mjs`;
  const t = rd(f);
  const E = eol(t);
  const a1 = "import { pathToFileURL } from 'node:url';" + E;
  const i1 = "import crypto from 'node:crypto';" + E;
  const a2 = "  const outFile = readFlag('--out') || '';" + E;
  const i2 = [
    "  const backupFile = readFlag('--backup') || '';",
    "  const rollbackFile = readFlag('--rollback') || '';",
    "  const expectSha = readFlag('--expect') || '';",
    "  const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');",
    '  if (rollbackFile) {',
    '    try {',
    "      const backup = fs.readFileSync(path.resolve(rollbackFile));",
    '      const got = sha256(backup);',
    '      if (expectSha && got !== expectSha) throw new Error(`备份哈希不符：期望 ${expectSha} 实得 ${got}`);',
    '      if (outFile) {',
    "        if (path.resolve(outFile) === path.resolve(rollbackFile)) throw new Error('回滚输出不得等于备份文件');",
    '        fs.writeFileSync(path.resolve(outFile), backup);',
    '        console.log(`已回滚（sha256 ${got}）：${outFile}`);',
    '      } else {',
    "        process.stdout.write(backup.toString('utf8'));",
    '      }',
    '      process.exit(0);',
    '    } catch (error) {',
    '      console.error(`回滚失败：${error.message}`);',
    '      process.exit(1);',
    '    }',
    '  }',
    E,
  ].join(E);
  const a3 = "    const text = fs.readFileSync(path.resolve(inFile), 'utf8');" + E;
  const i3 = [
    '    if (backupFile) {',
    "      if (path.resolve(backupFile) === path.resolve(inFile)) throw new Error('备份路径不得等于输入路径');",
    '      fs.copyFileSync(path.resolve(inFile), path.resolve(backupFile));',
    '      console.log(`已备份（sha256 ${sha256(fs.readFileSync(path.resolve(backupFile)))}）：${backupFile}`);',
    '    }',
  ].join(E) + E;
  for (const a of [a1, a2, a3]) if (uniq(t, a) !== 1) fails.push('M1 锚点不唯一 ' + a.slice(0, 40));
  out('candidate-patch-M1-migrate-backup-rollback.json', base('M1', 'migrate-state 加 --backup / --rollback / --expect（脚本级证据，可选）', '机检缺口 #0 延伸：备份/回滚目前靠执行人手工复制；加 CLI 参数保持默认行为不变', [
    { id: 'T1', op: 'insert-after', file: f, anchor: a1, insert: i1, why: '引入 crypto 算 sha256' },
    { id: 'T2', op: 'insert-after', file: f, anchor: a2, insert: i2, why: '解析 --backup/--rollback/--expect；--rollback 先于迁移处理（哈希不符/输出=备份即退 1）' },
    { id: 'T3', op: 'insert-after', file: f, anchor: a3, insert: i3, why: '迁移前复制输入到备份并打印 sha256（路径=输入即退 1）' },
  ], {
    acceptanceCommands: [
      'node 学业工作台/应用/scripts/check-state.mjs',
      'node -e "const {spawnSync}=require(\'child_process\');const r=spawnSync(process.execPath,[\'学业工作台/应用/scripts/migrate-state.mjs\',\'--help\']);console.log(r.status)"',
    ],
    rollback: 'git revert 该提交；默认路径（无新参数）行为不变，check-state 7 项为回归基线',
  }));
}

// —— M2：relay-dispatch 加「总表 status 与状态文件不一致」提示（不改值、不报错）——
{
  const f = `${PS}/relay-dispatch.mjs`;
  const t = rd(f);
  const E = eol(t);
  const a = "  console.log(`项目体系校验 PASS：项目 ${projects.length} 个";
  if (uniq(t, a) !== 1) fails.push('M2 锚点不唯一');
  const i = [
    '  const statusMismatch = projects.filter((p) => stateByProject.get(p.id) && stateByProject.get(p.id).status !== p.status);',
    '  if (statusMismatch.length) console.log(`提示：项目总表 status 与 状态/*.json 不一致 ${statusMismatch.length} 个（总表 status 为立项初始状态，现行状态以状态文件为准；build-mindmap 已按状态文件取）：${statusMismatch.slice(0, 8).map((p) => p.id).join(\'、\')}${statusMismatch.length > 8 ? \' 等\' : \'\'}`);',
  ].join(E) + E;
  out('candidate-patch-M2-relay-status-notice.json', base('M2', 'relay-dispatch --check 加「总表 status 与状态文件不一致」提示（非致命）', '只读实测：39/50 项目总表 status ≠ 状态文件；build-mindmap 已按状态文件取（实读 L22/L38/L48 用 enriched projects），缺的只是提示', [
    { id: 'T1', op: 'insert-before', file: f, anchor: a, insert: i, why: '在 PASS 行之前打印不一致提示；不 push errors、不改总表' },
  ], {
    acceptanceCommands: ['node 学业工作台/盘点/项目体系/relay-dispatch.mjs --check'],
    rollback: 'git revert 该提交；或删插入的 2 行',
  }));
}

// —— M4：validate-content 64 表 id 唯一 ——
{
  const f = '学业工作台/content/scripts/validate-content.mjs';
  const t = rd(f);
  const E = eol(t);
  const a = [
    'for (const t of tables.tables || []) {',
    "  if (!t.id) errors.push('build table without id');",
    '  if (!Array.isArray(t.rows)) errors.push(`${t.id}: rows not array`);',
    '}',
  ].join(E) + E;
  if (uniq(t, a) !== 1) fails.push('M4 锚点不唯一');
  const r = [
    'const seenTableIds = new Set();',
    'for (const t of tables.tables || []) {',
    "  if (!t.id) errors.push('build table without id');",
    '  else if (seenTableIds.has(t.id)) errors.push(`build table id 重复: ${t.id}`);',
    '  else seenTableIds.add(t.id);',
    '  if (!Array.isArray(t.rows)) errors.push(`${t.id}: rows not array`);',
    '}',
  ].join(E) + E;
  out('candidate-patch-M4-validate-content-table-ids.json', base('M4', 'validate-content 加 64 表 id 唯一断言', '机检缺口 #1：validate-content 只查非空不查重复；实测 64/64 唯一，加断言不会误伤', [
    { id: 'T1', op: 'replace', file: f, anchor: a, replace: r, why: '加 seenTableIds 集合；重复 id 计 errors' },
  ], {
    acceptanceCommands: ['node 学业工作台/content/scripts/validate-content.mjs'],
    rollback: 'git revert 该提交；或还原为原 4 行循环',
  }));
}

// —— M5：engineering-ledger 版本 + 两份文档同步 ——
{
  const fl = `${A}/contracts/engineering-ledger.json`;
  const tl = rd(fl);
  const a1 = '  "version": "6.0.1-M5D178",';
  if (uniq(tl, a1) !== 1) fails.push('M5 ledger 锚点不唯一');
  const targets = [{ id: 'T1', op: 'replace', file: fl, anchor: a1, replace: '  "version": "6.1.0-M5D179",', why: '对齐 VERSION 6.1.0-M5D179（ledger 无生成器，手改）' }];
  const f2 = `${A}/docs/架构总纲.md`;
  const t2 = rd(f2);
  const a2 = '（当前 `6.0.1-M5D178`）';
  if (uniq(t2, a2) !== 1) fails.push('M5 架构总纲锚点不唯一');
  targets.push({ id: 'T2', op: 'replace', file: f2, anchor: a2, replace: '（当前 `6.1.0-M5D179`）', why: '文档版本同步（check-generated 三份文档版本同步门）' });
  const f3 = `${A}/docs/一源多站.md`;
  const t3 = rd(f3);
  const a3 = '- 口径版本：6.0.1-M5D178';
  if (uniq(t3, a3) !== 1) fails.push('M5 一源多站锚点不唯一');
  targets.push({ id: 'T3', op: 'replace', file: f3, anchor: a3, replace: '- 口径版本：6.1.0-M5D179', why: '文档版本同步' });
  out('candidate-patch-M5-engineering-ledger-version.json', base('M5', 'engineering-ledger 版本对齐 VERSION（6.1.0-M5D179）+ 两份文档同步', '机检缺口 #4：ledger 6.0.1-M5D178 落后 VERSION 6.1.0-M5D179；改后须过 check-generated', targets, {
    acceptanceCommands: ['node 学业工作台/应用/scripts/check-generated.mjs', 'node 学业工作台/应用/scripts/check-architecture.mjs'],
    rollback: 'git revert 该提交；三处版本字符串回退即复原',
  }));
}

console.log(JSON.stringify({ ok: fails.length === 0, fails, wrote: fs.readdirSync(here).filter((x) => x.startsWith('candidate-patch')) }));
process.exit(fails.length ? 1 : 0);
