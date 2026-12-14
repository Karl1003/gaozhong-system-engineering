import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const ASSETS = path.join(ROOT, 'assets', 'lucide');

const GEAR = {
  microscope: { icon: 'microscope', cn: '显微镜' },
  slide: { icon: 'square', cn: '载玻片' },
  dropper: { icon: 'pipette', cn: '滴管' },
  tube: { icon: 'test-tube', cn: '试管' },
  burner: { icon: 'flame', cn: '酒精灯' },
  balance: { icon: 'scale', cn: '天平' },
  ruler: { icon: 'ruler', cn: '刻度尺' },
  beaker: { icon: 'beaker', cn: '烧杯' },
  funnel: { icon: 'funnel', cn: '漏斗' },
  thermo: { icon: 'thermometer', cn: '温度计' },
};

const LABS = [
  {
    id: 'SW-01', ch: '第1章 走近细胞', title: '用高倍显微镜观察多种细胞',
    gear: ['microscope', 'slide', 'dropper'],
    see: '细胞形态多样，但都有细胞膜与细胞质',
    why: '高倍镜视野小、亮度低，只能调细准焦螺旋；放大倍数是长度放大',
  },
  {
    id: 'SW-02', ch: '第2章 组成细胞的分子', title: '检测生物组织中的糖类、脂肪、蛋白质',
    gear: ['tube', 'burner', 'dropper'],
    see: '砖红色沉淀 / 橘黄色颗粒 / 紫色',
    why: '斐林试剂需水浴加热且现配；双缩脲先 A 后 B，不需加热',
  },
  {
    id: 'SW-03', ch: '第2章 核酸', title: '观察 DNA 和 RNA 在细胞中的分布',
    gear: ['microscope', 'slide', 'burner'],
    see: '细胞核呈绿色，细胞质呈红色',
    why: '甲基绿染 DNA（核），吡罗红染 RNA（质）；盐酸改变膜通透性并使染色质分离',
  },
  {
    id: 'SW-04', ch: '第2章 元素和化合物', title: '检测细胞中的无机盐与水分',
    gear: ['tube', 'burner', 'balance'],
    see: '自由水比例高的种子代谢旺、耐旱差',
    why: '自由水是溶剂与反应介质；结合水是结构水，比例高抗逆性强',
  },
  {
    id: 'SW-05', ch: '第3章 细胞膜', title: '体验制备细胞膜的方法',
    gear: ['microscope', 'slide', 'dropper'],
    see: '红细胞吸水膨胀，最终破裂',
    why: '动物细胞无细胞壁，吸水易涨破；哺乳动物成熟红细胞无细胞核与细胞器，膜纯净',
  },
  {
    id: 'SW-06', ch: '第3章 细胞器', title: '观察叶绿体和细胞质流动',
    gear: ['microscope', 'slide', 'dropper'],
    see: '叶绿体呈绿色椭球，随细胞质环流移动',
    why: '叶绿体是光合场所；细胞质流动与代谢强度相关',
  },
  {
    id: 'SW-07', ch: '第3章 细胞核', title: '制作真核细胞三维结构模型',
    gear: ['slide', 'ruler', 'balance'],
    see: '模型能对应到膜、质、核与主要细胞器',
    why: '模型是结构的简化表达，比例与位置关系本身就是知识',
  },
  {
    id: 'SW-08', ch: '第4章 物质的输入输出', title: '探究植物细胞的吸水和失水',
    gear: ['microscope', 'slide', 'dropper'],
    see: '液泡变小、原生质层与细胞壁分离；清水后复原',
    why: '原生质层相当于半透膜，细胞液与外界溶液有浓度差→渗透失水/吸水',
  },
  {
    id: 'SW-09', ch: '第5章 酶', title: '比较过氧化氢在不同条件下的分解',
    gear: ['tube', 'burner', 'dropper'],
    see: '加酶试管气泡最多，木条复燃最猛',
    why: '酶降低活化能更显著，催化效率高于无机催化剂；加热是给分子供能不是降活化能',
  },
  {
    id: 'SW-10', ch: '第5章 细胞呼吸', title: '探究酵母菌细胞呼吸的方式',
    gear: ['tube', 'beaker', 'thermo'],
    see: '两组石灰水都变浑浊；无氧组重铬酸钾变灰绿',
    why: '有氧呼吸产 CO₂ 多；无氧呼吸产酒精与 CO₂（酒精使重铬酸钾变灰绿）',
  },
  {
    id: 'SW-11', ch: '第5章 光合作用', title: '绿叶中色素的提取和分离',
    gear: ['beaker', 'funnel', 'tube', 'dropper'],
    see: '从上到下：胡萝卜素（橙黄）、叶黄素（黄）、叶绿素 a（蓝绿）、叶绿素 b（黄绿）',
    why: '色素在层析液中溶解度不同→扩散速度不同；叶绿素 a 带最宽',
  },
  {
    id: 'SW-12', ch: '第6章 细胞的增殖', title: '观察根尖分生组织细胞的有丝分裂',
    gear: ['microscope', 'slide', 'burner'],
    see: '可见间期、前期、中期、后期、末期',
    why: '解离使细胞分离；染色使染色体着色；压片使细胞单层',
  },
];

