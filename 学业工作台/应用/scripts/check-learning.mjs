#!/usr/bin/env node
/* check-learning.mjs — 学习运行层（P0 存储/选择器/命令、P1 启动台/会话/专注/速记、P2 学情状态页/学科起点）静态闸门 */
import fs from 'node:fs';
import path from 'node:path';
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

const ses = read(files.session);
const sesApi = ['startBlock', 'startAction', 'startQuick', 'startSection', 'resumeBlock', 'step', 'nodeCheck', 'cardRecall', 'finishBlock', 'quickNote', 'setPrefs', 'swap', 'switchMode'];
const sesMiss = sesApi.filter((x) => !new RegExp('function\\s+' + x + '\\s*\\(').test(ses));
ok('运行命令 API 完整', sesMiss.length === 0 && /WB\.LS\s*=/.test(ses), sesMiss.length ? '缺：' + sesMiss.join('、') : `${sesApi.length} 个命令`);
ok('收口写入四态与事件', ['done', 'partial', 'stuck', 'skipped'].every((x) => ses.includes("'" + x + "'")) && /preview_done/.test(ses) && /lesson_close/.test(ses) && /block_end/.test(ses), '四态 + preview_done/lesson_close/block_end');

const todayStart = read(files.todayStart);
ok('总览 2.0 启动台骨架', /WB\.todayStart/.test(todayStart) && /lp-start/.test(todayStart) && /lp-now/.test(todayStart) && /overview\(/.test(todayStart) && /lsQuickNote/.test(todayStart), '现在条/今日主线/速记入口');
ok('五格轻入口与折叠区', ['继续上次', '预习下一节', '错题回炉', '背 1 段'].every((x) => todayStart.includes(x)) && /<details/.test(todayStart), '四个轻入口 + details 折叠');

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
ok('学科起点卡与节状态', /sd-start/.test(subj) && /ls-start-sec/.test(subj) && /secMap\[sec\.id\]/.test(subj), '当前起点卡 + 节状态标签');

const chrome = read(files.chrome);
ok('快捷记 Alt+M 与 Esc 退出专注', /bindLearningKeys/.test(chrome) && /toLowerCase\(\) !== 'm'/.test(chrome) && /quickNoteBtn/.test(chrome) && /focus-mode/.test(chrome) && /Escape/.test(chrome), 'chrome 全局快捷键');

const idxText = read(files.index);
let contract = null, ownership = null;
try { contract = JSON.parse(read(files.contract)); } catch (e) { contract = null; }
try { ownership = JSON.parse(read(files.ownership)); } catch (e) { ownership = null; }
const unowned = !ownership || !(ownership.shared || []).includes('src/learning-store.js') || !(ownership.packages || []).some((p) => (p.files || []).includes('src/modules/lesson.js'));
const noContract = !contract || !(contract.modules || []).some((m) => m.id === 'view.lesson' && m.source && m.style && m.data && (m.acceptance || []).length);
ok('模块登记三处一致', /id:\s*'lesson'/.test(idxText) && !unowned && !noContract, 'modules.index / ownership / module-contract');

const fails = results.filter((r) => !r.pass);
for (const r of results) console.log(`${r.pass ? 'PASS' : 'FAIL'} ${r.name}：${r.detail}`);
console.log(`check-learning：${results.length} 项，FAIL ${fails.length}`);
process.exit(fails.length ? 1 : 0);