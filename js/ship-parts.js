const SHIP_PART_DEFS = [
	(
	// --- 船体 (見た目) ---
	{
		key: "hull_sturdy",
		slot: "hull",
		name: "かっちり船体",
		icon: "🛡️",
		price: 800,
		desc: "鉄の帯で固めた、たのもしい船体。",
		effectLabel: "見た目が たくましくなる",
		hullColor: 0x9c4526
	}),
	{
		key: "hull_candy",
		slot: "hull",
		name: "キャンディ船体",
		icon: "🍬",
		price: 1e3,
		desc: "ピンク色の、甘い見た目の船体。",
		effectLabel: "見た目が かわいくなる",
		hullColor: 0xf28bb4
	},
	{
		key: "hull_gold",
		slot: "hull",
		name: "黄金づくりの船体",
		icon: "👑",
		price: 2e3,
		desc: "金の縁取りが輝く、いちばん豪華な船体。",
		effectLabel: "見た目が いちばん豪華になる",
		hullColor: 0xa03d2a
	},
	(
	// --- 大砲 (見た目) ---
	{
		key: "cannon_bronze",
		slot: "cannon",
		name: "ブロンズの大砲",
		icon: "💣",
		price: 700,
		desc: "両舷に据えた青銅の大砲。",
		effectLabel: "見た目が 勇ましくなる"
	}),
	{
		key: "cannon_silver",
		slot: "cannon",
		name: "銀の大砲",
		icon: "💣",
		price: 1200,
		desc: "銀色に光る大砲。",
		effectLabel: "見た目が 勇ましくなる"
	},
	{
		key: "cannon_gold",
		slot: "cannon",
		name: "黄金の大砲",
		icon: "💣",
		price: 2e3,
		desc: "両舷に2門ずつ並ぶ黄金の大砲。",
		effectLabel: "見た目が とても勇ましくなる"
	},
	(
	// --- 帆 (航行速度) ---
	{
		key: "sail_big",
		slot: "sail",
		name: "おおきな帆",
		icon: "⛵",
		price: 600,
		desc: "風をいっぱいに受ける大きな帆。",
		effectLabel: "航行速度 +10%",
		speedMult: 1.1
	}),
	{
		key: "sail_stripe",
		slot: "sail",
		name: "しましま帆",
		icon: "⛵",
		price: 1e3,
		desc: "赤い縞模様の帆。遠くからでも目立つ。",
		effectLabel: "航行速度 +15%",
		speedMult: 1.15
	},
	{
		key: "sail_spirit",
		slot: "sail",
		name: "精霊の帆",
		icon: "🌀",
		exBaseStage: 5,
		desc: "海の精霊の加護を受けた、水色に透ける帆。",
		effectLabel: "航行速度 +20%",
		speedMult: 1.2
	},
	(
	// --- 船首像 (航行の助け) ---
	{
		key: "figurehead_star",
		slot: "figurehead",
		name: "ほしの船首像",
		icon: "⭐",
		price: 500,
		desc: "星の形の船首像。魚たちが興味を示すらしい。",
		effectLabel: "魚影に 近づきやすい",
		fishRadiusMult: 1.6
	}),
	{
		key: "figurehead_whale",
		slot: "figurehead",
		name: "くじらの船首像",
		icon: "🐳",
		price: 1e3,
		desc: "くじらの形の船首像。丈夫な作りで、岩にぶつかっても船体が傷みにくい。",
		effectLabel: "岩にぶつかっても 船体が傷みにくくなる",
		hullDamageMult: .5
	},
	{
		key: "figurehead_moon",
		slot: "figurehead",
		name: "つきの船首像",
		icon: "🌙",
		price: 1500,
		desc: "三日月の形の船首像。月の光で夜の海が見渡せる。",
		effectLabel: "夜の視界が 広くなる",
		nightVision: true
	},
	(
	// 2026/12/09 追加(ボスラッシュ20連戦): 制覇限定。price/chestMinStage/exBaseStage を
	// 付けないことで店・金の宝箱・試練の入手経路に入らない。効果は船首像3種の全部入り。
	// --- 食べ物カスタマイズ (2026/12/13 追加) ---
	{
		key: "hull_bread",
		slot: "hull",
		name: "パンの船体",
		icon: "🍞",
		price: 900,
		desc: "こんがり焼けたパンの船体。いい匂いがする。",
		effectLabel: "見た目が おいしそうになる",
		hullColor: 0xd9a05b
	}),
	{
		key: "sail_nori",
		slot: "sail",
		name: "のりの帆",
		icon: "🍙",
		price: 800,
		desc: "大きなのりを張った帆。風をしっかり受ける。",
		effectLabel: "航行速度 +15%",
		speedMult: 1.15
	},
	{
		key: "figurehead_onigiri",
		slot: "figurehead",
		name: "おにぎりの船首像",
		icon: "🍙",
		price: 700,
		desc: "大きなおにぎりの船首像。魚たちが寄ってくるらしい。",
		effectLabel: "魚影に 近づきやすい",
		fishRadiusMult: 1.6
	},
	{
		key: "figurehead_gate",
		slot: "figurehead",
		name: "しんかいの門の船首像",
		icon: "⛩️",
		bossRushReward: true,
		desc: "20連戦を制覇した証。金色の門が船の進む先を照らす。",
		effectLabel: "魚影・岩の傷み軽減・夜の視界 ぜんぶ入り",
		fishRadiusMult: 1.6,
		hullDamageMult: .5,
		nightVision: true
	}
];
function getShipPartDef(key) {
	return SHIP_PART_DEFS.find((d) => d.key === key) || null;
}
/* ---------------------------------------------------------
所持・装着の状態 (セーブ対象は sailing.shipParts)
--------------------------------------------------------- */
let shipPartsOwned = new Set();
let shipPartsEquipped = {
	hull: null,
	cannon: null,
	sail: null,
	figurehead: null
};
let shipPartsSeenIntro = false;
let shipFlagCharName = null;
let shipFlagsOwned = new Set();
const SHIP_FLAG_PRICE = 300;
const SHIP_FLAG_DESIGNS = [
	{
		id: "flag_onigiri",
		name: "おにぎり旗",
		icon: "🍙",
		color: 3046747
	},
	{
		id: "flag_sakura",
		name: "さくらもち旗",
		icon: "🌸",
		color: 0xf28bb4
	},
	{
		id: "flag_fish",
		name: "さかな旗",
		icon: "🐟",
		color: 2785224
	},
	{
		id: "flag_star",
		name: "ほし旗",
		icon: "⭐",
		color: 0xd9a441
	}
];
function findShipFlagDesign(id) {
	return SHIP_FLAG_DESIGNS.find((d) => d.id === id) || null;
}
function shipFlagDesignName(id) {
	const d = id ? findShipFlagDesign(id) : null;
	return d ? d.name : "素の旗";
}
/** 旧キャラ旗を種族色に一番近いデザインへ読み替える */
function legacyShipFlagToDesign(name) {
	const sp = findShipFlagSpecies(name);
	const c = sp && typeof sp.color === "number" ? sp.color : SHIP_FLAG_BASE_COLOR;
	let best = SHIP_FLAG_DESIGNS[0];
	let bestD = Infinity;
	SHIP_FLAG_DESIGNS.forEach((d) => {
		const dr = (c >> 16 & 255) - (d.color >> 16 & 255), dg = (c >> 8 & 255) - (d.color >> 8 & 255), db = (c & 255) - (d.color & 255);
		const dist = dr * dr + dg * dg + db * db;
		if (dist < bestD) {
			bestD = dist;
			best = d;
		}
	});
	return best.id;
}
function shipPartsFeatureOn() {
	const flags = window.FEATURE_FLAGS;
	return !flags || flags.sailing !== false;
}
function ownsShipPart(key) {
	return shipPartsOwned.has(key);
}
/** パーツを手に入れる。すでに持っていたら false。空いているスロットには自動で付ける */
function grantShipPart(key) {
	const def = getShipPartDef(key);
	if (!def || shipPartsOwned.has(key)) return false;
	shipPartsOwned.add(key);
	if (!shipPartsEquipped[def.slot]) shipPartsEquipped[def.slot] = key;
	refreshShipParts();
	return true;
}
function equipShipPart(slot, key) {
	if (key !== null) {
		const def = getShipPartDef(key);
		if (!def || def.slot !== slot || !shipPartsOwned.has(key)) return false;
	}
	shipPartsEquipped[slot] = key;
	refreshShipParts();
	if (typeof window.saveGame === "function") window.saveGame(false);
	return true;
}
function getEquippedShipParts() {
	return { ...shipPartsEquipped };
}
function equippedShipPartDef(slot) {
	const key = shipPartsEquipped[slot];
	return key ? getShipPartDef(key) : null;
}
function getShipPartsSaveState() {
	return {
		owned: Array.from(shipPartsOwned),
		equipped: { ...shipPartsEquipped },
		seenIntro: shipPartsSeenIntro,
		flagChar: shipFlagCharName,
		ownedFlags: Array.from(shipFlagsOwned)
	};
}
function restoreShipPartsSaveState(state) {
	shipPartsOwned = new Set();
	shipPartsEquipped = {
		hull: null,
		cannon: null,
		sail: null,
		figurehead: null
	};
	shipPartsSeenIntro = false;
	shipFlagCharName = null;
	shipFlagsOwned = new Set();
	if (state && typeof state === "object") {
		if (Array.isArray(state.owned)) {
			state.owned.forEach((k) => {
				if (typeof k === "string" && getShipPartDef(k)) shipPartsOwned.add(k);
			});
		}
		if (state.equipped && typeof state.equipped === "object") {
			Object.keys(shipPartsEquipped).forEach((slot) => {
				const k = state.equipped[slot];
				if (typeof k === "string" && shipPartsOwned.has(k)) {
					const def = getShipPartDef(k);
					if (def && def.slot === slot) shipPartsEquipped[slot] = k;
				}
			});
		}
		shipPartsSeenIntro = state.seenIntro === true;
		// 旗のキャラは種族名の実在だけをここで確かめる (図鑑登録の判定は
		// 選ぶときに setShipFlagChar が行う。セーブ読み込み時は図鑑側の
		// 復元がまだ済んでいない順序のため、ここでは登録済みかを見ない)。
		if (Array.isArray(state.ownedFlags)) state.ownedFlags.forEach((n) => {
			if (typeof n === "string") shipFlagsOwned.add(findShipFlagDesign(n) ? n : legacyShipFlagToDesign(n));
		});
		if (typeof state.flagChar === "string" && state.flagChar) {
			shipFlagCharName = findShipFlagDesign(state.flagChar) ? state.flagChar : legacyShipFlagToDesign(state.flagChar);
			if (shipFlagCharName) shipFlagsOwned.add(shipFlagCharName);
		}
	}
	refreshShipParts();
}
/* ---------------------------------------------------------
航行への効果 (sailing.ts が window 経由で引く)
--------------------------------------------------------- */
function getShipSailSpeedMult() {
	if (!shipPartsFeatureOn()) return 1;
	const def = equippedShipPartDef("sail");
	return def && def.speedMult ? def.speedMult : 1;
}
function getShipHullDamageMult() {
	if (!shipPartsFeatureOn()) return 1;
	const def = equippedShipPartDef("figurehead");
	return def && def.hullDamageMult ? def.hullDamageMult : 1;
}
function getShipFishRadiusMult() {
	if (!shipPartsFeatureOn()) return 1;
	const def = equippedShipPartDef("figurehead");
	return def && def.fishRadiusMult ? def.fishRadiusMult : 1;
}
function hasShipNightVision() {
	if (!shipPartsFeatureOn()) return false;
	const def = equippedShipPartDef("figurehead");
	return !!(def && def.nightVision);
}
/* ---------------------------------------------------------
旗のキャラ (図鑑に登録したキャラを旗に出す。見た目だけ)
--------------------------------------------------------- */
function shipFlagSpeciesList() {
	const list = window.ENEMY_TYPES;
	return Array.isArray(list) ? list : [];
}
function findShipFlagSpecies(name) {
	return shipFlagSpeciesList().find((t) => t && t.name === name) || null;
}
function shipFlagCaughtNames() {
	try {
		if (typeof caughtMonsters !== "undefined" && caughtMonsters) return caughtMonsters;
	} catch (e) {}
	return new Set();
}
/** 旗に出せるイラスト旗4種 */
function getShipFlagCandidates() {
	return SHIP_FLAG_DESIGNS.map((d) => ({
		name: d.id,
		color: d.color
	}));
}
function getShipFlagChar() {
	return shipFlagCharName;
}
/** 旗のキャラを選ぶ。null は素の旗。図鑑未登録のキャラは選べない */
function setShipFlagChar(name) {
	if (name !== null) {
		if (!findShipFlagDesign(name)) return false;
		if (!shipFlagsOwned.has(name)) return false;
	}
	shipFlagCharName = name;
	refreshShipParts();
	if (typeof window.saveGame === "function") window.saveGame(false);
	return true;
}
function buyShipFlag(name) {
	if (!findShipFlagDesign(name) || shipFlagsOwned.has(name)) return false;
	const coinsNow = typeof window.coins === "number" ? window.coins : 0;
	if (coinsNow < SHIP_FLAG_PRICE) {
		if (typeof showToast === "function") showToast("コインが足りない……");
		return false;
	}
	const epochAtBuy = shipPartsSaveEpoch;
	const doBuy = () => {
		if (shipPartsSaveEpoch !== epochAtBuy) return false;
		const now = typeof window.coins === "number" ? window.coins : 0;
		if (shipFlagsOwned.has(name) || now < SHIP_FLAG_PRICE) return false;
		window.coins = now - SHIP_FLAG_PRICE;
		shipFlagsOwned.add(name);
		if (typeof window.updateCurrencyUI === "function") window.updateCurrencyUI();
		if (typeof showToast === "function") showToast(`${shipFlagDesignName(name)} を買った！`);
		setShipFlagChar(name);
		return true;
	};
	if (typeof window.openConfirmDialog !== "function") return doBuy();
	const opened = window.openConfirmDialog({
		id: "ship-flag-buy-confirm",
		message: `${shipFlagDesignName(name)}を ${SHIP_FLAG_PRICE}コインで買いますか？買ってすぐ付けます。\n（所持金 ${coinsNow}コイン → ${coinsNow - SHIP_FLAG_PRICE}コイン）`,
		yesLabel: "買う",
		noLabel: "やめる",
		initialFocus: "no",
		keyboardFollowsFocus: true,
		onYes: () => {
			if (doBuy()) {
				renderShipPartsUI();
				refreshShipPreviewBoat();
			}
		}
	});
	if (!opened && typeof showToast === "function") showToast("いま 確認中だよ");
	return opened;
}
const SHIP_FLAG_BASE_COLOR = 0xc8362a;
const SHIP_FLAG_CHAR_SCALE = 2.85;
const SHIP_FLAG_CHAR_SCALE_OLD = 1.9;
const SHIP_FLAG_HALF_HEIGHT = .09;
const shipFlagMaterialCache = new Map();
function shipFlagColorCss(hex) {
	return "#" + (hex >>> 0).toString(16).padStart(6, "0");
}
/**
* キャラ旗の布のマテリアルを作る。種族の色の布に、図鑑と同じ撮影画像
* (getMonsterTypeIconUrl) を丸い紋章の中へ描く。撮影が使えない環境では
* 名前の頭文字の紋章に倒す。種族ごとに1回だけ作って使い回す。
*/
function buildShipFlagMaterial(species) {
	// loop12: 仮姿アイコンで作った旗を固定しない。確定アイコンで作った
	// ものだけ使い回し、仮の間はアイコンが変わったら作り直す(同じ仮姿・
	// 空アイコンの間は使い回して増殖させない)。
	let iconUrl = "";
	try {
		if (typeof window.getMonsterTypeIconUrl === "function") {
			iconUrl = window.getMonsterTypeIconUrl(species, false) || "";
		}
	} catch (e) {
		iconUrl = "";
	}
	const confirmedIcon = !!(iconUrl && species._dexIconUrl === iconUrl);
	const cached = shipFlagMaterialCache.get(species.name);
	if (cached && (cached.confirmed || cached.iconUrl === iconUrl)) return cached.material;
	const colorHex = typeof species.color === "number" ? species.color : SHIP_FLAG_BASE_COLOR;
	let material = null;
	try {
		const canvas = document.createElement("canvas");
		canvas.width = 512;
		canvas.height = 336;
		const c2 = canvas.getContext("2d");
		if (!c2) throw new Error("no 2d context");
		const drawBase = () => {
			c2.fillStyle = shipFlagColorCss(colorHex);
			c2.fillRect(0, 0, 512, 336);
			c2.strokeStyle = "#d9a441";
			c2.lineWidth = 20;
			c2.strokeRect(10, 10, 492, 316);
			c2.beginPath();
			c2.arc(256, 168, 124, 0, Math.PI * 2);
			c2.fillStyle = "#fffaf0";
			c2.fill();
			c2.strokeStyle = "#d9a441";
			c2.lineWidth = 10;
			c2.stroke();
		};
		drawBase();
		// 撮影画像が届くまでの仮の紋章 (名前の頭文字)
		c2.fillStyle = "#5a3a1a";
		c2.font = "bold 128px sans-serif";
		c2.textAlign = "center";
		c2.textBaseline = "middle";
		c2.fillText(String(species.icon || species.name).charAt(0), 256, 176);
		const tex = new THREE.CanvasTexture(canvas);
		material = new THREE.MeshStandardMaterial({
			map: tex,
			flatShading: true,
			roughness: .9,
			side: THREE.DoubleSide
		});
		// 図鑑の撮影画像を紋章の中へ描く (dataURL なので読み込みはすぐ終わる)
		if (iconUrl && typeof Image !== "undefined") {
			const img = new Image();
			img.onload = () => {
				try {
					drawBase();
					c2.save();
					c2.beginPath();
					c2.arc(256, 168, 120, 0, Math.PI * 2);
					c2.clip();
					// 2026/12/09 変更: 撮影画像はキャラがほぼ全面に写るため、円の直径
					// (240) より大きく描くと顔の端が切れる。画像全体が円に収まる
					// 大きさ (238) で描き、イラスト全体が見えるようにする。
					c2.drawImage(img, 256 - 119, 168 - 119, 238, 238);
					c2.restore();
					c2.beginPath();
					c2.arc(256, 168, 124, 0, Math.PI * 2);
					c2.strokeStyle = "#d9a441";
					c2.lineWidth = 10;
					c2.stroke();
					tex.needsUpdate = true;
				} catch (e) {}
			};
			img.src = iconUrl;
		}
	} catch (e) {
		material = null;
	}
	if (!material) {
		material = new THREE.MeshStandardMaterial({
			color: colorHex,
			flatShading: true,
			roughness: .9,
			side: THREE.DoubleSide
		});
	}
	shipFlagMaterialCache.set(species.name, {
		material,
		iconUrl,
		confirmed: confirmedIcon
	});
	return material;
}
/** 旗の中心Yの基準 (applyBoatGrowthTier が付ける位置と合わせる) */
function shipFlagBaseY(lv) {
	if (lv < 1) return 2.15;
	const mastTop = .35 + 1.7 * (lv >= 3 ? 1.35 : 1.18);
	return mastTop + .14;
}
/** 成長部品の旗の縁取り・紋章グループ (applyBoatGrowthTier の flagTrim) */
function shipFlagTrimGroup(boat) {
	const g = boat && boat.userData ? boat.userData.growthGroup : null;
	if (!g || !g.children) return null;
	return g.children.find((c) => c.userData && c.userData.growthPart === "flagTrim") || null;
}
/** 旗の中心Yを動かし、縁取り・紋章も同じ高さへ追従させる */
function setShipFlagCenterY(boat, y) {
	const bp = boat.userData.boatParts;
	bp.flag.position.y = y;
	const trim = shipFlagTrimGroup(boat);
	if (trim) trim.children.forEach((c) => {
		c.position.y = y;
	});
}
/** 旗を素の状態 (成長段階ぶんの大きさ・素のマテリアル) へ戻す */
function resetShipFlagVisual(boat) {
	const bp = boat && boat.userData ? boat.userData.boatParts : null;
	if (!bp || !bp.flag) return;
	const flag = bp.flag;
	if (!flag.userData.baseMaterial) flag.userData.baseMaterial = flag.material;
	flag.material = flag.userData.baseMaterial;
	const lv = typeof boat.userData.growthLevel === "number" ? boat.userData.growthLevel : 0;
	const baseScale = lv >= 1 ? 1.5 : 1;
	flag.scale.set(baseScale, baseScale, 1);
	setShipFlagCenterY(boat, shipFlagBaseY(lv));
}
/** 選んだキャラを旗へ出す (applyShipParts の最後に呼ぶ) */
function applyShipFlagVisual(boat) {
	const bp = boat && boat.userData ? boat.userData.boatParts : null;
	if (!bp || !bp.flag || !shipFlagCharName) return;
	const species = findShipFlagDesign(shipFlagCharName);
	if (!species) return;
	const flag = bp.flag;
	if (!flag.userData.baseMaterial) flag.userData.baseMaterial = flag.material;
	flag.material = buildShipFlagMaterial(species);
	const lv = typeof boat.userData.growthLevel === "number" ? boat.userData.growthLevel : 0;
	const growthScale = lv >= 1 ? 1.5 : 1;
	const scale = growthScale * SHIP_FLAG_CHAR_SCALE;
	flag.scale.set(scale, scale, 1);
	// 大きくしたぶん中心を持ち上げ、旗の下端を従来のキャラ旗とそろえる
	// (下端が帆へかぶらないようにする)
	const lift = SHIP_FLAG_HALF_HEIGHT * growthScale * (SHIP_FLAG_CHAR_SCALE - SHIP_FLAG_CHAR_SCALE_OLD);
	setShipFlagCenterY(boat, shipFlagBaseY(lv) + lift);
}
/* ---------------------------------------------------------
見た目の適用 (成長のあとに呼ぶ。partsGroup にまとめる)
--------------------------------------------------------- */
function shipPartMat(color, opts) {
	return new THREE.MeshStandardMaterial({
		color,
		flatShading: true,
		roughness: .85,
		...opts || {}
	});
}
function buildCannonVisual(colorHex, doubled) {
	const g = new THREE.Group();
	const metal = shipPartMat(colorHex, { roughness: .45 });
	const wood = shipPartMat(6965800, { roughness: .9 });
	const zs = doubled ? [-.38, .34] : [-.3];
	zs.forEach((z) => {
		[-1, 1].forEach((side) => {
			const carriage = new THREE.Mesh(new THREE.BoxGeometry(.16, .1, .22), wood);
			carriage.position.set(side * .42, .43, z);
			g.add(carriage);
			const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.045, .058, .36, 8), metal);
			barrel.rotation.z = Math.PI / 2;
			barrel.position.set(side * .52, .52, z);
			barrel.castShadow = true;
			g.add(barrel);
		});
	});
	return g;
}
function buildFigureheadVisual(def) {
	const g = new THREE.Group();
	const wood = shipPartMat(6965800, { roughness: .9 });
	const bracket = new THREE.Mesh(new THREE.BoxGeometry(.09, .09, .16), wood);
	bracket.position.set(0, .47, -.98);
	g.add(bracket);
	if (def.key === "figurehead_star") {
		const shape = new THREE.Shape();
		for (let i = 0; i < 10; i++) {
			const r = i % 2 === 0 ? .17 : .075;
			const a = i / 10 * Math.PI * 2 - Math.PI / 2;
			const px = Math.cos(a) * r, py = Math.sin(a) * r;
			if (i === 0) shape.moveTo(px, py);
			else shape.lineTo(px, py);
		}
		shape.closePath();
		const star = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, {
			depth: .05,
			bevelEnabled: false
		}), shipPartMat(0xd9a441, { roughness: .5 }));
		star.position.set(0, .58, -1.08);
		star.rotation.y = Math.PI;
		star.castShadow = true;
		g.add(star);
	} else if (def.key === "figurehead_whale") {
		const blue = shipPartMat(5932744, { roughness: .8 });
		const body = new THREE.Mesh(new THREE.SphereGeometry(.16, 10, 8), blue);
		body.scale.set(.8, .7, 1.5);
		body.position.set(0, .44, -1.1);
		body.castShadow = true;
		g.add(body);
		const tail = new THREE.Mesh(new THREE.ConeGeometry(.09, .18, 4), blue);
		tail.position.set(0, .52, -.88);
		tail.rotation.x = -1.1;
		g.add(tail);
		const belly = new THREE.Mesh(new THREE.SphereGeometry(.12, 8, 6), shipPartMat(0xeaf4ff, { roughness: .9 }));
		belly.scale.set(.7, .5, 1.3);
		belly.position.set(0, .38, -1.1);
		g.add(belly);
	} else if (def.key === "figurehead_moon") {
		const moon = new THREE.Mesh(new THREE.TorusGeometry(.13, .032, 6, 14, 4.1), new THREE.MeshStandardMaterial({
			color: 0xd9a441,
			emissive: 0xff9a2a,
			emissiveIntensity: .55,
			flatShading: true,
			roughness: .5
		}));
		moon.position.set(0, .6, -1.06);
		moon.rotation.z = -.7;
		moon.castShadow = true;
		g.add(moon);
	} else if (def.key === "figurehead_gate") {
		// 2026/12/09 追加(ボスラッシュ20連戦): 金色の門(輪+柱+光の玉)
		const goldMat = new THREE.MeshStandardMaterial({
			color: 0xd9a441,
			emissive: 0xff9a2a,
			emissiveIntensity: .55,
			flatShading: true,
			roughness: .45
		});
		const ring = new THREE.Mesh(new THREE.TorusGeometry(.15, .03, 6, 18), goldMat);
		ring.position.set(0, .62, -1.06);
		ring.castShadow = true;
		g.add(ring);
		[-.18, .18].forEach((px) => {
			const post = new THREE.Mesh(new THREE.BoxGeometry(.045, .3, .045), goldMat);
			post.position.set(px, .55, -1.06);
			post.castShadow = true;
			g.add(post);
		});
		const orb = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 8), new THREE.MeshBasicMaterial({
			color: 0xffe9a8,
			transparent: true,
			opacity: .95
		}));
		orb.position.set(0, .62, -1.06);
		g.add(orb);
	}
	return g;
}
function buildShipPartVisual(def) {
	const g = new THREE.Group();
	g.userData.shipPart = def.key;
	if (def.slot === "cannon") {
		const color = def.key === "cannon_gold" ? 0xd9a441 : def.key === "cannon_silver" ? 0xc9ccd4 : 9202239;
		const cv = buildCannonVisual(color, def.key === "cannon_gold");
		cv.scale.set(1.05, 1.28, 1.28);
		cv.position.y = -.12;
		g.add(cv);
		return g;
	}
	if (def.slot === "figurehead") {
		const fv = buildFigureheadVisual(def);
		fv.scale.set(1.35, 1.35, 1);
		fv.position.y = -.2;
		g.add(fv);
		return g;
	}
	if (def.slot === "hull") {
		const railColor = def.key === "hull_gold" ? 0xd9a441 : def.key === "hull_candy" ? 0xfff3e0 : 4143684;
		const railMat = shipPartMat(railColor, { roughness: def.key === "hull_sturdy" ? .6 : .5 });
		[-.52, .52].forEach((rx) => {
			const rail = new THREE.Mesh(new THREE.BoxGeometry(.14, .22, 1.55), railMat);
			rail.position.set(rx, .56, .05);
			g.add(rail);
		});
		if (def.key === "hull_candy") {
			const candyColors = [
				0xff8fb8,
				0xfffaf0,
				0x9fe8c0
			];
			candyColors.forEach((c, i) => {
				const ball = new THREE.Mesh(new THREE.SphereGeometry(.06, 20, 14), shipPartMat(c, { roughness: .6 }));
				ball.position.set(-.3 + i * .3, .88, .78);
				ball.scale.setScalar(2.2);
				g.add(ball);
			});
		} else {
			const band = new THREE.Mesh(new THREE.BoxGeometry(.34, .62, .1), railMat);
			band.position.set(0, .22, -.98);
			g.add(band);
			if (def.key === "hull_gold") {
				[-.28, .28].forEach((rx) => {
					const glow = new THREE.Mesh(new THREE.SphereGeometry(.055, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffd98a }));
					glow.position.set(rx, .78, .95);
					glow.scale.setScalar(2.4);
					g.add(glow);
				});
			}
		}
		return g;
	}
	return null;
}
function makeStripedSailMaterial() {
	try {
		const canvas = document.createElement("canvas");
		canvas.width = 64;
		canvas.height = 64;
		const c2 = canvas.getContext("2d");
		if (c2) {
			c2.fillStyle = "#fffaf0";
			c2.fillRect(0, 0, 64, 64);
			c2.fillStyle = "#e2543e";
			for (let y = 6; y < 64; y += 16) c2.fillRect(0, y, 64, 7);
			const tex = new THREE.CanvasTexture(canvas);
			tex.wrapS = THREE.RepeatWrapping;
			tex.wrapT = THREE.RepeatWrapping;
			return new THREE.MeshStandardMaterial({
				map: tex,
				flatShading: true,
				roughness: .95,
				side: THREE.DoubleSide
			});
		}
	} catch (e) {}
	return shipPartMat(0xffd9d0, {
		roughness: .95,
		side: THREE.DoubleSide
	});
}
function applySailPartVisual(boat, def, partsGroup) {
	const bp = boat.userData.boatParts;
	if (!bp || !bp.sail) return;
	if (def.key === "sail_big") {
		const overlay = new THREE.Mesh(bp.sail.geometry, shipPartMat(0xfff3da, {
			roughness: .95,
			side: THREE.DoubleSide
		}));
		overlay.position.copy(bp.sail.position);
		overlay.position.x += .02;
		overlay.rotation.copy(bp.sail.rotation);
		overlay.scale.set(1.22, 1.18, 1);
		const holder = new THREE.Group();
		holder.userData.shipPart = def.key;
		holder.add(overlay);
		partsGroup.add(holder);
		bp.sail.visible = false;
	} else if (def.key === "sail_stripe") {
		bp.sail.material = makeStripedSailMaterial();
	} else if (def.key === "sail_spirit") {
		bp.sail.material = new THREE.MeshStandardMaterial({
			color: 0x9fe8e0,
			emissive: 2783858,
			emissiveIntensity: .4,
			transparent: true,
			opacity: .88,
			flatShading: true,
			roughness: .6,
			side: THREE.DoubleSide
		});
	}
}
/**
* 装着中のパーツを船の見た目へ反映する。成長 (applyBoatGrowthTier) のあとに
* 呼ぶ前提で、帆・船体はまず素の状態へ戻してから付け直す (付け直しで二重にならない)。
* FEATURE_FLAGS.sailing が OFF のときは素の船に戻す。
*/
function applyShipParts(boat, equipped) {
	if (!boat || !boat.userData || !boat.userData.boatParts) return;
	const bp = boat.userData.boatParts;
	if (boat.userData.partsGroup) {
		boat.remove(boat.userData.partsGroup);
		boat.userData.partsGroup = null;
	}
	const baseColors = boat.userData.boatBaseColors || { hull: 0xc85a3a };
	if (bp.hull) bp.hull.material.color.setHex(baseColors.hull);
	if (bp.sail) {
		bp.sail.visible = true;
		if (bp.sail.userData && bp.sail.userData.baseMaterial) bp.sail.material = bp.sail.userData.baseMaterial;
	}
	resetShipFlagVisual(boat);
	if (!shipPartsFeatureOn()) return;
	const g = new THREE.Group();
	g.name = "shipParts";
	let any = false;
	[
		"hull",
		"cannon",
		"sail",
		"figurehead"
	].forEach((slot) => {
		const key = equipped ? equipped[slot] : null;
		if (!key) return;
		const def = getShipPartDef(key);
		if (!def || def.slot !== slot) return;
		any = true;
		if (slot === "hull" && def.hullColor && bp.hull) bp.hull.material.color.setHex(def.hullColor);
		if (slot === "sail") applySailPartVisual(boat, def, g);
		const visual = buildShipPartVisual(def);
		if (visual) g.add(visual);
	});
	if (any) {
		boat.add(g);
		boat.userData.partsGroup = g;
	}
	applyShipFlagVisual(boat);
}
/** 港の船 (島シーンの船) へ現在の装着を反映する */
function refreshShipParts() {
	const boat = typeof islandPort !== "undefined" && islandPort && islandPort.userData ? islandPort.userData.boat : null;
	if (boat) applyShipParts(boat, shipPartsEquipped);
}
/* ---------------------------------------------------------
カスタマイズ画面 (ドスン・ヌカタの窓口)
--------------------------------------------------------- */
function shipPartSourceLabel(def) {
	// 2026/12/09 追加(ボスラッシュ20連戦): 制覇報酬の入手先
	if (def.bossRushReward) return "20連戦制覇";
	// 2026/12/08 変更: 基本パーツは店と金の宝箱の両方で手に入る
	if (def.price && def.chestMinStage) return "ドスン・ヌカタの店 / 金の宝箱";
	if (def.price) return "ドスン・ヌカタの店";
	if (def.exBaseStage) return "試練のごほうび";
	return "金の宝箱の目玉";
}
/* 改良演出 (2026/12/17 承認仕様): 大きな部位を買って付け替えたときだけ
整備士の改良モーションを自動で出す。専用ボタンは増やさない。
購入確定とセーブが済んでから再生し、セーブ失敗時は出さない。
タップで飛ばせ、スキップ・終了・画面離脱で同じ後片付けをする。 */
const SHIP_UPGRADE_FX_SLOTS = [
	"hull",
	"sail",
	"figurehead",
	"cannon"
];
let shipUpgradeFxTimer = null;
// 2026/12/26追加(周DL): セーブ置き換えの世代。購入確認・案内会話の
// 終了処理が置き換え前の冒険の購入・画面表示を置き換え後の冒険へ
// 成立させないための印。
let shipPartsSaveEpoch = 0;
function shipUpgradeFxCleanup() {
	if (shipUpgradeFxTimer !== null) {
		shipUpgradeFxTimer.cancel();
		shipUpgradeFxTimer = null;
	}
	const el = document.getElementById("ship-upgrade-fx");
	if (el) el.remove();
}
function playShipUpgradeFx(partName) {
	shipUpgradeFxCleanup();
	// 島のドスン本人も船組み立て(shipbuild)モーションで取り付ける
	if (typeof window.startDosunHammering === "function") window.startDosunHammering(4200);
	const stage = document.getElementById("ship-parts-stage");
	if (!stage) return;
	const el = document.createElement("div");
	el.id = "ship-upgrade-fx";
	el.setAttribute("role", "button");
	el.setAttribute("aria-label", "改良演出を飛ばす");
	el.innerHTML = `<div class="ship-fx-mechanic">🔧</div><div class="ship-fx-sparks">✦ ✧ ✦</div><div class="ship-fx-text">整備士が ${partName} を取り付け中…（タップで飛ばす）</div>`;
	el.addEventListener("click", shipUpgradeFxCleanup);
	stage.appendChild(el);
	// 2026/12/28修正(周KQ): 縦持ち・タブ非表示の裏で1800msを消費して
	// 整備士の改良演出が見ないまま終わっていた。共通保留タイマーで
	// 残り時間を保持する(演出長・タップで飛ばす作法は不変)。
	const scheduleFx = window.scheduleHeldTimeout;
	if (typeof scheduleFx === "function") {
		shipUpgradeFxTimer = scheduleFx(shipUpgradeFxCleanup, 1800);
	} else {
		const rawTimer = window.setTimeout(shipUpgradeFxCleanup, 1800);
		shipUpgradeFxTimer = { cancel: () => window.clearTimeout(rawTimer) };
	}
}
function maybePlayShipUpgradeFx(slot, key) {
	if (!key || !SHIP_UPGRADE_FX_SLOTS.includes(slot)) return;
	const def = getShipPartDef(key);
	if (def) playShipUpgradeFx(def.name);
}
function buyShipPart(key) {
	const def = getShipPartDef(key);
	if (!def || !def.price || shipPartsOwned.has(key)) return false;
	const coinsNow = typeof window.coins === "number" ? window.coins : 0;
	if (coinsNow < def.price) {
		if (typeof showToast === "function") showToast("コインが足りない……");
		return false;
	}
	// 2026/12/26修正(周DL): 確認を開いた後にセーブが置き換わったら、
	// 置き換え前の確認で置き換え後の冒険の購入を成立させない。
	const epochAtBuy = shipPartsSaveEpoch;
	const doBuyShipPart = () => {
		if (shipPartsSaveEpoch !== epochAtBuy) return false;
		// 確認中に条件が変わっていたら買わない(再チェック)
		const now = typeof window.coins === "number" ? window.coins : 0;
		if (shipPartsOwned.has(key) || now < def.price) return false;
		window.coins = now - def.price;
		grantShipPart(key);
		if (typeof window.updateCurrencyUI === "function") window.updateCurrencyUI();
		if (typeof showToast === "function") showToast(`${def.name} を買った！`);
		equipShipPart(def.slot, key);
		const saved = typeof window.saveGame !== "function" || window.saveGame(false) !== false;
		if (saved) maybePlayShipUpgradeFx(def.slot, key);
		return true;
	};
	// 2026/12/10 誤タップ点検: 500〜800コインの船パーツ購入は確認を挟む。
	// 確認UIが無い環境では従来どおり即購入する。
	if (typeof window.openConfirmDialog !== "function") return doBuyShipPart();
	const opened = window.openConfirmDialog({
		id: "ship-part-buy-confirm",
		message: `${def.name}を ${def.price}コインで買いますか？買ってすぐ付けます（いま付けているものと入れ替わります）。\n（所持金 ${coinsNow}コイン → ${coinsNow - def.price}コイン）`,
		yesLabel: "買う",
		noLabel: "やめる",
		initialFocus: "no",
		keyboardFollowsFocus: true,
		onYes: () => {
			if (doBuyShipPart()) {
				renderShipPartsUI();
				refreshShipPreviewBoat();
			}
		}
	});
	if (!opened && typeof showToast === "function") showToast("いま 確認中だよ");
	return opened;
}
const SHIP_CUSTOMIZE_SLOTS = [
	{
		slot: "flag",
		label: "旗",
		icon: "🚩",
		posClass: "slot-flag"
	},
	{
		slot: "sail",
		label: "帆",
		icon: "⛵",
		posClass: "slot-sail"
	},
	{
		slot: "figurehead",
		label: "船首像",
		icon: "🗿",
		posClass: "slot-figurehead"
	},
	{
		slot: "cannon",
		label: "大砲",
		icon: "💣",
		posClass: "slot-cannon"
	},
	{
		slot: "hull",
		label: "船体",
		icon: "🚢",
		posClass: "slot-hull"
	}
];
let shipPartsSelectedSlot = "hull";
function shipCustomizeSlotLabel(slot) {
	const found = SHIP_CUSTOMIZE_SLOTS.find((s) => s.slot === slot);
	return found ? found.label : slot;
}
function shipCustomizeEquippedName(slot) {
	if (slot === "flag") return shipFlagDesignName(shipFlagCharName);
	const def = equippedShipPartDef(slot);
	return def ? def.name : "素のまま";
}
function getShipPartsPerfRows() {
	const speed = getShipSailSpeedMult();
	const fish = getShipFishRadiusMult();
	const hullDmg = getShipHullDamageMult();
	const night = hasShipNightVision();
	return [
		{
			label: "航行速度",
			value: speed > 1 ? `+${Math.round((speed - 1) * 100)}%` : "ふつう",
			active: speed > 1
		},
		{
			label: "魚影",
			value: fish > 1 ? "近づきやすい" : "ふつう",
			active: fish > 1
		},
		{
			label: "船体",
			value: hullDmg < 1 ? "傷みにくい" : "ふつう",
			active: hullDmg < 1
		},
		{
			label: "夜の視界",
			value: night ? "広い" : "ふつう",
			active: night
		}
	];
}
/** ドスン・ヌカタのひとこと (選んでいる部位の構成への短いコメント) */
function shipPartsCommentFor(slot) {
	if (slot === "flag") {
		return shipFlagCharName ? `「${shipFlagDesignName(shipFlagCharName)}」は、いい顔だ。港でも目立つ` : "イラスト旗は4種、300コインで買える。好きな絵柄を、選べ";
	}
	const def = equippedShipPartDef(slot);
	if (!def) {
		const bare = {
			hull: "素の船体も悪くない。色を変えると、港で目立つ",
			cannon: "大砲は見た目だけだ。付けると、勇ましくなる",
			sail: "帆を替えると船が速くなる。遠出が、楽になる",
			figurehead: "船首像は航行の助けになる。海に合わせて、選べ"
		};
		return bare[slot];
	}
	const lines = {
		hull_sturdy: "かっちり船体は、たのもしい。鉄の帯が、効いてる",
		hull_candy: "キャンディ船体は、甘い色だ。かわいさは、正義だ",
		hull_gold: "黄金づくりの船体は、目立つ。港で、自慢できる",
		cannon_bronze: "ブロンズの大砲で、勇ましくなった。両舷が、締まる",
		cannon_silver: "銀の大砲は、光り方が上品だ。いい、腕前だ",
		cannon_gold: "黄金の大砲が2門ずつ並ぶと、迫力が違う",
		sail_big: "おおきな帆は、風をいっぱいに受ける。頼もしい",
		sail_stripe: "しましま帆は、目立つし速い。いい、組み合わせだ",
		sail_spirit: "精霊の帆は、風の乗りが違う。海を駆けるのが、楽しみだ",
		figurehead_star: "ほしの船首像は、魚を寄せる。釣りが、はかどる",
		figurehead_whale: "くじらの船首像は、岩に強い。ぶつけても、傷みが半分だ",
		figurehead_moon: "つきの船首像があれば、夜の海も怖くない"
	};
	return lines[def.key] || "いい組み合わせだ。その調子で、組め";
}
/* ---------------------------------------------------------
船プレビュー (専用の小さなレンダラ。モーダルを閉じたら破棄する)
船本体は models-scenery.ts の港の船と同じ構成で組み立て、
applyShipParts がそのまま使える形 (boatParts 等) にする。
--------------------------------------------------------- */
function buildShipPreviewBoat() {
	const hullMat = new THREE.MeshStandardMaterial({
		color: 0xc85a3a,
		flatShading: false,
		roughness: .65
	});
	const deckMat = new THREE.MeshStandardMaterial({
		color: 0xe8c99a,
		flatShading: true,
		roughness: .85
	});
	const mastMat = new THREE.MeshStandardMaterial({
		color: 8016432,
		flatShading: true,
		roughness: .9
	});
	const sailMat = new THREE.MeshStandardMaterial({
		color: 0xfffaf0,
		flatShading: false,
		roughness: .85,
		side: THREE.DoubleSide
	});
	const flagMat = new THREE.MeshStandardMaterial({
		color: 0xc8362a,
		flatShading: true,
		side: THREE.DoubleSide
	});
	const keelMat = new THREE.MeshStandardMaterial({
		color: 6965800,
		flatShading: true,
		roughness: .9
	});
	const boat = new THREE.Group();
	const { hull, keel } = buildBoatHullMeshes(hullMat, keelMat);
	boat.add(hull);
	boat.add(keel);
	const deck = buildBoatDeckMesh(deckMat);
	boat.add(deck);
	[-.46, .46].forEach((rx) => {
		const rail = new THREE.Mesh(new THREE.BoxGeometry(.06, .06, 1.3), keelMat);
		rail.position.set(rx, .47, .05);
		boat.add(rail);
	});
	const sternDeck = new THREE.Mesh(new THREE.BoxGeometry(.62, .18, .32), deckMat);
	sternDeck.position.set(0, .48, .72);
	boat.add(sternDeck);
	const sternRoof = new THREE.Mesh(new THREE.BoxGeometry(.68, .05, .38), hullMat);
	sternRoof.position.set(0, .6, .72);
	boat.add(sternRoof);
	const mast = new THREE.Mesh(new THREE.CylinderGeometry(.055, .07, 2.05, 24), mastMat);
	mast.position.set(0, 1.3, .1);
	mast.scale.y = .92;
	boat.add(mast);
	const sailShape = new THREE.Shape();
	sailShape.moveTo(0, .92);
	sailShape.lineTo(0, -.82);
	sailShape.quadraticCurveTo(.55, -.72, .86, -.58);
	sailShape.quadraticCurveTo(.45, .25, 0, .92);
	sailShape.closePath();
	const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape), sailMat);
	sail.position.set(.03, 1.62, .1);
	sail.scale.set(.92, .92, 1);
	sail.rotation.y = Math.PI / 2;
	boat.add(sail);
	const boom = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .68, 6), mastMat);
	boom.position.set(.03, .95, -.21);
	boom.rotation.x = -1.25;
	boat.add(boom);
	const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(.022, .03, .85, 6), mastMat);
	bowsprit.position.set(0, .52, -1.12);
	bowsprit.rotation.x = -.62;
	boat.add(bowsprit);
	const flag = new THREE.Mesh(new THREE.PlaneGeometry(.28, .18), flagMat);
	flag.position.set(.16, 2.42, .1);
	boat.add(flag);
	boat.userData.boatParts = {
		mast,
		sail,
		flag,
		hull,
		deck
	};
	boat.userData.boatBaseColors = { hull: 0xc85a3a };
	sail.userData.baseMaterial = sailMat;
	boat.userData.growthGroup = null;
	boat.userData.growthLevel = 0;
	boat.userData.partsGroup = null;
	return boat;
}
let shipPreview = null;
let shipPreviewResizeHandler = null;
function shipPreviewDisposeObject(obj) {
	if (!obj) return;
	obj.traverse((o) => {
		if (o.geometry) o.geometry.dispose();
		if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
			if (m && m.map && typeof m.map.dispose === "function") m.map.dispose();
			if (m) m.dispose();
		});
	});
}
function shipPreviewFrameCamera(st) {
	const box = new THREE.Box3().setFromObject(st.boat);
	const size = new THREE.Vector3();
	box.getSize(size);
	const center = new THREE.Vector3();
	box.getCenter(center);
	const fov = st.camera.fov * Math.PI / 180;
	const aspect = Math.max(.3, st.camera.aspect);
	const distV = size.y / 2 / Math.tan(fov / 2);
	const distH = size.x / 2 / (Math.tan(fov / 2) * aspect);
	const dist = Math.max(distV, distH, size.z * .9) * 1.05;
	const ang = st.angle;
	st.camera.position.set(center.x + Math.sin(ang) * dist, center.y + size.y * .35, center.z + Math.cos(ang) * dist);
	st.camera.lookAt(center.x, center.y, center.z);
	st.camera.updateProjectionMatrix();
}
function shipPreviewResize() {
	const st = shipPreview;
	if (!st) return;
	const host = st.canvas.parentElement;
	const w = Math.max(60, host ? host.clientWidth : 320);
	const h = Math.max(60, host ? host.clientHeight : 240);
	st.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
	st.renderer.setSize(w, h, false);
	st.camera.aspect = w / h;
	shipPreviewFrameCamera(st);
}
function shipPreviewTick(now) {
	const st = shipPreview;
	if (!st) return;
	// closeShipPartsUI 以外の経路 (場面遷移の強制クローズ等) でモーダルが
	// 閉じられた場合も、プレビューだけ回り続けないようここで止める
	const modal = document.getElementById("ship-parts-modal");
	if (!modal || modal.style.display === "none") {
		stopShipPreview();
		return;
	}
	const t = (now - st.startedAt) / 1e3;
	if (st.userAngle !== null) {
		st.angle = st.userAngle;
	} else if (st.reduced) {
		st.angle = Math.PI - 1;
	} else {
		st.angle = Math.PI - 1 + Math.sin(t * .45) * .3;
	}
	if (!st.reduced) {
		st.boat.position.y = Math.sin(t * 1.6) * .03;
		st.boat.rotation.z = Math.sin(t * 1.1) * .02;
	}
	shipPreviewFrameCamera(st);
	st.renderer.render(st.scene, st.camera);
	st.raf = requestAnimationFrame(shipPreviewTick);
}
/** プレビューの船へ現在の装着を反映する (成長 → パーツの順序は本編と同じ) */
function refreshShipPreviewBoat() {
	const st = shipPreview;
	if (!st) return;
	if (typeof window.applyBoatGrowthTier === "function") {
		const level = typeof window.getIslandExpansionLevel === "function" ? window.getIslandExpansionLevel() : 0;
		window.applyBoatGrowthTier(st.boat, level);
	}
	applyShipParts(st.boat, shipPartsEquipped);
	shipPreviewFrameCamera(st);
}
function startShipPreview() {
	stopShipPreview();
	// 2026/12/29修正(周MN): 開いた直後のrAFが、閉じた後・セーブ
	// 置き換えで畳んだ後に届いてもレンダラを作らない(作っても
	// 次フレームのtickで止まるだけだったが、WebGLコンテキストの
	// 生成・破棄が無駄に走っていた)。
	const modal = document.getElementById("ship-parts-modal");
	if (modal && modal.style.display === "none") return false;
	const canvas = document.getElementById("ship-parts-preview-canvas");
	const fallback = document.getElementById("ship-parts-preview-fallback");
	if (!canvas) return false;
	try {
		const renderer = new THREE.WebGLRenderer({
			canvas,
			antialias: true,
			alpha: true
		});
		renderer.setClearColor(0, 0);
		if (typeof window.gameRuntime?.registerWebglContext === "function") window.gameRuntime.registerWebglContext("船プレビュー", canvas);
		const scene = new THREE.Scene();
		scene.add(new THREE.HemisphereLight(0xffffff, 0xbfe3ff, .85));
		const sun = new THREE.DirectionalLight(0xffffff, .4);
		sun.position.set(2, 4, 3);
		scene.add(sun);
		const sea = new THREE.Mesh(new THREE.CircleGeometry(2.6, 28), new THREE.MeshStandardMaterial({
			color: 4169688,
			flatShading: true,
			roughness: .7
		}));
		sea.rotation.x = -Math.PI / 2;
		sea.position.y = -.18;
		scene.add(sea);
		const boat = buildShipPreviewBoat();
		scene.add(boat);
		const camera = new THREE.PerspectiveCamera(34, 1, .1, 40);
		const reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
		const now = performance.now();
		shipPreview = {
			renderer,
			scene,
			camera,
			boat,
			sea,
			canvas,
			raf: 0,
			startedAt: now,
			reduced,
			angle: Math.PI - 1,
			dragging: false,
			lastX: 0,
			userAngle: null
		};
		refreshShipPreviewBoat();
		shipPreviewResize();
		shipPreview.raf = requestAnimationFrame(shipPreviewTick);
		shipPreviewResizeHandler = () => shipPreviewResize();
		window.addEventListener("resize", shipPreviewResizeHandler);
		canvas.addEventListener("pointerdown", shipPreviewPointerDown);
		canvas.addEventListener("pointermove", shipPreviewPointerMove);
		canvas.addEventListener("pointerup", shipPreviewPointerUp);
		canvas.addEventListener("pointercancel", shipPreviewPointerUp);
		canvas.addEventListener("pointerleave", shipPreviewPointerUp);
		if (fallback) fallback.hidden = true;
		canvas.style.display = "";
		return true;
	} catch (e) {
		stopShipPreview();
		if (fallback) fallback.hidden = false;
		canvas.style.display = "none";
		return false;
	}
}
function shipPreviewPointerDown(ev) {
	// 2026/12/28修正(周KQ): 購入確認の脇からプレビューも回さない(同画面の横展開)。
	if (typeof confirmDialogOpen !== "undefined" && confirmDialogOpen) return;
	const st = shipPreview;
	if (!st) return;
	st.dragging = true;
	st.lastX = ev.clientX;
	if (st.userAngle === null) st.userAngle = st.angle;
}
function shipPreviewPointerMove(ev) {
	const st = shipPreview;
	if (!st || !st.dragging) return;
	// 2026/12/29修正(周LO): ドラッグ中に購入確認が開いたら、その場で
	// ドラッグを解く。pointerdown は周KQで止めたが、move が残ると
	// 確認の裏でプレビューが回り続けていた。
	if (typeof confirmDialogOpen !== "undefined" && confirmDialogOpen) {
		st.dragging = false;
		return;
	}
	const dx = ev.clientX - st.lastX;
	st.lastX = ev.clientX;
	st.userAngle = (st.userAngle ?? st.angle) + dx * .01;
}
function shipPreviewPointerUp() {
	const st = shipPreview;
	if (!st) return;
	st.dragging = false;
}
function stopShipPreview() {
	if (shipPreviewResizeHandler) {
		window.removeEventListener("resize", shipPreviewResizeHandler);
		shipPreviewResizeHandler = null;
	}
	const st = shipPreview;
	shipPreview = null;
	if (!st) return;
	if (st.raf) cancelAnimationFrame(st.raf);
	st.canvas.removeEventListener("pointerdown", shipPreviewPointerDown);
	st.canvas.removeEventListener("pointermove", shipPreviewPointerMove);
	st.canvas.removeEventListener("pointerup", shipPreviewPointerUp);
	st.canvas.removeEventListener("pointercancel", shipPreviewPointerUp);
	st.canvas.removeEventListener("pointerleave", shipPreviewPointerUp);
	shipPreviewDisposeObject(st.boat);
	shipPreviewDisposeObject(st.sea);
	try {
		if (typeof window.gameRuntime?.unregisterWebglContext === "function") window.gameRuntime.unregisterWebglContext(st.canvas);
		st.renderer.dispose();
		if (st.renderer.forceContextLoss) st.renderer.forceContextLoss();
	} catch (e) {}
	// 外見プレビューと同じ落とし穴対策: forceContextLoss した canvas は
	// 次回オープンで描画が復旧しないため、新しい canvas に取り替えておく
	try {
		if (st.canvas && st.canvas.parentElement) {
			const fresh = document.createElement("canvas");
			fresh.id = st.canvas.id;
			fresh.className = st.canvas.className;
			fresh.style.cssText = st.canvas.style.cssText;
			const ariaHidden = st.canvas.getAttribute("aria-hidden");
			if (ariaHidden !== null) fresh.setAttribute("aria-hidden", ariaHidden);
			st.canvas.parentElement.replaceChild(fresh, st.canvas);
		}
	} catch (e) {}
}
function renderShipPartsSlots() {
	const slotsEl = document.getElementById("ship-parts-slots");
	if (!slotsEl) return;
	slotsEl.innerHTML = SHIP_CUSTOMIZE_SLOTS.map(({ slot, label, icon, posClass }) => {
		const selected = shipPartsSelectedSlot === slot;
		return `<button class="ship-slot-btn ${posClass}${selected ? " is-selected" : ""}" data-action="slot" data-slot="${slot}" aria-pressed="${selected}">
      <span class="ship-slot-label">${icon} ${label}</span>
      <span class="ship-slot-current">${shipCustomizeEquippedName(slot)}</span>
    </button>`;
	}).join("");
}
function renderShipPartsPerf() {
	const perfEl = document.getElementById("ship-parts-perf");
	if (!perfEl) return;
	perfEl.innerHTML = "<div class=\"ship-perf-title\">船の性能</div>" + getShipPartsPerfRows().map((row) => `<div class="ship-perf-row${row.active ? " is-active" : ""}"><span class="ship-perf-label">${row.label}</span><span class="ship-perf-value">${row.value}</span></div>`).join("");
}
function renderShipPartsComment() {
	const commentEl = document.getElementById("ship-parts-comment");
	if (!commentEl) return;
	commentEl.innerHTML = `<span class="ship-comment-name">ドスン・ヌカタ</span><span class="ship-comment-text">「${shipPartsCommentFor(shipPartsSelectedSlot)}」</span>`;
}
function renderShipPartsList(coinsNow) {
	const list = document.getElementById("ship-parts-list");
	if (!list) return;
	const slot = shipPartsSelectedSlot;
	let html = `<div class="ship-part-slot-title">② ${shipCustomizeSlotLabel(slot)}を選ぶ（いま：${shipCustomizeEquippedName(slot)}）</div>`;
	if (slot === "flag") {
		// 旗: 図鑑に登録したキャラを選んで旗に出す (見た目だけ)
		const flagCandidates = getShipFlagCandidates();
		html += `<div class="ship-part-row${shipFlagCharName === null ? " is-equipped" : ""}">
      <div class="ship-part-info"><div class="ship-part-name">素の旗</div>
      <div class="ship-part-desc">いつもの赤い旗</div></div>
      <div class="ship-part-action">${shipFlagCharName === null ? "<button class=\"btn ship-part-btn\" disabled>使用中</button>" : "<button class=\"btn ship-part-btn\" data-action=\"flag\" data-key=\"\">これにする</button>"}</div></div>`;
		{
			html += "<div class=\"ship-flag-grid\">";
			flagCandidates.forEach((cand) => {
				const active = shipFlagCharName === cand.name;
				const design = findShipFlagDesign(cand.name);
				const iconHtml = `<div class="ship-flag-icon" style="font-size:40px;text-align:center">${design ? design.icon : "🚩"}</div>`;
				html += `<div class="ship-flag-cell${active ? " is-equipped" : ""}">
          ${iconHtml}
          <div class="ship-flag-name">${shipFlagDesignName(cand.name)}</div>
          ${active ? "<button class=\"btn ship-part-btn ship-flag-btn\" disabled>使用中</button>" : shipFlagsOwned.has(cand.name) ? `<button class="btn ship-part-btn ship-flag-btn" data-action="flag" data-key="${cand.name}">これにする</button>` : `<button class="btn ship-part-btn ship-flag-btn" data-action="buy-flag" data-key="${cand.name}" ${coinsNow < SHIP_FLAG_PRICE ? "disabled" : ""}>買う ${SHIP_FLAG_PRICE}コイン${coinsNow < SHIP_FLAG_PRICE ? "（コイン不足）" : ""}</button>`}
        </div>`;
			});
			html += "</div>";
		}
	} else {
		const equippedKey = shipPartsEquipped[slot];
		html += "<div class=\"ship-part-cards\">";
		html += `<div class="ship-part-row${equippedKey === null ? " is-equipped" : ""}">
      <div class="ship-part-info"><div class="ship-part-name">素のまま</div>
      <div class="ship-part-desc">何も付けない</div></div>
      <div class="ship-part-action">${equippedKey === null ? "<button class=\"btn ship-part-btn\" disabled>装備中</button>" : `<button class="btn ship-part-btn" data-action="equip" data-slot="${slot}" data-key="">はずす</button>`}</div></div>`;
		SHIP_PART_DEFS.filter((d) => d.slot === slot).forEach((def) => {
			const owned = shipPartsOwned.has(def.key);
			const equipped = equippedKey === def.key;
			let action = "";
			if (equipped) action = "<button class=\"btn ship-part-btn\" disabled>装備中</button>";
			else if (owned) action = `<button class="btn ship-part-btn" data-action="equip" data-slot="${slot}" data-key="${def.key}">つける</button>`;
			else if (def.price) action = `<button class="btn ship-part-btn" data-action="buy" data-key="${def.key}" ${coinsNow < def.price ? "disabled" : ""}>買う ${def.price}コイン${coinsNow < def.price ? "（コイン不足）" : ""}</button>`;
			else action = `<span class="ship-part-source">${shipPartSourceLabel(def)}</span>`;
			html += `<div class="ship-part-row${equipped ? " is-equipped" : ""}${owned ? "" : " is-unowned"}">
        <div class="ship-part-info"><div class="ship-part-name">${def.icon} ${def.name}</div>
        <div class="ship-part-desc">${def.desc}</div>
        <div class="ship-part-effect">${def.effectLabel}</div></div>
        <div class="ship-part-action">${action}</div></div>`;
		});
		html += "</div>";
	}
	list.innerHTML = html;
}
function renderShipPartsUI() {
	const coinsEl = document.getElementById("ship-parts-coins");
	const coinsNow = typeof window.coins === "number" ? window.coins : 0;
	if (coinsEl) coinsEl.textContent = `所持コイン：${coinsNow}`;
	renderShipPartsSlots();
	renderShipPartsPerf();
	renderShipPartsComment();
	renderShipPartsList(coinsNow);
	const box = document.getElementById("ship-parts-box");
	if (box) {
		box.querySelectorAll("button[data-action]").forEach((btn) => {
			btn.addEventListener("click", () => {
				// 2026/12/28修正(周KQ): 購入確認は中央パネルだけのため確認の
				// 脇から付け替え・旗・部位切替が効いていた。海図フッター
				// (周EH)と同じく確認表示中は裏の画面を操作しない。
				if (typeof confirmDialogOpen !== "undefined" && confirmDialogOpen) return;
				const action = btn.getAttribute("data-action");
				const key = btn.getAttribute("data-key") || "";
				const slot = btn.getAttribute("data-slot");
				if (action === "slot" && slot) {
					shipPartsSelectedSlot = slot;
					renderShipPartsUI();
					return;
				}
				if (action === "buy") buyShipPart(key);
				else if (action === "equip" && slot && slot !== "flag") equipShipPart(slot, key === "" ? null : key);
				else if (action === "buy-flag") buyShipFlag(key);
				else if (action === "flag") setShipFlagChar(key === "" ? null : key);
				renderShipPartsUI();
				refreshShipPreviewBoat();
			});
		});
	}
}
function openShipPartsUI() {
	// 2026/12/29修正(周LO): 会話・デコ編集の裏で船パーツ画面を開かない
	// (通常経路はドスンの会話終了後だが、焦点残留で前面が残ったまま
	// 開くと購入・付け替えが会話/デコの裏で成立していた)。
	if (typeof dialogueOpen !== "undefined" && dialogueOpen) return;
	if (typeof decorationModeActive !== "undefined" && decorationModeActive) return;
	// 2026/12/29修正(周MN): 戦闘・タイトル・確認の裏の残留押下でも
	// 開かない(案内確認のonYesは確認が閉じてから呼ばれるため通常
	// 経路は従来どおり。周LOの会話・デコガードの横展開)。
	if (typeof battleState !== "undefined" && battleState) return;
	if (typeof titleScreenOpen !== "undefined" && titleScreenOpen) return;
	if (typeof confirmDialogOpen !== "undefined" && confirmDialogOpen) return;
	renderShipPartsUI();
	const closeBtn = document.getElementById("btn-ship-parts-close");
	if (closeBtn && !closeBtn.__shipPartsWired) {
		closeBtn.__shipPartsWired = true;
		closeBtn.addEventListener("click", () => {
			// 周KQ: 購入確認の脇から閉じない(画面なし購入防止)。
			if (typeof confirmDialogOpen !== "undefined" && confirmDialogOpen) return;
			closeShipPartsUI();
		});
	}
	if (typeof openModal === "function") openModal("ship-parts-modal");
	else {
		const m = document.getElementById("ship-parts-modal");
		if (m) m.style.display = "flex";
	}
	// モーダルが表示されてからプレビューを始める (canvas の大きさが確定してから)
	requestAnimationFrame(() => {
		startShipPreview();
	});
}
function closeShipPartsUI() {
	shipUpgradeFxCleanup();
	stopShipPreview();
	if (typeof closeModal === "function") closeModal("ship-parts-modal");
	else {
		const m = document.getElementById("ship-parts-modal");
		if (m) m.style.display = "none";
	}
	if (typeof window.saveGame === "function") window.saveGame(false);
}
/**
* 2026/12/26修正(周DL): セーブ置き換えで冒険が替わったら船パーツ
* 画面も畳む。開いたまま島メニューから設定を開いて復元すると、
* 置き換え前の所持・装着・性能・所持コイン表示と購入確認が残り、
* 確認を押すと置き換え後の冒険の購入が成立し得た。閉じるときの
* 保存はしない(置き換え直後の保存は復元側が済ませており、
* 「はじめから」では保存自体が新しい冒険の記録を作ってしまうため)。
* 所持・装着・旗のセーブ対象は restoreShipPartsSaveState が
* 置き換え済みのためここでは触らない。価格・効果は不変。
*/
// 周DL: 船パーツの畳み入口
function resetShipPartsStateForSaveRestore() {
	shipPartsSaveEpoch++;
	if (typeof window.closeConfirmDialog === "function") {
		window.closeConfirmDialog("ship-part-buy-confirm");
	}
	shipUpgradeFxCleanup();
	stopShipPreview();
	if (typeof closeModal === "function") closeModal("ship-parts-modal");
	const modal = document.getElementById("ship-parts-modal");
	if (modal) modal.style.display = "none";
	shipPartsSelectedSlot = "hull";
	for (const id of [
		"ship-parts-list",
		"ship-parts-slots",
		"ship-parts-perf",
		"ship-parts-comment"
	]) {
		const el = document.getElementById(id);
		if (el) el.innerHTML = "";
	}
	const coinsEl = document.getElementById("ship-parts-coins");
	if (coinsEl) coinsEl.textContent = "";
}
window.resetShipPartsStateForSaveRestore = resetShipPartsStateForSaveRestore;
/* ---------------------------------------------------------
ドスン・ヌカタの会話からの案内 (island-scene.ts が締めに呼ぶ)。
船移動が未解放・機能OFFなら fallback をそのまま実行する。
--------------------------------------------------------- */
/**
* 2026/12/09 追加(実機指摘): ドスン・ヌカタの用件メニューから使う判定と入口。
* メニューで「船をカスタマイズする」を選んだらすぐ開く (初回だけ紹介を挟む)。
*/
function canOpenShipParts() {
	return shipPartsFeatureOn() && typeof window.isSailingUnlocked === "function" && window.isSailingUnlocked() && typeof openShipPartsUI === "function";
}
window.canOpenShipParts = canOpenShipParts;
function openShipPartsFromMenu() {
	if (!canOpenShipParts()) return;
	if (!shipPartsSeenIntro) {
		offerShipPartsAfterTalk(() => {});
		return;
	}
	openShipPartsUI();
}
window.openShipPartsFromMenu = openShipPartsFromMenu;
function offerShipPartsAfterTalk(fallback) {
	const unlocked = typeof window.isSailingUnlocked === "function" && window.isSailingUnlocked();
	if (!shipPartsFeatureOn() || !unlocked || typeof showDialogue !== "function" || typeof openConfirmDialog !== "function") {
		fallback();
		return;
	}
	let joined = false;
	try {
		if (typeof window.hasDosunCompanion === "function") {
			joined = !!window.hasDosunCompanion();
		}
	} catch (e) {}
	const first = !shipPartsSeenIntro;
	const line = first ? joined ? "……船の整備なら、任せろ。パーツの付け替えも始めた。船体・大砲・帆・船首像に、旗のキャラまで好きに組める" : "……船の整備士、ドスン・ヌカタ。パーツの付け替えも、やってる。旗に集めたキャラを出すこともできる" : "……船の調子は、どうだ。パーツの付け替えを、するか";
	if (first) shipPartsSeenIntro = true;
	// 2026/12/26修正(周DL): 会話の間にセーブが置き換わったら、置き換え前の
	// 案内で置き換え後の冒険へ保存・確認・画面表示を成立させない。
	const epochAtOffer = shipPartsSaveEpoch;
	showDialogue([{
		name: "ドスン・ヌカタ",
		text: line
	}], () => {
		if (shipPartsSaveEpoch !== epochAtOffer) return;
		if (typeof window.saveGame === "function") window.saveGame(false);
		openConfirmDialog({
			message: "船をカスタマイズする？",
			yesLabel: "カスタマイズする",
			noLabel: "やめておく",
			onYes: () => {
				openShipPartsUI();
			},
			onNo: () => {
				fallback();
			}
		});
	});
}
window.SHIP_PART_DEFS = SHIP_PART_DEFS;
window.getShipPartDef = getShipPartDef;
window.ownsShipPart = ownsShipPart;
window.getOwnedShipParts = () => Array.from(shipPartsOwned);
window.grantShipPart = grantShipPart;
window.equipShipPart = equipShipPart;
window.getEquippedShipParts = getEquippedShipParts;
window.getShipPartsSaveState = getShipPartsSaveState;
window.restoreShipPartsSaveState = restoreShipPartsSaveState;
window.getShipSailSpeedMult = getShipSailSpeedMult;
window.getShipHullDamageMult = getShipHullDamageMult;
window.getShipFishRadiusMult = getShipFishRadiusMult;
window.hasShipNightVision = hasShipNightVision;
window.getShipFlagCandidates = getShipFlagCandidates;
window.getShipFlagChar = getShipFlagChar;
window.setShipFlagChar = setShipFlagChar;
window.buyShipFlag = buyShipFlag;
window.getOwnedShipFlags = () => Array.from(shipFlagsOwned);
window.SHIP_FLAG_PRICE = SHIP_FLAG_PRICE;
window.applyShipParts = applyShipParts;
window.refreshShipParts = refreshShipParts;
window.openShipPartsUI = openShipPartsUI;
window.closeShipPartsUI = closeShipPartsUI;
window.SHIP_CUSTOMIZE_SLOTS = SHIP_CUSTOMIZE_SLOTS;
window.getShipPartsPerfRows = getShipPartsPerfRows;
window.shipPartsCommentFor = shipPartsCommentFor;
window.buildShipPreviewBoat = buildShipPreviewBoat;
window.getShipPartsSelectedSlot = () => shipPartsSelectedSlot;
window.offerShipPartsAfterTalk = offerShipPartsAfterTalk;
refreshShipParts();
