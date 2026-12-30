import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { listeningCards } from './cards-01-listening.mjs';
import { readingCards } from './cards-02-reading.mjs';
import { restCards } from './cards-03-rest.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, 'method-cards-yy.json');
const raw = [...listeningCards, ...readingCards, ...restCards].sort((a, b) => a.n - b.n);
if (raw.length !== 67) throw new Error(`expected 67 cards, got ${raw.length}`);

const toolUse = {
  '词义猜测法': '根据上下文猜词义',
  '语法填空法': '判断句子成分并填词形',
  '七选五衔接法': '看空格前后句的指代与逻辑',
  '完形逻辑法': '根据上下文补全语义',
  '写作审题法': '分析写作任务与提纲',
  '长难句拆解法': '拆分句子主干与从句',
  '听力数字计算法': '听录音抓数字并运算',
  '完形词义辨析法': '在语篇中辨析近义词',
  '写作结构法': '组织作文段落与要点',
  '听力场景推断法': '根据对话判断场景与身份',
  '听力细节定位法': '听录音定位具体信息',
  '阅读主旨概括法': '概括全文主旨与写作目的',
  '语法单句填空法': '在单句中填单词或词形',
  '阅读词义猜测法': '在阅读语篇中猜词义',
};

function catOf(n) {
  if (n <= 20) return 'listening';
  if (n <= 40) return 'reading';
  if (n <= 55) return 'cloze';
  if (n <= 65) return 'grammar';
  return 'writing';
}
const catMeta = {
  listening: {
    label: '听力理解', family: '听力工具',
    wrongPool: ['词义猜测法', '语法填空法', '七选五衔接法', '完形逻辑法', '写作审题法'],
    need: '从录音原文/题干抓身份、场景、数字或同义转述',
  },
  reading: {
    label: '阅读理解', family: '阅读工具',
    wrongPool: ['听力数字计算法', '语法填空法', '完形词义辨析法', '写作结构法', '听力场景推断法'],
    need: '回原文定位并核对选项与原文的对应',
  },
  cloze: {
    label: '完形填空', family: '完形工具',
    wrongPool: ['听力数字计算法', '语法填空法', '七选五衔接法', '写作结构法', '长难句拆解法'],
    need: '结合上下文语义、复现和搭配补空',
  },
  grammar: {
    label: '语法填空', family: '语法工具',
    wrongPool: ['听力场景推断法', '阅读主旨概括法', '完形词义辨析法', '写作结构法', '词义猜测法'],
    need: '判断句子成分、时态语态与词形变化',
  },
  writing: {
    label: '写作', family: '写作工具',
    wrongPool: ['听力细节定位法', '语法单句填空法', '完形词义辨析法', '七选五衔接法', '阅读词义猜测法'],
    need: '按写作任务要求组织内容、结构与理由',
  },
};

const extraPitfalls = {
  41: '只看空格前文，忽略后文对 realization 的解释',
  42: '把三小时半当成“甚至远”选 even，忽略 Though 的反差',
  43: '看到后面的 were 就选 tests，忽略问句复现',
  44: '把 novelty 只理解成“新颖性”，忽略此处指人',
  45: '只按形容词词性选，不看 for 的固定搭配',
  46: '把 complain 当不及物动词，漏掉 about',
  47: '看到 sure 就顺推因果，误选 therefore',
  48: '按“保护小镇”的正面情绪选 protecting',
  49: '把 value 只当名词，不知道可作动词“珍视”',
  50: '把 extension 只理解成“延长”，忽略“延伸成员”',
  51: '被上一句的 outside 带偏选 landscape，忽略 this 概括全段',
  52: '把 surroundings 与 belongings 形近混淆',
  53: '把 look forward to 的 to 当不定式，未接名词 visits',
  54: '把 experience 只当不可数“经验”，此处是可数“经历”',
  55: '把 trust 与 inspire 混淆，忽略 roots 指引导向',
  61: '把 trade for 与 trade with 混淆（with 接交易对象）',
};

const cards = raw.map((it, idx) => {
  const nn = String(it.n).padStart(2, '0');
  const cat = catOf(it.n);
  const meta = catMeta[cat];
  const pos = idx % 4;
  const wrongs = meta.wrongPool.filter(x => x !== it.tool).slice(0, 3);
  if (wrongs.length !== 3) throw new Error(`not enough wrong tools for ${it.n}`);
  const choices = [];
  let wi = 0;
  for (let k = 0; k < 4; k++) {
    if (k === pos) {
      choices.push({
        name: it.tool,
        correct: true,
        feedback: `对：本题用「${it.tool}」。第一步：${it.first[0]}；再${it.first[1]}。${it.check}`,
      });
    } else {
      const w = wrongs[wi++];
      choices.push({
        name: w,
        correct: false,
        feedback: `不对：「${w}」主要用于${toolUse[w] || '另一类任务'}，但本题是${meta.label}，要${meta.need}；先换「${it.tool}」。`,
      });
    }
  }
  return {
    id: `M-YY-${nn}`,
    questionId: `GK2026-YY-${nn}`,
    short: it.short,
    firstLook: it.first,
    tool: { name: it.tool, family: meta.family },
    toolChoices: choices,
    thinking: it.think,
    answer: { form: it.form, check: it.check },
    pitfalls: it.pitfalls.length >= 2 ? it.pitfalls : [...it.pitfalls, extraPitfalls[it.n] || '只凭印象选，未回原文或搭配核对。'],
    reviewStatus: 'draft',
    sourceRefs: [
      { kind: 'question-bank', ref: 'content/quiz/banks/gk2026-hb-YY.json', itemId: `GK2026-YY-${nn}` },
      { kind: 'question-source', ref: '学业工作台/料/题库/2026湖北新高考I卷-A级打印版/2026高考湖北新高考I卷-英语-打印版.html' },
    ],
    review: {
      status: 'draft',
      reviewer: null,
      reviewedAt: null,
      methodLibrary: 'self-authored-en-v0.1',
      notes: '待英语教师逐卡审定；方法名为自拟草案，不冒充教辅原方法名。听力 1—20 无音频，仅用题库解析所附录音原文作听后复盘，不冒充真实听力训练。',
    },
    methodLibrary: 'self-authored-en-v0.1',
  };
});

const pack = {
  schema: 'p209/method-cards-yy/v0.1',
  subjectCode: 'YY',
  title: '2026 湖北高考英语 · 67 题五步方法卡',
  baseDate: '2026-12-30',
  examDate: '2026-06-08',
  cards,
};
fs.writeFileSync(OUT, JSON.stringify(pack, null, 2) + '\n', 'utf8');
const posCounts = [0, 1, 2, 3].map(p => cards.filter(c => c.toolChoices.findIndex(t => t.correct) === p).length);
const tools = [...new Set(cards.map(c => c.tool.name))];
console.log(JSON.stringify({ ok: true, cards: cards.length, posCounts, toolCount: tools.length, bytes: fs.statSync(OUT).size }, null, 2));
