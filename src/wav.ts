// Turns any recording the browser can play (m4a, mp3, aac, amr, 3gp, ogg...) into a plain
// 16 kHz mono WAV file. The AI service only accepts a short list of formats, and phone
// recorders save in all sorts of others. Nothing leaves the phone during this step.

const RATE = 16000;

type AudioCtor = typeof AudioContext;
const ctor = (): AudioCtor | undefined =>
  window.AudioContext || (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;

function encodeWav(samples: Float32Array): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buffer);
  const text = (at: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(at + i, s.charCodeAt(i)); };
  text(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); text(8, 'WAVE');
  text(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  text(36, 'data'); v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

/** Resolves with a WAV blob, or rejects when this browser cannot read the recording. */
export async function toWav(file: Blob): Promise<Blob> {
  const Ctx = ctor();
  if (!Ctx) throw new Error('no audio support');
  const ctx = new Ctx();
  try {
    const decoded = await ctx.decodeAudioData(await file.arrayBuffer());
    const frames = Math.max(1, Math.ceil(decoded.duration * RATE));
    const offline = new OfflineAudioContext(1, frames, RATE); // mixes to mono and resamples
    const src = offline.createBufferSource();
    src.buffer = decoded;
    src.connect(offline.destination);
    src.start();
    const rendered = await offline.startRendering();
    return encodeWav(rendered.getChannelData(0));
  } finally {
    void ctx.close();
  }
}
