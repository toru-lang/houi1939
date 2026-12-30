// キャンペーン(1939→1940)の計算だけを担当。画面・自動対戦・テストが同じ式を使う
(function (root) {
  const WARSAW = 27; // 史実のワルシャワ降伏(9月28日)
  // 1939年の結果をまとめる。S と G は engine.js の試合
  function result(side, S, G, prep) {
    const o = S.over; return side === 'G' ? { grade: o.grade, win: o.r === 'win', day: S.day, lost: S.st.lost, alive: S.u.filter(u => u.side === 'G').map(u => u.name), pockets: S.st.pockets, credit: { ...S.credit }, doc: prep && prep.doc } : { grade: o.grade, win: o.r === 'win', day: S.day, esc: S.st.escaped, live: G.alive(), fall: S.capLost ?? null };
  }
  // 1939年の結果と冬の選択を、1940年の初期条件に直す。悪い結果でも、単発モードを下回るのは装甲の疲労だけ
  function carry(C, side, r, winter) {
    const c = C[side], w = c.winter[winter] || {}, m = { side, list: [] }, add = (t, x) => m.list.push([t, x]);
    if (side === 'G') {
      const e = r.win ? (c.early.find(([d]) => r.day <= d) || [0, 0])[1] : 0, l = r.win && r.lost <= c.lossOk ? 1 : 0; m.points = Math.min(c.points, e + l); add(`準備の配分 +${m.points}点`, m.points ? [e && '決着の早さ', l && '少ない損害'].filter(Boolean).join('と') + 'による' : '通常の10点はそのまま使える');
      m.lead = {}; const L = Object.entries(r.credit || {}).filter(([k, n]) => c.lead[k] && n >= c.pockets).sort((a, b) => b[1] - a[1]).slice(0, c.leads); m.names = L.map(([k, n]) => ({ k, n })); for (const [k, n] of L) { const q = c.lead[k]; if (m.lead[q.to]) continue; m.lead[q.to] = q.v; add({ lead: k, n }, q.fx); }
      m.tired = Math.min(c.tiredMax, Math.max(0, r.lost - c.tiredFrom) * c.tired); if (m.tired) add(`装甲師団の疲労 −${m.tired}`, `${r.lost}個師団を失ったため、組織率を下げて始まる。休ませれば戻る`);
      m.doc = c.doc[r.doc] || null; m.docAtk = m.doc ? c.docAtk : 0; if (m.doc) add({ doc: m.doc }, `1939年に使い慣れた戦い方。同じ系統を選ぶと攻撃 +${c.docAtk}%`);
    } else {
      m.exile = Math.min(c.exileMax, Math.max(c.exileMin, r.esc * c.exile)); add(`仏軍歩兵の防御 +${m.exile}%`, r.esc ? `ルーマニアへ脱出した${r.esc}個師団の兵が、亡命ポーランド軍として予備に加わる` : '各地から逃れた兵が、小さな亡命部隊として加わる（最低保証）');
      const h = r.fall == null ? r.day : r.fall; m.moral = (c.hold.find(([d]) => h >= d) || [0, 0])[1]; add(`全軍の防御 +${m.moral}%`, m.moral ? 'ワルシャワの粘りが、守る側の自信になった' : 'ワルシャワが早く落ち、士気の上乗せはない');
    }
    for (const k of ['armAtk', 'armOrg', 'radio', 'armDays', 'recover', 'range', 'at', 'late', 'fort', 'atk']) m[k] = w[k] || 0;
    m.winter = winter || null; return m;
  }
  const SC = { 大勝利: 3, 勝利: 2, 辛勝: 1, 持久: 1, 引き分け: 1 }, sc = g => SC[g] || 0;
  // 2戦役の総合評価。史実は、ドイツ側なら両戦役の勝利、連合側なら両戦役の敗北
  function verdict(side, a, b) {
    const x = sc(a.grade), y = sc(b.grade), W = side === 'P' ? y >= 2 || (x >= 2 && y) : (x && y >= 2) || y === 3;
    if (x + y >= 5) return { g: '大勝利', t: side === 'P' ? '2つの戦役を守り抜いた。史実とはまったく違う1940年の夏になった。' : '2つの戦役を、どちらも大きな余力を残して終えた。' };
    if (W) return { g: '勝利', t: side === 'P' ? '最後に踏みとどまり、史実の敗北を覆した。' : x ? '史実と同じく、2つの戦役を制した。' : '1939年のつまずきを、翌年に取り返した。' };
    if (side === 'P' ? x + y > 0 : y >= 2 || (x > 0 && a.day < WARSAW)) return { g: '史実超え', t: side === 'P' ? '守り切れはしなかったが、史実より多くを残した。' : y ? '1939年は及ばなかったが、フランスでは目的を果たした。' : 'フランスでは届かなかったが、ポーランドは史実より早く決着した。' };
    return { g: '敗北', t: side === 'P' ? '2つの戦役とも、史実の流れを変えられなかった。' : '1940年の攻勢は、目的を果たせずに終わった。' };
  }
  // 1940年の結果を、1941年の初期条件に直す(ドイツ側だけ)。損害そのものは1年で回復している
  function carry2(C, r) {
    const c = C.G.ru, m = { side: 'G', list: [] }, add = (t, x) => m.list.push([t, x]), g = r.win ? r.grade === '大勝利' ? 2 : 1 : 0, l = r.win && r.lost <= c.lossOk ? 1 : 0, low = r.grade === '敗北' || r.grade === '大敗' ? -1 : 0;
    m.points = Math.max(c.min, Math.min(c.max, g + l + low)); add(`準備の配分 ${m.points < 0 ? '−' : '+'}${Math.abs(m.points)}点`, m.points > 0 ? [g && '1940年の勝利', l && '少ない損害'].filter(Boolean).join('と') + 'による' : m.points ? '1940年の失敗で、準備に使える力が少し減った' : '通常の10点で始まる');
    m.vet = [...c.arms].sort((a, b) => (r.alive || []).includes(b[1]) - (r.alive || []).includes(a[1])).slice(0, Math.min(c.vets, (r.win ? 1 : 0) + (r.pockets || 0))).map(a => a[0]); if (m.vet.length) add({ vet: m.vet }, `攻撃に加わると、割合に応じて最大 +6%（包囲 ${r.pockets}回${r.win ? 'と勝利' : ''}による）`);
    m.doc = c.doc[r.doc] || null; m.docAtk = m.doc ? c.docAtk : 0; if (m.doc) add({ doc: m.doc }, `1940年に使い慣れた戦い方。同じ系統を選ぶと攻撃 +${c.docAtk}%`); return m;
  }
  const SR = { 決定的勝利: 3, 作戦的勝利: 2, 引き分け: 1 };
  // 3戦役の総合評価。史実は、勝利・勝利・敗北
  function verdict3(a, b, c) {
    const x = sc(a.grade), y = sc(b.grade), z = SR[c.grade] || 0; if (z === 3 || (z === 2 && x + y >= 5)) return { g: '大勝利', t: '史実では届かなかった目標に、1941年のうちに達した。' };
    if (z === 2) return { g: '勝利', t: '3つ目の戦役でも、史実を超える地点に立った。' }; if (z === 1 && x && y >= 2) return { g: '史実超え', t: '2つの勝利の後、東部では冬の線を保って1941年を終えた。' };
    return z || x + y >= 4 ? { g: '史実超え', t: z ? '前の戦役のつまずきを抱えながら、東部では踏みとどまった。' : '東部では止められたが、それまでの2戦役は史実以上の結果だった。' } : { g: '敗北', t: '補給と季節、そして尽きない予備に阻まれた。' };
  }
  const gap = (d, h) => d === h ? '史実と同じ日' : `史実より${Math.abs(d - h)}日${d < h ? '早い' : '遅い'}`;
  const near = (d, h) => Math.abs(d - h) < 2 ? '史実とほぼ同じ' : gap(d, h); // 1940年は2日で1ターン
  // 1日ぶんの出来事から、年表に残すものだけを選ぶ。d は戦役の開始からの日数
  function events(th, side, ev, S, R) {
    const o = [], P = ev.find(e => e.k === 'pocket');
    if (P && (P.n > 1 || S.st.pockets === 1)) { const u = S.u.filter(u => P.ids.includes(u.id)), r = u.length ? u.map(x => x.at) : [], n = th === 'pl' && r.includes('R05') ? 'ブズラ' : r.length ? R[r[0]].label : ''; o.push({ t: `${n ? n + 'で' : ''}${P.n}個師団を包囲${side === 'P' ? 'される' : ''}`, k: 'ring' }); }
    if (th === 'pl') {
      if (ev.some(e => e.k === 'soviet')) o.push({ t: 'ソ連がポーランド東部へ侵攻', k: 'news' });
      if (S.ctl.R11 === 'G' && !S.logCap) { S.logCap = 1; o.push({ t: 'ワルシャワ陥落', h: gap(S.day, WARSAW), k: 'cap' }); }
    } else if (th === 'ru') {
      const C = R.cast; for (const e of ev) { if (e.k === 'mile') { const m = C.miles[e.id], n = m[1] == null ? null : Math.round((S.day * 9.25 - 5 - m[1]) / 7); o.push({ t: e.t, h: n == null ? '史実では、ドイツ軍は入れなかった' : Math.abs(n) < 2 ? '史実とほぼ同じ時期' : `史実より約${Math.abs(n)}週間${n < 0 ? '早い' : '遅い'}`, k: e.id === 'C7' ? 'cap' : 'mile' }); } if (e.k === 'season') o.push({ t: { mud: '泥濘期に入る', frost: '地面が凍る', deep: '厳冬が来る' }[e.s], k: 'news' }); }
      const q = C.hist[S.day]; if (q) o.push({ t: q[0], h: q[1], k: 'hist' }); // 史実ノート。遊び方では変わらない
    } else {
      const F = S.fr, day = d => d * 2 - 1; for (const e of ev) if (e.k === 'mile') { const s = /スダン/.test(e.t), k = s ? 'logS' : 'logC'; if (S[k]) continue; S[k] = 1; o.push({ t: s ? 'スダンでムーズ川を渡河' : '海峡到達', h: near(day(S.day), s ? 3 : 10), k: 'mile' }); }
      if (ev.some(e => e.k === 'dynamo')) o.push({ t: 'ダンケルクから海への脱出が始まる', k: 'news' }); if (F.done.nl && !S.logN) { S.logN = 1; o.push({ t: 'オランダ軍が降伏', k: 'news' }); } if (F.done.bel && !S.logB) { S.logB = 1; o.push({ t: 'ベルギー軍が降伏', k: 'news' }); }
      if (F.paris != null && !S.logP) { S.logP = 1; o.push({ t: 'パリにドイツ軍が入る', h: near(day(F.paris), 35), k: 'cap' }); }
    }
    return o;
  }
  function finale(th, side, S) { // 決着の1行
    const o = S.over; if (th === 'pl') return { t: `ポーランド戦役：${o.grade}`, h: side === 'G' ? o.r === 'win' ? `決着は${gap(S.day, WARSAW)}` : '史実では9月28日にワルシャワが降伏' : [S.st.escaped && `${S.st.escaped}個師団が脱出`, S.capLost == null && "ワルシャワは落ちなかった"].filter(Boolean).join("。") || "脱出した師団はなし", k: 'end' };
    if (th === 'ru') return { t: `バルバロッサ作戦：${o.grade}`, h: S.ctl.C7 === 'G' ? '史実では、モスクワは落ちなかった' : S.ctl.C6 === 'G' ? '史実と同じく、モスクワの手前まで進んだ' : '史実では、12月初めにモスクワの手前で止まった', k: 'end' };
    return { t: `フランス戦役：${o.grade}`, h: S.ctl.R20 === 'G' ? S.st.escaped ? `${S.st.escaped}個師団が海へ脱出` : "海へ脱出した師団はなし" : '史実ではパリは6月14日に陥落。ここでは持ちこたえた', k: 'end' };
  }
  root.CAMPAIGN = { result, carry, carry2, verdict, verdict3, events, finale, gap, WARSAW };
  if (typeof module !== 'undefined') module.exports = root.CAMPAIGN;
})(typeof window !== 'undefined' ? window : globalThis);
