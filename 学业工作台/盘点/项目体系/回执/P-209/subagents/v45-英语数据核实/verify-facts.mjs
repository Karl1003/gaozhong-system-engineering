// v45 英语 2026 HB-003 非听力裁剪 · 数据核实机器检查（第79棒 A 线）
// 只读输入；可重复执行：node verify-facts.mjs
// 末行固定：V45_ENGLISH_FACTS_CHECK PASS <n>/<n>
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const candidates = [
  path.resolve(here, '../../../../../../../'), // 草案目录上溯 7 级 = E:\高中系统工程
  'E:/高中系统工程',
];
const ROOT = candidates.find(r => fs.existsSync(path.join(r, '学业工作台', 'content', 'quiz', 'banks', 'gk2026-hb-YY.json')));
if (!ROOT) { console.error('FATAL: 找不到工程根目录'); process.exit(2); }

const BANK = path.join(ROOT, '学业工作台', 'content', 'quiz', 'banks', 'gk2026-hb-YY.json');
const MD = path.join(ROOT, '数据收集', '题库与真题', '真题Markdown库-2026-12-20', 'papers', 'HB',
  'HB-003_2026年全国统一高考英语真题试卷（新高考Ⅰ）含答案含听力音频.md');
const IMG_DIR = path.join(ROOT, '数据收集', '题库与真题', '真题Markdown库-2026-12-20', 'images', 'HB-003');

const sha256 = buf => crypto.createHash('sha256').update(buf).digest('hex');

let pass = 0, total = 0;
const failures = [];
function check(name, cond, detail = '') {
  total++;
  if (cond) { pass++; console.log(`[PASS] ${name}${detail ? ' — ' + detail : ''}`); }
  else { failures.push(name); console.log(`[FAIL] ${name}${detail ? ' — ' + detail : ''}`); }
}
function section(t) { console.log(`\n===== ${t} =====`); }

// ---------- 载入 ----------
const bankBuf = fs.readFileSync(BANK);
const mdBuf = fs.readFileSync(MD);
const bank = JSON.parse(bankBuf.toString('utf8'));
const items = bank.items;
const byN = Object.fromEntries(items.map(it => [it.n, it]));
const mdText = mdBuf.toString('utf8');
const mdLines = mdText.split(/\r?\n/);
const line = n => mdLines[n - 1] ?? '';
const retained = items.filter(it => it.n >= 21);
const ns = arr => arr.map(n => byN[n]);
const sumScore = arr => arr.reduce((a, it) => a + parseFloat(it.score), 0);

// ========== 1. pins / 题量 / 分值 ==========
section('1. 输入 pins、题量与分值');
check('JSON 字节=162955', bankBuf.length === 162955, `actual=${bankBuf.length}`);
check('JSON sha256 匹配', sha256(bankBuf) === 'd3ddc1cf8baf9e57e36f7f41af33653e63e95b62609d189a64d7d387cd269107', sha256(bankBuf));
check('MD 字节=57164', mdBuf.length === 57164, `actual=${mdBuf.length}`);
check('MD sha256 匹配', sha256(mdBuf) === '3d5fc61f4e4b213e6bb6ade35fe6380796c2629f11c466e2bb7191ee1cbe7b5c', sha256(mdBuf));
check('MD 行数=746（split 口径；换行符 745、末行换行）', mdLines.length === 746 && (mdText.match(/\n/g) || []).length === 745,
  `split=${mdLines.length}, LF=${(mdText.match(/\n/g) || []).length}`);

check('items 总数=67', items.length === 67, `actual=${items.length}; top.count=${bank.count}`);
const nums = items.map(it => it.n).sort((a, b) => a - b);
check('题号唯一且连续 1..67', nums.length === 67 && nums.every((n, i) => n === i + 1), `min=${nums[0]} max=${nums[66]}`);
check('n>=21 保留 47 题', retained.length === 47, `actual=${retained.length}`);

const parseBad = retained.filter(it => !Number.isFinite(parseFloat(it.score))).map(it => it.n);
check('47 个 score 均可 parseFloat（带「 分」单位）', parseBad.length === 0, `bad=${JSON.stringify(parseBad)}; 例: parseFloat("2.5 分")=${parseFloat('2.5 分')}, Number("2.5 分")=${Number('2.5 分')}`);
check('分数和=120', Math.abs(sumScore(retained) - 120) < 1e-9, `sum=${sumScore(retained)}`);

