// All sound is synthesised with WebAudio: no audio files, no network. The context is
// created on the first user gesture (browsers block audio before one), and every effect
// is a short oscillator or noise burst with an envelope.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let wind = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume();
      return ctx;
    }
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      // A soft looped wind bed: filtered noise, barely audible, so the night feels alive.
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < data.length; i += 1) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      const gain = ctx.createGain();
      gain.gain.value = 0.045;
      source.connect(filter).connect(gain).connect(ctx.destination);
      source.start();
      wind = { source, gain };
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, seconds, type, volume, slideTo) {
    const ac = ensure();
    if (!ac || muted) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain).connect(ac.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.05);
  }

  function noiseBurst(seconds, volume, freq) {
    const ac = ensure();
    if (!ac || muted) return;
    const now = ac.currentTime;
    const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * seconds), ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const source = ac.createBufferSource();
    source.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const gain = ac.createGain();
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(ac.destination);
    source.start(now);
  }

  // Pentatonic chime, one step higher per combo level: catching fireflies sings.
  const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
  return {
    unlock() {
      ensure();
    },
    setMuted(value) {
      muted = value;
      if (wind) wind.gain.gain.value = muted ? 0 : 0.045;
    },
    isMuted() {
      return muted;
    },
    collect(combo) {
      const step = Math.min(Math.max(combo - 1, 0), SCALE.length - 1);
      tone(SCALE[step], 0.35, 'sine', 0.16);
      tone(SCALE[step] * 2, 0.22, 'sine', 0.05);
    },
    moth() {
      tone(659.25, 0.18, 'triangle', 0.14);
      setTimeout(() => tone(880.0, 0.18, 'triangle', 0.14), 70);
      setTimeout(() => tone(1046.5, 0.3, 'triangle', 0.14), 140);
    },
    ember() {
      tone(392.0, 0.3, 'sine', 0.15, 784.0);
    },
    hit() {
      noiseBurst(0.25, 0.5, 900);
      tone(140, 0.4, 'sawtooth', 0.2, 55);
    },
    waveUp() {
      tone(330, 0.5, 'sine', 0.12, 660);
      noiseBurst(0.5, 0.08, 2400);
    },
    gameOver() {
      tone(392.0, 0.5, 'triangle', 0.16, 370);
      setTimeout(() => tone(311.13, 0.6, 'triangle', 0.16, 294), 220);
      setTimeout(() => tone(233.08, 1.1, 'triangle', 0.16, 220), 480);
    },
    click() {
      tone(740, 0.08, 'sine', 0.1);
    },
  };
}
