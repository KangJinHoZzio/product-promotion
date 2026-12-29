import {Audio} from '@remotion/media';
import {AbsoluteFill, Sequence, staticFile} from 'remotion';
import {FONT} from '../HelloClear10';
import {ChartScene, FeatureScene, HeroScene, NameScene, PlacesScene} from './ScenesA';
import {LikesScene, PartsScene, PhoneScene, PriceScene, SiteScene} from './ScenesB';
import {c, len, text} from './data';
import {Bg} from './ui';

/** reelVideo: public 폴더 안의 영상 경로. null이면 제품 이미지로 만든 세로 영상을 쓴다. */
export type ShowcaseProps = {reelVideo: string | null};
export const total = len.reduce((a, b) => a + b, 0);

export const HelloClearShowcase: React.FC<ShowcaseProps> = ({reelVideo}) => {
  const scenes: [string, React.ReactNode][] = [
    ['1 제품명', <NameScene />], ['2 빛줄기', <HeroScene />], ['3 아이콘', <FeatureScene />], ['4 차트', <ChartScene />], ['5 장소', <PlacesScene />],
    ['6 제품 구성', <PartsScene />], ['7 좋아요', <LikesScene />], ['8 스마트폰', <PhoneScene reelVideo={reelVideo} />], ['9 사이트', <SiteScene />], ['10 가격과 마무리', <PriceScene />],
  ];
  return (
    <AbsoluteFill style={{fontFamily: FONT, backgroundColor: c.bg, wordBreak: 'keep-all'}}>
      <Bg />
      <Audio src={staticFile('score-45.wav')} />
      {scenes.map(([name, node], i) => (
        <Sequence key={name} name={name} from={len.slice(0, i).reduce((a, b) => a + b, 0)} durationInFrames={len[i]}>{node}</Sequence>
      ))}
      <div style={{position: 'absolute', left: 56, top: 44, fontSize: 34, fontWeight: 600, color: 'rgba(255,255,255,.85)'}}>{text.notice}</div>
    </AbsoluteFill>
  );
};