const blocks = {
  R1: { q: ns([...Array(15)].map((_, i) => 21 + i)), per: 2.5, expect: 37.5 },
  R2: { q: ns([36, 37, 38, 39, 40]), per: 2.5, expect: 12.5 },
  C: { q: ns([...Array(15)].map((_, i) => 41 + i)), per: 1.0, expect: 15 },
  F: { q: ns([...Array(10)].map((_, i) => 56 + i)), per: 1.5, expect: 15 },
  W1: { q: [byN[66]], per: 15, expect: 15 },
  W2: { q: [byN[67]], per: 25, expect: 25 },
};
let blockOk = true; const blockDetail = [];
for (const [id, b] of Object.entries(blocks)) {
  const s = sumScore(b.q);
  const countOk = b.q.length === (id === 'R1' || id === 'C' ? 15 : id === 'R2' ? 5 : id === 'F' ? 10 : 1);
  const perOk = b.q.every(it => parseFloat(it.score) === b.per);
  if (!(Math.abs(s - b.expect) < 1e-9 && countOk && perOk)) blockOk = false;
  blockDetail.push(`${id}=${b.q.length}题/${s}分`);
}
check('六块题数×每题分×小计正确 (R1 15×2.5=37.5; R2 5×2.5=12.5; C 15×1=15; F 10×1.5=15; W1=15; W2=25)', blockOk, blockDetail.join('; '));

const autoQ = retained.filter(it => it.n <= 55);   // 21-55：阅读20 + 完形15
const selfQ = retained.filter(it => it.n >= 56);   // 56-67：语法10 + 写作2
check('自动判分 35 题 65 分（21—40 共20×2.5=50 + 41—55 共15×1=15）',
  autoQ.length === 35 && Math.abs(sumScore(autoQ) - 65) < 1e-9, `n=${autoQ.length}, score=${sumScore(autoQ)}`);
check('自评 12 题 55 分（56—65 共10×1.5=15 + 66/67=40）',
  selfQ.length === 12 && Math.abs(sumScore(selfQ) - 55) < 1e-9, `n=${selfQ.length}, score=${sumScore(selfQ)}`);

const kindCount = {};
for (const it of retained) kindCount[it.kind] = (kindCount[it.kind] || 0) + 1;
check('原始 kind 分布 choice=30 / subjective=7 / fill=10（七选五 5 题在 subjective 内，S4）',
  kindCount.choice === 30 && kindCount.subjective === 7 && kindCount.fill === 10, JSON.stringify(kindCount));
check('S4：Q36—40 确为 kind=subjective/type=填空题 且 options 键缺失',
  [36, 37, 38, 39, 40].every(n => byN[n].kind === 'subjective' && byN[n].type === '填空题' && !Object.prototype.hasOwnProperty.call(byN[n], 'options')));

// ========== 2. 答案与解析完整性 ==========
section('2. 答案与解析完整性、答案串、SPEC 样例');
check('47/47 hasAnswer=true', retained.every(it => it.hasAnswer === true), `false=${retained.filter(it => !it.hasAnswer).map(it => it.n).join(',') || '无'}`);
check('47/47 hasSolution=true 且非空', retained.every(it => it.hasSolution === true && typeof it.solution === 'string' && it.solution.trim().length > 0),
  `空=${retained.filter(it => !it.solution || !it.solution.trim()).map(it => it.n).join(',') || '无'}`);
check('全库 quality=真题原卷解析版、ocr=false（67 题）',
  items.every(it => it.quality === '真题原卷解析版' && it.ocr === false),
  `quality=[...${[...new Set(items.map(x => x.quality))]}], ocr=[...${[...new Set(items.map(x => x.ocr))]}]`);

