/* ---------------------------------------------------------
食材合成屋 (2026/08/13 追加)
「ガチャの建物」が誰も入れない書き割りだった問題への対応として新設。
手持ちの仲間2体をかけあわせて、ランダムな新しい仲間1体を生み出すミニゲーム。
学びの回廊はクイズの正解数に応じた確定のコイン報酬で、こちらはコインでいつでも
遊べる通常入口という役割分担。どうぐや/ダイヤショップと同じ構造を踏襲している。
--------------------------------------------------------- */
const FUSION_SHOP_POS = {
	x: -6.5,
	z: -2.6
};
let fusionShopCooldownActive = false;
let fusionShopCooldownTimer = null;
/** 縦持ち・タブ非表示中は合成演出の待ちを消費しない(演出長・報酬は不変) */
function scheduleFusionHeldTimeout(fn, waitMs) {
	const schedule = window.scheduleHeldTimeout;
	if (typeof schedule === "function") return schedule(fn, waitMs);
	const id = setTimeout(fn, waitMs);
	return { cancel: () => clearTimeout(id) };
}
let fusionShopPromptAnswered = false;
// 2026/12/28追加(周KR): 入店確認の聞き直しは決定キーの押下エッジだけで行う
// (どうぐや周GJ・ダイヤ店周KRと同系統)。
let fusionShopKeyWasDown = false;
let fusionShopProximityLastAt = 0;
/**
* 2026/12/27追加(周FY): 説明会話の開始待ち中か。会話が結果画面・縦持ち
* 保留でまだ開いていない間も近接判定は毎フレーム走るため、印が無いと
* 説明会話が何重にも積まれて終わらなくなっていた。終了処理と
* セーブ置き換えの畳みで下ろす。
*/
let fusionExplainDialoguePending = false;
/**
* 2026/12/26追加(周CV): セーブ置き換えで合成屋を畳んだ世代。演出
* タイマー・確定処理・図鑑/設定断片の遅延表示が、置き換え後の冒険へ
* 結果発表・保存を持ち込まないよう照合する。
*/
let fusionStateGeneration = 0;
const fusionShopListEl = document.getElementById("fusion-shop-list");
const fusionShopScreenEl = document.getElementById("fusion-shop-screen");
const fusionShopDialogueEl = document.getElementById("fusion-shop-dialogue");
const btnFusionShopExit = document.getElementById("btn-fusion-shop-exit");
const fusionShopCanvas = document.getElementById("fusion-shop-canvas");
const fusionShopUiReady = !!(fusionShopCanvas && fusionShopListEl && fusionShopScreenEl && fusionShopDialogueEl && btnFusionShopExit);
// 2026/12/03 共用化(cu): 合成屋専用のレンダラー・シーンは作らない。どうぐやと共用の
// レンダラー・シーン・カメラ(island-shop.ts)を使い、開くときに applyShopTheme('fusion') で
// 色・NPC・カメラを切り替える(テーマ表は island-shop.ts の SHOP_THEMES)。
// window への公開は main.ts の animate() が使うため残す。
let fusionShopScene = window.shopScene || null;
let fusionShopCamera = window.shopCamera || null;
let fusionShopRenderer = window.shopRenderer || null;
function resizeFusionShopCanvas() {
	// 2026/12/03 共用化(cu): 3つの店のリサイズはすべて共用レンダラーのものに集約した。
	if (typeof window.resizeSharedShopCanvas === "function") window.resizeSharedShopCanvas();
}
window.addEventListener("resize", resizeFusionShopCanvas);
// 店主ドスン・ヌカタのセリフ
const FUSION_SHOP_LINES = [
	"……いらっしゃい。食材合成の店だ",
	"……混ぜるか。なかま2体を かけあわせると、あたらしい なかまが うまれる",
	"……かけあわせた 2体は いなくなる。よく考えて、選べ",
	"……どんな子が うまれるかは、混ぜてみるまで、分からない。急ぐな",
	"……また、来い。樽は、ここで待ってる"
];
function showFusionShopConfirm() {
	if (!fusionShopUiReady) return;
	// 2026/12/26修正(周DM): 未解放では入店確認を開かない。説明会話の終了処理
	// は会話中にセーブ置き換えで未解放の冒険へ替わっても後から走るため、
	// 畳み処理の後で確認が開いて未解放でも入店できていた(解放条件は不変)。
	if (typeof isFusionShopUnlocked === "function" && !isFusionShopUnlocked()) return;
	// 2026/12/29修正(周LQ): 戦闘・会話中は入店確認自体を開かない
	// (どうぐや周FO/GJ・ダイヤ店周LQと統一。説明会話の終了処理対策)
	if (typeof battleState !== "undefined" && battleState) return;
	if (typeof dialogueOpen !== "undefined" && dialogueOpen) return;
	openConfirmDialog({
		id: "fusion-shop",
		message: "ドスン・ヌカタ「……食材合成、するか」",
		onYes: () => {
			openFusionShop();
		},
		onNo: () => {
			fusionShopPromptAnswered = true;
		}
	});
}
function hideFusionShopConfirm() {
	if (typeof closeConfirmDialog === "function") closeConfirmDialog("fusion-shop");
}
function updateFusionShopProximity() {
	// 周KR: 決定キーの押下エッジを毎回記録する(ダイヤ店と同系統。「いいえ」を
	// 選んだキーの押しっぱなしで入店確認が勝手に再表示されていた)
	const keyDownNow = !!(typeof keys !== "undefined" && (keys["z"] || keys["enter"] || keys[" "]));
	const nowMs = typeof performance !== "undefined" && typeof performance.now === "function" ? performance.now() : 0;
	const keyJustPressed = typeof window !== "undefined" && typeof window.fieldInteractJustPressed === "function" ? window.fieldInteractJustPressed(keyDownNow, fusionShopKeyWasDown, fusionShopProximityLastAt, nowMs) : keyDownNow && !fusionShopKeyWasDown;
	fusionShopKeyWasDown = keyDownNow;
	fusionShopProximityLastAt = nowMs;
	if (!fusionShopUiReady) return;
	if (fusionShopScreenEl.style.display === "block") return;
	// 2026/09/16 修正: どうぐや/ダイヤショップと同様、未解放時は判定自体をスキップする。
	if (!isFusionShopUnlocked()) return;
	if (fusionShopCooldownActive) return;
	const dist = Math.hypot(islandPlayer.position.x - FUSION_SHOP_POS.x, islandPlayer.position.z - FUSION_SHOP_POS.z);
	const confirmOpen = typeof confirmDialogOpen !== "undefined" && confirmDialogOpen;
	if (dist > 2.2) {
		fusionShopPromptAnswered = false;
		if (confirmOpen) hideFusionShopConfirm();
		return;
	}
	// 2026/12/27修正(周FY): 別の会話中は入店確認・説明会話を割り込ませない。
	// 会話送りの決定キーで回答済み印が解け、会話が終わった直後に入店確認が
	// 勝手に開く形にもなっていた(島更新側でも会話中は止まるが、開始待ちの
	// 会話や呼び出し経路の違いに備えてここでも守る)。
	if (typeof dialogueOpen !== "undefined" && dialogueOpen) return;
	// 周LQ: 戦闘中は入店確認・説明会話を割り込ませない(押下記録は上で済み)
	if (typeof battleState !== "undefined" && battleState) return;
	// スマホの「はなす」ボタンや決定キー(Z/Enter/Space)が新たに押されたら、
	// いつでもダイアログを開く(押しっぱなしでは聞き直さない。周KR)
	if (keyJustPressed) {
		fusionShopPromptAnswered = false;
	}
	if (!confirmOpen && !fusionShopPromptAnswered) {
		// 2026/08/14 追加: 解放後、初めて近づいたときだけ先に説明会話をはさむ
		// (タケオが島にいればタケオ、離脱済みなら桜餅が代わりに説明する)
		if (typeof storyFlags !== "undefined" && !storyFlags.seenFusionShopExplain && typeof showDialogueOnce === "function" && typeof getFusionShopExplainLines === "function") {
			// 2026/12/27修正(周FY): 開始待ちの説明会話を二重に積まない。
			// 会話が保留中は dialogueOpen が立たないため、印で1回だけにする。
			if (typeof fusionExplainDialoguePending !== "undefined" && fusionExplainDialoguePending) return;
			fusionExplainDialoguePending = true;
			// 2026/12/27修正(周EW): 説明会話中にセーブが置き換わったら、終了処理で
			// 置き換え後の冒険(タイトル画面含む)へ入店確認を開かない。未解放側は
			// showFusionShopConfirm のガード(周DM)で止まるが、解放済みの冒険へ
			// 替わった場合は旧会話の続きとして確認が開いていた。既読フラグは
			// showDialogueOnce 側の同一性照合で新しい冒険へ付かない。
			const explainGeneration = fusionStateGeneration;
			showDialogueOnce("seenFusionShopExplain", getFusionShopExplainLines(), () => {
				// 置き換え後の説明待ちは畳み側で下ろし済み。旧会話の終了処理で
				// 新しい冒険の開始待ち印まで下ろさないよう、世代が合うときだけ下ろす
				if (explainGeneration !== fusionStateGeneration) return;
				fusionExplainDialoguePending = false;
				// 2026/12/27修正(周FY): 開始待ちの間に店から離れていたら、
				// 入店確認だけ遠くで開かない(次に近づいたとき通常の確認へ)
				const nearFusionShop = typeof islandPlayer === "undefined" || !islandPlayer || Math.hypot(islandPlayer.position.x - FUSION_SHOP_POS.x, islandPlayer.position.z - FUSION_SHOP_POS.z) <= 2.2;
				if (nearFusionShop && !(typeof dialogueOpen !== "undefined" && dialogueOpen) && !(typeof battleState !== "undefined" && battleState) && !(typeof confirmDialogOpen !== "undefined" && confirmDialogOpen) && !fusionShopPromptAnswered) showFusionShopConfirm();
			});
		} else {
			showFusionShopConfirm();
		}
	}
}
/**
* パーティ+ボックスの中から、合成に選べる仲間の一覧を返す。
* トレーナー本体に加え、タケオ/桜餅(釣り等で恒久加入した特別枠の仲間)、
* お絵かきで作った「はじめての仲間」(character-draw.ts)も対象外にする。
* (2026/09/10 修正: タケオ/桜餅の除外漏れがあり、合成の材料に選んで消して
*  しまえてしまっていた。進化(getEvolutionInfo)や食中毒(stomach.ts)では既に同じ理由で
*  除外されている。消してしまうと takeoRecruited 等のフラグは「恒久加入済み」のままなのに
*  本人はもういない、という矛盾した状態になり、以後タケオがボス戦のゲスト参戦演出にも
*  二度と出てこなくなる。)
* (2026/09/25 追加: 同じ理由でお絵かきの仲間も除外。プレイヤー自身が描いた一点物なので、
*  合成素材として消えてしまうのは他の2体以上に取り返しがつかない。)
*/
function getFusionCandidates() {
	// 2026/12/26修正(周DM): 加入したドスン・ヌカタも対象外にする。恒久加入
	// フラグ(dosunJoined)が残るのに本人だけ消えると再加入できず、店主
	// 本人が材料になる矛盾も出る(タケオ・桜餅と同じ理由)。
	return [...party, ...box].filter((f) => !f.isTrainer && !f.isTakeoAlly && !f.isSweetPotatoAlly && !f.isDosunAlly && !f.isDrawnAlly);
}
let fusionCandidates = [];
// 2026/08/14 修正: 素の<select>2つだけだと候補の見た目が一切わからなかったため、
// アイコン付きのグリッドからタップして選ぶ方式に変更。選択中の仲間はオブジェクト参照で保持する。
let fusionSelectedA = null;
let fusionSelectedB = null;
/** 選択スロット(A/B)1枠分のHTMLを作る */
function renderFusionSlotHtml(fighter, label, justChanged = false) {
	if (!fighter) {
		return `
      <div class="fusion-slot fusion-slot-empty${justChanged ? " just-changed" : ""}">
        <div class="fusion-slot-label">${label}</div>
        <div class="fusion-slot-empty-text">タップして選択</div>
      </div>`;
	}
	const iconUrl = typeof getFighterIconUrl === "function" ? getFighterIconUrl(fighter) : "";
	const stars = "★".repeat(fighter.rarity || 1);
	return `
    <div class="fusion-slot fusion-slot-filled${justChanged ? " just-changed" : ""}">
      <div class="fusion-slot-label">${label}</div>
      <img class="fusion-slot-icon" src="${escapeHtml(iconUrl)}" alt="${escapeHtml(fighter.name)}">
      <div class="fusion-slot-name">${escapeHtml(fighter.name)}</div>
      <div class="fusion-slot-sub">Lv.${fighter.level || 1} ${stars}</div>
    </div>`;
}
function renderFusionShopList(justChangedSlot, justChangedFighter) {
	if (!fusionShopUiReady) return;
	// 仲間をタップして選ぶたびに一覧を作り直すため、パネルと候補グリッドの
	// スクロール位置が先頭に戻ってしまっていた。描き直す前に控えて戻す。
	const fusionPanel = document.getElementById("fusion-shop-list-panel");
	const prevPanelScrollTop = fusionPanel ? fusionPanel.scrollTop : 0;
	const prevGrid = fusionShopListEl.querySelector?.(".fusion-grid");
	const prevGridScrollTop = prevGrid ? prevGrid.scrollTop : 0;
	// 2026/12/26修正(周EI): 一覧を作り直すと焦点のあった候補/ボタンが消えて
	// 焦点が body へ落ち、キーボードでは選び直し・実行のたびに Tab を
	// 最初から回す形になっていた。作り直す前に控え、同じ場所へ戻す
	// (図鑑の周BE・専用装備の周BOと同系統。選択・料金は不変)。
	const activeBeforeRender = typeof document !== "undefined" ? document.activeElement : null;
	const focusedFusionIdx = activeBeforeRender && fusionShopListEl.contains(activeBeforeRender) && activeBeforeRender.classList?.contains("fusion-cell") ? activeBeforeRender.dataset.idx : undefined;
	const focusedFusionExec = !!(activeBeforeRender && fusionShopListEl.contains(activeBeforeRender) && activeBeforeRender.id === "btn-fusion-execute");
	fusionCandidates = getFusionCandidates();
	// 合成成立などで選択中の仲間が候補から消えていたら選択を解除する
	if (fusionSelectedA && !fusionCandidates.includes(fusionSelectedA)) fusionSelectedA = null;
	if (fusionSelectedB && !fusionCandidates.includes(fusionSelectedB)) fusionSelectedB = null;
	const gridHtml = fusionCandidates.length > 0 ? fusionCandidates.map((f, i) => {
		const iconUrl = typeof getFighterIconUrl === "function" ? getFighterIconUrl(f) : "";
		const stars = "★".repeat(f.rarity || 1);
		const isSelected = f === fusionSelectedA || f === fusionSelectedB;
		return `
          <div class="fusion-cell${isSelected ? " fusion-cell-selected" : ""}${f === justChangedFighter ? " just-changed" : ""}" data-idx="${i}" tabindex="0" role="button" aria-pressed="${isSelected ? "true" : "false"}" aria-label="${escapeHtml(f.name)}を えらぶ">
            <img class="fusion-cell-icon" src="${escapeHtml(iconUrl)}" alt="${escapeHtml(f.name)}">
            <div class="fusion-cell-name">${escapeHtml(f.name)}</div>
            <div class="fusion-cell-sub">Lv.${f.level || 1} ${stars}</div>
          </div>`;
	}).join("") : `<div class="fusion-empty-msg">（なかまが いないよ）</div>`;
	const canExecute = !!(fusionSelectedA && fusionSelectedB && fusionSelectedA !== fusionSelectedB);
	// 2026/10/23 変更: どうぐやと同じ「所持金 → 行 → 購入ボタン」と見出しの形にそろえた。
	// 以前は全体が1つの .shop-item-row(横並び用の枠)に入っていて、縦並びにしたせいで「食材合成」と説明文の間が
	// 大きく空き、肝心のA/Bの枠・仲間の一覧・「ごうせいする」ボタンがパネルの下に押し出されて見えなかった。
	// 並びは「選んだ2体(A+B) → ごうせいするボタン → 仲間の一覧」。決めるための枠とボタンを上に固定し、
	// 長くなりうる仲間の一覧を下に置くことで、一覧が多くてもボタンが見えなくならない。
	// 料金はボタンに書く(足りないときは「コイン不足」)。
	const coinCount = typeof coins === "number" ? coins : 0;
	const buyBtnHtml = !canExecute ? `<button class="btn shop-buy-btn shop-buy-btn-unaffordable" id="btn-fusion-execute" disabled>仲間を2体えらんでね</button>` : typeof window.renderPurchaseButton === "function" ? window.renderPurchaseButton("btn-fusion-execute", FUSION_COST_COINS, `ごうせいする（${FUSION_COST_COINS}コイン）`) : `<button class="btn shop-buy-btn" id="btn-fusion-execute">ごうせいする（${FUSION_COST_COINS}コイン）</button>`;
	fusionShopListEl.innerHTML = `
    <div class="shop-wallet-note">所持コイン：<strong>${coinCount}</strong> コイン</div>
    <div class="fusion-slots-row">
      ${renderFusionSlotHtml(fusionSelectedA, "A", justChangedSlot === "A")}
      <div class="fusion-slots-plus">＋</div>
      ${renderFusionSlotHtml(fusionSelectedB, "B", justChangedSlot === "B")}
    </div>
    <div class="shop-item-row fusion-exec-row">
      <div>
        <div class="shop-item-name">食材合成</div>
        <div class="shop-item-desc">2体から なかま1体（元の2体は いなくなる。プレゼントで 育てた分は 引き継がれないよ）</div>
      </div>
      ${buyBtnHtml}
    </div>
    <div id="fusion-shop-result" class="fusion-result-note"></div>
    <div class="shop-item-row shop-section-title">なかまを タップして えらぶ（候補 ${fusionCandidates.length}体）</div>
    <div class="fusion-grid">${gridHtml}</div>
    <div class="fusion-scroll-hint">▼ 下へスクロールで 全部の候補が見れるよ</div>`;
	fusionShopListEl.querySelectorAll(".fusion-cell").forEach((cell) => {
		cell.addEventListener("click", () => {
			// 2026/12/26修正(周CV): 閉店・セーブ置き換えで畳んだ後の残留セルでは
			// 置き換え前の候補を選ばせない(実行側の再検証と二重に守る)
			if (!isFusionShopOpen()) return;
			// 2026/12/26修正(周DM): 店主の紹介会話中は候補を選ばせない
			// (ダイヤ購入・ジャンケンの会話中ガードと同系統)。
			if (typeof dialogueOpen !== "undefined" && dialogueOpen) return;
			// 周KR: 合成確認の裏では候補を差し替えない(確認文と違う2体になる)
			if (typeof confirmDialogOpen !== "undefined" && confirmDialogOpen) return;
			// 周LQ: 戦闘中は候補を選ばせない(入店・確定側と統一)
			if (typeof battleState !== "undefined" && battleState) return;
			const idx = Number(cell.dataset.idx);
			const fighter = fusionCandidates[idx];
			if (!fighter) return;
			let justChangedSlot = "A";
			if (fighter === fusionSelectedA) {
				fusionSelectedA = null;
			} else if (fighter === fusionSelectedB) {
				fusionSelectedB = null;
				justChangedSlot = "B";
			} else if (!fusionSelectedA) {
				fusionSelectedA = fighter;
			} else if (!fusionSelectedB) {
				fusionSelectedB = fighter;
				justChangedSlot = "B";
			} else {
				// 既に2体選択済みなら、Aを新しい選択で差し替える
				fusionSelectedA = fighter;
			}
			if (typeof SFX !== "undefined" && SFX.cursor) SFX.cursor();
			renderFusionShopList(justChangedSlot, fighter);
		});
		// 2026/12/26修正(周EI): 候補は div のクリックだけだったため
		// キーボードでは合成の材料を選べなかった。決定キーでクリックと
		// 同じ選択を通す(閉店・会話中のガードはクリック側と同じ)。
		// 会話中は会話送りのキーを塞がないよう何もしない。長押しの
		// repeat では次の候補まで選ばない(確認ダイアログの周CQと同系統)。
		cell.addEventListener("keydown", (e) => {
			if (typeof dialogueOpen !== "undefined" && dialogueOpen) return;
			// 周KR: 確認中は決定キーを確認側に任せる(候補選択で塞がない)
			if (typeof confirmDialogOpen !== "undefined" && confirmDialogOpen) return;
			// 周LQ: 戦闘中は決定キーを戦闘側に任せる
			if (typeof battleState !== "undefined" && battleState) return;
			if (![
				"enter",
				"z",
				" "
			].includes(e.key.toLowerCase())) return;
			e.preventDefault();
			e.stopPropagation();
			if (e.repeat) return;
			cell.click();
		});
	});
	const execBtn = document.getElementById("btn-fusion-execute");
	if (execBtn) execBtn.addEventListener("click", executeFusion);
	// 周EI: 作り直す前に焦点があった場所へ戻す(無効化された実行ボタンや
	// 消えた候補へは戻さない。入店直後など一覧の外に焦点があるときは触らない)
	if (focusedFusionIdx !== undefined) {
		const cell = Array.from(fusionShopListEl.querySelectorAll(".fusion-cell")).find((c) => c.dataset.idx === focusedFusionIdx);
		if (cell) cell.focus({ preventScroll: true });
	} else if (focusedFusionExec && execBtn && !execBtn.disabled) {
		execBtn.focus({ preventScroll: true });
	} else if (focusedFusionExec) {
		// 2026/12/26修正(周FB): 選択解除で実行ボタンが無効化されたら
		// 先頭候補へ寄せる(ダイヤ一覧のタブ寄せと同系統。候補が無ければ
		// 「お店を出る」へ。bodyへ落として次の操作先を失わせない)。
		const firstCell = fusionShopListEl.querySelector?.(".fusion-cell");
		if (firstCell) firstCell.focus({ preventScroll: true });
		else if (btnFusionShopExit) btnFusionShopExit.focus({ preventScroll: true });
	}
	if (fusionPanel) fusionPanel.scrollTop = prevPanelScrollTop;
	const newGrid = fusionShopListEl.querySelector?.(".fusion-grid");
	if (newGrid) newGrid.scrollTop = prevGridScrollTop;
	// 2026/12/11 追加: 候補が枠からはみ出すときだけ「下へスクロール」の案内を出す
	const scrollHint = fusionShopListEl.querySelector?.(".fusion-scroll-hint");
	if (scrollHint && newGrid) {
		const gridEl = newGrid;
		const updateHint = () => {
			const scrollable = gridEl.scrollHeight > gridEl.clientHeight + 2;
			const atBottom = gridEl.scrollTop + gridEl.clientHeight >= gridEl.scrollHeight - 4;
			// loop47島: display切替だと案内が二値で出入りし、候補グリッドの高さも
			// その分跳んでいた。場所は確保したまま不透明度・visibilityで出し入れする
			scrollHint.classList.toggle("fusion-scroll-hint-visible", scrollable && !atBottom);
			gridEl.classList.toggle("fusion-grid-scrollable", scrollable && !atBottom);
		};
		gridEl.addEventListener("scroll", updateHint);
		updateHint();
		requestAnimationFrame(updateHint);
	}
}
/** 仲間1体をパーティ/ボックスのどちらからでも取り除く(合成の消費用。フィールド追従モデルの後始末も行う) */
function consumeFighterForFusion(fighter) {
	// 2026/12/06 追加(宝箱見直し Phase 3): 専用装備を付けていたら所持に戻す (アイテムは消えない)
	if (typeof detachSignatureEquip === "function") detachSignatureEquip(fighter);
	const partyIdx = party.indexOf(fighter);
	if (partyIdx !== -1) {
		party.splice(partyIdx, 1);
		const model = fieldPartyModels[partyIdx];
		if (model) {
			scene.remove(model);
			// 2026/12/16 修正(モーション点検ループ41): material.dispose() は
			// テクスチャを解放しない。消費される追従モデルは生成のたび作られる
			// お絵かき仲間の絵・桜餅の粒感・素材テクスチャを持ちうるため、
			// 形状・素材・テクスチャを集めてから破棄する(party.ts と同系統。
			// 共有テクスチャは画像が残り次回描画で再アップロードされる)
			const geometries = new Set();
			const materials = new Set();
			const textures = new Set();
			model.traverse((o) => {
				if (o.geometry) geometries.add(o.geometry);
				if (!o.material) return;
				(Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
					if (!m) return;
					materials.add(m);
					Object.values(m).forEach((value) => {
						if (value && value.isTexture) textures.add(value);
					});
				});
			});
			geometries.forEach((geometry) => geometry.dispose?.());
			textures.forEach((texture) => texture.dispose?.());
			materials.forEach((material) => material.dispose?.());
		}
		fieldPartyModels.splice(partyIdx, 1);
		return true;
	}
	const boxIdx = box.indexOf(fighter);
	if (boxIdx !== -1) {
		box.splice(boxIdx, 1);
		return true;
	}
	return false;
}
/** 合成結果のモンスター種族を、解放済みステージのモンスターからランダムに選ぶ(先の展開のネタバレ防止) */
function pickFusionResultType() {
	const unlockedStageNos = STAGES.filter((s) => s.unlocked).map((s) => s.no);
	let idxPool = [];
	unlockedStageNos.forEach((no) => {
		(STAGE_MOB_TYPE_IDX[no] || []).forEach((i) => idxPool.push(i));
		if (typeof STAGE_BOSS_TYPE_IDX !== "undefined") {
			const bossIdx = STAGE_BOSS_TYPE_IDX[no];
			if (bossIdx != null) idxPool.push(bossIdx);
		}
	});
	idxPool = idxPool.filter((i) => ENEMY_TYPES[i] && !ENEMY_TYPES[i].uncatchable);
	if (idxPool.length === 0) idxPool = ENEMY_TYPES.map((_, i) => i).filter((i) => !ENEMY_TYPES[i]?.uncatchable);
	const chosenIdx = idxPool[Math.floor(Math.random() * idxPool.length)];
	return ENEMY_TYPES[chosenIdx];
}
// 2026/12/26修正(周CK): 食材合成屋が開いている間だけ合成を成立させる
// (ダイヤ購入・ジャンケンの周AZガードと同系統。閉店後に残ったボタンや
// 焦点から確認だけが開いて仲間2体とコインが消費されないようにする)。
function isFusionShopOpen() {
	return fusionShopUiReady && fusionShopScreenEl.style.display === "block";
}
/**
* 2026/12/28修正(周KR): 会話・汎用確認ダイアログが手前にある間は、合成店の
* 候補選択・合成実行・閉店を背後で進めない。確認は暗幕が無く店のボタンが
* 押せ、合成確認を開いたまま背後で候補を差し替えたり閉店したりできた
* (どうぐや周HW・ダイヤ店周KRと統一)。内部の畳み(セーブ置き換え・場面
* 離脱)はこの判定を通さず従来どおり畳む。
*/
function fusionShopFrontBlocked() {
	return typeof dialogueOpen !== "undefined" && !!dialogueOpen || typeof confirmDialogOpen !== "undefined" && !!confirmDialogOpen || typeof battleState !== "undefined" && !!battleState;
}
function executeFusion() {
	if (!fusionShopUiReady) return;
	if (typeof isFusionShopOpen === "function" && !isFusionShopOpen()) return;
	// 2026/12/26修正(周CV): 開いたまま未解放の冒険へ替わっていたら合成
	// できない(解放条件は不変。畳み処理と二重に守る)
	if (typeof isFusionShopUnlocked === "function" && !isFusionShopUnlocked()) return;
	// 周LQ: 戦闘中は合成確認自体を開かない(確定側 runFusion と二重)
	if (typeof battleState !== "undefined" && battleState) return;
	// 2026/12/26修正(周DM): 店主の紹介会話中は合成確認を開かない。会話
	// ボックスは画面下部だけを覆うため会話中でも「ごうせいする」が押せ、
	// 確認の決定キーと会話送りが同じキーで二重に走り得た(料金・結果は不変)。
	if (typeof dialogueOpen !== "undefined" && dialogueOpen) {
		showToast("会話が終わってから合成してね！");
		return;
	}
	// 周KR: 別の確認が手前にある間は合成確認を重ねて開かない
	if (typeof confirmDialogOpen !== "undefined" && confirmDialogOpen) {
		showToast("いま 確認中だよ");
		return;
	}
	const resultEl = document.getElementById("fusion-shop-result");
	if (!fusionSelectedA || !fusionSelectedB) {
		if (resultEl) resultEl.textContent = "なかまを 2体えらんでね！";
		return;
	}
	if (fusionSelectedA === fusionSelectedB) {
		if (resultEl) resultEl.textContent = "ちがう なかまを 2体えらんでね！";
		return;
	}
	const fighterA = fusionSelectedA;
	const fighterB = fusionSelectedB;
	if (!fighterA || !fighterB) return;
	if (coins < FUSION_COST_COINS) {
		if (resultEl) resultEl.textContent = "コインが たりないよ……";
		if (fusionShopDialogueEl) fusionShopDialogueEl.textContent = "……コインが、足りない。焦るな。集まるまで、待て";
		return;
	}
	// 2026/12/03 追加(バグ修正の弾・E3): 合成は80コイン＋仲間2体を不可逆に消費するので、
	// 実行前に確認ダイアログを挟む。確認の「ごうせいする」が押されたときだけ runFusion() が走る。
	const runFusion = () => {
		// 2026/12/17 修正: 確認表示中に選択を変えると、確認文と違う2体が消費されていた
		// 2026/12/25修正(周AY): 選択が同じでも、確認中に2体が手持ちから外れていたり
		// 合成できない相手になっていたら消費しない(消費できないのに結果だけ生まれる穴)
		// 2026/12/26修正(周CV): 確認中に閉店・セーブ置き換え・未解放化して
		// いたら、置き換え前の確認で素材とコインを消費しない
		if (typeof isFusionShopOpen === "function" && !isFusionShopOpen() || typeof isFusionShopUnlocked === "function" && !isFusionShopUnlocked() || typeof dialogueOpen !== "undefined" && dialogueOpen || typeof battleState !== "undefined" && battleState) return;
		const stillOwned = (f) => party.includes(f) || box.includes(f);
		const stillEligible = (f) => stillOwned(f) && !f.isTrainer && !f.isTakeoAlly && !f.isSweetPotatoAlly && !f.isDosunAlly && !f.isDrawnAlly;
		if (fusionSelectedA !== fighterA || fusionSelectedB !== fighterB || fighterA === fighterB || coins < FUSION_COST_COINS || !stillEligible(fighterA) || !stillEligible(fighterB)) {
			// 2026/12/26修正(周CK): 先に再描画してから新しい結果欄へ出す。
			// 以前は古い結果欄へ書いてから一覧を作り直していたため、案内が
			// その場で消えて何も起きなかったように見えていた(消費は起きていない)。
			renderFusionShopList();
			const freshResultEl = document.getElementById("fusion-shop-result");
			if (freshResultEl) freshResultEl.textContent = "選択が変わったので、もう一度えらんでね！";
			return;
		}
		// 2026/12/25修正(周AY): 結果の構築(種族抽選・ステータス計算)が終わる前に
		// コインと素材を消費しない。途中で失敗しても素材だけ消える状態を作らない。
		const rarityA = fighterA.rarity || 1;
		const rarityB = fighterB.rarity || 1;
		const variance = Math.floor(Math.random() * 3) - 1;
		const rarity = Math.max(1, Math.min(5, Math.round((rarityA + rarityB) / 2) + variance));
		const type = pickFusionResultType();
		const captureBaseHp = (typeof type.captureBaseHp === "number" ? type.captureBaseHp : type.baseHp) ?? 20;
		const fusedRarity = rarity;
		// 2026/09/10 修正: 以前はここだけ「maxHp=captureBaseHpそのまま・atk=4+captureBaseHp/10」という
		// 旧式のまま据え置かれており、2026/09/09に捕獲側だけ強化された式(HP×1.15・ATK底上げ)との間で
		// 実質的なステータスのズレが生じていた(同じcaptureBaseHp・同じレア度でも合成産のほうが弱い)。
		// config.tsのcalcRecruitStats()に一本化し、捕獲と全く同じ式を使うようにした。
		// 2026/12/11 追加(キャラ強さ調整): 合成結果がボス種のときは捕獲と同じボス補正を掛ける
		const isBossFusion = !!(type.bodySlam && type.captureRarityTier);
		const fusedLevel = calcCaptureLevel(fusedRarity, isBossFusion, typeof currentStageNo !== "undefined" ? currentStageNo ?? undefined : 1);
		const recruitStats = typeof window.calcRecruitStats === "function" ? window.calcRecruitStats(captureBaseHp, isBossFusion, fusedLevel) : {
			maxHp: Math.round(captureBaseHp * 1.15),
			hp: Math.round(captureBaseHp * 1.15 * .8),
			atk: Math.round(5 + captureBaseHp / 9)
		};
		const fused = {
			name: type.name ?? "（不明）",
			color: type.color,
			hp: recruitStats.hp,
			maxHp: recruitStats.maxHp,
			atk: recruitStats.atk,
			typeRef: type,
			element: type.element,
			level: fusedLevel,
			exp: 0,
			rarity: fusedRarity,
			equips: {
				頭: null,
				服: null,
				足: null
			},
			// 2026/10/08 変更: 最大MPはレベルで伸びる設計(合成で生まれた仲間もレベルに見合った最大MP)
			mp: mpMaxForLevel(fusedLevel),
			maxMp: mpMaxForLevel(fusedLevel)
		};
		if (typeof initFreshness === "function") initFreshness(fused);
		coins -= FUSION_COST_COINS;
		consumeFighterForFusion(fighterA);
		consumeFighterForFusion(fighterB);
		fusionSelectedA = null;
		fusionSelectedB = null;
		// 2026/08/14 修正: 合成で生まれた仲間も、捕獲時(executeCapture)と同じく図鑑に登録する。
		// 今まではここが抜けていたため、合成だけで初めて出会った種族が図鑑に永遠に「？？？」のままになるバグがあった。
		// 2026/12/07 追加(豆知識の表示場所): 合成で新しく開いた設定断片を発表画面で出すため、
		// 登録前の解放状態を控えておく(配置後に差分を取る)
		const loreBeforeFusion = typeof window.snapshotLoreUnlocks === "function" ? window.snapshotLoreUnlocks(type.name) : null;
		let isFirstFusionCatch = false;
		if (typeof markMonsterCaught === "function") {
			isFirstFusionCatch = markMonsterCaught(type.name);
		}
		let placedIn = "party";
		if (party.length < MAX_PARTY) {
			party.push(fused);
			if (typeof addFieldFollower === "function") addFieldFollower(type);
		} else {
			box.push(fused);
			placedIn = "box";
		}
		// 2026/09/24 追加: 合成で新種を初捕獲した場合も図鑑コンプリート報酬の対象にする
		// 2026/12/10 修正(再点検): 判定は配置後に行う。配置前だと合体個体がボーナス適用先
		// (パーティ/ボックス)に入っておらず、マイルストーン到達時にその個体だけ受け取れなかった。
		if (isFirstFusionCatch && typeof checkDexMilestones === "function") checkDexMilestones();
		if (typeof window.queueNewLoreUnlocks === "function") {
			window.queueNewLoreUnlocks(type.name, loreBeforeFusion);
		}
		if (typeof updatePartyPanel === "function") updatePartyPanel();
		if (typeof updateCurrencyUI === "function") updateCurrencyUI();
		// 選択枠をリセットした状態で、まず背景のリストだけ先に更新しておく
		// (演出モーダルが閉じたあとに再描画すると、その時点の選択状態を巻き戻してしまうため)
		renderFusionShopList();
		// 2026/08/14 追加: 「A+Bが鍋でまざる→バーストで一瞬フラッシュ→レア度で色分けされた結果発表」の
		// 豪華な演出を挟む。モーダル要素が無い場合は、演出をスキップして即座に結果を確定する。
		if (typeof showFusionRevealAnimation === "function" && document.getElementById("fusion-reveal-modal")) {
			showFusionRevealAnimation(fighterA, fighterB, fused, fusedRarity, placedIn, isFirstFusionCatch, type);
		} else {
			finalizeFusionResult(fused, fusedRarity, placedIn, isFirstFusionCatch, type);
		}
	};
	if (typeof openConfirmDialog === "function") {
		const opened = openConfirmDialog({
			id: "fusion-execute",
			message: `${fighterA.name} と ${fighterB.name} を合成しますか？\nコイン${FUSION_COST_COINS}と2体が消えます。`,
			yesLabel: "ごうせいする",
			noLabel: "やめる",
			initialFocus: "no",
			keyboardFollowsFocus: true,
			onYes: runFusion
		});
		// 2026/12/25修正(周AI): 別の確認が開いていて開けなかったとき無反応にしない
		// (ダイヤ購入・装備売却・村の店と同じ案内。消費は起きていない)
		if (!opened && typeof showToast === "function") showToast("いま 確認中だよ");
	} else {
		runFusion();
	}
}
/** レア度ごとの結果アイコンの光彩色(演出用) */
const FUSION_RARITY_GLOW = {
	1: "rgba(154, 154, 154, 0.85)",
	2: "rgba(74, 124, 63, 0.85)",
	3: "rgba(47, 111, 208, 0.85)",
	4: "rgba(138, 63, 208, 0.85)",
	5: "rgba(224, 168, 58, 0.95)"
};
/**
* 合成の「混ぜ合わせ→バースト→結果発表」演出を再生する。
* (2026/08/14 追加) 演出が終わって「とじる」が押されたら finalizeFusionResult() を呼ぶ。
*/
function showFusionRevealAnimation(fighterA, fighterB, fused, rarity, placedIn, isFirstFusionCatch, type) {
	const modal = document.getElementById("fusion-reveal-modal");
	const iconA = document.getElementById("fusion-reveal-icon-a");
	const iconB = document.getElementById("fusion-reveal-icon-b");
	const mixStage = document.getElementById("fusion-reveal-mix-stage");
	const suspenseText = document.getElementById("fusion-reveal-suspense-text");
	const burst = document.getElementById("fusion-reveal-burst");
	const resultBox = document.getElementById("fusion-reveal-result-box");
	const resultIcon = document.getElementById("fusion-reveal-result-icon");
	const resultName = document.getElementById("fusion-reveal-result-name");
	const resultStars = document.getElementById("fusion-reveal-result-stars");
	const resultNote = document.getElementById("fusion-reveal-result-note");
	const closeBtn = document.getElementById("btn-fusion-reveal-close");
	if (!modal) {
		finalizeFusionResult(fused, rarity, placedIn, isFirstFusionCatch, type);
		return;
	}
	// 毎回アニメーションを最初から再生させるため、いったんクラスを外して状態をリセットする
	[
		iconA,
		iconB,
		burst,
		resultBox
	].forEach((el) => {
		if (el) el.classList.remove("show");
	});
	if (resultBox) resultBox.style.display = "none";
	if (burst) burst.style.opacity = "0";
	if (mixStage) {
		mixStage.classList.remove("fusion-mix-out");
		mixStage.style.display = "flex";
	}
	if (suspenseText) {
		suspenseText.classList.remove("fusion-mix-out");
		suspenseText.style.display = "block";
	}
	if (iconA) iconA.src = typeof getFighterIconUrl === "function" ? getFighterIconUrl(fighterA) : "";
	if (iconB) iconB.src = typeof getFighterIconUrl === "function" ? getFighterIconUrl(fighterB) : "";
	// converge系のkeyframeアニメーションを強制的に頭から再生させる(CSSアニメのリスタート)
	[iconA, iconB].forEach((el) => {
		if (!el) return;
		el.style.animation = "none";
		void el.offsetWidth;
		el.style.animation = "";
	});
	// 2026/12/27修正(周GR): 場面遷移の掃除等で inline display:none が
	// 残っていても、演出開始時は必ず見える状態へ戻す(show だけでは勝てない)
	modal.style.display = "";
	modal.classList.add("show");
	if (typeof SFX !== "undefined" && SFX.fanfare) SFX.fanfare();
	const revealWithTimers = showFusionRevealAnimation;
	revealWithTimers._burstTimer?.cancel();
	revealWithTimers._revealTimer?.cancel();
	const revealGeneration = fusionStateGeneration;
	// ① まぜまぜアニメーションが終わったタイミングでバーストフラッシュ
	revealWithTimers._burstTimer = scheduleFusionHeldTimeout(() => {
		// 2026/12/26修正(周CV): 置き換え後に演出・音を持ち込まない
		if (revealGeneration !== fusionStateGeneration) return;
		// loop46島: 鍋の脈動・文の拡大が続く最中に二値消失していたため、
		// バーストと重ねて.3秒で消し、結果発表(1400ms)で畳む(時刻は不変)
		if (mixStage) mixStage.classList.add("fusion-mix-out");
		if (suspenseText) suspenseText.classList.add("fusion-mix-out");
		if (burst) {
			burst.style.opacity = "";
			burst.classList.add("show");
		}
	}, 1050);
	// ② バーストの少し後に結果発表(レア度で光彩色を変え、星は1つずつポップイン)
	revealWithTimers._revealTimer = scheduleFusionHeldTimeout(() => {
		if (revealGeneration !== fusionStateGeneration) return;
		if (mixStage) {
			mixStage.style.display = "none";
			mixStage.classList.remove("fusion-mix-out");
		}
		if (suspenseText) {
			suspenseText.style.display = "none";
			suspenseText.classList.remove("fusion-mix-out");
		}
		if (typeof SFX !== "undefined" && SFX.fanfare) SFX.fanfare();
		const glow = FUSION_RARITY_GLOW[rarity] || FUSION_RARITY_GLOW[1];
		if (resultBox) resultBox.style.setProperty("--fusion-glow-color", glow);
		if (resultIcon) resultIcon.src = typeof getFighterIconUrl === "function" ? getFighterIconUrl(fused) : "";
		if (resultName) resultName.textContent = `${fused.name} が うまれた！`;
		if (resultStars) {
			resultStars.innerHTML = "";
			for (let i = 0; i < 5; i++) {
				const span = document.createElement("span");
				span.className = "fusion-star";
				span.textContent = i < rarity ? "★" : "☆";
				span.style.color = i < rarity ? "#e0a83a" : "#c9c0af";
				span.style.animationDelay = `${i * .08}s`;
				resultStars.appendChild(span);
			}
		}
		if (resultNote) {
			resultNote.textContent = isFirstFusionCatch ? "はじめての なかま……！ あとでずかんを チェックしよう" : placedIn === "box" ? "（パーティがいっぱいなので ボックスへ）" : "";
		}
		if (resultBox) {
			resultBox.style.display = "flex";
			resultBox.classList.add("show");
		}
		// 2026/12/27修正(周EW): 結果が出た時点で「とじる」へ焦点を移す。
		// 開いた時点では結果枠が隠れていて共通の焦点管理も当てられず、
		// 結果後も焦点がモーダルの入れ物に残って決定キーでは閉じられず
		// Tab/矢印を一度挟む形になっていた(閉じた後の焦点復帰は周EI)。
		if (closeBtn && typeof closeBtn.focus === "function") {
			closeBtn.focus({ preventScroll: true });
		}
	}, 1400);
	if (closeBtn && !closeBtn._fusionRevealBound) {
		closeBtn._fusionRevealBound = true;
		closeBtn.addEventListener("click", () => {
			// 2026/12/29修正(周LQ): 会話・確認・戦闘が手前にある間は演出確定を
			// 背後で進めない(表示・タイマー・確定処理はそのまま残し、手前が
			// 終わってから通常の「とじる」で確定する。料金・結果は不変)
			if (typeof dialogueOpen !== "undefined" && dialogueOpen) return;
			if (typeof confirmDialogOpen !== "undefined" && confirmDialogOpen) return;
			if (typeof battleState !== "undefined" && battleState) return;
			const m = document.getElementById("fusion-reveal-modal");
			const rb = document.getElementById("fusion-reveal-result-box");
			if (m) m.classList.remove("show");
			if (rb) rb.classList.remove("show");
			// 2026/12/25修正(周AY): 残りの演出タイマーを止め、確定処理は1回だけにする
			// (連打・早閉じでトースト/図鑑演出/セーブが二重に走らないように)
			const timers = showFusionRevealAnimation;
			timers._burstTimer?.cancel();
			timers._revealTimer?.cancel();
			const onClose = closeBtn._onFusionRevealClose;
			closeBtn._onFusionRevealClose = undefined;
			onClose?.();
			// 2026/12/26修正(周EI): とじたあと焦点が隠れた「とじる」に残り、
			// キーボードでは次の操作先が分からなかった。店が開いたままなら
			// 先頭の候補へ戻す(候補が無ければ「お店を出る」へ。決定キーの
			// 長押しで候補を選ばないよう、候補側の repeat ガードと組にする)。
			if (typeof isFusionShopOpen === "function" && isFusionShopOpen()) {
				const firstCell = fusionShopListEl.querySelector?.(".fusion-cell");
				if (firstCell) firstCell.focus({ preventScroll: true });
				else if (btnFusionShopExit) btnFusionShopExit.focus({ preventScroll: true });
			}
		});
	}
	// 今回分の確定処理を、押された時点のclosure値で呼べるようにセットしておく
	if (closeBtn) {
		closeBtn._onFusionRevealClose = () => {
			// 2026/12/26修正(周CV): 置き換え前の確定処理で結果発表・保存を
			// 置き換え後の冒険へ持ち込まない
			if (revealGeneration !== fusionStateGeneration) return;
			finalizeFusionResult(fused, rarity, placedIn, isFirstFusionCatch, type);
		};
	}
}
/** 演出モーダルを閉じたあとの後処理(トースト・図鑑新規登録・セーブ)をまとめる (2026/08/14 追加) */
function finalizeFusionResult(fused, rarity, placedIn, isFirstFusionCatch, type) {
	const finalizeGeneration = fusionStateGeneration;
	const starsFilled = "★".repeat(rarity) + "☆".repeat(5 - rarity);
	const resultEl = document.getElementById("fusion-shop-result");
	if (resultEl) {
		const fusedIconUrl = typeof getFighterIconUrl === "function" ? getFighterIconUrl(fused) : "";
		resultEl.innerHTML = `
      <img src="${escapeHtml(fusedIconUrl)}" alt="${escapeHtml(fused.name)}" class="fusion-result-icon">
      ${escapeHtml(fused.name)} が うまれた！<br><span style="color:#e0a83a;">${starsFilled}</span>${placedIn === "box" ? "（パーティがいっぱいなので ボックスへ）" : ""}`;
	}
	showToast(`${fused.name} が うまれた！`);
	// 種族として初めての合成なら、図鑑の「新規登録」演出を出す(捕獲時の演出と揃える)
	if (isFirstFusionCatch && typeof showDexNewRegistration === "function") {
		// 2026/12/26修正(周CV): 遅延表示の間に置き換わったら、置き換え前の
		// 種族名を置き換え後の冒険へ出さない(図鑑記録自体は合成時点で済み)
		scheduleFusionHeldTimeout(() => {
			if (finalizeGeneration !== fusionStateGeneration) return;
			showDexNewRegistration(type);
		}, 300);
	} else if (typeof window.consumeLoreUnlocks === "function") {
		// 2026/12/07 追加(豆知識の表示場所): すでに登録済みの種族でも、合成のレベルで
		// 設定断片が新しく開いたら、その場で知らせる
		const opened = window.consumeLoreUnlocks(type.name);
		const lore = typeof window.getMonsterLore === "function" ? window.getMonsterLore(type.name) : null;
		opened.forEach((u, i) => {
			const text = lore && lore[u.tier] ? lore[u.tier] : "";
			if (text) scheduleFusionHeldTimeout(() => {
				if (finalizeGeneration !== fusionStateGeneration) return;
				showToast(`📖 ${type.name} の設定が開いた：${text}`, { duration: 7e3 });
			}, 600 + i * 400);
		});
	}
	if (typeof saveGame === "function") saveGame(false);
}
// 2026/12/26修正(周CK): 合成演出モーダル表示中はキーボード焦点をモーダル内に
// 閉じる(豆知識クイズの周AZ焦点閉じ込めと同系統)。以前はTabでモーダル裏の
// 「お店を出る」等へ焦点が抜け、演出の途中で閉店して結果モーダルだけが島に
// 残ったり、確定処理が店の外で走ったりできた。マウスは全面モーダルで元々
// 塞がっている。決定キーは焦点の「とじる」だけを実行する。
window.addEventListener("keydown", (e) => {
	const modal = document.getElementById("fusion-reveal-modal");
	if (!modal || !modal.classList.contains("show")) return;
	// 周LQ: 会話・確認・戦闘が手前にある間は決定キーを奪わない
	if (typeof dialogueOpen !== "undefined" && dialogueOpen) return;
	if (typeof confirmDialogOpen !== "undefined" && confirmDialogOpen) return;
	if (typeof battleState !== "undefined" && battleState) return;
	const closeBtn = document.getElementById("btn-fusion-reveal-close");
	if (!closeBtn) return;
	// 2026/12/27修正(周EW): 結果枠が出る前は「とじる」が隠れている。
	// まぜまぜ中にTab/矢印で隠れた「とじる」へ焦点を移すと、決定キーで
	// 結果を見ないまま早期確定できていた(マウスでは押せない)。結果前は
	// モーダルの入れ物へ焦点を寄せ、決定キーも受けない。結果後は
	// 「とじる」へ寄せ、長押しrepeatでは確定しない(確認の周CQと同系統)。
	const resultBox = document.getElementById("fusion-reveal-result-box");
	const resultShown = !!(resultBox && resultBox.classList.contains("show"));
	const key = e.key.toLowerCase();
	if (key === "arrowup" || key === "arrowdown" || key === "arrowleft" || key === "arrowright" || key === "tab") {
		e.preventDefault();
		e.stopPropagation();
		if (resultShown) closeBtn.focus();
		else {
			if (!modal.getAttribute("tabindex")) modal.setAttribute("tabindex", "-1");
			modal.focus({ preventScroll: true });
		}
		return;
	}
	if ([
		"z",
		"enter",
		" "
	].includes(key)) {
		e.preventDefault();
		e.stopPropagation();
		if (e.repeat) return;
		if (resultShown && document.activeElement === closeBtn) closeBtn.click();
	}
});
/**
* 2026/12/26修正(周CV): セーブ競合控え復元・ファイル読み込みで冒険が
* 置き換わったら、置き換え前の合成屋を畳む。開いたまま復元すると、
* 置き換え前の候補・確認・演出確定が残り、未解放の冒険でも開いた
* 画面から合成できたり、置き換え前の結果発表・保存が置き換え後の
* 冒険へ漏れたりしていた。選択・候補・確認・演出タイマー・確定処理を
* 捨て、世代を進めて遅延表示も無効化する。消費・結果・解放条件・
* セーブ形式は変えない(合成済みの仲間は置き換え前の冒険のまま)。
*/
function resetFusionShopForSaveRestore() {
	fusionStateGeneration += 1;
	fusionCandidates = [];
	fusionSelectedA = null;
	fusionSelectedB = null;
	if (typeof closeConfirmDialog === "function") {
		closeConfirmDialog("fusion-shop");
		closeConfirmDialog("fusion-execute");
	}
	const timers = showFusionRevealAnimation;
	timers._burstTimer?.cancel();
	timers._revealTimer?.cancel();
	const revealModal = document.getElementById("fusion-reveal-modal");
	if (revealModal) revealModal.classList.remove("show");
	const resultBox = document.getElementById("fusion-reveal-result-box");
	if (resultBox) resultBox.classList.remove("show");
	const closeBtn = document.getElementById("btn-fusion-reveal-close");
	if (closeBtn) closeBtn._onFusionRevealClose = undefined;
	if (fusionShopUiReady && fusionShopScreenEl.style.display === "block") {
		closeFusionShop();
	}
	// 2026/12/27修正(周FY): 退店クールダウン・入店確認の回答済み印・
	// 説明会話の開始待ちも置き換え後の冒険へ残さない。closeFusionShop は
	// 通常の退店としてクールダウンと回答済み印を立てるため、閉じた後で
	// ここで下ろす。残すと置き換え後の冒険で店の前に立っても入店確認が
	// 出ず、説明会話も開始待ちのまま二度と始まらなかった。
	if (typeof fusionShopCooldownTimer !== "undefined" && fusionShopCooldownTimer) {
		fusionShopCooldownTimer.cancel();
		fusionShopCooldownTimer = null;
	}
	fusionShopCooldownActive = false;
	fusionShopPromptAnswered = false;
	fusionExplainDialoguePending = false;
}
window.resetFusionShopForSaveRestore = resetFusionShopForSaveRestore;
/**
* 2026/12/27修正(周GR): 場面遷移の掃除(closeAllVisibleOverlays)で合成
* 演出モーダルを畳む。汎用経路では結果前の「とじる」(隠れた結果枠の中)を
* 押せず display:none を直接書かれ、inline display が残って次回以降演出が
* 見えなくなるうえ、演出タイマーと確定処理が残って隠れた「とじる」へ
* 焦点が移っていた。合成自体(消費・配置・図鑑登録)は実行時点で確定済み
* なので、タイマーを取り消して表示を畳み、確定処理(トースト・図鑑・
* セーブ)は通常の「とじる」と同じく1回だけ実行する。店画面・選択・
* 料金・結果・セーブ形式は変えない。
*/
function closeFusionRevealForSceneLeave() {
	const timers = showFusionRevealAnimation;
	timers._burstTimer?.cancel();
	timers._revealTimer?.cancel();
	const revealModal = document.getElementById("fusion-reveal-modal");
	if (revealModal) revealModal.classList.remove("show");
	const resultBox = document.getElementById("fusion-reveal-result-box");
	if (resultBox) resultBox.classList.remove("show");
	const closeBtn = document.getElementById("btn-fusion-reveal-close");
	const onClose = closeBtn ? closeBtn._onFusionRevealClose : undefined;
	if (closeBtn) closeBtn._onFusionRevealClose = undefined;
	// 隠れた「とじる」へ焦点を残さない(通常のとじる後の候補への焦点戻しは
	// 遷移先では行わない。決定キーが隠れた候補を選ばないようにする)
	const activeEl = typeof document !== "undefined" ? document.activeElement : null;
	if (activeEl && revealModal && revealModal.contains(activeEl) && typeof activeEl.blur === "function") {
		activeEl.blur();
	}
	if (onClose) onClose();
}
window.closeFusionRevealForSceneLeave = closeFusionRevealForSceneLeave;
/**
* 2026/12/28修正(周HY): 場面遷移の掃除(closeAllVisibleOverlays)で合成店
* 画面を畳む。店画面は全画面(z-screen)で .modal-overlay ではなく走査
* 対象外のため、演出モーダルだけ畳まれて店画面が戦闘・ステージ選択・
* タイトルの手前に残り、遷移先で候補選択・合成確認が成立し得た
* (どうぐや周HAの横展開。ダイヤ店は周FX範囲のため扱わない)。
* 通常の退店(closeFusionShop)は島オーバーレイ・島BGM・モバイル操作を
* 戻して遷移先を上書きするため、戻さない専用の畳みを通す。合成確認は
* 取消側で畳み、店内・演出内の焦点を外し、退店時と同じ再入店抑制
* (回答済み印・1500msクールダウン)を張る。選択・料金・結果・解放条件・
* セーブ形式は変えない(次回入店時に選択は従来どおり初期化される)。
*/
function closeFusionShopForSceneLeave() {
	if (typeof closeConfirmDialog === "function") {
		closeConfirmDialog("fusion-execute");
		closeConfirmDialog("fusion-shop");
	}
	const activeEl = typeof document !== "undefined" ? document.activeElement : null;
	const revealModalEl = document.getElementById("fusion-reveal-modal");
	if (activeEl && typeof activeEl.blur === "function" && (fusionShopUiReady && fusionShopScreenEl.contains(activeEl) || revealModalEl && revealModalEl.contains(activeEl))) {
		activeEl.blur();
	}
	fusionShopPromptAnswered = true;
	if (fusionShopUiReady) fusionShopScreenEl.style.display = "none";
	fusionShopCooldownActive = true;
	if (fusionShopCooldownTimer) fusionShopCooldownTimer.cancel();
	fusionShopCooldownTimer = scheduleFusionHeldTimeout(() => {
		fusionShopCooldownActive = false;
		fusionShopCooldownTimer = null;
	}, 1500);
}
window.closeFusionShopForSceneLeave = closeFusionShopForSceneLeave;
function openFusionShop() {
	if (!fusionShopUiReady) return;
	// 2026/12/26修正(周DM): 未解放では入店しない(入店確認側のガードと二重)。
	if (typeof isFusionShopUnlocked === "function" && !isFusionShopUnlocked()) return;
	// 2026/12/28修正(周KR): 会話・確認・戦闘中も入店しない(どうぐや周HA/HW/FO・
	// ダイヤ店周KRと統一)。入店確認の「はい」は確認が閉じてから呼ばれるため
	// 通常入店は不変。
	if (typeof battleState !== "undefined" && battleState) return;
	if (typeof dialogueOpen !== "undefined" && dialogueOpen) return;
	if (typeof confirmDialogOpen !== "undefined" && confirmDialogOpen) return;
	// 2026/12/04: 初めての入店でだけ共用レンダラーを作る(遅延生成。island-shop.ts 側)
	if (typeof window.ensureShopRenderer === "function") window.ensureShopRenderer();
	document.getElementById("island-overlay").style.display = "none";
	fusionShopScreenEl.style.display = "block";
	fusionSelectedA = null;
	fusionSelectedB = null;
	if (typeof window.applyShopTheme === "function") window.applyShopTheme("fusion");
	resizeFusionShopCanvas();
	renderFusionShopList();
	// 2026/12/11 修正: 入店時の挨拶に別れの挨拶が混ざっていたため除く
	// 2026/12/17 修正: 店主変更で別れのセリフが「また来いよ！」になり接頭辞が
	// 変わって再発したため、「また」で始まる行は入店候補から外す
	const fusionEntryLines = FUSION_SHOP_LINES.filter((l) => !l.includes("また、来い"));
	fusionShopDialogueEl.textContent = fusionEntryLines[Math.floor(Math.random() * fusionEntryLines.length)] ?? "";
	if (typeof playBgm === "function") playBgm(BGM_PATHS.shop);
	const mc = document.getElementById("mobile-controls");
	if (mc) mc.style.display = "none";
	const ma = document.getElementById("mobile-action");
	if (ma) ma.style.display = "none";
	// 2026/08/17 追加: 顔が隠れる問題の根本対応(どうぐや/ダイヤショップと同じ仕組み)
	setShopNpcPortrait("fusion-shop-npc-portrait-img", "dosun-nukata", typeof buildDosunNukataNPC === "function" ? buildDosunNukataNPC : null);
	// 2026/08/14 追加: お店に初めて入ったときだけ、店主ドスン・ヌカタがお店の説明をしてくれる
	if (typeof storyFlags !== "undefined" && !storyFlags.seenFusionShopMerchantIntro && typeof showDialogueOnce === "function" && typeof getFusionShopMerchantIntroLines === "function") {
		showDialogueOnce("seenFusionShopMerchantIntro", getFusionShopMerchantIntroLines());
	}
}
function closeFusionShop() {
	if (!fusionShopUiReady) return;
	// 2026/12/25修正(周AI): 合成確認を開いたまま閉じたら確認も取り消す
	// (閉店後に仲間2体とコインが消費されるのを防ぐ)。閉店直後はその場に
	// 立ったままでも入店確認を出し直さない(離れるか、はなす/Zで聞き直す)。
	if (typeof closeConfirmDialog === "function") closeConfirmDialog("fusion-execute");
	// 2026/12/26修正(周FB): 店内・演出モーダル内に残った焦点を外す
	// (どうぐや周EQ・ダイヤショップと統一)。確認ダイアログは閉じると
	// 元の実行ボタンへ焦点を戻すため、合成確認を開いたまま閉店・
	// セーブ置き換えすると焦点が隠れた実行ボタン/候補へ戻っていた。
	const activeFusionEl = typeof document !== "undefined" ? document.activeElement : null;
	const revealModalEl = document.getElementById("fusion-reveal-modal");
	if (activeFusionEl && typeof activeFusionEl.blur === "function" && (fusionShopScreenEl.contains(activeFusionEl) || revealModalEl && revealModalEl.contains(activeFusionEl))) {
		activeFusionEl.blur();
	}
	fusionShopPromptAnswered = true;
	fusionShopScreenEl.style.display = "none";
	// 2026/12/10 修正: 島を出たあとに閉じ処理が走っても島オーバーレイを再表示しない
	if (typeof islandOverlayOpen === "undefined" || islandOverlayOpen) {
		document.getElementById("island-overlay").style.display = "block";
	}
	fusionShopCooldownActive = true;
	if (fusionShopCooldownTimer) fusionShopCooldownTimer.cancel();
	fusionShopCooldownTimer = scheduleFusionHeldTimeout(() => {
		fusionShopCooldownActive = false;
		fusionShopCooldownTimer = null;
	}, 1500);
	if (typeof playBgm === "function") playBgm(BGM_PATHS.island);
	const mc = document.getElementById("mobile-controls");
	if (mc) mc.style.removeProperty("display");
	const ma = document.getElementById("mobile-action");
	if (ma) ma.style.removeProperty("display");
}
if (btnFusionShopExit) {
	// 周KR: 会話・確認・合成演出中は背後で閉店しない(どうぐや周HW・ダイヤ店
	// 周KRと統一。内部の畳みは closeFusionShop を直接通すため影響しない)
	btnFusionShopExit.addEventListener("click", () => {
		if (!fusionShopFrontBlocked() && !document.getElementById("fusion-reveal-modal")?.classList.contains("show")) closeFusionShop();
	});
}
window.fusionShopRenderer = fusionShopRenderer;
window.fusionShopScene = fusionShopScene;
window.fusionShopCamera = fusionShopCamera;
