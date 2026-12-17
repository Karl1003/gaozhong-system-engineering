#!/usr/bin/env node
/**
 * build-engineering-status.mjs — 把工程推进的实数写进 应用/src/engineering.js
 * 供法依程式「工程推进」面板读取；数字全部现取，不手填。
 * 用法：node scripts/build-engineering-status.mjs
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const app = resolve(here, '..');
const product = resolve(app, '..');
const repo = resolve(product, '..');

function read(file) {
  try { return readFileSync(file, 'utf8'); } catch { return ''; }
}

function run(cmd, args) {
  const r = spawnSync(cmd, args, { cwd: app, encoding: 'utf8', shell: process.platform === 'win32' });
  return { code: r.status, out: `${r.stdout || ''}\n${r.stderr || ''}` };
}

function gates() {
  const list = [];
  const py = process.platform === 'win32' ? 'python' : 'python3';
  const c = run(py, ['scripts/check-engineering-contract.py']);
  const cm = c.out.match(/PASS\s+(\d+)\s*\/\s*FAIL\s+(\d+)/);
  list.push({
    id: 'contract',
    name: '模块契约',
    pass: cm ? Number(cm[1]) : null,
    fail: cm ? Number(cm[2]) : null,
    ok: !!cm && Number(cm[2]) === 0
  });
  const p = run(process.platform === 'win32' ? 'node' : 'node', ['scripts/check-paths.mjs']);
  const pm = p.out.match(/FAIL\s+(\d+)；WARN\s+(\d+)/);
  list.push({
    id: 'paths',
    name: '盘符路径',
    fail: pm ? Number(pm[1]) : null,
    warn: pm ? Number(pm[2]) : null,
    ok: !!pm && Number(pm[1]) === 0
  });
  return list;
}

function pendingItems() {
  const md = read(join(product, '工作台账', '未完成.md'));
  const todoStart = md.indexOf('\n## 待处理');
  const closedStart = md.indexOf('\n## 已关闭');
  const items = [];
  const re = /^###\s+(.+)$/gm;
  let m;
  while ((m = re.exec(md))) {
    const title = m[1].trim();
    const tag = (title.match(/\[(已关|开|半)\]/) || [])[1] || '';
    if (tag === '已关') continue;
    const inClosed = closedStart !== -1 && m.index > closedStart;
    /* 台账里 [开]/[半] 的条目虽然被归到「已关闭」段，但没关，仍算未完成 */
    if (inClosed && tag !== '开' && tag !== '半') continue;
    const idm = title.match(/(U-\d+)\s*(.*)$/);
    const tail = md.slice(m.index, m.index + 1200);
    const t = tail.match(/最后验证时间：([^\n]+)/);
    items.push({
      id: idm ? idm[1] : '',
      title: (idm ? idm[2] : title).replace(/\[(已关|开|半)\]\s*/g, ''),
      tag,
      checkedAt: t ? t[1].trim() : ''
    });
  }
  items.sort((a, b) => String(a.id).localeCompare(String(b.id), 'zh-CN', { numeric: true }));
  return items;
}

function decisions(limit) {
  const md = read(join(repo, '本地AGENTS', '决策台账.md'));
  const out = [];
  const re = /^##\s+(.+)$/gm;
  let m;
  while ((m = re.exec(md))) {
    const head = m[1].trim();
    if (!/^\d{4}-\d{2}-\d{2}/.test(head)) continue;
    const seg = md.slice(m.index, m.index + 900);
    const dm = seg.match(/- 决策：([^\n]+)/);
    out.push({
      date: head.slice(0, 10),
      title: head.replace(/^\d{4}-\d{2}-\d{2}\s*·?\s*/, ''),
      decision: dm ? dm[1].trim() : ''
    });
  }
  return out.slice(0, limit);
}

function readJson(file) {
  try { return JSON.parse(read(file)); } catch { return null; }
}

const workbench = readJson(join(app, 'config', 'workbench.json')) || {};
const status = readJson(join(app, 'status.json')) || {};
const version = status.version || read(join(app, 'VERSION')).trim();
const catalog = (readJson(join(app, 'contracts', 'gate-catalog.json')) || {}).gates || [];
const measured = gates();
const byId = new Map(measured.map((g) => [g.id, g]));
const allGates = catalog.map((c) => Object.assign({}, c, byId.get(c.id) || { ok: null }));
measured.forEach((g) => { if (!catalog.some((c) => c.id === g.id)) allGates.push(g); });
const payload = {
  generatedAt: (workbench.product && workbench.product.updated) || '',
  version,
  gates: allGates,
  liveGates: measured.length,
  totalGates: allGates.length,
  pending: pendingItems(),
  decisions: decisions(3)
};

const banner = '/* 守中致通 · 工程推进数据（build-engineering-status.mjs 生成，勿手改） */\n';
const body = `window.WB_ENGINEERING =\n${JSON.stringify(payload, null, 2)};\n`;
writeFileSync(join(app, 'src', 'engineering.js'), banner + body, 'utf8');

const live = payload.gates.filter((x) => x.ok === true || x.ok === false).map((x) => `${x.name} ${x.ok ? 'PASS' : 'FAIL'}`).join(' / ');
console.log(`OK 工程推进数据：${version} · 全量闸门 ${payload.totalGates} 项（构建期实测 ${payload.liveGates} 项：${live}）· 未完成 ${payload.pending.length} 条 · 决策 ${payload.decisions.length} 条`);
if (!existsSync(join(app, 'src', 'engineering.js'))) process.exit(1);