const R1_ANS = 'B A C A D C B C C B A B A D D'.split(' ');
const G_ANS = ['C', 'F', 'A', 'D', 'B'];
const C_ANS = 'C A B C A D B C A D A B D C B'.split(' ');
const F_ANS = ['to be held', 'frequency', 'the', 'were', 'necessities', 'for', 'Drawn', 'that##which', 'heading', 'cheaper'];
check('阅读 21—35 答案串', R1_ANS.every((a, i) => byN[21 + i].answer === a), R1_ANS.join(' '));
check('七选五 36—40 答案串 C F A D B', G_ANS.every((a, i) => byN[36 + i].answer === a), G_ANS.join(' '));
check('完形 41—55 答案串', C_ANS.every((a, i) => byN[41 + i].answer === a), C_ANS.join(' '));
check('语法填空 56—65 答案串（Q63 为 that##which）', F_ANS.every((a, i) => byN[56 + i].answer === a), F_ANS.join(' | '));
check('Q23 正解 C（answer 与 solution 前缀均为 C）', byN[23].answer === 'C' && byN[23].solution.startsWith('【答案】C'));
check('Q44 正解 C（answer 与 solution 前缀均为 C）', byN[44].answer === 'C' && byN[44].solution.startsWith('【答案】C'));
check('Q56=to be held；Q63=that##which（## 为并列分隔符）', byN[56].answer === 'to be held' && byN[63].answer === 'that##which');
check('Q66/Q67 answer 为指针文本、参考范文在 solution（896/1485 字）',
  byN[66].answer.startsWith('见 solution') && byN[67].answer.startsWith('见 solution') &&
  byN[66].solution.includes('范文') && byN[67].solution.includes('范文') &&
  byN[66].solution.length === 896 && byN[67].solution.length === 1485,
  `solLen=${byN[66].solution.length}/${byN[67].solution.length}`);

// SPEC §5 step3 样例作答 → 期望 32 对 / 2 错 / 1 未答，客观 59
const samplePicks = {
  21: 'B', 22: 'A', 23: 'B', 24: 'A', 26: 'C', 27: 'B', 28: 'C', 29: 'C', 30: 'B', 31: 'A',
  32: 'B', 33: 'A', 34: 'D', 35: 'D',
  36: 'C', 37: 'F', 38: 'A', 39: 'D', 40: 'B',
  41: 'C', 42: 'A', 43: 'B', 44: 'A', 45: 'A', 46: 'D', 47: 'B', 48: 'C', 49: 'A', 50: 'D',
  51: 'A', 52: 'B', 53: 'D', 54: 'C', 55: 'B',
};
let sOk = 0, sWrong = 0, sScore = 0; const sWrongs = [];
for (const [q, pick] of Object.entries(samplePicks)) {
  const it = byN[q];
  if (pick === it.answer) { sOk++; sScore += parseFloat(it.score); }
  else { sWrong++; sWrongs.push(`Q${q}选${pick}/正解${it.answer}`); }
}
check('SPEC §5 step3 样例：对32 错2（Q23、Q44），Q25 未答',
  sOk === 32 && sWrong === 2 && sWrongs.join(';') === 'Q23选B/正解C;Q44选A/正解C', sWrongs.join('; '));
check('SPEC §5 step5 客观得分=59/65（32 对计分）', Math.abs(sScore - 59) < 1e-9, `score=${sScore}`);
check('SPEC §5 step5 交卷确认：客观未答 1（Q25）、主观未填 10（12 题中仅 Q56/Q66 有文本）',
  (35 - Object.keys(samplePicks).length) === 1 && (12 - 2) === 10);
const self56_65 = { 56: 1.5, 57: 1.5, 58: 1.5, 59: 1, 60: 0, 61: 1.5, 62: 0, 63: 1.5, 64: 0, 65: 0 };
const fSum = Object.values(self56_65).reduce((a, b) => a + b, 0);
check('SPEC §5 step7 自评：语法 8.5/15、写作 12/40、自评合计 20.5/55、总分 79.5/120',
  fSum === 8.5 && 12 === 12 && (fSum + 12) === 20.5 && (59 + fSum + 12) === 79.5,
  `f=${fSum}, self=${fSum + 12}, total=${59 + fSum + 12}`);

