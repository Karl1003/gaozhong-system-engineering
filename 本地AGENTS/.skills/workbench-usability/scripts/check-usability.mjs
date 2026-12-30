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
  todayStart: join(APP, 'src', 'today-start.js'),
  card: join(APP, 'src', 'modules', 'card.js'),
  progress: join(APP, 'src', 'modules', 'progress.js'),
  knowledge: join(APP, 'src', 'modules', 'knowledge.js'),
  toolbox: join(APP, 'src', 'modules', 'toolbox.js'),
  funcCatalog: join(APP, 'src', 'func-catalog.js'),
  connect: join(APP, 'src', 'connect.js'),
  settings: join(APP, 'config', 'settings.js'),
  onboarding: join(APP, 'src', 'onboarding.js'),
  onboardingCss: join(APP, 'styles', 'onboarding.css'),
  exportUi: join(APP, 'src', 'modules', 'export-ui.js'),
  assistant: join(APP, 'src', 'assistant.js'),
  deviceInput: join(APP, 'src', 'device-input.js'),
  html: join(APP, 'index.html'),
  dashLayout: join(APP, 'src', 'dash-layout.js'),
  panelSlots: join(APP, 'contracts', 'panel-slots.json'),
  toolBridge: join(APP, 'src', 'modules', 'tool-bridge.js'),
  labBase: join(APP, 'zones', 'lab', 'lab-base.js'),
  labPortal: join(APP, 'zones', 'lab', '演示总台.html'),
  panelCss: join(APP, 'styles', 'panel-layout.css'),
  readabilityCss: join(APP, 'styles', 'readability.css'),
  learningCss: join(APP, 'styles', 'learning.css'),
  incrementsCss: join(APP, 'styles', 'increments.css'),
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
  const connect = read(files.connect);
  const todayStart = read(files.todayStart);
  if (!todayStart.includes('data-action="ls-start"') || !todayStart.includes('data-action="ls-quick"') || !todayStart.includes('data-action="ls-low"') || !todayStart.includes('data-action="ls-review-only"')) errors.push('总览启动台必须提供主行动、快捷入口、低精力与只复习真实动作');
  if (!todayStart.includes('data-nav="progress"') || !todayStart.includes('data-action="ls-quick-note"')) errors.push('总览启动台必须直达学情并保留快速记一笔');
  if (!todayStart.includes('data-action="ls-dismiss"') || !actions.includes('function dismissNextBest') || !actions.includes('nextBestPrefsSwap') || !actions.includes("WB.LS.command.swap") || !connect.includes("'next-best-dismiss'")) errors.push('下一步建议必须可解释、可选择：总览/命令面板/助手提供换一个与今天先不做，Topbar 与总览共用 prefs.swap 单一状态源');
  const learningCss = read(files.learningCss);
  const incrementsCss = read(files.incrementsCss);
  if ((todayStart.match(/class="overview-stat"/g) || []).length < 4 || !todayStart.includes('data-nav="progress"') || !todayStart.includes('data-action="start-review"') || !todayStart.includes('data-kind="error"') || !todayStart.includes('data-action="focus-dash"')) errors.push('总览启动台右侧四个状态数字必须是真实按钮：进度进学情，复习/错题直达，未完成任务定位到今日任务面板');
  if (!incrementsCss.includes('button.overview-stat:hover') || !incrementsCss.includes('button.overview-stat:focus-visible')) errors.push('increments.css 必须提供状态数字按钮的悬停/焦点样式');
  if (!html.includes('data-nav="practice"')) errors.push('侧栏必须提供「真实题库」入口');
  if (!knowledge.includes('page-tools') || knowledge.includes('page-head')) errors.push('解行相应页头必须改为紧凑工具条，不留空白页头条');
  if (!toolbox.includes('id="toolboxSearch"') || !toolbox.includes('data-group="全部"') || !toolbox.includes('tool-quick')) errors.push('巧传成范必须提供工具搜索、分组筛选与常用快捷');
  const toolCardPart = (toolbox.split('function toolUseHtml')[0].split('function toolCard')[1]) || '';
  if (toolCardPart.includes('topicUseHtml')) errors.push('工具卡片不得铺「用于专题」等细碎小字');
  if (!html.includes('id="funcBtn"') || !/<script src="src\/func-catalog\.js/.test(html)) errors.push('侧栏/入口必须提供全部功能清单（func-catalog.js + funcBtn）');
  if (!funcCatalog.includes('WB.connect.open')) errors.push('func-catalog.js 必须委托全局连接面板 WB.connect.open，不得保留第二套功能目录');
  if (!connect.includes('全部功能') || !connect.includes('open-tool') || !connect.includes('data-fn-item')) errors.push('connect.js 必须能从任意页调起全功能清单并接通动作');
  const dashLayout = read(files.dashLayout);
const panelSlots = read(files.panelSlots);
  const panelCss = read(files.panelCss);
  if (!app.includes('window.WB.panelLayout') || !app.includes('panelLayout.initAll(host)')) errors.push('app.js 必须在每次挂载后调用 WB.panelLayout.initAll(host)');
  ['progress.hero', 'progress.grid', 'progress.subjects', 'status.kpis', 'status.side', 'knowledge.main', 'knowledge.duo', 'knowledge.side', 'practice.side', 'topic.cols', 'subject.chapters', 'build.faces', 'build.bridges', 'build.human', 'build.boards', 'board.panels'].forEach(k => {
    if (!dashLayout.includes('WB_PANEL_SLOTS') || !panelSlots.includes(`"key": "${k}"`)) errors.push(`面板槽位契约缺少全局面板组 ${k}`);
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
  const labBase = read(files.labBase);
  if (!toolBridge.includes('.lab-embed-main iframe') || !toolBridge.includes('--stage-bg') || !toolBridge.includes('data-lab-embedded')) errors.push('tool-bridge.js 必须把工作台基底/主题同步进实验室嵌入 iframe');
  if (!toolBridge.includes('跟随工作台')) errors.push('tool-bridge.js 内嵌实验室必须显示「基底 · 跟随工作台」');
  if (!labBase.includes('轨道控制') || !labBase.includes('跟随工作台') || labBase.includes('冷光核')) errors.push('lab-base.js 基底名必须与工作台统一为轨道控制/苏维埃波，嵌入态跟随工作台');
  const labPortal = read(files.labPortal);
  if (!labPortal.includes('class="v2-hero"') || !labPortal.includes('class="v2-path"') || !labPortal.includes('class="portal-grid"') || /<p class="sub">[^<]{80,}<\/p>/.test(labPortal)) errors.push('演示总台首屏必须保持「总台标题 + 路径 + 八大分区」结构，首屏只留一句短说明，不铺大段说明');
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
  if (!html.includes('id="nextBestBtn"') || !html.includes('data-action="next-best"') || !html.includes('aria-keyshortcuts="Alt+N"')) errors.push('index.html 必须提供常驻一键下一步按钮并标注 Alt+N');
  if (!html.includes('id="skipToMain"') || !html.includes('<main id="view" tabindex="-1">')) errors.push('index.html 必须提供直达主内容的跳过链接与可聚焦主视图');
  if (!actions.includes('function nextBestPick') || !actions.includes("action === 'next-best'") || !actions.includes("kind: 'ls'") || !actions.includes("kind: 'task'") || !actions.includes("kind: 'review'") || !actions.includes("kind: 'resume'")) errors.push('actions.js 的 next-best 必须覆盖学习动作与任务/复习/上次位置闭环');
  if (!chrome.includes('skipToMain') || !chrome.includes("k === 'n'") || !chrome.includes("k === 'f'") || !chrome.includes("k === 'h'")) errors.push('chrome.js 必须接通 Alt+N 下一步、Alt+F 全部功能、Alt+H 总览与跳过导航');
  if (!chrome.includes("rb.click()") || !chrome.includes('aria-modal') || !chrome.includes("event.key !== 'Tab'")) errors.push('chrome.js 必须让 role=button 支持 Enter/Space，并让全局抽屉具备 dialog/aria-modal/Tab 循环/焦点归还');
  if (!connect.includes("action: 'next-best'") || !connect.includes('fn-keys') || !connect.includes("ev.key === 'ArrowDown'") || !connect.includes("ev.key === 'Enter'") || !connect.includes("is-active") || !connect.includes('fn-count') || !connect.includes('fn-empty') || !connect.includes('fnClear')) errors.push('connect.js 必须让全部功能入口走 next-best、展示快捷键图例、支持命令面板键盘选择执行，并提供搜索计数/空态/清空');
  if (!m5dCss.includes('.skip-link') || !m5dCss.includes('.next-best-btn') || !m5dCss.includes('.fn-item.is-active')) errors.push('m5d114.css 必须提供跳过导航、下一步按钮与命令面板当前项样式');
  if (!todayStart.includes('data-action="add-task"') || !todayStart.includes('今天还没有任务')) errors.push('今日任务空态必须提供直接行动按钮');
  if (!html.includes('id="routeLive"')) errors.push('index.html 必须提供隐藏的路由播报区 routeLive');
  if (!chrome.includes('aria-current') || !chrome.includes('routeLive') || !chrome.includes("view.focus")) errors.push('chrome.js 路由切换必须同步焦点、aria-current、页面标题与路由播报');
  if (!chrome.includes('wbHmiEditable') || !chrome.includes('wbHmiModalOpen')) errors.push('chrome.js 全局快捷键必须跳过输入态与已打开的模态');
  if (!chrome.includes("setAttribute('role', 'button')") || !chrome.includes('aria-expanded')) errors.push('chrome.js 可折叠板块标题必须可键盘聚焦并同步 aria-expanded');
  if (!deviceInput.includes("e.code === 'KeyM'") || deviceInput.includes("e.code === 'KeyN'")) errors.push('device-input.js 速记快捷键必须改为 Alt+M，不得与 Alt+N 下一步冲突');
  if (!deviceInput.includes("name: '全局动作（任意页面）'") || !deviceInput.includes("['?'], text: '显示 / 隐藏页面说明") || !deviceInput.includes('打开 / 关掉本小抄（Ctrl+/ 也行）')) errors.push('device-input.js 快捷键小抄必须与实际按键单源一致（? 归说明，F1/Ctrl+/ 开小抄）');
  if (!app.includes('typing =') || !app.includes('const modal =') || !app.includes("!typing && !e.ctrlKey") || !app.includes("e.key === '/'")) errors.push('app.js 全局搜索快捷键必须跳过输入态与模态');
  if (!today.includes('id="planSubject" aria-label="学科"')) errors.push('today.js 学科选择框必须有可读标签');
  if (!m5dCss.includes('.sr-only') || !m5dCss.includes('h2[role="button"]:focus-visible')) errors.push('m5d114.css 必须提供 sr-only 与可折叠标题焦点样式');
  if (!chrome.includes('.next-best-label') || !chrome.includes('has-target')) errors.push('顶栏下一步按钮必须显示当前目标文字（而非只有「下一步」）');
  if (/\bconfirm\s*\(/.test(actions)) errors.push('删除类破坏操作不得用原生 confirm 拦截，应直接执行并给可撤销提示');
  if ((actions.match(/WBUndo\.offer\(/g) || []).length < 3 || !actions.includes("String(e.key).toLowerCase() !== 'z'")) errors.push('actions.js 必须让任务/课表/速记删除走 WBUndo.offer 并支持 Ctrl+Z 撤销');
  if (!today.includes('function restoreQuickNote') || !today.includes('function purgeQuickFiles') || !today.includes('function restorePlan')) errors.push('today.js 必须提供 quickNotes/dayPlan 删除后的原位恢复与附件延迟清理');
  if (!app.includes('toast-act') || !app.includes('action.run')) errors.push('app.js 的 toast 必须支持撤销动作按钮');
  if (!m5dCss.includes('.toast-act') || !m5dCss.includes('.next-best-label')) errors.push('m5d114.css 必须提供撤销按钮与下一步目标文字的样式');
  if (!assistant.includes('function doNextBest') || !assistant.includes('function openQuickNote') || !assistant.includes('nextBest')) errors.push('助手必须支持「下一步」「快速记一笔」口令');
  const dismissPart = (actions.split("action === 'ls-dismiss'")[1] || '').split("action === 'ls-move'")[0];
  if (!dismissPart.includes('WBUndo.offer')) errors.push('启动台「今天先移除这一块」必须接入 WBUndo 可撤销');
  if (!actions.includes("const n = document.getElementById('lsQuickNote'); if (n) n.focus();")) errors.push('快速记一笔提交后焦点必须回到输入框');
  if (!actions.includes("[data-action=\"ls-minutes\"]") || !actions.includes("[data-action=\"ls-energy\"]") || !actions.includes("[data-action=\"ls-move\"]")) errors.push('时长/精力/上下移重绘后必须把焦点还给同一控件');
  const onboarding = read(files.onboarding);
  const onboardingCss = read(files.onboardingCss);
  const settings = read(files.settings);
  if (!/link rel="stylesheet" href="styles\/onboarding\.css\?v=[a-f0-9]{8}"/.test(html) || !/<script defer src="src\/onboarding\.js\?v=[a-f0-9]{8}"/.test(html)) errors.push('index.html 必须以内容哈希加载 onboarding.css 与 defer 加载 onboarding.js');
  ['WB.onboarding', 'sz-prefs-onboarding-v1', 'onboarding-skip', 'onboarding-continue', 'onboarding-next', 'onboarding-prev', 'wbObHot', 'tryHot', 'tryNext', 'wbObTry', 'wb-ob-spot-tag', "setAttribute('role', 'dialog')", 'aria-modal', 'ArrowRight', 'ArrowLeft', 'Escape', 'Tab', 'inert'].forEach(h => {
    if (!onboarding.includes(h)) errors.push(`onboarding.js 缺少体验钩子 ${h.replace(/'/g, '')}`);
  });
  if (!/ARCH_STEPS[\s\S]*?try:/.test(onboarding) || !/BOARDS[\s\S]*?try:/.test(onboarding)) errors.push('onboarding.js 的架构步与大板块步都必须配置可点击热区 try');
  if (!onboarding.includes("prefer: 'right'") || !onboarding.includes("prefer: 'bottom'")) errors.push('onboarding.js 必须按目标方位避让，卡片不得遮住高亮按键');
  if (!onboardingCss.includes('prefers-reduced-motion')) errors.push('onboarding.css 必须提供 prefers-reduced-motion 降级');
  if (!onboardingCss.includes('html[data-base="coldlight"]') || !onboardingCss.includes('html[data-base="soviet"]')) errors.push('onboarding.css 必须为 coldlight 与 soviet 两个基底分别提供视觉规则');
  if (!settings.includes('voiceTemplateCards') || !settings.includes('data-voice-tpl') || !settings.includes('WBVoice')) errors.push('设置声音页必须接入声音模板卡片与试听');
  if (!connect.includes("action: 'open-onboarding'") || !connect.includes("action: 'open-onboarding-current'")) errors.push('命令面板必须提供新手引导与当前板块引导入口');
  if (!settings.includes('data-action="open-onboarding"') || !settings.includes('data-action="open-onboarding-current"') || !settings.includes('#wbOnboard.open')) errors.push('设置通用页必须保留新手引导重看入口，并在引导打开时让出快捷键');
  if (!actions.includes("action === 'open-onboarding'") || !actions.includes("action === 'onboarding-next'") || !actions.includes("action === 'onboarding-continue'") || !actions.includes("action === 'onboarding-skip'")) errors.push('actions.js 必须接通新手引导开关与步进动作');
  if (!chrome.includes('#wbOnboard.open') || !app.includes('#wbOnboard.open')) errors.push('chrome.js/app.js 的模态判定必须包含新手引导，避免快捷键穿透');
  if (!stateKeys.includes('sz-prefs-onboarding-v1')) errors.push('state-keys.json 必须登记 sz-prefs-onboarding-v1');
  ['.wb-onboard', '.wb-ob-ring', 'var(--scrim)', '.wb-ob-card', '.wb-ob-hot', '.wb-ob-spot-tag', '.wb-ob-try', ':focus-visible'].forEach(sel => {
    if (!onboardingCss.includes(sel)) errors.push(`onboarding.css 缺少体验样式 ${sel}`);
  });
  if (/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(onboardingCss)) errors.push('onboarding.css 必须走语义令牌，不得写裸色值');
  const palette = read(join(APP, 'src', 'learning-palette.js'));
  const router = read(join(APP, 'src', 'router.js'));
  const labkit = read(join(APP, 'src', 'modules', 'labkit.js'));
  const subject = read(join(APP, 'src', 'modules', 'subject.js'));
  const draftMod = read(join(APP, 'src', 'assistant-draft.js'));
  const deepLink = read(join(APP, 'src', 'deep-link.js'));
  const syncLabs = read(join(APP, 'scripts', 'sync-labs.mjs'));
  if (/pane\(\s*'layout'/.test(settings) || settings.includes('data-pane="layout"')) errors.push('设置页不得保留「布局」页签或面板，日常布局须就地调整');
  if (settings.includes('wbGoTodayPref')) errors.push('设置通用页不得保留「去今日页调整」跳转行');
  ['wbBgmLib', 'wbBgmState', 'wbBgmPickOpen', 'wb-sound-rules', 'wbAssistMemBox'].forEach(h => {
    if (!settings.includes(h)) errors.push(`设置页缺少声音/助手记忆钩子 ${h}`);
  });
  if (!stateKeys.includes('sz-prefs-assist-memory-v1')) errors.push('state-keys.json 必须登记助手记忆键 sz-prefs-assist-memory-v1');
  if (!html.includes('src/deep-link.js') || !html.includes('src/assistant-draft.js')) errors.push('index.html 必须加载 deep-link.js 与 assistant-draft.js');
  if (/\bescAttr\s*\(/.test(app) || !app.includes('attrSafe(')) errors.push('app.js 搜索精确聚焦必须调用已定义的 attrSafe，不得引用未定义的 escAttr');
  if (!app.includes('wb-labkit-target') || !app.includes("d.view === 'labkit'")) errors.push('app.js 必须把同视图 labkit 路由转成 wb-labkit-target 事件');
  if (!router.includes("kind: 'labkit'") || !router.includes("args: ['lab']")) errors.push('router.js 必须支持 #labkit/<实验编号> 深链');
  if (!syncLabs.includes("'@' + enc(v.mode)") || !syncLabs.includes("labHref")) errors.push('sync-labs.mjs 生成 labHref 必须保留 @mode，实验演示才能直达具体项');
  ['safeEmbedHref', 'applyTarget', 'wb-labkit-target', 'setHash'].forEach(h => {
    if (!labkit.includes(h)) errors.push(`labkit.js 缺少深链钩子 ${h}`);
  });
  if (!subject.includes('labKitHref') || !subject.includes("'#labkit/'")) errors.push('subject.js 实验卡入口必须走工作台内 #labkit/<id> 深链');
  if (!/function labkitHref[\s\S]*?#labkit\//.test(connect) || !connect.includes('labkitHref(')) errors.push('connect.js 实验连接必须精确到 #labkit/<id>');
  ['panelContext', 'panelSuggestions', 'data-sug', 'data-pal-take', 'data-pal-ask', 'labHits', 'palette-quick'].forEach(h => {
    if (!palette.includes(h)) errors.push(`learning-palette.js 缺少上下文搜索/取用/问一问钩子 ${h}`);
  });
  if (!palette.includes('state.searchHits = base') || !palette.includes('x._allBase')) errors.push('learning-palette.js 必须把基础搜索命中交还原 runSearchHit 精确执行');
  ['sz-prefs-assist-memory-v1', 'inferIntent', 'makeDraft', 'data-wa-draft-save', 'data-wa-draft-redo', 'data-wa-draft-search'].forEach(h => {
    if (!draftMod.includes(h)) errors.push(`assistant-draft.js 缺少语音改写稿/记忆钩子 ${h}`);
  });
  ['wbAssistOut', 'data-wa-draft', 'data-wa-draft-fallback', 'askOpen'].forEach(h => {
    if (!assistant.includes(h)) errors.push(`assistant.js 缺少问一问改写稿钩子 ${h}`);
  });
  if (!deepLink.includes('WB.tasks') || !deepLink.includes('focusTodayTarget') || !deepLink.includes('WB.deepLink')) errors.push('deep-link.js 必须提供任务新增、今日聚焦与实验深链工具');
  const buildMod = read(join(APP, 'src', 'modules', 'build.js'));
  const buildCss = read(join(APP, 'styles', 'module-build.css'));
  if (!buildMod.includes("title: '法依程式'") || buildMod.includes("title: '建设区'")) errors.push('法依程式模块标题必须用现行名「法依程式」，不得回退旧名「建设区」');
  if (!buildMod.includes('data-build-roles') || !buildMod.includes('解行相应学') || !buildMod.includes('巧传成范用') || !buildMod.includes('法依程式依')) errors.push('法依程式首屏必须给出三台定位：学 / 用 / 依 与直接入口');
  if (!buildMod.includes('data-build-ops') || !buildMod.includes('data-action="copy-check-cmd"') || !buildMod.includes('data-action="pending-add-task"')) errors.push('法依程式必须把未完成项与闸门做成可推进动作（排进今日、复制全检命令）');
  if (!/<details class="card build-doc" data-build-doc>/.test(buildMod) || !/data-build-doc[\s\S]*faceBlock\(esc/.test(buildMod) || !/data-build-doc[\s\S]*data-build-principles/.test(buildMod)) errors.push('工程面貌/五项原则/架构/方法库必须收进默认折叠的页尾「工程说明」，不得占工作台首屏');
  if (!buildCss.includes('.build-role-grid') || !buildCss.includes('.build-ops-grid') || !buildCss.includes('.build-doc') || !buildCss.includes('calc(var(--radius) - 13px)') || !buildCss.includes('.build-doc:not([open])>.build-doc-body')) errors.push('法依程式工作台样式必须齐备、内层圆角按公式计算，并显式隐藏闭合 details 的 grid 子块');
  if (actions === '' || !actions.includes("action === 'copy-check-cmd'") || !actions.includes("action === 'pending-add-task'") || !actions.includes("action === 'card-add-task'")) errors.push('actions.js 必须接通复制全检命令、未完成项排进今日与知识卡排进今日');
  if (!card.includes('data-action="card-add-task"')) errors.push('知识卡必须提供「排进今日」把浏览接到行动');
  if (/知识库 ·/.test(card + board) || /data-nav="build">[^<]*进建设区/.test(todayStart + today)) errors.push('主路径可见文案必须统一现行三台名（解行相应 / 法依程式），不得残留旧别名');
  const modIndex = read(join(APP, 'src', 'view-registry.js'));
  if (modIndex.includes("title: '建设区'") || modIndex.includes("title: '工具箱'")) errors.push('模块清单标题必须使用现行三台名');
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
console.log('PASS [全局面板布局] app 自动接入、16 组面板容器、拖动/大小/收起/重置/持久化与内容哈希样式 齐备');
console.log('PASS [可读性下限] readability.css 接入、#view 作用域 12px 下限且无裸色值 齐备');
console.log('PASS [外壳折叠] 左栏/顶栏/右栏均可收起展开，恢复入口与状态键齐备');
console.log('PASS [一键下一步] 顶栏常驻按钮、任务/课表/复习/上次位置闭环、Alt+N/F/H 与跳过导航齐备');
console.log('PASS [泛化 HMI] 命令面板键盘选择执行、全局抽屉焦点管理、role=button 键盘激活与空态行动齐备');
console.log('PASS [路由与快捷键] 路由焦点/aria-current/标题播报、快捷键单源不抢键、折叠标题键盘可达与输入标签齐备');
console.log('PASS [新手引导] 首次自动、先架构后暂停、可跳过、按板块引导、设置/命令面板重看、焦点循环与模态互斥齐备');
console.log('PASS [设置清理] 无布局页签、声音页状态/规则/折叠曲库、助手记忆与就地调整口径齐备');
console.log('PASS [深链与互通] #labkit/<id> 精确实验、@mode 保留、实验卡与连接全部走工作台内深链齐备');
console.log('PASS [上下文搜索与问一问] 猜测词/面板偏向/取用/问一问、语音改写稿、记忆与兜底钩子齐备');
console.log('PASS [去展柜化] 三台定位、未完成项可排进今日、工程说明页尾折叠、知识卡排进行动、现行三台名统一 齐备');
console.log('check-usability：FAIL 0');