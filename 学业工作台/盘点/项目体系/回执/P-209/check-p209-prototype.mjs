#!/usr/bin/env node
/*
 * P-209 第三棒 · 应用层竖切静态原型校验
 * 运行：node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\check-p209-prototype.mjs"
 * 校验项（全部只读，不写任何文件）：
 *  1 契约与 12 模块文件一一对应，模块有导出与失败态（failState 与契约一致）
 *  2 index.html 离线自包含（无外链/无 fetch）
 *  3 模板不新增一级导航（入口只以“拟挂入口（未注册）”声明，指向现役 #progress「备考模式」面板与 #/subject/<code>/exam「考试」tab；注册归 P-300）
 *  4 六科同卡：6 张 subject 卡同一组件、同结构、节序一致
 *  5 无编造数据：内联数据与源 JSON 深等；54 面逐面渲染与源一致；gap 如实显示；倒计时/今日一件事/三矩阵回真实
 *  6 拿掉不塌：12 模块逐个缺失时运行时输出 data-fallback 占位、其余带与数据仍在；DROP-SIM 产物可用
 *  7 禁区基线 v4：既有 P-209 回执哈希一致；法/项目总表自 v4 零改动；应用/content 的并行线写入只观测不误判（v0/v2/v3 留痕见基线 superseded）
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WB = path.resolve(__dirname, '../../../..');
const PROTO = path.join(__dirname, 'prototype');
const J = (...p) => path.join(...p);

let passed = 0;
const failures = [];
function check(name, fn) {
  try {
    fn();
    passed++;
    console.log('  PASS ' + name);
  } catch (err) {
    failures.push(name + ' → ' + (err && err.message ? err.message : String(err)));
    console.log('  FAIL ' + name + ' → ' + (err && err.message ? err.message : String(err)));
  }
}
const read = (p) => fs.readFileSync(p, 'utf8');
const readJSON = (p) => JSON.parse(read(p));
const norm = (o) => JSON.parse(JSON.stringify(o));

const contract = readJSON(J(__dirname, 'exam-modules-contract.draft.json'));
const ids = contract.modules.map((m) => m.id);
const six = readJSON(J(__dirname, '六科九面样板数据-v0.1.json'));
const stagePack = readJSON(J(WB, '盘点/项目体系/回执/P-208/stage-pack.example.v0.json'));
const todayPlan = readJSON(J(WB, '盘点/项目体系/回执/P-201/todayPlan.example.json'));
const firstSample = readJSON(J(__dirname, 'qj-sx-fx-031-37-nine-faces.v0.json'));
const TODAY = '2026-12-29';
const SECTIONS = ['YW-1-1', 'YY-0-2', 'SX-4-4', 'WL-3-4', 'HX-1-2', 'SW-1-2'];

function makeSandbox() {
  const sb = { console: { log() {}, warn() {}, error() {} }, setTimeout: () => 0, clearTimeout: () => {} };
  sb.window = sb;
  sb.globalThis = sb;
  vm.createContext(sb);
  return sb;
}
function evalBundle(opts = {}) {
  const dropped = opts.dropped || [];
  const sb = makeSandbox();
  const meta = opts.meta;
  sb.__EXAM_META__ = meta;
  vm.runInContext(read(J(PROTO, 'lib/runtime.js')), sb);
  for (const id of ids) {
    if (dropped.includes(id)) continue;
    vm.runInContext(read(J(PROTO, 'modules', id + '.js')), sb, { filename: 'modules/' + id + '.js' });
  }
  return sb;
}
function metaFromContract(dropped = []) {
  return {
    schema: 'p209-exam-prototype-meta/v0',
    contract: contract.schema,
    entry: contract.entry,
    navRule: contract.navRule,
    dropped,
    modules: contract.modules.map((m) => ({ id: m.id, kind: m.kind, name: m.name, failState: m.failState, retire: m.retire }))
  };
}
function loadHtmlSandbox(htmlPath) {
  const html = read(htmlPath);
  const sb = makeSandbox();
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  for (const s of scripts) {
    if (s.includes("document.getElementById('exam-root')")) continue; // boot.js 需要 DOM，静态校验跳过
    vm.runInContext(s, sb, { filename: path.basename(htmlPath) + '.script' });
  }
  return { sb, html };
}
const htmlIndex = J(PROTO, 'index.html');
const data = { six, stagePack, todayPlan, firstSample };
let pageHtml = '';
const mainSb = (() => {
  const { sb } = loadHtmlSandbox(htmlIndex);
  pageHtml = sb.ExamProto.renderPage(sb.__EXAM_DATA__, { today: TODAY });
  return sb;
})();

console.log('== 1. 契约与 12 模块 ==');
check('契约 12 个模块且 id 唯一', () => {
  assert.equal(contract.modules.length, 12);
  assert.equal(new Set(ids).size, 12);
});
check('12 个模块文件一一对应且都有 EXAM.register / render / failState', () => {
  for (const m of contract.modules) {
    const f = J(PROTO, 'modules', m.id + '.js');
    assert.ok(fs.existsSync(f), '缺文件 ' + m.id);
    const src = read(f);
    assert.ok(src.includes(`id: '${m.id}'`), m.id + ' 注册 id 不符');
    assert.ok(src.includes('EXAM.register('), m.id + ' 未注册');
    assert.ok(/render:\s*function/.test(src), m.id + ' 无 render 导出');
    assert.ok(src.includes(`failState: '${m.failState}'`), m.id + ' failState 与契约不一致');
  }
});
check('运行时注册表 = 契约 12 模块（导出齐全、failState 一致、无重复）', () => {
  const sb = evalBundle({ meta: metaFromContract() });
  assert.deepEqual(norm(sb.ExamProto.list()).slice().sort(), ids.slice().sort());
  for (const m of contract.modules) {
    assert.equal(sb.ExamProto.get(m.id).failState, m.failState, m.id);
    assert.equal(sb.ExamProto.get(m.id).kind, m.kind, m.id + ' kind');
  }
});

console.log('== 2. index.html 离线自包含 ==');
check('index.html 存在且内联 12 模块与数据', () => {
  assert.ok(fs.existsSync(htmlIndex));
  const html = read(htmlIndex);
  for (const id of ids) assert.ok(html.includes('module ' + id + ' ====='), 'index 缺 ' + id);
  assert.ok(html.includes('window.__EXAM_DATA__ = '));
  assert.ok(html.includes('window.__EXAM_META__ = '));
  assert.ok(/<meta name="p209-dropped" content="none">/.test(html), 'index 应为无 drop 构建');
});
check('离线：无外链脚本/样式/字体/图片，无 fetch/XHR/import', () => {
  const html = read(htmlIndex);
  assert.ok(!/<script[^>]+src\s*=/.test(html), '存在外链 script');
  assert.ok(!/<link[^>]+href\s*=/.test(html), '存在 link 外链');
  assert.ok(!/@import\s/.test(html), '存在 @import');
  assert.ok(!/url\(\s*['"]?https?:/.test(html), '存在外链 url()');
  assert.ok(!/\bfetch\s*\(/.test(html) && !/XMLHttpRequest/.test(html), '存在网络请求代码');
  assert.ok(!/<img[^>]+src\s*=/.test(html), '存在外链图片');
  assert.ok(!/https?:\/\//.test(html.replace(/xmlns="[^"]*"/g, '')), '存在 http(s) 链接');
});

console.log('== 3. 模板不新增一级导航 ==');
check('index/shell/entry 不渲染一级导航容器，入口只挂现有导航', () => {
  const html = read(htmlIndex);
  assert.ok(!/<nav[\s>]/i.test(html), 'index 出现 <nav>');
  assert.ok(!/primary-nav|main-nav|app-sidebar|primaryNav/.test(html), '出现一级导航类名');
  assert.ok(!/data-nav-level="1"/.test(html), '出现一级导航标记');
  const entrySrc = read(J(PROTO, 'modules/exam.entry.js'));
  for (const k of ['拟挂入口（未注册）', '现役 #progress', 'subtab.exam', '不新增一级导航', '#exam']) assert.ok(entrySrc.includes(k), 'entry 缺 ' + k);
  const sb = mainSb;
  const html2 = sb.ExamProto.renderPage(sb.__EXAM_DATA__, { today: TODAY });
  assert.ok(html2.includes('data-module="exam.entry"') && html2.includes('data-entry="#exam"') && html2.includes('data-entry-status="planned"'));
  assert.ok(html2.includes('学情 › 状态 › 备考模式面板'));
  assert.ok(html2.includes('解行相应 › 节详情「查本节考法」→ 学科页「考试」tab'));
});

console.log('== 4. 六科同卡 ==');
check('6 张 subject 卡由同一组件渲染、节序一致、结构标记一致', () => {
  const m = pageHtml.match(/data-subject-card="1"[^>]*data-section="([^"]+)"/g) || [];
  const order = m.map((x) => x.match(/data-section="([^"]+)"/)[1]);
  assert.deepEqual(order, SECTIONS, '六科卡节序');
  assert.equal((pageHtml.match(/data-module="exam\.map\.subject"/g) || []).length, 6);
  assert.equal((pageHtml.match(/data-module="exam\.map\.tree"/g) || []).length, 6);
  assert.ok(pageHtml.includes('data-count="6"'));
  const blocks = pageHtml.split('<article class="exam-subject"').slice(1);
  assert.equal(blocks.length, 6);
  for (const b of blocks) {
    assert.ok(b.includes('data-module="exam.map.subject"'));
    for (const cls of ['subj-head', 'subj-book', 'subj-meta', 'subj-actions', 'subj-tree']) {
      assert.ok(b.includes(cls), '六科卡缺结构 ' + cls);
    }
    assert.ok(b.includes('data-action="view-card"') && b.includes('data-action="practice-subject"'));
    assert.ok(b.includes('data-module="exam.map.tree"'));
  }
});

console.log('== 5. 无编造数据 ==');
check('内联数据与源 JSON 深等（six/stagePack/todayPlan/firstSample）', () => {
  const d = norm(mainSb.__EXAM_DATA__);
  assert.deepEqual(d.six, six, 'six 与源不一致');
  assert.deepEqual(d.stagePack, stagePack, 'stagePack 与源不一致');
  assert.deepEqual(d.todayPlan, todayPlan, 'todayPlan 与源不一致');
  assert.deepEqual(d.firstSample, firstSample, 'firstSample 与源不一致');
  assert.equal(d.sources.length, 4);
});
check('54 面逐面渲染与源一致；filled 面 text 逐字出现；gap 面如实显示缺口、不填 text', () => {
  const EP = mainSb.ExamProto;
  let filledN = 0, gapN = 0;
  for (const subj of six.subjects) {
    const out = EP.renderPage(mainSb.__EXAM_DATA__, { today: TODAY, cardSection: subj.sectionId });
    assert.ok(out.includes(`九面（9 面）· ${subj.sectionId}`), subj.sectionId + ' 卡头');
    for (const faceName of six.faceOrder) {
      const f = subj.faces[faceName];
      assert.ok(f, subj.sectionId + ' 缺面 ' + faceName);
      const tag = `data-face="${faceName}" data-status="${f.status}"`;
      assert.ok(out.includes(tag), subj.sectionId + ' ' + faceName + ' 状态不符');
      if (f.status === 'gap') {
        gapN++;
        assert.equal(f.text, '', subj.sectionId + ' ' + faceName + ' gap 面 text 应为空');
        assert.deepEqual(f.refs, [], subj.sectionId + ' ' + faceName + ' gap 面 refs 应为空');
        assert.ok(out.includes(EP.esc(f.gap)), subj.sectionId + ' ' + faceName + ' 缺口说明未显示');
      } else if (f.status === 'filled') {
        filledN++;
        assert.ok(f.text && f.text.length > 0, subj.sectionId + ' ' + faceName + ' 空文本');
        assert.ok(out.includes(EP.esc(f.text)), subj.sectionId + ' ' + faceName + ' 文本未按源渲染');
        for (const r of f.refs || []) assert.ok(out.includes(EP.esc(r)), subj.sectionId + ' ' + faceName + ' ref 缺失 ' + r);
      } else {
        throw new Error(subj.sectionId + ' ' + faceName + ' 非法 status=' + f.status);
      }
    }
  }
  assert.equal(filledN, 52, 'filled 面数');
  assert.equal(gapN, 2, 'gap 面数');
});
check('WL-3-4 两面 gap（处理路径 / 核心判断依据）以缺口徽标显示，不编造答案', () => {
  const out = mainSb.ExamProto.renderPage(mainSb.__EXAM_DATA__, { today: TODAY, cardSection: 'WL-3-4' });
  const gapTags = out.match(/data-status="gap"/g) || [];
  assert.equal(gapTags.length, 2, 'gap 面数');
  assert.ok(out.includes('data-face="处理路径" data-status="gap"'));
  assert.ok(out.includes('data-face="核心判断依据" data-status="gap"'));
  assert.ok(out.includes('缺口 · 无据不填'));
  assert.ok(out.includes('status: gap；text 为空，refs 为空'));
  assert.ok(out.includes('text 为空') && out.includes('refs：[]'));
});
check('首棒样板 QJ-SX-FX-031-37 九面如实标“样板”，不补造 evidenceLevel', () => {
  const out = mainSb.ExamProto.renderPage(mainSb.__EXAM_DATA__, { today: TODAY, cardFirstSample: true });
  assert.equal((out.match(/data-status="legacy"/g) || []).length, 9);
  assert.equal((out.match(/data-evidence="样板"/g) || []).length, 9);
  for (const name of Object.keys(firstSample.faces)) {
    assert.ok(out.includes(mainSb.ExamProto.esc(firstSample.faces[name].text)), '首棒样板面文本缺失 ' + name);
  }
  assert.ok(out.includes('无 status / evidenceLevel'));
});
check('倒计时读 P-208 单一源：2026-12-29 → 2027-01-25 = 27 天；无考试日显示“未设考试日”', () => {
  assert.equal(mainSb.ExamProto.daysBetween('2026-12-29', '2027-01-25'), 27);
  assert.ok(pageHtml.includes('class="cd-num">27<'), '未显示 27 天');
  assert.ok(pageHtml.includes('2027-01-25'));
  assert.ok(pageHtml.includes('估算') && !pageHtml.includes('估算（估算）'), '状态文案重复');
  assert.ok(!pageHtml.includes('高一上期末（高一上期末）'), '阶段文案重复');
  assert.ok(pageHtml.includes('估算区间：2027-01-19 — 2027-01-29'));
  const v1 = norm(mainSb.__EXAM_DATA__);
  v1.stagePack = { name: '高一上期末', phase: '高一上期末', window: { start: '2026-12-20', end: '2027-01-25', examDate: '2027-01-25' }, budget: { defaultMin: 25, minViableMin: 5 }, scope: { sections: { 'SX-4-4': { core: [], safe: [] } } } };
  const outV1 = mainSb.ExamProto.renderPage(v1, { today: TODAY });
  assert.ok(outV1.includes('class="cd-num">27<') && outV1.includes('2027-01-25'), 'v1 window.examDate 未适配');
  assert.ok(outV1.includes('每日容量：25 分钟') && outV1.includes('待 P-208 补'), 'v1 defaultMin / 空 core 未适配');
  const d0 = norm(mainSb.__EXAM_DATA__);
  d0.stagePack.examDate = {};
  assert.ok(mainSb.ExamProto.renderPage(d0, { today: TODAY }).includes('未设考试日'));
  const d = norm(mainSb.__EXAM_DATA__);
  delete d.stagePack.examDate;
  const out = mainSb.ExamProto.renderPage(d, { today: TODAY });
  assert.ok(out.includes('未设考试日'), '缺日期未显示空态');
});
check('今日一件事读 P-201：默认第 1 条，换一个到第 2 条，先不做有退路', () => {
  assert.ok(pageHtml.includes('读课本 4.4 + 例题'));
  const out2 = mainSb.ExamProto.renderPage(mainSb.__EXAM_DATA__, { today: TODAY, nextIndex: 1 });
  assert.ok(out2.includes('遮答案重做例题'));
  assert.ok(out2.includes('第 2 / 2 条'));
  const out3 = mainSb.ExamProto.renderPage(mainSb.__EXAM_DATA__, { today: TODAY, nextDismissed: true });
  assert.ok(out3.includes('先不做：已收起今日推荐') && out3.includes('恢复推荐') && out3.includes('六科同构作战图选章'));
  assert.ok(pageHtml.includes('data-action="start-next"') && pageHtml.includes('data-action="next-cycle"') && pageHtml.includes('data-action="dismiss-next"'));
  const d = norm(mainSb.__EXAM_DATA__);
  d.todayPlan.items = [];
  const outEmpty = mainSb.ExamProto.renderPage(d, { today: TODAY });
  assert.ok(outEmpty.includes('无到期任务（空态）') && outEmpty.includes('data-action="goto-map"'));
});
check('练习入口：仅列真实题量，无 active 题显示缺题缺口且按钮禁用', () => {
  assert.ok(pageHtml.includes('data-action="draw-paper" data-section="SX-4-4"'));
  assert.ok(pageHtml.includes('缺题：active 0 条，needs-repair 7 条'));
  assert.ok(pageHtml.includes('question-map 0 条（题—节未挂接）'));
  const rows = pageHtml.split('<tr data-paper-row="1"').slice(1);
  assert.equal(rows.length, 6);
});
check('诊断矩阵：三矩阵折叠；能力空态不编造；错因只列节级 errors；缺题矩阵 19 条缺口、可按科目筛', () => {
  assert.equal((pageHtml.match(/data-diag="(ability|error|gap)"/g) || []).length, 3);
  assert.ok(pageHtml.includes('能力维度证据未接入') && pageHtml.includes('不编造'));
  assert.ok(pageHtml.includes('节级易错条目（非作答错因）') && pageHtml.includes('P-204 dueQueue 正式契约') && pageHtml.includes('ls-quick error'));
  assert.ok(pageHtml.includes('共 19 条缺口 · 九面有据 52 面 / 缺口 2 面'));
  assert.ok(pageHtml.includes('已含现役 v1 defaultMin / window.examDate 只读适配'));
  assert.equal((pageHtml.match(/data-gap-id="/g) || []).length, six.subjects.reduce((a, s) => a + s.gaps.length, 0));
  const wl = mainSb.ExamProto.renderPage(mainSb.__EXAM_DATA__, { today: TODAY, diagSubject: 'WL-3-4' });
  assert.equal((wl.match(/data-gap-id="/g) || []).length, 3, 'WL 筛选后缺口明细应为 3 条');
  assert.equal((wl.match(/data-diag-row="gap"/g) || []).length, 1);
  assert.ok(wl.includes('data-action="diag-filter"'));
});
check('故障空态：缺科数据时该科显示空态，其他科不塌', () => {
  const d = norm(mainSb.__EXAM_DATA__);
  d.six.subjects = d.six.subjects.slice(0, 5);
  const out = mainSb.ExamProto.renderPage(d, { today: TODAY });
  assert.equal((out.match(/data-subject-card="1"/g) || []).length, 5);
  assert.ok(!out.includes('data-fallback='));
});
check('单科 null 空态：某科为 null 时该科显示空态卡、其余五科正常', () => {
  const d = norm(mainSb.__EXAM_DATA__);
  d.six.subjects[2] = null;
  const out = mainSb.ExamProto.renderPage(d, { today: TODAY });
  assert.equal((out.match(/data-subject-card="1"/g) || []).length, 5, '其余五科卡应在');
  assert.ok(out.includes('exam-subject-empty') || out.includes('data-empty-subject'), '缺单科空态卡');
  assert.ok(out.includes('WL-3-4') && out.includes('HX-1-2'), '其余科数据丢失');
});
check('拿掉不塌·抛错路径：map.subject.render 抛错时输出 data-fallback 占位、其余不塌', () => {
  const sb = evalBundle({ meta: metaFromContract() });
  sb.ExamProto.get('exam.map.subject').render = function () { throw new Error('模拟渲染抛错'); };
  const out = sb.ExamProto.renderPage(sb.__EXAM_DATA__ || { six, stagePack, todayPlan, firstSample }, { today: TODAY });
  assert.ok(out.includes('data-fallback="exam.map.subject"'), '抛错未转占位');
  assert.ok(out.includes('data-module="exam.shell"') && out.includes('data-band="hero"') && out.includes('data-band="diagnose"'));
  assert.ok(out.includes('SX-4-4'), '其余数据丢失');
});
check('build-preview --out 禁止逃出 prototype/ 目录', () => {
  const r = spawnSync(process.execPath, [J(PROTO, 'build-preview.mjs'), '--out=../escape-test.html'], { encoding: 'utf8' });
  assert.equal(r.status, 2, '未拒绝越界输出');
  assert.ok((r.stderr || '').includes('prototype/'), '未给出拒绝原因');
  assert.ok(!fs.existsSync(J(PROTO, '..', 'escape-test.html')), '越界文件被写出');
});

console.log('== 6. 交互引导与拿掉不塌（12 模块逐个缺失 + DROP-SIM 构建产物） ==');
check('boot.js 在最小 DOM 桩下可执行并渲染：换一个 / 按科目筛 委托生效', () => {
  const html = read(htmlIndex);
  const sb = makeSandbox();
  const rootEl = { innerHTML: '', listeners: {}, addEventListener(t, fn) { this.listeners[t] = fn; } };
  const toastEl = { textContent: '', hidden: true };
  sb.document = {
    getElementById(id) { if (id === 'exam-root') return rootEl; if (id === 'exam-toast') return toastEl; return null; },
    querySelector() { return null; }
  };
  for (const s of [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1])) vm.runInContext(s, sb);
  assert.ok(rootEl.innerHTML.length > 20000, 'boot 未渲染页面');
  assert.equal(typeof rootEl.listeners.click, 'function');
  assert.equal(typeof rootEl.listeners.change, 'function');
  const clickEv = { target: { closest() { return { getAttribute(k) { return k === 'data-action' ? 'next-cycle' : ''; } }; } } };
  rootEl.listeners.click(clickEv);
  assert.ok(rootEl.innerHTML.includes('遮答案重做例题'), '“换一个”未生效');
  assert.ok(rootEl.innerHTML.includes('第 2 / 2 条'));
  const changeEv = { target: { closest() { return { value: 'WL-3-4' }; } } };
  rootEl.listeners.change(changeEv);
  assert.ok(rootEl.innerHTML.includes('当前筛选：WL-3-4'), '按科目筛未生效');
  assert.equal((rootEl.innerHTML.match(/data-gap-id="/g) || []).length, 3);
  assert.ok(rootEl.innerHTML.includes('data-gap-id="WL-3-4-G01"') && rootEl.innerHTML.includes('data-diag-row="gap" data-subj="WL-3-4"'));
});
const expectations = {
  'exam.shell': (out) => { assert.ok(out.includes('id="missing"') && out.includes('data-fallback="exam.shell"')); },
  'exam.hero': (out) => { assert.ok(out.includes('data-band="hero"') && out.includes('data-band="map"') && out.includes('data-band="diagnose"')); },
  'exam.map': (out) => { assert.ok(out.includes('data-band="hero"') && out.includes('data-band="diagnose"')); },
  'exam.paper': (out) => { assert.ok(out.includes('data-band="diagnose"') && out.includes('data-band="card"')); },
  'exam.card': (out) => { assert.ok(out.includes('data-band="paper"') && out.includes('data-band="diagnose"')); },
  'exam.diagnose': (out) => { assert.ok(out.includes('data-band="hero"') && out.includes('data-band="card"')); },
  'exam.hero.countdown': (out) => { assert.ok(out.includes('data-module="exam.hero.next"') && out.includes('读课本 4.4')); },
  'exam.hero.next': (out) => { assert.ok(out.includes('data-module="exam.hero.countdown"') && out.includes('class="cd-num">27<')); },
  'exam.map.subject': (out) => { assert.ok(out.includes('data-band="hero"') && out.includes('data-band="diagnose"')); },
  'exam.map.tree': (out) => { assert.equal((out.match(/data-subject-card="1"/g) || []).length, 6); },
  'exam.card.nine': (out) => { assert.ok(out.includes('card-source') && out.includes('sourceRefs')); },
  'exam.entry': (out) => { assert.ok(out.includes('data-band="hero"') && out.includes('data-band="map"')); }
};
const dropReports = [];
for (const id of ids) {
  check('拿掉 ' + id + ' → fallback 占位、其余块不塌', () => {
    const sb = evalBundle({ meta: metaFromContract([id]), dropped: [id] });
    assert.ok(!sb.ExamProto.has(id), id + ' 不应注册');
    let out;
    try {
      out = sb.ExamProto.renderPage(sb.__EXAM_DATA__ || { six, stagePack, todayPlan, firstSample }, { today: TODAY });
    } catch (e) {
      throw new Error('渲染抛错：' + e.message);
    }
    assert.ok(out && out.length > (id === 'exam.shell' ? 100 : 4000), '输出过短 ' + (out || '').length);
    assert.ok(!/\[object Object\]/.test(out), '出现 [object Object]');
    assert.ok(out.includes(`data-fallback="${id}"`), '缺 fallback 占位');
    assert.ok(out.includes('失败态：'), 'fallback 未带失败态');
    if (id === 'exam.shell') {
      assert.ok(out.includes('#missing') && (out.includes('#progress') || out.includes('学情·周报')), '整页回退缺少返回入口');
    } else {
      assert.ok(out.includes('SX-4-4'), '其余真实数据丢失');
      assert.ok(out.includes('data-module="exam.shell"'), 'shell 丢失');
      for (const b of ['hero', 'map', 'card', 'paper', 'diagnose']) assert.ok(out.includes(`data-band="${b}"`), 'band 丢失 ' + b);
      assert.equal((out.match(/data-module="exam\.shell"/g) || []).length, 1);
    }
    expectations[id](out);
    dropReports.push({ id, length: out.length, fallback: (out.match(/data-fallback=/g) || []).length });
  });
}
const dropFiles = ['exam.card.nine', 'exam.map.subject', 'exam.hero.next'];
for (const id of dropFiles) {
  const f = J(PROTO, 'drop-sim', 'index-drop-' + id + '.html');
  check('DROP-SIM 构建产物 ' + path.basename(f) + ' 可渲染且带占位', () => {
    assert.ok(fs.existsSync(f), '缺 DROP-SIM 产物（先跑 build-preview.mjs --drop=' + id + '）');
    const html = read(f);
    assert.ok(html.includes(`data-dropped="${id}"`));
    const { sb } = loadHtmlSandbox(f);
    const out = sb.ExamProto.renderPage(sb.__EXAM_DATA__, { today: TODAY });
    assert.ok(out.includes(`data-fallback="${id}"`), '未出现 fallback');
    assert.ok(!sb.ExamProto.has(id), '被 drop 模块仍被注册');
    assert.ok(out.includes('data-module="exam.shell"'));
    for (const b of ['hero', 'map', 'card', 'paper', 'diagnose']) assert.ok(out.includes(`data-band="${b}"`));
    if (id === 'exam.card.nine') assert.ok(out.includes('card-source'), 'card 来源壳应仍在');
    if (id === 'exam.map.subject') assert.ok(out.includes('data-module="exam.hero.next"'));
    if (id === 'exam.hero.next') assert.ok(out.includes('data-module="exam.hero.countdown"'));
  });
}

console.log('== 7. 禁区未改（哈希基线比对） ==');
const baseline = readJSON(J(PROTO, 'guard-baseline.json'));
function snapshotRoot(absRoot) {
  const st = fs.statSync(absRoot);
  const files = [];
  if (st.isFile()) files.push('');
  else (function walk(p) {
    for (const e of fs.readdirSync(p, { withFileTypes: true })) {
      const fp = path.join(p, e.name);
      if (e.isFile()) files.push(path.relative(absRoot, fp).replace(/\\/g, '/'));
      else if (e.isDirectory()) walk(fp);
    }
  })(absRoot);
  files.sort();
  const perFile = {};
  for (const f of files) {
    const b = fs.readFileSync(f ? path.join(absRoot, f) : absRoot);
    perFile[f || '.'] = crypto.createHash('sha1').update(b).digest('hex').slice(0, 16);
  }
  return { files: files.length, perFile };
}
function diffPerFile(nowMap, baseMap) {
  const added = Object.keys(nowMap).filter((k) => !(k in baseMap));
  const removed = Object.keys(baseMap).filter((k) => !(k in nowMap));
  const changed = Object.keys(baseMap).filter((k) => (k in nowMap) && nowMap[k] !== baseMap[k]);
  return { added, removed, changed };
}
check('禁区基线为 v4（含 v0/v2/v3 留痕）：P-209 既有文件哈希一致；法/项目总表自 v4 零改动；应用/content 并行线写入仅观测不误判', () => {
  assert.equal(baseline.schema, 'p209-guard-baseline/v4');
  assert.ok(baseline.superseded && baseline.superseded.v0 && baseline.superseded.v0.note.includes('lab-modules.json'), '缺 v0 并发修改留痕');
  assert.ok(baseline.superseded.v2 && baseline.superseded.v2.driftSinceV2 && baseline.superseded.v2.driftSinceV2['应用'].changed.length > 0, '缺 v2 期间并发写入留痕');
  assert.equal(baseline.superseded.v2.driftSinceV2['content'].changed.length, 0);
  assert.equal(baseline.superseded.v2.driftSinceV2['法'].changed.length, 0);
  assert.ok(baseline.superseded.v3 && baseline.superseded.v3.driftSinceV3 && baseline.superseded.v3.driftSinceV3.content.added === 9, '缺 v3 期间 P-206 content 9 文件落盘留痕');
  assert.equal(baseline.superseded.v3.driftSinceV3['法'].changed, 0);
  assert.ok(fs.existsSync(J(PROTO, 'guard-baseline.v3.json')), '缺 v3 快照备查');
  const bad = [];
  for (const r of ['法', '盘点/项目体系/项目总表.json']) {
    const now = snapshotRoot(path.join(WB, r));
    const base = baseline.roots[r].perFile;
    const d = diffPerFile(now.perFile, base);
    if (d.added.length || d.removed.length || d.changed.length) bad.push(r + ' 新增[' + d.added.slice(0, 5).join(',') + '] 删除[' + d.removed.slice(0, 5).join(',') + '] 变更[' + d.changed.slice(0, 5).join(',') + ']');
  }
  const notes = [];
  for (const r of ['应用', 'content']) {
    const now = snapshotRoot(path.join(WB, r));
    const d = diffPerFile(now.perFile, baseline.roots[r].perFile);
    if (d.added.length || d.removed.length || d.changed.length) {
      notes.push(r + ' +' + d.added.length + ' -' + d.removed.length + ' ~' + d.changed.length + '（并行线/主对话正式落盘，非 P-209 写入）');
    }
  }
  assert.equal(bad.length, 0, bad.join(' | '));
  if (notes.length) console.log('  INFO 应用/content 自 v4 观测：' + notes.join(' | '));
});
check('既有 P-209 回执文件逐文件哈希一致；回执目录只多出 handoff-to-p300/、prototype/、subagents/、skills/、开源借鉴/、第三至第二十九棒白名单文件', () => {
  const base = baseline.p209Existing;
  const dir = J(__dirname);
  const allowedNewFiles = [
    '20261229-P209第三棒-应用层竖切草案.md', 'check-p209-prototype.mjs',
    '20261229-P209第四棒-契约v2架构闸门适配草案.md', 'exam-modules-contract.v2-gate.draft.json',
    'build-v2-gate-draft.mjs', 'check-p209-v2-gate.mjs',
    '20261229-P209第五棒-给P300合入交接清单.md',
    '20261229-P209第六棒-六科作战台与考法825联动样板.md',
    '20261229-P209第七棒-考法讲透层825全量.md',
    '20261229-P209第八棒-老师开讲口述稿与抽认自测.md',
'20261229-P209第九棒-直击本质v3.1-知识坐标与名师本质句.md',
'20261229-P209第十棒-直击本质v3.2-原卡本义全量封面.md',
'20261229-P209第十一棒-直击本质v3.3-语文英语名师本质句整科全覆盖.md',
'20261229-P209第十二棒-直击本质v3.4-原卡本义完整边界与物理生物名师句扩容.md',
'20261229-P209第十三棒-直击本质v3.5-必掌握572全覆盖与名师句663.md',
    '20261229-P209第十四棒-直击本质v3.6-名师本质句825全库覆盖.md',
    '20261229-P209第十五棒-质量深化v3.7-名师句质量体检与层级筛选.md',
    '20261229-P209第十六棒-质量审校v3.8-事实层审校清单44条与口述稿分层收束.md',
    '20261229-P209第十七棒-分层自测v3.9-三层达标线rubric门禁与事实审校扩面64条.md',
    '20261229-P209第十八棒-错因沉淀v4.0-自测卡点rubric条目沉淀与事实审校扩面84条.md',
    '20261229-P209第十九棒-错因训练v4.1-卡点筛选只练卡点连讲与事实审校扩面104条.md',
    '20261229-P209第二十棒-今日先清v4.2-按序连讲连讲进度与事实审校扩面124条.md',
    '20261229-P209第二十一棒-连讲续接v4.3-今日先清双模式按科各1条跨刷新续接与事实审校扩面144条.md',
    '20261229-P209第二十二棒-补位续接v4.4-清空自动补位双会话独立续接与事实审校扩面164条.md',
    '20261229-P209第二十三棒-战报备份v4.5-今日已清流水学习档案备份恢复与事实审校扩面184条.md',
    '20261230-P209第二十四棒-周战报按科卡点v4.6-近7天柱状战报复制小结卡点按科筛选与事实审校扩面204条.md',
    '20261230-P209第二十五棒-单科清卡点柱看日v4.7-点柱看当天明细单科两步确认清卡与事实审校扩面224条.md',
    '20261230-P209第二十六棒-全部清卡键控看日v4.8-清空全部卡点键盘切天Markdown小结与事实审校扩面244条.md',
    '20261230-P209第二十七棒-分区作战台数据互联与开源消化v4.9-五区信息分布板块联动间隔回炉与开源借鉴清单.md',
    '20261230-P209第二十八棒-回炉闭环三档评分板块全景状态记忆v5.0-到期通过实时刷新磕绊次日复练薄弱板块全景筛选记忆与迭代工作流Skill.md',
    '20261230-P209第二十九棒-回炉流水板块按科备份带筛选v5.1-已清达标次数未来7天预告磕绊次日到期薄弱板块按科过滤筛选随备份迁移.md'
  ];
  const nowTop = fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile() && !allowedNewFiles.includes(e.name)).map((e) => e.name).sort();
  assert.deepEqual(nowTop, base.names, '既有文件列表变化');
  const unexpected = fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile() && !allowedNewFiles.includes(e.name) && !base.names.includes(e.name)).map((e) => e.name);
  assert.deepEqual(unexpected, [], '出现未允许的新回执文件');
  for (const f of base.names) {
    const s = crypto.createHash('sha1').update(fs.readFileSync(J(dir, f))).digest('hex').slice(0, 16);
    assert.equal(s, base.perFile[f], f + ' 内容被改');
  }
  const dirs = fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
  assert.deepEqual(dirs, ['handoff-to-p300', 'prototype', 'skills', 'subagents', '开源借鉴'], '回执目录下子目录仅为 handoff-to-p300/、prototype/、skills/、subagents/ 与 开源借鉴/');
});

console.log('\n== 拿掉模拟摘要 ==');
for (const r of dropReports) console.log('  drop ' + r.id.padEnd(20) + ' 渲染长度=' + r.length + ' fallback×' + r.fallback);

if (failures.length) {
  console.log('\ncheck-p209-prototype: FAIL（通过 ' + passed + '，失败 ' + failures.length + '）');
  for (const f of failures) console.log('  - ' + f);
  process.exit(1);
}
console.log('\ncheck-p209-prototype: PASS（' + passed + ' 项；模块=12 六科卡=6 九面=54 缺口面=2 gap条目=' + six.subjects.reduce((a, s) => a + s.gaps.length, 0) + '）');
process.exit(0);