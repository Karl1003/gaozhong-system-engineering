import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const APP = 'E:\\高中系统工程\\学业工作台\\应用';
const OUT = 'E:\\高中系统工程\\学业工作台\\收件箱\\20261221-壁纸引擎借鉴';
const port = 9354;
const httpPort = 8810;
const edge = [
  path.join(process.env['ProgramFiles(x86)'] || '', 'Microsoft/Edge/Application/msedge.exe'),
  path.join(process.env.ProgramFiles || '', 'Microsoft/Edge/Application/msedge.exe'),
  path.join(process.env.LOCALAPPDATA || '', 'Microsoft/Edge/Application/msedge.exe')
].find((p) => p && fs.existsSync(p));
if (!edge) throw new Error('edge not found');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'wb-eyecare-'));
const proc = spawn(edge, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=' + port, '--user-data-dir=' + profile, '--window-size=1440,1000', 'about:blank'
], { stdio: 'ignore' });
const server = spawn('python', ['-m', 'http.server', String(httpPort), '--bind', '127.0.0.1', '--directory', APP], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  let target = null;
  for (let i = 0; i < 40 && !target; i++) {
    try { const list = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json(); target = list.find((x) => x.type === 'page'); } catch (e) { void e; }
    if (!target) await sleep(250);
  }
  if (!target) throw new Error('no CDP page');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let seq = 0;
  const pending = new Map();
  const errors = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { const p = pending.get(msg.id); pending.delete(msg.id); msg.error ? p.rej(new Error(JSON.stringify(msg.error))) : p.res(msg.result); }
    else if (msg.method === 'Runtime.exceptionThrown') errors.push((msg.params.exceptionDetails.url || '') + ':' + (msg.params.exceptionDetails.lineNumber + 1) + ' ' + msg.params.exceptionDetails.text);
  };
  const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
  const evalJs = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  const waitFor = async (expr, tries = 60) => { for (let i = 0; i < tries; i++) { try { if (await evalJs(expr)) return true; } catch (e) { void e; } await sleep(250); } return false; };
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  const url = 'http://127.0.0.1:' + httpPort + '/index.html#today';
  for (let i = 0; i < 30; i++) { try { const r = await fetch(url); if (r.ok) break; } catch (e) { void e; } await sleep(200); }
  await send('Page.navigate', { url });
  await waitFor("typeof WBSettings !== 'undefined' && document.readyState !== 'loading'");
  await sleep(500);
  const report = {};
  for (const base of ['coldlight', 'soviet']) {
    for (const theme of ['day', 'night']) {
      await evalJs(`localStorage.setItem('wb-settings-v1', JSON.stringify({base:'${base}',theme:'${theme}',sfx:false,bgm:false,fxTuned:1,eye:'soft'}))`);
      await send('Page.reload', { ignoreCache: true });
      await waitFor("typeof WBSettings !== 'undefined' && document.readyState !== 'loading'");
      await sleep(1200);
      const styles = await evalJs(`(()=>{const cs=getComputedStyle(document.documentElement);const b=getComputedStyle(document.body);return {eye:document.documentElement.dataset.eye,base:document.documentElement.dataset.base,theme:document.documentElement.dataset.theme,bg:cs.getPropertyValue('--bg').trim(),panel:cs.getPropertyValue('--panel').trim(),tx:cs.getPropertyValue('--tx').trim(),tx2:cs.getPropertyValue('--tx2').trim(),tx3:cs.getPropertyValue('--tx3').trim(),acc:cs.getPropertyValue('--acc').trim(),acc2:cs.getPropertyValue('--acc2').trim(),bodyBg:b.backgroundColor,bodyColor:b.color}})()`);
      const shot = await send('Page.captureScreenshot', { format: 'png' });
      const name = `借鉴-${base === 'coldlight' ? '轨道控制' : '苏维埃波'}-${theme === 'day' ? '昼' : '夜'}.png`;
      fs.writeFileSync(path.join(OUT, name), Buffer.from(shot.data, 'base64'));
      report[`${base}-${theme}`] = styles;
    }
  }
  await evalJs(`localStorage.setItem('wb-settings-v1', JSON.stringify({base:'coldlight',theme:'light',sfx:false,bgm:false,fxTuned:1,eye:'soft'}))`);
  await send('Page.reload', { ignoreCache: true });
  await waitFor("typeof WBSettings !== 'undefined' && document.readyState !== 'loading'");
  await sleep(900);
  await evalJs('WBSettings.open()');
  await sleep(600);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(OUT, '借鉴-轨道控制-设置外观.png'), Buffer.from(shot.data, 'base64'));
  console.log(JSON.stringify({ report, errors }, null, 2));
  await send('Browser.close').catch(() => {});
}
try { await main(); } finally { try { proc.kill(); } catch (e) { void e; } try { server.kill(); } catch (e) { void e; } }
