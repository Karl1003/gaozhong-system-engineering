import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const DRAFT_ID = 'p210-six-card-hooks';
const REL = '学业工作台/盘点/项目体系';
const DISPATCH_REL = `${REL}/回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-20261230`;
const CARDS_REL = `${DISPATCH_REL}/cards`;
const RUN_CARDS_REL = `${REL}/回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft`;
const FREEZE_REL = `${REL}/回执/P-210/边界与接口冻结.md`;
const TEMPLATE_REL = `${RUN_CARDS_REL}/_模板-学习节运行卡v1.md`;
const DEEP_CHECK_REL = `${RUN_CARDS_REL}/check-run-cards.mjs`;
const PACK_CHECK_REL = `${DISPATCH_REL}/check-dispatch-pack.mjs`;
const LAND_REL = `${REL}/回执/P-200/subagents/P206回填源级方案-20261230/p210-landing-gates/land-six-subject.mjs`;
const INDEX_REL = `${REL}/回执/P-209/互通/v4/data/统一查询索引-v4.json`;

const SECTIONS = [
  { sec: 'YW-1-1', proj: 'P-211', code: 'YW' },
  { sec: 'YY-0-2', proj: 'P-213', code: 'YY' },
  { sec: 'SX-4-4', proj: 'P-212', code: 'SX' },
  { sec: 'WL-3-4', proj: 'P-214', code: 'WL' },
  { sec: 'HX-1-2', proj: 'P-215', code: 'HX' },
  { sec: 'SW-1-2', proj: 'P-216', code: 'SW' }
];
const REQUIRED_H2 = ['标识', 'nodes', 'types', 'links', 'evidence', 'gaps', '运行路径', 'sourceRefs', '待补清单'];
const CARD_KEYS = ['questionIds', 'recallUnitIds', 'modelCardIds', 'methodCardIds'];

function findRepoRoot() {
  let d = here;
  for (let i = 0; i < 14; i += 1) {
    if (fs.existsSync(path.join(d, FREEZE_REL))) return d;
    const p = path.dirname(d);
    if (p === d) break;
    d = p;
  }
  return null;
}

function parseJson(text, label) {
  try {
    const bom = String.fromCharCode(0xfeff);
    return { ok: true, value: JSON.parse(text.startsWith(bom) ? text.slice(1) : text) };
  } catch (e) {
    return { ok: false, error: `${label} JSON 解析失败: ${e.message}` };
  }
}

