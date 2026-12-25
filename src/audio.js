// All sound is made on the spot; there are no recordings.
// The tune the stitches play is Brahms' Lullaby (1868), one stitch per note.
const C = [60, 64, 67], F = [57, 60, 65], G = [59, 62, 67], G7 = [59, 62, 65];
// note, beats, chord (only where the harmony changes)
export const TUNE = [
  [64, .5, C], [64, .5], [67, 2, C], [64, .5], [64, .5], [67, 2, C], [64, .5], [67, .5], [72, 1, C], [71, 1.5], [69, .5, F], [69, 1], [67, 1, C], [62, .5, G7], [64, .5],
  [65, 1, G7], [62, 1], [62, .5], [64, .5], [65, 2, G7], [62, .5], [65, .5], [71, .5, G], [69, .5], [67, 1], [71, 1], [72, 2, C],
  [60, .5], [60, .5], [72, 2, F], [69, .5], [65, .5], [67, 2, C], [64, .5], [60, .5], [65, 1, G7], [67, 1], [69, 1, F], [67, 2, C],
  [60, .5], [60, .5], [72, 2, F], [69, .5], [65, .5], [67, 2, C], [64, .5], [60, .5], [65, 1, G7], [64, 1], [62, 1, G], [60, 2, C]];
const KEY = 5, hz = m => 440 * Math.pow(2, (m - 69) / 12), R = Math.random;

