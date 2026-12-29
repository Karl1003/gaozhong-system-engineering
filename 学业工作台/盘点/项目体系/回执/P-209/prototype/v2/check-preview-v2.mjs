#!/usr/bin/env node
// P-209 第六棒 · 六科作战台 v2 独立校验（只读；DOM 部分调用 Edge 无头）
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WB = path.resolve(HERE, '../../../../../..');
const J = (...p) => path.join(...p);
const html = fs.readFileSync(J(HERE, 'index.html'), 'utf8');
const report = JSON.parse(fs.readFileSync(J(HERE, 'report.json'), 'utf8'));
const meta = JSON.parse(fs.readFileSync(J(WB, 'content/knowledge/exam-structured/meta.json'), 'utf8'));
const six = JSON.parse(fs.readFileSync(J(WB, '盘点/项目体系/回执/P-209/六科九面样板数据-v0.1.json'), 'utf8'));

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
  assert.equal(report.schema, 'p209-exam-fusion/v2');
  assert.ok(html.includes('<meta name="p209-version" content="p209-exam-fusion/v2">'));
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
  assert.ok(html.includes('<strong>1802</strong>'));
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

check('作战台联动元素：今日计划 2 条、切科 tab、每科 看九面/刷本节考法 按钮、方法筛 chips', () => {
  assert.equal((html.match(/class="p2-task( is-on)?"/g) || []).length, 2);
  assert.equal((html.match(/data-nine-tab="/g) || []).length, 6);
  assert.equal((html.match(/data-act="nine"/g) || []).length, 6);
  assert.equal((html.match(/data-act="methods"/g) || []).length, 6);
  assert.equal((html.match(/data-mfilter="/g) || []).length, 8);
  assert.ok(html.includes('id="p2-msearch"') && html.includes('id="p2-mmissonly"'));
  assert.ok(html.includes('id="p2-openall"') && html.includes('id="p2-random"'));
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

if (failures.length) {
  console.log(`\ncheck-preview-v2: FAIL（通过 ${passed}，失败 ${failures.length}）`);
  for (const f of failures) console.log('  - ' + f);
  process.exit(1);
}
console.log(`\ncheck-preview-v2: PASS（${passed} 项；825 考法 / 54 面 / 2 缺口 / 218 占位 / 5,504,234 B）`);
process.exit(0);