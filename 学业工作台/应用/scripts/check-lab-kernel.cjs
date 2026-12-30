#!/usr/bin/env node
/* check-lab-kernel.cjs — 契约套件入口：运行 zones/lab/lab-kernel/test-kernel.cjs 并透传退出码 */
'use strict';
const path = require('path'), { spawnSync } = require('child_process');
const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'zones', 'lab', 'lab-kernel/test-kernel.cjs')], { stdio: 'inherit' });
process.exit(r.status == null ? 1 : r.status);
