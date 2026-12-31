import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { projectExamSafe } from './project-p209-v15-v16-safe.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const rel = (p) => path.join(root, p);
const readJson = (p) => JSON.parse(fs.readFileSync(rel(p), 'utf8'));

const CONFIGS = [
  {
    profile: 'v15',
    dir: '回执/P-209/隔离试跑/v15-英语67题整卷闭环',
    out: '20261231-P200-P209v15安全投影演练基线.json'
  },
  {
    profile: 'v16',
    dir: '回执/P-209/隔离试跑/v16-语文22题整卷闭环',
    out: '20261231-P200-P209v16安全投影演练基线.json'
  }
];

for (const cfg of CONFIGS) {
  const evidence = readJson(`${cfg.dir}/evidence/runtime-evidence.json`);
  const questions = readJson(`${cfg.dir}/questions.json`);
  const state = evidence.finalState;
  const report = projectExamSafe({
    state,
    questions,
    questionRelations: {},
    today: state.baseDate || '2026-12-30',
    sessionId: `p200-${cfg.profile}-dryrun`,
    eventIdPrefix: `p200-${cfg.profile}-dryrun`,
    profile: cfg.profile
  });
  const json = JSON.stringify(report, null, 2) + '\n';
  fs.writeFileSync(rel(`回执/P-200/p209-v15-v16-exam-bridge/${cfg.out}`), json, 'utf8');
  console.log(`WROTE ${cfg.out} (${Buffer.byteLength(json)} bytes) verdict=${report.verdict} objective=${report.objective.adapted}/${report.objective.attempted} rejected=${report.objective.rejected} held=${report.review.held}`);
}
