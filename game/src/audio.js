// Turkey Run — all sound, synthesised live with WebAudio.
// One job: every gobble, whoosh, ding and banjo pluck, with no audio
// files at all. Nothing is created until the first user gesture, so the
// browser's autoplay rules are never fought.

export function createAudio() {
  let ctx = null;
  let master = null;
  let musicTimer = null;
  let muted = false;
  let musicStep = 0;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  function noise(dur, vol, filterFreq, when = 0) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t);
  }

  const sfx = {
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume();
    },
    jump() {
      tone(320, 0.16, 'sine', 0.25, 0, 620);
    },
    land() {
      noise(0.08, 0.12, 300);
    },
    gobble() {
      // The turkey's own two-note complaint: low, then lower.
      tone(180, 0.09, 'square', 0.16, 0, 140);
      tone(150, 0.12, 'square', 0.16, 0.09, 110);
    },
    corn() {
      tone(880, 0.1, 'triangle', 0.22);
      tone(1318, 0.14, 'triangle', 0.2, 0.07);
    },
    feather() {
      tone(660, 0.12, 'triangle', 0.22);
      tone(990, 0.12, 'triangle', 0.22, 0.09);
      tone(1320, 0.2, 'triangle', 0.22, 0.18);
    },
    hit() {
      noise(0.22, 0.35, 220);
      tone(140, 0.25, 'sawtooth', 0.25, 0, 70);
    },
    whoosh() {
      noise(0.28, 0.2, 1400);
    },
    dash() {
      noise(0.16, 0.18, 2400);
    },
    nearMiss() {
      tone(1568, 0.08, 'sine', 0.14);
    },
    caught() {
      // A short sad slide down: the dinner bell tolls.
      tone(392, 0.35, 'triangle', 0.25, 0, 370);
      tone(370, 0.35, 'triangle', 0.25, 0.32, 350);
      tone(311, 0.6, 'triangle', 0.25, 0.64, 233);
      tone(233, 0.9, 'triangle', 0.25, 1.2, 175);
    },
    escaped() {
      // A little fanfare: the turkey made it to the forest.
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'triangle', 0.24, i * 0.13));
      tone(1319, 0.5, 'triangle', 0.24, 0.55);
    },
    click() {
      tone(700, 0.05, 'square', 0.12);
    },
  };

  // A cheerful plucked loop: bass note, then a short melody phrase.
  // 16 steps at 132 bpm, pentatonic so it never sounds wrong.
  const MELODY = [0, 3, 5, 7, 10, 7, 5, 3, 0, 3, 5, 7, 12, 10, 7, 5];
  const BASS = [0, 0, 5, 0, 7, 0, 5, 3];
  const ROOT = 196; // G3

  function playStep() {
    if (!ctx || muted) return;
    const step = musicStep % 16;
    const bar = Math.floor(musicStep / 16) % 4;
    const scale = [1, 1.122, 1.26, 1.335, 1.498, 1.682, 1.782, 2];
    const melNote = MELODY[step];
    const freq = ROOT * 2 * (scale[melNote % 7] ?? 1) * (melNote >= 7 ? 2 : 1);
    if (step % 2 === 0) tone(freq, 0.16, 'triangle', 0.07);
    if (step % 4 === 0) {
      const bassNote = BASS[(Math.floor(musicStep / 4) + bar) % 8];
      tone(ROOT * (scale[bassNote % 7] ?? 1) * 0.5, 0.3, 'sine', 0.14);
    }
    musicStep++;
  }

  return {
    sfx,
    startMusic() {
      if (!ensure()) return;
      if (musicTimer) return;
      musicTimer = setInterval(playStep, 113); // ~132 bpm, 16th notes
    },
    stopMusic() {
      if (musicTimer) {
        clearInterval(musicTimer);
        musicTimer = null;
      }
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
