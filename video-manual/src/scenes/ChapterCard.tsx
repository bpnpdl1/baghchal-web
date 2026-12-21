import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig } from 'remotion';
import { evolvePath } from '@remotion/paths';
import { C, F } from '../theme';
import { CHAPTERS, LEAD } from '../timing';
import { useT, ramp, springAt, window01 } from '../components/hooks';
import { Paper } from '../components/Paper';
import { Camera } from '../components/Stage';
import { Token, Sfx } from '../components/Pieces';

const STOP_X = [420, 690, 960, 1230, 1500];
const ROAD_Y = 900;

/** Faint carved board lines in the background, so the card still feels like the game. */
const GhostBoard: React.FC = () => {
  const t = useT();
  const s = 150, ox = 1240, oy = 120;
  const lines: string[] = [];
  for (let i = 0; i < 5; i++) {
    lines.push(`M ${ox} ${oy + i * s} H ${ox + 4 * s}`, `M ${ox + i * s} ${oy} V ${oy + 4 * s}`);
  }
  lines.push(`M ${ox} ${oy} L ${ox + 4 * s} ${oy + 4 * s}`, `M ${ox + 4 * s} ${oy} L ${ox} ${oy + 4 * s}`);
  lines.push(`M ${ox + 2 * s} ${oy} L ${ox + 4 * s} ${oy + 2 * s} L ${ox + 2 * s} ${oy + 4 * s} L ${ox} ${oy + 2 * s} Z`);
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, opacity: 0.07, transform: `rotate(${-8 + t * 0.6}deg)`, transformOrigin: '1540px 420px' }}>
      {lines.map((d, i) => <path key={i} d={d} stroke={C.brassLight} strokeWidth={7} fill="none" strokeLinecap="round" />)}
    </svg>
  );
};

