import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = path.resolve(import.meta.dirname, '../..');
const content = path.join(root, 'content');
const read = rel => JSON.parse(fs.readFileSync(path.join(content, rel), 'utf8'));
const hash = obj => 'sha256:' + crypto.createHash('sha256').update(JSON.stringify(obj)).digest('hex');
const errors = [];
const warnings = [];
const counts = {};

const boardFiles = fs.readdirSync(path.join(content, 'knowledge/boards')).filter(f => f.endsWith('.json')).sort();
const boards = [];
const cardIds = new Set();
const seenTitles = new Map();
const indexExpected = [];
let cardCount = 0;
const normTitle = s => String(s || '').toLowerCase().replace(/[\s\u3000“”‘’"'（）()【】\[\]{}，,。.、；;：:！!？?\-—_·~`]/g, '');
const checkCard = (c, subject, where) => {
  if (c.duplicate_of) errors.push(`${where}: ${c.id} 仍带 duplicate_of`);
  const title = normTitle(c.disp_name || c.c || c.title);
  if (!title) return;
  const key = `${subject}|${title}`;
  if (seenTitles.has(key)) errors.push(`${where}: ${c.id} 与 ${seenTitles.get(key)} 同名（${key}）`);
  else seenTitles.set(key, c.id);
};
for (const f of boardFiles) {
  const b = read(`knowledge/boards/${f}`);
  counts.boards = (counts.boards || 0) + 1;
  if (!b.board?.id) errors.push(`${f}: missing board.id`);
  if (!Array.isArray(b.cards)) { errors.push(`${f}: cards not array`); continue; }
  if (b.cardCount !== b.cards.length) errors.push(`${f}: cardCount ${b.cardCount} != ${b.cards.length}`);
  if (b.board?.declaredCount !== b.cards.length) warnings.push(`${f}: declared ${b.board?.declaredCount} != actual ${b.cards.length}`);
  const payload = { schemaVersion: b.schemaVersion, kind: b.kind, source: b.source, board: b.board, cardCount: b.cardCount, cards: b.cards };
  if (b.contentHash !== hash(payload)) errors.push(`${f}: contentHash mismatch`);
  for (const c of b.cards) {
    if (!c.id) errors.push(`${f}: card without id`);
    if (cardIds.has(c.id)) errors.push(`duplicate card id: ${c.id}`);
    cardIds.add(c.id);
    checkCard(c, b.board?.subject || c.s, f);
    indexExpected.push({ id: c.id, bid: c.bid || b.board?.id || '', subject: c.s, board: b.board?.title || '', title: c.disp_name || c.c, kind: c.kind || 'OK' });
    cardCount++;
  }
  boards.push({ id: b.board.id, title: b.board.title, subject: b.board.subject, cards: b.cards.length, hash: b.contentHash });
}
counts.cardsInBoards = cardCount;

const unassigned = read('knowledge/unassigned.json');
counts.unassigned = unassigned.cards?.length || 0;
for (const c of unassigned.cards || []) {
  if (!c.id) errors.push('unassigned card without id');
  if (cardIds.has(c.id)) errors.push(`duplicate card id: ${c.id}`);
  cardIds.add(c.id);
  checkCard(c, c.s, 'unassigned');
  indexExpected.push({ id: c.id, bid: '', subject: c.s, board: c.board || '', title: c.disp_name || c.c, kind: c.kind || 'OK' });
}
const archiveDir = path.join(content, 'knowledge/out-of-scope');
const archivedIds = new Set();
let archivedCount = 0;
if (fs.existsSync(archiveDir)) {
  for (const f of fs.readdirSync(archiveDir).filter(x => x.endsWith('.json')).sort()) {
    const where = `knowledge/out-of-scope/${f}`;
    let a;
    try { a = read(`knowledge/out-of-scope/${f}`); } catch (e) { errors.push(`${where}: 无法解析 ${e.message}`); continue; }
    if (a.schemaVersion !== 'content/v1' || a.kind !== 'knowledge-out-of-scope') errors.push(`${where}: schemaVersion/kind 非法`);
    if (!Array.isArray(a.cards)) { errors.push(`${where}: cards 不是数组`); continue; }
    if (a.count !== a.cards.length) errors.push(`${where}: count ${a.count} != ${a.cards.length}`);
    const { contentHash, ...payload } = a;
    if (contentHash !== hash(payload)) errors.push(`${where}: contentHash mismatch`);
    const byBoard = {};
    for (const c of a.cards) {
      if (!c.id) errors.push(`${where}: card without id`);
      if (cardIds.has(c.id) || archivedIds.has(c.id)) errors.push(`${where}: duplicate card id ${c.id}`);
      if (!c.archivedFrom) errors.push(`${where}: ${c.id} 缺少 archivedFrom`);
      archivedIds.add(c.id);
      if (c.archivedFrom) byBoard[c.archivedFrom] = (byBoard[c.archivedFrom] || 0) + 1;
      archivedCount++;
    }
    const got = Object.fromEntries(Object.entries(a.byBoard || {}).sort(([x], [y]) => x.localeCompare(y)));
    const exp = Object.fromEntries(Object.entries(byBoard).sort(([x], [y]) => x.localeCompare(y)));
    if (JSON.stringify(got) !== JSON.stringify(exp)) errors.push(`${where}: byBoard 与卡片不一致`);
  }
}
counts.cardsOutOfScope = archivedCount;
counts.cardsTotal = cardCount + counts.unassigned + archivedCount;

const cardIndex = read('knowledge/card-index.json');
if (cardIndex.count !== indexExpected.length) errors.push(`card-index count ${cardIndex.count} != ${indexExpected.length}`);
const indexGot = new Map((cardIndex.cards || []).map(x => [x.id, x]));
let indexDiff = 0;
for (const x of indexExpected) {
  if (JSON.stringify(indexGot.get(x.id)) !== JSON.stringify(x)) {
    indexDiff++;
    if (indexDiff <= 3) errors.push(`card-index 与板块不同步: ${x.id}`);
  }
  indexGot.delete(x.id);
}
if (indexGot.size) errors.push(`card-index 多出 ${indexGot.size} 张卡: ${[...indexGot.keys()].slice(0, 3).join(',')}`);

const activeQuizFile = path.join(content, 'knowledge/quiz.json');
if (fs.existsSync(activeQuizFile)) {
  const activeQuiz = JSON.parse(fs.readFileSync(activeQuizFile, 'utf8'));
  if ((activeQuiz.questions || []).length) errors.push('旧活动题库路径仍有题目：真实题库源在 content/quiz/');
}
let quizMeta = null;
const quizDir = path.join(content, 'quiz');
const quizManifestFile = path.join(quizDir, 'manifest.json');
if (!fs.existsSync(quizManifestFile)) {
  errors.push('缺少真实题库清单 content/quiz/manifest.json');
  counts.quiz = 0;
} else {
  const qm = JSON.parse(fs.readFileSync(quizManifestFile, 'utf8'));
  if (qm.schema !== 'quiz/manifest/v1') errors.push('quiz/manifest.json schema 必须为 quiz/manifest/v1');
  const files = Array.isArray(qm.files) ? qm.files : [];
  const bankDir = path.join(quizDir, 'banks');
  const seen = new Set();
  let total = 0;
  const bySource = {};
  const bySubject = {};
  for (const f of files) {
    const fp = path.join(bankDir, f.file);
    if (!fs.existsSync(fp)) { errors.push('题库分片缺失：' + f.file); continue; }
    const b = JSON.parse(fs.readFileSync(fp, 'utf8'));
    if (b.schema !== 'quiz-bank/v1') errors.push(f.file + ' schema 必须为 quiz-bank/v1');
    if (!Array.isArray(b.items) || b.items.length !== f.count) errors.push(f.file + ' 题数与 manifest 不一致');
    for (const it of b.items || []) {
      if (!it.id || seen.has(it.id)) errors.push('题库 id 重复或为空：' + it.id);
      seen.add(it.id);
      if (!it.source || !it.subject || !it.kind || !it.stem) errors.push('题库条目缺字段：' + it.id);
      if ((it.kind === 'choice' || it.kind === 'multi') && (!Array.isArray(it.options) || it.options.length < 2 || !/^[A-D]+$/.test(it.answer || ''))) errors.push('选择题答案/选项非法：' + it.id);
      if (/^gk\d{4}-hb$/.test(it.source) && (!it.answer || !it.solution)) errors.push('高考真题缺答案或解析：' + it.id);
      if (it.kind === 'fill' && !it.answer) errors.push('填空题缺参考答案：' + it.id);
      if ((it.source === 'guide' || it.source === 'textbook' || it.source === 'textbook-b') && it.ocr !== true) errors.push('OCR 题源必须标记 ocr=true：' + it.id);
      if (it.source === 'textbook-b') {
        if (it.edition !== '人教B版') errors.push('人教B版教材题必须标注 edition=人教B版：' + it.id);
        if (!String(it.sourceTitle || '').includes('人教B版')) errors.push('人教B版教材题 sourceTitle 必须含「人教B版」：' + it.id);
        if (!it.volume || !it.chapter || !it.section || !it.block || !it.qNo) errors.push('人教B版教材题缺少册/章/节/题号标注：' + it.id);
        if (!String(it.sourceRef || '').includes('人教B版')) errors.push('人教B版教材题 sourceRef 必须注明人教B版册/章/节/题号：' + it.id);
      }
    }
    total += (b.items || []).length;
    bySource[f.source] = (bySource[f.source] || 0) + (b.items || []).length;
    bySubject[f.subject] = (bySubject[f.subject] || 0) + (b.items || []).length;
  }
  if (!qm.counts || qm.counts.total !== total) errors.push('quiz/manifest.json counts.total 与分片不一致');
  if (!total) errors.push('真实题库不能为 0 题');
  counts.quiz = total;
  quizMeta = { schema: 'quiz/manifest/v1', total, bySource, bySubject, files: files.length };
}
const quarantineDir = path.join(content, 'quarantine/quiz');
let quarantine = null;
if (fs.existsSync(quarantineDir)) {
  for (const name of ['quiz.json', 'deepen-KK.v1.json', 'summary.json']) {
    if (!fs.existsSync(path.join(quarantineDir, name))) errors.push(`隔离区缺少 ${name}`);
  }
  if (fs.existsSync(path.join(quarantineDir, 'summary.json'))) {
    const qs = JSON.parse(fs.readFileSync(path.join(quarantineDir, 'summary.json'), 'utf8'));
    if (qs.status !== 'quarantined') errors.push('隔离摘要状态必须为 quarantined');
    quarantine = { status: qs.status, quizQuestions: qs.quiz?.questions || 0, deepenKKItems: qs.deepenKK?.items || 0, source: 'content/quarantine/quiz/' };
  }
}
const terms = read('knowledge/terms.json');
counts.terms = Object.keys(terms.terms || {}).length;
const models = read('knowledge/models.json');
counts.models = (models.models?.aLine?.length || 0) + (models.models?.bLine?.length || 0) + (models.models?.cLine?.length || 0);
for (const line of ['aLine', 'bLine', 'cLine']) {
  for (const m of models.models?.[line] || []) {
    for (const id of m.concepts || []) {
      if (archivedIds.has(id)) errors.push(`knowledge/models.json: ${m.id} 的 concepts 引用另册卡 ${id}`);
      else if (!cardIds.has(id)) errors.push(`knowledge/models.json: ${m.id} 的 concepts 悬空 ${id}`);
    }
  }
}
const tables = read('build/tables.json');
counts.buildTables = tables.tables?.length || 0;
for (const t of tables.tables || []) {
  if (!t.id) errors.push('build table without id');
  if (!Array.isArray(t.rows)) errors.push(`${t.id}: rows not array`);
}
const sections = read('build/sections.json');
counts.sections = sections.sections?.length || 0;
counts.quicklook = sections.quicklook ? 1 : 0;
const methods = read('methods/registry.json');
counts.methods = methods.methods?.length || 0;
const tools = read('toolbox/registry.json');
counts.tools = tools.tools?.length || 0;

const examMeta = {};
const examHashes = {};
const examDir = path.join(content, 'exam');
for (const [key, file, listKey] of [['format', 'format.json', 'items'], ['contrast', 'contrast.json', 'rows'], ['tables', 'tables.json', 'tables']]) {
  const fp = path.join(examDir, file);
  if (!fs.existsSync(fp)) { errors.push(`缺少考试事实层 content/exam/${file}`); continue; }
  const raw = fs.readFileSync(fp);
  let doc;
  try { doc = JSON.parse(raw.toString('utf8').replace(/^\uFEFF/, '')); } catch (e) { errors.push(`考试事实层解析失败 ${file}: ${e.message}`); continue; }
  const list = Array.isArray(doc[listKey]) ? doc[listKey] : null;
  if (!list) { errors.push(`考试事实层缺少 ${listKey}：${file}`); continue; }
  if (!doc.schema || !/^workbench\/exam-/.test(doc.schema)) errors.push(`考试事实层 schema 非法：${file}`);
  if (typeof doc.count === 'number' && doc.count !== list.length) errors.push(`考试事实层 count 不一致：${file} ${doc.count}/${list.length}`);
  if (doc.sourceSha256 && !/^[0-9a-f]{64}$/.test(doc.sourceSha256)) errors.push(`考试事实层源哈希非法：${file}`);
  counts['exam' + key.charAt(0).toUpperCase() + key.slice(1)] = list.length;
  examMeta[key] = { schema: doc.schema, count: list.length };
  examHashes[key] = 'sha256:' + crypto.createHash('sha256').update(raw).digest('hex');
}
if (examMeta.tables && counts.examTables) {
  const tablesDoc = read('exam/tables.json');
  const subjectTables = tablesDoc.tables.filter(x => x.code).length;
  if (typeof tablesDoc.subjectTables === 'number' && tablesDoc.subjectTables !== subjectTables) errors.push(`考试知识表学科数不一致：${tablesDoc.subjectTables}/${subjectTables}`);
  if (typeof tablesDoc.crossTables === 'number' && tablesDoc.crossTables !== tablesDoc.tables.length - subjectTables) errors.push(`考试知识表交叉表数不一致：${tablesDoc.crossTables}/${tablesDoc.tables.length - subjectTables}`);
}

const expected = read('manifest.json').counts;
for (const [k, v] of Object.entries(expected)) if (counts[k] !== v) errors.push(`count ${k}: ${counts[k]} != ${v}`);

const boardHashes = Object.fromEntries(boards.map(b => [b.id, b.hash]));
const prev = read('manifest.json');
const stable = Boolean(prev.generatedAt)
  && JSON.stringify(prev.counts) === JSON.stringify(counts)
  && JSON.stringify(prev.boardHashes) === JSON.stringify(boardHashes)
  && JSON.stringify(prev.examHashes) === JSON.stringify(examHashes);

const manifest = {
  schemaVersion: 'content/v1',
  kind: 'content-manifest',
  generatedAt: stable ? prev.generatedAt : new Date().toISOString(),
  source: {
    knowledge: '学业工作台-数据-v3.8.11.json',
    build: '建设区/AI主题全景.html',
    methods: '应用-v2/methods/methods.registry.json',
    tools: '应用-v2/contracts/tool-index.json'
  },
  counts,
  quarantine,
  boardHashes,
  examHashes,
  status: errors.length ? 'invalid' : 'm4-indexed',
  errors,
  warnings
};
fs.writeFileSync(path.join(content, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
const report = { ...manifest, boards: boards.sort((a, b) => a.id.localeCompare(b.id)) };
fs.writeFileSync(path.join(content, 'reports/validate-content.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ status: manifest.status, counts, quarantine, quiz: quizMeta, errors: errors.length, warnings: warnings.length }, null, 2));
if (errors.length) { console.error(errors.slice(0, 20).join('\n')); process.exitCode = 1; }
