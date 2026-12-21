const fs = require('fs'), vm = require('vm'), path = require('path');
const APP = 'E:\\高中系统工程\\学业工作台\\应用';
const OUT = 'E:\\高中系统工程\\学业工作台\\收件箱\\20261221-英语必背朗读';
const sb = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(APP, 'data/templates.js'), 'utf8'), sb);
const list = (sb.window.WB_TEMPLATES || sb.WB_TEMPLATES).list.filter(t => t.s === 'YY' && t.kind === '背诵');
const override = {
  'YY-B1': ['I am writing to suggest or apply for...', 'To help students..., we will hold...', 'Good morning, everyone. Today I\'d like to talk about...'],
  'YY-B3': ['I would appreciate it if you could...', 'Please sign up before... Everyone is welcome.', 'Let\'s take action from today.', 'It was a day worth remembering.'],
  'YY-B5': ['I am writing to invite you to take part in...', 'The activity will be held at ... on ...', 'It will include... and..., which will help you...', 'I would be grateful if you could accept my invitation.', 'I am looking forward to your early reply.'],
  'YY-B10': ['Notice.', 'To enrich students\' school life, an activity themed... will be held...', 'It will take place at ... on ..., during which...', 'Those who are interested are expected to...', 'Please sign up before... All are welcome.'],
  'YY-B16': ['I am writing to complain about...', 'Much to my disappointment, ...', 'What\'s worse, ...', 'I sincerely hope you will look into this matter and solve it as soon as possible.'],
  'YY-B18': ['I am writing to submit my article titled ... to ...', 'The article focuses on..., aiming to...', 'In the article, I mainly share... with readers.', 'I would appreciate it if you could consider my article.'],
  'YY-B25': ['Hearing his words, I stepped forward, looked into his eyes, and said...', '..., he whispered, his voice trembling.', 'She laughed, wiping a tear from her cheek.', 'Without hesitation, he rushed forward and offered a helping hand.']
};
function cleanItem(raw) {
  let s = String(raw || '').trim();
  if (/[\u4e00-\u9fff]/.test(s)) {
    const m = s.match(/^[^:：]*[：:]\s*(.+)$/);
    if (m && /[A-Za-z]{2,}/.test(m[1])) s = m[1].trim(); else return '';
  }
  if (!/[A-Za-z]{3,}/.test(s)) return '';
  s = s.replace(/…/g, '...').replace(/\s+\+\s+/g, ' and ').replace(/\s*\/\s*/g, ', ').replace(/\s+/g, ' ').trim();
  if (/^notice,\s*notice\.?$/i.test(s)) s = 'Notice.';
  s = s.replace(/,\s*\.\.\./g, ', ...').replace(/\.\.\.\.+/g, '...');
  return s;
}
function groupText(t) {
  const parts = override[t.id] ? override[t.id] : (t.items || []).map(cleanItem).filter(Boolean);
  return parts.join('\n\n');
}
const out = list.map((t, i) => ({ no: i + 1, id: t.id, title: t.title, file: `朗读-必背英语-${String(i + 1).padStart(2, '0')}-${t.title.replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, '')}.mp3`, text: groupText(t) }));
fs.writeFileSync(path.join(OUT, 'en-recite-plan.json'), JSON.stringify(out, null, 2), 'utf8');
out.forEach(x => { console.log('##', x.no, x.id, x.title, '|', x.file); console.log(x.text); console.log(''); });