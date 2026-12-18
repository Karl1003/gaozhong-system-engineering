'use strict';

/**
 * 巧传成范 · 后台服务（零依赖）
 * 静态站点 + 管理 REST API + 素材上传
 * 启动：node server/server.js   （或 npm start）
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const util = require('./lib/util');
const store = require('./lib/store');
const auth = require('./lib/auth');
const asr = require('./lib/asr');

const PORT = parseInt(process.env.PORT, 10) || 8090;
const HOST = process.env.HOST || '127.0.0.1';

const PROJECT_DIR = path.join(__dirname, '..');
const SITE_DIR = path.join(PROJECT_DIR, 'site');
const ADMIN_DIR = path.join(PROJECT_DIR, 'admin');
const UPLOAD_DIR = store.UPLOAD_DIR;
const CONVERT_DIR = path.join(__dirname, 'data', 'convert');
const CONVERT_SCRIPT = path.join(PROJECT_DIR, 'tools', 'doc-convert', 'docconvert.py');
const CONVERT_PYTHON = process.env.DOC_CONVERT_PYTHON || (fs.existsSync('D:\\Tools\\Python312\\python.exe') ? 'D:\\Tools\\Python312\\python.exe' : 'python');

const MAX_JSON_BODY = 2 * 1024 * 1024;
const MAX_UPLOAD_BODY = 20 * 1024 * 1024;
const MAX_FILE_SIZE = 15 * 1024 * 1024;
const MAX_CONVERT_BODY = 60 * 1024 * 1024;
const MAX_CONVERT_FILE = 50 * 1024 * 1024;
const ALLOWED_EXT = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.pdf', '.txt', '.md', '.json', '.csv', '.zip'];
const CONVERT_EXT = ['.pdf', '.docx', '.pptx', '.epub', '.html', '.htm', '.csv', '.tsv', '.md', '.markdown', '.txt', '.png', '.jpg', '.jpeg', '.webp', '.bmp'];
const INLINE_MIME = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];

store.load();
store.loadAssets();
store.loadResources();
store.snapshot();
auth.loadUsers();

/* ---------------- 工具函数 ---------------- */

function clientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) return String(forwarded).split(',')[0].trim();
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

function requireAuth(ctx) {
  const session = auth.requireSession(ctx.req);
  if (!session) {
    throw new util.ApiError(401, 'UNAUTHORIZED', '缺少或失效的管理令牌，请先登录');
  }
  return session;
}

function ok(res, data, status) {
  util.sendJson(res, status || 200, { ok: true, data: data });
}

function notFound(res) {
  util.sendError(res, 404, 'NOT_FOUND', '资源不存在');
}

function isLocalIp(ip) {
  const value = String(ip || '').replace(/^::ffff:/, '');
  return value === '127.0.0.1' || value === '::1' || value === 'localhost';
}

function safeOriginalName(name) {
  return path.basename(String(name || 'file')).replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').slice(0, 180) || 'file';
}

function runConverter(inputPath, outDir, options) {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(CONVERT_SCRIPT)) {
      reject(new util.ApiError(503, 'CONVERTER_MISSING', '转换引擎不存在：' + CONVERT_SCRIPT));
      return;
    }
    const args = [
      CONVERT_SCRIPT,
      '--input', inputPath,
      '--outdir', outDir,
      '--anchor', options.anchor || 'both',
      '--source-label', options.sourceLabel || path.basename(inputPath),
      '--force'
    ];
    if (options.ocr === 'off') args.push('--ocr', 'off');
    if (options.pageImages === 'false') args.push('--no-page-images');
    const child = spawn(CONVERT_PYTHON, args, { cwd: path.dirname(CONVERT_SCRIPT), windowsHide: true });
    let stdout = '';
    let stderr = '';
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      try { child.kill(); } catch (err) { /* 已退出 */ }
      reject(new util.ApiError(504, 'CONVERT_TIMEOUT', '转换超时（180 秒），大文件请改用命令行引擎'));
    }, 180000);
    child.stdout.on('data', (chunk) => { stdout += chunk.toString('utf8'); });
    child.stderr.on('data', (chunk) => { stderr += chunk.toString('utf8'); });
    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(new util.ApiError(503, 'CONVERTER_START_FAILED', '无法启动转换引擎：' + err.message));
    });
    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      let result = null;
      for (const line of stdout.trim().split(/\r?\n/).reverse()) {
        if (line.trim().startsWith('{') && line.trim().endsWith('}')) {
          try { result = JSON.parse(line); break; } catch (err) { /* 继续找 */ }
        }
      }
      if (!result) {
        reject(new util.ApiError(500, 'CONVERT_FAILED', '转换引擎没有返回结果：' + (stderr || stdout).slice(-600)));
        return;
      }
      if (result.status !== 'ok') {
        reject(new util.ApiError(422, 'CONVERT_FAILED', result.error || '转换失败'));
        return;
      }
      resolve({ result, stderr });
    });
  });
}

