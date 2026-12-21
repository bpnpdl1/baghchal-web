import React from 'react';
import { AbsoluteFill, Img, staticFile, useVideoConfig } from 'remotion';
import { C, F } from '../theme';
import { useT, ramp, springAt, window01 } from '../components/hooks';
import { Captions, Note } from '../components/Text';
import { Paper } from '../components/Paper';
import { Coach, Voice } from '../components/Stage';
import { Sfx, Token } from '../components/Pieces';

export const LINES: [number, number, string][] = [
  [0.05, 4.9, 'La, aba tapaai pani *BaghChal* khelna ko lagi tayar hunuhunchha!'],
  [5.4, 9.95, 'Khelna ekdam sajilo, ra *dimag lagaune* khel chha.'],
  [10.15, 14.4, 'Ahile nai *Play Store* ma gayera BaghChal download garnus...'],
  [14.65, 20.45, 'athawa hamro website *baghchal.tech* ma gayera online khelnus!'],
  [20.68, 22.85, 'Aafna *sathi haru* sanga khelnus...'],
  [22.89, 25.6, 'ra kasto lagyo, *review dinus*!'],
  [26.24, 27.5, '*Dhanyabad!*'],
];

const Stars: React.FC<{ at: number }> = ({ at }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  return (
    <div style={{ display: 'flex', gap: 10 }}>
      {[0, 1, 2, 3, 4].map((i) => {
        const s = springAt(t, at + i * 0.12, fps, { damping: 8, stiffness: 200 });
        return (
          <svg key={i} width={58} height={58} viewBox="0 0 24 24" style={{ transform: `scale(${s}) rotate(${(1 - s) * 90}deg)` }}>
            <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill={C.marigold} stroke={C.brassDark} strokeWidth={1.2} strokeLinejoin="round" />
          </svg>
        );
      })}
    </div>
  );
};