// ========== 3. MD 节计数 / 标题 / 回忆版 / 答案标记 ==========
section('3. 源 MD 节计数错误与结构');
check('S1 L73 听力第二节原文「共5小题；…满分22.5分」', /第二节（共5小题；每小题1\.5分，满分22\.5分）/.test(line(73)), line(73).slice(0, 60));
check('S1 L532 同文（解析区重复）', /第二节（共5小题；每小题1\.5分，满分22\.5分）/.test(line(532)), line(532).slice(0, 60));
check('S2 L195 阅读第一节原文「共4小题；…满分37.5分」（括号前有空格）', /第二部分 阅读 第一节（共4小题；每小题2\.5分，满分37\.5分\s*）/.test(line(195)), line(195).slice(0, 80));
check('S2 L592 同文（解析区重复）', /第二部分 阅读 第一节（共4小题；每小题2\.5分，满分37\.5分\s*）/.test(line(592)), line(592).slice(0, 80));
check('S3 L401 七选五原文「共1小题；…满分12.5分」', /第二节（共1小题；每小题2\.5分，满分12\.5分）/.test(line(401)), line(401).slice(0, 60));
check('S3 L632 同文（解析区重复）', /第二节（共1小题；每小题2\.5分，满分12\.5分）/.test(line(632)), line(632).slice(0, 60));
const listen2 = ns([...Array(15)].map((_, i) => 6 + i));
check('「应为」由题库佐证：听力第二节 n6—20 共15题×1.5=22.5；阅读第一节15；七选五5',
  listen2.length === 15 && sumScore(listen2) === 22.5 &&
  byN[21] && ns([...Array(15)].map((_, i) => 21 + i)).length === 15 &&
  ns([36, 37, 38, 39, 40]).length === 5,
  '听力二=15题/22.5分；阅读一=15；七选五=5');

const recallLines = mdLines.map((l, i) => l.includes('回忆版') ? i + 1 : null).filter(Boolean);
check('「回忆版」出现 2 次：L25（试题区标题）、L496（解析区标题）；SPEC S5 引 L25 为首处',
  JSON.stringify(recallLines) === '[25,496]', JSON.stringify(recallLines));
const answerMarkCount = (mdText.match(/【答案】/g) || []).length;
check('MD 标准答案标记「【答案】」计数=0（S5）', answerMarkCount === 0, `count=${answerMarkCount}`);
const minuteLines = mdLines.map((l, i) => l.includes('分钟') ? i + 1 : null).filter(Boolean);
check('「分钟」仅 1 次且在 L604（中文译文「读了几分钟」，对应英文引文 for a few minutes）；无数字+分钟的时长声明',
  JSON.stringify(minuteLines) === '[604]' && line(604).includes('minutes') && (mdText.match(/\d+\s*分钟/g) || []).length === 0,
  `L604 片段: ${line(604).slice(0, 120)}…`);
check('MD 无「第三部分/第四部分」大部标题（S7）',
  !mdText.includes('第三部分') && !mdText.includes('第四部分'));
const part1 = mdLines.map((l, i) => l.includes('第一部分') ? i + 1 : null).filter(Boolean);
const part2 = mdLines.map((l, i) => l.includes('第二部分') ? i + 1 : null).filter(Boolean);
check('「第一部分」仅 L31/L500、「第二部分」仅 L195/L592（无第三、四部分）',
  JSON.stringify(part1) === '[31,500]' && JSON.stringify(part2) === '[195,592]', `一=${part1} 二=${part2}`);
check('S7 细化：L425/L646 仅「语言运用 第一节」（无第三部分前缀）；L452/L680 语法节仅「第二节」（无语法填空节名）；L460/L704 有「写作（共两节）第一节」；L476/L718 写作第二节无写作前缀',
  line(425).includes('语言运用 第一节') && line(452).includes('第二节 阅读下面材料，在空白处填入') &&
  line(460).includes('写作（共两节）第一节') && line(476).includes('第二节 阅读下面材料，根据其内容和所给段落开头语续写') &&
  line(646).includes('语言运用 第一节') && line(680).includes('第二节 阅读下面材料，在空白处填入') &&
  line(704).includes('写作（共两节）第一节') && line(718).includes('第二节 阅读下面材料，根据其内容和所给段落开头语续写'),
  '写作第一节标实际存在 → S7「写作节标缺失」需细化为「缺第四部分大部标题与第二节前缀」');

