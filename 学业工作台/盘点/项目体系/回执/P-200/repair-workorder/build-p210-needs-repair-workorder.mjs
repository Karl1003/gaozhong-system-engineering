import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_SYSTEM = path.resolve(HERE, '..', '..', '..');
const REPO = path.resolve(PROJECT_SYSTEM, '..', '..', '..');
const WS = path.join(REPO, '学业工作台');
const CONTENT = path.join(WS, 'content');
const QMAP = path.join(CONTENT, 'learning', 'question-map.json');
const BANKS = path.join(CONTENT, 'quiz', 'banks');
const OUT_DIR = path.join(PROJECT_SYSTEM, '回执', 'P-200', 'proposals');
const OUT_JSON = path.join(OUT_DIR, '20261230-P210-needs-repair30-修复工单.json');
const OUT_MD = path.join(OUT_DIR, '20261230-P210-needs-repair30-修复工单.md');
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const shaFile = (p) => sha(fs.readFileSync(p));
const norm = (p) => p.replace(/\\/g, '/');
const subjects = [
  { sectionId: 'YW-1-1', subject: 'YW', subjectName: '语文', projectId: 'P-211' },
  { sectionId: 'YY-0-2', subject: 'YY', subjectName: '英语', projectId: 'P-213' },
  { sectionId: 'SX-4-4', subject: 'SX', subjectName: '数学', projectId: 'P-212' },
  { sectionId: 'WL-3-4', subject: 'WL', subjectName: '物理', projectId: 'P-214' },
  { sectionId: 'HX-1-2', subject: 'HX', subjectName: '化学', projectId: 'P-215' },
  { sectionId: 'SW-1-2', subject: 'SW', subjectName: '生物', projectId: 'P-216' },
];
const qmap = JSON.parse(fs.readFileSync(QMAP, 'utf8'));
const bankFiles = fs.readdirSync(BANKS).filter(f => f.endsWith('.json')).sort();
const bankMap = new Map();
const bankData = [];
for (const f of bankFiles) {
  const full = path.join(BANKS, f);
  const j = JSON.parse(fs.readFileSync(full, 'utf8'));
  const items = Array.isArray(j.items) ? j.items : (Array.isArray(j) ? j : []);
  for (const it of items) {
    if (!it || !it.id) continue;
    if (!bankMap.has(it.id)) bankMap.set(it.id, []);
    bankMap.get(it.id).push({ file: norm(path.relative(WS, full).split(path.sep).join('/')), item: it });
  }
  bankData.push({ file: norm(path.relative(WS, full).split(path.sep).join('/')), sha256: shaFile(full), items: items.length });
}
const sectionRows = [];
const allEntries = [];
function probeSourceFile(sourceFile, stem) {
  if (!sourceFile) return { sourcePath: null, sourcePathExists: false, sourceLineHint: null, sourceMatchText: null };
  const rel = sourceFile.replace(/\\/g, '/');
  const full = rel.startsWith('电子书域/')
    ? path.join(WS, '料', rel)
    : path.join(WS, '料', '知识资产', '教材Markdown拆分-v1', rel);
  if (!fs.existsSync(full)) return { sourcePath: norm(path.relative(REPO, full).split(path.sep).join('/')), sourcePathExists: false, sourceLineHint: null, sourceMatchText: null };
  const lines = fs.readFileSync(full, 'utf8').split(/\r?\n/);
  const candidates = ((stem || '').match(/[\u4e00-\u9fa5]{4,}/g) || []).sort((a, b) => b.length - a.length).slice(0, 12);
  for (const c of candidates) {
    const idx = lines.findIndex(l => l.includes(c));
    if (idx >= 0) return { sourcePath: norm(path.relative(REPO, full).split(path.sep).join('/')), sourcePathExists: true, sourceLineHint: idx + 1, sourceMatchText: c };
  }
  return { sourcePath: norm(path.relative(REPO, full).split(path.sep).join('/')), sourcePathExists: true, sourceLineHint: null, sourceMatchText: null };
}
for (const s of subjects) {
  const entries = (qmap.entries || []).filter(e => e.secId === s.sectionId);
  const counts = { total: entries.length, active: 0, needsRepair: 0, quarantined: 0 };
  for (const e of entries) {
    if (e.status === 'active') counts.active += 1;
    else if (e.status === 'needs-repair') counts.needsRepair += 1;
    else if (e.status === 'quarantined') counts.quarantined += 1;
  }
  const items = [];
  for (const e of entries.filter(x => x.status === 'needs-repair')) {
    const hits = bankMap.get(e.id) || [];
    const hit = hits[0] || null;
    const b = hit ? hit.item : null;
    const missingFields = [];
    if (e.statusDefects?.includes('missing-answer') || b?.hasAnswer !== true) missingFields.push('answer');
    if (e.statusDefects?.includes('missing-solution') || b?.hasSolution !== true) missingFields.push('solution');
    const locatorMissing = [];
    for (const [k, label] of [['sourceRef', 'sourceRef'], ['page', 'page'], ['qNo', 'qNo'], ['block', 'block'], ['edition', 'edition'], ['volume', 'volume']]) {
      if (b && (b[k] === undefined || b[k] === null || b[k] === '')) locatorMissing.push(label);
    }
    const probe = b ? probeSourceFile(b.sourceFile, b.stem) : { sourcePath: null, sourcePathExists: false, sourceLineHint: null, sourceMatchText: null };
    const item = {
      id: e.id,
      subject: s.subject,
      subjectName: s.subjectName,
      projectId: s.projectId,
      sectionId: s.sectionId,
      questionMap: {
        status: e.status,
        secId: e.secId,
        typeId: e.typeId || null,
        level: e.level || null,
        knowledge: e.knowledge || null,
        reason: e.reason || null,
        statusReason: e.statusReason || null,
        statusDefects: e.statusDefects || [],
        statusUpdatedAt: e.statusUpdatedAt || null,
      },
      bank: hit ? {
        file: hit.file,
        found: true,
        duplicateMatches: hits.length,
        id: b.id,
        source: b.source || null,
        kind: b.kind || null,
        type: b.type || null,
        edition: b.edition || null,
        volume: b.volume || null,
        chapter: b.chapter || null,
        section: b.section || null,
        block: b.block || null,
        qNo: b.qNo ?? null,
        page: b.page || null,
        sourceRef: b.sourceRef || null,
        sourceFile: b.sourceFile || null,
        stem: b.stem || null,
        note: b.note || null,
        ocr: b.ocr === true,
        quality: b.quality || null,
        n: b.n ?? null,
        sourcePath: probe.sourcePath,
        sourcePathExists: probe.sourcePathExists,
        sourceLineHint: probe.sourceLineHint,
        sourceMatchText: probe.sourceMatchText,
        locatorMissing,
        hasSourceRef: typeof b.sourceRef === 'string' && b.sourceRef.trim().length > 0,
        hasAnswer: b.hasAnswer === true,
        hasSolution: b.hasSolution === true,
      } : { found: false, file: null, stem: null, locatorMissing: ['all'], hasSourceRef: false },
      requiredRepair: {
        targetFields: ['hasAnswer=true', ...(missingFields.includes('answer') ? ['answer'] : []), 'answerSource', 'hasSolution=true', ...(missingFields.includes('solution') ? ['solution'] : []), 'reviewedAt', 'reviewedBy'],
        missing: missingFields,
        locatorMissing,
        note: '须依据课本/教师或可复核推导填入；不得编造。若定位元数据或 OCR 题干有缺/疑，先对照课本原题补全题干与定位，再写答案/解析；answerSource/reviewedBy 用真实来源与复核者标识，同步 question-map 前由 P-401 复核。'
      },
      suggestedAcceptance: [
        `node 回执/P-402/check-p210-needs-repair.mjs（若 owner 尚无脚本，则使用本工单 check）`,
        `question-map ${e.id} status 仍 needs-repair 直至 answer/solution 复核完成；不得提前写 active`
      ]
    };
    items.push(item);
    allEntries.push(item);
  }
  sectionRows.push({ ...s, counts, items });
}
const now = new Date().toISOString();
const out = {
  schema: 'shouzhong/p200/p210-needs-repair-workorder/v1',
  generatedAt: now,
  title: 'P-210 六科 needs-repair 30 条修复工单（只读派工，不改 content）',
  status: '只读工单，待 P-402/P-401 修复；不关闭任何格',
  boundary: '本工单只读 content/learning/question-map.json 与 content/quiz/banks/*.json 生成；只写 P-200 proposals；不改 content、状态、回执、应用或六科文件。',
  sources: {
    questionMap: { path: norm(path.relative(WS, QMAP).split(path.sep).join('/')), sha256: shaFile(QMAP) },
    banks: bankData,
  },
  summary: {
    totalNeedsRepair: allEntries.length,
    sectionsWithRepair: sectionRows.filter(r => r.counts.needsRepair > 0).length,
    bySection: sectionRows.map(r => ({ sectionId: r.sectionId, projectId: r.projectId, subjectName: r.subjectName, ...r.counts })),
    allDefects: [...new Set(allEntries.flatMap(e => e.questionMap.statusDefects))].sort(),
    locatorGapEntries: allEntries.filter(e => e.bank.locatorMissing.length > 0).length,
    missingSourceRefEntries: allEntries.filter(e => !e.bank.hasSourceRef).length,
    ocrTrueEntries: allEntries.filter(e => e.bank.ocr === true).length,
    sourcePathExistsEntries: allEntries.filter(e => e.bank.sourcePathExists === true).length,
    sourceLineMatchedEntries: allEntries.filter(e => e.bank.sourceLineHint !== null).length,
    locatorMissingHistogram: allEntries.reduce((acc, e) => { for (const k of e.bank.locatorMissing) acc[k] = (acc[k] || 0) + 1; return acc; }, {}),
  },
  entries: allEntries,
};
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(OUT_JSON, JSON.stringify(out, null, 2) + '\n');

