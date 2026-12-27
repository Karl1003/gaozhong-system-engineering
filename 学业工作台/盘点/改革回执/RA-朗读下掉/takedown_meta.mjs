import fs from 'node:fs';
const ROOT = 'E:/高中系统工程/学业工作台/应用/';
function rep(rel, pairs) {
  const fp = ROOT + rel; let t = fs.readFileSync(fp, 'utf8');
  for (const [a, b] of pairs) {
    if (!t.includes(a)) throw new Error('missing in ' + rel + ': ' + a.slice(0, 40));
    t = t.split(a).join(b);
  }
  fs.writeFileSync(fp, t, 'utf8'); console.log('ok', rel);
}
rep('src/app.js', [["meta:'语文必背篇目 · 朗读 · 已背'", "meta:'语文必背篇目 · 已背'"]]);
rep('src/connect.js', [["meta: '篇目与朗读'", "meta: '篇目与背诵'"]]);
rep('data/recite-extra.js', [['注译/句式/朗读待补', '注译/句式待补（朗读功能已于 2026-12-27 下掉）']]);
rep('config/settings.js', [["['read', '朗读开始']", "['read', '背诵开始']"]]);
rep('contracts/module-contract.json', [
  ['语文必背分栏含原文注释、译文、句式、抓手、朗读、今天该背/已背筛选与间隔打卡', '语文必背分栏含原文注释、译文、句式、抓手、今天该背/已背筛选与间隔打卡（朗读功能已于 2026-12-27 下掉）'],
  ['实验、模板与朗读卡可打开', '实验、模板与卡片可打开']
]);
rep('contracts/line-integration.json', [
  ['"必背朗读",', '"必背篇目",'],
  ['本机音色优先、分段顺序朗读、点读/读选中与当前段落高亮已入 store.js/actions.js；本线只负责播放器与朗读交互，必背篇目 MP3 素材由资源线供给', '（历史件）本机音色优先、分段顺序朗读、点读/读选中与当前段落高亮曾入 store.js/actions.js；2026-12-27 公开授权未取得，朗读引擎与 42 条必背朗读音频已按用户口径下掉，本条只作历史留痕'],
  ['必备篇目朗读已由 20261221-必背朗读 补齐 16 篇', '必背篇目朗读曾由 20261221-必背朗读 补齐 16 篇（2026-12-27 已下掉）'],
  ['7 枚符号 SVG 已入 assets/symbols；音效/BGM 素材已入 assets/audio 并通过 check-sound；必背篇目朗读已由 20261221-必背朗读 补齐 16 篇', '7 枚符号 SVG 已入 assets/symbols；音效/BGM 素材已入 assets/audio 并通过 check-sound；必背篇目朗读曾由 20261221-必背朗读 补齐 16 篇，2026-12-27 随朗读下掉一并移除'],
  ['语文必背 16 篇整篇朗读 MP3 已入 assets/audio/recite 并写入 LICENSE.json（68 条、0 unverified）；12 篇 text_to_audio_plus、4 篇 edge-tts；M5D135 接入必背页点读面板与主从索引', '（历史件）语文必背 16 篇整篇朗读 MP3 曾入 assets/audio/recite 并写入 LICENSE.json；12 篇 text_to_audio_plus、4 篇 edge-tts；2026-12-27 公开授权未取得，已按用户口径下掉（删 42 条音频与条目，不留登高特例）']
]);
rep('config/workbench.json', [
  ['离线本地朗读（本机音色优先、分段朗读、点读/读选中与当前段落高亮）', '离线本地朗读（曾于 2026-12-27 因音源公开授权未取得而下掉）']
]);
rep('config/state-keys.json', [
  ['"content": "朗读音色名称（wb-settings-v1.voice 的镜像）"', '"content": "旧朗读音色名称（wb-settings-v1.voice 的镜像；朗读功能 2026-12-27 已下掉，仅存档兼容）"'],
  ['"note": "空值表示浏览器默认音色；由设置 apply 写入，朗读条弹出层经 WBSettings.set 同步回总表"', '"note": "朗读功能 2026-12-27 已下掉：不再有界面或朗读引擎读取；仅保留设置总表镜像以防旧本地配置损坏"'],
  ['"content": "英语必背朗读音色偏好"', '"content": "旧英语必背朗读音色偏好（朗读功能 2026-12-27 已下掉）"'],
  ['"note": "英语必背本机朗读选择 English 语音时的记忆值；空值沿用默认英语音色"', '"note": "朗读功能 2026-12-27 已下掉：仅存档兼容，不再读取"'],
  ['"note": "xiaoxiao / yunxi / xiaoyi / yunjian / yunxia；优先解析为浏览器在线自然音色，离线回退本机音色"', '"note": "朗读功能 2026-12-27 已下掉：仅存档兼容（xiaoxiao / yunxi / xiaoyi / yunjian / yunxia），不再读取"'],
  ['"note": "ava / andrew / jenny / guy；优先解析为浏览器在线自然音色，离线回退本机音色"', '"note": "朗读功能 2026-12-27 已下掉：仅存档兼容（ava / andrew / jenny / guy），不再读取"'],
  ['"content": "朗读语速倍率（wb-settings-v1.voiceRate 的镜像）"', '"content": "旧朗读语速倍率（wb-settings-v1.voiceRate 的镜像；朗读功能 2026-12-27 已下掉）"'],
  ['"note": "空值默认 1；四档 0.8 / 1 / 1.5 / 2，旧值 0.9 / 1.2 等在加载时吸附到最近档"', '"note": "朗读功能 2026-12-27 已下掉：仅存档兼容，不再读取"']
]);
rep('desktop/README.md', [['系统通知与到期复习提醒、全局快捷键 `Ctrl+Alt+S`；朗读走 `desktop:tts` IPC，通过 `msedge-tts` 合成 9 个在线神经音色并缓存到数据目录 `tts-cache`', '系统通知与到期复习提醒、全局快捷键 `Ctrl+Alt+S`；朗读功能已于 2026-12-27 下掉（`msedge-tts` 与 `desktop:tts` IPC 已移除，不再联网合成语音）']]);