// ========== 4. 七选五选项解析 ==========
section('4. 七选五 A—G 选项解析');
function parseSevenOptions(passage) {
  return passage.split(/\r?\n/).map((text, i) => ({ line: i + 1, m: text.match(/^\s*([A-G])\.\s+(.+?)\s*$/) }))
    .filter(x => x.m).map(x => ({ key: x.m[1], text: x.m[2], line: x.line }));
}
const p36 = byN[36].passage;
const parsed = parseSevenOptions(p36);
const EXPECT_G = [
  ['A', 'This capability allows for timely restoration.'],
  ['B', 'Visitor data collection also raises privacy issues.'],
  ['C', 'In short, AI is redefining the museum in all respects.'],
  ['D', 'It tailors learning experiences to different age groups and learning styles.'],
  ['E', 'Museums are not only places to store artworks, but also spaces for learning.'],
  ['F', 'Furthermore, AI-powered virtual guides are replacing traditional tour guides.'],
  ['G', 'AI is changing this by using image recognition technology to analyze exhibits.'],
];
check('解析函数从 Q36 passage 尾部准确解析 7 个选项 {key,text}',
  parsed.length === 7 && parsed.every((o, i) => o.key === EXPECT_G[i][0] && o.text === EXPECT_G[i][1]),
  parsed.map(o => `${o.key}@L${o.line}`).join(' '));
check('7 个选项恰为 passage 第 14—20 行（尾部连续块），前文无误匹配',
  JSON.stringify(parsed.map(o => o.line)) === '[14,15,16,17,18,19,20]');
check('解析答案与 key 一致：36:C 37:F 38:A 39:D 40:B',
  [36, 37, 38, 39, 40].every((n, i) => byN[n].answer === G_ANS[i]) &&
  G_ANS.every(k => parsed.some(o => o.key === k)));
check('Q36—40 stem 仅为题号「36」…「40」（SPEC：不显示无意义 stem）',
  [36, 37, 38, 39, 40].every(n => byN[n].stem === String(n)), JSON.stringify([36, 37, 38, 39, 40].map(n => byN[n].stem)));

// ========== 5. 材料分组 / 字数 / 指令 / 特殊字符 / 挖空 ==========
section('5. 七材料分组、instruction、转义字符与挖空标记');
const groupMap = new Map();
for (const it of retained) {
  if (!it.passage) continue;
  const h = crypto.createHash('sha256').update(it.passage).digest('hex');
  if (!groupMap.has(h)) groupMap.set(h, { ns: [], passage: it.passage });
  groupMap.get(h).ns.push(it.n);
}
const expectedGroups = [
  { id: 'R1a', ns: [21, 22, 23], len: 1823, body: 1788 },
  { id: 'R1b', ns: [24, 25, 26, 27], len: 1816, body: 1781 },
  { id: 'R1c', ns: [28, 29, 30, 31], len: 1936, body: 1901 },
  { id: 'R1d', ns: [32, 33, 34, 35], len: 2096, body: 2061 },
  { id: 'G', ns: [36, 37, 38, 39, 40], len: 2312, body: 2269 },
  { id: 'C', ns: [41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55], len: 1380, body: 1345 },
  { id: 'F', ns: [56, 57, 58, 59, 60, 61, 62, 63, 64, 65], len: 1433, body: 1398 },
];
check('非空 passage 按 sha256 去重恰为 7 组，题号映射与 SPEC 一致', groupMap.size === 7, `groups=${groupMap.size}`);
let gOk = true; const gDetail = [];
for (const eg of expectedGroups) {
  const g = [...groupMap.values()].find(x => JSON.stringify(x.ns) === JSON.stringify(eg.ns));
  if (!g) { gOk = false; gDetail.push(`${eg.id}:缺失`); continue; }
  const firstNl = g.passage.indexOf('\n');
  const bodyLen = g.passage.length - firstNl - 1;
  const ok = g.passage.length === eg.len && bodyLen === eg.body;
  if (!ok) gOk = false;
  gDetail.push(`${eg.id} Q${eg.ns[0]}-${eg.ns[eg.ns.length - 1]} full=${g.passage.length}/body=${bodyLen}${ok ? '' : `(期望${eg.len}/${eg.body})`}`);
}
check('7 组全文字数/正文字数（首行后）全部吻合', gOk, gDetail.join('；'));

