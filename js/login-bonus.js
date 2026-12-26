const LOGIN_BONUS_REWARDS = [
	{
		icon: "◆",
		label: "ダイヤ",
		detail: "1こ",
		kind: "diamonds",
		amount: 1
	},
	{
		icon: "●",
		label: "コイン",
		detail: "150こ",
		kind: "coins",
		amount: 150
	},
	{
		icon: "◆",
		label: "ダイヤ",
		detail: "2こ",
		kind: "diamonds",
		amount: 2
	},
	{
		icon: "🌸",
		label: "あまい香り",
		detail: "1こ",
		kind: "item",
		itemKey: "sweetScent",
		amount: 1
	},
	{
		icon: "◆",
		label: "ダイヤ",
		detail: "2こ",
		kind: "diamonds",
		amount: 2
	},
	{
		icon: "●",
		label: "コイン",
		detail: "300こ",
		kind: "coins",
		amount: 300
	},
	{
		icon: "★",
		label: "ダイヤ",
		detail: "5こ+薬1こ",
		kind: "diamonds",
		amount: 5,
		bonusItemKey: "potionMax",
		bonusItemLabel: "まんたんぐすり",
		bonusItemAmount: 1
	}
];
let loginBonusLastDate = "";
let loginBonusClaimedDays = 0;
// 2026/12/04 追加(周期制): 完了した周期の数。7日目を受け取った瞬間に+1する。
// 進行中の周期は loginBonusCyclesCompleted + 1 周期目として表示する。
let loginBonusCyclesCompleted = 0;
let loginBonusOpen = false;
// 2026/12/15 修正(モーション点検): 7日目受け取り後の遅延クローズのタイマー。
// 手動で閉じたあとに発火して紹介会話や再クローズが割り込まないよう保持する。
let loginBonusFinaleTimer = null;
// 2026/12/03 追加(小バグ): 「あとで」で閉じた日(JSTの日付)。同じ日の再表示を抑える。
// 受け取った日(loginBonusLastDate)とは別に持つ。セーブにも残す(save.ts)。
let loginBonusDismissedDate = "";
// 2026/12/26修正(周BX): モーダルを開いた日(JST)。日付境界をまたいで閉じたとき、
// 閉じた日を「あとで」の記録にすると翌日の自動表示まで消えてしまうため、
// 「あとで」の記録は開いた日で付ける。
let loginBonusOpenedDate = "";
// 2026/12/27修正(周ER): 表示中モーダルの日付見張りと、この表示で受け取った印。
// 0:00またぎで「今日はうけとり済み」の無効ボタンのまま陳腐化していた(周DX残件)。
// この表示で受け取り済みのときは結果表示・7日目タイマーを壊さないよう張り替えない。
let loginBonusDateWatchId = null;
let loginBonusClaimedThisOpen = false;
function getLoginBonusDate() {
	return new Intl.DateTimeFormat("sv-SE", {
		timeZone: "Asia/Tokyo",
		year: "numeric",
		month: "2-digit",
		day: "2-digit"
	}).format(new Date());
}
// 2026/12/09 追加(監視監査): 端末の時計を前後させて日付を往復させると、
// ログインボーナスを無限に受け取れてしまう問題への対策。受け取り済みの日より
// 前の日付では「今日は受け取り済み」として扱い、時計を戻しても再取得できない。
// 日付文字列(YYYY-MM-DD)は辞書順比較で日付順になる。
function isLoginBonusClaimedForToday() {
	return loginBonusLastDate !== "" && getLoginBonusDate() <= loginBonusLastDate;
}
function renderLoginBonusCards(justClaimedDay) {
	const cards = document.getElementById("login-bonus-cards");
	if (!cards) return;
	const nextDay = Math.min(LOGIN_BONUS_REWARDS.length, loginBonusClaimedDays + 1);
	cards.innerHTML = LOGIN_BONUS_REWARDS.map((reward, index) => {
		const day = index + 1;
		const claimed = day <= loginBonusClaimedDays;
		const today = day === nextDay;
		const finale = day === LOGIN_BONUS_REWARDS.length;
		return `<div class="login-bonus-card${today ? " today" : ""}${claimed ? " claimed" : ""}${finale ? " finale" : ""}${day === justClaimedDay ? " just-claimed" : ""}">
      <div class="login-bonus-day">${claimed ? "すみ" : `DAY ${day}`}</div>
      <div class="login-bonus-icon">${reward.icon}</div>
      <div class="login-bonus-label">${reward.label}</div>
      <div class="login-bonus-detail">${reward.detail}</div>
    </div>`;
	}).join("");
	// 2026/12/04 追加(周期制): 何周期目かと、コンプリートまでの残りを示す。
	const cycleEl = document.getElementById("login-bonus-cycle");
	if (cycleEl) {
		cycleEl.textContent = loginBonusClaimedDays >= LOGIN_BONUS_REWARDS.length ? "1週間コンプリート！ つぎの周期は あしたから" : `${loginBonusCyclesCompleted + 1}周期目 ・ あと ${LOGIN_BONUS_REWARDS.length - loginBonusClaimedDays}日で コンプリート`;
	}
}
function closeLoginBonus() {
	if (loginBonusDateWatchId !== null) {
		if (typeof clearInterval === "function") clearInterval(loginBonusDateWatchId);
		loginBonusDateWatchId = null;
	}
	// 2026/12/15 修正(モーション点検): 手動クローズで7日目の遅延タイマーを止める。
	// 止めないと、閉じて別の画面を開いたあとにタイマーが割り込んでいた。
	if (loginBonusFinaleTimer !== null) {
		loginBonusFinaleTimer.cancel();
		loginBonusFinaleTimer = null;
	}
	// 2026/12/06 追加(タケオのボイス): 閉じたら再生中のボイスも止める
	if (typeof window.stopTakeoVoice === "function") window.stopTakeoVoice();
	const modal = document.getElementById("login-bonus-modal");
	if (modal) modal.style.display = "none";
	loginBonusOpen = false;
	// 2026/12/03 修正(小バグ): 「あとで」で閉じたら、今日はもう出さない。
	// 以前は受け取った日しか記録せず、閉じるたびに島へ戻るたびまた出ていた。
	// 受け取り済みの日は loginBonusLastDate が今日なので、ここで上書きしても害はない。
	// 2026/12/26修正(周BX): 記録するのは閉じた日ではなく開いた日。23:59に開いて
	// 翌日0:01に「あとで」で閉じると、翌日の分まで自動表示が消えていた。
	// 2026/12/27修正(周ER): 「あとで」記録は前進だけ。時計巻き戻しで前日へ
	// 上書きすると往復のたびに自動表示が復活していた(受取判定と同型)。
	const dismissedDay = loginBonusOpenedDate || getLoginBonusDate();
	if (!loginBonusDismissedDate || dismissedDay > loginBonusDismissedDate) {
		loginBonusDismissedDate = dismissedDay;
	}
	loginBonusOpenedDate = "";
	if (typeof saveGame === "function") saveGame(false);
	// 2026/12/06 追加(タイトル作り込み): お知らせキューの次へ進む。
	// メニューから手動で開いた場合はキューと無関係なので、active のときだけ進む。
	finishDailyNotice("login-bonus");
}
/** アイテムを consumables に足す。 */
function grantLoginBonusItem(itemKey, amount) {
	if (typeof consumables === "undefined" || !consumables) return;
	const c = consumables;
	if (typeof c[itemKey] === "number") c[itemKey] += amount;
}
function applyLoginBonusReward(reward) {
	if (reward.kind === "diamonds") diamonds += reward.amount;
	if (reward.kind === "coins") coins += reward.amount;
	if (reward.kind === "item" && reward.itemKey) grantLoginBonusItem(reward.itemKey, reward.amount);
	if (reward.bonusItemKey) grantLoginBonusItem(reward.bonusItemKey, reward.bonusItemAmount || 1);
	if (typeof updateCurrencyUI === "function") updateCurrencyUI();
}
function loginBonusRewardText(reward) {
	let text = `${reward.label}を ${reward.amount}こ`;
	if (reward.bonusItemKey && reward.bonusItemLabel) {
		text += `、${reward.bonusItemLabel}を ${reward.bonusItemAmount || 1}こ`;
	}
	return `${text} もらった！`;
}
function claimLoginBonus() {
	if (!loginBonusOpen || loginBonusClaimedDays >= LOGIN_BONUS_REWARDS.length) return;
	// 2026/12/04 追加(周期制): 受け取りは1日1回まで。自動表示の入口だけでなく
	// ここでも止める(メニューから開いた場合などの二重受け取り防止)。
	if (isLoginBonusClaimedForToday()) return;
	const reward = LOGIN_BONUS_REWARDS[loginBonusClaimedDays];
	if (!reward) return;
	const claimedDay = loginBonusClaimedDays + 1;
	const isFinale = claimedDay === LOGIN_BONUS_REWARDS.length;
	// 2026/12/25修正(周AP): 受取記録を付与より先に残す。付与の途中で保存が
	// 走っても「報酬あり・未受取」の状態が残らず、二重受け取りにならない。
	loginBonusClaimedThisOpen = true;
	loginBonusClaimedDays += 1;
	loginBonusLastDate = getLoginBonusDate();
	if (isFinale) loginBonusCyclesCompleted += 1;
	applyLoginBonusReward(reward);
	// 受け取りの音: 通常日は coin()、7日目は節目らしく victory() を鳴らす
	// (2026/12/04 周期制。元はSE監査で coin() を付けた経緯がある)。
	if (typeof SFX !== "undefined") {
		if (isFinale && typeof SFX.victory === "function") SFX.victory();
		else if (typeof SFX.coin === "function") SFX.coin();
	}
	const completedFirstCycle = isFinale && loginBonusCyclesCompleted === 1;
	const result = document.getElementById("login-bonus-result");
	if (result) {
		result.textContent = loginBonusRewardText(reward) + (isFinale ? " 1週間コンプリート！" : "");
		result.style.display = "block";
	}
	const claimButton = document.getElementById("btn-login-bonus-claim");
	if (claimButton) {
		claimButton.disabled = true;
		claimButton.textContent = "うけとった！";
	}
	// loop49島: 受け取ったカードだけ印を付け、済スタンプの入りを寄せる
	renderLoginBonusCards(claimedDay);
	if (typeof saveGame === "function") saveGame(false);
	// 7日目: 受け取りの表示を少し見せてからモーダルを閉じる。
	// 1周期目の達成時だけ、タケオがイベントステージを紹介する
	// (2026/12/03 追加の紹介フロー。2周期目以降は閉じるだけ)。
	if (isFinale) {
		if (loginBonusFinaleTimer !== null) loginBonusFinaleTimer.cancel();
		// 縦持ち・タブ非表示中は1200msを消費しない(ゲート裏でモーダルが閉じ、
		// 紹介会話まで始まって既読が消費されていた。待ち時間は不変)
		const scheduleFinale = window.scheduleHeldTimeout;
		const finaleFn = () => {
			loginBonusFinaleTimer = null;
			// 発火時にも状態を再確認する(手動クローズ済み・開き直し直後などに割り込まない)
			if (!loginBonusOpen) return;
			closeLoginBonus();
			if (!completedFirstCycle) return;
			// 2026/12/03 修正(C残り1): 1200ms の間に島を離れていたら会話を出さない。
			// 島を出た状態で showDialogueOnce を呼ぶと、探索中に紹介会話が始まってしまう。
			// 出さなかった分は、次に島へ戻ったとき checkLoginBonusDay7Intro() が
			// 同じ紹介を出す (seen フラグは showDialogueOnce が実際に流れたときだけ立つ)。
			if (typeof islandOverlayOpen !== "undefined" && !islandOverlayOpen) return;
			showLoginBonusDay7Intro();
		};
		loginBonusFinaleTimer = typeof scheduleFinale === "function" ? scheduleFinale(finaleFn, 1200) : (() => {
			const id = setTimeout(finaleFn, 1200);
			return { cancel: () => clearTimeout(id) };
		})();
	}
}
/**
* ログインボーナス7日目の紹介会話を一度だけ流す (2026/12/03 追加)。
* showDialogueOnce のフラグ(seenLoginBonusDay7Intro)がセーブにも残るので、
* 受け取り直後に流れたあとは、島へ戻ったときの追いかけ紹介も出ない。
*/
function showLoginBonusDay7Intro() {
	if (typeof showDialogueOnce === "function" && typeof STORY !== "undefined" && STORY.loginBonusDay7Intro) {
		// 2026/12/11 修正: タケオが島を離れた後に7日目紹介が残っていた場合、
		// いないタケオの顔・声でイベント紹介をしない。発言者がいない案内は
		// システム案内(トースト)にする(ユーザー決定)。
		const takeoPresent = !(typeof storyFlags !== "undefined" && storyFlags.seenTakeoCurseAftermath) || typeof party !== "undefined" && Array.isArray(party) && party.some((f) => f && (f.isTakeoAlly || f.name === "タケオ"));
		if (!takeoPresent) {
			if (typeof showToast === "function") showToast("海の向こうにイベントステージがある！ ステージ選択の「イベント」タブを見てみよう");
			if (typeof storyFlags !== "undefined") storyFlags.seenLoginBonusDay7Intro = true;
			if (typeof saveGame === "function") saveGame(false);
			return;
		}
		showDialogueOnce("seenLoginBonusDay7Intro", STORY.loginBonusDay7Intro);
	}
}
let loginBonusDay7IntroWatchId = null;
/**
* 7日目のログインボーナスをすでに受け取り済みのセーブへの追いかけ紹介
* (2026/12/03 追加)。この更新より前に7日目を受け取った人には、次に島へ
* 戻ったときに一度だけ同じ紹介を出す。店の紹介(checkShopRevealEvents)と
* 同じく、会話・メニュー中は待って、島が静かになってから流す。
*/
function checkLoginBonusDay7Intro() {
	// 2026/12/09 夜間点検で修正: 条件を満たさない場合は古い待ちタイマーを止める。
	// 止めないと、セーブ切替(復元→新規開始など)の後に別セーブで誤発火し、
	// 7日目未到達のセーブで紹介が出て既読フラグが汚染される。
	// 2026/12/25修正(周AP): 周期リセット後も紹介できるよう保留印も見る
	// (openLoginBonus がリセット前に loginBonusDay7IntroPending を残す)。
	const eligible = (loginBonusClaimedDays >= LOGIN_BONUS_REWARDS.length || typeof storyFlags !== "undefined" && !!storyFlags.loginBonusDay7IntroPending) && !(typeof storyFlags !== "undefined" && storyFlags.seenLoginBonusDay7Intro);
	if (!eligible) {
		if (loginBonusDay7IntroWatchId !== null) {
			clearTimeout(loginBonusDay7IntroWatchId);
			loginBonusDay7IntroWatchId = null;
		}
		return;
	}
	if (loginBonusDay7IntroWatchId !== null) return;
	const tick = () => {
		loginBonusDay7IntroWatchId = null;
		if (typeof islandOverlayOpen !== "undefined" && !islandOverlayOpen) return;
		// 2026/12/26修正(周DX): 島メニューからタイトルへ戻っても islandOverlayOpen は
		// 立ったままのため、待ちがタイトル画面の上で発火し紹介会話と既読が消費され得た
		// (周BXお知らせキュー・周DD店紹介と同じ系統)。タイトルでは出さず、
		// 次に島を開いたときの判定に任せる(待ちは残さない)。
		if (typeof titleScreenOpen !== "undefined" && titleScreenOpen) return;
		// 表示直前に条件を再確認する(待機中のセーブ切替対策)
		if (loginBonusClaimedDays < LOGIN_BONUS_REWARDS.length && !(typeof storyFlags !== "undefined" && storyFlags.loginBonusDay7IntroPending) || typeof storyFlags !== "undefined" && storyFlags.seenLoginBonusDay7Intro) return;
		// 2026/12/25修正(周AP): ログインボーナス表示中は紹介を割り込ませない
		if (typeof loginBonusOpen !== "undefined" && loginBonusOpen) {
			loginBonusDay7IntroWatchId = setTimeout(tick, 500);
			return;
		}
		// 縦持ちゲート裏では出さない(他の島ウォッチャーと違いここだけ漏れており、
		// 会話/トーストと既読フラグが裏で消費されていた。2026/12/16 ループ20)
		if (window.isPortraitOrientationBlocked?.()) {
			loginBonusDay7IntroWatchId = setTimeout(tick, 500);
			return;
		}
		if (typeof dialogueOpen !== "undefined" && dialogueOpen) {
			loginBonusDay7IntroWatchId = setTimeout(tick, 500);
			return;
		}
		if (typeof isIslandMenuOpen === "function" && isIslandMenuOpen()) {
			loginBonusDay7IntroWatchId = setTimeout(tick, 500);
			return;
		}
		// 2026/12/27修正(周EV・周EP残件): ステージ選択・イベント106の上へ
		// 紹介会話を割り込ませず待ち直す(106終了後は島で通常どおり出す)
		if (typeof stageSelectOpen !== "undefined" && stageSelectOpen) {
			loginBonusDay7IntroWatchId = setTimeout(tick, 500);
			return;
		}
		if (typeof window.isNutritionTrialEventOpen === "function" && window.isNutritionTrialEventOpen()) {
			loginBonusDay7IntroWatchId = setTimeout(tick, 500);
			return;
		}
		showLoginBonusDay7Intro();
	};
	loginBonusDay7IntroWatchId = setTimeout(tick, 900);
}
// 2026/12/06 追加(タケオのボイス): 一言に対応する台本ID。getLoginBonusTakeoLine と同じ判定で選ぶ。
// takeo_075(7日目)は録音除外中のため、voice.ts の表で無音になっている。
const LOGIN_BONUS_TAKEO_VOICE_IDS = {
	1: "takeo_069",
	2: "takeo_070",
	3: "takeo_071",
	4: "takeo_072",
	5: "takeo_073",
	6: "takeo_074",
	7: "takeo_075"
};
function getLoginBonusTakeoVoiceId(nextDay, viewOnly) {
	if (viewOnly) return "takeo_076";
	if (nextDay === 1 && loginBonusCyclesCompleted >= 1) return "takeo_068";
	// 4日目(takeo_072)は「弁当につめる」改名で文言変更のため、再録音まで voice.ts 側で無音
	return LOGIN_BONUS_TAKEO_VOICE_IDS[nextDay] || LOGIN_BONUS_TAKEO_VOICE_IDS[1];
}
/** タケオの一言(日替わり)。nextDay は次に受け取る日(1〜7)。 */
function getLoginBonusTakeoLine(nextDay) {
	if (nextDay === 1 && loginBonusCyclesCompleted >= 1) {
		return "また新しい1週間の始まりだな！ こんしゅうも毎日来いよ！";
	}
	const lines = {
		1: "よう、来たな！ ログインボーナスは毎日もらえるぜ。まずは1日目だ！",
		2: "2日目だ！ コインは島の店で使えるぜ。ため込むだけじゃ もったいないぞ。",
		3: "3日目！ ダイヤは貴重だぞ。ダイヤショップで大事に使えよ。",
		4: "4日目だ！ 今日は「あまい香り」。弁当につめたい相手がいるときに使うといいぜ。",
		5: "5日目！ 折り返しは過ぎたな。この調子で毎日来いよ！",
		6: "6日目だ！ 見ろよ、この筋肉！ 毎日来るたびに、俺も鍛えてるんだぜ！",
		// 以前の予告文は「明日で7日目だ！」だったが、実際には7日目当日に出ていた。
		// 2026/12/04 周期制に合わせて、当日の文面に直した。
		7: "ついに7日目だ！ 1週間のしめくくりだ、すごいもんを用意してあるぜ！"
	};
	return lines[nextDay] || lines[1];
}
/**
* 2026/12/27修正(周ER・周DX残件): 表示中に日付が変わったら、新しい日の
* 表示へ張り替える。受け取り済みの日を開いたまま0:00をまたぐと
* 「今日はうけとり済み」の無効ボタンのまま新しい日分を受け取れず、
* 文言も前日のままだった。手動表示として開き直すため、受け取り済みなら
* 見るだけ・未受け取りなら受け取れる形にそろう(二重付与は受取判定が防ぐ)。
* この表示で受け取り済みのときは張り替えない(結果表示と7日目遅延
* クローズを壊さない。閉じた後の次回島帰還で新しい日分が判定される)。
*/
function refreshLoginBonusIfDateChanged() {
	if (!loginBonusOpen || loginBonusClaimedThisOpen) return;
	if (!loginBonusOpenedDate || loginBonusOpenedDate === getLoginBonusDate()) return;
	openLoginBonus(true);
}
function setupLoginBonusModal(viewOnly) {
	const modal = document.getElementById("login-bonus-modal");
	if (!modal) return;
	loginBonusOpen = true;
	loginBonusClaimedThisOpen = false;
	loginBonusOpenedDate = getLoginBonusDate();
	// 周ER: 表示中の0:00またぎを見張る(閉じる・置き換え畳みで止める)
	if (loginBonusDateWatchId !== null && typeof clearInterval === "function") clearInterval(loginBonusDateWatchId);
	loginBonusDateWatchId = typeof setInterval === "function" ? setInterval(refreshLoginBonusIfDateChanged, 1e3) : null;
	renderLoginBonusCards();
	// ムキムキのタケオのポートレート。店のNPCポートレートと
	// 同じ仕組み(getPortraitIconUrl)で、ムキムキ版タケオの3Dモデルを画像化して載せる。
	if (typeof setShopNpcPortrait === "function") {
		setShopNpcPortrait("login-bonus-takeo-img", "takeo-muscular", () => typeof buildTakeoNPC === "function" ? buildTakeoNPC({ muscular: true }) : null);
	}
	const takeoLineEl = document.getElementById("login-bonus-takeo-line");
	let takeoVoiceId = "";
	if (takeoLineEl) {
		const nextDay = Math.min(LOGIN_BONUS_REWARDS.length, loginBonusClaimedDays + 1);
		takeoLineEl.textContent = viewOnly ? "今日のぶんは もう渡したぞ。また明日、取りに来いよ！" : getLoginBonusTakeoLine(nextDay);
		takeoVoiceId = getLoginBonusTakeoVoiceId(nextDay, viewOnly);
	}
	const result = document.getElementById("login-bonus-result");
	if (result) {
		result.textContent = "";
		result.style.display = "none";
	}
	const claimButton = document.getElementById("btn-login-bonus-claim");
	if (claimButton) {
		claimButton.disabled = viewOnly;
		claimButton.textContent = viewOnly ? "今日は うけとり済み" : "うけとる";
	}
	modal.style.display = "flex";
	// 2026/12/06 追加(タケオのボイス): 一言が表示されたら対応する録音を再生する
	if (takeoVoiceId && typeof window.playTakeoVoice === "function") window.playTakeoVoice(takeoVoiceId);
}
function openLoginBonus(manual = false) {
	// 2026/12/04 周期制: 周期をすべて受け取り済みでも、翌日になれば次の周期が始まる。
	// 受け取り済みの「今日」は、自動表示では開かず、メニューからの手動表示でのみ
	// 見るだけモードで開く(進み具合の確認用)。
	if (isLoginBonusClaimedForToday()) {
		if (manual) setupLoginBonusModal(true);
		return;
	}
	if (loginBonusClaimedDays >= LOGIN_BONUS_REWARDS.length) {
		// 2026/12/25修正(周AP): 7日目紹介がまだなら保留印を残してから周期を
		// 戻す。以前は手動表示→閉じる(保存)で紹介の条件(claimedDays>=7)が
		// 消え、イベントステージ紹介が二度と出なくなっていた。
		if (typeof storyFlags !== "undefined" && !storyFlags.seenLoginBonusDay7Intro) {
			storyFlags.loginBonusDay7IntroPending = true;
		}
		loginBonusClaimedDays = 0;
	}
	setupLoginBonusModal(false);
}
function checkLoginBonus() {
	// 2026/12/04 追加(段階1・案3): 島のチュートリアル(タケオの案内)が終わるまでは出さない。
	// 漂着直後は openIslandOverlay から呼ばれ、通貨や胃袋の意味が分かる前に報酬モーダルが
	// 割り込んでいた。7日目紹介(checkLoginBonusDay7Intro)と同じ「待つ」考え方で、
	// チュートリアル完了後の島帰還で通常どおり出る(この関数は島を開くたびに呼ばれる)。
	if (typeof storyFlags === "undefined" || !storyFlags.seenTakeoIslandTutorial) return;
	if (isLoginBonusClaimedForToday()) return;
	// 2026/12/03 修正(小バグ): 「あとで」で閉じた日は、今日はもう出さない。
	if (loginBonusDismissedDate && loginBonusDismissedDate >= getLoginBonusDate()) return;
	// 2026/12/04 追加(周期制): 旧セーブで7日目を受け取り済みなのに紹介がまだなら、
	// 新しい周期の自動表示より紹介を先に流す(追いかけ紹介が claimedDays を見て動くため、
	// ここで周期を進めてしまうと紹介の条件が消えてしまう)。
	if (loginBonusClaimedDays >= LOGIN_BONUS_REWARDS.length && !storyFlags.seenLoginBonusDay7Intro) return;
	// 2026/12/06 変更(タイトル作り込み): 即表示ではなくお知らせキューへ積む。
	// 表示順は「ログインボーナス→今日のお知らせ」で、会話やメニューが
	// 開いている間はキュー側が待つ。キューが空なら従来どおりすぐ開く。
	enqueueDailyNotice("login-bonus");
}
const dailyNoticeQueue = [];
let dailyNoticeActive = null;
let dailyNoticeWatchId = null;
let dailyNoticeCardLines = [];
let dailyNoticeCardMarks = [];
// 2026/12/26修正(周BX): カードの文面を積んだ日(JST)。会話・メニュー待ちの間に
// 日付境界をまたぐと「きょうは◯◯デー」が翌日に古い文面のまま出て、記録も
// 前日の日付で付いていた。表示直前に日付が変わっていたら破棄して判定し直す。
let dailyNoticeCardQueuedDate = "";
function canShowDailyNotice() {
	if (typeof islandOverlayOpen !== "undefined" && !islandOverlayOpen) return false;
	// 2026/12/26修正(周BX): 島メニューからタイトルへ戻っても islandOverlayOpen は
	// 立ったままのため、待ちキューがタイトル画面の上で発火し得た。タイトルでは待つ。
	if (typeof titleScreenOpen !== "undefined" && titleScreenOpen) return false;
	// 2026/12/10 追加(実機指摘の横展開): 航行中にお知らせカードが割り込むと
	// 操船入力が遮断されるため、島へ戻るまで表示を待つ (キューは保持される)
	if (typeof window.isSailingActive === "function" && window.isSailingActive()) return false;
	// 2026/12/16 追加(モーション点検ループ24): 縦持ちゲート裏でカード/ログインボーナスが
	// 開くと、表示音と1日1回の既読記録だけが裏で消費されていた。横復帰までキューで待つ
	// (pumpDailyNoticeQueue が500msごとに再判定する。表示条件・記録の意味は不変)
	if (window.isPortraitOrientationBlocked?.()) return false;
	if (typeof dialogueOpen !== "undefined" && dialogueOpen) return false;
	if (typeof isIslandMenuOpen === "function" && isIslandMenuOpen()) return false;
	if (loginBonusOpen) return false;
	const card = document.getElementById("daily-notice-modal");
	if (card && card.classList && typeof card.classList.contains === "function" && card.classList.contains("show")) return false;
	if (typeof window.isAnyOverlayVisible === "function" && window.isAnyOverlayVisible()) return false;
	return true;
}
function pumpDailyNoticeQueue() {
	if (dailyNoticeActive !== null) return;
	if (dailyNoticeQueue.length === 0) return;
	if (!canShowDailyNotice()) {
		if (dailyNoticeWatchId === null) {
			dailyNoticeWatchId = setTimeout(() => {
				dailyNoticeWatchId = null;
				pumpDailyNoticeQueue();
			}, 500);
		}
		return;
	}
	const kind = dailyNoticeQueue.shift();
	dailyNoticeActive = kind;
	if (kind === "login-bonus") {
		// 2026/12/26修正(周BX): 積んだ後にセーブが替わった場合(タイトル→はじめから等)に
		// checkLoginBonus の入口条件(チュートリアル完了・「あとで」記録)を素通りしない
		// よう、表示直前に再判定する。条件を満たさなければ捨て、次の島到着で判定し直す。
		if (typeof storyFlags === "undefined" || !storyFlags.seenTakeoIslandTutorial || loginBonusDismissedDate && loginBonusDismissedDate >= getLoginBonusDate()) {
			finishDailyNotice("login-bonus");
			return;
		}
		openLoginBonus();
		// openLoginBonus が開かなかった場合(受け取り済み等)は次へ進む
		if (!loginBonusOpen) finishDailyNotice("login-bonus");
	} else {
		showDailyNoticeCard();
	}
}
function enqueueDailyNotice(kind) {
	// メニューから手動でログインボーナスを開いている最中は、キューで待たせず
	// 従来どおりその場で開き直す(受け取り可能になった日の周期リセット等を
	// 手動表示の上書きで反映するため)。表示中(dailyNoticeActive)の場合も
	// 開き直しが正しいので、重複ガードより先に判定する。
	if (kind === "login-bonus" && loginBonusOpen) {
		openLoginBonus();
		return;
	}
	if (dailyNoticeActive === kind || dailyNoticeQueue.includes(kind)) return;
	dailyNoticeQueue.push(kind);
	pumpDailyNoticeQueue();
}
function finishDailyNotice(kind) {
	if (dailyNoticeActive !== kind) return;
	dailyNoticeActive = null;
	pumpDailyNoticeQueue();
}
/** 今日のお知らせカードへ1行分の素材を積む。markShown は表示した瞬間に呼ぶ。 */
function queueDailyNoticeCardLine(html, markShown) {
	if (dailyNoticeCardLines.length === 0) dailyNoticeCardQueuedDate = getLoginBonusDate();
	dailyNoticeCardLines.push(html);
	if (markShown) dailyNoticeCardMarks.push(markShown);
	enqueueDailyNotice("daily-card");
}
function showDailyNoticeCard() {
	const modal = document.getElementById("daily-notice-modal");
	const body = document.getElementById("daily-notice-body");
	// 2026/12/26修正(周BX): 積んだ日と表示する日が違う文面は出さない(曜日案内の
	// 古い文面・前日付の記録防止)。破棄したうえで今日の分を判定し直す。
	if (dailyNoticeCardQueuedDate !== "" && dailyNoticeCardQueuedDate !== getLoginBonusDate()) {
		dailyNoticeCardLines = [];
		dailyNoticeCardMarks = [];
		dailyNoticeCardQueuedDate = "";
		finishDailyNotice("daily-card");
		if (typeof window.checkEventWeekdayNotice === "function") window.checkEventWeekdayNotice();
		return;
	}
	if (!modal || !body || dailyNoticeCardLines.length === 0) {
		dailyNoticeCardLines = [];
		dailyNoticeCardMarks = [];
		dailyNoticeCardQueuedDate = "";
		finishDailyNotice("daily-card");
		return;
	}
	// 2026/12/26修正(周BX): 積んだ後にセーブが替わると、前のセーブで解放済みの
	// イベント名が未解放のセーブへ漏れ、記録もそちらへ付いていた。表示直前に
	// 現在のセーブで文面を判定し直し、出せなければ捨てる(文面が変われば差し替える)。
	if (typeof window.getEventWeekdayNoticeText === "function") {
		const currentText = window.getEventWeekdayNoticeText();
		if (!currentText) {
			dailyNoticeCardLines = [];
			dailyNoticeCardMarks = [];
			dailyNoticeCardQueuedDate = "";
			finishDailyNotice("daily-card");
			return;
		}
		if (dailyNoticeCardLines.length === 1 && dailyNoticeCardLines[0] !== currentText) {
			dailyNoticeCardLines = [currentText];
		}
	}
	body.innerHTML = dailyNoticeCardLines.map((line) => `<div class="daily-notice-item">${line}</div>`).join("");
	const hint = document.getElementById("daily-notice-queue-hint");
	if (hint) hint.textContent = dailyNoticeQueue.length > 0 ? `ほか ${dailyNoticeQueue.length} 件のお知らせ` : "";
	modal.classList.add("show");
	modal.setAttribute("aria-hidden", "false");
	if (typeof SFX !== "undefined" && typeof SFX.menu === "function") SFX.menu();
	// 表示したので、1日1回の記録を付ける(積んだだけでは付けない)
	const marks = dailyNoticeCardMarks;
	dailyNoticeCardLines = [];
	dailyNoticeCardMarks = [];
	dailyNoticeCardQueuedDate = "";
	marks.forEach((mark) => {
		try {
			mark();
		} catch (e) {}
	});
}
function closeDailyNoticeCard() {
	const modal = document.getElementById("daily-notice-modal");
	if (modal) {
		modal.classList.remove("show");
		modal.setAttribute("aria-hidden", "true");
	}
	finishDailyNotice("daily-card");
}
/**
* 2026/12/26修正(周CT・日付記録のセーブ置き換え境界): セーブ競合控え
* 復元・ファイル読み込みで冒険が置き換わったら、置き換え前の
* ログインボーナス/曜日カード(表示中・待ち行列・遅延タイマー)を畳む。
* 開いたまま復元すると、置き換え前の表示で置き換え後の冒険の当日分を
* 受け取れたり(チュートリアル未完了の冒険でも)、閉じたときに
* 「あとで」記録が置き換え後の冒険へ付いて当日分の自動表示が
* 消えたりしていた。曜日カードも置き換え前の文面(未解放イベント名を
* 含み得る)が残っていた。畳んだうえで、置き換え後の冒険の当日分を
* その冒険の記録で判定し直す(設定表示中は行列側が待つ)。受取日・
* 「あとで」日・曜日お知らせ日そのものは読み込み済みの置き換え後の
* 値をそのまま残し、ここでは保存もしない。報酬・周期・セーブ形式は不変。
*/
function resetDailyNoticeStateForSaveRestore() {
	if (loginBonusDateWatchId !== null) {
		if (typeof clearInterval === "function") clearInterval(loginBonusDateWatchId);
		loginBonusDateWatchId = null;
	}
	loginBonusClaimedThisOpen = false;
	if (loginBonusFinaleTimer !== null) {
		loginBonusFinaleTimer.cancel();
		loginBonusFinaleTimer = null;
	}
	if (loginBonusDay7IntroWatchId !== null) {
		clearTimeout(loginBonusDay7IntroWatchId);
		loginBonusDay7IntroWatchId = null;
	}
	if (dailyNoticeWatchId !== null) {
		clearTimeout(dailyNoticeWatchId);
		dailyNoticeWatchId = null;
	}
	dailyNoticeQueue.length = 0;
	dailyNoticeActive = null;
	dailyNoticeCardLines = [];
	dailyNoticeCardMarks = [];
	dailyNoticeCardQueuedDate = "";
	loginBonusOpen = false;
	loginBonusOpenedDate = "";
	const modal = document.getElementById("login-bonus-modal");
	if (modal) modal.style.display = "none";
	const card = document.getElementById("daily-notice-modal");
	if (card) {
		card.classList.remove("show");
		card.setAttribute("aria-hidden", "true");
	}
	if (typeof window.stopTakeoVoice === "function") window.stopTakeoVoice();
	// 置き換え後の冒険の当日分を判定し直す。表示条件(チュートリアル・
	// 「あとで」記録・曜日お知らせ記録)は各判定側が置き換え後の記録で見る。
	checkLoginBonus();
	// 2026/12/26修正(周DX): 7日目紹介の待ちも上で消しているため、置き換え後の
	// 冒険で判定し直す。紹介条件の冒険では checkLoginBonus 自体が紹介待ちで
	// 止まるため、判定し直さないと島に居たまま復元したときにログインボーナスも
	// 紹介も次に島へ入り直すまで出なかった。タイトル経由(はじめから・つづきから)
	// では紹介側がタイトル画面を見て止まり、島到着時の判定に任せる。
	checkLoginBonusDay7Intro();
	if (typeof window.checkEventWeekdayNotice === "function") {
		window.checkEventWeekdayNotice();
	}
}
window.resetDailyNoticeStateForSaveRestore = resetDailyNoticeStateForSaveRestore;
document.getElementById("btn-daily-notice-close")?.addEventListener("click", closeDailyNoticeCard);
document.getElementById("btn-daily-notice-ok")?.addEventListener("click", closeDailyNoticeCard);
window.queueDailyNoticeCardLine = queueDailyNoticeCardLine;
window.enqueueDailyNotice = enqueueDailyNotice;
document.getElementById("btn-login-bonus-claim")?.addEventListener("click", claimLoginBonus);
document.getElementById("btn-login-bonus-close")?.addEventListener("click", closeLoginBonus);
// 2026/12/04 追加(周期制): 島メニューからの入口。受け取り済みの日でも表を見られる。
document.getElementById("btn-open-login-bonus")?.addEventListener("click", () => openLoginBonus(true));
window.checkLoginBonus = checkLoginBonus;
window.checkLoginBonusDay7Intro = checkLoginBonusDay7Intro;
window.closeLoginBonus = closeLoginBonus;
window.openLoginBonusManual = () => openLoginBonus(true);
