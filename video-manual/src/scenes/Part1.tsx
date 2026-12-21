import React from 'react';
import { AbsoluteFill, Img, staticFile, useVideoConfig } from 'remotion';
import { C, F } from '../theme';
import { useT, ramp, springAt, window01 } from '../components/hooks';
import { Captions, Note } from '../components/Text';
import { Coach, Voice } from '../components/Stage';
import { Sfx } from '../components/Pieces';

export const LINES: [number, number, string][] = [
  [0.05, 1.9, 'Namaste sathi haru!'],
  [2.0, 6.05, 'Aaja ma tapaai lai hamro purano khel *BaghChal*...'],
  [6.3, 12.1, 'ekdam sajilo tarikale kasari khelne bhanera sikaunechhu.'],
];

export const Part1: React.FC = () => {
  const t = useT();
  const { fps } = useVideoConfig();
  const push = 1.04 + ramp(t, -0.7, 13, 0, 0.1, (x) => x);
  const logo = springAt(t, 5.1, fps, { damping: 10, stiffness: 150 });
  const title = window01(t, 5.35);
  const titleSp = springAt(t, 5.35, fps, { damping: 16 });
  const deva = window01(t, 6.2);
  const phone = springAt(t, 6.6, fps, { damping: 15, stiffness: 90 });
  return (
    <AbsoluteFill style={{ background: C.woodDark }}>
      {/* painted scene, slow push-in */}
      <AbsoluteFill style={{ transform: `scale(${push}) translateX(${-ramp(t, -0.7, 13, 0, 30, (x) => x)}px)` }}>
        <Img src={staticFile('img/bagchal.png')} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(30,14,4,0.88) 0%, rgba(30,14,4,0.62) 42%, rgba(30,14,4,0.1) 75%, rgba(30,14,4,0.35) 100%)' }} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 50%, transparent 50%, rgba(20,8,2,0.6) 100%)' }} />

      <Note x={120} y={150} at={0.0} size={96} color={C.marigoldLight} rotate={-4} w={900}>Namaste sathi haru!</Note>

      {/* logo + title */}
      <div style={{ position: 'absolute', left: 120, top: 330, display: 'flex', alignItems: 'center', gap: 40 }}>
        <div style={{ width: 210, height: 210, borderRadius: 46, overflow: 'hidden', transform: `scale(${logo}) rotate(${(1 - logo) * -20}deg)`, boxShadow: '0 20px 40px rgba(0,0,0,0.5)', opacity: logo > 0.01 ? 1 : 0 }}>
          <Img src={staticFile('img/logo.webp')} style={{ width: 226, height: 226, margin: -8 }} />
        </div>
        <div style={{ opacity: title, transform: `translateX(${(1 - titleSp) * 40}px)` }}>
          <div style={{ fontFamily: F.display, fontWeight: 800, fontSize: 150, color: C.cream, lineHeight: 0.95, letterSpacing: -3, textShadow: '0 6px 20px rgba(0,0,0,0.45)' }}>BaghChal</div>
          <div style={{ fontFamily: F.deva, fontWeight: 600, fontSize: 46, color: C.brassLight, marginTop: 10, opacity: deva }}>बाघको चाल कि बाख्राको जाल?</div>
        </div>
      </div>

      <Note x={130} y={620} at={8.3} size={62} color={C.cream} rotate={-1.5} w={900}>Kasari khelne? <span style={{ color: C.marigoldLight }}>— ekdam sajilo!</span></Note>

      {/* the real app, in a phone */}
      <div style={{ position: 'absolute', left: 1330, top: 110, width: 400, height: 790, borderRadius: 56, background: '#111', padding: 14, boxShadow: '0 30px 60px rgba(0,0,0,0.55)', opacity: phone > 0.01 ? 1 : 0, transform: `translateY(${(1 - phone) * 700}px) rotate(${4 - phone * 1}deg)` }}>
        <div style={{ width: '100%', height: '100%', borderRadius: 44, overflow: 'hidden' }}>
          <Img src={staticFile('img/app-home-screen.webp')} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>
      </div>

      <Coach who="tiger" pose="right" x={880} y={640} h={420} at={0.3} talk={[[0.05, 12]]} />
      <Coach who="goat" pose="left" x={1080} y={660} h={400} at={0.55} />

      <Sfx at={5.15} src="sfx/tok.wav" vol={0.5} />
      <Sfx at={6.7} src="sfx/swish.wav" vol={0.4} />
      <Captions lines={LINES} />
      <Voice part={1} />
    </AbsoluteFill>
  );
};
