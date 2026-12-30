#!/usr/bin/env node
// 构建：实验索引（教材归属：册 / 章 / 节）
// 数据源：应用/zones/lab/experiments-data.js（只读，vm 加载）
// 产物：实验索引.html（离线单文件，内联 103 行）
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const LAB = path.resolve(here, '../../../../../../应用/zones/lab');
const sb = { window: {} };
vm.createContext(sb);
vm.runInContext(fs.readFileSync(path.join(LAB, 'experiments-data.js'), 'utf8'), sb);
const CAT = sb.window.LAB_CATALOG;

function splitCh(ch) {
  const parts = String(ch || '').split(' · ').map((x) => x.trim()).filter(Boolean);
  return { ch: parts[0] || '', sec: parts.slice(1).join(' · ') || '' };
}
function demoHref(v) {
  if (!v) return '';
  if (v.href) return v.href;
  const page = { exam: null };
  const map = { 'phy-exam': '物理演示.html', 'chem-exam': '化学演示.html', 'bio-exam': '生物演示.html' };
  if (v.type === 'exam' && map[v.key]) return map[v.key] + '#' + v.key + '@' + v.mode;
  if (v.type === 'bench') return { spring: '物理演示.html#spring', projectile: '物理演示.html#projectile', pendulum: '物理演示.html#pendulum', incline: '物理演示.html#incline', circuit: '物理演示.html#circuit', equilibrium: '物理演示.html#equilibrium', graph: '物理演示.html#graph', problem: '物理演示.html#problem', titration: '化学演示.html#titration', prep: '化学演示.html#prep', limit: '化学演示.html#limit', bench: '化学演示.html#bench', co2: '化学演示.html#co2', balance: '化学演示.html#balance', microscope: '生物演示.html#microscope', plasmolysis: '生物演示.html#plasmolysis', transport: '生物演示.html#transport', respiration: '生物演示.html#respiration', blood: '生物演示.html#blood', pigments: '生物演示.html#pigments' }[v.key] || '';
  if (v.type === 'model') return '模型演示.html#' + v.key;
  if (v.type === 'reaction') return '模型演示.html#model';
  if (v.type === 'compare') return '模型演示.html#model';
  return '';
}

function demoHrefSafe(v) { return demoHref(v); }
// 维度轴：0D 式/量、1D 单变量曲线、2D 平面结构、3D 空间结构（示意映射，待内容负责人逐条校）
const DIM1 = new Set(['equilibrium','graph','titration','limit','co2','respiration','blood','pigments','transport']);
const DIM2 = new Set(['spring','projectile','pendulum','incline','circuit','problem','prep','bench','balance','microscope','plasmolysis']);
function dimOf(l) {
  const v = l.visual || {};
  const t = v.type || l.type;
  if (t === 'model') return '3D';
  if (t === 'reaction') return '0D';
  if (t === 'compare') return '2D';
  if (t === 'exam') return '2D';
  if (DIM1.has(v.key)) return '1D';
  if (DIM2.has(v.key)) return '2D';
  return '2D';
}

const rows = CAT.labs.map((l) => {
  const { ch, sec } = splitCh(l.ch);
  const v = l.visual || {};
  return {
    id: l.id, s: l.s, book: l.book || '', ch, sec,
    title: l.title, type: l.type || '', tlabel: v.label || '',
    dim: dimOf(l), href: demoHrefSafe(v), card: '实验目录.html#exp-' + l.id
  };
});
const books = Array.from(new Set(rows.map((r) => r.book)));
const need = books.filter((b) => b.startsWith('必修')), sel = books.filter((b) => b.startsWith('选择性必修'));

const json = JSON.stringify({ rows, books, need, sel }).replace(/</g, '\\u003c');
const tpl = fs.readFileSync(path.join(here, 'page.template.html'), 'utf8');
fs.writeFileSync(path.join(here, '实验索引.html'), tpl.split('__DATA__').join(json));
console.log('built 实验索引.html', fs.statSync(path.join(here, '实验索引.html')).size, 'bytes; rows', rows.length, '; books', books.length, '(必修', need.length, '/ 选择性必修', sel.length + ')');
console.log('no-section rows:', rows.filter((r) => !r.sec).map((r) => r.id).join(',') || '0');
const dc={};rows.forEach(r=>dc[r.dim]=(dc[r.dim]||0)+1);console.log('dim:',JSON.stringify(dc));console.log('no-demo rows:', rows.filter((r) => !r.href).length);