function pruneConvertJobs() {
  try {
    if (!fs.existsSync(CONVERT_DIR)) return;
    const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
    for (const name of fs.readdirSync(CONVERT_DIR)) {
      const full = path.join(CONVERT_DIR, name);
      const stat = fs.statSync(full);
      if (stat.isDirectory() && stat.mtimeMs < cutoff) fs.rmSync(full, { recursive: true, force: true });
    }
  } catch (err) {
    console.warn('[convert] 清理旧任务失败：', err.message);
  }
}

/* ---------------- 业务处理 ---------------- */

const handlers = {
  health: (ctx) => {
    const content = store.getContent();
    ok(ctx.res, {
      status: 'ok',
      uptimeSeconds: Math.round(process.uptime()),
      version: '1.0.0',
      site: content.site.name,
      tools: content.tools.length,
      resources: store.listResources().length,
      time: util.nowISO()
    });
  },

  asrHealth: (ctx) => {
    ok(ctx.res, asr.health());
  },

  asrTranscribe: async (ctx) => {
    const buf = await util.readBody(ctx.req, asr.MAX_AUDIO_BODY);
    const out = await asr.transcribe(buf, ctx.req.headers['content-type'] || 'audio/webm');
    ok(ctx.res, out);
  },

  getSite: (ctx) => {
    const content = store.getContent();
    ok(ctx.res, {
      site: content.site,
      tools: store.listTools({ pageSize: 100 }).items,
      updatedAt: content.site.updatedAt
    });
  },

  updateSite: (ctx) => {
    requireAuth(ctx);
    const site = store.updateSite(ctx.body);
    store.audit({ action: 'site.update', ip: ctx.ip, fields: Object.keys(ctx.body || {}) });
    ok(ctx.res, site);
  },

  listTools: (ctx) => {
    const result = store.listTools(ctx.query);
    ok(ctx.res, result);
  },

  getTool: (ctx) => {
    const tool = store.getTool(ctx.params.id);
    if (!tool) return notFound(ctx.res);
    ok(ctx.res, tool);
  },

  createTool: (ctx) => {
    requireAuth(ctx);
    const tool = store.createTool(ctx.body);
    store.audit({ action: 'tool.create', ip: ctx.ip, id: tool.id, key: tool.key });
    ok(ctx.res, tool, 201);
  },

  updateTool: (ctx) => {
    requireAuth(ctx);
    const tool = store.updateTool(ctx.params.id, ctx.body);
    if (!tool) return notFound(ctx.res);
    store.audit({ action: 'tool.update', ip: ctx.ip, id: tool.id, key: tool.key });
    ok(ctx.res, tool);
  },

  deleteTool: (ctx) => {
    requireAuth(ctx);
    const removed = store.getTool(ctx.params.id);
    const done = store.deleteTool(ctx.params.id);
    if (!done) return notFound(ctx.res);
    store.audit({ action: 'tool.delete', ip: ctx.ip, id: ctx.params.id, name: removed ? removed.name : '' });
    ok(ctx.res, { deleted: true, id: ctx.params.id });
  },

  reorderTools: (ctx) => {
    requireAuth(ctx);
    const tools = store.reorderTools(ctx.body.ids);
    store.audit({ action: 'tool.reorder', ip: ctx.ip, count: tools.length });
    ok(ctx.res, tools);
  },

  listResources: (ctx) => {
    ok(ctx.res, { items: store.listResources(), total: store.listResources().length });
  },

  getResource: (ctx) => {
    const item = store.getResource(ctx.params.id);
    if (!item) return notFound(ctx.res);
    ok(ctx.res, item);
  },

  createResource: (ctx) => {
    requireAuth(ctx);
    const item = store.createResource(ctx.body);
    store.audit({ action: 'resource.create', ip: ctx.ip, id: item.id, title: item.title });
    ok(ctx.res, item, 201);
  },

  updateResource: (ctx) => {
    requireAuth(ctx);
    const item = store.updateResource(ctx.params.id, ctx.body);
    if (!item) return notFound(ctx.res);
    store.audit({ action: 'resource.update', ip: ctx.ip, id: item.id, title: item.title });
    ok(ctx.res, item);
  },

  deleteResource: (ctx) => {
    requireAuth(ctx);
    const item = store.getResource(ctx.params.id);
    const done = store.deleteResource(ctx.params.id);
    if (!done) return notFound(ctx.res);
    store.audit({ action: 'resource.delete', ip: ctx.ip, id: ctx.params.id, title: item ? item.title : '' });
    ok(ctx.res, { deleted: true, id: ctx.params.id });
  },

  scanResources: (ctx) => {
    requireAuth(ctx);
    const result = store.scanResources(ctx.body || {});
    store.audit({ action: 'resource.scan', ip: ctx.ip, added: result.added, scanned: result.scanned });
    ok(ctx.res, result);
  },

  listAssets: (ctx) => {
    requireAuth(ctx);
    ok(ctx.res, store.listAssets(ctx.query));
  },

  uploadAsset: async (ctx) => {
    requireAuth(ctx);
    const contentType = ctx.req.headers['content-type'] || '';
    if (!contentType.toLowerCase().includes('multipart/form-data')) {
      throw new util.ApiError(415, 'UNSUPPORTED_MEDIA_TYPE', '请使用 multipart/form-data 上传文件');
    }
    const boundary = util.getBoundary(contentType);
    if (!boundary) throw new util.ApiError(400, 'INVALID_MULTIPART', '缺少 multipart boundary');

    const buffer = await util.readBody(ctx.req, MAX_UPLOAD_BODY);
    const parsed = util.parseMultipart(buffer, boundary);
    const file = parsed.files.find((item) => item.field === 'file') || parsed.files[0];
    if (!file || !file.data.length) throw new util.ApiError(400, 'NO_FILE', '未收到文件内容');
    if (file.data.length > MAX_FILE_SIZE) throw new util.ApiError(413, 'FILE_TOO_LARGE', '单个文件不能超过 15 MB');

    const ext = path.extname(file.filename || '').toLowerCase();
    if (!ALLOWED_EXT.includes(ext)) {
      throw new util.ApiError(415, 'FILE_TYPE_NOT_ALLOWED', '不支持的文件类型：' + (ext || '无扩展名') + '，允许 ' + ALLOWED_EXT.join(' '));
    }

    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    const id = util.newId('a_');
    const filename = id + '_' + util.sanitizeFilename(file.filename);
    fs.writeFileSync(path.join(UPLOAD_DIR, filename), file.data);

    const asset = {
      id: id,
      filename: filename,
      originalName: util.sanitizeFilename(file.filename),
      mime: util.mimeOf(filename),
      size: file.data.length,
      title: String(parsed.fields.title || '').slice(0, 120),
      tags: String(parsed.fields.tags || '').slice(0, 120),
      url: '/uploads/' + filename,
      createdAt: util.nowISO()
    };
    store.addAsset(asset);
    store.audit({ action: 'asset.upload', ip: ctx.ip, id: id, size: asset.size, name: asset.originalName });
    ok(ctx.res, asset, 201);
  },

  deleteAsset: (ctx) => {
    requireAuth(ctx);
    const asset = store.getAsset(ctx.params.id);
    if (!asset) return notFound(ctx.res);
    store.deleteAsset(ctx.params.id);
    const target = util.safeJoin(UPLOAD_DIR, asset.filename);
    if (target && fs.existsSync(target)) {
      try { fs.unlinkSync(target); } catch (err) { /* 文件已不存在时忽略 */ }
    }
    store.audit({ action: 'asset.delete', ip: ctx.ip, id: asset.id, name: asset.originalName });
    ok(ctx.res, { deleted: true, id: asset.id });
  },

  convertDocument: async (ctx) => {
    if (!isLocalIp(ctx.ip)) {
      throw new util.ApiError(403, 'LOCAL_ONLY', '文档转换只允许本机访问');
    }
    const contentType = ctx.req.headers['content-type'] || '';
    if (!contentType.toLowerCase().includes('multipart/form-data')) {
      throw new util.ApiError(415, 'UNSUPPORTED_MEDIA_TYPE', '请使用 multipart/form-data 上传文件');
    }
    const boundary = util.getBoundary(contentType);
    if (!boundary) throw new util.ApiError(400, 'INVALID_MULTIPART', '缺少 multipart boundary');
    const buffer = await util.readBody(ctx.req, MAX_CONVERT_BODY);
    const parsed = util.parseMultipart(buffer, boundary);
    const file = parsed.files.find((item) => item.field === 'file') || parsed.files[0];
    if (!file || !file.data.length) throw new util.ApiError(400, 'NO_FILE', '未收到文件内容');
    if (file.data.length > MAX_CONVERT_FILE) throw new util.ApiError(413, 'FILE_TOO_LARGE', '单个文件不能超过 50 MB');

    const ext = path.extname(file.filename || '').toLowerCase();
    if (!CONVERT_EXT.includes(ext)) {
      throw new util.ApiError(415, 'FILE_TYPE_NOT_ALLOWED', '不支持的文件类型：' + (ext || '无扩展名') + '，允许 ' + CONVERT_EXT.join(' '));
    }

    fs.mkdirSync(CONVERT_DIR, { recursive: true });
    pruneConvertJobs();
    const jobId = util.newId('c_');
    const jobDir = path.join(CONVERT_DIR, jobId);
    const inputDir = path.join(jobDir, 'input');
    const outDir = path.join(jobDir, 'out');
    fs.mkdirSync(inputDir, { recursive: true });
    fs.mkdirSync(outDir, { recursive: true });
    const inputName = safeOriginalName(file.filename);
    const inputPath = path.join(inputDir, inputName);
    fs.writeFileSync(inputPath, file.data);

    const options = {
      anchor: ['both', 'comment', 'html'].includes(String(parsed.fields.anchor || '')) ? String(parsed.fields.anchor) : 'both',
      ocr: parsed.fields.ocr === 'off' ? 'off' : 'auto',
      pageImages: parsed.fields.pageImages === 'false' ? 'false' : 'true',
      sourceLabel: inputName
    };
    const { result } = await runConverter(inputPath, outDir, options);
    const mdPath = result.output_md;
    let markdown = '';
    if (mdPath && fs.existsSync(mdPath)) {
      markdown = fs.readFileSync(mdPath, 'utf8');
    }
    const truncated = markdown.length > 300000;
    if (truncated) markdown = markdown.slice(0, 300000) + '\n\n<!-- 预览已截断，请下载完整 Markdown / ZIP -->\n';
    const zipName = result.zip ? path.basename(result.zip) : '';
    ok(ctx.res, {
      jobId: jobId,
      name: inputName,
      markdown: markdown,
      truncated: truncated,
      stats: {
        pages: result.pages,
        anchors: result.anchors,
        chars: result.chars,
        assets: result.assets,
        warnings: result.warnings || [],
        elapsedSec: result.elapsed_sec
      },
      downloadName: zipName,
      downloadUrl: zipName ? '/api/convert/download/' + jobId : ''
    });
    store.audit({ action: 'convert.document', ip: ctx.ip, name: inputName, size: file.data.length, elapsed: result.elapsed_sec });
  },

  downloadConvert: (ctx) => {
    if (!isLocalIp(ctx.ip)) {
      throw new util.ApiError(403, 'LOCAL_ONLY', '文档转换只允许本机访问');
    }
    const jobId = String(ctx.params.jobId || '');
    if (!/^c_[a-z0-9]+$/i.test(jobId)) return notFound(ctx.res);
    const outDir = util.safeJoin(CONVERT_DIR, path.join(jobId, 'out'));
    if (!outDir || !fs.existsSync(outDir)) return notFound(ctx.res);
    const zip = fs.readdirSync(outDir).filter((name) => name.toLowerCase().endsWith('.zip'))[0];
    if (!zip) return notFound(ctx.res);
    const filePath = path.join(outDir, zip);
    return serveFile(ctx.res, filePath, { download: true, cache: false, mime: 'application/zip' });
  },

  login: (ctx) => {
    const ip = ctx.ip;
    const username = String(ctx.body.username || '').trim();
    const password = String(ctx.body.password || '');
    if (!username || !password) throw new util.ApiError(400, 'MISSING_CREDENTIALS', '用户名和密码不能为空');
    try {
      const result = auth.login(username, password, ip);
      store.audit({ action: 'auth.login', ip: ip, username: username, result: 'success' });
      ok(ctx.res, result);
    } catch (err) {
      store.audit({ action: 'auth.login', ip: ip, username: username, result: 'failed', reason: err.code });
      if (err.code === 'TOO_MANY_ATTEMPTS') throw new util.ApiError(429, err.code, err.message);
      throw new util.ApiError(401, err.code || 'INVALID_CREDENTIALS', err.message);
    }
  },

  me: (ctx) => {
    const session = requireAuth(ctx);
    ok(ctx.res, { username: session.username, role: session.role, expiresAt: new Date(session.expiresAt).toISOString() });
  },

  logout: (ctx) => {
    requireAuth(ctx);
    auth.logout(ctx.req);
    ok(ctx.res, { loggedOut: true });
  },

  auditLog: (ctx) => {
    requireAuth(ctx);
    ok(ctx.res, store.readAudit(ctx.query.limit));
  },

  stats: (ctx) => {
    requireAuth(ctx);
    const content = store.getContent();
    const assets = store.listAssets({ pageSize: 100 });
    ok(ctx.res, {
      tools: content.tools.length,
      visibleTools: content.tools.filter((tool) => tool.visible).length,
      resources: store.listResources().length,
      assets: assets.total,
      updatedAt: content.site.updatedAt
    });
  },

  exportData: (ctx) => {
    requireAuth(ctx);
    const body = Buffer.from(JSON.stringify(store.exportAll(), null, 2), 'utf8');
    const stamp = util.nowISO().slice(0, 10);
    util.sendBuffer(ctx.res, 200, body, 'application/json; charset=utf-8', {
      'Content-Disposition': 'attachment; filename="moju-content-' + stamp + '.json"',
      'Cache-Control': 'no-store'
    });
    store.audit({ action: 'data.export', ip: ctx.ip });
  },

  importData: (ctx) => {
    requireAuth(ctx);
    const result = store.replaceAll(ctx.body);
    store.audit({ action: 'data.import', ip: ctx.ip, tools: result.tools });
    ok(ctx.res, result);
  }
};

