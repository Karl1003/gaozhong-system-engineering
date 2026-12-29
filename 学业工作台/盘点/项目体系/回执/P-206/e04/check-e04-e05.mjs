/* check-e04-e05.mjs · P-206 E04 前端分块原型 + E05 大段文字回归 只读校验（草案）
 * 只读：读 pilot-100.draft.json / render-exam-method.js / exam-method.css / demo.html / findings.md，不写任何文件。
 * 校验：六字段标签分块、*MissingReason 占位、reviewStatus=待核 标识、演示数据来自 pilot 且 cardId 存在、
 *       E05 单段阈值（120 字，依据见 findings）无超阈值块、同心圆角公式声明、无外链。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PILOT_DIR = path.join(HERE, '..', 'P206首棒-100卡试点');
const PILOT_PATH = path.join(PILOT_DIR, 'pilot-100.draft.json');
const RENDERER_PATH = path.join(HERE, 'render-exam-method.js');
const CSS_PATH = path.join(HERE, 'exam-method.css');
const DEMO_PATH = path.join(HERE, 'demo.html');
const FINDINGS_PATH = path.join(HERE, 'findings.md');

let pass = 0;
const failures = [];
function check(name, cond, detail) {
  if (cond) { pass++; return true; }
  failures.push(name + (detail ? ' — ' + detail : ''));
  return false;
}
const read = (p) => fs.readFileSync(p, 'utf8');
const exists = (p) => fs.existsSync(p);

for (const [label, p] of [['render-exam-method.js', RENDERER_PATH], ['exam-method.css', CSS_PATH], ['demo.html', DEMO_PATH], ['findings.md', FINDINGS_PATH]]) {
  check('交付物存在：' + label, exists(p), p);
}

const mod = await import(pathToFileURL(RENDERER_PATH).href);
const R = mod.default || mod;
const renderExamMethod = mod.renderExamMethod || R.renderExamMethod;
check('renderer 可被 Node import 且导出 renderExamMethod', typeof renderExamMethod === 'function');
check('renderer 导出六字段顺序与标签', Array.isArray(R.FIELD_ORDER) && R.FIELD_ORDER.join(',') === 'angles,steps,template,pitfalls,motherQuestions,examples' && R.LABELS && R.LABELS.angles === '考察角度' && R.LABELS.steps === '解题步骤' && R.LABELS.template === '模板' && R.LABELS.pitfalls === '易错' && R.LABELS.motherQuestions === '母题' && R.LABELS.examples === '示例');
check('E05 阈值常量为 120 字', R.BLOCK_TEXT_THRESHOLD === 120, String(R.BLOCK_TEXT_THRESHOLD));

const pilot = JSON.parse(read(PILOT_PATH));
const items = pilot.items || [];
check('pilot-100.draft.json 有 100 条', items.length === 100, String(items.length));
const byId = new Map(items.map((r) => [r.id, r]));
const byCard = new Map(items.map((r) => [r.cardId, r]));

const LABELS = ['考察角度', '解题步骤', '模板', '易错', '母题', '示例'];
const FIELDS = ['angles', 'steps', 'template', 'pitfalls', 'motherQuestions', 'examples'];
const REASON_KEY = { angles: null, steps: 'stepsMissingReason', template: 'stepsMissingReason', pitfalls: 'pitfallsMissingReason', motherQuestions: 'motherQuestionsMissingReason', examples: 'examplesMissingReason' };

function decodeEntities(s) {
  return s
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
}
function textBlocks(html) {
  const s = html.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<script[\s\S]*?<\/script>/gi, '');
  return s.split(/<[^>]+>/).map(decodeEntities).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
}
function maxBlock(html) {
  const blocks = textBlocks(html);
  let max = 0, where = '';
  for (const b of blocks) { if (b.length > max) { max = b.length; where = b.slice(0, 40); } }
  return { max, where, count: blocks.length };
}
const THRESHOLD = R.BLOCK_TEXT_THRESHOLD;
function isFieldEmpty(rec, field) {
  const f = rec.fields || {};
  if (field === 'template') return !f.template || !Array.isArray(f.template.parts) || f.template.parts.length === 0 || !Array.isArray(f.steps) || f.steps.length === 0;
  return !Array.isArray(f[field]) || f[field].length === 0;
}
function emptyReason(rec, field) {
  const key = REASON_KEY[field];
  const val = key ? (rec.fields || {})[key] : '';
  return typeof val === 'string' ? val.trim() : '';
}

/* ---------- 1. demo.html 检查 ---------- */
const demoHtml = read(DEMO_PATH);
check('demo 引用 exam-method.css（相对路径，无服务器依赖）', /<link[^>]+href="exam-method\.css"/.test(demoHtml));
check('demo 无外部脚本/外链（无 http/https、无 <script）', !/https?:\/\//i.test(demoHtml) && !/<script\b/i.test(demoHtml));

const articleRe = /<article\b[^>]*data-module="exam-method"[^>]*>[\s\S]*?<\/article>/g;
const articles = demoHtml.match(articleRe) || [];
const demoCards = articles.map((html) => {
  const open = html.slice(0, html.indexOf('>') + 1);
  const attr = (name) => { const m = open.match(new RegExp(name + '="([^"]*)"')); return m ? decodeEntities(m[1]) : ''; };
  return { html, cardId: attr('data-card-id'), pilotId: attr('data-pilot-id'), subject: attr('data-subject'), reviewStatus: attr('data-review-status') };
});
check('demo 至少 6 条样例', demoCards.length >= 6, String(demoCards.length));
const demoSubjects = new Set(demoCards.map((c) => c.subject));
for (const subj of ['语文', '数学', '英语', '物理', '化学', '生物']) {
  check('demo 覆盖六科之一：' + subj, demoSubjects.has(subj));
}
const demoRecords = [];
for (const c of demoCards) {
  const rec = byCard.get(c.cardId);
  check('demo cardId 在 pilot-100 存在：' + c.cardId, !!rec);
  check('demo pilotId 与 pilot 记录一致：' + c.pilotId, !!rec && rec.id === c.pilotId, rec ? rec.id : 'missing');
  if (rec) demoRecords.push({ c, rec });
}
check('demo 含 stepsMissing 边界样例（steps 为空 + stepsMissingReason 上屏）', demoRecords.some(({ c, rec }) => isFieldEmpty(rec, 'steps') && emptyReason(rec, 'steps') && c.html.includes(emptyReason(rec, 'steps'))));
check('demo 含 examplesMissing 边界样例（examples 为空 + examplesMissingReason 上屏）', demoRecords.some(({ c, rec }) => isFieldEmpty(rec, 'examples') && emptyReason(rec, 'examples') && c.html.includes(emptyReason(rec, 'examples'))));

for (const { c, rec } of demoRecords) {
  const labelsOk = LABELS.map((lb) => c.html.includes('>' + lb + '<'));
  check('demo 六字段标签齐全：' + c.cardId, labelsOk.every(Boolean), labelsOk.map((v, i) => v ? '' : LABELS[i]).filter(Boolean).join('/'));
  const fieldsInHtml = [...c.html.matchAll(/data-field="([^"]+)"/g)].map((m) => m[1]);
  check('demo 六字段块顺序与数量：' + c.cardId, fieldsInHtml.join(',') === FIELDS.join(','), fieldsInHtml.join(','));
  check('demo reviewStatus=待核 可见标识：' + c.cardId, c.reviewStatus === rec.reviewStatus && c.html.includes('>' + rec.reviewStatus + '<'), c.reviewStatus);
  const renderedNow = renderExamMethod(rec).trim();
  check('demo 静态 HTML 与 renderer 现渲染逐字一致（数据只来自 pilot）：' + c.cardId, c.html.trim() === renderedNow);
  const mb = maxBlock(c.html);
  check('demo 单块文本 ≤' + THRESHOLD + ' 字：' + c.cardId, mb.max <= THRESHOLD, '最大 ' + mb.max + ' 字：' + mb.where);
  for (const field of FIELDS) {
    if (isFieldEmpty(rec, field)) {
      const reason = emptyReason(rec, field);
      if (reason) check('demo 空字段显示 reason（' + c.cardId + ' / ' + field + '）', c.html.includes(reason) && c.html.includes('data-missing="1"'), reason.slice(0, 24));
    }
  }
}

/* ---------- 2. 代表样例渲染输出逐项检查 ---------- */
const REPRESENTATIVE = demoRecords.filter(({ rec }) => rec);
check('代表样例 ≥6 条', REPRESENTATIVE.length >= 6, String(REPRESENTATIVE.length));
for (const { rec } of REPRESENTATIVE) {
  const html = renderExamMethod(rec);
  for (const lb of LABELS) {
    check('渲染输出含字段标签「' + lb + '」：' + rec.id, html.includes('>' + lb + '<'));
  }
  check('渲染输出含六字段分块：' + rec.id, FIELDS.every((f) => html.includes('data-field="' + f + '"')));
  check('渲染输出保留 reviewStatus=待核：' + rec.id, html.includes('data-review-status="' + rec.reviewStatus + '"') && html.includes('>' + rec.reviewStatus + '<'));
  check('渲染输出无空白字段块：' + rec.id, FIELDS.every((f) => new RegExp('data-field="' + f + '"[\\s\\S]*?<div class="em-block-body">[\\s\\S]*?\\S[\\s\\S]*?<\\/div>').test(html)));
}
for (const { rec } of REPRESENTATIVE) {
  for (const field of FIELDS) {
    if (isFieldEmpty(rec, field)) {
      const reason = emptyReason(rec, field);
      const html = renderExamMethod(rec);
      if (reason) check('直接渲染空字段显示 reason：' + rec.id + ' / ' + field, html.includes(reason) && html.includes('data-missing-field="' + field + '"'), reason.slice(0, 24));
    }
  }
}

/* ---------- 3. 全量 100 条回归：标签/占位/E05 单段阈值 ---------- */
let globalMax = { max: 0, where: '', record: '' };
let overThreshold = 0;
let emptyReasonCases = 0;
for (const rec of items) {
  const html = renderExamMethod(rec);
  check('100 条六字段块齐全：' + rec.id, FIELDS.every((f) => html.includes('data-field="' + f + '"')) && LABELS.every((lb) => html.includes('>' + lb + '<')));
  for (const field of FIELDS) {
    if (isFieldEmpty(rec, field)) {
      const reason = emptyReason(rec, field);
      emptyReasonCases++;
      check('100 条空字段 reason 占位：' + rec.id + ' / ' + field, !!reason && html.includes(reason) && html.includes('data-missing-field="' + field + '"'), reason || '缺 *MissingReason');
    }
  }
  const mb = maxBlock(html);
  if (mb.max > THRESHOLD) overThreshold++;
  if (mb.max > globalMax.max) globalMax = { max: mb.max, where: mb.where, record: rec.id };
  check('E05 单块文本 ≤' + THRESHOLD + ' 字：' + rec.id, mb.max <= THRESHOLD, '最大 ' + mb.max + ' 字：' + mb.where);
}
check('全量 100 条无超阈值单段文本', overThreshold === 0, String(overThreshold));

/* ---------- 4. 缺失分支单测（不改 pilot 数据，内存拷贝） ---------- */
const base = byId.get('P206-EXAM-0001');
const existingReason = emptyReason(byId.get('P206-EXAM-0014'), 'examples');
const clonePit = JSON.parse(JSON.stringify(base));
clonePit.fields.pitfalls = [];
clonePit.fields.pitfallsMissingReason = existingReason;
const pitHtml = renderExamMethod(clonePit);
check('边界分支：pitfalls 为空显示 pitfallsMissingReason 占位', pitHtml.includes(existingReason) && pitHtml.includes('data-missing-field="pitfalls"') && pitHtml.includes('data-missing-source="pitfallsMissingReason"'));
const cloneMq = JSON.parse(JSON.stringify(base));
cloneMq.fields.motherQuestions = [];
cloneMq.fields.motherQuestionsMissingReason = existingReason;
const mqHtml = renderExamMethod(cloneMq);
check('边界分支：motherQuestions 为空显示 motherQuestionsMissingReason 占位', mqHtml.includes(existingReason) && mqHtml.includes('data-missing-field="motherQuestions"'));
const cloneAngles = JSON.parse(JSON.stringify(base));
cloneAngles.fields.angles = [];
const angHtml = renderExamMethod(cloneAngles);
check('边界分支：angles 为空也显示占位不空白', angHtml.includes('data-missing-field="angles"') && angHtml.includes('缺口占位') && angHtml.includes('不得补写'));

/* ---------- 5. 样式/圆角/阈值依据检查 ---------- */
const css = read(CSS_PATH);
check('CSS 含外圆角变量 28px', /--em-r-outer:\s*28px/.test(css));
check('CSS 含内边距变量 17px（卡片内边距 16–18px 规范）', /--em-card-pad:\s*17px/.test(css));
check('CSS 同心圆角公式：内圆角 = calc(outer − bw − pad)', /--em-r-inner:\s*max\(0px,\s*calc\(var\(--em-r-outer\)\s*-\s*var\(--em-bw\)\s*-\s*var\(--em-card-pad\)\)\)/.test(css));
check('CSS 嵌套条目圆角按公式取 0：max(0px, inner − block-bw − block-pad)', /--em-r-item:\s*max\(0px,\s*calc\(var\(--em-r-inner\)\s*-\s*var\(--em-block-bw\)\s*-\s*var\(--em-block-pad\)\)\)/.test(css));
check('CSS 使用宿主令牌 var(--line/--tx/--panel/--acc) 或内置回退', /var\(--line,/.test(css) && /var\(--tx,/.test(css) && /var\(--panel,/.test(css) && /var\(--acc,/.test(css));
check('圆角数值：28 − 1 − 17 = 10px；10 − 1 − 12 < 0 → 0px', (28 - 1 - 17) === 10 && Math.max(0, 10 - 1 - 12) === 0);
const findings = read(FINDINGS_PATH);
check('findings 记录 E05 阈值 120 与 pilot 最大切片 98 的依据', findings.includes('120') && findings.includes('98') && findings.includes('阈值'));
check('findings 记录圆角计算（28/17/10/0）', findings.includes('28') && findings.includes('17') && findings.includes('10') && findings.includes('内圆角'));

/* ---------- 输出 ---------- */
const total = pass + failures.length;
const pilotMax = (() => {
  let max = 0;
  for (const r of items) {
    for (const k of ['angles', 'steps', 'pitfalls', 'motherQuestions', 'examples']) for (const it of r.fields[k] || []) max = Math.max(max, it.text.length);
  }
  return max;
})();
console.log('check-e04-e05（只读）：E04 分块渲染 + E05 大段文字回归');
console.log('样例：demo ' + demoCards.length + ' 条；代表样例 ' + REPRESENTATIVE.length + ' 条；覆盖学科 ' + [...demoSubjects].join('、'));
console.log('pilot 全量：' + items.length + ' 条；空字段 reason 用例 ' + emptyReasonCases + ' 个；pilot 字段切片最大 ' + pilotMax + ' 字');
console.log('E05 阈值 ' + THRESHOLD + ' 字/单块（依据：排版规范阅读段最大行宽约 72 汉字，120≈1.7 行；pilot 实测最大 ' + pilotMax + ' 字，留余量）；全量 100 条渲染最大单块 ' + globalMax.max + ' 字（' + globalMax.record + '）≤ ' + THRESHOLD + '；超阈值块 ' + overThreshold + ' 个');
if (failures.length) {
  console.error('FAIL 项：');
  for (const f of failures) console.error(' - ' + f);
  console.log('check-e04-e05: FAIL（通过 ' + pass + ' / 共 ' + total + '；失败 ' + failures.length + '）');
  process.exit(1);
}
console.log('check-e04-e05: PASS（通过 ' + pass + ' / 共 ' + total + '）');
process.exit(0);