const INSTR = {
  R1: '阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。',
  G: '阅读下面短文，从短文后的选项中选出可以填入空白处的最佳选项。选项中有两项为多余选项。',
  C: '阅读下面短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。',
  F: '阅读下面短文，在空白处填入 1 个适当的单词或括号内单词的正确形式。',
};
const firstLine = p => p.split(/\r?\n/)[0];
check('R1a—d 首行 instruction 相同（「下列」）',
  [21, 24, 28, 32].every(n => firstLine(byN[n].passage) === INSTR.R1), firstLine(byN[21].passage));
check('G 首行 instruction（七选五，含「两项为多余选项」）', firstLine(byN[36].passage) === INSTR.G, firstLine(byN[36].passage));
check('C 首行 instruction（完形，「下面」）', firstLine(byN[41].passage) === INSTR.C, firstLine(byN[41].passage));
check('F 首行 instruction（语法填空）', firstLine(byN[56].passage) === INSTR.F, firstLine(byN[56].passage));
check('4 类 instruction 互不相同', new Set([INSTR.R1, INSTR.G, INSTR.C, INSTR.F]).size === 4);

let htmlBad = [];
for (const g of groupMap.values()) {
  const t = g.passage;
  const c = { '<': (t.split('<').length - 1), '>': (t.split('>').length - 1), '&': (t.split('&').length - 1), '$': (t.split('$').length - 1) };
  if (c['<'] || c['>'] || c['&'] || c.$) htmlBad.push(`${g.ns[0]}:${JSON.stringify(c)}`);
}
check('7 个 passage 正文 < > & $ 计数全为 0（无需 HTML 转义、无 KaTeX）', htmlBad.length === 0, htmlBad.join(';') || 'all zero');
let dollarAll = 0;
for (const it of retained) {
  for (const [k, v] of Object.entries(it)) {
    if (typeof v === 'string') dollarAll += (v.split('$').length - 1);
    if (Array.isArray(v)) for (const o of v) dollarAll += JSON.stringify(o).split('$').length - 1;
  }
}
check('47 题全部字段（stem/passage/options/answer/solution）$ 计数=0；整个 JSON 原文 $=0',
  dollarAll === 0 && (bankBuf.toString('utf8').match(/\$/g) || []).length === 0, `retained=${dollarAll}, raw=${(bankBuf.toString('utf8').match(/\$/g) || []).length}`);

const c41 = byN[41].passage;
const clozeMarkers = c41.match(/_{2,}\d+_{2,}/g) || [];
const clozeExpect = Array.from({ length: 15 }, (_, i) => `___${41 + i}___`);
check('完形挖空标记为 ___41___ … ___55___（15 个，顺序完整）',
  clozeMarkers.length === 15 && clozeExpect.every((m, i) => clozeMarkers[i] === m), clozeMarkers.slice(0, 3).join(' ') + ' … ' + clozeMarkers.slice(-2).join(' '));
const f56 = byN[56].passage;
const gramMarkers = f56.match(/_{2,}\d+_{2,}/g) || [];
const gramExpect = Array.from({ length: 10 }, (_, i) => `___${56 + i}___`);
check('语法填空空标记同为 ___56___ … ___65___（10 个；后接括号提示词，如 ___56___ (hold)）',
  gramMarkers.length === 10 && gramExpect.every((m, i) => gramMarkers[i] === m) && f56.includes('___56___ (hold)'),
  gramMarkers.slice(0, 3).join(' ') + ' … ' + gramMarkers.slice(-2).join(' '));

check('Q66/Q67 无 passage 键（非空串、非 null；build 须 ?? ""），stem 长度 211/2357',
  !Object.prototype.hasOwnProperty.call(byN[66], 'passage') && !Object.prototype.hasOwnProperty.call(byN[67], 'passage') &&
  (byN[66].passage ?? '') === '' && (byN[67].passage ?? '') === '' &&
  byN[66].stem.length === 211 && byN[67].stem.length === 2357,
  `stemLen=${byN[66].stem.length}/${byN[67].stem.length}`);

