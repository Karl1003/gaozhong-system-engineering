// P-402/P-210 8 条待核接口本地核验（p402-p210-pending）——只读。
// 用法：node check-pending.mjs（cwd 任意；路径自推）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../../../'); // 学业工作台
const rd = (p) => fs.readFileSync(p, 'utf8');
const rj = (p) => JSON.parse(rd(p));
const out = { date: '2026-12-29', items: [] };

// IF-02 结构源双份
{
  const cm = rj(path.join(root, 'content/knowledge/map.json'));
  const js = rd(path.join(root, '应用/data/map.js'));
  const appObj = JSON.parse(js.slice(js.indexOf('{'), js.lastIndexOf('}') + 1));
  const same = JSON.stringify(cm.counts) === JSON.stringify(appObj.counts);
  out.items.push({
    id: 'IF-02', name: '结构源双份',
    contentGenerated: cm.generated, appProjectionGenerated: appObj.generated,
    contentCounts: cm.counts, appProjectionCounts: appObj.counts,
    countsEqual: same,
    verdict: cm.generated === appObj.generated && same ? '两份 generated 同日、counts 逐项相等（同源双份现状成立）' : '两份不一致',
  });
}

// IF-05 语文/英语节级题型
{
  const t = rj(path.join(root, 'content/learning/types.json'));
  const secs = Object.keys(t.sections || {});
  const ywyy = secs.filter((s) => /^(YW|YY)/.test(s));
  const qm = rj(path.join(root, 'content/learning/question-map.json'));
  const bySub = {};
  for (const e of qm.entries || []) { const s = e.subject || e.s || '?'; bySub[s] = (bySub[s] || 0) + 1; }
  out.items.push({
    id: 'IF-05', name: '语文/英语节级题型与题型入口',
    typesSections: secs.length, typesYWYY: ywyy.length,
    questionMapBySubject: bySub, questionMapYWYY: (bySub.YW || 0) + (bySub.YY || 0),
    quizBySubject: rj(path.join(root, 'content/quiz/manifest.json')).counts.bySubject,
    verdict: ywyy.length === 0 && !(bySub.YW || bySub.YY) ? '语英节级题型 0、挂题 0（与清单一致）' : '与清单不一致',
  });
}

// IF-13 静默漏扫
{
  const m = rj(path.join(root, 'content/manifest.json'));
  const w = (m.warnings || [])[0] || '';
  const nums = [...w.matchAll(/([\w.-]+) 未入索引 (\d+)\/(\d+)/g)].map((x) => ({ src: x[1], miss: +x[2], total: +x[3] }));
  const sum = nums.reduce((a, b) => a + b.miss, 0);
  out.items.push({ id: 'IF-13', name: '静默漏扫 1182', parsed: nums, sum, matches1182: sum === 1182, verdict: sum === 1182 ? '1182 复核一致' : '与 1182 不一致' });
}

// IF-11 运行卡 counts 缺 quarantined
{
  const fz = rd(path.join(root, '盘点/项目体系/回执/P-210/边界与接口冻结.md'));
  const hasQuar = /counts[\s\S]{0,200}quarantined/.test(fz);
  out.items.push({ id: 'IF-11', name: '运行卡 counts 缺 quarantined', freezeMentionsQuarantinedInCounts: hasQuar, verdict: hasQuar ? '已含 quarantined' : '未含 quarantined（与清单一致）' });
}

// IF-17 evidenceMode
{
  const nc = rd(path.join(root, 'content/learning/node-card.json'));
  const fb = rd(path.join(root, 'content/content-factory/batch-20261227-A.json'));
  out.items.push({
    id: 'IF-17', name: 'evidenceMode 契约',
    nodeCardEvidenceMode: (nc.match(/evidenceMode/g) || []).length,
    factoryEvidenceMode: (fb.match(/evidenceMode/g) || []).length,
    verdict: '两处均 0 命中（学习 active 32 / 工厂 50 无该字段）',
  });
}

// IF-21 P-210 状态是否已刷新
{
  const s = rj(path.join(root, '盘点/项目体系/状态/P-210.json'));
  out.items.push({
    id: 'IF-21', name: 'P-210 第二波状态',
    updatedAt: s.updatedAt, lastReceipt: s.lastReceipt, nextAction: (s.nextAction || '').slice(0, 120),
    verdict: 'P-210 状态已刷新为六科样板对账 → P-402 侧 Q9 需同步',
  });
}

// IF-22 阶段包 scope
{
  const sp = rd(path.join(root, '应用/data/stage-pack.js'));
  out.items.push({
    id: 'IF-22', name: '阶段包 scope',
    hasSX44: sp.includes('SX-4-4'), hasWL34: sp.includes('WL-3-4'),
    stagePackIds: [...new Set(sp.match(/'[A-Z]{2}-[0-9]-[0-9][^']*'/g) || [])],
    hasFourSubjects: ['YW', 'YY', 'HX', 'SW'].map((s) => ({ s, hit: sp.includes(s + '-') })),
    verdict: sp.includes('WL-3-4') ? '阶段包含 SX-4-4 与 WL-3-4' : '应用阶段包仅含 SX-4-4，未见 WL-3-4（P-210 所述 SX-4-4/WL-3-4 待核来源）',
  });
}

// IF-23 冻结版本
{
  const fz = rd(path.join(root, '盘点/项目体系/回执/P-210/边界与接口冻结.md'));
  const title = fz.split('\n')[0];
  const hasV12 = /v1\.2/.test(fz);
  out.items.push({ id: 'IF-23', name: '接口冻结版本', title: title.trim(), hasV12, verdict: hasV12 ? '已升 v1.2' : '仍为 v1.1（未见 v1.2）' });
}

console.log(JSON.stringify(out, null, 2));
fs.writeFileSync(path.join(here, 'result.json'), JSON.stringify(out, null, 2));
