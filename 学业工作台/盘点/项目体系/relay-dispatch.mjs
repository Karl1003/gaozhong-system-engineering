import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const BASE = path.dirname(fileURLToPath(import.meta.url));
const CHECK_ONLY = process.argv.includes('--check');
const TABLE_PATH = path.join(BASE, '项目总表.json');
const STATE_DIR = path.join(BASE, '状态');
const ENTRY_DIR = path.join(BASE, '接力入口');
const PROMPT_DIR = path.join(BASE, '开工提示词');
const CARD_DIR = path.join(BASE, '立项卡');
const RECEIPT_DIR = path.join(BASE, '回执');
const DISPATCH_DIR = path.join(BASE, '调度');
const DESK_DIR = path.join(BASE, '入口');
const STATUSES = new Set(['待启动', '进行中', '待验收', '打回', '阻塞', '待命', '已完成']);
const ELEMENT_STATUSES = new Set(['待启动', '进行中', '待验收', '已完成', '阻塞', '不做', '待命']);
const PRIORITIES = new Set(['P0', 'P1', 'P2', '待定']);
const LEVELS = new Set(['L0', 'L1', 'L2', 'L3']);
const WAVES = new Set(['W0', 'W1', 'W2', 'W3']);
const WINDOW_POLICIES = new Set(['resident', 'on-demand', 'ephemeral']);
const POLICY_LABELS = { resident: '常驻大窗', 'on-demand': '按需窗', ephemeral: '临时小窗' };
const KINDS = new Set(['assembly', 'program-lead', 'project', 'verification']);
const SCHEMA = 'shouzhong/project-portfolio/v2';
const STATE_SCHEMA = 'shouzhong/project-state/v2';

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeIfChanged(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  if (fs.existsSync(filePath)) {
    const old = fs.readFileSync(filePath, 'utf8');
    if (old === content) return;
  }
  fs.writeFileSync(filePath, content, 'utf8');
}

const errors = [];
const table = readJson(TABLE_PATH);
const conversations = Array.isArray(table.conversations) ? table.conversations : [];
const projects = Array.isArray(table.projects) ? table.projects : [];
const convById = new Map();
const projectById = new Map();

if (table.schema !== SCHEMA) errors.push(`项目总表 schema 必须为 ${SCHEMA}`);
if (!table.rootId) errors.push('缺 rootId');
if (!table.triggerWord) errors.push('缺 triggerWord');
if (!table.waves || typeof table.waves !== 'object') errors.push('缺 waves 说明');
else {
  for (const key of WAVES) {
    if (!table.waves[key]) errors.push(`waves 缺批次说明：${key}`);
  }
}
if (!table.standards || typeof table.standards !== 'object') errors.push('缺 standards（每项目 Skill / 工作流 / 自动化 / 自进化 / 开源借鉴标准）');
else {
  for (const key of ['version', 'naming', 'descriptionRule', 'requiredSections', 'skillDraftDir', 'skillPromoteDir', 'skillRegistry', 'skillValidateCommand', 'openSourceReference', 'openSourceRule', 'selfEvolutionFeedbackFields', 'maturityRule']) {
    const value = table.standards[key];
    if (!value || (Array.isArray(value) && value.length === 0)) errors.push(`standards 缺字段：${key}`);
  }
}

const policy = table.conversationPolicy;
if (!policy || typeof policy !== 'object') {
  errors.push('缺 conversationPolicy（开窗章法与子智能体规约）');
} else {
  for (const key of ['version', 'maxResidentWindows', 'residentConversations', 'onDemandConversations', 'rules', 'userSteps', 'subagents']) {
    const value = policy[key];
    if (!value || (Array.isArray(value) && value.length === 0)) errors.push(`conversationPolicy 缺字段：${key}`);
  }
  if (!policy.subagents || !Array.isArray(policy.subagents.rules) || policy.subagents.rules.length === 0) errors.push('conversationPolicy.subagents.rules 必须非空');
  if (!policy.subagents || !policy.subagents.template) errors.push('conversationPolicy.subagents 缺 template');
  if (policy.maxResidentWindows && !Number.isInteger(policy.maxResidentWindows)) errors.push('conversationPolicy.maxResidentWindows 必须为整数');
  if (typeof policy.rules !== 'object') errors.push('conversationPolicy.rules 必须为对象');
}

for (const c of conversations) {
  if (!c.id || convById.has(c.id)) errors.push(`对话 id 缺失或重复：${c.id}`);
  if (!KINDS.has(c.kind)) errors.push(`对话类型非法：${c.id} / ${c.kind}`);
  if (!WAVES.has(c.launchWave)) errors.push(`对话开启批次非法：${c.id} / ${c.launchWave}`);
  if (!WINDOW_POLICIES.has(c.windowPolicy)) errors.push(`对话 windowPolicy 非法：${c.id} / ${c.windowPolicy || '缺失'}`);
  if (!c.name || !c.role) errors.push(`对话缺 name 或 role：${c.id}`);
  convById.set(c.id, c);
}

if (policy && Array.isArray(policy.residentConversations)) {
  const actualResidents = conversations.filter((c) => c.windowPolicy === 'resident');
  if (typeof policy.maxResidentWindows === 'number' && actualResidents.length > policy.maxResidentWindows) {
    errors.push(`常驻窗数量超过上限：${actualResidents.length} > ${policy.maxResidentWindows}`);
  }
  for (const id of policy.residentConversations) {
    const c = convById.get(id);
    if (!c) errors.push(`conversationPolicy.residentConversations 引用不存在的对话：${id}`);
    else if (c.windowPolicy !== 'resident') errors.push(`常驻窗清单与 windowPolicy 不一致：${id}`);
  }
  for (const c of actualResidents) {
    if (!policy.residentConversations.includes(c.id)) errors.push(`windowPolicy=resident 未列入常驻窗清单：${c.id}`);
  }
  if (actualResidents.length !== policy.residentConversations.length) {
    errors.push(`常驻窗实际数量 ${actualResidents.length} 与清单 ${policy.residentConversations.length} 不一致`);
  }
  for (const id of policy.onDemandConversations || []) {
    const c = convById.get(id);
    if (!c) errors.push(`conversationPolicy.onDemandConversations 引用不存在的对话：${id}`);
    else if (c.windowPolicy !== 'on-demand') errors.push(`按需窗清单与 windowPolicy 不一致：${id}`);
  }
}

for (const p of projects) {
  if (!p.id || projectById.has(p.id)) errors.push(`项目 id 缺失或重复：${p.id}`);
  projectById.set(p.id, p);
}

for (const p of projects) {
  if (!LEVELS.has(p.level)) errors.push(`项目层级非法：${p.id} / ${p.level}`);
  if (!STATUSES.has(p.status)) errors.push(`项目初始状态非法：${p.id} / ${p.status}`);
  if (!PRIORITIES.has(p.priority)) errors.push(`项目优先级非法：${p.id} / ${p.priority}`);
  if (!p.name || !p.purpose) errors.push(`项目缺 name 或 purpose：${p.id}`);
  for (const field of ['scope', 'outOfScope', 'inputs', 'outputs', 'acceptance']) {
    if (!Array.isArray(p[field]) || p[field].length === 0) errors.push(`项目 ${p.id} 的 ${field} 必须是非空数组`);
  }
  if (!p.nextAction) errors.push(`项目缺 nextAction：${p.id}`);
  if (!Array.isArray(p.elements) || p.elements.length === 0) {
    errors.push(`项目 ${p.id} 的 elements 必须是非空数组`);
  } else {
    const elementIds = new Set();
    for (const e of p.elements) {
      if (!e.id || !String(e.id).startsWith(`${p.id}-E`)) errors.push(`元素编号必须以 ${p.id}-E 开头：${e.id || '未命名'}`);
      if (elementIds.has(e.id)) errors.push(`元素编号重复：${p.id} / ${e.id}`);
      if (!e.name || !e.acceptance) errors.push(`元素缺 name 或 acceptance：${p.id} / ${e.id || '未命名'}`);
      elementIds.add(e.id);
    }
  }
  if (p.ownerConversation !== null) {
    if (!convById.has(p.ownerConversation)) errors.push(`项目 ${p.id} 的 ownerConversation 不存在：${p.ownerConversation}`);
  } else if (p.status !== '待命') {
    errors.push(`未绑定对话的项目 ${p.id} 状态必须为 待命`);
  }
  if (p.id === table.rootId) {
    if (p.parentId !== null) errors.push('根项目 parentId 必须为 null');
    if (p.level !== 'L0') errors.push('根项目 level 必须为 L0');
    const owner = convById.get(p.ownerConversation);
    if (owner && owner.kind !== 'assembly') errors.push(`根项目必须由 assembly 对话负责：${p.id}`);
  } else {
    if (p.parentId === null || !projectById.has(p.parentId)) {
      errors.push(`项目 ${p.id} 的 parentId 不存在：${p.parentId}`);
    } else {
      const parent = projectById.get(p.parentId);
      const expectedParentLevel = p.level === 'L1' ? 'L0' : p.level === 'L2' ? 'L1' : p.level === 'L3' ? 'L2' : '';
      if (!expectedParentLevel || parent.level !== expectedParentLevel) {
        errors.push(`项目 ${p.id} 层级关系不合法：${p.level} 不能挂在 ${parent.level} 下`);
      }
    }
    if (p.level === 'L1') {
      const owner = convById.get(p.ownerConversation);
      if (owner && owner.kind !== 'program-lead' && owner.kind !== 'assembly') errors.push(`L1 大项目必须由 program-lead 或 assembly（总装兼管）对话负责：${p.id}`);
    }
  }
  for (const dep of Array.isArray(p.dependsOn) ? p.dependsOn : []) {
    if (dep === p.id) errors.push(`项目 ${p.id} 不能依赖自己`);
    if (!projectById.has(dep)) errors.push(`项目 ${p.id} 的依赖不存在：${dep}`);
  }
  if (!Array.isArray(p.dependsOn)) errors.push(`项目 ${p.id} 的 dependsOn 必须是数组`);
}

