import fs from 'node:fs';
import path from 'node:path';

const APP = path.resolve(import.meta.dirname, '..');
const WB = path.resolve(APP, '..');
const LOG = path.join(WB, '工作台账', '工作流运行.jsonl');
const FEEDBACK = path.join(APP, 'docs', '工作流反馈.md');
const AUDIT = path.join(WB, '盘点', '数据体检.json');
const OUT_HTML = path.join(WB, '盘点', '工作流透明度.html');
const OUT_MD = path.join(WB, '盘点', '工作流透明度.md');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rel = (p) => path.relative(WB, p).replaceAll('\\', '/');
const fmtMs = (n) => n >= 1000 ? `${(n / 1000).toFixed(1)} s` : `${Math.round(n || 0)} ms`;
const fmtBytes = (n) => n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : n >= 1024 ? `${(n / 1024).toFixed(1)} KB` : `${n || 0} B`;
const timeText = (ts) => {
  if (!ts) return '—';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return String(ts);
  return d.toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false });
};

const skillsDoc = fs.existsSync(path.join(APP, 'config', 'skills.json')) ? readJson(path.join(APP, 'config', 'skills.json')) : { skills: [] };
const workflowsDoc = fs.existsSync(path.join(APP, 'config', 'workflows.json')) ? readJson(path.join(APP, 'config', 'workflows.json')) : { workflows: [] };
const skills = skillsDoc.skills || [];
const workflows = workflowsDoc.workflows || [];
const skillMap = new Map(skills.map((s) => [s.id, s]));

const runs = fs.existsSync(LOG)
  ? fs.readFileSync(LOG, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean).map((line) => {
    try {
      return JSON.parse(line);
    } catch {
      return null;
    }
  }).filter(Boolean)
  : [];
const audit = fs.existsSync(AUDIT) ? readJson(AUDIT) : null;
const version = fs.existsSync(path.join(APP, 'VERSION')) ? fs.readFileSync(path.join(APP, 'VERSION'), 'utf8').trim() : '';
const generated = new Date();

const skillStats = new Map();
for (const run of runs) {
  for (const step of run.steps || []) {
    const s = skillStats.get(step.skill) || { runs: 0, pass: 0, fail: 0, warn: 0, skipped: 0, dry: 0, ms: 0, last: '', lastTs: '' };
    s.runs++;
    s[step.status] = (s[step.status] || 0) + 1;
    s.ms += Number(step.ms) || 0;
    s.last = step.status;
    s.lastTs = run.ts || '';
    skillStats.set(step.skill, s);
  }
}
const workflowStats = new Map();
for (const run of runs) {
  const w = workflowStats.get(run.workflow) || { runs: 0, ok: 0, ms: 0, lastTs: '' };
  w.runs++;
  w.ok += run.ok ? 1 : 0;
  w.ms += Number(run.ms) || 0;
  w.lastTs = run.ts || w.lastTs;
  workflowStats.set(run.workflow, w);
}

function outputState(skill) {
  if (!Array.isArray(skill.outputs) || !skill.outputs.length) return [];
  return skill.outputs.map((out) => {
    const p = path.resolve(APP, out);
    if (!fs.existsSync(p)) return { out, exists: false, size: 0 };
    const st = fs.statSync(p);
    if (st.isDirectory()) {
      let files = 0;
      let bytes = 0;
      const stack = [p];
      while (stack.length) {
        const cur = stack.pop();
        let entries = [];
        try { entries = fs.readdirSync(cur, { withFileTypes: true }); } catch { continue; }
        for (const e of entries) {
          const q = path.join(cur, e.name);
          let qs; try { qs = fs.lstatSync(q); } catch { continue; }
          if (qs.isSymbolicLink()) continue;
          if (qs.isDirectory()) stack.push(q);
          else if (qs.isFile()) { files++; bytes += qs.size; }
        }
      }
      return { out, exists: true, dir: true, files, size: bytes };
    }
    return { out, exists: true, size: st.size };
  });
}

