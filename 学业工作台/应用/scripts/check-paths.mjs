#!/usr/bin/env node
/**
 * check-paths.mjs · 路径可移植闸门（无依赖）
 * 扫两类问题：
 *   T1 盘符绝对路径（E:/… 或 E:\…）：代码与页面里都不许出现，路径一律从脚本自身位置推导。
 *   T2 已退场路径片段（产出物 / 外包交付 / 宪法与纲领 …）：代码里引用即视为断链。
 * 扫描面 = 构建只读的那些位 + 法 + 技能脚本；账（规划/盘点/交接/全景图/工作台账）只留证据，允许引用历史路径，不扫。
 * 用法：node scripts/check-paths.mjs
 * 退出码：0 = 零命中；1 = 存在命中（逐条列出）。
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const TAI = fileURLToPath(new URL('../..', import.meta.url)); // 学业工作台
const EXTRA = fileURLToPath(new URL('../../..', import.meta.url)); // 工程根

const TARGETS = [
  join(TAI, '应用'),
  join(TAI, '源'),
  join(TAI, '子台'),
  join(TAI, '工具链'),
  join(TAI, '法'),
  join(TAI, 'content'),
  join(EXTRA, '本地AGENTS/.skills'),
];

const SKIP_DIR = /(^|[\\/])(node_modules|\.git|历史|料|网页版|发布|desktop[\\/]build|\.cache|\.[^\\/]*tmp[^\\/]*)/i;
const DOC = /\.(md|txt)$/i;

const ABS = /(?<![A-Za-z0-9])[A-Za-z]:[\\/]/;
const RETIRED = /(产出物|外包交付|宪法与纲领)[\\/]/;

// 白名单 = 账，不是掩盖：只放「绝对路径本身就是数据」或「待处理但有据」的位置。
const ALLOW = [
  { glob: '学业工作台/法/执行器/', why: '执行器按设计引用 结果件／归档回稿／材料库' },
  { glob: '学业工作台/工具链/巧传成范/server/', why: '电子书库与扫描根登记表，绝对路径是数据本身' },
  { glob: '学业工作台/工具链/巧传成范/site/resources.json', why: '同上，资源登记表' },
  { glob: '学业工作台/工具链/工具与脚本/', why: '离线环境脚本，依赖外部 python 库' },
  { glob: '学业工作台/应用/scripts/build-web.ps1', why: '脱敏替换规则，串里必然出现旧路径' },
  { glob: '学业工作台/应用/守中致通-手机版.html', why: '手机版为生成物，等明确要求更新时重建' },
  { glob: '学业工作台/源/建设区/AI主题全景.html', why: '旧参考层，只读不再改' },
  { glob: '学业工作台/content/reports/', why: '历史体检报告快照' },
  { glob: '学业工作台/子台/', why: '内联快照含历史数据源标注，随子台重构清理' },
  { glob: '学业工作台/源/知识库/', why: '9.8 MB 单体源待拆分（U-02），内联数据含旧路径' },
  { glob: '学业工作台/工具链/巧传成范/admin/', why: '扫描目录默认值，指向本机电子书库' },
  { glob: '学业工作台/工具链/agent-dispatch/', why: '派单配置：记录各平台客户端安装路径与本机缓存，绝对路径是数据本身；OUT_ROOT 待改推导' },
  { glob: '学业工作台/应用/runtime/', why: '运行时清单记录源件绝对位置，供本机体检' },
  { glob: '学业工作台/应用/data/subview/', why: '试卷来源路径是数据本身，指向已结案的旧工作空间，随重构改指 料/试卷' },
  { glob: '学业工作台/content/quiz/', why: '真题与导引题库含 LaTeX 反斜杠命令，不是本机盘符路径' },
  { glob: '学业工作台/应用/data/quiz/', why: '题库按需分片生成物，数学公式含 LaTeX 反斜杠' },
  { glob: '学业工作台/应用/data/quiz-index.js', why: '题库清单生成物，随题库源同步' },
];

// 文档与报告允许引用绝对路径（人要照抄），但代码里一律不许。
function level(rel, ext) {
  if (['.md', '.txt', '.url'].includes(ext)) return 'WARN';
  if (/^(content|法)\/(reports|过程)\//.test(rel)) return 'WARN';
  return 'FAIL';
}

function* walk(p) {
  let st;
  try { st = statSync(p); } catch { return; }
  if (st.isDirectory()) {
    for (const name of readdirSync(p)) {
      if (SKIP_DIR.test(join(p, name))) continue;
      yield* walk(join(p, name));
    }
  } else {
    yield p;
  }
}

function isCommentLine(file, line) {
  const s = line.trim();
  if (!s) return true;
  if (/\.(js|mjs|css)$/i.test(file)) return s.startsWith('//') || s.startsWith('/*') || s.startsWith('*');
  if (/\.(ps1|py)$/i.test(file)) return s.startsWith('#');
  return false;
}

let fail = 0, warn = 0;
for (const root of TARGETS) {
  for (const f of walk(root)) {
    const ext = extname(f).toLowerCase();
    if (!['.html', '.js', '.mjs', '.cjs', '.css', '.json', '.py', '.ps1', '.cmd', '.md', '.txt', '.url'].includes(ext)) continue;
    const rel = relative(EXTRA, f).replace(/\\/g, '/');
    if (ALLOW.some((a) => rel.startsWith(a.glob))) continue;
    const lv = level(rel, ext);
    const lines = readFileSync(f, 'utf8').split('\n');
    lines.forEach((line, i) => {
      if (isCommentLine(f, line)) return;
      if (ABS.test(line)) {
        if (lv === 'FAIL') fail++; else warn++;
        console.log(`${lv} ${rel}:${i + 1}  ${line.trim().slice(0, 130)}`);
      } else if (RETIRED.test(line)) {
        if (lv === 'FAIL') fail++; else warn++;
        console.log(`${lv} ${rel}:${i + 1}  ${line.trim().slice(0, 130)}`);
      }
    });
  }
}

if (fail) {
  console.log(`\n结果：FAIL ${fail} 处（代码或入口里的盘符／退场路径），WARN ${warn} 处（文档引用，可留）。先清 FAIL 再交付。`);
  process.exit(1);
}
console.log(`check-paths：FAIL 0；WARN ${warn} 处（文档里的绝对路径引用，不影响运行），PASS`);
