import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fail = [];
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

const policySrc = fs.readFileSync(path.join(APP, 'config', 'sound.js'), 'utf8');
const sandbox = { window: {} };
vm.runInNewContext(policySrc, sandbox);
const P = sandbox.window.WBSOUND;
if (!P) fail.push('config/sound.js 未导出 window.WBSOUND');

const used = new Set();
const uiCats = ['select', 'confirm', 'panel-open', 'panel-close', 'complete', 'alert', 'nav'];
if (P) {
  for (const base of ['coldlight', 'soviet']) {
    for (const cat of uiCats) {
      const file = P.ui && P.ui[base] && P.ui[base][cat];
      if (!file) { fail.push(`提示音清单缺 ${base}/${cat}`); continue; }
      const full = path.join(APP, 'assets', 'audio', 'ui', file);
      if (!fs.existsSync(full) || fs.statSync(full).size <= 0) fail.push(`提示音缺失 ${file}`);
      used.add('ui/' + file);
    }
    for (const key of Object.keys(P.sfx.levels[base])) {
      if (typeof P.sfx.levels[base][key] !== 'number') fail.push(`提示音增益非数字 ${base}/${key}`);
    }
    for (const cat of ['select', 'confirm', 'panel', 'complete', 'alert', 'nav']) {
      if (typeof P.sfx.peaksDb[base][cat] !== 'number') fail.push(`提示音峰值缺 ${base}/${cat}`);
    }
  }
  const wantBgm = {
    'classical-beethoven-5': { base: 'coldlight', gainDb: -11.6, loop: true, crossfade: true },
    'classical-moonlight': { base: 'coldlight', gainDb: -12, loop: true, crossfade: true },
    'classical-mozart-40': { base: 'coldlight', gainDb: -11.4, loop: true, crossfade: true },
    'classical-mozart-nacht': { base: 'coldlight', gainDb: -11, loop: true, crossfade: true },
    'classical-swan': { base: 'coldlight', gainDb: -13.2, loop: true, crossfade: true },
    'classical-nutcracker': { base: 'coldlight', gainDb: -12.7, loop: true, crossfade: true },
    'classical-wagner-valkyrie': { base: 'coldlight', gainDb: -10, loop: true, crossfade: true },
    'classical-canon': { base: 'coldlight', gainDb: -12.4, loop: true, crossfade: true },
    'recite-yw-coldlight': { base: 'coldlight', gainDb: -15, loop: true, crossfade: true },
    'recite-yy-coldlight': { base: 'coldlight', gainDb: -13.9, loop: true, crossfade: true },
    'coldlight-sector': { base: 'coldlight', gainDb: 0, loop: true, crossfade: true },
    'coldlight-pulse': { base: 'coldlight', gainDb: -0.5, loop: true, crossfade: true },
    'coldlight-data-packet': { base: 'coldlight', gainDb: -13.5, loop: true, crossfade: true },
    'soviet-katyusha': { base: 'soviet', gainDb: -11.9, loop: true, crossfade: true },
    'soviet-slavianka': { base: 'soviet', gainDb: -11.3, loop: true, crossfade: true },
    'soviet-army-march': { base: 'soviet', gainDb: -11.1, loop: true, crossfade: true },
    'soviet-stalingrad': { base: 'soviet', gainDb: -11.4, loop: true, crossfade: true },
    'soviet-black-sea': { base: 'soviet', gainDb: -11.2, loop: true, crossfade: true },
    'soviet-guards-glory': { base: 'soviet', gainDb: -11.1, loop: true, crossfade: true },
    'soviet-guards-cavalry': { base: 'soviet', gainDb: -10.5, loop: true, crossfade: true },
    'soviet-v-path': { base: 'soviet', gainDb: -10.7, loop: true, crossfade: true },
    'soviet-victory': { base: 'soviet', gainDb: -11.8, loop: true, crossfade: true },
    'soviet-anthem': { base: 'soviet', gainDb: -11.3, loop: true, crossfade: true },
    'soviet-internationale': { base: 'soviet', gainDb: -11.7, loop: true, crossfade: true },
    'soviet-machines': { base: 'soviet', gainDb: -14, loop: true, crossfade: true },
    'soviet-streets': { base: 'soviet', gainDb: -14.5, loop: true, crossfade: true },
    'soviet-march': { base: 'soviet', gainDb: -14, loop: false, crossfade: false, maxSeconds: 30 },
    'recite-yw-soviet': { base: 'soviet', gainDb: -11.7, loop: true, crossfade: true },
    'recite-yy-soviet': { base: 'soviet', gainDb: -14.1, loop: true, crossfade: true }
  };
  if (!Array.isArray(P.bgm.tracks) || P.bgm.tracks.length !== 29) fail.push(`BGM 曲目数 ${P.bgm.tracks && P.bgm.tracks.length}，应为 29`);
  for (const t of P.bgm.tracks || []) {
    const want = wantBgm[t.id];
    if (!want) { fail.push(`未知 BGM id ${t.id}`); continue; }
    if (t.base !== want.base || t.gainDb !== want.gainDb || t.loop !== want.loop || t.crossfade !== want.crossfade) fail.push(`BGM 参数与校准表不一致 ${t.id}`);
    if (want.maxSeconds && t.maxSeconds !== want.maxSeconds) fail.push(`BGM ${t.id} 需 maxSeconds<=${want.maxSeconds}`);
    if (/^https?:/i.test(t.file)) fail.push(`BGM 不得外链 ${t.id}`);
    const full = path.join(APP, 'assets', 'audio', 'bgm', t.file);
    if (!fs.existsSync(full) || fs.statSync(full).size <= 0) fail.push(`BGM 缺失 ${t.file}`);
    used.add('bgm/' + t.file);
  }
  for (const id of Object.keys(wantBgm)) if (!(P.bgm.tracks || []).some((t) => t.id === id)) fail.push(`BGM 缺曲目 ${id}`);

  /* 用户 2026-12-26 保留基线：轨道控制=古典音乐、苏维埃波=苏俄金曲，核心曲目不可删换。 */
  const keepClassical = ['classical-beethoven-5', 'classical-moonlight', 'classical-mozart-40', 'classical-mozart-nacht', 'classical-swan', 'classical-nutcracker', 'classical-wagner-valkyrie', 'classical-canon'];
  const keepSoviet = ['soviet-katyusha', 'soviet-slavianka', 'soviet-army-march', 'soviet-stalingrad', 'soviet-black-sea', 'soviet-guards-glory', 'soviet-guards-cavalry', 'soviet-v-path', 'soviet-victory', 'soviet-anthem', 'soviet-internationale'];
  for (const id of keepClassical) {
    const tr = (P.bgm.tracks || []).find((t) => t.id === id);
    if (!tr) fail.push(`保留古典 BGM 缺失 ${id}`);
    else if (tr.base !== 'coldlight' || !Array.isArray(tr.tags) || !tr.tags.includes('古典')) fail.push(`保留古典 BGM 基底或标签异常 ${id}`);
  }
  for (const id of keepSoviet) {
    const tr = (P.bgm.tracks || []).find((t) => t.id === id);
    if (!tr) fail.push(`保留苏俄 BGM 缺失 ${id}`);
    else if (tr.base !== 'soviet' || !Array.isArray(tr.tags) || !tr.tags.includes('苏俄')) fail.push(`保留苏俄 BGM 基底或标签异常 ${id}`);
  }
  const R = P.recitation || {};
  for (const base of ['coldlight', 'soviet']) {
    for (const subj of ['YW', 'YY']) {
      const rid = R.tracks && R.tracks[subj] && R.tracks[subj][base];
      if (!rid) fail.push(`必背专属配乐缺映射 ${subj}/${base}`);
      else {
        const tr = (P.bgm.tracks || []).find((t) => t.id === rid);
        if (!tr || tr.base !== base) fail.push(`必背专属配乐映射错位 ${subj}/${base} → ${rid}`);
      }
    }
    for (const kind of ['open', 'page', 'read', 'mark']) {
      const file = R.sfx && R.sfx[base] && R.sfx[base][kind];
      if (!file) { fail.push(`必背专属音效缺 ${base}/${kind}`); continue; }
      const full = path.join(APP, 'assets', 'audio', 'ui', file);
      if (!fs.existsSync(full) || fs.statSync(full).size <= 0) fail.push(`必背专属音效缺失 ${file}`);
      if (typeof (R.peaksDb && R.peaksDb[base] && R.peaksDb[base][kind]) !== 'number') fail.push(`必背专属音效峰值缺 ${base}/${kind}`);
      used.add('ui/' + file);
    }
  }
}

