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
	if (Array.isArray(boss)) boss.forEach(pushSpecies);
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
function showTransitionLoading(scene, opts) {
	const screen = document.getElementById("scene-transition-screen");
	if (!screen) return;
	if (sceneTransitionTimer !== null) clearTimeout(sceneTransitionTimer);
	if (sceneTransitionCleanupTimer !== null) clearTimeout(sceneTransitionCleanupTimer);
	if (transitionHideTimer !== null) {
		clearTimeout(transitionHideTimer);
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
	const target = transitionProgressTarget(now);
	if (transitionProgressFirstUpdate) {
		// 最初の1回だけ目標へ合わせる(start は実進捗から始めるため。
		// 他シーンは経過0で目標0なので従来どおり0から始まる)。
		transitionProgressValue = target;
		transitionProgressFirstUpdate = false;
	} else {
		const dt = Math.min(100, Math.max(1, now - transitionProgressLastAt));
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
		sceneTransitionCleanupTimer = window.setTimeout(() => {
			screen.classList.remove("is-active", "is-exiting");
			sceneTransitionCleanupTimer = null;
		}, 320);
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
	transitionHideTimer = window.setTimeout(() => {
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
const OVERLAY_SCAN_SELECTOR = ".modal-overlay, .pvp-overlay, #dex-new-registration";
function isOverlayElementVisible(el) {
	const e = el;
	if (e.classList.contains("pvp-overlay")) return !e.hidden;
	if (e.hidden) return false;
	if (e.style.display === "flex" || e.style.display === "block" || e.classList.contains("show")) return true;
	if (e.style.display === "none") return false;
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
	return window.portraitOrientationBlocked === true || !!document.body?.classList.contains("portrait-orientation-blocked");
}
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
	if (window.confirmDialogOpen && typeof window.closeConfirmDialog === "function") {
		window.closeConfirmDialog();
		closed++;
	}
	const toast = document.getElementById("toast");
	if (toast && toast.style.opacity !== "0") {
		toast.style.opacity = "0";
		toast.classList.remove("suspense");
	}
	// 2026/12/05 追加: レベルアップ表示(#stat-change-overlay)も遷移に持ち越さない。
	// この要素は上の走査セレクタ(.modal-overlay等)に含まれないため、ここで明示的に消す。
	if (typeof window.hideStatChangeOverlay === "function") window.hideStatChangeOverlay();
	for (const el of getOverlayScanElements()) {
		const e = el;
		if (!isOverlayElementVisible(e)) continue;
		if (e.id && managedModalIds.has(e.id)) {
			closeModal(e.id);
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
		else {
			e.style.display = "none";
			e.classList.remove("show");
		}
		closed++;
	}
	return closed;
}
window.isPortraitOrientationBlocked = isPortraitOrientationBlocked;
window.isAnyOverlayVisible = isAnyOverlayVisible;
window.closeAllVisibleOverlays = closeAllVisibleOverlays;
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