const lucideCache = {};
function lucideInner(name) {
  if (lucideCache[name]) return lucideCache[name];
  const raw = fs.readFileSync(path.join(ASSETS, `${name}.svg`), 'utf8');
  const inner = raw.replace(/<!--[\s\S]*?-->/g, '').replace(/<svg[\s\S]*?>/, '').replace(/<\/svg>/, '');
  lucideCache[name] = inner;
  return inner;
}

function icon(name, x, y, size) {
  const k = size / 24;
  return `<g transform="translate(${x},${y}) scale(${k})" fill="none" stroke="#1f3b4d" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${lucideInner(name)}</g>`;
}
function iconPlain(name, size) {
  const k = size / 24;
  return `<g transform="scale(${k})" fill="none" stroke="#1f3b4d" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${lucideInner(name)}</g>`;
}

function wrapLines(text, maxChars) {
  const out = [];
  let line = '';
  for (const ch of text) {
    line += ch;
    if (line.length >= maxChars) { out.push(line); line = ''; }
  }
  if (line) out.push(line);
  return out;
}

function frame(lab, body) {
  const sub = `生物 · ${lab.ch}`;
  const seeLines = wrapLines(lab.see, 14);
  const gearSlots = lab.gear.map((g, i) => {
    const meta = GEAR[g];
    const slotW = 170;
    const x = 44 + i * slotW;
    return `${icon(meta.icon, x + 18, 420, 34)}<text x="${x + 35}" y="470" font-size="12" fill="#1f3b4d">${meta.cn}</text>`;
  }).join('\n');

  const seeBody = seeLines.map((t, i) => `<text x="516" y="${148 + i * 20}" font-size="12" fill="#1f3b4d">${t}</text>`).join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" font-family="-apple-system,'Microsoft YaHei',sans-serif">
<title>${lab.title}</title>
<desc>${lab.see}</desc>
<rect width="800" height="500" fill="#eef3f8"/>
<text x="28" y="38" font-size="18" font-weight="700" fill="#14212b">${lab.title}</text>
<text x="28" y="60" font-size="12" fill="#5a6f7e">${sub}</text>
<rect x="500" y="96" width="272" height="196" rx="10" fill="#ffffff" stroke="#cfdbe6"/>
<text x="516" y="122" font-size="14" font-weight="700" fill="#0e7c9b">现象</text>
${seeBody}
${body}
<rect x="28" y="408" width="744" height="64" rx="10" fill="#ffffff" stroke="#cfdbe6"/>
<text x="28" y="400" font-size="12" fill="#5a6f7e">本实验器材</text>
${gearSlots}
</svg>`;
}

function fieldCircle(cx = 270, cy = 250, r = 132) {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#f7fafc" stroke="#cfdbe6" stroke-width="2"/>`;
}

