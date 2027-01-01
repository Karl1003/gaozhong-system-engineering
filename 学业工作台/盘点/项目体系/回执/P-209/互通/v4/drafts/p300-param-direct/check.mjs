#!/usr/bin/env node
// p300-param-direct 字段级采用草案 · 只读验收脚本
// 用法：node check.mjs [--json]
// 绝不写盘；无时间戳/随机数，两遍输出逐字节一致。
import { readFileSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const wbRoot = resolve(here, '..', '..', '..', '..', '..', '..', '..', '..'); // 学业工作台（8 级）
const repoRoot = dirname(wbRoot); // 仓库根 E:\高中系统工程
const draftPath = join(here, 'draft.json');
const asJson = process.argv.includes('--json');

function rel(p) { return p.replaceAll('\\', '/'); }
function abs(relPath) { return join(repoRoot, ...rel(relPath).split('/')); }
function readText(relPath) {
  return { ok: true, text: readFileSync(abs(relPath), 'utf8') };
}
function readJson(relPath) {
  const r = readText(relPath);
  if (!r.ok) return r;
  try { return { ok: true, json: JSON.parse(r.text) }; }
  catch (e) { return { ok: false, error: 'JSON.parse failed: ' + e.message }; }
}
function lineOf(text, needle) {
  const idx = text.indexOf(needle);
  if (idx < 0) return 0;
  return text.slice(0, idx).split('\n').length;
}
function countRegex(text, pattern) {
  const m = text.match(new RegExp(pattern, 'g'));
  return m ? m.length : 0;
}
function pointerGet(obj, ptr) {
  if (!ptr || ptr === '/') return obj;
  let cur = obj;
  for (const part of ptr.split('/').slice(1)) {
    if (cur == null || typeof cur !== 'object') return undefined;
    cur = cur[part];
  }
  return cur;
}
function extractFunction(src, fnName) {
  const re = new RegExp('function\\s+' + fnName + '\\s*\\(');
  const m = re.exec(src);
  if (!m) return null;
  const open = src.indexOf('{', m.index);
  if (open < 0) return null;
  let depth = 0, state = 'code', quote = '', j = open;
  for (; j < src.length; j++) {
    const c = src[j], c2 = src[j + 1];
    if (state === 'line') { if (c === '\n') state = 'code'; continue; }
    if (state === 'block') { if (c === '*' && c2 === '/') { state = 'code'; j++; } continue; }
    if (state === 'sq') { if (c === '\\') { j++; continue; } if (c === "'") state = 'code'; continue; }
    if (state === 'dq') { if (c === '\\') { j++; continue; } if (c === '"') state = 'code'; continue; }
    if (state === 'tpl') { if (c === '\\') { j++; continue; } if (c === '`') state = 'code'; continue; }
    if (c === '/' && c2 === '/') { state = 'line'; j++; continue; }
    if (c === '/' && c2 === '*') { state = 'block'; j++; continue; }
    if (c === "'") { state = 'sq'; continue; }
    if (c === '"') { state = 'dq'; continue; }
    if (c === '`') { state = 'tpl'; continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) { j++; break; } }
  }
  return src.slice(m.index, j);
}

