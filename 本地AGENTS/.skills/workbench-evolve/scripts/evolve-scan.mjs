import { readFileSync, readdirSync, existsSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');
const work = resolve(root, '学业工作台');
const app = resolve(work, '应用');
const skillsRoot = resolve(root, '本地AGENTS/.skills');
const ledgerDir = resolve(work, '工作台账');
const scanFile = resolve(ledgerDir, '进化扫描.json');
const docFile = resolve(app, 'docs/反馈与提案.md');
const changeLogFile = resolve(ledgerDir, 'Skill变更.jsonl');
const noWrite = process.argv.includes('--no-write');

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
  return readText(path).split(/\r?\n/).filter((line) => line.trim()).map((line) => {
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
function today() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const openItems = [...readText(resolve(work, '工作台账/未完成.md')).matchAll(/### \[(开|半)\]\s+(U-\d+[^\n]*)/g)]
  .map((m) => ({ status: m[1], text: m[2].trim() }));
const issueDir = resolve(work, '工作台账/人机连接');
let openIssues = [];
let closedIssues = 0;
try {
  for (const name of readdirSync(issueDir).filter((n) => n.endsWith('.md') && n !== 'README.md')) {
    const text = readText(join(issueDir, name));
    const first = text.split(/\r?\n/).find((line) => line.trim().startsWith('#')) || name;
    const title = first.replace(/^#\s*/, '').trim();
    if (/关闭：/.test(text)) closedIssues++;
    else openIssues.push(title);
  }
} catch (error) {}

const studyRecords = readJsonl(resolve(work, '工作台账/学习记录/记录.jsonl'));
const studyRecent = studyRecords.filter((x) => {
  const d = dateStr(x.date || x.createdAt);
  return d && daysSince(d) <= 7;
});
const countKind = (list, kind) => list.filter((x) => x.kind === kind).length;
const recentStudy = studyRecords.slice(-3).reverse();
const openTodos = studyRecords.filter((x) => x.kind === 'todo' && !x.done).length;

const sr = spawnSync(process.execPath, [resolve(app, 'scripts/study-report.mjs'), '--no-write'], { cwd: app, encoding: 'utf8' });
let studyMetrics = null;
if (sr.status === 0) {
  try { studyMetrics = JSON.parse(sr.stdout.trim().split(/\r?\n/).pop()); } catch (error) { studyMetrics = null; }
}

const workflowRuns = readJsonl(resolve(ledgerDir, '工作流运行.jsonl'));
const failedRuns = workflowRuns.filter((x) => x && x.ok === false);
const stepStats = new Map();
for (const row of workflowRuns) {
  for (const s of row.steps || []) {
    const cur = stepStats.get(s.skill) || { skill: s.skill, runs: 0, pass: 0, fail: 0, warn: 0, skipped: 0, ms: 0, last: '', detail: '' };
    if (['pass', 'fail', 'warn'].includes(s.status)) {
      cur.runs++;
      cur.ms += Number(s.ms) || 0;
    }
    if (s.status === 'pass') cur.pass++;
    else if (s.status === 'fail') cur.fail++;
    else if (s.status === 'warn') cur.warn++;
    else if (s.status === 'skipped') cur.skipped++;
    cur.last = s.status;
    cur.detail = s.detail || cur.detail;
    stepStats.set(s.skill, cur);
  }
}
const recentFailedSteps = [...stepStats.values()].filter((x) => x.fail > 0 || x.last === 'fail');

const dataBytes = sizeOf(resolve(app, 'src/data.js'));
const appLines = linesOf(resolve(app, 'src/app.js'));
const toolBytes = sizeOf(resolve(work, '工具链/巧传成范/site/app.js'));

const PRINCIPLES = [
  ['principle-practicality', '实用性'],
  ['principle-systematic', '体系化'],
  ['principle-modularity', '模块化'],
  ['principle-minimalism', '小型化'],
  ['principle-integration', '集成化'],
  ['principle-unification', '统一性'],
  ['principle-engineering', '工程化'],
  ['principle-codeification', '代码优先']
];
const principleSkills = PRINCIPLES.map(([id, name]) => {
  const file = resolve(skillsRoot, id, 'SKILL.md');
  const text = readText(file);
  const dates = [...text.matchAll(/^- (20\d\d-\d\d-\d\d)：/gm)].map((m) => m[1]).sort();
  return { id, name, exists: !!text, last: dates[dates.length - 1] || '' };
});
const allSkills = existsSync(skillsRoot)
  ? readdirSync(skillsRoot).filter((name) => existsSync(resolve(skillsRoot, name, 'SKILL.md'))).sort()
  : [];

const driftPatterns = ['六项原则', '16 项', '四类信号', 'PASS 62'];
const docDrift = [];
for (const skill of allSkills) {
  const text = readText(resolve(skillsRoot, skill, 'SKILL.md'));
  const hits = driftPatterns.filter((term) => text.includes(term));
  if (hits.length) docDrift.push({ skill, terms: hits });
}

const appliedIds = new Set(readJsonl(changeLogFile).filter((x) => x && x.action === 'apply' && x.proposalId).map((x) => x.proposalId));
const proposals = [];
const addProposal = (p) => {
  if (proposals.some((x) => x.id === p.id)) return;
  proposals.push({ ...p, status: appliedIds.has(p.id) ? 'applied' : 'pending' });
};

for (const st of recentFailedSteps) {
  if (st.last === 'fail' || st.last === 'warn') {
    addProposal({
      id: `workflow-${st.skill}`,
      type: 'workflow-failure',
      target: st.skill,
      severity: st.last === 'fail' ? 'high' : 'medium',
      evidence: { runs: st.runs, fail: st.fail, warn: st.warn, last: st.last, detail: st.detail },
      action: '先修最近失败步骤并重跑对应工作流；若同类故障第二次出现，把可执行规则写入对应 Skill。'
    });
  }
}
for (const p of principleSkills) {
  if (!p.exists) {
    addProposal({
      id: `missing-${p.id}`,
      type: 'principle-missing',
      target: p.id,
      severity: 'high',
      evidence: { name: p.name },
      action: '补齐该原则 Skill 再继续改造。'
    });
  } else if (p.last && daysSince(p.last) > 30) {
    addProposal({
      id: `stale-${p.id}`,
      type: 'skill-review',
      target: p.id,
      severity: 'low',
      evidence: { last: p.last, days: daysSince(p.last) },
      action: '检查旧规则是否仍有证据；无证据删除，不为了保留而保留。'
    });
  }
}
if (openTodos > 0 || studyRecent.some((x) => x.kind === 'question' || x.kind === 'wrong')) {
  addProposal({
    id: 'study-backlog',
    type: 'learning-feedback',
    target: 'study-backfill',
    severity: 'medium',
    evidence: {
      recent: studyRecent.length,
      todos: openTodos,
      recentQuestions: countKind(studyRecent, 'question'),
      recentWrong: countKind(studyRecent, 'wrong')
    },
    action: '按真实错题、疑问、待办排序下一批学习任务；同一类卡点重复出现再升级 Skill 或流程。'
  });
}
if (studyMetrics && studyMetrics.samples && studyMetrics.samples.due >= 3 && studyMetrics.closedLoopRate != null && studyMetrics.closedLoopRate < 0.5) {
  addProposal({
    id: 'study-loop-low',
    type: 'learning-metric',
    target: 'study-backfill',
    severity: 'medium',
    evidence: { closedLoopRate: studyMetrics.closedLoopRate, samples: studyMetrics.samples },
    action: '复查到期未闭环的记录，优先缩短复习反馈链。'
  });
}
for (const d of docDrift) {
  addProposal({
    id: `doc-drift-${d.skill}`,
    type: 'skill-doc-drift',
    target: d.skill,
    severity: 'medium',
    evidence: { terms: d.terms },
    action: '把 Skill 口径同步到现行闸门与八项原则，再跑 skill-packager --validate。'
  });
}
for (const st of stepStats.values()) {
  const avg = st.runs ? Math.round(st.ms / st.runs) : 0;
  if (avg > 8000) {
    addProposal({
      id: `slow-${st.skill}`,
      type: 'workflow-slow',
      target: st.skill,
      severity: 'low',
      evidence: { avgMs: avg, runs: st.runs },
      action: '检查是否可缓存或拆步；不为了快而删闸门。'
    });
  }
}

const generatedAt = new Date().toISOString();
const snapshot = {
  schema: 'workbench/evolution-scan/v1',
  generatedAt,
  signals: {
    openItems: openItems.length,
    openIssueCount: openIssues.length,
    closedIssueCount: closedIssues,
    studyTotal: studyRecords.length,
    studyRecent7d: studyRecent.length,
    studyKinds: {
      wrong: countKind(studyRecords, 'wrong'),
      question: countKind(studyRecords, 'question'),
      todo: countKind(studyRecords, 'todo'),
      review: countKind(studyRecords, 'review')
    },
    openTodos,
    studyMetrics,
    workflowRuns: workflowRuns.length,
    workflowFailed: failedRuns.length,
    sizes: { dataKB: Math.round(dataBytes / 1024), appLines, toolKB: Math.round(toolBytes / 1024) },
    skillsTotal: allSkills.length,
    principles: principleSkills,
    docDrift
  },
  recentStudy: recentStudy.map((x) => ({ date: dateStr(x.createdAt || x.date), subject: x.subject || 'ALL', kind: x.kind || 'point', text: String(x.text || '').slice(0, 120) })),
  proposals
};

if (!noWrite) {
  mkdirSync(ledgerDir, { recursive: true });
  writeFileSync(scanFile, JSON.stringify(snapshot, null, 2) + '\n', 'utf8');
}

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

const md = [
  `# 反馈与提案（${today()}）`,
  '',
  '> 由 `workbench-evolve/scripts/evolve-scan.mjs` 从台账、学习记录、工作流运行与 Skill 文档扫描生成；机器可读快照在 `学业工作台/工作台账/进化扫描.json`。',
  '',
  '## 信号',
  '',
  '| 项 | 值 |',
  '| --- | --- |',
  `| 未完成 [开]/[半] | ${openItems.length} 项 |`,
  `| 人机连接问题件 | 待处理 ${openIssues.length} / 已关闭 ${closedIssues} |`,
  `| 学习记录 | ${studyRecords.length} 条（近 7 天 ${studyRecent.length}；错题 ${countKind(studyRecords, 'wrong')} / 疑问 ${countKind(studyRecords, 'question')} / 待办 ${countKind(studyRecords, 'todo')} / 复盘 ${countKind(studyRecords, 'review')}；未完成待办 ${openTodos}） |`,
  `| 学习周报指标 | 闭环率 ${studyMetrics ? (studyMetrics.closedLoopRate == null ? 'n/a' : Math.round(studyMetrics.closedLoopRate * 1000) / 10 + '%') : 'n/a'}；首次正确率 ${studyMetrics ? (studyMetrics.firstTryAccuracy == null ? 'n/a' : Math.round(studyMetrics.firstTryAccuracy * 1000) / 10 + '%') : 'n/a'}；D7 保持率 ${studyMetrics ? (studyMetrics.d7Retention == null ? 'n/a' : Math.round(studyMetrics.d7Retention * 1000) / 10 + '%') : 'n/a'} |`,
  `| 工作流运行 | ${workflowRuns.length} 次（失败 ${failedRuns.length} 次） |`,
  `| data.js / app.js / 工具站 | ${kb(dataBytes)} / ${appLines} 行 / ${kb(toolBytes)} |`,
  `| 项目 Skill | ${allSkills.length} 个 |`,
  '',
  '## 八项原则 Skill',
  '',
  '| 原则 | Skill | 最近变更 |',
  '| --- | --- | --- |',
  ...principleSkills.map((x) => `| ${x.name} | ${x.exists ? '`' + x.id + '`' : '缺失'} | ${x.last || '无记录'} |`),
  '',
  '## 提案（待审）',
  ''
];
if (proposals.length) {
  md.push('| 编号 | 类型 | 目标 | 级别 | 状态 | 建议 |');
  md.push('| --- | --- | --- | --- | --- | --- |');
  proposals.forEach((p) => md.push(`| \`${p.id}\` | ${p.type} | \`${p.target}\` | ${p.severity} | ${p.status} | ${p.action} |`));
} else {
  md.push('当前没有由数据触发的新提案。');
}
md.push('', '## 最近提交', '');
if (commits.length) md.push(...commits.map((line) => '- ' + line));
else md.push('- git 不可用，按文件与台账判断');
md.push('', '## 使用', '');
md.push('- 查看提案与变更记录：`node 本地AGENTS\\.skills\\workbench-evolve\\scripts\\apply-skill-change.mjs --list`');
md.push('- 受控应用一次单规则修改：按 `workbench-evolve/SKILL.md` 写单替换 patch JSON，再 `--apply <patch.json>`；每次修改留备份与 `Skill变更.jsonl`，可 `--rollback <变更id>`。');
md.push('- 当前为「自动观测与提案 + 人工确认应用」；没有把握的自动改写不会发生。');
md.push('');

if (!noWrite) {
  mkdirSync(dirname(docFile), { recursive: true });
  writeFileSync(docFile, md.join('\n') + '\n', 'utf8');
  console.log(`进化扫描：未完成 ${openItems.length} · 待处理问题 ${openIssues.length} · 学习记录 ${studyRecords.length} · 工作流失败 ${failedRuns.length} · 提案 ${proposals.length}`);
  console.log(`已写 ${scanFile}`);
  console.log(`已写 ${docFile}`);
} else {
  console.log(md.join('\n'));
}