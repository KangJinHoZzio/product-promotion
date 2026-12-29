// 1 제품명, 2 빛줄기, 3 아이콘, 4 차트, 5 폴라로이드
import {AbsoluteFill, Easing, Freeze, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {SpeedLines} from '../elements/SpeedLines';
import {OrbitLock} from '../remocn/orbit-lock';
import {c, chart, places, text} from './data';
import {Center, Pic, Scene, Smile, clamp, ramp, rise} from './ui';

export const NameScene: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Scene>
      <AbsoluteFill style={{transform: 'translateY(-50px)'}}>
        <OrbitLock backgroundColor="transparent" coreColor={c.cyan} moonColor={c.gold} flashColor="#ffffff">
          <div style={{position: 'relative', fontSize: 236, fontWeight: 800, letterSpacing: '-0.045em', lineHeight: 1, whiteSpace: 'nowrap', color: c.text}}>
            {text.name}
            <Smile p={ramp(f, 56, 74, Easing.inOut(Easing.cubic))} width={250} style={{position: 'absolute', left: 178, top: 236}} />
          </div>
        </OrbitLock>
      </AbsoluteFill>
      <Center y={760} size={76} style={{fontWeight: 600, letterSpacing: '-0.02em', color: c.text, ...rise(f, 66)}}>{text.hello}</Center>
    </Scene>
  );
};

// Speed Lines는 2프레임마다 튀므로, 멈춘 그림 두 장을 천천히 겹쳐 부드러운 빛줄기로 바꾼다
const Rays: React.FC<{color: string; phase: number; opacity: number; blur: number}> = ({color, phase, opacity, blur}) => {
  const f = useCurrentFrame() + phase, step = 36, k = Math.floor(f / step), u = (f % step) / step;
  return (
    <AbsoluteFill style={{opacity, filter: `blur(${blur}px)`, mixBlendMode: 'screen', transform: `rotate(${f * 0.06}deg) scale(1.15)`}}>
      {[[k, 1 - u], [k + 1, u]].map(([n, o]) => (
        <AbsoluteFill key={n} style={{opacity: o}}><Freeze frame={10 + (n + phase) * 2}><SpeedLines color={color} /></Freeze></AbsoluteFill>
      ))}
    </AbsoluteFill>
  );
};
export const HeroScene: React.FC = () => {
  const f = useCurrentFrame(), p = ramp(f, 0, 40), {durationInFrames: d} = useVideoConfig();
  return (
    <Scene>
      <AbsoluteFill style={{top: -110, WebkitMaskImage: 'radial-gradient(62% 80% at 50% 50%, #000 30%, transparent 100%)'}}>
        <Rays color={c.cyan} phase={0} opacity={0.42} blur={9} />
        <Rays color={c.gold} phase={17} opacity={0.5} blur={4} />
        <AbsoluteFill style={{background: 'radial-gradient(28% 42% at 50% 50%, rgba(127,224,255,.34), transparent 100%)'}} />
      </AbsoluteFill>
      <Pic src={`showcase/left/${String(Math.min(f, 119)).padStart(3, '0')}.webp`} style={{width: 1130, left: 348, top: -205, transform: `translateY(${(1 - p) * 60}px) scale(${interpolate(f, [0, d], [0.96, 1.03])})`}} />
      <AbsoluteFill style={{background: 'linear-gradient(transparent 70%, rgba(4,9,15,.9) 90%)'}} />
      <Center y={890} size={96} style={{color: c.text, ...rise(f, 14)}}>{text.hero}</Center>
    </Scene>
  );
};

// 같은 선 굵기(5)와 같은 색 규칙: 외곽은 흰색, 핵심 하나만 하늘색
const Stroke: React.FC<{d: string; p: number; hot?: boolean}> = ({d, p, hot}) => (
  <path d={d} pathLength={1} strokeDasharray={`${p} 2`} opacity={p > 0 ? 1 : 0} fill="none" stroke={hot ? c.cyan : c.text} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
);
const ICONS = [
  {line: ['M52 22C31 22 18 38 18 56C18 72 27 80 32 92L45 128C48 137 62 137 64 126L68 94C70 82 82 74 82 54C82 36 70 22 52 22Z', 'M80 42L98 36M82 66L98 70', 'M98 32C116 30 124 40 124 53C124 66 116 76 98 74Z'],
    hot: ['M42 46H60V64H42Z', 'M51 46V34M42 55H31M60 55H70', 'M47 64V84L54 92V116']},
  {line: ['M50 118C38 112 36 98 40 88C30 78 26 64 30 50C35 30 52 18 72 18C96 18 112 36 112 58C112 74 104 82 96 92C88 102 88 112 80 122C72 132 60 126 58 118'],
    hot: ['M58 62C58 50 66 42 76 42C87 42 94 50 94 61C94 70 88 75 82 79', 'M56 74C64 72 72 78 70 88C69 95 62 98 56 95']},
  {line: ['M18 80H126C126 108 112 126 72 126C32 126 18 108 18 80Z', 'M24 68C24 36 42 20 72 20C102 20 120 36 120 68'],
    hot: ['M46 44H94V66H46Z', 'M56 58V53M66 58V49M76 58V53M86 58V50', 'M66 100H78']},
];
export const FeatureScene: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Scene>
      {ICONS.map((ic, i) => {
        const at = 6 + i * 16;
        return (
          <div key={i} style={{position: 'absolute', left: 90 + i * 580, top: 250, width: 580, textAlign: 'center'}}>
            <svg viewBox="0 0 144 144" width={380} height={380} style={{overflow: 'visible'}}>
              {ic.line.map((d) => <Stroke key={d} d={d} p={ramp(f, at, at + 26, Easing.inOut(Easing.cubic))} />)}
              {ic.hot.map((d, k) => <Stroke key={d} d={d} hot p={ramp(f, at + 16 + k * 4, at + 34 + k * 4, Easing.inOut(Easing.cubic))} />)}
            </svg>
            <div style={{marginTop: 56, fontSize: 62, fontWeight: 700, letterSpacing: '-0.03em', color: c.text, ...rise(f, at + 14)}}>{text.features[i]}</div>
          </div>
        );
      })}
    </Scene>
  );
};

