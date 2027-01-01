import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const P209 = path.resolve(HERE, '../../..');
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const review = read(path.join(HERE, '../data/命题信号卡审阅-v1.json'));
const overlay = read(path.join(HERE, '../data/命题信号卡并入候选-v1.json'));
const lib = read(path.join(P209, '隔离试跑/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json'));
const cand = read(path.join(P209, '数据采集/20270101-课标2025与考情数据补采-v1/data/命题信号卡-2026评析候选-v1.json'));
const evalSrc = read(path.join(P209, '数据采集/20270101-课标2025与考情数据补采-v1/data/2026命题评析-六科摘要.json'));

const checks = [];
const check = (name, ok, detail = '') => { checks.push({ name, pass: !!ok, detail: String(detail).slice(0, 300) }); if (!ok) console.error('FAIL', name, detail); };
const idsAll = [...lib.typeCards, ...lib.knowledgeCards, ...lib.compositeCards].map((c) => c.id);
const cardSet = new Set(idsAll);
const qSet = new Set(lib.questionCards.map((q) => q.id));
const srcSet = new Set(evalSrc.sources.map((s) => s.id));
const must8 = [...cand.lexicalCoverageSummary.uncoveredIds, ...cand.lexicalCoverageSummary.thinIds].sort();
const reviewed = [...review.reviewedIds].sort();

check('01 审阅范围恰为3未检出+5薄弱', JSON.stringify(reviewed) === JSON.stringify(must8) && review.counts.reviewed === 8);
check('02 决定计数自洽（5新卡+3复用）', review.counts.newCard === 5 && review.counts.noNew === 3 && review.decisions.length === 8 && review.decisions.filter((d) => d.disposition === 'new-signal-card').length === 5);
check('03 新卡内容层字段齐全', overlay.cards.length === 5 && overlay.cards.every((c) => c.id && c.title && c.signal && c.see && c.think && c.criterion && c.trap && c.action && c.boundary && c.sourceRefs.length));
check('04 新卡句式为“看到…先想…发现…就判…依据…”', overlay.cards.every((c) => c.sentence.includes('看到') && c.sentence.includes('先想') && c.sentence.includes('发现') && c.sentence.includes('就') && c.sentence.includes('依据')));
check('05 新卡证据真题均在v19题卡中存在', overlay.cards.every((c) => c.evidenceQuestionIds.length >= 2 && c.evidenceQuestionIds.every((q) => qSet.has(q))));
check('06 新卡关联卡均在v19三层中存在且不撞号', overlay.cards.every((c) => c.relatedCardIds.length >= 2 && c.relatedCardIds.every((r) => cardSet.has(r))) && overlay.cards.every((c) => !cardSet.has(c.id)));
check('07 未新建3张均落到真实既有卡', review.decisions.filter((d) => d.disposition !== 'new-signal-card').every((d) => d.overlapsExisting.length >= 2 && d.overlapsExisting.every((r) => cardSet.has(r)) && d.aliasKeywords.length >= 3));
check('08 来源引用均为2026评析来源表ID', [...overlay.cards, ...review.decisions].every((x) => x.sourceRefs.every((r) => srcSet.has(r))));
const bySub = overlay.cards.reduce((a, c) => { a[c.subjectCode] = (a[c.subjectCode] || 0) + 1; return a; }, {});
check('09 新卡学科分布5科各1张（数学2张、无英语物理）', overlay.bySubject.SX === 2 && overlay.bySubject.YW === 1 && overlay.bySubject.HX === 1 && overlay.bySubject.SW === 1 && overlay.bySubject.YY === 0 && overlay.bySubject.WL === 0 && Object.values(bySub).reduce((a, b) => a + b, 0) === 5);
const ex = new Set(overlay.excludedFromNewCards.map((x) => x.id));
check('10 排除3张与决定一致', ex.size === 3 && ['SIG-2026-SX-02', 'SIG-2026-HX-03', 'SIG-2026-SW-03'].every((id) => ex.has(id)));
check('11 未直接写入正式v19（v19仍无signalCards层）', !('signalCards' in lib) && overlay.status === 'candidate-pending-teacher');

const passed = checks.filter((c) => c.pass).length;
const failed = checks.length - passed;
fs.mkdirSync(path.join(HERE, '../reports'), { recursive: true });
fs.writeFileSync(path.join(HERE, '../reports/verify-report.json'), JSON.stringify({ schema: 'p209/signal-card-review-verify/v1', generatedAt: review.reviewedAt, passed, failed, total: checks.length, result: failed === 0 ? 'PASS' : 'FAIL', checks }, null, 2) + '\n');
console.log(`P209_SIGNAL_REVIEW_VERIFY ${failed === 0 ? 'PASS' : 'FAIL'} ${passed}/${checks.length}`);
if (failed) process.exit(1);
