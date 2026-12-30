/* 巧传成范 · 模块清单
 * 每个面板是一个独立模块。这里只登记模块的身份、分组和组合方式；
 * 具体业务逻辑由各面板自己持有，模块宿主（modules/console.js）负责启用、隐藏与组合。
 */
(function (global) {
  'use strict';

  var VERSION = '2026.11.28';

  var modules = [
    { id: 'console', label: '控制台', group: '调度', summary: '今日待办 · 课程 · 快捷入口', core: true },
    { id: 'todo', label: '待办清单', group: '执行', summary: '清单 · 周计划 · 目标拆解' },
    { id: 'pomodoro', label: '番茄钟', group: '执行', summary: '专注计时 · 多模式 · 音色' },
    { id: 'calc', label: '计算器', group: '计算', summary: '普通 / 科学 / 进阶三档' },
    { id: 'unit', label: '单位换算', group: '计算', summary: '49 类 · 334 个单位' },
    { id: 'formula', label: '公式库', group: '资料', summary: '289 条公式与二级结论' },
    { id: 'graph', label: '图像模型', group: '资料', summary: '函数 · 物理 · 化学图示' },
    { id: 'solve', label: '解题台', group: '思维', summary: '题面拆解 · 应试书写 · 写作建议' },
    { id: 'words', label: '词句镜', group: '语言', summary: '查词 · 词根 · 长难句拆解' },
    { id: 'chem', label: '反应类型', group: '资料', summary: '化学类型 · 离子本质' },
    { id: 'password', label: '密码生成', group: '安全', summary: '本地生成 · 强度提示' },
    { id: 'text', label: '文本处理', group: '文本', summary: '统计 · 替换 · 清洗' },
    { id: 'ledger', label: '记账本', group: '生活', summary: '收支台账 · 月度结余' },
    { id: 'convert', label: '格式处理', group: '转换', summary: 'JSON / YAML / XML / CSV / TSV · Base64 / URL / 时间戳' },
    { id: 'logic', label: '逻辑与思维', group: '思维', summary: '命题 · 推理 · 证明视图' },
    { id: 'matrix', label: '权衡矩阵', group: '决策', summary: '多因素比较与权重' },
    { id: 'ai', label: 'AI 工坊', group: '智能', summary: '提示词 · 本地模型开关' },
    { id: 'guide', label: '使用说明', group: '帮助', summary: '步骤 · 快捷键 · 自检', core: true }
  ];

  var bundles = [
    {
      id: 'all', label: '全部模块', note: '18 个模块全部启用', ids: null
    },
    {
      id: 'teach', label: '教学台', note: '备课 / 解题 / 写作 / 反应类型',
      ids: ['console', 'todo', 'pomodoro', 'solve', 'words', 'chem', 'formula', 'graph', 'logic', 'guide']
    },
    {
      id: 'calc', label: '计算台', note: '数值 / 单位 / 模型',
      ids: ['console', 'calc', 'unit', 'formula', 'graph', 'solve', 'convert', 'matrix', 'guide']
    },
    {
      id: 'daily', label: '日常台', note: '清单 / 专注 / 记录',
      ids: ['console', 'todo', 'pomodoro', 'ledger', 'text', 'convert', 'password', 'guide']
    }
  ];

  function normalizeId(value) {
    return String(value == null ? '' : value).trim();
  }

  function list() {
    return modules.slice();
  }

  function get(id) {
    var key = normalizeId(id);
    for (var i = 0; i < modules.length; i += 1) {
      if (modules[i].id === key) return modules[i];
    }
    return null;
  }

  function compose(ids) {
    var wanted = Object.create(null);
    (ids || []).forEach(function (id) { wanted[normalizeId(id)] = true; });
    return modules.filter(function (item) { return wanted[item.id]; });
  }

  function register(def) {
    if (!def || !normalizeId(def.id)) return false;
    if (get(def.id)) return false;
    modules.push({
      id: normalizeId(def.id),
      label: normalizeId(def.label) || normalizeId(def.id),
      group: normalizeId(def.group) || '扩展',
      summary: normalizeId(def.summary) || '',
      core: !!def.core
    });
    return true;
  }

  function allIds() {
    return modules.map(function (item) { return item.id; });
  }

  global.MOJ_MODULES = {
    version: VERSION,
    list: list,
    get: get,
    compose: compose,
    register: register,
    allIds: allIds,
    bindings: bundles.slice(),
    bundles: bundles.slice()
  };
}(window));
