import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = new URL('../', import.meta.url);
const read = p => fs.readFileSync(new URL(p, root), 'utf8');

const mapCtx = { window: {} };
vm.createContext(mapCtx);
vm.runInContext(read('src/legacy-quiz-map.js'), mapCtx);
const map = mapCtx.window.WB_LEGACY_QUIZ_MAP;

const dataCtx = {};
vm.createContext(dataCtx);
vm.runInContext(read('src/data.js') + '\nthis.__DATA = DATA;', dataCtx);
const knownIds = dataCtx.__DATA.quiz.questions.map(q => q.no);

const migrate = require('../src/migrate-legacy.js');

function storage(init = {}) {
  const m = new Map(Object.entries(init));
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    dump: () => Object.fromEntries(m)
  };
}

const failures = [];
function check(name, cond, detail = '') {
  if (!cond) failures.push(`${name}${detail ? ' :: ' + detail : ''}`);
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${detail && !cond ? ' :: ' + detail : ''}`);
}

check('映射数量为 970', Object.keys(map).length === 970);
check('新题库数量为 970', knownIds.length === 970);
check('SW-GN-068 映射到 QJ-SW-YC-001-01', map['SW-GN-068'] === 'QJ-SW-YC-001-01');

const s1 = storage();
let r = migrate(s1, { map, knownIds });
check('无旧数据不写标记', r.reason === 'no-legacy-data' && s1.getItem('xy-migrated-v1') === null);

s1.setItem('dsh-wrong-quiz', JSON.stringify({
  'SW-GN-068': { at: '2026-12-01', ans: 'A', ok: 'B', cause: '审题失误' }
}));
r = migrate(s1, { map, knownIds });
const q1 = JSON.parse(s1.getItem('xy-v2-quiz-v1') || '{}');
check('单条旧题按新题号写入', r.wrongAdded === 1 && !!q1.wrong?.['QJ-SW-YC-001-01']);
check('第二次不重复累加', migrate(s1, { map, knownIds }).reason === 'already-migrated');

const legacyAll = {};
for (const [oldId, newId] of Object.entries(map)) legacyAll[oldId] = { at: '2026-12-01', ans: 'A', ok: 'B', __newId: newId };
const s2 = storage({ 'dsh-wrong-quiz': JSON.stringify(legacyAll) });
r = migrate(s2, { map, knownIds });
const q2 = JSON.parse(s2.getItem('xy-v2-quiz-v1') || '{}');
check('970 条全量迁移', r.wrongAdded === 970 && Object.keys(q2.wrong || {}).length === 970);

const s3 = storage({ 'dsh-wrong-quiz': JSON.stringify({ 'OLD-X': { at: '2026-12-01' } }) });
r = migrate(s3, { map, knownIds });
check('未知旧题不写标记', r.unmapped === 1 && s3.getItem('xy-migrated-v1') === null);

const s4 = storage({ 'dsh-wrong-quiz': '{broken' });
r = migrate(s4, { map, knownIds });
check('坏 JSON 不抛异常且不写标记', r.wrongAdded === 0 && s4.getItem('xy-migrated-v1') === null);

if (failures.length) {
  console.error(`\ncheck-p1-2: ${failures.length} FAIL`);
  process.exit(1);
}
console.log('\ncheck-p1-2: PASS');
