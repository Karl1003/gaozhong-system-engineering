#!/usr/bin/env node
/* check-lab-3d.cjs — 契约套件入口：运行 zones/lab/3d/test-3d.cjs 并透传退出码 */
'use strict';
const path = require('path'), { spawnSync } = require('child_process');
const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'zones', 'lab', '3d', 'test-3d.cjs')], { stdio: 'inherit' });
process.exit(r.status == null ? 1 : r.status);