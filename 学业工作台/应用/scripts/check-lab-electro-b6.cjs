/* check-lab-electro-b6.cjs — 电学第六批切片（WL-12 / WL-13 / WL-14 / WL-15）套件入口，spawn 透传退出码 */
'use strict';
var path = require('node:path');
var spawnSync = require('node:child_process').spawnSync;
var test = path.join(__dirname, '..', 'zones', 'lab', 'slices', 'test-electro-b6.cjs');
var r = spawnSync(process.execPath, [test], { stdio: 'inherit' });
process.exit(r.status === null ? 1 : r.status);
