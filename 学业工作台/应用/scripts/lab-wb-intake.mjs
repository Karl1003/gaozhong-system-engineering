import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(HERE, '..');
const WB = path.resolve(APP, '..');
const REPO = path.resolve(WB, '..');
const LAB = path.join(APP, 'zones', 'lab');
const INBOX = path.join(WB, '收件箱', '20261231-wb-实验室UI动效巡检', '至0114');
const BRIEF = process.argv.includes('--brief');
const read = (p) => fs.readFileSync(p, 'utf8');
const has = (p) => fs.existsSync(p);
const rel = (p) => path.relative(REPO, p).replace(/\\/g, '/');

const out = {
  generatedAt: new Date().toISOString(),
  inbox: { path: rel(INBOX), found: has(INBOX) },
  progress: null,
  ledger: null,
  checklist: null,
  items: [],
  safety: null,
  pass: false
};

if (has(path.join(INBOX, '进度.json'))) {
  try {
    const p = JSON.parse(read(path.join(INBOX, '进度.json')));
    out.progress = {
      line: p.line || '',
      date: p.date || '',
      baselineCommit: p.baselineCommit || '',
      ledgerTotal: p.ledger?.total ?? null,
      byStatus: p.ledger?.byStatus || null,
      catalogCount: p.catalogCount ?? null,
      contractCountsText: p.contractCounts?.result || ''
    };
  } catch (e) {
    out.progress = { error: String(e.message || e) };
  }
}

let ledgerDoc = null;
if (has(path.join(INBOX, 'B1', 'issue-ledger.json'))) {
  try {
    ledgerDoc = JSON.parse(read(path.join(INBOX, 'B1', 'issue-ledger.json')));
    const issues = Array.isArray(ledgerDoc.issues) ? ledgerDoc.issues : [];
    const open = issues.filter((x) => x.status !== '关闭');
    out.ledger = {
      total: issues.length,
      open: open.length,
      closed: issues.length - open.length,
      openIds: open.map((x) => x.id),
      bySeverity: ledgerDoc.bySeverity || null,
      byStatus: ledgerDoc.byStatus || null
    };
  } catch (e) {
    out.ledger = { error: String(e.message || e) };
  }
}

if (has(path.join(INBOX, '0102-持续推进', '主线一键收口清单.md'))) {
  const md = read(path.join(INBOX, '0102-持续推进', '主线一键收口清单.md'));
  out.checklist = {
    found: true,
    mentions: ['L3-032', 'L3-031', 'L3-023', 'L3-019', 'L3-033'].filter((id) => md.includes(id)),
    patchFiles: fs.readdirSync(path.join(INBOX, '0102-持续推进')).filter((n) => /\.(patch|mjs)$/.test(n)).sort()
  };
} else {
  out.checklist = { found: false, mentions: [], patchFiles: [] };
}

const push = (item) => { out.items.push(item); };

const bases = read(path.join(LAB, 'lab-bases.css'));
const mathFormula = /\.math-formula-card\s+\.formula\{[^}]*color:var\(--sci-ink\)/.test(bases);
const sovietRule = /html\[data-base="soviet"\][^{]*\.basis-grid b[^{]*\{[^}]*#9c2f21/i.test(bases) && /html\[data-base="soviet"\][^{]*\.basis-src>b?[^{]*\{[^}]*#9c2f21/i.test(bases);
const sovietToken = /--acc:#9c2f21/i.test(bases);
push({ id: 'L3-032', owner: 'main', status: 'absorbed-scoped', pass: mathFormula && (sovietRule || sovietToken), detail: { mathFormula, sovietRule, sovietToken } });

const examMarkers = [
  ['phy-exam.js', 'id="phyExamCanvas" role="img" aria-label="物理'],
  ['chem-exam.js', 'id="chemExamCanvas" role="img" aria-label="化学'],
  ['bio-exam.js', 'id="bioExamCanvas" role="img" aria-label="生物']
];
const examDetail = {};
let examPass = true;
for (const [file, marker] of examMarkers) {
  const ok = read(path.join(LAB, file)).includes(marker);
  examDetail[file] = ok;
  if (!ok) examPass = false;
}
push({ id: 'L3-031', owner: 'main', status: 'absorbed-partial-aria', pass: examPass, detail: examDetail });

const sound = read(path.join(LAB, 'lab-sound.js'));
const soundDetail = {
  watcher: sound.includes('watchLearningOutcomes'),
  dedupe: sound.includes('WeakMap'),
  examScope: sound.includes('exam-result'),
  alert: sound.includes("'alert'"),
  complete: sound.includes("'complete'")
};
push({ id: 'L3-023', owner: 'main', status: 'absorbed-deduped', pass: Object.values(soundDetail).every(Boolean), detail: soundDetail });

const reduceFiles = ['phy-resonance-view.js', 'phy-sensor-view.js', 'phy-problem.js', 'bio-plasmolysis.js', 'bio-transport.js', 'bio-respiration.js', 'bio-pigments.js', 'bio-blood.js'];
const reduceDetail = {};
let reducePass = true;
for (const f of reduceFiles) {
  const src = read(path.join(LAB, f));
  const n = (src.match(/prefers-reduced-motion: reduce/g) || []).length;
  reduceDetail[f] = n;
  if (n < 1) reducePass = false;
}
push({ id: 'L3-033', owner: 'main', status: 'absorbed', pass: reducePass, detail: reduceDetail });

let safetyRuntime = null;
try {
  const src = read(path.join(LAB, 'experiments-data.js'));
  const sandbox = { window: {} };
  vm.runInNewContext(src, sandbox);
  const labs = sandbox.window.LAB_CATALOG?.labs || [];
  const withSafety = labs.filter((x) => String(x.safety || '').trim()).length;
  const line = src.split('\n').find((l) => /^\s*var\s+manualSafety\s*=\s*\{/.test(l)) || '';
  const manualKeys = (line.match(/"[A-Za-z0-9._-]+"\s*:/g) || []).length;
  safetyRuntime = { labs: labs.length, withSafety, manualSafetyKeys: manualKeys };
} catch (e) {
  safetyRuntime = { error: String(e.message || e) };
}
out.safety = { owner: 'P-316', action: 'route-not-edit', runtime: safetyRuntime };
push({ id: 'L3-019', owner: 'P-316', status: 'routed', pass: true, detail: safetyRuntime });

const mainItems = out.items.filter((x) => x.owner === 'main');
const mainPass = mainItems.filter((x) => x.pass).length;
const failedMain = mainItems.filter((x) => !x.pass).map((x) => x.id);
out.pass = out.items.filter((x) => x.owner === 'main').every((x) => x.pass);

if (BRIEF) {
  if (out.pass) {
    console.log(`lab-wb-intake PASS main ${mainPass}/${mainItems.length} routed 1 safety ${safetyRuntime.withSafety ?? '?'}/${safetyRuntime.labs ?? '?'} open ${out.ledger?.open ?? '?'}`);
  } else {
    console.log(`lab-wb-intake FAIL main ${mainPass}/${mainItems.length} failed ${failedMain.join(',')}`);
  }
} else {
  console.log(JSON.stringify(out, null, 2));
}
process.exit(out.pass ? 0 : 1);
