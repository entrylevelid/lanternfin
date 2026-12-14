// Every sound in the game, synthesised with WebAudio: no audio files. One-shot effects (cast
// whoosh, float plop, splashes, bites, the line snapping, coins) and a few that run on their
// own (the reel's ratchet, the line's strain, water lapping, birds by day and crickets by night).

export function createAudio() {
  let ctx = null;
  let master = null;
  let noise = null;
  let ambienceBus = null;
  let strainOsc = null;
  let strainGain = null;
  let strainFilter = null;
  let reelClock = 0;
  let critterClock = 1;
  let muted = false;

  function unlock() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    ctx = new AudioContextClass();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * 0.8;
    startAmbience();
    startStrain();
  }

  function noiseSource(loop = false) {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = loop;
    return source;
  }

  function envelope(gainNode, at, peak, attack, decay) {
    gainNode.gain.setValueAtTime(0.0001, at);
    gainNode.gain.exponentialRampToValueAtTime(peak, at + attack);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
  }

  function tone(type, from, to, duration, peak, delay = 0, destination = master) {
    if (!ctx || muted) return;
    const at = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + duration);
    envelope(gain, at, peak, 0.008, duration);
    osc.connect(gain).connect(destination);
    osc.start(at);
    osc.stop(at + duration + 0.05);
  }

  function burst(filterType, freq, q, duration, peak, sweepTo = null, delay = 0) {
    if (!ctx || muted) return;
    const at = ctx.currentTime + delay;
    const source = noiseSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, at);
    if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, at + duration);
    filter.Q.value = q;
    envelope(gain, at, peak, 0.01, duration);
    source.connect(filter).connect(gain).connect(master);
    source.start(at, Math.random() * 1.5);
    source.stop(at + duration + 0.05);
  }

  function startAmbience() {
    ambienceBus = ctx.createGain();
    ambienceBus.gain.value = 0.0;
    ambienceBus.connect(master);
    const water = noiseSource(true);
    const low = ctx.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 420;
    const lap = ctx.createGain();
    lap.gain.value = 0.12;
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.23;
    lfoGain.gain.value = 0.06;
    lfo.connect(lfoGain).connect(lap.gain);
    water.connect(low).connect(lap).connect(ambienceBus);
    water.start();
    lfo.start();
    ambienceBus.gain.setTargetAtTime(0.5, ctx.currentTime, 1.5);
  }

  function startStrain() {
    strainOsc = ctx.createOscillator();
    strainOsc.type = 'sawtooth';
    strainOsc.frequency.value = 70;
    strainFilter = ctx.createBiquadFilter();
    strainFilter.type = 'bandpass';
    strainFilter.Q.value = 6;
    strainFilter.frequency.value = 500;
    strainGain = ctx.createGain();
    strainGain.gain.value = 0;
    strainOsc.connect(strainFilter).connect(strainGain).connect(master);
    strainOsc.start();
  }

  function birdCall() {
    const base = 2200 + Math.random() * 1600;
    const notes = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < notes; i += 1) tone('sine', base, base * (1.25 + Math.random() * 0.3), 0.09, 0.03, i * 0.13, ambienceBus);
  }

  function cricketChirp() {
    for (let i = 0; i < 3; i += 1) tone('sine', 4300, 4200, 0.03, 0.018, i * 0.055, ambienceBus);
  }

  return {
    unlock,
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.55;
      return muted;
    },
    whoosh(power) { burst('bandpass', 500, 1.2, 0.25 + power * 0.25, 0.25, 2600); },
    plop() {
      tone('sine', 720, 140, 0.16, 0.35);
      burst('highpass', 1800, 0.7, 0.12, 0.08);
    },
    splash(size = 1) {
      burst('lowpass', 2400, 0.6, 0.25 + size * 0.35, Math.min(0.6, 0.18 + size * 0.2), 300);
      tone('sine', 380, 90, 0.2, 0.12 * size);
    },
    nibble() { tone('sine', 340, 220, 0.07, 0.16); },
    bite() {
      tone('sine', 300, 110, 0.22, 0.4);
      burst('lowpass', 1600, 0.8, 0.2, 0.25, 400);
      tone('triangle', 880, 1320, 0.12, 0.12, 0.02);
    },
    hook() {
      burst('bandpass', 3000, 2, 0.12, 0.3, 900);
      tone('square', 160, 60, 0.12, 0.12);
    },
    snap() {
      burst('highpass', 3500, 1, 0.1, 0.5);
      tone('triangle', 1400, 120, 0.5, 0.25, 0.02);
    },
    fail() {
      tone('triangle', 440, 330, 0.18, 0.12);
      tone('triangle', 330, 220, 0.3, 0.12, 0.18);
    },
    land(weightKg) {
      const heft = Math.min(1, 0.2 + weightKg / 12);
      burst('lowpass', 900, 0.8, 0.18 + heft * 0.2, 0.25 + heft * 0.35, 120);
      tone('sine', 140, 50, 0.25, 0.3 * heft + 0.1);
      for (let i = 1; i <= 3; i += 1) burst('lowpass', 1300, 0.8, 0.06, 0.08 / i, 400, 0.2 + i * 0.16);
    },
    fanfare(isRecord) {
      const notes = isRecord ? [523, 659, 784, 1047] : [587, 784, 988];
      notes.forEach((freq, i) => tone('triangle', freq, freq, 0.22, 0.12, i * 0.09));
    },
    coin() {
      tone('square', 988, 988, 0.08, 0.06);
      tone('square', 1319, 1319, 0.22, 0.06, 0.08);
    },
    click() { tone('triangle', 900, 700, 0.05, 0.08); },
    deny() { tone('square', 200, 160, 0.14, 0.06); },

    /** Continuous sounds: the reel ratchet, the line's strain and the critters of the hour. */
    update(dt, state) {
      if (!ctx || muted) return;
      if (state.reeling) {
        reelClock -= dt;
        if (reelClock <= 0) {
          reelClock = 0.045 / Math.max(0.4, state.reelSpeed);
          tone('square', 2600, 1900, 0.018, 0.035);
        }
      } else if (state.drag) {
        reelClock -= dt;
        if (reelClock <= 0) {
          reelClock = 0.07;
          tone('square', 1500, 1200, 0.02, 0.025);
        }
      }
      const strain = Math.max(0, (state.tension ?? 0) - 0.65) / 0.5;
      strainGain.gain.setTargetAtTime(Math.min(0.12, strain * 0.12), ctx.currentTime, 0.05);
      strainOsc.frequency.setTargetAtTime(60 + strain * 70, ctx.currentTime, 0.05);
      strainFilter.frequency.setTargetAtTime(400 + strain * 900, ctx.currentTime, 0.05);
      critterClock -= dt;
      if (critterClock <= 0 && state.ambience) {
        if (state.period === 'night') {
          cricketChirp();
          critterClock = 0.5 + Math.random() * 0.9;
        } else if (state.period === 'dawn' || state.period === 'day') {
          birdCall();
          critterClock = 2.5 + Math.random() * 5;
        } else {
          if (Math.random() < 0.5) birdCall(); else cricketChirp();
          critterClock = 2 + Math.random() * 3;
        }
      }
    },
  };
}
