import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ISO = path.resolve(HERE, '..');
const PATCH = path.join(ISO, 'v19-应试判断逻辑库-v2.1/audit-patch.json');
const V19_JSON = path.join(ISO, 'v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json');
const V26_JSON = path.join(ISO, 'v26-统一题目模型层/data/unified-model-cards.json');
const PHYS_JSON = path.join(ISO, '物理15题判断卡-v1/data/物理15题判断卡-v1.json');
const CHANGES = path.join(ISO, '修订候选-v33/data/changes.json');

const BASE = {
  v19Json: '79f313a8523937016eb5d8a958b782545910e295c83cc3e5f54c9821928f9737',
  v26Json: 'f4742a02c74720816ad086c4ddc3f1a5016a8b7f6f1c5bdcc2c26a9c28f213d7',
  physicsJson: '88f81e1875fb19ad0dd02f0bab40d6cd489d555de25d5b3ce501751acec5a537',
};
const PATCH_SCHEMA = 'p209/judgment-audit-patch/v1';
const PATCH_OLD_VERSION = 'v2.1.2';
const PATCH_NEW_VERSION = 'v2.1.3';
const PATCH_OLD_EDITS = 924;
const PATCH_NEW_EDITS = 72;
const PATCH_FIRST_NEW_SEQ = 925;

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function parsePath(p) {
  const parts = [];
  for (const seg of String(p).split('.')) {
    const m = seg.match(/^([A-Za-z0-9_]+)((\[\d+\])*)$/);
    if (!m) throw new Error('bad path ' + p);
    parts.push(m[1]);
    for (const ix of m[2].match(/\[\d+\]/g) || []) parts.push(Number(ix.slice(1, -1)));
  }
  return parts;
}
function getPath(o, parts) { let v = o; for (const k of parts) { if (v === null || v === undefined || !(k in v)) return undefined; v = v[k]; } return v; }
function setPath(o, parts, val) { let v = o; for (let i = 0; i < parts.length - 1; i++) v = v[parts[i]]; v[parts[parts.length - 1]] = val; }

function loadChanges() { return JSON.parse(fs.readFileSync(CHANGES, 'utf8')); }
function expectBase(key, file) {
  const got = sha256(fs.readFileSync(file));
  if (got !== BASE[key]) throw new Error(`${key} 基线不符：期望 ${BASE[key].slice(0, 12)}… 实际 ${got.slice(0, 12)}…（正式源已被改动？先核对回滚点）`);
  return got;
}

