// 三条验收命令：node accept.mjs standalone | embed | remove
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const core = require('./pendulum-core.js');
const view = require('./pendulum-view.js');
const notebook = require('./notebook-view.js');
const root = require('./combo-root.js');

const scene = JSON.parse(fs.readFileSync(path.join(here, 'scene-pendulum.json'), 'utf8'));
const contract = JSON.parse(fs.readFileSync(path.join(here, 'lab.equipment.pendulum.json'), 'utf8'));
const ok = (c, m) => { if (!c) { console.error('FAIL:', m); process.exit(1); } };

function registerAll() {
  root.register({ id: 'lab.equipment.pendulum', core, view, entry: { deepLink: contract.entry.deepLink } });
  root.register({ id: 'view.notebook', view: notebook });
}

const mode = process.argv[2];
if (mode === 'standalone') {
  const s = core.createState({ L: 1.2, angle: 3, n: 20 });
  core.start(s);
  let guard = 0;
  while (s.running && guard++ < 200000) core.step(s, 1 / 60);
  ok(!s.running, 'run should finish');
  ok(s.rows.length === 1 && s.lastRun, 'one row recorded');
  ok(Math.abs(s.lastRun.T - s.Tsmall) / s.Tsmall < 0.005, 'T close to small-angle T0');
  ok(Math.abs(s.lastRun.err) < 1, 'g error < 1%');
  ok(Math.abs(s.lastRun.gMeas - 9.8) < 0.1, 'gMeas near 9.8');
  const html = view.render(s, {});
  ok(html.includes('data-act="start"') && html.includes('g测 = '), 'view renders controls + g readout');
  ok(html.includes('<tr class="cur">'), 'view renders current row');
  console.log('PASS standalone: T=' + s.lastRun.T.toFixed(3) + 's gMeas=' + s.lastRun.gMeas.toFixed(2) + ' err=' + s.lastRun.err.toFixed(2) + '%');
} else if (mode === 'embed') {
  registerAll();
  const sc = JSON.parse(JSON.stringify(scene));
  sc.sectionId = 'WL-3-4';
  const host = root.mount(sc);
  const html0 = host.render();
  ok(html0.includes('data-section="WL-3-4"') && html0.includes('学习节 WL-3-4'), 'section context shown');
  ok(html0.includes('data-mod="lab.equipment.pendulum"') && html0.includes('data-mod="view.notebook"'), 'both modules mounted');
  const r1 = host.act('lab.equipment.pendulum', 'start');
  ok(r1.ok && host.events.some(e => e.type === 'run-finished'), 'run event emitted');
  const r2 = host.act('lab.equipment.pendulum', 'save');
  ok(r2.ok && host.records.length === 1, 'record stored');
  const rec = host.records[0];
  ok(rec.sectionId === 'WL-3-4' && rec.targetId === '物理演示.html#pendulum' && rec.row && rec.row.T > 0, 'record carries sectionId + targetId + row');
  ok(host.render().includes('WL-3-4 · 物理演示.html#pendulum'), 'notebook shows the record');
  console.log('PASS embed: records=' + host.records.length + ' targetId=' + rec.targetId + ' sectionId=' + rec.sectionId);
} else if (mode === 'remove') {
  registerAll();
  const sc = JSON.parse(JSON.stringify(scene));
  sc.sectionId = 'WL-3-4';
  const host = root.mount(sc);
  host.act('lab.equipment.pendulum', 'start');
  host.act('lab.equipment.pendulum', 'save');
  ok(host.records.length === 1, 'record exists before unmount');
  host.unmount('lab.equipment.pendulum');
  const html = host.render();
  ok(html.includes('本器材未装载（缺件）') && html.includes('返回实验室'), 'fail state shown');
  ok(html.includes('data-mod-view="notebook"') && html.includes('<h3>记录页</h3>'), 'notebook still renders');
  ok(host.records.length === 1, 'records preserved after unmount');
  ok(host.act('lab.equipment.pendulum', 'start').ok === false, 'unmounted module refuses actions');
  console.log('PASS remove: shell+notebook survive, records=' + host.records.length);
} else {
  console.error('usage: node accept.mjs standalone|embed|remove');
  process.exit(2);
}
