/* lab-atom-model.js — 原子模型的历史演进与电子排布（L0 微观层，T-056 合入）
 * 责任：五个人类用过的原子模型各自「凸显什么、解释什么、被什么推翻」，加电子分层与电子云采样。
 * 依赖：无（纯数据与纯函数）；不碰 DOM。
 * 口径：人教版必修一「原子结构」与选择性必修二「原子结构与性质」；电子层按 K/L/M/N 2,8,8,18 上限。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); return; }
  root.LabAtomModel = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  /* 五个历史模型：按年代排列，每种都写清「当时解决了什么 / 被什么推翻」 */
  var MODELS = [
    { id: 'dalton', year: 1803, name: '实心球模型', by: '道尔顿',
      idea: '原子是不可再分的实心小球，同种元素原子性质相同。',
      sees: '凸显「原子有质量、按整数比化合」，能解释定比与倍比定律。',
      fail: '无法解释阴极射线、放射性——原子显然还能被「打开」。',
      killed: '1897 年汤姆孙发现电子。' },
    { id: 'thomson', year: 1904, name: '枣糕（葡萄干布丁）模型', by: '汤姆孙',
      idea: '正电荷均匀分布在整个球内，电子像枣子一样嵌在其中。',
      sees: '凸显「原子整体电中性，电子可被分离出来」，第一次把电子放进原子。',
      fail: '正电荷若均匀铺开，α 粒子应几乎全部直穿而过，不该有大角度散射。',
      killed: '1911 年卢瑟福 α 粒子散射实验。' },
    { id: 'rutherford', year: 1911, name: '核式（行星）模型', by: '卢瑟福',
      idea: '正电荷与几乎全部质量集中在极小的核里，电子在核外空间绕转。',
      sees: '凸显「核很小、很重」：解释了绝大多数 α 粒子直穿、极少数大角度反弹。',
      fail: '绕核运动的电子应持续辐射能量、迅速坠入核——原子并不稳定；也解释不了线状光谱。',
      killed: '1913 年玻尔引入量子化轨道。' },
    { id: 'bohr', year: 1913, name: '玻尔（分层轨道）模型', by: '玻尔',
      idea: '电子只能在若干分立的能级（轨道）上运动，跃迁时吸收或放出特定频率的光。',
      sees: '凸显「能级是分立的」：算出氢原子光谱线，解释了为什么原子稳定。',
      fail: '解释不了多电子原子光谱的精细结构，也说不清电子「到底在哪」。',
      killed: '1926 年起量子力学（电子云）。' },
    { id: 'quantum', year: 1926, name: '电子云（量子）模型', by: '薛定谔等',
      idea: '电子没有确定轨道，只有「在某处出现的概率」；用电子云（概率密度）描述。',
      sees: '凸显「概率与形状」：s 球形、p 哑铃形，能解释化学键的方向性。',
      fail: '本身没错，但「概率」不直观——中学只要求定性理解，不做波函数计算。',
      killed: '暂无取代者：仍是现行模型，细节由相对论量子力学继续修正。' }
  ];

  /* 电子层容量：K 2 / L 8 / M 18 / N 32；中学只到 20 号，M 层按 8 处理更贴合教材写法 */
  var SHELL_CAP = [2, 8, 8, 18];
  var SHELL_NAME = ['K', 'L', 'M', 'N'];

  var ELEMENTS = [
    { z: 1, sym: 'H', name: '氢' }, { z: 2, sym: 'He', name: '氦' },
    { z: 6, sym: 'C', name: '碳' }, { z: 8, sym: 'O', name: '氧' },
    { z: 11, sym: 'Na', name: '钠' }, { z: 12, sym: 'Mg', name: '镁' },
    { z: 17, sym: 'Cl', name: '氯' }, { z: 18, sym: 'Ar', name: '氩' },
    { z: 19, sym: 'K', name: '钾' }, { z: 20, sym: 'Ca', name: '钙' }
  ];

  function need(x, n) {
    if (typeof x !== 'number' || !isFinite(x)) throw new Error(n + ' 必须是有限数字');
    return x;
  }

  /* 电子排布：返回 [{shell:'K', n:1, e:2, cap:2}, ...] */
  function shells(z) {
    var left = need(z, 'z');
    if (z < 1 || z > 20) throw new Error('z 超出 1–20（中学范围）');
    var out = [];
    for (var i = 0; i < SHELL_CAP.length && left > 0; i++) {
      var e = Math.min(left, SHELL_CAP[i]);
      out.push({ shell: SHELL_NAME[i], n: i + 1, e: e, cap: SHELL_CAP[i] });
      left -= e;
    }
    return out;
  }

  function config(z) {
    return shells(z).map(function (s) { return s.e; }).join(',');
  }

  function element(z) {
    for (var i = 0; i < ELEMENTS.length; i++) if (ELEMENTS[i].z === z) return ELEMENTS[i];
    throw new Error('未收录的元素 z=' + z);
  }

  /* 确定性伪随机（同一 z 每次采样相同，便于截图与断言） */
  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* 电子云采样：按层半径 r_i，径向用指数衰减，方向球面均匀；返回 [{x,y,z,a}]（a 为不透明度） */
  function cloud(z, count) {
    need(z, 'z');
    var n = count == null ? 900 : count;
    if (!(n > 0)) throw new Error('count 必须为正');
    var sh = shells(z), rand = rng(z * 7919 + 13), pts = [];
    var total = z;
    sh.forEach(function (s) {
      var k = Math.max(1, Math.round(n * s.e / total));
      var base = 26 + s.n * 24;                 /* 每层基准半径 */
      for (var i = 0; i < k; i++) {
        var u = rand() * 2 - 1, th = rand() * Math.PI * 2;
        var r0 = Math.sqrt(1 - u * u);
        var rr = base * (0.55 + 1.05 * Math.pow(rand(), 0.6));
        pts.push({ x: rr * r0 * Math.cos(th), y: rr * u, z: rr * r0 * Math.sin(th),
                   a: 0.25 + 0.55 * rand(), shell: s.shell });
      }
    });
    return pts;
  }

  /* 玻尔轨道：每层给半径与电子位置（角度均匀） */
  function orbits(z) {
    var sh = shells(z), out = [];
    sh.forEach(function (s, i) {
      var r = 34 + i * 30, els = [];
      for (var k = 0; k < s.e; k++) els.push((k / s.e) * Math.PI * 2);
      out.push({ shell: s.shell, r: r, angles: els });
    });
    return out;
  }

  /* 对比：哪种模型能解释什么（用于「为什么被推翻」一栏的机检） */
  function compare() {
    return MODELS.map(function (m) {
      return { id: m.id, year: m.year, name: m.name, by: m.by, killed: m.killed };
    });
  }

  return { MODELS: MODELS, ELEMENTS: ELEMENTS, SHELL_CAP: SHELL_CAP, SHELL_NAME: SHELL_NAME,
           shells: shells, config: config, element: element, cloud: cloud, orbits: orbits,
           compare: compare, rng: rng };
});