const visiting = new Set();
const visited = new Set();
function visit(id) {
  if (visiting.has(id)) {
    errors.push(`项目树存在循环：${id}`);
    return;
  }
  if (visited.has(id)) return;
  visiting.add(id);
  const p = projectById.get(id);
  if (p && p.parentId && projectById.has(p.parentId)) visit(p.parentId);
  visiting.delete(id);
  visited.add(id);
}
for (const p of projects) visit(p.id);
if (!projectById.has(table.rootId)) errors.push(`rootId 不存在：${table.rootId}`);

function childrenOf(id) {
  return projects.filter((p) => p.parentId === id);
}

for (const p of projects) {
  const children = childrenOf(p.id);
  const owner = convById.get(p.ownerConversation);
  if (children.length > 0 && p.level !== 'L0' && owner && owner.kind === 'project') {
    errors.push(`带子项目的 ${p.id} 必须由 program-lead 对话统筹：${p.ownerConversation}`);
  }
}

const stateByProject = new Map();
let loadedStateFiles = 0;
if (fs.existsSync(STATE_DIR)) {
  for (const file of fs.readdirSync(STATE_DIR).filter((f) => f.endsWith('.json'))) {
    const full = path.join(STATE_DIR, file);
    try {
      const s = readJson(full);
      loadedStateFiles += 1;
      if (s.schema !== STATE_SCHEMA) errors.push(`状态文件 schema 必须为 ${STATE_SCHEMA}：${file}`);
      if (!s.projectId || !projectById.has(s.projectId)) {
        errors.push(`状态文件 projectId 非法：${file}`);
        continue;
      }
      if (stateByProject.has(s.projectId)) errors.push(`状态文件重复：${s.projectId}`);
      if (!STATUSES.has(s.status)) errors.push(`状态文件 status 非法：${file} / ${s.status}`);
      if (!s.nextAction) errors.push(`状态文件缺 nextAction：${file}`);
      if (!Array.isArray(s.workItems)) errors.push(`状态文件 workItems 必须为数组：${file}`);
      else {
        const ids = new Set();
        for (const w of s.workItems) {
          if (!w.id || !w.name || !w.acceptance) errors.push(`元素工作项缺 id/name/acceptance：${file} / ${w.id || '未命名'}`);
          if (!String(w.id || '').startsWith(`${s.projectId}-E`) && !String(w.id || '').startsWith(`${s.projectId}-W`)) {
            errors.push(`元素工作项编号必须以 ${s.projectId}-E 或 -W 开头：${w.id}`);
          }
          if (ids.has(w.id)) errors.push(`元素工作项编号重复：${file} / ${w.id}`);
          ids.add(w.id);
          if (w.status !== undefined && !ELEMENT_STATUSES.has(w.status)) errors.push(`元素工作项状态非法：${file} / ${w.id} / ${w.status}`);
        }
      }
      if (s.status === '已完成' && !s.lastReceipt) errors.push(`状态文件标记已完成但缺 lastReceipt：${file}`);
      stateByProject.set(s.projectId, s);
    } catch (error) {
      errors.push(`状态文件无法解析：${file} / ${error.message}`);
    }
  }
}
for (const p of projects) {
  if (!stateByProject.has(p.id) && CHECK_ONLY) errors.push(`缺少状态文件：${p.id}`);
  const s = stateByProject.get(p.id);
  if (s && s.projectId === p.id) {
    if (!Array.isArray(s.focus) || s.focus.length === 0) {
      if (childrenOf(p.id).length > 0) errors.push(`统筹项目状态缺 focus：${p.id}`);
    } else {
      const childIds = new Set(childrenOf(p.id).map((x) => x.id));
      for (const f of s.focus) if (!childIds.has(f)) errors.push(`项目 ${p.id} 的 focus 不是其直接子项目：${f}`);
    }
    for (const b of Array.isArray(s.blockedBy) ? s.blockedBy : []) {
      if (!projectById.has(b)) errors.push(`项目 ${p.id} 的 blockedBy 不存在：${b}`);
    }
  }
}

if (errors.length > 0) {
  console.error(`项目体系校验 FAIL：${errors.length} 个问题`);
  for (const e of errors) console.error(`- ${e}`);
  process.exit(1);
}

function defaultState(p) {
  return {
    schema: STATE_SCHEMA,
    projectId: p.id,
    status: p.status,
    updatedAt: table.date,
    updatedBy: 'init',
    nextAction: p.nextAction,
    blockedBy: [],
    focus: Array.isArray(p.focus) ? p.focus : [],
    lastReceipt: null,
    workItems: (p.elements || []).map((e) => ({ id: e.id, name: e.name, acceptance: e.acceptance, status: '待启动' })),
    notes: '',
  };
}

function stateOf(p) {
  return stateByProject.get(p.id) || defaultState(p);
}

function directiveFor(p) {
  const file = path.join(DISPATCH_DIR, `${p.id}.md`);
  if (!fs.existsSync(file)) return '';
  return fs.readFileSync(file, 'utf8').trim();
}

if (!CHECK_ONLY) {
  fs.mkdirSync(STATE_DIR, { recursive: true });
  for (const p of projects) {
    if (stateByProject.has(p.id)) continue;
    const s = defaultState(p);
    writeIfChanged(path.join(STATE_DIR, `${p.id}.json`), `${JSON.stringify(s, null, 2)}\n`);
    stateByProject.set(p.id, s);
  }
  fs.mkdirSync(ENTRY_DIR, { recursive: true });
  fs.mkdirSync(PROMPT_DIR, { recursive: true });
  fs.mkdirSync(CARD_DIR, { recursive: true });
  fs.mkdirSync(RECEIPT_DIR, { recursive: true });
  fs.mkdirSync(DISPATCH_DIR, { recursive: true });
  fs.mkdirSync(DESK_DIR, { recursive: true });
}

function list(items, empty = '无') {
  if (!items || items.length === 0) return [empty];
  return items.map((x) => `- ${x}`);
}

function numbered(items) {
  return items.map((x, i) => `${i + 1}. ${x}`);
}

function windowLabel(policyName) {
  return POLICY_LABELS[policyName] || policyName || '未设置';
}

function hasDispatch(p) {
  return fs.existsSync(path.join(DISPATCH_DIR, `${p.id}.md`));
}

function isGateOpen(p, conversation) {
  if (conversation.windowPolicy === 'resident') return true;
  if (hasDispatch(p)) return true;
  return ['进行中', '待验收', '打回'].includes(stateOf(p).status);
}

function gateText(p, conversation) {
  if (conversation.windowPolicy === 'resident') return '常驻大窗：按入口执行';
  return isGateOpen(p, conversation) ? '满足（有调度或项目已在进行/验收中）' : '未满足（无调度且未在进行）→ 只回「无调度，待命」';
}

function subagentBrief() {
  const sub = table.conversationPolicy.subagents;
  return [
    `- **什么时候开**：能拆出 ${sub.minParallelTasks} 个及以上只读/独立子任务（多份回执、多张项目卡、接口核对、验收复跑、资料检索）时，开工先开子智能体并行（同一时间最多 ${sub.maxConcurrent} 个）。`,
    `- **任务书**：写清目标、只读输入路径、可写目录、期望产物、验收判据、回报格式；模板见 \`${sub.template}\`。`,
    `- **写权**：子智能体只读项目文件，或只写草案到 \`${sub.draftDir}\`；不得改 \`项目总表.json\`、正式状态、产品目录、法、content、D 盘数据。`,
    '- **主对话责任**：保留任务书、合并、终判与验收；子智能体结果复核后才能写正式状态与回执。',
    '- **一次派出、多轮续跑**：子智能体交付一次不等于任务结束。主对话读完产物后，若未达验收，必须继续派活：平台支持同一 agent id 就用 send_message／继续对话续跑；不支持才带 `HANDOFF.md` 新开继任子智能体，不重复新开平行实例。',
    '- **每轮必写 `HANDOFF.md`**：放在子智能体自己的可写目录，写清「状态：完成／待续｜本轮完成｜产物路径｜未完成与下一步｜下一句续跑提示词」；主对话每次接力先扫 `回执/<项目号>/subagents/` 的 `HANDOFF.md` 与 `_子智能体台账.md`。',
    '- **台账**：主对话维护 `回执/<项目号>/subagents/_子智能体台账.md`，记录子智能体名、平台／agent id（有则写）、任务、状态（进行中／待续／已完成／阻塞）、最新产物、下一句续跑提示词；同一任务只允许 1 个活跃实例，总并发不超过 4。',
    '- **平台回退**：没有子智能体能力时用角色模拟按同样任务书执行，并在回执写「子智能体：角色模拟」；不得省略拆解与验收。',
    '- **续跑协议全文**：`模板/子智能体续跑协议.md`。'
  ];
}

function waveOf(p) {
  const owner = convById.get(p.ownerConversation);
  return owner ? owner.launchWave : '—';
}

function waveLabel(wave) {
  return table.waves?.[wave]?.name || wave;
}

function pathNames(p) {
  const names = [];
  let cur = p;
  let guard = 0;
  while (cur && guard < 10) {
    names.unshift(`${cur.id} ${cur.name}`);
    cur = cur.parentId ? projectById.get(cur.parentId) : null;
    guard += 1;
  }
  return names.join(' → ');
}

function dependencyText(p) {
  if (!p.dependsOn || p.dependsOn.length === 0) return '无';
  return p.dependsOn.map((id) => {
    const d = projectById.get(id);
    return `${id} ${d ? d.name : ''}（${stateOf(d).status}）`;
  }).join('；');
}

function workItemStatus(p, elementId) {
  const s = stateOf(p);
  const found = (s.workItems || []).find((w) => w.id === elementId);
  return found ? (found.status || '待启动') : '待启动';
}

