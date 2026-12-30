import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = 'E:/高中系统工程/学业工作台';
const proj = `${root}/盘点/项目体系`;
const draftPath = `${proj}/回执/P-200/proposals/20261230-P206回填29条修复数据-草案.json`;
const outJson = `${proj}/回执/P-200/proposals/20261230-P206回填29条干跑快照.json`;
const outMd = `${proj}/回执/P-200/proposals/20261230-P206回填29条干跑预览.md`;
const pipeline = await import(pathToFileURL(`${proj}/回执/P-206/pipeline-v0.2.mjs`).href);
const draft = JSON.parse(fs.readFileSync(draftPath, 'utf8'));
const dir = `${root}/content/knowledge/exam-structured`;
const fileOf = {};
const records = {};
for (const f of fs.readdirSync(dir)) {
  if (!f.endsWith('.json') || f === 'meta.json') continue;
  const a = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  for (const r of (a.records || [])) { records[r.id] = r; fileOf[r.id] = `content/knowledge/exam-structured/${f}`; }
}
const fails = [];
const previews = [];
const counts = { total: 0, FIELD_FIX: 0, TEXT_REPLACEMENT: 0, NAME_FIX: 0 };

for (const it of draft.items) {
  counts.total++;
  counts[it.kind]++;
  const src = records[it.id];
  if (!src) { fails.push(`${it.id} 不在 exam-structured`); continue; }
  const rec = JSON.parse(JSON.stringify(src));
  const changes = [];

  if (it.kind === 'FIELD_FIX') {
    for (const [k, v] of Object.entries(it.fields)) {
      const cur = (src.fields?.[k] || []).map((x) => x.text ?? x);
      if (cur.join(' / ') !== v.old) fails.push(`${it.id}.${k} old 与当前记录不一致`);
      if (JSON.stringify(cur) === JSON.stringify(v.next)) fails.push(`${it.id}.${k} 已是目标值`);
      rec.fields[k] = v.next.map((text) => ({ text, evidence: text }));
      if (k === 'steps') rec.fields.template = { text: v.next.join(' → '), parts: [...v.next] };
      changes.push({ field: k, before: cur, after: v.next });
    }
  } else if (it.kind === 'TEXT_REPLACEMENT') {
    let hit = 0;
    for (const [from, to] of it.pairs) {
      for (const [k, v] of Object.entries(rec.fields || {})) {
        if (!Array.isArray(v)) continue;
        for (const item of v) {
          if (typeof item.text === 'string' && item.text.includes(from)) { item.text = item.text.split(from).join(to); hit++; }
          if (typeof item.evidence === 'string' && item.evidence.includes(from)) { item.evidence = item.evidence.split(from).join(to); hit++; }
        }
      }
      for (const k of ['gaokao', 'value', 'note', 'src_name', 'src_type']) {
        if (typeof rec.original?.[k] === 'string' && rec.original[k].includes(from)) {
          const before = rec.original[k];
          rec.original[k] = before.split(from).join(to);
          changes.push({ field: `original.${k}`, before, after: rec.original[k] });
          hit++;
        }
      }
    }
    if (!hit) fails.push(`${it.id} TEXT_REPLACEMENT 未命中任何字段`);
  } else if (it.kind === 'NAME_FIX') {
    if (src.name === it.next) fails.push(`${it.id} name 已是目标值`);
    changes.push({ field: 'name', before: src.name, after: it.next });
    rec.name = it.next;
  } else {
    fails.push(`${it.id} 未知 kind ${it.kind}`);
  }

  const recFails = pipeline.validateFields(rec.fields, rec.original.gaokao, rec.original);
  if (recFails.length) fails.push(`${it.id} 干跑后 validateFields 失败: ${recFails.join('|')}`);
  previews.push({
    id: it.id, kind: it.kind, name: it.name, subject: it.subject, boardId: it.boardId,
    cardId: it.cardId, file: fileOf[it.id], sourceFile: it.sourceFile,
    changes, validation: recFails.length ? 'FAIL' : 'PASS'
  });
}

