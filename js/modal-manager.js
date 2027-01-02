// Trial scope: callers must use closeModal for every managed close until
// additional modal types are migrated to this manager.
const managedModalIds = new Set();
let sceneTransitionTimer = null;
let sceneTransitionCleanupTimer = null;
const SCENE_TRANSITION_COPY = {
	cooking: {
		title: "料理のじゅんび中",
		caption: "食材をもって 厨房へてくてく……"
	},
	// 2026/12/03 追加(dc): 戦闘開始・階段上昇のローディング。caption は表示時に豆知識1行へ差し替える。
	battle: {
		title: "戦闘準備中……",
		caption: "たべものたちが てくてく移動中……"
	},
	stairs: {
		title: "2かいへ のぼる……",
		caption: "階段を のぼっています……"
	},
	// 2026/12/03 追加(dj): 落とし穴で下の階へ落ちるときのローディング。
	fall: {
		title: "おちた！",
		caption: "ゆかの下へ ずるずる……"
	},
	// 2026/12/04 追加(後読み分割): タイトルで「つづきから/はじめから」を押した時点で
	// 後読みスクリプト(戦闘など)がまだ揃っていないときの待ち表示。
	start: {
		title: "ゲームの準備中……",
		caption: "たべものたちが てくてく移動中……"
	},
	// 2026/12/07 追加(ロード画面の見直し): ステージ入場・海域移動・帰港。
	// タイトルは呼び出し側が「○○へ移動中…」のように行き先で上書きする。
	stage: {
		title: "移動中……",
		caption: "たべものたちが てくてく移動中……"
	}
};
// 2026/12/03 追加(dc): ローディング画面(戦闘開始・階段上昇)。
// 同期的な重い処理の前に表示し、ブラウザに1回描画させてから重い処理へ進む。
// playScreenTransition と違い、自動では消えない(重い処理が終わった呼び出し側が hideTransitionLoading を呼ぶ)。
// 画面は #scene-transition-screen を共用する(新しい WebGL コンテキストは作らない)。
// 2026/12/07 変更(ロード画面の見直し): 処理が早く終わっても豆知識が読み切れる
// 長さは表示する最低表示時間を入れた(実機フィードバック「短すぎる」)。
// hideTransitionLoading は最低表示を過ぎるまで実際の非表示を遅らせる。
// 進捗バーは実進捗(start)または最低表示への近づき具合に追随し、非表示が
// 始まるときに 100% へ寄せる。表示中は isAnyOverlayVisible 経由で
// フィールドの時間が止まるので、最低表示中のタップで二重遷移しない。
const TRANSITION_LOADING_TIP_FALLBACK = "たべものたちが てくてく移動中……";
const TRANSITION_LOADING_MIN_MS = {
	battle: 2600,
	stairs: 2600,
	fall: 2600,
	start: 2600,
	cooking: 2600,
	stage: 2600
};
/**
* ステージ番号から、ロード画面に出す行き先名と、そのステージの種族名を引く。
* 未発見ステージ(船でまだ発見していない)は「？？？」にして島名を明かさない。
* ステージ11の名前は STAGES 側でも「？？？」なので二重に守られる。
*/
function getStageLoadingInfo(stageNo) {
	const w = window;
	let name = "？？？";
	const stages = Array.isArray(w.STAGES) ? w.STAGES : [];
	const found = stages.find((st) => st && st.no === stageNo);
	if (found && typeof found.name === "string") name = found.name;
	else if (w.EVENT_STAGE_NAMES && typeof w.EVENT_STAGE_NAMES[stageNo] === "string") name = w.EVENT_STAGE_NAMES[stageNo];
	// 未解放・未発見のステージは、名前だけでなく出現種族も伏せる
	// (呼び出し側が渡し忘れても正体が漏れないようにする)。
	const concealed = found && found.unlocked === false || typeof w.isSailDiscoveryBlocked === "function" && w.isSailDiscoveryBlocked(stageNo);
	if (concealed) return {
		name: "？？？",
		species: []
	};
	const species = [];
	const enemyTypes = Array.isArray(w.ENEMY_TYPES) ? w.ENEMY_TYPES : [];
	const pushSpecies = (idx) => {
		const type = typeof idx === "number" ? enemyTypes[idx] : null;
		if (type && typeof type.name === "string" && !species.includes(type.name)) species.push(type.name);
	};
	const mobs = w.STAGE_MOB_TYPE_IDX ? w.STAGE_MOB_TYPE_IDX[stageNo] : null;
	if (Array.isArray(mobs)) mobs.forEach(pushSpecies);
	const boss = w.STAGE_BOSS_TYPE_IDX ? w.STAGE_BOSS_TYPE_IDX[stageNo] : null;
	// loop15: ステージ17はクリア前だけ仮の姿の題材にし、最終形態を先出ししない。
	// ステージ11は表に無いためバーガーファイター(idx95)を補う。
	if (stageNo === 17 && !(found && found.cleared)) pushSpecies(68);
	else if (stageNo === 11) pushSpecies(95);
	else if (Array.isArray(boss)) boss.forEach(pushSpecies);
	else pushSpecies(boss);
	return {
		name,
		species
	};
}
const TRANSITION_LOADING_MIN_REDUCED_MS = 600;
let transitionLoadingVisible = false;
let transitionLoadingScene = null;
let transitionLoadingShownAt = 0;
let transitionHideRequested = false;
let transitionHideTimer = null;
let transitionOnHiddenCallbacks = [];
let transitionProgressValue = 0;
// 2026/12/10 追加(ロードバーの滑らかさ): 表示側の補間状態。
// 実進捗(start)や経過時間(他シーン)で決まる目標値へ、経過時間に応じた
// 割合で寄せるため、前回更新時刻と、非表示要求時点の値・残り時間を持つ。
let transitionProgressLastAt = 0;
let transitionProgressFirstUpdate = true;
let transitionHideStartedAt = 0;
let transitionValueAtHide = 0;
let transitionRemainingAtHide = 0;
function transitionNowMs() {
	return typeof performance !== "undefined" && typeof performance.now === "function" ? performance.now() : Date.now();
}
// 2026/12/16 修正(モーション点検ループ17): ロード画面の最低表示・進捗は
// 実時間で数えていたため、縦持ちゲートやタブ非表示の間に豆知識の読み時間
// (2600ms)が消費され、横に戻した瞬間に消えていた。保留中は開始時刻を
// ずらして経過を止める(最低表示・進捗の式は不変)。isPortraitOrientationBlocked
// は本ファイル後半の定義を使う(関数宣言のため巻き上げで参照できる)。
function transitionHeldNow() {
	return typeof isPortraitOrientationBlocked === "function" && isPortraitOrientationBlocked() || typeof document !== "undefined" && document.visibilityState === "hidden";
}
function scheduleTransitionHeldTimeout(fn, waitMs) {
	const schedule = window.scheduleHeldTimeout;
	if (typeof schedule === "function") return schedule(fn, waitMs);
	return window.setTimeout(fn, waitMs);
}
function cancelTransitionTimer(timer) {
	if (timer === null) return;
	if (typeof timer === "object") timer.cancel();
	else clearTimeout(timer);
}
function transitionMinMs() {
	const reduceMotion = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	if (reduceMotion) return TRANSITION_LOADING_MIN_REDUCED_MS;
	return transitionLoadingScene ? TRANSITION_LOADING_MIN_MS[transitionLoadingScene] : 2600;
}
function getTransitionLoadingTip(tipContext) {
	try {
		const w = window;
		// 2026/12/07 追加(ロード画面の見直し): 文脈があれば状況に合う豆知識を優先する。
		const tip = tipContext && typeof w.getLoadingTipForContext === "function" ? w.getLoadingTipForContext(tipContext) : typeof w.getLoadingTip === "function" ? w.getLoadingTip() : null;
		if (tip && tip.title && tip.content) return tip;
	} catch (e) {}
	return null;
}
// 豆知識カードの描画。fall は驚きの間を殺さないよう固定文だけにする。
function renderTransitionTip(scene, tipContext) {
	const labelEl = document.getElementById("scene-transition-tip-label");
	const tipTitleEl = document.getElementById("scene-transition-tip-title");
	const caption = document.getElementById("scene-transition-caption");
	const cardEl = document.getElementById("scene-transition-tip-card");
	const tip = scene === "fall" ? null : getTransitionLoadingTip(tipContext);
	if (tip) {
		if (labelEl) labelEl.style.display = "";
		if (tipTitleEl) {
			tipTitleEl.textContent = tip.title;
			tipTitleEl.style.display = "";
		}
		if (caption) caption.textContent = tip.content;
		if (cardEl) cardEl.classList.add("has-tip");
	} else {
		if (labelEl) labelEl.style.display = "none";
		if (tipTitleEl) {
			tipTitleEl.textContent = "";
			tipTitleEl.style.display = "none";
		}
		if (caption) caption.textContent = scene === "fall" ? SCENE_TRANSITION_COPY.fall.caption : TRANSITION_LOADING_TIP_FALLBACK;
		if (cardEl) cardEl.classList.remove("has-tip");
	}
}
/**
* ロード画面の下部を歩くキャラクター (2026/12/08 変更)。
* CSSで描いた食べ物イラストではなく、実際にゲームにいるキャラの
* アイコン(パーティのポートレート)を使う。パーティがまだ無い起動時は
* 代表モンスターのアイコンで代用する。
*/
function renderTransitionWalkers() {
	if (typeof document === "undefined" || typeof document.querySelector !== "function") return;
	const wrap = document.querySelector(".scene-transition-food");
	if (!wrap) return;
	const w = window;
	const urls = [];
	const fighters = [];
	if (w.TRAINER) fighters.push(w.TRAINER);
	if (Array.isArray(w.party)) fighters.push(...w.party);
	for (const f of fighters.slice(0, 5)) {
		let url = "";
		try {
			if (typeof w.getPartyPortraitUrl === "function") url = w.getPartyPortraitUrl(f) || "";
			if (!url && typeof w.getFighterIconUrl === "function") url = w.getFighterIconUrl(f) || "";
		} catch (e) {
			url = "";
		}
		if (url) urls.push(url);
	}
	// 仲間が少ないうちは代表モンスターのアイコンで5体まで補う
	if (urls.length < 5 && Array.isArray(w.ENEMY_TYPES) && typeof w.getMonsterTypeIconUrl === "function") {
		[
			2,
			3,
			0,
			5,
			4
		].forEach((i) => {
			if (urls.length >= 5) return;
			try {
				const t = w.ENEMY_TYPES[i];
				if (t) {
					const u = w.getMonsterTypeIconUrl(t, false);
					if (u) urls.push(u);
				}
			} catch (e) {}
		});
	}
	if (!urls.length) return;
	wrap.innerHTML = urls.map((u, i) => `<img class="scene-walker-icon" src="${u}" alt="" aria-hidden="true" style="left:${6 + i * 19}%; animation-delay:${(-.18 * i).toFixed(2)}s">`).join("");
}
// 2026/12/29横展開修正(点検M): ロード中にGLBが届いたら歩行キャラを撮り直す
if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
	window.addEventListener("takeoGlbReady", () => {
		const screen = document.getElementById("scene-transition-screen");
		if (screen && screen.classList.contains("is-active")) renderTransitionWalkers();
	});
}
function showTransitionLoading(scene, opts) {
	const screen = document.getElementById("scene-transition-screen");
	if (!screen) return;
	if (sceneTransitionTimer !== null) clearTimeout(sceneTransitionTimer);
	if (sceneTransitionCleanupTimer !== null) {
		cancelTransitionTimer(sceneTransitionCleanupTimer);
		sceneTransitionCleanupTimer = null;
	}
	if (transitionHideTimer !== null) {
		cancelTransitionTimer(transitionHideTimer);
		transitionHideTimer = null;
	}
	transitionHideRequested = false;
	transitionOnHiddenCallbacks = [];
	transitionLoadingScene = scene;
	transitionLoadingShownAt = transitionNowMs();
	transitionProgressValue = 0;
	transitionProgressLastAt = transitionLoadingShownAt;
	transitionProgressFirstUpdate = true;
	transitionHideStartedAt = 0;
	transitionValueAtHide = 0;
	transitionRemainingAtHide = 0;
	screen.classList.remove("is-active", "is-exiting");
	screen.dataset.scene = scene;
	const copy = SCENE_TRANSITION_COPY[scene];
	const title = document.getElementById("scene-transition-title");
	if (title) title.textContent = opts && opts.title ? opts.title : copy.title;
	const destinationEl = document.getElementById("scene-transition-destination");
	if (destinationEl) {
		if (opts && opts.destination) {
			destinationEl.textContent = opts.destination;
			destinationEl.style.display = "";
		} else {
			destinationEl.textContent = "";
			destinationEl.style.display = "none";
		}
	}
	renderTransitionTip(scene, opts ? opts.tipContext : undefined);
	renderTransitionWalkers();
	screen.setAttribute("aria-hidden", "false");
	// 出入りのフェードを滑らかにする: まず透明で表示し、次のフレームで
	// 不透明化する(rAF が無い環境では即時)。
	screen.classList.add("is-entering");
	void screen.offsetWidth;
	const activate = () => {
		screen.classList.remove("is-entering");
		screen.classList.add("is-active");
	};
	if (typeof requestAnimationFrame === "function") requestAnimationFrame(activate);
	else activate();
	transitionLoadingVisible = true;
	startTransitionProgressLoop();
}
let transitionProgressTimer = null;
// 2026/12/10 変更(ロードバーの滑らかさ): 目標値へ一気に合わせず、
// 経過時間に応じた割合(指数補間)で寄せる。実進捗がまとめて進んでも
// バーは飛ばず、止まっている間も目標へ静かに近づく。表示値は決して
// 後戻りしない。非表示が決まったら、最低表示の残り時間でちょうど
// 100% に届くよう目標を配分し、消える瞬間の跳ねをなくす。
function transitionEaseOutCubic(t) {
	const c = Math.min(1, Math.max(0, t));
	return 1 - Math.pow(1 - c, 3);
}
function transitionProgressTarget(now) {
	if (transitionHideRequested) {
		if (transitionRemainingAtHide <= 0) return 100;
		const t = (now - transitionHideStartedAt) / transitionRemainingAtHide;
		return transitionValueAtHide + (100 - transitionValueAtHide) * transitionEaseOutCubic(t);
	}
	if (transitionLoadingScene === "start") {
		// 起動待ち(start)は読み込みの実進捗が目標(進捗は src/main.ts が
		// 公開する getGameScriptLoadProgress)。表示は目標を超えない。
		const w = window;
		const progress = typeof w.getGameScriptLoadProgress === "function" ? w.getGameScriptLoadProgress() : null;
		const real = progress ? progress.percent : 0;
		return Math.min(99, real);
	}
	const elapsed = now - transitionLoadingShownAt;
	const minMs = transitionMinMs();
	if (elapsed <= minMs) return 90 * transitionEaseOutCubic(elapsed / minMs);
	// 最低表示を過ぎてもまだ表示中(重い準備中)は、90% から 97% へ
	// ゆっくり寄せて止まって見えないようにする(100% は非表示決定後)。
	return 90 + 7 * (1 - Math.exp(-(elapsed - minMs) / 4e3));
}
function updateTransitionProgress() {
	const progressEl = document.getElementById("scene-transition-progress");
	const barEl = document.getElementById("scene-transition-bar");
	const now = transitionNowMs();
	// 保留中(縦持ち・タブ非表示)は開始時刻をずらして経過を止める。
	// 進捗目標も平滑化も進まないので、横に戻した瞬間にバーが跳ばない。
	const heldMs = transitionHeldNow() && transitionProgressLastAt ? Math.max(0, now - transitionProgressLastAt) : 0;
	if (heldMs > 0) {
		transitionLoadingShownAt += heldMs;
		if (transitionHideStartedAt) transitionHideStartedAt += heldMs;
	}
	const target = transitionProgressTarget(now);
	if (transitionProgressFirstUpdate) {
		// 最初の1回だけ目標へ合わせる(start は実進捗から始めるため。
		// 他シーンは経過0で目標0なので従来どおり0から始まる)。
		transitionProgressValue = target;
		transitionProgressFirstUpdate = false;
	} else {
		const dt = heldMs > 0 ? 0 : Math.min(100, Math.max(1, now - transitionProgressLastAt));
		if (target > transitionProgressValue) {
			const tau = transitionHideRequested ? 120 : 200;
			transitionProgressValue += (target - transitionProgressValue) * (1 - Math.exp(-dt / tau));
			if (target - transitionProgressValue < .05) transitionProgressValue = target;
		}
		// 目標が下がっても表示は後戻りしない(実進捗の揺れ対策)。
		transitionProgressValue = Math.min(100, Math.max(0, transitionProgressValue));
	}
	transitionProgressLastAt = now;
	const shownPct = transitionProgressValue >= 99.95 ? 100 : Math.min(99, Math.round(transitionProgressValue));
	if (progressEl) {
		progressEl.textContent = transitionLoadingScene === "start" ? `ゲームのデータを読み込んでいます ${shownPct}%` : `${shownPct}%`;
	}
	if (barEl) barEl.style.width = `${transitionProgressValue}%`;
}
function startTransitionProgressLoop() {
	stopTransitionProgressLoop();
	updateTransitionProgress();
	if (typeof window.setInterval === "function") {
		transitionProgressTimer = window.setInterval(updateTransitionProgress, 33);
	}
}
function stopTransitionProgressLoop() {
	if (transitionProgressTimer !== null) {
		clearInterval(transitionProgressTimer);
		transitionProgressTimer = null;
	}
}
function finishHideTransitionLoading() {
	const screen = document.getElementById("scene-transition-screen");
	transitionLoadingVisible = false;
	transitionHideRequested = false;
	stopTransitionProgressLoop();
	const barEl = document.getElementById("scene-transition-bar");
	if (barEl) barEl.style.width = "100%";
	const progressEl = document.getElementById("scene-transition-progress");
	if (progressEl) progressEl.textContent = transitionLoadingScene === "start" ? "ゲームのデータを読み込んでいます 100%" : "100%";
	if (screen) {
		screen.classList.remove("is-entering");
		screen.classList.add("is-exiting");
		screen.setAttribute("aria-hidden", "true");
		// フェードアウトの片付けも保留中は消費しない(320msは不変)
		const cleanupTimer = scheduleTransitionHeldTimeout(() => {
			screen.classList.remove("is-active", "is-exiting");
			sceneTransitionCleanupTimer = null;
		}, 320);
		sceneTransitionCleanupTimer = cleanupTimer;
	}
	const callbacks = transitionOnHiddenCallbacks;
	transitionOnHiddenCallbacks = [];
	callbacks.forEach((cb) => cb());
}
function hideTransitionLoading(onHidden) {
	const screen = document.getElementById("scene-transition-screen");
	if (!screen || !transitionLoadingVisible) {
		if (onHidden) onHidden();
		return;
	}
	if (onHidden) transitionOnHiddenCallbacks.push(onHidden);
	if (transitionHideRequested) return;
	transitionHideRequested = true;
	transitionHideStartedAt = transitionNowMs();
	transitionValueAtHide = transitionProgressValue;
	const remaining = transitionMinMs() - (transitionHideStartedAt - transitionLoadingShownAt);
	transitionRemainingAtHide = Math.max(0, remaining);
	if (remaining <= 0) {
		finishHideTransitionLoading();
		return;
	}
	// 最低表示の残り待ちも保留中は消費しない(残り時間の計算は不変)
	transitionHideTimer = scheduleTransitionHeldTimeout(() => {
		transitionHideTimer = null;
		finishHideTransitionLoading();
	}, remaining);
}
function isTransitionLoadingVisible() {
	return transitionLoadingVisible;
}
// 2026/12/03 追加(dc): rAF ×2 で1フレーム譲る。表示したオーバーレイをブラウザに
// 1回描画させてから、同期的な重い処理へ進むためのもの。rAF が無い環境では setTimeout で代替する。
function afterTwoFrames(cb) {
	if (typeof requestAnimationFrame === "function") {
		requestAnimationFrame(() => requestAnimationFrame(cb));
	} else {
		setTimeout(cb, 32);
	}
}
window.showTransitionLoading = showTransitionLoading;
window.hideTransitionLoading = hideTransitionLoading;
window.isTransitionLoadingVisible = isTransitionLoadingVisible;
window.afterTwoFrames = afterTwoFrames;
window.getStageLoadingInfo = getStageLoadingInfo;
function playScreenTransition(scene, enter, opts) {
	const screen = document.getElementById("scene-transition-screen");
	if (!screen) {
		enter();
		return;
	}
	// 2026/12/07 変更(ロード画面の見直し): 表示・豆知識・最低表示は
	// showTransitionLoading / hideTransitionLoading に一本化した。
	// enter() は従来どおり表示直後に実行し、画面の裏で遷移先を用意する。
	showTransitionLoading(scene, opts);
	enter();
	hideTransitionLoading();
}
function openModal(modalId, display = "flex") {
	const modal = document.getElementById(modalId);
	if (!modal) return false;
	modal.style.display = display;
	managedModalIds.add(modalId);
	return true;
}
function closeModal(modalId) {
	const modal = document.getElementById(modalId);
	if (!modal) return false;
	modal.style.display = "none";
	managedModalIds.delete(modalId);
	return true;
}
function isAnyModalOpen() {
	return managedModalIds.size > 0;
}
/* ---------------------------------------------------------
状態の組み合わせ対策 (2026/12/05 追加・実機指摘の重点対応)
「開いているか」の判定が、モーダルごとに手作業のID列挙や開閉フラグの
同期に依存していると、新しいモーダルを足すたびに「見えているのに
フィールド/島の時間が止まらない」「閉じ忘れて次の場面に残る」が
再発してきた (isFieldMenuOpen / isIslandMenuOpen の追記履歴が実例)。
ここでは DOM 上の「実際に見えているか」を唯一の基準にする。
対象: .modal-overlay 全般、PvPルーム (.pvp-overlay、hidden 属性で開閉)、
図鑑の新規登録ポップ (#dex-new-registration、.modal-overlay ではない)。
--------------------------------------------------------- */
// 2026/12/16 修正(モーション点検ループ11): 市場103の屋台モーダルは
// コード生成で .modal-overlay クラスが無く、共通検出から漏れて表示中も
// フィールド時間が進んでいた。IDで走査対象へ載せる(見た目のCSSは
// インライン指定のまま変えないためクラスは付けない)。
// 2026/12/25修正(周BG): 村の店モーダルもコード生成で .modal-overlay が無く、
// 共通検出・焦点範囲・場面遷移の掃除から漏れていた。屋台と同じくIDで載せる。
// 2026/12/26修正(周BZ): 実習オーバーレイ(捕獲/ラッピング/期限探し)も
// コード生成で .modal-overlay が無く、共通検出・焦点範囲・掃除から漏れて
// いた。表示中もTab/Enterで背後のあそびかた・戦闘コマンドを操作でき、
// X/Escapeで背後の画面だけ閉じ、場面遷移後も実習が残って「本番へ進む」が
// 遅れて発火し得た。クラスで走査対象へ載せる(見た目のCSSは変えない)。
// 2026/12/26修正(周CO): 戦闘メニュー(リタイア/とじる)・お宝引き上げ・
// エンディング・記念撮影も .modal-overlay が無く漏れていた。表示中も
// Tab/Enterで背後の戦闘コマンド・操船・島メニューを操作でき、場面遷移の
// 掃除でも残っていた。IDで走査対象へ載せる(見た目のCSSは変えない)。
// 周LM: ラップ結果演出も開いている間だけDOMに存在し掃除・手前判定から漏れていた
const OVERLAY_SCAN_SELECTOR = ".modal-overlay, .pvp-overlay, #dex-new-registration, #market-stall-modal, #village-shop-modal, .fridge-practice-overlay, .fridge-wrap-overlay, #battle-menu-panel, #sail-salvage-overlay, #ending-overlay, #feast-photo-overlay";
function isOverlayElementVisible(el) {
	const e = el;
	if (e.classList.contains("pvp-overlay")) return !e.hidden;
	if (e.hidden) return false;
	if (e.style.display === "flex" || e.style.display === "block" || e.classList.contains("show")) return true;
	if (e.style.display === "none") return false;
	// 2026/12/26修正(周BZ): 実習オーバーレイも開いている間だけDOMに存在し、
	// 表示はCSS(.fridge-practice-overlay{display:flex})で決まる。
	// 存在していれば表示中として扱う。
	if (e.classList.contains("fridge-practice-overlay")) return true;
	if (e.classList.contains("fridge-wrap-overlay")) return true;
	// 2026/12/26修正(周CO): エンディング・記念撮影も開いている間だけDOMに
	// 存在し、表示はCSSで決まる。存在していれば表示中として扱う。
	if (e.id === "ending-overlay" || e.id === "feast-photo-overlay") return true;
	// 2026/12/08 追加(重なり不具合): hidden属性の付け外しで開閉するモーダル
	// (協力・アリーナ・機能別画面)は inline display が空のため、上の判定では
	// 「見えていない」ことになり掃除(closeAllVisibleOverlays)から漏れていた。
	// inline で決まらない要素だけ計算済みスタイルで判定する。
	// 対象は hidden属性で開閉するモーダル(協力・アリーナ・機能別画面・PvP)に限る。
	// それ以外の .modal-overlay は CSS の #id 指定や opacity で隠すものがあり、
	// 計算済みスタイルだけで「見えている」と誤判定すると島の時間が止まり、
	// 話しかけ等の近接判定が動かなくなる(2026/12/09 e2eで確認)。
	const hiddenManaged = e.id === "coop-modal" || e.id === "arena-modal" || e.classList.contains("online-feature-overlay") || e.classList.contains("pvp-overlay");
	if (!hiddenManaged) return false;
	try {
		const cs = getComputedStyle(e);
		return cs.display !== "none" && cs.visibility !== "hidden" && cs.opacity !== "0";
	} catch (err) {
		return false;
	}
}
/* ---------------------------------------------------------
性能対策 (2026/12/05 追加): isAnyOverlayVisible はメインループから
毎フレーム呼ばれるため、querySelectorAll (対象32要素・文書全体の走査)
が 1回あたり約0.8ms の負担になっていた (perf-audit 計測)。
要素の一覧だけをキャッシュし、DOM の追加・削除があった時だけ
取り直す。表示状態 (style.display / hidden / .show) は要素ごとに
毎回読むので、開閉の検出が遅れることはない。
MutationObserver が使えない環境 (テストのモック等) では従来どおり
毎回取り直す。
--------------------------------------------------------- */
let overlayScanCache = null;
let overlayScanStale = true;
let overlayScanObserver = null;
function getOverlayScanElements() {
	if (typeof MutationObserver !== "undefined" && typeof document !== "undefined" && document.documentElement) {
		if (!overlayScanObserver) {
			overlayScanObserver = new MutationObserver(() => {
				overlayScanStale = true;
			});
			overlayScanObserver.observe(document.documentElement, {
				childList: true,
				subtree: true
			});
		}
	} else {
		overlayScanStale = true;
	}
	if (overlayScanStale || !overlayScanCache) {
		overlayScanCache = Array.from(document.querySelectorAll(OVERLAY_SCAN_SELECTOR));
		overlayScanStale = false;
	}
	return overlayScanCache;
}
function isPortraitOrientationBlocked() {
	// window/document が無い抽出環境(vm)でも落ちない。ブラウザでは従来どおり。
	return typeof window !== "undefined" && window.portraitOrientationBlocked === true || typeof document !== "undefined" && !!document.body?.classList.contains("portrait-orientation-blocked");
}
/**
* 縦持ちゲート表示中・タブ非表示中は待ち時間を消費しない setTimeout 代替
* (2026/12/16 追加・モーション点検ループ15)。maze-generate.ts の
* schedulePortraitHeldTimeout と同じ残り時間保持方式を、島系統の演出
* タイマー(釣りの制限時間・料理・合成・食事など)でも使えるよう共通化した。
* 待ち時間そのものは従来どおりで、保留中は残り時間が減らない。
* extraHold を渡すと、その条件が真の間も繰り延べる(メニュー凍結など)。
*/
function scheduleHeldTimeout(fn, waitMs, extraHold) {
	let remainingMs = Math.max(0, waitMs);
	// performance が無い抽出環境(vm)では Date.now() で代用する
	// (transitionNowMs と同じガード。ブラウザでは performance.now() のまま、
	// 待ち時間・保留の数え方は不変。時計はこのタイマー内で一貫させる)。
	const nowMs = () => typeof performance !== "undefined" && typeof performance.now === "function" ? performance.now() : Date.now();
	let lastAt = nowMs();
	let timer = 0;
	let cancelled = false;
	const held = () => isPortraitOrientationBlocked() || typeof document !== "undefined" && document.visibilityState === "hidden" || !!(extraHold && extraHold());
	const tick = () => {
		if (cancelled) return;
		const nowAt = nowMs();
		if (!held()) remainingMs -= nowAt - lastAt;
		lastAt = nowAt;
		if (remainingMs <= 0) {
			fn();
			return;
		}
		timer = window.setTimeout(tick, Math.min(remainingMs, 100));
	};
	timer = window.setTimeout(tick, Math.min(remainingMs, 100));
	return { cancel: () => {
		cancelled = true;
		window.clearTimeout(timer);
	} };
}
window.scheduleHeldTimeout = scheduleHeldTimeout;
/**
* 2026/12/29修正(周QJ): 悪夢演出カーテンは pointer-events:none で
* 共通走査(.modal-overlay)対象外のため手前判定から漏れ、幕の裏で
* 設定のEscape/Tab等が成立し得た。isOtherOverlayVisible だけへ載せる。
* isAnyOverlayVisible へ入れると isFieldMenuOpen 経由で悪夢登場
* タイマー自身が止まり幕が残るため入れない(フィールド停止は
* main.ts が nightmareStagingActive を直接見る。場面遷移の掃除対象
* にも入れない)。
*/
function isNightmareStagingActive() {
	return typeof window !== "undefined" && !!window.nightmareStagingActive;
}
window.isNightmareStagingActive = isNightmareStagingActive;
function isAnyOverlayVisible() {
	// 2026/12/07 追加(ロード画面の見直し): ローディング表示中も「見えている
	// オーバーレイ」として扱い、isFieldMenuOpen 経由でフィールドの時間を止める。
	// 最低表示中にタップしても移動・エンカウントが進まず、二重遷移しない。
	if (transitionLoadingVisible) return true;
	// 縦持ちゲートは .modal-overlay ではないが、表示中はフィールド/島の時間を止める。
	// closeAllVisibleOverlays の走査対象には入れないため、場面遷移で誤って閉じられることはない。
	return isPortraitOrientationBlocked() || getOverlayScanElements().some(isOverlayElementVisible);
}
/**
* 2026/12/28修正(周ID): 自分以外の手前画面が開いているか。
* もちもの・設定の Escape/Tab は手前判定が無かった/自前走査
* (body直下の .modal-overlay だけ)だったため、ログインボーナス・
* 曜日カード・お知らせ等の手前画面の裏で後ろの画面だけが閉じたり
* Tab の焦点範囲を奪ったりしていた。共通の表示中判定で数え、
* 縦持ちゲート・ロード画面も手前として扱う(確認・会話・食べる/
* ダイヤ確認は走査対象外のため呼び出し側で別に見る)。
*/
function isOtherOverlayVisible(exceptId) {
	if (transitionLoadingVisible || isPortraitOrientationBlocked()) return true;
	// 周QJ: 悪夢幕は走査対象外のため、幕自身を除く判定では手前として数える
	const exceptIdsEarly = Array.isArray(exceptId) ? exceptId : [exceptId];
	if (!exceptIdsEarly.includes("nightmare-curtain") && typeof isNightmareStagingActive === "function" && isNightmareStagingActive()) return true;
	// 周IR: 図鑑3Dビューアのように背後の画面(図鑑)と組で開くものは、
	// 組の両方を除いて手前判定できるよう複数指定も受ける。
	const exceptIds = Array.isArray(exceptId) ? exceptId : [exceptId];
	return getOverlayScanElements().some((el) => !exceptIds.includes(el.id) && isOverlayElementVisible(el));
}
window.isOtherOverlayVisible = isOtherOverlayVisible;
/** 表示中のオーバーレイID一覧(周PL: 会話選択肢が開いた時点で背後に
*  あった画面を控え、後から手前に出た画面だけを手前判定するため)。 */
function visibleOverlayIds() {
	return getOverlayScanElements().filter((el) => isOverlayElementVisible(el)).map((el) => el.id).filter((id) => !!id);
}
window.visibleOverlayIds = visibleOverlayIds;
/**
* 2026/12/28修正(周KP): 暗幕クリックで閉じる画面は、箱の中で押して
* 暗幕で離すドラッグでも click の target が暗幕(共通の祖先)になり、
* 読んでいる途中のあそびかた・やること帳等が閉じていた。押した場所と
* 離した場所の両方が暗幕そのもののときだけ本物の暗幕クリックとみなす。
* 暗幕を押して箱の中で離した場合も閉じない。とじるボタン・Escape/X・
* 開閉の副作用は従来どおり。
*/
const backdropPressTracked = new WeakSet();
const backdropPressOnBackdrop = new WeakMap();
const backdropReleaseOnBackdrop = new WeakMap();
function trackBackdropPress(el) {
	if (!el || backdropPressTracked.has(el)) return;
	backdropPressTracked.add(el);
	el.addEventListener("pointerdown", (event) => {
		backdropPressOnBackdrop.set(el, event.target === el);
		backdropReleaseOnBackdrop.set(el, false);
	});
	el.addEventListener("pointerup", (event) => {
		backdropReleaseOnBackdrop.set(el, event.target === el);
	});
}
function isGenuineBackdropClick(el, event) {
	return !!el && event.target === el && backdropPressOnBackdrop.get(el) === true && backdropReleaseOnBackdrop.get(el) === true;
}
window.trackBackdropPress = trackBackdropPress;
window.isGenuineBackdropClick = isGenuineBackdropClick;
/**
* 2026/12/27修正(周GL): 共有クイズモーダル(shrine-quiz-modal)と回廊の
* 結果・ごほうび箱・星5演出を、所有者を見分けて終了処理なしで畳む。
* 汎用掃除の「とじるボタンを押す」経路では回廊結果の終了処理
* (ステージ再生成・扉開け)が場面違いで成立し、逆に共有クイズは
* 「-close」ボタンが無く表示だけ消えて会話ロックと所有者の進行印が
* 残っていた。掲示板・隠し部屋・ペア返事・荷物仕分けは各自の畳みへ、
* 残り(回廊クイズ・結果・箱・星5)は回廊の畳みへ回す。所有者の畳みが
* 無い環境でも表示と会話ロックだけは残さない。報酬・順番・未受け取り
* 印・セーブ形式は変えない。
*/
function foldSharedQuizForSceneLeave() {
	const quizModal = document.getElementById("shrine-quiz-modal");
	const resultModal = document.getElementById("shrine-result-modal");
	const boxModal = document.getElementById("corridor-box-modal");
	const fx = document.getElementById("corridor-star5-effect");
	const isFlex = (el) => !!el && el.style.display === "flex";
	if (!isFlex(quizModal) && !isFlex(resultModal) && !isFlex(boxModal) && !(fx && fx.classList.contains("show"))) return false;
	let folded = false;
	if (isFlex(quizModal)) {
		const w = window;
		for (const name of [
			"closeVillageBoardQuiz",
			"foldHiddenRoomQuizForSceneLeave",
			"foldPairReplyChoiceForSceneLeave",
			"foldWarehouse102SortChoiceForSceneLeave"
		]) {
			if (typeof w[name] === "function" && w[name]()) {
				folded = true;
				break;
			}
		}
	}
	if (!folded || isFlex(resultModal) || isFlex(boxModal) || fx && fx.classList.contains("show")) {
		const foldCorridor = window.foldCorridorQuizForSceneLeave;
		if (typeof foldCorridor === "function" && foldCorridor()) folded = true;
	}
	// 所有者の畳みが無い/届かない環境の最終手段: 表示・焦点・ロックだけ畳む
	for (const el of [
		quizModal,
		resultModal,
		boxModal
	]) {
		if (!isFlex(el)) continue;
		const active = document.activeElement;
		if (active && el.contains(active) && typeof active.blur === "function") active.blur();
		el.style.display = "none";
		folded = true;
	}
	if (fx && fx.classList.contains("show")) fx.classList.remove("show");
	if (folded) {
		if (typeof dialogueOpen !== "undefined") dialogueOpen = false;
		if (document.body) document.body.classList.remove("dialogue-active");
		window.dialogueOpen = false;
	}
	return folded;
}
window.foldSharedQuizForSceneLeave = foldSharedQuizForSceneLeave;
/**
* 見えているオーバーレイをすべて閉じる。場面遷移の入口 (ステージ選択を開く等) で
* 「前の場面のパネルが次の場面に残る」のを防ぐためのもの。
* 閉じ方は副作用の小さい順に選ぶ:
*   1. 汎用確認ダイアログは専用の closeConfirmDialog で閉じる (フラグ同期が要るため)
*   2. 管理対象モーダルは closeModal で閉じる
*   3. それ以外は、そのオーバーレイ自身の「とじる」ボタンを押して通常の閉じ経路を通す
*      (ログインボーナスの closeLoginBonus のように、閉じる処理に保存等の副作用が
*       紐づいているものがあるため、display を直接消すのは最終手段)
*   4. 閉じるボタンが見つからないものだけ display を直接消す
* トーストも消す (遷移先に前の場面の文言を持ち越さない)。
*/
function closeAllVisibleOverlays() {
	let closed = 0;
	// 2026/12/27修正(周GM): ログインボーナス・曜日カードを掃除で閉じると、
	// 次のお知らせが閉じた勢いで遷移先(ステージ選択・タイトル・戦闘)の
	// 上に割り込んでいた。掃除の前にキューの次表示を保留し、遷移が
	// 終わった後の待ち判定で出すかどうかを決める(login-bonus.ts)。
	const loginBonusModal = document.getElementById("login-bonus-modal");
	const dailyNoticeModal = document.getElementById("daily-notice-modal");
	if ((loginBonusModal && loginBonusModal.style.display === "flex" || dailyNoticeModal && dailyNoticeModal.classList.contains("show")) && typeof window.holdDailyNoticePumpForSceneLeave === "function") {
		window.holdDailyNoticePumpForSceneLeave();
	}
	if (window.confirmDialogOpen && typeof window.closeConfirmDialog === "function") {
		window.closeConfirmDialog();
		closed++;
	}
	// 2026/12/27修正(周GL): 共有クイズ・回廊結果/箱/星5は汎用の
	// 「とじる押し・表示だけ消す」前に所有者別の畳みで閉じる
	// (終了処理を場面違いで成立させず、会話ロックと進行印も残さない)。
	if (typeof window.foldSharedQuizForSceneLeave === "function" && window.foldSharedQuizForSceneLeave()) closed++;
	// 2026/12/28修正(周HO): 村会話(子供・住民・入口村人・かんばん・収穫祭・
	// 魚実習・ゲート案内)は会話ボックスのため走査対象外で、掃除でも
	// 残っていた。村の店・掲示板クイズは畳むのに村会話だけ畳まないため、
	// 戦闘開始・ステージ選択・タイトル戻りの掃除が村会話中に走ると、
	// 残りの行と終了処理(掲示板クイズ開始・魚を食べる)が遷移先・戦闘画面へ
	// 漏れていた。場面遷移(resetVillageTown・周GI)・セーブ置き換え(周EG)と
	// 同じく、村会話の印が立っているときだけ終了処理なしで畳む
	// (ボス導入・トレーナー・ペア返事など村会話でない会話は閉じない)。
	// 村人「話す」ヒントと村の案内ヒントも遷移先へ残さない
	// (近接判定が次の場面で出し直す)。
	if (window.villageDialogueActive && typeof window.resetVillageDialogueForSaveRestore === "function") {
		window.resetVillageDialogueForSaveRestore();
		closed++;
	}
	// 2026/12/29修正(周LF): エンディングの食卓会話も会話ボックスのため
	// 走査対象外で、記念撮影・ロール表示中の畳み(下記・周JL)では届かず、
	// 掃除が食卓会話中に走ると残りの行と終了処理(記念撮影→ロール→
	// 島帰還)が遷移先で成立し得た。村会話と同じく、食卓会話の印が
	// 立っているときだけ所有者の畳みで終了処理なしに閉じる(予約は残り、
	// 次に島へ戻ったときに食卓から通常どおり流れる)。
	if (window.endingFeastDialogueActive && typeof window.foldEndingPhotoForSceneLeave === "function") {
		window.foldEndingPhotoForSceneLeave();
		closed++;
	}
	const villagerTalkHintEl = document.getElementById("villager-talk-hint");
	if (villagerTalkHintEl && villagerTalkHintEl.style.opacity !== "0") {
		villagerTalkHintEl.style.opacity = "0";
		villagerTalkHintEl.style.visibility = "hidden";
	}
	const villageTownHintEl = document.getElementById("village-town-hint");
	if (villageTownHintEl && villageTownHintEl.style.opacity !== "0") {
		villageTownHintEl.style.opacity = "0";
		villageTownHintEl.style.pointerEvents = "none";
	}
	// 2026/12/28修正(周IA): 回廊入口・祭壇共用の近接ヒント
	// (#corridor-talk-hint)も村人・村の案内ヒントと同じく走査対象外で、
	// 戦闘開始・ステージ選択・タイトル戻りの掃除でも残っていた
	// (島帰還・セーブ置き換え・祭壇パネルの周GX/GY/GFでは畳むのに、
	// 汎用掃除だけ漏れていた)。近接判定が次の場面で出し直す。
	const corridorTalkHintEl = document.getElementById("corridor-talk-hint");
	if (corridorTalkHintEl && corridorTalkHintEl.style.opacity !== "0") {
		corridorTalkHintEl.style.opacity = "0";
		corridorTalkHintEl.style.visibility = "hidden";
	}
	// 2026/12/29修正(周LD): 島NPC(タケオ・ドスン・ヌカタ・図鑑スタンド)の
	// 「話す/しらべる」ヒントも村人・村・回廊ヒントと同じく走査対象外で、
	// 戦闘開始・ステージ選択・タイトル戻りの掃除でも残っていた
	// (島の近接判定が止まる分岐では周GTで消すのに、汎用掃除だけ漏れて
	// いた)。消し方は島側の setIslandTalkHintVisible にそろえ、近接判定が
	// 次の場面で出し直す。
	for (const islandHintId of [
		"takeo-talk-hint",
		"dosun-talk-hint",
		"dexstand-talk-hint"
	]) {
		const islandHintEl = document.getElementById(islandHintId);
		if (!islandHintEl) continue;
		if (typeof window.setIslandTalkHintVisible === "function") {
			window.setIslandTalkHintVisible(islandHintEl, false);
		} else if (islandHintEl.style.opacity !== "0") {
			islandHintEl.style.opacity = "0";
			islandHintEl.style.visibility = "hidden";
		}
	}
	// 2026/12/28修正(周JD): 回廊入口確認と一緒に出ていた体験ガイドの
	// 指も汎用掃除で消す(戦闘開始の周FP・島帰還の周HXと同系統。
	// 所有印があるときだけ消えるため他案内の指は巻き添えにしない)。
	if (typeof window.corridorGuideHide === "function") {
		window.corridorGuideHide();
	}
	// 2026/12/26修正(周DP): 汎用確認以外の手前確認(食べる/ダイヤ)は
	// .modal-overlay ではなく走査対象外のため、場面遷移の掃除でも
	// 残っていた。どちらも「やめる」経路で畳む(食べない・使わない側
	// なので、遷移先で決定が成立することはない)。
	for (const [panelId, noButtonId] of [["eat-confirm-panel", "btn-eat-no"], ["diamond-confirm-panel", "btn-diamond-confirm-no"]]) {
		const panel = document.getElementById(panelId);
		if (!panel || !panel.style.display || panel.style.display === "none") continue;
		const noButton = document.getElementById(noButtonId);
		if (noButton) noButton.click();
		else panel.style.display = "none";
		closed++;
	}
	// 島メニューのプルダウンも遷移先へ開いたまま残さない。閉じた
	// パネル内のボタンへ焦点が残ると決定キーで隠れた入口が再押し
	// されるため、パネル内の焦点だけ外す(周CBの closeMenu と同じ)。
	const dropdownPanel = document.getElementById("island-menu-dropdown-panel");
	if (dropdownPanel && dropdownPanel.classList.contains("open")) {
		dropdownPanel.classList.remove("open");
		const dropdownToggle = document.getElementById("btn-island-menu-toggle");
		if (dropdownToggle) dropdownToggle.classList.remove("open");
		const active = document.activeElement;
		if (active && dropdownPanel.contains(active) && typeof active.blur === "function") {
			active.blur();
		}
		closed++;
	}
	// 2026/12/26修正(周DS): デコ編集中のまま場面遷移すると、配置・
	// ピッカー・ツールバー(z-hud)が戦闘・ステージ選択画面(z-screen)の
	// 上に残り、遷移先で家具配置・撤去・購入導線が成立していた
	// (デコ中に島メニューから協力/アリーナ/対戦へ入る経路)。
	// 通常の「おわる」と同じ終了処理で畳む。保存完了トーストは
	// この後のトースト消去で遷移先へ持ち越さない。
	if (typeof decorationModeActive !== "undefined" && decorationModeActive && typeof window.setDecorationMode === "function") {
		window.setDecorationMode(false);
		closed++;
	} else if (typeof window.resetDecorationStateForSaveRestore === "function" && [
		"decoration-picker-panel",
		"decoration-rotate-panel",
		"decoration-editor-toolbar",
		"decoration-guide"
	].some((id) => {
		const el = document.getElementById(id);
		return !!el && !!el.style.display && el.style.display !== "none";
	})) {
		// 2026/12/28修正(周HQ): モードだけ落ちてピッカー・配置パネル・
		// ツールバーが残った状態では上の終了処理が走らず、遷移先の上で
		// 配置確定・取消・購入導線のボタンが生きていた(セーブ置き換えの
		// 周DS残留畳みと同系統)。残留表示があるときだけ同じ畳みを通す。
		window.resetDecorationStateForSaveRestore();
		closed++;
	}
	const toast = document.getElementById("toast");
	if (toast && toast.style.opacity !== "0") {
		toast.style.opacity = "0";
		toast.classList.remove("suspense");
	}
	// 2026/12/26修正(周DT): 悪夢ピエロの登場幕は .modal-overlay ではなく
	// 走査対象外のため、登場演出中に戦闘が割り込むと赤い幕とタイトルが
	// 戦闘画面の手前に残っていた(登場タイマーは戦闘中は保留される)。
	// 幕だけ閉じ、登場の続き(会話・おにごっこ開始)は従来どおり
	// 戦闘後にタイマーで再開する。
	const nightmareCurtain = document.getElementById("nightmare-curtain");
	if (nightmareCurtain && nightmareCurtain.classList.contains("open")) {
		nightmareCurtain.classList.remove("open");
		closed++;
	}
	// 2026/12/27修正(周GY): 試練の祭壇の案内パネル(#altar-info)は
	// .modal-overlay ではなく走査対象外で、z-hud のため島・ステージ選択・
	// タイトルより手前に残っていた。場面遷移の掃除でも自身の畳み経路で
	// 消す(祭壇へ入り直せば近接判定が出し直す。表示内容・判定は不変)。
	const altarInfoPanel = document.getElementById("altar-info");
	if (altarInfoPanel && altarInfoPanel.style.display === "block" && altarInfoPanel.style.opacity !== "0") {
		if (typeof window.hideAltarInfoPanel === "function") {
			window.hideAltarInfoPanel();
		} else {
			altarInfoPanel.style.opacity = "0";
			altarInfoPanel.style.visibility = "hidden";
		}
		closed++;
	}
	// 2026/12/27修正(周GQ): 釣りのあわせリング(#fishing-ring-modal)は
	// .modal-overlay ではなく走査対象外で、z-index もタイトル・戦闘・
	// ステージ選択より上のため、場面遷移の掃除でも残り、遷移先の上で
	// 時間切れ・タップ成功の決着が成立していた。表示だけ消すと制限
	// 時間タイマーと決着が残るため、島・迷宮・海のうちあわせ中の釣り
	// の中断として畳む(待ち・釣果演出は保留/表示のまま。どれも
	// あわせ中でない stale な表示だけなら表示を消す)。
	const fishingRingModal = document.getElementById("fishing-ring-modal");
	if (fishingRingModal && fishingRingModal.style.display === "block") {
		let fishingCancelled = false;
		for (const hookName of [
			"cancelIslandFishingBiteForSceneLeave",
			"cancelMazeFishingBiteForSceneLeave",
			"cancelSeaFishingBiteForSceneLeave"
		]) {
			const hook = window[hookName];
			if (typeof hook === "function" && hook()) fishingCancelled = true;
		}
		if (!fishingCancelled) fishingRingModal.style.display = "none";
		closed++;
	}
	// 2026/12/27修正(周HA): 島のどうぐや画面(#shop-screen)は全画面の
	// 画面(z-screen)で .modal-overlay ではなく走査対象外のため、協力
	// 戦闘開始・ステージ選択・タイトル戻りの掃除でも残り、店画面が
	// 遷移先の手前に残っていた(周GR残件)。通常の閉店は島BGM・島
	// オーバーレイを戻して遷移先を上書きするため、戻さない専用の
	// 場面離脱畳み(closeItemShopForSceneLeave)を通す。
	const itemShopScreen = document.getElementById("shop-screen");
	if (itemShopScreen && itemShopScreen.style.display === "block") {
		if (typeof window.closeItemShopForSceneLeave === "function") {
			window.closeItemShopForSceneLeave();
		} else {
			itemShopScreen.style.display = "none";
		}
		closed++;
	}
	// 2026/12/28修正(周HY): 合成店画面(#fusion-shop-screen)も全画面
	// (z-screen)で走査対象外のため、演出モーダルだけ畳まれて店画面が
	// 遷移先の手前に残っていた(どうぐや周HAの横展開)。通常の退店は
	// 島オーバーレイ・島BGMを戻して遷移先を上書きするため、戻さない
	// 専用の場面離脱畳み(closeFusionShopForSceneLeave)を通す。
	const fusionShopScreen = document.getElementById("fusion-shop-screen");
	if (fusionShopScreen && fusionShopScreen.style.display === "block") {
		if (typeof window.closeFusionShopForSceneLeave === "function") {
			window.closeFusionShopForSceneLeave();
		} else {
			fusionShopScreen.style.display = "none";
		}
		closed++;
	}
	// 2026/12/28修正(周JQ): ダイヤ店画面(#diamond-shop-screen)も全画面
	// (z-screen)で走査対象外のため、どうぐや(周HA)・合成店(周HY)は
	// 畳まれるのにダイヤ店だけ遷移先の手前に残り、購入確認・クイズ・
	// ジャンケンが遷移先の上で成立し得た。通常の閉店は島オーバーレイ・
	// 島BGM・モバイル操作を戻して遷移先を上書きするため、戻さない
	// 専用の場面離脱畳み(closeDiamondShopForSceneLeave)を通す。
	const diamondShopScreen = document.getElementById("diamond-shop-screen");
	if (diamondShopScreen && diamondShopScreen.style.display === "block") {
		if (typeof window.closeDiamondShopForSceneLeave === "function") {
			window.closeDiamondShopForSceneLeave();
		} else {
			diamondShopScreen.style.display = "none";
		}
		closed++;
	}
	// 2026/12/05 追加: レベルアップ表示(#stat-change-overlay)も遷移に持ち越さない。
	// この要素は上の走査セレクタ(.modal-overlay等)に含まれないため、ここで明示的に消す。
	if (typeof window.hideStatChangeOverlay === "function") window.hideStatChangeOverlay();
	for (const el of getOverlayScanElements()) {
		const e = el;
		if (!isOverlayElementVisible(e)) continue;
		// 2026/12/28修正(周IR): 料理・ごはん選択は managed のため表示だけ
		// 消されていたが、料理演出の完了処理(材料消費・弁当追加・会話・保存)が
		// 遷移先で成立していた。所有者の畳み(タイマー取消・完了処理なし)を通す。
		if (e.id === "cooking-modal" || e.id === "meal-select-modal") {
			if (typeof window.foldCookingStateForSceneLeave === "function") {
				window.foldCookingStateForSceneLeave();
			} else {
				e.style.display = "none";
				managedModalIds.delete(e.id);
			}
			closed++;
			continue;
		}
		// 周IR: 図鑑台は「とじる」で開く前の曲へ戻し、やること帳・設定は
		// 島側へ焦点を戻すため、汎用掃除では遷移先の曲・焦点を上書きしていた。
		// 曲・焦点に触れない所有者の畳みを通す。
		if (e.id === "dexstand-modal" || e.id === "todo-modal" || e.id === "audio-settings-modal") {
			const hookName = e.id === "dexstand-modal" ? "foldDexStandForSceneLeave" : e.id === "todo-modal" ? "foldTodoBookForSceneLeave" : "gfxFoldSettingsForSceneLeave";
			if (typeof window[hookName] === "function") {
				window[hookName]();
			} else if (e.id === "audio-settings-modal") {
				e.classList.remove("show");
				e.setAttribute("aria-hidden", "true");
			} else {
				e.style.display = "none";
			}
			closed++;
			continue;
		}
		if (e.id && managedModalIds.has(e.id)) {
			closeModal(e.id);
			closed++;
			continue;
		}
		// 2026/12/26修正(周DS): 着せ替えは表示だけ消すとプレビューの
		// rAF・WebGLコンテキストと完了処理(島着せ替えの保存/新規開始の
		// 導入)が残るため、自身の畳み経路を通す(完了処理は呼ばない)。
		if (e.id === "appearance-modal" && typeof window.resetAppearanceStateForSaveRestore === "function") {
			window.resetAppearanceStateForSaveRestore();
			closed++;
			continue;
		}
		// 2026/12/27修正(周GK): ステータス画面は display を直接消すと
		// キー処理と続き(onDone)が残り、次の場面で決定キーを押すと旧画面の
		// 続き(一覧再描画・勝利リザルト進行)が成立していた。続きを呼ばない
		// 畳み経路(cancelDenpaStatusModalForSaveRestore)を通す。
		if (e.id === "denpa-status-modal") {
			if (typeof window.cancelDenpaStatusModalForSaveRestore === "function") {
				window.cancelDenpaStatusModalForSaveRestore();
			} else {
				e.style.display = "none";
			}
			closed++;
			continue;
		}
		// 屋台モーダルは display を直接消すと marketStallOpen / dialogueOpen が
		// 残るため、自身の畳み経路を通す。
		// 2026/12/27修正(周HR): 掃除では閉店フェード中の見えない表示も残さない
		// よう即時畳みで呼ぶ(通常閉店のフェードは従来どおり)。
		// 2026/12/28修正(周IL): 通常の閉じ経路だとラッシュ中は中断の完了処理
		// (トースト・103の案内文の上書き)が遷移先で走るため、どうぐや(周HA)
		// と同じ場面離脱畳みで完了処理なしに畳む。
		if (e.id === "market-stall-modal") {
			if (typeof window.closeMarketStallModalForSceneLeave === "function") {
				window.closeMarketStallModalForSceneLeave();
			}
			// 2026/12/28修正(周HW): 閉店フェード中は所有者の閉じが早期returnし、
			// 不可視の表示(flex)が遷移先へ残って焦点範囲・時間停止の対象に
			// なっていた。場面遷移ではどうぐや(周HA)と同じく即時に畳む
			// (再開店時の畳みタイマーは開店印で守られるため次回表示は不変)。
			if (e.style.display !== "none") {
				e.style.display = "none";
				e.style.opacity = "0";
				e.style.pointerEvents = "none";
			}
			closed++;
			continue;
		}
		// 村の店も display を直接消すと vtShopOpen / 購入確認が残るため、
		// 自身の閉じ経路(購入確認の取消つき)を通す(周BG)。
		if (e.id === "village-shop-modal" && typeof window.vtCloseShop === "function") {
			window.vtCloseShop();
			// 周HW: 村の店も閉店フェードの表示を遷移先へ残さない(屋台と統一。
			// 購入確認の取消・焦点外しは所有者の閉じで済んでいる)。
			if (e.style.display !== "none") {
				e.style.display = "none";
				e.style.opacity = "0";
				e.style.pointerEvents = "none";
			}
			closed++;
			continue;
		}
		// ピエロ劇場は display を直接消すとキー入力リスナー・rAF が残るため、
		// 必ず所有者の閉じ経路を通す(投げる前ならイベント未消費)。
		// 2026/12/29修正(周NB): 「やめる」と同じ経路では投げた後
		// (throw/result)に周AXのキャンセル不可で閉じず遷移先の手前に
		// 残ったため、結果を捨てずに畳む場面離脱専用経路を通す。
		if (e.id === "clown-theater-modal" && typeof window.foldClownTheaterForSceneLeave === "function") {
			window.foldClownTheaterForSceneLeave();
			closed++;
			continue;
		}
		// 2026/12/26修正(周BZ): 実習は「とばす」を押すと済み扱いになって本番
		// (捕獲・ラップ判定・期限探し)へ進んでしまうため、掃除では必ず
		// キャンセル経路(済みにしない・本番を消費しない)で閉じる。
		if (e.classList.contains("fridge-practice-overlay") || e.classList.contains("fridge-wrap-overlay")) {
			const cancelPractice = e.__practiceCancel;
			if (typeof cancelPractice === "function") cancelPractice();
			else e.remove();
			closed++;
			continue;
		}
		// 2026/12/26修正(周CO): 戦闘メニューはパネルだけ消すと背景
		// (#battle-menu-backdrop)が残るため、自身の閉じ経路を通す。
		if (e.id === "battle-menu-panel") {
			if (typeof window.closeBattleMenu === "function") {
				window.closeBattleMenu();
			} else {
				e.style.display = "none";
				const backdrop = document.getElementById("battle-menu-backdrop");
				if (backdrop) backdrop.style.display = "none";
			}
			closed++;
			continue;
		}
		// お宝引き上げは display を直接消すと sailSalvageOpen とrAFが残り
		// 操船入力が止まったままになるため、「やめる」と同じ閉じ経路を通す。
		if (e.id === "sail-salvage-overlay") {
			if (typeof window.sailSalvageClose === "function") {
				window.sailSalvageClose(false);
			} else {
				const cancelBtn = e.querySelector("#sail-salvage-cancel");
				if (cancelBtn) cancelBtn.click();
				else e.style.display = "none";
			}
			closed++;
			continue;
		}
		// 2026/12/28修正(周JL): エンディング・記念撮影は閉じボタンを押すと
		// 続き(スタッフロール・島帰還)と見終わった記録が遷移先で成立して
		// いたため、結果・発表モーダルの周IDと同じく続きなしの所有者畳みを
		// 通す(予約は残り、次に島へ戻ったときに通常どおり流れる)。
		if (e.id === "ending-overlay" || e.id === "feast-photo-overlay") {
			if (typeof window.foldEndingPhotoForSceneLeave === "function") {
				window.foldEndingPhotoForSceneLeave();
			} else {
				e.remove();
			}
			closed++;
			continue;
		}
		// 周JL: 3Dビューアも汎用の「とじる押し」ではなく所有者の閉じ経路を
		// 直接通す(閉じるボタンは会話・確認の裏で弾くため、掃除が押すと
		// 会話中の遷移でビューアだけ残り得た。レンダラー破棄・期限探し
		// バーの片付け・自動回転の復帰は所有者経路のまま)。
		if (e.id === "dex-viewer-modal") {
			if (typeof window.closeDex3DViewer === "function") {
				window.closeDex3DViewer();
			} else {
				e.style.display = "none";
			}
			closed++;
			continue;
		}
		// 2026/12/27修正(周FQ): 機能別画面(お知らせ・プレゼント・ご意見箱)は
		// hidden属性で開閉する。display だけ消すと hidden=false のまま残り、
		// 「閉じた」判定と食い違って取得応答で見ていないお知らせが既読化
		// されていた。自身の閉じ経路と同じく hidden で閉じる。
		if (e.classList.contains("online-feature-overlay")) {
			// 2026/12/28修正(周JX): 所有者の場面離脱畳みを通し、受け取り・
			// 送信POST中の応答トーストが遷移先へ漏れないようにする
			// (付与・送信自体は成立させる)。
			if (typeof window.foldOnlineFeatureForSceneLeave === "function") {
				window.foldOnlineFeatureForSceneLeave(e.id);
			} else {
				e.hidden = true;
				e.style.display = "";
			}
			closed++;
			continue;
		}
		// 2026/12/27修正(周GO): 協力ロビーは閉じボタンを汎用の拾い方で
		// 見つけられず表示だけ消えて接続・セッションが残り、部屋コード対戦は
		// とじるボタン経由で確認ダイアログが次の場面に開いて画面も閉じ
		// なかった。どちらも確認を挟まない自身の閉じ経路で畳む
		// (みんなと対戦の data-close と同じ作法)。
		if (e.id === "coop-modal") {
			if (typeof window.coopCloseForSceneTransition === "function") {
				window.coopCloseForSceneTransition();
			} else {
				e.hidden = true;
				e.style.display = "";
			}
			closed++;
			continue;
		}
		// 2026/12/27修正(周GU): 宝箱の戦利品ポップアップは「とじる」経由で
		// 閉じると閉じ処理(装備案内・ボス宝箱の帰還予約)が戦闘開始・
		// ステージ選択と同時に成立していた。自身の畳み(閉じ処理なし)を通す。
		if (e.id === "chest-loot-modal" && typeof window.foldChestLootPopup === "function") {
			window.foldChestLootPopup();
			closed++;
			continue;
		}
		// 周GU: 隠し部屋クイズは表示だけ消すと dialogueOpen ロックと
		// quizOpen が残り、次場面の探索が止まったままになり得た。
		// 隠し部屋のクイズが開いているときだけ自身の畳みを通し、
		// 回廊・ペア返事など他所の共有クイズは従来どおり下の経路に任せる。
		if (e.id === "shrine-quiz-modal" && typeof window.foldHiddenRoomQuizIfOpen === "function" && window.foldHiddenRoomQuizIfOpen()) {
			closed++;
			continue;
		}
		// 2026/12/27修正(周GR): お絵かきは「とじる」クリックで閉じると、
		// 描きかけがあるとき確認ダイアログが遷移先で開いてモーダルが次場面へ
		// 残り、AI待ち中は無効化された「とじる」へのクリックが空振りして
		// モーダルが戦闘の上に残り遅延応答で加入・紹介会話が成立し得た。
		// 導入(とじる非表示)は display:none を直接書かれ、inline display が
		// 残って次回以降見えなくなっていた。畳み経路(コールバック破棄・
		// 世代送り・編集ロック解除)を通す。加入済み・使用済み印・解放条件は
		// 不変で、描きかけは消費されず描き直せる(着せ替えの周DSと同系統)。
		if (e.id === "ally-draw-modal") {
			if (typeof window.resetDrawAllyStateForSaveRestore === "function") {
				window.resetDrawAllyStateForSaveRestore();
			} else {
				e.classList.remove("show");
			}
			closed++;
			continue;
		}
		if (e.classList.contains("pvp-overlay")) {
			if (typeof window.pvpCloseForSceneTransition === "function") {
				window.pvpCloseForSceneTransition();
			} else {
				e.hidden = true;
			}
			closed++;
			continue;
		}
		// 2026/12/27修正(周GR): 合成演出も結果前の「とじる」は隠れた結果枠の
		// 中にあり display:none を直接書かれ、inline display が残って次回以降
		// 見えなくなるうえ、演出タイマーと確定処理が残って隠れた「とじる」へ
		// 焦点が移っていた。専用の場面離脱畳み(タイマー取消・確定は1回だけ
		// 実行してセーブを落とさない)を通す。
		if (e.id === "fusion-reveal-modal") {
			if (typeof window.closeFusionRevealForSceneLeave === "function") {
				window.closeFusionRevealForSceneLeave();
			} else {
				e.classList.remove("show");
			}
			closed++;
			continue;
		}
		// 2026/12/27修正(周GV): 図鑑は詳細表示中だと「とじる」が隠れた
		// 一覧箱の中にあり offsetParent が無く、汎用経路で display:none を
		// 直接書かれて詳細箱が flex のまま残っていた(不可視の詳細が
		// Escapeを奪う)。自身の閉じ経路で詳細箱ごと畳む。
		if (e.id === "dex-modal") {
			if (typeof window.closeDexModal === "function") {
				window.closeDexModal();
			} else {
				e.style.display = "none";
			}
			closed++;
			continue;
		}
		// 2026/12/28修正(周HU): 編成画面はそうび画面(equipment-mode)だと
		// 「とじる」がCSSで消え、汎用経路では表示だけ消えて開く前のBGMの
		// 記録・探索ロック・そうび画面の見た目が次の場面へ残っていた。
		// 所有者の畳み経路(開く前のBGMへ戻す通常の閉じ方と共通)を通す。
		if (e.id === "party-modal") {
			if (typeof window.closePartyModalForSceneLeave === "function") {
				window.closePartyModalForSceneLeave();
			} else {
				e.style.display = "none";
			}
			closed++;
			continue;
		}
		// 2026/12/27修正(周HE): 必殺なぞり・ゲームオーバーは閉じるボタンが
		// 無く、汎用経路で inline display:none を書かれると次回 .show を
		// 付けても出なくなり、なぞりの制限時間・ゲームオーバーの帰還予約も
		// 遷移先で成立していた。所有者の畳み経路を通す。
		if (e.id === "finisher-draw-overlay" || e.id === "game-over-overlay") {
			const hookName = e.id === "finisher-draw-overlay" ? "foldFinisherDrawForSceneLeave" : "foldGameOverForSceneLeave";
			if (typeof window[hookName] === "function") {
				window[hookName]();
			} else {
				e.classList.remove("show");
				e.style.display = "";
			}
			closed++;
			continue;
		}
		// 2026/12/28修正(周HV): 引き継ぎ系ダイアログ(cloud-dialog-overlay)は
		// 汎用の「-close」押し・表示だけ消す経路では畳めなかった。練習は
		// 「とばす」が成立して発行確認が遷移先で開き、コード表示は
		// 未チェックで無効な「とじる」が空振りして残り、「-close」の無い
		// 案内・入力・表示名・更新案内は表示だけ消えてキー処理と
		// 「開いている」印が残っていた。所有者の場面離脱畳み
		// (決定を成立させず要素ごと閉じる)を通す。
		if (e.classList.contains("cloud-dialog-overlay")) {
			const foldCloudDialog = e.__cloudDialogSceneLeave;
			if (typeof foldCloudDialog === "function") foldCloudDialog();
			else e.remove();
			closed++;
			continue;
		}
		// 2026/12/28修正(周ID): 結果・発表モーダル(勝利リザルト・進化・
		// 図鑑新規登録・ステージクリア結果)は「とじる/つぎへ」が続き
		// (進化演出・次の発表・帰還・後処理)を持つため、汎用の
		// 「とじる押し」では続きが遷移先で成立し、進化は閉じるボタンが
		// 出る前だと表示だけ消えて変身タイマーと続きが残っていた。
		// セーブ置き換えの畳み(周DI/FU)と同じく続きを呼ばずに畳む
		// 所有者経路を通す。報酬・経験値・進化・登録は決着時点で
		// 付与済みで、消えるのは表示と控えだけ。
		if (e.id === "battle-victory-modal" || e.id === "evolution-modal" || e.id === "dex-new-registration" || e.id === "stage-clear-modal") {
			if (typeof window.foldBattleResultModalsForSceneLeave === "function") {
				window.foldBattleResultModalsForSceneLeave();
			} else {
				e.style.display = "none";
				e.style.opacity = "";
				e.style.pointerEvents = "";
				e._pendingOnClose = null;
			}
			closed++;
			continue;
		}
		// 周ID: 釣果カットインも「つづける」でレシピ通知・鮮度の案内・
		// 続きが走るため、汎用の「とじる押し」で遷移先へ持ち込まない
		// (周GQで「釣果演出は表示のまま」としたが、汎用経路が閉じ
		// ボタンを押して続きまで成立させていた)。通知の行列は残し、
		// 次の釣果を閉じたときに通常どおり出す。
		if (e.id === "fish-catch-modal") {
			if (typeof window.foldFishCatchCutinForSceneLeave === "function") {
				window.foldFishCatchCutinForSceneLeave();
			} else {
				e.style.display = "none";
			}
			closed++;
			continue;
		}
		// 2026/12/29修正(周LC): もちものの「とじる」も手前判定つきになったため、
		// 汎用のとじる押しでは会話・他画面と重なった掃除でもちものだけ残り得た。
		// 所有者の畳み(対象選択ボタン・焦点ごと)を通す(編成周HUと同系統)。
		if (e.id === "inventory-modal") {
			if (typeof window.closeInventoryModalForSceneLeave === "function") {
				window.closeInventoryModalForSceneLeave();
			} else {
				e.style.display = "none";
			}
			closed++;
			continue;
		}
		// 2026/12/28修正(周KX): 栄養メモの「とじる」は手前判定つきになったため、
		// 汎用のとじる押しでは会話・確認と重なった掃除でメモだけ残り得た。
		// 表示・焦点だけ畳む(内容は開くたび描き直す)。
		if (e.id === "nutrition-note-modal") {
			const active = document.activeElement;
			if (active && e.contains(active) && typeof active.blur === "function") active.blur();
			e.style.display = "none";
			closed++;
			continue;
		}
		// 2026/12/28修正(周JT): どうぐや(ダイヤ店)豆知識クイズは「とじる」
		// 経由で閉じると店の再描画とクイズタブへの焦点移動が遷移先で成立し、
		// 答えた直後は二度押し防止(周JT)で閉じられず次場面へ残っていた。
		// 表示・焦点だけ畳む(回数・報酬は答えた時点で保存済みで不変)。
		if (e.id === "shop-quiz-modal") {
			const active = document.activeElement;
			if (active && e.contains(active) && typeof active.blur === "function") active.blur();
			e.style.display = "none";
			closed++;
			continue;
		}
		// 周ID: 戦利品キューは「つぎへ」しか無く汎用経路では表示だけ
		// 消えてキューの続き(onclick)が残っていた。続きを呼ばずに畳む。
		if (e.id === "loot-reveal-modal") {
			const nextBtn = document.getElementById("btn-loot-reveal-next");
			if (nextBtn) nextBtn.onclick = null;
			e.style.display = "none";
			e.style.opacity = "";
			e.style.pointerEvents = "";
			closed++;
			continue;
		}
		const closeBtn = e.querySelector("button[id$=\"-close\"], [data-close], .modal-close");
		if (closeBtn && closeBtn.offsetParent !== null) {
			closeBtn.click();
			closed++;
			continue;
		}
		if (e.classList.contains("pvp-overlay")) e.hidden = true;
		else if (e.classList.contains("show")) {
			// 周HE: show クラスで表示する画面へ inline display:none を残すと
			// 次回 show を付けても見えなくなる。クラスを外し inline も消して
			// CSS の既定(非表示)へ戻す。
			e.classList.remove("show");
			e.style.display = "";
		} else {
			e.style.display = "none";
		}
		closed++;
	}
	// 2026/12/27修正(周GO): 掃除で閉じた画面の中に焦点が残ると、決定キーで
	// 隠れたボタンが再押しされ得た(周FFの置き換え時と同じ横展開)。
	// 見えている要素の焦点は触らない。
	if (typeof blurHiddenFocusedElement === "function") blurHiddenFocusedElement();
	return closed;
}
window.isPortraitOrientationBlocked = isPortraitOrientationBlocked;
window.isAnyOverlayVisible = isAnyOverlayVisible;
window.closeAllVisibleOverlays = closeAllVisibleOverlays;
/**
* 2026/12/27修正(周FF): 焦点が隠れた要素(display:none /
* visibility:hidden / hidden / 無効)の中に残っていたら外す。
* セーブ置き換えの畳みは画面ごとに焦点外しを持つものと持たない
* ものがあり、確認ダイアログの焦点戻しも相まって、隠れたボタンへ
* 決定キーが当たる残り方があった。共通入口の最後(音の畳みの前)で
* 一括して外す。見えている要素の焦点(設定画面の中など)は触らない。
*/
function blurHiddenFocusedElement() {
	const active = document.activeElement;
	if (!active || active === document.body || typeof active.blur !== "function") return;
	const rendered = typeof window.isFocusReturnTargetRendered === "function" ? window.isFocusReturnTargetRendered(active) : document.contains(active);
	if (!rendered) active.blur();
}
window.blurHiddenFocusedElement = blurHiddenFocusedElement;
/**
* 会話ウィンドウが開いているか。会話は他の入力をブロックする設計
* (--z-confirm=70 でモーダルより手前) のため、島メニューや機能別画面の
* 入口は会話中には開かないようにする (2026/12/08 重なり不具合の修正)。
* 判定は story.ts が同期する dialogueOpen フラグを正とする。
*/
function isDialogueOpenNow() {
	if (typeof dialogueOpen !== "undefined" && dialogueOpen) return true;
	if (window.dialogueOpen) return true;
	return false;
}
window.isDialogueOpenNow = isDialogueOpenNow;
/* ---------------------------------------------------------
モーダル全般のフォーカス管理 (2026/12/25 周AB)
確認ダイアログ・設定・引き継ぎ等は個別に「開いたら中へ移す/Tabを
中で循環させる/閉じたら戻す」を持っていたが、図鑑・もちもの・
パーティ・冷蔵庫(ボックス)・弁当・店・協力ロビー等は開いても
フォーカスが背後のボタンに残り、Tabで背後の画面へ抜けて押せた。
ここでは見えているオーバーレイ/店・ステージ選択画面を共通の
フォーカス範囲として扱い、開閉の遷移だけを監視してそろえる。
- 開いたら中へ移す。ただし「とじる/自動そうび/購入/クイズの答え」
等へ当てると決定キーの誤操作になる画面は、入れ物自体
(tabindex=-1)へ移し、決定キーは何も実行しない。Tabで初めて
中の要素へ進む。「つぎへ」だけが主操作の結果画面はそのボタンへ。
- Tabは一番手前の範囲の中だけで循環させる。
- 閉じたら開く前の場所へ戻す。開いたボタンが閉じたメニューの中
等で見えていない島メニュー由来の画面は、メニュートグルへ戻す
(周AAのあそびかた/やること帳と同じ)。店・ステージ選択画面は
島へ戻った直後の決定キーの意味を変えないよう、戻さず外す。
- 自前の管理を持つ設定・引き継ぎダイアログと、手前の確認
パネル(汎用/食べる/ダイヤ)・会話内クイズのキー操作には
割り込まない(安全側の初期選択を守る)。
--------------------------------------------------------- */
const FOCUS_SCOPE_SELECTOR = OVERLAY_SCAN_SELECTOR + ", #shop-screen, #diamond-shop-screen, #fusion-shop-screen" + ", #stage-select-screen, #ex-stage-select-screen" + ", #coop-result-panel, #coop-disconnect-panel" + ", #error-recovery-overlay, #webgl-context-lost-overlay" + ", #cloud-maintenance-overlay";
const FOCUS_SCREEN_IDS = new Set([
	"shop-screen",
	"diamond-shop-screen",
	"fusion-shop-screen",
	"stage-select-screen",
	"ex-stage-select-screen"
]);
// 「つぎへ/うけとる」だけが主操作で、決定キーが当たっても安全な結果画面
const FOCUS_PRIMARY_BUTTON_IDS = {
	"battle-victory-modal": "btn-battle-victory-close",
	"evolution-modal": "btn-evolution-close",
	"fish-catch-modal": "btn-fish-catch-close",
	"loot-reveal-modal": "btn-loot-reveal-next",
	"stage-clear-modal": "btn-stage-clear-close",
	"chest-loot-modal": "btn-chest-loot-close",
	"shrine-result-modal": "btn-shrine-result-close",
	"fusion-reveal-modal": "btn-fusion-reveal-close",
	"dex-new-registration": "btn-dex-new-registration-close",
	"daily-notice-modal": "btn-daily-notice-ok",
	"minimap-zoom-overlay": "btn-minimap-zoom-close",
	"stage-unlock-reveal-modal": "btn-stage-unlock-reveal-close",
	"denpa-status-modal": "btn-denpa-status-next",
	"login-bonus-modal": "btn-login-bonus-claim",
	"sea-area-notice-modal": "btn-sea-area-notice-close"
};
// 島メニューから開く画面。開いたボタンが見えなくなっていたら
// 閉じたあとの戻り先は島メニューのトグルにする
const FOCUS_RETURN_TO_ISLAND_TOGGLE_IDS = new Set([
	"dex-modal",
	"party-modal",
	"inventory-modal",
	"todo-modal",
	"help-modal",
	"cooking-modal",
	"meal-select-modal",
	"nutrition-note-modal",
	"dexstand-modal",
	"ally-draw-modal",
	"coop-modal",
	"arena-modal",
	"appearance-modal",
	"ship-parts-modal",
	"sea-chart-modal"
]);
const focusScopeWasVisible = new Map();
const focusScopePreviouslyFocused = new Map();
let focusScopeObserver = null;
function isFocusScopeVisible(el) {
	const e = el;
	if (FOCUS_SCREEN_IDS.has(e.id)) return e.style.display === "block";
	// 2026/12/26修正(周CO): 協力の結果・切断パネルは戦闘クロームの中に
	// あり、親が隠れている間もパネル自体の display は flex のまま残る。
	// 親が隠れている間は見えていないものとして扱う(島のTabを奪わない)。
	if (e.classList.contains("coop-result-panel")) {
		if (!isOverlayElementVisible(e)) return false;
		let node = e.parentElement;
		while (node && node !== document.body) {
			if (node.style && node.style.display === "none") return false;
			node = node.parentElement;
		}
		return true;
	}
	return isOverlayElementVisible(e);
}
function isOwnManagedFocusScope(el) {
	const e = el;
	return e.id === "audio-settings-modal" || e.classList.contains("cloud-dialog-overlay");
}
function isFrontConfirmPanelOpen() {
	if (window.confirmDialogOpen) return true;
	for (const id of [
		"generic-confirm-panel",
		"eat-confirm-panel",
		"diamond-confirm-panel"
	]) {
		const panel = document.getElementById(id);
		if (panel && panel.style.display && panel.style.display !== "none") return true;
	}
	return false;
}
function isElementRendered(el) {
	if (!document.contains(el)) return false;
	let node = el;
	while (node && node !== document.body) {
		if (typeof getComputedStyle === "function") {
			try {
				const cs = getComputedStyle(node);
				if (cs.display === "none" || cs.visibility === "hidden") return false;
			} catch (err) {}
		}
		node = node.parentElement;
	}
	if (typeof el.getClientRects === "function") return el.getClientRects().length > 0;
	return true;
}
function focusableElementsIn(scope) {
	return Array.from(scope.querySelectorAll("button:not(:disabled), input:not(:disabled), select:not(:disabled)," + " textarea:not(:disabled), summary, a[href], [tabindex]:not([tabindex=\"-1\"])")).filter((el) => isElementRendered(el) || el === document.activeElement);
}
function topmostVisibleFocusScope() {
	let top = null;
	let topZ = -Infinity;
	for (const el of Array.from(document.querySelectorAll(FOCUS_SCOPE_SELECTOR))) {
		if (!isFocusScopeVisible(el)) continue;
		let z = 0;
		if (typeof getComputedStyle === "function") {
			try {
				const parsed = parseInt(getComputedStyle(el).zIndex, 10);
				if (!Number.isNaN(parsed)) z = parsed;
			} catch (err) {}
		}
		// 同じzならDOMで後ろにあるものが手前
		if (z >= topZ) {
			top = el;
			topZ = z;
		}
	}
	return top;
}
function focusScopeContainer(scope) {
	if (!scope.getAttribute("tabindex")) scope.setAttribute("tabindex", "-1");
	scope.style.outline = "none";
	scope.focus({ preventScroll: true });
}
function handleFocusScopeOpened(scope) {
	const active = document.activeElement;
	focusScopePreviouslyFocused.set(scope, active && active !== document.body && !scope.contains(active) ? active : null);
	if (isOwnManagedFocusScope(scope)) return;
	if (isFrontConfirmPanelOpen() || window.dialogueChoiceOpen) return;
	if (active && scope.contains(active)) return;
	const tag = active && active.tagName ? active.tagName.toLowerCase() : "";
	if (tag === "input" || tag === "textarea" || tag === "select") return;
	if (topmostVisibleFocusScope() !== scope) return;
	const primaryId = FOCUS_PRIMARY_BUTTON_IDS[scope.id];
	const primary = primaryId ? document.getElementById(primaryId) : null;
	// 2026/12/27修正(周GM): 無効な主ボタン(受け取り済み表示の
	// 「うけとる」等)へ焦点を移そうとすると焦点が背後に残り、
	// 決定キーで背後の画面を操作できた。無効なら入れ物へ寄せる。
	if (primary && scope.contains(primary) && !primary.disabled && isElementRendered(primary)) {
		primary.focus({ preventScroll: true });
		return;
	}
	focusScopeContainer(scope);
}
function handleFocusScopeClosed(scope) {
	const prev = focusScopePreviouslyFocused.get(scope) || null;
	focusScopePreviouslyFocused.delete(scope);
	if (isOwnManagedFocusScope(scope)) return;
	const active = document.activeElement;
	// 閉じる側が既に戻り先へ移している(あそびかた等)なら上書きしない
	if (active && active !== document.body && !scope.contains(active)) return;
	if (FOCUS_SCREEN_IDS.has(scope.id)) {
		// 2026/12/26修正(周BT): 試練画面を閉じてステージ選択へ戻るような
		// 「下にまだ画面がある」閉じ方では、焦点を外したままにせず下の画面の
		// 入れ物へ移す(決定キーは何も実行しない)。下が無いときは従来どおり
		// 外し、島へ戻った直後の決定キーの意味を変えない。
		const underScreen = topmostVisibleFocusScope();
		if (underScreen && underScreen !== scope && !isOwnManagedFocusScope(underScreen)) {
			focusScopeContainer(underScreen);
			return;
		}
		if (active && scope.contains(active)) active.blur();
		return;
	}
	// 2026/12/26修正(周DP): 手前に別の画面が残っているときは、戻り先が
	// その画面の中にある場合だけ戻す。戻り先が手前の画面の外(島メニュー
	// トグル等)だと、焦点が手前の画面から抜けて背後を操作できていた
	// (下の画面だけがセーブ置き換えの畳み等で閉じる経路)。その場合は
	// 手前の画面の入れ物へ寄せる(決定キーは何も実行しない)。
	const under = topmostVisibleFocusScope();
	if (under && under !== scope) {
		if (prev && under.contains(prev) && isElementRendered(prev)) {
			prev.focus({ preventScroll: true });
			return;
		}
		focusScopeContainer(under);
		return;
	}
	if (prev && !scope.contains(prev) && isElementRendered(prev)) {
		prev.focus({ preventScroll: true });
		return;
	}
	if (FOCUS_RETURN_TO_ISLAND_TOGGLE_IDS.has(scope.id) || scope.classList.contains("online-feature-overlay")) {
		const toggle = document.getElementById("btn-island-menu-toggle");
		const islandOverlay = document.getElementById("island-overlay");
		if (toggle && islandOverlay && islandOverlay.style.display !== "none" && isElementRendered(toggle)) {
			toggle.focus({ preventScroll: true });
			return;
		}
	}
	if (active && scope.contains(active)) active.blur();
}
function syncFocusScopeVisibility(scope) {
	const visible = isFocusScopeVisible(scope);
	const was = focusScopeWasVisible.get(scope);
	if (was === visible) return;
	focusScopeWasVisible.set(scope, visible);
	if (was === undefined) return;
	if (visible) handleFocusScopeOpened(scope);
	else handleFocusScopeClosed(scope);
}
function registerFocusScope(scope) {
	if (focusScopeWasVisible.has(scope)) return;
	focusScopeWasVisible.set(scope, isFocusScopeVisible(scope));
	if (focusScopeObserver) {
		focusScopeObserver.observe(scope, {
			attributes: true,
			attributeFilter: [
				"style",
				"class",
				"hidden"
			]
		});
	}
}
function initModalFocusManagement() {
	if (typeof document === "undefined" || !document.body || typeof document.querySelectorAll !== "function") return;
	if (typeof MutationObserver !== "undefined") {
		focusScopeObserver = new MutationObserver((mutations) => {
			for (const mutation of mutations) {
				if (mutation.type === "attributes") {
					syncFocusScopeVisibility(mutation.target);
				} else if (mutation.type === "childList") {
					mutation.addedNodes.forEach((node) => {
						const el = node;
						if (!el || typeof el.querySelectorAll !== "function") return;
						const added = [];
						if (typeof el.matches === "function" && el.matches(FOCUS_SCOPE_SELECTOR)) added.push(el);
						// 子孫監視(周CO)で通常の小さい追加まで走査しないよう、
						// 子要素があるときだけ中を探す。
						if (el.children && el.children.length > 0) {
							el.querySelectorAll(FOCUS_SCOPE_SELECTOR).forEach((child) => added.push(child));
						}
						for (const scope of added) {
							registerFocusScope(scope);
							// 追加された時点で見えているもの(引き継ぎ等)は開いた扱い
							if (isFocusScopeVisible(scope)) {
								focusScopeWasVisible.set(scope, true);
								handleFocusScopeOpened(scope);
							}
						}
					});
					mutation.removedNodes.forEach((node) => {
						const el = node;
						if (!el || !focusScopeWasVisible.has(el)) return;
						const was = focusScopeWasVisible.get(el);
						focusScopeWasVisible.delete(el);
						if (was) handleFocusScopeClosed(el);
					});
				}
			}
		});
		// 2026/12/26修正(周CO): 協力の結果・切断パネルは body 直下ではなく
		// 戦闘画面の中にコード生成されるため、body直下だけの監視では
		// 登録されず焦点が移らなかった。子孫の追加・削除も見る
		// (追加ノードの照合だけなので、通常の描画更新では何もしない)。
		focusScopeObserver.observe(document.body, {
			childList: true,
			subtree: true
		});
	}
	document.querySelectorAll(FOCUS_SCOPE_SELECTOR).forEach((el) => registerFocusScope(el));
	if (typeof window.addEventListener !== "function") return;
	window.addEventListener("keydown", (event) => {
		if (event.key !== "Tab") return;
		if (isFrontConfirmPanelOpen()) return;
		// 2026/12/29修正(周LA・周KS残件): 会話ウィンドウ(--z-confirm=70)は
		// 店・モーダルより手前だが、共通Tab循環は捕捉フェーズで先に走るため、
		// 会話選択肢が出ている間も背後の店画面の中で焦点を循環させて
		// stopPropagation し、story.ts 側の選択肢循環(バブル)へ届かなかった
		// (ダイヤ店の声かけクイズ・店主紹介会話が店画面の手前に出る経路)。
		// 選択肢ボタンがある間は story.ts 側(選択肢循環+効果音)に任せ、
		// 選択肢なしの通常会話中は背後の画面を循環させずその場で止める。
		// 共有クイズ・回廊の結果/ごほうび箱(dialogueOpenを立てて開く)も
		// story.ts 側の循環に任せる。手前の確認パネルは上の判定で優先済み。
		if (isDialogueOpenNow()) {
			const choiceBtns = window.dialogueChoiceOpen ? document.querySelectorAll(".dialogue-choice-btn") : null;
			if (choiceBtns && choiceBtns.length > 0) return;
			for (const modalId of [
				"shrine-quiz-modal",
				"shrine-result-modal",
				"corridor-box-modal"
			]) {
				const modal = document.getElementById(modalId);
				if (modal && modal.style.display === "flex") return;
			}
			event.preventDefault();
			event.stopPropagation();
			return;
		}
		const top = topmostVisibleFocusScope();
		if (!top || isOwnManagedFocusScope(top)) return;
		const focusables = focusableElementsIn(top);
		event.preventDefault();
		event.stopPropagation();
		if (!focusables.length) {
			if (document.activeElement !== top) focusScopeContainer(top);
			return;
		}
		const idx = focusables.indexOf(document.activeElement);
		const next = event.shiftKey ? focusables[idx <= 0 ? focusables.length - 1 : idx - 1] : focusables[idx < 0 || idx === focusables.length - 1 ? 0 : idx + 1];
		if (next) next.focus({ preventScroll: true });
	}, true);
}
initModalFocusManagement();
