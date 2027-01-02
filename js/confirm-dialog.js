let confirmDialogOpen = false;
let confirmDialogCurrentId = null;
let confirmDialogYesCallback = null;
let confirmDialogNoCallback = null;
let confirmDialogAltCallback = null;
let confirmDialogKeyboardFollowsFocus = false;
let confirmDialogPreviouslyFocused = null;
/**
* 2026/12/27修正(周FF): 焦点の戻り先が「今見えているか」の判定。
* 確認を開いている間に戻り先の画面が閉じる(閉店・場面遷移・セーブ
* 置き換えの畳み)と、戻り先は display:none / visibility:hidden の
* 中にあり、そこへ focus() すると隠れたボタンへ決定キーが当たって
* いた(どうぐや周EQ・ダイヤ/合成周FBで店ごとに外していたのと同じ
* 系統)。戻り先が隠れている・無効なときは戻さず、焦点は外れた
* ままにする。設定・引き継ぎ・縦持ち復帰・食べる/ダイヤ確認の
* 焦点戻しもこの判定を共用する(confirm-dialog は早めに読み込まれる)。
*/
function isFocusReturnTargetRendered(el) {
	if (!el || el === document.body || !document.contains(el)) return false;
	if (el.disabled) return false;
	let node = el;
	while (node && node !== document.body) {
		if (node.hidden) return false;
		if (node.style && (node.style.display === "none" || node.style.visibility === "hidden")) return false;
		if (typeof getComputedStyle === "function") {
			try {
				const cs = getComputedStyle(node);
				if (cs.display === "none" || cs.visibility === "hidden") return false;
			} catch (err) {}
		}
		node = node.parentElement;
	}
	// 大きさ(getClientRects)は見ない: レイアウトの無い環境や
	// サイズ0でも焦点を受けられる要素を誤って外さないため。
	return true;
}
window.isFocusReturnTargetRendered = isFocusReturnTargetRendered;
const confirmDialogPanel = document.getElementById("generic-confirm-panel");
const confirmDialogMessageEl = document.getElementById("generic-confirm-message");
const btnConfirmDialogYes = document.getElementById("btn-generic-confirm-yes");
const btnConfirmDialogNo = document.getElementById("btn-generic-confirm-no");
const btnConfirmDialogAlt = document.getElementById("btn-generic-confirm-alt");
/** 確認ダイアログを開く。開閉のたびに必ずwindow側も同時に更新するので、呼び出し側が同期を意識する必要はない
* 2026/12/03 修正(バグ修正の弾・M3): すでに開いているときは false を返して開かない。
* 旧: 開いている最中でもコールバックを無条件で上書きしていたため、先に開いた側の
* promptOpen がずっと true のままになり、ボスの扉・階段をロックすることがあった。
* 呼び出し側は、true が返ったときだけ promptOpen を立てること。 */
function openConfirmDialog(opts) {
	if (confirmDialogOpen) return false;
	// 2026/12/20 夜のバグ点検: 閉じたときに元の場所へフォーカスを戻す
	const active = document.activeElement;
	confirmDialogPreviouslyFocused = active && active !== document.body ? active : null;
	confirmDialogOpen = true;
	window.confirmDialogOpen = true;
	confirmDialogCurrentId = opts.id || null;
	confirmDialogYesCallback = opts.onYes;
	confirmDialogNoCallback = opts.onNo || null;
	confirmDialogAltCallback = opts.onAlt || null;
	if (typeof btnConfirmDialogAlt !== "undefined" && btnConfirmDialogAlt) {
		btnConfirmDialogAlt.textContent = opts.altLabel || "";
		btnConfirmDialogAlt.style.display = opts.altLabel && opts.onAlt ? "" : "none";
	}
	confirmDialogKeyboardFollowsFocus = !!opts.keyboardFollowsFocus;
	if (confirmDialogMessageEl) {
		confirmDialogMessageEl.textContent = opts.message;
		// 2026/12/13追加: 警告行は赤く太く表示する
		if (opts.warning) {
			const warn = document.createElement("div");
			warn.textContent = opts.warning;
			warn.style.color = "#e0261a";
			warn.style.fontWeight = "bold";
			warn.style.marginTop = "6px";
			confirmDialogMessageEl.appendChild(warn);
		}
	}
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
	confirmDialogAltCallback = null;
	confirmDialogKeyboardFollowsFocus = false;
	if (confirmDialogPanel) confirmDialogPanel.style.display = "none";
	const prev = confirmDialogPreviouslyFocused;
	confirmDialogPreviouslyFocused = null;
	// 周FF: 戻り先が閉じた画面の中に隠れていたら戻さない(上記判定)
	if (prev && isFocusReturnTargetRendered(prev) && typeof prev.focus === "function") {
		prev.focus();
	}
}
window.closeConfirmDialog = closeConfirmDialog;
if (btnConfirmDialogYes) {
	btnConfirmDialogYes.addEventListener("click", () => {
		const cb = confirmDialogYesCallback;
		closeConfirmDialog();
		if (cb) cb();
	});
}
if (typeof btnConfirmDialogAlt !== "undefined" && btnConfirmDialogAlt) {
	btnConfirmDialogAlt.addEventListener("click", () => {
		const cb = confirmDialogAltCallback;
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
	// 2026/12/26修正(周CQ): 決定・キャンセルキーの長押し repeat では
	// 確認を実行しない。移動や会話送りで押しっぱなしのまま門前確認などが
	// 出ると、読む前に「はい」が実行されてボスの間へ入っていた。
	// 矢印・Tabの repeat(焦点移動)は従来どおり受ける。
	if (event.repeat && (key === "enter" || key === "z" || key === " " || key === "escape" || key === "x")) {
		event.preventDefault();
		event.stopPropagation();
		return;
	}
	// 2026/12/20 夜のバグ点検: Tabで後ろの画面のボタンへフォーカスが
	// 抜けて押せてしまった。確認ダイアログのボタンの中だけで循環させる。
	if (key === "tab") {
		const buttons = [
			btnConfirmDialogYes,
			btnConfirmDialogNo,
			btnConfirmDialogAlt
		].filter((b) => !!b && b.style.display !== "none");
		if (!buttons.length) return;
		const idx = buttons.indexOf(document.activeElement);
		event.preventDefault();
		event.stopPropagation();
		const next = event.shiftKey ? buttons[idx <= 0 ? buttons.length - 1 : idx - 1] : buttons[idx < 0 || idx === buttons.length - 1 ? 0 : idx + 1];
		if (next) next.focus();
		return;
	}
	// 2026/12/24修正(周D): 矢印キーでの選択移動と「決定キーは見えている選択を
	// 実行する」を、警告確認(keyboardFollowsFocus)だけでなく通常確認にも広げる。
	// 旧: 通常確認は Tab で「いいえ」へ移しても決定キーが常に「はい」を実行し、
	// 見えている選択と結果が食い違っていた(ボスの間・いやしのいずみ・階段など)。
	// フォーカスがどのボタンにも無いときだけ初期選択側へ倒す:
	// 警告確認は安全側(no、周Bの修正を維持)、通常確認は従来どおり「はい」。
	if (key === "arrowleft" || key === "arrowright" || key === "arrowup" || key === "arrowdown") {
		event.preventDefault();
		event.stopPropagation();
		// 3つ目の選択肢があるときも矢印で届くように循環させる
		const buttons = [
			btnConfirmDialogYes,
			btnConfirmDialogNo,
			btnConfirmDialogAlt
		].filter((b) => !!b && b.style.display !== "none");
		if (!buttons.length) return;
		const rawIdx = buttons.indexOf(document.activeElement);
		// フォーカスが外れているときは初期選択の位置から数える
		const fallback = confirmDialogKeyboardFollowsFocus ? btnConfirmDialogNo : btnConfirmDialogYes;
		const idx = rawIdx >= 0 ? rawIdx : Math.max(0, buttons.indexOf(fallback));
		const dir = key === "arrowleft" || key === "arrowup" ? -1 : 1;
		const next = buttons[(idx + dir + buttons.length) % buttons.length] || fallback;
		next?.focus();
		return;
	}
	if (key === "enter" || key === "z" || key === " ") {
		event.preventDefault();
		event.stopPropagation();
		const cb = document.activeElement === btnConfirmDialogYes ? confirmDialogYesCallback : document.activeElement === btnConfirmDialogNo ? confirmDialogNoCallback : btnConfirmDialogAlt && document.activeElement === btnConfirmDialogAlt && btnConfirmDialogAlt.style.display !== "none" ? confirmDialogAltCallback : confirmDialogKeyboardFollowsFocus ? confirmDialogNoCallback : confirmDialogYesCallback;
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
}, true);
