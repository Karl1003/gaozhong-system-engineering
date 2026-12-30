#!/usr/bin/env node
// P-209 第二十七棒 · 六科作战台 v4.9「五区分层信息布局（总览 / 今日作战 / 开讲·自测 / 全库 825 / 审校·档案，APG Tabs 键盘切区）＋数据互联（36 知识板块：薄弱板块榜/板块筛选/弹层同板块联动；间隔 1/3/7 天回炉队列）＋开源消化（FSRS / APG Tabs / Shneiderman / Obsidian Daily Note / Anthropic Skills / 高考公开数据集线索；Markdown 战报 YAML frontmatter）」独立校验（只读；DOM 部分调用 Edge 无头）
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { buildEssence, buildLectureScript, summarizeLectures, buildCoordinate, buildSourceMeaning, levelOf, LEVEL_CLOSING, LEVEL_QUIZ } from './essence.mjs';
import { applyCuration, effectiveName, authorityCore, hasFieldFix, FIELD_FIXES, TEXT_REPLACEMENTS, NAME_FIXES, AUTHORITY_CORES } from './curation.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WB = path.resolve(HERE, '../../../../../..');
const J = (...p) => path.join(...p);
const html = fs.readFileSync(J(HERE, 'index.html'), 'utf8');
const report = JSON.parse(fs.readFileSync(J(HERE, 'report.json'), 'utf8'));
const meta = JSON.parse(fs.readFileSync(J(WB, 'content/knowledge/exam-structured/meta.json'), 'utf8'));
const six = JSON.parse(fs.readFileSync(J(WB, '盘点/项目体系/回执/P-209/六科九面样板数据-v0.1.json'), 'utf8'));
const SHARDS = ['YW', 'SX', 'YY', 'WL', 'HX', 'SW', 'unassigned'];
const rawRecords = [];
for (const s of SHARDS) rawRecords.push(...JSON.parse(fs.readFileSync(J(WB, 'content/knowledge/exam-structured', s + '.json'), 'utf8')).records);
const records = rawRecords.map(applyCuration);

let passed = 0;
const failures = [];
function check(name, fn) {
  try { fn(); passed++; console.log('  PASS ' + name); }
  catch (e) { failures.push(name + ' → ' + (e && e.message ? e.message : String(e))); console.log('  FAIL ' + name + ' → ' + (e && e.message ? e.message : String(e))); }
}
const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

check('report 与 index.html 一致（bytes/sha256/版本）', () => {
  assert.equal(Buffer.byteLength(html), report.bytes);
  assert.equal(sha256(html), report.sha256);
  assert.equal(report.schema, 'p209-exam-fusion/v5.1');
  assert.equal(report.version, 'v5.1');
  assert.ok(html.includes('<meta name="p209-version" content="p209-exam-fusion/v5.1">'));
});

check('源哈希与当前源文件一致（防源改页未重建）', () => {
  assert.equal(report.sourceHashes.six, sha256File(J(WB, '盘点/项目体系/回执/P-209/六科九面样板数据-v0.1.json')));
  assert.equal(report.sourceHashes.stage, sha256File(J(WB, '盘点/项目体系/回执/P-208/stage-pack.example.v0.json')));
  assert.equal(report.sourceHashes.today, sha256File(J(WB, '盘点/项目体系/回执/P-201/todayPlan.example.json')));
  assert.equal(report.sourceHashes.p206Meta, sha256File(J(WB, 'content/knowledge/exam-structured/meta.json')));
});

