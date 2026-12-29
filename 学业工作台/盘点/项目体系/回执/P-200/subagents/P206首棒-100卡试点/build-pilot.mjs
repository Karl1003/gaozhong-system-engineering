// P-206 首棒 · 100 卡试点迁移 dry-run 原型
// 只读 content/knowledge 源卡 → 生成本目录 pilot-100.draft.json；默认 dry-run 不写文件；--write 才写本目录
// 绝不写 content/；记录 44 个源文件 sha256 前后一致
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WS = path.resolve(HERE, '../../../../../..'); // 学业工作台
const ARGS = new Set(process.argv.slice(2));
const WRITE = ARGS.has('--write');
const SAMPLE_PATH = path.join(HERE, 'sample-100.json');
const SCHEMA_PATH = path.join(HERE, 'schema.v0.1.json');
const OUT_PATH = path.join(HERE, 'pilot-100.draft.json');
const BUILD_DATE = '2026-12-29';

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

function listSourceFiles() {
  const dir = path.join(WS, 'content/knowledge/boards');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => 'content/knowledge/boards/' + f);
  files.push('content/knowledge/unassigned.json');
  return files;
}

function hashSourceFiles() {
  const out = {};
  for (const rel of listSourceFiles()) {
    const abs = path.join(WS, rel);
    const buf = fs.readFileSync(abs);
    out[rel] = { bytes: buf.length, sha256: sha256(buf) };
  }
  return out;
}

function loadSourceCards() {
  const map = new Map();
  const dir = path.join(WS, 'content/knowledge/boards');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    for (const c of j.cards || []) map.set(c.id, { file: 'content/knowledge/boards/' + f, subject: j.board.subject, boardId: j.board.id, card: c });
  }
  const un = JSON.parse(fs.readFileSync(path.join(WS, 'content/knowledge/unassigned.json'), 'utf8'));
  for (const c of un.cards || []) map.set(c.id, { file: 'content/knowledge/unassigned.json', subject: '未分科', boardId: 'unassigned', card: c });
  return map;
}

