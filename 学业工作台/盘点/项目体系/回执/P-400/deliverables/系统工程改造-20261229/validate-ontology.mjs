// 本体表 + 接口契约校验（validate-ontology.mjs）——只读，零依赖。
// 用法：node validate-ontology.mjs [本体表.json] [接口契约.json]（默认同目录两份草案）
// 输出：末行 JSON {ok, checks, issues, unmappedBase}；exit 0/1
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const ontoPath = process.argv[2] || path.join(here, '本体表-统一映射.json');
const ifPath = process.argv[3] || path.join(here, 'human-engineering-interface.draft.json');
const onto = JSON.parse(fs.readFileSync(ontoPath, 'utf8'));
const ifc = JSON.parse(fs.readFileSync(ifPath, 'utf8'));

const issues = [];
const checks = [];
const ok = (cond, name, msg) => { checks.push({ name, ok: !!cond }); if (!cond) issues.push(`${name}: ${msg || ''}`); };
const HUMAN6 = ['state', 'change', 'plan', 'method', 'progress', 'context'];
const ENG5 = ['workflow_run', 'gate', 'project', 'receipt', 'engineering_plan'];
const FORBIDDEN = [['工作流运行', '人的系统'], ['人的系统记录', '工程'], ['跨 userId 读取'], ['联网上传']]; // 每条=关键词组，全部命中才算

// 总装清账裁决（2026-12-30）：两份契约落盘前必须各有 version 与 owner（统一主人字段）
ok(typeof onto.version === 'string' && onto.version.length > 0, '本体表有 version', String(onto.version));
ok(typeof onto.owner === 'string' && onto.owner.length > 0, '本体表有 owner', String(onto.owner));
ok(typeof ifc.version === 'string' && ifc.version.length > 0, '接口契约有 version', String(ifc.version));
ok(typeof ifc.owner === 'string' && ifc.owner.length > 0, '接口契约有 owner', String(ifc.owner));

const base = Array.isArray(onto.base11) ? onto.base11 : [];
ok(base.length === 11 && new Set(base).size === 11, 'base11=11 且唯一', `实际 ${base.length} 个 / 去重 ${new Set(base).size}`);
const h6 = onto.human6 || {};
ok(HUMAN6.every((k) => h6[k]) && Object.keys(h6).length === 6, 'human6=6 类齐全', Object.keys(h6).join(','));
const e5 = onto.engineering5 || {};
ok(ENG5.every((k) => e5[k]) && Object.keys(e5).length === 5, 'engineering5=5 对象齐全', Object.keys(e5).join(','));
const badMaps = [];
for (const [k, v] of Object.entries(h6)) for (const m of v.maps || []) if (!base.includes(m)) badMaps.push(`human6.${k}→${m}`);
for (const [k, v] of Object.entries(e5)) for (const m of v.maps || []) if (!base.includes(m)) badMaps.push(`engineering5.${k}→${m}`);
ok(badMaps.length === 0, 'maps 均指向本体 11 对象', badMaps.join(','));
ok(Object.values(h6).every((v) => v.maps && v.maps.length && v.owner) && Object.values(e5).every((v) => v.maps && v.maps.length && v.owner), '每类有 maps 与 owner', '');
const cc = onto.crosscut || {};
ok(/userId/.test(cc.identity || '') && /src/.test(cc.provenance || '') && /A\/B\/C/.test(cc.provenance || ''), 'crosscut 含 identity(userId) 与 provenance(src+conf A/B/C)', JSON.stringify(cc));

const rules = Array.isArray(ifc.rules) ? ifc.rules : [];
ok(rules.length >= 3 && rules.every((r) => r.from && r.to && r.what && r.not), 'interface.rules ≥3 且四字段齐', `实际 ${rules.length}`);
const fb = Array.isArray(ifc.forbidden) ? ifc.forbidden : [];
ok(FORBIDDEN.every((g) => fb.some((f) => g.every((k) => f.includes(k)))), 'forbidden 含 4 条硬禁止（工作流进人/人进工程回执/跨 userId/联网）', fb.join('；'));
const st = ifc.storage || {};
ok(/userId/.test(st.browser || '') && /userId/.test(st.product || '') && /records\.jsonl/.test(st.product || ''), 'storage 两处均按 userId 分桶且落盘为 records.jsonl', JSON.stringify(st));
const progress = h6.progress || {};
ok(/只读投影/.test(progress.owner || ''), 'progress 只读投影给工程', progress.owner || '');

const mapped = new Set();
for (const v of Object.values(h6)) for (const m of v.maps || []) mapped.add(m);
for (const v of Object.values(e5)) for (const m of v.maps || []) mapped.add(m);
const unmappedBase = base.filter((b) => !mapped.has(b)); // 信息项：Unit/Item 属内容工厂，不要求被两条线映射

const out = { ok: issues.length === 0, checks: checks.map((c) => `${c.ok ? 'PASS' : 'FAIL'} ${c.name}`), issues, unmappedBase };
console.log(JSON.stringify(out, null, 0));
process.exit(out.ok ? 0 : 1);
