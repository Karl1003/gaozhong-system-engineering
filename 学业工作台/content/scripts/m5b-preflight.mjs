import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = path.resolve(import.meta.dirname, '../..');
const content = path.join(root, 'content');
const readJson = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const boardIndex = readJson(path.join(content, 'indexes/board-index.json'));
const shadowParity = readJson(path.join(content, 'reports/m2-shadow-parity.json'));
const domParity = readJson(path.join(content, 'reports/legacy-dom-parity.json'));
const appHtmlPath = path.join(root, '应用-v2/index.html');
const shadowHtmlPath = path.join(root, '应用-v2/shadow/index.html');
const appHtml = fs.readFileSync(appHtmlPath, 'utf8');
const shadowHtml = fs.readFileSync(shadowHtmlPath, 'utf8');

const shadowDataMatch = shadowHtml.match(/<script type="application\/json" id="shadow-data">([\s\S]*?)<\/script>/);
if (!shadowDataMatch) throw new Error('shadow-data not found');
const shadowBoards = JSON.parse(shadowDataMatch[1]);
const shadowMapMatch = appHtml.match(/const SHADOW = (\{.*?\});/s);
if (!shadowMapMatch) throw new Error('SHADOW map not found');
const shadowMap = JSON.parse(shadowMapMatch[1]);

const shadowById = new Map(shadowBoards.map(b => [b.id, b]));
const shadowParityById = new Map(shadowParity.boards.map(b => [b.id, b]));
const domById = new Map(domParity.boards.map(b => [b.id, b]));

const errors = [];
const warnings = [];
const results = [];
for (const b of boardIndex.boards) {
  const sourcePath = path.join(content, 'knowledge/boards/' + b.id + '.json');
  if (!fs.existsSync(sourcePath)) { errors.push(`${b.id}: source missing`); continue; }
  const source = readJson(sourcePath);
  const sourceCards = source.cards || [];
  const hidden = sourceCards.filter(c => c.noncon === true).length;
  const visible = sourceCards.length - hidden;
  const sp = shadowParityById.get(b.id);
  const dp = domById.get(b.id);
  const sb = shadowById.get(b.id);
  const checks = {
    sourceCount: sourceCards.length === b.count,
    shadowUrl: typeof shadowMap[b.id] === 'string' && shadowMap[b.id].includes('shadow/index.html#' + b.id),
    shadowBoard: !!sb && sb.cardCount === sourceCards.length,
    shadowParity: !!sp && sp.pass === true && sp.contentCards === sourceCards.length,
    legacyDom: !!dp && dp.missing === 0 && dp.extra === 0 && dp.titleMismatch === 0,
    legacyVisibleCount: !!dp && dp.srcCount === visible && dp.domCount === visible,
    hiddenNoncon: !!dp && dp.hiddenNoncon === hidden
  };
  const pass = Object.values(checks).every(Boolean);
  if (!pass) errors.push(`${b.id}: ${Object.entries(checks).filter(([,v]) => !v).map(([k]) => k).join(',')}`);
  results.push({ id: b.id, title: b.title, sourceCards: sourceCards.length, visible, hiddenNoncon: hidden, shadowUrl: shadowMap[b.id] || null, checks, pass });
}

const totals = {
  boards: results.length,
  sourceCards: results.reduce((s, r) => s + r.sourceCards, 0),
  visibleCards: results.reduce((s, r) => s + r.visible, 0),
  hiddenNoncon: results.reduce((s, r) => s + r.hiddenNoncon, 0),
  shadowUrls: Object.keys(shadowMap).length,
  shadowBoards: shadowBoards.length,
  domBoards: domParity.boards.length,
  pass: errors.length === 0
};
if (totalChecks()) errors.push('total count mismatch');
totals.pass = errors.length === 0;

function totalChecks() {
  return totals.boards !== 43 || totals.sourceCards !== 1891 || totals.visibleCards !== 1871 || totals.hiddenNoncon !== 20 || totals.shadowUrls !== 43 || totals.shadowBoards !== 43 || totals.domBoards !== 43;
}
if (appHtml.includes('__DATA_JSON__') || appHtml.includes('__SHADOW_JSON__')) errors.push('unresolved placeholder in index.html');
if (appHtml.length < 100000) errors.push('index.html too small: ' + appHtml.length);
if (shadowHtml.length < 1000000) errors.push('shadow/index.html too small: ' + shadowHtml.length);
warnings.push('staging 默认仍为 legacy；本预检不代表生产入口已切换');

const report = {
  schema: 'm5b-preflight/v1',
  generatedAt: new Date().toISOString(),
  root,
  inputs: {
    boardIndex: fs.existsSync(path.join(content, 'indexes/board-index.json')),
    shadowParity: fs.existsSync(path.join(content, 'reports/m2-shadow-parity.json')),
    legacyDomParity: fs.existsSync(path.join(content, 'reports/legacy-dom-parity.json')),
    appHtml: fs.existsSync(appHtmlPath),
    shadowHtml: fs.existsSync(shadowHtmlPath)
  },
  files: {
    appHtmlBytes: fs.statSync(appHtmlPath).size,
    shadowHtmlBytes: fs.statSync(shadowHtmlPath).size,
    appHtmlSha256: crypto.createHash('sha256').update(appHtml).digest('hex'),
    shadowHtmlSha256: crypto.createHash('sha256').update(shadowHtml).digest('hex')
  },
  totals,
  errors,
  warnings,
  boards: results
};
fs.writeFileSync(path.join(content, 'reports/m5b-preflight.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ totals, errors, warnings }, null, 2));
if (errors.length) process.exitCode = 1;