function standardsBlock() {
  const st = table.standards;
  const lines = [];
  lines.push('## 每项目通用交付标准（Skill / 工作流 / 自动化 / 自进化）');
  lines.push('');
  lines.push(`- **先查已有，能借就借**：${st.openSourceRule}；查到的结果写进 \`sourceRefs\`（仓库/URL、版本/日期、许可、借用模块、改造边界）。`);
  lines.push('- **不空手结项**：每个项目至少留下 1 项可复用资产（Skill / 工作流 / 自动化 / 清单）；若只复用现有资产，登记复用 `<skill-name>` 与版本，写清为什么不需要新增。');
  lines.push(`- **Skill 命名**：${st.naming}。`);
  lines.push(`- **Skill 描述与元信息**：${st.descriptionRule}；SKILL.md 必含：${st.requiredSections.join(' / ')}；模板见 \`模板/SKILL模板.md\` 与 \`模板/工作流模板.md\`。`);
  lines.push(`- **落盘与登记**：项目草案写 \`${st.skillDraftDir}\`；验收通过后由有写权者合入 \`${st.skillPromoteDir}\`，登记 \`${st.skillRegistry}\`，跑 \`${st.skillValidateCommand}\`；未验收不得冒充正式 Skill。`);
  lines.push('- **工作流与自动化**：写清「输入→步骤→输出→机检命令→人工闸门」；能写成脚本/命令/触发器的检查不写成文字要求；属于工作台可执行能力的，按 `workflow-automation` 登记 `config/skills.json` 与 `config/workflows.json`。');
  lines.push(`- **数据反馈与自进化**：每次执行回传 \`${st.selfEvolutionFeedbackFields.join(' / ')}\`；${st.maturityRule}；按反馈修订版本并再验收。`);
  return lines.join('\n');
}

function projectCard(p) {
  const s = stateOf(p);
  const parent = p.parentId ? projectById.get(p.parentId) : null;
  const children = childrenOf(p.id);
  const owner = convById.get(p.ownerConversation);
  const lines = [];
  lines.push(`# ${p.id} · ${p.name}`);
  lines.push('');
  lines.push(`> 本立项卡由 \`relay-dispatch.mjs\` 从 \`项目总表.json\` 与 \`状态/${p.id}.json\` 自动生成；不要手改。`);
  lines.push('');
  lines.push('| 字段 | 内容 |');
  lines.push('| --- | --- |');
  lines.push(`| 层级 | ${p.level} |`);
  lines.push(`| 所属路径 | ${pathNames(p)} |`);
  lines.push(`| 直接上级 | ${parent ? `${parent.id} ${parent.name}` : '无（根）'} |`);
  lines.push(`| 项目对话 | ${p.ownerConversation || '未绑定'}（${owner ? owner.name : '—'}） |`);
  lines.push(`| 窗口策略 | ${owner ? `${windowLabel(owner.windowPolicy)}${owner.windowPolicy === 'resident' ? '（开一次持续用）' : owner.windowPolicy === 'on-demand' ? '（按需开窗）' : '（按调度开临时窗）'}` : '—'} |`);
  lines.push(`| 对话批次 | ${owner ? `${owner.launchWave} ${waveLabel(owner.launchWave)}` : '—'} |`);
  lines.push(`| 当前状态 | ${s.status} |`);
  lines.push(`| 优先级 | ${p.priority} |`);
  lines.push(`| 元素数 | ${(p.elements || []).length} |`);
  lines.push(`| 来源 / 旧编号 | ${(p.legacyRef || []).join('；') || '无'} |`);
  lines.push(`| 状态文件 | \`状态/${p.id}.json\` |`);
  lines.push('');
  lines.push('## 目的（解决什么用户问题）');
  lines.push('');
  lines.push(p.purpose);
  lines.push('');
  lines.push('## 范围（做什么）');
  lines.push('');
  lines.push(...list(p.scope));
  lines.push('');
  lines.push('## 不做项（边界）');
  lines.push('');
  lines.push(...list(p.outOfScope));
  lines.push('');
  lines.push('## 接口与依赖');
  lines.push('');
  lines.push(`- 依赖：${dependencyText(p)}`);
  lines.push(...list(p.interfaces || [], '- 接口：无'));
  lines.push('');
  lines.push('## 输入');
  lines.push('');
  lines.push(...list(p.inputs));
  lines.push('');
  lines.push('## 输出');
  lines.push('');
  lines.push(...list(p.outputs));
  lines.push('');
  lines.push('## 验收判据');
  lines.push('');
  lines.push(...numbered(p.acceptance));
  lines.push('- 结项必须交付至少 1 项可复用 Skill / 工作流 / 自动化 / 清单，或明确登记复用的现有 Skill 名称与版本；起草、验收、登记与数据反馈字段齐全（详见下一节）。');
  lines.push('');
  lines.push(standardsBlock());
  lines.push('');
  lines.push('## 开工章法与子智能体');
  lines.push('');
  lines.push(`- **唯一指定入口**：新窗口第一次只读 \`接力入口/${p.ownerConversation || '未绑定'}.md\`；以后用户只发「${table.triggerWord}」，不让用户重复粘贴背景。`);
  lines.push(`- **开窗闸门**：${owner ? `${windowLabel(owner.windowPolicy)}；${gateText(p, owner)}` : '未绑定对话'}。临时小窗没有父级调度且未在进行/验收中时，只回「无调度，待命」。`);
  lines.push('- **子智能体默认**：能拆出 2 个及以上只读/独立子任务就先开子智能体并行（最多 4 并发）；子智能体只写 `回执/<项目号>/subagents/` 草案，主对话复核后合并、验收。');
  lines.push(`- **任务书模板**：\`${table.conversationPolicy.subagents.template}\`；平台不支持子智能体时用角色模拟并在回执注明。`);
  lines.push('');
  lines.push('## 元素（小项目内的模块级细节）');
  lines.push('');
  lines.push('| 元素号 | 元素 | 验收判据 | 状态 |');
  lines.push('| --- | --- | --- | --- |');
  for (const e of p.elements || []) lines.push(`| ${e.id} | ${e.name} | ${e.acceptance} | ${workItemStatus(p, e.id)} |`);
  lines.push('');
  lines.push('## 本次下一棒');
  lines.push('');
  lines.push(s.nextAction);
  const directive = directiveFor(p);
  if (directive) {
    lines.push('');
    lines.push('## 父级最新指派（优先执行）');
    lines.push('');
    lines.push(directive);
  }
  if (Array.isArray(s.blockedBy) && s.blockedBy.length > 0) {
    lines.push('');
    lines.push(`**阻塞：** ${s.blockedBy.join('、')}`);
  }
  if (s.lastReceipt) {
    lines.push('');
    lines.push(`**最近回执：** ${s.lastReceipt}`);
  }
  if (children.length > 0) {
    lines.push('');
    lines.push('## 直接子项目');
    lines.push('');
    for (const c of children) {
      const cs = stateOf(c);
      const cw = waveOf(c);
      lines.push(`- ${c.id} ${c.name}：${cs.status} · ${cw}${c.ownerConversation ? `（${c.ownerConversation}）` : '（未绑定）'}`);
    }
    if (Array.isArray(s.focus) && s.focus.length > 0) lines.push(''); 
    if (Array.isArray(s.focus) && s.focus.length > 0) lines.push(`**当前聚焦：** ${s.focus.join('、')}`);
  }
  if (p.notes) {
    lines.push('');
    lines.push('## 备注');
    lines.push('');
    lines.push(p.notes);
  }
  lines.push('');
  return lines.join('\n');
}