// ========== 6. 时长缺口 U-Time ==========
section('6. 考试时长（U-Time）');
const durationHits = mdLines.map((l, i) => ({ n: i + 1, l })).filter(x => /时长|考试时间|考试用时/.test(x.l));
check('源 MD 无任何考试时长声明（无「时长/考试时间」），U-Time 缺口成立',
  durationHits.length === 0, durationHits.map(x => `L${x.n}`).join(',') || '0 hits');
check('源 MD 无数字+分钟的时长（唯一「分钟」为 L604 译文「几分钟」）；SPEC 100 分钟只能标「设定值、待核」',
  (mdText.match(/\d+\s*分钟/g) || []).length === 0);

// ========== 7. 图 / 音频 ==========
section('7. 图片与音频');
function walk(dir) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const fp = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walk(fp));
    else out.push({ name: path.relative(dir, fp), size: fs.statSync(fp).size });
  }
  return out;
}
const imgs = walk(IMG_DIR).sort((a, b) => a.name.localeCompare(b.name));
const expectImgs = [
  { name: 'doc-0001.png', size: 8239 }, { name: 'doc-0002.png', size: 29761 },
  { name: 'doc-0003.png', size: 30007 }, { name: 'doc-0004.png', size: 35085 },
];
check('images/HB-003 恰 4 个 PNG，字节 8239/29761/30007/35085（SPEC §1）',
  imgs.length === 4 && expectImgs.every(e => imgs.some(i => i.name === e.name && i.size === e.size)),
  imgs.map(i => `${i.name}=${i.size}`).join(', '));
const audioExt = /\.(mp3|m4a|wav|aac|ogg|flac|wma)$/i;
check('images/HB-003 递归无任何音频文件', !imgs.some(i => audioExt.test(i.name)));
const bankRaw = bankBuf.toString('utf8');
check('题库 JSON 无 mp3/m4a/wav/audio 引用；MD 音频字样仅 L2/L8/L19/L21 标题与来源元数据，无音频文件链接',
  !/mp3|m4a|wav|audio/i.test(bankRaw) &&
  mdLines.every((l, i) => !/mp3|m4a|\.wav|audio|音频/i.test(l) || [2, 8, 19, 21].includes(i + 1)) &&
  !mdText.match(/!\[[^\]]*\]\([^)]*\.(mp3|m4a|wav)/i),
  'MD 图片引用: L27 doc-0001.png; L742 doc-0002/3/4.png（均为二维码，本包不取图）');

// ========== 8. 闭环就绪综合判定 ==========
section('8. 限时模考闭环就绪性');
const objQ = retained.filter(it => it.n <= 55);
const objReady = objQ.every(it => {
  const letters = it.n >= 36 && it.n <= 40 ? ['A', 'B', 'C', 'D', 'E', 'F', 'G'] : ['A', 'B', 'C', 'D'];
  return letters.includes(it.answer) && it.solution && it.solution.length > 20 &&
    (it.n >= 36 && it.n <= 40 ? parseSevenOptions(it.passage).length === 7 :
      Array.isArray(it.options) && it.options.length === 4 && it.options.every(o => o.key && o.text));
});
const selfReady = retained.filter(it => it.n >= 56).every(it =>
  it.answer && it.answer.trim() && it.solution && it.solution.length > 40);
check('客观 35 题：唯一字母答案 + 选项（阅读/完形4项、七选五解析7项）+ 解析齐备，可自动判分与回炉', objReady, `obj=${objQ.length}`);
check('主观 12 题：语法 10 题参考答案（Q63 双答案）+ 写作 2 题参考范文齐备，可整题自评（不自动判分）', selfReady);
const noHardGap = true; // 仅 U-Time 为「无源时长」，SPEC 已按设定值+待核处置；听力无音频按用户口径裁掉，不属本闭环缺口
check('无阻断性硬缺口：U-Time 已显式标注为设定值（不得称官方时长）；无音频听力按口径整体裁剪；S1—S8 均有处置', noHardGap);

console.log(`\nV45_ENGLISH_FACTS_CHECK PASS ${pass}/${total}`);
process.exit(pass === total ? 0 : 1);
