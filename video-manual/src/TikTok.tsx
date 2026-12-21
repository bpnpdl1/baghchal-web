import React from 'react';
import { AbsoluteFill, Img, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig, spring, interpolate } from 'remotion';
import { C, F } from './theme';
import { CHAPTERS } from './timing';
import { SEGS, voiceToGlobal } from './timeline';
import { Rich } from './components/Text';
import { Token } from './components/Pieces';
import { LINES as L1 } from './scenes/Part1';
import { LINES as L2 } from './scenes/Part2';
import { LINES as L3 } from './scenes/Part3';
import { LINES as L4 } from './scenes/Part4';
import { LINES as L5 } from './scenes/Part5';
import { LINES as L6 } from './scenes/Part6';
import { LINES as L7 } from './scenes/Part7';

// Vertical 1080×1920 version of the finished 16:9 video, for TikTok / Reels / Shorts.
// Keeps clear of TikTok's own UI: top tabs (~0–180), right-hand buttons (x > 900), caption area (y > 1600).

const VIDEO_TOP = 640;
const CROP_H = 972; // source rows kept: drops the small burned-in subtitle strip
const SCALE = 1080 / 1920;

// All captions on one global clock (seconds into the full video).
const ALL: [number, number, string][] = [L1, L2, L3, L4, L5, L6, L7].flatMap((lines, i) =>
  lines.map(([a, b, s]) => [voiceToGlobal(i + 1, a), voiceToGlobal(i + 1, b), s] as [number, number, string]),
);
// Spoken chapter titles get a caption too.
for (const s of SEGS) {
  if (s.kind !== 'card') continue;
  const ch = CHAPTERS.find((c) => c.part === s.part)!;
  const a = s.start / 30 + 0.7;
  ALL.push([a, a + ch.vo, (ch.kicker ? ch.kicker.replace('...', ', ') : '') + `*${ch.roman}*`]);
}

const STOPS = [
  { name: 'Intro', at: 0 },
  ...CHAPTERS.map((c) => ({ name: c.roman, at: SEGS.find((s) => s.kind === 'card' && s.part === c.part)!.start / 30 })),
  { name: 'Aba khelnus!', at: SEGS.find((s) => s.kind === 'part' && s.part === 7)!.start / 30 },
];

const CaptionBox: React.FC<{ T: number }> = ({ T }) => {
  const cur = ALL.find(([a, b]) => T >= a - 0.1 && T < b + 0.25);
  if (!cur) return null;
  const [a, b, text] = cur;
  const o = Math.min(interpolate(T, [a - 0.1, a + 0.1], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }), interpolate(T, [b + 0.05, b + 0.25], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
  return (
    <div style={{ position: 'absolute', left: 50, width: 860, top: VIDEO_TOP + CROP_H * SCALE + 40, opacity: o }}>
      <div style={{ display: 'inline-block', padding: '14px 26px 10px', borderRadius: 18, background: 'rgba(20,9,3,0.75)', color: C.cream, fontFamily: F.ui, fontWeight: 700, fontSize: 50, lineHeight: 1.18, boxShadow: '0 10px 24px rgba(0,0,0,0.35)' }}>
        <Rich text={text} />
      </div>
    </div>
  );
};

const ChapterRoad: React.FC<{ T: number; total: number }> = ({ T }) => {
  const { fps } = useVideoConfig();
  let idx = 0;
  STOPS.forEach((s, i) => { if (T >= s.at) idx = i; });
  const pop = spring({ frame: Math.round((T - STOPS[idx].at) * fps), fps, config: { damping: 13, stiffness: 150 } });
  const x0 = 80, x1 = 860, y = 1625;
  const xs = STOPS.map((_, i) => x0 + ((x1 - x0) * i) / (STOPS.length - 1));
  const next = STOPS[idx + 1]?.at ?? STOPS[idx].at + 30;
  const p = Math.min(1, (T - STOPS[idx].at) / (next - STOPS[idx].at));
  const gx = xs[idx] + ((xs[idx + 1] ?? xs[idx]) - xs[idx]) * p;
  return (
    <>
      <div style={{ position: 'absolute', left: x0, top: y - 172, width: 820, opacity: pop, transform: `translateY(${(1 - pop) * 20}px)`, fontFamily: F.display, fontWeight: 800, fontSize: 52, color: C.marigoldLight, whiteSpace: 'nowrap' }}>
        {STOPS[idx].name}
      </div>
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        <path d={`M ${x0} ${y} H ${x1}`} stroke={C.cream} strokeOpacity={0.25} strokeWidth={6} strokeDasharray="3 14" strokeLinecap="round" />
        <path d={`M ${x0} ${y} H ${gx}`} stroke={C.brass} strokeWidth={8} strokeLinecap="round" />
        {xs.map((x, i) => (
          <circle key={i} cx={x} cy={y} r={i === idx ? 17 : 12} fill={i <= idx ? (i === idx ? C.sindoor : C.brass) : 'none'} stroke={i <= idx ? C.brassLight : 'rgba(247,236,216,0.45)'} strokeWidth={4} strokeDasharray={i <= idx ? undefined : '4 5'} />
        ))}
      </svg>
      <div style={{ position: 'absolute', left: gx - 30, top: y - 74 - Math.abs(Math.sin(T * 3)) * 6 }}>
        <Token kind="goat" size={60} />
      </div>
    </>
  );
};

const Header: React.FC = () => (
  <div style={{ position: 'absolute', left: 60, top: 210, width: 900 }}>
    <div style={{ display: 'inline-block', background: C.marigold, color: C.woodDark, fontFamily: F.ui, fontWeight: 800, fontSize: 36, padding: '4px 22px 0', borderRadius: 10, transform: 'rotate(-2deg)' }}>HOW TO PLAY</div>
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 24, marginTop: 14 }}>
      <div style={{ fontFamily: F.display, fontWeight: 800, fontSize: 132, lineHeight: 0.95, color: C.cream, letterSpacing: -3, textShadow: '0 7px 0 rgba(0,0,0,0.3)' }}>BaghChal</div>
      <div style={{ width: 96, height: 96, borderRadius: 22, overflow: 'hidden', border: `3px solid ${C.brassLight}`, marginBottom: 10, boxShadow: '0 8px 18px rgba(0,0,0,0.45)' }}>
        <Img src={staticFile('img/logo.webp')} style={{ width: 104, height: 104, margin: -4 }} />
      </div>
    </div>
    <div style={{ fontFamily: F.display, fontWeight: 800, fontSize: 80, color: C.marigoldLight, letterSpacing: -1, marginTop: 4 }}>Kasari khelne?</div>
    <div style={{ fontFamily: F.deva, fontWeight: 700, fontSize: 44, color: C.brassLight, marginTop: 2 }}>बाघचाल कसरी खेल्ने?</div>
  </div>
);

