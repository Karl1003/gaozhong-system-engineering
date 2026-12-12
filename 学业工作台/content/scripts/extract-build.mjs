import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const content = path.join(root, 'content');
const base = 'http://127.0.0.1:9333';
const url = 'http://127.0.0.1:8767/建设区/AI主题全景.html?m1=1';
const tableIndex = JSON.parse(fs.readFileSync(path.join(root, '应用-v2/contracts/build-table-index.json'), 'utf8')).tables;
const sectionIndex = JSON.parse(fs.readFileSync(path.join(root, '应用-v2/contracts/build-section-index.json'), 'utf8'));
const methods = JSON.parse(fs.readFileSync(path.join(root, '应用-v2/methods/methods.registry.json'), 'utf8'));
const tools = JSON.parse(fs.readFileSync(path.join(root, '应用-v2/contracts/tool-index.json'), 'utf8'));

const list = await (await fetch(base + '/json/list')).json();
const page = list.find(t => t.type === 'page');
if (!page) throw new Error('no page target');
const ws = new WebSocket(page.webSocketDebuggerUrl);
let seq = 0;
const pending = new Map();
ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
await new Promise(r => (ws.onopen = r));
function send(method, params = {}) { return new Promise(res => { const id = ++seq; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); }); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ev(expression) { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.text || 'eval error'); return r.result?.result?.value; }
await send('Page.enable');
await send('Runtime.enable');
await send('Page.navigate', { url });
await sleep(2500);
for (let i = 0; i < 50; i++) { if ((await ev('document.readyState')) === 'complete') break; await sleep(150); }
await sleep(700);
const raw = await ev(`(() => {
  const txt = el => (el && el.innerText ? el.innerText.trim().replace(/\\s+/g, ' ') : '');
  const tables = [...document.querySelectorAll('table')].map((t, i) => {
    const section = t.closest('section');
    let heading = '';
    let n = t.previousElementSibling;
    while (n) { if (/^H[1-6]$/.test(n.tagName)) { heading = txt(n); break; } n = n.previousElementSibling; }
    if (!heading) {
      let p = t.parentElement;
      while (p && !heading) {
        const hs = [...p.querySelectorAll(':scope > h1, :scope > h2, :scope > h3, :scope > h4')];
        const before = hs.filter(h => h.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING).pop();
        if (before) heading = txt(before);
        p = p.parentElement;
      }
    }
    const headRow = t.tHead ? t.tHead.rows[0] : null;
    return {
      index: i,
      sectionId: section ? (section.id || '') : '',
      heading,
      caption: txt(t.caption),
      headers: headRow ? [...headRow.cells].map(txt) : [],
      rows: [...t.rows].map(tr => [...tr.cells].map(txt)),
      html: t.outerHTML,
      textLen: txt(t).length
    };
  });
  return { title: document.title, count: tables.length, tables };
})()`);
if (raw.count !== tableIndex.length) throw new Error(`table count mismatch: DOM ${raw.count} index ${tableIndex.length}`);

const tables = raw.tables.map((t, i) => {
  const meta = tableIndex[i] || {};
  return {
    ...meta,
    index: i,
    domSectionId: t.sectionId || meta.domSectionId || '',
    heading: t.heading || meta.heading || '',
    caption: t.caption || '',
    headers: t.headers,
    rows: t.rows,
    html: t.html,
    textLen: t.textLen
  };
});

const source = {
  file: '建设区/AI主题全景.html',
  extractedAt: new Date().toISOString(),
  domTables: raw.count,
  indexTables: tableIndex.length
};
const out = {
  schemaVersion: 'content/v1',
  kind: 'build-tables',
  source,
  count: tables.length,
  tables
};
const write = (rel, obj) => { const p = path.join(content, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify(obj, null, 2) + '\n', 'utf8'); };
write('build/tables.json', out);
write('build/sections.json', { schemaVersion: 'content/v1', kind: 'build-sections', source: { file: '应用-v2/contracts/build-section-index.json' }, count: sectionIndex.sections?.length || sectionIndex.count || 0, ...sectionIndex });
write('methods/registry.json', { schemaVersion: 'content/v1', kind: 'methods', source: { file: '应用-v2/methods/methods.registry.json' }, ...methods });
write('toolbox/registry.json', { schemaVersion: 'content/v1', kind: 'toolbox-registry', source: { file: '应用-v2/contracts/tool-index.json' }, ...tools });
const report = {
  schemaVersion: 'content/v1',
  generatedAt: new Date().toISOString(),
  source,
  counts: { buildTables: tables.length, sections: sectionIndex.sections?.length || sectionIndex.count || 0, methods: methods.methods?.length || 0, tools: tools.tools?.length || 0 },
  tableTitles: tables.slice(0, 5).map(t => ({ id: t.id, title: t.title, rows: t.rows.length, cols: t.headers.length }))
};
write('reports/extract-build-report.json', report);
console.log(JSON.stringify(report.counts, null, 2));
console.log('tables:', tables.length, 'bytes:', fs.statSync(path.join(content, 'build/tables.json')).size);
ws.close();