const recentRuns = [...runs].reverse().slice(0, 25);
const substantiveRuns = runs.filter((r) => r.workflow !== 'transparency-report');
const latestRun = substantiveRuns.length ? substantiveRuns[substantiveRuns.length - 1] : (runs.length ? runs[runs.length - 1] : null);
const totalRuns = runs.length;
const passRuns = runs.filter((r) => r.ok).length;
const dataFindings = audit?.findings || [];
const cleanup = audit?.cleanup_log || null;
const cleanupFreed = cleanup ? Number(cleanup.summary?.deleted_bytes || 0) + Number(cleanup.summary?.hardlinked_bytes || 0) : 0;

const html = [];
html.push(`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">`);
html.push(`<title>学业工作台 · 工作流透明度</title>`);
html.push(`<style>
:root{--bg:#f4f7f6;--panel:#fff;--ink:#17211f;--muted:#5d6f6b;--line:#d9e3e0;--ok:#176b4d;--okbg:#e3f4ec;--warn:#925a00;--warnbg:#fff1d6;--fail:#a12b2b;--failbg:#fde7e7;--run:#1d5d8f;--runbg:#e4f0fb;--accent:#0f766e;--code:#eef4f2}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei",sans-serif}
.wrap{max-width:1180px;margin:0 auto;padding:28px 20px 60px}
header{display:flex;flex-wrap:wrap;gap:16px;justify-content:space-between;align-items:flex-end;margin-bottom:22px}
h1{font-size:25px;margin:0 0 4px}h2{font-size:18px;margin:30px 0 12px;padding-left:10px;border-left:4px solid var(--accent)}
h3{font-size:15px;margin:18px 0 8px}.sub{color:var(--muted);font-size:13px}.mono{font-family:ui-monospace,SFMono-Regular,Consolas,monospace}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:14px 16px;box-shadow:0 1px 2px rgba(16,40,34,.04)}
.kpi b{display:block;font-size:23px;line-height:1.2}.kpi span{color:var(--muted);font-size:12px}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:16px;margin:12px 0;overflow:auto}
table{width:100%;border-collapse:collapse;font-size:13px}th,td{padding:8px 10px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}
th{background:#f7faf9;color:#40524e;font-weight:600;position:sticky;top:0}tr:last-child td{border-bottom:0}
.badge{display:inline-block;padding:1px 8px;border-radius:999px;font-size:12px;font-weight:600;white-space:nowrap}
.pass{background:var(--okbg);color:var(--ok)}.fail{background:var(--failbg);color:var(--fail)}.warn{background:var(--warnbg);color:var(--warn)}.skipped{background:#eef1f0;color:#5d6f6b}.dry{background:var(--runbg);color:var(--run)}
.cmd{background:var(--code);border-radius:6px;padding:2px 6px;font-family:ui-monospace,Consolas,monospace;font-size:12px;word-break:break-all}
.step{border-left:3px solid var(--line);padding:10px 0 10px 14px;margin:0 0 8px}.step.pass{border-color:var(--ok)}.step.fail{border-color:var(--fail)}.step.warn{border-color:#c98a16}.step-head{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.detail{color:var(--muted);font-size:12px;margin-top:4px;word-break:break-word}.meta{color:var(--muted);font-size:12px}
.tag{display:inline-block;margin:2px 4px 2px 0;padding:1px 7px;border-radius:6px;background:#eef4f2;font-size:12px;color:#35514b}
.finding{border-left:3px solid var(--warn);padding:8px 12px;margin:8px 0;background:#fffdf7;border-radius:0 8px 8px 0}.finding.P1{border-color:var(--fail);background:#fff7f7}
.toolbar{display:flex;gap:10px;align-items:center;margin-bottom:8px}input[type=search]{width:100%;max-width:360px;padding:7px 10px;border:1px solid var(--line);border-radius:8px;font:inherit;background:#fff}
details{margin-top:8px}summary{cursor:pointer;color:var(--accent);font-weight:600}
code{background:var(--code);padding:1px 5px;border-radius:4px;font-size:12px}
a{color:var(--accent)}
@media(max-width:720px){.wrap{padding:18px 12px 44px}h1{font-size:21px}th,td{padding:7px 7px}}
</style></head><body><div class="wrap">`);
html.push(`<header><div><h1>工作流透明度</h1><div class="sub">看得到做了什么、怎么做、结果如何 · 版本 ${esc(version)} · 生成 ${esc(timeText(generated.toISOString()))}</div></div><div class="sub">数据源：技能注册表 / 工作流运行.jsonl / 数据体检.json</div></header>`);

