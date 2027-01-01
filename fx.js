// 効果音(端末内で合成)・振動・演出の強さ・設定・BGMの切り替え(曲は music.js)
window.FXKIT = (() => {
  const KEY = 'houi1939-settings', calm = matchMedia('(prefers-reduced-motion:reduce)').matches; let set = { sound: true, buzz: true, fx: calm ? 0 : 2, bgm: 30 }, ac = null; const MU = window.MUSIC;
  try { set = { ...set, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { }
  const apply = () => { document.documentElement.dataset.fx = set.fx; }; apply();
  function change(k, v) { set[k] = v; apply(); try { localStorage.setItem(KEY, JSON.stringify(set)); } catch { } if (k === 'bgm') MU?.setVol(v); }
  MU?.setVol(set.bgm);
  function wake() { if (!set.sound && !set.bgm) return; try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume().catch(() => { }); MU?.attach(ac); } catch { } } for (const k of ['pointerdown', 'pointerup', 'click', 'keydown']) document.addEventListener(k, wake, { passive: true }); document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => { }); else ac.resume().catch(() => { }); });
  // f:高さ t:開始 d:長さ g:音量 w:波形 to:終わりの高さ
  function tone(f, t, d, g = .12, w = 'sine', to) { const o = ac.createOscillator(), a = ac.createGain(), s = ac.currentTime + t; o.type = w; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + d); a.gain.setValueAtTime(.0001, s); a.gain.exponentialRampToValueAtTime(g, s + .012); a.gain.exponentialRampToValueAtTime(.0001, s + d); o.connect(a).connect(ac.destination); o.start(s); o.stop(s + d + .03); }
  function hiss(t, d, g, f) { const n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = b; q.type = 'lowpass'; q.frequency.value = f; a.gain.value = g; s.connect(q).connect(a).connect(ac.destination); s.start(ac.currentTime + t); }
  const S = {
    select: () => tone(620, 0, .06, .06, 'triangle'), order: () => { tone(420, 0, .08, .09, 'triangle'); tone(630, .07, .1, .09, 'triangle'); }, battle: () => { hiss(0, .22, .3, 420); hiss(.13, .2, .2, 300); }, take: () => { tone(330, 0, .12, .08, 'triangle'); tone(495, .09, .2, .08, 'triangle'); },
    pocket: () => { [392, 523, 659, 784].forEach((f, i) => tone(f, i * .13, .2, .1, 'triangle')); hiss(.56, .4, .5, 220); tone(98, .56, .6, .28); tone(1046, .58, .7, .09); }, // 輪が閉じるまで上がり、低い一打で締める
    stamp: () => { tone(120, 0, .16, .3, 'sine', 58); hiss(0, .1, .35, 900); },
    paper: () => { hiss(0, .16, .16, 3200); hiss(.12, .2, .12, 2400); },
    cut: () => { tone(300, 0, .14, .1, 'square', 210); tone(300, .2, .16, .1, 'square', 200); }, alert: () => { tone(220, 0, .35, .12, 'sawtooth', 165); }, win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, i * .16, .45, .1, 'triangle')), lose: () => [330, 277, 220].forEach((f, i) => tone(f, i * .22, .5, .12))
  };
  const sfx = n => { if (!set.sound || !ac || ac.state !== 'running') return; try { S[n](); } catch { } }, buzz = p => { if (set.buzz) try { navigator.vibrate?.(p); } catch { } };
  // 場面: title(題・準備) / calm / winter / tense / war / end。e は環境音 wind・guns
  const bgm = (k, e) => MU?.play(k, e);
  // 赤い判子: 地図の入れ物 box の (x, y) に押す。at を渡すと、地図を動かしても付いていく
  function stamp(box, x, y, t, sub = '', at) {
    if (!box) return null; box.querySelectorAll('.stmp').forEach(e => e.remove()); if (!document.querySelector('#stmpcss')) { const c = document.createElement('style'); c.id = 'stmpcss'; c.textContent = '.stmp{position:absolute;left:0;top:0;width:132px;height:132px;margin:-66px 0 0 -66px;pointer-events:none;z-index:6}.stmp svg{width:100%;height:100%;display:block;transform:rotate(-9deg);animation:stp .26s cubic-bezier(.3,0,.9,.5) both,sto .5s 2.1s ease-in forwards}@keyframes stp{from{transform:rotate(-17deg) scale(2.5);opacity:0}70%{opacity:1}to{transform:rotate(-9deg) scale(1);opacity:.94}}@keyframes sto{to{opacity:0}}[data-fx="0"] .stmp svg{animation:none;opacity:.94}'; document.head.append(c); }
    const d = document.createElement('div'), esc = s => String(s).replace(/[&<>"]/g, ''), r = n => { const v = Math.sin(n * 91.7 + t.length) * 43758.5; return v - Math.floor(v); }; d.className = 'stmp'; d.setAttribute('role', 'status'); d.setAttribute('aria-label', `${t} ${sub}`);
    const chip = Array.from({ length: 46 }, (_, i) => `<circle cx="${(r(i) * 132).toFixed(1)}" cy="${(r(i + 99) * 132).toFixed(1)}" r="${(.5 + r(i + 7) ** 3 * 2.6).toFixed(1)}"/>`).join(''), ss = esc(sub), fs = Math.min(13, 104 / Math.max(1, ss.length));
    d.innerHTML = `<svg viewBox="0 0 132 132" aria-hidden="true"><defs><mask id="stmpm"><rect width="132" height="132" fill="#fff"/><g fill="#000">${chip}</g></mask></defs><g mask="url(#stmpm)"><rect x="7" y="23" width="118" height="86" rx="5" fill="#fff6ecd0" stroke="#c0161a" stroke-width="5"/><rect x="13.500" y="29.500" width="105" height="73" rx="2" fill="none" stroke="#c0161a" stroke-width="1.500"/><text x="66" y="73" text-anchor="middle" font-size="40" font-weight="900" fill="#c0161a" letter-spacing="3">${esc(t)}</text><path d="M20 82h92" stroke="#c0161a" stroke-width="1.500"/><text x="66" y="96" text-anchor="middle" font-size="${fs}" font-weight="700" fill="#c0161a">${ss}</text></g></svg>`;
    const put = () => { const p = at ? at() : [x, y]; d.style.transform = `translate(${p[0]}px,${p[1]}px)`; }; put(); box.append(d); const t0 = performance.now(), loop = () => { if (!d.isConnected) return; if (performance.now() - t0 > 2650) return d.remove(); put(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); setTimeout(() => d.remove(), 2900); sfx('stamp'); return d;
  }
  return { set, change, stamp, sfx, buzz, bgm, names: Object.keys(S) };
})();
