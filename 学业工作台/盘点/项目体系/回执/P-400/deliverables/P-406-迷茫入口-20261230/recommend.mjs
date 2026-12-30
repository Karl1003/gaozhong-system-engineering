// 迷茫分型推荐（recommend.mjs）v0.1 —— 规则引擎，零依赖，只读 02 表与 05 数据。
// 用法：node recommend.mjs --selftest   |   import { recommend } from './recommend.mjs'
// 输入：{ answers?: string[]（自查句对应的类名）, state?: [{ts, data:{energy,stress,...}}] }
// 输出：{class, card, psych, reason, fallback}
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const CLASSES = ['目标缺失', '意义感弱', '受挫', '疲惫', '比较', '信息过载'];
const PRIORITY = ['疲惫', '目标缺失', '信息过载', '受挫', '比较', '意义感弱']; // 并列时先取靠前的

function loadMap() {
  const md = fs.readFileSync(path.join(here, '02-迷茫自查6类.md'), 'utf8');
  const map = {};
  for (const line of md.split(/\r?\n/)) {
    if (!line.startsWith('|')) continue;
    const m = line.match(/M-\d{2}/), p = line.match(/PSY-\d{2}/);
    const cls = CLASSES.find((c) => line.includes(c));
    if (cls && m && p) map[cls] = { card: m[0], psych: p[0] };
  }
  return map;
}

export function recommend(input = {}) {
  const map = loadMap();
  const st = Array.isArray(input.state) ? input.state : [];
  const answers = Array.isArray(input.answers) ? input.answers.filter((c) => CLASSES.includes(c)) : [];
  const latest = st.length ? st[st.length - 1] : null;
  const energy = latest && latest.data ? Number(latest.data.energy) : null;
  if (!answers.length && !latest) {
    return { class: null, card: null, psych: null, reason: '先记 1 条 state（情绪/精力/压力 1—5），再选自查句', fallback: true };
  }
  let cls = null, reason = '';
  if (energy !== null && !isNaN(energy) && energy <= 2) { cls = '疲惫'; reason = `最近一条 state 精力 ${energy} ≤2`; }
  else if (answers.length) {
    const count = {};
    answers.forEach((a) => (count[a] = (count[a] || 0) + 1));
    const max = Math.max(...Object.values(count));
    cls = PRIORITY.find((c) => count[c] === max) || answers[0];
    reason = `自查句命中 ${answers.length} 次：${Object.entries(count).map(([k, v]) => k + '×' + v).join('、')}`;
  } else {
    cls = null;
  }
  const hit = cls ? map[cls] : null;
  if (!cls) return { class: null, card: null, psych: null, reason: '精力未见低：先做 02 表 18 问自查，选最像的 1—2 句再走卡', fallback: true };
  return { class: cls, card: hit ? hit.card : null, psych: hit ? hit.psych : null, reason, fallback: false };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const cases = [
    ['无记录无答案 → 兜底', {}, (r) => r.fallback === true && /state/.test(r.reason)],
    ['精力 2 → 疲惫 M-04', { state: [{ ts: '2026-12-30T08:00:00Z', data: { energy: 2 } }] }, (r) => r.class === '疲惫' && r.card === 'M-04' && r.psych === 'PSY-01'],
    ['精力 4 + 比较 → 比较 M-05', { state: [{ data: { energy: 4 } }], answers: ['比较'] }, (r) => r.class === '比较' && r.card === 'M-05' && r.psych === 'PSY-12'],
    ['答案 信息过载×2 → 信息过载 M-06', { answers: ['目标缺失', '信息过载', '信息过载'] }, (r) => r.class === '信息过载' && r.card === 'M-06'],
    ['并列 疲惫+比较 → 疲惫', { answers: ['疲惫', '比较'] }, (r) => r.class === '疲惫' && r.card === 'M-04'],
    ['精力 1 + 答案 比较 → 仍 疲惫', { state: [{ data: { energy: 1 } }], answers: ['比较'] }, (r) => r.class === '疲惫'],
    ['精力 4 无答案 → 引导自查（不出卡）', { state: [{ data: { energy: 4 } }] }, (r) => r.class === null && r.card === null && r.fallback === true && /自查/.test(r.reason)],
  ];
  let pass = 0;
  for (const [name, input, check] of cases) {
    const r = recommend(input); const ok = check(r);
    if (ok) pass++;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name} → ${JSON.stringify(r)}`);
  }
  console.log(JSON.stringify({ passed: pass, total: cases.length }));
  process.exit(pass === cases.length ? 0 : 1);
}
