#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import crypto from 'node:crypto';

export const STATE_SCHEMA = 'workbench-state/v1';
export const STATE_VERSION = 1;

function isPlainObject(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function coerceValues(input) {
  if (!isPlainObject(input)) throw new Error('状态输入必须是 JSON 对象');
  if (isPlainObject(input.values)) return { ...input.values };
  if (isPlainObject(input.keys)) return { ...input.keys };
  const values = {};
  for (const [key, value] of Object.entries(input)) {
    if (typeof value === 'string') values[key] = value;
    else if (typeof value === 'number' || typeof value === 'boolean') values[key] = String(value);
  }
  return values;
}

function migrateV0ToV1(values) {
  const out = { ...values };
  const legacyTheme = out['xy-theme'];
  if (legacyTheme === 'light' || legacyTheme === 'dark') {
    let settings = {};
    if (out['wb-settings-v1']) {
      try {
        const parsed = JSON.parse(out['wb-settings-v1']);
        if (isPlainObject(parsed)) settings = parsed;
      } catch {
        settings = {};
      }
    }
    if (!settings.theme) {
      settings.theme = legacyTheme === 'dark' ? 'night' : 'day';
      out['wb-settings-v1'] = JSON.stringify(settings);
    }
  }
  return out;
}

export function migrateState(input) {
  const version = isPlainObject(input) && Number.isInteger(input.schemaVersion) ? input.schemaVersion : 0;
  if (version > STATE_VERSION) throw new Error(`状态版本 ${version} 高于当前支持版本 ${STATE_VERSION}`);
  const raw = coerceValues(input);
  const values = version < STATE_VERSION ? migrateV0ToV1(raw) : raw;
  const sorted = {};
  for (const key of Object.keys(values).sort()) sorted[key] = String(values[key]);
  return { schema: STATE_SCHEMA, schemaVersion: STATE_VERSION, values: sorted };
}

export function serializeState(bundle) {
  return JSON.stringify(bundle, null, 2) + '\n';
}

export function exportState(input) {
  return serializeState(migrateState(input));
}

export function parseState(text) {
  return migrateState(JSON.parse(text));
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  const args = process.argv.slice(2);
  const readFlag = (name) => {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : '';
  };
  const inFile = readFlag('--in') || args.find((x) => !x.startsWith('--') && x !== readFlag('--out')) || '';
  const outFile = readFlag('--out') || '';
  const backupFile = readFlag('--backup') || '';
  const rollbackFile = readFlag('--rollback') || '';
  const expectSha = readFlag('--expect') || '';
  const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
  if (rollbackFile) {
    try {
      const backup = fs.readFileSync(path.resolve(rollbackFile));
      const got = sha256(backup);
      if (expectSha && got !== expectSha) throw new Error(`备份哈希不符：期望 ${expectSha} 实得 ${got}`);
      if (outFile) {
        if (path.resolve(outFile) === path.resolve(rollbackFile)) throw new Error('回滚输出不得等于备份文件');
        fs.writeFileSync(path.resolve(outFile), backup);
        console.log(`已回滚（sha256 ${got}）：${outFile}`);
      } else {
        process.stdout.write(backup.toString('utf8'));
      }
      process.exit(0);
    } catch (error) {
      console.error(`回滚失败：${error.message}`);
      process.exit(1);
    }
  }

  if (!inFile || args.includes('--help') || args.includes('-h')) {
    console.error('用法：node scripts/migrate-state.mjs --in <状态.json> [--out <迁移后.json>] [--backup <备份.json>] [--rollback <备份.json> [--out <还原.json>] [--expect <sha256>]]');
    process.exit(inFile && (args.includes('--help') || args.includes('-h')) ? 0 : 1);
  }
  try {
    const text = fs.readFileSync(path.resolve(inFile), 'utf8');
    if (backupFile) {
      if (path.resolve(backupFile) === path.resolve(inFile)) throw new Error('备份路径不得等于输入路径');
      fs.copyFileSync(path.resolve(inFile), path.resolve(backupFile));
      console.log(`已备份（sha256 ${sha256(fs.readFileSync(path.resolve(backupFile)))}）：${backupFile}`);
    }
    const output = exportState(JSON.parse(text));
    if (outFile) {
      fs.writeFileSync(path.resolve(outFile), output, 'utf8');
      console.log(`已迁移到 ${STATE_SCHEMA}（schemaVersion=${STATE_VERSION}）：${outFile}`);
    } else {
      process.stdout.write(output);
    }
  } catch (error) {
    console.error(`迁移失败：${error.message}`);
    process.exit(1);
  }
}