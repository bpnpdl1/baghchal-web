import React from 'react';
import { useVideoConfig } from 'remotion';
import { evolvePath } from '@remotion/paths';
import { C, F } from '../theme';
import { useT, ramp, springAt, window01 } from './hooks';
import { Token } from './Pieces';

type Box = { x: number; y: number; w?: number };

/** Highlight words wrapped in *stars* with marigold, and _underscores_ with sindoor. */
export const Rich: React.FC<{ text: string; hi?: string; hi2?: string }> = ({ text, hi = C.marigoldLight, hi2 = '#ff8a8a' }) => {
  const parts = text.split(/(\*[^*]+\*|_[^_]+_)/g).filter(Boolean);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('*') ? <span key={i} style={{ color: hi }}>{p.slice(1, -1)}</span> : p.startsWith('_') ? <span key={i} style={{ color: hi2 }}>{p.slice(1, -1)}</span> : <span key={i}>{p}</span>,
      )}
    </>
  );
};

/** Section heading: serif title with a brush underline that draws itself. */
export const Title: React.FC<Box & { at: number; until?: number; kicker?: string; children: React.ReactNode; size?: number; color?: string }> = ({ x, y, w = 680, at, until = Infinity, kicker, children, size = 68, color = C.ink }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  const o = window01(t, at, until, 0.35);
  if (o <= 0) return null;
  const sp = springAt(t, at, fps, { damping: 18 });
  const under = evolvePath(ramp(t, at + 0.25, at + 0.9), `M 4 14 C ${w * 0.3} 4, ${w * 0.6} 20, ${w * 0.78} 9`);
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, opacity: o, transform: `translateY(${(1 - sp) * 26}px)` }}>
      {kicker ? <div style={{ fontFamily: F.hand, fontSize: 40, color: C.sindoor, transform: 'rotate(-2deg)', marginBottom: -6 }}>{kicker}</div> : null}
      <div style={{ fontFamily: F.display, fontWeight: 800, fontSize: size, lineHeight: 1.02, color, letterSpacing: -1 }}>{children}</div>
      <svg width={w} height={26} style={{ display: 'block', marginTop: 6 }}>
        <path d={`M 4 14 C ${w * 0.3} 4, ${w * 0.6} 20, ${w * 0.78} 9`} stroke={C.marigold} strokeWidth={9} fill="none" strokeLinecap="round" strokeDasharray={under.strokeDasharray} strokeDashoffset={under.strokeDashoffset} />
      </svg>
    </div>
  );
};

/** Handwritten note in the margin, written on with a left-to-right wipe. */
export const Note: React.FC<Box & { at: number; until?: number; children: React.ReactNode; size?: number; color?: string; rotate?: number }> = ({ x, y, w = 640, at, until = Infinity, children, size = 52, color = C.ink, rotate = -2 }) => {
  const t = useT();
  const o = window01(t, at, until, 0.3);
  if (o <= 0) return null;
  const wipe = ramp(t, at, at + 0.9);
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, opacity: o, transform: `rotate(${rotate}deg)`, fontFamily: F.hand, fontWeight: 700, fontSize: size, lineHeight: 1.08, color, clipPath: `inset(-20px ${100 - wipe * 100}% -20px -20px)` }}>
      {children}
    </div>
  );
};

/** Paper card that springs in, with optional token icon on the left. */
export const Card: React.FC<Box & { at: number; until?: number; icon?: 'tiger' | 'goat'; children: React.ReactNode; accent?: string; tilt?: number }> = ({ x, y, w = 660, at, until = Infinity, icon, children, accent = C.marigold, tilt = -1 }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  const o = window01(t, at, until, 0.3);
  if (o <= 0) return null;
  const sp = springAt(t, at, fps, { damping: 13, stiffness: 140 });
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, opacity: o, transform: `translateX(${(1 - sp) * 60}px) rotate(${tilt * sp}deg)`, background: '#fbf3e2', borderRadius: 16, padding: '22px 28px', display: 'flex', gap: 22, alignItems: 'center', boxShadow: '0 14px 30px rgba(43,23,9,0.22), 0 2px 0 rgba(43,23,9,0.08)', borderLeft: `10px solid ${accent}` }}>
      {icon ? <div style={{ flex: 'none' }}><Token kind={icon} size={88} /></div> : null}
      <div style={{ fontFamily: F.ui, fontWeight: 600, fontSize: 38, lineHeight: 1.15, color: C.ink }}>{children}</div>
    </div>
  );
};

