(function () {
  window.WBSOUND = {
    version: 'sound-policy-v1',
    assets: { uiBase: 'assets/audio/ui/', bgmBase: 'assets/audio/bgm/' },
    ui: {
      coldlight: {
        select: '音效-轨道控制-界面-轻触.wav',
        confirm: '音效-轨道控制-界面-确认.wav',
        panel: '音效-轨道控制-界面-面板打开.wav',
        'panel-open': '音效-轨道控制-界面-面板打开.wav',
        'panel-close': '音效-轨道控制-界面-面板关闭.wav',
        complete: '音效-轨道控制-界面-完成.wav',
        alert: '音效-轨道控制-界面-告警.wav',
        nav: '音效-轨道控制-界面-导航.wav'
      },
      soviet: {
        select: '音效-苏维埃波-界面-轻触.wav',
        confirm: '音效-苏维埃波-界面-确认.wav',
        panel: '音效-苏维埃波-界面-面板打开.wav',
        'panel-open': '音效-苏维埃波-界面-面板打开.wav',
        'panel-close': '音效-苏维埃波-界面-面板关闭.wav',
        complete: '音效-苏维埃波-界面-完成.wav',
        alert: '音效-苏维埃波-界面-告警.wav',
        nav: '音效-苏维埃波-界面-导航.wav'
      }
    },
    sfx: {
      levels: {
        coldlight: { off: 0, low: 0.22, mid: 0.32, high: 0.42 },
        soviet: { off: 0, low: 0.26, mid: 0.38, high: 0.5 }
      },
      peaksDb: {
        coldlight: { select: -25, confirm: -19, panel: -21, complete: -17, alert: -18, nav: -22 },
        soviet: { select: -23, confirm: -16, panel: -19, complete: -15, alert: -16, nav: -20 }
      },
      concurrency: { coldlight: 2, soviet: 1 },
      throttleMs: {
        coldlight: { select: 80, other: 150 },
        soviet: { select: 120, other: 180 }
      },
      bgmDuck: {
        coldlight: { db: -2, ms: 250 },
        soviet: { db: -3, ms: 400 }
      },
      reducedMotion: {
        coldlight: { allowed: ['confirm', 'alert'], factor: 0.5 },
        soviet: { allowed: [], factor: 0 }
      }
    },
    recitation: {
      tracks: {
        YW: { coldlight: 'recite-yw-coldlight', soviet: 'recite-yw-soviet' },
        YY: { coldlight: 'recite-yy-coldlight', soviet: 'recite-yy-soviet' }
      },
      sfx: {
        coldlight: {
          open: '音效-轨道控制-必背-开页.wav',
          page: '音效-轨道控制-必背-翻页.wav',
          read: '音效-轨道控制-必背-朗读开始.wav',
          mark: '音效-轨道控制-必背-已背确认.wav'
        },
        soviet: {
          open: '音效-苏维埃波-必背-开页.wav',
          page: '音效-苏维埃波-必背-翻页.wav',
          read: '音效-苏维埃波-必背-朗读开始.wav',
          mark: '音效-苏维埃波-必背-已背确认.wav'
        }
      },
      peaksDb: {
        coldlight: { open: -25, page: -29, read: -24, mark: -20 },
        soviet: { open: -23, page: -27, read: -22, mark: -18 }
      },
      throttleMs: 110
    },
    bgm: {
      levelMul: { off: 0, low: 0.6, mid: 0.8, high: 1 },
      maxGain: 1,
      tracks: [
        { id: 'classical-mozart-nacht', base: 'coldlight', label: '轨道控制 · BGM · 莫扎特《G大调弦乐小夜曲》', file: 'BGM-轨道控制-莫扎特-弦乐小夜曲.ogg', gainDb: -10, loop: true, crossfade: true },
        { id: 'classical-mozart-piano', base: 'coldlight', label: '轨道控制 · BGM · 莫扎特《C大调钢琴奏鸣曲》K.545', file: 'BGM-轨道控制-莫扎特-钢琴奏鸣曲K545.ogg', gainDb: -8.1, loop: true, crossfade: true },
        { id: 'classical-moonlight', base: 'coldlight', label: '轨道控制 · BGM · 贝多芬《月光奏鸣曲》第一乐章', file: 'BGM-轨道控制-贝多芬-月光奏鸣曲.ogg', gainDb: -12.4, loop: true, crossfade: true },
        { id: 'classical-ode', base: 'coldlight', label: '轨道控制 · BGM · 贝多芬《欢乐颂》', file: 'BGM-轨道控制-贝多芬-欢乐颂.ogg', gainDb: -14.6, loop: true, crossfade: true },
        { id: 'classical-elise', base: 'coldlight', label: '轨道控制 · BGM · 贝多芬《致爱丽丝》', file: 'BGM-轨道控制-贝多芬-致爱丽丝.ogg', gainDb: -13.6, loop: true, crossfade: true },
        { id: 'classical-beethoven-5', base: 'coldlight', label: '轨道控制 · BGM · 贝多芬《第五交响曲·命运》', file: 'BGM-轨道控制-贝多芬-第五交响曲命运.ogg', gainDb: -14.2, loop: true, crossfade: true },
        { id: 'classical-wagner-pilgrim', base: 'coldlight', label: '轨道控制 · BGM · 瓦格纳《唐豪瑟》朝圣者合唱', file: 'BGM-轨道控制-瓦格纳-朝圣者合唱.ogg', gainDb: -14.6, loop: true, crossfade: true },
        { id: 'classical-wagner-valkyrie', base: 'coldlight', label: '轨道控制 · BGM · 瓦格纳《女武神的骑行》', file: 'BGM-轨道控制-瓦格纳-女武神的骑行.ogg', gainDb: -11.8, loop: true, crossfade: true },
        { id: 'classical-newworld', base: 'coldlight', label: '轨道控制 · BGM · 德沃夏克《自新大陆》念故乡', file: 'BGM-轨道控制-德沃夏克-自新大陆念故乡.ogg', gainDb: -10.5, loop: true, crossfade: true },
        { id: 'classical-swan', base: 'coldlight', label: '轨道控制 · BGM · 柴可夫斯基《天鹅湖》', file: 'BGM-轨道控制-柴可夫斯基-天鹅湖.ogg', gainDb: -13.3, loop: true, crossfade: true },
        { id: 'classical-spring', base: 'coldlight', label: '轨道控制 · BGM · 施特劳斯《春之声圆舞曲》', file: 'BGM-轨道控制-施特劳斯-春之声圆舞曲.ogg', gainDb: -11.8, loop: true, crossfade: true },
        { id: 'classical-radetzky', base: 'coldlight', label: '轨道控制 · BGM · 施特劳斯《拉德斯基进行曲》', file: 'BGM-轨道控制-施特劳斯-拉德斯基进行曲.ogg', gainDb: -14.4, loop: true, crossfade: true },
        { id: 'classical-dawn', base: 'coldlight', label: '轨道控制 · BGM · 原创《黎明序章》（管弦）', file: 'BGM-轨道控制-原创-黎明序章.ogg', gainDb: -15, loop: true, crossfade: true },
        { id: 'recite-yw-coldlight', base: 'coldlight', label: '轨道控制 · 必背配乐 · 语文《吟诵室内乐》', file: 'BGM-轨道控制-必背语文-吟诵室内乐.ogg', gainDb: -15, loop: true, crossfade: true },
        { id: 'recite-yy-coldlight', base: 'coldlight', label: '轨道控制 · 必背配乐 · 英语《大提琴与钢琴》', file: 'BGM-轨道控制-必背英语-大提琴与钢琴.ogg', gainDb: -13.9, loop: true, crossfade: true },
        { id: 'coldlight-sector', base: 'coldlight', label: '轨道控制 · BGM（旧版）· 主界面环境', file: 'BGM-轨道控制-旧版-主界面环境.ogg', gainDb: 0, loop: true, crossfade: true },
        { id: 'coldlight-pulse', base: 'coldlight', label: '轨道控制 · BGM（旧版）· 做题脉冲', file: 'BGM-轨道控制-旧版-做题脉冲.ogg', gainDb: -0.5, loop: true, crossfade: true },
        { id: 'coldlight-data-packet', base: 'coldlight', label: '轨道控制 · BGM（旧版）· 建设区控制台', file: 'BGM-轨道控制-旧版-建设区控制台.ogg', gainDb: -13.5, loop: true, crossfade: false },
        { id: 'soviet-katyusha', base: 'soviet', label: '苏维埃波 · BGM · 喀秋莎（器乐）', file: 'BGM-苏维埃波-喀秋莎.ogg', gainDb: -12.8, loop: true, crossfade: true },
        { id: 'soviet-moscow-nights', base: 'soviet', label: '苏维埃波 · BGM · 莫斯科郊外的晚上（器乐）', file: 'BGM-苏维埃波-莫斯科郊外的晚上.ogg', gainDb: -9.9, loop: true, crossfade: true },
        { id: 'soviet-slavianka', base: 'soviet', label: '苏维埃波 · BGM · 斯拉夫女人的告别（器乐）', file: 'BGM-苏维埃波-斯拉夫女人的告别.ogg', gainDb: -15.3, loop: true, crossfade: true },
        { id: 'soviet-internationale', base: 'soviet', label: '苏维埃波 · BGM · 国际歌（器乐）', file: 'BGM-苏维埃波-国际歌.ogg', gainDb: -13.9, loop: true, crossfade: true },
        { id: 'soviet-sacred-war', base: 'soviet', label: '苏维埃波 · BGM · 神圣的战争（器乐）', file: 'BGM-苏维埃波-神圣的战争.ogg', gainDb: -14.8, loop: true, crossfade: true },
        { id: 'soviet-kalinka', base: 'soviet', label: '苏维埃波 · BGM · 卡林卡（器乐）', file: 'BGM-苏维埃波-卡林卡.ogg', gainDb: -15.3, loop: true, crossfade: true },
        { id: 'soviet-red-army', base: 'soviet', label: '苏维埃波 · BGM · 红军进行曲（原创）', file: 'BGM-苏维埃波-红军进行曲.ogg', gainDb: -14.6, loop: true, crossfade: true },
        { id: 'soviet-machines', base: 'soviet', label: '苏维埃波 · BGM（旧版）· 总览与任务看板', file: 'BGM-苏维埃波-旧版-总览与任务看板.ogg', gainDb: -14, loop: true, crossfade: false },
        { id: 'soviet-streets', base: 'soviet', label: '苏维埃波 · BGM（旧版）· 夜读', file: 'BGM-苏维埃波-旧版-夜读.ogg', gainDb: -14.5, loop: true, crossfade: false },
        { id: 'soviet-march', base: 'soviet', label: '苏维埃波 · BGM · 结算短段（仅播一次）', file: 'BGM-苏维埃波-结算短段-仅播一次.ogg', gainDb: -14, loop: false, crossfade: false, maxGain: 0.25, maxSeconds: 30, noDuringNarration: true },
        { id: 'recite-yw-soviet', base: 'soviet', label: '苏维埃波 · 必背配乐 · 语文《巴扬抒情》', file: 'BGM-苏维埃波-必背语文-巴扬抒情.ogg', gainDb: -11.7, loop: true, crossfade: true },
        { id: 'recite-yy-soviet', base: 'soviet', label: '苏维埃波 · 必背配乐 · 英语《抒情圆舞曲》', file: 'BGM-苏维埃波-必背英语-抒情圆舞曲.ogg', gainDb: -14.1, loop: true, crossfade: true }
      ]
    },
    events: {
      select: ['filter-method', 'filter-subject', 'filter-tool', 'bibei-filter', 'periodic-cat', 'periodic-focus', 'review-skip', 'start-review', 'sec-toggle', 'toggle-kn-browse', 'taxonomy-mode', 'toggle-pin', 'unpin'],
      confirm: ['add-task', 'save-task', 'qn-save', 'qn-export', 'export-board', 'export-card', 'bibei-mark', 'review-remember', 'plan-add', 'plan-to-task', 'plan-to-tasks', 'task-done', 'rec-to-task', 'carry-task', 'carry-all', 'method-to-task', 'toggle-task', 'plan-toggle'],
      complete: ['review-finished', 'batch-finished', 'settlement-done'],
      alert: ['action-rejected', 'qn-del', 'delete-task', 'plan-del'],
      nav: ['open-knowledge', 'open-toolbox', 'open-build', 'back-today', 'open-subject', 'open-subview', 'open-map', 'open-method', 'open-tool', 'open-lab', 'open-topic', 'open-table', 'next-method', 'logic-jump', 'focus-next']
    }
  };
})();