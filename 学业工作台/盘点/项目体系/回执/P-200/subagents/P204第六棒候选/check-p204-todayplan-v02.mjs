#!/usr/bin/env node
/* P-204 第六棒候选 · 旧名兼容入口
 * 第五棒的 check-p204-todayplan-v02.mjs 口径（allowEmptyItems + ADV-01）已被 P-201 v0.4 关闭；
 * 候选版本不再保留旧口径，运行本文件等价于运行 check-p204-todayplan-v04.mjs（v0.4 严格校验，17/17，无 advisory）。 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const r = spawnSync(process.execPath, [path.join(HERE, 'check-p204-todayplan-v04.mjs'), ...process.argv.slice(2)], { stdio: 'inherit' });
process.exit(r.status === null ? 1 : r.status);