/* ---------------- 路由表 ---------------- */

const ROUTES = [
  { method: 'GET', pattern: /^\/api\/health$/, handler: handlers.health },
  { method: 'GET', pattern: /^\/api\/asr\/health$/, handler: handlers.asrHealth },
  { method: 'POST', pattern: /^\/api\/asr$/, handler: handlers.asrTranscribe },
  { method: 'GET', pattern: /^\/api\/site$/, handler: handlers.getSite },
  { method: 'PUT', pattern: /^\/api\/site$/, handler: handlers.updateSite },
  { method: 'PATCH', pattern: /^\/api\/site$/, handler: handlers.updateSite },
  { method: 'POST', pattern: /^\/api\/auth\/login$/, handler: handlers.login },
  { method: 'GET', pattern: /^\/api\/auth\/me$/, handler: handlers.me },
  { method: 'POST', pattern: /^\/api\/auth\/logout$/, handler: handlers.logout },
  { method: 'POST', pattern: /^\/api\/tools$/i, handler: handlers.createTool },
  { method: 'GET', pattern: /^\/api\/tools$/, handler: handlers.listTools },
  { method: 'POST', pattern: /^\/api\/tools\/reorder$/, handler: handlers.reorderTools },
  { method: 'GET', pattern: /^\/api\/tools\/([^/]+)$/, handler: handlers.getTool, keys: ['id'] },
  { method: 'PUT', pattern: /^\/api\/tools\/([^/]+)$/, handler: handlers.updateTool, keys: ['id'] },
  { method: 'PATCH', pattern: /^\/api\/tools\/([^/]+)$/, handler: handlers.updateTool, keys: ['id'] },
  { method: 'DELETE', pattern: /^\/api\/tools\/([^/]+)$/, handler: handlers.deleteTool, keys: ['id'] },
  { method: 'GET', pattern: /^\/api\/resources$/, handler: handlers.listResources },
  { method: 'POST', pattern: /^\/api\/resources$/, handler: handlers.createResource },
  { method: 'POST', pattern: /^\/api\/resources\/scan$/, handler: handlers.scanResources },
  { method: 'GET', pattern: /^\/api\/resources\/([^/]+)$/, handler: handlers.getResource, keys: ['id'] },
  { method: 'PUT', pattern: /^\/api\/resources\/([^/]+)$/, handler: handlers.updateResource, keys: ['id'] },
  { method: 'PATCH', pattern: /^\/api\/resources\/([^/]+)$/, handler: handlers.updateResource, keys: ['id'] },
  { method: 'DELETE', pattern: /^\/api\/resources\/([^/]+)$/, handler: handlers.deleteResource, keys: ['id'] },
  { method: 'GET', pattern: /^\/api\/assets$/, handler: handlers.listAssets },
  { method: 'POST', pattern: /^\/api\/assets$/, handler: handlers.uploadAsset },
  { method: 'DELETE', pattern: /^\/api\/assets\/([^/]+)$/, handler: handlers.deleteAsset, keys: ['id'] },
  { method: 'POST', pattern: /^\/api\/convert\/document$/, handler: handlers.convertDocument },
  { method: 'GET', pattern: /^\/api\/convert\/download\/([^/]+)$/, handler: handlers.downloadConvert, keys: ['jobId'] },
  { method: 'GET', pattern: /^\/api\/audit$/, handler: handlers.auditLog },
  { method: 'GET', pattern: /^\/api\/stats$/, handler: handlers.stats },
  { method: 'GET', pattern: /^\/api\/export$/, handler: handlers.exportData },
  { method: 'POST', pattern: /^\/api\/import$/, handler: handlers.importData }
];

