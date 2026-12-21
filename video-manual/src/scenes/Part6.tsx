import React from 'react';
import { AbsoluteFill, useVideoConfig } from 'remotion';
import { C, F } from '../theme';
import { useT, ramp, springAt, window01 } from '../components/hooks';
import { Board } from '../components/Board';
import { PieceLayer, PieceSfx, PieceSpec, Sfx, Token } from '../components/Pieces';
import { Marks, Lock } from '../components/Marks';
import { Captions, CaptureMeter, PartTag, Stamp, Title } from '../components/Text';
import { Paper } from '../components/Paper';
import { Camera, Coach, Voice } from '../components/Stage';

export const LINES: [number, number, string][] = [
  [0.05, 2.95, '*Ekdam sajilo* chha!'],
  [3.2, 6.6, 'Khel ma jitna ko lagi *dui wota* bato chhan.'],
  [6.74, 9.7, 'Yadi tapaai *Bagh* bannubhako chha bhane...'],
  [9.8, 13.5, '*5 wota Bakhra* khanu bhayo bhane, tapaai jitnuhunchha.'],
  [13.76, 17.6, 'Ani yadi tapaai *Bakhra* bannubhako chha bhane...'],
  [17.76, 22.2, 'sabai *4 wota Bagh* lai yesto thunnus,'],
  [22.29, 25.95, 'ki Bagh le *ek kadam pani* sarna nasakos.'],
  [26.45, 28.95, 'Taba tapaai *jitnuhunchha!*'],
];

// Rule-checked trapped position: tigers in the corners, every other point a goat except point 7.
const CORNERS = [0, 4, 20, 24];
const GOAT_NODES = Array.from({ length: 25 }, (_, n) => n).filter((n) => !CORNERS.includes(n) && n !== 7);
const pieces: PieceSpec[] = [
  ...CORNERS.map((n) => ({ id: `t${n}`, kind: 'tiger' as const, keys: [{ t: -5, at: n, how: 'instant' as const }] })),
  ...GOAT_NODES.map((n, i) => ({ id: `g${n}`, kind: 'goat' as const, keys: [{ t: 14.0 + i * 0.1, at: n, how: 'drop' as const, silent: i % 4 !== 0 }] })),
];

/** "Two ways to win" opener. */
const WaysCard: React.FC<{ x: number; at: number; n: number; who: 'tiger' | 'goat'; title: string; sub: string; focus?: [number, number] }> = ({ x, at, n, who, title, sub, focus }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  const sp = springAt(t, at, fps, { damping: 13 });
  const lit = focus ? t >= focus[0] && t < focus[1] : false;
  const dim = focus && t >= 6.7 && !lit ? 0.45 : 1;
  return (
    <div style={{ position: 'absolute', left: x, top: 240, width: 640, height: 420, opacity: Math.min(1, sp * 1.4) * dim, transform: `translateY(${(1 - sp) * 80}px) rotate(${n === 1 ? -2 : 2}deg) scale(${lit ? 1.04 : 1})`, background: '#fbf3e2', borderRadius: 22, boxShadow: '0 20px 40px rgba(43,23,9,0.25)', borderTop: `14px solid ${who === 'tiger' ? '#e67e22' : C.blue}`, padding: 40, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
      <div style={{ position: 'absolute', left: -26, top: -40, width: 80, height: 80, borderRadius: '50%', background: C.sindoor, color: '#fff', fontFamily: F.display, fontWeight: 800, fontSize: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 6px 14px rgba(0,0,0,0.25)' }}>{n}</div>
      <Token kind={who} size={150} />
      <div style={{ fontFamily: F.display, fontWeight: 800, fontSize: 56, color: C.ink }}>{title}</div>
      <div style={{ fontFamily: F.ui, fontWeight: 600, fontSize: 36, color: C.woodLight, textAlign: 'center' }}>{sub}</div>
    </div>
  );
};

export const Part6: React.FC = () => {
  const t = useT();
  const a = 1 - ramp(t, 13.4, 14.0);
  const b = ramp(t, 13.5, 14.1);
  return (
    <AbsoluteFill>
      <Paper />
      {a > 0 ? (
        <AbsoluteFill style={{ opacity: a }}>
          <Camera>
            <Title x={560} y={70} w={820} at={-0.3} kicker="Ekdam sajilo!">Jitne dui wota bato</Title>
            <WaysCard x={230} at={3.3} n={1} who="tiger" title="Bagh ko jit" sub="5 wota Bakhra khane" focus={[6.7, 13.5]} />
            <WaysCard x={1050} at={4.9} n={2} who="goat" title="Bakhra ko jit" sub="4 wota Bagh lai thunne" focus={[13.6, 99]} />
            <CaptureMeter x={300} y={720} at={8.8} fills={[9.8, 10.1, 10.4, 10.7, 11.1]} tigerWinAt={11.1} />
            <Stamp x={540} y={560} at={12.0} rotate={-10} size={64}>Bagh jityo!</Stamp>
          </Camera>
        </AbsoluteFill>
      ) : null}
      {b > 0 ? (
        <AbsoluteFill style={{ opacity: b }}>
          <Camera shots={[{ t: 17.7, x: 960, y: 540, z: 1.02 }]}>
            <Board />
            <PieceLayer pieces={pieces} shakeIds={CORNERS.map((n, i) => ({ id: `t${n}`, at: 23.0 + i * 0.18 }))} />
            <Marks>
              {CORNERS.map((n, i) => <Lock key={n} node={n} at={19.6 + i * 0.35} />)}
            </Marks>
            <Title x={1150} y={110} at={13.8} kicker="Bakhra bannubhayo bhane...">Bagh lai thunnus!</Title>
            <div style={{ position: 'absolute', left: 1170, top: 360, fontFamily: F.ui, fontWeight: 700, fontSize: 40, color: C.ink, opacity: window01(t, 22.4) }}>
              Bagh ko chaal: <span style={{ fontFamily: F.display, fontSize: 64, color: C.sindoor }}>0</span>
            </div>
            <Stamp x={1480} y={600} at={26.5} color={C.tulsi} size={64}>Bakhra jityo!</Stamp>
          </Camera>
        </AbsoluteFill>
      ) : null}
      <Coach who="tiger" pose="right" x={980} y={680} h={300} at={6.6} until={13.3} talk={[[6.74, 13.3]]} />
      <Coach who="goat" pose="left" x={1580} y={620} h={340} at={26.3} talk={[[26.45, 28.9]]} />

      {[9.8, 10.1, 10.4, 10.7, 11.1].map((x) => <Sfx key={x} at={x} src="sfx/tok.wav" vol={0.4} />)}
      <Sfx at={12.0} src="sfx/thud.wav" vol={0.45} />
      <Sfx at={12.1} src="sfx/chime.wav" vol={0.4} />
      {CORNERS.map((n, i) => <Sfx key={n} at={19.6 + i * 0.35} src="sfx/tok.wav" vol={0.5} />)}
      <Sfx at={26.5} src="sfx/thud.wav" vol={0.45} />
      <Sfx at={26.6} src="sfx/chime.wav" vol={0.5} />
      <PieceSfx pieces={pieces} />
      <PartTag n={6} name="Khel kasari jitne?" />
      <Captions lines={LINES} />
      <Voice part={6} />
    </AbsoluteFill>
  );
};