const md = [];
md.push('# P-210 六科 needs-repair 30 条修复工单');
md.push('');
md.push('- 性质：**只读派工工单，不改 content、不关闭任何格**；请 P-402 / P-401 按条修复并回执。');
md.push(`- 生成时间：${now}`);
md.push(`- 上游事实源：\`${out.sources.questionMap.path}\`（sha256 \`${out.sources.questionMap.sha256}\`）；\`content/quiz/banks/*.json\`（${bankData.length} 个文件，逐文件哈希见 JSON）。`);
md.push('- 口径：只列六科当前 `question-map` status=`needs-repair` 的题；按题号全列，不删题、不编造答案。');
md.push('- 修复后进度复核：`node 回执/P-200/repair-workorder/check-p210-needs-repair-repaired.mjs`（当前 live `PENDING 0/30`，exit 2）；仅当题库 `answer`、`answerSource`、`solution` 均非空且 `hasAnswer=true`、`hasSolution=true`、`question-map` status 转 `active` 时，该条才计 fixed；30/30 转 `ALL_FIXED`（exit 0）。');
md.push('');
md.push('> 额外发现：30 条中有 **' + out.summary.locatorGapEntries + ' 条**题库定位元数据不全（缺 sourceRef/page/qNo/block/edition/volume 中至少一项），其中 **' + out.summary.missingSourceRefEntries + ' 条无 sourceRef**；30 条均 `ocr=true`。修复前请 P-402 对照原书/原文补全定位与题干，切勿在 OCR 题干残缺时臆写答案。');
md.push('');
md.push('## 汇总');
md.push('');
md.push('| 项目 | 节 | 学科 | 挂题 | active | needs-repair | quarantined | 本工单条数 |');
md.push('| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |');
for (const r of sectionRows) {
  md.push(`| ${r.projectId} | ${r.sectionId} | ${r.subjectName} | ${r.counts.total} | ${r.counts.active} | ${r.counts.needsRepair} | ${r.counts.quarantined} | ${r.items.length} |`);
}
md.push('');
md.push('- 定位元数据缺口直方：' + Object.entries(out.summary.locatorMissingHistogram).map(([k, v]) => `${k}=${v}`).join(' / '));
md.push(`- 原始教材 Markdown 可定位性：sourcePath 存在 ${out.summary.sourcePathExistsEntries}/30；按题干中文片段自动命中行号 ${out.summary.sourceLineMatchedEntries}/30（仅作定位提示，修复前仍须人工对照原书）。`);
md.push('');
md.push('## 逐科逐题修复清单');
md.push('');
for (const r of sectionRows) {
  md.push(`### ${r.sectionId} ${r.subjectName}（${r.projectId}）— needs-repair ${r.items.length} 条`);
  md.push('');
  if (!r.items.length) {
    md.push('- 无 needs-repair 条目（不等同已闭；本节为 question-map 0 条/active 0，缺口另见证据链解锁清单）。');
    md.push('');
    continue;
  }
  for (const it of r.items) {
    md.push(`#### ${it.id}`);
    md.push('');
    md.push(`- 缺陷：\`${(it.questionMap.statusDefects || []).join('`、`')}\`；缺失字段：**${it.requiredRepair.missing.join(' + ')}**`);
    md.push(`- 状态原因：${it.questionMap.statusReason || '—'}`);
    md.push(`- 题干：${it.bank.stem || '（题库未找到该 id，需先核题库归属）'}`);
    if (it.bank.found) {
      md.push(`- 题库定位：\`${it.bank.file}\`｜${it.bank.edition || ''} ${it.bank.volume || ''}｜${it.bank.chapter || ''} ${it.bank.section || ''} ${it.bank.block || ''} 第 ${it.bank.qNo ?? '?'} 题｜${it.bank.page || '页码未记'}`);
      md.push(`- sourceRef：${it.bank.sourceRef || '未记（需按 sourceTitle/section/n 回溯原书定位）'}`);
      if (it.bank.locatorMissing.length) md.push(`- ⚠ 定位元数据缺：${it.bank.locatorMissing.join('、')}；修复前须对照原书补全。`);
      if (it.bank.ocr) md.push('- ⚠ 题库标记 ocr=true；题干可能有公式/图形/空格失真，修复前须核对原题。');
      md.push(`- 当前标记：hasAnswer=${it.bank.hasAnswer}；hasSolution=${it.bank.hasSolution}；kind=${it.bank.kind || '—'}`);
      if (it.bank.duplicateMatches > 1) md.push(`- ⚠ 题库同 id 重复匹配 ${it.bank.duplicateMatches} 处，修复前需先定位唯一记录。`);
      if (it.bank.sourcePath) md.push(`- 教材源文件：\`${it.bank.sourcePath}\`${it.bank.sourcePathExists ? '' : '（⚠ 文件不存在）'}${it.bank.sourceLineHint ? `（题干片段命中第 ${it.bank.sourceLineHint} 行：「${it.bank.sourceMatchText}」）` : '（未能自动命中题干行，需按章节人工定位）'}`);
    } else {
      md.push('- ⚠ 在所有 bank 文件中未找到同 id 记录；请 P-402 先核题库归属，不得凭空补。');
    }
    md.push(`- 修复目标字段：${it.requiredRepair.targetFields.map(x => `\`${x}\``).join('、')}`);
    md.push(`- 修复要求：${it.requiredRepair.note}`);
    md.push('');
  }
}
md.push('## owner 验收与边界');
md.push('');
md.push('1. P-402 修复后须回执本工单每条的 `answer` / `solution` / `answerSource` / `reviewedAt` / `reviewedBy`，并保留原题 stem 与 sourceRef 不变。');
md.push('2. P-401 复核后按既有流程更新 `question-map` 对应条目的 `status`（仅复核通过的才可转 active）；不得提前标 active。');
md.push('3. 本工单不改 `question-map`、banks、状态或回执；P-200 只做只读复核与登记。');
md.push('4. 六科中 YW-1-1 / YY-0-2 无 needs-repair 条目，其缺口为 question-map 0 条/无 active，见《P-210 六科接口缺口关闭清单》证据链解锁清单。');
md.push('');
md.push('## 五项原则验收表');
md.push('');
md.push('| 层 | 依据成立？ | 证据 | 档位 |');
md.push('| --- | --- | --- | --- |');
md.push('| 实用性 | 是 | 30 条逐题给题干、题库定位、sourceRef、缺失字段与修复目标字段，owner 可直接照单修 | 可直接执行 |');
md.push('| 体系化 | 是 | 只读 question-map 与 banks 两个正式事实源，逐条对齐，不另造题号 | 单一事实源 |');
md.push('| 模块化 | 是 | 按四科分节、逐题独立，任一条可独立修与回执 | 独立修复 |');
md.push('| 集成（一体化） | 是 | 修复后接 P-401 复核与 question-map 转 active，再接证据链复验 | 链路口径一致 |');
md.push('| 统一性 | 是 | 题号、节 ID、项目号、statusDefects 与正式文件一致 | 一致 |');
md.push('');
md.push('## 开源借鉴卡');
md.push('');
md.push('| 层 | 查了什么 | 命中什么 | 借用级别 |');
md.push('| --- | --- | --- | --- |');
md.push('| 项目 / 子项目 | 无外网检索；沿用 P-200 既有 owner 派工单模板 | 无外部依赖 | L5 |');
md.push('| 模块 / 小模块 | 无 | 只读派生修复工单 | L5 |');
md.push('');
fs.writeFileSync(OUT_MD, md.join('\n') + '\n');
console.log(`build-p210-needs-repair-workorder: entries=${allEntries.length}; sectionsWithRepair=${out.summary.sectionsWithRepair}`);
console.log(` - json=${norm(OUT_JSON)} sha256=${shaFile(OUT_JSON)}`);
console.log(` - md=${norm(OUT_MD)} sha256=${shaFile(OUT_MD)}`);
