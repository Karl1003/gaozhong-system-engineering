/* bases.js — 六套设计基底的语义唯一源（配置，不含样式；样式在 styles/bases.css）
   每条：id / name / c / semantic / doctrine（一句定位）/ spec（正向清单）/ bans（3 条边界）/
   font / radius / borderW / shadow / motif（差异字段，供 check-style-diff 两两比对）。
   改基底口径只改这里；settings.js 只读不写，闸门 scripts/check-bases.mjs 机检。 */
window.WB_BASES = [
  {
    id: 'coldlight', name: '冷光核', c: '#48d6b0', semantic: '核心',
    doctrine: '四条血脉合成：极光冷色辉光、战术 HUD 刻度栅格、工程蓝图网格线稿、维度层叠纵深。',
    spec: [
      '深空底上叠冷色极光渐变，辉光保持低亮度，正文落在高对比面板上',
      'HUD 角标、刻度线、扫描线与等宽读数成组出现，栅格对齐页面容器',
      '蓝图网格与标注线用青白线稿，尺寸刻度贴近标题与表格',
      '卡片带层间描边与纵深投影，层级差随 --depth 加深'
    ],
    bans: ['赛博朋克造型', '紫粉大面积渐变', '发光装饰总量两处以内'],
    font: 'sans-mono', radius: '4px', borderW: '1px', shadow: 'layered', motif: 'hud-grid'
  },
  {
    id: 'paper', name: '纸', c: '#1a1a1a', semantic: '护眼清晰',
    doctrine: '中文书籍排版：宋体标题、黑体或楷体正文，行距 1.7–1.9，暖白低对比。',
    spec: [
      '标题走衬线字族，正文走黑体或楷体，行距保持 1.7 到 1.9',
      '暖白纸底配墨色正文，对比柔和护眼',
      '装饰只留细分隔线，版面留白优先'
    ],
    bans: ['纯白底', '细于 1px 的灰字', '高饱和强调色'],
    font: 'serif', radius: '6px', borderW: '1px', shadow: 'soft', motif: 'rule-line'
  },
  {
    id: 'soviet', name: '苏维埃波', c: '#b23a2b', semantic: '强调情绪',
    doctrine: '构成主义版面：红黑米白、45° 斜切色块、粗几何形、超大字号压角。',
    spec: [
      '标题由 45° 斜切色块承载，编号与页码用超大字号压在角上',
      '列表以粗横线分隔，块面用红、黑、米白三色',
      '几何形保持硬边直角，状态切换直接到位'
    ],
    bans: ['柔光与毛玻璃', '圆润卡通字形', '多色渐变堆叠'],
    font: 'grotesk', radius: '0', borderW: '2px', shadow: 'none', motif: 'diagonal-block'
  },
  {
    id: 'glass', name: '自然', c: '#3aa0ff', semantic: '有机与材质',
    doctrine: '玻璃拟态与有机曲线：半透明材质、柔和圆角、大地色系。',
    spec: [
      '面板半透明叠在背景上，边缘柔化并带轻微模糊',
      '曲线贯穿按钮与卡片，圆角取大值',
      '大地色与自然材质铺底，材质感优先于装饰'
    ],
    bans: ['硬直角堆砌', '高饱和荧光色', '重投影压住正文'],
    font: 'sans', radius: '16px', borderW: '1px', shadow: 'deep', motif: 'curve-blur'
  },
  {
    id: 'ledger', name: '台账', c: '#2f5d62', semantic: '冷静分析',
    doctrine: '数据新闻版面：细表格线、等宽数字、单一强调色。',
    spec: [
      '表格线纤细清晰，数字走等宽字族并按位对齐',
      '强调色只留一种，状态点与数据分组用中性线',
      '版面克制，留白服务于数字读取'
    ],
    bans: ['两处以上强调色', '大圆角卡片', '背景插画干扰数字'],
    font: 'sans-mono', radius: '2px', borderW: '1px', shadow: 'none', motif: 'hairline-table'
  },
  {
    id: 'kraft', name: '牛皮', c: '#8c3f2b', semantic: '复古',
    doctrine: '凸版印刷与中古纸品：衬线字、油墨深浅斑驳、印章批注感。',
    spec: [
      '标题与正文走衬线字族，纸面带油墨深浅纹理',
      '印章与批注块用暗红与墨黑，版面有年代感',
      '装饰贴合纸品与印刷质感，边角保留做旧'
    ],
    bans: ['高亮霓虹色', '现代圆角玻璃卡', '纯净无纹理数码渐变'],
    font: 'serif', radius: '4px', borderW: '1px', shadow: 'letterpress', motif: 'stamp-ink'
  }
];
