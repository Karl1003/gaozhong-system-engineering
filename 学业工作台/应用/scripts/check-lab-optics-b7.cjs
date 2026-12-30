/* check-lab-optics-b7.cjs — 光学与电磁第七批切片（WL-18 / WL-19 / WL-20 / WL-21）套件入口，spawn 透传退出码 */
'use strict';
var path = require('node:path');
var spawnSync = require('node:child_process').spawnSync;
var test = path.join(__dirname, '..', 'zones', 'lab', 'slices', 'test-optics-b7.cjs');
var r = spawnSync(process.execPath, [test], { stdio: 'inherit' });
process.exit(r.status === null ? 1 : r.status);
