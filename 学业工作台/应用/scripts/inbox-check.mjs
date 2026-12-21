import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WB = path.resolve(APP, '..');
const INBOX = path.join(WB, '收件箱');
const REPORT = path.join(WB, '盘点', '收件箱状态.json');
const HEALTH = path.join(WB, '盘点', '数据体检.json');
const APPLY = process.argv.includes('--apply');
const DAY = 86400000;

const STATES = ['待验收', '待并入', '已接入', '证据保留', '已归档'];
const LEGACY_MAP = {
  待主线验收: '待验收',
  待主线裁决: '待验收',
  待验收: '待验收',
  待主线验收并库: '待验收',
  待主线评估: '待验收',
  待人工复核: '待验收',
  待并入: '待并入',
  过程证据: '证据保留',
  活跃数据: '证据保留',
  活跃证据: '证据保留',
  已完成: '已接入',
  已接入: '已接入',
};
const EMPTY_DEFAULT = {
  '20261214-化学节点边表': '待验收',
  '20261215-百度搭子-板块应试': '待验收',
  '20261215-百度搭子-方法抽取': '待验收',
  '20261215-百度搭子-能力盘点': '待验收',
  '20261215-百度搭子-器材图': '待验收',
  '20261215-马维斯数据': '待验收',
  '20261215-智能体平台盘点': '待验收',
  '20261221-知识包转内容dryrun': '已接入',
};
const LONG_STATUS = 40;
const THRESHOLDS = {
  待验收超期: 14,
  待验收严重超期: 30,
  待并入侵期: 7,
  已接入可归档: 14,
  证据引用已断: 30,
  大件MB: 20,
};

const todayStr = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
const TODAY = process.env.WB_TODAY || todayStr();
const todayMs = Date.parse(TODAY + 'T00:00:00');

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
}

function canonicalize(manifest, dirName) {
  const raw = typeof manifest?.status === 'string' ? manifest.status.trim() : '';
  if (STATES.includes(raw)) return { status: raw, raw, valid: true, changed: false };
  if (raw === '') {
    const def = EMPTY_DEFAULT[dirName];
    return def ? { status: def, raw, valid: true, changed: true } : { status: '', raw, valid: false, changed: false };
  }
  if (LEGACY_MAP[raw]) return { status: LEGACY_MAP[raw], raw, valid: true, changed: true };
  if (raw.length >= LONG_STATUS) return { status: '证据保留', raw, valid: true, changed: true };
  return { status: raw, raw, valid: false, changed: false };
}

function listDirs(root) {
  if (!fs.existsSync(root)) return [];
  return fs.readdirSync(root, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
}

function dateOf(manifest) {
  for (const k of ['created', 'date', 'generated', 'manifest_updated']) {
    const v = manifest?.[k];
    if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10);
  }
  return '';
}

const dirNames = listDirs(INBOX);
const health = fs.existsSync(HEALTH) ? readJson(HEALTH) : null;
const healthByName = new Map();
if (health && Array.isArray(health.inbox)) for (const x of health.inbox) healthByName.set(x.name, x);

if (APPLY) {
  let written = 0;
  for (const name of dirNames) {
    const file = path.join(INBOX, name, 'manifest.json');
    if (!fs.existsSync(file)) continue;
    let manifest;
    try { manifest = readJson(file); } catch { continue; }
    const c = canonicalize(manifest, name);
    if (!c.valid) continue;
    const already = manifest.status === c.status && (c.raw === c.status || manifest.status_raw === c.raw);
    if (already) continue;
    if (c.raw && c.raw !== c.status && !manifest.status_raw) manifest.status_raw = c.raw;
    manifest.status = c.status;
    manifest.manifest_updated = TODAY;
    fs.writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
    written += 1;
  }
  console.log(`inbox-check --apply：归一 manifest ${written} 个（目标 5 态：${STATES.join(' / ')}）`);
}

const fails = [];
const warns = [];
const items = [];
const byState = Object.fromEntries(STATES.map((s) => [s, 0]));

