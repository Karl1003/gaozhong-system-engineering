#!/usr/bin/env node
/* check-learning.mjs — 学习运行层（P0 存储/选择器/命令、P1 启动台/会话/专注/速记、P2 学情状态页/学科起点）静态闸门 + 行为夹具 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.existsSync(path.join(APP, p)) ? fs.readFileSync(path.join(APP, p), 'utf8') : '';
const results = [];
const ok = (name, cond, detail = '') => results.push({ name, pass: !!cond, detail });

const files = {
  store: 'src/learning-store.js',
  selectors: 'src/learning-selectors.js',
  session: 'src/learning-session.js',
  todayStart: 'src/today-start.js',
  today: 'src/modules/today.js',
  progressStatus: 'src/progress-status.js',
  examMode: 'src/exam-mode.js',
  metrics: 'src/learning-metrics.js',
  palette: 'src/learning-palette.js',
  lesson: 'src/modules/lesson.js',
  progress: 'src/modules/progress.js',
  subject: 'src/modules/subject.js',
  chrome: 'src/chrome.js',
  router: 'src/router.js',
  actions: 'src/actions.js',
  css: 'styles/learning.css',
  html: 'index.html',
  stateKeys: 'config/state-keys.json',
  index: 'src/modules.index.js',
  viewRegistry: 'src/view-registry.js',
  contract: 'contracts/module-contract.json',
  ownership: 'contracts/module-ownership.json',
  practice: 'src/modules/practice.js',
  practiceBank: 'src/practice-bank.js',
  buildRelations: 'scripts/build-relations.mjs',
  checkRelations: 'scripts/check-relations.mjs'
};
const missing = Object.entries(files).filter(([, p]) => !fs.existsSync(path.join(APP, p))).map(([k]) => k);
ok('学习运行文件齐全', missing.length === 0, missing.length ? '缺失：' + missing.join('、') : `${Object.keys(files).length} 个文件`);

const html = read(files.html);
const refs = ['styles/learning.css', 'src/learning-store.js', 'src/learning-selectors.js', 'src/learning-session.js', 'src/today-start.js', 'src/progress-status.js', 'src/exam-mode.js', 'src/learning-metrics.js', 'src/learning-palette.js', 'src/modules/lesson.js', 'data/learning-index.js', 'data/learning-index-SX.js', 'id="quickNoteBtn"'];
const missRefs = refs.filter((x) => !html.includes(x));
ok('入口已挂载学习运行层与快捷记', missRefs.length === 0, missRefs.length ? '缺：' + missRefs.join('、') : `${refs.length} 项引用`);

const store = read(files.store);
const keys = ['sz-learn-events-v1', 'sz-learn-blocks-v1', 'sz-learn-session-v1', 'sz-learn-prefs-v1', 'sz-learn-projection-v1', 'sz-learn-corrupt-v1', 'sz-learn-metrics-v1'];
let registered = [];
try { registered = JSON.parse(read(files.stateKeys)).keys.map((x) => x.key); } catch (e) { registered = []; }
const keyMiss = keys.filter((k) => (!store.includes(k) && !read(files.metrics).includes(k)) || !registered.includes(k));
ok('学习运行记忆键命名与登记', keyMiss.length === 0, keyMiss.length ? '缺：' + keyMiss.join('、') : `${keys.length} 键均登记且在存储层使用`);
ok('事件流水 append-only 与上限', /append\s*[:=]/.test(store) && /6000/.test(store) && /wb:learning-change/.test(store), 'append/6000/wb:learning-change');
ok('旧键只读适配与损坏备份', /readLegacy/.test(store) && /updateLegacyReview/.test(store) && /markLegacyTaskDone/.test(store) && /corrupt/.test(store), '旧键适配、复习与任务回写、损坏备份');

const sel = read(files.selectors);
const selApi = ['gather', 'deriveIndex', 'sectionLookup', 'matchCardSection', 'nextActions', 'overview', 'summary', 'subjectState', 'sectionState', 'dueQueue', 'errorQueue', 'prepPack', 'prepPackMarkdown', 'quickAction', 'sectionAction'];
const selMiss = selApi.filter((x) => !new RegExp('function\\s+' + x + '\\s*\\(').test(sel));
ok('选择器 API 完整', selMiss.length === 0, selMiss.length ? '缺：' + selMiss.join('、') : `${selApi.length} 个纯函数`);
ok('低精力与移除轮换可用', /energy === 'low'/.test(sel) && /dismissed/.test(sel) && /swap/.test(sel), '低精力过滤、移除清单、换一个偏移');
ok('题型由关系索引派生、计算真实证据', /quizLatest/.test(sel) && /typePassed/.test(sel) && /relSec/.test(sel) && /questionRelation/.test(sel) && /nodeCards/.test(sel) && !/types:\s*\[\],\s*typeCount:\s*0/.test(sel), '题型计数/过关来自关系索引与答题事件');
ok('答题与错因事件入存储白名单', /'quiz_attempt'/.test(store) && /'quiz_error_tag'/.test(store), 'quiz_attempt + quiz_error_tag');

let reciteBehavior = { evidence: false, dueAction: false, futureAction: false, error: '' };
try {
  const box = { WB: {}, WB_TEMPLATES: { list: [{ title: '静女', s: 'YW' }, { title: 'Unit 1', s: 'YY' }, { title: '赤壁赋', s: 'YW' }] } };
  box.window = box;
  new Function('window', sel)(box);
  const L = box.WB.LearningSelectors;
  const now = new Date(2026, 11, 24, 10, 0, 0);
  const events = [
    { kind: 'recite_done', ts: new Date(2026, 11, 22, 9, 0, 0).getTime(), refs: { subject: 'YW', sec: 'recite', title: '静女', reciteKey: encodeURIComponent('静女') }, value: { n: 2, days: 2, due: '2026-12-24' } },
    { kind: 'recite_done', ts: new Date(2026, 11, 20, 9, 0, 0).getTime(), refs: { subject: 'YY', sec: 'recite', title: 'Unit 1', reciteKey: encodeURIComponent('Unit 1') }, value: { n: 1, days: 7, due: '2026-12-27' } }
  ];
  const recite = {
    [encodeURIComponent('静女')]: { n: 2, due: '2026-12-24', seen: '2026-12-22' },
    [encodeURIComponent('赤壁赋')]: { n: 1, due: '2026-12-23', seen: '2026-12-19' }
  };
  const ev = L.reciteEvidence({ events, recite, now });
  const jing = ev.titles.find((x) => x.title === '静女');
  const unit = ev.titles.find((x) => x.title === 'Unit 1');
  reciteBehavior.evidence = ev.dueCount === 2 && ev.dueTitles.includes('赤壁赋') && ev.nextDue === '2026-12-27' && ev.nextTitle === 'Unit 1' && jing && jing.count === 2 && jing.subject === 'YW' && unit && unit.subject === 'YY';
  const base = { store: null, map: { subjects: [] }, cards: [], labs: [], prefs: { minutes: 25, energy: 'mid', swap: 0 }, now, tasks: [], plan: [], review: {}, notes: [], blocks: [], active: null };
  const ov = L.overview(Object.assign({}, base, { events, recite }));
  reciteBehavior.dueAction = ov.primary && ov.primary.kind === 'recite' && ov.primary.targetRefs && ov.primary.targetRefs.title === '赤壁赋' && ov.primary.targetRefs.subject === 'YW' && ov.primary.priority === 22 && ov.counts.reciteDue === 2 && ov.recite && ov.recite.due[0].title === '赤壁赋';
  const ov2 = L.overview(Object.assign({}, base, { events: [], recite: { [encodeURIComponent('Unit 1')]: { n: 1, due: '2026-12-27', seen: '2026-12-20' } } }));
  reciteBehavior.futureAction = ov2.primary && ov2.primary.kind === 'recite' && ov2.primary.title === '背 1 段' && /下次复习 2026-12-27/.test(ov2.primary.reason || '') && ov2.counts.reciteDue === 0;
} catch (e) { reciteBehavior.error = e.message; }
ok('必背到期证据合并事件与旧键', reciteBehavior.evidence, reciteBehavior.error || '事件+wb-recite-v1 去重合并，识别到期与下次日期');
ok('学习运行层按必背到期给出精确下一步', reciteBehavior.dueAction && reciteBehavior.futureAction, reciteBehavior.error || '到期给出篇目与深链目标；未到期理由带下次日期');
ok('必背会话按目标篇目直达', /function reciteTarget/.test(read(files.lesson)) && /data-action="open-recite"/.test(read(files.lesson)) && /data-title=/.test(read(files.lesson)) && /targetRefs/.test(read(files.lesson)), 'lesson 目标篇目深链 + 学科码');

let tplBehavior = { evidence: false, complete: false, opts: false, overview: false, error: '' };
try {
  const tbox = { WB: {}, WB_TEMPLATES: { list: [
    { id: 'YW-W1', s: 'YW', kind: '作文', title: '议论文', items: ['a', 'b', 'c'] },
    { id: 'YW-R1', s: 'YW', kind: '阅读', title: '阅读', items: ['x', 'y'] },
    { id: 'BIBEI-1', s: 'YW', kind: '背诵', title: '静女', items: ['z'] }
  ] } };
  tbox.window = tbox;
  new Function('window', sel)(tbox);
  const TL = tbox.WB.LearningSelectors;
  const tev = [
    { kind: 'template_check', refs: { tplId: 'YW-W1' }, value: { index: 0, done: true } },
    { kind: 'template_check', refs: { tplId: 'YW-W1' }, value: { index: 2, done: true } },
    { kind: 'template_check', refs: { tplId: 'YW-W1' }, value: { index: 2, done: false } },
    { kind: 'template_check', refs: { tplId: 'YW-W1' }, value: { index: 9, done: true } },
    { kind: 'template_check', refs: { tplId: 'YW-R1' }, value: { index: 0, done: true } },
    { kind: 'template_check', refs: { tplId: 'YW-R1' }, value: { reset: true } }
  ];
  const tv = TL.templateEvidence({ events: tev });
  tplBehavior.evidence = tv.byId['YW-W1'].count === 1 && tv.byId['YW-W1'].done.join(',') === '0' && tv.byId['YW-W1'].all === false && tv.byId['YW-R1'].count === 0 && !tv.byId['BIBEI-1'] && tv.checked === 1 && tv.total === 5 && tv.complete === 0;
  const tev2 = tev.concat([
    { kind: 'template_check', refs: { tplId: 'YW-W1' }, value: { index: 1, done: true } },
    { kind: 'template_check', refs: { tplId: 'YW-W1' }, value: { index: 2, done: true } }
  ]);
  const tv2 = TL.templateEvidence({ events: tev2 });
  tplBehavior.complete = tv2.byId['YW-W1'].all === true && tv2.byId['YW-W1'].count === 3 && tv2.complete === 1;
  const tStore = { readEvents: () => tev, readPrefs: () => ({ minutes: 25, energy: 'mid', swap: 0 }), readLegacy: () => null, readBlocks: () => [], getActiveBlock: () => null };
  const tvOpts = TL.templateEvidence({ store: tStore });
  tplBehavior.opts = tvOpts.byId['YW-W1'].count === 1 && tvOpts.checked === 1;
  const tbase = { store: null, map: { subjects: [] }, cards: [], labs: [], prefs: { minutes: 25, energy: 'mid', swap: 0 }, now: new Date(2026, 11, 24, 10, 0, 0), tasks: [], plan: [], review: {}, notes: [], blocks: [], active: null, events: tev2 };
  const tvOv = TL.overview(tbase);
  const tvSum = TL.summary(tbase);
  tplBehavior.overview = tvOv.counts.templateChecked === 3 && tvOv.counts.templateTotal === 5 && tvOv.counts.templateComplete === 1 && tvSum.templateChecked === 3 && tvSum.templateTotal === 5 && tvSum.templateComplete === 1;
} catch (e) { tplBehavior.error = e.message; }
ok('模板自查事件入存储白名单', /'template_check'/.test(store), 'template_check 已加入 KINDS');
ok('模板自查证据按模板汇总并支持取消与清空', tplBehavior.evidence && tplBehavior.complete && tplBehavior.opts && /function\s+templateEvidence\s*\(/.test(sel), tplBehavior.error || '按索引记勾选、取消、reset 清空、忽略越界与背诵篇目，支持直接传 store 选项');
ok('模板自查接入学习运行层与总览计数', tplBehavior.overview && /templateEvidence/.test(read(files.session)) && /templateChecked/.test(sel) && /templateTotal/.test(sel) && /templateComplete/.test(sel), tplBehavior.error || 'query.templateEvidence + counts/summary 三计数');
ok('模板卡片可勾选自查、显示完成与清空', /data-action="tpl-check"/.test(read(files.subject)) && /data-action="tpl-check-reset"/.test(read(files.subject)) && /data-tpl-check-count/.test(read(files.subject)) && /tpl-check-done/.test(read(files.subject)) && /templateEvidence/.test(read(files.subject)) && /action === 'tpl-check'/.test(read(files.actions)) && /action === 'tpl-check-reset'/.test(read(files.actions)) && /kind: 'template_check'/.test(read(files.actions)), 'subject 渲染 + actions 写事件');

const ses = read(files.session);
const sesApi = ['startBlock', 'startAction', 'startQuick', 'startSection', 'resumeBlock', 'step', 'nodeCheck', 'cardRecall', 'finishBlock', 'quickNote', 'setPrefs', 'swap', 'switchMode'];
const sesMiss = sesApi.filter((x) => !new RegExp('function\\s+' + x + '\\s*\\(').test(ses));
ok('运行命令 API 完整', sesMiss.length === 0 && /WB\.LS\s*=/.test(ses), sesMiss.length ? '缺：' + sesMiss.join('、') : `${sesApi.length} 个命令`);
ok('收口写入四态与事件', ['done', 'partial', 'stuck', 'skipped'].every((x) => ses.includes("'" + x + "'")) && /preview_done/.test(ses) && /lesson_close/.test(ses) && /block_end/.test(ses), '四态 + preview_done/lesson_close/block_end');

const todayStart = read(files.todayStart);
const todayModule = read(files.today);
ok('总览动态下一步 + 可编排面板骨架', /WB\.todayStart/.test(todayStart) && /overview-hero/.test(todayStart) && /overview\(/.test(todayStart) && /overview-stats/.test(todayStart) && /dashBar/.test(todayStart) && /wbDash/.test(todayStart) && /initDash/.test(todayModule), 'hero 动态下一步 + 可编排面板');
ok('总览不把任务定死：单步 + 动态面板 + 可换', (/ls-shuffle|data-hero-next|data-hero-dot/.test(todayStart)) && /ls-low/.test(todayStart) && !/今日主线/.test(todayStart) && !/lp-lines/.test(todayStart) && /quickNotesHtml\(ctx, head\)/.test(todayStart) && /planHtml\(ctx, head\)/.test(todayStart), '单步可换 + 动态面板');

const lesson = read(files.lesson);
const practice = read(files.practice);
const practiceBank = read(files.practiceBank);
ok('学习会话模块登记', /id:\s*'lesson'/.test(lesson) && /route:\s*'#lesson'/.test(lesson) && /styleSlot:\s*'K1'/.test(lesson) && /wbModule\s*=\s*manifest\.id/.test(lesson), 'lesson/#lesson/K1');
ok('会话步骤覆盖', ['ls-node', 'ls-card-recall', 'ls-finish', 'lessonQuestion', 'lessonCloseNote', 'toggle-focus'].every((x) => lesson.includes(x)) && /下一批/.test(lesson) === false && /不伪造题型数量/.test(lesson), '节点四态/卡片回忆/收口/问题/专注/题型空态诚实');
ok('课次题型步骤接关系索引', /ls-practice/.test(lesson) && /ls-practice-review/.test(lesson) && /ls-type-row/.test(lesson) && /题型已对/.test(lesson) && /ls-practice-review/.test(read(files.actions)) && /practiceIntent/.test(read(files.actions)), '题型行/练这个题型/去回炉/意图传递');
ok('题库四模式与跟课练闭环', ['follow', 'review', 'paper', 'free'].every((x) => practice.includes("'" + x + "'")) && /pr-modes/.test(practice) && /loadCustom/.test(practice) && /quiz_attempt/.test(practice) && /quiz_error_tag/.test(practice) && /errtag/.test(practice) && /errorQueue\(/.test(practiceBank) && /ensureLearningIndex/.test(practiceBank), '四模式/跟课练/回炉/写事件/错因');
ok('卡片三键写事件', /card_recall/.test(read(files.actions)) && /review-remember/.test(read(files.actions)) && /review-forget/.test(read(files.actions)) && /quickNote/.test(read(files.actions)), '记住了/没记住/card-to-note 均写学习事件');
ok('关系索引构建与检查脚本齐全', /WB_LEARNING_SHARDS/.test(read(files.buildRelations)) && /unmapped/.test(read(files.buildRelations)) && /check-relations/.test(read(files.checkRelations)), '确定性构建 + 覆盖率闸门');
ok('路由与标题接入', /lesson/.test(read(files.router)) && /learning-session\.js/.test(read(files.router)) === false && /learning-session/.test(html), 'router + 入口挂载');

const pg = read(files.progress);
const pgStatus = read(files.progressStatus);
ok('学情双页签（状态默认 + 计划与档案）', /progressStatus/.test(pg) && /renderArchive/.test(pg) && /progress-tab/.test(pg) && /data-tab="status"/.test(pg) && /data-tab="archive"/.test(pg), '状态/计划与档案');
ok('学情三问与掌握地图', ['会了', '还欠', '先做'].every((x) => pgStatus.includes(x)) && /subjectState/.test(pgStatus) && /dueQueue/.test(pgStatus) && /errorQueue/.test(pgStatus) && /pg-map-row/.test(pgStatus), '三问卡 + 节点证据 + 薄弱 + 节律 + 最近课次');
const examMode = read(files.examMode);
ok('备考模式选择器完整', ['examState', 'examChecklist', 'examPaper'].every((x) => new RegExp('function\\s+' + x + '\\s*\\(').test(sel)) && /examPlan/.test(store) && /examOpen/.test(store), 'examState/examChecklist/examPaper + prefs');
ok('备考模式入口、范围地图与每日排序', /exam-toggle/.test(pgStatus) && /exam-mode\.js/.test(html) && /data-exam-panel/.test(examMode) && /exam-save/.test(examMode) && /exam-top/.test(examMode) && /exam-subjects-map/.test(examMode) && /examNow\.active/.test(sel), '学情入口 + 设置/地图/优先排序');
ok('备考回炉卷可做可结算、清单可导出', /exam-paper/.test(examMode) && /exam-checklist/.test(examMode) && /exam-paper/.test(read(files.actions)) && /exam-checklist/.test(read(files.actions)) && /exam-copy-checklist/.test(read(files.actions)) && /paper-settle/.test(practice) && /settlePaper/.test(practiceBank) && /exam_paper/.test(practiceBank), '回炉卷/结算事件/清单导出/复制');
ok('旧周报与离线报告仍在档案页签', ['台账周报', '导入周报 JSON', 'sz-assets-study-report-v1', '导出离线报告'].every((x) => pg.includes(x)), '旧入口未丢');

const actionsText = read(files.actions);
const metrics = read(files.metrics);
const palette = read(files.palette);
ok('备课包七段结构与缺项诚实', ['## 1. 本节目标与前后衔接', '## 2. 核心概念卡', '## 3. 易错点', '## 4. 方法与题型', '## 5. 例题与练习题', '## 6. 实验/模型', '## 7. 30 秒自测'].every((x) => sel.includes(x)) && /本节暂无/.test(sel) && /不编答案/.test(sel), '七段固定 + 缺项写本节暂无');
ok('备课包导出/复制/打印链路', /openPrepDrawer/.test(actionsText) && /prep-copy/.test(actionsText) && /prep-export/.test(actionsText) && /prep-print/.test(actionsText) && /prepDownload/.test(actionsText) && /prep-print-host/.test(read(files.css)) && /@media print/.test(read(files.css)), '抽屉预览 + 复制 + 导出 .md + 打印');
ok('备课包入口三处可达', /data-action="prep-open"/.test(lesson) && /data-action="prep-open"/.test(pgStatus) && /data-action="prep-open"/.test(examMode), '课次页「备」/学情节行「备」/备考模式「备」');
ok('命令面板学习动作', /开始 \/ 继续/.test(palette) && /翻到当前节/.test(palette) && /切学科/.test(palette) && /备课包/.test(palette) && /错题回炉/.test(palette) && /背 1 段/.test(palette) && /renderSearch/.test(palette) && /runHit/.test(palette) && /ensureShards/.test(palette) && /root\.searchHits = allHits/.test(palette), 'Ctrl+K 默认动作 + 节/题型/题号直达');
ok('本机指标埋点可关且不上传', /sz-learn-metrics-v1/.test(metrics) && /metricsOn/.test(store) && /不上传/.test(metrics) && /metrics-toggle/.test(metrics) && /metrics-reset/.test(metrics) && /data-action="metrics-open"/.test(pgStatus) && /metrics-export/.test(actionsText) && /metrics-copy/.test(actionsText), '可开关 + 可清空 + 本地存储');
ok('指标报告覆盖八项验收口径', ['定向时间', '启动点击数', '首屏决策数', '会话完成率', '到期闭环', '错题回炉', '提取时延', '恢复成功'].every((x) => metrics.includes(x)) && /不做排名/.test(metrics), '八项指标 + 不做排名');
ok('空态与错误态有重试和返回', /reload-page/.test(todayStart) && /重新加载/.test(todayStart) && /data-pr-act="retry"/.test(practice) && /重新加载/.test(practice) && /reload-page/.test(actionsText), '学习运行层不可用/题库加载失败可重试或回总览');

const subj = read(files.subject);
ok('学科目录移除重复只看必修一筛选', !subj.includes('subject-scope') && !subj.includes('只看必修一'), '无 subject-scope / 只看必修一按钮');
ok('学科起点卡与节状态', /sd-start/.test(subj) && /ls-start-sec/.test(subj) && /subjectState/.test(subj) && /nodeCount/.test(subj) && /ReadingOnly/.test(subj), '当前起点卡（当前节、过关节点、状态标签、阅读限定）');

const chrome = read(files.chrome);
ok('快捷记 Alt+M 与 Esc 退出专注', /bindLearningKeys/.test(chrome) && /toLowerCase\(\) !== 'm'/.test(chrome) && /quickNoteBtn/.test(chrome) && /focus-mode/.test(chrome) && /Escape/.test(chrome), 'chrome 全局快捷键');

const idxText = read(files.viewRegistry);
let contract = null, ownership = null;
try { contract = JSON.parse(read(files.contract)); } catch (e) { contract = null; }
try { ownership = JSON.parse(read(files.ownership)); } catch (e) { ownership = null; }
const unowned = !ownership || !(ownership.shared || []).includes('src/learning-store.js') || !(ownership.packages || []).some((p) => (p.files || []).includes('src/modules/lesson.js'));
const noContract = !contract || !(contract.modules || []).some((m) => m.id === 'view.lesson' && m.source && m.style && m.data && (m.acceptance || []).length);
ok('模块登记三处一致', /id:\s*'lesson'/.test(idxText) && !unowned && !noContract, 'modules.index / ownership / module-contract');

/* ---------- 行为夹具（D-01）：直接加载真实实现与数据，验证行为而非字符串 ---------- */
function fixtureBox() { const box = {}; box.window = box; box.globalThis = box; return vm.createContext(box); }
function fixtureRun(box, rel) { vm.runInContext(read(rel), box, { filename: rel }); }
const canon = (v) => { try { return JSON.parse(JSON.stringify(v)); } catch (e) { return String(v); } };
const beh = { self: false, known: false, section: false, strict: false, dual: false, metrics: false, oldDiff: false, error: '', detail: {} };
try {
  const dbox = fixtureBox();
  fixtureRun(dbox, 'data/map.js');
  fixtureRun(dbox, 'data/learning-index-SX.js');
  fixtureRun(dbox, 'data/learning-index-WL.js');
  const REAL_MAP = canon(dbox.WB_MAP || {});
  const SHARDS = canon(dbox.WB_LEARNING_SHARDS || {});
  Object.keys(SHARDS).forEach((code) => { (SHARDS[code].questions || []).forEach((q) => { q.status = 'needs-repair'; }); });
  const activeQ = (SHARDS.SX.questions || []).find((q) => q.id === 'GK2026-SX-06');
  if (activeQ) activeQ.status = 'active';
  function loadSel() {
    const box = fixtureBox(); box.WB = {};
    fixtureRun(box, 'src/learning-selectors.js');
    return box.WB.LearningSelectors;
  }
  function loadMetrics() {
    const box = fixtureBox(); box.WB = {};
    fixtureRun(box, 'src/learning-metrics.js');
    return box.WB.LearningMetrics;
  }
  const L = loadSel();
  const NOW = '2026-12-25T10:00:00+08:00';
  const baseOpts = (extra) => Object.assign({ store: null, map: REAL_MAP, shards: SHARDS, cards: [], labs: [], events: [], blocks: [], prefs: { minutes: 25, energy: 'mid', swap: 0 }, now: NOW, tasks: [], plan: [], review: {}, recite: {}, notes: [], active: null }, extra || {});
  let eseq = 0;
  const evt = (kind, refs, value, ts) => ({ id: 'chk_' + (++eseq), ts: ts || '2026-12-25T02:00:00.000Z', kind, refs: refs || {}, value: value === undefined ? null : value, sessionId: '' });
  const T2_REF = { questionId: 'GK2026-SX-06', subject: 'SX', secId: 'SX-4-2', typeId: 'SX-4-2-T2', title: 'GK2026-SX-06' };

  const legacySelf = evt('quiz_attempt', T2_REF, { correct: true, result: 'correct', mode: 'follow', self: true });
  const newSelf = evt('quiz_attempt', T2_REF, { correct: null, result: 'self', selfVerdict: 'pass', mode: 'follow', self: true });
  const selfWrongLegacy = evt('quiz_attempt', T2_REF, { correct: false, result: 'wrong', mode: 'follow', self: true });
  const objectiveRight = evt('quiz_attempt', T2_REF, { correct: true, result: 'correct', mode: 'paper', self: false });
  const stLegacySelf = L.sectionState('SX-4-2', baseOpts({ events: [legacySelf] }));
  const stNewSelf = L.sectionState('SX-4-2', baseOpts({ events: [newSelf] }));
  const t2Legacy = stLegacySelf.types.find((t) => t.id === 'SX-4-2-T2');
  const t2New = stNewSelf.types.find((t) => t.id === 'SX-4-2-T2');
  const selfErr = L.errorQueue(baseOpts({ events: [selfWrongLegacy] }));
  const stObjective = L.sectionState('SX-4-2', baseOpts({ events: [objectiveRight] }));
  const t2Objective = stObjective.types.find((t) => t.id === 'SX-4-2-T2');
  beh.self = t2Legacy.attempted === 0 && t2Legacy.passed === 0 && stLegacySelf.typePassed === 0 && t2New.attempted === 0 && t2New.passed === 0 && stNewSelf.typePassed === 0 && selfErr.length === 0 && t2Objective.attempted === 1 && t2Objective.passed === 1 && stObjective.typePassed === 1;

  const MINI_MAP = { subjects: [{ code: 'SX', name: '数学', chapters: [{ title: '测试章', sections: [{ id: 'SX-9-9', no: '9.9', title: '测试节', nodes: [{ k: 'N1', v: '' }] }] }] }] };
  const MINI_SHARD = { SX: { sections: { 'SX-9-9': { title: '测试节', types: [{ id: 'SX-9-9-T1', name: '测试型', nodeIds: ['N1'], questionIds: ['Q1'] }] } }, questions: [{ id: 'Q1', secId: 'SX-9-9', typeId: 'SX-9-9-T1', subject: 'SX', status: 'active' }] } };
  const MINI_REF = { questionId: 'Q1', subject: 'SX', secId: 'SX-9-9', typeId: 'SX-9-9-T1' };
  const knownEvents = [
    evt('block_step', { secId: 'SX-9-9', nodeId: 'N1' }, { step: 1, nodeId: 'N1', state: 'known' }, '2026-12-25T02:00:00.000Z'),
    evt('quiz_attempt', MINI_REF, { correct: null, result: 'self', selfVerdict: 'pass', mode: 'follow', self: true }, '2026-12-25T02:05:00.000Z')
  ];
  const stKnown = L.sectionState('SX-9-9', baseOpts({ map: MINI_MAP, shards: MINI_SHARD, events: knownEvents }));
  const kNode = stKnown.nodes[0];
  const stKnownPass = L.sectionState('SX-9-9', baseOpts({ map: MINI_MAP, shards: MINI_SHARD, events: knownEvents.concat([evt('quiz_attempt', MINI_REF, { correct: true, result: 'correct', mode: 'paper', self: false }, '2026-12-25T02:10:00.000Z')]) }));
  beh.known = kNode.state === '待验证' && kNode.label === '待验证（自评会了，未验证）' && stKnown.nodeSelfMarked === 1 && stKnown.nodePassed === 0 && stKnown.typePassed === 0 && stKnown.state === '在学' && stKnownPass.nodes[0].state === '过关' && stKnownPass.nodePassed === 1 && stKnownPass.typePassed === 1 && stKnownPass.state === '已过关';

  const wlNodes = ['接触力', '重力', '重心', '弹力', '胡克定律', '易错'];
  const wlKnown = wlNodes.map((n, i) => evt('block_step', { subject: 'WL', secId: 'WL-3-1', nodeId: n }, { step: 1, nodeId: n, state: 'known' }, '2026-12-25T08:0' + i + ':00.000Z'));
  const stWL = L.sectionState('WL-3-1', baseOpts({ events: wlKnown }));
  const stSXPartial = L.sectionState('SX-4-2', baseOpts({ events: [objectiveRight] }));
  beh.section = stWL.typeCount === 3 && stWL.nodeSelfMarked === 6 && stWL.nodePassed === 0 && stWL.typePassed === 0 && stWL.state === '在学' && stSXPartial.state === '待巩固' && stSXPartial.typePassed === 1 && stSXPartial.state !== '已过关';
  beh.detail.section = { wl: { typeCount: stWL.typeCount, nodeSelfMarked: stWL.nodeSelfMarked, nodePassed: stWL.nodePassed, typePassed: stWL.typePassed, state: stWL.state }, sx: { typePassed: stSXPartial.typePassed, state: stSXPartial.state } };

  const noneShards = canon(SHARDS);
  const noneQ = (noneShards.SX.questions || []).find((q) => q.id === 'GK2026-SX-06');
  if (noneQ) noneQ.status = 'needs-repair';
  const stNone = L.sectionState('SX-4-2', baseOpts({ shards: noneShards, events: [objectiveRight] }));
  beh.strict = stNone.types.find((t) => t.id === 'SX-4-2-T2').count === 0 && stNone.typePassed === 0 && stNone.state !== '已过关';

  function suite(Lx, arg) {
    return {
      sectionState: Lx.sectionState('SX-4-2', arg), subjectState: Lx.subjectState('SX', arg),
      dueQueue: Lx.dueQueue(arg), errorQueue: Lx.errorQueue(arg),
      prepPack: Lx.prepPack('SX-4-2', arg), prepPackMarkdown: Lx.prepPackMarkdown('SX-4-2', arg),
      examState: Lx.examState(arg), examChecklist: Lx.examChecklist(arg), examPaper: Lx.examPaper(arg),
      nextActions: Lx.nextActions(arg), overview: Lx.overview(arg), summary: Lx.summary(arg),
      quickLow: Lx.quickAction('low', arg), quickPreview: Lx.quickAction('preview', arg), quickError: Lx.quickAction('error', arg)
    };
  }
  const dualEvents = [
    evt('block_step', { secId: 'SX-4-2', nodeId: '定义 y=aˣ' }, { step: 1, nodeId: '定义 y=aˣ', state: 'seen' }, '2026-12-25T01:05:00.000Z'),
    evt('quiz_attempt', T2_REF, { correct: false, result: 'wrong', mode: 'paper', self: false }, '2026-12-25T01:10:00.000Z'),
    evt('quiz_attempt', T2_REF, { correct: true, result: 'correct', mode: 'paper', self: false }, '2026-12-25T01:15:00.000Z')
  ];
  const dualOpts = baseOpts({ events: dualEvents, templates: { list: [{ id: 'T1', s: 'SX', kind: '阅读', title: '模板', items: ['a', 'b'] }] } });
  const dualCtx = L.gather(dualOpts);
  const rOpts = suite(L, dualOpts), rWrap = suite(L, { _ctx: dualCtx }), rCtx = suite(L, dualCtx);
  const pbox = fixtureBox(); pbox.WB = {};
  pbox.localStorage = { getItem() { throw new Error('localStorage touched'); }, setItem() { throw new Error('localStorage touched'); } };
  pbox.WB.learningState = { slotsForToday() { throw new Error('global slots touched'); } };
  fixtureRun(pbox, 'src/learning-selectors.js');
  const LP = pbox.WB.LearningSelectors;
  beh.dual = isDeepStrictEqual(canon(rWrap), canon(rOpts)) && isDeepStrictEqual(canon(rCtx), canon(rOpts)) && isDeepStrictEqual(canon(LP.sectionState('SX-4-2', { _ctx: dualCtx })), canon(rOpts.sectionState)) && isDeepStrictEqual(canon(suite(LP, { _ctx: dualCtx })), canon(rOpts));

  const M = loadMetrics();
  const mref = { questionId: 'GK2026-SX-06', subject: 'SX', secId: 'SX-4-2', typeId: 'SX-4-2-T2' };
  const T0 = Date.parse('2026-12-25T02:00:00.000Z');
  const at = (h) => new Date(T0 + h * 3600 * 1000).toISOString();
  const retry = (events) => { const rep = M.report({ events, blocks: [] }); const row = (rep.rows || []).find((r) => r.id === 'retry48'); return row ? row.value : null; };
  const rLegacy = retry([evt('quiz_attempt', mref, { correct: false, result: 'wrong', mode: 'paper', self: false }, at(0)), evt('quiz_attempt', mref, { correct: true, result: 'correct', mode: 'follow', self: true }, at(1))]);
  const rNew = retry([evt('quiz_attempt', mref, { correct: false, result: 'wrong', mode: 'paper', self: false }, at(0)), evt('quiz_attempt', mref, { correct: null, result: 'self', selfVerdict: 'pass', mode: 'follow', self: true }, at(1))]);
  const rObject = retry([evt('quiz_attempt', mref, { correct: false, result: 'wrong', mode: 'paper', self: false }, at(0)), evt('quiz_attempt', mref, { correct: true, result: 'correct', mode: 'follow', self: false }, at(2))]);
  const rOnlySelf = retry([evt('quiz_attempt', mref, { correct: false, result: 'wrong', mode: 'follow', self: true }, at(0)), evt('quiz_attempt', mref, { correct: null, result: 'self', selfVerdict: 'keep', mode: 'follow', self: true }, at(1))]);
  beh.metrics = rLegacy === '0 / 1（0%）' && rNew === '0 / 1（0%）' && rObject === '1 / 1（100%）' && rOnlySelf === '暂无样本';
  beh.detail.metrics = { legacySelf: rLegacy, newSelf: rNew, objective: rObject, onlySelf: rOnlySelf };

  const legacyOldCorrect = (ev) => !!(ev && ev.kind === 'quiz_attempt' && ev.value && ev.value.correct === true);
  beh.oldDiff = legacyOldCorrect(legacySelf) === true && legacyOldCorrect(selfWrongLegacy) === false && stLegacySelf.typePassed === 0 && selfErr.length === 0;
} catch (e) { beh.error = (e && e.message) || String(e); }
ok('行为夹具：self 不计答对（旧/新写法，客观题回归锁）', beh.self, beh.error || '旧写法 correct:true+self 与新写法 result:self 均不计 attempted/passed/errorQueue；客观答对照常过关');
ok('行为夹具：known 不等过关（known+自评节点待验证）', beh.known, beh.error || 'block_step known + 自评：节点待验证、nodeSelfMarked=1、nodePassed=0、typePassed=0；客观答对后才过关');
ok('行为夹具：整节状态看证据（0 题/部分证据不算已过关）', beh.section, beh.error || JSON.stringify(beh.detail.section || {}));
ok('行为夹具：严格 active（非 active 题答对不得推进）', beh.strict, beh.error || 'SX-4-2 全 needs-repair 时 T2.count=0、typePassed=0、非已过关');
ok('行为夹具：双入口 ctx/opts 一致且不读全局', beh.dual, beh.error || 'opts / {_ctx:gather(opts)} / 直传 ctx 深度相等；毒化 localStorage/learningState 的 {_ctx} 结果一致');
ok('行为夹具：metrics 不把 self 当答对/重试', beh.metrics, beh.error || JSON.stringify(beh.detail.metrics || {}));
ok('行为夹具：旧实现判别会失败（对照）', beh.oldDiff, beh.error || '旧判别 correct===true 会把 legacy self 计为答对，新夹具断言其 typePassed=0/errorQueue=0，故旧实现必失败');

