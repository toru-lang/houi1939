// 1940年フランス戦役だけの規則。engine.js の共通の計算(補給・包囲・戦闘・移動)に、差し込む形で働く
(function (root) {
  const NORTH = ['R01', 'R02', 'R03', 'R04', 'R05', 'R06', 'R07', 'R09', 'R12', 'R13', 'R14', 'R15'], WEY = ['R16', 'R17', 'R19'], GA = ['G01', 'G02', 'G03', 'G04', 'G05', 'G07', 'G08', 'G11', 'G12', 'G14'], KL = ['G01', 'G02', 'G03'], GB = ['G06', 'G09', 'G10'], MAG = ['R21', 'R22', 'R23'];
  const BLADE = { R16: 0, R17: 1, R15: 1, R14: 1, R19: 2, R12: 2.6, R13: 2, R20: 2.4, R11: 3, R18: 3.6, R10: 4, R09: 4, R07: 4, R06: 4.4, R04: 4.4, R08: 5, R05: 5.4, R03: 4.6, R21: 6, R02: 6, R01: 7, R22: 8, R23: 8, R24: 5 }; // 鎌の刃: スダンからソンム河口への道
  // 連合軍を操作するときの、ドイツAIの別の道。スダンが固ければ渡河点をずらすか、北から回る
  const WAYS = { sedan: BLADE, dinant: { ...BLADE, R12: 1.6, R07: 2.8, R06: 3.4, R15: .8, R11: 3.8, R19: 2.6 }, north: { ...BLADE, R12: 1.7, R05: 4, R06: 3.2, R04: 3, R07: 3.2, R15: .9, R11: 3.8, R19: 2.6 } };
  const zero = { arm: 2, mot: 2, art: 2, air: 2, sup: 2 };
  // ドイツ側の準備を数値に直す。画面の説明も同じ値を使う
  function mods(P, c) {
    const A = P.alloc, a = (c && c.alloc) || zero, x = k => a[k] - P.mid, X = c && P.axes[c.axis], D = (c && P.doctrines[c.doc]) || {}, M = { armAtk: 1 + A.arm.atk * x('arm'), armOrg: 100 + A.arm.org * x('arm'), infDef: 1, heal: 1, artAtk: 1 + A.art.atk * x('art'), support: A.art.support * x('art'), flak: 14 + A.art.flak * x('art'), range: A.sup.range * x('sup') + (D.range || 0), relief: 1 - A.sup.relief * x('sup'), flow: 1 + A.sup.flow * x('sup'), motDef: 1 + A.mot.def * x('mot'), motAtk: 1 + A.mot.atk * x('mot'), foot: 1 - A.mot.foot * x('mot'), air1: Math.max(1, Math.round(6 + A.air.one * x('air'))), air2: Math.max(1, Math.round(4 + A.air.two * x('air'))), doc: D, off: {}, move: (X && X.move) || {} };
    if (X) { X.thick.forEach(d => (M.off[d] = -.5)); }
    const C = c && c.camp; if (C && C.side === 'G') { M.armAtk += C.armAtk; M.armOrg += C.armOrg; M.range += C.range; M.doc = { ...D, recover: (D.recover || 1) + C.recover, armDays: (D.armDays || 0) + C.armDays }; } return M; // キャンペーンの持ち越し(campaign.js)
  }
  function alMods(P, c) { const A = P.alloc, a = c.alloc, pl = P.plans[c.plan] || { move: {}, regions: [] }, C = (c.camp && c.camp.side === 'P' && c.camp) || { at: 0, fort: 0, late: 0, atk: 0 }; return { at: A.at.v * a.at + C.at, fort: A.fort.v * a.fort + C.fort, late: Math.max(.1, Math.max(.15, 1 - A.radio.v * a.radio) - C.late), air: Math.round(1 + A.air.one * a.air * 1.6), atk: 1 + A.dcr.atk * a.dcr + C.atk, speed: A.dcr.speed * a.dcr, plan: pl, relief: 1, range: 0 }; }
  function make(Z, prep, K, MAP) {
    const AL = prep && prep.side === 'P', CP = (prep && prep.camp) || null, CL = (CP && CP.lead) || {}, Q = K.x, GP = AL ? prep.german : prep.data, N = AL ? alMods(prep.data, prep) : { at: 0, fort: 0, late: 1, air: 3, atk: 1, speed: 0, plan: prep.data.ally || { n: '', v: 0, regions: [], move: {} } }, AX = Object.keys(GP.axes);
    // 難易度: 1が標準。能力は変えず、相手の動きと、開戦時の状態だけを変える
    const RX = { ...K.react[AL ? 'P' : 'G'][prep.lv ?? 1], skip: AL ? null : u => u.at === 'R13' || u.cut && u.bef }; // 港と、海へ向かうイギリス軍は動かさない
    const LM = { thr: 0, prob: 1, k: 2, late: 0, ...({ G: { 0: { thr: .25, prob: .55, k: 1, late: 2, org: 75 }, 2: { thr: -.12, prob: 1.4, k: 4, late: -1, link: 1, siege: 1 }  }, P: { 0: { min: 1.35, noise: 1.8, late: -1 }, 2: { min: .98, noise: .15, org: 70 } } }[AL ? 'P' : 'G'][prep.lv ?? 1] || {}) };
    const axis = AL ? (prep.axis && GP.axes[prep.axis] ? prep.axis : ['sickle', 'sickle', 'sickle', 'sickle', 'sickle', 'belgium'][Math.floor((Z.seed || 1) / 7) % 6]) : prep.axis, X = GP.axes[axis];
    const F = { ap: N.air, strikes: [], struck: {}, dyn: false, acc: 0, mood: ['counter', 'steady', 'back'][Math.floor((Z.seed || 1) / 13) % 3], done: {}, sedan: null, coast: null, paris: null, pocket: null, bonus: [], left: {} }, ready = AL ? prep.bot || {} : { min: 1.05, noise: .5 };
    let S, at, R, say, rnd;
    const own = r => S.ctl[r] === 'P', G = f => S.u.filter(u => u.side === 'G' && (!f || f(u))), A = f => S.u.filter(u => u.side === 'P' && !u.fort && (!f || f(u))), part = (L, f) => L.filter(f).length / L.length;
    const hop = (src, okk) => { const d = {}, q = []; for (const s of src) if (!okk || okk(s)) { d[s] = 0; q.push(s); } for (let h = 0; h < q.length; h++) for (const a of R[q[h]].adj) if (d[a] == null && !R[a].home && (!okk || okk(a))) { d[a] = d[q[h]] + 1; q.push(a); } return d; };
    const D = {}, dist = t => (D[t] ??= hop([t]));
    const X0 = {
      F, axis, AL, N,
      bind() { ({ S, at, R, say, rnd } = Z); S.fr = F; S.air = Z.M.air1; },
      unit(q) { // 初期の強さと置き場所
        if (q.side === 'G') { const M = Z.M, o = q.type === 'arm' ? { atk: q.atk * M.armAtk, org: M.armOrg - ((CP && CP.tired) || 0), mo: M.armOrg } : q.type === 'art' ? { atk: q.atk * M.artAtk } : q.kind === 'mot' ? { atk: q.atk * M.motAtk, def: q.def * M.motDef } : {}; if (M.move[q.id]) o.at = M.move[q.id]; o.auto = AL || q.type !== 'arm'; return o; }
        const o = { auto: !AL || q.type !== 'arm' }, m = N.plan.move[q.id] || (AL ? null : X.foe[q.id]); if (m && !q.fort) o.at = m; if (!m && !AL && !q.fort && (LM.move || {})[q.id]) o.at = LM.move[q.id]; if (LM.org && !q.fort) o.org = LM.org; if (q.hv === 'b1') { o.atk = q.atk * N.atk; o.speed = q.speed + N.speed; } return o;
      },
      src: ctl => ['R20', 'R24'].filter(r => ctl[r] === 'P'),
      supply(u) {
        if (u.side === 'G') { if (GA.includes(u.id)) u.sup = Math.min(1, u.sup * (1.05 + (CL.rundstedt || 0))); if (u.id === 'G05') u.sup *= .95; return; }
        if (u.hv === 'b1') u.sup *= .85; if (F.italy === 'ignore' && !u.cut) u.sup *= .85; u.port = false; if (u.cut) { const m = this.ports(); if (m[u.at] != null) { u.port = true; u.sup = Q.port; } }
      },
      ports() { const k = JSON.stringify(S.ctl) + S.day; if (F.pk !== k) { F.pk = k; F.pm = hop(['R13', 'R14', ...(F.done.nl ? [] : ['R01']), ...(F.done.bel ? [] : ['R03'])].filter(own), own); } return F.pm; },
      terr(T, to, L, us) { // 要塞は、背後から攻めると効きが落ちる
        if (MAG.includes(to)) { const back = L.some(u => ['R11', 'R18', 'R24', ...MAG].includes(u.at)); return T.map(t => t.def > 100 && (back || !us) ? { ...t, n: 'マジノ線（背後から）', def: 45 } : t); }
        if (to === 'R05' && F.eben) return T.map(t => t.n === '要塞' ? { ...t, n: '要塞（無力化）', def: 12 } : t); if (to === 'R20' && F.open) return T.map(t => t.def ? { ...t, def: 0 } : t); return T;
      },
      factors(L, E, to, us, arm, T, add) {
        const has = (...k) => R[to].terrain.some(t => k.includes(t)), s = F.strikes.find(s => s.r === to && s.side === (us ? 'G' : 'P')); if (s && s.k === 'def') add('航空阻止（防御低下）', Q.airDef, false, 'ju87'); if (s && s.k === 'cross' && has('river')) add('航空支援の渡河', Q.airCross, false, 'ju87');
        const hv = E.filter(u => u.hv), all = L.concat(E); F.bonus.filter(b => b.side === (us ? 'G' : 'P') && b.till >= S.day && b.r.includes(to)).forEach(b => add(b.n, b.v)); F.bonus.filter(b => b.side === (us ? 'P' : 'G') && b.def && b.till >= S.day && b.r.includes(to)).forEach(b => add(b.n, b.def, true));
        if (us) {
          const flak = L.some(u => u.type === 'art'), h = hv.length / E.length; if (h) { if (flak) add('88mm砲がB1 bis・マチルダを貫通', Z.M.flak * h, false, 'flak88'); else if (arm) add(E.some(u => u.hv === 'mat') ? 'マチルダの装甲は37mm砲を通さない' : 'B1 bisの装甲は37mm砲を通さない', 14 * h * arm, true, E.some(u => u.hv === 'mat') ? 'matilda' : 'b1'); }
          const dlm = part(E, u => u.type === 'arm' && !u.hv); if (dlm && arm) add('S35の47mm砲', 7 * dlm, true, 's35'); if (arm && !has('fort', 'maginot', 'metro')) add('無線と3人砲塔の連携', (8 + ((!AL && CP && CP.radio) || 0)) * arm, false, 'pz3'); if (arm && E.some(u => u.type === 'inf' && !u.fort)) add('47mm対戦車砲', 5 * arm + N.at * arm, true, 'at47');
          if (L.filter(u => KL.includes(u.id)).length > 1) add('クライストの集中', 6, false, 'kleist'); if (['R01', 'R02', 'R03', 'R04', 'R05', 'R06'].includes(to)) add('ボックの正面圧力', (8 + (CL.bock || 0)) * part(L, u => GB.includes(u.id)), false, 'bock'); if (to === 'R21' && at('SAR', 'G').some(u => u.id === 'G13')) add('レープの牽制', 6, false, 'leeb');
          if (X.v && X.front.includes(to)) add(X.fort, X.v);
          if (to === 'R11') add('スダンの未完成陣地', -18, true, 'R11'); if (['R11', 'R05', 'R07'].includes(to) && N.fort) add('要塞強化', N.fort, true); if (to === 'R07') add('ナミュール要塞', 6, true, 'R07');
          if (S.day >= Q.weygand && WEY.includes(to)) add('ヴェイガン線', S.day >= Q.rot ? 25 : 12, true, 'weygand'); if (S.day <= 6) add('ビヨットの統括', 5 * part(E, u => ['A06', 'A07', 'A12', 'A13'].includes(u.id)), true, 'billotte'); add('仏第9軍の広すぎる正面', -12 * part(E, u => u.id === 'A13'), true);
        } else {
          add('ド・ゴールの反撃', 12 * part(L, u => u.id === 'A04'), false, 'degaulle'); add(AL ? '無線不足で反撃が遅れる' : '無線不足・1人砲塔', -10 * part(L, u => u.type === 'arm' && !u.bef) * (AL ? N.late : 1), false, 's35'); const h = part(L, u => !!u.hv); if (h) { if (E.some(u => u.type === 'art')) add('88mm砲が重戦車を貫通', Z.M.flak * h, true, 'flak88'); else add(L.some(u => u.hv === 'mat') ? '3.7cm砲がマチルダに通じない' : '3.7cm砲がB1 bisに通じない', 15 * h, false, 'pak36'); }
          if (E.some(u => u.id === 'G07')) add('グロースドイッチュラントの守り', 5, true); if (N.plan.atk) add(N.plan.n, N.plan.atk); if (N.at) add('対戦車砲', N.at * part(E, u => u.type === 'arm'));
        }
        if (AL && F.dg && S.day <= F.dgT) { if (!us && F.dg === 'strike') add('第4機甲師団の総力反撃', 20 * part(L, u => u.id === 'A04')); if (us && F.dg === 'keep') add('温存した第4機甲師団', 18 * part(E, u => u.id === 'A04'), true); }
        if (CP) { if (!AL && us && CP.docAtk && prep.doc === CP.doc) add('1939年の経験', CP.docAtk); if (AL && us) { add('亡命ポーランド軍の加勢', CP.exile * part(E, u => u.type === 'inf' && !u.fort && !u.bef && !u.out), true); if (CP.moral) add('ワルシャワの教訓', CP.moral, true); } }
        if (us && F.line && S.day >= Q.weygand && (WEY.includes(to) || to === 'R18')) add('縦深の新防衛線', Q.line, true);
        if (us && N.plan.v && N.plan.regions.includes(to)) add(N.plan.n, N.plan.v, true);
      },
      days(u, to, d) {
        if (u.fort) return 99; d += Q.legs[u.at < to ? u.at + to : to + u.at] || 0; if (u.side === 'G') { if (u.type === 'inf') d *= (Z.M.doc.foot || 1) * (u.kind === 'mot' ? Z.M.foot : 1); if (u.push) d *= .6; if (u.id === 'G01' && u.won) d = Math.max(.3, d - .15 - (CL.guderian || 0)); } if (F.halt === S.day + (F.mid ? 0 : 1) && u.side === 'G' && u.type === 'arm' && to === 'R13') return 99; return d;
      },
      push(id) { const u = S.u.find(u => u.id === id); if (!u || u.id !== 'G01' || u.cut || (!u.push && u.org < 45)) return false; u.push = !u.push; return true; },
      strike(r, k, side = AL ? 'P' : 'G') {
        if (S.over || F.struck[side] || !(side === 'G' ? S.air : F.ap)) return false; const E = at(r, side === 'G' ? 'P' : 'G'); if (R[r].home || (k === 'cross' ? !R[r].terrain.includes('river') || S.ctl[r] === side : !E.length)) return false; F.struck[side] = 1; side === 'G' ? S.air-- : F.ap--; F.strikes.push({ r, k, side }); if (k === 'move') { E.forEach(u => (u.air = true)); Z.updateSupply(); } return true;
      },
      latePct: () => Math.min(.95, N.late * (S.day < Q.weygand ? 1.25 : .85)),
      late() { // 命令の遅れ: 毎ターン1個師団。ガムラン在任中は、2個目が遅れることもある
        S.u.forEach(u => (u.late = false)); if (AL) { const p = this.latePct(), k = LM.late < 0 && S.day < 5 ? 0 : F.mess === S.day ? 3 : rnd() < p ? 1 : 0, L = A(u => !u.port || u.at !== 'R13'); for (let i = 0; i < k && L.length; i++) L.splice(Math.floor(rnd() * L.length), 1)[0].late = true; return; }
        const n = LM.late + 1 * (rnd() < N.late || !AL ? 1 : 0) + (S.day < Q.weygand && rnd() < .5 * N.late ? 1 : 0), L = A(u => AL || u.path.length); for (let i = 0; i < n && L.length; i++) L.splice(Math.floor(rnd() * L.length), 1)[0].late = true;
      },
      dawn() { // その日の出来事
        F.mid = 1; const d = S.day; if (d === Q.rot) { S.air = Z.M.air2; say('フランス本土への攻勢が始まる（6月5日）', { k: 'news' }); }
        const quit = (o, t) => { F.done[o] = 1; const L = S.u.filter(u => u.out === o); L.forEach(u => { u.gone = 1; F.left[o] = 1; }); S.u = S.u.filter(u => !u.gone); say(L.length ? t : t.replace('。', '。部隊はすでに失われていた。'), { k: 'quit' }); };
        if (d === Q.dutch) quit('nl', 'オランダ軍が降伏。'); if (d === Q.belg) quit('bel', 'ベルギー軍が降伏。'); if (d === Q.weygand) say('連合軍の総司令官がヴェイガンに交代', { k: 'news' }); if (d === Q.italy) say('イタリアがフランスに宣戦', { k: 'news' });
        for (const u of S.u) { if (u.push) { u.org = Math.max(12, u.org - 12); } u.won = false; }
      },
      auto() { if (!AL) Z.autoG(); if (!AL) { this.attack(u => u.auto && u.type !== 'arm' && !u.hold, { min: 1.3, noise: 0, near: 1 }); this.attack(u => u.hold && u.auto && u.at !== 'SAR', { min: 1.3, noise: 0, near: 1 }); } else this.autoA(); },
      loss: u => (u.id === 'A04' ? F.dg === 'strike' && S.day <= F.dgT ? 1.4 : 1.2 : 1) * (F.street && u.at === 'R20' && u.side === 'P' ? 1.3 : 1),
      won(u, to) { if (S.battles.some(b => b.to === to && b.side === u.side)) u.won = true; },
      port(u) { return u.port; },
      drain(u) { return u.side === 'P' ? u.fort ? 14 : u.port ? Q.portDrain : K.pocketDrain : K.types[u.type].cutDrain * (Z.M.doc.cut || 1) * (u.id === 'G05' ? 1.3 : 1); },
      rec: u => u.side === 'G' ? 1 : u.type === 'arm' ? Q.alRec : Q.alRecInf,
      back(u) { const t = u.side === 'G' ? null : u.cut ? 'R13' : 'R20'; return (a, b) => t ? dist(t)[a] - dist(t)[b] : (dist('R20')[b] ?? 9) - (dist('R20')[a] ?? 9); },
      evac() {
        const cutN = A(u => u.cut && NORTH.includes(u.at)); if (!F.dyn && S.day >= Q.dynamo - (F.soon ? 1 : 0) && own('R13') && cutN.length) { F.dyn = true; say('ダンケルクから海への脱出が始まる', { k: 'dynamo' }); }
        if (!F.dyn || !own('R13')) { F.acc = 0; return; } F.acc = Math.min(2, F.acc + 1 + (own('R14') ? .3 : 0) + (A(u => u.bef).length || S.st.escaped ? .15 : 0) + (F.evb || 0) + (F.order === 'bef' && A(u => u.bef).length ? .2 : 0)); if (AL) return this.evacA(); while (F.acc >= 1) { const u = at('R13', 'P').filter(u => u.cut && !u.fort && (!AL || u.esc || u.auto) && !(u.bat && u.org < 25)).sort((a, b) => !!b.bef - !!a.bef || b.hp - a.hp)[0]; if (!u) break; F.acc--; u.gone = 1; S.st.escaped++; say(`${u.name}が海へ脱出（装備は放棄）`, { k: 'escape' }); S.u = S.u.filter(u => !u.gone); }
      },
      evacA() { // 連合軍の操作: 決めた順番で港を出る。カレーは2ターンに1個
        const rest = () => A(u => u.cut && NORTH.includes(u.at)), run = (r, k) => { while (F[k] >= 1) { const all = rest(), rear = F.order === 'rear' && r === 'R13' && all.length > 1 ? at('R13', 'P').filter(u => !u.fort).sort((a, b) => Z.power(b, 'def') - Z.power(a, 'def'))[0] : null, u = at(r, 'P').filter(u => u.cut && !u.fort && u !== rear && (u.esc || (u.auto && r === 'R13' && F.ring !== 'break')) && !(u.bat && u.org < 25)).sort((a, b) => (F.order === 'french' ? !!a.bef - !!b.bef : !!b.bef - !!a.bef) || b.hp - a.hp)[0]; if (!u) break; F[k]--; u.gone = 1; S.st.escaped++; say(`${u.name}の人員が${r === 'R14' ? 'カレーから' : ''}海へ脱出（重装備は失う）`, { k: 'escape' }); S.u = S.u.filter(u => !u.gone); } };
        run('R13', 'acc'); if (own('R14')) { F.acc2 = Math.min(1, (F.acc2 || 0) + .5); run('R14', 'acc2'); }
      },
      linked: () => A(u => !u.cut && NORTH.includes(u.at) && !u.out).length > 0,
      dusk() {
        F.mid = 0; F.strikes = []; F.struck = {}; S.u.forEach(u => (u.push = false)); const g = r => S.ctl[r] === 'G';
        if (F.sedan == null && g('R11')) { F.sedan = S.day; say('ムーズ川を渡り、スダンを確保', { k: 'mile' }); } if (F.coast == null && (g('R16') || g('R14') || g('R13'))) { F.coast = S.day; say('ドイツ軍が海峡に到達', { k: 'mile' }); } if (F.paris == null && g('R20')) { F.paris = S.day; say('ドイツ軍がパリに入った', { k: 'paris' }); } if (F.paris != null && !g('R20')) F.paris = null;
        if (F.pocket == null && A(u => u.cut && !u.out && NORTH.includes(u.at)).length > 1) F.pocket = S.day; if (AL && F.alps && S.day === F.alps) { A(u => ['R20', 'R19', 'R17', 'R18', 'R24'].includes(u.at) && !u.cut).forEach(u => { u.org = Math.min(100, u.org + 30); u.hp = Math.min(100, u.hp + 15); }); say('アルプスからの増援がパリ方面に着いた', { k: 'news' }); }
        this.judge(); if (S.over) return; this.late(); this.ask(); if (!S.ask) this.plan();
      },
      react() { // スダンの守りや敵の配置を見て、主攻をずらす
        if (axis !== 'sickle' || F.sedan != null || F.way || S.day < 1 || S.day > 5) return; const L = Z.joiners('R11', 'G').concat(G(u => R[u.at].adj.includes('R11') && !u.path.length)), f = L.length && at('R11', 'P').length ? Z.forecast([...new Set(L)], 'R11').ratio : 9, thin = !A(u => ['R05', 'R06', 'R04'].includes(u.at) && !u.out).length;
        if (f < 1.25 && rnd() < .75) F.way = rnd() < .55 ? 'dinant' : 'north'; else if (thin && rnd() < .45) F.way = 'north'; else return; G(u => u.type === 'arm' && u.path[0] === 'R11').forEach(u => { u.path = []; u.prog = 0; }); say(F.way === 'dinant' ? 'ドイツ軍が渡河点をディナン方面へずらした' : 'ドイツ軍が北の側面へ重点を移した', { k: 'news' });
      },
      plan() { if (AL) { this.react(); this.attack(() => true, { min: LM.min ?? 1.05, noise: LM.noise ?? .35, goal: 1 }); Z.react('G', RX); if (S.day >= 1) this.aiAir('G'); } else { this.aiP(); if (LM.link) this.linkUp(); Z.react('P', RX); this.late(); this.aiAir('P'); } },
      init() { if (AL) { F.eben = true; F.done.eben0 = 1; this.late(); this.ask(); return; } this.plan(); this.ask(); },
      // ---- 出来事と選択 ----
      ask() {
        if (AL) return this.askA();
        const d = S.day, near = G(u => u.type === 'arm' && R[u.at].adj.includes('R13')).length, q = !F.done.eben0 && d === 0 ? 'eben' : !F.done.halt && d >= Q.halt && d < 13 && near && own('R13') && A(u => u.cut).length ? 'halt' : !F.done.belA && d === Q.belg - 1 ? 'belg' : !F.done.ita && d === Q.italy - 1 ? 'italy' : !F.done.open && d >= Q.open && own('R20') && R.R20.adj.filter(a => S.ctl[a] === 'G').length >= (AL ? 1 : 2) && !LM.siege && (AL || rnd() < .75) ? 'open' : null;
        if (!q) return; F.done[{ eben: 'eben0', belg: 'belA', italy: 'ita' }[q] || q] = 1; S.ask = q;
      },
      askA() { // 連合軍の決断。1ターンに1つまで
        const d = S.day, cut = A(u => u.cut && NORTH.includes(u.at)), near = G(u => u.type === 'arm' && R[u.at].adj.includes('R13')).length;
        if (!F.done.halt && d >= Q.halt && d < 13 && near && own('R13') && cut.length) { F.done.halt = 1; this.halt(rnd() < .7 ? 'stop' : 'press'); say(F.halt ? 'ドイツ装甲部隊が止まった' : 'ドイツ装甲部隊は止まらずに攻めてくる', { k: 'halt', stop: !!F.halt }); }
        const L = { arden: d === 0, ring: F.pocket != null && cut.length > 1 && d < 13, belg: d >= Q.belg - 1 && d <= Q.belg, italy: d >= Q.italy - 1 && d <= Q.italy, order: d >= Q.halt && d < 14 && own('R13') && cut.length > 1 && F.ring, gaulle: d >= Q.degaulle && d < 8 && S.u.some(u => u.id === 'A04' && !u.cut), weyg: d >= Q.weygand && d < 8, open: d >= Q.open && own('R20') && R.R20.adj.some(a => S.ctl[a] === 'G') };
        const q = Object.keys(L).find(k => L[k] && !F.done['q' + k]); if (q) { F.done['q' + q] = 1; S.ask = q; }
      },
      chooseA(q, k) {
        const T = S.day + 3, df = (n, def, r, till = T) => F.bonus.push({ side: 'P', n, def, r, till }), hit = (n, v, r, till = T) => F.bonus.push({ side: 'P', n, v, r, till }), BE = ['R04', 'R05', 'R06', 'R07'];
        if (q === 'arden') { if (k === 'main') { df('アルデンヌへの備え', Q.arden, ['R11']); df('手薄なベルギー正面', -12, BE); ['A03', 'A02'].forEach(i => { const u = S.u.find(u => u.id === i); if (u) { const p = Z.path(u, 'R11'); if (p) u.path = p; } }); } else df('ベルギー正面の維持', 12, BE); }
        else if (q === 'gaulle') { F.dg = k; F.dgT = T; if (k === 'keep') { const u = S.u.find(u => u.id === 'A04'); if (u) u.org = 100; } }
        else if (q === 'weyg') { if (k === 'now') { F.line = 1; F.mess = S.day; } }
        else if (q === 'ring') { F.ring = k; if (k === 'break') { hit('内側からの突破', 25, ['R12', 'R15', 'R16', 'R17', 'R14', 'R19']); cut().forEach(u => { u.org = Math.min(100, u.org + 10); if (u.auto) u.path = []; }); } else { F.evb = (F.evb || 0) + .25; F.soon = 1; } }
        else if (q === 'order') { F.order = k; if (k === 'bef') cut().forEach(u => { if (!u.bef && !u.out) u.org = Math.max(10, u.org - 8); }); else if (k === 'french') cut().forEach(u => { if (!u.bef) u.org = Math.min(100, u.org + 12); }); else df('後衛の守り', 30, ['R13', 'R12', 'R14'], 99); }
        else if (q === 'belg') { if (k === 'gap') df('間隙をふさぐ', 25, ['R04', 'R12', 'R13']); else F.evb = (F.evb || 0) + .5; }
        else if (q === 'italy') { if (k === 'north') { F.alps = S.day + 2; F.italy = 'ignore'; } }
        else if (q === 'open') { if (k === 'hold') { F.street = 1; df('市街戦', 20, ['R20'], 99); } else return false; }
        if (F.mess === S.day) this.late(); return true;
      },
      halt(k) { const L = G(u => u.type === 'arm'); if (k === 'stop') { F.halt = S.day + 1; F.soon = 1; L.forEach(u => { u.org = Math.min(u.mo || 100, u.org + 25); if (u.path[0] === 'R13') u.path = []; }); } else { L.forEach(u => { u.org = Math.max(15, u.org - 10); u.hp -= 3; }); F.bonus.push({ side: 'P', n: '側面への反撃', v: 15, r: ['R14', 'R15', 'R16', 'R12'], till: S.day + 2 }); } },
      choose(k) {
        const q = S.ask; if (!q) return false; S.ask = null; S.choices = { ...S.choices, [q]: k }; if (AL && this.chooseA(q, k)) { this.plan(); return true; } const T = S.day + 3, b = (side, n, v, r) => F.bonus.push({ side, n, v, r, till: T });
        if (q === 'eben') { if (k === 'glider') { F.eben = true; say('エバン・エマール要塞を無力化', { k: 'news' }); } else S.air++; }
        else if (q === 'halt') { if (!AL) this.halt(k); else if (k === 'port') F.evb = .5; else F.bonus.push({ side: 'P', n: '港の周辺防御', def: 25, r: ['R13', 'R14', 'R12'], till: S.day + 3 }); }
        else if (q === 'belg') { if (!AL) b('G', '北翼の間隙を突く', 18, k === 'coast' ? ['R03', 'R04', 'R13'] : ['R12', 'R15', 'R14']); else if (k === 'gap') F.bonus.push({ side: 'P', n: '間隙をふさぐ', def: 25, r: ['R04', 'R12', 'R13'], till: T }); else F.evb = (F.evb || 0) + .5; }
        else if (q === 'italy') { if (!AL) { if (k === 'tie') { const u = A(u => !u.cut && !NORTH.includes(u.at)).sort((a, b) => power2(b) - power2(a))[0]; if (u) { u.org = Math.max(15, u.org - 35); u.stuck = S.day + 2; say(`${u.name}がアルプス方面の対応に追われた`, { k: 'news' }); } } else b('G', '主攻への集中', 12, ['R17', 'R19', 'R18', 'R20']); } else if (k === 'alps') { const u = A(u => !u.cut).sort((a, b) => power2(a) - power2(b))[0]; if (u) { u.gone = 1; F.away = 1; S.u = S.u.filter(x => !x.gone); say(`${u.name}がアルプスへ移動`, { k: 'news' }); } } else F.italy = 'ignore'; }
        else if (q === 'open') { if (!AL || k === 'open') { F.open = true; S.u = S.u.filter(u => u.id !== 'F20'); const L = at('R20', 'P'); L.forEach(u => { if (k === 'pursue') u.org = Math.max(5, u.org - 40); if (S.ctl.R24 === 'P') { u.at = 'R24'; u.path = []; } }); G(u => R[u.at].adj.includes('R20') && !u.cut).sort((a, b) => b.speed - a.speed).slice(0, k === 'pursue' ? 3 : 1).forEach(u => { u.at = 'R20'; u.path = []; u.prog = 0; S.ctl.R20 = 'G'; if (k === 'pursue') u.org = Math.max(20, u.org - 10); }); say('パリが無防備都市を宣言', { k: 'news' }); } else F.bonus.push({ side: 'P', n: 'パリ防衛', def: 20, r: ['R20'], till: 99 }); }
        this.plan(); return true;
      },
      aiPick(q) { if (AL) return { arden: 'main', gaulle: 'strike', weyg: 'now', ring: 'sea', order: 'bef', belg: 'port', italy: 'hold', open: S.st.escaped >= Q.escDraw ? 'open' : 'hold' }[q]; return { eben: 'glider', halt: AL ? 'port' : 'press', belg: AL ? 'gap' : 'coast', italy: AL ? 'ignore' : 'focus', open: AL ? 'hold' : 'enter' }[q]; },
      // ---- 攻める側の計画。プレイヤーの歩兵、AIのドイツ軍、検証用の自動操作が共用する ----
      goal() {
        const g = r => S.ctl[r] === 'G', nn = A(u => NORTH.includes(u.at) && !u.out).length, cut = A(u => !u.cut && NORTH.includes(u.at)).length === 0; if (axis === 'belgium' && !g('R12') && !g('R15')) return S.day > 9 ? 'R17' : 'R12'; if (axis === 'maginot' && !g('R18') && !g('R11') && S.day < 6) return 'R18'; if (!cut && !(g('R16') && g('R17'))) return 'R16'; if (nn > 2 && S.day < 13 && own('R13')) return 'R13'; return 'R20';
      },
      attack(who, o) {
        const goal = o.goal ? this.goal() : null, side = 'G', cl = o.goal || o.near ? Z.closers() : [], busy = {}; for (const u of G(who)) if (u.path.length) { const e = at(u.path[0], 'P'), f = e.length && u.path.length === 1 ? Z.forecast(Z.joiners(u.path[0]), u.path[0]) : null; if (u.org < 28 || (f && f.ratio < .8)) { u.path = []; u.prog = 0; } }
        const free = () => G(u => who(u) && !u.path.length && u.org > 42 && !u.cut), gd = goal ? axis === 'sickle' && goal === 'R16' ? WAYS[F.way || 'sedan'] : dist(goal) : null, halt = r => F.halt === S.day + 1 && r === 'R13';
        const C = Z.ids.filter(r => own(r) && !R[r].home && R[r].adj.some(a => at(a, 'G').some(who))).map(r => { const c = cl.find(c => c.region === r), e = at(r, 'P'); let v = (c ? Math.min(4, c.n) * 1.1 : 0) + (e.length ? 0 : 1.2) + (e.length && e.every(u => u.cut) ? 1 : 0) + rnd() * o.noise; if (goal) { v += 3.2 - gd[r] * 1.1 + (r === goal ? 1.5 : 0) + (goal === 'R13' && ['R04', 'R12', 'R03', 'R14', 'R15'].includes(r) ? .8 : 0); if (axis === 'maginot' && S.day < 7 && ['R18', 'R19', 'R17'].includes(r)) v += .8; } return { r, e, v }; }).filter(c => !goal || !(MAG.includes(c.r) && !(axis === 'maginot' && c.r === 'R21') && S.day < 15) && !(goal === 'R16' && axis !== 'maginot' && c.r === 'R18' && at('R18', 'P').length)).sort((a, b) => b.v - a.v);
        for (const c of C) {
          let L = free().filter(u => R[u.at].adj.includes(c.r) && !(halt(c.r) && u.type === 'arm') && !(goal && u.hold && axis !== 'maginot')); if (!L.length) continue;
          if (!c.e.length) { L = L.filter(u => u.type !== 'art'); L.sort((a, b) => (goal ? (b.type === 'arm') - (a.type === 'arm') : 0) || b.org - a.org); if (o.near && !o.goal) { const n = L.filter(u => at(u.at, 'G').length > 1 || !R[u.at].adj.some(a => at(a, 'P').length)); L = n; } L.slice(0, goal && gd[c.r] <= 3 ? 2 : 1).forEach(u => go(u, [c.r])); continue; }
          L.sort((a, b) => Z.power(b, 'atk') - Z.power(a, 'atk')); const T = Z.joiners(c.r).slice(); let f = T.length ? Z.forecast(T, c.r) : null; const use = []; for (const u of L) { if (f && f.ratio >= 1.7) break; use.push(u); f = Z.forecast([...new Set([...T, ...use])], c.r); } if (f && f.ratio >= o.min * (goal === 'R20' && c.r === 'R20' && S.day >= 11 ? .76 : goal === 'R20' && S.day >= 13 ? .88 : 1)) use.forEach(u => go(u, [c.r]));
        }
        if (goal) for (const u of free()) if (!(u.hold && axis !== 'maginot')) { // 前線から離れた部隊は、目標へ近い前線へ
          if (R[u.at].adj.some(a => at(a, 'P').some(e => !e.fort)) && (u.type === 'inf' || (u.type === 'art' ? goal !== 'R20' || gd[u.at] <= 1 : gd[u.at] <= 2))) continue; const t = Z.ids.filter(r => S.ctl[r] === 'G' && r !== u.at && !R[r].home && Z.room(r, 'G') && R[r].adj.some(own)).map(r => ({ r, p: Z.path(u, r) })).filter(x => x.p && x.p.length && x.p.every(a => S.ctl[a] === 'G')).map(x => ({ ...x, v: x.p.length * .7 + gd[x.r] * 1.2 + at(x.r, 'G').length * (u.type === 'arm' ? .25 : .8) })).sort((a, b) => a.v - b.v)[0]; if (t && (u.type !== 'arm' || gd[t.r] < (gd[u.at] ?? 9))) go(u, t.p);
        }
      },
      aiAir(side) {
        const n = side === 'G' ? S.air : F.ap; if (!n || rnd() > (side === 'G' ? .75 : .4)) return; const foe = side === 'G' ? 'P' : 'G', T = {}; for (const u of S.u) if (u.side === side && u.path.length && at(u.path[0], foe).length) T[u.path[0]] = 1; const L = Object.keys(T).map(r => ({ r, f: Z.forecast(Z.joiners(r, side), r) })).filter(t => t.f.ratio < 1.6).sort((a, b) => a.f.ratio - b.f.ratio); if (L[0]) return this.strike(L[0].r, R[L[0].r].terrain.includes('river') ? 'cross' : 'def', side);
        if (side === 'P') { const g = G(u => u.type === 'arm' && u.path.length && !u.cut).sort((a, b) => dist('R16')[a.at] - dist('R16')[b.at])[0]; if (g && S.day > 1) { this.strike(g.at, 'move', 'P') && say(`連合軍機が${g.name}の移動を妨害`, { k: 'news' }); } }
      },
      // 難しい相手: 突破を見たら、北の軍が南とつながる道へ下がり、パリの前にも予備を残す
      linkUp() {
        const fr = r => own(r) && !at(r, 'G').length, send = (u, r) => { const p = Z.path(u, r); if (p && p.length && p.length < 4 && p.every(fr) && Z.room(r, 'P')) { u.path = p; u.prog = 0; u.why = 'link'; return true; } }; if (S.ctl.R11 !== 'G' && S.day < 3) return;
        const need = r => own(r) && at(r, 'P').filter(u => !u.fort).length + A(u => u.path[u.path.length - 1] === r).length < LM.link; for (const r of ['R16', 'R17', 'R19', 'R20']) if (need(r)) { const u = A(u => !u.cut && !u.stuck && u.why !== 'link' && !['R16', 'R17', 'R19', 'R20', 'R13'].includes(u.at)).map(u => [u, Z.path(u, r)]).filter(x => x[1] && x[1].length && x[1].every(fr)).sort((a, b) => a[1].length - b[1].length)[0]; if (u) send(u[0], r); }
      },
      // ---- 連合軍AI ----
      aiP() {
        const fr = r => !at(r, 'G').length, front = r => R[r].adj.some(a => S.ctl[a] === 'G' && !(R[a].home && fr(a))), inc = r => S.u.filter(u => u.side === 'P' && u.path[u.path.length - 1] === r).length, C = Z.closers(), Zp = (u, p, why) => { if (u.path[0] !== p[0]) u.prog = 0; u.path = p; u.why = why; }, mood = F.mood, thr = (mood === 'counter' ? .95 : mood === 'steady' ? 1.08 : 1.18) + LM.thr;
        for (const u of A()) if (u.path.length && (u.why === 'counter' ? fr(u.path[0]) || u.org < 32 : !fr(u.path[0]))) { u.path = []; u.prog = 0; }
        // 回廊や突破口への反撃。北と南から、届く部隊を集める
        if (S.day >= 2) { const T = ['R16', 'R15', 'R17', 'R11', 'R19', 'R14', 'R12', 'R18'].filter(r => S.ctl[r] === 'G' && at(r, 'G').length).map(r => { const L = R[r].adj.flatMap(a => at(a, 'P')).filter(u => !u.fort && u.org > 45 && !u.path.length && !(u.at === 'R20' && at('R20', 'P').length < 3) && !(u.bef && F.dyn)); return { r, L, f: L.length ? Z.forecast(L, r) : null }; }).filter(t => t.f && t.f.ratio >= thr).map(t => ({ ...t, v: t.f.ratio + (['R16', 'R15', 'R17'].includes(t.r) ? .6 : 0) + rnd() * .4 })).sort((a, b) => b.v - a.v); let k = 0; for (const t of T) if (k < LM.k && rnd() < (mood === 'counter' ? .85 : .65) * LM.prob) { k++; t.L.filter(u => !u.path.length).forEach(u => Zp(u, [t.r], 'counter')); if (t.L.some(u => u.id === 'A09') && ['R15', 'R16', 'R12'].includes(t.r) && !F.arras) { F.arras = 1; say('アラス方面で連合軍の反撃が始まる', { k: 'news' }); } } }
        for (const u of A(u => !u.path.length && !u.late)) {
          if (u.stuck > S.day || u.out) continue; const n = R[u.at].adj.filter(a => !R[a].home), ex = n.filter(a => own(a) && fr(a) && Z.room(a, 'P')), mine = at(u.at, 'P').reduce((s, x) => s + Z.power(x, 'def'), 0) * Z.defMul(u.at), press = n.concat(R[u.at].adj.filter(a => R[a].home)).reduce((s, a) => s + at(a, 'G').reduce((q, x) => q + Z.power(x, 'atk'), 0), 0);
          if (S.day >= 3 && own('R13') && at('R13', 'P').length + inc('R13') < (S.day >= 6 ? 2 : 1) && u.at !== 'R13' && NORTH.includes(u.at) && (['R12', 'R14', 'R15', 'R16', 'R04', 'R19'].some(r => S.ctl[r] === 'G') || (S.ctl.R11 === 'G' && u.bef))) { const p = Z.path(u, 'R13'); if (p && p.length < 3 && p.every(fr)) { Zp(u, p, 'sea'); continue; } } // 港を空けない
          if (u.cut) { if (u.at === 'R13') continue; const rush = u.bef || S.day >= 8 || rnd() < .25; if (rush && own('R13')) { const p = Z.path(u, 'R13'); if (p && p.every(r => fr(r)) && (u.bef || rnd() < .75)) { Zp(u, p, 'sea'); continue; } } const gap = n.find(a => S.ctl[a] === 'G' && fr(a) && R[a].adj.some(x => own(x) && !NORTH.includes(x))); if (gap && u.org > 40 && rnd() < .6) Zp(u, [gap], 'break'); continue; }
          if (u.id === 'A05' && S.day <= 1 && u.at === 'R03' && fr('R02') && own('R02') && rnd() < .7) { Zp(u, ['R02'], 'dyle'); continue; }
          if (NORTH.includes(u.at) && S.day >= 5 && ['R19', 'R12', 'R15'].some(r => S.ctl[r] === 'G') && u.at !== 'R13' && own('R13') && Z.room('R13', 'P') && rnd() < (u.bef ? .9 : { counter: .3, steady: .5, back: .75 }[mood])) { const p = Z.path(u, 'R13'); if (p && p.length < 4 && p.every(fr)) { Zp(u, p, 'sea'); continue; } } // 南への道が細ったら、海岸へ寄る
          if (NORTH.includes(u.at) && u.at !== 'R13') { const risk = C.some(c => c.ids.includes(u.id)), t = risk && rnd() < { counter: .12, steady: .2, back: .4 }[mood] * (S.day >= Q.weygand ? 1.4 : .6) || (press > mine * 1.9 && rnd() < .3); if (t && ex.length) { const g = risk ? 'R17' : 'R12', b = ex.filter(a => dist(g)[a] < dist(g)[u.at]).sort((a, b) => dist(g)[a] - dist(g)[b])[0]; if (b) { Zp(u, [b], 'back'); continue; } }
            if (u.id !== 'A08' && !front(u.at) && !C.length) { const c = ex.filter(a => front(a) && at(a, 'P').length + inc(a) < 2)[0]; if (c && rnd() < .5) Zp(u, [c], 'fill'); } continue; }
          if (press > mine * 2.1 && rnd() < .3 && u.at !== 'R20') { const b = ex.filter(a => dist('R20')[a] < dist('R20')[u.at])[0]; if (b) { Zp(u, [b], 'back'); continue; } }
          if (u.at === 'R20' && at('R20', 'P').length <= 2 && front('R20')) continue; if (!front(u.at) || at(u.at, 'P').filter(x => !x.fort).length > 1) { const c = ['R17', 'R19', 'R11', 'R18', 'R16', 'R20'].filter(r => own(r) && r !== u.at && fr(r) && (front(r) || (r === 'R17' && S.day >= 3) || r === 'R20') && at(r, 'P').filter(x => !x.fort).length + inc(r) < (r === 'R20' ? (S.day > 10 ? 1 : 0) : 1)).map(r => ({ r, p: Z.path(u, r) })).filter(x => x.p && x.p.length < 4 && x.p.every(a => fr(a) && own(a))).sort((a, b) => a.p.length - b.p.length)[0]; if (c) Zp(u, c.p, 'fill'); }
        }
      },
      // 連合軍を操作するときの、歩兵の自動行動
      autoA() {
        const fr = r => !at(r, 'G').length, front = r => R[r].adj.some(a => S.ctl[a] === 'G' && !(R[a].home && fr(a))); for (const u of A(u => u.auto && !u.path.length && u.org > 30 && !(u.rest > S.day))) { if (u.cut) { if (F.ring === 'break' && S.day < F.pocket + 5) { const c = R[u.at].adj.filter(r => ['R12', 'R15', 'R16', 'R17', 'R14'].includes(r) && S.ctl[r] === 'G').map(r => ({ r, L: [...new Set([...Z.joiners(r, 'P'), u])] })).filter(t => fr(t.r) || Z.forecast(t.L, t.r).ratio > .85)[0]; if (c) u.path = [c.r]; continue; } if (own('R13') && u.at !== 'R13') { const p = Z.path(u, 'R13'); if (p && p.every(fr)) u.path = p; } continue; } if (u.at === 'R13' && !front('R13') && at('R13', 'P').length < 2) continue; if (S.day >= 1 && F.ring !== 'break' && NORTH.includes(u.at) && u.at !== 'R13' && own('R13') && at('R13', 'P').length + S.u.filter(x => x.side === 'P' && x.path[x.path.length - 1] === 'R13').length < (S.day >= 4 ? 2 : 1) && ['R19', 'R12', 'R15', 'R16', 'R03', 'R04', 'R11'].some(r => S.ctl[r] === 'G')) { const p = Z.path(u, 'R13'); if (p && p.length < 4 && p.every(fr)) { u.path = p; continue; } } if (front(u.at) || u.at === 'R20') continue; const c = Z.ids.filter(r => own(r) && r !== u.at && front(r) && fr(r) && !MAG.includes(r) && at(r, 'P').length < 1).map(r => Z.path(u, r)).filter(p => p && p.length < 3 && p.every(fr)).sort((a, b) => a.length - b.length)[0]; if (c) u.path = c; }
      },
      safe(u) { const fr = r => own(r) && !at(r, 'G').length, t = u.cut ? 'R13' : 'R20'; if (u.at === t) return null; const go = r => { const p = Z.path(u, r); return p && p.length && p.every(fr) ? p : null; }; if (u.cut) return go('R13'); const m = Z.supplyMap('P', null, true), L = Z.ids.filter(r => r !== u.at && fr(r) && m.dist[r] != null && !MAG.includes(r) && !Z.joiners(r).length && !NORTH.includes(r) && Z.room(r, 'P')).map(go).filter(p => p && p.length < 5).sort((a, b) => a.length - b.length); return L[0] || go('R13'); },
      escape(id) { const u = S.u.find(u => u.id === id); if (!u || !AL || !['R13', 'R14'].includes(u.at) || !u.cut) return false; u.esc = !u.esc; u.path = []; return true; },
      // ---- 勝敗 ----
      points() { const e = S.st.escaped, c = F.coast == null ? 0 : F.coast <= Q.coastBy ? 2 : 1, k = F.pocket == null ? 0 : e <= 2 ? 2 : e <= (AL ? Q.escDraw - 1 : 4) ? 1 : 0, p = S.ctl.R20 === 'G' ? 3 : 0; return { coast: c, evac: k, paris: p, sum: c + k + p }; },
      judge() {
        const n = A(u => NORTH.includes(u.at)).length, cap = S.ctl.R20 === 'G', link = this.linked(), arm = 6 - G(u => u.type === 'arm').length, end = S.day >= K.maxDays || (cap && !n) || !A().length; if (!end) return; const win = cap && !link, e = S.st.escaped, grade = win ? e <= Q.escGreat ? '大勝利' : '勝利' : arm >= 3 ? '大敗' : '敗北', by = win ? 'capital' : cap ? 'link' : 'hold';
        const f = Object.entries(S.st.fails).sort((a, b) => b[1] - a[1])[0], g = win ? e <= 2 ? F.pocket != null ? `北部の連合軍を閉じ込め、脱出を${e}個師団に抑えてパリへ入ったから` : '連合軍主力を国境付近で崩し、パリへ入ったから' : `パリは取ったが、${e}個師団が海から逃れたから` : by === 'link' ? '回廊を切られ、北部と南部の連合軍がつながったままだったから' : F.coast == null ? '海峡へ届かず、連合軍主力を切り離せなかったから' : f && f[1] >= 4 ? `「${f[0]}」で攻撃が${f[1]}回止まり、パリに届かなかったから` : n > 0 ? '北部の包囲に時間を取られ、パリへ向かう力が残らなかったから' : 'ソンム川とエーヌ川の線を、期限内に破れなかったから';
        if (AL) { const hold = !cap, big = hold && link && arm >= 3, dr = cap && !link && e >= Q.escDraw, ok = hold || link; S.over = { r: ok ? 'win' : dr ? 'draw' : 'lose', by, arm, grade: big ? '大勝利' : ok ? '勝利' : dr ? '引き分け' : '敗北', why: big ? `パリを守り、南北をつなぎ、独装甲を${arm}個師団倒したから` : hold ? F.coast == null ? '突破口をふさぎ、海峡へ届かせなかったから' : 'ソンム川とエーヌ川で粘り、6月14日までパリを保ったから' : link ? 'パリは失ったが、回廊を断って北部と南部をつないだから' : dr ? `パリは失ったが、${e}個師団の人員を海へ救い出したから` : e === Q.escDraw - 1 ? 'パリを失い、脱出もあと1個師団足りなかったから' : F.pocket == null ? '前線を破られ、パリを守れなかったから' : e ? `パリを失い、海へ逃れたのも${e}個師団だけだったから` : F.ring === 'break' ? '回廊を破れず、北部の主力もパリも失ったから' : 'ダンケルクへ下がるのが遅れ、北部の主力もパリも失ったから' }; return; }
        const al = win ? e >= 3 ? `${e}個師団を海へ逃がしたが、パリを守れなかったから` : F.pocket != null ? '北部の主力が包囲され、パリを守る部隊が足りなくなったから' : '前線を破られ、パリを守れなかったから' : by === 'link' ? 'ドイツ軍の回廊を断ち、北部と南部をつないだから' : F.coast == null ? '突破口をふさぎ、海峡へ届かせなかったから' : 'ソンム川とエーヌ川で粘り、6月14日までパリを保ったから';
        S.over = AL ? { r: win ? 'lose' : 'win', by, grade: { 大勝利: '大敗', 勝利: '敗北', 敗北: '勝利', 大敗: '大勝利' }[grade], why: al, arm } : { r: win ? 'win' : 'lose', by, grade, why: g, arm };
      }
    };
    const cut = () => A(u => u.cut && NORTH.includes(u.at)), power2 = u => Z.power(u, 'def') + Z.power(u, 'atk'); function go(u, p) { if (u.path[0] !== p[0]) u.prog = 0; u.path = p.slice(); }
    return X0;
  }
  const api = { make, mods, alMods }; if (typeof module !== 'undefined') module.exports = api; else root.createGame.france = api;
})(typeof window === 'undefined' ? globalThis : window);
