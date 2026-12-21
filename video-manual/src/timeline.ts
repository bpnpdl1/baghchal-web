import { CHAPTERS, partFrames, cardFrames, XFADE, LEAD } from './timing';
import { FPS } from './theme';

// Where each part and chapter card starts in the full video (frames), so it
// matches the TransitionSeries in Root.tsx (card in / dive out = 0.6 s, fade = XFADE).
const X = Math.round(XFADE * FPS);
const XC = Math.round(0.6 * FPS);

export type Seg = { kind: 'part' | 'card'; part: number; start: number; frames: number };
export const SEGS: Seg[] = [];
let f = 0;
for (let i = 0; i < 7; i++) {
  const part = i + 1;
  const ci = CHAPTERS.findIndex((c) => c.part === part);
  if (ci >= 0) {
    f -= XC;
    SEGS.push({ kind: 'card', part, start: f, frames: cardFrames(ci) });
    f += cardFrames(ci) - XC;
  } else if (i > 0) {
    f -= X;
  }
  SEGS.push({ kind: 'part', part, start: f, frames: partFrames(i) });
  f += partFrames(i);
}
export const FULL_FRAMES = f;

/** Seconds into the full video where a part's voice time `t` falls. */
export const voiceToGlobal = (part: number, t: number) => {
  const s = SEGS.find((x) => x.kind === 'part' && x.part === part)!;
  return s.start / FPS + LEAD + t;
};
