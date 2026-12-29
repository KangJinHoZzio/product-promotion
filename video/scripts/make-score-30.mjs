// 30초 소리 합성. 외부 음원 없음. 120BPM, 장면 전환 3 / 5 / 10 / 12 / 14 / 16 / 21 / 25초
import {writeFileSync} from 'node:fs';
const SR = 48000, LEN = 30, N = SR * LEN, TAU = Math.PI * 2;
const bus = () => [new Float64Array(N), new Float64Array(N)];
const music = bus(), fx = bus(), wet = bus();
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const lim = (v) => Math.min(1, Math.max(0, v));
const put = (dst, start, len, pan, send, fn) => {
  const s0 = Math.floor(start * SR), gl = Math.cos(((pan + 1) * Math.PI) / 4), gr = Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = 0; i < len * SR && s0 + i < N; i++) {
    const v = fn(i / SR);
    dst[0][s0 + i] += v * gl; dst[1][s0 + i] += v * gr; wet[0][s0 + i] += v * gl * send; wet[1][s0 + i] += v * gr * send;
  }
};
// 소음 재료. env(t)로 크기를 정한다
const roar = (s, len, env, low = 3.2, mid = 0.55, high = 0.22) => { for (const pan of [-0.8, 0.8]) { let a = 0, b = 0, c = 0;
  put(fx, s, len, pan, 0, (t) => { const n = rnd(); a += 0.012 * (n - a); b += 0.12 * (n - b); c += 0.35 * (n - c); return (a * low + (b - a) * mid + (c - b) * high * (0.6 + 0.4 * Math.sin(TAU * 7 * t + pan))) * env(t); }); } };
const horn = (s, l, f, p, env) => put(fx, s, l, p, 0, (t) => 0.1 * env(t) * Math.tanh(2.5 * (Math.sin(TAU * f * t) + Math.sin(TAU * f * 1.26 * t))) * lim(t / 0.015) * lim((l - t) / 0.03));
const clank = (s, f, g, p = 0, d = 45) => put(fx, s, 0.16, p, 0, (t) => g * (Math.sin(TAU * f * t) + 0.6 * Math.sin(TAU * f * 1.51 * t) + 0.5 * rnd() * Math.exp(-t * 60)) * Math.exp(-t * d));
const voices = (s, len, env, count) => { for (let k = 0; k < count; k++) { const f0 = 110 + 130 * Math.abs(rnd()), sp = 3 + 2.5 * Math.abs(rnd()), ph = rnd() * 6; let lp = 0, ph2 = 0;
  put(fx, s, len, rnd() * 0.9, 0, (t) => { ph2 += TAU * f0 * (1 + 0.09 * Math.sin(TAU * 0.9 * t + ph)) / SR; let v = 0; const form = 500 + 350 * Math.sin(TAU * sp * 0.6 * t + ph);
    for (let h = 1; h <= 9; h++) v += Math.sin(ph2 * h) * Math.exp(-(((h * f0 - form) / 330) ** 2)); lp += 0.5 * (v - lp); return lp * 0.05 * Math.max(0, Math.sin(TAU * sp * t + ph)) ** 0.7 * env(t); }); } };

// 0~3초: 커지다가 한순간에 끊긴다
const CUT = 3, swell = (t) => 0.22 + 0.78 * (t / CUT) ** 1.8, open = (t) => swell(t) * lim(t / 0.03) * lim((CUT - t) / 0.006);
roar(0, CUT, open); voices(0, CUT, open, 7);
[[0.25, 0.4, 392, -0.6], [0.95, 0.3, 466, 0.7], [1.5, 0.5, 370, -0.2], [2.05, 0.35, 494, 0.5], [2.35, 0.65, 415, -0.5], [2.6, 0.4, 523, 0.3]].forEach(([s, l, f, p]) => horn(s, Math.min(l, CUT - s), f, p, (t) => open(s + t)));
for (let s = 0.2; s < 2.9; s += 0.1 + 0.11 * Math.abs(rnd())) clank(s, 900 + 1800 * Math.abs(rnd()), 0.09 * swell(s), rnd() * 0.9);