/* ---------- 行为夹具（D-02）：快照/导出/离线报告/metrics 与事件写入即时一致 ---------- */
let d02 = { snap: false, exp: false, live: false, offline: false, metrics: false, error: '' };
try {
  const sbox = fixtureBox();
  const mem = {};
  sbox.localStorage = { getItem(k) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; }, setItem(k, v) { mem[k] = String(v); }, removeItem(k) { delete mem[k]; } };
  sbox.dispatchEvent = () => {};
  sbox.CustomEvent = function (type, opts) { this.type = type; this.detail = opts && opts.detail; };
  sbox.WB = { register: () => {} };
  fixtureRun(sbox, 'src/learning-store.js');
  fixtureRun(sbox, 'src/learning-selectors.js');
  fixtureRun(sbox, 'src/learning-metrics.js');
  fixtureRun(sbox, 'src/modules/progress.js');
  const ST = sbox.WB.LearningStore, PV = sbox.WB.progressView, M2 = sbox.WB.LearningMetrics;
  const nowMs = Date.now();
  const iso = (h) => new Date(nowMs - h * 3600 * 1000).toISOString();
  const qref = { questionId: 'GK2026-SX-06', subject: 'SX', secId: 'SX-4-2', typeId: 'SX-4-2-T2' };
  const q2ref = { questionId: 'D02-OBJ-2', subject: 'SX', secId: 'SX-4-2', typeId: 'SX-4-2-T1' };
  ST.append({ kind: 'quiz_attempt', ts: iso(3), refs: qref, value: { correct: false, result: 'wrong', mode: 'paper', self: false } });
  ST.append({ kind: 'quiz_attempt', ts: iso(2), refs: qref, value: { correct: true, result: 'correct', mode: 'follow', self: true } });
  ST.append({ kind: 'quiz_attempt', ts: iso(1), refs: qref, value: { correct: null, result: 'self', selfVerdict: 'pass', mode: 'follow', self: true } });
  ST.append({ kind: 'quiz_attempt', ts: iso(0.5), refs: q2ref, value: { correct: true, result: 'correct', mode: 'paper', self: false } });
  ST.append({ kind: 'block_step', ts: iso(0.4), refs: { secId: 'SX-4-2', nodeId: '定义 y=aˣ' }, value: { step: 1, nodeId: '定义 y=aˣ', state: 'seen' } });
  ST.putBlock({ id: 'blk_d02', status: 'done', createdAt: iso(0.3), updatedAt: iso(0.2), finishedAt: iso(0.2), targetRefs: { secId: 'SX-4-2', subject: 'SX' }, title: '学习 D-02' });
  const snap1 = PV.snapshot();
  d02.snap = snap1.ledger.eventsCount === 5 && snap1.ledger.activityCount === 5 && snap1.ledger.eventsToday === 5 && snap1.ledger.blocksCount === 1 && snap1.ledger.blocksToday === 1 && snap1.ledger.objectiveCorrectQuestions === 1 && snap1.learning && snap1.learning.eventsCount === 5 && snap1.learning.blocksWeek === 1;
  const exp1 = PV.exportData();
  const ins1 = ST.inspectExport(exp1);
  d02.exp = exp1.schema === 'workbench/learning-export/v1' && Array.isArray(exp1.events) && exp1.events.length === 5 && Array.isArray(exp1.blocks) && exp1.blocks.length === 1 && !!exp1.prefs && typeof exp1.prefs === 'object' && exp1.session === null && exp1.projection && exp1.projection.eventCount === 5 && exp1.summary && exp1.snapshot && exp1.snapshot.ledger.eventsCount === 5 && ins1.ok === true && ins1.counts.events === 5 && ins1.counts.blocks === 1;
  ST.append({ kind: 'quiz_attempt', ts: iso(0), refs: qref, value: { correct: null, result: 'self', selfVerdict: 'keep', mode: 'follow', self: true } });
  const snap2 = PV.snapshot();
  const exp2 = PV.exportData();
  d02.live = snap2.ledger.eventsCount === 6 && snap2.ledger.activityCount === 6 && snap2.ledger.objectiveCorrectQuestions === 1 && exp2.events.length === 6 && snap2.learning.eventsCount === 6;
  const html = PV.offlineReportHtml();
  const m = html.match(/<script type="application\/json" id="report-data">([\s\S]*?)<\/script>/);
  let rep = null;
  try { rep = m ? JSON.parse(m[1]) : null; } catch (e) { rep = null; }
  d02.offline = /学习事件与块/.test(html) && /学习事件账本/.test(html) && !!rep && rep.schema === 'workbench/progress-offline-report/v1' && Array.isArray(rep.events) && rep.events.length === 6 && Array.isArray(rep.blocks) && rep.blocks.length === 1 && rep.projection && rep.projection.eventCount === 6 && rep.snapshot && rep.snapshot.ledger.eventsCount === 6 && rep.snapshot.ledger.objectiveCorrectQuestions === 1 && !!rep.summary;
  const mrep = M2.report({ events: ST.readEvents(), blocks: ST.readBlocks() });
  const mr = (mrep.rows || []).find((r) => r.id === 'retry48');
  d02.metrics = mrep.ledger && mrep.ledger.eventsCount === 6 && mrep.ledger.objectiveCorrectQuestions === 1 && mrep.ledger.blocksCount === 1 && mr && mr.value === '0 / 1（0%）';
  d02.detail = { snap: snap1.ledger, exp: { events: exp1.events.length, blocks: exp1.blocks.length, schema: exp1.schema }, live: snap2.ledger, offline: rep && { events: rep.events.length, blocks: rep.blocks.length, schema: rep.schema }, metrics: { ledger: mrep.ledger, retry: mr && mr.value } };
} catch (e) { d02.error = (e && e.message) || String(e); }
ok('行为夹具：事件写入后 progress 快照即时一致（events/blocks）', d02.snap, d02.error || JSON.stringify(d02.detail && d02.detail.snap || {}));
ok('行为夹具：exportAll/exportData 含全量字段且可校验回读', d02.exp, d02.error || JSON.stringify(d02.detail && d02.detail.exp || {}));
ok('行为夹具：追加事件后快照/导出即时刷新且 self 不抬高答对数', d02.live && d02.offline, d02.error || JSON.stringify({ live: d02.detail && d02.detail.live, offline: d02.detail && d02.detail.offline }));
ok('行为夹具：metrics 在 self 场景下不显示答对/回炉虚高', d02.metrics, d02.error || JSON.stringify(d02.detail && d02.detail.metrics || {}));

