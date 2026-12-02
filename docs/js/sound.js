/* Ambiance sonore synthétisée (Web Audio) — aucun fichier audio, désactivée par défaut. */
(function (root) {
  'use strict';
  var ac = null, master = null, enabled = false, listeners = [];

  function init() {
    if (ac) return;
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination);
    makeNoise();
  }
  function t0() { return ac.currentTime + 0.01; }
  function tone(freq, start, dur, type, vol, dest) {
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, start + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g); g.connect(dest || master);
    o.start(start); o.stop(start + dur + 0.05);
    return o;
  }
  var noiseBuf = null;
  function makeNoise() { // calculé une seule fois (2 s) à l'activation du son, puis réutilisé en boucle
    if (noiseBuf || !ac) return;
    var len = ac.sampleRate * 2; noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
    var d = noiseBuf.getChannelData(0); for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }
  function noise(start, dur, vol, filterFreq, q, type) {
    makeNoise();
    var s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    var f = ac.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = filterFreq || 1000; f.Q.value = q || 1;
    var g = ac.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(vol, start + Math.min(0.3, dur / 4));
    g.gain.setValueAtTime(vol, start + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(start, (start * 0.37) % 1.9); s.stop(start + dur);
  }
  function ok() { return enabled && ac; }

  var S = {
    get enabled() { return enabled; },
    set: function (on) {
      enabled = !!on;
      if (enabled) { init(); if (ac && ac.state === 'suspended') ac.resume(); }
      listeners.forEach(function (fn) { fn(enabled); });
    },
    toggle: function () { S.set(!enabled); if (enabled) S.chime(); return enabled; },
    onChange: function (fn) { listeners.push(fn); },
    chime: function () { // clochettes
      if (!ok()) return; var t = t0();
      [1568, 2093, 2637, 3136].forEach(function (f, i) { tone(f, t + i * 0.08, 0.9, 'sine', 0.12); tone(f * 2.01, t + i * 0.08, 0.4, 'sine', 0.03); });
    },
    shake: function () { if (!ok()) return; var t = t0(); for (var i = 0; i < 6; i++) noise(t + i * 0.07, 0.05, 0.08, 4000, 2, 'highpass'); },
    pop: function () { // ouverture d'un cadeau
      if (!ok()) return; var t = t0();
      var o = tone(300, t, 0.25, 'triangle', 0.25); o.frequency.exponentialRampToValueAtTime(900, t + 0.12);
      noise(t, 0.25, 0.15, 3000, 0.8);
      [1047, 1319, 1568, 2093].forEach(function (f, i) { tone(f, t + 0.12 + i * 0.06, 0.6, 'sine', 0.1); });
    },
    boom: function () {
      if (!ok()) return; var t = t0();
      var o = tone(110, t, 0.5, 'sine', 0.3); o.frequency.exponentialRampToValueAtTime(40, t + 0.4);
      noise(t, 0.6, 0.12, 800, 0.5, 'lowpass');
      noise(t + 0.15, 0.7, 0.04, 6000, 1, 'highpass');
    },
    firework: function () { // un feu d'artifice simple : sifflement + petite détonation
      if (!ok()) return; var t = t0();
      var w = tone(700, t, 0.55, 'sine', 0.05); w.frequency.exponentialRampToValueAtTime(1700, t + 0.5);
      var b = tone(90, t + 0.55, 0.35, 'sine', 0.22); b.frequency.exponentialRampToValueAtTime(45, t + 0.85);
      noise(t + 0.55, 0.3, 0.09, 1800, 0.6, 'lowpass');
    },
    pop2: function () { // détonation douce d'un feu d'artifice
      if (!ok()) return; var t = t0();
      var b = tone(120 + Math.random() * 40, t, 0.4, 'sine', 0.2); b.frequency.exponentialRampToValueAtTime(45, t + 0.35);
      noise(t, 0.35, 0.07, 1400, 0.5, 'lowpass');
      noise(t + 0.08, 0.5, 0.025, 5000, 0.8, 'highpass');
    },
    heartbeat: function (dur) { // battements de cœur qui accélèrent
      if (!ok()) return; var t = t0(), end = t + (dur || 3), gap = 0.85;
      while (t < end) {
        [0, 0.16].forEach(function (d, k) { var o = tone(k ? 48 : 58, t + d, 0.28, 'sine', k ? 0.35 : 0.5); o.frequency.exponentialRampToValueAtTime(30, t + d + 0.25); });
        t += gap; gap = Math.max(0.38, gap * 0.82);
      }
    },
    rise: function (dur) { // montée en tension
      if (!ok()) return; var t = t0(); dur = dur || 1.2;
      var o = tone(180, t, dur + 0.1, 'sawtooth', 0.06); o.frequency.exponentialRampToValueAtTime(1400, t + dur);
      noise(t, dur, 0.12, 2500, 0.7, 'highpass');
    },
    drumroll: function (dur) {
      if (!ok()) return; var t = t0(), n = Math.floor((dur || 2) / 0.045);
      for (var i = 0; i < n; i++) noise(t + i * 0.045, 0.05, 0.05 + 0.15 * (i / n), 250, 1.2);
    },
    crowd: function (dur) { // clameur de stade
      if (!ok()) return; var t = t0(); dur = dur || 6;
      noise(t, dur, 0.22, 700, 0.6); noise(t, dur, 0.12, 1600, 0.8); noise(t + 0.3, dur - 0.3, 0.06, 3000, 1);
    },
    fanfare: function () { // fanfare triomphale (composition originale)
      if (!ok()) return; var t = t0();
      var seq = [[392, 0, 0.18], [392, 0.2, 0.18], [392, 0.4, 0.18], [523, 0.6, 0.7], [466, 1.35, 0.25], [523, 1.62, 0.25], [659, 1.9, 0.25], [784, 2.18, 1.4]];
      var bus = ac.createBiquadFilter(); bus.type = 'lowpass'; bus.frequency.value = 2400; bus.connect(master);
      seq.forEach(function (n) {
        tone(n[0], t + n[1], n[2] + 0.15, 'sawtooth', 0.12, bus);
        tone(n[0] / 2, t + n[1], n[2] + 0.15, 'square', 0.05, bus);
        tone(n[0] * 1.5, t + n[1], n[2] + 0.1, 'sawtooth', 0.04, bus);
      });
      [262, 330, 392, 523].forEach(function (f) { tone(f, t + 2.18, 1.6, 'sawtooth', 0.05, bus); });
    }
  };
  root.AQM_SOUND = S;
})(window);
