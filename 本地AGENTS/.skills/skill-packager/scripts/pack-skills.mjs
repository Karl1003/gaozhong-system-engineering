#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../..');
const skillsDir = path.join(root, '本地AGENTS', '.skills');
const packsFile = path.join(root, '本地AGENTS', 'skill-packs.json');
const defaultOut = path.join(root, '学业工作台', '发布', '技能包');
const args = process.argv.slice(2);
const argValue = (name) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : '';
};
const validateOnly = args.includes('--validate');
const outDir = path.resolve(argValue('--out') || defaultOut);
const packArg = argValue('--pack') || (validateOnly ? '' : 'all');

const failures = [];
const descriptionRows = [];
const fail = (msg) => failures.push(msg);
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const today = new Date().toISOString().slice(0, 10);
const forbiddenTop = new Set(['README.md', 'CHANGELOG.md', 'INSTALLATION_GUIDE.md', 'QUICK_REFERENCE.md']);
const allowedTop = new Set(['SKILL.md', 'scripts', 'references', 'assets']);

function walk(dir, base = dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const name of fs.readdirSync(dir).sort()) {
    const abs = path.join(dir, name);
    const st = fs.statSync(abs);
    if (st.isDirectory()) walk(abs, base, out);
    else out.push(path.relative(base, abs).replace(/\\/g, '/'));
  }
  return out;
}

function parseFrontMatter(file) {
  const text = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r/g, '');
  if (!text.startsWith('---')) return null;
  const end = text.indexOf('\n---', 3);
  if (end < 0) return null;
  const fm = text.slice(3, end).split('\n');
  const data = {};
  for (const line of fm) {
    const m = line.match(/^([a-z_]+):\s*(.*)$/);
    if (m) data[m[1]] = m[2].trim();
  }
  return data;
}

function listSkills() {
  if (!fs.existsSync(skillsDir)) return [];
  return fs.readdirSync(skillsDir).filter((name) => fs.statSync(path.join(skillsDir, name)).isDirectory()).sort();
}

function validateSkill(name) {
  const dir = path.join(skillsDir, name);
  const skillFile = path.join(dir, 'SKILL.md');
  if (!fs.existsSync(skillFile)) {
    fail(`${name}: 缺少 SKILL.md`);
    return;
  }
  const fm = parseFrontMatter(skillFile);
  if (!fm) fail(`${name}: SKILL.md 缺少合法 YAML frontmatter`);
  else {
    const asciiName = fm.name && /^[\x20-\x7e]+$/.test(fm.name);
    if (!fm.name) fail(`${name}: frontmatter 缺少 name`);
    else if (asciiName && fm.name !== name) fail(`${name}: frontmatter name=${fm.name} 与目录名不一致`);
    if (!fm.description || fm.description.length < 10) fail(`${name}: frontmatter description 过短或为空`);
    else {
      descriptionRows.push({ name, length: fm.description.length });
      if (fm.description.length > 400) fail(`${name}: frontmatter description 超过 400 字符`);
    }
  }
  for (const entry of fs.readdirSync(dir).sort()) {
    if (forbiddenTop.has(entry)) fail(`${name}: 不应保留 ${entry}`);
    else if (!allowedTop.has(entry)) fail(`${name}: 非标准顶层内容 ${entry}`);
  }
  const files = walk(dir);
  for (const rel of files) {
    const base = path.basename(rel);
    if (/\.(tmp|bak)$/i.test(base) || base.startsWith('~$')) fail(`${name}: 残留临时文件 ${rel}`);
    if (/\.(mjs|js)$/i.test(rel)) {
      const r = spawnSync(process.execPath, ['--check', path.join(dir, rel)], { encoding: 'utf8' });
      if (r.status !== 0) fail(`${name}: 脚本语法错误 ${rel}`);
    }
  }
}

function loadPacks(allSkills) {
  if (!fs.existsSync(packsFile)) {
    fail('缺少 本地AGENTS/skill-packs.json');
    return [];
  }
  let doc;
  try { doc = JSON.parse(fs.readFileSync(packsFile, 'utf8')); } catch (e) {
    fail('skill-packs.json 不是合法 JSON');
    return [];
  }
  if (doc.schema !== 'workbench/skill-packs/v1') fail(`skill-packs.json schema 异常：${doc.schema || '空'}`);
  if (!Array.isArray(doc.packs) || !doc.packs.length) {
    fail('skill-packs.json 没有 packs');
    return [];
  }
  const ids = new Set();
  const known = new Set(allSkills);
  return doc.packs.map((pack) => {
    const id = String(pack.id || '');
    if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) fail(`坏包 id：${id || '空'}`);
    if (ids.has(id)) fail(`重复包 id：${id}`);
    ids.add(id);
    const list = pack.all === true ? [...allSkills] : [...(pack.skills || [])];
    if (!list.length) fail(`包 ${id} 没有技能`);
    const seen = new Set();
    for (const skill of list) {
      if (seen.has(skill)) fail(`包 ${id} 重复引用 ${skill}`);
      seen.add(skill);
      if (!known.has(skill)) fail(`包 ${id} 引用不存在的技能 ${skill}`);
    }
    return { id, name: pack.name || id, description: pack.description || '', skills: list, all: pack.all === true };
  });
}

