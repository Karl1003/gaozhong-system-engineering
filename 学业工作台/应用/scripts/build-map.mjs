/* build-map: 收件箱六科逻辑地图（md）→ 产品数据
   用法：node scripts/build-map.mjs [--check]
   源（只读）：学业工作台\收件箱\20261214-必修一逻辑地图\
   出：content\knowledge\map.json（唯一源）＋ data\map.js（生成物）
   层级：学科 → 册 → 章 → 节，节下挂节点/上游/下游/易错 */

import fs from 'node:fs';
import path from 'node:path';

const APP = path.resolve(import.meta.dirname, '..');
const WB = path.resolve(APP, '..');
const SRC = path.join(WB, '收件箱', '20261214-必修一逻辑地图');
const OUT_JSON = path.join(WB, 'content', 'knowledge', 'map.json');
const OUT_JS = path.join(APP, 'data', 'map.js');

const SUBJECTS = [
  ['SX', '数学', '数学'],
  ['WL', '物理', '物理'],
  ['HX', '化学', '化学'],
  ['SW', '生物', '生物'],
  ['YW', '语文', '语文'],
  ['YY', '英语', '英语']
];

const read = (p) => fs.readFileSync(p, 'utf8');
const clean = (s) => {
  let t = String(s).replace(/\s+/g, ' ').trim();
  for (let i = 0; i < 3; i++) {
    if (t.length >= 2 && t.startsWith('"') && t.endsWith('"')) t = t.slice(1, -1).trim();
    else if (t.length >= 2 && t.startsWith('“') && t.endsWith('”')) t = t.slice(1, -1).trim();
    else break;
  }
  return t;
};

function mermaidBlock(md) {
  const m = md.match(/```mermaid\n([\s\S]*?)```/);
  return m ? m[1] : '';
}

