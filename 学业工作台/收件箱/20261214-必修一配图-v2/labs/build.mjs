import fs from 'node:fs';
import path from 'node:path';
import shapes from './shapes.mjs';
import { loadCommons } from './commons.mjs';

const ROOT = process.cwd();
const labsJs = path.join(ROOT, '..', '..', '..', '应用', 'data', 'labs.js');
const win = {};
globalThis.window = win;
eval(fs.readFileSync(labsJs, 'utf8'));
const data = win.WB_LABS.labs.filter(l => ['WL', 'HX'].includes(l.s));
const { lucide, registry } = JSON.parse(fs.readFileSync(path.join(ROOT, 'registry.json'), 'utf8'));

const FONT = "-apple-system,'Microsoft YaHei',sans-serif";
const COLOR = { paper: '#eef3f8', line: '#cfdbe6', ink: '#1f3b4d', accent: '#0e7c9b', warn: '#b4543a', deep: '#14212b', sub: '#5a6f7e' };

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function wrap(text, n) {
  const out = [];
  let line = '';
  const breakAfter = '，。；、！？： ';
  for (const ch of String(text)) {
    line += ch;
    if (line.length >= n || (line.length >= 16 && breakAfter.includes(ch))) { out.push(line); line = ''; }
  }
  if (line) out.push(line);
  return out;
}

function lucideInner(name) {
  const raw = fs.readFileSync(path.join(ROOT, 'icons', `${name}.svg`), 'utf8');
  const inner = raw.replace(/<!--[\s\S]*?-->/g, '').replace(/<svg[\s\S]*?>/, '').replace(/<\/svg>\s*$/, '');
  return inner.trim();
}

function gearEntry(key) {
  const e = registry[key];
  if (!e) throw new Error(`未登记器材: ${key}`);
  return { key, ...e };
}

const commonsCache = {};
function commonsAsset(g) {
  if (!commonsCache[g.commons]) commonsCache[g.commons] = loadCommons(g.commons);
  return commonsCache[g.commons];
}

function renderIcon(g, x, y, size, cls) {
  if (g.source === 'commons') {
    const asset = commonsAsset(g);
    const [, , w, h] = asset.vb;
    const scale = Math.min(size / w, size / h);
    const ox = x + (size - w * scale) / 2;
    const oy = y + (size - h * scale) / 2;
    return `<g class="${cls}" transform="translate(${ox},${oy}) scale(${scale})">
${asset.defs}
${asset.inner}
</g>`;
  }
  const inner = g.source === 'lucide' ? lucideInner(g.lucide) : shapes[g.key]();
  const scale = size / 24;
  return `<g class="${cls}" transform="translate(${x},${y}) scale(${scale})">
  <g stroke="${COLOR.ink}" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round">
${inner}
  </g>
</g>`;
}

function arrowRight(x, y) {
  return `<g stroke="${COLOR.accent}" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <line x1="${x}" y1="${y}" x2="${x + 28}" y2="${y}"/>
  <polyline points="${x + 22},${y - 4} ${x + 28},${y} ${x + 22},${y + 4}"/>
</g>`;
}

