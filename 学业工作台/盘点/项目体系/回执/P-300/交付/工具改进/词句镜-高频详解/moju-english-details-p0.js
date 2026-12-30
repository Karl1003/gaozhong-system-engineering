/* 词句镜 · 高频词详解补录 P0（2026-12-30）
 * 8 字段结构：[音标, 学段·词频, 词源, 释义, 例句短语, 派生词, 考点, 例句]
 * 追加进 window.MOJU_ENGLISH_DATA.details，须在 moju-english-data.js 之后加载。 */
(function () {
  'use strict';
  var D = window.MOJU_ENGLISH_DATA;
  if (!D || !D.details) return;
  var ADD = {
    'ability': ['əˈbɪləti', '高·四', 'able + -ity（名词后缀）', 'n. 能力；才能', 'the ability to do sth 做某事的能力', 'able a. 有能力的', '常考 ability to do sth；ability in/at 较少用', 'She has the ability to solve hard problems.'],
    'able': ['ˈeɪbl', '高·三', '拉丁 habilis「易握的」', 'a. 能够的；有能力的', 'be able to do sth', 'ability n. 能力；unable a. 不能的', 'be able to 强调“通过努力能做成”，can 侧重“本身会”', 'He was able to finish it on time.'],
    'abolish': ['əˈbɒlɪʃ', '高·选', '拉丁 abolere「毁掉」', 'v. 废除（法律、制度）', 'abolish slavery 废除奴隶制', 'abolition n. 废除', '只用于制度/法律/习俗，不用于物品', 'The country abolished the old law.'],
    'abortion': ['əˈbɔːʃn', '高·选', 'abort + -ion', 'n. 流产；中止', 'an abortion clinic 人工流产诊所', 'abort v. 中止；流产', '阅读中多作“中止、失败”解', 'The plan ended in abortion.'],
    'about': ['əˈbaʊt', '高·三', '古英语 abutan', 'prep. 关于；adv. 大约；到处', 'be about to do sth 正要；talk about 谈论', 'about 作“大约”时可修饰数词', 'be about to do...when... 句型', 'We are about to start when he came in.'],
    'above': ['əˈbʌv', '高·三', '古英语 abufan', 'prep. 在…上方；高于；超过', 'above all 首先；above average 高于平均', '—', 'above 表“高于、超出”，over 强调正上方/覆盖', 'The temperature is above 30 degrees.'],
    'abroad': ['əˈbrɔːd', '高·四', 'a-（在）+ broad（宽广）', 'adv. 在国外；到国外', 'go abroad 出国；study abroad 留学', '—', 'abroad 是副词，前不加 to；in the abroad 错', 'She plans to study abroad next year.'],
    'abrupt': ['əˈbrʌpt', '高·选', 'ab-（离）+ rupt（断）→ 突然断开', 'a. 突然的；唐突的', 'an abrupt end 突然结束', 'abruptly adv. 突然地', '修饰天气/变化/语气', 'The meeting came to an abrupt end.'],
    'absence': ['ˈæbsəns', '高·四', 'absent + -ce', 'n. 缺席；缺乏', 'in the absence of 缺少…时；absence of mind 心不在焉', 'absent a. 缺席的；absently adv.', 'in one’s absence 某人不在时', 'In his absence, the work was delayed.'],
    'absent': ['ˈæbsənt', '高·四', 'ab-（离）+ sent（存在）', 'a. 缺席的；心不在焉的', 'be absent from 缺席…', 'absence n. 缺席', 'be absent from，不用 absent in', 'He was absent from school yesterday.'],
    'absolute': ['ˈæbsəluːt', '高·四', 'ab- + solvere（解开）→ 完全解开', 'a. 绝对的；完全的', 'absolute power 绝对权力', 'absolutely adv. 绝对地', 'absolute 一般不用比较级；absolutely 可用于回答 yes', 'That is an absolute fact.'],
    'abstract': ['ˈæbstrækt', '高·四', 'abs-（离）+ tract（拉）→ 抽出本质', 'a. 抽象的 n. 摘要', 'abstract thinking 抽象思维；an abstract of the paper 论文摘要', 'abstraction n. 抽象', 'abstract 与 concrete（具体的）相对', 'Abstract ideas are hard to draw.'],
    'abundant': ['əˈbʌndənt', '高·四', 'ab- + und（波浪）→ 如潮涌来', 'a. 丰富的；大量的', 'be abundant in 富含…', 'abundance n. 丰富；abundantly adv.', 'be abundant in = be rich in', 'The area is abundant in coal.'],
    'abuse': ['əˈbjuːs', '高·四', 'ab-（偏离）+ use（使用）', 'v./n. 滥用；虐待', 'drug abuse 吸毒；abuse power 滥用权力', 'abusive a. 辱骂的', '名词与动词读音略异（n. /əˈbjuːs/ v. /əˈbjuːz/）', 'He was punished for abusing his power.'],
    'academic': ['ˌækəˈdemɪk', '高·四', 'academy + -ic', 'a. 学术的；学院的 n. 高校教师', 'academic performance 学业成绩', 'academy n. 学院；academically adv.', 'academic 与 professional（职业的）相对', 'Her academic results are excellent.'],
    'accelerate': ['əkˈseləreɪt', '高·选', 'ac-（向）+ celer（快）', 'v. 加速；促进', 'accelerate the process 加快进程', 'acceleration n. 加速度；accelerator n. 加速器', '物理：加速度 acceleration 是矢量', 'The car accelerated to 100 km/h.'],
    'accept': ['əkˈsept', '高·三', 'ac-（向）+ cept（拿）→ 接过', 'v. 接受；认可', 'accept an offer 接受提议；accept sb as 承认某人是', 'acceptable a. 可接受的；acceptance n. 接受', 'accept 表主观接受；receive 表收到（不一定接受）', 'I accept your invitation.'],
    'accessible': ['əkˈsesəbl', '高·四', 'access + -ible', 'a. 可到达的；可使用的；易懂的', 'be accessible to 对…开放/可接近', 'access n. 通道；accessibility n.', 'accessible to sb 与 accessible for 用法区分', 'The library is accessible to all students.'],
    'accomplish': ['əˈkʌmplɪʃ', '高·四', 'ac- + complish（完成）', 'v. 完成；实现', 'accomplish a task 完成任务', 'accomplishment n. 成就', 'accomplish 后接任务/目标，不接人', 'They accomplished the task ahead of time.'],
    'accumulate': ['əˈkjuːmjəleɪt', '高·四', 'ac- + cumul（堆）', 'v. 积累；积聚', 'accumulate knowledge 积累知识', 'accumulation n. 积累；accumulative a.', '物理/化学中表“积聚、沉积”', 'Dust accumulated on the desk.']
  };
  var n = 0;
  Object.keys(ADD).forEach(function (w) { if (!D.details[w]) { D.details[w] = ADD[w]; n++; } });
  window.MOJU_ENGLISH_DETAILS_P0 = { added: n, words: Object.keys(ADD) };
})();
