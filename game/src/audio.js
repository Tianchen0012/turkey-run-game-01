// All sound is synthesized with the Web Audio API at run time: no audio files, no
// network, nothing to load. Each effect is a short envelope over one or two oscillators.
// The context is created lazily on the first user gesture, so browsers allow it.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      try {
        const AudioContext = window.AudioContext ?? window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context !== null && context.state === 'suspended') void context.resume();
    return context;
  }

  /** A single note: frequency slides from `from` to `to` over `seconds`, then fades. */
  function tone(from, to, seconds, type, volume, delay = 0) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  return {
    /** Call from any user gesture so the browser unlocks sound. */
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    /** A hopeful two-note gobble when the run starts. */
    gobble() {
      tone(520, 340, 0.09, 'square', 0.10);
      tone(660, 420, 0.09, 'square', 0.10, 0.10);
      tone(520, 300, 0.12, 'square', 0.08, 0.20);
    },
    /** A quick rising chirp for a jump. */
    jump() {
      tone(280, 620, 0.14, 'sine', 0.12);
    },
    /** A bright pop for corn, a little higher and richer for golden corn. */
    pickup(golden) {
      tone(golden ? 880 : 660, golden ? 1320 : 990, 0.10, 'triangle', 0.14);
      if (golden) tone(1320, 1760, 0.12, 'triangle', 0.10, 0.07);
    },
    /** A dull thud for a stumble. */
    hit() {
      tone(180, 60, 0.22, 'sawtooth', 0.16);
      tone(90, 45, 0.25, 'square', 0.12, 0.02);
    },
    /** A low descending sting when the farmer catches the turkey. */
    caught() {
      tone(392, 370, 0.18, 'sawtooth', 0.14);
      tone(370, 330, 0.18, 'sawtooth', 0.14, 0.16);
      tone(330, 196, 0.45, 'sawtooth', 0.16, 0.32);
    },
    /** A rising fanfare for reaching the forest. */
    escaped() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((note, index) => tone(note, note, 0.22, 'triangle', 0.14, index * 0.13));
      tone(1047, 1319, 0.35, 'triangle', 0.10, 0.55);
    },
    /** A soft click for menus and pauses. */
    click() {
      tone(700, 500, 0.06, 'sine', 0.08);
    },
  };
}
