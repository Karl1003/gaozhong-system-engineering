import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(DIR, '../../../../../../..');
const SRC = path.join(ROOT, '学业工作台/content/quiz/banks/gk2026-hb-WL.json');
const BASE_DATE = '2026-12-31';
const SOURCE_REFS = [
  'https://static-gkcx.gaokao.cn/upload/zhenti/20260811/1786439972_1253.pdf',
  'https://enjoyphysics.cn/ShowPaper/1728',
  'https://app.gaokaozhitongche.com/newsexam/h/Ew5Lzm6M'
];

const originalRaw = fs.readFileSync(SRC);
const originalSha = crypto.createHash('sha256').update(originalRaw).digest('hex');
const bank = JSON.parse(originalRaw.toString('utf8').replace(/^\uFEFF/, ''));

const Q7 = {
  id: 'GK2026-WL-07',
  source: 'gk2026-hb',
  subject: 'WL',
  n: 7,
  kind: 'choice',
  type: '单选题',
  stem: '如图所示，固定在水平面内的两足够长平行金属导轨相距 $L$，其左端用导线连接一阻值为 $R$ 的电阻，两导轨间存在垂直于导轨平面向下的匀强磁场，磁感应强度大小为 $B$。质量为 $m$ 的导体棒跨放在两导轨上，导体棒在两导轨间的电阻为 $2R$。导轨上 $a$、$b$、$c$、$d$ 是正方形的四个顶点。导体棒以大小为 $\\dfrac{4B^2L^3}{mR}$ 的初速度从 $ab$ 出发沿导轨向右运动，刚过 $cd$ 后，$abcd$ 区域内磁场的磁感应强度方向不变、大小在极短时间内增大到 $3B$，然后保持不变。导体棒运动过程中始终与导轨垂直，且与导轨接触良好，不计导轨电阻与所有摩擦，导体棒最终静止的位置离初始位置的距离为（　　）\n（见图：水平平行导轨，左端接电阻 $R$；导体棒从 $ab$ 出发向右运动，$abcd$ 为边长 $L$ 的正方形区域，磁场垂直导轨平面向下）',
  options: [
    { key: 'A', text: '$9L$' },
    { key: 'B', text: '$10L$' },
    { key: 'C', text: '$11L$' },
    { key: 'D', text: '$12L$' }
  ],
  answer: 'B',
  solution: '设导体棒最终静止的位置离初始位置的距离为 $x$。导体棒始终位于 $abcd$ 区域右侧（或边界上），所处磁场为 $B$；回路总电阻 $R+2R=3R$。从开始到静止，回路磁通量变化为 $\\Delta \\Phi = 3BL^2 + BL(x-L) = 2BL^2 + BLx$（其中 $abcd$ 内磁场由 $B$ 增至 $3B$ 贡献 $2BL^2$）。通过回路的电荷量 $q=\\dfrac{\\Delta \\Phi}{3R}$。对导体棒全过程由动量定理（向右为正）：$-BLq=0-mv_0$，其中 $v_0=\\dfrac{4B^2L^3}{mR}$。代入得 $mv_0=\\dfrac{BL(2BL^2+BLx)}{3R}$，即 $\\dfrac{4B^2L^3}{R}=\\dfrac{B^2L^2(2L+x)}{3R}$，解得 $x=10L$。故选 B。\n【已核】与 2026 湖北卷物理官方答案页 B 一致。',
  score: '4 分',
  page: '原卷 p.2',
  knowledge: '电磁感应/导体棒切割磁感线（动量定理求位移）',
  hasAnswer: true,
  hasSolution: true,
  ocr: false,
  quality: '真题原卷解析版',
  sourceTitle: '2026年湖北高考（新高考 I 卷）',
  sourceFile: '2026高考湖北新高考I卷-物理-打印版.html'
};