html.push(`<div class="grid">
<div class="card kpi"><b>${workflows.length}</b><span>已登记工作流</span></div>
<div class="card kpi"><b>${skills.length}</b><span>已登记能力</span></div>
<div class="card kpi"><b>${totalRuns}</b><span>运行记录</span></div>
<div class="card kpi"><b>${passRuns}/${totalRuns}</b><span>通过 / 总运行</span></div>
<div class="card kpi"><b>${audit ? audit.inbox_summary.dirs : '—'}</b><span>收件箱目录</span></div>
<div class="card kpi"><b>${audit?.root_summary ? esc(audit.root_summary.physical_mb) + ' MB' : '—'}</b><span>全工程物理体积</span></div>
<div class="card kpi"><b>${cleanup ? esc(fmtBytes(cleanupFreed)) : '—'}</b><span>本轮清理释放</span></div>
<div class="card kpi"><b>${dataFindings.length}</b><span>数据体检发现</span></div>
</div>`);

html.push(`<h2>最近一次运行：做了什么、怎么做</h2>`);
if (!latestRun) {
  html.push(`<div class="panel">还没有运行记录。</div>`);
} else {
  html.push(`<div class="panel"><h3>${esc(latestRun.workflow)} <span class="badge ${latestRun.ok ? 'pass' : 'fail'}">${latestRun.ok ? 'PASS' : 'FAIL'}</span></h3>
  <div class="meta">开始 ${esc(timeText(latestRun.ts))} · 总耗时 ${esc(fmtMs(latestRun.ms))} · 触发 ${esc(latestRun.trigger || 'manual')} · Git ${esc(latestRun.head || '—')} · 步骤 ${latestRun.steps?.length || 0}</div></div>`);
  const wf = workflows.find((w) => w.id === latestRun.workflow);
  if (wf?.description) html.push(`<div class="panel"><b>这条工作流的目标：</b>${esc(wf.description)}</div>`);
  html.push(`<div class="panel">`);
  for (const step of latestRun.steps || []) {
    const sk = skillMap.get(step.skill);
    const cmd = sk?.command?.join(' ') || step.command || '—';
    html.push(`<div class="step ${esc(step.status)}"><div class="step-head"><span class="badge ${esc(step.status)}">${esc(String(step.status).toUpperCase())}</span><b>${esc(step.skill)}</b><span class="meta">${esc(sk?.name || '')} · ${esc(fmtMs(step.ms))}</span></div>`);
    html.push(`<div class="detail">命令：<span class="cmd">${esc(cmd)}</span></div>`);
    if (sk?.accept) html.push(`<div class="detail">验收：${esc(sk.accept)}</div>`);
    if (step.detail) html.push(`<div class="detail">输出：${esc(step.detail)}</div>`);
    if (step.outputs?.length) html.push(`<div class="detail">产出：${step.outputs.map((o) => `<span class="tag">${o.exists ? '✓' : '✗'} ${esc(o.out)}${o.exists ? o.dir ? ` (${o.files} 文件 / ${fmtBytes(o.size)})` : ` (${fmtBytes(o.size)})` : ' 不存在'}</span>`).join('')}</div>`);
    html.push(`</div>`);
  }
  html.push(`<div class="meta">复现命令：<span class="cmd">cd 学业工作台/应用 && node scripts/run-workflow.mjs ${esc(latestRun.workflow)}</span></div></div>`);
}

