import React from 'react';
import { AbsoluteFill } from 'remotion';
import { C } from '../theme';
import { Board } from '../components/Board';
import { PieceLayer, PieceSfx, PieceSpec, Sfx } from '../components/Pieces';
import { Marks, Ring, Dot, Arrow, Cross, EdgeGlow } from '../components/Marks';
import { Captions, Card, CaptureMeter, Note, PartTag, Title } from '../components/Text';
import { Paper } from '../components/Paper';
import { Camera, Coach, Voice } from '../components/Stage';
import { nodeXY } from '../board-geom';

export const LINES: [number, number, string][] = [
  [1.15, 4.95, 'Aba hernus, *Bagh* kasari chaldachha bhanera.'],
  [5.58, 11.6, 'Bagh board ko line ma *ek kadam*... jun sukai khali thaun ma sarna sakchha.'],
  [11.83, 14.4, '*Sidha* pani, ra *chhadke* pani.'],
  [14.58, 18.1, 'Aba Bagh le Bakhra kasari khanchha?'],
  [18.45, 23.95, 'Yadi Bagh ko thikkai agadi *euta matra* Bakhra chha...'],
  [24.0, 27.1, 'ra tesko pachhadi *khali thaun* chha bhane...'],
  [27.39, 31.95, 'Bagh tyo Bakhra mathi *ufrera* arko thaun ma jaanchha,'],
  [32.24, 34.55, 'ra tyo Bakhra _khanchha_.'],
  [34.88, 36.95, 'Tara euta kura yaad rakhnus:'],
  [37.02, 41.7, 'Bagh le *ek patak ma euta matra* Bakhra khana sakchha.'],
  [42.22, 47.7, '*Dui wota* Bakhra sangai chhan bhane... mathi _ufrina mildaina_.'],
];

// captured-goat meter: first slot centre (see CaptureMeter layout)
const METER = { x: 1170, y: 620 };
const SLOT0 = { x: METER.x + 37, y: METER.y + 45 + 8 + 37 };

const pieces: PieceSpec[] = [
  { id: 't0', kind: 'tiger', keys: [{ t: -5, at: 0, how: 'instant' }] },
  { id: 't4', kind: 'tiger', keys: [{ t: -5, at: 4, how: 'instant' }] },
  { id: 't20', kind: 'tiger', keys: [{ t: -5, at: 20, how: 'instant' }] },
  {
    id: 't24', kind: 'tiger',
    keys: [
      { t: -5, at: 24, how: 'instant' },
      { t: 10.3, at: 19, how: 'slide' },
      { t: 12.0, at: 14, how: 'slide' },
      { t: 13.55, at: 18, how: 'slide' },
      { t: 29.15, at: 16, how: 'jump' },
      { t: 45.25, at: 6, how: 'bump' },
    ],
  },
  { id: 'g2', kind: 'goat', keys: [{ t: -5, at: 2, how: 'instant' }] },
  { id: 'g10', kind: 'goat', keys: [{ t: -5, at: 10, how: 'instant' }] },
  { id: 'g17', kind: 'goat', keys: [{ t: 19.3, at: 17, how: 'drop' }], removeAt: 33.0, capturedTo: SLOT0, hideAt: 34.6 },
  { id: 'g11', kind: 'goat', keys: [{ t: 43.0, at: 11, how: 'drop' }] },
  { id: 'g6', kind: 'goat', keys: [{ t: 43.6, at: 6, how: 'drop' }] },
];

