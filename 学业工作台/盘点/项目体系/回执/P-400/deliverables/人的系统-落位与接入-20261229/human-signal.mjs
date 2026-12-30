// 人的系统 → P-406 信号（human-signal.mjs）v0.2 —— 只读：读记录，派生信号，调 recommend 给出「今天走哪张卡」。
// 用法：node human-signal.mjs <dataRoot|export.json> [--userId=u-main] [--asof=YYYY-MM-DD]
// 输出：一行 JSON {asof,userId,total,signals:{consecutiveLowEnergy,plansDueSoon,lowEffectMethods},recommend:{class,card,psych,reason,fallback}}
// v0.2（2026-12-30 第四十一次接力）：拆出 signalFor(records,{userId,asof}) 供 human-weekly 联调；CLI 仅在直接运行时执行。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { recommend } from '../P-406-迷茫入口-20261230/recommend.mjs';

const localDate = () => { const n = new Date(); return new Date(n.getTime() - n.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const day = (ts) => String(ts).slice(0, 10);

/** 纯函数：给一批记录（可含多类型），返回信号与推荐。 */
export function signalFor(all, { userId = 'u-main', asof = localDate() } = {}) {
  const states = all.filter((r) => r.type === 'state').sort((a, b) => String(a.ts).localeCompare(String(b.ts)));
  // 连续几天（以 state 记录出现的日期为准）精力 ≤2：从最近一天往前数，遇到 >2 就停
  let consecutiveLowEnergy = 0;
  const byDay = {};
  states.forEach((r) => { const d = day(r.ts); const e = Number(r.data && r.data.energy); if (!isNaN(e)) byDay[d] = Math.min(byDay[d] == null ? 5 : byDay[d], e); });
  const days = Object.keys(byDay).sort().reverse();
  for (const d of days) { if (byDay[d] <= 2) consecutiveLowEnergy++; else break; }
  // 3 天内到期的计划件数（asof 起算 2 天）
  const due = all.filter((r) => r.type === 'plan' && r.data && r.data.due && r.data.due >= asof && r.data.due <= new Date(Date.parse(asof) + 2 * 86400000).toISOString().slice(0, 10)).length;
  // 近 7 天 method 记录里效果 ≤2 的条数
  const recent = all.filter((r) => r.type === 'method' && Date.parse(r.ts) >= Date.parse(asof) - 7 * 86400000);
  const lowEffectMethods = recent.filter((r) => Number(r.data && r.data.effect) <= 2).length;
  const answers = [];
  if (consecutiveLowEnergy >= 2) answers.push('疲惫');
  if (due > 3) answers.push('信息过载');
  if (lowEffectMethods >= 2) answers.push('受挫');
  const rec = recommend({ answers, state: states.slice(-1) });
  return { asof, userId, total: all.length, signals: { consecutiveLowEnergy, plansDueSoon: due, lowEffectMethods }, recommend: rec };
}

export function loadInput(input, userId) {
  const p = path.resolve(input);
  if (fs.statSync(p).isDirectory()) {
    const f = path.join(p, userId, 'records.jsonl');
    if (!fs.existsSync(f)) return [];
    return fs.readFileSync(f, 'utf8').split(/\r?\n/).filter((l) => l.trim()).map((l) => JSON.parse(l));
  }
  return JSON.parse(fs.readFileSync(p, 'utf8')).records || [];
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  const flag = (k, d) => { const a = args.find((x) => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
  const input = args.find((a) => !a.startsWith('--'));
  if (!input) { console.error('用法：node human-signal.mjs <dataRoot|export.json> [--userId=u-main] [--asof=YYYY-MM-DD]'); process.exit(2); }
  const userId = flag('userId', 'u-main');
  const asof = flag('asof', localDate());
  const all = loadInput(input, userId);
  console.log(JSON.stringify(signalFor(all, { userId, asof })));
}
