// 장소 배경 SVG 3종(지하철, 카페, 거리). 3D 안에서 초점이 흐려지므로 빛과 큰 형태 위주로 그린다.
import {writeFileSync} from 'node:fs';
import {Resvg} from '@resvg/resvg-js';
let seed = 5;
const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647);
const R = (x, y, w, h, f, r = 0, o = 1) => `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" rx="${r}" fill="${f}" opacity="${o}"/>`;
const C = (x, y, r, f, o = 1) => `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(0)}" fill="${f}" opacity="${o}"/>`;
const L = (x1, y1, x2, y2, c, w) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const P = (d, f) => `<path d="${d}" fill="${f}"/>`;
const range = (n) => Array.from({length: n}, (_, i) => i);

// 지하철 객실: 소실점으로 모이는 천장등, 창, 손잡이, 의자
const vx = 960, vy = 470;
const toV = (x, y, t) => [x + (vx - x) * t, y + (vy - y) * t];
const quad = (x1, y1, x2, y2, t0, t1, f) => { const a = toV(x1, y1, t0), b = toV(x2, y2, t0), c = toV(x2, y2, t1), d = toV(x1, y1, t1); return P(`M${a}L${b}L${c}L${d}Z`, f); };
let subway = R(0, 0, 1920, 1080, '#16232b');
subway += quad(-300, -200, 2220, -200, 0, 0.86, '#33474f') + quad(-300, 1250, 2220, 1250, 0, 0.86, '#1b2a31') + quad(-300, -200, -300, 1250, 0, 0.86, '#24363f') + quad(2220, -200, 2220, 1250, 0, 0.86, '#24363f');
range(7).forEach((i) => { const t = 0.12 + i * 0.105; subway += quad(420, -200, 760, -200, t, t + 0.075, '#e9fbff') + quad(1160, -200, 1500, -200, t, t + 0.075, '#e9fbff'); });
range(5).forEach((i) => { const t = 0.05 + i * 0.16; for (const x of [-300, 2220]) subway += quad(x, 180, x, 620, t, t + 0.12, i % 2 ? '#0b1a26' : '#12344a') + quad(x, 320, x, 350, t, t + 0.12, '#ffb45e') + quad(x, 760, x, 1010, t, t + 0.13, '#1c8b84'); });
range(6).forEach((i) => { const t = 0.1 + i * 0.12; for (const x of [250, 1670]) { const [a, b] = toV(x, 60, t), s = 1 - t; subway += L(a, b - 90 * s, a, b + 60 * s, '#c6d4d8', 9 * s) + `<circle cx="${a}" cy="${b + 105 * s}" r="${46 * s}" fill="none" stroke="#ffd35c" stroke-width="${17 * s}"/>`; } });
subway += R(vx - 150, vy - 125, 300, 290, '#0c1920', 14) + R(vx - 110, vy - 90, 220, 150, '#9fd6e6', 10);
range(3).forEach((i) => { const t = 0.2 + i * 0.22; for (const x of [500, 1420]) { const a = toV(x, -200, t), b = toV(x, 1250, t); subway += L(a[0], a[1], b[0], b[1], '#dbe6e9', 13 * (1 - t)); } });

// 카페: 전구 조명, 선반의 병과 잔, 카운터, 창
let cafe = R(0, 0, 1920, 1080, '#3a2114') + R(0, 0, 1920, 640, '#4b2b19');
cafe += R(60, 110, 420, 560, '#ffd9a0', 8) + R(260, 110, 18, 560, '#5b3420') + R(60, 370, 420, 18, '#5b3420') + C(180, 520, 120, '#c98f4a', 0.6) + C(400, 250, 90, '#fff0cf', 0.8);
range(3).forEach((r) => { const y = 250 + r * 150; cafe += R(640, y, 1230, 16, '#8a5631');
  for (let x = 660; x < 1840; x += rnd(46, 74)) { const h = rnd(48, 104), c = ['#d98b3a', '#f1e0c4', '#8b2f1e', '#4f6b4a', '#e9b765', '#c9c2b4'][Math.floor(rnd(0, 6))]; cafe += R(x, y - h, rnd(28, 44), h, c, 8, 0.9); } });
cafe += R(0, 730, 1920, 350, '#24130b') + R(0, 712, 1920, 34, '#b97a43') + R(1300, 540, 330, 180, '#bfc4c6', 16) + R(1330, 565, 270, 60, '#3b3f42', 8) + C(1360, 660, 15, '#ff7a2a') + C(1560, 660, 15, '#8df0a5');
range(6).forEach((i) => { const x = 170 + i * 320, y = 150 + (i % 2) * 70; cafe += L(x, 0, x, y, '#1c0f08', 6) + C(x, y + 20, 110, '#ffb860', 0.22) + C(x, y + 20, 66, '#ffcf87', 0.45) + C(x, y + 20, 36, '#fff4d8'); });
range(4).forEach((i) => { const x = 560 + i * 170; cafe += R(x, 655, 70, 58, '#f3e7d3', 12) + R(x - 14, 708, 98, 10, '#f3e7d3', 5); });

// 거리: 해 질 녘 건물, 창 불빛, 신호등, 차 불빛
let street = `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c2a5c"/><stop offset=".45" stop-color="#8a4a86"/><stop offset=".68" stop-color="#ff9a6b"/></linearGradient></defs>` + R(0, 0, 1920, 1080, 'url(#s)');
[[0, 60, 330], [300, 240, 260], [540, 380, 200], [1180, 360, 210], [1370, 200, 270], [1620, 30, 300]].forEach(([x, y, w], b) => { street += R(x, y, w, 760 - y, b % 2 ? '#1c2142' : '#141a36');
  for (let wx = x + 22; wx < x + w - 40; wx += 48) for (let wy = y + 28; wy < 640; wy += 58) if (rnd() > 0.42) street += R(wx, wy, 27, 34, rnd() > 0.3 ? '#ffd58a' : '#8fd3ff', 3, rnd(0.55, 1)); });
street += R(0, 740, 1920, 340, '#15172b') + P('M860 740L1060 740L1700 1080L220 1080Z', '#23253f');
[[80, 560, '#ff4f7d', 190], [1660, 540, '#36d6ff', 200], [360, 610, '#ffc247', 150], [1420, 620, '#7dff9e', 130]].forEach(([x, y, c, w]) => (street += R(x, y, w, 62, c, 12, 0.95)));
range(5).forEach((i) => { const t = i / 5, s = 1 - t * 0.78; const xl = 960 - 520 * s, xr = 960 + 420 * s, y = 760 + 190 * s; for (const d of [-52, 52]) street += C(xl + d * s, y, 25 * s, '#fff6dd') + C(xl + d * s, y, 58 * s, '#ffe9b0', 0.3) + C(xr + d * s, y, 20 * s, '#ff3b3b') + C(xr + d * s, y, 46 * s, '#ff3b3b', 0.3); });
for (const [x, k] of [[430, 1], [1530, 1], [700, 0.55], [1230, 0.55]]) street += L(x, 760, x, 760 - 480 * k, '#0c0f22', 14 * k) + C(x, 760 - 490 * k, 34 * k, '#ffe7ae') + C(x, 760 - 490 * k, 84 * k, '#ffd58a', 0.3);

for (const [name, body] of Object.entries({subway, cafe, street})) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080">${body}</svg>`;
  writeFileSync(`public/svg/place-${name}.svg`, svg);
  writeFileSync(`blender/tex/place-${name}.png`, new Resvg(svg, {fitTo: {mode: 'width', value: 1920}}).render().asPng());
}
