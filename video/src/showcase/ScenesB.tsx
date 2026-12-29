// 6 제품 구성, 7 좋아요, 8 스마트폰, 9 사이트 카드, 10 가격과 마무리
import {Video} from '@remotion/media';
import {makeCallout} from '@remotion/shapes';
import {AbsoluteFill, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Cursor} from '../remocn/cursor';
import {GshGround} from '../remocn/lib/gsh/gsh-ground';
import {useCursorPath} from '../remocn/use-cursor-path';
import {c, discount, likeTotal, list, parts, sale, text, won} from './data';
import {Center, Heart, Pic, Scene, Smile, blurIn, clamp, ramp, rise} from './ui';

// GitHub Sponsors의 순서: 기호가 그려지고, 위로 올라가고, 카드가 차례로 선명해진다
export const PartsScene: React.FC = () => {
  const f = useCurrentFrame();
  const draw = ramp(f, 0, 18), dock = ramp(f, 20, 38);
  const pulse = interpolate(f, [16, 20, 25, 30], [1, 0.9, 1.06, 1], clamp);
  return (
    <Scene>
      <div style={{position: 'absolute', left: 0, right: 0, top: 440 - 330 * dock, textAlign: 'center', transform: `scale(${(1 - 0.6 * dock) * pulse})`}}><Smile p={draw} width={420} /></div>
      {parts.map((s, i) => {
        const p = ramp(f, 30 + i * 9, 52 + i * 9);
        return (
          <div key={s.label} style={{position: 'absolute', left: 150 + i * 550, top: 252, width: 520, height: 560, borderRadius: 36, overflow: 'hidden', background: 'linear-gradient(165deg, #14303F, #0A1823)', opacity: p,
            filter: p < 1 ? `blur(${(1 - p) * 12}px) grayscale(${1 - p})` : undefined, transform: `translateY(${(1 - p) * 26}px)`}}>
            <Img src={staticFile(s.src)} style={{position: 'absolute', height: 600 * s.scale, left: '50%', top: i === 2 ? -95 : -64, transform: `translateX(${i === 0 ? '-54%' : i === 1 ? '-46%' : '-50%'})`}} />
            <div style={{position: 'absolute', bottom: 34, width: '100%', textAlign: 'center', fontSize: 50, fontWeight: 700, letterSpacing: '-0.03em', color: c.text}}>{s.label}</div>
          </div>
        );
      })}
      <Center y={872} size={88} style={{color: c.text, ...blurIn(f, 60)}}>{text.parts}</Center>
    </Scene>
  );
};