// 顶层切分：括号/引号内不切
function splitTop(s, seps) {
  const out = [];
  let cur = '';
  let depth = 0;
  const open = '（(「“《【';
  const close = '）)」”》】';
  for (const ch of s) {
    if (open.includes(ch)) depth++;
    else if (close.includes(ch)) depth = Math.max(0, depth - 1);
    if (depth === 0 && seps.includes(ch)) { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean);
}

function extractFields(ga) {
  const sentences = splitTop(ga, '。');
  const steps = [];
  const pitfalls = [];
  const introClauses = [];
  sentences.forEach((sent, si) => {
    const cls = splitTop(sent, '；');
    let state = 'intro';
    const buf = { steps: '', pit: '', pitMode: null };
    for (const c of cls) {
      if (c.includes('关键一步是')) {
        state = 'steps';
        buf.steps += c.slice(c.indexOf('关键一步是') + 5).replace(/^[\s，,：:]/, '');
        continue;
      }
      if (c.includes('常见易错是')) {
        state = 'pit';
        buf.pit += c.slice(c.indexOf('常见易错是') + 5).replace(/^[\s，,：:]/, '');
        buf.pitMode = buf.pitMode || 'dunhao';
        continue;
      }
      if (c.includes('易错：') || c.includes('易错:')) {
        state = 'pit';
        buf.pit += c.slice(c.search(/易错[：:]/) + 3).replace(/^[\s，,：:]/, '');
        buf.pitMode = buf.pitMode || 'clause';
        continue;
      }
      if (c.includes('易错在')) {
        state = 'pit';
        buf.pit += c.slice(c.indexOf('易错在') + 3).replace(/^[\s，,：:]/, '');
        buf.pitMode = buf.pitMode || 'clause';
        continue;
      }
      if (c.startsWith('边界：') || c.startsWith('边界:')) {
        state = 'pit';
        buf.pit += c.replace(/^边界[：:]\s*/, '');
        buf.pitMode = buf.pitMode || 'clause';
        continue;
      }
      if (state === 'steps') buf.steps += '；' + c;
      else if (state === 'pit') buf.pit += '；' + c;
      else if (si === 0 || c.includes('题型')) introClauses.push(c);
    }
    if (buf.steps) {
      for (const p of splitTop(buf.steps, '，,；')) {
        const t = p.replace(/^(再|并|然后|最后|先)/, '').trim();
        if (t) steps.push({ text: t, evidence: t });
      }
    }
    if (buf.pit) {
      const parts = buf.pitMode === 'dunhao'
        ? splitTop(buf.pit, '、')
        : buf.pit.split(/[；;]/).flatMap((x) => x.split(/，以及/));
      for (const p of parts) {
        const t = p.trim();
        if (t.length >= 2) pitfalls.push({ text: t, evidence: t });
      }
    }
  });

  // 考察角度：首句载体段 + 题型段
  const typeClause = introClauses.find((c) => c.includes('题型'));
  const carrier = introClauses.filter((c) => c !== typeClause).slice(0, 2);
  const ang = [...carrier, typeClause].filter(Boolean).filter((x) => x.length >= 4);
  const angles = (ang.length ? ang : introClauses.slice(0, 1)).map((t) => ({ text: t, evidence: t }));

  // 母题：带设问线索的引号题干 → 含「题干」分句 → 首句
  const qs = [];
  const qre = /「[^「」]{2,80}」|“[^“”]{2,80}”/g;
  let m;
  while ((m = qre.exec(ga))) {
    const inner = m[0].slice(1, -1).trim();
    if (inner.length >= 2 && (/[？?]/.test(inner) || /(下列|什么|正确的是|不正确|多少|哪|求|若|设|是否|如何|能否|为什么|几|哪些)/.test(inner))) {
      qs.push({ text: inner, evidence: m[0] });
    }
  }
  let motherQuestions = qs.slice(0, 2);
  if (!motherQuestions.length) {
    const tc = splitTop(sentences[0] || ga, '；').find((c) => c.includes('题干'));
    if (tc) motherQuestions = [{ text: tc, evidence: tc }];
    else if (introClauses[0]) motherQuestions = [{ text: introClauses[0], evidence: introClauses[0] }];
  }

  // 示例：首句/题型段中带示例线索的逐字片段
  const ex = [];
  for (const c of introClauses) {
    for (const f of splitTop(c, '，,、')) {
      if (f.length >= 4 && /(「|“|如|例|情境|图|表|数据)/.test(f)) ex.push(f);
    }
  }
  const examples = ex.slice(0, 3).map((t) => ({ text: t, evidence: t }));

  const fields = { angles, steps, template: null, pitfalls, motherQuestions, examples };
  if (steps.length >= 1) {
    const parts = steps.map((s) => s.text);
    fields.template = { text: parts.join(' → '), parts };
  } else {
    fields.stepsMissingReason = '原文无「关键一步是」步骤句；不补写步骤';
  }
  if (!pitfalls.length) fields.pitfallsMissingReason = '原文无「常见易错」或「易错/边界」段；不编造';
  if (!motherQuestions.length) fields.motherQuestionsMissingReason = '原文无引号题干且无「题干」分句；不自造母题';
  if (!examples.length) fields.examplesMissingReason = '原文未列举具体示例片段；不补写';
  return fields;
}

function main() {
  const schema = JSON.parse(fs.readFileSync(SCHEMA_PATH, 'utf8'));
  const sample = JSON.parse(fs.readFileSync(SAMPLE_PATH, 'utf8'));
  const before = hashSourceFiles();
  const cards = loadSourceCards();

  const items = [];
  for (const s of sample.items) {
    const hit = cards.get(s.cardId);
    if (!hit) throw new Error('源卡缺失: ' + s.cardId);
    const c = hit.card;
    const g = c.gsrc || {};
    const ga = String(g.gaokao ?? '');
    if (ga.length !== s.gaokaoLen) throw new Error('长度不一致: ' + s.cardId + ' sample=' + s.gaokaoLen + ' now=' + ga.length);
    if (ga.length <= 150) throw new Error('不满足 >150: ' + s.cardId);
    const fields = extractFields(ga);
    items.push({
      schema: schema.schema,
      id: 'P206-EXAM-' + String(s.slot).padStart(4, '0'),
      cardId: s.cardId,
      name: c.disp_name,
      subject: hit.subject,
      boardId: hit.boardId,
      source: {
        file: hit.file,
        cardId: s.cardId,
        field: 'gsrc.gaokao',
        anchor: c.anchor ?? '',
        disp: c.disp ?? '',
        src_type: g.src_type ?? '',
        src_name: g.src_name ?? '',
        note: g.note ?? ''
      },
      original: {
        gaokao: ga,
        value: g.value ?? '',
        note: g.note ?? '',
        src_type: g.src_type ?? '',
        src_name: g.src_name ?? ''
      },
      flags: {
        noKeyStepPhrase: !ga.includes('关键一步是'),
        noCommonPitfallPhrase: !ga.includes('常见易错是'),
        noQuote: !ga.includes('「') && !ga.includes('“')
      },
      fields,
      reviewStatus: '待核'
    });
  }

  const after = hashSourceFiles();
  const unchanged = JSON.stringify(before) === JSON.stringify(after);
  if (!unchanged) throw new Error('源文件在构建过程中发生变化，中止');
  // 确认所有输出路径都在本目录
  if (path.dirname(OUT_PATH) !== HERE) throw new Error('输出路径越界');

  const stats = { stepsMissing: 0, stepsSingle: 0, pitfallsMissing: 0, motherMissing: 0, examplesMissing: 0, noKeyStepPhrase: 0, noCommonPitfallPhrase: 0, noQuote: 0 };
  for (const it of items) {
    if (!it.fields.steps.length) stats.stepsMissing++;
    if (it.fields.steps.length === 1) stats.stepsSingle++;
    if (!it.fields.pitfalls.length) stats.pitfallsMissing++;
    if (!it.fields.motherQuestions.length) stats.motherMissing++;
    if (!it.fields.examples.length) stats.examplesMissing++;
    if (it.flags.noKeyStepPhrase) stats.noKeyStepPhrase++;
    if (it.flags.noCommonPitfallPhrase) stats.noCommonPitfallPhrase++;
    if (it.flags.noQuote) stats.noQuote++;
  }

  const pilot = {
    schema: schema.schema,
    meta: {
      project: 'P-206',
      title: '100 卡考法结构化试点草案（dry-run 原型产物）',
      version: '0.1.0-draft',
      buildDate: BUILD_DATE,
      mode: WRITE ? 'write' : 'dry-run',
      sampleFile: 'sample-100.json',
      recordCount: items.length,
      sourceHashesBefore: before,
      sourceHashesAfter: after,
      sourceHashesUnchanged: unchanged,
      extractionRule: '原文分句 → 考察角度/解题步骤/模板/易错/母题/示例 逐字切片；缺失只填 *MissingReason；空造=0',
      stats
    },
    items
  };

  if (!WRITE) {
    console.log('build-pilot: DRY-RUN（未写文件；加 --write 才写 pilot-100.draft.json）');
    console.log('records=' + items.length + ' sourceFiles=' + Object.keys(before).length + ' sourceHashesUnchanged=' + unchanged);
    console.log('stats=' + JSON.stringify(stats));
    return;
  }
  fs.writeFileSync(OUT_PATH, JSON.stringify(pilot, null, 2) + '\n', 'utf8');
  console.log('build-pilot: WROTE ' + path.basename(OUT_PATH) + ' bytes=' + fs.statSync(OUT_PATH).size);
  console.log('records=' + items.length + ' sourceFiles=' + Object.keys(before).length + ' sourceHashesUnchanged=' + unchanged);
  console.log('stats=' + JSON.stringify(stats));
}

main();