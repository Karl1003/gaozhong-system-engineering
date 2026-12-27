import fs from 'node:fs';
const f = 'E:/高中系统工程/本地AGENTS/skill-packs.json';
const doc = JSON.parse(fs.readFileSync(f, 'utf8'));
const core = doc.packs.find((p) => p.id === 'core-engineering');
if (!core) throw new Error('core-engineering pack missing');
if (!core.skills.includes('dev-quality-kit')) core.skills.push('dev-quality-kit');
doc.updated = '2026-12-27';
fs.writeFileSync(f, JSON.stringify(doc, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ updated: doc.updated, coreSkills: core.skills.length, hasDevQualityKit: core.skills.includes('dev-quality-kit') }, null, 2));