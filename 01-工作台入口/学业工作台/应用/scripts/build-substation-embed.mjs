#!/usr/bin/env node
// 子台数据内嵌同步：把 子台数据/experiment.json、chem-reaction-cards.v1.json、
// rules.v1.json、apparatus-units.v1.json、species.v1.json、assemblies.v1.json
// 合并注入 子台/实验台.html 的内嵌 EDATA 行（保证 file:// 双击可直接打开）。
// 数据唯一源是 子台数据/*.json；本脚本只做单向同步，页面内嵌副本永远不手改。
// 跨文件只允许用 id 引用，任一断链即校验失败。
// 用法：node scripts/build-substation-embed.mjs [--check]（--check 只校验不写入）
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const rcPath = path.join(root, '子台数据', 'chem-reaction-cards.v1.json');
const rulesPath = path.join(root, '子台数据', 'rules.v1.json');
const unitsPath = path.join(root, '子台数据', 'apparatus-units.v1.json');
const speciesPath = path.join(root, '子台数据', 'species.v1.json');
const asmPath = path.join(root, '子台数据', 'assemblies.v1.json');
const expPath = path.join(root, '子台数据', 'experiment.json');
const htmlPath = path.join(root, '子台', '实验台.html');
const checkOnly = process.argv.includes('--check');

const FAILS = [];
const ok = (cond, msg) => { if (!cond) FAILS.push(msg); };

const rc = JSON.parse(readFileSync(rcPath, 'utf8'));
const exp = JSON.parse(readFileSync(expPath, 'utf8'));
const html = readFileSync(htmlPath, 'utf8');

