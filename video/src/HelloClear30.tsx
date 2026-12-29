import {Audio} from '@remotion/media';
import {AbsoluteFill, Easing, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Clear, End, FONT, Hello, Long, Noise, Open, clamp} from './HelloClear10';
import {Parts, Place} from './NewScenes';
import {color, copy, cut30 as cut} from './copy';

// 어두운 거리에서 밝은 장면으로 원이 퍼지며 넘어간다
const Reveal: React.FC<{children: React.ReactNode}> = ({children}) => {
  const r = interpolate(useCurrentFrame(), [0, 11], [0, 125], {...clamp, easing: Easing.inOut(Easing.quad)});
  return <AbsoluteFill style={{clipPath: `circle(${r}% at 50% 50%)`}}>{children}</AbsoluteFill>;
};

export const HelloClear30: React.FC = () => {
  const f = useCurrentFrame();
  const dark = f < cut.clear + 6 || (f >= cut.places && f < cut.parts + 8);
  return (
    <Long.Provider value>
      <AbsoluteFill style={{fontFamily: FONT, backgroundColor: '#04080c', wordBreak: 'keep-all'}}>
        <Audio src={staticFile('score-30.wav')} />
        <Sequence name="1 소음" durationInFrames={cut.hello}><Noise /></Sequence>
        <Sequence name="2 Hello" from={cut.hello} durationInFrames={cut.clear + 11 - cut.hello}><Hello /></Sequence>
        <Sequence name="3 맑은 소리" from={cut.clear} durationInFrames={cut.places - cut.clear}><Clear /></Sequence>
        {copy.places.map((label, i) => (
          <Sequence key={label} name={`4 ${label}`} from={cut.places + i * 60} durationInFrames={i === 2 ? 71 : 60}><Place n={61 + i} label={label} /></Sequence>
        ))}
        <Sequence name="5 부품" from={cut.parts} durationInFrames={cut.open - cut.parts}><Reveal><Parts /></Reveal></Sequence>
        <Sequence name="6 케이스" from={cut.open} durationInFrames={cut.end - cut.open}><Open /></Sequence>
        <Sequence name="7 마무리" from={cut.end}><End /></Sequence>
        <div style={{position: 'absolute', left: 56, top: 44, fontSize: 34, fontWeight: 600, color: dark ? '#fff' : color.ink, textShadow: dark ? '0 1px 10px rgba(0,0,0,.7)' : undefined}}>{copy.notice}</div>
      </AbsoluteFill>
    </Long.Provider>
  );
};
