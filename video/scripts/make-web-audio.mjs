// 소음 체험용 반복 소리: 지하철, 카페, 거리 소음과 배경음악. mp3를 base64로 묶어 파일을 바로 열어도 재생된다.
import {writeFileSync, readFileSync, rmSync, mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const SR = 44100, TAU = Math.PI * 2, L = 8, PADS = 0.2;
let seed = 21;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const hz = (m) => 440 * 2 ** ((m - 69) / 12), lim = (v) => Math.min(1, Math.max(0, v));
const n = L * SR;
const make = () => { const b = [new Float64Array(n), new Float64Array(n)];
  // 끝을 넘은 소리는 처음으로 돌아가 이어 붙인 자국이 없다
  const put = (s, len, pan, fn) => { const s0 = Math.floor(s * SR), gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4);
    for (let i = 0; i < len * SR; i++) { const v = fn(i / SR), k = (s0 + i) % n; b[0][k] += v * gl; b[1][k] += v * gr; } };
  return {b, put}; };
const roar = (put, low, mid, high, g) => { for (const pan of [-0.8, 0.8]) { let a = 0, b = 0, c = 0; const X = 1;
  put(0, L + X, pan, (t) => { const r = rnd(); a += 0.012 * (r - a); b += 0.12 * (r - b); c += 0.35 * (r - c); const w = t < X ? Math.sqrt(t / X) : t > L ? Math.sqrt(Math.max(0, 1 - (t - L) / X)) : 1; return (a * low + (b - a) * mid + (c - b) * high) * g * w; }); } };
const clank = (put, s, f, g, p, d) => put(s, 0.2, p, (t) => g * (Math.sin(TAU * f * t) + 0.6 * Math.sin(TAU * f * 1.51 * t) + 0.5 * rnd() * Math.exp(-t * 60)) * Math.exp(-t * d));
const horn = (put, s, l, f, p, g) => put(s, l, p, (t) => g * Math.tanh(2.5 * (Math.sin(TAU * f * t) + Math.sin(TAU * f * 1.26 * t))) * lim(t / 0.02) * lim((l - t) / 0.05));
const save = (name, {b}, level) => {
  let peak = 0; for (const c of b) for (const v of c) peak = Math.max(peak, Math.abs(v));
  const total = Math.round((L + PADS * 2) * SR), off = Math.round(PADS * SR), pcm = Buffer.alloc(44 + total * 4);
  pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + total * 4, 4); pcm.write('WAVEfmt ', 8); pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(2, 22);
  pcm.writeUInt32LE(SR, 24); pcm.writeUInt32LE(SR * 4, 28); pcm.writeUInt16LE(4, 32); pcm.writeUInt16LE(16, 34); pcm.write('data', 36); pcm.writeUInt32LE(total * 4, 40);
  for (let i = 0; i < total; i++) for (const c of [0, 1]) pcm.writeInt16LE(Math.round((b[c][(i - off + n) % n] / peak) * level * 32767), 44 + i * 4 + c * 2);
  writeFileSync(`.tmp-audio/${name}.wav`, pcm); execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `.tmp-audio/${name}.wav`, '-b:a', '96k', `.tmp-audio/${name}.mp3`]);
  return readFileSync(`.tmp-audio/${name}.mp3`).toString('base64');
};
mkdirSync('.tmp-audio', {recursive: true});
const out = {};
{ const m = make(); roar(m.put, 5, 0.35, 0.1, 1); for (let t = 0.1; t < L; t += 1) for (const d of [0, 0.13]) clank(m.put, t + d, 205, 0.2, 0, 26);
  m.put(2.5, 2.2, 0.4, (t) => 0.02 * Math.sin(Math.PI * t / 2.2) * Math.sin(TAU * (2100 * t + 80 * Math.sin(4 * t)))); out.subway = save('subway', m, 0.8); }
{ const m = make(); roar(m.put, 1, 0.5, 0.3, 0.25);
  for (let k = 0; k < 14; k++) { const f0 = 110 + 130 * Math.abs(rnd()), sp = Math.round((3 + 2.5 * Math.abs(rnd())) * L) / L, ph = rnd() * 6; let q = 0, lp = 0;
    m.put(Math.abs(rnd()) * L, L, rnd() * 0.9, (t) => { q += TAU * f0 * (1 + 0.09 * Math.sin(TAU * t * 0.875 + ph)) / SR; const fm = 500 + 350 * Math.sin(TAU * sp * 0.6 * t + ph); let v = 0; for (let h = 1; h <= 9; h++) v += Math.sin(q * h) * Math.exp(-(((h * f0 - fm) / 330) ** 2)); lp += 0.5 * (v - lp); return lp * 0.06 * Math.max(0, Math.sin(TAU * sp * t + ph)) ** 0.7 * lim(t / 0.1) * lim((L - t) / 0.1); }); }
  for (let i = 0; i < 9; i++) clank(m.put, Math.abs(rnd()) * L, 2600 + 900 * Math.abs(rnd()), 0.1, rnd() * 0.8, 22); out.cafe = save('cafe', m, 0.75); }
{ const m = make(); roar(m.put, 3.2, 0.55, 0.22, 1); [[0.6, 0.35, 392, -0.6], [1.05, 0.6, 392, -0.6], [3.9, 0.4, 466, 0.7], [6.1, 0.7, 370, 0.1]].forEach(([s, l, f, p]) => horn(m.put, s, l, f, p, 0.09));
  [[0, 95, 0.5], [2.8, 80, -0.5], [5.2, 105, 0.3]].forEach(([s, f, p]) => m.put(s, 2.6, p, (t) => 0.13 * Math.sin(Math.PI * t / 2.6) ** 2 * Math.tanh(3 * Math.sin(TAU * (f * t - 7 * t * t))))); out.street = save('street', m, 0.8); }
{ const m = make(); const C = [[38, [50, 57, 62, 66, 69]], [35, [47, 54, 62, 66, 73]], [43, [43, 55, 62, 66, 71]], [45, [45, 57, 61, 64, 69]]];
  C.forEach(([bass, c], k) => { const s = k * 2; c.forEach((x, i) => [-1, 1].forEach((e) => m.put(s, 2.7, e * 0.7, (t) => { let v = 0; for (let h = 1; h <= 5; h++) v += Math.sin(TAU * hz(x) * (1 + e * 0.0016) * h * t + h * i) / h ** 2; return v * 0.034 * lim(t / 0.25) * lim((2.7 - t) / 0.7); })));
    m.put(s, 2, 0, (t) => 0.13 * Math.sin(TAU * hz(bass) * t) * lim(t / 0.02) * lim((2 - t) / 0.12));
    const up = [c[2] + 12, c[3] + 12, c[4] + 12, c[2] + 24, c[4] + 12, c[3] + 12]; for (let i = 0; i < 8; i++) m.put(s + i * 0.25, 1.1, i % 2 ? 0.45 : -0.45, (t) => 0.09 * lim(t / 0.003) * Math.exp(-t * 6) * (Math.sin(TAU * hz(up[i % 6]) * t) + 0.3 * Math.sin(TAU * hz(up[i % 6]) * 2 * t))); }); out.music = save('music', m, 0.6); }
writeFileSync('../web/audio.js', `// scripts/make-web-audio.mjs로 만든 파일. 직접 고치지 않는다.\nwindow.HELLO_AUDIO = ${JSON.stringify({loop: L, pad: PADS, ...out})};\n`);
rmSync('.tmp-audio', {recursive: true});
