import fs from 'node:fs';
import path from 'node:path';

const INBOX = 'E:/高中系统工程/学业工作台/收件箱';
const TODAY = '2026-12-27';

const patches = [
  {
    dir: '20261226-LAB-三维模型',
    set: { title: 'LAB 三维模型（原子模型演进线）', target: 'app' },
  },
  {
    dir: '20261227-专项线-FL-S1试卷编目',
    set: { title: 'FL-S1 试卷编目（第1批：6 卷包）', target: 'app', status: '待验收' },
  },
  {
    dir: '20261227-百度搭子-学习回路与作战台',
    set: { title: 'EXT-B 学习回路与作战台', target: 'build', status: '待验收' },
  },
  {
    dir: '20261227-百度搭子-本体内容与数据',
    set: { status: '待验收', status_raw: 'ready-for-mainline-review' },
  },
  {
    dir: '20261227-百度搭子-架构地基包',
    set: { title: 'EXT-A 架构地基包', status: '待验收' },
  },
];

for (const p of patches) {
  const file = path.join(INBOX, p.dir, 'manifest.json');
  const m = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  const before = {};
  for (const k of Object.keys(p.set)) before[k] = m[k];
  if (!m.title && !m.topic && m.task && !p.set.title) p.set.title = m.task;
  Object.assign(m, p.set);
  if (m.status_raw === 'ready-for-mainline-review' && m.status === '待验收') {
    // keep raw
  } else if (m.status_raw && m.status_raw === m.status) {
    delete m.status_raw;
  }
  m.manifest_updated = TODAY;
  fs.writeFileSync(file, JSON.stringify(m, null, 2) + '\n', 'utf8');
  console.log(p.dir + ' -> ' + JSON.stringify(p.set) + ' | before ' + JSON.stringify(before));
}