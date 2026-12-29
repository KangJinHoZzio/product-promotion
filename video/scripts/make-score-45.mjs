// 45초 쇼케이스 소리 합성. 외부 음원 없음. 120BPM, 장면 시작 0 / 4 / 8 / 12 / 17 / 22 / 26 / 30 / 36 / 40초
import {writeFileSync} from 'node:fs';
const SR = 48000, LEN = 45, N = SR * LEN, TAU = Math.PI * 2;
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
const clank = (s, f, g, p = 0, d = 45) => put(fx, s, 0.16, p, 0, (t) => g * (Math.sin(TAU * f * t) + 0.6 * Math.sin(TAU * f * 1.51 * t) + 0.5 * rnd() * Math.exp(-t * 60)) * Math.exp(-t * d));
const bell = (s, m, g, pan, dec) => put(fx, s, 2.8, pan, 0.8, (t) => g * lim(t / 0.005) * (Math.sin(TAU * hz(m) * t) * Math.exp(-t * dec) + 0.4 * Math.sin(TAU * hz(m) * 2 * t) * Math.exp(-t * 5) + 0.16 * Math.sin(TAU * hz(m) * 3.01 * t) * Math.exp(-t * 9) + 0.5 * Math.sin(TAU * hz(m - 12) * t) * Math.exp(-t * 3)));
const hello = (s, g) => { bell(s, 74, g, -0.15, 5); bell(s + 0.25, 81, g * 1.1, 0.15, 2.2); };
const pad = (s, l, notes, g, bright = 2) => notes.forEach((m, i) => [-1, 1].forEach((side) => put(music, s, l + 0.7, side * 0.7, 0.5, (t) => {
  let v = 0; for (let h = 1; h <= 5; h++) v += Math.sin(TAU * hz(m) * (1 + side * 0.0016) * h * t + h * i) / h ** bright;
  return v * g * lim(t / 0.25) * lim((l + 0.7 - t) / 0.7); })));
const bass = (s, l, m, g = 0.13) => put(music, s, l, 0, 0.05, (t) => g * (Math.sin(TAU * hz(m) * t) + 0.25 * Math.sin(TAU * hz(m) * 2 * t)) * lim(t / 0.02) * lim((l - t) / 0.12));
const pluck = (s, m, g, pan) => put(music, s, 0.6, pan, 0.7, (t) => g * lim(t / 0.003) * Math.exp(-t * 9) * (Math.sin(TAU * hz(m) * t) + 0.3 * Math.sin(TAU * hz(m) * 2 * t)));
const kick = (s, g) => put(music, s, 0.45, 0, 0.05, (t) => g * Math.sin(TAU * (48 * t + 5.5 * (1 - Math.exp(-t * 28)))) * Math.exp(-t * 8) * lim(t / 0.002));
const hat = (s, g) => { let p = 0; put(music, s, 0.08, 0.2, 0.2, (x) => { const n = rnd(), v = n - p; p = n; return g * v * Math.exp(-x * 60); }); };
const clap = (s, g) => { let a = 0; put(music, s, 0.25, 0, 0.6, (t) => { const n = rnd(); a += 0.3 * (n - a); return g * (n - a) * (Math.exp(-t * 26) + 0.6 * Math.exp(-(((t - 0.012) / 0.004) ** 2))); }); };
const D = [50, 57, 62, 66, 69], B = [47, 54, 62, 66, 73], G = [43, 55, 62, 66, 71], E = [52, 59, 62, 67, 71], A = [45, 57, 61, 64, 69];
const air = (s, l, g) => { let a = 0, b = 0; put(fx, s, l, 0, 0.5, (t) => { const k = t / l, c = 0.04 + 0.3 * Math.sin(Math.PI * k); a += c * (rnd() - a); b += c * 0.4 * (a - b); return (a - b) * g * Math.sin(Math.PI * k) ** 2; }); };
const click = (s, f, g, p = 0) => put(fx, s, 0.07, p, 0.35, (t) => g * Math.sin(TAU * f * t) * Math.exp(-t * 100));