function entryFor(conversation) {
  const owned = projects.filter((p) => p.ownerConversation === conversation.id);
  const lines = [];
  lines.push(`# 接力入口 · ${conversation.name}（${conversation.id}）`);
  lines.push('');
  lines.push('> 本文件由 `relay-dispatch.mjs` 根据 `项目总表.json`、`状态/*.json` 与 `调度/*.md` 自动生成，**不要手改**。');
  lines.push(`> 用户只发「${table.triggerWord}」时，按本文件执行；没有下一棒就停，不自行扩项。`);
  lines.push('');
  lines.push(`> **唯一指定入口**：新窗口第一次只读本文件；不要让用户再粘贴第二份背景或任务说明。`);
  lines.push('');
  lines.push(`- 对话类型：${conversation.kind}`);
  lines.push(`- 窗口策略：${windowLabel(conversation.windowPolicy)}（${conversation.windowPolicy === 'resident' ? '开一次持续用' : conversation.windowPolicy === 'on-demand' ? '按需开窗，不常驻' : '有调度才开，做完关窗'}）`);
  lines.push(`- 开启批次：${conversation.launchWave} ${waveLabel(conversation.launchWave)}`);
  lines.push(`- 平台：${conversation.platform || '不限'}`);
  lines.push(`- 角色：${conversation.role}`);
  lines.push(`- 总案：\`${path.join(BASE, '00-项目制与接力总案-20261227.md')}\``);
  lines.push(`- 状态目录：\`${STATE_DIR}\``);
  lines.push('');
  lines.push('## 开工自检（首次读到先做）');
  lines.push('');
  lines.push(`1. 只读本入口，再读自己项目的 \`立项卡/<项目号>.md\` 与 \`状态/<项目号>.json\`；不要先扩展读全库。`);
  lines.push(`2. 先回三行：我是谁 / 当前有没有下一棒 / 是否先开子智能体；再按下面顺序执行。`);
  lines.push('');
  lines.push('## 本次「接力」执行顺序');
  lines.push('');
  lines.push('1. **开窗闸门**：若自己是临时小窗（或按需窗），没有父级 `调度/<项目号>.md` 且状态不是 `进行中 / 待验收 / 打回`：停止，只回「无调度，待命」，不施工。');
  lines.push('2. **子智能体先行（先续跑、再新开）**：先查 `回执/<项目号>/subagents/_子智能体台账.md` 与各 `HANDOFF.md`；有「待续」就先续跑已有子智能体，不重复开新兵。需要新任务且能拆出 2 个及以上只读/独立子任务（读多份回执、多张项目卡、接口核对、验收复跑、资料检索）就开子智能体并行（最多 4 并发）；子智能体只写 `回执/<项目号>/subagents/` 草案，主对话合并、复核、验收。平台不支持就角色模拟并在回执注明。');
  lines.push('3. 状态为 `阻塞` / `待命` / `待验收` / `已完成`：不做新活，只按阻塞或等待处理；`待验收` 等验收线，不自己写验收记录。');
  lines.push('4. 有明确下一棒：只做本入口列出的项目，完成最小可验收一步；不碰别人的项目与状态文件。');
  lines.push(`5. 完成后：更新自己的 \`状态/<项目号>.json\`（status、nextAction、updatedAt、updatedBy、lastReceipt），把回执写进 \`回执/<项目号>/\`，运行 \`node "${path.join(BASE, 'relay-dispatch.mjs')}"\` 刷新本入口。`);
  lines.push('6. 回一句话：完成什么 / 证据在哪 / 下一棒是什么 / 有无阻塞。');
  lines.push(`7. 每个项目结项都必须附「复用与 Skill 交付」：至少 1 项可复用 Skill / 工作流 / 自动化 / 清单，或登记复用现有 Skill 名与版本；先查开源与许可并写 sourceRefs；Skill 草案放 \`${table.standards.skillDraftDir}\`；命名、元信息、验收命令、数据反馈字段按项目卡「每项目通用交付标准」。`);
  lines.push('');
  lines.push('## 子智能体默认动作');
  lines.push('');
  lines.push(...subagentBrief());
  lines.push('');

  if (owned.length === 0 && conversation.kind === 'verification') {
    const pending = projects.filter((p) => stateOf(p).status === '待验收');
    lines.push('## 待验收队列');
    lines.push('');
    if (pending.length === 0) {
      lines.push('当前没有 `待验收` 项目。写「空闲」，不要预跑。');
    } else {
      for (const p of pending) {
        lines.push(`### ${p.id} · ${p.name}`);
        lines.push('');
        lines.push(`- 项目对话：${p.ownerConversation || '无'}`);
        lines.push(`- 项目卡：\`${path.join(CARD_DIR, `${p.id}.md`)}\``);
        lines.push(`- 验收判据：${p.acceptance.join('；')}；结项还须交付或登记至少 1 项可复用 Skill / 工作流 / 自动化（见项目卡「每项目通用交付标准」）`);
        lines.push(`- 验收记录写到：\`${path.join(BASE, '验收记录', `${p.id}.md`)}\``);
        lines.push('');
      }
    }
    lines.push('## 验收服务动作');
    lines.push('');
    lines.push('1. 对每个待验收项目只读复核：读项目卡、状态、回执与证据；不修改产品、内容、法与他人的状态。');
    lines.push('2. 逐条核对验收判据并写 `验收记录/<项目号>.md`：`PASS` / `FAIL` + 逐项证据 + 复跑命令与结果；并核对「每项目通用交付标准」里的复用资产、Skill 元信息与来源许可。');
    lines.push('3. 不代改项目状态；项目对话看到验收记录后自行改状态。需要用户终判的写「待用户裁定」。');
    lines.push('');
  } else {
    for (const p of owned) {
      const s = stateOf(p);
      const status = s.status;
      lines.push(`## ${p.id} · ${p.name}`);
      lines.push('');
      lines.push(`- 所属路径：${pathNames(p)}`);
      lines.push(`- 元素数：${(p.elements || []).length}（明细见项目卡）`);
      if (status === '待命' && !hasDispatch(p)) {
        lines.push(`- 当前状态：${status}（本批次未开窗，或等待父级调度/用户口令）`);
        lines.push('- 本次动作：不要开工。');
        lines.push(`- 开窗闸门：${gateText(p, conversation)}`);
        lines.push(`- 立项卡：\`${path.join(CARD_DIR, `${p.id}.md`)}\``);
        lines.push('');
        continue;
      }
      lines.push(`- 当前状态：${status}`);
      lines.push(`- 窗口策略：${windowLabel(conversation.windowPolicy)}`);
      lines.push(`- 开窗闸门：${gateText(p, conversation)}`);
      lines.push(`- 优先级：${p.priority}`);
      lines.push(`- 目的：${p.purpose}`);
      lines.push(`- 本次下一棒：${s.nextAction}`);
      const directive = directiveFor(p);
      if (directive) {
        lines.push('- 父级最新指派（优先执行，覆盖下一棒里的“等待”）：');
        lines.push('');
        lines.push(directive.split('\n').map((line) => `  > ${line}`).join('\n'));
        lines.push('');
      }
      lines.push(`- 依赖：${dependencyText(p)}`);
      lines.push(`- 验收判据：${p.acceptance.join('；')}`);
      lines.push('- 复用 / Skill：结项至少 1 项可复用 Skill / 工作流 / 自动化 / 清单，或登记复用现有 Skill 名与版本；先查开源借鉴与许可，Skill 按项目卡「每项目通用交付标准」命名与落盘。');
      lines.push(`- 不做：${p.outOfScope.join('；')}`);
      lines.push(`- 立项卡：\`${path.join(CARD_DIR, `${p.id}.md`)}\``);
      lines.push(`- 状态文件：\`${path.join(STATE_DIR, `${p.id}.json`)}\``);
      if (Array.isArray(s.blockedBy) && s.blockedBy.length > 0) lines.push(`- 阻塞：${s.blockedBy.join('、')}`);
      if (s.lastReceipt) lines.push(`- 最近回执：${s.lastReceipt}`);
      lines.push('');
      const children = childrenOf(p.id);
      if (children.length > 0) {
        lines.push('### 子项目看板');
        lines.push('');
        lines.push('| 项目 | 名称 | 层级 | 状态 | 批次 | 对话 | 下一步 |');
        lines.push('| --- | --- | --- | --- | --- | --- | --- |');
        for (const c of children) {
          const cs = stateOf(c);
          const focusMark = Array.isArray(s.focus) && s.focus.includes(c.id) ? ' ★' : '';
          const next = String(cs.nextAction || '').replace(/\|/g, '｜').replace(/\n/g, ' ');
          lines.push(`| ${c.id}${focusMark} | ${c.name} | ${c.level} | ${cs.status} | ${waveOf(c)} | ${c.ownerConversation || '未绑定'} | ${next} |`);
        }
        lines.push('');
        if (Array.isArray(s.focus) && s.focus.length > 0) {
          lines.push(`当前聚焦：${s.focus.join('、')}（★）。`);
          lines.push('');
        }
        lines.push('### 本次统筹动作');
        lines.push('');
        lines.push('1. 先用子智能体并行读子项目状态与最近回执（多份回执、多张项目卡可拆 2—4 个子智能体），主对话只保留汇总与裁决；确认当前聚焦（focus）是否仍成立，如需调整只改自己状态文件的 `focus` 字段。');
        lines.push('2. 发首棒 / 改派：给直接子项目写 `调度/<子项目号>.md`（写清：本棒任务、边界、输入、验收命令、截止点、建议子智能体拆法），写完后运行本脚本刷新子项目接力入口；不改子项目状态文件。优先用子智能体起草并核对调度，再自己落盘。');
        lines.push('3. 小项目不常驻：尽量用子智能体把可直接推进的读材料、核对、草案工作做掉；只有必须人窗接手或需要独立上下文时，才在调度里标「建议开临时窗」，用户在 `入口/开窗台.md` 看到该调度后再开。');
        lines.push('4. 处理待验收/阻塞/接口冲突：子项目 `待验收` 提醒验收线接力；`阻塞` 先判是否自己可解，不能解写 `提案` 升级总装。');
        lines.push('5. 只做统筹与集成，不代替子项目施工；不修改子项目状态文件与产品业务文件。');
        lines.push('6. 汇总写入自己的状态文件 `nextAction`，更新后运行 `relay-dispatch.mjs` 刷新所有入口。');
        lines.push('');
      }
    }
  }

  lines.push('## 硬边界');
  lines.push('');
  lines.push('- 只写自己的 `状态/<项目号>.json` 与自己项目的 `回执/<项目号>/`；不改 `项目总表.json`，不改别人的状态与验收记录。');
  lines.push('- 大项目 / 项目群对话可写自己直接子项目的 `调度/<子项目号>.md`（派工/改派），总装可写大项目与直管项目的调度文件；调度文件不得替代子项目自己的状态文件。');
  lines.push('- 子智能体只读项目文件或只写 `回执/<项目号>/subagents/` 草案；不得改总表、正式状态、产品目录、法、content 或 D 盘数据；主对话对子智能体结果负责。');
  lines.push('- 项目总表新增/修改项目、改接口、改优先级：由总装对话处理；大项目可写 `提案/P-xxxx.md` 等总装接力。');
  lines.push('- 未获用户当次明确口令：不打包、不部署、不覆盖安装、不动 `D:\\Apps\\守中致通` 与 `D:\\Data\\ShouzhongZhitong`、不 `git add -A`。');
  lines.push('- 查不到写「待核」，不编造证据、来源或完成状态。');
  lines.push('');
  return lines.join('\n');
}

const PROMPT_HEADLINES = {
  '总装': 'P-000 守中致通总装（主要作用：项目总表、接口、排程、集成验收，兼管 P-500 工程交付与体系改革）',
  '守中致通-大项目': 'P-100 守中致通总壳（主要作用：合并总台、导航品牌、界面规范、首次启动与双基底）',
  '解行相应-大项目': 'P-200 解行相应（学习运行）（主要作用：今日调度、学习节、证据、回炉与六科学习运行）',
  '巧传成范-大项目': 'P-300 巧传成范（工具执行）（主要作用：工具工作台、工具推荐、图像数形、回执与实验室）',
  '法依程式-大项目': 'P-400 法依程式（治理演化）（主要作用：内容工厂、准入、六科内容包、契约、闸门、法治合宪与心志动力支持）',
  '外部情报采集': 'P-407 外部情报与资源采集（主要作用：收集 GitHub/开源数据库、知识库、插件、Skill/Agent 等外部资源，核验许可并形成台账）',
  '验收线': '06-验收线（主要作用：独立验收待验收项目，队列空即回空闲）'
};

function shortPurpose(text) {
  const first = String(text || '').split(/[；。]/)[0].trim();
  return first.length > 78 ? `${first.slice(0, 76)}…` : first;
}

function promptHeadlineFor(conversation) {
  if (PROMPT_HEADLINES[conversation.id]) return PROMPT_HEADLINES[conversation.id];
  const owned = projects
    .filter((p) => p.ownerConversation === conversation.id)
    .sort((a, b) => Number(String(a.level).replace(/\D/g, '') || 9) - Number(String(b.level).replace(/\D/g, '') || 9));
  let p = owned[0];
  if (!p) {
    const m = String(conversation.role || '').match(/P-\d+/);
    if (m) p = projectById.get(m[0]);
  }
  if (p) return `${p.id} ${p.name}（主要作用：${shortPurpose(p.purpose)}）`;
  const role = String(conversation.role || '').replace(/^项目对话：/, '').split(/[；。]/)[0].trim();
  return `${conversation.name}（主要作用：${role.length > 60 ? `${role.slice(0, 58)}…` : role}）`;
}

