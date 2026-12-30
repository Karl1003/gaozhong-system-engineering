/* 生成物：由 scripts/build-architecture.mjs 从 contracts/module-contract.json 生成，不手改。 */
(function (WB) {
  'use strict';
  WB.ARCH = {
    schema: 'workbench/architecture-registry/v1',
    contractSchema: 'workbench/module-contract/v2',
    version: '6.2.1-M5D181',
    views: [
      { id: 'board', title: '板块', route: '#board', kind: 'view', styleSlot: 'K1', version: '0.1.0', owner: 'learning', layer: 'S2', entry: '#board' },
      { id: 'knowledge', title: '解行相应', route: '#knowledge', kind: 'view', styleSlot: 'K1', version: '1.0.0', owner: 'learning', layer: 'S2', entry: '#knowledge' },
      { id: 'figures', title: '配图库', route: '#figures', kind: 'view', styleSlot: 'K1', version: '1.0.0', owner: 'learning', layer: 'S2', entry: '#figures' },
      { id: 'topic', title: '专题', route: '#topic', kind: 'view', styleSlot: 'K1', version: '0.1.0', owner: 'learning', layer: 'S2', entry: '#topic' },
      { id: 'card', title: '知识卡', route: '#card/<id>', kind: 'view', styleSlot: 'K1', version: '1.1.0', owner: 'learning', layer: 'S2', entry: '#card/<id>' },
      { id: 'periodic', title: '元素周期表', route: '#periodic', kind: 'view', styleSlot: 'K1', version: '1.0.0', owner: 'learning', layer: 'S2', entry: '#periodic' },
      { id: 'toolbox', title: '巧传成范', route: '#toolbox', kind: 'view', styleSlot: 'K2', version: '0.2.0', owner: 'tooling', layer: 'S2', entry: '#toolbox' },
      { id: 'labkit', title: '实验目录与交互台', route: '#labkit', kind: 'view', styleSlot: 'K2', version: '1.0.0', owner: 'tooling', layer: 'S2', entry: '#labkit' },
      { id: 'build', title: '法依程式', route: '#build', kind: 'view', styleSlot: 'K2', version: '1.1.0', owner: 'governance', layer: 'S2', entry: '#build' },
      { id: 'practice', title: '真实题库', route: '#practice', kind: 'view', styleSlot: 'K1', version: '0.1.0', owner: 'learning', layer: 'S2', entry: '#practice' },
      { id: 'methods', title: '方法', route: '#methods', kind: 'view', styleSlot: 'K1', version: '1.0.0', owner: 'learning', layer: 'S2', entry: '#methods' },
      { id: 'status', title: '状态', route: '#status', kind: 'view', styleSlot: 'K2', version: '1.0.0', owner: 'governance', layer: 'S2', entry: '#status' },
      { id: 'today', title: '今天', route: '#today', kind: 'view', styleSlot: 'K1', version: '1.2.0', owner: 'shared', layer: 'S2', entry: '#today' },
      { id: 'lesson', title: '学习会话', route: '#lesson/<sec>', kind: 'view', styleSlot: 'K1', version: '1.0.0', owner: 'learning', layer: 'S2', entry: '#lesson/<sec>' },
      { id: 'progress', title: '学情', route: '#progress', kind: 'view', styleSlot: 'K1', version: '4.13.0', owner: 'shared', layer: 'S2', entry: '#progress' },
      { id: 'subject', title: '学科', route: '#subject/<code>', kind: 'view', styleSlot: 'K1', version: '1.0.0', owner: 'learning', layer: 'S2', entry: '#subject/<code>' },
      { id: 'subview', title: '学科视图', route: '#subject/<code>/<view>', kind: 'view', styleSlot: 'K1', version: '1.0.0', owner: 'learning', layer: 'S2', entry: '#subject/<code>/<view>' },
      { id: 'lab', title: '实验与背诵', route: '#lab/<id>', kind: 'view', styleSlot: 'K1', version: '1.0.0', owner: 'learning', layer: 'S2', entry: '#lab/<id>' },
      { id: 'map', title: '图', route: '#map', kind: 'view', styleSlot: 'K1', version: '1.0.0', owner: 'learning', layer: 'S2', entry: '#map' },
      { id: 'missing', title: '找不到', route: '#missing', kind: 'view', styleSlot: 'K1', version: '1.0.0', owner: 'shell', layer: 'S2', entry: '#missing' }
    ],
    staticViews: ['today', 'progress', 'methods', 'practice', 'periodic', 'knowledge', 'figures', 'topic', 'board', 'toolbox', 'labkit', 'build', 'status', 'map', 'lesson']
  };
})(window.WB = window.WB || {});
