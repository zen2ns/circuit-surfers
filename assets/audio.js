// All sound is made in code: an original electronic loop plus short effects.
(function () {
  let ac, out, mus, muted = false, on = false, timer, next = 0, step = 0, bpm = 112, combo = 0, lastC = 0, noise;
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  function init() {
    if (ac) return;
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); out = ac.createGain(); out.gain.value = muted ? 0 : .8;
    const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination);
    mus = ac.createGain(); mus.gain.value = .34; mus.connect(out);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function osc(type, f, t, len, vol, to, o = {}) {
    if (!ac) return; const a = ac.createOscillator(), g = ac.createGain(), l = ac.createBiquadFilter();
    a.type = type; a.frequency.setValueAtTime(f, t); if (o.slide) a.frequency.exponentialRampToValueAtTime(o.slide, t + len);
    l.type = 'lowpass'; l.frequency.setValueAtTime(o.cut || 9000, t); if (o.cut2) l.frequency.exponentialRampToValueAtTime(o.cut2, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + (o.att || .005)); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    a.connect(l); l.connect(g); g.connect(to || out); a.start(t); a.stop(t + len + .02);
  }
  function hiss(t, len, vol, f, to, type = 'highpass') {
    if (!ac) return; const a = ac.createBufferSource(), g = ac.createGain(), l = ac.createBiquadFilter(); a.buffer = noise; l.type = type; l.frequency.value = f;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); a.connect(l); l.connect(g); g.connect(to || out); a.start(t, Math.random() * .5); a.stop(t + len);
  }
  const CH = [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62]];
  const LEAD = [76, 0, 0, 72, 0, 0, 74, 0, 76, 0, 79, 0, 74, 0, 72, 0, 69, 0, 0, 72, 0, 0, 74, 0, 72, 0, 69, 0, 67, 0, 0, 0];
  function note(i, t) {
    const bar = Math.floor(i / 16), c = CH[bar % 4], k = i % 16, q = 15 / bpm;
    if (k % 4 === 0) osc('sine', 150, t, .22, .9, mus, { slide: 42 });
    if (k % 8 === 4) { hiss(t, .16, .35, 1500, mus); osc('triangle', 210, t, .1, .3, mus, { slide: 120 }); }
    if (k % 2 === 0) hiss(t, .04, k % 4 === 2 ? .16 : .07, 8000, mus);
    if ([0, 3, 6, 8, 11, 14].includes(k)) osc('sawtooth', hz(c[0] - (c[0] > 44 ? 12 : 0)), t, q * 1.9, .34, mus, { cut: 700, cut2: 160 });
    if (k % 2 === 0) osc('sawtooth', hz(c[1 + (k / 2) % 3] + 12), t, q * 1.6, .07, mus, { cut: 2600, cut2: 700 });
    if (k === 0) for (const n of c.slice(1)) osc('triangle', hz(n), t, q * 15, .075, mus, { att: .2, cut: 1400 });
    const l = LEAD[i % 32]; if (l && bar % 8 >= 4) { osc('square', hz(l), t, q * 2.6, .07, mus, { cut: 2800, cut2: 900 }); osc('sawtooth', hz(l) * 1.006, t, q * 2.6, .05, mus, { cut: 2600 }); }
  }
  function sched() { if (!ac || !on) return; if (next < ac.currentTime) next = ac.currentTime + .05; while (next < ac.currentTime + .2) { note(step++, next); next += 15 / bpm; } }
  const now = () => ac ? ac.currentTime : 0;
  window.Sound = {
    wake() { init(); if (ac && ac.state !== 'running') ac.resume(); },
    start() { this.wake(); step = 0; },
    mute(m) { muted = m; if (ac) out.gain.setTargetAtTime(m ? 0 : .8, ac.currentTime, .02); },
    music(v) { on = v; clearInterval(timer); if (v) { this.wake(); next = 0; timer = setInterval(sched, 50); } },
    pace(s) { bpm = 108 + Math.max(0, Math.min(1, (s - 14) / 26)) * 26; },
    coin() { const t = now(); combo = t - lastC < .4 ? Math.min(combo + 1, 9) : 0; lastC = t; const n = [76, 79, 81, 84, 86, 88, 91, 93, 96, 98][combo]; osc('triangle', hz(n), t, .13, .16); osc('sine', hz(n + 12), t + .03, .14, .08); },
    jump() { osc('triangle', 260, now(), .2, .22, out, { slide: 640 }); },
    land() { osc('sine', 130, now(), .12, .3, out, { slide: 60 }); },
    duck() { hiss(now(), .16, .16, 900, out, 'bandpass'); },
    move() { hiss(now(), .12, .16, 2400, out, 'bandpass'); osc('sine', 380, now(), .09, .08, out, { slide: 560 }); },
    power() { [69, 73, 76, 81].forEach((n, i) => osc('triangle', hz(n), now() + i * .065, .28, .2)); },
    hurt() { osc('sawtooth', 300, now(), .3, .2, out, { slide: 80, cut: 1500 }); },
    end() { osc('triangle', 520, now(), .18, .1, out, { slide: 300 }); },
    zap() { const t = now(); for (let i = 0; i < 6; i++) osc('sawtooth', 1300 - i * 170, t + i * .05, .07, .2, out, { slide: 120 }); hiss(t, .5, .4, 1200); osc('sine', 120, t, .5, .6, out, { slide: 35 }); }
  };
})();
