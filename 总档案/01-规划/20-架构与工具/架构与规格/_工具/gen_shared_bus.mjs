/**
 * gen_shared_bus.mjs · 台间共享数据总线生成器
 * ------------------------------------------------------------------
 * 目的：实现总台↔子台、子台↔子台的数据互通。
 * 原则：单一真源。从 学业工作台-数据-v3.8.11.json 提取需跨台共享的键，
 *       生成一个纯 JS 文件（window.DSH_SHARED），各台用 <script src> 引用。
 *       子台 file:// 下 <script src> 可用（fetch 本地文件会被 CORS 拦），故不用 JSON fetch。
 * 生成物：产出物/台/子台数据/台间共享数据.js（本脚本生成，勿手工改）
 * 用法：node gen_shared_bus.mjs
 */
import fs from 'node:fs';

const ROOT = 'E:/高中系统工程';
const SRC = ROOT + '/产出物/台/学业工作台/学业工作台-数据-v3.8.11.json';
const OUT = ROOT + '/产出物/台/子台数据/台间共享数据.js';

// 需跨台共享的键（辨析2 + 训练2 + 可视化1）
const KEYS = ['homonym', 'comp', 'quiz', 'verify', 'visual_models'];

const raw = fs.readFileSync(SRC, 'utf8');
const D = JSON.parse(raw);

const bus = {
  __meta: {
    schema: 'dsh-shared-bus/v1.0',
    source: '产出物/台/学业工作台/学业工作台-数据-v3.8.11.json',
    generated: new Date().toISOString(),
    note: '由 gen_shared_bus.mjs 从唯一真源生成；各台只读，勿手工改；改数据请改真源后重跑本脚本。',
    keys: KEYS,
  },
};
for (const k of KEYS) {
  if (D[k] === undefined) throw new Error('真源缺键: ' + k);
  bus[k] = D[k];
}

const head = [
  '/* 台间共享数据总线 · dsh-shared-bus/v1.0 · 由 gen_shared_bus.mjs 自动生成，勿手工改 */',
  '/* 真源：' + bus.__meta.source + ' */',
  '/* 共享键：' + KEYS.join(' / ') + ' */',
].join('\n') + '\n';
const body = 'window.DSH_SHARED = ' + JSON.stringify(bus) + ';\n';
const content = head + body;

fs.writeFileSync(OUT, content, 'utf8');

const stat = KEYS.map(k => k + '=' + JSON.stringify(bus[k]).length + 'B').join('  ');
console.log('OK 生成共享总线: ' + OUT);
console.log('size=' + content.length + 'B');
console.log(stat);