import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));

const C = {
  bg: '#eef3f8',
  grid: '#cfdbe6',
  struct: '#1f3b4d',
  main: '#0e7c9b',
  red: '#b4543a',
  text: '#14212b',
  sub: '#5a6f7e',
};
const FONT = "-apple-system,'Microsoft YaHei',sans-serif";

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function r(n) { return Math.round(n * 100) / 100; }

function grid() {
  let s = `<rect width="800" height="500" fill="${C.bg}"/>`;
  for (let x = 0; x <= 800; x += 40) s += `<line x1="${x}" y1="0" x2="${x}" y2="500" stroke="${C.grid}" stroke-width="0.5"/>`;
  for (let y = 0; y <= 500; y += 40) s += `<line x1="0" y1="${y}" x2="800" y2="${y}" stroke="${C.grid}" stroke-width="0.5"/>`;
  return s;
}

const DEFS = `<defs>
<marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${C.struct}"/></marker>
<marker id="arrM" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${C.main}"/></marker>
<marker id="arrR" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${C.red}"/></marker>
</defs>`;

function T(x, y, str, o = {}) {
  const { size = 14, color = C.text, anchor = 'middle', weight = 'normal' } = o;
  return `<text x="${r(x)}" y="${r(y)}" font-family="${FONT}" font-size="${size}" fill="${color}" text-anchor="${anchor}" font-weight="${weight}">${esc(str)}</text>`;
}
function line(x1, y1, x2, y2, o = {}) {
  const { stroke = C.struct, width = 1.5, dash = '', marker = '' } = o;
  const d = dash ? ` stroke-dasharray="${dash}"` : '';
  const m = marker ? ` marker-end="url(#${marker})"` : '';
  return `<line x1="${r(x1)}" y1="${r(y1)}" x2="${r(x2)}" y2="${r(y2)}" stroke="${stroke}" stroke-width="${width}"${d}${m}/>`;
}
function polyline(pts, stroke, width = 2, o = {}) {
  const { dash = '', fill = 'none' } = o;
  const d = dash ? ` stroke-dasharray="${dash}"` : '';
  const p = pts.map(([x, y]) => `${r(x)},${r(y)}`).join(' ');
  return `<polyline points="${p}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"${d}/>`;
}
function circle(cx, cy, rad, o = {}) {
  const { fill = 'none', stroke = C.struct, width = 1.5, opacity = 1 } = o;
  return `<circle cx="${r(cx)}" cy="${r(cy)}" r="${r(rad)}" fill="${fill}" fill-opacity="${opacity}" stroke="${stroke}" stroke-width="${width}"/>`;
}

function makeMap(cx, cy, xmin, xmax, ymin, ymax, w, h) {
  const sx = (x) => cx + ((x - xmin) / (xmax - xmin)) * w - w / 2;
  const sy = (y) => cy - ((y - ymin) / (ymax - ymin)) * h + h / 2;
  return (x, y) => [sx(x), sy(y)];
}

function axes(m, xmin, xmax, ymin, ymax, o = {}) {
  const { xlabel = 'x', ylabel = 'y', tickX = [], tickY = [] } = o;
  const [ox, oy] = m(0, 0);
  const [xL] = m(xmin, 0); const [xR] = m(xmax, 0);
  const [, yB] = m(0, ymin); const [, yT] = m(0, ymax);
  let s = '';
  s += line(xL, oy, xR, oy, { stroke: C.struct, width: 1.5, marker: 'arr' });
  s += line(ox, yB, ox, yT, { stroke: C.struct, width: 1.5, marker: 'arr' });
  s += T(xR - 14, oy + 18, xlabel, { size: 13, color: C.sub });
  s += T(ox - 14, yT + 6, ylabel, { size: 13, color: C.sub });
  for (const v of tickX) {
    const [tx] = m(v, 0);
    s += line(tx, oy - 4, tx, oy + 4, { stroke: C.struct, width: 1 });
    s += T(tx, oy + 18, String(v), { size: 12, color: C.sub });
  }
  for (const v of tickY) {
    const [, ty] = m(0, v);
    s += line(ox - 4, ty, ox + 4, ty, { stroke: C.struct, width: 1 });
    s += T(ox - 12, ty + 4, String(v), { size: 12, color: C.sub, anchor: 'end' });
  }
  return s;
}

function plot(f, x0, x1, n, m, stroke, width = 2, o = {}) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const y = f(x);
    if (Number.isFinite(y)) pts.push(m(x, y));
  }
  return polyline(pts, stroke, width, o);
}

const builders = {};

