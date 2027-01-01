// v41-drafts-audit 只读证据脚本 A：pins 重算 + 草案引用文件清单
// 只读取 E:\高中系统工程，不写任何被审计目录；仅把结果打印到 stdout（由调用方重定向到本报告目录）。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = 'E:/高中系统工程';
const V4 = '学业工作台/盘点/项目体系/回执/P-209/互通/v4';
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const abs = (rel) => path.join(ROOT, ...rel.split('/'));
const SNAP = new Date('2027-01-01T11:00:00+08:00').getTime();

const pins = JSON.parse(fs.readFileSync(abs(V4 + '/channels/_基线-pins-v4.json'), 'utf8'));
const pinMap = new Map(pins.files.map((f) => [f.path.replace(/\\/g, '/'), f]));

const drift = [];
const missingPinned = [];
for (const f of pins.files) {
  const p = abs(f.path);
  if (!fs.existsSync(p)) { missingPinned.push(f.path); continue; }
  const buf = fs.readFileSync(p);
  const h = sha256(buf);
  if (buf.length !== f.bytes || h !== f.sha256) {
    const st = fs.statSync(p);
    drift.push({
      path: f.path,
      pinnedBytes: f.bytes, nowBytes: buf.length,
      pinnedSha16: f.sha256.slice(0, 16), nowSha16: h.slice(0, 16),
      bytesChanged: buf.length !== f.bytes, shaChanged: h !== f.sha256,
      mtime: st.mtime.toISOString()
    });
  }
}

const draftIds = [
  'p401-question-knowledge', 'p201-todayplan-questionids', 'p208-stage-question-pointer',
  'p210-six-card-hooks', 'p300-param-direct'
];
const refs = {};
for (const id of draftIds) {
  const dj = JSON.parse(fs.readFileSync(abs(`${V4}/drafts/${id}/draft.json`), 'utf8'));
  const rows = [];
  const seen = new Set();
  const addRef = (raw, kind, detail) => {
    let rel = String(raw).replace(/\\/g, '/');
    let isNew = false;
    if (rel.startsWith('【新增】')) { isNew = true; rel = rel.replace('【新增】', ''); }
    const hashIdx = rel.indexOf('#');
    const filePart = hashIdx >= 0 ? rel.slice(0, hashIdx) : rel;
    const pointer = hashIdx >= 0 ? rel.slice(hashIdx + 1) : null;
    const key = filePart + '|' + (pointer || '');
    if (seen.has(key)) return;
    seen.add(key);
    const exists = fs.existsSync(abs(filePart));
    const st = exists ? fs.statSync(abs(filePart)) : null;
    const pin = pinMap.get(filePart);
    let pinState = 'not-in-pins';
    let hashNow16 = null;
    if (exists) {
      const buf = fs.readFileSync(abs(filePart));
      hashNow16 = sha256(buf).slice(0, 16);
      if (pin) pinState = (buf.length === pin.bytes && hashNow16 === pin.sha256.slice(0, 16)) ? 'match' : 'DRIFT';
    }
    rows.push({
      kind, file: filePart, pointer, isNew, exists,
      bytes: st ? st.size : null,
      mtime: st ? st.mtime.toISOString() : null,
      mtimeAfterSnapshot: st ? st.mtime.getTime() > SNAP : null,
      pinState, pinBytes: pin ? pin.bytes : null, pinSha16: pin ? pin.sha256.slice(0, 16) : null,
      nowSha16: hashNow16,
      detail: detail || null
    });
  };
  for (const f of (dj.target?.files || [])) addRef(f, 'target-file');
  for (const op of (dj.ops || [])) {
    addRef(op.path, 'op-' + op.op, op.id || op.why || null);
    const c = op.value?.check;
    if (c?.file) addRef(c.file, 'op-check-file', op.id);
    if (Array.isArray(c?.files)) for (const cf of c.files) addRef(cf, 'op-check-files', op.id);
  }
  for (const f of (dj.newFiles || [])) addRef(f, 'newFile');
  refs[id] = rows;
}

console.log(JSON.stringify({
  generatedAt: new Date().toISOString(),
  snapshot: '2027-01-01T11:00:00+08:00',
  pinsCount: pins.count,
  pinsRecomputed: pins.files.length,
  missingPinned,
  pinnedDrift: drift,
  refs
}, null, 2));