function promptFor(conversation) {
  const entryPath = path.join(ENTRY_DIR, `${conversation.id}.md`);
  const lines = [];
  lines.push(`你是「守中致通」项目体系的「${promptHeadlineFor(conversation)}」，对话代号「${conversation.id}」，窗口策略：${windowLabel(conversation.windowPolicy)}。`);
  lines.push('');
  lines.push('第一次开工，只读这一个指定入口文件（不要先读全库，也不要让用户再贴第二份背景）：');
  lines.push(entryPath);
  lines.push('');
  lines.push(`读完按入口「开工自检」先回三行：我是谁 / 当前有没有下一棒 / 是否需要先开子智能体；然后按入口执行本次「${table.triggerWord}」。`);
  lines.push(`以后用户只发一个词「${table.triggerWord}」：每次收到后重读该入口文件并继续；状态、调度、回执都以磁盘文件为准。`);
  lines.push('如果入口文件不存在，先停下报告「未绑定项目体系」，不要猜任务。');
  lines.push('');
  return lines.join('\n');
}

function conversationOpenState(conversation) {
  if (conversation.kind === 'verification') {
    const pending = projects.filter((p) => stateOf(p).status === '待验收').length;
    return pending > 0 ? `可开（待验收 ${pending} 项）` : '按需（当前空闲，不开）';
  }
  if (conversation.windowPolicy === 'resident') return '常驻（先开）';
  const owned = projects.filter((p) => p.ownerConversation === conversation.id);
  const ready = owned.filter((p) => isGateOpen(p, conversation));
  return ready.length > 0 ? `可开（${ready.map((p) => p.id).join('、')}）` : '等父级调度';
}

function smallWindowAdvice() {
  const prioRank = { P0: 0, P1: 1, P2: 2, 待定: 3 };
  const close = [];
  const keep = [];
  const queue = [];
  const deferred = [];
  for (const p of projects) {
    const c = convById.get(p.ownerConversation);
    if (!c || c.windowPolicy !== 'ephemeral') continue;
    const s = stateOf(p);
    if (s.status === '待验收' || s.status === '已完成') {
      close.push(p);
      continue;
    }
    if (['进行中', '打回', '阻塞'].includes(s.status)) {
      keep.push(p);
      continue;
    }
    if (s.status !== '待启动' || !hasDispatch(p)) continue;
    let cur = projectById.get(p.parentId);
    let active = false;
    let held = false;
    let internal = false;
    while (cur) {
      const ancestorState = stateOf(cur);
      if (ancestorState.status === '进行中' || ancestorState.status === '打回') active = true;
      const next = String(ancestorState.nextAction || '');
      if (cur.id === 'P-100' && /等用户开/.test(next)) held = true;
      if (/不占用户窗口|不要求用户另开|不要求用户开|由本对话角色模拟|角色模拟先做/.test(next)) internal = true;
      cur = projectById.get(cur.parentId);
    }
    if (!active || internal) continue;
    if (held) deferred.push(p);
    else queue.push(p);
  }
  const byPriority = (a, b) => (prioRank[a.priority] ?? 9) - (prioRank[b.priority] ?? 9) || String(a.id).localeCompare(String(b.id));
  queue.sort(byPriority);
  close.sort(byPriority);
  deferred.sort(byPriority);
  return { openNow: queue[0] || null, nextQueue: queue.slice(1), deferred, close, keep };
}

function windowDesk() {
  const resident = conversations.filter((c) => c.windowPolicy === 'resident');
  const onDemand = conversations.filter((c) => c.windowPolicy === 'on-demand');
  const ephemeral = conversations.filter((c) => c.windowPolicy === 'ephemeral');
  const lines = [];
  lines.push('# 开窗台（自动生成）');
  lines.push('');
  lines.push(`> 生成日期：${table.date}；版本：v${table.version}；唯一可编辑源：\`项目总表.json\`；不要手改。`);
  lines.push(`> 触发词：「${table.triggerWord}」；以后在已开的窗口里只发这两个字，状态、调度、回执都在磁盘。`);
  lines.push('> 平台项目工作空间：`E:\\高中系统工程\\项目空间`（每个大项目/可独立小项目一个文件夹；绑定与开法见 `项目空间/README.md`、`项目空间/平台项目怎么开.md`）。');
  lines.push('');
  lines.push('## 用户只需做四步');
  lines.push('');
  lines.push(...numbered(table.conversationPolicy.userSteps));
  lines.push('');
  const cm = table.conversationPolicy?.contactModel;
  if (cm) {
    lines.push(`> **对接口径**：${cm.userContact}`);
    lines.push(`> **当前对话定位**：${cm.currentConversation}`);
    lines.push('');
  }
  lines.push(`## 常驻大窗（${resident.length} 个，先开这 ${resident.length} 个，长期留着）`);
  lines.push('');
  lines.push('| 顺序 | 对话代号 | 平台 | 名称 | 负责什么 | 首次粘这个（只粘一次） | 唯一指定入口 |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- |');
  resident.forEach((c, i) => {
    const owned = projects.filter((p) => p.ownerConversation === c.id).map((p) => p.id);
    const role = String(c.role).replace(/\|/g, '｜').replace(/\n/g, ' ');
    lines.push(`| ${i + 1} | ${c.id} | ${c.platform || '不限'} | ${c.name} | ${owned.join('、')}｜${role} | \`开工提示词/${c.id}.md\` | \`接力入口/${c.id}.md\` |`);
  });
  lines.push('');
  lines.push(`## 按需窗（${onDemand.length} 个，不常驻）`);
  lines.push('');
  lines.push('| 对话代号 | 平台 | 名称 | 什么时候才开 | 首次粘这个（只粘一次） | 唯一指定入口 |');
  lines.push('| --- | --- | --- | --- | --- | --- |');
  for (const c of onDemand) {
    const when = c.kind === 'verification'
      ? '只在存在「待验收」项目时开；空队列不开，回「空闲」即关'
      : '先由巧传成范大窗用子智能体处理；确实需要独立实验室窗口且已有调度时才开';
    lines.push(`| ${c.id} | ${c.platform || '不限'} | ${c.name} | ${when} | \`开工提示词/${c.id}.md\` | \`接力入口/${c.id}.md\` |`);
  }
  lines.push('');
  lines.push('## 小项目窗口：现在开 1 个 / 排队 / 关窗');
  lines.push('');
  const advice = smallWindowAdvice();
  lines.push('### 现在新开（只开这 1 个）');
  if (advice.openNow) {
    const c = convById.get(advice.openNow.ownerConversation);
    lines.push(`- **${advice.openNow.id} ${advice.openNow.name}** → 对话「${c.id}」 · 平台：${c.platform || '不限'} · 调度：\`调度/${advice.openNow.id}.md\` · 粘贴 \`开工提示词/${c.id}.md\`（一次）后发「接力」；回执写完关窗。`);
  } else {
    lines.push('无。先给常驻大窗发「接力」，等调度落盘。');
  }
  lines.push('');
  lines.push('### 排队（现在不开，等当前小窗回执关窗后再看）');
  if (advice.nextQueue.length === 0) lines.push('无');
  for (const p of advice.nextQueue) {
    const c = convById.get(p.ownerConversation);
    lines.push(`- ${p.id} ${p.name}（对话「${c.id}」，${p.priority}）`);
  }
  if (advice.deferred.length > 0) {
    lines.push('');
    lines.push('### 暂缓（守中致通在等小窗；不想开就先停）');
    for (const p of advice.deferred) {
      const c = convById.get(p.ownerConversation);
      lines.push(`- ${p.id} ${p.name}（对话「${c.id}」，${p.priority}）`);
    }
  }
  lines.push('');
  lines.push('### 可以关掉/删除的临时对话窗（项目保留，只关平台对话）');
  if (advice.close.length === 0) lines.push('无');
  for (const p of advice.close) {
    lines.push(`- ${p.id} ${p.name}（${stateOf(p).status}，对话「${p.ownerConversation}」）：回执已交，可关窗；不用删项目`);
  }
  if (advice.keep.length > 0) {
    lines.push('');
    lines.push('### 进行中/阻塞，暂不关');
    for (const p of advice.keep) lines.push(`- ${p.id} ${p.name}（${stateOf(p).status}，对话「${p.ownerConversation}」）`);
  }
  lines.push('');
  lines.push('> 未列入上表、状态仍为「待启动」且没有调度的临时窗，当前一律不开；若误开过，直接关掉对话即可。同一时间最多开 1 个临时小窗。');
  lines.push('');
  lines.push('## 常驻窗当前下一棒（开窗后发「接力」即可）');
  lines.push('');
  lines.push('| 对话代号 | 主项目 | 当前状态 | 本次下一棒 |');
  lines.push('| --- | --- | --- | --- |');
  for (const c of resident) {
    const owned = projects.filter((p) => p.ownerConversation === c.id);
    const anchor = owned.find((p) => stateOf(p).status === '进行中') || owned[0];
    if (!anchor) {
      lines.push(`| ${c.id} | — | — | — |`);
      continue;
    }
    const next = String(stateOf(anchor).nextAction || '').replace(/\|/g, '｜').replace(/\n/g, ' ');
    lines.push(`| ${c.id} | ${anchor.id} ${anchor.name} | ${stateOf(anchor).status} | ${next} |`);
  }
  lines.push('');
  lines.push('## 子智能体：默认要开');
  lines.push('');
  lines.push(...subagentBrief());
  lines.push('');
  lines.push('## 关窗与重开');
  lines.push('');
  lines.push(`- **关窗**：${table.conversationPolicy.rules.close}`);
  lines.push(`- **重开**：${table.conversationPolicy.rules.reopen}`);
  lines.push(`- **节流**：${table.conversationPolicy.rules.oneTemporaryAtATime}`);
  lines.push(`- **无调度**：${table.conversationPolicy.rules.noDispatchNoWork}`);
  lines.push('');
  lines.push('## 入口与校验');
  lines.push('');
  lines.push('- 对话入口索引：`入口/对话入口索引.md`');
  lines.push('- 重启与交接总入口：`入口/交接总入口.md`');
  lines.push('- 功能整合与后续拓展：`功能整合与后续拓展-20261228.md`');
  lines.push('- 项目制总案：`00-项目制与接力总案-20261227.md`');
  lines.push('- 子智能体任务书模板：`模板/子智能体任务书模板.md`');
  lines.push(`- 刷新入口与看板：\`node "${path.join(BASE, 'relay-dispatch.mjs')}"\``);
  lines.push(`- 校验：\`node "${path.join(BASE, 'relay-dispatch.mjs')}" --check\``);
  lines.push('');
  return lines.join('\n');
}