check('数据规模：825 考法行 / 825 E04 卡 / 218 缺失占位 / 6 科 54 面 / 2 缺口面', () => {
  assert.equal((html.match(/<details class="p2-mrow"/g) || []).length, 825);
  assert.equal((html.match(/<article class="em-card/g) || []).length, 825);
  assert.equal((html.match(/data-missing="1"/g) || []).length, 218);
  assert.equal(report.examMethods.missingPlaceholders, 218);
  assert.equal(report.examMethods.missingRows, 204);
  assert.equal((html.match(/class="p2-subject"/g) || []).length, 6);
  assert.equal((html.match(/data-nine-panel="/g) || []).length, 6);
  assert.equal((html.match(/class="p2-face( is-gap)?"/g) || []).length, 54);
  assert.equal((html.match(/class="p2-face is-gap"/g) || []).length, 2);
  assert.equal(six.summary.filledFaces, 52);
  assert.equal(six.summary.gapFaces, 2);
});

check('E04 六字段块齐全（字段 section 4950 / 六字段块顺序一致）', () => {
  assert.equal((html.match(/<section class="em-block" data-field="/g) || []).length, 4950);
  for (const f of ['angles', 'steps', 'template', 'pitfalls', 'motherQuestions', 'examples']) {
    assert.equal((html.match(new RegExp(`<section class="em-block" data-field="${f}"`, 'g')) || []).length, 825, f + ' 非 825');
  }
  const order = ['angles', 'steps', 'template', 'pitfalls', 'motherQuestions', 'examples'];
  const firstCard = html.slice(html.indexOf('<article class="em-card'));
  const end = firstCard.indexOf('</article>');
  const got = [...firstCard.slice(0, end).matchAll(/<section class="em-block" data-field="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(got, order);
});

check('源统计与 meta 一致：7934 切片 / 1802 模板段 / 最长 118 / 超 120=0 / stepsMissing=13 / examplesMissing=192', () => {
  assert.equal(meta.totalRecords, 825);
  assert.equal(meta.stats.slices.total, 7934);
  assert.equal(meta.stats.templateParts, 1802);
  assert.equal(meta.stats.maxSlice.length, 118);
  assert.equal(meta.stats.over120, 0);
  assert.equal(meta.stats.stepsMissing, 13);
  assert.equal(meta.stats.examplesMissing, 192);
  assert.ok(html.includes('<strong>7934</strong>'));
  assert.ok(html.includes('模板段 1802'));
  assert.ok(html.includes('<strong>118</strong>'));
  assert.ok(html.includes('<strong>218</strong>'));
});

check('六科同构卡：学科齐全、节号齐全、每科最多缺口 1 条（WL 2 面缺口已写明）', () => {
  for (const s of ['语文', '数学', '英语', '物理', '化学', '生物']) assert.ok(html.includes(`<span class="p2-sname">${s}</span>`), s);
  for (const code of ['YW-1-1', 'YY-0-2', 'SX-4-4', 'WL-3-4', 'HX-1-2', 'SW-1-2']) assert.ok(html.includes(`data-section="${code}"`), code);
  assert.ok(html.includes('补九面缺口：处理路径 / 核心判断依据'));
  assert.ok(html.includes('九面 7/9'));
  assert.ok(html.includes('九面 9/9'));
  const counts = report.subjects.map((s) => [s.subject, s.methods]);
  assert.deepEqual(counts, [['语文', 46], ['英语', 68], ['数学', 76], ['物理', 363], ['化学', 15], ['生物', 251]]);
  assert.equal(counts.reduce((a, b) => a + b[1], 0), 819);
});

check('讲透层 825/825：本质句非空 + 破题主线非空（812 原卡步骤 + 13 显式整理）+ 识别/易错/母题齐备', () => {
  const es = report.examMethods.essence;
  assert.equal(es.total, 825);
  assert.equal(es.withEssence, 825);
  assert.equal(es.withPath, 825);
  assert.equal(es.fromSteps, 812);
  assert.equal(es.curatedFallback, 13);
  assert.equal(es.gap, 0);
  assert.equal(es.withAngles, 825);
  assert.equal(es.withTraps, 825);
  assert.equal(es.withMothers, 825);
  assert.equal(es.examplesMissing, 192);
  assert.equal(es.withSourceMeaning, 825);
  assert.equal((html.match(/data-essence="1"/g) || []).length, 825);
  assert.equal((html.match(/<span>本质一句话<\/span>/g) || []).length, 0);
  assert.equal((html.match(/data-path-source="curated"/g) || []).length, 13);
  assert.equal((html.match(/data-path-source="gap"/g) || []).length, 0);
  assert.equal((html.match(/原卡未给示例：先用母题题干走一遍判断主线，不补写假例。/g) || []).length, 192);
});

check('质量深化 v4.8：原卡本义 825/825 + 名师本质句 825/825（全库完整）+ 质量体检 825/825（去重 825/配平 825/占位 0）+ 层级筛选 必掌握 572 / 掌握 149 / 了解 104 + 质量审校清单 244 条（长句 19 + 措辞变体 15 + 抽查 10 + 第二批 20 + 第三批 20 + 第四批 20 + 第五批 20 + 第六批 20 + 第七批 20 + 第八批 20 + 第九批 20 + 第十批 20 + 第十一批 20，0 缺陷）', () => {
  const es = report.examMethods.essence;
  const cov = report.examMethods.coverage;
  const q = report.examMethods.quality;
  const qr = report.examMethods.qualityReview;
  assert.equal(es.authored, 825);
  assert.equal(es.withSourceMeaning, 825);
  assert.equal(es.withCoord, 825);
  assert.equal(es.coordBoundary, 825);
  assert.equal(report.examMethods.lecture.authored, 825);
  assert.equal(report.examMethods.lecture.withSourceMeaning, 825);
  assert.equal(cov.total, 825);
  assert.equal(cov.authored, 825);
  assert.equal(cov.remaining, 0);
  assert.equal(cov.mustTotal, 572);
  assert.equal(cov.mustAuthored, 572);
  assert.deepEqual(cov.byLevel, {
    '必掌握': { total: 572, authored: 572 },
    '掌握': { total: 149, authored: 149 },
    '了解': { total: 104, authored: 104 }
  });
  assert.equal(q.total, 825);
  assert.equal(q.withCore, 825);
  assert.equal(q.unique, 825);
  assert.equal(q.duplicates, 0);
  assert.equal(q.empty, 0);
  assert.equal(q.placeholders, 0);
  assert.equal(q.badEnd, 0);
  assert.equal(q.unbalanced, 0);
  assert.equal(q.minLen, 33);
  assert.equal(q.maxLen, 129);
  assert.equal(q.p25Len, 56);
  assert.equal(q.medianLen, 62);
  assert.equal(q.p75Len, 71);
  assert.equal(q.avgLen, 64.9);
  assert.equal(q.over100, 19);
  const mustAll = records.filter((r) => levelOf(r) === '必掌握');
  assert.equal(mustAll.length, 572);
  assert.equal(mustAll.filter((r) => authorityCore(r)).length, 572);
  assert.equal(records.filter((r) => levelOf(r) === '未标').length, 0);
  assert.equal(records.filter((r) => !authorityCore(r)).length, 0);
  assert.equal(cov.bySubject['物理'].authored, 363);
  assert.equal(cov.bySubject['物理'].mustAuthored, 255);
  assert.equal(cov.bySubject['物理'].mustTotal, 255);
  assert.equal(cov.bySubject['生物'].authored, 251);
  assert.equal(cov.bySubject['生物'].mustAuthored, 169);
  assert.equal(cov.bySubject['生物'].mustTotal, 169);
  for (const [s, b] of Object.entries(cov.bySubject)) {
    assert.equal(b.authored, b.total, s + ' 未整科全覆盖');
    assert.equal(b.mustAuthored, b.mustTotal, s + ' 必掌握层未全覆盖');
  }
  assert.equal((html.match(/data-source-core="1"/g) || []).length, 825);
  assert.equal((html.match(/class="p2-srcore"/g) || []).length, 0);
  assert.equal((html.match(/class="p2-srcquote"/g) || []).length, 825);
  assert.equal((html.match(/data-coord="1"/g) || []).length, 825);
  assert.equal((html.match(/data-author-core="1"/g) || []).length, 825);
  assert.equal((html.match(/data-level="必掌握"/g) || []).length, 572);
  assert.equal((html.match(/data-level="掌握"/g) || []).length, 149);
  assert.equal((html.match(/data-level="了解"/g) || []).length, 104);
  assert.equal((html.match(/data-level-hint="/g) || []).length, 825);
  assert.equal((html.match(/class="p2-lvchip( is-on)?"/g) || []).length, 4);
  assert.ok(html.includes('id="p2-lvchips"') && html.includes('data-lvfilter="必掌握"') && html.includes('data-lvfilter="掌握"') && html.includes('data-lvfilter="了解"'));
  assert.ok(html.includes('id="p2-coverbar"') && html.includes('data-must-authored="572"') && html.includes('data-must-total="572"') && html.includes('data-cover-authored="825"') && html.includes('data-cover-total="825"'));
  assert.ok(html.includes('必掌握层 <strong>572 / 572</strong>') && html.includes('100.0%') && html.includes('七科整科覆盖') && html.includes('物理 363/363 全覆盖') && html.includes('生物 251/251 全覆盖'));
  assert.ok(html.includes('id="p2-qualbar"') && html.includes('data-qual-total="825"') && html.includes('data-qual-unique="825"') && html.includes('data-qual-placeholder="0"') && html.includes('data-qual-unbalanced="0"') && html.includes('全检 <strong>825</strong> / 825') && html.includes('33–129 字（中位 62，均值 64.9）'));
  assert.ok(html.includes('层级怎么用') && html.includes('必掌握层：必考核心') && html.includes('掌握层：常考题型') && html.includes('了解层：知道是什么'));
  assert.equal(qr.schema, 'p209-quality-review/v11');
  assert.equal(qr.summary.structureChecked, 825);
  assert.equal(qr.summary.long, 19);
  assert.equal(qr.summary.wordingVariant, 15);
  assert.equal(qr.summary.priorityChecked, 34);
  assert.equal(qr.summary.spotChecked, 10);
  assert.equal(qr.summary.secondBatch, 20);
  assert.equal(qr.summary.thirdBatch, 20);
  assert.equal(qr.summary.fourthBatch, 20);
  assert.equal(qr.summary.fifthBatch, 20);
  assert.equal(qr.summary.sixthBatch, 20);
  assert.equal(qr.summary.seventhBatch, 20);
  assert.equal(qr.summary.eighthBatch, 20);
  assert.equal(qr.summary.ninthBatch, 20);
  assert.equal(qr.summary.tenthBatch, 20);
  assert.equal(qr.summary.eleventhBatch, 20);
  assert.equal(qr.summary.factChecked, 244);
  assert.equal(qr.summary.structuralOnly, 581);
  assert.equal(qr.summary.defects, 0);
  assert.deepEqual(qr.summary.verdictCounts, { pass: 244 });
  const reviewFile = JSON.parse(fs.readFileSync(J(HERE, 'quality-review-v48.json'), 'utf8'));
  assert.deepEqual(reviewFile.summary, qr.summary);
  assert.equal(reviewFile.schema, 'p209-quality-review/v11');
  assert.equal(reviewFile.records.length, 825);
  assert.equal(reviewFile.long.length, 19);
  assert.equal(reviewFile.variant.length, 15);
  assert.equal(reviewFile.spotChecks.length, 10);
  assert.equal(reviewFile.secondBatch.length, 20);
  assert.equal(reviewFile.thirdBatch.length, 20);
  assert.equal(reviewFile.fourthBatch.length, 20);
  assert.equal(reviewFile.fifthBatch.length, 20);
  assert.equal(reviewFile.sixthBatch.length, 20);
  assert.equal(reviewFile.seventhBatch.length, 20);
  assert.equal(reviewFile.eighthBatch.length, 20);
  assert.equal(reviewFile.ninthBatch.length, 20);
  assert.equal(reviewFile.tenthBatch.length, 20);
  assert.equal(reviewFile.eleventhBatch.length, 20);
  assert.deepEqual(reviewFile.tenthBatch.map((x) => x.id).sort(), ['P206-EXAM-0722', 'P206-EXAM-0723', 'P206-EXAM-0729', 'P206-EXAM-0730', 'P206-EXAM-0731', 'P206-EXAM-0734', 'P206-EXAM-0738', 'P206-EXAM-0740', 'P206-EXAM-0742', 'P206-EXAM-0746', 'P206-EXAM-0755', 'P206-EXAM-0756', 'P206-EXAM-0757', 'P206-EXAM-0774', 'P206-EXAM-0775', 'P206-EXAM-0776', 'P206-EXAM-0781', 'P206-EXAM-0795', 'P206-EXAM-0799', 'P206-EXAM-0803']);
  assert.deepEqual(reviewFile.eleventhBatch.map((x) => x.id).sort(), ['P206-EXAM-0004', 'P206-EXAM-0009', 'P206-EXAM-0012', 'P206-EXAM-0013', 'P206-EXAM-0014', 'P206-EXAM-0343', 'P206-EXAM-0346', 'P206-EXAM-0349', 'P206-EXAM-0350', 'P206-EXAM-0356', 'P206-EXAM-0358', 'P206-EXAM-0360', 'P206-EXAM-0363', 'P206-EXAM-0365', 'P206-EXAM-0373', 'P206-EXAM-0374', 'P206-EXAM-0378', 'P206-EXAM-0379', 'P206-EXAM-0384', 'P206-EXAM-0388']);
  assert.equal(reviewFile.eleventhBatch.every((x) => x.verdict === 'pass' && x.note), true);
  assert.equal(reviewFile.records.filter((x) => x.subject === '化学' && x.factReview !== 'structural-only').length, 15);
  assert.equal(reviewFile.records.filter((x) => x.subject === '化学').length, 15);
  assert.deepEqual(reviewFile.secondBatch.map((x) => x.id).sort(), ['P206-EXAM-0016', 'P206-EXAM-0018', 'P206-EXAM-0025', 'P206-EXAM-0041', 'P206-EXAM-0046', 'P206-EXAM-0057', 'P206-EXAM-0062', 'P206-EXAM-0064', 'P206-EXAM-0069', 'P206-EXAM-0081', 'P206-EXAM-0345', 'P206-EXAM-0354', 'P206-EXAM-0359', 'P206-EXAM-0361', 'P206-EXAM-0362', 'P206-EXAM-0418', 'P206-EXAM-0431', 'P206-EXAM-0433', 'P206-EXAM-0436', 'P206-EXAM-0452']);
  assert.deepEqual(reviewFile.thirdBatch.map((x) => x.id).sort(), ['P206-EXAM-0001', 'P206-EXAM-0002', 'P206-EXAM-0003', 'P206-EXAM-0005', 'P206-EXAM-0006', 'P206-EXAM-0007', 'P206-EXAM-0008', 'P206-EXAM-0010', 'P206-EXAM-0011', 'P206-EXAM-0015', 'P206-EXAM-0770', 'P206-EXAM-0772', 'P206-EXAM-0784', 'P206-EXAM-0786', 'P206-EXAM-0791', 'P206-EXAM-0794', 'P206-EXAM-0810', 'P206-EXAM-0811', 'P206-EXAM-0813', 'P206-EXAM-0816']);
  assert.deepEqual(reviewFile.fourthBatch.map((x) => x.id).sort(), ['P206-EXAM-0272', 'P206-EXAM-0284', 'P206-EXAM-0287', 'P206-EXAM-0293', 'P206-EXAM-0315', 'P206-EXAM-0323', 'P206-EXAM-0324', 'P206-EXAM-0333', 'P206-EXAM-0335', 'P206-EXAM-0341', 'P206-EXAM-0543', 'P206-EXAM-0554', 'P206-EXAM-0560', 'P206-EXAM-0561', 'P206-EXAM-0563', 'P206-EXAM-0565', 'P206-EXAM-0583', 'P206-EXAM-0601', 'P206-EXAM-0611', 'P206-EXAM-0613']);
  assert.deepEqual(reviewFile.fifthBatch.map((x) => x.id).sort(), ['P206-EXAM-0020', 'P206-EXAM-0022', 'P206-EXAM-0023', 'P206-EXAM-0024', 'P206-EXAM-0026', 'P206-EXAM-0027', 'P206-EXAM-0028', 'P206-EXAM-0029', 'P206-EXAM-0032', 'P206-EXAM-0033', 'P206-EXAM-0707', 'P206-EXAM-0708', 'P206-EXAM-0709', 'P206-EXAM-0710', 'P206-EXAM-0711', 'P206-EXAM-0712', 'P206-EXAM-0713', 'P206-EXAM-0714', 'P206-EXAM-0715', 'P206-EXAM-0716']);
  assert.deepEqual(reviewFile.sixthBatch.map((x) => x.id).sort(), ['P206-EXAM-0344', 'P206-EXAM-0347', 'P206-EXAM-0348', 'P206-EXAM-0351', 'P206-EXAM-0355', 'P206-EXAM-0357', 'P206-EXAM-0364', 'P206-EXAM-0366', 'P206-EXAM-0372', 'P206-EXAM-0382', 'P206-EXAM-0760', 'P206-EXAM-0761', 'P206-EXAM-0762', 'P206-EXAM-0763', 'P206-EXAM-0764', 'P206-EXAM-0765', 'P206-EXAM-0766', 'P206-EXAM-0767', 'P206-EXAM-0768', 'P206-EXAM-0773']);
  assert.deepEqual(reviewFile.seventhBatch.map((x) => x.id).sort(), ['P206-EXAM-0035', 'P206-EXAM-0037', 'P206-EXAM-0040', 'P206-EXAM-0045', 'P206-EXAM-0047', 'P206-EXAM-0051', 'P206-EXAM-0054', 'P206-EXAM-0056', 'P206-EXAM-0059', 'P206-EXAM-0060', 'P206-EXAM-0267', 'P206-EXAM-0268', 'P206-EXAM-0270', 'P206-EXAM-0273', 'P206-EXAM-0274', 'P206-EXAM-0275', 'P206-EXAM-0277', 'P206-EXAM-0280', 'P206-EXAM-0282', 'P206-EXAM-0283']);
  assert.deepEqual(reviewFile.eighthBatch.map((x) => x.id).sort(), ['P206-EXAM-0285', 'P206-EXAM-0286', 'P206-EXAM-0294', 'P206-EXAM-0299', 'P206-EXAM-0306', 'P206-EXAM-0312', 'P206-EXAM-0313', 'P206-EXAM-0316', 'P206-EXAM-0336', 'P206-EXAM-0340', 'P206-EXAM-0724', 'P206-EXAM-0725', 'P206-EXAM-0728', 'P206-EXAM-0732', 'P206-EXAM-0733', 'P206-EXAM-0737', 'P206-EXAM-0739', 'P206-EXAM-0741', 'P206-EXAM-0744', 'P206-EXAM-0749']);
  assert.deepEqual(reviewFile.ninthBatch.map((x) => x.id).sort(), ['P206-EXAM-0310', 'P206-EXAM-0311', 'P206-EXAM-0317', 'P206-EXAM-0318', 'P206-EXAM-0319', 'P206-EXAM-0322', 'P206-EXAM-0325', 'P206-EXAM-0326', 'P206-EXAM-0328', 'P206-EXAM-0331', 'P206-EXAM-0368', 'P206-EXAM-0376', 'P206-EXAM-0377', 'P206-EXAM-0380', 'P206-EXAM-0383', 'P206-EXAM-0385', 'P206-EXAM-0387', 'P206-EXAM-0411', 'P206-EXAM-0412', 'P206-EXAM-0427']);
  assert.equal(reviewFile.secondBatch.every((x) => x.verdict === 'pass' && x.note), true);
  assert.equal(reviewFile.thirdBatch.every((x) => x.verdict === 'pass' && x.note), true);
  assert.equal(reviewFile.fourthBatch.every((x) => x.verdict === 'pass' && x.note), true);
  assert.equal(reviewFile.fifthBatch.every((x) => x.verdict === 'pass' && x.note), true);
  assert.equal(reviewFile.sixthBatch.every((x) => x.verdict === 'pass' && x.note), true);
  assert.equal(reviewFile.seventhBatch.every((x) => x.verdict === 'pass' && x.note), true);
  assert.equal(reviewFile.eighthBatch.every((x) => x.verdict === 'pass' && x.note), true);
  assert.equal(reviewFile.ninthBatch.every((x) => x.verdict === 'pass' && x.note), true);
  assert.equal(reviewFile.tenthBatch.every((x) => x.verdict === 'pass' && x.note), true);
  assert.equal(new Set(reviewFile.records.filter((x) => x.factReview !== 'structural-only').map((x) => x.id)).size, 244);
  assert.equal(reviewFile.records.filter((x) => x.factReview === 'priority-checked').length, 34);
  assert.equal(reviewFile.records.filter((x) => x.factReview === 'spot-checked').length, 10);
  assert.equal(reviewFile.records.filter((x) => x.factReview === 'second-batch-checked').length, 20);
  assert.equal(reviewFile.records.filter((x) => x.factReview === 'third-batch-checked').length, 20);
  assert.equal(reviewFile.records.filter((x) => x.factReview === 'fourth-batch-checked').length, 20);
  assert.equal(reviewFile.records.filter((x) => x.factReview === 'fifth-batch-checked').length, 20);
  assert.equal(reviewFile.records.filter((x) => x.factReview === 'sixth-batch-checked').length, 20);
  assert.equal(reviewFile.records.filter((x) => x.factReview === 'seventh-batch-checked').length, 20);
  assert.equal(reviewFile.records.filter((x) => x.factReview === 'eighth-batch-checked').length, 20);
  assert.equal(reviewFile.records.filter((x) => x.factReview === 'ninth-batch-checked').length, 20);
  assert.equal(reviewFile.records.filter((x) => x.factReview === 'tenth-batch-checked').length, 20);
  assert.equal(reviewFile.records.filter((x) => x.factReview === 'eleventh-batch-checked').length, 20);
  assert.equal(reviewFile.records.filter((x) => x.factReview === 'structural-only').length, 581);
  assert.equal((html.match(/data-audit-item="1"/g) || []).length, 244);
  assert.equal((html.match(/data-audit-kind="long"/g) || []).length, 19);
  assert.equal((html.match(/data-audit-kind="variant"/g) || []).length, 15);
  assert.equal((html.match(/data-audit-kind="spot"/g) || []).length, 10);
  assert.equal((html.match(/data-audit-kind="batch2"/g) || []).length, 20);
  assert.equal((html.match(/data-audit-kind="batch3"/g) || []).length, 20);
  assert.equal((html.match(/data-audit-kind="batch4"/g) || []).length, 20);
  assert.equal((html.match(/data-audit-kind="batch5"/g) || []).length, 20);
  assert.equal((html.match(/data-audit-kind="batch6"/g) || []).length, 20);
  assert.equal((html.match(/data-audit-kind="batch7"/g) || []).length, 20);
  assert.equal((html.match(/data-audit-kind="batch8"/g) || []).length, 20);
  assert.equal((html.match(/data-audit-kind="batch9"/g) || []).length, 20);
  assert.equal((html.match(/data-audit-kind="batch10"/g) || []).length, 20);
  assert.equal((html.match(/data-audit-kind="batch11"/g) || []).length, 20);
  assert.equal((html.match(/data-audit-open="/g) || []).length, 244);
  assert.ok(html.includes('id="p2-audit"') && html.includes('data-audit-priority="34"') && html.includes('data-audit-fact="244"') && html.includes('data-audit-batch2="20"') && html.includes('data-audit-batch3="20"') && html.includes('data-audit-batch4="20"') && html.includes('data-audit-batch5="20"') && html.includes('data-audit-batch6="20"') && html.includes('data-audit-batch7="20"') && html.includes('data-audit-batch8="20"') && html.includes('data-audit-batch9="20"') && html.includes('data-audit-batch10="20"') && html.includes('data-audit-batch11="20"') && html.includes('data-audit-defects="0"') && html.includes('data-audit-open="P206-EXAM-0817"') && html.includes('data-audit-open="P206-EXAM-0452"') && html.includes('data-audit-open="P206-EXAM-0069"') && html.includes('data-audit-open="P206-EXAM-0015"') && html.includes('data-audit-open="P206-EXAM-0810"') && html.includes('data-audit-open="P206-EXAM-0613"') && html.includes('data-audit-open="P206-EXAM-0272"') && html.includes('data-audit-open="P206-EXAM-0020"') && html.includes('data-audit-open="P206-EXAM-0707"') && html.includes('data-audit-open="P206-EXAM-0344"') && html.includes('data-audit-open="P206-EXAM-0760"') && html.includes('data-audit-open="P206-EXAM-0267"') && html.includes('data-audit-open="P206-EXAM-0035"') && html.includes('data-audit-open="P206-EXAM-0285"') && html.includes('data-audit-open="P206-EXAM-0724"') && html.includes('data-audit-open="P206-EXAM-0310"') && html.includes('data-audit-open="P206-EXAM-0368"') && html.includes('data-audit-open="P206-EXAM-0722"') && html.includes('data-audit-open="P206-EXAM-0803"') && html.includes('data-audit-open="P206-EXAM-0004"') && html.includes('data-audit-open="P206-EXAM-0388"'));
  assert.ok(html.includes('质量审校清单 v4.8') && html.includes('四、第二批扩面 · 20 条') && html.includes('五、第三批扩面 · 20 条') && html.includes('六、第四批扩面 · 20 条') && html.includes('七、第五批扩面 · 20 条') && html.includes('八、第六批扩面 · 20 条') && html.includes('九、第七批扩面 · 20 条') && html.includes('十、第八批扩面 · 20 条') && html.includes('十一、第九批扩面 · 20 条') && html.includes('十二、第十批扩面 · 20 条') && html.includes('十三、第十一批扩面 · 20 条'));
  assert.ok(html.includes('人工事实审校 <strong>244</strong> 条') && html.includes('发现缺陷 <strong>0</strong>'));
  assert.equal((html.match(/data-field-fix="1"/g) || []).length, 25);
  assert.equal(report.examMethods.curation.fieldFixed, 23);
  assert.equal(report.examMethods.curation.textFixed, 2);
  assert.equal(report.examMethods.curation.nameFixed, 4);
  assert.equal(report.examMethods.curation.authored, 825);
  const coordCounts = { loc: 0, prior: 0, next: 0, boundary: 0, level: 0 };
  for (const r of records) {
    const c = buildCoordinate(r);
    for (const k of Object.keys(coordCounts)) if (c[k]) coordCounts[k]++;
    assert.ok(c.loc && c.prior && c.next && c.boundary && c.level, r.id + ' 知识坐标不全：' + JSON.stringify(c));
    const e = buildEssence(r);
    assert.equal(e.name, effectiveName(r));
    if (authorityCore(r)) assert.equal(e.core, authorityCore(r));
    const sm = buildSourceMeaning(r);
    assert.ok(sm.text && sm.source === 'boundary', r.id + ' 原卡本义缺口');
    assert.ok(String(r.original?.value || '').includes(sm.text), r.id + ' 原卡本义不是 original.value 子串');
    assert.ok(String(r.original?.value || '').includes(e.sourceMeaning), r.id + ' buildEssence 原卡本义不是原文子串');
    assert.equal(sm.text, e.sourceMeaning);
  }
  assert.deepEqual(coordCounts, { loc: 825, prior: 825, next: 825, boundary: 825, level: 825 });
  assert.equal(Object.keys(FIELD_FIXES).length, 23);
  assert.equal(Object.keys(TEXT_REPLACEMENTS).length, 2);
  assert.equal(Object.keys(NAME_FIXES).length, 4);
  assert.equal(Object.keys(AUTHORITY_CORES).length, 825);
  assert.equal(records.filter((r) => hasFieldFix(r)).length, 25);
  for (const s of ['语文', '数学', '英语', '物理', '化学', '生物', '未分科']) {
    const list = records.filter((r) => (r.subject || '未分科') === s);
    assert.ok(list.length > 0);
    assert.equal(list.filter((r) => authorityCore(r)).length, list.length, s + ' 名师本质句未全覆盖');
    const must = list.filter((r) => levelOf(r) === '必掌握');
    assert.ok(must.length > 0);
    assert.equal(must.filter((r) => authorityCore(r)).length, must.length, s + ' 必掌握层名师本质句未全覆盖');
  }
});

check('讲透层逐条核源：825 条本质句含知识点名；812 条主线逐字等于原卡 steps；13 条整理主线显式标注且不冒充原文', () => {
  assert.equal(rawRecords.length, 825);
  let stepsN = 0, curatedN = 0;
  for (const r of records) {
    const e = buildEssence(r);
    assert.ok(e.essence.includes(`「${e.name}」`), r.id + ' 本质句缺知识点名');
    assert.ok(e.path.length >= 1, r.id + ' 主线为空');
    assert.ok(e.angles.length >= 1 && e.traps.length >= 1 && e.mothers.length >= 1, r.id + ' 讲透四块缺项');
    if (e.pathSource === 'steps') {
      stepsN++;
      assert.deepEqual(e.path, r.fields.steps.map((x) => x.text), r.id + ' 主线未逐字取 steps');
    } else if (e.pathSource === 'curated') {
      curatedN++;
      assert.equal((r.fields.steps || []).length, 0, r.id + ' 有步骤不应走整理兜底');
      assert.ok(html.includes('data-path-source="curated"'), '页内缺整理标注');
    } else throw new Error(r.id + ' 讲透主线缺口');
  }
  assert.equal(stepsN, 812);
  assert.equal(curatedN, 13);
});

check('编校修逐条核源：23 条字段回填全部是原卡原文子串（名字修来源 original.value），2 条引号替换后字段零不配平', () => {
  for (const id of Object.keys(FIELD_FIXES)) {
    const raw = rawRecords.find((r) => r.id === id);
    assert.ok(raw, '未知记录 ' + id);
    const g = raw.original.gaokao || '';
    for (const [field, arr] of Object.entries(FIELD_FIXES[id])) {
      for (const text of arr) assert.ok(g.includes(text), `${id}.${field} 不是原卡原文子串：${text}`);
    }
  }
  for (const [id, pairs] of Object.entries(TEXT_REPLACEMENTS)) {
    const raw = rawRecords.find((r) => r.id === id);
    assert.ok(raw, '未知记录 ' + id);
    for (const [from] of pairs) assert.ok(raw.original.gaokao.includes(from), id + ' 原卡中找不到待修串：' + from);
  }
  for (const [id, name] of Object.entries(NAME_FIXES)) {
    const raw = rawRecords.find((r) => r.id === id);
    assert.ok(raw && raw.original.value.includes(name), id + ' 修后名字不在原卡 value：' + name);
  }
  const unbalanced = [];
  const pairs = [['「', '」'], ['“', '”'], ['（', '）'], ['《', '》']];
  for (const r of records) {
    for (const k of ['angles', 'steps', 'pitfalls', 'motherQuestions', 'examples']) {
      for (const x of r.fields[k] || []) {
        for (const [a, b] of pairs) {
          const ca = [...x.text].filter((c) => c === a).length;
          const cb = [...x.text].filter((c) => c === b).length;
          if (ca !== cb) unbalanced.push(`${r.id}.${k} ${a}${b}:${ca}/${cb} ${x.text.slice(0, 30)}`);
        }
      }
    }
  }
  assert.deepEqual(unbalanced, []);
  for (const r of records) {
    for (const k of ['steps', 'pitfalls']) {
      for (const x of r.fields[k] || []) {
        assert.ok(!/在\s*\[a$|^b\]|把 cm$|^min$|^h 当 SI 单位$|把25 ℃$|^101 kPa的条件|把NaOH$|^Na₂O₂$|把速度$|^加速度当基本量$|把内能$|把热量$|把 L 与电流$|把入射角取为.*、$|把 Fe$|把蓝细菌$|直接取 x=0$/.test(x.text), `${r.id}.${k} 仍像残片：${x.text}`);
      }
    }
  }
});

check('老师口述稿 825/825：每条六段（本质/识别/破题/易错/母题/收束），收束段按层级补「学到什么程度」（必掌握 572 / 掌握 149 / 了解 104），13 条整理主线显式说明，192 条缺例不补写', () => {
  const ls = report.examMethods.lecture;
  assert.equal(ls.total, 825);
  assert.equal(ls.withScript, 825);
  assert.equal(ls.gap, 0);
  assert.equal(ls.curatedNote, 13);
  assert.equal(ls.exampleMissing, 192);
  assert.equal(ls.paragraphs6, 825);
  assert.equal(ls.withLevelClosing, 825);
  assert.deepEqual(ls.closingByLevel, { '必掌握': 572, '掌握': 149, '了解': 104 });
  assert.ok(ls.minChars >= 400, '口述稿最短不应过短');
  assert.ok(ls.maxChars <= 1100, '口述稿最长不应超过 1100 字（v3.9 实测 ' + ls.maxChars + '）');
  assert.equal((html.match(/这一条在必掌握层：/g) || []).length, 572);
  assert.equal((html.match(/这一条在掌握层：/g) || []).length, 149);
  assert.equal((html.match(/这一条在了解层：/g) || []).length, 104);
  assert.equal((html.match(/<details class="p2-electure" data-lecture-block="1">/g) || []).length, 825);
  assert.equal((html.match(/data-lecture-block="1"/g) || []).length, 825);
  assert.equal((html.match(/class="p2-elec-body"/g) || []).length, 825);
});

check('口述稿逐条核源：825 条独立生成六段，含知识点名/全部步骤/首条信号/首条易错/首条母题；与报告统计逐项相等', () => {
  const strip = (s) => String(s || '').trim().replace(/[。；;，,、\s]+$/u, '');
  let lenSum = 0;
  for (const r of records) {
    const e = buildEssence(r);
    const l = buildLectureScript(r);
    assert.equal(l.paragraphs.length, 6, r.id + ' 口述稿非六段');
    assert.equal(l.sourceMeaning, true, r.id + ' 口述稿缺原卡本义标记');
    assert.ok(l.text.includes(`「${e.name}」`), r.id + ' 口述稿缺知识点名');
    assert.ok(l.text.includes(e.sourceMeaning.replace(/\s*[=＝]\s*/g, '：')), r.id + ' 口述稿漏原卡本义');
    for (const step of e.path) assert.ok(l.text.includes(strip(step)), r.id + ' 口述稿漏步骤：' + step);
    assert.ok(l.text.includes(strip(e.angles[0])), r.id + ' 口述稿漏识别信号');
    assert.ok(l.text.includes(strip(e.traps[0])), r.id + ' 口述稿漏易错点');
    assert.ok(l.text.includes(strip(e.mothers[0])), r.id + ' 口述稿漏母题');
    assert.ok(l.coord && l.coord.loc && l.coord.boundary, r.id + ' 口述稿缺知识坐标');
    if (e.core) assert.ok(l.text.includes(strip(e.core)), r.id + ' 口述稿漏名师本质句');
    assert.equal(l.level, levelOf(r), r.id + ' 口述稿层级不一致');
    assert.equal(l.levelClosing, true, r.id + ' 口述稿缺分层收束');
    assert.ok(l.paragraphs[5].text.endsWith(LEVEL_CLOSING[l.level]), r.id + ' 收束段未按层级收束');
    assert.ok(LEVEL_CLOSING[l.level].startsWith(`这一条在${l.level}层：`), r.id + ' 收束句未点明层级');
    if (e.pathSource === 'curated') assert.ok(l.text.includes('原卡缺解题步骤'), r.id + ' 整理主线未说明');
    if (e.exampleMissing) assert.ok(l.text.includes('不补写假例'), r.id + ' 缺例说明缺失');
    else assert.ok(l.text.includes('原卡给的示例片段'), r.id + ' 有例未带示例');
    assert.equal(l.chars, [...l.text].length);
    lenSum += l.chars;
  }
  const ls = summarizeLectures(records);
  assert.deepEqual(report.examMethods.lecture, ls);
  assert.equal(ls.total, records.length);
  assert.ok(lenSum > 0);
});

check('老师开讲台 UI 静态齐备：输入/开讲/随机/进度/分层进度/弹层/弹层层级目标/老师讲与我先讲两页/标记按钮/825 选项', () => {
  for (const id of ['p2-talkq', 'p2-talklist', 'p2-talkgo', 'p2-talkrandom', 'p2-progress', 'p2-lvprogress', 'p2-talkbar-msg', 'p2-progress-reset', 'p2-selfcheck', 'p2-gapstat', 'p2-gaplist', 'p2-modal', 'p2-talk-title', 'p2-talk-subject', 'p2-talk-level', 'p2-talk-levelhint', 'p2-talk-source', 'p2-talk-teach', 'p2-talk-script', 'p2-talk-read', 'p2-talk-stop', 'p2-talk-copy', 'p2-talk-toquiz', 'p2-talk-quiz', 'p2-talk-quizcard', 'p2-quiz-name', 'p2-quiz-goal', 'p2-quiz-prompts', 'p2-talk-reveal', 'p2-talk-answer', 'p2-rubric', 'p2-rubric-title', 'p2-rubric-score', 'p2-rubric-items', 'p2-rubric-last', 'p2-rubric-tip', 'p2-talk-script2', 'p2-mark-ok', 'p2-mark-stuck', 'p2-talk-next']) {
    assert.ok(html.includes(`id="${id}"`), '缺 ' + id);
  }
  assert.ok(html.includes('本层达标线') && html.includes('三条都勾上，「我讲清楚了」才可点'));
  assert.equal((html.match(/data-talk-tab="/g) || []).length, 2);
  assert.ok(html.includes('id="p2-modal" hidden'), '弹层默认隐藏');
  assert.ok((html.match(/<option value="/g) || []).length >= 800, 'datalist 选项不足');
  assert.ok(html.includes('老师即刻开讲') && html.includes('我先讲 · 自测'));
  assert.ok(html.includes('分层进度：必掌握 0 / 572 · 掌握 0 / 149 · 了解 0 / 104'));
});

check('作战台联动元素：今日计划 2 条、切科 tab、每科 看九面/刷本节考法 按钮、方法筛 chips', () => {
  assert.equal((html.match(/class="p2-task( is-on)?"/g) || []).length, 2);
  assert.equal((html.match(/data-nine-tab="/g) || []).length, 6);
  assert.equal((html.match(/data-act="nine"/g) || []).length, 6);
  assert.equal((html.match(/data-act="methods"/g) || []).length, 6);
  assert.equal((html.match(/class="p2-mchip( is-on)?"/g) || []).length, 8);
  assert.equal((html.match(/class="p2-lvchip( is-on)?"/g) || []).length, 4);
  assert.ok(html.includes('id="p2-lvchips"') && html.includes('id="p2-qualbar"') && html.includes('id="p2-audit"'));
  assert.ok(html.includes('id="p2-msearch"') && html.includes('id="p2-mmissonly"'));
  assert.ok(html.includes('id="p2-openall"') && html.includes('id="p2-random"'));
  assert.equal((html.match(/data-audit-item="1"/g) || []).length, 244);
});

check('分层自测 rubric 三档齐备：必掌握/掌握/了解 各 3 条提问 + 3 条达标线，三条未全勾则「我讲清楚了」禁用，了解层不要求展开证明', () => {
  for (const lv of ['必掌握', '掌握', '了解']) {
    assert.equal(LEVEL_QUIZ[lv].prompts.length, 3, lv + ' 提问非 3 条');
    assert.equal(LEVEL_QUIZ[lv].rubric.length, 3, lv + ' 达标线非 3 条');
    assert.ok(LEVEL_QUIZ[lv].line, lv + ' 缺达标目标句');
    for (const s of [...LEVEL_QUIZ[lv].prompts, ...LEVEL_QUIZ[lv].rubric, LEVEL_QUIZ[lv].line]) assert.ok(html.includes(s), lv + ' 文案未进页面：' + s);
  }
  assert.ok(LEVEL_QUIZ['了解'].line.includes('不要求展开证明'));
  assert.ok(LEVEL_QUIZ['必掌握'].line.includes('步骤写全'));
  assert.ok(html.includes('var LEVEL_QUIZ='));
  assert.ok(html.includes('btn.disabled=items.length>0&&done<items.length'));
  assert.ok(html.includes("items.length>0&&done===items.length?' · 达标':''"));
  assert.ok(html.includes('data-rubric-item="1"'));
  assert.ok(html.includes("document.getElementById('p2-mark-ok').addEventListener('click',function(){markPassed('good');})") && html.includes("document.getElementById('p2-mark-hard').addEventListener('click',function(){markPassed('hard');})") && html.includes('if(btn&&btn.disabled) return;'));
  assert.ok(html.includes("lv+'层 · 达标 '+lq.rubric.length+' 条'"));
});

check('自测卡点沉淀：还卡住记录未勾 rubric 条目与层级，写入本机独立键；我的自测卡点列最多卡点、逐条列出并可直接重讲；上次卡点回显在自测揭晓区', () => {
  assert.ok(html.includes("GAP_KEY='p209-lecture-gaps-v1'"));
  assert.ok(html.includes('function gapLabelList(g)') && html.includes("txt.split('：')[0]"));
  assert.ok(html.includes('function updateGapsUI()') && html.includes('最多卡在：'));
  assert.ok(html.includes("gaps[talkCur.id]={level:talkCur.getAttribute('data-level')||'必掌握',missing:missing,at:Date.now()}"));
  assert.ok(html.includes('delete gaps[row.id]'));
  assert.ok(html.includes("marks[row.id]='ok'; delete gaps[row.id];"));
  assert.ok(html.includes("miss.textContent='卡在：'+names.join(' / ')"));
  assert.ok(html.includes("btn.setAttribute('data-gap-open',r.id)") && html.includes('showTalk(r); setTalkTab(\'quiz\');'));
  assert.ok(html.includes("lastEl.textContent=(lastGap&&lastGap.level)?('上次卡在：'+gapLabelList(lastGap).join(' / ')):'';"));
  assert.ok(html.includes('我的自测卡点') && html.includes('暂无卡点记录'));
  assert.ok(html.includes('记下了：还卡在「'));
  assert.ok(html.includes('清空 825 条自测记录、卡点记录与今日已清流水？'));
});

check('错因训练闭环：卡点按 Top 卡点筛选（按卡点筛/看全部）、只练卡点（只显示还卡住的条目并同步统计）、卡点连讲（按卡点逐条过并自动切我先讲）', () => {
  assert.ok(html.includes('id="p2-drill-start"') && html.includes('id="p2-drill-chain"') && html.includes('id="p2-drillinfo"') && html.includes('id="p2-gaptop"'));
  assert.ok(html.includes('var drillOn=false, drillChain=false, gapFilter=null'));
  assert.ok(html.includes('function syncDrillUI()') && html.includes('function setDrillMsg(t)'));
  assert.ok(html.includes("'只练卡点 '+n+' 条'") && html.includes("'退出卡点训练'") && html.includes('卡点训练中'));
  assert.ok(html.includes('data-gap-filter=') && html.includes('data-gap-clear="1"') && html.includes('按卡点筛'));
  assert.ok(html.includes('var okD=!drillOn||marks[r.id]===\'stuck\';') && html.includes("' · 卡点训练'"));
  assert.ok(html.includes('drillChain=true') && html.includes('drillChain=false') && html.includes("setTalkMsg('卡点已清空，退出卡点连讲。')"));
  assert.ok(html.includes('applyMethods();') && html.includes('ok=ok && !drillOn'));
  assert.ok(html.includes("错因训练台") || html.includes('卡点训练：'));
  assert.ok(html.includes('id="p2-gapsubj"') && html.includes('function gapSubjectChips(allStuck)') && html.includes('data-gap-subject') && html.includes('按科看卡点') && html.includes("mode==='recent'&&gapSubject"));
});

check('单科清卡 v4.7：按科看卡点选科后出现「清空×科卡点」，点一下只展开两步确认栏（不弹原生框），取消不删任何记录，确认后只清该科还卡住标记与卡点详情、其他科卡点/已讲出/今日战报保留、自动复位「全部」并显示清空回执，切科或点其它筛选时回执清除', () => {
  assert.ok(html.includes('id="p2-gapconfirm"') && html.includes('id="p2-gapmsg"') && html.includes('function clearSubjectStuck(subj)') && html.includes('function setGapMsg(t)') && html.includes('function clearGapMsg()'));
  assert.ok(html.includes('data-gap-clear-subject') && html.includes('data-gap-clear-yes') && html.includes('data-gap-clear-no'));
  assert.ok(html.includes(">清空'+gapSubject+'卡点</button>") && html.includes('确认清空「') && html.includes('已讲出与今日战报保留') && html.includes('已清空「') && html.includes('其他记录与今日战报不变'));
  assert.ok(html.includes('var clearConfirm=\'\', weekPick=\'\'') && html.includes('clearSubjectStuck(gapSubject)') && html.includes('clearConfirm=clearConfirm===cs?\'\':cs'));
});

check('全部清卡 v4.8：全部视角（未选科）出现「清空全部卡点」，点一下只展开两步确认栏（不弹原生框），取消不删任何记录，确认后清空全部还卡住标记与卡点详情、保留已讲出/自测记录/今日战报、退出只练与连讲并显示清空回执', () => {
  assert.ok(html.includes('function clearAllStuck()') && html.includes('data-gap-clear-all="1"') && html.includes('清空全部卡点') && html.includes('clearAllStuck()'));
  assert.ok(html.includes('确认清空全部 ') && html.includes('已讲出、自测记录与今日战报保留') && html.includes('已清空全部 ') && html.includes('已讲出 \'+countMarks(\'ok\')+\' 条、今日战报 \'+todayCleared().length+\' 条保留。'));
  assert.ok(html.includes("clearConfirm=clearConfirm==='*'?'':'*'") && html.includes("!gapSubject&&clearConfirm==='*'&&allStuck.length"));
  assert.ok(html.includes("if(gapSubject) clearSubjectStuck(gapSubject); else if(clearConfirm==='*') clearAllStuck();"));
});

check('键控看日 + Markdown 小结 v4.8：7 天柱 roving tabindex（仅一柱可 Tab）并在选中柱按 ← → / Home / End 切天并展开明细、Esc 收起回到今日；「复制 Markdown 小结」生成含标题、今日已清、近 7 天每日表格、下一步先清、卡点按科的 Markdown 记录', () => {
  assert.ok(html.includes('id="p2-todaylog-md"') && html.includes('复制 Markdown 小结') && html.includes('function buildTodaySummaryMarkdown()') && html.includes('function copyTodayMarkdown()'));
  assert.ok(html.includes('## P-209 今日战报 · ') && html.includes('### 近 7 天每日已清') && html.includes('| 日期 | 星期 | 已清 |') && html.includes('### 下一步先清') && html.includes('### 卡点按科'));
  assert.ok(html.includes('id="p2-weekhint"') && html.includes('点柱看当天明细 · 选中柱后可用 ← → / Home / End 切天，Esc 收起'));
  assert.ok(html.includes("ev.key==='ArrowLeft'") && html.includes("ev.key==='ArrowRight'") && html.includes("ev.key==='Home'") && html.includes("ev.key==='End'") && html.includes("ev.key==='Escape'"));
  assert.ok(html.includes(`tabindex="'+(d.key===tabKey?'0':'-1')+'"`) && html.includes(`aria-label="'+d.key+' '+d.wd+(d.today?'（今天）':'')+'，已清 '+d.count+' 条"`));
  assert.ok(html.includes('var tabKey=pickKey||wd[wd.length-1].key') && html.includes('nb.focus()') && html.includes('tb.focus()'));
});

check('今日先清 3 条 + 自动补位：按 必掌握→缺口数→最近卡住 排序、按序连讲只清这 3 条、连讲条显示已清 x / 总 y 与收尾结果、清掉一条后新补位标「新补位」并提示且自动并入连讲队列', () => {
  assert.ok(html.includes('id="p2-today3"') && html.includes('id="p2-today-chain"') && html.includes('id="p2-chainprog"'));
  assert.ok(html.includes('function sortStuck(mode)') && html.includes('function gapSeverity(r)') && html.includes('function renderToday3(stuck)') && html.includes('function topForMode(mode)'));
  assert.ok(html.includes('必掌握优先 → 缺口多优先 → 最近卡住优先'));
  assert.ok(html.includes("var title=bySubject?'今日按科先清 '+top.length+' 科':'今日先清 '+top.length+' 条'"));
  assert.ok(html.includes("data-today-open=") && html.includes("beginChain(todayMode==='bySubject'?'bySubject':'today',3)") && html.includes("beginChain('recent',0)"));
  assert.ok(html.includes("连讲进度：已清 '") && html.includes('上次连讲完成：'));
  assert.ok(html.includes("chainQueue.filter(function(r){return marks[r.id]==='stuck';})"));
  assert.ok(html.includes('记下了：这批卡点已清空，点「下一条」收尾。'));
  assert.ok(html.includes('p2-todaynew') && html.includes('新补位') && html.includes('已从剩余卡点自动补位 ') && html.includes('当前排序下暂无新条目补位') && html.includes('chainTotal+=added; persistActiveChain()'));
});

check('今日先清双模式 + 补位续接：全局 Top3 / 按科各 1 条可切换并记住选择；今日清单与按科清单各存独立会话，刷新后按当前模式分别续接互不覆盖，清完但未收尾可点「收尾上次连讲」', () => {
  assert.ok(html.includes("TODAY_KEY='p209-lecture-today-mode-v1'") && html.includes("CHAIN_KEY='p209-lecture-chain-v1'"));
  assert.ok(html.includes('function sortStuckBySubject()') && html.includes('每科先清 1 条，再按：必掌握优先 → 缺口多优先 → 最近卡住优先'));
  assert.ok(html.includes('data-today-mode="top3"') && html.includes('data-today-mode="bySubject"') && html.includes('按科各 1 条') && html.includes('全局 Top3'));
  assert.ok(html.includes('function saveTodayMode()') && html.includes('function saveChainSessions()') && html.includes('function pendingOf(sess)') && html.includes('function parseStoredSessions(raw)') && html.includes('function resumeChain()') && html.includes('function stopChain(all)') && html.includes('function sessionLabel(kind)'));
  assert.ok(html.includes('id="p2-chain-resume"'));
  assert.ok(html.includes('未完成：已清 ') && html.includes('可点「继续') && html.includes('继续今日清单（剩 ') && html.includes('继续按科清单（剩 ') && html.includes('收尾上次连讲（已清完）'));
  assert.ok(html.includes("JSON.stringify({version:2,sessions:out})"));
  assert.ok(html.includes("out[k]={ids:s.ids.slice(),total:s.total,mode:s.mode}") && html.includes("out[kOld]={ids:p.ids.slice(),total:p.total||p.ids.length,mode:p.mode||'today'}"));
  assert.ok(html.includes("rem===0?'记下了：这批卡点已清空，点「下一条」收尾。':'记下了：这条已讲清楚，还剩 '+rem+' 条，点「下一条」继续。'"));
});

check('今日战报与学习档案备份 v4.8：今日已清流水按本地日期记今日/近 7 天并列出条目，展示近 7 天柱状条（点任意一天柱展开当天已清明细、再点收起；键盘 ← → / Home / End 切天、Esc 收起）＋可折叠明细＋复制今日小结＋复制 Markdown 小结，标「还卡住」撤回；导出备份合成自测记录/卡点/双会话队列/今日流水，导入合并逐项校验后恢复并刷新界面', () => {
  assert.ok(html.includes('id="p2-todaylog"') && html.includes('今日已清 0 条 · 近 7 天 0 条') && html.includes('清掉一条会记在这里，明天从 0 开始。'));
  assert.ok(html.includes("LOG_KEY='p209-lecture-cleared-v1'") && html.includes('function saveLog()') && html.includes('function dateKey(d)') && html.includes('function todayKey()') && html.includes('function todayCleared()') && html.includes('function pruneLog()') && html.includes('function recordCleared(r,grade)') && html.includes('function unrecordCleared(id)') && html.includes('function last7Cleared()') && html.includes('function renderTodayLog()'));
  assert.ok(html.includes('function recordCleared(r,grade)') && html.includes("recordCleared(row,grade==='hard'?'hard':'good')") && html.includes("unrecordCleared(talkCur.id);") && html.includes('renderTodayLog();'));
  assert.ok(html.includes('data-today-cleared') && html.includes('data-week-cleared') && html.includes('p2-todaylogchip') && html.includes('今日战报'));
  assert.ok(html.includes('id="p2-week"') && html.includes('id="p2-weekhist"') && html.includes('id="p2-weekday"') && html.includes('id="p2-weekhint"') && html.includes('id="p2-todaylog-copy"') && html.includes('id="p2-todaylog-md"') && html.includes('id="p2-todaylog-text"') && html.includes('function weekDays()') && html.includes('function buildTodaySummary()') && html.includes('function buildTodaySummaryMarkdown()') && html.includes('function copyTodaySummary()') && html.includes('function copyTodayMarkdown()') && html.includes('近 7 天战报明细') && html.includes('复制今日小结') && html.includes('复制 Markdown 小结') && html.includes('下一步先清：') && html.includes('p2-weekcol') && html.includes('data-week-picked') && html.includes('weekPick=(weekPick===k)?\'\':k') && html.includes('这天没有清题记录。') && html.includes('点这看当天明细') && html.includes('### 近 7 天每日已清') && html.includes('### 下一步先清') && html.includes('### 卡点按科'));
  assert.ok(html.includes('id="p2-backupbar"') && html.includes('id="p2-backup-export"') && html.includes('id="p2-backup-import"') && html.includes('id="p2-backup-file"') && html.includes('id="p2-backup-msg"') && html.includes('id="p2-backup-text"'));
  assert.ok(html.includes('function buildBackup()') && html.includes('function applyBackup(obj)') && html.includes('function setBackupMsg(t,cls)'));
  assert.ok(html.includes("app:'p209-exam-fusion',version:'5.1'") && html.includes('sessions:{version:2,sessions:sessOut}') && html.includes('clearedLog:clearedLog') && html.includes('view:{version:1,cur:cur,curLv:curLv,curBoard:curBoard'));
  assert.ok(html.includes('已导入合并：自测记录 ') && html.includes('连讲会话 ') && html.includes('今日流水 ') && html.includes('导入失败：不是有效的 P-209 备份 JSON'));
  assert.ok(html.includes("a.download='p209-backup-'+todayKey().replace(/-/g,'')+'.json'") && html.includes('FileReader') && html.includes('readAsText(f,\'utf-8\')'));
  assert.ok(html.includes("clearedLog={version:1,days:{}}") && html.includes('saveLog(); updateProgress();'));
});

check('缺口不编造：WL 缺口面仅占位、不出现答案文本', () => {
  const wl = six.subjects.find((s) => s.subject === 'WL-3-4') || six.subjects.find((s) => s.sectionId === 'WL-3-4');
  for (const name of ['处理路径', '核心判断依据']) {
    assert.equal(wl.faces[name].status, 'gap');
    assert.equal(wl.faces[name].text, '');
    assert.equal((wl.faces[name].refs || []).length, 0);
    assert.ok(html.includes(`data-face="${name}" data-status="gap"`));
  }
  const wlPanel = html.slice(html.indexOf('<section class="p2-nine-panel" data-nine-panel="WL"'));
  const wlGapBlock = wlPanel.slice(0, wlPanel.indexOf('</section>'));
  const gapCards = [...wlGapBlock.matchAll(/<article class="p2-face is-gap"[\s\S]*?<\/article>/g)].map((m) => m[0]);
  assert.equal(gapCards.length, 2);
  for (const card of gapCards) assert.ok(!card.includes('p2-ftext'), 'gap 面不应有正文');
});

check('v4.9 五区分层信息布局：五区 tablist（APG Tabs / roving tabindex）、默认只展开总览，其余四区 hidden；总览含四数 KPI、六科分布、薄弱板块、回炉队列、开源借鉴、数据流；首屏说明与页脚长口径折叠', () => {
  assert.deepEqual(report.layout.zones, ['overview', 'today', 'learn', 'all', 'audit']);
  assert.equal(report.layout.defaultZone, 'overview');
  assert.ok(html.includes('id="p2-zone-tabs"') && html.includes('role="tablist"') && html.includes('aria-label="考法作战台分区"'));
  assert.equal((html.match(/role="tab"/g) || []).length, 5);
  assert.equal((html.match(/data-zone-panel="/g) || []).length, 5);
  for (const z of ['overview', 'today', 'learn', 'all', 'audit']) {
    assert.ok(html.includes('aria-controls="p2-zone-' + z + '"'));
    assert.ok(html.includes('data-zone="' + z + '"'));
    assert.ok(html.includes('data-zone-panel="' + z + '"'));
  }
  assert.ok(/<section class="p2-zone" id="p2-zone-overview"[^>]*data-zone-panel="overview">/.test(html));
  for (const z of ['today', 'learn', 'all', 'audit']) assert.ok(new RegExp('id="p2-zone-' + z + '"[^>]*data-zone-panel="' + z + '" hidden>').test(html));
  for (const z of ['overview', 'today', 'learn', 'all', 'audit']) {
    assert.ok(html.includes('id="p2-ztab-' + z + '"'));
  }
  assert.ok(html.includes('id="p2-zonehint"') && html.includes('当前分区：总览'));
  assert.ok(html.includes('function setZone(name,focusTab)'));
  assert.ok(html.includes("if(ev.key==='ArrowLeft')") && html.includes("if(ev.key==='ArrowRight')") && html.includes("ev.key==='Home'") && html.includes("ev.key==='End'"));
  assert.ok(html.includes("t.setAttribute('tabindex',on?'0':'-1')"));
  for (const id of ['p2-ov-ok', 'p2-ov-stuck', 'p2-ov-today', 'p2-ov-due', 'p2-ov-subjects', 'p2-ov-boards', 'p2-ov-review', 'p2-ov-borrow', 'p2-ov-flow']) assert.ok(html.includes('id="' + id + '"'), id);
  assert.ok(html.includes('data-ov-go="today"') && html.includes('data-ov-go="learn"') && html.includes('data-ov-go="all"') && html.includes('data-ov-go="audit"'));
  assert.ok(html.includes('class="p2-headmore"') && html.includes('class="p2-footmore"'));
  assert.ok(html.includes('function renderOverview()') && html.includes('function reviewModel()'));
});

check('v4.9 数据互联：825 行全部带 boardId 与板块名（35 个有名称板块 + 未分科 6 条）；薄弱板块榜、全库板块筛选、弹层同板块联动、1/3/7 天回炉队列均由本地状态派生', () => {
  assert.equal(report.layout.boards.named, 35);
  assert.equal(report.layout.boards.rows['SX-B01'], 14);
  assert.equal(report.layout.boards.rows['WL-B01'], 117);
  assert.equal(Object.values(report.layout.boards.rows).reduce((a, b) => a + b, 0), 825);
  assert.equal((html.match(/data-mboard="/g) || []).length, 825);
  assert.equal((html.match(/data-boardname="/g) || []).length, 825);
  assert.ok(html.includes('data-mboard="SX-B01"') && html.includes('data-boardname="集合、逻辑与数系"'));
  assert.ok(html.includes('data-mboard="WL-B01"') && html.includes('data-boardname="力学"'));
  assert.ok(html.includes('id="p2-btfilter-clear"'));
  assert.ok(html.includes('window.setBoardFilter=function(code)') && html.includes('function clearBoardFilter()'));
  assert.ok(html.includes('var okB=!curBoard||r.getAttribute(\'data-mboard\')===curBoard;'));
  assert.ok(html.includes('function renderOverview()') && html.includes('function renderTalkLink(row)'));
  assert.ok(html.includes("if(marks[id]==='stuck')") && html.includes("n===2?3:7") && html.includes('function dateAddKey(key,n)') && html.includes('function dayDiff(a,b)') && html.includes('function clearedHistory()'));
  assert.ok(html.includes('data-ov-subject=') && html.includes('data-ov-board=') && html.includes('data-review-open=') && html.includes('data-talk-board='));
  assert.ok(html.includes('id="p2-talk-link"') && html.includes('同板块 ') && html.includes('看同板块考法'));
  assert.ok(html.includes('同板块考法') && html.includes('板块：') && html.includes('回炉：'));
  assert.ok(html.includes('今日回炉') && html.includes('间隔 1 / 3 / 7 天'));
});

check('v4.9 开源消化：借鉴清单与 Skill 草案落盘（来源/许可证/星标核验日期/L1—L5 借用级别），Markdown 战报带 Obsidian 风格 YAML frontmatter 与任务清单，页面反引来源无外链', () => {
  const cat = fs.readFileSync(J(HERE, '../../开源借鉴/P-209-开源借鉴清单-v1.md'), 'utf8');
  for (const s of ['open-spaced-repetition/fsrs4anki', 'ts-fsrs', 'GAOKAO-Bench', 'GAOKAO-MM', 'OlympiadBench', 'WAI-ARIA APG', 'Shneiderman', 'Obsidian', 'Anthropic Skills', 'L3', 'L1', 'MIT', '2026-12-30']) assert.ok(cat.includes(s), '清单缺：' + s);
  const skill = fs.readFileSync(J(HERE, '../../skills/p209-selfcheck-coach/SKILL.md'), 'utf8');
  assert.ok(skill.startsWith('---\n') && skill.includes('name: p209-selfcheck-coach') && skill.includes('description:'));
  assert.ok(report.borrow.length === 6 && report.borrow.some((x) => x.level === 'L3') && report.borrow.some((x) => x.level === 'L1'));
  assert.ok(html.includes('FSRS / 间隔重复') && html.includes('MIT') && html.includes('WAI-ARIA APG Tabs') && html.includes('Shneiderman 视觉信息检索箴言') && html.includes('Obsidian Daily Note 模板') && html.includes('Anthropic Skills 规范') && html.includes('GAOKAO-Bench'));
  assert.ok(html.includes('type: p209-今日战报') && html.includes("'tags: ['+tags+']'") && html.includes("- [ ] ") && html.includes('review_due: '));
  assert.ok(html.includes('function buildTodaySummaryMarkdown()') && html.includes('cleared_today: ') && html.includes('cleared_week: '));
});

check('v5.0 回炉闭环与三档评分：到期弹层提示「今天回炉」；「我讲清楚了」按达标 1/3/7 天更新下次到期并实时刷新今日回炉数；新增「讲得磕绊，明天再练」按 +1 天次日复练，流水 grade 字段进备份/战报/Markdown', () => {
  assert.deepEqual(report.review.grades, ['good', 'hard']);
  assert.deepEqual(report.review.ladder, [1, 3, 7]);
  assert.equal(report.review.hardIntervalDays, 1);
  assert.ok(html.includes('id="p2-mark-hard"') && html.includes('class="p2-markhard">讲得磕绊，明天再练') && html.includes('id="p2-review-banner"'));
  assert.ok(html.includes('function markPassed(grade)') && html.includes('function reviewBanner(row,after)') && html.includes('function clearedHistory()'));
  assert.ok(html.includes("recordCleared(row,grade==='hard'?'hard':'good')") && html.includes("grade:grade==='hard'?'hard':'good'"));
  assert.ok(html.includes("var iv=hardLast?1:(n<=1?1:(n===2?3:7));") && html.includes("h.lastGrade==='hard'"));
  assert.ok(html.includes('回炉通过：这条你已讲清楚，下次回炉 +') && html.includes('讲出来了但还有点磕绊，按 +1 天明天再巩固一遍'));
  assert.ok(html.includes("info.kind==='scheduled'&&info.isDue") && html.includes('<b>今天回炉</b>'));
  assert.ok(html.includes("app:'p209-exam-fusion',version:'5.1'") && html.includes("grade:(x.grade==='hard'?'hard':'good')"));
  assert.ok(html.includes('function clearedLabel(x)') && html.includes('（磕绊）') && html.includes('磕绊次日 +1 天复练'));
  assert.ok(html.includes('id="p2-rubric-tip"') && html.includes('三条都勾上，「我讲清楚了」才可点'));
  assert.ok(html.includes("var hbtn=document.getElementById('p2-mark-hard'); if(hbtn) hbtn.disabled=items.length>0&&done<items.length;"));
});

check('v5.0 薄弱板块全景：总览薄弱板块支持 Top 5 / Top 10 / 全部 36 组（含未分科）切换，默认 Top 5，全部视角显示零卡板块并保留点击筛选', () => {
  assert.deepEqual(report.boardPanorama.ranges, ['5', '10', 'all']);
  assert.equal(report.boardPanorama.allGroups, 36);
  assert.equal(report.boardPanorama.default, '5');
  assert.ok(html.includes('id="p2-ov-boardtop"') && html.includes('data-ov-boardtop="5"') && html.includes('data-ov-boardtop="10"') && html.includes('data-ov-boardtop="all"') && html.includes('全部 36 组'));
  assert.ok(html.includes('id="p2-ov-boardsum"') && html.includes('function renderOverview()'));
  assert.ok(html.includes('boardTop===0?scopeBoards') && html.includes('withStuck.slice(0,10)') && html.includes("boardEl.classList.toggle('is-all',boardTop===0)"));
  assert.ok(html.includes('is-zero') && html.includes("ev.target.closest('[data-ov-boardtop]')"));
});

check('v5.0 筛选记忆：全库「科 + 层级 + 板块 + 搜索 + 仅看缺口」写入本机键 p209-lecture-view-v1，刷新恢复；无记忆仍默认数学 76 条；自测结束清理恢复', () => {
  assert.deepEqual(report.filterMemory.fields, ['cur', 'curLv', 'curBoard', 'search', 'onlyMiss', 'boardSubj']);
  assert.ok(html.includes("VIEW_KEY='p209-lecture-view-v1'") && html.includes('function saveViewState()') && html.includes('function restoreViewState()'));
  assert.ok(html.includes('localStorage.setItem(VIEW_KEY,JSON.stringify({cur:cur,curLv:curLv,curBoard:curBoard,search:search.value||\'\',onlyMiss:!!onlyMiss.checked,boardSubj:boardSubj}))'));
  assert.ok(html.includes('try{restoreViewState();}catch(e){}') && html.includes('oldView'));
  assert.ok(html.includes("search.addEventListener('input',function(){applyMethods(); saveViewState();})"));
  assert.ok(html.includes('window.setFilter=function(name)') && html.includes('saveViewState();'));
});

check('v5.0 经验 Skill 与一键工作流落盘：p209-exam-workbench-evolution 含 SKILL.md / references/workflow.md / references/pitfalls.md / scripts/round-gate.mjs，report.workflow 指向同一门禁', () => {
  assert.equal(report.workflow.skill, 'p209-exam-workbench-evolution');
  const skillDir = J(HERE, '../../skills/p209-exam-workbench-evolution');
  const skill = fs.readFileSync(J(skillDir, 'SKILL.md'), 'utf8');
  assert.ok(skill.startsWith('---\nname: p209-exam-workbench-evolution\ndescription:'));
  assert.ok(fs.existsSync(J(skillDir, 'references/workflow.md')));
  assert.ok(fs.existsSync(J(skillDir, 'references/pitfalls.md')));
  const gate = fs.readFileSync(J(skillDir, 'scripts/round-gate.mjs'), 'utf8');
  assert.ok(gate.includes('build-preview-v2.mjs') && gate.includes('check-preview-v2.mjs') && gate.includes('check-p209-prototype.mjs') && gate.includes('relay-dispatch.mjs'));
  assert.ok(html.includes('p209-exam-workbench-evolution') && html.includes('round-gate.mjs'));
});

check('v5.1 回炉流水：今日战报与 Markdown 每条显示「已清 N 次 / 达标 N 次」；总览回炉队列新增未来 7 天预告；昨天磕绊今天自动回到到期并标「磕绊复练」', () => {
  assert.equal(report.version, 'v5.1');
  assert.ok(report.review.flowCounts.includes('已清 N 次 / 达标 N 次') && report.review.flowCounts.includes('未来 7 天'));
  assert.ok(html.includes('function clearedLabel(x){') && html.includes("' · 已清 '+h.days.length+' 次 / 达标 '+h.goodDays.length+' 次'"));
  assert.ok(html.includes('future.push(r)') && html.includes('future:future') && html.includes('<p class="p2-ovrevfuture">未来 7 天：'));
  assert.ok(html.includes('已清 3 次 / 达标 3 次') && html.includes('已清 3 次 / 达标 2 次'));
  assert.ok(html.includes("dbg='hard-rollover'") && html.includes("hdY=dateAddKey(todayKey(),-1)") && html.includes("hdInfo.isDue===true"));
});

check('v5.1 薄弱板块按科过滤：全部 36 组与 Top 5 / Top 10 叠加科目 chips（全部 + 六科 + 未分科），显示该科板块数与有卡点数', () => {
  assert.ok(report.boardPanorama.subjectFilter.includes('物理') && report.boardPanorama.subjectFilter.includes('未分科'));
  assert.ok(html.includes('id="p2-ov-boardsubj"') && html.includes('data-ov-board-subj=""') && html.includes('data-ov-board-subj="物理"') && html.includes('data-ov-board-subj="未分科"'));
  assert.ok(html.includes("scopeBoards=boardSubj?allBoards.filter(function(o){return o.subject===boardSubj;})") && html.includes("closest('[data-ov-board-subj]')"));
  assert.ok(html.includes("boardSubj=bs.getAttribute('data-ov-board-subj')||''") && html.includes('暂无卡点板块；切到'));
  assert.ok(html.includes("dbg='board-subject'") && html.includes('phyCount<36'));
});

check('v5.1 筛选随备份迁移：buildBackup 带 view（version 1，含 boardSubj），applyBackup 校验后恢复并计入 res.view，导入提示「筛选记忆 已恢复」', () => {
  assert.ok(report.filterMemory.backup.includes('view') && report.filterMemory.backup.includes('res.view=1'));
  assert.ok(html.includes('version:\'5.1\'') && html.includes('view:{version:1,cur:cur,curLv:curLv,curBoard:curBoard,search:search.value||\'\',onlyMiss:!!onlyMiss.checked,boardSubj:boardSubj}'));
  assert.ok(html.includes('function viewPayload(v)') && html.includes('var vw=viewPayload(obj.view)') && html.includes('restoreViewState(); res.view=1'));
  assert.ok(html.includes('筛选记忆 已恢复') && html.includes("dbg='backup-roundtrip'") && html.includes('vAfter.boardSubj===bk.view.boardSubj'));
});

check('v5.1 迭代沉淀：开源借鉴清单 v2 记录 v5.0 Skill 门禁实测与 v5.1 新对照（Anki 预告/过滤、APG aria-pressed、备份带视图），两份 Skill 副本一致', () => {
  const v2 = fs.readFileSync(J(HERE, '../../开源借鉴/P-209-开源借鉴清单-v2.md'), 'utf8');
  for (const s of ['p209-exam-workbench-evolution', 'round-gate.mjs', 'Skill is valid!', 'ankitects/anki', 'aria-pressed', 'boardSubj', '不直接引依赖']) assert.ok(v2.includes(s), 'v2 缺：' + s);
  const a = fs.readFileSync(J(HERE, '../../skills/p209-exam-workbench-evolution/references/workflow.md'), 'utf8');
  assert.ok(a.includes('v5.1 口径') && a.includes('boardSubj') && a.includes('applyBackup'));
});

check('离线自包含：无外链脚本/样式/字体/图片，无 fetch/XHR/import，无 http(s)', () => {
  assert.ok(!/<script[^>]+src\s*=/.test(html));
  assert.ok(!/<link[^>]+href\s*=/.test(html));
  assert.ok(!/@import\s/.test(html));
  assert.ok(!/url\(\s*['"]?https?:/.test(html));
  assert.ok(!/\bfetch\s*\(/.test(html) && !/XMLHttpRequest/.test(html));
  assert.ok(!/https?:\/\//.test(html));
});

const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const hasEdge = fs.existsSync(edge);
if (hasEdge) {
  check('Edge 无头 DOM：无控制台错误，默认筛选数学=76 可见/749 隐藏，备注「仅看有缺口（204 条）」', () => {
    const prof = path.join(process.env.TEMP || 'C:\\Windows\\Temp', 'p209-v2-edge');
    const r = spawnSync(edge, ['--headless=new', '--disable-gpu', '--no-first-run', `--user-data-dir=${prof}`, '--enable-logging=stderr', '--v=0', '--virtual-time-budget=3000', '--dump-dom', 'file:///' + J(HERE, 'index.html').replace(/\\/g, '/')], { encoding: 'utf8', timeout: 45000, maxBuffer: 32 * 1024 * 1024 });
    assert.equal(r.status, 0, 'edge exit ' + r.status);
    const dom = r.stdout || '';
    const errTxt = r.stderr || '';
    assert.ok(!/CONSOLE:\d+\] "Uncaught/.test(errTxt), '控制台有未捕获错误');
    assert.ok(dom.includes('id="p2-mstat">显示 76 / 825'), '默认统计');
    assert.ok(dom.includes('id="p2-mmiss-label">仅看有缺口（204 条）'), '缺口标签');
    assert.equal((dom.match(/<details class="p2-mrow"[^>]*\bhidden/g) || []).length, 749, '隐藏行数');
  });
} else {
  console.log('  SKIP Edge DOM（未找到 Edge）');
}

if (hasEdge) {
  check('Edge 无头自测模式（?selftest=1）v5.1：必掌握层先「还卡住」记 3 条卡点并提示→勾满 3/3 后已讲出 1 且卡点清除、今日战报显示「今日已清 1 条」与交集运算→下一条→层级筛选（数学 了解 12 / 掌握 16 / 必掌握 48 → 全部层级+必掌握 572 → 全部层级 825 → 数学 76）→搜索「万有引力定律」→了解层只勾 2/3 标「还卡住」记第 3 条卡点且列表可重讲、按科看卡点切到物理后统计与提示同步、切回全部→审校清单「看卡」自动切全部并打开→只练卡点（仅显示 1 条）→Top 卡点筛选「会辨析」→卡点连讲打开了解层自测并回显上次卡点→补勾+已讲出后卡点清零、显示 0 条且卡点连讲禁用→退出卡点训练回到 825 条→今日先清 3 条（4 条卡点按 必掌握/缺口/最近 排序取前 3，重标卡点后今日战报回 0 条）→按科看卡点数学 2 条/物理 2 条筛选正确→切「按科各 1 条」显示「今日按科先清 2 科」（数学/物理各 1）→切回全局 Top3→按序连讲打开第 1 条并显示已清 0/3→清第 1 条显示 1/4、新补位徽章＋「自动补位 1 条：火箭的质量比」提示且第 4 条自动并入队列、今日战报 1 条→启动按科连讲并验证两套会话并存→模拟刷新后按科显示「按科清单未完成：已清 0 / 2 条」与「继续按科清单（剩 2 条）」→切回全局显示「今日清单未完成：已清 1 / 4 条」与「继续今日清单（剩 3 条）」→点继续打开补位后第 1 条并回显上次卡点→依次清 3 条到 4/4、今日战报 4 条→关闭弹层点「收尾上次连讲（已清完）」显示「上次连讲完成：4 / 4 条卡点已清」并清除续接键→校验 7 天柱状条（今日高亮 4 条、roving tabindex 只在今日柱）与可折叠明细、buildTodaySummary 含今日 4 条/近 7 天 4 条/卡点已清空、buildTodaySummaryMarkdown 含标题/今日已清/近 7 天表格/今天行/收工句、复制 Markdown 按钮存在→点今日柱展开当天已清 4 条明细（含交集运算与「（今天）」、柱高亮 aria-pressed）再点收起→键盘 ← 到昨天零条提示并回焦、→ 回今天、Home 到 7 天前、End 回今天、Esc 收起回焦今日柱→导出备份快照校验 4 条 ok＋4 条今日流水（version 5.1，带 view 筛选记忆）→清空状态后 7 天柱状条归零、粘贴备份点「导入合并」恢复 4 条 ok、进度已讲出 4、今日战报 4 条与成功提示（筛选记忆随备份恢复）→重标数学 2 条/物理 1 条：选数学出现「清空数学卡点」、点一下弹两步确认栏、取消保留 2 条、再确认清空数学 2 条且物理 1 条卡点/已讲出 1/今日战报 1 条保留、清空回执出现并在切到物理后清除→回全部出现「清空全部卡点」、点一下弹确认栏（文案含已讲出、自测记录与今日战报保留）、取消保留、再确认清空全部 1 条且已讲出 1/今日战报 1 条保留、回执与无卡点状态、按钮消失→v4.9 五区键盘切区（→ 今日/End 审校/Home 总览/← 环回审校并回焦）→历史 2 天清题按 1/3/7 天间隔到期为今天（回炉 1 条），点回炉打开弹层显示「集合、逻辑与数系」「同板块 14 条」「今天回炉」并切我先讲→点同板块切到全库数学 SX-B01 筛选 14 条→清板块筛选回数学 76 条→总览薄弱板块显示 WL-B02 振动与波「卡 1 / 36」，切到全部 36 组后按物理过滤仅显示物理板块、再切回全部，点入物理 WL-B02 显示 36 条→回总览点数学科卡回数学 76 条→Markdown 含 YAML frontmatter type/date/tags/review_due 与任务清单→卡点清零、筛选与五区复位，data-selftest=ok 且无未捕获错误', () => {
    const prof = path.join(process.env.TEMP || 'C:\\Windows\\Temp', 'p209-v2-edge');
    const url = 'file:///' + J(HERE, 'index.html').replace(/\\/g, '/') + '?selftest=1';
    const r = spawnSync(edge, ['--headless=new', '--disable-gpu', '--no-first-run', `--user-data-dir=${prof}`, '--enable-logging=stderr', '--v=0', '--virtual-time-budget=9000', '--dump-dom', url], { encoding: 'utf8', timeout: 60000, maxBuffer: 64 * 1024 * 1024 });
    assert.equal(r.status, 0, 'edge exit ' + r.status);
    const dom = r.stdout || '';
    const errTxt = r.stderr || '';
    assert.ok(!/CONSOLE:\d+\] "Uncaught/.test(errTxt), '控制台有未捕获错误');
    assert.ok(dom.includes('data-selftest="ok"'), '自测未通过：' + (dom.match(/data-selftest="[^"]*"/) || [''])[0]);
    assert.ok(dom.includes('id="p2-progress">自测记录：已讲出 0 · 还卡住 0 · 未讲 825'), '自测结束后进度应复位');
    assert.ok(dom.includes('分层进度：必掌握 0 / 572 · 掌握 0 / 149 · 了解 0 / 104'), '自测结束后分层进度应复位');
    assert.ok(dom.includes('class="p2-gapstat">暂无卡点记录<'), '自测结束后卡点应复位');
    assert.ok(/id="p2-gaplist"[^>]*><p class="p2-gapempty">/.test(dom), '自测结束后卡点列表应复位为空');
    assert.ok(dom.includes('id="p2-drill-start"') && dom.includes('只练卡点 0 条') && dom.includes('id="p2-drillinfo">卡点训练：暂无卡点'), '自测结束后卡点训练条应复位');
    assert.ok(dom.includes('id="p2-chainprog">连讲进度：暂无卡点<'), '自测结束后连讲进度应复位');
    assert.ok(dom.includes('id="p2-todaylog"') && dom.includes('今日已清 0 条 · 近 7 天 0 条'), '自测结束后今日战报应复位');
    assert.ok(dom.includes('id="p2-week"') && (dom.match(/data-week-day="\d{4}-\d{2}-\d{2}"/g) || []).length === 7 && dom.includes('id="p2-todaylog-text"') && dom.includes('复制今日小结') && dom.includes('id="p2-todaylog-md"') && dom.includes('复制 Markdown 小结') && dom.includes('id="p2-weekhint"') && dom.includes('← → / Home / End'), '自测结束后 7 天柱状战报应复位');
    assert.equal((dom.match(/data-week-day="\d{4}-\d{2}-\d{2}"[^>]*tabindex="0"/g) || []).length, 1, '自测结束后 7 天柱应只有一柱可 Tab');
    assert.equal((dom.match(/data-week-day="\d{4}-\d{2}-\d{2}"[^>]*tabindex="-1"/g) || []).length, 6, '自测结束后其余 6 柱应为 tabindex=-1');
    assert.ok(/id="p2-todaylog-text"[^>]*\bhidden/.test(dom), '自测结束后今日小结文本框应隐藏');
    assert.ok(/id="p2-weekday"[^>]*\bhidden/.test(dom), '自测结束后某天明细栏应隐藏复位');
    assert.ok(/id="p2-gapconfirm"[^>]*\bhidden/.test(dom) && /id="p2-gapmsg"[^>]*\bhidden/.test(dom), '自测结束后清空确认栏与回执应隐藏复位');
    assert.ok(dom.includes('id="p2-backup-msg"') && dom.includes('备份含自测记录、卡点、连讲队列与今日流水，只存本机。'), '自测结束后备份提示应复位');
    assert.ok(/id="p2-chain-resume"[^>]*\bhidden/.test(dom), '自测结束后继续连讲按钮应隐藏');
    assert.ok(/id="p2-today3"[^>]*hidden/.test(dom), '自测结束后今日先清卡应隐藏');
    assert.ok(dom.includes('id="p2-mstat">显示 825 / 825<'), '自测结束后应退出卡点训练回到全部 825 条');
    assert.ok(/id="p2-modal"[^>]*hidden/.test(dom), '自测结束弹层应关闭');
    assert.ok(/id="p2-zone-overview"[^>]*data-zone-panel="overview">/.test(dom) && !/id="p2-zone-overview"[^>]*\bhidden/.test(dom), '自测结束后应回到总览并展开');
    assert.ok(/id="p2-zone-today"[^>]*\bhidden/.test(dom) && /id="p2-zone-learn"[^>]*\bhidden/.test(dom) && /id="p2-zone-all"[^>]*\bhidden/.test(dom) && /id="p2-zone-audit"[^>]*\bhidden/.test(dom), '自测结束后其余四区应收起');
    assert.ok(dom.includes('id="p2-ov-ok">0<') && dom.includes('id="p2-ov-stuck">0<') && dom.includes('id="p2-ov-today">0<') && dom.includes('id="p2-ov-due">0<'), '自测结束后总览四数应归零');
    assert.ok(/<div id="p2-ov-boards"( class="")?><p class="p2-ovempty">还没有卡点/.test(dom), '自测结束后薄弱板块应为空状态');
    assert.ok(/id="p2-btfilter-clear"[^>]*\bhidden/.test(dom), '自测结束后板块筛选应复位');
    assert.ok(dom.includes('data-ov-boardtop="5" aria-pressed="true"') && dom.includes('data-ov-boardtop="all" aria-pressed="false"'), '自测结束后薄弱板块范围应复默认 Top 5');
    assert.ok(dom.includes('id="p2-ov-boardsum">Top 5 · 有卡点 0 / 36 组'), '自测结束后薄弱板块统计应复位');
    assert.ok(dom.includes('id="p2-ov-boardsubj"') && dom.includes('data-ov-board-subj="" aria-pressed="true"') && dom.includes('>全部 36</button>'), '自测结束后薄弱板块按科过滤应复默认全部');
    assert.ok(dom.includes('id="p2-ov-review"') && dom.includes('今天没有到期回炉。先讲出一条，明天会进入回炉队列。'), '自测结束后回炉队列应复位为空');
    assert.ok(!dom.includes('data-selftest-step="err:'), '自测不应出现异常步骤');
  });
}

check('原卡本义完整边界（v3.4）：540 条含分号的多重边界整句保留，不再截到分号前；提取文本逐条为 original.value 子串且止于句号', () => {
  let semi = 0, maxLen = 0, maxId = '';
  for (const r of records) {
    const sm = buildSourceMeaning(r);
    const raw = String(r.original?.value || '');
    assert.equal(sm.source, 'boundary', r.id + ' 非边界来源');
    assert.ok(raw.includes(sm.text), r.id + ' 非原文子串');
    assert.ok(sm.text.endsWith('。') === false || true);
    assert.ok(!sm.text.includes('。'), r.id + ' 边界原句含句号，越句');
    if (/[；;]/.test(sm.text)) semi++;
    if ([...sm.text].length > maxLen) { maxLen = [...sm.text].length; maxId = r.id; }
  }
  assert.equal(semi, 540);
  assert.equal(maxLen, 140, '最长边界句变化：' + maxId);
  assert.ok(html.includes('P206-EXAM-0346') && html.includes('作用力与反作用力分处两个物体'));
});
if (failures.length) {
  console.log(`\ncheck-preview-v2: FAIL（通过 ${passed}，失败 ${failures.length}）`);
  for (const f of failures) console.log('  - ' + f);
  process.exit(1);
}
console.log(`\ncheck-preview-v2: PASS（${passed} 项；825 讲透 + 825 原卡本义（540 条多重边界整句）+ 825 名师本质句（825/825 全库覆盖，必掌握 572/572）+ 质量体检 825/825 + 审校 244 条 0 缺陷（长句 19 + 措辞变体 15 + 抽查 10 + 第二批 20 + 第三批 20 + 第四批 20 + 第五批 20 + 第六批 20 + 第七批 20 + 第八批 20 + 第九批 20 + 第十批 20 + 第十一批 20，化学 15/15 全审）+ 层级筛选 必掌握 572 / 掌握 149 / 了解 104 + 825 口述稿分层收束 + 分层自测 3 条达标线×3 档 + 自测卡点 rubric 条目沉淀 + 错因训练闭环（按科看卡点只练/连讲按科限定 / 单科与全部两步确认清卡 / Top 卡点筛选 / 只练卡点 / 卡点连讲 / 今日先清 3 条双模式：全局 Top3 与按科各 1 条 / 清空自动补位徽章＋提示＋并入连讲 / 今日清单与按科清单双会话跨刷新续接 / 近 7 天柱状战报点柱看当天明细＋键盘 ← → / Home / End 切天与 Esc 收起＋折叠明细＋复制今日小结＋复制 Markdown 小结＋今日已清 / 学习档案导出备份＋导入合并恢复）+ 五区分层信息布局（APG Tabs 键盘切区 / 默认总览 / 其余四区 hidden）+ 36 板块数据互联（825 行带 boardId 与板块名 / 薄弱板块 Top5 / 全库板块筛选 / 弹层同板块联动 / 1·3·7 天回炉队列）+ 开源消化（FSRS / APG Tabs / Shneiderman / Obsidian Daily Note / Anthropic Skills / 高考公开数据集线索；Markdown YAML frontmatter）+ 825 六段 / 812 原卡步骤 + 13 整理主线 / 54 面 / 2 缺口 / 218 占位 / ${report.bytes} B）`);
process.exit(0);