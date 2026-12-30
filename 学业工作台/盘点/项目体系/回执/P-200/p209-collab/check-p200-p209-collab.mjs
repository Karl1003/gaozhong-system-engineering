import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, '../../..');
const workbench = path.resolve(projectRoot, '../..');
const repo = path.resolve(workbench, '..');
const abs = (p) => (p.startsWith('content/') ? path.join(workbench, p) : p.startsWith('学业工作台/') ? path.join(repo, p) : path.join(projectRoot, p));
const readText = (p) => fs.readFileSync(abs(p), 'utf8');
const readJson = (p) => JSON.parse(readText(p));

const JSON_NAME = '20261230-P200-P209对接协作台.json';
const MD_NAME = '20261230-P200-P209对接协作台.md';
const base = '回执/P-200/p209-collab';
const lines = [];
const failures = [];
let passed = 0;
const check = (label, cond, detail = '') => {
  if (cond) {
    passed += 1;
    lines.push(`PASS ${label}${detail ? ` | ${detail}` : ''}`);
  } else {
    failures.push(label);
    lines.push(`FAIL ${label}${detail ? ` | ${detail}` : ''}`);
  }
};

for (const f of ['build-p200-p209-collab.mjs', JSON_NAME, MD_NAME]) {
  check(`产物存在 ${f}`, fs.existsSync(path.join(here, f)), `${base}/${f}`);
}
const pkg = readJson(`${base}/${JSON_NAME}`);
const md = readText(`${base}/${MD_NAME}`);

check('协作台 schema 固定', pkg.schema === 'shouzhong/p200/p209-collab/v0.1', pkg.schema);
check('协作台日期固定', pkg.date === '2026-12-30', pkg.date);
check('边界：不写 P-209、无直接发消息工具、共享文件握手', pkg.boundary && pkg.boundary.p209Write === false && pkg.boundary.noDirectChatSendTool === true && /共享文件握手/.test(pkg.boundary.handshake || ''), '');

const s = pkg.p209Snapshot;
check('P-209 状态快照已记 updatedAt/lastReceipt/nextAction', typeof s.state.updatedAt === 'string' && /2026-12-30T20:08:51\+08:00/.test(s.state.updatedAt) && /20261230-应试专项首棒/.test(s.state.lastReceipt || '') && typeof s.state.nextAction === 'string' && s.state.nextAction.length > 20, s.state.updatedAt);
check('P-209 调度快照含 20:28 接口裁决与 4 步顺序', s.dispatch.interfaceRuling.hasInterfaceRuling === true && s.dispatch.interfaceRuling.nextOrder.length === 4 && /构建确定性/.test(s.dispatch.interfaceRuling.nextOrder[0]) && /适配器/.test(s.dispatch.interfaceRuling.nextOrder[1]) && /数学 19 题/.test(s.dispatch.interfaceRuling.nextOrder[2]) && /最小补丁包/.test(s.dispatch.interfaceRuling.nextOrder[3]), '');
check('会话观察标注非正式回执', s.activeConversationObservation.notFormalReceipt === true && /做题方法论/.test(s.activeConversationObservation.directionSummary || '') && /判据/.test(s.activeConversationObservation.directionSummary || ''), '');

const c = s.questionConversion;
check('题库转化快照：2738 条与分库计数', c.totals.allNormalized === 2738 && c.byLibrary['exam-paper'] === 168 && c.byLibrary['method-example'] === 919 && c.byLibrary['textbook-exercise'] === 985 && c.byLibrary['c-level-paper'] === 666, JSON.stringify(c.byLibrary));
check('题库转化快照：判分/练习/C 级口径', c.totals.contentCanAutoGrade === 130 && c.totals.contentCanPractice === 1051 && c.totals.cLevelUsable === 0 && c.totals.cLevelProvisionalCandidates === 26 && c.totals.cLevelRaw === 666, JSON.stringify(c.totals));
check('方法工具库 283 条（四科）且语文/生物待补', c.methodTools.totalMethods === 283 && JSON.stringify(c.methodTools.bySubject) === JSON.stringify({ HX: 72, SX: 72, WL: 72, YY: 67 }), JSON.stringify(c.methodTools.bySubject));
check('168 道 exam-paper 的 methodName 全空、methodologyStatus 全 pending-deep-card', c.examItemsObserved === 168 && c.examMethodNameNonNull === 0 && c.examMethodologyStatus['pending-deep-card'] === 168 && Object.keys(c.examMethodologyStatus).length === 1, JSON.stringify(c.examMethodologyStatus));

