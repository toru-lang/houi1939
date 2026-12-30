// 挑戦目標の表示: 国を選ぶ札、評価、保存と設定
(W => {
  const { SHEET, ACT, ui: U } = W, S = () => U.S, G = () => U.G, me = () => S().me, esc = s => U.esc(s);
  const M = { ok: ['達成', '#7fe0b0'], no: ['届かず', '#ff9a7a'], go: ['挑戦中', '#f2b632'] };
  W.goalList = () => { const L = G().goalView(me()); if (!L) return ''; return `<h3>この国の挑戦目標</h3>${L.map(x => `<div class="wr"><span><strong>${esc(x.n)}</strong><small>${esc(x.x)}<br>${esc(x.p || '')}${x.d != null && x.s === 'ok' ? `（${G().jd(new Date(S().d0 + x.d * 864e5))}）` : ''}</small></span><em style="color:${M[x.s][1]}">${M[x.s][0]}</em></div>`).join('')}<p class="d">達成しても数値の得は無い。年表と評価に残る。</p>`; };
  const pk = ACT.pick; ACT.pick = t => { pk(t); const L = W.GOAL?.[t], b = document.querySelector('#wcard .wbig'); if (L && b) b.insertAdjacentHTML('beforebegin', `<h3 style="margin:10px 0 2px;font-size:15px">挑戦目標</h3>${L.map(x => `<p style="margin:3px 0;font-size:13.5px"><b>${x.n}</b>　${x.x}</p>`).join('')}`); };
  const ev = SHEET.eval; SHEET.eval = (...a) => { const r = ev(...a), g = W.goalList(); if (g) r.h = r.h.replace('<h3>内訳</h3>', g + '<h3>内訳</h3>'); return r; };
  const mx = W.menuExtra; W.menuExtra = () => { const L = G().goalView(me()); return (L ? `<button class="wr" data-a="open|eval"><span><strong>挑戦目標</strong><small>${L.map(x => `${{ ok: '✓', no: '✗', go: '・' }[x.s]}${esc(x.n)}`).join('　')}</small></span><em>${L.filter(x => x.s === 'ok').length} / 3</em></button>` : '') + (mx ? mx() : ''); };
})(window.WM);
