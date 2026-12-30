/* check-lab-mechanics-b5.cjs — 力学·运动学第五批切片（WL-16 / WL-17）套件入口，spawn 透传退出码 */
'use strict';
var path = require('node:path');
var spawnSync = require('node:child_process').spawnSync;
var test = path.join(__dirname, '..', 'zones', 'lab', 'slices', 'test-mechanics-b5.cjs');
var r = spawnSync(process.execPath, [test], { stdio: 'inherit' });
process.exit(r.status === null ? 1 : r.status);