// 返回 {status, evidence}；status ∈ PASS/FAIL/PENDING/DRIFT
function evalCheck(spec) {
  const kind = spec.kind;
  try {
    if (kind === 'exists') {
      const missing = spec.files.filter((f) => {
        try { readFileSync(abs(f)); return false; } catch { return true; }
      });
      if (missing.length) return { status: 'DRIFT', evidence: '文件缺失: ' + missing.join('; ') };
      return { status: 'PASS', evidence: spec.files.length + ' 个候选/证据文件均存在' };
    }

    if (kind === 'marker') {
      const r = readText(spec.file);
      if (!r.ok) return { status: 'DRIFT', evidence: '目标不可读: ' + spec.file };
      const missing = spec.all.filter((t) => !r.text.includes(t));
      if (missing.length) return { status: 'PENDING', evidence: '未采纳，缺标记: ' + missing.map((t) => '"' + t + '"').join(', ') + '（' + spec.file + '）' };
      const lines = spec.all.map((t) => 'L' + lineOf(r.text, t)).join('/');
      return { status: 'PASS', evidence: '全部标记命中 ' + spec.all.length + '/' + spec.all.length + '（' + spec.file + ' ' + lines + '）' };
    }

    if (kind === 'markerAllFiles') {
      const perFile = [];
      let pending = 0, drift = false;
      for (const f of spec.files) {
        const r = readText(f);
        if (!r.ok) { drift = true; perFile.push(f + ' 不可读'); continue; }
        const missing = spec.all.filter((t) => !r.text.includes(t));
        let extra = '';
        if (spec.regexCountsPerFile) {
          for (const rc of spec.regexCountsPerFile) {
            const got = countRegex(r.text, rc.pattern);
            if (got !== rc.count) {
              missing.push('regex[' + rc.pattern + ']=' + got + '≠' + rc.count);
            }
          }
        }
        if (missing.length) { pending++; perFile.push(f.split('/').pop() + ' 缺 ' + missing.join('、')); }
        else perFile.push(f.split('/').pop() + ' OK');
      }
      if (drift) return { status: 'DRIFT', evidence: perFile.join('; ') };
      if (pending) return { status: 'PENDING', evidence: pending + '/' + spec.files.length + ' 文件未采纳：' + perFile.join('; ') };
      return { status: 'PASS', evidence: spec.files.length + ' 个文件全部命中：' + perFile.join('; ') };
    }

    if (kind === 'functionContains') {
      const r = readText(spec.file);
      if (!r.ok) return { status: 'DRIFT', evidence: '目标不可读: ' + spec.file };
      const span = extractFunction(r.text, spec.fn);
      if (span == null) return { status: 'DRIFT', evidence: '未找到函数 ' + spec.fn + '（形状漂移）: ' + spec.file };
      const missing = spec.contains.filter((t) => !span.includes(t));
      if (missing.length) return { status: 'PENDING', evidence: spec.fn + ' 函数体未含: ' + missing.map((t) => '"' + t + '"').join(', ') };
      return { status: 'PASS', evidence: spec.fn + ' 函数体含全部 ' + spec.contains.length + ' 个标记（' + spec.file + '）' };
    }

    if (kind === 'jsonAnyKey') {
      const r = readJson(spec.file);
      if (!r.ok) return { status: 'DRIFT', evidence: r.error + ' (' + spec.file + ')' };
      const arr = pointerGet(r.json, spec.pointer);
      if (!Array.isArray(arr)) return { status: 'DRIFT', evidence: '指针 ' + spec.pointer + ' 不是数组: ' + spec.file };
      const hit = arr.filter((x) => x && Object.prototype.hasOwnProperty.call(x, spec.key));
      if (!hit.length) return { status: 'PENDING', evidence: spec.pointer + ' 共 ' + arr.length + ' 条，无任一条含字段 ' + spec.key };
      return { status: 'PASS', evidence: hit.length + '/' + arr.length + ' 条含 ' + spec.key };
    }

    if (kind === 'jsonArrayContains') {
      const r = readJson(spec.file);
      if (!r.ok) return { status: 'DRIFT', evidence: r.error + ' (' + spec.file + ')' };
      const arr = pointerGet(r.json, spec.pointer);
      if (!Array.isArray(arr)) return { status: 'DRIFT', evidence: '指针 ' + spec.pointer + ' 不是数组: ' + spec.file };
      const missing = spec.contains.filter((x) => !arr.includes(x));
      if (missing.length) return { status: 'PENDING', evidence: '当前 ' + arr.length + ' 键，缺: ' + missing.join(', ') };
      return { status: 'PASS', evidence: '数组含全部 ' + spec.contains.length + ' 个锚点（现 ' + arr.length + ' 键）' };
    }

    if (kind === 'jsonRoutes') {
      const r = readJson(spec.file);
      if (!r.ok) return { status: 'DRIFT', evidence: r.error + ' (' + spec.file + ')' };
      const routes = r.json.hashRoutes;
      if (!routes || typeof routes !== 'object') return { status: 'DRIFT', evidence: 'hashRoutes 缺失: ' + spec.file };
      const problems = [];
      for (const [page, exp] of Object.entries(spec.expected)) {
        const cur = routes[page];
        if (!Array.isArray(cur)) { problems.push(page + ' 不是数组'); continue; }
        if (exp.count != null && cur.length !== exp.count) problems.push(page + ' 键数 ' + cur.length + '≠' + exp.count);
        if (exp.contains) {
          const miss = exp.contains.filter((x) => !cur.includes(x));
          if (miss.length) problems.push(page + ' 缺 ' + miss.join(','));
        }
      }
      if (problems.length) return { status: 'FAIL', evidence: problems.join('; ') };
      return { status: 'PASS', evidence: Object.keys(spec.expected).map((p) => p + '=' + routes[p].length + ' 键').join('；') };
    }

    if (kind === 'toolParamCounts') {
      const r = readJson(spec.file);
      if (!r.ok) return { status: 'DRIFT', evidence: r.error + ' (' + spec.file + ')' };
      const links = pointerGet(r.json, '/links');
      if (!Array.isArray(links)) return { status: 'DRIFT', evidence: '/links 不是数组' };
      const tools = links.filter((l) => l.targetType === 'tool');
      const statuses = {}, keys = {};
      for (const l of tools) {
        statuses[l.status] = (statuses[l.status] || 0) + 1;
        if (l.params && typeof l.params === 'object') {
          for (const k of Object.keys(l.params)) keys[k] = (keys[k] || 0) + 1;
        }
      }
      const e = spec.expected;
      const problems = [];
      if (tools.length !== e.rows) problems.push('tool 行数 ' + tools.length + '≠' + e.rows);
      for (const [k, v] of Object.entries(e.statuses)) {
        if ((statuses[k] || 0) !== v) problems.push('status.' + k + '=' + (statuses[k] || 0) + '≠' + v);
      }
      for (const [k, v] of Object.entries(e.keys)) {
        if ((keys[k] || 0) !== v) problems.push('params.' + k + '=' + (keys[k] || 0) + '≠' + v);
      }
      const actual = 'rows=' + tools.length + ' statuses=' + JSON.stringify(statuses) + ' keys=' + JSON.stringify(keys);
      if (problems.length) return { status: 'FAIL', evidence: problems.join('; ') + '｜实测 ' + actual };
      return { status: 'PASS', evidence: actual };
    }

    if (kind === 'textPair') {
      const parts = [];
      for (const sideName of ['left', 'right']) {
        const s = spec[sideName];
        const r = readText(s.file);
        if (!r.ok) return { status: 'DRIFT', evidence: '目标不可读: ' + s.file };
        const problems = [];
        for (const t of s.contains || []) if (!r.text.includes(t)) problems.push('缺 "' + t + '"');
        for (const t of s.notContains || []) if (r.text.includes(t)) problems.push('不应含 "' + t + '"');
        for (const rc of s.regexCounts || []) {
          const got = countRegex(r.text, rc.pattern);
          if (got !== rc.count) problems.push('regex[' + rc.pattern + ']=' + got + '≠' + rc.count);
        }
        parts.push(s.file.split('/').pop() + (problems.length ? ' FAIL(' + problems.join(';') + ')' : ' OK'));
        if (problems.length) return { status: 'FAIL', evidence: parts.join('；') };
      }
      return { status: 'PASS', evidence: parts.join('；') };
    }

    return { status: 'DRIFT', evidence: '未知 check.kind: ' + kind };
  } catch (e) {
    return { status: 'DRIFT', evidence: '评估异常: ' + e.message };
  }
}

