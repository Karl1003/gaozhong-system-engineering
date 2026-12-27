import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';

const repo = 'E:/高中系统工程';
const app = '学业工作台/应用';
const ev = '学业工作台/盘点/改革回执/T-069-WP2阶段作战台英雄位';
const apply = process.argv.includes('--apply');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 't069-stage-'));

function headText(repoPath) {
  const r = spawnSync('git', ['show', `HEAD:${repoPath}`], { cwd: repo, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error('git show failed ' + repoPath + ': ' + r.stderr);
  return r.stdout;
}
function stageBlob(repoPath, content, label) {
  const norm = Buffer.isBuffer(content) ? content.toString('utf8').replace(/\r\n/g, '\n') : content.replace(/\r\n/g, '\n');
  const f = path.join(tmp, repoPath.replace(/[\\/]/g, '__'));
  fs.writeFileSync(f, norm, 'utf8');
  if (!apply) { console.log(label, 'READY', Buffer.byteLength(content), 'bytes'); return; }
  const ho = spawnSync('git', ['hash-object', '-w', f], { cwd: repo, encoding: 'utf8' });
  if (ho.status !== 0) throw new Error('hash-object failed ' + repoPath + ': ' + ho.stderr);
  const hash = ho.stdout.trim();
  const ui = spawnSync('git', ['update-index', '--add', '--cacheinfo', `100644,${hash},${repoPath}`], { cwd: repo, encoding: 'utf8' });
  if (ui.status !== 0) throw new Error('update-index failed ' + repoPath + ': ' + ui.stderr);
  console.log(label, 'STAGED', hash.slice(0, 12));
}
function replaceOnce(s, from, to, label) {
  if (!s.includes(from)) throw new Error('anchor missing: ' + label);
  if (s.indexOf(from) !== s.lastIndexOf(from)) throw new Error('anchor not unique: ' + label);
  return s.replace(from, to);
}

// 1) tracked files where worktree currently contains T-069 changes on top of HEAD only
for (const rel of ['data/stage-pack.js', 'styles/module-progress.css', 'index.html', 'scripts/check-learning.mjs']) {
  const repoPath = `${app}/${rel}`;
  const backupName = rel === 'data/stage-pack.js' ? 'data__stage-pack.js'
    : rel === 'styles/module-progress.css' ? 'styles__module-progress.css'
    : rel === 'index.html' ? 'index.html' : 'scripts__check-learning.mjs';
  const backup = fs.readFileSync(path.join(repo, ev, 'backup', backupName));
  const head = spawnSync('git', ['show', `HEAD:${repoPath}`], { cwd: repo, encoding: 'buffer', maxBuffer: 64 * 1024 * 1024 }).stdout;
  const norm = (b) => b.toString('utf8').replace(/\r\n/g, '\n');
  if (norm(backup) !== norm(head)) throw new Error('backup != HEAD for ' + rel);
  stageBlob(repoPath, fs.readFileSync(path.join(repo, repoPath)), rel);
}

// 2) mixed files: rebuild HEAD + only T-069 hunks
{
  const rel = 'src/actions.js';
  let s = headText(`${app}/${rel}`);
  const anchor = `  if (action === 'progress-subject') {\n    const code = el.dataset.code || 'SX';\n    if (window.WB && WB.LS) WB.LS.command.setPrefs({ progressSubject: code });\n    if (window.WB && WB.learningState) WB.learningState.setLastSubject(code);\n    render(); return;\n  }\n  if (action === 'open-kn-sec') {`;
  const ours = `  if (action === 'progress-subject') {\n    const code = el.dataset.code || 'SX';\n    if (window.WB && WB.LS) WB.LS.command.setPrefs({ progressSubject: code });\n    if (window.WB && WB.learningState) WB.learningState.setLastSubject(code);\n    render(); return;\n  }\n  if (action === 'stage-view') {\n    const views = (window.WB && WB.StageConsole && WB.StageConsole.VIEWS) ? WB.StageConsole.VIEWS : [];\n    const want = el.dataset.stageView || 'overview';\n    const valid = views.some(v => v.id === want) ? want : 'overview';\n    if (window.WB && WB.LS) WB.LS.command.setPrefs({ stageView: valid });\n    render(); return;\n  }\n  if (action === 'open-kn-sec') {`;
  s = replaceOnce(s, anchor, ours, rel + ' stage-view');
  stageBlob(`${app}/${rel}`, s, rel);
}

{
  const rel = 'src/learning-store.js';
  let s = headText(`${app}/${rel}`);
  s = replaceOnce(s, "  var EXAM_SUBJECTS = ['SX', 'WL', 'HX', 'SW', 'YW', 'YY'];\n", "  var EXAM_SUBJECTS = ['SX', 'WL', 'HX', 'SW', 'YW', 'YY'];\n  var STAGE_VIEWS = ['overview', 'sections', 'yuwen', 'yingyu', 'today'];\n", rel + ' constants');
  s = replaceOnce(s, "    progressTab: 'status',\n    progressSubject: 'SX',\n    dismissed: {},", "    progressTab: 'status',\n    progressSubject: 'SX',\n    stageView: 'overview',\n    dismissed: {},", rel + ' defaults');
  s = replaceOnce(s, "    out.progressSubject = typeof out.progressSubject === 'string' && out.progressSubject ? out.progressSubject : 'SX';\n", "    out.progressSubject = typeof out.progressSubject === 'string' && out.progressSubject ? out.progressSubject : 'SX';\n    out.stageView = STAGE_VIEWS.indexOf(out.stageView) >= 0 ? out.stageView : 'overview';\n", rel + ' normalize');
  s = replaceOnce(s, "    cur.progressTab = cur.progressTab === 'archive' ? 'archive' : 'status';\n", "    cur.progressTab = cur.progressTab === 'archive' ? 'archive' : 'status';\n    cur.progressSubject = typeof cur.progressSubject === 'string' && cur.progressSubject ? cur.progressSubject : 'SX';\n    cur.stageView = STAGE_VIEWS.indexOf(cur.stageView) >= 0 ? cur.stageView : 'overview';\n", rel + ' savePrefs');
  stageBlob(`${app}/${rel}`, s, rel);
}

{
  const rel = 'src/modules/progress.js';
  let s = headText(`${app}/${rel}`);
  const anchor = `      '<span class="pg-tab-note">状态＝先看会了什么、欠什么、先做哪件；档案＝周报、导入导出、课表与课堂记录</span></div>' +\n      '<div data-pg-panel="status"'`;
  const ours = `      '<span class="pg-tab-note">状态＝先看会了什么、欠什么、先做哪件；档案＝周报、导入导出、课表与课堂记录</span></div>' +\n      (WB.StageConsole && typeof WB.StageConsole.render === 'function' ? WB.StageConsole.render() : '') +\n      '<div data-pg-panel="status"'`;
  s = replaceOnce(s, anchor, ours, rel + ' stage console');
  stageBlob(`${app}/${rel}`, s, rel);
}

// 3) new product file
stageBlob(`${app}/src/stage-console.js`, fs.readFileSync(path.join(repo, app, 'src/stage-console.js')), 'src/stage-console.js (new)');

// 4) docs (HEAD is T-068 clean; worktree diffs are T-069 only)
const docs = [
  '本地AGENTS/现在.md', '本地AGENTS/工程现状.md', '本地AGENTS/重启包.md', '本地AGENTS/接手卡.json',
  '本地AGENTS/上下文入口.md', '本地AGENTS/决策台账.md', '本地AGENTS/工作总线/锁表.md',
  '本地AGENTS/工作总线/总控台.md', '本地AGENTS/工作总线/流水.jsonl', '学业工作台/更新日志.md',
  '学业工作台/盘点/改革成果验收清单-20261226.md', '学业工作台/盘点/改革执行台账-20261224.md',
  '学业工作台/盘点/改革接力台/接力台.md', '学业工作台/盘点/改革接力台/状态-主线.md'
];
for (const d of docs) {
  stageBlob(d, fs.readFileSync(path.join(repo, d)), d);
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(apply ? 'STAGE_DONE' : 'DRY_RUN_DONE');