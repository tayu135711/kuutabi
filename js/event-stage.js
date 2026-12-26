let eventGardenProgress = {
	bossCleared: false,
	wreckClears: 0,
	claimedWreckMilestones: [],
	warehouseClears: 0,
	claimedWarehouseMilestones: [],
	stationClears: 0,
	claimedStationMilestones: [],
	marketClears: 0,
	claimedMarketMilestones: [],
	weekdayNoticeDay: "",
	warehouseBestScore: 0,
	marketBestScore: 0,
	stationBestCapsuleTime: 0,
	shipBattleBestRank: "",
	shipBattlePlays: 0,
	fishGivenToTakeo: 0,
	fishGrudgeUnlocked: false,
	fishGrudgeClears: 0,
	claimedFishGrudgeMilestones: [],
	travelerCharmGranted: false,
	nutritionTrialClears: 0,
	claimedNutritionTrialMilestones: []
};
/** 2026/12/02 追加: イベントのコイン報酬にも、全体倍率(config.ts COIN_REWARD_MULT)をかける */
function scaleCoinForEvent(amount) {
	return typeof window.scaleCoinReward === "function" ? window.scaleCoinReward(amount) : amount;
}
function getEventGardenSaveState() {
	return {
		bossCleared: !!eventGardenProgress.bossCleared,
		wreckClears: Math.max(0, Math.floor(eventGardenProgress.wreckClears || 0)),
		claimedWreckMilestones: [...new Set(eventGardenProgress.claimedWreckMilestones || [])],
		warehouseClears: Math.max(0, Math.floor(eventGardenProgress.warehouseClears || 0)),
		claimedWarehouseMilestones: [...new Set(eventGardenProgress.claimedWarehouseMilestones || [])],
		stationClears: Math.max(0, Math.floor(eventGardenProgress.stationClears || 0)),
		claimedStationMilestones: [...new Set(eventGardenProgress.claimedStationMilestones || [])],
		marketClears: Math.max(0, Math.floor(eventGardenProgress.marketClears || 0)),
		claimedMarketMilestones: [...new Set(eventGardenProgress.claimedMarketMilestones || [])],
		weekdayNoticeDay: typeof eventGardenProgress.weekdayNoticeDay === "string" ? eventGardenProgress.weekdayNoticeDay : "",
		warehouseBestScore: Math.max(0, Math.floor(eventGardenProgress.warehouseBestScore || 0)),
		marketBestScore: Math.max(0, Math.floor(eventGardenProgress.marketBestScore || 0)),
		stationBestCapsuleTime: Math.max(0, Math.floor(eventGardenProgress.stationBestCapsuleTime || 0)),
		shipBattleBestRank: [
			"S",
			"A",
			"B"
		].includes(eventGardenProgress.shipBattleBestRank) ? eventGardenProgress.shipBattleBestRank : "",
		shipBattlePlays: Math.max(0, Math.floor(eventGardenProgress.shipBattlePlays || 0)),
		fishGivenToTakeo: Math.max(0, Math.floor(eventGardenProgress.fishGivenToTakeo || 0)),
		fishGrudgeUnlocked: !!eventGardenProgress.fishGrudgeUnlocked,
		fishGrudgeClears: Math.max(0, Math.floor(eventGardenProgress.fishGrudgeClears || 0)),
		claimedFishGrudgeMilestones: [...new Set(eventGardenProgress.claimedFishGrudgeMilestones || [])],
		travelerCharmGranted: !!eventGardenProgress.travelerCharmGranted,
		nutritionTrialClears: Math.max(0, Math.floor(eventGardenProgress.nutritionTrialClears || 0)),
		claimedNutritionTrialMilestones: [...new Set(eventGardenProgress.claimedNutritionTrialMilestones || [])]
	};
}
function restoreEventGardenSaveState(raw = {}) {
	eventGardenProgress = {
		bossCleared: !!raw.bossCleared,
		wreckClears: Math.max(0, Math.floor(Number(raw.wreckClears) || 0)),
		claimedWreckMilestones: Array.isArray(raw.claimedWreckMilestones) ? [...new Set(raw.claimedWreckMilestones.map(Number).filter((n) => [
			3,
			5,
			10
		].includes(n)))] : [],
		warehouseClears: Math.max(0, Math.floor(Number(raw.warehouseClears) || 0)),
		claimedWarehouseMilestones: Array.isArray(raw.claimedWarehouseMilestones) ? [...new Set(raw.claimedWarehouseMilestones.map(Number).filter((n) => [
			3,
			5,
			10
		].includes(n)))] : [],
		stationClears: Math.max(0, Math.floor(Number(raw.stationClears) || 0)),
		claimedStationMilestones: Array.isArray(raw.claimedStationMilestones) ? [...new Set(raw.claimedStationMilestones.map(Number).filter((n) => [
			3,
			5,
			10
		].includes(n)))] : [],
		marketClears: Math.max(0, Math.floor(Number(raw.marketClears) || 0)),
		claimedMarketMilestones: Array.isArray(raw.claimedMarketMilestones) ? [...new Set(raw.claimedMarketMilestones.map(Number).filter((n) => [
			3,
			5,
			10
		].includes(n)))] : [],
		weekdayNoticeDay: typeof raw.weekdayNoticeDay === "string" ? raw.weekdayNoticeDay : "",
		warehouseBestScore: Math.max(0, Math.floor(Number(raw.warehouseBestScore) || 0)),
		marketBestScore: Math.max(0, Math.floor(Number(raw.marketBestScore) || 0)),
		stationBestCapsuleTime: Math.max(0, Math.floor(Number(raw.stationBestCapsuleTime) || 0)),
		shipBattleBestRank: [
			"S",
			"A",
			"B"
		].includes(String(raw.shipBattleBestRank)) ? String(raw.shipBattleBestRank) : "",
		shipBattlePlays: Math.max(0, Math.floor(Number(raw.shipBattlePlays) || 0)),
		fishGivenToTakeo: Math.max(0, Math.floor(Number(raw.fishGivenToTakeo) || 0)),
		// 2026/12/09: 解放条件を魚10ぴき→50ぴきへ変更。フラグの無い旧セーブで
		// 旧条件(10ぴき)に達していた場合は解放済みとして引き継ぐ(再ロックしない)。
		fishGrudgeUnlocked: raw.fishGrudgeUnlocked === true || raw.fishGrudgeUnlocked === undefined && Math.max(0, Math.floor(Number(raw.fishGivenToTakeo) || 0)) >= 10,
		fishGrudgeClears: Math.max(0, Math.floor(Number(raw.fishGrudgeClears) || 0)),
		claimedFishGrudgeMilestones: Array.isArray(raw.claimedFishGrudgeMilestones) ? [...new Set(raw.claimedFishGrudgeMilestones.map(Number).filter((n) => [
			3,
			5,
			10
		].includes(n)))] : [],
		travelerCharmGranted: !!raw.travelerCharmGranted,
		nutritionTrialClears: Math.max(0, Math.floor(Number(raw.nutritionTrialClears) || 0)),
		claimedNutritionTrialMilestones: Array.isArray(raw.claimedNutritionTrialMilestones) ? [...new Set(raw.claimedNutritionTrialMilestones.map(Number).filter((n) => [
			3,
			5,
			10
		].includes(n)))] : []
	};
}
window.getEventGardenSaveState = getEventGardenSaveState;
window.restoreEventGardenSaveState = restoreEventGardenSaveState;
/**
* 倉庫デー「棚卸しラッシュ」の結果を記録する(2026/12/06 追加・曜日イベント Phase 2)。
* ベストスコアだけを残す(端末内だけの記録で、対人要素はない)。maze-stage14-16.ts の
* ラッシュ終了処理から呼ばれる。戻り値は表示用(ベストと更新したかどうか)。
*/
function recordWarehouseRushResult(score) {
	const s = Math.max(0, Math.floor(Number(score) || 0));
	const isNewBest = s > (eventGardenProgress.warehouseBestScore || 0);
	if (isNewBest) eventGardenProgress.warehouseBestScore = s;
	if (typeof window.saveGame === "function") window.saveGame(false);
	return {
		best: eventGardenProgress.warehouseBestScore,
		isNewBest
	};
}
window.recordWarehouseRushResult = recordWarehouseRushResult;
/**
* 市場デー「屋台ラッシュ」の結果を記録する(2026/12/06 追加・曜日イベント Phase 4)。
* 倉庫デーと同じく、ベスト売上だけを端末内に残す。maze-stage14-16.ts の
* ラッシュ終了処理から呼ばれる。戻り値は表示用(ベストと更新したかどうか)。
*/
function recordMarketRushResult(score) {
	const s = Math.max(0, Math.floor(Number(score) || 0));
	const isNewBest = s > (eventGardenProgress.marketBestScore || 0);
	if (isNewBest) eventGardenProgress.marketBestScore = s;
	if (typeof window.saveGame === "function") window.saveGame(false);
	return {
		best: eventGardenProgress.marketBestScore,
		isNewBest
	};
}
window.recordMarketRushResult = recordMarketRushResult;
/**
* 星くずステーション(日曜枠)のカプセル集めの結果を記録する(2026/12/06 追加・
* 曜日イベント Phase 4)。ベストタイム(秒)だけを残し、小さいほど良い。
* 0 は未記録。maze-stage14-16.ts のカプセル集め完了処理から呼ばれる。
*/
function recordStationCapsuleResult(seconds) {
	const s = Math.max(0, Math.floor(Number(seconds) || 0));
	const current = eventGardenProgress.stationBestCapsuleTime || 0;
	const isNewBest = s > 0 && (current === 0 || s < current);
	if (isNewBest) eventGardenProgress.stationBestCapsuleTime = s;
	if (typeof window.saveGame === "function") window.saveGame(false);
	return {
		best: eventGardenProgress.stationBestCapsuleTime,
		isNewBest
	};
}
window.recordStationCapsuleResult = recordStationCapsuleResult;
/** 2026/12/03 追加(cw): 日替わりの討伐目標。日付は Asia/Tokyo で判定(ログインボーナスと同じ)。 */
function getEventGardenToday() {
	return new Intl.DateTimeFormat("sv-SE", {
		timeZone: "Asia/Tokyo",
		year: "numeric",
		month: "2-digit",
		day: "2-digit"
	}).format(new Date());
}
/* =========================================================
曜日イベント (2026/12/05 追加・イベント再設計 v2 Phase 1)
・イベント101〜104は、Asia/Tokyo の曜日で入口が開閉する。
月・木=101(海賊デー) / 火・金=102(倉庫デー) / 水・土=103(市場デー) /
日曜=全部開く(104 星くずステーションは日曜だけ)。
・曜日ゲートは解放条件(相当ステージのクリア＋クリア済み保護)の上に
重ねる追加条件。
判定は「入口を開く瞬間」だけに行い、入場済みのステージは日付をまたいでも
追い出さない(このブロックの関数をステージ内部の更新から呼ばないこと)。
・端末の時計をずらす対策はしない(ソロゲーム。本人の遊び方の自由)。
・FEATURE_FLAGS.allEventStages(全解放モード)のときは曜日ゲートも素通しにする
(isEventStageUnlocked の全解放扱いとそろえる)。
========================================================= */
/** 曜日名(添字が曜日番号: 0=日曜〜6=土曜) */
const EVENT_WEEKDAY_NAMES = [
	"日",
	"月",
	"火",
	"水",
	"木",
	"金",
	"土"
];
/** 各イベントが開く曜日(日曜は全部開くので含めない)。104 は日曜だけなので空 */
const EVENT_WEEKDAY_OPEN_DAYS = {
	101: [1, 4],
	102: [2, 5],
	103: [3, 6],
	104: [],
	105: [
		1,
		2,
		3,
		4,
		5,
		6
	],
	106: [
		1,
		2,
		3,
		4,
		5,
		6
	]
};
/** 曜日の催しの名前とアイコン(お知らせ・入口表示用) */
const EVENT_WEEKDAY_DAY_INFO = {
	101: {
		dayName: "海賊デー",
		icon: "⚓"
	},
	102: {
		dayName: "倉庫デー",
		icon: "📦"
	},
	103: {
		dayName: "市場デー",
		icon: "🍰"
	},
	104: {
		dayName: "星くずステーション",
		icon: "🌌"
	},
	105: {
		dayName: "魚のうらみ",
		icon: "🐟"
	},
	106: {
		dayName: "証拠で解く栄養村",
		icon: "🔎"
	}
};
/** JST の日付文字列(YYYY-MM-DD)から曜日番号(0=日曜〜6=土曜)を導出する */
function getEventWeekdayFromDate(dateStr) {
	// JST の日付の曜日は、その日付を UTC の日付として読んだ曜日と等しい。
	// (+09:00 付きでパースして 86400000 で割ると UTC の前日に倒れて1日ずれるため、
	//  あえて Z 付きでパースして「日付そのものの日数」にする。1970-01-01 は木曜日)
	const ms = Date.parse(`${dateStr}T00:00:00Z`);
	if (Number.isNaN(ms)) return 0;
	const dayNumber = Math.floor(ms / 864e5);
	return ((dayNumber + 4) % 7 + 7) % 7;
}
/** その日(省略時はきょう)、そのイベントの入口が曜日ゲート的に開いているか */
function isEventStageOpenOnWeekday(stageNo, dateStr) {
	if (!!window.FEATURE_FLAGS?.allEventStages) return true;
	const weekday = getEventWeekdayFromDate(dateStr || getEventGardenToday());
	if (weekday === 0) return true;
	const days = EVENT_WEEKDAY_OPEN_DAYS[stageNo];
	if (!days) return true;
	return days.includes(weekday);
}
/** きょう閉まっているイベントが、つぎに開く曜日の名前(「木曜日」の形)。日曜は全部開くので7日以内に必ず見つかる */
function getEventStageNextOpenWeekdayName(stageNo, dateStr) {
	const base = dateStr || getEventGardenToday();
	const baseMs = Date.parse(`${base}T00:00:00+09:00`);
	if (Number.isNaN(baseMs)) return "日曜日";
	const fmt = (ms) => new Intl.DateTimeFormat("sv-SE", {
		timeZone: "Asia/Tokyo",
		year: "numeric",
		month: "2-digit",
		day: "2-digit"
	}).format(new Date(ms));
	for (let i = 1; i <= 7; i++) {
		const candidate = fmt(baseMs + i * 864e5);
		if (isEventStageOpenOnWeekday(stageNo, candidate)) {
			return `${EVENT_WEEKDAY_NAMES[getEventWeekdayFromDate(candidate)]}曜日`;
		}
	}
	return "日曜日";
}
/**
* 「きょうは◯◯の日」お知らせの文面。出すべきものが無ければ null。
* 解放済みのイベントが1つも無い(イベント未体験の)プレイヤーには出さない。
* unlockedNos を渡せばその一覧で判定する(テスト・将来の表示用)。省略時は
* isEventStageUnlocked(island-stage.ts)で判定する。
*/
function getEventWeekdayNoticeText(dateStr, unlockedNos) {
	const today = dateStr || getEventGardenToday();
	const unlocked = unlockedNos ?? [
		101,
		102,
		103,
		104,
		105,
		106
	].filter((no) => typeof isEventStageUnlocked === "function" && isEventStageUnlocked(no));
	if (unlocked.length === 0) return null;
	const weekday = getEventWeekdayFromDate(today);
	if (weekday === 0) {
		// 2026/12/25 修正(周BD): 104が未解放の間は名前を出さない(未解放要素の漏れ防止)。
		return unlocked.includes(104) ? "🎉 きょうは日曜！ イベントが全部開いてるよ（星くずステーションも！）" : "🎉 きょうは日曜！ イベントが全部開いてるよ";
	}
	const openToday = [
		101,
		102,
		103
	].find((no) => unlocked.includes(no) && isEventStageOpenOnWeekday(no, today));
	if (openToday === undefined) return null;
	const info = EVENT_WEEKDAY_DAY_INFO[openToday];
	const stageName = typeof EVENT_STAGE_NAMES !== "undefined" && EVENT_STAGE_NAMES[openToday] || `イベント${openToday}`;
	return `${info.icon} きょうは${info.dayName}！ イベント「${stageName}」が開いてるよ`;
}
/** お知らせを出したことを記録する */
function markEventWeekdayNoticeShown(dateStr) {
	// 2026/12/27修正(周ER): 記録は前進だけ。時計巻き戻しで前日へ上書きすると
	// 往復のたびに再表示されていた(受取・ダイヤ日次回数の前進判定と同型)。
	const shownDay = dateStr || getEventGardenToday();
	if (eventGardenProgress.weekdayNoticeDay && eventGardenProgress.weekdayNoticeDay >= shownDay) return;
	eventGardenProgress.weekdayNoticeDay = shownDay;
	if (typeof saveGame === "function") saveGame(false);
}
/**
* 曜日イベントの日次お知らせ (2026/12/05 追加・Phase 1)。
* 島に着いたときに1日1回だけ知らせる。
* 2026/12/06 変更(タイトル作り込み): トースト表示から「今日のお知らせカード」
* (お知らせキュー)へ移した。表示タイミングの待ち(会話・メニュー・モーダル中は
* 待つ)はキュー側が担い、1日1回の記録はカードが実際に表示された瞬間に付ける。

*/
function checkEventWeekdayNotice() {
	const today = getEventGardenToday();
	if (eventGardenProgress.weekdayNoticeDay && eventGardenProgress.weekdayNoticeDay >= today) return;
	const text = getEventWeekdayNoticeText(today);
	if (!text) return;
	if (typeof window.queueDailyNoticeCardLine !== "function") return;
	window.queueDailyNoticeCardLine(text, () => {
		markEventWeekdayNoticeShown(today);
	});
}
/** 「旅人の守り」をすでに持っているか(装備中も含む)。限定装備は1回きりなので、
* 難破船3回クリア報酬での重複付与を防ぐ (2026/12/09: 実り交換の削除に伴い入手先を移した)。 */
function ownsTravelerCharm() {
	if (Array.isArray(window.playerEquipInventory) && window.playerEquipInventory.some((it) => it && it.name === "旅人の守り")) return true;
	if (typeof window.getAllFighters === "function") {
		return window.getAllFighters().some((f) => f && f.equips && Object.values(f.equips).some((it) => it && it.name === "旅人の守り"));
	}
	return false;
}
window.ownsTravelerCharm = ownsTravelerCharm;
/**
* タケオに持っている魚を全部あげる (2026/12/08 追加)。
* 累計50ぴきでイベント「魚のうらみ」が解放される (2026/12/09 に10ぴきから変更)。
*/
function giveFishToTakeo() {
	const consume = window.consumeOneFish;
	let given = 0;
	if (typeof consume === "function") {
		while (consume("gift")) given++;
	}
	if (typeof window.showDialogue !== "function") return;
	if (given <= 0) {
		window.showDialogue([{
			name: "タケオ",
			text: "さかなは 持ってないみたいだな。釣れたら また来てくれ"
		}]);
		return;
	}
	const before = eventGardenProgress.fishGivenToTakeo || 0;
	eventGardenProgress.fishGivenToTakeo = before + given;
	const total = eventGardenProgress.fishGivenToTakeo;
	// 解放済みフラグで判定する(旧条件で解放済みのセーブに解放の台詞を出し直さない)
	const wasUnlocked = !!eventGardenProgress.fishGrudgeUnlocked;
	const justUnlocked = !wasUnlocked && total >= FISH_GRUDGE_UNLOCK_FISH;
	if (justUnlocked) {
		eventGardenProgress.fishGrudgeUnlocked = true;
		// 2026/12/11 修正: この会話で解放を伝えたので、島帰還時の解放通知で
		// 同じ105をもう一度知らせない。イベントタブのNEWバッジだけ残す。
		if (typeof storyFlags !== "undefined") {
			storyFlags.seenEventUnlock105 = true;
			storyFlags.eventUnlockBadgePending = true;
		}
	}
	if (typeof window.saveGame === "function") window.saveGame(false);
	const lines = [{
		name: "タケオ",
		text: `ありがとう！ ${given}匹 もらったぞ（合計 ${total}匹）`
	}, (
	// 2026/12/09 追加(会話選択肢の拡大): 用事の完了時に3トーンで返事を選ぶ。
	// タケオの新規行は録音が無いため無音配線(文字表示のみ)。録音候補は報告に一覧化する。
	{
		choiceTitle: "タケオへの へんじ",
		choicePrompt: "なんて返事する？",
		choice: [
			{
				label: "また釣ってきます！",
				tone: "serious",
				lines: [{
					name: "あなた",
					text: "また釣ってきます！"
				}, {
					name: "タケオ",
					voice: "takeo_152",
					text: "おう！ 頼もしいな。無理はすんなよ。"
				}]
			},
			{
				label: "どういたしまして",
				tone: "normal",
				lines: [{
					name: "あなた",
					text: "どういたしまして。"
				}, {
					name: "タケオ",
					voice: "takeo_153",
					text: "へへっ、ありがとよ。"
				}]
			},
			{
				label: "魚、おいしかった？",
				tone: "funny",
				lines: [{
					name: "あなた",
					text: "魚、おいしかった？"
				}, {
					name: "タケオ",
					voice: "takeo_154",
					text: "はっはっは！ まだ食ってねえよ。今夜の楽しみだ。"
				}]
			}
		]
	})];
	if (justUnlocked) {
		lines.push({
			name: "タケオ",
			text: "……おい、聞いてくれ。あんまり魚をもらいすぎたせいか、海の魚たちが うらみを 持って 集まってるらしい"
		});
		lines.push({
			name: "タケオ",
			text: "イベント「魚のうらみ」が解放されたぞ。ステージ選択のイベントから行ける。……すまんが、鎮めてきてくれ"
		});
	} else if (!wasUnlocked && total < FISH_GRUDGE_UNLOCK_FISH) {
		lines.push({
			name: "タケオ",
			text: `あと ${FISH_GRUDGE_UNLOCK_FISH - total}匹 くれたら、なにか 起こるかもな`
		});
	}
	window.showDialogue(lines);
}
window.giveFishToTakeo = giveFishToTakeo;
/** タケオへのようじ受け付け (2026/12/09: 実りの交換とイベントの説明は削除し、さかなをあげるだけにした) */
function talkToTakeoErrand() {
	if (typeof window.showDialogue !== "function") return;
	// 初めて話した時に丘の木の実ポイント(questOnly)を開く採集依頼も受けられるようにする。
	const firstTalk = !(typeof storyFlags !== "undefined" && storyFlags.islandForageQuestAccepted);
	if (firstTalk && typeof storyFlags !== "undefined") {
		storyFlags.islandForageQuestAccepted = true;
		if (typeof window.saveGame === "function") window.saveGame(false);
	}
	// 2026/12/09 追加(会話選択肢の拡大): 初回の用事では、依頼の会話を先に流し、
	// 返事を3トーンで選んでから用事メニューへ進む。タケオの新規行は無音配線。
	if (firstTalk) {
		// 2026/12/27修正(周EZ): 会話中にセーブが置き換わっていたら、置き換え後の
		// 冒険(タイトル画面含む)で旧会話の続きとして用事メニューを開かない
		// (開始会話102/103/104の周DZ世代判定と同型。魚渡しの実行予約自体は
		// 周CW/DWで会話ごと畳まれる)。
		const offeredGeneration = typeof window.getEventStageSaveGeneration === "function" ? window.getEventStageSaveGeneration() : 0;
		window.showDialogue([
			{
				name: "タケオ",
				voice: "takeo_155",
				text: "おう、ちょうどよかった。ひとつ頼みがあるんだ。"
			},
			{
				name: "タケオ",
				voice: "takeo_156",
				text: "丘の木の実や野いちごを、たまに集めてきてくれねえか。島の蓄えになるんだ。"
			},
			{
				choiceTitle: "タケオの たのみへの へんじ",
				choicePrompt: "なんて返事する？",
				choice: [
					{
						label: "まかせて！ 集めてくるよ",
						tone: "serious",
						lines: [{
							name: "あなた",
							text: "まかせて！ 集めてくるよ。"
						}, {
							name: "タケオ",
							voice: "takeo_157",
							text: "おう！ 頼もしいな。丘の木のところで採れるからな。"
						}]
					},
					{
						label: "分かった",
						tone: "normal",
						lines: [{
							name: "あなた",
							text: "分かった。"
						}, {
							name: "タケオ",
							voice: "takeo_158",
							text: "ありがとよ。無理のない範囲でな。"
						}]
					},
					{
						label: "つまみ食いしてもいい？",
						tone: "funny",
						lines: [{
							name: "あなた",
							text: "つまみ食いしてもいい？"
						}, {
							name: "タケオ",
							voice: "takeo_159",
							text: "はっはっは！ 少しならな。全部食うなよ！"
						}]
					}
				]
			}
		], () => {
			if (typeof window.getEventStageSaveGeneration === "function" && window.getEventStageSaveGeneration() !== offeredGeneration) return;
			showTakeoErrandMenu();
		});
		return;
	}
	showTakeoErrandMenu();
}
/** タケオへのようじメニュー (2026/12/09: 初回依頼の会話から分離) */
function showTakeoErrandMenu() {
	if (typeof window.showDialogue !== "function") return;
	// 2026/12/08 変更: 別窓の確認ダイアログをやめ、会話ボックス内の選択肢にする
	// (タケオに話しかけるたびに窓が出るのが煩わしいという実機の指摘)
	let pendingAction = null;
	// 2026/12/08 変更: 長い説明はやめて、短い一言だけにする (実機の指摘)
	window.showDialogue([{
		name: "タケオ",
		text: "おう、どうした？"
	}, {
		choiceTitle: "タケオへの ようじ",
		choicePrompt: "どうする？",
		choice: [{
			label: "さかなを あげる",
			lines: [{
				name: "タケオ",
				text: "おっ、さかなか。ありがたく もらうぞ"
			}],
			onChoose: () => {
				pendingAction = () => giveFishToTakeo();
			}
		}, {
			label: "やめる",
			lines: [{
				name: "タケオ",
				text: "おう、また声をかけてくれ"
			}]
		}]
	}], () => {
		if (pendingAction) pendingAction();
	});
}
/**
* イベント各章のボスを倒した時の報酬。初回は大きく、2回目以降は小さく、3・5・10回で追加報酬。
*   難破船(第1章 / カビカビ船長) と 倉庫(第2章 / たな卸し大佐) で、金額の表と、数える項目が別。
* 戦闘後の流れ(maze-stage14-16.ts の runEventWreckFinale / runEventWarehouseFinale)から呼ばれる。表示用のメッセージを返す。
*/
function grantEventChapterRewards(kind) {
	// 報酬はコイン・野いちご・木の実 (2026/12/06: まつりの実りはおまつり削除に伴い外した。
	// コイン・野いちご・木の実の数値は変えていない)。
	const tables = {
		wreck: {
			label: "難破船",
			clearsKey: "wreckClears",
			claimedKey: "claimedWreckMilestones",
			first: {
				coins: 1200,
				berries: 6,
				nuts: 5
			},
			repeat: {
				coins: 400,
				berries: 2,
				nuts: 1
			},
			milestones: [
				{
					count: 3,
					coins: 600,
					berries: 4,
					nuts: 3
				},
				{
					count: 5,
					coins: 1200,
					berries: 6,
					nuts: 5
				},
				{
					count: 10,
					coins: 3e3,
					berries: 12,
					nuts: 10
				}
			]
		},
		warehouse: {
			label: "倉庫",
			clearsKey: "warehouseClears",
			claimedKey: "claimedWarehouseMilestones",
			first: {
				coins: 1800,
				berries: 8,
				nuts: 6
			},
			repeat: {
				coins: 600,
				berries: 3,
				nuts: 2
			},
			milestones: [
				{
					count: 3,
					coins: 900,
					berries: 5,
					nuts: 4
				},
				{
					count: 5,
					coins: 1800,
					berries: 8,
					nuts: 6
				},
				{
					count: 10,
					coins: 4500,
					berries: 15,
					nuts: 12
				}
			]
		},
		// 2026/12/03 追加(cp): 第3章「おかし工房の市場」。倉庫と宇宙ステーションの間の規模。
		market: {
			label: "市場",
			clearsKey: "marketClears",
			claimedKey: "claimedMarketMilestones",
			first: {
				coins: 2100,
				berries: 9,
				nuts: 7
			},
			repeat: {
				coins: 700,
				berries: 3,
				nuts: 2
			},
			milestones: [
				{
					count: 3,
					coins: 1050,
					berries: 5,
					nuts: 4
				},
				{
					count: 5,
					coins: 2100,
					berries: 9,
					nuts: 7
				},
				{
					count: 10,
					coins: 5250,
					berries: 18,
					nuts: 14
				}
			]
		},
		// 2026/12/08 追加: 「魚のうらみ」(105)。タケオに魚を50ぴきあげると解放 (2026/12/09 に10ぴきから変更)
		fishGrudge: {
			label: "魚のうらみ",
			clearsKey: "fishGrudgeClears",
			claimedKey: "claimedFishGrudgeMilestones",
			first: {
				coins: 1500,
				berries: 7,
				nuts: 6
			},
			repeat: {
				coins: 500,
				berries: 2,
				nuts: 2
			},
			milestones: [
				{
					count: 3,
					coins: 750,
					berries: 4,
					nuts: 3
				},
				{
					count: 5,
					coins: 1500,
					berries: 7,
					nuts: 6
				},
				{
					count: 10,
					coins: 3750,
					berries: 14,
					nuts: 12
				}
			]
		},
		// 2026/12/17 追加: 「証拠で解く栄養村」(106)。戦闘なしの調査イベントのため、
		// 報酬は既存イベントの下限(難破船)と同じ規模に収める。
		nutritionTrial: {
			label: "栄養村",
			clearsKey: "nutritionTrialClears",
			claimedKey: "claimedNutritionTrialMilestones",
			first: {
				coins: 1200,
				berries: 6,
				nuts: 5
			},
			repeat: {
				coins: 400,
				berries: 2,
				nuts: 1
			},
			milestones: [
				{
					count: 3,
					coins: 600,
					berries: 4,
					nuts: 3
				},
				{
					count: 5,
					coins: 1200,
					berries: 6,
					nuts: 5
				},
				{
					count: 10,
					coins: 3e3,
					berries: 12,
					nuts: 10
				}
			]
		},
		station: {
			label: "宇宙ステーション",
			clearsKey: "stationClears",
			claimedKey: "claimedStationMilestones",
			first: {
				coins: 2400,
				berries: 10,
				nuts: 8
			},
			repeat: {
				coins: 800,
				berries: 4,
				nuts: 3
			},
			milestones: [
				{
					count: 3,
					coins: 1200,
					berries: 6,
					nuts: 5
				},
				{
					count: 5,
					coins: 2400,
					berries: 10,
					nuts: 8
				},
				{
					count: 10,
					coins: 6e3,
					berries: 20,
					nuts: 16
				}
			]
		}
	};
	const t = tables[kind];
	const progress = eventGardenProgress;
	const firstClear = !(progress[t.clearsKey] > 0);
	progress[t.clearsKey] = (progress[t.clearsKey] || 0) + 1;
	if (!Array.isArray(progress[t.claimedKey])) progress[t.claimedKey] = [];
	const compostState = typeof window.getCompostSaveState === "function" ? window.getCompostSaveState() : {
		berries: 0,
		nuts: 0,
		growth: 0
	};
	const initialBerries = compostState.berries || 0;
	const initialNuts = compostState.nuts || 0;
	const base = firstClear ? t.first : t.repeat;
	let coins = scaleCoinForEvent(base.coins);
	compostState.berries += base.berries;
	compostState.nuts += base.nuts;
	const messages = [`${t.label}クリア！ +${coins}コイン / 野いちご+${base.berries} / 木の実+${base.nuts}`];
	for (const m of t.milestones) {
		if (progress[t.clearsKey] >= m.count && !progress[t.claimedKey].includes(m.count)) {
			progress[t.claimedKey].push(m.count);
			const milestoneCoins = scaleCoinForEvent(m.coins);
			coins += milestoneCoins;
			compostState.berries += m.berries;
			compostState.nuts += m.nuts;
			messages.push(`★ ${t.label}${m.count}回クリア！ +${milestoneCoins}コイン / 野いちご+${m.berries} / 木の実+${m.nuts}`);
		}
	}
	// 2026/12/09 追加: 「旅人の守り」(限定装備)は実り交換の削除に伴い入手先を
	// 難破船3回クリアの追加報酬へ移した。1回きりなので所持済みなら渡さない。
	// 2026/12/09 夜間点検で修正: 付与判定をマイルストーン分岐の外に出した。
	// 分岐内だけだと、移行前に3回クリア済みの旧セーブ(3回分を受取済み)が
	// 二度と分岐に入らず永久に入手不能になる。付与記録(travelerCharmGranted)で
	// 売却後の再付与を防ぐ。記録が無いのに所持している場合は記録だけ付ける。
	if (kind === "wreck" && progress.wreckClears >= 3 && !progress.travelerCharmGranted) {
		if (ownsTravelerCharm()) {
			progress.travelerCharmGranted = true;
		} else if (Array.isArray(window.playerEquipInventory)) {
			window.playerEquipInventory.push({
				// 2026/12/24修正(周F境界値): 文字列IDはセーブ復元で読み飛ばされ、
				// 再読み込みで消失して再入手もできなかった。他の装備と同じ数値IDにする。
				id: Date.now() + Math.random(),
				name: "旅人の守り",
				part: "服",
				rarity: 4,
				hpBonus: 30,
				atkBonus: 8
			});
			progress.travelerCharmGranted = true;
			messages.push("★ 限定装備「旅人の守り」を手に入れた！");
		}
	}
	if (typeof window.restoreCompostSaveState === "function") window.restoreCompostSaveState(compostState);
	if (typeof window.coins === "number") window.coins += coins;
	// 2026/12/11 追加(獲得台帳): イベントクリア報酬を入場中の獲得として記録する
	if (typeof window !== "undefined" && typeof window.recordStageRunCoins === "function") window.recordStageRunCoins(coins);
	if (typeof window !== "undefined" && typeof window.recordStageRunItem === "function") {
		window.recordStageRunItem("berries", "野いちご", (compostState.berries || 0) - initialBerries, "🍓");
		window.recordStageRunItem("harvest:nuts", "木の実", (compostState.nuts || 0) - initialNuts, "🌰");
	}
	if (typeof window.updateCurrencyUI === "function") window.updateCurrencyUI();
	if (typeof window.saveGame === "function") window.saveGame(false);
	return {
		firstClear,
		messages
	};
}
/** 難破船(第1章)のクリア報酬 */
function grantEventWreckClearRewards() {
	return grantEventChapterRewards("wreck");
}
/** 「魚のうらみ」(105) のクリア報酬 */
function grantEventFishGrudgeClearRewards() {
	return grantEventChapterRewards("fishGrudge");
}
window.grantEventFishGrudgeClearRewards = grantEventFishGrudgeClearRewards;
/** 魚のうらみの解放に必要な、タケオへあげる魚の数 (2026/12/09 に10から50へ変更。魚の入手が早く10では軽すぎるため) */
const FISH_GRUDGE_UNLOCK_FISH = 50;
window.FISH_GRUDGE_UNLOCK_FISH = FISH_GRUDGE_UNLOCK_FISH;
/** 倉庫(第2章)のクリア報酬 */
function grantEventWarehouseClearRewards() {
	return grantEventChapterRewards("warehouse");
}
/** 星くず宇宙ステーション(第4章)のクリア報酬 */
function grantEventStationClearRewards() {
	return grantEventChapterRewards("station");
}
/** おかし工房の市場(第3章)のクリア報酬(2026/12/03 追加 cp) */
function grantEventMarketClearRewards() {
	return grantEventChapterRewards("market");
}
window.grantEventMarketClearRewards = grantEventMarketClearRewards;
function runEventSpaceStationFinale(next) {
	const reward = grantEventStationClearRewards();
	// 2026/12/04 追加(専用化): 第1・2章と同じく、クリアで「精」が仲間になる(目玉報酬)
	if (typeof window.grantRecruitByName === "function") {
		window.grantRecruitByName("シャーベットの精", "event-station-sherbet-joined");
	}
	// 2026/12/26修正(周CM): 完了コールバックが二度呼ばれてもクリア処理を二重実行しない
	const offeredGeneration = typeof window.getEventStageSaveGeneration === "function" ? window.getEventStageSaveGeneration() : 0;
	let finaleDone = false;
	const done = () => {
		if (finaleDone) return;
		finaleDone = true;
		// 2026/12/26修正(周DZ): 決着会話中にセーブが置き換わっていたら、
		// 置き換え後の冒険へ帰還・宝箱処理を持ち込まない(報酬は付与済みで
		// 置き換え前の冒険に残る。報酬→会話の順は既知の非対称として現状維持)。
		if (typeof window.getEventStageSaveGeneration === "function" && window.getEventStageSaveGeneration() !== offeredGeneration) return;
		next();
	};
	if (typeof window.showDialogueOnce === "function" && typeof window.STORY !== "undefined" && window.STORY.stage104FinalVictory) {
		window.showDialogueOnce("stage104FinalVictory", window.STORY.stage104FinalVictory, done);
	} else {
		done();
	}
	reward.messages.forEach((message) => {
		if (typeof window.showToast === "function") window.showToast(message);
	});
}
window.runEventSpaceStationFinale = runEventSpaceStationFinale;
/** おかし工房の市場(第3章)の最後: 会話 → 報酬(コイン・実り) → (続けて)通常のクリア処理(2026/12/03 追加 cp。宇宙ステーションと同じ形) */
function runEventMarketFinale(next) {
	const reward = grantEventMarketClearRewards();
	// 2026/12/04 追加(専用化): 第1・2章と同じく、クリアで「精」が仲間になる(目玉報酬)
	if (typeof window.grantRecruitByName === "function") {
		window.grantRecruitByName("マカロンの精", "event-market-macaron-joined");
	}
	// 2026/12/26修正(周CM): 完了コールバックが二度呼ばれてもクリア処理を二重実行しない
	const offeredGeneration = typeof window.getEventStageSaveGeneration === "function" ? window.getEventStageSaveGeneration() : 0;
	let finaleDone = false;
	const done = () => {
		if (finaleDone) return;
		finaleDone = true;
		// 2026/12/26修正(周DZ): 決着会話中にセーブが置き換わっていたら、
		// 置き換え後の冒険へ帰還・宝箱処理を持ち込まない(報酬は付与済みで
		// 置き換え前の冒険に残る。報酬→会話の順は既知の非対称として現状維持)。
		if (typeof window.getEventStageSaveGeneration === "function" && window.getEventStageSaveGeneration() !== offeredGeneration) return;
		next();
	};
	if (typeof window.showDialogueOnce === "function" && typeof window.STORY !== "undefined" && window.STORY.stage103FinalVictory) {
		window.showDialogueOnce("stage103FinalVictory", window.STORY.stage103FinalVictory, done);
	} else {
		done();
	}
	reward.messages.forEach((message) => {
		if (typeof window.showToast === "function") window.showToast(message);
	});
}
window.runEventMarketFinale = runEventMarketFinale;
// グローバル公開
window.talkToTakeoErrand = talkToTakeoErrand;
window.grantEventWreckClearRewards = grantEventWreckClearRewards;
window.grantEventWarehouseClearRewards = grantEventWarehouseClearRewards;
// 曜日イベント Phase 1: 曜日ゲート・日次お知らせ (island-stage.ts から使う)
window.isEventStageOpenOnWeekday = isEventStageOpenOnWeekday;
window.getEventStageNextOpenWeekdayName = getEventStageNextOpenWeekdayName;
window.getEventWeekdayFromDate = getEventWeekdayFromDate;
window.getEventWeekdayNoticeText = getEventWeekdayNoticeText;
window.markEventWeekdayNoticeShown = markEventWeekdayNoticeShown;
window.checkEventWeekdayNotice = checkEventWeekdayNotice;
const NUTRITION_TRIAL_TESTIMONIES = [
	{
		who: "八百屋さん",
		text: "野菜のビタミンには、水に溶けやすいものがあるよ。"
	},
	{
		who: "漁師さん",
		text: "魚や肉、卵や大豆には、たんぱく質が多いんだ。"
	},
	{
		who: "おばあちゃん",
		text: "冷蔵庫に入れても、菌はゆっくり増えるからね。"
	},
	{
		who: "うわさ好きの村人",
		text: "賞味期限を過ぎた食べ物は、食べたらすぐ食中毒になるんだって！"
	}
];
const NUTRITION_TRIAL_LIE_INDEX = 3;
const NUTRITION_TRIAL_EVIDENCE = [
	{
		id: "label",
		spot: "食品表示を見る",
		name: "食品表示のメモ",
		text: "賞味期限は「おいしく食べられる目安」。安全に食べられる期限は「消費期限」だよ。",
		reaction: "賞味期限は目安で、過ぎたらすぐ食中毒になるわけじゃないんだね。気をつけるのは消費期限だったんだ。"
	},
	{
		id: "fridge",
		spot: "冷蔵庫を見る",
		name: "冷蔵庫のメモ",
		text: "冷蔵庫の中でも菌はゆっくり増える。入れたものは早めに食べよう。",
		reaction: "それは冷蔵庫の話だね。期限のうわさとは合わないよ。"
	},
	{
		id: "dex",
		spot: "ずかんのメモを見る",
		name: "ずかんのメモ",
		text: "たんぱく質は、肉・魚・卵・大豆に多い。体をつくる材料になるよ。",
		reaction: "たんぱく質の話は本当だけど、期限のうわさとは関係ないね。"
	},
	{
		id: "trivia",
		spot: "豆知識カードを見る",
		name: "豆知識カード",
		text: "ビタミンCなど、水に溶けやすいビタミンがある。ゆですぎると流れ出やすいよ。",
		reaction: "ビタミンの話も本当だけど、期限のうわさは解けないね。"
	}
];
const NUTRITION_TRIAL_CORRECT_EVIDENCE_ID = "label";
const NUTRITION_TRIAL_ACTS = [
	{
		title: "第1幕 期限切れを食べさせた？",
		lead: "証言を聞いて、証拠を集めよう。",
		testimonies: [
			{
				who: "八百屋さん",
				text: "プリンは冷蔵庫の前で倒れてたんだ。カラメルがこぼれて、体もゆるんでたよ。",
				detail: "倒れたのは冷蔵庫の前。何かを食べた直後、という感じじゃなかったよ。"
			},
			{
				who: "漁師さん",
				text: "要冷蔵のものは、冷やして保存しないと弱るからね。",
				detail: "プリンは要冷蔵。温かいところに長く置くと、ゆるんで傷みやすくなるよ。"
			},
			{
				who: "うわさ好きの村人",
				text: "賞味期限を過ぎたプリンを食べさせたから、倒れたんだ！ 出したあいつが悪い！",
				detail: "だって期限を過ぎたら、すぐ食中毒になるんでしょ？"
			}
		],
		lieIndex: 2,
		evidence: [
			{
				id: "label",
				spot: "食品表示を見る",
				name: "食品表示のメモ",
				text: "プリンの消費期限は明日まで。賞味期限は「おいしく食べられる目安」だよ。",
				reaction: "消費期限はまだ切れてなかったんだね。賞味期限は目安で、過ぎたらすぐ食中毒、じゃなかったんだ。"
			},
			{
				id: "fridge",
				spot: "冷蔵庫を見る",
				name: "冷蔵庫のメモ",
				text: "冷蔵庫の中でも菌はゆっくり増える。入れたものは早めに食べよう。",
				reaction: "それは冷蔵庫の話だね。期限切れを食べさせた、という疑いとは合わないよ。"
			},
			{
				id: "trivia",
				spot: "豆知識カードを見る",
				name: "豆知識カード",
				text: "ビタミンCなど、水に溶けやすいビタミンがある。ゆですぎると流れ出やすいよ。",
				reaction: "ビタミンの話も本当だけど、疑いは解けないね。"
			}
		],
		correctId: "label",
		hint: "プリンの表示そのものを見てみよう。期限の日付が書いてあるはずだよ。",
		rewrite: "じゃあ、なんでプリンは倒れてたんだ？ 冷蔵庫のほうも見てみよう。"
	},
	{
		title: "第2幕 冷蔵庫は冷えていた？",
		lead: "今度は冷蔵庫を調べよう。",
		testimonies: [
			{
				who: "八百屋さん",
				text: "冷蔵庫の中、食材がぎゅうぎゅうに詰まってたよ。",
				detail: "詰め込みすぎると、冷たい空気が回りにくくなるんだって。"
			},
			{
				who: "漁師さん",
				text: "ドアのまわりに霜がついてたな。開けっぱなしだったのかも。",
				detail: "ドアを開けっぱなしにすると、庫内が温まってしまうよ。"
			},
			{
				who: "うわさ好きの村人",
				text: "冷蔵庫に入れておけば、ずっと冷たいままのはずだよ！ プリンが勝手にゆるんだんだ！",
				detail: "冷蔵庫は魔法の箱でしょ？ 入れれば大丈夫なはず！"
			}
		],
		lieIndex: 2,
		evidence: [
			{
				id: "temp",
				spot: "温度計を見る",
				name: "冷蔵庫の温度計",
				text: "庫内が温かい。要冷蔵のものが弱る温度になっているよ。",
				reaction: "冷蔵庫が温まってたんだね。詰め込みすぎと開けっぱなしで、冷えなくなってたんだ。"
			},
			{
				id: "packed",
				spot: "食材の山を見る",
				name: "詰め込まれた食材",
				text: "食材がぎゅうぎゅうで、冷たい空気の通り道がふさがれているよ。",
				reaction: "詰め込みは気になるけど、冷えていない証拠そのものがほしいね。"
			},
			{
				id: "dex",
				spot: "ずかんのメモを見る",
				name: "ずかんのメモ",
				text: "たんぱく質は、肉・魚・卵・大豆に多い。体をつくる材料になるよ。",
				reaction: "たんぱく質の話は本当だけど、冷蔵庫のうわさとは関係ないね。"
			}
		],
		correctId: "temp",
		hint: "冷えているかどうかは、数字で見られるものがあるはずだよ。",
		rewrite: "奥のほう、ずっと開けてなかったな…。最後に奥も見てみよう。"
	},
	{
		title: "第3幕 冷蔵庫の奥の忘れもの",
		lead: "冷蔵庫の奥を調べよう。",
		testimonies: [
			{
				who: "おばあちゃん",
				text: "奥に、開けたまま忘れられた食材があったよ。",
				detail: "開けたあとは、表示の日付より早めに食べるのが基本だよ。"
			},
			{
				who: "八百屋さん",
				text: "忘れられた食材は、食べられずに捨てることになって、もったいないね。",
				detail: "買いすぎない、忘れない、整理する。それが一番だよ。"
			},
			{
				who: "うわさ好きの村人",
				text: "開けたあとも、期限表示の日まで平気だよ！ 奥に置いておけば大丈夫！",
				detail: "表示の日付さえ切れてなければ、平気なはずでしょ？"
			}
		],
		lieIndex: 2,
		evidence: [
			{
				id: "opened",
				spot: "開封済みの食材を見る",
				name: "開封後の保存メモ",
				text: "開封後は期限表示にかかわらず、早めに食べよう、と書いてあるよ。",
				reaction: "開けたあとは早めに食べるのが基本だったんだね。奥で忘れる前に、整理しなきゃ。"
			},
			{
				id: "forgotten",
				spot: "奥の忘れものを見る",
				name: "奥の忘れもの",
				text: "奥で忘れられていた食材。傷んでいて、もう食べられないよ。",
				reaction: "忘れものは見つけたけど、保存の決まりそのものが書かれたものがほしいね。"
			},
			{
				id: "fridge",
				spot: "冷蔵庫を見る",
				name: "冷蔵庫のメモ",
				text: "冷蔵庫の中でも菌はゆっくり増える。入れたものは早めに食べよう。",
				reaction: "冷蔵庫の話は本当だけど、開けたあとの決まりとは少し違うね。"
			}
		],
		correctId: "opened",
		hint: "開けた食材のパッケージに、保存の注意書きがあるはずだよ。",
		rewrite: ""
	}
];
let nutritionTrialOverlayEl = null;
let nutritionTrialFieldCleanup = null;
let nutritionTrialCourtCleanup = null;
function closeNutritionTrialEvent(finished) {
	const wasOpen = !!nutritionTrialOverlayEl;
	if (nutritionTrialCourtCleanup) {
		nutritionTrialCourtCleanup();
		nutritionTrialCourtCleanup = null;
	}
	if (nutritionTrialFieldCleanup) {
		nutritionTrialFieldCleanup();
		nutritionTrialFieldCleanup = null;
	}
	if (nutritionTrialOverlayEl) {
		nutritionTrialOverlayEl.remove();
		nutritionTrialOverlayEl = null;
	}
	// 2026/12/26修正(周EP): 出発時はステージ選択が島画面(island-overlay)を
	// display:none にしてから106を開くため、終了時に戻さないと島UIが消えた
	// 暗い画面に残っていた(やめる/解決/掃除/セーブ置き換えの全経路)。
	// 島が開いていて、タイトル・ステージ選択が手前に無いときだけ戻す。
	if (wasOpen && typeof islandOverlayOpen !== "undefined" && islandOverlayOpen && !(typeof titleScreenOpen !== "undefined" && titleScreenOpen) && typeof document !== "undefined") {
		const stageSelectEl = document.getElementById("stage-select-screen");
		if (!stageSelectEl || stageSelectEl.style.display !== "block") {
			const islandEl = document.getElementById("island-overlay");
			if (islandEl) islandEl.style.display = "flex";
		}
	}
	// 獲得台帳は報酬画面で見せ終わっているので閉じる。途中でやめたら捨てる。
	if (finished && typeof window.finishStageRunLedger === "function") {
		window.finishStageRunLedger();
	} else if (!finished && typeof window.discardStageRunLedger === "function") {
		window.discardStageRunLedger();
	}
}
/**
* 2026/12/26追加(周DO): セーブ置き換え(競合控え復元・ファイル読み込み・
* はじめから・つづきから)で、証拠探索・突きつけ・法廷会話を畳む。
* 共通入口(resetTransientStateForSaveReplacement)に無かったため、
* 置き換え前の証拠所持・幕・判定のまま置き換え後の冒険で正解を
* 突きつけると、未解放の冒険へ報酬・クリア記録(解放保護)が付いていた。
* 解決後(報酬付与済み)でも、報酬は置き換え前の冒険へ保存済みのため
* 獲得台帳は見せずに捨てる。開いていないときは何もしない
* (他の入場の獲得台帳を捨てないため)。
*/
function resetNutritionTrialForSaveRestore() {
	if (!nutritionTrialOverlayEl) return;
	closeNutritionTrialEvent(false);
}
window.resetNutritionTrialForSaveRestore = resetNutritionTrialForSaveRestore;
/**
* 2026/12/27追加(周EV): イベント106(証言・証拠探索・突きつけ・解決)が
* 表示中か。島の遅延会話ウォッチャー(店紹介・桜餅歓迎・竿案内・
* ログインボーナス7日目紹介・メニュー解放案内・全図鑑お祝い)が
* 106の上へ割り込んで既読・付与まで進まないよう、待ち直しの判定に使う。
*/
function isNutritionTrialEventOpen() {
	return !!nutritionTrialOverlayEl;
}
window.isNutritionTrialEventOpen = isNutritionTrialEventOpen;
/** イベント106を開く。出発処理(island-stage.ts)から、胃袋の消費後に呼ばれる。 */
function openNutritionTrialEvent() {
	if (nutritionTrialOverlayEl) return;
	const collected = new Set();
	let rewardMessages = [];
	let rewarded = false;
	// 初回だけ3幕の本編、2回目以降は短い形(既存のクリア回数記録で判定)
	const storyMode = (eventGardenProgress.nutritionTrialClears || 0) === 0;
	// 2回目以降はクリア回数でうそと正解の証拠を回す(毎日同じ答えの暗記作業にしない)
	const shortVariants = [
		{
			lieText: "賞味期限を過ぎた食べ物は、食べたらすぐ食中毒になるんだって！",
			correctId: "label",
			correctReaction: "賞味期限は目安で、過ぎたらすぐ食中毒になるわけじゃないんだね。気をつけるのは消費期限だったんだ。"
		},
		{
			lieText: "冷蔵庫に入れておけば、菌はまったく増えないんだって！",
			correctId: "fridge",
			correctReaction: "冷蔵庫の中でも菌はゆっくり増えるんだね。入れたものは早めに食べなきゃ。"
		},
		{
			lieText: "たんぱく質は、野菜にしか入っていないんだって！",
			correctId: "dex",
			correctReaction: "肉・魚・卵・大豆にもたんぱく質が多いんだね。体をつくる材料だったんだ。"
		},
		{
			lieText: "ビタミンは水に溶けないから、ゆでても流れ出ないんだって！",
			correctId: "trivia",
			correctReaction: "ビタミンCみたいに水に溶けやすいものもあるんだね。ゆですぎには気をつけよう。"
		}
	];
	const variant = shortVariants[(eventGardenProgress.nutritionTrialClears || 0) % shortVariants.length];
	const baseTestimonies = NUTRITION_TRIAL_TESTIMONIES.map((t, i) => ({
		who: t.who,
		text: i === NUTRITION_TRIAL_LIE_INDEX ? variant.lieText : t.text,
		detail: ""
	}));
	const rotateBy = (eventGardenProgress.nutritionTrialClears || 0) % baseTestimonies.length;
	const rotatedTestimonies = baseTestimonies.slice(rotateBy).concat(baseTestimonies.slice(0, rotateBy));
	const shortAct = {
		title: "証拠で解く栄養村",
		lead: "村人の証言に、栄養のうそが1つ混ざっているよ。村を調べて証拠を集めよう。",
		testimonies: rotatedTestimonies,
		lieIndex: rotatedTestimonies.findIndex((t) => t.text === variant.lieText),
		evidence: NUTRITION_TRIAL_EVIDENCE.map((e) => ({
			...e,
			reaction: e.id === variant.correctId ? variant.correctReaction : "その話は本当だけど、うわさのうそとは合わないね。"
		})),
		correctId: variant.correctId,
		hint: "",
		rewrite: ""
	};
	const acts = storyMode ? NUTRITION_TRIAL_ACTS : [shortAct];
	let actIndex = 0;
	let wrongCount = 0;
	const fieldPos = {
		x: 50,
		y: 88
	};
	// 2026/12/26修正(周BV): 証拠を調べる/見直すたびに探索の3Dを作り直すため、
	// 向きが正面(カメラ向き)へ戻っていた。位置と同じく向きも保持する。
	const fieldYaw = { value: 0 };
	const act = () => acts[Math.min(actIndex, acts.length - 1)];
	const overlay = document.createElement("div");
	overlay.id = "nutrition-trial-overlay";
	overlay.className = "nutrition-trial-overlay";
	document.body.appendChild(overlay);
	nutritionTrialOverlayEl = overlay;
	const sfx = (name) => {
		try {
			const fn = typeof SFX !== "undefined" ? SFX[name] : null;
			if (typeof fn === "function") fn.call(SFX);
		} catch (e) {}
	};
	const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
	const render = (title, bodyHtml, footHtml) => {
		// 2026/12/26修正(周BV): innerHTML の作り直しで焦点のあったボタンが
		// 消え、焦点が body へ落ちていた。次の Tab は先頭の
		// 「やめて島にもどる」から始まるため、決定キーの誤操作で
		// 胃袋を消費したまま中断しかねなかった。直前の操作を控えて戻す。
		const prevActive = document.activeElement;
		const prevFocusAction = prevActive && overlay.contains(document.activeElement) ? prevActive.dataset?.ntAction || "" : "";
		const prevFocusId = prevFocusAction ? prevActive?.dataset?.ntId || "" : "";
		if (nutritionTrialFieldCleanup) {
			nutritionTrialFieldCleanup();
			nutritionTrialFieldCleanup = null;
		}
		overlay.innerHTML = `
      <div class="nutrition-trial-box${bodyHtml.includes("nt-court-3d") ? " nt-fullscreen" : ""}" role="dialog" aria-label="証拠で解く栄養村">
        <div class="nutrition-trial-head">
          <span class="nutrition-trial-title">🔎 ${esc(title)}</span>
          <button type="button" class="nutrition-trial-quit" data-nt-action="quit">やめて島にもどる</button>
        </div>
        <div class="nutrition-trial-body">${bodyHtml}</div>
        <div class="nutrition-trial-foot">${footHtml}</div>
      </div>`;
		overlay.querySelectorAll("[data-nt-action]").forEach((btn) => {
			btn.addEventListener("click", () => onAction(btn.dataset.ntAction || "", btn.dataset.ntId || ""));
		});
		const courtCanvas = overlay.querySelector(".nt-court-3d");
		if (courtCanvas) setupCourt3d(courtCanvas);
		else if (nutritionTrialCourtCleanup) {
			nutritionTrialCourtCleanup();
			nutritionTrialCourtCleanup = null;
		}
		// 周BV: 同じ操作が残る画面(証言の詳細・誤答・証拠の見直し)では
		// そのボタンへ、無い画面では主ボタン/最初の証拠選択肢へ焦点を移す。
		// 探索画面は主ボタンが無いため焦点は動かさず、E/Enter の
		// プロンプト実行と十字ボタンに任せる。
		const sameAction = prevFocusAction && prevFocusAction !== "quit" ? overlay.querySelector(`[data-nt-action="${prevFocusAction}"][data-nt-id="${prevFocusId}"]`) : null;
		const focusTarget = sameAction || overlay.querySelector(".nutrition-trial-foot .nutrition-trial-main-btn") || overlay.querySelector(".nutrition-trial-choice");
		if (focusTarget) focusTarget.focus({ preventScroll: true });
	};
	// 2026/12/20 追加(ユーザー要望): 突きつけ場面をボス会話と同じ三人称視点の3Dにする。
	// 主人公と村人が集会所で向かい合い、話者でカメラが切り替わる
	// (村人が話すときは主人公の真後ろ、主人公が話すときは村人の少し上後方)。
	// 背景は集会所の内装そのもの。エフェクトの舞台セットは付けない。
	const setupCourt3d = (canvas) => {
		if (nutritionTrialCourtCleanup) {
			nutritionTrialCourtCleanup();
			nutritionTrialCourtCleanup = null;
		}
		const T = window.THREE || (typeof THREE !== "undefined" ? THREE : null);
		if (!T) return;
		const active = canvas.dataset.ntCourtActive || "you";
		const renderer = new T.WebGLRenderer({
			canvas,
			antialias: true
		});
		const scene = new T.Scene();
		scene.background = new T.Color(4863312);
		const camera = new T.PerspectiveCamera(42, 2.2, .1, 60);
		scene.add(new T.AmbientLight(0xfff2dd, .85));
		const sun = new T.DirectionalLight(0xffe8c0, .9);
		sun.position.set(3, 6, 4);
		scene.add(sun);
		const mat = (color) => new T.MeshLambertMaterial({ color });
		// 集会所の内装: 木の床・奥の壁・窓・横断幕
		const floor = new T.Mesh(new T.BoxGeometry(16, .2, 12), mat(9067060));
		floor.position.y = -.1;
		scene.add(floor);
		const wall = new T.Mesh(new T.BoxGeometry(16, 7, .3), mat(7031410));
		wall.position.set(0, 3.5, -3.2);
		scene.add(wall);
		[-4.5, 4.5].forEach((x) => {
			const win = new T.Mesh(new T.BoxGeometry(2.2, 2.6, .1), mat(0xffe9b0));
			win.position.set(x, 3.6, -3);
			scene.add(win);
		});
		const banner = new T.Mesh(new T.BoxGeometry(5.4, .9, .1), mat(2760499));
		banner.position.set(0, 5.6, -3);
		scene.add(banner);
		const table = new T.Mesh(new T.BoxGeometry(3.4, .18, 1.2), mat(0xa06a3c));
		table.position.set(0, .85, 0);
		scene.add(table);
		const person = (bodyColor, hatColor, isCap) => {
			const g = new T.Group();
			const body = new T.Mesh(new T.CylinderGeometry(.42, .62, 1.15, 14), mat(bodyColor));
			body.position.y = .85;
			g.add(body);
			const head = new T.Mesh(new T.SphereGeometry(.42, 20, 16), mat(0xffd6b2));
			head.position.y = 1.85;
			g.add(head);
			const hat = new T.Mesh(isCap ? new T.SphereGeometry(.45, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2) : new T.CylinderGeometry(.34, .66, .28, 16), mat(hatColor));
			hat.position.y = isCap ? 1.92 : 2.18;
			g.add(hat);
			[-.15, .15].forEach((x) => {
				const eye = new T.Mesh(new T.SphereGeometry(.045, 8, 8), mat(2760474));
				eye.position.set(x, 1.88, .4);
				g.add(eye);
			});
			return g;
		};
		// 実キャラ表示(2026/12/20 ユーザー要望): 主人公は選んだ実際の姿、
		// 相手は証言している村人本人のNPCモデル。読み込み失敗時だけ仮の人形。
		const fitHeight = (model, target) => {
			try {
				const box = new T.Box3().setFromObject(model);
				const h = box.max.y - box.min.y;
				if (h > .01) model.scale.multiplyScalar(target / h);
				const box2 = new T.Box3().setFromObject(model);
				model.position.y -= box2.min.y;
			} catch (e) {}
			return model;
		};
		let you = null;
		try {
			if (typeof window.buildHeroModel === "function") {
				you = window.buildHeroModel(window.TRAINER);
			}
		} catch (e) {
			you = null;
		}
		if (!you) you = person(3050646, 3050646, true);
		fitHeight(you, 2.3);
		you.position.x = -1.25;
		you.position.z = 0;
		you.rotation.y = Math.PI / 2;
		you.userData.ntBaseY = you.position.y;
		scene.add(you);
		let villager = null;
		try {
			if (typeof window.buildVillagerNPC === "function") {
				villager = window.buildVillagerNPC({ name: "うわさ好きの村人" });
			}
		} catch (e) {
			villager = null;
		}
		if (!villager) villager = person(0xd6783c, 0xd6783c, false);
		fitHeight(villager, 2.3);
		villager.position.x = 1.25;
		villager.position.z = 0;
		villager.rotation.y = -Math.PI / 2;
		villager.userData.ntBaseY = villager.position.y;
		scene.add(villager);
		// 話者で切り替わる三人称視点(ボス会話と同じ考え方)
		if (active === "villager") {
			camera.position.set(-3.1, 2.3, 4.4);
			camera.lookAt(.7, 1.25, 0);
		} else {
			camera.position.set(3.1, 2.5, 4.4);
			camera.lookAt(-.7, 1.25, 0);
		}
		let raf = 0;
		const started = performance.now();
		const draw = () => {
			const w = canvas.clientWidth || 640;
			const h = canvas.clientHeight || 240;
			if (canvas.width !== w || canvas.height !== h) {
				renderer.setSize(w, h, false);
				camera.aspect = w / h;
				camera.updateProjectionMatrix();
			}
			const t = (performance.now() - started) / 1e3;
			const speaker = active === "villager" ? villager : you;
			speaker.position.y = (speaker.userData.ntBaseY || 0) + Math.abs(Math.sin(t * 5)) * .05;
			renderer.render(scene, camera);
			raf = requestAnimationFrame(draw);
		};
		draw();
		nutritionTrialCourtCleanup = () => {
			cancelAnimationFrame(raf);
			scene.traverse((obj) => {
				if (obj.geometry) obj.geometry.dispose();
				if (obj.material) (Array.isArray(obj.material) ? obj.material : [obj.material]).forEach((m) => m.dispose && m.dispose());
			});
			renderer.dispose();
			// 2026/12/25修正(周Y): 画面のたびに作る使い捨てレンダラーは
			// dispose だけではWebGLコンテキストが返らず、幕を進めるうちに
			// 上限へ達して島の3Dまで表示不能になっていた(E2Eで再現)。
			// canvasごと捨てるため forceContextLoss で明示的に返す。
			try {
				if (typeof renderer.forceContextLoss === "function") renderer.forceContextLoss();
			} catch (e) {}
		};
	};
	const puddingHtml = `
    <div class="nt-pudding" aria-hidden="true">
      <div class="nt-pudding-caramel"></div>
      <div class="nt-pudding-face"><span></span><span></span></div>
      <div class="nt-pudding-mouth"></div>
    </div>`;
	const showIntro = () => {
		render("証拠で解く栄養村", `
      <div class="nt-intro">
        ${puddingHtml}
        <p class="nutrition-trial-lead">プリンが冷蔵庫の前で倒れていたよ。証言を聞いて、村を歩いて証拠を集めよう。</p>
      </div>`, `<button type="button" class="nutrition-trial-main-btn" data-nt-action="to-testimonies">証言を聞く</button>`);
	};
	// 村人の立ち絵(役割ごとに帽子と服の色を変える自作SVG)
	const villagerPortrait = (who) => {
		const colors = {
			"八百屋さん": ["rgb(90,160,80)", "rgb(70,130,60)"],
			"漁師さん": ["rgb(70,120,190)", "rgb(50,90,150)"],
			"おばあちゃん": ["rgb(170,120,190)", "rgb(140,95,165)"],
			"うわさ好きの村人": ["rgb(214,120,60)", "rgb(190,100,46)"]
		};
		const [body, hat] = colors[who] || ["rgb(150,130,110)", "rgb(120,100,80)"];
		return `<svg class="nt-portrait" viewBox="0 0 120 140" aria-hidden="true">
      <path d="M25 140 L38 82 Q60 70 82 82 L95 140 Z" fill="${body}"/>
      <circle cx="60" cy="52" r="30" fill="rgb(255,214,178)"/>
      <path d="M28 44 Q60 12 92 44 L96 52 Q60 40 24 52 Z" fill="${hat}"/>
      <circle cx="49" cy="54" r="3.4" fill="rgb(42,31,26)"/>
      <circle cx="71" cy="54" r="3.4" fill="rgb(42,31,26)"/>
      <path d="M52 68 Q60 73 68 68" stroke="rgb(42,31,26)" stroke-width="3" fill="none" stroke-linecap="round"/>
      <circle cx="40" cy="64" r="5" fill="rgba(240,140,120,.55)"/>
      <circle cx="80" cy="64" r="5" fill="rgba(240,140,120,.55)"/>
    </svg>`;
	};
	let selectedTestimony = 0;
	const showTestimonies = (detailNote = "") => {
		const a = act();
		const speaker = a.testimonies[Math.min(selectedTestimony, a.testimonies.length - 1)];
		const rows = a.testimonies.map((t, i) => `
      <button type="button" class="nutrition-trial-row nt-testimony" data-nt-action="detail" data-nt-id="${i}">
        <span class="nutrition-trial-who">${esc(t.who)}</span>
        <span class="nutrition-trial-text">「${esc(t.text)}」</span>
        ${t.detail ? "<span class=\"nt-detail-mark\">くわしく聞く</span>" : ""}
      </button>`).join("");
		render(a.title, `
      <div class="nt-testimony-stage">
        <div class="nt-testimony-portrait">${villagerPortrait(speaker.who)}<span class="nt-nameplate">${esc(speaker.who)}</span></div>
        <div class="nt-testimony-main">
          <p class="nutrition-trial-lead">${esc(a.lead)}</p>
          ${rows}
          ${detailNote ? `<p class="nutrition-trial-note">${esc(detailNote)}</p>` : ""}
        </div>
      </div>`, `<button type="button" class="nutrition-trial-main-btn" data-nt-action="to-evidence">証拠を集める</button>`);
	};
	// 2026/12/17 追加(ユーザー要望): 証拠品はイラスト付きで、何の証拠か一目で分かるようにする。
	const evidenceIcon = (id) => {
		const common = "class=\"nt-evidence-icon\" viewBox=\"0 0 48 48\" aria-hidden=\"true\" focusable=\"false\"";
		if (id === "label") return `<svg ${common}>
      <rect x="7" y="12" width="34" height="28" rx="4" fill="rgb(250,214,140)" stroke="rgb(120,80,30)" stroke-width="2.5"/>
      <rect x="12" y="18" width="24" height="16" rx="2" fill="rgb(255,252,240)" stroke="rgb(120,80,30)" stroke-width="1.8"/>
      <line x1="16" y1="23" x2="32" y2="23" stroke="rgb(90,70,50)" stroke-width="2.4" stroke-linecap="round"/>
      <line x1="16" y1="28.5" x2="27" y2="28.5" stroke="rgb(90,70,50)" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="34" cy="33" r="7" fill="none" stroke="rgb(205,70,60)" stroke-width="2.6"/>
      <line x1="30.5" y1="33" x2="37.5" y2="33" stroke="rgb(205,70,60)" stroke-width="2.2" stroke-linecap="round"/>
    </svg>`;
		if (id === "fridge") return `<svg ${common}>
      <rect x="13" y="5" width="22" height="38" rx="4" fill="rgb(190,225,240)" stroke="rgb(60,110,140)" stroke-width="2.5"/>
      <line x1="13" y1="19" x2="35" y2="19" stroke="rgb(60,110,140)" stroke-width="2.2"/>
      <line x1="31" y1="10" x2="31" y2="15" stroke="rgb(60,110,140)" stroke-width="2.6" stroke-linecap="round"/>
      <line x1="31" y1="23" x2="31" y2="30" stroke="rgb(60,110,140)" stroke-width="2.6" stroke-linecap="round"/>
      <g stroke="rgb(80,160,210)" stroke-width="2.2" stroke-linecap="round">
        <line x1="21" y1="26" x2="21" y2="36"/><line x1="16.7" y1="28.5" x2="25.3" y2="33.5"/><line x1="25.3" y1="28.5" x2="16.7" y2="33.5"/>
      </g>
    </svg>`;
		if (id === "dex") return `<svg ${common}>
      <path d="M12 8 h22 a4 4 0 0 1 4 4 v28 h-22 a4 4 0 0 1 -4 -4 z" fill="rgb(120,180,110)" stroke="rgb(50,100,55)" stroke-width="2.5"/>
      <line x1="18" y1="8" x2="18" y2="40" stroke="rgb(50,100,55)" stroke-width="2.2"/>
      <ellipse cx="28" cy="22" rx="6" ry="7.5" fill="rgb(255,252,240)" stroke="rgb(120,90,40)" stroke-width="1.8"/>
      <circle cx="28" cy="24" r="3" fill="rgb(250,180,60)"/>
      <line x1="23" y1="34" x2="33" y2="34" stroke="rgb(255,252,240)" stroke-width="2.4" stroke-linecap="round"/>
    </svg>`;
		if (id === "temp") return `<svg ${common}>
      <rect x="20" y="5" width="8" height="30" rx="4" fill="rgb(255,252,240)" stroke="rgb(90,90,110)" stroke-width="2.4"/>
      <rect x="22.4" y="14" width="3.2" height="21" rx="1.6" fill="rgb(225,80,60)"/>
      <circle cx="24" cy="39" r="6.5" fill="rgb(225,80,60)" stroke="rgb(160,50,40)" stroke-width="2.2"/>
      <line x1="31" y1="12" x2="36" y2="12" stroke="rgb(90,90,110)" stroke-width="2.2" stroke-linecap="round"/>
      <line x1="31" y1="19" x2="36" y2="19" stroke="rgb(90,90,110)" stroke-width="2.2" stroke-linecap="round"/>
    </svg>`;
		if (id === "packed") return `<svg ${common}>
      <rect x="6" y="26" width="20" height="16" rx="2" fill="rgb(250,214,140)" stroke="rgb(120,80,30)" stroke-width="2.4"/>
      <rect x="22" y="18" width="20" height="16" rx="2" fill="rgb(190,225,240)" stroke="rgb(60,110,140)" stroke-width="2.4"/>
      <rect x="13" y="8" width="20" height="15" rx="2" fill="rgb(200,235,190)" stroke="rgb(70,130,70)" stroke-width="2.4"/>
    </svg>`;
		if (id === "opened") return `<svg ${common}>
      <path d="M12 16 L36 16 L33 42 L15 42 Z" fill="rgb(250,220,170)" stroke="rgb(140,95,40)" stroke-width="2.4"/>
      <path d="M12 16 L6 7 L20 10 L24 16" fill="rgb(255,240,200)" stroke="rgb(140,95,40)" stroke-width="2.2"/>
      <path d="M36 16 L42 8 L29 10 L24 16" fill="rgb(255,240,200)" stroke="rgb(140,95,40)" stroke-width="2.2"/>
      <line x1="18" y1="26" x2="30" y2="26" stroke="rgb(140,95,40)" stroke-width="2.4" stroke-linecap="round"/>
      <line x1="19" y1="32" x2="29" y2="32" stroke="rgb(140,95,40)" stroke-width="2.4" stroke-linecap="round"/>
    </svg>`;
		if (id === "forgotten") return `<svg ${common}>
      <rect x="9" y="18" width="30" height="22" rx="3" fill="rgb(170,160,150)" stroke="rgb(95,85,75)" stroke-width="2.4"/>
      <line x1="9" y1="26" x2="39" y2="26" stroke="rgb(95,85,75)" stroke-width="2.2"/>
      <path d="M8 8 Q24 20 40 8 M14 6 Q24 22 34 6" fill="none" stroke="rgb(150,150,160)" stroke-width="1.8"/>
      <circle cx="24" cy="33" r="3.4" fill="rgb(120,110,100)"/>
    </svg>`;
		return `<svg ${common}>
      <rect x="9" y="7" width="30" height="34" rx="4" fill="rgb(255,240,200)" stroke="rgb(170,120,40)" stroke-width="2.5"/>
      <circle cx="24" cy="21" r="8" fill="rgb(250,160,60)" stroke="rgb(200,110,30)" stroke-width="2"/>
      <path d="M24 13 v16 M17 17 l14 8 M31 17 l-14 8" stroke="rgb(255,240,200)" stroke-width="2"/>
      <line x1="16" y1="34" x2="32" y2="34" stroke="rgb(140,100,50)" stroke-width="2.4" stroke-linecap="round"/>
    </svg>`;
	};
	// 2026/12/17 追加(ユーザー要望): 証拠集めは村のフィールドを実際に歩いて集める。
	// 移動は WASD/矢印キー、画面の十字ボタン、行きたい場所をタップ、の3通り。
	// 証拠の場所に近づくと「調べる」が出て、全部集めたら集会所へ戻って議論する。
	const FIELD_SPOTS = [
		{
			x: 16,
			y: 34
		},
		{
			x: 84,
			y: 34
		},
		{
			x: 16,
			y: 76
		},
		{
			x: 84,
			y: 76
		}
	];
	// 証拠集めの3D探索(2026/12/21 ユーザー指摘): 村を3Dで歩いて集める。
	// 位置は従来の%座標をそのまま世界座標へ写し、判定・流れは変えない。
	const setupField3d = (canvas, evidence, got, yawRef) => {
		const T = window.THREE || (typeof THREE !== "undefined" ? THREE : null);
		if (!T) return null;
		const renderer = new T.WebGLRenderer({
			canvas,
			antialias: true
		});
		const scene = new T.Scene();
		scene.background = new T.Color(8894680);
		const camera = new T.PerspectiveCamera(50, 1.8, .1, 80);
		scene.add(new T.AmbientLight(0xffffff, .9));
		const sun = new T.DirectionalLight(0xffe8c0, .8);
		sun.position.set(6, 10, 4);
		scene.add(sun);
		const mat = (color) => new T.MeshLambertMaterial({ color });
		const wx = (x) => (x - 50) / 5;
		const wz = (y) => (y - 55) / 5;
		const ground = new T.Mesh(new T.BoxGeometry(22, .2, 18), mat(7319130));
		ground.position.y = -.1;
		scene.add(ground);
		const house = (x, y, w, d, color, roof) => {
			const g = new T.Group();
			const body = new T.Mesh(new T.BoxGeometry(w, 2.2, d), mat(color));
			body.position.y = 1.1;
			g.add(body);
			const top = new T.Mesh(new T.ConeGeometry(Math.max(w, d) * .72, 1.4, 4), mat(roof));
			top.position.y = 2.9;
			top.rotation.y = Math.PI / 4;
			g.add(top);
			g.position.set(wx(x), 0, wz(y));
			scene.add(g);
		};
		house(50, 12, 5, 3.4, 0xf2e2c4, 0xb8543c);
		house(36, 48, 3, 2.6, 0xf7ead0, 8035919);
		house(64, 48, 3, 2.6, 0xf7ead0, 5208734);
		[
			[18, 22],
			[82, 22],
			[50, 78]
		].forEach(([x, y]) => {
			const trunk = new T.Mesh(new T.CylinderGeometry(.16, .2, 1.1, 8), mat(8016432));
			trunk.position.set(wx(x), .55, wz(y));
			scene.add(trunk);
			const leaf = new T.Mesh(new T.SphereGeometry(.95, 14, 12), mat(4165199));
			leaf.position.set(wx(x), 1.9, wz(y));
			scene.add(leaf);
		});
		const markers = [];
		evidence.forEach((ev, i) => {
			if (got.has(ev.id)) return;
			const sp = FIELD_SPOTS[i % FIELD_SPOTS.length];
			const marker = new T.Mesh(new T.OctahedronGeometry(.42), new T.MeshLambertMaterial({
				color: 0xffc93c,
				emissive: 9067008
			}));
			marker.position.set(wx(sp.x), 1.15, wz(sp.y));
			scene.add(marker);
			markers.push(marker);
		});
		let player = null;
		try {
			if (typeof window.buildHeroModel === "function") {
				player = window.buildHeroModel(window.TRAINER);
			}
		} catch (e) {
			player = null;
		}
		if (!player) {
			player = new T.Group();
			const body = new T.Mesh(new T.CylinderGeometry(.34, .5, 1, 12), mat(3050646));
			body.position.y = .7;
			player.add(body);
			const head = new T.Mesh(new T.SphereGeometry(.36, 16, 12), mat(0xffd6b2));
			head.position.y = 1.55;
			player.add(head);
		}
		try {
			const box = new T.Box3().setFromObject(player);
			const h = box.max.y - box.min.y;
			if (h > .01) player.scale.multiplyScalar(1.9 / h);
			const box2 = new T.Box3().setFromObject(player);
			player.position.y -= box2.min.y;
		} catch (e) {}
		const baseY = player.position.y;
		player.rotation.y = yawRef.value;
		scene.add(player);
		return {
			draw: (x, y, walking, dirX = 0, dirY = 0) => {
				const w = canvas.clientWidth || 640;
				const h = canvas.clientHeight || 320;
				if (canvas.width !== w || canvas.height !== h) {
					renderer.setSize(w, h, false);
					camera.aspect = w / h;
					camera.updateProjectionMatrix();
				}
				player.position.x = wx(x);
				player.position.z = wz(y);
				player.position.y = baseY + (walking ? Math.abs(Math.sin(performance.now() / 110)) * .09 : 0);
				// 周S: 以前は左右移動でしか向きが変わらず、上下に歩いても横向きの
				// まま滑っていた。進行方向へなめらかに向き、止まったらその向きで待機する。
				if (walking && (dirX || dirY)) {
					const targetYaw = Math.atan2(dirX, dirY);
					let yawDiff = targetYaw - player.rotation.y;
					yawDiff = Math.atan2(Math.sin(yawDiff), Math.cos(yawDiff));
					player.rotation.y += yawDiff * .35;
					yawRef.value = player.rotation.y;
				}
				markers.forEach((m, i) => {
					m.rotation.y += .05;
					m.position.y = 1.15 + Math.sin(performance.now() / 320 + i) * .14;
				});
				camera.position.set(wx(x), 7.5, wz(y) + 8.5);
				camera.lookAt(wx(x), .8, wz(y) - 1.5);
				renderer.render(scene, camera);
			},
			dispose: () => {
				scene.traverse((obj) => {
					if (obj.geometry) obj.geometry.dispose();
					if (obj.material) (Array.isArray(obj.material) ? obj.material : [obj.material]).forEach((m) => m.dispose && m.dispose());
				});
				renderer.dispose();
				// 2026/12/25修正(周Y): 探索画面へ戻るたびに作り直すため、
				// 突きつけ画面と同じくコンテキストを明示的に返す。
				try {
					if (typeof renderer.forceContextLoss === "function") renderer.forceContextLoss();
				} catch (e) {}
			}
		};
	};
	const showEvidence = (note = "") => {
		const a = act();
		// 2026/12/25整理(周Y): 3D探索化で証拠の場所は3Dマーカーが担うため、
		// 旧2Dの場所表示(spotsHtml)は描画されずに残っていた分を外した。
		const hudHtml = a.evidence.map((ev) => collected.has(ev.id) ? `<button type="button" class="nt-field-hud-item got" data-nt-action="review" data-nt-id="${ev.id}" aria-label="${esc(ev.name)}を見直す">${evidenceIcon(ev.id)}</button>` : `<span class="nt-field-hud-item">${evidenceIcon(ev.id)}</span>`).join("");
		render(storyMode ? `${a.title} 証拠集め` : "証拠を集める", `
      <p class="nutrition-trial-lead">村を歩いて証拠を集めよう。近づくと調べられるよ。（${collected.size}/${a.evidence.length}）</p>
      <div class="nt-field nt-field-3d" data-nt-field>
        <canvas class="nt-field-canvas" data-nt-field-canvas aria-label="村を歩いて証拠を集める3D探索"></canvas>
        <div class="nt-field-player" data-nt-player hidden></div>
        <div class="nt-field-dpad">
          <button type="button" data-nt-dir="up" aria-label="上へ">▲</button>
          <button type="button" data-nt-dir="left" aria-label="左へ">◀</button>
          <button type="button" data-nt-dir="down" aria-label="下へ">▼</button>
          <button type="button" data-nt-dir="right" aria-label="右へ">▶</button>
        </div>
      </div>
      <div class="nt-field-bar">
        <span class="nt-field-hud">${hudHtml}</span>
        <span class="nt-field-note">${esc(note || "証拠の場所へ歩いて行こう")}</span>
        <span class="nt-field-prompt" data-nt-prompt></span>
      </div>`, `<span class="nt-field-help">移動: WASD / 矢印キー / 十字ボタン / タップ　調べる: 近づいてボタン / E・Enterキー</span>`);
		const fieldEl = overlay.querySelector("[data-nt-field]");
		const playerEl = overlay.querySelector("[data-nt-player]");
		const promptEl = overlay.querySelector("[data-nt-prompt]");
		if (!fieldEl || !playerEl || !promptEl) return;
		const fieldCanvas = overlay.querySelector("[data-nt-field-canvas]");
		const field3d = fieldCanvas ? setupField3d(fieldCanvas, a.evidence, collected, fieldYaw) : null;
		const pos = fieldPos;
		let target = null;
		const keys = new Set();
		let raf = 0;
		let last = performance.now();
		let promptKey = "";
		const solids = [
			{
				x1: 38,
				y1: 4,
				x2: 62,
				y2: 20
			},
			{
				x1: 30,
				y1: 40,
				x2: 42,
				y2: 56
			},
			{
				x1: 58,
				y1: 40,
				x2: 70,
				y2: 56
			}
		];
		const blocked = (x, y) => x < 5 || x > 95 || y < 10 || y > 94 || solids.some((r) => x > r.x1 && x < r.x2 && y > r.y1 && y < r.y2);
		const nearestSpot = () => {
			let best = null;
			a.evidence.forEach((ev, i) => {
				if (collected.has(ev.id)) return;
				const sp = FIELD_SPOTS[i % FIELD_SPOTS.length];
				const dist = Math.hypot(pos.x - sp.x, (pos.y - sp.y) * 1.6);
				if (!best || dist < best.dist) best = {
					id: ev.id,
					dist
				};
			});
			return best;
		};
		const updatePrompt = () => {
			const near = nearestSpot();
			const all = collected.size >= a.evidence.length;
			const hallDist = Math.hypot(pos.x - 50, (pos.y - 24) * 1.6);
			let key = "";
			let html = "";
			if (near && near.dist < 15) {
				key = `collect:${near.id}`;
				const ev = a.evidence.find((e) => e.id === near.id);
				html = `<button type="button" class="nutrition-trial-main-btn nt-field-action" data-nt-action="collect" data-nt-id="${near.id}">${esc(ev ? ev.spot : "調べる")}</button>`;
			} else if (all && hallDist < 17) {
				key = "confront";
				html = `<button type="button" class="nutrition-trial-main-btn nt-field-action" data-nt-action="to-confront">議論の場へ戻る</button>`;
			} else if (all) {
				key = "go-hall";
				html = `<span class="nt-field-guide">集会所へ戻ろう</span>`;
			}
			if (key !== promptKey) {
				promptKey = key;
				promptEl.innerHTML = html;
				promptEl.querySelectorAll("[data-nt-action]").forEach((btn) => {
					btn.addEventListener("click", () => onAction(btn.dataset.ntAction || "", btn.dataset.ntId || ""));
				});
				fieldEl.classList.toggle("hall-ready", all);
			}
		};
		const step = (now) => {
			const dt = Math.min(.1, (now - last) / 1e3);
			last = now;
			// 2026/12/26修正(周DO): 探索は自前のrAFとキー集合を持つため、
			// 縦持ちゲート中もメインループの停止・全体キー消去が届かず、
			// 押しっぱなしキー・タップ行き先・十字ボタンの残りで歩き続けて
			// いた。blur/非表示(周BR)と同じく入力を落として待機へ戻し、
			// 横に戻したときは同じ場所・同じ向きから再開する。
			const portraitBlocked = typeof window.isPortraitOrientationBlocked === "function" ? !!window.isPortraitOrientationBlocked() : !!window.portraitOrientationBlocked || document.body.classList.contains("portrait-orientation-blocked");
			// 2026/12/26修正(周EP): 島側の遅延会話が探索の上に割り込むと、
			// 会話送りのEnterで証拠プロンプトまで実行され、押しっぱなしキーで
			// 歩き続けていた。会話中も縦持ちと同じく入力を落として待機へ戻す。
			const dialogueBlocked = typeof dialogueOpen !== "undefined" && !!dialogueOpen;
			if (portraitBlocked || dialogueBlocked) {
				keys.clear();
				target = null;
				playerEl.classList.remove("walking");
				playerEl.style.left = `${pos.x}%`;
				playerEl.style.top = `${pos.y}%`;
				if (field3d) field3d.draw(pos.x, pos.y, false);
				updatePrompt();
				raf = requestAnimationFrame(step);
				return;
			}
			let vx = 0;
			let vy = 0;
			if (keys.has("left")) vx -= 1;
			if (keys.has("right")) vx += 1;
			if (keys.has("up")) vy -= 1;
			if (keys.has("down")) vy += 1;
			if ((vx || vy) && target) target = null;
			if (!vx && !vy && target) {
				const dx = target.x - pos.x;
				const dy = target.y - pos.y;
				if (Math.hypot(dx, dy) < 1.2) target = null;
				else {
					vx = dx;
					vy = dy;
				}
			}
			if (vx || vy) {
				const len = Math.hypot(vx, vy) || 1;
				const speed = 56 * dt;
				const prevX = pos.x;
				const prevY = pos.y;
				const nx = pos.x + vx / len * speed;
				const ny = pos.y + vy / len * speed * .72;
				if (!blocked(nx, pos.y)) pos.x = nx;
				if (!blocked(pos.x, ny)) pos.y = ny;
				// 2026/12/26修正(周BV): タップ先が集会所・家の中や画面端だと
				// 壁際で進めないまま歩行ポーズと弾みが残り続けていた。
				// タップ移動で進めなくなったら行き先を捨てて待機へ戻す
				// (キー/十字ボタンの押しっぱなしは従来どおり)。
				if (target && pos.x === prevX && pos.y === prevY) target = null;
				playerEl.classList.add("walking");
			} else {
				playerEl.classList.remove("walking");
			}
			playerEl.style.left = `${pos.x}%`;
			playerEl.style.top = `${pos.y}%`;
			if (field3d) field3d.draw(pos.x, pos.y, !!(vx || vy), vx, vy);
			updatePrompt();
			raf = requestAnimationFrame(step);
		};
		const keyMap = {
			ArrowUp: "up",
			ArrowDown: "down",
			ArrowLeft: "left",
			ArrowRight: "right",
			w: "up",
			s: "down",
			a: "left",
			d: "right",
			W: "up",
			S: "down",
			A: "left",
			D: "right"
		};
		const onKeyDown = (e) => {
			// 周EP: 会話割り込み中は移動・決定とも会話側に任せる
			if (typeof dialogueOpen !== "undefined" && dialogueOpen) return;
			const dir = keyMap[e.key];
			if (dir) {
				keys.add(dir);
				e.preventDefault();
				return;
			}
			if (e.key === "e" || e.key === "E" || e.key === "Enter") {
				// 2026/12/26修正(周BR): E/Enterの押しっぱなし連射で、証拠を調べた
				// 直後の次のプロンプトまで勝手に実行されていた。決定は1回の
				// 押下で1回だけにする(Enterは周AAの連射ガード対象だがEは対象外)。
				if (e.repeat) {
					e.preventDefault();
					return;
				}
				const btn = promptEl.querySelector("[data-nt-action]");
				if (btn) {
					btn.click();
					e.preventDefault();
				}
			}
		};
		const onKeyUp = (e) => {
			const dir = keyMap[e.key];
			if (dir) keys.delete(dir);
		};
		const onBlur = () => {
			keys.clear();
			target = null;
			playerEl.classList.remove("walking");
		};
		// 2026/12/26修正(周BR): 非表示の間にキーを離すと keyup を取りこぼし、
		// 戻ったあとも歩行入力と歩行ポーズが残っていた。blurと同じく落とす。
		const onVisibility = () => {
			if (document.visibilityState === "hidden") onBlur();
		};
		// 2026/12/26修正(周DO): 縦持ちへ回した瞬間にも入力を落とす。
		// ステップ側の判定だけだと、描画が重い端末では次のフレームまで
		// 歩行ポーズが残る。回転の通知で即座に待機へ戻す。
		const portraitMq = typeof window.matchMedia === "function" ? window.matchMedia("(orientation: portrait)") : null;
		const onPortraitChange = (e) => {
			if (e.matches) onBlur();
		};
		if (portraitMq) {
			if (typeof portraitMq.addEventListener === "function") portraitMq.addEventListener("change", onPortraitChange);
			else if (typeof portraitMq.addListener === "function") portraitMq.addListener(onPortraitChange);
		}
		window.addEventListener("keydown", onKeyDown);
		window.addEventListener("keyup", onKeyUp);
		window.addEventListener("blur", onBlur);
		document.addEventListener("visibilitychange", onVisibility);
		fieldEl.addEventListener("pointerdown", (e) => {
			if (e.target.closest("[data-nt-dir]")) return;
			const rect = fieldEl.getBoundingClientRect();
			// 周BV: 歩ける範囲の外をタップしても到着できる行き先にする
			target = {
				x: Math.min(95, Math.max(5, (e.clientX - rect.left) / rect.width * 100)),
				y: Math.min(94, Math.max(10, (e.clientY - rect.top) / rect.height * 100))
			};
		});
		overlay.querySelectorAll("[data-nt-dir]").forEach((btn) => {
			const dir = btn.dataset.ntDir || "";
			const on = (e) => {
				keys.add(dir);
				e.preventDefault();
			};
			const off = () => keys.delete(dir);
			btn.addEventListener("pointerdown", on);
			btn.addEventListener("pointerup", off);
			btn.addEventListener("pointerleave", off);
			btn.addEventListener("pointercancel", off);
		});
		playerEl.style.left = `${pos.x}%`;
		playerEl.style.top = `${pos.y}%`;
		updatePrompt();
		raf = requestAnimationFrame(step);
		nutritionTrialFieldCleanup = () => {
			if (field3d) field3d.dispose();
			cancelAnimationFrame(raf);
			window.removeEventListener("keydown", onKeyDown);
			window.removeEventListener("keyup", onKeyUp);
			window.removeEventListener("blur", onBlur);
			document.removeEventListener("visibilitychange", onVisibility);
			if (portraitMq) {
				if (typeof portraitMq.removeEventListener === "function") portraitMq.removeEventListener("change", onPortraitChange);
				else if (typeof portraitMq.removeListener === "function") portraitMq.removeListener(onPortraitChange);
			}
		};
	};
	// 2026/12/17 追加(ユーザー要望): 突きつけ場面は村の集会所で向かい合って
	// 議論する構図にする。左があなた(手前・後ろ姿寄り)、右がうわさ好きの村人。
	// 吹き出しに話し手の名前を入れ、いま喋っている側を明るくして一目で分かるようにする。
	const courtHtml = (active, youText, villagerText, presentedId = "") => `
    <div class="nt-court">
      <div class="nt-court-banner">栄養の話し合い</div>
      <div class="nt-bubbles">
        <div class="nt-bubble you${active === "you" ? " active" : ""}">
          <span class="nt-bubble-who">あなた</span>
          <span class="nt-bubble-text">「${esc(youText)}」</span>
        </div>
        <div class="nt-bubble villager${active === "villager" ? " active" : ""}">
          <span class="nt-bubble-who">うわさ好きの村人</span>
          <span class="nt-bubble-text">「${esc(villagerText)}」</span>
        </div>
      </div>
      ${presentedId ? `<div class="nt-presented">${evidenceIcon(presentedId)}<span>${esc((acts.flatMap((a) => a.evidence).find((ev) => ev.id === presentedId) || {}).name || "")}</span></div>` : ""}
      <div class="nt-court-3d-wrap">
        <canvas class="nt-court-3d" data-nt-court-active="${active}" aria-label="集会所で向かい合って話す場面"></canvas>
        <span class="nt-nameplate nt-court-name you${active === "you" ? " active" : ""}">あなた</span>
        <span class="nt-nameplate nt-court-name villager${active === "villager" ? " active" : ""}">うわさ好きの村人</span>
      </div>
    </div>`;
	// 証拠を突きつけた瞬間の小さなゆれ。画面のゆれ設定と reduced-motion に連動する。
	const shakeBox = () => {
		const box = overlay.querySelector(".nutrition-trial-box");
		if (!box) return;
		const reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
		const scale = typeof window.getScreenShakeScale === "function" ? Number(window.getScreenShakeScale()) : 1;
		if (reduced || !(scale > 0)) return;
		box.style.setProperty("--nt-shake", `${Math.round(6 * scale)}px`);
		box.classList.remove("nt-shaking");
		void box.offsetWidth;
		box.classList.add("nt-shaking");
	};
	const showConfront = (reaction = "", presentedId = "") => {
		const a = act();
		const lie = a.testimonies[a.lieIndex] || a.testimonies[0];
		const buttons = a.evidence.map((ev) => `
      <button type="button" class="nutrition-trial-choice" data-nt-action="present" data-nt-id="${ev.id}">${evidenceIcon(ev.id)}<span>${esc(ev.name)}を突きつける</span></button>`).join("");
		const villagerText = reaction ? "ほら、その証拠じゃ合わないよ！" : lie.text;
		const youText = reaction ? wrongCount >= 2 && a.hint ? `${reaction} ${a.hint}` : reaction : "まって！ その話、証拠と合わないよ。証拠を見せよう！";
		render("まって！ その話、証拠と合わないよ", `
      ${courtHtml("you", youText, villagerText, presentedId)}
      <p class="nutrition-trial-lead">どの証拠を突きつける？</p>`, `<div class="nutrition-trial-choices">${buttons}</div>`);
	};
	const showActClear = () => {
		const a = act();
		const correct = a.evidence.find((ev) => ev.id === a.correctId);
		render("証言が書き換わった！", `
      ${courtHtml("villager", "なるほど、そういうことだったんだね！", correct ? correct.reaction : "", a.correctId)}
      <p class="nutrition-trial-note">${esc(a.rewrite)}</p>`, `<button type="button" class="nutrition-trial-main-btn" data-nt-action="next-act">次の証言を聞く</button>`);
	};
	const showResolved = () => {
		if (!rewarded) {
			rewarded = true;
			rewardMessages = grantEventChapterRewards("nutritionTrial").messages;
		}
		const a = act();
		const correct = a.evidence.find((ev) => ev.id === a.correctId);
		const youText = storyMode ? "みんなで冷蔵庫を整理しよう。プリン、目を覚まして！" : "本当のことを覚え直せてよかったね！";
		const villagerText = storyMode ? "あつかった…冷蔵庫、すっきりしたね。保存の決まり、覚え直すよ。ありがとう！" : correct ? correct.reaction : "";
		render(storyMode ? "事件解決！ プリンが目を覚ました" : "うそが解けた！", `
      ${courtHtml("villager", youText, villagerText, a.correctId)}
      <div class="nutrition-trial-rewards">${rewardMessages.map((m) => `<div>🎁 ${esc(m)}</div>`).join("")}</div>`, `<button type="button" class="nutrition-trial-main-btn" data-nt-action="finish">島にもどる</button>`);
	};
	const onAction = (action, id) => {
		// 2026/12/17 修正: 解決後(報酬付与済み)にquitを押すと獲得台帳だけ捨てられていた
		if (action === "quit") {
			sfx("cancel");
			closeNutritionTrialEvent(rewarded);
			return;
		}
		if (action === "finish") {
			sfx("cursor");
			closeNutritionTrialEvent(true);
			return;
		}
		if (action === "to-testimonies") {
			sfx("cursor");
			showTestimonies();
			return;
		}
		if (action === "detail") {
			const t = act().testimonies[Number(id)];
			if (t) {
				selectedTestimony = Number(id);
				sfx("cursor");
				showTestimonies(t.detail ? `${t.who}「${t.detail}」` : "");
			}
			return;
		}
		if (action === "next-act") {
			actIndex++;
			selectedTestimony = 0;
			fieldPos.x = 50;
			fieldPos.y = 88;
			fieldYaw.value = 0;
			collected.clear();
			wrongCount = 0;
			sfx("cursor");
			showTestimonies();
			return;
		}
		if (action === "to-evidence") {
			sfx("cursor");
			showEvidence();
			return;
		}
		if (action === "collect") {
			const ev = act().evidence.find((e) => e.id === id);
			if (!ev) return;
			if (!collected.has(id)) {
				collected.add(id);
				sfx("chest");
			}
			render("証拠を見つけた！", `
        <div class="nt-evidence-found">
          <div class="nt-evidence-found-art">${evidenceIcon(ev.id)}</div>
          <div class="nt-evidence-found-main">
            <p class="nt-evidence-found-name">${esc(ev.name)}</p>
            <p class="nt-evidence-found-line">あなた「これが証拠になりそうだ」</p>
            <p class="nutrition-trial-note">${esc(ev.text)}</p>
          </div>
        </div>`, `<button type="button" class="nutrition-trial-main-btn" data-nt-action="to-evidence">つづける（${collected.size}/${act().evidence.length}）</button>`);
			return;
		}
		if (action === "review") {
			const ev = act().evidence.find((e) => e.id === id);
			if (ev && collected.has(id)) {
				sfx("cursor");
				showEvidence(`「${ev.name}」${ev.text}`);
			}
			return;
		}
		if (action === "to-confront") {
			if (collected.size < act().evidence.length) return;
			sfx("cursor");
			showConfront();
			return;
		}
		if (action === "present") {
			const ev = act().evidence.find((e) => e.id === id);
			if (!ev) return;
			if (id === act().correctId) {
				sfx("levelUp");
				if (actIndex < acts.length - 1) showActClear();
				else showResolved();
				shakeBox();
			} else {
				wrongCount++;
				sfx("captureFail");
				showConfront(ev.reaction, ev.id);
				shakeBox();
			}
		}
	};
	if (storyMode) showIntro();
	else showTestimonies();
}
window.openNutritionTrialEvent = openNutritionTrialEvent;
window.closeNutritionTrialEvent = closeNutritionTrialEvent;
