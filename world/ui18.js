// 知らせの量の設定
(W => {
  const { ACT, ui: U } = W, G = () => U.G, S = () => U.S;
  W.noteRow = () => { const v = G().noteLv(), n = (S().sg?.nd || []).filter(d => d > S().day - 365).length; return `<div class="wr" style="display:block"><strong>知らせの量</strong><div class="wnm">${W.NOTE.map(([k, t]) => `<button data-a="note|${k}" aria-pressed="${k === v}">${t}</button>`).join('')}</div><small>${W.NOTE.find(x => x[0] === v)[2]}。${n ? `この1年で${n}件を年表へ送った。` : ''}</small></div>`; };
  ACT.note = v => { G().setNote(v); W.saveNow?.(); U.open('menu', [], true); };
  const m0 = W.menuExtra; W.menuExtra = () => `${W.noteRow()}${m0 ? m0() : ''}`;
})(window.WM);