/* ---------- 阶段包最小切片（WP-0）：纯函数判定、容量调度与单一源读取 ---------- */
const spChecks = { ok: false, detail: '', error: '' };
try {
  const spFiles = ['data/stage-pack.js', 'src/schedule-engine.js', 'src/stage-pack.js'];
  const spMissing = spFiles.filter((p) => !fs.existsSync(path.join(APP, p)));
  const spHtml = read('index.html');
  const spTodayPos = spHtml.indexOf('src/today-start.js');
  const spEnginePos = spHtml.indexOf('src/schedule-engine.js');
  const spStagePos = spHtml.indexOf('src/stage-pack.js');
  const spOrderOk = spHtml.indexOf('data/stage-pack.js') > 0 && spStagePos > 0 && spEnginePos > 0 &&
    spHtml.indexOf('data/stage-pack.js') < spEnginePos && spEnginePos < spStagePos && spStagePos < spTodayPos;
  const feSrc = read('src/final-exam.js');
  const tsSrc = read('src/today-start.js');
  const spBox = fixtureBox();
  spBox.WB = {};
  fixtureRun(spBox, 'data/stage-pack.js');
  fixtureRun(spBox, 'src/review-engine.js');
  fixtureRun(spBox, 'src/schedule-engine.js');
  fixtureRun(spBox, 'src/stage-pack.js');
  const SP = spBox.WB.StagePack;
  const PACK = spBox.WB_STAGE_PACK;
  const qEv = (qid, correct, ts) => Object.assign({ id: 'ev-' + qid + '-' + (ts || 'nots'), kind: 'quiz_attempt', refs: { secId: 'SX-4-4', questionId: qid }, value: { correct: correct, result: correct ? 'correct' : 'wrong' } }, ts ? { ts: ts } : {});
  const selfOnly = SP.judge(SP.evidenceStats([
    { kind: 'quiz_attempt', refs: { secId: 'SX-4-4', questionId: 'self-1' }, value: { self: true, correct: true, selfVerdict: 'pass' } }
  ], 'SX-4-4'), PACK.passLine.section);
  const ev20 = [];
  for (let i = 0; i < 20; i++) ev20.push(qEv('obj-' + i, i < 16, '2026-12-20T10:' + String(i).padStart(2, '0') + ':00+08:00'));
  const i01 = SP.judge(SP.evidenceStats(ev20, 'SX-4-4'), PACK.passLine.section);
  const i02 = SP.judge(SP.evidenceStats(ev20.slice().reverse(), 'SX-4-4'), PACK.passLine.section);
  const ev10 = [];
  for (let i = 0; i < 10; i++) ev10.push(qEv('ten-' + i, true, '2026-12-21T10:00:00+08:00'));
  const i03 = SP.judge(SP.evidenceStats(ev10, 'SX-4-4'), PACK.passLine.section);
  const i04 = SP.judge(SP.evidenceStats([], 'SX-4-4'), PACK.passLine.section);
  const evSelfFalse = [];
  for (let i = 0; i < 10; i++) evSelfFalse.push({ id: 'sf-' + i, kind: 'quiz_attempt', ts: '2026-12-21T11:00:00+08:00', refs: { secId: 'SX-4-4', questionId: 'sfq-' + i }, value: { self: false, selfVerdict: 'keep', correct: true, result: 'correct' } });
  const i05 = SP.judge(SP.evidenceStats(evSelfFalse, 'SX-4-4'), PACK.passLine.section);
  const evAnon = [];
  for (let i = 0; i < 20; i++) evAnon.push({ id: 'an-' + i, kind: 'quiz_attempt', ts: '2026-12-21T12:00:00+08:00', refs: { secId: 'SX-4-4' }, value: { correct: true, result: 'correct' } });
  const i06 = SP.judge(SP.evidenceStats(evAnon, 'SX-4-4'), PACK.passLine.section);
  const statusHalf = {};
  for (let i = 0; i < 20; i++) statusHalf['obj-' + i] = i < 5 ? 'active' : 'needs-repair';
  const i07stats = SP.evidenceStats(ev20, 'SX-4-4', { itemStatus: statusHalf });
  const i07 = SP.judge(i07stats, PACK.passLine.section);
  const statusNone = {};
  for (let i = 0; i < 20; i++) statusNone['obj-' + i] = 'quarantined';
  const a10 = SP.judge(SP.evidenceStats(ev20, 'SX-4-4', { itemStatus: statusNone }), PACK.passLine.section);
  const evRelearn = ev20.slice();
  for (let i = 16; i < 20; i++) evRelearn.push(qEv('obj-' + i, true, '2026-12-20T12:00:00+08:00'));
  const pass20 = SP.judge(SP.evidenceStats(evRelearn, 'SX-4-4'), PACK.passLine.section);
  const ev5 = [0, 1, 2, 3, 4].map((i) => qEv('w-' + i, i < 3, null));
  const relearn5 = SP.judge(SP.evidenceStats(ev5, 'SX-4-4'), PACK.passLine.section);
  const oneRight = SP.judge(SP.evidenceStats([qEv('one', true, null)], 'SX-4-4'), PACK.passLine.section);
  const retryLate = SP.evidenceStats([
    qEv('late-1', false, '2026-12-20T10:00:00+08:00'),
    qEv('late-1', true, '2026-12-23T10:00:00+08:00'),
    qEv('late-1', false, '2026-12-23T11:00:00+08:00')
  ], 'SX-4-4');
  const explicitRelearn = SP.evidenceStats([
    qEv('er-1', false, '2026-12-20T10:00:00+08:00'),
    { id: 'er-1-retest', kind: 'quiz_attempt', ts: '2026-12-25T10:00:00+08:00', refs: { secId: 'SX-4-4', questionId: 'er-1' }, value: { correct: true, result: 'correct', mode: 'relearn' } },
    qEv('er-1', false, '2026-12-26T10:00:00+08:00')
  ], 'SX-4-4');
  const retryHit = SP.evidenceStats([
    qEv('hit-1', false, '2026-12-20T10:00:00+08:00'),
    qEv('hit-1', true, '2026-12-20T11:00:00+08:00'),
    qEv('hit-1', false, '2026-12-21T10:00:00+08:00')
  ], 'SX-4-4');
  const explicitClean = SP.evidenceStats([
    qEv('ec-1', false, '2026-12-20T10:00:00+08:00'),
    { id: 'ec-1-retest', kind: 'quiz_attempt', ts: '2026-12-25T10:00:00+08:00', refs: { secId: 'SX-4-4', questionId: 'ec-1' }, value: { correct: true, result: 'correct', mode: 'relearn' } }
  ], 'SX-4-4');
  const retryClean = SP.evidenceStats([
    qEv('rc-1', false, '2026-12-20T10:00:00+08:00'),
    qEv('rc-1', true, '2026-12-20T11:00:00+08:00')
  ], 'SX-4-4');
  const p25a = SP.plan(PACK, { events: [], minutes: 25, energy: 'mid', today: '2026-12-27' });
  const p25b = SP.plan(PACK, { events: [], minutes: 25, energy: 'mid', today: '2026-12-27' });
  const p15 = SP.plan(PACK, { events: [], minutes: 15, energy: 'mid', today: '2026-12-27' });
  const p5 = SP.plan(PACK, { events: [], minutes: 5, energy: 'mid', today: '2026-12-27' });
  const plow = SP.plan(PACK, { events: [], minutes: 25, energy: 'low', today: '2026-12-27' });
  const pPass = SP.plan(PACK, { events: evRelearn, minutes: 25, energy: 'mid', today: '2026-12-27' });
  const pRelearn = SP.plan(PACK, { events: ev5, minutes: 15, energy: 'mid', today: '2026-12-27' });
  const ex0 = spBox.WB_STAGE_PACK.window.examDate;
  const ex0Parts = ex0.split('-').map(Number);
  const exShift = new Date(ex0Parts[0], ex0Parts[1] - 1, ex0Parts[2] + 3);
  const ex1 = exShift.getFullYear() + '-' + String(exShift.getMonth() + 1).padStart(2, '0') + '-' + String(exShift.getDate()).padStart(2, '0');
  const pExam = (() => {
    const save = spBox.WB_STAGE_PACK.window.examDate;
    spBox.WB_STAGE_PACK.window.examDate = ex1;
    const v = SP.plan(spBox.WB_STAGE_PACK, { events: [], minutes: 25, energy: 'mid', today: '2026-12-27' });
    spBox.WB_STAGE_PACK.window.examDate = save;
    return v;
  })();
  const examLiteral = spBox.WB_STAGE_PACK.window.examDate;
  const literalFiles = [];
  (function walk(dir, rel) {
    for (const name of fs.readdirSync(dir, { withFileTypes: true })) {
      if (name.name === 'node_modules' || name.name === 'scripts' || name.name === 'dist' || name.name === 'build') continue;
      const full = path.join(dir, name.name);
      const r = rel ? rel + '/' + name.name : name.name;
      if (name.isDirectory()) { walk(full, r); continue; }
      if (!/\.(js|mjs|html|json|css)$/.test(name.name)) continue;
      const txt = fs.readFileSync(full, 'utf8');
      if (txt.includes(examLiteral)) literalFiles.push(r);
    }
  })(APP, '');
  const checks = {
    files: spMissing.length === 0,
    order: spOrderOk,
    consumers: /WB_STAGE_PACK/.test(feSrc) && /WB\.StagePack/.test(tsSrc) && /stageSlide/.test(tsSrc) && /data-stage-code/.test(tsSrc),
    selfIgnored: selfOnly.state === '未学' && selfOnly.stats.attempts === 0 && selfOnly.stats.selfCount === 1,
    i01RelearnGate: i01.state === '需回炉' && i01.reasonCode === 'KEEP_RELEARN' && i01.stats.relearnPending === 4,
    i02Order: JSON.stringify(i01) === JSON.stringify(i02),
    i03Learning: i03.state === '在学' && i03.reasonCode === 'IN_PROGRESS',
    i04Unlearned: i04.state === '未学' && i04.reasonCode === 'EVIDENCE_MISSING',
    i05SelfFalse: i05.stats.attempts === 10 && i05.stats.selfCount === 0 && i05.state === '在学',
    i06Anon: i06.state === '未学' && i06.stats.attempts === 0 && i06.stats.anonCount === 20,
    i07Inactive: i07stats.attempts === 5 && i07stats.inactiveCount === 15 && i07.state === '在学',
    a10ZeroActive: a10.state === '未学' && a10.stats.attempts === 0,
    passRule: pass20.state === '已过关' && pass20.reasonCode === 'PASS_OBJECTIVE' && pass20.stats.wrong === 0 && pass20.stats.relearnPending === 0 && pass20.passedAt === '2026-12-20' && pass20.evidenceRefs.length === 20 && pass20.evidenceRefs.every((x) => /^ev-obj-/.test(x)),
    relearnRule: relearn5.state === '需回炉' && relearn5.reasonCode === 'KEEP_RELEARN',
    insufficient: oneRight.state === '在学' && oneRight.reasonCode === 'IN_PROGRESS',
    retryWindow: retryLate.relearnPending === 1 && retryLate.relearnPassed === 0 && explicitRelearn.relearnPending === 1 && explicitRelearn.relearnPassed === 0 && retryHit.relearnPending === 1 && retryHit.relearnPassed === 0 && explicitClean.relearnPending === 0 && explicitClean.wrong === 0 && explicitClean.correct === 1 && retryClean.relearnPending === 0 && retryClean.wrong === 0 && retryClean.correct === 1,
    capacity: p25a.items.length === 2 && p25a.capacityMin === 25 && p15.items.length === 1 && p5.items.length === 1 && p5.items[0].reasonCode === 'R5_MIN_LOOP' && plow.items.length === 1 && plow.items[0].reasonCode === 'R5_MIN_LOOP',
    deterministic: JSON.stringify(p25a) === JSON.stringify(p25b) && p25a.items.every((x) => !!x.reasonCode),
    states: pPass.items.length === 1 && pPass.items[0].reasonCode === 'R1_DUE_REVIEW' && pRelearn.items.length === 1 && pRelearn.items[0].reasonCode === 'R2_RELEARN',
    reviewQueue: pPass.reviewQueue.length === 1 && pPass.reviewQueue[0].due === '2026-12-21' && pPass.reviewQueue[0].kind === 'due' && p25a.reviewQueue.length === 0,
    examSource: p25a.exam.date === ex0 && p25a.examDays === SP.daysUntil(ex0, '2026-12-27') && pExam.exam.date === ex1 && pExam.examDays === SP.daysUntil(ex1, '2026-12-27') && pExam.examDays === p25a.examDays + 3,
    examSingleSource: literalFiles.length === 1 && literalFiles[0] === 'data/stage-pack.js'
  };
  spChecks.ok = Object.values(checks).every(Boolean);
  spChecks.detail = JSON.stringify({
    checks,
    p25: p25a.items.map((x) => x.reasonCode), p15: p15.items.map((x) => x.reasonCode),
    p5: p5.items.map((x) => x.reasonCode), pass: pPass.items.map((x) => x.reasonCode),
    relearn: pRelearn.items.map((x) => x.reasonCode), self: selfOnly.state, examDays: p25a.examDays, literalFiles
  });
} catch (e) { spChecks.error = (e && e.message) || String(e); }
ok('阶段包最小切片：单一源、纯函数判定与容量调度（WP-0）', spChecks.ok, spChecks.error || spChecks.detail);

