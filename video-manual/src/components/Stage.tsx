import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useVideoConfig, interpolate } from 'remotion';
import { noise2D } from '@remotion/noise';
import { useT, springAt, window01, ease } from './hooks';
import { LEAD } from '../timing';

export type Shot = { t: number; x: number; y: number; z: number };

/**
 * Handheld-feeling camera: slow noise drift + eased moves between shots.
 * (x, y) is the stage point to keep centred, z the zoom.
 */
export const Camera: React.FC<{ shots?: Shot[]; children: React.ReactNode; drift?: number }> = ({ shots = [], children, drift = 5 }) => {
  const t = useT();
  const all = [{ t: -10, x: 960, y: 540, z: 1 }, ...shots];
  let cur = all[0];
  let x = cur.x, y = cur.y, z = cur.z;
  for (let i = 1; i < all.length; i++) {
    const s = all[i];
    if (t >= s.t) {
      const p = ease(Math.min(1, (t - s.t) / 1.1));
      x = x + (s.x - x) * p; y = y + (s.y - y) * p; z = z + (s.z - z) * p;
      cur = s;
    }
  }
  const dx = noise2D('cx', t * 0.12, 0) * drift;
  const dy = noise2D('cy', 0, t * 0.12) * drift;
  const rot = noise2D('cr', t * 0.07, 3) * 0.25;
  return (
    <AbsoluteFill style={{ transformOrigin: '0 0', transform: `translate(${960 + dx}px, ${540 + dy}px) rotate(${rot}deg) scale(${z}) translate(${-x}px, ${-y}px)` }}>
      {children}
    </AbsoluteFill>
  );
};

/** One of the two teacher characters, bobbing gently while "talking". */
export const Coach: React.FC<{ who: 'tiger' | 'goat'; pose?: 'left' | 'right' | 'side'; x: number; y: number; h?: number; at: number; until?: number; flip?: boolean; talk?: [number, number][] }> = ({ who, pose = 'left', x, y, h = 380, at, until = Infinity, flip, talk = [] }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  const o = window01(t, at, until, 0.3);
  if (o <= 0) return null;
  const sp = springAt(t, at, fps, { damping: 12, stiffness: 120 });
  const out = until === Infinity ? 0 : interpolate(t, [until, until + 0.4], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const talking = talk.some(([a, b]) => t >= a && t <= b);
  const bob = talking ? Math.abs(Math.sin(t * 7.5)) * 7 : Math.sin(t * 1.6) * 3;
  const tilt = talking ? Math.sin(t * 3.1) * 1.6 : Math.sin(t * 0.9) * 0.6;
  return (
    <div style={{ position: 'absolute', left: x, top: y, height: h, opacity: o, transformOrigin: '50% 100%', transform: `translateY(${(1 - sp) * 160 + out * 160 - bob}px) rotate(${tilt}deg) scaleX(${flip ? -1 : 1})` }}>
      <Img src={staticFile(`img/coach-${who}-${pose}.png`)} style={{ height: h, filter: 'drop-shadow(0 16px 14px rgba(43,23,9,0.3))' }} />
    </div>
  );
};

/** The part's voiceover, starting after the lead-in. */
export const Voice: React.FC<{ part: number }> = ({ part }) => {
  const { fps } = useVideoConfig();
  return (
    <Sequence from={Math.round(LEAD * fps)} layout="none">
      <Audio src={staticFile(`vo-clean/part${part}.wav`)} />
    </Sequence>
  );
};
