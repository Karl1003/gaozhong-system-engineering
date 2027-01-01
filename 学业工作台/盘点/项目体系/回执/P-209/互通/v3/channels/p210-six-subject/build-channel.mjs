import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// C3 通道 p210-six-subject 复现脚本：只读源 -> 现场哈希/解析/实跑只读检查 -> channel.json
// 确定性：无时间戳、无 mtime、无绝对路径、无目录遍历顺序依赖；JSON.stringify(obj,null,2)+'\n'

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_SYS = path.resolve(HERE, '../../../../../../'); // 学业工作台/盘点/项目体系
const REPO = path.resolve(PROJECT_SYS, '../../..'); // E:\高中系统工程

const repoRel = (p) => p.replace(/\\/g, '/');
const repoAbs = (r) => path.join(REPO, ...r.split('/'));
const sha256Buf = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

function readSource(r) {
  const buf = fs.readFileSync(repoAbs(r));
  return { path: repoRel(r), bytes: buf.length, sha256: sha256Buf(buf), text: buf.toString('utf8') };
}

function normalizeAbsPaths(s) {
  const toRel = (abs, rel) => {
    const win = abs.replace(/\//g, '\\');
    const posix = abs.replace(/\\/g, '/');
    return s.split(win).join(rel).split(posix).join(rel);
  };
  let out = toRel(PROJECT_SYS, '学业工作台/盘点/项目体系');
  out = toRel(REPO, '');
  return out;
}

function runCheck(label, args, cwdRel) {
  const cwd = repoAbs(cwdRel);
  const command = `node ${args.join(' ')}`;
  const clean = (s) => normalizeAbsPaths((s || '').toString()).replace(/\s+$/g, '');
  try {
    const stdout = execFileSync(process.execPath, args, { cwd, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
    return { label, command, cwdRel, exitCode: 0, passed: true, stdout: clean(stdout) };
  } catch (e) {
    return {
      label, command, cwdRel,
      exitCode: typeof e.status === 'number' ? e.status : 1,
      passed: false,
      stdout: clean(e.stdout),
      stderr: clean(e.stderr)
    };
  }
}

// ---------- 路径常量 ----------
const DISPATCH_REL = '学业工作台/盘点/项目体系/回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-20261230';
const LANDING_REL = '学业工作台/盘点/项目体系/回执/P-200/subagents/P206回填源级方案-20261230/p210-landing-gates';
const P210_REL = '学业工作台/盘点/项目体系/回执/P-210';
const P205_REL = '学业工作台/盘点/项目体系/回执/P-205';
const P209_V2_REL = '学业工作台/盘点/项目体系/回执/P-209/互通/v2/data';
const V1_REL = '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data';
const CONTENT_LEARNING_REL = '学业工作台/content/learning';

const CARD_ORDER = ['YW-1-1', 'YY-0-2', 'SX-4-4', 'WL-3-4', 'HX-1-2', 'SW-1-2'];
const EXPECTED_LIVE_ACTIVE = ['SX-4-2', 'SX-5-4', 'SX-3-2'];

// ---------- 基线 pins（来自 _通道输出规范-v3.md §3；现场重算比对） ----------
const PINS = [
  { key: 'v1-索引', path: `${V1_REL}/数据互通索引.json`, bytes: 1504122, sha256: '69282bbcc8d06fdc3a5173ca7925e77505b20677da767cd88f74a515dbed907d' },
  { key: 'v1-吸收层', path: `${V1_REL}/学习吸收层.json`, bytes: 3334267, sha256: '1ce7f00c3d85123fda8348abd589e322d5f4ba7c4c3c32e3f4e596448b4d041d' },
  { key: 'v2-扩展索引', path: `${P209_V2_REL}/互通扩展索引-v2.json`, bytes: 457803, sha256: '2e25b1f5245495cafbeacf72c0ae8359b96d4861983c01fa8b4de3d6155310e2' },
  { key: 'v2-考法桥', path: `${P209_V2_REL}/考法接口桥-v2.json`, bytes: 776040, sha256: '6e8e77c5a21d390cadaa655716e1434f785cd83b87aeb2ec75a0d3a2090dfa3e' },
  { key: 'P401-types', path: `${CONTENT_LEARNING_REL}/types.json`, bytes: 141159, sha256: 'f37fa37dfe9f924e36c5d88faf11c629da237ad22ff8bf17f26c8b5587190ffe' }
];

// ---------- sources 定义（脚本实际读取/哈希的全部文件） ----------
const sourceDefs = [];
const addSource = (r, role) => sourceDefs.push([r, role]);

addSource('学业工作台/盘点/项目体系/回执/P-209/互通/v3/channels/_通道输出规范-v3.md', 'v3 通道输出规范（字段外形/红线/回报格式）');
addSource('学业工作台/盘点/项目体系/回执/P-209/互通/v3/口径-互通扩展-v3.md', 'v3 互通扩展口径（C3 边界、unitId 连接键、已知基线）');
addSource('学业工作台/盘点/项目体系/回执/P-209/互通/v2/channels/p200-p201/channel.json', 'v2 同款通道只读参考形状（Read 前 120 行；脚本对全文件哈希）');

addSource(`${DISPATCH_REL}/DISPATCH.md`, 'P-200 六科 §4 学习节运行卡落卡派工包说明（目标路径表/七步流程/校验口径）');
addSource(`${DISPATCH_REL}/HANDOFF.md`, '派工包交接单（校验实跑记录、卡片指纹、续跑提示）');
addSource(`${DISPATCH_REL}/target-paths.json`, '六科目标路径/项目/workItems 机器可读表（entries 顺序与 projectId 来源）');
addSource(`${DISPATCH_REL}/check-dispatch-pack.mjs`, '派工包只读总检查脚本（9 必需节/links 多重集/状态补丁模拟）');

for (const p of ['P-211', 'P-212', 'P-213', 'P-214', 'P-215', 'P-216']) {
  addSource(`${DISPATCH_REL}/state-patches/${p}-state-patch.md`, `${p} 状态补丁说明（4 块 replace：nextAction/updatedAt/E01/E04或E05）`);
}

addSource(`${P210_REL}/边界与接口冻结.md`, 'P-210 边界与接口冻结 v1.1（§4 学习节运行卡 v1 schema 与 links 四态）');
addSource(`${P210_REL}/20261229-P210-六科样板对账表.md`, 'P-210 六科样板对账表（六节 52 links＝21/17/1/13、九面 52/2、WL-3-1 附注）');
addSource(`${P210_REL}/20261229-第二波四科学习节样板.md`, '第二波语英化生只读样板（四科同一运行路径骨架）');
addSource(`${P210_REL}/20261228-数理首棒统筹.md`, '2026-12-28 数理首棒统筹回执（P-214 WL-3-4 / P-212 SX-4-4 发棒）');
addSource(`${P210_REL}/check-p210-reconcile.mjs`, 'P-210 六科对账只读校验脚本（52 links 与九面 52/2 断言）');
addSource(`${P210_REL}/check-four-subjects.mjs`, '第二波四科只读样板校验脚本（map.js/question-map/section-labs 存在性）');

addSource(`${LANDING_REL}/land-six-subject.mjs`, 'P-200 侧六科安全落卡工具（默认 --check 只读；--apply 须单科执行，本通道未运行 apply；脚本只读解析）');
addSource(`${LANDING_REL}/HANDOFF.md`, 'p210-landing-gates 交接单（PENDING 0/6、隔离自测 134/134、卡 header 与现场不符声明）');

addSource(`${P205_REL}/给-合并版-links.json`, 'P-205 合并版 links 导出 v1.1（7 卡 64 条；p205LinkCount 主数据源）');
addSource(`${P205_REL}/unitId-targetId-map.v1.1.json`, 'P-205 正式 v1.1 映射（links 平铺；与合并版交叉核对 52 条）');
addSource(`${CONTENT_LEARNING_REL}/types.json`, 'P-401 题型定义（58 sections；核对 6 个 unitId 是否存在及别名）');
addSource(`${P209_V2_REL}/考法接口桥-v2.json`, 'v2 考法接口桥（p401.readiness 164 条；live active 3 题 secId 唯一来源）');
addSource('学业工作台/盘点/项目体系/回执/P-209/六科九面样板数据-v0.1.json', 'P-209 六科九面样板数据 v0.1（check-p210-reconcile 运行时读取；本通道未解析正文）');

addSource(`${V1_REL}/数据互通索引.json`, 'v1 数据互通索引（基线哈希核对，未解析正文）');
addSource(`${V1_REL}/学习吸收层.json`, 'v1 学习吸收层（基线哈希核对，未解析正文）');
addSource(`${P209_V2_REL}/互通扩展索引-v2.json`, 'v2 互通扩展索引（基线哈希核对，未解析正文）');

// ---------- 实跑三项只读检查 ----------
const dispatchCheck = runCheck('check-dispatch-pack', ['check-dispatch-pack.mjs'], DISPATCH_REL);
const landingCheck = runCheck('land-six-subject --check', ['land-six-subject.mjs', '--check'], LANDING_REL);
const reconcileCheck = runCheck('check-p210-reconcile', ['回执/P-210/check-p210-reconcile.mjs'], '学业工作台/盘点/项目体系');

// ---------- 读取结构化数据 ----------
const targetPaths = JSON.parse(readSource(`${DISPATCH_REL}/target-paths.json`).text);
const mergedLinks = JSON.parse(readSource(`${P205_REL}/给-合并版-links.json`).text);
const v11Map = JSON.parse(readSource(`${P205_REL}/unitId-targetId-map.v1.1.json`).text);
const typesDoc = JSON.parse(readSource(`${CONTENT_LEARNING_REL}/types.json`).text);
const bridge = JSON.parse(readSource(`${P209_V2_REL}/考法接口桥-v2.json`).text);

const mergedByUnit = new Map();
for (const c of mergedLinks.cards || []) mergedByUnit.set(c.unitId, c);
const v11ByUnit = new Map();
for (const r of v11Map.links || []) {
  if (!v11ByUnit.has(r.unitId)) v11ByUnit.set(r.unitId, []);
  v11ByUnit.get(r.unitId).push(r);
}

const sections = typesDoc.sections || {};
const sectionIds = Object.keys(sections);

const readiness = bridge.p401?.readiness || [];
const liveActive = readiness.filter((r) => r.live && r.live.state === 'active' && r.live.secId);
const liveActiveUnitsInOrder = [];
for (const r of liveActive) if (!liveActiveUnitsInOrder.includes(r.live.secId)) liveActiveUnitsInOrder.push(r.live.secId);

// ---------- 解析 DISPATCH §2 目标表（role 来源） ----------
const dispatchText = readSource(`${DISPATCH_REL}/DISPATCH.md`).text;
const dispatchRow = new Map();
for (const line of dispatchText.split(/\r?\n/)) {
  const m = line.match(/^\|\s*(YW-1-1|YY-0-2|SX-4-4|WL-3-4|HX-1-2|SW-1-2)\s*\|/);
  if (!m) continue;
  const cells = line.split('|').slice(1, -1).map((c) => c.trim());
  dispatchRow.set(m[1], cells);
}

// ---------- 卡片解析 ----------
function extractSection(text, name) {
  const re = new RegExp(`^##[ \\t]+${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[ \\t]*$`, 'm');
  const m = re.exec(text);
  if (!m) return '';
  const rest = text.slice(m.index + m[0].length);
  const next = rest.search(/^##[ \t]+/m);
  return next === -1 ? rest : rest.slice(0, next);
}

function countCardLinkRows(text) {
  const sec = extractSection(text, 'links');
  const rows = sec.split(/\r?\n/).filter((l) => l.trim().startsWith('|'));
  if (rows.length < 2) return 0;
  return rows.slice(2).filter((l) => !/^\s*\|?[\s:|-]+\|?\s*$/.test(l)).length;
}

function countOccurrences(text, re) {
  const m = text.match(re);
  return m ? m.length : 0;
}

// 行数按编辑器行号：先去掉文件末尾单个换行，再按行拆分（无尾换行时不少算）
function countLines(text) {
  return text.replace(/\r?\n$/, '').split(/\r?\n/).length;
}

const entries = [];
const bySubject = {};
const mentionTermTotals = { 'P-209': 0, '真题': 0, '模型卡': 0, '方法卡': 0, '考点': 0 };
const commonHeadingSets = [];
let totalBytes = 0;
let totalLineCount = 0;
let objectiveModeNoneCount = 0;
let emptySampleIdsCount = 0;
const formalTargets = [];

for (const t of targetPaths.targets) {
  const unitId = t.sectionId;
  const cardRel = `${DISPATCH_REL}/cards/${unitId}-学习节运行卡.md`;
  const card = readSource(cardRel);
  const text = card.text;
  totalBytes += card.bytes;
  totalLineCount += countLines(text);

  const h1 = text.match(/^#\s+(.+?)\s*$/m);
  const title = h1 ? h1[1].trim() : '';

  const headings = [];
  const hre = /^#{2,3}[ \t]+(.+?)[ \t#]*$/gm;
  let hm;
  while ((hm = hre.exec(text))) {
    headings.push(hm[1].trim());
    if (headings.length >= 20) break;
  }
  commonHeadingSets.push(new Set(headings));

  const hasLinksSection = /^##[ \t]+links[ \t]*$/m.test(text) || /P-205/.test(text);
  const mentionsP209 = /P-209|真题|模型卡|方法卡|考点/.test(text);
  mentionTermTotals['P-209'] += countOccurrences(text, /P-209/g);
  mentionTermTotals['真题'] += countOccurrences(text, /真题/g);
  mentionTermTotals['模型卡'] += countOccurrences(text, /模型卡/g);
  mentionTermTotals['方法卡'] += countOccurrences(text, /方法卡/g);
  mentionTermTotals['考点'] += countOccurrences(text, /考点/g);

  const mergedCard = mergedByUnit.get(unitId);
  const p205LinkCount = mergedCard ? mergedCard.links.length : 0;
  const v11Rows = v11ByUnit.get(unitId) || [];
  const cardLinkRows = countCardLinkRows(text);

  // 三方一致性断言（合并导出 / v1.1 平铺 / 卡内表格行）
  if (p205LinkCount !== v11Rows.length) throw new Error(`P-205 计数不一致 ${unitId}: merged=${p205LinkCount} v11=${v11Rows.length}`);
  if (p205LinkCount !== cardLinkRows) throw new Error(`卡内 links 行数不一致 ${unitId}: card=${cardLinkRows} p205=${p205LinkCount}`);

  const inP401Sections = Object.prototype.hasOwnProperty.call(sections, unitId);
  const p209LiveQuestions = liveActive.filter((r) => r.live.secId === unitId).map((r) => r.questionId);

  // role：只由 DISPATCH §2 目标表单元格拼出（≤80 字）
  const row = dispatchRow.get(unitId);
  if (!row) throw new Error(`DISPATCH 表缺行 ${unitId}`);
  const name = row[1];
  const proj = row[2];
  const wiShort = row[7].replace(/`/g, '').split('、').map((s) => s.replace(/^P-\d{3}-/, '')).join('/');
  const distMatch = row[8].match(/(\d+)\s*=\s*(\d+)\/(\d+)\/(\d+)\/(\d+)/);
  if (!distMatch) throw new Error(`DISPATCH links 分布解析失败 ${unitId}: ${row[8]}`);
  const [, lkTotal, d1, d2, d3, d4] = distMatch;
  const role = `${proj} ${name} ${unitId}：DISPATCH派工，${wiShort}，links${lkTotal}=${d1}/${d2}/${d3}/${d4}；待${proj}落盘、P-210验收。`;
  if ([...role].length > 80) throw new Error(`role 超 80 字（${[...role].length}）: ${role}`);

  const dist = { 可用: Number(d1), 待修: Number(d2), 待接: Number(d3), 无配套: Number(d4) };
  bySubject[t.subjectCode] = {
    projectId: proj,
    subjectName: name,
    unitId,
    bytes: card.bytes,
    sha256Prefix16: card.sha256.slice(0, 16),
    lineCount: countLines(text),
    p205LinkCount,
    linksStatusDist: dist
  };

  if (/objective\.mode\s*\|\s*none/.test(text)) objectiveModeNoneCount += 1;
  if (/objective\.sampleIds\s*\|\s*\[\]/.test(text)) emptySampleIdsCount += 1;

  const targetRel = `学业工作台/盘点/项目体系/回执/${proj}/${unitId}-学习节运行卡.md`;
  const landed = fs.existsSync(repoAbs(targetRel));
  formalTargets.push({ projectId: proj, unitId, targetPath: targetRel, landed });

  entries.push({
    unitId,
    subject: t.subjectCode,
    cardPath: card.path,
    bytes: card.bytes,
    sha256: card.sha256,
    lineCount: countLines(text),
    title,
    headings,
    hasLinksSection,
    mentionsP209,
    p205LinkCount,
    inP401Sections,
    p209LiveQuestions,
    role
  });
}

// ---------- 汇总派生 ----------
const units = entries.map((e) => e.unitId);
if (JSON.stringify(units) !== JSON.stringify(CARD_ORDER)) throw new Error('entries 顺序与 CARD_ORDER 不符');
if (liveActiveUnitsInOrder.join(',') !== EXPECTED_LIVE_ACTIVE.join(',')) {
  throw new Error(`live active 顺序/集合漂移: ${liveActiveUnitsInOrder.join(',')}`);
}
const liveOnCards = liveActiveUnitsInOrder.filter((u) => units.includes(u));

const allMergedLinks = [];
for (const c of mergedLinks.cards || []) for (const l of c.links || []) allMergedLinks.push({ unitId: c.unitId, status: l.status });
const statusTotalsAll7 = { 可用: 0, 待修: 0, 待接: 0, 无配套: 0 };
for (const l of allMergedLinks) if (statusTotalsAll7[l.status] !== undefined) statusTotalsAll7[l.status] += 1;

const cardUnitSet = new Set(units);
const linksOnCardUnits = allMergedLinks.filter((l) => cardUnitSet.has(l.unitId)).length;
const extraP205Units = (mergedLinks.cards || []).map((c) => c.unitId).filter((u) => !cardUnitSet.has(u));

const statePatchFiles = fs.readdirSync(repoAbs(`${DISPATCH_REL}/state-patches`))
  .filter((f) => /^P-\d{3}-state-patch\.md$/.test(f))
  .sort();
const sixSubjectProjects = statePatchFiles.map((f) => f.match(/^(P-\d{3})-/)[1]);

const parseDispatchLine = (re) => {
  const m = dispatchCheck.stdout.match(re);
  return m ? m.slice(1).map(Number) : null;
};
const targetState = parseDispatchLine(/尚未落盘\s*(\d+)\s*｜已落盘同文\s*(\d+)\s*｜冲突\s*(\d+)/);
const patchState = parseDispatchLine(/待应用\s*(\d+)\s*\/\s*已应用\s*(\d+)/);
const landedCount = formalTargets.filter((t) => t.landed).length;

const commonHeadings = commonHeadingSets.reduce((acc, set) => acc.filter((h) => set.has(h)), [...commonHeadingSets[0]]);

const cardsInP401Sections = entries.filter((e) => e.inP401Sections).map((e) => e.unitId);
const cardsMissingFromP401Sections = entries.filter((e) => !e.inP401Sections).map((e) => e.unitId);

const baselinePinChecks = PINS.map((p) => {
  const s = readSource(p.path);
  return {
    path: p.path,
    bytesMatch: s.bytes === p.bytes,
    sha256Match: s.sha256 === p.sha256,
    bytes: s.bytes,
    sha256: s.sha256
  };
});
const baselineAllMatch = baselinePinChecks.every((x) => x.bytesMatch && x.sha256Match);

const v1Baseline = {
  数据互通索引: { path: PINS[0].path, bytes: baselinePinChecks[0].bytes, sha256: baselinePinChecks[0].sha256 },
  学习吸收层: { path: PINS[1].path, bytes: baselinePinChecks[1].bytes, sha256: baselinePinChecks[1].sha256 }
};
const v2Baseline = {
  互通扩展索引: { path: PINS[2].path, bytes: baselinePinChecks[2].bytes, sha256: baselinePinChecks[2].sha256 },
  考法接口桥: { path: PINS[3].path, bytes: baselinePinChecks[3].bytes, sha256: baselinePinChecks[3].sha256 }
};

// ---------- sources 落表（含动态卡片/补丁） ----------
const sources = [];
const sourceSeen = new Set();
for (const [r, role] of sourceDefs) {
  if (sourceSeen.has(r)) continue;
  sourceSeen.add(r);
  const s = readSource(r);
  sources.push({ path: s.path, bytes: s.bytes, sha256: s.sha256, role });
}
for (const e of entries) {
  if (sourceSeen.has(e.cardPath)) continue;
  sourceSeen.add(e.cardPath);
  sources.push({ path: e.cardPath, bytes: e.bytes, sha256: e.sha256, role: `P-210 六科学习节运行卡 v1.0 派工文本（entries 主数据；正文不复制，仅结构索引）` });
}

// ---------- gaps / proposals / howToConsume ----------
const gaps = [
  {
    id: 'G-C3-01',
    severity: 'P0',
    title: '六张卡所在 6 节与 P-209 live active 3 题所在节交集为 0',
    detail: 'v2 考法桥 p401.readiness 164 条中 live.state=active 仅 3 条：GK2026-SX-06→SX-4-2、GK2026-SX-13→SX-5-4、GK2026-SX-19→SX-3-2；六卡 unitId 为 YW-1-1/YY-0-2/SX-4-4/WL-3-4/HX-1-2/SW-1-2，实算交集 []。其余 161 题 live 非 active（unmapped/absent），P-200 候选 163 条仅 candidate-not-official，不能当作 unit 映射。卡内出现的「P-209」均为《六科九面样板数据-v0.1》sectionStats/gaps 旧快照引用，不是真题或题源指针。'
  },
  {
    id: 'G-C3-02',
    severity: 'P0',
    title: '运行卡「练/跟课学」节点无题源指针，6 卡 objective 全 none、sampleIds 全 []',
    detail: '6 张卡 evidence.objective.mode 均为 none、objective.sampleIds 均为 []（脚本实算 6/6）。卡内自述题量：YW-1-1、YY-0-2 question-map 0 条；WL-3-4 7 条全 needs-repair；HX-1-2 9 条全 needs-repair；SW-1-2 5 条全 needs-repair；SX-4-4 38 条（29 active/9 needs-repair），active 均为教材主观题且自评不计掌握。全卡「真题」0 命中、「模型卡」0、「方法卡」0；「考点」仅 WL-3-4 第 73 行 1 处，且指未准入隔离候选 QD-WL-LX-043-15、WL-TK-018（只作修复参照）。冻结 §4 schema 无 questionIds/p209Refs 字段，机器无法按题 join。'
  },
  {
    id: 'G-C3-03',
    severity: 'P1',
    title: 'P-210 仅 6 节卡，types.json 58 节中 52 节未建卡；YW/YY 两节连 P-401 节定义都没有',
    detail: 'types.json sections 实有 58 个 id（仅 SX/WL/HX/SW 四科）；6 卡中 SX-4-4、WL-3-4、HX-1-2、SW-1-2 inP401Sections=true，YW-1-1、YY-0-2=false，且 sectionAliases.textbook 与 aliases 均无 YW/YY 映射（语文/英语无题型定义，卡内 types 为「未定义（待补）」占位行）。其余 52 个 P-401 节无 P-210 运行卡。'
  },
  {
    id: 'G-C3-04',
    severity: 'P1',
    title: '派工包仍是草案：2027-01-01 实跑 6/6 未落盘、24 块状态补丁待应用',
    detail: '本通道实跑 node check-dispatch-pack.mjs（exit 0）：「尚未落盘 6｜已落盘同文 0｜冲突 0」「待应用 24 / 已应用 0」；fs 实查 回执/P-211…P-216/<节>-学习节运行卡.md 六个正式目标均不存在。P-200 侧 p210-landing-gates/land-six-subject.mjs --check（只读，本通道实跑）同样为 6 科 PENDING、已落卡 0；其 --apply 须由 P-211—P-216 窗口或 P-210 统一派发执行，本通道未执行 --apply、未写任何正式路径。'
  },
  {
    id: 'G-C3-05',
    severity: 'P1',
    title: 'P-205 合并导出 64 条仅覆盖 7 节：六卡 52 条，差 WL-3-1 12 条；7 节待修 25 条；同源双文件需指定唯一消费源',
    detail: '给-合并版-links.json（schema shouzhong/learning-run-card-links/v1，version v1.1，generated 2026-12-29）cards=7、links=64，状态合计 可用24/待修25/待接1/无配套14；六卡 6 节合计 52（21/17/1/13，与 check-dispatch-pack、check-p210-reconcile 一致），额外 WL-3-1 12 条（3/8/0/1）不在 P-210 六科范围（对账表注明旧版 WL-3-1「8 条」口径作废）。另存在 unitId-targetId-map.v1.1.json（links 平铺，88,680 B）与给-合并版-links.json（cards 包装，67,715 B）两份同源文件，消费方需指定唯一机器源并记录导出 sha256，防止第二份映射漂移。'
  },
  {
    id: 'G-C3-06',
    severity: 'P1',
    title: '卡内「2026-12-30 落盘/已落回 回执/P-21x」完成态措辞与真实现场矛盾',
    detail: '六张卡交付性质行均写「2026-12-30 落盘」，标识表 cardStatus 写「v1.0（已落回 回执/P-21x/，待 P-210 验收）」；但正式目标目录无卡（见 G-C3-04）。p210-landing-gates/HANDOFF.md 明确「六卡 header 曾称已落回……官方回执目录实际无卡；闸门按真实文件判 PENDING，未采信 header 口径」。v3 合并器与其他通道不得据卡内完成态文字判定已落盘或已验收。'
  },
  {
    id: 'G-C3-07',
    severity: 'P2',
    title: '运行路径六步全部「未实跑」、evidence 全空，卡是静态核对产物而非运行证据',
    detail: '6 张卡「运行路径」表的总览今日/学习节/跟课学练习/收口/证据回写/次日变化六步均标「否（未实跑）」；evidence.self 均为「未提供（待补）」，objective.sampleIds 均为 []。P-201/P-202/P-203/P-204/P-208 接口仅完成只读字段核对，无 todayPlan、收口、客观尝试、dueQueue、阶段包 scope 的实跑证据，不能视为学习吸收闭环已打通。'
  },
  {
    id: 'G-C3-08',
    severity: 'P2',
    title: '卡格式与学科口径不统一，且 P-209 九面为 v0.1 快照、gaps 缺 impact/nextCheck',
    detail: '①YW/YY 的 types 表是单行「未定义（待补）」占位而非空数组，机器解析需特判；②WL/SW 节点表为「无（nodes=[]）」占位行，节点表头在 SX/YW/HX/YY 为「节点（map.js nodes[].k 原文）」、WL/SW 为「节点」；③书名口径不一：SX/WL/HX/YY「必修第一册」、YW「必修上册」、SW「必修1」，且每卡并列 map.js 与 P-209 两个 book 值；④卡内 P-209 gaps 来自六科九面样板数据-v0.1.json（46,968 B），impact/nextCheck 多为「待补（P-209 gaps 未给）」，与 v2 考法桥 164 题 readiness 之间没有 questionId 级关联。'
  }
];

const proposals = [
  {
    id: 'P-C3-01',
    to: 'P-210',
    priority: 'P1',
    title: '学习节运行卡 v1.1 增可选机器字段 p209Refs / practiceRefs',
    ask: '在《边界与接口冻结》§4 schema 增加可选字段：p209Refs={questionIds,recallUnitIds,modelCardIds,methodCardIds,sourceSnapshot:{path,sha256}} 与 practiceRefs={objectiveSampleIds,quarantineCandidates:[{id,status}]}；无证据时给空数组并保留「待补」，禁止用自由文本代替 id 指针；卡版本号与变更记录同步。',
    why: '现卡对 P-209 的引用全是散文（九面 v0.1 快照与 gaps），v3 只能做结构索引、无法按 unitId/questionId join；6 卡真题/模型卡/方法卡命中均为 0，sampleIds 全空。',
    evidence: ['6 张卡 entries 结构实测', '考法桥 live active 3 题不在六节（G-C3-01）', 'G-C3-02']
  },
  {
    id: 'P-C3-02',
    to: 'P-401',
    priority: 'P0',
    title: '六卡 6 节优先题关系准入/修复，并评估 YW-1-1、YY-0-2 建节',
    ask: '①优先修复 WL-3-4(7)/HX-1-2(9)/SW-1-2(5) 全量 needs-repair 教材题的答案解析并准入，评估 SX-4-4 29 条 active 主观题的客观化与题型挂接；②评估在 types.json 为 YW-1-1/YY-0-2 建 section 与题型定义（现 58 节无语文/英语，别名表也无）；③若要把 P-209 应试真题接入六科「练」节点，须先扩 live secId 关系——当前仅 SX-4-2/SX-5-4/SX-3-2 三题 active，163 条 candidate 不得直接转 active。',
    why: '六卡「练」节点无题源、客观样本为 0；P-209 live 题与六卡节交集为 0，瓶颈在 P-401 题关系与内容准入，不在 P-210 卡面。',
    evidence: ['check-p210-reconcile PASS：52 links、九面 52/2', '卡内 question-map 计数（YW/YY=0；WL7/HX9/SW5 全待修；SX38）', 'v2 考法桥 readiness 164 条仅 3 active']
  },
  {
    id: 'P-C3-03',
    to: 'P-205',
    priority: 'P1',
    title: '指定 links 唯一机器消费源、带导出哈希，并裁定 WL-3-1 归属与 25 条待修解堵',
    ask: '在 给-合并版-links.json（cards 包装）与 unitId-targetId-map.v1.1.json（links 平铺）之间指定唯一机器源，另一份标注为派生并记录生成关系/sha256；六科卡 links 段导出时附 export sha256；裁定 WL-3-1（12 条：3 可用/8 待修/0 待接/1 无配套）是否纳入 P-210 范围；按 owner 推进 7 节 25 条待修（openTool hash/from 透传、lab-* 工具入口、资源 #71/#77/#205 错挂合入、graph/formula 学科参数等）。',
    why: '合并导出 64 条覆盖 7 节，六卡 52 条；双源并存且卡内引用的是 v1.1 平铺文件，消费者容易取错口径；待修存量集中在 P-301/P-303/P-312—P-317。',
    evidence: ['给-合并版-links.json 64 条/7 卡实测', 'unitId-targetId-map.v1.1.json 88,680 B', '对账表 §六科逐节与卡内 MAP-nn gaps']
  },
  {
    id: 'P-C3-04',
    to: 'P-211…P-216',
    priority: 'P0',
    title: '按 DISPATCH 完成 6 卡落盘与 24 块状态补丁，P-210 按 §4 验收',
    ask: '各科窗口按 DISPATCH.md §3 逐字复制 cards/<节>-学习节运行卡.md 到 回执/P-21x/、应用 state-patches 4 块 replace、复制并填实落卡回执；或由 P-210 统一派发，先用 p210-landing-gates/land-six-subject.mjs --check 复核，再单科 --apply --subject=P-21x（自动备份/可回滚），落盘后重跑 check-dispatch-pack.mjs 与 verify-p210-six-subject-landing.mjs 至「已落盘同文 6/6、已应用 24/24、PASS exit 0」；不得把派工草案、隔离自测或 --check 的 exit 0 写成已落卡。',
    why: '2027-01-01 本通道实跑仍为尚未落盘 6、补丁待应用 24/已应用 0；六个正式目标文件 fs 实查不存在。',
    evidence: ['check-dispatch-pack.mjs 实跑 stdout（exit 0）', 'land-six-subject.mjs --check 实跑：已落卡 0/待落卡 6', 'p210-landing-gates/HANDOFF.md PENDING 0/6']
  },
  {
    id: 'P-C3-05',
    to: 'P-200',
    priority: 'P2',
    title: '修正派工卡「已落盘」预写措辞，或在派工包顶部加状态权威声明',
    ask: '落盘前把六卡交付性质行与 cardStatus 中「2026-12-30 落盘」「已落回 回执/P-21x/」改为「派工文本，待 P-21x 窗口落盘」；或在 DISPATCH.md/HANDOFF.md 顶部显著声明「卡内完成态为预写，真实状态以 check-dispatch-pack/verify 闸门与目标文件为准」；各科真实落盘并验收后再由窗口更新 cardStatus。',
    why: '卡面完成态与现场 0/6 落盘矛盾，v3 合并器和其他并行通道可能把派工文本误当正式回执消费。',
    evidence: ['六卡第 3 行与标识表 cardStatus', 'G-C3-04 实跑结果', 'p210-landing-gates/HANDOFF.md 第 49 行']
  },
  {
    id: 'P-C3-06',
    to: 'P-208',
    priority: 'P2',
    title: '六科进入阶段排程需评估扩 scope（现仅 SX-4-4/WL-3-4）',
    ask: '四科卡运行路径自述阶段包 scope 仅含 SX-4-4/WL-3-4，YW/YY/HX/SW「总览今日」步骤无法实跑；若 P-209 应试吸收需覆盖六科，由 P-208 评估 stage-pack scope 的 core/safe 扩展，P-201 再据此排今日计划；本通道只提供 unitId 清单与 links 计数，不代排期、不写阶段包。',
    why: '阶段包范围是运行路径第一环，未入 scope 的四科卡只能停留在静态核对。',
    evidence: ['YW-1-1/YY-0-2/HX-1-2/SW-1-2 卡运行路径表', '边界与接口冻结.md §2/§3 P-208 唯一主人']
  }
];

const howToConsume = {
  lookupKeys: ['unitId'],
  pointerTo: [
    ...entries.map((e) => e.cardPath),
    `${P205_REL}/给-合并版-links.json`,
    `${P205_REL}/unitId-targetId-map.v1.1.json`,
    `${P209_V2_REL}/考法接口桥-v2.json`,
    `${CONTENT_LEARNING_REL}/types.json`
  ],
  examples: [
    '查 SX-4-4 的卡：entries.find(e=>e.unitId==="SX-4-4") 得 cardPath/bytes/sha256/lineCount/title/headings(9 个 H2)/p205LinkCount=5/inP401Sections=true/p209LiveQuestions=[]；卡正文不复制，按 cardPath 读原文件，links 明细在 P-205 合并导出 cards[unitId="SX-4-4"].links。',
    '读 WL-3-4：entry 显示 p205LinkCount=10（3/4/0/3）、inP401Sections=true、p209LiveQuestions=[]；卡内 9 条 gaps 含 7 条教材题全 needs-repair 与九面 2 个 gap（处理路径/核心判断依据）。注意 P-209 live 三题在 SX-4-2/SX-5-4/SX-3-2，不得因同属数学/物理或相邻节误挂到 SX-4-4/WL-3-4。',
    '题→节反查：本通道不提供 questionId 索引；先查 v2 考法桥 p401.readiness[].live.state==="active" 的 live.secId（仅 3 题），再以 unitId join 本通道 entries 与 P-205 links；其余 161 题 unitId=null（pending-official），163 条 candidate 仅 candidate-not-official。'
  ]
};

const boundary = {
  reads: [
    '六张学习节运行卡派工文本 + DISPATCH/HANDOFF/target-paths/六份 state-patches',
    'P-210 边界与接口冻结 v1.1、六科样板对账表、第二波样板、数理首棒统筹、两个 check 脚本',
    'P-205 给-合并版-links.json 与 unitId-targetId-map.v1.1.json（只读解析+交叉核对）',
    'P-401 content/learning/types.json（58 sections/别名）',
    'P-209 v2 考法接口桥 p401.readiness（只读）与六科九面 v0.1（仅 check 子进程读取）',
    'P-200 p210-landing-gates 的 land-six-subject.mjs 源码与 HANDOFF（仅 --check 只读实跑，未 --apply）',
    'v1/v2 基线四个数据文件的现场 bytes/sha256 哈希核对'
  ],
  doesNotDo: [
    '只写本通道目录三个交付文件；不改 P-210/P-211—P-216/P-205/P-401/P-200/P-209 正式源、content/、应用/ 等任何其他路径',
    '不执行 land-six-subject --apply、不写状态/回执/备份、不 git、不联网',
    '不把卡正文复制进 channel.json，只放结构索引与指针',
    '不把 163 条 candidate 关系、隔离区 quarantine 题或 v0.1 九面快照当作 live 题源/正式映射',
    '不重算 P-401 题关系、不重建 P-205 links 映射、不重跑 P-209 v33/复合卡/pending62 等正式三源'
  ]
};

const obj = {
  schema: 'p209/interop-v3/channel-v1',
  channel: 'p210-six-subject',
  title: 'P-210 六科学习运行：6 张学习节运行卡 v1.0 只读结构索引（unitId 对齐 P-205 links / P-401 sections / P-209 live 题）',
  generatedAt: '2027-01-01T10:30:00+08:00',
  status: 'ready-for-consumption',
  owner: 'P-209 应试专项（互通 v3 并行通道 C3）',
  v1Baseline,
  v2Baseline,
  sources,
  summary: {
    cardCount: entries.length,
    units,
    bySubject,
    totalBytes,
    totalLineCount,
    dispatchPackChecks: dispatchCheck,
    landingGateChecks: landingCheck,
    p210ReconcileCheck: reconcileCheck,
    landingState: {
      formalCardTargetsExisting: landedCount,
      landed: landedCount,
      pending: entries.length - landedCount,
      statePatchesPending: patchState ? patchState[0] : null,
      statePatchesApplied: patchState ? patchState[1] : null,
      targetStateFromChecker: targetState ? { notLanded: targetState[0], sameTextLanded: targetState[1], conflict: targetState[2] } : null,
      formalTargets
    },
    p205CoveredUnitsOnCards: entries.filter((e) => mergedByUnit.has(e.unitId)).length,
    p205Export: {
      path: `${P205_REL}/给-合并版-links.json`,
      schema: mergedLinks.schema,
      version: mergedLinks.version,
      generated: mergedLinks.generated,
      units: (mergedLinks.cards || []).length,
      totalLinks: allMergedLinks.length,
      statusTotalsAll7Units: statusTotalsAll7,
      linksOnCardUnits,
      extraUnitsNotOnSixCards: extraP205Units
    },
    p209LiveActiveUnits: liveActiveUnitsInOrder,
    p209LiveActiveUnitsOnCards: liveOnCards,
    p209LiveActiveQuestions: liveActive.map((r) => ({ questionId: r.questionId, secId: r.live.secId })),
    mentionsP209Count: entries.filter((e) => e.mentionsP209).length,
    mentionTermTotals,
    sixSubjectProjects,
    typesSectionsTotal: sectionIds.length,
    cardsInP401Sections,
    cardsMissingFromP401Sections,
    commonHeadingsAcrossSixCards: commonHeadings,
    objectiveModeNoneCount,
    emptySampleIdsCount,
    baselinePinChecks: { allMatch: baselineAllMatch, items: baselinePinChecks }
  },
  entries,
  howToConsume,
  boundary,
  gaps,
  proposals
};

const out = JSON.stringify(obj, null, 2) + '\n';
fs.writeFileSync(path.join(HERE, 'channel.json'), out, 'utf8');
console.log(`P209_INTEROP_V3_CHANNEL_OK p210-six-subject entries=${entries.length} sources=${sources.length} gaps=${gaps.length} proposals=${proposals.length} bytes=${Buffer.byteLength(out, 'utf8')}`);
console.log(`dispatchCheck exit=${dispatchCheck.exitCode} passed=${dispatchCheck.passed}; landingCheck exit=${landingCheck.exitCode}; reconcileCheck exit=${reconcileCheck.exitCode}; baselineAllMatch=${baselineAllMatch}`);
