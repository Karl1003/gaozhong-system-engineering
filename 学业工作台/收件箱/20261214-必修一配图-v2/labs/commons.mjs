import fs from 'node:fs';
import path from 'node:path';

const DIR = path.join(process.cwd(), 'icons', 'commons');

const COLOR_MAP = {
  '#1b1b1b': '#1f3b4d', '#222': '#1f3b4d', '#333': '#1f3b4d', '#1b1b1b': '#1f3b4d',
  '#e2e2e2': '#0e7c9b', '#cecede': '#0e7c9b', '#e1c48f': '#0e7c9b',
};

const CLASS_MAP = {
  'cylinder-dbcls-mono': {
    'cls-1': 'fill="#ffffff"',
    'cls-2': 'fill="#0e7c9b"',
    'cls-3': 'fill="#1f3b4d"',
  },
  'rack-nih': {
    'cls-1': 'fill="#ffffff"',
    'cls-2': 'fill="#0e7c9b"',
    'cls-3': 'fill="none" stroke="#1f3b4d"',
    'cls-4': 'stroke="#1f3b4d"',
    'cls-5': 'fill="#0e7c9b"',
    'cls-6': 'fill="#1f3b4d"',
    'cls-7': 'clip-path="url(#clippath)"',
  },
};

function resolveClasses(inner, slug) {
  const map = CLASS_MAP[slug] || {};
  return inner.replace(/class="([^"]+)"/g, (_, cls) => {
    const attrs = cls.split(/\s+/).filter(Boolean).map(c => map[c]).filter(Boolean);
    return attrs.length ? attrs.join(' ') : '';
  });
}

export function loadCommons(slug) {
  const raw = fs.readFileSync(path.join(DIR, `${slug}.svg`), 'utf8');
  let s = raw
    .replace(/<\?xml[^>]*\?>/g, '')
    .replace(/<!DOCTYPE[^>]*>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<metadata>[\s\S]*?<\/metadata>/g, '')
    .replace(/<(ns0:)?style[\s\S]*?<\/\1style>/g, '')
    .replace(/ns0:/g, '');

  const vbMatch = raw.match(/viewBox="([^"]+)"/);
  const vb = vbMatch ? vbMatch[1].trim().split(/\s+/).map(Number) : [0, 0, 24, 24];

  const body = s.match(/<svg[^>]*>([\s\S]*)<\/svg>/);
  let inner = body ? body[1] : s;

  inner = resolveClasses(inner, slug);
  inner = inner.replace(/<defs>[\s\S]*?<\/defs>/g, (d) => {
    const clips = d.match(/<clipPath[\s\S]*?<\/clipPath>/g) || [];
    return clips.length ? `<defs>${clips.join('')}</defs>` : '';
  });

  inner = inner
    .replace(/fill="url\([^)]*\)"/g, 'fill="none"')
    .replace(/stroke="url\([^)]*\)"/g, 'stroke="none"')
    .replace(/filter="url\([^)]*\)"/g, '')
    .replace(/stop-color="url\([^)]*\)"/g, '')
    .replace(/\sxlink:href="[^"]*"/g, '')
    .replace(/\shref="[^"]*"/g, '');

  for (const [from, to] of Object.entries(COLOR_MAP)) {
    inner = inner.replace(new RegExp(from.replace('#', '\\#'), 'gi'), to);
  }

  if (slug === 'volumetric-flask-pd') {
    inner = inner
      .replace(/fill="[^"]*"/g, 'fill="none"')
      .replace(/stroke="[^"]*"/g, 'stroke="#1f3b4d"')
      .replace(/stroke-width="[^"]*"/g, 'stroke-width="1.6"')
      .replace(/stroke-opacity="[^"]*"/g, '')
      .replace(/opacity="[^"]*"/g, '');
  }

  const defs = (inner.match(/<defs>[\s\S]*?<\/defs>/) || [''])[0];
  const bodyInner = inner.replace(/<defs>[\s\S]*?<\/defs>/, '');
  return { vb, defs, inner: bodyInner };
}
