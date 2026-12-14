/* generator.mjs — 必修一实验卡离线 SVG 生成器（零依赖）。
   数据唯一源：应用\data\labs.js（含末尾合并 IIFE）。只出图，不改产品代码。 */
import fs from 'node:fs';
import path from 'node:path';

const LABS_JS = 'E:\\高中系统工程\\学业工作台\\应用\\data\\labs.js';
const OUT_DIR = decodeURIComponent(path.dirname(new URL(import.meta.url).pathname).replace(/^\//, ''));

const code = fs.readFileSync(LABS_JS, 'utf8');
const window = {};
eval(code);
const LABS = window.WB_LABS.labs;

const GEAR_NAME = {
  ticker: '打点计时器', ruler: '刻度尺', stand: '铁架台', cart: '小车', spring: '弹簧测力计',
  block: '木块', board: '长木板', weights: '钩码', beaker: '烧杯', tube: '试管', dropper: '胶头滴管',
  burner: '酒精灯', forceps: '镊子', cylinder: '量筒', flask: '容量瓶', laser: '激光笔',
  bulb: '小灯泡', battery: '电源', microscope: '显微镜', slide: '载玻片', balance: '天平',
  thermo: '温度计', funnel: '漏斗'
};
const SUBJECT = { WL: '物理', HX: '化学', SW: '生物' };

const C = {
  bg: '#eef3f8', grid: '#cfdbe6', struct: '#1f3b4d', main: '#0e7c9b',
  red: '#b4543a', text: '#14212b', sub: '#5a6f7e', light: '#bcd9e6'
};
const FONT = "-apple-system,'Microsoft YaHei',sans-serif";

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const SUB = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };
const SUP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁺': '+', '⁻': '-' };
const ENC = { '①': '1', '②': '2', '③': '3', '④': '4', '⑤': '5', '⑥': '6', '⑦': '7', '⑧': '8', '⑨': '9', '⑩': '10' };
function asciiChem(str) {
  return String(str).split('').map(c => SUB[c] || SUP[c] || ENC[c] || c).join('');
}

function gearLabel(lab, i) {
  const g = lab.gear[i];
  if (GEAR_NAME[g]) return GEAR_NAME[g];
  return g;
}

/* ---------- 基础图元 ---------- */
function t(x, y, str, o = {}) {
  str = asciiChem(str);
  const size = o.size || 13;
  const color = o.color || C.text;
  const anchor = o.anchor || 'start';
  const weight = o.bold ? '700' : '400';
  return `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" fill="${color}" text-anchor="${anchor}" font-weight="${weight}">${esc(str)}</text>`;
}
function ln(x1, y1, x2, y2, color = C.struct, w = 1.6, dash = '') {
  const d = dash ? ` stroke-dasharray="${dash}"` : '';
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${w}"${d}/>`;
}
function arrow(x1, y1, x2, y2, color = C.red, id = 'arrR') {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="1.8" marker-end="url(#${id})"/>`;
}
function rect(x, y, w, h, fill, stroke = C.struct, sw = 1.4, rx = 4) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
}

const P = {};

P.stand = (x, y, h = 190) => {
  let s = `<rect x="${x - 62}" y="${y + 16}" width="124" height="10" rx="3" fill="${C.struct}"/>`;
  s += `<rect x="${x - 3}" y="${y - h}" width="6" height="${h + 16}" fill="${C.struct}"/>`;
  return s;
};
P.ticker = (x, y) => {
  let s = rect(x - 46, y - 26, 92, 52, '#f4f8fb', C.struct, 1.5);
  s += ln(x - 34, y, x + 34, y, C.struct, 1.2);
  s += `<circle cx="${x - 22}" cy="${y - 12}" r="5" fill="${C.main}"/><circle cx="${x + 22}" cy="${y - 12}" r="5" fill="${C.main}"/>`;
  s += rect(x - 5, y + 26, 10, 26, '#dbe9ef', C.struct, 1);
  return s;
};
P.ruler = (x, y, w = 220) => {
  let s = rect(x, y, w, 18, '#f4f8fb', C.struct, 1.2, 2);
  for (let i = 0; i <= w; i += 10) s += ln(x + i, y, x + i, y + (i % 50 === 0 ? 9 : 5), C.struct, 0.8);
  return s;
};
P.cart = (x, y) => {
  let s = rect(x - 36, y - 24, 72, 26, '#dceef3', C.struct, 1.5);
  s += `<circle cx="${x - 22}" cy="${y + 6}" r="9" fill="${C.bg}" stroke="${C.struct}" stroke-width="1.5"/><circle cx="${x + 22}" cy="${y + 6}" r="9" fill="${C.bg}" stroke="${C.struct}" stroke-width="1.5"/>`;
  return s;
};
P.plank = (x, y, w = 260, h = 14) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#c9b79a" stroke="${C.struct}" stroke-width="1.3"/>`;
P.weights = (x, y) => {
  let s = `<path d="M${x} ${y - 22} q0 -8 6 -8" fill="none" stroke="${C.struct}" stroke-width="1.5"/>`;
  for (let i = 0; i < 3; i++) s += rect(x - 16, y - 16 + i * 9, 32, 8, '#9fb3bd', C.struct, 1.2);
  return s;
};
P.spring = (x, y) => {
  let s = `<circle cx="${x}" cy="${y - 46}" r="6" fill="none" stroke="${C.struct}" stroke-width="1.5"/>`;
  s += rect(x - 15, y - 38, 30, 74, '#f4f8fb', C.struct, 1.5);
  for (let i = 0; i < 5; i++) s += ln(x - 8, y - 30 + i * 13, x + 8, y - 30 + i * 13, C.sub, 0.8);
  s += `<path d="M${x} ${y + 36} q0 10 7 10" fill="none" stroke="${C.struct}" stroke-width="1.5"/>`;
  return s;
};
P.block = (x, y) => rect(x - 24, y - 24, 48, 48, '#c9b79a', C.struct, 1.4);
P.beaker = (x, y, w = 72, h = 84, fill = null, label = null, level = 0.55) => {
  const bx = x - w / 2, by = y - h;
  let s = `<path d="M${bx} ${by} L${bx} ${y - 10} Q${bx} ${y} ${bx + 10} ${y} L${bx + w - 10} ${y} Q${bx + w} ${y} ${bx + w} ${y - 10} L${bx + w} ${by}" fill="none" stroke="${C.struct}" stroke-width="1.6"/>`;
  if (fill) {
    const lh = h * level;
    s += `<clipPath id="bk${x}${y}"><path d="M${bx + 2} ${by} L${bx + 2} ${y - 10} Q${bx + 2} ${y - 2} ${bx + 11} ${y - 2} L${bx + w - 11} ${y - 2} Q${bx + w - 2} ${y - 2} ${bx + w - 2} ${y - 10} L${bx + w - 2} ${by} Z"/></clipPath>`;
    s += `<rect x="${bx}" y="${y - lh}" width="${w}" height="${lh}" fill="${fill}" clip-path="url(#bk${x}${y})"/>`;
  }
  if (label) s += t(x, y + 18, label, { anchor: 'middle', size: 12, color: C.sub });
  return s;
};
P.tube = (x, y, h = 116, w = 30, fill = null, label = null) => {
  const bx = x - w / 2;
  let s = `<path d="M${bx} ${y - h} L${bx} ${y - 14} Q${bx} ${y} ${x} ${y} Q${bx + w} ${y} ${bx + w} ${y - 14} L${bx + w} ${y - h}" fill="none" stroke="${C.struct}" stroke-width="1.6"/>`;
  if (fill) {
    const lh = h * 0.5;
    s += `<path d="M${bx + 2} ${y - lh} L${bx + 2} ${y - 14} Q${bx + 2} ${y - 2} ${x} ${y - 2} Q${bx + w - 2} ${y - 2} ${bx + w - 2} ${y - 14} L${bx + w - 2} ${y - lh} Z" fill="${fill}"/>`;
  }
  if (label) s += t(x, y + 18, label, { anchor: 'middle', size: 12, color: C.sub });
  return s;
};
P.dropper = (x, y) => {
  let s = `<circle cx="${x}" cy="${y - 18}" r="9" fill="#9fb3bd" stroke="${C.struct}" stroke-width="1.3"/>`;
  s += `<rect x="${x - 3}" y="${y - 10}" width="6" height="26" fill="#f4f8fb" stroke="${C.struct}" stroke-width="1.2"/>`;
  s += `<path d="M${x} ${y + 16} l-4 8 h8 z" fill="${C.struct}"/>`;
  return s;
};
P.burner = (x, y) => {
  let s = `<path d="M${x - 20} ${y} L${x - 14} ${y - 22} L${x + 14} ${y - 22} L${x + 20} ${y} Z" fill="#c9d6dd" stroke="${C.struct}" stroke-width="1.4"/>`;
  s += `<rect x="${x - 3}" y="${y - 34}" width="6" height="12" fill="${C.struct}"/>`;
  s += `<path d="M${x} ${y - 52} C${x - 9} ${y - 38} ${x - 4} ${y - 30} ${x} ${y - 28} C${x + 4} ${y - 30} ${x + 9} ${y - 38} ${x} ${y - 52} Z" fill="${C.red}"/>`;
  return s;
};
P.funnel = (x, y) => {
  let s = `<path d="M${x - 26} ${y - 26} L${x + 26} ${y - 26} L${x + 6} ${y} L${x + 6} ${y + 20} L${x - 6} ${y + 20} L${x - 6} ${y} Z" fill="#f4f8fb" stroke="${C.struct}" stroke-width="1.5"/>`;
  return s;
};
P.microscope = (x, y) => {
  let s = `<rect x="${x - 40}" y="${y - 12}" width="80" height="12" rx="3" fill="${C.struct}"/>`;
  s += `<path d="M${x - 18} ${y - 12} C${x - 30} ${y - 60} ${x + 10} ${y - 70} ${x + 16} ${y - 40}" fill="none" stroke="${C.struct}" stroke-width="10" stroke-linecap="round"/>`;
  s += `<rect x="${x + 4}" y="${y - 78}" width="14" height="34" rx="3" fill="#dceef3" stroke="${C.struct}" stroke-width="1.4" transform="rotate(20 ${x + 11} ${y - 60})"/>`;
  s += `<rect x="${x - 24}" y="${y - 40}" width="48" height="6" fill="${C.struct}"/>`;
  return s;
};
P.slide = (x, y) => `<rect x="${x - 46}" y="${y - 12}" width="92" height="24" rx="3" fill="#f4f8fb" stroke="${C.struct}" stroke-width="1.3"/><rect x="${x - 12}" y="${y - 6}" width="24" height="12" fill="${C.light}"/>`;
P.thermo = (x, y) => {
  let s = `<rect x="${x - 3}" y="${y - 70}" width="6" height="62" rx="3" fill="#f4f8fb" stroke="${C.struct}" stroke-width="1.2"/>`;
  s += `<circle cx="${x}" cy="${y}" r="8" fill="${C.red}" stroke="${C.struct}" stroke-width="1.2"/>`;
  s += `<rect x="${x - 1}" y="${y - 40}" width="2" height="40" fill="${C.red}"/>`;
  return s;
};
P.power = (x, y) => {
  let s = rect(x - 36, y - 26, 72, 52, '#f4f8fb', C.struct, 1.5);
  s += `<circle cx="${x - 16}" cy="${y - 26}" r="4" fill="${C.red}"/><circle cx="${x + 16}" cy="${y - 26}" r="4" fill="${C.struct}"/>`;
  s += t(x, y + 8, '电源', { anchor: 'middle', size: 12 });
  return s;
};
P.bulb = (x, y) => {
  let s = `<circle cx="${x}" cy="${y}" r="16" fill="#fbf3d9" stroke="${C.struct}" stroke-width="1.4"/>`;
  s += `<path d="M${x - 8} ${y + 4} l4 -8 l4 8 l4 -8 l4 8" fill="none" stroke="${C.red}" stroke-width="1.3"/>`;
  s += `<rect x="${x - 6}" y="${y + 14}" width="12" height="6" fill="${C.struct}"/>`;
  return s;
};
P.cylinder = (x, y) => {
  let s = `<path d="M${x - 12} ${y - 90} L${x - 12} ${y} L${x + 12} ${y} L${x + 12} ${y - 90}" fill="none" stroke="${C.struct}" stroke-width="1.4"/>`;
  for (let i = 0; i < 6; i++) s += ln(x - 12, y - 14 - i * 13, x - 4, y - 14 - i * 13, C.sub, 0.8);
  return s;
};
P.flask = (x, y) => {
  let s = `<rect x="${x - 6}" y="${y - 96}" width="12" height="40" fill="#f4f8fb" stroke="${C.struct}" stroke-width="1.4"/>`;
  s += `<path d="M${x - 6} ${y - 56} L${x - 26} ${y} Q${x} ${y + 10} ${x + 26} ${y} L${x + 6} ${y - 56} Z" fill="#f4f8fb" stroke="${C.struct}" stroke-width="1.5"/>`;
  s += ln(x - 10, y - 66, x + 10, y - 66, C.red, 1.2);
  return s;
};
P.jar = (x, y, w = 70, h = 70) => {
  let s = `<path d="M${x - w / 2} ${y - h} L${x - w / 2} ${y} L${x + w / 2} ${y} L${x + w / 2} ${y - h}" fill="none" stroke="${C.struct}" stroke-width="1.6"/>`;
  s += `<rect x="${x - w / 2 - 4}" y="${y - h - 4}" width="${w + 8}" height="6" rx="2" fill="#c9d6dd" stroke="${C.struct}" stroke-width="1.2"/>`;
  return s;
};
P.tripod = (x, y) => {
  let s = `<ellipse cx="${x}" cy="${y - 10}" rx="34" ry="7" fill="none" stroke="${C.struct}" stroke-width="1.5"/>`;
  s += ln(x - 28, y - 6, x - 40, y + 22, C.struct, 1.5) + ln(x + 28, y - 6, x + 40, y + 22, C.struct, 1.5) + ln(x, y - 4, x, y + 22, C.struct, 1.5);
  return s;
};
P.crucible = (x, y) => `<path d="M${x - 18} ${y - 16} L${x - 14} ${y} Q${x} ${y + 6} ${x + 14} ${y} L${x + 18} ${y - 16} Z" fill="#e6e0d2" stroke="${C.struct}" stroke-width="1.4"/>`;

/* 小件工具图元（简化可辨形 + 标签识别） */
const TOOL_GLYPH = {
  tweezers: (x, y) => ln(x - 8, y - 12, x + 6, y + 12, C.struct, 1.6) + ln(x + 8, y - 12, x - 6, y + 12, C.struct, 1.6),
  dropper: P.dropper,
  spatula: (x, y) => `<rect x="${x - 14}" y="${y - 2}" width="26" height="5" rx="2" fill="#c9d6dd" stroke="${C.struct}" stroke-width="1.2"/><ellipse cx="${x + 16}" cy="${y}" rx="6" ry="4" fill="#c9d6dd" stroke="${C.struct}" stroke-width="1.2"/>`,
  'filter-paper': (x, y) => rect(x - 12, y - 12, 24, 24, '#ffffff', C.struct, 1.2),
  knife: (x, y) => `<path d="M${x - 14} ${y + 6} L${x + 12} ${y - 8} L${x + 16} ${y + 4} Z" fill="#c9d6dd" stroke="${C.struct}" stroke-width="1.2"/>`,
  'glass-plate': (x, y) => rect(x - 16, y - 10, 32, 20, '#e6f0f5', C.struct, 1.2),
  'reagent-bottle': (x, y) => `<rect x="${x - 10}" y="${y - 18}" width="20" height="26" rx="3" fill="#dceef3" stroke="${C.struct}" stroke-width="1.3"/><rect x="${x - 4}" y="${y - 24}" width="8" height="6" fill="${C.struct}"/>`,
  matches: (x, y) => ln(x - 10, y + 8, x + 10, y - 8, C.struct, 1.4) + `<circle cx="${x + 11}" cy="${y - 9}" r="3" fill="${C.red}"/>`,
  'ph-paper': (x, y) => rect(x - 14, y - 6, 28, 12, '#e8c98a', C.struct, 1.2),
  'thermometer': P.thermo,
  'wire-loop': (x, y) => ln(x - 10, y + 10, x + 6, y - 8, C.struct, 1.4) + `<circle cx="${x + 9}" cy="${y - 11}" r="5" fill="none" stroke="${C.struct}" stroke-width="1.3"/>`,
  'cobalt-glass': (x, y) => rect(x - 10, y - 14, 20, 28, '#b9c7e8', C.struct, 1.2),
  spot: (x, y) => { let s = rect(x - 22, y - 14, 44, 28, '#e6e0d2', C.struct, 1.3); for (let i = -1; i <= 1; i++) s += `<circle cx="${x + i * 14}" cy="${y}" r="4" fill="${C.bg}" stroke="${C.struct}" stroke-width="1"/>`; return s; },
  'test-tube-rack': (x, y) => `<rect x="${x - 20}" y="${y - 10}" width="40" height="6" fill="${C.struct}"/><rect x="${x - 20}" y="${y + 6}" width="40" height="6" fill="${C.struct}"/>`,
  trough: (x, y) => `<rect x="${x - 24}" y="${y - 10}" width="48" height="16" fill="#dceef3" stroke="${C.struct}" stroke-width="1.3"/>`,
  sandpaper: (x, y) => rect(x - 14, y - 10, 28, 20, '#b8a88f', C.struct, 1.2),
  'crucible-tongs': (x, y) => ln(x - 8, y - 12, x + 8, y + 12, C.struct, 1.6) + ln(x + 8, y - 12, x - 8, y + 12, C.struct, 1.6),
  'graphite-electrode': (x, y) => `<rect x="${x - 3}" y="${y - 16}" width="6" height="32" fill="#33424c" stroke="${C.struct}" stroke-width="1.2"/>`,
  'delivery-tube': (x, y) => `<path d="M${x - 16} ${y - 8} h16 q10 0 10 10 v10" fill="none" stroke="${C.struct}" stroke-width="1.5"/>`,
  tripod: P.tripod, crucible: P.crucible, beaker: P.beaker, burner: P.burner,
  'alcohol-lamp': P.burner, 'laser-pen': (x, y) => `<rect x="${x - 12}" y="${y - 4}" width="22" height="8" rx="2" fill="#c9d6dd" stroke="${C.struct}" stroke-width="1.2"/><circle cx="${x + 12}" cy="${y}" r="3" fill="${C.red}"/>`,
  'alcohol-lamp': P.burner
};

/* ---------- 场景主图 ---------- */
function sceneMain(lab, scene) {
  const x = 250, y = 300;
  switch (scene) {
    case 'tape': {
      let s = P.stand(x, y, 190) + P.ticker(x, y - 150);
      s += rect(x - 40, y - 90, 8, 120, '#ffffff', C.struct, 1);
      const dots = [0, 14, 30, 50, 76, 108];
      dots.forEach((dy, i) => s += `<circle cx="${x - 36}" cy="${y - 90 + dy}" r="3" fill="${C.struct}"/>`);
      s += P.ruler(x - 120, y + 20, 220);
      s += arrow(x + 60, y - 60, x + 60, y + 30, C.red, 'arrR');
      s += t(x + 70, y - 50, '点距逐渐变大', { color: C.red });
      return s;
    }
    case 'cart': {
      let s = P.plank(x - 140, y, 280);
      s += P.cart(x - 60, y - 14) + P.ticker(x + 110, y - 40);
      s += rect(x + 100, y - 90, 6, 100, '#ffffff', C.struct, 1);
      s += P.ruler(x - 120, y + 24, 220);
      s += `<rect x="${x + 150}" y="120" width="120" height="90" rx="6" fill="#f4f8fb" stroke="${C.struct}" stroke-width="1.2"/>`;
      s += ln(x + 160, 195, x + 255, 195, C.sub, 1) + ln(x + 160, 195, x + 160, 130, C.sub, 1);
      s += `<line x1="${x + 165}" y1="188" x2="${x + 250}" y2="138" stroke="${C.main}" stroke-width="2"/>`;
      s += t(x + 210, 116, 'v-t 倾斜直线', { anchor: 'middle', size: 12, color: C.sub });
      return s;
    }
    case 'freefall': {
      let s = P.stand(x, y, 200) + P.ticker(x, y - 160);
      s += rect(x - 4, y - 120, 8, 130, '#ffffff', C.struct, 1);
      const dots = [0, 12, 26, 42, 60, 80];
      dots.forEach((dy, i) => s += `<circle cx="${x}" cy="${y - 110 + dy}" r="3" fill="${C.struct}"/>`);
      s += P.weights(x, y + 16);
      s += t(x + 40, y - 60, '相邻间距差近似相等', { color: C.red });
      return s;
    }
    case 'spring': {
      let s = P.stand(x, y, 190) + P.spring(x, y - 120) + P.weights(x, y + 60);
      s += `<rect x="${x + 90}" y="120" width="120" height="90" rx="6" fill="#f4f8fb" stroke="${C.struct}" stroke-width="1.2"/>`;
      s += ln(x + 100, 195, x + 195, 195, C.sub, 1) + ln(x + 100, 195, x + 100, 130, C.sub, 1);
      s += `<line x1="${x + 105}" y1="192" x2="${x + 190}" y2="138" stroke="${C.main}" stroke-width="2"/>`;
      s += t(x + 150, 116, 'F-x 过原点直线', { anchor: 'middle', size: 12, color: C.sub });
      return s;
    }
    case 'friction': {
      let s = P.plank(x - 150, y, 300) + P.block(x - 60, y - 24) + P.spring(x + 70, y - 20);
      s += P.weights(x - 60, y - 40);
      s += arrow(x + 30, y - 20, x - 20, y - 20, C.red, 'arrR');
      s += t(x - 150, y - 40, '匀速拉动，示数稳定', { color: C.red });
      return s;
    }
    case 'parallelogram': {
      let s = `<rect x="${x - 120}" y="${y - 150}" width="240" height="150" rx="4" fill="#f4f8fb" stroke="${C.struct}" stroke-width="1.2"/>`;
      s += P.spring(x - 70, y - 110) + P.spring(x + 70, y - 110);
      s += `<polygon points="${x},${y - 30} ${x - 60},${y - 90} ${x},${y - 130} ${x + 60},${y - 90}" fill="none" stroke="${C.main}" stroke-width="1.6"/>`;
      s += `<line x1="${x}" y1="${y - 30}" x2="${x}" y2="${y - 130}" stroke="${C.red}" stroke-width="1.8" stroke-dasharray="5,4"/>`;
      s += t(x + 16, y - 120, '对角线≈单个拉力', { color: C.red, size: 12 });
      return s;
    }
    case 'newton': {
      let s = P.plank(x - 150, y, 300) + P.cart(x - 70, y - 14) + P.ticker(x + 100, y - 30) + P.weights(x - 130, y + 10);
      s += `<rect x="${x + 150}" y="120" width="120" height="90" rx="6" fill="#f4f8fb" stroke="${C.struct}" stroke-width="1.2"/>`;
      s += ln(x + 160, 195, x + 255, 195, C.sub, 1) + ln(x + 160, 195, x + 160, 130, C.sub, 1);
      s += `<line x1="${x + 165}" y1="190" x2="${x + 250}" y2="140" stroke="${C.main}" stroke-width="2"/>`;
      s += t(x + 210, 116, 'a-F、a-1/m 过原点', { anchor: 'middle', size: 11, color: C.sub });
      return s;
    }
    case 'overweight': {
      let s = P.spring(x - 60, y - 110) + P.weights(x - 60, y + 50);
      s += P.spring(x + 80, y - 110) + P.weights(x + 80, y + 50);
      s += arrow(x - 60, y - 150, x - 60, y - 175, C.red, 'arrR');
      s += t(x - 130, y - 160, '加速上升：示数变大（超重）', { color: C.red, size: 12 });
      s += arrow(x + 80, y - 150, x + 80, y - 125, C.main, 'arrB');
      s += t(x + 100, y - 130, '加速下降：示数变小（失重）', { color: C.main, size: 12 });
      return s;
    }
    case 'colloid': {
      let s = P.tripod(x, y - 10) + P.beaker(x, y - 20, 72, 80, '#c98a7a');
      s += P.burner(x, y + 24);
      s += P.dropper(x - 70, y - 120);
      s += ln(x - 40, y - 100, x + 30, y - 60, C.red, 1.6);
      s += t(x - 150, y - 90, '激光笔侧面照射', { color: C.red, size: 12 });
      s += arrow(x - 10, y - 70, x + 40, y - 50, C.red, 'arrR');
      return s;
    }
    case 'conductivity': {
      let s = P.beaker(x, y, 80, 84, '#dbe9ef', 'NaCl 溶液');
      s += TOOL_GLYPH['graphite-electrode'](x - 18, y - 40) + TOOL_GLYPH['graphite-electrode'](x + 18, y - 40);
      s += P.power(x - 110, y - 120) + P.bulb(x + 110, y - 120);
      s += `<path d="M${x - 110} ${y - 146} L${x - 18} ${y - 60}" fill="none" stroke="${C.struct}" stroke-width="1.4"/>`;
      s += `<path d="M${x + 110} ${y - 146} L${x + 18} ${y - 60}" fill="none" stroke="${C.struct}" stroke-width="1.4"/>`;
      s += t(x, y + 22, '灯泡亮 → 有自由移动离子', { anchor: 'middle', color: C.red, size: 12 });
      return s;
    }
    case 'twoTubes': {
      let s = P.tube(x - 55, y, 116, 30, lab.fillA || '#dbe9ef', lab.labelA);
      s += P.tube(x + 55, y, 116, 30, lab.fillB || '#e8c98a', lab.labelB);
      s += P.dropper(x - 55, y - 120) + P.dropper(x + 55, y - 120);
      return s;
    }
    case 'cutSodium': {
      let s = TOOL_GLYPH['reagent-bottle'](x - 110, y - 40);
      s += TOOL_GLYPH['filter-paper'](x - 30, y - 20);
      s += TOOL_GLYPH.knife(x + 40, y - 20);
      s += TOOL_GLYPH['glass-plate'](x + 90, y - 20);
      s += `<circle cx="${x + 90}" cy="${y - 20}" r="7" fill="#e8eef1" stroke="${C.struct}" stroke-width="1.3"/>`;
      s += t(x, y + 24, '切面银白色，很快变暗', { anchor: 'middle', color: C.red, size: 12 });
      return s;
    }
    case 'crucible': {
      let s = P.tripod(x, y - 10) + P.crucible(x, y - 26) + P.burner(x, y + 24);
      s += TOOL_GLYPH['crucible-tongs'](x + 100, y - 40);
      s += t(x, y + 44, '黄色火焰，生成淡黄色固体', { anchor: 'middle', color: C.red, size: 12 });
      return s;
    }
    case 'tubeGas': {
      let s = P.stand(x - 90, y, 160) + P.tube(x - 90, y - 60, 100, 28, lab.fillA || '#dbe9ef');
      s += P.burner(x - 90, y + 10);
      s += TOOL_GLYPH['delivery-tube'](x + 10, y - 90);
      s += P.beaker(x + 110, y - 10, 60, 70, '#e8c98a', '石灰水');
      s += t(x + 110, y + 20, '石灰水变浑浊', { anchor: 'middle', color: C.red, size: 12 });
      return s;
    }
    case 'flameTest': {
      let s = P.burner(x - 60, y) + TOOL_GLYPH['wire-loop'](x - 60, y - 40);
      s += TOOL_GLYPH['cobalt-glass'](x + 60, y - 30) + P.beaker(x + 120, y - 10, 50, 60);
      s += t(x, y + 24, '钠：黄色火焰；钾：隔钴玻璃见紫色', { anchor: 'middle', color: C.red, size: 11 });
      return s;
    }
    case 'gasJarBurn': {
      let s = P.jar(x, y, 76, 76) + TOOL_GLYPH['delivery-tube'](x - 60, y - 60);
      s += `<path d="M${x} ${y - 30} C${x - 8} ${y - 18} ${x - 4} ${y - 10} ${x} ${y - 8} C${x + 4} ${y - 10} ${x + 8} ${y - 18} ${x} ${y - 30} Z" fill="#e8eef1"/>`;
      s += t(x, y + 24, '苍白色火焰，瓶口白雾', { anchor: 'middle', color: C.red, size: 12 });
      return s;
    }
    case 'gasJarPaper': {
      let s = P.jar(x - 50, y, 66, 66) + P.jar(x + 60, y, 66, 66);
      s += rect(x - 62, y - 30, 24, 30, '#ffffff', C.struct, 1.2);
      s += rect(x + 48, y - 30, 24, 30, '#c98a8a', C.struct, 1.2);
      s += t(x - 50, y + 22, '干燥不褪色', { anchor: 'middle', size: 11 });
      s += t(x + 60, y + 22, '湿润褪色', { anchor: 'middle', size: 11, color: C.red });
      return s;
    }
    case 'solution': {
      let s = P.power(x - 130, y - 120);
      s += P.beaker(x - 60, y, 70, 80, '#dbe9ef');
      s += P.flask(x + 40, y);
      s += P.cylinder(x + 120, y);
      s += P.dropper(x + 120, y - 110);
      s += t(x, y + 24, '凹液面最低处与刻度线相切', { anchor: 'middle', color: C.red, size: 12 });
      return s;
    }
    case 'alTube': {
      let s = P.tube(x - 40, y, 116, 30, '#dbe9ef') + TOOL_GLYPH.tweezers(x - 90, y - 60) + TOOL_GLYPH.matches(x + 70, y - 60);
      s += t(x, y + 24, '有气泡，点燃有爆鸣声', { anchor: 'middle', color: C.red, size: 12 });
      return s;
    }
    case 'tubeDrop': {
      let s = P.tube(x, y, 120, 32, lab.fillA || '#e8c98a') + P.dropper(x, y - 120);
      s += t(x, y + 24, lab.seeShort || '滴加试剂后观察沉淀/颜色', { anchor: 'middle', color: C.red, size: 12 });
      return s;
    }
    case 'steam': {
      let s = P.stand(x - 90, y, 160) + P.tube(x - 90, y - 60, 100, 28);
      s += P.burner(x - 90, y + 10);
      s += TOOL_GLYPH['delivery-tube'](x + 10, y - 90) + TOOL_GLYPH.trough(x + 110, y - 10);
      s += t(x + 60, y + 24, '导管口气泡，点燃淡蓝色火焰', { anchor: 'middle', color: C.red, size: 11 });
      return s;
    }
    case 'spotPlate': {
      let s = TOOL_GLYPH.spot(x - 80, y - 20) + P.tube(x + 20, y) + P.cylinder(x + 100, y);
      s += P.dropper(x - 80, y - 110);
      return s;
    }
    case 'microscope': {
      let s = P.microscope(x - 60, y) + P.slide(x - 60, y - 40);
      s += `<circle cx="${x + 90}" cy="${y - 60}" r="46" fill="#f4f8fb" stroke="${C.struct}" stroke-width="1.4"/>`;
      s += microView(x + 90, y - 60, lab);
      s += t(x + 90, y + 4, lab.viewLabel || '细胞视野', { anchor: 'middle', size: 11, color: C.sub });
      return s;
    }
    case 'microscopeStain': {
      let s = P.microscope(x - 60, y) + P.slide(x - 60, y - 40) + P.burner(x - 130, y);
      s += `<circle cx="${x + 90}" cy="${y - 60}" r="46" fill="#f4f8fb" stroke="${C.struct}" stroke-width="1.4"/>`;
      s += `<circle cx="${x + 90}" cy="${y - 60}" r="14" fill="#5aa06a"/><circle cx="${x + 76}" cy="${y - 72}" r="8" fill="#c97a7a"/><circle cx="${x + 104}" cy="${y - 48}" r="8" fill="#c97a7a"/>`;
      s += t(x + 90, y + 4, '核绿·质红', { anchor: 'middle', size: 11, color: C.sub });
      return s;
    }
    case 'tubeHeat': {
      let s = P.tube(x - 30, y, 116, 30, lab.fillA || '#dbe9ef') + P.burner(x - 30, y + 16) + P.dropper(x + 70, y - 110);
      return s;
    }
    case 'tubeBeakerThermo': {
      let s = P.tube(x - 70, y, 110, 28) + P.beaker(x + 40, y, 70, 76) + P.thermo(x + 100, y - 10);
      return s;
    }
    case 'pigment': {
      let s = P.beaker(x - 100, y, 66, 76, '#7fb5a8') + P.funnel(x - 20, y - 10) + P.tube(x + 60, y);
      s += `<rect x="${x + 110}" y="${y - 100}" width="16" height="100" fill="#f4f8fb" stroke="${C.struct}" stroke-width="1.2"/>`;
      const bands = ['#e8c98a', '#d8b85a', '#5aa06a', '#3f7a5a'];
      bands.forEach((c, i) => s += `<rect x="${x + 110}" y="${y - 92 + i * 24}" width="16" height="10" fill="${c}"/>`);
      s += t(x + 118, y + 16, '色素带', { anchor: 'middle', size: 11, color: C.sub });
      return s;
    }
    case 'model': {
      let s = P.slide(x - 80, y - 20) + TOOL_GLYPH['filter-paper'](x, y - 20);
      s += `<circle cx="${x + 80}" cy="${y - 20}" r="34" fill="#f4f8fb" stroke="${C.struct}" stroke-width="1.4"/><circle cx="${x + 80}" cy="${y - 20}" r="12" fill="#c98a8a"/>`;
      s += t(x + 80, y + 24, '膜·质·核模型', { anchor: 'middle', size: 11, color: C.sub });
      return s;
    }
    default:
      return P.beaker(x, y, 72, 84);
  }
}

function microView(cx, cy, lab) {
  if (lab.view === 'rbc') return `<circle cx="${cx}" cy="${cy}" r="10" fill="#c98a8a"/><circle cx="${cx + 18}" cy="${cy + 12}" r="9" fill="#c98a8a"/>`;
  if (lab.view === 'chloro') return `<ellipse cx="${cx}" cy="${cy}" rx="12" ry="7" fill="#5aa06a"/><ellipse cx="${cx + 16}" cy="${cy - 10}" rx="10" ry="6" fill="#5aa06a"/>`;
  if (lab.view === 'plasmolysis') return `<circle cx="${cx}" cy="${cy}" r="16" fill="none" stroke="${C.struct}" stroke-width="1.2"/><circle cx="${cx}" cy="${cy}" r="10" fill="#c97a7a"/>`;
  return `<circle cx="${cx}" cy="${cy}" r="9" fill="#bcd9e6"/><circle cx="${cx + 16}" cy="${cy - 12}" r="8" fill="#bcd9e6"/><circle cx="${cx + 14}" cy="${cy + 14}" r="7" fill="#bcd9e6"/>`;
}

/* ---------- 现象标注（右侧面板） ---------- */
function phenPanel(lab, scene) {
  const see = (lab.see || '').replace(/\s+/g, ' ').trim();
  const lines = [];
  for (let i = 0; i < see.length && lines.length < 3; i += 18) lines.push(see.slice(i, i + 18));
  let s = `<rect x="520" y="70" width="250" height="220" rx="8" fill="#f4f8fb" stroke="${C.struct}" stroke-width="1.3"/>`;
  s += t(536, 96, '现象（see）', { bold: true, size: 14 });
  s += arrow(536, 110, 750, 110, C.main, 'arrB');
  let ty = 134;
  for (const line of lines) { s += t(536, ty, line, { size: 12, color: C.text }); ty += 18; }
  // 小示意
  const px = 560, py = 190;
  if (scene === 'twoTubes' || scene === 'tubeDrop') {
    s += P.tube(px, py + 50, 80, 24, lab.fillA || '#dbe9ef') + P.tube(px + 90, py + 50, 80, 24, lab.fillB || '#e8c98a');
  } else if (scene === 'microscope' || scene === 'microscopeStain') {
    s += `<circle cx="${px + 40}" cy="${py + 30}" r="30" fill="#fff" stroke="${C.struct}" stroke-width="1.2"/>` + microView(px + 40, py + 30, lab);
  } else if (scene === 'pigment') {
    s += `<rect x="${px + 20}" y="${py}" width="16" height="70" fill="#fff" stroke="${C.struct}" stroke-width="1.2"/>`;
    ['#e8c98a', '#d8b85a', '#5aa06a', '#3f7a5a'].forEach((c, i) => s += `<rect x="${px + 20}" y="${py + 6 + i * 16}" width="16" height="7" fill="${c}"/>`);
  } else {
    s += P.beaker(px + 40, py + 50, 60, 60, lab.fillA || '#dbe9ef');
  }
  return s;
}

/* ---------- 器材图例（底部一行） ---------- */
function gearLegend(lab) {
  const labels = lab.gear.map((_, i) => gearLabel(lab, i));
  const n = labels.length;
  const gap = Math.min(96, Math.floor(680 / n));
  const startX = 60 + (680 - gap * (n - 1)) / 2;
  let s = `<rect x="40" y="356" width="720" height="116" rx="8" fill="#f7fafc" stroke="${C.grid}" stroke-width="1.2"/>`;
  s += t(52, 378, '本实验器材（gear）', { bold: true, size: 12, color: C.sub });
  labels.forEach((name, i) => {
    const x = startX + i * gap;
    s += `<rect x="${x - 26}" y="392" width="52" height="34" rx="5" fill="#fff" stroke="${C.grid}" stroke-width="1.2"/>`;
    s += `<circle cx="${x}" cy="409" r="8" fill="${C.light}"/>`;
    s += t(x, 444, name, { anchor: 'middle', size: 11, color: C.text });
  });
  return s;
}

/* ---------- 场景映射与配色 ---------- */
const SCENE_MAP = {
  'WL-01': 'tape', 'WL-02': 'cart', 'WL-03': 'freefall', 'WL-04': 'spring',
  'WL-05': 'friction', 'WL-06': 'parallelogram', 'WL-07': 'newton', 'WL-08': 'overweight',
  'HX-LAB-1.1': 'colloid', 'HX-LAB-1.2': 'conductivity', 'HX-LAB-1.3': 'twoTubes',
  'HX-LAB-2.1': 'cutSodium', 'HX-LAB-2.2': 'crucible', 'HX-LAB-2.3': 'tubeDrop',
  'HX-LAB-2.4': 'twoTubes', 'HX-LAB-2.5': 'tubeGas', 'HX-LAB-2.6': 'flameTest',
  'HX-LAB-2.7': 'gasJarBurn', 'HX-LAB-2.8': 'gasJarPaper', 'HX-LAB-2.9': 'twoTubes',
  'HX-LAB-2.10': 'solution', 'HX-LAB-1': 'solution', 'HX-LAB-3.1': 'twoTubes',
  'HX-LAB-3.2': 'twoTubes', 'HX-LAB-3.3': 'twoTubes', 'HX-LAB-3.4': 'alTube',
  'HX-LAB-3.5': 'alTube', 'HX-LAB-2': 'tubeDrop', 'HX-LAB-4.1': 'twoTubes', 'HX-LAB-3': 'spotPlate',
  'SW-01': 'microscope', 'SW-02': 'tubeHeat', 'SW-03': 'microscopeStain', 'SW-04': 'tubeHeat',
  'SW-05': 'microscope', 'SW-06': 'microscope', 'SW-07': 'model', 'SW-08': 'microscope',
  'SW-09': 'tubeHeat', 'SW-10': 'tubeBeakerThermo', 'SW-11': 'pigment', 'SW-12': 'microscopeStain'
};
// 铁与水蒸气（第二个 HX-LAB-3.5）用 steam 场景
const SCENE_OVERRIDE = { 'HX-LAB-3.5': ['alTube', 'steam'] };

const FILL = {
  red: '#c96a5e', pale: '#dbe9ef', amber: '#e8c98a', green: '#7fb5a8', brown: '#b58a5a', blue: '#9fc6d8'
};

function decorate(lab) {
  const id = lab.id;
  lab.fillA = FILL.pale; lab.fillB = FILL.amber;
  lab.labelA = ''; lab.labelB = ''; lab.view = ''; lab.viewLabel = '';
  switch (id) {
    case 'HX-LAB-1.3': lab.fillA = FILL.pale; lab.fillB = FILL.pale; lab.labelA = 'Na₂SO₄'; lab.labelB = 'BaCl₂（白色沉淀）'; break;
    case 'HX-LAB-2.4': lab.fillA = FILL.amber; lab.fillB = FILL.pale; lab.labelA = 'Na₂CO₃（红深）'; lab.labelB = 'NaHCO₃（红浅）'; break;
    case 'HX-LAB-3.1': lab.fillA = FILL.red; lab.fillB = FILL.pale; lab.labelA = 'Fe(OH)₃ 红褐'; lab.labelB = 'Fe(OH)₂ 白→灰绿'; break;
    case 'HX-LAB-3.2': lab.fillA = FILL.red; lab.fillB = FILL.pale; lab.labelA = 'FeCl₃+KSCN 红'; lab.labelB = 'FeCl₂ 不变色'; break;
    case 'HX-LAB-3.3': lab.fillA = FILL.green; lab.fillB = FILL.amber; lab.labelA = 'Fe²⁺ 浅绿'; lab.labelB = 'Fe³⁺ 黄'; break;
    case 'HX-LAB-4.1': lab.fillA = FILL.amber; lab.fillB = FILL.brown; lab.labelA = 'Br₂ 橙黄'; lab.labelB = 'I₂ 棕黄'; break;
    case 'HX-LAB-2.9': lab.fillA = FILL.pale; lab.fillB = FILL.pale; lab.labelA = 'AgCl 白沉'; lab.labelB = '加稀硝酸不溶'; break;
    case 'SW-02': lab.fillA = FILL.amber; break;
    case 'SW-04': lab.fillA = FILL.brown; break;
    case 'SW-09': lab.fillA = FILL.pale; break;
    case 'SW-05': lab.view = 'rbc'; lab.viewLabel = '红细胞吸水胀破'; break;
    case 'SW-06': lab.view = 'chloro'; lab.viewLabel = '绿色椭球·环流'; break;
    case 'SW-08': lab.view = 'plasmolysis'; lab.viewLabel = '质壁分离'; break;
    case 'SW-10': break;
  }
}

/* ---------- 组装 ---------- */
function grid() {
  let s = '';
  for (let x = 0; x <= 800; x += 40) s += ln(x, 0, x, 500, C.grid, 0.5);
  for (let y = 0; y <= 500; y += 40) s += ln(0, y, 800, y, C.grid, 0.5);
  return s;
}

function buildSvg(lab, scene, seq) {
  const title = asciiChem(lab.title);
  const desc = `${title}：${asciiChem((lab.see || '').replace(/\s+/g, ' ').trim())}`;
  const sceneSvg = sceneMain(lab, scene);
  const head = `<svg viewBox="0 0 800 500" xmlns="http://www.w3.org/2000/svg">
<title>${esc(title)}</title>
<desc>${esc(desc)}</desc>
<defs>
<marker id="arrR" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${C.red}"/></marker>
<marker id="arrB" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${C.main}"/></marker>
</defs>
<rect width="800" height="500" fill="${C.bg}"/>${grid()}`;
  const body = `
<text x="40" y="40" font-family="${FONT}" font-size="20" font-weight="700" fill="${C.text}">${esc(title)}</text>
<text x="40" y="60" font-family="${FONT}" font-size="12" fill="${C.sub}">${esc(asciiChem(lab.ch))}</text>
${sceneSvg}
${phenPanel(lab, scene)}
${gearLegend(lab)}`;
  return head + body + '\n</svg>';
}

const usedNames = new Set();
function fileName(lab) {
  let base = lab.id.replace(/[\\/:*?"<>|]/g, '-');
  let name = base, k = 2;
  while (usedNames.has(name)) name = `${base}-${k++}`;
  usedNames.add(name);
  return name + '.svg';
}

const items = [];
const sceneCount = {};
const dupCount = {};
LABS.forEach((lab, idx) => {
  const k = lab.id;
  lab._dup = dupCount[k] || 0;
  dupCount[k] = (dupCount[k] || 0) + 1;
  decorate(lab);
  let scene = SCENE_MAP[lab.id] || 'tubeDrop';
  if (SCENE_OVERRIDE[lab.id]) scene = SCENE_OVERRIDE[lab.id][lab._dup];
  const file = fileName(lab);
  const svg = buildSvg(lab, scene, idx);
  fs.writeFileSync(path.join(OUT_DIR, file), svg, 'utf8');
  const shows = lab.gear.map((_, i) => gearLabel(lab, i));
  shows.push(asciiChem((lab.see || '').split(/[。；]/)[0].trim()));
  items.push({
    id: lab.id, file, title: asciiChem(lab.title),
    subject: SUBJECT[lab.s], chapter: lab.ch,
    shows: shows.filter(Boolean),
    note: `标注：${asciiChem((lab.see || '').split(/[。；]/)[0].trim())}`
  });
  sceneCount[scene] = (sceneCount[scene] || 0) + 1;
});

const manifest = { kind: 'labs', generatedAt: '2026-12-14', items };
fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
console.log('generated', items.length, 'svg; scenes:', JSON.stringify(sceneCount));
