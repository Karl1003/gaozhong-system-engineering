#!/usr/bin/env node
/* check-lab-ohm-law.cjs — 契约套件入口：运行 zones/lab/ohm-law/test-core.cjs 并透传退出码 */
'use strict';
const path = require('path'), { spawnSync } = require('child_process');
const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'zones', 'lab', 'ohm-law/test-core.cjs')], { stdio: 'inherit' });
process.exit(r.status == null ? 1 : r.status);