// 숫자 바퀴. 아래 자리가 넘어갈 때 윗자리가 따라 돈다
const Wheel: React.FC<{value: number; digits: number; size: number}> = ({value, digits, size}) => (
  <div style={{display: 'flex', fontSize: size, fontWeight: 800, lineHeight: 1, fontVariantNumeric: 'tabular-nums', color: c.text}}>
    {Array.from({length: digits}, (_, k) => {
      const place = digits - 1 - k, v = value / 10 ** place, frac = v % 1;
      const pos = place === 0 ? value % 10 : (Math.floor(v) % 10) + Math.max(0, (frac - 0.9) * 10);
      return (
        <div key={k} style={{display: 'flex'}}>
          <div style={{height: size, width: size * 0.62, overflow: 'hidden', opacity: place === 0 ? 1 : ramp(value, 10 ** place * 0.9, 10 ** place)}}>
            <div style={{transform: `translateY(${-pos * size}px)`}}>{[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n, i) => <div key={i} style={{height: size, textAlign: 'center'}}>{n}</div>)}</div>
          </div>
          {place === 3 && <span style={{opacity: value >= 1000 ? 1 : 0}}>,</span>}
        </div>
      );
    })}
  </div>
);
const TINT = ['#2F6C82', '#7B6440', '#37587A', '#4E6F63', '#6B5877'];
export const LikesScene: React.FC = () => {
  const f = useCurrentFrame();
  const count = likeTotal * interpolate(f, [4, 76], [0, 1], {...clamp, easing: Easing.bezier(0.5, 1, 0.5, 1)});
  const rows = 22, rowH = 132, view = 760;
  const scroll = interpolate(f, [4, 96], [0, 1], {...clamp, easing: Easing.elastic(0.8)}) * (rows * rowH - view);
  const beat = 1 + 0.12 * Math.max(0, Math.sin(f / 5)) * (1 - ramp(f, 70, 84));
  return (
    <Scene>
      <div style={{position: 'absolute', left: 150, top: 250, fontSize: 60, fontWeight: 700, letterSpacing: '-0.03em', color: c.text, ...rise(f, 2)}}>{text.likes}</div>
      <div style={{position: 'absolute', left: 150, top: 400, display: 'flex', alignItems: 'center', gap: 34}}>
        <Heart size={170} color={c.gold} style={{transform: `scale(${beat})`}} />
        <Wheel value={count} digits={4} size={220} />
      </div>
      <div style={{position: 'absolute', left: 150, top: 700, fontSize: 46, fontWeight: 600, color: c.gold, letterSpacing: '-0.02em', ...rise(f, 6)}}>{text.likesNote}</div>
      <div style={{position: 'absolute', left: 1090, top: 160, width: 680, height: view, overflow: 'hidden', borderRadius: 36, background: '#0D1E2A', opacity: ramp(f, 0, 12)}}>
        <div style={{transform: `translateY(${-scroll}px)`}}>
          {Array.from({length: rows + 3}, (_, i) => (
            <div key={i} style={{height: rowH, display: 'flex', alignItems: 'center', padding: '0 40px', gap: 28, boxSizing: 'border-box', borderBottom: `1px solid ${c.line}`}}>
              <div style={{width: 76, height: 76, borderRadius: 38, background: TINT[i % 5], color: '#fff', fontSize: 36, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{String.fromCharCode(65 + (i % 26))}</div>
              <div style={{flex: 1, fontSize: 42, fontWeight: 600, letterSpacing: '-0.02em', color: c.text}}>가상 사용자 {String(i + 1).padStart(2, '0')}</div>
              <Heart size={40} color={c.gold} />
            </div>
          ))}
        </div>
        <div style={{position: 'absolute', inset: 'auto 0 0', height: 120, background: 'linear-gradient(transparent, #0D1E2A)'}} />
      </div>
    </Scene>
  );
};

const SW = 393, SH = 852, BZ = 11;
const SWIPE = 44, TURN = 92;
// 영상 파일이 없을 때 보여줄, 제품 이미지로 만든 세로 영상
const ImageReel: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: 'radial-gradient(90% 50% at 50% 42%, #1D4C61, #060D15)'}}>
      <Pic src="showcase/left.png" style={{width: 580, left: -108, top: 90, transform: `rotate(${interpolate(f, [0, 130], [-6, 5])}deg) scale(${interpolate(f, [0, 130], [0.96, 1.08])})`}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 660, textAlign: 'center', fontSize: 42, fontWeight: 800, color: '#fff', lineHeight: 1.25, letterSpacing: '-0.03em', ...rise(f, 10)}}>소리가 먼저<br />인사합니다</div>
    </AbsoluteFill>
  );
};
export const PhoneScene: React.FC<{reelVideo: string | null}> = ({reelVideo}) => {
  const f = useCurrentFrame(), {fps} = useVideoConfig();
  const enter = spring({frame: f, fps, config: {damping: 26, stiffness: 120}});
  const swipe = ramp(f, SWIPE, SWIPE + 14, Easing.bezier(0.32, 0.72, 0, 1));
  // 가로 영상이면 전화기를 눕혀 잘리지 않게 크게 보여준다
  const turn = reelVideo ? ramp(f, TURN, TURN + 22, Easing.inOut(Easing.cubic)) : 0;
  const scale = interpolate(turn, [0, 1], [1.12, 1.86]);
  const video = (style: React.CSSProperties) => <Video src={staticFile(reelVideo!)} muted trimBefore={40} style={{position: 'absolute', ...style}} />;
  const finger = ramp(f, SWIPE - 12, SWIPE - 4) * (1 - ramp(f, SWIPE + 10, SWIPE + 16));
  return (
    <Scene>
      <AbsoluteFill style={{opacity: 0.5}}><GshGround preset="cyan-drift" /></AbsoluteFill>
      <div style={{position: 'absolute', left: 170, top: 400, fontSize: 104, fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1.25, color: c.text, opacity: 1 - ramp(f, TURN - 4, TURN + 8) * (reelVideo ? 1 : 0)}}>
        {text.reel.map((t, i) => <div key={t} style={rise(f, 6 + i * 8)}>{t}</div>)}
      </div>
      <div style={{position: 'absolute', left: interpolate(turn, [0, 1], [1360, 960]), top: 540 + (1 - enter) * 700 + turn * 14, width: 0, height: 0, transform: `scale(${scale}) rotate(${-90 * turn}deg)`}}>
        <div style={{position: 'absolute', left: -SW / 2 - BZ, top: -SH / 2 - BZ, width: SW + BZ * 2, height: SH + BZ * 2, borderRadius: 66, background: '#0B0B0C', boxShadow: 'inset 0 0 0 1.5px #7C868C, 0 30px 70px rgba(0,0,0,.5)'}} />
        <div style={{position: 'absolute', left: -SW / 2, top: -SH / 2, width: SW, height: SH, borderRadius: 55, overflow: 'hidden', background: '#000'}}>
          {/* 첫 화면: 제품 게시물 */}
          <AbsoluteFill style={{background: '#F4F8FA', color: c.ink, transform: `translateY(${-swipe * 100}%)`}}>
            <div style={{position: 'absolute', left: 24, top: 74, display: 'flex', alignItems: 'center', gap: 12, fontSize: 25, fontWeight: 700}}>
              <div style={{width: 46, height: 46, borderRadius: 23, background: '#0B5F5F', overflow: 'hidden'}}><Img src={staticFile('svg/hello-white.svg')} style={{width: 46, height: 46}} /></div>Hello Clear
            </div>
            <div style={{position: 'absolute', left: 0, top: 140, width: SW, height: 470, background: 'radial-gradient(circle at 50% 45%, #1D4C61, #07121B)', overflow: 'hidden'}}>
              <Pic src="showcase/case-open.png" style={{width: 640, left: -124, top: -12}} />
            </div>
            <Heart size={42} color="#0B5F5F" style={{position: 'absolute', left: 20, top: 628}} />
            <div style={{position: 'absolute', left: 24, top: 684, fontSize: 25, fontWeight: 600, lineHeight: 1.4, letterSpacing: '-0.02em'}}>속까지 투명한 무선 이어폰</div>
          </AbsoluteFill>
          <AbsoluteFill style={{transform: `translateY(${(1 - swipe) * 100}%)`, background: '#04080C'}}>
            <Sequence from={SWIPE} layout="none">
              {reelVideo ? (
                <>
                  {video({width: SH * 16 / 9, height: SH, left: (SW - SH * 16 / 9) / 2, top: 0, filter: 'blur(26px) brightness(.55)', opacity: 1 - turn})}
                  <div style={{position: 'absolute', left: SW / 2, top: SH / 2, width: 0, height: 0, transform: `rotate(${90 * turn}deg)`}}>
                    {(() => { const w = interpolate(turn, [0, 1], [SW, SW * 16 / 9]); return video({width: w, height: w * 9 / 16, left: -w / 2, top: -w * 9 / 32}); })()}
                  </div>
                </>
              ) : <ImageReel />}
            </Sequence>
          </AbsoluteFill>
          <div style={{position: 'absolute', left: (SW - 110) / 2, top: 12, width: 110, height: 32, borderRadius: 16, background: '#000'}} />
          <div style={{position: 'absolute', left: SW / 2 - 28, top: 620 - swipe * 330, width: 56, height: 56, borderRadius: 28, background: 'rgba(255,255,255,.55)', border: '2px solid rgba(10,30,40,.35)', boxSizing: 'border-box', opacity: finger}} />
        </div>
      </div>
    </Scene>
  );
};

