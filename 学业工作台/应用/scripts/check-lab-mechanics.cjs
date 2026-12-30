#!/usr/bin/env node
/* check-lab-mechanics.cjs — 契约套件入口：运行 zones/lab/slices/test-mechanics.cjs 并透传退出码 */
'use strict';
const path = require('path'), { spawnSync } = require('child_process');
const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'zones', 'lab', 'slices/test-mechanics.cjs')], { stdio: 'inherit' });
process.exit(r.status == null ? 1 : r.status);