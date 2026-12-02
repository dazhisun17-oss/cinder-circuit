// Synthesised sound only: a WebAudio engine hum that rises with speed, a
// skid hiss, countdown beeps and a finish fanfare. No audio files, no network.
export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineOsc2 = null;
  let engineGain = null;
  let skidGain = null;
  let muted = false;

  /** Build the graph on the first user gesture; browsers block sound before one. */
  function unlock() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return;
    }
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 70;
    engineOsc2 = ctx.createOscillator();
    engineOsc2.type = 'square';
    engineOsc2.frequency.value = 35;
    const osc2Gain = ctx.createGain();
    osc2Gain.gain.value = 0.4;
    engineOsc.connect(filter);
    engineOsc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(engineGain);
    engineGain.connect(ctx.destination);
    engineOsc.start();
    engineOsc2.start();

    // Looping noise for the skid, shaped by a bandpass filter.
    const noiseLength = ctx.sampleRate;
    const noiseBuffer = ctx.createBuffer(1, noiseLength, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseLength; i += 1) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 1100;
    band.Q.value = 0.8;
    skidGain = ctx.createGain();
    skidGain.gain.value = 0;
    noise.connect(band);
    band.connect(skidGain);
    skidGain.connect(ctx.destination);
    noise.start();
  }

  /** Engine pitch and volume follow the speed; skid is 0 (silent) to 1. */
  function setEngine(speedShare, skid) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    engineOsc.frequency.setTargetAtTime(65 + speedShare * 210, t, 0.08);
    engineOsc2.frequency.setTargetAtTime(32 + speedShare * 105, t, 0.08);
    engineGain.gain.setTargetAtTime(0.05 + speedShare * 0.075, t, 0.1);
    skidGain.gain.setTargetAtTime(skid ? 0.09 : 0, t, 0.05);
  }

  function beep(freq, seconds, when = 0) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + seconds + 0.02);
  }

  return {
    unlock,
    setEngine,
    /** The countdown ticks: three short beeps, then a higher one for GO. */
    countdownBeep(final) {
      beep(final ? 880 : 440, final ? 0.4 : 0.15);
    },
    /** A short rising fanfare for the finish. */
    fanfare() {
      [523, 659, 784, 1047].forEach((freq, i) => beep(freq, 0.22, i * 0.13));
    },
    toggleMute() {
      muted = !muted;
      if (ctx && engineGain) engineGain.gain.value = 0;
      if (ctx && skidGain) skidGain.gain.value = 0;
      return muted;
    },
  };
}