function runJudgmentPatch() {
  expectBase('v19Json', V19_JSON);
  expectBase('physicsJson', PHYS_JSON);
  const patchRaw = fs.readFileSync(PATCH, 'utf8');
  const patch = JSON.parse(patchRaw);
  if (patch.schema !== PATCH_SCHEMA) throw new Error('audit-patch schema 不符：' + patch.schema);
  if (patch.packageVersion !== PATCH_OLD_VERSION) throw new Error('audit-patch packageVersion 不是 ' + PATCH_OLD_VERSION + '：' + patch.packageVersion);
  if (!Array.isArray(patch.edits) || patch.edits.length !== PATCH_OLD_EDITS) throw new Error('audit-patch edits 数不是 ' + PATCH_OLD_EDITS + '：' + (patch.edits && patch.edits.length));
  if (patch.edits.some((e) => String(e.note || e.origin || '').includes('v33'))) throw new Error('audit-patch 已含 v33 追加（重复执行？）');

  const doc = loadChanges();
  const items = doc.changes.filter((c) => c.source === 'judgment');
  if (items.length !== PATCH_NEW_EDITS) throw new Error('v33 judgment edits 数不是 ' + PATCH_NEW_EDITS + '：' + items.length);

  const oldByKey = new Map(patch.edits.map((e) => [`${e.cardId}|${e.path}`, e]));
  const src = JSON.parse(fs.readFileSync(V19_JSON, 'utf8'));
  const byId = new Map();
  for (const key of ['typeCards', 'knowledgeCards', 'compositeCards', 'questionCards']) {
    for (const card of src[key]) byId.set(card.id, card);
  }
  const appended = [];
  let chained = 0;
  for (let i = 0; i < items.length; i++) {
    const c = items[i];
    const card = byId.get(c.cardId);
    if (!card) throw new Error('v19 数据缺卡：' + c.cardId);
    const parts = parsePath(c.path);
    const cur = getPath(card, parts);
    if (!eq(cur, c.before)) throw new Error(`v33 judgment before 与正式源不符 seq=${c.seq} ${c.cardId} ${c.path}`);
    const prev = oldByKey.get(`${c.cardId}|${c.path}`);
    if (prev) {
      if (!eq(prev.after, c.before)) throw new Error(`前序 v32 修订链断裂 seq=${c.seq} ${c.cardId} ${c.path}`);
      chained += 1;
    }
    appended.push({
      seq: PATCH_FIRST_NEW_SEQ + i,
      cardId: c.cardId,
      layer: c.layer,
      path: c.path,
      before: c.before,
      after: c.after,
      kind: c.kind,
      issues: c.issues,
      owner: c.owner,
    });
  }
  const seen = new Set();
  for (const e of appended) {
    const k = `${e.cardId}|${e.path}`;
    if (seen.has(k)) throw new Error('v33 追加序列内同卡同路径重复：' + k);
    seen.add(k);
  }

  const out = {
    ...patch,
    packageVersion: PATCH_NEW_VERSION,
    generatedAt: '2027-01-02',
    basis: '回执/P-209/隔离试跑/修订候选-v32/data/changes.json（source=judgment 924 条，seq 1–924）+ 回执/P-209/隔离试跑/修订候选-v33/data/changes.json（source=judgment 72 条，seq 925–996）；两份候选均先在隔离层 build/verify/交叉复核通过后回写',
    note: 'v32 AI 审定修订回写 924 条（v2.1.2）+ v33 抽检遗留叶小补丁 72 条（v2.1.3，D1=A）；build.mjs 在生成四层卡片后按卡按路径顺序应用，before 必须与生成值逐字相等，否则构建失败。',
    edits: [...patch.edits, ...appended],
  };
  const text = JSON.stringify(out, null, 1);
  fs.writeFileSync(PATCH, text, 'utf8');
  console.log(`JUDGMENT_PATCH_V33_OK total=${out.edits.length} old=${patch.edits.length} appended=${appended.length} chained=${chained} cards=${new Set(appended.map((e) => e.cardId)).size} bytes=${Buffer.byteLength(text)} sha=${sha256(Buffer.from(text)).slice(0, 16)}`);
}

function runModels() {
  expectBase('v26Json', V26_JSON);
  const doc = loadChanges();
  const items = doc.changes.filter((c) => c.source === 'models');
  if (items.length !== 6) throw new Error('v33 models edits 数不是 6：' + items.length);
  const data = JSON.parse(fs.readFileSync(V26_JSON, 'utf8'));
  const byId = new Map(data.modelCards.map((c) => [c.id, c]));
  const before = sha256(fs.readFileSync(V26_JSON));
  for (const c of items) {
    const card = byId.get(c.cardId);
    if (!card) throw new Error('v26 缺卡：' + c.cardId);
    const parts = parsePath(c.path);
    const cur = getPath(card, parts);
    if (!eq(cur, c.before)) throw new Error(`v26 before 不符 seq=${c.seq} ${c.cardId} ${c.path}: ${JSON.stringify(cur).slice(0, 80)}`);
    setPath(card, parts, c.after);
  }
  const out = JSON.stringify(data, null, 2) + '\n';
  fs.writeFileSync(V26_JSON, out, 'utf8');
  console.log(`WRITEBACK_V33_MODELS_OK edits=${items.length} cards=${new Set(items.map((c) => c.cardId)).size} bytes=${Buffer.byteLength(out)} sha=${before.slice(0, 12)}->${sha256(Buffer.from(out)).slice(0, 12)}`);
}

const mode = process.argv[2] || '';
if (mode === 'judgment-patch') runJudgmentPatch();
else if (mode === 'models') runModels();
else if (mode === 'guard') {
  console.log(JSON.stringify({
    v19Json: expectBase('v19Json', V19_JSON).slice(0, 16),
    v26Json: expectBase('v26Json', V26_JSON).slice(0, 16),
    physicsJson: expectBase('physicsJson', PHYS_JSON).slice(0, 16),
    auditPatch: { bytes: fs.statSync(PATCH).size, sha: sha256(fs.readFileSync(PATCH)).slice(0, 16), edits: JSON.parse(fs.readFileSync(PATCH, 'utf8')).edits.length, packageVersion: JSON.parse(fs.readFileSync(PATCH, 'utf8')).packageVersion },
  }, null, 1));
} else {
  console.log('用法：node writeback.mjs <guard|judgment-patch|models>');
  process.exit(64);
}
