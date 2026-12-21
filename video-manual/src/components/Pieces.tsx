import React from 'react';
import { Audio, Img, Sequence, interpolate, staticFile, useVideoConfig, spring } from 'remotion';
import { C } from '../theme';
import { nodeXY, traySlot } from '../board-geom';
import { LEAD } from '../timing';
import { useT, ease } from './hooks';

export type Pos = number | { x: number; y: number } | { tray: number };
export type How = 'slide' | 'jump' | 'drop' | 'fly' | 'pop' | 'instant' | 'bump';
export type Key = { t: number; at: Pos; how?: How; s?: number; silent?: boolean };
export type PieceSpec = {
  id: string;
  kind: 'tiger' | 'goat';
  keys: Key[];
  /** captured: flash, then fly to `capturedTo` (or vanish) */
  removeAt?: number;
  capturedTo?: { x: number; y: number };
  ghost?: boolean;
  hideAt?: number;
};

const toXY = (p: Pos) => (typeof p === 'number' ? nodeXY(p) : 'tray' in p ? traySlot(p.tray) : p);
const DUR: Record<How, number> = { slide: 0.55, jump: 0.75, drop: 0.5, fly: 0.85, pop: 0.45, instant: 0, bump: 0.7 };
export const TOKEN = 104;

/** The wooden token, styled like the app icon (orange tiger disc, Nepal-blue goat disc). */
export const Token: React.FC<{ kind: 'tiger' | 'goat'; size?: number; grey?: number; glow?: string }> = ({ kind, size = TOKEN, grey = 0, glow }) => {
  const tiger = kind === 'tiger';
  const face = tiger ? 'radial-gradient(circle at 38% 32%, #ffb347 0%, #f08a1c 45%, #b9520e 100%)' : 'radial-gradient(circle at 38% 32%, #3f74cf 0%, #1d4fa8 50%, #0d2a66 100%)';
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', position: 'relative', filter: grey ? `grayscale(${grey}) brightness(${1 - grey * 0.15})` : undefined }}>
      {glow ? <div style={{ position: 'absolute', inset: -14, borderRadius: '50%', boxShadow: `0 0 0 5px ${glow}, 0 0 34px 8px ${glow}` }} /> : null}
      <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: `radial-gradient(circle at 40% 30%, ${C.woodLight}, ${C.woodDark})`, boxShadow: 'inset 0 -4px 6px rgba(0,0,0,0.45), inset 0 3px 4px rgba(255,220,170,0.35)' }} />
      <div style={{ position: 'absolute', inset: size * 0.075, borderRadius: '50%', background: face, boxShadow: 'inset 0 4px 8px rgba(255,255,255,0.25), inset 0 -6px 10px rgba(0,0,0,0.35)' }} />
      <Img src={staticFile(tiger ? 'img/tiger.svg' : 'img/goat.svg')} style={{ position: 'absolute', left: size * 0.14, top: size * 0.12, width: size * 0.72, height: size * 0.72, filter: 'drop-shadow(0 2px 1.5px rgba(0,0,0,0.35))' }} />
      <div style={{ position: 'absolute', inset: size * 0.075, borderRadius: '50%', background: 'linear-gradient(160deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 40%)' }} />
    </div>
  );
};

type State = { x: number; y: number; s: number; lift: number; o: number; grey: number; visible: boolean };

export const pieceState = (p: PieceSpec, t: number, fps: number): State => {
  const keys = p.keys;
  let i = -1;
  for (let k = 0; k < keys.length; k++) if (keys[k].t <= t) i = k;
  if (i < 0 || (p.hideAt !== undefined && t >= p.hideAt + 0.3)) return { x: 0, y: 0, s: 0, lift: 0, o: 0, grey: 0, visible: false };
  const k = keys[i];
  const prev = keys[i - 1];
  const to = toXY(k.at);
  const sTo = k.s ?? 1;
  const from = prev ? toXY(prev.at) : to;
  const sFrom = prev ? prev.s ?? 1 : sTo;
  const how: How = k.how ?? (prev ? 'slide' : 'drop');
  const dt = t - k.t;
  let x = to.x, y = to.y, s = sTo, lift = 0, o = 1;
  if (how === 'slide') {
    const pr = spring({ frame: dt * fps, fps, config: { damping: 17, mass: 0.8, stiffness: 140 } });
    x = from.x + (to.x - from.x) * pr; y = from.y + (to.y - from.y) * pr;
    lift = Math.sin(Math.min(1, dt / DUR.slide) * Math.PI) * 10;
  } else if (how === 'jump' || how === 'fly') {
    const d = DUR[how];
    const lin = Math.min(1, dt / d);
    const pr = ease(lin);
    x = from.x + (to.x - from.x) * pr; y = from.y + (to.y - from.y) * pr;
    lift = Math.sin(pr * Math.PI) * (how === 'jump' ? 95 : 70);
    s = sFrom + (sTo - sFrom) * pr;
    if (lin >= 1) { // settle bounce
      const b = spring({ frame: (dt - d) * fps, fps, config: { damping: 9, stiffness: 200 } });
      s = sTo * (0.94 + 0.06 * b);
    }
  } else if (how === 'bump') {
    // tries to jump toward `at` but is blocked and falls back to the previous spot
    const lin = Math.min(1, dt / DUR.bump);
    const reach = Math.sin(lin * Math.PI) * 0.32;
    x = from.x + (to.x - from.x) * reach; y = from.y + (to.y - from.y) * reach;
    lift = Math.sin(lin * Math.PI) * 40;
  } else if (how === 'drop') {
    const pr = spring({ frame: dt * fps, fps, config: { damping: 11, mass: 0.7, stiffness: 160 } });
    s = sTo * interpolate(pr, [0, 1], [1.45, 1]);
    lift = interpolate(pr, [0, 1], [70, 0]);
    o = interpolate(dt, [0, 0.12], [0, 1], { extrapolateRight: 'clamp' });
  } else if (how === 'pop') {
    const pr = spring({ frame: dt * fps, fps, config: { damping: 10, stiffness: 170 } });
    s = sTo * pr; o = Math.min(1, pr * 2);
  }
  let grey = 0;
  if (p.removeAt !== undefined && t >= p.removeAt) {
    const r = t - p.removeAt;
    if (p.capturedTo) {
      const pr = ease(Math.min(1, Math.max(0, (r - 0.25) / 0.8)));
      x = x + (p.capturedTo.x - x) * pr; y = y + (p.capturedTo.y - y) * pr;
      s = s + (0.46 - s) * pr; lift = Math.sin(pr * Math.PI) * 60; grey = Math.min(1, r / 0.5) * 0.85;
    } else {
      o = Math.max(0, 1 - r / 0.45); s = s * (1 - Math.min(1, r / 0.45) * 0.5);
    }
  }
  if (p.hideAt !== undefined && t >= p.hideAt) o *= Math.max(0, 1 - (t - p.hideAt) / 0.3);
  return { x, y, s, lift, o: o * (p.ghost ? 0.55 : 1), grey, visible: true };
};

