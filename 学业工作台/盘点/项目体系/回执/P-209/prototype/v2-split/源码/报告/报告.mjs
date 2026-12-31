const EMPTY_EXAM_REPORT = {
  enabled: false,
  ok: false,
  reason: 'not-run',
  version: '',
  modules: { data: false, grade: false, storage: false, interface: false },
  source: '',
  questionCount: 0,
  objectiveCount: 0,
  subjectiveCount: 0,
  objectiveScore: 0,
  subjectiveScore: 0,
  totalScore: 0,
  methodCardCount: 0,
  sourceHashes: {}
};

function examReportOf(context) {
  const report = context.examPatch && context.examPatch.report;
  if (!report) return EMPTY_EXAM_REPORT;
  return {
    ...EMPTY_EXAM_REPORT,
    ...report,
    modules: { ...EMPTY_EXAM_REPORT.modules, ...(report.modules || {}) }
  };
}

export function createReport(context) {
  const { boardRowCounts, boardNamedCount, six, records, missingRows, meta, essenceStats, lectureStats, curationStats, coverageStats, qualityStats, qualityReview, bytes, sha256, examDate, daysLeft, BASE_DATE, countBySubject, sourceHashes } = context;
  const qualityReviewFile = '回执/P-209/prototype/v2/quality-review-v48.json';
  return {
  generatedAt: '2026-12-30',
  version: 'v5.1',
  schema: 'p209-exam-fusion/v5.1',
  review: {
    grades: ['good', 'hard'],
    gradeField: 'clearedLog.days[date][i].grade',
    ladder: [1, 3, 7],
    hardIntervalDays: 1,
    dueRule: 'latestGrade=hard → +1 天；否则按达标日数 1 / 3 / 7 天',
    flow: '今日回炉到期 → 弹层提示 → 我讲清楚了 / 讲得磕绊，明天再练 → 更新下次到期并实时刷新今日回炉数',
    flowCounts: '今日战报与 Markdown 战报每条追加「已清 N 次 / 达标 N 次」；总览回炉队列追加「未来 7 天」预告，昨天磕绊今天自动回到到期队列（磕绊复练）',
    flowRule: 'clearedLabel 从 clearedHistory 取 days.length / goodDays.length；reviewModel.future 按 daysUntil 升序；hard 最后档 +1 天'
  },
  boardPanorama: {
    ranges: ['5', '10', 'all'],
    allGroups: Object.keys(boardRowCounts).length,
    default: '5',
    subjectFilter: ['全部', '语文', '数学', '英语', '物理', '化学', '生物', '未分科'],
    note: '有卡点板块按卡点数→卡点率→必掌握数排名；全部 36 组含未分科 6 条；按科过滤可与 Top 5/Top 10/全部叠加'
  },
  filterMemory: {
    key: 'p209-lecture-view-v1',
    fields: ['cur', 'curLv', 'curBoard', 'search', 'onlyMiss', 'boardSubj'],
    restore: '刷新后恢复；无记忆时仍默认数学 76 条',
    backup: '备份 JSON 新增 view（version 1），导入合并时恢复筛选条件（res.view=1）'
  },
  workflow: {
    skill: 'p209-exam-workbench-evolution',
    gate: '回执/P-209/skills/p209-exam-workbench-evolution/scripts/round-gate.mjs',
    steps: ['读入口与状态', '只读源数据', '改构建器与校验', 'build + check-preview + 守卫 + relay --check', '截图验收、回执与提交']
  },
  layout: {
    zones: ['overview', 'today', 'learn', 'all', 'audit'],
    zoneLabels: { overview: '总览', today: '今日作战', learn: '开讲·自测', all: '全库 825', audit: '审校·档案' },
    defaultZone: 'overview',
    method: '五区 tablist（APG Tabs / roving tabindex）；总览 → 筛选 → 按需细节（Shneiderman）',
    boards: { named: boardNamedCount, total: Object.keys(boardRowCounts).length, rows: boardRowCounts }
  },
  dataLink: ['marks→六科进度/薄弱板块', 'marks+gaps→今日先清', 'clearedLog+marks→1/3/7 天回炉队列 + 未来 7 天预告', 'clearedHistory→今日战报已清/达标次数', 'boardId→薄弱板块榜（可按科过滤）/全库板块筛选', 'view→备份 JSON 迁移（cur/curLv/curBoard/search/onlyMiss/boardSubj）', 'talk 弹层↔同板块考法', 'todayCleared→Markdown 战报 YAML frontmatter'],
  borrow: [
    { name: 'FSRS 间隔重复', repo: 'open-spaced-repetition/fsrs4anki', license: 'MIT', stars: 4176, checkedAt: '2026-12-30', level: 'L3', adopted: '自写 1/3/7 天回炉队列，不引外部库，不冒充完整 FSRS' },
    { name: 'WAI-ARIA APG Tabs', repo: 'w3c/aria-practices', license: 'W3C 文档许可', checkedAt: '2026-12-30', level: 'L3', adopted: '五区 tablist + roving tabindex + ←→/Home/End' },
    { name: 'Shneiderman 视觉信息检索箴言', repo: '1996 IJHCS 论文', license: '学术引用', checkedAt: '2026-12-30', level: 'L2', adopted: '总览 → 缩放筛选 → 按需细节' },
    { name: 'Obsidian Daily Note 模板', repo: '社区模板惯例', license: '社区惯例（未复制模板文件）', checkedAt: '2026-12-30', level: 'L2', adopted: 'Markdown 战报 YAML frontmatter + 任务清单' },
    { name: 'Anthropic Skills 规范', repo: 'anthropics/skills', license: '多数子目录 Apache-2.0', checkedAt: '2026-12-30', level: 'L2', adopted: 'SKILL.md 规范产出 p209-selfcheck-coach 草案' },
    { name: '高考公开数据集（题源线索）', repo: 'OpenLMLab/GAOKAO-Bench 等', license: '见清单逐项', checkedAt: '2026-12-30', level: 'L1', adopted: '只登记为 P-206/P-402 题源线索，不内嵌版权题' }
  ],
  file: '回执/P-209/prototype/v2/index.html',
  bytes,
  sha256,
  baseDate: BASE_DATE,
  examDate,
  daysLeft,
  subjects: six.subjects.map((s) => ({ subject: s.subjectName, section: s.sectionId, filled: s.coverage.filled, gap: s.coverage.gap, methods: countBySubject[s.subjectName] || 0 })),
  examMethods: { total: records.length, missingRows, missingPlaceholders: meta.stats.stepsMissing * 2 + meta.stats.examplesMissing, essence: essenceStats, lecture: lectureStats, curation: curationStats, coverage: coverageStats, quality: qualityStats, qualityReview: { schema: qualityReview.schema, file: qualityReviewFile, summary: qualityReview.summary } },
  sourceHashes,
  examPatch: examReportOf(context),
  judgment: context.judgmentReport || { enabled: false, ok: true, reason: 'unavailable', source: '', sourceSha256: '', schema: '', version: '', count: 0, typeCount: 0, compositeCount: 0, linkedCompositeQuestions: 0, reviewStatus: '', modelCount: 0, modelSource: '', modelSourceSha256: '', modelSchema: '', modelVersion: '', modelLayerCount: 0, modelFamilyCount: 0, ids: [] },
  physicsJudgment: context.physicsJudgmentReport || { enabled: false, ok: true, reason: 'unavailable', source: '', sourceSha256: '', schema: '', version: '', count: 0, typeCount: 0, compositeCount: 0, linkedCompositeQuestions: 0, reviewStatus: '', modelCount: 0, modelSource: '', modelSourceSha256: '', modelSchema: '', modelVersion: '', modelLayerCount: 0, modelFamilyCount: 0, ids: [] },
  chemistryJudgment: context.chemistryJudgmentReport || { enabled: false, ok: true, reason: 'unavailable', source: '', sourceSha256: '', schema: '', version: '', count: 0, typeCount: 0, compositeCount: 0, linkedCompositeQuestions: 0, reviewStatus: '', modelCount: 0, modelSource: '', modelSourceSha256: '', modelSchema: '', modelVersion: '', modelLayerCount: 0, modelFamilyCount: 0, ids: [] },
  biologyJudgment: context.biologyJudgmentReport || { enabled: false, ok: true, reason: 'unavailable', source: '', sourceSha256: '', schema: '', version: '', count: 0, typeCount: 0, compositeCount: 0, linkedCompositeQuestions: 0, reviewStatus: '', modelCount: 0, modelSource: '', modelSourceSha256: '', modelSchema: '', modelVersion: '', modelLayerCount: 0, modelFamilyCount: 0, ids: [] },
  englishJudgment: context.englishJudgmentReport || { enabled: false, ok: true, reason: 'unavailable', source: '', sourceSha256: '', schema: '', version: '', count: 0, typeCount: 0, compositeCount: 0, linkedCompositeQuestions: 0, reviewStatus: '', modelCount: 0, modelSource: '', modelSourceSha256: '', modelSchema: '', modelVersion: '', modelLayerCount: 0, modelFamilyCount: 0, ids: [] },
  chineseJudgment: context.chineseJudgmentReport || { enabled: false, ok: true, reason: 'unavailable', source: '', sourceSha256: '', schema: '', version: '', count: 0, typeCount: 0, compositeCount: 0, linkedCompositeQuestions: 0, reviewStatus: '', modelCount: 0, modelSource: '', modelSourceSha256: '', modelSchema: '', modelVersion: '', modelLayerCount: 0, modelFamilyCount: 0, ids: [] }
  };
}
