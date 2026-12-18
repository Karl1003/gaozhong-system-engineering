#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '../../../..');
const appRoot = path.join(repoRoot, '学业工作台', '应用');
const releaseRoot = path.join(repoRoot, '学业工作台', '发布');
const rulesRoot = path.join(repoRoot, '本地AGENTS');
const asJson = process.argv.includes('--json');
const versionFile = path.join(appRoot, 'VERSION');
const version = fs.existsSync(versionFile) ? fs.readFileSync(versionFile, 'utf8').trim() : '';
const skipDirs = new Set(['.git', 'node_modules', '.app-profile', '.obsidian']);
const skipPrefixes = [
  '学业工作台/料',
  '学业工作台/收件箱',
  '学业工作台/网页版',
  '学业工作台/工具链/工具与脚本/本地工程总集',
  '学业工作台/应用/data',
  '学业工作台/应用/assets',
  '学业工作台/应用/vendor',
  '学业工作台/应用/content/build'
];
const tempPattern = /(?:\.(?:tmp|bak|orig|old)$|~$|^~\$|^Thumbs\.db$|^\.DS_Store$)/i;
const report = { version, temp: [], log: [], oldRelease: [], staleHandoff: [], generatedInRules: [], emptyDirs: [] };

function norm(rel) {
  return rel.split(path.sep).join('/');
}

function skipped(rel) {
  const p = norm(rel);
  return skipPrefixes.some((prefix) => p === prefix || p.startsWith(prefix + '/'));
}

function walk(abs, base, visited = []) {
  if (!fs.existsSync(abs)) return visited;
  for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
    const full = path.join(abs, entry.name);
    const rel = path.relative(base, full);
    if (entry.isDirectory()) {
      if (skipDirs.has(entry.name) || skipped(rel)) continue;
      walk(full, base, visited);
      continue;
    }
    visited.push({ full, rel: norm(rel), size: fs.statSync(full).size });
  }
  return visited;
}

function walkDirs(abs, base, out = []) {
  if (!fs.existsSync(abs)) return out;
  for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const full = path.join(abs, entry.name);
    const rel = path.relative(base, full);
    if (skipDirs.has(entry.name) || skipped(rel)) continue;
    const children = fs.readdirSync(full);
    if (!children.length) out.push(norm(rel));
    walkDirs(full, base, out);
  }
  return out;
}

const files = [...walk(rulesRoot, repoRoot), ...walk(path.join(repoRoot, '学业工作台'), repoRoot)];
for (const file of files) {
  if (tempPattern.test(path.basename(file.rel))) {
    report.temp.push({ path: file.rel, bytes: file.size });
  } else if (/\.log$/i.test(file.rel)) {
    report.log.push({ path: file.rel, bytes: file.size });
  }
}

if (fs.existsSync(releaseRoot)) {
  for (const entry of fs.readdirSync(releaseRoot, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const full = path.join(releaseRoot, entry.name);
    if (/\.zip$/i.test(entry.name) && version && !entry.name.includes(version)) {
      report.oldRelease.push({ path: norm(path.relative(repoRoot, full)), bytes: fs.statSync(full).size, version });
    }
    if (entry.name === '上线交接.md') {
      const text = fs.readFileSync(full, 'utf8');
      if (version && !text.includes(version)) {
        report.staleHandoff.push({ path: norm(path.relative(repoRoot, full)), version });
      }
    }
  }
}

if (fs.existsSync(rulesRoot)) {
  for (const entry of fs.readdirSync(rulesRoot, { withFileTypes: true })) {
    if (!entry.isFile() || !/\.json$/i.test(entry.name)) continue;
    const full = path.join(rulesRoot, entry.name);
    const text = fs.readFileSync(full, 'utf8');
    if (/"generatedAt"/.test(text)) {
      report.generatedInRules.push({ path: norm(path.relative(repoRoot, full)), bytes: fs.statSync(full).size });
    }
  }
}

report.emptyDirs = [...walkDirs(rulesRoot, repoRoot), ...walkDirs(path.join(repoRoot, '学业工作台'), repoRoot)].sort();
report.emptyDirs = [...new Set(report.emptyDirs)];

if (asJson) {
  console.log(JSON.stringify(report, null, 2));
  process.exit(0);
}

const labels = [
  ['temp', '临时与备份件'],
  ['log', '运行日志'],
  ['oldRelease', '旧版本发布包'],
  ['staleHandoff', '版本滞后的上线交接'],
  ['generatedInRules', '规则目录误放生成 JSON'],
  ['emptyDirs', '空目录（仅提示，不自动删）']
];
const total = labels.reduce((sum, [key]) => sum + report[key].length, 0);
console.log(`工程清理扫描 | version=${version || '未知'} | 候选 ${total}`);
for (const [key, label] of labels) {
  const rows = report[key];
  console.log(`\n[${key}] ${label}：${rows.length}`);
  for (const row of rows) {
    if (typeof row === 'string') console.log(`  ${row}`);
    else if (row.bytes != null) console.log(`  ${row.path} (${(row.bytes / 1024).toFixed(1)} KB)`);
    else console.log(`  ${row.path}`);
  }
}
console.log('\n只报告，不自动删除。归档先写归档根下的 YYYYMMDD-主题 目录与归档说明.md。');