/* ---------- 阶段作战台英雄位（WP-2）：阶段包三支进度 + 定位 + 五视角渲染 ---------- */
const scChecks = { ok: false, detail: '', error: '' };
try {
  const scFiles = ['data/stage-pack.js', 'src/schedule-engine.js', 'src/stage-pack.js', 'src/stage-console.js', 'src/modules/progress.js', 'src/learning-store.js', 'src/actions.js', 'styles/module-progress.css', 'index.html'];
  const scMissing = scFiles.filter((p) => !fs.existsSync(path.join(APP, p)));
  const scHtml = read('index.html');
  const scPos = scHtml.indexOf('src/stage-console.js');
  const scOrder = scPos > 0 && scHtml.indexOf('src/stage-pack.js') < scPos && scPos < scHtml.indexOf('src/modules/progress.js');
  const scProgress = read('src/modules/progress.js');
  const scActions = read('src/actions.js');
  const scStore = read('src/learning-store.js');
  const scCss = read('styles/module-progress.css');
  const scBox = fixtureBox();
  scBox.WB = {};
  fixtureRun(scBox, 'data/final-exam.js');
  fixtureRun(scBox, 'data/stage-pack.js');
  fixtureRun(scBox, 'src/review-engine.js');
  fixtureRun(scBox, 'src/schedule-engine.js');
  fixtureRun(scBox, 'src/stage-pack.js');
  fixtureRun(scBox, 'src/stage-console.js');
  const SC = scBox.WB.StageConsole;
  const SPack = scBox.WB.StagePack;
  const P = scBox.WB_STAGE_PACK;
  const FE = scBox.WB_FINAL_EXAM;
  const plan25 = SPack.plan(P, { events: [], minutes: 25, energy: 'mid', today: '2026-12-27' });
  const m25 = SC.buildModel({ pack: P, finalExam: FE, plan: plan25, prefs: {}, summary: { eventCount: 0 }, due: [], errors: [], today: '2026-12-27' });
  const mToday = SC.buildModel({ pack: P, finalExam: FE, plan: plan25, prefs: { stageView: 'today' }, summary: { eventCount: 3 }, due: [{ id: 'd1' }, { id: 'd2' }], errors: [{ id: 'e1' }], today: '2026-12-27' });
  const mInvalid = SC.buildModel({ pack: P, finalExam: FE, plan: plan25, prefs: { stageView: 'nope' }, today: '2026-12-27' });
  const mYw = SC.buildModel({ pack: P, finalExam: FE, plan: plan25, prefs: { stageView: 'yuwen' }, today: '2026-12-27' });
  const mSec = SC.buildModel({ pack: P, finalExam: FE, plan: plan25, prefs: { stageView: 'sections' }, today: '2026-12-27' });
  const mYy = SC.buildModel({ pack: P, finalExam: FE, plan: plan25, prefs: { stageView: 'yingyu' }, today: '2026-12-27' });
  const mOver = SC.buildModel({ pack: P, finalExam: FE, plan: plan25, prefs: { stageView: 'overview' }, today: '2026-12-27' });
  const hero = SC.renderHero(m25);
  const heroToday = SC.renderHero(mToday);
  const heroYw = SC.renderHero(mYw);
  const heroSec = SC.renderHero(mSec);
  const heroYy = SC.renderHero(mYy);
  const heroOver = SC.renderHero(mOver);
  const chk = {
    files: scMissing.length === 0,
    order: scOrder,
    wired: /WB\.StageConsole/.test(scProgress) && /stage-view/.test(scActions) && /stageView/.test(scStore) && /\[data-wb-module="progress"\] \.pg-console/.test(scCss),
    noNav: !/data-nav="[^"]*stage/.test(hero) && !/rail-main/.test(hero),
    model: m25.schema === 'workbench/stage-console/v1' && m25.baseline.total === 112 && m25.baseline.learned === 47 && m25.baseline.pct === 42 && m25.branches.length === 3 && m25.branches[0].total === 82 && m25.branches[1].total === 22 && m25.branches[2].total === 8 && m25.examDays === SPack.daysUntil(P.window.examDate, '2026-12-27') && m25.itemCount === 2 && m25.capacityMin === 25 && m25.finalExam.progress.rows.length === 6,
    defaults: m25.activeView === 'overview' && mInvalid.activeView === 'overview' && mToday.activeView === 'today' && mToday.dueCount === 2 && mToday.errorCount === 1 && mToday.eventCount === 3,
    heroBase: /data-pg-console/.test(hero) && /data-stage-view="overview"/.test(hero) && /data-branch="sections"/.test(hero) && /data-branch="yuwen"/.test(hero) && /data-branch="yingyu"/.test(hero) && /data-stage-ledger="capacity"/.test(hero) && (hero.match(/data-action="stage-view"/g) || []).length === 5 && /阶段作战台/.test(hero),
    overview: /data-stage-subject="SX"/.test(heroOver) && /data-stage-subject="YY"/.test(heroOver) && /看全科/.test(heroOver) && /六科总览/.test(heroOver),
    sections: /data-stage-subject="SX"/.test(heroSec) && /data-stage-item="SX-4-4-read"/.test(heroSec) && /待学 9 节/.test(heroSec) && /四科逐节/.test(heroSec),
    yuwen: /data-subject="YW"/.test(heroYw) && /16 篇必背/.test(heroYw) && /信息类/.test(heroYw) && /语文题型/.test(heroYw),
    yingyu: /data-subject="YY"/.test(heroYy) && /198 词/.test(heroYy) && /读后续写/.test(heroYy) && /英语题型/.test(heroYy),
    today: /data-stage-judge="未学"/.test(heroToday) && /data-stage-reason="EVIDENCE_MISSING"/.test(heroToday) && /data-stage-item="SX-4-4-read"/.test(heroToday) && /先清到期 2 张/.test(heroToday) && /错题回炉 1 题/.test(heroToday)
  };
  const lsBox = fixtureBox();
  const mem = {};
  lsBox.localStorage = { getItem(k) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; }, setItem(k, v) { mem[k] = String(v); }, removeItem(k) { delete mem[k]; } };
  lsBox.WB = { register: () => {} };
  fixtureRun(lsBox, 'src/learning-store.js');
  const LST = lsBox.WB.LearningStore;
  const pDefault = LST.readPrefs().stageView;
  LST.savePrefs({ stageView: 'today' });
  const pSaved = LST.readPrefs().stageView;
  LST.savePrefs({ stageView: 'bad-value' });
  const pBad = LST.readPrefs().stageView;
  chk.prefs = pDefault === 'overview' && pSaved === 'today' && pBad === 'overview';
  scChecks.ok = Object.values(chk).every(Boolean);
  scChecks.detail = JSON.stringify({ checks: chk, baseline: m25.baseline, branches: m25.branches.map((b) => b.total), items: m25.items.map((x) => x.reasonCode) });
} catch (e) { scChecks.error = (e && e.message) || String(e); }
ok('阶段作战台英雄位：阶段包三支进度 + 五视角渲染 + 偏好持久（WP-2）', scChecks.ok, scChecks.error || scChecks.detail);

