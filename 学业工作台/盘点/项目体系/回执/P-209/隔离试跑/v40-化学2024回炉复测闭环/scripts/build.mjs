import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const V37 = path.resolve(HERE, '../../v37-化学2024整卷schema统一');
const SRC_DATA = path.join(V37, 'data/question-sample-v2.json');
const SRC_ASSETS = path.join(V37, 'assets');
const OUT_DATA = path.join(ROOT, 'data/exam-model-v1.json');
const OUT_HTML = path.join(ROOT, 'index.html');
const OUT_ASSETS = path.join(ROOT, 'assets');
const OUT_REPORT = path.join(ROOT, 'reports/build-report.json');
const BASE_DATE = '2027-01-01';
const PINS = {
  v37Data: { bytes: 421958, sha256: '5187f9938690cf6408e46e72c28d27c259d9f9370d7d239970d0e356cbc8413d' },
  assets: { files: 325, bytes: 706475, manifestSha256: '44cc9a8d015ccfb03cf2d71baa6005c37c953b883d65eb4dd9990ac8431e57f0' },
  answers: 'C,D,B,B,A,B,A,B,D,C,C,D,C,B,B',
};

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
fs.mkdirSync(path.join(ROOT, 'reports'), { recursive: true });
fs.mkdirSync(OUT_ASSETS, { recursive: true });

const srcBuf = fs.readFileSync(SRC_DATA);
assert(srcBuf.length === PINS.v37Data.bytes && sha256(srcBuf) === PINS.v37Data.sha256, 'v37 data pin mismatch');
const src = JSON.parse(srcBuf.toString('utf8'));
assert(src.questions.length === 19, 'expected 19 questions');
assert(src.paper.totalScore === 100 && src.paper.durationMinutes === 75, 'paper meta mismatch');

const answerKey = src.questions.filter((q) => q.answerKind === 'single-choice').map((q) => q.answer).join(',');
assert(answerKey === PINS.answers, 'answer key mismatch');
assert(src.questions.filter((q) => q.type === '简答题').length === 4, 'expected 4 free-response questions');

const assetNames = fs.readdirSync(SRC_ASSETS).filter((f) => fs.statSync(path.join(SRC_ASSETS, f)).isFile()).sort();
let assetBytes = 0;
const manifest = [];
for (const name of assetNames) {
  const buf = fs.readFileSync(path.join(SRC_ASSETS, name));
  assetBytes += buf.length;
  manifest.push(`${name}:${buf.length}:${sha256(buf)}`);
  fs.writeFileSync(path.join(OUT_ASSETS, name), buf);
}
const manifestSha = sha256(Buffer.from(manifest.join('\n'), 'utf8'));
assert(assetNames.length === PINS.assets.files && assetBytes === PINS.assets.bytes && manifestSha === PINS.assets.manifestSha256, 'assets pin mismatch');

const questions = src.questions.map((q) => ({
  question: q.question,
  type: q.type,
  score: q.score,
  stemBlocks: q.stemBlocks,
  options: q.options,
  subQuestions: q.subQuestions.map((s) => ({
    no: s.no,
    label: s.label,
    stemBlocks: s.stemBlocks,
    answerBlocks: s.answerBlocks,
    analysisBlocks: s.analysisBlocks,
    answerMissing: s.answerMissing,
    analysisMissing: s.analysisMissing,
  })),
  answer: q.answer,
  answerKind: q.answerKind,
  answerBlocks: q.answerBlocks,
  analysisBlocks: q.analysisBlocks,
  missingAnalysisItems: q.missingAnalysisItems,
  analysisGapNote: q.analysisGapNote,
  counts: q.counts,
}));

const model = {
  schema: 'p209/exam-model/v1',
  version: 'v40-chem2024-exam-v1',
  builtAt: BASE_DATE,
  exam: {
    id: 'HB-016-2024-chem',
    title: '2024 湖北化学 HB-016 · 限时模考 + 回炉复测',
    storageKey: 'p209-v40-chem2024-exam-v1',
    durationMinutes: src.paper.durationMinutes,
    durationMs: src.paper.durationMinutes * 60 * 1000,
    totalScore: src.paper.totalScore,
    objectiveScore: 45,
    subjectiveScore: 55,
    objectiveCount: 15,
    subjectiveCount: 4,
    review: {
      rule: 'R2_RELEARN',
      label: '本地回炉复测',
      dueOffsetHours: 24,
      storage: 'localStorage-only',
      note: '错题/未答单选可重做原题并记录每次选择与通过状态；只记本地，不写 P-204，不等于官方掌握。',
    },
    answerKey,
  },
  paper: {
    id: src.paper.id,
    subject: src.paper.subject,
    year: src.paper.year,
    region: src.paper.region,
    sourceTitle: src.paper.sourceTitle,
    questionCount: src.paper.questionCount,
    choiceCount: src.paper.choiceCount,
    freeCount: src.paper.freeCount,
    totalScore: src.paper.totalScore,
    scoreBreakdown: src.paper.scoreBreakdown,
    durationMinutes: src.paper.durationMinutes,
    durationNote: src.paper.durationNote,
  },
  sections: src.paperSections,
  source: {
    dataPath: 'v37-化学2024整卷schema统一/data/question-sample-v2.json',
    dataBytes: srcBuf.length,
    dataSha256: PINS.v37Data.sha256,
    schema: src.schema,
    version: src.version,
    status: src.status,
    generatedAt: src.generatedAt,
    assetFiles: assetNames.length,
    assetBytes,
    assetManifestSha256: manifestSha,
  },
  questions,
};

const imageBlocks = [];
const collect = (blocks) => { for (const b of blocks || []) if (b.type === 'image') imageBlocks.push(b); };
for (const q of src.questions) {
  collect(q.stemBlocks);
  collect(q.answerBlocks);
  collect(q.analysisBlocks);
  if (q.options) {
    if (q.options.kind === 'image-table') imageBlocks.push({ type: 'image', file: q.options.image, width: q.options.width, height: q.options.height, alt: q.options.alt });
    if (q.options.kind === 'inline-options') for (const it of q.options.items) collect(it.blocks);
  }
  for (const s of q.subQuestions) { collect(s.stemBlocks); collect(s.answerBlocks); collect(s.analysisBlocks); }
}
assert(imageBlocks.length === 325, `expected 325 block image refs, got ${imageBlocks.length}`);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const optionLetters = ['A', 'B', 'C', 'D'];

