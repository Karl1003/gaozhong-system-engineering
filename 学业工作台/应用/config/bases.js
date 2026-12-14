/* bases.js — 六套设计基底的语义唯一源（配置，不含样式；样式在 styles/bases.css）
   每条：id / name / semantic（一句说明）/ doctrine（做什么）/ bans（3 条禁令）/ 代表色。
   改基底口径只改这里；settings.js 只读不写，闸门 scripts/check-bases.mjs 机检。 */
window.WB_BASES = [
  {
    id: 'coldlight', name: '冷光核', c: '#48d6b0', semantic: '核心',
    doctrine: '未来科技感 = 战术 HUD + 工程蓝图网格 + 瑞士国际主义网格 + 克制冷光。',
    bans: ['不做赛博朋克', '不大面积紫粉渐变', '发光不超过两处']
  },
  {
    id: 'paper', name: '纸', c: '#1a1a1a', semantic: '护眼清晰',
    doctrine: '中文书籍排版：宋体标题 + 黑体或楷体正文，行距 1.7–1.9，暖白底，低对比。',
    bans: ['不用纯白底', '不用细过 1px 的灰字', '不用高饱和强调色']
  },
  {
    id: 'soviet', name: '苏维埃波', c: '#b23a2b', semantic: '强调情绪',
    doctrine: '构成主义：红黑米白、45° 斜切、粗几何、超大字号。',
    bans: ['不用柔光与毛玻璃', '不用圆润卡通字形', '不用多色渐变堆叠']
  },
  {
    id: 'glass', name: '自然', c: '#3aa0ff', semantic: '有机与材质',
    doctrine: '玻璃拟态 + 有机曲线 + 大地色与自然材质。',
    bans: ['不用硬直角堆砌', '不用高饱和荧光色', '不用重投影压住正文']
  },
  {
    id: 'ledger', name: '台账', c: '#2f5d62', semantic: '冷静分析',
    doctrine: '数据新闻：细表格线、等宽数字、单一强调色。',
    bans: ['不用两处以上强调色', '不用大圆角卡片', '不用背景插画干扰数字']
  },
  {
    id: 'kraft', name: '牛皮', c: '#8c3f2b', semantic: '复古',
    doctrine: '凸版印刷与中古纸品：衬线字、油墨不均、印章批注感。',
    bans: ['不用高亮霓虹色', '不用现代圆角玻璃卡', '不用纯净无纹理的数码渐变']
  }
];
