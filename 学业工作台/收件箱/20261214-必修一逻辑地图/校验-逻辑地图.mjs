#!/usr/bin/env node
/* 校验「必修一逻辑地图」包：目录与文件数一致、节图形式相邻不同、章图覆盖、册图存在。
   用法：node 校验-逻辑地图.mjs   （在本目录下跑） */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname || '.');
const SUBJ = ['数学', '物理', '化学', '生物', '语文', '英语'];
const fails = [];
const rows = [];

function formOf(text) {
  const m = text.match(/```mermaid\s*\n\s*([a-zA-Z]+)(?:\s+([a-zA-Z]+))?/);
  if (!m) return 'none';
  const head = m[1].toLowerCase();
  if (head === 'flowchart' || head === 'graph') {
    const dir = (m[2] || '').toUpperCase();
    return head + '-' + (dir === 'LR' ? 'lr' : 'td');
  }
  return head;
}

for (const s of SUBJ) {
  const dir = path.join(ROOT, s);
  if (!fs.existsSync(dir)) { fails.push(`${s}：目录不存在`); rows.push(`${s} | 缺目录`); continue; }
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.md'));
  const jsonName = files.find(f => f === `目录-${s}.json`) || `目录-${s}.json`;
  let data = null;
  try { data = JSON.parse(fs.readFileSync(path.join(dir, jsonName), 'utf8')); } catch { fails.push(`${s}：目录-${s}.json 读不出或不存在`); }
  const chapters = data ? ((data.chapters && data.chapters.length ? data.chapters : (data.book && data.book.chapters) || [])) : [];
  const sections = chapters.reduce((n, c) => n + ((c.sections || []).length), 0);
  const secFiles = files.filter(f => /^节-/.test(f)).sort((a, b) => a.localeCompare(b, 'zh'));
  const chapFiles = files.filter(f => /^章-/.test(f));
  const hasBook = files.some(f => /^00-总图/.test(f));
  const forms = secFiles.map(f => formOf(fs.readFileSync(path.join(dir, f), 'utf8')));
  const sameAdjacent = [];
  for (let i = 1; i < forms.length; i++) if (forms[i] === forms[i - 1]) sameAdjacent.push(secFiles[i]);
  const usedForms = new Set(forms.filter(f => f !== 'none'));

  if (data && secFiles.length !== sections) fails.push(`${s}：节图 ${secFiles.length} 与目录小节 ${sections} 不一致`);
  if (sameAdjacent.length) fails.push(`${s}：相邻节图同形式 ${sameAdjacent.join('、')}`);
  if (usedForms.size < 5) fails.push(`${s}：图形式只用了 ${usedForms.size} 种（要求 5 种）`);
  if (chapFiles.length < chapters.length) fails.push(`${s}：章图 ${chapFiles.length} 少于章数 ${chapters.length}`);
  if (!hasBook) fails.push(`${s}：缺整册总图`);

  rows.push(`${s} | 小节 ${sections} | 节图 ${secFiles.length} | 章图 ${chapFiles.length}/${chapters.length} | 册图 ${hasBook ? 1 : 0} | 形式 ${[...usedForms].join(',')}`);
}

for (const r of rows) console.log(r);
for (const f of fails) console.log('FAIL ' + f);
console.log(`\n结果：FAIL ${fails.length}`);
process.exit(fails.length ? 1 : 0);
