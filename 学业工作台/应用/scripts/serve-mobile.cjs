#!/usr/bin/env node
/* 手机版局域网静态服务：无依赖，仅服务本机 学业工作台 目录。 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { URL } = require('url');

const ROOT = path.resolve(__dirname, '..', '..');
const PORT = Number(process.env.PORT) || 8788;
const HOST = process.env.HOST || '0.0.0.0';
const DEFAULT_PATH = '/应用/守中致通-手机版.html';
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8'
};

function send(res, code, body, type = 'text/plain; charset=utf-8') {
  res.writeHead(code, {'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'});
  res.end(body);
}

const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    let pathname;
    try { pathname = decodeURIComponent(u.pathname); } catch { return send(res, 400, 'bad path'); }
    if (pathname === '/') {
      res.writeHead(302, {Location: encodeURI(DEFAULT_PATH)});
      return res.end();
    }
    const file = path.resolve(ROOT, '.' + pathname);
    if (!file.startsWith(ROOT + path.sep)) return send(res, 403, 'forbidden');
    fs.stat(file, (err, st) => {
      if (err) return send(res, 404, 'not found');
      if (st.isDirectory()) {
        const index = path.join(file, 'index.html');
        return fs.stat(index, (e2, s2) => {
          if (e2 || !s2.isFile()) return send(res, 404, 'directory without index.html');
          streamFile(index, res);
        });
      }
      streamFile(file, res);
    });
  } catch (e) {
    send(res, 500, 'server error');
  }
});

function streamFile(file, res) {
  const ext = path.extname(file).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  fs.createReadStream(file).pipe(res);
}

function lanAddresses() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const item of list || []) {
      if (item.family === 'IPv4' && !item.internal) out.push(item.address);
    }
  }
  return [...new Set(out)];
}

server.listen(PORT, HOST, () => {
  const links = lanAddresses().map(ip => `http://${ip}:${PORT}${encodeURI(DEFAULT_PATH)}`);
  console.log('守中致通 · 手机版服务已启动');
  console.log('本机：' + `http://127.0.0.1:${PORT}${encodeURI(DEFAULT_PATH)}`);
  if (links.length) {
    console.log('同一 Wi-Fi 的手机打开：');
    links.forEach(x => console.log('  ' + x));
  } else {
    console.log('未发现局域网 IPv4 地址；请检查网络。');
  }
  console.log('停止：Ctrl+C。数据保存在手机浏览器本机，不与电脑自动同步。');
});
server.on('error', err => {
  console.error('服务启动失败：' + err.message);
  if (err.code === 'EADDRINUSE') console.error(`端口 ${PORT} 已被占用；可先设置 $env:PORT=8789 再运行。`);
  process.exit(1);
});
