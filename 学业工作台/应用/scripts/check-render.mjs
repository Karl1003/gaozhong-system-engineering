/* check-render.mjs — 首屏必须画 + 编号不上屏
   判据一：无 hash 打开 index.html，#view 必须有子节点（防 applyRoute 早退导致整页空白）。
   判据二：各主路径渲染出的可见文本里，不出现实体编号形态（卡片号/板块号/实验号/题号）。
   实体编号仍留在 data-* 与地址里作内部引用，这里只查屏幕上的字。 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const APP = process.cwd();
/* 不写死安装盘：从环境变量拼候选路径，换机器不至于因为盘符被判成退场路径 */
const EDGE_DIRS = [
  path.join(process.env['ProgramFiles(x86)'] || '', 'Microsoft/Edge/Application'),
  path.join(process.env.ProgramFiles || '', 'Microsoft/Edge/Application'),
  path.join(process.env.LOCALAPPDATA || '', 'Microsoft/Edge/Application')
];
const edge = EDGE_DIRS.map((d) => path.join(d, 'msedge.exe')).find((p) => p && fs.existsSync(p));
if (!edge) {
  console.log('check-render：FAIL 找不到 Edge，无法做渲染回归');
  process.exit(1);
}

const base = 'file:///' + path.join(APP, 'index.html').replace(/\\/g, '/');
const profileRoot = path.join(os.tmpdir(), 'wb-render-check');
const ID_RE = /(?<![A-Za-z0-9])(?:YW|SX|YY|WL|HX|SW|QJ|LG)-[A-Z0-9]{1,6}(?:-[A-Z0-9]{1,6})*(?![A-Za-z0-9])/g;
const ID_RES = [
  ID_RE,
  /(?<![A-Za-z0-9])(?:FE|SE|IC|R|I|TC|UI)-\d{1,3}(?![A-Za-z0-9])/g,
  /(?<![A-Za-z0-9])U-\d{1,2}(?![A-Za-z0-9])/g
];
const BAD_CLASS_RE = /class="(?:km-num|knx-node-i|rp-no|idx|build-arch-no)(?:\s|")/;
const CSS_BAD_RE = /\bcounter-(?:reset|increment)\s*:|\bcounter\s*\(|content\s*:\s*["'][^"']*\d+\s*\/[^"']*["']/;

const ROUTES = [
  { hash: '', name: '首屏' },
  { hash: '#progress', name: '学情' },
  { hash: '#knowledge', name: '解行相应', min: 1200, map: true },
  { hash: '#figures', name: '配图库', min: 300 },
  { hash: '#figures/YW', name: '配图·语文', min: 200 },
  { hash: '#subject/YW/recite', name: '语文必背', min: 600 },
  { hash: '#practice', name: '真实题库', min: 300 },
  { hash: '#methods', name: '方法' },
  { hash: '#status', name: '状态' },
  { hash: '#build', name: '法依程式' },
  { hash: '#toolbox', name: '巧传成范', min: 700 },
  { hash: '#labkit', name: '实验目录与交互台', min: 400 },
  { hash: '#map', name: '逻辑地图·学科', min: 300, svg: true, map: true },
  { hash: '#map/SX', name: '逻辑地图·册', min: 300, svg: true, map: true },
  { hash: '#map/SX/3', name: '逻辑地图·章', min: 300, svg: true, map: true },
  { hash: '#map/SX/3/2', name: '逻辑地图·节', min: 400, svg: true, map: true },
  { hash: '#subject/HX', name: '学科页' },
  { hash: '#topic', name: '专题总览' },
  { hash: '#subject/SX/topic', name: '数学专题', min: 300 },
  { hash: '#subject/SX/topics', name: '数学专题页', min: 300 },
  { hash: '#topic/SX-T-FX', name: '函数专题', min: 500 },
  { hash: '#subject/YW/exam', name: '考试·语文', min: 500 },
  { hash: '#subject/SX/exam', name: '考试·数学', min: 500 },
  { hash: '#subject/YY/exam', name: '考试·英语', min: 500 },
  { hash: '#subject/WL/exam', name: '考试·物理', min: 500 },
  { hash: '#subject/HX/exam', name: '考试·化学', min: 500 },
  { hash: '#subject/SW/exam', name: '考试·生物', min: 500 },
  { hash: '#subject/SX/deepen', name: '深化视图', figs: true },
  { hash: '#subject/HX/deepen', name: '化学深化', figs: true },
  { hash: '#subject/SX/model', name: '模型视图' },
  { hash: '#subject/HX/textbook', name: '教材目录' },
  { hash: '#board/HX-B01', name: '板块页' },
  { hash: '#card/HX-GN-001', name: '卡片页' },
  { hash: '#card/SX-GN-315', name: '四段卡', figs: true },
  { hash: '#lab/WL-01', name: '实验卡', figs: true },
  { hash: '#lab/HX-LAB-3.5b', name: '实验卡·同号图' , figs: true }
];

const EXAM_SCOPE_GATE = {
  '#subject/SX/exam': { need: ['必修一范围', '边界待核', '对应板块'], ban: ['圆锥曲线统一定义', '导数公式与求导法则', '常见概率分布对照表'] },
  '#subject/WL/exam': { need: ['必修一范围', '边界待核', '对应板块'], ban: ['圆周运动模型对照表', '电学实验电路选择表', '电磁感应三大定则对照表'] },
  '#subject/HX/exam': { need: ['必修一范围', '边界待核', '对应板块'], ban: ['官能团性质与反应条件表', '电化学装置对照表', '工业流程题', '原理综合题', '有机推断题'] },
  '#subject/SW/exam': { need: ['必修一范围', '边界待核', '对应板块'], ban: ['遗传规律与分离比表', '激素功能与调节对照表', '免疫细胞功能表', '生态系统成分与功能表', '遗传推断与概率计算题', '图表信息题'] }
};

let dumpSeq = 0;
function dump(hash) {
  const profile = path.join(profileRoot, 'p' + process.pid + '-' + (dumpSeq++));
  for (let attempt = 0; attempt < 3; attempt++) {
    const outFile = path.join(profile, 'dom.html');
    try {
      fs.mkdirSync(profile, { recursive: true });
      const fd = fs.openSync(outFile, 'w');
      let status = 1;
      try {
        const r = spawnSync(edge, [
          '--headless=new', '--disable-gpu', '--no-first-run',
          '--user-data-dir=' + profile, '--virtual-time-budget=6000', '--dump-dom',
          base + hash
        ], { stdio: ['ignore', fd, 'ignore'] });
        status = r.status;
      } finally {
        fs.closeSync(fd);
      }
      if (status === 0 && fs.statSync(outFile).size > 0) return fs.readFileSync(outFile, 'utf8');
    } finally {
      try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3 }); } catch (err) { void err; }
    }
  }
  return '';
}