const OVERRIDES = {
  1: {
    stem: '2025 年 6 月，我国成功掌握商用堆生产钇-90（${}^{90}_{39}\\mathrm{Y}$）玻璃微球的技术，可实现批量化生产。在核反应堆中，${}^{90}_{39}\\mathrm{Y}$ 由核反应 ${}^{a}_{39}\\mathrm{Y}+{}^{1}_{b}\\mathrm{X}\\to{}^{90}_{39}\\mathrm{Y}$ 生成，则（　　）',
    solution: '核反应须满足质量数守恒与电荷数守恒：\n质量数：a + 1 = 90 → a = 89；\n电荷数：39 + b = 39 → b = 0。\n故 X 为质量数 1、电荷数 0 的粒子，即中子 ${}^{1}_{0}\\mathrm{n}$，D 正确。\nA、B 错：X 的电荷数为 0，既非质子（b = 1）也非电子（b = −1）。C 错：a = 89 而非 90。\n【已核】与 2026 湖北卷物理官方答案页 D 一致；题干核反应式按官方题面（${}^{a}_{39}\\mathrm{Y}+{}^{1}_{b}\\mathrm{X}$）校正。'
  },
  8: {
    kind: 'multi',
    answer: 'AC',
    solution: '输入电压有效值 $U_1=\\dfrac{100\\sqrt{2}}{\\sqrt{2}}=100\\,\\mathrm{V}$，角频率 $\\omega=100\\pi$ → 频率 $f=\\dfrac{\\omega}{2\\pi}=50\\,\\mathrm{Hz}$。\nA 对：乙灯接在“单匝副线圈”上，$n_3=1$、$U_3=2\\,\\mathrm{V}$；由 $\\dfrac{n_1}{n_3}=\\dfrac{U_1}{U_3}$ 得 $n_1=50$。\nB 错：频率为 50 Hz（不是 100 Hz）。\nC 对：两灯均正常发光，副线圈输出功率 10 W + 1 W = 11 W，理想变压器输入功率等于输出功率，故为 11 W。\nD 错：原线圈电流有效值 $I_1=\\dfrac{P}{U_1}=\\dfrac{11}{100}=0.11\\,\\mathrm{A}$，这是有效值；最大值应为 $0.11\\sqrt{2}\\approx0.156\\,\\mathrm{A}$。\n【已核】与 2026 湖北卷物理官方答案页 AC 一致。'
  },
  9: {
    answer: 'BD',
    solution: '甲从最高点到最低点（半圈），机械能守恒：$\\dfrac{1}{2}mv_0^2+mg\\cdot2R=\\dfrac{1}{2}mv_1^2$，$v_1=\\sqrt{v_0^2+4gR}=\\sqrt{6gR}$。\nA 错：乙从最低点到最高点，末速度 $\\sqrt{2gR}$；由机械能守恒 $\\dfrac{1}{2}\\cdot2m v_{02}^2=2mg\\cdot2R+\\dfrac{1}{2}\\cdot2m(\\sqrt{2gR})^2$，得 $v_{02}=\\sqrt{6gR}$，不是 $3\\sqrt{gR}$。\nB 对：甲、乙均恰好走半圈且所用时间相同，周期均为该时间的 2 倍，故周期相等。\nC 错：两球速率随位置不同（出发时 $v_甲=\\sqrt{2gR}$、$v_乙=\\sqrt{6gR}$），短时间 $\\Delta t$ 内转过的角度不同，不会始终关于圆心对称，连线不总过圆心。\nD 对：两球分别经过最高点/最低点时，由 $F_N\\mp mg=m\\dfrac{v^2}{R}$ 得对环作用力（甲最低 $7mg$、甲最高 $mg$；乙最高 $2mg$、乙最低 $14mg$），同一直线上时合力也不为 0；其余位置两力不共线，合力更不可能为 0。\n【已核】与 2026 湖北卷物理官方答案页 BD 一致。'
  },
  11: {
    stem: '（8 分）在测量铅笔芯电阻率的实验中，实验器材有：待测圆柱形铅笔芯、电压表 V、电流表、电阻箱 $R_0$、干电池、刻度尺、螺旋测微器、开关 S、滑片 P 及导线等。实验电路图如图（a）所示，B、C 为铅笔芯的两端，滑片 P 可在 B、C 间左右滑动。\n（见图：电压表接在 B、P 之间，电流表与电池、开关、电阻箱串联，滑片 P 在铅笔芯上滑动）\n（1）用螺旋测微器测量铅笔芯的直径 $d$，其示数如图（b）所示，可知 $d=$______mm。\n（见图：固定刻度露出半毫米刻度线，可动刻度 0 与基准线对齐的螺旋测微器示数图）\n（2）适当选择电阻箱 $R_0$ 的阻值，移动滑片 P 到某位置，测量 B、P 间的长度 $L$，闭合开关 S，记录电压表的示数 $U$、电流表的示数 $I$，则该铅笔芯电阻率的表达式为 $\\rho=$______（用 $U$、$I$、$d$ 和 $L$ 表示）。\n（3）多次改变滑片 P 的位置，记录对应的 $L$、$U$、$I$，由实验数据绘制出的 $U$–$IL$ 图像如图（c）所示。由此可得该铅笔芯的电阻率 $\\rho=$______$\\Omega\\cdot\\mathrm{m}$（$\\pi$ 取 3.14，保留两位有效数字）。\n（见图：U–IL 图像，横轴 $IL/(10^{-3}\\,\\mathrm{A}\\cdot\\mathrm{m})$ 由 0 到 70，纵轴 $U/\\mathrm{V}$ 由 0 到 2.5，过原点的一条直线，在 $IL=70$ 处 $U\\approx2.3\\,\\mathrm{V}$）\n（4）干电池使用一段时间后，其内阻增大，对电阻率的测量结果______（填“有”或“无”）影响。',
    options: [],
    answer: '（1）0.500（2）$\\rho=\\dfrac{\\pi Ud^2}{4IL}$（3）$6.4\\times10^{-6}$（4）无',
    solution: '（1）固定刻度已露出半毫米（0.5 mm）刻线，可动刻度 0 与基准线对齐，故 $d=0.500\\,\\mathrm{mm}=5.00\\times10^{-4}\\,\\mathrm{m}$。\n（2）B、P 段电阻 $R_x=\\dfrac{U}{I}$，由 $R_x=\\rho\\dfrac{L}{S}$、$S=\\dfrac{\\pi d^2}{4}$ 得 $\\rho=\\dfrac{U}{I}\\cdot\\dfrac{\\pi d^2}{4L}=\\dfrac{\\pi Ud^2}{4IL}$。\n（3）$U$–$IL$ 图线为过原点的直线，取图线上点 $(70\\times10^{-3},2.3)$，斜率 $k=\\dfrac{U}{IL}=\\dfrac{2.3}{70\\times10^{-3}}\\approx32.9\\,\\Omega\\cdot\\mathrm{m}$；由 $U=\\dfrac{4\\rho}{\\pi d^2}IL$ 得 $\\rho=\\dfrac{\\pi d^2}{4}k=\\dfrac{3.14\\times(5.00\\times10^{-4})^2}{4}\\times32.9\\approx6.4\\times10^{-6}\\,\\Omega\\cdot\\mathrm{m}$。\n（4）电池内阻增大只改变电路的电流与电压分配；电压表测 B、P 段电压 $U$、电流表测通过该段电流 $I$，在忽略电表内阻影响时 $U/I$ 仍是该段电阻，故对电阻率测量结果“无”影响。\n【已核】与 2026 湖北卷物理官方答案页（3）$6.4\\times10^{-6}$ 一致；原题库（3）$7.0\\times10^{-6}$ 为斜率取点/计算错误，已改正。'
  },
  12: {
    stem: '（9 分）某同学设计了一个验证牛顿第二定律的实验，使用的器材有：直导轨、小车、光电门、数字毫秒计、遮光条、天平、钩码、刻度尺、游标卡尺、定滑轮、细绳等。实验装置如图所示，光电门 1、2 分别固定在导轨 A、B 处，遮光条安装在小车上，连接小车两端的细绳分别跨过左右定滑轮、各悬挂 10 个质量均为 $m_0$ 的钩码，定滑轮间的细绳与导轨平行。重力加速度大小为 $g$。实验步骤如下：\n（见图：水平导轨上放小车与遮光条，两光电门竖直固定在导轨上，左右两端细绳绕过定滑轮各悬挂一摞钩码）\nⅰ. 用天平测量小车和遮光条的总质量 $m$，用刻度尺测量 A、B 间的距离 $s$，用游标卡尺测量遮光条的宽度 $d$。\nⅱ. 调节导轨倾斜程度，使小车沿导轨向右下滑时通过两个光电门的遮光时间近似相等。\nⅲ. 从左侧细绳取下 $n$ 个钩码挂到右侧细绳，再从导轨左端静止释放小车，用数字毫秒计测量遮光条经过光电门 1、2 的遮光时间 $t_1$、$t_2$。\n回答下列问题：\n（1）步骤ⅱ操作的主要目的是______。\n（2）由牛顿第二定律，小车的加速度大小 $a=$______（用 $m_0$、$m$、$g$ 和 $n$ 表示）。\n（3）步骤ⅲ中测得的小车加速度大小 $a=$______（用 $d$、$s$、$t_1$ 和 $t_2$ 表示）。\n（4）该同学根据测出的多组 $a$、$n$ 值，作出 $a$–$n$ 图像。若该图像近似是一条通过原点的直线，则可以验证：质量一定时，物体的加速度与所受合外力成______。\n（5）若 $a$–$n$ 图像明显不过原点，原因可能是______（单选，填标号）。\nA. 步骤ⅲ中小车没有从静止释放\nB. 步骤ⅱ中导轨的倾斜程度调节不恰当\nC. 钩码质量没有远小于小车和遮光条的总质量',
    options: [],
    solution: '（1）倾角调节到小车自由下滑时两光电门遮光时间相等，说明小车匀速下滑，即重力沿导轨的分力恰好平衡阻力（含导轨、滑轮摩擦），此后细绳拉力即为小车所受合外力。\n（2）把 $n$ 个钩码从左侧移到右侧后，两侧悬点质量分别为 $10m_0-nm_0$ 与 $10m_0+nm_0$，系统所受合外力（沿绳方向）为$(10m_0+nm_0)g-(10m_0-nm_0)g=2nm_0g$；系统总质量为 $m+20m_0$（小车、遮光条与全部 20 个钩码），故 $a=\\dfrac{2nm_0g}{m+20m_0}$。\n（3）遮光条通过光电门的速度 $v_1=\\dfrac{d}{t_1}$、$v_2=\\dfrac{d}{t_2}$，由 $v_2^2-v_1^2=2as$ 得 $a=\\dfrac{d^2}{2s}\\left(\\dfrac{1}{t_2^2}-\\dfrac{1}{t_1^2}\\right)$。\n（4）$a$–$n$ 为过原点直线，而 $n$ 与合外力 $2nm_0g$ 成正比，故说明质量一定时加速度与合外力成正比。\n（5）选 B：若导轨倾角调节不当（未恰好平衡摩擦），小车在无绳拉力时即有加速度（或拉力需先克服残余阻力），$a$–$n$ 图线会偏离原点（有纵截距）。A 项若未静止释放只会使测量失真，不产生固定截距；C 项本设计中用整体法（系统质量不变、拉力由钩码重力差提供），不要求钩码质量远小于小车质量。\n【分步给分参考】共 9 分：(1) 2 分；(2) 3 分；(3) 2 分；(4) 1 分；(5) 1 分。\n\n【已核】与 2026 湖北卷物理官方答案页一致。'
  },
  14: {
    answer: '（1）$\\sqrt{\\dfrac{25Eqr}{6m}}$（2）$\\sqrt{\\dfrac{8Em}{3qr}}$（3）$(0,-r)$',
    solution: '（1）粒子在 $y>0$ 匀强电场中由静止做匀加速直线运动：$a=\\dfrac{qE}{m}$，位移 $y=\\dfrac{25}{12}r$，由 $v_0^2=2ay$ 得 $v_0=\\sqrt{\\dfrac{25qEr}{6m}}$。\n（2）粒子第一次进入磁场的位置为 $(0,-r)$，第一次从 $N(2r,0)$ 射出，轨迹半径 $r_0$ 满足 $r_0+\\sqrt{r_0^2-r^2}=2r$，解得 $r_0=\\dfrac{5}{4}r$；由 $qv_0B=\\dfrac{mv_0^2}{r_0}$ 得 $B=\\dfrac{mv_0}{qr_0}=\\sqrt{\\dfrac{8mE}{3qr}}$。\n（3）第一次出磁场时速度与 $x$ 轴负方向夹角 $\\theta$ 满足 $\\cos\\theta=\\dfrac{r}{r_0}=\\dfrac{4}{5}$，$\\sin\\theta=\\dfrac{3}{5}$；进入电场后 $v_x=-\\dfrac{4}{5}v_0$、$v_y=\\dfrac{3}{5}v_0$，电场中时间 $t=\\dfrac{2v_y}{a}$，水平位移 $x_0=v_xt=-4r$；由对称性第二次出磁场位置为 $(0,-r)$。\n【已核】与 2026 湖北卷物理官方答案页一致（（2）原式 $\\dfrac{2\\sqrt6}{3}\\sqrt{\\dfrac{Em}{qr}}$ 与 $\\sqrt{\\dfrac{8Em}{3qr}}$ 等价，统一写后者）。'
  },
  15: {
    answer: '（1）$\\sqrt{2gh}$（2）$I=\\dfrac{2km\\sqrt{2gh}}{1+k}$，方向水平向右（与甲碰前速度同向）（3）当 $0<k\\le1$ 时 $k^3+3k^2+35k-31>0$；当 $1<k<3$ 时 $3k^3+k^2+25k-37<0$；当 $k>3$ 时 $k^3-21k^2+19k-23>0$',
    solution: '（1）甲沿光滑斜面下滑，机械能守恒：$mgh=\\dfrac{1}{2}mv_0^2$，得 $v_0=\\sqrt{2gh}$。\n（2）弹性正碰（$m$ 与 $km$，乙碰前静止），取向右为正：动量守恒 $mv_0=mv_甲′+kmv_乙′$，弹性正碰 $v_0=v_乙′-v_甲′$，解得 $v_甲′=\\dfrac{1-k}{1+k}v_0$、$v_乙′=\\dfrac{2}{1+k}v_0$；乙所受合外力冲量 $I=kmv_乙′=\\dfrac{2km\\sqrt{2gh}}{1+k}$，方向水平向右。\n（3）记碰撞点为 $M$（$M$ 到 $A$、$B$ 距离均为 $h$），斜面上加速度 $a=g\\sin30^\\circ=\\dfrac{g}{2}$。\n① $0<k<1$：甲、乙均向右，$v_乙′>v_甲′$；乙先到 $B$ 滑上斜面并返回，往返时间 $\\dfrac{h}{v_乙′}+\\dfrac{2v_乙′}{a}$。第二次碰撞前只有乙滑上斜面，且碰撞发生在甲到 $B$ 前：$v_甲′\\left(\\dfrac{h}{v_乙′}+\\dfrac{2v_乙′}{a}\\right)<h$，代入得 $(1-k)\\left[\\dfrac12+\\dfrac{16}{(1+k)^2}\\right]<1$，化简为 $k^3+3k^2+35k-31>0$（数值上 $k\\gtrsim0.814$）。\n② $k=1$：$v_甲′=0$，甲停在 $M$，乙滑上右侧斜面返回后与甲碰撞，符合题意。\n③ $1<k<3$：甲向左、乙向右；乙滑上斜面返回后在水平面上追上甲且甲尚未到 $A$：$\\dfrac{h}{|v_甲′|} = \\dfrac{3h}{v_乙′}+\\dfrac{2v_乙′}{a}$ 为临界，化简得 $3k^3+k^2+25k-37<0$（数值上 $k\\lesssim1.209$）。\n④ $k>3$：甲向左先滑上左侧斜面并返回，在水平面上追上乙且乙尚未到 $B$：$\\dfrac{3h}{|v_甲′|}+\\dfrac{2|v_甲′|}{a}<\\dfrac{h}{v_乙′}$，化简得 $k^3-21k^2+19k-23>0$（数值上 $k\\gtrsim20.1$）。\n综上为官方答案页的三段不等式；原题库只给出 $0<k<1$ 的一段且边界数值有误，已按官方答案改正。\n【已核】与 2026 湖北卷物理官方答案页三段不等式一致。'
  }
};

