// 10초 소리를 직접 합성한다. 외부 음원 없음. 120BPM(한 박 0.5초), 장면 전환 1.5 / 3 / 5.5 / 7.5초
import {writeFileSync} from 'node:fs';
const SR = 48000, LEN = 10, N = SR * LEN, TAU = Math.PI * 2;
const bus = () => [new Float64Array(N), new Float64Array(N)];
const dry = bus(), wet = bus();
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const put = (start, len, pan, send, fn) => {
  const s0 = Math.floor(start * SR), gl = Math.cos(((pan + 1) * Math.PI) / 4), gr = Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = 0; i < len * SR && s0 + i < N; i++) {
    const v = fn(i / SR);
    dry[0][s0 + i] += v * gl; dry[1][s0 + i] += v * gr; wet[0][s0 + i] += v * gl * send; wet[1][s0 + i] += v * gr * send;
  }
};
// 0~1.5초: 커지는 도시 소음. 1.5초에 잘라 낸다
const CUT = 1.5, swell = (t) => 0.3 + 0.7 * (t / CUT) ** 1.6, gate = (t) => Math.min(1, t / 0.02) * Math.min(1, Math.max(0, (CUT - t) / 0.006));
for (const pan of [-0.8, 0.8]) {
  let a = 0, b = 0, c = 0;
  put(0, CUT, pan, 0, (t) => { const n = rnd(); a += 0.012 * (n - a); b += 0.12 * (n - b); c += 0.35 * (n - c); return (a * 3.2 + (b - a) * 0.55 + (c - b) * 0.22 * (0.6 + 0.4 * Math.sin(TAU * 7 * t + pan))) * swell(t) * gate(t); });
}
[[0.12, 0.36, 392, -0.6], [0.55, 0.3, 466, 0.7], [0.88, 0.62, 370, -0.2], [1.1, 0.4, 494, 0.5]].forEach(([s, l, f, p]) => // 경적
  put(s, l, p, 0, (t) => 0.1 * swell(s + t) * Math.tanh(2.5 * (Math.sin(TAU * f * t) + Math.sin(TAU * f * 1.26 * t))) * Math.min(1, t / 0.015) * Math.min(1, Math.max(0, (Math.min(l, CUT - s) - t) / 0.01))));
for (let s = 0.1; s < 1.45; s += 0.09 + 0.06 * Math.abs(rnd())) { const f = 900 + 1800 * Math.abs(rnd()); // 부딪히는 소리
  put(s, Math.min(0.12, CUT - s), rnd(), 0, (t) => 0.12 * swell(s) * Math.sin(TAU * f * t) * Math.exp(-t * 45) + 0.06 * rnd() * Math.exp(-t * 70)); }
// 고유음 "Hel-lo": 낮은 음에서 높은 음으로
const bell = (s, m, g, pan = 0, dec = 2.4) => put(s, 2.6, pan, 0.8, (t) => g * Math.min(1, t / 0.005) * (Math.sin(TAU * hz(m) * t) * Math.exp(-t * dec) + 0.4 * Math.sin(TAU * hz(m) * 2 * t) * Math.exp(-t * 5) + 0.16 * Math.sin(TAU * hz(m) * 3.01 * t) * Math.exp(-t * 9) + 0.5 * Math.sin(TAU * hz(m - 12) * t) * Math.exp(-t * 3)));
const hello = (s, g) => { bell(s, 74, g, -0.15, 5); bell(s + 0.25, 81, g * 1.1, 0.15); };
hello(1.85, 0.27); hello(8.5, 0.27);
// 3초부터 맑은 음악
const pad = (s, l, notes, g) => notes.forEach((m, i) => [-1, 1].forEach((side) => put(s, l + 0.7, side * 0.7, 0.5, (t) => {
  let v = 0; for (let h = 1; h <= 5; h++) v += Math.sin(TAU * hz(m) * (1 + side * 0.0016) * h * t + h * i) / h ** 2;
  return v * g * Math.min(1, t / 0.25) * Math.min(1, Math.max(0, (l + 0.7 - t) / 0.7)); })));
