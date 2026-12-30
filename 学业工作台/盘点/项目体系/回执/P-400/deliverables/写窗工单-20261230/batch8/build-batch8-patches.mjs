// 批次 8 候选补丁生成器（build-batch8-patches.mjs）——M12-D：check-generated.mjs 加一行「data 文件含 schema/version」。
// 用法：node build-batch8-patches.mjs ；exit 0/1
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
let root = here;
while (!fs.existsSync(path.join(root, '学业工作台', '应用'))) root = path.dirname(root);
const f = '学业工作台/应用/scripts/check-generated.mjs';
const t = fs.readFileSync(path.join(root, f), 'utf8');
const E = t.indexOf(String.fromCharCode(13)) >= 0 ? String.fromCharCode(13) + String.fromCharCode(10) : String.fromCharCode(10);
const anchor = 'for (const r of rows) console.log(`${r.pass ? \'PASS\' : \'FAIL\'} ${r.name}：${r.detail}`);' + E;
const n = t.split(anchor).length - 1;
if (n !== 1) { console.error(JSON.stringify({ ok: false, hits: n })); process.exit(1); }
const insert = [
  '// M12-D：data 文件须带 schema/version（或生成器前置的 __DATA_META__）——依赖 M12A/M12B/M12C1/M12C2 已合入',
  '{',
  "  const dataDir = path.join(APP, 'data');",
  '  const missing = [];',
  '  let total = 0;',
  '  const walk = (dir) => {',
  '    for (const name of fs.readdirSync(dir)) {',
  '      const p = path.join(dir, name);',
  '      if (fs.statSync(p).isDirectory()) walk(p);',
  "      else if (name.endsWith('.js') || name.endsWith('.json')) {",
  '        total += 1;',
  "        const body = fs.readFileSync(p, 'utf8');",
  '        if (!/__DATA_META__|["\']?schema["\']?\\s*:/.test(body)) missing.push(path.relative(dataDir, p));',
  '      }',
  '    }',
  '  };',
  '  walk(dataDir);',
  "  rows.push({ name: 'data 文件含 schema/version（M12）', pass: missing.length === 0, detail: missing.length ? `缺 ${missing.length}/${total}：${missing.slice(0, 5).join('、')}` : `${total}/${total} 带 schema/version 或 __DATA_META__` });",
  '}',
  '',
].join(E);
const patch = {
  schema: 'shouzhong/candidate-patch/v0.1',
  id: 'M12D',
  from: '法依程式-大项目 冲刺 20261230（P-400）· build-batch8-patches.mjs',
  date: '2026-12-30',
  status: '候选（未改应用；写权在 main 线）',
  basis: '总装冲刺令 15:10：M12 调查分批的 D 批（闸门断言）',
  owner: 'main线（单写者）',
  title: 'check-generated 加一行「data 文件含 schema/version（M12）」',
  why: 'M12A/B/C1/C2 已让 146 个 data 文件带 schema/version 或 __DATA_META__；加断言防回退',
  targets: [{ id: 'T1', op: 'insert-before', file: f, anchor, insert, why: '在逐行输出之前 push 一行 M12 断言' }],
  acceptanceCommands: ['node 学业工作台/应用/scripts/check-generated.mjs'],
  rollback: 'git revert 该提交；或删插入的块',
  note: '必须在 M12A/M12B/M12C1/M12C2 合入后套用（否则报缺 101/…）；check-generated 行数由 16 变 17',
};
fs.writeFileSync(path.join(here, 'candidate-patch-M12D-data-schema-gate.json'), JSON.stringify(patch, null, 2) + '\n');
console.log(JSON.stringify({ ok: true, hits: n, wrote: 'candidate-patch-M12D-data-schema-gate.json' }));
