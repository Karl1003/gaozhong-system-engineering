import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PRODUCT = path.resolve(APP, '..');
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

const version = fs.readFileSync(path.join(APP, 'VERSION'), 'utf8').trim();
const workbench = readJson(path.join(APP, 'config', 'workbench.json'));
const content = readJson(path.join(PRODUCT, 'content', 'manifest.json'));
const milestone = (version.match(/-(M\d+D\d+)$/) || [])[1] || '';
const displayVersion = 'v' + version.replace(/-.*$/, '');

const status = {
  schema: 'workbench-status/v1',
  product: workbench.product?.displayName || workbench.product?.name || '',
  version,
  displayVersion,
  milestone,
  sourceUpdated: content.generatedAt || '',
  counts: content.counts || {}
};

const out = path.join(APP, 'status.json');
fs.writeFileSync(out, JSON.stringify(status, null, 2) + '\n', 'utf8');
console.log(`status.json：${version} · ${Object.keys(status.counts).length} 项计数`);