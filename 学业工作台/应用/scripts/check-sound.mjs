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
    'coldlight-sector': { base: 'coldlight', gainDb: 0, loop: true, crossfade: true },
    'coldlight-pulse': { base: 'coldlight', gainDb: -0.5, loop: true, crossfade: true },
    'coldlight-data-packet': { base: 'coldlight', gainDb: -13.5, loop: true, crossfade: false },
    'soviet-machines': { base: 'soviet', gainDb: -14, loop: true, crossfade: false },
    'soviet-streets': { base: 'soviet', gainDb: -14.5, loop: true, crossfade: false },
    'soviet-march': { base: 'soviet', gainDb: -14, loop: false, crossfade: false, maxSeconds: 30 },
    'classical-ode': { base: 'coldlight', gainDb: -14.6, loop: true, crossfade: true },
    'classical-newworld': { base: 'coldlight', gainDb: -10.5, loop: true, crossfade: true },
    'classical-swan': { base: 'coldlight', gainDb: -13.3, loop: true, crossfade: true },
    'classical-elise': { base: 'coldlight', gainDb: -13.6, loop: true, crossfade: true },
    'classical-radetzky': { base: 'coldlight', gainDb: -14.4, loop: true, crossfade: true },
    'classical-spring': { base: 'coldlight', gainDb: -11.8, loop: true, crossfade: true },
    'classical-dawn': { base: 'coldlight', gainDb: -15, loop: true, crossfade: true },
    'classical-mozart-nacht': { base: 'coldlight', gainDb: -10, loop: true, crossfade: true },
    'classical-mozart-piano': { base: 'coldlight', gainDb: -8.1, loop: true, crossfade: true },
    'classical-moonlight': { base: 'coldlight', gainDb: -12.4, loop: true, crossfade: true },
    'classical-wagner-pilgrim': { base: 'coldlight', gainDb: -14.6, loop: true, crossfade: true },
    'classical-wagner-valkyrie': { base: 'coldlight', gainDb: -11.8, loop: true, crossfade: true },
    'classical-beethoven-5': { base: 'coldlight', gainDb: -14.2, loop: true, crossfade: true },
    'soviet-katyusha': { base: 'soviet', gainDb: -12.8, loop: true, crossfade: true },
    'soviet-moscow-nights': { base: 'soviet', gainDb: -9.9, loop: true, crossfade: true },
    'soviet-slavianka': { base: 'soviet', gainDb: -15.3, loop: true, crossfade: true },
    'soviet-internationale': { base: 'soviet', gainDb: -13.9, loop: true, crossfade: true },
    'soviet-sacred-war': { base: 'soviet', gainDb: -14.8, loop: true, crossfade: true },
    'soviet-kalinka': { base: 'soviet', gainDb: -15.3, loop: true, crossfade: true },
    'soviet-red-army': { base: 'soviet', gainDb: -14.6, loop: true, crossfade: true },
    'recite-yw-coldlight': { base: 'coldlight', gainDb: -15, loop: true, crossfade: true },
    'recite-yy-coldlight': { base: 'coldlight', gainDb: -13.9, loop: true, crossfade: true },
    'recite-yw-soviet': { base: 'soviet', gainDb: -11.7, loop: true, crossfade: true },
    'recite-yy-soviet': { base: 'soviet', gainDb: -14.1, loop: true, crossfade: true }
  };
  if (!Array.isArray(P.bgm.tracks) || P.bgm.tracks.length !== 30) fail.push(`BGM 曲目数 ${P.bgm.tracks && P.bgm.tracks.length}，应为 30`);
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
  for (const [code, need] of [['YW', 16], ['YY', 26]]) {
    const rows = tplList.filter((t) => t.s === code && t.kind === '背诵');
    if (rows.length !== need) fail.push(`必背 ${code} 篇目数 ${rows.length}，应为 ${need}`);
    for (const row of rows) {
      if (!row.audio) { fail.push(`必背 ${row.id} 缺朗读音频字段`); continue; }
      const rel = path.relative(path.join(APP, 'assets', 'audio'), path.join(APP, row.audio)).replace(/\\/g, '/');
      const full = path.join(APP, row.audio);
      if (!fs.existsSync(full) || fs.statSync(full).size <= 0) fail.push(`必背朗读缺失 ${row.id} → ${row.audio}`);
      used.add(rel);
    }
  }
}

