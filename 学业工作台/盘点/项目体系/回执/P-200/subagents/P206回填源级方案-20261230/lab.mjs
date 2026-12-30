import fs from 'node:fs';

export const WS = 'E:/高中系统工程/学业工作台';

export function loadBoardCards() {
  const map = new Map();
  const dir = `${WS}/content/knowledge/boards`;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    const j = JSON.parse(fs.readFileSync(`${dir}/${f}`, 'utf8'));
    for (const c of j.cards || []) map.set(c.id, { file: `content/knowledge/boards/${f}`, subject: j.board.subject, boardId: j.board.id, card: c });
  }
  const un = JSON.parse(fs.readFileSync(`${WS}/content/knowledge/unassigned.json`, 'utf8'));
  for (const c of un.cards || []) map.set(c.id, { file: 'content/knowledge/unassigned.json', subject: '未分科', boardId: 'unassigned', card: c });
  return map;
}

export function loadRecords() {
  const out = [];
  const dir = `${WS}/content/knowledge/exam-structured`;
  for (const code of ['YW', 'SX', 'YY', 'WL', 'HX', 'SW', 'unassigned']) {
    const doc = JSON.parse(fs.readFileSync(`${dir}/${code}.json`, 'utf8'));
    out.push(...doc.records);
  }
  return out;
}

export function norm(s) { return String(s ?? '').replace(/\s+/g, ' ').trim(); }
export function isSub(hay, needle) { const n = norm(needle); return n.length > 0 && norm(hay).includes(n); }

export function splitTop(s, seps, opts = {}) {
  const pairs = [['（', '）'], ['(', ')'], ['「', '」'], ['“', '”'], ['《', '》'], ['【', '】']];
  if (opts.brackets) pairs.push(['[', ']']);
  const tracked = new Set(); const closes = new Set();
  for (const [o, c] of pairs) {
    const co = s.split(o).length - 1; const cc = s.split(c).length - 1;
    if (co > 0 && co === cc) { tracked.add(o); closes.add(c); }
  }
  const out = []; let cur = ''; let depth = 0;
  for (const ch of s) {
    if (tracked.has(ch)) depth++;
    else if (closes.has(ch)) depth = Math.max(0, depth - 1);
    if (depth === 0 && seps.includes(ch)) { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean);
}

export function splitSteps(text, opts) {
  if (!opts.brackets) {
    return splitTop(text, '，,；', { brackets: false }).map((p) => p.replace(/^(再|并|然后|最后|先)/, '').trim()).filter(Boolean);
  }
  const pairs = [['（', '）'], ['(', ')'], ['「', '」'], ['“', '”'], ['《', '》'], ['【', '】'], ['[', ']']];
  const tracked = new Set(); const closes = new Set();
  for (const [o, c] of pairs) {
    const co = text.split(o).length - 1; const cc = text.split(c).length - 1;
    if (co > 0 && co === cc) { tracked.add(o); closes.add(c); }
  }
  const out = []; let cur = ''; let depth = 0; let colonMode = false;
  const spans = (opts.stepProtect || []).map((sp) => { const s = text.indexOf(sp); return s < 0 ? null : [s, s + sp.length]; }).filter(Boolean);
  const isProtected = (i) => spans.some(([s, e]) => i >= s && i < e);
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (tracked.has(ch)) depth++;
    else if (closes.has(ch)) depth = Math.max(0, depth - 1);
    if (depth === 0 && ch === '：') colonMode = true;
    let doSplit = false;
    if (depth === 0 && '，,；;'.includes(ch) && !isProtected(i)) {
      const next = text[i + 1] ?? '';
      if (ch === '；' || ch === ';') doSplit = true;
      else if (opts.colonMerge && colonMode) doSplit = false;
      else if (opts.mergeJi && next === '即') doSplit = false;
      else doSplit = true;
    }
    if (doSplit) { out.push(cur); cur = ''; colonMode = false; }
    else cur += ch;
  }
  out.push(cur);
  return out.map((x) => x.trim().replace(/^(再|并|然后|最后|先)/, '').trim()).filter(Boolean);
}