pad(3, 2.5, [50, 57, 62, 66, 69], 0.034); pad(5.5, 2, [47, 54, 62, 66, 73], 0.036); pad(7.5, 1.6, [43, 55, 62, 66, 71], 0.036); pad(8.75, 1.0, [50, 57, 62, 66, 69], 0.034);
const arp = [[3, [74, 78, 81, 86, 85, 81, 78, 81, 74, 78]], [5.5, [74, 78, 83, 85, 86, 85, 83, 78]], [7.5, [74, 79, 83, 86]]];
arp.forEach(([s, ns]) => ns.forEach((m, i) => put(s + i * 0.25, 0.6, i % 2 ? 0.45 : -0.45, 0.7, (t) => 0.085 * Math.min(1, t / 0.003) * Math.exp(-t * 9) * (Math.sin(TAU * hz(m) * t) + 0.3 * Math.sin(TAU * hz(m) * 2 * t)))));
const kick = (s, g) => put(s, 0.45, 0, 0.05, (t) => g * Math.sin(TAU * (48 * t + 5.5 * (1 - Math.exp(-t * 28)))) * Math.exp(-t * 8) * Math.min(1, t / 0.002));
for (let t = 3; t < 8.4; t += 0.5) kick(t, t === 3 || t === 5.5 || t === 7.5 ? 0.42 : 0.26);
for (let t = 4.25; t < 8.4; t += 0.5) { let p = 0; put(t, 0.08, 0.2, 0.2, (x) => { const n = rnd(), v = n - p; p = n; return 0.035 * v * Math.exp(-x * 60); }); }
[[50, 3, 2.5], [47, 5.5, 2], [43, 7.5, 1.25], [38, 8.75, 1.1]].forEach(([m, s, l]) => put(s, l, 0, 0.05, (t) => 0.13 * Math.sin(TAU * hz(m) * t) * Math.min(1, t / 0.02) * Math.min(1, Math.max(0, (l - t) / 0.12))));
// 밝아지는 순간과 케이스가 열리는 순간의 바람 소리, 딸깍
const air = (s, l, g) => { let a = 0, b = 0; put(s, l, 0, 0.5, (t) => { const k = t / l, c = 0.04 + 0.3 * Math.sin(Math.PI * k); a += c * (rnd() - a); b += c * 0.4 * (a - b); return (a - b) * g * Math.sin(Math.PI * k) ** 2; }); };
air(2.72, 0.7, 0.35); air(5.5, 0.9, 0.28); air(7.3, 0.5, 0.2);
[[5.5, 2300], [5.53, 1500]].forEach(([s, f]) => put(s, 0.06, 0, 0.3, (t) => 0.22 * Math.sin(TAU * f * t) * Math.exp(-t * 110)));
// 잔향
const out = bus();
[0, 1].forEach((ch) => {
  const sum = new Float64Array(N);
  [1557, 1617, 1491, 1422, 1277, 1356].forEach((d0) => { const d = d0 + ch * 23, buf = new Float64Array(d); let lp = 0, i = 0;
    for (let n = 0; n < N; n++) { const y = buf[i]; lp = y * 0.75 + lp * 0.25; buf[i] = wet[ch][n] + lp * 0.86; sum[n] += y / 6; i = (i + 1) % d; } });
  for (let n = 0; n < N; n++) out[ch][n] = (dry[ch][n] + sum[n] * 0.5) * Math.min(1, (N - n) / (SR * 0.35));
});
const rms = (a, b) => { let s = 0; for (let n = a * SR; n < b * SR; n++) s += out[0][n] ** 2; return 10 * Math.log10(s / ((b - a) * SR) + 1e-12); };
let peak = 0; for (const c of out) for (const v of c) peak = Math.max(peak, Math.abs(v));
const g = 0.86 / Math.max(peak, 1e-9), pcm = Buffer.alloc(44 + N * 4);
pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + N * 4, 4); pcm.write('WAVEfmt ', 8); pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(2, 22);
pcm.writeUInt32LE(SR, 24); pcm.writeUInt32LE(SR * 4, 28); pcm.writeUInt16LE(4, 32); pcm.writeUInt16LE(16, 34); pcm.write('data', 36); pcm.writeUInt32LE(N * 4, 40);
for (let n = 0; n < N; n++) for (const ch of [0, 1]) pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, out[ch][n] * g)) * 32767), 44 + n * 4 + ch * 2);
writeFileSync('public/score.wav', pcm);
console.log('최대', peak.toFixed(2), '| 소음', rms(0.5, 1.5).toFixed(1), '정적', rms(1.55, 1.8).toFixed(1), '음악', rms(3, 8).toFixed(1), 'dB');
