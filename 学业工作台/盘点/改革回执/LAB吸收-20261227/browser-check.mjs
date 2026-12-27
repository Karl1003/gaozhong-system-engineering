import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('E:/高中系统工程/本地AGENTS/工具/dev-kit/node_modules/playwright-core');
const ROOT = 'E:/高中系统工程/学业工作台/应用';
const OUT = 'E:/高中系统工程/学业工作台/盘点/改革回执/LAB吸收-20261227';
const EDGE_DIRS = [
  path.join(process.env['ProgramFiles(x86)'] || '', 'Microsoft/Edge/Application'),
  path.join(process.env.ProgramFiles || '', 'Microsoft/Edge/Application'),
  path.join(process.env.LOCALAPPDATA || '', 'Microsoft/Edge/Application')
];
const edge = EDGE_DIRS.map(d => path.join(d, 'msedge.exe')).find(p => p && fs.existsSync(p));
if (!edge) throw new Error('找不到 Edge');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(String(req.url || '/').split('?')[0]);
  let file = path.resolve(ROOT, '.' + (urlPath === '/' ? '/index.html' : urlPath));
  if (path.relative(path.resolve(ROOT), file).startsWith('..')) { res.writeHead(403); res.end('forbidden'); return; }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(buf);
  });
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const browser = await chromium.launch({ executablePath: edge, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
await page.addInitScript(() => {
  try { localStorage.setItem('sz-prefs-onboarding-v1', JSON.stringify({ seen: true, doneAt: new Date().toISOString() })); } catch (e) {}
});
const errors = [];
const envNoise = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => {
  if (m.type() !== 'error') return;
  if (/ERR_CONNECTION_REFUSED/.test(m.text())) envNoise.push(m.text());
  else errors.push('console: ' + m.text());
});
page.on('requestfailed', r => {
  const fail = (r.failure() && r.failure().errorText) || '';
  if (fail.indexOf('ERR_ABORTED') >= 0 || r.url().indexOf('127.0.0.1:8090') >= 0) return;
  errors.push('requestfailed: ' + r.url() + ' ' + fail);
});
page.on('response', r => { if (r.status() === 403) errors.push('403: ' + r.url()); });
const result = { url: `http://127.0.0.1:${port}/index.html#labkit`, checks: {}, ok: false };
try {
  await page.goto(result.url, { waitUntil: 'load', timeout: 30000 });
  await page.waitForSelector('#labkitOhmBtn', { timeout: 20000 });
  if (await page.locator('#wbOnboard.open').count()) {
    await page.click('#wbOnboard [data-action="onboarding-skip"]');
    await page.waitForTimeout(300);
  }
  if (await page.locator('#wbOnboard.open').count()) await page.evaluate(() => { const b = document.querySelector('#wbOnboard [data-action="onboarding-skip"]'); if (b) b.click(); });
  result.checks.labkitInitialSrc = await page.locator('#labkitFrame').getAttribute('src');
  await page.click('#labkitOhmBtn');
  await page.waitForFunction(() => {
    const f = document.querySelector('#labkitFrame');
    try { return !!(f && f.contentDocument && f.contentDocument.getElementById('predictBtn')); } catch (e) { return false; }
  }, null, { timeout: 15000 });
  result.checks.frameUrls = page.frames().map(f => f.url());
  const frame = page.frames().find(f => f !== page.mainFrame() && f.url().indexOf('演示总台') < 0);
  if (!frame) throw new Error('未找到欧姆定律切片 iframe：' + JSON.stringify(result.checks.frameUrls));
  result.checks.sliceUrl = frame.url();
  result.checks.embeddedInKnownLabFrame = await page.evaluate(() => {
    const f = document.querySelector('#labkitFrame');
    return !!(f && f.closest('.lab-embed-main'));
  });
  for (let i = 1; i <= 3; i++) {
    await frame.fill('#predictionInput', '0.3');
    await frame.fill('#rationaleInput', `第 ${i} 组：R 不变，U=3V，按 I=U/R 预测电流 0.3A`);
    await frame.click('#predictBtn');
    await frame.click('#runBtn');
    await frame.click('#observeBtn');
  }
  await frame.fill('#explanationInput', '定值电阻不变时，观测 o1、o2、o3 显示电源电压 3V 下电流约 0.3A，符合 I=U/R。');
  await frame.click('#explainBtn');
  await page.waitForFunction(() => {
    const f = document.querySelector('#labkitFrame');
    try { return !f.contentDocument.getElementById('completeBtn').disabled; } catch (e) { return false; }
  }, null, { timeout: 8000 });
  await frame.click('#completeBtn');
  await page.waitForTimeout(500);
  const evidence = await page.evaluate(() => {
    const s = window.WB && window.WB.LearningStore;
    if (!s) return null;
    return s.readEvents().filter(e => e.kind === 'lab_done').map(e => ({ id: e.id, kind: e.kind, value: e.value, refs: e.refs }));
  });
  result.checks.labDoneEvents = evidence;
  result.checks.labDoneCount = evidence ? evidence.length : 0;
  result.checks.evidenceBoundaryOk = !!(evidence && evidence[0] && evidence[0].value && evidence[0].value.simulation === true && evidence[0].value.evidenceGrade === 'B' && evidence[0].value.masteryEligible === false);
  await frame.evaluate(() => window.parent.postMessage({ type: 'wb-lab-evidence', event: { kind: 'lab_done', id: 'bad-mastery-test', value: { simulation: true, masteryEligible: true, evidenceGrade: 'B' } } }, window.location.origin));
  if (evidence && evidence[0]) await frame.evaluate((ev) => window.parent.postMessage({ type: 'wb-lab-evidence', event: ev }, window.location.origin), evidence[0]);
  await page.waitForTimeout(250);
  const after = await page.evaluate(() => {
    const s = window.WB && window.WB.LearningStore;
    return s ? { done: s.readEvents().filter(e => e.kind === 'lab_done').length, bad: s.readEvents().filter(e => e.id === 'bad-mastery-test').length } : null;
  });
  result.checks.rejectedMastery = !!(after && after.done === 1 && after.bad === 0);
  result.checks.duplicateIdempotent = !!(after && after.done === 1);
  result.checks.sliceMessage = await frame.locator('#sliceMessage').textContent();
  result.checks.observationRows = await frame.locator('#observationBody tr').count();
  await page.evaluate(() => window.openTool('graph', { view: 'physics' }));
  await page.waitForTimeout(300);
  result.checks.graphViewPhysicsSrc = await page.locator('#toolEmbed iframe').getAttribute('src').catch(() => '');
  await page.evaluate(() => window.openTool('graph'));
  await page.waitForTimeout(300);
  result.checks.graphViewDefaultSrc = await page.locator('#toolEmbed iframe').getAttribute('src').catch(() => '');
  result.checks.graphViewOk = /graphView=physics/.test(result.checks.graphViewPhysicsSrc || '') && /graphView=math/.test(result.checks.graphViewDefaultSrc || '');
  result.checks.consoleErrors = errors;
  result.checks.envNoise = envNoise;
  result.ok = result.checks.labDoneCount === 1 && result.checks.evidenceBoundaryOk && result.checks.rejectedMastery && result.checks.duplicateIdempotent && result.checks.observationRows === 3 && result.checks.graphViewOk && errors.length === 0;
  await page.screenshot({ path: path.join(OUT, 'labkit-ohm-embedded.png'), fullPage: false });
} catch (e) {
  result.error = e.stack || String(e);
  result.checks.consoleErrors = errors;
} finally {
  await browser.close();
  server.close();
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'browser-check.json'), JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.ok ? 0 : 1);
}