/* 1. 集合与运算 */
builders['sx-set'] = () => {
  let s = '';
  s += `<rect x="60" y="70" width="680" height="340" fill="none" stroke="${C.struct}" stroke-width="1.5"/>`;
  s += T(80, 92, '全集 U', { anchor: 'start', color: C.sub, size: 13 });
  s += circle(330, 245, 130, { fill: C.main, opacity: 0.12, stroke: C.main, width: 2 });
  s += circle(470, 245, 130, { fill: C.red, opacity: 0.1, stroke: C.red, width: 2 });
  s += T(225, 150, 'A', { size: 18, weight: 'bold' });
  s += T(575, 150, 'B', { size: 18, weight: 'bold' });
  s += T(400, 120, 'A∩B（交集）', { size: 15, color: C.text, weight: 'bold' });
  s += line(400, 130, 400, 200, { stroke: C.struct, width: 1, marker: 'arr' });
  s += T(400, 425, 'A∪B（并集）：两圆覆盖的全部区域', { size: 14, color: C.sub });
  s += line(300, 400, 250, 360, { stroke: C.sub, width: 1 });
  s += line(500, 400, 550, 360, { stroke: C.sub, width: 1 });
  s += T(130, 380, 'A 的补集（U 中 A 之外）', { size: 14, color: C.red, anchor: 'start' });
  s += line(235, 372, 180, 330, { stroke: C.red, width: 1, marker: 'arrR' });
  return {
    title: '集合与运算',
    desc: '全集内两个相交集合的交集、并集与补集示意，相交公共部分为交集。',
    body: s,
  };
};

/* 2. 函数概念 */
builders['sx-func'] = () => {
  let s = '';
  s += `<rect x="90" y="120" width="180" height="270" fill="none" stroke="${C.struct}" stroke-width="1.5"/>`;
  s += T(180, 105, '集合 A（定义域）', { size: 14, color: C.sub });
  s += `<rect x="530" y="120" width="180" height="270" fill="none" stroke="${C.struct}" stroke-width="1.5"/>`;
  s += T(620, 105, '集合 B（值域）', { size: 14, color: C.sub });
  const A = [['a', 185], ['b', 245], ['c', 305], ['d', 365]];
  const B = [['1', 185], ['2', 245], ['3', 305], ['4', 365]];
  for (const [k, y] of A) { s += circle(150, y, 7, { fill: C.main, stroke: C.main }); s += T(128, y + 5, k, { anchor: 'end' }); }
  for (const [k, y] of B) { s += circle(590, y, 7, { fill: C.main, stroke: C.main }); s += T(612, y + 5, k, { anchor: 'start' }); }
  const arr = (y1, y2, color = C.struct, marker = 'arr') => line(158, y1, 582, y2, { stroke: color, width: 1.5, marker });
  s += arr(185, 185);
  s += arr(245, 245);
  s += arr(305, 305);
  s += arr(365, 305);
  s += line(158, 365, 582, 365, { stroke: C.red, width: 1.5, dash: '6 4' });
  s += line(350, 352, 390, 378, { stroke: C.red, width: 2.5 });
  s += line(390, 352, 350, 378, { stroke: C.red, width: 2.5 });
  s += T(370, 420, '一对多：一个元素对应 B 中两个像，不是函数', { size: 13, color: C.red });
  s += T(370, 450, '函数：A 中每个元素在 B 中有唯一确定的像', { size: 13, color: C.sub });
  return {
    title: '函数概念',
    desc: '两个非空数集间的对应关系，多对一允许，一对多被排除在函数定义之外。',
    body: s,
  };
};

/* 3. 定义域与值域 */
builders['sx-domain'] = () => {
  let s = '';
  s += T(220, 130, '定义域', { size: 15, weight: 'bold' });
  s += line(90, 200, 360, 200, { stroke: C.struct, width: 1.5, marker: 'arr' });
  s += line(140, 200, 320, 200, { stroke: C.main, width: 4 });
  s += circle(140, 200, 7, { fill: C.struct, stroke: C.struct });
  s += circle(320, 200, 7, { fill: C.bg, stroke: C.struct, width: 2 });
  s += T(140, 230, 'a（闭）', { size: 12, color: C.sub });
  s += T(320, 230, 'b（开）', { size: 12, color: C.sub });
  s += T(230, 175, '[a, b)', { size: 14, color: C.main });
  s += line(200, 215, 480, 320, { stroke: C.struct, width: 1.5, marker: 'arr' });
  s += line(280, 215, 560, 320, { stroke: C.struct, width: 1.5, marker: 'arr' });
  s += T(560, 290, '值域', { size: 15, weight: 'bold' });
  s += line(450, 350, 720, 350, { stroke: C.struct, width: 1.5, marker: 'arr' });
  s += line(500, 350, 680, 350, { stroke: C.main, width: 4 });
  s += circle(500, 350, 7, { fill: C.bg, stroke: C.struct, width: 2 });
  s += circle(680, 350, 7, { fill: C.struct, stroke: C.struct });
  s += T(500, 380, 'c（开）', { size: 12, color: C.sub });
  s += T(680, 380, 'd（闭）', { size: 12, color: C.sub });
  s += T(590, 325, '(c, d]', { size: 14, color: C.main });
  s += T(400, 440, '实心点含端点（闭），空心点不含端点（开）', { size: 13, color: C.sub });
  return {
    title: '定义域与值域',
    desc: '数轴上区间端点的闭开画法，以及定义域到值域的对应示意。',
    body: s,
  };
};