const Bar: React.FC<{y: number; name: string; v: number; p: number; hot?: boolean}> = ({y, name, v, p, hot}) => (
  <div style={{position: 'absolute', left: 0, top: y, height: 76, display: 'flex', alignItems: 'center'}}>
    <div style={{width: 190, fontSize: 42, fontWeight: 600, color: hot ? c.text : c.sub}}>{name}</div>
    <div style={{width: v * 11.2 * p, height: 76, borderRadius: '0 10px 10px 0', background: hot ? c.cyan : '#4A6675'}} />
    <div style={{marginLeft: 24, fontSize: 60, fontWeight: 800, fontVariantNumeric: 'tabular-nums', color: hot ? c.cyan : c.sub, opacity: p > 0 ? 1 : 0}}>{Math.round(v * p)}</div>
  </div>
);
export const ChartScene: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Scene>
      <div style={{position: 'absolute', left: 190, top: 130, fontSize: 104, fontWeight: 800, letterSpacing: '-0.04em', color: c.text, ...rise(f, 2)}}>{text.chart}</div>
      {chart.map((g, i) => (
        <div key={g.label} style={{position: 'absolute', left: 190, top: 318 + i * 298, width: 1540}}>
          <div style={{fontSize: 52, fontWeight: 700, letterSpacing: '-0.02em', color: c.text, ...rise(f, 8 + i * 12)}}>{g.label}</div>
          <div style={{opacity: ramp(f, 10 + i * 12, 20 + i * 12)}}>
            <Bar y={82} name="착용 전" v={g.before} p={ramp(f, 14 + i * 12, 44 + i * 12)} />
            <Bar y={170} name="착용 후" v={g.after} p={ramp(f, 34 + i * 12, 68 + i * 12)} hot />
          </div>
        </div>
      ))}
      <div style={{position: 'absolute', left: 190, top: 940, fontSize: 42, fontWeight: 600, color: c.gold, letterSpacing: '-0.01em', ...rise(f, 10)}}>{text.chartNote} (0~100 지수)</div>
    </Scene>
  );
};

// Polaroid Pictures의 등장, 퇴장 값을 그대로 쓰고 사진과 문구만 바꾼 것
const CARDS = [
  {left: 100, top: 85, at: 8, out: 18, rot: [-20, -8, -18], from: [-620, 260], to: [-760, -120], tape: -5},
  {left: 530, top: 35, at: 20, out: 16, rot: [16, 6, 15], from: [340, -620], to: [280, -720], tape: 4},
  {left: 960, top: 85, at: 32, out: 14, rot: [15, -3, 10], from: [680, 380], to: [820, 240], tape: -2},
];
export const PlacesScene: React.FC = () => {
  const f = useCurrentFrame(), {durationInFrames: d} = useVideoConfig();
  const ease = Easing.bezier(0.16, 1, 0.3, 1);
  return (
    <Scene out={false}>
      <div style={{position: 'absolute', left: 220, top: 220, width: 1480, height: 640, transform: `scale(${interpolate(f, [58, d - 32], [1.3, 1.345], {...clamp, easing: Easing.inOut(Easing.quad)})})`}}>
        {CARDS.map((k, i) => {
          const keys = [k.at, k.at + 26, d - k.out, d - 1];
          const v = (a: number, b: number, z: number) => interpolate(f, keys, [a, b, b, z], {...clamp, easing: [ease, Easing.linear, Easing.in(Easing.cubic)]});
          return (
            <div key={i} style={{position: 'absolute', left: k.left, top: k.top, width: 420, height: 520, boxSizing: 'border-box', padding: '22px 22px 16px', background: '#FFFDFA', zIndex: i,
              boxShadow: '0 28px 58px rgba(0,0,0,.45)', opacity: interpolate(f, [k.at, k.at + 8, d - 6, d - 1], [0, 1, 1, 0], clamp),
              transform: `translate(${v(k.from[0], 0, k.to[0])}px, ${v(k.from[1], 0, k.to[1])}px) rotate(${v(k.rot[0], k.rot[1], k.rot[2])}deg)`}}>
              <div style={{position: 'absolute', left: 135, top: -21, width: 150, height: 48, background: '#D9C58F', opacity: 0.75, transform: `rotate(${k.tape}deg)`, zIndex: 2}} />
              <Img src={staticFile(places[i].src)} style={{width: 376, height: 380, objectFit: 'cover', objectPosition: '56% 50%', display: 'block'}} />
              <div style={{height: 92, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 50, fontWeight: 700, letterSpacing: '-0.03em', color: '#1D2B33'}}>{places[i].label}</div>
            </div>
          );
        })}
      </div>
    </Scene>
  );
};
