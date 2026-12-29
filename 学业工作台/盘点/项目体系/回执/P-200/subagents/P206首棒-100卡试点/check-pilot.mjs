// P-206 首棒 · 100 卡试点草案只读校验
// 只读 schema.v0.1.json / sample-100.json / pilot-100.draft.json / content 源卡 / 预研 check-draft.mjs；不写任何文件
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WS = path.resolve(HERE, '../../../../../..');
const SCHEMA_PATH = path.join(HERE, 'schema.v0.1.json');
const SAMPLE_PATH = path.join(HERE, 'sample-100.json');
const PILOT_PATH = path.join(HERE, 'pilot-100.draft.json');
const PRE_CHECK = path.resolve(HERE, '../P206首棒-考法schema/check-draft.mjs');

let pass = 0;
let fail = 0;
const failures = [];
function ok(cond, label) {
  if (cond) pass += 1;
  else { fail += 1; failures.push(label); }
}
const norm = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const isSub = (hay, needle) => {
  const n = norm(needle);
  return n.length > 0 && norm(hay).includes(n);
};
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

const schema = JSON.parse(fs.readFileSync(SCHEMA_PATH, 'utf8'));
const sample = JSON.parse(fs.readFileSync(SAMPLE_PATH, 'utf8'));
const pilot = JSON.parse(fs.readFileSync(PILOT_PATH, 'utf8'));

// ---------- 0. schema ----------
ok(schema.schema === 'shouzhong/p206/exam-method/v0.1', 'schema.v0.1 版本号正确');
const requiredFields = schema.fields?.definition?.required || [];
ok(isDeepStrictEqual([...requiredFields].sort(), ['angles', 'examples', 'motherQuestions', 'pitfalls', 'steps', 'template']), 'schema fields.required 六字段齐全');
ok(schema.fields?.labels?.angles === '考察角度' && schema.fields?.labels?.steps === '解题步骤' && schema.fields?.labels?.template === '模板' && schema.fields?.labels?.pitfalls === '易错' && schema.fields?.labels?.motherQuestions === '母题' && schema.fields?.labels?.examples === '示例', 'schema 中英字段映射齐全');
ok(!!schema.fields?.definition?.steps?.boundary?.ifEmptyRequire && !!schema.fields?.definition?.pitfalls?.boundary?.ifEmptyRequire && !!schema.fields?.definition?.motherQuestions?.boundary?.ifEmptyRequire, 'schema 三类边界口径（steps/pitfalls/motherQuestions）已写明');
ok((schema.hardConstraints || []).length >= 4, 'schema hardConstraints ≥4 条');

// ---------- 1. 源文件 sha256 未变 ----------
const srcFiles = [];
const boardsDir = path.join(WS, 'content/knowledge/boards');
for (const f of fs.readdirSync(boardsDir).filter((x) => x.endsWith('.json')).sort()) srcFiles.push('content/knowledge/boards/' + f);
srcFiles.push('content/knowledge/unassigned.json');
const live = {};
for (const rel of srcFiles) {
  const buf = fs.readFileSync(path.join(WS, rel));
  live[rel] = { bytes: buf.length, sha256: sha256(buf) };
}
const meta = pilot.meta || {};
ok(meta.sourceHashesUnchanged === true, 'build-pilot 记录 sourceHashesUnchanged=true');
ok(!!meta.sourceHashesBefore && !!meta.sourceHashesAfter && isDeepStrictEqual(meta.sourceHashesBefore, meta.sourceHashesAfter), 'sourceHashes before == after（44 文件）');
ok(Object.keys(meta.sourceHashesBefore || {}).length === 44, 'sourceHashes 覆盖 44 个源文件（实测 ' + Object.keys(meta.sourceHashesBefore || {}).length + '）');
ok(isDeepStrictEqual(meta.sourceHashesBefore, live), 'sourceHashesBefore 与当前磁盘 sha256 完全一致（源卡未变）');

