// もしも: 始まる前の世界を、1〜2か所だけ書きかえる。選ばなければ、今までと1つも変わらない
(W => {
  W.WHATIF = {
    calm: ['世界恐慌が起きなかった', '1929年の市場は持ちこたえた。どの国も10年間は建設と生産が速く、極端な主張は広がらない。ドイツでは議会の政府が続く。', '平和な軍拡競争'],
    oil: ['石油が別の場所で見つかった', '新しい油田が3か所に現れ、これまでの大油田は半分に細る。どこに出るかは始めるまで分からない。', '狙われる土地が変わる'],
    small: ['小国が大同盟を組んだ', 'ヨーロッパの小国が「小国連合」を作り、攻められたら全員で立つ。', '大国の一人勝ちが難しい'],
    red: ['革命が西へ広がった', 'ドイツとハンガリーで革命が成り、ソ連と同じ陣営に入った。枢軸は無い。', '東西の境目が西へ動く'],
    free: ['植民地が早く独立した', 'アジアとアフリカの多くの植民地が、1936年より前に独立している。', '帝国が小さく、国が多い'],
    nofac: ['陣営のない世界', '条約も同盟も結ばれないまま時が来た。全ての陣営と独立の保証が消えている。', '味方は自分で探す'],
    arms: ['軍縮の約束が守られた', '各国の師団は半分に減り、軍需工場の半分は民間工場になった。', '立ち上がりの早い者が勝つ'],
    sci: ['科学の黄金時代', '国をこえて学者が行き来し、どの国の研究も30%速い。', '新兵器が早く並ぶ'],
    china: ['中国が早くまとまった', '軍閥の時代が終わり、中国は1つの国として立っている。10年間は建設も速い。', '東アジアの重心が動く'],
    usa: ['アメリカが海の外へ出た', '孤立を選ばず、西ヨーロッパと太平洋の8か国の独立を保証した。戦争への備えも早い。', '早くから大国が動く']
  };
  W.whatif = G => {
    const S = G.S, N = G.N, R = G.R, Rm = G.Rm, on = k => S.sg?.wi?.includes(k), live = t => G.alive(t);
    // 油田の付けかえは、この世界の地図の写しにだけ行う
    const wells = () => { const o = S.sg?.wo; if (o) for (const i in o) Rm[i] = { ...Rm[i], res: { ...Rm[i].res, O: o[i] } }; }; wells();
    const every = (n, d, m) => G.tags().forEach(t => G.timed(t, n, d, m)), leaveAll = () => { for (const t of G.tags()) N(t).fac = null; S.fac = {}; };
    const DO = {
      calm: () => { every('落ち着いた世界経済', 3652, { build: 12, out: 6, stab: 6 }); for (const t of G.tags()) { const n = N(t); if (n.ideo !== 'f') { const v = Math.min(n.sup.f, 12); n.sup.f -= v; n.sup.d += v; } } if (live('GER')) { G.leave('GER'); G.setIdeo('GER', 'd'); } S.tension = Math.max(0, S.tension - 8); },
      oil: () => { const o = S.sg.wo = {}, big = G.ids.filter(i => Rm[i].res.O >= 8); big.forEach(i => (o[i] = Math.round(Rm[i].res.O / 2))); const L = G.ids.filter(i => !Rm[i].res.O && Rm[i].pop > .5), T = new Set(), at = []; while (at.length < 3 && L.length) { const i = L.splice(Math.floor(G.rn2() * L.length), 1)[0]; if (T.has(R(i).o)) continue; T.add(R(i).o); o[i] = 30 + Math.floor(G.rn2() * 25); at.push(i); } wells(); S.sg.wt = at; },
      small: () => { const L = ['CZE', 'POL', 'ROM', 'YUG', 'GRE', 'BEL', 'HOL', 'DEN', 'NOR', 'SWE', 'FIN', 'EST', 'LAT', 'LIT', 'AUS'].filter(t => live(t) && !N(t).sub); if (S.me && ['SWI', 'POR', 'BUL', 'HUN', 'LUX', 'IRE', 'TUR'].includes(S.me)) L.unshift(S.me); L.sort((a, b) => (b === S.me) - (a === S.me)); L.forEach(t => G.leave(t)); G.found(L[0], '小国連合'); L.slice(1).forEach(t => G.join(t, L[0])); for (const a of L) for (const b of L) if (a < b) G.addRel(a, b, 25); for (const t of L) G.timed(t, '小国連合の備え', 2922, { def: 10, bdef: 25 }); },
      red: () => { for (const t of ['GER', 'HUN']) if (live(t)) { G.leave(t); G.setIdeo(t, 'c'); if (live('SOV')) { G.join(t, 'SOV'); G.addRel(t, 'SOV', 50); } G.timed(t, '革命のあとの熱', 1461, { out: 10, build: 10, stab: -6 }); } for (const t of ['FRA', 'ITA', 'POL', 'CZE', 'AUS']) if (live(t) && N(t).ideo !== 'c') { const v = Math.min(10, N(t).sup.n); N(t).sup.n -= v; N(t).sup.c += v; } S.tension = Math.min(100, S.tension + 8); },
      free: () => { for (const q of W.NEWN) if (!q.fed && !live(q.t) && q.t !== 'PAL') { const by = R(q.r[0]).o, L = q.r.filter(i => R(i).o === by && Rm[i].core === '-' && i !== N(by)?.cap); if (!L.length || L.length < q.r.length) continue; G.part(q.t, by, L, 1); const n = N(q.t), k = ['d', 'n', 'n', 'c'][Math.floor(G.rn2() * 4)]; n.sup = { d: 24, f: 8, c: 18, n: 24 }; n.sup[k] += 26; n.ideo = k; } G.rewar(); },
      nofac: () => { leaveAll(); for (const t of G.tags()) { N(t).guar = []; if (N(t).sub) { const m = N(t).sub; if (!live(m)) N(t).sub = null; } } G.rewar(); },
      arms: () => { const c = {}; for (const u of [...S.u]) { c[u.t] = (c[u.t] || 0) + 1; if (c[u.t] % 2 === 0) G.kill(u); } for (const i of G.ids) { const r = R(i), k = Math.floor(r.mil / 2); r.mil -= k; r.civ += k; } S.tension = Math.max(0, S.tension - 5); },
      sci: () => { }, china: () => { for (const t of ['SHX', 'YUN', 'GXC', 'XSM', 'PRC', 'SIK']) if (live(t) && live('CHI') && t !== S.me) G.annex('CHI', t, '話し合いで統合'); if (live('CHI')) G.timed('CHI', 'まとまった国', 3652, { build: 20, out: 12, stab: 10 }); },
      usa: () => { for (const t of ['ENG', 'FRA', 'BEL', 'HOL', 'NOR', 'DEN', 'AST', 'CHI']) if (live(t) && live('USA') && t !== 'USA') { if (!N(t).guar) N(t).guar = []; if (!N('USA').guar.includes(t)) N('USA').guar.push(t); G.addRel('USA', t, 20); } if (live('USA')) { N('USA').ws = Math.min(100, N('USA').ws + 35); G.timed('USA', '海の外への備え', 2192, { bmil: 25, train: 20 }); } } };
    // 始まりに一度だけ。史実どおりの出来事は前提を失うので、AIの進み方は「自由」になる
    G.whatIf = L => { L = [...new Set(L)].filter(k => W.WHATIF[k]).slice(0, 2).sort((a, b) => (b === 'nofac') - (a === 'nofac')); if (!L.length) return; const t0 = S.tension; G.sg().wi = L; S.hist = false; G.hs = false; for (const k of L) DO[k](); S.log.length = 0; S.news.length = 0; S.ask = []; G.halt = null; if (!L.includes('red')) S.tension = Math.min(S.tension, t0); for (const k of L) { const x = k === 'oil' && S.sg.wt ? `。新しい油田は${S.sg.wt.map(i => Rm[i].n).join('、')}` : ''; G.log(`もしも：${W.WHATIF[k][0]}${x}`, 'wif', []); G.news(`もしも：${W.WHATIF[k][0]}${x}`, 'dip'); } G.dirty(); G.rewar(); if (G.autoProd) for (const t of G.tags()) { G.autoTrade(t); } };
    G.wifMod = add => { if (on('sci')) add('rsch', 30); };
  };
  W.X.mod.push((G, n, add) => G.wifMod?.(add));
  const c0 = W.create; W.create = (M, o = {}) => { const G = c0(M, o), L = o.wif || W.wifPick; if (!o.save && L?.length) G.whatIf(L); return G; };
  if (typeof module !== 'undefined') module.exports = W;
})(typeof window === 'undefined' ? globalThis.WM : window.WM);