function renderImage(b) {
  return `<figure class="fig"><img src="assets/${esc(b.file)}" width="${b.width}" height="${b.height}" alt="${esc(b.alt || '')}" data-map-file="${esc(b.file)}"><figcaption>${esc(b.file)} · ${b.width}×${b.height}</figcaption></figure>`;
}

function renderBlocks(blocks) {
  return (blocks || []).map((b) => (b.type === 'text' ? `<p class="txt">${esc(b.text)}</p>` : renderImage(b))).join('\n');
}

function choiceRadios(q) {
  return `<div class="option-btns" role="radiogroup" aria-label="第${q.question}题选项">${optionLetters.map((L) => `<label class="choice-pill"><input type="radio" class="choice-input" name="q${q.question}" value="${L}" data-choice-q="${q.question}" data-choice-value="${L}"><span>${L}</span></label>`).join('')}</div>`;
}

function renderExamOptions(q) {
  if (!q.options) return '';
  if (q.options.kind === 'image-table') {
    return `<div class="options">${renderImage({ file: q.options.image, width: q.options.width, height: q.options.height, alt: q.options.alt })}${choiceRadios(q)}</div>`;
  }
  const items = q.options.items.map((it) => `<label class="opt choice-opt"><input type="radio" class="choice-input" name="q${q.question}" value="${esc(it.label)}" data-choice-q="${q.question}" data-choice-value="${esc(it.label)}"><span class="opt-body">${renderBlocks(it.blocks)}</span></label>`).join('\n');
  return `<div class="options">${items}</div>`;
}

function renderExamQuestion(q) {
  const hidden = q.question === 1 ? '' : ' hidden';
  const subqs = q.subQuestions.length ? `<div class="subqs">${q.subQuestions.map((s) => `<div class="subq"><div class="subq-label">${esc(s.label)}</div>${renderBlocks(s.stemBlocks)}<textarea class="subq-text" data-text-q="${q.question}" data-subq="${s.no}" rows="4" aria-label="第${q.question}题第${s.no}小问作答"></textarea></div>`).join('\n')}</div>` : '';
  return `<article class="card exam-card" id="exam-q${q.question}" data-exam-q="${q.question}"${hidden}>
<div class="qhd"><span class="no">第 ${q.question} 题</span><span class="badge">${esc(q.type)}</span><span class="pts">${q.score} 分</span><span class="src-tag">${q.options ? '单选 · 自动判分' : '简答 · 自评'}</span></div>
<div class="stem">${renderBlocks(q.stemBlocks)}</div>
${renderExamOptions(q)}
${subqs}
</article>`;
}

function renderGapSub(s, kind) {
  const blocks = kind === 'answer' ? s.answerBlocks : s.analysisBlocks;
  if (blocks && blocks.length) return renderBlocks(blocks);
  return `<p class="gapnote">源${kind === 'answer' ? '答案' : '解析'}缺（${s.no}）；未臆补。</p>`;
}

function renderResultQuestion(q) {
  if (q.options) {
    const reasons = `<option value="">未选择</option><option value="concept">概念不清</option><option value="reading">审题失误</option><option value="calculation">计算失误</option><option value="memory">记忆偏差</option><option value="method">方法不当</option><option value="other">其他</option>`;
    return `<article class="card result-card" id="result-q${q.question}" data-result-q="${q.question}">
<div class="qhd"><span class="no">第 ${q.question} 题</span><span class="badge">${esc(q.type)}</span><span class="pts">${q.score} 分</span></div>
<div class="verdict-row"><span class="verdict" data-verdict-q="${q.question}">—</span><span class="ansline">你的答案 <b data-your-q="${q.question}">—</b> · 正确答案 <b>${esc(q.answer)}</b></span></div>
<div class="reason-box" data-reason-box-q="${q.question}"><label>错因归档 <select class="reason-select" data-reason-q="${q.question}">${reasons}</select></label><span class="meta">写入本地回炉清单（R2_RELEARN，未写 P-204）</span></div>
<details class="analysis" open><summary>解析</summary>${renderBlocks(q.analysisBlocks)}</details>
</article>`;
  }
  const subsAnswer = q.subQuestions.map((s) => `<div class="subsolution"><div class="subq-label">${esc(s.label)}</div>${renderGapSub(s, 'answer')}</div>`).join('\n');
  const subsAnalysis = q.subQuestions.map((s) => `<div class="subsolution"><div class="subq-label">${esc(s.label)}</div>${renderGapSub(s, 'analysis')}</div>`).join('\n');
  let gap = '';
  if (q.analysisGapNote) gap = `<p class="gapnote">${esc(q.analysisGapNote)}</p>`;
  else if (q.missingAnalysisItems.length) gap = `<p class="gapnote">源解析缺${q.missingAnalysisItems.map((n) => `（${n}）`).join('')}的解析；此处只显示源文已有解析，未臆补。</p>`;
  return `<article class="card result-card" id="result-q${q.question}" data-result-q="${q.question}">
<div class="qhd"><span class="no">第 ${q.question} 题</span><span class="badge">${esc(q.type)}</span><span class="pts">${q.score} 分</span></div>
<div class="self-score-box"><label>本题自评得分（0–${q.score}）：<input type="number" class="self-score" data-self-q="${q.question}" min="0" max="${q.score}" step="1" value="0"> / ${q.score}</label><span class="meta">主观题不自动判分；请对照参考答案与解析自评（整题自评，不拆小问分值）。</span></div>
<h3>参考答案（按小问）</h3><div class="subsolutions">${subsAnswer}</div>
<h3>解析（按小问）</h3><div class="subsolutions">${subsAnalysis}</div>
${gap}
</article>`;
}

const examCards = src.questions.map(renderExamQuestion).join('\n');
const resultCards = src.questions.map(renderResultQuestion).join('\n');
const qnav = src.questions.map((q) => `<button type="button" class="qnav-btn" data-goto="${q.question}" aria-label="跳到第${q.question}题">${q.question}</button>`).join('');
const sourceSummary = `${esc(src.paper.sourceTitle)} · ${src.paper.year} 年 ${esc(src.paper.region)} · ${esc(src.paper.subject)} · ${src.paper.durationMinutes} 分钟 · 满分 ${src.paper.totalScore} 分`;

