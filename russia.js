// 1941年バルバロッサ作戦だけの規則。engine.js の共通の計算に差し込む。新しい核は「補給距離」「季節」「ソ連の予備」の3つ
(function (root) {
  const LANE = r => r[0], EASTD = r => +r[1], GUD = ['G03', 'G04'], HOTH = ['G02'], KL = ['G05', 'G06'], TANK = u => u.type === 'arm';
  // 予備の名前。方面ごとに、実在した軍や部隊の番号を順に使う
  const NAMES = { C: ['第16軍', '第19軍', '第20軍', '第24軍', '第30軍', '第43軍', '第33軍', '第49軍', '第50軍', '第29軍', '第31軍', '第5軍（再編）'], S: ['第21軍', '第38軍', '第37軍', '第40軍', '第6軍（再編）', '第9軍', '第18軍', '第12軍（再編）', '第56軍'], N: ['第48軍', '第34軍', '第52軍', '第54軍', '第55軍', '第4軍（再編）', '第59軍', '第42軍'], T: ['第108戦車師団', '第4戦車旅団', '第9戦車旅団', '第11戦車旅団', '第33戦車旅団', '第8戦車旅団'], W: ['第1打撃軍', 'シベリア狙撃師団', '第10軍（新編）', '第20軍（再編）', '第61軍', '第26軍（新編）'] };
  const season = t => t <= 13 ? 'summer' : t <= 15 ? 'mud' : t <= 17 ? 'frost' : 'deep', SN = { summer: '夏・秋', mud: '泥濘', frost: '凍結', deep: '厳冬' };
  function mods(P, c) {
    const A = P.alloc, a = (c && c.alloc) || P.start, x = k => a[k] - P.mid, D = (c && P.doctrines[c.doc]) || {}, X = c && P.axes[c.axis], C = (c && c.camp) || null, M = { armAtk: 1 + A.arm.atk * x('arm'), armOrg: 100 + A.arm.org * x('arm'), infDef: 1 + A.inf.def * x('inf'), heal: 1 + A.inf.heal * x('inf'), artAtk: 1, support: 0, range: A.rail.range * x('rail') + (D.range || 0), relief: 1, flow: 1 + A.rail.flow * x('rail'), air: Math.max(1, Math.round(6 + A.air.one * x('air'))), gear: Math.min(.6, A.winter.v * a.winter), fast: a.rail >= 6, foot: 1 - A.inf.foot * x('inf'), airPow: A.air.pow * x('air'), doc: D, off: {}, move: (X && X.move) || {} };
    if (C && C.docAtk && C.doc === (c && c.doc)) M.exp = C.docAtk; return M;
  }
  // ソ連軍を操作するときの準備
  function suMods(P, c) { const A = P.alloc, a = c.alloc; return { at: A.at.v * a.at, cmd: Math.max(.3, 1 - A.staff.v * a.staff), works: A.works.v * a.works, air: 2 + A.air.one * a.air, atk: 1 + A.tank.atk * (a.tank - 2), org: 100 + A.tank.org * (a.tank - 2), plan: P.plans[c.plan] || { v: 0, regions: [], move: {} } }; }
  // 難易度: 1が標準。能力は変えず、相手の動きと、開戦時の状態だけを変える
  const LV = { G: { 0: { thr: .35, prob: .4, k: 1, bag: .3, delay: 1, slow: 12, org: 55 }, 2: { thr: -.12, prob: 1.35, k: 3, bag: 1.9, delay: 0, move: { A09: 'C3', A13: 'C3' } } }, P: { 0: { min: 1.35, noise: 2.2, warn: 1 }, 1: { min: 1.02, noise: .3, org: 80 }, 2: { min: .97, noise: .2, org: 60, warn: -3, slow: 11, gdoc: 'ring', move: { A09: 'C1', A13: 'S1' } } } };
  function make(Z, prep, K) {
    const Q = K.x, M = Z.M, AL = prep.side === 'P', GP = AL ? prep.german : prep.data, axis = AL ? prep.axis || ['moscow', 'moscow', 'kiev', 'lenin'][Math.floor((Z.seed || 1) / 7) % 4] : prep.axis, X = GP.axes[axis], N = AL ? suMods(prep.data, prep) : null, L0 = (AL ? LV.P : LV.G)[prep.lv ?? 1] || {}, LM = { thr: 0, prob: 1, k: 0, bag: 1, delay: null, warn: 0, ...L0 }, _m = AL && Object.assign(M, mods(GP, { alloc: GP.start, doc: LM.gdoc || (axis === 'kiev' ? 'ring' : 'blitz'), axis })), GO = { min: LM.min ?? 1.05, noise: LM.noise ?? .3, goal: 1, ...(prep.bot || {}) }, VET = ((prep.camp && prep.camp.vet) || []);
    const RX = K.react[AL ? 'P' : 'G'][prep.lv ?? 1];
    const F = { strikes: [], struck: {}, ap: N ? N.air : 3, rc: 0, done: {}, bonus: [], ms: {}, got: {}, q: [], n: { C: 0, S: 0, N: 0, T: 0, W: 0 }, made: 0, gear: M.gear, kat: 3, mood: ['hold', 'counter', 'back'][Math.floor((Z.seed || 1) / 13) % 3], mid: 0, alive: null, rail: 0 };
    let S, at, R, say, rnd;
    const own = r => S.ctl[r] === 'P', G = f => S.u.filter(u => u.side === 'G' && (!f || f(u))), A = f => S.u.filter(u => u.side === 'P' && (!f || f(u))), part = (L, f) => L.filter(f).length / (L.length || 1), avg = (L, f) => L.reduce((s, u) => s + f(u), 0) / (L.length || 1);
    const turn = () => Math.max(1, Math.min(18, S.day + (F.mid ? 0 : 1))), sn = () => season(turn()), cmd = () => Math.max(0, 1 - (turn() - 1 + LM.warn) / 9) * (N ? N.cmd : 1), hop = src => { const d = {}, q = []; for (const s of src) { d[s] = 0; q.push(s); } for (let h = 0; h < q.length; h++) for (const a of R[q[h]].adj) if (d[a] == null) { d[a] = d[q[h]] + 1; if (!R[a].home) q.push(a); } return d; }, D = {}, dist = t => (D[t] ??= hop([t])), way = t => { if (t !== 'C2' && t !== 'C5') return dist(t); const d = { [t]: 0 }, q = [t], no = t === 'C2' ? 'C1' : 'C4'; for (let h = 0; h < q.length; h++) for (const a of R[q[h]].adj) if (d[a] == null && a !== no) { d[a] = d[q[h]] + 1; q.push(a); } d[no] = 9; return d; }, blocked = () => !own('N6') || !own('N7');
    const go = (u, p) => { if (u.path[0] !== p[0]) u.prog = 0; u.path = p.slice(); };
    const X0 = {
      F, axis, AL, N, LM, SN, NAMES, season: () => sn(), turn, blocked, gear: () => F.gear,
      cold: () => { const k = sn(), g = F.gear; return k === 'deep' ? Math.round(20 * (1 - g / 2)) : k === 'frost' ? Math.round(10 * (1 - g)) : 0; },
      bind() { ({ S, at, R, say, rnd } = Z); S.fr = F; S.air = M.air; F.alive = A().map(u => u.id); },
      unit(q) { const o = { auto: q.type !== 'arm' || q.side === 'P' && !AL }; if (q.side === 'P') { const m = (N && N.plan.move[q.id]) || (LM.move || {})[q.id]; if (m) o.at = m;  if (N && q.type === 'arm') { o.atk = q.atk * N.atk; o.org = Math.min(100, N.org); o.mo = Math.max(100, N.org); } if (LM.org && ['N1', 'N2', 'C1', 'C2', 'S1', 'S2'].includes(o.at || q.at)) o.org = Math.min(o.org ?? 100, LM.org); } if (q.side === 'G') { if (M.move[q.id]) o.at = M.move[q.id]; if (VET.includes(q.id)) o.vet = 1; o.ln = (X.ln || {})[q.id] || (o.at || q.at)[0]; } return o; },
      src: ctl => ['C7', 'S7', 'N6', 'N7'].filter(r => ctl[r] === 'P'),
      // 補給距離: 1地域ごとに+1。中継になった鉄道結節では増えない
      eff(side, r, m) { if (side === 'P') return m + .5; const on = R[r].role === 'rel' && this.relay(r); return Math.max(0, m + (on ? 0 : 1) - (on && axis === 'kiev' && r === 'S4' ? Q.kievSup : on && axis === 'lenin' && r === 'N2' ? .5 : 0) + (r === 'C1' && S.day < 3 ? .4 : 0)); },
      relay: r => F.got[r] != null && (M.fast || S.day > F.got[r]),
      supply(u) {
        if (u.side === 'P') { if (u.at === 'N7' && !own('N6')) u.sup = Math.min(u.sup, .4); return; } if (u.cut) return; if (GUD.includes(u.id)) u.sup *= .95; if (F.split >= turn()) u.sup *= .9; if (F.haul >= turn()) u.sup *= .9; if (sn() === 'mud') u.sup *= Q.mudSup; u.sup = Math.min(1, u.sup);
      },
      terr: T => T,
      factors(L, E, to, us, arm, T, add) {
        const t = turn(), k = sn(), l = LANE(to), g = F.gear, s = F.strikes.find(s => s.r === to && s.side === (us ? 'G' : 'P')), sup = avg(L, u => u.sup), dA = part(E, TANK), dI = part(E, u => u.type === 'inf'), hasArt = L.some(u => u.type === 'art'), eArt = E.some(u => u.type === 'art'), side = us ? 'G' : 'P';
        if (s) add(s.k === 'cross' ? '航空支援の渡河' : '航空阻止（防御低下）', s.k === 'cross' ? Q.airCross + (us ? M.airPow : 0) : s.k === 'def' ? Q.airDef + (us ? M.airPow : 0) : 0, false, us ? 'ju87' : 'il2');
        if (sup < .995 && !L.every(u => u.cut)) add(`補給率 ${Math.round(sup * 100)}%`, (sup - 1) * 100); F.bonus.filter(b => b.till >= t && !(b.from > t) && b.r.includes(to)).forEach(b => { if (b.side === side && b.v) add(b.n, b.v); if (b.side !== side && b.def) add(b.n, b.def, true); });
        const kat = t >= F.kat; if (N && us) { if (dA >= 0 && arm) add('対戦車砲と地雷', N.at * arm, true); if (N.plan.regions.includes(to)) add(`方針：${N.plan.n}`, N.plan.v, true); }
        if (us) {
          if (t <= 3) add('奇襲と国境の混乱', [0, 45, 25, 12][t]); add('ソ連軍の指揮の混乱', 18 * cmd()); if (X.front.includes(to)) add(X.fort, X.v); if (M.exp) add('1940年の経験', M.exp); if (VET.length) add('歴戦の師団', 6 * part(L, u => u.vet));
          if (M.doc.close && Z.pocketsIf(to).length) add('輪を閉じる訓練', M.doc.close); if (dA) { if (hasArt) add('88mm砲がKV-1とT-34を止めた', (14 + (F.pak === 'flak' ? 8 : 0)) * dA, false, 'flak88'); else if (arm) add('T-34の傾斜装甲に短砲身が効きにくい', 14 * dA * arm, true, 't34'); }
          if (dI && arm) add('76mm野砲F-22', 5 * dI, true, 'f22'); if (l === 'C' && R[to].adj.filter(own).length <= 2) add('ボックの両翼包囲', 6, false, 'bock'); if (dA) add('クライストの対装甲戦', 8 * part(L, u => KL.includes(u.id)) * dA, false, 'kleist'); if (l === 'S') add('ルントシュテットの用兵', k === 'summer' ? 4 : -5, false, 'rundstedt');
          if (l === 'N' && t <= 9) add('ヴォロシーロフの混乱', 6, false, 'voroshilov'); if (['C4', 'C5', 'C6'].includes(to) && t >= 3) add('ロコソフスキーの遅滞戦', 6, true, 'rokossovsky'); if (to === 'C1' && t <= 2 && L.some(u => u.at === 'C0')) add('ブレスト要塞', 8, true, 'C1');
          if (kat && eArt) add('カチューシャの面制圧', 12, true, 'bm13'); if (to === 'C7') add('トゥーラと首都の防衛線', 15, true, 'C7'); if (to === 'N7' && !own('N6')) add('封鎖で補給が細い', 20); if (l === 'N') add('レープの慎重な攻勢', -3, false, 'leeb');
          if (k === 'mud') add('泥濘', -18); else if (k !== 'summer') add(k === 'deep' ? '厳冬' : '凍結と防寒不足', k === 'deep' ? -20 * (1 - g / 2) : -8 * (1 - g)); if (k === 'deep') add('ソ連軍の冬装備', 10, true);
        } else {
          add('指揮の混乱で反撃がそろわない', -28 * cmd()); const a = part(L, TANK); if (a) { add('無線不足でソ連装甲の連携が崩れた', -12 * a * (t < 12 ? 1 : .4), false, 't34'); const inf = part(E, u => u.type === 'inf'); add('Pak 36はT-34の傾斜装甲を通さない', 12 * a * inf * (F.pak === 'pak' ? .4 : 1), false, 'pak36'); if (eArt) add('88mm砲がT-34を止めた', (14 + (F.pak === 'flak' ? 8 : 0)) * a, true, 'flak88'); if (F.pak === 'pak') add('Pak 38の50mm砲', 6 * a * inf, true, 'pak38'); }
          if (kat && hasArt) add('カチューシャの面制圧', 12, false, 'bm13'); if (l === 'C' && t >= 2 && t < 13) add('ティモシェンコの反撃', 8, false, 'timoshenko'); if (l === 'C' && t >= 13) add('ジューコフの反攻', 8, false, 'zhukov'); if (t >= 13 && ['N5', 'C5', 'C6'].includes(to)) add('コーネフの先鋒', 5, false, 'konev'); if (l === 'N') add('レープの守り', 6, true, 'leeb');
          const e = avg(E, u => u.sup); if (e < .9 && !E.every(u => u.cut)) add(`敵の補給率 ${Math.round(e * 100)}%`, (1 - e) * 50); const c = this.cold(); if (c) add(k === 'deep' ? '厳冬で動けない敵' : '敵の防寒不足', c); if (k === 'deep') add('ソ連軍の冬装備', 10); if (k === 'mud') add('泥濘', -18); if (F.push >= t) add('泥の中で伸びた敵', 10);
        }
      },
      days(u, to, d) {
        const t = turn(), k = sn(), x = u.at[0] !== to[0]; d += Q.legs[u.at < to ? u.at + to : to + u.at] || 0; if (u.side === 'P') { if (t === 1) return 9; if (k === 'mud') d *= 2; return d; }
        if (TANK(u)) { if (t === 1) d *= .7; if (GUD.includes(u.id)) d *= .9; if (HOTH.includes(u.id) && x) d *= .7; if (u.id === 'G01' && t <= 3) d *= .85; if (F.bridge && LANE(to) === 'N') d *= .92; } else if (u.type === 'inf') { d *= (M.doc.foot || 1) * M.foot; if (LANE(to) === 'N') d *= 1.05; }
        if (k === 'mud') d *= 2; return d / Math.max(.4, u.cut ? .4 : u.sup || 1);
      },
      push: () => false, latePct: () => 0, evac() { }, won() { }, loss: u => u.side === 'P' ? (turn() <= 3 ? 1.3 : LANE(u.at) === 'C' && turn() < 13 ? 1.05 : 1) : turn() <= 3 ? .7 : 1, drain: u => u.side === 'P' ? K.pocketDrain + (M.doc.drain || 0) + (F.push >= turn() ? 6 : 0) : K.types[u.type].cutDrain, rec: u => u.side === 'G' ? 1 : .8, safe(u) { if (!AL) return null; const t = LANE(u.at) === 'N' ? 'N6' : LANE(u.at) === 'S' ? 'S7' : 'C7', fr = r => own(r) && !at(r, 'G').length, m = Z.supplyMap('P', null, true); return Z.ids.filter(r => r !== u.at && fr(r) && Z.room(r, 'P') && (u.cut || m.dist[r] != null) && dist(t)[r] <= dist(t)[u.at] && !Z.joiners(r).length).map(r => Z.path(u, r)).filter(p => p && p.length && p.length < 4 && p.every(fr)).sort((a, b) => a.length - b.length)[0] || null; }, escape: () => false,
      back(u) { const t = u.side === 'G' ? null : LANE(u.at) === 'N' ? 'N7' : LANE(u.at) === 'S' ? 'S7' : 'C7'; return t ? (a, b) => dist(t)[a] - dist(t)[b] : (a, b) => EASTD(a) - EASTD(b); },
      strike(r, k, side = AL ? 'P' : 'G') {
        if (S.over || F.struck[side] || !(side === 'G' ? S.air : F.ap)) return false; const E = at(r, side === 'G' ? 'P' : 'G'); if (R[r].home || (k === 'cross' ? !R[r].terrain.includes('river') || S.ctl[r] === side : !E.length)) return false; F.struck[side] = 1; side === 'G' ? S.air-- : F.ap--; F.strikes.push({ r, k, side }); if (k === 'move') { E.forEach(u => (u.air = true)); Z.updateSupply(); } return true;
      },
      dawn() { F.mid = 1; const t = S.day; if (t === Q.mud) { S.air = Math.ceil(S.air / 2); say('泥濘期に入った。移動は半減、ドイツ軍の補給は6割', { k: 'season', s: 'mud' }); } if (t === Q.frost) say('地面が凍り、部隊がまた動けるようになった', { k: 'season', s: 'frost' }); if (t === Q.deep) say('厳冬。ソ連軍が反攻に出る', { k: 'season', s: 'deep' }); },
      auto() { if (AL) this.aiS(u => u.auto && !(u.rest > S.day), true); else { Z.autoG(); if (!(F.rest >= S.day)) this.attack(u => u.auto && u.type !== 'arm', { min: 1.3, noise: 0 }); } this.kf = S.day >= F.kat && S.u.some(u => u.side === 'P' && u.type === 'art'); },
      dusk() {
        const used = this.kf && S.battles.some(b => (b.side === 'P' && b.types.includes('art')) || (b.side === 'G' && at(b.to, 'P').some(u => u.type === 'art'))); if (used) { F.kat = S.day + 3; say('カチューシャの一斉射撃。次は3ターン後', { k: 'news' }); }
        F.mid = 0; F.strikes = []; F.struck = {}; const g = r => S.ctl[r] === 'G';
        for (const r of Z.ids) if (R[r].role === 'rel') { if (g(r)) { if (F.got[r] == null) { F.got[r] = S.day; if (r === 'N2' && S.day <= 3) { F.bridge = 1; say('ダウガヴァ川の橋を無傷で確保。北の装甲が速くなる', { k: 'news' }); } } } else delete F.got[r]; }
        for (const u of G(TANK)) { const w = Math.max(0, .8 - u.sup) * 9 + (season(S.day) === 'mud' ? 2 + (F.push >= S.day && u.path.length ? 3 : 0) : 0); u.hp -= w; if (u.hp <= 5) { u.gone = 1; S.st.lost++; say(`${u.name}が車両を失い、戦えなくなった`, { k: 'lost', r: u.at }); } } S.u = S.u.filter(u => !u.gone);
        const M1 = { C2: ['ミンスク', () => g('C2')], C4: ['スモレンスク', () => g('C4')], N: ['レニングラードの封鎖', () => !own('N6')], S4: ['キーウ', () => g('S4')], C5: ['ヴャジマ', () => g('C5')], C6: ['モジャイスク線の突破', () => g('C6')] }; for (const k in M1) if (F.ms[k] == null && M1[k][1]()) { F.ms[k] = S.day; say(`${M1[k][0]}`, { k: 'mile', id: k }); } if (F.cap == null && g('C7')) { F.cap = S.day; say('モスクワ市街を占領', { k: 'mile', id: 'C7' }); } if (!g('C7')) F.cap = null;
        this.reserve(); if (S.day === 10 || S.day === 12) say(`${Q.mud - 1 - S.day}ターン後に泥濘期が来る`, { k: 'news' }); if (S.day === 16) say('次の次のターンは厳冬。ソ連軍の反攻が近い', { k: 'news' });
        this.judge(); if (S.over) return; this.ask(); if (!S.ask) this.plan();
      },
      // ---- ソ連の予備: 失った師団は2ターン後に、東の後方で新しい部隊になる ----
      rate() { const t = S.day; return (t <= 5 ? 1 : t <= 11 ? 2 : 3) + (t >= 13 ? 1 : 0) - (S.ctl.S6 === 'G' && t % 2 ? 1 : 0); },
      reserve() {
        const now = A().map(u => u.id); F.alive.filter(i => !now.includes(i)).forEach(() => F.q.push(S.day + (LM.delay ?? Q.delay) + (LM.delay === 1 ? 2 : LM.delay === 0 ? 1 : 0))); let n = this.rate() - (S.day <= (LM.slow || 0) ? 1 : 0); if (N) { F.rc += N.works + (F.east && S.day >= 9 ? .5 : 0); if (F.rc >= 1) { F.rc--; n++; } if (F.keep && S.day < 16) n = Math.max(0, n - 1); } const W = { moscow: { C: 1.4, S: 1, N: .8 }, kiev: { C: .95, S: 1.6, N: .8 }, lenin: { C: 1.1, S: 1, N: 1.5 } }[axis], P = { C: ['C7', 'C6'], S: ['S7', 'S6'], N: ['N6', 'N7'] };
        while (n-- > 0 && F.q.length && F.q[0] <= S.day && A().length < Q.cap) {
          const L = Object.keys(P).map(l => { const r = P[l].find(r => own(r) && !at(r, 'G').length && Z.room(r, 'P') && !(r === 'N7' && !own('N6'))); if (!r) return null; const e = Math.max(0, ...Z.ids.filter(x => LANE(x) === l && S.ctl[x] === 'G').map(EASTD)); return { l, r, v: W[l] * (1 + e * .22) * (l === 'C' && S.day >= 9 ? 1.5 : 1) - A(u => LANE(u.at) === l).length * .28 + rnd() * .7 }; }).filter(Boolean).sort((a, b) => b.v - a.v)[0]; if (!L) break; F.q.shift();
          const t = S.day, w = t >= 14 && rnd() < .55, type = w ? 'inf' : F.made % 4 === 2 ? 'arm' : F.made % 7 === 5 ? 'art' : 'inf', key = w ? 'W' : type === 'arm' ? 'T' : L.l, i = F.n[key]++, B = NAMES[key], q = t / 18, name = (type === 'art' ? 'ロケット砲・砲兵 ' : '') + B[i % B.length] + (i >= B.length ? '・新編' : ''); F.made++;
          const u = { id: 'R' + F.made, side: 'P', type, name, at: L.r, atk: Math.round((type === 'arm' ? 62 : type === 'art' ? 66 : 42) + q * 18 + (w ? 12 : 0)), def: Math.round((type === 'art' ? 45 : 52) + q * 16 + (w ? 8 : 0)), speed: type === 'arm' ? 1.4 : type === 'art' ? .8 : 1, hp: Math.round(68 + q * 26), org: Math.round(50 + q * 35), sup: 1, cut: false, path: [], prog: 0, auto: !AL || type !== 'arm', bat: false, air: false, fresh: 1, elite: w || undefined }; S.u.push(u); say(`${name}が${R[L.r].label}に現れた`, { k: 'reserve', r: L.r });
        }
        F.alive = A().map(u => u.id);
      },
      init() { this.plan(); if (AL) this.ask(); }, plan() { if (AL) this.planG(); else { this.aiS(); if (S.day >= 1) Z.react('P', RX); } },
      // ソ連軍を操作するとき: ドイツ軍AIの次の動き。矢印で先に見える
      planG() { this.attack(() => true, sn() === 'mud' ? { ...GO, min: GO.min + .2 } : turn() >= 17 && S.ctl.C6 === 'G' ? { ...GO, min: 1.25 } : GO); this.aiAir('G'); Z.autoG(); if (!(F.rest >= S.day + 1)) this.attack(u => u.type !== 'arm', { min: 1.3, noise: 0 }); Z.react('G', RX); },
      // ---- 出来事と選択 ----
      ask() { const t = S.day + 1; if (AL) { for (const [k, ok] of [['kiev', t === Q.kiev && own('S4')], ['lenin', t === Q.lenin && ['N4', 'N5', 'N6'].some(r => S.ctl[r] === 'G')], ['winter', t === Q.winter], ['mud', t === Q.mud], ['tank', t === 2]]) if (ok && !F.done[k]) { F.done[k] = 1; this.pickG(k, this.aiPick(k)); } const q = [['s_front', t === 2], ['s_works', t === 4], ['s_kiev', t === 6 && own('S4')], ['s_line', t === 12], ['s_east', t === 15]].find(([k, ok]) => ok && !F.done[k]); if (q) { F.done[q[0]] = 1; S.ask = q[0]; } return; } const L = { tank: t === 2, kiev: t === Q.kiev && own('S4'), lenin: t === Q.lenin && ['N4', 'N5', 'N6'].some(r => S.ctl[r] === 'G'), winter: t === Q.winter, mud: t === Q.mud }, q = Object.keys(L).find(k => L[k] && !F.done[k]); if (q) { F.done[q] = 1; S.ask = q; } },
      choose(k) {
        const q = S.ask; if (!q) return false; S.ask = null; S.choices = { ...S.choices, [q]: k }; if (AL) this.pickS(q, k); else this.pickG(q, k); Z.updateSupply(); this.plan(); return true;
      },
      pickG(q, k) {
        const t = S.day + 1, SO = ['S3', 'S4', 'S5', 'S6'], CE = ['C3', 'C4', 'C5', 'C6', 'C7'], b = (side, n, v, r, d, def) => F.bonus.push({ side, n, [def ? 'def' : 'v']: v, r, till: t + d - 1 });
        if (q === 'tank') F.pak = k; else if (q === 'kiev') { if (k === 'south') { b('G', 'キーウへの南下', 18, SO, 5); b('G', '主力を南へ割いた', -10, CE, 5); } else if (k === 'moscow') { b('G', 'モスクワへの直進', 10, CE, 6); b('P', '空いた南の側面', 12, ['C4', 'C5', 'S2', 'S3', 'S4'], 6); } else { b('G', '両面での攻勢', 6, [...SO, ...CE], 4); F.split = t + 3; } }
        else if (q === 'lenin') { if (k === 'storm') { b('G', '市街への強襲', 25, ['N7', 'N6'], 4); G(u => LANE(u.at) === 'N').forEach(u => { u.org = Math.max(20, u.org - 15); u.hp -= 6; }); } else { const T = Z.ids.filter(r => LANE(r) === 'C' && S.ctl[r] === 'G' && Z.room(r, 'G')).sort((a, b) => EASTD(b) - EASTD(a))[0] || 'C0', L = G(u => LANE(u.at) === 'N' && TANK(u) && !u.cut); (k === 'hold' ? L.slice(0, 1) : L.concat(G(u => u.id === 'G08' && LANE(u.at) === 'N' && !u.cut))).forEach(u => { if (Z.room(T, 'G')) { u.at = T; u.path = []; u.prog = 0; u.org = Math.max(30, u.org - 10); } }); if (k === 'thin') b('P', '手薄になった北', 12, ['N3', 'N4', 'N5', 'N6'], 9); } }
        else if (q === 'winter') { if (k === 'gear') { F.gear = Math.min(1, F.gear + .6); F.haul = t + 2; } else b('G', '弾薬と燃料の集中', 8, Z.ids, 2); }
        else if (q === 'mud') { if (k === 'rest') { F.rest = t + 1; G().forEach(u => { u.org = Math.min(u.mo || 100, u.org + 25); u.hp = Math.min(100, u.hp + 6); }); b('G', '攻勢の停止', -15, Z.ids, 2); } else if (k === 'push') { F.push = t + 1; b('G', '泥の中の強行', 12, Z.ids, 2); } else { M.range += 1; M.fast = true; b('G', '改修に人手を回した', -8, Z.ids, 2); } }
      },
      pickS(q, k) {
        const t = S.day + 1, hit = (n, v, r, d) => F.bonus.push({ side: 'P', n, v, r, till: t + d - 1 }), wall = (n, v, r, d) => F.bonus.push({ side: 'P', n, def: v, r, till: t + d - 1 }), BO = ['N1', 'N2', 'C1', 'C2', 'S1', 'S2'], fr = r => own(r) && !at(r, 'G').length;
        const east = (L, m) => L.forEach(u => { const n = R[u.at].adj.filter(r => fr(r) && Z.room(r, 'P') && EASTD(r) > EASTD(u.at)).sort((a, b) => (a[0] === u.at[0] ? 0 : 1) - (b[0] === u.at[0] ? 0 : 1))[0]; if (n) { go(u, [n]); u.rest = S.day + 2; u.org = Math.max(20, u.org - m); } }), fresh = (r, name) => { const p = [r, ...R[r].adj].find(x => fr(x) && Z.room(x, 'P')); if (!p) return; S.u.push({ id: 'E' + ++F.made, side: 'P', type: 'inf', name, at: p, atk: 70, def: 74, speed: 1, hp: 95, org: 90, sup: 1, cut: false, path: [], prog: 0, auto: true, bat: false, air: false, fresh: 1, elite: 1 }); say(`${name}が${R[p].label}に着いた`, { k: 'reserve', r: p }); };
        if (q === 's_front') { if (k === 'back') east(A(u => BO.includes(u.at) && !TANK(u) && !u.cut), 10); else if (k === 'hit') hit('国境での反撃', 15, Z.ids, 2); else wall('持ち場を守る命令', 12, BO, 2); }
        else if (q === 's_works') { if (k === 'east') { F.east = 1; A().forEach(u => (u.org = Math.max(15, u.org - 8))); } else A().forEach(u => (u.org = Math.min(u.mo || 100, u.org + 20))); }
        else if (q === 's_kiev') { if (k === 'leave') east(A(u => ['S3', 'S4'].includes(u.at) && !u.cut), 5); else if (k === 'stay') wall('キーウの守り', 18, ['S3', 'S4'], 4); else hit('南の側面への反撃', 15, ['C3', 'C4', 'C5', 'S3', 'S4', 'S5'], 4); }
        else if (q === 's_line') { if (k === 'keep') { F.keep = 1; F.bonus.push({ side: 'P', n: 'ためた予備の反攻', v: 15, r: Z.ids, from: 16, till: 18 }); } else wall('首都の前の線', 15, ['C5', 'C6', 'C7'], 4); }
        else if (q === 's_east') { if (k === 'mid') { fresh('C7', '東から来た第1師団'); fresh('C7', '東から来た第2師団'); } else { fresh('N6', '東から来た第1師団'); fresh('S7', '東から来た第2師団'); } }
      },
      aiPick: q => ({ s_front: 'back', s_works: 'east', s_kiev: 'stay', s_line: 'send', s_east: 'mid', tank: 'flak', kiev: axis === 'kiev' ? 'south' : 'moscow', lenin: 'hold', winter: 'gear', mud: 'rail' })[q],
      // ---- 攻める側の計画。プレイヤーの歩兵と、検証用の自動操作が使う ----
      goal(u) {
        const g = r => S.ctl[r] === 'G', n = r => at(r, 'P').filter(x => !x.cut).length; if (u.ln !== 'S' && own('C2') && n('C1')) return 'C2'; if (g('C3') && own('C5') && n('C4') > 1 && u.ln === 'C') return 'C5';
        if (u.ln === 'N') return !g('N6') ? 'N6' : 'C7'; if (u.ln === 'S') return own('S4') ? (n('S4') > 1 && g('S3') && own('S5') ? 'S5' : 'S4') : axis === 'kiev' && own('S6') ? 'S6' : 'C7'; return axis === 'kiev' && own('S4') && g('C4') ? 'S5' : 'C7';
      },
      attack(who, o) {
        for (const u of G(who)) if (u.path.length && at(u.path[0], 'P').length) { const f = Z.forecast(Z.joiners(u.path[0]), u.path[0]); if (u.org < 28 || (f && f.ratio < .8)) { u.path = []; u.prog = 0; } }
        const cl = Z.closers(), free = () => G(u => who(u) && !u.path.length && u.org > 42 && !u.cut), C = Z.ids.filter(r => own(r) && R[r].adj.some(a => at(a, 'G').some(who))).map(r => { const c = cl.find(c => c.region === r), e = at(r, 'P'); let v = (c ? Math.min(4, c.n) * 1.2 : 0) + (e.length ? 0 : 1.1) + (e.length && e.every(u => u.cut) ? 1.2 : 0) - (o.goal && !c && e.length > 2 && !e.every(u => u.cut) ? 1.5 : 0) + rnd() * o.noise; if (o.goal) { const L = R[r].adj.flatMap(a => at(a, 'G')).filter(who); v += Math.max(...L.map(u => ((way(this.goal(u))[u.at] ?? EASTD(this.goal(u)) + 1) - way(this.goal(u))[r]) * 1.3)); } return { r, e, v }; }).sort((a, b) => b.v - a.v);
        const HOLD = { C1: 5, C4: 9, S4: 12, C5: 14 }, bag = r => S.day < (HOLD[r] || 0) && at(r, 'P').filter(u => !u.cut).length > 1; for (const c of C) {
          if (c.e.length && bag(c.r) && !cl.some(x => x.region === c.r) && (o.goal ? c.v < 0 : true)) continue;
          let L = free().filter(u => R[u.at].adj.includes(c.r)); if (!L.length) continue; if (!c.e.length) { L = L.filter(u => u.type !== 'art' && (o.goal || at(u.at, 'G').length > 1 || !R[u.at].adj.some(a => at(a, 'P').length))); L.sort((a, b) => TANK(b) - TANK(a) || b.org - a.org); if (o.goal && c.v < .5) continue; L.slice(0, o.goal ? 2 : 1).forEach(u => go(u, this.deep(u, c.r, o))); continue; }
          L.sort((a, b) => Z.power(b, 'atk') - Z.power(a, 'atk')); const T = Z.joiners(c.r).slice(); let f = T.length ? Z.forecast(T, c.r) : null; const use = []; for (const u of L) { if (f && f.ratio >= 1.8) break; use.push(u); f = Z.forecast([...new Set([...T, ...use])], c.r); } if (f && f.ratio >= o.min) use.forEach(u => go(u, this.deep(u, c.r, o)));
        }
        if (o.goal) for (const u of free()) { const g = this.goal(u); if (R[u.at].adj.some(a => at(a, 'P').length) && !(TANK(u) && R[u.at].adj.some(a => S.ctl[a] === 'G' && way(g)[a] < way(g)[u.at]) && !R[u.at].adj.some(a => own(a) && way(g)[a] < way(g)[u.at]))) continue; const t = Z.ids.filter(r => S.ctl[r] === 'G' && r !== u.at && Z.room(r, 'G') && R[r].adj.some(own)).map(r => ({ r, p: Z.path(u, r) })).filter(x => x.p && x.p.length && x.p.every(a => S.ctl[a] === 'G')).map(x => ({ ...x, v: x.p.length * .7 + way(g)[x.r] * 1.2 + at(x.r, 'G').length * .3 })).sort((a, b) => a.v - b.v)[0]; if (t && t.p.length) go(u, t.p); }
      },
      // 装甲は、突破した先の空いた地域まで続けて走る
      deep(u, r, o) { if (!o.goal || !TANK(u) || sn() === 'mud') return [r]; const d = way(this.goal(u)), n = R[r].adj.filter(a => own(a) && a !== u.at && !at(a, 'P').length && d[a] < d[r]).sort((a, b) => d[a] - d[b])[0]; return n ? [r, n] : [r]; },
      aiAir(side) { const n = side === 'G' ? S.air : F.ap; if (!n || rnd() > (side === 'G' ? .6 : S.day >= 12 ? .4 : .15)) return; const foe = side === 'G' ? 'P' : 'G', T = [...new Set(S.u.filter(u => u.side === side && u.path.length && at(u.path[0], foe).length).map(u => u.path[0]))].map(r => ({ r, f: Z.forecast(Z.joiners(r, side), r) })).filter(t => t.f.ratio < 1.7).sort((a, b) => a.f.ratio - b.f.ratio)[0]; if (T) this.strike(T.r, R[T.r].terrain.includes('river') && side === 'G' ? 'cross' : 'def', side) && side === 'P' && say(`Il-2が${R[T.r].label}の独軍を襲う`, { k: 'news' }); },
      // ---- ソ連軍AI ----
      aiS(who = () => true, soft) { // soft: 任せた歩兵は、穴をふさいで守るのが中心。反撃と退却は控えめ
        const t = turn(), fr = r => !at(r, 'G').length, front = r => R[r].adj.some(a => S.ctl[a] === 'G' && !(R[a].home && fr(a))), inc = r => A(u => u.path[u.path.length - 1] === r).length, C = Z.closers(), Zp = (u, p, why) => { go(u, p); u.why = why; }, storm = t >= 17, key = r => ['C7', 'C6', 'N7', 'S4'].includes(r), east = u => LANE(u.at) === 'N' ? 'N6' : LANE(u.at) === 'S' ? 'S7' : 'C7';
        for (const u of A(who)) if (u.path.length && (u.why === 'counter' ? fr(u.path[0]) || u.org < 32 : !fr(u.path[0]))) { u.path = []; u.prog = 0; }
        if (t === 1) return;
        const thr = (F.mood === 'counter' ? 1.0 : F.mood === 'back' ? 1.2 : 1.1) - (storm ? .15 : 0) + LM.thr, T = Z.ids.filter(r => S.ctl[r] === 'G' && at(r, 'G').length && !R[r].home).map(r => { const L = R[r].adj.flatMap(a => at(a, 'P')).filter(u => who(u) && u.org > 42 && !u.path.length && !(!storm && key(u.at) && at(u.at, 'P').length < 2) && !(u.fresh && t < 15 && u.org < 65)); return { r, L, f: L.length ? Z.forecast(L, r) : null }; }).filter(x => x.f && x.f.ratio >= thr).map(x => ({ ...x, v: x.f.ratio + (LANE(x.r) === 'C' && t >= 12 ? .5 : 0) + (at(x.r, 'G').every(TANK) ? .4 : 0) + rnd() * .5 })).sort((a, b) => b.v - a.v); let k = 0; for (const x of T) if (k < (storm ? 5 : t < 5 ? 1 : LM.k || 2) && rnd() < (storm ? 1 : (F.mood === 'counter' ? .85 : .6) * LM.prob * (soft ? K.x.softHit : 1))) { k++; x.L.filter(u => !u.path.length).forEach(u => Zp(u, [x.r], 'counter')); }
        // 空いた地域は取り返す(冬の反攻)
        for (const u of A(u => !u.path.length && who(u))) {
          const n = R[u.at].adj.filter(a => !R[a].home), ex = n.filter(a => own(a) && fr(a) && Z.room(a, 'P')), mine = at(u.at, 'P').reduce((s, x) => s + Z.power(x, 'def'), 0) * Z.defMul(u.at), press = R[u.at].adj.reduce((s, a) => s + at(a, 'G').reduce((q, x) => q + Z.power(x, 'atk'), 0), 0), l = LANE(u.at), e = east(u);
          if (u.cut) { const gap = n.find(a => S.ctl[a] === 'G' && fr(a) && R[a].adj.some(x => own(x) && x !== u.at)); if (gap && u.org > 35 && rnd() < .6) { Zp(u, [gap], 'break'); continue; } const h = n.filter(a => S.ctl[a] === 'G' && !fr(a)).map(a => ({ a, f: Z.forecast([...new Set([...Z.joiners(a, 'P'), ...at(u.at, 'P')])], a) })).filter(x => x.f.ratio > .85)[0]; if (h && rnd() < .5) Zp(u, [h.a], 'counter'); continue; }
          if (storm || t >= 15) { const v = n.filter(a => S.ctl[a] === 'G' && fr(a) && (l === 'C' || rnd() < .4)); if (v.length && at(u.at, 'P').length > 1) { Zp(u, [v[0]], 'push'); continue; } }
          const risk = C.some(c => c.ids.includes(u.id)), calm = { hold: .7, counter: .6, back: 1.4 }[F.mood], p = (t < 4 ? .12 : l === 'S' && t < 10 ? .1 : l === 'C' ? .4 : .3) * calm * LM.bag * (soft ? K.x.softBack : 1);
          if (!key(u.at) && ex.length && ((risk && rnd() < p) || (press > mine * 2.2 && t > 2 && rnd() < p))) { const b = ex.filter(a => dist(e)[a] < dist(e)[u.at]).sort((a, b) => dist(e)[a] - dist(e)[b])[0]; if (b) { Zp(u, [b], 'back'); continue; } }
          if (key(u.at) && at(u.at, 'P').length <= (u.at === 'C7' ? t >= 9 ? 2 : 1 : 1)) continue; if (front(u.at) && at(u.at, 'P').length < 2) continue;
          const want = r => r === 'C6' ? t >= 8 ? 3 : 1 : r === 'C7' ? t >= 10 ? 2 : 0 : r === 'C5' && t >= 6 ? 2 : r === 'S4' ? 2 : 1, c = Z.ids.filter(r => own(r) && r !== u.at && fr(r) && Z.room(r, 'P') && (front(r) || r === 'C6' || r === 'C7') && at(r, 'P').length + inc(r) < want(r)).map(r => ({ r, p: Z.path(u, r) })).filter(x => x.p && x.p.length < 4 && x.p.every(a => fr(a) && own(a))).map(x => ({ ...x, v: x.p.length + (LANE(x.r) === l ? 0 : 1) - (LANE(x.r) === 'C' && t >= 7 ? .8 : 0) })).sort((a, b) => a.v - b.v)[0]; if (c) Zp(u, c.p, 'fill');
        }
        if (F.mid === 0 && t > 2 && !AL) this.aiAir('P');
      },
      points: () => ({ sum: Object.keys(F.ms).length }),
      judge() {
        const g = r => S.ctl[r] === 'G', arm = 6 - G(TANK).length, end = S.day >= K.maxDays || arm >= Q.armLose + 1; if (!end) return; const kiev = g('S4'), block = !own('N6'), dead = arm >= Q.armLose + 1, lost = S.st.lost;
        if (AL) { const hold = [own('S4') && 'キーウ', own('N6') && 'ラドガ南岸'].filter(Boolean); const [grade, r, why] = dead ? ['決定的勝利', 'win', `ドイツの装甲師団を${arm}個失わせ、攻勢を終わらせたから`] : g('C7') ? ['敗北', 'lose', F.ms.C6 != null && F.cap - F.ms.C6 < 2 ? 'モジャイスク線を破られ、そのまま首都へ入られたから' : 'モスクワを守る部隊が足りず、市街を失ったから'] : !g('C4') ? ['決定的勝利', 'win', F.ms.C4 != null ? '冬の反攻で、スモレンスクより西へ押し戻したから' : 'スモレンスクを渡さず、敵を国境の近くで止めたから'] : !g('C6') && hold.length ? ['防衛成功', 'win', `モジャイスク線の前で敵を止め、${hold.join('と')}も保ったから`] : ['引き分け', 'draw', g('C6') ? '首都は守ったが、敵を目の前に残して冬を迎えたから' : '首都は守ったが、キーウとラドガ南岸の両方を失ったから']; S.over = { r, by: 'end', grade, why, arm }; return; }
        const [grade, r, why] = dead ? ['敗北', 'lose', `装甲師団を${arm}個失い、攻める力がなくなったから`] : g('C7') ? ['決定的勝利', 'win', F.gear >= .6 ? '冬装備を間に合わせ、モスクワ市街を保ったから' : '冬が深まる前に、モスクワ市街へ入ったから'] : g('C6') && kiev && block ? ['作戦的勝利', 'win', 'モスクワの目前に立ち、キーウの占領とレニングラードの封鎖も果たしたから'] : g('C4') && lost <= 6 ? ['引き分け', 'draw', !g('C6') ? '補給と季節に足を取られ、モジャイスク線を越えられなかったから' : `モスクワの目前まで来たが、${[!kiev && 'キーウ', !block && 'ラドガ湖の南岸'].filter(Boolean).join('と')}を${(!kiev && F.ms.S4 != null) || (!block && F.ms.N != null) ? '保てなかった' : '取れなかった'}から`] : ['敗北', 'lose', !g('C4') ? F.ms.C4 != null ? '冬の反攻で、スモレンスクより西へ押し戻されたから' : 'スモレンスクに届かないまま、冬を迎えたから' : `師団を${lost}個失い、前線を保つ力がなくなったから`];
        S.over = { r, by: 'end', grade, why, arm };
      }
    };
    return X0;
  }
  const api = { make, mods, suMods, season, SN }; if (typeof module !== 'undefined') module.exports = api; else root.createGame.russia = api;
})(typeof window === 'undefined' ? globalThis : window);
