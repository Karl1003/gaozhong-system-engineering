// 器材图标生成器（唯一真源：图标 path 与分组都在本文件，改图改这里再跑）
// 用法: node _build.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const OUT = DIR;

const HEAD = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">';

// 已有图标：直接从磁盘读回 path，避免二次抄写
const existing = {};
for (const f of readdirSync(OUT).filter(f => f.endsWith('.svg'))) {
  const id = f.replace(/\.svg$/, '');
  const svg = readFileSync(path.join(OUT, f), 'utf8');
  const m = svg.match(/<path d="([^"]+)"/);
  if (m) existing[id] = m[1];
}

// 扩充定义：只写新增项（name + path）；已在磁盘的不必重写
const ADD = {
  'combustion-spoon': { name: '燃烧匙', body: 'M10 50 L28 36 M28 36 Q30 28 39 30 Q47 32 45 39 Q43 46 34 45' },
  'long-neck-funnel': { name: '长颈漏斗', body: 'M22 10 L26 16 M42 10 L38 16 M22 10 H42 M26 16 H38 M32 16 V46 M27 50 L37 46' },
  'conical-flask': { name: '锥形瓶', body: 'M28 12 V22 M36 12 V22 M25 12 H39 M28 22 L18 52 H46 L36 22' },
  'flat-bottom-flask': { name: '平底烧瓶', body: 'M28 10 V20 M36 10 V20 M25 10 H39 M28 20 L20 32 Q20 50 32 50 Q44 50 44 32 L36 20' },
  'distillation-flask': { name: '蒸馏烧瓶', body: 'M28 12 V26 M36 12 V26 M25 12 H39 M32 40 m-14 0 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0 M38 30 L50 21' },
  'three-neck-flask': { name: '三口烧瓶', body: 'M29 27 V14 M35 27 V14 M26 14 H31 M33 14 H38 M29 27 L21 19 M35 27 L43 19 M32 40 m-14 0 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0' },
  'liebig-condenser': { name: '直形冷凝管', body: 'M20 16 H44 V48 H20 Z M32 16 V48 M18 26 H20 M18 38 H20 M44 26 H46 M44 38 H46' },
  'spherical-condenser': { name: '球形冷凝管', body: 'M20 12 H44 V52 H20 Z M32 22 m-5 0 a5 6 0 1 0 10 0 a5 6 0 1 0 -10 0 M32 38 m-5 0 a5 6 0 1 0 10 0 a5 6 0 1 0 -10 0' },
  'distillation-head': { name: '蒸馏头', body: 'M27 10 V42 M37 10 V42 M24 10 H40 M32 24 L46 16' },
  'receiver-adapter': { name: '牛角管', body: 'M28 12 H36 M28 12 V28 Q28 42 40 42 H50' },
  'acid-burette': { name: '酸式滴定管', body: 'M28 10 V34 M36 10 V34 M25 10 H39 M32 34 V38 M23 38 H41 M32 38 V50 M29 54 L32 50 L35 54 M27 20 H31 M27 27 H31' },
  'base-burette': { name: '碱式滴定管', body: 'M28 10 V34 M36 10 V34 M25 10 H39 M32 34 V36 M32 40 m-3.5 0 a3.5 4 0 1 0 7 0 a3.5 4 0 1 0 -7 0 M32 44 V50 M29 54 L32 50 L35 54 M27 20 H31 M27 27 H31' },
  'pipette': { name: '移液管', body: 'M30 14 V40 M34 14 V40 M30 14 Q32 9 34 14 M32 40 V46 M32 46 L29 54 M32 46 L35 54 M37 24 H41 M37 31 H41' },
  'watch-glass': { name: '表面皿', body: 'M13 30 Q32 47 51 30 M11 30 H53' },
  'u-tube': { name: 'U形管', body: 'M22 12 V38 Q22 50 32 50 Q42 50 42 38 V12 M18 12 H26 M38 12 H46' },
  'squeeze-bottle': { name: '洗瓶', body: 'M24 24 H40 V52 H24 Z M22 20 H42 V24 H22 Z M32 20 V12 Q32 8 38 8 H46' },
  'mortar': { name: '研钵', body: 'M16 26 H40 Q40 44 28 44 Q16 44 16 26 Z M22 21 L35 8' },
  'test-tube-brush': { name: '试管刷', body: 'M32 54 V16 M23 44 H41 M23 37 H41 M23 30 H41' },
  'rubber-stopper': { name: '橡皮塞', body: 'M22 24 H42 L38 40 H26 Z M25 31 H39' },
  'iron-ring': { name: '铁圈', body: 'M32 36 m-12 0 a12 5 0 1 0 24 0 a12 5 0 1 0 -24 0 M20 36 H12' },
  'wide-mouth-bottle': { name: '广口瓶', body: 'M22 22 H42 V52 H22 Z M20 16 H44 V22 H20 Z' },
  'narrow-mouth-bottle': { name: '细口瓶', body: 'M27 14 H37 V22 M22 22 H42 V52 H22 Z M22 33 H42' },
  'dropping-bottle': { name: '滴瓶', body: 'M23 24 H41 V52 H23 Z M26 18 H38 V24 H26 Z M32 8 V18 M28 8 H36' },
  'weight': { name: '砝码', body: 'M26 44 H38 V32 H26 Z M28 32 V26 Q32 19 36 26 V32 M28 38 H36' },
  'goggles': { name: '护目镜', body: 'M14 28 Q32 22 50 28 M14 28 V36 Q14 42 20 42 Q26 42 26 36 V31 M50 28 V36 Q50 42 44 42 Q38 42 38 36 V31' },
  'desiccator': { name: '干燥器', body: 'M16 30 H48 V48 H16 Z M20 30 Q20 16 32 16 Q44 16 44 30' },
  'kipp-generator': { name: '启普发生器', body: 'M26 18 H38 V14 M22 18 H42 V32 H22 Z M22 32 Q22 52 32 52 Q42 52 42 32 M26 34 H38 M26 42 H38' },
  'buchner-funnel': { name: '布氏漏斗', body: 'M16 20 H48 L40 34 H24 Z M32 34 V50 M26 50 H38' },
  'suction-flask': { name: '抽滤瓶', body: 'M28 18 V26 M36 18 V26 M25 18 H39 M28 26 L20 38 Q20 52 32 52 Q44 52 44 38 L36 26 M44 40 H52' },
  'hot-plate': { name: '加热电炉', body: 'M12 40 H52 V52 H12 Z M20 40 V35 H44 V40 M45 47 m-2.5 0 a2.5 2.5 0 1 0 5 0 a2.5 2.5 0 1 0 -5 0' },
  'hard-glass-tube': { name: '硬质玻璃管', body: 'M10 24 H54 V34 H10 Z M32 57 L26 45 H38 Z' }
};