const css = `
:root{--bg:#07101f;--panel:#0e1a2e;--panel2:#111f36;--line:#22324e;--txt:#e8eefb;--dim:#93a7c4;--acc:#53d6ff;--ok:#5eead4;--warn:#ffd166;--bad:#ff7b8a;--radius:16px;}
*{box-sizing:border-box;}
html{scroll-behavior:smooth;}
body{margin:0;background:radial-gradient(1100px 620px at 15% -10%,#16325a 0%,var(--bg) 62%);color:var(--txt);font:16px/1.72 "Noto Sans SC","Microsoft YaHei","PingFang SC",system-ui,sans-serif;padding:20px 14px 80px;}
.wrap{max-width:1060px;margin:0 auto;}
.view[hidden],.exam-card[hidden],.modal[hidden],.reason-box[hidden]{display:none !important;}
.top{border:1px solid var(--line);background:linear-gradient(180deg,#111f38,#0b1528);border-radius:var(--radius);padding:20px 24px 16px;}
.kicker{margin:0;color:var(--ok);letter-spacing:.12em;font-size:12px;}
h1{margin:6px 0 4px;font-size:25px;line-height:1.35;}
h2{margin:18px 0 8px;font-size:19px;}
h3{margin:14px 0 4px;font-size:15px;color:var(--ok);letter-spacing:.04em;}
.sub,.meta,.note{color:var(--dim);font-size:13px;}
.sub{margin:0;font-size:14px;}
.hero{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:18px 0 8px;}
.stat{border:1px solid var(--line);border-radius:14px;padding:14px;background:#0b1528;}
.stat b{display:block;font-size:26px;color:var(--acc);line-height:1.25;}
.stat span{color:var(--dim);font-size:13px;}
.notice{margin:14px 0;padding:12px 14px;border:1px dashed var(--line);border-radius:12px;color:var(--dim);font-size:13px;background:#0a1426;}
.primary,.ghost,.choice-pill,.qnav-btn,.review-done-btn{cursor:pointer;font:inherit;}
.primary{appearance:none;border:1px solid #58e0ff;background:linear-gradient(180deg,#1a6b86,#12455c);color:#fff;padding:11px 22px;border-radius:12px;font-weight:700;font-size:16px;min-height:44px;}
.primary:hover{filter:brightness(1.08);}
.ghost{appearance:none;border:1px solid var(--line);background:#0b1528;color:var(--txt);padding:9px 16px;border-radius:12px;min-height:40px;}
.ghost:hover{border-color:var(--acc);}
.primary:focus-visible,.ghost:focus-visible,.choice-pill:focus-within,.qnav-btn:focus-visible,.review-done-btn:focus-visible,.subq-text:focus-visible,.self-score:focus-visible,.reason-select:focus-visible{outline:2px solid var(--acc);outline-offset:2px;}
.entry-cta{margin:16px 0 10px;display:flex;gap:12px;flex-wrap:wrap;align-items:center;}
details.src,details.analysis{margin-top:12px;border-top:1px dashed var(--line);padding-top:8px;}
details summary{cursor:pointer;color:var(--dim);}
.exambar{position:sticky;top:0;z-index:20;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;border:1px solid var(--line);border-radius:14px;background:#0b1528ee;backdrop-filter:blur(8px);padding:10px 14px;margin-bottom:10px;}
.timer{font:700 20px/1.2 ui-monospace,Consolas,monospace;color:var(--warn);letter-spacing:.04em;}
.qnav{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 12px;}
.qnav-btn{width:38px;height:36px;border-radius:9px;border:1px solid var(--line);background:#0b1528;color:var(--dim);font-size:13px;}
.qnav-btn[data-current="true"]{border-color:var(--acc);color:#fff;background:#143657;}
.qnav-btn[data-answered="true"]{border-color:#2f8f89;color:var(--ok);}
.qnav-btn[data-current="true"][data-answered="true"]{background:#15505a;color:#fff;}
.card{margin-top:14px;border:1px solid var(--line);background:var(--panel);border-radius:var(--radius);padding:20px 24px 18px;}
.qhd{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;border-bottom:1px solid var(--line);padding-bottom:10px;margin-bottom:8px;}
.no{font-size:20px;font-weight:700;color:var(--acc);}
.badge{font-size:12px;border:1px solid var(--line);border-radius:999px;padding:2px 9px;color:var(--dim);}
.pts{color:var(--warn);font-size:14px;font-weight:700;}
.src-tag{margin-left:auto;color:var(--dim);font-size:12px;}
.txt{margin:8px 0;}
.fig{margin:10px 0 14px;display:block;}
.fig img{max-width:100%;height:auto;background:#fff;border-radius:8px;padding:6px;border:1px solid var(--line);display:block;}
.fig figcaption{margin-top:6px;color:var(--dim);font-size:12px;font-family:ui-monospace,Consolas,monospace;}
.options{border:1px dashed var(--line);border-radius:12px;padding:6px 14px 10px;margin:12px 0;}
.opt{display:flex;gap:10px;align-items:flex-start;padding:8px 4px;border-bottom:1px dashed #1b2942;cursor:pointer;}
.opt:last-child{border-bottom:0;}
.opt input{margin-top:6px;accent-color:#53d6ff;width:18px;height:18px;flex:none;}
.opt-body{flex:1;min-width:0;}
.opt-body .txt{margin:0 0 4px;}
.option-btns{display:flex;gap:10px;flex-wrap:wrap;margin:10px 0 2px;}
.choice-pill{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:999px;padding:7px 16px;background:#0b1528;min-height:40px;}
.choice-pill:has(input:checked){border-color:var(--acc);background:#143657;color:#fff;font-weight:700;}
.choice-pill input{accent-color:#53d6ff;width:16px;height:16px;}
.choice-opt:has(input:checked){background:#102c46;border-radius:8px;}
.subqs{border-left:3px solid var(--acc);padding-left:16px;margin:14px 0;}
.subq{padding:6px 0 12px;border-bottom:1px dashed #1b2942;}
.subq:last-child{border-bottom:0;}
.subq-label{color:var(--acc);font-weight:700;font-size:14px;margin:2px 0;}
.subq-text{width:100%;min-height:84px;resize:vertical;border:1px solid var(--line);border-radius:10px;background:#08111f;color:var(--txt);font:15px/1.6 inherit;padding:10px 12px;margin-top:6px;}
.bottom-actions{position:sticky;bottom:10px;z-index:15;display:flex;gap:10px;justify-content:space-between;align-items:center;flex-wrap:wrap;border:1px solid var(--line);border-radius:14px;background:#0b1528ee;backdrop-filter:blur(8px);padding:10px 14px;margin-top:16px;}
.bottom-actions .spacer{flex:1;}
.modal{position:fixed;inset:0;z-index:60;background:#02060db8;display:flex;align-items:center;justify-content:center;padding:18px;}
.modal[hidden]{display:none !important;}
.modal-card{max-width:520px;width:100%;border:1px solid var(--line);border-radius:16px;background:#0e1a2e;padding:20px 22px;}
.modal-card.wide{max-width:860px;max-height:90vh;overflow:auto;}
.modal-card h2{margin:0 0 8px;}
.modal-actions{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;margin-top:16px;}
.summary{border:1px solid var(--line);border-radius:var(--radius);background:linear-gradient(180deg,#12233d,#0d182b);padding:18px 22px;}
.summary-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:12px 0;}
.summary-grid > div{border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:#0a1426;}
.summary-grid span{display:block;color:var(--dim);font-size:12px;}
.summary-grid b{font-size:20px;color:var(--acc);}
#review-panel,.review-panel{margin-top:16px;border:1px solid var(--line);border-radius:var(--radius);background:#0e1a2e;padding:14px 20px;}
#review-list{margin:8px 0 0;padding-left:20px;}
#review-list li{margin:8px 0;}
.review-item{display:flex;gap:10px;align-items:center;flex-wrap:wrap;}
.r2tag{font-size:11px;color:var(--warn);border:1px solid #6b5a22;border-radius:999px;padding:1px 8px;}
.review-done{color:var(--ok);font-size:13px;}
.review-done-btn{border:1px solid var(--line);background:#0b1528;color:var(--txt);border-radius:9px;padding:5px 10px;font-size:13px;cursor:pointer;}
.review-fail{color:var(--bad);font-size:13px;}
.review-wait{color:var(--warn);font-size:13px;}
.review-summary{font-size:13px;font-weight:400;color:var(--acc);margin-left:8px;}
.retest-question{margin:12px 0;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:#08111f;}
.retest-question .stem,.retest-question .options{margin-top:0;}
.retest-feedback{margin:12px 0 0;padding:10px 12px;border-radius:10px;border:1px solid var(--line);font-size:14px;line-height:1.6;}
.retest-feedback[hidden]{display:none !important;}
.retest-feedback.pass{color:var(--ok);border-color:#246a63;background:#0b2a28;}
.retest-feedback.fail{color:var(--bad);border-color:#7a2c3b;background:#2b1119;}
.retest-feedback.warn{color:var(--warn);border-color:#6b5a22;background:#2a2410;}
.verdict-row{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:10px 0;}
.verdict{font-weight:700;border-radius:999px;padding:2px 10px;font-size:13px;border:1px solid var(--line);}
.verdict.ok{color:var(--ok);border-color:#246a63;background:#0b2a28;}
.verdict.bad{color:var(--bad);border-color:#7a2c3b;background:#2b1119;}
.verdict.blank{color:var(--warn);border-color:#6b5a22;background:#2a2410;}
.reason-box{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:10px 0;padding:10px 12px;border:1px dashed var(--line);border-radius:10px;background:#0b1528;}
.reason-select,.self-score{font:inherit;background:#08111f;color:var(--txt);border:1px solid var(--line);border-radius:8px;padding:5px 8px;}
.self-score{width:76px;}
.self-score-box{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:10px 0 4px;padding:10px 12px;border:1px dashed var(--line);border-radius:10px;background:#0b1528;}
.subsolutions{border-left:2px solid #1b2942;padding-left:14px;}
.subsolution{padding:6px 0;border-bottom:1px dashed #1b2942;}
.subsolution:last-child{border-bottom:0;}
.gapnote{margin:10px 0;padding:8px 12px;border:1px dashed var(--warn);border-radius:8px;color:var(--warn);font-size:13px;}
.result-card{margin-top:18px;}
footer{margin-top:24px;color:var(--dim);font-size:12px;text-align:center;line-height:1.7;}
@media (max-width:720px){body{padding:12px 8px 60px}.top,.card,.summary{padding:14px}.hero,.summary-grid{grid-template-columns:repeat(2,minmax(0,1fr))}h1{font-size:21px}.card{padding:14px 12px}.src-tag{margin-left:0;width:100%}.bottom-actions{position:sticky;bottom:6px}.qnav-btn{width:36px;height:34px}}
`;

