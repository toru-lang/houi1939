// 装備の生産と在庫、研究、兵器設計。型ごとに、在庫の数と平均の質(世代)を持つ
(W => {
  W.X.eco = 1; const ES = W.ES = 3; // 1コマの師団は実際の約3個師団。必要な装備と兵員も3倍で数える
  // 名前, 1つの費用, 1工場が使う資源, 種別 m=軍需工場 d=造船所
  const E = (n, c, r, k = 'm', g = '陸') => ({ n, c, r, k, g }); W.EQ = { inf: E('歩兵装備', .5, { S: 2 }), sup: E('支援装備', 4, { S: 2, A: 1 }), art: E('火砲', 3.6, { S: 2, T: 1 }), at: E('対戦車砲', 4, { S: 2, T: 2 }), aa: E('対空砲', 4, { S: 2, A: 1 }), mot: E('輸送車両', 2.5, { S: 1, R: 1 }), lt: E('軽戦車', 11, { S: 2 }), mt: E('中戦車', 16, { S: 3, C: 1 }), ht: E('重戦車', 28, { S: 3, C: 2 }), spg: E('自走砲', 13, { S: 2, C: 1, T: 1 }), fig: E('戦闘機', 24, { A: 3, R: 1 }, 'm', '空'), cas: E('近接支援機', 23, { A: 2, R: 1 }, 'm', '空'), bom: E('爆撃機', 34, { A: 3, R: 1 }, 'm', '空'), str: E('重爆撃機', 60, { A: 4, R: 2 }, 'm', '空'), trn: E('輸送機', 30, { A: 2, R: 1 }, 'm', '空'), dd: E('駆逐艦', 1000, { S: 2 }, 'd', '海'), cr: E('巡洋艦', 3000, { S: 3, C: 1 }, 'd', '海'), bb: E('戦艦', 8500, { S: 4, C: 2 }, 'd', '海'), cv: E('空母', 7500, { S: 3, C: 1, A: 1 }, 'd', '海'), ss: E('潜水艦', 550, { S: 2 }, 'd', '海'), con: E('輸送船', 90, { S: 2 }, 'd', '海') };
  // 研究: id|名前|年|列,段|前提|効果   g:型:世代  u:型(解禁)  補正名:値
  const TR = {
    inf: ['歩兵', `i1|小銃の改良|1936|1,0||g:inf:1
i2|分隊機関銃|1938|1,1|i1|g:inf:2 atk_inf:3
i3|短機関銃と自動小銃|1941|1,2|i2|g:inf:3 atk_inf:3
i4|突撃火器|1944|1,3|i3|g:inf:4 atk_inf:4
i5|自動車化|1936|0,0||mot:10
i6|装甲兵車|1940|0,1|i5|u:mec
i7|山岳装備|1936|2,0||ter_mountain:8
i8|空挺の装備|1939|2,1|i7|u:para
i9|上陸用舟艇|1940|2,2|i8|inv:15
i10|寒冷地の装備|1939|3,1|i7|ter_arctic:10 ter_forest:4
i11|密林の装備|1941|3,2|i10|ter_jungle:12 ter_marsh:6
i12|歩兵の対戦車火器|1942|0,2|i6|def_inf:5`],
    sup: ['支援', `s1|工兵の資材|1936|0,0||u:eng def:1
s2|偵察車両|1936|1,0||u:rec
s3|野戦病院の車両|1937|2,0||u:hos
s4|整備中隊|1937|3,0||u:mnt
s5|通信機の配備|1938|0,1|s1|u:sig rec:3
s6|兵站中隊|1939|1,1|s2|u:log supu:3
s7|外科と輸血|1940|2,1|s3|mpl:12
s8|戦場での回収|1940|3,1|s4|rec:4
s9|統合された支援|1942|1,2|s5/s6|supu:5 rec:4 atk:2`],
    art: ['砲兵', `a1|榴弾砲の改良|1936|0,0||g:art:1
a2|射撃の統制|1938|0,1|a1|g:art:2 atk_art:4
a3|長射程の砲|1941|0,2|a2|g:art:3 atk_art:4
a4|ロケット砲|1942|0,3|a3|atk_art:6 atk:2
a5|対戦車砲|1936|1,0||g:at:1
a6|長砲身の対戦車砲|1940|1,1|a5|g:at:2
a7|徹甲弾の革新|1942|1,2|a6|g:at:3
a8|対空砲|1936|2,0||g:aa:1 aad:4
a9|高射指揮装置|1940|2,1|a8|g:aa:2 aad:6
a10|近接信管|1943|2,2|a9|g:aa:3 aad:8 atk_art:4
a11|自走砲|1941|3,1|a1|u:spg g:spg:1
a12|自走砲の改良|1943|3,2|a11|g:spg:2`],
    arm: ['装甲', `t1|軽戦車の改良|1936|0,0||g:lt:1
t2|快速の軽戦車|1938|0,1|t1|g:lt:2
t3|偵察戦車|1941|0,2|t2|g:lt:3
t4|中戦車|1938|1,1|t1|u:mt g:mt:1
t5|長砲身の中戦車|1941|1,2|t4|g:mt:2 atk_arm:3
t6|傾斜装甲の中戦車|1943|1,3|t5|g:mt:3 atk_arm:3
t7|重戦車|1940|2,1|t1|u:ht g:ht:1
t8|重戦車の改良|1942|2,2|t7|g:ht:2
t9|決戦用の重戦車|1944|2,3|t8|g:ht:3
t10|戦車の無線機|1939|3,1|t1|atk_arm:5 plan:3
t11|懸架装置と変速機|1941|3,2|t10|spd:4`],
    air: ['航空', `f1|全金属の戦闘機|1936|0,0||g:fig:1
f2|高速戦闘機|1939|0,1|f1|g:fig:2
f3|改良型の戦闘機|1942|0,2|f2|g:fig:3
f4|噴射推進|1945|0,3|f3|g:fig:4
f5|急降下爆撃機|1936|1,0||g:cas:1
f6|襲撃機|1940|1,1|f5|g:cas:2
f7|重武装の支援機|1943|1,2|f6|g:cas:3
f8|双発爆撃機|1936|2,0||g:bom:1
f9|改良型の爆撃機|1940|2,1|f8|g:bom:2
f10|四発の重爆撃機|1939|3,1|f8|u:str g:str:1
f11|高高度の重爆撃機|1943|3,2|f10|g:str:2 bomb:10
f12|増槽と航続距離|1941|2,2|f9|air:5 bomb:5`],
    nav: ['海軍', `n1|駆逐艦の改良|1936|0,0||g:dd:1
n2|艦隊駆逐艦|1940|0,1|n1|g:dd:2
n3|巡洋艦の改良|1936|1,0||g:cr:1
n4|新型の戦艦|1939|1,1|n3|g:bb:1
n5|射撃レーダーの戦艦|1942|1,2|n4|g:bb:2
n6|艦隊空母|1938|2,1|n3|g:cv:1
n7|装甲空母|1941|2,2|n6|g:cv:2 nav:4
n8|航洋潜水艦|1937|3,0||g:ss:1
n9|長距離潜水艦|1940|3,1|n8|g:ss:2 sub:8
n10|水中高速潜水艦|1944|3,2|n9|g:ss:3 sub:12
n11|探信儀と爆雷|1938|0,2|n2|asw:12
n12|護衛空母と哨戒機|1942|0,3|n11|asw:15`],
    ind: ['工業', `d1|工作機械|1936|0,0||ecap:8 out:3
d2|流れ作業|1938|0,1|d1|ecap:8 out:5
d3|精密な工作機械|1940|0,2|d2|ecap:8 out:5
d4|自動化の工程|1943|0,3|d3|ecap:10 out:6
d5|建設機械|1936|1,0||build:10
d6|鉄骨と鉄筋|1938|1,1|d5|build:10
d7|規格化した工法|1941|1,2|d6|build:12
d8|工場の集中|1937|2,0||slots:15 out:3
d9|工場の分散|1940|2,1|d8|slots:15 ind_def:20
d10|大規模な工業団地|1943|2,2|d9|slots:20 out:4
d11|採掘の近代化|1936|3,0||res:8
d12|人造石油|1938|3,1|d11|oil:12
d13|合成ゴム|1939|3,2|d12|rub:12
d14|製錬の改良|1941|3,3|d13|res:12 oil:12 rub:10`],
    elc: ['電子', `e1|機械式の計算機|1936|1,0||rsch:4
e2|計算機の改良|1939|1,1|e1|rsch:5 dec:10
e3|電子計算機|1943|1,2|e2|rsch:7 dec:20
e4|無線機|1936|0,0||plan:4 rec:3
e5|レーダー網|1938|0,1|e4|aad:12 air:4
e6|機上レーダー|1941|0,2|e5|aad:8 asw:10 bomb:5
e7|暗号機|1937|2,0||csec:10
e8|暗号解読班|1939|2,1|e7|dec:20 spy:5
e9|高度な暗号|1942|2,2|e8|csec:15 dec:15`],
    doc: ['陸軍の教義', `l1|機動の教義|1937|0,0||atk_arm:6 spd:4|l5,l9
l2|装甲の槍先|1939|0,1|l1|atk_arm:8 atk_mot:6
l3|任務による指揮|1941|0,2|l2|rec:8 plan:5
l4|全縦深の突破|1943|0,3|l3|atk:6 orgd:6
l5|火力の教義|1937|1,0||atk_art:8 atk:2|l1,l9
l6|集中砲撃|1939|1,1|l5|atk_art:8 atk_inf:3
l7|空と地上の連携|1941|1,2|l6|cas:12 atk:3
l8|圧倒的な火力|1943|1,3|l7|atk:7 supu:4
l9|人海の教義|1937|2,0||con:1 def_inf:5|l1,l5
l10|浸透戦術|1939|2,1|l9|atk_inf:6 orgd:5
l11|大規模な動員|1941|2,2|l10|con:1.5 train:12
l12|波状攻撃|1943|2,3|l11|atk_inf:7 rec:6`],
    dsa: ['海空の教義', `o1|艦隊決戦|1937|0,0||nav:8|o4
o2|戦列の砲撃|1939|0,1|o1|nav:8
o3|制海の艦隊|1942|0,2|o2|nav:8 inv:8
o4|海上交通の戦い|1937|1,0||sub:12 asw:6|o1
o5|群狼戦術|1939|1,1|o4|sub:15
o6|機動部隊|1942|1,2|o4/o2|nav:10 asw:8
o7|戦場の制空|1937|2,0||air:6 cas:8|o10
o8|編隊の戦術|1939|2,1|o7|air:8
o9|密接な支援|1942|2,2|o8|cas:15 air:4
o10|戦略爆撃の教義|1937|3,0||bomb:12 aad:5|o7
o11|護衛戦闘機|1941|3,1|o10|air:10 bomb:8
o12|昼夜の爆撃|1943|3,2|o11|bomb:18`]
  };
  W.TREE = {}; W.TECH = {}; for (const b in TR) { W.TREE[b] = { n: TR[b][0], L: TR[b][1].split('\n').map(l => { const [id, n, y, xy, req, fx, ex] = l.split('|'), [x, y2] = xy.split(',').map(Number); return W.TECH[id] = { id, n, yr: +y, x, y: y2, req: req ? [req.split('/')] : [], ex: ex ? ex.split(',') : [], fx: fx.split(' ').map(q => q.split(':')), b }; }) }; }
  W.MN.slots = '工場を建てられる数'; W.MN.rub = '合成ゴム'; W.MN.mot = '自動車化部隊の攻撃'; W.MN.ind_def = '工場の爆撃耐性'; W.MN.ter_mountain = '山岳での戦い'; W.MN.ter_arctic = '寒冷地での戦い'; W.MN.ter_forest = '森林での戦い'; W.MN.ter_jungle = '密林での戦い'; W.MN.ter_marsh = '湿地での戦い'; W.MN.lawc = '法律の費用減'; W.MN.advc = '任命の費用減';
  const UN = { mec: '機械化歩兵', para: '空挺作戦', eng: '工兵中隊', rec: '偵察中隊', hos: '野戦病院', mnt: '整備中隊', sig: '通信中隊', log: '兵站中隊' }; W.techWords = t => t.fx.map(([a, b, c]) => a === 'g' ? `${W.EQ[b].n}の第${+c + 1}世代` : a === 'u' ? `${UN[b] || W.EQ[b]?.n}が使える` : W.fx({ [a]: +b })[0]);
  // 実在の兵器名(世代順)。写真のある兵器とは名前でつながる
  const NM = { GER: { inf: 'Kar98k|MG34・Kar98k|MG42・MP40|G43|StG44', lt: 'I号戦車|II号戦車|38(t)戦車|ルクス', mt: 'III号戦車|III号戦車・IV号戦車|IV号戦車（長砲身）|パンター', ht: '試作重戦車|ティーガーI|ティーガーI 改良型|ティーガーII', art: '7.7cm野砲|10.5cm leFH 18|15cm sFH 18|改良型 leFH 18/40', at: '3.7cm Pak 36|3.7cm Pak 36|5cm Pak 38|7.5cm Pak 40', aa: '2cm Flak|88mm高射砲|88mm高射砲 36型|88mm高射砲 41型', fig: 'He 51|メッサーシュミット Bf 109|Bf 109 F|Fw 190|Me 262', cas: 'Hs 123|Ju 87|Ju 87 D|Hs 129', bom: 'Do 17|He 111|Ju 88', str: 'Ju 89|Fw 200|He 177', ss: 'II型|VII型|VIIC型|XXI型', bb: '装甲艦ドイッチュラント級|戦艦ビスマルク級|H級' },
    ENG: { inf: 'SMLE小銃|ブレン軽機関銃|ステンと小銃No.4|ステンとブレン|EM-1', lt: 'Mk.VI軽戦車|A13巡航戦車|クルセーダー|テトラーク', mt: 'A9巡航戦車|クルセーダー|シャーマン|クロムウェル', ht: 'マチルダI|マチルダII|チャーチル|ブラックプリンス', art: '18ポンド砲|25ポンド砲|25ポンド砲 改良型|5.5インチ砲', at: '2ポンド砲|2ポンド砲|6ポンド砲|17ポンド砲', fig: 'グラディエーター|ハリケーン|スピットファイア|スピットファイア Mk.IX|ミーティア', cas: 'バトル|ハリケーン地上攻撃型|タイフーン|テンペスト', bom: 'ブレニム|ウェリントン|モスキート', str: 'スターリング|ハリファックス|ランカスター', bb: 'クイーン・エリザベス級|キング・ジョージ5世級|ヴァンガード' },
    FRA: { inf: 'ルベル小銃|MAS-36|MAS-36とFM24/29|MAS-40|MAS-44', lt: 'ルノーFT|ルノーR35|ホチキスH39|AMX-38', mt: 'ルノーD2|ソミュアS35|SARL 42|ARL 44', ht: 'シャール2C|シャールB1 bis|B1 ter|ARL 44重', art: '75mm野砲 Mle1897|105mm榴弾砲|155mm GPF|105mm改良型', at: '25mm対戦車砲|25mm対戦車砲|47mm対戦車砲|75mm対戦車砲', fig: 'D.510|MS.406|D.520|VB.10', bom: 'MB.200|LeO 45|LeO 45改', bb: 'ブルターニュ級|リシュリュー級|アルザス級' },
    SOV: { inf: 'モシン・ナガン|DP機関銃とモシン|PPSh-41|PPS-43|SKS', lt: 'T-26|T-26|BT-7|T-70', mt: 'T-28|T-34|T-34/76|T-34-85 中戦車', ht: 'T-35|KV-1|KV-85|IS-2', spg: 'SU-5|SU-76|SU-122', art: '76mm野砲|122mm榴弾砲 M-30|76mm野砲 ZiS-3|152mm D-1', at: '37mm 1-K|45mm 53-K|45mm M-42|57mm ZiS-2', fig: 'I-15|I-16|Yak-1|La-5FN|MiG-9', cas: 'R-5|Su-2|Il-2|Il-10', bom: 'TB-3|SB|Pe-2', bb: 'ガングート級|ソビエツキー・ソユーズ級' },
    USA: { inf: 'M1903小銃|M1ガーランド|M1とBAR|M1とM3|M2カービン', lt: 'M1戦闘車|M2軽戦車|M3スチュアート|M24チャーフィー', mt: 'M2中戦車|M3リー|M4シャーマン|M4A3E8', ht: 'M6試作|M6重戦車|M26試作|M26パーシング', spg: 'T3|M7プリースト|M40', art: '75mm M1897|105mm M2|155mm M1|8インチ M1', at: '37mm M3|37mm M3|57mm M1|76mm M5', fig: 'P-26|P-36|P-40|P-51|P-80', cas: 'A-17|SBD|A-36|P-47', bom: 'B-10|B-18|B-25', str: 'B-15|B-17 爆撃機|B-29', cv: 'レキシントン級|ヨークタウン級|エセックス級', bb: 'テネシー級|ノースカロライナ級|アイオワ級' },
    JAP: { inf: '三八式歩兵銃|九六式軽機と三八式|九九式小銃|一〇〇式短機関銃|四式自動小銃', lt: '八九式|九五式軽戦車|九八式軽戦車|二式軽戦車', mt: '八九式中戦車|九七式中戦車|一式中戦車|三式中戦車', ht: '九五式重戦車|四式中戦車|五式中戦車|試製重戦車', art: '三八式野砲|九一式榴弾砲|九六式榴弾砲|機動九〇式', at: '九四式37mm砲|九四式37mm砲|一式47mm砲|試製57mm砲', fig: '九五式艦戦|九七式戦闘機|零式艦上戦闘機|四式戦闘機|橘花', cas: '九四式艦爆|九九式艦爆|九九式襲撃機|彗星', bom: '九三式重爆|九七式重爆|一式陸攻', cv: '赤城・加賀|翔鶴型|大鳳', bb: '長門型|大和型|超大和型', ss: '海大型|巡潜型|伊号改良型|伊201型' },
    ITA: { inf: 'カルカノ小銃|ブレダM30とカルカノ|ベレッタM38|M1とカルカノ|試作自動小銃', lt: 'CV-33|L3/35|L6/40|L6改', mt: 'M11/39|M13/40|M15/42|P26/40', art: '75/27野砲|75/18榴弾砲|90/53砲|149/40砲', fig: 'CR.32|G.50|MC.202|G.55|試作噴射機', bom: 'SM.81|SM.79|Z.1007', bb: 'カイオ・ドゥイリオ級|リットリオ級|改リットリオ級' },
    CHI: { inf: '漢陽88式|中正式歩槍|中正式とZB26|トンプソン|M1' } };
  W.eqName = (t, e, g) => { if (g > (NM[t]?.[e] ? Math.max(3, NM[t][e].split('|').length - 1) : 4)) return `${W.EQ[e].n} ${g + 1}型`; const L = NM[t]?.[e]?.split('|'), p = ['旧式の', '', '改良型の', '新型の', '最新の'][g] ?? ''; return L ? L[Math.min(g, L.length - 1)] : p + W.EQ[e].n; };
  W.DSG = { t: { of: ['lt', 'mt', 'ht', 'spg'], S: { a: '火力', m: '装甲', v: '機動', r: '信頼性' } }, a: { of: ['fig', 'cas', 'bom', 'str'], S: { a: '武装', m: '防弾', v: '速度', r: '航続距離' } }, n: { of: ['dd', 'cr', 'bb', 'cv', 'ss'], S: { a: '兵装', m: '装甲', v: '速力', r: '対空・対潜' } } };
  const GQ = [1, 1.18, 1.42, 1.7, 2]; const lineEq = e => W.EQ[e].k;
  W.X.init.push((G, n, born) => { const q = W.NAT[n.t], S = G.S, y = S.start; n.tech = {}; n.rs1 = []; n.gen = {}; n.un = {}; n.st = {}; n.lines = []; n.ds = {}; n.autoP = true; n.autoR = false; const lim = born ? G.year() - 1 : y === 1939 ? 1939 : W.MAJOR.includes(n.t) ? 1935 : 1935; for (const id in W.TECH) { const T = W.TECH[id]; if (T.yr <= lim && !T.ex.length && (W.MAJOR.includes(n.t) || T.yr < 1938 && T.x < 2)) G.learn(n, T, 1); } if (W.MAJOR.includes(n.t) && n.t !== 'CHI' && y === 1936) for (const i of ['i1', 'a1', 'd1', 'f1', 'n1', 'n3', 'a5']) G.learn(n, W.TECH[i], 1); for (const e in W.EQ) n.st[e] = { n: ({ inf: 1500, sup: 60, art: 70, at: 20, aa: 20, mot: 120 }[e] || 0) * (W.MAJOR.includes(n.t) ? 2 : .4), q: n.gen[e] || 0 }; const [a, b, c] = q.air; if (!born) { n.air0 = { fig: a, bom: b, cas: c }; n.nav = { dd: q.nav[0], cr: q.nav[1], bb: q.nav[2], cv: q.nav[3], ss: q.nav[4], con: 10 + q.nav.reduce((x, y) => x + y, 0) }; const k = y === 1939 ? 1.5 : 1; for (const e in n.air0) n.air0[e] = Math.round(n.air0[e] * k * (W.MAJOR.includes(n.t) ? 1.4 : 1)); } else { n.air0 = { fig: 5, bom: 0, cas: 0 }; n.nav = { dd: 0, cr: 0, bb: 0, cv: 0, ss: 0, con: 2 }; } n.navq = {}; });
  W.X.mod.push((G, n, add) => { for (const id in n.tech || {}) for (const [a, b] of W.TECH[id].fx) if (a !== 'g' && a !== 'u') add(a === 'mot' ? 'atk_mot' : a, +b); });
  W.tech = G => {
    const S = G.S, N = G.N, M = G.M; let st = 0;
    G.learn = (n, T, quiet) => { if (n.tech[T.id]) return; n.tech[T.id] = 1; for (const [a, b, c] of T.fx) { if (a === 'g') n.gen[b] = Math.max(n.gen[b] || 0, +c); if (a === 'u') n.un[b] = 1; } if (!quiet) { G.dirty(n.t); for (const l of n.lines) if (T.fx.some(f => f[0] === 'g' && f[1] === l.e)) l.eff *= .8; if (n.t === S.me) { G.news(`研究「${T.n}」が完了`, 'good'); G.stop(`研究「${T.n}」が完了`); } } };
    G.techOk = (t, T) => { const n = N(t); if (n.tech[T.id]) return '研究済み'; const x = T.ex.find(e => n.tech[e] || n.rs1.some(r => r.id === e)); if (x) return `「${W.TECH[x].n}」を選んだため研究できない`; for (const g of T.req) if (!g.some(e => n.tech[e])) return `先に「${g.map(e => W.TECH[e].n).join('」か「')}」`; return null; };
    const bk = b => ({ dsa: 'doc', sup: 'sup' }[b] || b); G.techDays = (t, T) => { const n = N(t), ah = Math.max(0, T.yr - G.year()); return Math.round((T.yr < 1938 ? 120 : 145) * (1 + ah * 1) / (1 + M(t, 'rsch') / 100) * (n.rb?.[bk(T.b)] > 0 ? .5 : 1)); };
    G.research = (t, id) => { const n = N(t), T = W.TECH[id]; if (n.rs1.length >= n.rs || G.techOk(t, T) || n.rs1.some(r => r.id === id)) return false; const d = G.techDays(t, T); if (n.rb?.[bk(T.b)] > 0) n.rb[bk(T.b)]--; n.rs1.push({ id, d, p: 0 }); return true; };
    G.pickTech = t => { const n = N(t), y = G.year(), mj = W.MAJOR.includes(t); const L = Object.values(W.TECH).filter(T => !G.techOk(t, T) && !n.rs1.some(r => r.id === T.id)).map(T => [T, -Math.max(0, T.yr - y) * 3 + ({ ind: 2.2, elc: 1.2, inf: 1.6, doc: 1.3, art: .9, sup: .9, arm: mj ? .9 : -1, air: mj ? .8 : -.2, nav: n.nav?.dd > 6 ? .3 : -2, dsa: mj ? .3 : -1.5 }[T.b]) + (n.rb?.[bk(T.b)] > 0 ? 1.5 : 0) + (T.id === 'd1' || T.id === 'e1' ? 1.5 : 0) + G.rnd() * 1.6 - (n.rs1.some(r => W.TECH[r.id].b === T.b) ? 1 : 0)]).sort((a, b) => b[1] - a[1]); if (L[0] && L[0][0].yr - y < (W.AHEAD || 2.2)) return G.research(t, L[0][0].id); return false; };
    // 装備の質: 在庫と師団が持つ平均の世代に、設計の配分を掛ける
    G.gq = g => { if (g > 4) return 2 + .9 * (1 - .87 ** (g - 4)); const a = Math.floor(g), b = Math.min(4, a + 1); return GQ[a] + (GQ[b] - GQ[a]) * (g - a); };
    G.q = (t, e) => { const n = N(t), s = n.st?.[e], b = G.gq(s ? s.q : 0), d = n.ds?.[e]?.p || {}; return { a: b * (1 + (d.a || 0) * .06), d: b * (1 + (d.m || 0) * .03), r: b * (1 + (d.a || 0) * .03 + (d.m || 0) * .03), v: 1 + (d.v || 0) * .05, m: b * (1 + (d.m || 0) * .09), p: b * (1 + (d.a || 0) * .07) }; };
    G.techKey = t => { const n = N(t); return n.tk ??= 'x' + ['inf', 'art', 'at', 'aa', 'mot', 'lt', 'mt', 'ht', 'spg'].map(e => (n.st?.[e]?.q || 0).toFixed(1) + (n.ds?.[e] ? JSON.stringify(n.ds[e].p) : '')).join(); };
    G.ecost = (t, e) => { const d = N(t).ds?.[e]?.p, s = d ? Object.values(d).reduce((a, b) => a + b, 0) : 0; return W.EQ[e].c * (1 + Math.min(4, N(t).gen[e] || 0) * .08 + (1 - .93 ** Math.max(0, (N(t).gen[e] || 0) - 4)) * .5) * (1 + s * .035 - (d?.r || 0) * .035); };
    G.design = (t, e, p, nm) => { const n = N(t); if (Object.values(p).reduce((a, b) => a + b, 0) > Math.min(14, 5 + (n.gen[e] || 0))) return false; n.ds[e] = { p: { ...p }, n: nm }; n.lines.forEach(l => { if (l.e === e) l.eff *= .75; }); n.tk = null; G.dirty(t); return true; };
    G.unlocked = (t, e) => !(e === 'mt' || e === 'ht' || e === 'spg' || e === 'str') || !!N(t).un[e];
    // 生産ライン
    G.lineF = (t, k) => N(t).lines.reduce((s, l) => s + (lineEq(l.e) === k ? l.f : 0), 0); G.ecap = t => .5 + M(t, 'ecap') / 100;
    G.addLine = (t, e, f = 1) => { const n = N(t); if (!G.unlocked(t, e)) return null; const l = { i: (n.lid = (n.lid || 0) + 1), e, f, eff: .12, p: 0 }; n.lines.push(l); return l; }; G.setLine = (t, i, e) => { const l = N(t).lines.find(x => x.i === i); if (l && l.e !== e && lineEq(l.e) === lineEq(e)) { l.eff = Math.max(.1, l.eff * (W.EQ[l.e].g === W.EQ[e].g ? .45 : .25)); l.e = e; l.p = 0; } };
    // 1つの装備に工場を集めすぎると、部品と工員が追いつかず、上乗せ分の効きが落ちる
    G.satAt = t => 6 + G.fac(t).mil * .15; G.sat = (t, l) => { const k = G.satAt(t); return lineEq(l.e) === 'd' || l.f <= k ? l.f : k + (l.f - k) * .4; };
    // 資源不足で落ちている割合と、その原因の資源。石油は生産ではなく、部隊の動きに効く
    G.lineLoss = (t, l) => { const r = W.EQ[l.e].r, sh = N(t).sh || {}; let v = 0, k = null; for (const x in r) if (r[x] > 0 && (sh[x] || 0) > v) { v = sh[x]; k = x; } return { v: v * .5, k }; };
    G.lineOut = (t, l) => { const d = lineEq(l.e) === 'd'; return G.sat(t, l) * (d ? 2.8 : 6.5) * l.eff * (1 + M(t, d ? 'dout' : 'out') / 100) * (1 - G.lineLoss(t, l).v) / G.ecost(t, l.e); };
    // 石油の需要: 平時は訓練分だけ。開戦すると1年かけて増える
    G.oilUse = t => G.atWar(t) ? .7 + .6 * Math.min(1, (N(t).wd || 0) / 360) : .22 + .18 * Math.min(1, S.tension / 60);
    G.need = t => { const o = { S: 0, A: 0, T: 0, C: 0, O: 0, R: 0 }, n = N(t); for (const l of n.lines) for (const k in W.EQ[l.e].r) o[k] += W.EQ[l.e].r[k] * l.f; let a = 0; for (const u of G.units(t)) { const k = G.kind(u); a += k === 'arm' ? 1.6 : k === 'mot' ? .8 : 0; } const pl = (n.air || []).reduce((s, x) => s + x.n, 0), sh = n.nav ? n.nav.dd * .1 + n.nav.cr * .3 + n.nav.bb * .8 + n.nav.cv * .8 : 0; o.O += (a + pl / 110 + sh) * G.oilUse(t); return o; };
    const put = (n, e, v, q) => { const s = n.st[e]; s.q = (s.q * Math.max(s.n, 1) + q * v) / (Math.max(s.n, 1) + v); s.n += v; }; G.stock = put;
    G.prodTick = (t, d) => { const n = N(t), f = G.fac(t), cap = G.ecap(t); for (const k of ['m', 'd']) { let left = k === 'm' ? f.mil : f.dock; for (const l of n.lines) if (lineEq(l.e) === k) { l.f = Math.min(l.f, left); left -= l.f; } } n.lines = n.lines.filter(l => l.f > 0 || t === S.me); for (const l of n.lines) { l.eff = Math.min(cap, l.eff + d * .0032 * (1.15 - l.eff / cap) * (cap / .5)); l.p += G.lineOut(t, l) * d; const v = Math.floor(l.p); if (v > 0) { l.p -= v; const g = n.gen[l.e] || 0; if (n.nav && l.e in n.nav) { const o = n.nav[l.e]; n.navq[l.e] = ((n.navq[l.e] || 0) * o + g * v) / (o + v); n.nav[l.e] += v; if (t === S.me && l.e !== 'con') G.news(`${W.eqName(t, l.e, g)}が${v}隻就役`, 'good'); } else put(n, l.e, v, g); n.tk = null; } } };
    // 師団への補充: 在庫から渡し、足りない分だけ充足率が下がる
    G.eqNeed = (t, tp) => { const s = G.tstat(t, N(t).tpl[tp]), o = {}; for (const e in s.eq) o[e] = s.eq[e] * ES; return o; };
    G.refit = t => { const n = N(t), us = G.units(t).filter(u => u.eq < .995 && !G.isSea(u.at) && u.sup > .2).sort((a, b) => (G.battles()[b.at] ? 1 : 0) - (G.battles()[a.at] ? 1 : 0) || a.eq - b.eq); for (const u of us) { const s = G.stats(u), d = Math.min(1 - u.eq, .3 * Math.max(.4, u.sup)); let w = 0, g = 0; for (const e in s.eq) { const v = s.eq[e] * ES * d, c = v * W.EQ[e].c, h = Math.min(v, n.st[e].n); n.st[e].n -= h; w += c; g += c * h / (v || 1); } u.eq = Math.min(1, u.eq + d * (w ? g / w : 1)); } };
    // 人的資源(千人)
    G.mpAll = t => { let p = 0; for (const i of G.own(t)) if (G.R(i).c === t) p += G.pop(i) * (G.isCore(t, i) ? 1 : .08); return p * 10 * Math.max(.5, M(t, 'con')); }; G.mpUse = t => { let s = N(t).lossM * ES * (1 - Math.min(60, M(t, 'mpl')) / 100); for (const u of G.units(t)) s += G.stats(u).mp * u.hp * ES; return s; }; G.mpLeft = t => Math.round(G.mpAll(t) - G.mpUse(t) - (N(t).garr || 0));
    G.heal = t => { let left = G.mpLeft(t); if (left < 5) return; for (const u of G.units(t)) { if (u.hp >= 1 || G.isSea(u.at) || u.sup < .2) continue; const d = Math.min(1 - u.hp, .12 * Math.max(.3, u.sup)), v = d * G.stats(u).mp * ES; if (v > left) break; left -= v; u.hp += d; u.xp = Math.max(.1, u.xp - d * .25); } };
    // AI(とおまかせ)の生産配分: 足りない装備に、費用の割合で工場を割り振る
    // おまかせ配分: まず歩兵装備・火砲・支援装備・対戦車砲・対空砲に下限を取り、車両と航空機には上限を設ける。その中で、足りない物に多く割り振る
    const BASE = { inf: .36, art: .25, sup: .16, at: .13, aa: .1 }, split = (L, f) => { const s = L.reduce((a, b) => a + b[1], 0) || 1, o = {}; L = L.slice().sort((a, b) => b[1] - a[1]).slice(0, f); let left = f; for (const [e, v] of L) { o[e] = Math.max(1, Math.floor(v / s * f)); left -= o[e]; } const by = L.map(([e, v]) => [e, v / s * f - o[e]]).sort((a, b) => b[1] - a[1]); for (let i = 0; left > 0 && by.length; i++, left--) o[by[i % by.length][0]]++; for (let i = L.length - 1; left < 0; i = i > 0 ? i - 1 : L.length - 1) if (o[L[i][0]] > 1 || L.every(x => o[x[0]] <= 1)) { o[L[i][0]]--; left++; } return o; };
    G.autoProd = t => { const n = N(t), f = G.fac(t), us = G.units(t), war = G.atWar(t), mj = W.MAJOR.includes(t); if (f.mil > 0) { const need = {}; for (const u of us) { const s = G.stats(u); for (const e in s.eq) need[e] = (need[e] || 0) + s.eq[e] * ES * (1 - u.eq + (war ? .12 : .06)); } const c = G.wantTpl?.(t); if (c != null) { const q = G.eqNeed(t, c); for (const e in q) need[e] = (need[e] || 0) + q[e] * Math.max(1, f.mil / 14); } for (const q of n.tq || []) { const s = G.eqNeed(t, q.tp); for (const e in s) need[e] = (need[e] || 0) + s[e] * (1 - q.eq); }
        const miss = e => Math.max(0, (need[e] || 0) - n.st[e].n) * W.EQ[e].c, sum = L => L.reduce((a, e) => a + miss(e), 0), VEH = ['mot', 'lt', 'mt', 'ht', 'spg'].filter(e => need[e] && G.unlocked(t, e)), bm = sum(Object.keys(BASE)), vm = sum(VEH);
        const air = f.mil >= 5 ? Math.max(1, Math.round(f.mil * (mj ? .24 : .12))) : 0, veh = VEH.length && f.mil >= 4 ? Math.max(1, Math.round(f.mil * (vm + bm > 0 ? G.clamp(vm / (vm + bm), .08, mj ? .28 : .2) : .12))) : 0;
        const base = Object.entries(BASE).map(([e, d]) => [e, (bm ? .5 * miss(e) / bm : 0) + (bm ? .5 : 1) * d * (n.st[e].n > (need[e] || 0) * 3 + 900 / W.EQ[e].c ? .4 : 1)]), A = [['fig', .5], ['cas', .24], ['bom', .2]]; if (n.un.str && (t === 'ENG' || t === 'USA')) A.push(['str', .4]); if (n.un.para && mj && n.st.trn.n < 60) A.push(['trn', .08]);
        assign(t, 'm', { ...split(base, f.mil - air - veh), ...split(VEH.map(e => [e, miss(e) + W.EQ[e].c * 3]), veh), ...split(A, air) }); }
      if (f.dock > 0) { const v = n.nav, sub = t === 'GER' || t === 'ITA', D = {}; const p = { dd: 3 - v.dd / 25, cr: 1.4 - v.cr / 20, bb: .8 - v.bb / 12, cv: (t === 'USA' || t === 'JAP' || t === 'ENG' ? 1.3 : .1) - v.cv / 14, ss: sub ? 3.4 : .9, con: v.con < 15 + f.dock ? 2.6 : v.con < 40 + f.dock * 3 ? 1.2 : .2 }; if (f.dock < 5) { p.bb = 0; p.cv = 0; } const s = Object.values(p).reduce((a, b) => a + Math.max(0, b), 0); let left = f.dock; for (const [e, x] of Object.entries(p).sort((a, b) => b[1] - a[1])) { if (x <= 0 || left < 1) continue; const c = Math.min(left, Math.max(1, Math.round(x / s * f.dock))); D[e] = c; left -= c; } assign(t, 'd', D); } };
    const assign = (t, k, want) => { const n = N(t), L = n.lines.filter(l => lineEq(l.e) === k); for (const l of L) { if (want[l.e] != null) { l.f = want[l.e]; delete want[l.e]; } else l.f = 0; } const idle = L.filter(l => l.f === 0); for (const e in want) { const l = idle.pop(); if (l) { G.setLine(t, l.i, e); l.f = want[e]; } else { const x = G.addLine(t, e, want[e]); if (x) x.eff = S.day < 40 ? .4 : .18; } } n.lines = n.lines.filter(l => l.f > 0); };
    G.brief = t => { const n = N(t), f = G.fac(t); return `[民${f.civ}軍${f.mil}造${f.dock} 率${n.lines[0] ? n.lines[0].eff.toFixed(2) : '-'} 人${G.mpLeft(t)} 充${(G.units(t).reduce((s, u) => s + u.eq, 0) / (G.units(t).length || 1)).toFixed(2)} 技${Object.keys(n.tech).length} 不足${Object.entries(n.sh || {}).filter(x => x[1] > .2).map(x => x[0]).join('')}]`; };
    void st;
  };
  W.X.day.push(G => { const S = G.S; G.tags().forEach((t, k) => { const n = G.N(t); if (n.capd) return; for (const r of n.rs1) if (++r.p >= r.d) { G.learn(n, W.TECH[r.id]); r.done = 1; } if (n.rs1.some(r => r.done)) n.rs1 = n.rs1.filter(r => !r.done); if (n.rs1.length < n.rs && (t !== S.me || n.autoR)) G.pickTech(t); if (t === S.me) G.prodTick(t, 1); if ((S.day + k) % 7 === 0) { if (t !== S.me) G.prodTick(t, 7); G.refit(t); G.heal(t); } if ((S.day + k) % 28 === 1 && (t !== S.me || n.autoP)) G.autoProd(t); }); });
  if (typeof module !== 'undefined') module.exports = W;
})(typeof window === 'undefined' ? globalThis.WM : window.WM);
