// K-06 迁移清单校验脚本草案（P-311 第一棒，2026-12-28）
// 只读校验器：仅校验 schema，不写任何产品数据。
// 用法：node check-catalog-migration.draft.mjs [迁移清单.json]
import { readFileSync } from 'node:fs';

const STATUS = ['可用', '待修', '待接', '无配套', '待核'];
const REQUIRED = ['expId', 'oldId', 'newId', 'targetId', 'params', 'status'];

function validate(list) {
  const errors = [];
  if (!Array.isArray(list)) return { ok: false, errors: ['清单必须是数组'] };
  const seen = new Set();
  list.forEach((row, i) => {
    const at = `[${i}]`;
    if (!row || typeof row !== 'object') { errors.push(`${at} 不是对象`); return; }
    REQUIRED.forEach((k) => { if (!(k in row)) errors.push(`${at} 缺字段 ${k}`); });
    if (typeof row.expId !== 'string' || !row.expId) errors.push(`${at} expId 必须为非空字符串`);
    if (typeof row.oldId !== 'string' || !row.oldId) errors.push(`${at} oldId 必须为非空字符串`);
    if (typeof row.newId !== 'string' || !row.newId) errors.push(`${at} newId 必须为非空字符串`);
    if (typeof row.targetId !== 'string' || !row.targetId) errors.push(`${at} targetId 必须为非空字符串`);
    if (typeof row.targetId === 'string' && !/^[^\s#]+(#[^\s]+)?$/.test(row.targetId)) errors.push(`${at} targetId 形态异常（应为 <page>#<hash> 或 targetId）`);
    if (row.params !== undefined && (row.params === null || typeof row.params !== 'object' || Array.isArray(row.params))) errors.push(`${at} params 必须为对象`);
    if (!STATUS.includes(row.status)) errors.push(`${at} status 非法：${row.status}（允许：${STATUS.join(' / ')}）`);
    if (typeof row.expId === 'string' && row.expId) {
      if (seen.has(row.expId)) errors.push(`${at} expId 重复：${row.expId}`);
      seen.add(row.expId);
    }
  });
  return { ok: errors.length === 0, errors, count: list.length };
}

const arg = process.argv[2];
if (!arg) {
  console.log('用法：node check-catalog-migration.draft.mjs <迁移清单.json>');
  console.log('schema：[{expId, oldId, newId, targetId, params, status}]；status ∈ ' + STATUS.join('/'));
  process.exit(0);
}
const list = JSON.parse(readFileSync(arg, 'utf8'));
const r = validate(list);
console.log(JSON.stringify(r, null, 2));
process.exit(r.ok ? 0 : 1);
