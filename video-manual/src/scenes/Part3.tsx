import React from 'react';
import { AbsoluteFill } from 'remotion';
import { C, F } from '../theme';
import { useT, ramp, window01 } from '../components/hooks';
import { Board } from '../components/Board';
import { PieceLayer, PieceSfx, PieceSpec, Sfx } from '../components/Pieces';
import { Marks, Ring, Dot, Arrow, Cross } from '../components/Marks';
import { Captions, Card, Note, PartTag, Stamp, Title } from '../components/Text';
import { Paper } from '../components/Paper';
import { Camera, Voice } from '../components/Stage';
import { nodeXY, traySlot } from '../board-geom';

export const LINES: [number, number, string][] = [
  [0.05, 3.9, 'Khel sadhai *Bakhra* bata suru hunchha.'],
  [4.48, 9.0, '*Pahilo charan* ma... tapaai le board ko jun sukai khali thaun ma'],
  [9.1, 13.4, 'click garera, *ek-ek wota* Bakhra rakhnu parchha.'],
  [13.69, 16.85, 'Rakhda kheri *ekdam sochera* rakhnu parchha,'],
  [16.89, 21.75, 'kina bhane, Bakhra ekkai thaun ma base bhane... _Bagh le sajilai khana sakchha_.'],
  [21.91, 28.0, 'Yaad rakhnus... sabai *20 wota* Bakhra board ma narakhunjel samma,'],
  [28.2, 32.2, 'tapaai le Bakhra lai yeta uta _sarnu mildaina_.'],
];

const CORNERS = [0, 4, 20, 24];
const PLACE: [number, number][] = [[9.7, 12], [10.6, 2], [11.4, 22], [12.2, 10]]; // [time, node]
const tigers: PieceSpec[] = CORNERS.map((n) => ({ id: `t${n}`, kind: 'tiger', keys: [{ t: -5, at: n, how: 'instant' }] }));
const goats: PieceSpec[] = Array.from({ length: 20 }, (_, i) => {
  const slot = 19 - i; // take from the right end of the tray
  const place = PLACE[i];
  return {
    id: `g${slot}`,
    kind: 'goat',
    keys: [{ t: -5, at: { tray: slot }, how: 'instant', s: 0.45 }, ...(place ? [{ t: place[0], at: place[1], how: 'fly' as const, s: 1 }] : [])],
  };
});
const ghost: PieceSpec = { id: 'ghost', kind: 'goat', ghost: true, keys: [{ t: 17.7, at: 9, how: 'drop' }], hideAt: 21.7 };
const pieces = [...tigers, ...goats, ghost];
const EMPTY = Array.from({ length: 25 }, (_, n) => n).filter((n) => !CORNERS.includes(n));

/** Mouse pointer that glides in and clicks. */
const Pointer: React.FC<{ from: { x: number; y: number }; to: { x: number; y: number }; at: number; clickAt: number; until: number }> = ({ from, to, at, clickAt, until }) => {
  const t = useT();
  const o = window01(t, at, until, 0.25);
  if (o <= 0) return null;
  const p = ramp(t, at, clickAt - 0.1);
  const x = from.x + (to.x - from.x) * p + Math.sin(p * Math.PI) * 30;
  const y = from.y + (to.y - from.y) * p - Math.sin(p * Math.PI) * 60;
  const press = t >= clickAt && t < clickAt + 0.18 ? 0.86 : 1;
  const ripple = ramp(t, clickAt, clickAt + 0.6);
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, opacity: o }}>
      {t >= clickAt ? <circle cx={to.x} cy={to.y} r={20 + ripple * 60} fill="none" stroke={C.marigold} strokeWidth={5} opacity={1 - ripple} /> : null}
      <g transform={`translate(${x} ${y}) scale(${press * 1.5})`}>
        <path d="M0 0 L0 34 L9 26 L15 40 L21 37 L15 24 L27 24 Z" fill="#fff" stroke={C.ink} strokeWidth={2.5} strokeLinejoin="round" />
      </g>
    </svg>
  );
};

const TrayCount: React.FC = () => {
  const t = useT();
  const left = 20 - PLACE.filter(([a]) => t >= a + 0.4).length;
  const hot = t >= 23.6 && t < 28.2;
  return (
    <div style={{ position: 'absolute', left: 1170, top: 728, fontFamily: F.ui, fontWeight: 700, fontSize: 32, color: hot ? C.sindoor : C.woodLight, transform: `scale(${hot ? 1.08 : 1})`, transformOrigin: 'left center' }}>
      Rakhna baaki: <span style={{ fontFamily: F.display, fontSize: 40, color: hot ? C.sindoor : C.ink }}>{left}</span> / 20
    </div>
  );
};

export const Part3: React.FC = () => {
  const t = useT();
  const c12 = nodeXY(12);
  return (
    <AbsoluteFill>
      <Paper />
      <Camera shots={[{ t: 17.3, x: 980, y: 520, z: 1.03 }, { t: 21.8, x: 960, y: 540, z: 1 }]}>
        <Board />
        <Marks>
          {EMPTY.map((n) => {
            const d = Math.hypot((n % 5) - 2, Math.floor(n / 5) - 2);
            return <Dot key={n} node={n} at={7.4 + d * 0.12} until={9.55} color={C.marigold} />;
          })}
          <Ring node={9} at={18.2} until={21.7} color={C.sindoor} />
          <Arrow from={4} to={14} at={19.7} until={21.7} bend={-70} color={C.sindoor} inset={50} />
          <Arrow from={12} to={11} at={29.6} until={32.6} color={C.ink} width={6} />
          <Cross at={{ x: (nodeXY(12).x + nodeXY(11).x) / 2, y: nodeXY(12).y }} t0={31.3} until={32.8} size={34} />
        </Marks>
        <PieceLayer pieces={pieces} shakeIds={[{ id: 'g19', at: 30.1 }]} glow={(id, tt) => (id === 't4' && tt > 19.6 && tt < 21.7 ? 'rgba(200,16,46,0.75)' : undefined)} />
        <Pointer from={{ x: 1300, y: 700 }} to={{ x: c12.x + 8, y: c12.y + 8 }} at={8.2} clickAt={9.35} until={10.2} />

        <Title x={1150} y={110} at={-0.3} kicker="Pahilo charan">Bakhra rakhne</Title>
        <Card x={1150} y={330} w={640} at={0.6} until={13.5} icon="goat" accent={C.blue}>Pahilo palo: <b style={{ color: C.blue }}>Bakhra</b></Card>
        <Stamp x={1450} y={540} at={4.5} until={13.5}>Charan 1 · Rakhne</Stamp>
        <Note x={1170} y={340} at={13.7} until={21.75} size={64} color={C.ink}>Sochera rakhnus!</Note>
        <Note x={1170} y={450} at={20.2} until={21.75} size={48} color={C.sindoor}>eklai bhayo bhane... Bagh le khanchha!</Note>
        <Note x={1170} y={330} at={21.9} size={64} color={C.sindoor}>Yaad rakhnus!</Note>
        <Card x={1150} y={440} w={660} at={23.6} icon="goat" accent={C.sindoor}>20 wota narakhunjel... <b style={{ color: C.sindoor }}>sarna mildaina</b></Card>
        <TrayCount />
      </Camera>

      <Sfx at={9.35} src="sfx/tok.wav" vol={0.3} />
      <Sfx at={31.3} src="sfx/thud.wav" vol={0.35} />
      <PieceSfx pieces={pieces} />
      <PartTag n={3} name="Bakhra rakhne tarika" />
      <Captions lines={LINES} />
      <Voice part={3} />
    </AbsoluteFill>
  );
};
