import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const jp = path.join(here, '20261230-P200-P209v2split补丁预检-基线.json');
const mp = path.join(here, '20261230-P200-P209v2split补丁预检-基线.md');
const j = JSON.parse(fs.readFileSync(jp, 'utf8'));
const md = fs.readFileSync(mp, 'utf8');
let pass = 0;
let fail = 0;
const check = (name, cond, detail = '') => {
  if (cond) { pass += 1; console.log(`PASS ${name}`); }
  else { fail += 1; console.log(`FAIL ${name}${detail ? ' :: ' + detail : ''}`); }
};
const expectedIds = ['F-PATH-01', 'F-V8-02', 'F-ADAPTER-02', 'F-ACCEPT-01', 'F-RENDER-02', 'F-ROOT-03', 'F-EVENT-06', 'F-DUE-07', 'F-REPORT-04', 'F-V8FIELDS-05', 'F-QTYPE-08'];
const formalRoot = path.join(root, '回执/P-209/prototype/v2-split');

check('schema v0.1 + generatedAt ISO', j.schema === 'shouzhong/p200/p209-v2split-patch-precheck/v0.1' && /^2026-12-30T\d{2}:\d{2}:\d{2}\+08:00$/.test(j.generatedAt || ''), j.schema);
check('边界：只读结构预检、不运行候选脚本、不改候选/P-209/正式 v2-split、不替代正式验收', /只读结构预检/.test(j.boundary) && /不运行候选脚本/.test(j.boundary) && /不改候选/.test(j.boundary) && /不替代/.test(j.boundary));
check('基线候选锁定正式 v2-split：formalBaseline=true、45 文件', j.candidate.formalBaseline === true && j.candidate.relative === '回执/P-209/prototype/v2-split' && j.candidate.files === 45, JSON.stringify(j.candidate));
check('11 检查项齐全且顺序固定（8 required + 3 advisory）', j.checks.map((c) => c.id).join(',') === expectedIds.join(',') && j.checks.length === 11 && j.checks.filter((c) => c.severity === 'required-fix-before-patch').length === 8 && j.checks.filter((c) => c.severity === 'subagent-advisory').length === 3, j.checks.map((c) => c.id).join(','));
check('基线结论：NOT_READY / required 0/8 / advisory 0/3 / exitCode 2；11 项全 OPEN', j.summary.verdict === 'NOT_READY' && j.summary.requiredPass === 0 && j.summary.requiredFail === 8 && j.summary.advisoryPass === 0 && j.summary.advisoryTotal === 3 && j.summary.exitCode === 2 && j.checks.every((c) => c.pass === false), JSON.stringify(j.summary));
check('正式 v2-split 未被写：无 源码/应试 目录、无 验收-补丁包.mjs、无 p2-exam-root', !fs.existsSync(path.join(formalRoot, '源码/应试')) && !fs.existsSync(path.join(formalRoot, '验收-补丁包.mjs')) && !fs.readFileSync(path.join(formalRoot, '源码/模板/作战台.mjs'), 'utf8').includes('p2-exam-root'));
check('基线 JSON 保留每项 evidence 对象', j.checks.every((c) => c.evidence && typeof c.evidence === 'object'));
for (const phrase of ['结论：**NOT_READY**', '| F-PATH-01 |', '| F-QTYPE-08 |', '只读结构预检', 'advisory 0/3']) {
  check(`MD 含关键口径「${phrase}」`, md.includes(phrase));
}
check('MD 表 11 行', (md.match(/^\| F-[A-Z0-9-]+ \|/gm) || []).length === 11, String((md.match(/^\| F-[A-Z0-9-]+ \|/gm) || []).length));

console.log(`RESULT ${fail === 0 ? 'PASS' : 'FAIL'} ${pass}/${pass + fail}`);
process.exit(fail === 0 ? 0 : 1);
