// Kampung Kickoff — every sound is synthesized with WebAudio, so the game
// ships no audio files at all. All calls are safe before any user gesture:
// until then there is simply no sound.

let audioCtx = null;
let muted = false;
let noiseBuffer = null;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (muted || typeof window === 'undefined') return null;
  try {
    if (!audioCtx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      audioCtx = new Ctor();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  } catch {
    return null;
  }
}

function getNoise(ctx) {
  if (noiseBuffer) return noiseBuffer;
  const length = ctx.sampleRate;
  noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  return noiseBuffer;
}

// A short low thump: the ball being kicked.
export function playKick(power = 1) {
  const ctx = ensureContext();
  if (!ctx) return;
  try {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.09);
    gain.gain.setValueAtTime(0.35 * Math.min(1, power), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.13);
  } catch {
    // Sound is garnish: a failure here must never stop the game.
  }
}

// A referee's whistle: one blast, or two short blasts for full time.
export function playWhistle(blasts = 1) {
  const ctx = ensureContext();
  if (!ctx) return;
  try {
    for (let i = 0; i < blasts; i += 1) {
      const start = ctx.currentTime + i * 0.28;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const wobble = ctx.createOscillator();
      const wobbleGain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = 2150;
      wobble.frequency.value = 32;
      wobbleGain.gain.value = 90;
      wobble.connect(wobbleGain).connect(osc.frequency);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.12, start + 0.02);
      gain.gain.setValueAtTime(0.12, start + 0.18);
      gain.gain.linearRampToValueAtTime(0.0001, start + 0.24);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.25);
      wobble.start(start);
      wobble.stop(start + 0.25);
    }
  } catch {
    // See playKick.
  }
}

// The crowd roaring after a goal: filtered noise swelling, then fading.
export function playCheer() {
  const ctx = ensureContext();
  if (!ctx) return;
  try {
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getNoise(ctx);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.6;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.4, t + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 2.4);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t);
    src.stop(t + 2.5);
  } catch {
    // See playKick.
  }
}

// A tiny UI click for menu actions.
export function playClick() {
  const ctx = ensureContext();
  if (!ctx) return;
  try {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = 660;
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.08);
  } catch {
    // See playKick.
  }
}
