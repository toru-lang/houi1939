// BGMと環境音。すべて端末内で合成する独自の曲。音源ファイルは使わない
// 場面(mood)ごとに和音・速さ・楽器を決め、旋律は8小節ごとに作り直すので、同じ所を回り続けない
window.MUSIC = (() => {
  // root: 主音(MIDI) / sc: 音階 / ch: 和音の根音(音階の段)と形 / p: 楽器の強さ
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], HAR = [0, 2, 3, 5, 7, 8, 11], DOR = [0, 2, 3, 5, 7, 9, 10];
  const M = {
    title: { bpm: 66, root: 55, sc: DOR, ch: [0, 3, 0, 6, 3, 0, 4, 0], p: { pad: 1, bass: .7, mel: .75, drum: .25, pulse: 0 }, mel: 'flute', rest: .35 },
    calm: { bpm: 72, root: 62, sc: MAJ, ch: [0, 5, 3, 4, 0, 2, 3, 0], p: { pad: .9, bass: .6, mel: .8, drum: 0, pulse: .3 }, mel: 'pluck', rest: .3 },
    winter: { bpm: 54, root: 57, sc: MIN, ch: [0, 5, 2, 6, 0, 3, 5, 4], p: { pad: 1, bass: .5, mel: .6, drum: 0, pulse: 0 }, mel: 'bell', rest: .55 },
    tense: { bpm: 84, root: 57, sc: HAR, ch: [0, 0, 5, 4, 0, 3, 1, 4], p: { pad: .7, bass: .8, mel: .5, drum: .45, pulse: .8 }, mel: 'flute', rest: .55 },
    war: { bpm: 96, root: 60, sc: HAR, ch: [0, 5, 3, 4, 0, 6, 5, 4], p: { pad: .8, bass: 1, mel: .7, drum: 1, pulse: .7 }, mel: 'horn', rest: .35 },
    duel: { bpm: 108, root: 62, sc: HAR, ch: [0, 3, 5, 4, 0, 1, 6, 4], p: { pad: .9, bass: 1, mel: .8, drum: 1, pulse: .9 }, mel: 'horn', rest: .25 },
    end: { bpm: 60, root: 60, sc: MAJ, ch: [3, 0, 5, 4, 3, 1, 4, 0], p: { pad: 1, bass: .6, mel: .8, drum: 0, pulse: 0 }, mel: 'pluck', rest: .3 }
  };
  const hz = m => 440 * 2 ** ((m - 69) / 12), rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647, deg = (m, d) => m.root + 12 * Math.floor(d / 7) + m.sc[((d % 7) + 7) % 7];
  // 1音: 立ち上がりa、長さd、余韻r
  function note(c, out, f, t, d, g, w, a = .02, r = .2, cut) { const o = c.createOscillator(), v = c.createGain(); o.type = w; o.frequency.value = f; v.gain.setValueAtTime(.0001, t); v.gain.linearRampToValueAtTime(g, t + a); v.gain.setValueAtTime(g, t + Math.max(a, d)); v.gain.linearRampToValueAtTime(.0001, t + Math.max(a, d) + r); if (cut) { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = cut; o.connect(q).connect(v); } else o.connect(v); v.connect(out); o.start(t); o.stop(t + Math.max(a, d) + r + .05); }
  const ring = (c, out, f, t, g, r, w = 'sine') => { const o = c.createOscillator(), v = c.createGain(); o.type = w; o.frequency.value = f; v.gain.setValueAtTime(.0001, t); v.gain.linearRampToValueAtTime(g, t + .008); v.gain.exponentialRampToValueAtTime(.0001, t + r); o.connect(v).connect(out); o.start(t); o.stop(t + r + .05); };
  let nb = null; const noise = c => { if (nb?.sampleRate === c.sampleRate) return nb; const n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), x = b.getChannelData(0), r = rng(4242); for (let i = 0; i < n; i++) x[i] = r() * 2 - 1; return nb = b; };
  function hit(c, out, t, g, f, r, type = 'lowpass') { const s = c.createBufferSource(), q = c.createBiquadFilter(), v = c.createGain(); s.buffer = noise(c); q.type = type; q.frequency.value = f; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0001, t + r); s.connect(q).connect(v).connect(out); s.start(t, (t * 7) % 1.5, r + .05); }
  const drum = (c, out, t, g) => { const o = c.createOscillator(), v = c.createGain(); o.frequency.setValueAtTime(125, t); o.frequency.exponentialRampToValueAtTime(58, t + .16); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0001, t + .5); o.connect(v).connect(out); o.start(t); o.stop(t + .55); hit(c, out, t, g * .35, 700, .09); };
  const VOICE = { flute: (c, o, f, t, d, g) => { note(c, o, f, t, d * .8, g, 'sine', .07, .25); note(c, o, f * 2, t, d * .7, g * .18, 'sine', .09, .2); }, pluck: (c, o, f, t, d, g) => { ring(c, o, f, t, g * 1.25, 1.5, 'triangle'); ring(c, o, f * 2, t, g * .25, .7); }, bell: (c, o, f, t, d, g) => { ring(c, o, f * 2, t, g, 2.6); ring(c, o, f * 5.4, t, g * .16, 1.1); }, horn: (c, o, f, t, d, g) => { note(c, o, f, t, d * .82, g * .55, 'sawtooth', .06, .16, 1300); note(c, o, f, t, d * .82, g * .5, 'triangle', .05, .2); } };
  // 旋律: 2小節の動機を作り、形を少し変えて「A A' B A」と並べる。返り値は [拍, 長さ, 音階の段(和音の根音から)]
  function phrase(m, seed) { const r = rng(seed * 7919 + 17), cell = () => { const o = []; let b = 0, d = [0, 2, 4][Math.floor(r() * 3)]; while (b < 8) { const l = [1, 1, 1.5, 2, 2, 3][Math.floor(r() * 6)], n = Math.min(l, 8 - b); if (r() > m.rest) o.push([b, n, d]); d = Math.max(-2, Math.min(8, d + [-2, -1, -1, 1, 1, 2][Math.floor(r() * 6)])); b += n; } return o; }, A = cell(), B = cell(), A2 = A.map(([b, l, d], i) => [b, l, i > A.length / 2 ? d + 1 : d]); return [A, A2, B, A]; }
  // 1小節分(4拍)を、時刻tに並べる
  function bar(c, out, k, n, t) {
    const m = M[k], b = 60 / m.bpm, p = m.p, d = m.ch[n % 8], r = rng((n + 1) * 104729 + k.length), tr = [d, d + 2, d + 4]; if (n % 8 === 7 || k === 'winter') tr.push(d + 8);
    if (p.pad) tr.forEach((x, i) => note(c, out, hz(deg(m, x)) * (1 + (i - 1) * .0016), t, b * 3.7, .05 * p.pad, i ? 'triangle' : 'sine', b * .9, b * 1.1, 1500));
    if (p.bass) { const f = hz(deg(m, d) - 12); (k === 'war' || k === 'duel' || k === 'tense' ? [0, 1.5, 2, 3] : [0, 2.5]).forEach((x, i) => note(c, out, f * (i === 3 ? 1.5 : 1), t + x * b, b * .7, .09 * p.bass, 'triangle', .02, .22, 700)); }
    if (p.pulse) for (let i = 0; i < 8; i++) if (k !== 'calm' || i % 2) ring(c, out, hz(deg(m, tr[i % 3])), t + i * b / 2, .032 * p.pulse * (i % 4 ? .7 : 1), .32, k === 'war' || k === 'duel' ? 'square' : 'triangle');
    if (p.drum) { drum(c, out, t, .3 * p.drum); if (p.drum > .4) drum(c, out, t + 2 * b, .2 * p.drum); if (k === 'war' || k === 'duel') { [1, 3].forEach(x => hit(c, out, t + x * b, .1, 2400, .13, 'bandpass')); if (n % 4 === 3) for (let i = 0; i < 6; i++) hit(c, out, t + (3 + i / 6) * b, .03 + i * .012, 2600, .08, 'bandpass'); if (n % 2) drum(c, out, t + 3.5 * b, .16); } }
    if (p.mel) { const s = Math.floor(n / 8), q = n % 8, F = phrase(m, s % 97 + k.length * 31), L = F[q >> 1], o = (q % 2) * 4; if (!(s % 3 === 2 && q < 4)) for (const [x, l, g] of L) if (x >= o && x < o + 4) VOICE[m.mel](c, out, hz(deg(m, d + g + (m.root > 58 ? 0 : 7))), t + (x - o) * b, l * b, .085 * p.mel * (.85 + r() * .3)); }
    return 4 * b;
  }
  // 環境音: 冬の風、遠い砲声。ずっと鳴らさず、小節ごとに少しずつ足す
  function env(c, out, e, n, t, len) { const r = rng((n + 3) * 7717); if (e === 'wind') { const s = c.createBufferSource(), q = c.createBiquadFilter(), v = c.createGain(); s.buffer = noise(c); s.loop = true; q.type = 'bandpass'; q.Q.value = 1.2; q.frequency.setValueAtTime(380 + r() * 200, t); q.frequency.linearRampToValueAtTime(520 + r() * 420, t + len * .5); q.frequency.linearRampToValueAtTime(360, t + len * 1.3); v.gain.setValueAtTime(.0001, t); v.gain.linearRampToValueAtTime(.05 + r() * .05, t + len * .55); v.gain.linearRampToValueAtTime(.0001, t + len * 1.35); s.connect(q).connect(v).connect(out); s.start(t); s.stop(t + len * 1.4); } if (e === 'guns' && r() < .55) for (let i = 0, k = 1 + Math.floor(r() * 3); i < k; i++) hit(c, out, t + r() * len, .16 + r() * .12, 150 + r() * 90, .9 + r() * .7); }
  // 響き: 短いやまびこを1本だけ
  function room(c, dest) { const i = c.createGain(), d = c.createDelay(1), f = c.createGain(), l = c.createBiquadFilter(), k = c.createDynamicsCompressor(); d.delayTime.value = .31; f.gain.value = .28; l.type = 'lowpass'; l.frequency.value = 1700; i.connect(k); i.connect(d); d.connect(l).connect(f).connect(d); l.connect(k); k.threshold.value = -16; k.ratio.value = 4; k.connect(dest); return i; }
  // ---- 再生 ----
  let ctx = null, rm = null, main = null, want = null, wEnv = [], cur = null, bus = null, n = 0, next = 0, vol = .3, since = 0, tm = null;
  const LEVEL = 1.5, setVol = v => { vol = v / 100; if (main) main.gain.setTargetAtTime(vol * LEVEL, ctx.currentTime, .15); };
  function tick() {
    if (!ctx || ctx.state !== 'running' || !want || !vol) return; const now = ctx.currentTime;
    if (cur !== want && (!cur || now - since > (want === 'war' || want === 'end' || want === 'title' || cur === 'title' || cur === 'end' ? 1 : 16))) { const o = bus; if (o) { o.gain.setTargetAtTime(.0001, now, .7); setTimeout(() => o.disconnect(), 6000); } bus = ctx.createGain(); bus.gain.setValueAtTime(.0001, now); bus.gain.linearRampToValueAtTime(1, now + 2); bus.connect(rm); cur = want; n = Math.floor(Math.random() * 40) * 8; next = now + .15; since = now; }
    if (next < now - .5) next = now + .1; while (next < now + 1.2) { const l = bar(ctx, bus, cur, n, next); for (const e of wEnv) env(ctx, bus, e, n, next, l); next += l; n++; }
  }
  function attach(c) { if (ctx === c || !c) return; ctx = c; main = c.createGain(); main.gain.value = vol * LEVEL; main.connect(c.destination); rm = room(c, main); cur = null; bus = null; clearInterval(tm); tm = setInterval(tick, 300); }
  const play = (k, e = []) => { want = k && M[k] ? k : null; wEnv = e; if (!want && bus) { bus.gain.setTargetAtTime(.0001, ctx.currentTime, .5); const o = bus; setTimeout(() => o.disconnect(), 3000); bus = null; cur = null; } };
  // 検査用: 音を鳴らさずに書き出す
  async function render(k, bars = 8, e = [], from = 0) { let len = 0; const l = 240 / M[k].bpm, c = new OfflineAudioContext(1, Math.ceil(44100 * (l * bars + 2)), 44100), g = c.createGain(); g.gain.value = LEVEL * .3; g.connect(c.destination); const i = room(c, g); for (let j = 0; j < bars; j++) { bar(c, i, k, from + j, len + .05); for (const x of e) env(c, i, x, from + j, len + .05, l); len += l; } return (await c.startRendering()).getChannelData(0); }
  return { play, attach, setVol, render, phrase: (k, s) => phrase(M[k], s), moods: Object.keys(M), get now() { return { want, cur, env: wEnv, state: ctx?.state }; } };
})();