function runZip(stageDir, zipFile) {
  const quote = (s) => s.replace(/'/g, "''");
  const ps = `$ErrorActionPreference='Stop'; Compress-Archive -Path (Join-Path '${quote(stageDir)}' '*') -DestinationPath '${quote(zipFile)}' -Force`;
  const r = spawnSync('pwsh', ['-NoProfile', '-Command', ps], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error((r.stderr || r.stdout || 'Compress-Archive 失败').trim());
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDir(from, to);
    else fs.copyFileSync(from, to);
  }
}

function writePack(pack) {
  const stage = fs.mkdtempSync(path.join(os.tmpdir(), `wb-skill-pack-${pack.id}-`));
  try {
    for (const skill of pack.skills) {
      copyDir(path.join(skillsDir, skill), path.join(stage, skill));
    }
    const meta = {
      schema: 'workbench/skill-pack/v1',
      id: pack.id,
      name: pack.name,
      description: pack.description,
      generated: today,
      skills: pack.skills
    };
    fs.writeFileSync(path.join(stage, 'pack.json'), JSON.stringify(meta, null, 2) + '\n', 'utf8');
    const zipFile = path.join(outDir, `${pack.id}.zip`);
    runZip(stage, zipFile);
    const buf = fs.readFileSync(zipFile);
    return { id: pack.id, name: pack.name, description: pack.description, file: `${pack.id}.zip`, bytes: buf.length, sha256: sha256(buf), skills: pack.skills };
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}

const skills = listSkills();
skills.forEach(validateSkill);
const descriptionTotal = descriptionRows.reduce((sum, row) => sum + row.length, 0);
if (descriptionTotal > 8000) fail(`技能描述总长 ${descriptionTotal} 超出 8000 字符预算`);
const packs = loadPacks(skills);

if (failures.length) {
  failures.forEach((line) => console.log('FAIL ' + line));
  console.log(`技能校验：PASS ${skills.length} / FAIL ${failures.length}`);
  process.exit(1);
}
console.log(`技能校验：PASS ${skills.length} / FAIL 0（描述 ${descriptionTotal}/8000 字符）`);
console.log(`分包定义：PASS ${packs.length} / FAIL 0`);

if (validateOnly) process.exit(0);

const targets = packArg === 'all' ? packs : packs.filter((p) => p.id === packArg);
if (!targets.length) {
  console.log(`未找到包：${packArg}`);
  process.exit(1);
}
fs.mkdirSync(outDir, { recursive: true });
for (const name of fs.readdirSync(outDir)) {
  if (name.endsWith('.zip') || name === 'manifest.json' || name === '技能包说明.md') {
    fs.rmSync(path.join(outDir, name), { force: true });
  }
}
const results = targets.map((pack) => {
  const row = writePack(pack);
  console.log(`PACK ${row.id} · ${row.skills.length} 技能 · ${row.bytes} B · ${row.sha256.slice(0, 12)}`);
  return row;
});
const manifest = {
  schema: 'workbench/skill-pack-manifest/v1',
  generatedAt: new Date().toISOString(),
  source: '本地AGENTS/.skills',
  skillCount: skills.length,
  packs: results
};
fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
const lines = [
  '# 技能包说明',
  '',
  `生成日期 ${today} · 源技能 ${skills.length} 个 · 打包 ${results.length} 个`,
  '',
  '> 由 `本地AGENTS/.skills/skill-packager/scripts/pack-skills.mjs` 生成；源在 `本地AGENTS/.skills/`，本目录不入库，可重复生成。',
  '',
  '| 包 | 说明 | 技能数 | 文件 | SHA256 |',
  '| --- | --- | ---: | --- | --- |',
  ...results.map((r) => `| ${r.name}（${r.id}） | ${r.description} | ${r.skills.length} | ${r.file} | ${r.sha256.slice(0, 12)} |`),
  '',
  '## 使用',
  '',
  '1. 解压对应 zip，保留 `<skill>/SKILL.md` 目录结构，放入目标 Agent 的 skills 目录。',
  '2. 每个 zip 根目录的 `pack.json` 记录包内容；`manifest.json` 记录校验和。',
  '3. 修改源 Skill 后重新执行 `node 本地AGENTS\\.skills\\skill-packager\\scripts\\pack-skills.mjs --pack all`。',
  ''
];
fs.writeFileSync(path.join(outDir, '技能包说明.md'), lines.join('\n'), 'utf8');
console.log(`输出目录 ${outDir}`);
console.log(`打包完成：PASS ${results.length} / FAIL 0`);