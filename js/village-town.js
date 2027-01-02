const VILLAGE_THEMES = {
	1: {
		name: "ケーキむら",
		wall: 0xf7c8dc,
		roof: 8012582,
		accent: 0xfff0d6,
		leaf: 7323498,
		rarity: 2
	},
	2: {
		name: "わがしのさと",
		wall: 0xe9dcbc,
		roof: 4152634,
		accent: 0xc8473c,
		leaf: 5214026,
		rarity: 2
	},
	3: {
		name: "フルーツむら",
		wall: 0xfff0a8,
		roof: 0xe8643c,
		accent: 6274890,
		leaf: 8376138,
		rarity: 3
	},
	5: {
		name: "せいれいのさと",
		wall: 0xcfe3f0,
		roof: 5210032,
		accent: 8380648,
		leaf: 7321800,
		rarity: 3
	},
	6: {
		name: "りょうしむら",
		wall: 0xd8c6a0,
		roof: 3432575,
		accent: 0xff8a6a,
		leaf: 5214058,
		rarity: 4
	},
	7: {
		name: "やきにくのさと",
		wall: 0xb8573e,
		roof: 3417118,
		accent: 0xff9a3c,
		leaf: 6969914,
		rarity: 4
	},
	8: {
		name: "パンやむら",
		wall: 0xe8b46c,
		roof: 8014374,
		accent: 0xfff0d0,
		leaf: 8034874,
		rarity: 4
	},
	12: {
		name: "ふるびたむら",
		wall: 7298931,
		roof: 2898480,
		accent: 0xb48cff,
		leaf: 3099194,
		rarity: 5
	},
	13: {
		name: "きおくのむら",
		wall: 0xcdb8b0,
		roof: 6961738,
		accent: 0xffc2d0,
		leaf: 8018538,
		rarity: 5
	}
};
const VILLAGE_THEME_DEFAULT = {
	name: "むら",
	wall: 0xd8c8b0,
	roof: 6965818,
	accent: 0xffd447,
	leaf: 5214026,
	rarity: 2
};
/** ぶきやの売値(レア度別)。ガチャ(300コイン/星3以上確定)と比べて、安すぎず高すぎない水準 */
const VILLAGE_EQUIP_PRICE = {
	1: 50,
	2: 90,
	3: 180,
	4: 350,
	5: 700
};
/* ---------------------------------------------------------
どのステージに村を作るか (2026/10/01 変更: 全ステージ→特別なステージだけ)
ここに番号を足せば、そのステージにも村ができる(外観はVILLAGE_THEMES、セリフはVILLAGE_STORYで指定)。
村のないステージは、従来の小さな入口(村人1人+ゲート)のまま。
--------------------------------------------------------- */
const VILLAGE_TOWN_STAGES = [
	1,
	5,
	6,
	12,
	13
];
function isVillageTownStage(stageNo) {
	return VILLAGE_TOWN_STAGES.includes(stageNo);
}
window.isVillageTownStage = isVillageTownStage;
const VILLAGE_SHAPES = {
	1: "square",
	5: "round",
	6: "L",
	12: "square",
	13: "round"
};
function villageShapeFor(stageNo) {
	return VILLAGE_SHAPES[stageNo] ?? "square";
}
window.villageShapeFor = villageShapeFor;
const VILLAGE_LAYOUTS = {
	1: {
		buildings: [
			{
				kind: "item",
				x: -8.5,
				z: -4,
				w: 5.6,
				d: 4.4,
				h: 3,
				roof: "gable",
				shop: true
			},
			{
				kind: "arms",
				x: 8.5,
				z: -4,
				w: 5.6,
				d: 4.4,
				h: 3,
				roof: "gable",
				shop: true
			},
			{
				kind: "houseA",
				x: -8.5,
				z: 6.5,
				w: 4.4,
				d: 3.6,
				h: 2.6,
				roof: "dome",
				shop: false
			},
			{
				kind: "houseB",
				x: 8.5,
				z: 6.5,
				w: 4.4,
				d: 3.6,
				h: 2.6,
				roof: "dome",
				shop: false
			}
		],
		child: [5.6, 4.6],
		board: [-2.9, -7.4],
		barrel: [-10, -8.2],
		hiddenChest: [-10.6, -8.9]
	},
	5: {
		buildings: [
			{
				kind: "item",
				x: -9,
				z: -2,
				w: 5.6,
				d: 4.4,
				h: 3,
				roof: "gable",
				shop: true
			},
			{
				kind: "arms",
				x: 9,
				z: -2,
				w: 5.6,
				d: 4.4,
				h: 3,
				roof: "gable",
				shop: true
			},
			{
				kind: "houseA",
				x: -5.5,
				z: 8,
				w: 4.4,
				d: 3.6,
				h: 2.6,
				roof: "dome",
				shop: false
			},
			{
				kind: "houseB",
				x: 5.5,
				z: 8,
				w: 4.4,
				d: 3.6,
				h: 2.6,
				roof: "dome",
				shop: false
			}
		],
		child: [0, 9],
		board: [-3.5, -8.5],
		barrel: [-11.5, -5.5],
		hiddenChest: [-11, -6.8]
	},
	6: {
		buildings: [
			{
				kind: "item",
				x: -8,
				z: -8.5,
				w: 5.6,
				d: 4.4,
				h: 3,
				roof: "gable",
				shop: true
			},
			{
				kind: "arms",
				x: 8,
				z: -8.5,
				w: 5.6,
				d: 4.4,
				h: 3,
				roof: "gable",
				shop: true
			},
			{
				kind: "houseA",
				x: -10.5,
				z: -.5,
				w: 4.4,
				d: 3.6,
				h: 2.6,
				roof: "gable",
				shop: false
			},
			{
				kind: "houseB",
				x: -10.5,
				z: 5,
				w: 4.4,
				d: 3.6,
				h: 2.6,
				roof: "gable",
				shop: false
			},
			{
				kind: "houseC",
				x: -10.5,
				z: 10,
				w: 4,
				d: 3.4,
				h: 2.6,
				roof: "flat",
				shop: false
			}
		],
		child: [5, 6],
		board: [-3, -10.5],
		barrel: [-9.5, -11.8],
		hiddenChest: [-10.8, -12.3]
	},
	12: {
		buildings: [
			{
				kind: "item",
				x: -9,
				z: -6,
				w: 5.6,
				d: 4.4,
				h: 3,
				roof: "flat",
				shop: true
			},
			{
				kind: "arms",
				x: 9,
				z: -6,
				w: 5.6,
				d: 4.4,
				h: 3,
				roof: "flat",
				shop: true
			},
			{
				kind: "houseA",
				x: -9,
				z: 7,
				w: 4.4,
				d: 3.6,
				h: 2.6,
				roof: "flat",
				shop: false
			},
			{
				kind: "houseB",
				x: 9,
				z: 7,
				w: 4.4,
				d: 3.6,
				h: 2.6,
				roof: "flat",
				shop: false
			}
		],
		child: [4.5, 5],
		board: [-3, -8.5],
		barrel: [-12.2, -8.8],
		hiddenChest: [-12.8, -10]
	},
	13: {
		buildings: [
			{
				kind: "item",
				x: -9,
				z: -3,
				w: 5.6,
				d: 4.4,
				h: 3,
				roof: "gable",
				shop: true
			},
			{
				kind: "arms",
				x: 9,
				z: -3,
				w: 5.6,
				d: 4.4,
				h: 3,
				roof: "gable",
				shop: true
			},
			{
				kind: "houseA",
				x: -6,
				z: 7.5,
				w: 4.4,
				d: 3.6,
				h: 2.6,
				roof: "dome",
				shop: false
			},
			{
				kind: "houseB",
				x: 6,
				z: 7.5,
				w: 4.4,
				d: 3.6,
				h: 2.6,
				roof: "dome",
				shop: false
			},
			{
				kind: "houseC",
				x: 10.8,
				z: 2.3,
				w: 4,
				d: 3.4,
				h: 2.6,
				roof: "dome",
				shop: false
			}
		],
		child: [0, 9],
		board: [-3.5, -8.5],
		barrel: [-11.5, -6.8],
		hiddenChest: [-11, -7.8]
	}
};
function villageLayoutFor(stageNo) {
	return VILLAGE_LAYOUTS[stageNo] ?? VILLAGE_LAYOUTS[1];
}
window.villageLayoutFor = villageLayoutFor;
/** 3軒目の民家(houseC)の看板。ステージごとに名前が違う */
function vtHouseCSign(stageNo) {
	if (stageNo === 6) return "あみやど";
	if (stageNo === 13) return "おもいでの家";
	return "みんなの家";
}
const HARVEST_FESTIVAL_START_KEY = "harvest-festival:started";
const HARVEST_FESTIVAL_COMPLETE_KEY = "harvest-festival:complete";
const HARVEST_FESTIVAL_STOPS = {
	1: {
		item: "いちご",
		colors: [
			0xff4f77,
			0xffd447,
			7323498
		]
	},
	5: {
		item: "精霊のしずく",
		colors: [
			6871282,
			0x9b8cff,
			0xb9f4e8
		]
	},
	6: {
		item: "海の幸",
		colors: [
			0xff9866,
			6802664,
			0xffd447
		]
	}
};
/** そのステージのボスを倒したことがあるか。
*  unlockNextStageAndSave()が書く記録(stage-cleared:N)を見る。この記録を足す前のセーブでも
*  動くよう、「次のステージが解放済み」も合格にする(ステージ13のように次が無い場合は記録だけが頼り) */
function vtIsCleared(stageNo) {
	if (openedChestIds.has(`stage-cleared:${stageNo}`)) return true;
	const stages = window.STAGES || [];
	const next = stages.find((st) => st.no === stageNo + 1);
	return !!(next && next.unlocked);
}
/** 2026/12/26追加(周DG): 今の冒険でそのステージが解放済みか。
* セーブ置き換え後も村の場面は残るため、組み立て時の解放状態で
* 報酬系の対象(収穫祭の材料かご)を使わせないための判定。 */
function vtStageUnlockedNow(stageNo) {
	if (stageNo <= 1) return true;
	const stages = window.STAGES || [];
	const stage = stages.find((st) => st.no === stageNo);
	return !!(stage && stage.unlocked);
}
const VILLAGE_HINT_BACK = "そういえば、どうぐやの裏の木かげに、誰かが隠した箱があるらしいよ。";
const VILLAGE_HINT_HOUSE = "この家の宝箱かい？ ああ、開けていいよ。年寄りには もう重くてねえ。";
const VILLAGE_CHILD_ARMS = "ぶきやの装備は 1つずつしかないんだって！ 早い者勝ちだよ！";
// 2026/12/11 追加(ユーザー提案): ボス捕獲のルールを村の子供NPCのセリフで知らせる
const VILLAGE_CHILD_BOSS_CAPTURE = "ボスはね、はじめての戦いでは 弁当につめられないんだって。1回 たおしてから もういちど 戦うと、つかまえられるように なるんだよ！ でも菌王みたいに、つめられない相手も いるんだって。";
const VILLAGE_CHILD_BOSS_CAPTURE_CLEAR = "ボスを たおしたんだね！ もういちど 戦えば、今度は 弁当につめられるよ！";
// 2026/12/20 追加(終盤編成門番の明示): S12以降はボス捕獲+回復役が事実上必須(sim実測)。
// 終盤の村(12・13)の子供だけが一言添える。門前警告と対で「編成を見直す」行動へつなげる。
const VILLAGE_CHILD_LATE_PARTY = "終盤のボスは強いよ。再戦で捕まえたボスの仲間と、回復とくぎの子を連れていくと安心だよ！";
// 2026/12/18 追加(冷蔵庫仕様): 期限探し・カビ感染・ラッピング・棚の冷え方を子供NPCが教える
const VILLAGE_CHILD_FRIDGE_EXPIRY = "冷蔵庫の食べ物、うしろを見た？ 期限って、回さないと見えないんだよ。";
const VILLAGE_CHILD_FRIDGE_MOLD = "カビた子が冷蔵庫にいると、食べられる子みんなにうつっちゃうんだ。ラップしててもうつるよ。食べれない子だけは平気なんだって。";
const VILLAGE_CHILD_FRIDGE_WRAP = "ラップ、うまくいくと長持ちするんだって。でも1回だけの勝負なんだよ。";
const VILLAGE_CHILD_FRIDGE_SHELF = "下の段が一番冷えるから、大事な子は下に入れるといいよ。";
const VILLAGE_CHILD_FRIDGE_LINES = [
	VILLAGE_CHILD_FRIDGE_EXPIRY,
	VILLAGE_CHILD_FRIDGE_MOLD,
	VILLAGE_CHILD_FRIDGE_WRAP,
	VILLAGE_CHILD_FRIDGE_SHELF
];
// 2026/12/28修正(周IX): こどもの家(houseB)の宝箱は2026/12/06の宝箱見直しで
// 金から銀へ格下げ済みなのに、子供だけ「金色」と案内し続けていた
// (表示と実判定の不一致)。実際の銀の宝箱に合わせて案内する。
const VILLAGE_CHILD_SECRET = "ぼくの家の奥に、銀色の宝箱があるんだ。みんなには 内緒だよ！";
const VILLAGE_BOARD_HINT = "ボスを倒すと、この村に いいことがあるとか……？";
const VILLAGE_BOARD_THANKS = "ボスを倒してくれて ありがとう！ 広場の宝箱は、村からの お礼です。";
const VILLAGE_STORY = {
	1: {
		grannyName: "ケーキ屋のおばあさん",
		childName: "ケーキ屋の子",
		signA: "ケーキ屋",
		signB: "こどもの家",
		granny: [
			"おや、見ない顔だね。ようこそ、ケーキの村へ。ゆっくりしていっておくれ。",
			"甘いものは傷みやすいのが玉にきずでね。弁当につめた子も、ほうっておくと だんだん鮮度が落ちてしまうんだよ。",
			"そんなときは「ボックス」に預けるといい。冷蔵庫みたいなもので、預けているあいだは 傷みがゆっくりになるのさ。",
			"島に戻ったら、メニューの「パーティ」から 実際に預けてごらん。やり方は 画面でも 案内が出るよ。",
			VILLAGE_HINT_BACK,
			"そこの宝箱も、開けてごらん。旅のお守りになるはずさ。"
		],
		grannyClear: [
			"バースデーケーキ王を倒してくれたんだってね！ 村じゅう、甘い香りが戻って大騒ぎだよ。",
			"お礼に、広場へ宝箱を置いておいたよ。遠慮なく持っておいき。",
			"ぶきやの親父さんも、「とっておき」の装備を並べたそうだよ。見ていっておくれ。"
		],
		child: [
			VILLAGE_CHILD_ARMS,
			VILLAGE_CHILD_SECRET,
			VILLAGE_CHILD_BOSS_CAPTURE,
			...VILLAGE_CHILD_FRIDGE_LINES,
			"ダンジョンのどこかに「学びの回廊」の鳥居があるんだって。くぐってクイズに挑戦すると、コインがもらえるらしいよ！"
		],
		childClear: [
			"甘い匂いが 戻ってきた！ 旅の人、ありがとう！",
			"ぶきやに「とっておき」が 並んでるよ。見にいってみて！",
			VILLAGE_CHILD_BOSS_CAPTURE_CLEAR,
			...VILLAGE_CHILD_FRIDGE_LINES
		],
		board: VILLAGE_BOARD_HINT,
		boardClear: VILLAGE_BOARD_THANKS,
		keeper: {
			item: "いらっしゃい！ ケーキのしまの旅は 甘くないぞ。くすりは 多めに 持っていきな。",
			arms: "うちの装備は 1点ものだ。早い者勝ちだぜ。",
			itemClear: "バースデーケーキ王を倒したんだってな！ ひいきにしてくれよ、英雄さん。",
			armsClear: "「とっておき」を 奥から出してきたぞ。英雄さんに ぴったりだ。"
		}
	},
	5: {
		grannyName: "まぼろしのおばば",
		childName: "せいれいの子",
		signA: "おばばの家",
		signB: "こどもの家",
		granny: [
			"……おや。あんたの顔、どこかで見たような……いや、気のせいかね。",
			"ここは海の精霊が見せる、まぼろしの里さ。わしらも、本当はここにはいないのかもしれないよ。",
			"それでも、あんたを迎えるのは 楽しいものだねえ。……ずいぶん長いこと、誰かを 待っていた気がするよ。",
			VILLAGE_HINT_BACK,
			VILLAGE_HINT_HOUSE
		],
		grannyClear: [
			"試練を終えたんだね。……不思議だね、あんたを見送るのは 初めてじゃない気がするよ。",
			"広場の宝箱は、精霊たちからの贈り物さ。受け取っておくれ。",
			"きっと、いつか思い出す時が来るよ。焦らなくていいさ。"
		],
		child: [
			"ここのみんなは 海の精霊の幻なんだって。でも、さわると あったかいでしょ？",
			VILLAGE_CHILD_ARMS,
			VILLAGE_CHILD_SECRET,
			VILLAGE_CHILD_BOSS_CAPTURE,
			...VILLAGE_CHILD_FRIDGE_LINES
		],
		childClear: [
			"遠くで、大きなケーキや ようかんの人たちが 手を振ってたよ。……なんでだろう。",
			VILLAGE_CHILD_BOSS_CAPTURE_CLEAR,
			...VILLAGE_CHILD_FRIDGE_LINES
		],
		board: "ここで出会うものは みな幻。でも、手に入る力は 本物です。",
		boardClear: "修行完了！ 広場の宝箱は、精霊たちからの贈り物です。",
		keeper: {
			item: "いらっしゃい。幻の店でも、くすりの効き目は 本物だよ。",
			arms: "精霊が鍛えた装備さ。幻に見えて、持てばちゃんと重いよ。",
			itemClear: "また会ったね。……なんだか、ずっと昔から 知っている気がするよ。",
			armsClear: "試練を越えた あんたに、「とっておき」を 出そうかね。"
		}
	},
	6: {
		grannyName: "網元のじいさん",
		childName: "漁師の子",
		signA: "あみもと",
		signB: "りょうしの家",
		granny: [
			"おう、旅の人か。いい潮の日に 来たな。ここは魚介のしま、うまいものには 事欠かんぞ。",
			"ただな、魚は 傷みやすい。獲れたての新鮮なうちに 食うのが一番だ。傷んだもんを食うと、腹をこわして 力が出なくなっちまう。",
			"潮の満ち引きもあるから、足元には 気をつけな。つりざおがあれば、魚釣りも楽しめるぞ。",
			VILLAGE_HINT_BACK,
			VILLAGE_HINT_HOUSE
		],
		grannyClear: [
			"クラーケン大王を 倒したって！？ こりゃあ 大漁だ！ 村じゅう お祭りさわぎだよ。",
			"広場の宝箱は、村の みんなからの お礼だ。持っていきな。",
			"あの大王から 海の幸を分けてもらうとは、大したもんだ。……この先の島も、味が薄まってるって噂だ。気をつけてな。"
		],
		child: [
			"ぼく、いつか 釣りの名人に なるんだ！ 港のおかみさんに 教わってるんだよ。",
			VILLAGE_CHILD_ARMS,
			VILLAGE_CHILD_SECRET,
			VILLAGE_CHILD_BOSS_CAPTURE,
			...VILLAGE_CHILD_FRIDGE_LINES
		],
		childClear: [
			"クラーケン大王の 海の幸、すっごく おいしかった！ ありがとう！",
			VILLAGE_CHILD_BOSS_CAPTURE_CLEAR,
			...VILLAGE_CHILD_FRIDGE_LINES
		],
		board: "この先は 魚介のしま。つりざおがあれば魚釣りもできるよ！",
		boardClear: VILLAGE_BOARD_THANKS,
		keeper: {
			item: "へい、らっしゃい！ 海の男は くすりを けちらねえもんだ。",
			arms: "潮風に 鍛えられた装備だ。1点ずつしかねえから、早いもん勝ちだぜ。",
			itemClear: "クラーケン大王を倒すたぁ、大したもんだ！ ごひいきに！",
			armsClear: "「とっておき」を 出すぜ。大王を倒した腕に ふさわしい品だ。"
		}
	},
	12: {
		grannyName: "森のおばあさん",
		childName: "おびえた子",
		signA: "ふるい家",
		signB: "こどもの家",
		granny: [
			"……こんな森の奥まで、よく来たねえ。ここは見ての通り、不気味な森さ。",
			"ついさっきも、財布を探してるとかいう 若い男が 通っていったよ。「このへんで落とした気がする」ってね。",
			"頭を押さえて、何かに 引っぱられてるような様子だった。……無事だと いいんだがね。",
			VILLAGE_HINT_BACK,
			VILLAGE_HINT_HOUSE
		],
		grannyClear: [
			"森の奥の いやな気配が 消えたよ……。あんたたちが やってくれたんだね。",
			"広場の宝箱は、この村の かたみ分けさ。持っておいき。",
			"そうそう、あの財布の兄さん、見つかったのかい？ ……そうかい、そりゃあ よかった。"
		],
		child: [
			"夜になると、森の奥で 灯りが ゆらゆら動くんだ……。こわいよ……。",
			VILLAGE_CHILD_ARMS,
			VILLAGE_CHILD_SECRET,
			VILLAGE_CHILD_BOSS_CAPTURE,
			VILLAGE_CHILD_LATE_PARTY,
			...VILLAGE_CHILD_FRIDGE_LINES
		],
		childClear: [
			"森が また 静かに なったよ。もう こわくない！ ありがとう！",
			VILLAGE_CHILD_BOSS_CAPTURE_CLEAR,
			VILLAGE_CHILD_LATE_PARTY,
			...VILLAGE_CHILD_FRIDGE_LINES
		],
		board: "不気味な森。……視線を 感じても、立ち止まらないこと。",
		boardClear: VILLAGE_BOARD_THANKS,
		keeper: {
			item: "……いらっしゃい。こんな森で 店を開けてる物好きは、うちくらいさ。",
			arms: "古い装備ばかりだが、腕は確かだよ。",
			itemClear: "森が 明るくなったよ。……ゆっくり 見ていきな。",
			armsClear: "「とっておき」を 出そうか。……あんたたちなら、使いこなせるだろう。"
		}
	},
	13: {
		grannyName: "なつかしいおばあさん",
		childName: "ふしぎな子",
		signA: "なつかしい家",
		signB: "こどもの家",
		granny: [
			"……おや、お客さんかい。……その後ろの子、どこかで……いや、気のせいだね。",
			"ここの景色はね、誰かの記憶でできているのさ。かたちは あいまいでも、ぬくもりは 本物だよ。",
			"近ごろ、村の みんなの思い出が 少しずつ 薄れていってねえ。祭壇に、黒い影が 居座っているらしいんだよ。",
			VILLAGE_HINT_BACK,
			VILLAGE_HINT_HOUSE
		],
		grannyClear: [
			"祭壇の影が 消えたよ……。思い出が ひとつずつ、あたたかく 戻ってくるのが わかる。",
			"あの子に 伝えておくれ。ちゃんと 見ていたよ、ってね。",
			"広場の宝箱は、この村からの 贈り物だよ。"
		],
		child: [
			"ここの人たちは、みんな 誰かの思い出から できてるんだって。",
			VILLAGE_CHILD_ARMS,
			VILLAGE_CHILD_SECRET,
			VILLAGE_CHILD_BOSS_CAPTURE,
			VILLAGE_CHILD_LATE_PARTY,
			...VILLAGE_CHILD_FRIDGE_LINES
		],
		childClear: [
			"胸のあたりが ぽかぽかするんだ。ありがとう。",
			VILLAGE_CHILD_BOSS_CAPTURE_CLEAR,
			VILLAGE_CHILD_LATE_PARTY,
			...VILLAGE_CHILD_FRIDGE_LINES
		],
		board: "記憶の祭壇は 北のゲートの先。……忘れたくないものを、思い浮かべて。",
		boardClear: "記憶は 消えなかった。広場の宝箱は、この村からの 贈り物です。",
		keeper: {
			item: "いらっしゃい……なんだか 懐かしい気がするね。くすりなら たっぷりあるよ。",
			arms: "思い出のこもった 装備さ。ひとつずつ 大事にしておくれ。",
			itemClear: "また来てくれたね。……あたたかい 夕焼けだ。",
			armsClear: "「とっておき」だよ。……大切に 使っておくれ。"
		}
	}
};
const VILLAGE_STORY_DEFAULT = {
	grannyName: "おばあさん",
	childName: "こども",
	signA: "おばあの家",
	signB: "こどもの家",
	granny: [
		"おや、いらっしゃい。ゆっくりしておいき。",
		VILLAGE_HINT_BACK,
		VILLAGE_HINT_HOUSE
	],
	grannyClear: ["ありがとう。広場の宝箱は、村からの お礼だよ。"],
	child: [
		VILLAGE_CHILD_ARMS,
		VILLAGE_CHILD_SECRET,
		VILLAGE_CHILD_BOSS_CAPTURE,
		...VILLAGE_CHILD_FRIDGE_LINES
	],
	childClear: [
		"ありがとう、旅の人！",
		VILLAGE_CHILD_BOSS_CAPTURE_CLEAR,
		...VILLAGE_CHILD_FRIDGE_LINES
	],
	board: VILLAGE_BOARD_HINT,
	boardClear: VILLAGE_BOARD_THANKS,
	keeper: {
		item: "いらっしゃい！ なにに するかね？",
		arms: "うちの装備は 1つずつしか ないよ。",
		itemClear: "いつも ごひいきに！",
		armsClear: "「とっておき」を 並べたよ。"
	}
};
function vtStory(stageNo) {
	return VILLAGE_STORY[stageNo] ?? VILLAGE_STORY_DEFAULT;
}
/** 村の住人の名前か(story.tsの顔アイコン判定から呼ばれる。セリフ表の名前を書き換えても自動で追従する) */
function isVillageTownSpeaker(name) {
	return [...Object.values(VILLAGE_STORY), VILLAGE_STORY_DEFAULT].some((v) => v.grannyName === name || v.childName === name);
}
window.isVillageTownSpeaker = isVillageTownSpeaker;
// 2026/12/06 変更(タケオのボイス): voices を渡すと各行に台本IDが付く(タケオの行だけ渡す)
function vtTalk(name, texts, voices) {
	return texts.map((text, i) => voices && voices[i] ? {
		name,
		text,
		voice: voices[i]
	} : {
		name,
		text
	});
}
/**
* 2026/12/27修正(周EG): 村会話(子供・住民・入口村人・かんばん・収穫祭・
* 魚実習・ゲート案内)を開いたままセーブが置き換わると、置き換え前の
* 残りの行(クリア後のお礼・再戦捕獲案内など)が置き換え後の冒険へ残り、
* 終了処理(掲示板クイズ開始・魚を食べる)も後から成立し得た。周DGの
* 話しかけた時点判定に加え、村会話の表示中だけ印を立て、置き換えの
* 共通入口でその会話だけを終了処理なしで畳む(ペア返事の周CWと同系統。
* 桜餅と仲良し2人組は対象外で、従来の畳みに任せる)。
*/
let villageDialogueActive = false;
function markVillageDialogueActive() {
	villageDialogueActive = true;
	window.villageDialogueActive = true;
}
window.markVillageDialogueActive = markVillageDialogueActive;
function clearVillageDialogueActive() {
	villageDialogueActive = false;
	window.villageDialogueActive = false;
}
window.clearVillageDialogueActive = clearVillageDialogueActive;
function vtShowVillageDialogue(lines, onComplete) {
	markVillageDialogueActive();
	showDialogue(lines, () => {
		villageDialogueActive = false;
		window.villageDialogueActive = false;
		if (onComplete) onComplete();
	});
}
function resetVillageDialogueForSaveRestore() {
	if (!villageDialogueActive) return;
	villageDialogueActive = false;
	window.villageDialogueActive = false;
	vtHideHint();
	if (typeof window.closeDialogueForSaveRestore === "function") {
		window.closeDialogueForSaveRestore();
	}
}
window.resetVillageDialogueForSaveRestore = resetVillageDialogueForSaveRestore;
// ===== 栄養の豆知識 (2026/12/03 追加) =====
// 掲示板は読むたびに1つずつ順番に、村人(おばあさん・子ども)は村ごとに決まった1つを、
// 既存のヒントや会話のあとに足す。既存の文面は変えない。
const VILLAGE_NUTRITION_TIPS = [
	"たんぱく質は、筋肉や血など からだをつくる材料。肉・魚・卵・大豆に多いよ。",
	"炭水化物は、からだを動かすエネルギー源。ごはんやパンを抜きすぎると、力が出にくくなるよ。",
	"脂質は、エネルギーをためる働きがある。大事な栄養だけど、とりすぎには気をつけよう。",
	"ビタミンは、からだの調子を整える手伝いをするよ。不足すると肌や歯ぐきが悪くなるよ。",
	"ミネラルは、骨や血をつくる材料。鉄は血の材料のひとつだよ。",
	"いろいろな食べ物を組み合わせる「バランスのよい食事」が基本だよ。かたよらないようにしよう。",
	"食べ物を保存するときは、冷蔵庫で冷やすのが基本。ただし冷やすだけでは菌は死なないよ。",
	"料理の前と食事の前には、手を洗おう。食中毒の予防の第一歩だよ。"
];
let vtBoardTipIndex = 0;
/** 掲示板用: 読むたびに次の豆知識を返す(順番にひと回りする)。 */
function vtNextBoardTip() {
	const tip = VILLAGE_NUTRITION_TIPS[vtBoardTipIndex % VILLAGE_NUTRITION_TIPS.length];
	vtBoardTipIndex += 1;
	return `【栄養の豆知識】${tip}`;
}
/** 村人用: 村(ステージ番号)ごとに決まった豆知識を返す。話しかけるたびに変わらない。 */
function vtVillagerTip(stageNo, who) {
	const offset = who === "granny" ? 0 : 3;
	const tip = VILLAGE_NUTRITION_TIPS[(stageNo + offset) % VILLAGE_NUTRITION_TIPS.length];
	return `そうそう、${tip}`;
}
// ===== 掲示板の栄養クイズ (2026/12/03 追加 co) =====
// 8件の豆知識それぞれの「正解」。VILLAGE_NUTRITION_TIPS / QUIZ_QUESTIONS と同じ順番。
// 1〜5件目は栄養の種類そのもの。6〜8件目は特定の栄養の話ではないので、話の主題を正解にする
// (「バランスのよい食事」「冷蔵庫での保存」「手洗い」)。選択肢はこの8件の正解の中からのみ組む。
const VILLAGE_NUTRITION_QUIZ_ANSWERS = [
	"たんぱく質",
	"炭水化物",
	"脂質",
	"ビタミン",
	"ミネラル",
	"バランスのよい食事",
	"冷蔵庫での保存",
	"手洗い"
];
// 2026/12/09 追加: 掲示板クイズの問題文。豆知識の本文(説明文)をそのまま出すのではなく、
// 現実の栄養・食べ物を直接聞く「？」形式にする。VILLAGE_NUTRITION_TIPS / ANSWERS と同じ順番。
// 2026/12/09 追加(難しさ点検): 選択肢は通常ほかの問題の正解から抽選するが、
// 「バランスのよい食事」の問題だけは文の形で消去できてしまうため、
// 食事の形をした間違い選択肢を専用に用意する。添字は QUESTIONS と同じ順番。
const VILLAGE_NUTRITION_QUIZ_DISTRACTORS = { 5: ["主食だけの食事", "好きなものだけの食事"] };
const VILLAGE_NUTRITION_QUIZ_QUESTIONS = [
	"筋肉や血など、からだをつくる材料になる栄養があるよ。肉・魚・卵・大豆に多い栄養はどれでしょう？",
	"からだを動かすエネルギー源になる栄養があるよ。ごはんやパンに多く含まれる栄養はどれでしょう？",
	"エネルギーをためる働きがある栄養があるよ。大事だけれど、とりすぎに気をつけたい栄養はどれでしょう？",
	"からだの調子を整える手伝いをする栄養があるよ。不足すると肌や歯ぐきの調子が悪くなる栄養はどれでしょう？",
	"骨や血をつくる材料になる栄養があるよ。鉄もそのなかまである栄養はどれでしょう？",
	"食事は、1つの栄養にかたよらないことが基本だよ。いろいろな食べ物を組み合わせる食事はどれでしょう？",
	"食べ物の菌は、冷やすだけでは死なないよ。増える速さを遅くして保存する基本の方法はどれでしょう？",
	"食中毒予防の第一歩になる行いがあるよ。料理の前と食事の前に行うのはどれでしょう？"
];
/** 掲示板の栄養クイズを開く。現実の栄養・食べ物を直接聞く問題文を3択で選ぶ。
* 回廊のクイズモーダル(shrine-quiz-modal)の見せ方を流用する(タイトル・問いかけ行・選択肢・答え合わせ)。
* 正解・不正解どちらでも豆知識の本文を出して学べる。報酬や数値は無い。
* 村人の会話(vtVillagerTip)は今まで通り文章のまま。おまつりの掲示板(ステージ1・未クリア時)も文章のまま。 */
/**
* 2026/12/29修正(周MX): 掲示板クイズより手前に画面(確認ダイアログ・
* 縦持ちゲート・ロード画面・他のモーダル)があるか。選択肢と
* 「とじる」のクリックに手前判定が無く、焦点の残ったボタンへの
* 決定キー/残留クリックで手前画面の裏側の答え合わせ・閉鎖が
* 成立し得た(102仕分け・103屋台の周LJと同系統)。確認ダイアログは
* 共通走査の対象外のため別に見る。問題・報酬(無し)は変えない。
*/
/**
* 2026/12/29修正(周PK): 村の前面判定で共用する2つの印。悪夢ピエロの
* 登場演出(nightmareStagingActive)はモーダルではないため共通走査に
* 載らず、村人・村対象の入口(周NQ)以外では幕の裏の成立が残っていた。
* 食べる/ダイヤ確認パネルも共通走査の対象外で、村の店だけが見ていた。
*/
function vtNightmareStaging() {
	return typeof window.nightmareStagingActive !== "undefined" && !!window.nightmareStagingActive;
}
function vtEatDiamondConfirmOpen() {
	if (typeof document === "undefined") return false;
	for (const panelId of ["eat-confirm-panel", "diamond-confirm-panel"]) {
		const panel = document.getElementById(panelId);
		if (panel && (panel.style.display === "flex" || panel.style.display === "block")) return true;
	}
	return false;
}
function villageBoardQuizFrontBlocked() {
	if (typeof confirmDialogOpen !== "undefined" && confirmDialogOpen) return true;
	if (typeof window.confirmDialogOpen !== "undefined" && window.confirmDialogOpen) return true;
	// 周PK: 悪夢演出の幕・食べる/ダイヤ確認の裏では答え合わせ・閉鎖を
	// 成立させない(村の店の前面判定と同系統)。
	if (typeof vtNightmareStaging === "function" && vtNightmareStaging() || typeof vtEatDiamondConfirmOpen === "function" && vtEatDiamondConfirmOpen()) return true;
	return typeof window.isOtherOverlayVisible === "function" && window.isOtherOverlayVisible("shrine-quiz-modal");
}
function vtOpenBoardNutritionQuiz() {
	// 2026/12/28修正(周HO): 開く入口にもガードを置く(村の店の周FO/GJと
	// 同系統)。戦闘中・別会話中・村の店表示中の残留呼び出しや二重呼び出しで
	// クイズが重なって開くと、会話ロックと豆知識の順番だけが進んでいた。
	// 通常経路(かんばん会話の終了処理)は会話が閉じた後に呼ばれるため通る。
	if (typeof battleState !== "undefined" && battleState) return;
	if (typeof dialogueOpen !== "undefined" && dialogueOpen) return;
	if (typeof vtShopOpen !== "undefined" && vtShopOpen) return;
	// 2026/12/28修正(周IX): 村の場面を離れた後・確認/ステージ選択中・
	// 家の出入り暗転中も残留呼び出しで開かない(村の店の周GJ/HW・
	// 村対象使用の周EGと同系統)。かんばん会話の終了処理は村の中で
	// 会話が閉じた後に呼ばれるため通常経路は通る。順番も進めない。
	if (typeof vtActive !== "undefined" && !vtActive) return;
	if (typeof confirmDialogOpen !== "undefined" && confirmDialogOpen) return;
	if (typeof stageSelectOpen !== "undefined" && stageSelectOpen) return;
	if (typeof vtBusy !== "undefined" && vtBusy) return;
	// 2026/12/28修正(周JH): フィールドメニュー・釣り開始確認の裏でも
	// 残留呼び出しで開かない(村対象使用の周EGと同系統)。通常経路は
	// かんばん会話が閉じた後に呼ばれるため通る。順番も進めない。
	if (typeof isFieldMenuOpen === "function" && isFieldMenuOpen()) return;
	if (typeof fishingStartConfirmOpen !== "undefined" && fishingStartConfirmOpen) return;
	// 2026/12/29修正(周PK): 悪夢演出の幕・食べる/ダイヤ確認の裏でも
	// 残留呼び出しで開かない(答え合わせ側の前面判定と同系統。順番も
	// 進めない)。通常経路はかんばん会話が閉じた後に呼ばれるため通る。
	if (typeof villageBoardQuizFrontBlocked === "function" && villageBoardQuizFrontBlocked()) return;
	// 2026/12/28修正(周IJ): 共有モーダル表示中は開き直さない(回廊・
	// 隠し部屋の周HXと同系統)。会話ロックが落ちた状態の残留呼び出しで
	// 他所有者の問題・「とじる」処理を上書きし、豆知識の順番だけが
	// 進んでいた。通常経路は会話終了後に呼ばれるため通る。
	const alreadyOpen = document.getElementById("shrine-quiz-modal");
	if (alreadyOpen && alreadyOpen.style.display === "flex") return;
	const idx = vtBoardTipIndex % VILLAGE_NUTRITION_TIPS.length;
	const tip = VILLAGE_NUTRITION_TIPS[idx];
	const answer = VILLAGE_NUTRITION_QUIZ_ANSWERS[idx];
	const modal = document.getElementById("shrine-quiz-modal");
	const titleEl = document.getElementById("shrine-quiz-title");
	const qEl = document.getElementById("shrine-quiz-question");
	const optsEl = document.getElementById("shrine-quiz-options");
	const resultEl = document.getElementById("shrine-quiz-result");
	const nextBtn = document.getElementById("btn-shrine-quiz-next");
	const gateNoEl = document.getElementById("shrine-quiz-gate-no");
	if (!modal || !titleEl || !qEl || !optsEl || !resultEl || !nextBtn) return;
	vtBoardTipIndex += 1;
	if (typeof dialogueOpen !== "undefined") dialogueOpen = true;
	window.dialogueOpen = true;
	if (gateNoEl) gateNoEl.innerHTML = "";
	// 2026/12/16 追加(要望): ヒントボタンは学びの回廊のクイズ用。掲示板クイズでは出さない
	const triviaEl = document.getElementById("shrine-quiz-trivia");
	if (triviaEl) triviaEl.style.display = "none";
	const hintBtnEl = document.getElementById("btn-shrine-quiz-hint");
	const hintTextEl = document.getElementById("shrine-quiz-hint");
	// 2026/12/28修正(周JD): 隠すだけだと回廊・隠し部屋のヒント処理が
	// 残り、残留発火で他所有者のヒントが掲示板クイズに出得た。
	if (hintBtnEl) {
		hintBtnEl.style.display = "none";
		hintBtnEl.onclick = null;
	}
	if (hintTextEl) hintTextEl.style.display = "none";
	titleEl.textContent = "栄養クイズ";
	qEl.style.display = "";
	if (typeof updateVillagerHint === "function") updateVillagerHint(false);
	qEl.innerHTML = `<span class="quiz-question-text">${escapeHtml(VILLAGE_NUTRITION_QUIZ_QUESTIONS[idx])}</span>`;
	resultEl.style.display = "none";
	nextBtn.style.display = "none";
	nextBtn.textContent = "とじる";
	const dedicated = VILLAGE_NUTRITION_QUIZ_DISTRACTORS[idx];
	let wrongs;
	if (dedicated && dedicated.length >= 2) {
		wrongs = [dedicated[0], dedicated[1]];
	} else {
		const others = VILLAGE_NUTRITION_QUIZ_ANSWERS.filter((_a, i) => i !== idx);
		for (let i = others.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[others[i], others[j]] = [others[j], others[i]];
		}
		wrongs = [others[0], others[1]];
	}
	const options = [
		answer,
		wrongs[0],
		wrongs[1]
	];
	for (let i = options.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[options[i], options[j]] = [options[j], options[i]];
	}
	optsEl.style.display = "grid";
	optsEl.innerHTML = options.map((opt, i) => `<button class="btn quiz-option-btn" data-idx="${i}">${escapeHtml(opt)}</button>`).join("");
	modal.style.display = "flex";
	// 2026/12/25修正(周AP): 答え合わせは1回だけ(結果表示が後勝ちで替わらない)
	let boardQuizAnswered = false;
	// 2026/12/28修正(周JD): 答えた直後の二度押しで解説を読み飛ばさない。
	let boardQuizAnsweredAt = 0;
	optsEl.querySelectorAll("button[data-idx]").forEach((btn) => {
		btn.addEventListener("click", () => {
			if (boardQuizAnswered) return;
			// 2026/12/26修正(周CP): 閉じた後の残留選択肢で答え合わせしない
			if (modal.style.display !== "flex") return;
			// 2026/12/29修正(周MX): 手前画面の裏では答え合わせしない。
			// { once:true } だと弾かれた押下でボタンが死んで詰むため外し、
			// 二重回答は boardQuizAnswered の既存ガードで止める。
			if (typeof villageBoardQuizFrontBlocked === "function" && villageBoardQuizFrontBlocked()) return;
			boardQuizAnswered = true;
			boardQuizAnsweredAt = performance.now();
			const chosen = options[Number(btn.dataset.idx)];
			optsEl.style.display = "none";
			resultEl.style.display = "block";
			nextBtn.style.display = "inline-block";
			const tipHtml = typeof quizContentHtml === "function" ? quizContentHtml(tip) : "";
			if (chosen === answer) {
				resultEl.innerHTML = `せいかい！<br><span style="color:var(--green); font-size:12px;">${escapeHtml(answer)}</span>${tipHtml}`;
				if (typeof SFX !== "undefined" && typeof SFX.levelUp === "function") SFX.levelUp();
			} else {
				resultEl.innerHTML = `ざんねん……正解は「${escapeHtml(answer)}」<br><span style="color:#aaa; font-size:var(--fs-xs);">${escapeHtml(answer)}</span>${tipHtml}`;
				if (typeof SFX !== "undefined" && typeof SFX.captureFail === "function") SFX.captureFail();
			}
			// 2026/12/27修正(周FP): 答えたら隠れた選択肢へ焦点を残さず
			// 「とじる」へ移す(豆知識クイズの周FBと同系統)。
			nextBtn.focus({ preventScroll: true });
		});
	});
	nextBtn.onclick = () => {
		// 2026/12/27修正(周EY): 閉じた後の残留焦点から再発火しても、
		// 次に開いた会話のロックを落とさない(回廊クイズの周CPと同系統)
		if (modal.style.display !== "flex") return;
		// 2026/12/29修正(周MX): 手前画面の裏では背後だけ閉じない
		if (typeof villageBoardQuizFrontBlocked === "function" && villageBoardQuizFrontBlocked()) return;
		// 2026/12/28修正(周JD): 答える前の残留発火と二度押しでは閉じない。
		if (!boardQuizAnswered) return;
		if (performance.now() - boardQuizAnsweredAt < 400) return;
		modal.style.display = "none";
		// 2026/12/28修正(周IJ): 閉じた後は隠れた「とじる」へ焦点を残さない
		if (typeof nextBtn.blur === "function") nextBtn.blur();
		if (typeof dialogueOpen !== "undefined") dialogueOpen = false;
		document.body.classList.remove("dialogue-active");
		window.dialogueOpen = false;
	};
}
window.vtOpenBoardNutritionQuiz = vtOpenBoardNutritionQuiz;
/**
* 2026/12/27修正(周FE): 掲示板の栄養クイズは村会話の終了処理で開くため、
* 表示中は村会話の印(villageDialogueActive)が立っていない。共有モーダル
* 自体は回廊側の畳みでも閉じていたが、村側の状態(豆知識の順番と
* 「とじる」の残留処理)はセーブ置き換えを跨いで残り、置き換え後の
* 冒険の掲示板クイズが前の冒険の続きの豆知識から始まっていた。
* 村側の畳みで順番を先頭へ戻し、掲示板クイズ表示中なら閉じて
* 会話ロックも解く。回廊など他所のクイズ(同じ共有モーダル)は
* タイトルで見分けて閉じない。報酬は無いクイズで、問題・選択肢・
* 豆知識の内容と順番の決め方は変えない。
*/
function resetVillageBoardQuizForSaveRestore() {
	vtBoardTipIndex = 0;
	closeVillageBoardQuiz();
}
/**
* 2026/12/27修正(周GI): 掲示板クイズだけを閉じる(豆知識の順番は保つ)。
* 場面遷移(resetVillageTown)でも使うため、順番を先頭へ戻す
* セーブ置き換えの畳み(周FE)から切り分ける。回廊など他所のクイズ
* (同じ共有モーダル)はタイトルで見分けて閉じない。隠れた「とじる」や
* 選択肢へ焦点も残さない。
*/
function closeVillageBoardQuiz() {
	const modal = document.getElementById("shrine-quiz-modal");
	const titleEl = document.getElementById("shrine-quiz-title");
	if (!modal || !titleEl || titleEl.textContent !== "栄養クイズ") return false;
	const wasOpen = modal.style.display === "flex";
	if (!wasOpen) return false;
	modal.style.display = "none";
	const nextBtn = document.getElementById("btn-shrine-quiz-next");
	if (nextBtn) nextBtn.onclick = null;
	const activeEl = document.activeElement;
	if (activeEl && modal.contains(activeEl) && typeof activeEl.blur === "function") {
		activeEl.blur();
	}
	if (typeof dialogueOpen !== "undefined") dialogueOpen = false;
	document.body.classList.remove("dialogue-active");
	window.dialogueOpen = false;
	return true;
}
// 2026/12/27修正(周GL): 場面遷移の共通掃除からも所有者を見分けて
// 畳めるよう公開する(豆知識の順番は保つ。周GIの場面遷移と同じ扱い)
window.closeVillageBoardQuiz = closeVillageBoardQuiz;
window.resetVillageBoardQuizForSaveRestore = resetVillageBoardQuizForSaveRestore;
let vtActive = false;
let vtStageNo = 0;
let vtTargets = [];
let vtBusy = false;
// 2026/12/28追加(周IX): 家の出入り暗転中かを村人近接判定(maze-generate.ts)から見るための公開口
window.vtIsBusy = () => vtBusy;
// 2026/12/27追加(周GW): 家の出入り暗転の世代。暗転の待ち中にセーブ置き換え・
// 場面遷移が起きたら世代を進め、古い移動タイマーが置き換え後・遷移先の
// 暗転・忙しさ・抑制を消したり移動を成立させたりしないようにする。
let vtGoGeneration = 0;
let vtZWasDown = false;
// 2026/12/29修正(周LD): 村対象(かんばん・家の出入り・かご等)の押下状態も
// 共通の押下同期(syncMazeInteractKeyState)から更新できるようにする。
// 含めないと、村人・トレーナーへの押下が消費されても同じフレーム後段の
// 村対象判定では新しい押下として成立し、クールダウン中の村人と材料かご
// 等が重なる位置で話すつもりの押下がかご取得・出入りになっていた
// (村人・トレーナーを同期へ含めた周HRと同系統)。村対象は Space も
// 決定キーに含むため、Z/Enter だけの同期(false)では Space 長押し中の
// 押下状態を落とさない。判定・報酬は不変で、押し直せば従来どおり。
function syncVillageTownInteractKeyState(down) {
	const keys = typeof window !== "undefined" && window.keys ? window.keys : {};
	vtZWasDown = down || !!keys[" "];
}
window.syncVillageTownInteractKeyState = syncVillageTownInteractKeyState;
let vtSuppressUntil = 0;
let vtLastUpdateAt = 0;
let vtShopOpen = false;
let vtShopKind = "item";
let vtShopTheme = VILLAGE_THEME_DEFAULT;
// 2026/12/26追加(周CR): 開店した時点の冒険(storyFlagsの実体)。店・購入確認を
// 開いたままセーブ競合控え復元・ファイル読み込みで冒険が置き換わったら、
// 置き換え前の品揃え・価格で置き換え後の冒険の購入/ツケを成立させない
// (loadGameはstoryFlagsの実体を差し替えるため同一性で照合できる。周CPと同系統)。
let vtShopOpenedStoryFlags = null;
// 2026/12/26追加(周CR): 置き換え後の冒険では未解放の村に残っていたら、
// 場面を作り直すまで店を開き直せないようにする(解放条件そのものは不変)。
let vtShopBlockedAfterSaveRestore = false;
/**
* 収穫祭かごの取得包絡(2026/12/16 追加・モーション点検ループ15)。
* 以前は取得瞬間に basket.visible=false で二値消失していた。短時間
* 持ち上げながら縮めてから消す(取得条件・報酬・セーブは不変)。
* 素材は vtMat の共有キャッシュのため不透明度は触らない。
*/
const VT_BASKET_EXIT_SEC = .35;
let vtBasketExits = [];
let vtBasketExitLastEnvSec = null;
/** かご退場の1フレーム分の進み(秒)。環境時計の差分だけを数える。 */
function vtBasketExitStepDt(lastEnvSec, envSec) {
	if (lastEnvSec === null || !Number.isFinite(envSec)) return 0;
	return Math.max(0, Math.min(.1, envSec - lastEnvSec));
}
function vtTickBasketExits() {
	// 2026/12/16 修正(モーション点検ループ34): 実時間の差分で進めていたため、
	// 取得直後に会話・メニュー・戦闘・縦持ちで止まると、復帰フレームで
	// 上限0.1秒分(退場0.35秒の約3割)が一気に進んでかごが跳んでいた。
	// フィールド環境時計(停止中は進まない)基準にする。退場の長さ・
	// 取得条件・報酬は不変。環境時計が無い抽出環境では実時間に落ちる。
	const envSec = typeof window.fieldEnvTimeSec === "function" ? window.fieldEnvTimeSec() : performance.now() / 1e3;
	const dt = vtBasketExitStepDt(vtBasketExitLastEnvSec, envSec);
	vtBasketExitLastEnvSec = envSec;
	if (vtBasketExits.length === 0) return;
	vtBasketExits = vtBasketExits.filter((exit) => {
		exit.t += dt / VT_BASKET_EXIT_SEC;
		const c = Math.max(0, Math.min(1, exit.t));
		const e = c * c * (3 - 2 * c);
		const scale = Math.max(.001, 1 - e);
		exit.basket.scale.set(scale, scale, scale);
		exit.basket.position.y = exit.baseY + e * .6;
		if (c >= 1) {
			exit.basket.visible = false;
			return false;
		}
		return true;
	});
}
/* ---------------------------------------------------------
小さな部品(箱・床・壁)
--------------------------------------------------------- */
/** 同じ色のマテリアルは使い回す(村を出るときにvtResetMaterials()で空にする) */
const vtMatCache = {};
function vtMat(color, emissive = 0) {
	const key = `${color}:${emissive}`;
	const hit = vtMatCache[key];
	if (hit) return hit;
	const m = new THREE.MeshStandardMaterial({
		color,
		flatShading: true,
		roughness: .9
	});
	// 村の発光面がブルームの閾値を行き来して、カメラ移動時に白くちらつくのを防ぐ。
	if (emissive) {
		m.emissive.setHex(emissive);
		m.emissiveIntensity = .55;
	}
	vtMatCache[key] = m;
	return m;
}
function vtResetMaterials() {
	for (const k in vtMatCache) delete vtMatCache[k];
}
function vtInstanced(geo, color, items, basic = false, mat) {
	if (!items.length) return;
	const mesh = new THREE.InstancedMesh(geo, mat ?? (basic ? new THREE.MeshBasicMaterial({ color }) : vtMat(color)), items.length);
	const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
	const pos = new THREE.Vector3(), sc = new THREE.Vector3();
	items.forEach((it, i) => {
		e.set(0, it.ry ?? 0, 0);
		q.setFromEuler(e);
		pos.set(it.x, it.y, it.z);
		sc.set(it.sx ?? 1, it.sy ?? 1, it.sz ?? 1);
		m.compose(pos, q, sc);
		mesh.setMatrixAt(i, m);
	});
	mesh.instanceMatrix.needsUpdate = true;
	mesh.frustumCulled = false;
	vtAdd(mesh);
}
function vtBox(parent, w, h, d, x, y, z, color, emissive = 0) {
	const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), vtMat(color, emissive));
	m.position.set(x, y, z);
	parent.add(m);
	return m;
}
function vtAdd(obj) {
	if (window.scene) window.scene.add(obj);
	stageDecorations.push(obj);
}
function vtCollider(x, z, w, d) {
	mazeWallColliders.push({
		minX: x - w / 2,
		maxX: x + w / 2,
		minZ: z - d / 2,
		maxZ: z + d / 2
	});
}
function vtPlane(w, d, x, z, color, y = .03) {
	const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), vtMat(color));
	m.rotation.x = -Math.PI / 2;
	m.position.set(x, y, z);
	m.receiveShadow = true;
	vtAdd(m);
}
function vtWall(x, z, w, d, h, color) {
	const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), vtMat(color));
	m.position.set(x, h / 2, z);
	if (window.scene) window.scene.add(m);
	mazeWallMeshes.push(m);
	vtCollider(x, z, w, d);
}
/** 木をまとめて立てる。solid=trueなら当たり判定あり。sは大きさの倍率 */
function vtTreeBatch(list, leaf, solid) {
	const base = list.map((t) => ({
		x: t.x,
		z: t.z,
		ry: Math.random() * Math.PI * 2,
		sx: t.s ?? 1,
		sy: t.s ?? 1,
		sz: t.s ?? 1
	}));
	const at = (h) => base.map((t) => ({
		...t,
		y: h * t.sy
	}));
	vtInstanced(new THREE.CylinderGeometry(.18, .26, 1.2, 7), 6965806, at(.6));
	vtInstanced(new THREE.ConeGeometry(1, 1.5, 7), leaf, at(1.5));
	vtInstanced(new THREE.ConeGeometry(.75, 1.3, 7), leaf, at(2.3));
	if (solid) list.forEach((t) => obstacles.push({
		x: t.x,
		z: t.z,
		r: .6 * (t.s ?? 1)
	}));
}
function vtLanterns(list) {
	vtInstanced(new THREE.BoxGeometry(.12, 1.7, .12), 3813926, list.map((p) => ({
		x: p.x,
		y: .85,
		z: p.z
	})));
	vtInstanced(new THREE.SphereGeometry(.2, 10, 10), 0xfff2c0, list.map((p) => ({
		x: p.x,
		y: 1.8,
		z: p.z
	})), true);
	list.forEach((p) => obstacles.push({
		x: p.x,
		z: p.z,
		r: .25
	}));
}
function vtFlowerBeds(list, accent) {
	vtInstanced(new THREE.BoxGeometry(1.1, .2, .7), 5914152, list.map((p) => ({
		x: p.x,
		y: .1,
		z: p.z
	})));
	const bloom = new THREE.SphereGeometry(.16, 8, 8);
	[
		[-.35, 0xff6f91],
		[0, 0xffd447],
		[.35, accent]
	].forEach(([dx, c]) => vtInstanced(bloom, c, list.map((p) => ({
		x: p.x + dx,
		y: .36,
		z: p.z
	}))));
	// 花だんの木の枠は固いので、通り抜けられないようにする(大通りや家の入口はふさがない大きさ)
	list.forEach((p) => obstacles.push({
		x: p.x,
		z: p.z,
		r: .55
	}));
}
function vtBarrel(x, z) {
	const b = new THREE.Mesh(new THREE.CylinderGeometry(.4, .4, .8, 10), vtMat(8016434));
	b.position.set(x, .4, z);
	vtAdd(b);
	obstacles.push({
		x,
		z,
		r: .45
	});
}
/* ---------------------------------------------------------
外観: 建物 (2026/12/02 変更: 屋根の形を4種類に増やす)
cone=今まで通りの四角すい屋根 / gable=三角屋根(三角柱) / dome=丸屋根(半球) / flat=平屋根(へりつき)
建物の種類とステージのテーマごとに、配置の表(VILLAGE_LAYOUTS)で屋根を選ぶ。
--------------------------------------------------------- */
function vtBuilding(x, z, w, d, h, th, sign, shop, roof = "cone") {
	const g = new THREE.Group();
	g.position.set(x, 0, z);
	vtBox(g, w + .2, .35, d + .2, 0, .175, 0, 8024168);
	vtBox(g, w, h, d, 0, h / 2, 0, th.wall);
	const big = Math.max(w, d);
	if (roof === "gable") {
		// 三角屋根: 三角形を建物の幅いっぱいに押し出した三角柱。棟は幅方向に走る
		const tri = new THREE.Shape();
		tri.moveTo(-d / 2 - .3, 0);
		tri.lineTo(d / 2 + .3, 0);
		tri.lineTo(0, 1.5);
		tri.closePath();
		const gableGeo = new THREE.ExtrudeGeometry(tri, {
			depth: w + .3,
			bevelEnabled: false
		});
		gableGeo.translate(0, 0, -(w + .3) / 2);
		const gable = new THREE.Mesh(gableGeo, vtMat(th.roof));
		gable.position.y = h;
		g.add(gable);
	} else if (roof === "dome") {
		// 丸屋根: 半球を建物の footprint に合わせてつぶす
		const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), vtMat(th.roof));
		dome.scale.set(w / 2 + .3, 1.5, d / 2 + .3);
		dome.position.y = h;
		g.add(dome);
	} else if (roof === "flat") {
		// 平屋根: 薄い天板+へり(パラペット)。古びた村の、くずれた屋根の感じ
		vtBox(g, w + .3, .25, d + .3, 0, h + .12, 0, th.roof);
		vtBox(g, w + .3, .4, .12, 0, h + .4, d / 2 + .1, th.roof);
		vtBox(g, w + .3, .4, .12, 0, h + .4, -d / 2 - .1, th.roof);
		vtBox(g, .12, .4, d + .3, w / 2 + .1, h + .4, 0, th.roof);
		vtBox(g, .12, .4, d + .3, -w / 2 - .1, h + .4, 0, th.roof);
	} else {
		const roofGeo = new THREE.ConeGeometry(big * .78, 1.6, 4);
		roofGeo.rotateY(Math.PI / 4);
		const cone = new THREE.Mesh(roofGeo, vtMat(th.roof));
		cone.scale.set(w / big, 1, d / big);
		cone.position.y = h + .8;
		g.add(cone);
	}
	// 煙突。平屋根は天板が低いので、少し低めにつける
	vtBox(g, .5, 1.2, .5, w * .3, roof === "flat" ? h + .7 : h + .9, -d * .2, 6969936);
	vtBox(g, .95, 1.55, .12, 0, .8, d / 2 + .03, 4861468);
	// 入口の敷きマットは、小道(0.045)の上にかかる位置にあるため、同じ高さだと面が競合してチカチカする。少し浮かせて避ける
	vtBox(g, 1.5, .04, .9, 0, .055, d / 2 + .55, th.accent, th.accent);
	[-1, 1].forEach((s) => vtBox(g, .7, .6, .06, s * w * .3, h * .62, d / 2 + .03, 0xffe9a0, 0xffd070));
	if (shop) {
		const aw = vtBox(g, w * .72, .12, 1, 0, 2.05, d / 2 + .5, th.accent);
		aw.rotation.x = .25;
	}
	const board = typeof buildSignboard === "function" ? buildSignboard(sign, "#fff1ea") : null;
	if (board) {
		board.position.set(0, h - .6, d / 2 + .1);
		board.scale.set(1.8, 1.8, 1.8);
		g.add(board);
	}
	vtAdd(g);
	vtCollider(x, z, w, d);
}
const VILLAGE_LOOK = {
	1: {
		sky: 0xe8a8c6,
		ground: 9096074,
		near: 30,
		far: 80,
		hemi: .7,
		sun: .55
	},
	2: {
		sky: 0xa8d8a0,
		ground: 8370288,
		near: 30,
		far: 80,
		hemi: .7,
		sun: .55
	},
	3: {
		sky: 9427168,
		ground: 0xd8c88a,
		near: 30,
		far: 80,
		hemi: .72,
		sun: .55
	},
	5: {
		sky: 0x9fd4e8,
		ground: 7189391,
		near: 28,
		far: 78,
		hemi: .7,
		sun: .5
	},
	6: {
		sky: 8175852,
		ground: 0xc8b88c,
		near: 30,
		far: 80,
		hemi: .72,
		sun: .55
	},
	7: {
		sky: 0xe8a070,
		ground: 0x9a7a58,
		near: 26,
		far: 74,
		hemi: .68,
		sun: .55
	},
	8: {
		sky: 0xf0c890,
		ground: 0xb8a060,
		near: 28,
		far: 78,
		hemi: .7,
		sun: .55
	},
	12: {
		sky: 3814744,
		ground: 3821624,
		near: 16,
		far: 58,
		hemi: .7,
		sun: .42
	},
	13: {
		sky: 0xe8a0b0,
		ground: 0xc09a94,
		near: 24,
		far: 72,
		hemi: .7,
		sun: .5
	}
};
const VILLAGE_LOOK_DEFAULT = {
	sky: 9425128,
	ground: 8372074,
	near: 30,
	far: 80,
	hemi: .7,
	sun: .55
};
/** 家の中: 外が見えても明るい空にならないよう、暗い茶色の背景に切り替える */
const VILLAGE_INDOOR_LOOK = {
	sky: 1709072,
	near: 16,
	far: 40,
	hemi: .85,
	sun: .45
};
let vtLook = null;
let vtSavedAtmo = null;
function vtApplyAtmo(a) {
	const scene = window.scene;
	if (scene && scene.background && typeof scene.background.setHex === "function") scene.background.setHex(a.sky);
	if (scene && scene.fog) {
		scene.fog.color.setHex(a.sky);
		scene.fog.near = a.near;
		scene.fog.far = a.far;
	}
	if (window.hemi) window.hemi.intensity = a.hemi;
	if (window.sun) window.sun.intensity = a.sun;
}
/** 村に入る直前の空・霧・光を控えておく(setupStageVillageがそのステージの雰囲気を設定した直後の値) */
function vtSaveAtmo() {
	const scene = window.scene;
	if (vtSavedAtmo || !scene || !scene.fog || !scene.background) return;
	vtSavedAtmo = {
		bg: scene.background.getHex(),
		fog: scene.fog.color.getHex(),
		near: scene.fog.near,
		far: scene.fog.far,
		hemi: window.hemi ? window.hemi.intensity : .7,
		sun: window.sun ? window.sun.intensity : .55
	};
}
function vtRestoreAtmo() {
	const saved = vtSavedAtmo;
	vtSavedAtmo = null;
	vtLook = null;
	window.vtIndoor = false;
	const scene = window.scene;
	if (!saved || !scene) return;
	if (scene.background && typeof scene.background.setHex === "function") scene.background.setHex(saved.bg);
	if (scene.fog) {
		scene.fog.color.setHex(saved.fog);
		scene.fog.near = saved.near;
		scene.fog.far = saved.far;
	}
	if (window.hemi) window.hemi.intensity = saved.hemi;
	if (window.sun) window.sun.intensity = saved.sun;
}
function vtSetIndoor(indoor) {
	if (!vtLook) return;
	// 2026/12/03 追加(第3周QA・R3-1): 家の中かどうかを記録する。applyFieldAtmosphere()
	// (weather-time.ts、毎秒)が時間帯・天気の雰囲気をシーンへ適用する際、家の中の暗い
	// 背景を上書きしてしまわないよう、こちらを見て適用を止める。外へ出る・村を出るときは
	// false に戻る(vtGo の出入り・vtRestoreAtmo・buildVillageTown)。
	window.vtIndoor = indoor;
	vtApplyAtmo(indoor ? VILLAGE_INDOOR_LOOK : vtLook);
}
function vtShade(hex, k) {
	const ch = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
	return ch(hex >> 16 & 255) << 16 | ch(hex >> 8 & 255) << 8 | ch(hex & 255);
}
/** 外周(柵・木立ち・丘)を、村の外側へ並べる位置を返す。distは村の端からの距離。
*  roundのときは円の半径で、square/Lのときは四角の辺への投影で決める */
function vtOuterPos(i, n, half, dist, shape = "square") {
	const a = i / n * Math.PI * 2 + Math.random() * .2;
	const cx = Math.cos(a), cz = Math.sin(a);
	if (shape === "round") return {
		x: cx * (half + dist),
		z: cz * (half + dist)
	};
	const k = (half + dist) / Math.max(Math.abs(cx), Math.abs(cz));
	return {
		x: cx * k,
		z: cz * k
	};
}
/** 丸い村の柵。円に沿って杭と横板を並べる。北のゲートの前だけ切る(四角い村と同じ) */
function vtRoundFence(half, wood) {
	const fence = new THREE.Group();
	const N = 36;
	const posts = [];
	const r = half - .2;
	for (let i = 0; i < N; i++) {
		const a = i / N * Math.PI * 2;
		const x = Math.cos(a) * r, z = Math.sin(a) * r;
		const a2 = (i + 1) / N * Math.PI * 2;
		const x2 = Math.cos(a2) * r, z2 = Math.sin(a2) * r;
		const gapHere = Math.abs(x) < 2.2 && z < -(half - 3);
		const gapNext = Math.abs(x2) < 2.2 && z2 < -(half - 3);
		if (!gapHere) posts.push({
			x,
			y: .5,
			z
		});
		if (gapHere || gapNext) continue;
		const midX = (x + x2) / 2, midZ = (z + z2) / 2;
		const len = Math.hypot(x2 - x, z2 - z);
		const ang = Math.atan2(z2 - z, x2 - x);
		[.45, .85].forEach((y) => {
			const rail = vtBox(fence, len, .1, .08, midX, y, midZ, wood);
			rail.rotation.y = -ang;
		});
	}
	vtAdd(fence);
	vtInstanced(new THREE.BoxGeometry(.16, 1, .16), 6965806, posts);
}
/** 地面の見た目(まだら・道・広場)を1枚のテクスチャに描く。
*  2026/12/10 変更(実機指摘): 円の面を並べるまだらは、境目が多角形の
*  平らな面として読めて不自然だった。境目のない柔らかい濃淡と、
*  縁をぼかした道・広場をキャンバスに描き、1枚の面に貼る形へ変える。
*  下地(0.02)の上に重ねるため polygonOffset で競合を防ぐ。 */
function vtHexCss(hex, alpha) {
	return `rgba(${hex >> 16 & 255},${hex >> 8 & 255},${hex & 255},${alpha})`;
}
function vtGroundTexture(ground, half, shape) {
	const S = 1024, E = 46, sc = S / E;
	const canvas = document.createElement("canvas");
	canvas.width = S;
	canvas.height = S;
	const ctx = canvas.getContext("2d");
	if (!ctx) return null;
	const px = (x) => (x + E / 2) * sc;
	const pz = (z) => (z + E / 2) * sc;
	ctx.fillStyle = vtHexCss(ground, 1);
	ctx.fillRect(0, 0, S, S);
	// 柔らかいまだら: 中心から薄れる円形グラデーションを重ねる(境目が出ない)
	for (let i = 0; typeof ctx.createRadialGradient === "function" && i < 120; i++) {
		const x = (Math.random() * 2 - 1) * (half + 3);
		const z = (Math.random() * 2 - 1) * (half + 3);
		const r = (.9 + Math.random() * 2.6) * sc;
		const lite = i % 2 === 0;
		const col = vtShade(ground, lite ? 1.05 + Math.random() * .05 : .9 + Math.random() * .05);
		const g = ctx.createRadialGradient(px(x), pz(z), 0, px(x), pz(z), r);
		g.addColorStop(0, vtHexCss(col, .17));
		g.addColorStop(1, vtHexCss(col, 0));
		ctx.fillStyle = g;
		ctx.beginPath();
		ctx.arc(px(x), pz(z), r, 0, Math.PI * 2);
		ctx.fill();
	}
	// 細かい粒で草地の質感を足す
	for (let i = 0; i < 2600; i++) {
		ctx.fillStyle = Math.random() < .5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)";
		ctx.fillRect(Math.random() * S, Math.random() * S, 1 + Math.random() * 2, 1 + Math.random() * 2);
	}
	// 道: 縁を何層にも分けて薄く広げ、硬い境目を作らない
	const road = 0xb59a78;
	const softRect = (x0, z0, x1, z1) => {
		for (let k = 6; k >= 0; k--) {
			const e = k * .1;
			ctx.fillStyle = vtHexCss(road, k === 0 ? 1 : .15);
			ctx.fillRect(px(x0 - e), pz(z0 - e), (x1 - x0 + e * 2) * sc, (z1 - z0 + e * 2) * sc);
		}
		// 道の粒(踏み固めた土の質感)
		ctx.save();
		ctx.beginPath();
		ctx.rect(px(x0), pz(z0), (x1 - x0) * sc, (z1 - z0) * sc);
		ctx.clip();
		for (let i = 0; i < 260; i++) {
			ctx.fillStyle = Math.random() < .5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
			ctx.fillRect(px(x0 + Math.random() * (x1 - x0)), pz(z0 + Math.random() * (z1 - z0)), 1.5, 1.5);
		}
		ctx.restore();
	};
	softRect(-1.4, -(half - 1), 1.4, half - 1);
	softRect(-(half - 2), -2.1, half - 2, .1);
	softRect(-(half - 2), 8.2, half - 2, 10.2);
	// 広場: 円の縁をグラデーションで薄れさせ、輪は柔らかく描く
	const plazaR = shape === "round" ? 5.2 : 4.6;
	if (typeof ctx.createRadialGradient === "function") {
		const pg = ctx.createRadialGradient(px(0), pz(0), 0, px(0), pz(0), (plazaR + 1) * sc);
		pg.addColorStop(0, vtHexCss(0xcdb894, 1));
		pg.addColorStop(plazaR / (plazaR + 1), vtHexCss(0xcdb894, 1));
		pg.addColorStop(1, vtHexCss(0xcdb894, 0));
		ctx.fillStyle = pg;
	} else {
		ctx.fillStyle = vtHexCss(0xcdb894, 1);
	}
	ctx.beginPath();
	ctx.arc(px(0), pz(0), (plazaR + 1) * sc, 0, Math.PI * 2);
	ctx.fill();
	ctx.save();
	ctx.beginPath();
	ctx.arc(px(0), pz(0), plazaR * sc, 0, Math.PI * 2);
	ctx.clip();
	for (let i = 0; i < 320; i++) {
		const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * plazaR;
		ctx.fillStyle = Math.random() < .5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)";
		ctx.fillRect(px(Math.cos(a) * rr), pz(Math.sin(a) * rr), 1.5, 1.5);
	}
	ctx.restore();
	ctx.strokeStyle = vtHexCss(9271904, .45);
	ctx.lineWidth = .3 * sc;
	ctx.shadowColor = vtHexCss(9271904, .45);
	ctx.shadowBlur = .35 * sc;
	ctx.beginPath();
	ctx.arc(px(0), pz(0), (plazaR + .15) * sc, 0, Math.PI * 2);
	ctx.stroke();
	ctx.shadowBlur = 0;
	// テクスチャの縁を薄れさせ、下地の色へなじませる(継ぎ目を出さない)
	ctx.globalCompositeOperation = "destination-out";
	const feather = 2 * sc;
	const edges = [
		[
			0,
			0,
			feather,
			0
		],
		[
			S,
			0,
			S - feather,
			0
		],
		[
			0,
			0,
			0,
			feather
		],
		[
			0,
			S,
			0,
			S - feather
		]
	];
	edges.forEach(([x0, y0, x1, y1]) => {
		const g = ctx.createLinearGradient(x0, y0, x1, y1);
		g.addColorStop(0, "rgba(0,0,0,1)");
		g.addColorStop(1, "rgba(0,0,0,0)");
		ctx.fillStyle = g;
		ctx.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0) || S, Math.abs(y1 - y0) || S);
	});
	ctx.globalCompositeOperation = "source-over";
	const tex = new THREE.CanvasTexture(canvas);
	tex.anisotropy = 4;
	tex.needsUpdate = true;
	return tex;
}
function vtBuildGroundOverlay(ground, half, shape) {
	const tex = vtGroundTexture(ground, half, shape);
	if (!tex) return;
	const m = new THREE.MeshStandardMaterial({
		map: tex,
		transparent: true,
		roughness: .95
	});
	m.polygonOffset = true;
	m.polygonOffsetFactor = -1;
	m.polygonOffsetUnits = -1;
	const mesh = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), m);
	mesh.rotation.x = -Math.PI / 2;
	mesh.position.set(0, .03, 0);
	mesh.receiveShadow = true;
	vtAdd(mesh);
}
function vtBuildBackdrop(look, th, half, shape = "square") {
	// 地面: 迷路の石の床を隠して、草(や砂)の地面に差し替える。色のまだらで平らな面の単調さを消す
	if (typeof mazeFloorMesh !== "undefined" && mazeFloorMesh) mazeFloorMesh.visible = false;
	// 迷路床(0.01)や元の地形と同じ高さに置くと、村の端や道の下で
	// Zファイティングが起きるため、村の下地は少しだけ上げる。
	vtPlane(120, 120, 0, 0, look.ground, .02);
	// まだら・道・広場は vtBuildGround のテクスチャ面で描く(境目のない柔らかい濃淡)
	// 外周の壁は見えなくして(当たり判定はそのまま)、木の柵に置き換える。
	// 村の境界にある壁だけを隠す(家の中の壁は村の外れ(x=70〜)にあり、ここではまだ作られていないので、範囲で区別する)
	mazeWallMeshes.forEach((m) => {
		if (Math.abs(m.position.x) <= half + 1 && Math.abs(m.position.z) <= half + 1) m.visible = false;
	});
	const wood = th.rarity >= 5 ? 5917242 : 9071174;
	if (shape === "round") {
		vtRoundFence(half, wood);
	} else {
		const fence = new THREE.Group();
		const posts = [];
		for (let side = 0; side < 4; side++) {
			const alongX = side < 2;
			const line = (side % 2 === 0 ? -1 : 1) * (half - .2);
			for (let t = -half + 1; t <= half - 1 + .01; t += 2) {
				if (side === 0 && Math.abs(t) < 2.2) continue;
				posts.push({
					x: alongX ? t : line,
					y: .5,
					z: alongX ? line : t
				});
			}
			const ranges = side === 0 ? [[-half, -2.2], [2.2, half]] : [[-half, half]];
			ranges.forEach(([a, b]) => {
				const len = b - a, mid = (a + b) / 2;
				[.45, .85].forEach((y) => {
					if (alongX) vtBox(fence, len, .1, .08, mid, y, line, wood);
					else vtBox(fence, .08, .1, len, line, y, mid, wood);
				});
			});
		}
		vtAdd(fence);
		vtInstanced(new THREE.BoxGeometry(.16, 1, .16), 6965806, posts);
	}
	// 遠景: 柵の外の木立ちと、その向こうのなだらかな丘(カメラに映るのはプレイヤーが端に寄ったときだけ)
	const woods = [];
	for (let i = 0; i < 30; i++) {
		const p = vtOuterPos(i, 30, half, 2 + Math.random() * 7, shape);
		woods.push({
			x: p.x,
			z: p.z,
			s: .8 + Math.random() * .7
		});
	}
	vtTreeBatch(woods, th.leaf, false);
	const hills = [];
	for (let i = 0; i < 12; i++) {
		const p = vtOuterPos(i, 12, half, 13 + Math.random() * 6, shape);
		const rad = 6 + Math.random() * 4;
		hills.push({
			x: p.x,
			y: -rad * .1,
			z: p.z,
			sx: rad * 1.3,
			sy: rad * .45,
			sz: rad
		});
	}
	vtInstanced(new THREE.SphereGeometry(1, 16, 10), vtShade(look.ground, .78), hills);
}
/* ---------------------------------------------------------
外観: 地面・飾り・隠し宝箱
shape: roundのときは広場を大きくする。Lのときは東側に港の水たまりと荷箱を置く(漁村の船着き場)。
rects: 建物の四角(当たり判定つき)。木が建物と重ならないよう、近い木は立てない。
--------------------------------------------------------- */
function vtRectDist(x, z, r) {
	const dx = Math.max(Math.abs(x - r.x) - r.w / 2, 0);
	const dz = Math.max(Math.abs(z - r.z) - r.d / 2, 0);
	return Math.hypot(dx, dz);
}
function vtBuildGround(th, half, shape = "square", rects = []) {
	// まだら・道・広場は1枚のテクスチャ面で描く(縁をぼかして草地へなじませる)
	vtBuildGroundOverlay(vtLook ? vtLook.ground : VILLAGE_LOOK_DEFAULT.ground, half, shape);
	const lamps = [], beds = [];
	[
		11,
		7.2,
		-5.6,
		-9.6
	].forEach((z) => {
		lamps.push({
			x: -1.9,
			z
		}, {
			x: 1.9,
			z
		});
	});
	[
		10.4,
		3.8,
		-6.4,
		-10
	].forEach((z) => {
		beds.push({
			x: -2.5,
			z
		}, {
			x: 2.5,
			z
		});
	});
	vtLanterns(lamps);
	vtFlowerBeds(beds, th.accent);
	// 木は建物と重ならない位置だけに立てる(配置を変えた村で、木が建物の中に生えないようにする)
	// 2026/12/12 修正: 柵際の木(±12,∓12等)と柵の間の通行幅が0.25しかなく、柵角の
	// くぼみに入ると出られないポケットになっていた(実プレイ検証で確定)。
	// 木は柵から通行幅0.9以上を確保できる位置まで内側へ寄せる
	// (木の当たり半径0.6+プレイヤー0.5+壁判定0.4+余裕0.9 → |座標| <= half-2.65)。
	const treeLim = half - 2.65;
	const treeSpots = [
		[-12, -12],
		[12, -12],
		[-12, 11.6],
		[12, 11.6],
		[12.2, 1.2],
		[-12.2, 1.2],
		[-12.6, -8.6],
		[-8.6, -10.2],
		[12, -8.4]
	].map(([x, z]) => ({
		x: Math.max(-treeLim, Math.min(treeLim, x)),
		z: Math.max(-treeLim, Math.min(treeLim, z))
	})).filter((p) => rects.every((r) => vtRectDist(p.x, p.z, r) >= 1)).map((p) => {
		for (const r of rects) {
			const passage = vtRectDist(p.x, p.z, r) - (.6 + .5) - .4;
			if (passage >= 0 && passage < .9) {
				const cx = Math.max(r.x - r.w / 2, Math.min(p.x, r.x + r.w / 2));
				const cz = Math.max(r.z - r.d / 2, Math.min(p.z, r.z + r.d / 2));
				let dx = p.x - cx, dz = p.z - cz;
				const len = Math.hypot(dx, dz) || 1;
				dx /= len;
				dz /= len;
				const push = .95 - passage;
				p = {
					x: Math.max(-treeLim, Math.min(treeLim, p.x + dx * push)),
					z: Math.max(-treeLim, Math.min(treeLim, p.z + dz * push))
				};
			}
		}
		return p;
	}).filter((p) => rects.every((r) => {
		const passage = vtRectDist(p.x, p.z, r) - (.6 + .5) - .4;
		return passage < 0 || passage >= .9;
	}));
	vtTreeBatch(treeSpots, th.leaf, true);
	// L字の村(漁村)の船着き場: 東側に水たまりと荷箱を置く。水たまりは歩けない(当たり判定つき)
	if (shape === "L") {
		// 水たまりの2枚の面と、下を通る小道(0.045)は、高さが近いと面が競合してチカチカするため、間隔を広げて重ねる
		// 2026/12/12 修正: 水たまり(11,-3)と北の建物の間の通行幅が0.01しかなく
		// 細い隙間になっていたため、水たまりを南へ1.0移して通行幅を確保した
		vtPlane(4, 4.5, 11, -2, 4886728, .065);
		vtPlane(3.2, 3.7, 11, -2, 6992096, .08);
		obstacles.push({
			x: 11,
			z: -2,
			r: 2.4
		});
		vtBarrel(8.3, -.5);
		vtBarrel(10.2, -4.8);
	}
}
/* ---------------------------------------------------------
家の中(村の外れに作った小部屋)
--------------------------------------------------------- */
function vtKeeper(x, z) {
	// 2026/11/04 変更: 店主は老人ではなく「てんしゅ」の見た目(村ごとに男女・色が変わる)
	const keeperName = `てんしゅ${vtStageNo}`;
	const m = typeof window.buildVillagerNPC === "function" ? window.buildVillagerNPC({ name: keeperName }) : new THREE.Group();
	m.position.set(x, 0, z);
	vtAdd(m);
	if (typeof window.registerAssetPendingModel === "function") {
		window.registerAssetPendingModel(m, () => {
			const fresh = window.buildVillagerNPC({ name: keeperName });
			if (fresh) {
				fresh.position.set(0, 0, 0);
				fresh.rotation.set(0, 0, 0);
			}
			return fresh;
		});
	}
	// 店主だけ完全静止にならないよう、村人の待機更新へ登録する(会話は店側が担当)
	const pending = window.vtPendingKeepers || [];
	pending.push({
		mesh: m,
		dialogueLines: null,
		cooldownUntil: 0,
		idleOnly: true
	});
	window.vtPendingKeepers = pending;
}
function vtInterior(kind, idx, th, outX, outZ) {
	const cx = 70 + idx * 24, cz = 0, W = 10, D = 8;
	// 床の色はテーマの壁色から作る(どの村の家の中も、同じ茶色の床にならないようにする)
	vtPlane(W, D, cx, cz, vtShade(th.wall, .55), .045);
	// じゅうたんは床(0.045)と高さが近いと面が競合してチカチカするため、間隔を広げる
	vtPlane(4.4, 2.8, cx, cz + .8, th.roof, .075);
	vtWall(cx, cz - D / 2 - .2, W + .8, .4, 2.8, th.wall);
	vtWall(cx - W / 2 - .2, cz, .4, D + .8, 2.8, th.wall);
	vtWall(cx + W / 2 + .2, cz, .4, D + .8, 2.8, th.wall);
	vtWall(cx, cz + D / 2 + .2, W + .8, .4, .7, 6965808);
	const exitG = new THREE.Group();
	vtBox(exitG, 2, .04, 1.2, cx, .05, cz + 3.2, th.accent, th.accent);
	vtAdd(exitG);
	vtTargets.push({
		x: cx,
		z: cz + 3.2,
		r: 1.5,
		label: "そとへ でる",
		onUse: () => vtGo(outX, outZ, 0)
	});
	const furn = (w, h, d, x, z, color) => {
		const g = new THREE.Group();
		vtBox(g, w, h, d, x, h / 2, z, color);
		vtAdd(g);
		vtCollider(x, z, w, d);
	};
	if (kind === "item" || kind === "arms") {
		furn(5, 1, .9, cx, cz - 1, 6965808);
		vtKeeper(cx, cz - 2.1);
		const shelf = new THREE.Group();
		if (kind === "item") {
			[-3.4, 3.4].forEach((sx) => {
				furn(2.2, 2, .7, cx + sx, cz - 3.4, 5914152);
				[
					0xe85a5a,
					5933800,
					5949546,
					0xf0d040
				].forEach((c, i) => {
					const bottle = new THREE.Mesh(new THREE.CylinderGeometry(.1, .13, .34, 8), vtMat(c, c));
					// 以前は棚の前面と同じ位置に置かれていて、瓶が棚に半分めり込んでいた。棚の上に並べる
					bottle.position.set(cx + sx - .75 + i * .5, 2.17, cz - 3.4);
					shelf.add(bottle);
				});
			});
		} else {
			const metal = th.rarity >= 5 ? 0xb98cff : th.rarity >= 4 ? 0xe0b840 : 0xaab4bd;
			[
				-3.2,
				0,
				3.2
			].forEach((sx) => {
				furn(.9, .2, .9, cx + sx, cz - 3, 5914152);
				// よろいは台座の上に置く(以前は台座から浮いていた)。頭はよろいの上にのせる
				vtBox(shelf, .7, .9, .4, cx + sx, .65, cz - 3, metal);
				const head = new THREE.Mesh(new THREE.SphereGeometry(.28, 10, 10), vtMat(metal));
				head.position.set(cx + sx, 1.38, cz - 3);
				shelf.add(head);
			});
		}
		vtAdd(shelf);
		vtBarrel(cx - 4.2, cz + 2.6);
		vtBarrel(cx + 4.2, cz + 2.6);
		const shopKind = kind === "arms" ? "arms" : "item";
		vtTargets.push({
			x: cx,
			z: cz - 1,
			r: 2.3,
			label: shopKind === "item" ? "どうぐを みる" : "そうびを みる",
			onUse: () => vtOpenShop(shopKind, th)
		});
	} else {
		furn(2.2, .6, 1.6, cx - 3.6, cz - 2.8, 0xd9d0c0);
		furn(2, .8, 1.2, cx + .2, cz + .2, 8016434);
		furn(2.2, 2, .7, cx + 3.4, cz - 3.4, 5914152);
		const plant = new THREE.Mesh(new THREE.ConeGeometry(.4, 1.1, 7), vtMat(th.leaf));
		plant.position.set(cx - 4.2, .55, cz + 2.4);
		vtAdd(plant);
		vtCollider(cx - 4.2, cz + 2.4, .7, .7);
		if (kind === "houseA") {
			spawnChest(cx + 3.7, cz - 1.4, false, `village-${vtStageNo}-house-a`);
			const st = vtStory(vtStageNo);
			const stageNoAtBuild = vtStageNo;
			// 2026/12/26修正(周DG): セリフは組み立て時のクリア状態で固定せず、
			// 話しかけた時点で判定する。セーブ置き換え後も村の場面は残るため、
			// 固定すると置き換え前の冒険のクリア後セリフ(お礼の宝箱・とっておき
			// 案内)が未クリアの冒険へ漏れていた(逆も同じ)。
			spawnVillagerNPC(cx - 1.2, cz - 2.4, () => vtTalk(st.grannyName, [...vtIsCleared(stageNoAtBuild) ? st.grannyClear : st.granny, vtVillagerTip(stageNoAtBuild, "granny")]), st.grannyName);
			// 暖炉(おばあさんの家)。火は光る(発光つき)
			furn(1.4, 1.3, .6, cx - 4.3, cz - 1, 5914152);
			vtCollider(cx - 4.3, cz - .85, 1.4, .95);
			const fire = new THREE.Mesh(new THREE.BoxGeometry(.8, .5, .2), vtMat(0xff8a3c, 0xff8a3c));
			fire.position.set(cx - 4.3, .4, cz - .65);
			vtAdd(fire);
		} else if (kind === "houseC") {
			// 3軒目の民家(みんなの家)。ふつうの宝箱と村の人がいる。金の宝箱ではない
			spawnChest(cx + 3.7, cz - 1.4, false, `village-${vtStageNo}-house-c`);
			spawnVillagerNPC(cx - 1.2, cz - 2.4, vtTalk("村の人", ["ここは みんなの 休憩所だよ。ゆっくりしてってね。", "村の ちがうところも 見てまわってみて。"]));
			furn(1.8, 1, .9, cx + 3.2, cz + 2.2, 8016434);
			furn(.7, 1.4, .9, cx + 4.4, cz + .2, 5914152);
			[
				0xff6f91,
				7327999,
				0xffd447
			].forEach((c, i) => {
				const jar = new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 8), vtMat(c, c));
				jar.position.set(cx + 4.4, 1.62, cz - .1 + i * .3);
				vtAdd(jar);
			});
		} else {
			// 2026/12/06 変更(宝箱見直し Phase 2): 民家Bの宝箱は金→ふつうに格下げ。
			// どの村にも無条件で金が眠っている状態をやめ、村で金が出るのはクリア後の
			// お礼の宝箱だけにした。IDは不変なので、開封済みのセーブに影響はない。
			// 2026/12/13 変更: 宝箱に当たり判定が付いたため、西の壁との間に
			// 入り込んで出られない隙間ができない位置へ東へ寄せた(IDは不変)
			spawnChest(cx - 3, cz - .8, false, `village-${vtStageNo}-house-b`);
			furn(1.8, 1.6, .7, cx - .5, cz - 3.4, 5914152);
			// おもちゃ箱(こどもの家)。色とりどりの玉が入っている
			furn(1, .5, .7, cx + 3, cz + 2, 9071162);
			[
				0xff6f91,
				0xffd447,
				7327999
			].forEach((c, i) => {
				const ball = new THREE.Mesh(new THREE.SphereGeometry(.16, 8, 8), vtMat(c, c));
				ball.position.set(cx + 2.8 + i * .25, .62, cz + 2);
				vtAdd(ball);
			});
		}
	}
	// 家の中の飾り(2026/12/02 追加: 内装の種類を増やす)。壁の絵と、建物の種類ごとの飾り。
	// 壁の絵はぶきやには付けない(同じ場所に武器かけがあるため)
	if (kind !== "arms") {
		const decor = new THREE.Group();
		vtBox(decor, 1.1, .9, .08, cx, 1.7, cz - 3.75, 5914152);
		vtBox(decor, .9, .7, .1, cx, 1.7, cz - 3.72, th.accent, th.accent);
		vtAdd(decor);
	}
	if (kind === "item") {
		// くすり屋: カウンターに布をかけ、横の壁にくすりの棚を足す(瓶は棚の上に置く)
		vtPlane(5, .95, cx, cz - 1, th.accent, 1.06);
		furn(.7, 2, 2.2, cx + 4.2, cz - 1, 5914152);
		[
			0xe85a5a,
			5933800,
			5949546
		].forEach((c, i) => {
			const bottle = new THREE.Mesh(new THREE.CylinderGeometry(.1, .13, .34, 8), vtMat(c, c));
			bottle.position.set(cx + 4.2, 2.17, cz - 1.6 + i * .6);
			vtAdd(bottle);
		});
	} else if (kind === "arms") {
		// ぶきや: 背後の壁に武器かけ(交差した剣)と丸い盾を飾る
		const metal = th.rarity >= 5 ? 0xb98cff : th.rarity >= 4 ? 0xe0b840 : 0xaab4bd;
		const rack = new THREE.Group();
		[-.5, .5].forEach((a) => {
			// 刃の中心が壁の内面と同じ位置にあり、奥半分が壁にめり込んでいたため、少し手前に出す
			const blade = vtBox(rack, .12, 1.6, .06, cx, 1.6, cz - 3.81, metal);
			blade.rotation.z = a;
		});
		const shield = new THREE.Mesh(new THREE.CylinderGeometry(.45, .45, .08, 12), vtMat(metal));
		shield.rotation.x = Math.PI / 2;
		shield.position.set(cx, 1.6, cz - 3.8);
		rack.add(shield);
		vtAdd(rack);
	}
	return {
		inX: cx,
		inZ: cz + 1.6
	};
}
/* ---------------------------------------------------------
出入りの演出(暗転→移動→明転)
--------------------------------------------------------- */
function vtOverlayEl() {
	let el = document.getElementById("village-fade");
	if (!el) {
		el = document.createElement("div");
		el.id = "village-fade";
		el.style.cssText = "position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .22s;z-index:250;";
		document.body.appendChild(el);
	}
	return el;
}
/** その場所に立てるか(壁・丸型障害物に当たっていないか)。村の外周の壁も
* mazeWallColliders に入っているので、柵の外や壁の中を避けられる。 */
function vtSpotFree(x, z) {
	if (typeof collidesWithWalls === "function" && collidesWithWalls(x, z, .4)) return false;
	if (typeof checkCollision === "function" && checkCollision(x, z, .5)) return false;
	return true;
}
/**
* 家の出入りで主人公と仲間を置く場所を決める (2026/12/09 修正)。
* 以前は退出先をそのまま使い、仲間を南へ並べていたため、丸い村では退出先が
* 外周の壁ブロックの中に入り、家を出た直後に一歩も動けなくなった(実機報告)。
* 主人公は、壁に当たる場合は村の中心へ少しずつ寄せて立てる場所を探す。
* 仲間は主人公の後ろ(向いている向きの反対。家を出たときは家の側、入ったときは
* 出口の側)に並べ、立てる場所だけを使う。
*/
function vtSafeSpots(x, z, rotY, count) {
	const spots = [];
	let px = x, pz = z;
	if (!vtSpotFree(px, pz)) {
		const candidates = [];
		const len = Math.hypot(x, z);
		if (len > .01 && Math.abs(x) <= 20) {
			// 村の外では中心へ寄せる(家の中 x=70〜 では中心方向が意味を持たないので使わない)
			for (let s = .4; s <= 3.2; s += .4) candidates.push({
				x: x - x / len * s,
				z: z - z / len * s
			});
		}
		for (const r of [
			.6,
			1.2,
			1.8
		]) {
			for (let k = 0; k < 8; k++) {
				const a = k / 8 * Math.PI * 2;
				candidates.push({
					x: x + Math.cos(a) * r,
					z: z + Math.sin(a) * r
				});
			}
		}
		const hit = candidates.find((c) => vtSpotFree(c.x, c.z));
		if (hit) {
			px = hit.x;
			pz = hit.z;
		}
	}
	spots.push({
		x: px,
		z: pz
	});
	const fx = Math.sin(rotY), fz = Math.cos(rotY);
	const bx = -fx, bz = -fz;
	const sx = fz, sz = -fx;
	const placed = [{
		x: px,
		z: pz
	}];
	for (let i = 0; i < count; i++) {
		let chosen = null;
		outer: for (const row of [
			1,
			2,
			3
		]) {
			for (const side of [
				-.9,
				.9,
				0,
				-1.8,
				1.8
			]) {
				const cx = px + bx * row + sx * side;
				const cz = pz + bz * row + sz * side;
				if (!vtSpotFree(cx, cz)) continue;
				if (placed.some((p) => Math.hypot(p.x - cx, p.z - cz) < .7)) continue;
				chosen = {
					x: cx,
					z: cz
				};
				break outer;
			}
		}
		if (!chosen) chosen = {
			x: px + bx * 1,
			z: pz + bz * 1
		};
		spots.push(chosen);
		placed.push(chosen);
	}
	return spots;
}
window.vtSafeSpots = vtSafeSpots;
function vtGo(x, z, rotY) {
	if (vtBusy) return;
	// 2026/12/28修正(周JH): 家の出入り対象の残留クロージャが村を離れた後や
	// 会話・確認・メニュー・店・戦闘の裏で呼ばれても、遷移先の場面で
	// 主人公と仲間を家の中/外へ移したり室内の明るさへ替えたりしない
	// (村対象使用の周EGと同じ入口ガード。通常の出入りは対象使用側の
	// ガードを通った後に呼ばれるため従来どおり)。
	if (!vtActive) return;
	if (vtShopOpen) return;
	if (typeof dialogueOpen !== "undefined" && dialogueOpen) return;
	if (typeof confirmDialogOpen !== "undefined" && confirmDialogOpen) return;
	if (typeof stageSelectOpen !== "undefined" && stageSelectOpen) return;
	if (typeof fishingStartConfirmOpen !== "undefined" && fishingStartConfirmOpen) return;
	if (typeof battleState !== "undefined" && battleState) return;
	if (typeof isFieldMenuOpen === "function" && isFieldMenuOpen()) return;
	// 2026/12/29修正(周PK): 悪夢演出の幕・ダイヤ確認の裏でも残留
	// 呼び出しで家の出入りを成立させない(村対象入口の周NQと同系統。
	// 食べる確認は isFieldMenuOpen 側で既に止まる)。
	if (typeof vtNightmareStaging === "function" && vtNightmareStaging() || typeof vtEatDiamondConfirmOpen === "function" && vtEatDiamondConfirmOpen()) return;
	vtBusy = true;
	vtHideHint();
	const gen = window.mazeSceneGeneration;
	// 2026/12/26修正(周DG): 暗転中にセーブ置き換えで冒険が替わったら、
	// 置き換え後の冒険で家の出入り移動を成立させない
	// (loadGameはstoryFlagsの実体を差し替えるため同一性で照合できる)。
	const goStoryFlags = typeof storyFlags !== "undefined" ? storyFlags : null;
	const goGeneration = vtGoGeneration;
	const ov = vtOverlayEl();
	ov.style.opacity = "1";
	// 2026/12/16 修正(モーション点検ループ17): 暗転240msが実時間だったため、
	// 入口を押した直後に縦持ちにすると暗転・移動・明転が全部ゲート裏で終わり、
	// 横に戻すと家の中に立っていた。保留タイマーで待ちを消費しない(240ms不変)。
	const go = () => {
		// 2026/12/27修正(周GW): 暗転中にセーブ置き換え・場面遷移で世代が
		// 進んでいたら、古いタイマーは何もしない(暗転・忙しさは畳み側が
		// 既に解いており、新しい出入りの暗転を途中で消さない)。
		if (goGeneration !== vtGoGeneration) return;
		if (window.mazeSceneGeneration === gen && (typeof storyFlags === "undefined" || storyFlags === goStoryFlags)) {
			const p = window.player;
			const followers = window.fieldPartyModels || [];
			const spots = vtSafeSpots(x, z, rotY, followers.length);
			if (p) {
				p.position.set(spots[0].x, 0, spots[0].z);
				p.rotation.y = rotY;
			}
			vtSetIndoor(x > 50);
			// 暗転中に位置だけでなく向きも主人公とそろえる(前の向きのまま現れていた)
			followers.forEach((m, i) => {
				m.position.set(spots[i + 1].x, 0, spots[i + 1].z);
				m.rotation.y = rotY;
			});
		}
		ov.style.opacity = "0";
		vtBusy = false;
		vtSuppressUntil = performance.now() + 500;
	};
	if (typeof window.scheduleHeldTimeout === "function") window.scheduleHeldTimeout(go, 240);
	else setTimeout(go, 240);
}
/* ---------------------------------------------------------
ヒント表示(近づくと「Z:○○」が出る。タップでも使える)
--------------------------------------------------------- */
/** 操作の表示名。タッチ操作の端末にはZキーが無いので「タップ」にする */
function vtKeyLabel() {
	try {
		return window.matchMedia && window.matchMedia("(pointer: coarse)").matches ? "タップ" : "Z";
	} catch (e) {
		return "Z";
	}
}
function vtHintEl() {
	let el = document.getElementById("village-town-hint");
	if (!el) {
		el = document.createElement("div");
		el.id = "village-town-hint";
		// 2026/12/16 修正(モーション点検ループ23): 近づく/離れるたびに
		// display切替で二値出現・消失していた。不透明度の遷移で出し入れし、
		// 隠れている間はタップも受けない(判定・文言は従来どおり)。
		el.style.cssText = "position:fixed;left:50%;bottom:24%;transform:translateX(-50%);padding:10px 20px;border-radius:999px;" + "background:rgba(30,20,40,.9);color:#fff;font-size:15px;font-weight:700;border:2px solid #ffd447;z-index:40;" + "display:block;opacity:0;pointer-events:none;transition:opacity .18s ease;cursor:pointer;touch-action:manipulation;user-select:none;";
		const use = (e) => {
			e.preventDefault();
			vtUseNearest();
		};
		el.addEventListener("click", use);
		el.addEventListener("touchstart", use, { passive: false });
		document.body.appendChild(el);
	}
	return el;
}
function vtHideHint() {
	const el = document.getElementById("village-town-hint");
	if (el) {
		el.style.opacity = "0";
		el.style.pointerEvents = "none";
	}
}
function vtNearest() {
	const p = window.player;
	if (!p) return null;
	let best = null;
	let bestD = 1e9;
	for (const t of vtTargets) {
		const d = Math.hypot(p.position.x - t.x, p.position.z - t.z);
		if (d < t.r && d < bestD) {
			best = t;
			bestD = d;
		}
	}
	return best;
}
function vtUseNearest() {
	// 2026/12/27修正(周EG): タップ使用もキー使用(updateVillageTown)と
	// 同じく、戦闘・メニュー・ステージ選択・釣り確認の裏では成立させない
	// (ヒントが消える直前のタップで店・家・かんばんが開いていた)。
	if (!vtActive || vtBusy || vtShopOpen || dialogueOpen || confirmDialogOpen || typeof window.battleState !== "undefined" && window.battleState || typeof isFieldMenuOpen === "function" && isFieldMenuOpen() || typeof stageSelectOpen !== "undefined" && stageSelectOpen || typeof fishingStartConfirmOpen !== "undefined" && fishingStartConfirmOpen) return;
	const t = vtNearest();
	if (t) t.onUse();
}
/** 毎フレーム呼ぶ(main.tsの探索ループから)。近くの対象を探してヒントを出し、Z/Enter/Spaceで使う */
function updateVillageTown() {
	vtTickBasketExits();
	if (!vtActive || currentMapMode !== "stage") {
		vtHideHint();
		return;
	}
	// 周S: 操作停止分岐からも呼ばれるようになったため、メニュー/確認/店の
	// 裏では実習会話を始めない(会話中だけは宝箱会話の終了検知のため進める)。
	const practiceBlocked = typeof confirmDialogOpen !== "undefined" && confirmDialogOpen || typeof isFieldMenuOpen === "function" && isFieldMenuOpen() || typeof stageSelectOpen !== "undefined" && stageSelectOpen || typeof vtNightmareStaging === "function" && vtNightmareStaging() || typeof vtEatDiamondConfirmOpen === "function" && vtEatDiamondConfirmOpen() || vtBusy || vtShopOpen;
	if (!practiceBlocked) {
		vtTutorialTick();
		vtFishPracticeTick();
	}
	const now = performance.now();
	const keys = window.keys || {};
	const down = !!(keys["z"] || keys["enter"] || keys[" "]);
	// 会話やメニューで探索ループが止まっていた直後は、閉じた時のキー入力で誤爆しないよう少し待つ。
	// 2026/12/09 夜間点検: キーを押していないのに間隔が空いただけ(処理落ち)では抑制を張り直さない。
	// 張り直すと、低フレームレートが続く間ずっとZが効かなくなる
	if (now - vtLastUpdateAt > 120 && down) vtSuppressUntil = Math.max(vtSuppressUntil, now + 350);
	vtLastUpdateAt = now;
	const pressed = down && !vtZWasDown;
	vtZWasDown = down;
	// 会話や確認ダイアログが開いている間は反応しない。探索の更新は会話中も毎フレーム回るため、
	// これが無いと「かんばんの会話をZで送った瞬間に、同じZでまた かんばんを読み始める」ことになる
	if (window.dialogueOpen || typeof confirmDialogOpen !== "undefined" && confirmDialogOpen || typeof isFieldMenuOpen === "function" && isFieldMenuOpen() || typeof stageSelectOpen !== "undefined" && stageSelectOpen || typeof fishingStartConfirmOpen !== "undefined" && fishingStartConfirmOpen || typeof window.battleState !== "undefined" && window.battleState) {
		// 周S: 操作停止分岐からも呼ばれ、キー同期とヒント消しだけ進める
		// (村の店モーダル自体も isFieldMenuOpen に入るため店中もここで止まる)。
		vtHideHint();
		vtSuppressUntil = now + 300;
		return;
	}
	if (vtBusy || vtShopOpen) {
		vtHideHint();
		return;
	}
	const t = vtNearest();
	if (!t) {
		vtHideHint();
		return;
	}
	const el = vtHintEl();
	el.textContent = `${vtKeyLabel()}：${t.label}`;
	el.style.opacity = "1";
	el.style.pointerEvents = "auto";
	// 2026/12/28修正(周IW/IX): 村の対象(家の出入り・かんばん・収穫祭かご等)
	// への押下は宝箱判定・釣りゲート・調べ物へ渡さない。消費しないと、
	// 対象の使用(かご取得等)や抑制中の押下と同じ押下で、後段の判定まで
	// 成立していた(調べ物の発動時消費・周HI/IC/IVと同系統。判定・報酬は
	// 不変で、宝箱は離して押し直せば開く)。
	if (pressed) {
		if (typeof window.consumeChestInteractPress === "function") {
			window.consumeChestInteractPress();
		}
		if (typeof window.syncMazeInteractKeyState === "function") {
			window.syncMazeInteractKeyState(true);
		}
		// 2026/12/29修正(周LD): 隠し部屋(ひび割れ壁)の判定は村対象より後段で
		// 走り、会話が開かない使用(かご取得・家の出入り等)では会話ガードで
		// 止まらないため、同じ押下で壁壊しまで成立し得た。トレーナー(周JK)・
		// 村人(周LD)と同系統で、隠し部屋側でも消費済みにする。
		if (typeof window.syncHiddenRoomInteractKeyState === "function") {
			window.syncHiddenRoomInteractKeyState(true);
		}
	}
	if (pressed && now >= vtSuppressUntil) t.onUse();
}
/* ---------------------------------------------------------
お店(購入画面)
--------------------------------------------------------- */
function vtMakeEquip(rarity, part, prefixIdx) {
	const prefixes = EQUIP_PREFIXES[rarity];
	const prefix = prefixes[prefixIdx % prefixes.length];
	const bonus = getEquipStat(part, rarity);
	return {
		id: performance.now() + Math.random(),
		name: `${prefix}${getEquipPartDisplayName(part, rarity) || EQUIP_PART_NAMES[part]}`,
		part,
		rarity,
		hpBonus: bonus.hp,
		atkBonus: bonus.atk,
		equippedTo: null
	};
}
function vtWares(kind, th) {
	if (kind === "item") {
		return [
			{
				key: "potion",
				name: "きずぐすり",
				desc: "HPを かいふくする",
				price: POTION_PRICE,
				once: false,
				give: () => {
					consumables.potion++;
				}
			},
			{
				key: "potion5",
				name: "きずぐすり ×5セット",
				desc: "まとめ買いで ちょっとおとく",
				price: POTION_PRICE * 4,
				once: false,
				give: () => {
					consumables.potion += 5;
				}
			},
			{
				key: "mp",
				name: "MPのくすり",
				desc: "MPを かいふくする",
				price: MP_POTION_PRICE,
				once: false,
				give: () => {
					consumables.mpPotion++;
				}
			},
			{
				key: "revive",
				name: "ふっかつのくすり",
				desc: "たおれた なかまを おこす",
				price: REVIVE_PRICE,
				once: false,
				give: () => {
					consumables.revive++;
				}
			},
			...POTION_TIERS.filter((t) => t.price > 0 && t.unlockStage <= vtStageNo).map((t) => ({
				key: t.key,
				name: t.name,
				price: t.price,
				once: false,
				desc: t.full ? "HPを ぜんぶ かいふくする" : `HPを ${t.heal} かいふくする`,
				give: () => {
					consumables[t.key]++;
				}
			})),
			...REVIVE_TIERS.filter((t) => t.price > 0 && t.unlockStage <= vtStageNo).map((t) => ({
				key: t.key,
				name: t.name,
				price: t.price,
				once: false,
				desc: `たおれた なかまが HP${Math.round(t.pct * 100)}%で ふっかつ`,
				give: () => {
					consumables[t.key]++;
				}
			}))
		];
	}
	// 2026/12/06 変更(宝箱レア度・装備拡充): 星5装備は店に置かない
	// (入手はボス再戦宝箱・金の宝箱・試練報酬箱)。村のぶきやは星4までにする
	// (テーマが星5の村も星4に丸める)。
	// 2026/12/09 変更(装備レア度の段階分け): 村のテーマだけでなくステージ帯でも
	// 上限を決める (ステージ1〜4=★2まで / 5〜9=★3まで / 10以降=★4まで)。
	const stageCap = vtStageNo >= 10 ? 4 : vtStageNo >= 5 ? 3 : 2;
	const r = Math.min(stageCap, Math.max(1, th.rarity));
	const rUp = Math.min(stageCap, r + 1);
	const defs = [
		{
			key: "head",
			rarity: r,
			part: "頭",
			pi: 0,
			tag: ""
		},
		{
			key: "body",
			rarity: r,
			part: "服",
			pi: 1,
			tag: ""
		},
		{
			key: "feet",
			rarity: r,
			part: "足",
			pi: 2,
			tag: ""
		},
		{
			key: "best",
			rarity: rUp,
			part: "服",
			pi: 2,
			tag: "とっておき："
		}
	];
	const cleared = vtIsCleared(vtStageNo);
	return defs.map((def) => {
		const sample = vtMakeEquip(def.rarity, def.part, def.pi);
		const locked = def.key === "best" && !cleared;
		return {
			key: def.key,
			name: `${def.tag}${sample.name}`,
			desc: locked ? "この むらの ボスを たおすと ならぶよ" : `${"★".repeat(def.rarity)}  ${def.part === "頭" ? "あたま" : def.part === "服" ? "からだ" : "あし"}  HP+${sample.hpBonus}  こうげきりょく+${sample.atkBonus}`,
			price: VILLAGE_EQUIP_PRICE[def.rarity] ?? 100,
			once: true,
			locked,
			give: () => {
				playerEquipInventory.push(vtMakeEquip(def.rarity, def.part, def.pi));
			}
		};
	});
}
/**
* 2026/12/29修正(周MB): 村の店より手前に画面があるか。周LDで弱い候補
* として調査のみだった開店入口の前面ガード不足を再現し、屋台周LJ・
* 図鑑周LYと同じ共通判定(isOtherOverlayVisible)へそろえる。従来は
* 戦闘・会話・汎用確認だけを見ていたため、フィールドメニュー等の
* 他画面・ステージ選択・釣り確認・食べる/ダイヤ確認の裏でも残留
* 呼び出しで開店し、手前画面の裏で購入・閉店が成立し得た。内部の
* 畳み(セーブ置き換え・場面片付け)はこの判定を通さず従来どおり畳む。
* 価格・ツケ上限・99こ上限・解放条件・セーブ形式は変えない。
*/
function vtShopFrontBlocked() {
	if (typeof dialogueOpen !== "undefined" && dialogueOpen) return true;
	if (typeof confirmDialogOpen !== "undefined" && confirmDialogOpen) return true;
	// 2026/12/29修正(周PK): 悪夢演出の幕の裏では購入・閉店・開店を
	// 成立させない(村対象入口の周NQと同系統)。
	if (typeof vtNightmareStaging === "function" && vtNightmareStaging()) return true;
	if (typeof stageSelectOpen !== "undefined" && stageSelectOpen) return true;
	if (typeof fishingStartConfirmOpen !== "undefined" && fishingStartConfirmOpen) return true;
	if (typeof document !== "undefined") {
		for (const panelId of ["eat-confirm-panel", "diamond-confirm-panel"]) {
			const panel = document.getElementById(panelId);
			if (panel && (panel.style.display === "flex" || panel.style.display === "block")) return true;
		}
	}
	return typeof window.isOtherOverlayVisible === "function" && window.isOtherOverlayVisible("village-shop-modal");
}
/**
* 2026/12/28修正(周JE): 村の店のキャンセルキーを確認ダイアログ・
* あそびかたと同じ Escape/X にそろえる。以前は Escape だけで X が
* 効かず、購入確認を Escape で取り消した押しっぱなしの repeat が
* 確認の閉じた後に届いて背後の店まで閉じていた(周FR/GCと同系統)。
* 会話・確認・手前の画面がある間はそちらに任せ、閉じるのは押した
* 瞬間だけにする。価格・ツケ上限・99こ上限は変えない。
*/
function vtHandleShopCancelKey(e) {
	const key = e.key.toLowerCase();
	if (!vtShopOpen || key !== "escape" && key !== "x") return;
	// 入力欄(名前変更等)が手前にある間は、文字としてのXを奪わない
	const cancelActiveTag = typeof document !== "undefined" && document.activeElement ? document.activeElement.tagName : "";
	if (cancelActiveTag === "INPUT" || cancelActiveTag === "TEXTAREA" || cancelActiveTag === "SELECT") return;
	if (typeof vtShopFrontBlocked === "function" && vtShopFrontBlocked()) return;
	e.preventDefault();
	e.stopPropagation();
	if (e.repeat) return;
	vtCloseShop();
}
function vtShopEl() {
	let el = document.getElementById("village-shop-modal");
	if (!el) {
		el = document.createElement("div");
		el.id = "village-shop-modal";
		// 2026/12/11 修正(実機動画: 購入確認が店の後ろに隠れる): 重なり順は共通の表に合わせる。
		// 以前は z-index:300 で、確認ダイアログ(--z-confirm:70)より手前に店が来て、
		// 確認が開いても見えず「いま 確認中だよ」だけが出ていた。店はモーダル層(+5)に置く。
		// 2026/12/16 修正(モーション点検ループ28): display切替で暗幕と
		// 店が二値出現・消失していた。不透明度の遷移で出し入れする
		// (開閉判定・品揃え・価格は従来どおり即時)。
		el.style.cssText = "position:fixed;inset:0;background:rgba(10,6,16,.72);display:none;align-items:center;justify-content:center;z-index:calc(var(--z-modal) + 5);opacity:0;transition:opacity .18s ease;";
		if (typeof trackBackdropPress === "function") trackBackdropPress(el);
		el.addEventListener("click", (e) => {
			// 2026/12/28修正(周HW): Escapeと同じく、会話・確認中はクリックでも
			// 背後の店を閉じたり買ったりしない(確認は暗幕が無く背後が押せる)。
			// 内部の畳み(セーブ置き換え・場面片付け)は vtCloseShop 直接で従来どおり。
			if (typeof vtShopFrontBlocked === "function" && vtShopFrontBlocked()) return;
			const target = e.target;
			if (typeof isGenuineBackdropClick === "function" ? isGenuineBackdropClick(el, e) : e.target === el) vtCloseShop();
			const btn = target.closest("button[data-vt]");
			if (!btn) return;
			if (btn.dataset.vt === "close") vtCloseShop();
			else vtBuy(btn.dataset.vt ?? "");
		});
		// 確認ダイアログが開いている間の Escape/X は、確認側のキャンセルに任せて店は閉じない
		// 2026/12/27修正(周FO): 会話中もEscapeは会話側に任せ、店だけ背後で閉じない
		// 2026/12/28修正(周JE): Xも受け、長押しrepeatでは閉じない(vtHandleShopCancelKey)
		document.addEventListener("keydown", vtHandleShopCancelKey);
		// 2026/12/28修正(周IS): 購入後の再描画で焦点を同じボタンへ戻すようにしたため、
		// 決定キーの長押し repeat で連続購入しないよう店内では repeat を受けない
		// (ダイヤ店ジャンケン周EIと同型。価格・上限・ツケは不変)。
		el.addEventListener("keydown", (e) => {
			if (e.repeat && [
				"enter",
				"z",
				" "
			].includes(e.key.toLowerCase())) {
				e.preventDefault();
				e.stopPropagation();
			}
		});
		document.body.appendChild(el);
	}
	return el;
}
/** 店主のあいさつ(村ごとに違う。ボスを倒したあとは変わる) */
function vtKeeperGreeting() {
	const k = vtStory(vtStageNo).keeper;
	const cleared = vtIsCleared(vtStageNo);
	return vtShopKind === "item" ? cleared ? k.itemClear : k.item : cleared ? k.armsClear : k.arms;
}
// 2026/12/24追加(周B): 消耗品の所持上限99こは島のどうぐやの表示どおり全店共通。
// 村・屋台だけ上限を超えて買えて表示と食い違っていたため、現在数と増加数を返す。
function vtWareStock(w) {
	if (vtShopKind !== "item") return null;
	if (w.key === "potion") return {
		current: consumables.potion,
		gain: 1
	};
	if (w.key === "potion5") return {
		current: consumables.potion,
		gain: 5
	};
	if (w.key === "mp") return {
		current: consumables.mpPotion,
		gain: 1
	};
	const cur = consumables[w.key];
	return typeof cur === "number" ? {
		current: cur,
		gain: 1
	} : null;
}
function vtRenderShop(msg = "") {
	const el = vtShopEl();
	// 2026/12/28修正(周IS): 購入・失敗のたび一覧を作り直すと焦点のあった
	// ボタンが消えて焦点が body へ落ち、キーボードでは買うたび Tab を
	// 最初から回す形になっていた(ダイヤ店周EI・屋台ラッシュ周IPの横展開)。
	// 作り直す前に店内の焦点を控え、同じボタンへ戻す。うりきれ・上限・
	// コイン不足で無効になったら「とじる」へ寄せる。店外に焦点があるとき
	// (開店直後等)は触らない。価格・99こ上限・ツケ上限は不変。
	const vtActiveBeforeRender = typeof document !== "undefined" ? document.activeElement : null;
	const vtFocusedKey = vtActiveBeforeRender && el.contains(vtActiveBeforeRender) ? vtActiveBeforeRender.dataset?.vt ?? "" : "";
	const title = vtShopKind === "item" ? "どうぐや" : "ぶきや";
	const rows = vtWares(vtShopKind, vtShopTheme).map((w) => {
		const sold = w.once && openedChestIds.has(`vshop:${vtStageNo}:${w.key}`);
		// 2026/12/20 追加(借金悪循環の解消): きずぐすり単品だけ上限つきツケで買える
		// (島のどうぐやと共通の上限。5こセット・上位薬・蘇生は対象外)
		const creditRoom = w.key === "potion" && coins < w.price && typeof window.potionCreditRoom === "function" ? window.potionCreditRoom(consumables.potion) : 0;
		const stock = vtWareStock(w);
		const atCap = !!stock && stock.current + stock.gain > 99;
		// 購入後にツケ上限へ達したら、残り表示が消えるだけにせず上限だと伝える(島のどうぐやと統一)
		const creditExhausted = w.key === "potion" && coins < w.price && creditRoom <= 0;
		const can = !sold && !w.locked && !atCap && (coins >= w.price || creditRoom > 0);
		const btnStyle = "border:0;border-radius:8px;padding:10px 12px;font-weight:700;background:#ffd447;color:#2a1f33;min-width:92px;min-height:44px;" + (can ? "cursor:pointer;" : "opacity:.4;cursor:default;");
		// 2026/12/25修正(周AI): 99こ所持とツケ上限が重なったら、ボタンの
		// 「上限99こまで」と理由をそろえる(説明だけツケ上限と言わない)
		const desc = creditRoom > 0 ? `${w.desc}（ツケあと${creditRoom}こ）` : atCap ? `${w.desc}（99こまで）` : creditExhausted ? `${w.desc}（ツケ上限）` : w.desc;
		return `<div style="display:flex;align-items:center;gap:8px;padding:9px 4px;border-bottom:1px solid rgba(255,255,255,.14);">` + `<div style="flex:1;"><div style="font-weight:700;">${w.name}</div><div style="font-size:12px;opacity:.8;">${desc}</div></div>` + `<button data-vt="${w.key}" style="${btnStyle}"${can ? "" : " disabled"}>${sold ? "うりきれ" : w.locked ? "ロックちゅう" : atCap ? `上限99こまで（あと${Math.max(0, 99 - (stock ? stock.current : 99))}こ）` : creditRoom > 0 ? `${w.price} コイン（ツケ）` : creditExhausted ? `${w.price} コイン（ツケ上限）` : coins < w.price ? `${w.price} コイン（コイン不足）` : `${w.price} コイン`}</button></div>`;
	}).join("");
	el.innerHTML = `<div class="vt-shop-box" style="background:#2a1f33;border:3px solid #ffd447;border-radius:14px;max-height:82vh;overflow:auto;color:#fff;">` + `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;"><div style="font-size:18px;font-weight:800;">${title}</div>` + `<div style="font-weight:700;">コイン ${coins}</div></div>` + `<div style="font-size:13px;min-height:20px;margin-bottom:4px;opacity:.9;">${msg || vtKeeperGreeting()}</div>` + `<div class="vt-shop-rows">${rows}</div>` + `<div style="text-align:right;margin-top:10px;"><button data-vt="close" style="border:0;border-radius:8px;padding:10px 16px;min-height:44px;font-weight:700;background:#6b5a7a;color:#fff;cursor:pointer;">とじる</button></div></div>`;
	// 周IS: 控えた焦点を同じボタンへ戻す(無効・消えたら「とじる」へ)
	if (vtFocusedKey) {
		const vtTarget = el.querySelector(`button[data-vt="${vtFocusedKey}"]`);
		const vtFallback = el.querySelector("button[data-vt=\"close\"]");
		const vtFocusEl = vtTarget && !vtTarget.disabled ? vtTarget : vtFallback;
		if (vtFocusEl && typeof vtFocusEl.focus === "function") vtFocusEl.focus({ preventScroll: true });
	}
}
function vtOpenShop(kind, th) {
	// 2026/12/27修正(周FO): 開店入口自体にも戦闘ガードを置く(周FC同系統)。
	// 呼び出し側(vtUseNearest等)は弾くが、戦闘中の残留操作で開店しない。
	if (typeof battleState !== "undefined" && battleState) return;
	// 2026/12/27修正(周GJ): 村の場面を離れた後・会話中は残留呼び出しで
	// 次の場面や会話の裏に店を開かない(周FOの戦闘ガードの横展開)。
	if (typeof vtActive !== "undefined" && !vtActive) return;
	if (typeof dialogueOpen !== "undefined" && dialogueOpen) return;
	// 2026/12/28修正(周HW): 確認中も開店しない(確認の裏に店を開かない)
	if (typeof confirmDialogOpen !== "undefined" && confirmDialogOpen) return;
	if (typeof vtShopFrontBlocked === "function" && vtShopFrontBlocked()) return;
	// 2026/12/26修正(周CR): セーブ置き換え後に未解放の村へ残っていたら開店しない
	if (typeof vtShopBlockedAfterSaveRestore !== "undefined" && vtShopBlockedAfterSaveRestore) {
		if (typeof showToast === "function") showToast("セーブが替わったため、いまは お店を開けないよ");
		return;
	}
	vtShopKind = kind;
	vtShopTheme = th;
	vtShopOpen = true;
	vtShopOpenedStoryFlags = typeof storyFlags !== "undefined" ? storyFlags : null;
	vtHideHint();
	let welcome = "";
	if (kind === "item" && vtTutorialPending() && !openedChestIds.has(VT_TUT_SHOP)) {
		openedChestIds.add(VT_TUT_SHOP);
		consumables.potion += 3;
		if (typeof window !== "undefined" && typeof window.recordStageRunItem === "function") window.recordStageRunItem("consumable:potion", "きずぐすり", 3, "🧪");
		welcome = "はじめての お客さんには サービスだ！ きずぐすりを 3つ、もっていきな。";
		if (typeof saveGame === "function") saveGame(false);
		vtTutorialRefresh();
	}
	vtRenderShop(welcome);
	const shopEl = vtShopEl();
	const wasHidden = shopEl.style.display === "none";
	shopEl.style.display = "flex";
	// 2026/12/25修正(周BG): 閉店フェードで止めた入力受付を開店で戻す
	shopEl.style.pointerEvents = "auto";
	if (wasHidden) {
		shopEl.style.opacity = "0";
		// 1フレーム置いてから可視化し、遷移を始める(閉じ直されていたら出さない)
		requestAnimationFrame(() => {
			if (vtShopOpen) shopEl.style.opacity = "1";
		});
	} else {
		shopEl.style.opacity = "1";
	}
	if (typeof SFX !== "undefined" && typeof SFX.menu === "function") SFX.menu();
}
function vtCloseShop() {
	// 2026/12/27修正(周FO): 開いていないときの残留クリックで抑制時間を
	// 延ばしたり、無関係な購入確認を取消したりしない(周FCの閉じ処理と同系統)。
	// 閉店フェード中(modal表示中)は従来どおり畳む。
	const vtModalNow = document.getElementById("village-shop-modal");
	if (!vtShopOpen && (!vtModalNow || vtModalNow.style.display === "none")) return;
	// 購入確認が開いたまま店を閉じると、確認だけが画面に残ってしまう。
	// 店を閉じるときは村の購入確認をキャンセルしてから閉じる(購入は成立しない)。
	if (typeof window.closeConfirmDialog === "function") window.closeConfirmDialog("village-buy-confirm");
	vtShopOpen = false;
	// 2026/12/27修正(周FF): 店内のボタンに残った焦点を外す(どうぐや
	// 周EQ・ダイヤ/合成周FBの横展開)。確認ダイアログは閉じると元の
	// 購入ボタンへ焦点を戻すため、購入確認を開いたまま閉店・セーブ
	// 置き換えすると、閉店フェード中の見えない購入ボタンへ決定キーが
	// 当たっていた(購入自体は開店ガードで止まる)。
	const vtActiveEl = typeof document !== "undefined" ? document.activeElement : null;
	const vtShopModalEl = document.getElementById("village-shop-modal");
	if (vtActiveEl && vtShopModalEl && vtShopModalEl.contains(vtActiveEl) && typeof vtActiveEl.blur === "function") vtActiveEl.blur();
	const el = document.getElementById("village-shop-modal");
	if (el && el.style.display !== "none") {
		// 消える側もフェードし、遷移後に畳む(開き直されたら畳まない)。
		// 畳む待ちも縦持ち・タブ非表示では消費しない。
		// 2026/12/25修正(周BG): フェード中(180ms)は見えなくてもボタンが
		// 押せて閉店後に購入が成立していた。屋台と同じく入力を受けない。
		el.style.opacity = "0";
		el.style.pointerEvents = "none";
		const fold = () => {
			if (!vtShopOpen) el.style.display = "none";
		};
		const schedule = window.scheduleHeldTimeout;
		if (typeof schedule === "function") schedule(fold, 180);
		else setTimeout(fold, 180);
	}
	vtSuppressUntil = performance.now() + 400;
}
// 2026/12/25修正(周BG): 場面遷移の共通掃除(closeAllVisibleOverlays)から
// 自身の閉じ経路を通せるよう公開する(屋台の closeMarketStallModal と同じ)
window.vtCloseShop = vtCloseShop;
/**
* 2026/12/26修正(周CR): セーブ競合控え復元・ファイル読み込みで冒険が
* 置き換わったら、置き換え前の村の店(品揃え・購入確認)を畳む。店を開いた
* まま復元すると、置き換え後の冒険では未解放の村の品揃え・価格のまま
* 購入/ツケが成立していた。置き換え後の冒険で未解放の村に残っている
* 場合は、場面を作り直すまで開き直しも止める。価格・ツケ上限・購入上限・
* 解放条件・セーブ形式は変えない。
*/
function resetVillageShopForSaveRestore() {
	const modal = document.getElementById("village-shop-modal");
	if (vtShopOpen || modal && modal.style.display === "flex") vtCloseShop();
	// 2026/12/27修正(周GJ): 閉店フェードの畳み待ち(保留タイマー)が止まる間も
	// 見えないオーバーレイを置き換え後の冒険へ残さない。種類・テーマ・
	// キー押下印も置き換え前の冒険から持ち越さない(どうぐやのカテゴリ周FOと統一)。
	if (modal) {
		modal.style.display = "none";
		modal.style.opacity = "0";
		modal.style.pointerEvents = "none";
	}
	vtShopKind = "item";
	if (typeof VILLAGE_THEME_DEFAULT !== "undefined") vtShopTheme = VILLAGE_THEME_DEFAULT;
	vtZWasDown = false;
	vtShopOpenedStoryFlags = null;
	if (vtActive && vtStageNo > 1) {
		const stages = typeof window !== "undefined" && Array.isArray(window.STAGES) ? window.STAGES : [];
		const stage = stages.find((s) => s && s.no === vtStageNo);
		// 2026/12/27修正(周FO): ステージ表で解放を確認できない場合も開き直せない
		// 2026/12/27修正(周GJ): 解放済みの冒険へ替えたら開店止め印も下ろす。
		// 立てるだけで下ろさないと、未解放→解放済みと替えたときに場面を
		// 作り直すまで店が開けないままだった。
		if (!stage || !stage.unlocked) vtShopBlockedAfterSaveRestore = true;
		else vtShopBlockedAfterSaveRestore = false;
	} else {
		vtShopBlockedAfterSaveRestore = false;
	}
}
window.resetVillageShopForSaveRestore = resetVillageShopForSaveRestore;
function vtBuy(key) {
	// 2026/12/25修正(周BG): 店が開いている間だけ購入を成立させる。
	// 閉店フェード中・場面遷移後の残留ボタン/キーボード焦点から買えない
	// (周AI/AZの島の店・ダイヤショップと同系統。価格・上限・ツケは不変)。
	if (!vtShopOpen) return;
	// 2026/12/27修正(周FO): 戦闘中・会話中は残留ボタンで購入を成立させない
	// (島のどうぐや周EQ・周FC同系統。価格・ツケ上限・99こ上限は不変)。
	if (typeof battleState !== "undefined" && battleState) return;
	if (typeof dialogueOpen !== "undefined" && dialogueOpen) return;
	// 2026/12/28修正(周HW): 購入確認の裏では別の品を買わない(確認は暗幕なし。
	// 購入確認の「買う」は確認が閉じてから呼ばれるため通常購入は不変)。
	if (typeof confirmDialogOpen !== "undefined" && confirmDialogOpen) return;
	if (typeof vtShopFrontBlocked === "function" && vtShopFrontBlocked()) return;
	// 2026/12/26修正(周CR): 開店後にセーブが置き換わっていたら、置き換え前の
	// 品揃え・価格で置き換え後の冒険の購入/ツケを成立させず、店を畳む
	if (typeof vtShopBlockedAfterSaveRestore !== "undefined" && vtShopBlockedAfterSaveRestore || typeof vtShopOpenedStoryFlags !== "undefined" && vtShopOpenedStoryFlags && typeof storyFlags !== "undefined" && storyFlags !== vtShopOpenedStoryFlags) {
		vtCloseShop();
		return;
	}
	const w = vtWares(vtShopKind, vtShopTheme).find((x) => x.key === key);
	if (!w) return;
	const flag = `vshop:${vtStageNo}:${w.key}`;
	if (w.locked || w.once && openedChestIds.has(flag)) return;
	// きずぐすり単品だけ上限つきツケ可(島のどうぐやと共通)。他商品は従来どおり
	const canCredit = () => w.key === "potion" && coins < w.price && typeof window.potionCreditRoom === "function" && window.potionCreditRoom(consumables.potion) > 0;
	const stockNow = vtWareStock(w);
	// 2026/12/25修正(周AI): 5こセットは96こでも買えないが「もう99こ」は嘘になる。
	// ボタン表示と同じく上限までの残り個数で伝える(価格・判定は不変)。
	if (stockNow && stockNow.current + stockNow.gain > 99) {
		vtRenderShop(`上限99こまで（あと${Math.max(0, 99 - stockNow.current)}こ）だよ！`);
		return;
	}
	if (coins < w.price && !canCredit()) {
		vtRenderShop(w.key === "potion" ? "ツケの上限に 達しているよ！" : "コインが たりないみたいだね……");
		return;
	}
	const doVtBuy = () => {
		// 2026/12/25修正(周BG): 確認中に閉店・場面遷移していたら買わない
		if (!vtShopOpen) return;
		// 2026/12/27修正(周FO): 確認中に戦闘・会話が始まっていたら買わない
		if (typeof battleState !== "undefined" && battleState) return;
		if (typeof dialogueOpen !== "undefined" && dialogueOpen) return;
		if (typeof vtShopFrontBlocked === "function" && vtShopFrontBlocked()) return;
		// 2026/12/26修正(周CR): 確認中にセーブが置き換わっていたら買わない
		if (typeof vtShopBlockedAfterSaveRestore !== "undefined" && vtShopBlockedAfterSaveRestore || typeof vtShopOpenedStoryFlags !== "undefined" && vtShopOpenedStoryFlags && typeof storyFlags !== "undefined" && storyFlags !== vtShopOpenedStoryFlags) {
			vtCloseShop();
			return;
		}
		// 確認中に条件が変わっていたら買わない(再チェック)
		const stockRecheck = vtWareStock(w);
		if (w.locked || w.once && openedChestIds.has(flag) || coins < w.price && !canCredit() || stockRecheck && stockRecheck.current + stockRecheck.gain > 99) return;
		const onCredit = coins < w.price;
		coins -= w.price;
		w.give();
		// 2026/12/11 追加(獲得台帳): 村で買ったどうぐも入場中の獲得に入れる (装備は実状態の差分で出る)
		if (vtShopKind === "item" && typeof window !== "undefined" && typeof window.recordStageRunItem === "function") {
			const count = w.key === "potion5" ? 5 : 1;
			const label = w.key === "potion5" ? "きずぐすり" : w.name;
			window.recordStageRunItem(`consumable:${w.key === "potion5" ? "potion" : w.key}`, label, count, "🧪");
		}
		if (w.once) openedChestIds.add(flag);
		if (typeof updateCurrencyUI === "function") updateCurrencyUI();
		if (typeof saveGame === "function") saveGame(false);
		if (typeof SFX !== "undefined" && typeof SFX.chest === "function") SFX.chest();
		vtRenderShop(vtShopKind === "arms" ? `まいど！「${w.name}」は もちものから そうびできるよ。` : onCredit ? `ツケにしておくよ。${w.name}を てにいれた！` : `まいど！ ${w.name}を てにいれた！`);
	};
	// 2026/12/10 誤タップ点検: 一度だけの高い品(装備★4以上・とっておき)は確認を挟む。
	// 消耗品の即買いは従来どおり。確認UIが無い環境では即購入する。
	if (!(w.once && w.price >= 300) || typeof window.openConfirmDialog !== "function") {
		doVtBuy();
		return;
	}
	const opened = window.openConfirmDialog({
		id: "village-buy-confirm",
		message: `${w.name}を ${w.price}コインで買いますか？\n（所持金 ${coins}コイン → ${coins - w.price}コイン）`,
		yesLabel: "買う",
		noLabel: "やめる",
		initialFocus: "no",
		keyboardFollowsFocus: true,
		onYes: doVtBuy
	});
	if (!opened && typeof showToast === "function") showToast("いま 確認中だよ");
}
/* ---------------------------------------------------------
チュートリアル(ステージ1の村・初回のみ) (2026/10/01 追加)
村の使い方を体で覚えてもらうため、最初の1回だけ「やること」を終えるまで北のゲートを閉じる。
1) どうぐやを開く(はじめてのお客さんサービスで、きずぐすり3個がもらえる)
2) おばあさんの家の宝箱を開ける
・ステージ1をすでに終えているセーブでは制限しない(vtIsCleared)
・終えたら tutorial:village1:done を記録する(セーブされる)。以後は村に入り直しても制限しない
・不要なら VILLAGE_TUTORIAL_LOCK を false にすれば、制限なしの従来どおりになる
--------------------------------------------------------- */
const VILLAGE_TUTORIAL_LOCK = true;
const VT_TUT_SHOP = "tutorial:village1:shop";
const VT_TUT_DONE = "tutorial:village1:done";
const VT_TUT_CHEST = "village-1-house-a";
const VT_GUIDE_DONE = "ステージ1：まずは 奥のゲートへ";
let vtTutSig = "";
function vtTutorialPending() {
	return VILLAGE_TUTORIAL_LOCK && vtActive && vtStageNo === 1 && !openedChestIds.has(VT_TUT_DONE) && !vtIsCleared(1);
}
function vtTutorialGuideText() {
	if (!vtTutorialPending()) return VT_GUIDE_DONE;
	const shop = openedChestIds.has(VT_TUT_SHOP), chest = openedChestIds.has(VT_TUT_CHEST);
	return `村を見てまわろう どうぐや ${shop ? "✔" : "□"} たからばこ ${chest ? "✔" : "□"}`;
}
/** 進み具合の反映: 2つ終わっていれば完了を記録し、画面上の案内(目的地表示)を更新する */
function vtTutorialRefresh() {
	if (!vtTutorialPending()) {
		// 2026/12/27修正(周GN): 村にいるままチュートリアル対象外の冒険へ
		// 置き換わっても、目的地案内が置き換え前の文のまま残っていた。
		if (vtActive && vtStageNo === 1 && typeof setStage1Guide === "function") {
			setStage1Guide(vtTutorialGuideText());
		}
		return;
	}
	if (openedChestIds.has(VT_TUT_SHOP) && openedChestIds.has(VT_TUT_CHEST)) {
		openedChestIds.add(VT_TUT_DONE);
		if (typeof saveGame === "function") saveGame(false);
		if (typeof showToast === "function") showToast("じゅんび かんりょう！ 北のゲートが ひらいた！");
	}
	if (typeof setStage1Guide === "function") setStage1Guide(vtTutorialGuideText());
}
function vtTutorialTick() {
	const sig = `${vtTutorialPending()}|${openedChestIds.has(VT_TUT_SHOP)}|${openedChestIds.has(VT_TUT_CHEST)}`;
	if (sig === vtTutSig) return;
	vtTutSig = sig;
	vtTutorialRefresh();
}
/** ゲートに近づいた時にmain.tsから呼ばれる。閉じている間はタケオが理由を話し、trueを返す */
function villageGateBlocked() {
	if (!vtTutorialPending()) return false;
	const shop = openedChestIds.has(VT_TUT_SHOP), chest = openedChestIds.has(VT_TUT_CHEST);
	if (shop && chest) {
		vtTutorialRefresh();
		return false;
	}
	const todo = [];
	if (!shop) todo.push("どうぐやで 買いものの練習（西の建物だ）");
	if (!chest) todo.push("おばあさんの家の 宝箱を あけてみる（南西の家だ）");
	if (typeof showDialogue === "function") {
		vtShowVillageDialogue(vtTalk("タケオ", [
			"おっと、ゲートの前に まず 村で準備だ。ダンジョンは 何が あるか 分からないからな。",
			`やることは あと ${todo.length}つ。${todo.join("。それと、")}。`,
			"建物の入口に近づくと出る「Z」の表示を押せば（スマホはタップ）、中に入れるぜ。"
		], [
			"takeo_083",
			"takeo_084",
			"takeo_085"
		]));
	}
	return true;
}
window.villageGateBlocked = villageGateBlocked;
window.getVillageTutorialGuide = vtTutorialGuideText;
/* ---------------------------------------------------------
2026/12/04 追加(段階1・案1): おばあさんの家の宝箱を開けたあとの「食べてみよう」実習。
・宝箱(village-1-house-a)が「この村の滞在中に」開いたときだけ始まる。
既存セーブ(開封済み)では、村に入った時点のスナップショットで判定するので、
魚の再配布も実習の割り込みも起きない。
・渡す魚はタンパク質のアジ(FISH_NUTRIENT で protein)。「食べるまで新鮮に固定」
して渡すので、時間がたっても傷まず、食中毒にもならない。
・食べる処理は満腹ガードを通らない実習専用経路(eatFishForTutorial)を使う。
・村チュートリアルの完了条件(どうぐや+宝箱)は変えない。実習はその外側の追加。
--------------------------------------------------------- */
const VT_TUT_FISH_NAME = "アジ";
let vtFishPracticeState = "done";
let vtFishChestWasOpened = true;
let vtFishPracticeWaitStart = 0;
// 宝箱会話待ちの仮想経過(2026/12/16 追加・モーション点検ループ16)。
// vtFishPracticeTick のフレーム間隔積算でだけ進む(縦持ち中は0・
// タブ復帰は100msまで)。以前は performance.now() の実時間で4000msを
// 数えていたため、縦持ち・タブ非表示の間に待ちが消費され、戻った
// 瞬間に実習会話が割り込んでいた。待ち時間4000ms自体は不変。
let vtFishPracticeWaitMs = 0;
let vtFishPracticeLastAt = 0;
// 2026/12/28追加(周HO): この滞在中に始まった魚実習を村を離れても
// 持ち越す印。宝箱を開けた直後に門・リタイア・島帰還で村を離れると、
// 村へ戻ったときの組み立て初期化で実習が done になり二度と始まらなかった。
// 既存セーブ(開封済みで入村)では印は立たず、従来どおり実習は出ない。
let vtFishPracticeResume = false;
/** 毎フレーム updateVillageTown から呼ぶ。宝箱の会話が閉じるのを待って実習を始める */
function vtFishPracticeTick() {
	if (!vtActive || vtStageNo !== 1) return;
	if (vtFishPracticeState === "idle") {
		if (vtFishChestWasOpened) {
			vtFishPracticeState = "done";
			return;
		}
		if (openedChestIds.has(VT_TUT_CHEST)) {
			vtFishPracticeState = "waiting";
			vtFishPracticeWaitStart = performance.now();
			if (typeof vtFishPracticeWaitMs === "number") vtFishPracticeWaitMs = 0;
			if (typeof vtFishPracticeLastAt === "number") vtFishPracticeLastAt = performance.now();
		}
		return;
	}
	if (vtFishPracticeState === "waiting") {
		if (typeof dialogueOpen !== "undefined" && dialogueOpen) {
			vtFishPracticeState = "sawDialogue";
			return;
		}
		// 宝箱の会話が出てこないまま一定時間たったら、そのまま実習へ(取りこぼし防止)
		if (typeof vtFishPracticeWaitMs === "number" && typeof vtFishPracticeLastAt === "number") {
			const nowAt = performance.now();
			// 2026/12/28修正(周KP): 縦持ちだけでなく、メニュー・あそびかた・
			// 店・確認・戦闘など手前画面の裏でも4秒待ちを消費しない。消費すると
			// 手前画面を閉じた直後に実習会話が割り込んでいた(開始側の前面判定は
			// 状態を消費しないため、閉じるまで待ちが満了したまま残る)。
			vtFishPracticeWaitMs += window.isPortraitOrientationBlocked?.() || vtFishPracticeFrontBlocked() ? 0 : Math.min(100, Math.max(0, nowAt - vtFishPracticeLastAt));
			vtFishPracticeLastAt = nowAt;
			if (vtFishPracticeWaitMs > 4e3) vtStartFishPractice();
		} else if (performance.now() - vtFishPracticeWaitStart > 4e3) vtStartFishPractice();
		return;
	}
	if (vtFishPracticeState === "sawDialogue") {
		if (!(typeof dialogueOpen !== "undefined" && dialogueOpen)) vtStartFishPractice();
	}
}
/** 周KP: 実習会話を割り込ませない手前画面があるか(待ちの消費停止と開始判定で共用) */
function vtFishPracticeFrontBlocked() {
	if (vtBusy || vtShopOpen) return true;
	// 2026/12/29修正(周PK): 悪夢演出の幕・食べる/ダイヤ確認の裏では
	// 実習の待ちを消費せず、実習会話も始めない(掲示板クイズと同系統)。
	if (typeof vtNightmareStaging === "function" && vtNightmareStaging() || typeof vtEatDiamondConfirmOpen === "function" && vtEatDiamondConfirmOpen()) return true;
	if (typeof dialogueOpen !== "undefined" && dialogueOpen) return true;
	if (typeof confirmDialogOpen !== "undefined" && confirmDialogOpen) return true;
	if (typeof stageSelectOpen !== "undefined" && stageSelectOpen) return true;
	if (typeof fishingStartConfirmOpen !== "undefined" && fishingStartConfirmOpen) return true;
	if (typeof battleState !== "undefined" && battleState) return true;
	if (typeof isFieldMenuOpen === "function" && isFieldMenuOpen()) return true;
	return false;
}
/** 実習本体: 魚を渡す → 会話 → 実際に食べる → 胃袋に入ったことを見せる */
function vtStartFishPractice() {
	// 2026/12/28修正(周JH): 村を離れた後・会話/確認/メニュー/店/戦闘等の
	// 裏の残留呼び出しでは魚を渡して実習会話を割り込ませない。状態は
	// 消費せずに戻すため、村へ戻る・表示が閉じるなど条件がそろえば
	// 毎フレーム判定(vtFishPracticeTick)から従来どおり始まる。
	if (!vtActive || vtStageNo !== 1) return;
	if (vtFishPracticeFrontBlocked()) return;
	vtFishPracticeState = "done";
	if (typeof vtFishPracticeResume !== "undefined") vtFishPracticeResume = false;
	const flags = window.storyFlags;
	if (flags && flags.tutorialFishPracticeDone) return;
	if (typeof window.grantPinnedFreshFish !== "function") return;
	window.grantPinnedFreshFish(VT_TUT_FISH_NAME);
	if (typeof showDialogue !== "function") return;
	// 2026/12/26修正(周DB): 会話中にセーブ置き換え・はじめからで冒険が
	// 替わったら、置き換え後の冒険で魚を食べさせたり済みフラグを付けたり
	// しない(loadGame は storyFlags の実体を差し替えるため同一性で照合)。
	const practiceStoryFlags = flags;
	vtShowVillageDialogue([(
	// 2026/12/26修正(周CE): 話者名が家の中の住人「ケーキ屋のおばあさん」と
	// 食い違い、顔アイコンが名前ごとの生成で別人の顔になり、話者モデル
	// 登録(トークアニメ)も名前で引けず届かなかった。住人の名前へそろえる。
	{
		name: "ケーキ屋のおばあさん",
		text: "おや、その宝箱には わしが釣ってきた アジが 入っておったじゃろ。いい魚じゃ、食べてみなされ。"
	}), {
		name: "タケオ",
		voice: "takeo_086",
		text: "魚は タンパク質が豊富なんだ。甘いお菓子の敵は タンパク質が不足しがちだから、弱点に刺さるぞ。"
	}], () => {
		if (window.storyFlags !== practiceStoryFlags) return;
		if (typeof window.eatFishForTutorial === "function") window.eatFishForTutorial(VT_TUT_FISH_NAME);
		const f2 = window.storyFlags;
		if (f2) {
			f2.tutorialFishPracticeDone = true;
			if (typeof saveGame === "function") saveGame(false);
		}
		if (typeof showDialogue === "function") {
			vtShowVillageDialogue(vtTalk("タケオ", ["よし、胃袋に タンパク質が入ったな。戦闘で「特殊必殺技」を押せば、弱点ヒットが見られるはずだ。"], ["takeo_087"]));
		}
	});
}
/**
* 2026/12/26追加(周DB): セーブ置き換え(競合控え復元・ファイル読み込み・
* はじめから)で、置き換え前の魚実習の待ち状態を捨てる。残すと
* 置き換え後の冒険の宝箱開封記録を見て実習が誤発火し、魚の配布・
* 済みフラグが付いていた。村へ入り直すとき buildVillageTown が
* その冒険の状態で初期化し直す。
*/
function resetVillageFishPracticeForSaveRestore() {
	// 周HO: 置き換え前の冒険の実習持ち越し印は置き換え後の冒険へ残さない
	// (下の再初期化が置き換え後の状態で判定し直す)。
	if (typeof vtFishPracticeResume !== "undefined") vtFishPracticeResume = false;
	// 2026/12/27修正(周GN): 村にいるまま置き換えた場合は、村へ入り直さなくても
	// 置き換え後の冒険の状態で初期化し直す(buildVillageTown と同じ判定)。
	// 従来は done に倒すだけだったため、未体験の冒険でもその滞在中は
	// 魚実習が二度と始まらなかった。目的地案内も置き換え後に合わせる。
	vtFishChestWasOpened = typeof openedChestIds !== "undefined" && openedChestIds.has(VT_TUT_CHEST);
	vtFishPracticeState = vtStageNo === 1 && !vtFishChestWasOpened && !vtIsCleared(1) && !(window.storyFlags && window.storyFlags.tutorialFishPracticeDone) ? "idle" : "done";
	vtFishPracticeWaitMs = 0;
	vtFishPracticeLastAt = 0;
	vtTutSig = "";
	if (vtActive && vtStageNo === 1 && typeof setStage1Guide === "function") {
		setStage1Guide(vtTutorialGuideText());
	}
}
window.resetVillageFishPracticeForSaveRestore = resetVillageFishPracticeForSaveRestore;
/* ---------------------------------------------------------
村の組み立て(setupStageVillage()から呼ばれる)
--------------------------------------------------------- */
function buildVillageTown(stageNo, half) {
	const th = VILLAGE_THEMES[stageNo] ?? VILLAGE_THEME_DEFAULT;
	vtActive = true;
	vtStageNo = stageNo;
	// 2026/12/26修正(周CR): 場面を作り直したらセーブ置き換え時の開店止めを解く
	vtShopBlockedAfterSaveRestore = false;
	vtShopOpenedStoryFlags = null;
	vtTargets = [];
	vtBasketExits = [];
	vtBusy = false;
	vtTutSig = "";
	// 2026/12/04 追加(段階1・案1): 魚の実習の初期状態。村に入った時点で宝箱が
	// 既に開いている場合(既存セーブ等)は「開封済み」として扱い、実習は出さない。
	// 実習が始まるのは、この滞在中に宝箱が未開封→開封へ変わったときだけ。
	vtFishChestWasOpened = openedChestIds.has(VT_TUT_CHEST);
	vtFishPracticeState = stageNo === 1 && !vtFishChestWasOpened && !vtIsCleared(1) && !(window.storyFlags && window.storyFlags.tutorialFishPracticeDone) ? "idle" : "done";
	// 2026/12/28修正(周HO): 前の滞在中に始まった魚実習を持ち越していたら、
	// 宝箱が開封済みでも実習の続きから始める(会話が閉じていれば次フレームで
	// 実習会話が開く)。クリア済み・実習済みの冒険では印を下ろして出さない。
	if (stageNo === 1 && vtFishPracticeResume) {
		vtFishPracticeResume = false;
		if (!vtIsCleared(1) && !(window.storyFlags && window.storyFlags.tutorialFishPracticeDone)) {
			vtFishChestWasOpened = true;
			vtFishPracticeState = "sawDialogue";
			vtFishPracticeWaitMs = 0;
			vtFishPracticeLastAt = 0;
		}
	}
	const st = vtStory(stageNo);
	const look = VILLAGE_LOOK[stageNo] ?? VILLAGE_LOOK_DEFAULT;
	const shape = villageShapeFor(stageNo);
	const layout = villageLayoutFor(stageNo);
	vtLook = look;
	window.vtIndoor = false;
	vtSaveAtmo();
	vtApplyAtmo(look);
	vtBuildBackdrop(look, th, half, shape);
	vtBuildGround(th, half, shape, layout.buildings.map((b) => ({
		x: b.x,
		z: b.z,
		w: b.w,
		d: b.d
	})));
	// 建物の看板: 店は固定、民家はセリフの表から。3軒目の民家はステージごとの名前
	const signFor = (kind) => {
		if (kind === "item") return "どうぐや";
		if (kind === "arms") return "ぶきや";
		if (kind === "houseA") return st.signA;
		if (kind === "houseB") return st.signB;
		return vtHouseCSign(stageNo);
	};
	layout.buildings.forEach((def, i) => {
		vtBuilding(def.x, def.z, def.w, def.d, def.h, th, signFor(def.kind), def.shop, def.roof);
		const doorZ = def.z + def.d / 2 + .9;
		const room = vtInterior(def.kind, i, th, def.x, doorZ + 1.6);
		vtTargets.push({
			x: def.x,
			z: doorZ,
			r: 1.5,
			label: `${signFor(def.kind)}に はいる`,
			onUse: () => vtGo(room.inX, room.inZ, Math.PI)
		});
	});
	// 隠し宝箱(ぶきやではなく、どうぐやの裏の木かげ)。おばあさんがヒントをくれる
	vtBarrel(layout.barrel[0], layout.barrel[1]);
	spawnChest(layout.hiddenChest[0], layout.hiddenChest[1], false, `village-${stageNo}-back`);
	// 子どもNPC(ヒント)と掲示板。セリフはVILLAGE_STORYの表から、クリア後は変わる
	const cleared = vtIsCleared(stageNo);
	// 2026/12/26修正(周DG): 子供のセリフも話しかけた時点で判定する
	// (住民と同じ。クリア後の再戦捕獲案内・とっておき案内を未クリアの
	// 冒険へ漏らさない)。
	spawnVillagerNPC(layout.child[0], layout.child[1], () => vtTalk(st.childName, [...vtIsCleared(stageNo) ? st.childClear : st.child, vtVillagerTip(stageNo, "child")]), st.childName);
	const post = new THREE.Group();
	vtBox(post, .14, 1.6, .14, -.7, .8, 0, 5914152);
	vtBox(post, .14, 1.6, .14, .7, .8, 0, 5914152);
	vtBox(post, 1.8, 1, .1, 0, 1.2, 0, 0xd9b36c);
	post.position.set(layout.board[0], 0, layout.board[1]);
	vtAdd(post);
	obstacles.push({
		x: layout.board[0],
		z: layout.board[1],
		r: .9
	});
	vtTargets.push({
		x: layout.board[0],
		z: layout.board[1] + .8,
		r: 1.6,
		label: "かんばんを よむ",
		onUse: () => {
			// 2026/12/28修正(周JH): 村を離れた後・別の村へ移った後の残留
			// クロージャでは、遷移先でかんばん会話・収穫祭・掲示板クイズを
			// 始めない(家の出入り・材料かごと同じ場面境界)。
			if (!vtActive || vtStageNo !== stageNo) return;
			vtHideHint();
			// 2026/12/28修正(周HO): かんばんを読むときも村人会話と同じく
			// 主人公をかんばんの方へなめらかに向ける(背を向けたまま読まない。
			// 向き補間は会話中だけ進み、会話・クイズ終了後は操作へ戻る・周GI)。
			const boardPlayer = window.player;
			if (boardPlayer && boardPlayer.position && boardPlayer.userData) {
				boardPlayer.userData.faceTargetYaw = Math.atan2(layout.board[0] - boardPlayer.position.x, layout.board[1] - boardPlayer.position.z);
			}
			// 2026/12/26修正(周DG): かんばんも使用時点のクリア状態で読む
			// (組み立て時の cleared で固定すると、セーブ置き換え後の冒険で
			// お礼の宝箱案内や収穫祭開始が置き換え前の状態で成立していた)。
			if (stageNo === 1) {
				vtUseHarvestFestivalBoard(th, vtIsCleared(stageNo));
				return;
			}
			if (typeof showDialogue === "function") {
				const boardStoryFlags = typeof storyFlags !== "undefined" ? storyFlags : null;
				vtShowVillageDialogue(vtTalk(`${th.name}の かんばん`, [
					"西の「どうぐや」では くすりを、東の「ぶきや」では そうびを うっているよ。",
					"どの家にも 入れるよ。たからばこが ねむっている家も あるとか……？",
					"村の ひろばから 北の ゲートを くぐると、ダンジョンだ。じゅんびは いいかい？",
					vtIsCleared(stageNo) ? st.boardClear : st.board
				]), () => {
					// 会話中にセーブが置き換わっていたら、置き換え後の冒険で
					// 栄養クイズを開かない(報酬は無いが、置き換え前の続きを出さない)
					if (typeof storyFlags !== "undefined" && storyFlags !== boardStoryFlags) return;
					if (typeof vtOpenBoardNutritionQuiz === "function") vtOpenBoardNutritionQuiz();
				});
			}
		}
	});
	// ボスを倒したあとに入り直すと、村が変わる: 広場にお礼の金の宝箱が現れ、通りに旗が飾られる
	// (ぶきやの「とっておき」もこのとき並ぶ。vtWares()を参照)
	if (cleared) {
		const spot = vtFreeSpot(1.4);
		spawnChest(spot[0], spot[1], true, `village-${stageNo}-thanks`);
		vtFestival(th);
	}
	if (openedChestIds.has(HARVEST_FESTIVAL_START_KEY) && HARVEST_FESTIVAL_STOPS[stageNo]) {
		vtAddHarvestBasket(stageNo, th);
	}
	if (openedChestIds.has(HARVEST_FESTIVAL_COMPLETE_KEY)) vtBuildHarvestFestivalDecor(th);
	if (typeof showToast === "function") showToast(cleared ? "むらが にぎやかに なっている！" : `${th.name}に ついた！`);
}
/** 広場まわりで、障害物・村人・元からある飾りから一番離れられる場所を探す(お礼の宝箱用)。
*  ステージごとに元の飾りの位置や大きさが違い(ステージ6は大きな荷箱が広場に並ぶ)、固定の座標だと
*  宝箱が木や荷箱と重なるため。十分空いている場所が複数あるときは、右手前(3, 2)に近いほうを選ぶ。 */
function vtFreeSpot(clear) {
	const plane = (d) => d.isInstancedMesh || d.isMesh && Math.abs(d.rotation.x + Math.PI / 2) < .01;
	const gap = (x, z) => {
		let m = 99;
		obstacles.forEach((o) => {
			m = Math.min(m, Math.hypot(o.x - x, o.z - z) - o.r);
		});
		villagerNPCs.forEach((v) => {
			m = Math.min(m, Math.hypot(v.mesh.position.x - x, v.mesh.position.z - z) - .4);
		});
		stageDecorations.forEach((d) => {
			if (!plane(d)) m = Math.min(m, Math.hypot(d.position.x - x, d.position.z - z) - .4);
		});
		return m;
	};
	const onFlowerBed = (x, z) => [-2.5, 2.5].some((bx) => Math.hypot(x - bx, z - 3.8) < 1);
	let best = [3.2, 2.4], bestScore = -99;
	for (let x = -5; x <= 5; x += .5) {
		for (let z = -3.5; z <= 5; z += .5) {
			if (Math.abs(x) < 1.8 || onFlowerBed(x, z)) continue;
			const score = Math.min(gap(x, z), clear) - Math.hypot(x - 3, z - 2) * .01;
			if (score > bestScore) {
				bestScore = score;
				best = [x, z];
			}
		}
	}
	return best;
}
function vtFestivalPickupKey(stageNo) {
	return `harvest-festival:pickup:${stageNo}`;
}
function vtFestivalCollectedCount() {
	return Object.keys(HARVEST_FESTIVAL_STOPS).filter((stageNo) => openedChestIds.has(vtFestivalPickupKey(Number(stageNo)))).length;
}
function vtFestivalDialogue(name, lines) {
	if (typeof showDialogue === "function") vtShowVillageDialogue(vtTalk(name, lines));
}
function vtAddHarvestBasket(stageNo, th) {
	// 2026/12/28修正(周JH): 対象の村にいない残留呼び出しでは、遷移先の
	// 場面へ材料かご・当たり判定・案内対象を置かない。
	if (!vtActive || vtStageNo !== stageNo) return;
	const stop = HARVEST_FESTIVAL_STOPS[stageNo];
	if (!stop || openedChestIds.has(vtFestivalPickupKey(stageNo))) return;
	const [x, z] = vtFreeSpot(.7);
	const basket = new THREE.Group();
	basket.name = `harvest-festival-basket-${stageNo}`;
	// 本体下端は中心0.27-高さ半分0.24=0.03で地面(vtPlaneのy=0.03)に接する。
	// 以前は全体が0.07浮いていたため、本体・取っ手・果物をそろえて0.07下げた
	vtBox(basket, 1, .48, .72, 0, .27, 0, 0x9a6038);
	vtBox(basket, 1.04, .08, .08, 0, .28, .38, 0xd8ad68);
	vtBox(basket, 1.04, .08, .08, 0, .28, -.38, 0xd8ad68);
	stop.colors.forEach((color, i) => {
		const fruit = new THREE.Mesh(new THREE.SphereGeometry(.2, 10, 8), vtMat(color, color));
		fruit.position.set((i - 1) * .3, .65, i === 1 ? 0 : .12);
		basket.add(fruit);
	});
	basket.position.set(x, 0, z);
	vtAdd(basket);
	const obstacle = {
		x,
		z,
		r: .55
	};
	obstacles.push(obstacle);
	const basketTarget = {
		x,
		z,
		r: 1.8,
		label: `${stop.item}を あつめる`,
		onUse: () => {
			// 2026/12/28修正(周JH): 村を離れた後・別の村へ移った後の残留
			// クロージャでは材料取得を成立させない(かごの姿が無い場面で
			// 取得記録・保存・案内だけが付いていた)。
			if (!vtActive || vtStageNo !== stageNo) return;
			const key = vtFestivalPickupKey(stageNo);
			if (openedChestIds.has(key)) return;
			// 2026/12/26修正(周DG): かごは置き換え前の冒険で置かれたまま残る。
			// 収穫祭を開始していない・その村が未解放の冒険では取得を成立させない
			// (開始キー・取得キー・保存が置き換え後の冒険へ漏れていた)。
			if (!openedChestIds.has(HARVEST_FESTIVAL_START_KEY) || !vtStageUnlockedNow(stageNo)) {
				if (typeof showToast === "function") showToast("セーブが替わったため、いまは 集められないよ");
				return;
			}
			openedChestIds.add(key);
			// 二値消失にせず、持ち上げ+縮小の包絡で消す。案内対象も外す
			vtBasketExits.push({
				basket,
				t: 0,
				baseY: basket.position.y
			});
			const targetIndex = vtTargets.indexOf(basketTarget);
			if (targetIndex >= 0) vtTargets.splice(targetIndex, 1);
			const obstacleIndex = obstacles.indexOf(obstacle);
			if (obstacleIndex >= 0) obstacles.splice(obstacleIndex, 1);
			const saved = typeof saveGame === "function" ? saveGame(false) : false;
			if (!saved && typeof showToast === "function") showToast("収穫祭の進みぐあいを セーブできませんでした……");
			const count = vtFestivalCollectedCount();
			if (typeof showToast === "function") showToast(`${stop.item}を おまつりに届けた！ （${count}/${Object.keys(HARVEST_FESTIVAL_STOPS).length}）`);
		}
	};
	vtTargets.push(basketTarget);
}
function vtStartHarvestFestival(th) {
	// 2026/12/28修正(周JH): ステージ1の村にいない残留呼び出しでは
	// 収穫祭を開始して遷移先の場面へ材料かごを置かない。
	if (!vtActive || vtStageNo !== 1) return;
	if (openedChestIds.has(HARVEST_FESTIVAL_START_KEY)) return;
	// 2026/12/26修正(周DG): ステージ1未クリアの冒険では開始しない
	// (置き換え前の村のかんばんから開始キーが付いていた)。
	if (!vtIsCleared(1)) return;
	openedChestIds.add(HARVEST_FESTIVAL_START_KEY);
	const saved = typeof saveGame === "function" ? saveGame(false) : false;
	if (!saved && typeof showToast === "function") showToast("収穫祭の準備を セーブできませんでした……");
	vtAddHarvestBasket(1, th);
	vtFestivalDialogue("おまつり係", [
		"村のみんなで「島の収穫祭」をひらきたいんだ。手伝ってくれる？",
		"ケーキむらの いちご、精霊のさとの しずく、りょうしむらの 海の幸を集めてきてね。",
		"材料かごは、それぞれの村の広場にあるよ。村に入ったら探してみよう！",
		"3つそろったら、このかんばんに戻ってきてね。"
	]);
}
function vtCompleteHarvestFestival() {
	// 2026/12/28修正(周JH): ステージ1の村にいない残留呼び出しでは
	// 完了報酬・飾り・会話を遷移先の場面へ持ち込まない。
	if (!vtActive || vtStageNo !== 1) return;
	// 2026/12/26修正(周DG): 開始していない冒険では完了報酬を出さない
	// (材料の取得記録だけあるセーブへ置き換えた場合に120コインが付いていた)。
	if (!openedChestIds.has(HARVEST_FESTIVAL_START_KEY)) return;
	if (openedChestIds.has(HARVEST_FESTIVAL_COMPLETE_KEY)) {
		vtFestivalDialogue("おまつり係", ["収穫祭は大成功！ 村のみんなも、また来てくれるのを待ってるよ。"]);
		return;
	}
	const required = Object.keys(HARVEST_FESTIVAL_STOPS).length;
	const collected = vtFestivalCollectedCount();
	if (collected < required) {
		const missing = Object.entries(HARVEST_FESTIVAL_STOPS).filter(([stageNo]) => !openedChestIds.has(vtFestivalPickupKey(Number(stageNo)))).map(([, stop]) => stop.item);
		vtFestivalDialogue("おまつり係", [`材料は ${collected}/${required}こ 集まったよ。あと ${missing.join("と")} が必要なんだ。`, "それぞれの村の広場を探してみてね！"]);
		return;
	}
	openedChestIds.add(HARVEST_FESTIVAL_COMPLETE_KEY);
	coins += 120;
	if (typeof window !== "undefined" && typeof window.recordStageRunCoins === "function") window.recordStageRunCoins(120);
	const saved = typeof saveGame === "function" ? saveGame(false) : false;
	if (typeof window.updateCurrencyUI === "function") window.updateCurrencyUI();
	if (!saved && typeof showToast === "function") showToast("収穫祭の報酬を セーブできませんでした……");
	const th = VILLAGE_THEMES[1] ?? VILLAGE_THEME_DEFAULT;
	vtBuildHarvestFestivalDecor(th);
	vtFestivalDialogue("おまつり係", ["材料がそろった！ 島の収穫祭、かいさいだー！", "お礼に 120コインを受け取ってね。広場にも おまつりの飾りをつけたよ！"]);
}
function vtUseHarvestFestivalBoard(th, cleared) {
	// 2026/12/28修正(周JH): ステージ1の村にいない残留呼び出しでは
	// かんばん会話・豆知識の順番・収穫祭の開始/完了を進めない。
	if (!vtActive || vtStageNo !== 1) return;
	// 2026/12/26修正(周DG): 渡された組み立て時の状態ではなく、今の冒険の
	// クリア状態で判定する(cleared引数は呼び出し側互換のため残す)。
	void cleared;
	if (!vtIsCleared(1)) {
		vtFestivalDialogue("かんばん", ["ステージ1をクリアしたら、収穫祭の準備が始まるみたい。", vtNextBoardTip()]);
		return;
	}
	if (!openedChestIds.has(HARVEST_FESTIVAL_START_KEY)) {
		vtStartHarvestFestival(th);
		return;
	}
	vtCompleteHarvestFestival();
}
function vtBuildHarvestFestivalDecor(th) {
	// 2026/12/28修正(周JH): vtStageNoは村を離れても残るため、村の場面が
	// 有効なときだけアーチを置く(遷移先の場面へ飾りと当たり判定を残さない)。
	if (!vtActive || vtStageNo !== 1 || stageDecorations.some((obj) => obj.name === "harvest-festival-arch")) return;
	const arch = new THREE.Group();
	arch.name = "harvest-festival-arch";
	vtBox(arch, .18, 2.8, .18, -2.6, 1.4, 0, 9200446);
	vtBox(arch, .18, 2.8, .18, 2.6, 1.4, 0, 9200446);
	vtBox(arch, 5.4, .18, .18, 0, 2.8, 0, 9200446);
	[
		0xff6f91,
		0xffd447,
		7327999,
		9109386,
		th.accent
	].forEach((color, i) => {
		const lantern = new THREE.Mesh(new THREE.SphereGeometry(.28, 10, 8), vtMat(color, color));
		lantern.position.set(-1.6 + i * .8, 2.2, 0);
		arch.add(lantern);
	});
	arch.position.set(0, 0, 4.8);
	vtAdd(arch);
	// アーチの柱は通り抜けられないようにする(真ん中は今まで通り通れる)
	obstacles.push({
		x: -2.6,
		z: 4.8,
		r: .28
	});
	obstacles.push({
		x: 2.6,
		z: 4.8,
		r: .28
	});
}
/** クリア後の飾り: 街灯のあいだに旗のロープを渡す */
function vtFestival(th) {
	const cols = [
		0xff6f91,
		0xffd447,
		7327999,
		9109386,
		th.accent
	];
	[7.2, -5.6].forEach((z) => {
		const g = new THREE.Group();
		// 2026/12/27追加(周GW): セーブ置き換えの畳みで見分けられるよう名前を付ける
		g.name = "village-clear-flags";
		vtBox(g, 3.8, .04, .04, 0, 2.2, 0, 5914152);
		for (let i = 0; i < 7; i++) vtBox(g, .3, .4, .04, -1.5 + i * .5, 2, 0, cols[i % cols.length]);
		g.position.set(0, 0, z);
		vtAdd(g);
	});
}
window.buildVillageTown = buildVillageTown;
window.updateVillageTown = updateVillageTown;
/** 場面オブジェクトを1つ取り除く(セーブ置き換えの畳み用)。 */
function vtRemoveSceneObject(obj) {
	if (!obj) return;
	if (window.scene && typeof window.scene.remove === "function") window.scene.remove(obj);
	if (typeof stageDecorations !== "undefined" && Array.isArray(stageDecorations)) {
		const i = stageDecorations.indexOf(obj);
		if (i >= 0) stageDecorations.splice(i, 1);
	}
}
function vtRemoveObstacleAt(x, z) {
	if (typeof obstacles === "undefined" || !Array.isArray(obstacles)) return;
	const i = obstacles.findIndex((o) => o && Math.abs(o.x - x) < .01 && Math.abs(o.z - z) < .01);
	if (i >= 0) obstacles.splice(i, 1);
}
/**
* 2026/12/27修正(周GW): 村にいるままセーブが置き換わったら、組み立て時に
* クリア状態で決まる場面オブジェクトを置き換え後の冒険に合わせ直す。
* 周DGで店・かご取得・収穫祭開始/完了・セリフは使用時点判定になったが、
* 広場のお礼の金の宝箱は未クリアの冒険でも残って開けてしまい、金箱報酬と
* 開封記録が付いていた(逆にクリア済みの冒険へ替えると、入口村人の
* 「広場の宝箱はお礼じゃ」と食い違って箱が無かった)。収穫祭の材料かご・
* アーチ・クリア後の旗飾りも表示と実判定が食い違っていた。
* あわせて家の出入り暗転の待ち・村のヒントも畳む。報酬・解放条件・
* セーブ形式は変えない(箱・かごの有無を組み立て時と同じ条件へ戻すだけ)。
*/
function resetVillageSceneForSaveRestore() {
	vtGoGeneration++;
	vtBusy = false;
	const fade = document.getElementById("village-fade");
	if (fade) fade.style.opacity = "0";
	vtHideHint();
	const villagerHint = document.getElementById("villager-talk-hint");
	if (villagerHint) {
		villagerHint.style.opacity = "0";
		villagerHint.style.visibility = "hidden";
	}
	if (!vtActive || vtStageNo <= 0) return;
	const th = VILLAGE_THEMES[vtStageNo] ?? VILLAGE_THEME_DEFAULT;
	// 取得包絡の途中のかごは、置き換え前の冒険の姿なので先に片付ける
	// (必要な冒険では下で新しいかごを置き直す)。
	for (const exit of vtBasketExits) vtRemoveSceneObject(exit.basket);
	vtBasketExits = [];
	vtBasketExitLastEnvSec = null;
	// 広場のお礼の金の宝箱: クリア済み・未開封の冒険にだけ置く
	const thanksId = `village-${vtStageNo}-thanks`;
	const thanksShouldExist = vtIsCleared(vtStageNo) && !openedChestIds.has(thanksId);
	if (typeof chests !== "undefined" && Array.isArray(chests)) {
		for (let i = chests.length - 1; i >= 0; i--) {
			const chest = chests[i];
			if (!chest || chest.id !== thanksId) continue;
			if (thanksShouldExist && !chest.opened) continue;
			if (window.scene && chest.mesh && typeof window.scene.remove === "function") {
				window.scene.remove(chest.mesh);
			}
			if (chest.obstacle && typeof obstacles !== "undefined" && Array.isArray(obstacles)) {
				const oi = obstacles.indexOf(chest.obstacle);
				if (oi >= 0) obstacles.splice(oi, 1);
			}
			chests.splice(i, 1);
		}
		if (thanksShouldExist && !chests.some((c) => c && c.id === thanksId && !c.opened) && typeof spawnChest === "function") {
			const spot = vtFreeSpot(1.4);
			spawnChest(spot[0], spot[1], true, thanksId);
		}
	}
	// クリア後の旗飾り
	const cleared = vtIsCleared(vtStageNo);
	const flags = typeof stageDecorations !== "undefined" && Array.isArray(stageDecorations) ? stageDecorations.filter((o) => o && o.name === "village-clear-flags") : [];
	if (cleared) {
		if (flags.length === 0) vtFestival(th);
	} else {
		flags.forEach((o) => vtRemoveSceneObject(o));
	}
	// 収穫祭の材料かご: 開始済み・未取得・解放済みの村にだけ置く
	const stop = HARVEST_FESTIVAL_STOPS[vtStageNo];
	const basketShouldExist = !!stop && openedChestIds.has(HARVEST_FESTIVAL_START_KEY) && !openedChestIds.has(vtFestivalPickupKey(vtStageNo)) && vtStageUnlockedNow(vtStageNo);
	const basketMesh = typeof stageDecorations !== "undefined" && Array.isArray(stageDecorations) ? stageDecorations.find((o) => o && o.name === `harvest-festival-basket-${vtStageNo}`) : null;
	if (!basketShouldExist) {
		if (basketMesh) {
			if (basketMesh.position) vtRemoveObstacleAt(basketMesh.position.x, basketMesh.position.z);
			vtRemoveSceneObject(basketMesh);
		}
		if (stop) vtTargets = vtTargets.filter((t) => t.label !== `${stop.item}を あつめる`);
	} else if (!basketMesh) {
		vtAddHarvestBasket(vtStageNo, th);
	}
	// 収穫祭のアーチ(ステージ1): 完了済みの冒険にだけ置く
	if (vtStageNo === 1 && typeof stageDecorations !== "undefined" && Array.isArray(stageDecorations)) {
		const arch = stageDecorations.find((o) => o && o.name === "harvest-festival-arch");
		if (openedChestIds.has(HARVEST_FESTIVAL_COMPLETE_KEY)) {
			if (!arch) vtBuildHarvestFestivalDecor(th);
		} else if (arch) {
			vtRemoveObstacleAt(-2.6, 4.8);
			vtRemoveObstacleAt(2.6, 4.8);
			vtRemoveSceneObject(arch);
		}
	}
}
window.resetVillageSceneForSaveRestore = resetVillageSceneForSaveRestore;
/** ステージが切り替わる時(clearStageObjects)に呼ぶ。村の状態と画面部品を片付ける */
function resetVillageTown() {
	// 2026/12/27修正(周GI): 村会話・掲示板クイズを開いたまま場面が
	// 切り替わる(リタイア・門・階段・島帰還)と、残りの行・終了処理
	// (掲示板クイズ開始・魚を食べる)・会話ロック・焦点が次の場面へ
	// 漏れていた。村会話は終了処理なしで閉じ(村会話でない会話は
	// 閉じない)、掲示板クイズは豆知識の順番を保ったまま閉じる
	// (回廊クイズは閉じない)。主人公の向き指定と村人の話すヒントも
	// 次の場面へ残さない。
	resetVillageDialogueForSaveRestore();
	closeVillageBoardQuiz();
	// 2026/12/28修正(周HO): この滞在中に始まった魚実習(宝箱を開けた後の
	// 待ち・宝箱会話を見た後)は、村を離れても持ち越して村へ戻ったときに
	// 続きから始める。組み立て時に宝箱が開封済みだった既存セーブでは
	// 状態が done のため印は立たず、実習は従来どおり出ない。
	if (typeof vtStageNo !== "undefined" && vtStageNo === 1 && typeof vtFishPracticeState !== "undefined" && typeof vtFishPracticeResume !== "undefined" && (vtFishPracticeState === "waiting" || vtFishPracticeState === "sawDialogue" || vtFishPracticeState === "idle" && typeof openedChestIds !== "undefined" && typeof VT_TUT_CHEST !== "undefined" && openedChestIds.has(VT_TUT_CHEST))) {
		vtFishPracticeResume = true;
	}
	// 2026/12/27修正(周GW): 家の出入り暗転の古いタイマーを次の場面で
	// 発火させない(暗転・忙しさは下で解く)。
	vtGoGeneration++;
	const pl = window.player;
	if (pl && pl.userData) delete pl.userData.faceTargetYaw;
	const villagerHint = document.getElementById("villager-talk-hint");
	if (villagerHint) {
		villagerHint.style.opacity = "0";
		villagerHint.style.visibility = "hidden";
	}
	// 2026/12/25修正(周BG): 購入確認を開いたまま場面が切り替わると確認だけ
	// 残り、次の場面で装備購入が成立していた。閉店時と同じく取り消す。
	if (typeof window.closeConfirmDialog === "function") window.closeConfirmDialog("village-buy-confirm");
	vtRestoreAtmo();
	vtResetMaterials();
	vtTutSig = "";
	vtActive = false;
	vtTargets = [];
	vtBasketExits = [];
	vtBusy = false;
	vtShopOpen = false;
	vtShopOpenedStoryFlags = null;
	vtShopBlockedAfterSaveRestore = false;
	// 2026/12/25 周BF: 待機更新へ未登録の店主が残ると、場面切替後に
	// 破棄済みメッシュが次の場面の村人一覧へ入り続けるため、ここで消す
	window.vtPendingKeepers = [];
	vtHideHint();
	const shop = document.getElementById("village-shop-modal");
	// 2026/12/27修正(周HA): 場面片付けは店を直接隠すため、通常閉店
	// (周FF)と同じく店内のボタンへ残った焦点を外す。残すと次の場面で
	// 決定キーが隠れた購入ボタンへ当たっていた(屋台の場面片付け周GGと
	// 統一)。キー押下印も次の村へ持ち越さない。
	const vtResetActiveEl = typeof document !== "undefined" ? document.activeElement : null;
	if (vtResetActiveEl && shop && typeof shop.contains === "function" && shop.contains(vtResetActiveEl) && typeof vtResetActiveEl.blur === "function") {
		vtResetActiveEl.blur();
	}
	vtZWasDown = false;
	if (shop) {
		shop.style.display = "none";
		shop.style.opacity = "0";
		shop.style.pointerEvents = "none";
	}
	const fade = document.getElementById("village-fade");
	if (fade) fade.style.opacity = "0";
}
window.resetVillageTown = resetVillageTown;