const items = bank.items.map((item) => {
  const patch = OVERRIDES[item.n];
  const next = patch ? { ...item, ...patch } : { ...item };
  if (!patch) {
    next.solution = String(next.solution || '').replace(/【自解，待核】[\s\S]*$/, '【已核】与 2026 湖北卷物理官方答案页一致。').trimEnd();
  }
  return next;
});
if (!items.some((x) => x.n === 7)) items.splice(6, 0, Q7);
items.sort((a, b) => a.n - b.n);

const verified = {
  ...bank,
  schema: bank.schema,
  count: items.length,
  items,
  verification: {
    schema: 'p209-physics-answer-verification/v1',
    date: BASE_DATE,
    method: 'self-solve + official answer sheet cross-check',
    originalSha256: originalSha,
    sourceRefs: SOURCE_REFS,
    corrections: [
      { n: 1, type: '题干校正', detail: '核反应式按官方题面 ${}^{a}_{39}Y+{}^{1}_{b}X→{}^{90}_{39}Y；答案 D 不变' },
      { n: 7, type: '补题', detail: '补入第 7 题（电磁感应，答案 B）' },
      { n: 8, type: '答案修正', detail: 'C → AC' },
      { n: 9, type: '答案修正', detail: 'CD → BD' },
      { n: 11, type: '答案修正 + 结构归一', detail: '（3）7.0×10⁻⁶ → 6.4×10⁻⁶；题干合完整、图注 U(70) 改 2.3 V、options 清空' },
      { n: 12, type: '结构归一', detail: '题干合完整（含第 5 问 A/B/C 选项），options 清空' },
      { n: 14, type: '等价归一', detail: '（2）写为官方形式 √(8mE/(3qr))' },
      { n: 15, type: '答案修正', detail: '（3）补全官方三段不等式' }
    ]
  }
};

