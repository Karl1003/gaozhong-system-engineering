/* module: modules.index | M1 模块清单（today / status / methods / practice） */
(function (WB) {
  'use strict';
  WB.modules = WB.modules || {};
  WB.modules.index = [
    { id: 'board', title: '板块', route: '#board', kind: 'view', styleSlot: 'K1', version: '0.1.0' },
    { id: 'knowledge', title: '解行相应', route: '#knowledge', kind: 'view', styleSlot: 'K1', version: '1.0.0' },
    { id: 'figures', title: '配图库', route: '#figures', kind: 'view', styleSlot: 'K1', version: '1.0.0' },
    { id: 'topic', title: '专题', route: '#topic', kind: 'view', styleSlot: 'K1', version: '0.1.0' },
    { id: 'card', title: '知识卡', route: '#card', kind: 'view', styleSlot: 'K1', version: '1.1.0' },
    { id: 'periodic', title: '元素周期表', route: '#periodic', kind: 'view', styleSlot: 'K1', version: '1.0.0' },
    { id: 'toolbox', title: '工具箱', route: '#toolbox', kind: 'view', styleSlot: 'K2', version: '0.1.0' },
    { id: 'labkit', title: '实验目录与交互台', route: '#labkit', kind: 'view', styleSlot: 'K2', version: '1.0.0' },
    { id: 'build', title: '建设区', route: '#build', kind: 'view', styleSlot: 'K2', version: '1.0.0' },
    { id: 'practice', title: '真实题库', route: '#practice', kind: 'view', styleSlot: 'K1', version: '0.1.0' },
    { id: 'methods', title: '方法', route: '#methods', kind: 'view', styleSlot: 'K1', version: '1.0.0' },
    { id: 'status', title: '状态', route: '#status', kind: 'view', styleSlot: 'K2', version: '1.0.0' },
    { id: 'today', title: '今天', route: '#today', kind: 'view', styleSlot: 'K1', version: '1.2.0' },
    { id: 'lesson', title: '学习会话', route: '#lesson', kind: 'view', styleSlot: 'K1', version: '1.0.0' },
    { id: 'progress', title: '学情', route: '#progress', kind: 'view', styleSlot: 'K1', version: '4.13.0' },
    { id: 'subject', title: '学科', route: '#subject', kind: 'view', styleSlot: 'K1', version: '1.0.0' },
    { id: 'subview', title: '学科视图', route: '#subject', kind: 'view', styleSlot: 'K1', version: '1.0.0' },
    { id: 'lab', title: '实验与背诵', route: '#lab', kind: 'view', styleSlot: 'K1', version: '1.0.0' },
    { id: 'map', title: '图', route: '#map', kind: 'view', styleSlot: 'K1', version: '1.0.0' },
    { id: 'missing', title: '找不到', route: '#missing', kind: 'view', styleSlot: 'K1', version: '1.0.0' }
  ];
})(window.WB = window.WB || {});
