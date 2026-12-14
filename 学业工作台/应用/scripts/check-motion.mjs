/* check-motion.mjs — 三维与微交互的单一源护栏
   ① 只允许一套动效实现：深度/视差/进场在 styles/depth.css，变量在 config/settings.js；
      再出现 motion.css / motion-fx.js 这类并行实现即 FAIL。
   ② --px/--py/--sy 只由 config/settings.js 写入，样式表不得写这三个变量。
   ③ depth.css 必须具备三维层次（perspective / preserve-3d / translateZ）与按压回弹（:active）。
   ④ 减弱动效块必须同时复位 animation / transition / transform / perspective。
   ⑤ 动效只用 transform 与 opacity：大块选择器上不得出现 filter: blur() 或 backdrop-filter。
   ⑥ 过渡时长 ≤ 400ms（进场动画不计此限，另有总开关）。 */

import fs from 'node:fs';
import path from 'node:path';

const APP = process.cwd();
const read = (p) => fs.readFileSync(path.join(APP, p), 'utf8');
const fails = [];

for (const p of ['styles/motion.css', 'src/motion-fx.js', 'styles/motion-fx.css']) {
  if (fs.existsSync(path.join(APP, p))) fails.push(`出现并行动效实现：${p}（应当只留 depth.css + settings.js）`);
}

let depth = '';
try {
  depth = read('styles/depth.css');
} catch {
  fails.push('缺 styles/depth.css');
}

const cssFiles = fs.readdirSync(path.join(APP, 'styles')).filter((f) => f.endsWith('.css'));
for (const f of cssFiles) {
  const css = read(`styles/${f}`);
  const setVar = css.match(/--(?:px|py|sy)\s*:/g);
  if (setVar) fails.push(`styles/${f} 直接声明了视差变量 ${[...new Set(setVar)].join(' ')}，应只由 settings.js 写`);
}

if (depth) {
  const need = [
    [/perspective\s*:\s*\d+px/, '三维透视 perspective: <N>px'],
    [/transform-style\s*:\s*preserve-3d/, '容器 transform-style: preserve-3d'],
    [/translateZ\(\s*-?\d+px\s*\)/, '卡片 translateZ 分层'],
    [/:active\s*\{[^}]*transform\s*:/, '按压回弹 :active 变换'],
  ];
  for (const [re, label] of need) {
    if (!re.test(depth)) fails.push(`depth.css 缺 ${label}`);
  }

  const reduceAt = depth.search(/@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  if (reduceAt < 0) {
    fails.push('depth.css 缺 prefers-reduced-motion 降级块');
  } else {
    /* 降级块是文件最后一个媒体块，直接取到文件末尾，避免嵌套花括号截断 */
    const blk = depth.slice(reduceAt);
    for (const [re, label] of [
      [/animation\s*:\s*none/, 'animation: none'],
      [/transition\s*:\s*none/, 'transition: none'],
      [/transform\s*:\s*none/, 'transform: none'],
      [/perspective\s*:\s*none/, 'perspective: none'],
    ]) {
      if (!re.test(blk)) fails.push(`减弱动效块缺 ${label}`);
    }
  }

  const ruleRe = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = ruleRe.exec(depth))) {
    const sel = m[1].trim();
    const body = m[2];
    const onBigBlock = /(^|[\s,])(html|body|\.page)(\s|,|$)/.test(sel) && !/\.card|\.btn|\.pill/.test(sel);
    if (onBigBlock && /(filter\s*:\s*blur\(|backdrop-filter\s*:)/.test(body)) {
      fails.push(`大块选择器 ${sel} 上出现 blur/backdrop-filter`);
    }
  }

  const transRe = /transition\s*:\s*([^;]+);/g;
  let t;
  while ((t = transRe.exec(depth))) {
    for (const tok of t[1].match(/(?<![\d.])\d+(?:\.\d+)?(?:ms|s)\b/g) || []) {
      const ms = tok.endsWith('ms') ? parseFloat(tok) : parseFloat(tok) * 1000;
      if (ms > 400) fails.push(`transition 时长 ${tok} 超过 400ms`);
    }
  }
}

const settings = read('config/settings.js');
for (const v of ['--px', '--py', '--sy']) {
  if (!new RegExp(`setProperty\\('${v}'`).test(settings)) fails.push(`settings.js 未写入 ${v}`);
}
if (!/hover:\s*hover/.test(settings)) fails.push('settings.js 指针视差缺精确指针守卫');
if (!/prefers-reduced-motion:\s*reduce/.test(settings)) fails.push('settings.js 指针视差缺减弱动效守卫');

if (fails.length) {
  console.log('check-motion：FAIL');
  fails.forEach((f) => console.log('  - ' + f));
  process.exit(1);
}
console.log(`check-motion：PASS（单一实现 depth.css + settings.js；三维层次、按压回弹、减弱动效复位均在场；${cssFiles.length} 份样式表无重复视差变量）`);