const o = s.methodLibraryOverlapWithP206;
check('方法对账：283 vs 825，同名 2、子串候选 18、已确认 0', o.p209MethodLibraryTotal === 283 && o.p206MethodCardsTotal === 825 && o.exactNameMatches === 2 && o.substringCandidateMatches === 18 && o.acceptedMappings === 0, `${o.exactNameMatches}/${o.substringCandidateMatches}`);
check('同名项为数学「分析法」「解析法」', o.exactMatches.length === 2 && o.exactMatches.some((x) => x.methodName === '分析法' && x.p206Cards.some((c2) => c2.cardId === 'SX-GN-059')) && o.exactMatches.some((x) => x.methodName === '解析法' && x.p206Cards.some((c2) => c2.cardId === 'SX-GN-057')), '');
check('子串候选全部 accepted=false', o.substringCandidates.length === 18 && o.substringCandidates.every((x) => x.accepted === false), '');

const e = s.examKnowledgeProbe;
check('168 题 knowledge 探针：42 有候选、0 确认、126 无候选', e.examItems === 168 && e.itemsWithAnyNameSubstringCandidate === 42 && e.acceptedMappings === 0 && e.examNoKnowledge === 0 && e.samples.length === 8 && e.samples.every((x) => x.accepted === false), `${e.itemsWithAnyNameSubstringCandidate}/${e.examItems}`);

const v7 = s.v7Methodology;
check('v7 做题方法论快照：schema、9 卡、36 工具反馈', v7 && v7.schema === 'p209/method-card/v0.1' && v7.cardCount === 9 && v7.questionIds.length === 9 && v7.totalToolChoices === 36, v7 ? `${v7.schema} ${v7.cardCount} cards ${v7.totalToolChoices} choices` : 'missing');
check('v7 卡片字段含 firstLook/tool/toolChoices/thinking/answer/pitfalls', v7 && ['firstLook', 'tool', 'toolChoices', 'thinking', 'answer', 'pitfalls'].every((k) => v7.cardFields.includes(k)), v7 ? v7.cardFields.join(',') : '');
check('v7 build checks 全 true 且字段映射 6 行', v7 && v7.buildChecks && Object.values(v7.buildChecks).every((x) => x === true) && v7.fieldMapping.length === 6, '');

check('P-200 对接包 3 个且结果计数正确', pkg.p200Ready.length === 3 && pkg.p200Ready[0].result.includes('85/85') && pkg.p200Ready[1].result.includes('28/28') && pkg.p200Ready[1].result.includes('41/41') && pkg.p200Ready[2].result.includes('34/34'), '');
let readyPathsOk = 0;
let readyPathTotal = 0;
for (const r of pkg.p200Ready) {
  for (const k of ['md', 'json', 'adapter', 'selftest', 'check', 'lookup']) {
    if (r[k]) {
      readyPathTotal += 1;
      if (fs.existsSync(abs(r[k]))) readyPathsOk += 1;
    }
  }
}
check('P-200 对接包路径全部存在', readyPathsOk === readyPathTotal && readyPathTotal >= 10, `${readyPathsOk}/${readyPathTotal}`);
check('适配器目录有给 P-209 的下一站对接条', fs.existsSync(abs('回执/P-200/p209-interface-adapter/下一站-P209对接条.md')) && /p209-collab/.test(readText('回执/P-200/p209-interface-adapter/下一站-P209对接条.md')), '');

check('P-209 下一步顺序 4 条且首条为构建确定性', pkg.p209NextActions.length === 4 && pkg.p209NextActions.map((x) => x.priority).join(',') === '1,2,3,4' && /构建确定性/.test(pkg.p209NextActions[0].action) && /适配器/.test(pkg.p209NextActions[1].action) && /方法论/.test(pkg.p209NextActions[2].action) && /补丁包/.test(pkg.p209NextActions[3].action), '');
check('向 P-209 提 4 个回执问题 Q1—Q4', pkg.requestsFromP200ToP209.length === 4 && pkg.requestsFromP200ToP209.map((x) => x.id).join(',') === 'Q1,Q2,Q3,Q4', '');
check('P-200 对接承诺 >=4 条且保留 0/2 与 R12 未 ready', pkg.p200Commitments.length >= 4 && pkg.p200Commitments.some((x) => /正式端到端 0\/2/.test(x) && /R12/.test(x)) && pkg.p200Commitments.some((x) => /待核/.test(x)), '');
check('未闭合缺口 >=5 条', pkg.openGaps.length >= 5, `${pkg.openGaps.length}`);

for (const phrase of ['2738 条', '方法工具库 283 条', '同名：**2** 条', '子串候选：**18** 条', '42/168', 'p209/method-card/v0.1', 'firstLook', '不是 P-209 正式状态/验收', '构建确定性', '适配器']) {
  check(`协作台 MD 含关键口径「${phrase}」`, md.includes(phrase), '');
}

console.log(lines.join('\n'));
console.log(`RESULT ${failures.length === 0 ? 'PASS' : 'FAIL'} ${passed}/${passed + failures.length}`);
if (failures.length > 0) {
  console.error(`FAILED: ${failures.join(' | ')}`);
  process.exit(1);
}
