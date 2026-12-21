import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { C } from '../theme';

/** Handmade-paper (lokta) background with fibres, blotches, vignette and live film grain. */
export const Paper: React.FC<{ tint?: string; dark?: boolean }> = ({ tint, dark }) => {
  const f = useCurrentFrame();
  const grainSeed = Math.floor(f / 2) % 50; // grain changes every other frame, like film
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: dark ? `radial-gradient(ellipse at 45% 40%, ${C.woodLight} 0%, ${C.wood} 45%, ${C.woodDark} 100%)` : `radial-gradient(ellipse at 40% 35%, #fbf1dc 0%, ${C.lokta} 45%, ${C.loktaShade} 100%)` }} />
      <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, mixBlendMode: 'multiply', opacity: dark ? 0.5 : 0.55 }}>
        <filter id="fibres">
          <feTurbulence type="fractalNoise" baseFrequency="0.012 0.06" numOctaves={4} seed={7} />
          <feColorMatrix values="0 0 0 0 0.55  0 0 0 0 0.42  0 0 0 0 0.25  0 0 0 0.55 -0.12" />
        </filter>
        <filter id="blotch">
          <feTurbulence type="fractalNoise" baseFrequency="0.0025" numOctaves={3} seed={3} />
          <feColorMatrix values="0 0 0 0 0.6  0 0 0 0 0.45  0 0 0 0 0.25  0 0 0 0.9 -0.35" />
        </filter>
        <rect width="100%" height="100%" filter="url(#blotch)" />
        <rect width="100%" height="100%" filter="url(#fibres)" />
      </svg>
      {tint ? <AbsoluteFill style={{ background: tint, mixBlendMode: 'multiply' }} /> : null}
      <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, opacity: 0.07, mixBlendMode: 'overlay' }}>
        <filter id={`grain${grainSeed}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={1} seed={grainSeed} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#grain${grainSeed})`} />
      </svg>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(43,23,9,0.38) 100%)' }} />
    </AbsoluteFill>
  );
};
