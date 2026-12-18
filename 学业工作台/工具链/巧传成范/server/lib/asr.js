const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const util = require('./util');

const PYTHON = process.env.WB_ASR_PYTHON || 'D:\\Tools\\asr-venv\\Scripts\\python.exe';
const MODEL_DIR = process.env.WB_ASR_MODEL || 'D:\\Tools\\models\\fw-small';
const WORKER = path.join(__dirname, 'asr_worker.py');
const TMP_DIR = path.join(os.tmpdir(), 'wb-asr');
const MAX_AUDIO_BODY = 8 * 1024 * 1024;
const REQUEST_TIMEOUT_MS = 45000;
const MODEL_NAME = path.basename(MODEL_DIR);

const MIME_EXT = [
  ['audio/webm', '.webm'],
  ['video/webm', '.webm'],
  ['audio/ogg', '.ogg'],
  ['audio/mp4', '.m4a'],
  ['audio/mpeg', '.mp3'],
  ['audio/wav', '.wav'],
  ['audio/x-wav', '.wav'],
  ['audio/wave', '.wav']
];

let child = null;
let nextId = 1;
let queue = Promise.resolve();
let lastStderr = '';
let failedAt = 0;
const pending = new Map();

function installed() {
  return fs.existsSync(PYTHON) && fs.existsSync(MODEL_DIR) && fs.existsSync(WORKER);
}

function extFor(mime) {
  const m = String(mime || '').toLowerCase();
  for (const pair of MIME_EXT) if (m.indexOf(pair[0]) === 0) return pair[1];
  return '.webm';
}

function rejectAll(reason) {
  for (const item of pending.values()) {
    clearTimeout(item.timer);
    item.reject(reason);
  }
  pending.clear();
}

function spawnWorker() {
  lastStderr = '';
  child = spawn(PYTHON, ['-u', WORKER], {
    windowsHide: true,
    stdio: ['pipe', 'pipe', 'pipe'],
    env: Object.assign({}, process.env, { PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8', WB_ASR_MODEL: MODEL_DIR })
  });
  let buf = '';
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', (chunk) => {
    buf += chunk;
    let idx;
    while ((idx = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 1);
      if (!line) continue;
      let msg;
      try { msg = JSON.parse(line); } catch (err) { continue; }
      const item = pending.get(msg.id);
      if (!item) continue;
      pending.delete(msg.id);
      clearTimeout(item.timer);
      if (msg.ok) item.resolve(msg);
      else item.reject(new util.ApiError(502, msg.error || 'ASR_FAILED', msg.message || '本地语音识别失败'));
    }
  });
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk) => {
    lastStderr = (lastStderr + chunk).slice(-2000);
  });
  child.on('error', (err) => {
    const e = new util.ApiError(503, 'ASR_UNAVAILABLE', '本地语音进程启动失败：' + err.message);
    rejectAll(e);
    child = null;
  });
  child.on('exit', (code) => {
    const detail = lastStderr.trim().split('\n').pop() || ('退出码 ' + code);
    const e = new util.ApiError(503, 'ASR_UNAVAILABLE', '本地语音进程已退出：' + detail.slice(0, 200));
    rejectAll(e);
    child = null;
    failedAt = Date.now();
  });
}

function ensureWorker() {
  if (!installed()) {
    throw new util.ApiError(503, 'ASR_NOT_INSTALLED', '本地语音未安装：需要 ' + PYTHON + ' 与模型 ' + MODEL_DIR);
  }
  if (failedAt && Date.now() - failedAt < 5000) {
    throw new util.ApiError(503, 'ASR_UNAVAILABLE', '本地语音进程刚刚异常退出，5 秒后自动重试');
  }
  if (!child) spawnWorker();
  return child;
}

function call(payload, timeoutMs) {
  return new Promise((resolve, reject) => {
    let worker;
    try { worker = ensureWorker(); } catch (err) { return reject(err); }
    const id = nextId++;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new util.ApiError(504, 'ASR_TIMEOUT', '本地语音识别超时（' + Math.round(timeoutMs / 1000) + ' 秒）'));
      try { worker.kill(); } catch (err) {}
    }, timeoutMs);
    pending.set(id, { resolve, reject, timer });
    try {
      worker.stdin.write(JSON.stringify(Object.assign({ id: id }, payload)) + '\n');
    } catch (err) {
      pending.delete(id);
      clearTimeout(timer);
      reject(new util.ApiError(503, 'ASR_UNAVAILABLE', '本地语音进程写入失败：' + err.message));
    }
  });
}

function warm() {
  if (!installed()) return Promise.resolve(false);
  queue = queue.then(() => call({ action: 'ping' }, REQUEST_TIMEOUT_MS)).then(() => true).catch(() => false);
  return queue;
}

function transcribe(buffer, mime) {
  if (!buffer || !buffer.length) {
    return Promise.reject(new util.ApiError(400, 'EMPTY_AUDIO', '没有收到录音数据'));
  }
  if (buffer.length > MAX_AUDIO_BODY) {
    return Promise.reject(new util.ApiError(413, 'PAYLOAD_TOO_LARGE', '录音超过 8 MB，请说短一点'));
  }
  const run = async () => {
    fs.mkdirSync(TMP_DIR, { recursive: true });
    const file = path.join(TMP_DIR, 'clip-' + crypto.randomBytes(6).toString('hex') + extFor(mime));
    try {
      fs.writeFileSync(file, buffer);
      const res = await call({ path: file }, REQUEST_TIMEOUT_MS);
      return {
        ok: true,
        text: String(res.text || '').trim(),
        ms: res.ms || 0,
        audioSeconds: res.audioSeconds || 0,
        engine: 'faster-whisper',
        model: MODEL_NAME,
        bytes: buffer.length
      };
    } finally {
      try { fs.unlinkSync(file); } catch (err) {}
    }
  };
  const job = queue.then(run, run);
  queue = job.then(() => undefined, () => undefined);
  return job;
}

function health() {
  const info = {
    available: installed(),
    warm: !!child && pending.size === 0,
    engine: 'faster-whisper',
    model: MODEL_NAME,
    python: PYTHON,
    modelDir: MODEL_DIR,
    maxBytes: MAX_AUDIO_BODY
  };
  if (!info.available) {
    info.missing = [];
    if (!fs.existsSync(PYTHON)) info.missing.push('python');
    if (!fs.existsSync(MODEL_DIR)) info.missing.push('model');
    if (!fs.existsSync(WORKER)) info.missing.push('worker');
  } else if (!child && !(failedAt && Date.now() - failedAt < 5000)) {
    warm();
  }
  return info;
}

function shutdown() {
  if (child) {
    try { child.stdin.write(JSON.stringify({ id: nextId++, action: 'quit' }) + '\n'); } catch (err) {}
    try { child.kill(); } catch (err) {}
    child = null;
  }
}

process.on('exit', shutdown);

module.exports = { transcribe, health, warm, shutdown, MAX_AUDIO_BODY, installed, PYTHON, MODEL_DIR };