const tplPath = path.join(APP, 'data', 'templates.js');
if (fs.existsSync(tplPath)) {
  const sb = { window: {} };
  vm.runInNewContext(fs.readFileSync(tplPath, 'utf8'), sb);
  const tplList = (sb.window.WB_TEMPLATES || { list: [] }).list || [];
  const audioRows = tplList.filter((t) => t.audio);
  if (audioRows.length !== 0) fail.push(`朗读功能已下掉（2026-12-27），templates.js 仍挂朗读音频 ${audioRows.length} 条`);
  if (fs.existsSync(path.join(APP, 'assets', 'audio', 'recite'))) fail.push('朗读功能已下掉（2026-12-27），assets/audio/recite 目录应已删除');
  for (const [rel, banned] of [
    ['src/store.js', ['WBVoice', 'WBReader', 'speechSynthesis', 'voiceBarHtml', 'readSelection', 'initReaderClicks']],
    ['src/modules/subject.js', ['speak-tpl', 'recite-audio', 'voiceBarHtml', 'syncReaderButtons']],
    ['src/actions.js', ['speak-tpl', 'speak-selection', 'stop-speak', 'toggle-speak', 'recite-audio-toggle']],
    ['config/settings.js', ['WBVoice', 'voiceTemplateBlock', 'speechSynthesis', 'tryVoice']],
    ['desktop/main.js', ['msedge-tts', 'desktop:tts', 'synthesizeDesktopTts']],
    ['desktop/preload.js', ['desktop:tts']]
  ]) {
    const src = fs.readFileSync(path.join(APP, rel), 'utf8');
    for (const b of banned) if (src.includes(b)) fail.push(`朗读已下掉却仍有残留：${rel} 含 ${b}`);
  }
}

