// 歴史書: 区切りの年に、その間の新聞・手紙・分かれ道・国土を1章として残す。後から一覧の古い分が消えても、章は残る
(W => {
  const DUE = y => y === 1940 || y === 1945 || y >= 1950 && y % 10 === 0;
  W.book = G => {
    const S = G.S, N = G.N, day = y => Math.round((Date.UTC(y, 0, 1) - S.d0) / 864e5), yr = d => new Date(S.d0 + d * 864e5).getUTCFullYear();
    const from = () => { const L = S.sg?.bk; return L?.length ? L.at(-1).e : 0; };
    const PAT = [[/包囲|降伏させ|破った/, '戦場で名を残した'], [/交渉がまとまった|危機が終わった|守った/, '言葉で道を開いた'], [/独立|解放/, '国の数が増えた']];
    G.chapter = (a = from(), b = S.day) => {
      const t = S.me, n = N(t), pw = { war: 6, fall: 7, end: 6, cap: 6, cri: 5, map: 3, pol: 2 }, np = (S.sg?.np?.L || []).filter(u => u.d >= a && u.d <= b).sort((x, y) => (pw[y.k] + (y.s === 'o' ? 5 : 0)) - (pw[x.k] + (x.s === 'o' ? 5 : 0)) || x.d - y.d).slice(0, 3).sort((x, y) => x.d - y.d), p = S.sg?.po, lt = [];
      for (const l of (p?.L || []).filter(l => l.d >= a && l.d <= b).reverse()) if (lt.length < 2 && !lt.some(q => q.i === l.i)) lt.unshift({ d: l.d, i: l.i, k: l.k, t: p.t });
      const tn = (G.turns?.() || []).filter(o => o.d >= a && o.d <= b).sort((x, y) => (y.me - x.me) || Math.abs(y.b - y.a) - Math.abs(x.b - x.a)).slice(0, 4).sort((x, y) => x.d - y.d).map(o => ({ d: o.d, t: o.t, a: o.a, b: o.b })), L = S.log.filter(l => l.d >= a && l.d <= b && l.w?.includes(t)), ev = L.filter(l => ['duel', 'riv', 'prj', 'gen', 'crisis', 'wif'].includes(l.k)).concat(S.log.filter(l => l.k === 'wif' && l.d >= a && l.d <= b && !l.w?.length)).slice(-4).map(l => ({ d: l.d, t: l.t }));
      const h = d => G.histMap(d).filter(x => x === t).length, war = L.filter(l => l.k === 'war').length, r0 = h(a), r1 = h(b);
      return { s: a, e: b, t, id: n.ideo, l: n.lead, np, lt, tn, ev, r0, r1, war, g: G.ind(t), n: G.tags().length, h: headline(war, r0, r1, L) };
    };
    const headline = (w, a, b, L) => { const x = PAT.find(p => L.some(l => p[0].test(l.t) && l.k !== 'war')); if (w && b > a) return '戦いと、広がる国境'; if (w && b < a) return '戦いと、失われた土地'; if (w) return x?.[1] === PAT[0][1] ? '戦火のなかの踏みとどまり' : '戦火の年月'; if (b > a) return '静かに広がる地図'; if (b < a) return '小さくなる地図'; return x ? x[1] + '年月' : '静かな年月'; };
    G.bookDay = () => { const t = S.me; if (!t || !G.alive(t)) return; const y = G.date().getUTCFullYear(); if (!DUE(y) || S.day < 200 || S.sg?.bk?.some(c => c.y === y)) return; const c = G.chapter(); (G.sg().bk ??= []).push({ y, ...c }); if (S.sg.bk.length > 40) S.sg.bk.splice(0, 1); G.log(`歴史書の第${S.sg.bk.length}章「${c.h}」ができた`, 'mark', [t]); G.news('歴史書に新しい章が加わった。年表から読める', 'good'); };
    G.bookYear = yr; G.bookNext = () => { let y = Math.floor(G.year()) + 1; while (!DUE(y)) y++; return y; };
  };
  W.X.day.push(G => { const d = G.date(); if (d.getUTCMonth() === 0 && d.getUTCDate() === 1) G.bookDay?.(); });
  if (typeof module !== 'undefined') module.exports = W;
})(typeof window === 'undefined' ? globalThis.WM : window.WM);
