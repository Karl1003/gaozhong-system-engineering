'use strict';

/**
 * 通用工具：响应封装、请求体读取、JSON / multipart 解析、路径安全
 * 仅使用 Node 内置模块，无第三方依赖。
 */

const path = require('path');

class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.pdf': 'application/pdf',
  '.zip': 'application/zip',
  '.csv': 'text/csv; charset=utf-8'
};

function mimeOf(file) {
  return MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
}

function baseHeaders() {
  return {
    'X-Content-Type-Options': 'nosniff',
    /* 工作台在 8772、工具箱在 8090：同机不同端口也算跨源，XFO 会白屏，改由 frame-ancestors 放行本机两个端口 */
    'Content-Security-Policy': "frame-ancestors 'self' http://127.0.0.1:8772 http://localhost:8772 http://127.0.0.1:8090 http://localhost:8090",
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Admin-Token',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS'
  };
}

function sendJson(res, status, payload) {
  const body = Buffer.from(JSON.stringify(payload), 'utf8');
  res.writeHead(status, Object.assign(baseHeaders(), {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store'
  }));
  res.end(body);
}

function sendError(res, status, code, message) {
  sendJson(res, status, { ok: false, error: { code: code, message: message } });
}

function sendBuffer(res, status, buffer, contentType, extra) {
  res.writeHead(status, Object.assign(baseHeaders(), {
    'Content-Type': contentType,
    'Content-Length': buffer.length
  }, extra || {}));
  res.end(buffer);
}

function readBody(req, limit) {
  const max = limit || 2 * 1024 * 1024;
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > max) {
        reject(new ApiError(413, 'PAYLOAD_TOO_LARGE', '请求体超过上限 ' + Math.round(max / 1024 / 1024) + ' MB'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function parseJsonBody(buffer) {
  if (!buffer || !buffer.length) return {};
  let text = buffer.toString('utf8').trim();
  if (!text) return {};
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new ApiError(400, 'INVALID_JSON', '请求体必须是 JSON 对象');
    }
    return parsed;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(400, 'INVALID_JSON', 'JSON 解析失败：' + err.message);
  }
}

function getBoundary(contentType) {
  const match = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType || '');
  return match ? (match[1] || match[2]).trim() : null;
}

function decodeMultipartFilename(value) {
  const raw = String(value || '');
  if (!raw) return raw;
  try {
    // Browsers send UTF-8 bytes in the multipart header; the parser reads
    // headers as latin1, so Chinese filenames otherwise become mojibake.
    const decoded = Buffer.from(raw, 'latin1').toString('utf8');
    return decoded.includes('\uFFFD') ? raw : decoded;
  } catch (err) {
    return raw;
  }
}

/**
 * 极简 multipart/form-data 解析器。
 * 返回 { fields: {name: value}, files: [{ field, filename, contentType, data }] }
 */
function parseMultipart(buffer, boundary) {
  const delimiter = '--' + boundary;
  const text = buffer.toString('latin1');
  const files = [];
  const fields = {};

  let cursor = text.indexOf(delimiter);
  if (cursor === -1) throw new ApiError(400, 'INVALID_MULTIPART', '未找到 multipart 分隔符');

  while (cursor !== -1) {
    cursor += delimiter.length;
    if (text.substr(cursor, 2) === '--') break;
    if (text.substr(cursor, 2) === '\r\n') cursor += 2;

    const end = text.indexOf('\r\n' + delimiter, cursor);
    if (end === -1) break;

    const part = text.slice(cursor, end);
    const headerEnd = part.indexOf('\r\n\r\n');
    if (headerEnd === -1) {
      cursor = end + 2;
      continue;
    }

    const rawHeaders = part.slice(0, headerEnd);
    const contentRaw = part.slice(headerEnd + 4);

    const nameMatch = /name="([^"]*)"/i.exec(rawHeaders);
    const fileMatch = /filename="([^"]*)"/i.exec(rawHeaders);
    const typeMatch = /Content-Type:\s*([^\r\n]+)/i.exec(rawHeaders);

    if (nameMatch) {
      if (fileMatch && fileMatch[1]) {
        files.push({
          field: nameMatch[1],
          filename: decodeMultipartFilename(fileMatch[1]),
          contentType: typeMatch ? typeMatch[1].trim() : 'application/octet-stream',
          data: Buffer.from(contentRaw, 'latin1')
        });
      } else {
        fields[nameMatch[1]] = Buffer.from(contentRaw, 'latin1').toString('utf8');
      }
    }

    cursor = end + 2;
  }

  return { fields: fields, files: files };
}

function newId(prefix) {
  const crypto = require('crypto');
  return (prefix || '') + Date.now().toString(36) + crypto.randomBytes(4).toString('hex');
}

function nowISO() {
  return new Date().toISOString();
}

function safeJoin(rootDir, relPath) {
  const target = path.resolve(rootDir, '.' + path.sep + relPath);
  const root = path.resolve(rootDir);
  if (target !== root && !target.startsWith(root + path.sep)) return null;
  return target;
}

function sanitizeFilename(name) {
  const base = path.basename(String(name || 'file')).replace(/[^\w.\-]+/g, '_');
  const safe = base.replace(/_+/g, '_').replace(/^_|_$/g, '');
  return safe || 'file';
}

function parseQuery(searchParams) {
  const out = {};
  searchParams.forEach((value, key) => { out[key] = value; });
  return out;
}

function toInt(value, fallback) {
  const n = parseInt(value, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

module.exports = {
  ApiError,
  MIME,
  mimeOf,
  baseHeaders,
  sendJson,
  sendError,
  sendBuffer,
  readBody,
  parseJsonBody,
  parseMultipart,
  getBoundary,
  newId,
  nowISO,
  safeJoin,
  sanitizeFilename,
  parseQuery,
  toInt
};
