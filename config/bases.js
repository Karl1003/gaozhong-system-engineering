/* bases.js — 设计基底的语义唯一源（配置，不含样式；样式在 styles/bases.css）
   每条：id / name / c / tier / feature / semantic / doctrine（一句定位）/ spec（落地做法）/
   recipe（风格合成配方：style 风格名 / share 占比整数 / role 分工）/
   font / radius / borderW / shadow / motif（差异字段，供 check-style-diff 两两比对）。
   tier=core 进入设置网格；tier=archived 仅兼容旧存储，高价值特征由 feature 拆到局部位置。
   改基底口径只改这里；settings.js 只读不写，闸门 scripts/check-bases.mjs 机检。 */
window.WB_BASES = [
  {
    id: 'coldlight', name: '轨道控制', c: '#48d6b0', tier: 'core', feature: null, semantic: '核心',
    doctrine: '工程控制舱：直角切角、刻度切线、等宽读数、分层接缝，冷蓝青辉光只收在边廓与读数窗口。',
    spec: [
      '面板走直角与切角，接缝、焊缝、导轨、编号铭牌和刻度成组出现，避免软圆片感',
      '蓝图双层网格与引导线用青白直线稿，读数使用等宽数字与仪表轮廓',
      '分层纵深靠描边、内层切线和投影，辉光只压在边廓、角标和读数区',
      '三维纵深仅限门厅、总览英雄区与卡片墙，表格、长列表和题库保持平面'
    ],
    recipe: [
      { style: '极光', share: 20, role: '承载收敛边廓冷光' },
      { style: '战术 HUD', share: 40, role: '承载直角读数、刻度与角标' },
      { style: '工程蓝图', share: 25, role: '承载直线网格与标注引线' },
      { style: '维度层叠', share: 15, role: '承载分层接缝与纵深投影' }
    ],
    font: 'sans-mono', radius: '2px', borderW: '1px', shadow: 'layered', motif: 'hud-grid'
  },
  {
    id: 'paper', name: '纸', c: '#1a1a1a', tier: 'archived', feature: 'paper-reading', semantic: '护眼清晰',
    doctrine: '中文书籍排版：宣纸底承托墨色，水墨晕染落在标题边缘，铅字排版定字族行距，装订线分阅读顺序。',
    spec: [
      '宣纸暖白底承托墨色正文，纸面保留细纤维纹理感',
      '水墨晕染落在标题与眉标边缘，墨色由浓到淡自然过渡',
      '标题走衬线字族、正文走黑体或楷体，行距保持 1.7 到 1.9',
      '装订线沿页边纵向细立，分隔线与留白服务阅读顺序'
    ],
    recipe: [
      { style: '宣纸底', share: 30, role: '承托纸面与底色' },
      { style: '水墨晕染', share: 25, role: '承载标题与眉标边缘' },
      { style: '铅字排版', share: 30, role: '承载字族与行距' },
      { style: '装订线', share: 15, role: '承载页边分隔与阅读顺序' }
    ],
    font: 'serif', radius: '6px', borderW: '1px', shadow: 'soft', motif: 'rule-line'
  },
  {
    id: 'soviet', name: '苏维埃波', c: '#b23a2b', tier: 'core', feature: null, semantic: '强调情绪',
    doctrine: '构成主义海报：硬边块面、斜切几何、粗排版压角，红黑米白套色；朴素团结、集体劳动的纪念性落在行列条纹、红旗、火炬、麦穗环、齿轮与星标里，长段正文落在纸面或深底。',
    spec: [
      '直角边框与斜切块面承担标题、编号和分组，红块只放标题、标签与状态',
      '海报网格对齐标题编号，粗黑字体保持 800 字重与紧凑行距',
      '红底文字使用米白高对比，长段正文落在纸面或深底',
      '星标、麦穗环、齿轮、锤镰、红旗、火炬与行列条纹只作边角母题，保持二维硬边海报'
    ],
    recipe: [
      { style: '构成主义', share: 35, role: '承载硬边块面与斜切几何' },
      { style: '海报网格', share: 20, role: '承载标题编号对齐' },
      { style: '粗排版', share: 25, role: '承载字号与字重' },
      { style: '圆弧母题', share: 20, role: '承载麦穗弧、饰带与星标' }
    ],
    font: 'grotesk', radius: '0', borderW: '2px', shadow: 'none', motif: 'angular-block-arc'
  },
  {
    id: 'glass', name: '自然', c: '#3aa0ff', tier: 'archived', feature: null, semantic: '有机与材质',
    doctrine: '玻璃拟态与有机曲线：半透明面板，前后层靠明度差出景深，柔光铺高光，亚克力分层留间距。',
    spec: [
      '面板半透明叠在背景上，边缘柔化并带轻微材质感',
      '景深虚化用前后层明度差表达，背景层让位给前景正文',
      '柔光漫射铺在面板高光处，圆角取大值贯穿按钮与卡片',
      '亚克力分层让面板、卡片、浮件各占一层，层间留间距'
    ],
    recipe: [
      { style: '玻璃拟态', share: 35, role: '承载半透明面板质感' },
      { style: '景深虚化', share: 20, role: '承载前后层明度差' },
      { style: '柔光', share: 25, role: '承载面板高光与圆角' },
      { style: '亚克力分层', share: 20, role: '承载层间距与浮件层级' }
    ],
    font: 'sans', radius: '16px', borderW: '1px', shadow: 'deep', motif: 'curve-blur'
  },
  {
    id: 'ledger', name: '台账', c: '#2f5d62', tier: 'archived', feature: 'ledger-table', semantic: '冷静分析',
    doctrine: '数据新闻版面：账本格线纤细清晰，印章色标分状态，等宽数字按位对齐，复写纸分层叠边。',
    spec: [
      '账本格线纤细清晰，表格线与分组线对齐到数字位',
      '印章感用小方块色标承载状态分组，落在眉标位置',
      '数字走等宽字族并按位对齐，强调色只留一种',
      '复写纸分层以叠边与浅底色表达，版面克制、留白服务数字读取'
    ],
    recipe: [
      { style: '账本格线', share: 30, role: '承载表格与分组细线' },
      { style: '印章', share: 20, role: '承载状态色标' },
      { style: '等宽数字', share: 30, role: '承载数字对位与读数' },
      { style: '复写纸分层', share: 20, role: '承载叠边与浅底色' }
    ],
    font: 'sans-mono', radius: '0px', borderW: '1px', shadow: 'none', motif: 'hairline-table'
  },
  {
    id: 'kraft', name: '牛皮', c: '#8c3f2b', tier: 'archived', feature: null, semantic: '复古',
    doctrine: '凸版印刷与中古纸品：牛皮纸暖棕底，手绘线勾边，橡皮章印记落角，便签叠层错落压角。',
    spec: [
      '牛皮纸暖棕底铺底，纸面带油墨深浅纹理',
      '手绘线勾边卡片与标题，线条带手写的轻微起伏',
      '橡皮章印记用暗红与墨黑落在眉标与角部',
      '便签叠层让卡片错落压角，边角保留做旧质感'
    ],
    recipe: [
      { style: '牛皮纸', share: 30, role: '承载暖棕纸底与纹理' },
      { style: '手绘线', share: 25, role: '承载卡片与标题勾边' },
      { style: '橡皮章', share: 20, role: '承载眉标与角部印记' },
      { style: '便签叠层', share: 25, role: '承载卡片错落压角' }
    ],
    font: 'serif', radius: '4px', borderW: '1px', shadow: 'letterpress', motif: 'stamp-ink'
  }
];