/** Rubber-stamp label (slams in with a slight overshoot). */
export const Stamp: React.FC<{ x: number; y: number; at: number; until?: number; children: React.ReactNode; color?: string; rotate?: number; size?: number }> = ({ x, y, at, until = Infinity, children, color = C.sindoor, rotate = -7, size = 54 }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  const o = window01(t, at, until, 0.15);
  if (o <= 0) return null;
  const sp = springAt(t, at, fps, { damping: 9, stiffness: 220, mass: 0.6 });
  return (
    <div style={{ position: 'absolute', left: x, top: y, opacity: o, transform: `translate(-50%,-50%) rotate(${rotate}deg) scale(${2.1 - sp * 1.1})`, border: `6px solid ${color}`, borderRadius: 14, padding: '6px 26px 2px', color, fontFamily: F.display, fontWeight: 800, fontSize: size, letterSpacing: 2, textTransform: 'uppercase', whiteSpace: 'nowrap', background: 'rgba(251,243,226,0.85)', mixBlendMode: 'multiply' }}>
      {children}
    </div>
  );
};

/** Counter of captured goats: five slots, filled with greyed goat tokens. */
export const CaptureMeter: React.FC<{ x: number; y: number; at: number; until?: number; fills: number[]; label?: string; tigerWinAt?: number }> = ({ x, y, at, until = Infinity, fills, label = 'Khayeko Bakhra', tigerWinAt }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  const o = window01(t, at, until, 0.3);
  if (o <= 0) return null;
  const n = fills.filter((f) => t >= f).length;
  const win = tigerWinAt !== undefined && t >= tigerWinAt;
  return (
    <div style={{ position: 'absolute', left: x, top: y, opacity: o }}>
      <div style={{ fontFamily: F.ui, fontWeight: 700, fontSize: 30, color: C.woodLight, marginBottom: 8 }}>{label} <span style={{ color: win ? C.sindoor : C.ink }}>{n} / 5</span></div>
      <div style={{ display: 'flex', gap: 12 }}>
        {[0, 1, 2, 3, 4].map((i) => {
          const sp = fills[i] !== undefined ? springAt(t, fills[i], fps, { damping: 9, stiffness: 200 }) : 0;
          return (
            <div key={i} style={{ width: 66, height: 66, borderRadius: '50%', border: `4px dashed ${win ? C.sindoor : 'rgba(74,40,20,0.4)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {sp > 0.01 ? <div style={{ transform: `scale(${sp})` }}><Token kind="goat" size={56} grey={0.8} /></div> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Bottom subtitle strip. Phrases: [start, end, text]. */
export const Captions: React.FC<{ lines: [number, number, string][] }> = ({ lines }) => {
  const t = useT();
  const cur = lines.find(([a, b]) => t >= a - 0.1 && t < b + 0.25);
  if (!cur) return null;
  const [a, b, text] = cur;
  const o = Math.min(ramp(t, a - 0.1, a + 0.12), ramp(t, b + 0.05, b + 0.25, 1, 0));
  const y = (1 - ramp(t, a - 0.1, a + 0.2)) * 10;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 34, display: 'flex', justifyContent: 'center', opacity: o, transform: `translateY(${y}px)` }}>
      <div style={{ maxWidth: 1500, padding: '12px 34px 10px', borderRadius: 14, background: 'rgba(42,22,11,0.82)', color: C.cream, fontFamily: F.ui, fontWeight: 600, fontSize: 40, lineHeight: 1.2, textAlign: 'center', boxShadow: '0 8px 24px rgba(0,0,0,0.25)' }}>
        <Rich text={text} />
      </div>
    </div>
  );
};

/** Small chapter marker, top-left (no numbers). */
export const PartTag: React.FC<{ n: number; name: string; dark?: boolean }> = ({ n, name, dark }) => {
  const t = useT();
  const o = ramp(t, -0.5, 0.1);
  return (
    <div style={{ position: 'absolute', left: 56, top: 40, opacity: o, display: 'flex', alignItems: 'center', gap: 14, fontFamily: F.ui, fontWeight: 700, fontSize: 28, color: dark ? C.cream : C.woodLight }}>
      <div style={{ width: 46, height: 46, borderRadius: 12, background: C.sindoor, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: 'rotate(-4deg)' }}><div style={{ width: 14, height: 14, borderRadius: '50%', background: C.marigoldLight }} /></div>
      <div style={{ letterSpacing: 1 }}>{name}</div>
    </div>
  );
};
