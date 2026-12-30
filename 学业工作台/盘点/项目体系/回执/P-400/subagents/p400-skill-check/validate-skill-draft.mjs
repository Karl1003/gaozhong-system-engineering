// Skill 草案自验（validate-skill-draft.mjs）——只读：按 skill-packager 规则自验 回执/P-400/skills/ 下草案 + 复核 .skills 基线。
// 用法：node validate-skill-draft.mjs ；末行 JSON {ok,passed,total,checks}；写本目录 result.json；exit 0/1
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../../../../'); // E:\高中系统工程
const skillsDir = path.join(root, '本地AGENTS/.skills');
const draftRoot = path.join(root, '学业工作台/盘点/项目体系/回执/P-400/skills');
const REQUIRED = ['项目号', '成熟度', '输入', '输出', '工作流步骤', '自动化命令', '数据反馈', '来源借鉴', '验收命令', '常见坑'];
const JUNK = ['README.md', 'CHANGELOG.md', 'INSTALLATION_GUIDE.md', 'QUICK_REFERENCE.md'];

const checks = [];
const rows = [];
const ck = (name, cond, detail = '') => { checks.push({ name, ok: !!cond, detail }); return !!cond; };
const fmOf = (txt) => { const m = txt.match(/^---\r?\n([\s\S]*?)\r?\n---/); return m ? m[1] : ''; };
const field = (fm, k) => { const m = fm.match(new RegExp('^' + k + ':\\s*(.+)$', 'm')); return m ? m[1].trim() : ''; };

// 1) 基线：.skills 通过 pack-skills --validate
const base = spawnSync(process.execPath, [path.join(skillsDir, 'skill-packager/scripts/pack-skills.mjs'), '--validate'], { cwd: root, encoding: 'utf8', timeout: 120000 });
const baseLine = (base.stdout || '').trim().split(/\r?\n/).filter((l) => l.includes('技能校验'))[0] || '';
ck('基线：.skills pack-skills --validate PASS', base.status === 0 && /FAIL 0/.test(baseLine), baseLine);
const baseDesc = Number((baseLine.match(/描述 (\d+)\//) || [])[1] || 0);

// 2) 草案逐个
const drafts = fs.existsSync(draftRoot) ? fs.readdirSync(draftRoot).filter((d) => fs.statSync(path.join(draftRoot, d)).isDirectory()) : [];
ck('草案目录存在且 ≥2 个 Skill', drafts.length >= 2, drafts.join(','));
let draftDesc = 0;
for (const d of drafts) {
  const dir = path.join(draftRoot, d);
  const f = path.join(dir, 'SKILL.md');
  if (!ck(`[${d}] 有 SKILL.md`, fs.existsSync(f))) continue;
  const txt = fs.readFileSync(f, 'utf8');
  const fm = fmOf(txt);
  const name = field(fm, 'name');
  const desc = field(fm, 'description');
  ck(`[${d}] frontmatter name 与目录名一致`, name === d, name);
  ck(`[${d}] name 形如 sz-<domain>-<action>（3—4 段小写连字符）`, /^sz-[a-z0-9]+(-[a-z0-9]+){1,2}$/.test(name), name);
  ck(`[${d}] description ≤400 字符`, desc.length > 0 && desc.length <= 400, String(desc.length));
  draftDesc += desc.length;
  const miss = REQUIRED.filter((k) => !txt.includes(k));
  ck(`[${d}] 必含 10 节（项目号/成熟度/输入/输出/步骤/自动化/反馈/来源/验收/坑）`, miss.length === 0, miss.join('、'));
  const junk = fs.readdirSync(dir).filter((x) => JUNK.includes(x) || /\.(tmp|bak)$/.test(x));
  ck(`[${d}] 无废件（README/CHANGELOG/*.tmp/*.bak）`, junk.length === 0, junk.join(','));
  const scripts = fs.existsSync(path.join(dir, 'scripts')) ? fs.readdirSync(path.join(dir, 'scripts')).filter((x) => x.endsWith('.mjs')) : [];
  let syntaxOk = true, absOk = true;
  for (const s of scripts) {
    const r = spawnSync(process.execPath, ['--check', path.join(dir, 'scripts', s)], { encoding: 'utf8' });
    if (r.status !== 0) syntaxOk = false;
    if (/[A-Za-z]:\\\\/.test(fs.readFileSync(path.join(dir, 'scripts', s), 'utf8'))) absOk = false;
  }
  ck(`[${d}] scripts/*.mjs 语法通过（无脚本则跳过）`, syntaxOk, scripts.join(',') || '无 scripts');
  ck(`[${d}] scripts 无盘符绝对路径`, absOk, scripts.join(',') || '无 scripts');
  ck(`[${d}] 仍为草案位（未进 .skills）`, !fs.existsSync(path.join(skillsDir, d)));
  rows.push({ skill: d, name, descLen: desc.length, sectionsMissing: miss.length, junk: junk.length, scripts: scripts.length });
}
// 3) 预算：基线 + 草案 ≤ 8000
ck('描述预算：.skills 基线 + 草案 ≤ 8000 字符', baseDesc + draftDesc <= 8000, `${baseDesc} + ${draftDesc} = ${baseDesc + draftDesc}`);

const passed = checks.filter((c) => c.ok).length;
const ok = passed === checks.length;
fs.writeFileSync(path.join(here, 'result.json'), JSON.stringify({ date: new Date().toISOString().slice(0, 10), ok, rows, passed, total: checks.length, checks }, null, 2));
console.log(JSON.stringify({ ok, passed, total: checks.length, rows }));
for (const c of checks) if (!c.ok) console.log('FAIL', c.name, c.detail);
process.exit(ok ? 0 : 1);