const Backdrop: React.FC = () => (
  <>
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 38%, ${C.woodLight} 0%, ${C.wood} 45%, ${C.woodDark} 100%)` }} />
    <AbsoluteFill style={{ background: 'repeating-linear-gradient(92deg, rgba(0,0,0,0.05) 0px, rgba(0,0,0,0) 3px, rgba(255,220,170,0.03) 7px, rgba(0,0,0,0) 12px)' }} />
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(15,6,2,0.55) 100%)' }} />
  </>
);

export const TikTok: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const T = frame / fps;
  return (
    <AbsoluteFill>
      <Backdrop />
      <Header />
      <div style={{ position: 'absolute', left: 0, top: VIDEO_TOP, width: 1080, height: CROP_H * SCALE, overflow: 'hidden', boxShadow: '0 20px 50px rgba(0,0,0,0.55)', borderTop: `4px solid ${C.brass}`, borderBottom: `4px solid ${C.brass}` }}>
        <OffthreadVideo src={staticFile('render/full.mp4')} style={{ width: 1080, height: 1080 * (1080 / 1920) }} />
      </div>
      <CaptionBox T={T} />
      <ChapterRoad T={T} total={0} />
    </AbsoluteFill>
  );
};

/** Vertical cover image for TikTok (1080×1920). */
export const TikTokCover: React.FC = () => (
  <AbsoluteFill style={{ overflow: 'hidden' }}>
    <Img src={staticFile('img/bagchal.png')} style={{ position: 'absolute', left: -560, top: 820, width: 2200, height: 1240, objectFit: 'cover' }} />
    <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(30,14,4,1) 0%, rgba(30,14,4,0.96) 40%, rgba(30,14,4,0.35) 62%, rgba(30,14,4,0.15) 80%, rgba(30,14,4,0.6) 100%)' }} />
    <div style={{ position: 'absolute', left: 70, top: 230, width: 940 }}>
      <div style={{ display: 'inline-block', background: C.marigold, color: C.woodDark, fontFamily: F.ui, fontWeight: 800, fontSize: 50, padding: '6px 28px 0', borderRadius: 12, transform: 'rotate(-2deg)' }}>HOW TO PLAY</div>
      <div style={{ fontFamily: F.display, fontWeight: 800, fontSize: 200, lineHeight: 0.95, color: C.cream, letterSpacing: -5, marginTop: 26, textShadow: '0 9px 0 rgba(0,0,0,0.35)' }}>BaghChal</div>
      <div style={{ fontFamily: F.display, fontWeight: 800, fontSize: 124, lineHeight: 1, color: C.marigoldLight, letterSpacing: -2, marginTop: 8 }}>Kasari khelne?</div>
      <svg width={760} height={36} style={{ display: 'block', marginTop: 8 }}><path d="M 8 20 C 240 4, 480 30, 750 12" stroke={C.sindoor} strokeWidth={14} fill="none" strokeLinecap="round" /></svg>
      <div style={{ fontFamily: F.deva, fontWeight: 700, fontSize: 70, color: C.brassLight, marginTop: 16 }}>बाघचाल कसरी खेल्ने?</div>
    </div>
    <div style={{ position: 'absolute', left: 470, top: 880, transform: 'rotate(6deg)', border: `7px solid ${C.sindoor}`, borderRadius: 16, padding: '8px 26px 0', background: 'rgba(251,243,226,0.96)', color: C.sindoor, fontFamily: F.display, fontWeight: 800, fontSize: 54, boxShadow: '0 12px 24px rgba(0,0,0,0.45)', whiteSpace: 'nowrap' }}>EKDAM SAJILO!</div>
    <Img src={staticFile('img/coach-tiger-right.png')} style={{ position: 'absolute', left: 20, top: 1020, height: 780, filter: 'drop-shadow(0 20px 20px rgba(0,0,0,0.55))' }} />
    <Img src={staticFile('img/coach-goat-left.png')} style={{ position: 'absolute', left: 520, top: 1090, height: 700, filter: 'drop-shadow(0 20px 20px rgba(0,0,0,0.55))' }} />
  </AbsoluteFill>
);
