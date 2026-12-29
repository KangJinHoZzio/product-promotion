// 시험 컷 뽑기: node scripts/showcase-stills.mjs <출력 폴더> <프레임,프레임,...> [--no-video]
import {bundle} from '@remotion/bundler';
import {openBrowser, renderStill, selectComposition} from '@remotion/renderer';
import {mkdirSync} from 'node:fs';
const [out, list, flag] = process.argv.slice(2);
mkdirSync(out, {recursive: true});
const serveUrl = await bundle({entryPoint: 'src/index.ts'});
const inputProps = flag ? {reelVideo: null} : {};
const chromiumOptions = {gl: 'angle'};
const browser = await openBrowser('chrome', {chromiumOptions});
const composition = await selectComposition({serveUrl, id: 'HelloClearShowcase', inputProps, puppeteerInstance: browser});
const frames = list.split(',').map(Number);
const work = async () => { while (frames.length) { const frame = frames.shift();
  await renderStill({serveUrl, composition, frame, inputProps, chromiumOptions, puppeteerInstance: browser, output: `${out}/${String(frame).padStart(4, '0')}.png`, onBrowserLog: (l) => l.type === 'error' && console.log(frame, l.text)}); } };
await Promise.all([work(), work(), work()]);
await browser.close({silent: true});
