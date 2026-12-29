import {Audio} from '@remotion/media';
import {loadFont} from '@remotion/fonts';
import {createContext, useContext} from 'react';
import {AbsoluteFill, Easing, Img, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {color, copy, cut} from './copy';

export const FONT = 'Wanted Sans';
loadFont({family: FONT, url: staticFile('fonts/WantedSansVariable.woff2'), weight: '400 1000'});

export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const out = Easing.bezier(0.16, 1, 0.3, 1);
export const rise = (f: number, from: number, len = 18) => interpolate(f, [from, from + len], [0, 1], {...clamp, easing: out});

// 30초판은 프레임 폴더와 장면 길이가 다르다
export const Long = createContext(false);
const LONG_LAST: Record<number, number> = {1: 89, 2: 59, 3: 149, 4: 119, 5: 149};

// Blender로 뽑은 프레임. 마지막 프레임 뒤에는 멈춘 채로 둔다
export const Shot: React.FC<{n: number; last: number}> = ({n, last}) => {
  const long = useContext(Long);
  const f = Math.min(useCurrentFrame(), long ? (LONG_LAST[n] ?? last) : last);
  return <Img src={staticFile(`${long ? 'frames30' : 'frames'}/s${n}/${String(f).padStart(3, '0')}.jpg`)} style={{width: '100%', height: '100%'}} />;
};

export const poly = (pts: [number, number][]) => 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L');
export const rough = (key: string, i: number, f: number) => random(`${key}-${i}-${Math.floor(f / 2)}`) * 2 - 1;

// 거친 소음 파형. 가운데로 갈수록 크게 튄다
const noisePath = (key: string, f: number, amp: number, y: number) =>
  poly(Array.from({length: 121}, (_, i) => {
    const u = i / 120, burst = 0.35 + 0.65 * Math.abs(Math.sin(u * 9 + f * 0.35 + key.length));
    return [u * 1920, y + rough(key, i, f) * amp * burst];
  }));

export const Noise: React.FC = () => {
  const f = useCurrentFrame();
  const last = useContext(Long) ? 89 : 44;
  const amp = interpolate(f, [0, last], [70, 330], {...clamp, easing: Easing.in(Easing.quad)});
  const shake = interpolate(f, [0, last], [3, 15], clamp);
  return (
    <AbsoluteFill style={{backgroundColor: '#04080c'}}>
      <AbsoluteFill style={{transform: `translate(${rough('sx', 0, f) * shake}px, ${rough('sy', 0, f) * shake}px) scale(1.035)`}}>
        <Shot n={1} last={44} />
        <svg viewBox="0 0 1920 1080" style={{position: 'absolute', inset: 0, mixBlendMode: 'screen'}}>
          <path d={noisePath('a', f, amp, 520)} fill="none" stroke={color.orange} strokeWidth={5} opacity={0.85} />
          <path d={noisePath('bb', f, amp * 0.8, 520)} fill="none" stroke="#ff3b2f" strokeWidth={3} opacity={0.7} />
          <path d={noisePath('ccc', f, amp * 1.15, 520)} fill="none" stroke="#ffc08a" strokeWidth={2} opacity={0.5} />
        </svg>
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'linear-gradient(transparent 62%, rgba(2,5,8,.88) 88%)'}} />
      <div style={{position: 'absolute', bottom: 120, width: '100%', textAlign: 'center', color: color.white, fontSize: 100, fontWeight: 800, letterSpacing: -2,
        opacity: rise(f, 2, 6), transform: `translate(${rough('tx', 0, f) * shake * 0.35}px, ${rough('ty', 0, f) * shake * 0.35}px)`}}>
        {copy.noise}
      </div>
    </AbsoluteFill>
  );
};

// 로고 좌표(1000×1000)를 화면에 놓는 자리
const LOGO = {x: 460, y: 190};
const smile = (u: number): [number, number] => {
  const q = (a: number, b: number, c: number) => (1 - u) ** 2 * a + 2 * u * (1 - u) * b + u * u * c;
  return [LOGO.x + q(374, 506, 638), LOGO.y + q(662, 726, 662)];
};