/* mindmap 节点写法：纯文本，或 mermaid 的 id["标签"] / id[标签] / id(标签) */
function mindmapLabel(raw) {
  const s = String(raw || '').trim();
  const m = s.match(/^[^\s\[\](){}]+\[\s*"([\s\S]*?)"\s*\]$/)
    || s.match(/^[^\s\[\](){}]+\[\s*([^\]"]*?)\s*\]$/)
    || s.match(/^[^\s\[\](){}]+\(\s*"([\s\S]*?)"\s*\)$/)
    || s.match(/^[^\s\[\](){}]+\(\s*([^)"]*?)\s*\)$/);
  return m ? m[1] : s;
}

/* mindmap：按缩进还原成 [{depth,text}]，root 行不计 */
function mindmapLevels(block) {
  if (!/^\s*mindmap/m.test(block)) return [];
  const lines = block.split(/\n/).filter(l => l.trim() && !/^\s*(mindmap|title)\b/.test(l));
  const rows = lines.map(l => ({
    indent: (l.match(/^\s*/) || [''])[0].replace(/\t/g, '  ').length,
    raw: l.trim(),
    text: clean(mindmapLabel(l.trim().replace(/^root\(\(?|^root\(|\)\)?$/g, '')))
  }));
  const body = rows.filter(r => !/^root\(/.test(r.raw) && r.text);
  if (!body.length) return [];
  const inds = [...new Set(body.map(r => r.indent))].sort((a, b) => a - b);
  const d1 = inds[0], d2 = inds[1];
  const out = [];
  let last = null;
  for (const r of body) {
    const depth = r.indent === d1 ? 1 : (d2 != null && r.indent >= d2 ? 2 : 2);
    const row = { depth, text: r.text, after: depth === 1 ? null : last };
    if (depth === 1) last = row;
    out.push(row);
  }
  return out;
}

function listSection(md, head) {
  const re = new RegExp('##[^\\n]*' + head + '[^\\n]*\\n([\\s\\S]*?)(?=\\n## |$)');
  const m = md.match(re);
  if (!m) return [];
  return m[1].split(/\n/).map(l => l.trim())
    .filter(l => /^([-*]|\d+[.、])\s+/.test(l))
    .map(l => l.replace(/^([-*]|\d+[.、])\s+/, '').trim())
    .filter(Boolean);
}

/* 节图节点：timeline 的「键: 值」、mindmap 的一级子节点、flowchart 的带标签节点 */
function sectionNodes(md) {
  const block = mermaidBlock(md);
  const out = [];
  if (/^\s*timeline/m.test(block)) {
    for (const line of block.split(/\n/)) {
      const t = line.trim();
      if (!t || /^(timeline|title)\b/.test(t)) continue;
      const k = t.indexOf(':');
      out.push(k > 0 ? { k: clean(t.slice(0, k)), v: clean(t.slice(k + 1)) } : { k: clean(t), v: '' });
    }
    return out.map(n => (/^阶段\s*\d+$/.test(n.k) && n.v) ? { k: n.v, v: '' } : n);
  }
  if (/^\s*mindmap/m.test(block)) {
    return mindmapLevels(block).filter(r => r.depth === 1).map(r => ({ k: r.text, v: '' }));
  }
  const seen = new Set();
  for (const m of block.matchAll(/\b([A-Za-z]\w*)\s*\[\s*"([^"]*)"\s*\]/g)) {
    if (seen.has(m[1])) continue;
    seen.add(m[1]);
    out.push({ k: clean(m[2]), v: '' });
  }
  return out;
}

function firstHeading(md) {
  return String(((md.match(/^#\s+(.+)$/m) || [])[1] || '')).replace(/\s+/g, ' ').trim();
}

function chapterFileSections(md) {
  const block = mermaidBlock(md);
  if (/^\s*mindmap/m.test(block)) return mindmapLevels(block).filter(r => r.depth === 1).map(r => r.text);
  if (/^\s*timeline/m.test(block)) {
    return block.split(/\n/).map(l => l.trim())
      .filter(l => l && !/^(timeline|title)\b/.test(l))
      .map(l => clean(l.includes(':') ? l.slice(l.indexOf(':') + 1) : l))
      .filter(Boolean);
  }
  const nodes = [...block.matchAll(/"([^"]*)"/g)].map(m => clean(m[1]));
  const secs = nodes.filter(t => /^(第[一二三四五六七八九十百\d]+节|\d+[.．]\d+|Unit\s*\d+|Lesson\s*\d+)/i.test(t) || /节\s/.test(t));
  return secs.length ? secs : nodes;
}

function build() {
  const warns = [];
  const subjects = [];
  for (const [code, name, dir] of SUBJECTS) {
    const dirPath = path.join(SRC, dir);
    if (!fs.existsSync(dirPath)) { warns.push(`${name}：缺目录`); continue; }
    const files = fs.readdirSync(dirPath);
    const bookFile = files.find(f => /^00-总图/.test(f) || /^总图/.test(f));
    const bookMd = bookFile ? read(path.join(dirPath, bookFile)) : '';
    const tree = mindmapLevels(mermaidBlock(bookMd));

    const chapters = [];
    const chFiles = files.filter(x => /^章-/.test(x)).sort((a, b) => {
      const cn = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
      const num = s => {
        const m = s.match(/^章-(\d+|附)-/);
        if (m) return m[1] === '附' ? 900 + (+(s.match(/^章-附-(\d+)/) || [0, 0])[1]) : +m[1];
        const c = s.match(/^章-第([一二三四五六七八九十]+)章/);
        if (c) {
          const t = c[1];
          if (t.length === 1) return cn[t] || 800;
          if (t[0] === '十') return 10 + (cn[t[1]] || 0);
          if (t[1] === '十') return (cn[t[0]] || 0) * 10 + (t[2] ? cn[t[2]] || 0 : 0);
        }
        return 800;
      };
      return num(a) - num(b);
    });
    const norm = s => String(s).replace(/\s+/g, '').replace(/[——\-·_]/g, '');
    for (const cf of chFiles) {
      const title = firstHeading(read(path.join(dirPath, cf)));
      const hit = tree.find(r => r.depth === 1 && (norm(r.text) === norm(title) || norm(r.text).includes(norm(title).slice(0, 5)) || norm(title).includes(norm(r.text).slice(0, 5))));
      const secs = hit ? tree.filter(r => r.depth === 2 && r.after === hit).map(r => r.text) : [];
      chapters.push({ title, file: cf, sections: secs });
    }
    if (!chapters.length) {
      for (const f of files.filter(x => /^章-/.test(x))) {
        chapters.push({ title: firstHeading(read(path.join(dirPath, f))), sections: [] });
      }
    }

    const out = chapters.map((ch, ci) => {
      let secTitles = ch.sections.slice();
      if (!secTitles.length && ch.file) secTitles = chapterFileSections(read(path.join(dirPath, ch.file)));
      secTitles = [...new Set(secTitles)].filter(t => norm(t) !== norm(ch.title));
      const cnNum = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
      const chKey = (/^章-(\d+)-/.test(ch.file) ? +ch.file.match(/^章-(\d+)-/)[1] : null)
        ?? (ch.title.match(/第([一二三四五六七八九十\d]+)章/) ? (cnNum[ch.title.match(/第([一二三四五六七八九十\d]+)章/)[1]] || +ch.title.match(/第([一二三四五六七八九十\d]+)章/)[1]) : null)
        ?? (ch.title.match(/第([一二三四五六七八九十\d]+)单元/) ? (cnNum[ch.title.match(/第([一二三四五六七八九十\d]+)单元/)[1]] || +ch.title.match(/第([一二三四五六七八九十\d]+)单元/)[1]) : null)
        ?? (/Unit\s*(\d+)/i.test(ch.title) ? +ch.title.match(/Unit\s*(\d+)/i)[1] : null)
        ?? (/古诗词诵读/.test(ch.title) ? 9 : null);
      const welcome = /^WELCOME\s*UNIT$/i.test(ch.title);
      const unitNo = code === 'YY'
        ? (welcome ? 0 : (/^UNIT\s*(\d+)/i.test(ch.title) ? +ch.title.match(/^UNIT\s*(\d+)/i)[1] : null))
        : null;
      const chapId = unitNo != null ? `${code}-C${unitNo}` : `${code}-C${ci + 1}`;
      const sections = secTitles.map((st, si) => {
        const byNum = (chKey != null && files.find(f => new RegExp(`^节-${chKey}-${si + 1}-`).test(f)))
          || files.find(f => new RegExp(`^节-附-${si + 1}-`).test(f))
          || files.find(f => /^节-/.test(f) && norm(firstHeading(read(path.join(dirPath, f)))).includes(norm(st).slice(0, 5)));
        const md = byNum ? read(path.join(dirPath, byNum)) : '';
        if (!byNum) warns.push(`${name} / ${ch.title} / ${st}：找不到节文件`);
        return {
          id: unitNo != null ? `${code}-${unitNo}-${si + 1}` : `${code}-${ci + 1}-${si + 1}`,
          no: (st.match(/^([0-9]+[.．][0-9]+|第[一二三四五六七八九十百]+节|Unit\s*\d+|第[一二三四五六七八九十]+单元)/) || [''])[0].replace('．', '.'),
          title: st,
          file: byNum ? `${dir}/${byNum}` : '',
          nodes: md ? sectionNodes(md) : [],
          up: md ? listSection(md, '上游') : [],
          down: md ? listSection(md, '下游') : [],
          errors: md ? listSection(md, '易错') : []
        };
      });
      return {
        id: chapId,
        title: ch.title,
        sections
      };
    }).filter(c => c.sections.length);

    subjects.push({
      code, name,
      book: (firstHeading(bookMd) || name + ' 必修一')
        .replace(/^00-|总图-?|逻辑总图$/g, '')
        .replace(new RegExp('\\s*' + name + '\\s*$'), '')
        .replace(/\s+/g, ' ')
        .trim() || name + ' 必修一',
      chapters: out
    });
  }

  const totalCh = subjects.reduce((n, s) => n + s.chapters.length, 0);
  const totalSec = subjects.reduce((n, s) => n + s.chapters.reduce((k, c) => k + c.sections.length, 0), 0);
  const totalNode = subjects.reduce((n, s) => n + s.chapters.reduce((k, c) => k + c.sections.reduce((j, x) => j + x.nodes.length, 0), 0), 0);
  return {
    data: {
      schema: 'workbench/map/v1',
      generated: '2026-12-14',
      source: '收件箱/20261214-必修一逻辑地图（六科 md → 结构化）',
      levels: ['subject', 'book', 'chapter', 'section'],
      counts: { subjects: subjects.length, chapters: totalCh, sections: totalSec, nodes: totalNode },
      subjects
    },
    warns
  };
}

const { data, warns } = build();
for (const w of warns) console.log('WARN ' + w);
const empty = data.subjects.filter(s => !s.chapters.length || s.chapters.some(c => !c.sections.length));
if (empty.length) console.log('FAIL 空层：' + empty.map(s => s.name).join('、'));
if (process.argv.includes('--check')) {
  if (!fs.existsSync(OUT_JSON)) { console.log('FAIL 缺 map.json'); process.exit(1); }
  const old = JSON.parse(read(OUT_JSON));
  console.log(`map.json 现有 ${old.counts.sections} 节；本次解析 ${data.counts.sections} 节`);
  process.exit(empty.length ? 1 : 0);
}
fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
fs.writeFileSync(OUT_JSON, JSON.stringify(data, null, 1) + '\n', 'utf8');
fs.writeFileSync(OUT_JS, 'window.WB_MAP = ' + JSON.stringify(data) + ';\n', 'utf8');
console.log(`map: ${data.counts.subjects} 学科 / ${data.counts.chapters} 章 / ${data.counts.sections} 节 / ${data.counts.nodes} 节点`);