// ---------- 2. sample-100 约束 ----------
const sItems = sample.items || [];
ok(sItems.length === 100, 'sample-100 条数 100（实测 ' + sItems.length + '）');
ok(new Set(sItems.map((x) => x.cardId)).size === 100, 'sample-100 cardId 唯一');
const quota = sample.meta?.quotaBySubject || {};
ok(Object.values(quota).reduce((a, b) => a + b, 0) === 100, 'sample-100 学科配额合计 100');
const bySubj = {}, byBoard = {};
let bnKey = 0, bnPit = 0, bnQuote = 0;
for (const x of sItems) {
  bySubj[x.subject] = (bySubj[x.subject] || 0) + 1;
  byBoard[x.boardId] = (byBoard[x.boardId] || 0) + 1;
  if (x.flags?.noKeyStepPhrase) bnKey++;
  if (x.flags?.noCommonPitfallPhrase) bnPit++;
  if (x.flags?.noQuote) bnQuote++;
}
for (const s of Object.keys(quota)) ok(bySubj[s] === quota[s], 'sample-100 学科配额达成：' + s + '=' + (bySubj[s] || 0) + '/' + quota[s]);
for (const b of ['WL-B01', 'WL-B04', 'SW-B01', 'WL-B06', 'SW-B04']) ok((byBoard[b] || 0) >= 1, 'sample-100 覆盖前 5 大板：' + b + '=' + (byBoard[b] || 0));
ok((byBoard['unassigned'] || 0) >= 1, 'sample-100 含 unassigned ≥1（实测 ' + (byBoard['unassigned'] || 0) + '）');
ok(bnKey >= 1, 'sample-100 含无「关键一步是」边界条目 ≥1（实测 ' + bnKey + '）');
ok(bnPit >= 1, 'sample-100 含无「常见易错是」边界条目 ≥1（实测 ' + bnPit + '）');
ok(!!sample.summary && sample.summary.unassignedCount === (byBoard['unassigned'] || 0), 'sample-100 summary.unassignedCount 一致');
ok(sItems.every((x) => typeof x.reason === 'string' && x.reason.length > 0), 'sample-100 每条有入选理由');
ok(sItems.every((x) => typeof x.gaokaoLen === 'number' && x.gaokaoLen > 150), 'sample-100 每条 gaokaoLen >150');

// ---------- 3. 源卡索引（读取当前磁盘） ----------
const cardIndex = new Map();
for (const f of fs.readdirSync(boardsDir).filter((x) => x.endsWith('.json')).sort()) {
  const j = JSON.parse(fs.readFileSync(path.join(boardsDir, f), 'utf8'));
  for (const c of j.cards || []) cardIndex.set(c.id, { file: 'content/knowledge/boards/' + f, subject: j.board.subject, boardId: j.board.id, card: c });
}
const un = JSON.parse(fs.readFileSync(path.join(WS, 'content/knowledge/unassigned.json'), 'utf8'));
for (const c of un.cards || []) cardIndex.set(c.id, { file: 'content/knowledge/unassigned.json', subject: '未分科', boardId: 'unassigned', card: c });

// ---------- 4. pilot 与 sample 一致 ----------
const items = pilot.items || [];
ok(pilot.schema === schema.schema, 'pilot.schema 与 schema 一致');
ok(items.length === 100, 'pilot 条数 100（实测 ' + items.length + '）');
let orderOk = items.length === sItems.length;
for (let i = 0; i < Math.min(items.length, sItems.length); i++) {
  if (items[i].cardId !== sItems[i].cardId) orderOk = false;
  if (items[i].id !== 'P206-EXAM-' + String(sItems[i].slot).padStart(4, '0')) orderOk = false;
}
ok(orderOk, 'pilot 100 条与 sample-100 顺序/cardId/id 一一对应');
ok(new Set(items.map((x) => x.id)).size === 100, 'pilot id 唯一');

function checkSlices(list, label, id, corpus) {
  const arr = Array.isArray(list) ? list : [];
  for (let i = 0; i < arr.length; i++) {
    const s = arr[i];
    ok(!!s && typeof s.text === 'string' && s.text.trim().length >= 2, id + ' ' + label + '[' + i + '] text 非空');
    ok(!!s && typeof s.evidence === 'string' && s.evidence.trim().length >= 2, id + ' ' + label + '[' + i + '] evidence 非空');
    if (s && typeof s.text === 'string') ok(isSub(corpus, s.text), id + ' ' + label + '[' + i + '] text 为原文逐字子串（无空造）');
    if (s && typeof s.evidence === 'string') ok(isSub(corpus, s.evidence), id + ' ' + label + '[' + i + '] evidence 为原文逐字子串');
  }
}

