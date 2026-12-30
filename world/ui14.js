// 「次の楽しみ」3つと、世界モードの曲の切り替え
(W => {
  const { ACT, ui: U } = W, S = () => U.S, G = () => U.G, me = () => S().me, esc = s => U.esc(s), FX = () => window.FXKIT;
  const dd = d => d <= 1 ? 'まもなく' : d < 60 ? `あと${d}日` : `あと${Math.round(d / 30)}か月`;
  // 候補を集める。k 種類(同じ種類は1つだけ) / d 残り日数 / f 進み具合0〜1 / t 名前 / b 太字の1行 / a 押したときの行き先 / id 完成の見分け
  W.nexts = (g = G(), t = me()) => {
    const n = g.N(t), O = [], add = x => O.push(x); if (n.dead) return [];
    if (n.foc) { const f = W.FOC.get(n.t0 || t, n.foc.id); if (f) add({ k: 'foc', d: f.d - n.foc.p, f: n.foc.p / f.d, t: f.n, a: 'open|pol|f', id: 'foc' + n.foc.id, wait: n.foc.wait && '政治力待ち' }); }
    const r = n.rs1.slice().sort((a, b) => (a.d - a.p) - (b.d - b.p))[0]; if (r) add({ k: 'res', d: r.d - r.p, f: r.p / r.d, t: W.TECH[r.id].n, a: 'open|res', id: 'res' + r.id });
    if (n.q.length) { const R = g.buildRate(t); let b = null; n.q.forEach((x, i) => { const c = g.bcost(x.k, x.r), v = R[i] * g.bspeed(t, x.k, x.r); if (v > 0) { const d = Math.ceil((c - x.p) / v); if (!b || d < b.d) b = { k: 'bld', d, f: x.p / c, t: `${g.Rm[x.r].n}の${W.BLD[x.k][0]}`, a: 'open|pro|b' }; } }); if (b) add(b); }
    const q = n.tq.map(q => ({ q, D: g.trainDays(t, q.tp) })).filter(x => x.q.p < x.D).sort((a, b) => (a.D - a.q.p) - (b.D - b.q.p))[0]; if (q) add({ k: 'trn', d: Math.ceil(q.D - q.q.p), f: q.q.p / q.D, t: `新しい${n.tpl[q.q.tp]?.n || '師団'}`, a: 'open|mil|t' });
    if (n.just) add({ k: 'war', d: n.just.left, f: 1 - n.just.left / n.just.all, t: `${g.name(n.just.to)}への要求`, a: `open|dip|c|${n.just.to}` });
    // 交戦中: 敵の首都まで、あと何地域か
    if (g.atWar(t) && !n.capd) { const e = g.enemies(t), caps = new Map([...e].filter(x => !g.N(x).capd && e.has(g.R(g.N(x).cap)?.c)).map(x => [g.N(x).cap, x])); if (caps.size) { const seen = new Set(g.ctl(t)); let q = [...seen], h = 0, hit = null; while (q.length && !hit && h < 6) { h++; const z = []; for (const i of q) for (const j of g.Rm[i].adj) if (!seen.has(j) && e.has(g.R(j).c)) { seen.add(j); if (caps.has(j)) hit ??= j; z.push(j); } q = z; } if (hit) add({ k: 'cap', d: h * 12, f: 1 - h / 7, t: `敵の首都 ${g.Rm[hit].n}`, b: `あと${h}地域`, a: `goto|${hit}` }); } }
    // 挑戦目標: いちばん近いものを1つ。いつも1枠を使い、遠い楽しみも見えるようにする
    const A = (g.goalView?.(t) || (W.GOAL?.[t] || []).map(x => { try { return { n: x.n, ...x.f(g, n, {}) }; } catch { return { n: x.n, s: 'go', p: '' }; } })).filter(x => x.s === 'go').map(x => { const m = /([\d.]+) \/ ([\d.]+)/.exec(x.p || ''), y = /あと(\d+)年/.exec(x.p || ''); return m ? { x, f: Math.min(.99, m[1] / m[2]), b: `あと${+(m[2] - m[1]).toFixed(1)}${/地域/.test(x.p) ? '地域' : /か国/.test(x.p) ? 'か国' : /回/.test(x.p) ? '回' : ''}` } : y ? { x, f: Math.max(0, 1 - y[1] / 14), b: y[0] } : { x, f: 0, b: '挑戦中' }; }).sort((a, b) => b.f - a.f), L = A[0], tg = L => ({ k: 'goal', f: L.f, d: 9999, t: L.x.n, b: L.b, a: 'open|goals' });
    O.sort((a, b) => a.d + (a.wait ? 999 : 0) - b.d - (b.wait ? 999 : 0)); const cap = O.find(x => x.k === 'cap'), o = O.filter(x => x !== cap), P = cap ? [cap] : []; const goal = L && tg(L);
    while (P.length < (goal ? 2 : 3) && o.length) P.push(o.shift()); if (goal) P.push(goal); for (const x of A.slice(1)) if (P.length < 3) P.push(tg(x));
    return P.map(x => ({ ...x, f: Math.max(0, Math.min(1, x.f || 0)), b: x.b || x.wait || dd(x.d), near: x.d <= 7 || x.f > .9 && x.k === 'goal' }));
  };
  W.SHEET.goals = () => ({ t: '挑戦目標', h: W.goalList?.() || '<p>この国には挑戦目標がない。</p>' });
  W.nextRow = () => { const w = Math.min(innerWidth, 520), px = (w - 36) / 3 - 14, L = W.nexts(); return L.length ? `<div class="wnx" aria-label="次の楽しみ">${L.map(x => `<button data-a="${x.a}" class="${x.near ? 'near' : ''}" aria-label="${esc(`${x.t} ${x.b}`)}"><b>${esc(x.b)}</b><span>${esc(W.fit(x.t, px, 11.5))}</span><i style="width:${Math.round(x.f * 100)}%"></i></button>`).join('')}</div>` : ''; };
  // ---- 曲: 戦争 > 緊張 > 冬 > 平時 ----
  const cold = (g, t) => { const m = g.date().getUTCMonth(), i = g.N(t).cap; return (m === 11 || m < 2) && g.Rm[i]?.lat > 44; };
  W.moodOf = (g = G(), t = me()) => { const n = g.N(t), c = cold(g, t); if (n.dead || g.S.over) return ['end', []]; if (g.atWar(t)) return ['war', c ? ['wind', 'guns'] : ['guns']]; if (g.S.tension >= 60 || n.just || g.S.sg?.cr?.now) return ['tense', c ? ['wind'] : []]; return c ? ['winter', ['wind']] : ['calm', []]; };
  let last = ''; W.mood = () => { const [k, e] = W.moodOf(), s = k + e; if (s !== last || window.MUSIC?.now.want !== k) { last = s; FX()?.bgm(k, e); } };
  const V = [[0, '切'], [15, '小'], [30, '中'], [60, '大']]; W.bgmRow = () => { const v = FX()?.set.bgm ?? 30, c = V.reduce((a, b) => Math.abs(b[0] - v) < Math.abs(a[0] - v) ? b : a)[0]; return `<div class="wr"><span><strong>BGM</strong><small>平時・緊張・戦争・冬で変わる</small></span><div class="wvol">${V.map(([x, n]) => `<button data-a="bgmv|${x}" aria-pressed="${x === c}">${n}</button>`).join('')}</div></div>`; };
  ACT.bgmv = v => { FX()?.change('bgm', +v); U.open('menu', [], true); };
})(window.WM);
