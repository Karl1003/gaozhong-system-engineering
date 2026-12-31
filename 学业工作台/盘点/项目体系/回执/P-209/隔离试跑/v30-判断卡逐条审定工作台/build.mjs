import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  loadSources, buildCardSet, autoAudit, linkChecker, sha256,
  LAYER_ORDER, LAYER_LABEL, SUBJECT_ORDER
} from './audit-lib.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(DIR, '../..');
const BASE_DATE = '2026-12-31T20:00:00+08:00';
const EXPECTED = {
  total: 1234,
  byLayer: { type: 30, knowledge: 825, composite: 51, question: 164, model: 164 },
  bySubject: { 语文: 103, 数学: 128, 英语: 215, 物理: 404, 化学: 66, 生物: 312, 未分科: 6 },
  autoFlagged: 7,
  flagsByCode: { logic_chain: 7 },
  notesByCode: { check_semantics: 825, absolute_words: 53, key_step_missing: 13 }
};

function naturalCompare(a, b) {
  return String(a).localeCompare(String(b), 'zh-Hans-CN', { numeric: true });
}

function sortCards(cards) {
  const subjectRank = new Map(SUBJECT_ORDER.map((s, i) => [s, i]));
  const layerRank = new Map(LAYER_ORDER.map((l, i) => [l, i]));
  return cards.slice().sort((a, b) => {
    const sr = (subjectRank.get(a.subject) ?? 99) - (subjectRank.get(b.subject) ?? 99);
    if (sr) return sr;
    const lr = (layerRank.get(a.layer) ?? 99) - (layerRank.get(b.layer) ?? 99);
    if (lr) return lr;
    if (a.layer === 'question' || a.layer === 'model') {
      const an = a.layer === 'question' ? (a.n || 999) : ((a.card.questionNums || [999])[0] || 999);
      const bn = b.layer === 'question' ? (b.n || 999) : ((b.card.questionNums || [999])[0] || 999);
      if (an !== bn) return an - bn;
      return naturalCompare(a.id, b.id);
    }
    if (a.layer === 'knowledge') {
      const ab = naturalCompare(a.card.boardId || '', b.card.boardId || '');
      if (ab) return ab;
      const ac = naturalCompare(a.card.cardId || '', b.card.cardId || '');
      if (ac) return ac;
    }
    return naturalCompare(a.id, b.id);
  });
}