function h2Headings(md) {
  return [...md.matchAll(/^##\s+(.+?)\s*$/gm)].map((m) => m[1].trim());
}

function extractP209Block(md) {
  const lines = md.split(/\r?\n/);
  const starts = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (/^##\s+p209Refs\s*$/.test(lines[i])) starts.push(i);
  }
  if (starts.length === 0) return { present: false };
  if (starts.length > 1) return { present: true, parseError: `存在 ${starts.length} 个 ## p209Refs 节（应至多 1 个）` };
  const start = starts[0];
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i += 1) {
    if (/^##\s+/.test(lines[i])) { end = i; break; }
  }
  const body = lines.slice(start + 1, end).join('\n');
  const fence = body.match(/```json\s*([\s\S]*?)```/);
  if (!fence) return { present: true, parseError: 'p209Refs 节内缺 ```json 代码块' };
  const parsed = parseJson(fence[1], 'p209Refs 块');
  if (!parsed.ok) return { present: true, parseError: parsed.error };
  return { present: true, data: parsed.value };
}

function validateBlockShape(data, sec, index) {
  const errs = [];
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    errs.push('块根不是 JSON 对象');
    return errs;
  }
  if (data.unitId !== sec) errs.push(`unitId=${data.unitId} 与卡节 ${sec} 不一致`);
  for (const k of CARD_KEYS) {
    if (data[k] !== undefined && !Array.isArray(data[k])) errs.push(`${k} 必须是数组`);
  }
  const qids = Array.isArray(data.questionIds) ? data.questionIds : [];
  const mids = Array.isArray(data.modelCardIds) ? data.modelCardIds : [];
  if (index) {
    const byQ = index.byQuestionId || {};
    const eligible = Object.values(byQ).filter((q) => q.unitId === sec
      && (!q.relation || q.relation.liveState === 'active'));
    const eligQ = new Set(eligible.map((q) => q.questionId));
    const eligM = new Set(eligible.flatMap((q) => [q.ids?.modelCardId, ...(q.recallUnits?.model || [])].filter(Boolean)));
    for (const id of qids) if (!eligQ.has(id)) errs.push(`questionId 越界或 unitId 未命中 ${sec}: ${id}`);
    for (const id of mids) if (!eligM.has(id)) errs.push(`modelCardId 非本节 active 题模型卡: ${id}`);
  } else if (qids.length || mids.length) {
    errs.push('v4 统一索引缺失，非空指针无法跨核（待索引可用后复核）');
  }
  return errs;
}

function evaluate(inputs) {
  const checks = [];
  const add = (id, status, evidence) => checks.push({ id, status, evidence });
  const files = inputs.files;
  const get = (rel) => (files.has(rel) ? files.get(rel) : null);

  const draft = inputs.draft || null;
  add('C0', draft && Array.isArray(draft.fields) && draft.fields.length >= 2
    && Array.isArray(draft.ops) && draft.ops.length >= 2
    && Array.isArray(draft.acceptance) && draft.acceptance.length >= 3
    && Array.isArray(draft.fromProposals) && draft.fromProposals.includes('P-C3-01')
    ? 'PASS' : 'DRIFT',
  draft ? `draft.json fields=${draft.fields?.length ?? 0} ops=${draft.ops?.length ?? 0} acceptance=${draft.acceptance?.length ?? 0} fromProposals=${(draft.fromProposals || []).join('/')}`
    : 'draft.json 缺失或不可解析');

  const freeze = get(FREEZE_REL);
  if (!freeze) {
    add('C1', 'DRIFT', '边界与接口冻结.md 不可读（路径漂移？）');
  } else {
    const ok = freeze.includes('shouzhong/learning-run-card/v1') && freeze.includes('## 4. 统一接口契约 v1');
    add('C1', ok ? 'PASS' : 'DRIFT', ok ? '冻结 §4 与 schema 常量存在' : '冻结 §4 锚点或 schema 常量缺失');
  }

  let cardsStructOk = true;
  const structEv = [];
  for (const s of SECTIONS) {
    const md = get(`${CARDS_REL}/${s.sec}-学习节运行卡.md`);
    if (md == null) { cardsStructOk = false; structEv.push(`${s.sec}=缺卡`); continue; }
    const hs = h2Headings(md);
    const missing = REQUIRED_H2.filter((h) => !hs.includes(h));
    const extra = hs.filter((h) => !REQUIRED_H2.includes(h));
    const hasEv = md.includes('objective.mode') && md.includes('objective.sampleIds');
    const shapeOk = hs.length === 9 || (hs.length === 10 && extra.length === 1 && extra[0] === 'p209Refs');
    if (missing.length || !hasEv || !shapeOk) {
      cardsStructOk = false;
      structEv.push(`${s.sec}=H2${hs.length}/缺[${missing.join(',') || '无'}]/多[${extra.join(',') || '无'}]/evidence${hasEv ? 'ok' : '缺'}`);
    } else {
      structEv.push(`${s.sec}=${hs.length}H2+evidence`);
    }
  }
  add('C2', cardsStructOk ? 'PASS' : 'DRIFT', cardsStructOk ? `六张派工卡结构同构：${structEv.join('；')}` : `结构漂移：${structEv.join('；')}`);

  const land = get(LAND_REL);
  const copyWriteLine = ['fs.write', 'FileSync(target.targetAbs, sourceBuf)'].join('');
  const landPins = land ? [
    copyWriteLine,
    'sha256(readBack) !== sourceSha',
    'sha256(cardBuf) === sha256(srcBuf)'
  ] : [];
  const landOk = !!land && landPins.every((p) => land.includes(p));
  add('C3', landOk ? 'PASS' : 'DRIFT', landOk ? 'land-six-subject.mjs 字节复制+回读+自测三处锚点存在（无需改 land）' : 'land 脚本缺失或字节复制机制已变，ops 需重出');

  if (inputs.runners?.deep?.ok) {
    add('C4', 'PASS', `check-run-cards.mjs exit 0：${String(inputs.runners.deep.stdout || '').trim().split(/\r?\n/)[0]}`);
  } else if (inputs.runners?.deep) {
    add('C4', 'DRIFT', `深度 checker 失败 exit=${inputs.runners.deep.code}：${String(inputs.runners.deep.stderr || inputs.runners.deep.stdout || '').trim().split(/\r?\n/).slice(-3).join(' / ')}`);
  } else {
    add('C4', 'DRIFT', 'check-run-cards.mjs 未执行');
  }
  if (inputs.runners?.pack?.ok) {
    add('C5', 'PASS', `check-dispatch-pack.mjs exit 0：${String(inputs.runners.pack.stdout || '').trim().split(/\r?\n/)[0]}`);
  } else if (inputs.runners?.pack) {
    add('C5', 'DRIFT', `派工包 checker 失败 exit=${inputs.runners.pack.code}：${String(inputs.runners.pack.stderr || inputs.runners.pack.stdout || '').trim().split(/\r?\n/).slice(-3).join(' / ')}`);
  } else {
    add('C5', 'DRIFT', 'check-dispatch-pack.mjs 未执行');
  }

  const indexText = get(INDEX_REL);
  let index = null;
  if (indexText == null) {
    add('C6', 'PENDING', 'v4 统一查询索引尚未落盘；空集基线待索引可用后复核（不影响 PENDING）');
  } else {
    const ip = parseJson(indexText, '统一查询索引');
    if (!ip.ok) {
      add('C6', 'PENDING', `索引暂不可解析：${ip.error}`);
    } else {
      index = ip.value;
      const qs = Object.values(index.byQuestionId || {});
      const withUnit = qs.filter((q) => q.unitId).length;
      const sixHit = qs.filter((q) => SECTIONS.some((s) => s.sec === q.unitId)).length;
      const perSec = SECTIONS.map((s) => {
        const live = index.byUnitId?.[s.sec]?.p209?.liveQuestionCount;
        const elig = qs.filter((q) => q.unitId === s.sec).length;
        return `${s.sec}:${live ?? elig}`;
      });
      const baseline = withUnit === 3 && sixHit === 0 && perSec.every((x) => x.endsWith(':0'));
      add('C6', baseline ? 'PASS' : 'PENDING',
        `索引基线：questions=${qs.length} withUnit=${withUnit} 命中六节=${sixHit}；${perSec.join(' ')}${baseline ? '（与 2027-01-01 空集基线一致）' : '（基线已变化，回填前需更新 note/ops）'}`);
    }
  }

  const freezeAdopt = freeze && freeze.includes('"p209Refs"') && freeze.includes('practiceRefs') && freeze.includes('sourceSnapshot');
  add('A1', freezeAdopt ? 'PASS' : 'PENDING', freezeAdopt ? '冻结 §4 已含 p209Refs/practiceRefs/sourceSnapshot 可选契约' : '冻结 §4 尚未增 p209Refs/practiceRefs');

  for (const s of SECTIONS) {
    const sourceRel = `${CARDS_REL}/${s.sec}-学习节运行卡.md`;
    const formalRel = `${REL}/回执/${s.proj}/${s.sec}-学习节运行卡.md`;
    const sourceMd = get(sourceRel);
    const formalMd = get(formalRel);
    let found = null;
    let location = '';
    if (sourceMd != null) {
      const b = extractP209Block(sourceMd);
      if (b.present) { found = b; location = '派工源卡'; }
    }
    if (!found && formalMd != null) {
      const b = extractP209Block(formalMd);
      if (b.present) { found = b; location = '正式落盘卡'; }
    }
    const id = `A${2 + SECTIONS.indexOf(s)}`;
    if (!found) {
      add(id, 'PENDING', `${s.sec}（${s.proj}）：派工源与正式目标均无 p209Refs 块`);
    } else if (found.parseError) {
      add(id, 'FAIL', `${s.sec}（${location}）：${found.parseError}`);
    } else {
      const errs = validateBlockShape(found.data, s.sec, index);
      if (errs.length) add(id, 'FAIL', `${s.sec}（${location}）：${errs.join('；')}`);
      else add(id, 'PASS', `${s.sec}（${location}）：块合法 q=${(found.data.questionIds || []).length} model=${(found.data.modelCardIds || []).length} recall=${(found.data.recallUnitIds || []).length}`);
    }
  }

  const template = get(TEMPLATE_REL);
  add('A8', template && template.includes('p209Refs') ? 'PASS' : 'PENDING',
    template ? '模板已含 p209Refs 节形状说明' : '模板 L42-L44 尚未同步 p209Refs');

  const deep = get(DEEP_CHECK_REL);
  const deepAdopt = deep && deep.includes('p209Refs') && deep.includes('REQUIRED_SECTIONS');
  add('A9', deepAdopt ? 'PASS' : 'PENDING',
    deepAdopt ? 'check-run-cards.mjs 已含可选 p209Refs 解析（须未加入必需节）' : 'check-run-cards.mjs 尚未收紧可选 p209Refs 校验');

  const pack = get(PACK_CHECK_REL);
  add('A10', pack && pack.includes('p209Refs') ? 'PASS' : 'PENDING',
    pack ? 'check-dispatch-pack.mjs 已含可选 p209Refs 形状校验' : 'check-dispatch-pack.mjs 尚未同步可选校验');

  return finalize(checks);
}

function finalize(checks) {
  const hasDrift = checks.some((c) => c.status === 'DRIFT');
  const hasFail = checks.some((c) => c.status === 'FAIL');
  const adoptionIds = ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9', 'A10'];
  const adoption = checks.filter((c) => adoptionIds.includes(c.id));
  const adoptedPass = adoption.filter((c) => c.status === 'PASS').length;
  const allAdopted = adoption.every((c) => c.status === 'PASS');
  const noneAdopted = adoption.every((c) => c.status === 'PENDING');
  let status;
  if (hasDrift) status = 'DRIFT';
  else if (hasFail || (adoptedPass > 0 && !allAdopted)) status = 'PARTIAL';
  else if (allAdopted) status = 'PASS';
  else if (noneAdopted) status = 'PENDING';
  else status = 'PARTIAL';
  return { status, passed: checks.filter((c) => c.status === 'PASS').length, total: checks.length, checks };
}

function runNode(scriptRel, args, cwdRel, root) {
  const cwd = cwdRel ? path.join(root, cwdRel) : undefined;
  try {
    const stdout = execFileSync(process.execPath, [path.join(root, scriptRel), ...args], { cwd, encoding: 'utf8', timeout: 120000 });
    return { ok: true, code: 0, stdout, stderr: '' };
  } catch (e) {
    return { ok: false, code: e.status ?? 1, stdout: String(e.stdout || ''), stderr: String(e.stderr || e.message || '') };
  }
}

function loadInputs(root) {
  const readMaybe = (rel) => {
    const abs = path.join(root, rel);
    return fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : null;
  };
  const files = new Map();
  const rels = [
    FREEZE_REL, TEMPLATE_REL, DEEP_CHECK_REL, PACK_CHECK_REL, LAND_REL, INDEX_REL,
    ...SECTIONS.map((s) => `${CARDS_REL}/${s.sec}-学习节运行卡.md`),
    ...SECTIONS.map((s) => `${REL}/回执/${s.proj}/${s.sec}-学习节运行卡.md`)
  ];
  for (const rel of rels) files.set(rel, readMaybe(rel));
  const draftAbs = path.join(here, 'draft.json');
  const draftParsed = parseJson(fs.readFileSync(draftAbs, 'utf8'), 'draft');
  const deep = runNode(DEEP_CHECK_REL, [path.join(root, CARDS_REL)], RUN_CARDS_REL, root);
  const pack = runNode(PACK_CHECK_REL, [], DISPATCH_REL, root);
  return { files, draft: draftParsed.ok ? draftParsed.value : null, runners: { deep, pack } };
}

function printHuman(result, draft) {
  const f = draft?.fields?.length ?? 0;
  const o = draft?.ops?.length ?? 0;
  const a = draft?.acceptance?.length ?? 0;
  console.log(`P209_V4_DRAFT_OK ${DRAFT_ID} fields=${f} ops=${o} acceptance=${a} state=${result.status}`);
  for (const c of result.checks) console.log(`[${c.status}] ${c.id} — ${c.evidence}`);
  console.log(`P209_V4_DRAFT ${DRAFT_ID} ${result.status} ${result.passed}/${result.total} checks`);
}

function syntheticFiles(adopt, illegal) {
  const files = new Map();
  const cardMd = (sec) => [
    `# 学习节运行卡 v1.0 · ${sec}`,
    '## 标识', '| 字段 | 值 |', '| --- | --- |', '| schema | shouzhong/learning-run-card/v1 |',
    '## nodes', '## types', '## links',
    '## evidence', '| 字段 | 值 |', '| --- | --- |',
    '| objective.mode | none |', '| objective.sampleIds | [] |',
    '## gaps', '## 运行路径', '## sourceRefs',
    ...(adopt ? [`## p209Refs`, '', '```json', JSON.stringify({ schema: 'p209/interop-v4/card-p209-refs/v1', unitId: sec, questionIds: illegal && sec === 'SX-4-4' ? ['GK2026-SX-06'] : [], recallUnitIds: [], modelCardIds: [], methodCardIds: [] }), '```'] : []),
    '## 待补清单'
  ].join('\n');
  files.set(FREEZE_REL, adopt ? '## 4. 统一接口契约 v1\n"schema": "shouzhong/learning-run-card/v1"\n"p209Refs": {}\n"practiceRefs": {}\n"sourceSnapshot": {}' : '## 4. 统一接口契约 v1\n"schema": "shouzhong/learning-run-card/v1"');
  for (const s of SECTIONS) files.set(`${CARDS_REL}/${s.sec}-学习节运行卡.md`, cardMd(s.sec));
  files.set(TEMPLATE_REL, adopt ? 'p209Refs 形状' : '旧模板');
  files.set(DEEP_CHECK_REL, adopt ? 'const REQUIRED_SECTIONS = []; // p209Refs optional' : 'const REQUIRED_SECTIONS = [];');
  files.set(PACK_CHECK_REL, adopt ? 'p209Refs optional' : 'old');
  files.set(LAND_REL, [['fs.write', 'FileSync(target.targetAbs, sourceBuf)'].join(''), 'sha256(readBack) !== sourceSha', 'sha256(cardBuf) === sha256(srcBuf)'].join('\n'));
  files.set(INDEX_REL, JSON.stringify({ byQuestionId: {}, byUnitId: Object.fromEntries(SECTIONS.map((s) => [s.sec, { p209: { liveQuestionCount: 0 } }])) }));
  return files;
}

function selfTest() {
  const draft = { fields: [{}, {}], ops: [{}, {}], acceptance: [{}, {}, {}], fromProposals: ['P-C3-01'] };
  const runners = { deep: { ok: true, stdout: 'PASS', code: 0 }, pack: { ok: true, stdout: 'PASS', code: 0 } };
  const pending = evaluate({ draft, files: syntheticFiles(false, false), runners });
  const pass = evaluate({ draft, files: syntheticFiles(true, false), runners });
  const partialResult = evaluate({ draft, files: syntheticFiles(true, false), runners });
  partialResult.checks.find((c) => c.id === 'A2').status = 'PENDING';
  const partial = finalize(partialResult.checks);
  const illegal = evaluate({ draft, files: syntheticFiles(true, true), runners });
  const driftFiles = syntheticFiles(false, false);
  driftFiles.delete(FREEZE_REL);
  const drift = evaluate({ draft, files: driftFiles, runners });
  const ok = pending.status === 'PENDING' && pass.status === 'PASS' && partial.status === 'PARTIAL'
    && illegal.status === 'PARTIAL' && illegal.checks.some((c) => c.id === 'A4' && c.status === 'FAIL')
    && drift.status === 'DRIFT';
  console.log(`P209_V4_DRAFT_SELFTEST ${DRAFT_ID} ${ok ? 'PASS 5/5' : `FAIL pending=${pending.status} pass=${pass.status} partial=${partial.status} illegal=${illegal.status} drift=${drift.status}`}`);
  process.exit(ok ? 0 : 2);
}

const args = process.argv.slice(2);
if (args.includes('--self-test')) selfTest();

const root = findRepoRoot();
if (!root) {
  console.log(`P209_V4_DRAFT ${DRAFT_ID} DRIFT 0/0 checks`);
  process.exit(2);
}
const inputs = loadInputs(root);
const result = evaluate(inputs);
if (args.includes('--json')) {
  console.log(JSON.stringify({ draftId: DRAFT_ID, ...result }, null, 2));
} else {
  printHuman(result, inputs.draft);
}
process.exit(result.status === 'PENDING' || result.status === 'PASS' ? 0 : 2);
