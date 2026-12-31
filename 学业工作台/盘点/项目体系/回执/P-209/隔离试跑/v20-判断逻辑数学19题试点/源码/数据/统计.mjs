import { levelOf } from '../../essence.mjs';
import { authorityCore } from '../../curation.mjs';

export function summarizeCoverage(records) {
  const coverageStats = { total: records.length, authored: 0, mustTotal: 0, mustAuthored: 0, remaining: 0, bySubject: {}, byLevel: {} };
for (const r of records) {
  const s = r.subject || '未分科';
  const lv = levelOf(r);
  const authored = Boolean(authorityCore(r));
  const b = (coverageStats.bySubject[s] ||= { total: 0, authored: 0, mustTotal: 0, mustAuthored: 0 });
  const lb = (coverageStats.byLevel[lv] ||= { total: 0, authored: 0 });
  b.total++;
  lb.total++;
  if (authored) { coverageStats.authored++; b.authored++; lb.authored++; }
  if (lv === '必掌握') {
    coverageStats.mustTotal++; b.mustTotal++;
    if (authored) { coverageStats.mustAuthored++; b.mustAuthored++; }
  }
}
coverageStats.remaining = coverageStats.total - coverageStats.authored;
  return coverageStats;
}

export function summarizeQuality(records) {
  const cores = records.map((record) => authorityCore(record)).filter(Boolean);
  const lens = cores.map((core) => [...core].length).sort((a, b) => a - b);
  const at = (proportion) => lens[Math.min(lens.length - 1, Math.floor((lens.length - 1) * proportion))];
  const pairs = [['「', '」'], ['“', '”'], ['（', '）'], ['《', '》']];
  const unbalanced = cores.filter((core) => pairs.some(([a, b]) => [...core].filter((x) => x === a).length !== [...core].filter((x) => x === b).length)).length;
  const placeholders = cores.filter((core) => /待补|TODO|undefined|null|占位/.test(core)).length;
  const badEnd = cores.filter((core) => !/[。；;！!？?]$/.test(core)).length;
  const unique = new Set(cores).size;
  return {
    total: records.length,
    withCore: cores.length,
    unique,
    duplicates: cores.length - unique,
    empty: records.length - cores.length,
    minLen: lens[0],
    p25Len: at(0.25),
    medianLen: at(0.5),
    p75Len: at(0.75),
    maxLen: lens[lens.length - 1],
    avgLen: Number((lens.reduce((a, b) => a + b, 0) / lens.length).toFixed(1)),
    over100: lens.filter((n) => n > 100).length,
    placeholders,
    badEnd,
    unbalanced
  };
}

export function missingCount(r) {
  const f = r.fields || {};
  let n = 0;
  if (!(f.steps || []).length) n += 2;
  if (!(f.examples || []).length) n += 1;
  if (!(f.pitfalls || []).length) n += 1;
  if (!(f.motherQuestions || []).length) n += 1;
  if (!(f.angles || []).length) n += 1;
  return n;
}