export const SiteScene: React.FC = () => {
  const f = useCurrentFrame(), {fps} = useVideoConfig();
  // X Follow Card의 튀어 오름, 층별 등장, 커서 클릭
  const s = spring({frame: f, fps, config: {damping: 12, stiffness: 120, mass: 0.8}});
  const lay = (g: number) => blurIn(f, 14 + g * 3, 8);
  const click = 72, bx = 1390, by = 655;
  const cursor = useCursorPath([{at: 0, x: 1560, y: 860}, {at: 40, x: 1560, y: 860}, {at: click, x: bx, y: by + 14, duration: 32, click: true, easing: 'inOut'}, {at: click + 40, x: bx, y: by + 14}]);
  const on = ramp(f, click, click + 10, Easing.linear);
  return (
    <Scene>
      <div style={{position: 'absolute', left: 350, top: 130, width: 1220, height: 820, borderRadius: 40, overflow: 'hidden', background: '#F6FAFB', color: c.ink, transform: `translateY(${(1 - s) * 90}px) scale(${0.9 + 0.1 * s})`, transformOrigin: 'center top', boxShadow: '0 40px 90px rgba(0,0,0,.45)'}}>
        <div style={{position: 'absolute', inset: '0 0 auto', height: 400, overflow: 'hidden', background: 'radial-gradient(circle at 62% 40%, #235A70, #07121B 75%)', ...lay(0)}}>
          <Pic src="showcase/case-open.png" style={{width: 760, left: 420, top: -92}} />
        </div>
        <div style={{position: 'absolute', left: 64, top: 300, width: 190, height: 190, borderRadius: 95, background: '#0B5F5F', border: '8px solid #F6FAFB', overflow: 'hidden', ...lay(1)}}><Img src={staticFile('svg/hello-white.svg')} style={{width: 190, height: 190}} /></div>
        <div style={{position: 'absolute', left: 64, top: 510, fontSize: 76, fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1.1, ...lay(2)}}>{text.name}</div>
        <div style={{position: 'absolute', left: 64, top: 608, fontSize: 44, fontWeight: 500, letterSpacing: '-0.02em', color: '#3C525E', ...lay(3)}}>{text.hero}</div>
        <div style={{position: 'absolute', left: 64, top: 700, display: 'flex', alignItems: 'center', gap: 24, ...lay(4)}}>
          <span style={{fontSize: 46, fontWeight: 700, letterSpacing: '-0.02em', color: '#0B5F5F'}}>{text.site}</span>
          <span style={{fontSize: 38, fontWeight: 700, background: c.gold, color: c.ink, padding: '8px 24px', borderRadius: 12}}>{text.siteNote}</span>
        </div>
      </div>
      <div style={{position: 'absolute', left: bx - 150, top: by - 48, width: 300, height: 96, borderRadius: 48, boxSizing: 'border-box', fontSize: 40, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', letterSpacing: '-0.02em',
        background: on > 0.5 ? '#F6FAFB' : '#0B5F5F', color: on > 0.5 ? '#0B5F5F' : '#fff', border: '3px solid #0B5F5F', ...lay(6), scale: String(0.9 + 0.1 * (cursor.pressScale ?? 1))}}>{on > 0.5 ? '시안 열림' : '둘러보기'}</div>
      <div style={{position: 'absolute', left: 0, top: 0, transform: `translate(${bx}px, ${by}px) scale(2.2) translate(${-bx}px, ${-by}px)`}}><Cursor variant="pointer" rippleColor="#0B5F5F" style={cursor} /></div>
    </Scene>
  );
};

