import React from 'react';
import { useVideoConfig } from 'remotion';
import { evolvePath } from '@remotion/paths';
import { C } from '../theme';
import { nodeXY } from '../board-geom';
import { useT, ramp, springAt, window01 } from './hooks';

/** Hand-drawn marks on the board, in stage coordinates (full-frame SVG overlay). */
export const Marks: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
    <defs>
      <filter id="pencil">
        <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves={2} seed={2} result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale={3.2} />
      </filter>
    </defs>
    {children}
  </svg>
);

/** Pulsing ring around a point. */
export const Ring: React.FC<{ node: number; at: number; until?: number; color?: string; r?: number; dash?: boolean; pulse?: boolean }> = ({ node, at, until = Infinity, color = C.marigold, r = 62, dash, pulse = true }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  const o = window01(t, at, until, 0.25);
  if (o <= 0) return null;
  const sp = springAt(t, at, fps, { damping: 10, stiffness: 160 });
  const beat = pulse ? 1 + Math.sin((t - at) * 5) * 0.05 : 1;
  const p = nodeXY(node);
  return (
    <g opacity={o} transform={`translate(${p.x} ${p.y}) scale(${sp * beat})`}>
      <circle r={r + 10} fill={color} opacity={0.14} />
      <circle r={r} fill="none" stroke={color} strokeWidth={6} strokeDasharray={dash ? '14 10' : undefined} filter="url(#pencil)" />
    </g>
  );
};

/** Small glowing dot marking a legal destination. */
export const Dot: React.FC<{ node: number; at: number; until?: number; color?: string }> = ({ node, at, until = Infinity, color = C.tulsiLight }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  const o = window01(t, at, until, 0.2);
  if (o <= 0) return null;
  const sp = springAt(t, at, fps, { damping: 8, stiffness: 180 });
  const p = nodeXY(node);
  const beat = 1 + Math.sin((t - at) * 6) * 0.12;
  return (
    <g opacity={o} transform={`translate(${p.x} ${p.y}) scale(${sp})`}>
      <circle r={34 * beat} fill={color} opacity={0.22} />
      <circle r={18} fill={color} stroke="#fff8e6" strokeWidth={4} />
    </g>
  );
};

/** A line of the board lighting up (a legal path). */
export const EdgeGlow: React.FC<{ a: number; b: number; at: number; until?: number; color?: string }> = ({ a, b, at, until = Infinity, color = C.marigoldLight }) => {
  const t = useT();
  const o = window01(t, at, until, 0.25);
  if (o <= 0) return null;
  const p = nodeXY(a), q = nodeXY(b);
  const draw = ramp(t, at, at + 0.45);
  return (
    <g opacity={o}>
      <line x1={p.x} y1={p.y} x2={p.x + (q.x - p.x) * draw} y2={p.y + (q.y - p.y) * draw} stroke={color} strokeWidth={16} strokeLinecap="round" opacity={0.35} />
      <line x1={p.x} y1={p.y} x2={p.x + (q.x - p.x) * draw} y2={p.y + (q.y - p.y) * draw} stroke={color} strokeWidth={6} strokeLinecap="round" />
    </g>
  );
};

