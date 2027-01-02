import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = 'E:\\高中系统工程';
const out = path.join(here, 'clean-blobs');
fs.mkdirSync(out, { recursive: true });

function head(rel) {
  return execFileSync('git', ['show', `HEAD:${rel}`], { cwd: repo, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}
function writeClean(name, text) {
  const p = path.join(out, name);
  fs.writeFileSync(p, text, 'utf8');
  const sha = crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex').slice(0, 12);
  return { file: name, sha256_12: sha };
}

const manifest = [];

const plasRel = '学业工作台/应用/zones/lab/bio-plasmolysis.js';
let plas = head(plasRel);
const needle = '  function ensureLoop(){\n';
if (!plas.includes(needle)) throw new Error('bio-plasmolysis needle missing');
plas = plas.replace(needle, "  function ensureLoop(){if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;\n");
manifest.push(writeClean('bio-plasmolysis.js', plas));

const skillsRel = '学业工作台/应用/config/skills.json';
const skills = JSON.parse(head(skillsRel));
const entry = {
  id: 'lab.wb.intake',
  name: 'WorkBuddy 回稿收口闸门',
  kind: 'gate',
  command: ['node', 'scripts/lab-wb-intake.mjs', '--brief'],
  accept: 'lab-wb-intake PASS main 4/4；转交 P-316 的 L3-019 不计入主线失败',
  outputs: []
};
skills.skills.push(entry);
manifest.push(writeClean('skills.json', JSON.stringify(skills, null, 2) + '\n'));

const packsRel = '本地AGENTS/skill-packs.json';
const packs = JSON.parse(head(packsRel));
packs.updated = '2027-01-02';
const labPack = packs.packs.find(p => p.id === 'lab-experiments');
if (!labPack) throw new Error('lab-experiments pack missing');
if (!labPack.skills.includes('sz-lab-wb-intake')) labPack.skills.push('sz-lab-wb-intake');
manifest.push(writeClean('skill-packs.json', JSON.stringify(packs, null, 2) + '\n'));

fs.writeFileSync(path.join(here, 'clean-blobs-manifest.json'), JSON.stringify({ base: execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: repo, encoding: 'utf8' }).trim(), files: manifest }, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(manifest, null, 2));