for (let k = 0; k < items.length; k++) {
  const it = items[k];
  const id = it.id || '(no-id)';
  const s = sItems[k];
  // 字段齐
  for (const key of ['schema', 'id', 'cardId', 'name', 'subject', 'boardId', 'source', 'original', 'fields', 'reviewStatus']) {
    ok(key in it, id + ' 顶层字段齐：' + key);
  }
  ok(/^P206-EXAM-\d{4}$/.test(it.id || ''), id + ' id 格式正确');
  ok(it.reviewStatus === '待核', id + ' reviewStatus=待核');
  ok(it.cardId === s.cardId && it.subject === s.subject && it.boardId === s.boardId, id + ' 与 sample-100 卡片元信息一致');
  // 来源存在
  const src = it.source || {};
  for (const key of ['file', 'cardId', 'field', 'anchor', 'disp', 'src_type', 'src_name', 'note']) ok(typeof src[key] === 'string', id + ' source.' + key + ' 存在');
  ok(src.field === 'gsrc.gaokao', id + ' source.field=gsrc.gaokao');
  ok(!!src.file && fs.existsSync(path.join(WS, src.file)), id + ' source.file 存在：' + src.file);
  const hit = cardIndex.get(it.cardId);
  ok(!!hit, id + ' 源卡存在：' + it.cardId);
  if (hit) {
    const c = hit.card;
    const g = c.gsrc || {};
    ok(hit.file === src.file && hit.subject === it.subject && hit.boardId === it.boardId, id + ' source.file/subject/boardId 与源卡一致');
    ok(c.disp_name === it.name, id + ' name 与源卡 disp_name 一致');
    ok((c.anchor ?? '') === src.anchor && (c.disp ?? '') === src.disp, id + ' anchor/disp 与源卡一致');
    ok((g.src_type ?? '') === src.src_type && (g.src_name ?? '') === src.src_name && (g.note ?? '') === src.note, id + ' src_type/src_name/note 与源卡一致');
    // 原文保留
    const orig = it.original || {};
    for (const key of ['gaokao', 'value', 'note', 'src_type', 'src_name']) {
      ok((orig[key] ?? '') === (g[key] ?? ''), id + ' original.' + key + ' 与源卡 gsrc 逐字相等');
    }
    ok(typeof orig.gaokao === 'string' && orig.gaokao.length > 150, id + ' original.gaokao >150（' + (orig.gaokao || '').length + '）');
    ok((orig.gaokao || '').length === s.gaokaoLen, id + ' original.gaokao 长度与 sample-100 一致');
  }
  const f = it.fields || {};
  for (const key of requiredFields) ok(key in f, id + ' fields 齐：' + key);
  const corpus = [it.original?.gaokao, it.original?.value, it.original?.note, it.original?.src_name, it.original?.src_type].map((x) => String(x ?? '')).join('\n');

  // angles
  ok(Array.isArray(f.angles) && f.angles.length >= 1, id + ' angles ≥1');
  checkSlices(f.angles, 'angles', id, corpus);

  // steps + template
  ok(Array.isArray(f.steps), id + ' steps 为数组');
  if (Array.isArray(f.steps) && f.steps.length === 0) {
    ok(typeof f.stepsMissingReason === 'string' && f.stepsMissingReason.length >= 4, id + ' steps=[] 且有 stepsMissingReason');
    ok(f.template === null, id + ' steps=[] 时 template=null');
  } else {
    ok(Array.isArray(f.steps) && f.steps.length >= 1, id + ' steps ≥1');
    checkSlices(f.steps, 'steps', id, corpus);
    const tp = f.template || {};
    ok(!!tp && typeof tp.text === 'string' && Array.isArray(tp.parts) && tp.parts.length >= 1, id + ' template 含 text/parts');
    if (Array.isArray(tp.parts)) {
      ok(tp.text === tp.parts.join(' → '), id + ' template.text === parts.join( → )');
      ok(tp.parts.length === f.steps.length, id + ' template.parts 长度 === steps 数');
      for (let i = 0; i < tp.parts.length; i++) {
        ok(typeof tp.parts[i] === 'string' && tp.parts[i].length > 0, id + ' template.parts[' + i + '] 非空');
        ok(isSub(corpus, tp.parts[i]), id + ' template.parts[' + i + '] 为原文逐字子串（无空造）');
      }
      ok(tp.parts.every((p, i) => p === f.steps[i].text), id + ' template.parts === steps[].text');
    }
  }

  // pitfalls
  ok(Array.isArray(f.pitfalls), id + ' pitfalls 为数组');
  if (Array.isArray(f.pitfalls) && f.pitfalls.length === 0) {
    ok(typeof f.pitfallsMissingReason === 'string' && f.pitfallsMissingReason.length >= 4, id + ' pitfalls=[] 且有 pitfallsMissingReason');
  } else {
    ok(Array.isArray(f.pitfalls) && f.pitfalls.length >= 1, id + ' pitfalls ≥1');
    checkSlices(f.pitfalls, 'pitfalls', id, corpus);
  }

  // motherQuestions
  ok(Array.isArray(f.motherQuestions), id + ' motherQuestions 为数组');
  if (Array.isArray(f.motherQuestions) && f.motherQuestions.length === 0) {
    ok(typeof f.motherQuestionsMissingReason === 'string' && f.motherQuestionsMissingReason.length >= 4, id + ' motherQuestions=[] 且有 motherQuestionsMissingReason');
  } else {
    ok(Array.isArray(f.motherQuestions) && f.motherQuestions.length >= 1, id + ' motherQuestions ≥1');
    checkSlices(f.motherQuestions, 'motherQuestions', id, corpus);
  }

  // examples
  ok(Array.isArray(f.examples), id + ' examples 为数组');
  if (Array.isArray(f.examples) && f.examples.length === 0) {
    ok(typeof f.examplesMissingReason === 'string' && f.examplesMissingReason.length >= 4, id + ' examples=[] 且有 examplesMissingReason');
  } else {
    ok(Array.isArray(f.examples) && f.examples.length >= 1, id + ' examples ≥1');
    checkSlices(f.examples, 'examples', id, corpus);
  }
}

