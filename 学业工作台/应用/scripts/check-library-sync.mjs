// 库口径闸门：.gitignore 与 .obsidian/app.json 必须同时藏掉同一批目录
// 用法：node scripts/check-library-sync.mjs   退出码 0 才算两边对齐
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

console.log(fail ? `结果：FAIL ${fail}` : `PASS 目录 ${pairs.length} 项两边一致；附件=${app.attachmentFolderPath}；新笔记=${app.newFileFolderPath}`);
process.exit(fail ? 1 : 0);
