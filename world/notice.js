// 知らせの量: 多め / ふつう / 少なめ。札にしないものは、おまかせの答えで済ませて年表へ送る
(W => {
  W.NOTE = [['more', '多め', '全ての知らせを札で出す'], ['norm', 'ふつう', '新聞は自国の大事件だけ。将軍の功績は半年に1度まで'], ['few', '少なめ', '札にするのは戦争の判断だけ。他はおまかせで決めて年表へ']];
  // 戦争の判断に関わるもの
  const WAR = q => ['call', 'guar', 'ulti', 'dip', 'pl', 'duel', 'guard'].includes(q.k) || q.k === 'sg' && ['clash', 'quit', 'nuke', 'proj', 'pend'].includes(q.e) || q.k === 'era' && ['proxy', 'ally'].includes(q.e);
  W.noteWar = WAR;
  W.notice = G => {
    const S = G.S; G.noteLv = () => S.sg?.nt || 'norm'; G.setNote = v => { G.sg().nt = v; };
    const quiet = q => { const v = G.noteLv(); if (v === 'more' || WAR(q)) return false; if (v === 'few') return true; const c = G.sg().nc ??= {}; if (q.k === 'np') { const u = S.sg.np?.L.at(-1); return !(u && u.s === 'o' && ['war', 'fall', 'end', 'cap'].includes(u.k)); } if (q.k === 'sg' && q.e === 'merit') { if ((c.merit || 0) > S.day) return true; c.merit = S.day + 180; } return false; };
    const a0 = G.ask; G.ask = q => { if (!quiet(q)) return a0(q); const h = G.halt; q.i = (S.qid = (S.qid || 0) + 1); q.d = S.day; S.ask.push(q); const n = S.log.length; G.answer(q.i, q.u || 0); G.halt = h; if (q.k !== 'np') { if (S.log.length === n && q.k === 'mark') G.log(`${q.y}年の節目を迎えた。評価は年表の「いまの評価」で見られる`, 'pol', [S.me]); (S.sg.nd ??= []).push(S.day); if (S.sg.nd.length > 40) S.sg.nd.shift(); } };
  };
  if (typeof module !== 'undefined') module.exports = W;
})(typeof window === 'undefined' ? globalThis.WM : window.WM);
