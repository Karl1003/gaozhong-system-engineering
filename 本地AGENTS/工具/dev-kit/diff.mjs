import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';

const [aPath, bPath, outPath, thresholdArg] = process.argv.slice(2);
if (!aPath || !bPath || !outPath) {
  console.error('用法: node diff.mjs <a.png> <b.png> <out.png> [threshold=0.1]');
  process.exit(2);
}
const threshold = Number(thresholdArg) || 0.1;
const a = PNG.sync.read(readFileSync(aPath));
const b = PNG.sync.read(readFileSync(bPath));
if (a.width !== b.width || a.height !== b.height) {
  console.error(`尺寸不同: ${a.width}x${a.height} vs ${b.width}x${b.height}`);
  process.exit(2);
}
const diff = new PNG({ width: a.width, height: a.height });
const changed = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold, thresholdType: 'pixel' });
mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
writeFileSync(outPath, PNG.sync.write(diff));
const total = a.width * a.height;
const ratio = changed / total;
console.log(JSON.stringify({ ok: changed === 0, changed, total, ratio: Number(ratio.toFixed(6)), threshold, out: path.resolve(outPath) }, null, 2));
if (changed > 0) process.exit(1);