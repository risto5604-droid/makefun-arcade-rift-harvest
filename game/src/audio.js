// The Jade Apiary — WebAudio-synthesised sounds only. No audio files: every
// bleep is built from oscillators at play time.
function createJadeAudio() {
  let context = null;
  let muted = false;

  function ensureContext() {
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freqStart, freqEnd, durationMs, type, volume, delayMs) {
    if (muted) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const t0 = ctx.currentTime + (delayMs || 0) / 1000;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freqStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + durationMs / 1000);
    gain.gain.setValueAtTime(volume || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + durationMs / 1000 + 0.02);
  }

  return {
    unlock() {
      ensureContext();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    // Pickup blip rises in pitch with the combo (combo 1..5).
    pickup(combo) {
      const base = 520 + Math.min(combo, 5) * 90;
      tone(base, base * 1.6, 110, 'sine', 0.14);
      tone(base * 2, base * 2.4, 70, 'triangle', 0.05);
    },
    dash() {
      tone(300, 900, 140, 'sawtooth', 0.05);
    },
    powerup() {
      tone(440, 440, 90, 'triangle', 0.12);
      tone(660, 660, 90, 'triangle', 0.12, 90);
      tone(880, 880, 140, 'triangle', 0.12, 180);
    },
    // Low thud on damage.
    damage() {
      tone(140, 40, 280, 'sawtooth', 0.2);
      tone(90, 35, 320, 'square', 0.1);
    },
    // Short fanfare on wave clear.
    waveClear() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((freq, i) => tone(freq, freq, 150, 'triangle', 0.13, i * 110));
    },
    gameOver() {
      const notes = [392, 330, 262, 196];
      notes.forEach((freq, i) => tone(freq, freq * 0.94, 260, 'triangle', 0.13, i * 190));
    },
    waveStart() {
      tone(220, 440, 180, 'triangle', 0.1);
    },
  };
}
