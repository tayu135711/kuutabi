/* =========================================================
island-help.ts — いつでも見返せる操作・ルール説明
========================================================= */
const helpModal = document.getElementById("help-modal");
const helpOpenButton = document.getElementById("btn-open-help");
const helpCloseButton = document.getElementById("btn-help-close");
// 2026/12/05 追加(FTUEフォローアップ): 「デコモード」節の静的文面はPC前提
// (クリック/A/Dキー)なので、タッチ端末では実際の操作に読み替える。
// 島NPCのヒント書き換え(2026/12/05 FTUE監査)と同じ流儀。
const helpDecoModeText = document.getElementById("help-deco-mode-text");
if (helpDecoModeText && typeof isCoarsePointerDevice === "function" && isCoarsePointerDevice()) {
	helpDecoModeText.textContent = "島メニューの「島をデコる」を押すと上空から島を見下ろします。「家具をえらぶ」で家具を選び、置く場所をタップして、緑の輪が出たら「ここに置く」で設置します。向きは↺↻ボタンで変えられます。置いた家具をタップすると移動・回転・片付けができます。「おわる」で通常視点に戻ります。";
}
/**
* 2026/12/29修正(周PG): あそびかたの開閉は手前画面の裏で成立させない。
* Escape/X は周IRで塞がっていたが、会話箱・確認パネルのように画面を
* 覆い切らない手前画面の脇から、暗幕・「とじる」・島メニューの
* 「あそびかた」をクリックすると背後の開閉が成立し、焦点も奪っていた。
* 実習オーバーレイ・悪夢演出・縦持ち/ロード/他モーダルも同じ扱い。
* 場面遷移掃除(managed closeModal)とセーブ置き換えの畳みは通らない。
*/
function isHelpFrontBlocked() {
	if (window.confirmDialogOpen || window.dialogueOpen) return true;
	if (window.nightmareStagingActive) return true;
	const curtain = document.getElementById("nightmare-curtain");
	if (curtain && curtain.classList.contains("open")) return true;
	for (const panelId of ["eat-confirm-panel", "diamond-confirm-panel"]) {
		const panel = document.getElementById(panelId);
		if (panel && panel.style.display && panel.style.display !== "none") return true;
	}
	if (document.querySelector(".fridge-practice-overlay")) return true;
	return typeof window.isOtherOverlayVisible === "function" && window.isOtherOverlayVisible("help-modal");
}
function openHelpBook() {
	if (isHelpFrontBlocked()) return;
	if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
	const guide = document.getElementById("help-current-guide-text");
	if (guide) {
		const cleared = typeof getIslandGrowthStageCount === "function" ? getIslandGrowthStageCount() : 0;
		guide.textContent = cleared <= 0 ? "パーティを確認して、島の外へ出よう。" : cleared === 1 ? "もちものを見て、食べものを準備して出発しよう。" : cleared === 2 ? "料理・おべんとうで、栄養をそろえて出発しよう。" : cleared < 5 ? "栄養の組み合わせを試しながら、次の島を目指そう。" : "やること帳を確認して、未体験の機能を1つ試してみよう。";
	}
	if (helpModal) openModal("help-modal");
	helpCloseButton?.focus();
	// 2026/12/29修正(周PG): Enter長押しで開いた押しっぱなしのrepeatが、
	// 焦点の移った「とじる」を即再押しして開いた瞬間に閉じていた。
	if (typeof window.swallowHeldDecisionKeys === "function") {
		window.swallowHeldDecisionKeys();
	}
}
function closeHelpBook() {
	if (isHelpFrontBlocked()) return;
	if (helpModal) closeModal("help-modal");
	// 2026/12/27修正(周GN): Enter長押しで閉じた押しっぱなしのrepeatが
	// 戻り先のメニュートグルを再押ししないよう捨てる(周FR実習と同じ)。
	if (typeof window.swallowHeldDecisionKeys === "function") {
		window.swallowHeldDecisionKeys();
	}
	// 2026/12/25修正(周AA): 開いたボタンは閉じたメニューの中にあるため、
	// 閉じたあとのフォーカスは見えているメニュートグルへ戻す
	// (bodyへ落ちると次のTabが画面先頭から始まって選択がずれる)。
	const toggle = document.getElementById("btn-island-menu-toggle");
	const islandOverlay = document.getElementById("island-overlay");
	if (toggle && islandOverlay && islandOverlay.style.display !== "none") toggle.focus();
}
helpOpenButton?.addEventListener("click", (event) => {
	event.stopPropagation();
	openHelpBook();
});
helpCloseButton?.addEventListener("click", closeHelpBook);
if (typeof trackBackdropPress === "function") trackBackdropPress(helpModal);
helpModal?.addEventListener("click", (event) => {
	if (typeof isGenuineBackdropClick === "function" ? isGenuineBackdropClick(helpModal, event) : event.target === helpModal) closeHelpBook();
});
window.addEventListener("keydown", (event) => {
	if (helpModal?.style.display !== "flex") return;
	// 2026/12/26修正(周BZ): 実習(捕獲/ラッピング/期限探し)を見直し表示中は、
	// Escapeは実習のキャンセル専用。背後のあそびかたまで一緒に閉じない
	// (同じwindowのcapture登録順でこちらが先に走るため、ここで止める)。
	if (document.querySelector(".fridge-practice-overlay")) return;
	// 2026/12/28修正(周IR): 手前画面(ログインボーナス・曜日カード・
	// お知らせ・確認・会話・食べる/ダイヤ確認)がある間は後ろのあそびかたを
	// Escape/Xで閉じない(周IDのもちもの・設定の横展開)。
	if (window.confirmDialogOpen || window.dialogueOpen) return;
	for (const panelId of ["eat-confirm-panel", "diamond-confirm-panel"]) {
		const panel = document.getElementById(panelId);
		if (panel && panel.style.display && panel.style.display !== "none") return;
	}
	if (typeof window.isOtherOverlayVisible === "function" && window.isOtherOverlayVisible("help-modal")) return;
	const key = event.key.toLowerCase();
	if (key !== "escape" && key !== "x") return;
	// 2026/12/27修正(周FR): Escape/X長押しのrepeatでは閉じない。実習を
	// Escapeでキャンセルした押しっぱなしの次のrepeatで、背後の
	// あそびかたまで閉じていた(押し直しだけ受ける)。
	if (event.repeat) {
		event.preventDefault();
		event.stopPropagation();
		return;
	}
	event.preventDefault();
	event.stopPropagation();
	closeHelpBook();
}, true);
window.openHelpBook = openHelpBook;
/**
* 2026/12/26追加(周DB): セーブ置き換え(競合控え復元・ファイル読み込み・
* はじめから)で、開いたままのあそびかたを畳む。「いまのおすすめ」は
* 開いた時点の冒険で組み立てられるため、残すと置き換え後の冒険と
* 食い違う案内が出続けた。設定の中から呼ばれるため、焦点は動かさない
* (closeHelpBook のメニュートグルへの焦点戻しは使わない)。
*/
function resetHelpBookForSaveRestore() {
	if (helpModal && helpModal.style.display === "flex") closeModal("help-modal");
}
window.resetHelpBookForSaveRestore = resetHelpBookForSaveRestore;