export const Part7: React.FC = () => {
  const t = useT();
  const { fps } = useVideoConfig();
  const logo = springAt(t, 0.1, fps, { damping: 11, stiffness: 140 });
  const phone = springAt(t, 10.2, fps, { damping: 15, stiffness: 90 });
  const badge = springAt(t, 11.0, fps, { damping: 10, stiffness: 160 });
  const web = springAt(t, 15.6, fps, { damping: 10, stiffness: 160 });
  const typed = 'baghchal.tech'.slice(0, Math.floor(ramp(t, 15.9, 17.4, 0, 13, (x) => x)));
  const caret = Math.floor(t * 2.2) % 2 === 0 && t < 18.5;
  const end = window01(t, 26.1);
  return (
    <AbsoluteFill>
      <Paper />
      {/* left column: brand + call to action */}
      <div style={{ position: 'absolute', left: 130, top: 120, display: 'flex', alignItems: 'center', gap: 34 }}>
        <div style={{ width: 170, height: 170, borderRadius: 38, overflow: 'hidden', transform: `scale(${logo}) rotate(${(1 - logo) * -25}deg)`, boxShadow: '0 16px 32px rgba(43,23,9,0.35)' }}>
          <Img src={staticFile('img/logo.webp')} style={{ width: 186, height: 186, margin: -8 }} />
        </div>
        <div style={{ opacity: window01(t, 0.3) }}>
          <div style={{ fontFamily: F.display, fontWeight: 800, fontSize: 120, color: C.ink, lineHeight: 0.95, letterSpacing: -2 }}>BaghChal</div>
          <div style={{ fontFamily: F.deva, fontWeight: 600, fontSize: 40, color: C.woodLight }}>बाघको चाल कि बाख्राको जाल?</div>
        </div>
      </div>
      <Note x={140} y={350} at={1.6} size={66} color={C.sindoor} w={900}>Aba tapaai tayar hunuhunchha!</Note>
      <Note x={140} y={440} at={7.6} size={50} color={C.woodLight} w={900}>sajilo... tara dimag lagaune khel</Note>

      {/* Play Store badge */}
      <div style={{ position: 'absolute', left: 120, top: 560, transform: `scale(${badge}) rotate(${(1 - badge) * 8}deg)`, transformOrigin: 'left center', opacity: badge > 0.01 ? 1 : 0 }}>
        <Img src={staticFile('img/google-play-badge.png')} style={{ width: 430 }} />
      </div>
      {/* website pill */}
      <div style={{ position: 'absolute', left: 150, top: 735, transform: `scale(${web})`, transformOrigin: 'left center', opacity: web > 0.01 ? 1 : 0, display: 'flex', alignItems: 'center', gap: 14, background: '#fffaf0', border: `3px solid ${C.ink}`, borderRadius: 999, padding: '12px 30px', boxShadow: '0 10px 22px rgba(43,23,9,0.2)' }}>
        <svg width={40} height={40} viewBox="0 0 24 24" fill="none" stroke={C.blue} strokeWidth={2}><circle cx="12" cy="12" r="9.5" /><path d="M2.5 12h19M12 2.5c3 3.2 3 15.8 0 19M12 2.5c-3 3.2-3 15.8 0 19" /></svg>
        <span style={{ fontFamily: F.ui, fontWeight: 700, fontSize: 48, color: C.ink, minWidth: 330 }}>{typed}<span style={{ opacity: caret ? 1 : 0, color: C.sindoor }}>|</span></span>
      </div>
      <div style={{ position: 'absolute', left: 140, top: 860, display: 'flex', alignItems: 'center', gap: 22, opacity: window01(t, 22.9) }}>
        <Stars at={23.4} />
        <span style={{ fontFamily: F.hand, fontWeight: 700, fontSize: 56, color: C.ink, transform: 'rotate(-2deg)' }}>review dinus!</span>
      </div>

      {/* phone with the Play Store page */}
      <div style={{ position: 'absolute', left: 1050, top: 90, width: 420, height: 860, borderRadius: 58, background: '#111', padding: 14, boxShadow: '0 30px 60px rgba(43,23,9,0.45)', opacity: phone > 0.01 ? 1 : 0, transform: `translateY(${(1 - phone) * 800}px) rotate(${-3 + phone}deg)` }}>
        <div style={{ width: '100%', height: '100%', borderRadius: 46, overflow: 'hidden', background: '#000' }}>
          <Img src={staticFile('img/playstore.jpeg')} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }} />
        </div>
      </div>

      {/* friends playing together */}
      <Coach who="tiger" pose="right" x={1430} y={560} h={400} at={0.4} talk={[[0.05, 26]]} />
      <Coach who="goat" pose="left" x={1640} y={580} h={380} at={0.7} />
      <div style={{ position: 'absolute', left: 1600, top: 470, opacity: window01(t, 20.6), transform: `rotate(-6deg)`, display: 'flex', gap: 6 }}>
        <Token kind="tiger" size={64} />
        <Token kind="goat" size={64} />
      </div>
      <Note x={1500} y={390} at={20.7} size={48} color={C.sindoor} w={420}>sathi haru sanga!</Note>

      {/* final thank-you */}
      <AbsoluteFill style={{ background: `rgba(42,22,11,${0.86 * end})`, alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ opacity: end, transform: `scale(${0.9 + end * 0.1})`, textAlign: 'center' }}>
          <div style={{ fontFamily: F.hand, fontWeight: 700, fontSize: 150, color: C.marigoldLight, transform: 'rotate(-3deg)' }}>Dhanyabad!</div>
          <div style={{ fontFamily: F.ui, fontWeight: 600, fontSize: 40, color: C.cream, marginTop: 10 }}>BaghChal · Google Play · baghchal.tech</div>
        </div>
      </AbsoluteFill>

      <Sfx at={0.1} src="sfx/tok.wav" vol={0.5} />
      <Sfx at={10.2} src="sfx/swish.wav" vol={0.4} />
      <Sfx at={11.0} src="sfx/tok.wav" vol={0.5} />
      <Sfx at={15.6} src="sfx/tok.wav" vol={0.5} />
      <Sfx at={26.2} src="sfx/chime.wav" vol={0.4} />
      <Captions lines={LINES} />
      <Voice part={7} />
    </AbsoluteFill>
  );
};
