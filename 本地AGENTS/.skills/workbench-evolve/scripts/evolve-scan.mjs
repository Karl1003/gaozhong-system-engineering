import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');
const work = resolve(root, '学业工作台');
const skillsRoot = resolve(root, '本地AGENTS/.skills');

function readText(path, fallback = '') {
  try { return readFileSync(path, 'utf8'); } catch (error) { return fallback; }
}
function sizeOf(path) {
  try { return statSync(path).size; } catch (error) { return 0; }
}
function linesOf(path) {
  const text = readText(path);
  return text ? text.split(/\r?\n/).length : 0;
}
function kb(bytes) { return (bytes / 1024).toFixed(0) + ' KB'; }
function readJsonl(path) {
  return readText(path).split(/\r?\n/).filter(Boolean).map((line) => {
    try { return JSON.parse(line); } catch (error) { return null; }
  }).filter(Boolean);
}
function dateStr(value) {
  return String(value || '').slice(0, 10);
}
function daysSince(value) {
  const t = Date.parse(value + 'T00:00:00');
  if (!Number.isFinite(t)) return Infinity;
  return Math.floor((Date.now() - t) / 86400000);
}

const openItems = [...readText(resolve(work, '工作台账/未完成.md')).matchAll(/### \[开\]\s+(U-\d+[^\n]*)/g)]
  .map((m) => m[1].trim());
const issueDir = resolve(work, '工作台账/人机连接');
let issues = [];
try {
  issues = readdirSync(issueDir).filter((name) => name.endsWith('.md') && name !== 'README.md')
    .map((name) => {
      const first = readText(join(issueDir, name)).split(/\r?\n/).find((line) => line.trim().startsWith('#'));
      return (first || name).replace(/^#\s*/, '');
    });
} catch (error) {}

const studyRecords = readJsonl(resolve(work, '工作台账/学习记录/记录.jsonl'));
const studyRecent = studyRecords.filter((x) => {
  const d = dateStr(x.date || x.createdAt);
  return d && daysSince(d) <= 7;
});
const countKind = (list, kind) => list.filter((x) => x.kind === kind).length;
const recentStudy = studyRecords.slice(-3).reverse();

const workflowRuns = readJsonl(resolve(work, '工作台账/工作流运行.jsonl'));
const failedRuns = workflowRuns.filter((x) => x && x.ok === false);
const lastFailedSteps = [...new Set(failedRuns.flatMap((row) => (row.steps || [])
  .filter((s) => s.status === 'fail').map((s) => s.skill)))].slice(0, 5);

const dataBytes = sizeOf(resolve(work, '应用/src/data.js'));
const appLines = linesOf(resolve(work, '应用/src/app.js'));
const toolBytes = sizeOf(resolve(work, '工具链/巧传成范/site/app.js'));

const PRINCIPLES = [
  ['principle-practicality', '实用性'],
  ['principle-systematic', '体系化'],
  ['principle-modularity', '模块化'],
  ['principle-minimalism', '小型化'],
  ['principle-integration', '集成化'],
  ['principle-unification', '统一性']
];
const principleSkills = PRINCIPLES.map(([id, name]) => {
  const file = resolve(skillsRoot, id, 'SKILL.md');
  const text = readText(file);
  const dates = [...text.matchAll(/^- (20\d\d-\d\d-\d\d)：/gm)].map((m) => m[1]).sort();
  return { id, name, exists: !!text, last: dates[dates.length - 1] || '' };
});
const allSkills = existsSync(skillsRoot)
  ? readdirSync(skillsRoot).filter((name) => existsSync(resolve(skillsRoot, name, 'SKILL.md')))
  : [];

function findGit() {
  if (process.env.GIT_EXE && existsSync(process.env.GIT_EXE)) return process.env.GIT_EXE;
  const onPath = spawnSync('where', ['git.exe'], { encoding: 'utf8' });
  if (onPath.status === 0) {
    const first = onPath.stdout.split(/\r?\n/).map((line) => line.trim()).find(Boolean);
    if (first) return first;
  }
  const base = join(homedir(), 'AppData', 'Local', 'GitHubDesktop');
  if (!existsSync(base)) return '';
  for (const name of readdirSync(base).filter((n) => n.startsWith('app-')).sort().reverse()) {
    const candidate = join(base, name, 'resources', 'app', 'git', 'cmd', 'git.exe');
    if (existsSync(candidate)) return candidate;
  }
  return '';
}

const gitExe = findGit();
let commits = [];
if (gitExe) {
  const out = spawnSync(gitExe, ['-C', root, 'log', '-5', '--oneline'], { encoding: 'utf8' });
  if (out.status === 0) commits = out.stdout.trim().split(/\r?\n/).filter(Boolean);
}

console.log('# 进化扫描 · ' + new Date().toISOString().slice(0, 10));
console.log('');
console.log('## 信号');
console.log('');
console.log('| 项 | 值 |');
console.log('| --- | --- |');
console.log(`| 未完成 [开] | ${openItems.length} 项 |`);
console.log(`| 人机连接问题件 | ${issues.length} 件 |`);
console.log(`| 学习记录 | ${studyRecords.length} 条（近 7 天 ${studyRecent.length}；错题 ${countKind(studyRecords, 'wrong')} / 疑问 ${countKind(studyRecords, 'question')} / 待办 ${countKind(studyRecords, 'todo')} / 复盘 ${countKind(studyRecords, 'review')}） |`);
console.log(`| 工作流运行 | ${workflowRuns.length} 次（失败 ${failedRuns.length} 次） |`);
console.log(`| data.js | ${kb(dataBytes)} |`);
console.log(`| app.js | ${appLines} 行 |`);
console.log(`| 工具站 app.js | ${kb(toolBytes)} |`);
console.log(`| 已登记 Skill | ${allSkills.length} 个 |`);
console.log('');
console.log('## 最近提交');
console.log('');
if (commits.length) commits.forEach((line) => console.log('- ' + line));
else console.log('- git 不可用，按文件与台账判断');
console.log('');
console.log('## 未完成（前 8）');
console.log('');
if (openItems.length) openItems.slice(0, 8).forEach((item) => console.log('- ' + item));
else console.log('- 无');
console.log('');
console.log('## 学习记录（最近 3 条）');
console.log('');
if (recentStudy.length) {
  recentStudy.forEach((x) => console.log(`- ${dateStr(x.createdAt || x.date)} [${x.subject || 'ALL'}][${x.kind || 'point'}] ${String(x.text || '').replace(/\s+/g, ' ').slice(0, 80)}`));
} else {
  console.log('- 暂无；学习时用 study-backfill 落一条真实记录，下一轮扫描才看得见反馈');
}
console.log('');
console.log('## 人机连接（前 5）');
console.log('');
if (issues.length) issues.slice(0, 5).forEach((item) => console.log('- ' + item));
else console.log('- 无');
console.log('');
console.log('## 六项原则 Skill');
console.log('');
console.log('| 原则 | Skill | 最近变更 |');
console.log('| --- | --- | --- |');
principleSkills.forEach((x) => console.log(`| ${x.name} | ${x.exists ? '`' + x.id + '`' : '缺失'} | ${x.last || '无记录'} |`));
console.log('');
console.log('## 反馈驱动建议');
console.log('');
const advice = [];
if (failedRuns.length) advice.push(`工作流有 ${failedRuns.length} 次失败记录${lastFailedSteps.length ? `（最近失败步骤：${lastFailedSteps.join('、')}）` : ''}；先修最近失败步骤，再改 Skill。`);
if (studyRecent.length) advice.push(`近 7 天有 ${studyRecent.length} 条学习记录（待办 ${countKind(studyRecent, 'todo')} / 疑问 ${countKind(studyRecent, 'question')} / 错题 ${countKind(studyRecent, 'wrong')}）；下一批立项以这些真实卡点排序。`);
const missing = principleSkills.filter((x) => !x.exists);
if (missing.length) advice.push(`缺少原则 Skill：${missing.map((x) => x.id).join('、')}；先补齐缺失项。`);
const stale = principleSkills.filter((x) => x.exists && x.last && daysSince(x.last) > 30);
if (stale.length) advice.push(`超过 30 天未更新的原则 Skill：${stale.map((x) => x.name).join('、')}；检查旧规则是否该删，不为保留而保留。`);
if (!advice.length) advice.push('未出现需要改 Skill 的新证据；按 30 天规则检查旧条目是否该删，不凭感觉加规则。');
advice.forEach((line) => console.log('- ' + line));
console.log('');
console.log('下一步：按 `workbench-evolve` 的评分表聚类，只留 3 件立批；原则类改动改对应 `principle-*` Skill。');