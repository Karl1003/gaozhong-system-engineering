import fs from 'node:fs';
const fp = 'E:/高中系统工程/学业工作台/应用/scripts/check-sound.mjs';
let t = fs.readFileSync(fp, 'utf8');
function rep(a, b, label) { if (!t.includes(a)) throw new Error('missing ' + label); t = t.replace(a, b); console.log('ok', label); }
rep(`  for (const [code, need] of [['YW', 16], ['YY', 26]]) {
    const rows = tplList.filter((t) => t.s === code && t.kind === '背诵');
    const audioRows = rows.filter((t) => t.audio);
    if (audioRows.length !== need) fail.push(\`必背 \${code} 朗读音频数 \${audioRows.length}，应为 \${need}\`);
    for (const row of audioRows) {
      const rel = path.relative(path.join(APP, 'assets', 'audio'), path.join(APP, row.audio)).replace(/\\\\/g, '/');
      const full = path.join(APP, row.audio);
      if (!fs.existsSync(full) || fs.statSync(full).size <= 0) fail.push(\`必背朗读缺失 \${row.id} → \${row.audio}\`);
      used.add(rel);
    }
  }
}`, `  const audioRows = tplList.filter((t) => t.audio);
  if (audioRows.length !== 0) fail.push(\`朗读功能已下掉（2026-12-27），templates.js 仍挂朗读音频 \${audioRows.length} 条\`);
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
    for (const b of banned) if (src.includes(b)) fail.push(\`朗读已下掉却仍有残留：\${rel} 含 \${b}\`);
  }
}`, 'templates-and-takedown');
rep("  if (items.length !== 93) fail.push(`LICENSE 条目 ${items.length}，应为 93`);", "  if (items.length !== 51) fail.push(`LICENSE 条目 ${items.length}，应为 51（朗读 42 条已于 2026-12-27 下掉）`);\n  if (items.some((x) => x.kind === 'recite')) fail.push('LICENSE 仍含 recite 条目（朗读已下掉）');", 'license-count');
rep("console.log(`check-sound：${fail.length ? 'FAIL ' : 'PASS '}${fail.length}（UI ${used.size - (P ? P.bgm.tracks.length : 0) - 42}（含必背专属 8）/ BGM ${P ? P.bgm.tracks.length : 0}（含必背专属 4）/ 必背朗读 42（语文 16 + 英语 26）/ 授权 ${licCount} / 实验桥接 / 必备专属配乐与音效 / 引擎钩子）`);", "console.log(`check-sound：${fail.length ? 'FAIL ' : 'PASS '}${fail.length}（UI ${used.size - (P ? P.bgm.tracks.length : 0)}（含必背专属 8）/ BGM ${P ? P.bgm.tracks.length : 0}（含必背专属 4）/ 朗读 已下掉（0 条） / 授权 ${licCount} / 实验桥接 / 必备专属配乐与音效 / 引擎钩子）`);", 'summary');
fs.writeFileSync(fp, t, 'utf8');