html.push(`<h2>工作流清单</h2><div class="panel"><table><thead><tr><th>工作流</th><th>做什么</th><th>步骤链（按顺序）</th><th>运行</th><th>最近</th></tr></thead><tbody>`);
for (const wf of workflows) {
  const st = workflowStats.get(wf.id);
  const chain = (wf.steps || []).map((s, i) => {
    const sk = skillMap.get(s.skill);
    return `<span class="tag" title="${esc(sk?.accept || '')}">${i + 1}. ${esc(s.skill)}${s.optional ? '（可选）' : ''}</span>`;
  }).join(' → ');
  html.push(`<tr><td><b>${esc(wf.id)}</b><div class="meta">${esc(wf.name)}</div></td><td>${esc(wf.description || '—')}</td><td>${chain}</td><td>${st ? `${st.runs} 次 · ${Math.round(st.ok / st.runs * 100)}%` : '—'}</td><td>${st ? esc(timeText(st.lastTs)) : '—'}</td></tr>`);
}
html.push(`</tbody></table></div>`);

html.push(`<h2>能力清单（每条能力 = 命令 + 验收 + 产出）</h2>`);
html.push(`<div class="panel"><div class="toolbar"><input type="search" id="skillFilter" placeholder="筛选能力 id / 名称 / 命令 / 验收..."></div>
<table id="skillTable"><thead><tr><th>能力</th><th>类型</th><th>命令</th><th>验收标准</th><th>声明产出</th><th>最近状态</th><th>平均耗时</th></tr></thead><tbody>`);
for (const sk of skills) {
  const st = skillStats.get(sk.id);
  const outs = outputState(sk).map((o) => `<span class="tag">${o.exists ? '✓' : '✗'} ${esc(o.out)}</span>`).join('') || '<span class="meta">—</span>';
  html.push(`<tr><td><b>${esc(sk.id)}</b><div class="meta">${esc(sk.name)}${sk.manual ? ' · 手动' : ''}</div></td><td>${esc(sk.kind)}</td><td><span class="cmd">${esc((sk.command || []).join(' '))}</span></td><td>${esc(sk.accept || '—')}</td><td>${outs}</td><td>${st ? `<span class="badge ${esc(st.last)}">${esc(st.last)}</span><div class="meta">${esc(timeText(st.lastTs))}</div>` : '<span class="meta">未运行</span>'}</td><td>${st && st.runs ? esc(fmtMs(st.ms / st.runs)) : '—'}</td></tr>`);
}
html.push(`</tbody></table></div>`);

