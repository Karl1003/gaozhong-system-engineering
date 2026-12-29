#!/usr/bin/env node
// 验收脚本：巧传成范 · 工具工作台 布局 v3.1（深化版）
// 用法：node accept.mjs   （静态检查；运行态检查见 README 的 Playwright 记录）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (e ? '  ← ' + e : '')); } };

const tools = JSON.parse(fs.readFileSync(path.join(here, 'tools.json'), 'utf8'));
const html = fs.readFileSync(path.join(here, '工具工作台.html'), 'utf8');
const tpl = fs.readFileSync(path.join(here, 'page.template.html'), 'utf8');

console.log('== 1 数据 ==');
ok(tools.total === 21 && tools.tools.length === 21, '21 个工具', tools.tools.length);
ok(tools.groups.length === 7 && tools.groups.reduce((a, g) => a + g.count, 0) === 21, '7 组，计数合计 21', JSON.stringify(tools.groups.map((g) => g.count)));
ok(tools.tools.every((t) => t.desc && t.desc.length >= 6), '每个工具都有一句话说明（≥6 字）', tools.tools.filter((t) => !t.desc || t.desc.length < 6).map((t) => t.id).join(','));
ok(['todo', 'pomodoro', 'formula', 'graph', 'words', 'calc'].every((id) => tools.tools.some((t) => t.id === id)), '默认常用 6 个 id 都在工具表里');
ok(tools.tools.filter((t) => t.embed).length === 5 && tools.tools.filter((t) => t.embed).every((t) => /^zones\/lab\//.test(t.embed)), '5 个实验室工具有 zones/lab/ 嵌入路径', tools.tools.filter((t) => t.embed).map((t) => t.embed).join(','));

console.log('== 2 页面结构 ==');
ok(!html.includes('__TOOLS_JSON__') && html.includes('id="toolsData"'), '内联数据已注入（离线单文件可双击打开）');
ok(!html.includes('__LAB_BASE__') && /LAB_BASE = '\.\.\/\.\.\/\.\.\/\.\.\/\.\.\/\.\.\/应用\/zones\/lab\/'/.test(html), 'LAB_BASE 已注入为 6 级相对路径（无占位残留）');
ok(!/https?:\/\//.test(html.replace(/<!--[\s\S]*?-->/g, '')), '无 http(s) 外链（离线）');
ok(/id="fav"/.test(html) && /id="list"/.test(html) && /id="chips"/.test(html) && /id="q"/.test(html), '常用 / 全部工具 / 筛选 / 搜索 四件在位');
ok(html.includes('DEFAULT_FAV') && /favs\.length >= 6/.test(html), '常用默认 6 个 + 上限 6 守卫');
ok(html.includes('data-pin=') && html.includes('toggleFav'), '钉住 / 取消钉住（data-pin + toggleFav）');
ok(html.includes('window.__toolbox'), '暴露只读验收句柄 window.__toolbox');
ok(html.includes('sz:open-tool'), '打开工具发事件 sz:open-tool（交宿主 openTool）');
ok(/location\.href = LAB_BASE \+ t\.embed/.test(html), '实验室工具按 LAB_BASE 跳转 zones/lab 页面');

console.log('== 3 搜索与可达 ==');
ok(html.includes('var ALIAS') && /ALIAS\[t\.id\]/.test(html), '别名表 ALIAS 并入搜索');
ok(/e\.key === 'Enter'/.test(html) && /e\.key === 'Escape'/.test(html) && /e\.key === 'ArrowDown'/.test(html), '键盘：Enter 打开第一条 / Esc 清空 / ↓ 进列表');
ok(html.includes('data-try=') && /\[data-try\]/.test(html), '空态给可点关键词 chip（data-try）');
ok(/aria-live="polite"/.test(html) && /id="allCount"/.test(html), '结果数 aria-live 播报（#allCount / #srLive）');
ok(/grid-template-columns:36px minmax\(0,1\.1fr\) minmax\(0,1\.6fr\) auto auto auto/.test(html), '列表行 6 列（图标/标题/说明/分组/钉/打开 不换行）');
ok(/\.tile \.head\{display:flex/.test(html), '卡片头行：图标 + 标题并排（首屏更短）');

console.log('== 4 可点击与对比 ==');
ok(/--tap:44px/.test(html) && /min-height:var\(--tap\)/.test(html), '触控目标 ≥44px（--tap:44px）');
ok(/\.pin\{[^}]*width:var\(--tap\);height:var\(--tap\)/.test(html), '钉住按钮也是 44px 触控目标');
ok(/:focus-visible/.test(html), '键盘焦点可见（:focus-visible）');
ok(/--ink:#15212c/.test(html) && /--muted:#526375/.test(html) && /--card:#ffffff/.test(html), '浅色底 + 深字（ink #15212c / muted #526375 / card #fff）');
ok(/prefers-reduced-motion/.test(html), '尊重 prefers-reduced-motion');
ok(/@media \(max-width:980px\)/.test(html) && /@media \(max-width:480px\)/.test(html) && /@media \(max-width:760px\)/.test(html), '响应式断点 980 / 760 / 480');
ok(html.indexOf('@media (max-width:480px)') > html.indexOf('.tile p{'), '480 断点块排在基础规则之后（否则被后置基础规则覆盖）');

console.log('== 5 模板一致 ==');
ok(/ICON_BY_ID/.test(html) && (html.match(/ICON_BY_ID/g) || []).length >= 2, '工具图标按 id 区分（ICON_BY_ID）');
ok(tpl.includes('__TOOLS_JSON__') && tpl.includes('__LAB_BASE__') && html.includes('"total":21'), '模板 → 产物一致（build.mjs 可复现）');
ok(html.includes('布局 v3.1'), '标题标明布局 v3.1');

console.log('\n结果：' + pass + ' 通过，' + fail + ' 失败');
process.exit(fail ? 1 : 0);
