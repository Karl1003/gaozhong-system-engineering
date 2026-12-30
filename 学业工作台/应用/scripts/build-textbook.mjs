import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(process.argv[2] || '.');
const SRC = path.join(ROOT, '..', '料', '教材资产', 'markdown');
const OUT = path.join(ROOT, 'data', 'subview');
const CODE = { 语文: 'YW', 数学: 'SX', 英语: 'YY', 物理: 'WL', 化学: 'HX', 生物学: 'SW' };

function joinCjk(a, b) {
  const x = a.slice(-1);
  const y = b.charAt(0);
  return /[A-Za-z0-9]$/.test(x) && /^[A-Za-z0-9]/.test(y) ? a + ' ' + b : a + b;
}

function normalize(raw) {
  const text = raw
    .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '')
    .replace(/<!--\s*p\.(\d+)\s*-->/g, '\n\n[p.$1]\n')
    .replace(/<!--[\s\S]*?-->/g, '');
  const out = [];
  let para = '';
  const flush = () => { if (para) { out.push(para); para = ''; } };
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) { flush(); continue; }
    if (/^\[p\.\d+\]$/.test(line) || /^#{1,6}\s/.test(line)) {
      flush();
      out.push(line);
      continue;
    }
    para = para ? joinCjk(para, line) : line;
    if (/[。！？!?；;：:”』」】]$/.test(line)) flush();
  }
  flush();
  return out.join('\n').trim();
}

const index = JSON.parse(fs.readFileSync(path.join(SRC, 'index.json'), 'utf8'));
const stats = [];

for (const book of index.books) {
  const code = CODE[book.subject];
  if (!code) throw new Error('未知学科：' + book.subject);
  const items = book.sections.map((sec) => {
    const raw = fs.readFileSync(path.join(SRC, sec.file), 'utf8');
    const body = normalize(raw);
    return { kind: 'textbook', title: sec.title, text: body, meta: `PDF p.${sec.pdfPageStart}${sec.pdfPageEnd > sec.pdfPageStart ? '–' + sec.pdfPageEnd : ''} · ${sec.chars} 字 · ${sec.file}` };
  });
  const data = {
    id: 'textbook-' + code,
    title: '教材',
    subject: [code],
    note: `${book.book}：${book.sections.length} 节 · ${book.totalChars} 字 · PDF ${book.totalPages} 页；正文按节切分，未 OCR，公式与插图未抽取，个别符号有 PDF 字体替换痕迹。`,
    stats: [['节', book.sections.length], ['字', book.totalChars], ['页', book.totalPages]],
    groups: [{ id: 'tb-' + code, title: book.book, note: '按节展开，页标 [p.N] 为 PDF 页码；原文照录，不改编。', items }]
  };
  const rel = path.join(OUT, 'textbook-' + code + '.js');
  fs.writeFileSync(rel, `window.__DATA_META__=window.__DATA_META__||{};window.__DATA_META__["subview/textbook-${code}"]={"schema":"workbench/subview/v1","version":"1.0.0"};window.__SUBVIEW__=window.__SUBVIEW__||{};window.__SUBVIEW__[${JSON.stringify('textbook-' + code)}]=${JSON.stringify(data)};\n`);
  stats.push([code, book.book, book.sections.length, book.totalChars, fs.statSync(rel).size]);
}

for (const s of stats) console.log(`${s[0]} ${s[1]} 节 ${s[2]} 字 ${s[3]} 文件 ${(s[4] / 1024).toFixed(1)}KB`);
console.log(`PASS ${stats.length} 本教材已生成到 data/subview/textbook-*.js`);
