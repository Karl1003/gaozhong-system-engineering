/* module: modules.index | M1 模块清单（today / status / methods / practice） */
(function (WB) {
  'use strict';
  WB.modules = WB.modules || {};
  WB.modules.index = [
    { id: 'board', title: '板块', route: '#board', kind: 'view', styleSlot: 'K1', version: '0.1.0' },
    { id: 'knowledge', title: '解行相应', route: '#knowledge', kind: 'view', styleSlot: 'K1', version: '1.0.0' },
    { id: 'card', title: '知识卡', route: '#card', kind: 'view', styleSlot: 'K1', version: '1.0.0' },
    { id: 'periodic', title: '元素周期表', route: '#periodic', kind: 'view', styleSlot: 'K1', version: '1.0.0' },
    { id: 'toolbox', title: '工具箱', route: '#toolbox', kind: 'view', styleSlot: 'K2', version: '0.1.0' },
    { id: 'build', title: '建设区', route: '#build', kind: 'view', styleSlot: 'K2', version: '1.0.0' },
    { id: 'practice', title: '练习', route: '#practice', kind: 'view', styleSlot: 'K1', version: '0.1.0' },
    { id: 'methods', title: '方法', route: '#methods', kind: 'view', styleSlot: 'K1', version: '1.0.0' },
    { id: 'status', title: '状态', route: '#status', kind: 'view', styleSlot: 'K2', version: '1.0.0' },
    { id: 'today', title: '今天', route: '#today', kind: 'view', styleSlot: 'K1', version: '1.0.0' }
  ];
})(window.WB = window.WB || {});
