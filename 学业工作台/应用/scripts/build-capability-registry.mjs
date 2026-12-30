import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const contract = JSON.parse(read('contracts/module-contract.json'));
const workbench = JSON.parse(read('config/workbench.json'));

const indexSrc = read('src/view-registry.js');
const modules = [...indexSrc.matchAll(/\{ id: '([^']+)', title: '([^']+)', route: '([^']+)', kind: '([^']+)', styleSlot: '([^']+)', version: '([^']+)'/g)]
  .map((m) => ({ id: m[1], title: m[2], route: m[3], kind: m[4], styleSlot: m[5], version: m[6] }));

const dataSrc = read('src/data.js');
const dataStart = dataSrc.indexOf('const DATA = ');
const dataEnd = dataSrc.lastIndexOf('};');
const DATA = JSON.parse(dataSrc.slice(dataStart + 'const DATA = '.length, dataEnd + 1));
const tools = DATA.tools.tools.map((t) => ({ id: t.id, title: t.title, group: t.group, route: t.route, buttons: t.buttons || 0, tables: t.tables || 0, folds: t.folds || 0 }));

const todaySrc = read('src/modules/today.js');
const skins = (todaySrc.match(/SKINS\s*=\s*\[([^\]]+)\]/) || [, ''])[1].split(',').map((s) => s.trim().replace(/['"]/g, '')).filter(Boolean);

const styles = fs.readdirSync(path.join(root, 'styles')).filter((f) => f.endsWith('.css')).sort();

const skillList = JSON.parse(read('config/skills.json')).skills;
const workflowList = JSON.parse(read('config/workflows.json')).workflows;

const projectSkillRoot = path.resolve(root, '../../本地AGENTS/.skills');
const projectSkills = fs.existsSync(projectSkillRoot)
  ? fs.readdirSync(projectSkillRoot)
    .filter(name => fs.existsSync(path.join(projectSkillRoot, name, 'SKILL.md')))
    .sort()
    .map(name => {
      const text = fs.readFileSync(path.join(projectSkillRoot, name, 'SKILL.md'), 'utf8');
      const fm = (text.match(/^---\n([\s\S]*?)\n---/) || [, ''])[1];
      const pick = (key) => (fm.match(new RegExp('^' + key + ':\\s*(.+)$', 'm')) || [, ''])[1].trim();
      const desc = pick('description');
      return { id: name, name: pick('name') || name, description: desc.length > 120 ? desc.slice(0, 120) + '…' : desc };
    })
  : [];

const shared = [
  { id: 'settings', call: 'window.WBSettings.set({ railIcon, rightRail, theme, ... })', use: '侧栏密度、右栏、主题；任何视图都可调用，自动写 localStorage 并广播' },
  { id: 'route', call: 'location.hash = "#board" / "#knowledge" / "#toolbox"', use: '模块间跳转只走路由，不互相 import' },
  { id: 'mount', call: '模块 manifest 声明 { id, route, kind, styleSlot }，由 router 挂载 mount(host, ctx)', use: '新模块只需注册清单并实现 mount/unmount，即可被任意入口复用' },
  { id: 'fold', call: '标题点击 → .is-folded + localStorage["wb-fold-titles"]', use: '所有卡片通用折叠，无需各自实现' },
  { id: 'skin', call: '块级 data-skin + localStorage["wb-dash-skin"]', use: '每块面板自选皮肤，新增皮肤只改 SKINS 与 increments.css' },
  { id: 'tool', call: 'toolbox://tool/<id> → #toolbox 内嵌 iframe', use: `${tools.length} 个工具统一入口，不在各页复制实现` },
  { id: 'cursor', call: '#cursorFx 画布，localStorage["wb-cursor-fx"]="0" 关闭', use: '全局光标特效，视图无需关心' },
  { id: 'esc', call: 'ctx.helpers.esc(text)', use: '所有模块统一转义，禁止手拼 innerHTML 未转义' }
];

const zones = contract.modules.filter((m) => m.kind === 'zone');
const frame = contract.modules.filter((m) => m.kind === 'frame');

const quarantine = JSON.parse(read('../content/quarantine/quiz/summary.json'));
const content = {
  boards: DATA.boards.total,
  sections: DATA.sections.total,
  cards: DATA.cards.length,
  quiz: DATA.quiz.count,
  quizQuarantined: (quarantine.quiz && quarantine.quiz.questions) || 0,
  tables: DATA.tables.total,
  elements: (DATA.periodic.elements || []).length,
  methods: (DATA.methods.methods || []).length,
  logicPanels: (DATA.logicMethods.panels || []).length
};

const registry = {
  schema: 'workbench/capability-registry/v1',
  generated: workbench.product.updated || '',
  version: read('VERSION').trim(),
  counts: {
    modules: modules.length,
    zones: zones.length,
    tools: tools.length,
    toolButtons: tools.reduce((n, t) => n + t.buttons, 0),
    toolTables: tools.reduce((n, t) => n + t.tables, 0),
    styles: styles.length,
    skins: skins.length,
    sharedApis: shared.length,
    skills: skillList.length,
    projectSkills: projectSkills.length,
    workflows: workflowList.length
  },
  content,
  modules,
  zones: zones.map((z) => ({ id: z.id, name: z.name, role: z.role || '', entry: z.entry || '', acceptance: z.acceptance || [] })),
  frame: frame.map((f) => ({ id: f.id, name: f.name, entry: f.entry || '' })),
  tools,
  skins,
  styles,
  shared,
  skills: skillList.map((s) => ({ id: s.id, name: s.name, kind: s.kind, accept: s.accept })),
  projectSkills,
  workflows: workflowList.map((w) => ({ id: w.id, name: w.name, steps: w.steps.map((s) => s.skill) }))
};

fs.writeFileSync(path.join(root, 'config/capabilities.json'), JSON.stringify(registry, null, 2) + '\n', 'utf8');

const line = (cells) => '| ' + cells.join(' | ') + ' |';
const md = [];
md.push('# 能力清单（由脚本生成，勿手改）', '');
md.push(`生成日期 ${registry.generated} · 版本 ${registry.version}`, '');
md.push('## 总数', '');
md.push(line(['类别', '数量']), line(['---', '---']));
md.push(line(['视图模块', registry.counts.modules]));
md.push(line(['区域（知识库／建设区／子台）', registry.counts.zones]));
md.push(line(['工具', registry.counts.tools]));
md.push(line(['工具内按钮', registry.counts.toolButtons]));
md.push(line(['工具内表格', registry.counts.toolTables]));
md.push(line(['样式表', registry.counts.styles]));
md.push(line(['面板皮肤', registry.counts.skins]));
md.push(line(['共享能力', registry.counts.sharedApis]));
md.push(line(['技能（skill）', registry.counts.skills]));
md.push(line(['项目技能', registry.counts.projectSkills]));
md.push(line(['工作流', registry.counts.workflows]));
md.push('', '## 内容资产', '');
md.push(line(['资产', '数量']), line(['---', '---']));
md.push(line(['板块', String(registry.content.boards)]));
md.push(line(['小节', String(registry.content.sections)]));
md.push(line(['知识卡', String(registry.content.cards)]));
md.push(line(['题目（真实题库）', String(registry.content.quiz)]));
md.push(line(['隔离题（只作参考）', String(registry.content.quizQuarantined)]));
md.push(line(['表格', String(registry.content.tables)]));
md.push(line(['元素', String(registry.content.elements)]));
md.push(line(['方法条目', String(registry.content.methods)]));
md.push(line(['逻辑面板', String(registry.content.logicPanels)]));
md.push('', '## 视图模块', '');
md.push(line(['id', '名称', '路由', '槽位', '版本']), line(['---', '---', '---', '---', '---']));
modules.forEach((m) => md.push(line([m.id, m.title, m.route, m.styleSlot, m.version])));
md.push('', '## 区域', '');
md.push(line(['id', '名称', '职责', '入口']), line(['---', '---', '---', '---']));
registry.zones.forEach((z) => md.push(line([z.id, z.name, z.role, z.entry])));
md.push('', '## 工具', '');
md.push(line(['id', '名称', '分组', '按钮', '表格', '路由']), line(['---', '---', '---', '---', '---', '---']));
tools.forEach((t) => md.push(line([t.id, t.title, t.group, String(t.buttons), String(t.tables), t.route])));
md.push('', '## 共享能力与调用方式', '');
md.push(line(['能力', '调用', '用途']), line(['---', '---', '---']));
shared.forEach((s) => md.push(line([s.id, s.call, s.use])));
md.push('', '## 技能与工作流', '');
md.push(line(['技能', '名称', '类型', '验收']), line(['---', '---', '---', '---']));
registry.skills.forEach((s) => md.push(line([s.id, s.name, s.kind, s.accept])));
md.push('', line(['工作流', '名称', '步骤']), line(['---', '---', '---']));
registry.workflows.forEach((w) => md.push(line([w.id, w.name, w.steps.join(' → ')])));
md.push('', '## 项目技能', '');
md.push(line(['技能', '说明']), line(['---', '---']));
registry.projectSkills.forEach((s) => md.push(line([s.id, s.description])));
md.push('', '运行：`node scripts/run-workflow.mjs <id>`；预演加 `--dry-run`；反馈报告 `--report`；记录落 `工作台账/工作流运行.jsonl`。');
md.push('');md.push('', '## 新增模块的复用规则', '');
md.push('1. 在 `src/modules/<id>.js` 实现 `mount/unmount`，manifest 写 `{ id, route, kind, styleSlot }`，不直接操作其他模块 DOM。');
md.push('2. 在 `contracts/module-contract.json` 登记视图（由 `build-architecture.mjs` 生成 `src/view-registry.js`），路由即生效；页面不写专属 CSS，优先复用现有样式槽与皮肤。');
md.push('3. 需要工具能力时跳 `toolbox://tool/<id>`，不复制实现；需要状态时调 `WBSettings`。');
md.push('4. 数据只进 `data/` 或模块 `data` 字段，禁止在视图里写死文案与颜色。');
md.push('');

fs.writeFileSync(path.join(root, 'docs/能力清单.md'), md.join('\n'), 'utf8');
console.log(`modules=${registry.counts.modules} zones=${registry.counts.zones} tools=${registry.counts.tools} buttons=${registry.counts.toolButtons} styles=${registry.counts.styles} skins=${registry.counts.skins}`);