const js = `
(function(){
  var STORAGE_KEY = "p209-v40-chem2024-exam-v1";
  var STATE_VERSION = "v40-chem2024-exam-v1";
  var DATA = JSON.parse(document.getElementById("exam-data").textContent);
  var QMAP = {};
  DATA.questions.forEach(function(q){ QMAP[q.question] = q; });
  var OBJECTIVE = DATA.questions.filter(function(q){ return q.answerKind === "single-choice"; });
  var SUBJECTIVE = DATA.questions.filter(function(q){ return q.answerKind === "reference-answer"; });
  var REASONS = { concept: "概念不清", reading: "审题失误", calculation: "计算失误", memory: "记忆偏差", method: "方法不当", other: "其他" };
  var body = document.body;
  var views = { entry: document.getElementById("view-entry"), exam: document.getElementById("view-exam"), result: document.getElementById("view-result") };
  var timerEl = document.getElementById("exam-timer");
  var timerStateEl = document.getElementById("timer-state");
  var progressEl = document.getElementById("exam-progress");
  var qnavEl = document.getElementById("qnav");
  var submitModal = document.getElementById("submit-modal");
  var restartModal = document.getElementById("restart-modal");
  var retestModal = document.getElementById("retest-modal");
  var retestQuestion = document.getElementById("retest-question");
  var retestFeedback = document.getElementById("retest-feedback");
  var retestSubmit = document.getElementById("retest-submit");
  var retestActiveQ = null;
  var tickHandle = null;

  function freshState(){
    return { version: "v40-chem2024-exam-v1", examId: DATA.exam.id, started: false, startedAt: null, deadlineAt: null, current: 1, choices: {}, texts: {}, submitted: false, submittedAt: null, selfScores: {}, reasons: {}, review: {} };
  }
  function loadState(){
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return freshState();
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== "v40-chem2024-exam-v1" || parsed.examId !== DATA.exam.id) return freshState();
      var base = freshState();
      Object.keys(base).forEach(function(k){ if (parsed[k] === undefined) parsed[k] = base[k]; });
      if (!parsed.review || typeof parsed.review !== "object" || Array.isArray(parsed.review)) parsed.review = {};
      return parsed;
    } catch (e) { return freshState(); }
  }
  function saveState(){
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }
  var state = loadState();

  function fmt(ms){
    var total = Math.max(0, Math.ceil(ms / 1000));
    var m = Math.floor(total / 60);
    var s = total % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }
  function remainingMs(){
    if (!state.started || !state.deadlineAt) return DATA.exam.durationMs;
    return Math.max(0, state.deadlineAt - Date.now());
  }
  function isAnswered(q){
    if (q.answerKind === "single-choice") return !!state.choices[q.question];
    if (!state.texts[q.question]) return false;
    return q.subQuestions.some(function(s){ return String(state.texts[q.question][s.no] || "").trim() !== ""; });
  }
  function answeredCount(){
    return DATA.questions.filter(isAnswered).length;
  }
  function renderChrome(){
    progressEl.textContent = "已答 " + answeredCount() + "/19";
    timerEl.textContent = state.submitted ? "已交卷" : fmt(remainingMs());
    timerStateEl.textContent = state.submitted ? "已交卷" : (state.started ? "计时中" : "未开始");
    Array.prototype.forEach.call(qnavEl.querySelectorAll(".qnav-btn"), function(btn){
      var n = Number(btn.getAttribute("data-goto"));
      var q = QMAP[n];
      btn.setAttribute("data-current", String(n === state.current));
      btn.setAttribute("data-answered", String(isAnswered(q)));
    });
  }
  function showExamCard(n){
    Array.prototype.forEach.call(document.querySelectorAll(".exam-card"), function(card){
      card.hidden = Number(card.getAttribute("data-exam-q")) !== n;
    });
    state.current = n;
    renderChrome();
  }
  function setView(name){
    Object.keys(views).forEach(function(k){ views[k].hidden = k !== name; });
    body.dataset.view = name;
  }
  function fillControlsFromState(){
    Array.prototype.forEach.call(document.querySelectorAll(".choice-input"), function(input){
      var q = Number(input.getAttribute("data-choice-q"));
      input.checked = state.choices[q] === input.value;
    });
    Array.prototype.forEach.call(document.querySelectorAll(".subq-text"), function(ta){
      var q = Number(ta.getAttribute("data-text-q"));
      var no = Number(ta.getAttribute("data-subq"));
      var val = state.texts[q] && state.texts[q][no] ? state.texts[q][no] : "";
      ta.value = val;
    });
    Array.prototype.forEach.call(document.querySelectorAll(".self-score"), function(input){
      var q = Number(input.getAttribute("data-self-q"));
      input.value = Number(state.selfScores[q] || 0);
    });
    Array.prototype.forEach.call(document.querySelectorAll(".reason-select"), function(sel){
      var q = Number(sel.getAttribute("data-reason-q"));
      sel.value = state.reasons[q] || "";
    });
  }
  function objectiveStats(){
    var correct = 0, wrong = 0, blank = 0, score = 0;
    OBJECTIVE.forEach(function(q){
      var choice = state.choices[q.question];
      if (!choice) blank += 1;
      else if (choice === q.answer) { correct += 1; score += q.score; }
      else wrong += 1;
    });
    return { correct: correct, wrong: wrong, blank: blank, score: score };
  }
  function subjectiveScore(){
    var sum = 0;
    SUBJECTIVE.forEach(function(q){
      var v = Number(state.selfScores[q.question] || 0);
      if (!isFinite(v) || v < 0) v = 0;
      if (v > q.score) v = q.score;
      sum += v;
    });
    return sum;
  }
  function reviewDueText(){
    var base = state.submittedAt ? new Date(state.submittedAt) : new Date();
    var due = new Date(base.getTime() + DATA.exam.review.dueOffsetHours * 60 * 60 * 1000);
    return due.getFullYear() + "-" + String(due.getMonth() + 1).padStart(2, "0") + "-" + String(due.getDate()).padStart(2, "0");
  }
  function reviewItems(){
    return OBJECTIVE.filter(function(q){ return state.choices[q.question] !== q.answer; });
  }
  function renderReview(){
    var list = document.getElementById("review-list");
    var items = reviewItems();
    var dueText = reviewDueText();
    var pending = 0, passed = 0;
    if (!items.length) {
      list.innerHTML = "<li>本次没有单选错题或未答题。</li>";
    } else {
      var html = "";
      items.forEach(function(q){
        var choice = state.choices[q.question];
        var kind = choice ? "错题" : "未答";
        var reason = state.reasons[q.question] ? REASONS[state.reasons[q.question]] : "未选错因";
        var rec = state.review[q.question] || { attempts: [], passed: false, passedAt: null };
        var n = rec.attempts ? rec.attempts.length : 0;
        var stateHtml;
        if (rec.passed) {
          passed += 1;
          stateHtml = '<span class="review-done">已通过 ✓ · 复测 ' + n + ' 次</span>';
        } else {
          pending += 1;
          var label = n ? "继续回炉复测" : "进入回炉复测";
          var statusTxt = n ? '<span class="review-fail">已复测 ' + n + ' 次 · 未通过</span>' : '<span class="review-wait">待回炉</span>';
          stateHtml = statusTxt + '<button type="button" class="review-done-btn" data-retest-open="' + q.question + '">' + label + '</button>';
        }
        html += '<li class="review-item" data-review-q="' + q.question + '"><b>Q' + q.question + ' ' + kind + '</b><span class="r2tag">R2_RELEARN</span><span>' + reason + ' · 原定复测 ' + dueText + '</span>' + stateHtml + '</li>';
      });
      list.innerHTML = html;
    }
    var summaryEl = document.getElementById("review-summary");
    if (summaryEl) summaryEl.textContent = "待回炉 " + pending + " · 已通过 " + passed;
    var lineEl = document.getElementById("res-review-line");
    if (lineEl) lineEl.textContent = "回炉复测：" + (items.length ? ("待回炉 " + pending + " 题 · 已通过 " + passed + " 题") : "本次无待回炉题") + "（本地隔离记录，不写 P-204，不等于官方掌握）";
  }
  function setRetestFeedback(kind, text){
    retestFeedback.hidden = false;
    retestFeedback.className = "retest-feedback " + kind;
    retestFeedback.textContent = text;
  }
  function closeRetest(){
    retestModal.hidden = true;
    retestActiveQ = null;
    retestQuestion.innerHTML = "";
    retestFeedback.hidden = true;
    retestFeedback.textContent = "";
    retestFeedback.className = "retest-feedback";
  }
  function openRetest(qNum){
    var src = document.getElementById("exam-q" + qNum);
    if (!src || !QMAP[qNum]) return;
    var rec = state.review[qNum] || { attempts: [], passed: false, passedAt: null };
    if (rec.passed) return;
    retestActiveQ = qNum;
    document.getElementById("retest-title").textContent = "回炉复测 · Q" + qNum + "（单选 " + QMAP[qNum].score + " 分）";
    var reason = state.reasons[qNum] ? REASONS[state.reasons[qNum]] : "未选错因";
    document.getElementById("retest-sub").textContent = "原定复测 " + reviewDueText() + " · 错因：" + reason + " · 隔离演练可随时重做；提交后显示正误并记录，点击「关闭」回到成绩页。";
    retestQuestion.innerHTML = "";
    var stem = src.querySelector(".stem");
    var opts = src.querySelector(".options");
    if (stem) retestQuestion.appendChild(stem.cloneNode(true));
    if (opts) {
      var clonedOpts = opts.cloneNode(true);
      Array.prototype.forEach.call(clonedOpts.querySelectorAll("input"), function(inp){
        inp.checked = false;
        inp.name = "retest-q" + qNum;
        inp.removeAttribute("data-choice-q");
        inp.removeAttribute("data-choice-value");
        inp.removeAttribute("data-choice-label");
        inp.classList.remove("choice-input");
      });
      retestQuestion.appendChild(clonedOpts);
    }
    retestFeedback.hidden = true;
    retestFeedback.textContent = "";
    retestFeedback.className = "retest-feedback";
    retestSubmit.disabled = false;
    retestSubmit.textContent = "提交复测";
    retestModal.hidden = false;
  }
  function submitRetest(){
    if (retestActiveQ === null) return;
    var qNum = retestActiveQ;
    var obj = QMAP[qNum];
    var selected = retestQuestion.querySelector('input[type="radio"]:checked');
    if (!selected) {
      setRetestFeedback("warn", "请先选择一个答案，再提交复测。");
      return;
    }
    var choice = selected.value;
    var correct = choice === obj.answer;
    var rec = state.review[qNum] || { attempts: [], passed: false, passedAt: null };
    if (!rec.attempts) rec.attempts = [];
    rec.attempts.push({ choice: choice, correct: correct, at: Date.now() });
    if (correct) { rec.passed = true; rec.passedAt = Date.now(); }
    state.review[qNum] = rec;
    saveState();
    Array.prototype.forEach.call(retestQuestion.querySelectorAll('input[type="radio"]'), function(inp){ inp.checked = false; });
    if (correct) {
      setRetestFeedback("pass", "通过：你的答案 " + choice + "，正确答案 " + obj.answer + "；第 " + rec.attempts.length + " 次复测通过，已记录本地回炉通过。");
      retestSubmit.disabled = true;
      retestSubmit.textContent = "已通过";
    } else {
      setRetestFeedback("fail", "未通过：你的答案 " + choice + "，正确答案 " + obj.answer + "；第 " + rec.attempts.length + " 次复测未通过，建议回看解析后再次复测。");
      retestSubmit.disabled = false;
      retestSubmit.textContent = "再次提交复测";
    }
    renderReview();
  }
  function renderResult(){
    var stats = objectiveStats();
    var self = subjectiveScore();
    document.getElementById("res-objective").textContent = stats.score + " / 45";
    document.getElementById("res-subjective").textContent = self + " / 55";
    document.getElementById("res-total").textContent = (stats.score + self) + " / 100";
    document.getElementById("res-correct").textContent = "对 " + stats.correct + " · 错 " + stats.wrong + " · 未答 " + stats.blank;
    document.getElementById("res-status").textContent = "单选自动判分口径：每题 3 分，答对得分，错答/未答 0 分；简答题不自动判分，只按整题自评，满分 " + DATA.paper.totalScore + " 分。";
    Array.prototype.forEach.call(document.querySelectorAll("[data-verdict-q]"), function(el){
      var q = Number(el.getAttribute("data-verdict-q"));
      var obj = QMAP[q];
      var choice = state.choices[q];
      var cls = "blank", txt = "未作答";
      if (choice) { if (choice === obj.answer) { cls = "ok"; txt = "正确"; } else { cls = "bad"; txt = "错误"; } }
      el.className = "verdict " + cls;
      el.textContent = txt;
      var your = document.querySelector("[data-your-q=\\"" + q + "\\"]");
      if (your) your.textContent = choice || "—";
      var box = document.querySelector("[data-reason-box-q=\\"" + q + "\\"]");
      if (box) box.hidden = cls === "ok";
    });
    Array.prototype.forEach.call(document.querySelectorAll(".self-score"), function(input){
      var q = Number(input.getAttribute("data-self-q"));
      input.value = Number(state.selfScores[q] || 0);
    });
    Array.prototype.forEach.call(document.querySelectorAll(".reason-select"), function(sel){
      var q = Number(sel.getAttribute("data-reason-q"));
      sel.value = state.reasons[q] || "";
    });
    renderReview();
  }
  function showResult(){
    setView("result");
    renderChrome();
    renderResult();
    window.scrollTo(0, 0);
  }
  function openSubmitModal(){
    var uObj = OBJECTIVE.filter(function(q){ return !state.choices[q.question]; }).length;
    var uSub = 0;
    SUBJECTIVE.forEach(function(q){
      q.subQuestions.forEach(function(s){
        var val = state.texts[q.question] && state.texts[q.question][s.no] ? String(state.texts[q.question][s.no]).trim() : "";
        if (!val) uSub += 1;
      });
    });
    document.getElementById("submit-modal-text").textContent = "客观题未答 " + uObj + " 题；主观题未填 " + uSub + " 个小问。主观题不自动判分，提交后对照参考答案自评；交卷后计时停止。";
    submitModal.hidden = false;
  }
  function closeSubmitModal(){ submitModal.hidden = true; }
  function submitExam(){
    if (state.submitted) return;
    state.submitted = true;
    state.submittedAt = Date.now();
    saveState();
    closeSubmitModal();
    showResult();
  }
  function startExam(){
    if (state.submitted) return;
    state.started = true;
    if (!state.startedAt) { state.startedAt = Date.now(); state.deadlineAt = state.startedAt + DATA.exam.durationMs; }
    saveState();
    setView("exam");
    showExamCard(state.current || 1);
    renderChrome();
    window.scrollTo(0, 0);
  }
  function tick(){
    if (state.started && !state.submitted) {
      if (remainingMs() <= 0) {
        state.submitted = true;
        state.submittedAt = Date.now();
        saveState();
        closeSubmitModal();
        showResult();
        return;
      }
      timerEl.textContent = fmt(remainingMs());
      timerStateEl.textContent = "计时中";
    }
  }
  function resetAll(){
    state = freshState();
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    restartModal.hidden = true;
    closeRetest();
    fillControlsFromState();
    setView("entry");
    renderChrome();
    window.scrollTo(0, 0);
  }
  function showEntry(){
    setView("entry");
    renderChrome();
  }

  document.getElementById("btn-start").addEventListener("click", startExam);
  document.getElementById("btn-submit").addEventListener("click", openSubmitModal);
  document.getElementById("cancel-submit").addEventListener("click", closeSubmitModal);
  document.getElementById("confirm-submit").addEventListener("click", submitExam);
  document.getElementById("btn-restart").addEventListener("click", function(){ restartModal.hidden = false; });
  document.getElementById("cancel-restart").addEventListener("click", function(){ restartModal.hidden = true; });
  document.getElementById("confirm-restart").addEventListener("click", resetAll);
  document.getElementById("review-list").addEventListener("click", function(ev){
    var btn = ev.target.closest("[data-retest-open]");
    if (!btn) return;
    openRetest(Number(btn.getAttribute("data-retest-open")));
  });
  document.getElementById("retest-close").addEventListener("click", closeRetest);
  document.getElementById("retest-submit").addEventListener("click", submitRetest);
  document.getElementById("btn-prev").addEventListener("click", function(){
    var n = Math.max(1, (state.current || 1) - 1);
    showExamCard(n); saveState();
  });
  document.getElementById("btn-next").addEventListener("click", function(){
    var n = Math.min(19, (state.current || 1) + 1);
    showExamCard(n); saveState();
  });
  qnavEl.addEventListener("click", function(ev){
    var btn = ev.target.closest(".qnav-btn");
    if (!btn) return;
    showExamCard(Number(btn.getAttribute("data-goto")));
    saveState();
  });
  document.getElementById("exam-card-list").addEventListener("change", function(ev){
    var input = ev.target.closest(".choice-input");
    if (!input) return;
    var q = Number(input.getAttribute("data-choice-q"));
    state.choices[q] = input.value;
    saveState();
    renderChrome();
  });
  document.getElementById("exam-card-list").addEventListener("input", function(ev){
    var ta = ev.target.closest(".subq-text");
    if (!ta) return;
    var q = Number(ta.getAttribute("data-text-q"));
    var no = Number(ta.getAttribute("data-subq"));
    if (!state.texts[q]) state.texts[q] = {};
    state.texts[q][no] = ta.value;
    saveState();
    renderChrome();
  });
  document.getElementById("result-list").addEventListener("input", function(ev){
    var input = ev.target.closest(".self-score");
    if (!input) return;
    var q = Number(input.getAttribute("data-self-q"));
    var max = QMAP[q].score;
    var v = Math.round(Number(input.value || 0));
    if (!isFinite(v) || v < 0) v = 0;
    if (v > max) { v = max; input.value = max; }
    state.selfScores[q] = v;
    saveState();
    renderResult();
  });
  document.getElementById("result-list").addEventListener("change", function(ev){
    var sel = ev.target.closest(".reason-select");
    if (!sel) return;
    var q = Number(sel.getAttribute("data-reason-q"));
    state.reasons[q] = sel.value;
    saveState();
    renderReview();
  });
  document.addEventListener("keydown", function(ev){
    if (ev.key === "Escape") { closeSubmitModal(); restartModal.hidden = true; closeRetest(); }
    if (!retestModal.hidden) return;
    if (body.dataset.view === "exam" && !submitModal.hidden) return;
    if (body.dataset.view === "exam" && ev.key === "ArrowLeft") { var l = Math.max(1, (state.current || 1) - 1); showExamCard(l); saveState(); }
    if (body.dataset.view === "exam" && ev.key === "ArrowRight") { var r = Math.min(19, (state.current || 1) + 1); showExamCard(r); saveState(); }
  });

  fillControlsFromState();
  renderChrome();
  if (state.submitted) showResult();
  else if (state.started) { setView("exam"); showExamCard(state.current || 1); renderChrome(); }
  else showEntry();
  tickHandle = setInterval(tick, 250);
})();
`;

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>P-209 · 2024 湖北化学 · 限时模考与回炉复测闭环（v40 隔离样板）</title>
<style>${css}</style>
</head>
<body data-view="entry">
<div class="wrap">
<header class="top">
<p class="kicker">P-209 · v40 隔离试跑 · 2024 湖北化学 HB-016 · 限时模考与回炉复测闭环</p>
<h1>2024 湖北化学 · 75 分钟限时模考与回炉复测</h1>
<p class="sub">${sourceSummary} · 单选 45 分自动判分 + 简答 55 分对照参考答案自评 + 错题回炉复测 · 题目数据来自 v37 冻结候选（只读）</p>
</header>