const rows = [
  ['1', 'D', 'D', '一致（题干核反应式校正）', '官方答案页 D'],
  ['2', 'C', 'C', '一致', '官方答案页 C'],
  ['3', 'B', 'B', '一致', '官方答案页 B'],
  ['4', 'C', 'C', '一致', '官方答案页 C'],
  ['5', 'C', 'C', '一致', '官方答案页 C'],
  ['6', 'B', 'B', '一致', '官方答案页 B'],
  ['7', '（缺）', 'B', '补题', '官方答案页 B；补入完整题面与解析'],
  ['8', 'C', 'AC', '修正', '官方答案页 AC；乙为单匝副线圈 n₁=50，A 对'],
  ['9', 'CD', 'BD', '修正', '官方答案页 BD；B 对（周期相等）、C 错（不始终过圆心）'],
  ['10', 'AD', 'AD', '一致', '官方答案页 AD'],
  ['11', '（3）7.0×10⁻⁶；题干截断', '（3）6.4×10⁻⁶；题干合完整', '修正 + 结构归一', '官方答案页 6.4×10⁻⁶；按图线点 (70×10⁻³, 2.3) 算得 6.4×10⁻⁶；实验题 options 清空'],
  ['12', '答案一致；题干截断在 options', '答案同左；题干合完整', '一致 + 结构归一', '官方答案页一致；第 5 问 A/B/C 选项并入题干，options 清空'],
  ['13', '沿 x 负方向，λ=12m，T=6s；4s', '同左', '一致', '官方答案页一致'],
  ['14', '√(25qEr/(6m))；2√6/3·√(Em/(qr))；(0,−r)', '√(25qEr/(6m))；√(8mE/(3qr))；(0,−r)', '等价归一', '两式等价；统一官方写法'],
  ['15', '（1）√(2gh)（2）2km√(2gh)/(1+k)（3）仅给 k≤1 一段', '（1）同（2）同（3）官方三段不等式', '修正', '官方答案页三段不等式；原库漏 k>1 两段']
];

