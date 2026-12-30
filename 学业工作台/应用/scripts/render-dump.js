const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

const base = process.env.WB_RENDER_BASE || '';
const routes = JSON.parse(process.env.WB_RENDER_ROUTES || '[]');
const outDir = process.env.WB_RENDER_OUT || '';

app.disableHardwareAcceleration();
app.commandLine.appendSwitch('disable-gpu');
app.commandLine.appendSwitch('allow-file-access-from-files');

async function waitForView(win, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const ready = await win.webContents.executeJavaScript(
      '(() => { const v = document.getElementById("view"); return !!(v && v.children.length); })()'
    ).catch(() => false);
    if (ready) return true;
    await new Promise((resolve) => setTimeout(resolve, 120));
  }
  return false;
}

app.whenReady().then(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const win = new BrowserWindow({
    show: false,
    width: 1440,
    height: 1000,
    webPreferences: { backgroundThrottling: false }
  });
  for (let i = 0; i < routes.length; i++) {
    const hash = String(routes[i] || '');
    await win.loadURL(base + hash);
    await waitForView(win, 8000);
    await new Promise((resolve) => setTimeout(resolve, 220));
    const html = await win.webContents.executeJavaScript('document.documentElement.outerHTML');
    fs.writeFileSync(path.join(outDir, 'r-' + String(i).padStart(3, '0') + '.html'), html, 'utf8');
  }
  app.quit();
}).catch((err) => {
  try {
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'error.txt'), String(err && err.stack ? err.stack : err), 'utf8');
  } catch (e) {
    void e;
  }
  app.exit(1);
});