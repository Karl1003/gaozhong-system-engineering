#!/usr/bin/env node
/* workbench-usability · 实用性/人性化静态契约检查（无依赖） */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = resolve(fileURLToPath(new URL('../../../../学业工作台/应用', import.meta.url)));
const files = {
  board: join(APP, 'src', 'modules', 'board.js'),
  actions: join(APP, 'src', 'actions.js'),
  app: join(APP, 'src', 'app.js'),
  css: join(APP, 'styles', 'module-board.css'),
  readCss: join(APP, 'styles', 'read.css'),
  glossary: join(APP, 'src', 'glossary.js'),
  explain: join(APP, 'src', 'explain.js'),
  today: join(APP, 'src', 'modules', 'today.js'),
  card: join(APP, 'src', 'modules', 'card.js'),
  progress: join(APP, 'src', 'modules', 'progress.js'),
  knowledge: join(APP, 'src', 'modules', 'knowledge.js'),
  toolbox: join(APP, 'src', 'modules', 'toolbox.js'),
  funcCatalog: join(APP, 'src', 'func-catalog.js'),
  exportUi: join(APP, 'src', 'modules', 'export-ui.js'),
  assistant: join(APP, 'src', 'assistant.js'),
  deviceInput: join(APP, 'src', 'device-input.js'),
  html: join(APP, 'index.html'),
  dashLayout: join(APP, 'src', 'dash-layout.js'),
  toolBridge: join(APP, 'src', 'modules', 'tool-bridge.js'),
  labApp: join(APP, 'zones', 'lab', 'lab-app.js'),
  labPortal: join(APP, 'zones', 'lab', '演示总台.html'),
  panelCss: join(APP, 'styles', 'panel-layout.css'),
  readabilityCss: join(APP, 'styles', 'readability.css'),
  skill: resolve(fileURLToPath(new URL('../SKILL.md', import.meta.url)))
};
const errors = [];
const read = p => existsSync(p) ? readFileSync(p, 'utf8') : '';
for (const [name, p] of Object.entries(files)) {
  if (!existsSync(p)) errors.push(`缺文件 ${name}: ${p}`);
}
if (!errors.length) {
  const board = read(files.board);
  const actions = read(files.actions);
  const app = read(files.app);
  const css = read(files.css);
  const hooks = [
    'data-board-page', 'data-board-search', 'data-board-filter', 'data-board-clear',
    'data-board-showing', 'data-board-empty', 'data-action="board-start"',
    'data-action="board-add-task"', 'data-action="open-card-page"', 'aria-label',
    'type="button"', 'removeEventListener'
  ];
  hooks.forEach(h => { if (!board.includes(h)) errors.push(`board.js 缺少体验钩子 ${h}`); });
  if (/MAX_CARDS|\.slice\(\s*0\s*,\s*\d+\s*\)/.test(board)) errors.push('board.js 不得截断本板块知识卡列表');
  if (board.includes('document.')) errors.push('board.js 不得直接访问 document');
  const badBtn = board.match(/<button\b(?![^>]*\btype="button")/g) || [];
  if (badBtn.length) errors.push(`board.js 有 ${badBtn.length} 个 button 缺 type="button"`);
  ['board-start', 'board-add-task'].forEach(a => {
    if (!actions.includes(`action === '${a}'`)) errors.push(`actions.js 未接 ${a}`);
  });
  if (!app.includes('linkedTask') || !app.includes('review: state.review')) errors.push('app.js 未向板块页提供复习/今日任务上下文');
  if (!app.includes('建议起点')) errors.push('右栏板块上下文缺少「建议起点」');
  const readCss = read(files.readCss);
  const glossary = read(files.glossary);
  const exportUi = read(files.exportUi);
  const assistant = read(files.assistant);
  const deviceInput = read(files.deviceInput);
  const html = read(files.html);
  ['.bd-card-title', '.bd-search-input', ':focus-visible', '[hidden]{display:none', 'min-width:0'].forEach(sel => {
    if (!css.includes(sel)) errors.push(`module-board.css 缺少体验样式 ${sel}`);
  });
  ['#wbGlossPop.glp', 'glp[hidden]', 'glp-def', ':focus-visible'].forEach(sel => {
    if (!readCss.includes(sel)) errors.push(`read.css 缺知识卡便签样式 ${sel}`);
  });
  ['#wbGlossPop', 'data-glp-open', 'data-glp-take', 'data-glp-close', 'handleContext', 'caretRangeFromPoint', 'CONTENT_SEL', 'pointerdown', 'Escape'].forEach(h => {
    if (!glossary.includes(h)) errors.push(`glossary.js 缺术语便签钩子 ${h}`);
  });
  if (!/esc\(/.test(glossary)) errors.push('glossary.js 必须转义输出');
  if (!/replace\(\/\^#\\\/\?\/, ''\)/.test(exportUi)) errors.push('export-ui.js 路由解析必须兼容 #/ 前缀');
  if (!exportUi.includes('fab.hidden = false')) errors.push('取用器不得在普通页面隐藏');
  if (!exportUi.includes('function takeCard') || !exportUi.includes('takeCard: takeCard')) errors.push('export-ui.js 必须提供 takeCard 供便签与助手调用');
  if (!exportUi.includes('delete loading[bid]')) errors.push('export-ui.js 卡片包加载失败后必须可重试');
  if (!assistant.includes('WB.glossary.explain') || !assistant.includes('takeCard')) errors.push('assistant.js 必须接通术语便签与取走');
  if (!deviceInput.includes('WB.glossary.handleContext')) errors.push('device-input.js 右键必须接通术语便签');
  if (!/<script defer src="src\/glossary\.js/.test(html)) errors.push('index.html 必须以 defer 加载 glossary.js');
  const explain = read(files.explain);
  const today = read(files.today);
  const card = read(files.card);
  const progress = read(files.progress);
  if (!/<script defer src="src\/explain\.js/.test(html)) errors.push('index.html 必须以 defer 加载 explain.js');
  if (!html.includes('id="explainBtn"')) errors.push('index.html 顶栏缺少说明开关 explainBtn');
  if (/id="installAppBtn"[^>]*>[^<]*<span[^>]*>[^<]*<\/span><b>安装到桌面<\/b>/.test(html)) errors.push('安装按钮正文必须简写为「安装」');
  if (!explain.includes('show-explain') || !explain.includes('data-ex') || !explain.includes("e.key === '?'")) errors.push('explain.js 必须支持 data-ex、顶栏/键盘 ? 切换显示说明');
  if (!readCss.includes('body:not(.show-explain) [data-ex]')) errors.push('read.css 必须默认隐藏 data-ex 解释小字');
  if (!today.includes('data-ex') || !card.includes('data-ex') || !progress.includes('data-ex')) errors.push('首页/卡片/学情必须给解释小字标 data-ex');
  if (!card.includes('wb-sibs') || !card.includes('同板块')) errors.push('卡片页必须提供同板块折叠索引（Notion 式关联）');
  const knowledge = read(files.knowledge);
  const toolbox = read(files.toolbox);
  const funcCatalog = read(files.funcCatalog);
  if (!today.includes('class="overview-stat" data-nav="practice"')) errors.push('总览「真实题库」必须是可以直达题库的按钮');
  if (!today.includes('class="overview-stat" data-action="focus-next"') || !today.includes('class="overview-stat" data-action="start-review"')) errors.push('总览「下一件」「到期复习」必须接真实动作');
  if (!html.includes('data-nav="practice"')) errors.push('侧栏必须提供「真实题库」入口');
  if (!knowledge.includes('page-tools') || knowledge.includes('page-head')) errors.push('解行相应页头必须改为紧凑工具条，不留空白页头条');
  if (!toolbox.includes('id="toolboxSearch"') || !toolbox.includes('data-group="全部"') || !toolbox.includes('tool-quick')) errors.push('巧传成范必须提供工具搜索、分组筛选与常用快捷');
  const toolCardPart = (toolbox.split('function toolUseHtml')[0].split('function toolCard')[1]) || '';
  if (toolCardPart.includes('topicUseHtml')) errors.push('工具卡片不得铺「用于专题」等细碎小字');
  if (!html.includes('id="funcBtn"') || !/<script src="src\/func-catalog\.js/.test(html)) errors.push('侧栏/入口必须提供全部功能清单（func-catalog.js + funcBtn）');
  if (!funcCatalog.includes('全部功能') || !funcCatalog.includes('open-tool') || !funcCatalog.includes('data-fn-act')) errors.push('func-catalog.js 必须能从任意页调起全功能清单并接通动作');
  const dashLayout = read(files.dashLayout);
  const panelCss = read(files.panelCss);
  if (!app.includes('window.WB.panelLayout') || !app.includes('panelLayout.initAll(host)')) errors.push('app.js 必须在每次挂载后调用 WB.panelLayout.initAll(host)');
  ['progress.hero', 'progress.grid', 'progress.subjects', 'status.kpis', 'status.side', 'knowledge.main', 'knowledge.duo', 'knowledge.side', 'practice.side', 'topic.cols', 'subject.chapters', 'build.faces', 'build.bridges', 'build.human', 'build.boards'].forEach(k => {
    if (!dashLayout.includes(`key: '${k}'`)) errors.push(`dash-layout.js 缺少全局面板组 ${k}`);
  });
  if (!dashLayout.includes('wb-panel-layout-v1') || !dashLayout.includes('MutationObserver') || !dashLayout.includes('watchHost(host)')) errors.push('dash-layout.js 缺少通用面板持久化或动态内容自动接入（MutationObserver）');
  ['data-px-move', 'data-dash-size', 'data-dash-hide', 'data-dash-expand', 'data-dash-reset'].forEach(h => {
    if (!dashLayout.includes(h)) errors.push(`dash-layout.js 缺少通用面板能力 ${h}`);
  });
  if (!/<link rel="stylesheet" href="styles\/panel-layout\.css\?v=[a-f0-9]{8}"/.test(html)) errors.push('index.html 必须以内容哈希加载 styles/panel-layout.css');
  if (!panelCss.includes('.wb-px.is-px-collapsed') || !panelCss.includes('.px-mini')) errors.push('panel-layout.css 缺少收起态或迷你条样式');
  if (/onpointerdown|data-px-grip|dash-grip/.test(dashLayout + panelCss)) errors.push('通用面板不得用六点手柄或专用拖块，须全区域空白处拖动');
  const readabilityCss = read(files.readabilityCss);
  const toolBridge = read(files.toolBridge);
  const labApp = read(files.labApp);
  if (!toolBridge.includes('.lab-embed-main iframe') || !toolBridge.includes('--stage-bg') || !toolBridge.includes('data-lab-embedded')) errors.push('tool-bridge.js 必须把工作台基底/主题同步进实验室嵌入 iframe');
  if (!toolBridge.includes('跟随工作台')) errors.push('tool-bridge.js 内嵌实验室必须显示「基底 · 跟随工作台」');
  if (!labApp.includes('轨道控制') || !labApp.includes('跟随工作台') || labApp.includes('冷光核')) errors.push('lab-app.js 基底名必须与工作台统一为轨道控制/苏维埃波，嵌入态跟随工作台');
  const labPortal = read(files.labPortal);
  if (!labPortal.includes('class="v2-hero-more"') || !labPortal.includes('<summary>完整说明</summary>')) errors.push('演示总台首屏不得平铺大段说明，必须收进 <details>「完整说明」第二层');
  if (!/<link rel="stylesheet" href="styles\/readability\.css\?v=[a-f0-9]{8}"/.test(html)) errors.push('index.html 必须以内容哈希加载 styles/readability.css');
  if (!readabilityCss.includes('#view') || !readabilityCss.includes('font-size: 12px')) errors.push('readability.css 必须以 #view 作用域提供 12px 可读性下限');
  ['#view .bd-showing', '#view .bd-card-foot', '#view .bd-tool-go', '#view .bd-sec-title', '#view .tp-card-meta', '#view .km-label', '#view .topic-inline-card em', '#view .tri-link-btn'].forEach(sel => {
    if (!readabilityCss.includes(sel)) errors.push(`readability.css 缺少实测小字覆盖选择器 ${sel}`);
  });
  if (/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(readabilityCss)) errors.push('readability.css 只调字号行高，不得写裸色值');
  const chrome = read(join(APP, 'src', 'chrome.js'));
  const m5dCss = read(join(APP, 'styles', 'm5d114.css'));
  const appBoot = read(join(APP, 'src', 'app-boot.js'));
  const stateKeys = read(join(APP, 'config', 'state-keys.json'));
  ['railHideBtn', 'railRestoreBtn', 'topbarFoldBtn', 'topbarRestoreBtn', 'rightRailBtn'].forEach(id => {
    if (!html.includes(`id="${id}"`)) errors.push(`index.html 缺少外壳折叠钩子 ${id}`);
  });
  if (!chrome.includes('rail-hidden') || !chrome.includes('wb-rail-hidden-v1') || !chrome.includes('altKey')) errors.push('chrome.js 必须接通左栏收起/展开与快捷键');
  if (!chrome.includes('topbar-folded') || !chrome.includes("toLowerCase() !== 't'")) errors.push('chrome.js 必须保留顶栏收起/展开');
  if (!m5dCss.includes('body.rail-hidden .rail') || !m5dCss.includes('body.rail-hidden .app') || !m5dCss.includes('body.rail-icon .rail-tools')) errors.push('m5d114.css 必须处理左栏收起后主区占满与图标态工具钮');
  if (!stateKeys.includes('wb-rail-hidden-v1')) errors.push('state-keys.json 必须登记 wb-rail-hidden-v1');
  if (!appBoot.includes('railHideBtn')) errors.push('app-boot.js 点击左栏收起钮不得关闭其他状态');
}

errors.forEach(e => console.log('FAIL ' + e));
if (errors.length) {
  console.log(`check-usability：FAIL ${errors.length}`);
  process.exit(1);
}
console.log('PASS [板块页] 搜索/筛选/空态/开始学/排进今日/按钮类型/复习状态上下文 齐备');
console.log('PASS [样式] 卡片网格、聚焦可见、隐藏态与防溢出样式 齐备');
console.log('PASS [知识卡便签] 点按/右键调取、待加载态、打开/取走、Esc/外点关闭、助手与取用接通 齐备');
console.log('PASS [说明层] data-ex 默认隐藏、? 切换、短标签与卡片同板块索引入口 齐备');
console.log('PASS [全局面板布局] app 自动接入、15 组面板容器、拖动/大小/收起/重置/持久化与内容哈希样式 齐备');
console.log('PASS [可读性下限] readability.css 接入、#view 作用域 12px 下限且无裸色值 齐备');
console.log('PASS [外壳折叠] 左栏/顶栏/右栏均可收起展开，恢复入口与状态键齐备');
console.log('check-usability：FAIL 0');