function entryIndex() {
  const lines = [];
  lines.push('# 对话入口索引（自动生成）');
  lines.push('');
  lines.push(`> 生成日期：${table.date}；版本：v${table.version}。基目录：\`${BASE}\`；不要手改。`);
  lines.push('> 每个窗口只认一个指定入口：`接力入口/<对话代号>.md`。首次粘贴一次 `开工提示词/<对话代号>.md`，以后只发「接力」。');
  lines.push('');
  lines.push('| 对话代号 | 平台 | 名称 | 窗口策略 | 批次 | 负责项目 / 服务 | 唯一指定入口 | 首次粘贴 | 现在能否开 |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const c of conversations) {
    const owned = projects.filter((p) => p.ownerConversation === c.id);
    const ownedText = owned.length > 0
      ? owned.map((p) => `${p.id}(${stateOf(p).status})`).join('、')
      : c.kind === 'verification'
        ? '独立验收服务'
        : '无';
    lines.push(`| ${c.id} | ${c.platform || '不限'} | ${c.name} | ${windowLabel(c.windowPolicy)} | ${c.launchWave} | ${ownedText} | \`接力入口/${c.id}.md\` | \`开工提示词/${c.id}.md\` | ${conversationOpenState(c)} |`);
  }
  lines.push('');
  lines.push('## 窗口策略说明');
  lines.push('');
  lines.push(`- **常驻大窗（${conversations.filter((c) => c.windowPolicy === 'resident').length}）**：第一次开齐后长期留着，用户只发「接力」。`);
  lines.push(`- **按需窗（${conversations.filter((c) => c.windowPolicy === 'on-demand').length}）**：不常驻，满足条件才开，做完关窗。`);
  lines.push(`- **临时小窗（${conversations.filter((c) => c.windowPolicy === 'ephemeral').length}）**：不常驻；有父级调度或项目已在进行/验收时才开，一次只开 1 个。`);
  lines.push('');
  return lines.join('\n');
}

function handoverEntry() {
  const byLevel = { L0: 0, L1: 0, L2: 0, L3: 0 };
  for (const p of projects) {
    if (Object.prototype.hasOwnProperty.call(byLevel, p.level)) byLevel[p.level] += 1;
  }
  const residents = conversations.filter((c) => c.windowPolicy === 'resident').map((c) => c.id);
  const onDemand = conversations.filter((c) => c.windowPolicy === 'on-demand').map((c) => c.id);
  const ephemeralCount = conversations.filter((c) => c.windowPolicy === 'ephemeral').length;
  const deskPath = path.join(DESK_DIR, '开窗台.md');
  const lines = [];
  lines.push('# 守中致通 · 重启与交接总入口（自动生成）');
  lines.push('');
  lines.push(`> 版本 v${table.version} ｜ 日期 ${table.date} ｜ 唯一数据源：\`项目总表.json\` ｜ 触发词：「${table.triggerWord}」`);
  lines.push('> 无论是新对话、重启原对话，还是别的 AI 接手：先读本文件，再按“读序”读各自入口；不要靠聊天记忆拼体系。');
  lines.push('');
  lines.push('## 1. 这是什么系统（一页看懂）');
  lines.push('');
  lines.push('- **上位目的**：让用户更好地自学、真正掌握知识，向高考至少 700 分推进；架构稳定、阶段包可替换，不围着某一次考试写死。');
  lines.push('- **产品架构**：一壳三台 + 日常分支——守中致通总壳；解行相应（学习运行）、巧传成范（工具执行）、法依程式（治理演化，含内容治理与心志与动力支持）；总装 P-000 管项目边界、接口、排程与集成。心志与动力支持（P-406）是法依程式职责内的执行项目，不另立第四台、不新增一级入口。');
  lines.push(`- **项目体系**：${projects.length} 个项目 = L0 ${byLevel.L0} + L1 ${byLevel.L1} + L2 ${byLevel.L2} + L3 ${byLevel.L3}；${projects.reduce((n, p) => n + (p.elements || []).length, 0)} 个元素；${conversations.length} 个对话槽位（常驻大窗 ${residents.length} / 按需窗 ${onDemand.length} / 临时小窗 ${ephemeralCount}）。`);
  const cm = table.conversationPolicy?.contactModel;
  if (cm) {
    lines.push(`- **当前对话定位**：${cm.currentConversation}`);
    lines.push(`- **用户只对接两层**：${cm.userContact}`);
  }
  const groupProjects = projects.filter((p) => p.level === 'L2' && projects.some((c) => c.parentId === p.id));
  const groupText = groupProjects.map((g) => {
    const kids = projects.filter((c) => c.parentId === g.id);
    return `${g.id} ${g.name}（${kids.length} 个 L3：${kids.map((k) => k.name).join('、')}）`;
  }).join('；');
  lines.push(`- **为什么只有部分项目有 L3**：L3 只在“一个 L2 本身就是项目群、下辖多个可独立验收子项目”时启用。当前项目群：${groupText}；其他 L2 是单项目，直接挂元素（E），不是漏了。是否拆 L3 看独立交付/独立验收边界，不看层级数量。`);
  lines.push('- **怎么联合**：用户开常驻窗 → 发「接力」→ 窗口读唯一入口 → 临时窗先过开窗闸门 → 子智能体并行读材料/核接口/写草案 → 主对话合并、验收 → 更新状态与回执 → 大项目写 `调度/P-xxx.md` → 验收线只读复核 → 开窗台/看板自动刷新。');
  lines.push('');
  lines.push('## 2. 重启/交接读序（按序，不要全库通读）');
  lines.push('');
  lines.push('1. 根 `AGENTS.md`：§1 项目概览、§2 开工必读、§6 位置索引。');
  lines.push('2. `本地AGENTS/AGENTS.md`：开工卡、边界、代码纪律。');
  lines.push('3. 系统工程目录包 `本地工程总集/目录包/系统工程目录包/AGENTS.md` + `SKILL.md`（第一梯队方法基座，references 按需）。');
  lines.push('4. 本文件 + `入口/开窗台.md`（当前开窗与可开临时窗）。');
  lines.push('5. `项目总表.json`（机器事实源）或 `看板.md` / `项目总表.md`（人读视图）。');
  lines.push('6. 如果你是某个项目窗口：只读 `接力入口/<对话代号>.md`，不要再让用户贴第二份背景。');
  lines.push('');
  lines.push('## 3. 标准在哪里（不靠聊天记忆）');
  lines.push('');
  lines.push('- **开窗章法（现行 v' + table.version + '）**：`项目总表.json.conversationPolicy`；总案 §4 / §9；本文件与 `入口/开窗台.md`、`入口/对话入口索引.md`。');
  lines.push('- **平台分工（用户指定）**：`项目总表.json.conversationPolicy.platformPolicy`；总案 §9.4。');
  lines.push('- **复用标准（v0.2.1）**：`项目总表.json.standards`；总案 §8；模板 `模板/SKILL模板.md`、`模板/工作流模板.md`。');
  lines.push('- **子智能体**：`项目总表.json.conversationPolicy.subagents`；总案 §10；模板 `模板/子智能体任务书模板.md`。');
  lines.push('- **功能整合与后续拓展**：`功能整合与后续拓展-20261228.md`；只作初步路线，不替代项目验收。');
  lines.push('- **项目卡/入口/提示词/看板/开窗台**都是生成物：改 `项目总表.json` 或 `状态/*.json` 后跑 `relay-dispatch.mjs` 刷新，不手改。');
  lines.push('');
  lines.push('## 4. 开窗章法速记（详细看开窗台）');
  lines.push('');
  lines.push('- **对接口径**：用户主要只对接 1 个主对话（当前对话：总装）或最多 4 个大项目窗口；小项目/临时窗由大项目用子智能体或调度推进，用户最多在必须独立窗口时粘贴一次开工提示词，不管理过程、不逐项对接。');
  lines.push(`- **常驻大窗 ${residents.length} 个**：${residents.join('、')}。`);
  const pp = table.conversationPolicy?.platformPolicy;
  if (pp) {
    lines.push(`- **平台分工（用户指定）**：${Object.entries(pp.fixed || {}).map(([k, v]) => `${k} → ${v}`).join('；')}。${pp.rule}`);
  }
  lines.push(`- **按需窗 ${onDemand.length} 个**：${onDemand.join('、')}（验收线有待验收才开；实验室先由巧传成范用子智能体覆盖不了且已有调度时才开）。`);
  lines.push(`- **临时小窗 ${ephemeralCount} 个**：不常驻；有父级 \`调度/<项目号>.md\` 或项目已在进行/验收才开；同一时间最多 1 个；回执写完、状态更新、刷新入口后关窗。`);
  lines.push('- **用户动作**：新窗只粘一次对应 `开工提示词/<代号>.md`；以后只发「接力」；重开只再粘一次提示词；关窗后状态不丢。');
  lines.push('- **子智能体默认**：能拆 2 个及以上只读/独立子任务就先开（最多 4 并发）；子智能体只读项目文件或只写 `回执/<项目号>/subagents/` 草案；主对话保留任务书、合并、终判与验收；平台不支持则角色模拟并注明。');
  lines.push('- **用户劳动**：每次只引导用户做 1 步（一次只开 1 个窗或只发 1 次接力），不一次性抛全量清单。');
  lines.push('');
  lines.push('## 5. 项目体系硬约束（所有对话遵守）');
  lines.push('');
  lines.push('- 唯一可编辑源是 `项目总表.json` 与各 `状态/P-xxx.json`；生成物不手改。');
  lines.push('- 只写自己的 `状态/P-xxx.json` 与 `回执/P-xxx/`；大项目/项目群可写直接子项目的 `调度/P-xxx.md`；改总表只归总装。');
  lines.push('- 每个项目结项必须带至少 1 项可复用 Skill / 工作流 / 自动化 / 清单，或登记复用现有 Skill 名与版本；新 Skill 按 `sz-<domain>-<action>`，先查开源与许可并写 `sourceRefs`，草案放回执，验收后合入。');
  lines.push('- 临时窗无调度不开；子智能体不越权；不编造完成状态、来源或证据；不打包、不部署、不覆盖安装、不动 D 盘数据，除非用户当次明确口令。');
  lines.push('');
  lines.push('## 6. 接手第一动作');
  lines.push('');
  lines.push(`1. 跑校验：\`node "${path.join(BASE, 'relay-dispatch.mjs')}" --check\`；FAIL 就停，先修体系问题。`);
  lines.push('2. 读 `入口/开窗台.md` 看当前常驻与可开临时窗；不要自行改窗策略或新增常驻窗。');
  lines.push('3. 只做用户指定窗口的下一棒；完成后更新自己的状态与回执，再跑生成器刷新。');
  lines.push('');
  lines.push('## 7. 关键文件（都在项目体系目录下）');
  lines.push('');
  lines.push(`- 开窗总台：\`${deskPath}\``);
  lines.push('- 对话入口索引：`入口/对话入口索引.md`');
  lines.push('- 项目制总案：`00-项目制与接力总案-20261227.md`');
  lines.push('- 功能整合与后续拓展：`功能整合与后续拓展-20261228.md`');
  lines.push('- 模板：`模板/SKILL模板.md`、`模板/工作流模板.md`、`模板/子智能体任务书模板.md`');
  lines.push(`- 校验/刷新：\`node "${path.join(BASE, 'relay-dispatch.mjs')}" --check\` / \`node "${path.join(BASE, 'relay-dispatch.mjs')}"\``);
  lines.push('');
  lines.push('## 8. 方法论与五项原则（长期不变）');
  lines.push('');
  lines.push('- **系统工程第一梯队**：凡工程、产品、项目对话，先过五步三刀——定边界 → 拆结构 → 找接口 → 看反馈 → 算权衡；三刀为目的论 / 定义论 / 层级论。');
  lines.push('- **五项原则**：实用性（真实使用与验收，不交台账）、体系化（总—分—模块—数据—契约分层）、模块化（含小型化：一模块一责任一所有者一接口）、一体化（含集成与统一：入口/状态/回执/调度同一条链、同一套界面语法）、工程化（含代码优先：可执行单一源、自动校验、闸门与回退）。');
  lines.push('- **底线**：模型负责提出，逻辑负责验收；一个事实只有一个主人；不编造、不越界、不代改他人产出；终判归用户。');
  lines.push('');
  lines.push('## 9. 留白与微调机制（后续小改按此走）');
  lines.push('');
  lines.push('- **骨架稳定**：L0/L1 大项目、五个常驻大窗、唯一入口与接力协议不变；小项目、元素、状态、内容、平台分配可按工作推进微调，不推翻重来。');
  lines.push('- **优先改数据，不手改生成物**：改 `项目总表.json` 或 `状态/P-xxx.json`，再跑 `relay-dispatch.mjs` 与 `build-mindmap.mjs`；校验必须 PASS。');
  lines.push('- **新增/拆分规则**：新小项目先挂现有父级，默认临时窗，不加常驻；只有“一个 L2 下辖多个可独立交付、独立验收的子项目”才拆 L3。元素级微调不换项目号；跨项目改接口先过总装。');
  lines.push('- **平台可迁移**：平台分工只决定“在哪开窗”，不改变入口、状态、回执与验收；换平台或新增平台不需改项目卡，只改 `platformPolicy` 与对话 `platform`。');
  lines.push('- **版本记录**：小改更新日期/说明；结构性调整升版本并同步总案、路线图与入口；每次改动附校验结果。');
  lines.push('');
  return lines.join('\n');
}

