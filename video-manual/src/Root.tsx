import './fonts';
import React from 'react';
import { Composition } from 'remotion';
import { TransitionSeries, linearTiming } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { cardIn, diveIn } from './components/transitions';
import { FPS, W, H } from './theme';
import { partFrames, cardFrames, CHAPTERS, XFADE } from './timing';
import { ChapterCard } from './scenes/ChapterCard';
import { Thumbnail } from './Thumbnail';
import { TikTok, TikTokCover } from './TikTok';
import { FULL_FRAMES } from './timeline';
import { Part1 } from './scenes/Part1';
import { Part2 } from './scenes/Part2';
import { Part3 } from './scenes/Part3';
import { Part4 } from './scenes/Part4';
import { Part5 } from './scenes/Part5';
import { Part6 } from './scenes/Part6';
import { Part7 } from './scenes/Part7';

const PARTS = [Part1, Part2, Part3, Part4, Part5, Part6, Part7];
const X = Math.round(XFADE * FPS);
const XC = Math.round(0.6 * FPS); // card in / dive out

// Timeline: Part1, [card 2], Part2, [card 3], Part3 ... [card 6], Part6, Part7
type Item = { key: string; frames: number; el: React.ReactNode; into?: 'card' | 'dive' | 'fade' };
const ITEMS: Item[] = [];
PARTS.forEach((P, i) => {
  const ci = CHAPTERS.findIndex((c) => c.part === i + 1);
  if (ci >= 0) {
    ITEMS.push({ key: `c${i + 1}`, frames: cardFrames(ci), el: <ChapterCard idx={ci} />, into: 'card' });
    ITEMS.push({ key: `p${i + 1}`, frames: partFrames(i), el: <P />, into: 'dive' });
  } else {
    ITEMS.push({ key: `p${i + 1}`, frames: partFrames(i), el: <P />, into: i === 0 ? undefined : 'fade' });
  }
});
const overlap = (it: Item) => (it.into === 'fade' ? X : it.into ? XC : 0);
const TOTAL = ITEMS.reduce((s, it) => s + it.frames - overlap(it), 0);
const present = (k: Item['into']) => (k === 'card' ? cardIn() : k === 'dive' ? diveIn() : fade()) as ReturnType<typeof fade>;

const Manual: React.FC = () => (
  <TransitionSeries>
    {ITEMS.map((it) => (
      <React.Fragment key={it.key}>
        {it.into ? <TransitionSeries.Transition presentation={present(it.into)} timing={linearTiming({ durationInFrames: overlap(it) })} /> : null}
        <TransitionSeries.Sequence durationInFrames={it.frames}>{it.el}</TransitionSeries.Sequence>
      </React.Fragment>
    ))}
  </TransitionSeries>
);

if (FULL_FRAMES !== TOTAL) console.warn('timeline.ts out of step with Root', FULL_FRAMES, TOTAL);

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Thumbnail" component={Thumbnail} durationInFrames={1} fps={FPS} width={1280} height={720} />
    <Composition id="TikTok" component={TikTok} durationInFrames={FULL_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="TikTokCover" component={TikTokCover} durationInFrames={1} fps={FPS} width={1080} height={1920} />
    <Composition id="BaghChalManual" component={Manual} durationInFrames={TOTAL} fps={FPS} width={W} height={H} />
    {PARTS.map((P, i) => (
      <Composition key={i} id={`Part${i + 1}`} component={P} durationInFrames={partFrames(i)} fps={FPS} width={W} height={H} />
    ))}
    {CHAPTERS.map((c, i) => (
      <Composition key={`c${i}`} id={`Chapter${c.part}`} component={ChapterCard} defaultProps={{ idx: i }} durationInFrames={cardFrames(i)} fps={FPS} width={W} height={H} />
    ))}
  </>
);
