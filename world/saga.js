// 将軍の成長と因縁。と、あとから足した仕組みの共通部品(専用の保存欄 S.sg と専用の乱数)
// 1948年まで、ほかの国には記録だけを付け、効果はプレイヤーの国の将軍にだけ出す。1949年からは全ての国に出る
(W => {
  // 条件は、戦いの記録 q から決まる。効果は将軍1人につき、同じ種類で合計15まで
  W.GTR = {
    ring: ['包囲の名手', '包囲して降伏させた戦い 2回', { atk: 6, spd: 5 }, q => q.ring, 2], sup: ['補給の達人', '補給が乏しい中で戦った日 20日', { sup: 12 }, q => q.cut, 20], wall: ['守りの要', '4日以上続いた攻撃を防いだ 5回', { def: 8 }, q => q.dw, 5], brk: ['突破の先駆け', '攻めて勝った戦い 8回', { atk: 5 }, q => q.w, 8],
    arm: ['装甲の使い手', '装甲部隊を先頭に勝った 3回', { arm: 8 }, q => q.arm, 3], city: ['市街戦の経験', '都市か要塞を攻め落とした 3回', { atk: 3, def: 5 }, q => q.city, 3], odd: ['逆境のまとめ役', '不利な戦いで守りきった 3回', { def: 6 }, q => q.odd, 3], sea: ['上陸戦の経験', '海から攻めて勝った 2回', { inv: 12 }, q => q.sea, 2], care: ['苦い教訓', '負けた戦い 6回', { def: 5, atk: -5 }, q => q.l, 6]
  };
  const TN = { atk: '攻撃', def: '防御', arm: '装甲の攻撃', spd: '移動', sup: '補給', inv: '上陸', plan: '計画の上限' }; W.trWords = m => Object.entries(m || {}).filter(([k]) => TN[k]).map(([k, v]) => `${TN[k]}${v > 0 ? '+' : '−'}${Math.abs(v)}%`).join('・');
  W.saga = G => {
    const S = G.S, N = G.N, R = G.R, Rm = G.Rm, me = t => t === S.me, nm = G.name, on = t => G.late || me(t);
    const B = G.sg = () => S.sg ??= { rs: ((S.seed || 1) * 2654435761 >>> 0) || 7, g: {}, bt: [] };
    // 専用の乱数。もとの乱数の並びに触れない
    G.rn2 = () => { const b = B(); b.rs = b.rs + 0x6D2B79F5 >>> 0; let z = b.rs; z = Math.imul(z ^ z >>> 15, z | 1); z ^= z + Math.imul(z ^ z >>> 7, z | 61); return ((z ^ z >>> 14) >>> 0) / 4294967296; };
    // 選択の札。おまかせ(autoE)なら自動で選ぶ
    const ANS = G.sgAns = {}; G.sgCard = (e, a, t, x, o, auto = 0) => { if (!S.me || !G.alive(S.me)) return; if (N(S.me).autoE) { ANS[e](a, auto); G.dirty(); G.news(`${t}：おまかせで「${o[auto][0]}」`, 'dip'); return; } if (S.ask.some(q => q.k === 'sg' && q.e === e)) return; G.ask({ k: 'sg', e, a, t, x, o, u: auto }); };
    const ax = G.answerX; G.answerX = (q, k) => { if (q.k !== 'sg') return ax?.(q, k); k = Math.min(k, q.o.length - 1); ANS[q.e]?.(q.a, k); G.dirty(); if (q.e !== 'plea' && q.e !== 'pend') G.log(`${q.t}：「${q.o[k][0]}」を選択`, 'pol', [S.me]); };

    // ---- 戦いの記録 ----
    const key = u => { const g = G.gen(u); return g ? u.t + '|' + g.i : null; }, find = k => { if (!k) return null; const [t, i] = k.split('|'); return S.n[t]?.gens?.find(g => g.i === +i) || null; }, side = k => k.split('|')[0];
    const rec = k => { const g = find(k); if (!g) return null; const q = B().g[k]; return q && q.n === g.n ? q : B().g[k] = { n: g.n, w: 0, l: 0, dw: 0, ring: 0, cut: 0, arm: 0, city: 0, odd: 0, sea: 0, rw: 0, tr: [], lg: [], rv: {} }; };
    G.genRec = (t, g) => { const q = S.sg?.g[t + '|' + g.i]; return q && q.n === g.n ? q : null; };
    G.genFit = (t, g) => { const q = G.genRec(t, g); if (!q || !on(t)) return; const m = { ...(W.TRAIT[g.trn] || {}) }, add = {}; for (const k of q.tr) for (const x in W.GTR[k][2]) add[x] = Math.max(-15, Math.min(15, (add[x] || 0) + W.GTR[k][2][x])); for (const x in add) m[x] = (m[x] || 0) + add[x]; g.tr = m; };
    const learn = k => { const q = rec(k), g = find(k), t = side(k); if (!q || q.tr.length >= 4) return; for (const x in W.GTR) if (!q.tr.includes(x) && W.GTR[x][3](q) >= W.GTR[x][4] && q.tr.length < 4) { q.tr.push(x); if (me(t)) { G.news(`${g.n}が「${W.GTR[x][0]}」の特性を得た（${W.trWords(W.GTR[x][2])}）`, 'good'); G.log(`${g.n}が「${W.GTR[x][0]}」の特性を得た`, 'gen', [t]); } G.genFit(t, g); } };
    // 因縁: 負けた相手の将軍と再び戦うとき、攻撃と防御が少し上がる
    let cur = (S.sg && (S.sg.cu ??= {})) || {}; const pend = {}, top = L => { const c = {}; let b = null; for (const u of L) { const k = key(u); if (k) { c[k] = (c[k] || 0) + 1; if (!b || c[k] > c[b]) b = k; } } return b; };
    G.rivalOf = (u, i) => { if (!on(u.t) || !S.sg) return null; const g = G.gen(u), q = g && G.genRec(u.t, g); if (!q) return null; let has = 0; for (const _ in q.rv) { has = 1; break; } if (!has) return null; const L = R(i).c === u.t || G.at(i).some(v => v.t === u.t) && u.at === i ? [cur[i]?.ga] : G.at(i).filter(v => G.war(u.t, v.t)).map(key); for (const k of L) if (k && q.rv[k]) { const e = find(k); if (e && e.n === q.rv[k].n) return { k, ...q.rv[k] }; } return null; };
    G.grudge = (u, i) => G.rivalOf(u, i) ? 6 : 0;
    const kill = G.kill; G.kill = u => { const b = G.battles()[u.at]; if (b && b.d.includes(u.i) && u.org <= 6.001) pend[u.at] = (pend[u.at] || 0) + 1; kill(u); };
    const note = (k, s) => { const t = side(k); if (!me(t) && !W.MAJOR.includes(t)) return; const q = rec(k); if (!q) return; q.lg.push([S.day, s]); if (q.lg.length > (me(t) ? 8 : 4)) q.lg.shift(); };
    const settle = c => { const { t, e, j } = c; if (!G.alive(t) || !G.alive(e) || !G.war(t, e)) return; const won = !G.war(t, R(j).c) || !G.at(j).some(v => G.war(t, v.t)), len = c.last - c.st + 1; if (!won && len < 4) return; const [wk, lk] = won ? [c.ga, c.gd] : [c.gd, c.ga], wq = wk && rec(wk), lq = lk && rec(lk), at = Rm[j].n, hot = won ? c.ring > 0 || len >= 3 : 1; let rv = 0;
      if (wq) { if (won) { wq.w++; if (c.arm) wq.arm++; if (/city|fort/.test(Rm[j].t)) wq.city++; if (c.sea) wq.sea++; if (c.ring) wq.ring++; } else { wq.dw++; if (c.r / c.k > 1.25) wq.odd++; } note(wk, `${at}で${nm(side(lk || e + '|'))}軍${won ? c.ring ? `の${c.ring}個師団を包囲` : 'を破った' : 'の攻撃を防いだ'}`); }
      if (lq && hot) { lq.l++; note(lk, `${at}で${nm(side(wk || t + '|'))}軍に${won ? '敗れた' : '攻撃を止められた'}`); }
      if (wq && lq) { const old = wq.rv[lk]; if (old && old.n === lq.n) { rv = 1; delete wq.rv[lk]; wq.rw++; (B().cd ??= {})[[wk, lk].sort().join()] = S.day + 365; note(wk, `因縁の${lq.n}に雪辱`); if (me(side(wk)) || me(side(lk))) { G.log(`${at}で、${wq.n}が因縁の相手${lq.n}を破った（前は${Rm[old.j]?.n || ''}で敗北）`, 'gen', [side(wk), side(lk)]); G.news(`${wq.n}が、因縁の${lq.n}を破った`, me(side(wk)) ? 'good' : 'bad', j); } } if ((c.ring > 0 || won && (len >= 8 || Rm[j].t === 'city')) && !((B().cd?.[[wk, lk].sort().join()] || 0) > S.day)) { const v = lq.rv[wk]; lq.rv[wk] = { n: wq.n, d: S.day, j, c: (v?.c || 0) + 1 }; const L = Object.keys(lq.rv); if (L.length > 2) delete lq.rv[L.sort((a, b) => lq.rv[a].d - lq.rv[b].d)[0]]; if (!v && me(side(lk))) G.news(`${lq.n}が、${nm(side(wk))}の${wq.n}に敗れた。因縁の相手になった`, 'bad', j); } }
      if (me(t) || me(e)) { B().bt.unshift({ d: S.day, j, t, e, won, len, a: c.ga && find(c.ga)?.n, b: c.gd && find(c.gd)?.n, ring: c.ring, rv, y: c.y }); if (c.y) G.usedIn(c.y, won === (c.my === 'a')); if (B().bt.length > 12) B().bt.length = 12; } if (wk) learn(wk); if (lk) learn(lk); };
    G.sagaDay = () => { if (S.wars.length) cur = B().cu ??= {}; const b0 = S.sg; if (G.late && !(b0 || B()).lt) { B().lt = 1; for (const t of G.tags()) for (const g of N(t).gens || []) G.genFit(t, g); } if (!S.wars.length) { for (const j in cur) delete cur[j]; for (const j in pend) delete pend[j]; return; } const F = G.battles(); let M = null;
      for (const j in F) { const b = F[j]; M ??= new Map(S.u.map(u => [u.i, u])); const A = b.a.map(i => M.get(i)).filter(Boolean), D = b.d.map(i => M.get(i)).filter(Boolean); let c = cur[j]; if (c && (c.t !== b.t || c.e !== b.e)) { settle(c); c = null; } c ??= cur[j] = { j, t: b.t, e: b.e, st: S.day, ring: 0, r: 0, k: 0, ga: null, gd: null }; if (!c.k && G.whyFight) { const mA = A.filter(u => u.t === S.me), mD = D.filter(u => u.t === S.me); if (mA.length || mD.length) { c.my = mA.length ? 'a' : 'd'; c.y = G.whyFight(mA.length ? mA : mD, j, !!mA.length); } } c.ga = top(A) || c.ga; c.gd = top(D) || c.gd; c.last = S.day; c.r += b.r; c.k++; if (A.length && G.kind(A[0]) === 'arm' || A.filter(u => G.kind(u) === 'arm').length * 2 >= A.length && A.length) c.arm = 1; if (A.some(u => G.isSea(u.at))) c.sea = 1; if (pend[j]) c.ring += pend[j]; for (const [k, L] of [[c.ga, A], [c.gd, D]]) if (k && L.length && L.reduce((s, u) => s + u.sup, 0) / L.length < .4) { const q = rec(k); if (q) { q.cut++; if (q.cut === 20) learn(k); } } }
      for (const j in pend) { if (!F[j] && cur[j]) cur[j].ring += pend[j]; delete pend[j]; } for (const j in cur) if (cur[j].last < S.day) { const c = cur[j]; delete cur[j]; settle(c); }
      if (G.date().getUTCDate() === 3) for (const k in b0?.cd || {}) if (b0.cd[k] <= S.day) delete b0.cd[k]; if (G.date().getUTCDate() === 3) for (const k in b0?.g || {}) { const g = find(k); if (!g || !G.alive(side(k)) || g.n !== b0.g[k].n) { if (g && b0.g[k].n !== g.n && on(side(k))) g.tr = W.TRAIT[g.trn] || g.tr; delete b0.g[k]; continue; } for (const r in b0.g[k].rv) if (find(r)?.n !== b0.g[k].rv[r].n) delete b0.g[k].rv[r]; } };
    const pa = G.playAs; G.playAs = t => { const r = pa(t); if (r) for (const g of N(t).gens || []) G.genFit(t, g); return r; };
    G.genRank = q => { const v = !q ? 0 : q.w * 2 + q.dw * 2 + q.l + q.ring * 3 + q.rw * 3; return { v, n: v >= 90 ? '歴戦' : v >= 40 ? '熟練' : v >= 12 ? '経験者' : '新任', nx: v >= 90 ? 0 : v >= 40 ? 90 : v >= 12 ? 40 : 12 }; };
  };
  W.X.day.push(G => G.sagaDay?.());
  if (typeof module !== 'undefined') module.exports = W;
})(typeof window === 'undefined' ? globalThis.WM : window.WM);