html.push(`<h2>数据体检摘要</h2>`);
if (!audit) {
  html.push(`<div class="panel">还没有数据体检结果，先运行 <code>node 学业工作台/应用/scripts/audit-workbench.mjs</code>。</div>`);
} else {
  html.push(`<div class="panel"><div class="meta">体检时间 ${esc(timeText(audit.generated_at))} · 全工程扫描 · <a href="./数据体检报告.md">数据体检报告.md</a> · <a href="./数据体检.json">数据体检.json</a> · <a href="./数据清理执行记录.json">数据清理执行记录.json</a></div>`);
  if (audit.root_summary) {
    const rs = audit.root_summary;
    html.push(`<div class="grid" style="margin-top:12px">
  <div class="card kpi"><b>${esc(rs.files)}</b><span>全工程文件（跳过 .git/node_modules）</span></div>
  <div class="card kpi"><b>${esc(rs.logical_mb)} MB</b><span>逻辑体积</span></div>
  <div class="card kpi"><b>${esc(rs.physical_mb)} MB</b><span>去重后物理体积</span></div>
  <div class="card kpi"><b>${esc(audit.hardlinks?.saved_mb ?? 0)} MB</b><span>硬链接节省</span></div>
  <div class="card kpi"><b>${esc(audit.links?.broken_active ?? audit.links?.broken ?? 0)}</b><span>活跃区失效联接 / 共 ${esc(audit.links?.total ?? 0)} 链接</span></div>
  <div class="card kpi"><b>${esc(audit.temp_dirs?.length ?? 0)}</b><span>临时候选（保留项含分类）</span></div>
  </div>`);
  }
  html.push(`<div class="grid" style="margin-top:12px">
  <div class="card kpi"><b>${esc(audit.inbox_summary.files)}</b><span>收件箱文件</span></div>
  <div class="card kpi"><b>${esc(audit.inbox_summary.mb)} MB</b><span>收件箱体积</span></div>
  <div class="card kpi"><b>${esc(audit.inbox_summary.with_manifest)}/${esc(audit.inbox_summary.dirs)}</b><span>有 manifest</span></div>
  <div class="card kpi"><b>${esc(audit.inbox_summary.unreferenced)}</b><span>活跃文档零引用</span></div>
  <div class="card kpi"><b>${esc(audit.duplicates.groups)}</b><span>重复文件组</span></div>
  <div class="card kpi"><b>${esc(audit.duplicates.actionable_mb)} MB</b><span>待复核重复（${esc(audit.duplicates.actionable_groups)} 组）</span></div>
  </div></div>`);
  if (cleanup) {
    const cs = cleanup.summary;
    html.push(`<div class="panel"><h3>本轮清理执行（做了什么、释放多少）</h3>
    <div class="meta">执行时间 ${esc(timeText(cs.generated_at))} · 动作 ${esc(cs.actions)} 条 · 删除 ${esc(cs.deleted_files)} 文件 / ${esc(fmtBytes(Number(cs.deleted_bytes)))} · 硬链接释放 ${esc(fmtBytes(Number(cs.hardlinked_bytes)))} · 有效释放合计 ${esc(fmtBytes(cleanupFreed))}</div>
    <table style="margin-top:10px"><thead><tr><th>类别</th><th>动作数</th><th>文件</th><th>MB</th></tr></thead><tbody>`);
    for (const [k, v] of Object.entries(cs.by_category || {})) html.push(`<tr><td>${esc(k)}</td><td>${v.actions}</td><td>${v.files}</td><td>${v.mb}</td></tr>`);
    html.push(`</tbody></table><details><summary>逐条动作（最近 30 条）</summary><table><thead><tr><th>动作</th><th>类别</th><th>路径</th><th>MB</th><th>原因</th></tr></thead><tbody>`);
    for (const a of cleanup.recent || []) html.push(`<tr><td>${esc(a.action)}</td><td>${esc(a.category)}</td><td class="mono">${esc(a.path)}</td><td>${a.mb}</td><td>${esc(a.reason)}</td></tr>`);
    html.push(`</tbody></table></details></div>`);
  }
  html.push(`<div class="panel"><h3>重复文件分类</h3><table><thead><tr><th>分类</th><th>组数</th><th>独立副本数</th><th>涉及体积</th></tr></thead><tbody>`);
  for (const [k, v] of Object.entries(audit.duplicates.by_category || {})) html.push(`<tr><td>${esc(k)}</td><td>${v.groups}</td><td>${v.files}</td><td>${v.wasted_mb} MB</td></tr>`);
  html.push(`</tbody></table><div class="meta">结构镜像、教材AI阅读版按页图、平台/归档保留项不按垃圾处理；待复核项仍需逐组确认。${audit.duplicates.skipped_roots?.length ? ' 未哈希的外部/历史根：' + esc(audit.duplicates.skipped_roots.map((r) => `${r.path}（${r.files} 文件 / ${r.mb} MB）`).join('；')) : ''}</div></div>`);
  if (audit.duplicates.patterns?.length) {
    html.push(`<div class="panel"><h3>待复核重复的目录组合</h3><table><thead><tr><th>目录组合</th><th>组数</th><th>可回收</th><th>样例</th></tr></thead><tbody>`);
    for (const p of audit.duplicates.patterns) html.push(`<tr><td>${esc(p.pattern)}</td><td>${p.groups}</td><td>${p.wasted_mb} MB</td><td class="mono">${esc(p.example.join(' ↔ '))}</td></tr>`);
    html.push(`</tbody></table></div>`);
  }
  if (audit.temp_dirs?.length) {
    html.push(`<details class="panel"><summary>全工程临时/缓存候选（${audit.temp_dirs.length}）</summary><table><thead><tr><th>目录</th><th>文件</th><th>MB</th><th>分类</th><th>活跃引用命中</th></tr></thead><tbody>`);
    for (const t of audit.temp_dirs) html.push(`<tr><td class="mono">${esc(t.path)}</td><td>${t.files}</td><td>${t.mb}</td><td>${esc(t.classification)}</td><td>${t.active_references}</td></tr>`);
    html.push(`</tbody></table></details>`);
  }
  if (audit.root_top?.length) {
    html.push(`<details class="panel"><summary>根目录一级条目（含隐藏配置）</summary><table><thead><tr><th>条目</th><th>类型</th><th>文件</th><th>逻辑 MB</th><th>物理 MB</th><th>硬链接文件</th></tr></thead><tbody>`);
    for (const x of audit.root_top) html.push(`<tr><td class="mono">${esc(x.name)}</td><td>${esc(x.type)}</td><td>${x.files}</td><td>${x.mb}</td><td>${x.physical_mb}</td><td>${x.hardlinked_files || 0}</td></tr>`);
    html.push(`</tbody></table></details>`);
  }
  if (audit.large_files?.length) {
    html.push(`<details class="panel"><summary>大文件（≥20MB，前 40）</summary><table><thead><tr><th>路径</th><th>MB</th><th>硬链接</th></tr></thead><tbody>`);
    for (const f of audit.large_files) html.push(`<tr><td class="mono">${esc(f.path)}</td><td>${f.mb}</td><td>${f.hardlinked ? '是' : '否'}</td></tr>`);
    html.push(`</tbody></table></details>`);
  }

  html.push(`<div class="panel"><h3>体检发现</h3>`);
  if (!dataFindings.length) html.push(`<div class="meta">暂无发现。</div>`);
  for (const f of dataFindings) {
    html.push(`<div class="finding ${esc(f.severity)}"><b>[${esc(f.severity)}] ${esc(f.title)}</b><div class="detail">建议：${esc(f.action)}</div>${Array.isArray(f.evidence) && f.evidence.length ? `<div class="detail">证据：${f.evidence.slice(0, 5).map((e) => esc(typeof e === 'string' ? e : JSON.stringify(e))).join('；')}</div>` : ''}</div>`);
  }
  html.push(`</div>`);

  html.push(`<div class="panel"><h3>区域规模</h3><table><thead><tr><th>区域</th><th>文件</th><th>体积</th><th>最近修改</th></tr></thead><tbody>`);
  for (const z of audit.zones) html.push(`<tr><td>${esc(z.label)}</td><td>${z.files}</td><td>${z.mb} MB</td><td>${esc((z.newest || '').slice(0, 16).replace('T', ' '))}</td></tr>`);
  html.push(`</tbody></table></div>`);

  html.push(`<details class="panel"><summary>收件箱逐目录状态（${audit.inbox.length}）</summary><table><thead><tr><th>目录</th><th>分类</th><th>状态</th><th>文件 / MB</th><th>活跃引用</th><th>标记</th></tr></thead><tbody>`);
  for (const x of audit.inbox) html.push(`<tr><td>${esc(x.name)}</td><td>${esc(x.classification)}</td><td>${esc(x.status || '—')}</td><td>${x.files} / ${x.mb}</td><td>${x.references.count}</td><td>${esc(x.flags.join('、'))}</td></tr>`);
  html.push(`</tbody></table></details>`);

  html.push(`<details class="panel"><summary>课堂知识包（${audit.knowledge_packs.length}）</summary><table><thead><tr><th>包</th><th>学科</th><th>状态</th><th>概念</th><th>方法</th><th>例题</th><th>表格</th><th>缺图</th></tr></thead><tbody>`);
  for (const p of audit.knowledge_packs) html.push(`<tr><td>${esc(p.pack)}</td><td>${esc(p.subject)}</td><td>${esc(p.status || '—')}</td><td>${p.counts.concepts}</td><td>${p.counts.methods}</td><td>${p.counts.examples}</td><td>${p.counts.tables}</td><td>${p.missing_images.length}</td></tr>`);
  html.push(`</tbody></table></details>`);
}