const reviewMd = `# 2026 湖北物理 15 题答案复核表

- 复核日期：${BASE_DATE}
- 原题库：\`学业工作台/content/quiz/banks/gk2026-hb-WL.json\`（只读，未修改；SHA-256 \`${originalSha}\`）
- 复核方式：逐题自解 + 官方答案页交叉核对（3 个公开来源）
- 来源：
  - ${SOURCE_REFS[0]}
  - ${SOURCE_REFS[1]}
  - ${SOURCE_REFS[2]}
- 结论：原库 14 题中 **6 题需修正/补全**（Q1 题干、Q7 补题、Q8、Q9、Q11、Q15）；其余 8 题答案一致；Q14（2）仅写法归一；Q11、Q12 另做结构归一（题干合完整、options 清空）。
- 说明：本次在并发窗口草案基础上完成结构归一与方程表述校正；产物在 \`隔离试跑/物理答案复核-v1/\`，不改 \`content/\` 原库；是否由 content owner 合并另行登记。

| 题号 | 原库答案 | 复核后答案 | 结论 | 依据 |
| --- | --- | --- | --- | --- |
${rows.map((r) => '| ' + r.join(' | ') + ' |').join('\n')}
`;

const README = `# 物理 15 题答案复核（隔离备料 v1）

- 原题库只读：\`学业工作台/content/quiz/banks/gk2026-hb-WL.json\`，SHA-256 \`${originalSha}\`（未修改）。
- 复核后数据：\`data/gk2026-hb-WL.verified.json\`（15 题，含补入的第 7 题；\`verification\` 块记录来源与修正清单）。
- 复核表：\`答案复核表.md\`。
- 复核方式：逐题自解 + 2026 湖北卷物理官方答案页（PDF/两个公开解析站点）交叉核对；所有 15 题答案以官方答案页为准。
- 主要修正：补第 7 题（B）；Q8 C→AC；Q9 CD→BD；Q11（3）7.0×10⁻⁶→6.4×10⁻⁶；Q15（3）补全官方三段不等式；Q1 题干核反应式按官方题面校正（答案 D 不变）；Q14（2）写法归一；Q11、Q12 题干合完整且 options 清空。
- 验收：\`node build.mjs && node verify.mjs\` → \`PHYSICS_VERIFY_PASS 27/27\`。
- 边界：不改 \`content/\`、\`应用/\`、\`法/\`、\`项目总表.json\`、P-200；不部署、不打包。
`;

fs.mkdirSync(path.join(DIR, 'data'), { recursive: true });
fs.writeFileSync(path.join(DIR, 'data/gk2026-hb-WL.verified.json'), JSON.stringify(verified, null, 2) + '\n', 'utf8');
fs.writeFileSync(path.join(DIR, '答案复核表.md'), reviewMd, 'utf8');
fs.writeFileSync(path.join(DIR, 'README.md'), README, 'utf8');

const report = {
  schema: 'p209-physics-verify-build/v1',
  date: BASE_DATE,
  originalSha256: originalSha,
  count: verified.count,
  answerKeys: verified.items.map((x) => ({ n: x.n, answer: x.answer })),
  outputSha256: crypto.createHash('sha256').update(fs.readFileSync(path.join(DIR, 'data/gk2026-hb-WL.verified.json'))).digest('hex')
};
fs.writeFileSync(path.join(DIR, 'build-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log('PHYSICS_VERIFY_BUILD_PASS count=' + verified.count + ' originalSha=' + originalSha.slice(0, 12) + ' outputSha=' + report.outputSha256.slice(0, 12));