const licPath = path.join(APP, 'assets', 'audio', 'LICENSE.json');
let licCount = 0;
if (!fs.existsSync(licPath)) fail.push('缺 assets/audio/LICENSE.json');
else {
  const lic = JSON.parse(fs.readFileSync(licPath, 'utf8').replace(/^\uFEFF/, ''));
  const items = lic.items || [];
  licCount = items.length;
  if (items.length !== 94) fail.push(`LICENSE 条目 ${items.length}，应为 94`);
  const seen = new Set();
  for (const it of items) {
    seen.add(it.installed);
    const full = path.join(APP, 'assets', 'audio', it.installed);
    if (!fs.existsSync(full)) { fail.push(`LICENSE 指向缺失文件 ${it.installed}`); continue; }
    const buf = fs.readFileSync(full);
    if (buf.length !== it.bytes) fail.push(`文件大小与 LICENSE 不符 ${it.installed}`);
    if (sha(buf) !== it.sha256) fail.push(`文件哈希与 LICENSE 不符 ${it.installed}`);
    if (!/^(CC0 1\.0|AI-generated original)/i.test(it.license || '')) fail.push(`授权口径不符 ${it.installed}`);
  }
  for (const u of used) if (!seen.has(u)) fail.push(`音频未登记 LICENSE：${u}`);
  const march = items.find((x) => x.installed === 'bgm/BGM-苏维埃波-结算短段-仅播一次.ogg');
  if (!march || !(march.duration_s <= 30.5)) fail.push(`BGM-苏维埃波-结算短段-仅播一次.ogg 时长 ${march && march.duration_s} 超过 30 秒`);
}

const html = fs.readFileSync(path.join(APP, 'index.html'), 'utf8');
const iCfg = html.indexOf('config/sound.js');
const iEngine = html.indexOf('src/modules/sound.js');
if (iCfg < 0 || iEngine < 0) fail.push('index.html 缺 sound 脚本入口');
else {
  if (!/defer\s+src="config\/sound\.js/.test(html)) fail.push('config/sound.js 需 defer');
  if (!/defer\s+src="src\/modules\/sound\.js/.test(html)) fail.push('src/modules/sound.js 需 defer');
  if (iCfg > iEngine) fail.push('config/sound.js 应先于 src/modules/sound.js');
}
const settings = fs.readFileSync(path.join(APP, 'config', 'settings.js'), 'utf8');
if (!settings.includes('window.WBSOUND')) fail.push('settings.js 未接入 window.WBSOUND');
if (!settings.includes('BGM_LEGACY')) fail.push('settings.js 缺旧曲目 id 迁移');
if (settings.includes('素材尚未入库')) fail.push('settings.js 仍保留未入库占位文案');
const owners = fs.readFileSync(path.join(APP, 'contracts', 'module-ownership.json'), 'utf8');
if (!owners.includes('src/modules/sound.js')) fail.push('module-ownership.json 未登记 sound.js');
const engine = fs.readFileSync(path.join(APP, 'src', 'modules', 'sound.js'), 'utf8');
for (const hook of ['data-wb-bgm', 'wb:apply', 'wb:narration', 'prefers-reduced-motion', 'visibilitychange', 'previewBgm', 'previewSfx', 'opts.recite', 'wb-lab', 'lab-sfx', 'pickForBase', 'soviet-moscow-nights', 'classical-wagner-pilgrim', 'wireLabFrame', 'lab-sound.js', 'reciteSubject', 'reciteTrack', 'emitRecite', 'bibei-mark']) {
  if (!engine.includes(hook)) fail.push(`sound.js 缺关键钩子 ${hook}`);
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
console.log(`check-sound：${fail.length ? 'FAIL ' : 'PASS '}${fail.length}（UI ${used.size - (P ? P.bgm.tracks.length : 0) - 42}（含必背专属 8）/ BGM ${P ? P.bgm.tracks.length : 0}（含必背专属 4）/ 必背朗读 42（语文 16 + 英语 26）/ 授权 ${licCount} / 实验桥接 / 必备专属配乐与音效 / 引擎钩子）`);
process.exit(fail.length ? 1 : 0);