const BODIES = {
  'SW-01': () => `${fieldCircle()}
<ellipse cx="215" cy="220" rx="40" ry="32" fill="#dceaf0" stroke="#1f3b4d" stroke-width="1.5"/>
<circle cx="215" cy="220" r="9" fill="#0e7c9b"/>
<path d="M300 190 q28 -10 40 12 q10 26 -14 38 q-26 12 -42 -8 q-12 -24 16 -42 z" fill="#dceaf0" stroke="#1f3b4d" stroke-width="1.5"/>
<circle cx="318" cy="212" r="8" fill="#0e7c9b"/>
<ellipse cx="270" cy="300" rx="46" ry="19" fill="#dceaf0" stroke="#1f3b4d" stroke-width="1.5"/>
<circle cx="270" cy="300" r="8" fill="#0e7c9b"/>
<line x1="150" y1="180" x2="195" y2="205" stroke="#5a6f7e" stroke-width="1"/>
<text x="92" y="178" font-size="12" fill="#1f3b4d">细胞膜</text>
<line x1="150" y1="252" x2="190" y2="232" stroke="#5a6f7e" stroke-width="1"/>
<text x="92" y="256" font-size="12" fill="#1f3b4d">细胞质</text>
<line x1="378" y1="170" x2="326" y2="206" stroke="#5a6f7e" stroke-width="1"/>
<text x="382" y="168" font-size="12" fill="#1f3b4d">细胞核</text>`,

  'SW-02': () => {
    const tubes = [
      { cx: 110, color: '#b4543a', note: '斐林试剂·水浴加热', label: '还原糖 · 砖红色沉淀', dots: true },
      { cx: 250, color: '#e0993a', note: '苏丹Ⅲ染液', label: '脂肪 · 橘黄色颗粒', dots: true },
      { cx: 390, color: '#6a5a9e', note: '双缩脲试剂 A→B', label: '蛋白质 · 紫色', dots: false },
    ];
    return tubes.map((t) => `
<path d="M${t.cx - 17} 150 L${t.cx - 17} 262 A 17 12 0 0 0 ${t.cx + 17} 262 L${t.cx + 17} 150" fill="#ffffff" stroke="#1f3b4d" stroke-width="1.5"/>
<path d="M${t.cx - 15} 200 L${t.cx - 15} 260 A 15 10 0 0 0 ${t.cx + 15} 260 L${t.cx + 15} 200 Z" fill="${t.color}" opacity="0.85"/>
${t.dots ? `<circle cx="${t.cx - 5}" cy="225" r="2.5" fill="#ffffff"/><circle cx="${t.cx + 6}" cy="240" r="2.5" fill="#ffffff"/><circle cx="${t.cx}" cy="210" r="2.5" fill="#ffffff"/>` : ''}
<text x="${t.cx}" y="316" font-size="12" text-anchor="middle" fill="#1f3b4d">${t.label}</text>
<text x="${t.cx}" y="336" font-size="12" text-anchor="middle" fill="#5a6f7e">${t.note}</text>`).join('\n');
  },

  'SW-03': () => `${fieldCircle()}
<ellipse cx="270" cy="250" rx="82" ry="62" fill="#f3d9d6" stroke="#1f3b4d" stroke-width="1.5"/>
<circle cx="270" cy="250" r="30" fill="#2e8b57" stroke="#1f3b4d" stroke-width="1.5"/>
<line x1="150" y1="180" x2="245" y2="232" stroke="#5a6f7e" stroke-width="1"/>
<text x="92" y="178" font-size="12" fill="#1f3b4d">细胞核（DNA·甲基绿）</text>
<line x1="378" y1="300" x2="320" y2="270" stroke="#5a6f7e" stroke-width="1"/>
<text x="382" y="304" font-size="12" fill="#1f3b4d">细胞质（RNA·吡罗红）</text>`,

  'SW-04': () => `
<g transform="translate(96,226)">${iconPlain('flame', 40)}</g>
<ellipse cx="116" cy="200" rx="16" ry="11" fill="#c9a06a" stroke="#1f3b4d" stroke-width="1.5"/>
<text x="116" y="290" font-size="12" text-anchor="middle" fill="#1f3b4d">烘干种子（失自由水）</text>
<g transform="translate(250,216)">${iconPlain('scale', 40)}</g>
<text x="270" y="290" font-size="12" text-anchor="middle" fill="#1f3b4d">代谢强弱比较</text>
<path d="M406 226 l14 -22 l14 22 z" fill="#b9b2a6" stroke="#1f3b4d" stroke-width="1.5"/>
<ellipse cx="420" cy="200" rx="14" ry="9" fill="#c9a06a" stroke="#1f3b4d" stroke-width="1.5"/>
<text x="420" y="290" font-size="12" text-anchor="middle" fill="#1f3b4d">灼烧灰烬（无机盐）</text>
<text x="116" y="160" font-size="12" fill="#5a6f7e">自由水：溶剂与反应介质</text>
<text x="116" y="330" font-size="12" fill="#5a6f7e">结合水：结构水；无机盐以离子存在</text>`,

  'SW-05': () => `${fieldCircle()}
<ellipse cx="150" cy="250" rx="32" ry="17" fill="#c4553f" stroke="#1f3b4d" stroke-width="1.5"/>
<ellipse cx="150" cy="250" rx="15" ry="7" fill="#e89a86"/>
<circle cx="270" cy="250" r="25" fill="#c4553f" stroke="#1f3b4d" stroke-width="1.5"/>
<circle cx="270" cy="250" r="10" fill="#e89a86"/>
<path d="M372 228 a25 25 0 1 0 22 38" fill="none" stroke="#1f3b4d" stroke-width="1.5"/>
<path d="M396 226 l10 -10 M400 250 l14 2 M388 274 l6 12" stroke="#1f3b4d" stroke-width="1.5" fill="none"/>
<line x1="188" y1="250" x2="238" y2="250" stroke="#5a6f7e" stroke-width="1"/>
<polygon points="238,250 232,246 232,254" fill="#5a6f7e"/>
<line x1="300" y1="250" x2="348" y2="250" stroke="#5a6f7e" stroke-width="1"/>
<polygon points="348,250 342,246 342,254" fill="#5a6f7e"/>
<text x="150" y="306" font-size="12" text-anchor="middle" fill="#1f3b4d">成熟红细胞</text>
<text x="270" y="306" font-size="12" text-anchor="middle" fill="#1f3b4d">吸水膨胀</text>
<text x="390" y="306" font-size="12" text-anchor="middle" fill="#1f3b4d">破裂释膜</text>`,

  'SW-06': () => `${fieldCircle()}
<rect x="180" y="170" width="180" height="150" fill="#e7f1ea" stroke="#1f3b4d" stroke-width="2"/>
<rect x="188" y="178" width="164" height="134" fill="none" stroke="#cfdbe6"/>
<ellipse cx="215" cy="205" rx="14" ry="9" fill="#2e8b57"/>
<ellipse cx="325" cy="200" rx="14" ry="9" fill="#2e8b57"/>
<ellipse cx="210" cy="285" rx="14" ry="9" fill="#2e8b57"/>
<ellipse cx="330" cy="285" rx="14" ry="9" fill="#2e8b57"/>
<ellipse cx="270" cy="235" rx="14" ry="9" fill="#2e8b57"/>
<circle cx="270" cy="245" r="55" fill="none" stroke="#0e7c9b" stroke-width="1.2" stroke-dasharray="6 5"/>
<polygon points="325,245 317,241 317,249" fill="#0e7c9b"/>
<line x1="150" y1="150" x2="205" y2="200" stroke="#5a6f7e" stroke-width="1"/>
<text x="92" y="148" font-size="12" fill="#1f3b4d">叶绿体（绿色椭球）</text>
<line x1="378" y1="330" x2="318" y2="278" stroke="#5a6f7e" stroke-width="1"/>
<text x="382" y="334" font-size="12" fill="#1f3b4d">细胞质环流方向</text>`,

  'SW-07': () => `${fieldCircle()}
<ellipse cx="270" cy="250" rx="105" ry="78" fill="#dceaf0" stroke="#1f3b4d" stroke-width="2"/>
<circle cx="270" cy="255" r="32" fill="#0e7c9b" stroke="#1f3b4d" stroke-width="1.5"/>
<ellipse cx="210" cy="215" rx="18" ry="11" fill="#ffffff" stroke="#1f3b4d" stroke-width="1.5"/>
<path d="M198 215 q4 -6 8 0 q4 6 8 0 q4 -6 8 0" fill="none" stroke="#1f3b4d" stroke-width="1"/>
<path d="M318 200 q14 -8 24 2 q10 10 -2 18 q-14 8 -24 -2" fill="none" stroke="#1f3b4d" stroke-width="1.5"/>
<circle cx="230" cy="292" r="5" fill="#ffffff" stroke="#1f3b4d"/>
<circle cx="315" cy="292" r="5" fill="#ffffff" stroke="#1f3b4d"/>
<line x1="150" y1="160" x2="190" y2="190" stroke="#5a6f7e" stroke-width="1"/>
<text x="92" y="158" font-size="12" fill="#1f3b4d">细胞膜</text>
<line x1="378" y1="180" x2="300" y2="248" stroke="#5a6f7e" stroke-width="1"/>
<text x="382" y="178" font-size="12" fill="#1f3b4d">细胞核</text>
<line x1="150" y1="300" x2="196" y2="220" stroke="#5a6f7e" stroke-width="1"/>
<text x="92" y="304" font-size="12" fill="#1f3b4d">线粒体</text>
<text x="270" y="352" font-size="12" text-anchor="middle" fill="#5a6f7e">细胞质（含主要细胞器）</text>`,

  'SW-08': () => `${fieldCircle()}
<rect x="120" y="175" width="120" height="150" fill="#e7f1ea" stroke="#1f3b4d" stroke-width="2"/>
<ellipse cx="180" cy="250" rx="40" ry="50" fill="#8a5a9e" opacity="0.85"/>
<rect x="300" y="175" width="120" height="150" fill="#e7f1ea" stroke="#1f3b4d" stroke-width="2"/>
<ellipse cx="360" cy="255" rx="30" ry="38" fill="#dceaf0" stroke="#1f3b4d" stroke-width="1.5"/>
<ellipse cx="360" cy="255" rx="16" ry="20" fill="#8a5a9e" opacity="0.85"/>
<line x1="120" y1="160" x2="132" y2="180" stroke="#5a6f7e" stroke-width="1"/>
<text x="80" y="158" font-size="12" fill="#1f3b4d">细胞壁</text>
<line x1="420" y1="160" x2="382" y2="222" stroke="#5a6f7e" stroke-width="1"/>
<text x="424" y="158" font-size="12" fill="#1f3b4d">原生质层</text>
<line x1="150" y1="340" x2="175" y2="290" stroke="#5a6f7e" stroke-width="1"/>
<text x="104" y="344" font-size="12" fill="#1f3b4d">液泡</text>
<text x="360" y="344" font-size="12" text-anchor="middle" fill="#b4543a">质壁分离（蔗糖溶液）</text>`,

  'SW-09': () => {
    const tubes = [
      { cx: 100, level: 250, bubbles: 1, label: '常温' },
      { cx: 195, level: 245, bubbles: 3, label: '加热' },
      { cx: 290, level: 235, bubbles: 5, label: 'FeCl₃' },
      { cx: 385, level: 220, bubbles: 7, label: '肝脏研磨液（酶）' },
    ];
    return tubes.map((t) => `
<path d="M${t.cx - 16} 150 L${t.cx - 16} 262 A 16 11 0 0 0 ${t.cx + 16} 262 L${t.cx + 16} 150" fill="#ffffff" stroke="#1f3b4d" stroke-width="1.5"/>
<path d="M${t.cx - 14} ${t.level} L${t.cx - 14} 260 A 14 9 0 0 0 ${t.cx + 14} 260 L${t.cx + 14} ${t.level} Z" fill="#9ec9d8" opacity="0.8"/>
${Array.from({ length: t.bubbles }, (_, i) => `<circle cx="${t.cx - 8 + (i % 3) * 8}" cy="${Math.min(t.level + 10 + Math.floor(i / 3) * 14, 256)}" r="2.4" fill="#ffffff"/>`).join('')}
<text x="${t.cx}" y="316" font-size="12" text-anchor="middle" fill="#1f3b4d">${t.label}</text>`).join('\n') + `
<line x1="385" y1="150" x2="400" y2="118" stroke="#b4543a" stroke-width="1.5"/>
<polygon points="400,118 394,124 402,126" fill="#b4543a"/>
<text x="230" y="136" font-size="12" text-anchor="middle" fill="#5a6f7e">各管 2 mL H₂O₂，比较气泡速率</text>`;
  },

  'SW-10': () => `
<path d="M110 210 h26 v34 a22 22 0 0 1 -26 0 z" fill="#ffffff" stroke="#1f3b4d" stroke-width="1.5"/>
<path d="M112 240 h22 a18 18 0 0 1 -22 0 z" fill="#9ec9d8" opacity="0.8"/>
<line x1="60" y1="220" x2="104" y2="220" stroke="#0e7c9b" stroke-width="1.5"/>
<polygon points="104,220 98,216 98,224" fill="#0e7c9b"/>
<text x="52" y="206" font-size="12" fill="#1f3b4d">空气（NaOH 除 CO₂）</text>
<path d="M136 210 L176 178 L206 178 L206 236" fill="none" stroke="#1f3b4d" stroke-width="1.5"/>
<rect x="186" y="236" width="52" height="44" rx="6" fill="#ffffff" stroke="#1f3b4d" stroke-width="1.5"/>
<path d="M188 262 h48 v16 a6 6 0 0 1 -48 0 z" fill="#cfe6d8" opacity="0.85"/>
<text x="212" y="300" font-size="12" text-anchor="middle" fill="#1f3b4d">澄清石灰水</text>
<path d="M330 200 h30 v56 a15 15 0 0 1 -30 0 z" fill="#ffffff" stroke="#1f3b4d" stroke-width="1.5"/>
<path d="M332 214 h26 v10 h-26 z" fill="#e8d28a" opacity="0.9"/>
<path d="M332 224 h26 v28 a13 13 0 0 1 -26 0 z" fill="#9ec9d8" opacity="0.8"/>
<path d="M360 206 L400 206 L400 244" fill="none" stroke="#1f3b4d" stroke-width="1.5"/>
<rect x="386" y="244" width="40" height="34" rx="6" fill="#ffffff" stroke="#1f3b4d" stroke-width="1.5"/>
<text x="406" y="298" font-size="12" text-anchor="middle" fill="#1f3b4d">酸性重铬酸钾</text>
<text x="123" y="330" font-size="12" text-anchor="middle" fill="#5a6f7e">有氧组（通气）</text>
<text x="345" y="330" font-size="12" text-anchor="middle" fill="#5a6f7e">无氧组（封油层）</text>`,

  'SW-11': () => `
<rect x="250" y="150" width="76" height="200" rx="10" fill="#ffffff" stroke="#1f3b4d" stroke-width="1.5"/>
<rect x="256" y="182" width="64" height="10" rx="4" fill="#e0993a"/>
<rect x="256" y="222" width="64" height="10" rx="4" fill="#e8c554"/>
<rect x="256" y="258" width="64" height="18" rx="4" fill="#2f7d6b"/>
<rect x="256" y="302" width="64" height="10" rx="4" fill="#7aa857"/>
<line x1="256" y1="326" x2="320" y2="326" stroke="#1f3b4d" stroke-width="1.5" stroke-dasharray="4 3"/>
<text x="340" y="191" font-size="12" fill="#1f3b4d">胡萝卜素（橙黄）</text>
<text x="340" y="231" font-size="12" fill="#1f3b4d">叶黄素（黄）</text>
<text x="340" y="271" font-size="12" fill="#1f3b4d">叶绿素 a（蓝绿，最宽）</text>
<text x="340" y="311" font-size="12" fill="#1f3b4d">叶绿素 b（黄绿）</text>
<text x="60" y="200" font-size="12" fill="#5a6f7e">层析液中按溶解度分离</text>
<text x="60" y="366" font-size="12" fill="#5a6f7e">滤液细线不得没入层析液</text>`,

  'SW-12': () => `${fieldCircle()}
<g>
<rect x="150" y="172" width="80" height="70" fill="#ffffff" stroke="#1f3b4d" stroke-width="1.5"/>
<circle cx="190" cy="207" r="22" fill="#dceaf0" stroke="#5a6f7e"/>
<circle cx="183" cy="202" r="2.5" fill="#1f3b4d"/><circle cx="196" cy="212" r="2.5" fill="#1f3b4d"/><circle cx="191" cy="198" r="2.5" fill="#1f3b4d"/>
<text x="190" y="258" font-size="12" text-anchor="middle" fill="#1f3b4d">间期</text>
</g>
<g>
<rect x="245" y="172" width="80" height="70" fill="#ffffff" stroke="#1f3b4d" stroke-width="1.5"/>
<path d="M268 194 l10 10 M278 194 l-10 10 M292 200 l9 9 M301 200 l-9 9" stroke="#1f3b4d" stroke-width="1.5"/>
<text x="285" y="258" font-size="12" text-anchor="middle" fill="#1f3b4d">前期</text>
</g>
<g>
<rect x="340" y="172" width="60" height="70" fill="#ffffff" stroke="#1f3b4d" stroke-width="1.5"/>
<line x1="370" y1="180" x2="370" y2="234" stroke="#cfdbe6"/>
<path d="M362 194 l8 8 M370 194 l-8 8 M362 214 l8 8 M370 214 l-8 8" stroke="#1f3b4d" stroke-width="1.5"/>
<text x="370" y="258" font-size="12" text-anchor="middle" fill="#1f3b4d">中期</text>
</g>
<g>
<rect x="198" y="262" width="80" height="70" fill="#ffffff" stroke="#1f3b4d" stroke-width="1.5"/>
<path d="M220 288 l-10 -10 M220 288 l-10 10 M256 288 l10 -10 M256 288 l10 10" stroke="#1f3b4d" stroke-width="1.5"/>
<text x="238" y="348" font-size="12" text-anchor="middle" fill="#1f3b4d">后期</text>
</g>
<g>
<rect x="294" y="262" width="80" height="70" fill="#ffffff" stroke="#1f3b4d" stroke-width="1.5"/>
<circle cx="316" cy="297" r="13" fill="#dceaf0" stroke="#5a6f7e"/>
<circle cx="352" cy="297" r="13" fill="#dceaf0" stroke="#5a6f7e"/>
<line x1="334" y1="286" x2="334" y2="308" stroke="#1f3b4d" stroke-width="1.5"/>
<text x="334" y="348" font-size="12" text-anchor="middle" fill="#1f3b4d">末期</text>
</g>`,
};

