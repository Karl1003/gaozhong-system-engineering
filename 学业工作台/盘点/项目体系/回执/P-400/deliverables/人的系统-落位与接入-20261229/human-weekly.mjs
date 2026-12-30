// 人的系统 · 周报（human-weekly.mjs）v0.1 —— 只读聚合 records（jsonl 或导出件），输出 JSON + Markdown 周报。
// 用法：node human-weekly.mjs <dataRoot|export.json> [--userId=u-main] [--days=7] [--asof=YYYY-MM-DD] [--out=周报.md]
// 零依赖；不上传、不写数据根（只写 --out 指定的文件）。
import fs from 'node:fs';
import path from 'node:path';
import { signalFor } from './human-signal.mjs';

const args = process.argv.slice(2);
const flag = (k, d) => { const a = args.find((x) => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const input = args.find((a) => !a.startsWith('--'));
if (!input) { console.error('用法：node human-weekly.mjs <dataRoot|export.json> [--userId=u-main] [--days=7] [--asof=YYYY-MM-DD] [--out=x.md]'); process.exit(2); }
const userId = flag('userId', 'u-main');
const days = Math.max(1, parseInt(flag('days', '7'), 10) || 7);
const asof = flag('asof', (() => { const n = new Date(); return new Date(n.getTime() - n.getTimezoneOffset() * 60000).toISOString().slice(0, 10); })()); // 本地日期
const outMd = flag('out', '');
const TYPES = ['state', 'change', 'plan', 'method', 'progress', 'context'];

function loadRecords() {
  const p = path.resolve(input);
  const st = fs.statSync(p);
  if (st.isDirectory()) {
    const f = path.join(p, userId, 'records.jsonl');
    if (!fs.existsSync(f)) throw new Error('找不到 ' + f);
    return fs.readFileSync(f, 'utf8').split(/\r?\n/).filter((l) => l.trim()).map((l) => JSON.parse(l));
  }
  const o = JSON.parse(fs.readFileSync(p, 'utf8'));
  if (!Array.isArray(o.records)) throw new Error('导出件缺 records');
  return o.records;
}
const all = loadRecords();
// 窗口：含 asof 当天，共 days 天（本地日期字符串按 UTC 零点对齐，避免少算一天）
const end = Date.parse(asof) + 86400000 - 1;
const start = Date.parse(asof) - (days - 1) * 86400000;
const inWin = all.filter((r) => { const t = Date.parse(r.ts); return t >= start && t <= end; });
const num = (v) => (typeof v === 'number' && !isNaN(v) ? v : null);
const avg = (arr) => { const xs = arr.filter((x) => x !== null); return xs.length ? +(xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(2) : null; };
const day = (ts) => String(ts).slice(0, 10);

const byType = {}; TYPES.forEach((t) => (byType[t] = inWin.filter((r) => r.type === t).length));
const st = inWin.filter((r) => r.type === 'state');
const state = {
  n: st.length,
  mood: avg(st.map((r) => num(r.data && r.data.mood))), energy: avg(st.map((r) => num(r.data && r.data.energy))),
  stress: avg(st.map((r) => num(r.data && r.data.stress))), focus: avg(st.map((r) => num(r.data && r.data.focus))),
  selfEfficacy: avg(st.map((r) => num(r.data && r.data.selfEfficacy))),
  byDay: Object.fromEntries([...new Set(st.map((r) => day(r.ts)))].sort().map((d) => [d, avg(st.filter((r) => day(r.ts) === d).map((r) => num(r.data && r.data.mood)))])),
};
const ch = inWin.filter((r) => r.type === 'change');
const change = { n: ch.length, recoverMinAvg: avg(ch.map((r) => num(r.data && r.data.recoverMin))), triggers: [...new Set(ch.map((r) => (r.data && r.data.trigger) || '').filter(Boolean))].slice(0, 5) };
const pl = inWin.filter((r) => r.type === 'plan');
const dueSoon = pl.filter((r) => r.data && r.data.due && r.data.due >= asof && r.data.due <= new Date(end + 7 * 86400000).toISOString().slice(0, 10)).map((r) => ({ title: (r.data && r.data.title) || '', due: r.data.due }));
const plan = { n: pl.length, byKind: pl.reduce((m, r) => { const k = (r.data && r.data.kind) || '—'; m[k] = (m[k] || 0) + 1; return m; }, {}), dueSoon };
const me = inWin.filter((r) => r.type === 'method');
const method = { n: me.length, items: me.map((r) => ({ name: (r.data && r.data.name) || '', effect: num(r.data && r.data.effect) })).sort((a, b) => (b.effect || 0) - (a.effect || 0)).slice(0, 5) };
const pg = inWin.filter((r) => r.type === 'progress');
const bySub = {}; pg.forEach((r) => { const s = (r.data && r.data.subject) || '—'; bySub[s] = (bySub[s] || 0) + (num(r.data && r.data.minutes) || 0); });
const ev = {}; pg.forEach((r) => { const e = (r.data && r.data.evidence) || '—'; ev[e] = (ev[e] || 0) + 1; });
const progress = { n: pg.length, minutes: Object.values(bySub).reduce((a, b) => a + b, 0), bySubject: bySub, evidence: ev };
const cx = inWin.filter((r) => r.type === 'context');
const context = { n: cx.length, supportFamily: avg(cx.map((r) => num(r.data && r.data.supportFamily))), supportTeacher: avg(cx.map((r) => num(r.data && r.data.supportTeacher))), supportPeer: avg(cx.map((r) => num(r.data && r.data.supportPeer))), normPressure: avg(cx.map((r) => num(r.data && r.data.normPressure))) };

const signal = signalFor(all, { userId, asof }); // 联调：同一批记录派生 P-406 信号（v0.2）
const report = { schema: 'shouzhong/human-weekly/v0.2', userId, asof, days, window: { from: new Date(start).toISOString().slice(0, 10), to: asof }, totalAll: all.length, totalInWindow: inWin.length, byType, state, change, plan, method, progress, context, signal };
console.log(JSON.stringify(report));

if (outMd) {
  const md = [
    `# 人的系统 · 周报（${report.window.from} → ${report.window.to}，近 ${days} 天）`, '',
    `- 用户：${userId}；窗口内 ${inWin.length} 条（全部 ${all.length} 条）`,
    `- 分类：${TYPES.map((t) => `${t} ${byType[t]}`).join(' · ')}`, '',
    '## 状态', `- 均值：情绪 ${state.mood ?? '—'} / 精力 ${state.energy ?? '—'} / 压力 ${state.stress ?? '—'} / 专注 ${state.focus ?? '—'} / 自我效能 ${state.selfEfficacy ?? '—'}（${state.n} 次）`,
    `- 每日情绪：${Object.entries(state.byDay).map(([d, v]) => d.slice(5) + ' ' + (v ?? '—')).join('　') || '—'}`, '',
    '## 变化', `- ${change.n} 次；恢复分钟均值 ${change.recoverMinAvg ?? '—'}；触发：${change.triggers.join('、') || '—'}`, '',
    '## 计划', `- ${plan.n} 条；类型 ${JSON.stringify(plan.byKind)}；7 天内到期：${dueSoon.map((x) => `${x.title}(${x.due})`).join('、') || '无'}`, '',
    '## 方法', `- ${method.n} 条；效果前 5：${method.items.map((x) => `${x.name} ${x.effect ?? '—'}`).join('、') || '—'}`, '',
    '## 进度', `- ${progress.n} 条，共 ${progress.minutes} 分钟；按科目：${JSON.stringify(progress.bySubject)}；证据：${JSON.stringify(progress.evidence)}`, '',
    '## 情境', `- 支持：家人 ${context.supportFamily ?? '—'} / 老师 ${context.supportTeacher ?? '—'} / 同伴 ${context.supportPeer ?? '—'}；规范压力 ${context.normPressure ?? '—'}（${context.n} 次）`, '',
    '## 信号与建议（P-406 迷茫入口）', `- 信号：连续低精力 ${signal.signals.consecutiveLowEnergy} 天 · 3 天内到期计划 ${signal.signals.plansDueSoon} 件 · 近 7 天低效方法 ${signal.signals.lowEffectMethods} 条`, `- 建议：${signal.recommend.fallback ? '先记 1 条 state（情绪/精力/压力 1—5），再选自查句' : `${signal.recommend.class} → 方法卡 ${signal.recommend.card} + 心理卡 ${signal.recommend.psych}`}`, `- 理由：${signal.recommend.reason}`, '',
    '> 边界：自评与记录只用于自我调节，不计掌握度、不做诊断；持续两周以上情绪低落/失眠请转专业帮助（12356）。',
  ].join('\n');
  fs.writeFileSync(outMd, md + '\n');
  console.error('written ' + outMd);
}
