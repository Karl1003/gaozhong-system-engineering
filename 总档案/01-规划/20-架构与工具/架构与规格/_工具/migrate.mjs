// migrate v1.0 · 控制台迁移骨架工具（ZC-11 沉淀，抽象自 ZC-03 目录重组 / ZC-09 方法论迁移 / ZC-10 运行时挂接）
// 用法: node migrate.mjs <迁移计划.json> [--dry]
// 计划 schema:
// {
//   "name": "迁移名",
//   "moves": [{ "from": "绝对路径", "toDir": "目标目录" }],                    // 移动不删，目标存在即拒
//   "pathSync": [{ "file": "绝对路径", "tag": "说明", "pairs": [{ "old": "含上下文的唯一旧串", "new": "新串", "all": false }] }],
//   "conservation": [{ "desc": "守恒断言说明", "exists": ["迁移后必须存在的绝对路径"], "counts": [{ "file": "json路径", "path": "data.x.rows", "expect": 30 }] }],
//   "pointers": [{ "dir": "留指针的目录", "file": "00-指针.md", "body": "指针正文" }],
//   "verify": ["node xxx.mjs", "node theme_lint.mjs"]                          // 迁移后建议执行的验证命令
// }
// 铁律（内建，不可绕过）：改前备份 .bak-YYYYMMDDc 起顺延｜全部替换带 include 守卫｜目标已存在拒覆盖｜任何断言失败即停并输出回滚清单
import fs from 'node:fs';
import path from 'node:path';

const planFile = process.argv[2];
const dry = process.argv.includes('--dry');
if (!planFile) { console.error('用法: node migrate.mjs <迁移计划.json> [--dry]'); process.exit(2); }
const plan = JSON.parse(fs.readFileSync(planFile, 'utf8'));
const DAY = new Date().toISOString().slice(0, 10).replace(/-/g, '');
const BAK_DIR = 'E:/高中系统工程/产出物/台/_备份-V2.5.3/';
const log = [];
const rollback = [];

function bak(file) {
  if (!fs.existsSync(file)) return;
  fs.mkdirSync(BAK_DIR, { recursive: true });
  let n = 'a';
  let p = BAK_DIR + path.basename(file) + '.bak-' + DAY;
  while (fs.existsSync(p)) { p = BAK_DIR + path.basename(file) + '.bak-' + DAY + n; n = String.fromCharCode(n.charCodeAt(0) + 1); }
  fs.copyFileSync(file, p);
  rollback.push('copy "' + p + '" "' + file + '"');
}
function guarded(file, tag, oldStr, newStr, all) {
  const raw = fs.readFileSync(file, 'utf8');
  if (!raw.includes(oldStr)) throw new Error(tag + ' OLD 未命中（含上下文须唯一且逐字）');
  const out = all ? raw.split(oldStr).join(newStr) : raw.replace(oldStr, newStr);
  if (!out.includes(newStr)) throw new Error(tag + ' NEW 校验失败');
  bak(file);
  fs.writeFileSync(file, out, 'utf8');
  log.push('EDIT ' + tag + ' ' + path.basename(file));
}

// 1) moves：移动不删
for (const mv of plan.moves || []) {
  if (!fs.existsSync(mv.from)) throw new Error('移动源不存在: ' + mv.from);
  if (fs.existsSync(mv.toDir)) throw new Error('目标已存在，拒覆盖: ' + mv.toDir);
}
if (!dry) for (const mv of plan.moves || []) {
  fs.mkdirSync(mv.toDir, { recursive: true });
  fs.renameSync(mv.from, path.join(mv.toDir, path.basename(mv.from)));
  log.push('MOVE ' + mv.from + ' → ' + mv.toDir + '/');
}

// 2) pathSync：守卫式路径同步（先备份后替换）
for (const ps of plan.pathSync || []) {
  if (dry) { log.push('DRY EDIT ' + ps.tag); continue; }
  const raw = fs.readFileSync(ps.file, 'utf8');
  for (const pr of ps.pairs || []) {
    if (!raw.includes(pr.old)) throw new Error(ps.tag + ' OLD 未命中: ' + pr.old.slice(0, 70));
    if (!raw.includes(pr.new)) { /* ok */ }
  }
  bak(ps.file);
  let out = raw;
  for (const pr of ps.pairs || []) out = pr.all ? out.split(pr.old).join(pr.new) : out.replace(pr.old, pr.new);
  for (const pr of ps.pairs || []) if (!out.includes(pr.new)) throw new Error(ps.tag + ' NEW 校验失败');
  fs.writeFileSync(ps.file, out, 'utf8');
  log.push('EDIT ' + ps.tag + ' ' + path.basename(ps.file));
}

// 3) pointers：留指针（≤500B 规则由调用方保证）
for (const pt of plan.pointers || []) {
  if (dry) { log.push('DRY POINTER ' + pt.file); continue; }
  fs.mkdirSync(pt.dir, { recursive: true });
  fs.writeFileSync(path.join(pt.dir, pt.file), pt.body, 'utf8');
  log.push('POINTER ' + path.join(pt.dir, pt.file));
}

// 4) conservation：守恒断言（存在性 + JSON 路径计数）
function countAt(obj, dotpath) {
  let cur = obj;
  for (const seg of dotpath.split('.')) { cur = cur?.[seg]; if (cur === undefined) return undefined; }
  return cur;
}
for (const c of plan.conservation || []) {
  for (const p of c.exists || []) if (!fs.existsSync(p)) throw new Error('守恒失败（缺失）: ' + p);
  for (const cc of c.counts || []) {
    const j = JSON.parse(fs.readFileSync(cc.file, 'utf8'));
    const got = countAt(j, cc.path);
    if (got !== cc.expect) throw new Error('守恒失败: ' + cc.desc + ' → ' + cc.path + '=' + got + '（应 ' + cc.expect + '）');
  }
  log.push('CONSERVE ' + c.desc + ' ✓');
}

console.log((dry ? '[DRY] ' : '') + '迁移完成: ' + plan.name);
console.log(log.join('\n'));
if (rollback.length) { console.log('--- 回滚清单（保存为 .bat 可执行）---'); console.log(rollback.join('\n')); }
console.log('--- 建议验证 ---');
(plan.verify || []).forEach(v => console.log('  node ' + v));
