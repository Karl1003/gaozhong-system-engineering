'use strict';
const fs = require('fs');
const path = require('path');
const outDir = path.join(__dirname, 'assets', 'sounds');
const SR = 22050;
let seed = 20261231;
function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
function writeWav(name, samples) {
  const n = samples.length;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const x = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(x * 32767), 44 + i * 2);
  }
  fs.writeFileSync(path.join(outDir, name + '.wav'), buf);
  return +(n / SR).toFixed(2);
}
function normalize(arr, peak) {
  let m = 0; for (const v of arr) if (Math.abs(v) > m) m = Math.abs(v);
  if (m < 1e-6) return arr;
  return arr.map(v => v * peak / m);
}
function lowpass(arr, a) { let y = 0; return arr.map(v => (y += a * (v - y))); }
function highpass(arr, a) { const lp = lowpass(arr, a); return arr.map((v, i) => v - lp[i]); }
const meta = {};

// 1. bubbles: sparse then denser glugs
{
  const dur = 2.6, n = Math.floor(dur * SR), a = new Float64Array(n);
  for (let i = 0; i < n; i++) a[i] = (rnd() - 0.5) * 0.012;
  for (let k = 0; k < 46; k++) {
    const u = Math.pow(rnd(), 0.7);
    const t0 = 0.08 + (1 - u) * 2.3;
    const f0 = 260 + rnd() * 360, len = 0.045 + rnd() * 0.05;
    const amp = 0.18 + rnd() * 0.34;
    const s = Math.floor(t0 * SR), m = Math.floor(len * SR);
    for (let i = 0; i < m && s + i < n; i++) {
      const tt = i / SR, env = Math.exp(-tt / (len * 0.28)) * (1 - Math.exp(-tt / 0.002));
      const f = f0 * (1 + 0.55 * tt / len);
      a[s + i] += amp * env * Math.sin(2 * Math.PI * f * tt);
    }
  }
  const sm = lowpass(a, 0.35);
  meta['snd-bubbles'] = writeWav('bubbles', normalize(sm, 0.72));
}
// 2. glass clink
{
  const dur = 0.36, n = Math.floor(dur * SR), a = new Float64Array(n);
  const partials = [[2140, 0.9, 0.085], [3310, 0.55, 0.06], [4820, 0.42, 0.045], [6140, 0.3, 0.035], [7900, 0.2, 0.025]];
  for (const p of partials) for (let i = 0; i < n; i++) { const t = i / SR; a[i] += p[1] * Math.exp(-t / p[2]) * Math.sin(2 * Math.PI * p[0] * t); }
  for (let i = 0; i < 260; i++) a[i] += (rnd() - 0.5) * 0.5 * Math.exp(-i / 60);
  meta['snd-glass-clink'] = writeWav('glass-clink', normalize(a, 0.8));
}
// 3. pour with end drips
{
  const dur = 2.4, n = Math.floor(dur * SR), a = new Float64Array(n);
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, env = Math.pow(Math.sin(Math.PI * Math.min(1, t / dur)), 0.55) * (0.2 + 0.8 * Math.min(1, t / 0.3));
    const cut = 0.1 + 0.22 * (t / dur);
    lp += cut * ((rnd() - 0.5) - lp);
    a[i] = lp * env * 1.6 + 0.03 * env * Math.sin(2 * Math.PI * (420 + 260 * t) * t);
  }
  for (let k = 0; k < 4; k++) {
    const s = Math.floor((2.08 + k * 0.075) * SR), f0 = 1250 - k * 120;
    for (let i = 0; i < SR * 0.07 && s + i < n; i++) { const t = i / SR; a[s + i] += 0.34 * Math.exp(-t / 0.018) * Math.sin(2 * Math.PI * f0 * (1 - 2.4 * t) * t); }
  }
  meta['snd-pour'] = writeWav('pour', normalize(a, 0.62));
}
// 4. stopwatch click
{
  const dur = 0.22, n = Math.floor(dur * SR), a = new Float64Array(n);
  for (const t0 of [0.008, 0.088]) {
    const s = Math.floor(t0 * SR);
    for (let i = 0; i < SR * 0.06 && s + i < n; i++) {
      const t = i / SR;
      a[s + i] += Math.exp(-t / 0.004) * Math.sin(2 * Math.PI * 2100 * t) * 0.9 + (rnd() - 0.5) * Math.exp(-t / 0.0025) * 0.7;
    }
  }
  const sm = lowpass(a, 0.55);
  meta['snd-stopwatch'] = writeWav('stopwatch', normalize(sm, 0.85));
}
// 5. hood hum (seamless-ish loop)
{
  const dur = 3.0, n = Math.floor(dur * SR), a = new Float64Array(n);
  let lp = 0, lp2 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const w = rnd() - 0.5;
    lp += 0.02 * w; lp2 += 0.006 * (w - lp2);
    const fade = Math.min(1, t / 0.15) * Math.min(1, (dur - t) / 0.15);
    a[i] = fade * (0.5 * lp2 * 12 + 0.12 * Math.sin(2 * Math.PI * 58 * t) + 0.05 * Math.sin(2 * Math.PI * 116 * t));
  }
  meta['snd-hood'] = writeWav('hood-hum', normalize(a, 0.34));
}
// 6. flame flicker
{
  const dur = 1.8, n = Math.floor(dur * SR), a = new Float64Array(n);
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, fade = Math.min(1, t / 0.1) * Math.min(1, (dur - t) / 0.25);
    const w = rnd() - 0.5; lp += 0.06 * w;
    const flick = 0.75 + 0.25 * Math.sin(2 * Math.PI * (2.3 + 1.1 * Math.sin(1.7 * t)) * t);
    const ign = t < 0.12 ? 0.6 * Math.exp(-t / 0.03) * Math.sin(2 * Math.PI * 180 * t) : 0;
    a[i] = fade * (lp * 1.3 * flick + 0.035 * Math.sin(2 * Math.PI * 72 * t) + ign);
  }
  meta['snd-flame'] = writeWav('flame-flicker', normalize(a, 0.48));
}
// 7. swirl liquid slosh
{
  const dur = 1.3, n = Math.floor(dur * SR), a = new Float64Array(n);
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, fade = Math.min(1, t / 0.08) * Math.min(1, (dur - t) / 0.16);
    const w = rnd() - 0.5; lp += 0.15 * w;
    const slosh = Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * 3.2 * t - 0.6), 2);
    a[i] = fade * (lp * (0.4 + 0.9 * slosh) + 0.07 * Math.sin(2 * Math.PI * (330 + 130 * Math.sin(2 * Math.PI * 3.2 * t)) * t));
  }
  meta['snd-swirl'] = writeWav('swirl-liquid', normalize(a, 0.5));
}
// 8. single drip
{
  const dur = 0.5, n = Math.floor(dur * SR), a = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const f = 1350 - 620 * Math.min(1, t / 0.045) + 800 * Math.exp(-t / 0.012) * 0.2;
    a[i] = Math.exp(-t / 0.07) * Math.sin(2 * Math.PI * f * t) * 0.8;
    if (t > 0.03) a[i] += 0.06 * Math.exp(-(t - 0.03) / 0.04) * Math.sin(2 * Math.PI * 420 * t);
  }
  meta['snd-drip'] = writeWav('drip', normalize(a, 0.72));
}
console.log(JSON.stringify(meta));