/* 4. 单调性 */
builders['sx-mono'] = () => {
  const m = makeMap(400, 260, -1, 7, -2, 8, 560, 300);
  let s = axes(m, -1, 7, -2, 8, {});
  const f = (x) => -0.55 * (x - 3) * (x - 3) + 5;
  s += plot(f, -0.6, 6.6, 120, m, C.main, 2.2);
  const P1 = m(1, f(1)), P2 = m(2.4, f(2.4));
  s += line(P1[0], P1[1], P2[0], P2[1], { stroke: C.red, width: 1.5, dash: '5 3' });
  s += line(P2[0], P1[1], P2[0], P2[1], { stroke: C.sub, width: 1, dash: '4 3' });
  s += line(P1[0], P1[1], P2[0], P1[1], { stroke: C.sub, width: 1, dash: '4 3' });
  s += circle(P1[0], P1[1], 5, { fill: C.struct });
  s += circle(P2[0], P2[1], 5, { fill: C.struct });
  s += T((P1[0] + P2[0]) / 2, P1[1] - 14, '割线斜率 k=Δy/Δx>0', { size: 13, color: C.red });
  s += T(150, 150, '单调递增（上升）', { size: 14, color: C.main });
  s += T(600, 150, '单调递减（下降）', { size: 14, color: C.main });
  s += line(200, 160, 250, 220, { stroke: C.main, width: 1, marker: 'arrM' });
  s += line(560, 160, 520, 220, { stroke: C.main, width: 1, marker: 'arrM' });
  return {
    title: '单调性',
    desc: '曲线先增后减，上升段割线斜率为正，下降段斜率为负。',
    body: s,
  };
};

/* 5. 奇偶性 */
builders['sx-parity'] = () => {
  let s = '';
  s += `<line x1="400" y1="60" x2="400" y2="440" stroke="${C.grid}" stroke-width="1"/>`;
  const m1 = makeMap(215, 260, -2.2, 2.2, -0.5, 4.5, 300, 300);
  s += axes(m1, -2.2, 2.2, -0.5, 4.5, {});
  s += plot((x) => x * x, -2, 2, 80, m1, C.main, 2.2);
  const px = 1.3, py = px * px;
  const P = m1(px, py), Q = m1(-px, py);
  s += line(P[0], P[1], Q[0], Q[1], { stroke: C.red, width: 1, dash: '4 3' });
  s += circle(P[0], P[1], 5, { fill: C.red });
  s += circle(Q[0], Q[1], 5, { fill: C.red });
  s += T(215, 120, '偶函数 f(-x)=f(x)', { size: 14, weight: 'bold' });
  s += T(215, 145, '图像关于 y 轴对称', { size: 13, color: C.sub });
  const m2 = makeMap(585, 260, -2.2, 2.2, -3.5, 3.5, 300, 300);
  s += axes(m2, -2.2, 2.2, -3.5, 3.5, {});
  s += plot((x) => x * x * x, -1.5, 1.5, 80, m2, C.main, 2.2);
  const rx = 1.1, ry = rx * rx * rx;
  const R = m2(rx, ry), S = m2(-rx, -ry);
  s += line(R[0], R[1], S[0], S[1], { stroke: C.red, width: 1, dash: '4 3' });
  s += circle(R[0], R[1], 5, { fill: C.red });
  s += circle(S[0], S[1], 5, { fill: C.red });
  s += T(585, 120, '奇函数 f(-x)=-f(x)', { size: 14, weight: 'bold' });
  s += T(585, 145, '图像关于原点对称', { size: 13, color: C.sub });
  return {
    title: '奇偶性',
    desc: '左为偶函数关于 y 轴对称，右为奇函数关于原点对称。',
    body: s,
  };
};

/* 6. 指数函数 */
builders['sx-exp'] = () => {
  const m = makeMap(400, 280, -3, 3, -1, 5, 560, 320);
  let s = axes(m, -3, 3, -1, 5, { tickX: [-2, -1, 1, 2], tickY: [1, 2, 3, 4] });
  s += plot((x) => Math.pow(2, x), -3, 2.6, 100, m, C.main, 2.2);
  s += plot((x) => Math.pow(0.5, x), -2.6, 3, 100, m, C.red, 2.2);
  const one = m(0, 1);
  s += circle(one[0], one[1], 5, { fill: C.struct });
  s += T(one[0] + 70, one[1] - 10, '过定点 (0, 1)', { size: 13, color: C.struct });
  s += T(560, 150, 'a>1：单调递增', { size: 14, color: C.main });
  s += T(200, 150, '0<a<1：单调递减', { size: 14, color: C.red });
  s += T(180, 380, '渐近线：x 轴（y→0⁺）', { size: 12, color: C.sub, anchor: 'start' });
  return {
    title: '指数函数',
    desc: 'a>1 与 0<a<1 两类指数函数图像，均过定点 (0,1)，以 x 轴为渐近线。',
    body: s,
  };
};

