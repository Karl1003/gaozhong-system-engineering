import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cards, recs } from './repro-check.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WS = 'E:/高中系统工程/学业工作台';
const DRAFT_PATH = `${WS}/盘点/项目体系/回执/P-200/proposals/20261230-P206回填29条修复数据-草案.json`;
const draft = JSON.parse(fs.readFileSync(DRAFT_PATH, 'utf8'));

const fileOfRecord = (id) => {
  const r = recs.find((x) => x.id === id);
  const code = r.subject === '未分科' ? 'unassigned' : ({ 语文: 'YW', 数学: 'SX', 英语: 'YY', 物理: 'WL', 化学: 'HX', 生物: 'SW' }[r.subject]);
  return `content/knowledge/exam-structured/${code}.json`;
};

const RULE_FIXES = {
  R1: ['P206-EXAM-0282', 'P206-EXAM-0287', 'P206-EXAM-0328'],
  R2: [],
  R3: [],
  R4: []
};

const items = [];
const sourceEdits = [];
const stepGuards = [];
const exampleGuards = [];

for (const it of draft.items) {
  const hit = cards.get(it.cardId);
  if (!hit) throw new Error('missing card ' + it.cardId);
  const ga = hit.card.gsrc.gaokao;
  const base = {
    id: it.id, kind: it.kind, name: it.name, subject: it.subject,
    boardId: hit.boardId, boardFile: hit.file, cardId: it.cardId,
    recordFile: fileOfRecord(it.id)
  };
  if (it.kind === 'FIELD_FIX') {
    const rules = new Set();
    let srcEdit = null;
    // pitfalls: source punctuation normalization + R2
    if (it.fields.pitfalls) {
      const arr = it.fields.pitfalls.next;
      const start = ga.indexOf(arr[0]);
      const end = ga.indexOf(arr[arr.length - 1]) + arr[arr.length - 1].length;
      const oldSpan = ga.slice(start, end);
      const newSpan = arr.join('；');
      srcEdit = { boardFile: hit.file, cardId: it.cardId, field: 'gsrc.gaokao', op: 'replace', editKind: 'punctuation-separator-normalize', old: oldSpan, new: newSpan };
      sourceEdits.push({ id: it.id, ...srcEdit });
      rules.add('R2');
      RULE_FIXES.R2.push(it.id);
    }
    if (it.fields.steps) {
      if (['P206-EXAM-0282', 'P206-EXAM-0287', 'P206-EXAM-0328'].includes(it.id)) rules.add('R1');
      if (it.id === 'P206-EXAM-0594') {
        rules.add('R3');
        stepGuards.push({ id: it.id, cardId: it.cardId, field: 'gsrc.gaokao', anchor: '抓住「受力→应变片形变→电阻率（或阻值）改变→电信号输出」这条链，即压阻效应的本质是应力引起电阻变化' });
        RULE_FIXES.R3.push(it.id);
      }
      if (it.id === 'P206-EXAM-0719') {
        rules.add('R3');
        stepGuards.push({ id: it.id, cardId: it.cardId, field: 'gsrc.gaokao', anchor: '按该文体的答题角度组织答案：散文抓形散神聚与情思，小说抓人物情节环境，戏剧抓冲突与台词动作' });
        RULE_FIXES.R3.push(it.id);
      }
    }
    if (it.fields.examples) {
      rules.add('R4');
      exampleGuards.push({ id: it.id, cardId: it.cardId, field: 'gsrc.gaokao', targets: it.fields.examples.next });
      RULE_FIXES.R4.push(it.id);
    }
    const targetSubstrings = Object.values(it.fields).flatMap((v) => v.next);
    items.push({
      ...base,
      sourceEdit: srcEdit,
      pipelineRuleIds: [...rules],
      fields: it.fields,
      targetSubstrings,
      validateExpectation: 'PASS'
    });
  } else if (it.kind === 'TEXT_REPLACEMENT') {
    const pairs = it.pairs;
    const oldStr = pairs[0][0];
    const newStr = pairs[0][1];
    const srcEdit = { boardFile: hit.file, cardId: it.cardId, field: 'gsrc.gaokao', op: 'replace', editKind: 'typo-quote-fix', old: oldStr, new: newStr };
    sourceEdits.push({ id: it.id, ...srcEdit });
    items.push({
      ...base, sourceEdit: srcEdit, pipelineRuleIds: [], pairs,
      targetSubstrings: [newStr], validateExpectation: 'PASS'
    });
  } else if (it.kind === 'NAME_FIX') {
    const srcEdit = { boardFile: hit.file, cardId: it.cardId, field: 'disp_name', op: 'replace', editKind: 'name-completion', old: it.name, new: it.next };
    sourceEdits.push({ id: it.id, ...srcEdit });
    items.push({
      ...base, sourceEdit: srcEdit, pipelineRuleIds: [], targetName: it.next,
      targetSubstrings: [it.next], validateExpectation: 'PASS'
    });
  }
}

