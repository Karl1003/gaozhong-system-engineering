export function renderWorkbench({ coverageHtml, essenceStats, meta, methodChips, levelChips, methodRows, qualityReviewHtml, six, qualityStats, talkOptions, examCardHtml = '' }) {
  return `<section class="p2-section" id="p2-sec-methods">
    <div class="p2-sec-head"><div><h2>考法方法库 · 825 条 · 五区作战台</h2><p>先看总览，再清今日卡点；要讲一条去「开讲·自测」，要查全库去「全库 825」，审校与备份在「审校·档案」。五区支持鼠标或 ← → / Home / End 切换。</p></div><span class="p2-tag">v5.1 · 五区分层 · 36 板块互联 · 回炉流水次数＋次日预告 · 板块按科过滤 · 筛选随备份迁移</span></div>
    <div class="p2-zonebar">
      <div class="p2-zone-tabs" id="p2-zone-tabs" role="tablist" aria-label="考法作战台分区">
        <button type="button" role="tab" class="p2-ztab is-on" id="p2-ztab-overview" data-zone="overview" aria-selected="true" aria-controls="p2-zone-overview" tabindex="0"><b>总览</b><span>四数 · 六科 · 薄弱板块 · 回炉</span></button>
        <button type="button" role="tab" class="p2-ztab" id="p2-ztab-today" data-zone="today" aria-selected="false" aria-controls="p2-zone-today" tabindex="-1"><b>今日作战<em class="p2-zcount" id="p2-zbadge-today">卡点 0</em></b><span>先清 · 卡点 · 连讲 · 战报</span></button>
        <button type="button" role="tab" class="p2-ztab" id="p2-ztab-learn" data-zone="learn" aria-selected="false" aria-controls="p2-zone-learn" tabindex="-1"><b>开讲·自测<em class="p2-zcount">825</em></b><span>老师讲 · 我先讲 · 3 条达标线</span></button>
        <button type="button" role="tab" class="p2-ztab" id="p2-ztab-all" data-zone="all" aria-selected="false" aria-controls="p2-zone-all" tabindex="-1"><b>全库 825<em class="p2-zcount">825</em></b><span>筛选 · 层级 · 板块 · 原卡依据</span></button>
        <button type="button" role="tab" class="p2-ztab" id="p2-ztab-audit" data-zone="audit" aria-selected="false" aria-controls="p2-zone-audit" tabindex="-1"><b>审校·档案<em class="p2-zcount">244</em></b><span>244 条审校 · 备份恢复</span></button>
      </div>
      <div class="p2-zonehint" id="p2-zonehint">当前分区：总览 · ← → / Home / End 切区</div>
    </div>
    <section class="p2-zone" id="p2-zone-overview" role="tabpanel" aria-labelledby="p2-ztab-overview" data-zone-panel="overview">
      <div class="p2-ov">
        <div class="p2-ov-start" id="p2-ov-start">
          <span class="p2-ov-startlabel">从哪开始</span>
          <button type="button" class="p2-ovbtn p2-ovbtn--primary" data-ov-go="today">今日先清 <em id="p2-ov-start-today">0</em></button>
          <button type="button" class="p2-ovbtn" data-ov-go="learn">开讲一条</button>
          <button type="button" class="p2-ovbtn" data-ov-go="all">全库 825</button>
          <button type="button" class="p2-ovbtn" data-ov-go="audit">审校 244 条</button>
        </div>
        <div class="p2-ov-kpis">
          <div class="p2-ovkpi p2-ovkpi--ok"><b>已讲出</b><strong id="p2-ov-ok">0</strong><span>/ 825 · 开口讲清楚</span></div>
          <div class="p2-ovkpi p2-ovkpi--stuck"><b>还卡住</b><strong id="p2-ov-stuck">0</strong><span id="p2-ov-stuck-sub">暂无卡点 · 保持</span></div>
          <div class="p2-ovkpi"><b>今日已清</b><strong id="p2-ov-today">0</strong><span>条 · 近 7 天 <em id="p2-ov-week">0</em> 条</span></div>
          <div class="p2-ovkpi p2-ovkpi--due"><b>今日回炉</b><strong id="p2-ov-due">0</strong><span>条 · 间隔 1 / 3 / 7 天到期</span></div>
        </div>
        <div class="p2-ov-grid">
          <div class="p2-ovcard" id="p2-ov-card-subjects">
            <div class="p2-ovcard-head"><h3>六科进度分布</h3><span class="p2-ovskey">点一科 → 全库筛选</span></div>
            <div id="p2-ov-subjects"></div>
          </div>
          <div class="p2-ovcard" id="p2-ov-card-boards">
            <div class="p2-ovcard-head"><h3>薄弱板块</h3><div class="p2-ov-boardsbtns" id="p2-ov-boardtop" role="group" aria-label="薄弱板块显示范围"><button type="button" class="p2-obtn is-on" data-ov-boardtop="5" aria-pressed="true">Top 5</button><button type="button" class="p2-obtn" data-ov-boardtop="10" aria-pressed="false">Top 10</button><button type="button" class="p2-obtn" data-ov-boardtop="all" aria-pressed="false">全部 36 组</button></div></div>
            <p class="p2-ovnote" id="p2-ov-boardsum">按卡点数排名 · 点一板块 → 全库筛选</p>
            <div class="p2-ovsubjbar" id="p2-ov-boardsubj" role="group" aria-label="薄弱板块按科过滤"><button type="button" class="p2-obtn is-on" data-ov-board-subj="" aria-pressed="true">全部</button><button type="button" class="p2-obtn" data-ov-board-subj="语文" aria-pressed="false">语文</button><button type="button" class="p2-obtn" data-ov-board-subj="数学" aria-pressed="false">数学</button><button type="button" class="p2-obtn" data-ov-board-subj="英语" aria-pressed="false">英语</button><button type="button" class="p2-obtn" data-ov-board-subj="物理" aria-pressed="false">物理</button><button type="button" class="p2-obtn" data-ov-board-subj="化学" aria-pressed="false">化学</button><button type="button" class="p2-obtn" data-ov-board-subj="生物" aria-pressed="false">生物</button><button type="button" class="p2-obtn" data-ov-board-subj="未分科" aria-pressed="false">未分科</button></div>
            <div id="p2-ov-boards"></div>
          </div>
          <div class="p2-ovcard" id="p2-ov-card-review">
            <div class="p2-ovcard-head"><h3>间隔回炉队列</h3><span class="p2-ovskey">FSRS 思想 · 1 / 3 / 7 天 · 磕绊 +1 天</span></div>
            <p class="p2-ovnote">还卡住的走「今日先清」；已讲出的按达标次数排下一次回炉：首次 +1 天、第二次 +3 天、第三次起 +7 天。到期点「回炉」在弹层先讲一遍：讲清楚按新间隔排下一次、今日回炉数实时刷新；讲出来了但磕绊按 +1 天次日复练（本地流水派生，不引外部库，不冒充完整 FSRS 算法）。</p>
            <div id="p2-ov-review"></div>
          </div>
          <div class="p2-ovcard" id="p2-ov-card-borrow">
            <div class="p2-ovcard-head"><h3>开源借鉴 · 已消化</h3><span class="p2-ovskey">清单在 回执/P-209/开源借鉴/</span></div>
            <ul class="p2-ovborrow" id="p2-ov-borrow">
              <li><b>FSRS / 间隔重复</b>（MIT）→ 回炉间隔 1 / 3 / 7 天，自写轻量调度，不引依赖</li>
              <li><b>WAI-ARIA APG Tabs</b>（W3C）→ 五区分区 tablist + roving tabindex，← → / Home / End 切区</li>
              <li><b>Shneiderman 视觉信息检索箴言</b>（1996）→ 总览 → 筛选 → 按需细节</li>
              <li><b>Obsidian Daily Note 模板</b> → Markdown 战报 YAML frontmatter + 任务清单</li>
              <li><b>Anthropic Skills 规范</b>（Apache-2.0 示例）→ 产出 p209-selfcheck-coach/SKILL.md</li>
              <li><b>高考公开数据集</b>（GAOKAO-Bench 等）→ 只登记为 P-206 / P-402 题源线索，不内嵌版权题</li>
            </ul>
          </div>
          <div id="p2-ov-exam-slot">${examCardHtml}</div>
        </div>
        <div class="p2-ov-flow" id="p2-ov-flow">
          <span class="p2-ovstep">自测标记</span><i>→</i><span class="p2-ovstep">卡点 / 已讲出（好 · 磕绊）</span><i>→</i><span class="p2-ovstep">今日先清</span><i>→</i><span class="p2-ovstep">今日战报（已清/达标次数）</span><i>→</i><span class="p2-ovstep">间隔回炉 · 未来 7 天预告</span><i>→</i><span class="p2-ovstep">薄弱板块 · 按科过滤</span>
          <span class="p2-ovflowtail">所有数字从本地 marks / gaps / clearedLog（含三档评分 grade）与 825 行板块属性实时派生；筛选条件（含薄弱板块按科）本机记忆并随备份迁移</span>
        </div>
      </div>
    </section>
    <section class="p2-zone" id="p2-zone-today" role="tabpanel" aria-labelledby="p2-ztab-today" data-zone-panel="today" hidden>
      <p class="p2-ovnote" style="margin:2px 0 10px">今日只做三件事：看「今日先清」→ 点一条开讲 → 清掉后战报自动记一笔；卡点、连讲、7 天战报都在这一区。</p>
      <div id="p2-today-exam-slot">${examCardHtml}</div>
      <details class="p2-selfcheck" id="p2-selfcheck" open>
        <summary><b>我的自测卡点</b><span id="p2-gapstat" class="p2-gapstat">暂无卡点记录</span></summary>
        <div class="p2-drillbar"><button type="button" class="p2-drillbtn" id="p2-drill-start" aria-pressed="false">只练卡点 0 条</button><button type="button" class="p2-drillbtn" id="p2-drill-chain">卡点连讲</button><button type="button" class="p2-drillbtn p2-drillbtn--resume" id="p2-chain-resume" hidden>继续连讲</button><span class="p2-drillinfo" id="p2-drillinfo">卡点训练：先标记「还卡住」</span><span class="p2-gaptop" id="p2-gaptop"></span></div>
        <div class="p2-gapsubj" id="p2-gapsubj"></div>
        <div class="p2-gapconfirm" id="p2-gapconfirm" hidden></div>
        <div class="p2-gapmsg" id="p2-gapmsg" role="status" hidden></div>
        <div class="p2-chainprog" id="p2-chainprog">连讲进度：暂无卡点</div>
        <div class="p2-todaylog" id="p2-todaylog" data-today-cleared="0" data-week-cleared="0"><b>今日战报</b><span>今日已清 0 条 · 近 7 天 0 条</span><em>清掉一条会记在这里，明天从 0 开始。</em></div>
        <textarea class="p2-backuptext p2-todaylogtext" id="p2-todaylog-text" hidden aria-label="今日小结文本" placeholder="复制受限时，今日小结会出现在这里，可手动复制。"></textarea>
        <div class="p2-today3" id="p2-today3" hidden></div>
        <div class="p2-gaplist" id="p2-gaplist"><p class="p2-gapempty">先讲一条并标记「还卡住」，这里会记下卡在第几条 rubric，并可从卡点直接重讲。</p></div>
      </details>
    </section>
    <section class="p2-zone" id="p2-zone-learn" role="tabpanel" aria-labelledby="p2-ztab-learn" data-zone-panel="learn" hidden>
      <div class="p2-talkbar" id="p2-talkbar">
        <div class="p2-talkintro"><span class="p2-talkbadge">讲</span><div><b>老师即刻开讲</b><p>输入任意考法 / 知识点，点「开讲」：本质、识别、破题、易错、母题，一次讲透；还能合上讲稿自己先讲一遍。</p></div></div>
        <div class="p2-talkcontrols"><input id="p2-talkq" class="p2-talkq" type="search" list="p2-talklist" placeholder="输入知识点：交集运算 / 万有引力定律 / 氧化还原反应…" aria-label="输入考法开讲"><datalist id="p2-talklist">${talkOptions}</datalist><button type="button" class="p2-btn p2-btn--primary" id="p2-talkgo">开讲</button><button type="button" class="p2-btn" id="p2-talkrandom">随机开讲</button></div>
        <div class="p2-talkmeta"><span id="p2-progress">自测记录：已讲出 0 · 还卡住 0 · 未讲 825</span><span id="p2-lvprogress" class="p2-lvprogress">分层进度：必掌握 0 / 572 · 掌握 0 / 149 · 了解 0 / 104</span><span id="p2-talkbar-msg" class="p2-talkerr" role="status"></span><button type="button" id="p2-progress-reset">清空自测记录</button></div>
      </div>
    </section>
    <section class="p2-zone" id="p2-zone-all" role="tabpanel" aria-labelledby="p2-ztab-all" data-zone-panel="all" hidden>
      ${coverageHtml}
      <div class="p2-methods">
        <div class="p2-mkpis"><div class="p2-mkpi"><strong>825</strong><span>全量记录</span></div><div class="p2-mkpi"><strong>${essenceStats.withPath}/825</strong><span>本质讲透（原卡步骤 ${essenceStats.fromSteps} + 整理主线 ${essenceStats.curatedFallback}）</span></div><div class="p2-mkpi"><strong>${meta.stats.slices.total}</strong><span>结构切片（模板段 ${meta.stats.templateParts}）</span></div><div class="p2-mkpi"><strong>${meta.stats.maxSlice.length}</strong><span>最长单块（字）</span></div><div class="p2-mkpi"><strong>0</strong><span>超 120 字</span></div><div class="p2-mkpi"><strong>${meta.stats.stepsMissing * 2 + meta.stats.examplesMissing}</strong><span>缺失占位（步骤 13 / 模板 13 / 示例 192）</span></div></div>
        <div class="p2-mtool"><input id="p2-msearch" class="p2-msearch" type="search" placeholder="搜知识点、卡号、看板号或原文关键词…" aria-label="搜索考法"><div class="p2-mchips">${methodChips}</div><div class="p2-lvchips" id="p2-lvchips"><span class="p2-lvlabel">按层级</span>${levelChips}</div><label class="p2-mcheck"><input id="p2-mmissonly" type="checkbox"><span id="p2-mmiss-label">仅看有缺口</span></label><button type="button" class="p2-bchip" id="p2-btfilter-clear" hidden></button><span class="p2-mstat" id="p2-mstat"></span></div>
        <div class="p2-mbar"><span>点一行展开「老师讲透」＋「老师口述稿」＋六字段原卡依据 · 默认显示数学（与今日任务同科），可切六科、按层级或从总览点板块进入</span><span><button type="button" id="p2-openall">展开全部</button> <button type="button" id="p2-closeall">收起全部</button> <button type="button" id="p2-random">随机抽一条</button></span></div>
        <div id="p2-mempty" class="p2-mempty">没有匹配的记录，换个关键词或取消筛选。</div>
        ${methodRows.join('\n')}
      </div>
    </section>
    <section class="p2-zone" id="p2-zone-audit" role="tabpanel" aria-labelledby="p2-ztab-audit" data-zone-panel="audit" hidden>
      ${qualityReviewHtml}
      <div class="p2-ovcard" id="p2-audit-archive" style="margin-top:12px">
        <div class="p2-ovcard-head"><h3>学习档案备份</h3><span class="p2-ovskey">只存本机 · 不上传</span></div>
        <div class="p2-backupbar" id="p2-backupbar">
          <button type="button" id="p2-backup-export">导出备份</button>
          <button type="button" id="p2-backup-import">导入合并</button>
          <label class="p2-backupfile">选备份文件<input type="file" id="p2-backup-file" accept=".json,application/json" hidden></label>
          <span class="p2-backupmsg" id="p2-backup-msg" role="status">备份含自测记录、卡点、连讲队列与今日流水，只存本机。</span>
        </div>
        <textarea class="p2-backuptext" id="p2-backup-text" aria-label="备份 JSON 文本框" placeholder="点「导出备份」会在这里生成备份 JSON；恢复时把备份 JSON 粘贴到这里，再点「导入合并」。"></textarea>
      </div>
    </section>
  </section>
  <footer class="p2-foot">
    <div>数据来源：<code>回执/P-209/六科九面样板数据-v0.1.json</code>（六科 54 面，有据 ${six.summary.filledFaces} / 缺口 ${six.summary.gapFaces}）· <code>回执/P-208/stage-pack.example.v0.json</code> · <code>回执/P-201/todayPlan.example.json</code> · <code>content/knowledge/exam-structured/</code>（825 条，P-206 正式首棒）。</div>
    <details class="p2-footmore"><summary>边界与口径（点开）</summary><div>边界：本页是 P-209 第二十九棒「回炉流水·板块按科·备份带筛选」v5.1 离线样板（在 v5.0 第二十八棒基础上：① 今日战报与 Markdown 每条显示「已清 N 次 / 达标 N 次」；② 总览回炉队列新增未来 7 天预告，磕绊次日自动回到今天回炉（磕绊复练）；③ 薄弱板块 Top 5 / Top 10 / 全部 36 组支持按科过滤；④ 筛选记忆新增 boardSubj 并随备份 JSON 导出/导入迁移；v5.0 基线：① 回炉闭环（到期条弹层顶部提示「今天回炉」，讲清楚点「我讲清楚了」按达标 1/3/7 天更新下一次到期并实时刷新今日回炉数）；② 三档评分「我讲清楚了 / 讲得磕绊，明天再练 / 还卡住，再看一遍」，磕绊后按 +1 天次日复练，流水新增 grade 字段，战报与 Markdown 标（磕绊）；③ 薄弱板块 Top 5 / Top 10 / 全部 36 组 全景切换；④ 全库筛选（科 + 层级 + 板块 + 搜索 + 仅看缺口）本机记忆、刷新后恢复；⑤ 新增经验 Skill p209-exam-workbench-evolution 与一键工作流 round-gate.mjs；v4.9 基线：① 五区分层信息布局 总览 / 今日作战 / 开讲·自测 / 全库 825 / 审校·档案；② 825 条考法接上 36 个知识板块，薄弱板块榜、板块筛选、弹层同板块联动；③ 间隔回炉 1 / 3 / 7 天；④ 开源借鉴：FSRS 间隔思想、WAI-ARIA APG Tabs、Shneiderman 视觉信息检索箴言、Obsidian Daily Note 模板、Anthropic Skills 规范、高考公开数据集题源线索；⑤ Markdown 战报加 YAML frontmatter 与任务清单。v4.8 基线：原卡本义 825 条逐字取原卡 original.value 完整边界原句（540 条含分号的多重边界已整句还原，原 v3.3 截到分号前）；名师本质句 825 条为编者据原卡定位提炼，不冒充原文，全库 825/825 全覆盖（其中必掌握层 572/572 全覆盖），质量体检 825/825 全检：去重 825、引号括号全配平、无占位、长度 ${qualityStats.minLen}–${qualityStats.maxLen} 字（中位 ${qualityStats.medianLen} 字）；人工事实审校 244 条（超 100 字长句 19 + v3.6 新增措辞变体 15 + 数值/定义抽查 10 + 第二批扩面 20 + 第三批扩面 20：化学公式/定义 10 + 英语语法/方法 10 + 第四批扩面 20：物理电磁学公式/概念 10 + 数学公式/定理/定义 10 + 第五批扩面 20：生物概念/结构 10 + 语文阅读方法 10 + 第六批扩面 20：物理力学概念/规律 10 + 英语阅读方法/语篇 10 + 第七批扩面 20：数学集合/函数/区间 10 + 生物分子/细胞 10 + 第八批扩面 20：数学函数/不等式 10 + 语文阅读与写作 10 + 第九批扩面 20：数学三角函数/对数 10 + 物理力与圆周运动 10 + 第十批扩面 20：语文古诗文/语用/写作 10 + 英语听力/七选五/完形/写作 10 + 第十一批扩面 20：化学剩余 5 条全部补完（0004/0009/0012/0013/0014）+ 物理力学基础 15 条）逐条通过、0 缺陷，其余 581 条为结构全检、未逐条专家复审；按层级学：必掌握 572 / 掌握 149 / 了解 104，可一键筛选，原卡层级为 必掌握/掌握/了解 三档；口述稿 825 条收束段按层级补「学到什么程度」，自测弹层按层级生成 3 条达标线 + 3 条 rubric，三条全勾才可标记已讲出，并带分层进度；标记「还卡住」会记录未勾的 rubric 条目，显示在「我的自测卡点」错因训练台，支持按科看卡点（全部 / 语文 / 数学 / 英语 / 物理 / 化学 / 生物，只练卡点与卡点连讲按当前科限定，选科后两步确认清空该科卡点、全部视角两步确认清空全部卡点并保留已讲出与自测记录）、按 Top 卡点筛选、只练卡点、卡点连讲、今日先清 3 条（全局 Top3 / 按科各 1 条两种模式，必掌握优先 → 缺口多优先 → 最近卡住优先），清掉一条后自动从剩余卡点补位并标「新补位」＋提示补位条目，新补位条目自动并入正在进行的连讲队列，今日清单与按科清单各自独立保存连讲队列、刷新后按当前模式分别续接互不覆盖，重讲时显示上次卡在哪几条；今日战报按本地日期记「今日已清 N 条 · 近 7 天 M 条」并列出今日已清条目，展示近 7 天逐日柱状条（点任意一天柱，柱下展开当天已清明细；键盘 ← → / Home / End 切天、Esc 收起）与可折叠明细（保留 30 天流水），一键「复制今日小结」生成可粘贴的纯文本战报，另可一键「复制 Markdown 小结」生成含近 7 天每日表格、下一步先清、卡点按科分组的 Markdown 学习记录，标「还卡住」会撤回该条；备份与恢复把自测记录、卡点、双会话队列、今日流水与筛选视图（view version 1，含 boardSubj）合成一份 JSON，可下载或复制文本框，并粘贴或选文件「导入合并」，只在本机读写、不上传；知识坐标 825 条逐字取原卡 original.value；21 条误切/丢项 + 2 条引号不配 + 4 条截断名在展示层编校修并逐项核源（共 29 条记录，其中 4 条截断名另计），P-206/P-402 源文件未改待回填），不改应用、不改题库、不代 P-400 准入；题源在隔离区的仍标隔离区；WL-3-4 的两面缺口如实留空；应用合入仍归 P-300/主线；自测记录与卡点只存本机浏览器，不上传。</div></details>
  </footer>
</main>
`;
}
