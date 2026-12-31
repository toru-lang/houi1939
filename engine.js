// 包囲環1939 第6版 — 計算だけを担当。画面にもファイルにも依存しない
(function (root) {
  // 開戦前の3つの決定を、効果の数値に直す。画面の説明も同じ値を使う
  function prepMods(P, c) {
    const M = { armAtk: 1, armOrg: 100, infDef: 1, heal: 1, artAtk: 1, support: 0, range: 0, relief: 1, flow: 1, doc: {}, off: {}, move: {} }; if (!c) return M;
    const A = P.alloc, x = k => c.alloc[k] - P.mid;
    M.armAtk = 1 + A.arm.atk * x('arm'); M.armOrg = 100 + A.arm.org * x('arm'); M.infDef = 1 + A.inf.def * x('inf'); M.heal = 1 + A.inf.heal * x('inf'); M.artAtk = 1 + A.art.atk * x('art'); M.support = A.art.support * x('art'); M.range = A.sup.range * x('sup'); M.relief = 1 - A.sup.relief * x('sup'); M.flow = 1 + A.sup.flow * x('sup');
    M.doc = P.doctrines[c.doc] || {}; M.range += M.doc.range || 0; const X = P.axes[c.axis]; M.move = X.move; X.thick.forEach(d => (M.off[d] = -1)); X.thin.forEach(d => (M.off[d] = .5)); return M;
  }
  // ポーランド側の準備。0点なら効果なし、振った分だけ上乗せ
  function polMods(P, c) {
    const A = P.alloc, a = c.alloc, pl = P.plans[c.plan] || {};
    return { def: 1 + A.def.def * a.def, at: A.at.v * a.at, mobAtk: A.mob.atk * a.mob, speed: A.mob.speed * a.mob, rough: 1 - A.mob.rough * a.mob, range: A.rail.range * a.rail, relief: 1 - A.rail.relief * a.rail, leave: P.leave * (1 - A.rail.leave * a.rail) * (pl.leave || 1), plan: pl, move: (P.deploys[c.deploy] || { move: {} }).move };
  }
  // prep.side === 'P' なら、ポーランド軍を操作するモード
  function createGame(MAP, UNITS, K, seed, prep, CAST) {
    const FX = CAST && CAST.fx, LEAD = {}, SITE = {}; if (CAST) { CAST.people.forEach(p => p.units.forEach(u => (LEAD[u] ??= p.id))); CAST.sites.forEach(x => (SITE[x.id] = x)); } // 指揮官・兵器・施設。渡さなければ第4版と同じ計算
    const FR = K.fr ? createGame.france : K.ru ? createGame.russia : null, ALLY = !!prep && prep.side === 'P', POL = ALLY && !FR, Z = {}, PP = POL ? prep.data : null, N = POL ? polMods(PP, prep) : null; let axis = null;
    if (POL) { const X = prep.german.axes, k = Object.keys(X); axis = prep.axis && X[prep.axis] ? prep.axis : k[Math.floor((seed || 1) / 7) % k.length]; }
    const M = FR ? FR.mods(ALLY ? prep.german : prep.data, ALLY ? { alloc: prep.german.start, doc: 'combined', axis: null } : prep) : POL ? prepMods(prep.german, { alloc: { arm: 2.5, inf: 2.5, art: 2.5, sup: 2.5 }, doc: 'none', axis }) : prepMods(prep && prep.data, prep), noted = {}; // ドイツ軍AIは標準の能力のまま、主攻方向だけを持つ
    // prep がなければ、すべて従来どおり
    Z.M = M; Z.seed = seed; const X = FR ? FR.make(Z, prep, K, MAP) : null; // フランス戦役の規則(france.js)
    const R = {}; MAP.regions.forEach(r => (R[r.id] = r)); const ids = Object.keys(R), byRole = x => ids.filter(i => R[i].role === x);
    const DEP = byRole('dep'), EAST = byRole('src'), CAP = byRole('cap')[0], EXIT = byRole('exit')[0], relay = i => ['rel', 'src', 'cap'].includes(R[i].role);
    const S = { day: 0, seed: seed || 1, ctl: {}, u: [], later: [], battles: [], ev: [], over: null, near: 0, air: K.air, soviet: false, st: { pockets: 0, pocketed: 0, surrendered: 0, killed: 0, lost: 0, escaped: 0, fails: {}, cutDays: 0, attacks: 0 } };
    ids.forEach(i => (S.ctl[i] = R[i].owner));
    UNITS.forEach(q => (q.day ? S.later : S.u).push(Object.assign({ hp: 100, org: 100, sup: 1, cut: false, path: [], prog: 0, auto: q.side === 'P' || q.type !== 'arm', bat: false, air: false }, q, q.side === 'G' ? mod(q) : POL ? { auto: !mobile(q), at: N.move[q.id] || q.at, org: (PP.deploys[prep.deploy] || {}).org || 100, def: q.type === 'inf' ? q.def * N.def : q.def } : {}, X ? X.unit(q) : {})));
    function mobile(u) { return u.type === 'arm' || u.kind === 'cav'; }
    function mod(q) { const o = q.type === 'arm' ? { atk: q.atk * M.armAtk, org: M.armOrg, mo: M.armOrg } : q.type === 'art' ? { atk: q.atk * M.artAtk } : { def: q.def * M.infDef }; if (M.move[q.id]) o.at = M.move[q.id]; return prep ? o : {}; }
    const total = s => UNITS.filter(u => u.side === s && !u.fort).length, tot = { G: total('G'), P: total('P') }, need = Math.ceil(tot.P * K.killShare), great = Math.ceil(tot.P * K.greatShare);
    const LV = !POL && !X && K.lv || null; const rnd = () => { S.seed = (S.seed * 1103515245 + 12345) % 2147483648; return S.seed / 2147483648; };
    const foe = s => s === 'G' ? 'P' : 'G', at = (r, side) => S.u.filter(u => u.at === r && (!side || u.side === side)), say = (t, o) => S.ev.push(Object.assign({ day: S.day, t }, o || {}));
    const tr = r => R[r].terrain.map(k => K.terrain[k]), room = (r, side) => R[r].home || at(r, side).length < K.stack, ok = (r, side) => !(R[r].home && side === 'P');
    const capD = { [CAP]: 0 }; { const q = [CAP]; for (let h = 0; h < q.length; h++) for (const a of R[q[h]].adj) if (capD[a] == null) { capD[a] = capD[q[h]] + 1; q.push(a); } } const dcap = r => capD[r];

    // ---- 補給: 味方地域だけを通る。都市(中継)で距離が縮む。細い経路は減る ----
    function supplyMap(side, ctl, quick) {
      ctl = ctl || S.ctl; const dist = {}, eff = {}, thin = {}, q = [];
      for (const s of side === 'G' ? DEP : X ? X.src(ctl) : [CAP, ...(S.soviet ? [] : EAST), ...(POL ? [EXIT] : [])]) {
        if (ctl[s] !== side) continue;
        if (s === CAP && !R[s].adj.some(a => ctl[a] === side)) continue; // 首都も、四方をふさがれると補給源にならない
        dist[s] = 0; eff[s] = side === 'G' ? M.off[s] || 0 : !X && s === EXIT ? PP.exitSupply : POL && s === CAP ? Math.max(0, PP.capOpen - R[CAP].adj.filter(a => ctl[a] === 'P').length) * PP.capThin : 0; // 首都は、周りを失うほど補給が細る
        q.push(s);
      }
      for (let h = 0; h < q.length; h++) for (const a of R[q[h]].adj) if (ctl[a] === side && dist[a] == null) { dist[a] = dist[q[h]] + 1; q.push(a); }
      if (!quick) for (const r of q) {
        if (!dist[r]) { thin[r] = false; continue; } const pre = R[r].adj.filter(a => dist[a] === dist[r] - 1), risky = a => dist[a] > 0 && R[a].adj.some(x => at(x, foe(side)).length);
        eff[r] = Math.min(...pre.map(a => eff[a])) + 1; if (X && X.eff) eff[r] = X.eff(side, r, eff[r] - 1); else if (relay(r)) eff[r] = Math.min(eff[r], 1); thin[r] = pre.every(a => thin[a]) || (pre.length === 1 && risky(pre[0]));
      }
      return { dist, eff, thin, side };
    }
    function level(m, r) {
      if (m.dist[r] == null) return 0; const t = K.supply.byDistance, g = m.side === 'G', e = Math.min(t.length - 1, Math.max(0, m.eff[r] + (g && LV ? LV.far * Math.max(0, m.dist[r] - 2) : 0) - (g ? M.range : POL ? N.range : 0))), i = Math.floor(e), v = t[i] + ((t[i + 1] ?? t[i]) - t[i]) * (e - i);
      return Math.max(.12, v - (m.thin[r] ? K.supply.thin * (g ? M.relief : POL ? N.relief : 1) : 0)) * tr(r).reduce((x, t) => x * (t.supply || 1), 1);
    }
    function updateSupply() { for (const side of ['G', 'P']) { const m = supplyMap(side); for (const u of S.u) if (u.side === side) { u.sup = Math.max(0, level(m, u.at) - (u.air ? K.airSupply : 0)); u.cut = m.dist[u.at] == null; if (X) X.supply(u); if (FX) { if (LEAD[u.id] === 'rundstedt' && FX.rundIn.includes(u.at)) u.sup = Math.min(1, u.sup * FX.rundSup); if (u.side === 'P' && S.ctl[CAP] === 'G') u.sup *= FX.capLost; } } } }
    const pocketsIf = r => { const m = supplyMap('P', Object.assign({}, S.ctl, { [r]: 'G' }), true); return S.u.filter(u => u.side === 'P' && !u.cut && !u.fort && u.at !== r && m.dist[u.at] == null); };
    // ここを取れば包囲が閉じる地域
    function closers() { const o = []; for (const i of ids) if (S.ctl[i] === 'P' && R[i].adj.some(a => S.ctl[a] === 'G')) { const p = pocketsIf(i); if (p.length) o.push({ region: i, n: p.length, ids: p.map(u => u.id) }); } return o; }

    // ---- 戦闘 ----
    const power = (u, m) => u[m] / 60 * u.hp / 100 * (.35 + .65 * u.org / 100);
    const defMul = r => tr(r).reduce((m, t) => m * (1 + (t.def || 0) / 100) / (1 + (t.cross || 0) / 100), 1), eff = x => x.foe ? 1 / (1 + x.v / 100) : 1 + x.v / 100;
    function forecast(A, to) {
      if (!A.length) return null; const D = at(to, foe(A[0].side)); if (!D.length) return { empty: true, ratio: 99, factors: [], verdict: '無抵抗' };
      const T = X ? X.terr(tr(to), to, A, A[0].side === 'G') : tr(to), rough = T.some(t => t.rough), f = [], a = A.reduce((s, u) => s + power(u, 'atk'), 0), d = D.reduce((s, u) => s + power(u, 'def'), 0), W = K.supply, us = A[0].side === 'G', ease = us ? M.relief : POL ? N.relief : 1, dc = us ? M.doc : {};
      const add = (k, v, foe) => { v = Math.round(v); if (v) f.push(foe ? { k, v, foe } : { k, v }); };
      const arm = A.filter(u => u.type === 'arm').length / A.length; if (arm) add(rough ? '装甲に不向き' : '装甲優位', arm * (rough ? K.armorRough : K.armorOpen));
      for (const t of T) { if (t.def) add(`敵の${t.n}防御`, t.def, true); if (t.cross) add('河川渡河', t.cross); }
      if (R[to].terrain.some(k => ['city', 'metro', 'fort', 'river'].includes(k)) && A.some(u => u.type === 'art')) add('砲兵支援', K.artSupport + (us ? M.support : 0));
      const dv = arm * (dc.atkArm || 0) + (1 - arm) * (dc.atkFoot || 0) + (dc.atkAll || 0); if (dv) { add(dc.n, dv); const x = f[f.length - 1]; if (x && x.k === dc.n) x.doc = true; }
      if (FX) castFactors(A, D, to, T, (k, v, foe, w) => { const n = f.length; add(k, v, foe); if (f.length > n) f[n].cast = w; });
      if (X) X.factors(A, D, to, us, arm, T, (k, v, foe, w) => { const n = f.length; add(k, v, foe); if (f.length > n) f[n].cast = w || true; });
      if (POL) polFactors(A, D, to, us, arm, (k, v, foe) => { add(k, v, foe); const x = f[f.length - 1]; if (x && x.k === k) x.doc = true; });
      const s = A.reduce((q, u) => q + u.sup, 0) / A.length; if (A.every(u => u.cut && !u.port)) add('補給切れ', W.cutMod * ease * (us ? dc.cut || 1 : 1)); else if (s < W.poor) add('補給不足', W.poorMod * ease); else if (s < W.low) add('補給不足', W.lowMod * ease);
      if (D.every(u => u.cut)) add('包囲した敵', X && D.some(u => u.port) ? K.portBonus : K.pocketBonus); else if (D.reduce((q, u) => q + u.sup, 0) / D.length < W.low) add('敵の補給不足', K.enemyLowSupply);
      const ratio = (a / d) * f.reduce((m, x) => m * eff(x), 1); add(a >= d ? '戦力優勢' : '戦力不足', Math.max(-80, Math.min(150, (a / d - 1) * 100)));
      f.sort((x, y) => Math.abs(Math.log(eff(y))) - Math.abs(Math.log(eff(x))));
      return { ratio, factors: f, days: Math.max(1, Math.ceil((Math.max(...D.map(u => u.org)) - K.combat.retreatOrg) / dailyLoss(ratio).d)), verdict: ratio >= 1.4 ? '優勢' : ratio >= 1 ? 'やや優勢' : ratio >= .75 ? '不利' : '無謀' };
    }
    // 指揮官・兵器・施設の効き目。どれも±10%以内で、部隊の割合に応じて効く
    function castFactors(A, D, to, T, add) {
      const g = A[0].side === 'G', part = (L, f) => L.filter(f).length / L.length, by = (L, id) => part(L, u => LEAD[u.id] === id), avg = L => L.reduce((s, u) => s + u.org, 0) / L.length, ways = R[to].adj.filter(a => S.ctl[a] === D[0].side).length, k = R[to].terrain, arm = u => u.type === 'arm', inf = u => u.type === 'inf', has = (...x) => k.some(t => x.includes(t));
      if (g) {
        if (avg(D) < FX.guderianOrg) add('グデーリアンの追撃', FX.guderian * by(A, 'guderian'), false, 'guderian'); if (ways <= 2 && FX.bockIn.includes(to)) add('ボックの挟撃', FX.bock * by(A, 'bock'), false, 'bock');
        if (A.some(u => u.sup < .995)) add('ルントシュテットの補給管理', FX.rundstedt * by(A, 'rundstedt'), false, 'rundstedt'); add('ライヒェナウの攻勢', FX.reichenau * by(A, 'reichenau'), false, 'reichenau');
        if (to !== CAP && has('city', 'fort', 'river')) add('IV号の短砲身75mm', FX.pz4 * part(A, arm), false, 'pz4'); if (to !== CAP && T.some(t => t.rough)) add('Sd.Kfz.251の随伴歩兵', FX.sdkfz * part(A, u => u.id === 'DE03'), false, 'sdkfz');
        if (has('city', 'metro')) add('ルンメルの都市防御', FX.rommel * by(D, 'rommel'), true, 'rommel'); if (ways <= 2 && FX.bortIn.includes(to)) add('回廊の分断', FX.bortnowski * by(D, 'bortnowski'), true, 'bortnowski'); if (D.every(u => u.cut)) add('クレーベルクの粘り', FX.kleeberg * by(D, 'kleeberg'), true, 'kleeberg'); if (S.day <= FX.smiglyDays) add('初動の硬直', FX.smigly, true, 'smigly');
        const t = part(D, arm), a = part(A, arm); if (a) add('7TPの37mm砲がII号に有効', FX.tpDef * t * a, true, 'tp7'); if (a === 1) add('37mmボフォース対戦車砲', FX.bofors * part(D, inf), true, 'bofors'); if (!a) add('75mm wz.1897野砲', FX.fa75 * part(D, inf), true, 'fa75'); if (has('forest', 'river', 'city', 'marsh')) add('騎兵の下馬戦闘', FX.cav * part(D, u => u.kind === 'cav'), true, 'cav');
      } else {
        add('クトシェバの反攻', FX.kutrzeba * by(A, 'kutrzeba'), false, 'kutrzeba'); add('100mm榴弾砲の支援', FX.fa100 * part(A, u => inf(u) && u.kind !== 'cav'), false, 'fa100'); add('7TPの37mm砲がII号に有効', FX.tpAtk * part(A, arm) * part(D, arm), false, 'tp7');
        if (avg(D) < FX.blaskOrg) add('ブラスコヴィッツの立て直し', FX.blaskowitz * by(D, 'blaskowitz'), true, 'blaskowitz'); const a = part(A, arm); add('3.7cm Pak 36', FX.pak * a * part(D, inf), true, 'mgpak'); if (!a) add('MG34の弾幕', FX.mg34 * part(D, inf), true, 'mgpak');
      }
      if (FX.siteDef[to]) add(SITE[to].n, FX.siteDef[to], true, to); if (has('river')) add('トルン橋梁', FX.bridge * part(A, u => u.at === 'R03'), false, 'R03');
    }
    const castRec = u => !FX ? 1 : (FX.siteRec[u.at] || 1) * (u.side === 'G' && FX.siteRecG[u.at] || 1) * (LEAD[u.id] === 'blaskowitz' && u.org < FX.blaskOrg ? FX.blaskRec : 1), castDrain = u => !FX ? 1 : (LEAD[u.id] === 'kleeberg' ? FX.kleeDrain : 1) * (u.at === 'R01' ? FX.helDrain : 1), late = () => FX && S.day >= FX.smiglyLate ? FX.smiglyLeave : 1;
    // ポーランド軍の準備と決定が、戦闘予測に載る分
    function polFactors(A, D, to, german, arm, add) {
      const pl = N.plan, c = PP.choices[S.choice] || {}, dp = PP.deploys[prep.deploy] || {};
      if (german) { add('対戦車砲', N.at * arm, true); add(pl.n, pl.regions && pl.regions.includes(to) ? pl.v : to === CAP ? 0 : pl.other || 0, true); if (dp.regions && dp.regions.includes(to)) add(dp.fort, dp.v, true); if (to === CAP && c.cap) add(c.n, c.cap, true); if (c.regions && c.regions.includes(to)) add(c.n, c.v, true); }
      else { add('機動予備', N.mobAtk * A.filter(mobile).length / A.length); add('対戦車砲', N.at * D.filter(u => u.type === 'arm').length / D.length); add(pl.n, pl.atk || 0); }
    }
    function dailyLoss(r) { const c = K.combat; return { d: Math.min(70, c.defLoss * Math.pow(r, c.pow)), a: Math.min(60, c.attLoss * Math.pow(1 / r, c.pow)) }; }

    // ---- 移動と命令 ----
    const exitD = { [EXIT]: 0 }; { const q = [EXIT]; for (let h = 0; h < q.length; h++) for (const a of R[q[h]].adj) if (exitD[a] == null && !R[a].home) { exitD[a] = exitD[q[h]] + 1; q.push(a); } }
    const days = (u, to) => X ? X.days(u, to, baseDays(u, to)) : POL && u.side === 'P' ? polDays(u, to) : baseDays(u, to);
    function polDays(u, to) { const m = mobile(u), d = tr(to).reduce((d, t) => d + (t.days || 0) + (u.type === 'arm' ? (t.armDays || 0) * N.rough : u.kind === 'alp' ? 0 : t.footDays || 0), 1 / (u.speed + (m ? N.speed : 0))); return S.choice === 'south' && exitD[to] < exitD[u.at] ? d * PP.choices.south.speed : d; }
    const baseDays = (u, to) => { const d = groundDays(u, to); return u.rush ? Math.max(.5, d - .5) : d; }, groundDays = (u, to) => tr(to).reduce((d, t) => d + (t.days || 0) + (u.type === 'arm' ? (t.armDays || 0) * (u.side === 'G' ? M.doc.rough || 1 : 1) : u.kind === 'alp' ? 0 : t.footDays || 0), 1 / u.speed + (u.type === 'arm' && u.side === 'G' ? M.doc.armDays || 0 : 0));
    function path(u, to) {
      const D = { [u.at]: 0 }, prev = {}, done = {}; for (; ;) { let b = null; for (const k in D) if (!done[k] && (b === null || D[k] < D[b])) b = k; if (b === null) return null; if (b === to) break; done[b] = 1; for (const a of R[b].adj) { if (!ok(a, u.side)) continue; const c = D[b] + days(u, a) + (at(a, foe(u.side)).length ? 3 : 0) + (S.ctl[a] !== u.side ? .1 : 0) + (a !== to && !room(a, u.side) ? .3 : 0); if (D[a] == null || c < D[a]) { D[a] = c; prev[a] = b; } } }
      const p = []; for (let x = to; x !== u.at; x = prev[x]) p.unshift(x); return p;
    }
    function order(id, to, manual) { const u = S.u.find(x => x.id === id); if (!u) return false; if (to === u.at) { u.path = []; u.prog = 0; return true; } const p = path(u, to); if (!p) return false; if (u.path[0] !== p[0]) u.prog = 0; u.path = p; if (manual) { u.tmp = !(u.side === 'P' ? mobile(u) : u.type === 'arm') && (u.auto || u.tmp); if (POL) u.rest = S.day + 4; u.auto = false; } return true; }
    function arrive(u, p) { const c = Object.assign({}, S.ctl); p.forEach(x => (c[x] = u.side)); return level(supplyMap(u.side, c), p[p.length - 1] || u.at); }
    const joiners = (to, side = 'G') => S.u.filter(u => u.side === side && u.path[0] === to), assault = (to, side = 'G') => R[to].adj.flatMap(a => at(a, side)).filter(u => u.org > 40 && !u.cut && !u.fort);
    function airStrike(id) { const u = S.u.find(x => x.id === id && x.side === 'P'); if (!u || !S.air || u.air || S.over) return false; S.air--; u.air = true; updateSupply(); return true; }

    // ---- 自動行動: ドイツ側の歩兵・砲兵 ----
    function autoG() {
      const going = (r, u) => S.u.some(x => x.side === 'G' && x !== u && x.path[x.path.length - 1] === r);
      const go = u => { let b = null; for (const r of ids) if (S.ctl[r] === 'G' && r !== u.at && R[r].adj.some(a => S.ctl[a] === 'P') && room(r, 'G') && !going(r, u)) { const p = path(u, r); if (!p) continue; const c = p.length + at(r, 'G').length * 1.5 - (R[r].adj.some(a => at(a, 'P').length) ? .8 : 0); if (!b || c < b.c) b = { c, p }; } if (b) u.path = b.p; };
      for (const u of S.u) if (u.side === 'G' && u.auto && !u.path.length && u.org > 35) {
        const n = R[u.at].adj, near = n.some(a => at(a, 'P').length);
        if (u.type === 'art') { const h = n.find(a => at(a, 'P').length && S.u.some(x => x.side === 'G' && x.path[0] === a)); if (h) u.path = [h]; else if (!near) go(u); continue; }
        const pocket = n.find(a => { const e = at(a, 'P'); return e.length && e.every(x => x.cut) && forecast([...joiners(a), u], a).ratio >= K.ai.infPocketAttack; }); if (pocket) { u.path = [pocket]; continue; }
        const free = n.filter(a => S.ctl[a] === 'P' && !at(a, 'P').length && !S.u.some(x => x.side === 'G' && x !== u && x.path[0] === a)); if (free.length && (!near || at(u.at, 'G').length > 1 || rnd() < .6)) { free.sort((a, b) => dcap(a) - dcap(b)); u.path = [free[0]]; continue; }
        if (!near && !n.some(a => S.ctl[a] === 'P')) go(u);
      }
    }

    // ---- どの戦域の敵も使う反応: 囲まれた部隊は内と外から破り、取れば相手の補給が切れる所と、補給の細い所を突く。能力の補正はしない ----
    // o: min 突破に要る見込み / p 試す確率 / flank 側面を突く数 / fmin 側面に要る見込み / fp 側面を試す確率 / skip 動かさない部隊
    function react(side, o) {
      if (!o) return;
      const foe = side === 'G' ? 'P' : 'G', own = r => S.ctl[r] === side, D = supplyMap(side).dist, used = new Set(), ok = (u, m) => !u.fort && !u.path.length && u.org > m && !used.has(u.id) && !(u.stuck > S.day) && !(u.rest > S.day) && !u.out && !u.esc && !u.late && !(o.skip && o.skip(u));
      const keep = u => { const L = at(u.at, side).filter(x => !x.fort && !x.path.length && !used.has(x.id)); return L.length > 1 || u.at !== CAP && !R[u.at].adj.some(a => at(a, foe).length > 1); }, near = (r, cut, m) => R[r].adj.flatMap(a => at(a, side)).filter(u => u.cut === cut && ok(u, m));
      const send = (L, r, why) => { for (const u of L) { u.path = [r]; u.prog = 0; u.why = why; used.add(u.id); } }, T = [];
      for (const r of ids) if (S.ctl[r] === foe && !R[r].home) {
        const inn = near(r, true, 15); if (!inn.length) continue; const link = R[r].adj.some(a => own(a) && D[a] != null), out = link ? near(r, false, 42).filter(keep).slice(0, 3) : [], empty = !at(r, foe).length, f = empty ? null : forecast([...inn, ...out], r), v = empty ? 3 : f.ratio, weak = inn.reduce((q, u) => q + u.org, 0) / inn.length < 60;
        if (v >= o.min - (weak ? .15 : 0)) T.push({ r, inn, out, v: v + (link ? 1.2 : 0), empty });
      }
      for (const t of T.sort((a, b) => b.v - a.v)) { const L = t.inn.filter(u => !used.has(u.id)), M = t.out.filter(u => !used.has(u.id)); if (!L.length || rnd() > o.p) continue; if (L.length < t.inn.length && !t.empty && forecast([...L, ...M], t.r).ratio < o.min - .15) continue; send([...L, ...(t.empty ? M.slice(0, 1) : M)], t.r, t.empty ? 'break' : 'counter'); }
      if (!o.flank || S.day < 1) return; const C = [];
      for (const r of ids) if (S.ctl[r] === foe && !R[r].home) {
        const A = near(r, false, 45).filter(keep); if (!A.length) continue; const E = at(r, foe), m = supplyMap(foe, Object.assign({}, S.ctl, { [r]: side }), true), k = S.u.filter(u => u.side === foe && !u.fort && !u.cut && u.at !== r && m.dist[u.at] == null).length, thin = E.length && E.every(u => u.sup < K.supply.low); if (!k && !thin) continue;
        const L = A.slice(0, 4), f = E.length ? forecast(L, r) : null; if (f && f.ratio < o.fmin + (k ? 0 : .1)) continue; C.push({ r, L: f ? L : L.slice(0, 1), v: k + (f ? f.ratio : 1.5), k });
      }
      let n = 0; for (const c of C.sort((a, b) => b.v - a.v)) { if (n >= o.flank) break; const L = c.L.filter(u => !used.has(u.id) && !u.path.length); if (L.length < c.L.length || rnd() > o.fp) continue; send(L, c.r, at(c.r, foe).length ? 'counter' : 'raid'); n++; }
    }

    // ---- 難易度「ふつう」以上の敵: 補給線を断つ・輪を内と外から破る・側面を晒した部隊を集まって叩く。能力の補正はしない ----
    function bold(plan, free) {
      const ready = (u, o) => u.side === 'P' && !u.air && !u.fort && u.org > o && !(u.at === CAP && at(CAP, 'P').length < 2), busy = new Set(), post = u => u.cut || dcap(u.at) > LV.guard || at(u.at, 'P').filter(x => !busy.has(x.id) && !x.path.length).length > 1 || !R[u.at].adj.some(a => at(a, 'G').length); let n = 0; // post: 首都の周りで1個だけの守りは、持ち場を離れない
      // 1. 空いた後方へ入り、伸びきった部隊の補給を断つ
      const T = ids.filter(r => S.ctl[r] === 'G' && free(r) && !R[r].home).map(r => { const m = supplyMap('G', Object.assign({}, S.ctl, { [r]: 'P' }), true); return { r, k: S.u.filter(u => u.side === 'G' && !u.cut && m.dist[u.at] == null).length }; }).filter(t => t.k).sort((a, b) => b.k - a.k);
      for (const t of T) { if (n >= LV.max) break; const u = R[t.r].adj.flatMap(a => at(a, 'P')).filter(u => ready(u, 40) && !u.cut && !busy.has(u.id) && post(u)).sort((a, b) => days(a, t.r) - days(b, t.r))[0]; if (u && rnd() < LV.raid) { plan(u, [t.r], 'raid'); busy.add(u.id); n++; } }
      // 2. 包囲された部隊と外の部隊が、同じ場所を内外から攻める
      const hits = [], add = (r, A, min, v, why) => { if (A.length) { const f = forecast(A, r); if (!f.empty && f.ratio >= min) hits.push({ r, A, why, v: v + f.ratio }); } };
      for (const r of ids) if (at(r, 'G').length && !R[r].home) {
        const near = R[r].adj.flatMap(a => at(a, 'P')), inn = near.filter(u => u.cut && ready(u, 25)), out = near.filter(u => !u.cut && ready(u, 45) && post(u)).slice(0, 3);
        if (inn.length && out.length) add(r, [...out, ...inn], LV.relief, 1.5, 'relief'); else if (inn.length > 1 || inn.length && !K.goal) add(r, inn, K.goal ? LV.relief + .15 : LV.relief - .3, 1, 'relief'); // シナリオでは、外に味方がいなくても弱い所へ自力で出ようとする
        // 3. 味方と離れて突出した部隊へ、集まって反撃する
        const g = at(r, 'G'), side = R[r].adj.filter(a => S.ctl[a] === 'G').length / R[r].adj.length; if (S.day >= 2 && out.length > 1 && (side <= .5 || g.some(u => u.sup < K.supply.low))) add(r, out, LV.counter, g.every(u => u.type === 'arm') ? .5 : 0, 'counter');
      }
      for (const h of hits.sort((a, b) => b.v - a.v)) { if (n >= LV.max) break; const A = h.A.filter(u => !busy.has(u.id)); if (A.length < h.A.length) continue; if (rnd() > LV.act) continue; A.forEach(u => { plan(u, [h.r], h.why); busy.add(u.id); }); n++; }
    }

    // ---- ポーランド軍AI: 翌日の行動を前日に決める(矢印で見える)。川と街で守り、囲まれそうなら下がる ----
    function aiP() {
      const free = r => !at(r, 'G').length, incoming = r => S.u.filter(u => u.side === 'P' && u.path[u.path.length - 1] === r).length, front = r => R[r].adj.some(a => S.ctl[a] === 'G' && !(R[a].home && free(a))), strong = r => defMul(r) >= 1.24;
      const gp = r => R[r].adj.reduce((s, a) => s + at(a, 'G').reduce((q, u) => q + power(u, 'atk'), 0), 0), sm = supplyMap('P'); let memo = null;
      const plan = (u, p, why) => { if (u.path[0] !== p[0]) u.prog = 0; u.path = p; u.why = why; };
      for (const u of S.u) if (u.side === 'P' && u.path.length && (u.why === 'counter' || u.why === 'relief' ? free(u.path[0]) || u.org <= (u.why === 'relief' ? 20 : 35) : !free(u.path[0]))) { u.path = []; u.prog = 0; }
      if (LV) bold(plan, free);
      for (const r of ids) { // 孤立した装甲への反撃
        const g = at(r, 'G'); if (!g.length || R[r].home || S.day < 2 || g.some(u => u.type !== 'arm') || (!g.every(u => u.sup < K.supply.low) && R[r].adj.filter(a => S.ctl[a] === 'G').length > 1)) continue;
        const A = R[r].adj.flatMap(a => at(a, 'P')).filter(u => u.org > 50 && !u.air && !(u.at === CAP && at(CAP, 'P').length < 2)).slice(0, 3), f = forecast(A, r); if (f && f.ratio >= K.ai.counter) A.forEach(u => plan(u, [r], 'counter'));
      }
      for (const u of S.u) if (u.side === 'P' && !u.path.length) {
        const n = R[u.at].adj.filter(a => !R[a].home), exits = n.filter(a => S.ctl[a] === 'P' && free(a) && room(a, 'P'));
        if (u.at === EXIT && S.soviet) continue;
        if ((S.soviet && (u.cut || dcap(u.at) > 2)) || S.ctl[CAP] === 'G') { const p = path(u, EXIT); if (p && p.every(free)) { plan(u, p, 'exit'); continue; } } // 首都と切れた後は国外脱出を狙う
        if (u.trait === 'bzura' && S.day >= K.ai.bzuraDay && !u.cut && u.org > 45) { // ポズナン軍: ブズラ川から敵の側面を突く
          const T = K.ai.bzuraTargets.filter(r => !free(r) && n.includes(r)).map(r => ({ r, f: forecast(S.u.filter(x => x.side === 'P' && x.trait === 'bzura' && x.org > 45 && R[x.at].adj.includes(r)), r) })).filter(t => t.f.ratio >= K.ai.bzura).sort((a, b) => b.f.ratio - a.f.ratio)[0];
          if (T) { plan(u, [T.r], 'counter'); continue; } if (u.at === 'R04' && free('R05') && room('R05', 'P')) { plan(u, ['R05'], 'back'); continue; } if (u.at === 'R05' && rnd() < .7) continue;
        }
        if (u.cut) { const gap = n.find(a => S.ctl[a] === 'G' && free(a) && R[a].adj.some(x => sm.dist[x] != null)); if (gap && u.org > 40 && rnd() < .35) plan(u, [gap], 'break'); continue; } // 空いた継ぎ目から脱出を試みる
        if (u.at === CAP) continue;
        const mine = at(u.at, 'P').reduce((s, x) => s + power(x, 'def'), 0) * defMul(u.at), val = a => dcap(a) - (strong(a) ? .5 : 0) + at(a, 'P').length * .3, back = exits.filter(a => dcap(a) < dcap(u.at)).sort((a, b) => val(a) - val(b));
        const closing = n.filter(a => S.ctl[a] === 'G').length >= 1 && exits.length <= 2 && (memo ??= closers()).some(c => c.ids.includes(u.id));
        if (back.length && ((closing && rnd() < K.ai.react / late()) || (gp(u.at) > mine * 2.1 && S.day > 2 && rnd() < K.ai.react * .5 / late()))) { plan(u, [back[0]], 'back'); continue; }
        if (!front(u.at)) { // 後方の部隊は、手薄な川と街の守りへ
          const c = ids.filter(r => S.ctl[r] === 'P' && r !== u.at && (front(r) || r === CAP) && free(r) && at(r, 'P').length + incoming(r) < (r === CAP ? 3 : 1)).map(r => ({ r, p: path(u, r) })).filter(x => x.p && x.p.length < 4 && x.p.every(free)).map(x => ({ ...x, v: x.p.length + dcap(x.r) * .8 - (strong(x.r) ? 1.2 : 0) })).sort((a, b) => a.v - b.v)[0]; if (c) plan(u, c.p, 'fill');
        }
      }
    }

    // ==== ここから、ポーランド軍を操作するモードだけの処理 ====
    // ドイツ軍AI: 主攻方向に装甲を集め、包囲を閉じようとする。前日の計画が矢印で見える。能力の補正はない
    function aiG() {
      const Q = PP.ai, X = prep.german.axes[axis], cl = closers(), val = a => { const c = cl.find(c => c.region === a); return (c ? Math.min(3, c.n) * Q.close : 0) + (X.front.includes(a) ? Q.focus : 0) - dcap(a) * Q.warsaw + (S.soviet && exitD[a] < 2 ? 1 : 0); };
      for (const u of S.u) if (u.side === 'G' && u.path.length) { const e = at(u.path[0], 'P'); if (u.org < 30 || (e.length && forecast(joiners(u.path[0]), u.path[0]).ratio < Q.siege - .15)) { u.path = []; u.prog = 0; } }
      // 装甲・歩兵・砲兵をそろえて、一番値打ちのある敵を攻める(1日に攻める場所の数は限る)
      ids.filter(r => at(r, 'P').length).map(r => ({ r, A: assault(r).filter(u => !u.path.length && u.org > 45) })).filter(t => t.A.length > 1).map(t => ({ ...t, f: forecast([...new Set([...joiners(t.r), ...t.A])], t.r), v: val(t.r) + (t.r === CAP ? Q.capital : 0) + (at(t.r, 'P').every(u => u.cut) ? 1.5 : 0) })).filter(t => t.f.ratio >= (dcap(t.r) <= 1 && S.day >= Q.siegeDay ? Q.siege : Q.joint)).sort((a, b) => b.v + Math.min(2, b.f.ratio) - a.v - Math.min(2, a.f.ratio)).slice(0, Q.joints).forEach(t => t.A.forEach(u => { if (!u.path.length) { u.path = [t.r]; u.prog = 0; } }));
      const idle = [...new Set(S.u.filter(u => u.side === 'G' && u.type === 'arm' && !u.path.length && u.org > 45).map(u => u.at))];
      for (const r of idle) {
        const A = at(r, 'G').filter(u => u.type === 'arm' && !u.path.length && u.org > 45); if (A.reduce((s, u) => s + u.sup, 0) / A.length < K.supply.poor && rnd() < Q.slow) continue; // 補給が細ると止まりがち
        const o = R[r].adj.filter(a => S.ctl[a] === 'P').map(a => ({ a, f: forecast([...new Set([...joiners(a), ...A])], a) })).filter(x => x.f.ratio >= Q.ratio).map(x => ({ ...x, v: val(x.a) + (x.f.empty ? 1.5 : Math.min(1.5, x.f.ratio - 1)) + rnd() * Q.noise })).sort((x, y) => y.v - x.v)[0];
        if (o) { A.forEach(u => { u.path = [o.a]; u.prog = 0; }); continue; }
        if (R[r].adj.some(a => S.ctl[a] === 'P')) continue;
        const t = ids.filter(q => S.ctl[q] === 'G' && q !== r && room(q, 'G') && R[q].adj.some(a => S.ctl[a] === 'P')).map(q => ({ p: path(A[0], q), q })).filter(x => x.p).sort((x, y) => x.p.length + dcap(x.q) - y.p.length - dcap(y.q))[0]; if (t) A.forEach(u => { u.path = t.p.slice(); u.prog = 0; });
      }
      ids.filter(r => at(r, 'P').length).map(r => ({ r, A: assault(r).filter(u => u.type !== 'arm' && !u.path.length) })).filter(t => t.A.length).map(t => ({ ...t, f: forecast([...new Set([...joiners(t.r), ...t.A])], t.r), v: val(t.r) })).filter(t => t.f.ratio >= Q.inf).sort((a, b) => b.v + b.f.ratio - a.v - a.f.ratio).slice(0, Q.attacks).forEach(t => t.A.forEach(u => { u.path = [t.r]; u.prog = 0; }));
      if (S.air && S.day >= 2 && rnd() < Q.air) { const near = cl.filter(c => S.u.some(u => u.side === 'G' && u.path[0] === c.region)), t = S.u.find(u => u.side === 'P' && !u.cut && near.some(c => c.ids.includes(u.id))); if (t) { airStrike(t.id); say(`航空阻止：${t.name}の移動と補給が妨害された`, { k: 'air' }); } }
    }
    // ポーランド軍の歩兵: 前線を保ち、空いた前線を埋める。退却と反撃はプレイヤーが決める
    function autoP() {
      const free = r => !at(r, 'G').length, front = r => R[r].adj.some(a => S.ctl[a] === 'G' && !(R[a].home && free(a))), risk = cutIf(), going = r => S.u.filter(u => u.side === 'P' && u.path[u.path.length - 1] === r).length;
      for (const u of S.u) if (u.side === 'P' && u.auto && !u.path.length && !u.cut && u.org > 35 && !(u.rest > S.day)) {
        if (u.at === CAP || u.at === EXIT) continue;
        if (S.choice === 'south') { const p = path(u, EXIT); if (p && p.every(free)) u.path = p; continue; }
        if (front(u.at)) continue; const c = ids.filter(r => S.ctl[r] === 'P' && r !== u.at && (front(r) || r === CAP) && free(r) && !risk[r] && at(r, 'P').length + going(r) < 1).map(r => ({ p: path(u, r), r })).filter(x => x.p && x.p.length < 4 && x.p.every(free)).sort((a, b) => a.p.length + dcap(a.r) * .8 - b.p.length - dcap(b.r) * .8)[0]; if (c) u.path = c.p;
      }
    }
    // 敵がすぐ取れる地域のうち、取られると補給が切れる範囲。r → 原因の地域
    function cutIf(cl = closers()) { const o = {}; for (const c of cl) if (at(c.region, 'P').length === 0 ? R[c.region].adj.some(a => at(a, 'G').length) : joiners(c.region).length) { const m = supplyMap('P', Object.assign({}, S.ctl, { [c.region]: 'G' }), true); ids.forEach(r => { if (S.ctl[r] === 'P' && r !== c.region && m.dist[r] == null) (o[r] ??= []).push(c.region); }); } return o; }
    // 危ない部隊と理由、退却先
    function dangers() {
      if (!ALLY) return []; const risk = cutIf(), sm = supplyMap('P', null, true), free = r => S.ctl[r] === 'P' && !at(r, 'G').length, o = [];
      for (const u of S.u) if (u.side === 'P' && !u.cut && !u.fort) {
        const A = joiners(u.at), f = A.length ? forecast(A, u.at) : null, by = risk[u.at], hot = by && by.find(r => joiners(r).length), ex = R[u.at].adj.filter(a => free(a) && sm.dist[a] != null), touch = R[u.at].adj.some(a => at(a, 'G').length); let v = 0, why = '';
        if (hot) { v = 4; why = `${R[hot].label}へ敵が進撃中。取られると補給路が切れる`; } else if (f && f.ratio >= 1.3) { v = 3; why = `${A[0].name}${A.length > 1 ? `など${A.length}個師団` : ''}が攻撃中。約${f.days}日で崩れる`; } else if (by) { v = 2; why = `${R[by[0]].label}を取られると補給路が切れる`; } else if (touch && ex.length === 1 && u.at !== CAP) { v = 1; why = `退路が${R[ex[0]].label}の1本しかない`; }
        if (v) o.push({ id: u.id, v, why, route: safeRoute(u, risk) });
      }
      return o.sort((a, b) => b.v - a.v);
    }
    function safeRoute(u, risk = cutIf()) {
      if (X) return X.safe(u);
      const free = r => S.ctl[r] === 'P' && !at(r, 'G').length, go = r => { const p = path(u, r); return p && p.length && p.every(free) ? p : null; }; if (S.soviet && S.choice !== 'warsaw' && S.choice && exitD[u.at] <= 4) { const p = go(EXIT); if (p) return p; } if (u.at === CAP) return null;
      const b = ids.filter(r => r !== u.at && free(r) && room(r, 'P') && !joiners(r).length).map(r => ({ r, p: go(r) })).filter(x => x.p && x.p.length < 4).map(x => ({ ...x, v: x.p.reduce((d, a) => d + days(u, a), 0) + (risk[x.r] ? 4 : 0) + dcap(x.r) * .6 - (defMul(x.r) >= 1.24 ? .6 : 0) + at(x.r, 'P').length * .4 + (R[x.r].adj.some(a => at(a, 'G').length) ? .6 : 0) })).sort((a, b) => a.v - b.v)[0]; return b ? b.p : null;
    }
    // 突出した装甲の側面。1試合の通知回数に上限がある
    function flank() {
      for (const r of ids) { const g = at(r, 'G'); if (!g.length || R[r].home || g.some(u => u.type !== 'arm') || (g.every(u => u.sup >= K.supply.low) && R[r].adj.filter(a => S.ctl[a] === 'G').length > 2)) continue; const A = assault(r, 'P').filter(u => mobile(u) || u.trait === 'bzura'); if (!A.length) continue; const all = assault(r, 'P'), f = forecast(all, r); if (f.ratio >= 1) return { r, name: g[0].name, f, n: all.length }; } return null;
    }
    function polDrain(u) { const c = PP.choices[S.choice] || {}, d = K.pocketDrain + (N.plan.drain || 0) + (c.abandon && u.at !== CAP ? c.abandon : 0); return u.at === EXIT ? PP.bridgeDrain : c.regions && c.regions.includes(u.at) ? d * c.drain : d; }
    function escapeFrom() { return K.sovietDay + 1 + ((PP.choices[S.choice] || {}).delay || 0); }
    function escape(id) { if (X) return X.escape(id); const u = S.u.find(x => x.id === id); if (!POL || !S.soviet || !u || u.at !== EXIT) return false; u.esc = !u.esc; u.path = []; return true; }
    function leaveCountry() { if (!S.soviet || S.day < escapeFrom()) return; const c = PP.choices[S.choice] || {}; for (const u of S.u.filter(u => u.esc && u.at === EXIT && !u.bat).slice(0, c.perDay || PP.escapePerDay)) { u.gone = 1; S.st.escaped++; say(`${u.name}がルーマニアへ脱出`, { k: 'escape' }); } S.u = S.u.filter(u => !u.gone); }
    function choose(k) { if (X) return X.choose(k); if (!S.ask || !PP.choices[k]) return false; S.choice = k; S.ask = null; if (k === 'south') for (const u of S.u) if (u.side === 'P' && u.auto) u.path = []; return true; }
    const alive = () => S.u.filter(u => u.side === 'P').length + S.st.escaped, dead = () => tot.P - alive();
    function report() {
      if (S.day === 3) say(`敵の主攻は${{ north: '北部', center: '中央', south: '南部' }[axis] || ''}と判明`, { k: 'intel' }); if (S.day === K.sovietDay) S.ask = 'soviet';
      if ((S.chances || 0) < PP.chances && S.day >= 2 && S.day >= (S.nextChance || 0)) { const f = flank(); if (f) { S.chances = (S.chances || 0) + 1; S.nextChance = S.day + 4; say(`${f.name}の側面が空いた。${R[f.r].label}へ反撃できる`, { k: 'chance', r: f.r, n: f.n, ratio: f.f.ratio }); } }
    }
    function judgeP() {
      if (K.goal) return K.goal(S);
      const cap = S.ctl[CAP] === 'P', ex = S.ctl[EXIT] === 'P', left = S.u.some(u => u.side === 'P'); if (!cap && S.capLost == null) { S.capLost = S.day; say('ワルシャワが陥落した', { k: 'fall' }); }
      if (!S.secured && S.st.escaped >= PP.escapeNeed) { S.secured = 'escape'; say(`${S.st.escaped}個師団が脱出し、勝利が確定した`, { k: 'secured' }); } if (!S.secured && S.day === K.winDay && cap && ex) { S.secured = 'hold'; say('ワルシャワと橋頭堡を保ち、勝利が確定した', { k: 'secured' }); }
      const great = S.day >= K.maxDays && cap && alive() * 2 >= tot.P, lost = !cap && (dead() * 2 > tot.P || !ex), end = S.day >= K.maxDays || lost || !left; if (!end) return; const g = great ? '大勝利' : S.secured ? '勝利' : lost || !left ? '敗北' : '持久';
      finish(g, great ? 'stand' : S.secured || (lost ? !ex ? 'both' : 'army' : 'time'));
    }
    function finish(grade, by) {
      const s = S.st, d = dead(), why = { stand: `ワルシャワを35日間守り、${alive()}個師団を残したから`, escape: `${s.escaped}個師団をルーマニアへ逃がせたから`, hold: '9月28日まで、ワルシャワと橋頭堡の両方を保ったから', both: `ワルシャワも脱出路も失ったから。${s.pocketed ? `包囲で、のべ${s.pocketed}個師団の補給が切れた` : '戦線を支えきれなかった'}`, army: s.pocketed >= 4 ? `退却が遅れ、のべ${s.pocketed}個師団が包囲されたから` : `正面の戦闘で${d}個師団を失ったから`, time: s.escaped ? `脱出が${s.escaped}個師団にとどまり、${PP.escapeNeed}個に届かなかったから` : `抵抗は続けたが、脱出もワルシャワの保持も果たせなかったから` }[by];
      S.over = { r: grade === '大勝利' || grade === '勝利' ? 'win' : 'lose', by, grade, why };
    }
    function settle() { if (S.secured && !S.over) finish('勝利', S.secured); return S.over; }

    // ---- 1日 ----
    function step() {
      if (S.over || S.ask) return []; S.ev = []; S.day++; S.battles = []; for (const u of S.u) { u.bat = false; if (u.tmp && !u.path.length) { u.auto = true; u.tmp = false; } }
      for (const u of S.later.filter(u => u.day <= S.day)) { S.u.push(u); say(`${u.name}が到着`, { k: 'arrive', r: u.at }); } S.later = S.later.filter(u => u.day > S.day);
      const wasCut = {}; S.u.forEach(u => (wasCut[u.id] = u.cut));
      if (S.day === K.sovietDay) { S.soviet = true; say('ソ連がポーランド東部へ侵攻。東部の補給源が失われた', { k: 'soviet' }); }
      if (X) { X.dawn(); updateSupply(); X.auto(); } else { updateSupply(); if (POL) autoP(); else autoG(); }
      S.took = null; const left = {}; if (POL) S.u.forEach(u => (left[u.id] = u.at));
      const T = {}; for (const u of S.u) if (u.path.length && at(u.path[0], foe(u.side)).length) (T[u.path[0] + u.side] ??= { to: u.path[0], side: u.side, A: [] }).A.push(u);
      for (const k in T) {
        const b = T[k], D = at(b.to, foe(b.side)); b.A = b.A.filter(u => u.hp > 0 && u.path[0] === b.to); if (!D.length || !b.A.length) continue; const f = forecast(b.A, b.to), r = f.ratio * (1 + (rnd() * 2 - 1) * K.combat.noise), l = dailyLoss(r);
        b.A.forEach(u => { u.bat = true; hit(u, l.a * (u.type === 'art' ? K.combat.artLoss : 1)); }); D.forEach(u => { u.bat = true; hit(u, l.d); }); S.battles.push({ to: b.to, side: b.side, ratio: r, top: f.factors.slice(0, 3), types: b.A.map(u => u.type), sup: f.factors.some(x => x.k === '砲兵支援') }); if (b.side === 'G') S.st.attacks++;
        for (const u of D) if (u.hp > 0 && u.org <= K.combat.retreatOrg) retreat(u);
        if (at(b.to, foe(b.side)).some(u => u.hp > 0)) for (const u of b.A) if (u.org <= K.combat.stopOrg) { u.path = []; u.prog = 0; if (b.side === 'G') { const bad = f.factors.find(x => eff(x) < 1), n = bad ? bad.k : '消耗'; S.st.fails[n] = (S.st.fails[n] || 0) + 1; say(`${u.name}の攻撃が止まった。主因は${bad ? `${bad.k} ${bad.v > 0 ? '+' : ''}${bad.v}%` : '消耗'}`, { k: 'fail', id: u.id, side: 'G' }); } else if (ALLY) { const bad = f.factors.find(x => eff(x) < 1); say(`${u.name}の反撃が止まった。主因は${bad ? `${bad.k} ${bad.v > 0 ? '+' : ''}${bad.v}%` : '消耗'}`, { k: 'fail', id: u.id, side: 'P' }); } }
      }
      sweep(); for (const u of S.u) if (u.type === 'art' && u.bat && u.path.length === 1) { u.path = []; u.prog = 0; } // 砲兵は隣から撃つだけで、突入しない
      if (LV) for (const u of S.u) if (u.side === 'P' && u.bat && !u.cut && (u.why === 'counter' || u.why === 'relief') && u.path.length === 1 && !at(u.path[0], 'G').length) { u.path = []; u.prog = 0; } // 押し返したら持ち場に残る
      // 半日ずつ2回動かす。ドイツ軍の命令は即日、ポーランド軍は前日の計画で動く
      const SL = K.slices || 2; for (let t = 0; t < SL; t++) for (const u of S.u) if (u.path.length) {
        const to = u.path[0]; if (at(to, foe(u.side)).length || u.late) continue; u.prog += 1 / SL * (u.sup < K.supply.poor ? .6 : 1) * (u.air ? K.airMove : 1); if (u.prog < days(u, to) - .01) continue;
        if (!room(to, u.side)) { if (u.path.length === 1) { u.path = []; u.prog = 0; } continue; }
        if (POL && u.side === 'P' && u.bat && u.at === left[u.id]) u.org = Math.max(5, u.org - N.leave * late()); // 戦いながら離れると乱れる
        if (FX && LEAD[u.id] === 'guderian') u.rush = S.battles.some(b => b.to === to && b.side === 'G');
        if (X) X.won(u, to);
        u.at = to; u.path = u.path.slice(1); u.prog = 0; if (S.ctl[to] !== u.side) { S.ctl[to] = u.side; if (u.side === 'G' && LEAD[u.id]) (S.took ??= new Set()).add(LEAD[u.id]); if (SITE[to]) say(`${SITE[to].n}を占領`, { k: 'site', r: to, side: u.side }); else if (u.side === 'G' && dcap(to) <= 2) say(`${R[to].label}を確保`, { k: 'take', r: to }); }
      }
      if (X) { updateSupply(); X.evac(); } else if (POL) leaveCountry(); else if (S.soviet) { for (const u of S.u) if (u.side === 'P' && u.at === EXIT && !u.bat && !u.path.length) { u.gone = 1; S.st.escaped++; say(`${u.name}がルーマニアへ脱出`, { k: 'escape' }); } S.u = S.u.filter(u => !u.gone); }
      updateSupply(); const fresh = S.u.filter(u => u.side === 'P' && u.cut && !u.fort && !wasCut[u.id]);
      if (fresh.length) { for (const k of S.took || []) (S.credit ??= {})[k] = (S.credit[k] || 0) + 1; S.st.pockets++; S.st.pocketed += fresh.length; say(`${fresh.length}個師団を包囲`, { k: 'pocket', n: fresh.length, ids: fresh.map(u => u.id) }); }
      if (LV) { const o = S.u.filter(u => u.side === 'P' && !u.cut && !u.fort && wasCut[u.id]); if (o.length) { S.st.freed = (S.st.freed || 0) + o.length; say(`輪が破られ、${o.length}個師団が補給を取り戻した`, { k: 'freed', ids: o.map(u => u.id) }); } }
      const cut = S.u.filter(u => u.side === 'G' && u.cut && !wasCut[u.id]); if (cut.length) say(`${cut[0].name}${cut.length > 1 ? `ほか${cut.length - 1}個師団` : ''}の補給が切れた`, { k: 'cut', ids: cut.map(u => u.id) });
      for (const u of S.u) {
        if (u.cut) { u.org = Math.max(0, u.org - (X ? X.drain(u) : u.side === 'P' ? POL ? polDrain(u) : K.pocketDrain + (M.doc.drain || 0) : K.types[u.type].cutDrain * (M.doc.cut || 1)) * castDrain(u)); u.hp -= 2; if (u.side === 'G') S.st.cutDays++; }
        else if (!u.bat) { const g = u.side === 'G', q = (g ? (M.doc.recover || 1) * M.flow : 1) * castRec(u) * (X ? X.rec(u) : 1); u.org = Math.min(u.mo || 100, u.org + (u.path.length ? K.recoverMove : K.recover) * u.sup * q); u.hp = Math.min(100, u.hp + .6 * u.sup * q * (g && u.type === 'inf' ? M.heal : 1) + (u.fill || 0)); if (u.sup < K.supply.poor) u.org = Math.max(20, u.org - 4); }
        if (u.cut && (u.org <= 0 || u.hp <= 5)) { u.gone = 1; if (u.side === 'P') { if (!u.fort) S.st.surrendered++; say(`${u.name}が降伏`, { k: 'surrender', r: u.at }); } else { S.st.lost++; say(`${u.name}が孤立して壊滅`, { k: 'lost', r: u.at }); } } u.air = false;
      }
      S.u = S.u.filter(u => !u.gone);
      if (!S.near && S.u.some(u => u.side === 'G' && R[u.at].adj.includes(CAP))) { S.near = 1; say(`${K.capName || 'ワルシャワ'}に隣接した`, { k: 'near' }); }
      if (X) { X.dusk(); return S.ev; }
      if (POL) { report(); judgeP(); if (!S.over) { aiG(); react('G', K.react?.[K.goal ? 'day' : 'pol']); autoG(); } return S.ev; }
      if (prep) praise(wasCut); judge(); if (!S.over) { aiP(); react('P', K.react?.[K.goal ? 'day' : LV ? 'pl' : 'easy']); } return S.ev;
    }
    // 準備が実際に効いた場面だけを知らせる(1試合3回まで、同じ項目は1回)
    function praise(wasCut) {
      const P = prep.data, a = prep.alloc, big = k => a[k] >= P.noteAt, pc = v => `${v > 0 ? '+' : ''}${Math.round(v * 100)}%`, G = S.u.filter(u => u.side === 'G'), won = S.battles.filter(b => b.side === 'G' && !at(b.to, 'P').length), lost = S.battles.filter(b => b.side === 'P' && at(b.to, 'G').some(u => u.type === 'inf')), took = S.ev.filter(e => e.k === 'take').length;
      const say1 = (k, t) => { if (noted[k] || Object.keys(noted).length >= P.notes || S.ev.some(e => e.k === 'prep')) return; noted[k] = 1; say(t, { k: 'prep' }); }, has = (b, y) => b.types.includes(y);
      const X = P.axes[prep.axis], w = won.find(b => X.front.includes(b.to)); if (w) say1('axis', `${X.n}の成果：${R[w.to].label}を突破`);
      if (big('arm') && won.some(b => has(b, 'arm'))) say1('arm', `装甲配分の成果：装甲の攻撃${pc(M.armAtk - 1)}で突破`);
      if (big('art') && won.some(b => has(b, 'art') && b.sup)) say1('art', `砲兵配分の成果：砲兵支援+${Math.round(K.artSupport + M.support)}%で守りを崩した`);
      if (big('inf') && lost.length) say1('inf', `歩兵装備の成果：防御${pc(M.infDef - 1)}で反撃に耐えた`);
      if (big('sup')) { const m = supplyMap('G'), t = K.supply.byDistance, far = G.find(u => !u.cut && (t[Math.min(t.length - 1, Math.max(0, Math.ceil(m.eff[u.at])))] ?? 1) - (m.thin[u.at] ? K.supply.thin : 0) < K.supply.low && u.sup >= K.supply.low); if (far) say1('sup', `補給車両の成果：${R[far.at].label}まで補給が届いている`); }
      if (prep.doc === 'mobile' && S.u.some(u => u.side === 'P' && u.cut && wasCut[u.id])) say1('doc', `機動戦の成果：包囲した敵の組織率低下が1日${K.pocketDrain}→${K.pocketDrain + M.doc.drain}`);
      if (prep.doc === 'fire' && won.some(b => has(b, 'inf') || has(b, 'art'))) say1('doc', `火力優越の成果：歩兵と砲兵の攻撃+${M.doc.atkFoot}%で突破`);
      if (prep.doc === 'log' && G.some(u => u.cut && wasCut[u.id])) say1('doc', '兵站重視の成果：孤立した部隊の消耗が半分に'); else if (prep.doc === 'log' && G.some(u => !u.bat && u.org > 60 && u.org < 95)) say1('doc', `兵站重視の成果：部隊の回復が${pc(M.doc.recover - 1)}速い`);
    }
    function hit(u, l) { if (X) l *= X.loss(u); if (LV && u.side === 'G' && u.sup < K.supply.low) l *= LV.thin; u.org = Math.max(0, u.org - l); u.hp -= l * K.combat.hpShare; if (u.hp <= 5) u.hp = 0; }
    function retreat(u) { const o = u.fort || (u.cut && !u.port) ? [] : R[u.at].adj.filter(a => S.ctl[a] === u.side && !at(a, foe(u.side)).length && room(a, u.side)).sort(X ? X.back(u) : (a, b) => u.side === 'P' ? dcap(a) - dcap(b) : dcap(b) - dcap(a)); if (!o.length) { u.hp = 0; return; } u.at = o[0]; u.path = []; u.prog = 0; u.hp -= K.combat.retreatHp * (POL && u.side === 'P' ? N.leave / PP.leave : 1); u.org = Math.max(u.org, 15); if (u.hp <= 5) u.hp = 0; if (u.side === 'G' || ALLY) say(`${u.name}が押し返された`, { k: 'back', id: u.id, side: u.side }); }
    function sweep() { for (const u of S.u) if (u.hp <= 0) { if (u.side === 'P') { if (!u.fort) S.st.killed++; say(`${u.name}を${u.cut ? '包囲殲滅' : '撃破'}`, { k: 'kill', r: u.at }); } else { S.st.lost++; say(`${u.name}を失った`, { k: 'lost', r: u.at }); } } S.u = S.u.filter(u => u.hp > 0); }
    const kills = () => S.st.killed + S.st.surrendered;
    function judge() {
      if (K.goal) return K.goal(S);
      const w = kills() >= great && S.day <= K.greatDay ? ['win', 'kill', '大勝利'] : S.ctl[CAP] === 'G' ? ['win', 'capital'] : kills() >= need ? ['win', 'kill'] : S.st.lost >= K.maxOwnLosses ? ['lose', 'loss', '敗北'] : S.day >= K.maxDays ? ['lose', 'time', '敗北'] : null;
      if (w) S.over = { r: w[0], by: w[1], grade: w[2] || (S.day <= K.winDay ? '勝利' : '辛勝'), why: reason(w) };
    }
    function reason(w) {
      const s = S.st, f = Object.entries(s.fails).sort((a, b) => b[1] - a[1])[0];
      if (w[0] === 'win') return s.pocketed >= 4 ? `包囲を${s.pockets}回成立させ、のべ${s.pocketed}個師団の補給を断ったから` : w[1] === 'capital' ? '敵が守りを固める前にワルシャワへ届いたから' : '正面の戦闘で敵の戦力を削り切ったから';
      if (w[1] === 'loss') return s.cutDays >= 6 ? '装甲師団が補給線より先に進み、孤立して失われたから' : f ? `「${f[0]}」のまま攻撃を続け、損害がかさんだから` : '損害の補充が追いつかなかったから';
      if (s.escaped >= 3) return `${s.escaped}個師団にルーマニアへ逃げられ、殲滅数が足りなかったから`;
      return s.pockets === 0 ? '包囲が一度も成立せず、敵がワルシャワへ下がり続けたから' : f && f[1] >= 4 ? `「${f[0]}」で攻撃が${f[1]}回止まり、時間を使い切ったから` : s.pocketed < need ? `包囲した敵が${s.pocketed}個師団にとどまり、目標の${need}個に届かなかったから` : '包囲した敵を片づける前に、期限が来たから';
    }
    if (X) { Object.assign(Z, { S, at, R, ids, say, rnd, closers, forecast, joiners, path, room, power, defMul, supplyMap, updateSupply, autoG, pocketsIf, react }); X.bind(); updateSupply(); X.init(); } else updateSupply(); if (POL) { aiG(); autoG(); }
    return { lead: LEAD, site: SITE, deploy: POL && prep.deploy, me: ALLY ? 'P' : 'G', axis: X ? X.axis : axis, fr: X, mobile, dangers, safeRoute, flank, escape, escapeFrom, choose, settle, alive, dead, exitDist: r => exitD[r], N, S, R, ids, K, total: tot, need, great, CAP, EXIT, DEP, kills, at, supplyMap, level, updateSupply, pocketsIf, closers, forecast, dailyLoss, days, defMul, path, order, assault, airStrike, arrive, step, power, joiners, capDist: dcap, room, rnd, M };
  }
  createGame.prepMods = prepMods; createGame.polMods = polMods;
  if (typeof module !== 'undefined') { module.exports = createGame; createGame.france = require('./france.js'); createGame.russia = require('./russia.js'); } else root.createGame = createGame;
})(typeof window === 'undefined' ? globalThis : window);
