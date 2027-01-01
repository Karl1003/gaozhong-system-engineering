import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const DRAFT_ID = 'p208-stage-question-pointer';
const REL = '学业工作台/盘点/项目体系';
const SCHEMA_REL = `${REL}/回执/P-208/stage-pack.schema.v0.1.json`;
const EXAMPLE_REL = `${REL}/回执/P-208/stage-pack.example.v0.1.json`;
const LEGACY_REL = `${REL}/回执/P-208/check-stage-pack-v01.mjs`;
const INDEX_REL = `${REL}/回执/P-209/互通/v4/data/统一查询索引-v4.json`;

function findRepoRoot() {
  let d = here;
  for (let i = 0; i < 14; i += 1) {
    if (fs.existsSync(path.join(d, SCHEMA_REL))) return d;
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

function isIdString(s) {
  return typeof s === 'string' && s.length > 0 && s.length <= 120 && !/\s/.test(s) && !/[。！？；]/.test(s);
}

function asStringArray(v) {
  return Array.isArray(v) && v.every(isIdString);
}

function collectRefs(obj, out) {
  if (!obj || typeof obj !== 'object') return;
  for (const k of ['questionIds', 'recallUnitIds', 'modelCardIds']) {
    if (Array.isArray(obj[k])) out.push(...obj[k]);
  }
}

function evaluate(inputs) {
  const checks = [];
  const add = (id, status, evidence) => checks.push({ id, status, evidence });
  const draft = inputs.draft || null;

  add('C0', draft && Array.isArray(draft.fields) && draft.fields.length >= 2
    && Array.isArray(draft.ops) && draft.ops.length >= 2
    && Array.isArray(draft.acceptance) && draft.acceptance.length >= 3
    && Array.isArray(draft.fromProposals) && draft.fromProposals.includes('P-208-V3-01')
    ? 'PASS' : 'DRIFT',
  draft ? `draft.json fields=${draft.fields?.length ?? 0} ops=${draft.ops?.length ?? 0} acceptance=${draft.acceptance?.length ?? 0} fromProposals=${(draft.fromProposals || []).join('/')}`
    : 'draft.json 缺失或不可解析');

  const schemaParsed = inputs.schemaText == null ? { ok: false, error: 'schema 文件不可读' } : parseJson(inputs.schemaText, 'schema');
  if (!schemaParsed.ok) {
    add('C1', 'DRIFT', schemaParsed.error);
    return finalize(checks, 'DRIFT');
  }
  const schema = schemaParsed.value;
  add('C1', 'PASS', `schema 可解析，$id=${schema.$id}`);

  const idOk = schema.$id === 'workbench/stage-pack/v0.1';
  add('C2', idOk ? 'PASS' : 'DRIFT', idOk ? '$id 保持 workbench/stage-pack/v0.1' : `$id 漂移为 ${schema.$id}（需按新版本重出草案）`);

  const req = Array.isArray(schema.required) ? schema.required : [];
  const reqOk = req.length === 13 && req.includes('schema') && schema.properties?.schema?.const === 'workbench/stage-pack/v0.1';
  const propKeys = Object.keys(schema.properties || {});
  const baseline16 = ['schema', 'id', 'name', 'phase', 'version', 'updatedAt', 'window', 'examDate', 'scope', 'passLine', 'budget', 'weekPlan', 'tripwires', 'slice', 'units', 'nextUnit'];
  const unexpectedProps = propKeys.filter((k) => !baseline16.includes(k) && k !== 'p209Refs');
  const propsOk = propKeys.length === 16 || (propKeys.length === 17 && propKeys.includes('p209Refs'));
  add('C3', reqOk && propsOk && unexpectedProps.length === 0 ? 'PASS' : 'DRIFT',
    `required=${req.length}（含 schema 常量；业务 12），properties=${propKeys.length}，额外键=[${unexpectedProps.join(',') || '无'}]`);

  const topAdd = schema.additionalProperties;
  const passAdd = schema.properties?.passLine?.additionalProperties;
  const permissive = topAdd !== false && passAdd !== false;
  add('C4', permissive ? 'PASS' : 'DRIFT',
    `顶层 additionalProperties=${topAdd === undefined ? '未声明(默认允许)' : JSON.stringify(topAdd)}；passLine.additionalProperties=${passAdd === undefined ? '未声明(默认允许)' : JSON.stringify(passAdd)}`);

  if (inputs.legacy && inputs.legacy.ok) {
    add('C5', 'PASS', `既有 checker exit 0：${String(inputs.legacy.stdout || '').trim().split(/\r?\n/)[0]}`);
  } else if (inputs.legacy) {
    add('C5', 'DRIFT', `既有 checker 失败 exit=${inputs.legacy.code}：${String(inputs.legacy.stderr || inputs.legacy.stdout || '').trim().split(/\r?\n/).slice(-3).join(' / ')}`);
  } else {
    add('C5', 'DRIFT', '既有 checker 未执行（文件缺失或环境异常）');
  }

  let index = null;
  if (inputs.indexText != null) {
    const ip = parseJson(inputs.indexText, '统一查询索引');
    if (ip.ok) {
      index = ip.value;
      const qs = Object.values(index.byQuestionId || {});
      const withUnit = qs.filter((q) => q.unitId).length;
      const inStage = qs.filter((q) => q.unitBridge?.stage?.inScope === true).length;
      add('C6', 'PASS', `v4 索引可读：questions=${qs.length}，有 unitId=${withUnit}，unitId 命中阶段包 scope=${inStage}（基线 3/0）`);
    } else {
      add('C6', 'PENDING', `v4 索引暂不可解析（并行交付）：${ip.error}`);
    }
  } else {
    add('C6', 'PENDING', 'v4/data/统一查询索引-v4.json 尚未落盘；id 跨核规则待索引可用后复核（不影响 PENDING 判定）');
  }

  const exampleParsed = inputs.exampleText == null ? { ok: false, error: 'example 文件不可读' } : parseJson(inputs.exampleText, 'example');
  if (!exampleParsed.ok) {
    add('D4', 'DRIFT', exampleParsed.error);
  } else {
    const ex = exampleParsed.value;

    const topRefs = schema.properties?.p209Refs;
    const topAdopted = !!(topRefs && topRefs.type === 'object' && topRefs.properties?.questionIds
      && topRefs.properties?.recallUnitIds && topRefs.properties?.modelCardIds
      && !req.includes('p209Refs'));
    add('D1', topAdopted ? 'PASS' : 'PENDING',
      topAdopted ? 'schema #/properties/p209Refs 已定义（三 id 数组，可选，未入 required）' : 'schema 尚未定义顶层 p209Refs');

    const section = schema.properties?.passLine?.properties?.section;
    const qRefs = section?.properties?.questionRefs;
    const passReq = schema.properties?.passLine?.required;
    const d2Ok = !!(qRefs && qRefs.type === 'array' && qRefs.items?.type === 'string'
      && Array.isArray(passReq) && passReq.length === 1 && passReq[0] === 'section');
    add('D2', d2Ok ? 'PASS' : 'PENDING',
      d2Ok ? 'passLine.properties.section.questionRefs 已定义；passLine.required 仍仅 [section]'
        : `passLine 未定义 section.questionRefs（passLine.required=${JSON.stringify(passReq || null)}）`);

    const unitRefs = schema.properties?.units?.items?.properties?.p209Refs;
    add('D3', unitRefs && unitRefs.type === 'object' ? 'PASS' : 'PENDING',
      unitRefs ? 'units[].p209Refs 已定义' : 'units[].p209Refs 尚未定义');

    const exTop = ex.p209Refs;
    if (exTop === undefined) {
      add('D4', 'PENDING', '示例尚未加顶层 p209Refs');
    } else if (exTop && typeof exTop === 'object' && asStringArray(exTop.questionIds) && asStringArray(exTop.recallUnitIds) && asStringArray(exTop.modelCardIds)) {
      add('D4', 'PASS', `示例顶层 p209Refs 形状合法：q=${exTop.questionIds.length} recall=${exTop.recallUnitIds.length} model=${exTop.modelCardIds.length}`);
    } else {
      add('D4', 'FAIL', '示例顶层 p209Refs 形状非法（须为三个字符串数组）');
    }

    const secEx = ex.passLine?.section;
    if (!secEx || secEx.questionRefs === undefined) {
      add('D5', 'PENDING', '示例 passLine.section.questionRefs 尚未添加');
    } else if (asStringArray(secEx.questionRefs) && (secEx.source === undefined || (secEx.source && typeof secEx.source === 'object'))) {
      add('D5', 'PASS', `示例 passLine.section.questionRefs=[${secEx.questionRefs.join(',')}]，source=${secEx.source ? '已带' : '未带（可选）'}`);
    } else {
      add('D5', 'FAIL', '示例 questionRefs/source 形状非法');
    }

    const u0 = Array.isArray(ex.units) ? ex.units[0] : null;
    if (!u0 || u0.p209Refs === undefined) {
      add('D6', 'PENDING', '示例 units[0].p209Refs 尚未添加');
    } else if (u0.p209Refs && asStringArray(u0.p209Refs.questionIds) && asStringArray(u0.p209Refs.recallUnitIds) && asStringArray(u0.p209Refs.modelCardIds)) {
      add('D6', 'PASS', `示例 units[0](${u0.unitId}) p209Refs 形状合法`);
    } else {
      add('D6', 'FAIL', '示例 units[0].p209Refs 形状非法');
    }

    const anyRefBlock = ex.p209Refs !== undefined || secEx?.questionRefs !== undefined || u0?.p209Refs !== undefined;
    if (!anyRefBlock) {
      add('D7', 'PENDING', '示例尚无指针块；id 跨核（byQuestionId/unitId 相容）待采纳后执行');
    } else if (!index) {
      add('D7', 'PENDING', '指针块已出现，但 v4 统一索引缺失，id 跨核暂不能执行');
    } else {
      const allIds = [];
      collectRefs(ex.p209Refs, allIds);
      collectRefs(u0?.p209Refs, allIds);
      if (secEx && Array.isArray(secEx.questionRefs)) allIds.push(...secEx.questionRefs);
      const unknown = allIds.filter((id) => !index.byQuestionId?.[id]);
      if (unknown.length) add('D7', 'FAIL', `示例指针在 v4 索引 byQuestionId 不存在（疑似编造）：${unknown.join(',')}`);
      else if (allIds.length) add('D7', 'PASS', `示例 ${allIds.length} 个 questionId 均可在 v4 索引回溯`);
      else add('D7', 'PASS', '示例指针全为空数组，无编造 id 可核（基线允许）');
    }
  }

  return finalize(checks, null);
}

function finalize(checks, forcedStatus) {
  const hasDrift = checks.some((c) => c.status === 'DRIFT');
  const hasFail = checks.some((c) => c.status === 'FAIL');
  const adoptionIds = ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7'];
  const adoption = checks.filter((c) => adoptionIds.includes(c.id));
  const adoptedPass = adoption.filter((c) => c.status === 'PASS').length;
  const allAdopted = adoption.length > 0 && adoption.every((c) => c.status === 'PASS');
  const noneAdopted = adoption.every((c) => c.status === 'PENDING');
  let status;
  if (forcedStatus === 'DRIFT' || hasDrift) status = 'DRIFT';
  else if (hasFail || (adoptedPass > 0 && !allAdopted)) status = 'PARTIAL';
  else if (allAdopted) status = 'PASS';
  else if (noneAdopted) status = 'PENDING';
  else status = 'PARTIAL';
  const passed = checks.filter((c) => c.status === 'PASS').length;
  return { status, passed, total: checks.length, checks };
}

function runLegacy(root) {
  const cwd = path.join(root, REL, '回执', 'P-208');
  try {
    const stdout = execFileSync(process.execPath, ['check-stage-pack-v01.mjs'], { cwd, encoding: 'utf8', timeout: 60000 });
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
  return {
    draft: parseJson(readMaybe(path.relative(root, path.join(here, 'draft.json'))) || 'null', 'draft').value,
    schemaText: readMaybe(SCHEMA_REL),
    exampleText: readMaybe(EXAMPLE_REL),
    indexText: readMaybe(INDEX_REL),
    legacy: runLegacy(root)
  };
}

function printHuman(result, draft) {
  const f = draft?.fields?.length ?? 0;
  const o = draft?.ops?.length ?? 0;
  const a = draft?.acceptance?.length ?? 0;
  console.log(`P209_V4_DRAFT_OK ${DRAFT_ID} fields=${f} ops=${o} acceptance=${a} state=${result.status}`);
  for (const c of result.checks) console.log(`[${c.status}] ${c.id} — ${c.evidence}`);
  console.log(`P209_V4_DRAFT ${DRAFT_ID} ${result.status} ${result.passed}/${result.total} checks`);
}

function selfTest() {
  const baseSchema = {
    $id: 'workbench/stage-pack/v0.1',
    required: ['schema', 'id', 'name', 'phase', 'version', 'updatedAt', 'window', 'examDate', 'scope', 'passLine', 'budget', 'weekPlan', 'tripwires'],
    properties: Object.fromEntries(['schema', 'id', 'name', 'phase', 'version', 'updatedAt', 'window', 'examDate', 'scope', 'passLine', 'budget', 'weekPlan', 'tripwires', 'slice', 'units', 'nextUnit'].map((k) => [k, k === 'schema' ? { const: 'workbench/stage-pack/v0.1' } : k === 'passLine' ? { required: ['section'] } : {}]))
  };
  const baseExample = { schema: 'workbench/stage-pack/v0.1', passLine: { section: {} }, units: [{ unitId: 'SX-4-4' }] };
  const draft = { fields: [{}, {}], ops: [{}, {}], acceptance: [{}, {}, {}], fromProposals: ['P-208-V3-01'] };
  const legacy = { ok: true, stdout: 'PASS stage-pack v0.1', stderr: '', code: 0 };
  const pending = evaluate({ draft, schemaText: JSON.stringify(baseSchema), exampleText: JSON.stringify(baseExample), indexText: null, legacy });
  const adoptedSchema = structuredClone(baseSchema);
  adoptedSchema.properties.p209Refs = { type: 'object', properties: { questionIds: { type: 'array', items: { type: 'string' } }, recallUnitIds: { type: 'array' }, modelCardIds: { type: 'array' } } };
  adoptedSchema.properties.passLine.properties = { section: { properties: { questionRefs: { type: 'array', items: { type: 'string' } } } } };
  adoptedSchema.properties.units.items = { properties: { p209Refs: { type: 'object' } } };
  const adoptedExample = structuredClone(baseExample);
  adoptedExample.p209Refs = { questionIds: [], recallUnitIds: [], modelCardIds: [] };
  adoptedExample.passLine.section.questionRefs = [];
  adoptedExample.passLine.section.source = {};
  adoptedExample.units[0].p209Refs = { questionIds: [], recallUnitIds: [], modelCardIds: [] };
  const pass = evaluate({ draft, schemaText: JSON.stringify(adoptedSchema), exampleText: JSON.stringify(adoptedExample), indexText: JSON.stringify({ byQuestionId: {} }), legacy });
  const driftSchema = structuredClone(baseSchema);
  driftSchema.$id = 'workbench/stage-pack/v0.2';
  const drift = evaluate({ draft, schemaText: JSON.stringify(driftSchema), exampleText: JSON.stringify(baseExample), indexText: null, legacy });
  const ok = pending.status === 'PENDING' && pass.status === 'PASS' && drift.status === 'DRIFT';
  console.log(`P209_V4_DRAFT_SELFTEST ${DRAFT_ID} ${ok ? 'PASS 3/3' : `FAIL pending=${pending.status} pass=${pass.status} drift=${drift.status}`}`);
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