export function makeAudio() {
  let ctx, out, wet, dry, amb, mus, noise, on = true, k = 0; const lay = {}, a = {
    get ready() { return !!ctx; }, get ctx() { return ctx; }, tuneAt: 0, layers: 0,
    start(c) {
      if (ctx) { ctx.resume && ctx.resume(); return; } ctx = c || new (window.AudioContext || window.webkitAudioContext)();
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = .01; comp.release.value = .3; out = ctx.createGain(); out.gain.value = on ? .85 : 0; out.connect(comp); comp.connect(ctx.destination);
      const n = ctx.sampleRate * 2.6, ir = ctx.createBuffer(2, n, ctx.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += ((R() * 2 - 1) - lp) * (.55 - .45 * t); d[i] = lp * Math.pow(1 - t, 3.2) * (i < 400 ? i / 400 : 1); } }
      const cv = ctx.createConvolver(); cv.buffer = ir; wet = ctx.createGain(); wet.gain.value = .55; wet.connect(cv); cv.connect(out); dry = ctx.createGain(); dry.connect(out); amb = ctx.createGain(); amb.gain.value = 0; amb.connect(out); amb.gain.setTargetAtTime(1, ctx.currentTime, 2.5); mus = ctx.createGain(); mus.gain.value = 1; mus.connect(dry); mus.connect(wet);
      noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
      // wind behind the glass, and the lamp-lit hush of a room
      a.bed('wind', 260, .7, .050, .11); a.bed('room', 120, .3, .035, .05);
      const b = src(true), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = .6; lay.breath = ctx.createGain(); lay.breath.gain.value = 0; b.connect(f); f.connect(lay.breath); lay.breath.connect(amb); lay.breathF = f;
      next = ctx.currentTime + 3;
    },
    set on(v) { on = v; if (ctx) out.gain.setTargetAtTime(v ? .85 : 0, ctx.currentTime, .1); }, get on() { return on; },
    bed(name, freq, q, vol, rate, type = 'lowpass') { if (!ctx || lay[name]) return; const s = src(true), f = ctx.createBiquadFilter(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(); f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; g.gain.setTargetAtTime(vol, ctx.currentTime, 2); l.frequency.value = rate; lg.gain.value = vol * .5; l.connect(lg); lg.connect(g.gain); l.start(); s.connect(f); f.connect(g); g.connect(amb); lay[name] = g; },
    fade(name, v, t = 1) { lay[name] && lay[name].gain.setTargetAtTime(v, ctx.currentTime, t); },
    breath(b, db) { if (!ctx) return; const t = ctx.currentTime; lay.breath.gain.setTargetAtTime(.004 + Math.abs(db) * (db < 0 ? .050 : .030), t, .12); lay.breathF.frequency.setTargetAtTime(db < 0 ? 330 : 560, t, .2); },
    // ---- voices ----
    pluck(m, vel = .5, when = 0, bright = 1) { if (!ctx) return; const t = ctx.currentTime + when, f = hz(m); const g = ctx.createGain(); g.connect(mus);
      for (const [r, v, d] of [[1, 1, 1.9], [2, .28 * bright, 1.1], [3.01, .10 * bright, .5], [5.42, .07 * bright, .16]]) { const o = ctx.createOscillator(), e = ctx.createGain(); o.frequency.value = f * r * (1 + (R() - .5) * .0015); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vel * v * .34, t + .004); e.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(e); e.connect(g); o.start(t); o.stop(t + d + .05); }
      thud(t, .05 * vel, 900, .03); },
    pad(notes, vel = .1, dur = 2.6, when = 0) { if (!ctx) return; const t = ctx.currentTime + when; for (const m of notes) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; const e = ctx.createGain(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vel * .16, t + .35); e.gain.setTargetAtTime(0, t + dur * .55, dur * .3); f.connect(e); e.connect(mus); for (const dt of [-4, 4]) { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = hz(m); o.detune.value = dt; o.connect(f); o.start(t); o.stop(t + dur * 2); } } },
    stitch() { const [m, b, ch] = TUNE[a.tuneAt % TUNE.length]; a.tuneAt++; if (ctx) { a.pluck(m + KEY + 12, .42); if (a.layers > 3) a.pluck(m + KEY, .16); if (ch) { a.pad(ch.map(x => x + KEY - 12), .55, 2.2); a.pluck(ch[0] + KEY - 12, .22, 0, .3); } if (ch && a.layers > 7) a.pluck(ch[2] + KEY, .12, .12); zip(.018); } return b; },
    peekBeats() { return TUNE[a.tuneAt % TUNE.length][1]; },
    puff() { if (!ctx) return; const t = ctx.currentTime; sweep(t, 130, 58, .35, .34); air(t, 700, 240, .5, .11); },
    flump() { if (!ctx) return; air(ctx.currentTime, 420, 160, .45, .09); }, rustle(v = 1) { ctx && air(ctx.currentTime, 2600, 1500, .16, .018 * v); },
    step() { ctx && air(ctx.currentTime, 900 + R() * 300, 500, .06, .012); }, pick() { if (!ctx) return; air(ctx.currentTime, 1800, 900, .14, .05); a.pluck(77 + KEY - 5, .16); },
    bloom(i) { [60, 64, 67, 72, 76, 79, 84].forEach((m, j) => a.pluck(m + KEY, .26 - j * .015, .10 + j * .085)); a.pad([48, 55, 60, 64].map(x => x + KEY), .9, 4, .1); }, bulb() { a.pluck(91 + KEY - 5, .16); a.pluck(96 + KEY - 5, .12, .09); },
    pop() { if (!ctx) return; sweep(ctx.currentTime, 320 + R() * 200, 640 + R() * 260, .07, .035); },
    voice(kind) { if (!ctx) return; const t = ctx.currentTime, r = R();
      if (kind === 'sheep') { const o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = 330 + r * 110; l.frequency.value = 13 + r * 3; lg.gain.value = 16; l.connect(lg); lg.connect(o.frequency); for (const [f, v] of [[760, 1], [1350, .5], [2500, .12]]) { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 5; const bg = ctx.createGain(); bg.gain.value = v; o.connect(b); b.connect(bg); bg.connect(g); } env(g, t, .05, .42 + r * .2, .17); send(g); go(o, t, .9); go(l, t, .9); }
      else if (kind === 'duck') for (let i = 0; i < 2 + r * 2; i++) sweep(t + i * .15, 1250 + r * 300, 1750 + r * 300, .07, .055);
      else if (kind === 'bunny') { sweep(t, 900, 1300, .07, .06); sweep(t + .1, 1000, 1450, .07, .05); }
      else if (kind === 'owl') { for (const [d, l] of [[0, .22], [.32, .5]]) sweep(t + d, 392, 370, l, .07, 'sine', .05); }
      else if (kind === 'frog') for (let i = 0; i < 2; i++) { const o = ctx.createOscillator(), g = ctx.createGain(), am = ctx.createOscillator(), ag = ctx.createGain(), m = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(210, t + i * .24); o.frequency.linearRampToValueAtTime(330, t + i * .24 + .15); am.frequency.value = 42; ag.gain.value = .5; m.gain.value = .5; am.connect(ag); ag.connect(m.gain); o.connect(m); m.connect(g); env(g, t + i * .24, .03, .15, .11); send(g); go(o, t + i * .24, .3); go(am, t + i * .24, .3); }
      else if (kind === 'bee') { const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(190, t); o.frequency.linearRampToValueAtTime(240, t + .3); o.frequency.linearRampToValueAtTime(180, t + .7); f.type = 'lowpass'; f.frequency.value = 700; o.connect(f); f.connect(g); env(g, t, .15, .6, .035); send(g); go(o, t, 1); }
      else if (kind === 'hog') { for (let i = 0; i < 3; i++) { air(t + i * .13, 1500, 900, .09, .16); sweep(t + i * .13, 520, 610, .06, .03); } } else if (kind === 'snail') sweep(t, 300, 520, .2, .09); else if (kind === 'mole') { sweep(t, 520, 420, .16, .08, 'triangle'); sweep(t + .2, 560, 480, .12, .06, 'triangle'); }
      else if (kind === 'butterfly') { a.pluck(89, .12); a.pluck(96, .09, .08); }
      else if (kind === 'mouse') { sweep(t, 1900, 2500, .06, .05); sweep(t + .09, 2100, 2600, .06, .04); }
      else if (kind === 'bear' || kind === 'bearHappy') { const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), L = kind === 'bear' ? 1 : 1.7; o.type = 'sawtooth'; o.frequency.setValueAtTime(92, t); o.frequency.linearRampToValueAtTime(kind === 'bear' ? 80 : 118, t + L * .45); o.frequency.linearRampToValueAtTime(76, t + L); f.type = 'lowpass'; f.frequency.setValueAtTime(240, t); f.frequency.linearRampToValueAtTime(420, t + L * .4); f.frequency.linearRampToValueAtTime(200, t + L); f.Q.value = 2; o.connect(f); f.connect(g); env(g, t, .18, L, .15); send(g); go(o, t, L + .5); } },
    // ---- quiet music between patches ----
    tick(playing) { if (!ctx || ctx.currentTime < next) return; if (!playing) { next = ctx.currentTime + 1.5; return; }
      const seq = [[53, 57, 60, 64], [50, 57, 60, 65], [46, 53, 58, 62], [48, 55, 58, 64]], c = seq[k++ % 4]; a.pad(c, .55, 6.4); const sc = [65, 67, 69, 72, 74, 77, 79, 81]; const n = 2 + Math.floor(R() * (2 + a.layers * .25)); let w = .4 + R(); for (let i = 0; i < n; i++) { const m = i ? sc[Math.floor(R() * sc.length)] : c[3] + 12; a.pluck(m, .13 + R() * .07, w, .5); w += [.75, 1.5, 1.5, 2.2][Math.floor(R() * 4)]; } a.pluck(c[0], .13, .05, .2); next = ctx.currentTime + 7.2; },
    lullaby(vel = .34, beat = .52) { let w = 0, i = 0; for (const [m, b, ch] of TUNE) { a.pluck(m + KEY + 12, vel, w); a.pluck(m + KEY, vel * .35, w, .4); if (ch) a.pad(ch.map(x => x + KEY - 12), .6, 2.6, w); w += b * beat * (i > 46 ? 1.25 : 1); i++; } next = ctx ? ctx.currentTime + w + 3 : 0; return w; },
  };
  let next = 0; const src = loop => { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = loop; s.start(0, R() * 3); return s; }, go = (o, t, d) => { o.start(t); o.stop(t + d); }, send = g => { g.connect(dry); g.connect(wet); };
  const env = (g, t, at, d, v) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.setTargetAtTime(0, t + d * .6, d * .16); };
  const sweep = (t, f0, f1, d, v, type = 'sine', at = .008) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(.0001, t + d + .08); o.connect(g); send(g); go(o, t, d + .12); };
  const air = (t, f0, f1, d, v) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = 'bandpass'; f.Q.value = .7; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .12); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f); f.connect(g); g.connect(dry); s.start(t, R() * 3); s.stop(t + d + .05); };
  const thud = (t, v, f, d) => air(t, f, f * .6, d, v), zip = v => air(ctx.currentTime, 2400, 5200, .09, v);
  return a;
}
