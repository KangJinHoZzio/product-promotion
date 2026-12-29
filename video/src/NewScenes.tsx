import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {Shot, clamp, poly, rise, rough} from './HelloClear10';
import {color, copy} from './copy';

const caption = {position: 'absolute', width: '100%', textAlign: 'center', fontSize: 104, fontWeight: 800, letterSpacing: -3} as const;

// 장소의 소음이 이어버드를 지나며 잔잔해지고, 고요가 왼쪽까지 밀고 나간다 (60프레임)
export const Place: React.FC<{n: number; label: string}> = ({n, label}) => {
  const f = useCurrentFrame();
  const front = interpolate(f, [4, 18, 32, 46], [1980, 1000, 900, -80], {...clamp, easing: Easing.inOut(Easing.quad)});
  const y = 640, step = 16;
  const xs = Array.from({length: 121}, (_, i) => i * step);
  const loud = xs.filter((x) => x <= front).map((x, i): [number, number] => [x, y + rough(`p${n}`, i, f) * 150 * Math.min(1, (front - x) / 160)]);
  const calm = xs.filter((x) => x >= front - step).map((x): [number, number] => [x, y + Math.sin(x / 120 - f * 0.14) * 20 * Math.min(1, Math.max(0, (x - front) / 160))]);
  const p = rise(f, 3, 12);
  return (
    <AbsoluteFill style={{backgroundColor: '#04080c'}}>
      <Shot n={n} last={59} />
      <AbsoluteFill style={{background: 'linear-gradient(transparent 58%, rgba(2,5,8,.86) 90%)'}} />
      <svg viewBox="0 0 1920 1080" style={{position: 'absolute', inset: 0}}>
        {loud.length > 1 && <path d={poly(loud)} fill="none" stroke={color.orange} strokeWidth={6} strokeLinejoin="round" />}
        {calm.length > 1 && <path d={poly(calm)} fill="none" stroke={color.white} strokeWidth={6} strokeLinecap="round" />}
      </svg>
      <div style={{...caption, bottom: 96, color: color.white, opacity: p, transform: `translateY(${(1 - p) * 40}px)`}}>{label}</div>
    </AbsoluteFill>
  );
};

export const Parts: React.FC = () => {
  const p = rise(useCurrentFrame(), 30);
  return (
    <AbsoluteFill>
      <Shot n={7} last={149} />
      <div style={{...caption, bottom: 84, color: color.ink, opacity: p, transform: `translateY(${(1 - p) * 40}px)`}}>{copy.parts}</div>
    </AbsoluteFill>
  );
};
