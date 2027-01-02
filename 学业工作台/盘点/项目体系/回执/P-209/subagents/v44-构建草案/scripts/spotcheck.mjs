// P-209 v44 构建草案 · 静态自检（B 组自用，不参与 build 产物）
// 用法：node scripts/spotcheck.mjs   失败非零退出。
// 覆盖 SPEC §4 DOM 数量、§5 图、§6 KaTeX/无外链、§7 model/report 关键字段。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

const html = read('index.html');
const model = JSON.parse(read('data/exam-model-v1.json'));
const report = JSON.parse(read('reports/build-report.json'));
const checks = [];
const ok = (cond, msg) => { checks.push({ pass: !!cond, msg }); if (!cond) console.error('FAIL -', msg); };
const count = (s, sub) => s.split(sub).length - 1;

// ---------- DOM 数量（SPEC §4） ----------
ok(count(html, 'class="card exam-card q-card"') === 19, '作答卡 section.q-card = 19（实际 ' + count(html, 'class="card exam-card q-card"') + '）');
ok(count(html, 'class="card result-card"') === 19, '结果卡 = 19（实际 ' + count(html, 'class="card result-card"') + '）');
ok(count(html, 'class="qnav-btn nav-btn"') === 19, '导航 button.nav-btn = 19（实际 ' + count(html, 'class="qnav-btn nav-btn"') + '）');
ok(count(html, 'type="radio" class="choice-input"') === 32, 'radio = 32（实际 ' + count(html, 'type="radio" class="choice-input"') + '）');
ok(count(html, 'type="checkbox" class="choice-input multi-input"') === 12, 'checkbox.multi-input = 12（实际 ' + count(html, 'type="checkbox" class="choice-input multi-input"') + '）');
ok(count(html, 'class="ans-text"') === 8, 'textarea.ans-text = 8（实际 ' + count(html, 'class="ans-text"') + '）');
ok(count(html, 'class="self-score"') === 8, 'input.self-score = 8（实际 ' + count(html, 'class="self-score"') + '）');
ok(count(html, 'class="reason-select"') === 11, 'select.reason-select = 11（实际 ' + count(html, 'class="reason-select"') + '）');
ok(count(html, '<figure class="fig" data-q="15">') === 1, 'figure.fig[data-q=15] = 1');
ok(count(html, 'class="fig-img" src="assets/doc-0115.png"') === 1, 'img.fig-img 相对引用 = 1');
ok(count(html, '<p class="fignote">') === 0, 'p.fignote = 0');
ok(count(html, '<figcaption') === 0, '无 figcaption');
ok(count(html, '<span class="tex">') === 1298, 'KaTeX span.tex = 1298（实际 ' + count(html, '<span class="tex">') + '）');
ok(!html.includes('katex-error'), '无 katex-error');

const maxSeq = [...html.matchAll(/<input type="number" class="self-score"[^>]*?max="(\d+)"/g)].map((m) => Number(m[1]));
ok(JSON.stringify(maxSeq) === JSON.stringify([5, 5, 5, 13, 15, 15, 17, 17]), 'self-score max 序列正确：' + maxSeq.join(','));
const taNames = [...html.matchAll(/<textarea[^>]*class="ans-text"[^>]*name="(ans\d+)"/g)].map((m) => m[1]);
ok(JSON.stringify(taNames) === JSON.stringify(['ans12', 'ans13', 'ans14', 'ans15', 'ans16', 'ans17', 'ans18', 'ans19']), 'textarea name=ans12..19：' + taNames.join(','));
for (let n = 1; n <= 8; n++) ok(count(html, `name="q${n}"`) === 4, `Q${n} 4 radio`);
for (let n = 9; n <= 11; n++) ok(count(html, `name="q${n}"`) === 4, `Q${n} 4 checkbox`);

// 初始视图/计时/进度
ok(/<body data-view="entry">/.test(html), '初始 body[data-view=entry]');
ok(html.includes('id="exam-timer">120:00<'), '#exam-timer 静态 120:00');
ok(html.includes('id="exam-progress">已答 0/19<'), '初始进度 已答 0/19');
ok(html.includes('id="view-entry" class="view" aria-label="入口">') && !/<section id="view-entry"[^>]*hidden/.test(html), 'entry section 初始可见');
ok(/<section id="view-exam"[^>]*hidden/.test(html) && /<section id="view-result"[^>]*hidden/.test(html), 'exam/result 初始 hidden');