for (const lab of LABS) {
  const body = BODIES[lab.id]();
  const svg = frame(lab, body);
  fs.writeFileSync(path.join(ROOT, `${lab.id}.svg`), svg, 'utf8');
}

const manifest = {
  kind: 'bio',
  generated: '2026-12-14',
  items: LABS.map((lab) => {
    const gear = lab.gear.map((g) => GEAR[g]);
    const sources = gear.map((g) => `https://unpkg.com/lucide-static@latest/icons/${g.icon}.svg`);
    return {
      id: lab.id,
      file: `${lab.id}.svg`,
      title: lab.title,
      subject: 'SW',
      kind: 'lab',
      tags: lab.ch.split(' ').slice(1),
      shows: lab.see,
      source: 'Lucide static icons (ISC) + 基础图元自绘矢量示意',
      source_url: sources.join(' | '),
      license: 'ISC',
      attribution: `Lucide icons (ISC): ${gear.map((g) => g.icon).join(', ')}; 结构示意图为自绘，无第三方素材`,
      note: 'Servier Medical Art 官方站点本轮仅提供 PNG/PPTX 位图（见 assets/来源.md），按规格 v2 §2 未内嵌位图；细胞/组织/器官结构以基础图元示意。',
    };
  }),
};
fs.writeFileSync(path.join(ROOT, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');

console.log(`built ${LABS.length} svg + manifest.json`);
