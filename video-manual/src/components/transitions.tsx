import React from 'react';
import { AbsoluteFill, Easing, interpolate } from 'remotion';
import type { TransitionPresentation, TransitionPresentationComponentProps } from '@remotion/transitions';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const out = Easing.bezier(0.22, 1, 0.36, 1);

/**
 * Lesson -> chapter card: the lesson sinks back and darkens while the
 * wooden card rises up over it, settling with a slight tilt.
 */
const CardIn: React.FC<TransitionPresentationComponentProps<Record<string, never>>> = ({ children, presentationDirection, presentationProgress: p }) => {
  if (presentationDirection === 'exiting') {
    const s = interpolate(p, [0, 1], [1, 0.9], { ...clamp, easing: out });
    const b = interpolate(p, [0, 1], [1, 0.35], clamp);
    return (
      <AbsoluteFill style={{ transform: `scale(${s})`, filter: `brightness(${b}) blur(${p * 4}px)` }}>{children}</AbsoluteFill>
    );
  }
  const e = out(p);
  return (
    <AbsoluteFill style={{ transform: `translateY(${(1 - e) * 1080}px) rotate(${(1 - e) * 3}deg)`, transformOrigin: '50% 100%', boxShadow: '0 -30px 60px rgba(0,0,0,0.5)' }}>
      {children}
    </AbsoluteFill>
  );
};

/**
 * Chapter card -> lesson: the camera dives through the card (it scales up and
 * fades), and the lesson comes forward from just behind it.
 */
const DiveIn: React.FC<TransitionPresentationComponentProps<Record<string, never>>> = ({ children, presentationDirection, presentationProgress: p }) => {
  if (presentationDirection === 'exiting') {
    const s = interpolate(p, [0, 1], [1, 1.35], { ...clamp, easing: Easing.in(Easing.cubic) });
    const o = interpolate(p, [0.25, 1], [1, 0], clamp);
    return <AbsoluteFill style={{ transform: `scale(${s})`, opacity: o }}>{children}</AbsoluteFill>;
  }
  const s = interpolate(p, [0, 1], [0.86, 1], { ...clamp, easing: out });
  const o = interpolate(p, [0, 0.55], [0, 1], clamp);
  return <AbsoluteFill style={{ transform: `scale(${s})`, opacity: o }}>{children}</AbsoluteFill>;
};

export const cardIn = (): TransitionPresentation<Record<string, never>> => ({ component: CardIn, props: {} });
export const diveIn = (): TransitionPresentation<Record<string, never>> => ({ component: DiveIn, props: {} });
