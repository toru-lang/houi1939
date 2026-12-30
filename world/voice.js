// 世論と利益集団: 軍部・産業界・労働者・農民。画面に出すのは4つの支持率だけ
// 1948年まではプレイヤーの国だけ、1949年からは全ての国で動く
(W => {
  W.VOX = { m: ['軍部', '部隊の訓練が遅くなり、戦争支持が下がる'], b: ['産業界', '建設が遅くなる'], w: ['労働者', '生産が落ち、安定度が下がる'], f: ['農民', '人的資源が集まりにくく、安定度が下がる'] };
  const LAW = { eco: i => ({ m: 5 * i, b: [2, 5, 6, 2, -6][i], w: -4 * i, f: -3 * i }), con: i => ({ m: [-8, 0, 5, 8, 8][i], b: [2, 0, 0, -5, -12][i], w: [5, 2, 0, -7, -16][i], f: [5, 2, -2, -9, -18][i] }), tra: i => ({ m: 0, b: [8, 4, -1, -8][i], w: [-3, 0, 2, 1][i], f: [-5, 0, 4, 3][i] }) };
  const IDEO = { d: { m: -3, b: 3, w: 5, f: 3 }, n: { m: 3, b: 4, w: -4, f: 4 }, f: { m: 9, b: 4, w: -9, f: 0 }, c: { m: 2, b: -14, w: 9, f: -4 } };
  // 国家方針の中身 → 支持の動き
  const FX = { mil: { m: 4, w: -1 }, div: { m: 4 }, xp: { m: 3 }, air: { m: 3 }, dock: { m: 2, b: 2 }, fort: { m: 3 }, ws: { m: 3, w: -1 }, goal: { m: 4, f: -2, w: -2 }, civ: { b: 4, w: 2 }, res: { b: 3 }, slot: { b: 2 }, inf: { b: 2, f: 4 }, civil: { m: -4, b: -3 }, stab: { w: 3, f: 3 }, rel: { b: 2 }, nap: { m: -2, f: 2 }, tech: { m: 1, b: 1 } };
  W.voiceLaw = (k, i, j) => { const a = LAW[k](i), b = LAW[k](j), o = {}; for (const g in W.VOX) if (a[g] !== b[g]) o[g] = a[g] - b[g]; return o; }; W.voiceFocus = f => { const o = {}; for (const x of f.fx || []) { const q = FX[x.split(':')[0].replace(/\d+$|-\d+$/, '')]; for (const g in q || {}) o[g] = Math.max(-6, Math.min(8, (o[g] || 0) + q[g])); } return o; };
  W.voice = G => {
    const S = G.S, N = G.N, me = t => t === S.me, on = t => G.late || me(t), cl = G.clamp;
    const V = t => { const n = N(t); return n.ig ??= { v: { m: 50, b: 50, w: 50, f: 50 }, x: {}, k: Object.keys(n.fd || {}).length, cd: S.day + 200 }; };
    G.voiceGoal = t => { const n = N(t), q = V(t), o = { m: 50, b: 50, w: 50, f: 50 }, w = G.atWar(t); for (const k in LAW) { const a = LAW[k](n.law?.[k] ?? 0); for (const g in o) o[g] += a[g]; } for (const g in o) o[g] += (IDEO[n.ideo]?.[g] || 0) + (q.x[g] || 0) + (n.stab - 55) * .15; if (w) { const s = Math.min(1, G.fall(t) * 3), y = Math.min(1, (q.wd || 0) / 1100); o.m += 6 - s * 14; o.w -= 4 + 12 * y; o.f -= 5 + 13 * y; o.b -= 6 * y; } for (const g in o) o[g] = cl(o[g], 0, 100); return o; };
    const push = (t, o, z = 1) => { const q = V(t); for (const g in o) q.x[g] = +cl((q.x[g] || 0) + o[g] * z, -30, 30).toFixed(2); }; G.voicePush = push;
    const af = G.applyFocus; G.applyFocus = (t, f) => { af(t, f); if (on(t) && G.alive(t)) push(t, W.voiceFocus(f)); };
    const FIX = { m: ['新しい装備と昇進の枠', { m: 16, w: -4 }], b: ['減税と規制の緩和', { b: 16, w: -5 }], w: ['賃上げと休日', { w: 16, b: -5 }], f: ['米や麦の買い上げ価格', { f: 16, b: -3 }] };
    G.sgAns.plea = (a, k) => { const n = N(S.me), q = FIX[a.g]; if (k === 0) { n.pp -= 40; push(S.me, q[1]); G.log(`${W.VOX[a.g][0]}の求めに応じた（${q[0]}）`, 'pol', [S.me]); } else if (k === 1) { push(S.me, { [a.g]: 7 }); G.timed(S.me, `${W.VOX[a.g][0]}との取り決め`, 365, { cons: 2 }); } else { push(S.me, { [a.g]: -6 }); n.bw += 2; } };
    const TXT = { m: '将校たちが連名の手紙を出した。今の備えでは国を守れない、という。', b: '工場主の団体が、融資を止めると言いはじめた。', w: '組合が、来週から工場を止めると通告した。', f: '農民の列が、荷車で首都の通りをふさいだ。' };
    G.voiceMonth = () => { for (const t of G.tags()) { if (!on(t) || t[0] === 'Z') continue; const n = N(t), q = V(t), o = G.voiceGoal(t); q.wd = G.atWar(t) ? (q.wd || 0) + 30 : Math.max(0, (q.wd || 0) - 90); for (const g in o) { q.v[g] = +(q.v[g] + (o[g] - q.v[g]) * .22).toFixed(1); if (q.x[g]) q.x[g] = Math.abs(q.x[g]) < .3 ? 0 : +(q.x[g] * .95).toFixed(2); } const g = Object.keys(q.v).sort((a, b) => q.v[a] - q.v[b])[0]; if (q.v[g] >= 34 || q.cd > S.day || n.capd) continue; q.cd = S.day + 540; if (me(t)) G.sgCard('plea', { g }, `${W.VOX[g][0]}の訴え`, TXT[g], [[`求めに応じる`, `政治力 −40。${FIX[g][0]}で支持が大きく戻る`], ['一部だけ応じる', '1年間 消費財 +2%。支持が少し戻る'], ['いまは応じない', `支持がさらに下がる。戦争支持 +2%`]], n.pp >= 60 ? 0 : 1); else { push(t, { [g]: 12 }); n.pp -= 20; } G.dirty(t); } };
    // 効果。34を下回ると悪く、68を上回ると少し良い
    G.voiceMod = t => { const n = N(t); if (!on(t) || !n.ig) return {}; const v = n.ig.v, o = {}, lo = g => Math.max(0, 34 - v[g]) / 34, hi = g => Math.max(0, v[g] - 68) / 32, a = (k, x) => { if (Math.abs(x) > .05) o[k] = +((o[k] || 0) + x).toFixed(1); }; a('train', -12 * lo('m') + 6 * hi('m')); a('ws', -6 * lo('m') + 3 * hi('m')); a('build', -12 * lo('b') + 6 * hi('b')); a('out', -10 * lo('w') + 5 * hi('w')); a('stab', -7 * lo('w') - 6 * lo('f') + 3 * hi('w') + 3 * hi('f')); a('con', -.6 * lo('f') + .3 * hi('f')); return o; };
  };
  W.X.mod.push((G, n, add, all) => { if (n.ig && G.voiceMod) all(G.voiceMod(n.t)); });
  W.X.day.push(G => { if (G.date().getUTCDate() === 6 && (G.late || G.S.me)) G.voiceMonth(); });
  if (typeof module !== 'undefined') module.exports = W;
})(typeof window === 'undefined' ? globalThis.WM : window.WM);