export function build() {
  const sources = loadSources(ROOT);
  const set = buildCardSet(sources);
  const cards = sortCards(set.cards);
  const keyCount = new Map();
  for (const c of cards) keyCount.set(c.key, (keyCount.get(c.key) || 0) + 1);
  const duplicateKeys = new Set([...keyCount].filter(([, n]) => n > 1).map(([k]) => k));
  const sentenceCount = new Map();
  for (const c of cards) {
    const s = c.card.sentenceParts || {};
    const sig = [s.recognize, s.judge, s.exclude].join('|');
    sentenceCount.set(sig, (sentenceCount.get(sig) || 0) + 1);
  }
  const duplicateSentenceKeys = new Set(cards.filter((c) => {
    const s = c.card.sentenceParts || {};
    return sentenceCount.get([s.recognize, s.judge, s.exclude].join('|')) > 1;
  }).map((c) => c.key));
  const links = linkChecker(cards);
  const ctx = { duplicateKeys, duplicateSentenceKeys, links };
  const audited = cards.map((c) => ({ ...c, audit: autoAudit(c, ctx) }));

  const byLayer = Object.fromEntries(LAYER_ORDER.map((l) => [l, audited.filter((c) => c.layer === l).length]));
  const bySubject = Object.fromEntries(SUBJECT_ORDER.map((s) => [s, audited.filter((c) => c.subject === s).length]));
  const flagsByCode = {};
  const notesByCode = {};
  const auditByLayer = {};
  for (const l of LAYER_ORDER) auditByLayer[l] = { total: 0, flagged: 0, flags: {}, notes: {} };
  const flaggedCards = [];
  for (const c of audited) {
    auditByLayer[c.layer].total += 1;
    if (c.audit.flags.length) {
      auditByLayer[c.layer].flagged += 1;
      flaggedCards.push({
        key: c.key, id: c.id, layer: c.layer, layerLabel: c.layerLabel, subject: c.subject, title: c.title,
        flags: c.audit.flags
      });
    }
    for (const f of c.audit.flags) {
      flagsByCode[f.code] = (flagsByCode[f.code] || 0) + 1;
      auditByLayer[c.layer].flags[f.code] = (auditByLayer[c.layer].flags[f.code] || 0) + 1;
    }
    for (const n of c.audit.notes) {
      notesByCode[n.code] = (notesByCode[n.code] || 0) + 1;
      auditByLayer[c.layer].notes[n.code] = (auditByLayer[c.layer].notes[n.code] || 0) + 1;
    }
  }
  const autoFlagged = audited.filter((c) => !c.audit.ok).length;
  const sourceHashes = {
    judgment: sources.judgment.sha256,
    physics: sources.physics.sha256,
    models: sources.models.sha256
  };
  const sourceBytes = {
    judgment: sources.judgment.bytes,
    physics: sources.physics.bytes,
    models: sources.models.bytes
  };

  const questionCards = audited.filter((c) => c.layer === 'question');
  const modelCards = audited.filter((c) => c.layer === 'model');
  const checks = {
    sourceJudgmentSha: sourceHashes.judgment === '75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783',
    sourcePhysicsSha: sourceHashes.physics === '15769ed89f457fa0fa703597b0fcfc449e3b0671733beda49443061d05e919f2',
    sourceModelsSha: sourceHashes.models === '2b25423704f44debd73ba8fd0080a7990b69c602e01333f371be6dd45f1048b9',
    total1234: audited.length === EXPECTED.total,
    byLayerMatch: JSON.stringify(byLayer) === JSON.stringify(EXPECTED.byLayer),
    bySubjectMatch: JSON.stringify(bySubject) === JSON.stringify(EXPECTED.bySubject),
    uniqueKeys: duplicateKeys.size === 0 && new Set(audited.map((c) => c.key)).size === EXPECTED.total,
    uniqueIds: new Set(audited.map((c) => c.id)).size === EXPECTED.total,
    triSentenceAll: audited.every((c) => {
      const s = c.audit.pass.map((p) => p.code);
      return s.includes('tri_sentence');
    }),
    seeThinkBasisAll: audited.every((c) => c.audit.pass.some((p) => p.code === 'see_think_basis')),
    boundaryAll: audited.every((c) => c.audit.pass.some((p) => p.code === 'boundary')),
    stepsAll: audited.every((c) => c.audit.pass.some((p) => p.code === 'steps')),
    pitfallsAll: audited.every((c) => c.audit.pass.some((p) => p.code === 'pitfalls')),
    checkAll: audited.every((c) => c.audit.pass.some((p) => p.code === 'check')),
    sourceAll: audited.every((c) => c.audit.pass.some((p) => p.code === 'source')),
    linkAll: audited.every((c) => c.audit.pass.some((p) => p.code === 'link')),
    toolFourAllQuestions: questionCards.length === 164 && questionCards.every((c) => c.audit.pass.some((p) => p.code === 'tool_four')),
    toolExclusionsAllQuestions: questionCards.every((c) => c.audit.pass.some((p) => p.code === 'tool_exclusions')),
    modelToolAll: modelCards.every((c) => c.audit.pass.some((p) => p.code === 'tool_four')),
    autoFlaggedMatch: autoFlagged === EXPECTED.autoFlagged,
    flagsByCodeMatch: JSON.stringify(flagsByCode) === JSON.stringify(EXPECTED.flagsByCode),
    notesByCodeMatch: JSON.stringify(notesByCode) === JSON.stringify(EXPECTED.notesByCode),
    flaggedOnlyPhysicsComposites: flaggedCards.every((c) => c.layer === 'composite' && c.subject === '物理')
  };
  const ok = Object.values(checks).every(Boolean);

  const meta = {
    schema: 'p209/judgment-audit-workbench/v1',
    baseDate: BASE_DATE,
    sourceHashes,
    sourceBytes,
    total: audited.length,
    byLayer,
    bySubject,
    auto: { flagged: autoFlagged, flagsByCode, notesByCode, byLayer: auditByLayer, flaggedCards }
  };
  const payload = {
    meta,
    cards: audited.map((c) => ({
      key: c.key, layer: c.layer, layerLabel: c.layerLabel, origin: c.origin, id: c.id,
      subject: c.subject, subjectCode: c.subjectCode, name: c.name, title: c.title, n: c.n,
      card: c.card, audit: c.audit
    }))
  };
  const dataText = JSON.stringify(payload).replace(/</g, '\\u003c');
  const template = fs.readFileSync(path.join(DIR, 'template.html'), 'utf8');
  if (!template.includes('__P209_PAYLOAD__')) throw new Error('template.html 缺 __P209_PAYLOAD__ 占位');
  const html = template.replace('__P209_PAYLOAD__', () => dataText);

  const ledger = {
    schema: 'p209/judgment-audit-ledger/v1',
    generatedAt: BASE_DATE,
    sourceHashes,
    total: audited.length,
    byLayer,
    bySubject,
    auto: meta.auto,
    cards: audited.map((c) => ({
      key: c.key, id: c.id, layer: c.layer, layerLabel: c.layerLabel, subject: c.subject, title: c.title,
      origin: c.origin, reviewStatus: c.card.reviewStatus || c.card.status || 'draft',
      audit: { ok: c.audit.ok, passCount: c.audit.passCount, totalRules: c.audit.totalRules, flags: c.audit.flags, notes: c.audit.notes }
    }))
  };
  const ledgerText = JSON.stringify(ledger, null, 1) + '\n';
  const htmlSha = sha256(Buffer.from(html, 'utf8'));
  const ledgerSha = sha256(Buffer.from(ledgerText, 'utf8'));
  const report = {
    schema: 'p209/judgment-audit-workbench/build-report/v1',
    generatedAt: BASE_DATE,
    ok,
    sourceHashes,
    sourceBytes,
    total: audited.length,
    byLayer,
    bySubject,
    auto: {
      flagged: autoFlagged,
      flagsByCode,
      notesByCode,
      byLayer: auditByLayer,
      flaggedCards: flaggedCards.map((c) => ({ key: c.key, id: c.id, title: c.title, flags: c.flags.map((f) => ({ code: f.code, detail: f.detail })) }))
    },
    checks,
    htmlBytes: Buffer.byteLength(html, 'utf8'),
    htmlSha256: htmlSha,
    ledgerBytes: Buffer.byteLength(ledgerText, 'utf8'),
    ledgerSha256: ledgerSha
  };

  fs.mkdirSync(path.join(DIR, 'data'), { recursive: true });
  fs.writeFileSync(path.join(DIR, 'index.html'), html, 'utf8');
  fs.writeFileSync(path.join(DIR, 'data/audit-ledger.json'), ledgerText, 'utf8');
  fs.writeFileSync(path.join(DIR, 'build-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
  return { report, html, ledgerText, payload };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { report } = build();
  const failed = Object.entries(report.checks).filter(([, ok]) => !ok).map(([k]) => k);
  if (failed.length) {
    console.error('V30_JUDGMENT_AUDIT_BUILD_FAIL ' + failed.join(','));
    process.exit(1);
  }
  console.log('V30_JUDGMENT_AUDIT_BUILD_PASS total=' + report.total + ' flagged=' + report.auto.flagged + ' htmlBytes=' + report.htmlBytes + ' sha256=' + report.htmlSha256);
  console.log('byLayer=' + JSON.stringify(report.byLayer));
  console.log('flagged=' + report.auto.flaggedCards.map((c) => c.id + ':' + c.flags.map((f) => f.detail).join('/')).join(' | '));
}