<section id="view-entry" class="view" aria-label="入口">
<div class="hero">
<div class="stat"><b>19</b><span>题（15 单选 + 4 简答）</span></div>
<div class="stat"><b>100</b><span>分（45 + 55）</span></div>
<div class="stat"><b>75:00</b><span>限时，交卷即停</span></div>
<div class="stat"><b>325</b><span>张原图（题面/解析）</span></div>
</div>
<div class="notice">
真实题源：${esc(src.paper.sourceTitle)}（HB-016，2024 年湖北卷化学）。本页为隔离样板：单选自动判分，简答题只提供参考答案、解析与整题自评（不自动给分、不编造小问分值）；错题/未答单选生成次日复测的本地回炉清单，并可在清单里<b>重做原题、提交复测、记录每次选择与是否通过</b>；所有记录仅写浏览器 localStorage，<b>不写 P-204、不写正式产品，不等同于官方掌握</b>。未设置考试日期，本页不显示“离考试还有几天”。本页离线运行，不加载外部资源。
</div>
<div class="entry-cta">
<button id="btn-start" class="primary" type="button">开始考试（75:00）</button>
<span class="meta">开始后计时；刷新页面自动恢复进度与计时。</span>
</div>
<details class="src" open><summary>评分与数据口径（点开/收起）</summary>
<p class="meta">1. 单选：15 题 × 3 分 = 45 分，答对得 3 分，错答/未答 0 分；答案序列 ${PINS.answers}，每个答案均已对照 v37 的数据字段与解析。</p>
<p class="meta">2. 简答：Q16 13 分、Q17 14 分、Q18 14 分、Q19 14 分，共 55 分；只做整题自评（0—题分），不拆小问分值，不把自评写成客观得分。</p>
<p class="meta">3. 缺口原样保留：Q18 解析缺（3）、Q19 解析缺（1）（4），页面显示源缺口提示，未臆补。</p>
<p class="meta">4. 回炉复测（v40 新增）：错题/未答单选可点「进入回炉复测」重做原题；每次提交记录选择、正误与时间，答对即记本地回炉通过，答错可继续复测。原定复测日按交卷后 24 小时显示；隔离演练随时可做，通过记录只存本机 localStorage。</p>
<p class="meta">5. 数据：${esc(src.schema)} · ${esc(src.version)} · ${esc(src.status)}；本页由 scripts/build.mjs 从 v37 只读构建，输出确定性可复跑。</p>
</details>
</section>