ok(Array.isArray(rc.cards) && rc.cards.length > 0, '反应卡 cards 为空');
const ids = new Set();
for (const c of rc.cards) {
  for (const f of ['id', 'name', 'book', 'chapter', 'kind', 'basicType', 'conditions', 'observe', 'src', 'cred']) {
    ok(c[f] !== undefined && c[f] !== null && c[f] !== '', `反应卡 ${c.id || '?'} 缺字段 ${f}`);
  }
  ok(!ids.has(c.id), `反应卡 id 重复: ${c.id}`);
  ids.add(c.id);
  if (c.expRef) ok(/^CHE-\d+$/.test(c.expRef), `${c.id} expRef 格式错误: ${c.expRef}`);
  if (c.redox && c.redox.kind) ok(rc.redoxKindEnum.includes(c.redox.kind), `${c.id} redox.kind 非法: ${c.redox.kind}`);
  ok(rc.kindEnum.includes(c.kind), `${c.id} kind 非法: ${c.kind}`);
}
  const chemNos = new Set((exp.data.chemExperiments || []).map(x => 'CHE-' + x.no));
  for (const c of rc.cards) {
    if (c.expRef) ok(chemNos.has(c.expRef), `${c.id} expRef ${c.expRef} 在实验卡中不存在`);
  }

  // ===== 三层装配：判据库 / 功能段库 / 格物 / 装配 =====
  const rules = JSON.parse(readFileSync(rulesPath, 'utf8'));
  const units = JSON.parse(readFileSync(unitsPath, 'utf8'));
  const species = JSON.parse(readFileSync(speciesPath, 'utf8'));
  const asm = JSON.parse(readFileSync(asmPath, 'utf8'));

  // 判据库
  const ruleIds = new Set();
  for (const r of rules.rules || []) {
    for (const f of ['id', 'name', 'statement', 'ifBroken']) ok(r[f], `判据 ${r.id || '?'} 缺字段 ${f}`);
    ok(!ruleIds.has(r.id), `判据 id 重复: ${r.id}`);
    ok(['active', undefined, 'draft'].includes(r.status), `判据 ${r.id} status 非法: ${r.status}`);
    ruleIds.add(r.id);
  }
  // 无人引用的判据 = 伪规则，不留在库里
  const citedRules = new Set();
  // 功能段库
  const funcEnum = units.functionEnum || [];
  const unitById = new Map();
  for (const u of units.units || []) {
    for (const f of ['id', 'func', 'name', 'form', 'judge']) ok(u[f], `功能段 ${u.id || '?'} 缺字段 ${f}`);
    ok(funcEnum.includes(u.func), `功能段 ${u.id} func 非法: ${u.func}`);
    ok(!unitById.has(u.id), `功能段 id 重复: ${u.id}`);
    unitById.set(u.id, u);
    for (const rid of u.rules || []) {
      ok(ruleIds.has(rid), `功能段 ${u.id} 引用不存在的判据 ${rid}`);
      citedRules.add(rid);
    }
  }
  // 格物：一条性质 = 类型 + 反应 + 判据，三者缺一即退化成百科词条
  const spIds = new Set();
  for (const s of species.species || []) {
    for (const f of ['id', 'formula', 'name', 'key', 'phase']) ok(s[f], `物质 ${s.id || '?'} 缺字段 ${f}`);
    ok(!spIds.has(s.id), `物质 id 重复: ${s.id}`);
    spIds.add(s.id);
    ok(Array.isArray(s.props) && s.props.length > 0, `物质 ${s.id} 无性质条目`);
    for (const p of s.props || []) {
      ok(p.type, `物质 ${s.id} 有条性质缺 type`);
      ok(p.evidence, `物质 ${s.id} 的性质「${p.type}」缺判据 evidence`);
      if (p.reactionRef) ok(ids.has(p.reactionRef), `物质 ${s.id} 引用不存在的反应卡 ${p.reactionRef}`);
    }
  }
  // 装配
  const asmIds = new Set();
  for (const a of asm.assemblies || []) {
    for (const f of ['id', 'name', 'book', 'chapter', 'goal', 'mainReaction', 'speciesRefs', 'segments', 'orderRules', 'failModes']) {
      ok(a[f] !== undefined && a[f] !== null && a[f] !== '', `装配 ${a.id || '?'} 缺字段 ${f}`);
    }
    ok(!asmIds.has(a.id), `装配 id 重复: ${a.id}`);
    asmIds.add(a.id);
    ok(ids.has(a.mainReaction), `装配 ${a.id} 主反应 ${a.mainReaction} 不存在`);
    for (const sid of a.speciesRefs || []) ok(spIds.has(sid), `装配 ${a.id} 引用不存在的物质 ${sid}`);
    for (const rid of a.orderRules || []) {
      ok(ruleIds.has(rid), `装配 ${a.id} 引用不存在的判据 ${rid}`);
      citedRules.add(rid);
    }
    const segs = a.segments || [];
    ok(segs.length > 0, `装配 ${a.id} 无功能段`);
    segs.forEach((g, i) => {
      ok(g.seq === i + 1, `装配 ${a.id} 段序不连续: 第 ${i + 1} 段 seq=${g.seq}`);
      ok(funcEnum.includes(g.func), `装配 ${a.id} 第 ${g.seq} 段 func 非法: ${g.func}`);
      ok(g.reagent && g.why, `装配 ${a.id} 第 ${g.seq} 段缺 reagent 或 why`);
      const u = unitById.get(g.unitId);
      ok(!!u, `装配 ${a.id} 第 ${g.seq} 段引用不存在的功能段 ${g.unitId}`);
      if (u) ok(u.func === g.func, `装配 ${a.id} 第 ${g.seq} 段功能错配: 段 ${g.func} ≠ 单元 ${u.id} 的 ${u.func}`);
      if (g.reactionRef) ok(ids.has(g.reactionRef), `装配 ${a.id} 第 ${g.seq} 段引用不存在的反应卡 ${g.reactionRef}`);
      for (const rid of g.ruleRefs || []) {
        ok(ruleIds.has(rid), `装配 ${a.id} 第 ${g.seq} 段引用不存在的判据 ${rid}`);
        citedRules.add(rid);
      }
    });
    for (const fm of a.failModes || []) {
      ok(fm.symptom && fm.cause && fm.fix, `装配 ${a.id} 的失败模式缺 symptom/cause/fix`);
    }
  }
  // 未接入的判据只能是 draft（预留给后续装配），active 却无人引用 = 伪规则
  const draftRules = [];
  for (const r of rules.rules || []) {
    if (citedRules.has(r.id)) continue;
    if (r.status === 'draft') draftRules.push(r.id);
    else FAILS.push(`判据 ${r.id} 无任何装配或功能段引用（伪规则，应删或补引用 / 标 draft）`);
  }

  const edata = {
    ...exp,
    data: {
      ...exp.data,
      chemReactionCards: rc,
      chemRules: rules,
      chemUnits: units,
      chemSpecies: species,
      chemAssemblies: asm
    }
  };
  const newLine = 'var EDATA = ' + JSON.stringify(edata) + ';';
  const re = /^var EDATA = \{.*\};$/m;
  ok(re.test(html), '实验台.html 中未找到 EDATA 行');

  if (FAILS.length) {
    console.error('FAIL ' + FAILS.length + ' 项：');
    FAILS.forEach(f => console.error('  - ' + f));
    process.exit(1);
  }

  const stat = rc.cards.length + ' 张反应卡 / ' + (rules.rules || []).length + ' 条判据 / '
    + unitById.size + ' 个功能段 / ' + spIds.size + ' 种物质 / ' + asmIds.size + ' 个装配'
    + (draftRules.length ? '（预留判据 ' + draftRules.join('、') + '）' : '');

  if (checkOnly) {
    console.log('CHECK OK：' + stat + '，EDATA 行存在，跨文件引用一致。');
    process.exit(0);
  }

  writeFileSync(htmlPath, html.replace(re, () => newLine), 'utf8');
  const kb = Math.round(Buffer.byteLength(newLine, 'utf8') / 1024);
  console.log('SYNC OK：注入 ' + stat + '，EDATA 行 ' + kb + ' KB。');
