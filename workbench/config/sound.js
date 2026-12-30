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
      flow: 'rotate',
      longSec: 240,
      crossfadeSec: { long: 8, song: 5, cue: 4 },
      preloadSec: 15,
      levelMul: { off: 0, low: 0.6, mid: 0.8, high: 1 },
      maxGain: 1,
      tracks: [
        { id: 'classical-beethoven-5', base: 'coldlight', label: '轨道控制 · BGM · 贝多芬《第五交响曲·命运》第一乐章（伦敦交响乐团）', file: 'BGM-轨道控制-贝多芬-第五交响曲命运.ogg', gainDb: -11.6, leadIn: 1.34, loop: true, crossfade: true, composer: '贝多芬', performer: '伦敦交响乐团', duration: 494.9, lufs: -15.5, peak: -1.2, tags: ['古典', '交响', '命运'], source: '网易云音乐 · 2722501460', scene: '状态 / 默认' },
        { id: 'classical-moonlight', base: 'coldlight', label: '轨道控制 · BGM · 贝多芬《月光奏鸣曲》第一乐章（钢琴）', file: 'BGM-轨道控制-贝多芬-月光奏鸣曲.ogg', gainDb: -12, leadIn: 2.07, loop: true, crossfade: true, composer: '贝多芬', performer: 'Linna Lee', duration: 392.2, lufs: -15.1, peak: -1.3, tags: ['古典', '钢琴', '月光'], source: '网易云音乐 · 1977930004', scene: '阅读（夜）' },
        { id: 'classical-mozart-40', base: 'coldlight', label: '轨道控制 · BGM · 莫扎特《第40交响曲》第一乐章（伦敦爱乐）', file: 'BGM-轨道控制-莫扎特-第40交响曲第一乐章.ogg', gainDb: -11.4, leadIn: 0.26, loop: true, crossfade: true, composer: '莫扎特', performer: '伦敦爱乐乐团 / Alfred Scholz', duration: 585.2, lufs: -15.7, peak: -1.3, tags: ['古典', '交响'], source: '网易云音乐 · 536265884', scene: '做题' },
        { id: 'classical-mozart-nacht', base: 'coldlight', label: '轨道控制 · BGM · 莫扎特《G大调弦乐小夜曲》K.525（卡拉扬）', file: 'BGM-轨道控制-莫扎特-弦乐小夜曲.ogg', gainDb: -11, leadIn: 0.45, loop: true, crossfade: true, composer: '莫扎特', performer: '卡拉扬', duration: 356.5, lufs: -16.1, peak: -1.1, tags: ['古典', '弦乐', '小夜曲'], source: '网易云音乐 · 22483788', scene: '今日 / 阅读（昼）' },
        { id: 'classical-swan', base: 'coldlight', label: '轨道控制 · BGM · 柴可夫斯基《天鹅湖》场景（伦敦交响乐团）', file: 'BGM-轨道控制-柴可夫斯基-天鹅湖.ogg', gainDb: -13.2, leadIn: 0.4, loop: true, crossfade: true, composer: '柴可夫斯基', performer: '伦敦交响乐团', duration: 154.3, lufs: -13.9, peak: -1.2, tags: ['古典', '芭蕾', '天鹅湖'], source: '网易云音乐 · 2725947397', scene: '工具箱' },
        { id: 'classical-nutcracker', base: 'coldlight', label: '轨道控制 · BGM · 柴可夫斯基《胡桃夹子》花之圆舞曲（卡拉扬）', file: 'BGM-轨道控制-柴可夫斯基-胡桃夹子花之圆舞曲.ogg', gainDb: -12.7, leadIn: 1.42, loop: true, crossfade: true, composer: '柴可夫斯基', performer: '柏林爱乐 / 卡拉扬', duration: 425.7, lufs: -14.4, peak: -1, tags: ['古典', '芭蕾', '圆舞曲'], source: '网易云音乐 · 550655117', scene: '学情' },
        { id: 'classical-wagner-valkyrie', base: 'coldlight', label: '轨道控制 · BGM · 瓦格纳《女武神的骑行》（伦敦交响乐团）', file: 'BGM-轨道控制-瓦格纳-女武神的骑行.ogg', gainDb: -10, leadIn: 2.05, loop: true, crossfade: true, composer: '瓦格纳', performer: '伦敦交响乐团', duration: 315.9, lufs: -17.1, peak: -2.9, tags: ['古典', '歌剧', '史诗'], source: '网易云音乐 · 2722502215', scene: '建设区' },
        { id: 'classical-canon', base: 'coldlight', label: '轨道控制 · BGM · 帕赫贝尔《D大调卡农》（钢琴）', file: 'BGM-轨道控制-帕赫贝尔-卡农.ogg', gainDb: -12.4, leadIn: 0.85, loop: true, crossfade: true, composer: '帕赫贝尔', performer: '古典钢琴（未具名）', duration: 186, lufs: -14.7, peak: -1.4, tags: ['古典', '钢琴', '卡农'], source: '网易云音乐 · 1332458091', scene: '实验 / 背诵备用' },
        { id: 'recite-yw-coldlight', base: 'coldlight', label: '轨道控制 · 必背配乐 · 语文《吟诵室内乐》', file: 'BGM-轨道控制-必背语文-吟诵室内乐.ogg', gainDb: -15, leadIn: 0.06, loop: true, crossfade: true },
        { id: 'recite-yy-coldlight', base: 'coldlight', label: '轨道控制 · 必背配乐 · 英语《大提琴与钢琴》', file: 'BGM-轨道控制-必背英语-大提琴与钢琴.ogg', gainDb: -13.9, leadIn: 0.9, loop: true, crossfade: true },
        { id: 'coldlight-sector', base: 'coldlight', label: '轨道控制 · BGM（旧版）· 主界面环境', file: 'BGM-轨道控制-旧版-主界面环境.ogg', gainDb: 0, leadIn: 1.72, loop: true, crossfade: true },
        { id: 'coldlight-pulse', base: 'coldlight', label: '轨道控制 · BGM（旧版）· 做题脉冲', file: 'BGM-轨道控制-旧版-做题脉冲.ogg', gainDb: -0.5, leadIn: 3.74, loop: true, crossfade: true },
        { id: 'coldlight-data-packet', base: 'coldlight', label: '轨道控制 · BGM（旧版）· 建设区控制台', file: 'BGM-轨道控制-旧版-建设区控制台.ogg', gainDb: -13.5, leadIn: 0, loop: true, crossfade: true },
        { id: 'soviet-katyusha', base: 'soviet', label: '苏维埃波 · BGM · 喀秋莎（军乐·器乐）', file: 'BGM-苏维埃波-喀秋莎.ogg', gainDb: -11.9, leadIn: 1.05, loop: true, crossfade: true, composer: '布兰特尔', performer: '中国人民解放军军乐团', duration: 167.9, lufs: -15.2, peak: -1.2, tags: ['苏俄', '军乐', '进行曲'], source: '网易云音乐 · 395175', scene: '今日 / 阅读（昼）' },
        { id: 'soviet-slavianka', base: 'soviet', label: '苏维埃波 · BGM · 斯拉夫女人的告别（军乐·器乐）', file: 'BGM-苏维埃波-斯拉夫女人的告别.ogg', gainDb: -11.3, leadIn: 0.32, loop: true, crossfade: true, composer: '阿加普金', performer: '俄罗斯军乐团', duration: 161.8, lufs: -15.8, peak: -1.6, tags: ['苏俄', '军乐', '进行曲'], source: '网易云音乐 · 28949806', scene: '建设区' },
        { id: 'soviet-army-march', base: 'soviet', label: '苏维埃波 · BGM · 苏军进行曲（军乐·器乐）', file: 'BGM-苏维埃波-苏军进行曲.ogg', gainDb: -11.1, leadIn: 1.1, loop: true, crossfade: true, composer: '—', performer: '中国人民解放军军乐团', duration: 181.2, lufs: -16, peak: -2.1, tags: ['苏俄', '军乐', '进行曲'], source: '网易云音乐 · 395166', scene: '建设区 / 轮播' },
        { id: 'soviet-stalingrad', base: 'soviet', label: '苏维埃波 · BGM · 献给斯大林格勒的英雄们（军乐·器乐）', file: 'BGM-苏维埃波-献给斯大林格勒的英雄们.ogg', gainDb: -11.4, leadIn: 0.33, loop: true, crossfade: true, composer: '—', performer: '俄罗斯军乐团', duration: 216.6, lufs: -15.7, peak: -1, tags: ['苏俄', '军乐', '进行曲'], source: '网易云音乐 · 28949815', scene: '学情' },
        { id: 'soviet-black-sea', base: 'soviet', label: '苏维埃波 · BGM · 黑海海军进行曲（军乐·器乐）', file: 'BGM-苏维埃波-黑海海军进行曲.ogg', gainDb: -11.2, leadIn: 1.03, loop: true, crossfade: true, composer: '—', performer: '中国人民解放军军乐团', duration: 216.3, lufs: -15.9, peak: -1.3, tags: ['苏俄', '军乐', '进行曲'], source: '网易云音乐 · 395168', scene: '工具箱' },
        { id: 'soviet-guards-glory', base: 'soviet', label: '苏维埃波 · BGM · 光荣的近卫军（军乐·器乐）', file: 'BGM-苏维埃波-光荣的近卫军.ogg', gainDb: -11.1, leadIn: 1.03, loop: true, crossfade: true, composer: '—', performer: '中国人民解放军军乐团', duration: 321.8, lufs: -16, peak: -1.7, tags: ['苏俄', '军乐', '进行曲'], source: '网易云音乐 · 395150', scene: '默认' },
        { id: 'soviet-guards-cavalry', base: 'soviet', label: '苏维埃波 · BGM · 近卫军骑兵进行曲（军乐·器乐）', file: 'BGM-苏维埃波-近卫军骑兵进行曲.ogg', gainDb: -10.5, leadIn: 1.1, loop: true, crossfade: true, composer: '—', performer: '中国人民解放军军乐团', duration: 199.6, lufs: -16.6, peak: -1.6, tags: ['苏俄', '军乐', '进行曲'], source: '网易云音乐 · 395156', scene: '轮播' },
        { id: 'soviet-v-path', base: 'soviet', label: '苏维埃波 · BGM · 出征（军乐·器乐）', file: 'BGM-苏维埃波-出征.ogg', gainDb: -10.7, leadIn: 0.33, loop: true, crossfade: true, composer: '索洛维约夫-谢多伊', performer: '俄罗斯军乐团', duration: 134.4, lufs: -16.4, peak: -1.4, tags: ['苏俄', '军乐', '进行曲'], source: '网易云音乐 · 28949819', scene: '做题' },
        { id: 'soviet-victory', base: 'soviet', label: '苏维埃波 · BGM · 胜利（军乐·器乐）', file: 'BGM-苏维埃波-胜利.ogg', gainDb: -11.8, leadIn: 0.3, loop: true, crossfade: true, composer: '—', performer: '俄罗斯军乐团', duration: 238.9, lufs: -15.3, peak: -1.6, tags: ['苏俄', '军乐', '进行曲'], source: '网易云音乐 · 28949822', scene: '阅读（夜）' },
        { id: 'soviet-anthem', base: 'soviet', label: '苏维埃波 · BGM · 苏联国歌（器乐·管弦）', file: 'BGM-苏维埃波-苏联国歌-器乐.ogg', gainDb: -11.3, leadIn: 0, loop: true, crossfade: true, composer: '亚历山德罗夫', performer: 'Оркестр «Классика»', duration: 203.6, lufs: -15.8, peak: -2.2, tags: ['苏俄', '国歌', '管弦'], source: '网易云音乐 · 1350493170', scene: '状态' },
        { id: 'soviet-internationale', base: 'soviet', label: '苏维埃波 · BGM · 国际歌（器乐·管弦）', file: 'BGM-苏维埃波-国际歌.ogg', gainDb: -11.7, leadIn: 0.11, loop: true, crossfade: true, composer: '狄盖特', performer: 'Оркестр «Классика»', duration: 270, lufs: -15.4, peak: -1.9, tags: ['苏俄', '国际歌', '管弦'], source: '网易云音乐 · 1350493169', scene: '实验 / 背诵备用' },
        { id: 'soviet-machines', base: 'soviet', label: '苏维埃波 · BGM（旧版）· 总览与任务看板', file: 'BGM-苏维埃波-旧版-总览与任务看板.ogg', gainDb: -14, leadIn: 0, loop: true, crossfade: true },
        { id: 'soviet-streets', base: 'soviet', label: '苏维埃波 · BGM（旧版）· 夜读', file: 'BGM-苏维埃波-旧版-夜读.ogg', gainDb: -14.5, leadIn: 0, loop: true, crossfade: true },
        { id: 'soviet-march', base: 'soviet', label: '苏维埃波 · BGM · 结算短段（仅播一次）', file: 'BGM-苏维埃波-结算短段-仅播一次.ogg', gainDb: -14, leadIn: 0, loop: false, crossfade: false, maxGain: 0.25, maxSeconds: 30, noDuringNarration: true },
        { id: 'recite-yw-soviet', base: 'soviet', label: '苏维埃波 · 必背配乐 · 语文《巴扬抒情》', file: 'BGM-苏维埃波-必背语文-巴扬抒情.ogg', gainDb: -11.7, leadIn: 0, loop: true, crossfade: true },
        { id: 'recite-yy-soviet', base: 'soviet', label: '苏维埃波 · 必背配乐 · 英语《抒情圆舞曲》', file: 'BGM-苏维埃波-必背英语-抒情圆舞曲.ogg', gainDb: -14.1, leadIn: 0, loop: true, crossfade: true }
      ]
    },
    events: {
      select: ['filter-method', 'filter-subject', 'filter-tool', 'bibei-filter', 'periodic-cat', 'periodic-focus', 'review-skip', 'start-review', 'sec-toggle', 'taxonomy-mode', 'toggle-pin', 'unpin'],
      confirm: ['add-task', 'save-task', 'qn-save', 'qn-export', 'export-board', 'export-card', 'bibei-mark', 'review-remember', 'plan-add', 'plan-to-task', 'plan-to-tasks', 'task-done', 'rec-to-task', 'carry-task', 'carry-all', 'method-to-task', 'toggle-task', 'plan-toggle'],
      complete: ['review-finished', 'batch-finished', 'settlement-done'],
      alert: ['action-rejected', 'qn-del', 'delete-task', 'plan-del'],
      nav: ['open-knowledge', 'open-toolbox', 'open-build', 'back-today', 'open-subject', 'open-subview', 'open-map', 'open-method', 'open-tool', 'open-lab', 'open-topic', 'open-table', 'next-method', 'logic-jump', 'focus-next']
    }
  };
})();