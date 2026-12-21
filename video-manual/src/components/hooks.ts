import { useCurrentFrame, useVideoConfig, spring, interpolate, Easing } from 'remotion';
import { LEAD } from '../timing';

/** Seconds relative to the start of the voiceover inside the current part. */
export const useT = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return f / fps - LEAD;
};

/** Spring that starts at voice-time `at` (seconds). */
export const useSpringAt = (at: number, config: Parameters<typeof spring>[0]['config'] = {}, durationInFrames?: number) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: f - Math.round((at + LEAD) * fps), fps, config: { damping: 14, mass: 0.9, stiffness: 120, ...config }, durationInFrames });
};

export const springAt = (t: number, at: number, fps: number, config: Parameters<typeof spring>[0]['config'] = {}) =>
  spring({ frame: Math.round((t - at) * fps), fps, config: { damping: 14, mass: 0.9, stiffness: 120, ...config } });

export const ease = Easing.bezier(0.33, 0, 0.15, 1);
export const ramp = (t: number, a: number, b: number, from = 0, to = 1, easing = ease) =>
  interpolate(t, [a, b], [from, to], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing });

/** 0→1 fade-in at `a`, 1→0 fade-out at `b` (each over `d` seconds). */
export const window01 = (t: number, a: number, b = Infinity, d = 0.35) => {
  const i = ramp(t, a, a + d);
  const o = b === Infinity ? 1 : ramp(t, b, b + d, 1, 0);
  return Math.min(i, o);
};