/* 7. 对数函数 */
builders['sx-log'] = () => {
  const m = makeMap(400, 270, -3, 4, -3.5, 4, 560, 340);
  let s = axes(m, -3, 4, -3.5, 4, {});
  const d1 = m(-3, -3), d2 = m(4, 4);
  s += line(d1[0], d1[1], d2[0], d2[1], { stroke: C.sub, width: 1.2, dash: '6 4' });
  s += T(d2[0] - 10, d2[1] - 10, 'y=x', { size: 13, color: C.sub, anchor: 'end' });
  s += plot((x) => Math.pow(2, x), -3, 2, 100, m, C.main, 2.2);
  s += plot((x) => Math.log2(x), 0.125, 4, 100, m, C.red, 2.2);
  s += T(560, 150, 'y=2^x', { size: 14, color: C.main });
  s += T(250, 380, 'y=log2 x', { size: 14, color: C.red });
  s += T(400, 440, '指数函数与对数函数互为反函数，图像关于直线 y=x 对称', { size: 13, color: C.text });
  return {
    title: '对数函数',
    desc: '指数曲线与对数曲线互为反函数，关于直线 y=x 成轴对称。',
    body: s,
  };
};

/* 8. 幂函数族 */
builders['sx-power'] = () => {
  const m = makeMap(400, 260, -3, 3, -3, 3, 560, 320);
  let s = axes(m, -3, 3, -3, 3, { tickX: [-2, -1, 1, 2], tickY: [-2, -1, 1, 2] });
  s += plot((x) => x, -2.6, 2.6, 40, m, C.struct, 1.8);
  s += plot((x) => x * x, -1.75, 1.75, 60, m, C.main, 2);
  s += plot((x) => x * x * x, -1.45, 1.45, 60, m, C.red, 2);
  s += plot((x) => Math.sqrt(x), 0, 3, 60, m, C.struct, 2, { dash: '3 3' });
  s += plot((x) => 1 / x, -3, -0.34, 60, m, C.sub, 2, { dash: '5 3' });
  s += plot((x) => 1 / x, 0.34, 3, 60, m, C.sub, 2, { dash: '5 3' });
  const l1 = m(2.3, 2.3); s += T(l1[0] + 10, l1[1], 'y=x', { size: 13, anchor: 'start', color: C.struct });
  const l2 = m(1.5, 2.25); s += T(l2[0] + 10, l2[1], 'y=x²', { size: 13, anchor: 'start', color: C.main });
  const l3 = m(1.2, 1.7); s += T(l3[0] + 10, l3[1] + 16, 'y=x³', { size: 13, anchor: 'start', color: C.red });
  const l4 = m(2.2, Math.sqrt(2.2)); s += T(l4[0] + 10, l4[1], 'y=√x', { size: 13, anchor: 'start', color: C.struct });
  const l5 = m(0.7, 1 / 0.7); s += T(l5[0], l5[1] - 12, 'y=1/x', { size: 13, color: C.sub });
  s += T(400, 450, '幂函数 y=x^α：α 取 1、2、3、1/2、-1 时的图像', { size: 13, color: C.text });
  return {
    title: '幂函数族',
    desc: '同一直角坐标系内 y=x、x²、x³、√x、1/x 五条幂函数曲线对照。',
    body: s,
  };
};

