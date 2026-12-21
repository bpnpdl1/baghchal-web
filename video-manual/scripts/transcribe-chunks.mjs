// Split each cleaned voiceover at its pauses (<30 s chunks) and transcribe each chunk with Whisper.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
const FF = 'C:/Users/ACER/AppData/Local/Microsoft/WinGet/Links/ffmpeg.exe';
const W = 'C:/Users/ACER/tools/whisper.cpp';
const parts = process.argv.slice(2).length ? process.argv.slice(2) : ['1','2','3','4','5','6','7'];
fs.mkdirSync('timing/chunks', { recursive: true });
for (const p of parts) {
  const src = `public/vo-clean/part${p}.wav`;
  const txt = spawnSync(FF, ["-hide_banner","-i",src,"-af","silencedetect=n=-38dB:d=0.4","-f","null","-"], { encoding: "utf8" }).stderr;
  const starts = [...txt.matchAll(/silence_start: ([\d.]+)/g)].map(m => +m[1]);
  const ends = [...txt.matchAll(/silence_end: ([\d.]+)/g)].map(m => +m[1]);
  const dur = +execFileSync('C:/Users/ACER/AppData/Local/Microsoft/WinGet/Links/ffprobe.exe', ['-v','error','-show_entries','format=duration','-of','csv=p=0',src], { encoding: 'utf8' });
  const cuts = starts.map((s, i) => (s + (ends[i] ?? s)) / 2).filter(c => c > 1 && c < dur - 0.5);
  const bounds = [0, ...cuts, dur];
  const words = [];
  for (let i = 0; i < bounds.length - 1; i++) {
    const a = bounds[i], b = bounds[i + 1];
    const f = `timing/chunks/p${p}_${i}.wav`;
    execFileSync(FF, ['-v','error','-y','-ss',String(a),'-to',String(b),'-i',src,'-ar','16000','-ac','1',f]);
    execFileSync(`${W}/Release/whisper-cli.exe`, ['-m',`${W}/ggml-large-v3-turbo.bin`,'-f',f,'-l','ne','-mc','0','-ml','1','-sow','-ojf','-of',f.replace('.wav',''),'-t','8','-np'], { stdio: 'ignore' });
    const j = JSON.parse(fs.readFileSync(f.replace('.wav','.json'), 'utf8'));
    for (const s of j.transcription) { const w = s.text.trim(); if (w) words.push({ t: +(a + s.offsets.from / 1000).toFixed(2), e: +(a + s.offsets.to / 1000).toFixed(2), w }); }
  }
  fs.writeFileSync(`timing/part${p}.words.json`, JSON.stringify(words));
  console.log(`\n== part${p} (${dur.toFixed(1)}s) chunks at ${cuts.map(c=>c.toFixed(1)).join(', ')}`);
  console.log(words.map(x => `${x.t} ${x.w}`).join(' | '));
}
