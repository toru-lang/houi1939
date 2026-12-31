// 今日の一局: 既存の戦域の地図と、同じ補給・包囲・戦闘の計算で遊ぶ、10日前後の小さな局面。番号が同じなら、いつ誰が開いても同じ局面になる
(function (root) {
  const KIND = {
    rescue: { n: '救出', side: 'G', t: (x, d) => `${x}で囲まれた3個師団を、${d}日以内に救え`, w: '外から道を開き、囲まれた師団のうち2個以上の補給を、2日続けてつなげば成功。', h: '囲まれた町の隣を取り、味方の土地とつなぐ。全部の敵を倒す必要はない。' },
    cut: { n: '遮断', side: 'G', t: (x, d) => `${x}へ迫る敵の補給を、${d}日以内に断て`, w: '攻めてくる3個師団のうち2個以上の補給を2日続けて断つか、倒せば成功。町を失うと失敗。', h: '正面で受けず、装甲で背後の道を押さえる。「◎包囲」の印が近道。' },
    pocket: { n: '包囲', side: 'G', t: (x, d, k) => `${d}日以内に、敵${k}個師団を包囲して降伏させよ`, w: '包囲や戦闘で、決められた数の敵師団を失わせれば成功。味方を3個失うと失敗。', h: '早めに輪を閉じる。補給を断ってから降伏まで、およそ1週間かかる。' },
    race: { n: '突破', side: 'G', t: (x, d) => `${d}日以内に${x}へ届け`, w: '目標の町を取り、補給をつないだまま2日保てば成功。味方を3個失うと失敗。', h: '守りの薄い道を選ぶ。先頭だけが走ると、後ろの道を切られる。' },
    hold: { n: '死守', side: 'P', t: (x, d) => `${x}を${d}日守り抜け`, w: '期限の日まで目標の町を保てば成功。', h: '歩兵は自動で前線を保つ。動かせる予備を、破られそうな所へ回す。' },
    out: { n: '脱出', side: 'P', t: (x, d) => `${x}で囲まれた3個師団を、${d}日以内に味方へつなげ`, w: '囲まれた師団のうち2個以上の補給が、3日続けて戻れば成功。', h: '中と外の両方から、いちばん薄い所を狙う。' } };
  const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const dist = (R, from, ok) => { const d = {}, q = [...from]; q.forEach(r => (d[r] = 0)); for (let h = 0; h < q.length; h++) for (const a of R[q[h]].adj) if (d[a] == null && (!ok || ok(a))) { d[a] = d[q[h]] + 1; q.push(a); } return d; };
  // 番号から局面を作る。条件に合わない地形なら null
  function gen(no, DATA) {
    const r = rng(no * 7919 + 13), pick = L => L[Math.floor(r() * L.length)], kinds = Object.keys(KIND), kind = kinds[no % kinds.length], side = KIND[kind].side, th = side === 'P' ? 'pl' : pick(['pl', 'pl', 'fr', 'ru']), [MAP, BASE] = DATA[th], R = Object.fromEntries(MAP.regions.map(x => [x.id, x])), ids = Object.keys(R), DEP = ids.filter(i => R[i].role === 'dep'), CAP = ids.find(i => R[i].role === 'cap');
    const dep = dist(R, DEP), k = 1 + Math.floor(r() * 3), ctl = {}; ids.forEach(i => (ctl[i] = R[i].home || i !== CAP && (dep[i] < k || dep[i] === k && r() < .45) ? 'G' : 'P'));
    const back = dist(R, DEP, a => ctl[a] === 'G'); ids.forEach(i => { if (ctl[i] === 'G' && back[i] == null) ctl[i] = 'P'; }); // 飛び地は作らない
    const S = ids.filter(i => ctl[i] === 'P' && !['cap', 'src', 'exit'].includes(R[i].role)), front = () => ids.filter(i => ctl[i] === 'G' && R[i].adj.some(a => ctl[a] === 'P')), fdist = dist(R, ids.filter(i => ctl[i] === 'G')), pre = dist(R, ids.filter(i => ctl[i] === 'P')); if (S.length < 6 || front().length < 2) return null;
    const pool = {}, take = (sd, ty) => { const key = sd + ty; pool[key] ??= BASE.filter(u => u.side === sd && u.type === ty && !u.fort && !u.kind).map(u => ({ ...u })); const P = pool[key]; return P.length ? P.splice(Math.floor(r() * P.length), 1)[0] : null; }, units = [], at = i => units.filter(u => u.at === i).length;
    const put = (sd, ty, i, o = {}) => { if (at(i) >= 3) return null; const u = take(sd, ty) || take(sd, 'inf'); if (!u) return null; const v = { id: `Q${units.length + 1}`, side: sd, type: u.type, name: u.name, at: i, atk: Math.max(45, Math.min(90, u.atk)), def: Math.max(45, Math.min(75, u.def)), speed: u.type === 'arm' ? 2 : 1, ...o }; units.push(v); return v; };
    const near = i => R[i].adj; let tgt, mark = [], days, need = 0;
    if (kind === 'rescue') { const C = S.filter(i => fdist[i] === 3 || fdist[i] === 2 && r() < .4); if (!C.length) return null; tgt = pick(C); ctl[tgt] = 'G'; for (let i = 0; i < 3; i++) { const u = put('G', 'inf', tgt); if (!u) return null; mark.push(u.id); } days = 11 + Math.floor(r() * 3); }
    else if (kind === 'out') { const C = ids.filter(i => ctl[i] === 'G' && !R[i].home && pre[i] >= 1 && pre[i] <= 3); if (!C.length) return null; tgt = pick(C); ctl[tgt] = 'P'; for (let i = 0; i < 3; i++) { const u = put('P', i ? 'inf' : 'arm', tgt); if (!u) return null; mark.push(u.id); } if (near(tgt).some(a => ctl[a] === 'P')) near(tgt).filter(a => ctl[a] === 'P' && a !== CAP).forEach(a => (ctl[a] = 'G')); if (near(tgt).some(a => ctl[a] === 'P')) return null; if (dist(R, ids.filter(i => ctl[i] === 'P' && i !== tgt))[tgt] < (r() < .7 ? 3 : 2)) return null; days = 12; }
    else if (kind === 'cut') { const C = front().filter(i => !R[i].home && near(i).some(a => S.includes(a))); if (!C.length) return null; tgt = pick(C); for (let i = 0; i < 3; i++) put('G', 'inf', tgt, { def: 74 }); const from = pick(near(tgt).filter(a => S.includes(a))); for (let i = 0; i < 3; i++) { const u = put('P', 'inf', from, { push: tgt, atk: 58 }); if (!u) return null; mark.push(u.id); } days = 11; }
    else if (kind === 'race') { const C = S.filter(i => fdist[i] >= 2 && fdist[i] <= 4 && R[i].terrain.some(t => ['city', 'metro', 'river', 'fort'].includes(t))); if (!C.length) return null; tgt = pick(C); days = 7 + fdist[tgt] * 2; }
    else if (kind === 'pocket') { need = 3; days = 14; } else { const C = S.filter(i => fdist[i] <= 2 && i !== CAP); if (!C.length) return null; tgt = pick(C); days = 10 + Math.floor(r() * 3); }
    const F = front().filter(i => i !== tgt), hub = tgt || pick(S.filter(i => fdist[i] === 1)), hd = dist(R, [hub]); F.sort((a, b) => hd[a] - hd[b]); if (!F.length) return null;
    const spread = (L, n, f) => { for (let i = 0, j = 0; i < n && j < 40; j++) if (f(L[j % L.length])) i++; };
    if (side === 'G') { const A = F.slice(0, 3); spread(A, kind === 'pocket' ? 5 : 4, i => put('G', 'arm', i)); spread(F, 4, i => put('G', 'inf', i)); put('G', 'art', A[0]); }
    else { spread(F.slice(0, 3), kind === 'hold' ? 3 : 2, i => put('G', 'arm', i)); spread(F, kind === 'hold' ? 5 : 6, i => put('G', 'inf', i)); put('G', 'art', F[0]); }
    const jit = {}, hv = a => hd[a] * (kind === 'rescue' ? 1.6 : 1) + fdist[a] * .7 + (jit[a] ??= r() * 1.2);
    const E = ids.filter(i => ctl[i] === 'P' && i !== tgt && fdist[i] <= 2 + (kind === 'pocket' ? 0 : 1)).sort((a, b) => hv(a) - hv(b)); if (E.length < 3) return null;
    if (kind === 'hold') { put('P', 'inf', tgt); put('P', 'inf', tgt); } if (side === 'P') spread(E.slice(0, 3), 2, i => put('P', 'arm', i)); spread(E.slice(0, 6), kind === 'cut' ? 5 : kind === 'hold' ? 6 : kind === 'out' ? 5 : 8, i => at(i) < 2 && put('P', 'inf', i)); if (ctl[CAP] === 'P' && side === 'P') put('P', 'inf', CAP);
    const nm = tgt && R[tgt].label; return { no, kind, th, side, ctl, units, tgt, mark, days, need, seed: no * 97 + 5, title: KIND[kind].t(nm, days, need), win: KIND[kind].w, hint: KIND[kind].h, name: KIND[kind].n, at: nm };
  }
  // 局面から、計算に渡す地図・部隊・規則を作る
  function setup(q, DATA) {
    const [M, , K0] = DATA[q.th], P = DATA.pl, K = P[2], T = { ...K0.terrain, ...K.terrain }, R = M.regions.map(r => ({ ...r, owner: q.ctl[r.id] }));
    const calm = K.react.day.calm.includes(q.no) && { react: { ...K.react, day: { p: 0 } } }, rules = { ...K, ...calm, terrain: T, lv: K.levels[1], start: { pl: '1939-09-04', fr: '1940-05-16', ru: '1941-07-08' }[q.th], maxDays: q.days, sovietDay: 999, air: 2, winDay: q.days, greatDay: 0, capName: R.find(r => r.role === 'cap').label, goal: S => judge(q, S) };
    return [{ ...M, regions: R }, q.units.map(u => ({ ...u })), rules];
  }
  function judge(q, S) {
    const on = S.u.filter(u => q.mark.includes(u.id)), fin = (r, why) => { const own = S.u.filter(u => u.side === q.side).length, lost = q.units.filter(u => u.side === q.side).length - own, left = q.days - S.day; S.over = { r: r ? 'win' : 'lose', by: 'daily', grade: r ? !lost && (q.kind === 'hold' || left >= 2) ? '見事' : '成功' : '失敗', why, lost, left }; };
    const lost = q.units.filter(u => u.side === q.side).length - S.u.filter(u => u.side === q.side).length, late = S.day >= q.days;
    if (q.kind === 'rescue' || q.kind === 'out') { if (on.length < 2) return fin(0, '道が開く前に、囲まれた師団が力尽きたから'); const ok = on.filter(u => !u.cut).length; S.hold = ok >= 2 ? (S.hold || 0) + 1 : 0; return S.hold >= (q.kind === 'out' ? 3 : 2) ? fin(1, `${ok}個師団に補給をつなぎ直したから`) : late ? fin(0, '期限までに、囲まれた師団へ補給がつながらなかったから') : 0; }
    if (q.kind === 'cut') { const n = q.mark.length - on.filter(u => !u.cut).length; return S.ctl[q.tgt] !== 'G' ? fin(0, `${q.at}を守る師団が、背後を断つ前に破られたから`) : (S.hold = n >= 2 ? (S.hold || 0) + 1 : 0) >= 2 ? fin(1, `攻めてきた敵のうち、${n}個師団の足を止めたから`) : late ? fin(0, '敵の補給路が、最後までつながっていたから') : 0; }
    if (q.kind === 'hold') return S.ctl[q.tgt] !== 'P' ? fin(0, `${q.at}の守りが、予備が届く前に破られたから`) : late ? fin(1, `${q.at}を期限まで保ったから`) : 0;
    if (lost >= 3) return fin(0, '味方を3個師団失い、攻勢を続けられなくなったから');
    if (q.kind === 'race') return (S.hold = S.ctl[q.tgt] === 'G' && S.u.some(u => u.at === q.tgt && u.side === 'G' && !u.cut) ? (S.hold || 0) + 1 : 0) >= 2 ? fin(1, `補給をつないだまま、${q.at}へ届いたから`) : late ? fin(0, `期限までに${q.at}へ届かなかったから`) : 0;
    const k = S.st.surrendered + S.st.killed; return k >= q.need ? fin(1, `敵${k}個師団を失わせたから`) : late ? fin(0, `失わせた敵が${k}個師団にとどまったから`) : 0;
  }
  // 計算の本体を作り、攻めてくる敵の計画だけを足す
  function play(q, DATA, create, seed) {
    const [M, U, K] = setup(q, DATA), P = DATA.pl, G = create(M, U, K, seed || q.seed, q.side === 'P' ? { side: 'P', data: P[4], german: P[3], alloc: { ...P[4].start }, plan: Object.keys(P[4].plans)[0], deploy: Object.keys(P[4].deploys)[0] } : undefined), S = G.S; S.near = 1;
    const drive = () => { if (!S.over) for (const u of S.u) if (u.push && !u.cut && u.org > 38 && S.ctl[u.push] === 'G' && G.R[u.at].adj.includes(u.push)) { if (u.path[0] !== u.push) u.prog = 0; u.path = [u.push]; u.why = 'counter'; } }, st = G.step; G.step = () => { const e = st(); drive(); return e; }; drive(); G.q = q; return G;
  }
  // 暦の日から番号へ。端末の日付が変わると、次の局面になる
  const DAY0 = Date.UTC(2026, 11, 1) / 864e5, today = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) - DAY0 + 1, of = (n, L) => L[((n - 1) % L.length + L.length) % L.length], when = n => { const d = new Date((DAY0 + n - 1) * 864e5); return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日`; };
  // 記録: { d: { 番号: { g, day, best } }, run: 遊んだ日の数, win, top }。遊ばない日があっても減らない
  function note(rec, n, G, isToday) { const o = G.S.over, r = rec || {}, rank = { 見事: 3, 成功: 2, 失敗: 1 }, was = (r.d ??= {})[n]; r.run ??= 0; if (isToday && !was?.t) { r.run++; r.last = n; } r.d[n] = { g: !was || rank[o.grade] > rank[was.g] ? o.grade : was.g, day: G.S.day, c: (was?.c || 0) + 1, t: was?.t || (isToday ? 1 : 0) }; return r; }
  const D = { KIND, gen, setup, play, judge, today, of, when, note }; if (typeof module !== 'undefined') module.exports = D; else root.DAILY = D;
})(typeof window === 'undefined' ? globalThis : window);
