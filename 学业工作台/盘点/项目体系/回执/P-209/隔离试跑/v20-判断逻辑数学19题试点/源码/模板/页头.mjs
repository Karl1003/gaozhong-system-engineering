export function renderHeader({ daysLeft, escapeHtml, stage, examDate, BASE_DATE, todayItems, scopeChips, six, subjectCards, nineTabs, ninePanels, e04Css, cssPage }) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>P-209 应试板块 · 六科作战台（考法 825 五区分层 v5.1）</title>
<meta name="p209-version" content="p209-exam-fusion/v5.1">
<style>${e04Css}</style>
<style>${cssPage}</style>
</head>
<body>
<div class="p2-top"><div class="p2-wrap">
  <header class="p2-head">
    <div>
      <p class="p2-eyebrow">P-209 应试板块 · 第二十九棒「回炉流水 · 板块按科 · 备份带筛选」v5.1 · 离线单文件</p>
      <h1 class="p2-title">应试 · 六科作战台 <span style="font-size:15px;font-weight:500;color:#5ad1e6;vertical-align:middle">考法 825 · 条条讲透 · 开口能讲</span></h1>
      <p class="p2-lead">五区分层作战台：总览四数 → 今日先清 → 开讲·自测 → 全库 825 → 审校·档案。每一条考法都带板块归属（36 个知识板块）、间隔回炉排期（达标 1 / 3 / 7 天，磕绊次日 +1 天）、薄弱板块 Top 5 / Top 10 / 全部 36 组 与筛选记忆，数字全部从本机数据实时派生。</p>
      <details class="p2-headmore"><summary>数据口径与 v4.8 基线说明（点开）</summary><p class="p2-lead">六科同构 · 每科九面卡 + P-206 考法 825 条「直击本质 v4.8」：原卡本义 825 条（逐字取 original.value 完整边界原句，含分号并列的多重边界整句）→ 名师本质句 825 条（全库 825/825 全覆盖；七科整科覆盖：语文 46/46、数学 76/76、英语 68/68、物理 363/363（必掌握 255/255）、化学 15/15、生物 251/251（必掌握 169/169）、未分科 6/6；编者据原卡提炼）→ 质量体检 825/825（去重 825、引号括号全配平、占位 0、33–129 字、中位 62 字、均值 64.9 字）→ 质量审校 244 条逐条通过（超 100 字长句 19 + 措辞变体 15 + 数值/定义抽查 10 + 第二批扩面 20 + 第三批扩面 20 + 第四批扩面 20 + 第五批扩面 20 + 第六批扩面 20 + 第七批扩面 20 + 第八批扩面 20 + 第九批扩面 20：数学三角函数/对数 10 + 物理力与圆周运动 10 + 第十批扩面 20：语文古诗文/语用/写作 10 + 英语听力/七选五/完形/写作 10 + 第十一批扩面 20：化学剩余 5 条全部补完 + 物理力学基础 15 条；0 缺陷）→ 按层级学：必掌握 572 / 掌握 149 / 了解 104 可一键筛选，每张卡写明「层级怎么用」→ 知识坐标 825（在哪儿 / 承上 / 启下 / 边界 / 层级）→ 题面怎么认 → 破题怎么走 → 哪里会丢分 → 母题怎么问 → 口述稿 825 条六段（收束段按层级讲清「这一条要学到什么程度」）/ 我先讲自测（按层级给 3 条达标线 + 3 条勾选 rubric，三条全勾才能点「我讲清楚了」；分层进度按 572/149/104 计数；「还卡住」把卡点细到具体 rubric 条目，写入本机「我的自测卡点」错因训练台：可按科看卡点（全部 / 语文 / 数学 / 英语 / 物理 / 化学 / 生物），按 Top 卡点筛选、只练卡点（按当前科限定）、卡点连讲（按当前科限定）、选科后两步确认「清空该科卡点」（只清该科还卡住标记，已讲出与今日战报保留）、全部视角两步确认「清空全部卡点」（只清全部还卡住标记，已讲出、自测记录与今日战报保留）、今日先清 3 条支持「全局 Top3 / 按科各 1 条」两种模式，清掉一条后自动从剩余卡点补位并在清单标「新补位」＋显示补位提示，新补位条目自动并入正在进行的连讲队列；今日清单与按科清单各自独立保存连讲队列，刷新后按当前模式分别续接，互不覆盖，重讲时显示上次卡在哪几条）；今日战报按本地日期记「今日已清 N 条 · 近 7 天 M 条」，展示近 7 天逐日柱状条（点任意一天柱，柱下展开当天已清明细；键盘 ← → / Home / End 切天、Esc 收起）与可折叠明细（保留 30 天流水），一键「复制今日小结」生成可粘贴的纯文本战报，另可一键「复制 Markdown 小结」带走带近 7 天表格、下一步先清与卡点按科分组的 Markdown 记录（标卡点即撤回该条）；学习档案可一键导出 JSON 备份（自测记录/卡点/连讲会话/今日流水）并可粘贴或选文件「导入合并」恢复；23 条字段编校 + 2 条引号修 + 4 条截断名修；不编题、不补写、不冒充应用已合入</p></details>
    </div>
    <div class="p2-src">阶段包 <code>回执/P-208/stage-pack.example.v0.json</code><br>今日计划 <code>回执/P-201/todayPlan.example.json</code><br>考法方法 <code>content/knowledge/exam-structured/</code></div>
  </header>
  <section class="p2-hero">
    <div class="p2-panel p2-count-panel">
      <h2>距期末考试</h2>
      <div class="p2-bigdays"><strong>${daysLeft === null ? '—' : daysLeft}</strong><span>天</span></div>
      <div class="p2-dates"><b>${escapeHtml(stage.name || '')}</b> · 考试日 ${escapeHtml(examDate)}（估计）<br>窗口 ${escapeHtml(stage.window?.start || '')} → ${escapeHtml(stage.window?.end || '')}<br>基准日 ${BASE_DATE} · 读 P-208 阶段包单一源</div>
      <span class="p2-est">估算 · 待学校通知</span>
    </div>
    <div class="p2-panel">
      <h2>今天先做（P-201 todayPlan 示例）</h2>
      <div id="p2-tasks">${todayItems}</div>
      <div class="p2-task-btns" id="p2-task-btns">
        <button type="button" class="p2-btn p2-btn--primary" id="p2-task-start">开始</button>
        <button type="button" class="p2-btn" id="p2-task-next">换一个</button>
        <button type="button" class="p2-btn p2-btn--ghost" id="p2-task-skip">先不做</button>
        <button type="button" class="p2-btn" id="p2-task-restore" hidden>恢复</button>
      </div>
      <p class="p2-task-note" id="p2-task-note"></p>
    </div>
    <div class="p2-panel">
      <h2>考试范围 / 过关线</h2>
      <div class="p2-scope-list">${scopeChips}</div>
      <div class="p2-stage-meta"><b>过关线</b>：${escapeHtml(stage.passLine?.section?.text || '')}<br><b>每日容量</b>：${escapeHtml(String(stage.budget?.capacityMinPerDay ?? '—'))} 分钟（最小可行 ${escapeHtml(String(stage.budget?.minViableMin ?? '—'))} 分钟）<br><b>口径</b>：范围只来自阶段包配置，不替学生补选科</div>
    </div>
  </section>
</div></div>
<main class="p2-wrap">
  <section class="p2-section" id="p2-sec-subjects">
    <div class="p2-sec-head"><div><h2>六科同构 · 每科最该补的 1 件事</h2><p>同一组件、同一套字段；六科九面共 ${six.summary.filledFaces} 面有据 / ${six.summary.gapFaces} 面缺口（缺口如实留空，不补写）</p></div><span class="p2-tag">数据源：六科九面样板数据 v0.1</span></div>
    <div class="p2-subject-grid">${subjectCards}</div>
  </section>
  <section class="p2-section" id="p2-sec-nine">
    <div class="p2-sec-head"><div><h2>题目九面解剖卡</h2><p>切科查看 · 每面标注来源/缺口 · 缺口面不给假内容</p></div></div>
    <div class="p2-tabs" id="p2-nine-tabs">${nineTabs}</div>
    ${ninePanels}
  </section>
`;
}
