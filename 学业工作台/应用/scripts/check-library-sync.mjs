// 库口径与仓库导航闸门：.gitignore 与 .obsidian/app.json 同步藏目录；公开入口、版本、书签与链接一致
// 用法：node scripts/check-library-sync.mjs   退出码 0 才算通过
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..', '..');
const gi = fs.readFileSync(path.join(root, '.gitignore'), 'utf8');
const app = JSON.parse(fs.readFileSync(path.join(root, '.obsidian', 'app.json'), 'utf8').replace(/^\uFEFF/, ''));
const filters = app.userIgnoreFilters || [];

const pairs = [
  { name: '料', git: ['/学业工作台/料/'], obs: '学业工作台/料/' },
  { name: '网页版', git: ['**/网页版/'], obs: '学业工作台/网页版/' },
  { name: '发布', git: ['**/发布/', '/学业工作台/发布/模块包/'], obs: '学业工作台/发布/' },
  { name: '本地工程总集', git: ['/本地工程总集/'], obs: '本地工程总集/' },
  { name: '数据收集', git: ['/数据收集/'], obs: '数据收集/' },
  { name: '归档', git: ['/归档/'], obs: '归档/' },
  { name: '依赖', git: ['**/node_modules/'], obs: 'node_modules/' }
];

let fail = 0;
for (const p of pairs) {
  const inGit = p.git.some(s => gi.includes(s));
  const inObs = filters.includes(p.obs);
  if (!inGit || !inObs) {
    fail++;
    console.log(`FAIL ${p.name}：gitignore=${inGit ? '有' : '缺'} / obsidian=${inObs ? '有' : '缺'}`);
  }
}

if (!app.attachmentFolderPath) { fail++; console.log('FAIL 附件目录未设'); }
if (app.newFileFolderPath !== '学业工作台/收件箱') { fail++; console.log('FAIL 新笔记默认目录不是收件箱'); }

const exists = rel => fs.existsSync(path.join(root, rel));

for (const rel of ['README.md', 'CONTRIBUTING.md', '目录树.md', 'LICENSE', 'NOTICE.md']) {
  if (!exists(rel)) { fail++; console.log(`FAIL 缺公开入口文件：${rel}`); }
}

const version = fs.readFileSync(path.join(root, '学业工作台', '应用', 'VERSION'), 'utf8').trim();
const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
if (!readme.includes(version)) { fail++; console.log(`FAIL README 未写当前版本：${version}`); }
const milestones = [...new Set((readme.match(/M5D\d+/g) || []))];
const currentMs = (version.split('-')[1] || '');
if (milestones.some(m => m !== currentMs)) { fail++; console.log(`FAIL README 含旧里程碑：${milestones.join(',')}`); }
if (!readme.includes('CONTRIBUTING.md') || !readme.includes('目录树.md')) { fail++; console.log('FAIL README 缺 CONTRIBUTING 或 目录树入口'); }

const tree = fs.readFileSync(path.join(root, '目录树.md'), 'utf8');
for (const rel of ['README.md', 'CONTRIBUTING.md']) {
  if (!tree.includes(rel)) { fail++; console.log(`FAIL 目录树未登记 ${rel}`); }
}

let bookmarks = [];
try {
  bookmarks = JSON.parse(fs.readFileSync(path.join(root, '.obsidian', 'bookmarks.json'), 'utf8').replace(/^\uFEFF/, '')).items || [];
} catch (e) {
  fail++; console.log(`FAIL Obsidian 书签无法读取：${e.message}`);
}
const bmPaths = bookmarks.filter(b => b.type === 'file').map(b => b.path);
for (const rel of ['README.md', '目录树.md', '学业工作台/应用/docs/INDEX.md', '本地AGENTS/现在.md', '本地AGENTS/上下文入口.md', '本地AGENTS/工程现状.md', '本地AGENTS/主线与支线.md']) {
  if (!bmPaths.includes(rel)) { fail++; console.log(`FAIL Obsidian 书签缺：${rel}`); }
}
for (const rel of bmPaths) {
  if (!exists(rel)) { fail++; console.log(`FAIL Obsidian 书签指向不存在的文件：${rel}`); }
}

for (const doc of ['README.md', 'CONTRIBUTING.md']) {
  const text = fs.readFileSync(path.join(root, doc), 'utf8');
  for (const m of text.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
    const raw = m[1].replace(/^<|>$/g, '').split('#')[0];
    if (!raw || /^(https?:|mailto:)/i.test(raw)) continue;
    let rel;
    try { rel = decodeURIComponent(raw); } catch { rel = raw; }
    const target = doc.includes('/') ? path.join(path.dirname(doc), rel) : rel;
    if (!fs.existsSync(path.join(root, target))) { fail++; console.log(`FAIL ${doc} 链接不存在：${raw}`); }
  }
}

console.log(fail ? `结果：FAIL ${fail}` : `PASS 目录 ${pairs.length} 项两边一致；附件=${app.attachmentFolderPath}；新笔记=${app.newFileFolderPath}；导航入口/书签/链接通过；版本=${version}`);
process.exit(fail ? 1 : 0);