function main() {
  let draft;
  try {
    draft = JSON.parse(readFileSync(draftPath, 'utf8'));
  } catch (e) {
    console.log('P209_V4_DRAFT p300-param-direct DRIFT 0/0 checks');
    process.exit(2);
  }
  const fieldCount = (draft.fields || []).length;
  const ops = draft.ops || [];
  const acceptance = draft.acceptance || [];

  const opResults = ops.map((op) => {
    const res = evalCheck(op.value && op.value.check ? op.value.check : { kind: 'exists', files: [op.path.split('#')[0]] });
    return { id: op.id || op.op, op: op.op, path: op.path, ...res };
  });

  const accResults = acceptance.map((a) => {
    const refs = a.opRefs || [];
    const linked = opResults.filter((o) => refs.includes(o.id));
    let status = 'PENDING';
    if (linked.some((o) => o.status === 'DRIFT')) status = 'DRIFT';
    else if (linked.some((o) => o.status === 'FAIL')) status = 'FAIL';
    else if (linked.length && linked.every((o) => o.status === 'PASS')) status = 'PASS';
    return { id: a.id, status, refs, description: a.description };
  });

  const all = [...opResults, ...accResults];
  const passed = all.filter((x) => x.status === 'PASS').length;
  const hasDrift = all.some((x) => x.status === 'DRIFT');
  const hasFail = all.some((x) => x.status === 'FAIL');
  const adoptionOps = ops.filter((o) => o.op === 'add' || o.op === 'replace');
  const adopted = opResults.filter((o) => (o.op === 'add' || o.op === 'replace') && o.status === 'PASS').length;
  let state;
  if (hasDrift || hasFail) state = 'DRIFT';
  else if (adopted === adoptionOps.length && adoptionOps.length > 0) state = 'PASS';
  else if (adopted > 0) state = 'PARTIAL';
  else state = 'PENDING';

  if (asJson) {
    console.log(JSON.stringify({
      draftId: draft.draftId, state, passed, total: all.length,
      fields: fieldCount, ops: ops.length, acceptance: acceptance.length,
      opResults, accResults
    }, null, 2));
    process.exit(state === 'PENDING' || state === 'PASS' ? 0 : 2);
  }

  console.log('P209_V4_DRAFT_OK ' + draft.draftId + ' fields=' + fieldCount + ' ops=' + ops.length + ' acceptance=' + acceptance.length + ' state=' + state);
  for (const o of opResults) {
    console.log('[OP]  ' + o.id + ' ' + o.op.padEnd(7) + ' ' + o.status.padEnd(7) + ' ' + o.evidence);
  }
  for (const a of accResults) {
    console.log('[ACC] ' + a.id + ' ' + a.status.padEnd(7) + ' refs=' + a.refs.join(',') + ' — ' + a.description);
  }
  console.log('P209_V4_DRAFT ' + draft.draftId + ' ' + state + ' ' + passed + '/' + all.length + ' checks');
  process.exit(state === 'PENDING' || state === 'PASS' ? 0 : 2);
}

main();