<section id="view-exam" class="view" aria-label="作答" hidden>
<div class="exambar">
<div><b id="exam-progress">已答 0/19</b> · <span id="timer-state">未开始</span></div>
<div class="timer" id="exam-timer">75:00</div>
</div>
<nav class="qnav" id="qnav" aria-label="题目导航">${qnav}</nav>
<div id="exam-card-list">
${examCards}
</div>
<div class="bottom-actions">
<button id="btn-prev" class="ghost" type="button">上一题</button>
<button id="btn-next" class="ghost" type="button">下一题</button>
<span class="spacer"></span>
<button id="btn-submit" class="primary" type="button">交卷</button>
</div>
</section>

<section id="view-result" class="view" aria-label="成绩与解析" hidden>
<div class="summary">
<h2>交卷结果</h2>
<div class="summary-grid">
<div><span>单选自动判分</span><b id="res-objective">0 / 45</b></div>
<div><span>简答自评</span><b id="res-subjective">0 / 55</b></div>
<div><span>总分</span><b id="res-total">0 / 100</b></div>
<div><span>单选统计</span><b id="res-correct">—</b></div>
</div>
<p class="meta" id="res-status"></p>
<p class="meta" id="res-review-line"></p>
</div>
<div class="review-panel" id="review-panel">
<h2>待回炉清单（本地隔离）<span class="review-summary" id="review-summary">待回炉 0 · 已通过 0</span></h2>
<p class="meta">规则：单选错题/未答题 → R2_RELEARN，原定次日复测。点「进入回炉复测」重做原题，每次提交记录选择、正误与时间；答对记本地回炉通过，答错可继续复测。只写本机 localStorage，不写 P-204，不等于官方掌握。</p>
<ul id="review-list"></ul>
</div>
<h2>逐题结果与解析</h2>
<div id="result-list">
${resultCards}
</div>
<div class="entry-cta"><button id="btn-restart" class="ghost" type="button">重新作答（清空本机记录）</button></div>
</section>