export const Part4: React.FC = () => {
  const mid = (a: number, b: number) => ({ x: (nodeXY(a).x + nodeXY(b).x) / 2, y: (nodeXY(a).y + nodeXY(b).y) / 2 });
  return (
    <AbsoluteFill>
      <Paper />
      <Camera shots={[{ t: 1.1, x: 990, y: 600, z: 1.04 }, { t: 14.5, x: 960, y: 560, z: 1.02 }, { t: 34.8, x: 960, y: 540, z: 1 }]}>
        <Board />
        <Marks>
          <Ring node={24} at={1.2} until={10.2} />
          <EdgeGlow a={24} b={18} at={6.5} until={10.2} />
          <EdgeGlow a={24} b={19} at={6.7} until={10.2} />
          <EdgeGlow a={24} b={23} at={6.9} until={10.2} />
          <Dot node={18} at={8.3} until={10.2} />
          <Dot node={19} at={8.45} until={10.2} />
          <Dot node={23} at={8.6} until={10.2} />
          <Arrow from={19} to={14} at={11.5} until={14.5} color={C.ink} />
          <Arrow from={14} to={18} at={13.0} until={14.5} color={C.blue} />

          <Ring node={17} at={21.6} until={33.0} color={C.marigold} />
          <Dot node={16} at={24.9} until={29.2} />
          <Ring node={18} at={27.3} until={30.0} color={C.sindoor} pulse={false} />
          <Arrow from={18} to={16} at={27.5} until={31.5} bend={130} color={C.sindoor} inset={40} draw={1.0} />

          <Ring node={11} at={43.9} until={47.8} color={C.sindoor} dash />
          <Ring node={6} at={44.1} until={47.8} color={C.sindoor} dash />
          <Arrow from={16} to={6} at={44.4} until={47.8} bend={110} color={C.ink} inset={40} />
          <Cross at={mid(11, 6)} t0={45.85} until={47.8} size={42} />
        </Marks>
        <PieceLayer pieces={pieces} glow={(id, tt) => (id === 't24' && tt > 27.3 && tt < 29.1 ? 'rgba(245,158,11,0.8)' : undefined)} />

        <Title x={1150} y={110} at={-0.3} until={14.4} kicker="Bagh ko palo">Bagh kasari chalchha?</Title>
        <Note x={1170} y={350} at={7.4} until={14.4} size={58}>• line ma <span style={{ color: C.sindoor }}>ek kadam</span></Note>
        <Note x={1170} y={440} at={11.8} until={14.4} size={58}>• sidha <span style={{ fontFamily: 'Baloo 2' }}>↑</span></Note>
        <Note x={1170} y={530} at={13.35} until={14.4} size={58} color={C.blue}>• chhadke <span style={{ fontFamily: 'Baloo 2' }}>↘</span></Note>

        <Title x={1150} y={110} at={14.6} until={34.7} kicker="Ani...">Bagh le kasari khanchha?</Title>
        <Note x={1170} y={360} at={21.6} until={34.7} size={50}>1. agadi <span style={{ color: '#b9520e' }}>euta matra</span> Bakhra</Note>
        <Note x={1170} y={440} at={24.9} until={34.7} size={50}>2. pachhadi <span style={{ color: C.tulsi }}>khali thaun</span></Note>
        <Note x={1170} y={520} at={28.6} until={34.7} size={50} color={C.sindoor}>3. ufrera khanchha!</Note>
        <CaptureMeter x={METER.x} y={METER.y} at={18.4} until={34.7} fills={[33.85]} />

        <Title x={1150} y={110} at={34.85} kicker="Tara...">Yaad rakhnus</Title>
        <Card x={1150} y={330} w={660} at={37.0} icon="tiger">Ek patak ma <b style={{ color: C.sindoor }}>euta matra</b> Bakhra</Card>
        <Card x={1150} y={490} w={660} at={42.4} icon="goat" accent={C.blue}>Dui wota sangai = <b style={{ color: C.sindoor }}>ufrina mildaina</b></Card>
      </Camera>
      <Coach who="tiger" pose="side" x={1560} y={640} h={330} at={34.9} talk={[[34.88, 47.5]]} />

      <Sfx at={45.85} src="sfx/thud.wav" vol={0.35} />
      <PieceSfx pieces={pieces} />
      <PartTag n={4} name="Bagh ko chaal ra khane tarika" />
      <Captions lines={LINES} />
      <Voice part={4} />
    </AbsoluteFill>
  );
};