function visibleText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ');
}

const fails = [];
const rows = [];
const cssBad = [];
const styleDir = path.join(APP, 'styles');
for (const f of fs.readdirSync(styleDir).filter((x) => x.endsWith('.css')).sort()) {
  const css = fs.readFileSync(path.join(styleDir, f), 'utf8');
  if (CSS_BAD_RE.test(css)) cssBad.push(f);
}
if (cssBad.length) fails.push('CSS 仍有可见编号规则：' + [...new Set(cssBad)].join(' '));
for (const route of ROUTES) {
  const dom = dump(route.hash);
  const main = dom.match(/<main id="view"[^>]*>([\s\S]*?)<\/main>/);
  if (!main) { fails.push(`${route.name} 没有 #view 容器`); continue; }
  const inner = main[1].replace(/\s+/g, ' ').trim();
  const emptyView = !inner || /^<\/?(section|div)[^>]*>\s*$/.test(inner);
  if (emptyView) fails.push(`${route.name}（${route.hash || '无 hash'}）的 #view 是空的`);
  const text = visibleText(dom);
  if (route.hash && text.includes('这个地址没有对应页面')) fails.push(`${route.name}（${route.hash}）落到了「找不到」页`);
  const ids = [];
  for (const re of ID_RES) {
    re.lastIndex = 0;
    for (const m of text.match(re) || []) if (!ids.includes(m)) ids.push(m);
  }
  if (ids.length) fails.push(`${route.name}（${route.hash}）可见文本里有编号：${ids.slice(0, 6).join(' ')}`);
  const badClass = inner.match(BAD_CLASS_RE);
  if (badClass) fails.push(`${route.name}（${route.hash}）仍有编号类 DOM：${badClass[0]}`);
  if (route.hash === '#practice' && (!/真实题库/.test(text) || !/高考/.test(text) || !/方法例题/.test(text) || !/人教B版/.test(text))) fails.push('真实题库页没有渲染真实题源与练习工作区（含人教B版来源）');
  if (route.hash === '#practice' && /quiz-quarantined|自产题库已整体隔离/.test(text)) fails.push('真实题库页仍显示旧隔离占位文案');
  if ((route.hash === '' || route.hash === '#progress' || route.hash === '#knowledge') && /(开一组练习|练 5 题|开始一组|清错题)/.test(text)) fails.push(`${route.name}（${route.hash || '无 hash'}）仍出现练习入口文案`);
  if (route.hash === '#knowledge' && /课本线|思想方法线|专题线/.test(text)) fails.push('解行相应仍出现并列分线文案');
  if (route.hash === '#progress' && (!/台账周报/.test(text) || !/导入周报 JSON/.test(text) || !/sz-assets-study-report-v1/.test(text) || !/导出离线报告/.test(text))) fails.push('学情页缺少台账周报面板、导入入口或离线报告入口');
  if (route.hash === '#subject/SX/topics' && !/data-subject-topics[\s\S]*topic-inline-card/.test(inner)) fails.push('学科页本科专题内嵌块没有渲染专题卡');
  if (route.hash === '#subject/HX' && (/data-action="subject-scope"/.test(inner) || !/class="card sd-start\b/.test(inner) || !/data-action="ls-start-sec"/.test(inner))) fails.push('学科页目录残留重复「只看必修一」筛选或缺当前起点卡');
  if (route.hash === '#subject/YW/exam' && (!/册次/.test(text) || !/教材同步/.test(text) || !/目录框架/.test(text))) fails.push('语文考试页缺少必背册次、教材同步或书目录框架分组');
  if (EXAM_SCOPE_GATE[route.hash]) {
    for (const k of EXAM_SCOPE_GATE[route.hash].need) if (!text.includes(k)) fails.push(`${route.name}（${route.hash}）考试分栏缺范围闸门标识：${k}`);
    for (const k of EXAM_SCOPE_GATE[route.hash].ban) if (text.includes(k)) fails.push(`${route.name}（${route.hash}）考试分栏出现越界资料：${k}`);
  }
  if (route.hash === '#build' && ['三位一体内部架构', '工程方法库', '系统总体', '系统是什么', '系统主体', '总系统集成', '集成维度', '双向桥', '端到端闭环', '失联反模式', '整体性检验', '法依程式', '一级要素', '要素关系', '系统要素', '运行回路', '负反馈', '涌现性质', '权衡', '系统工程概念落点', '一次运行', '失败路径', '层内闸门', '区内铁律'].some((k) => !text.includes(k))) fails.push('法依程式页缺少系统总体、总系统集成、三台子系统要素关系或工程方法库面板');
  if (route.hash === '#subject/YW/recite' && (!/静女/.test(text) || !/涉江采芙蓉/.test(text) || !/虞美人/.test(text) || !/鹊桥仙/.test(text) || !/师说/.test(text) || !/赤壁赋/.test(text))) fails.push('语文必背页缺少新增必背卡或补全篇目');

  /* 判据三：图位必须真有图——每个 data-fig-slot 里都要有 data-fig-img 且 src 指向存在的文件 */
  const slots = [...dom.matchAll(/<figure[^>]*data-fig-slot[^>]*>([\s\S]*?)<\/figure>/g)].map((m) => m[1]);
  let figOk = 0;
  for (const slot of slots) {
    const src = (slot.match(/<img[^>]*data-fig-img[^>]*src="([^"]+)"/) || [])[1];
    if (!src) { fails.push(`${route.name}（${route.hash}）有图位但 img 没有 src`); continue; }
    const file = path.join(APP, decodeURIComponent(src).replace(/^\.?\//, ''));
    if (!fs.existsSync(file)) { fails.push(`${route.name}（${route.hash}）图位 src 指向的文件不存在：${src}`); continue; }
    figOk++;
  }
  if (route.figs && !slots.length) fails.push(`${route.name}（${route.hash}）应有配图位，实际 0 个`);
  /* 判据五：逻辑地图只用文字节点与连线，不放图片；解行相应结构图必须在配图之前 */
  if (route.map) {
    const maps = [...inner.matchAll(/<svg[^>]*class="[^"]*map-svg[^"]*"[^>]*>([\s\S]*?)<\/svg>/g)];
    if (!maps.length) fails.push(`${route.name}（${route.hash}）没有逻辑地图结构图`);
    for (const m of maps) if (/<(?:image|img|foreignObject)\b/i.test(m[1])) fails.push(`${route.name}（${route.hash}）逻辑地图中出现了图片元素`);
    if (route.hash === '#knowledge') {
      const mapAt = inner.indexOf('data-kn-map');
      const figAt = inner.indexOf('data-fig-slot');
      if (mapAt < 0) fails.push('解行相应缺少本节结构图容器 data-kn-map');
      else if (figAt >= 0 && figAt < mapAt) fails.push('解行相应配图排在结构图前，图片盖住了逻辑地图');
    }
  }
  /* 判据四：一屏要装得下的页，文本量必须真到位（防「改完就算」空壳） */
  if (route.min && text.length < route.min) fails.push(`${route.name}（${route.hash}）文本只有 ${text.length} 字，低于判据 ${route.min}`);
  if (route.svg && !/<svg[\s>]/.test(inner)) fails.push(`${route.name}（${route.hash}）图页没有 <svg>，图没画出来`);
  rows.push(`${route.name.padEnd(6, ' ')} ${String((route.hash || '(无 hash)')).padEnd(18, ' ')} 文本 ${String(text.length).padStart(6)} 字  #view ${inner ? '有内容' : '空'}${route.figs ? `  图位 ${figOk}/${slots.length}` : ''}${route.min ? `  下限 ${route.min}` : ''}`);
}

for (const row of rows) console.log(' ' + row);
if (fails.length) {
  console.log(`check-render：FAIL ${fails.length}`);
  for (const f of fails) console.log(' - ' + f);
  process.exit(1);
}
console.log(`check-render：PASS（${ROUTES.length} 条路径：首屏有内容，可见文本与 CSS 均为 0 编号）`);