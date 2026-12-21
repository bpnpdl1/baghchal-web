# BaghChal – How to Play (video manual)

Rendered with [Remotion](https://remotion.dev) (React → frame-by-frame MP4).

## Commands
- `npm run studio` – live preview in the browser, scrub the timeline
- `npm run render` – export `out/baghchal-how-to-play.mp4` (1920×1080, 30 fps)

## Sources
- Script: `../assets/vidieo guide/baghchal_video_manual_script_roman_nepali.txt`
- Voiceover originals: `../assets/vidieo guide/Voiceover/` (untouched)
- `public/vo-clean/` – cleaned copies: high-pass 80 Hz, light denoise, gentle compression, loudness -16 LUFS / -1.5 dBTP
- `public/sfx/` – original synthesized effects (tok, swish, thud, chime), made with ffmpeg

## Tools on this machine
- ffmpeg 9.1 (winget Gyan.FFmpeg)
- Remotion 4.0.550 + Chrome headless shell
- whisper.cpp + large-v3-turbo model in `C:/Users/ACER/tools/whisper.cpp` (word timings)

## Design rules (so it doesn't look templated)
- Palette from the game's CSS: lokta paper, sal wood, brass, sindoor red, marigold, Nepal blue. No neon gradients, no glassmorphism.
- Real texture: paper grain + wood grain + subtle vignette; slight camera drift (never perfectly still).
- Motion = springs with real mass/damping, staggered timings, objects overshoot and settle. No linear fades, no "every element slides up".
- Hand-drawn annotations (Caveat + wobbly SVG strokes drawn on), like a teacher marking a board.
- Every move has a sound; animations are cued to word timestamps from the voiceover.

## Chapter cards (spoken part titles)
- `src/scenes/ChapterCard.tsx`: a card before each of parts 2–6 with a tiger or goat tile, the title (Roman and Devanagari), and a chapter road along the bottom where a goat hops to the current stop.
- Transitions (`src/components/transitions.tsx`): `cardIn` (lesson sinks back, card rises over it) and `diveIn` (camera dives through the card into the lesson).
- Title voice: `public/vo-titles/partN.wav`, made with Microsoft Edge neural TTS (`ne-NP-SagarNeural`, +14 Hz, -4 %), then cleaned to -16 LUFS. Lines and timings are in `CHAPTERS` in `src/timing.ts`.
- To use your own recording instead, replace `public/vo-titles/partN.wav` and update `vo` (clip length) and `at` (when the title words start) in `CHAPTERS`.