/** Hand-drawn arrow between two points (stage coords or node ids). Draws itself on. */
export const Arrow: React.FC<{ from: number | { x: number; y: number }; to: number | { x: number; y: number }; at: number; until?: number; bend?: number; color?: string; dashed?: boolean; width?: number; draw?: number; inset?: number }> = ({ from, to, at, until = Infinity, bend = 0, color = C.ink, dashed, width = 7, draw = 0.7, inset = 58 }) => {
  const t = useT();
  const o = window01(t, at, until, 0.25);
  if (o <= 0) return null;
  const A0 = typeof from === 'number' ? nodeXY(from) : from;
  const B0 = typeof to === 'number' ? nodeXY(to) : to;
  const len = Math.hypot(B0.x - A0.x, B0.y - A0.y);
  const ux = (B0.x - A0.x) / len, uy = (B0.y - A0.y) / len;
  const A = { x: A0.x + ux * inset, y: A0.y + uy * inset };
  const B = { x: B0.x - ux * inset, y: B0.y - uy * inset };
  const mx = (A.x + B.x) / 2 - uy * bend, my = (A.y + B.y) / 2 + ux * bend;
  const d = `M ${A.x} ${A.y} Q ${mx} ${my} ${B.x} ${B.y}`;
  const prog = ramp(t, at, at + draw);
  const ev = evolvePath(prog, d);
  // arrow head follows the curve's end tangent
  const tx = B.x - mx, ty = B.y - my;
  const tl = Math.hypot(tx, ty);
  const hx = tx / tl, hy = ty / tl;
  const head = `M ${B.x - hx * 26 - hy * 15} ${B.y - hy * 26 + hx * 15} L ${B.x} ${B.y} L ${B.x - hx * 26 + hy * 15} ${B.y - hy * 26 - hx * 15}`;
  const headO = ramp(t, at + draw * 0.85, at + draw + 0.1);
  return (
    <g opacity={o} filter="url(#pencil)" fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} strokeWidth={width + 8} stroke="rgba(255,248,230,0.55)" strokeDasharray={ev.strokeDasharray} strokeDashoffset={ev.strokeDashoffset} />
      {dashed ? (
        <g style={{ clipPath: undefined }}>
          <path d={d} strokeWidth={width} strokeDasharray={`18 14`} opacity={prog > 0 ? 1 : 0} style={{ strokeDashoffset: 0 }} mask={undefined} />
        </g>
      ) : (
        <path d={d} strokeWidth={width} strokeDasharray={ev.strokeDasharray} strokeDashoffset={ev.strokeDashoffset} />
      )}
      <path d={head} strokeWidth={width} opacity={headO} />
    </g>
  );
};

/** Red hand-drawn cross. */
export const Cross: React.FC<{ at: { x: number; y: number } | number; t0: number; until?: number; size?: number }> = ({ at, t0, until = Infinity, size = 54 }) => {
  const t = useT();
  const o = window01(t, t0, until, 0.2);
  if (o <= 0) return null;
  const p = typeof at === 'number' ? nodeXY(at) : at;
  const a = ramp(t, t0, t0 + 0.22), b = ramp(t, t0 + 0.18, t0 + 0.4);
  return (
    <g opacity={o} transform={`translate(${p.x} ${p.y}) rotate(-6)`} filter="url(#pencil)" stroke={C.sindoor} strokeWidth={13} strokeLinecap="round">
      <line x1={-size} y1={-size} x2={-size + 2 * size * a} y2={-size + 2 * size * a} />
      <line x1={size} y1={-size} x2={size - 2 * size * b} y2={-size + 2 * size * b} />
    </g>
  );
};

/** Hand-drawn check mark. */
export const Check: React.FC<{ at: { x: number; y: number } | number; t0: number; until?: number; size?: number }> = ({ at, t0, until = Infinity, size = 46 }) => {
  const t = useT();
  const o = window01(t, t0, until, 0.2);
  if (o <= 0) return null;
  const p = typeof at === 'number' ? nodeXY(at) : at;
  const d = `M ${-size} ${0} L ${-size * 0.3} ${size * 0.7} L ${size} ${-size * 0.8}`;
  const ev = evolvePath(ramp(t, t0, t0 + 0.4), d);
  return (
    <g opacity={o} transform={`translate(${p.x} ${p.y})`} filter="url(#pencil)" fill="none" stroke={C.tulsi} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} strokeDasharray={ev.strokeDasharray} strokeDashoffset={ev.strokeDashoffset} />
    </g>
  );
};

/** Padlock that drops onto a trapped tiger. */
export const Lock: React.FC<{ node: number; at: number; until?: number }> = ({ node, at, until = Infinity }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  const o = window01(t, at, until, 0.2);
  if (o <= 0) return null;
  const sp = springAt(t, at, fps, { damping: 9, stiffness: 190 });
  const p = nodeXY(node);
  return (
    <g opacity={o} transform={`translate(${p.x + 38} ${p.y - 44 - (1 - sp) * 50}) rotate(${(1 - sp) * -25}) scale(${0.6 + sp * 0.4})`}>
      <path d="M -14 -6 L -14 -18 A 14 14 0 0 1 14 -18 L 14 -6" fill="none" stroke={C.ink} strokeWidth={7} />
      <rect x={-22} y={-8} width={44} height={36} rx={7} fill={C.sindoor} stroke={C.ink} strokeWidth={4} />
      <circle cx={0} cy={7} r={5} fill={C.ink} />
      <rect x={-2} y={8} width={4} height={10} fill={C.ink} />
    </g>
  );
};
