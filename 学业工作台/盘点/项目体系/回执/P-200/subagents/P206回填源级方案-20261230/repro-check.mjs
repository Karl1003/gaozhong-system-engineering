import fs from 'node:fs';
import { loadBoardCards, loadRecords, extractCustom, splitTop, norm, isSub } from './lab.mjs';

export const cards = loadBoardCards();
export const recs = loadRecords();

export function expandSlices(slices, threshold = 120) {
  const out = [];
  for (const s of slices || []) {
    if (s.text.length <= threshold) { out.push(s); continue; }
    let parts = splitTop(s.text, '，,；;', {});
    parts = parts.flatMap((p) => (p.length > threshold ? splitTop(p, '、', {}) : [p]));
    for (const p of parts) {
      const item = { text: p, evidence: p };
      if (p.length > threshold) item.longSlice = true;
      out.push(item);
    }
  }
  return out;
}

export function fieldExtract(ga, opts) {
  const raw = extractCustom(ga, opts);
  if (opts.expand !== false) {
    for (const k of ['angles', 'steps', 'pitfalls', 'motherQuestions', 'examples']) raw[k] = expandSlices(raw[k], 120);
  }
  const fields = { angles: raw.angles, steps: raw.steps, template: null, pitfalls: raw.pitfalls, motherQuestions: raw.motherQuestions, examples: raw.examples };
  if (fields.steps.length >= 1) { const parts = fields.steps.map((s) => s.text); fields.template = { text: parts.join(' → '), parts }; }
  else fields.stepsMissingReason = '原文无「关键一步是」步骤句；不补写步骤';
  if (!fields.pitfalls.length) fields.pitfallsMissingReason = '原文无「常见易错」或「易错/边界」段；不编造';
  if (!fields.motherQuestions.length) fields.motherQuestionsMissingReason = '原文无引号题干且无「题干」分句；不自造母题';
  if (!fields.examples.length) fields.examplesMissingReason = '原文未列举具体示例片段；不补写';
  return fields;
}

if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('repro-check.mjs')) {
  let mismatch = 0;
  for (const r of recs) {
    const hit = cards.get(r.cardId);
    const ga = String(hit.card.gsrc?.gaokao ?? '');
    const f = fieldExtract(ga, {});
    for (const k of ['angles', 'steps', 'template', 'pitfalls', 'motherQuestions', 'examples', 'stepsMissingReason', 'pitfallsMissingReason', 'motherQuestionsMissingReason', 'examplesMissingReason']) {
      if (JSON.stringify(f[k]) !== JSON.stringify(r.fields[k])) {
        mismatch += 1;
        if (mismatch <= 10) console.log('BASE MISMATCH', r.id, k, JSON.stringify(f[k])?.slice(0, 200), 'VS', JSON.stringify(r.fields[k])?.slice(0, 200));
      }
    }
  }
  console.log('baseline reproduction mismatches=' + mismatch);
}