function board() {
  const counts = new Map();
  for (const p of projects) {
    const s = stateOf(p).status;
    counts.set(s, (counts.get(s) || 0) + 1);
  }
  const waveCounts = new Map();
  for (const c of conversations) waveCounts.set(c.launchWave, (waveCounts.get(c.launchWave) || 0) + 1);
  const lines = [];
  lines.push('# 项目看板（自动生成）');
  lines.push('');
  lines.push(`> 生成日期：${table.date}；版本：v${table.version}；触发词：「${table.triggerWord}」；项目 ${projects.length} 个（元素 ${projects.reduce((n, p) => n + p.elements.length, 0)} 个）；对话槽位 ${conversations.length} 个（常驻 ${conversations.filter((c) => c.windowPolicy === 'resident').length} / 按需 ${conversations.filter((c) => c.windowPolicy === 'on-demand').length} / 临时 ${conversations.filter((c) => c.windowPolicy === 'ephemeral').length}）。`);
  lines.push('');
  lines.push('## 状态总览');
  lines.push('');
  lines.push('| 状态 | 数量 |');
  lines.push('| --- | --- |');
  for (const status of ['进行中', '待启动', '待验收', '打回', '阻塞', '待命', '已完成']) {
    lines.push(`| ${status} | ${counts.get(status) || 0} |`);
  }
  lines.push('');
  lines.push('## 对话开启批次');
  lines.push('');
  lines.push('| 批次 | 名称 | 对话数 | 对话 | 什么时候开 |');
  lines.push('| --- | --- | --- | --- | --- |');
  for (const wave of ['W0', 'W1', 'W2', 'W3']) {
    const names = conversations.filter((c) => c.launchWave === wave).map((c) => c.id).join('、');
    lines.push(`| ${wave} | ${waveLabel(wave)} | ${waveCounts.get(wave) || 0} | ${names || '—'} | ${table.waves?.[wave]?.desc || ''} |`);
  }
  lines.push('');
  lines.push('## 对话与项目');
  lines.push('');
  lines.push('| 对话代号 | 平台 | 名称 | 窗口策略 | 批次 | 类型 | 自己项目 / 服务 | 现在能否开 |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const c of conversations) {
    const owned = projects.filter((p) => p.ownerConversation === c.id);
    const text = owned.length > 0
      ? owned.map((p) => `${p.id}(${stateOf(p).status})`).join('、')
      : c.kind === 'verification'
        ? `待验收 ${projects.filter((p) => stateOf(p).status === '待验收').length} 项`
        : '无';
    lines.push(`| ${c.id} | ${c.platform || '不限'} | ${c.name} | ${windowLabel(c.windowPolicy)} | ${c.launchWave} | ${c.kind} | ${text} | ${conversationOpenState(c)} |`);
  }
  lines.push('');
  lines.push('## 项目树（大项目 → 小项目 → 子项目；元素数在括号）');
  lines.push('');
  const root = projectById.get(table.rootId);
  function walk(p, depth) {
    const s = stateOf(p);
    const prefix = '  '.repeat(depth);
    const owner = p.ownerConversation ? ` [${p.ownerConversation}]` : ' [未绑定]';
    const wave = p.ownerConversation ? ` · ${waveOf(p)}` : '';
    lines.push(`${prefix}- **${p.id} ${p.name}** — ${s.status} · ${p.priority} · ${p.elements.length}元素${wave}${owner}`);
    for (const c of childrenOf(p.id)) walk(c, depth + 1);
  }
  if (root) walk(root, 0);
  lines.push('');
  lines.push('## 队列');
  lines.push('');
  lines.push('### 待验收');
  lines.push('');
  const pending = projects.filter((p) => stateOf(p).status === '待验收');
  if (pending.length === 0) lines.push('无');
  for (const p of pending) lines.push(`- ${p.id} ${p.name}（${p.ownerConversation}）`);
  lines.push('');
  lines.push('### 阻塞');
  lines.push('');
  const blocked = projects.filter((p) => stateOf(p).status === '阻塞');
  if (blocked.length === 0) lines.push('无');
  for (const p of blocked) lines.push(`- ${p.id} ${p.name}：${(stateOf(p).blockedBy || []).join('、') || '待写阻塞原因'}`);
  lines.push('');
  lines.push('### 待启动');
  lines.push('');
  const waiting = projects.filter((p) => stateOf(p).status === '待启动' && p.ownerConversation !== null);
  if (waiting.length === 0) lines.push('无');
  for (const p of waiting) lines.push(`- ${p.id} ${p.name}（${p.ownerConversation} · ${waveOf(p)}）`);
  lines.push('');
  lines.push('### 待命');
  lines.push('');
  const standby = projects.filter((p) => stateOf(p).status === '待命');
  if (standby.length === 0) lines.push('无');
  for (const p of standby) lines.push(`- ${p.id} ${p.name}（${p.ownerConversation} · ${waveOf(p)}）`);
  lines.push('');
  return lines.join('\n');
}

function tableMarkdown() {
  const lines = [];
  lines.push('# 项目总表（人读视图）');
  lines.push('');
  lines.push('> 由 `项目总表.json` 与 `状态/*.json` 生成；唯一可编辑源是 `项目总表.json` 与各状态文件。');
  lines.push('');
  lines.push(`版本 v${table.version}；项目 ${projects.length} 个；元素 ${projects.reduce((n, p) => n + p.elements.length, 0)} 个；对话槽位 ${conversations.length} 个（常驻 ${conversations.filter((c) => c.windowPolicy === 'resident').length} / 按需 ${conversations.filter((c) => c.windowPolicy === 'on-demand').length} / 临时 ${conversations.filter((c) => c.windowPolicy === 'ephemeral').length}）。`);
  lines.push('');
  lines.push('| 项目号 | 名称 | 层级 | 上级 | 对话 | 窗口策略 | 批次 | 状态 | 优先级 | 元素数 |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const p of projects) {
    const s = stateOf(p);
    const owner = convById.get(p.ownerConversation);
    lines.push(`| ${p.id} | ${p.name} | ${p.level} | ${p.parentId || '—'} | ${p.ownerConversation || '未绑定'} | ${owner ? windowLabel(owner.windowPolicy) : '—'} | ${waveOf(p)} | ${s.status} | ${p.priority} | ${p.elements.length} |`);
  }
  lines.push('');
  lines.push('## 触发方式');
  lines.push('');
  lines.push(`1. 先看 \`入口/开窗台.md\`：只先开 5 个常驻大窗；每个窗口首次粘贴一次 \`开工提示词/<对话代号>.md\`。`);
  lines.push(`2. 以后在已开的窗口里只发「${table.triggerWord}」，对话重读唯一入口 \`接力入口/<对话代号>.md\` 并继续。`);
  lines.push('3. 临时小窗不常驻：只有 \`入口/开窗台.md\` 的「当前可开临时窗」出现、或有父级调度/项目已在进行时，才开 1 个；做完关窗，重开只需再粘一次开工提示词。');
  lines.push('4. 全部对话清单、入口与当前能否开：`入口/对话入口索引.md`。');
  lines.push('');
  return lines.join('\n');
}