html.push(`<h2>历史运行（最近 ${recentRuns.length} 条）</h2><div class="panel"><table><thead><tr><th>时间</th><th>工作流</th><th>结果</th><th>耗时</th><th>步骤</th><th>Git</th></tr></thead><tbody>`);
for (const r of recentRuns) html.push(`<tr><td>${esc(timeText(r.ts))}</td><td>${esc(r.workflow)}</td><td><span class="badge ${r.ok ? 'pass' : 'fail'}">${r.ok ? 'PASS' : 'FAIL'}</span></td><td>${esc(fmtMs(r.ms))}</td><td>${(r.steps || []).map((s) => `<span class="tag">${esc(s.skill)}:${esc(s.status)}</span>`).join('')}</td><td>${esc(r.head || '—')}</td></tr>`);
html.push(`</tbody></table></div>`);

html.push(`<h2>怎么复跑</h2><div class="panel"><ul>
<li>数据体检：<span class="cmd">cd 学业工作台/应用 && node scripts/audit-workbench.mjs</span></li>
<li>工作流校验：<span class="cmd">node scripts/run-workflow.mjs --validate</span></li>
<li>运行一条工作流：<span class="cmd">node scripts/run-workflow.mjs data-health</span></li>
<li>重新生成本页：<span class="cmd">node scripts/run-workflow.mjs --report</span> 或 <span class="cmd">node scripts/build-transparency.mjs</span></li>
</ul><div class="meta">所有数字来自实际扫描/运行记录；本页不修改任何数据。</div></div>`);

