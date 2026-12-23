// audio.js — WebAudio-synthesised sound: engine hum, countdown beeps,
// pickups, boost whoosh, spin, fanfare. Starts after the first input
// (browser autoplay policy); M toggles mute. No audio files.
window.LB = window.LB || {};

LB.Audio = (function () {
  var ctx = null, engineOsc = null, engineGain = null, muted = false;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 900;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(filter); filter.connect(engineGain); engineGain.connect(ctx.destination);
    engineOsc.start();
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ctx || muted) return;
    var t = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type || 'square'; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol || 0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  function noise(dur, vol, filterFreq) {
    if (!ctx || muted) return;
    var len = Math.floor(ctx.sampleRate * dur);
    var buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource(); src.buffer = buffer;
    var filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = filterFreq || 1200;
    var gain = ctx.createGain(); gain.gain.value = vol;
    src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
    src.start();
  }

  return {
    init: init,
    get muted() { return muted; },
    toggleMute: function () {
      muted = !muted;
      if (engineGain) engineGain.gain.value = 0;
      return muted;
    },
    engine: function (speedPercent, racing) {
      if (!ctx || !engineOsc) return;
      engineOsc.frequency.value = 55 + speedPercent * 165;
      engineGain.gain.value = muted || !racing ? 0 : 0.018 + speedPercent * 0.03;
    },
    countdownBeep: function (final) { tone(final ? 880 : 440, final ? 0.45 : 0.18, 'square', 0.09); },
    pickup: function () { tone(880, 0.09, 'square', 0.07); tone(1320, 0.14, 'square', 0.07, null, 0.08); },
    coin: function () { tone(1560, 0.08, 'square', 0.05); tone(2090, 0.16, 'square', 0.05, null, 0.06); },
    boost: function () { noise(0.7, 0.16, 700); tone(300, 0.6, 'sawtooth', 0.05, 900); },
    shield: function () { tone(520, 0.3, 'sine', 0.1, 1040); },
    magnet: function () { tone(700, 0.35, 'triangle', 0.1, 1400); },
    inkShot: function () { tone(900, 0.25, 'sine', 0.08, 300); },
    splat: function () { noise(0.3, 0.18, 500); },
    bump: function () { noise(0.15, 0.2, 300); tone(90, 0.2, 'sine', 0.14, 50); },
    spin: function () { tone(700, 0.7, 'square', 0.07, 140); },
    fanfare: function () {
      [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) {
        tone(f, 0.28, 'square', 0.08, null, i * 0.16);
      });
    }
  };
})();