/** The chapter road along the bottom: one stop per lesson, a goat hops to the current one. */
const Road: React.FC<{ idx: number }> = ({ idx }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  const fromX = idx === 0 ? 250 : STOP_X[idx - 1];
  const toX = STOP_X[idx];
  const draw = ramp(t, -0.35, 0.75);
  const hop = ramp(t, 0.05, 0.85);
  const gx = fromX + (toX - fromX) * hop;
  const gy = ROAD_Y - 58 - Math.sin(hop * Math.PI) * 70;
  const land = springAt(t, 0.85, fps, { damping: 8, stiffness: 260, mass: 0.5 });
  const squash = hop >= 1 ? 1 - (1 - land) * 0.25 : 1;
  const curPop = springAt(t, 0.8, fps, { damping: 9, stiffness: 200 });
  const pulse = 1 + Math.max(0, Math.sin((t - 0.9) * 4)) * 0.18 * (t > 0.9 ? 1 : 0);
  const roadIn = window01(t, -0.6, Infinity, 0.4);
  const seg = evolvePath(draw, `M ${fromX} ${ROAD_Y} L ${toX} ${ROAD_Y}`);
  return (
    <div style={{ position: 'absolute', inset: 0, opacity: roadIn }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {/* whole road, still to walk */}
        <path d={`M 250 ${ROAD_Y} H ${STOP_X[4]}`} stroke={C.cream} strokeOpacity={0.28} strokeWidth={6} strokeDasharray="4 16" strokeLinecap="round" fill="none" />
        {/* road already walked */}
        {fromX > 250 || idx > 0 ? <path d={`M 250 ${ROAD_Y} H ${fromX}`} stroke={C.brass} strokeWidth={8} strokeLinecap="round" fill="none" /> : null}
        {/* the step to this chapter, drawn on */}
        <path d={`M ${fromX} ${ROAD_Y} L ${toX} ${ROAD_Y}`} stroke={C.marigold} strokeWidth={8} strokeLinecap="round" fill="none" strokeDasharray={seg.strokeDasharray} strokeDashoffset={seg.strokeDashoffset} />
      </svg>
      {CHAPTERS.map((ch, i) => {
        const done = i < idx, cur = i === idx;
        const sc = cur ? 0.6 + curPop * 0.4 : 1;
        return (
          <React.Fragment key={ch.part}>
            {cur ? <div style={{ position: 'absolute', left: STOP_X[i] - 46, top: ROAD_Y - 46, width: 92, height: 92, borderRadius: '50%', border: `4px solid ${C.marigoldLight}`, opacity: t > 0.9 ? 0.85 : 0, transform: `scale(${pulse})` }} /> : null}
            <div style={{ position: 'absolute', left: STOP_X[i] - 32, top: ROAD_Y - 32, width: 64, height: 64, borderRadius: '50%', transform: `scale(${sc})`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.display, fontWeight: 800, fontSize: 32, background: cur ? C.sindoor : done ? C.brass : 'transparent', border: cur || done ? `4px solid ${cur ? C.marigoldLight : C.brassLight}` : `4px dashed rgba(247,236,216,0.4)`, color: cur ? '#fff' : done ? C.woodDark : 'rgba(247,236,216,0.55)', boxShadow: cur || done ? '0 6px 14px rgba(0,0,0,0.35)' : undefined }}>
              {done ? (
                <svg width={34} height={34} viewBox="0 0 34 34"><path d="M 6 18 L 14 26 L 28 8" stroke={C.woodDark} strokeWidth={5.5} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
              ) : cur ? <div style={{ width: 16, height: 16, borderRadius: '50%', background: '#fff' }} /> : null}
            </div>
            <div style={{ position: 'absolute', left: STOP_X[i] - 130, width: 260, top: ROAD_Y + 46, textAlign: 'center', fontFamily: F.ui, fontWeight: cur ? 700 : 600, fontSize: cur ? 30 : 26, color: cur ? C.marigoldLight : done ? C.brassLight : 'rgba(247,236,216,0.5)' }}>
              {ch.short}
            </div>
          </React.Fragment>
        );
      })}
      <div style={{ position: 'absolute', left: gx - 34, top: gy - 34, opacity: ramp(t, -0.2, 0.1), transform: `scaleY(${squash}) scaleX(${2 - squash})`, transformOrigin: '50% 100%' }}>
        <Token kind="goat" size={68} />
      </div>
    </div>
  );
};

export const ChapterCard: React.FC<{ idx: number }> = ({ idx }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  const ch = CHAPTERS[idx];
  const numAt = -0.05;
  const ICONS: Record<number, ('tiger' | 'goat')[]> = { 2: ['tiger', 'goat'], 3: ['goat'], 4: ['tiger'], 5: ['goat'], 6: ['tiger', 'goat'] };
  const icons = ICONS[ch.part];
  const num = springAt(t, numAt, fps, { damping: 10, stiffness: 170, mass: 0.7 });
  const words = ch.roman.split(' ');
  const underW = Math.min(1180, 64 * ch.roman.length);
  const under = evolvePath(ramp(t, ch.at + 0.45, ch.at + 1.15), `M 6 16 C ${underW * 0.3} 4, ${underW * 0.62} 24, ${underW * 0.96} 10`);
  const deva = window01(t, ch.at + 0.6, Infinity, 0.45);
  return (
    <AbsoluteFill style={{ background: C.woodDark }}>
      <Paper dark />
      <Camera drift={6} shots={[{ t: -0.7, x: 960, y: 540, z: 1 }, { t: 0.2, x: 975, y: 545, z: 1.035 }]}>
        <GhostBoard />

        {/* picture tile: who this chapter is about */}
        <div style={{ position: 'absolute', left: 190, top: 330, width: 250 }}>
          <div style={{ width: 230, height: 230, margin: '0 auto', borderRadius: 34, background: `radial-gradient(circle at 35% 30%, #e3263f, ${C.sindoor} 55%, ${C.sindoorDeep})`, border: `6px solid ${C.brassLight}`, boxShadow: '0 22px 40px rgba(0,0,0,0.5), inset 0 -8px 14px rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: num > 0.01 ? 1 : 0, transform: `scale(${num}) rotate(${-5 + (1 - num) * -25}deg)` }}>
            {icons.length === 1 ? (
              <Token kind={icons[0]} size={160} />
            ) : (
              <div style={{ position: 'relative', width: 190, height: 170 }}>
                <div style={{ position: 'absolute', left: 0, top: 0 }}><Token kind={icons[0]} size={120} /></div>
                <div style={{ position: 'absolute', right: 0, bottom: 0 }}><Token kind={icons[1]} size={120} /></div>
              </div>
            )}
          </div>
        </div>

        {/* title */}
        <div style={{ position: 'absolute', left: 530, top: 250, width: 1250 }}>
          {ch.kicker ? (
            <div style={{ fontFamily: F.hand, fontWeight: 700, fontSize: 60, color: C.marigoldLight, transform: 'rotate(-2deg)', marginBottom: 2, clipPath: `inset(-20px ${100 - ramp(t, -0.05, 0.6) * 100}% -20px -20px)` }}>{ch.kicker}</div>
          ) : <div style={{ height: 76 }} />}
          <div style={{ fontFamily: F.display, fontWeight: 800, fontSize: ch.roman.length > 24 ? 100 : 116, lineHeight: 1.0, color: C.cream, letterSpacing: -2, textShadow: '0 6px 22px rgba(0,0,0,0.45)', display: 'flex', flexWrap: 'wrap', columnGap: '0.26em' }}>
            {words.map((w, k) => {
              const sp = springAt(t, ch.at + k * 0.11, fps, { damping: 13, stiffness: 150 });
              return (
                <span key={k} style={{ display: 'inline-block', opacity: Math.min(1, sp * 1.6), transform: `translateY(${(1 - sp) * 46}px) rotate(${(1 - sp) * 4}deg)` }}>{w}</span>
              );
            })}
          </div>
          <svg width={underW + 20} height={34} style={{ display: 'block', marginTop: 8 }}>
            <path d={`M 6 16 C ${underW * 0.3} 4, ${underW * 0.62} 24, ${underW * 0.96} 10`} stroke={C.marigold} strokeWidth={11} fill="none" strokeLinecap="round" strokeDasharray={under.strokeDasharray} strokeDashoffset={under.strokeDashoffset} />
          </svg>
          <div style={{ fontFamily: F.deva, fontWeight: 600, fontSize: 52, color: C.brassLight, marginTop: 14, opacity: deva, transform: `translateX(${(1 - deva) * 24}px)` }}>{ch.deva}</div>
        </div>

        <Road idx={idx} />
      </Camera>

      <Sfx at={-0.62} src="sfx/swish.wav" vol={0.35} />
      <Sfx at={numAt + 0.05} src="sfx/thud.wav" vol={0.3} />
      <Sfx at={0.85} src="sfx/tok.wav" vol={0.45} />
      <Sfx at={ch.at + 0.5} src="sfx/chime.wav" vol={0.18} />
      <Sequence from={Math.round(LEAD * fps)} layout="none">
        <Audio src={staticFile(`vo-titles/part${ch.part}.wav`)} />
      </Sequence>
    </AbsoluteFill>
  );
};
