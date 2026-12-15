import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');
const work = resolve(root, '学业工作台');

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

const dataBytes = sizeOf(resolve(work, '应用/src/data.js'));
const appLines = linesOf(resolve(work, '应用/src/app.js'));
const toolBytes = sizeOf(resolve(work, '工具链/巧传成范/site/app.js'));
const skills = readdirSync(resolve(root, '本地AGENTS/.skills')).filter((name) => existsSync(resolve(root, '本地AGENTS/.skills', name, 'SKILL.md')));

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
console.log(`| data.js | ${kb(dataBytes)} |`);
console.log(`| app.js | ${appLines} 行 |`);
console.log(`| 工具站 app.js | ${kb(toolBytes)} |`);
console.log(`| 已登记 Skill | ${skills.length} 个 |`);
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
console.log('## 人机连接（前 5）');
console.log('');
if (issues.length) issues.slice(0, 5).forEach((item) => console.log('- ' + item));
else console.log('- 无');
console.log('');
console.log('下一步：按 `workbench-evolve` 的评分表聚类，只留 3 件立批。');