/* ---------- 调度引擎 v1（WP-3）：Stage + Mastery + Review + Capacity → todayPlan ---------- */
const seChecks = { ok: false, detail: '', error: '' };
try {
  const seFiles = ['src/schedule-engine.js', 'src/stage-pack.js', 'src/today-start.js', 'src/stage-console.js', 'index.html'];
  const seMissing = seFiles.filter((p) => !fs.existsSync(path.join(APP, p)));
  const enBox = fixtureBox();
  enBox.WB = {};
  fixtureRun(enBox, 'src/schedule-engine.js');
  const SE = enBox.WB.ScheduleEngine;
  const stage2 = {
    id: 'g2-test', version: 'test', currentUnitId: 'U1',
    units: [
      {
        unitId: 'U1', subjectCode: 'SX', subjectName: '数学', title: '4.4 对数函数', href: '#lesson/U1',
        items: [
          { id: 'U1-read', title: '读课本', shortTitle: '读', kind: 'learn', minutes: 10 },
          { id: 'U1-drill', title: '基础题', shortTitle: '练', kind: 'practice', minutes: 15 }
        ],
        review: { id: 'U1-review', title: '复测', shortTitle: '复测', kind: 'review', minutes: 5 },
        minLoop: { id: 'U1-min', title: '最小闭环', shortTitle: '5 分钟', kind: 'min-loop', minutes: 5 }
      },
      {
        unitId: 'U2', subjectCode: 'SX', subjectName: '数学', title: '4.5 函数应用', href: '#lesson/U2',
        items: [{ id: 'U2-read', title: '读 4.5 课本', shortTitle: '读 4.5', kind: 'learn', minutes: 10 }]
      }
    ]
  };
  const reviewDue = { due: [{ unitId: 'U1', taskId: 'U1-review', title: '复测：2 道基础题', shortTitle: '到期复测', kind: 'review', minutes: 15 }], errors: [] };
  const masteryU1Not = { U1: { state: '不会', reasonCode: 'EVIDENCE_MISSING', detail: '无客观作答' } };
  const before = JSON.stringify({ stage2, masteryU1Not, reviewDue });
  const cap15 = SE.todayPlan({ stage: stage2, mastery: masteryU1Not, review: reviewDue, capacity: { minutes: 15, energy: 'mid' }, today: '2026-12-27' });
  const cap15b = SE.todayPlan({ stage: stage2, mastery: masteryU1Not, review: reviewDue, capacity: { minutes: 15, energy: 'mid' }, today: '2026-12-27' });
  const cap25 = SE.todayPlan({ stage: stage2, mastery: masteryU1Not, review: reviewDue, capacity: { minutes: 25, energy: 'mid' }, today: '2026-12-27' });
  const errPlan = SE.todayPlan({ stage: stage2, mastery: masteryU1Not, review: { due: [], errors: [{ unitId: 'U1', questionId: 'q1' }] }, capacity: { minutes: 25, energy: 'mid' }, today: '2026-12-27' });
  const nextPlan = SE.todayPlan({ stage: stage2, mastery: { U1: { state: '会' }, U2: { state: '不会' } }, review: { due: [], errors: [] }, capacity: { minutes: 25, energy: 'mid' }, today: '2026-12-27' });
  const lowNoR1 = SE.todayPlan({ stage: stage2, mastery: masteryU1Not, review: { due: [], errors: [] }, capacity: { minutes: 5, energy: 'mid' }, today: '2026-12-27' });
  const wp3Box = fixtureBox();
  wp3Box.WB = {};
  fixtureRun(wp3Box, 'data/stage-pack.js');
  fixtureRun(wp3Box, 'src/schedule-engine.js');
  fixtureRun(wp3Box, 'src/stage-pack.js');
  const SP3 = wp3Box.WB.StagePack;
  const P3 = wp3Box.WB_STAGE_PACK;
  const p3cap15 = SP3.plan(P3, { events: [], minutes: 15, energy: 'mid', today: '2026-12-27', review: { due: [{ unitId: 'SX-4-4', taskId: 'SX-4-4-review-x', title: '到期复测', minutes: 10 }], errors: [] } });
  const p3cap25 = SP3.plan(P3, { events: [], minutes: 25, energy: 'mid', today: '2026-12-27' });
  const todaySrc = read('src/today-start.js');
  const scSrc = read('src/stage-console.js');
  const seChk = {
    files: seMissing.length === 0,
    schema: SE.schema === 'workbench/schedule-engine/v1' && cap15.engineSchema === 'workbench/schedule-engine/v1' && cap15.engineVersion === '1.0.0',
    cap15OnlyR1: cap15.items.length === 1 && cap15.items[0].reasonCode === 'R1_DUE_REVIEW' && cap15.items.every((x) => x.reasonCode === 'R1_DUE_REVIEW') && cap15.deferred.length === 2 && cap15.deferred.every((x) => x.reason === 'CAPACITY_FULL' && x.reasonCode !== 'R1_DUE_REVIEW'),
    cap25Two: cap25.items.length === 2 && cap25.items[0].reasonCode === 'R1_DUE_REVIEW' && cap25.items[1].reasonCode === 'R3_NEXT_STEP' && new Set(cap25.items.map((x) => x.taskId)).size === 2,
    deterministic: JSON.stringify(cap15) === JSON.stringify(cap15b) && JSON.stringify({ stage2, masteryU1Not, reviewDue }) === before,
    deferredKeepsMastery: JSON.stringify(masteryU1Not) === '{"U1":{"state":"不会","reasonCode":"EVIDENCE_MISSING","detail":"无客观作答"}}' && cap15.deferred.some((x) => x.taskId === 'U1-read' && x.reasonCode === 'R3_NEXT_STEP'),
    errorRelearn: errPlan.items[0].reasonCode === 'R2_RELEARN' && errPlan.items.map((x) => x.reasonCode).join(',') === 'R2_RELEARN,R3_NEXT_STEP' && new Set(errPlan.items.map((x) => x.taskId)).size === 2,
    nextUnitR4: nextPlan.items.length === 1 && nextPlan.items[0].reasonCode === 'R4_NEW_UNIT' && nextPlan.items[0].unitId === 'U2' && nextPlan.items[0].taskId === 'U2-read',
    lowFallbackR5: lowNoR1.items.length === 1 && lowNoR1.items[0].reasonCode === 'R5_MIN_LOOP' && lowNoR1.items[0].minutes <= 5,
    stagePackDelegates: p3cap25.engineSchema === 'workbench/schedule-engine/v1' && p3cap25.items.length === 2 && p3cap25.reasonSummary && p3cap25.reasonSummary.R3_NEXT_STEP === 2 && p3cap15.items.length === 1 && p3cap15.items[0].reasonCode === 'R1_DUE_REVIEW',
    viewWired: /data-stage-engine=/.test(scSrc) && /调度引擎 v1/.test(scSrc) && /data-sec="' \+ e\(it\.unitId \|\| p\.unitId\)/.test(todaySrc) && /调度引擎 v1/.test(todaySrc)
  };
  seChecks.ok = Object.values(seChk).every(Boolean);
  seChecks.detail = JSON.stringify({
    checks: seChk,
    cap15: cap15.items.map((x) => x.reasonCode + ':' + x.taskId),
    cap25: cap25.items.map((x) => x.reasonCode + ':' + x.taskId),
    err: errPlan.items.map((x) => x.reasonCode + ':' + x.taskId),
    next: nextPlan.items.map((x) => x.reasonCode + ':' + x.taskId),
    deferred: cap15.deferred.map((x) => x.reasonCode + ':' + x.taskId)
  });
} catch (e) { seChecks.error = (e && e.message) || String(e); }
ok('调度引擎 v1：Stage + Mastery + Review + Capacity 纯函数调度与视图接入（WP-3）', seChecks.ok, seChecks.error || seChecks.detail);

