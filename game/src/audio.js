// Sounds, synthesized with the Web Audio API — no audio files, no network.
// The context is created on the first user gesture (browsers demand one), and
// every call is guarded, so a browser without audio just plays silent.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(frequency, start, duration, type, volume) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0, ctx.currentTime + start);
      gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start(ctx.currentTime + start);
      oscillator.stop(ctx.currentTime + start + duration + 0.05);
    } catch {
      // Audio is a garnish: a failure here never stops the game.
    }
  }

  return {
    /** A soft click for taps and picks. */
    click() { tone(660, 0, 0.08, 'sine', 0.12); },
    /** A two-note chime for a puzzle solved. */
    success() {
      tone(523.25, 0, 0.16, 'triangle', 0.16);
      tone(783.99, 0.12, 0.24, 'triangle', 0.16);
    },
    /** A warm little arpeggio for the finished bun. */
    win() {
      tone(523.25, 0, 0.2, 'triangle', 0.16);
      tone(659.25, 0.14, 0.2, 'triangle', 0.16);
      tone(783.99, 0.28, 0.2, 'triangle', 0.16);
      tone(1046.5, 0.42, 0.4, 'triangle', 0.18);
    },
    setMuted(value) { muted = value; },
    isMuted() { return muted; },
  };
}
