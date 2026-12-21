import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { C, F } from './theme';

/** YouTube thumbnail, 1280×720. Render with: npx remotion still Thumbnail out/youtube-thumbnail.png */
export const Thumbnail: React.FC = () => (
  <AbsoluteFill style={{ background: C.woodDark, overflow: 'hidden' }}>
    {/* the painted board, pushed to the right */}
    <Img src={staticFile('img/bagchal.png')} style={{ position: 'absolute', left: 300, top: -40, width: 1150, height: 800, objectFit: 'cover' }} />
    <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(30,14,4,0.97) 0%, rgba(30,14,4,0.92) 36%, rgba(30,14,4,0.35) 62%, rgba(30,14,4,0.05) 100%)' }} />
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 60% 50%, transparent 45%, rgba(20,8,2,0.7) 100%)' }} />

    {/* text block */}
    <div style={{ position: 'absolute', left: 56, top: 70, width: 720 }}>
      <div style={{ display: 'inline-block', background: C.marigold, color: C.woodDark, fontFamily: F.ui, fontWeight: 800, fontSize: 34, padding: '4px 22px 0', borderRadius: 10, transform: 'rotate(-2deg)', boxShadow: '0 6px 14px rgba(0,0,0,0.4)' }}>
        HOW TO PLAY
      </div>
      <div style={{ fontFamily: F.display, fontWeight: 800, fontSize: 150, lineHeight: 0.95, color: C.cream, letterSpacing: -4, marginTop: 20, textShadow: '0 8px 0 rgba(0,0,0,0.35), 0 12px 30px rgba(0,0,0,0.6)' }}>
        BaghChal
      </div>
      <div style={{ fontFamily: F.display, fontWeight: 800, fontSize: 96, lineHeight: 1, color: C.marigoldLight, letterSpacing: -2, marginTop: 6, textShadow: '0 6px 0 rgba(0,0,0,0.35)' }}>
        Kasari khelne?
      </div>
      <svg width={560} height={30} style={{ display: 'block', marginTop: 6 }}>
        <path d="M 6 18 C 170 4, 340 26, 550 10" stroke={C.sindoor} strokeWidth={12} fill="none" strokeLinecap="round" />
      </svg>
      <div style={{ fontFamily: F.deva, fontWeight: 700, fontSize: 50, color: C.brassLight, marginTop: 12, textShadow: '0 3px 10px rgba(0,0,0,0.6)' }}>
        बाघचाल कसरी खेल्ने?
      </div>
    </div>

    {/* app icon + language */}
    <div style={{ position: 'absolute', left: 56, bottom: 40, display: 'flex', alignItems: 'center', gap: 18 }}>
      <div style={{ width: 84, height: 84, borderRadius: 20, overflow: 'hidden', boxShadow: '0 8px 18px rgba(0,0,0,0.5)', border: `3px solid ${C.brassLight}` }}>
        <Img src={staticFile('img/logo.webp')} style={{ width: 92, height: 92, margin: -4 }} />
      </div>
      <div style={{ fontFamily: F.ui, fontWeight: 700, fontSize: 34, color: C.cream, lineHeight: 1.05 }}>
        Nepali ma<br /><span style={{ color: C.marigoldLight }}>sajilo guide</span>
      </div>
    </div>

    {/* the two coaches */}
    <Img src={staticFile('img/coach-goat-left.png')} style={{ position: 'absolute', left: 1035, top: 250, height: 470, filter: 'drop-shadow(0 18px 18px rgba(0,0,0,0.55))' }} />
    <Img src={staticFile('img/coach-tiger-right.png')} style={{ position: 'absolute', left: 800, top: 190, height: 540, filter: 'drop-shadow(0 18px 18px rgba(0,0,0,0.55))' }} />

    {/* stamp */}
    <div style={{ position: 'absolute', left: 870, top: 52, transform: 'rotate(6deg)', border: `6px solid ${C.sindoor}`, borderRadius: 14, padding: '6px 22px 0', background: 'rgba(251,243,226,0.95)', color: C.sindoor, fontFamily: F.display, fontWeight: 800, fontSize: 42, letterSpacing: 1, boxShadow: '0 10px 20px rgba(0,0,0,0.45)', whiteSpace: 'nowrap' }}>
      EKDAM SAJILO!
    </div>
  </AbsoluteFill>
);
