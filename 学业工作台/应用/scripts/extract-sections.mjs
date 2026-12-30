import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.resolve(APP, '..', '源', '建设区', 'AI主题全景.html');
const IDX = path.resolve(APP, '..', 'content', 'build', 'sections.json');
const OUT = path.join(APP, 'data', 'sections-content.js');

const html = fs.readFileSync(SRC, 'utf8');
const index = JSON.parse(fs.readFileSync(IDX, 'utf8'));

function stripTags(s) {
  return s
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

const blocks = [];
const parts = html.split(/<section class="content"[^>]*>/);
for (const p of parts.slice(1)) {
  const end = p.indexOf('</section>');
  blocks.push(end >= 0 ? p.slice(0, end) : p);
}

const parsed = blocks.map((raw) => {
  const h2 = (raw.match(/<h2[^>]*>([\s\S]*?)<\/h2>/) || [])[1] || '';
  const title = stripTags(h2).replace(/^[★\d.]+\s*/, '').trim();
  return { title, titleRaw: stripTags(h2), html: raw.trim(), len: stripTags(raw).length };
});

const norm = (s) => s.replace(/[\s　·、,，。．.（）()「」“”"'’\-—:：]/g, '').toLowerCase();
const map = {};
let hit = 0;
const miss = [];
for (const s of index.sections) {
  const key = norm(s.title);
  const found = parsed.find((p) => norm(p.title) === key) || parsed.find((p) => norm(p.titleRaw).includes(key) || key.includes(norm(p.title)));
  if (found) {
    map[s.id] = { board: s.boardName, title: s.title, html: found.html, len: found.len };
    hit++;
  } else miss.push(s.title);
}

const body = 'window.__DATA_META__=window.__DATA_META__||{};window.__DATA_META__["sections-content"]={"schema":"workbench/sections-content/v1","version":"1.0.0"};\n' + 'window.__SECTIONS_CONTENT__=' + JSON.stringify(map) + ';\n';
fs.writeFileSync(OUT, body, 'utf8');

console.log(`源页 ${(fs.statSync(SRC).size / 1024).toFixed(1)} KB；识别块 ${parsed.length} 个`);
console.log(`段落匹配 ${hit} / ${index.sections.length}`);
console.log(`输出 ${OUT}（${(Buffer.byteLength(body) / 1024).toFixed(1)} KB）`);
if (miss.length) console.log('未匹配：\n  ' + miss.join('\n  '));
const thin = Object.entries(map).filter(([, v]) => v.len < 40).map(([k]) => k);
if (thin.length) console.log('正文过短：' + thin.join(', '));
process.exitCode = hit === index.sections.length && !thin.length ? 0 : 2;