/* 9. 零点与二分法 */
builders['sx-zero'] = () => {
  const m = makeMap(400, 250, 0, 3.2, -2.5, 3, 560, 300);
  let s = axes(m, 0, 3.2, -2.5, 3, {});
  const f = (x) => x * x - 2;
  s += plot(f, 0.2, 2.4, 100, m, C.main, 2.2);
  const a = 1, b = 2, c = (a + b) / 2;
  for (const v of [a, c, b]) {
    const [px] = m(v, 0);
    s += line(px, m(0, -0.3)[1], px, m(0, 0.3)[1], { stroke: C.struct, width: 1.5 });
  }
  const [ax] = m(a, 0); const [bx] = m(b, 0); const [cx] = m(c, 0);
  s += T(ax, m(0, -0.6)[1] + 18, 'a', { size: 13 });
  s += T(cx, m(0, -0.6)[1] + 18, 'c', { size: 13 });
  s += T(bx, m(0, -0.6)[1] + 18, 'b', { size: 13 });
  const br = (x1, x2, y, label, color) => {
    let t = line(x1, y, x2, y, { stroke: color, width: 1.5 });
    t += line(x1, y - 6, x1, y + 6, { stroke: color, width: 1.5 });
    t += line(x2, y - 6, x2, y + 6, { stroke: color, width: 1.5 });
    t += T((x1 + x2) / 2, y - 10, label, { size: 12, color });
    return t;
  };
  const [, yTop] = m(0, 2.4); const [, yMid] = m(0, 1.7); const [, yBot] = m(0, 1.0);
  s += br(ax, bx, yTop, '区间 [a, b]', C.struct);
  s += line((ax + bx) / 2, yTop - 18, cx, yMid + 8, { stroke: C.sub, width: 1, marker: 'arr' });
  s += br(ax, cx, yMid, '左半 [a, c]', C.main);
  s += br(cx, bx, yBot, '右半 [c, b]', C.main);
  const root = m(Math.SQRT2, 0);
  s += circle(root[0], root[1], 5, { fill: C.red, stroke: C.red });
  s += T(root[0] + 14, root[1] - 10, '零点 f(x)=0', { size: 13, color: C.red, anchor: 'start' });
  s += T(400, 450, 'f(a)·f(b)<0，区间内存在零点；二分法逐次把区间折半收缩', { size: 13, color: C.text });
  return {
    title: '零点与二分法',
    desc: '连续曲线跨 x 轴，区间 [a,b] 经中点逐次折半收缩逼近零点。',
    body: s,
  };
};

/* 10. 三角函数定义 */
builders['sx-trig-def'] = () => {
  const cx = 240, cy = 270, R = 120;
  let s = '';
  s += line(cx - R - 50, cy, cx + R + 70, cy, { stroke: C.struct, width: 1.5, marker: 'arr' });
  s += line(cx, cy + R + 50, cx, cy - R - 50, { stroke: C.struct, width: 1.5, marker: 'arr' });
  s += T(cx + R + 60, cy + 18, 'x', { size: 13, color: C.sub });
  s += T(cx - 16, cy - R - 40, 'y', { size: 13, color: C.sub });
  s += circle(cx, cy, R, { stroke: C.main, width: 2 });
  for (const [deg, lab] of [[30, 'π/6'], [45, 'π/4'], [60, 'π/3']]) {
    const a = (deg * Math.PI) / 180;
    const x = cx + R * Math.cos(a), y = cy - R * Math.sin(a);
    s += circle(x, y, 4, { fill: C.sub, stroke: C.sub });
    s += T(x + 12, y - 8, lab, { size: 12, color: C.sub, anchor: 'start' });
  }
  const alpha = 50;
  const a = (alpha * Math.PI) / 180;
  const P = [cx + R * Math.cos(a), cy - R * Math.sin(a)];
  const M = [P[0], cy];
  const Tt = [cx + R, cy - R * Math.tan(a)];
  s += line(cx, cy, P[0], P[1], { stroke: C.struct, width: 1.8, marker: 'arr' });
  s += line(cx, cy, M[0], M[1], { stroke: C.main, width: 3 });
  s += line(M[0], M[1], P[0], P[1], { stroke: C.red, width: 3 });
  s += line(cx + R, cy - R * 1.6, cx + R, cy + R * 1.6, { stroke: C.sub, width: 1, dash: '4 3' });
  s += line(cx + R, cy, Tt[0], Tt[1], { stroke: C.struct, width: 3 });
  s += line(cx, cy, Tt[0], Tt[1], { stroke: C.sub, width: 1, dash: '4 3' });
  s += circle(P[0], P[1], 5, { fill: C.struct });
  s += T(P[0] + 10, P[1] - 10, 'P', { size: 13, anchor: 'start' });
  s += T(cx + R + 10, cy + 18, 'A', { size: 13, anchor: 'start' });
  s += T(cx + 52, cy + 22, 'cos α=OM', { size: 13, color: C.main, anchor: 'start' });
  s += T(P[0] + 14, M[1] - 8, 'sin α=MP', { size: 13, color: C.red, anchor: 'start' });
  s += T(cx + R + 12, Tt[1] + 4, 'tan α=AT', { size: 13, color: C.struct, anchor: 'start' });
  s += `<path d="M ${r(cx + 28)} ${cy} A 28 28 0 0 0 ${r(cx + 28 * Math.cos(a))} ${r(cy - 28 * Math.sin(a))}" fill="none" stroke="${C.struct}" stroke-width="1.5"/>`;
  s += T(cx + 44, cy - 16, 'α', { size: 13, color: C.text });
  s += T(600, 180, '单位圆半径 r=1', { size: 14, weight: 'bold' });
  s += T(600, 215, 'sin α：对边竖线段', { size: 13, color: C.red, anchor: 'start' });
  s += T(600, 245, 'cos α：邻边横线段', { size: 13, color: C.main, anchor: 'start' });
  s += T(600, 275, 'tan α：正切线上的线段', { size: 13, color: C.struct, anchor: 'start' });
  return {
    title: '三角函数定义',
    desc: '单位圆终边上的点 P，sin、cos、tan 分别对应正弦线、余弦线与正切线。',
    body: s,
  };
};

