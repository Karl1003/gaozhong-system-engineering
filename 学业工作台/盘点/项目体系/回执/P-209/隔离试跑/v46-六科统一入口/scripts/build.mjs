// =====================================================================
// P-209 · v46 六科限时模考统一入口 · build.mjs（第80棒 B 线草案）
// 子智能体 v80-统一入口构建 只写本草案目录；只读六个样板包与 v39 前身。
//
// 职责：
//   1. 定位 回执/P-209/隔离试跑（向上找「隔离试跑」锚点 / .git 仓库根，不写死盘符层级）；
//   2. 逐卡只读 data/exam-model-v1.json + reports/verify-report.json（兼容四代 schema），
//      读目标包 index.html 实测字节/sha256；任一缺失或 verify 非 PASS → 非零退出；
//   3. 生成单文件离线 dist/index.html（内联 CSS，无 JS 依赖、无外链、无图、无 KaTeX）；
//   4. 生成 data/entry-manifest-v1.json 与 reports/build-report.json；
//   5. 确定性：无 Date.now()/随机数，builtAt 固定 2027-01-02；两次构建产物哈希一致。
//
// 用法：node scripts/build.mjs
// 末行：P209_V46_LIUKE_ENTRY_BUILD OK
// =====================================================================

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT_ROOT = path.resolve(HERE, '..');

const BASE_DATE = '2027-01-02';
const VERSION = 'v46-liuke-entry-v1';
const MANIFEST_SCHEMA = 'p209/entry-manifest/v1';
const BUILD_REPORT_SCHEMA = 'p209/entry-build-report/v1';
const BUILD_TOKEN = 'P209_V46_LIUKE_ENTRY_BUILD';

// 双布局自适应（复制进 v46 正稿包 scripts/ 后零改动）：
//  - 草案布局：subagents/v80-统一入口构建/scripts/build.mjs
//      → dist/index.html + data/ + reports/（本棒任务要求 dist 子目录）；
//  - 集成布局：隔离试跑/v46-六科统一入口/scripts/build.mjs（父目录有 SPEC.md）
//      → 包根 index.html + data/ + reports/（SPEC §4：index.html 在包根）。
const INTEGRATED_LAYOUT = path.basename(SCRIPT_ROOT) === 'v46-六科统一入口'
  && fs.existsSync(path.join(SCRIPT_ROOT, 'SPEC.md'));
const PKG_ROOT = SCRIPT_ROOT;
// 可选覆盖：V80_OUT_ROOT 改变 data/reports 与 HTML 输出根；V80_HTML_OUT 单独指定 HTML 全路径。
const OUT_ROOT = process.env.V80_OUT_ROOT ? path.resolve(process.env.V80_OUT_ROOT) : PKG_ROOT;
const OUT_HTML = process.env.V80_HTML_OUT
  ? path.resolve(process.env.V80_HTML_OUT)
  : (INTEGRATED_LAYOUT
    ? path.join(OUT_ROOT, 'index.html')
    : path.join(OUT_ROOT, 'dist', 'index.html'));
const OUT_MANIFEST = path.join(OUT_ROOT, 'data', 'entry-manifest-v1.json');
const OUT_REPORT = path.join(OUT_ROOT, 'reports', 'build-report.json');