<footer>
P-209 · v40 隔离试跑 · 数据只读自 v37 冻结候选（schema ${esc(src.schema)} · ${esc(src.version)}）· 325 张原图原样拷贝 · 页面离线自包含、不加载外部资源 · 第74棒
</footer>
</div>

<div class="modal" id="retest-modal" hidden role="dialog" aria-modal="true" aria-labelledby="retest-title">
<div class="modal-card wide">
<h2 id="retest-title">回炉复测</h2>
<p class="meta" id="retest-sub"></p>
<div class="retest-question" id="retest-question"></div>
<div class="retest-feedback" id="retest-feedback" hidden></div>
<div class="modal-actions"><button id="retest-close" class="ghost" type="button">关闭</button><button id="retest-submit" class="primary" type="button">提交复测</button></div>
</div>
</div>
<div class="modal" id="submit-modal" hidden role="dialog" aria-modal="true" aria-labelledby="submit-modal-title">
<div class="modal-card">
<h2 id="submit-modal-title">确认交卷</h2>
<p id="submit-modal-text"></p>
<div class="modal-actions"><button id="cancel-submit" class="ghost" type="button">继续作答</button><button id="confirm-submit" class="primary" type="button">确认交卷</button></div>
</div>
</div>
<div class="modal" id="restart-modal" hidden role="dialog" aria-modal="true" aria-labelledby="restart-modal-title">
<div class="modal-card">
<h2 id="restart-modal-title">重新作答？</h2>
<p class="meta">将清空本机的作答、自评、错因与回炉记录，计时从 75:00 重新开始。此操作不可撤销。</p>
<div class="modal-actions"><button id="cancel-restart" class="ghost" type="button">取消</button><button id="confirm-restart" class="primary" type="button">确认清空并重来</button></div>
</div>
</div>

