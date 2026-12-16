#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STATE_SCHEMA, STATE_VERSION, exportState, migrateState, parseState } from './migrate-state.mjs';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const results = [];

function check(name, pass, detail) {
  results.push({ name, pass: !!pass, detail });
}

function collectFiles(dir, acc) {
  if (!fs.existsSync(dir)) return;
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      if (['data', 'node_modules', 'assets'].includes(name)) continue;
      collectFiles(full, acc);
    } else if (name.endsWith('.js') && name !== 'data.js') {
      acc.push(full);
    }
  }
}

function scanLocalStorageKeys() {
  const files = [];
  collectFiles(path.join(APP, 'src'), files);
  collectFiles(path.join(APP, 'config'), files);
  for (const extra of ['index.html', 'styles/style-lib.js']) {
    const full = path.join(APP, extra);
    if (fs.existsSync(full)) files.push(full);
  }
  const found = new Map();
  const direct = /localStorage\.(?:getItem|setItem|removeItem)\(\s*(['"])([^'"]+)\1/g;
  const constant = /\b(?:const|let|var)\s+[A-Za-z0-9_$]*[Kk][Ee][Yy][A-Za-z0-9_$]*\s*=\s*(['"])([^'"]+)\1/g;
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    if (!/localStorage/.test(text)) continue;
    for (const re of [direct, constant]) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(text))) {
        const key = m[2];
        if (!found.has(key)) found.set(key, path.relative(APP, file).replace(/\\/g, '/'));
      }
    }
  }
  return found;
}

const cfgPath = path.join(APP, 'config', 'state-keys.json');
let cfg = null;
try {
  cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
} catch (error) {
  check('state-keys.json 可解析', false, error.message);
}

if (cfg) {
  const layers = cfg.layers && typeof cfg.layers === 'object' ? Object.keys(cfg.layers) : [];
  check('schemaVersion 存在且为当前版本', cfg.schemaVersion === STATE_VERSION, `schemaVersion=${cfg.schemaVersion}，当前=${STATE_VERSION}`);
  check('三层齐全', ['session', 'prefs', 'assets'].every((x) => layers.includes(x)), `layers=${layers.join('/')}`);
  const keys = Array.isArray(cfg.keys) ? cfg.keys : [];
  const seen = new Set();
  const bad = [];
  for (const entry of keys) {
    if (!entry || typeof entry.key !== 'string' || !entry.key) { bad.push('缺少 key'); continue; }
    if (seen.has(entry.key)) bad.push(`重复 ${entry.key}`);
    seen.add(entry.key);
    if (!layers.includes(entry.layer)) bad.push(`${entry.key} layer 非法`);
    for (const field of ['owner', 'format', 'content', 'note']) {
      if (typeof entry[field] !== 'string' || !entry[field].trim()) bad.push(`${entry.key} 缺 ${field}`);
    }
    if (typeof entry.clearable !== 'boolean') bad.push(`${entry.key} clearable 非布尔`);
  }
  check('键登记字段与唯一性', keys.length > 0 && bad.length === 0, bad.length ? bad.slice(0, 4).join('；') : `登记 ${keys.length} 键`);

  const found = scanLocalStorageKeys();
  const missing = [...found.keys()].filter((key) => !seen.has(key));
  const unused = [...seen].filter((key) => !found.has(key));
  check('源码使用键全部登记', missing.length === 0, missing.length ? `未登记 ${missing.length}：${missing.slice(0, 4).join('、')}` : `源码使用 ${found.size} 键，未登记 0`);
  check('登记键均有归属（未使用仅提示）', keys.length > 0, unused.length ? `未在源码命中 ${unused.length}：${unused.join('、')}` : '全部命中');

  const sample = {};
  for (const entry of keys) {
    sample[entry.key] = entry.format === 'json' ? '{}' : entry.format === 'number' ? '0' : 'sample';
  }
  sample['wb-settings-v1'] = '{"base":"paper"}';
  sample['xy-theme'] = 'dark';

  let migrationOk = false;
  let bytesOk = false;
  let detail = '';
  try {
    const migrated = migrateState(sample);
    const settings = JSON.parse(migrated.values['wb-settings-v1']);
    migrationOk = migrated.schema === STATE_SCHEMA && migrated.schemaVersion === STATE_VERSION && settings.theme === 'night';
    const first = exportState(sample);
    const afterImport = parseState(first);
    const second = exportState(afterImport);
    const third = exportState(parseState(second));
    bytesOk = first === second && second === third && first.includes(`"schemaVersion": ${STATE_VERSION}`);
    detail = `schemaVersion=${STATE_VERSION}，迁移后 theme=${settings.theme}，导出 ${Buffer.byteLength(first)} B`;
  } catch (error) {
    detail = error.message;
  }
  check('旧键迁移可重复执行', migrationOk, detail);
  check('导出→导入→再导出字节一致', bytesOk, bytesOk ? '三次字节完全一致' : detail);
}

for (const r of results) console.log(`${r.pass ? 'PASS' : 'FAIL'} ${r.name}：${r.detail}`);
const fails = results.filter((r) => !r.pass).length;
const keysCount = cfg && Array.isArray(cfg.keys) ? cfg.keys.length : 0;
console.log(`check-state：${results.length} 项，登记 ${keysCount} 键，FAIL ${fails}`);
process.exit(fails ? 1 : 0);