/* ---------- 巩固引擎 v0.1（RC-3 P0-2）：间隔 1/3/7/14＋复测错转回炉＋回炉通过重置 ---------- */
const rvChecks = { ok: false, detail: '', error: '' };
try {
  const rvBox = fixtureBox();
  rvBox.WB = {};
  fixtureRun(rvBox, 'src/review-engine.js');
  const RV = rvBox.WB.ReviewEngine;
  const rvEv = (day, ok, mode) => ({ id: 'rv-' + day + '-' + (ok ? 'c' : 'w') + '-' + (mode || 'review'), kind: 'quiz_attempt', ts: day + 'T10:00:00+08:00', refs: { unitId: 'U1', questionId: 'rv-q-' + day + '-' + (ok ? 'c' : 'w') + '-' + (mode || 'review') }, value: { correct: ok, result: ok ? 'correct' : 'wrong', mode: mode || 'review' } });
  const mPassed = { U1: { state: '已过关', passedAt: '2026-12-01' } };
  const baseQ = RV.buildQueue({ mastery: mPassed, events: [], today: '2026-12-01' });
  const nextDay = RV.buildQueue({ mastery: mPassed, events: [], today: '2026-12-02' });
  const day2 = RV.buildQueue({ mastery: mPassed, events: [], today: '2026-12-03' });
  const afterOk = RV.buildQueue({ mastery: mPassed, events: [rvEv('2026-12-02', true)], today: '2026-12-03' });
  const afterWrong = RV.buildQueue({ mastery: { U1: { state: '需回炉', passedAt: '2026-12-01' } }, events: [rvEv('2026-12-02', false)], today: '2026-12-03' });
  const afterRelearn = RV.buildQueue({ mastery: mPassed, events: [rvEv('2026-12-02', false), rvEv('2026-12-03', true, 'relearn')], today: '2026-12-04' });
  const selfEv = RV.buildQueue({ mastery: mPassed, events: [{ id: 'rv-self', kind: 'quiz_attempt', ts: '2026-12-02T10:00:00+08:00', refs: { unitId: 'U1' }, value: { self: true, correct: true, mode: 'review' } }], today: '2026-12-03' });
  const notPassed = RV.buildQueue({ mastery: { U1: { state: '在学' } }, events: [], today: '2026-12-03' });
  const full = RV.buildQueue({ mastery: mPassed, events: [rvEv('2026-12-02', true), rvEv('2026-12-05', true), rvEv('2026-12-12', true), rvEv('2026-12-26', true)], today: '2026-12-27' });
  const fixedA = RV.buildQueue({ mastery: mPassed, events: [rvEv('2026-12-02', true)], today: '2026-12-04' });
  const fixedB = RV.buildQueue({ mastery: mPassed, events: [rvEv('2026-12-02', true)], today: '2026-12-04' });
  const rvChk = {
    schema: RV.schema === 'workbench/review-engine/v1' && RV.INTERVALS.join(',') === '1,3,7,14',
    a1NextDay: baseQ.reviewQueue.length === 1 && baseQ.reviewQueue[0].due === '2026-12-02' && baseQ.reviewQueue[0].kind === 'due' && baseQ.reviewQueue[0].intervalIndex === 0 && baseQ.reviewQueue[0].times === 0 && nextDay.reviewQueue[0].due === '2026-12-02',
    a2NoDup: day2.reviewQueue.length === 1 && day2.reviewQueue[0].due === '2026-12-02',
    a3NextInterval: afterOk.reviewQueue[0].due === '2026-12-05' && afterOk.reviewQueue[0].intervalIndex === 1 && afterOk.reviewQueue[0].times === 1,
    a4WrongRelearn: afterWrong.reviewQueue[0].kind === 'relearn' && afterWrong.reviewQueue[0].due === '2026-12-02' && afterWrong.reviewQueue[0].intervalIndex === 0,
    a5RelearnReset: afterRelearn.reviewQueue[0].kind === 'due' && afterRelearn.reviewQueue[0].intervalIndex === 0 && afterRelearn.reviewQueue[0].times === 1 && afterRelearn.reviewQueue[0].due === '2026-12-04',
    a6SelfIgnored: JSON.stringify(selfEv.reviewQueue) === JSON.stringify(baseQ.reviewQueue),
    a7NotPassed: notPassed.reviewQueue.length === 0 && notPassed.stale.length === 0,
    a8Deterministic: JSON.stringify(fixedA) === JSON.stringify(fixedB),
    finalStale: full.reviewQueue.length === 0 && full.stale.length === 1 && full.stale[0].unitId === 'U1' && full.stale[0].lastPassedAt === '2026-12-26'
  };
  rvChecks.ok = Object.values(rvChk).every(Boolean);
  rvChecks.detail = JSON.stringify({ checks: rvChk, base: baseQ.reviewQueue, ok: afterOk.reviewQueue, wrong: afterWrong.reviewQueue, relearn: afterRelearn.reviewQueue, stale: full.stale });
} catch (e) { rvChecks.error = (e && e.message) || String(e); }
ok('巩固引擎 v0.1：间隔 1/3/7/14＋复测错转回炉＋回炉通过重置（RC-3 P0-2）', rvChecks.ok, rvChecks.error || rvChecks.detail);

const fails = results.filter((r) => !r.pass);
for (const r of results) console.log(`${r.pass ? 'PASS' : 'FAIL'} ${r.name}：${r.detail}`);
console.log(`check-learning：${results.length} 项，FAIL ${fails.length}`);
process.exit(fails.length ? 1 : 0);