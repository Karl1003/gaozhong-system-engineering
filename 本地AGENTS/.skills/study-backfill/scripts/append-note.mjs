#!/usr/bin/env node
/* 学习补录写入器：从标准输入或 --in 文件读 JSON，规范化后追加进学习记录台账。
   用法：@'[{...}]'@ | node 本地AGENTS\.skills\study-backfill\scripts\append-note.mjs */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../../../..');
const DIR = path.join(ROOT, '学业工作台', '工作台账', '学习记录');
const JSONL = path.join(DIR, '记录.jsonl');
const MARKDOWN = path.join(DIR, '学习记录.md');

const SUBJECTS = ['YW', 'SX', 'YY', 'WL', 'HX', 'SW', 'ALL'];
const KINDS = ['point', 'wrong', 'question', 'todo', 'review'];
const SUB_NAME = { YW: '语文', SX: '数学', YY: '英语', WL: '物理', HX: '化学', SW: '生物', ALL: '通用' };
const KIND_NAME = { point: '要点', wrong: '错题', question: '疑问', todo: '待办', review: '复盘' };

const pad = n => String(n).padStart(2, '0');
function dateParts(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
    stamp: `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
  };
}

function readInput() {
  const args = process.argv.slice(2);
  const idx = args.indexOf('--in');
  let raw = '';
  if (idx >= 0) {
    const file = args[idx + 1];
    if (!file) throw new Error('--in 后缺少文件路径');
    raw = fs.readFileSync(path.resolve(file), 'utf8');
  } else {
    raw = fs.readFileSync(0, 'utf8');
  }
  raw = raw.replace(/^\uFEFF/, '').trim();
  if (!raw) throw new Error('没有收到 JSON 内容');
  return JSON.parse(raw);
}

function normalizePayload(payload, startSeq) {
  const items = Array.isArray(payload) ? payload : Array.isArray(payload?.notes) ? payload.notes : [payload];
  const out = [];
  items.forEach((item, i) => {
    if (!item || typeof item !== 'object') throw new Error(`第 ${i + 1} 条不是对象`);
    const text = String(item.text || '').trim();
    if (!text) throw new Error(`第 ${i + 1} 条缺少 text`);
    const subject = SUBJECTS.includes(item.subject) ? item.subject : 'ALL';
    const kind = KINDS.includes(item.kind) ? item.kind : 'point';
    const createdAt = item.createdAt && !Number.isNaN(new Date(item.createdAt).getTime())
      ? new Date(item.createdAt).toISOString()
      : new Date().toISOString();
    const parts = dateParts(createdAt);
    const rec = {
      schema: 'study-note/v1',
      id: String(item.id || `sn-${parts.stamp}-${String(startSeq + i + 1).padStart(2, '0')}`),
      date: parts.date,
      time: parts.time,
      subject,
      kind,
      text: text.slice(0, 2000),
      raw: typeof item.raw === 'string' && item.raw.trim() ? item.raw.trim().slice(0, 4000) : text.slice(0, 4000),
      createdAt,
      done: !!item.done,
      source: typeof item.source === 'string' && item.source ? item.source : 'ai-backfill'
    };
    if (typeof item.next === 'string' && item.next.trim()) rec.next = item.next.trim().slice(0, 500);
    out.push(rec);
  });
  return out;
}

function readExisting() {
  if (!fs.existsSync(JSONL)) return [];
  const lines = fs.readFileSync(JSONL, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim());
  return lines.map((line, i) => {
    try { return JSON.parse(line); } catch (e) { throw new Error(`记录.jsonl 第 ${i + 1} 行不是合法 JSON`); }
  });
}

function renderMarkdown(records) {
  const sorted = records.slice().sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  const lines = [
    '<!-- 本文件由 scripts/append-note.mjs 从 记录.jsonl 生成，不手改；唯一源是 记录.jsonl。 -->',
    '# 学习记录',
    '',
    '> 用户学习过程中的原始信息与结构化补录，按日期倒序阅读见下方。',
    ''
  ];
  const byDate = new Map();
  sorted.forEach(r => {
    if (!byDate.has(r.date)) byDate.set(r.date, []);
    byDate.get(r.date).push(r);
  });
  [...byDate.keys()].sort().reverse().forEach(date => {
    lines.push(`## ${date}`, '');
    byDate.get(date).forEach(r => {
      const sm = SUB_NAME[r.subject] || '通用';
      const km = KIND_NAME[r.kind] || '要点';
      lines.push(`- [${r.time}][${sm}][${km}] ${r.text}${r.done ? ' ~~已处理~~' : ''}`);
      if (r.next) lines.push(`  - 下一步：${r.next}`);
      if (r.raw && r.raw !== r.text) lines.push(`  - 原话：${r.raw}`);
    });
    lines.push('');
  });
  if (!records.length) lines.push('_暂无记录。_', '');
  return lines.join('\n');
}

try {
  const payload = readInput();
  const existing = readExisting();
  const incoming = normalizePayload(payload, existing.length);
  const ids = new Set(existing.map(r => r.id));
  const contentKey = r => [r.date, r.subject, r.kind, r.text, r.raw || ''].join('|');
  const seenContent = new Set(existing.map(contentKey));
  const added = [];
  const skipped = [];
  for (const rec of incoming) {
    const key = contentKey(rec);
    if (seenContent.has(key)) {
      skipped.push(rec.id);
      continue;
    }
    let id = rec.id;
    let n = 1;
    while (ids.has(id)) id = `${rec.id}-${n++}`;
    rec.id = id;
    ids.add(id);
    seenContent.add(key);
    added.push(rec);
  }
  fs.mkdirSync(DIR, { recursive: true });
  const all = existing.concat(added);
  fs.writeFileSync(JSONL, all.map(r => JSON.stringify(r)).join('\n') + (all.length ? '\n' : ''), 'utf8');
  fs.writeFileSync(MARKDOWN, renderMarkdown(all), 'utf8');
  console.log(`学习记录：新增 ${added.length} 条，跳过重复 ${skipped.length} 条，当前共 ${all.length} 条`);
  added.forEach(r => console.log(`+ [${r.date} ${r.time}][${SUB_NAME[r.subject] || '通用'}][${KIND_NAME[r.kind] || '要点'}] ${r.text.slice(0, 80)}`));
} catch (error) {
  console.error('学习记录写入失败：' + error.message);
  process.exit(1);
}