// touch board files
const touchedBoardFiles = [...new Set(sourceEdits.map((e) => e.boardFile))].sort();

const plan = {
  schema: 'shouzhong/p200/p206-source-fix-plan/v0.1',
  date: '2026-12-30',
  status: 'readonly-draft-freeze',
  title: 'P-206 回填 29 条 · 源级修复方案（板源改动 + pipeline 规则 + 重建验收）',
  scope: { total: 29, FIELD_FIX: 23, TEXT_REPLACEMENT: 2, NAME_FIX: 4 },
  inputs: {
    draft: '回执/P-200/proposals/20261230-P206回填29条修复数据-草案.json',
    dryrun: '回执/P-200/dry-run-p206-backfill.mjs',
    pipeline: '回执/P-206/pipeline-v0.2.mjs',
    build: '回执/P-206/build-exam-structured.mjs',
    check: '回执/P-206/check-exam-structured.mjs',
    curation: '回执/P-209/prototype/v2/curation.mjs（只读来源）',
    boardDir: 'content/knowledge/boards/',
    unassigned: 'content/knowledge/unassigned.json',
    examStructuredDir: 'content/knowledge/exam-structured/'
  },
  pipelineRules: [
    {
      id: 'R1', title: 'splitTopV02 增加方括号配平感知',
      file: '回执/P-206/pipeline-v0.2.mjs', symbol: 'splitTopV02',
      change: "pairs 增加 ['[', ']']；仅在开闭括号数量配平时纳入深度跟踪。",
      fixes: RULE_FIXES.R1,
      sideEffect: '全量 825 条模拟：仅 P206-EXAM-0282 / 0287 / 0328 的 steps（及 template）变更，其余 0 条变化。'
    },
    {
      id: 'R2', title: 'common-mistake 顿号串联改为分号优先切分',
      file: '回执/P-206/pipeline-v0.2.mjs', symbol: 'extractRawV02 pitMode==="dunhao" 分支',
      change: "当 buf.pit 含 '；' 时用 splitTopV02(buf.pit,'；')，否则沿用 splitTopV02(buf.pit,'、')；板源仅在易错条目之间把顿号规范为分号，条目内部顿号保留。",
      fixes: RULE_FIXES.R2,
      sideEffect: '仅 14 条在板源中改分隔符的卡片受影响；未改板源卡片 buf.pit 无分号，沿用原顿号切分，0 条漂移。'
    },
    {
      id: 'R3', title: '源锚定步骤保护表（2 条）',
      file: '回执/P-206/pipeline-v0.2.mjs', symbol: 'splitSteps 保护区间',
      change: '在提取器的步骤切分器中内置少量源锚定保护区间：区间内出现「，/；」不切；锚串必须逐字存在于 gsrc.gaokao（不存在则构建抛错）。',
      fixes: RULE_FIXES.R3,
      guards: stepGuards,
      sideEffect: '仅 P206-EXAM-0594（消除「，即…」解释句被切成两步）与 P206-EXAM-0719（冒号后散文/小说/戏剧并列分句不被切成三步）命中；其余 0 条变化。'
    },
    {
      id: 'R4', title: '源锚定示例修订表（10 条）',
      file: '回执/P-206/pipeline-v0.2.mjs', symbol: 'examples 抽取后处理',
      change: '对 10 条已审定记录，examples 改按源卡 gaokao 中连续的载体/情境分句整段取值（每段逐字为 gsrc.gaokao 子串，构建时断言子串与 ≤120 字），替代 v0.2 的按「，,、」碎切。属于定点修订，不做全局 examples 规则变更（全局整句化会波及 405 条，超本单范围）。',
      fixes: RULE_FIXES.R4,
      guards: exampleGuards,
      sideEffect: '仅这 10 条 examples 变更；其余 0 条变化。'
    }
  ],
  sourceEdits,
  items,
  rebuildImpact: {
    boardFilesTouched: touchedBoardFiles,
    boardFilesTouchedCount: touchedBoardFiles.length,
    statsBefore: { slicesTotal: 7934, templateParts: 1802, maxSlice: 118, over120: 0, longSlice: 0, stepsMissing: 13, stepsSingle: 98, pitfallsMissing: 0, motherMissing: 0, examplesMissing: 192, textBlockTotal: 40343, maxBlock: 118, missingPlaceholders: 218 },
    statsAfter: { slicesTotal: 7896, templateParts: 1796, maxSlice: 118, over120: 0, longSlice: 0, stepsMissing: 13, stepsSingle: 99, pitfallsMissing: 0, motherMissing: 0, examplesMissing: 192, textBlockTotal: 40293, maxBlock: 118, missingPlaceholders: 218, gaokaoSubChecks: 17588 },
    deltas: { slicesTotal: -38, templateParts: -6, stepsSingle: +1, textBlockTotal: -50 },
    checkAssertionsRequiringBaselineUpdate: [
      { file: '回执/P-206/check-exam-structured.mjs', line: 105, from: 'stepsSingle === 98', to: 'stepsSingle === 99' },
      { file: '回执/P-206/check-exam-structured.mjs', line: 203, from: 'textBlockTotal === 40343', to: 'textBlockTotal === 40293' }
    ],
    checkAssertionNotes: [
      '回执/P-206/check-exam-structured.mjs 第 139 行断言动态读取 meta.stats（slices.total*2+templateParts=7896*2+1796=17588），PASS；仅断言名称文案中的「= 17670」字样建议同步改为 17588。'
    ],
    checkAssertionsStillHold: [
      '825 条 / ID 唯一且覆盖 0001..0825 / cardId 唯一 825',
      '44 源文件哈希与 meta 一致（重建写回后）',
      'maxSlice.length === 118（来自未改动的 P206-EXAM-0759）',
      'over120=0 / longSlice=0',
      'stepsMissing=13 / pitfallsMissing=0 / motherMissing=0 / examplesMissing=192',
      'E04 渲染 825/825、六字段结构、maxBlock=118、missing 占位 218',
      'validateFields 825/825 通过；每条切片 text/evidence 与原卡 gaokao 逐字子串'
    ]
  },
  applyOrder: [
    '1) 解冻后：按 sourceEdits 修 10 个板源/未分科文件（16 条 gaokao 文本 + 4 条 disp_name）；不碰其它字段与其它卡片。',
    '2) 按 pipelineRules 修改 回执/P-206/pipeline-v0.2.mjs（版本号升 v0.3，SCHEMA_ID 不变），加入 R1-R4 与断言。',
    '3) node 回执/P-206/build-exam-structured.mjs --write（重建 825 条与 meta；sourceHashes/stats 自动更新）。',
    '4) 同步更新 回执/P-206/check-exam-structured.mjs 两处基线数字（stepsSingle=99、textBlockTotal=40293）。',
    '5) node 回执/P-206/check-exam-structured.mjs 期望 PASS 60/60。',
    '6) 通知 P-209：撤掉 curation.mjs 三张覆盖表（FIELD_FIXES/TEXT_REPLACEMENTS/NAME_FIXES），重建预览并更新 check-preview-v2 中 7934/1802/25 等展示层基线；round-gate 8/8。'
  ]
};

fs.writeFileSync(path.join(HERE, 'plan.json'), JSON.stringify(plan, null, 2) + '\n', 'utf8');
console.log('plan.json written: items=' + items.length + ' sourceEdits=' + sourceEdits.length + ' touchedFiles=' + touchedBoardFiles.length);