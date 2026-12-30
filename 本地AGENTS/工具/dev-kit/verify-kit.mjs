import { chromium } from 'playwright-core';
import { readFileSync, rmSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';

const root = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const smokeDir = path.join(root, '_smoke');
mkdirSync(smokeDir, { recursive: true });
const edge = process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const browser = await chromium.launch({ executablePath: edge, headless: true });
const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.setContent('<!doctype html><html lang="zh-CN"><head><title>dev-kit smoke</title></head><body><h1>守中致通 dev-kit</h1><button>开始</button></body></html>');
const a = path.join(smokeDir, 'a.png');
const b = path.join(smokeDir, 'b.png');
await page.screenshot({ path: a });
await page.screenshot({ path: b });
await browser.close();

const pa = PNG.sync.read(readFileSync(a));
const pb = PNG.sync.read(readFileSync(b));
const diff = new PNG({ width: pa.width, height: pa.height });
const changed = pixelmatch(pa.data, pb.data, diff.data, pa.width, pa.height, { threshold: 0.1 });
if (changed !== 0) errors.push('pixelmatch self-diff not zero');

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);
const validate = ajv.compile({ type: 'object', required: ['name'], properties: { name: { type: 'string' } } });
if (!validate({ name: '守中致通' })) errors.push('ajv validation failed');

rmSync(smokeDir, { recursive: true, force: true });
console.log(JSON.stringify({
  ok: errors.length === 0,
  edge,
  modules: ['playwright-core', 'pixelmatch', 'pngjs', 'ajv', 'ajv-formats', 'axe-core'],
  screenshot: { width: pa.width, height: pa.height, diffPixels: changed },
  errors
}, null, 2));
if (errors.length) process.exit(1);