function actionBoard() {
  const lines = [];
  lines.push('# 总装接力行动台（自动生成）');
  lines.push('');
  lines.push('> 生成规则：读取 `状态/*.json` 与 `项目总表.json`；任一窗口跑 `relay-dispatch.mjs` 时刷新。用户只需看「这一轮你只需做」，照着给窗口发「接力」，不用自己读回执判断。');
  const now = new Date();
  const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  lines.push(`> 更新时间：${stamp}`);
  lines.push('');

  const actions = [];
  const noActions = [];
  const pending = projects.filter((p) => stateOf(p).status === '待验收');
  const mainIds = ['守中致通-大项目', '解行相应-大项目', '巧传成范-大项目', '法依程式-大项目'];
  const mainProjectByConv = { '守中致通-大项目': 'P-100', '解行相应-大项目': 'P-200', '巧传成范-大项目': 'P-300', '法依程式-大项目': 'P-400' };

  for (const cid of mainIds) {
    const c = convById.get(cid);
    if (!c) continue;
    const main = projectById.get(mainProjectByConv[cid]) || projects.filter((p) => p.ownerConversation === cid).sort((a, b) => String(a.id).localeCompare(String(b.id)))[0];
    if (!main) continue;
    const s = stateOf(main);
    const label = `${main.id} ${main.name}`;
    const status = s.status;
    let action = '不发';
    let why = '';
    if (status === '进行中' || status === '打回') {
      const childPending = childrenOf(main.id).filter((p) => stateOf(p).status === '待验收');
      if (/等用户开/.test(s.nextAction || '')) {
        action = '暂不发（等小窗）';
        why = '下一棒写着等用户开小窗；不想开就回总装让大窗收口';
      } else if (childPending.length > 0) {
        action = '发「接力」';
        why = `有 ${childPending.length} 份子项目回执待验收：${childPending.map((p) => `${p.id} ${p.name}`).join('、')}`;
      } else {
        action = '发「接力」';
        why = '按接力入口的下一棒继续推进';
      }
    } else if (status === '待启动') {
      action = '首次启动：粘开工提示词';
      why = `窗口「${cid}」`;
    } else if (status === '待验收') {
      action = '不发（等验收）';
      why = '主项目待验收';
    } else if (status === '已完成') {
      action = '不发（等下一阶段）';
      why = '主项目已完成';
    } else if (status === '阻塞') {
      action = '不发（找总装）';
      why = (s.blockedBy || []).join('、') || '阻塞待处理';
    } else if (status === '待命') {
      action = '不发（待命）';
      why = '等总装下一阶段调度';
    }
    const item = { label, action, why, status };
    if (action.startsWith('发「接力」') || action.startsWith('首次启动')) actions.push(item);
    else noActions.push(item);
  }

  if (convById.get('验收线')) {
    if (pending.length > 0) {
      actions.push({ label: '06-验收线', action: '发「接力」', why: `待验收 ${pending.length} 个：${pending.map((p) => `${p.id} ${p.name}`).join('、')}`, status: `${pending.length} 个待验收` });
    } else {
      noActions.push({ label: '06-验收线', action: '不发（空闲）', why: '当前无待验收项目', status: '空闲' });
    }
  }

  const p407 = projectById.get('P-407');
  if (p407) {
    const s = stateOf(p407);
    if (s.status === '进行中' || s.status === '打回') {
      actions.push({ label: 'P-407 外部情报与资源采集', action: '按需发「接力」', why: '专门按需窗，不占常驻；也可由法依程式子智能体代做', status: s.status });
    } else {
      noActions.push({ label: 'P-407 外部情报与资源采集', action: '按需，不必现在发', why: `状态：${s.status}；要收外部资源时再开`, status: s.status });
    }
  }

  lines.push('## 这一轮你只需做');
  if (actions.length === 0) {
    lines.push('暂无要发的接力；等总装或验收线回稿。');
  } else {
    actions.forEach((a, i) => lines.push(`${i + 1}. 给 **${a.label}** ${a.action}${a.why ? ` —— ${a.why}` : ''}`));
  }
  lines.push('');

  lines.push('## 现在不用管');
  if (noActions.length === 0) lines.push('无');
  for (const a of noActions) lines.push(`- **${a.label}**（${a.status}）：${a.action}${a.why ? ` —— ${a.why}` : ''}`);
  lines.push('');

  const advice = smallWindowAdvice();
  lines.push('## 小项目窗口：新开 / 关掉');
  lines.push('');
  lines.push('### 这一轮要新开（只开 1 个）');
  if (advice.openNow) {
    const c = convById.get(advice.openNow.ownerConversation);
    lines.push(`- **${advice.openNow.id} ${advice.openNow.name}** → 对话「${c.id}」 · 平台：${c.platform || '不限'} · 复制 \`开工提示词/${c.id}.md\` 全文（首行已带项目号）一次，然后发「接力」；回执写完关窗。`);
  } else {
    lines.push('无。先给大项目发「接力」，等大项目写出调度再开。');
  }
  lines.push('');
  lines.push('### 排队（现在不开，等当前小窗回执关窗后再看）');
  if (advice.nextQueue.length === 0) lines.push('无');
  for (const p of advice.nextQueue) {
    const c = convById.get(p.ownerConversation);
    lines.push(`- ${p.id} ${p.name}（对话「${c.id}」，${p.priority}）`);
  }
  if (advice.deferred.length > 0) {
    lines.push('');
    lines.push('### 暂缓（守中致通在等小窗；不想开就先停）');
    for (const p of advice.deferred) {
      const c = convById.get(p.ownerConversation);
      lines.push(`- ${p.id} ${p.name}（对话「${c.id}」，${p.priority}）`);
    }
  }
  lines.push('');
  lines.push('### 可以关掉/删除临时对话窗（项目保留，只删平台对话窗）');
  if (advice.close.length === 0) lines.push('无');
  for (const p of advice.close) {
    lines.push(`- **${p.id} ${p.name}**（${stateOf(p).status}，对话「${p.ownerConversation}」）：已回稿待验收，关掉对话窗即可，不用删项目。`);
  }
  if (advice.keep.length > 0) {
    lines.push('');
    lines.push('### 进行中/阻塞，暂不关');
    for (const p of advice.keep) lines.push(`- ${p.id} ${p.name}（${stateOf(p).status}，对话「${p.ownerConversation}」）`);
  }
  lines.push('');
  lines.push('> 没列在这里、状态仍是「待启动」且没有调度的临时窗一律不开；如果误开过，直接关掉对话即可。');
  lines.push('');

  lines.push('## 小项目窗口状态');
  const activeSmalls = projects.filter((p) => {
    const c = convById.get(p.ownerConversation);
    const s = stateOf(p);
    return c && c.windowPolicy === 'ephemeral' && ['进行中', '待验收', '打回', '阻塞'].includes(s.status);
  });
  if (activeSmalls.length === 0) {
    lines.push('无');
  } else {
    for (const p of activeSmalls) {
      const s = stateOf(p);
      const hint = s.status === '待验收' ? '已回稿，等验收；不用发「接力」' : s.status === '进行中' ? '进行中，可发「接力」收尾' : s.status === '打回' ? '打回，按大项目调度处理' : '阻塞：找总装';
      lines.push(`- ${p.id} ${p.name}（${p.ownerConversation}）：${s.status} —— ${hint}`);
    }
  }
  lines.push('');

  lines.push('## 总装判断规则');
  lines.push('- 大项目「进行中」→ 给该窗口发「接力」；「待验收/已完成/阻塞/待启动」按上表。');
  lines.push('- 验收线有待验收队列 → 给验收线发「接力」；没有就空闲。');
  lines.push('- 小项目已回稿待验收 → 不再给它发「接力」，由大项目整合验收、验收线独立验收。');
  lines.push('- 不想判断时，给总装发「巡检」即可刷新本表。');
  lines.push('');
  return lines.join('\n');
}

if (CHECK_ONLY) {
  const waveSummary = ['W0', 'W1', 'W2', 'W3'].map((w) => `${w} ${conversations.filter((c) => c.launchWave === w).length}`).join(' / ');
  const policySummary = ['resident', 'on-demand', 'ephemeral'].map((p) => `${windowLabel(p)} ${conversations.filter((c) => c.windowPolicy === p).length}`).join(' / ');
  console.log(`项目体系校验 PASS：项目 ${projects.length} 个（元素 ${projects.reduce((n, p) => n + p.elements.length, 0)} 个）；对话槽位 ${conversations.length} 个（${policySummary}；${waveSummary}）；错误 0。`);
  process.exit(0);
}

for (const p of projects) {
  writeIfChanged(path.join(CARD_DIR, `${p.id}.md`), projectCard(p));
}
for (const c of conversations) {
  writeIfChanged(path.join(ENTRY_DIR, `${c.id}.md`), entryFor(c));
  writeIfChanged(path.join(PROMPT_DIR, `${c.id}.md`), promptFor(c));
}
for (const dir of [ENTRY_DIR, PROMPT_DIR]) {
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.md'))) {
    if (!convById.has(file.slice(0, -3))) fs.unlinkSync(path.join(dir, file));
  }
}
writeIfChanged(path.join(BASE, '看板.md'), board());
writeIfChanged(path.join(BASE, '项目总表.md'), tableMarkdown());
writeIfChanged(path.join(DESK_DIR, '开窗台.md'), windowDesk());
writeIfChanged(path.join(DESK_DIR, '对话入口索引.md'), entryIndex());
writeIfChanged(path.join(DESK_DIR, '交接总入口.md'), handoverEntry());
writeIfChanged(path.join(DESK_DIR, '接力行动台.md'), actionBoard());

console.log(`项目体系已生成：立项卡 ${projects.length} 份；接力入口 ${conversations.length} 份；开工提示词 ${conversations.length} 份；开窗台 1 份；入口索引 1 份；交接总入口 1 份；接力行动台 1 份；元素 ${projects.reduce((n, p) => n + p.elements.length, 0)} 个。`);