const licPath = path.join(APP, 'assets', 'audio', 'LICENSE.json');
let licCount = 0;
if (!fs.existsSync(licPath)) fail.push('缺 assets/audio/LICENSE.json');
else {
  const lic = JSON.parse(fs.readFileSync(licPath, 'utf8').replace(/^\uFEFF/, ''));
  const items = lic.items || [];
  licCount = items.length;
  if (items.length !== 51) fail.push(`LICENSE 条目 ${items.length}，应为 51（朗读 42 条已于 2026-12-27 下掉）`);
  if (items.some((x) => x.kind === 'recite')) fail.push('LICENSE 仍含 recite 条目（朗读已下掉）');
  const seen = new Set();
  for (const it of items) {
    seen.add(it.installed);
    const full = path.join(APP, 'assets', 'audio', it.installed);
    if (!fs.existsSync(full)) { fail.push(`LICENSE 指向缺失文件 ${it.installed}`); continue; }
    const buf = fs.readFileSync(full);
    if (buf.length !== it.bytes) fail.push(`文件大小与 LICENSE 不符 ${it.installed}`);
    if (sha(buf) !== it.sha256) fail.push(`文件哈希与 LICENSE 不符 ${it.installed}`);
    if (!/^(CC0 1\.0|AI-generated original|Local personal use \(classical \/ Soviet repertoire\))/i.test(it.license || '')) fail.push(`授权口径不符 ${it.installed}`);
    if (/^Local personal use/i.test(it.license || '') && it.loop !== true) fail.push(`本机自用录音登记异常 ${it.installed}`);
  }
  const localUse = items.filter((x) => /^Local personal use/i.test(x.license || ''));
  if (localUse.length !== 19) fail.push(`真实演奏本机自用条目 ${localUse.length}，应为 19`);
  const metaIds = ['classical-beethoven-5', 'classical-moonlight', 'classical-mozart-40', 'classical-mozart-nacht', 'classical-swan', 'classical-nutcracker', 'classical-wagner-valkyrie', 'classical-canon', 'soviet-katyusha', 'soviet-slavianka', 'soviet-army-march', 'soviet-stalingrad', 'soviet-black-sea', 'soviet-guards-glory', 'soviet-guards-cavalry', 'soviet-v-path', 'soviet-victory', 'soviet-anthem', 'soviet-internationale'];
  for (const id of metaIds) {
    const tr = (P.bgm.tracks || []).find((t) => t.id === id);
    if (!tr) { fail.push(`BGM 缺真实录音曲目 ${id}`); continue; }
    if (!tr.composer || !tr.performer || !(tr.duration > 0) || !Array.isArray(tr.tags) || !tr.tags.length || !tr.source || !tr.scene) fail.push(`BGM 元数据不完整 ${id}`);
  }
  for (const u of used) if (!seen.has(u)) fail.push(`音频未登记 LICENSE：${u}`);
  const march = items.find((x) => x.installed === 'bgm/BGM-苏维埃波-结算短段-仅播一次.ogg');
  if (!march || !(march.duration_s <= 30.5)) fail.push(`BGM-苏维埃波-结算短段-仅播一次.ogg 时长 ${march && march.duration_s} 超过 30 秒`);
}

