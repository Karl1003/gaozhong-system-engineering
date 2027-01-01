// P-209 互通 v4 单源：路径 / 时点 / 哈希 / 读写 / 锁分类 / 草案注册 / 契约规则。
// build.mjs、verify.mjs、lookup-v4.mjs、make-samples.mjs、adapters/unified-resolver.mjs、
// channels/*/build-channel.mjs、channels/_make-pins-v4.mjs 全部从这里取常量与工具，禁止各自再写一份。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const LIB_DIR = path.dirname(fileURLToPath(import.meta.url));
export const V4_DIR = path.resolve(LIB_DIR, '..');
export const ROOT = path.resolve(V4_DIR, '../../../../../../..');

export const INTEROP_PREFIX = '学业工作台/盘点/项目体系/回执/P-209/互通/';
export const V1 = INTEROP_PREFIX + 'v1/';
export const V2 = INTEROP_PREFIX + 'v2/';
export const V3 = INTEROP_PREFIX + 'v3/';
export const V4 = INTEROP_PREFIX + 'v4/';

export const PACKAGE_ID = 'p209-interop-v4';
export const OWNER = 'P-209 应试专项（互通 v4 并行通道）';
export const GENERATED_AT = '2027-01-01T12:00:00+08:00';

export const abs = (rel) => path.join(ROOT, ...String(rel).split('/'));
export const norm = (rel) => String(rel).replace(/\\/g, '/');
export const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
export const readJsonAbs = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
export const readJson = (rel) => readJsonAbs(abs(rel));
export const exists = (rel) => fs.existsSync(abs(rel));
export const stable = (o) => JSON.stringify(o, null, 2) + '\n';
export const fileRef = (rel) => {
  const b = fs.readFileSync(abs(rel));
  return { path: rel, bytes: b.length, sha256: sha256(b) };
};

// 基线双锁：P-209 互通自有层（v1/v2/v3 数据 + v4 规范/通道/草案）逐字节严格锁；
// 其余都是别的项目在写的上游活文件，只锁存在，漂移记入 verify-report.upstreamDrift。
export const LOCK_FROZEN = 'frozen';
export const LOCK_UPSTREAM = 'upstream';
export const lockOf = (rel) => (norm(rel).startsWith(INTEROP_PREFIX) ? LOCK_FROZEN : LOCK_UPSTREAM);

// 退出码单源：lookup-v4.mjs 与 adapters/unified-resolver.mjs 共用（契约 §退出码）
export const EXIT = { OK: 0, NOT_FOUND: 2, SHAPE_KIND: 3, USAGE: 64 };
export const exitOf = (code) => (code === 'E_USAGE' ? EXIT.USAGE : (code === 'E_KIND' || code === 'E_SHAPE') ? EXIT.SHAPE_KIND : EXIT.NOT_FOUND);

// id 形状单源：resolver 与 lookup 共用；knowledge 同时接受 P206-EXAM-* 别名
export const KIND_LIST = ['question', 'unit', 'knowledge', 'model'];
export const ID_SHAPES = {
  question: /^GK2026-[A-Z]{2}-\d{2}$/,
  unit: /^[A-Z]{2}-\d+-\d+$/,
  knowledge: /^(?:[A-Z]{2}-GN-\d{3}|P206-EXAM-\d{4})$/,
  model: /^MD-[A-Z]{2}-\d{2}$/
};

// 目标项目 id 归一：从展示串（如 "P-211…P-216"、"P-402/P-401"、"P-402 内容包 / P-207 导航"）抽出 P-### 数组并展开省略号区间
export function targetIds(to) {
  const s = String(to || '');
  const ids = [];
  const add = (id) => { if (!ids.includes(id)) ids.push(id); };
  const rangeRe = /P-(\d{3})\s*(?:…|\.\.\.|~|～)\s*P-(\d{3})/g;
  let m;
  while ((m = rangeRe.exec(s))) {
    const a = Number(m[1]), b = Number(m[2]);
    if (a <= b && b - a <= 20) for (let n = a; n <= b; n++) add('P-' + String(n).padStart(3, '0'));
  }
  const rest = s.replace(rangeRe, ' ');
  const idRe = /P-\d{3}/g;
  while ((m = idRe.exec(rest))) add(m[0]);
  return ids;
}

