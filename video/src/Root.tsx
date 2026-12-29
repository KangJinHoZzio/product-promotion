import {Composition} from 'remotion';
import {HelloClear10} from './HelloClear10';
import {HelloClear30} from './HelloClear30';
import {HelloClearShowcase, total} from './showcase/HelloClearShowcase';

export const Root: React.FC = () => (
  <>
    <Composition id="HelloClear10" component={HelloClear10} width={1920} height={1080} fps={30} durationInFrames={300} />
    <Composition id="HelloClear30" component={HelloClear30} width={1920} height={1080} fps={30} durationInFrames={900} />
    <Composition id="HelloClearShowcase" component={HelloClearShowcase} width={1920} height={1080} fps={30} durationInFrames={total} defaultProps={{reelVideo: 'reel/hello-clear-10s.mp4'}} />
  </>
);
