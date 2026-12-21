import React from 'react';
import { C } from '../theme';
import { BOARD, EDGES, nodeXY } from '../board-geom';

/**
 * Carved wooden BaghChal board, drawn in stage coordinates.
 * Lines are "engraved": a dark groove with a light lip underneath.
 */
export const Board: React.FC<{ opacity?: number; rise?: number; dimPoints?: boolean }> = ({ opacity = 1, rise = 0, dimPoints }) => {
  const { x, y, size } = BOARD;
  const pad = 26;
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, opacity, transform: `translateY(${rise}px)` }}>
      <defs>
        <filter id="woodgrain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.0035 0.11" numOctaves={4} seed={11} result="n" />
          <feColorMatrix in="n" values="0 0 0 0 0.24  0 0 0 0 0.12  0 0 0 0 0.04  0 0 0 1.25 -0.45" />
        </filter>
        <filter id="woodknots" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="turbulence" baseFrequency="0.006 0.02" numOctaves={2} seed={4} />
          <feColorMatrix values="0 0 0 0 0.3  0 0 0 0 0.15  0 0 0 0 0.05  0 0 0 0.7 -0.25" />
        </filter>
        <radialGradient id="boardface" cx="45%" cy="40%" r="75%">
          <stop offset="0%" stopColor="#d9a466" />
          <stop offset="60%" stopColor="#bf8549" />
          <stop offset="100%" stopColor="#8f5a2c" />
        </radialGradient>
        <linearGradient id="frame" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={C.woodLight} />
          <stop offset="100%" stopColor={C.woodDark} />
        </linearGradient>
        <radialGradient id="stud" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor={C.brassLight} />
          <stop offset="55%" stopColor={C.brass} />
          <stop offset="100%" stopColor={C.brassDark} />
        </radialGradient>
        <clipPath id="faceclip">
          <rect x={x} y={y} width={size} height={size} rx={18} />
        </clipPath>
        <filter id="boardshadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="22" stdDeviation="24" floodColor="#2a160b" floodOpacity="0.45" />
        </filter>
      </defs>

      {/* frame */}
      <rect x={x - pad} y={y - pad} width={size + pad * 2} height={size + pad * 2} rx={34} fill="url(#frame)" filter="url(#boardshadow)" />
      <rect x={x - pad + 6} y={y - pad + 6} width={size + pad * 2 - 12} height={size + pad * 2 - 12} rx={30} fill="none" stroke="rgba(255,220,170,0.18)" strokeWidth={2} />
      {/* face */}
      <g clipPath="url(#faceclip)">
        <rect x={x} y={y} width={size} height={size} fill="url(#boardface)" />
        <rect x={x} y={y} width={size} height={size} filter="url(#woodknots)" opacity={0.6} />
        <rect x={x} y={y} width={size} height={size} filter="url(#woodgrain)" opacity={0.85} />
      </g>
      <rect x={x} y={y} width={size} height={size} rx={18} fill="none" stroke="rgba(42,22,11,0.55)" strokeWidth={3} />

      {/* engraved lines: light lip, then dark groove */}
      {EDGES.map(([a, b]) => {
        const p = nodeXY(a), q = nodeXY(b);
        return <line key={`l${a}-${b}`} x1={p.x} y1={p.y + 2} x2={q.x} y2={q.y + 2} stroke="rgba(255,226,180,0.45)" strokeWidth={5} strokeLinecap="round" />;
      })}
      {EDGES.map(([a, b]) => {
        const p = nodeXY(a), q = nodeXY(b);
        return <line key={`d${a}-${b}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#3b1f0d" strokeWidth={5} strokeLinecap="round" opacity={0.9} />;
      })}
      {/* brass studs at the 25 points */}
      {Array.from({ length: 25 }, (_, n) => {
        const p = nodeXY(n);
        return (
          <g key={n} opacity={dimPoints ? 0.5 : 1}>
            <circle cx={p.x} cy={p.y + 1.5} r={11} fill="rgba(42,22,11,0.5)" />
            <circle cx={p.x} cy={p.y} r={10} fill="url(#stud)" />
          </g>
        );
      })}
    </svg>
  );
};
