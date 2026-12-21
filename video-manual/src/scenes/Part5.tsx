import React from 'react';
import { AbsoluteFill } from 'remotion';
import { C, F } from '../theme';
import { useT } from '../components/hooks';
import { Board } from '../components/Board';
import { PieceLayer, PieceSfx, PieceSpec, Sfx } from '../components/Pieces';
import { Marks, Ring, Dot, Arrow, Cross, Check, EdgeGlow } from '../components/Marks';
import { Captions, Card, CaptureMeter, Note, PartTag, Stamp, Title } from '../components/Text';
import { Paper } from '../components/Paper';
import { Camera, Voice } from '../components/Stage';
import { nodeXY } from '../board-geom';

export const LINES: [number, number, string][] = [
  [0.05, 4.95, 'Jaba tapaai le sabai *20 wota* Bakhra board ma rakhisaknuhunchha...'],
  [5.64, 9.1, 'taba khel ko *dosro charan* suru hunchha.'],
  [9.56, 13.9, 'Aba Bakhra haru pani... ek thaun bata arko thaun ma,'],
  [14.0, 17.4, 'line ma *ek-ek kadam* sarna sakchhan.'],
  [17.88, 21.9, 'Yo bela *ekdam sochera* khelnu parchha.'],
  [22.39, 26.3, 'Bakhra haru le *ek-arkalai sath* dinu parchha...'],
  [26.74, 31.6, 'ra Bagh ko aghi pachhi khali thaun nachhodikana,'],
  [31.82, 36.0, '*Bagh ko bato roknu* parchha.'],
];

// Rule-checked position (scripts/find-positions.mjs): 18 goats on board, 2 already captured, 3 empty points.
const TIGERS = [15, 17, 18, 22];
const GOATS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 16, 20, 23, 24];

const pieces: PieceSpec[] = [
  ...TIGERS.map((n) => ({
    id: `t${n}`, kind: 'tiger' as const,
    keys: n === 22 ? [{ t: -5, at: 22, how: 'instant' as const }, { t: 19.3, at: 21, how: 'slide' as const }] : [{ t: -5, at: n, how: 'instant' as const }],
  })),
  ...GOATS.map((n, i) => {
    const appear = { t: 0.25 + i * 0.2, at: n, how: 'drop' as const, silent: i % 3 !== 0 };
    if (n === 11) return { id: `g${n}`, kind: 'goat' as const, keys: [appear, { t: 16.2, at: 12, how: 'slide' as const }] };
    if (n === 10) return { id: `g${n}`, kind: 'goat' as const, keys: [appear, { t: 33.3, at: 11, how: 'slide' as const }] };
    return { id: `g${n}`, kind: 'goat' as const, keys: [appear] };
  }),
];

const SUPPORT: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4], [5, 6], [6, 7], [7, 8], [8, 9], [1, 6], [2, 7], [3, 8], [8, 13], [13, 14], [9, 14]];

const Counter: React.FC = () => {
  const t = useT();
  const n = Math.min(20, 2 + GOATS.filter((_, i) => t >= 0.25 + i * 0.2).length);
  return (
    <div style={{ position: 'absolute', left: 1170, top: 640, fontFamily: F.ui, fontWeight: 700, fontSize: 34, color: C.woodLight }}>
      Rakhiyeko Bakhra: <span style={{ fontFamily: F.display, fontSize: 44, color: n === 20 ? C.tulsi : C.ink }}>{n}</span> / 20
    </div>
  );
};

export const Part5: React.FC = () => (
  <AbsoluteFill>
    <Paper />
    <Camera shots={[{ t: 26.5, x: 940, y: 560, z: 1.02 }, { t: 35.5, x: 960, y: 540, z: 1 }]}>
      <Board />
      <Marks>
        <Ring node={11} at={13.0} until={16.1} color={C.blue} />
        <EdgeGlow a={11} b={12} at={14.0} until={16.6} />
        <Dot node={12} at={14.3} until={16.2} />
        <Ring node={22} at={18.4} until={19.2} color={C.sindoor} />
        {SUPPORT.map(([a, b], i) => <EdgeGlow key={i} a={a} b={b} at={22.6 + i * 0.12} until={26.4} color={C.tulsiLight} />)}
        <Ring node={21} at={27.0} until={34.6} color={C.sindoor} pulse={false} />
        <Arrow from={21} to={11} at={27.8} until={34.8} bend={120} color={C.sindoor} inset={40} draw={0.9} />
        <Dot node={11} at={29.3} until={33.3} color={C.sindoor} />
        <Ring node={10} at={31.9} until={33.3} color={C.tulsi} />
      </Marks>
      <PieceLayer pieces={pieces} />
      <Marks>
        <Cross at={{ x: (nodeXY(21).x + nodeXY(11).x) / 2 + 60, y: (nodeXY(21).y + nodeXY(11).y) / 2 }} t0={33.95} until={36.5} size={36} />
        <Check at={{ x: nodeXY(11).x + 70, y: nodeXY(11).y - 75 }} t0={34.4} until={36.5} size={36} />
      </Marks>

      <Title x={1150} y={110} at={-0.3} kicker="Dosro charan">Bakhra sarne</Title>
      <Counter />
      <CaptureMeter x={1170} y={720} at={0.5} fills={[-5, -5]} />
      <Stamp x={1460} y={350} at={5.7} until={9.4}>Charan 2 · Sarne</Stamp>
      <Card x={1150} y={330} w={660} at={9.7} until={17.7} icon="goat" accent={C.blue}>Line ma <b style={{ color: C.blue }}>ek-ek kadam</b> sarna milchha</Card>
      <Note x={1170} y={340} at={17.9} until={22.3} size={60}>Sochera khelnus!</Note>
      <Card x={1150} y={330} w={660} at={22.4} until={26.6} icon="goat" accent={C.tulsi}>Ek-arkalai <b style={{ color: C.tulsi }}>sath dinus</b></Card>
      <Card x={1150} y={330} w={660} at={26.8} icon="goat" accent={C.sindoor}>Khali thaun nachhodnus,<br /><b style={{ color: C.sindoor }}>Bagh ko bato roknus</b></Card>
      <Stamp x={1470} y={540} at={34.6} color={C.tulsi}>Bato rokiyo!</Stamp>
    </Camera>

    <Sfx at={34.0} src="sfx/thud.wav" vol={0.3} />
    <Sfx at={34.6} src="sfx/chime.wav" vol={0.3} />
    <PieceSfx pieces={pieces} />
    <PartTag n={5} name="Bakhra sarne tarika" />
    <Captions lines={LINES} />
    <Voice part={5} />
  </AbsoluteFill>
);
