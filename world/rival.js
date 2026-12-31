// 宿敵: 何度も争った国が宿敵になり、こちらの戦い方を調べて対策を重ねる。戦い方を変えれば、対策は古びていく
// 宿敵になれるのは、プレイヤーの国に対する1か国だけ
(W => {
  // 戦い方: [名前, 相手の対策, 具体的に何が変わるか]
  W.STYLE = { ring: ['包囲', '後ろに予備を置く', '囲まれた宿敵の師団の防御 +'], arm: ['装甲の突破', '対戦車の陣地を深くする', 'わが国の装甲師団への防御 +'], foot: ['歩兵の押し合い', '砲列を増やす', 'わが国の歩兵への攻撃 +'], wall: ['守りの陣', '塹壕を崩す訓練', '守るわが国への攻撃 +'], sea: ['海からの上陸', '海岸に見張りを置く', '上陸してくる部隊への防御 +'] };
  const NTH = n => ['', '初めての', '二度目の', '三度目の', '四度目の', '五度目の'][n] || `${n}度目の`;
  W.rival = G => {
    const S = G.S, N = G.N, R = G.R, Rm = G.Rm, nm = G.name, live = t => G.alive(t), B = () => G.sg().rv ??= { c: {}, w: [], ri: null, sty: {}, old: [] };
    const foes = w => w.a.includes(S.me) ? w.d : w.d.includes(S.me) ? w.a : null;
    // 1戦争につき、相手の中でいちばん強い国を「争った国」と数える
    const main = L => [...L].filter(live).sort((a, b) => (G.major(b) ? 50 : 0) + G.ind(b) - (G.major(a) ? 50 : 0) - G.ind(a))[0];
    G.rivalNow = () => S.sg?.rv?.ri || null; G.rivalN = t => S.sg?.rv?.c[t]?.n || 0; G.nth = NTH;
    const style = () => { const q = B().sty; let b = null; for (const k in q) if (!b || q[k] > q[b]) b = k; return b && q[b] >= 2 ? b : null; };
    G.myStyle = style;
    const see = b => { const m = S.me, q = B().sty, mine = b.won ? b.t : b.e; if (mine !== m) return; const add = (k, v) => (q[k] = (q[k] || 0) + v); if (b.t === m) { if (b.ring) add('ring', 2); if (b.sea) add('sea', 2); add(b.arm ? 'arm' : 'foot', 1); } else add('wall', 1); };
    const make = (t, n) => { const v = B(), ri = v.ri = { t, d: S.day, st: null, lv: 0, nx: S.day + 60, n }; G.addRel(S.me, t, -20); G.log(`${nm(t)}が宿敵になった。争いは${n}度を数える`, 'riv', [S.me, t]); G.news(`${nm(t)}は、いまや宿敵である`, 'war', N(t).cap); return ri; };
    G.rivalDay = () => {
      const m = S.me; if (!m || !live(m)) return; const v = S.sg?.rv; if (!S.wars.length && !v) return;
      const now = new Set(); for (const w of S.wars) { const L = foes(w); if (!L) continue; now.add(w.i); const q = B(); if (q.w.some(x => x.i === w.i)) { const x = q.w.find(x => x.i === w.i); x.g = N(m).pockets || 0; continue; } const t = main(L); if (!t) continue; const c = q.c[t] ??= { n: 0, d: 0 }; if (S.day - c.d > 200 || !c.n) c.n++; c.d = S.day; q.w.push({ i: w.i, t, d: S.day }); if (q.ri?.t === t) { q.ri.n = c.n; G.log(`宿敵${nm(t)}との、${NTH(c.n)}戦いが始まった`, 'riv', [m, t]); } else if (c.n >= 2 && !q.ri) make(t, c.n); }
      const q = S.sg?.rv; if (!q) return; for (const x of q.w.filter(x => !now.has(x.i))) { q.w.splice(q.w.indexOf(x), 1); if (S.day - x.d > 730 && q.c[x.t] && live(x.t) && !q.ri) { q.c[x.t].n = Math.max(2, q.c[x.t].n); make(x.t, q.c[x.t].n); } else if (q.ri?.t === x.t) { G.log(live(x.t) ? `宿敵${nm(x.t)}との${NTH(q.c[x.t].n)}戦いが終わった。${Math.round((S.day - x.d) / 30)}か月の戦いだった` : `宿敵${nm(x.t)}が地図から消えた`, 'riv', [m, x.t]); q.ri.nx = Math.min(q.ri.nx, S.day + 90); } }
      // 戦い方の観察: 新しく記録された戦いだけを数える
      const L = S.sg.bt || []; for (const b of L) { if (b.d <= (q.bd || 0)) break; see(b); } if (L[0] && L[0].d > (q.bd || 0)) q.bd = L[0].d; if (G.date().getUTCDate() === 1 && G.date().getUTCMonth() % 6 === 0) for (const k in q.sty) q.sty[k] = +(q.sty[k] * .8).toFixed(2);
      const ri = q.ri; if (!ri) return; if (!live(ri.t)) { q.old.push({ t: ri.t, d: S.day }); q.ri = null; return; }
      if (!G.war(m, ri.t) && S.day - (q.c[ri.t]?.d || ri.d) > 7300 && G.rel(m, ri.t) > 0) { G.log(`宿敵だった${nm(ri.t)}との争いが、過去のものになった`, 'riv', [m, ri.t]); G.news(`${nm(ri.t)}は、もう宿敵ではない`, 'good'); q.old.push({ t: ri.t, d: S.day }); q.c[ri.t].n = 0; q.ri = null; return; }
      if (S.day < ri.nx) return; ri.nx = S.day + 180; const st = style(); if (!st) return;
      if (ri.st !== st) { const was = ri.st; ri.lv = was ? Math.max(0, ri.lv - 1) : 0; if (!was || !ri.lv) { ri.st = st; ri.lv = 1; tell(ri, was); } else G.news(`わが国の戦い方が変わり、${nm(ri.t)}の対策が合わなくなってきた`, 'good'); }
      else if (ri.lv < 3) { ri.lv++; tell(ri); if (ri.lv === 3) wall(ri.t); } };
    const tell = (ri, was) => { const q = W.STYLE[ri.st]; G.log(`宿敵${nm(ri.t)}が、わが国の「${q[0]}」への対策を${ri.lv === 1 ? '始めた' : 'さらに進めた'}：${q[1]}`, 'riv', [S.me, ri.t]); G.news(`${nm(ri.t)}：${q[1]}（段階${ri.lv}）`, 'war', N(ri.t).cap); };
    // 段階3: 国境の2か所に防御施設を足す
    const wall = t => { const L = G.own(t).filter(i => R(i).c === t && Rm[i].adj.some(j => R(j).c === S.me)).sort((a, b) => G.val(b) - G.val(a)).slice(0, 2); for (const i of L) R(i).fort = Math.min(5, (R(i).fort || 0) + 1); if (L.length) G.news(`${nm(t)}が${L.map(i => Rm[i].n).join('と')}の国境を固めた`, 'war', L[0]); };
    const pw = lv => [0, 4, 7, 10][lv] || 0; G.rivalPow = () => pw(G.rivalNow()?.lv);
    const g0 = G.grudge; G.grudge = (u, i) => { const v = g0 ? g0(u, i) : 0, ri = S.sg?.rv?.ri; if (!ri || u.t !== ri.t || !ri.lv || !G.war(u.t, S.me)) return v; const atk = u.at !== i, p = pw(ri.lv), mine = () => G.at(i).some(x => x.t === S.me), on = () => S.u.some(x => x.t === S.me && x.path[0] === i); switch (ri.st) {
      case 'ring': return v + (!atk && u.cut && on() ? p : 0); case 'arm': return v + (!atk && S.u.some(x => x.t === S.me && x.path[0] === i && G.kind(x) === 'arm') ? p : 0); case 'foot': return v + (atk && mine() && !G.at(i).some(x => x.t === S.me && G.kind(x) === 'arm') ? p : 0); case 'wall': return v + (atk && mine() ? p : 0); case 'sea': return v + (!atk && S.u.some(x => x.t === S.me && x.path[0] === i && G.isSea(x.at)) ? p : 0); } return v; };
    // 新聞: 宿敵との出来事は、見出しに印を付け、記事を1文足す
    const EX = { war: ['人々は、前の戦いの年を指で数えた。', '古い地図が、また壁に張り出された。'], end: ['「次はいつか」と問う記者に、答えた者はいなかった。', '国境の両側で、同じ朝に鐘が鳴った。'], fall: ['長い因縁に、ひとつの区切りがついた。', '老いた退役兵は、黙って帽子を取った。'], cap: ['何度も名を聞いた街に、とうとう砲声が届いた。', 'この日を語るとき、誰もが前の戦いから話し始める。'], map: ['線は動いたが、因縁は動かない。', '新しい国境の石には、まだ苔も無い。'] };
    const p0 = G.paperOf; if (p0) G.paperOf = u => { const p = p0(u), q = S.sg?.rv, t = u.o; if (!q || u.s !== 'o' || !t || !EX[u.k]) return p; const at = q.ri?.t === t && u.d >= q.ri.d ? 1 : q.old.some(x => x.t === t && u.d <= x.d); return at ? { ...p, riv: t, head: `宿敵・${nm(t)}　${p.head}`, lead: p.lead + EX[u.k][u.d % 2] } : p; };
  };
  W.X.day.push(G => G.rivalDay?.());
  if (typeof module !== 'undefined') module.exports = W;
})(typeof window === 'undefined' ? globalThis.WM : window.WM);