/* ---------------- 静态资源 ---------------- */

function serveFile(res, filePath, options) {
  const opts = options || {};
  if (!fs.existsSync(filePath)) return false;
  const stat = fs.statSync(filePath);
  if (!stat.isFile()) return false;
  const buffer = fs.readFileSync(filePath);
  const headers = { 'Content-Length': buffer.length, 'Last-Modified': stat.mtime.toUTCString() };
  headers['Cache-Control'] = opts.cache === false ? 'no-cache' : 'public, max-age=300';
  if (opts.download) {
    headers['Content-Disposition'] = 'attachment; filename="' + encodeURIComponent(path.basename(filePath)) + '"';
  }
  util.sendBuffer(res, 200, buffer, opts.mime || util.mimeOf(filePath), headers);
  return true;
}

function serveStatic(req, res, pathname) {
  const rootFiles = {
    '/': 'index.html',
    '/index.html': 'index.html',
    '/styles.css': 'styles.css',
    '/app.js': 'app.js',
    '/moju-core.js': 'moju-core.js',
    '/moju-units.js': 'moju-units.js',
    '/moju-formulas.js': 'moju-formulas.js',
    '/moju-solver-data.js': 'moju-solver-data.js',
    '/moju-prompts.js': 'moju-prompts.js',
    '/moju-guide.js': 'moju-guide.js',
    '/moju-modules.js': 'moju-modules.js',
    '/modules/console.js': 'modules/console.js',
    '/modules/console.css': 'modules/console.css',
    '/modules/chem.js': 'modules/chem.js',
    '/modules/solve.js': 'modules/solve.js',
    '/modules/solve.css': 'modules/solve.css',
    '/modules/doc-convert.js': 'modules/doc-convert.js',
    '/design-system.css': 'design-system.css',
    '/compat.css': 'compat.css',
    '/panels.css': 'panels.css',
    '/content.json': 'content.json',
    '/resources.json': 'resources.json'
  };

  if (rootFiles[pathname]) {
    return serveFile(res, path.join(SITE_DIR, rootFiles[pathname]), { cache: pathname !== '/content.json' });
  }

  // 站点其余静态文件（模块、数据脚本、图标、manifest）按站点根目录直出。
  // 这样新增模块不需要每加一个文件就往 rootFiles 里补一行。
  const siteRel = pathname.replace(/^\/+/, '');
  if (siteRel && /\.(css|js|mjs|json|html|png|jpe?g|svg|ico|webmanifest)$/i.test(siteRel)) {
    const siteFile = util.safeJoin(SITE_DIR, siteRel);
    if (siteFile && fs.existsSync(siteFile)) {
      return serveFile(res, siteFile, { cache: false });
    }
  }

  if (pathname === '/admin') {
    res.writeHead(302, Object.assign(util.baseHeaders(), { Location: '/admin/' }));
    res.end();
    return true;
  }

  if (pathname === '/admin/' || pathname === '/admin/index.html') {
    return serveFile(res, path.join(ADMIN_DIR, 'index.html'), { cache: false });
  }

  if (pathname.startsWith('/admin/')) {
    const rel = pathname.slice('/admin/'.length);
    const safe = util.safeJoin(ADMIN_DIR, rel);
    if (!safe) return false;
    if (!/\.(css|js|html|svg|png)$/i.test(safe)) return false;
    return serveFile(res, safe, { cache: false });
  }

  if (pathname.startsWith('/uploads/')) {
    const rel = pathname.slice('/uploads/'.length);
    const safe = util.safeJoin(UPLOAD_DIR, rel);
    if (!safe) return false;
    const mime = util.mimeOf(safe);
    return serveFile(res, safe, { download: !INLINE_MIME.includes(mime), mime: mime });
  }

  return false;
}

