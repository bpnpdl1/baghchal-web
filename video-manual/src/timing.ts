import { FPS } from './theme';
// Exact voiceover lengths (seconds), measured with ffprobe from public/vo-clean.
export const VO = [12.18, 44.31, 33.9, 47.89, 39.15, 29.12, 27.6];
export const LEAD = 0.7; // silence before the voice starts in each part
export const TAIL = 0.9; // breathing room after the voice ends
export const XFADE = 0.5; // transition overlap between parts
export const partFrames = (i: number) => Math.round((LEAD + VO[i] + TAIL) * FPS);
export const sec = (s: number) => Math.round(s * FPS);

// Spoken chapter cards before parts 2–6 (public/vo-titles/partN.wav).
// vo = clip length, at = when the title words start (after the kicker word).
export const CHAPTERS = [
  { part: 2, vo: 1.38, at: 0.0, kicker: '', roman: 'Khel ko setup ra niyam', deva: 'खेलको सेटअप र नियम', short: 'Setup ra niyam' },
  { part: 3, vo: 1.55, at: 0.32, kicker: 'Aba...', roman: 'Bakhra rakhne tarika', deva: 'बाख्रा राख्ने तरिका', short: 'Bakhra rakhne' },
  { part: 4, vo: 1.73, at: 0.0, kicker: '', roman: 'Bagh ko chaal ra khane tarika', deva: 'बाघको चाल र खाने तरिका', short: 'Bagh ko chaal' },
  { part: 5, vo: 1.6, at: 0.32, kicker: 'Aba...', roman: 'Bakhra sarne tarika', deva: 'बाख्रा सार्ने तरिका', short: 'Bakhra sarne' },
  { part: 6, vo: 1.92, at: 0.82, kicker: 'Ra antim ma...', roman: 'Khel kasari jitne?', deva: 'खेल कसरी जित्ने?', short: 'Kasari jitne?' },
];
export const CARD_TAIL = 1.3;
export const cardFrames = (i: number) => Math.round((LEAD + CHAPTERS[i].vo + CARD_TAIL) * FPS);
