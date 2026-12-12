#!/usr/bin/env node
/* M5D2: add fuzzy textbook provenance to every theme/main concept card that has a real base path and no prov. */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const BOARD_DIR = path.join(ROOT, 'content/knowledge/boards');
const DEBT_PATH = path.join(ROOT, '应用-v2/contracts/content-debt-index.json');
const REV = 'm5d2-full-prov-20261207';
const idx = JSON.parse(fs.readFileSync(DEBT_PATH, 'utf8'));
const perBoard = new Map();
const skipped = [];
const sample = { theme: [], main: [] };
const allCards = [];

function bump(board, subject, kind) {
  if (!perBoard.has(board)) perBoard.set(board, { theme: 0, main: 0, other: 0 });
  perBoard.get(board)[kind]++;
}

let themeAdded = 0, mainAdded = 0, otherAdded = 0;
for (const f of fs.readdirSync(BOARD_DIR).filter(f => f.endsWith('.json'))) {
  const p = path.join(BOARD_DIR, f);
  const b = JSON.parse(fs.readFileSync(p, 'utf8'));
  let changed = false;
  for (const c of b.cards || []) {
    allCards.push(c);
    if (c.prov) continue;
    const ex = String(c.ex || '').trim();
    const isTheme = ex.startsWith('【教材定位|B·教学主题卡】');
    const isMain = c.kind === '主干概念';
    if (!isTheme && !isMain) continue;
    const src = String(c.bpath || c.base || '').trim();
    if (!src) { skipped.push({ id: c.id, board: b.board.id, reason: 'no base/bpath', kind: isTheme ? 'theme' : 'main' }); continue; }
    const note = isTheme
      ? '主题卡：教材本节原文定位与引用，非单句定义（M5D2 全量补录）'
      : '主干概念：教材节定位，正文已有，未逐句定义（M5D2 全量补录）';
    c.prov = {
      st: 'fuzzy',
      cov: isTheme ? 0.6 : 0.5,
      defHit: false,
      rev: REV,
      src,
      note
    };
    changed = true;
    if (isTheme) { themeAdded++; bump(b.board.id, b.board.subject, 'theme'); if (sample.theme.length < 8) sample.theme.push(c.id); }
    else { mainAdded++; bump(b.board.id, b.board.subject, 'main'); if (sample.main.length < 8) sample.main.push(c.id); }
  }
  if (changed) fs.writeFileSync(p, JSON.stringify(b, null, 2) + '\n', 'utf8');
}

const addedTotal = themeAdded + mainAdded + otherAdded;
for (const [board, d] of perBoard) {
  const row = idx.byBoard?.[board];
  if (!row) throw new Error('missing byBoard ' + board);
  row.themeWithProv = (row.themeWithProv || 0) + d.theme;
  row.themeNoProv = (row.themeNoProv || 0) - d.theme;
  row.mainRealNoProv = (row.mainRealNoProv || 0) - d.main;
  row.otherNoProv = (row.otherNoProv || 0) - d.other;
  row.noProv = (row.noProv || 0) - d.theme - d.main - d.other;
  const subject = idx.bySubject?.[row.subject];
  if (subject) {
    subject.themeWithProv = (subject.themeWithProv || 0) + d.theme;
    subject.themeNoProv = (subject.themeNoProv || 0) - d.theme;
    subject.mainRealNoProv = (subject.mainRealNoProv || 0) - d.main;
    subject.otherNoProv = (subject.otherNoProv || 0) - d.other;
    subject.noProv = (subject.noProv || 0) - d.theme - d.main - d.other;
  }
}

const isThemeCard = c => String(c.ex || '').trim().startsWith('【教材定位|B·教学主题卡】');
const isMainCard = c => c.kind === '主干概念' && !isThemeCard(c);
const isLanguageCard = c => c.kind === '语文条目' || c.kind === '英语条目';
const noCards = allCards.filter(c => !c.prov);
const breakdown = {
  themeNoProv: noCards.filter(isThemeCard).length,
  language: noCards.filter(isLanguageCard).length,
  mainRealNoProv: noCards.filter(isMainCard).length,
  otherNoProv: noCards.filter(c => !isThemeCard(c) && !isMainCard(c) && !isLanguageCard(c)).length
};
idx.totals.noProvBreakdown = breakdown;
idx.totals.noProv = breakdown.themeNoProv + breakdown.language + breakdown.mainRealNoProv + breakdown.otherNoProv;
idx.totals.themeTotal = Object.values(idx.byBoard || {}).reduce((s, r) => s + (r.themeTotal || 0), 0) + 1; /* + 1 unassigned theme card (SW-GN-128) */
idx.totals.themeWithProv = idx.totals.themeTotal - breakdown.themeNoProv;
idx.totals.themeNoProv = breakdown.themeNoProv;
idx.totals.mainRealNoProv = breakdown.mainRealNoProv;
idx.totals.language = breakdown.language;
idx.totals.otherNoProv = breakdown.otherNoProv;
idx.generated = new Date().toISOString();
const totalThemeAdded = allCards.filter(c => c.prov?.rev === REV && isThemeCard(c)).length;
const totalMainAdded = allCards.filter(c => c.prov?.rev === REV && isMainCard(c)).length;
idx.m5d2 = {
  rev: REV,
  note: '全量补录：只给有 base/bpath 的主题卡与主干概念卡加 fuzzy 教材定位；语言条目和缺来源卡不补，主观题不生成答案。',
  themeAdded: totalThemeAdded,
  mainAdded: totalMainAdded,
  lastRun: { themeAdded, mainAdded, skipped: skipped.length },
  skipped: skipped.length,
  sample
};
fs.writeFileSync(DEBT_PATH, JSON.stringify(idx, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({
  themeAdded, mainAdded, skipped: skipped.length,
  noProv: idx.totals.noProv,
  themeNoProv: idx.totals.themeNoProv,
  themeWithProv: idx.totals.themeWithProv,
  mainRealNoProv: idx.totals.mainRealNoProv,
  perBoard: Object.fromEntries(perBoard),
  sample,
  skippedDetail: skipped.slice(0, 20)
}, null, 2));
