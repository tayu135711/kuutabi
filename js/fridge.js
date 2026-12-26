/**
* ラッピング映像の差し込み口 (2026/12/18 決定)。
* 成功用(短い)と大成功用(別の長め)の2つを用意する。素材がまだ無いため
* 今回はどちらも null(=映像なし・通常演出)。素材が届いたらここへパスを入れるだけで、
* UI側は getWrapVideoSource(result) の戻り値があれば映像、無ければ通常演出に倒せる。
*/
const WRAP_VIDEO_SOURCES = {
	success: null,
	great: null
};
/** 判定結果に対応する映像の差し込み口。失敗・未判定・素材なしは null(通常演出) */
function getWrapVideoSource(result) {
	if (result === "success" || result === "great") return WRAP_VIDEO_SOURCES[result];
	return null;
}
const EXPIRY_PRINT_POSITIONS = [
	"back",
	"bottom",
	"side"
];
/** 配置が有効か(段0-2・マス0-3・ページ0以上がそろっているか) */
function isFridgePlaced(fighter) {
	if (!fighter) return false;
	return Number.isInteger(fighter.fridgeShelf) && fighter.fridgeShelf >= 0 && fighter.fridgeShelf < FRIDGE_SHELF_COUNT && Number.isInteger(fighter.fridgeSlot) && fighter.fridgeSlot >= 0 && fighter.fridgeSlot < FRIDGE_SHELF_CAP && Number.isInteger(fighter.fridgePage) && fighter.fridgePage >= 0;
}
/** 旧配置(各段6体時代の slot 4/5)か。読み替え前でも段だけは有効として扱う */
function isLegacyFridgePlaced(fighter) {
	if (!fighter) return false;
	return Number.isInteger(fighter.fridgeShelf) && fighter.fridgeShelf >= 0 && fighter.fridgeShelf < FRIDGE_SHELF_COUNT && Number.isInteger(fighter.fridgeSlot) && fighter.fridgeSlot >= FRIDGE_SHELF_CAP && fighter.fridgeSlot <= 5 && Number.isInteger(fighter.fridgePage) && fighter.fridgePage >= 0;
}
/**
* 冷蔵庫まわりのフィールドを補完・検証する。
* - 期限印字場所が未決定ならランダムに決める(個体ごとに固定される)
* - 配置が壊れていれば未配置(null)に戻す
* - ラップ判定が不正値なら未判定(null)、失敗・未判定なら wrapped=false
* - ラップ上乗せの反映量と wrapped の食い違いを直す(反映済みなのに外れている等)
*/
function ensureFridgeFields(fighter, rng = Math.random) {
	if (!fighter) return fighter;
	if (!EXPIRY_PRINT_POSITIONS.includes(fighter.expiryPrintPos)) {
		const r = Math.min(.999999, Math.max(0, rng()));
		fighter.expiryPrintPos = EXPIRY_PRINT_POSITIONS[Math.floor(r * EXPIRY_PRINT_POSITIONS.length)];
	}
	if (typeof fighter.expiryChecked !== "boolean") fighter.expiryChecked = false;
	// 旧配置(slot 4/5)はここでは消さない。autoPlaceFridge が同じ段へ読み替える
	if (!isFridgePlaced(fighter) && !isLegacyFridgePlaced(fighter)) {
		fighter.fridgeShelf = null;
		fighter.fridgeSlot = null;
		fighter.fridgePage = null;
	}
	if (fighter.wrapResult !== "fail" && fighter.wrapResult !== "success" && fighter.wrapResult !== "great") {
		fighter.wrapResult = null;
	}
	if (typeof fighter.wrapBonusHp !== "number" || !Number.isFinite(fighter.wrapBonusHp) || fighter.wrapBonusHp < 0) fighter.wrapBonusHp = 0;
	if (typeof fighter.wrapBonusAtk !== "number" || !Number.isFinite(fighter.wrapBonusAtk) || fighter.wrapBonusAtk < 0) fighter.wrapBonusAtk = 0;
	const canWrap = fighter.wrapResult === "success" || fighter.wrapResult === "great";
	if (!canWrap) fighter.wrapped = false;
	if (typeof fighter.wrapped !== "boolean") fighter.wrapped = false;
	// 上乗せの反映状態を wrapped に合わせる(直接 wrapped を書き換えた場合の自己修復)。
	// 片側だけ記録が壊れた場合も、欠けた側だけを補う(2026/12/20 バグ点検)
	if (fighter.wrapped && (fighter.wrapBonusHp === 0 || fighter.wrapBonusAtk === 0)) {
		applyWrapStatBonus(fighter);
	} else if (!fighter.wrapped && (fighter.wrapBonusHp > 0 || fighter.wrapBonusAtk > 0)) {
		removeWrapStatBonus(fighter);
	}
	return fighter;
}
/**
* 未配置の仲間を空きマスへ自動配置する。順序は中段→下段→上段(仕様: 中段から順)、
* ページが埋まったら次のページへ進むので、未配置は残らない。
* 既に配置済みの仲間は動かさない。同じマスの重なりは後から来た方を未配置として置き直す。
* 戻り値: 新しく配置した人数。
*/
function autoPlaceFridge(boxList) {
	if (!Array.isArray(boxList)) return 0;
	const occupied = new Set();
	const keyOf = (page, shelf, slot) => `${page}:${shelf}:${slot}`;
	const unplaced = [];
	const legacy = [];
	for (const fighter of boxList) {
		if (!fighter) continue;
		ensureFridgeFields(fighter);
		if (isFridgePlaced(fighter)) {
			const key = keyOf(fighter.fridgePage, fighter.fridgeShelf, fighter.fridgeSlot);
			if (!occupied.has(key)) {
				occupied.add(key);
				continue;
			}
			// 重なっていたら未配置に戻して置き直す
			fighter.fridgeShelf = null;
			fighter.fridgeSlot = null;
			fighter.fridgePage = null;
		} else if (isLegacyFridgePlaced(fighter)) {
			legacy.push(fighter);
			continue;
		}
		unplaced.push(fighter);
	}
	// 旧配置(slot 4/5)の読み替え: 段(鮮度倍率)は保ち、元のページ以降の同じ段の空きへ移す
	let placed = 0;
	for (const fighter of legacy) {
		const shelf = fighter.fridgeShelf;
		const fromPage = fighter.fridgePage;
		let done = false;
		for (let page = fromPage; !done; page++) {
			for (let slot = 0; slot < FRIDGE_SHELF_CAP; slot++) {
				const key = keyOf(page, shelf, slot);
				if (occupied.has(key)) continue;
				fighter.fridgePage = page;
				fighter.fridgeShelf = shelf;
				fighter.fridgeSlot = slot;
				occupied.add(key);
				placed++;
				done = true;
				break;
			}
		}
	}
	const shelfOrder = [
		1,
		2,
		0
	];
	for (const fighter of unplaced) {
		let done = false;
		for (let page = 0; !done; page++) {
			for (const shelf of shelfOrder) {
				for (let slot = 0; slot < FRIDGE_SHELF_CAP; slot++) {
					const key = keyOf(page, shelf, slot);
					if (occupied.has(key)) continue;
					fighter.fridgePage = page;
					fighter.fridgeShelf = shelf;
					fighter.fridgeSlot = slot;
					occupied.add(key);
					placed++;
					done = true;
					break;
				}
				if (done) break;
			}
		}
	}
	// 空きページを詰める(2026/12/20 バグ点検): 捨てる・パーティへ戻す等で前のページが
	// 空になると、空のページが表示され続けた。ページの並び順・段・マスは保ったまま
	// 使われているページだけを0から振り直す(鮮度倍率は段で決まるので変わらない)。
	const usedPages = Array.from(new Set(boxList.filter((f) => f && isFridgePlaced(f)).map((f) => f.fridgePage))).sort((a, b) => a - b);
	if (usedPages.some((page, i) => page !== i)) {
		const remap = new Map(usedPages.map((page, i) => [page, i]));
		for (const fighter of boxList) {
			if (fighter && isFridgePlaced(fighter)) fighter.fridgePage = remap.get(fighter.fridgePage);
		}
	}
	return placed;
}
/** 棚の鮮度減り倍率(FRIDGE_DECAY_MULT に掛ける)。未配置は中段扱い1.0 */
function fridgeShelfDecayMult(fighter) {
	// 読み替え前の旧配置でも段の倍率は効かせる(ロード時のオフライン劣化が autoPlace より先のため)
	if (!fighter || !isFridgePlaced(fighter) && !isLegacyFridgePlaced(fighter)) return FRIDGE_SHELF_DECAY_MULTS[1] ?? 1;
	return FRIDGE_SHELF_DECAY_MULTS[fighter.fridgeShelf] ?? 1;
}
/** ラップ中の鮮度減り倍率。成功0.7/大成功0.4、それ以外(未ラップ・失敗)は1 */
function wrapDecayMult(fighter) {
	if (!fighter || !fighter.wrapped) return 1;
	if (fighter.wrapResult === "success" || fighter.wrapResult === "great") return WRAP_DECAY_MULT[fighter.wrapResult];
	return 1;
}
/** ラップ中のステータス倍率。成功1.05/大成功1.10、それ以外は1 */
function wrapStatMult(fighter) {
	if (!fighter || !fighter.wrapped) return 1;
	if (fighter.wrapResult === "success" || fighter.wrapResult === "great") return 1 + WRAP_STAT_BONUS[fighter.wrapResult];
	return 1;
}
/** ラップ上乗せを maxHp/atk へ反映する(反映量を記録するので外すときに正確に戻せる) */
function applyWrapStatBonus(fighter) {
	if (!fighter || fighter.wrapResult !== "success" && fighter.wrapResult !== "great") return;
	const bonus = WRAP_STAT_BONUS[fighter.wrapResult];
	// 記録がある側は反映済みとして触らず、欠けた側だけを補う(片側破損の自己修復)
	if (!((fighter.wrapBonusHp || 0) > 0)) {
		const hpBonus = Math.max(1, Math.round((fighter.maxHp || 0) * bonus));
		fighter.wrapBonusHp = hpBonus;
		fighter.maxHp = (fighter.maxHp || 0) + hpBonus;
		if (fighter.hp > 0) fighter.hp = Math.min(fighter.maxHp, fighter.hp + hpBonus);
	}
	if (!((fighter.wrapBonusAtk || 0) > 0)) {
		const atkBonus = Math.max(1, Math.round((fighter.atk || 0) * bonus));
		fighter.wrapBonusAtk = atkBonus;
		fighter.atk = (fighter.atk || 0) + atkBonus;
	}
}
/** ラップ上乗せを外す(反映量ぶんだけ戻す。レベルアップ等の伸びは残る) */
function removeWrapStatBonus(fighter) {
	if (!fighter) return;
	const hpBonus = fighter.wrapBonusHp || 0;
	const atkBonus = fighter.wrapBonusAtk || 0;
	if (hpBonus <= 0 && atkBonus <= 0) return;
	fighter.maxHp = Math.max(1, (fighter.maxHp || 0) - hpBonus);
	fighter.atk = Math.max(0, (fighter.atk || 0) - atkBonus);
	if (fighter.hp > 0) fighter.hp = Math.max(1, Math.min(fighter.maxHp, fighter.hp - hpBonus));
	else fighter.hp = Math.min(fighter.hp || 0, fighter.maxHp);
	fighter.wrapBonusHp = 0;
	fighter.wrapBonusAtk = 0;
}
/**
* ラップを着ける/外す(UIは wrapped を直接書き換えずこれを使うこと)。
* 成功・大成功の個体だけ着けられる。外しても判定結果は残り、再度包むと同じ結果が効く。
* 戻り値: 状態が変わったら true。
*/
function setFridgeWrapped(fighter, wrapped) {
	if (!fighter) return false;
	ensureFridgeFields(fighter);
	const canWrap = fighter.wrapResult === "success" || fighter.wrapResult === "great";
	const next = !!wrapped && canWrap;
	if (fighter.wrapped === next) return false;
	fighter.wrapped = next;
	if (next) applyWrapStatBonus(fighter);
	else removeWrapStatBonus(fighter);
	return true;
}
/**
* ラッピング判定(1キャラ1回)。未判定のときだけ判定し、結果を返す。
* 大成功15% / 成功55% / 失敗30%。成功・大成功はそのままラップ中になり上乗せが付く。
* 判定済みなら何もせず null を返す(やり直し不可)。
*/
function judgeWrap(fighter, rng = Math.random) {
	if (!fighter) return null;
	ensureFridgeFields(fighter);
	if (fighter.wrapResult === "fail" || fighter.wrapResult === "success" || fighter.wrapResult === "great") return null;
	const r = rng();
	// 0.15+0.55 が浮動小数点で 0.7000000000000001 になるため、境界は丸めて比べる
	const successThreshold = Math.round((WRAP_GREAT_RATE + WRAP_SUCCESS_RATE) * 1e9) / 1e9;
	const result = r < WRAP_GREAT_RATE ? "great" : r < successThreshold ? "success" : "fail";
	fighter.wrapResult = result;
	if (result === "fail") {
		fighter.wrapped = false;
	} else {
		fighter.wrapped = true;
		applyWrapStatBonus(fighter);
	}
	return result;
}
/** カビの感染源になるか(かびていて、ラップされていない) */
function isFridgeMoldSource(fighter) {
	return !!fighter && !!fighter.molded && !fighter.wrapped;
}
/**
* 冷蔵庫のカビ感染。配置済みで感染源(molded かつ未ラップ)の各個体が、
* 同じページ・同じ段の左右隣の未カビ個体1体へうつす(左を優先)。
* 1回の呼び出しで新しく感染した個体からは連鎖しない(島帰還ごとに1歩ずつ広がる)。
* パーティは対象外(box だけを渡すこと)。戻り値: 新しく感染した仲間の名前の配列。
*/
function spreadFridgeMold(boxList) {
	if (!Array.isArray(boxList)) return [];
	autoPlaceFridge(boxList);
	const byPosition = new Map();
	for (const fighter of boxList) {
		if (!fighter) continue;
		ensureFridgeFields(fighter);
		if (isFridgePlaced(fighter)) {
			byPosition.set(`${fighter.fridgePage}:${fighter.fridgeShelf}:${fighter.fridgeSlot}`, fighter);
		}
	}
	// 腐らない仲間(タケオ・桜餅・お絵かき等、鮮度対象外)は感染源にも感染先にもしない
	const canMold = (f) => typeof isFreshnessTarget !== "function" || isFreshnessTarget(f);
	// 感染源は呼び出し時点の状態で固定する(新規感染からの連鎖を防ぐ)
	const sources = boxList.filter((f) => f && isFridgePlaced(f) && isFridgeMoldSource(f) && canMold(f));
	const newlyInfected = [];
	for (const source of sources) {
		const page = source.fridgePage;
		const shelf = source.fridgeShelf;
		const slot = source.fridgeSlot;
		for (const neighborSlot of [slot - 1, slot + 1]) {
			if (neighborSlot < 0 || neighborSlot >= FRIDGE_SHELF_CAP) continue;
			const neighbor = byPosition.get(`${page}:${shelf}:${neighborSlot}`);
			if (!neighbor || neighbor.molded || newlyInfected.includes(neighbor) || !canMold(neighbor)) continue;
			newlyInfected.push(neighbor);
			neighbor.molded = true;
			neighbor.moldedFrom = source.typeRef ? source.typeRef.name || source.name : source.name;
			break;
		}
	}
	return newlyInfected.map((f) => f.name);
}
/**
* 期限印字の表示用情報。冷蔵庫では「あと○日」を出さない方針なので残り日数は出さず、
* 期限の種類(消費/賞味)と状態名だけを返す。UIは pos の場所へ text を印字する。
* kind: 'use'=消費期限(赤印字) / 'best'=賞味期限(黒印字)。
*/
function expiryPrintLabel(fighter) {
	ensureFridgeFields(fighter);
	let kind = "use";
	if (typeof getDeadlineType === "function") {
		kind = getDeadlineType(fighter) === "best" ? "best" : "use";
	} else if (typeof FRESHNESS_TABLE !== "undefined") {
		const name = fighter.typeRef ? fighter.typeRef.name : fighter.name;
		const table = name ? FRESHNESS_TABLE[name] : undefined;
		if (table) kind = table.deadlineType;
	}
	// 状態名は経過時間と期限から直接出す(tickFreshness の副作用を起こさない)
	let status = "新鮮";
	const name = fighter.typeRef ? fighter.typeRef.name : fighter.name;
	const table = typeof FRESHNESS_TABLE !== "undefined" && name ? FRESHNESS_TABLE[name] : undefined;
	if (table) {
		const elapsed = fighter.freshnessElapsedMs || 0;
		if (elapsed >= table.useByMs) status = kind === "use" ? "消費期限切れ" : "傷んでいる";
		else if (elapsed >= table.bestBeforeMs) status = kind === "use" ? "もうすぐ期限" : "賞味期限切れ";
	}
	const label = kind === "use" ? "消費期限" : "賞味期限";
	return {
		kind,
		pos: fighter.expiryPrintPos,
		text: `${label}・${status}`,
		checked: !!fighter.expiryChecked,
		status
	};
}
// 他のファイル(UI担当・freshness・island-stage)からも参照できるよう公開
window.WRAP_VIDEO_SOURCES = WRAP_VIDEO_SOURCES;
window.getWrapVideoSource = getWrapVideoSource;
window.ensureFridgeFields = ensureFridgeFields;
window.isFridgePlaced = isFridgePlaced;
window.isLegacyFridgePlaced = isLegacyFridgePlaced;
window.autoPlaceFridge = autoPlaceFridge;
window.fridgeShelfDecayMult = fridgeShelfDecayMult;
window.wrapDecayMult = wrapDecayMult;
window.wrapStatMult = wrapStatMult;
window.setFridgeWrapped = setFridgeWrapped;
window.judgeWrap = judgeWrap;
window.isFridgeMoldSource = isFridgeMoldSource;
window.spreadFridgeMold = spreadFridgeMold;
window.expiryPrintLabel = expiryPrintLabel;