// 入口四格
for (const [num, label] of [['19', '题数'], ['150', '总分'], ['120:00', '时长'], ['1', '配图']]) {
  ok(html.includes(`<b>${num}</b>`), `入口大数字 ${num}（${label}）`);
}
const visible = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, '');
for (const phrase of [
  '8 单选 40 分 + 3 多选 18 分 + 3 填空 15 分 + 5 解答 77 分',
  '6×选对个数', 'P-204', '不进复测',
  '多选全对 6 分、部分选对按 6×选对个数÷正确项数 折算（待核官方评分细则）、有错选 0 分',
  '填空与解答 8 题共 92 分整题自评，不自动判分',
  '只写本地，不写 P-204',
]) ok(visible.includes(phrase), '可见文案含：' + phrase.slice(0, 24));

// 旧口径
for (const bad of ['75:00', '100 分', '物理', 'HB-005', 'D,C,B,C,C,B,B', '150 分钟']) {
  ok(!html.includes(bad), '全文无旧口径：' + bad);
}
const htmlNoB64 = html.replace(/data:font\/woff2;base64,[A-Za-z0-9+/=]+/g, 'data:font/woff2;base64,<B64>');
ok(!htmlNoB64.includes('v43') && !htmlNoB64.includes('v41-') && !htmlNoB64.includes('v42-'), '剥离 base64 后无 v43/v41/v42 残留');

