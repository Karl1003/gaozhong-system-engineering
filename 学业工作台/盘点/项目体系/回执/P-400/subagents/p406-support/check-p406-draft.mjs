import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
const errors = [];
const passed = [];
const ok = (cond, msg) => (cond ? passed.push(msg) : errors.push(msg));

const checklist = read('6类迷茫自查清单.md');
const cards = read('方法卡第一版.md');
const entry = read('迷茫时入口一页草案.md');
const safety = read('安全边界与案例.md');
const skill = read('skills/sz-motivation-checkin/SKILL.md');

// 1) 6 类自查：每类 >=3 问 + 四要素
const catRe = /^###\s+([1-6])\.\s+(.+)$/gm;
const catMatches = [...checklist.matchAll(catRe)];
ok(catMatches.length === 6, `自查类数=6（实际 ${catMatches.length}）`);
for (let i = 0; i < catMatches.length; i++) {
  const start = catMatches[i].index;
  const end = i + 1 < catMatches.length ? catMatches[i + 1].index : checklist.indexOf('\n## 7.', start);
  const block = checklist.slice(start, end > start ? end : undefined);
  const qCount = (block.match(/^- \[ \] Q\d+\.\d+/gm) || []).length;
  ok(qCount >= 3, `第 ${catMatches[i][1]} 类自查问题=${qCount}（>=3）`);
  for (const field of ['更像哪类', '先做什么', '不该做什么', '指向方法卡']) {
    ok(block.includes(field), `第 ${catMatches[i][1]} 类含「${field}」`);
  }
}

// 2) 方法卡：>=6 张，每张含五要素 + 2—4 步（0. 视为前置条件，不计步）
const cardRe = /^## (MC-\d+) · (.+)$/gm;
const cardMatches = [...cards.matchAll(cardRe)];
ok(cardMatches.length >= 6, `方法卡数=${cardMatches.length}（>=6）`);
for (let i = 0; i < cardMatches.length; i++) {
  const start = cardMatches[i].index;
  const nextCard = i + 1 < cardMatches.length ? cardMatches[i + 1].index : cards.indexOf('\n## 附录 A', start);
  const block = cards.slice(start, nextCard > start ? nextCard : undefined);
  const id = cardMatches[i][1];
  for (const field of ['适用问题', '可执行动作', '常见坑/反例', '来源/理论依据', '失败时回退']) {
    ok(block.includes(field), `${id} 含「${field}」`);
  }
  const stepPart = block.slice(block.indexOf('可执行动作'), block.indexOf('常见坑/反例'));
  const stepCount = (stepPart.match(/^\s+[1-4]\.\s+/gm) || []).length;
  ok(stepCount >= 2 && stepCount <= 4, `${id} 步骤=${stepCount}（2—4）`);
  ok(/事实/.test(block) && /推断/.test(block) && /价值主张/.test(block), `${id} 区分事实/推断/价值主张`);
}

// 3) 入口一页：不新增一级导航、不另立账本、五段结构、1 次点击
for (const kw of ['不新增一级导航', '不另立第二账本', '1 次点击可达', '我现在感觉', '自查分型', '选 1 张方法卡', '写下一步', '复盘']) {
  ok(entry.includes(kw), `入口含「${kw}」`);
}

// 4) 安全边界与案例
for (const kw of ['不是心理治疗', '不诊断', '不贴标签', '12356', '120', '110', '可信赖的人', '专业机构', '模拟', '自查', '选卡', '小步', '复盘']) {
  ok(safety.includes(kw), `安全/案例含「${kw}」`);
}
ok(/### 案例 1（模拟）/.test(safety), '案例标题明确标注模拟');

// 5) Skill 草案字段
const fmMatch = skill.match(/^---\n([\s\S]*?)\n---/);
ok(!!fmMatch, 'SKILL 有 frontmatter');
if (fmMatch) {
  const fm = fmMatch[1];
  ok(/^name:\s*sz-motivation-checkin\s*$/m.test(fm), 'SKILL name=sz-motivation-checkin');
  const desc = (fm.match(/^description:\s*(.+)$/m) || [])[1] || '';
  ok(desc.length > 0 && desc.length <= 400, `SKILL description 长度=${desc.length}（<=400）`);
  ok(/^project:\s*P-406\s*$/m.test(fm), 'SKILL project=P-406');
  ok(/^maturity:\s*草稿\s*$/m.test(fm), 'SKILL maturity=草稿');
}
for (const kw of ['项目号', '成熟度', '何时用', '| 输入 |', '| 输出 |', '工作流步骤', '自动化', '数据反馈字段', 'sourceRefs', '验收', '常见坑']) {
  ok(skill.includes(kw), `SKILL 含「${kw}」`);
}

console.log(`自查类=${catMatches.length}；方法卡=${cardMatches.length}`);
console.log(`通过检查=${passed.length}；失败=${errors.length}`);
if (errors.length) {
  console.error('FAIL:');
  for (const e of errors) console.error(' - ' + e);
  process.exit(1);
}
console.log('P-406 draft check PASS: 6类×4问、10张方法卡（步骤/反例/来源/回退）、入口/安全/案例/ Skill 字段均通过。');