export function extractCustom(ga, opts = {}) {
  const split = (s, seps) => splitTop(s, seps, { brackets: !!opts.brackets });
  const sentences = split(ga, '。');
  const steps = []; const pitfalls = []; const introClauses = [];
  sentences.forEach((sent, si) => {
    const cls = split(sent, '；');
    let state = 'intro';
    const buf = { steps: '', pit: '', pitMode: null };
    for (const c of cls) {
      if (c.includes('关键一步是')) { state = 'steps'; buf.steps += c.slice(c.indexOf('关键一步是') + 5).replace(/^[\s，,：:]/, ''); continue; }
      if (c.includes('常见易错是')) { state = 'pit'; buf.pit += c.slice(c.indexOf('常见易错是') + 5).replace(/^[\s，,：:]/, ''); buf.pitMode = buf.pitMode || 'dunhao'; continue; }
      if (c.includes('易错：') || c.includes('易错:')) { state = 'pit'; buf.pit += c.slice(c.search(/易错[：:]/) + 3).replace(/^[\s，,：:]/, ''); buf.pitMode = buf.pitMode || 'clause'; continue; }
      if (c.includes('易错在')) { state = 'pit'; buf.pit += c.slice(c.indexOf('易错在') + 3).replace(/^[\s，,：:]/, ''); buf.pitMode = buf.pitMode || 'clause'; continue; }
      if (c.startsWith('边界：') || c.startsWith('边界:')) { state = 'pit'; buf.pit += c.replace(/^边界[：:]\s*/, ''); buf.pitMode = buf.pitMode || 'clause'; continue; }
      if (state === 'steps') buf.steps += '；' + c;
      else if (state === 'pit') buf.pit += '；' + c;
      else if (si === 0 || c.includes('题型')) introClauses.push(c);
    }
    if (buf.steps) {
      for (const p of splitSteps(buf.steps, opts)) {
        if (p) steps.push({ text: p, evidence: p });
      }
    }
    if (buf.pit) {
      let parts;
      if (buf.pitMode === 'dunhao') {
        if (opts.pitSemi && buf.pit.includes('；')) parts = split(buf.pit, '；');
        else parts = split(buf.pit, '、');
      } else {
        parts = buf.pit.split(/[；;]/).flatMap((x) => x.split(/，以及/));
      }
      for (const p of parts) { const t = p.trim(); if (t.length >= 2) pitfalls.push({ text: t, evidence: t }); }
    }
  });
  const typeClause = introClauses.find((c) => c.includes('题型'));
  const carrier = introClauses.filter((c) => c !== typeClause).slice(0, 2);
  const ang = [...carrier, typeClause].filter(Boolean).filter((x) => x.length >= 4);
  const angles = (ang.length ? ang : introClauses.slice(0, 1)).map((t) => ({ text: t, evidence: t }));

  const qs = [];
  const qre = /「[^「」]{2,80}」|“[^“”]{2,80}”/g;
  let m;
  while ((m = qre.exec(ga))) {
    const inner = m[0].slice(1, -1).trim();
    if (inner.length >= 2 && (/[？?]/.test(inner) || /(下列|什么|正确的是|不正确|多少|哪|求|若|设|是否|如何|能否|为什么|几|哪些)/.test(inner))) qs.push({ text: inner, evidence: m[0] });
  }
  let motherQuestions = qs.slice(0, 2);
  if (!motherQuestions.length) {
    const tc = split(sentences[0] || ga, '；').find((c) => c.includes('题干'));
    if (tc) motherQuestions = [{ text: tc, evidence: tc }];
    else if (introClauses[0]) motherQuestions = [{ text: introClauses[0], evidence: introClauses[0] }];
  }
  const ex = [];
  for (const c of introClauses) {
    if (opts.examplesWhole) {
      if (/(「|“|如|例|情境|图|表|数据)/.test(c) && c.length >= 4) ex.push(c);
      continue;
    }
    for (const f of split(c, '，,、')) {
      if (f.length >= 4 && /(「|“|如|例|情境|图|表|数据)/.test(f)) ex.push(f);
    }
  }
  let examples = ex.slice(0, 3).map((t) => ({ text: t, evidence: t }));
  if (opts.exampleOverride) examples = opts.exampleOverride.map((t) => ({ text: t, evidence: t }));
  return { angles, steps, pitfalls, motherQuestions, examples };
}