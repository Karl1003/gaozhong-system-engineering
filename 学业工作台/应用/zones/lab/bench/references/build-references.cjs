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
  sounds: db.sounds.length
};
const badImages = db.images.filter(x => !fs.existsSync(path.join(root, x.file)));
if (badImages.length) {
  console.error('MISSING ASSETS', badImages.map(x => x.file).join(', '));
  process.exit(1);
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
}
const src = "'use strict';\n(function (root) {\n  root.LabBenchReferences = " + JSON.stringify(db, null, 2).replace(/\n/g, '\n  ') + ";\n})(typeof window !== 'undefined' ? window : this);\n";
fs.writeFileSync(jsPath, src, 'utf8');
console.log('REFERENCES ' + JSON.stringify(db.meta.counts));
