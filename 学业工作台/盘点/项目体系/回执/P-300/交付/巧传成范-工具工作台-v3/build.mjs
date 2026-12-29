#!/usr/bin/env node
// 构建：page.template.html + tools.json → 工具工作台.html（内联 JSON，离线单文件可双击打开）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const tpl = fs.readFileSync(path.join(here, 'page.template.html'), 'utf8');
const data = JSON.parse(fs.readFileSync(path.join(here, 'tools.json'), 'utf8'));
const DESC = { todo:'今天要做的事，勾掉一件算一件', pomodoro:'25 分钟专注 + 5 分钟休息，计时可暂停', calc:'四则与常用函数，随手算', unit:'长度、质量、时间、温度等单位互换', formula:'高中公式按学科检索，点开即看', graph:'函数 / 物理 / 化学 / 生物四类图像，调参看变化', solve:'分步演算与验算，卡住时用', words:'英语词句卡片，随时翻', chem:'反应类型判断与 16 个反应组合', password:'生成强密码，本地不上传', text:'字数统计、去空格、大小写等文本处理', ledger:'收支分类记账与月度汇总', convert:'JSON / CSV / 文本格式互转', matrix:'多方案多准则打分，做选择用', ai:'AI 工坊：把任务交给助手', guide:'使用说明与快捷键' };
for (const t of data.tools) { if (!t.desc || t.desc.length < 8) t.desc = DESC[t.id] || t.groupLabel; }
fs.writeFileSync(path.join(here, 'tools.json'), JSON.stringify(data, null, 1));
const LAB_BASE = '../../../../../../应用/zones/lab/';
const html = tpl.replace('__TOOLS_JSON__', JSON.stringify(data).replace(/</g, '\\u003c')).split('__LAB_BASE__').join(LAB_BASE);
fs.writeFileSync(path.join(here, '工具工作台.html'), html);
console.log('built 工具工作台.html', html.length, 'bytes; tools', data.tools.length);
