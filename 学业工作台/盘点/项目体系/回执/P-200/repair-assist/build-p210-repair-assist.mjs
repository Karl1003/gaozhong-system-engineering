import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../../../../..');
const WORKORDER = path.resolve(__dirname, '../proposals/20261230-P210-needs-repair30-修复工单.json');
const OUT_JSON = path.join(__dirname, '20261230-P210-needs-repair30-原文定位包.json');
const OUT_MD = path.join(__dirname, '20261230-P210-needs-repair30-原文定位包.md');

const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

function norm(s) {
  return String(s || '').normalize('NFKC').toLowerCase().replace(/\s+/g, '');
}

function buildNormIndex(lines) {
  let text = '';
  const map = [];
  for (let li = 0; li < lines.length; li++) {
    const s = norm(lines[li]);
    text += s;
    for (let j = 0; j < s.length; j++) map.push(li + 1);
  }
  return { text, map };
}

function findAll(hay, needle) {
  const out = [];
  if (!needle) return out;
  let at = hay.indexOf(needle);
  while (at !== -1) {
    out.push(at);
    at = hay.indexOf(needle, at + 1);
  }
  return out;
}

function pickBest(indices, map, hint) {
  if (!indices.length) return null;
  if (!hint) return indices[0];
  let best = indices[0];
  let bestDist = Infinity;
  for (const idx of indices) {
    const line = map[idx];
    const d = Math.abs(line - hint);
    if (d < bestDist) {
      bestDist = d;
      best = idx;
    }
  }
  return best;
}

function normalizeNeedle(s) {
  return norm(s);
}

function deriveEdition(sourcePath) {
  const m = sourcePath.match(/（([^（）]+版)）/);
  return m ? m[1] : null;
}

function deriveVolume(sourcePath) {
  const parts = sourcePath.split('/');
  const seg = parts.find((p) => /^(数学|物理|化学|生物学|语文|英语)-/.test(p));
  if (!seg) return null;
  return seg.replace(/^(数学|物理|化学|生物学|语文|英语)-/, '').replace(/（[^（）]+版）$/, '');
}

