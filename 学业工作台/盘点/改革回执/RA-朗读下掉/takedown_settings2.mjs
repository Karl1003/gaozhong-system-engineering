import fs from 'node:fs';
const fp = 'E:/高中系统工程/学业工作台/应用/config/settings.js';
let t = fs.readFileSync(fp, 'utf8');
function rep(a, b, label) { if (!t.includes(a)) throw new Error('missing ' + label); t = t.replace(a, b); console.log('ok', label); }
rep('      /* 朗读音色/语速旧键迁入总表；之后由 apply 反向镜像回旧键 */', '      /* 旧朗读音色/语速键仅作存档兼容（2026-12-27 朗读功能已下掉，不再有朗读引擎读取） */', 'migrate-comment');
rep('    /* 声音：朗读音色/语速镜像回旧键（朗读引擎读旧键，预览即生效）；提示音与 BGM 挂到 html，素材入库后由播放层读同一份 */', '    /* 声音：提示音与 BGM 挂到 html，素材入库后由播放层读同一份；旧朗读键仅保留存档镜像（2026-12-27 朗读功能已下掉） */', 'mirror-comment');
rep("    /* quiet=true：只改状态不等同「保存并应用」，不广播 wb:apply，避免在朗读中换音色/语速时打断当前朗读 */", "    /* quiet=true：只改状态不等同「保存并应用」，不广播 wb:apply，避免预览试听被打断 */", 'quiet-comment');
const a = "    /* 浏览器异步加载音色后，若设置面板开着则重绘声音页 */\n    if ('speechSynthesis' in window && window.speechSynthesis.addEventListener) {\n      window.speechSynthesis.addEventListener('voiceschanged', function () {\n        if (root && root.classList.contains('open')) rerenderPanes();\n      });\n    }\n";
if (!t.includes(a)) throw new Error('missing voiceschanged end');
t = t.replace(a, '');
fs.writeFileSync(fp, t, 'utf8');
console.log('ok voiceschanged-end');