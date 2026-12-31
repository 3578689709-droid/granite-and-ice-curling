(function (global) {
  'use strict';
  var App = (global.CurlingApp = global.CurlingApp || {});

  function SoundEngine() {
    this.ctx = null;
    this.muted = false;
    this.initialized = false;
    this.noiseBuffer = null;

    // Continuous glide & sweep nodes
    this.slideGain = null;
    this.slideFilter = null;
    this.sweepGain = null;
    this.sweepFilter = null;
    this.sweepLfo = null;
  }

  SoundEngine.prototype.unlock = function () {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
      return;
    }
    var AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      this.initialized = true;
      this._createNoiseBuffer();
      this._setupLoops();
    } catch (e) {
      this.initialized = false;
    }
  };

  SoundEngine.prototype._createNoiseBuffer = function () {
    var sr = this.ctx.sampleRate;
    var length = sr * 2;
    var buf = this.ctx.createBuffer(1, length, sr);
    var data = buf.getChannelData(0);
    var last = 0;
    for (var i = 0; i < length; i++) {
      var white = Math.random() * 2 - 1;
      // Soft pink-ish granite rumble base
      last = (last + 0.08 * white) / 1.08;
      data[i] = last * 2.4 + white * 0.18;
    }
    this.noiseBuffer = buf;
  };

  SoundEngine.prototype._setupLoops = function () {
    if (!this.ctx || !this.noiseBuffer) return;

    // Granite slide rumble loop
    var slideSrc = this.ctx.createBufferSource();
    slideSrc.buffer = this.noiseBuffer;
    slideSrc.loop = true;

    this.slideFilter = this.ctx.createBiquadFilter();
    this.slideFilter.type = 'bandpass';
    this.slideFilter.frequency.value = 180;
    this.slideFilter.Q.value = 1.4;

    this.slideGain = this.ctx.createGain();
    this.slideGain.gain.value = 0;

    slideSrc.connect(this.slideFilter);
    this.slideFilter.connect(this.slideGain);
    this.slideGain.connect(this.ctx.destination);
    slideSrc.start();

    // Sweeping broom brisk brush loop
    var sweepSrc = this.ctx.createBufferSource();
    sweepSrc.buffer = this.noiseBuffer;
    sweepSrc.loop = true;

    this.sweepFilter = this.ctx.createBiquadFilter();
    this.sweepFilter.type = 'bandpass';
    this.sweepFilter.frequency.value = 2100;
    this.sweepFilter.Q.value = 2.2;

    this.sweepGain = this.ctx.createGain();
    this.sweepGain.gain.value = 0;

    sweepSrc.connect(this.sweepFilter);
    this.sweepFilter.connect(this.sweepGain);
    this.sweepGain.connect(this.ctx.destination);
    sweepSrc.start();
  };

  SoundEngine.prototype.setMuted = function (mute) {
    this.muted = !!mute;
    if (this.muted && this.ctx) {
      var now = this.ctx.currentTime;
      if (this.slideGain) this.slideGain.gain.setTargetAtTime(0, now, 0.03);
      if (this.sweepGain) this.sweepGain.gain.setTargetAtTime(0, now, 0.03);
    }
  };

  SoundEngine.prototype.toggleMute = function () {
    this.setMuted(!this.muted);
    return this.muted;
  };

  SoundEngine.prototype.updateContinuous = function (maxSpeed, sweepIntensity, timeSec) {
    if (!this.ctx || !this.slideGain || !this.sweepGain) return;
    var now = this.ctx.currentTime;
    if (this.muted || this.ctx.state !== 'running') {
      this.slideGain.gain.setTargetAtTime(0, now, 0.04);
      this.sweepGain.gain.setTargetAtTime(0, now, 0.04);
      return;
    }

    var speedNorm = Math.max(0, Math.min(1, maxSpeed / 620));
    var targetSlide = maxSpeed > 8 ? 0.015 + speedNorm * 0.14 : 0;
    this.slideGain.gain.setTargetAtTime(targetSlide, now, 0.05);
    this.slideFilter.frequency.setTargetAtTime(115 + speedNorm * 240, now, 0.06);

    if (sweepIntensity > 0.05 && maxSpeed > 12) {
      var pulse = 0.55 + 0.45 * Math.abs(Math.sin(timeSec * 24));
      this.sweepGain.gain.setTargetAtTime(sweepIntensity * pulse * 0.13, now, 0.02);
      this.sweepFilter.frequency.setTargetAtTime(1750 + pulse * 950, now, 0.02);
    } else {
      this.sweepGain.gain.setTargetAtTime(0, now, 0.04);
    }
  };

  SoundEngine.prototype.playRelease = function () {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    var now = this.ctx.currentTime;
    var osc = this.ctx.createOscillator();
    var gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(64, now + 0.13);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  };

  SoundEngine.prototype.playClack = function (intensity) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    var now = this.ctx.currentTime;
    var v = Math.max(0.12, Math.min(1.0, intensity));

    // Sharp granite resonant transient (dual high-Q triangle/sine)
    var freqs = [880 + Math.random() * 90, 1740 + Math.random() * 140, 410];
    var amps = [0.24 * v, 0.16 * v, 0.18 * v];
    var decays = [0.065, 0.04, 0.09];

    for (var i = 0; i < freqs.length; i++) {
      var osc = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      osc.type = i === 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freqs[i], now);
      osc.frequency.exponentialRampToValueAtTime(freqs[i] * 0.72, now + decays[i]);
      g.gain.setValueAtTime(amps[i], now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + decays[i]);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + decays[i] + 0.01);
    }

    // Brief stone-impact click noise burst
    if (this.noiseBuffer) {
      var src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      var filt = this.ctx.createBiquadFilter();
      filt.type = 'highpass';
      filt.frequency.value = 1400;
      var ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.22 * v, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
      src.connect(filt);
      filt.connect(ng);
      ng.connect(this.ctx.destination);
      src.start(now, Math.random() * 0.5, 0.04);
    }
  };

  SoundEngine.prototype.playOut = function () {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    var now = this.ctx.currentTime;
    var osc = this.ctx.createOscillator();
    var g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.16);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  };

  SoundEngine.prototype.playClick = function () {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    var now = this.ctx.currentTime;
    var osc = this.ctx.createOscillator();
    var g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.04);
    g.gain.setValueAtTime(0.055, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  };

  SoundEngine.prototype.playScoreChime = function (points) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    var now = this.ctx.currentTime;
    var notes = points > 0 ? [523.25, 659.25, 783.99, 1046.5] : [392.0, 349.23];
    var count = points > 0 ? Math.min(notes.length, Math.max(2, points + 1)) : 2;
    for (var i = 0; i < count; i++) {
      var t = now + i * 0.095;
      var osc = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i], t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.34);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    }
  };

  SoundEngine.prototype.playVictoryFanfare = function () {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    var now = this.ctx.currentTime;
    var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    for (var i = 0; i < notes.length; i++) {
      var t = now + i * 0.11;
      var osc = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i], t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.13, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.55);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.58);
    }
  };

  App.SoundEngine = SoundEngine;
})(typeof window !== 'undefined' ? window : globalThis);
