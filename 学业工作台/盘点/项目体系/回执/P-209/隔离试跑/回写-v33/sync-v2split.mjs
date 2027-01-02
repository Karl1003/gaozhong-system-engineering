import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/prototype/v2-split';
const FILES = [
  '源码/应试/判断.mjs',
  '源码/报告/内部检查.mjs',
  '源码/应试/界面.mjs',
  '验收-应试模块.mjs',
  'skill/p209-split-maintain/scripts/重建并校验.mjs',
  'skill/p209-split-maintain/SKILL.md',
  'skill/p209-split-maintain/workflow.md',
  'skill/p209-split-maintain/pitfalls.md',
];
const P = {
  oldJ: '79f313a8523937016eb5d8a958b782545910e295c83cc3e5f54c9821928f9737',
  newJ: '58909474e347fa7b1a5103f4e0f0cabca579cabcb3ba874053a7e2fbdac1c81c',
  oldM: 'f4742a02c74720816ad086c4ddc3f1a5016a8b7f6f1c5bdcc2c26a9c28f213d7',
  newM: '02fd548dc28515465797c2ece8810dda1bbbdcdcefbc56ba2a669be5f33e557c',
  oldExam: 'v2split-exam-v1.15',
  newExam: 'v2split-exam-v1.16',
  oldV: 'v2.1.2',
  newV: 'v2.1.3',
  oldBytes: '16504496',
  oldSha: '4ebe39b1e3a4547b23861415e1621920118aaabc0df22b6f33264017bd09e34d',
  oldClosedBytes: '15589863',
  oldClosedSha: '2a0d29237026640ce8a8bdf6a9bbd13581d03ab278245e91004cf1b82ef58e92',
};
const mode = process.argv[2];
const args = {};
for (let i = 3; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];

const rules = [];
if (mode === 'pre') {
  rules.push([P.oldJ, P.newJ], [P.oldM, P.newM], [P.oldExam, P.newExam], [P.oldV, P.newV], ['79f313a8…f9737', '58909474…c81c'], ['f4742a02…213d7', '02fd548d…e557c']);
  if (process.argv.includes('--relink')) rules.push(['58909474e347fa7b1a5103f4e0f0cabca579cabcb3ba874053a7e2fbdac1c81c', '61937bab4c7c12a6ad9c42332fb050aa41a7cb0166996ed35f7ab0d3716081e7'], ['58909474…c81c', '61937bab…81e7']);
} else if (mode === 'baseline') {
  for (const k of ['bytes', 'sha', 'closedBytes', 'closedSha']) if (!args[k]) throw new Error('缺 --' + k);
  rules.push([P.oldBytes, args.bytes], [P.oldSha, args.sha], [P.oldClosedBytes, args.closedBytes], [P.oldClosedSha, args.closedSha]);
} else {
  console.log('用法：node sync-v2split.mjs <pre|baseline> [--bytes N --sha S --closedBytes N --closedSha S]');
  process.exit(64);
}

let total = 0;
for (const rel of FILES) {
  const file = path.join(ROOT, rel);
  const raw = fs.readFileSync(file, 'utf8');
  let text = raw;
  const counts = [];
  for (const [a, b] of rules) {
    const n = text.split(a).length - 1;
    if (n > 0) { text = text.split(a).join(b); counts.push(`${a.slice(0, 14)}…×${n}`); total += n; }
  }
  if (text !== raw) fs.writeFileSync(file, text, 'utf8');
  console.log(`${rel}: ${counts.join(' ') || '（无命中）'}`);
}
console.log(`SYNC_V2SPLIT_${mode.toUpperCase()}_OK totalReplacements=${total}`);
