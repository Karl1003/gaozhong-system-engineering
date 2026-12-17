#!/usr/bin/env node
/* 学习补录写入器：从标准输入或 --in 文件读 JSON，规范化后追加进学习记录台账。
   用法：@'[{...}]'@ | node 本地AGENTS\.skills\study-backfill\scripts\append-note.mjs */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../../../..');
const DIR_ARG = process.argv.indexOf('--dir');
const DIR = DIR_ARG >= 0 && process.argv[DIR_ARG + 1] ? path.resolve(process.argv[DIR_ARG + 1]) : path.join(ROOT, '学业工作台', '工作台账', '学习记录');
const JSONL = path.join(DIR, '记录.jsonl');
const MARKDOWN = path.join(DIR, '学习记录.md');

const SUBJECTS = ['YW', 'SX', 'YY', 'WL', 'HX', 'SW', 'ALL'];
const KINDS = ['point', 'wrong', 'question', 'todo', 'review'];
const ACTS = ['test', 'study', 'drill', 'review'];
const RESULTS = ['right', 'wrong', 'partial', 'skip'];
const WRONGS = ['concept', 'calc', 'direction', 'careless', 'none'];
const SUB_NAME = { YW: '语文', SX: '数学', YY: '英语', WL: '物理', HX: '化学', SW: '生物', ALL: '通用' };
const KIND_NAME = { point: '要点', wrong: '错题', question: '疑问', todo: '待办', review: '复盘' };
const ACT_NAME = { test: '测', study: '学', drill: '练', review: '复习' };
const RESULT_NAME = { right: '对', wrong: '错', partial: '部分', skip: '跳过' };
const WRONG_NAME = { concept: '概念', calc: '计算', direction: '方向', careless: '粗心', none: '未归类' };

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
function shiftDate(dateStr, days) {
  const d = new Date(dateStr + 'T12:00:00');
  if (Number.isNaN(d.getTime())) return dateStr;
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function cleanDate(v) {
  const s = String(v || '').trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(new Date(s + 'T12:00:00').getTime()) ? s : '';
}
function progressToNote(p) {
  const s = p && p.snapshot;
  if (!s || typeof s !== 'object') throw new Error('--from-progress 文件不是 workbench-progress 导出件');
  const t = s.totals || {}, w = s.week || {};
  const subjects = Array.isArray(s.subjects) ? s.subjects : [];
  let text;
  if (p.schema === 'workbench-progress/v2') {
    const subjText = subjects.map(x => `${x.name}:任务${x.taskDone || 0}/${x.taskTotal || 0},课表${x.planDone || 0}/${x.planTotal || 0},到期${x.due || 0}${x.code === 'YW' ? ',必背记录' + (x.recite || 0) : ''}`).join('；');
    text = `学情摘要 ${s.today || ''}：今日任务 ${t.taskDone || 0}/${t.taskTotal || 0}，今日课表 ${t.planDone || 0}/${t.planTotal || 0}；本周速记 ${w.notes || 0} 条；到期复习 ${t.due || 0} 张，待补录速记 ${t.pendingNotes || 0} 条；六科 ${subjText}；自产题库已隔离`;
  } else {
    const subjText = subjects.map(x => `${x.name}:${x.attempts ? x.accuracy + '%' : '未开始'}(${x.attempts}题/错${x.wrong || 0})`).join('；');
    text = `学情摘要 ${s.today || ''}：今日任务 ${t.taskDone || 0}/${t.taskTotal || 0}，今日课表 ${t.planDone || 0}/${t.planTotal || 0}；本周练习 ${w.attempts || 0} 题${w.accuracy == null ? '' : '（正确率' + w.accuracy + '%）'}；到期复习 ${t.due || 0} 张，错题 ${t.wrong || 0} 道，待补录速记 ${t.pendingNotes || 0} 条；六科 ${subjText}`;
  }
  return { text: text.replace(/\s+/g, ' ').trim(), subject: 'ALL', kind: 'review', act: 'review', source: 'progress-export', createdAt: p.generatedAt || new Date().toISOString() };
}
function readInput() {
  const args = process.argv.slice(2);
  const pidx = args.indexOf('--from-progress');
  if (pidx >= 0) {
    const file = args[pidx + 1];
    if (!file) throw new Error('--from-progress 后缺少导出的学情 JSON 路径');
    const raw = fs.readFileSync(path.resolve(file), 'utf8').replace(/^\uFEFF/, '').trim();
    if (!raw) throw new Error('学情导出文件为空');
    const data = JSON.parse(raw);
    if (data && (data.schema === 'workbench-progress/v1' || data.schema === 'workbench-progress/v2')) return progressToNote(data);
    return data;
  }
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

function normalizePayload(payload, startSeq, existing) {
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
      schema: 'study-note/v2',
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
    if (typeof item.node === 'string' && item.node.trim()) rec.node = item.node.trim().slice(0, 80);
    if (typeof item.card === 'string' && item.card.trim()) rec.card = item.card.trim().slice(0, 80);
    if (ACTS.includes(item.act)) rec.act = item.act;
    if (RESULTS.includes(item.result)) rec.result = item.result;
    if (WRONGS.includes(item.wrong)) rec.wrong = item.wrong;
    else if (rec.result === 'wrong') rec.wrong = 'none';
    if (item.sec !== undefined && item.sec !== null && Number.isFinite(Number(item.sec)) && Number(item.sec) >= 0) rec.sec = Math.round(Number(item.sec));
    const due = cleanDate(item.due);
    if (due) rec.due = due;
    else if (rec.act === 'drill' && rec.result && rec.result !== 'right') {
      const key = rec.node || rec.card || '';
      let repeated = false;
      if (key) {
        const pool = existing.concat(out);
        for (let j = pool.length - 1; j >= 0; j--) {
          const old = pool[j];
          if (old && old.schema === 'study-note/v2' && old.act === 'drill' && old.result === 'wrong' && (old.node || old.card) === key) { repeated = true; break; }
        }
      }
      rec.due = shiftDate(rec.date, repeated ? 3 : 1);
    }
    if (item.plan === true || item.plan === 1 || item.plan === '1') rec.plan = 1;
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
      const extras = [];
      if (r.act) extras.push(ACT_NAME[r.act] || r.act);
      if (r.result) extras.push(RESULT_NAME[r.result] || r.result);
      if (r.wrong) extras.push('错因:' + (WRONG_NAME[r.wrong] || r.wrong));
      if (r.due) extras.push('到期 ' + r.due);
      if (r.sec != null) extras.push(r.sec + ' 秒');
      if (r.plan) extras.push('计划内');
      lines.push(`- [${r.time}][${sm}][${km}]${extras.length ? ' · ' + extras.join(' / ') : ''} ${r.text}${r.done ? ' ~~已处理~~' : ''}`);
      if (r.node) lines.push(`  - 节点：${r.node}${r.card ? ' · 卡：' + r.card : ''}`);
      else if (r.card) lines.push(`  - 卡：${r.card}`);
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
  const incoming = normalizePayload(payload, existing.length, existing);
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