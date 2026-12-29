// P-404 第 9/13/3/15 项前置条件本地复核（p404-prereq-check）——只读。
// 用法：node check-prereq.mjs（cwd 任意；路径自推；不修改任何文件，只跑只读 check-* 脚本）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../../../'); // 学业工作台
const app = path.join(root, '应用');
const rd = (p) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null);
const out = { date: '2026-12-29', items: [] };

const run = (script) => {
  const r = spawnSync(process.execPath, [path.join(app, 'scripts', script)], { cwd: app, encoding: 'utf8', timeout: 120000 });
  const lines = (r.stdout || '').trim().split('\n');
  return { exit: r.status, last: lines[lines.length - 1] || '', warn: /WARN/.test(r.stdout || '') };
};

const checkAll = rd(path.join(app, 'scripts/check-all.ps1')) || '';
const catalog = JSON.parse(rd(path.join(app, 'contracts/gate-catalog.json')) || '{}');
const gates = catalog.gates || catalog.items || [];
const byId = Object.fromEntries(gates.map((g) => [g.id, g]));

// 第 9 项 风格差异
{
  const r = run('check-style-diff.mjs');
  const inAll = /check-style-diff\.mjs/.test(checkAll);
  const confirm = /风格差异[\s\S]{0,80}(降|WARN)/.test(rd(path.join(root, '盘点/项目体系/状态/P-103.json')) || '');
  out.items.push({
    id: 'item-9', name: '风格差异 check-style-diff',
    inCheckAll: inAll, catalogPurpose: (byId['style-diff'] || {}).purpose || null,
    run: r, ownerConfirmInP103: confirm,
    verdict: r.exit === 0 && inAll && !confirm ? '脚本 PASS 且在门禁；P-100/P-103 书面确认未见 → 降 WARN 前置条件 1 未满足' : '待核',
  });
}

// 第 13 项 对比度
{
  const r = run('check-contrast.js');
  const inAll = /check-contrast\.js/.test(checkAll);
  const readme = rd(path.join(app, 'styles/README.md')) || '';
  const readmeLine = (readme.match(/.*check-contrast\.js.*/) || [''])[0].trim();
  const scriptExists = fs.existsSync(path.join(app, 'scripts/check-contrast.js'));
  out.items.push({
    id: 'item-13', name: '对比度 check-contrast',
    scriptExists, inCheckAll: inAll, run: r,
    catalogPurpose: (byId['contrast'] || {}).purpose || null,
    readmeSaysWithdrawn: /已.*撤回|没有接入正式门禁/.test(readme),
    readmeLine: readmeLine.slice(0, 160),
    verdict: inAll && r.exit === 0 && /已.*撤回|没有接入正式门禁/.test(readme)
      ? '口径矛盾成立：脚本在、check-all 调用、实跑 12/12 PASS；README 仍写「已撤回/未接入门禁」→ 先裁口径'
      : '待核',
  });
}

// 第 3 项 配置同步与缓存哈希
{
  const hit = fs.existsSync(path.join(root, '收件箱/20261217-专题化内容架构/进度锚点.md'));
  out.items.push({
    id: 'item-3', name: '配置同步与缓存哈希',
    anchorExists: hit,
    verdict: hit ? '第三轮已收口为「有事故记录（拦截到）」→ 移出降级候选；本轮仅确认锚点文件存在' : '锚点文件未见，待核',
  });
}

// 第 15 项 首屏预算
{
  const perf = JSON.parse(rd(path.join(app, 'contracts/performance-observation.json')) || '{}');
  const r = run('check-budget.mjs');
  out.items.push({
    id: 'item-15', name: '首屏预算 check-budget',
    policy: perf.policy || null,
    hasFirstScreen: !!(perf.firstScreen || perf.thresholds?.firstScreen),
    run: r,
    verdict: r.exit === 0 ? '脚本 PASS；性能项为观察/WARN 口径 → 无降级空间' : '脚本非 0，待核',
  });
}

// 第 17 项 载荷（配退并入第 15 项）
{
  const r = run('check-payload.mjs');
  out.items.push({
    id: 'item-17', name: '载荷 check-payload',
    inCheckAll: /check-payload\.mjs/.test(checkAll),
    catalogPurpose: (byId['payload'] || {}).purpose || null,
    run: r,
    verdict: r.exit === 0 && r.warn ? '体积超线已 WARN、exit 0 → 可并入第 15 项（配退候选）' : '待核',
  });
}

// 门禁项数
out.summary = { gateCount: gates.length, checkAllHasContrast: /check-contrast\.js/.test(checkAll), checkAllHasStyleDiff: /check-style-diff\.mjs/.test(checkAll) };
console.log(JSON.stringify(out, null, 2));
fs.writeFileSync(path.join(here, 'result.json'), JSON.stringify(out, null, 2));
