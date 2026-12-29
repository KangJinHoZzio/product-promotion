import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {c} from './data';

export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const soft = Easing.bezier(0.22, 1, 0.36, 1);
export const ramp = (f: number, from: number, to: number, easing: (n: number) => number = soft) => interpolate(f, [from, to], [0, 1], {...clamp, easing});
export const rise = (f: number, from: number, d = 34): React.CSSProperties => {
  const p = ramp(f, from, from + 18);
  return {opacity: p, transform: `translateY(${(1 - p) * d}px)`};
};
// remocn의 흐림 등장
export const blurIn = (f: number, from: number, dur = 20): React.CSSProperties => {
  const p = ramp(f, from, from + dur);
  return {opacity: p, filter: p < 1 ? `blur(${(1 - p) * 12}px)` : undefined, transform: `translateY(${(1 - p) * 18}px)`};
};

export const Bg: React.FC = () => (
  <AbsoluteFill style={{background: `radial-gradient(60% 75% at 24% 12%, rgba(34,104,132,.38), transparent 70%), radial-gradient(46% 60% at 88% 92%, rgba(156,108,50,.24), transparent 72%), ${c.bg}`}} />
);

export const Scene: React.FC<{children: React.ReactNode; out?: boolean}> = ({children, out = true}) => {
  const f = useCurrentFrame(), {durationInFrames: d} = useVideoConfig();
  const o = Math.min(ramp(f, 0, 7, Easing.linear), out ? 1 - ramp(f, d - 7, d - 1, Easing.linear) : 1);
  return <AbsoluteFill style={{opacity: o}}>{children}</AbsoluteFill>;
};

export const Pic: React.FC<{src: string; style?: React.CSSProperties}> = ({src, style}) => <Img src={staticFile(src)} style={{position: 'absolute', ...style}} />;

export const Center: React.FC<{y: number; size: number; children: React.ReactNode; style?: React.CSSProperties}> = ({y, size, children, style}) => (
  <div style={{position: 'absolute', left: 0, right: 0, top: y, textAlign: 'center', fontSize: size, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.2, ...style}}>{children}</div>
);

// 로고의 미소 곡선
export const Smile: React.FC<{p: number; width: number; stroke?: number; style?: React.CSSProperties}> = ({p, width, stroke = 26, style}) => (
  <svg viewBox="360 640 292 100" width={width} style={{overflow: 'visible', ...style}}>
    {p > 0 && <path d="M 374 662 Q 506 726 638 662" pathLength={1} strokeDasharray={`${p} 2`} fill="none" stroke={c.orange} strokeWidth={stroke} strokeLinecap="round" />}
  </svg>
);

export const Heart: React.FC<{size: number; color: string; style?: React.CSSProperties}> = ({size, color, style}) => (
  <svg viewBox="0 0 24 24" width={size} height={size} style={style}>
    <path fill={color} d="M12 20.3s-7.6-4.6-9.4-9.5C1.3 7.4 3.5 4 7.1 4c2.1 0 3.7 1.1 4.9 2.9C13.2 5.1 14.8 4 16.9 4c3.6 0 5.8 3.4 4.5 6.8-1.8 4.9-9.4 9.5-9.4 9.5z" />
  </svg>
);