const html = fs.readFileSync(path.join(APP, 'index.html'), 'utf8');
const iCfg = html.indexOf('config/sound.js');
const iSfx = html.indexOf('src/modules/sound-sfx.js');
const iEngine = html.indexOf('src/modules/sound.js');
if (iCfg < 0 || iSfx < 0 || iEngine < 0) fail.push('index.html 缺 sound 脚本入口');
else {
  if (!/defer\s+src="config\/sound\.js/.test(html)) fail.push('config/sound.js 需 defer');
  if (!/defer\s+src="src\/modules\/sound-sfx\.js/.test(html)) fail.push('src/modules/sound-sfx.js 需 defer');
  if (!/defer\s+src="src\/modules\/sound\.js/.test(html)) fail.push('src/modules/sound.js 需 defer');
  if (iCfg > iSfx || iSfx > iEngine) fail.push('sound 加载顺序应为 config/sound.js → sound-sfx.js → sound.js');
}
const settings = fs.readFileSync(path.join(APP, 'config', 'settings.js'), 'utf8');
if (!settings.includes('window.WBSOUND')) fail.push('settings.js 未接入 window.WBSOUND');
if (!settings.includes('BGM_LEGACY')) fail.push('settings.js 缺旧曲目 id 迁移');
if (settings.includes('素材尚未入库')) fail.push('settings.js 仍保留未入库占位文案');
const owners = fs.readFileSync(path.join(APP, 'contracts', 'module-ownership.json'), 'utf8');
if (!owners.includes('src/modules/sound.js')) fail.push('module-ownership.json 未登记 sound.js');
if (!owners.includes('src/modules/sound-sfx.js')) fail.push('module-ownership.json 未登记 sound-sfx.js');
const engine = fs.readFileSync(path.join(APP, 'src', 'modules', 'sound.js'), 'utf8');
if (!engine.includes('window.WBSoundSfx.create')) fail.push('sound.js 未接入 window.WBSoundSfx');
if ((engine.match(/\n/g) || []).length + 1 > 800) fail.push('sound.js 超过 800 行模块上限');
const sfxSrc = fs.readFileSync(path.join(APP, 'src', 'modules', 'sound-sfx.js'), 'utf8');
const engineAll = engine + '\n' + sfxSrc;
for (const hook of ['data-wb-bgm', 'wb:apply', 'wb:narration', 'prefers-reduced-motion', 'visibilitychange', 'previewBgm', 'previewSfx', 'opts.recite', 'wb-lab', 'lab-sfx', 'pickForBase', 'soviet-victory', 'classical-wagner-valkyrie', 'wireLabFrame', 'lab-sound.js', 'reciteSubject', 'reciteTrack', 'emitRecite', 'bibei-mark', 'nextTrackFor', 'crossfadeSecFor', 'preloadNext', 'advanceBgm', 'trackCategory']) {
  if (!engineAll.includes(hook)) fail.push(`sound.js 缺关键钩子 ${hook}`);
}
const labSound = path.join(APP, 'zones', 'lab', 'lab-sound.js');
if (!fs.existsSync(labSound)) fail.push('缺 zones/lab/lab-sound.js');
else {
  const bridge = fs.readFileSync(labSound, 'utf8');
  for (const hook of ['WBLabSound', 'demoStepNo', 'demoPlay', 'complete']) {
    if (!bridge.includes(hook)) fail.push(`lab-sound.js 缺实验桥接钩子 ${hook}`);
  }
}
for (const page of ['分步演示.html', '物理演示.html', '化学演示.html', '生物演示.html', '数学演示.html', '模型演示.html', '实验目录.html', '演示总台.html']) {
  const full = path.join(APP, 'zones', 'lab', page);
  if (!fs.existsSync(full)) fail.push(`实验室页面缺失：${page}`);
}
for (const f of fail) console.log('FAIL ' + f);
console.log(`check-sound：${fail.length ? 'FAIL ' : 'PASS '}${fail.length}（UI ${used.size - (P ? P.bgm.tracks.length : 0)}（含必背专属 8）/ BGM ${P ? P.bgm.tracks.length : 0}（含必背专属 4）/ 朗读 已下掉（0 条） / 授权 ${licCount} / 实验桥接 / 必备专属配乐与音效 / 引擎钩子）`);
process.exit(fail.length ? 1 : 0);