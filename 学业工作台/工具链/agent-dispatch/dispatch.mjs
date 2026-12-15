import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REGISTRY = JSON.parse(fs.readFileSync(path.join(HERE, 'agents.json'), 'utf8'));
const OUT_ROOT = 'E:/高中系统工程/学业工作台/收件箱/20261215-平台派单';

const [agentId, promptFile, ...flags] = process.argv.slice(2);
const noSend = flags.includes('--no-send');
const agent = REGISTRY.agents[agentId];
if (!agent) {
  console.error('未知平台：' + agentId + '；可选：' + Object.keys(REGISTRY.agents).join(', '));
  process.exit(1);
}
if (!promptFile || !fs.existsSync(promptFile)) {
  console.error('缺少派单文件或文件不存在：' + promptFile);
  process.exit(1);
}

const PORT = agent.port || 9222;
const text = '按下面这份派单执行，直接开工，不要先反问我；产物写到指定目录后，只回一行清单。\n\n'
  + fs.readFileSync(promptFile, 'utf8').replace(/\r\n/g, '\n');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function cdpTargets() {
  try {
    const r = await fetch(`http://127.0.0.1:${PORT}/json/list`);
    if (!r.ok) return null;
    return await r.json();
  } catch { return null; }
}

async function ensurePort() {
  let list = await cdpTargets();
  if (list) return list;
  if (!agent.launch) throw new Error('端口未开且未配置启动路径');
  console.log('端口 ' + PORT + ' 未开，按注册表启动：' + agent.launch);
  spawn(agent.launch, ['--remote-debugging-port=' + PORT], { detached: true, stdio: 'ignore' }).unref();
  for (let i = 0; i < 20; i++) {
    await sleep(1500);
    list = await cdpTargets();
    if (list) return list;
  }
  throw new Error('启动后 30 秒内仍未拿到 CDP 目标；该平台可能不支持调试端口');
}

function connect(url) {
  const ws = new WebSocket(url);
  let id = 0;
  const pending = new Map();
  const ready = new Promise((res, rej) => {
    ws.addEventListener('open', res);
    ws.addEventListener('error', rej);
  });
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  });
  const send = (method, params = {}) => new Promise((res) => {
    const mid = ++id;
    pending.set(mid, res);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  const evaluate = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true })).result?.result?.value;
  return { ws, ready, send, evaluate };
}

async function main() {
  const list = await ensurePort();
  const pages = (list || []).filter((t) => t.type === 'page');
  if (!pages.length) throw new Error('没有 page 目标');
  const page = pages.find((p) => /index\.html|app/i.test(p.url)) || pages[0];

  const { ws, ready, send, evaluate } = connect(page.webSocketDebuggerUrl);
  await ready;

  const hasEditor = await evaluate(`(() => { const el = document.querySelector('[contenteditable="true"]'); return !!el; })()`);
  if (!hasEditor) throw new Error('页面上没有 contenteditable 输入框；需要按该平台前端改选择器');

  await evaluate(`(() => { const el = document.querySelector('[contenteditable="true"]'); el.focus(); const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); return true; })()`);
  await send('Input.insertText', { text });
  await sleep(600);
  const filled = await evaluate(`document.querySelector('[contenteditable="true"]').innerText.length`);

  let sent = false;
  if (!noSend) {
    const clicked = await evaluate(`(() => {
      const el = document.querySelector('[contenteditable="true"]');
      let box = el;
      for (let i = 0; i < 6 && box.parentElement; i++) {
        box = box.parentElement;
        const btns = [...box.querySelectorAll('button')];
        if (btns.length) { btns[btns.length - 1].click(); return btns.length; }
      }
      return 0;
    })()`);
    await sleep(2500);
    const left = await evaluate(`document.querySelector('[contenteditable="true"]').innerText.length`);
    sent = clicked > 0 && left < filled;
    if (!sent) {
      await evaluate(`document.querySelector('[contenteditable="true"]').focus()`);
      for (const type of ['keyDown', 'keyUp']) {
        await send('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
      }
      await sleep(2000);
      const left2 = await evaluate(`document.querySelector('[contenteditable="true"]').innerText.length`);
      sent = left2 < filled;
    }
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const dir = path.join(OUT_ROOT, agentId);
  fs.mkdirSync(dir, { recursive: true });
  const record = { agent: agentId, name: agent.name, promptFile, filled, sent, noSend, at: stamp, pageUrl: page.url };
  fs.writeFileSync(path.join(dir, stamp + '.json'), JSON.stringify(record, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify(record));
  ws.close();
}

main().catch((e) => { console.error('派单失败：' + e.message); process.exit(1); });