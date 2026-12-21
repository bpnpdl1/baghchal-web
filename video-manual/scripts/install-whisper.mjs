import { installWhisperCpp, downloadWhisperModel } from '@remotion/install-whisper-cpp';
const to = 'C:/Users/ACER/tools/whisper.cpp';
await installWhisperCpp({ to, version: '1.7.6' });
await downloadWhisperModel({ model: 'large-v3-turbo', folder: to });
console.log('done');