const snapshot = {
  schema: 'shouzhong/p206/backfill-dryrun/v0.1',
  kind: 'P-200 read-only dry-run preview, NOT applied',
  date: '2026-12-30',
  sourceDraft: '回执/P-200/proposals/20261230-P206回填29条修复数据-草案.json',
  counts: { ...counts, validationFail: fails.length },
  allValid: fails.length === 0,
  notes: [
    '干跑只在内存中改 exam-structured 记录，不写 content/knowledge/exam-structured 或 boards。',
    'FIELD_FIX 的 steps 同步更新 template.parts/template.text；TEXT_REPLACEMENT 同时改 original 文本字段。',
    '正式回填仍需 P-206/P-402 同步修板源/管线并以 check-exam-structured 60/60 验收。'
  ],
  fails,
  items: previews
};
if (process.argv.includes('--write')) fs.writeFileSync(outJson, JSON.stringify(snapshot, null, 2) + '\n', 'utf8');

const lines = [];
lines.push('# P-206 回填 29 条 · 干跑预览（未落 content）', '');
lines.push('- 日期：2026-12-30 ｜ 性质：P-200 冻结期只读干跑；**未写 `content/knowledge/**` 任何文件，未改 P-206 状态**');
lines.push(`- 输入：\`回执/P-200/proposals/20261230-P206回填29条修复数据-草案.json\`；\`content/knowledge/exam-structured/*.json\`（只读）；校验器 \`回执/P-206/pipeline-v0.2.mjs → validateFields\``);
lines.push(`- 干跑结果：**${counts.total} 条全部可应用，校验失败 ${fails.length} 条**（FIELD_FIX ${counts.FIELD_FIX} / TEXT_REPLACEMENT ${counts.TEXT_REPLACEMENT} / NAME_FIX ${counts.NAME_FIX}）`);
lines.push('- 重要边界：本干跑只改 **exam-structured 派生记录**（字段数组/name/original 文本）；**未改板源 `content/knowledge/boards/*.json`**，也未改 P-206 管线。正式回填时需同步决定：直接回填记录并由 P-402 修板源/管线防止重建再坏；否则下次重建会回到原样。', '');
if (fails.length) { lines.push('## FAIL', ...fails.map((x) => `- ${x}`), ''); }
lines.push('## 逐条干跑结果', '', '| # | ID | kind | 名称 | 记录文件 | 变更 | 校验 |', '| --- | --- | --- | --- | --- | --- | --- |');
previews.forEach((p, i) => {
  const ch = p.changes.map((c) => {
    if (Array.isArray(c.after)) return `${c.field}：${Array.isArray(c.before) ? c.before.length : 0}→${c.after.length} 项`;
    const b = String(c.before).replace(/\|/g, '\\|').slice(0, 34);
    const a = String(c.after).replace(/\|/g, '\\|').slice(0, 34);
    return `${c.field}：「${b}…」→「${a}…」`;
  }).join('；');
  lines.push(`| ${i + 1} | ${p.id} | ${p.kind} | ${p.name} | ${p.file.split('/').pop()} | ${ch} | ${p.validation} |`);
});
lines.push('', '## 正式回填前置（解冻后）', '',
  '1. P-206/P-402 决定并执行：修板源（TEXT_REPLACEMENT 的错引号、NAME_FIX 的截断名）+ 修管线（FIELD_FIX 的 `splitTop` 括号内 ASCII 逗号不切、examples 合并规则），或直接以本干跑快照回填 exam-structured 记录；两条路都必须保留本干跑断言。',
  '2. 重跑 `node 回执/P-206/check-exam-structured.mjs` 期望仍 PASS 60/60（或更新后更高），且原 29 条不再命中 `curation.mjs` 的 FIELD_FIX/TEXT_REPLACEMENTS/NAME_FIX。',
  '3. P-209 解冻后移除三张展示层覆盖表并重建，新 report 的 fieldFixed/textFixed/nameFixed 应为 0；round-gate 8/8。',
  '4. 本次干跑未写任何内容/应用文件；commit 只含本预览与脚本。');
if (process.argv.includes('--write')) fs.writeFileSync(outMd, lines.join('\n') + '\n', 'utf8');
console.log(`dry-run-p206: total=${counts.total} FIELD=${counts.FIELD_FIX} TEXT=${counts.TEXT_REPLACEMENT} NAME=${counts.NAME_FIX} fails=${fails.length}`);
if (fails.length) process.exit(1);