let ctx: AudioContext | null = null;
let buzzTimer: number | null = null;

function getCtx() {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  return ctx;
}

/** Call from a user gesture (login, start run) so browsers allow later playback. */
export function unlockAudio() {
  const c = getCtx();
  if (c && c.state === 'suspended') void c.resume();
}

function tone(freq: number, at: number, dur: number, type: OscillatorType, vol: number, toFreq?: number) {
  const c = getCtx();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, c.currentTime + at);
  if (toFreq) o.frequency.linearRampToValueAtTime(toFreq, c.currentTime + at + dur);
  g.gain.setValueAtTime(0.0001, c.currentTime + at);
  g.gain.exponentialRampToValueAtTime(vol, c.currentTime + at + 0.02);
  g.gain.setValueAtTime(vol, c.currentTime + at + dur - 0.04);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + at + dur);
  o.connect(g).connect(c.destination);
  o.start(c.currentTime + at);
  o.stop(c.currentTime + at + dur + 0.02);
}

function buzzPattern() {
  unlockAudio();
  tone(880, 0, 0.18, 'square', 0.12);
  tone(880, 0.26, 0.18, 'square', 0.12);
  tone(660, 0.52, 0.32, 'square', 0.12);
}

export function startBuzzer() {
  if (buzzTimer != null) return;
  buzzPattern();
  buzzTimer = window.setInterval(buzzPattern, 1700);
}

export function stopBuzzer() {
  if (buzzTimer != null) window.clearInterval(buzzTimer);
  buzzTimer = null;
}

/** Distinctive two-tone siren sweep, clearly different from the readiness buzzer. */
export function playEmergency() {
  unlockAudio();
  for (let i = 0; i < 4; i++) {
    tone(520, i * 0.9, 0.45, 'sawtooth', 0.14, 1250);
    tone(1250, i * 0.9 + 0.45, 0.45, 'sawtooth', 0.14, 520);
  }
}
