// 직접 그린 SVG 소재. 회로는 Blender 재질용 PNG로도 저장한다.
import {writeFileSync, readFileSync} from 'node:fs';
import {Resvg} from '@resvg/resvg-js';

let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const W = 3200, H = 5200; // 1000 = 3D 1단위, 원점은 머리 중심(1600,1600)
const P = (x, z) => [1600 + x * 1000, 1600 - z * 1000];
const path = (pts, color, w) => `<path d="M${pts.map((p) => P(...p).map((n) => n.toFixed(0)).join(' ')).join('L')}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const via = ([x, z], color, r = 26) => { const [a, b] = P(x, z); return `<circle cx="${a}" cy="${b}" r="${r}" fill="#05090c" stroke="${color}" stroke-width="16"/>`; };

const gold = [], cyan = [];
// 머리: 가운데 칩에서 바깥으로 꺾이는 배선
for (let i = 0; i < 40; i++) {
  const a = (i / 40) * Math.PI * 2;
  if (a > 4.25 && a < 5.17) continue; // 줄기로 내려가는 자리
  const c = Math.cos(a), s = Math.sin(a), m = Math.max(Math.abs(c), Math.abs(s));
  const p0 = [c / m * 0.24, s / m * 0.24];
  const r1 = 0.36 + rnd() * 0.16, r2 = 0.58 + rnd() * 0.26;
  const a2 = a + (rnd() - 0.5) * 0.3;
  const pts = [p0, [c * r1, s * r1], [Math.cos(a2) * r2, Math.sin(a2) * r2]];
  const isCyan = i % 3 === 0;
  const color = isCyan ? '#5fe3ff' : '#e0a950';
  (isCyan ? cyan : gold).push(path(pts, color, 13), via(pts[2], color, 22));
}
// 줄기: 나란히 내려가며 한 번씩 꺾이는 배선
for (let i = 0; i < 9; i++) {
  const x = -0.27 + i * 0.0675;
  const jog = -0.95 - rnd() * 1.2, end = -2.3 - rnd() * 0.6, dx = i < 4 ? 0.05 : -0.05;
  const drift = (z) => 0.12 * Math.max(0, (-z - 0.4) / 2.5);
  const pts = [[x * 0.7, -0.24], [x, -0.55], [x + drift(jog), jog], [x + dx + drift(jog - 0.07), jog - 0.07], [x + dx + drift(end), end]];
  const isCyan = i % 2 === 1;
  const color = isCyan ? '#5fe3ff' : '#e0a950';
  (isCyan ? cyan : gold).push(path(pts, color, 14), via(pts[4], color, 20));
}
let pads = '';
for (let i = 0; i < 60; i++) {
  const stem = i > 30, a = rnd() * 6.28, r = 0.35 + rnd() * 0.5;
  const [x, y] = stem ? P(-0.25 + rnd() * 0.55, -0.7 - rnd() * 2) : P(Math.cos(a) * r, Math.sin(a) * r);
  pads += `<rect x="${x}" y="${y}" width="${24 + rnd() * 26}" height="16" fill="#8b7a55"/>`;
}
const svg = (body, bg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${bg ? `<rect width="${W}" height="${H}" fill="${bg}"/>` : ''}${body}</svg>`;
const save = (name, s, width) => {
  writeFileSync(`public/svg/${name}.svg`, s);
  if (width) writeFileSync(`blender/tex/${name}.png`, new Resvg(s, {fitTo: {mode: 'width', value: width}}).render().asPng());
};
save('circuit', svg(pads + gold.join('') + cyan.join(''), '#071018'), 3200);
save('circuit-glow', svg(cyan.join(''), '#000000'), 3200);

// 어두운 배경용 로고: 원본을 두고 글자색만 바꾼 복사본
const logo = readFileSync('../gemini-svg.svg', 'utf8');
writeFileSync('public/svg/hello-white.svg', logo.replaceAll('#0B5F5F', '#FFFFFF'));
writeFileSync('public/svg/hello-teal.svg', logo);
console.log('SVG 저장 완료');