/* ---------------- 主循环 ---------------- */

async function handleRequest(req, res) {
  const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
  const pathname = decodeURIComponent(url.pathname);
  const query = util.parseQuery(url.searchParams);

  if (req.method === 'OPTIONS') {
    res.writeHead(204, util.baseHeaders());
    res.end();
    return;
  }

  if (pathname.startsWith('/api/')) {
    const matched = ROUTES.filter((item) => item.pattern.test(pathname) && item.method === req.method)[0];

    if (!matched) {
      const anyPath = ROUTES.some((item) => item.pattern.test(pathname));
      if (anyPath) return util.sendError(res, 405, 'METHOD_NOT_ALLOWED', '该路径不支持 ' + req.method + ' 方法');
      return util.sendError(res, 404, 'NOT_FOUND', '接口不存在：' + pathname);
    }

    const exec = matched.pattern.exec(pathname);
    const params = {};
    (matched.keys || []).forEach((key, index) => { params[key] = decodeURIComponent(exec[index + 1] || ''); });

    const ctx = { req: req, res: res, query: query, params: params, ip: clientIp(req), body: {} };

    try {
      const contentType = (req.headers['content-type'] || '').toLowerCase();
      if (['POST', 'PUT', 'PATCH'].includes(req.method) && contentType.includes('application/json')) {
        ctx.body = util.parseJsonBody(await util.readBody(req, MAX_JSON_BODY));
      }
      await matched.handler(ctx);
      return;
    } catch (err) {
      if (res.writableEnded) return;
      if (err instanceof util.ApiError) {
        return util.sendError(res, err.status, err.code, err.message);
      }
      if (err && err.code === 'CONFLICT') {
        return util.sendError(res, 409, 'CONFLICT', err.message);
      }
      if (err && err.code === 'INVALID_BACKUP') {
        return util.sendError(res, 400, 'INVALID_BACKUP', err.message);
      }
      console.error('[api error]', pathname, err && err.stack ? err.stack : err);
      return util.sendError(res, 500, 'INTERNAL_ERROR', (err && err.message) || '服务内部错误');
    }
  }

  if (serveStatic(req, res, pathname)) return;

  util.sendError(res, 404, 'NOT_FOUND', '页面不存在：' + pathname);
}

const server = http.createServer((req, res) => {
  handleRequest(req, res).catch((err) => {
    console.error('[fatal]', err);
    if (!res.writableEnded) util.sendError(res, 500, 'INTERNAL_ERROR', '服务内部错误');
  });
});

setInterval(auth.prune, 10 * 60 * 1000);

server.listen(PORT, HOST, () => {
  const users = auth.loadUsers();
  console.log('巧传成范 · 后台服务已启动');
  console.log('  站点地址 : http://' + HOST + ':' + PORT + '/');
  console.log('  管理后台 : http://' + HOST + ':' + PORT + '/admin/');
  console.log('  数据目录 : ' + store.DATA_DIR);
  console.log('  管理账号 : ' + (users.length ? users.map((user) => user.username).join(', ') : '尚未初始化，请运行 scripts/init-admin.js'));
});

['SIGINT', 'SIGTERM'].forEach((signal) => {
  process.on(signal, () => {
    console.log('\n收到 ' + signal + '，正在关闭服务…');
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000);
  });
});

