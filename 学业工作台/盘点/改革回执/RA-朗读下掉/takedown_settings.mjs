import fs from 'node:fs';
const fp = 'E:/高中系统工程/学业工作台/应用/config/settings.js';
let t = fs.readFileSync(fp, 'utf8');
function rep(a, b, label) { if (!t.includes(a)) throw new Error('missing ' + label); t = t.replace(a, b); console.log('ok', label); }
function cut(a, b, label) { const i = t.indexOf(a), j = t.indexOf(b, i + a.length); if (i < 0 || j < 0) throw new Error('cut missing ' + label + ' ' + i + ' ' + j); t = t.slice(0, i) + t.slice(j); console.log('cut', label, j - i); }
rep("        row('朗读时', '背课文或朗读时如何让位。', seg('bgmDuck', [['mute', '静音'], ['low', '压低']])) +\n", '', 'bgmDuck-row');
cut("      '<div class=\"wb-sound-group\">朗读</div>' +\n", "      '<div class=\"wb-sound-group\">界面提示音</div>' +\n", 'sound-voice-group');
cut("  function rowInline(label, ctl) {\n", "  /* 声音模板：统一由 store.js 的 WBVoice 提供，与朗读引擎同源 */\n", 'rowInline');
cut("  /* 声音模板：统一由 store.js 的 WBVoice 提供，与朗读引擎同源 */\n", "  function soundSay(msg) {\n", 'voice-helper-fns');
cut("  function tryVoice(lang) {\n", "  function previewSound(kind, extra) {\n", 'tryVoice');
cut("      try {\n        if ('speechSynthesis' in window && typeof window.speechSynthesis.addEventListener === 'function') {\n", "      document.getElementById('wbReset').addEventListener('click', function () {\n", 'voiceschanged');
cut("    wrap.querySelectorAll('[data-voice-tpl]').forEach(function (card) {\n", "    var wbSfxTry = document.getElementById('wbSfxTry');\n", 'voice-bindings');
rep(" || k === 'rdContrast' || k === 'voiceRate') ? +v", " || k === 'rdContrast') ? +v", 'seg-voiceRate-coerce');
rep("        if (k === 'voiceRate') tryVoice('zh');\n", '', 'seg-voiceRate-try');
cut("    var wbVoiceSel = root.querySelector('#wbVoice');\n", "    paintBgmSummary();\n", 'hydrate-voice');
fs.writeFileSync(fp, t, 'utf8');
const l = t.split('\n');
console.log('lines', l.length);