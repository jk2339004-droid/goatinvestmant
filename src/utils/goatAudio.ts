// Natural Web Audio API synthesizer for realistic goat bleats, baby kid voices,
// fresh grass munching, and morning farm bird ambience (zero external network assets).

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function playGoatVoice(kind: 'adult' | 'kid' = 'adult'): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const isKid = kind === 'kid';
  const duration = isKid ? 0.58 + Math.random() * 0.2 : 0.92 + Math.random() * 0.35;
  const baseFreq = isKid ? 360 + Math.random() * 75 : 165 + Math.random() * 40;

  // Main vocal cord source (rich harmonics for mammalian bleat)
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  osc1.type = 'sawtooth';
  osc2.type = 'triangle';

  osc1.frequency.setValueAtTime(baseFreq * 0.95, now);
  osc1.frequency.exponentialRampToValueAtTime(baseFreq * 1.12, now + duration * 0.2);
  osc1.frequency.exponentialRampToValueAtTime(baseFreq * 0.88, now + duration);

  osc2.frequency.setValueAtTime(baseFreq * 2.01, now);
  osc2.frequency.exponentialRampToValueAtTime(baseFreq * 1.82, now + duration);

  // Characteristic goat throat vibrato / flutter ("Maaa-aa-aah")
  const vibrato = ctx.createOscillator();
  const vibratoGain = ctx.createGain();
  vibrato.type = 'sine';
  vibrato.frequency.setValueAtTime(isKid ? 20 : 15.5, now);
  vibratoGain.gain.setValueAtTime(isKid ? 24 : 17, now);
  vibrato.connect(vibratoGain);
  vibratoGain.connect(osc1.frequency);

  // Rapid amplitude tremolo LFO to create authentic bleat warble
  const tremoloLfo = ctx.createOscillator();
  const tremoloDepth = ctx.createGain();
  tremoloLfo.type = 'sine';
  tremoloLfo.frequency.setValueAtTime(isKid ? 19 : 14.5, now);
  tremoloDepth.gain.setValueAtTime(0.28, now);

  // Dual formant bandpass vocal tract shaping
  const formant1 = ctx.createBiquadFilter();
  formant1.type = 'bandpass';
  formant1.frequency.setValueAtTime(isKid ? 1150 : 760, now);
  formant1.Q.setValueAtTime(3.2, now);

  const formant2 = ctx.createBiquadFilter();
  formant2.type = 'bandpass';
  formant2.frequency.setValueAtTime(isKid ? 2200 : 1550, now);
  formant2.Q.setValueAtTime(4.0, now);

  const mixGain = ctx.createGain();
  mixGain.gain.setValueAtTime(0.0001, now);
  mixGain.gain.linearRampToValueAtTime(isKid ? 0.16 : 0.2, now + 0.06);
  mixGain.gain.setValueAtTime(isKid ? 0.14 : 0.18, now + duration * 0.65);
  mixGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  const osc2Gain = ctx.createGain();
  osc2Gain.gain.value = 0.35;

  const tremoStage = ctx.createGain();
  tremoStage.gain.value = 0.72;
  tremoloLfo.connect(tremoloDepth);
  tremoloDepth.connect(tremoStage.gain);

  osc1.connect(formant1);
  osc1.connect(formant2);
  osc2.connect(osc2Gain);
  osc2Gain.connect(formant1);

  formant1.connect(tremoStage);
  formant2.connect(tremoStage);
  tremoStage.connect(mixGain);
  mixGain.connect(ctx.destination);

  osc1.start(now);
  osc2.start(now);
  vibrato.start(now);
  tremoloLfo.start(now);

  osc1.stop(now + duration + 0.04);
  osc2.stop(now + duration + 0.04);
  vibrato.stop(now + duration + 0.04);
  tremoloLfo.stop(now + duration + 0.04);
}

export function playGrassCrunch(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const duration = 0.18;
  const bufferSize = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < bufferSize; i++) {
    const env = Math.sin((i / bufferSize) * Math.PI);
    data[i] = (Math.random() * 2 - 1) * env * 0.45;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1950 + Math.random() * 600, now);
  filter.Q.setValueAtTime(1.6, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  noise.start(now);
}

export function playPastureBirdChirp(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const startFreq = 2300 + Math.random() * 900;

  osc.type = 'sine';
  osc.frequency.setValueAtTime(startFreq, now);
  osc.frequency.exponentialRampToValueAtTime(startFreq * 1.28, now + 0.06);
  osc.frequency.exponentialRampToValueAtTime(startFreq * 0.92, now + 0.13);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.032, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.16);
}
