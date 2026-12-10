'use strict';

/**
 * 管理端认证：scrypt 口令校验 + 内存令牌（默认 8 小时有效）
 * 账号文件：server/data/users.json（由 scripts/gen-admin.ps1 或 setup 初始化）
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const USERS_FILE = path.join(__dirname, '..', 'data', 'users.json');
const TOKEN_TTL_MS = 8 * 60 * 60 * 1000;
const MAX_ATTEMPTS = 10;
const ATTEMPT_WINDOW_MS = 10 * 60 * 1000;

let users = [];
const sessions = new Map();
const attempts = new Map();

function loadUsers() {
  try {
    const parsed = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
    users = Array.isArray(parsed.users) ? parsed.users : [];
  } catch (err) {
    users = [];
  }
  return users;
}

function hashPassword(password, salt) {
  return crypto.scryptSync(String(password), salt, 64).toString('hex');
}

function safeEqual(a, b) {
  const bufferA = Buffer.from(String(a));
  const bufferB = Buffer.from(String(b));
  if (bufferA.length !== bufferB.length) return false;
  return crypto.timingSafeEqual(bufferA, bufferB);
}

function getUser(username) {
  return users.find((user) => user.username === username) || null;
}

function isLocked(ip) {
  const record = attempts.get(ip);
  if (!record) return false;
  if (Date.now() - record.first > ATTEMPT_WINDOW_MS) {
    attempts.delete(ip);
    return false;
  }
  return record.count >= MAX_ATTEMPTS;
}

function markFailure(ip) {
  const record = attempts.get(ip) || { count: 0, first: Date.now() };
  record.count += 1;
  if (Date.now() - record.first > ATTEMPT_WINDOW_MS) {
    record.first = Date.now();
    record.count = 1;
  }
  attempts.set(ip, record);
}

function clearFailures(ip) {
  attempts.delete(ip);
}

function login(username, password, ip) {
  if (isLocked(ip)) {
    const err = new Error('尝试次数过多，请 10 分钟后再试');
    err.code = 'TOO_MANY_ATTEMPTS';
    throw err;
  }
  const user = getUser(String(username || ''));
  if (!user) {
    markFailure(ip);
    const err = new Error('用户名或密码不正确');
    err.code = 'INVALID_CREDENTIALS';
    throw err;
  }
  const hash = hashPassword(password, user.salt);
  if (!safeEqual(hash, user.hash)) {
    markFailure(ip);
    const err = new Error('用户名或密码不正确');
    err.code = 'INVALID_CREDENTIALS';
    throw err;
  }
  clearFailures(ip);

  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  sessions.set(token, { username: user.username, role: user.role || 'admin', expiresAt: expiresAt });

  return {
    token: token,
    expiresAt: new Date(expiresAt).toISOString(),
    user: { username: user.username, role: user.role || 'admin' }
  };
}

function getToken(req) {
  const auth = req.headers['authorization'] || '';
  if (auth.toLowerCase().startsWith('bearer ')) return auth.slice(7).trim();
  const custom = req.headers['x-admin-token'];
  return custom ? String(custom).trim() : '';
}

function requireSession(req) {
  const token = getToken(req);
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;
  if (session.expiresAt < Date.now()) {
    sessions.delete(token);
    return null;
  }
  return Object.assign({ token: token }, session);
}

function logout(req) {
  const token = getToken(req);
  if (token) sessions.delete(token);
  return true;
}

function prune() {
  const now = Date.now();
  sessions.forEach((session, token) => {
    if (session.expiresAt < now) sessions.delete(token);
  });
}

module.exports = {
  USERS_FILE,
  loadUsers,
  hashPassword,
  login,
  logout,
  requireSession,
  getToken,
  prune,
  getUser
};