// 标准画法（唯一源）：器材图标.json 与本册卡片里“要画成什么样”都从这里出
const DRAW = {
  'alcohol-lamp': '下宽上收的灯体、短颈、带灯芯与火焰',
  'tripod': '上口一个圆环、下接三条外撇的腿',
  'wire-gauze': '正方形网面，横竖各一道中线表示网格',
  'pipe-clay-triangle': '一个正三角形',
  'crucible': '上口略宽的浅杯，上沿一条横线表示盖',
  'crucible-tongs': '两条自支点张开的长臂，前端为向外弯的钳口',
  'evaporating-dish': '浅口圆皿，口沿外撇、下为圆弧底',
  'hot-plate': '方形机箱，上面一个低矮加热盘，右下一个小旋钮',
  'combustion-spoon': '一根斜柄，前端一个向上开口的浅勺',
  'beaker': '上口略宽、杯口带小嘴、杯身三道刻度的圆底柱形杯',
  'test-tube': '上口平齐、下底圆弧的细长管，管身一道刻度线',
  'hard-glass-tube': '横放的长圆筒、两端平口，下侧一团火焰',
  'round-flask': '圆球形瓶体、上接竖直细颈',
  'flat-bottom-flask': '细颈、圆肩、直筒平底',
  'conical-flask': '细颈、下接梯形瓶身、平底',
  'distillation-flask': '圆底瓶身、上接细颈，颈部斜出一根支管',
  'three-neck-flask': '圆底瓶身，中间一个竖口、两侧各一个斜口',
  'u-tube': '两根竖管下端以圆弧相连，两端口平齐',
  'gas-jar': '直筒瓶身、平底，上口盖一片玻璃片',
  'reagent-bottle': '方形瓶身、短颈带塞、瓶身中部一道标签线',
  'wide-mouth-bottle': '直筒粗口瓶身，上口一个短颈加塞',
  'narrow-mouth-bottle': '细颈、方肩直筒瓶身，瓶身中部一道标签线',
  'dropping-bottle': '细口瓶身，瓶塞上连一根滴管',
  'watch-glass': '一段浅弧加一条水平口沿，表示碟形',
  'graduated-cylinder': '细长直筒、底部带底座，筒身三道刻度',
  'volumetric-flask': '细颈带塞、颈部一道刻度线、下接梨形瓶身',
  'acid-burette': '细长管、中部一个横向旋塞、下接尖嘴，管身两道刻度',
  'base-burette': '细长管、中部一个橡皮球（小圆）、下接尖嘴，管身两道刻度',
  'pipette': '细长管、上端一个吸球、下端收成尖嘴，管身两道刻度',
  'dropper': '上端胶头、下接细长玻璃管、末端收细',
  'thermometer': '细长管、下端球形液泡、管侧三道刻度',
  'balance': '中央立柱加横梁、两端各挂托盘、立柱上一个指针',
  'weight': '方形砝码块，顶部一个提环',
  'ph-paper': '长方形纸片、竖向等分为若干小格',
  'funnel': '宽口锥形斗、下接细长直颈、颈端斜切',
  'separating-funnel': '上为带塞短颈、中部倒锥形斗体、下接带旋塞的细管',
  'long-neck-funnel': '上口一个小喇叭、下接细长直颈、颈端斜切',
  'wash-bottle': '长筒瓶身、瓶口双孔塞、一长一短两根导管插入、瓶内一道液面线',
  'squeeze-bottle': '瓶身加瓶盖、盖上一根弯管向上伸出',
  'drying-tube': '中部一个球形鼓包、两端各接一段短直管',
  'buchner-funnel': '宽口漏斗、下接一段短直管（瓷质抽滤用）',
  'suction-flask': '细颈、圆肩瓶身、瓶侧一根支管',
  'desiccator': '方形底座、上面一个穹形盖',
  'trough': '敞口方槽、槽内一道波浪线表示水面',
  'filter-paper': '一个正圆',
  'delivery-tube': '先竖后横的折弯玻璃管',
  'liebig-condenser': '竖置外管、内部一根贯通直管、上下各一个侧嘴',
  'spherical-condenser': '竖置外管、内部两处球形鼓包、上下各一个侧嘴',
  'distillation-head': '一根竖管，侧上方斜出一根支管',
  'receiver-adapter': '先竖后弯的接管，末端平口',
  'iron-stand': '底板加竖直铁杆、杆上伸出横臂、横臂末端一个铁圈',
  'iron-ring': '一个扁圆环，侧面一根短杆',
  'test-tube-clamp': '一根斜柄、前端张开的两片钳口',
  'test-tube-rack': '横板加两根立柱、板上几个插孔',
  'tweezers': '两条从同一端张开的直臂、前端并拢',
  'spatula': '细长柄、前端一个浅勺',
  'glass-rod': '斜置细长直棒、两端圆头',
  'glass-plate': '平行四边形薄片、表面一道反光短线',
  'rubber-stopper': '上宽下窄的梯形块、中部一道槽线',
  'mortar': '碗形钵体、一支斜置的杵',
  'test-tube-brush': '一根直柄，下端三圈横向刷毛',
  'spot-plate': '长方形板面、板内一横排圆形凹穴',
  'sandpaper': '长方形纸片、表面几道短斜线表示磨粒',
  'matches': '一根竖直短棒、顶端一团火焰',
  'knife': '斜置的四边形刀身加一小段刀柄',
  'goggles': '一条弧形镜框，下方两个带圆角的镜片',
  'cobalt-glass': '一个圆片、表面几道斜短线表示滤光',
  'wire-loop': '一根斜柄、顶端弯成小圆环',
  'laser-pen': '长方形笔身、右端射出三条发散细线',
  'graphite-electrode': '两根竖直平行棒、上端各留引线',
  'power-source': '长方形电池盒、内部长短交替的电池符号、两侧引出接线',
  'wire': '一条折线、两端各一个小圆点',
  'bulb': '上部圆形灯泡、下部带螺纹灯座',
  'kipp-generator': '上部一个球形漏斗、中部一个带活塞的葫芦形瓶体、下部一个半球底'
};

