import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const content = path.join(root, 'content');
const boardIndex = JSON.parse(fs.readFileSync(path.join(content, 'indexes/board-index.json'), 'utf8'));
const cdBase = 'http://127.0.0.1:9471';

const tabs = await (await fetch(cdBase + '/json/list')).json();
const page = tabs.find(t => t.type === 'page');
if (!page) throw new Error('no CDP page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.addEventListener('open', resolve, { once: true }); ws.addEventListener('error', reject, { once: true }); });
let seq = 0; const pending = new Map(); const exceptions = [];
ws.addEventListener('message', ev => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) { const { resolve, reject } = pending.get(msg.id); pending.delete(msg.id); if (msg.error) reject(new Error(JSON.stringify(msg.error))); else resolve(msg.result); }
  if (msg.method === 'Runtime.exceptionThrown') exceptions.push(msg.params.exceptionDetails?.exception?.description || msg.params.exceptionDetails?.text || 'exception');
});
function send(method, params = {}) { return new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); }); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function evalJs(expression) { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result?.value; }

await send('Runtime.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: 'http://127.0.0.1:8790/legacy/%E8%A7%A3%E8%A1%8C%E7%9B%B8%E5%BA%94.html?dom=1' });
await sleep(4500);
await evalJs(`document.querySelector('[data-view="cards"]')?.click()`);
await sleep(1200);

const results = [];
for (const b of boardIndex.boards) {
  const src = JSON.parse(fs.readFileSync(path.join(content, 'knowledge/boards/' + b.id + '.json'), 'utf8'));
  const hidden = src.cards.filter(c => c.noncon === true);
  const srcCards = src.cards.filter(c => c.noncon !== true).map(c => ({ id: c.disp || c.id, title: c.c || c.disp_name || '' }));
  const dom = await evalJs(`(() => {
    const sel=document.querySelector('#f-board');
    if(!sel) return {error:'no #f-board'};
    sel.value=${JSON.stringify(b.id)};
    sel.dispatchEvent(new Event('change',{bubbles:true}));
    const ps=[...document.querySelectorAll('select')][2];
    if(ps){ ps.value='0'; ps.dispatchEvent(new Event('change',{bubbles:true})); }
    return {ok:true};
  })()`);
  await sleep(280);
  const cards = await evalJs(`[...document.querySelectorAll('#v-cards .grid .card')].map(c=>({id:(c.querySelector('.id')?.innerText||'').trim(), title:(c.querySelector('.nm')?.innerText||'').trim()}))`);
  const domMap = new Map(cards.map(c => [c.id, c.title]));
  const srcMap = new Map(srcCards.map(c => [c.id, c.title]));
  const missing = [...srcMap.keys()].filter(id => !domMap.has(id));
  const extra = [...domMap.keys()].filter(id => !srcMap.has(id));
  const titleMismatch = [...srcMap.keys()].filter(id => domMap.has(id) && domMap.get(id) !== srcMap.get(id)).map(id => ({ id, src: srcMap.get(id), dom: domMap.get(id) }));
  results.push({ id: b.id, subject: b.subject, title: b.title, srcCount: srcCards.length, hiddenNoncon: hidden.length, hiddenIds: hidden.map(c => c.disp || c.id), domCount: cards.length, missing: missing.length, extra: extra.length, titleMismatch: titleMismatch.length, missingIds: missing.slice(0, 5), extraIds: extra.slice(0, 5), mismatchSamples: titleMismatch.slice(0, 5), domError: dom?.error || null });
  process.stdout.write(b.id + ' ' + cards.length + '/' + srcCards.length + ' missing=' + missing.length + ' extra=' + extra.length + ' title=' + titleMismatch.length + '\n');
}

const totals = {
  boards: results.length,
  cards: results.reduce((s, r) => s + r.srcCount, 0),
  hiddenNoncon: results.reduce((s, r) => s + r.hiddenNoncon, 0),
  domCards: results.reduce((s, r) => s + r.domCount, 0),
  missing: results.reduce((s, r) => s + r.missing, 0),
  extra: results.reduce((s, r) => s + r.extra, 0),
  titleMismatch: results.reduce((s, r) => s + r.titleMismatch, 0),
  boardsWithMismatch: results.filter(r => r.missing || r.extra || r.titleMismatch || r.domError).length,
  pass: results.every(r => !r.missing && !r.extra && !r.titleMismatch && !r.domError)
};
const report = { schema: 'legacy-dom-parity/v1', generatedAt: new Date().toISOString(), source: 'legacy/解行相应.html DOM via Edge CDP', policy: 'legacy concept view intentionally hides cards with noncon=true; hidden cards remain in source and shadow', totals, exceptions, boards: results };
fs.writeFileSync(path.join(content, 'reports/legacy-dom-parity.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ totals, exceptions: exceptions.slice(0, 5) }, null, 2));
ws.close();
if (!totals.pass) process.exitCode = 1;
