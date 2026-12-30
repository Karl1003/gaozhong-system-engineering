/* check-lab-thermal-b8.cjs — 热学与传感第八批切片（WL-22 / WL-24）套件入口，spawn 透传退出码 */
'use strict';
var path = require('node:path');
var spawnSync = require('node:child_process').spawnSync;
var test = path.join(__dirname, '..', 'zones', 'lab', 'slices', 'test-thermal-b8.cjs');
var r = spawnSync(process.execPath, [test], { stdio: 'inherit' });
process.exit(r.status === null ? 1 : r.status);