html.push(`<script>
const input=document.getElementById('skillFilter');
if(input){input.addEventListener('input',()=>{const q=input.value.trim().toLowerCase();document.querySelectorAll('#skillTable tbody tr').forEach(tr=>{tr.style.display=!q||tr.textContent.toLowerCase().includes(q)?'':'none';});});}
</script></div></body></html>`);
fs.writeFileSync(OUT_HTML, html.join('\n'), 'utf8');

const md = [];
md.push(`# 工作流透明度（${generated.toISOString().slice(0, 10)}）`, '');
md.push('> 生成方式：`node 学业工作台/应用/scripts/build-transparency.mjs`；看板文件：`盘点/工作流透明度.html`。数字来自实际运行记录与数据体检，不写死。', '');
md.push('## 一、最近一次运行', '');
if (latestRun) {
  md.push(`- 工作流：\`${latestRun.workflow}\` · 结果：${latestRun.ok ? 'PASS' : 'FAIL'} · 耗时 ${fmtMs(latestRun.ms)} · 开始 ${timeText(latestRun.ts)} · 触发 ${latestRun.trigger || 'manual'} · Git ${latestRun.head || '—'}`);
  md.push('', '| 顺序 | 能力 | 状态 | 耗时 | 命令 | 输出摘要 |', '| ---: | --- | --- | ---: | --- | --- |');
  (latestRun.steps || []).forEach((step, i) => {
    const sk = skillMap.get(step.skill);
    md.push(`| ${i + 1} | ${step.skill} | ${step.status} | ${fmtMs(step.ms)} | \`${(sk?.command || [step.command || '']).join(' ')}\` | ${String(step.detail || '').replaceAll('|', '/')} |`);
  });
  md.push('', `复现：\`cd 学业工作台/应用 && node scripts/run-workflow.mjs ${latestRun.workflow}\``, '');
}
md.push('## 二、工作流清单', '', '| 工作流 | 名称 | 做什么 | 步骤 |', '| --- | --- | --- | --- |');
for (const wf of workflows) md.push(`| ${wf.id} | ${wf.name} | ${String(wf.description || '').replaceAll('|', '/')} | ${(wf.steps || []).map((s) => s.skill + (s.optional ? '?' : '')).join(' → ')} |`);
md.push('', '## 三、能力清单', '', '| 能力 | 名称 | 类型 | 命令 | 验收 | 最近状态 |', '| --- | --- | --- | --- | --- | --- |');
for (const sk of skills) {
  const st = skillStats.get(sk.id);
  md.push(`| ${sk.id} | ${sk.name} | ${sk.kind}${sk.manual ? '（手动）' : ''} | \`${(sk.command || []).join(' ')}\` | ${String(sk.accept || '').replaceAll('|', '/')} | ${st ? st.last : '未运行'} |`);
}
md.push('', '## 四、数据体检摘要', '');
if (audit) {
  if (audit.root_summary) md.push(`- 全工程：${audit.root_summary.files} 文件，逻辑 ${audit.root_summary.logical_mb} MB，去重后物理 ${audit.root_summary.physical_mb} MB；硬链接节省 ${audit.hardlinks?.saved_mb ?? 0} MB；联接 ${audit.links?.total ?? 0} 个（活跃失效 ${audit.links?.broken_active ?? 0}，归档历史失效 ${audit.links?.broken_archive ?? 0}）；临时候选 ${audit.temp_dirs?.length ?? 0} 个。`);
  md.push(`- 收件箱：${audit.inbox_summary.dirs} 目录 / ${audit.inbox_summary.files} 文件 / ${audit.inbox_summary.mb} MB；有 manifest ${audit.inbox_summary.with_manifest}，无 manifest ${audit.inbox_summary.without_manifest}，零引用 ${audit.inbox_summary.unreferenced}`);
  md.push(`- 重复文件：${audit.duplicates.groups} 组；其中待复核的收件箱内/跨区重复 ${audit.duplicates.actionable_groups} 组（约 ${audit.duplicates.actionable_mb} MB），结构镜像、教材AI阅读版按页图、平台/归档保留项不计入垃圾`);
  if (cleanup) md.push(`- 本轮清理：${cleanup.summary.actions} 条动作，删除 ${cleanup.summary.deleted_files} 文件 / ${fmtBytes(Number(cleanup.summary.deleted_bytes))}，硬链接释放 ${fmtBytes(Number(cleanup.summary.hardlinked_bytes))}，合计 ${fmtBytes(cleanupFreed)}；明细见 \`盘点/数据清理执行记录.json\``);
  md.push(`- 知识包：${audit.knowledge_packs.length} 个`);
  md.push('', '### 体检发现', '');
  for (const f of dataFindings) md.push(`- **[${f.severity}] ${f.title}**：${f.action}`);
  md.push('', '详细逐目录数据见 `盘点/数据体检报告.md` 与 `盘点/数据体检.json`。');
} else {
  md.push('- 尚无数据体检结果。');
}
md.push('', '## 五、历史运行', '', '| 时间 | 工作流 | 结果 | 耗时 | 步骤 |', '| --- | --- | --- | ---: | --- |');
for (const r of recentRuns) md.push(`| ${timeText(r.ts)} | ${r.workflow} | ${r.ok ? 'PASS' : 'FAIL'} | ${fmtMs(r.ms)} | ${(r.steps || []).map((s) => s.skill + ':' + s.status).join(', ')} |`);
md.push('', '## 六、怎么复跑', '', '- 数据体检：`cd 学业工作台/应用 && node scripts/audit-workbench.mjs`', '- 工作流校验：`node scripts/run-workflow.mjs --validate`', '- 运行工作流：`node scripts/run-workflow.mjs data-health`', '- 重生成透明度看板：`node scripts/build-transparency.mjs`', '');
fs.writeFileSync(OUT_MD, md.join('\n'), 'utf8');
console.log(`透明度看板已生成：${rel(OUT_HTML)} / ${rel(OUT_MD)}（运行记录 ${runs.length} 条，能力 ${skills.length}，工作流 ${workflows.length}）`);