export const DRAFT_IDS = [
  'p401-question-knowledge',
  'p201-todayplan-questionids',
  'p208-stage-question-pointer',
  'p210-six-card-hooks',
  'p300-param-direct',
  'p402-resource-section-remap',
  'p207-types-section-registry',
  'p202-section-labs-coverage'
];

// 每份草案的采纳提案摘要（to/priority/title 与 drafts/<id>/draft.json 的 target/title 及通道提案对齐）
export const DRAFT_META = {
  'p401-question-knowledge': { to: 'P-401', priority: 'P0', title: '题→考点（knowledge 层 / P206-EXAM 记录）正式外键：独立只读映射表 + question-map 顶层指针' },
  'p201-todayplan-questionids': { to: 'P-201', priority: 'P1', title: 'todayPlan item 可选透传 questionIds（+p204ReasonCode）：v0.5 契约 minor 与校验/示例同步' },
  'p208-stage-question-pointer': { to: 'P-208', priority: 'P1', title: '阶段包 schema 增可选题号/回忆单元/模型卡指针（只放 id，不复制题面）' },
  'p210-six-card-hooks': { to: 'P-210', priority: 'P1', title: '六科学习节运行卡挂接 P-209 真题/模型卡指针（可选第 10 节 p209Refs，空数组起步，不伪造映射）' },
  'p300-param-direct': { to: 'P-300', priority: 'P1', title: 'openTool 参数直达（hash/q/preset/from）与 toolbox 消费、P-205 landingStatus/idNamespace' },
  'p402-resource-section-remap': { to: 'P-402', priority: 'P0', title: '外部资源地图物理必修一第二/三章 sectionId 系统性互换修正（16 条 replace）+ resources.js 确定性重生成' },
  'p207-types-section-registry': { to: 'P-207', priority: 'P1', title: 'types.sections 补登记 100 节（SW16/YW43/YY41）：map.json 骨架登记 + 生成器守卫 + 内容线题型填充（禁止伪造题型）' },
  'p202-section-labs-coverage': { to: 'P-202', priority: 'P2', title: 'section-labs 节级绑定覆盖裁决（11 个在册单元仅 4 个有绑定；无真实条目则登记缺口不硬绑）' }
};

export const RULES = [
  'R1 只读拼装：正文只在 v1 学习吸收层与各原项目文件，v4 只放指针与已算好的字段',
  'R2 不伪造：题→考点（knowledge 层）与 题→P-206 考法无正式外键，一律 null 并在 note 说明',
  'R3 不重复：不重算关系/考法/证据/回炉，直接引用 v2/v3 结果；v2/v3 桥文件继续可单独消费',
  'R4 不写上游：只落 v4/；其他项目只出草案（drafts/）与提案（data/提案-其他项目-v4.json）',
  'R5 基线双锁：_基线-pins-v4.json 对 P-209 互通自有层（v1/v2/v3 数据 + v4 规范/通道/草案）逐字节 SHA-256 严格锁，失配即 FAIL；对其他项目上游活文件（状态/回执/content/应用等）只记快照并锁存在，快照后漂移记入 verify-report.upstreamDrift，不计 FAIL，但漂移即表示应重跑刷新链（build-channel → _make-pins → build）',
  'R6 fixtureOnly：samples/*.fixture.json 带 fixtureOnly:true，不入任何正式写入路径',
  'R7 与应试专项正式源不重合：不读不写 v33 回写、pending62、复合卡裁定、v19 判断库、物理判断卡、v26 题模层、v2-split',
  'R8 草案只提案：drafts/<id>/check.mjs 当前应 PENDING；目标采纳后 check 转 PASS/PARTIAL，由目标项目窗或 P-209 重跑 v4 build 刷新索引'
];
