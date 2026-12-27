/* stage-pack.js — 阶段包最小切片（WP-0 + WP-2，schema workbench/stage-pack/v1）
   口径：只存一份、只算一次。当前放：考试日估算、数学 4.4 这一节的范围、过关线、三支核心进度基线。
   源：盘点/守中致通-学习系统总体设计与改革方案-v2-20261227.md §4.2 + final-exam.js 估算日 + 00 §0 进度口径。
   版本：2026-12-27.3（RC-3 P0-1：passLine 补 requireRelearnPass／relearnWindowHours，去 unitId／levels；状态词表归内核） */
window.WB_STAGE_PACK = {
  schema: 'workbench/stage-pack/v1',
  id: 'g1-final-2027',
  name: '高一上期末',
  version: '2026-12-27.3',
  updated: '2026-12-27',
  window: {
    start: '2026-12-27',
    examDate: '2027-01-25',
    examDateLabel: '2027-01-25（周一）',
    examDateStatus: 'estimate',
    examDateNote: '估算 · 待学校通知',
    expectedRange: ['2027-01-19', '2027-01-29']
  },
  scope: {
    sections: {
      SX: {
        core: ['4.4 对数函数'],
        safe: ['4.5 函数应用']
      }
    }
  },
  slice: {
    unitId: 'SX-4-4',
    subjectCode: 'SX',
    subjectName: '数学',
    title: '4.4 对数函数',
    range: '人教 A 版必修一 4.4 对数函数（概念、图象与性质）',
    href: '#lesson/SX-4-4',
    items: [
      {
        id: 'SX-4-4-read',
        title: '读课本 4.4 + 例题，说出定义域与图象要点',
        shortTitle: '读课本 + 例题',
        kind: 'learn',
        minutes: 10
      },
      {
        id: 'SX-4-4-drill',
        title: '遮答案重做例题 + 基础题 5—8 道',
        shortTitle: '重做例题 + 基础题',
        kind: 'practice',
        minutes: 15
      }
    ],
    minLoop: {
      id: 'SX-4-4-min',
      title: '最小闭环：看 1 道例题，合书说出 1 条规则',
      shortTitle: '5 分钟最小闭环',
      kind: 'min-loop',
      minutes: 5
    },
    review: {
      id: 'SX-4-4-review',
      title: '复测：2 道基础题 + 默写对数运算法则',
      shortTitle: '到期复测',
      kind: 'review',
      minutes: 5
    }
  },
  passLine: {
    section: {
      text: '20 道基础题 ≥16（正确率 ≥80%）且错题回炉通过；自评不计',
      minAttempts: 20,
      minRatio: 0.8,
      requireRelearnPass: true,
      relearnWindowHours: 48,
      objectiveOnly: true
    }
  },
  branches: {
    baseline: {
      asOf: '2026-12-25',
      total: 112,
      learned: 47,
      note: '00 §0 核心进度基线；逐项打勾后更新'
    },
    sections: {
      label: '四科逐节',
      total: 82,
      subjects: [
        { code: 'SX', name: '数学', total: 24 },
        { code: 'WL', name: '物理', total: 27 },
        { code: 'HX', name: '化学', total: 12 },
        { code: 'SW', name: '生物', total: 19 }
      ]
    },
    yuwen: {
      label: '语文题型',
      total: 22,
      detail: '7 类题型 + 16 篇必背',
      note: '不按节打勾'
    },
    yingyu: {
      label: '英语题型',
      total: 8,
      detail: '7 类题型 + 198 词',
      note: '应用文 18 组 + 读后续写'
    }
  },
  budget: {
    defaultMin: 25,
    minViableMin: 5,
    levels: [5, 15, 25, 45, 90]
  }
};