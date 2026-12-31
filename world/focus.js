// 国家方針。史実の出来事をもとに独自に組んだ木で、1行が1つの方針
// id|名前|日数|列,段|前提(&=すべて /=どれか)|排他|条件|効果    先頭の~は史実と違う道
(W => {
  const ECO = `e1|産業の調査|35|1,0|||
|civ1
e2|道路と鉄道の整備|50|0,1|e1||
|inf3 mod:binf:10
e3|工場の誘致|60|1,1|e1||
|civ2
e4|兵器工廠の拡張|60|2,1|e1||
|mil2
e5|資源の開発|50|0,2|e2||
|res:20 mod:res:5
e6|重工業の柱|63|1,2|e3||
|civ2 tech:ind:1
e7|弾薬と砲身|63|2,2|e4||
|mil2 mod:out:3
e8|国立研究所|63|1,3|e6||
|slot1
e9|奥地の工業地帯|63|0,3|e5||
|civ2 mod:build:4
e10|共通規格の生産|63|2,3|e7||
|mod:ecap:5 tech:ind:1
e11|電子技術への投資|63|1,4|e8||
|tech:elc:2 mod:rsch:4
e12|総合兵站計画|63|0,4|e9&e2||
|mod:supr:6 mod:scap:10
e13|戦時産業の頂点|70|2,4|e10||
|mil3 mod:out:4`, ARM = `m1|陸軍の近代化|35|1,0|||
|xp10 tech:inf:1
m2|機動を軸にする|50|0,1|m1|m3|
|mod:spd:4 tech:arm:2 xp10
m3|陣地と火力を軸にする|50|1,1|m1|m2|
|mod:def:4 tech:art:2 xp10
m4|空の守り|50|2,1|m1||
|air:20 tech:air:1 ab
m5|予備役の制度|50|0,2|m2/m3||
|mod:con:0.5 div2
m6|将校の教育|50|1,2|m2/m3||
|xp20 mod:plan:5
m7|航空工業|63|2,2|m4||
|mil1 mod:air:5 tech:air:1
m8|海軍の計画|63|3,1|m1||port
|dock2 tech:nav:1
m9|潜水艦と護衛|63|3,2|m8||port
|dock1 mod:sub:8 mod:asw:8
m10|特技兵の育成|50|0,3|m5||
|mod:atk:3 mod:inv:10
m11|支援部隊の充実|63|1,3|m6||
|tech:sup:2 mod:rec:6
m12|近接支援の訓練|63|2,3|m7&m6||
|mod:cas:10 xp10
m13|総合作戦の教範|63|1,4|m11&m12||
|mod:atk:4 mod:def:4 tech:doc:1`;
  const POL = `p1|国の進路を問う|35|1,0|||
|pp60
d1|議会を守る|50|0,1|p1|n1,f1,c1|
|sup:d:15 stab5
n1|中立を貫く|50|1,1|p1|d1,f1,c1|
|sup:n:15 stab8
~f1|国粋の旗|50|2,1|p1|d1,n1,c1|
|sup:f:28 ws8
~c1|労働者の国|50|3,1|p1|d1,n1,f1|
|sup:c:28 stab-4
d2|民主主義国との連帯|60|0,2|d1||id
|ideo:d rel:ENG:25 rel:USA:20
n2|武装中立|60|1,2|n1||
|mod:def:5 mod:con:0.5 fortcap
~f2|権力の掌握|63|2,2|f1||
|ideo:f ws8
~c2|革命政府|63|3,2|c1||
|ideo:c rel:SOV:35
d3|連合国に加わる|63|0,3|d2||ten30
|ask:ENG
n3|地域の協約|63|1,3|n2/d2||nofac
|found pact
~f3|枢軸へ近づく|63|2,3|f2||
|rel:GER:30 ask:GER
~c3|コミンテルンへ|63|3,3|c2||
|ask:SOV
n4|仲裁者の役割|63|1,4|n3||
|pp120 stab5 mod:cons:-3
~f4|失われた土地|63|2,4|f2||
|claim2 mod:just:25
~c4|世界革命の支援|63|3,4|c2||
|claim1 mod:atk:3 ws8
d4|自由のための工場|63|0,4|d3/d2||
|civ2 mil1`;
  const T = {
    GER: `g1|再軍備の加速|35|1,0|||
|mil3 ws4
g2|自給の経済計画|63|0,1|g1||
|civ3 mod:oil:10 res:15
g3|西の防塁|50|1,1|g1||
|fort:ruh:1 fort:bay:1
g4|オーストリアへの圧力|50|2,1|g1|g20|alive:AUS
|dem:AUS:annex:vie,tir
~g20|国防軍の決起|63|3,1|g1|g4|
|civil:n stab-5
g5|装甲師団の拡充|63|0,2|g2||
|tech:arm:2 div:1:1
g6|ズデーテンの要求|50|2,2|g4||alive:CZE
|dem:CZE:cede:sud
~g21|法の支配を取り戻す|63|3,2|g20||
|stab12 sup:d:25 rel:ENG:25 rel:FRA:25
g7|チェコスロバキアの解体|50|2,3|g6||alive:CZE
|dem:CZE:break:boh
~g22|選挙と新憲法|63|3,3|g21|g23|
|ideo:d stab8 civ3
~g23|帝政の復古|63|4,3|g21|g22|
|ideo:n stab10 ws8
g8|独ソの密約|50|1,3|g3&g6|g9|alive:SOV
|nap:SOV rel:SOV:20
~g9|反共の同盟|50|0,3|g3|g8|
|rel:JAP:30 rel:POL:25 ask2:JAP
g10|ポーランドへの要求|50|2,4|g7||alive:POL
|goal:POL:poz,war,kra
g11|バルカンの同盟国|63|1,4|g8/g9||
|inv:HUN inv:ROM inv:BUL
~g24|ヨーロッパの協調|63|3,4|g22/g23||
|rel:FRA:30 rel:ENG:30 rel:POL:30 pp100 civ2
g12|北への航路|50|0,5|g10||alive:NOR
|goal:DEN:den goal:NOR:osl,nar
g13|西方の作戦|50|1,5|g10||alive:FRA
|goal:FRA:alo goal:BEL:bru goal:HOL:ams mod:plan:5
g14|東方への侵攻計画|63|2,5|g10||alive:SOV
|goal:SOV:min,kie,smo,ode mod:supr:5
g15|総力戦の布告|63|1,6|g13/g14||war
|ws12 mil4 mod:out:5`,
    ENG: `g1|再軍備の決断|35|1,0|||
|mil2 ws4
g2|影の工場計画|63|0,1|g1||
|mil3 tech:air:1
g3|帝国の防衛会議|50|1,1|g1||
|rel:AST:20 rel:CAN:20 rel:NZL:20 rel:SAF:20 pp60
g4|海軍協定を見直す|50|2,1|g1||
|dock2 mod:nav:5
~g20|王党派の政権|63|3,1|g1|g5|
|ideo:n stab-8 ws8
g5|宥和か抵抗か|35|1,2|g3|g20|
|pp60 stab3
g6|防空の網|63|0,2|g2||
|tech:elc:2 mod:aad:15 aa:lon:3
g7|フランスとの共同計画|50|0,3|g5||alive:FRA
|rel:FRA:30 inv:FRA
g8|小国への保証|50|1,3|g5||ten20
|guar:POL guar:ROM guar:GRE
~g9|大陸から手を引く|50|2,3|g5|g8,g7|
|mod:nav:8 civ3 ws-5
~g21|白い帝国の再編|63|3,2|g20||
|mod:con:0.5 mil3 rel:GER:20
g10|海上輸送の護衛|63|2,4|g4||
|mod:asw:15 dock2
g11|植民地の動員|63|1,4|g8||
|div3 mod:con:1
g12|特殊作戦の本部|63|0,4|g7/g8||war
|mod:spy:15 mod:resi:5
g13|大西洋の同盟|63|1,5|g11||ten50
|rel:USA:35 inv:USA
g14|戦略爆撃の攻勢|63|0,5|g6&g12||war
|mod:bomb:15 tech:air:1
g15|帰還の上陸|63|1,6|g13||war
|mod:inv:20 div3
~g22|自治領の独立|63|2,5|g9/g11||
|stab10 civ3 mod:pp:10`,
    FRA: `g1|分裂する議会|35|1,0|||
|pp50
g2|人民戦線の改革|50|0,1|g1|g3|
|stab8 sup:c:5 civ1
g3|国民連合の内閣|50|1,1|g1|g2|
|stab3 ws6 mil1
~g20|リーグの行進|63|3,1|g1||
|sup:f:25 stab-10
g4|マジノ線の延長|63|0,2|g2/g3||
|fort:nor:2 fort:alo:1
g5|再軍備の公債|50|1,2|g2/g3||
|mil3 mod:cons:-2
~g21|新しい秩序|63|3,2|g20||
|ideo:f ws10
g6|東方の同盟網|50|2,2|g2/g3||
|rel:POL:20 rel:YUG:20 rel:ROM:20 guar:YUG
g7|装甲の集中運用|63|0,3|g5||
|tech:arm:2 div:1:1 mod:atk_arm:5
g8|イギリスとの協商|50|1,3|g5||alive:ENG
|ask:ENG rel:ENG:20
~g9|モスクワとの協定|50|2,3|g6|g8|alive:SOV
|rel:SOV:40 sup:c:10 nap:SOV
~g22|ラテンの連合|63|3,3|g21||
|rel:ITA:35 rel:SPA:30 ask2:ITA
g10|航空機をアメリカに発注|50|0,4|g8||
|air:60 rel:USA:15
g11|植民地軍の動員|63|1,4|g8||
|div3 mod:con:1
~g12|ルールへの先制|63|2,4|g9/g7||ten20
|goal:GER:ruh ws8
g13|戦い続ける誓い|63|1,5|g11||war
|mod:sur:20 ws12
g14|解放の軍|63|1,6|g13||war
|div3 mod:atk:4`,
    SOV: `g1|第二次五か年計画|35|1,0|||
|civ3
g2|ウラルの工業地帯|63|0,1|g1||
|civ2 mil2 inf2
g3|集団安全保障|50|1,1|g1|g6|
|rel:FRA:20 rel:CZE:25 stab3
~g20|集団指導への回帰|63|3,1|g1||
|stab8 mod:pp:10 sup:d:6
g4|第三次五か年計画|63|0,2|g2||
|mil4 civ2
g5|縦深作戦の理論|63|2,2|g1||
|tech:doc:2 mod:plan:5 xp10
g6|西方との取引|50|1,2|g1|g3|alive:GER
|nap:GER rel:GER:15
~g21|新経済政策の再開|63|3,2|g20||
|civ4 mod:cons:-3
g7|フィンランド国境の要求|50|0,3|g6/g3||alive:FIN
|goal:FIN:kar
g8|バルト三国への最後通牒|50|1,3|g6||
|dem:EST:annex:tal dem:LAT:annex:rig dem:LIT:annex:kau
g9|ベッサラビアの要求|50|2,3|g6||alive:ROM
|dem:ROM:cede:bes
~g22|開かれた連邦|63|3,3|g21||
|ideo:d stab10 rel:USA:30 rel:ENG:30
g10|極東の守り|50|0,4|g4||
|fort:vla:1 div2 rel:CHI:20
g11|工場の疎開計画|63|1,4|g4||
|mod:build:8 mod:out:4
~g12|革命を西へ|63|2,4|g5|g6|ten30
|goal:POL:lwo,bre goal:ROM:bes ws8
g13|祖国の戦い|63|1,5|g11||war
|ws20 mod:sur:20 div4 mod:def:5
g14|攻勢の連打|63|1,6|g13||war
|mod:atk:6 mod:supr:6 tech:art:1`,
    USA: `g1|ニューディールの継続|35|1,0|||
|civ4 stab4
g2|電力とダム|63|0,1|g1||
|civ4 mod:res:5
g3|中立の法律|50|1,1|g1||
|stab5 ws-3
~g20|非常時の権限|63|3,1|g1||
|sup:f:18 stab-6 pp80
g4|科学の動員|63|0,2|g2||
|slot1 tech:elc:1
g5|中立を守り抜く|50|2,2|g3|g6|
|stab8 civ4 mod:rsch:3
g6|民主主義の兵器廠|63|1,2|g3|g5|ten40
|mil6 ws10 rel:ENG:25
~g21|秩序の党|63|3,2|g20||
|ideo:f ws10
g7|両洋艦隊|63|0,3|g6/g5||
|dock5 mod:nav:5
g8|選抜徴兵の法|63|1,3|g6||ten50
|ws8 div3 mod:con:1
g9|善隣外交|50|2,3|g3||
|rel:BRA:25 rel:MEX:25 rel:ARG:15 guar:BRA guar:CUB
~g22|大陸の要塞|63|3,3|g21/g5||
|goal:CAN:ont,que fort:nye:1
g10|太平洋の抑止|63|0,4|g7||
|guar:AST rel:CHI:25 mod:nav:5
g11|自由のための戦い|63|1,4|g8||ten65
|ask:ENG ws15
g12|生産の奇跡|70|2,4|g8/g5||
|mil6 mod:ecap:8 mod:out:5
g13|島から島へ|63|0,5|g10&g11||war
|mod:inv:20 div2
g14|巨大科学計画|70|1,5|g4&g11||war
|tech:elc:2 mod:bomb:20 mod:rsch:5`,
    JAP: `g1|軍と内閣|35|1,0|||
|pp50 ws3
g2|満洲の開発|63|0,1|g1||
|civ2 mil2 res:15
g3|統制派の主導|50|1,1|g1|g20|
|ws8 mil2 sup:f:6
~g20|議会政治の回復|63|3,1|g1|g3|
|sup:d:28 stab4 ws-6
g4|海軍の軍拡|63|0,2|g2||
|dock3 mod:nav:5
g5|大陸への要求|50|1,2|g3||alive:CHI
|goal:CHI:nan,pek,shx,wuh
~g21|政党内閣|63|3,2|g20||
|ideo:d stab10 rel:USA:25 rel:ENG:25
g6|北進の計画|50|0,3|g3|g7|alive:SOV
|goal:SOV:vla mod:atk:3
g7|南進の計画|50|1,3|g3|g6|
|mod:inv:12 claim:mly,jav,sum,bur,phi
~g22|大陸との和解|63|3,3|g21||alive:CHI
|rel:CHI:60 nap:CHI civ3
g8|仏印の要求|50|0,4|g7||
|dem:FRA:cede:hno
g9|三国の同盟|50|1,4|g7/g6||alive:GER
|ask2:GER rel:GER:25
g10|資源地帯の攻略|63|2,4|g7||
|goal:HOL:jav,sum goal:ENG:mly,bur
~g23|太平洋の協約|63|3,4|g21||
|rel:USA:30 ask:ENG
g11|真珠湾の決断|63|1,5|g10||alive:USA
|goal:USA:phi,gum,wak mod:nav:8
g12|傷だらけの補給路|63|0,5|g10||war
|mod:asw:15 dock2
g13|国家総動員|63|2,5|g5||war
|mil4 mod:out:5 ws8`,
    ITA: `g1|アフリカの勝利|35|1,0|||
|ws5 stab3
g2|自給自足の経済|63|0,1|g1||
|civ2 res:15
g3|われらの海|50|1,1|g1||
|dock2 mod:nav:6
~g20|国王と元帥たち|63|3,1|g1||
|sup:n:22 stab-6
g4|北の工業三角地帯|63|0,2|g2||
|mil3
g5|アルバニアへの上陸|50|1,2|g3||alive:ALB
|dem:ALB:annex:alb
g6|鋼鉄の約束|50|2,2|g3|g7|alive:GER
|ask:GER
~g7|ストレーザ戦線の再建|50|3,2|g3|g6|
|rel:ENG:30 rel:FRA:30 stab4
g8|装甲と機動の改革|63|0,3|g4||
|tech:arm:2 mod:atk:3 div:1:1
g9|ギリシャへの要求|50|1,3|g5||alive:GRE
|goal:GRE:ath,sal
~g21|ローマの政変|63|3,3|g20||
|ideo:n stab10
g10|西への便乗|50|2,3|g6||
|goal:FRA:mar,tun
~g22|民主主義への復帰|63|3,4|g21||
|ideo:d ask:ENG stab8
g11|ユーゴスラビアの分割|63|1,4|g9||alive:YUG
|goal:YUG:lju,sar
g12|スエズへの道|63|2,4|g10||
|goal:EGY:cai mod:supr:6
g13|新しいローマ|63|1,5|g11/g12||
|mod:pp:10 ws10 mil3`,
    CHI: `g1|国の再建|35|1,0|||
|civ1 stab4
g2|法幣の改革|50|0,1|g1||
|civ2 mod:cons:-2
g3|軍閥との交渉|50|1,1|g1||
|rel:GXC:35 rel:YUN:35 rel:SHX:35 rel:XSM:25
g4|統一の軍|63|2,1|g1||
|xp15 mod:atk:4 mod:def:3
~g20|掃討の完遂|63|3,1|g1|g5|alive:PRC
|goal:PRC:yna ws4
g5|抗日の共闘|50|1,2|g3|g20|alive:PRC
|rel:PRC:45 inv:PRC inv:GXC inv:YUN inv:SHX inv:XSM found
g6|外国の軍事顧問|50|2,2|g4||
|tech:inf:1 tech:doc:1 xp15 div2
g7|奥地への移転|63|0,2|g2||
|mil2 inf2 mod:build:6
~g21|改革派の憲政|63|3,2|g20/g3||
|ideo:d stab8 rel:USA:25
g8|空間と時間を交換する|63|1,3|g5||war
|mod:sur:20 mod:def:5 ws10
g9|ビルマからの道路|63|0,3|g7||
|mod:supr:8 rel:ENG:20 rel:USA:20
g10|失地の回復|63|1,4|g8||
|claim:sty,hrb,meg mod:atk:4
g11|連合国の一員|63|0,4|g9||ten60
|ask:ENG ask:USA
g12|山河の軍|63|2,3|g6||
|div4 mod:con:1`
  };
  const parse = s => s.replace(/\n\|/g, '|').split('\n').map(l => { const [id, n, d, xy, req, ex, cond, fx] = l.split('|'), alt = id[0] === '~', [x, y] = xy.split(',').map(Number); return { id: id.replace('~', ''), n, d: +d, x, y, req: req.split('&').filter(Boolean).map(q => q.split('/')), ex: ex.split(',').filter(Boolean), cond, fx: fx.split(' '), alt }; });
  const cs = parse(POL), ce = parse(ECO), cm = parse(ARM), nat = {}; for (const t in T) nat[t] = parse(T[t]);
  const same = {}; for (const L of [cs, ce, cm, ...Object.values(nat)]) L.forEach(f => f.ex.forEach(e => { const g = L.find(x => x.id === e); if (g && !g.ex.includes(f.id)) g.ex.push(f.id); })); void same;
  W.FOC = { blocks: t => [['g', nat[t] ? '国の道' : '国の進路', nat[t] || cs], ['e', '産業', ce], ['m', '軍備', cm]], all: t => [...(nat[t] || cs), ...ce, ...cm], get: (t, id) => W.FOC.all(t).find(f => f.id === id), count: () => Object.values(nat).reduce((s, l) => s + l.length, 0) + cs.length + ce.length + cm.length };
  const TN = { inf: '歩兵', sup: '支援', art: '砲兵', arm: '装甲', air: '航空', nav: '海軍', ind: '工業', elc: '電子', doc: 'ドクトリン' }; W.TN = TN;
  const word = (G, t, k) => { const m = k.match(/^(civ|mil|dock|pp|stab|ws|xp|inf|slot|div|claim)(-?\d+)$/); if (m) return { civ: `民間工場 +${m[2]}`, mil: `軍需工場 +${m[2]}`, dock: `造船所 +${m[2]}`, pp: `政治力 +${m[2]}`, stab: `安定度 ${+m[2] > 0 ? '+' : ''}${m[2]}%`, ws: `戦争支持 ${+m[2] > 0 ? '+' : ''}${m[2]}%`, xp: `陸軍経験 +${m[2]}`, inf: `インフラ +1（${m[2]}地域）`, slot: '研究枠 +1', div: `${m[2]}個師団`, claim: `隣国への請求 ${m[2]}つ` }[m[1]]; const [a, b, c, d] = k.split(':'), nm = x => G.name(x), rg = s => s.split(',').map(i => G.Rm[i]?.n || i).join('、'); return { mod: () => W.fx({ [b]: +c })[0], tech: () => `${TN[b]}の研究を加速 ${c}回`, sup: () => `${W.IDEO[b]}の支持 +${c}%`, ideo: () => `${W.IDEO[b]}の政府へ`, civil: () => `内戦か政変で${W.IDEO[b]}の政府へ`, rel: () => `${nm(b)}との関係 +${c}`, ask: () => `${nm(b)}の陣営に加わる`, ask2: () => `${nm(b)}と同盟を結ぶ`, inv: () => `${nm(b)}を陣営に誘う`, nap: () => `${nm(b)}と不可侵条約`, guar: () => `${nm(b)}を保証`, goal: () => `${nm(b)}への戦争目標（${rg(c)}）`, dem: () => `${nm(b)}へ最後通牒${c === 'annex' ? '（併合）' : `（${rg(d)}）`}`, claim: () => `${rg(b)}への請求`, fort: () => `${rg(b)}の要塞 +${c}`, aa: () => `${rg(b)}の対空砲 +${c}`, div: () => `${G.KN[['inf', 'arm', 'art'][b]]}師団 ${c}`, air: () => `航空機 +${b}`, res: () => `資源の産出 +${b}%（1地域）`, fortcap: () => '首都の要塞 +1', ab: () => '空軍基地 +1', found: () => '自分の陣営を作る', pact: () => '近い中立国を誘う' }[a]?.() || ''; };
  W.focWords = (G, t, f) => f.fx.map(k => word(G, t, k)).filter(Boolean);
  const cond = (G, n, c) => { if (!c) return null; if (c === 'war') return G.atWar(n.t) ? null : '交戦中に限る'; if (c === 'port') return G.own(n.t).some(i => G.Rm[i].sea.length) ? null : '海に面した土地が必要'; if (c === 'nofac') return n.fac ? 'どの陣営にも入っていないとき' : null; if (c === 'id') return null; if (c.startsWith('ten')) return G.S.tension >= +c.slice(3) ? null : `世界緊張度${c.slice(3)}%以上`; if (c.startsWith('alive:')) { const t = c.slice(6); return G.alive(t) ? null : `${G.name(t)}が存在しない`; } return null; };
  W.focOk = (G, n, f) => { if (n.fd[f.id]) return '完了'; const x = f.ex.find(e => n.fd[e]); if (x) return `「${W.FOC.get(n.t0 || n.t, x).n}」を選んだため選べない`; for (const g of f.req) if (!g.some(e => n.fd[e])) return `先に「${g.map(e => W.FOC.get(n.t0 || n.t, e).n).join('」か「')}」`; return cond(G, n, f.cond); };
  W.canFocus = (G, n) => W.FOC.all(n.t0 || n.t).some(f => !W.focOk(G, n, f));
  W.X.init.push((G, n) => { n.fd = {}; n.foc = null; n.idea = {}; n.rb = {}; if (G.S.start === 1939 && G.S.day === 0) { const L = W.FOC.all(n.t).filter(f => !f.alt); let k = W.MAJOR.includes(n.t) ? 14 : 7; const y = f => f.y; for (const f of [...L].sort((a, b) => y(a) - y(b))) if (k > 0 && !W.focOk(G, n, f) && !f.fx.some(x => /^(goal|dem|ideo|civil|ask|inv|found|div|slot|claim)/.test(x)) || (k > 0 && ['g4', 'g6', 'g7', 'g8', 'g5'].includes(f.id) && W.MAJOR.includes(n.t) && f.req.every(g => g.some(e => n.fd[e])) && !f.ex.some(e => n.fd[e]))) { n.fd[f.id] = 1; k--; f.fx.forEach(x => { const [a, b, c] = x.split(':'); if (a === 'mod') n.idea[b] = (n.idea[b] || 0) + +c; if (a === 'tech') n.rb[b] = (n.rb[b] || 0) + 1; }); } } });
  W.X.mod.push((G, n, add, all) => { if (n.idea) all(n.idea); });
  W.focus = G => {
    const S = G.S, N = G.N; G.addFac = (t, k, c) => { const L = G.own(t).filter(i => G.R(i).c === t && (k !== 'dock' || G.Rm[i].sea.length)).sort((a, b) => (G.isCore(t, b) - G.isCore(t, a)) || G.val(b) - G.val(a)).slice(0, 4); if (!L.length) return; for (let j = 0; j < c; j++) G.R(L[(j + S.day) % L.length])[k]++; };
    const live = (n, x) => G.alive(x), histAI = t => G.hs && t !== S.me;
    G.applyFocus = (t, f) => { const n = N(t), war = !histAI(t); for (const k of f.fx) { const m = k.match(/^(civ|mil|dock|pp|stab|ws|xp|inf|slot|div|claim)(-?\d+)$/); if (m) { const v = +m[2]; ({ civ: () => G.addFac(t, 'civ', v), mil: () => G.addFac(t, 'mil', v), dock: () => G.addFac(t, 'dock', v), pp: () => n.pp += v, stab: () => n.bs += v, ws: () => n.bw += v, xp: () => n.xp += v, inf: () => G.own(t).sort((a, b) => G.R(a).inf - G.R(b).inf || G.val(b) - G.val(a)).slice(0, v).forEach(i => G.R(i).inf = Math.min(10, G.R(i).inf + 1)), slot: () => n.rs = Math.min(W.RSMAX || 6, n.rs + 1), div: () => { for (let i = 0; i < v; i++) if (G.R(n.cap).c === t && (t === S.me || !G.unitCap || G.units(t).length < G.unitCap(t))) G.spawn(t, n.cap, 0, { org: 40, xp: .15 }); }, claim: () => { const L = [...new Set(G.own(t).flatMap(i => G.Rm[i].adj.filter(j => G.R(j).o !== t && !G.claims(t).includes(j) && N(G.R(j).o)?.fac !== (n.fac || 0))))].sort((a, b) => G.might(G.R(a).o) - G.might(G.R(b).o)).slice(0, v); L.forEach(i => G.addClaim(t, i)); if (L.length) G.log(`${G.name(t)}が${L.map(i => G.Rm[i].n).join('、')}の領有権を主張`, 'dip', [t]); } })[m[1]](); continue; }
        const [a, b, c, d] = k.split(':'); ({ mod: () => n.idea[b] = +((n.idea[b] || 0) + +c).toFixed(2), tech: () => n.rb[b] = (n.rb[b] || 0) + +c, sup: () => G.shift(t, b, +c), ideo: () => { if (n.ideo !== b) G.setIdeo(t, b, 1); G.shift(t, b, 6); }, civil: () => { G.shift(t, b, 20); const w = !G.atWar(t) && G.civil(t, b); if (w && t === S.me) { /* 政府側として、旧体制の反乱を鎮める */ const z = w.a[0], old = n.ideo; G.setIdeo(t, b); N(z).ideo = old; N(z).name = `${G.name(t)}（旧体制派）`; N(z).lead = '旧体制の指導部'; } else if (!w) G.setIdeo(t, b, 1); }, rel: () => live(n, b) && b !== t && G.addRel(t, b, +c),
          ask: () => { if (!live(n, b) || n.fac && n.fac === N(b).fac || !war) return; if (!N(b).fac) { if (b === S.me) return G.ask({ k: 'dip', kind: 'letin', from: t }); G.found(b); } const L = G.facOf(b).lead; if (L === S.me) return G.ask({ k: 'dip', kind: 'letin', from: t }); if (G.will('letin', t, L).s > -40) G.join(t, L); else G.news(`${G.name(L)}は参加を断った`, 'bad'); }, ask2: () => { if (!live(n, b) || !war || n.fac && n.fac === N(b).fac) return; if (b === S.me) return G.ask({ k: 'dip', kind: 'letin', from: t }); if (G.will('nap', t, b).s > -45) { if (!N(b).fac) G.found(b); G.join(t, G.facOf(b).lead); } }, inv: () => { if (!live(n, b) || N(b).fac || N(b).sub || !war) return; if (b === S.me) return G.ask({ k: 'dip', kind: 'fac', from: t }); if (G.will('fac', t, b).s > -25) { if (!n.fac) G.found(t); G.join(b, G.facOf(t).lead); } }, nap: () => { if (live(n, b) && war && !n.nap.includes(b) && !G.war(t, b)) { if (b === S.me) G.ask({ k: 'dip', kind: 'nap', from: t }); else G.pact('nap', t, b); } }, guar: () => { if (live(n, b) && !n.guar.includes(b) && !G.war(t, b) && war) { n.guar.push(b); G.log(`${G.name(t)}が${G.name(b)}の独立を保証`, 'dip', [t, b]); } },
          goal: () => { if (live(n, b) && war && !G.war(t, b)) { n.goals = n.goals.filter(g => g.to !== b); n.goals.push({ to: b, r: c.split(',').filter(i => G.R(i).o === b), k: 'cede', till: S.day + 900 }); G.tense(2); } }, dem: () => { if (!live(n, b) || !war) return; const R = d.split(','); if (b === S.me) return G.ask({ k: 'ulti', from: t, r: R, kind: c }); const big = G.might(b) * 2 + G.ind(b) * 8, us = G.might(t) + G.ind(t) * 8, back = G.tags().filter(x => N(x).guar.includes(b)).length; if (us > big * (1 + back * .25) || G.hs && t === W.HIST.find(h => h.b === b && h.k === c)?.a) G.demand(t, b, c, R); else { n.goals.push({ to: b, r: R.filter(i => G.R(i).o === b), k: c === 'annex' ? 'full' : 'cede', till: S.day + 900 }); G.log(`${G.name(b)}が${G.name(t)}の最後通牒を拒否`, 'dip', [t, b]); G.tense(3); } },
          fort: () => G.R(b).fort = Math.min(5, G.R(b).fort + +c), aa: () => G.R(b).aa = Math.min(5, G.R(b).aa + +c), div: () => { for (let i = 0; i < +c; i++) if (G.R(n.cap).c === t) G.spawn(t, n.cap, Math.min(+b, n.tpl.length - 1), { org: 40, xp: .15 }); }, air: () => G.addAir?.(t, +b), res: () => { const i = G.own(t).filter(i => Object.keys(G.Rm[i].res).length).sort((x, y) => Math.max(...Object.values(G.Rm[y].res)) - Math.max(...Object.values(G.Rm[x].res)))[0]; if (i) G.R(i).mine = (G.R(i).mine || 0) + +b; }, fortcap: () => G.R(n.cap).fort = Math.min(5, G.R(n.cap).fort + 1), ab: () => G.R(n.cap).ab++, claim: () => b.split(',').forEach(i => G.R(i).o !== t && G.addClaim(t, i)), found: () => { if (!n.fac && war) G.found(t); }, pact: () => { if (!war || !n.fac) return; const L = G.tags().filter(x => x !== t && !N(x).fac && !N(x).sub && !G.major(x) && !G.atWar(x) && (N(x).ideo === n.ideo || N(x).ideo === 'n') && G.own(x).some(i => G.Rm[i].adj.some(j => G.R(j).o === t))).slice(0, 3); L.forEach(x => x === S.me ? G.ask({ k: 'dip', kind: 'fac', from: t }) : G.join(x, t)); } })[a]?.(); } G.dirty(t); };
    G.pickFocus = (t, id) => { const n = N(t), f = W.FOC.get(n.t0 || t, id); if (!f || n.foc || W.focOk(G, n, f)) return false; n.foc = { id, p: 0 }; return true; };
  };
  W.X.day.push(G => { for (const t of G.tags()) { const n = G.N(t); if (!n.foc) continue; const f = W.FOC.get(n.t0 || t, n.foc.id); if (n.pp <= 0) { n.foc.wait = 1; } else n.foc.wait = 0; if (n.foc.wait) continue; if (++n.foc.p < f.d) continue; n.foc = null; n.fd[f.id] = 1; G.applyFocus(t, f); if (t === G.S.me) { G.log(`国家方針「${f.n}」を達成`, 'foc', [t]); G.news(`国家方針「${f.n}」を達成`, 'good'); G.stop(`「${f.n}」を達成した`); } else if (W.MAJOR.includes(t) && (f.alt || f.ex.length)) G.log(`${G.name(t)}が「${f.n}」を選んだ`, 'foc', [t]); } });
  W.X.ai.push((G, n) => { if (n.foc || n.capd) return; const S = G.S, L = W.FOC.all(n.t0 || n.t).filter(f => !W.focOk(G, n, f)), v = f => { let s = -f.y * .4 + G.rnd() * 1.5; if (f.alt) s -= G.hs ? 60 : 1.2 - (n.stab < 50 ? 1 : 0); if (G.hs && f.id === 'g3' && n.t === 'SOV') s -= 50; if (G.hs && n.t === 'JAP' && f.id === 'g6') s -= 50; if (G.hs && n.t === 'USA' && f.id === 'g5') s -= 50; if (f.fx.some(k => /^civ|^slot/.test(k))) s += 1.6; if (f.fx.some(k => /^mil/.test(k))) s += G.S.tension > 25 ? 1.8 : .6; if (f.fx.some(k => /^goal|^dem/.test(k)) && !G.hs) s += W.NAT[n.t]?.ai === 'e' ? 1.5 : -1; if (!W.MAJOR.includes(n.t)) { const want = { d: 'd1', f: 'f1', c: 'c1', n: 'n1' }[n.ideo]; if (f.id === want) s += 4 + (f.alt ? 61 : 0); if ('fc'.includes(n.ideo) && f.id[0] === n.ideo) s += 61; } return s; }; const b = L.map(f => [f, v(f)]).filter(x => x[1] > -40).sort((a, b) => b[1] - a[1])[0]; if (b) G.pickFocus(n.t, b[0].id); });
  if (typeof module !== 'undefined') module.exports = W;
})(typeof window === 'undefined' ? globalThis.WM : window.WM);
