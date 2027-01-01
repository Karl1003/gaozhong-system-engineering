import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const V19 = path.resolve(HERE, '../v19-应试判断逻辑库-v2.1');

function patchFile(name, pairs) {
  const file = path.join(V19, name);
  let text = fs.readFileSync(file, 'utf8');
  for (const [from, to, expect] of pairs) {
    const n = text.split(from).length - 1;
    if (n !== expect) throw new Error(`${name}: expect ${expect} hits, got ${n} for: ${from.slice(0, 60)}`);
    text = text.split(from).join(to);
  }
  fs.writeFileSync(file, text, 'utf8');
  console.log('PATCHED ' + name);
}

// 1) build.mjs
patchFile('build.mjs', [
  ["import { applyPriorityPatch, PACKAGE_VERSION } from './priority-patch.mjs';",
   "import { applyPriorityPatch, PACKAGE_VERSION } from './priority-patch.mjs';\nimport { applyAuditPatch } from './audit-patch.mjs';", 1],
  ['const priorityPatchStats = applyPriorityPatch(knowledgeCards, knowledgeMissing);',
   'const priorityPatchStats = applyPriorityPatch(knowledgeCards, knowledgeMissing);\n\n// 6.6 AI 审定修订回写（v2.1.2：v32 逐条审定 924 条字段级修订，按卡按路径应用；before 必须与生成值逐字一致）\nconst auditPatchStats = applyAuditPatch({ typeCards, knowledgeCards, compositeCards, questionCards });', 1],
  ['  priorityPatch: priorityPatchStats,', '  priorityPatch: priorityPatchStats,\n  auditPatch: auditPatchStats,', 1],
  ["    'v2.1.1 在 v2.1 四层全覆盖基础上完成优先队列修订并并入物理正式判断卡 v1.0.1：本库 1,055 张卡（30 题型 + 825 考点 + 51 复合 + 149 真题）；考点层 13 张卡回填关键一步、18 张卡改写 153 处绝对化措辞；物理 4 张题型卡与 7 张复合卡改由正式物理判断卡同源。',",
   "    'v2.1.2 在 v2.1.1 优先队列修订基础上完成 AI 逐条审定修订回写（审定 1,234 张：通过 850 / 需修改 384）：把修订候选 v32 的 924 条判断库字段级修订（硬伤修复 654 / 表述修复 270，覆盖 196 张卡：考点 889 / 复合 6 / 真题 29）原生并入构建链 audit-patch；物理 15 题判断卡同源升 v1.0.2（13 条修订，其中复合卡 2 / 题级卡 11）；本库 1,055 张卡（30 题型 + 825 考点 + 51 复合 + 149 真题）不变。',", 1],
  ['以正式「物理15题判断卡-v1」v1.0.1 为源', '以正式「物理15题判断卡-v1」v1.0.2 为源', 1],
  ['<title>应试判断逻辑库 v2.1.1 · P-209</title>', '<title>应试判断逻辑库 v2.1.2 · P-209</title>', 1],
  ['判断逻辑库 v2.1.1</div>', '判断逻辑库 v2.1.2</div>', 1],
  ["$('#foot').textContent = '离线单文件 · v2.1.1 判断链全覆盖：", "$('#foot').textContent = '离线单文件 · v2.1.2 判断链全覆盖：", 1],
  ["    '<p><b>v2.1.1 深化：</b>三句判据（识别句 → 判定句 → 排除句）与判定链已覆盖四层 <b>' + DATA.stats.judgmentCoverage.totalCards + '</b> 张卡：30 张题型卡 + 825 张考点卡 + ' + DATA.stats.compositeCards + ' 张复合卡 + 149 张真题卡；题型卡与复合卡补齐“题型/接口边界”，并去掉生成时的截断省略号；本版完成优先队列修订：13 张考点卡回填关键一步、18 张卡改写 153 处绝对化措辞；物理 4 张题型卡与 7 张复合卡同源于正式「物理15题判断卡-v1」v1.0.1。</p>' +",
   "    '<p><b>v2.1.2 审定修订回写：</b>AI 逐条审定判断卡/模型卡 1,234 张（通过 850 / 需修改 384），本库按修订候选 v32 原生并入 924 条字段级修订（硬伤修复 654 / 表述修复 270，覆盖 196 张卡：考点 889 / 复合 6 / 真题 29）；物理 4 张题型卡与 7 张复合卡同源于正式「物理15题判断卡-v1」v1.0.2。</p>' +\n    '<p><b>v2.1.1 深化：</b>三句判据（识别句 → 判定句 → 排除句）与判定链已覆盖四层 <b>' + DATA.stats.judgmentCoverage.totalCards + '</b> 张卡：30 张题型卡 + 825 张考点卡 + ' + DATA.stats.compositeCards + ' 张复合卡 + 149 张真题卡；题型卡与复合卡补齐“题型/接口边界”，并去掉生成时的截断省略号；v2.1.1 完成优先队列修订：13 张考点卡回填关键一步、18 张卡改写 153 处绝对化措辞。</p>' +", 1],
]);

// 2) priority-patch.mjs：版本升级
patchFile('priority-patch.mjs', [
  ["export const PACKAGE_VERSION = 'v2.1.1';", "export const PACKAGE_VERSION = 'v2.1.2';", 1],
]);

// 3) verify.mjs：版本断言同步
{
  const file = path.join(V19, 'verify.mjs');
  let text = fs.readFileSync(file, 'utf8');
  const n = text.split('v2.1.1').length - 1;
  if (n !== 5) throw new Error('verify.mjs v2.1.1 count=' + n);
  text = text.split('v2.1.1').join('v2.1.2');
  fs.writeFileSync(file, text, 'utf8');
  console.log('PATCHED verify.mjs (v2.1.1->v2.1.2 x' + n + ')');
}