<script id="exam-data" type="application/json">${JSON.stringify(model).replace(/</g, '\\u003c')}</script>
<script>${js}</script>
</body>
</html>
`;

fs.writeFileSync(OUT_DATA, JSON.stringify(model, null, 2) + '\n', 'utf8');
fs.writeFileSync(OUT_HTML, html, 'utf8');

const dataHash = sha256(fs.readFileSync(OUT_DATA));
const htmlHash = sha256(fs.readFileSync(OUT_HTML));
const report = {
  schema: 'p209/exam-build-report/v1',
  builtAt: BASE_DATE,
  result: 'PASS',
  input: { v37Data: { bytes: srcBuf.length, sha256: PINS.v37Data.sha256 }, assets: { files: assetNames.length, bytes: assetBytes, manifestSha256: manifestSha } },
  output: {
    data: { path: 'data/exam-model-v1.json', bytes: fs.statSync(OUT_DATA).size, sha256: dataHash },
    html: { path: 'index.html', bytes: fs.statSync(OUT_HTML).size, sha256: htmlHash },
    assets: { files: assetNames.length, bytes: assetBytes },
  },
  counts: {
    questions: questions.length,
    singleChoice: 15,
    freeResponse: 4,
    subQuestions: questions.reduce((a, q) => a + q.subQuestions.length, 0),
    images: imageBlocks.length,
    totalScore: 100,
    durationMinutes: 75,
    answerKey,
  },
  features: { examLoop: true, reviewRetest: true },
};
fs.writeFileSync(OUT_REPORT, JSON.stringify(report, null, 2) + '\n', 'utf8');

console.log('P209_V40_EXAM_BUILD OK');
console.log('data   ', OUT_DATA, fs.statSync(OUT_DATA).size, dataHash.slice(0, 16));
console.log('html   ', OUT_HTML, fs.statSync(OUT_HTML).size, htmlHash.slice(0, 16));
console.log('assets ', assetNames.length, assetBytes, manifestSha.slice(0, 16));
console.log('counts ', JSON.stringify(report.counts));
