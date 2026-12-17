import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import url from 'node:url';

const here = path.dirname(url.fileURLToPath(import.meta.url));
const content = path.resolve(here, '..');
const product = path.resolve(content, '..');
const outDir = path.join(content, 'exam');

function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => String(x).trim() !== ''));
}
const trim = (v) => (v == null ? '' : String(v).trim());
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const CODE = { 语文: 'YW', 数学: 'SX', 英语: 'YY', 物理: 'WL', 化学: 'HX', 生物: 'SW', 跨科: '' };

fs.mkdirSync(outDir, { recursive: true });

const formatSrc = path.join(product, '料', '答题格式', '答题格式与路径库-v3.0.csv');
const formatBuf = fs.readFileSync(formatSrc);
const fRows = parseCsv(formatBuf.toString('utf8').replace(/^\uFEFF/, ''));
const fHead = fRows.shift().map(trim);
const formatItems = fRows.map((r) => {
  const o = Object.fromEntries(fHead.map((h, i) => [h, trim(r[i])]));
  return {
    id: o['编号'],
    code: CODE[o['学科']] || '',
    subject: o['学科'],
    type: o['题型'],
    layout: o['卷面格式（现场怎么写）'],
    path: o['答题路径（五步）'],
    logic: o['逻辑要求（三律与论证）'],
    points: o['评分点（分给在哪）'],
    lose: o['常见失分'],
    basis: o['真题或依据来源'],
    status: o['状态'],
  };
}).filter((x) => x.id);
fs.writeFileSync(path.join(outDir, 'format.json'), JSON.stringify({
  schema: 'workbench/exam-format/v1',
  generatedAt: '2026-12-17',
  source: '料/答题格式/答题格式与路径库-v3.0.csv',
  sourceSha256: sha(formatBuf),
  count: formatItems.length,
  items: formatItems,
}, null, 2) + '\n', 'utf8');

const contrastSrc = path.join(product, '料', '考点辨析', '考点对比表-v1.0.csv');
const contrastBuf = fs.readFileSync(contrastSrc);
const cRows = parseCsv(contrastBuf.toString('utf8').replace(/^\uFEFF/, ''));
const cHead = cRows.shift().map(trim);
const contrastRows = cRows.map((r) => {
  const o = Object.fromEntries(cHead.map((h, i) => [h, trim(r[i])]));
  const code = (o['考点编码'].split('-')[0] || '').toUpperCase();
  return {
    id: o['考点编码'],
    subjectCode: ['SX', 'WL', 'HX', 'SW'].includes(code) ? code : '',
    object: o['对比对象'],
    objectType: o['对比对象类型'],
    dimension: o['差异维度'],
    self: o['本考点的表现'],
    other: o['对比对象的表现'],
    judge: o['怎么判'],
    source: o['来源'],
  };
}).filter((x) => x.id);
fs.writeFileSync(path.join(outDir, 'contrast.json'), JSON.stringify({
  schema: 'workbench/exam-contrast/v1',
  generatedAt: '2026-12-17',
  source: '料/考点辨析/考点对比表-v1.0.csv',
  sourceSha256: sha(contrastBuf),
  count: contrastRows.length,
  rows: contrastRows,
}, null, 2) + '\n', 'utf8');

const ktDir = path.join(product, '料', '知识表');
const tables = [];
for (const f of fs.readdirSync(ktDir).filter((x) => x.endsWith('.json')).sort()) {
  const j = JSON.parse(fs.readFileSync(path.join(ktDir, f), 'utf8').replace(/^\uFEFF/, ''));
  if (!Array.isArray(j.cols) || !Array.isArray(j.rows) || !j.rows.length) continue;
  const note = trim(j._note);
  tables.push({
    id: j.id,
    name: j.name,
    sub: j.sub,
    code: CODE[j.sub] || '',
    board: trim(j.board),
    grade: trim(j.grade),
    kind: trim(j.kind),
    cols: j.cols.map(trim),
    rows: j.rows,
    checkFlag: /待核|抽样核对/.test(note + trim(j.name)),
    file: f,
  });
}
fs.writeFileSync(path.join(outDir, 'tables.json'), JSON.stringify({
  schema: 'workbench/exam-tables/v1',
  generatedAt: '2026-12-17',
  source: '料/知识表/*.json',
  sourceSha256: sha(JSON.stringify(tables.map((t) => ({ file: t.file, id: t.id, cols: t.cols, rows: t.rows })))),
  count: tables.length,
  subjectTables: tables.filter((t) => t.code).length,
  crossTables: tables.filter((t) => !t.code).length,
  tables,
}, null, 2) + '\n', 'utf8');

console.log(`exam facts：答题格式 ${formatItems.length} 条 / 考点辨析 ${contrastRows.length} 条 / 知识表 ${tables.length} 张（学科 ${tables.filter((t) => t.code).length}，跨科 ${tables.filter((t) => !t.code).length}）→ content/exam/`);