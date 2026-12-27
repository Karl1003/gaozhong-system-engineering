import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const APP = 'E:/高中系统工程/学业工作台/应用';
const EV = 'E:/高中系统工程/学业工作台/盘点/改革回执/RA-朗读下掉';
const licPath = path.join(APP, 'assets', 'audio', 'LICENSE.json');
const lic = JSON.parse(fs.readFileSync(licPath, 'utf8'));
const recite = lic.items.filter(x => x.kind === 'recite');
const removed = recite.map(x => {
  const fp = path.join(APP, 'assets', 'audio', x.installed);
  let exists = fs.existsSync(fp);
  let sha = exists ? crypto.createHash('sha256').update(fs.readFileSync(fp)).digest('hex') : '';
  let bytes = exists ? fs.statSync(fp).size : 0;
  return { installed: x.installed, source: x.source, license: x.license, restrictions: x.restrictions, bytes, sha256: sha, display_name: x.display_name };
});
fs.writeFileSync(path.join(EV, 'removed-recite-files.json'), JSON.stringify({ schema: 'ra/takedown/v1', at: '2026-12-27', count: removed.length, files: removed }, null, 2) + '\n', 'utf8');
// delete files
for (const x of recite) { const fp = path.join(APP, 'assets', 'audio', x.installed); if (fs.existsSync(fp)) fs.unlinkSync(fp); }
const dir = path.join(APP, 'assets', 'audio', 'recite');
if (fs.existsSync(dir) && fs.readdirSync(dir).length === 0) fs.rmdirSync(dir);
// update LICENSE.json
lic.updated = '2026-12-27';
lic.items = lic.items.filter(x => x.kind !== 'recite');
lic.note = '2026-12-27 朗读功能已下掉（公开使用授权未取得）：删除 42 条必背朗读条目及 assets/audio/recite 下 42 个文件——30 个为 edge-tts（微软 Edge 在线语音，无公开/商用授权），12 个为 text_to_audio_plus 生成（仅本地使用，公开部署需另行授权）；朗读引擎、必背朗读播放控件、本机朗读按钮与在线 TTS 桥一并移除。其余保留基线不变：BGM 29 首（古典/苏俄、必背专属配乐、原创/CC0）、UI 与必背专属音效 22 条（CC0 1.0 / AI-generated original）。前 20 条由 20261218 音效候选包转码入库（CC0 1.0）。';
lic.license = 'CC0 1.0 + AI-generated original + Local personal use (classical / Soviet repertoire)';
fs.writeFileSync(licPath, JSON.stringify(lic, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ removed: removed.length, remaining: lic.items.length, kinds: lic.items.reduce((a, x) => (a[x.kind] = (a[x.kind] || 0) + 1, a), {}), dirStillExists: fs.existsSync(dir) }));