// 分组：装配视图按功能段挑器材时用
const GROUPS = {
  '加热': ['alcohol-lamp', 'tripod', 'wire-gauze', 'pipe-clay-triangle', 'crucible', 'crucible-tongs', 'evaporating-dish', 'hot-plate', 'combustion-spoon'],
  '容器': ['beaker', 'test-tube', 'hard-glass-tube', 'round-flask', 'flat-bottom-flask', 'conical-flask', 'distillation-flask', 'three-neck-flask', 'u-tube', 'gas-jar', 'reagent-bottle', 'wide-mouth-bottle', 'narrow-mouth-bottle', 'dropping-bottle', 'watch-glass'],
  '量取与称量': ['graduated-cylinder', 'volumetric-flask', 'acid-burette', 'base-burette', 'pipette', 'dropper', 'thermometer', 'balance', 'weight', 'ph-paper'],
  '分离与净化': ['funnel', 'separating-funnel', 'long-neck-funnel', 'wash-bottle', 'squeeze-bottle', 'drying-tube', 'buchner-funnel', 'suction-flask', 'desiccator', 'trough', 'filter-paper', 'delivery-tube'],
  '冷凝与蒸馏': ['liebig-condenser', 'spherical-condenser', 'distillation-head', 'receiver-adapter'],
  '夹持与辅助': ['iron-stand', 'iron-ring', 'test-tube-clamp', 'test-tube-rack', 'tweezers', 'spatula', 'glass-rod', 'glass-plate', 'rubber-stopper', 'mortar', 'test-tube-brush', 'spot-plate', 'sandpaper', 'matches', 'knife', 'goggles', 'cobalt-glass', 'wire-loop', 'laser-pen'],
  '电学与气体装置': ['graphite-electrode', 'power-source', 'wire', 'bulb', 'kipp-generator']
};

