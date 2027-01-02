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
const eventGardenDateFormatter = new Intl.DateTimeFormat("sv-SE", {
	timeZone: "Asia/Tokyo",
	year: "numeric",
	month: "2-digit",
	day: "2-digit"
});
function getEventGardenToday() {
	return eventGardenDateFormatter.format(new Date());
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
	const fmt = (ms) => eventGardenDateFormatter.format(new Date(ms));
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
		105
	].filter((no) => typeof isEventStageUnlocked === "function" && isEventStageUnlocked(no));
	if (unlocked.length === 0) return null;
	const weekday = getEventWeekdayFromDate(today);
	if (weekday === 0) {
		// 2026/12/25 修正(周BD): 104が未解放の間は名前を出さない(未解放要素の漏れ防止)。
		return unlocked.includes(104) ? "🎉 きょうは日曜！ 解放済みのイベントが開いてるよ（星くずステーションも！）" : "🎉 きょうは日曜！ 解放済みのイベントが開いてるよ";
	}
	const openToday = [
		101,
		102,
		103
	].find((no) => unlocked.includes(no) && isEventStageOpenOnWeekday(no, today));
	if (openToday === undefined) return null;
	const info = EVENT_WEEKDAY_DAY_INFO[openToday];
	if (!info) return null;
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
/** 魚渡しの累計(イベント105)を進める。自動1匹渡し(island-scene)と
* 用事メニュー全渡しの両経路から呼ぶ。2026/12/29監査: 経路が分かれて
* 自動渡しでは累計が増えず105が解放不能だったため一本化した。 */
function recordFishGivenToTakeo(count) {
	const before = eventGardenProgress.fishGivenToTakeo || 0;
	eventGardenProgress.fishGivenToTakeo = before + Math.max(0, Math.floor(count) || 0);
	const total = eventGardenProgress.fishGivenToTakeo;
	const wasUnlocked = !!eventGardenProgress.fishGrudgeUnlocked;
	const justUnlocked = !wasUnlocked && total >= FISH_GRUDGE_UNLOCK_FISH;
	if (justUnlocked) {
		eventGardenProgress.fishGrudgeUnlocked = true;
		if (typeof storyFlags !== "undefined") {
			storyFlags.seenEventUnlock105 = true;
			storyFlags.eventUnlockBadgePending = true;
		}
	}
	return {
		total,
		justUnlocked
	};
}
window.recordFishGivenToTakeo = recordFishGivenToTakeo;
function giveFishToTakeo() {
	const consume = window.consumeOneFish;
	let given = 0;
	let affinityBonusTotal = 0;
	if (typeof consume === "function") {
		let consumed;
		while (consumed = consume("gift")) {
			given++;
			affinityBonusTotal += Math.max(0, Number(consumed.affinityBonus) || 0);
		}
	}
	if (typeof window.showDialogue !== "function") return;
	if (given <= 0) {
		window.showDialogue([{
			name: "タケオ",
			text: "さかなは 持ってないみたいだな。釣れたら また来てくれ"
		}]);
		return;
	}
	// 好感度も自動1匹渡しと同じく魚種別bonusで進める(2026/12/29監査で一本化)
	if (typeof takeoAffinity === "number") takeoAffinity += affinityBonusTotal;
	const wasUnlocked = !!eventGardenProgress.fishGrudgeUnlocked;
	const { total, justUnlocked } = recordFishGivenToTakeo(given);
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
	// 2026/12/27修正(周FM): 選択後の実行予約(魚渡し)も初回会話(周EZ)と
	// 同じく世代で判定する。反応行の途中でセーブが置き換わったら、
	// 置き換え後の冒険の魚を渡して累計・105解放を持ち込まない
	// (会話選択肢の畳み周CW/DWとの二重防御)。
	const offeredGeneration = typeof window.getEventStageSaveGeneration === "function" ? window.getEventStageSaveGeneration() : 0;
	// 2026/12/08 変更: 長い説明はやめて、短い一言だけにする (実機の指摘)
	window.showDialogue([{
		name: "タケオ",
		text: "おう、どうした？"
	}, {
		choiceTitle: "タケオへの ようじ",
		choicePrompt: "どうする？",
		choice: [{
			label: "さかなを ぜんぶあげる",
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
		if (typeof window.getEventStageSaveGeneration === "function" && window.getEventStageSaveGeneration() !== offeredGeneration) return;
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