/* 11. 诱导公式 */
builders['sx-trig-id'] = () => {
  const cx = 400, cy = 250, R = 115;
  let s = '';
  s += line(cx - R - 50, cy, cx + R + 50, cy, { stroke: C.struct, width: 1.5, marker: 'arr' });
  s += line(cx, cy + R + 40, cx, cy - R - 40, { stroke: C.struct, width: 1.5, marker: 'arr' });
  s += circle(cx, cy, R, { stroke: C.main, width: 2 });
  const alpha = 38;
  const a = (alpha * Math.PI) / 180;
  const pts = [
    ['P(α)', a, C.struct],
    ['P1(π-α)', Math.PI - a, C.main],
    ['P2(π+α)', Math.PI + a, C.red],
    ['P3(2π-α)', 2 * Math.PI - a, C.sub],
  ];
  const pos = {};
  for (const [name, ang, color] of pts) {
    const x = cx + R * Math.cos(ang), y = cy - R * Math.sin(ang);
    pos[name] = [x, y];
    s += line(cx, cy, x, y, { stroke: color, width: 1.6 });
    s += circle(x, y, 6, { fill: color, stroke: color });
    s += T(x, y - 14, name, { size: 12, color });
  }
  const P = pos['P(α)'], P1 = pos['P1(π-α)'];
  s += line(P[0], P[1], P1[0], P1[1], { stroke: C.sub, width: 1, dash: '4 3' });
  const P2 = pos['P2(π+α)'];
  s += line(P[0], P[1], P2[0], P2[1], { stroke: C.sub, width: 1, dash: '4 3' });
  s += T(400, 430, 'π-α：关于 y 轴对称；π+α：关于原点对称；2π-α：关于 x 轴对称', { size: 13, color: C.text });
  s += T(400, 455, '诱导公式口诀：奇变偶不变，符号看象限', { size: 13, color: C.red });
  return {
    title: '诱导公式',
    desc: '单位圆上 α、π−α、π+α、2π−α 四个终边对应点的对称关系。',
    body: s,
  };
};

/* 12. 正弦余弦图像 */
builders['sx-trig-graph'] = () => {
  const m = makeMap(400, 240, -0.3, 2 * Math.PI + 0.3, -1.5, 1.5, 620, 280);
  let s = axes(m, -0.3, 2 * Math.PI + 0.3, -1.5, 1.5, {});
  s += plot((x) => Math.sin(x), 0, 2 * Math.PI, 160, m, C.main, 2.2);
  s += plot((x) => Math.cos(x), 0, 2 * Math.PI, 160, m, C.red, 2);
  const five = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2, 2 * Math.PI];
  const labs = ['0', 'π/2', 'π', '3π/2', '2π'];
  five.forEach((v, i) => {
    const p = m(v, Math.sin(v));
    s += circle(p[0], p[1], 5, { fill: C.main, stroke: C.main });
    const [tx] = m(v, 0);
    s += T(tx, m(0, -1.5)[1] + 22, labs[i], { size: 12, color: C.sub });
  });
  s += T(m(Math.PI / 2, 1)[0] + 10, m(Math.PI / 2, 1)[1] - 12, 'y=sin x（五点法）', { size: 13, color: C.main, anchor: 'start' });
  s += T(m(Math.PI, 0)[0] + 10, m(Math.PI, 0)[1] - 20, 'y=cos x', { size: 13, color: C.red, anchor: 'start' });
  s += T(400, 450, '一个周期 2π；五点法取最高点、最低点与三个零点描点作图', { size: 13, color: C.text });
  return {
    title: '正弦余弦图像',
    desc: '一个周期内 sin 与 cos 两条曲线，正弦曲线用五个关键点标记。',
    body: s,
  };
};

