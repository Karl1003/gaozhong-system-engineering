import fs from 'node:fs';
const base = 'E:/高中系统工程/学业工作台/应用/desktop/';
function edit(file, fn) { const fp = base + file; let t = fs.readFileSync(fp, 'utf8'); t = fn(t); fs.writeFileSync(fp, t, 'utf8'); console.log('edited', file); }
edit('main.js', t => {
  const a = "let MsEdgeTTS = null;\n", b = "const APP_NAME = '守中致通';\n";
  const i = t.indexOf(a), j = t.indexOf(b);
  if (i < 0 || j < 0) throw new Error('tts header missing ' + i + ' ' + j);
  t = t.slice(0, i) + t.slice(j);
  const c = "let ttsCacheDir = '';\n", d = "function startLocalServer(webRootDir) {\n";
  const k = t.indexOf(c), l = t.indexOf(d);
  if (k < 0 || l < 0) throw new Error('tts fns missing ' + k + ' ' + l);
  t = t.slice(0, k) + t.slice(l);
  const h = "  ipcMain.handle('desktop:tts', (event, payload) => synthesizeDesktopTts(payload));\n";
  if (!t.includes(h)) throw new Error('tts handler missing');
  t = t.replace(h, '');
  return t;
});
edit('preload.js', t => {
  const h = "  tts: (payload) => ipcRenderer.invoke('desktop:tts', payload),\n";
  if (!t.includes(h)) throw new Error('preload tts missing');
  return t.replace(h, '');
});
edit('package.json', t => {
  const p = JSON.parse(t);
  delete p.dependencies;
  return JSON.stringify(p, null, 2) + '\n';
});