function buildSvg(lab, fileId) {
  const gears = lab.gear.map(gearEntry);
  const tags = gears.map(g => g.label);
  const lucideNames = [...new Set(gears.filter(g => g.source === 'lucide').map(g => g.lucide))];
  const commonsUsed = gears.filter(g => g.source === 'commons');
  const notes = gears.filter(g => g.note).map(g => g.note);

  const subjectText = lab.s === 'WL' ? '物理' : '化学';
  const ch = lab.ch.replace(/^·\s*/, '');
  const lines = [];

  // 标题块
  lines.push(`<text x="32" y="42" font-size="18" font-weight="600" fill="${COLOR.deep}" font-family="${FONT}">${esc(lab.title)}</text>`);
  lines.push(`<text x="32" y="66" font-size="12" fill="${COLOR.sub}" font-family="${FONT}">${esc(subjectText)} · ${esc(ch)}</text>`);

  // 现象面板
  lines.push(`<rect x="560" y="28" width="208" height="172" fill="#ffffff" stroke="${COLOR.line}" rx="6"/>`);
  lines.push(`<text x="576" y="52" font-size="13" font-weight="600" fill="${COLOR.accent}" font-family="${FONT}">现象</text>`);
  const seeLines = wrap(lab.see, 18);
  seeLines.forEach((t, i) => {
    lines.push(`<text x="576" y="${76 + i * 20}" font-size="12" fill="${COLOR.ink}" font-family="${FONT}">${esc(t)}</text>`);
  });

  // 中部装置示意：取前 4 个器材横向排布，箭头连接
  const cluster = gears.slice(0, 4);
  const size = 64, gap = 46;
  const total = cluster.length * size + (cluster.length - 1) * gap;
  let cx = 300 - total / 2;
  cluster.forEach((g, i) => {
    lines.push(renderIcon(g, cx, 118, size, 'apparatus-icon'));
    if (i < cluster.length - 1) lines.push(arrowRight(cx + size + 8, 150));
    cx += size + gap;
  });

  // 操作要点（只列前 3 步，避免溢出底部器材条）
  const steps = lab.steps.slice(0, 3);
  let stepLine = 0;
  steps.forEach((s, i) => {
    const sw = wrap(s, 30);
    sw.forEach((t, j) => {
      const prefix = j === 0 ? `${i + 1}. ` : '　　';
      lines.push(`<text x="60" y="${216 + stepLine * 17}" font-size="12" fill="${COLOR.ink}" font-family="${FONT}">${esc(prefix + t)}</text>`);
      stepLine++;
    });
  });

  // 底部器材条
  const unit = 84, iw = 48;
  const stripTotal = gears.length * unit;
  let sx = (800 - stripTotal) / 2;
  gears.forEach((g) => {
    lines.push(renderIcon(g, sx + (unit - iw) / 2, 384, iw, 'gear-icon'));
    lines.push(`<text x="${sx + unit / 2}" y="452" font-size="12" fill="${COLOR.ink}" text-anchor="middle" font-family="${FONT}">${esc(g.label)}</text>`);
    sx += unit;
  });

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
<title>${esc(lab.title)}</title>
<desc>${esc(lab.see)}</desc>
<rect width="800" height="500" fill="${COLOR.paper}"/>
${lines.join('\n')}
</svg>`;

  const parts = [];
  if (lucideNames.length) parts.push('Lucide static icons (ISC)');
  if (commonsUsed.length) parts.push('Wikimedia Commons');
  if (gears.some(g => g.source === 'builtin')) parts.push('自绘近似件');
  const source = parts.length ? parts.join(' + ') : '自生成(无第三方素材)';

  const urls = [
    ...lucideNames.map(n => lucide[n]),
    ...commonsUsed.map(g => g.url),
  ];
  const licenses = [
    ...(lucideNames.length ? ['ISC'] : []),
    ...commonsUsed.map(g => g.license),
    ...(gears.some(g => g.source === 'builtin') ? ['自生成(无第三方素材)'] : []),
  ];
  const attributions = [
    ...(lucideNames.length ? ['Lucide contributors, ISC'] : []),
    ...commonsUsed.map(g => g.attribution),
  ];
  const sourceUrl = urls.join(' | ');
  const license = [...new Set(licenses)].join('; ');
  const attribution = attributions.length ? [...new Set(attributions)].join('; ') : '无';

  return {
    item: {
      id: fileId,
      file: `${fileId}.svg`,
      title: lab.title,
      subject: lab.s,
      chapter: ch,
      tags,
      shows: lab.see,
      source,
      source_url: sourceUrl,
      license,
      attribution,
      note: notes.length ? notes.join('；') : '无',
    },
    svg,
  };
}

const items = [];
const seen = {};
for (const lab of data) {
  let fileId = lab.id;
  if (seen[lab.id]) fileId = `${lab.id}b`;
  seen[lab.id] = true;
  const { item, svg } = buildSvg(lab, fileId);
  fs.writeFileSync(path.join(ROOT, `${fileId}.svg`), svg);
  items.push(item);
}

fs.writeFileSync(path.join(ROOT, 'manifest.json'), JSON.stringify({ kind: 'labs', generated: '2026-12-14', items }, null, 1));
console.log(`generated ${items.length} svgs`);
for (const it of items) console.log(it.id, it.file, it.license, it.tags.join('/'));
