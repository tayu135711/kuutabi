let stageRunLedger = null;
function stageRunAllFighters() {
	const out = [];
	const pushAll = (list) => {
		if (!Array.isArray(list)) return;
		for (const f of list) if (f && !out.includes(f)) out.push(f);
	};
	if (typeof window !== "undefined" && typeof window.getAllFighters === "function") {
		try {
			pushAll(window.getAllFighters());
		} catch {}
	}
	if (typeof window !== "undefined") {
		pushAll(window.party);
		pushAll(window.box);
	}
	return out;
}
function stageRunEquipObjects() {
	const set = new Set();
	const addAll = (list) => {
		if (!Array.isArray(list)) return;
		for (const it of list) if (it) set.add(it);
	};
	if (typeof window !== "undefined") {
		addAll(window.playerEquipInventory);
		addAll(window.signatureEquipInventory);
	}
	for (const f of stageRunAllFighters()) {
		if (f.signatureEquip) set.add(f.signatureEquip);
		if (f.equips) {
			for (const part of [
				"頭",
				"服",
				"足"
			]) {
				if (f.equips[part]) set.add(f.equips[part]);
			}
		}
	}
	return set;
}
function stageRunFurnitureCounts() {
	const counts = new Map();
	const add = (key, n) => {
		if (!key || !n) return;
		counts.set(key, (counts.get(key) || 0) + n);
	};
	if (typeof decorationInventory !== "undefined" && decorationInventory) {
		for (const [key, n] of Object.entries(decorationInventory)) add(key, Number(n) || 0);
	}
	if (typeof placedDecorations !== "undefined" && placedDecorations) {
		for (const key of Object.values(placedDecorations)) add(key, 1);
	}
	return counts;
}
function stageRunTreasureMaps() {
	const set = new Set();
	const flags = typeof window !== "undefined" && typeof window.storyFlags !== "undefined" ? window.storyFlags : typeof storyFlags !== "undefined" ? storyFlags : null;
	if (flags) {
		for (const key of Object.keys(flags)) {
			if (key.startsWith("treasure_map_") && flags[key]) set.add(key.slice("treasure_map_".length));
		}
	}
	return set;
}
function beginStageRunLedger(info) {
	const fighters = stageRunAllFighters();
	const fighterLevels = new Map();
	for (const f of fighters) fighterLevels.set(f, {
		name: f.name || "",
		level: Number(f.level) || 1
	});
	stageRunLedger = {
		kind: info && info.kind || "stage",
		stageNo: info && typeof info.stageNo === "number" ? info.stageNo : null,
		label: info && info.label || "",
		coins: 0,
		exp: 0,
		diamonds: 0,
		proofs: 0,
		items: new Map(),
		evolutions: [],
		fighterLevels,
		fighterSet: new Set(fighters),
		equipSet: stageRunEquipObjects(),
		caughtSet: typeof caughtMonsters !== "undefined" && caughtMonsters ? new Set(caughtMonsters) : new Set(),
		dexMilestoneSet: typeof dexClaimedMilestones !== "undefined" && dexClaimedMilestones ? new Set(dexClaimedMilestones) : new Set(),
		furnitureCounts: stageRunFurnitureCounts(),
		shipPartSet: typeof window !== "undefined" && typeof window.getOwnedShipParts === "function" ? new Set(window.getOwnedShipParts()) : new Set(),
		storyItemSet: typeof storyItems !== "undefined" && storyItems ? new Set(storyItems) : new Set(),
		treasureMapSet: stageRunTreasureMaps()
	};
}
window.beginStageRunLedger = beginStageRunLedger;
function isStageRunLedgerActive() {
	return !!stageRunLedger;
}
window.isStageRunLedgerActive = isStageRunLedgerActive;
function getStageRunLedgerKind() {
	return stageRunLedger ? stageRunLedger.kind : "";
}
window.getStageRunLedgerKind = getStageRunLedgerKind;
function recordStageRunCoins(amount) {
	if (!stageRunLedger || !Number.isFinite(amount) || amount <= 0) return;
	stageRunLedger.coins += Math.floor(amount);
}
window.recordStageRunCoins = recordStageRunCoins;
function recordStageRunExp(amount) {
	if (!stageRunLedger || !Number.isFinite(amount) || amount <= 0) return;
	stageRunLedger.exp += Math.floor(amount);
}
window.recordStageRunExp = recordStageRunExp;
function recordStageRunDiamonds(amount) {
	if (!stageRunLedger || !Number.isFinite(amount) || amount <= 0) return;
	stageRunLedger.diamonds += Math.floor(amount);
}
window.recordStageRunDiamonds = recordStageRunDiamonds;
function recordStageRunProofs(amount) {
	if (!stageRunLedger || !Number.isFinite(amount) || amount <= 0) return;
	stageRunLedger.proofs += Math.floor(amount);
}
window.recordStageRunProofs = recordStageRunProofs;
/** どうぐ・実り・魚・えさなど、個数で数える獲得。key は集計キー、label は表示名 */
function recordStageRunItem(key, label, count = 1, icon = "🎒") {
	if (!stageRunLedger || !key || !Number.isFinite(count) || count <= 0) return;
	const cur = stageRunLedger.items.get(key);
	if (cur) cur.count += Math.floor(count);
	else stageRunLedger.items.set(key, {
		label,
		icon,
		count: Math.floor(count)
	});
}
window.recordStageRunItem = recordStageRunItem;
function recordStageRunEvolution(preName, postName) {
	if (!stageRunLedger || !postName) return;
	stageRunLedger.evolutions.push(preName ? `${preName} → ${postName}` : postName);
}
window.recordStageRunEvolution = recordStageRunEvolution;
function stageRunEquipLabel(item) {
	if (item && typeof item.key === "string" && typeof window !== "undefined" && typeof window.getSignatureEquipDef === "function") {
		const def = window.getSignatureEquipDef(item.key);
		if (def) return {
			label: `${def.name}（専用装備）`,
			icon: "✨"
		};
	}
	const partIcon = {
		"頭": "👑",
		"服": "🛡️",
		"足": "👢"
	};
	const rarity = Number(item && item.rarity) || 0;
	const stars = rarity > 0 ? ` ${"★".repeat(Math.min(5, rarity))}` : "";
	return {
		label: `${item && item.name || "そうび"}${stars}`,
		icon: partIcon[item && item.part] || "⚔️"
	};
}
/** 入場中の獲得を、クリア結果に出す行の一覧にする (台帳は閉じない) */
function buildStageRunLootEntries() {
	if (!stageRunLedger) return [];
	const L = stageRunLedger;
	const entries = [];
	const push = (sort, icon, label, iconHtml) => {
		entries.push({
			sort,
			icon,
			label,
			iconHtml
		});
	};
	// 2026/12/13 ユーザー指示: クリア画面は仲間と持ち物だけ。コイン・経験値・レベルアップ・図鑑の行は出さない(報酬は不変)
	const fightersNow = stageRunAllFighters();
	// 新しく仲間になった個体 (捕獲・ストーリー加入・イベント報酬)
	for (const f of fightersNow) {
		if (L.fighterSet.has(f)) continue;
		const lv = Number(f.level) || 1;
		const rarity = Number(f.rarity) || 0;
		const stars = rarity > 0 ? ` ${"★".repeat(Math.min(5, rarity))}` : "";
		push(30, "🍱", `なかま：${f.name || "なかま"} Lv.${lv}${stars}`);
	}
	// どうぐ・実り・魚・えさ (付与経路で記録した分)
	const itemEntries = Array.from(L.items.values()).sort((a, b) => a.label.localeCompare(b.label, "ja"));
	for (const it of itemEntries) {
		push(40, it.icon, it.count > 1 ? `${it.label} ×${it.count}` : it.label);
	}
	// 装備 (実状態の差分。同じ名前はまとめる)
	const equipCounts = new Map();
	for (const item of stageRunEquipObjects()) {
		if (L.equipSet.has(item)) continue;
		const { label, icon } = stageRunEquipLabel(item);
		const cur = equipCounts.get(label);
		if (cur) cur.count++;
		else equipCounts.set(label, {
			label,
			icon,
			count: 1
		});
	}
	for (const e of Array.from(equipCounts.values()).sort((a, b) => a.label.localeCompare(b.label, "ja"))) {
		push(50, e.icon, e.count > 1 ? `${e.label} ×${e.count}` : e.label);
	}
	// 2026/12/16: 家具はクリア画面に表示しない(付与は不変)
	// 船パーツ
	if (typeof window !== "undefined" && typeof window.getOwnedShipParts === "function") {
		for (const key of window.getOwnedShipParts()) {
			if (L.shipPartSet.has(key)) continue;
			const def = typeof window.getShipPartDef === "function" ? window.getShipPartDef(key) : null;
			push(61, "⛵", `船パーツ：${def && def.name || "船パーツ"}`);
		}
	}
	// 証アイテム (ボスの証など)
	if (typeof storyItems !== "undefined" && storyItems) {
		const storyDefs = typeof window !== "undefined" && window.STORY_ITEMS ? Object.values(window.STORY_ITEMS) : [];
		const gained = [];
		storyItems.forEach((id) => {
			if (!L.storyItemSet.has(id)) gained.push(id);
		});
		gained.sort();
		for (const id of gained) {
			const def = storyDefs.find((x) => x && x.id === id);
			push(62, "証", def && def.name || "証", "<span class=\"icon-proof\"></span>");
		}
	}
	// お宝地図
	for (const id of Array.from(stageRunTreasureMaps()).sort()) {
		if (!L.treasureMapSet.has(id)) push(63, "🗺️", "お宝地図");
	}
	entries.sort((a, b) => a.sort - b.sort || a.label.localeCompare(b.label, "ja"));
	return entries;
}
window.buildStageRunLootEntries = buildStageRunLootEntries;
/** クリア結果を表示する時点で台帳を閉じ、表示行を返す */
function finishStageRunLedger() {
	const entries = buildStageRunLootEntries();
	stageRunLedger = null;
	return entries;
}
window.finishStageRunLedger = finishStageRunLedger;
/** 全滅・リタイア・中断では獲得一覧を出さずに台帳を捨てる */
function discardStageRunLedger() {
	stageRunLedger = null;
}
window.discardStageRunLedger = discardStageRunLedger;