// 10~16초: 장소 소음이 들렸다가 고요에 밀려난다 (화면의 파형이 0.6~1.5초에 사라진다)
const push = (t) => lim(t / 0.02) * (t < 0.6 ? 1 : Math.max(0, 1 - (t - 0.6) / 0.85) ** 2);
roar(10, 1.5, (t) => push(t) * 0.75, 5, 0.35, 0.12); // 지하철: 낮은 울림, 레일 이음매, 쇳소리
for (const s of [0.05, 0.17, 0.5, 0.62, 0.95, 1.07]) clank(10 + s, 210, 0.3 * push(s + 0.02), 0, 28);
put(fx, 10.1, 1.1, 0.4, 0, (t) => 0.035 * push(t + 0.1) * Math.sin(TAU * (2300 * t + 90 * Math.sin(5 * t))));
roar(12, 1.5, (t) => push(t) * 0.22, 1, 0.5, 0.5); voices(12, 1.5, (t) => push(t) * 1.7, 12); // 카페: 말소리, 잔 부딪힘, 증기
[[0.08, 3100], [0.3, 2650], [0.42, 3500], [0.75, 2900]].forEach(([s, f]) => clank(12 + s, f, 0.16 * push(s + 0.02), rnd() * 0.7, 22));
{ let p = 0; put(fx, 12.35, 0.8, -0.5, 0, (t) => { const n = rnd(), v = n - p; p = n; return 0.07 * v * push(t + 0.35) * lim(t / 0.1); }); }
roar(14, 1.5, (t) => push(t) * 0.8); horn(14.05, 0.4, 392, -0.6, (t) => push(t + 0.05)); horn(14.5, 0.35, 494, 0.6, (t) => push(t + 0.5)); // 거리: 차 소리, 경적
put(fx, 14, 1.5, 0.2, 0, (t) => 0.1 * push(t) * Math.tanh(3 * Math.sin(TAU * (95 * t - 12 * t * t))));

// 고유음 "Hel-lo"
const bell = (s, m, g, pan, dec) => put(fx, s, 2.8, pan, 0.8, (t) => g * lim(t / 0.005) * (Math.sin(TAU * hz(m) * t) * Math.exp(-t * dec) + 0.4 * Math.sin(TAU * hz(m) * 2 * t) * Math.exp(-t * 5) + 0.16 * Math.sin(TAU * hz(m) * 3.01 * t) * Math.exp(-t * 9) + 0.5 * Math.sin(TAU * hz(m - 12) * t) * Math.exp(-t * 3)));
const hello = (s, g) => { bell(s, 74, g, -0.15, 5); bell(s + 0.25, 81, g * 1.1, 0.15, 2.2); };
hello(3.35, 0.27); hello(26, 0.27);

// 음악
const pad = (s, l, notes, g, bright = 2) => notes.forEach((m, i) => [-1, 1].forEach((side) => put(music, s, l + 0.7, side * 0.7, 0.5, (t) => {
  let v = 0; for (let h = 1; h <= 5; h++) v += Math.sin(TAU * hz(m) * (1 + side * 0.0016) * h * t + h * i) / h ** bright;
  return v * g * lim(t / 0.25) * lim((l + 0.7 - t) / 0.7); })));
const bass = (s, l, m, g = 0.13) => put(music, s, l, 0, 0.05, (t) => g * (Math.sin(TAU * hz(m) * t) + 0.25 * Math.sin(TAU * hz(m) * 2 * t)) * lim(t / 0.02) * lim((l - t) / 0.12));
const pluck = (s, m, g, pan) => put(music, s, 0.6, pan, 0.7, (t) => g * lim(t / 0.003) * Math.exp(-t * 9) * (Math.sin(TAU * hz(m) * t) + 0.3 * Math.sin(TAU * hz(m) * 2 * t)));
const kick = (s, g) => put(music, s, 0.45, 0, 0.05, (t) => g * Math.sin(TAU * (48 * t + 5.5 * (1 - Math.exp(-t * 28)))) * Math.exp(-t * 8) * lim(t / 0.002));
const hat = (s, g) => { let p = 0; put(music, s, 0.08, 0.2, 0.2, (x) => { const n = rnd(), v = n - p; p = n; return g * v * Math.exp(-x * 60); }); };
const clap = (s, g) => { let a = 0; put(music, s, 0.25, 0, 0.6, (t) => { const n = rnd(); a += 0.3 * (n - a); return g * (n - a) * (Math.exp(-t * 26) + 0.6 * Math.exp(-(((t - 0.012) / 0.004) ** 2))); }); };
const D = [50, 57, 62, 66, 69], B = [47, 54, 62, 66, 73], G = [43, 55, 62, 66, 71], E = [52, 59, 62, 67, 71], A = [45, 57, 61, 64, 69];
[[5, 2.5, D, 38], [7.5, 2.5, B, 35], [10, 2, E, 40], [12, 2, G, 43], [14, 2, A, 45], [16, 2.5, D, 38], [18.5, 2.5, B, 35], [21, 2, G, 43], [23, 2, A, 45], [25, 3.9, D, 38]].forEach(([s, l, c, b]) => {
  pad(s, l, c, s >= 21 && s < 25 ? 0.042 : 0.034, s >= 21 ? 1.8 : 2.1); bass(s, l, b, s >= 21 ? 0.16 : 0.12);
  if (s >= 25) return;
  const up = [c[2] + 12, c[3] + 12, c[4] + 12, c[2] + 24, c[4] + 12, c[3] + 12];
  for (let i = 0; i < l * 4; i++) { pluck(s + i * 0.25, up[i % 6], s >= 10 && s < 16 ? 0.055 : 0.08, i % 2 ? 0.45 : -0.45); if (s >= 21) pluck(s + i * 0.25 + 0.125, up[(i + 2) % 6] + 12, 0.03, i % 2 ? -0.6 : 0.6); }
});
for (let t = 5; t < 25; t += 0.5) { const big = t >= 21; if (t >= 10 && t < 16 && t % 1) continue; kick(t, big ? 0.42 : 0.28); }
for (let t = 7.75; t < 25; t += 0.5) if (t < 10 || t > 16) hat(t, 0.035);
for (let t = 21.5; t < 25; t += 1) clap(t, 0.13);
kick(25, 0.42);

