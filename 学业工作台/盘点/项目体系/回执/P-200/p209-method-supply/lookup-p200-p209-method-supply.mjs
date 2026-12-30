import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = path.join(here, '20261230-P200-P209方法卡素材供给包.json');
const pkg = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const has = (name) => args.includes(name);
const codeByName = { 数学: 'SX', 物理: 'WL', 化学: 'HX', 生物: 'SW', 语文: 'YW', 英语: 'YY' };
const nameByCode = Object.fromEntries(Object.entries(codeByName).map(([k, v]) => [v, k]));

function usage() {
  console.log(`P-200→P-209 方法卡素材供给包 只读查询

用法：
  node lookup-p200-p209-method-supply.mjs --stats
  node lookup-p200-p209-method-supply.mjs --subject <数学|物理|化学|生物|语文|英语|SX|WL|HX|SW|YW|YY>
  node lookup-p200-p209-method-supply.mjs --question <题号，如 GK2026-SX-03>
  node lookup-p200-p209-method-supply.mjs --card <P-206卡号，如 SW-GN-130>
  node lookup-p200-p209-method-supply.mjs --names <学科> [--limit 30]
  node lookup-p200-p209-method-supply.mjs --shape
  node lookup-p200-p209-method-supply.mjs --help

说明：所有候选链接 accepted:false、reviewStatus=待核；不是题级方法挂载或正式方法卡。`);
}

function stats() {
  console.log(JSON.stringify({
    schema: pkg.schema,
    date: pkg.date,
    boundary: pkg.boundary,
    summary: pkg.summary,
    subjectBoard: pkg.subjectBoard
  }, null, 2));
}

function subjectArg() {
  const raw = flag('--subject') || flag('--names') || '';
  return codeByName[raw] || (raw in nameByCode ? raw : undefined);
}

function subject() {
  const code = subjectArg();
  if (!code) return fail('请给 --subject <学科>（支持中文名或 SX/WL/HX/SW/YW/YY）');
  const board = pkg.subjectBoard.find((b) => b.subjectCode === code);
  const questions = pkg.questionSupplies.filter((q) => q.subjectCode === code);
  const hit = questions.filter((q) => q.candidateCount > 0);
  const miss = questions.filter((q) => q.candidateCount === 0);
  const seeds = pkg.p206CardNameSeeds.bySubject.find((x) => x.subjectCode === code);
  console.log(JSON.stringify({
    board,
    candidateQuestions: hit.map((q) => ({ id: q.id, knowledge: q.knowledge, candidates: q.candidates })),
    noCandidateQuestionIds: miss.map((q) => q.id),
    cardNameSeeds: { count: seeds ? seeds.count : 0, note: pkg.p206CardNameSeeds.note }
  }, null, 2));
}

function question() {
  const id = flag('--question');
  if (!id) return fail('请给 --question <题号>');
  const q = pkg.questionSupplies.find((x) => x.id === id);
  if (!q) return fail(`未找到题号 ${id}`);
  const cards = q.candidates.map((c) => pkg.p206CandidateCards.find((p) => p.cardId === c.cardId)).filter(Boolean);
  console.log(JSON.stringify({ question: q, candidateCards: cards }, null, 2));
}

function card() {
  const id = flag('--card');
  if (!id) return fail('请给 --card <P-206卡号>');
  const c = pkg.p206CandidateCards.find((x) => x.cardId === id);
  const linked = pkg.questionSupplies.filter((q) => q.candidates.some((x) => x.cardId === id)).map((q) => ({
    id: q.id,
    subjectCode: q.subjectCode,
    knowledge: q.knowledge,
    accepted: false,
    reviewStatus: q.candidates.find((x) => x.cardId === id).reviewStatus
  }));
  if (!c && linked.length === 0) return fail(`未找到候选卡 ${id}`);
  console.log(JSON.stringify({ card: c || null, linkedQuestions: linked, note: '卡或链接均为候选，不是已确认题级映射。' }, null, 2));
}

function names() {
  const code = subjectArg();
  if (!code) return fail('请给 --names <学科>');
  const seeds = pkg.p206CardNameSeeds.bySubject.find((x) => x.subjectCode === code);
  const limit = Number(flag('--limit') || seeds.names.length);
  console.log(JSON.stringify({
    subjectCode: seeds.subjectCode,
    subject: seeds.subject,
    count: seeds.count,
    accepted: false,
    note: pkg.p206CardNameSeeds.note,
    names: seeds.names.slice(0, Number.isFinite(limit) ? limit : seeds.names.length)
  }, null, 2));
}

function shape() {
  console.log(JSON.stringify(pkg.v7ShapeCheck, null, 2));
}

function fail(msg) {
  console.error(`ERROR: ${msg}`);
  process.exitCode = 1;
}

if (has('--help') || args.length === 0) {
  usage();
} else if (has('--stats')) {
  stats();
} else if (has('--shape')) {
  shape();
} else if (has('--question')) {
  question();
} else if (has('--card')) {
  card();
} else if (has('--names')) {
  names();
} else if (has('--subject')) {
  subject();
} else {
  usage();
  fail(`未知参数：${args.join(' ')}`);
}