// ---------------------------------------------------------------------
// 定位：隔离试跑目录（脚本复制进 v46 包 scripts/ 后同样可用）
// 策略：从脚本位置逐级上溯，命中任一锚点即返回：
//   a) 当前目录名就是「隔离试跑」且含 v40 样板；
//   b) 当前目录下有「隔离试跑」子目录（P-209 目录）；
//   c) 当前目录下有 学业工作台/盘点/项目体系/回执/P-209/隔离试跑（仓库根）；
//   d) 上溯途中遇到 .git（仓库根信号）后继续由 c) 命中。
// ---------------------------------------------------------------------
function findIsolatedDir(start) {
  const anchorPkg = 'v40-化学2024回炉复测闭环';
  const looksLike = (d) => fs.existsSync(path.join(d, anchorPkg, 'data', 'exam-model-v1.json'));
  let dir = path.resolve(start);
  for (;;) {
    if (path.basename(dir) === '隔离试跑' && looksLike(dir)) return dir;
    const direct = path.join(dir, '隔离试跑');
    if (fs.existsSync(direct) && looksLike(direct)) return direct;
    const nested = path.join(dir, '学业工作台', '盘点', '项目体系', '回执', 'P-209', '隔离试跑');
    if (fs.existsSync(nested) && looksLike(nested)) return nested;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error('向上查找「隔离试跑」目录失败：未找到 v40 样板锚点（从 ' + start + ' 起）');
}

const ISOLATED_DIR = findIsolatedDir(HERE);
const P209_DIR = path.dirname(ISOLATED_DIR);
const DURATION_DOC = path.join(P209_DIR, '20261231-湖北高考六科考试时长官方核定.md');

// ---------------------------------------------------------------------
// 工具
// ---------------------------------------------------------------------
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const num = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const esc = (s) => String(s === null || s === undefined ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const posix = (p) => p.split(path.sep).join('/');

const checks = [];
function check(cond, msg) {
  if (!cond) throw new Error('ASSERT FAIL: ' + msg);
  checks.push(msg);
}

// 四代 verify schema 归一：
//  v39—v41 p209/exam-runtime-report/v1：assertions(标量)/passed/result
//  v42     p209/exam-verify-report/v1 ：assertions/assertionsPassed/result
//  v43—v44 p209/exam-verify-report/v1 ：assertions/assertionsPassed/ok:true
//  v45     p209/exam-verify-report/v1 ：pass/total/verdict
function readVerify(report) {
  const schema = report.schema || null;
  let total = num(report.total);
  let pass = num(report.pass);
  if (total === null) {
    if (Array.isArray(report.assertions)) total = num(report.assertions[0]) ?? report.assertions.length;
    else total = num(report.assertions);
  }
  if (pass === null) {
    pass = num(report.passed);
    if (pass === null) pass = num(report.assertionsPassed);
  }
  if (pass === null && report.ok === true) pass = total;
  const verdict = report.verdict
    || report.result
    || (report.ok === true ? 'PASS' : null);
  const createdAt = report.checkedAt
    || report.finishedAt
    || report.startedAt
    || report.runDate
    || report.builtAt
    || null;
  const passFlag = (verdict === 'PASS' || report.result === 'PASS' || report.ok === true)
    && pass !== null && total !== null && pass === total;
  return {
    schema,
    pass,
    total,
    verdict: verdict || (passFlag ? 'PASS' : 'FAIL'),
    token: typeof report.token === 'string' && report.token ? report.token : null,
    createdAt,
    passFlag,
  };
}

// ---------------------------------------------------------------------
// 六卡规格（期望值来自 SPEC §1，仅用于构建期断言；页面数字一律读 model/report）
// ---------------------------------------------------------------------
const SPECS = [
  {
    key: 'chem', subject: '化学', pkg: 'v40-化学2024回炉复测闭环',
    expected: { id: 'HB-016-2024-chem', questions: 19, totalScore: 100, duration: 75, autoCount: 15, autoScore: 45, selfCount: 4, selfScore: 55, pass: 109, total: 109 },
    durationMain: '75 分钟',
    durationDetail: '前序包口径，沿用 v39/v40 隔离样板；2024 卷独立官方时长来源待补，见六科总览矛盾登记。',
    autoMain: '15 题 45 分',
    autoDetail: '15 道单选题，每题 3 分，自动判分。',
    selfMain: '4 题 55 分',
    selfDetail: '4 道简答（整题自评，不拆小问均分）。',
    statusTag: '隔离基线（前身 v39 87/87）',
    status: '隔离基线（前身 v39 87/87）；HB-016 另保持 v2-split 正式样板（D4 并行窗，不计入本页六卡）',
    parallelWindow: 'v44-化学2024正式化（D4 并行窗，仅文字提及，不设入口链接）',
    assumptions: [
      '无待核假设：题源为 2024 HB-016；正式样板在 prototype/v2-split，另行 D4 并行窗推进，不在本页六卡内。',
    ],
  },
  {
    key: 'bio', subject: '生物', pkg: 'v41-生物2026限时模考闭环',
    expected: { id: 'HB-006-2026-bio', questions: 22, totalScore: 100, duration: 75, autoCount: 18, autoScore: 36, selfCount: 4, selfScore: 64, pass: 102, total: 102 },
    durationMain: '75 分钟',
    durationDetail: '源文标注 75 分钟；与 2026 官方核定时间表一致。',
    autoMain: '18 题 36 分',
    autoDetail: '18 道单选题，每题 2 分，自动判分。',
    selfMain: '4 题 64 分（16 分/题显示假设）',
    selfDetail: '4 道非选择题共 64 分，整题自评；源文未逐题标分，16 分/题为显示用均分假设（scoreNote，U-Bio16）。',
    statusTag: '隔离可复跑基线（未升正式）',
    status: '隔离可复跑基线（未升正式）',
    assumptions: [
      '非选择题 4 题共 64 分，源文未逐题标分；本包按每题 16 分均分用于整题自评显示（exam.scoreNote 明示为显示假设，不代表官方评分细则，U-Bio16）。',
    ],
  },
  {
    key: 'yuwen', subject: '语文', pkg: 'v42-语文2026限时模考闭环',
    expected: { id: 'HB-002-2026-yuwen', questions: 22, totalScore: 150, duration: 150, autoCount: 9, autoScore: 27, selfCount: 13, selfScore: 123, pass: 103, total: 103 },
    durationMain: '150 分钟',
    durationDetail: '源 MD 原句：满分 150 分，考试用时 150 分钟。',
    autoMain: '9 题 27 分（口径 A，冻结）',
    autoDetail: '9 道单选题，每题 3 分共 27 分；口径 A 冻结，Q10 在本包归自评（口径 B 候选见状态与待核假设）。',
    selfMain: '13 题 123 分',
    selfDetail: '简答/默写 12 题 63 分 + 作文 60 分，整题自评。',
    statusTag: '隔离可复跑基线（未升正式；口径 A 冻结）',
    status: '隔离可复跑基线（未升正式）；口径 A 冻结。Q10 已由用户裁定口径 B（multi-exact 10 题 30 分 / 12 题 120 分），候选窗 v42-语文Q10口径对齐候选 108/108 单列，不计入六科统计、不设入口链接。',
    parallelWindow: 'v42-语文Q10口径对齐候选（口径 B 候选，108/108；单列不计入六卡）',
    assumptions: [
      'Q10 口径 B（multi-exact 集合全等：自动 10 题 30 分 / 自评 12 题 120 分）已经用户裁定，待正式落地：只读题库 D2、v29 pack、v2-split 语文 pack 与验收基线同步；候选窗 v42-语文Q10口径对齐候选 108/108、parity 8/8，仅作工程样板。',
      '作文 60 分整题自评（简答/默写 12 题 63 分同样整题自评），不自动给分、不代表官方评分细则。',
    ],
  },
  {
    key: 'wuli', subject: '物理', pkg: 'v43-物理2026限时模考闭环',
    expected: { id: 'HB-005-2026-wuli', questions: 15, totalScore: 100, duration: 75, autoCount: 10, autoScore: 40, selfCount: 5, selfScore: 60, pass: 220, total: 220 },
    durationMain: '75 分钟',
    durationDetail: '源卷卷头：本试卷满分 100 分，考试时间 75 分钟。',
    autoMain: '10 题 40 分（单选 7×4 + 多选 3×4 部分 2）',
    autoDetail: '单选 7 题×4 分；多选 3 题×4 分，全对 4 分、选对但不全 2 分、错选 0 分（4/2/0 为隔离评分假设，U-Multi）。',
    selfMain: '5 题 60 分',
    selfDetail: '5 道非选择题共 60 分（8/9/9/16/18），整题自评，不拆小问均分。',
    statusTag: '隔离可复跑基线（未升正式）',
    status: '隔离可复跑基线（未升正式）',
    assumptions: [
      '多选题部分分固定为 4/2/0（全对 4、选对但不全 2、有错选 0）为隔离评分假设；源卷有「选对但不全得 2 分」表述，具体细则待官方复核（U-Multi）。',
      '详解辅助图不取（U-Vis）；本入口页无图，样板包内题图保持原样、只读不改。',
    ],
  },
  {
    key: 'shuxue', subject: '数学', pkg: 'v44-数学2026限时模考闭环',
    expected: { id: 'HB-001-2026-shuxue', questions: 19, totalScore: 150, duration: 120, autoCount: 11, autoScore: 58, selfCount: 8, selfScore: 92, pass: 218, total: 218 },
    durationMain: '120 分钟（依据官方核定件，只登记）',
    durationDetail: '《20261231-湖北高考六科考试时长官方核定.md》2026-12-31 已核数学 120 分钟；v44 冻结包内「设定值/待核」旧标注不改，正式化时统一销项。',
    autoMain: '11 题 58 分（单选 8×5 + 多选 3×6，部分分 6k/n 为隔离假设）',
    autoDetail: '单选 8 题×5=40 分 + 多选 3 题×6=18 分；多选部分分按 6k/n 折算（6×选对个数÷正确选项总数），为隔离练习假设（U-Multi）。',
    selfMain: '8 题 92 分',
    selfDetail: '填空 3 题 15 分 + 解答 5 题 77 分，共 8 题整题自评（U-Fill），不拆小问均分。',
    statusTag: '隔离可复跑基线（未升正式）',
    status: '隔离可复跑基线（未升正式）',
    assumptions: [
      '多选部分分按 6k/n（6×选对个数÷正确选项总数；所选须为正确项非空真子集，含错选或空选得 0 分）折算，为隔离练习假设（U-Multi）；源卷仅载「部分选对的得部分分」，比例待官方评分细则。',
      '填空 3 题与解答 5 题共 8 题 92 分整题自评（U-Fill）；参考答案含 LaTeX，不做文本等价比对，不拆小问均分。',
      '详解辅助图不取（U-Vis）。',
    ],
  },
  {
    key: 'yingyu', subject: '英语', pkg: 'v45-英语2026非听力限时模考闭环',
    expected: { id: 'HB-003-2026-yingyu', questions: 47, totalScore: 120, duration: 100, autoCount: 35, autoScore: 65, selfCount: 12, selfScore: 55, pass: 93, total: 93 },
    durationMain: '100 分钟（练习默认、非官方）',
    durationDetail: '源 MD 未载考试时长，U-Time 派生设定（由全卷外语 120 分钟减听力约 20 分钟推导，非源文）；不得称为官方时长。',
    autoMain: '35 题 65 分',
    autoDetail: '阅读第一节 15×2.5 + 七选五 5×2.5 + 完形 15×1，全部单选自动判分。',
    selfMain: '12 题 55 分',
    selfDetail: '语法填空 10 题 15 分 + 写作 2 题 40 分（应用文 15 + 读后续写 25），整题自评（U-Fill / U-Writing）。',
    statusTag: '隔离可复跑基线（未升正式）',
    status: '隔离可复跑基线（未升正式）',
    caveat: '四句口径：不含听力 30 分（原卷听力 1—20 题、共 30 分，无音频已整体裁剪，不补不造）；裁剪卷 120 分；共 47 题；题源为回忆版；非官方全卷，仅为非听力裁剪部分的隔离试跑样机。',
    assumptions: [
      '100 分钟为练习默认、非官方时长（源 MD 未载考试时长，U-Time 派生设定，待官方口径或用户确认）。',
      '语法填空 10 题与写作 2 题整题自评（U-Fill / U-Writing）；语法填空 `##` 并列答案仅作参考、不自动判分。',
      '无听力 30 分：原卷听力 1—20 题需音频，工程无音频，按用户 2027-01-02 口径整体裁掉，不补不造（U-Listen）。',
    ],
  },
];

// 八规则（SPEC §2：至少 7 条，建议 8 条；每条「规则名 ｜ 现状 ｜ 处置」）
const RULES = [
  {
    id: 'U-Time-shuxue', name: '数学考试时长',
    status: 'v44 冻结为 120 分钟，包内旧标注为「设定值/待核」；仓库《20261231-湖北高考六科考试时长官方核定.md》已据湖北省教育考试院 2026-05-22 时间表核数学 120 分钟。',
    handling: '依据官方核定件，只登记核定依据与文件路径，不改冻结 v44 包；正式化重打包时按核定件统一销项。',
  },
  {
    id: 'U-Time-yingyu', name: '英语裁剪卷时长',
    status: 'v45 非听力裁剪卷 100 分钟为练习默认、非官方（源 MD 未载时长；由全卷外语 120 分钟减听力约 20 分钟派生，属推导而非源文）。',
    handling: '页面与报告永久保留「练习默认、非官方」标识；待官方外语时长口径或用户确认，不得称为官方时长。',
  },
  {
    id: 'U-Multi', name: '多选部分分规则',
    status: '数学 v44 按 6k/n（6×选对个数÷正确项数）折算，属隔离练习假设；物理 v43 固定 4/2/0（全对 4/部分 2/错选 0）有源卷「选对但不全得 2 分」表述支持。',
    handling: '隔离样板内保留并标待核；正式 schema 评审前须核官方评分细则，不把 6k/n 写死为通用规则；若官方为固定部分分，需改判分函数、文案与固定样例。',
  },
  {
    id: 'U-Bio16', name: '生物非选择题均分',
    status: 'v41 非选择 4 题共 64 分，源文未逐题标分；按 16 分/题均分仅用于整题自评显示（exam.scoreNote 明示为显示假设）。',
    handling: '学科负责人核到官方逐题分值前保留「显示用假设」标识；核定后改 model 分值序列与相关断言并重跑哈希。',
  },
  {
    id: 'U-Fill-Writing', name: '填空与写作整题自评',
    status: '数学填空 3 题、英语语法填空 10 题与写作 2 题、语文作文 60 分等均整题自评；英语语法填空 `##` 并列答案仅作参考。',
    handling: '维持「参考答案 + 整题自评」兜底，自评不计掌握；若升级自动判分，须先做归一化（大小写/空白/标点/LaTeX/同义与并列拆分）与人工抽检，达 A 级客观证据标准后方可计客观分。',
  },
  {
    id: 'U-Vis', name: '详解辅助图取舍',
    status: '数学 9 处详解辅助图（8 个唯一文件，doc-0617 两引）不取、物理详解图未取，解析文字保留；本统一入口页无图。',
    handling: '按「题干图必取、详解图按题补」分级；补图须逐张目检归属与图注后再挂载，不批量自动挂载，避免错挂图片比缺图更伤可信度。',
  },
  {
    id: 'U-Listen', name: '英语听力缺口',
    status: '英语原卷听力 1—20 题共 30 分需音频，工程无音频；用户 2027-01-02 口径「无音频的听力内容不处理，听力素材不足的部分暂时不做太多」。',
    handling: '维持非听力裁剪形态（不含听力 30 分），不造音频、不编题、不编答案；音频+版权、答案时间轴、播放器降级、官方时长四前置齐备后另立项。',
  },
  {
    id: 'YU-Q10', name: '语文 Q10 断句口径 A/B',
    status: '原 v42 包为口径 A（Q10 归自评，自动 9 题 27 分），已冻结、不作正式化依据；用户已裁定口径 B＝multi-exact 集合全等（自动 10 题 30 分 / 自评 12 题 120 分），候选窗 v42-语文Q10口径对齐候选 108/108、与正式判分器 parity 8/8。',
    handling: '候选窗单列、不计入本页六卡；正式化前改只读题库 D2（kind/scoringMode/acceptedLetters/options），同步 v29 pack、v2-split 语文 pack 与验收断言基线，8 个 parity 用例迁入正式验收。',
  },
];

// 正式化七闸门（来源：v45 六科总览 §5.7；本页仅队列展示，不代表已过闸）
const SEVEN_GATES = [
  { id: 'G1', title: '用户明确 D4 口令', detail: '上线包红线：未明确要求不得生成/重建网页上线包、zip 或发布产物，不部署；桌面安装包按用户既有偏好另规，本任务不涉及。' },
  { id: 'G2', title: '外部校验逐科补跑', detail: 'Ajv + Python jsonschema 元/实例 0 错、v1 兼容自测、与隔离旧包 deep-equal 0 差异；化学 HB-016 已在 D4 并行窗验证（v1 兼容 11/11、0 错、0 差异），其余五科 formalize 时逐科补跑。' },
  { id: 'G3', title: '源瑕疵与 U-* 销项、Q10 落地', detail: 'U-Time/U-Multi/U-Bio16/U-Fill-Writing/U-Vis/U-Listen 落规则件；语文 Q10 口径 B 完成题库 D2、v29 pack、v2-split 语文 pack 与验收基线同步；生物 16 分均分、物理逐题分值出处等待学科负责人核定。' },
  { id: 'G4', title: '跨浏览器与设备', detail: '现仅 Edge 157 无头 1280×980（v39—v45 同环境）；正式化前补 Chrome/Firefox 与窄屏/触屏验证。' },
  { id: 'G5', title: '验证≠确认（能用五步 + 周报四数）', detail: '闸门全绿只是验证；须由用户走「打开→看到今天 1—2 件→点进去做→做完→第二天看到变化」五步，并观察周报四数：到期复习完成率、回炉 3 天复错率、建议更换率、容量超支率。' },
  { id: 'G6', title: '数据与资产策略', detail: '截图证据留存（报告 JSON 入 Git、截图归档数据区/对象存储），评估图片/字体许可与仓库体积；体积只作性能观察，不设网站式硬上限。' },
  { id: 'G7', title: '边界与接入', detail: '正式契约发布前不写 P-204；隔离目录不被学业工作台/应用直接引用；正式接入走学业工作台唯一产品位与主线流程，不接正式链路、不部署、不打包。' },
];

// ---------------------------------------------------------------------
// 1. 读取并归一六卡数据
// ---------------------------------------------------------------------
if (!INTEGRATED_LAYOUT && !process.env.V80_HTML_OUT) fs.mkdirSync(path.join(OUT_ROOT, 'dist'), { recursive: true });
fs.mkdirSync(path.join(OUT_ROOT, 'data'), { recursive: true });
fs.mkdirSync(path.join(OUT_ROOT, 'reports'), { recursive: true });

check(fs.existsSync(ISOLATED_DIR), '隔离试跑目录存在：' + ISOLATED_DIR);
check(fs.existsSync(DURATION_DOC), '官方时长核定件存在：' + path.basename(DURATION_DOC));
const durationDocBuf = fs.readFileSync(DURATION_DOC);
const durationDocText = durationDocBuf.toString('utf8');
check(/数学[\s\S]{0,80}120\s*分钟/.test(durationDocText), '核定件含数学 120 分钟核定行');
check(/语文[\s\S]{0,80}150\s*分钟/.test(durationDocText), '核定件含语文 150 分钟核定行');
check(/化学[\s\S]{0,80}75\s*分钟/.test(durationDocText), '核定件含化学 75 分钟核定行');

const cards = [];
for (const spec of SPECS) {
  const pkgDir = path.join(ISOLATED_DIR, spec.pkg);
  const modelPath = path.join(pkgDir, 'data', 'exam-model-v1.json');
  const reportPath = path.join(pkgDir, 'reports', 'verify-report.json');
  const indexPath = path.join(pkgDir, 'index.html');
  check(fs.existsSync(modelPath), `[${spec.key}] exam-model-v1.json 存在`);
  check(fs.existsSync(reportPath), `[${spec.key}] verify-report.json 存在`);
  check(fs.existsSync(indexPath), `[${spec.key}] 目标 index.html 存在`);

  const model = JSON.parse(fs.readFileSync(modelPath, 'utf8'));
  const exam = model.exam || {};
  const reportBuf = fs.readFileSync(reportPath);
  const report = JSON.parse(reportBuf.toString('utf8'));
  const v = readVerify(report);
  if (!v.token) v.token = 'report-sha256:' + sha256(reportBuf).slice(0, 16);

  const e = spec.expected;
  check(exam.id === e.id, `[${spec.key}] exam.id=${exam.id} 与 SPEC 期望 ${e.id} 一致`);

  const questions = exam.questionCount
    ?? (num(exam.objectiveCount) + num(exam.selfScoreCount ?? exam.subjectiveCount));
  const selfCount = num(exam.selfScoreCount ?? exam.subjectiveCount);
  const durationMinutes = num(exam.durationMinutes ?? exam.durationMin);

  check(questions === e.questions, `[${spec.key}] 题量 ${questions}=${e.questions}`);
  check(num(exam.totalScore) === e.totalScore, `[${spec.key}] 总分 ${exam.totalScore}=${e.totalScore}`);
  check(durationMinutes === e.duration, `[${spec.key}] 时长 ${durationMinutes}=${e.duration}`);
  check(num(exam.objectiveCount) === e.autoCount, `[${spec.key}] 自动题数 ${exam.objectiveCount}=${e.autoCount}`);
  check(num(exam.objectiveScore) === e.autoScore, `[${spec.key}] 自动分值 ${exam.objectiveScore}=${e.autoScore}`);
  check(selfCount === e.selfCount, `[${spec.key}] 自评题数 ${selfCount}=${e.selfCount}`);
  check(num(exam.subjectiveScore) === e.selfScore, `[${spec.key}] 自评分值 ${exam.subjectiveScore}=${e.selfScore}`);

  check(v.passFlag === true, `[${spec.key}] verify 归一为 PASS（verdict=${v.verdict}，${v.pass}/${v.total}）`);
  check(v.pass === e.pass && v.total === e.total, `[${spec.key}] verify ${v.pass}/${v.total}=期望 ${e.pass}/${e.total}`);
  check(typeof v.schema === 'string' && v.schema.startsWith('p209/'), `[${spec.key}] verify schema 可识别：${v.schema}`);

  const indexBuf = fs.readFileSync(indexPath);
  const indexBytes = indexBuf.length;
  const indexSha256 = sha256(indexBuf);
  check(indexBytes > 1000, `[${spec.key}] 目标 index.html 非空（${indexBytes} B）`);
  check(/^[0-9a-f]{64}$/.test(indexSha256), `[${spec.key}] 目标 index.html sha256 合法`);

  const href = `../${spec.pkg}/index.html`;
  const hrefResolved = path.resolve(path.join(ISOLATED_DIR, 'v46-六科统一入口'), href);
  check(fs.existsSync(hrefResolved), `[${spec.key}] href 相对 v46 包解析可达：${href}`);
  check(fs.statSync(hrefResolved).size === indexBytes, `[${spec.key}] href 目标字节与实测一致`);

  const yearMatch = String(exam.id).match(/-(\d{4})-/);
  const codeMatch = String(exam.id).match(/(HB-\d{3})/);
  const year = yearMatch ? yearMatch[1] : '';
  const code = codeMatch ? codeMatch[1] : '';
  const title = `${spec.subject} · ${year} ${code}`;

  cards.push({
    key: spec.key,
    subject: spec.subject,
    title,
    examTitle: exam.title || '',
    pkg: spec.pkg,
    examId: exam.id,
    storageKey: exam.storageKey || null,
    href,
    indexBytes,
    indexSha256,
    questions,
    totalScore: num(exam.totalScore),
    durationMinutes,
    durationMain: spec.durationMain,
    durationDetail: spec.durationDetail,
    durationNote: `${spec.durationMain} ${spec.durationDetail}`,
    autoCount: num(exam.objectiveCount),
    autoScore: num(exam.objectiveScore),
    autoMain: spec.autoMain,
    autoDetail: spec.autoDetail,
    selfCount,
    selfScore: num(exam.subjectiveScore),
    selfMain: spec.selfMain,
    selfDetail: spec.selfDetail,
    reviewRule: 'R2_RELEARN 本地回炉',
    reviewNote: (exam.review && exam.review.note) || '客观题得分低于题分进入本地回炉复测；只记本机，不写 P-204，不等于官方掌握。',
    status: spec.status,
    statusTag: spec.statusTag,
    parallelWindow: spec.parallelWindow || null,
    assumptions: spec.assumptions,
    caveat: spec.caveat || null,
    verify: {
      reportPath: `../${spec.pkg}/reports/verify-report.json`,
      schema: v.schema,
      token: v.token,
      pass: v.pass,
      total: v.total,
      verdict: v.verdict,
      createdAt: v.createdAt,
    },
  });
}

// 合计守恒
const sumQuestions = cards.reduce((a, c) => a + c.questions, 0);
const sumAssertions = cards.reduce((a, c) => a + c.verify.total, 0);
check(sumQuestions === 144, `六卡题量合计 144（实算 ${sumQuestions}）`);
check(sumAssertions === 845, `六卡断言合计 845（实算 ${sumAssertions}）`);
check(cards.length === 6, '六卡数量=6');
check(new Set(cards.map((c) => c.pkg)).size === 6, '六个样板目录互不重复');

// v39 前身（七包 932）
const v39Dir = path.join(ISOLATED_DIR, 'v39-化学2024限时模考闭环');
const v39ReportPath = path.join(v39Dir, 'reports', 'verify-report.json');
check(fs.existsSync(v39ReportPath), 'v39 前身 verify-report.json 存在');
const v39Report = JSON.parse(fs.readFileSync(v39ReportPath, 'utf8'));
const v39 = readVerify(v39Report);
check(v39.passFlag && v39.pass === 87 && v39.total === 87, `v39 前身 87/87 PASS（${v39.pass}/${v39.total}）`);
check(sumAssertions + v39.total === 932, `七包含 v39 前身 = 932（${sumAssertions}+${v39.total}）`);

// 七包截图计数（v39—v45 reports/*.png）
const screenshotPkgs = [
  'v39-化学2024限时模考闭环',
  ...SPECS.map((s) => s.pkg),
];
const screenshotsByPkg = {};
let screenshotTotal = 0;
for (const pkg of screenshotPkgs) {
  const dir = path.join(ISOLATED_DIR, pkg, 'reports');
  const n = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.png$/i.test(f)).length : 0;
  screenshotsByPkg[pkg] = n;
  screenshotTotal += n;
}
check(screenshotTotal === 43, `七包磁盘截图合计 43 张（实算 ${screenshotTotal}：${Object.values(screenshotsByPkg).join('/')}）`);

// 官方核定件 pin（不输出其 URL）
const durationDocSha = sha256(durationDocBuf);
const durationDocBytes = durationDocBuf.length;

// ---------------------------------------------------------------------
// 2. 渲染单文件 HTML
// ---------------------------------------------------------------------
function renderCard(c) {
  const rows = [
    ['题量', `<span class="fact-main">${c.questions} 题</span>`],
    ['总分', `<span class="fact-main">${c.totalScore} 分</span>`],
    ['时长', `<span class="fact-main">${esc(c.durationMain)}</span><div class="fact-detail">${esc(c.durationDetail)}</div>`],
    ['自动判分', `<span class="fact-main">${esc(c.autoMain)}</span><div class="fact-detail">${esc(c.autoDetail)}</div>`],
    ['自评', `<span class="fact-main">${esc(c.selfMain)}</span><div class="fact-detail">${esc(c.selfDetail)}</div>`],
    ['回炉规则', `<span class="fact-main">${esc(c.reviewRule)}</span><div class="fact-detail">${esc(c.reviewNote)}</div>`],
    ['状态', esc(c.status)],
  ];
  const factsHtml = rows.map(([dt, dd]) => `<dt>${esc(dt)}</dt><dd>${dd}</dd>`).join('');
  const assumptionsHtml = `<dt>待核假设</dt><dd><ul class="assumption-list">`
    + c.assumptions.map((a) => `<li>${esc(a)}</li>`).join('')
    + `</ul></dd>`;
  const caveatHtml = c.caveat ? `<p class="card-caveat">${esc(c.caveat)}</p>` : '';
  const parallelHtml = c.parallelWindow
    ? `<p class="card-parallel">并行/候选窗（不计入六卡、无入口链接）：${esc(c.parallelWindow)}</p>`
    : '';
  return `
    <section class="subject-card" data-subject="${esc(c.key)}" data-pkg="${esc(c.pkg)}" data-token="${esc(c.verify.token)}" data-pass="${c.verify.pass}" data-total="${c.verify.total}">
      <h3 class="card-title">${esc(c.title)}</h3>
      <p class="card-subtitle">${esc(c.examTitle)} ｜ <code>${esc(c.examId)}</code></p>
      <dl class="card-facts">
        ${factsHtml}
        ${assumptionsHtml}
      </dl>
      ${caveatHtml}
      ${parallelHtml}
      <p class="card-verify">verify PASS ${c.verify.pass}/${c.verify.total}</p>
      <a class="enter-link" href="${esc(c.href)}" data-pkg="${esc(c.pkg)}" data-subject="${esc(c.key)}">进入模考 →</a>
    </section>`;
}

function renderRule(r) {
  return `<div class="rule-item" data-rule="${esc(r.id)}">${esc(`${r.id} ${r.name} ｜ 现状：${r.status} ｜ 处置：${r.handling}`)}</div>`;
}

function renderGate(g) {
  return `<li class="gate-item" data-gate="${esc(g.id)}"><strong>${esc(g.id)} · ${esc(g.title)}</strong><span>${esc(g.detail)}</span></li>`;
}

const rulingItems = [
  {
    title: '双形态过渡',
    body: '隔离包继续作为可复跑样板与验收基线保留，同时抽取公共模板、统一报告 schema 与 token 规范；化学按 D4 路径在 v2-split 内推进，其余五科按 U-* 与 Q10 裁定分批 formalize。未核假设（数学 6k/n 折算、英语 100 分钟、生物 16 分均分、语文口径 A/B 落地等）不批量升正式、不固化进正式 schema，不接正式链路、不部署、不打包。',
  },
  {
    title: '化学样板先行',
    body: '化学 2024 HB-016 在 D4 并行窗 v44-化学2024正式化 保持 v2-split 正式样板（外部校验 0 错、v1 兼容自测 11/11、与 v39/v40 deep-equal 0 差异），先行验证正式化路径；该并行窗不计入本页六卡、不提供入口链接。本页化学隔离基线为 v40（前身 v39 87/87）。',
  },
  {
    title: '六科规则分层',
    body: 'U-Time（数学 120 依据官方核定件只登记；英语 100 为练习默认、非官方）、U-Multi（数学 6k/n 为隔离练习假设、物理 4/2/0）、U-Bio16（生物 16 分/题显示假设）、U-Fill-Writing（填空/写作整题自评）、U-Vis（详解辅助图不取）、U-Listen（英语听力 30 分已裁不补）、YU-Q10（语文口径 A 冻结、口径 B 待正式落地）分层登记、分层处置；候选窗 v42-语文Q10口径对齐候选 108/108 单列，不计入六科统计。',
  },
];

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>六科限时模考统一入口 · v46 隔离样板索引（2027-01-02）</title>
<style>
:root{--bg:#07101f;--panel:#0e1a2e;--panel2:#111f36;--line:#22324e;--txt:#e8eefb;--dim:#93a7c4;--acc:#53d6ff;--ok:#5eead4;--warn:#ffd166;--bad:#ff7b8a;--radius:14px;}
*{box-sizing:border-box;}
html,body{margin:0;padding:0;}
body{background:radial-gradient(1100px 620px at 15% -10%,#16325a 0%,var(--bg) 62%);color:var(--txt);font:14px/1.65 "Noto Sans SC","Microsoft YaHei","PingFang SC",system-ui,sans-serif;padding:0 16px 60px;}
code{font-family:ui-monospace,Consolas,"Cascadia Mono",monospace;color:var(--acc);font-size:.92em;}
.top-banner{border-bottom:1px solid var(--line);background:linear-gradient(180deg,#13294a,#0b1528f2);margin:0 -16px 14px;padding:12px 20px 10px;}
.banner-kicker{color:var(--dim);font-size:12px;letter-spacing:.6px;margin-bottom:4px;}
.top-banner h1{margin:0;font-size:20px;line-height:1.45;color:#f2f7ff;letter-spacing:.3px;}
.banner-sub{margin:6px 0 0;color:var(--dim);font-size:12.5px;}
#entry-app{max-width:1280px;margin:0 auto;}
#ruling-block{border:1px solid #2c4a73;border-left:4px solid var(--acc);background:linear-gradient(180deg,#112441,#0c1830);border-radius:var(--radius);padding:12px 16px;margin-bottom:12px;}
#ruling-block h2{margin:0 0 8px;font-size:15.5px;color:var(--acc);}
.ruling-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;}
.ruling-item{border:1px solid var(--line);background:#0a1729;border-radius:10px;padding:9px 12px;font-size:12.8px;line-height:1.65;color:#d6e2f5;}
.ruling-item b{display:block;color:#fff;font-size:13.5px;margin-bottom:3px;}
#total-block{display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px;border:1px solid var(--line);background:var(--panel);border-radius:var(--radius);padding:10px 16px;margin-bottom:14px;font-size:13.5px;}
#total-block p{margin:0;}
#total-block strong{color:var(--ok);font-size:16px;}
.total-note{color:var(--dim);font-size:12.5px;flex-basis:100%;}
#subject-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;align-items:start;}
.subject-card{border:1px solid var(--line);background:linear-gradient(180deg,var(--panel2),var(--panel));border-radius:var(--radius);padding:14px 16px 14px;display:flex;flex-direction:column;gap:8px;min-width:0;}
.subject-card[data-subject="chem"]{border-top:3px solid #ff9f68;}
.subject-card[data-subject="bio"]{border-top:3px solid #7be08a;}
.subject-card[data-subject="yuwen"]{border-top:3px solid #ffd166;}
.subject-card[data-subject="wuli"]{border-top:3px solid #53d6ff;}
.subject-card[data-subject="shuxue"]{border-top:3px solid #b59cff;}
.subject-card[data-subject="yingyu"]{border-top:3px solid #ff8fb3;}
.card-title{margin:0;font-size:17px;color:#fff;letter-spacing:.4px;}
.card-subtitle{margin:-2px 0 0;color:var(--dim);font-size:11.8px;line-height:1.5;word-break:break-all;}
.card-facts{margin:0;display:grid;grid-template-columns:74px minmax(0,1fr);gap:5px 10px;font-size:12.8px;}
.card-facts dt{color:var(--dim);}
.card-facts dd{margin:0;min-width:0;}
.fact-detail{color:var(--dim);font-size:11.8px;line-height:1.55;margin-top:1px;}
.assumption-list{margin:3px 0 0;padding-left:17px;display:flex;flex-direction:column;gap:3px;}
.assumption-list li{line-height:1.55;}
.card-caveat{margin:0;border:1px dashed #6b5a22;background:#241f10;border-radius:9px;padding:8px 10px;color:#ffe6a3;font-size:12.3px;line-height:1.6;}
.card-parallel{margin:0;color:var(--dim);font-size:11.6px;line-height:1.55;border-left:2px solid var(--line);padding-left:8px;}
.card-verify{margin:2px 0 0;font-family:ui-monospace,Consolas,monospace;font-weight:700;color:var(--ok);font-size:13.5px;border:1px solid #246a63;background:#0b2a28;border-radius:9px;padding:7px 10px;text-align:center;}
.enter-link{display:block;text-align:center;text-decoration:none;color:#04121d;font-weight:700;font-size:14.5px;border:1px solid #58e0ff;background:linear-gradient(180deg,#5fdcff,#2aa7d6);border-radius:10px;padding:10px 12px;min-height:42px;line-height:22px;}
.enter-link:hover{filter:brightness(1.08);}
.enter-link:focus-visible{outline:2px solid #fff;outline-offset:2px;}
#rule-layer{margin-top:20px;border:1px solid var(--line);background:var(--panel);border-radius:var(--radius);padding:14px 16px;}
#rule-layer h2,#seven-gates-wrap h2{margin:0 0 10px;font-size:16px;color:var(--acc);}
.rule-item{border-left:3px solid #33507c;background:#0a1729;border-radius:0 9px 9px 0;padding:8px 12px;margin-bottom:8px;font-size:12.8px;line-height:1.65;color:#d6e2f5;}
.rule-item[data-rule="U-Time-yingyu"]{border-left-color:var(--warn);}
.rule-item[data-rule="U-Multi"],.rule-item[data-rule="U-Bio16"]{border-left-color:var(--warn);}
.rule-item[data-rule="YU-Q10"]{border-left-color:#b59cff;}
#seven-gates-wrap{margin-top:16px;border:1px solid var(--line);background:var(--panel);border-radius:var(--radius);padding:14px 16px;}
#seven-gates{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;}
.gate-item{border:1px solid var(--line);background:#0a1729;border-radius:10px;padding:9px 12px;font-size:12.6px;line-height:1.6;display:flex;flex-direction:column;gap:3px;}
.gate-item strong{color:#fff;font-size:13px;}
.gate-item span{color:var(--dim);}
.page-footer{margin-top:18px;color:var(--dim);font-size:12px;line-height:1.7;border-top:1px solid var(--line);padding-top:12px;}
@media (max-width:1080px){.ruling-grid{grid-template-columns:1fr;}#subject-grid{grid-template-columns:repeat(2,minmax(0,1fr));}#seven-gates{grid-template-columns:1fr;}}
@media (max-width:720px){#subject-grid{grid-template-columns:1fr;}.top-banner h1{font-size:17px;}.card-facts{grid-template-columns:68px minmax(0,1fr);}}
</style>
</head>
<body>
<header class="top-banner">
  <div class="banner-kicker">P-209 应试专项冲刺 · 第80棒 B 线 · ${esc(VERSION)} · 构建日期 ${BASE_DATE}（隔离样板索引，非验收报告）</div>
  <h1>六科限时模考统一入口 · 双形态过渡 · 化学样板先行 · 六科规则分层（v46 · 隔离样板索引）</h1>
  <p class="banner-sub">只读索引 v40—v45 六个隔离样板包（化学 v40 / 生物 v41 / 语文 v42 / 物理 v43 / 数学 v44 / 英语 v45）；未升正式、未接正式链路、未部署、未打包。点「进入模考」以相对路径在同标签页跳转对应样板的 index.html；本页离线单文件，无外链、无请求、无图。</p>
</header>
<main id="entry-app">
  <section id="ruling-block" aria-label="2027-01-02 裁定">
    <h2>2027-01-02 裁定（用户授权按系统工程五步三刀自行裁定；双形态过渡 + 化学样板先行 + 六科规则分层）</h2>
    <div class="ruling-grid">
      ${rulingItems.map((r) => `<div class="ruling-item"><b>${esc(r.title)}</b>${esc(r.body)}</div>`).join('')}
    </div>
  </section>

  <section id="total-block" aria-label="六卡合计">
    <p class="total-questions">题量合计 <strong>144</strong> 题（19+22+22+15+19+47）</p>
    <p class="total-assertions">verify 断言合计 <strong>845</strong> 条（109+102+103+220+218+93），六包均 PASS</p>
    <p class="total-note">七包含 v39 前身 = 932 断言（v39 化学 87/87 + 六卡 845）；七包磁盘截图 43 张（v39—v45：5/7/9/5/5/6/6，仅证据留存）。两个并行/候选窗（v44-化学2024正式化、v42-语文Q10口径对齐候选）不计入六卡、不设入口链接。</p>
  </section>

  <section id="subject-grid" aria-label="六科样板卡片">
    ${cards.map(renderCard).join('\n')}
  </section>

  <section id="rule-layer" aria-label="规则分层">
    <h2>六科规则分层（规则名 ｜ 现状 ｜ 处置；未核假设不批量固化进正式 schema）</h2>
    ${RULES.map(renderRule).join('\n    ')}
  </section>

  <section id="seven-gates-wrap" aria-label="正式化七闸门队列">
    <h2>正式化七闸门队列（隔离索引；队列展示不代表已过闸，闸门全绿只是验证）</h2>
    <ol id="seven-gates">
      ${SEVEN_GATES.map(renderGate).join('\n      ')}
    </ol>
  </section>

  <footer class="page-footer">
    数据来源（build 期只读读取，未手编数字）：各包 <code>data/exam-model-v1.json</code> 的 <code>exam</code> 字段与 <code>reports/verify-report.json</code>（兼容 p209/exam-runtime-report/v1 与 p209/exam-verify-report/v1 四代 schema）；目标 <code>index.html</code> 字节与 sha256 见 <code>data/entry-manifest-v1.json</code> 每卡 <code>indexBytes/indexSha256</code>。<br>
    状态边界：化学为隔离基线（前身 v39 87/87），HB-016 另保持 v2-split 正式样板（D4 并行窗，不计入本页六卡）；其余五科为隔离可复跑基线（未升正式）。本页不写 P-204、不接正式应用链路、不部署、不打包；自评只作练习反馈，不计掌握。
  </footer>
</main>
</body>
</html>
`;

// 页面静态纪律：无外链、无 http(s) 文本、无图、无 KaTeX、无占位脏串
check(!/https?:\/\//i.test(html), '页面文本不含 http:// 或 https://');
check(!/<script\b/i.test(html), '页面无 <script>（纯静态）');
check(!/<link\b/i.test(html), '页面无 <link>');
check(!/<figure[\s>]/i.test(html), '页面 figure=0');
check(!/<img\b/i.test(html), '页面 img=0');
check(!/katex/i.test(html), '页面 katexRendered=0（无 KaTeX 字样/节点）');
check(!/\bundefined\b/.test(html), '页面不含 undefined');
check(!/NaN/.test(html), '页面不含 NaN');
check(!/\[object Object\]/.test(html), '页面不含 [object Object]');
check((html.match(/<section class="subject-card"/g) || []).length === 6, 'HTML 含 6 个 section.subject-card 元素');

fs.writeFileSync(OUT_HTML, html, 'utf8');
const htmlBuf = fs.readFileSync(OUT_HTML);
const htmlBytes = htmlBuf.length;
const htmlSha = sha256(htmlBuf);
check(htmlBytes > 20000, `index.html 已写出（${htmlBytes} B）`);

// ---------------------------------------------------------------------
// 3. manifest
// ---------------------------------------------------------------------
const manifest = {
  schema: MANIFEST_SCHEMA,
  version: VERSION,
  builtAt: BASE_DATE,
  ruling: {
    date: BASE_DATE,
    route: '双形态过渡 + 化学样板先行 + 六科规则分层',
    items: rulingItems.map((r) => `${r.title}：${r.body}`),
  },
  cards,
  rules: RULES.map((r) => ({ id: r.id, name: r.name, status: r.status, handling: r.handling })),
  totals: {
    cards: cards.length,
    questions: sumQuestions,
    assertions: sumAssertions,
    assertionsWithV39: sumAssertions + v39.total,
    screenshots: screenshotTotal,
  },
  sevenGates: SEVEN_GATES.map((g) => ({ id: g.id, title: g.title, detail: g.detail })),
  sources: {
    isolatedDir: posix(path.relative(P209_DIR, ISOLATED_DIR)),
    v39Predecessor: {
      pkg: 'v39-化学2024限时模考闭环',
      reportPath: '../v39-化学2024限时模考闭环/reports/verify-report.json',
      schema: v39.schema,
      token: v39.token || ('report-sha256:' + sha256(fs.readFileSync(v39ReportPath)).slice(0, 16)),
      pass: v39.pass,
      total: v39.total,
      verdict: v39.verdict,
    },
    screenshotsByPkg,
    durationDoc: {
      path: '20261231-湖北高考六科考试时长官方核定.md',
      bytes: durationDocBytes,
      sha256: durationDocSha,
      mathDurationMinutes: 120,
      note: '仅作数学 120 分钟依据登记；不复制其外部 URL；冻结 v44 包不改。',
    },
  },
};
const manifestText = JSON.stringify(manifest, null, 2) + '\n';
fs.writeFileSync(OUT_MANIFEST, manifestText, 'utf8');
const manifestBuf = fs.readFileSync(OUT_MANIFEST);
const manifestBytes = manifestBuf.length;
const manifestSha = sha256(manifestBuf);

// ---------------------------------------------------------------------
// 4. build-report（自身哈希不内嵌，避免自引用）
// ---------------------------------------------------------------------
const externalLinks = (html.match(/https?:\/\//gi) || []).length;
const figureCount = (html.match(/<figure[\s>]/gi) || []).length;
const katexCount = (html.match(/katex/gi) || []).length;
check(externalLinks === 0, `externalLinks=0（实算 ${externalLinks}）`);
check(figureCount === 0, `figure=0（实算 ${figureCount}）`);
check(katexCount === 0, `katexRendered=0（实算 ${katexCount}）`);

const buildReport = {
  schema: BUILD_REPORT_SCHEMA,
  token: BUILD_TOKEN,
  version: VERSION,
  builtAt: BASE_DATE,
  ok: true,
  assertionCount: checks.length,
  checks,
  totals: manifest.totals,
  cards: cards.map((c) => ({
    key: c.key,
    subject: c.subject,
    pkg: c.pkg,
    examId: c.examId,
    href: c.href,
    questions: c.questions,
    totalScore: c.totalScore,
    durationMinutes: c.durationMinutes,
    autoCount: c.autoCount,
    autoScore: c.autoScore,
    selfCount: c.selfCount,
    selfScore: c.selfScore,
    verify: c.verify,
    indexBytes: c.indexBytes,
    indexSha256: c.indexSha256,
  })),
  externalLinks,
  figure: figureCount,
  katexRendered: katexCount,
  screenshots: { total: screenshotTotal, byPkg: screenshotsByPkg },
  v39Predecessor: manifest.sources.v39Predecessor,
  durationDoc: { bytes: durationDocBytes, sha256: durationDocSha, math120: true },
  outputs: {
    'dist/index.html': { bytes: htmlBytes, sha256: htmlSha },
    'data/entry-manifest-v1.json': { bytes: manifestBytes, sha256: manifestSha },
  },
  deterministic: {
    builtAtFixed: BASE_DATE,
    noDateNow: true,
    note: '无 Date.now()/随机数；两次构建产物字节与 sha256 应完全一致（由复跑命令核验）。',
  },
};
const reportText = JSON.stringify(buildReport, null, 2) + '\n';
fs.writeFileSync(OUT_REPORT, reportText, 'utf8');
const reportBuf = fs.readFileSync(OUT_REPORT);

console.log(`[build] 隔离试跑目录：${ISOLATED_DIR}`);
console.log(`[build] 六卡：${cards.map((c) => `${c.key}=${c.verify.pass}/${c.verify.total}`).join('，')}`);
console.log(`[build] 合计：题量 ${sumQuestions} / 断言 ${sumAssertions} / 含v39 ${sumAssertions + v39.total} / 截图 ${screenshotTotal}`);
console.log(`[build] dist/index.html ${htmlBytes} B ${htmlSha.slice(0, 16)}…`);
console.log(`[build] data/entry-manifest-v1.json ${manifestBytes} B ${manifestSha.slice(0, 16)}…`);
console.log(`[build] reports/build-report.json ${reportBuf.length} B（${checks.length} 条构建断言全过）`);
console.log(`${BUILD_TOKEN} OK`);
