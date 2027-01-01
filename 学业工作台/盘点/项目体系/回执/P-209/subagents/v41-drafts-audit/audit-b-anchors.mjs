// v41-drafts-audit 只读证据脚本 B：逐锚点核验（行号 / JSON pointer / 字节哈希）
// 仅读取仓库；输出 JSON 到 stdout。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = 'E:/高中系统工程';
const abs = (rel) => path.join(ROOT, ...String(rel).replace(/\\/g, '/').split('/'));
const sha16 = (p) => crypto.createHash('sha256').update(fs.readFileSync(abs(p))).digest('hex').slice(0, 16);
const bytes = (p) => fs.statSync(abs(p)).size;
const exists = (p) => fs.existsSync(abs(p));
const text = (p) => fs.readFileSync(abs(p), 'utf8');
const lines = (p) => text(p).split(/\r?\n/);
const lineAt = (p, n) => { const ls = lines(p); return ls[n - 1] === undefined ? null : ls[n - 1]; };
const lineHas = (p, n, needle) => { const l = lineAt(p, n); return l != null && l.includes(needle); };
const rangeHas = (p, a, b, needle) => lines(p).slice(a - 1, b).some((l) => l.includes(needle));
const json = (p) => JSON.parse(text(p));
function jp(obj, ptr) {
  if (ptr === '' || ptr == null) return obj;
  const parts = ptr.replace(/^\//, '').split('/').map((s) => s.replace(/~1/g, '/').replace(/~0/g, '~'));
  let cur = obj;
  for (const k of parts) {
    if (cur == null) return { __missing: true };
    if (Array.isArray(cur)) cur = cur[Number(k)];
    else cur = cur[k];
  }
  return cur === undefined ? { __missing: true } : cur;
}
const R = [];
const liveMutations = [];
function check(draft, anchor, pass, expected, actual, evidence) {
  R.push({ draft, anchor, pass: !!pass, expected, actual: actual === undefined ? null : actual, evidence: evidence || null });
}
function lineCheck(draft, file, n, needle, opts = {}) {
  const l = lineAt(file, n);
  const ok = l != null && l.includes(needle);
  check(draft, `${file}#L${n} 含「${needle}」`, ok, `L${n} includes ${JSON.stringify(needle)}`,
    l == null ? 'LINE_OUT_OF_RANGE' : l.trim().slice(0, 180),
    opts.note || null);
  return ok;
}
function rangeCheck(draft, file, a, b, needle) {
  const ok = rangeHas(file, a, b, needle);
  check(draft, `${file}#L${a}-${b} 含「${needle}」`, ok, `range contains`, ok ? 'yes' : 'no', null);
}
function ptrCheck(draft, file, ptr, pred, expectedDesc) {
  let v; let parseOk = true; let err = null;
  try { v = jp(json(file), ptr); } catch (e) { parseOk = false; err = e.message; }
  const ok = parseOk && !v?.__missing && pred(v);
  check(draft, `${file}#${ptr}`, ok, expectedDesc, parseOk ? JSON.stringify(v)?.slice(0, 220) : 'PARSE_ERROR:' + err);
  return v;
}

/* ================= p401 ================= */
{
  const d = 'p401-question-knowledge';
  const QM = '学业工作台/content/learning/question-map.json';
  const GEN = '学业工作台/应用/scripts/build-relations.mjs';
  const ADM = '学业工作台/content/learning/admission-status.json';
  const CAND = '学业工作台/盘点/项目体系/回执/P-200/p401-candidate-merge-pack-isolated/candidate-question-relations-163.json';
  const V1I = '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/数据互通索引.json';
  const V1L = '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/学习吸收层.json';
  check(d, 'question-map.json bytes=602048', bytes(QM) === 602048, 602048, bytes(QM));
  const qm = json(QM);
  check(d, 'question-map 顶层键', JSON.stringify(Object.keys(qm)) === JSON.stringify(['schema','note','counts','entries','unmapped']),
    'schema,note,counts,entries,unmapped', Object.keys(qm));
  check(d, 'entries=815', qm.entries.length === 815, 815, qm.entries.length);
  check(d, 'unmapped=76', qm.unmapped.length === 76, 76, qm.unmapped.length);
  check(d, 'schema', qm.schema === 'learning/question-map/v1', 'learning/question-map/v1', qm.schema);
  check(d, '/questionKnowledgeRef 不存在', qm.questionKnowledgeRef === undefined, 'undefined', qm.questionKnowledgeRef);
  const e386 = qm.entries[386], e631 = qm.entries[631], e291 = qm.entries[291];
  check(d, '/entries/386.id=GK2026-SX-06', e386?.id === 'GK2026-SX-06', 'GK2026-SX-06', e386?.id);
  check(d, '/entries/386.knowledge 字符串', typeof e386?.knowledge === 'string' && e386.knowledge.includes('函数最值'), '含函数最值的字符串', e386?.knowledge);
  check(d, '/entries/631.id=GK2026-SX-13', e631?.id === 'GK2026-SX-13', 'GK2026-SX-13', e631?.id);
  check(d, '/entries/291.id=GK2026-SX-19', e291?.id === 'GK2026-SX-19', 'GK2026-SX-19', e291?.id);
  const gkActive = qm.entries.filter((e) => String(e.id).startsWith('GK2026-') && e.status === 'active').length;
  check(d, 'GK active=3', gkActive === 3, 3, gkActive);
  lineCheck(d, GEN, 331, 'questionMapOut');
  rangeCheck(d, GEN, 331, 348, 'unmapped');
  check(d, 'L331-348 无 questionKnowledgeRef', !rangeHas(GEN, 331, 348, 'questionKnowledgeRef'), 'absent', rangeHas(GEN, 331, 348, 'questionKnowledgeRef'));
  check(d, 'L136 为 entry 白名单 clean 对象（addEntry 函数体内）', lineAt(GEN, 136)?.includes('const clean') && lineAt(GEN, 136).includes('id: entry.id'), 'const clean 白名单', lineAt(GEN, 136)?.trim().slice(0, 200));
  const genLs = lines(GEN);
  const addEntryDef = genLs.slice(0, 136).map((l, i) => [i + 1, l]).filter(([, l]) => /function addEntry|addEntry\s*=/.test(l)).pop();
  check(d, 'L136 所属函数为 addEntry', !!addEntryDef, 'addEntry 定义于 L136 之前', addEntryDef ? `L${addEntryDef[0]}: ${addEntryDef[1].trim().slice(0, 120)}` : 'not found');
  // admission
  if (exists(ADM)) {
    const adm = json(ADM);
    const st = adm.statuses?.['GK2026-SX-06'];
    check(d, 'admission-status GK2026-SX-06 active', st?.status === 'active', 'active', st?.status);
    check(d, 'admission statusUpdatedAt=2026-12-25', String(st?.statusUpdatedAt || '').startsWith('2026-12-25'), '2026-12-25*', st?.statusUpdatedAt);
  } else check(d, ADM + ' 存在', false, 'exists', 'MISSING');
  // candidate pack
  const cand = json(CAND);
  const keys = Object.keys(cand);
  check(d, '候选包 163 键', keys.length === 163, 163, keys.length);
  const sample = cand[keys[0]];
  check(d, '候选样例六字段', JSON.stringify(Object.keys(sample).sort()) === JSON.stringify(['questionId','subject','secId','typeId','level','unitId'].sort()),
    '6 fields', Object.keys(sample));
  check(d, '候选无 knowledge/exam 字段', !('knowledge' in sample) && !('exam' in sample), 'absent', Object.keys(sample));
  // v1
  const v1i = json(V1I);
  check(d, 'v1 directQuestionKnowledgeLinks=0', v1i.summary?.directQuestionKnowledgeLinks === 0, 0, v1i.summary?.directQuestionKnowledgeLinks);
  check(d, 'v1 pendingP401=true', v1i.summary?.pendingP401 === true, true, v1i.summary?.pendingP401);
  const v1l = json(V1L);
  const units = v1l.judgmentRecallUnits || [];
  check(d, 'v1 学习吸收层单元 1234', units.length === 1234, 1234, units.length);
  const know = units.filter((u) => u.kind === 'knowledge' || String(u.id).startsWith('P206-EXAM-'));
  check(d, 'v1 knowledge 单元 825', know.length === 825, 825, know.length);
  check(d, 'knowledge 单元带题号外键=0', know.filter((u) => u.questionId || u.questionIds).length === 0, 0, know.filter((u) => u.questionId || u.questionIds).length);
}

/* ================= p201 ================= */
{
  const d = 'p201-todayplan-questionids';
  const V04 = '学业工作台/盘点/项目体系/回执/P-201/todayPlan-contract-v0.4.md';
  const V03 = '学业工作台/盘点/项目体系/回执/P-201/todayPlan-contract-v0.3.md';
  const EX = '学业工作台/盘点/项目体系/回执/P-201/todayPlan.example.json';
  const CK = '学业工作台/盘点/项目体系/回执/P-201/check-today-plan.mjs';
  const P204 = '学业工作台/盘点/项目体系/回执/P-204/relearn-path.mjs';
  const FIELD = '学业工作台/盘点/项目体系/回执/P-201/接口字段表.md';
  const V2C = '学业工作台/盘点/项目体系/回执/P-209/互通/v2/data/接口契约-v2.json';
  check(d, 'v0.4 契约 3329B', bytes(V04) === 3329, 3329, bytes(V04));
  lineCheck(d, V04, 17, 'v0.3');
  lineCheck(d, V03, 25, 'items');
  lineCheck(d, V03, 34, 'source');
  lineCheck(d, V03, 35, 'overflow');
  check(d, 'todayPlan.example.json 642B', bytes(EX) === 642, 642, bytes(EX));
  const ex = json(EX);
  check(d, 'example schema', ex.schema === 'workbench/today-plan/v0', 'workbench/today-plan/v0', ex.schema);
  check(d, 'example items=2', ex.items?.length === 2, 2, ex.items?.length);
  const five = ['unitId','taskId','title','reasonCode','minutes'];
  check(d, 'example item 五键', ex.items.every((it) => JSON.stringify(Object.keys(it).sort()) === JSON.stringify([...five].sort())), five.join(','), ex.items.map((i) => Object.keys(i).join('|')));
  check(d, 'example 无 questionIds', ex.items.every((it) => !('questionIds' in it)), 'absent', 'present?');
  check(d, 'checker 8039B', bytes(CK) === 8039, 8039, bytes(CK));
  lineCheck(d, CK, 15, 'const req');
  check(d, 'L15 顶层必填 7 键', (lineAt(CK, 15).match(/'[^']+'/g) || []).length === 7, 7, lineAt(CK, 15)?.trim().slice(0, 200));
  lineCheck(d, CK, 44, 'reasonCode');
  lineCheck(d, CK, 43, 'for');
  const ckText = text(CK);
  check(d, 'L44 必填数组恰五键', ckText.split(/\r?\n/)[43].includes("'unitId'") && ckText.split(/\r?\n/)[43].includes("'minutes'") && !ckText.split(/\r?\n/)[43].includes('questionIds'), 'five keys no questionIds', ckText.split(/\r?\n/)[43].trim().slice(0, 200));
  lineCheck(d, P204, 168, 'questionIds');
  lineCheck(d, P204, 383, 'out.push');
  rangeCheck(d, P204, 378, 382, 'R2');
  const pushLine = lineAt(P204, 383);
  check(d, 'L383 投影六键无 questionIds', pushLine.includes('unitId') && pushLine.includes('source') && !pushLine.includes('questionIds'), 'six keys', pushLine?.trim().slice(0, 220));
  check(d, '接口字段表 1417B', bytes(FIELD) === 1417, 1417, bytes(FIELD));
  lineCheck(d, FIELD, 6, 'P-204');
  const v2c = json(V2C);
  const tp = v2c.todayPlan || jp(v2c, '/todayPlan');
  check(d, 'v2 契约 todayPlan.contractVersion=v0.4', tp?.contractVersion === 'v0.4', 'v0.4', tp?.contractVersion);
  check(d, 'v2 carriesQuestionIds=false', tp?.carriesQuestionIds === false, false, tp?.carriesQuestionIds);
}

/* ================= p208 ================= */
{
  const d = 'p208-stage-question-pointer';
  const SCH = '学业工作台/盘点/项目体系/回执/P-208/stage-pack.schema.v0.1.json';
  const EX = '学业工作台/盘点/项目体系/回执/P-208/stage-pack.example.v0.1.json';
  const CK = '学业工作台/盘点/项目体系/回执/P-208/check-stage-pack-v01.mjs';
  check(d, 'schema 6579B', bytes(SCH) === 6579, 6579, bytes(SCH));
  check(d, 'schema sha16 fdd38317f0dbcf6a', sha16(SCH) === 'fdd38317f0dbcf6a', 'fdd38317f0dbcf6a', sha16(SCH));
  const sch = json(SCH);
  check(d, '$id', sch.$id === 'workbench/stage-pack/v0.1', 'workbench/stage-pack/v0.1', sch.$id);
  check(d, 'required=13', sch.required?.length === 13, 13, sch.required?.length);
  check(d, 'properties=16', Object.keys(sch.properties || {}).length === 16, 16, Object.keys(sch.properties || {}).length);
  check(d, '顶层未声明 additionalProperties:false', sch.additionalProperties !== false, 'not false', sch.additionalProperties);
  const pl = sch.properties?.passLine;
  check(d, 'passLine.required=[section]', JSON.stringify(pl?.required) === JSON.stringify(['section']), '["section"]', JSON.stringify(pl?.required));
  check(d, 'passLine 无 properties', pl?.properties === undefined, 'undefined', pl?.properties);
  check(d, 'passLine 键', JSON.stringify(Object.keys(pl || {}).sort()) === JSON.stringify(['required','type'].sort()), 'type,required', Object.keys(pl || {}));
  const unitsProps = sch.properties?.units?.items?.properties;
  check(d, 'units[].properties 四键', JSON.stringify(Object.keys(unitsProps || {}).sort()) === JSON.stringify(['unitId','state','title','order'].sort()), 'unitId,state,title,order', Object.keys(unitsProps || {}));
  check(d, 'example 3721B', bytes(EX) === 3721, 3721, bytes(EX));
  check(d, 'example sha16 3000e3e71832e24e', sha16(EX) === '3000e3e71832e24e', '3000e3e71832e24e', sha16(EX));
  const ex = json(EX);
  check(d, 'example 无 p209Refs', ex.p209Refs === undefined, 'undefined', ex.p209Refs);
  check(d, 'example 无 questionId 字段', JSON.stringify(ex).includes('questionId') === false, 'absent', 'contains questionId?');
  check(d, 'examDate.status=estimating', jp(ex, '/examDate/status') === 'estimating', 'estimating', jp(ex, '/examDate/status'));
  const scope = ex.scope || {};
  const core = JSON.stringify(scope).match(/SX-4-4|WL-3-4/g);
  check(d, 'scope 含 SX-4-4/WL-3-4/SX-4-5', ['SX-4-4','WL-3-4','SX-4-5'].every((u) => JSON.stringify(scope).includes(u)), '3 units', JSON.stringify(scope).slice(0, 300));
  check(d, 'units[0].unitId=SX-4-4', ex.units?.[0]?.unitId === 'SX-4-4', 'SX-4-4', ex.units?.[0]?.unitId);
  check(d, 'passLine.section 既有子键 minAttempts 等', ['minAttempts','minRatio','objectiveOnly','text'].every((k) => jp(ex, '/passLine/section/' + k) !== undefined), '4 keys present', Object.keys(ex.passLine?.section || {}));
  check(d, '既有 checker 存在', exists(CK), 'exists', exists(CK));
}

/* ================= p210 ================= */
{
  const d = 'p210-six-card-hooks';
  const FZ = '学业工作台/盘点/项目体系/回执/P-210/边界与接口冻结.md';
  const TPL = '学业工作台/盘点/项目体系/回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/_模板-学习节运行卡v1.md';
  const DC = '学业工作台/盘点/项目体系/回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/check-run-cards.mjs';
  const PC = '学业工作台/盘点/项目体系/回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-20261230/check-dispatch-pack.mjs';
  const LAND = '学业工作台/盘点/项目体系/回执/P-200/subagents/P206回填源级方案-20261230/p210-landing-gates/land-six-subject.mjs';
  const IDX = '学业工作台/盘点/项目体系/回执/P-209/互通/v4/data/统一查询索引-v4.json';
  check(d, '冻结 10871B', bytes(FZ) === 10871, 10871, bytes(FZ));
  check(d, '冻结 sha16 f0aa0ccc2a8e8361', sha16(FZ) === 'f0aa0ccc2a8e8361', 'f0aa0ccc2a8e8361', sha16(FZ));
  const fz = text(FZ);
  check(d, '冻结 schema 常量', fz.includes('shouzhong/learning-run-card/v1'), 'present', fz.includes('shouzhong/learning-run-card/v1'));
  lineCheck(d, FZ, 56, '```json');
  check(d, '冻结 JSON 示例花括号在 L57（围栏 L56）', lineAt(FZ, 57)?.trim() === '{', '{', lineAt(FZ, 57)?.trim());
  lineCheck(d, FZ, 78, 'sourceRefs');
  rangeCheck(d, FZ, 71, 79, 'sourceRefs');
  lineCheck(d, FZ, 94, '变更');
  rangeCheck(d, FZ, 94, 97, 'v1.');
  check(d, '冻结无 p209Refs', !fz.includes('p209Refs'), 'absent', fz.includes('p209Refs'));
  check(d, '模板 3098B', bytes(TPL) === 3098, 3098, bytes(TPL));
  check(d, '模板 sha16 8099a66c9dc1a3e3', sha16(TPL) === '8099a66c9dc1a3e3', '8099a66c9dc1a3e3', sha16(TPL));
  lineCheck(d, TPL, 44, '固定 8 节');
  check(d, 'deep checker 14639B', bytes(DC) === 14639, 14639, bytes(DC));
  check(d, 'deep sha16 daad43085fd70b21', sha16(DC) === 'daad43085fd70b21', 'daad43085fd70b21', sha16(DC));
  lineCheck(d, DC, 27, 'REQUIRED_SECTIONS');
  lineCheck(d, DC, 86, 'REQUIRED_SECTIONS');
  rangeCheck(d, DC, 178, 185, 'evidence');
  check(d, 'pack checker 13989B', bytes(PC) === 13989, 13989, bytes(PC));
  check(d, 'pack sha16 974274856b5074ff', sha16(PC) === '974274856b5074ff', '974274856b5074ff', sha16(PC));
  check(d, 'pack checker L98 为 9 节内联必需循环', lineAt(PC, 98)?.includes('for (const s of') && lineAt(PC, 98).includes('待补清单'), 'inline 9-section loop', lineAt(PC, 98)?.trim().slice(0, 220));
  check(d, 'land 37612B', bytes(LAND) === 37612, 37612, bytes(LAND));
  check(d, 'land sha16 a4ca627cb3135564', sha16(LAND) === 'a4ca627cb3135564', 'a4ca627cb3135564', sha16(LAND));
  lineCheck(d, LAND, 486, 'writeFileSync');
  lineCheck(d, LAND, 489, 'sha');
  lineCheck(d, LAND, 623, 'sha');
  rangeCheck(d, LAND, 123, 131, 'sha');
  const cards = [
    ['YW-1-1','P-211',9109,'39d33b32db03f920',109],
    ['YY-0-2','P-213',8935,'90687b857fab61d5',109],
    ['SX-4-4','P-212',9613,'a5fd7ec5bfec5a96',116],
    ['WL-3-4','P-214',12044,'678ed5f85fb61487',117],
    ['HX-1-2','P-215',14924,'fe17e7892a491f2f',128],
    ['SW-1-2','P-216',13623,'d44edc567732d021',119]
  ];
  const cardDir = '学业工作台/盘点/项目体系/回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-20261230/cards';
  let totalB = 0, totalL = 0, totalLinks = 0;
  const expectLinks = { 'YW-1-1': 4, 'YY-0-2': 4, 'SX-4-4': 5, 'WL-3-4': 10, 'HX-1-2': 16, 'SW-1-2': 13 };
  for (const [sec, proj, b, h16, ln] of cards) {
    const cf = `${cardDir}/${sec}-学习节运行卡.md`;
    const existsCard = exists(cf);
    check(d, `派工卡 ${sec} 存在`, existsCard, true, existsCard);
    if (existsCard) {
      const ctext = text(cf); const cl = ctext.split(/\r?\n/);
      totalB += Buffer.byteLength(ctext, 'utf8'); totalL += cl.length;
      const h2 = (ctext.match(/^## /gm) || []).length;
      const cl2 = ctext.split(/\r?\n/);
      let inLinks = false; let linkRows = 0;
      for (const l of cl2) {
        if (/^##\s+/.test(l)) { inLinks = /^##\s+links\s*$/.test(l); continue; }
        if (inLinks && /^\|/.test(l) && !/^\|[\s:|-]+\|?\s*$/.test(l) && !/^\|\s*[-: ]+\|/.test(l)) {
          if (!/^\|\s*(id|ID|#|链接|目标)\s*\|/.test(l)) linkRows++;
        }
      }
      totalLinks += linkRows;
      check(d, `${sec} bytes=${b}`, Buffer.byteLength(ctext, 'utf8') === b, b, Buffer.byteLength(ctext, 'utf8'));
      check(d, `${sec} sha16=${h16}`, sha16(cf) === h16, h16, sha16(cf));
      check(d, `${sec} lines=${ln}`, cl.length === ln, ln, cl.length);
      check(d, `${sec} H2=9`, h2 === 9, 9, h2);
      check(d, `${sec} 无 p209Refs`, !ctext.includes('p209Refs'), 'absent', ctext.includes('p209Refs'));
      check(d, `${sec} links 表数据行=${expectLinks[sec]}`, linkRows === expectLinks[sec], expectLinks[sec], linkRows);
      check(d, `${sec} 无 objective sampleIds 非空`, !/sampleIds\s*[:：]\s*\[\s*[^\]\s]/.test(ctext), 'all empty', 'regex');
    }
    const formal = `学业工作台/盘点/项目体系/回执/${proj}/${sec}-学习节运行卡.md`;
    check(d, `正式目标 ${proj}/${sec} 尚不存在（0/6 落盘）`, !exists(formal), 'absent', exists(formal));
  }
  check(d, '六卡总字节 68248', totalB === 68248, 68248, totalB);
  check(d, '六卡总行数 698', totalL === 698, 698, totalL);
  check(d, '六卡 links 52', totalLinks === 52, 52, totalLinks);
  // index live（审计期间主窗可能重建：字节/哈希漂移记入 liveMutations；事实计数单独核）
  const idxBytes = bytes(IDX);
  const idxSha = sha16(IDX);
  const idxMtime = fs.statSync(abs(IDX)).mtime.toISOString();
  liveMutations.push({ draft: d, file: IDX, snapshotBytes: 3402689, nowBytes: idxBytes, snapshotSha16: '4a7be9911dc5173e', nowSha16: idxSha, mtime: idxMtime,
    note: 'v4 生成产物在审计窗口内被主窗重建（mtime 11:32:25+08）；questions/withUnit/六节计数事实仍成立（见下）；草案 sourceSnapshot 本就要求回填时重算哈希，不构成锚点失效' });
  const idx = json(IDX);
  check(d, '索引 questions=164', idx.summary?.questions === 164 || Object.keys(idx.byQuestionId || {}).length === 164, 164, idx.summary?.questions ?? Object.keys(idx.byQuestionId || {}).length);
  const withUnit = Object.values(idx.byQuestionId || {}).filter((q) => q.unitId).length;
  check(d, '索引有 unitId 题=3', withUnit === 3, 3, withUnit);
  for (const sec of ['YW-1-1','YY-0-2','SX-4-4','WL-3-4','HX-1-2','SW-1-2']) {
    const cnt = idx.byUnitId?.[sec]?.p209?.liveQuestionCount;
    check(d, `byUnitId[${sec}].p209.liveQuestionCount=0`, cnt === 0, 0, cnt);
  }
}

/* ================= p300 ================= */
{
  const d = 'p300-param-direct';
  const APP = '学业工作台/应用/src/app.js';
  const APP2 = '学业工作台/网页版/workbench/src/app.js';
  const APP3 = '学业工作台/应用/desktop/build/web-runtime/src/app.js';
  const TB = '学业工作台/应用/src/modules/tool-bridge.js';
  const TBX = '学业工作台/网页版/workbench/zones/toolbox/app.js';
  const TBX2 = '学业工作台/应用/desktop/build/web-runtime/zones/toolbox/app.js';
  const TBX3 = '学业工作台/网页版/tools/app.js';
  const TBX4 = '学业工作台/工具链/巧传成范/site/app.js';
  const PLUG = '学业工作台/应用/zones/lab/plugin.json';
  const P205 = '学业工作台/盘点/项目体系/回执/P-205/unitId-targetId-map.v1.1.json';
  const MATH = '学业工作台/应用/zones/lab/数学演示.html';
  const MATHJS = '学业工作台/应用/zones/lab/math-lab.js';
  const STEP = '学业工作台/应用/zones/lab/分步演示.html';
  const DP = '学业工作台/应用/zones/lab/demo-player.js';
  const P301 = '学业工作台/盘点/项目体系/回执/P-300/交付/P-301-信息架构-v2.md';
  const P302 = '学业工作台/盘点/项目体系/回执/P-300/交付/P-302-推荐规则-v2.md';
  // app.js current anchors
  const appLs = lines(APP);
  const findLine = (needle) => appLs.findIndex((l) => l.includes(needle)) + 1;
  const lEmbed = findLine('function toolEmbedUrl');
  const lWin = findLine('function toolWindowUrl');
  const lOpen = findLine('function openTool');
  const lView = findLine('opts && opts.view');
  const lHash = findLine("location.hash = 'toolbox'");
  check(d, 'app.js toolEmbedUrl 现 L991（草案 L990，+1）', lEmbed === 991, 991, lEmbed);
  check(d, 'app.js toolWindowUrl 现 L992（草案 L991，+1）', lWin === 992, 992, lWin);
  check(d, 'app.js openTool 现 L994（草案 L993，+1）', lOpen === 994, 994, lOpen);
  check(d, 'app.js view 归一化现 L997（草案 L996，+1）', lView === 997, 997, lView);
  check(d, 'app.js 固定 hash 现 L999（草案 L998，+1）', lHash === 999, 999, lHash);
  const openBody = appLs.slice(lOpen - 1, lOpen + 11).join('\n');
  check(d, 'openTool 函数体仍仅 view（无 hash/preset/from）', /opts && opts\.view/.test(openBody) && !/toolHash|opts\.hash|preset/.test(openBody), 'view-only', openBody.replace(/\s+/g, ' ').slice(0, 300));
  const embedBody = appLs[lEmbed - 1];
  check(d, 'toolEmbedUrl 仍单参且无 preset', embedBody.includes('function toolEmbedUrl(id)') && !embedBody.includes('preset'), 'single-arg, no preset', embedBody.trim().slice(0, 260));
  check(d, 'app.js 无 state.toolHash 标记', !text(APP).includes('state.toolHash'), 'absent', text(APP).includes('state.toolHash'));
  check(d, 'app.js 无 opts.hash 标记', !text(APP).includes('opts.hash'), 'absent', text(APP).includes('opts.hash'));
  check(d, 'app.js bytes=89833（pins 89750，+83）', bytes(APP) === 89833, 89833, bytes(APP));
  // other hosts
  for (const [f, expectB] of [[APP2, 91868], [APP3, 91868]]) {
    const t = text(f);
    check(d, `${f} openTool×1 + view 行`, (t.match(/function openTool/g) || []).length === 1 && t.includes('opts && opts.view'), '1+view', `openTool=${(t.match(/function openTool/g) || []).length}, bytes=${bytes(f)}, sha16=${sha16(f)}`);
    check(d, `${f} bytes=${expectB}（草案 91868）`, bytes(f) === expectB, expectB, bytes(f));
  }
  // tool-bridge
  lineCheck(d, TB, 196, 'function graphViewQuery');
  rangeCheck(d, TB, 190, 199, 'normalizeGraphView');
  check(d, 'graphViewQuery 导出在 L201（草案写 L200-201；L200 为 WB 初始化）', lineAt(TB, 201)?.includes('query: graphViewQuery'), 'L201 export', lineAt(TB, 201)?.trim().slice(0, 160));
  lineCheck(d, TB, 249, 'wb-open-tool');
  rangeCheck(d, TB, 249, 255, 'data.view');
  const tb = text(TB);
  check(d, 'tool-bridge 无 data.preset/data.hash', !tb.includes('data.preset') && !tb.includes('data.hash'), 'absent', `preset=${tb.includes('preset')}`);
  // toolbox copies
  for (const f of [TBX, TBX2, TBX3, TBX4]) {
    const t = text(f);
    check(d, `${f} 724467B`, bytes(f) === 724467, 724467, bytes(f));
    check(d, `${f} sha16=E5620F29*`, sha16(f).toUpperCase().startsWith('E5620F29'), 'E5620F29*', sha16(f).toUpperCase());
    check(d, `${f} 无 applyToolboxDeepLink`, !t.includes('applyToolboxDeepLink'), 'absent', t.includes('applyToolboxDeepLink'));
  }
  lineCheck(d, TBX, 16269, 'applyDeepLink');
  rangeCheck(d, TBX, 16269, 16273, 'applyHash');
  check(d, '返程条 IIFE 起于 L16279，from/return 在 L16282-16283', lineAt(TBX, 16279)?.includes('initWorkbenchReturnBar') && rangeHas(TBX, 16279, 16284, "params.get('from')"), 'IIFE L16279 + from L16282', `${lineAt(TBX, 16279)?.trim()} | ${lineAt(TBX, 16282)?.trim()}`);
  // plugin.json
  const plug = json(PLUG);
  const hr = plug.hashRoutes || {};
  check(d, "hashRoutes['数学演示.html']=27 含 #explog", (hr['数学演示.html'] || []).length === 27 && hr['数学演示.html'].includes('#explog'), '27+explog', (hr['数学演示.html'] || []).length);
  check(d, "hashRoutes['模型演示.html']=55", (hr['模型演示.html'] || []).length === 55, 55, (hr['模型演示.html'] || []).length);
  check(d, "hashRoutes['分步演示.html']=3 且为 WL-01/HX-LAB-1/SW-36", JSON.stringify(hr['分步演示.html']) === JSON.stringify(['#WL-01','#HX-LAB-1','#SW-36']), '3 keys', JSON.stringify(hr['分步演示.html']));
  check(d, "hashRoutes['实验目录.html']=2", (hr['实验目录.html'] || []).length === 2, 2, (hr['实验目录.html'] || []).length);
  // P-205
  const p205 = json(P205);
  const links = p205.links || [];
  check(d, 'P-205 links=64', links.length === 64, 64, links.length);
  const tools = links.filter((l) => l.targetType === 'tool');
  check(d, 'P-205 tool 行=25', tools.length === 25, 25, tools.length);
  const st = {};
  for (const l of tools) st[l.status] = (st[l.status] || 0) + 1;
  check(d, 'tool 状态 待修16/无配套9', st['待修'] === 16 && st['无配套'] === 9, '待修16/无配套9', JSON.stringify(st));
  const keyCnt = {};
  for (const l of tools) for (const k of Object.keys(l.params || {})) keyCnt[k] = (keyCnt[k] || 0) + 1;
  check(d, 'params 键 hash11/preset3/q2/view3', keyCnt.hash === 11 && keyCnt.preset === 3 && keyCnt.q === 2 && keyCnt.view === 3, '11/3/2/3', JSON.stringify(keyCnt));
  check(d, '全文 idNamespace=0', !JSON.stringify(p205).includes('idNamespace'), 'absent', JSON.stringify(p205).includes('idNamespace'));
  check(d, '全文 landingStatus=0', !JSON.stringify(p205).includes('landingStatus'), 'absent', JSON.stringify(p205).includes('landingStatus'));
  check(d, 'tool 行 clickable 全 false', tools.every((l) => l.clickable === false), 'all false', tools.filter((l) => l.clickable !== false).length + ' non-false');
  // math layers
  const mathT = text(MATH);
  const mathLs = mathT.split(/\r?\n/);
  check(d, '数学 HTML L1397 读 location.hash', mathLs[1396]?.includes('location.hash'), 'L1397', mathLs[1396]?.trim().slice(0, 160));
  check(d, '数学 HTML location.hash 计数=2', (mathT.match(/location\.hash/g) || []).length === 2, 2, (mathT.match(/location\.hash/g) || []).length);
  check(d, '数学 HTML 无 hashchange', !mathT.includes('hashchange'), 'absent', mathT.includes('hashchange'));
  const mj = text(MATHJS);
  check(d, 'math-lab.js 含 explog', mj.includes('explog'), 'present', mj.includes('explog'));
  check(d, 'math-lab.js 含 hashchange', mj.includes('hashchange'), 'present', mj.includes('hashchange'));
  // steps layers
  const stepT = text(STEP);
  check(d, '分步 HTML 无 location.hash', !stepT.includes('location.hash'), 'absent', stepT.includes('location.hash'));
  check(d, '分步 HTML 无 hashchange', !stepT.includes('hashchange'), 'absent', stepT.includes('hashchange'));
  const dp = text(DP);
  lineCheck(d, DP, 316, 'pushState');
  rangeCheck(d, DP, 366, 368, 'WL|HX|SW');
  lineCheck(d, DP, 505, 'hashchange');
  rangeCheck(d, DP, 510, 513, 'labs');
  check(d, 'demo-player 含前缀正则', dp.includes('^(WL|HX|SW)-'), 'present', dp.includes('^(WL|HX|SW)-'));
  // docs
  const p301 = text(P301);
  check(d, 'P-301 含 §5.2/§5.3/§5.6', p301.includes('5.2') && p301.includes('5.3') && p301.includes('5.6'), 'sections', ['5.2','5.3','5.6'].map((s) => s + ':' + p301.includes(s)).join(','));
  check(d, 'P-301 含 R-01 openTool 契约', p301.includes('R-01') && p301.includes('openTool'), 'R-01', p301.includes('R-01'));
  check(d, 'P-301 无「工具包装深链状态」标注（O9 未采纳）', !p301.includes('工具包装深链状态'), 'absent', p301.includes('工具包装深链状态'));
  const p302 = text(P302);
  check(d, 'P-302 含 §7.4', p302.includes('7.4'), 'present', p302.includes('7.4'));
}

const fails = R.filter((r) => !r.pass);
console.log(JSON.stringify({ total: R.length, pass: R.length - fails.length, fail: fails.length, liveMutations, checks: R }, null, 2));