// 바람 소리, 딸깍
const air = (s, l, g) => { let a = 0, b = 0; put(fx, s, l, 0, 0.5, (t) => { const k = t / l, c = 0.04 + 0.3 * Math.sin(Math.PI * k); a += c * (rnd() - a); b += c * 0.4 * (a - b); return (a - b) * g * Math.sin(Math.PI * k) ** 2; }); };
const click = (s, f, g, p = 0) => put(fx, s, 0.07, p, 0.35, (t) => g * Math.sin(TAU * f * t) * Math.exp(-t * 100));
air(4.72, 0.7, 0.35); air(15.7, 0.6, 0.3); air(16.35, 1.3, 0.32); air(19.7, 0.95, 0.32); air(21.1, 1.2, 0.3); air(24.7, 0.6, 0.25);
[0, 1, 2, 3, 4, 5, 6].forEach((i) => click(16.5 + i * 0.125, 1500 + i * 190, 0.17, -0.7 + i * 0.23)); // 부품이 하나씩 떨어진다
click(20.55, 1900, 0.28); click(20.58, 1200, 0.28); clank(20.56, 700, 0.12);                        // 다시 맞물린다
click(21.15, 2300, 0.24); click(21.18, 1500, 0.24);                                              // 케이스가 열린다

const out = bus();
const duck = (t) => { if (t < 10 || t >= 16) return 1; const k = (t - 10) % 2; return k < 0.6 ? 0.35 : 0.35 + 0.65 * lim((k - 0.6) / 0.8); };
[0, 1].forEach((ch) => {
  const sum = new Float64Array(N);
  [1557, 1617, 1491, 1422, 1277, 1356].forEach((d0) => { const d = d0 + ch * 23, buf = new Float64Array(d); let lp = 0, i = 0;
    for (let n = 0; n < N; n++) { const y = buf[i]; lp = y * 0.75 + lp * 0.25; buf[i] = wet[ch][n] + lp * 0.86; sum[n] += y / 6; i = (i + 1) % d; } });
  for (let n = 0; n < N; n++) { const k = duck(n / SR); out[ch][n] = Math.tanh((music[ch][n] * k + fx[ch][n] + sum[n] * 0.5 * k) * 1.15) * lim((N - n) / (SR * 0.7)); }
});
const rms = (a, b) => { let s = 0, i0 = Math.floor(a * SR), i1 = Math.floor(b * SR); for (let n = i0; n < i1; n++) s += (out[0][n] ** 2 + out[1][n] ** 2) / 2; return (10 * Math.log10(s / (i1 - i0) + 1e-12)).toFixed(1); };
let peak = 0; for (const c of out) for (const v of c) peak = Math.max(peak, Math.abs(v));
const g = 0.84 / peak, pcm = Buffer.alloc(44 + N * 4);
pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + N * 4, 4); pcm.write('WAVEfmt ', 8); pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(2, 22);
pcm.writeUInt32LE(SR, 24); pcm.writeUInt32LE(SR * 4, 28); pcm.writeUInt16LE(4, 32); pcm.writeUInt16LE(16, 34); pcm.write('data', 36); pcm.writeUInt32LE(N * 4, 40);
for (let n = 0; n < N; n++) for (const ch of [0, 1]) pcm.writeInt16LE(Math.round(out[ch][n] * g * 32767), 44 + n * 4 + ch * 2);
writeFileSync('public/score-30.wav', pcm);
console.log('최대', peak.toFixed(2), Object.entries({소음: [1.5, 3], 정적: [3.02, 3.34], 맑음: [5, 10], 지하철: [10, 10.6], 지하철뒤: [11.4, 12], 카페: [12, 12.6], 카페뒤: [13.4, 14], 거리: [14, 14.6], 거리뒤: [15.4, 15.7], 부품: [16, 21], 케이스: [21, 25], 끝: [25, 29]}).map(([k, [a, b]]) => `${k} ${rms(a, b)}`).join(' | '));
