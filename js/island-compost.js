let compostBerries = 0;
let compostNuts = 0;
let fieldVegetable = 0;
let fieldHerb = 0;
let fieldMelon = 0;
/** 野いちごを使う。プレゼント用。足りなければ false */
function spendCompostBerries(n = 1) {
	const count = Math.max(0, Math.floor(n));
	if (count <= 0) return true;
	if (compostBerries < count) return false;
	compostBerries -= count;
	if (typeof saveGame === "function") saveGame(false);
	return true;
}
window.spendCompostBerries = spendCompostBerries;
/** 野いちごを増やす。0以下は無視する */
function addCompostBerries(n = 1) {
	const count = Math.max(0, Math.floor(n));
	if (count <= 0) return;
	compostBerries += count;
	// 2026/12/11 追加(獲得台帳): 入場中の獲得として記録する
	if (typeof window !== "undefined" && typeof window.recordStageRunItem === "function") window.recordStageRunItem("berries", "野いちご", count, "🍓");
	if (typeof saveGame === "function") saveGame(false);
}
window.addCompostBerries = addCompostBerries;
/** 木の実を使う。プレゼント用。足りなければ false */
function spendCompostNuts(n = 1) {
	const count = Math.max(0, Math.floor(n));
	if (count <= 0) return true;
	if (compostNuts < count) return false;
	compostNuts -= count;
	if (typeof saveGame === "function") saveGame(false);
	return true;
}
window.spendCompostNuts = spendCompostNuts;
function getFieldSaveState() {
	return {
		vegetable: fieldVegetable,
		herb: fieldHerb,
		melon: fieldMelon
	};
}
function restoreFieldSaveState(state) {
	// 旧セーブの crop(育てていた作物)は読み捨てる。在庫だけ保つ。
	fieldVegetable = Math.max(0, Math.floor(Number(state?.vegetable) || 0));
	fieldHerb = Math.max(0, Math.floor(Number(state?.herb) || 0));
	fieldMelon = Math.max(0, Math.floor(Number(state?.melon) || 0));
}
/** 素材を料理の材料として1つ使う。足りなければ false */
function consumeFieldHarvest(kind) {
	if (kind === "vegetable") {
		if (fieldVegetable <= 0) return false;
		fieldVegetable--;
	} else if (kind === "herb") {
		if (fieldHerb <= 0) return false;
		fieldHerb--;
	} else if (kind === "melon") {
		if (fieldMelon <= 0) return false;
		fieldMelon--;
	} else {
		if (compostNuts <= 0) return false;
		compostNuts--;
	}
	if (typeof saveGame === "function") saveGame(false);
	return true;
}
/** 素材を直接もらう。イベント報酬・どうぐやの購入から呼ぶ (2026/12/09: 実りの交換は削除)。
* 'nuts' のときは木の実の財布に入る。0以下は無視する。
* やさいを手に入れたら、やさいスープのレシピをおぼえる
* (2026/12/06 付け替え: 旧「畑で初めて収穫」→「やさいを初めて手に入れたとき」。
* unlockRecipe 側で二重解放を防ぐので、入手のたびに呼んでよい) */
function grantFieldHarvest(kind, n) {
	const count = Math.max(0, Math.floor(n));
	if (count <= 0) return;
	if (kind === "vegetable") fieldVegetable += count;
	else if (kind === "herb") fieldHerb += count;
	else if (kind === "melon") fieldMelon += count;
	else compostNuts += count;
	// 2026/12/11 追加(獲得台帳): 素材の獲得を入場中の獲得として記録する
	if (typeof window !== "undefined" && typeof window.recordStageRunItem === "function") {
		const harvestLabels = {
			vegetable: {
				label: "やさい",
				icon: "🥬"
			},
			herb: {
				label: "ハーブ",
				icon: "🌿"
			},
			melon: {
				label: "星くずメロン",
				icon: "🍈"
			},
			nuts: {
				label: "木の実",
				icon: "🌰"
			}
		};
		const def = harvestLabels[kind];
		if (def) window.recordStageRunItem(`harvest:${kind}`, def.label, count, def.icon);
	}
	if (kind === "vegetable" && typeof window.unlockRecipe === "function") {
		window.unlockRecipe("やさいスープ", "やさいを手に入れた");
	}
	if (typeof saveGame === "function") saveGame(false);
}
/** 素材の在庫数。料理の画面などで見せる */
function getFieldHarvestCounts() {
	return {
		vegetable: fieldVegetable,
		herb: fieldHerb,
		berries: compostBerries,
		nuts: compostNuts,
		melon: fieldMelon
	};
}
function getCompostSaveState() {
	return {
		berries: compostBerries,
		nuts: compostNuts
	};
}
function restoreCompostSaveState(state) {
	// 旧セーブの growth(丘の成長)と festivalFruits(まつりの実り)はここでは読まない。
	// festivalFruits の換金は save.ts のマイグレーションが一回だけ行う。
	compostBerries = Math.max(0, Math.floor(Number(state?.berries) || 0));
	compostNuts = Math.max(0, Math.floor(Number(state?.nuts) || 0));
}
window.getCompostSaveState = getCompostSaveState;
window.restoreCompostSaveState = restoreCompostSaveState;
window.consumeFieldHarvest = consumeFieldHarvest;
window.grantFieldHarvest = grantFieldHarvest;
window.getFieldSaveState = getFieldSaveState;
window.restoreFieldSaveState = restoreFieldSaveState;
window.getFieldHarvestCounts = getFieldHarvestCounts;
