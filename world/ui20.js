// もしもの札を、世界を始める画面で選ぶ
(W => {
  const { ACT, ui: U } = W, esc = s => U.esc(s), P = W.wifPick = [];
  const body = () => Object.entries(W.WHATIF).map(([k, q]) => `<button class="wop wif" data-a="wif|${k}" aria-pressed="${P.includes(k)}"><strong>${esc(q[0])}<em>${P.includes(k) ? '選択中' : ''}</em></strong><span class="d">${esc(q[1])}</span><span class="wfx">${esc(q[2])}</span></button>`).join(''), line = () => P.length ? P.map(k => W.WHATIF[k][0]).join(' ＋ ') : '選ばない（いつもの始まり）';
  const s0 = W.startExtra; W.startExtra = c => `${s0 ? s0(c) : ''}<h3>もしも（2枚まで）</h3><details class="wif0"><summary><b id="wfl">${line()}</b></summary><p class="d">歴史の出発点を変える。選ぶと、AIの進み方は「自由」になる。</p><button class="wsub" data-a="wifr">くじで1枚引く</button><div id="wfb">${body()}</div></details>`;
  const draw = () => { const b = document.querySelector('#wfb'); if (b) { b.innerHTML = body(); document.querySelector('#wfl').textContent = line(); } };
  ACT.wif = k => { const i = P.indexOf(k); if (i >= 0) P.splice(i, 1); else { if (P.length >= 2) P.shift(); P.push(k); } draw(); }; ACT.wifr = () => { const L = Object.keys(W.WHATIF); P.splice(0, 9, L[Math.floor(Math.random() * L.length)]); draw(); };
  const pk = ACT.pick; ACT.pick = t => { pk(t); const b = document.querySelector('#wcard .wbig'); if (P.length && b) b.insertAdjacentHTML('beforebegin', `<p class="wfp"><b>もしも</b>　${line()}</p>`); };
  const bg = ACT.begin; ACT.begin = t => { bg(t); P.length = 0; };
  const m0 = W.menuExtra; W.menuExtra = () => { const L = U.S.sg?.wi; return `${L ? `<div class="wr"><span><strong>この世界の「もしも」</strong><small>${L.map(k => W.WHATIF[k][0]).join('、')}</small></span></div>` : ''}${m0 ? m0() : ''}`; };
  const st = document.createElement('style'); st.textContent = '.wif0{border:1px solid #3a4f5c;border-radius:12px;padding:0 12px;margin:4px 0 8px}.wif0 summary{min-height:48px;display:flex;align-items:center;cursor:pointer}.wif0 summary:after{content:"▾";margin-left:auto}.wif[aria-pressed=true]{outline:2px solid #f2b632}.wfx{display:inline-block;margin-top:4px;font-size:12.5px;color:#f2b632}.wfp{border-left:3px solid #f2b632;padding:4px 10px}'; document.head.append(st);
})(window.WM);
