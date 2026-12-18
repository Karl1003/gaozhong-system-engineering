import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'src');
const errors = [];
const warns = [];
/* 运行时按数据分支选名的动作：app.js 用 ${act} 决定教材节点走卡还是走篇 */
const DYNAMIC_ALLOW = new Set(['open-taxon-cards', 'open-taxon-entries']);

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(js|html)$/.test(e.name)) out.push(p);
  }
  return out;
}

const files = walk(SRC);
files.push(path.join(ROOT, 'index.html'));

const emitted = new Map();
const emittedNav = new Map();
for (const f of files) {
  const txt = fs.readFileSync(f, 'utf8');
  for (const m of txt.matchAll(/data-action=(?:"([^"]*)"|'([^']*)'|\{`([^`]*)`\})/g)) {
    const raw = (m[1] ?? m[2] ?? m[3] ?? '').trim();
    if (!raw || raw.includes('${')) continue;
    if ((m[3] || '').trim()) continue;
    if (/[+?]/.test(raw)) {
      /* 拼接/三元里只取字面动作名逐个核对（如 device-input 的 review-remember/forget） */
      for (const n of raw.matchAll(/'([a-z][a-z0-9-]*)'/g)) {
        if (!emitted.has(n[1])) emitted.set(n[1], path.relative(ROOT, f));
      }
      continue;
    }
    if (!emitted.has(raw)) emitted.set(raw, path.relative(ROOT, f));
  }
  for (const m of txt.matchAll(/data-nav=(?:"([^"]*)"|'([^']*)')/g)) {
    const raw = (m[1] ?? m[2] ?? '').trim();
    if (!raw || raw.includes('${')) continue;
    if (!emittedNav.has(raw)) emittedNav.set(raw, path.relative(ROOT, f));
  }
}

const actionsSrc = fs.readFileSync(path.join(SRC, 'actions.js'), 'utf8');
const handled = new Set();
for (const m of actionsSrc.matchAll(/(?:^|[\s{(!|])(?:action|act)\s*===\s*'([^']+)'/g)) handled.add(m[1]);
for (const m of actionsSrc.matchAll(/\[[^\]]*\]\.includes\([^)]*\)/g)) void m;

for (const [name, file] of emitted) {
  if (!handled.has(name)) errors.push(`未接动作 data-action="${name}"（${file}）`);
}
for (const name of handled) {
  if (!emitted.has(name) && !DYNAMIC_ALLOW.has(name)) warns.push(`动作无人发出 "${name}"（可能有死分支）`);
}

const viewSrc = fs.readFileSync(path.join(SRC, 'router.js'), 'utf8');
/* settings 不是路由视图：由 config/settings.js 的弹窗接管（data-nav="settings" 只是触发器），不列进 VIEWS */
const NAV_ALLOW = new Set(['settings']);
const views = new Set();
const viewsBlock = (viewSrc.match(/VIEWS\s*=\s*\[([\s\S]*?)\]/) || [])[1] || '';
for (const m of viewsBlock.matchAll(/'([a-z][a-z0-9-]*)'/g)) views.add(m[1]);
const declared = new Set();
for (const m of fs.readFileSync(path.join(ROOT, 'config', 'settings.js'), 'utf8').matchAll(/\['([a-z][a-z0-9-]*)',\s*'/g)) declared.add(m[1]);
if (views.size) {
  for (const [nav, file] of emittedNav) {
    if (!views.has(nav) && !declared.has(nav) && !NAV_ALLOW.has(nav)) errors.push(`导航目标未注册 data-nav="${nav}"（${file}），会停在原地`);
  }
}

const literalPat = /(['"`])((?:\d[\d,]*)\s*(?:板块|工具|题|表|节|张知识卡|条方法))\1/g;
const countsAware = [];
for (const f of files) {
  if (f.endsWith('data.js') || f.endsWith('counts.js')) continue;
  const txt = fs.readFileSync(f, 'utf8');
  txt.split(/\r?\n/).forEach((line, i) => {
    if (line.trim().startsWith('//') || line.trim().startsWith('/*') || line.trim().startsWith('*')) return;
    for (const m of line.matchAll(literalPat)) {
      warns.push(`写死计数 "${m[2]}"（${path.relative(ROOT, f)}:${i + 1}）`);
    }
  });
}

console.log(`动作：页面发出 ${emitted.size} 个，登记 ${handled.size} 个；导航目标 ${emittedNav.size} 个`);

/* 死按键：模板里的 <button> 必须带钩子——全局 data-* 委托，或同一文件里 closest('…')/querySelector('…') 命中 */
const GLOBAL_HOOK = new Set(['data-action', 'data-nav', 'data-close', 'data-pane', 'data-base', 'data-accent', 'data-v', 'data-sw', 'data-seg', 'type']);
const globalHandles = new Set();
for (const f of files) {
  if (/data\.js$/.test(f)) continue;
  const txt = fs.readFileSync(f, 'utf8');
  for (const m of txt.matchAll(/closest\(\s*'([^']+)'\s*\)/g)) globalHandles.add(m[1]);
  for (const m of txt.matchAll(/querySelector(?:All)?\(\s*'([^']+)'\s*\)/g)) globalHandles.add(m[1]);
  for (const m of txt.matchAll(/getElementById\(\s*'([^']+)'\s*\)/g)) globalHandles.add('#' + m[1]);
}
const deadButtons = [];
for (const f of files) {
  if (/data\.js$/.test(f)) continue;
  const txt = fs.readFileSync(f, 'utf8');
  for (const m of txt.matchAll(/<button[^>]*>/g)) {
    const tag = m[0];
    if (tag.includes('${') || tag.includes("' +")) continue;
    const attrs = [...tag.matchAll(/\b(data-[a-z-]+|class|id)(?:=|\s|>)/g)].map(x => x[1]);
    if (attrs.some(a => GLOBAL_HOOK.has(a))) continue;
    const cls = (tag.match(/class="([^"]*)"/) || [])[1] || '';
    const id = (tag.match(/id="([^"]*)"/) || [])[1] || '';
    const hitCls = cls.split(/\s+/).filter(Boolean).some(c => globalHandles.has('.' + c));
    const hitData = attrs.filter(a => a.startsWith('data-')).some(a => globalHandles.has('[' + a + ']'));
    const hitId = !!id && globalHandles.has('#' + id);
    if (hitCls || hitData || hitId) continue;
    deadButtons.push(`${path.relative(ROOT, f)} :: ${tag.replace(/\s+/g, ' ').slice(0, 140)}`);
  }
}
for (const d of deadButtons) warns.push('无钩子按钮 ' + d);

for (const w of warns) console.log('WARN ' + w);
for (const e of errors) console.log('FAIL ' + e);
console.log(`\n结果：FAIL ${errors.length} / WARN ${warns.length}`);
process.exit(errors.length ? 1 : 0);