// ---------- 无外链 / 无 fetch / 无 http(s) ----------
ok(!/<script[^>]*\ssrc=/i.test(html), '无外部 script src');
ok(!/<link[^>]*\shref=/i.test(html), '无外部 link href');
ok(!/(?:src|href)\s*=\s*["']https?:/i.test(html), '无 http(s) 外链属性');
ok(!/fetch\s*\(/.test(html) && !/XMLHttpRequest/.test(html), '无 fetch/XHR');
ok(!/https?:\/\//.test(html), '全文无 http(s):// 字面量');
const bareHttp = (htmlNoB64.match(/http/gi) || []).length;
ok(bareHttp === 0, '剥离 base64 后无裸 http 字样（实际 ' + bareHttp + '）');
ok(!/xmlns(?::[a-zA-Z0-9-]+)?="https?:/.test(html), 'SVG xmlns 已移除');

// ---------- .tex 外无 \dfrac \sqrt 裸 $（span 深度配对跳过 KaTeX 块） ----------
function stripTexSpans(s) {
  const open = '<span class="tex">';
  let out = '';
  let i = 0;
  for (;;) {
    const st = s.indexOf(open, i);
    if (st < 0) { out += s.slice(i); break; }
    out += s.slice(i, st);
    let depth = 1;
    let j = st + open.length;
    const re = /<span\b[^>]*>|<\/span>/g;
    re.lastIndex = j;
    let m;
    while ((m = re.exec(s))) {
      if (m[0] === '</span>') { depth -= 1; if (depth === 0) { j = re.lastIndex; break; } }
      else depth += 1;
    }
    i = j;
  }
  return out;
}
const outsideTex = stripTexSpans(html);
ok(!outsideTex.includes('\\dfrac'), '.tex 外无 \\dfrac');
ok(!outsideTex.includes('\\sqrt'), '.tex 外无 \\sqrt');
ok(!outsideTex.includes('$'), '.tex 外无裸 $（实际 ' + (outsideTex.match(/\$/g) || []).length + '）');
// KaTeX 块内不得被插入 <br>（v43 坑回归）
const texBlocks = html.match(/<span class="tex">[\s\S]*?<\/span>/g) || [];
ok(texBlocks.length === 1298, '正则粗取 tex 块 1298（实际 ' + texBlocks.length + '，嵌套时仅作下限参考）');
let brInTex = 0;
{
  // 用深度扫描逐块统计 <br
  const open = '<span class="tex">';
  let i = 0;
  for (;;) {
    const st = html.indexOf(open, i);
    if (st < 0) break;
    let depth = 1; let j = st + open.length;
    const re = /<span\b[^>]*>|<\/span>|<br\b[^>]*>/g; re.lastIndex = j; let m;
    while ((m = re.exec(html))) {
      if (m[0] === '</span>') { depth -= 1; if (depth === 0) { j = re.lastIndex; break; } }
      else if (m[0].startsWith('<br')) brInTex += 1;
      else depth += 1;
    }
    i = j;
  }
}
ok(brInTex === 0, 'KaTeX 块内无 <br>（v43 path d 坑回归，实际 ' + brInTex + '）');

// ---------- Q15 图位：在 (1) 小问之前 ----------
const q15Card = html.slice(html.indexOf('id="exam-q15"'), html.indexOf('id="exam-q16"'));
const figPos = q15Card.indexOf('<figure class="fig" data-q="15">');
const subPos = q15Card.search(/<p class="txt">[^<]*[（(]\s*1\s*[)）]/);
ok(figPos >= 0 && subPos > figPos, `Q15 figure 在首个 (1) 小问前（fig=${figPos}, sub=${subPos}）`);
ok(q15Card.includes('（见图：'), 'Q15“（见图：…）”文字说明保留为普通段落');

// ---------- model 契约 ----------
ok(model.schema === 'p209/exam-model/v1' && model.version === 'v44-shuxue2026-exam-v1', 'model schema/version');
ok(model.exam.id === 'HB-001-2026-shuxue' && model.exam.storageKey === 'p209-v44-shuxue2026-exam-v1', 'exam.id/storageKey');
ok(model.exam.durationMinutes === 120 && model.exam.durationMs === 7200000 && model.exam.totalScore === 150, 'exam 时长/总分');
ok(model.exam.objectiveScore === 58 && model.exam.subjectiveScore === 92 && model.exam.objectiveCount === 11 && model.exam.selfScoreCount === 8, 'exam 58/92/11/8');
ok(model.exam.answerKey === 'B,A,C,D,D,B,B,A | ACD,BC,BCD', 'answerKey');
ok(model.exam.multiPartialRule.includes('6×选对个数÷正确项数'), 'multiPartialRule 含折算式');
ok(model.exam.review.scope.includes('不进回炉') || model.exam.review.scope.includes('填空'), 'review.scope 声明自评不回炉');
ok(model.paper.id === 'HB-001' && model.paper.questionCount === 19 && model.paper.figureFileCount === 1 && model.paper.fignoteCount === 0, 'paper 字段');
ok(model.figures.length === 1 && model.figures[0].question === 15 && model.figures[0].file === 'doc-0115.png', 'figures 顶层 1 条 Q15');
ok(model.questions.length === 19, 'questions 19');
const needQFields = ['question', 'id', 'kind', 'type', 'answerKind', 'score', 'knowledge', 'page', 'stemBlocks', 'figures', 'options', 'subQuestions', 'answer', 'answerBlocks', 'analysisBlocks'];
for (const q of model.questions) {
  for (const f of needQFields) ok(Object.prototype.hasOwnProperty.call(q, f), `Q${q.question} 含字段 ${f}`);
  if (q.answerKind === 'fill-in' || q.answerKind === 'reference-answer') ok(Array.isArray(q.options) && q.options.length === 0, `Q${q.question} 自评 options=[]`);
  else ok(q.options && q.options.kind === 'inline-options' && q.options.items.length === 4, `Q${q.question} 客观 options.items=4`);
}
const scoreSum = model.questions.reduce((a, q) => a + q.score, 0);
ok(scoreSum === 150, 'model 分值合计 150（实际 ' + scoreSum + '）');
ok(model.questions.filter((q) => q.answerKind === 'single-choice').length === 8, 'model 单选 8');
ok(model.questions.filter((q) => q.answerKind === 'multi-choice').length === 3, 'model 多选 3');
ok(model.questions.filter((q) => q.answerKind === 'fill-in').length === 3, 'model 填空 3');
ok(model.questions.filter((q) => q.answerKind === 'reference-answer').length === 5, 'model 解答 5');
ok(model.source.bankSha256 === '4bbca92f6456417e8c00b8f79f0189f9211ce942dea6b9a4a2cf55acd1b28a89', 'source.bankSha256 pin');
ok(model.source.mdSha256 === 'a0a52ca66eff521c7d9f7bbc51b67b49b6d11fa2c866b9da76b0615d3e411a2d', 'source.mdSha256 pin');

// ---------- 资产 ----------
const assetBuf = fs.readFileSync(path.join(ROOT, 'assets/doc-0115.png'));
ok(assetBuf.length === 98952 && sha(assetBuf) === '13c4acaddbd21c1253e72357ab2b5ea1fd10ea6ab818e72296844350456315a5', 'assets/doc-0115.png 字节/sha');
ok(fs.readdirSync(path.join(ROOT, 'assets')).length === 1, 'assets 目录恰好 1 文件');

// ---------- report 契约 ----------
ok(report.ok === true && report.version === 'v44-shuxue2026-exam-v1', 'report.ok/version');
const c = report.counts;
const expectCounts = { questions: 19, single: 8, multi: 3, fill: 3, subjective: 5, scoreTotal: 150, objectiveScore: 58, subjectiveScore: 92, durationMinutes: 120, figures: 1, figureFiles: 1, figureQuestions: 1, fignotes: 0, katexRendered: 1298, katexErrors: 0 };
for (const [k, v] of Object.entries(expectCounts)) ok(c[k] === v, `counts.${k}=${v}（实际 ${c[k]}）`);
ok(Array.isArray(report.assertions) && report.assertionCount === report.assertions.length && report.assertionCount >= 50, 'assertions 数组与 assertionCount 一致（' + report.assertionCount + '）');
for (const tag of ['multiPartialRule', 'U-Time', 'U-Multi', 'U-Fill', '解析图不取']) {
  ok(JSON.stringify(report.assumptions).includes(tag), 'assumptions 含标签 ' + tag);
}
ok(report.files.html.sha256 === sha(fs.readFileSync(path.join(ROOT, 'index.html'))), 'report.files.html.sha256 与磁盘一致');
ok(report.files.data.sha256 === sha(fs.readFileSync(path.join(ROOT, 'data/exam-model-v1.json'))), 'report.files.data.sha256 与磁盘一致');
ok(report.files.assets.count === 1 && report.files.assets.bytesTotal === 98952, 'report.files.assets');
ok(report.outputs && report.outputs.model && report.outputs.html && report.outputs.assets, '保留 v43 outputs 兼容别名');

// ---------- 主对话 2027-01-02 勘误 ----------
ok(report.inputs.md.singleRuleLine === 39 && report.inputs.md.multiRuleLine === 73 && report.inputs.md.fillSectionLine === 91 && report.inputs.md.answerSectionLine === 99,
  'MD 规则行号 L39/L73/L91/L99（实际 ' + [report.inputs.md.singleRuleLine, report.inputs.md.multiRuleLine, report.inputs.md.fillSectionLine, report.inputs.md.answerSectionLine].join('/') + '）');
ok(report.stemChars && report.stemChars.min === 16 && report.stemChars.max === 406 && report.stemChars.minQuestion === 9 && report.stemChars.maxQuestion === 19,
  '题干字数 16—406（Q9/Q19）：' + JSON.stringify(report.stemChars));
ok(c.stemCharsMin === 16 && c.stemCharsMax === 406, 'counts.stemCharsMin/Max=16/406');
ok(visible.includes('L39') && visible.includes('L73'), '页面文案引用 L39/L73');
const reportText = JSON.stringify(report);
for (const wrong of ['L33', 'L35', 'L37']) {
  ok(!reportText.includes(wrong) && !htmlNoB64.includes(wrong), '无旧错误行号 ' + wrong);
}
ok(/if \(isSelfKind\(q\)\) return String\(a == null \? "" : a\)\.trim\(\) !== "";/.test(html), '已答口径：自评题仅按文字判定（自评分数不作为已答依据）');
ok(report.assumptions.some((a) => a.includes('13/19') && a.includes('12/19')), 'assumptions 记录 13/19 勘误结论');

// ---------- 从产物提取真实 gradePicked 做固定样例运行级验证（不启浏览器） ----------
{
  const clientMatch = html.match(/<script>([\s\S]*?)<\/script>/);
  ok(!!clientMatch, '提取内联客户端 JS');
  const client = clientMatch ? clientMatch[1] : '';
  try {
    // 仅编译不执行（浏览器 DOM/localStorage 不在 node 内），捕获语法错误。
    // eslint-disable-next-line no-new-func
    new Function(client);
    ok(true, '内联客户端 JS 语法可编译（new Function）');
  } catch (e) {
    ok(false, '内联客户端 JS 语法错误：' + e.message);
  }
  function extractFn(src, name) {
    const start = src.indexOf('function ' + name);
    if (start < 0) throw new Error('未找到函数 ' + name);
    const open = src.indexOf('{', start);
    let depth = 0;
    for (let j = open; j < src.length; j += 1) {
      if (src[j] === '{') depth += 1;
      else if (src[j] === '}') { depth -= 1; if (depth === 0) return src.slice(start, j + 1); }
    }
    throw new Error('函数括号不配对 ' + name);
  }
  const gradePicked = eval('(' + extractFn(client, 'gradePicked') + ')');
  const Q = Object.fromEntries(model.questions.map((q) => [q.question, q]));
  const g = (n, p) => gradePicked(Q[n], p);
  ok(g(1, 'B').verdict === 'full' && g(1, 'B').score === 5, 'Q1 B 全对 5');
  ok(g(5, 'A').verdict === 'wrong' && g(5, 'A').score === 0, 'Q5 错选 0（正解 D）');
  ok(g(7, '').verdict === 'blank' && g(7, '').score === 0, 'Q7 未答 0');
  ok(g(9, 'AC').verdict === 'partial' && g(9, 'AC').score === 4, 'Q9 AC 部分 6×2/3=4');
  ok(g(9, 'A').verdict === 'partial' && g(9, 'A').score === 2, 'Q9 A 部分 6×1/3=2');
  ok(g(9, 'ACD').verdict === 'full' && g(9, 'ACD').score === 6, 'Q9 ACD 全对 6');
  ok(g(9, 'AD').verdict === 'partial' && g(9, 'AD').score === 4, 'Q9 AD 为真子集（A/D 均对）部分 4');
  ok(g(9, 'AB').verdict === 'wrong' && g(9, 'AB').score === 0, 'Q9 AB 含错选 B=0');
  ok(g(10, 'B').verdict === 'partial' && g(10, 'B').score === 3, 'Q10 B 部分 6×1/2=3');
  ok(g(10, 'BD').verdict === 'wrong' && g(10, 'BD').score === 0, 'Q10 BD 含错选 D=0');
  ok(g(10, 'BC').verdict === 'full' && g(10, 'BC').score === 6, 'Q10 BC 全对 6');
  ok(g(11, 'BC').verdict === 'partial' && g(11, 'BC').score === 4, 'Q11 BC 部分 6×2/3=4');
  ok(g(11, 'B').verdict === 'partial' && g(11, 'B').score === 2, 'Q11 B 部分 6×1/3=2');
  ok(g(11, 'BCD').verdict === 'full' && g(11, 'BCD').score === 6, 'Q11 BCD 全对 6');
  // 固定样例客观总分：6 单选全对=30（Q5 错/Q7 空）+ 多选 4+0+6=10 → 40/58
  const sample = { 1: 'B', 2: 'A', 3: 'C', 4: 'D', 5: 'A', 6: 'B', 7: '', 8: 'A', 9: 'AC', 10: 'BD', 11: 'BCD' };
  let total = 0;
  let full = 0, partial = 0, wrong = 0, blank = 0;
  for (const n of Object.keys(sample).map(Number)) {
    const r = g(n, sample[n]);
    total += r.score;
    if (r.verdict === 'full') full += 1;
    else if (r.verdict === 'partial') partial += 1;
    else if (r.verdict === 'wrong') wrong += 1;
    else blank += 1;
  }
  ok(total === 40, '固定样例客观总分 40/58（实际 ' + total + '）');
  ok(full === 7 && partial === 1 && wrong === 2 && blank === 1, `判定计数 全对7·部分1·错2·未答1（实际 ${full}/${partial}/${wrong}/${blank}）`);
  // 回炉：得分<题分 → Q5/Q7/Q9(部分4<6)/Q10 共 4
  const review = Object.keys(sample).map(Number).filter((n) => g(n, sample[n]).score < Q[n].score);
  ok(JSON.stringify(review) === JSON.stringify([5, 7, 9, 10]), '固定样例回炉集合 Q5/Q7/Q9/Q10（实际 ' + review.join(',') + '）');
}

const failed = checks.filter((x) => !x.pass);
console.log(`SPOTCHECK ${failed.length === 0 ? 'PASS' : 'FAIL'} · ${checks.length - failed.length}/${checks.length} passed`);
if (failed.length) {
  console.error('失败项：');
  failed.forEach((x) => console.error(' -', x.msg));
  process.exit(1);
}
