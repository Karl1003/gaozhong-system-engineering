'use strict';
const fs = require('fs');
const path = require('path');
const root = __dirname;
const jsonPath = path.join(root, 'lab-references.json');
const jsPath = path.join(root, 'lab-references.js');
const db = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
db.meta.counts = {
  experiments: db.experiments.length,
  vessels: db.vessels.length,
  images: db.images.length,
  videos: db.videos.length,
  sounds: db.sounds.length,
  audioFiles: db.sounds.filter(x => x.file).length
};
const badImages = db.images.filter(x => !fs.existsSync(path.join(root, x.file)));
if (badImages.length) {
  console.error('MISSING ASSETS', badImages.map(x => x.file).join(', '));
  process.exit(1);
}
const badVideos = db.videos.filter(v => !v.url || !/^https?:\/\//.test(v.url) || !v.experiment);
if (badVideos.length) {
  console.error('BAD VIDEOS', badVideos.map(v => v.id).join(', '));
  process.exit(1);
}
const expIds = new Set(db.experiments.map(e => e.id));
for (const v of db.videos) if (!expIds.has(v.experiment)) { console.error('VIDEO BAD EXPERIMENT', v.id, v.experiment); process.exit(1); }
for (const s of db.sounds) {
  if (!s.file) { console.error('SOUND MISSING FILE FIELD', s.id); process.exit(1); }
  const fp = path.join(root, s.file);
  if (!fs.existsSync(fp)) { console.error('MISSING SOUND', s.file); process.exit(1); }
  const buf = fs.readFileSync(fp);
  if (buf.length < 44 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') { console.error('BAD WAV', s.file); process.exit(1); }
  const rate = buf.readUInt32LE(24), bytes = buf.readUInt32LE(40);
  const dur = rate ? bytes / (rate * 2) : 0;
  if (!(dur > 0.1) || Math.abs(dur - s.duration) > 0.08) { console.error('BAD SOUND DURATION', s.id, dur, s.duration); process.exit(1); }
  s.duration = +dur.toFixed(2);
}
const dup = new Set();
for (const e of db.experiments) {
  for (const k of ['id', 'title', 'summary', 'phenomena', 'procedure', 'precautions', 'realData', 'media']) {
    if (!e[k] || (Array.isArray(e[k]) && !e[k].length)) {
      console.error('BAD EXPERIMENT', e.id, k);
      process.exit(1);
    }
  }
  if (dup.has(e.id)) { console.error('DUP', e.id); process.exit(1); }
  dup.add(e.id);
  for (const m of e.media) {
    if (m.type === 'image' && !fs.existsSync(path.join(root, m.asset))) { console.error('MISSING MEDIA IMAGE', e.id, m.asset); process.exit(1); }
    if (m.type === 'video' && !db.videos.some(v => v.url === m.url)) { console.error('MEDIA VIDEO NOT INDEXED', e.id, m.url); process.exit(1); }
  }
}
const vidDup = new Set();
for (const v of db.videos) { if (vidDup.has(v.id)) { console.error('DUP VIDEO', v.id); process.exit(1); } vidDup.add(v.id); }
fs.writeFileSync(jsonPath, JSON.stringify(db, null, 2) + '\n', 'utf8');
const src = "'use strict';\n(function (root) {\n  root.LabBenchReferences = " + JSON.stringify(db, null, 2).replace(/\n/g, '\n  ') + ";\n})(typeof window !== 'undefined' ? window : this);\n";
fs.writeFileSync(jsPath, src, 'utf8');
console.log('REFERENCES ' + JSON.stringify(db.meta.counts));
