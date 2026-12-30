// 治理一键只读复核（P-400 第十九次接力）——只读汇总，不改任何文件。
// 用法：node check-governance.mjs
// 作用：依次运行 9 个只读子脚本（P-403 P0 / P-402-P210 / P-405 移交单 / P-404 前置条件 / 系统工程闸门 / 提案受理台账 / 人的系统-P406 校验 / patch 队列 / Skill 草案自验），
//       汇总为一张「治理复核总表」，输出 JSON 并落盘 result.json（仅写本目录）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../../../'); // 学业工作台
const sub = path.join(root, '盘点/项目体系/回执/P-400/subagents');

const jobs = [
  { key: 'P403-P0', script: path.join(sub, 'p403-p0-rerun/check-p0.mjs'), res: path.join(sub, 'p403-p0-rerun/result.json') },
  { key: 'P402-P210', script: path.join(sub, 'p402-p210-pending/check-pending.mjs'), res: path.join(sub, 'p402-p210-pending/result.json') },
  { key: 'P405-HANDOFF', script: path.join(sub, 'p405-handoff-check/check-handoff.mjs'), res: path.join(sub, 'p405-handoff-check/result.json') },
  { key: 'P404-PREREQ', script: path.join(sub, 'p404-prereq-check/check-prereq.mjs'), res: path.join(sub, 'p404-prereq-check/result.json') },
  { key: 'SE-GATE', script: path.join(root, '盘点/项目体系/回执/P-400/deliverables/系统工程改造-20261229/check-se-declaration.mjs'), res: path.join(root, '盘点/项目体系/回执/P-400/deliverables/系统工程改造-20261229/result.json') },
  { key: 'PROPOSAL-LEDGER', script: path.join(sub, 'p400-proposal-ledger/check-ledger.mjs'), res: path.join(sub, 'p400-proposal-ledger/result.json') },
  { key: 'HUMAN-VALIDATORS', script: path.join(sub, 'p400-human-validators/check-human.mjs'), res: path.join(sub, 'p400-human-validators/result.json') },
  { key: 'PATCH-QUEUE', script: path.join(sub, 'p400-patch-queue/check-patch-queue.mjs'), res: path.join(sub, 'p400-patch-queue/result.json') },
  { key: 'SKILL-DRAFT', script: path.join(sub, 'p400-skill-check/validate-skill-draft.mjs'), res: path.join(sub, 'p400-skill-check/result.json') },
];

const rows = [];
for (const j of jobs) {
  if (!fs.existsSync(j.script)) { rows.push({ key: j.key, ok: false, note: '脚本缺失' }); continue; }
  const r = spawnSync(process.execPath, [j.script], { cwd: root, encoding: 'utf8', timeout: 180000 });
  let data = null;
  try { data = JSON.parse(fs.readFileSync(j.res, 'utf8')); } catch { /* ignore */ }
  const list = data ? (data.items || data.rows || []) : [];
  const summary = data ? (data.summary || (data.rows ? { total: data.total, newCards: data.newCards, fail: data.fail, legacy: data.legacy, legacyMissing: data.legacyMissing } : {})) : {};
  rows.push({
    key: j.key,
    ok: r.status === 0,
    exit: r.status,
    items: list.length,
    summary,
    verdicts: list.map((i) => i.id || i.file ? `${i.id || i.file}:${i.verdict || (i.kind ? i.kind + (i.ok ? '/ok' : '/missing') : (i.landed ? 'landed' : 'open'))}` : ''),
  });
}

const out = { date: '2026-12-29', scope: '只读汇总（P-403 P0 / P-402-P210 / P-405 移交单 / P-404 前置条件 / SE-GATE / PROPOSAL-LEDGER / HUMAN-VALIDATORS / PATCH-QUEUE / SKILL-DRAFT）', rows };
console.log(JSON.stringify(out, null, 2));
fs.writeFileSync(path.join(here, 'result.json'), JSON.stringify(out, null, 2));
