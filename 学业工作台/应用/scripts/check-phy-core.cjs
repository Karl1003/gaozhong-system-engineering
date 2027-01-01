const fs = require('fs');
const path = require('path');
const assert = require('assert');
const LAB = path.resolve(__dirname, '..', 'zones', 'lab');
let pass = 0;
function test(name, fn) { try { const info = fn(); pass++; console.log('PASS  ' + name + '  · ' + info); } catch (e) { console.error('FAIL  ' + name + '  · ' + e.message); process.exitCode = 1; } }
const read = (f) => fs.readFileSync(path.join(LAB, f), 'utf8');

test('模型页 Ctrl+R 不劫持：lab-app.js 模型 keydown 顶部判修饰键', () => {
  const app = read('lab-app.js');
  const guard = "var tg=e.target&&e.target.tagName?e.target.tagName:''; if(e.ctrlKey||e.metaKey||e.altKey) return;";
  assert.strictEqual(app.split(guard).length - 1, 1, '修饰键守卫应恰好 1 处');
  const at = app.indexOf(guard);
  const r1 = app.indexOf("else if(e.key==='r'||e.key==='R'){ resetView(); e.preventDefault(); return; }");
  const r2 = app.indexOf("else if(e.key==='r'||e.key==='R'){ resetView(); }");
  assert(r1 > at && r2 > at, 'resetView 分支应在守卫之后');
  assert(app.indexOf("document.addEventListener('keydown',function(e){", at - 400) > 0 || app.lastIndexOf("document.addEventListener('keydown',function(e){", at) > 0, '守卫应位于模型 keydown 处理器内');
  const view = app.slice(r1, r1 + 70);
  assert(view.includes('resetView()'), '单独按 r 仍应触发 resetView');
  const lines = app.split(/\r?\n/).length;
  assert(lines <= 2248, 'lab-app.js 行数 ' + lines + ' 不应超过 legacy 棘轮 2248');
  return '守卫 1 处 · resetView 两支仍在 · lab-app.js ' + lines + ' 行（不加行）';
});

test('斜面小车复位回默认 25° / 0.15 / 1.0，并与动态复位分离', () => {
  const src = read('phy-basics.js');
  assert(src.includes('function phyResetAll(){'));
  assert(src.includes('phy.theta=25; phy.mu=0.15; phy.mass=1;'));
  assert(src.includes("if($('#angle')) $('#angle').value='25';"));
  assert(src.includes("if($('#mu')) $('#mu').value='0.15';"));
  assert(src.includes("if($('#mass')) $('#mass').value='1';"));
  assert(src.includes("$('#phyReset').addEventListener('click',phyResetAll);"));
  const resetFn = src.slice(src.indexOf('function phyReset(){'), src.indexOf('function phyResetAll(){'));
  assert(resetFn.includes('phy.t=0') && !resetFn.includes('phy.theta'), 'phyReset 只清运动态，不改参数');
  const toggle = src.slice(src.indexOf('function phyToggle(){'), src.indexOf('function phyReset(){'));
  assert(toggle.includes('if(phy.finished){ phyReset(); return; }'), '完成后「重新开始」用动态复位，保留当前参数');
  const input = src.slice(src.indexOf("['angle','mu','mass'].forEach"), src.indexOf("window.addEventListener('resize'"));
  assert(input.includes('phyReset();') && !input.includes('phyResetAll'), '滑杆输入只做动态复位');
  return 'phyResetAll 恢复 25/0.15/1 并同步 #angle/#mu/#mass · phyToggle 与滑杆仍走 phyReset';
});

test('平抛运动复位回默认 v₀=4 / h=5，动态复位保留当前参数', () => {
  const src = read('phy-projectile.js');
  assert(src.includes('function resetAll(){'));
  const fn = src.slice(src.indexOf('function resetAll(){'), src.indexOf("$('#projV0Input').addEventListener"));
  assert(fn.includes('st.v0=4; st.h=5;'));
  assert(fn.includes("if($('#projV0Input')) $('#projV0Input').value='4';"));
  assert(fn.includes("if($('#projHInput')) $('#projHInput').value='5';"));
  assert(fn.includes('reset();'));
  assert(src.includes("$('#projReset').addEventListener('click',resetAll);"));
  const input = src.slice(src.indexOf("$('#projV0Input').addEventListener"), src.indexOf("$('#projReset').addEventListener"));
  assert(input.includes('reset()') && !input.includes('resetAll'), '滑杆输入只做动态复位');
  const resetFn = src.slice(src.indexOf('function reset(keepInputs){'), src.indexOf('function launch(){'));
  assert(!resetFn.includes('st.v0=') && !resetFn.includes('st.h='), 'reset() 不得覆盖 v₀/h');
  return 'resetAll 恢复 4/5 并同步 #projV0Input/#projHInput · 滑杆与释放仍走 reset()';
});

test('物理页默认控件值与复位目标一致', () => {
  const html = read('物理演示.html');
  assert(html.includes('id="angle" min="5" max="55" value="25"'));
  assert(html.includes('id="mu" min="0" max="0.8" value="0.15"'));
  assert(html.includes('id="mass" min="0.2" max="3" value="1"'));
  assert(html.includes('id="projV0Input" min="1" max="8" step="0.5" value="4"'));
  assert(html.includes('id="projHInput" min="1" max="10" step="0.5" value="5"'));
  return 'angle 25 / mu 0.15 / mass 1 / projV0Input 4 / projHInput 5';
});

test('契约登记 lab-phy-core 与无注释纪律', () => {
  const contract = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'contracts', 'lab-modules.json'), 'utf8').replace(/^\uFEFF/, ''));
  assert.strictEqual(contract.suites['lab-phy-core'], 'scripts/check-phy-core.cjs');
  ['phy-basics.js', 'phy-projectile.js', 'phy-spectrum-view.js'].forEach((f) => {
    const src = read(f);
    assert(src.split(/\r?\n/).length <= 800, f + ' 超 800 行');
    assert(!src.includes('/*') && !src.includes('*/'), f + ' 含块注释');
    assert(!src.includes('!important'), f + ' 含 !important');
  });
  const app = read('lab-app.js');
  assert(!app.includes('!important'));
  return 'suites.lab-phy-core → scripts/check-phy-core.cjs · 三文件 ≤800 行 · 无块注释/!important';
});

console.log('\n' + (process.exitCode ? 'FAIL' : 'ALL PASS') + ' · ' + pass + ' 项');