function derivePage(lines, anchorLine) {
  for (let i = Math.min(anchorLine, lines.length) - 1; i >= 0; i--) {
    const m1 = lines[i].match(/page_src:\s*(\d+)/i);
    if (m1) return `PDF p${m1[1]}`;
    const m2 = lines[i].match(/^##\s+PDF\s+p(\d+)/i);
    if (m2) return `PDF p${m2[1]}`;
  }
  return null;
}

function deriveBlock(lines, anchorLine) {
  for (let i = Math.min(anchorLine, lines.length) - 1; i >= 0; i--) {
    const t = lines[i].trim();
    if (!t) continue;
    if (/^(习题\s*[0-9.．]*|练习与应用|复习题|复习与提高|复习参考题|练习|例题与习题)$/.test(t)) return t.replace(/\s+/g, '');
    if (/^(习题\s*[0-9.．]+)/.test(t)) return t.replace(/\s+/g, '');
  }
  return null;
}

function deriveQNoInfo(lines, anchorLine) {
  const start = Math.max(0, anchorLine - 1);
  for (let i = start; i >= Math.max(0, anchorLine - 45); i--) {
    const m = lines[i].match(/^\s*(\d+)\s*[.．、]/);
    if (m) return { qNo: Number(m[1]), line: i + 1 };
  }
  return null;
}

function makeExcerpt(lines, startLine, endLine) {
  const out = [];
  for (let i = Math.max(0, startLine - 1); i < Math.min(lines.length, endLine); i++) {
    const t = lines[i].replace(/\s+$/g, '');
    if (t.trim()) out.push({ line: i + 1, text: t.length > 260 ? `${t.slice(0, 260)}…` : t });
  }
  return out;
}

const workorder = JSON.parse(fs.readFileSync(WORKORDER, 'utf8'));
const cache = new Map();
const entries = [];

for (const w of workorder.entries) {
  const b = w.bank;
  const abs = path.join(ROOT, b.sourcePath);
  const exists = fs.existsSync(abs);
  if (!exists) throw new Error(`源文件不存在: ${b.sourcePath}`);
  if (!cache.has(b.sourcePath)) {
    const raw = fs.readFileSync(abs, 'utf8');
    const lines = raw.split(/\r?\n/);
    cache.set(b.sourcePath, { raw, lines, idx: buildNormIndex(lines) });
  }
  const src = cache.get(b.sourcePath);
  const lines = src.lines;
  const hint = b.sourceLineHint || null;

  const attempts = [];
  if (b.sourceMatchText) attempts.push({ method: 'sourceMatchText', needle: normalizeNeedle(b.sourceMatchText) });
  attempts.push({ method: 'stem_normalized', needle: normalizeNeedle(b.stem) });

  let matched = null;
  for (const att of attempts) {
    if (!att.needle) continue;
    const indices = findAll(src.idx.text, att.needle);
    const best = pickBest(indices, src.idx.map, hint);
    if (best !== null) {
      matched = {
        method: att.method,
        needleLength: att.needle.length,
        startLine: src.idx.map[best],
        endLine: src.idx.map[Math.min(best + att.needle.length - 1, src.idx.map.length - 1)],
        occurrences: indices.length,
        allLines: indices.slice(0, 8).map((i) => src.idx.map[i]),
      };
      break;
    }
  }

  const anchorLine = matched ? matched.startLine : hint;
  if (!anchorLine) throw new Error(`无法定位: ${w.id}`);
  const derived = {};
  const miss = new Set(b.locatorMissing || []);
  if (miss.has('edition')) {
    const v = deriveEdition(b.sourcePath);
    if (v) derived.edition = v;
  }
  if (miss.has('volume')) {
    const v = deriveVolume(b.sourcePath);
    if (v) derived.volume = v;
  }
  if (miss.has('page')) {
    const v = derivePage(lines, anchorLine);
    if (v) derived.page = v;
  }
  if (miss.has('block')) {
    const v = deriveBlock(lines, anchorLine);
    if (v) derived.block = v;
  }
  let qInfo = null;
  if (miss.has('qNo')) {
    qInfo = deriveQNoInfo(lines, anchorLine);
    if (qInfo) derived.qNo = qInfo.qNo;
  }
  if (Object.keys(derived).length) {
    const edition = derived.edition || b.edition || null;
    const volume = derived.volume || b.volume || null;
    const chapter = b.chapter || null;
    const section = b.section || null;
    const block = derived.block || b.block || null;
    const qNo = derived.qNo || b.qNo || null;
    const parts = [edition, volume, chapter, section, block, qNo ? `第${qNo}题` : null].filter(Boolean);
    derived.sourceRef = parts.join(' ');
    derived.basis = '由源文件页眉/目录/页码标记/题号行就近解析的候选定位，未经课本封面或题号人工核对';
  }

  const questionStartLine = qInfo ? qInfo.line : anchorLine;
  let nextQLine = null;
  for (let i = questionStartLine; i < Math.min(lines.length, questionStartLine + 35); i++) {
    if (/^\s*\d+\s*[.．、]/.test(lines[i])) {
      nextQLine = i + 1;
      break;
    }
  }
  const excerptStart = Math.max(1, questionStartLine);
  let excerptEnd = Math.max(anchorLine + 3, (matched ? matched.endLine : anchorLine) + 1, questionStartLine + 7);
  if (nextQLine) excerptEnd = Math.min(excerptEnd, nextQLine - 1);
  excerptEnd = Math.min(lines.length, excerptEnd);
  entries.push({
    id: w.id,
    subject: w.subject,
    subjectName: w.subjectName,
    projectId: w.projectId,
    sectionId: w.sectionId,
    stem: b.stem,
    sourcePath: b.sourcePath,
    sourcePathExists: true,
    official: {
      edition: b.edition || null,
      volume: b.volume || null,
      chapter: b.chapter || null,
      section: b.section || null,
      block: b.block || null,
      qNo: b.qNo || null,
      page: b.page || null,
      sourceRef: b.sourceRef || null,
      sourceLineHint: hint,
    },
    locatorMissing: b.locatorMissing || [],
    matched: matched
      ? {
          method: matched.method,
          startLine: matched.startLine,
          endLine: matched.endLine,
          occurrences: matched.occurrences,
          nearestHint: hint,
          anchorDistance: hint ? matched.startLine - hint : null,
          previouslyMatched: hint !== null,
        }
      : { method: 'unmatched', startLine: null, endLine: null, previouslyMatched: hint !== null },
    derivedLocator: Object.keys(derived).length ? derived : null,
    excerptStartLine: excerptStart,
    excerptEndLine: excerptEnd,
    excerpt: makeExcerpt(lines, excerptStart, excerptEnd),
    stillToFillByOwner: w.requiredRepair.missing,
    requiredRepair: w.requiredRepair,
  });
}

const bySection = {};
for (const e of entries) {
  const k = `${e.projectId} ${e.sectionId} ${e.subjectName}`;
  bySection[k] = (bySection[k] || 0) + 1;
}
const missingCount = entries.filter((e) => e.locatorMissing.length).length;
const derivedCounts = {};
for (const field of ['edition', 'volume', 'page', 'block', 'qNo', 'sourceRef']) {
  derivedCounts[field] = entries.filter((e) => e.derivedLocator && e.derivedLocator[field] !== undefined).length;
}
const out = {
  schema: 'shouzhong/p200-p210-needs-repair-source-locator/v1',
  generatedAt: '2026-12-30T19:50:00+08:00',
  title: 'P-210 needs-repair 30 条教材原文定位包（只读辅助，不代修复）',
  status: 'readonly-assist',
  boundary: [
    '只读 workorder 与教材拆分行，不写 content/quiz/banks、question-map、P-211—P-216 状态/回执、正式 v2-split、应用或 D 盘。',
    'sourceLineHint 表示题干命中行，不一定是题号起始行；本包 matched.startLine 为规范化后题干/匹配短语的起始行，excerpt 为只读原文摘录。',
    'derivedLocator 是由源文件页眉、路径、页码标记与题号行就近解析的候选定位，只供 P-402/P-401 修复时核对，不视为已写回字段或已验收。',
    'answer/solution 仍为缺失，本包不生成答案或解析。',
  ],
  inputs: {
    workorderPath: '回执/P-200/proposals/20261230-P210-needs-repair30-修复工单.json',
    workorderSha256: sha256(WORKORDER),
  },
  summary: {
    total: entries.length,
    previouslyLocated: entries.filter((e) => e.matched.previouslyMatched).length,
    newlyLocatedByNormalizedSearch: entries.filter((e) => !e.matched.previouslyMatched && e.matched.method !== 'unmatched').length,
    matched: entries.filter((e) => e.matched.method !== 'unmatched').length,
    unmatched: entries.filter((e) => e.matched.method === 'unmatched').length,
    entriesWithMissingLocator: missingCount,
    derivedFieldCounts: derivedCounts,
    bySection,
  },
  entries,
};

fs.writeFileSync(OUT_JSON, `${JSON.stringify(out, null, 2)}\n`, 'utf8');

const md = [];
md.push('# P-210 needs-repair 30 条教材原文定位包（只读辅助）');
md.push('');
md.push(`- 生成：${out.generatedAt}`);
md.push(`- 输入：\`${out.inputs.workorderPath}\`（SHA-256 \`${out.inputs.workorderSha256}\`）`);
md.push(`- 结果：共 ${out.summary.total} 条；规范化检索定位 ${out.summary.matched}/30（原已定位 ${out.summary.previouslyLocated} 条，新增定位 ${out.summary.newlyLocatedByNormalizedSearch} 条，未匹配 ${out.summary.unmatched} 条）；缺定位元数据 ${missingCount} 条。`);
md.push(`- 候选定位字段计数：${Object.entries(derivedCounts).map(([k, v]) => `${k} ${v}`).join(' / ')}`);
md.push('- 边界：只读辅助，不写 banks/question-map/content，不生成答案/解析，不把候选定位当正式字段。');
md.push('');
md.push('## 分层统计');
md.push('');
for (const [k, v] of Object.entries(bySection)) md.push(`- ${k}：${v}`);
md.push('');
md.push('## 逐条定位与原文摘录');
md.push('');
const groups = [...new Set(entries.map((e) => `${e.projectId} ${e.sectionId} ${e.subjectName}`))];
for (const g of groups) {
  const rows = entries.filter((e) => `${e.projectId} ${e.sectionId} ${e.subjectName}` === g);
  md.push(`### ${g}（${rows.length} 条）`);
  md.push('');
  for (const e of rows) {
    const m = e.matched;
    const loc = e.derivedLocator
      ? Object.entries(e.derivedLocator)
          .filter(([k]) => k !== 'basis')
          .map(([k, v]) => `${k}=${v}`)
          .join('；')
      : '无（原定位字段已齐）';
    md.push(`#### ${e.id}`);
    md.push('');
    md.push(`- 题干：${e.stem}`);
    md.push(`- 源文件：\`${e.sourcePath}\`（行 ${e.excerptStartLine}—${e.excerptEndLine}）`);
    md.push(`- 匹配：method=${m.method}；startLine=${m.startLine}；endLine=${m.endLine}；occurrences=${m.occurrences}；原 sourceLineHint=${e.official.sourceLineHint ?? 'null'}`);
    md.push(`- 原缺定位：${e.locatorMissing.length ? e.locatorMissing.join('、') : '无'}`);
    md.push(`- 候选定位（derived，待核对）：${loc}`);
    md.push(`- 仍需 owner 修复：${(e.stillToFillByOwner || []).join('、')}`);
    md.push('- 原文摘录：');
    md.push('');
    md.push('```text');
    for (const l of e.excerpt) md.push(`${l.line}: ${l.text}`);
    md.push('```');
    md.push('');
  }
}
fs.writeFileSync(OUT_MD, `${md.join('\n')}\n`, 'utf8');
console.log(`WROTE ${path.relative(ROOT, OUT_JSON)} entries=${entries.length}`);
console.log(`SUMMARY matched=${out.summary.matched}/30 newlyLocated=${out.summary.newlyLocatedByNormalizedSearch} previouslyLocated=${out.summary.previouslyLocated} missingLocator=${missingCount}`);
console.log(`DERIVED ${JSON.stringify(derivedCounts)}`);
