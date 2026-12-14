import fs from 'node:fs';
import path from 'node:path';

const ICON_DIR = path.join(process.cwd(), 'icons');
fs.mkdirSync(ICON_DIR, { recursive: true });

// gearKey -> label, source, lucide name (when source=lucide), note
const registry = {
  /* ---- 物理 WL ---- */
  ticker:   { label: '打点计时器', source: 'lucide', lucide: 'timer', note: '近似件：打点计时器以 timer 线性图标示意' },
  ruler:    { label: '刻度尺',     source: 'lucide', lucide: 'ruler' },
  stand:    { label: '铁架台',     source: 'builtin', note: '近似件：自绘竖杆底座夹具' },
  cart:     { label: '小车',       source: 'lucide', lucide: 'box', note: '近似件：小车以 box 图标加自绘滚轮示意' },
  spring:   { label: '弹簧',       source: 'builtin', note: '近似件：自绘锯齿弹簧' },
  block:    { label: '木块',       source: 'lucide', lucide: 'box' },
  board:    { label: '木板',       source: 'lucide', lucide: 'rectangle-horizontal', note: '近似件：木板以横矩形示意' },
  track:    { label: '轨道',       source: 'builtin', note: '近似件：自绘带导轨木板' },
  weights:  { label: '砝码',       source: 'lucide', lucide: 'weight' },
  /* ---- 化学 HX ---- */
  烧杯:       { label: '烧杯',     source: 'lucide', lucide: 'beaker' },
  小烧杯:     { label: '小烧杯',   source: 'lucide', lucide: 'beaker' },
  酒精灯:     { label: '酒精灯',   source: 'builtin', note: '近似件：自绘灯身加 flame 火苗' },
  三脚架:     { label: '三脚架',   source: 'builtin', note: '近似件：自绘三腿环架' },
  陶土网:     { label: '陶土网',   source: 'builtin', note: '近似件：自绘网状圆片' },
  胶头滴管:   { label: '胶头滴管', source: 'lucide', lucide: 'pipette' },
  激光笔:     { label: '激光笔',   source: 'lucide', lucide: 'flashlight', note: '近似件：激光笔以 flashlight 示意' },
  石墨电极:   { label: '石墨电极', source: 'builtin', note: '近似件：自绘电极棒' },
  电源:       { label: '电源',     source: 'lucide', lucide: 'battery' },
  小灯泡:     { label: '小灯泡',   source: 'lucide', lucide: 'lightbulb' },
  导线:       { label: '导线',     source: 'builtin', note: '近似件：自绘导线折线' },
  药匙:       { label: '药匙',     source: 'builtin', note: '近似件：自绘匙柄匙碗' },
  试管:       { label: '试管',     source: 'lucide', lucide: 'test-tube' },
  镊子:       { label: '镊子',     source: 'builtin', note: '近似件：自绘两臂镊子' },
  滤纸:       { label: '滤纸',     source: 'builtin', note: '近似件：自绘矩形滤纸' },
  小刀:       { label: '小刀',     source: 'lucide', lucide: 'slice', note: '近似件：小刀以 slice 图标示意' },
  玻璃片:     { label: '玻璃片',   source: 'builtin', note: '近似件：自绘薄片' },
  试剂瓶:     { label: '试剂瓶',   source: 'lucide', lucide: 'pill-bottle', note: '近似件：试剂瓶以 pill-bottle 示意' },
  坩埚:       { label: '坩埚',     source: 'builtin', note: '近似件：自绘坩埚' },
  泥三角:     { label: '泥三角',   source: 'builtin', note: '近似件：自绘三角支架' },
  坩埚钳:     { label: '坩埚钳',   source: 'builtin', note: '近似件：自绘长柄钳' },
  火柴:       { label: '火柴',     source: 'lucide', lucide: 'flame' },
  pH试纸:    { label: 'pH 试纸',  source: 'builtin', note: '近似件：自绘试纸色块条' },
  温度计:     { label: '温度计',   source: 'lucide', lucide: 'thermometer' },
  试管夹:     { label: '试管夹',   source: 'builtin', note: '近似件：自绘夹持器' },
  铁架台:     { label: '铁架台',   source: 'builtin', note: '近似件：自绘竖杆底座夹具' },
  导管:       { label: '导管',     source: 'builtin', note: '近似件：自绘导气管' },
  铂丝:       { label: '铂丝',     source: 'builtin', note: '近似件：自绘丝环' },
  蓝色钴玻璃: { label: '蓝色钴玻璃', source: 'builtin', note: '近似件：自绘蓝片' },
  集气瓶:     { label: '集气瓶',   source: 'builtin', note: '近似件：自绘广口瓶' },
  量筒:       { label: '量筒',     source: 'builtin', note: '近似件：自绘带刻度量筒' },
  玻璃棒:     { label: '玻璃棒',   source: 'builtin', note: '近似件：自绘搅拌棒' },
  容量瓶:     { label: '容量瓶',   source: 'builtin', note: '近似件：flask-round 瓶身加细长颈微调' },
  天平:       { label: '天平',     source: 'lucide', lucide: 'scale' },
  砂纸:       { label: '砂纸',     source: 'builtin', note: '近似件：自绘粗糙片' },
  水槽:       { label: '水槽',     source: 'builtin', note: '近似件：自绘槽体' },
  点滴板:     { label: '点滴板',   source: 'builtin', note: '近似件：自绘多孔板' },
  试管架:     { label: '试管架',   source: 'builtin', note: '近似件：自绘架体' },
};

const lucideNames = [...new Set(Object.values(registry).filter(r => r.source === 'lucide').map(r => r.lucide))];
const saved = {};
for (const name of lucideNames) {
  const url = `https://unpkg.com/lucide-static@latest/icons/${name}.svg`;
  const r = await fetch(url);
  if (!r.ok) { console.error('FAIL', name, r.status); process.exit(1); }
  const body = await r.text();
  fs.writeFileSync(path.join(ICON_DIR, `${name}.svg`), body);
  saved[name] = url;
}

fs.writeFileSync(path.join(process.cwd(), 'registry.json'), JSON.stringify({ lucide: saved, registry }, null, 1));
console.log('lucide saved:', lucideNames.length);
console.log(JSON.stringify(lucideNames));