// ---------- 5. 统计 ----------
const st = { stepsMissing: 0, stepsSingle: 0, pitfallsMissing: 0, motherMissing: 0, examplesMissing: 0, noKeyStepPhrase: 0, noCommonPitfallPhrase: 0, noQuote: 0 };
for (const it of items) {
  if (!it.fields.steps?.length) st.stepsMissing++;
  if (it.fields.steps?.length === 1) st.stepsSingle++;
  if (!it.fields.pitfalls?.length) st.pitfallsMissing++;
  if (!it.fields.motherQuestions?.length) st.motherMissing++;
  if (!it.fields.examples?.length) st.examplesMissing++;
  if (it.flags?.noKeyStepPhrase) st.noKeyStepPhrase++;
  if (it.flags?.noCommonPitfallPhrase) st.noCommonPitfallPhrase++;
  if (it.flags?.noQuote) st.noQuote++;
}
ok(isDeepStrictEqual(st, meta.stats), 'pilot.meta.stats 与现场统计一致');

// ---------- 6. 复跑预研 check-draft.mjs ----------
let preOut = '';
if (fs.existsSync(PRE_CHECK)) {
  const r = spawnSync(process.execPath, [PRE_CHECK], { encoding: 'utf8' });
  preOut = String(r.stdout || '') + String(r.stderr || '');
  ok(r.status === 0 && /check-draft:\s*PASS/.test(preOut), '预研 check-draft.mjs 复跑 PASS（exit=' + r.status + '）');
  const m = preOut.match(/通过\s*(\d+)\s*\/\s*共\s*(\d+)/);
  ok(!!m && m[1] === m[2], '预研 check-draft 全通过（' + (m ? m[1] + '/' + m[2] : '?') + '）');
} else {
  ok(false, '预研 check-draft.mjs 不存在：' + PRE_CHECK);
}

console.log('源文件 sha256：' + srcFiles.length + ' 个，前后一致=' + meta.sourceHashesUnchanged);
console.log('sample-100：' + sItems.length + ' 条；学科=' + JSON.stringify(bySubj) + '；前5板=' + JSON.stringify({ 'WL-B01': byBoard['WL-B01'] || 0, 'WL-B04': byBoard['WL-B04'] || 0, 'SW-B01': byBoard['SW-B01'] || 0, 'WL-B06': byBoard['WL-B06'] || 0, 'SW-B04': byBoard['SW-B04'] || 0 }) + '；unassigned=' + (byBoard['unassigned'] || 0));
console.log('pilot 边界统计：' + JSON.stringify(st));
console.log('预研 check-draft 复跑：' + (preOut.match(/check-draft:[^\n]*/) || ['(未输出)'])[0]);
if (fail > 0) {
  for (const f of failures.slice(0, 40)) console.error('FAIL ' + f);
  console.error('check-pilot: FAIL（通过 ' + pass + ' / 错误 ' + fail + '）');
  process.exit(1);
}
console.log('check-pilot: PASS（通过 ' + pass + ' / 共 ' + pass + '）');
process.exit(0);