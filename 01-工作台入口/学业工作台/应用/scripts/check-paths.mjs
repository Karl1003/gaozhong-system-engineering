#!/usr/bin/env node
/**
 * check-paths.mjs · P0-0 路径可移植静态检查（无依赖）
 * 扫描 应用/ 下的 index.html、src/、config/、styles/、contracts/、scripts/，
 * 禁止出现本机盘符绝对路径（正斜杠和反斜杠都算）。
 * 用法：node scripts/check-paths.mjs
 * 退出码：0 = 零命中；1 = 存在命中（逐条列出）。
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = fileURLToPath(new URL('..', import.meta.url));

// 盘符绝对路径：E:/... 与 E:\... 都算；http://、file:///、workbench:// 不算。
const PATTERN = /(?<![A-Za-z0-9])[A-Za-z]:[\\/]/;

const TARGETS = ['index.html', 'src', 'config', 'styles', 'contracts', 'scripts'];

function* walk(p) {
  const st = statSync(p);
  if (st.isDirectory()) {
    for (const name of readdirSync(p)) yield* walk(join(p, name));
  } else {
    yield p;
  }
}

function isCommentLine(file, line) {
  const s = line.trim();
  if (!s) return false;
  if (/\.(js|mjs|css)$/i.test(file)) return s.startsWith('//') || s.startsWith('/*') || s.startsWith('*');
  if (/\.(ps1|py)$/i.test(file)) return s.startsWith('#');
  return false;
}

let hits = 0;
for (const t of TARGETS) {
  const abs = join(APP, t);
  let files;
  try {
    files = [...walk(abs)];
  } catch {
    continue; // 目录不存在（如未拆 src/）不视为失败
  }
  for (const f of files) {
    const lines = readFileSync(f, 'utf8').split('\n');
    lines.forEach((line, i) => {
      if (isCommentLine(f, line)) return;
      if (PATTERN.test(line)) {
        hits++;
        const preview = line.length > 140 ? line.slice(0, 140) + '…' : line;
        console.log(`HIT ${relative(APP, f)}:${i + 1}  ${preview}`);
      }
    });
  }
}

if (hits) {
  console.log(`\n结果：发现 ${hits} 处盘符路径，先改为相对路径再交付。`);
  process.exit(1);
}
console.log(`check-paths：index.html / src / config / styles / contracts / scripts 零盘符绝对路径，PASS`);