for (const name of dirNames) {
  const dir = path.join(INBOX, name);
  const file = path.join(dir, 'manifest.json');
  const flags = [];
  let manifest = null;
  if (!fs.existsSync(file)) {
    fails.push(`${name}：缺 manifest.json`);
    flags.push('无manifest');
  } else {
    try { manifest = readJson(file); } catch (err) {
      fails.push(`${name}：manifest.json 不可解析（${err.message}）`);
      flags.push('manifest不可解析');
    }
  }
  const displayName = String(manifest?.title || manifest?.topic || '').trim();
  const target = String(manifest?.target || '').trim();
  let status = '';
  let rawStatus = '';
  if (manifest) {
    if (!displayName) { fails.push(`${name}：manifest 缺 title/topic`); flags.push('缺title'); }
    if (!target) { fails.push(`${name}：manifest 缺 target`); flags.push('缺target'); }
    const c = canonicalize(manifest, name);
    status = c.valid ? c.status : '';
    rawStatus = c.raw;
    if (!c.valid) {
      fails.push(`${name}：status 不在 5 态内（${rawStatus || '空'}）`);
      flags.push('status非法');
    }
  }
  const h = healthByName.get(name);
  const dateStr = dateOf(manifest);
  let ageDays = null;
  if (dateStr) ageDays = Math.round(((todayMs - Date.parse(dateStr + 'T00:00:00')) / DAY) * 10) / 10;
  else if (h && typeof h.age_days === 'number') ageDays = h.age_days;
  const refs = h && h.references && typeof h.references.count === 'number' ? h.references.count : null;
  const sizeMB = h && typeof h.mb === 'number' ? h.mb : null;

  if (status === '待验收' && ageDays !== null) {
    if (ageDays > THRESHOLDS.待验收严重超期) { warns.push(`${name}：待验收严重超期 ${ageDays} 天（须裁决：待并入/证据保留/已归档）`); flags.push('待验收严重超期'); }
    else if (ageDays > THRESHOLDS.待验收超期) { warns.push(`${name}：待验收超期 ${ageDays} 天`); flags.push('待验收超期'); }
  }
  if (status === '待并入' && ageDays !== null && ageDays > THRESHOLDS.待并入侵期) {
    warns.push(`${name}：待并入侵期 ${ageDays} 天`); flags.push('待并入侵期');
  }
  if (status === '已接入' && refs === 0 && ageDays !== null && ageDays > THRESHOLDS.已接入可归档) {
    warns.push(`${name}：已接入且零引用 ${ageDays} 天，可归档候选`); flags.push('可归档候选');
  }
  if (status === '证据保留' && refs === 0 && ageDays !== null && ageDays > THRESHOLDS.证据引用已断) {
    warns.push(`${name}：证据引用已断 ${ageDays} 天，可评估归档`); flags.push('证据引用已断');
  }
  if (sizeMB !== null && sizeMB > THRESHOLDS.大件MB) {
    warns.push(`${name}：体积 ${sizeMB} MB > ${THRESHOLDS.大件MB} MB`); flags.push('大件');
  }
  if (status) byState[status] += 1;
  const item = {
    name,
    status,
    title: displayName,
    target,
    date: dateStr,
    age_days: ageDays,
    references: refs,
    mb: sizeMB,
    flags,
  };
  const rawToKeep = manifest && typeof manifest.status_raw === 'string' && manifest.status_raw ? manifest.status_raw : (rawStatus && rawStatus !== status ? rawStatus : '');
  if (rawToKeep) item.status_raw = rawToKeep;
  items.push(item);
}

const report = {
  schema: 'workbench/inbox-status/v1',
  date: TODAY,
  rule: '学业工作台/收件箱/状态机与淘汰规则.md',
  references_from: health ? `盘点/数据体检.json@${health.generated_at || health.date || ''}` : '',
  states: STATES,
  thresholds: THRESHOLDS,
  summary: {
    dirs: items.length,
    by_state: byState,
    fails: fails.length,
    warns: warns.length,
    status_raw_kept: items.filter((x) => x.status_raw).length,
  },
  fails,
  warns,
  items,
};
fs.mkdirSync(path.dirname(REPORT), { recursive: true });
fs.writeFileSync(REPORT, JSON.stringify(report, null, 2) + '\n', 'utf8');

console.log(`收件箱 ${items.length} 个目录：${STATES.map((s) => `${s} ${byState[s]}`).join(' / ')}`);
for (const w of warns) console.log('WARN ' + w);
for (const f of fails) console.log('FAIL ' + f);
console.log(`inbox-check：${fails.length === 0 ? 'PASS' : 'FAIL'}（FAIL ${fails.length} / WARN ${warns.length}）→ ${path.relative(WB, REPORT)}`);
process.exit(fails.length === 0 ? 0 : 1);