export const PieceLayer: React.FC<{ pieces: PieceSpec[]; glow?: (id: string, t: number) => string | undefined; shakeIds?: { id: string; at: number }[] }> = ({ pieces, glow, shakeIds = [] }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  const states = pieces.map((p) => ({ p, st: pieceState(p, t, fps) })).filter((x) => x.st.visible);
  states.sort((a, b) => a.st.lift - b.st.lift);
  return (
    <>
      {states.map(({ p, st }) => {
        const size = TOKEN * st.s;
        const shake = shakeIds.find((s) => s.id === p.id && t >= s.at && t < s.at + 0.7);
        const sx = shake ? Math.sin((t - shake.at) * 40) * 9 * (1 - (t - shake.at) / 0.7) : 0;
        const flash = p.removeAt !== undefined && t >= p.removeAt && t < p.removeAt + 0.25;
        return (
          <div key={p.id} style={{ position: 'absolute', left: st.x - size / 2 + sx, top: st.y - size / 2, width: size, height: size, opacity: st.o }}>
            {/* contact shadow grows softer as the piece lifts */}
            <div style={{ position: 'absolute', left: size * 0.08, top: size * 0.18 + st.lift * 0.15, width: size * 0.84, height: size * 0.84, borderRadius: '50%', background: 'rgba(30,14,4,0.5)', filter: `blur(${3 + st.lift * 0.12}px)`, transform: `scale(${1 - st.lift / 400})` }} />
            <div style={{ position: 'absolute', inset: 0, transform: `translateY(${-st.lift}px) scale(${1 + st.lift / 600})`, outline: p.ghost ? `3px dashed ${C.sindoor}` : undefined, borderRadius: '50%' }}>
              <Token kind={p.kind} size={size} grey={st.grey} glow={flash ? 'rgba(200,16,46,0.9)' : glow?.(p.id, t)} />
            </div>
          </div>
        );
      })}
    </>
  );
};

/** Sound effects derived from piece movements. */
export const PieceSfx: React.FC<{ pieces: PieceSpec[] }> = ({ pieces }) => {
  const { fps } = useVideoConfig();
  const cues: { at: number; src: string; vol: number }[] = [];
  for (const p of pieces) {
    p.keys.forEach((k, idx) => {
      if (k.silent) return;
      const how = k.how ?? (idx === 0 ? 'drop' : 'slide');
      if (how === 'drop') cues.push({ at: k.t + 0.12, src: 'sfx/tok.wav', vol: 0.55 });
      if (how === 'pop') cues.push({ at: k.t, src: 'sfx/tok.wav', vol: 0.18 });
      if (how === 'slide') { cues.push({ at: k.t, src: 'sfx/swish.wav', vol: 0.35 }); cues.push({ at: k.t + 0.38, src: 'sfx/tok.wav', vol: 0.45 }); }
      if (how === 'jump' || how === 'fly') { cues.push({ at: k.t, src: 'sfx/swish.wav', vol: 0.45 }); cues.push({ at: k.t + DUR[how], src: 'sfx/tok.wav', vol: 0.6 }); }
      if (how === 'bump') { cues.push({ at: k.t, src: 'sfx/swish.wav', vol: 0.3 }); }
    });
    if (p.removeAt !== undefined) cues.push({ at: p.removeAt, src: 'sfx/thud.wav', vol: 0.55 });
  }
  return (
    <>
      {cues.map((c, i) => (
        <Sequence key={i} from={Math.max(0, Math.round((c.at + LEAD) * fps))} durationInFrames={Math.round(2.4 * fps)} layout="none">
          <Audio src={staticFile(c.src)} volume={c.vol} />
        </Sequence>
      ))}
    </>
  );
};

export const Sfx: React.FC<{ at: number; src: string; vol?: number }> = ({ at, src, vol = 0.5 }) => {
  const { fps } = useVideoConfig();
  return (
    <Sequence from={Math.max(0, Math.round((at + LEAD) * fps))} durationInFrames={Math.round(2.4 * fps)} layout="none">
      <Audio src={staticFile(src)} volume={vol} />
    </Sequence>
  );
};
