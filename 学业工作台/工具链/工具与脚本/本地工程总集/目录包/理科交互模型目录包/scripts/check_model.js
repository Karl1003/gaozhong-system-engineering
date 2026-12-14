#!/usr/bin/env node
// check_model.js — 理科交互模型机检（对应自检 S-03/08/09/10/11 + JS 语法）
// 用法: node check_model.js <文件.html 或 目录>
// 全绿退出码 0；任一红退出码 1。
// 边界：只验机检项；S-01/02/04/05/06/07 仍需人工拖拽确认。

var fs = require('fs');
var path = require('path');

var EXT_PATTERNS = [
  { name: 'S-03 零外链<script src', re: /<script\s+src/i },
  { name: 'S-03 零外链<link>', re: /<link\s/i },
  { name: 'S-03 零外链@import', re: /@import/i },
  { name: 'S-03 零外链http(s)', re: /https?:\/\//i },
  { name: 'S-03 零外链fetch', re: /\bfetch\s*\(/i },
  { name: 'S-03 零外链eval', re: /\beval\s*\(/i },
  { name: 'S-03 零外链XHR', re: /XMLHttpRequest/i },
  { name: 'S-03 零外链动态import', re: /(^|[^.\w])import\s*\(/ }
];
var LATEX_PATTERNS = [
  { name: 'S-08 LaTeX残留\\frac', re: /\\frac/ },
  { name: 'S-08 LaTeX残留\\sqrt', re: /\\sqrt/ },
  { name: 'S-08 LaTeX残留\\begin', re: /\\begin/ }
];
var STRUCT_ITEMS = [
  { name: 'S-10 viewport', s: 'name="viewport"' },
  { name: 'R-02 range滑块', s: 'type="range"' },
  { name: 'R-02 input事件绑定', s: "addEventListener('input'" },
  { name: 'S-09 导出PNG(toDataURL)', s: 'toDataURL' },
  { name: 'S-09 重置按钮', s: 'id="reset"' },
  { name: 'S-11 依赖声明', s: '依赖声明' }
];

function checkFile(file) {
  var html = fs.readFileSync(file, 'utf8');
  var fails = [];
  EXT_PATTERNS.concat(LATEX_PATTERNS).forEach(function (p) {
    if (p.re.test(html)) fails.push(p.name);
  });
  STRUCT_ITEMS.forEach(function (it) {
    if (html.indexOf(it.s) === -1) fails.push(it.name + ' 缺失');
  });
  var m = html.match(/<script>([\s\S]*?)<\/script>/);
  if (!m) {
    fails.push('未找到<script>块');
  } else {
    try { new Function(m[1]); } catch (e) { fails.push('JS语法错误: ' + e.message); }
  }
  var sliders = (html.match(/type="range"/g) || []).length;
  console.log(path.basename(file));
  console.log('  滑块:' + sliders + '个 | ' + (fails.length ? '红 ' + fails.length + ' 项: ' + fails.join('；') : '机检全绿'));
  return fails.length === 0;
}

var target = process.argv[2];
if (!target) {
  console.error('用法: node check_model.js <文件.html 或 目录>');
  process.exit(2);
}
var stat = fs.statSync(target);
var files;
if (stat.isDirectory()) {
  files = fs.readdirSync(target).filter(function (f) { return /\.html?$/i.test(f); })
    .map(function (f) { return path.join(target, f); });
} else {
  files = [target];
}
var allOk = true;
files.forEach(function (f) { if (!checkFile(f)) allOk = false; });
console.log(allOk ? '== 全部机检通过 ==' : '== 存在未过项，按 F-01~F-12 兜底修正后重跑 ==');
process.exit(allOk ? 0 : 1);
