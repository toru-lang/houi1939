// 決戦: 首都の攻防と大きな包囲だけで起きる、まれな山場。作戦を1つ選び、その場所の戦いにだけ効く
// プレイヤーの国だけに起き、間隔は最低でも1年半。結果は戦争の得点と年表に残る
(W => {
  // [名前, 説明, 攻撃%, 防御%, 日数]
  W.DUEL = {
    capA: { t: c => `${c}をめぐる決戦`, x: 'ここを落とせば、相手の戦う力は大きく揺らぐ。止められれば、こちらの勢いが止まる。', o: [['正面から一気に押す', '最初の14日 攻撃 +14%。長引くと攻撃 −6%', 'rush'], ['外側から輪を閉じる', '30日間 攻撃 +7%。相手の守りは補給が細って −8%', 'ring'], ['砲列を待って攻める', '最初の8日は攻撃 −10%、そのあと22日間 +18%', 'guns']] },
    capD: { t: c => `${c}を守る決戦`, x: '首都の外で砲声が聞こえる。ここで止めるか、都を失うか。', o: [['通りごとに守る', '30日間 防御 +14%。町は傷む（安定度 −2）', 'street'], ['外側で打って出る', '30日間 首都のまわりで攻撃 +13%、防御 −3%', 'sally'], ['住民を先に逃がす', '安定度 +4。5日後から30日目まで 防御 +6%', 'evac']] },
    ringA: { t: c => `${c}の大包囲`, x: '輪の中に、敵の大部隊が閉じこめられている。', o: [['輪を固めて待つ', '30日間 まわりの防御 +13%。相手の補給が尽きるのを待つ', 'hold'], ['一斉に攻める', '20日間 攻撃 +14%。そのあとは疲れて −4%', 'storm'], ['降伏を呼びかける', '政治力 −30。10日後、相手が応じれば戦わずに終わる。断られることもある', 'call']] },
    ringD: { t: c => `${c}で大軍が孤立`, x: 'わが軍の大部隊が、敵の輪の中にいる。道を開けなければ、丸ごと失う。', o: [['中から破って出る', '20日間 輪の中の攻撃 +15%、防御 −5%', 'break'], ['外から道を開く', '30日間 まわりの味方の攻撃 +12%', 'relief'], ['守りを固めて耐える', '30日間 輪の中の防御 +13%。空からの補給で、いくらか持ちこたえる', 'dig']] } };
  W.duel = G => {
    const S = G.S, N = G.N, R = G.R, Rm = G.Rm, nm = G.name, GAP = 540, near = (i, j) => i === j || Rm[j].adj.includes(i), live = t => G.alive(t) && !N(t).capd;
    const cutAt = (j, t) => { const L = [], seen = new Set([j]), q = [j]; for (let h = 0; h < q.length && h < 9; h++) { for (const u of G.at(q[h])) if (u.cut && u.t === t) L.push(u); for (const a of Rm[q[h]].adj) if (!seen.has(a) && G.at(a).some(u => u.cut && u.t === t)) { seen.add(a); q.push(a); } } return L; };
    const lead = L => { const c = {}; let b = null; for (const u of L) { const g = G.gen(u); if (g) { c[g.n] = (c[g.n] || 0) + 1; if (!b || c[g.n] > c[b]) b = g.n; } } return b; };
    const find = () => { const m = S.me, F = G.battles(); let best = null; const M = new Map(S.u.map(u => [u.i, u]));
      for (const j in F) { const b = F[j], A = b.a.map(i => M.get(i)).filter(Boolean), D = b.d.map(i => M.get(i)).filter(Boolean), at = A.some(u => u.t === m), df = D.some(u => u.t === m); if (!at && !df || !A.length || !D.length) continue; const foe = at ? D[0].t : A[0].t, o = R(j).o; let k = null, v = 0, ids = null;
        if (at && N(foe).cap === j && o === foe && (G.major(foe) || D.length >= 3) && A.length >= 3) { k = 'capA'; v = 20 + D.length; } else if (df && N(m).cap === j && A.length >= 2) { k = 'capD'; v = 30 + A.length; }
        else if (at && D[0].cut) { const L = cutAt(j, foe); if (L.length >= 6) { k = 'ringA'; v = L.length; ids = L.map(u => u.i); } } else if (df && D.some(u => u.t === m && u.cut)) { const L = cutAt(j, m); if (L.length >= 5) { k = 'ringD'; v = L.length + 5; ids = L.map(u => u.i); } }
        if (k && (!best || v > best.v) && !((G.sg().dp ||= {})[j] > S.day)) best = { v, k, j, foe, ids, a: A, d: D, at }; } return best; };
    const LIM = { rush: 14, storm: 20, break: 20 }, auto = c => c.k === 'capA' ? (c.na > c.nd * 1.8 ? 0 : 1) : c.k === 'capD' ? 0 : c.k === 'ringA' ? (c.na > c.nd * 1.5 ? 1 : 0) : 0;
    const pick = k => { const c = S.sg.du, o = W.DUEL[c.k].o[k] || W.DUEL[c.k].o[0], n = N(S.me); c.op = o[2]; c.on = o[0]; c.s = S.day; if (c.op === 'street') n.stab = Math.max(0, n.stab - 2); if (c.op === 'evac') n.stab = Math.min(100, n.stab + 4); if (c.op === 'call') n.pp = Math.max(0, n.pp - 30); if (c.op === 'dig') for (const u of S.u) if (c.ids?.includes(u.i)) u.air = Math.max(u.air || 0, 12); G.dirty(); };
    // その場所の戦いにだけ乗る効き目
    const bonus = (u, i, atk) => { const c = S.sg?.du; if (!c?.op || !near(i, c.j)) return 0; const m = S.me, d = S.day - c.s, mine = u.t === m || G.friends(m).has(u.t), foe = u.t === c.foe; if (d >= (LIM[c.op] || 30)) return c.op === 'rush' && mine && atk && i === c.j ? -6 : c.op === 'storm' && mine && atk ? -4 : 0; switch (c.op) {
      case 'rush': return mine && atk && i === c.j ? 14 : 0; case 'ring': return i !== c.j ? 0 : mine && atk ? 7 : foe && !atk ? -8 : 0; case 'guns': return mine && atk && i === c.j ? d < 8 ? -10 : 18 : 0;
      case 'street': return mine && !atk && i === c.j ? 14 : 0; case 'sally': return mine ? atk ? 13 : -3 : 0; case 'evac': return mine && !atk && i === c.j && d >= 5 ? 6 : 0; case 'hold': return mine && !atk ? 13 : 0; case 'storm': return mine && atk ? 14 : 0;
      case 'break': return c.ids?.includes(u.i) ? atk ? 15 : -5 : 0; case 'relief': return mine && atk ? 12 : 0; case 'dig': return c.ids?.includes(u.i) && !atk ? 13 : 0; } return 0; };
    const g0 = G.grudge; G.grudge = (u, i) => (g0 ? g0(u, i) : 0) + (S.sg?.du?.op ? bonus(u, i, u.at !== i) : 0);
    const f0 = G.forecast; G.forecast = (us, to) => { const f = f0(us, to), v = S.sg?.du?.op && us[0] ? bonus(us[0], to, true) : 0; if (v && f.f) f.f.push([`決戦「${S.sg.du.on}」`, v]); return f; };
    const end = (won, why) => { const c = S.sg.du, m = S.me, n = N(m), w = S.wars.find(w => w.a.includes(m) && w.d.includes(c.foe) || w.d.includes(m) && w.a.includes(c.foe)), at = Rm[c.j].n; S.sg.du = null; S.ask = S.ask.filter(q => q.k !== 'duel'); if (w) { const t = won ? m : c.foe; w.sc[t] = (w.sc[t] || 0) + 8; } n.ws = Math.max(0, Math.min(100, n.ws + (won ? 4 : -4))); n.stab = Math.max(0, Math.min(100, n.stab + (won ? 2 : -2)));
      const h = { d: S.day, s: c.s, j: c.j, k: c.k, foe: c.foe, on: c.on, won: won ? 1 : 0, why, g: c.ga }; (S.sg.dh ??= []).push(h); if (S.sg.dh.length > 24) S.sg.dh.shift(); G.log(`決戦・${at}：「${c.on}」を選び、${won ? '勝った' : '敗れた'}。${why}`, 'duel', [m, c.foe]); G.news(`${at}の決戦に${won ? '勝った' : '敗れた'}`, won ? 'good' : 'bad', c.j); if (!n.autoE) G.ask({ k: 'duel', end: 1, d: S.day }); };
    G.duelDay = () => { const m = S.me; if (!m || !live(m)) return; const c = S.sg?.du;
      if (!c) { if (!G.atWar(m) || S.day < (S.sg?.dn || 0)) return; const b = find(); if (!b) return; const mine = b.at ? b.a : b.d, foe = b.at ? b.d : b.a; S.sg.dn = S.day + GAP; S.sg.dp[b.j] = S.day + 1825; S.sg.du = { j: b.j, k: b.k, foe: b.foe, ids: b.ids, s: S.day, l: S.day, na: b.a.length, nd: b.ids ? b.ids.length : b.d.length, ga: lead(mine), gf: lead(foe), op: null }; if (N(m).autoE) { pick(auto(S.sg.du)); G.news(`${W.DUEL[b.k].t(Rm[b.j].n)}：おまかせで「${S.sg.du.on}」`, 'war', b.j); } else G.ask({ k: 'duel', u: auto(S.sg.du) }); return; }
      if (!c.op) { if (!S.ask.some(q => q.k === 'duel')) pick(auto(c)); return; } if (G.battles()[c.j]) c.l = S.day; const at = Rm[c.j].n, age = S.day - c.s, ours = G.friends(m).has(R(c.j).c), war = G.war(m, c.foe);
      if (c.k === 'capA') { if (ours) return end(1, `${at}に入り、相手の都を押さえた`); if (!war) return end(live(c.foe) ? 0 : 1, live(c.foe) ? '決着の前に、戦いそのものが終わった' : '相手が先に武器を置いた'); if (S.day - c.l > 10 || age > 60) return end(0, `${at}の守りを崩せず、攻勢が止まった`); return; }
      if (c.k === 'capD') { if (!ours) return end(0, `${at}が敵の手に落ちた`); if (!war) return end(1, '都を保ったまま、戦いが終わった'); if (S.day - c.l > 10 || age > 60) return end(1, `${at}の手前で、敵の足を止めた`); return; }
      const L = S.u.filter(u => c.ids.includes(u.i)), cut = L.filter(u => u.cut), n0 = c.ids.length;
      if (c.k === 'ringA' && c.op === 'call' && age >= 10 && !c.cl) { c.cl = 1; const s = cut.reduce((x, u) => x + u.sup, 0) / (cut.length || 1); if (cut.length && G.rn2() < .75 - s * .5) { for (const u of cut) { G.kill(u); N(m).kills = (N(m).kills || 0) + 1; } G.log(`${at}で孤立した${nm(c.foe)}の${cut.length}個師団が、呼びかけに応じて武器を置いた`, 'ring', [m, c.foe]); return end(1, '呼びかけに応じ、戦わずに終わった'); } G.news(`${at}の敵は、降伏の呼びかけを断った`, 'war', c.j); }
      const lost = n0 - L.length, free = L.length - cut.length, a = c.k === 'ringA'; if (lost * 2 >= n0) return end(a ? 1 : 0, a ? `閉じこめた${n0}個師団のうち、${lost}個が失われた` : `孤立した${n0}個師団のうち、${lost}個を失った`); if (free * 2 > n0) return end(a ? 0 : 1, a ? '輪が破られ、敵の主力が抜け出した' : '輪を破り、主力が味方の線へ戻った'); if (!war || age > 60) return end(a ? 0 : 1, a ? '輪の中の敵を、片づけきれなかった' : '輪の中で、最後まで持ちこたえた'); };
    const ax = G.answerX; G.answerX = (q, k) => { if (q.k !== 'duel') return ax?.(q, k); if (q.end) return; if (S.sg?.du && !S.sg.du.op) { pick(k); G.log(`${W.DUEL[S.sg.du.k].t(Rm[S.sg.du.j].n)}が始まった。作戦は「${S.sg.du.on}」`, 'duel', [S.me, S.sg.du.foe]); } };
  };
  W.X.day.push(G => G.duelDay?.());
  if (typeof module !== 'undefined') module.exports = W;
})(typeof window === 'undefined' ? globalThis.WM : window.WM);
