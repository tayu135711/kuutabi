const todoModal = document.getElementById("todo-modal");
const todoSummary = document.getElementById("todo-summary");
const todoList = document.getElementById("todo-list");
const todoOpenButton = document.getElementById("btn-open-todo");
const todoCloseButton = document.getElementById("btn-todo-close");
const todoAttentionBadge = document.getElementById("todo-attention-badge");
function todoStageCount() {
	return typeof getIslandGrowthStageCount === "function" ? getIslandGrowthStageCount() : 0;
}
/** 宝箱の開封記録かどうか。openedChestIds には宝箱以外にも
*  stage-cleared:* / todo-* / tutorial:* / vshop:* / harvest-festival:*（いずれも ':' を含む）と
*  仲間加入マーカー（-joined 終わり）が相乗りしている。宝箱IDに ':' は含まれないため、
*  それらを除いたものだけを宝箱として数える (2026/12/09 水増し修正)。 */
function isOpenedChestRecord(id) {
	return !id.includes(":") && !id.endsWith("-joined");
}
function countOpenedChests() {
	if (typeof openedChestIds === "undefined") return 0;
	let count = 0;
	openedChestIds.forEach((id) => {
		if (isOpenedChestRecord(id)) count++;
	});
	return count;
}
function todoTierClaimKey(entryId, tierId) {
	return `todo-reward:${entryId}:${tierId}`;
}
/** 旧形式（段階なし）の受取済み記録があるか */
function hasLegacyTodoReward(entryId) {
	return typeof openedChestIds !== "undefined" && openedChestIds.has(`todo-reward:${entryId}`);
}
function todoTierIsFinal(entry, tier) {
	return entry.tiers.length > 0 && entry.tiers[entry.tiers.length - 1] === tier;
}
/**
* その段の報酬をすべて受け取り済みか (2026/12/09 段階制対応)。
* 旧形式の受取済みは「最終段のダイヤだけ受取済み」と読み替えるため、
* 最終段にダイヤ以外の報酬（家具・薬など）が残っていれば未受取として扱う。
*/
function isTodoRewardClaimed(entry, tier) {
	if (typeof openedChestIds === "undefined") return false;
	if (openedChestIds.has(todoTierClaimKey(entry.id, tier.id))) return true;
	if (todoTierIsFinal(entry, tier) && hasLegacyTodoReward(entry.id)) {
		return tier.reward.grants.every((g) => g.kind === "diamond");
	}
	return false;
}
function isTodoTierClaimable(entry, tier) {
	return tier.achieved && !isTodoRewardClaimed(entry, tier);
}
/** 全段を受け取り済みか（ヘッダーの「達成」の定義） */
function isTodoEntryComplete(entry) {
	return entry.tiers.length > 0 && entry.tiers.every((tier) => isTodoRewardClaimed(entry, tier));
}
function isTodoStateSeen(id, state) {
	return typeof openedChestIds !== "undefined" && openedChestIds.has(`todo-seen:${id}:${state}`);
}
function markTodoStateSeen(id, state) {
	if (typeof openedChestIds !== "undefined") {
		openedChestIds.add(`todo-seen:${id}:${state}`);
	}
}
// ---- 報酬の組み立て ----
const TODO_ITEM_NAMES = {
	potion: "きずぐすり",
	mpPotion: "MPのくすり",
	revive: "ふっかつのくすり",
	potionMax: "まんたんぐすり"
};
function todoGrantLabel(grant) {
	switch (grant.kind) {
		case "diamond": return `ダイヤ×${grant.amount}`;
		case "coins": return `コイン${grant.amount}`;
		case "item": return `${TODO_ITEM_NAMES[grant.itemKey || ""] || "どうぐ"}×${grant.amount}`;
		case "bait": return `えさ×${grant.amount}`;
		case "berry": return `野いちご×${grant.amount}`;
		case "nuts": return `木の実×${grant.amount}`;
		case "shopFurniture": return pickTodoFurniture("shop") ? "店売り家具1つ" : "コイン200（家具は所持済み）";
		case "chestFurniture": return pickTodoFurniture("chest") ? "宝箱家具1つ" : "コイン300（家具は所持済み）";
		case "trophy": return typeof hasDecorationKind === "function" && hasDecorationKind("trophy") ? "コイン300（トロフィーは所持済み）" : "トロフィー";
		case "treasureMap": {
			// 海域が開いていれば名前つきで見せる (受け取る前から報酬が分かるように)
			const areaName = typeof window.treasureMapAreaName === "function" ? window.treasureMapAreaName("t1a") : null;
			return areaName ? `お宝地図（${areaName}）` : "お宝地図";
		}
	}
}
function todoReward(...grants) {
	return {
		grants,
		label: grants.map(todoGrantLabel).join("・")
	};
}
const todoDiamond = (amount) => ({
	kind: "diamond",
	amount
});
const todoCoins = (amount) => ({
	kind: "coins",
	amount
});
const todoItem = (itemKey, amount) => ({
	kind: "item",
	amount,
	itemKey
});
const todoBait = (amount) => ({
	kind: "bait",
	amount
});
const todoBerry = (amount) => ({
	kind: "berry",
	amount
});
const todoNuts = (amount) => ({
	kind: "nuts",
	amount
});
const todoShopFurniture = () => ({
	kind: "shopFurniture",
	amount: 1
});
const todoChestFurniture = () => ({
	kind: "chestFurniture",
	amount: 1
});
const todoTrophy = () => ({
	kind: "trophy",
	amount: 1
});
const todoTreasureMap = () => ({
	kind: "treasureMap",
	amount: 1
});
/** 未所持の家具を1つ選ぶ（定義順の先頭）。全部所持なら undefined */
function pickTodoFurniture(source) {
	if (typeof DECORATION_ITEM_DEFS === "undefined") return undefined;
	// 2026/12/11 変更(入手経路監査): 節目家具 (unlockStage 付き) は店・金箱と同じく
	// その節目に着くまでは渡さない。先行する shop 家具を所持済みだと節目家具を
	// 先取り付与してしまうため、到達判定 (isStageReachedNo) をここでも見る。
	return DECORATION_ITEM_DEFS.find((d) => d.source === source && (!d.unlockStage || typeof isStageReachedNo === "function" && isStageReachedNo(d.unlockStage)) && (typeof hasDecorationKind !== "function" || !hasDecorationKind(d.key)));
}
function grantTodoCoins(amount) {
	if (typeof coins !== "undefined") coins += amount;
	return `コイン${amount}`;
}
/** 報酬1件を実際に渡し、受け取ったものの表示名を返す */
function applyTodoGrant(grant) {
	switch (grant.kind) {
		case "diamond":
			if (typeof diamonds !== "undefined") diamonds += grant.amount;
			return todoGrantLabel(grant);
		case "coins": return grantTodoCoins(grant.amount);
		case "item":
			if (typeof consumables !== "undefined" && grant.itemKey) {
				const stock = consumables;
				stock[grant.itemKey] = (stock[grant.itemKey] || 0) + grant.amount;
			}
			return todoGrantLabel(grant);
		case "bait":
			if (typeof baitCount === "number") {
				baitCount += grant.amount;
				window.baitCount = baitCount;
			}
			return todoGrantLabel(grant);
		case "berry":
			if (typeof addCompostBerries === "function") addCompostBerries(grant.amount);
			return todoGrantLabel(grant);
		case "nuts":
			if (typeof grantFieldHarvest === "function") grantFieldHarvest("nuts", grant.amount);
			return todoGrantLabel(grant);
		case "shopFurniture": {
			const def = pickTodoFurniture("shop");
			if (def && typeof grantDecorationItem === "function" && grantDecorationItem(def.key, 1)) {
				return `家具「${def.label}」`;
			}
			return grantTodoCoins(200);
		}
		case "chestFurniture": {
			const def = pickTodoFurniture("chest");
			if (def && typeof grantDecorationItem === "function" && grantDecorationItem(def.key, 1)) {
				return `家具「${def.label}」`;
			}
			return grantTodoCoins(300);
		}
		case "trophy":
			if (typeof hasDecorationKind === "function" && hasDecorationKind("trophy")) {
				return grantTodoCoins(300);
			}
			if (typeof grantDecorationItem === "function" && grantDecorationItem("trophy", 1)) {
				return "トロフィー";
			}
			return grantTodoCoins(300);
		case "treasureMap": {
			// 海のお宝 t1a の地図 (付与は sailing.ts 側)。入手済みなら正直にそう出す
			const granted = typeof window.grantTreasureMap === "function" && window.grantTreasureMap("t1a", { silent: true });
			return granted ? todoGrantLabel(grant) : "お宝地図（入手済み）";
		}
	}
}
// ---- 目標の組み立て ----
function todoEntries() {
	const stages = typeof STAGES !== "undefined" && STAGES ? STAGES : [];
	// STAGES[].unlocked は「挑戦できる」の意味なので、全ステージが解放された直後は
	// 最終ステージが未クリアでも nextStage が見つからない。クリア記録があるセーブでは
	// stage-cleared:* を優先し、古いセーブでは従来の解放数をフォールバックに使う。
	const mainStages = stages.filter((s) => s.no !== 10);
	const clearedStageIds = typeof openedChestIds !== "undefined" ? mainStages.filter((s) => openedChestIds.has(`stage-cleared:${s.no}`)) : [];
	const hasClearRecords = clearedStageIds.length > 0;
	const cleared = hasClearRecords ? clearedStageIds.length : Math.min(todoStageCount(), Math.max(0, mainStages.length - 1));
	const nextStage = hasClearRecords ? mainStages.find((s) => !openedChestIds.has(`stage-cleared:${s.no}`)) : mainStages.find((s) => s.no > cleared);
	const stageClearedNo = (no) => hasClearRecords ? openedChestIds.has(`stage-cleared:${no}`) : mainStages.findIndex((s) => s.no === no) < cleared;
	const entries = [];
	const pushEntry = (entry, locked) => {
		entry.state = locked ? "locked" : isTodoEntryComplete(entry) ? "done" : "active";
		entries.push(entry);
	};
	// 未解放ステージは総数も島名も明かさない (ステージ選択に出さない方針とそろえる)。
	// 解放済みでも船で未発見の島は名前を伏せ、探す案内にする。
	const nextStageConcealed = !!nextStage && (!nextStage.unlocked || typeof window.isSailDiscoveryBlocked === "function" && window.isSailDiscoveryBlocked(nextStage.no));
	// 2026/12/20修正: 試練ゲート中(ステージ10解放済み・11未解放)は、船で探す島では
	// なく試練の進捗が目的。ステージ選択・航行HUDと共通判定を使う。
	const trialGate = typeof getTrialGateObjectiveInfo === "function" ? getTrialGateObjectiveInfo() : null;
	pushEntry({
		id: "main-stage",
		title: trialGate ? trialGate.label : nextStage ? `ステージ${nextStage.no}へ進む` : "メインステージを すべて攻略",
		detail: trialGate ? `${cleared} ステージクリア・試練をあと${trialGate.needed - trialGate.cleared}つ乗り越えると ステージ11が開く` : nextStage ? nextStageConcealed ? `${cleared} ステージクリア・つぎの島を船で探そう` : `${cleared} ステージクリア・${nextStage.name}を めざそう` : `${cleared} ステージクリア`,
		state: "active",
		tiers: [
			{
				id: "s4",
				label: "ステージ4クリア",
				achieved: stageClearedNo(4),
				reward: todoReward(todoDiamond(5), todoItem("potion", 3))
			},
			{
				id: "s8",
				label: "ステージ8クリア",
				achieved: stageClearedNo(8),
				reward: todoReward(todoCoins(300), todoItem("revive", 2))
			},
			{
				id: "s12",
				label: "ステージ12クリア",
				achieved: stageClearedNo(12),
				reward: todoReward(todoDiamond(5), todoItem("mpPotion", 3))
			},
			{
				id: "all",
				label: "全ステージ攻略",
				achieved: !nextStage,
				reward: todoReward(todoDiamond(15))
			}
		]
	}, false);
	const openedChestCount = countOpenedChests();
	const chestThresholds = [
		10,
		30,
		60
	];
	const nextChestThreshold = chestThresholds.find((t) => openedChestCount < t);
	pushEntry({
		id: "chests",
		title: "宝箱を さがす",
		detail: nextChestThreshold ? `これまでに ${openedChestCount}個を 開けた・つぎは ${nextChestThreshold}個` : `これまでに ${openedChestCount}個を 開けた`,
		state: "active",
		attention: false,
		tiers: [
			{
				id: "c10",
				label: "10個 開ける",
				achieved: openedChestCount >= 10,
				reward: todoReward(todoCoins(150))
			},
			{
				id: "c30",
				label: "30個 開ける",
				achieved: openedChestCount >= 30,
				reward: todoReward(todoItem("potion", 3), todoItem("mpPotion", 2))
			},
			{
				id: "c60",
				label: "60個 開ける",
				achieved: openedChestCount >= 60,
				reward: todoReward(todoDiamond(5))
			}
		]
	}, false);
	const corridorStageNos = typeof CORRIDOR_STAGE_NOS !== "undefined" && Array.isArray(CORRIDOR_STAGE_NOS) ? CORRIDOR_STAGE_NOS : [];
	const corridorTotal = corridorStageNos.length;
	const corridorCount = corridorStageNos.filter((no) => typeof clearedCorridors !== "undefined" && clearedCorridors.has(no)).length;
	const corridorPlayable = corridorStageNos.some((no) => stages.some((s) => s.no === no && s.unlocked));
	pushEntry({
		id: "corridor",
		title: "学びの回廊を クリアする",
		// 回廊の総数も伏せる (未解放のうちから総数が分かってしまうため)。
		detail: `${corridorCount}ステージ分を クリア済み`,
		state: "active",
		attention: false,
		tiers: [
			{
				id: "k1",
				label: "1ステージ分クリア",
				achieved: corridorCount >= 1,
				reward: todoReward(todoBait(5), todoCoins(100))
			},
			{
				id: "k5",
				label: "5ステージ分クリア",
				achieved: corridorCount >= 5,
				reward: todoReward(todoBerry(3), todoNuts(3))
			},
			{
				id: "kall",
				label: "全ステージ分クリア",
				achieved: corridorTotal > 0 && corridorCount >= corridorTotal,
				reward: todoReward(todoDiamond(5))
			}
		]
	}, !corridorPlayable);
	const exStates = typeof exStageState !== "undefined" && Array.isArray(exStageState) ? exStageState : [];
	const exUnlocked = exStates.filter((s) => s.unlocked).length;
	const exCleared = exStates.filter((s) => s.cleared).length;
	const exAvailable = stages.some((s) => s.no === 10 && s.unlocked);
	// 2026/11/19 変更: EXを隠している間(FEATURE_FLAGS.exStages=false)は、やること帳にも出さない
	if (window.FEATURE_FLAGS?.exStages) {
		entries.push({
			id: "ex-stage",
			title: "試練の祭壇に 挑戦する",
			detail: exAvailable ? `試練ステージ 解放 ${exUnlocked}・クリア ${exCleared}` : "ステージ10解放後に 挑戦できる",
			state: "active",
			tiers: [{
				id: "x1",
				label: "試練を1つクリア",
				achieved: exCleared >= 1,
				reward: todoReward(todoDiamond(5))
			}, {
				id: "xall",
				label: "試練を全部クリア",
				achieved: exStates.length > 0 && exCleared >= exStates.length,
				reward: todoReward(todoDiamond(15), todoTrophy())
			}]
		});
		const exEntry = entries[entries.length - 1];
		exEntry.state = !exAvailable ? "locked" : isTodoEntryComplete(exEntry) ? "done" : "active";
	}
	const rodTier = typeof fishingRodTier === "number" ? fishingRodTier : 0;
	const rod3Name = typeof FISHING_ROD_TIERS !== "undefined" && FISHING_ROD_TIERS[3]?.name || "でんせつの つりざお";
	pushEntry({
		id: "fishing",
		title: "釣りを 楽しむ",
		detail: rodTier >= 3 ? `${rod3Name}を 手に入れた！` : rodTier > 0 ? `つりざお ${rodTier}段階目・${rodTier + 1}段階目を めざそう` : "つりざおはタケオにもらえるよ。島のつり場へ行ってみよう",
		state: "active",
		tiers: [{
			id: "r2",
			label: "つりざお2段階目",
			achieved: rodTier >= 2,
			reward: todoReward(todoBait(10), todoTreasureMap())
		}, {
			id: "r3",
			label: "つりざお3段階目",
			achieved: rodTier >= 3,
			reward: todoReward(todoDiamond(5), todoBait(10))
		}]
	}, false);
	const slots = typeof DECORATION_SLOTS !== "undefined" ? DECORATION_SLOTS : [];
	const placed = typeof placedDecorations !== "undefined" ? Object.keys(placedDecorations).length : 0;
	const decorationUnlocked = cleared >= (typeof DECORATION_UNLOCK_MILESTONE_B !== "undefined" ? DECORATION_UNLOCK_MILESTONE_B : 1);
	pushEntry({
		id: "decoration",
		title: "島を かざる",
		detail: decorationUnlocked ? `${placed}/${slots.length} スポットに 設置済み` : "ステージ1クリア後に 解放",
		state: "active",
		tiers: [
			{
				id: "d4",
				label: "4スポットに かざる",
				achieved: placed >= 4,
				reward: todoReward(todoShopFurniture())
			},
			{
				id: "d8",
				label: "8スポットに かざる",
				achieved: placed >= 8,
				reward: todoReward(todoDiamond(5))
			},
			{
				id: "dall",
				label: `${slots.length}スポット全部に かざる`,
				achieved: slots.length > 0 && placed >= slots.length,
				reward: todoReward(todoDiamond(10), todoChestFurniture())
			}
		]
	}, !decorationUnlocked);
	const sweetPotatoGuideSeen = typeof storyFlags !== "undefined" && !!storyFlags.seenStage5SweetPotatoGuide;
	const takeoAftermathSeen = typeof storyFlags !== "undefined" && !!storyFlags.seenTakeoCurseAftermath;
	pushEntry({
		id: "island-story",
		title: "島の物語を 進める",
		detail: sweetPotatoGuideSeen ? "桜餅が 案内役を 引きついだ" : takeoAftermathSeen ? "桜餅の 話を聞いてみよう" : "島のみんなの 話を聞いてみよう",
		state: "active",
		tiers: [{
			id: "story",
			label: "案内役の話を聞く",
			achieved: sweetPotatoGuideSeen,
			reward: todoReward(todoDiamond(5), todoItem("potionMax", 1))
		}]
	}, false);
	return entries;
}
/**
* 通知バッジの更新 (2026/10/15 改良、2026/12/09 段階制対応):
* 1. 受け取れる報酬の段数 (達成済みで未受取の段)
* 2. 新着目標 (state === 'active' かつ attention !== false かつ未確認)
*/
function updateTodoAttentionBadge() {
	if (!todoAttentionBadge) return;
	const entries = todoEntries();
	let count = 0;
	for (const entry of entries) {
		count += entry.tiers.filter((tier) => isTodoTierClaimable(entry, tier)).length;
		if (entry.state === "active" && entry.attention !== false && !isTodoStateSeen(entry.id, "active")) {
			count++;
		}
	}
	todoAttentionBadge.textContent = String(count);
	todoAttentionBadge.classList.toggle("empty", count === 0);
}
/**
* 2026/12/29修正(周PG): やること帳の開く・受取・閉じるは手前画面の裏で
* 成立させない。Escape/X は周IRで塞がっていたが、会話箱・確認パネルの
* ように画面を覆い切らない手前画面の脇からのクリックや、残留焦点の
* 決定キーで、既読消費・報酬受取・背後の閉じが成立し得た。実習・
* 悪夢演出・縦持ち/ロード/他モーダルも同じ扱い。場面遷移の畳み
* (foldTodoBookForSceneLeave)とセーブ置き換えの畳みは通らない。
*/
function isTodoFrontBlocked() {
	if (window.confirmDialogOpen || window.dialogueOpen) return true;
	if (window.nightmareStagingActive) return true;
	const curtain = document.getElementById("nightmare-curtain");
	if (curtain && curtain.classList.contains("open")) return true;
	for (const panelId of ["eat-confirm-panel", "diamond-confirm-panel"]) {
		const panel = document.getElementById(panelId);
		if (panel && panel.style.display && panel.style.display !== "none") return true;
	}
	if (document.querySelector(".fridge-practice-overlay")) return true;
	return typeof window.isOtherOverlayVisible === "function" && window.isOtherOverlayVisible("todo-modal");
}
/** 報酬受け取り処理 (2026/10/15 追加、2026/12/09 段階制対応)。tierId 省略時は受け取れる最初の段 */
function claimTodoReward(id, tierId) {
	if (isTodoFrontBlocked()) return;
	if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
	// 2026/12/29修正(周PF): やること帳が閉じた後の残留決定・手前画面
	// (確認・会話・食べる/ダイヤ確認・悪夢演出・他モーダル・縦持ち)の
	// 裏では受け取らない。ログインボーナス(表示中判定)・プレゼント
	// (周JY)にはあった入口判定がここだけ無く、閉じた画面の中の
	// 受取ボタンへ焦点が残ると遷移先・置き換え後の冒険で成立していた。
	if (todoModal && todoModal.style.display !== "flex") return;
	if (window.confirmDialogOpen || window.dialogueOpen) return;
	if (window.nightmareStagingActive) return;
	for (const panelId of ["eat-confirm-panel", "diamond-confirm-panel"]) {
		const panel = document.getElementById(panelId);
		if (panel && panel.style.display && panel.style.display !== "none") return;
	}
	if (typeof window.isOtherOverlayVisible === "function" && window.isOtherOverlayVisible("todo-modal")) return;
	const entry = todoEntries().find((e) => e.id === id);
	if (!entry) return;
	const tier = tierId ? entry.tiers.find((t) => t.id === tierId) : entry.tiers.find((t) => isTodoTierClaimable(entry, t));
	if (!tier || !isTodoTierClaimable(entry, tier)) return;
	// 旧形式で受取済みの最終段は、ダイヤ以外の分だけを渡す（二重付与防止）
	const legacyFinal = todoTierIsFinal(entry, tier) && hasLegacyTodoReward(entry.id);
	const grants = legacyFinal ? tier.reward.grants.filter((g) => g.kind !== "diamond") : tier.reward.grants;
	// 2026/12/25修正(周AP): 受取記録を付与より先に残す。野いちご付与や
	// 家具の節目判定は途中で保存するため、記録が後だとその保存に
	// 「報酬あり・未受取」が入り、再読み込みで二重に受け取れる余地があった。
	if (typeof openedChestIds !== "undefined") {
		openedChestIds.add(todoTierClaimKey(entry.id, tier.id));
	}
	const grantedLabels = grants.map(applyTodoGrant);
	// お宝地図は報酬の1つとして grants に入っている (受け取る前から表示される)
	if (typeof updateCurrencyUI === "function") updateCurrencyUI();
	if (typeof SFX !== "undefined" && typeof SFX.fanfare === "function") {
		SFX.fanfare();
	} else if (typeof SFX !== "undefined" && typeof SFX.victory === "function") {
		SFX.victory();
	}
	if (typeof showToast === "function") {
		showToast(`目標達成！ ${grantedLabels.join("・")} を手に入れた！`, { duration: 3e3 });
	}
	if (typeof saveGame === "function") saveGame(false);
	// loop49島: 受け取った段だけ印を付け、受取済表示の入りを寄せる
	renderTodoBook(`${entry.id}:${tier.id}`);
	// 2026/12/29修正(周PG): Space長押しは repeat の keydown を塞いでも
	// 離し際の keyup click が、焦点の移った次の受取ボタンへ当たって
	// 同じ押下で次の段まで受け取っていた。押しっぱなしを捨てる。
	if (typeof window.swallowHeldDecisionKeys === "function") {
		window.swallowHeldDecisionKeys();
	}
}
function renderTodoBook(justClaimedKey) {
	if (!todoSummary || !todoList) return;
	// loop56島: 受け取りの再描画で一覧のスクロールが先頭へ戻っていたため保つ(開くときは付けない)
	const prevTodoScrollTop = justClaimedKey ? todoList.scrollTop : 0;
	// 2026/12/27修正(周FR): 受取ボタンを押した焦点は一覧の作り直しで
	// body へ落ちていた。焦点が一覧内にあった場合だけ、再描画後に
	// 次の受取ボタン(無ければ「とじる」)へ戻す。
	const focusWasInTodoList = !!justClaimedKey && typeof todoList.contains === "function" && todoList.contains(document.activeElement);
	const entries = todoEntries();
	const done = entries.filter((entry) => entry.state === "done").length;
	const active = entries.filter((entry) => entry.state === "active").length;
	const claimable = entries.reduce((sum, entry) => sum + entry.tiers.filter((tier) => isTodoTierClaimable(entry, tier)).length, 0);
	updateTodoAttentionBadge();
	// 「いまの目標」= ロックでなく全段受取済みでない目標、「達成」= 全段受取済みの目標 (2026/12/09 定義)
	todoSummary.textContent = `いまの目標 ${active}件 ・ 達成 ${done}件` + (claimable > 0 ? ` ・ 受取できる報酬 ${claimable}件` : "");
	// loop56島: 受け取りで件数が二値で替わっていたため、受け取った直後だけ入りを再生する
	todoSummary.classList.remove("just-claimed");
	if (justClaimedKey) {
		void todoSummary.offsetWidth;
		todoSummary.classList.add("just-claimed");
	}
	todoList.innerHTML = entries.map((entry) => {
		const icon = entry.state === "done" ? "✓" : entry.state === "locked" ? "🔒" : "！";
		const className = `todo-entry ${entry.state}`;
		const tierRows = entry.tiers.map((tier) => {
			const claimed = isTodoRewardClaimed(entry, tier);
			const claimableTier = isTodoTierClaimable(entry, tier);
			// 2026/12/24修正(周H・表示一致): 未解放(locked)の目標は、解放条件
			// (detail)だけを見せ、段階の条件・報酬の全文は伏せる。受取済み・
			// 受取可能な段だけは例外として残す(報酬を受け取れなくしない)。
			if (entry.state === "locked" && !claimed && !claimableTier) return "";
			const legacyNote = claimableTier && todoTierIsFinal(entry, tier) && hasLegacyTodoReward(entry.id) ? "<small class=\"todo-tier-note\">ダイヤは受取済み</small>" : "";
			let actionHtml = "";
			if (claimed) {
				actionHtml = `<span class="todo-tier-reward">${tier.reward.label}</span><span class="todo-entry-action"><span class="todo-reward-claimed">受取済 ✓</span></span>`;
			} else if (claimableTier) {
				actionHtml = `<span class="todo-tier-reward">${tier.reward.label}${legacyNote}</span><span class="todo-entry-action"><button class="btn-todo-claim" data-claim-id="${entry.id}" data-tier-id="${tier.id}">受取</button></span>`;
			} else {
				actionHtml = `<span class="todo-entry-action"><span class="todo-reward-badge">${tier.reward.label}</span></span>`;
			}
			return `<div class="todo-tier-row${claimed ? " claimed" : ""}${claimableTier ? " claimable" : ""}${justClaimedKey === `${entry.id}:${tier.id}` ? " just-claimed" : ""}">
        <span class="todo-tier-label">${tier.achieved ? "✓" : "・"} ${tier.label}</span>
        ${actionHtml}
      </div>`;
		}).join("");
		return `<div class="${className}">
      <div class="todo-entry-head">
        <span class="todo-entry-icon">${icon}</span>
        <span class="todo-entry-body">
          <strong>${entry.title}</strong>
          <small>${entry.detail}</small>
        </span>
      </div>
      <div class="todo-tier-list">${tierRows}</div>
    </div>`;
	}).join("");
	// 受取ボタンのイベントリスナー設定
	todoList.querySelectorAll(".btn-todo-claim").forEach((btn) => {
		btn.addEventListener("click", (e) => {
			e.stopPropagation();
			const el = btn;
			const id = el.dataset.claimId;
			const tierId = el.dataset.tierId;
			if (id) claimTodoReward(id, tierId);
		});
	});
	if (justClaimedKey) todoList.scrollTop = prevTodoScrollTop;
	if (focusWasInTodoList) {
		const nextClaim = todoList.querySelector(".btn-todo-claim");
		const focusTarget = nextClaim || todoCloseButton;
		if (focusTarget && typeof focusTarget.focus === "function") {
			focusTarget.focus({ preventScroll: true });
		}
	}
}
function openTodoBook() {
	if (!todoModal) return;
	// 周PG: 手前画面の裏・タブ非表示で開くと、見ていない目標の既読が
	// 消費され保存まで走っていた。前面で開いたときだけ既読にする。
	if (isTodoFrontBlocked()) return;
	if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
	// 開いた時点で現在の active / done な目標を「確認済み」としてマークする
	const entries = todoEntries();
	let changed = false;
	for (const entry of entries) {
		if ((entry.state === "active" || entry.state === "done") && !isTodoStateSeen(entry.id, entry.state)) {
			markTodoStateSeen(entry.id, entry.state);
			changed = true;
		}
	}
	if (changed && typeof saveGame === "function") {
		saveGame(false);
	}
	renderTodoBook();
	todoModal.style.display = "flex";
	todoCloseButton?.focus();
	// 2026/12/29修正(周PG): Enter長押しで開いた押しっぱなしのrepeatが、
	// 焦点の移った「とじる」を即再押しして開いた瞬間に閉じていた
	// (既読だけ消費される)。あそびかたと同じく捨てる。
	if (typeof window.swallowHeldDecisionKeys === "function") {
		window.swallowHeldDecisionKeys();
	}
}
function closeTodoBook() {
	if (isTodoFrontBlocked()) return;
	if (todoModal) todoModal.style.display = "none";
	// 2026/12/27修正(周GN): Enter長押しで閉じた押しっぱなしのrepeatが
	// 戻り先のメニュートグルを再押ししないよう捨てる(周FR実習と同じ)。
	if (typeof window.swallowHeldDecisionKeys === "function") {
		window.swallowHeldDecisionKeys();
	}
	updateTodoAttentionBadge();
	// 2026/12/25修正(周AA): あそびかたと同じく、閉じたあとは見えている
	// メニュートグルへフォーカスを戻す(bodyへ落とさない)。
	const toggle = document.getElementById("btn-island-menu-toggle");
	const islandOverlay = document.getElementById("island-overlay");
	if (toggle && islandOverlay && islandOverlay.style.display !== "none") toggle.focus();
	else if (todoModal) {
		// 周PF: 戻り先が無い場面(タイトル・戦闘等)では、閉じた画面の中に
		// 焦点を残さない。残ると遷移先の決定キーで受取が再押しされ得た。
		const active = document.activeElement;
		if (active && todoModal.contains(active) && typeof active.blur === "function") active.blur();
	}
}
// 2026/12/29修正(周PF): 入口に手前判定が無く、島メニューを閉じた後の
// 残留決定や会話・確認・戦闘・タイトル・悪夢演出等の手前状態でも
// 開けて、開いた時点で付く確認済み記録(バッジの既読)まで裏で
// 消費されていた。開いている島メニューからだけ受け付ける
// (ログインボーナス入口の周KH・オンライン入口の周JXと同型)。
function openTodoBookFromIslandMenu() {
	const menuPanel = document.getElementById("island-menu-dropdown-panel");
	if (!menuPanel?.classList.contains("open")) return;
	if (typeof islandOverlayOpen !== "undefined" && !islandOverlayOpen) return;
	if (typeof titleScreenOpen !== "undefined" && titleScreenOpen) return;
	if (typeof dialogueOpen !== "undefined" && dialogueOpen) return;
	if (window.confirmDialogOpen) return;
	if (window.nightmareStagingActive) return;
	for (const panelId of ["eat-confirm-panel", "diamond-confirm-panel"]) {
		const panel = document.getElementById(panelId);
		if (panel && panel.style.display && panel.style.display !== "none") return;
	}
	if (typeof battleState !== "undefined" && battleState) return;
	if (typeof stageSelectOpen !== "undefined" && stageSelectOpen) return;
	if (typeof exStageSelectOpen !== "undefined" && exStageSelectOpen) return;
	if (typeof openingCutscenePlaying !== "undefined" && openingCutscenePlaying) return;
	if (typeof window.isSailingActive === "function" && window.isSailingActive()) return;
	if (window.isPortraitOrientationBlocked?.()) return;
	if (typeof isStageClearPresentationOpen === "function" && isStageClearPresentationOpen()) return;
	if (typeof window.isIslandDailyAnimationActive === "function" && window.isIslandDailyAnimationActive()) return;
	if (typeof window.isAnyOverlayVisible === "function" && window.isAnyOverlayVisible()) return;
	openTodoBook();
}
todoOpenButton?.addEventListener("click", (event) => {
	event.stopPropagation();
	openTodoBookFromIslandMenu();
});
todoCloseButton?.addEventListener("click", closeTodoBook);
if (typeof trackBackdropPress === "function") trackBackdropPress(todoModal);
todoModal?.addEventListener("click", (event) => {
	if (typeof isGenuineBackdropClick === "function" ? isGenuineBackdropClick(todoModal, event) : event.target === todoModal) closeTodoBook();
});
window.addEventListener("keydown", (event) => {
	if (todoModal?.style.display !== "flex") return;
	// 2026/12/26修正(周BZ): 実習オーバーレイ表示中は背後のやること帳を
	// Escape/Xで閉じない(あそびかたと同じ)。
	if (document.querySelector(".fridge-practice-overlay")) return;
	// 2026/12/28修正(周IR): 手前画面(ログインボーナス・曜日カード・
	// お知らせ・確認・会話・食べる/ダイヤ確認)がある間は後ろのやること帳を
	// Escape/Xで閉じない(周IDのもちもの・設定の横展開)。
	if (window.confirmDialogOpen || window.dialogueOpen) return;
	for (const panelId of ["eat-confirm-panel", "diamond-confirm-panel"]) {
		const panel = document.getElementById(panelId);
		if (panel && panel.style.display && panel.style.display !== "none") return;
	}
	if (typeof window.isOtherOverlayVisible === "function" && window.isOtherOverlayVisible("todo-modal")) return;
	const key = event.key.toLowerCase();
	// 2026/12/27修正(周GN): Enter/Space長押しのrepeatでは受取を連鎖させない。
	// 受取後の焦点は次の受取ボタンへ移るため、押しっぱなしで全段を
	// 受け取ってしまっていた(押し直しだけ受ける)。
	if (event.repeat && (key === "enter" || key === " ")) {
		event.preventDefault();
		event.stopPropagation();
		return;
	}
	if (key !== "escape" && key !== "x") return;
	// 2026/12/27修正(周FR): Escape/X長押しのrepeatでは閉じない
	// (あそびかたと同じ。押し直しだけ受ける)。
	if (event.repeat) {
		event.preventDefault();
		event.stopPropagation();
		return;
	}
	event.preventDefault();
	event.stopPropagation();
	closeTodoBook();
}, true);
/**
* 2026/12/26追加(周DB): セーブ置き換え(競合控え復元・ファイル読み込み・
* はじめから)で、開いたままのやること帳を畳み、バッジを数え直す。
* 一覧は開いた時点の冒険の目標・報酬・島名で組み立てられるため、残すと
* 置き換え後の冒険では未解放の島名や受け取れない報酬が表示され続けた
* (受取自体は押した時点で再判定される)。バッジも置き換え前の件数の
* まま残っていた。設定の中から呼ばれるため、焦点は動かさない。
*/
function resetTodoBookForSaveRestore() {
	if (todoModal) {
		// 周PF: 置き換え前の受取ボタンに焦点を残さない(場面離脱の畳みと
		// 同型)。残すと置き換え後の冒険で決定キーの残留が受取を成立させた。
		const active = typeof document !== "undefined" ? document.activeElement : null;
		if (active && todoModal.contains(active) && typeof active.blur === "function") active.blur();
		todoModal.style.display = "none";
	}
	updateTodoAttentionBadge();
}
window.resetTodoBookForSaveRestore = resetTodoBookForSaveRestore;
/**
* 2026/12/28修正(周IR): 場面遷移の掃除用の畳み。通常の閉じは島メニュー
* トグルへ焦点を戻すため、汎用掃除が「とじる」を押すと遷移先
* (戦闘・ステージ選択・タイトル)の焦点を島側へ奪っていた。
* 焦点は戻さず、押しっぱなしの決定キーの repeat だけ捨てる。
*/
function foldTodoBookForSceneLeave() {
	if (todoModal) {
		const active = document.activeElement;
		if (active && todoModal.contains(active) && typeof active.blur === "function") active.blur();
		todoModal.style.display = "none";
	}
	if (typeof window.swallowHeldDecisionKeys === "function") {
		window.swallowHeldDecisionKeys();
	}
	updateTodoAttentionBadge();
}
window.foldTodoBookForSceneLeave = foldTodoBookForSceneLeave;
window.openTodoBook = openTodoBook;
window.updateTodoAttentionBadge = updateTodoAttentionBadge;
window.claimTodoReward = claimTodoReward;
window.todoEntries = todoEntries;
updateTodoAttentionBadge();