// 화음과 저음, 분산화음
[[4, 4, D, 38], [8, 4, B, 35], [12, 2.5, G, 43], [14.5, 2.5, A, 45], [17, 2.5, D, 38], [19.5, 2.5, B, 35], [22, 4, G, 43], [26, 4, E, 40], [30, 3, D, 38], [33, 3, B, 35], [36, 2, G, 43], [38, 2, A, 45], [40, 5, D, 38]].forEach(([s, l, c, b]) => {
  const big = s >= 30 && s < 40;
  pad(s, Math.min(l, 44.2 - s), c, big ? 0.042 : 0.034, big ? 1.8 : 2.1); bass(s, Math.min(l, 44.6 - s), b, big ? 0.16 : 0.12);
  if (s >= 40) return;
  const up = [c[2] + 12, c[3] + 12, c[4] + 12, c[2] + 24, c[4] + 12, c[3] + 12];
  for (let i = 0; i < l * 4; i++) { pluck(s + i * 0.25, up[i % 6], 0.075, i % 2 ? 0.45 : -0.45); if (big) pluck(s + i * 0.25 + 0.125, up[(i + 2) % 6] + 12, 0.03, i % 2 ? -0.6 : 0.6); }
});
for (let t = 4; t < 40; t += 0.5) { if (t < 8 && t % 1) continue; kick(t, t >= 30 ? 0.42 : 0.28); }
for (let t = 8.25; t < 40; t += 0.5) hat(t, 0.035);
for (let t = 30.5; t < 40; t += 1) clap(t, 0.13);

// 1 제품명: 도는 소리가 모이고(1초) 이름이 나타난다. 미소에 맞춰 고유음
put(fx, 0, 1, 0, 0.5, (t) => 0.1 * t * t * Math.sin(TAU * (160 * t + 210 * t * t)));
air(0.1, 1, 0.4); kick(1, 0.5); clank(1, 1400, 0.12, 0, 14); pad(1, 2.6, D, 0.03); hello(1.9, 0.27);
// 장면 전환 바람
[3.75, 7.75, 11.75, 16.7, 21.6, 25.75, 29.75, 35.75, 39.75].forEach((s) => air(s, 0.55, 0.28));
// 3 아이콘 세 개
[8.45, 8.98, 9.52].forEach((s, i) => { bell(s, [74, 78, 81][i], 0.1, (i - 1) * 0.5, 7); });
// 4 막대가 자란다
[[12.45, 1, 420, -120], [13.1, 1.1, 420, -200], [12.85, 1, 380, 60], [13.5, 1.1, 380, 330]].forEach(([s, l, f, d]) => put(fx, s, l, 0.2, 0.4, (t) => 0.035 * Math.sin(TAU * (f * t + (d * t * t) / (2 * l))) * Math.sin((Math.PI * t) / l)));
// 5 사진이 놓인다
[17.6, 18.0, 18.4].forEach((s, i) => { air(s - 0.3, 0.4, 0.22); clank(s, 260 + i * 40, 0.16, (i - 1) * 0.6, 60); });
// 6 카드 세 장
[23.2, 23.5, 23.8].forEach((s, i) => bell(s, [69, 74, 78][i], 0.09, (i - 1) * 0.5, 7));
// 7 숫자가 구르다 멈춘다
for (let k = 0, s = 26.15; s < 28.5; k++, s += 0.05 + 0.0035 * k) click(s, 1700 + 25 * k, 0.09, 0.2);
bell(28.55, 81, 0.12, 0, 4);
// 8 밀어 올리기, 눕히기
air(31.4, 0.6, 0.35); air(33.0, 0.85, 0.4); kick(33.75, 0.3);
// 9 카드가 튀고, 누른다
kick(36.1, 0.3); click(38.4, 2300, 0.3); click(38.44, 1500, 0.25);
// 10 할인 말풍선, 가격, 케이스, 미소
kick(40.15, 0.5); clank(40.18, 620, 0.14, -0.4, 30); click(40.2, 2300, 0.2, 0.4); clap(41.2, 0.14); bell(41.25, 78, 0.12, 0, 5);
air(42.2, 0.5, 0.25); hello(42.85, 0.27); click(43.3, 1600, 0.12);

const out = bus();
const duck = () => 1;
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
writeFileSync('public/score-45.wav', pcm);
console.log('최대', peak.toFixed(2), [0, 4, 8, 12, 17, 22, 26, 30, 36, 40, 45].slice(0, 10).map((a, i, l) => `${i + 1}장면 ${rms(a, l[i + 1] ?? 44.5)}`).join(' | '));