/* 13. y=Asin(ωx+φ) */
builders['sx-trig-transform'] = () => {
  const m = makeMap(400, 250, -0.5, 2 * Math.PI + 0.5, -2.2, 2.2, 620, 300);
  let s = axes(m, -0.5, 2 * Math.PI + 0.5, -2.2, 2.2, {});
  const A = 1.5, omega = 1, phi = Math.PI / 4;
  s += plot((x) => Math.sin(x), 0, 2 * Math.PI, 120, m, C.sub, 1.5, { dash: '6 4' });
  s += plot((x) => A * Math.sin(omega * x + phi), -phi / omega, 2 * Math.PI - phi / omega, 140, m, C.main, 2.2);
  const xp = Math.PI / 2 - phi;
  const pk = m(xp, A), pk0 = m(xp, 0);
  s += line(pk0[0], pk0[1], pk[0], pk[1], { stroke: C.red, width: 1.5 });
  s += T(pk[0] + 12, pk[1] + 4, 'A（振幅）', { size: 13, color: C.red, anchor: 'start' });
  const t1 = m(0, -1.9), t2 = m(2 * Math.PI, -1.9);
  s += line(t1[0], t1[1], t2[0], t2[1], { stroke: C.struct, width: 1.5, marker: 'arr' });
  s += T((t1[0] + t2[0]) / 2, t1[1] + 22, 'T=2π/ω（周期）', { size: 13, color: C.struct });
  const z0 = m(0, 0), z1 = m(-phi / omega, 0);
  s += line(z0[0], z0[1] - 30, z1[0], z1[1] - 30, { stroke: C.main, width: 1.5, marker: 'arrM' });
  s += T((z0[0] + z1[0]) / 2, z0[1] - 38, 'φ（初相，左右平移）', { size: 12, color: C.main });
  s += T(560, 130, '实线：y=A sin(ωx+φ)', { size: 13, color: C.main, anchor: 'start' });
  s += T(560, 155, '虚线：y=sin x（基准）', { size: 13, color: C.sub, anchor: 'start' });
  return {
    title: '三角函数变换',
    desc: '基准正弦曲线与振幅、角频率、初相变换后的曲线对照，标出 A、ω、φ。',
    body: s,
  };
};

/* 14. 数列 */
builders['sx-seq'] = () => {
  let s = '';
  const m1 = makeMap(215, 260, 0, 7, 0, 8, 280, 280);
  s += axes(m1, 0, 7, 0, 8, {});
  const ar = (n) => 2 + (n - 1) * 0.9;
  for (let n = 1; n <= 6; n++) {
    const p = m1(n, ar(n));
    s += circle(p[0], p[1], 6, { fill: C.main, stroke: C.main });
    s += T(p[0], p[1] - 14, `a${n}`, { size: 12, color: C.sub });
  }
  s += plot(ar, 1, 6, 30, m1, C.main, 1.5, { dash: '5 3' });
  s += T(215, 110, '等差数列', { size: 15, weight: 'bold' });
  s += T(215, 135, 'an=a1+(n-1)d，公差 d', { size: 13, color: C.main });
  const m2 = makeMap(585, 260, 0, 7, 0, 10, 280, 280);
  s += axes(m2, 0, 7, 0, 10, {});
  const geo = (n) => 1.2 * Math.pow(1.5, n - 1);
  for (let n = 1; n <= 6; n++) {
    const p = m2(n, geo(n));
    s += circle(p[0], p[1], 6, { fill: C.red, stroke: C.red });
    s += T(p[0], p[1] - 14, `b${n}`, { size: 12, color: C.sub });
  }
  s += plot(geo, 1, 6, 30, m2, C.red, 1.5, { dash: '5 3' });
  s += T(585, 110, '等比数列', { size: 15, weight: 'bold' });
  s += T(585, 135, 'bn=b1·q^(n-1)，公比 q', { size: 13, color: C.red });
  s += T(400, 450, '数列是定义在正整数集上的函数，点列按 n 顺序排列', { size: 13, color: C.text });
  return {
    title: '数列',
    desc: '等差数列点列直线增长、等比数列点列指数增长，分别标注公差与公比。',
    body: s,
  };
};

/* 15. 导数与切线 */
builders['sx-deriv'] = () => {
  let s = '';
  const frames = [
    { x: 150, h: 1.0, label: 'h 较大' },
    { x: 390, h: 0.5, label: 'h 较小' },
    { x: 630, h: 0, label: 'h→0' },
  ];
  const f = (x) => x * x;
  for (const fr of frames) {
    const m = makeMap(fr.x, 250, 0, 2.4, -0.5, 4.5, 200, 260);
    s += axes(m, 0, 2.4, -0.5, 4.5, {});
    s += plot(f, 0.2, 2.0, 60, m, C.main, 2);
    const P = m(1, f(1));
    s += circle(P[0], P[1], 6, { fill: C.struct });
    s += T(P[0] - 10, P[1] + 22, 'P', { size: 12 });
    if (fr.h > 0) {
      const Qx = 1 + fr.h;
      const Q = m(Qx, f(Qx));
      s += line(P[0], P[1], Q[0], Q[1], { stroke: C.red, width: 1.8 });
      s += circle(Q[0], Q[1], 5, { fill: C.red });
      s += T(Q[0], Q[1] - 12, 'Q', { size: 12, color: C.red });
    } else {
      const t1 = m(0.3, 2 * 0.3 - 1), t2 = m(1.9, 2 * 1.9 - 1);
      s += line(t1[0], t1[1], t2[0], t2[1], { stroke: C.red, width: 1.8 });
    }
    s += T(fr.x, 430, fr.label, { size: 13, color: C.text });
  }
  s += T(400, 70, '割线斜率 [f(x+h)-f(x)]/h  →  切线斜率 f\'(x)', { size: 14, weight: 'bold' });
  s += T(150, 100, '割线 PQ', { size: 12, color: C.red });
  s += T(630, 100, '切线（在 P 点相切）', { size: 12, color: C.red });
  return {
    title: '导数与切线',
    desc: '割线随自变量增量 h 趋于 0 逼近切线，割线斜率极限即导数（切线斜率）。',
    body: s,
  };
};

