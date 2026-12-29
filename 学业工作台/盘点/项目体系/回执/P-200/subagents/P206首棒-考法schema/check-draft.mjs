// P-206 首棒预研 · 考法 schema v0.1 金样草案只读校验
// 只读同目录 schema.draft.json / gold-10.draft.json 与 学业工作台/content/knowledge/ 源数据；不写任何文件
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WS = path.resolve(HERE, '../../../../../..');
const SCHEMA_PATH = path.join(HERE, 'schema.draft.json');
const GOLD_PATH = path.join(HERE, 'gold-10.draft.json');

let pass = 0;
let fail = 0;
const failures = [];
function ok(cond, label) {
  if (cond) pass += 1;
  else { fail += 1; failures.push(label); }
}
function norm(s) {
  return String(s ?? '').replace(/\s+/g, ' ').trim();
}
function isSub(hay, needle) {
  const n = norm(needle);
  return n.length > 0 && norm(hay).includes(n);
}

const schema = JSON.parse(fs.readFileSync(SCHEMA_PATH, 'utf8'));
const gold = JSON.parse(fs.readFileSync(GOLD_PATH, 'utf8'));

// ---------- 0. schema 文件自检 ----------
ok(schema.schema === 'shouzhong/p206/exam-method/v0.1', 'schema 版本号正确');
const fieldLabels = schema.fields?.labels || {};
const requiredFields = schema.fields?.definition?.required || [];
ok(isDeepStrictEqual([...requiredFields].sort(), ['angles', 'examples', 'motherQuestions', 'pitfalls', 'steps', 'template']), 'schema fields.required 六字段齐全');
ok(fieldLabels.angles === '考察角度' && fieldLabels.steps === '解题步骤' && fieldLabels.template === '模板' && fieldLabels.pitfalls === '易错' && fieldLabels.motherQuestions === '母题' && fieldLabels.examples === '示例', 'schema 中英字段映射齐全');
ok(Array.isArray(schema.validatorRules) && schema.validatorRules.length >= 4, 'schema validatorRules 已登记');

// ---------- 1. 数据源计数复核（只读，重算 825） ----------
const KNOW = path.join(WS, 'content/knowledge');
const boardsDir = path.join(KNOW, 'boards');
let totalCards = 0, overBoards = 0, noGsrc = 0;
const cardIndex = new Map();
for (const f of fs.readdirSync(boardsDir).filter((x) => x.endsWith('.json')).sort()) {
  const j = JSON.parse(fs.readFileSync(path.join(boardsDir, f), 'utf8'));
  for (const c of j.cards || []) {
    totalCards += 1;
    const ga = String(c.gsrc?.gaokao ?? '');
    if (ga.length > 150) overBoards += 1;
    if (!c.gsrc) noGsrc += 1;
    cardIndex.set(c.id, { file: 'content/knowledge/boards/' + f, subject: j.board?.subject, boardId: j.board?.id, card: c });
  }
}
const un = JSON.parse(fs.readFileSync(path.join(KNOW, 'unassigned.json'), 'utf8'));
let unCards = 0, overUn = 0;
for (const c of un.cards || []) {
  unCards += 1;
  totalCards += 1;
  const ga = String(c.gsrc?.gaokao ?? '');
  if (ga.length > 150) overUn += 1;
  if (!c.gsrc) noGsrc += 1;
  cardIndex.set(c.id, { file: 'content/knowledge/unassigned.json', subject: '未分科', boardId: 'unassigned', card: c });
}
ok(totalCards === 1686, '源数据总卡数 1686（实测 ' + totalCards + '）');
ok(overBoards === 819 && overUn === 6 && overBoards + overUn === 825, 'gaokao>150 计数 819+6=825（实测 ' + overBoards + '+' + overUn + '）');
ok(totalCards - noGsrc === 1550, '含 gsrc 卡数 1550（实测 ' + (totalCards - noGsrc) + '）');
const t = schema.sourceData.totals;
ok(t.totalCards === totalCards && t.boardsCards === 1670 && t.unassignedCards === 16 && t.gaokaoOver150Total === 825 && t.gaokaoOver150Boards === 819 && t.gaokaoOver150Unassigned === 6, 'schema.sourceData.totals 与现场重算一致');

// ---------- 2. 金样整体 ----------
const items = gold.items || [];
ok(gold.schema === schema.schema, 'gold.schema 与 schema 一致');
ok(items.length === 10, '金样 10 条（实测 ' + items.length + '）');
ok(new Set(items.map((x) => x.id)).size === 10, '金样 id 唯一');
ok(new Set(items.map((x) => x.cardId)).size === 10, '金样 cardId 唯一');
const subjects = new Set(items.map((x) => x.subject));
ok(['语文', '数学', '英语', '物理', '化学', '生物'].every((s) => subjects.has(s)), '金样覆盖六科');

// ---------- 3. 逐条校验 ----------
function checkSlices(list, label, itemId) {
  ok(Array.isArray(list) && list.length >= 1, itemId + ' ' + label + ' 非空数组');
  if (!Array.isArray(list)) return;
  for (let i = 0; i < list.length; i += 1) {
    const s = list[i];
    ok(!!s && typeof s.text === 'string' && s.text.trim().length >= 2, itemId + ' ' + label + '[' + i + '] 有 text');
    ok(!!s && typeof s.evidence === 'string' && s.evidence.trim().length > 0, itemId + ' ' + label + '[' + i + '] 有 evidence');
    if (s && typeof s.text === 'string' && typeof s.evidence === 'string') {
      ok(isSub(s.evidence, s.text), itemId + ' ' + label + '[' + i + '] text 由 evidence 支撑');
    }
  }
}