const bubble = makeCallout({width: 600, height: 250, pointerLength: 62, pointerBaseWidth: 110, pointerPosition: 0.3, pointerDirection: 'down', cornerRadius: 45});
export const PriceScene: React.FC = () => {
  const f = useCurrentFrame(), {fps} = useVideoConfig();
  const SWAP = 74;
  const first = 1 - ramp(f, SWAP - 8, SWAP, Easing.linear), g = f - SWAP;
  const pop = spring({frame: f - 4, fps, config: {damping: 13, stiffness: 160}});
  const wiggle = interpolate(f - 10, [0, 7, 14, 20, 26], [0, 10, -7, 3, 0], {...clamp, easing: Easing.inOut(Easing.quad)});
  const btn = spring({frame: g - 22, fps, config: {damping: 14}});
  return (
    <Scene out={false}>
      <Pic src={`showcase/case/${String(Math.min(f, 149)).padStart(3, '0')}.webp`} style={{width: 1300, left: 770, top: -10 + Math.sin(f / 18) * 6, opacity: ramp(f, 0, 14)}} />
      {first > 0 && (
        <AbsoluteFill style={{opacity: first}}>
          <div style={{position: 'absolute', left: 150, top: 150, width: 600, height: 312, transform: `rotate(${wiggle}deg) scale(${pop})`, transformOrigin: '30% 100%'}}>
            <svg viewBox={`0 0 ${bubble.width} ${bubble.height}`} width={bubble.width} height={bubble.height} style={{position: 'absolute', overflow: 'visible'}}><path d={bubble.path} fill={c.orange} /></svg>
            <div style={{position: 'absolute', width: 600, height: 250, display: 'flex', alignItems: 'center', justifyContent: 'center', color: c.ink, fontSize: 122, fontWeight: 900, letterSpacing: '-0.05em'}}>{discount}% 할인</div>
          </div>
          <div style={{position: 'absolute', left: 156, top: 520, fontSize: 68, fontWeight: 600, color: c.sub, letterSpacing: '-0.02em', ...rise(f, 16)}}>
            정가 <span style={{position: 'relative'}}>{won(list)}<span style={{position: 'absolute', left: 0, top: '52%', height: 6, width: `${ramp(f, 28, 40) * 100}%`, background: c.orange}} /></span>
          </div>
          <div style={{position: 'absolute', left: 150, top: 616, fontSize: 178, fontWeight: 900, color: c.text, letterSpacing: '-0.05em', lineHeight: 1.1, ...rise(f, 32)}}>{won(sale)}</div>
          <div style={{position: 'absolute', left: 156, top: 860, fontSize: 46, fontWeight: 600, color: c.gold, letterSpacing: '-0.02em', ...rise(f, 16)}}>{text.priceNote}</div>
        </AbsoluteFill>
      )}
      {g >= 0 && (
        <>
          <div style={{position: 'absolute', left: 14, top: -55, width: 1000, height: 1000, ...rise(g, 0)}}>
            <Img src={staticFile('svg/hello-white.svg')} style={{position: 'absolute', width: 1000, height: 1000, clipPath: 'inset(0 0 36.6% 0)'}} />
            <svg viewBox="0 0 1000 1000" style={{position: 'absolute', inset: 0}}>
              {g > 10 && <path d="M 374 662 Q 506 726 638 662" pathLength={1} strokeDasharray={`${ramp(g, 10, 28, Easing.inOut(Easing.cubic))} 2`} fill="none" stroke={c.orange} strokeWidth={26} strokeLinecap="round" />}
            </svg>
          </div>
          <div style={{position: 'absolute', left: 150, top: 690, fontSize: 70, fontWeight: 600, color: c.text, letterSpacing: '-0.03em', ...rise(g, 12)}}>{text.end}</div>
          <div style={{position: 'absolute', left: 150, top: 830, padding: '32px 64px', borderRadius: 999, background: c.cyan, color: c.ink, fontSize: 56, fontWeight: 800, letterSpacing: '-0.03em', opacity: Math.min(1, Math.max(0, btn)), transform: `scale(${(0.85 + 0.15 * btn) * (1 + 0.02 * Math.sin(Math.max(0, g - 40) / 6))})`, transformOrigin: 'left center'}}>{text.cta}</div>
        </>
      )}
    </Scene>
  );
};
