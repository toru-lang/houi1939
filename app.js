// 専用アプリ版だけの部品: 圏外の準備の表示、追加ボタン、更新、記録の保護
window.HOUI_APP = 1;
(() => {
  const bar = document.createElement('div'); bar.id = 'appbar'; bar.hidden = true; bar.setAttribute('role', 'status'); const st = document.createElement('style'); st.textContent = '#appbar{position:fixed;left:12px;right:12px;top:calc(10px + env(safe-area-inset-top));margin:auto;max-width:480px;z-index:55;display:flex;gap:10px;align-items:center;justify-content:space-between;background:#f3f5f0;color:#14212a;border-radius:14px;padding:8px 8px 8px 14px;font-size:14px;box-shadow:0 6px 24px #000a}#appbar[hidden]{display:none}#appbar button{min-height:44px;padding:0 14px;border-radius:10px;background:#1f5f8b;color:#fff;font-weight:700;white-space:nowrap}';
  document.head.append(st); document.body.append(bar); let tm; const show = (t, b, f, ms) => { clearTimeout(tm); bar.textContent = ''; const s = document.createElement('span'); s.textContent = t; bar.append(s); if (b) { const x = document.createElement('button'); x.textContent = b; x.onclick = f; bar.append(x); } bar.hidden = false; if (ms) tm = setTimeout(() => { bar.hidden = true; }, ms); };
  const alone = matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches; let ask = null;
  const invite = () => { if (ask && !alone) show('ホーム画面に置くと、全画面で遊べる', '追加する', async () => { const a = ask; ask = null; bar.hidden = true; a.prompt(); }, 15000); };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; if (navigator.serviceWorker?.controller) invite(); });
  if (alone) navigator.storage?.persist?.();
  if (!('serviceWorker' in navigator)) return; const first = !navigator.serviceWorker.controller; let go = false;
  navigator.serviceWorker.addEventListener('message', e => { if (!first || !e.data?.of) return; if (e.data.n < e.data.of) show(`圏外でも遊べるように準備中 ${Math.round(e.data.n / e.data.of * 100)}%`); });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (go) return location.reload(); if (first) { show('準備ができた。圏外でも遊べる', 0, 0, 4000); setTimeout(invite, 4200); } });
  const ready = w => show('新しい版がある。記録はそのまま残る', '更新する', () => { go = true; w.postMessage('go'); }, 20000);
  navigator.serviceWorker.register('sw.js').then(r => { if (r.waiting && !first) ready(r.waiting); r.addEventListener('updatefound', () => { const w = r.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) ready(w); if (w.state === 'redundant' && first) show('圏外の準備が途中で止まった。通信のよい所で開き直して', 0, 0, 8000); }); }); }).catch(() => {});
})();