for (const it of items) {
  const id = it.id || '(no-id)';
  // 字段齐
  for (const k of ['id', 'cardId', 'name', 'subject', 'boardId', 'source', 'original', 'fields', 'reviewStatus']) {
    ok(k in it, id + ' 顶层字段齐：' + k);
  }
  ok(it.reviewStatus === '待核', id + ' reviewStatus=待核');
  // 来源存在
  const src = it.source || {};
  for (const k of ['file', 'cardId', 'field', 'anchor', 'disp', 'src_type', 'src_name', 'note']) {
    ok(typeof src[k] === 'string', id + ' source.' + k + ' 存在');
  }
  ok(src.field === 'gsrc.gaokao', id + ' source.field=gsrc.gaokao');
  const abs = path.join(WS, src.file || '');
  ok(!!src.file && fs.existsSync(abs), id + ' 源文件存在：' + src.file);
  const hit = cardIndex.get(it.cardId);
  ok(!!hit, id + ' 源卡在知识卡索引中：' + it.cardId);
  let card = null, g = null;
  if (hit) {
    card = hit.card;
    g = card.gsrc || {};
    ok(hit.file === src.file, id + ' source.file 与源卡所在文件一致');
    ok(card.anchor === src.anchor && card.disp === src.disp, id + ' anchor/disp 与源卡一致');
    ok(card.disp_name === it.name, id + ' name 与源卡 disp_name 一致');
    ok(hit.subject === it.subject, id + ' subject 与源板一致');
    ok(hit.boardId === it.boardId, id + ' boardId 与源板一致');
    ok((g.src_type ?? '') === src.src_type && (g.src_name ?? '') === src.src_name && (g.note ?? '') === src.note, id + ' src_type/src_name/note 与源卡一致');
    // 原文保留
    const orig = it.original || {};
    for (const k of ['gaokao', 'value', 'note', 'src_type', 'src_name']) {
      ok((orig[k] ?? '') === (g[k] ?? ''), id + ' original.' + k + ' 与源卡逐字一致');
    }
    ok(typeof orig.gaokao === 'string' && orig.gaokao.length > 150, id + ' original.gaokao 长度 >150（' + (orig.gaokao || '').length + '）');
  }
  // 字段齐 + 无空造
  const f = it.fields || {};
  for (const k of requiredFields) ok(k in f, id + ' fields 齐：' + k);
  const corpus = [it.original?.gaokao, it.original?.value, it.original?.note, it.original?.src_name, it.original?.src_type].map((x) => String(x ?? '')).join('\n');
  for (const label of ['angles', 'pitfalls', 'motherQuestions', 'examples']) {
    checkSlices(f[label], label, id);
    for (const s of f[label] || []) {
      if (s && typeof s.evidence === 'string') ok(isSub(corpus, s.evidence), id + ' ' + label + ' 证据为原文逐字子串');
      if (s && typeof s.text === 'string') ok(isSub(corpus, s.text), id + ' ' + label + ' 文本为原文逐字子串（无空造）');
    }
  }
  ok(Array.isArray(f.steps) && f.steps.length >= 2, id + ' steps ≥2（实测 ' + (f.steps?.length ?? 0) + '）');
  checkSlices(f.steps, 'steps', id);
  for (const s of f.steps || []) {
    if (s && typeof s.evidence === 'string') ok(isSub(corpus, s.evidence), id + ' steps 证据为原文逐字子串');
    if (s && typeof s.text === 'string') ok(isSub(corpus, s.text), id + ' steps 文本为原文逐字子串（无空造）');
  }
  const tp = f.template || {};
  ok(typeof tp.text === 'string' && tp.text.length > 0 && Array.isArray(tp.parts) && tp.parts.length >= 1, id + ' template 含 text/parts');
  if (Array.isArray(tp.parts)) {
    ok(tp.text === tp.parts.join(' → '), id + ' template.text === parts.join( → )');
    for (let i = 0; i < tp.parts.length; i += 1) {
      ok(typeof tp.parts[i] === 'string' && tp.parts[i].length > 0, id + ' template.parts[' + i + '] 非空');
      ok(isSub(corpus, tp.parts[i]), id + ' template.parts[' + i + '] 为原文逐字子串（无空造）');
    }
  }
}

console.log('数据源重算：cards=' + totalCards + '；gaokao>150=' + (overBoards + overUn) + '（boards ' + overBoards + ' + unassigned ' + overUn + '）');
console.log('金样条目：' + items.length + ' 条；学科覆盖：' + [...subjects].join(', '));
if (fail > 0) {
  for (const f of failures) console.error('  FAIL  ' + f);
  console.error('check-draft: FAIL（通过 ' + pass + ' / 错误 ' + fail + '）');
  process.exit(1);
}
console.log('check-draft: PASS（通过 ' + pass + ' / 共 ' + pass + '）');
process.exit(0);
