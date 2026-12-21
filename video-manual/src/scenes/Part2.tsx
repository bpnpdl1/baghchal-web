import React from 'react';
import { AbsoluteFill, useVideoConfig } from 'remotion';
import { C } from '../theme';
import { useT, ramp, springAt } from '../components/hooks';
import { Board } from '../components/Board';
import { PieceLayer, PieceSfx, PieceSpec, Sfx } from '../components/Pieces';
import { Marks, Ring, Lock } from '../components/Marks';
import { Captions, Card, CaptureMeter, Note, PartTag, Stamp, Title } from '../components/Text';
import { Paper } from '../components/Paper';
import { Camera, Voice } from '../components/Stage';

export const LINES: [number, number, string][] = [
  [0.05, 2.5, 'Suru ma board hernus.'],
  [2.68, 8.4, 'Yo khel ma *4 wota Bagh* ra *20 wota Bakhra* hunchhan.'],
  [9.0, 13.9, 'Khel suru huda, 4 wota Bagh board ko *charai kuna* ma baschhan.'],
  [14.0, 19.9, 'Ani Bakhra haru chai... board baira *palai palo* aauna ko lagi kurchhan.'],
  [20.05, 23.95, '*Bagh* ko kaam bhaneko Bakhra khane ho.'],
  [24.16, 29.7, 'Yadi Bagh le *5 wota Bakhra* khayo bhane... Bagh jitchha.'],
  [30.0, 35.4, 'Ani *Bakhra* ko kaam bhaneko... charai wota Bagh lai'],
  [35.5, 39.9, 'yesari thunne, ki Bagh haru katai pani hallina nasakun.'],
  [40.0, 43.7, 'Yasto bhayo bhane... *Bakhra jitchha*.'],
];

const CORNERS = [0, 4, 20, 24];
const tigers: PieceSpec[] = CORNERS.map((n, i) => ({ id: `t${n}`, kind: 'tiger', keys: [{ t: 10.6 + i * 0.6, at: n, how: 'drop' }] }));
const tray: PieceSpec[] = Array.from({ length: 20 }, (_, i) => ({ id: `g${i}`, kind: 'goat', keys: [{ t: 14.5 + i * 0.09, at: { tray: i }, how: 'pop', s: 0.45, silent: i % 4 !== 0 }] }));

export const Part2: React.FC = () => {
  const t = useT();
  const { fps } = useVideoConfig();
  const boardIn = springAt(t, 0.7, fps, { damping: 16, stiffness: 90 });
  return (
    <AbsoluteFill>
      <Paper />
      <Camera shots={[{ t: 0.6, x: 960, y: 540, z: 1.0 }, { t: 9.0, x: 900, y: 540, z: 1.03 }, { t: 20, x: 960, y: 540, z: 1 }]}>
        <Board opacity={Math.min(1, boardIn * 1.5)} rise={(1 - boardIn) * 120} />
        <Marks>
          {CORNERS.map((n, i) => <Ring key={n} node={n} at={12.0 + i * 0.12} until={13.9} dash />)}
        </Marks>
        <PieceLayer pieces={[...tigers, ...tray]} />
        <Marks>
          {CORNERS.map((n, i) => <Lock key={n} node={n} at={35.7 + i * 0.25} until={43.6} />)}
        </Marks>

        <Title x={1150} y={110} at={-0.3} until={19.9} kicker="Suru ma...">Khel ko setup</Title>
        <Card x={1150} y={330} w={620} at={4.05} until={19.9} icon="tiger">4 wota <b style={{ color: '#b9520e' }}>Bagh</b></Card>
        <Card x={1150} y={480} w={620} at={5.7} until={19.9} icon="goat" accent={C.blue}>20 wota <b style={{ color: C.blue }}>Bakhra</b></Card>
        <Note x={1170} y={700} at={14.2} until={43.7} size={44} color={C.woodLight}>Board baira, palo kurdai...</Note>

        <Title x={1150} y={110} at={20.0} kicker="Kaam ke ho?">Kasari jitne?</Title>
        <Card x={1150} y={330} w={660} at={20.1} until={29.9} icon="tiger">Bagh ko kaam: <b style={{ color: C.sindoor }}>Bakhra khane</b></Card>
        <CaptureMeter x={1170} y={490} at={24.3} until={29.9} fills={[25.4, 25.75, 26.1, 26.45, 26.9]} tigerWinAt={26.9} />
        <Stamp x={1480} y={680} at={28.6} until={29.9}>Bagh jitchha!</Stamp>

        <Card x={1150} y={330} w={660} at={30.1} icon="goat" accent={C.blue}>Bakhra ko kaam: <b style={{ color: C.blue }}>Bagh lai thunne</b></Card>
        <Note x={1170} y={500} at={37.0} size={48} color={C.sindoorDeep}>katai pani hallina nasakun!</Note>
        <Stamp x={1480} y={660} at={41.0} color={C.tulsi}>Bakhra jitchha!</Stamp>
      </Camera>

      {[25.4, 25.75, 26.1, 26.45, 26.9].map((a) => <Sfx key={a} at={a} src="sfx/tok.wav" vol={0.35} />)}
      <Sfx at={28.6} src="sfx/thud.wav" vol={0.4} />
      <Sfx at={28.7} src="sfx/chime.wav" vol={0.35} />
      {[35.7, 35.95, 36.2, 36.45].map((a) => <Sfx key={a} at={a} src="sfx/tok.wav" vol={0.4} />)}
      <Sfx at={41.0} src="sfx/thud.wav" vol={0.4} />
      <Sfx at={41.1} src="sfx/chime.wav" vol={0.4} />
      <PieceSfx pieces={[...tigers, ...tray]} />
      <PartTag n={2} name="Setup ra niyam" />
      <Captions lines={LINES} />
      <Voice part={2} />
    </AbsoluteFill>
  );
};
