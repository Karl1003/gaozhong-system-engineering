import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pack = path.resolve(__dirname, '..');
const root = path.resolve(pack, '../../../../../../../');
const dataPath = path.join(pack, 'data', '课标2025对2020变化清单-v1.json');
const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
const checks = [];
const ok = (name, cond, extra = '') => { checks.push({ name, pass: !!cond, extra }); if (!cond) console.error('FAIL', name, extra); };
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const readTxt = (rel) => fs.readFileSync(path.join(root, rel), 'utf8').replace(/\r\n?/g, '\n');
const compact = (s) => s.replace(/\s+/g, '');

ok('schema', data.schema === 'p209/curriculum-2025-vs-2020-diff/v1');
ok('version', data.version === 'v1.0');
ok('notExamPolicy', data.scope.notExamPolicy === true);
ok('subjects6', Array.isArray(data.subjects) && data.subjects.length === 6);
ok('codes', data.subjects.map((s) => s.code).join(',') === 'YW,SX,YY,WL,HX,SW');

const expectLevel = { 语文: '5→3', 数学: '3→3', 英语: '3→3', 物理: '5→3', 化学: '4→4', 生物: '4→3' };
const expectPage = { 语文: [66, 66], 数学: [188, 171], 英语: [220, 178], 物理: [98, 74], 化学: [113, 108], 生物: [97, 94] };
const expectAi = { 语文: [0, 1], 数学: [2, 7], 英语: [1, 2], 物理: [0, 11], 化学: [0, 7], 生物: [0, 5] };
const oldExamTitle = {
  语文: '（二）学业水平考试与高考命题建议',
  数学: '（二）学业水平考试与高考命题建议',
  英语: '（三）学业水平考试与高考命题建议',
  物理: '（二）学业水平考试与命题建议',
  化学: '（二）学业水平考试命题建议',
  生物: '（二）学业水平考试与命题建议'
};

for (const s of data.subjects) {
  const n = s.subject;
  ok(`${n}:levelCount`, data.crossSubject.levelCount2020to2025[n] === expectLevel[n]);
  ok(`${n}:files`, Object.values(s.files).every((rel) => fs.existsSync(path.join(root, rel))));
  ok(`${n}:sha2020`, sha256(path.join(root, s.files.pdf2020)) === s.stats.sha2020);
  ok(`${n}:sha2025`, sha256(path.join(root, s.files.pdf2025)) === s.stats.sha2025);
  ok(`${n}:pages`, s.stats.pages2020 === expectPage[n][0] && s.stats.pages2025 === expectPage[n][1], JSON.stringify([s.stats.pages2020, s.stats.pages2025]));

  const t20 = readTxt(s.files.txt2020);
  const t25 = readTxt(s.files.txt2025);
  ok(`${n}:chars`, [...t20].length === s.stats.chars2020 && [...t25].length === s.stats.chars2025, `${[...t20].length}/${s.stats.chars2020} ${[...t25].length}/${s.stats.chars2025}`);
  ok(`${n}:ai`, s.aiMentions['2020'] === expectAi[n][0] && s.aiMentions['2025'] === expectAi[n][1], JSON.stringify(s.aiMentions));
  ok(`${n}:aiRecompute`, compact(t20).split('人工智能').length - 1 === s.aiMentions['2020'] && compact(t25).split('人工智能').length - 1 === s.aiMentions['2025']);
  ok(`${n}:digitization`, compact(t20).split('数字化').length - 1 === s.digitizationMentions['2020'] && compact(t25).split('数字化').length - 1 === s.digitizationMentions['2025']);
  ok(`${n}:examSection2025`, compact(t25).includes(s.examSection2025), s.examSection2025);
  ok(`${n}:oldExamTitle2020`, compact(t20).includes(oldExamTitle[n]), oldExamTitle[n]);
  ok(`${n}:renamed`, s.renamed.length >= 1 && s.renamed.every((r) => compact(t25).includes(r.after)));
  ok(`${n}:chapters`, s.beforeChapters.length === 6 && s.afterChapters.length === 7);
}

ok('yw:2020five', compact(readTxt(data.subjects[0].files.txt2020)).includes('五个级别'));
ok('yw:2025noLevel4or5', !compact(readTxt(data.subjects[0].files.txt2025)).includes('水平四') && !compact(readTxt(data.subjects[0].files.txt2025)).includes('水平五'));
ok('sx:2025three', compact(readTxt(data.subjects[1].files.txt2025)).includes('数学学业质量分三个水平呈现'));
ok('yy:2025three', compact(readTxt(data.subjects[2].files.txt2025)).includes('高中英语学业质量设置三个水平'));
ok('wl:2020five', compact(readTxt(data.subjects[3].files.txt2020)).includes('分五级水平'));
ok('wl:2025three', compact(readTxt(data.subjects[3].files.txt2025)).includes('划分为3级水平'));
ok('hx:2025four', compact(readTxt(data.subjects[4].files.txt2025)).includes('划分为4级水平'));
ok('sw:2025three', compact(readTxt(data.subjects[5].files.txt2025)).includes('分为由低到高的3级水平'));

const yingyu25 = compact(readTxt(data.subjects[2].files.txt2025));
const yingyu20 = compact(readTxt(data.subjects[2].files.txt2020));
ok('yy:vocab2025', yingyu25.includes('共收录3100个单词') && yingyu25.includes('1600个单词'));
ok('yy:vocab2020', yingyu20.includes('共收3000个单词') && yingyu20.includes('1500个单词'));
ok('yy:vocabObject', data.subjects[2].vocabulary.after.appendixTotal === 3100 && data.subjects[2].vocabulary.before.appendixTotal === 3000);

const hx25 = readTxt(data.subjects[4].files.txt2025);
ok('hx:genAi', data.subjects[4].genAiMentions['2025'] === 4 && compact(hx25).split('生成式人工智能').length - 1 === 4);
ok('hx:fourAspects', compact(hx25).includes('物质结构与性质、化学反应规律、化学实验探究、物质转化与应用'));
ok('wl:experiments', data.subjects[3].experiments.compulsory === 12 && data.subjects[3].experiments.total === 21);
ok('hx:experiments', data.subjects[4].experiments.compulsory === 9 && data.subjects[4].experiments.total === 18);

const idx = JSON.parse(fs.readFileSync(path.join(root, data.sources['2025'].indexFile), 'utf8'));
const idxRoot = idx.subjects || idx.subjects2025 || idx.list || idx.items || idx;
const idxStr = JSON.stringify(idx);
ok('idx:2025hasAllSha', data.subjects.every((s) => idxStr.includes(s.stats.sha2025)), 'index SHA match');
ok('idx:notArrayEmpty', idx && typeof idx === 'object');

ok('gaps', Array.isArray(data.gaps) && data.gaps.length >= 4);
ok('readme', fs.existsSync(path.join(pack, 'README.md')) && fs.readFileSync(path.join(pack, 'README.md'), 'utf8').includes('结论'));
ok('mainJsonWritable', fs.existsSync(dataPath));

const failed = checks.filter((c) => !c.pass);
if (failed.length) {
  console.error(`CURRICULUM_DIFF_VERIFY_FAIL failed=${failed.length}/${checks.length}`);
  process.exit(1);
}
console.log(`CURRICULUM_DIFF_VERIFY_PASS checks=${checks.length} subjects=6`);