// 정적: 소음 파형이 한 줄로 펴지고, 그 줄이 로고의 미소가 된다
export const Hello: React.FC = () => {
  const f = useCurrentFrame();
  const last = useContext(Long) ? 89 : 44;
  const amp = interpolate(f, [0, 5], [330, 0], {...clamp, easing: Easing.out(Easing.cubic)});
  const curl = interpolate(f, [9, 21], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
  const y0 = 520;
  const line = poly(Array.from({length: 121}, (_, i) => {
    const u = i / 120, [sx, sy] = smile(u);
    return [u * 1920 + (sx - u * 1920) * curl, y0 + rough('a', i, last) * amp + (sy - y0) * curl];
  }));
  return (
    <AbsoluteFill style={{backgroundColor: '#04080c'}}>
      <Shot n={2} last={44} />
      <svg viewBox="0 0 1920 1080" style={{position: 'absolute', inset: 0}}>
        <path d={line} fill="none" stroke={color.orange} strokeWidth={interpolate(curl, [0, 1], [5, 26])} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div style={{position: 'absolute', left: LOGO.x, top: LOGO.y, width: 1000, height: 1000, clipPath: 'inset(0 0 36.6% 0)', opacity: rise(f, 19, 8), transform: `translateY(${(1 - rise(f, 19, 13)) * 36}px)`}}>
        <Img src={staticFile('svg/hello-white.svg')} style={{width: 1000, height: 1000}} />
      </div>
    </AbsoluteFill>
  );
};

export const Clear: React.FC = () => {
  const f = useCurrentFrame();
  const slow = useContext(Long) ? 2 : 1;
  // 거친 파형이 매끈한 물결로 바뀐다
  const calm = interpolate(f, [10 * slow, 34 * slow], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
  const wave = poly(Array.from({length: 141}, (_, i) => {
    const u = i / 140, env = Math.sin(Math.PI * u);
    return [u * 760, 70 + env * ((1 - calm) * rough('w', i, f) * 60 + calm * Math.sin(u * 15 - f * 0.16) * 34)];
  }));
  const open = interpolate(f, [0, 11], [0, 125], {...clamp, easing: Easing.inOut(Easing.quad)});
  return (
    <AbsoluteFill style={{clipPath: `circle(${open}% at 50% 80%)`}}>
      <Shot n={3} last={74} />
      <div style={{position: 'absolute', left: 130, top: 330, color: color.ink, fontSize: 124, fontWeight: 800, lineHeight: 1.22, letterSpacing: -4}}>
        {copy.clear.map((t, i) => {
          const p = rise(f, 6 + i * 11 * slow);
          return <div key={t} style={{opacity: p, transform: `translateY(${(1 - p) * 50}px)`}}>{t}</div>;
        })}
        <svg width={760} height={140} style={{marginTop: 24, overflow: 'visible', opacity: rise(f, 6, 8)}}>
          <path d={wave} fill="none" stroke={color.orange} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </AbsoluteFill>
  );
};

export const Open: React.FC = () => {
  const f = useCurrentFrame();
  const p = rise(f, 5);
  return (
    <AbsoluteFill>
      <Shot n={4} last={59} />
      <div style={{position: 'absolute', bottom: 92, width: '100%', textAlign: 'center', color: color.ink, fontSize: 92, fontWeight: 800, letterSpacing: -2.5, opacity: p, transform: `translateY(${(1 - p) * 40}px)`}}>
        {copy.open}
      </div>
    </AbsoluteFill>
  );
};

export const End: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const draw = interpolate(f, [26, 42], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)}); // 고유음(8.5초)에 맞춰 미소가 그려진다
  const line = rise(f, 10), pop = spring({frame: f - 20, fps, config: {damping: 14}});
  return (
    <AbsoluteFill>
      <Shot n={5} last={74} />
      <div style={{position: 'absolute', left: 0, top: -75, width: 1000, height: 1000, opacity: rise(f, 2), transform: `translateY(${(1 - rise(f, 2)) * 40}px)`}}>
        <Img src={staticFile('svg/hello-teal.svg')} style={{position: 'absolute', width: 1000, height: 1000, clipPath: 'inset(0 0 36.6% 0)'}} />
        <svg viewBox="0 0 1000 1000" style={{position: 'absolute', inset: 0}}>
          {draw > 0 && <path d="M 374 662 Q 506 726 638 662" pathLength={1} strokeDasharray={`${draw} 2`} fill="none" stroke={color.orange} strokeWidth={26} strokeLinecap="round" />}
        </svg>
      </div>
      <div style={{position: 'absolute', left: 135, top: 668, color: color.ink, fontSize: 70, fontWeight: 700, letterSpacing: -2, opacity: line, transform: `translateY(${(1 - line) * 30}px)`}}>{copy.end}</div>
      <div style={{position: 'absolute', left: 135, top: 800, backgroundColor: color.teal, color: color.white, fontSize: 52, fontWeight: 700, letterSpacing: -1, padding: '28px 60px', borderRadius: 999, opacity: Math.min(1, pop), transform: `scale(${0.85 + 0.15 * pop})`, transformOrigin: 'left center'}}>
        {copy.cta}
      </div>
    </AbsoluteFill>
  );
};

export const HelloClear10: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{fontFamily: FONT, backgroundColor: '#04080c', wordBreak: 'keep-all'}}>
      <Audio src={staticFile('score.wav')} />
      <Sequence name="1 소음" durationInFrames={cut.hello}><Noise /></Sequence>
      <Sequence name="2 Hello" from={cut.hello} durationInFrames={cut.clear + 11 - cut.hello}><Hello /></Sequence>
      <Sequence name="3 맑은 소리" from={cut.clear} durationInFrames={cut.open - cut.clear}><Clear /></Sequence>
      <Sequence name="4 케이스" from={cut.open} durationInFrames={cut.end - cut.open}><Open /></Sequence>
      <Sequence name="5 마무리" from={cut.end}><End /></Sequence>
      <div style={{position: 'absolute', left: 56, top: 44, fontSize: 34, fontWeight: 600, color: f < cut.clear + 6 ? 'rgba(255,255,255,.8)' : color.ink}}>{copy.notice}</div>
    </AbsoluteFill>
  );
};
