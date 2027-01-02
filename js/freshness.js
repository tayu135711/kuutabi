/**
* このfighterが鮮度システムの対象かどうか(仲間モンスターのみ。トレーナー/ゲストNPCは対象外)
*/
function isFreshnessTarget(fighter) {
	if (!fighter || fighter.isTrainer || fighter.isGuestNPC) return false;
	const name = fighter.typeRef ? fighter.typeRef.name : fighter.name;
	return !!(name && FRESHNESS_TABLE[name]);
}
/**
* 捕獲した瞬間に呼ぶ。鮮度まわりのフィールドを初期化する(freshness100%からのスタートに相当)
*/
function initFreshness(fighter) {
	fighter.freshnessElapsedMs = 0;
	fighter.lastFreshnessTick = Date.now();
}
/**
* いま、この仲間の鮮度が「現実の1ミリ秒あたり何ミリ秒ぶん」進むか(劣化の進む速さ)。
*   パーティ在籍中 = 1倍 / ステージ7の熱の中 = STAGE7_HEAT_DECAY_MULT倍 / ボックス(冷蔵庫) = FRIDGE_DECAY_MULT倍
*   パーティにもボックスにもいない(戦闘中の一時ゲスト等) = 0(進めない)
* tickFreshness(実際に進める)と、期限までの残り時間の表示(getFreshnessDeadlineText)が同じ値を使う。
*/
function getFreshnessDecayMult(fighter) {
	const inParty = typeof party !== "undefined" && party.indexOf(fighter) !== -1;
	const inBox = typeof box !== "undefined" && box.indexOf(fighter) !== -1;
	if (inParty) {
		// 2026/08/05 追加: ステージ7(焼肉の島)は溶岩グリルの熱で「真夏の暑さ」状態になっており、
		// その最中(島に戻っていない間)だけ鮮度劣化がSTAGE7_HEAT_DECAY_MULT倍で進む
		const islandVisible = document.getElementById("island-overlay")?.style.display !== "none";
		const inStage7Heat = typeof currentStageNo !== "undefined" && currentStageNo === 7 && !islandVisible;
		// 2026/12/13 追加(ステージ14刷新「迷宮全体が冷蔵庫」): 冷蔵庫の棚ごとに
		// 鮮度の進みが変わる。倍率は maze-stage14-16.ts の温度帯判定が
		// window.__stage14FreshnessMult に置く(野菜室=1 / 冷蔵棚=冷蔵庫と同じ /
		// 冷凍棚=その半分)。ステージ14の外では効かない。
		const stage14Mult = !islandVisible && typeof currentStageNo !== "undefined" && currentStageNo === 14 && typeof currentMapMode !== "undefined" && currentMapMode === "stage" && !(typeof isCurrentVillage !== "undefined" && isCurrentVillage) && typeof window !== "undefined" && typeof window.__stage14FreshnessMult === "number" ? window.__stage14FreshnessMult : null;
		const base = inStage7Heat ? STAGE7_HEAT_DECAY_MULT : stage14Mult !== null ? stage14Mult : 1;
		return base * (fighter.freshnessDecayMult || 1);
	}
	if (inBox) {
		// 2026/12/18 追加(冷蔵庫仕様): 基礎倍率に棚倍率(上1.2/中1.0/下0.7・未配置は中段扱い)と
		// ラップ倍率(成功0.7/大成功0.4)を掛ける。fridge.ts が無い環境(単体テスト)では従来どおり。
		const shelfMult = typeof window !== "undefined" && typeof window.fridgeShelfDecayMult === "function" ? window.fridgeShelfDecayMult(fighter) : 1;
		const wrapMult = typeof window !== "undefined" && typeof window.wrapDecayMult === "function" ? window.wrapDecayMult(fighter) : 1;
		return (typeof FRIDGE_DECAY_MULT === "number" ? FRIDGE_DECAY_MULT : 0) * shelfMult * wrapMult * (fighter.freshnessDecayMult || 1);
	}
	return 0;
}
/**
* 経過した壁時計時間ぶんだけ freshnessElapsedMs を進める。
* 【2026/08/09 修正】「ボックス(冷蔵庫)预け中は完全停止」だった仕様を、
* 「冷蔵庫の中でも現実は少しずつ傷む」に合わせて FRIDGE_DECAY_MULT 倍のスロー劣化へ変更。
* これにより「とりあえず全部冷蔵庫に避難させればノーリスク」という抜け道を弱めつつ、
* パーティ在籍中(通常速度、ステージ7では加速)との差は保っている。
* lastFreshnessTickは、呼ばれるたびに常に現在時刻へ更新しておく(=経過時間を溜め込ませない)。
*/
function tickFreshness(fighter) {
	// 2026/12/25 修正(周AQ): 冷蔵庫の全回復は鮮度対象外(お絵かき味方等)にも効かせる。
	// 以前は対象外が早期returnで、ひんしのまま冷蔵庫に残り続けていた(表示と実態は
	// 合っていたが「ボックス=休憩所」の仕様から外れていた)。鮮度の進行自体は従来どおり対象のみ。
	if (!isFreshnessTarget(fighter)) {
		if (typeof box !== "undefined" && box.indexOf(fighter) !== -1) {
			if (fighter.hp < fighter.maxHp) fighter.hp = fighter.maxHp;
			if (typeof fighter.mp === "number" && fighter.mp < fighter.maxMp) fighter.mp = fighter.maxMp;
		}
		return;
	}
	if (typeof fighter.freshnessElapsedMs !== "number") initFreshness(fighter);
	const now = Date.now();
	const last = fighter.lastFreshnessTick || now;
	// 2026/12/08 修正(監視監査): 端末の時計が大きく進んだ場合に、1回のtickで
	// 数日ぶんの劣化が入らないよう上限を付ける(オフライン劣化の30分上限とそろえる)。
	const elapsed = Math.min(Math.max(0, now - last), 30 * 60 * 1e3);
	const inBox = typeof box !== "undefined" && box.indexOf(fighter) !== -1;
	const mult = getFreshnessDecayMult(fighter);
	if (inBox) {
		// 2026/10/13 修正: 2026/10/07の「ボックスに入れると鮮度が回復する」仕様をやめ、鮮度は
		// FRIDGE_DECAY_MULT倍のスロー劣化(=遅らせるだけ)に戻した。学びの回廊で教えている
		// 「冷蔵庫は菌を殺すのではなく、増える速度を遅らせるだけ」と食い違っていたため。
		// 傷んでしまった個体は、ボックスに入れても新鮮には戻らない。
		// 2026/12/03 変更(バグ修正の弾): HP・MPの回復(ボックス=休憩所)は全回復にする(ポケモン式・意図的な仕様)。
		// 以前は Math.max(1, ...) の下限で、呼ぶたびに+1以上回復するため実質即全回復になっていた。
		// 下限バグを直すかわりに、全回復を仕様としてはっきりさせる。
		if (fighter.hp < fighter.maxHp) fighter.hp = fighter.maxHp;
		if (typeof fighter.mp === "number" && fighter.mp < fighter.maxMp) fighter.mp = fighter.maxMp;
	}
	fighter.freshnessElapsedMs = (fighter.freshnessElapsedMs || 0) + elapsed * mult;
	fighter.lastFreshnessTick = now;
}
/** パーティ・ボックス全員ぶんの鮮度をまとめて進める(スタミナのregenStaminaと同じタイミングで呼べばOK) */
function tickAllFreshness() {
	party.forEach(tickFreshness);
	if (typeof box !== "undefined") box.forEach(tickFreshness);
	// 2026/12/03 追加: 期限切れになった仲間はかびる(下の checkMoldedFighters)。
	checkMoldedFighters();
}
const PRESENT_DEFS = [
	{
		kind: "berry",
		name: "野いちご",
		minutes: 30,
		desc: "最大HP+2・期限が 30分 のびる",
		stat: "hp",
		statLabel: "最大HP",
		amount: 2,
		cap: 30
	},
	{
		kind: "nuts",
		name: "木の実",
		minutes: 30,
		desc: "こうげき+1・期限が 30分 のびる",
		stat: "atk",
		statLabel: "こうげき",
		amount: 1,
		cap: 10
	},
	{
		kind: "fish",
		name: "新鮮な魚",
		minutes: 60,
		desc: "最大MP+2・期限が 60分 のびる",
		stat: "mp",
		statLabel: "最大MP",
		amount: 2,
		cap: 20
	}
];
/** プレゼント育成の合計(1体あたり)。壊れた値や上限超えは上限に丸める */
function getPresentBonus(fighter) {
	const clean = (v, cap) => {
		const n = typeof v === "number" && Number.isFinite(v) ? Math.floor(v) : 0;
		return Math.max(0, Math.min(cap, n));
	};
	const capOf = (kind) => {
		const def = PRESENT_DEFS.find((p) => p.kind === kind);
		return def ? def.cap : 0;
	};
	return {
		hp: clean(fighter ? fighter.presentBonusHp : 0, capOf("berry")),
		atk: clean(fighter ? fighter.presentBonusAtk : 0, capOf("nuts")),
		mp: clean(fighter ? fighter.presentBonusMp : 0, capOf("fish"))
	};
}
/** かびた仲間かどうか */
function isMoldedFighter(fighter) {
	return !!fighter && !!fighter.molded;
}
/** 表示用の名前。かびた仲間は「かびた○○」と出す(元の名前は fighter.name のまま) */
function getMoldedDisplayName(fighter) {
	if (!fighter) return "";
	return fighter.molded ? `かびた${fighter.name}` : fighter.name;
}
/**
* プレゼントの効果を計算する(純粋関数。材料の消費はしない)。
* 戻り値: ok(あげられるか)・reason(あげられない理由)・newElapsedMs(延ばした後の経過)・
* unmolded(かびが取れるか)・growthAmount(実際に伸びる量。上限で 0 になることがある)・
* growthCapped(育成が上限に達しているか)・extendedMinutes(実際に延びる分数)。
*/
function calcPresentResult(fighter, kind) {
	const def = PRESENT_DEFS.find((p) => p.kind === kind);
	const elapsed = typeof fighter.freshnessElapsedMs === "number" ? fighter.freshnessElapsedMs : 0;
	const none = {
		growthAmount: 0,
		growthCapped: false,
		extendedMinutes: 0
	};
	if (!def) return {
		ok: false,
		reason: "そのプレゼントは ないよ",
		newElapsedMs: elapsed,
		unmolded: false,
		...none
	};
	if (!isFreshnessTarget(fighter)) return {
		ok: false,
		reason: "この仲間に 期限は ないよ",
		newElapsedMs: elapsed,
		unmolded: false,
		...none
	};
	// 育成: 上限までの残りだけ伸びる(2026/12/09 プレゼント育成)
	const bonus = getPresentBonus(fighter);
	const current = bonus[def.stat];
	const growthAmount = Math.max(0, Math.min(def.amount, def.cap - current));
	const growthCapped = current >= def.cap;
	const extendedMinutes = elapsed > 0 ? Math.min(def.minutes, elapsed / MINUTE_MS) : 0;
	// 期限も延びず育成もできないときだけ、材料を消費せずに止める
	if (elapsed <= 0 && growthAmount <= 0) return {
		ok: false,
		reason: "まだ新鮮だよ（いまは 効果がないよ）",
		newElapsedMs: elapsed,
		unmolded: false,
		growthAmount,
		growthCapped,
		extendedMinutes
	};
	const newElapsed = Math.max(0, elapsed - def.minutes * MINUTE_MS);
	const wasMolded = !!fighter.molded;
	// かびが取れるか: 消費期限(useByMs)より手前に戻れば、かびは取れる
	const name = fighter.typeRef ? fighter.typeRef.name : fighter.name;
	const table = name ? FRESHNESS_TABLE[name] : undefined;
	const unmolded = wasMolded && !!table && newElapsed < table.useByMs;
	return {
		ok: true,
		newElapsedMs: newElapsed,
		unmolded,
		growthAmount,
		growthCapped,
		extendedMinutes
	};
}
/** プレゼント育成を実際に反映する(上限は calcPresentResult 側で計算済みの量だけ渡す) */
function applyPresentGrowth(fighter, def, amount) {
	if (!fighter || amount <= 0) return;
	if (def.stat === "hp") {
		fighter.maxHp += amount;
		// 2026/12/29修正(周PI): ひんしの仲間へ現在HPを足すと、ふっかつの
		// くすりなしで復活していた。装備付け外し・ラップ・食べる回復と
		// 同じく、ひんしは0のまま最大HPだけ伸ばす。
		if (fighter.hp > 0) fighter.hp = Math.min(fighter.maxHp, fighter.hp + amount);
		fighter.presentBonusHp = (fighter.presentBonusHp || 0) + amount;
	} else if (def.stat === "atk") {
		fighter.atk += amount;
		fighter.presentBonusAtk = (fighter.presentBonusAtk || 0) + amount;
	} else {
		fighter.maxMp += amount;
		fighter.mp = (fighter.mp || 0) + amount;
		fighter.presentBonusMp = (fighter.presentBonusMp || 0) + amount;
	}
}
/**
* 仲間にプレゼントをあげる。材料を1つ使い、期限を延ばす。かびた仲間は、消費期限より
* 手前に戻ればかびが取れる。成功したら true。
*/
function givePresentToFighter(fighter, kind) {
	if (!fighter) return false;
	const def = PRESENT_DEFS.find((p) => p.kind === kind);
	if (!def) return false;
	// 進みを確定させてから、効果を計算する(材料は、効果があると分かってから使う)
	tickFreshness(fighter);
	const result = calcPresentResult(fighter, kind);
	if (!result.ok) {
		if (typeof showToast === "function") showToast(result.reason || "プレゼントを あげられないよ");
		return false;
	}
	// 材料を1つ使う(無ければここで止まる)
	if (kind === "berry") {
		const ok = typeof window.spendCompostBerries === "function" ? window.spendCompostBerries(1) : false;
		if (!ok) {
			if (typeof showToast === "function") showToast("野いちごが ないよ");
			return false;
		}
	} else if (kind === "nuts") {
		const ok = typeof window.spendCompostNuts === "function" ? window.spendCompostNuts(1) : false;
		if (!ok) {
			if (typeof showToast === "function") showToast("木の実が ないよ");
			return false;
		}
	} else if (kind === "fish") {
		if (typeof consumeOneFish !== "function") {
			if (typeof showToast === "function") showToast("魚が ないよ");
			return false;
		}
		const used = consumeOneFish("eat", FRESHNESS_STATUS.FRESH);
		if (!used) {
			if (typeof showToast === "function") showToast("新鮮な魚が ないよ");
			return false;
		}
	}
	fighter.freshnessElapsedMs = result.newElapsedMs;
	fighter.lastFreshnessTick = Date.now();
	// 2026/12/09 追加: 期限延長とセットで育成を反映する(かびが取れたときも付く)
	applyPresentGrowth(fighter, def, result.growthAmount);
	if (typeof showToast === "function") {
		const parts = [];
		if (result.unmolded) {
			fighter.molded = false;
			fighter.moldedFrom = undefined;
			parts.push(`${escapeHtml(fighter.name)}の かびが とれた！ もとの姿に もどったよ`);
		} else {
			parts.push(`${escapeHtml(fighter.name)}に ${def.name}を あげた！`);
		}
		if (result.growthAmount > 0) parts.push(`${def.statLabel}が ${result.growthAmount} あがった！`);
		// 2026/12/29修正(周MW): 経過が分単位で割り切れないとき(冷蔵庫の
		// スロー劣化・短い経過)小数分数がそのまま出ていた。実際の延長量は
		// 変えず、表示だけ1分未満は「少し」、1分以上は整数分へ丸める。
		if (result.extendedMinutes > 0) {
			parts.push(result.extendedMinutes < 1 ? "期限が 少し のびたよ" : `期限が ${Math.round(result.extendedMinutes)}分 のびたよ`);
		}
		if (result.growthCapped && result.extendedMinutes > 0) parts.push(`（${def.statLabel}の育成は上限だよ）`);
		showToast(parts.join(" "));
	} else if (result.unmolded) {
		fighter.molded = false;
		fighter.moldedFrom = undefined;
	}
	if (typeof saveGame === "function") saveGame(false);
	return true;
}
/**
* 期限切れ(SPOILED)になった仲間をかびにする。パーティ・ボックスの両方が対象。
* 一度かびた仲間は molded フラグが残り、プレゼントで期限を戻すまでかびたまま。
* 島に戻るたび(tickAllFreshness)に呼ぶほか、ボックスを開くときにも呼ぶ。
*/
function checkMoldedFighters() {
	const all = [...typeof party !== "undefined" ? party : [], ...typeof box !== "undefined" ? box : []];
	for (const fighter of all) {
		if (!fighter || fighter.molded) continue;
		if (!isFreshnessTarget(fighter)) continue;
		if (getFreshnessStatus(fighter) !== FRESHNESS_STATUS.SPOILED) continue;
		fighter.molded = true;
		fighter.moldedFrom = fighter.typeRef ? fighter.typeRef.name : fighter.name;
		if (typeof showToast === "function") {
			showToast(`${escapeHtml(fighter.name)}は かびてしまった……！ プレゼントをあげると もどるかも`, { duration: 4200 });
		}
	}
}
window.checkMoldedFighters = checkMoldedFighters;
window.givePresentToFighter = givePresentToFighter;
window.isMoldedFighter = isMoldedFighter;
window.getMoldedDisplayName = getMoldedDisplayName;
window.calcPresentResult = calcPresentResult;
window.PRESENT_DEFS = PRESENT_DEFS;
window.getPresentBonus = getPresentBonus;
/**
* 鮮度の状態を返す (FRESHNESS_STATUS.FRESH / EXPIRED / SPOILED)
* 対象外のfighter(トレーナー・タケオ・テーブル未登録種族)は常にFRESHとして扱う
*/
function getFreshnessStatus(fighter) {
	if (!isFreshnessTarget(fighter)) return FRESHNESS_STATUS.FRESH;
	tickFreshness(fighter);
	const name = fighter.typeRef ? fighter.typeRef.name : fighter.name;
	const table = FRESHNESS_TABLE[name];
	if (!table) return FRESHNESS_STATUS.FRESH;
	const elapsed = fighter.freshnessElapsedMs || 0;
	if (elapsed >= table.useByMs) return FRESHNESS_STATUS.SPOILED;
	if (elapsed >= table.bestBeforeMs) return FRESHNESS_STATUS.EXPIRED;
	return FRESHNESS_STATUS.FRESH;
}
/* ---------------------------------------------------------
期限の種類・状態の名前・期限までの残り時間 (2026/10/13 追加)
--------------------------------------------------------- */
/** この仲間の期限の種類('use'=消費期限型 / 'best'=賞味期限型)。テーブルに無ければ安全側の'use' */
function getDeadlineType(fighter) {
	const name = fighter.typeRef ? fighter.typeRef.name : fighter.name;
	const table = name ? FRESHNESS_TABLE[name] : undefined;
	return table ? table.deadlineType : "use";
}
/**
* 鮮度の状態の呼び名。期限の種類で中身が変わる(魚も'use'として同じ名前を使う)。
*   消費期限型: 新鮮 / もうすぐ期限 / 消費期限切れ
*   賞味期限型: 新鮮 / 賞味期限切れ / 傷んでいる
*/
function getFreshnessStatusName(status, type) {
	if (status === FRESHNESS_STATUS.SPOILED) return type === "use" ? "消費期限切れ" : "傷んでいる";
	if (status === FRESHNESS_STATUS.EXPIRED) return type === "use" ? "もうすぐ期限" : "賞味期限切れ";
	return "新鮮";
}
/** 期限の長さ(ミリ秒)を「12分」「2時間10分」のように読みやすくする。100時間以上は丸める */
function formatDeadlineDuration(ms) {
	// 2026/12/03 修正(第1周B): NaN・Infinity が来ると「NaN分」と表示される。壊れたセーブ由来の
	// NaN はロード側で弾くが、表示側でも 0分 に倒して画面を壊さない。
	if (typeof ms !== "number" || !Number.isFinite(ms)) return "0分";
	const totalMin = Math.max(0, Math.ceil(ms / MINUTE_MS));
	if (totalMin < 60) return `${totalMin}分`;
	const h = Math.floor(totalMin / 60);
	if (h >= 100) return "100時間以上";
	const m = totalMin % 60;
	return m > 0 ? `${h}時間${m}分` : `${h}時間`;
}
/**
* 表示用: この仲間の「期限の説明」を1行で返す(対象外は空文字)。
*   消費期限型の新鮮/もうすぐ期限 … 「消費期限まで あと12分」 / 賞味期限型の新鮮 … 「賞味期限まで あと45分」
*   賞味期限型の賞味期限切れ … 「賞味期限切れ(食べても安全・味は落ちる)」 / 消費期限切れ・傷んでいる … 「(食べると危険)」
* 残り時間は、いまの劣化の進み方(getFreshnessDecayMult)で割った「現実の時間」で出す。
* 冷蔵庫(ボックス)の中なら進みが10倍遅いぶん、残り時間が長く表示される(=冷蔵庫の効果が数字で見える)。
*/
function getFreshnessDeadlineText(fighter) {
	if (!isFreshnessTarget(fighter)) return "";
	const status = getFreshnessStatus(fighter);
	const type = getDeadlineType(fighter);
	if (status === FRESHNESS_STATUS.SPOILED) {
		return type === "use" ? "消費期限切れ（食べると危険）" : "傷んでいる（食べると危険）";
	}
	if (status === FRESHNESS_STATUS.EXPIRED && type === "best") {
		return "賞味期限切れ（食べても安全・味は落ちる）";
	}
	const name = fighter.typeRef ? fighter.typeRef.name : fighter.name;
	const table = FRESHNESS_TABLE[name];
	const deadlineMs = type === "use" ? table.useByMs : table.bestBeforeMs;
	const remainMs = Math.max(0, deadlineMs - (fighter.freshnessElapsedMs || 0));
	const mult = getFreshnessDecayMult(fighter);
	const realRemainMs = mult > 0 ? remainMs / mult : remainMs;
	const label = type === "use" ? "消費期限" : "賞味期限";
	const note = mult > 0 && mult < 1 ? "（冷蔵中）" : mult > 1 ? "（暑さで早まる）" : "";
	return `${label}まで あと${formatDeadlineDuration(realRemainMs)}${note}`;
}
/** 状態(と期限の種類)だけから決まる「食べたときの強さ」の倍率。魚(fighterではない)も使う */
function getFreshnessEatMultByStatus(status, type) {
	if (status === FRESHNESS_STATUS.SPOILED) return FRESHNESS_EAT_MULT.spoiled;
	if (status === FRESHNESS_STATUS.EXPIRED) return type === "best" ? FRESHNESS_EAT_MULT.stale : FRESHNESS_EAT_MULT.aging;
	return FRESHNESS_EAT_MULT.fresh;
}
/** 鮮度の経過時間(ミリ秒)を、いまの劣化の速さで割って「現実の時間」にする(冷蔵中は長く、暑さで短く出る) */
function freshnessRealMs(fighter, gameMs) {
	const mult = getFreshnessDecayMult(fighter);
	return mult > 0 ? gameMs / mult : gameMs;
}
/** 追熟の食べ頃の範囲を返す。追熟しない食材は null */
function getRipening(fighter) {
	const name = fighter.typeRef ? fighter.typeRef.name : fighter.name;
	return name && typeof RIPENING_TABLE !== "undefined" && RIPENING_TABLE[name] || null;
}
/**
* この仲間の「鮮度の良い側の段階」を返す(対象外は null)。
*   新鮮 … こうげき+5% / 食べる力 満額
*   追熟する食材(ココナッツ大将軍) … まだ固い → 食べ頃(こうげき+15%・食べる力1.5倍) → 熟しすぎ
*   もうすぐ期限(消費期限型) … ボーナスなし・食べる力85% / 賞味期限切れ(賞味期限型) … こうげき-10%・食べる力50%
*   消費期限切れ … 食中毒(強化も回復も無し)
*/
function getFreshnessQuality(fighter) {
	if (!isFreshnessTarget(fighter)) return null;
	const status = getFreshnessStatus(fighter);
	const type = getDeadlineType(fighter);
	if (status === FRESHNESS_STATUS.SPOILED) {
		return {
			phase: "spoiled",
			atkMult: getFreshnessEffects(fighter).atkMult,
			eatMult: FRESHNESS_EAT_MULT.spoiled,
			note: ""
		};
	}
	if (status === FRESHNESS_STATUS.EXPIRED) {
		if (type === "best") {
			return {
				phase: "stale",
				atkMult: FRESHNESS_EXPIRED_ATK_MULT,
				eatMult: FRESHNESS_EAT_MULT.stale,
				note: "味が落ちた（こうげき-10%・食べる力は半分）"
			};
		}
		return {
			phase: "aging",
			atkMult: 1,
			eatMult: FRESHNESS_EAT_MULT.aging,
			note: "新鮮ボーナスは おわり（食べる力 85%）"
		};
	}
	// ここから新鮮(FRESH)。追熟する食材だけ「食べ頃」がある
	const ripening = getRipening(fighter);
	if (ripening) {
		const elapsed = fighter.freshnessElapsedMs || 0;
		if (elapsed < ripening.peakStartMs) {
			const wait = formatDeadlineDuration(freshnessRealMs(fighter, ripening.peakStartMs - elapsed));
			return {
				phase: "unripe",
				atkMult: 1,
				eatMult: FRESHNESS_EAT_MULT.unripe,
				note: `まだ固い……あと${wait}で食べ頃（いま食べると力は7割）`
			};
		}
		if (elapsed < ripening.peakEndMs) {
			const left = formatDeadlineDuration(freshnessRealMs(fighter, ripening.peakEndMs - elapsed));
			return {
				phase: "peak",
				atkMult: FRESHNESS_PEAK_ATK_MULT,
				eatMult: FRESHNESS_EAT_MULT.peak,
				note: `食べ頃！ こうげき+15%・食べると力が1.5倍（あと${left}）`
			};
		}
		return {
			phase: "overripe",
			atkMult: FRESHNESS_FRESH_ATK_MULT,
			eatMult: FRESHNESS_EAT_MULT.overripe,
			note: "熟しすぎ……そろそろ 傷みはじめる（こうげき+5%）"
		};
	}
	return {
		phase: "fresh",
		atkMult: FRESHNESS_FRESH_ATK_MULT,
		eatMult: FRESHNESS_EAT_MULT.fresh,
		note: "新鮮ボーナス こうげき+5%（食べる力は満額）"
	};
}
/** 現在の鮮度状態に応じたATK倍率を返す(通常攻撃・とくぎのダメージ計算に掛ける) */
function getFreshnessAtkMult(fighter) {
	const base = getFreshnessEffects(fighter).atkMult;
	const meal = typeof window !== "undefined" ? window.cookingBuff : null;
	return base * (meal && typeof meal.atkMult === "number" ? meal.atkMult : 1);
}
/* =========================================================
鮮度切れの「質的な」弱体化 (2026/08/15 仕様会議⑪で全面改修)
旧仕様はATK倍率(-10%/-25%)がサイレントに乗算されるだけで、ログ・通知・演出が
一切無く、プレイヤーが気づける仕組みがなかった。探索パートの食中毒(stomach.js)は
トースト+画面揺れ+HPダメージとしっかり恐怖が伝わる作りなのに対し、戦闘の鮮度切れは
何も起きた感じがしない、という「恐怖表現の質」の差を埋めるための改修。
数値の強化ではなく、実際の食中毒症状に基づいた質的な弱体化に変更した:
吐き気・腹痛(肉類)         → 低確率で行動失敗(1ターン棒に振る)
発熱・視界ぼやけ(魚介)     → 命中率低下(こうげきが それる)
下痢・脱水(フルーツ)       → すばやさ低下
じわじわ効くだるさ(乳製品・菓子。カテゴリ不明の個体もこの扱い) → ATK低下(従来路線)
カビ毒(パン)               → 冷蔵・加熱どちらでも防げない特殊枠。今のところ該当する
捕獲可能モンスターは存在しない(将来の「ステージ16」用に予約)
2026/10/13 変更: 症状が出るのは消費期限切れ(SPOILED)だけにした。以前は賞味期限切れ(EXPIRED)でも
軽い症状(命中率低下・行動失敗など)が出ていたが、賞味期限は「おいしく食べられる期限」で安全の
期限ではないので、豆知識で教えている内容と食い違っていた。賞味期限切れは品質低下(ATK-10%)のみ。
========================================================= */
const FOOD_CATEGORY = {
	DAIRY: "dairy",
	FRUIT: "fruit",
	SEAFOOD: "seafood",
	MEAT: "meat",
	BREAD: "bread"
};
// 食べた食材(モチーフ)によって症状の傾向を変えるための対応表。FRESHNESS_TABLEに
// 登録済みの個体のみが鮮度・食中毒システムの対象なので、それと同じ名前をキーにする。
const FOOD_CATEGORY_TABLE = {
	// ステージ1・2: ケーキ・わがし(乳製品) — リステリア菌イメージ、じわじわ効くATK低下
	"チョコドロップ": FOOD_CATEGORY.DAIRY,
	"バースデーケーキ王": FOOD_CATEGORY.DAIRY,
	"ドーナツリング": FOOD_CATEGORY.DAIRY,
	"板チョコ": FOOD_CATEGORY.DAIRY,
	"ダークモンブラン": FOOD_CATEGORY.DAIRY,
	"いちごタルト姫": FOOD_CATEGORY.DAIRY,
	"抹茶ロール": FOOD_CATEGORY.DAIRY,
	"毒きのこ": FOOD_CATEGORY.DAIRY,
	"大福おばけ": FOOD_CATEGORY.DAIRY,
	"たい焼き忍者": FOOD_CATEGORY.DAIRY,
	"はなみ団子三兄弟": FOOD_CATEGORY.DAIRY,
	"羊羹将軍": FOOD_CATEGORY.DAIRY,
	// 2026/12/19: ライブラリ素材ボス(種類は正体に合わせる。バーガー/わたあめは個別弱点のため入れない)
	"ジンジャーブレッド将軍": FOOD_CATEGORY.DAIRY,
	"ぷかぷかいか": FOOD_CATEGORY.SEAFOOD,
	"クラーケン大王": FOOD_CATEGORY.SEAFOOD,
	"ブリトーファイター": FOOD_CATEGORY.MEAT,
	"まるパンファイター": FOOD_CATEGORY.BREAD,
	"パンプキンナイト": FOOD_CATEGORY.FRUIT,
	// ステージ3: フルーツ — 赤痢菌イメージ、下痢中心ですばやさ低下
	"いちごスライム": FOOD_CATEGORY.FRUIT,
	"パイナップル鎧武者": FOOD_CATEGORY.FRUIT,
	"ぶどう妖精トリオ": FOOD_CATEGORY.FRUIT,
	"ココナッツ大将軍": FOOD_CATEGORY.FRUIT,
	// ステージ4・6: カニ・魚介 — 腸炎ビブリオイメージ、発症が早い(命中率低下)。
	// 実際に低温に弱い菌のため、冷蔵庫保存の劣化軽減効果を魚介だけ特に強くする(tickFreshness側で対応)
	"カニマン": FOOD_CATEGORY.SEAFOOD,
	"ケガ二マン": FOOD_CATEGORY.SEAFOOD,
	"さけにぎり坊や": FOOD_CATEGORY.SEAFOOD,
	"たこやき一舟ボンバー": FOOD_CATEGORY.SEAFOOD,
	"まぐろ一太刀": FOOD_CATEGORY.SEAFOOD,
	"えびフライ兵士": FOOD_CATEGORY.SEAFOOD,
	"いくらの大群": FOOD_CATEGORY.SEAFOOD,
	"うに大王": FOOD_CATEGORY.SEAFOOD,
	"あおカニ大王": FOOD_CATEGORY.SEAFOOD,
	// ステージ7: 焼肉(肉類) — カンピロバクター/大腸菌イメージ、長引く・低確率で行動不能もあり
	"ハンバーグ小僧": FOOD_CATEGORY.MEAT,
	"ぎょうざ忍者": FOOD_CATEGORY.MEAT,
	"ニワトリ番長": FOOD_CATEGORY.MEAT,
	"うでぐるぐるソーセージ": FOOD_CATEGORY.MEAT,
	"しゃぶしゃぶゆらり": FOOD_CATEGORY.MEAT,
	"溶岩ステーキ王": FOOD_CATEGORY.MEAT,
	// ステージ8: パン — カビ毒(マイコトキシン)を想定した全身症状
	"くるくるクロワッサン": FOOD_CATEGORY.BREAD,
	"メロンパンぼうや": FOOD_CATEGORY.BREAD,
	"あんぱん地蔵": FOOD_CATEGORY.BREAD,
	"くいしんぼうバゲット": FOOD_CATEGORY.BREAD,
	"プレッツェルの騎士": FOOD_CATEGORY.BREAD,
	"大あくびフランスパン将軍": FOOD_CATEGORY.BREAD,
	// ステージ9: カニ(魚介) — ステージ4・6のカニ・魚介と同じ枠
	"カニ衛兵隊長・壱": FOOD_CATEGORY.SEAFOOD,
	"カニ衛兵隊長・弐": FOOD_CATEGORY.SEAFOOD,
	"カニ衛兵隊長・参": FOOD_CATEGORY.SEAFOOD,
	"カニロード": FOOD_CATEGORY.SEAFOOD,
	// ステージ12: 栗 — 木の実(果物)の枠。弱点は個別指定(タンパク質)とも一致する
	// マロンライダーは種類表に入れない: 弱点は個別指定(タンパク質)で決まっており、
	// 食べたときの永続強化の対象にするかは開発側が「後で決める」としているため
	// (stomach.ts の食べボーナスの注記と test_eat_bonus.js の確認事項)。
	// 主な栄養(炭水化物)は stomach.ts 側に登録してあるので図鑑メモは正しく出る。
	// ステージ14: 氷のお菓子(乳製品・お菓子枠)
	"いちごかき氷の精": FOOD_CATEGORY.DAIRY,
	"ソフトクリームの精": FOOD_CATEGORY.DAIRY,
	// ステージ15: 干し柿(果物)・するめ(魚介)・高野豆腐(大豆=「畑の肉」として肉の枠。
	// 豆腐の腐敗も細菌性なので肉の症状イメージと大きく矛盾しない。弱点ルール(肉→ビタミン)は
	// 将軍の個別指定(ビタミン)とも一致する)
	"干し柿ゴーレム": FOOD_CATEGORY.FRUIT,
	"するめん": FOOD_CATEGORY.SEAFOOD,
	"高野豆腐将軍": FOOD_CATEGORY.MEAT,
	// ステージ16: 杏仁豆腐(お菓子枠)・小籠包(肉)
	"杏仁豆腐の精": FOOD_CATEGORY.DAIRY,
	"小籠包ボム": FOOD_CATEGORY.MEAT,
	// ※ おにぎりロード・キーンとひめ・龍のひげ飴の精は種類表に入れない。
	//   3体とも弱点の個別指定(タンパク質/ビタミン/ミネラル)が付いており、正体に合う
	//   種類(主食/氷菓子/飴)のルールと食い違ってしまうため。「種類表の敵は全員
	//   種類ルールどおりの弱点になる」という既存テストの原則に合わせた判断。
	//   食べたときの栄養は stomach.ts の栄養表に個別登録してあるので、図鑑メモは直る。
	// いい菌の仲間: 麹の精 — 菌類つながりで、きのこ(毒きのこ)と同じ乳製品枠。
	// この枠の弱点ルール(タンパク質)は属性フォールバック(自然→タンパク質)とも一致する
	"麹の精": FOOD_CATEGORY.DAIRY,
	// イベント(難破船・倉庫): カビた食べ物たちと保存食。
	// カビカビ船長はカビそのものなので、カビ毒の枠(パン)。弱点は個別指定(ミネラル)が優先。
	// 期限切れ兵(缶づめ/おべんとう/卵)と たな卸し大佐(段ボールの体)は、食べ物の種類を
	// 特定できない/食べ物そのものではないため登録しない(弱点は従来どおり属性で決まる)。
	"カビパン海賊": FOOD_CATEGORY.BREAD,
	"カビみかん砲手": FOOD_CATEGORY.FRUIT,
	"カビハム見張り": FOOD_CATEGORY.MEAT,
	"カビカビ船長": FOOD_CATEGORY.BREAD,
	"カビもち甲板員": FOOD_CATEGORY.DAIRY,
	"カビきのこ航海士": FOOD_CATEGORY.BREAD,
	"カビケーキ調理長": FOOD_CATEGORY.DAIRY,
	"ブルーチーズの精": FOOD_CATEGORY.DAIRY,
	"梅干しの精": FOOD_CATEGORY.FRUIT,
	// イベント第3章(市場): お菓子は乳製品枠(弱点タンパク質)。元帥はパン枠(弱点ミネラル)。
	"シュークリームぼうず": FOOD_CATEGORY.DAIRY,
	"キャンディツイスト": FOOD_CATEGORY.DAIRY,
	"ねむたげフランスパン元帥": FOOD_CATEGORY.BREAD,
	"マカロンの精": FOOD_CATEGORY.DAIRY,
	// イベント第4章(宇宙ステーション): 冷凍庫の番人は冷凍アイス・乳製品の番人として乳製品枠。
	"冷凍庫の番人": FOOD_CATEGORY.DAIRY,
	"シャーベットの精": FOOD_CATEGORY.DAIRY,
	// 2026/12/14 追加(仲間化、ユーザーの食材カテゴリ決定):
	// 龍=肉・魚介系(肉の枠)、ゆで卵=卵・乳製品(乳製品枠)、チーズケーキ=お菓子(乳製品枠)、
	// バタークロワッサン=パン(パン枠)、アボカド=野菜・果物(果物枠)。
	// ロックゴーレムは石で既存5分類に合わないため種類表に入れない
	// (たな卸し大佐と同じ扱い。弱点は stomach.ts の個別指定ミネラル、鮮度対象外)。
	"おこげ龍": FOOD_CATEGORY.MEAT,
	"ゆでたまご兄弟": FOOD_CATEGORY.DAIRY,
	"チーズケーキの精": FOOD_CATEGORY.DAIRY,
	"バタークロワッサンぼうや": FOOD_CATEGORY.BREAD,
	"アボカドの精": FOOD_CATEGORY.FRUIT,
	// 2026/12/17 追加: 鏡餅=お菓子(乳製品枠)、えびにぎり=魚介、たまごにぎり=卵(乳製品枠)。
	"かがみもちさま": FOOD_CATEGORY.DAIRY,
	"えびにぎり坊や": FOOD_CATEGORY.SEAFOOD,
	"たまごにぎり坊や": FOOD_CATEGORY.DAIRY,
	// 2026/12/19 追加: スイカバー=果物、アイス・和菓子・焼き菓子=お菓子(乳製品枠)。
	"しゃりしゃりスイカバー": FOOD_CATEGORY.FRUIT,
	"抹茶アイス侍": FOOD_CATEGORY.DAIRY,
	"どら焼き職人": FOOD_CATEGORY.DAIRY,
	"ふわふわカステラ": FOOD_CATEGORY.DAIRY,
	// 2026/12/19 追加: 野菜・バナナは果物枠。
	"ぷちぷちとうもろこし": FOOD_CATEGORY.FRUIT,
	"もりもりブロッコリー": FOOD_CATEGORY.FRUIT,
	"ねこバナナ": FOOD_CATEGORY.FRUIT,
	"にんじんナイト": FOOD_CATEGORY.FRUIT
};
/** このfighterが食べた食材のジャンル(dairy/fruit/seafood/meat/bread)を返す。未登録ならnull */
function getFoodCategory(fighter) {
	if (!fighter) return null;
	const name = fighter.typeRef ? fighter.typeRef.name : fighter.name;
	return name && FOOD_CATEGORY_TABLE[name] || null;
}
/**
* 現在の鮮度状態に応じた、質的な弱体化一式を返す。
* { atkMult, spdMult, missChance(命中率低下=攻撃がそれる確率), turnFailChance(行動失敗確率) }
*/
function getFreshnessEffects(fighter) {
	const base = {
		atkMult: 1,
		spdMult: 1,
		missChance: 0,
		turnFailChance: 0
	};
	const status = getFreshnessStatus(fighter);
	if (status === FRESHNESS_STATUS.FRESH) {
		// 2026/11/04 追加: 新鮮なうちは小さな戦闘ボーナス(追熟の食材は食べ頃が最大)。getFreshnessQuality が無い環境(単体テスト等)は従来どおり等倍
		const q = typeof getFreshnessQuality === "function" ? getFreshnessQuality(fighter) : null;
		return q ? {
			...base,
			atkMult: q.atkMult
		} : base;
	}
	// 2026/10/13 変更: EXPIRED は安全なので、食中毒の症状(命中率低下・行動失敗・すばやさ低下)は出さない。
	//   賞味期限型の賞味期限切れ = 「おいしさが落ちた」だけ → 少し元気がない(ATK-10%)
	//   消費期限型の「もうすぐ期限」 = まだ傷んでいないので、品質も落ちない(何も起きない)
	if (status === FRESHNESS_STATUS.EXPIRED) {
		return getDeadlineType(fighter) === "best" ? {
			...base,
			atkMult: FRESHNESS_EXPIRED_ATK_MULT
		} : base;
	}
	// ここから先は消費期限切れ(SPOILED)。安全でないので、食材ごとの食中毒の症状が出る
	const category = getFoodCategory(fighter);
	switch (category) {
		case FOOD_CATEGORY.MEAT:
 // カンピロバクター/大腸菌: 長引く・行動不能もあり
		return {
			atkMult: .85,
			spdMult: 1,
			missChance: 0,
			turnFailChance: .28
		};
		case FOOD_CATEGORY.SEAFOOD:
 // 腸炎ビブリオ: 発症が早い(発熱・視界ぼやけ)
		return {
			atkMult: .85,
			spdMult: 1,
			missChance: .32,
			turnFailChance: 0
		};
		case FOOD_CATEGORY.FRUIT:
 // 赤痢菌: 下痢中心ですばやさ低下
		return {
			atkMult: .9,
			spdMult: .6,
			missChance: 0,
			turnFailChance: 0
		};
		case FOOD_CATEGORY.BREAD:
 // カビ毒(マイコトキシン): 全身に効く「全部乗せ」の弱体化
		return {
			atkMult: .7,
			spdMult: .7,
			missChance: .2,
			turnFailChance: .15
		};
		case FOOD_CATEGORY.DAIRY:
		default:
 // カテゴリ未設定の個体も含め、従来通り「じわじわ効くATK低下」を基本にする
		return {
			atkMult: FRESHNESS_SPOILED_ATK_MULT,
			spdMult: 1,
			missChance: 0,
			turnFailChance: 0
		};
	}
}
/**
* 戦闘中、行動の直前に呼ぶ。鮮度切れの症状で行動が乱れたかどうかを判定して返す。
* { failed: 行動そのものが失敗(1ターン棒に振る), missed: 攻撃はしたがそれた(ダメージ0),
*   reasonText, flavorText: 上記どちらでもないが鮮度が落ちている場合の一言(ATK/すばやさ低下の自覚用) }
* 2026/08/16 修正: 以前はATK低下(乳製品・菓子)とすばやさ低下(フルーツ)のケースだけ
* 何もログに出ず、数値がサイレントに下がるだけだった(仕様会議⑪の「気づける仕組みがない」
* 問題が実質再発していた)。flavorTextを追加し、呼び出し側で毎回表示するようにする。
*/
function checkFreshnessImpairment(fighter) {
	const eff = getFreshnessEffects(fighter);
	const status = getFreshnessStatus(fighter);
	if (status === FRESHNESS_STATUS.FRESH) {
		// 2026/11/04 追加: 食べ頃(追熟のピーク)のときだけ一言。新鮮ボーナスは毎回は言わない(ログがうるさくなるため)
		const q = typeof getFreshnessQuality === "function" ? getFreshnessQuality(fighter) : null;
		return {
			failed: false,
			missed: false,
			flavorText: q && q.phase === "peak" ? "食べ頃で、ちからが みなぎっている！" : null
		};
	}
	// 2026/10/13 追加: EXPIRED は症状ではない(行動失敗や命中率低下は起こさない)。
	// 賞味期限型の賞味期限切れだけ「味が落ちて元気がない」と一言添え、消費期限型の「もうすぐ期限」は何も言わない
	if (status === FRESHNESS_STATUS.EXPIRED) {
		const text = getDeadlineType(fighter) === "best" ? "賞味期限が 切れて、すこし 元気が ない……" : null;
		return {
			failed: false,
			missed: false,
			flavorText: text
		};
	}
	if (eff.turnFailChance > 0 && Math.random() < eff.turnFailChance) {
		return {
			failed: true,
			missed: false,
			reasonText: "食あたりの はきけと はらいたで、うごけない……"
		};
	}
	if (eff.missChance > 0 && Math.random() < eff.missChance) {
		return {
			failed: false,
			missed: true,
			reasonText: "熱で 目が かすんで、こうげきが それてしまった……"
		};
	}
	// ここまで来たら、行動自体は成功する(=攻撃・とくぎは通常通り出す)が、
	// ATK低下・すばやさ低下がサイレントに乗っているケース。一言だけ添えて自覚できるようにする。
	const category = typeof getFoodCategory === "function" ? getFoodCategory(fighter) : null;
	let flavorText = null;
	if (category === FOOD_CATEGORY.FRUIT) {
		flavorText = "体が だるくて、うごきが にぶい……";
	} else if (eff.atkMult < 1) {
		flavorText = "体が だるそうで、いつもより ちからが 入らない……";
	}
	return {
		failed: false,
		missed: false,
		flavorText
	};
}
/**
* 鮮度が落ちている個体を、バトル用モデルに反映する「見た目の変化」の色を返す。
* (2026/08/15追加・仕様会議⑪「見た目変化:モデルの色がグレー/まだらになる」)
* 対象外・新鮮ならnullを返す(=通常の色のまま)。
*/
function getFreshnessTintHex(fighter) {
	// 2026/12/03 追加: かびた仲間はカビの緑がかった色になる(期限切れのグレーとは別)
	if (fighter.molded) return {
		colorHex: 8034906,
		emissiveHex: 2771498,
		intensity: .5
	};
	const status = getFreshnessStatus(fighter);
	if (status === FRESHNESS_STATUS.SPOILED) return {
		colorHex: 6974058,
		emissiveHex: 2763306,
		intensity: .55
	};
	// 賞味期限型の賞味期限切れ: くすんだまだら(味が落ちた見た目)。消費期限型の「もうすぐ期限」はまだ傷んでいないので見た目は変えない
	if (status === FRESHNESS_STATUS.EXPIRED && getDeadlineType(fighter) === "best") return {
		colorHex: 0x9a9a8a,
		emissiveHex: 3815984,
		intensity: .3
	};
	return null;
}
/** バッジ表示用の色を返す(緑=新鮮/黄=賞味期限切れ/赤=消費期限切れ/黄緑=かびた) */
function getFreshnessBadgeColor(fighter) {
	// 2026/12/03 追加: かびた仲間はカビの黄緑
	if (fighter.molded) return "#6a9a4a";
	const status = getFreshnessStatus(fighter);
	if (status === FRESHNESS_STATUS.SPOILED) return "#e04a4a";
	if (status === FRESHNESS_STATUS.EXPIRED) return "#e0c02a";
	return "#4ac06a";
}
/** バッジ表示用の短いラベルを返す(対象外のfighterは空文字) */
function getFreshnessLabel(fighter) {
	if (!isFreshnessTarget(fighter)) return "";
	// 2026/12/03 追加: かびた仲間は「かびた」と出す
	if (fighter.molded) return "かびた";
	return getFreshnessStatusName(getFreshnessStatus(fighter), getDeadlineType(fighter));
}
/**
* なかまアイコンに重ねる丸バッジのHTML片を返す(対象外のfighterは空文字)。
* 呼び出し側のアイコンラッパーに position:relative を付けておくこと。
*/
function getFreshnessDotHtml(fighter) {
	if (!isFreshnessTarget(fighter)) return "";
	const color = getFreshnessBadgeColor(fighter);
	const label = getFreshnessLabel(fighter);
	return `<span class="freshness-dot" title="鮮度: ${label}" style="position:absolute; bottom:-1px; right:-1px; width:9px; height:9px; border-radius:50%; background:${color}; border:1.5px solid var(--ink); box-shadow:0 0 0 1px rgba(255,255,255,0.6);"></span>`;
}
// 他のファイルからも参照できるよう公開
window.isFreshnessTarget = isFreshnessTarget;
window.initFreshness = initFreshness;
window.tickFreshness = tickFreshness;
window.tickAllFreshness = tickAllFreshness;
window.getFreshnessStatus = getFreshnessStatus;
window.getFreshnessAtkMult = getFreshnessAtkMult;
window.getFreshnessEffects = getFreshnessEffects;
window.checkFreshnessImpairment = checkFreshnessImpairment;
window.getFoodCategory = getFoodCategory;
window.getFreshnessTintHex = getFreshnessTintHex;
window.getFreshnessBadgeColor = getFreshnessBadgeColor;
window.getFreshnessLabel = getFreshnessLabel;
window.getFreshnessDotHtml = getFreshnessDotHtml;
window.getDeadlineType = getDeadlineType;
window.getFreshnessStatusName = getFreshnessStatusName;
window.formatDeadlineDuration = formatDeadlineDuration;
window.getFreshnessDeadlineText = getFreshnessDeadlineText;
window.getFreshnessQuality = getFreshnessQuality;
window.getFreshnessEatMultByStatus = getFreshnessEatMultByStatus;