/* 16. 圆锥曲线 */
builders['sx-conic'] = () => {
  let s = '';
  const ex = 150, ey = 250;
  const aE = 90, bE = 55, cE = Math.sqrt(aE * aE - bE * bE);
  s += `<ellipse cx="${ex}" cy="${ey}" rx="${aE}" ry="${bE}" fill="none" stroke="${C.main}" stroke-width="2"/>`;
  s += circle(ex - cE, ey, 5, { fill: C.red, stroke: C.red });
  s += circle(ex + cE, ey, 5, { fill: C.red, stroke: C.red });
  s += T(ex - cE, ey + 24, 'F1', { size: 12, color: C.red });
  s += T(ex + cE, ey + 24, 'F2', { size: 12, color: C.red });
  s += T(ex, 150, '椭圆', { size: 15, weight: 'bold' });
  s += T(ex, 175, '两焦点 F1、F2', { size: 12, color: C.sub });
  s += line(ex, 185, ex - cE, ey - 12, { stroke: C.sub, width: 1, marker: 'arr' });
  const hx = 400, hy = 250;
  const aH = 55, bH = 40, cH = Math.sqrt(aH * aH + bH * bH);
  s += line(hx - 70, hy - (bH / aH) * 70, hx + 70, hy + (bH / aH) * 70, { stroke: C.sub, width: 1, dash: '5 4' });
  s += line(hx - 70, hy + (bH / aH) * 70, hx + 70, hy - (bH / aH) * 70, { stroke: C.sub, width: 1, dash: '5 4' });
  for (const side of [-1, 1]) {
    const pts = [];
    for (let yy = -55; yy <= 55; yy += 2) {
      const xx = side * aH * Math.sqrt(1 + (yy * yy) / (bH * bH));
      pts.push([hx + xx, hy - yy]);
    }
    s += polyline(pts, C.main, 2);
  }
  s += circle(hx - cH, hy, 5, { fill: C.red, stroke: C.red });
  s += circle(hx + cH, hy, 5, { fill: C.red, stroke: C.red });
  s += T(hx - cH, hy + 24, 'F1', { size: 12, color: C.red });
  s += T(hx + cH, hy + 24, 'F2', { size: 12, color: C.red });
  s += T(hx, 150, '双曲线', { size: 15, weight: 'bold' });
  s += T(hx, 175, '两焦点与渐近线', { size: 12, color: C.sub });
  s += line(hx, 185, hx - cH, hy - 12, { stroke: C.sub, width: 1, marker: 'arr' });
  const px = 650, py = 330, p = 28;
  const parab = [];
  for (let x = -75; x <= 75; x += 3) parab.push([px + x, py - (x * x) / (4 * p)]);
  s += polyline(parab, C.main, 2);
  s += circle(px, py - p, 5, { fill: C.red, stroke: C.red });
  s += line(px - 80, py + p, px + 80, py + p, { stroke: C.sub, width: 1.5, dash: '6 4' });
  s += T(px + 12, py - p + 4, 'F', { size: 12, color: C.red, anchor: 'start' });
  s += T(px + 84, py + p + 4, '准线 l', { size: 12, color: C.sub, anchor: 'end' });
  s += T(px, 150, '抛物线', { size: 15, weight: 'bold' });
  s += T(px, 175, '焦点 F 与准线 l', { size: 12, color: C.sub });
  s += line(px, 185, px, py - p - 10, { stroke: C.sub, width: 1, marker: 'arr' });
  return {
    title: '圆锥曲线',
    desc: '椭圆、双曲线、抛物线并列，分别标出焦点、渐近线与准线。',
    body: s,
  };
};

const ORDER = [
  'sx-set', 'sx-func', 'sx-domain', 'sx-mono', 'sx-parity', 'sx-exp',
  'sx-log', 'sx-power', 'sx-zero', 'sx-trig-def', 'sx-trig-id', 'sx-trig-graph',
  'sx-trig-transform', 'sx-seq', 'sx-deriv', 'sx-conic',
];

function assemble(body, title, desc) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
<title>${esc(title)}</title>
<desc>${esc(desc)}</desc>
${grid()}
${DEFS}
${body}
</svg>\n`;
}

for (const id of ORDER) {
  const { body, title, desc } = builders[id]();
  fs.writeFileSync(path.join(DIR, `${id}.svg`), assemble(body, title, desc), 'utf8');
  console.log(`written ${id}.svg`);
}
console.log(`done: ${ORDER.length} svgs`);