// 名称沿用已有清单，新项取 ADD
const nameOf = {};
if (readFileSync(path.join(OUT, '_icons.json'), 'utf8')) {
  for (const it of JSON.parse(readFileSync(path.join(OUT, '_icons.json'), 'utf8'))) nameOf[it.id] = it.name;
}
for (const [id, v] of Object.entries(ADD)) nameOf[id] = v.name;

const idToGroup = {};
for (const [g, ids] of Object.entries(GROUPS)) for (const id of ids) {
  if (idToGroup[id]) throw new Error(`图标 ${id} 分了两组`);
  idToGroup[id] = g;
}

// ADD 里的项以本文件为准，每次重写；其余沿用磁盘 path
for (const [id, v] of Object.entries(ADD)) {
  writeFileSync(path.join(OUT, id + '.svg'), HEAD + '<path d="' + v.body + '"/></svg>\n', 'utf8');
  existing[id] = v.body;
}

const all = Object.keys(existing).sort();
const noGroup = all.filter(id => !idToGroup[id]);
const ghost = Object.keys(idToGroup).filter(id => !existing[id]);
const noDraw = all.filter(id => !DRAW[id]);
if (noGroup.length) throw new Error('未分组的图标: ' + noGroup.join(', '));
if (ghost.length) throw new Error('分组里有不存在的图标: ' + ghost.join(', '));
if (noDraw.length) throw new Error('缺画法要点: ' + noDraw.join(', '));

const index = all.map(id => ({ id, name: nameOf[id], group: idToGroup[id], draw: DRAW[id] }));
writeFileSync(path.join(OUT, '_icons.json'), JSON.stringify(index, null, 1), 'utf8');

// 预览页：按组分区
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
let html = "<!doctype html><meta charset='utf-8'><title>器材图标库</title><body style='font-family:system-ui;background:#f5f7fa;padding:16px;color:#334'>";
html += `<h1 style='font-size:16px;margin:0 0 4px'>器材图标库 ${all.length} 枚</h1>`;
html += "<p style='font-size:12px;color:#667;margin:0 0 16px'>统一规格：64×64、单条 path、无文字、无品牌；同一器材全库只有一种画法。</p>";
for (const [g, ids] of Object.entries(GROUPS)) {
  html += `<h2 style='font-size:13px;margin:18px 0 8px;color:#445'>${g} · ${ids.length}</h2><div style='display:flex;flex-wrap:wrap;gap:12px'>`;
  for (const id of ids) {
    const svg = readFileSync(path.join(OUT, id + '.svg'), 'utf8');
    html += `<figure style='margin:0;width:96px;text-align:center'><div style='border:1px solid #d8dee9;border-radius:8px;padding:8px;background:#fff'>${svg}</div><figcaption style='font-size:12px;margin-top:4px'>${esc(nameOf[id])}</figcaption><div style='font-size:10px;color:#889'>${id}</div></figure>`;
  }
  html += '</div>';
}
html += '</body>';
writeFileSync(path.join(OUT, '预览图标.html'), html, 'utf8');

const byGroup = {};
for (const it of index) byGroup[it.group] = (byGroup[it.group] || 0) + 1;
console.log('TOTAL ' + all.length);
console.log(Object.entries(byGroup).map(([g, n]) => g + '=' + n).join('  '));
console.log('新增写入: ' + Object.keys(ADD).filter(id => !readdirSync(OUT).includes(id + '.svg.bak')).length + ' 项定义（已存在的不覆盖）');




