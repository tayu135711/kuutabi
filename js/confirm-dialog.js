let confirmDialogOpen = false;
let confirmDialogCurrentId = null;
let confirmDialogYesCallback = null;
let confirmDialogNoCallback = null;
let confirmDialogKeyboardFollowsFocus = false;
const confirmDialogPanel = document.getElementById("generic-confirm-panel");
const confirmDialogMessageEl = document.getElementById("generic-confirm-message");
const btnConfirmDialogYes = document.getElementById("btn-generic-confirm-yes");
const btnConfirmDialogNo = document.getElementById("btn-generic-confirm-no");
/** 確認ダイアログを開く。開閉のたびに必ずwindow側も同時に更新するので、呼び出し側が同期を意識する必要はない
* 2026/12/03 修正(バグ修正の弾・M3): すでに開いているときは false を返して開かない。
* 旧: 開いている最中でもコールバックを無条件で上書きしていたため、先に開いた側の
* promptOpen がずっと true のままになり、ボスの扉・階段をロックすることがあった。
* 呼び出し側は、true が返ったときだけ promptOpen を立てること。 */
function openConfirmDialog(opts) {
	if (confirmDialogOpen) return false;
	confirmDialogOpen = true;
	window.confirmDialogOpen = true;
	confirmDialogCurrentId = opts.id || null;
	confirmDialogYesCallback = opts.onYes;
	confirmDialogNoCallback = opts.onNo || null;
	confirmDialogKeyboardFollowsFocus = !!opts.keyboardFollowsFocus;
	if (confirmDialogMessageEl) confirmDialogMessageEl.textContent = opts.message;
	if (btnConfirmDialogYes) btnConfirmDialogYes.textContent = opts.yesLabel || "はい";
	if (btnConfirmDialogNo) btnConfirmDialogNo.textContent = opts.noLabel || "いいえ";
	if (confirmDialogPanel) confirmDialogPanel.style.display = "block";
	// 確認画面を開いた直後に選択状態を置き、マウスへ移らなくても続けられるようにする。
	const initialButton = opts.initialFocus === "no" ? btnConfirmDialogNo : btnConfirmDialogYes;
	initialButton?.focus();
	if (typeof SFX !== "undefined" && typeof SFX.menu === "function") SFX.menu();
	return true;
}
window.openConfirmDialog = openConfirmDialog;
/**
* ダイアログを閉じる。idが渡された場合は、現在開いているダイアログのidと一致するときのみ閉じる。
* (2026/09/14 修正: 他のプロキシミティ判定が勝手に別施設のダイアログを閉じてしまう無限ループを防止)
*/
function closeConfirmDialog(id) {
	if (id && confirmDialogCurrentId !== id) {
		return;
	}
	confirmDialogOpen = false;
	window.confirmDialogOpen = false;
	confirmDialogCurrentId = null;
	confirmDialogYesCallback = null;
	confirmDialogNoCallback = null;
	confirmDialogKeyboardFollowsFocus = false;
	if (confirmDialogPanel) confirmDialogPanel.style.display = "none";
}
window.closeConfirmDialog = closeConfirmDialog;
if (btnConfirmDialogYes) {
	btnConfirmDialogYes.addEventListener("click", () => {
		const cb = confirmDialogYesCallback;
		closeConfirmDialog();
		if (cb) cb();
	});
}
if (btnConfirmDialogNo) {
	btnConfirmDialogNo.addEventListener("click", () => {
		const cb = confirmDialogNoCallback;
		closeConfirmDialog();
		if (cb) cb();
	});
}
// すべての汎用確認画面で同じキー操作を使えるようにする。
// 宝箱のZ操作と揃え、決定: Enter/Z/Space、キャンセル: Escape/X とする。
window.addEventListener("keydown", (event) => {
	if (!confirmDialogOpen) return;
	const key = event.key.toLowerCase();
	// keyboardFollowsFocus の確認では、矢印キーで選択を移し、決定はフォーカス側を実行する
	if (confirmDialogKeyboardFollowsFocus) {
		if (key === "arrowleft" || key === "arrowright" || key === "arrowup" || key === "arrowdown") {
			event.preventDefault();
			event.stopPropagation();
			const focusedNo = document.activeElement === btnConfirmDialogNo;
			(focusedNo ? btnConfirmDialogYes : btnConfirmDialogNo)?.focus();
			return;
		}
		if (key === "enter" || key === "z" || key === " ") {
			event.preventDefault();
			event.stopPropagation();
			const cb = document.activeElement === btnConfirmDialogNo ? confirmDialogNoCallback : confirmDialogYesCallback;
			closeConfirmDialog();
			if (cb) cb();
			return;
		}
		if (key !== "escape" && key !== "x") return;
		event.preventDefault();
		event.stopPropagation();
		const cb = confirmDialogNoCallback;
		closeConfirmDialog();
		if (cb) cb();
		return;
	}
	const isYes = key === "enter" || key === "z" || key === " ";
	const isNo = key === "escape" || key === "x";
	if (!isYes && !isNo) return;
	event.preventDefault();
	event.stopPropagation();
	if (isYes) {
		const cb = confirmDialogYesCallback;
		closeConfirmDialog();
		if (cb) cb();
	} else {
		const cb = confirmDialogNoCallback;
		closeConfirmDialog();
		if (cb) cb();
	}
}, true);
