const HERO_FORMS = [
	{
		id: "human",
		label: "主人公",
		implemented: true,
		unlockTypeName: null
	},
	{
		id: "slime",
		label: "いちごスライム",
		implemented: true,
		unlockTypeName: "いちごスライム"
	},
	{
		id: "golem",
		label: "干し柿ゴーレム",
		implemented: true,
		unlockTypeName: "干し柿ゴーレム"
	},
	{
		id: "ghost",
		label: "大福おばけ",
		implemented: true,
		unlockTypeName: "大福おばけ"
	}
];
/**
* いちごスライム本人の色 (buildStrawberrySlime と同一)。
* 色ちがいは廃止したので表はこの1色だけ。formColor は常に 0 に寄る。
*/
const HERO_SLIME_COLORS = [{
	name: "いちご",
	body: 0xff3f5f,
	cheek: 0xffb0c0
}];
/** 干し柿ゴーレム本人の色 (buildDriedPersimmonGolem と同一)。cheek は柿霜(白い粉)の色 */
const HERO_GOLEM_COLORS = [{
	name: "かき",
	body: 0xb5651d,
	cheek: 0xf0ead8
}];
/** 大福おばけ本人の色 (buildDaifukuGhost と同一) */
const HERO_GHOST_COLORS = [{
	name: "しろもち",
	body: 0xede0c8,
	cheek: 0xffb0c0
}];
function heroFormDef(form) {
	const id = sanitizeHeroForm(form);
	return HERO_FORMS.find((f) => f.id === id) || HERO_FORMS[0];
}
/** 保存値・不正値を必ず有効な形態に直す(旧セーブ・壊れた値は人間型) */
function sanitizeHeroForm(v) {
	return typeof v === "string" && HERO_FORMS.some((f) => f.id === v) ? v : "human";
}
/** その形態の正規の色の表(モンスター形態は本人の1色だけ。人間はスライムの表を返すが使われない) */
function heroFormColors(form) {
	const id = sanitizeHeroForm(form);
	if (id === "ghost") return HERO_GHOST_COLORS;
	if (id === "golem") return HERO_GOLEM_COLORS;
	return HERO_SLIME_COLORS;
}
/**
* 体の色の保存値を、その形態の色数の範囲内の整数に直す。
* モンスター形態の色表は1色だけなので、どんな値が保存されていても
* 本人の色(0)に寄る = 色ちがいの旧セーブも安全に本人の姿へ戻る。
*/
function sanitizeHeroFormColor(v, form) {
	const colors = heroFormColors(form);
	const n = typeof v === "number" && Number.isFinite(v) ? Math.floor(v) : 0;
	return Math.max(0, Math.min(colors.length - 1, n));
}
/** 指定した種族(進化形を含む)を、パーティかボックスに仲間として持っているか */
function partyHasTypeName(typeName) {
	if (typeof window === "undefined") return false;
	const names = new Set([typeName]);
	const types = window.ENEMY_TYPES;
	if (Array.isArray(types)) {
		types.forEach((t) => {
			if (t && t.name === typeName && t.evolvedName) names.add(t.evolvedName);
		});
	}
	const lists = [];
	if (Array.isArray(window.party)) lists.push(window.party);
	if (Array.isArray(window.box)) lists.push(window.box);
	return lists.some((list) => Array.isArray(list) && list.some((f) => {
		if (!f) return false;
		const n = f.typeRef && f.typeRef.name || f.typeName || "";
		return names.has(n);
	}));
}
/** その形態が解放済みか(元ネタの種族を仲間にしているか) */
function isHeroFormUnlocked(form) {
	const def = heroFormDef(form);
	if (!def.unlockTypeName) return true;
	return partyHasTypeName(def.unlockTypeName);
}
/**
* 形態の解放に気づいたら、1回だけトーストで知らせる(記録は storyFlags)。
* 仲間が増えた直後(flushPendingRecruits)と、島メニューを開いたときに呼ばれる。
*/
function checkHeroFormUnlocks() {
	if (typeof window === "undefined") return;
	const flags = window.storyFlags;
	if (!flags || typeof flags !== "object") return;
	HERO_FORMS.forEach((def) => {
		if (!def.implemented || !def.unlockTypeName) return;
		const flagKey = "seenHeroFormUnlock_" + def.id;
		if (flags[flagKey]) return;
		if (!isHeroFormUnlocked(def.id)) return;
		flags[flagKey] = true;
		if (typeof window.showToast === "function") {
			setTimeout(() => window.showToast(`✨ ${def.label} が解放された！ 島メニューの「みため」から変えられるよ`), 700);
		}
		if (typeof window.saveGame === "function") window.saveGame(false);
	});
}
/**
* 装備画面の「みため」欄に出す、形態ごとの見た目の説明。
* 人間型は従来の getBlockyEquipLookLabel(服・足の絵の名前)に委譲する。
* スライム型は、反映しない/代替になる部位について、効果は付くことを明記する
* (黙って反映しないと「バグで装備が見えない」と思われてしまうため)。
*/
function getHeroFormEquipLookLabel(part, rarity, fighter) {
	if (fighter && fighter.isTrainer) {
		const form = sanitizeHeroForm(fighter.form);
		if (form === "slime") {
			if (part === "服") return "からだの 色と つやが かわるよ";
			if (part === "足") return "スライムは あしがないので 見た目は そのまま（こうかは ちゃんと つくよ）";
			return "";
		}
		// 2026/12/06 追加 (Phase 3): おばけ型は服・足のメッシュを出さない (スライム型と同じ代替表現)。
		// 頭は帽子がそのまま乗るので注記なし。委譲すると Blocky 用の服の名前が返ってしまうため、ここで確定させる。
		if (form === "ghost") {
			if (part === "服") return "からだの 色と つやが かわるよ";
			if (part === "足") return "おばけは あしがないので 見た目は そのまま（こうかは ちゃんと つくよ）";
			return "";
		}
		// 2026/12/06 追加 (Phase 2): ゴーレム型は頭・服のメッシュがそのまま付く (注記なし)。
		// 足だけはブーツではなく足元の金属バンドで表すので、その旨を出す。
		if (form === "golem") {
			if (part === "足") return "足もとに 金属のバンドが つくよ";
			return "";
		}
	}
	if (typeof window !== "undefined" && typeof window.getBlockyEquipLookLabel === "function") {
		return window.getBlockyEquipLookLabel(part, rarity) || "";
	}
	return "";
}
/** スライム型の釣り竿の持ち位置(体の右横) */
const SLIME_HERO_ROD_POS = {
	x: .52,
	y: .42,
	z: .3
};
/** ゴーレム型の釣り竿の持ち位置(右の岩の拳のあたり) */
const GOLEM_HERO_ROD_POS = {
	x: .6,
	y: .58,
	z: .28
};
/** おばけ型の釣り竿の持ち位置(右の小さな腕のあたり。浮遊ぶん少し高め) */
const GHOST_HERO_ROD_POS = {
	x: .55,
	y: .52,
	z: .3
};
/**
* いちごスライム本人の姿の主人公モデル (2026/12/05 追加、2026/12/06 作り直し)
* いちごスライム(buildStrawberrySlime)の造形言語(球体ボディ+つや+種つぶ+
* ヘタ+目・口・ほっぺ)を主人公用に転用したもの。色は本人の色に固定で、
* 色ちがいは無い(2026/12/06 の作り直し)。手足なし。
* 部品契約: head/headGroup は体全体を包むグループ(食事・首かしげ等の演出互換)、
* 目は暗色の球ペア(共通基盤のまばたき・表情が自動で付く条件)、
* equipTintMaterials に体をタグ付けし、服の装備は体の色・つやの変化で表す。
*/
function buildSlimeHeroModel(opts) {
	const colorIndex = sanitizeHeroFormColor(opts?.colorIndex, "slime");
	const colorDef = HERO_SLIME_COLORS[colorIndex];
	const g = new THREE.Group();
	// 足元ソフトシャドウ (buildTrainerModel と同じ作法)
	const shadowMesh = new THREE.Mesh(new THREE.CircleGeometry(.42, 20), new THREE.MeshBasicMaterial({
		color: 1709344,
		transparent: true,
		opacity: .22,
		depthWrite: false
	}));
	shadowMesh.rotation.x = -Math.PI / 2;
	shadowMesh.position.set(0, .015, .02);
	g.add(shadowMesh);
	// 体と顔をまとめるグループ (歩行の上下動はこのグループごと動かす)
	const bodyGroup = new THREE.Group();
	g.add(bodyGroup);
	// 体 (ぷにっとした球体)
	const bodyMat = new THREE.MeshStandardMaterial({
		color: colorDef.body,
		flatShading: false,
		roughness: .38,
		metalness: .02
	});
	const body = new THREE.Mesh(new THREE.SphereGeometry(.62, 24, 18), bodyMat);
	body.scale.set(1, .85, 1);
	body.position.y = .56;
	body.castShadow = true;
	bodyGroup.add(body);
	// つや
	const shine = new THREE.Mesh(new THREE.SphereGeometry(.14, 8, 8), new THREE.MeshBasicMaterial({
		color: 0xffffff,
		transparent: true,
		opacity: .45
	}));
	shine.position.set(-.24, .8, .44);
	bodyGroup.add(shine);
	// 種つぶ (主人公は再生成のたびに見た目が変わらないよう、固定の並びにする)
	const seedMat = new THREE.MeshBasicMaterial({ color: 0xffe9a8 });
	const seedSpots = [
		[.4, .5],
		[1.5, .35],
		[2.6, .55],
		[3.7, .3],
		[4.8, .5],
		[5.9, .4],
		[.9, .95],
		[2.1, .9],
		[3.3, 1],
		[4.4, .85],
		[5.5, 1.05],
		[1.8, 1.25]
	];
	seedSpots.forEach(([theta, phi]) => {
		const seed = new THREE.Mesh(new THREE.SphereGeometry(.03, 5, 5), seedMat);
		seed.position.set(Math.sin(phi) * Math.cos(theta) * .615, .56 + Math.cos(phi) * .52, Math.sin(phi) * Math.sin(theta) * .615);
		seed.userData.isFoodHeroAccessory = true;
		bodyGroup.add(seed);
	});
	// ヘタ (葉っぱ5枚+茎)。帽子のアンカー算出からは除外し、帽子は体のてっぺんに乗せる
	const leafMat = new THREE.MeshStandardMaterial({
		color: 4889674,
		flatShading: false,
		roughness: .6
	});
	for (let i = 0; i < 5; i++) {
		const angle = i / 5 * Math.PI * 2;
		const leaf = new THREE.Mesh(new THREE.ConeGeometry(.1, .24, 4), leafMat);
		leaf.position.set(Math.cos(angle) * .14, 1.1, Math.sin(angle) * .14);
		leaf.rotation.x = .5 * Math.cos(angle + Math.PI / 2);
		leaf.rotation.z = .5 * Math.sin(angle + Math.PI / 2);
		leaf.castShadow = true;
		leaf.userData.isFoodHeroAccessory = true;
		bodyGroup.add(leaf);
	}
	const stem = new THREE.Mesh(new THREE.CylinderGeometry(.03, .04, .12, 6), leafMat);
	stem.position.y = 1.14;
	stem.userData.isFoodHeroAccessory = true;
	bodyGroup.add(stem);
	// 目 (暗色の球ペア: 共通基盤がまばたき・表情の対象として自動検出する)
	const eyeMat = new THREE.MeshBasicMaterial({ color: 2763306 });
	const hlMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
	[-.2, .2].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.062, 10, 10), eyeMat);
		eye.position.set(ex, .62, .55);
		bodyGroup.add(eye);
		const hl = new THREE.Mesh(new THREE.SphereGeometry(.02, 6, 6), hlMat);
		hl.position.set(ex + .02, .65, .6);
		bodyGroup.add(hl);
	});
	// 口
	const mouth = new THREE.Mesh(new THREE.TorusGeometry(.05, .013, 6, 10, Math.PI), new THREE.MeshBasicMaterial({ color: 0x9c1a30 }));
	mouth.position.set(0, .47, .61);
	mouth.rotation.x = Math.PI;
	bodyGroup.add(mouth);
	// ほっぺ
	const blush = new THREE.MeshBasicMaterial({
		color: colorDef.cheek,
		transparent: true,
		opacity: .55
	});
	[-.37, .37].forEach((ex) => {
		const cheek = new THREE.Mesh(new THREE.CircleGeometry(.075, 12), blush);
		cheek.position.set(ex, .52, .49);
		cheek.rotation.y = ex < 0 ? -.65 : .65;
		bodyGroup.add(cheek);
	});
	// 部品契約 (呼び出し側はこの userData で分岐・ガードしている)
	g.userData.head = body;
	g.userData.headGroup = bodyGroup;
	g.userData.heroForm = "slime";
	g.userData.heroFormColorIndex = colorIndex;
	g.userData.slimeBody = body;
	g.userData.slimeBodyGroup = bodyGroup;
	g.userData.shadow = shadowMesh;
	g.userData.walkPhase = 0;
	g.userData.equipScarfFrac = .6;
	g.userData.equipTintMaterials = { main: bodyMat };
	return g;
}
/**
* 干し柿ゴーレム本人の姿の主人公モデル (2026/12/06 追加: Phase 2、同日作り直し)
* 干し柿ゴーレム(buildDriedPersimmonGolem)の造形(低ポリ岩ボディ+柿霜+へた+
* 吊るし紐)を主人公用に転用し、太い岩の腕2本(armL/armR)を持たせた。
* 腕があるので、宝箱開け・釣り竿・戦闘の腕モーションなど armR/armL 前提の
* 既存演出がそのまま生きる。脚はなし(歩行は専用の重い上下動で表す)。
* 色は本人の色に固定で、色ちがいは無い。柿霜の粒は固定配置。
* 部品契約: head/headGroup は体と顔をまとめるグループ、目は暗色の球ペア、
* equipTintMaterials に体(main)と腕(alt)をタグ付けする。
*/
function buildGolemHeroModel(opts) {
	const colorIndex = sanitizeHeroFormColor(opts?.colorIndex, "golem");
	const colorDef = HERO_GOLEM_COLORS[colorIndex];
	const g = new THREE.Group();
	// 足元ソフトシャドウ (buildSlimeHeroModel と同じ作法)
	const shadowMesh = new THREE.Mesh(new THREE.CircleGeometry(.52, 20), new THREE.MeshBasicMaterial({
		color: 1709344,
		transparent: true,
		opacity: .22,
		depthWrite: false
	}));
	shadowMesh.rotation.x = -Math.PI / 2;
	shadowMesh.position.set(0, .015, .02);
	g.add(shadowMesh);
	// 体・顔・腕をまとめるグループ (歩行の上下動はこのグループごと動かす)
	const bodyGroup = new THREE.Group();
	g.add(bodyGroup);
	// 体 (ゴツゴツした低ポリの岩。干し柿ゴーレムの二十面体を主人公サイズに)
	const bodyMat = new THREE.MeshStandardMaterial({
		color: colorDef.body,
		flatShading: true,
		roughness: .95,
		metalness: .02
	});
	const body = new THREE.Mesh(new THREE.IcosahedronGeometry(.5, 0), bodyMat);
	body.scale.set(1, 1.35, 1);
	body.position.y = .72;
	body.rotation.y = .4;
	body.castShadow = true;
	bodyGroup.add(body);
	// 柿霜 (白い粉の結晶)。主人公は再生成のたびに見た目が変わらないよう固定の並びにする
	const frostMat = new THREE.MeshStandardMaterial({
		color: colorDef.cheek,
		flatShading: true,
		roughness: .9
	});
	const frostSpots = [
		[.3, .55],
		[1.2, .8],
		[2.2, .5],
		[3.1, .9],
		[4, .6],
		[5.1, .85],
		[5.9, .45],
		[.8, 1.15],
		[1.9, 1.25],
		[2.8, 1.1],
		[3.9, 1.2],
		[4.7, 1.05],
		[5.6, 1.3],
		[.1, 1.35]
	];
	frostSpots.forEach(([theta, phi]) => {
		const dot = new THREE.Mesh(new THREE.SphereGeometry(.032, 5, 5), frostMat);
		dot.position.set(Math.sin(phi) * Math.cos(theta) * .5 * 1.03, .72 + Math.cos(phi) * .675 * 1.03, Math.sin(phi) * Math.sin(theta) * .5 * 1.03);
		dot.userData.isFoodHeroAccessory = true;
		bodyGroup.add(dot);
	});
	// へたの茎・4枚葉・吊るし紐 (干し柿のしるし)。帽子のアンカー算出からは除外し、
	// 帽子は岩のてっぺんに乗せる
	const stemMat = new THREE.MeshStandardMaterial({
		color: 5913120,
		flatShading: true,
		roughness: .9
	});
	const stem = new THREE.Mesh(new THREE.CylinderGeometry(.04, .055, .24, 6), stemMat);
	stem.position.y = 1.47;
	stem.castShadow = true;
	stem.userData.isFoodHeroAccessory = true;
	bodyGroup.add(stem);
	const calyxMat = new THREE.MeshStandardMaterial({
		color: 6965800,
		flatShading: true,
		roughness: .9
	});
	for (let i = 0; i < 4; i++) {
		const leaf = new THREE.Mesh(new THREE.ConeGeometry(.15, .05, 4), calyxMat);
		const angle = i / 4 * Math.PI * 2 + Math.PI / 4;
		leaf.position.set(Math.cos(angle) * .16, 1.38, Math.sin(angle) * .16);
		leaf.rotation.x = Math.PI / 2;
		leaf.rotation.z = angle;
		leaf.userData.isFoodHeroAccessory = true;
		bodyGroup.add(leaf);
	}
	const stringMat = new THREE.MeshStandardMaterial({
		color: 0xe8d8b0,
		roughness: .9
	});
	const stringLoop = new THREE.Mesh(new THREE.TorusGeometry(.065, .015, 6, 10), stringMat);
	stringLoop.position.y = 1.64;
	stringLoop.rotation.x = Math.PI / 2;
	stringLoop.userData.isFoodHeroAccessory = true;
	bodyGroup.add(stringLoop);
	// 目 (暗色の球ペア: 共通基盤がまばたき・表情の対象として自動検出する)
	const eyeMat = new THREE.MeshBasicMaterial({ color: 2759184 });
	[-.16, .16].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.055, 8, 8), eyeMat);
		eye.position.set(ex, .9, .44);
		bodyGroup.add(eye);
	});
	// 口 (素朴な小さな笑口)
	const mouth = new THREE.Mesh(new THREE.TorusGeometry(.05, .013, 6, 10, Math.PI), new THREE.MeshBasicMaterial({ color: 4860434 }));
	mouth.position.set(0, .74, .45);
	mouth.rotation.x = Math.PI;
	bodyGroup.add(mouth);
	// 太い岩の腕 (肩を支点にするグループ。戦闘・宝箱などの手続きモーションが回す)
	const armMat = new THREE.MeshStandardMaterial({
		color: colorDef.body,
		flatShading: true,
		roughness: 1,
		metalness: .02
	});
	const makeArm = (side) => {
		const arm = new THREE.Group();
		arm.position.set(side * .5, 1.05, 0);
		const upper = new THREE.Mesh(new THREE.IcosahedronGeometry(.17, 0), armMat);
		upper.scale.set(1, 1.35, 1);
		upper.position.set(side * .05, -.2, 0);
		upper.castShadow = true;
		arm.add(upper);
		const fist = new THREE.Mesh(new THREE.IcosahedronGeometry(.2, 0), armMat);
		fist.position.set(side * .07, -.52, .02);
		fist.castShadow = true;
		arm.add(fist);
		arm.rotation.z = side * .1;
		bodyGroup.add(arm);
		return arm;
	};
	const armL = makeArm(-1);
	const armR = makeArm(1);
	// 部品契約 (呼び出し側はこの userData で分岐・ガードしている)
	g.userData.head = body;
	g.userData.headGroup = bodyGroup;
	g.userData.armL = armL;
	g.userData.armR = armR;
	g.userData.heroForm = "golem";
	g.userData.heroFormColorIndex = colorIndex;
	g.userData.golemBody = body;
	g.userData.golemBodyGroup = bodyGroup;
	g.userData.shadow = shadowMesh;
	g.userData.walkPhase = 0;
	g.userData.equipScarfFrac = .74;
	g.userData.equipTintMaterials = {
		main: bodyMat,
		alt: armMat
	};
	return g;
}
/** おばけ型の浮遊の高さ(足元の基準)。歩行分岐はこの高さを中心にふわりと上下する */
const GHOST_HERO_FLOAT_BASE = .14;
/**
* 大福おばけ本人の姿の主人公モデル (2026/12/06 追加: Phase 3、同日作り直し)
* 大福おばけ(buildDaifukuGhost)の造形(もち球体+つまみ+桜の葉+きなこ粉+
* ほっぺ+内蔵の腕)を主人公用に転用したもの。色は本人の色に固定で、
* 色ちがいは無い。
* 脚なし・浮遊系。腕は元モデルと同じく userData.armL/armR に登録する
* (ensureModelArmNodes が重ねて付けないための決まり)。
* きなこ粉は再生成で見た目が変わらないよう固定配置にする。
* 部品契約: head/headGroup は体を包むグループ、目は暗色の球ペア、
* equipTintMaterials に体をタグ付けし、服の装備は体の色・つやの変化で表す。
*/
function buildGhostHeroModel(opts) {
	const colorIndex = sanitizeHeroFormColor(opts?.colorIndex, "ghost");
	const colorDef = HERO_GHOST_COLORS[colorIndex];
	const g = new THREE.Group();
	// 足元ソフトシャドウ (浮いていても影は地面に残す)
	const shadowMesh = new THREE.Mesh(new THREE.CircleGeometry(.44, 20), new THREE.MeshBasicMaterial({
		color: 1709344,
		transparent: true,
		opacity: .2,
		depthWrite: false
	}));
	shadowMesh.rotation.x = -Math.PI / 2;
	shadowMesh.position.set(0, .015, .02);
	g.add(shadowMesh);
	// 体と顔をまとめるグループ (浮遊の上下動はこのグループごと動かす)
	const bodyGroup = new THREE.Group();
	bodyGroup.position.y = GHOST_HERO_FLOAT_BASE;
	g.add(bodyGroup);
	// 体 (もちの球体。大福おばけと同じく視認性のための縁取りつき)
	const bodyMat = new THREE.MeshStandardMaterial({
		color: colorDef.body,
		flatShading: true,
		roughness: .9
	});
	const body = new THREE.Mesh(new THREE.SphereGeometry(.58, 14, 10), bodyMat);
	body.scale.set(1.05, .95, 1.05);
	body.position.y = .55;
	body.castShadow = true;
	bodyGroup.add(body);
	if (typeof addOutline === "function") bodyGroup.add(addOutline(body));
	// てっぺんのつまみ (大福らしいひねり)。帽子のアンカー算出からは除外する
	const knot = new THREE.Mesh(new THREE.ConeGeometry(.09, .16, 6), bodyMat);
	knot.position.set(0, 1.05, 0);
	knot.userData.isFoodHeroAccessory = true;
	bodyGroup.add(knot);
	// きなこ粉 (固定の並びにする)
	const kinakoMat = new THREE.MeshStandardMaterial({
		color: 0xe0c078,
		flatShading: true
	});
	const kinakoSpots = [
		[-.5, .5],
		[.4, .7],
		[-.2, .95],
		[.7, .45],
		[-.8, .8],
		[.1, .6],
		[.9, 1],
		[-.6, 1.1],
		[.3, 1.15],
		[-.1, .4]
	];
	kinakoSpots.forEach(([theta, phi]) => {
		const sx = Math.sin(phi) * Math.sin(theta);
		const sy = Math.cos(phi);
		const sz = Math.sin(phi) * Math.cos(theta);
		const dot = new THREE.Mesh(new THREE.SphereGeometry(.028, 5, 5), kinakoMat);
		dot.position.set(sx * .609, .55 + sy * .551, sz * .609);
		dot.userData.isFoodHeroAccessory = true;
		bodyGroup.add(dot);
	});
	// 目 (暗色の球ペア: 共通基盤がまばたき・表情の対象として自動検出する)
	const eyeMat = new THREE.MeshBasicMaterial({ color: 2763306 });
	[-.15, .15].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 8), eyeMat);
		eye.position.set(ex, .58, .6);
		bodyGroup.add(eye);
	});
	// 口
	const mouth = new THREE.Mesh(new THREE.TorusGeometry(.06, .016, 6, 10, Math.PI), new THREE.MeshStandardMaterial({ color: 0xc8a878 }));
	mouth.position.set(0, .44, .6);
	mouth.rotation.z = Math.PI;
	bodyGroup.add(mouth);
	// 桜の葉 (大福のしるし)。帽子のアンカー算出からは除外する
	const leafMat = new THREE.MeshStandardMaterial({
		color: 4885050,
		flatShading: true,
		roughness: .7
	});
	const leaf = new THREE.Mesh(new THREE.ConeGeometry(.13, .3, 4), leafMat);
	leaf.scale.set(1, 1, .35);
	leaf.position.set(.17, 1.08, .03);
	leaf.rotation.z = -.55;
	leaf.rotation.x = .15;
	leaf.castShadow = true;
	leaf.userData.isFoodHeroAccessory = true;
	bodyGroup.add(leaf);
	// ほっぺ (色表の cheek を使う)
	const cheekMat = new THREE.MeshBasicMaterial({
		color: colorDef.cheek,
		transparent: true,
		opacity: .6
	});
	[-.3, .3].forEach((cx, idx) => {
		const cheek = new THREE.Mesh(new THREE.CircleGeometry(.055, 10), cheekMat);
		cheek.position.set(cx, .5, .54);
		cheek.rotation.y = idx === 0 ? -.55 : .55;
		bodyGroup.add(cheek);
	});
	// もちのしわ (下の方に1本)
	const fold = new THREE.Mesh(new THREE.TorusGeometry(.56, .018, 6, 20), new THREE.MeshStandardMaterial({
		color: 0xd8c8a8,
		flatShading: true,
		transparent: true,
		opacity: .55
	}));
	fold.rotation.x = Math.PI / 2;
	fold.position.y = .32;
	bodyGroup.add(fold);
	// ゆらゆら揺れる小さな腕 (元モデルと同じ形。userData に登録する)
	const builtInArms = [];
	[-1, 1].forEach((side) => {
		const arm = new THREE.Mesh(new THREE.SphereGeometry(.12, 8, 8), bodyMat);
		arm.scale.set(1, 1.2, .75);
		arm.position.set(side * .55, .42, .05);
		arm.rotation.z = side * -.5;
		arm.castShadow = true;
		bodyGroup.add(arm);
		builtInArms.push(arm);
	});
	// 部品契約 (呼び出し側はこの userData で分岐・ガードしている)
	g.userData.head = body;
	g.userData.headGroup = bodyGroup;
	g.userData.armL = builtInArms[0];
	g.userData.armR = builtInArms[1];
	g.userData.heroForm = "ghost";
	g.userData.heroFormColorIndex = colorIndex;
	g.userData.ghostBody = body;
	g.userData.ghostBodyGroup = bodyGroup;
	g.userData.ghostFloatBase = GHOST_HERO_FLOAT_BASE;
	g.userData.shadow = shadowMesh;
	g.userData.walkPhase = 0;
	g.userData.equipScarfFrac = .6;
	g.userData.equipTintMaterials = { main: bodyMat };
	return g;
}
/**
* 主人公モデルの生成入口 (2026/12/05 追加: 形態分岐をここ1本に集約する)
* 人間型と未実装の形態は、従来どおり「3Dモデル(Blocky) → 手続き人間」の順。
* 既存の人間型の見た目は従来と完全に同じ引数で生成する。
*/
function buildHeroModel(fighter) {
	const form = sanitizeHeroForm(fighter && fighter.form);
	if (heroFormDef(form).implemented) {
		const colorIndex = sanitizeHeroFormColor(fighter && fighter.formColor, form);
		if (form === "slime") {
			const slime = buildSlimeHeroModel({ colorIndex });
			if (slime) return slime;
		} else if (form === "golem") {
			const golem = buildGolemHeroModel({ colorIndex });
			if (golem) return golem;
		} else if (form === "ghost") {
			const ghost = buildGhostHeroModel({ colorIndex });
			if (ghost) return ghost;
		}
	}
	const blocky = typeof window !== "undefined" && typeof window.buildBlockyHeroModel === "function" ? window.buildBlockyHeroModel({ fighter }) : null;
	return blocky ?? buildTrainerModel({
		clothed: !!(fighter && fighter.equips && fighter.equips["服"]),
		hatless: !!(fighter && fighter.equips && fighter.equips["頭"]),
		bootless: !!(fighter && fighter.equips && fighter.equips["足"]),
		appearance: fighter?.appearance,
		gender: fighter?.gender
	});
}
if (typeof window !== "undefined") {
	window.buildHeroModel = buildHeroModel;
	window.buildSlimeHeroModel = buildSlimeHeroModel;
	window.buildGolemHeroModel = buildGolemHeroModel;
	window.buildGhostHeroModel = buildGhostHeroModel;
	window.sanitizeHeroForm = sanitizeHeroForm;
	window.sanitizeHeroFormColor = sanitizeHeroFormColor;
	window.heroFormDef = heroFormDef;
	window.heroFormColors = heroFormColors;
	window.HERO_FORMS = HERO_FORMS;
	window.HERO_SLIME_COLORS = HERO_SLIME_COLORS;
	window.HERO_GOLEM_COLORS = HERO_GOLEM_COLORS;
	window.HERO_GHOST_COLORS = HERO_GHOST_COLORS;
	window.isHeroFormUnlocked = isHeroFormUnlocked;
	window.checkHeroFormUnlocks = checkHeroFormUnlocks;
	window.getHeroFormEquipLookLabel = getHeroFormEquipLookLabel;
	window.SLIME_HERO_ROD_POS = SLIME_HERO_ROD_POS;
	window.GOLEM_HERO_ROD_POS = GOLEM_HERO_ROD_POS;
	window.GHOST_HERO_ROD_POS = GHOST_HERO_ROD_POS;
}
/* ---------------------------------------------------------
トレーナー (プレイヤー・島プレイヤー共用)
--------------------------------------------------------- */
/**
* 主人公(トレーナー)モデル。
* (2026/07/28 修正: 「もっとかわいく」との要望を受けて、頭でっかちの
*  ちび体型+大きなキラキラ目+ほっぺの赤みに全面リデザイン。
*  帽子・ジャケット・リュックの色は変えず、シルエットの見分けは維持した)
*/
/**
* 既存のグループ(player本体などpositionを保ちたいオブジェクト)の中身を、
* 新しく組み立てたトレーナーモデルの見た目に丸ごと差し替える。
* (2026/08/06 追加: 服の装備/解除でフィールド上の裸⇔着用を即時反映するため)
* @param {THREE.Group} targetGroup 位置・回転・スケールを保ったまま中身だけ入れ替えたいグループ
* @param {object} fighter TRAINERフィギュア(equipsを参照する)
*/
function rebuildTrainerVisual(targetGroup, fighter) {
	// 2026/10/08 修正: 作り直す前に、元のモデルに適用されていた仕上げ(輪郭・アクセント光)の設定を控えておく。
	// 以前は作り直しで enhanceCharacterModel を呼んでいなかったため、服を着替えるたびに
	// 主人公だけ輪郭が消えて平らな見た目になっていた(最初の組み立ては「仕上げ → 装備」の順)。
	const polishOptions = targetGroup.userData && targetGroup.userData.polishOptions;
	// 2026/10/30 修正(本命の修正): モデル再構築で大きさが1倍に戻ってしまわないよう、基準の大きさと演出状態を引き継ぐ
	let savedBaseScale = targetGroup.userData?.baseScale ?? targetGroup.userData?.characterPresentation?.baseScale?.x ?? targetGroup.scale.x;
	// 基準スケールが未設定または1倍の場合は、シーンごとの定数から特定を試みる
	if ((!savedBaseScale || savedBaseScale === 1) && typeof window !== "undefined") {
		if (typeof window.player !== "undefined" && targetGroup === window.player) {
			savedBaseScale = window.PLAYER_FIELD_SCALE ?? .55;
		} else if (typeof window.islandPlayer !== "undefined" && targetGroup === window.islandPlayer) {
			savedBaseScale = window.PLAYER_ISLAND_SCALE ?? .62;
		}
	}
	const prevPresentation = targetGroup.userData && targetGroup.userData.characterPresentation;
	// 釣り竿は主人公グループの外部機能が参照する専用子オブジェクトなので、
	// 主人公モデルの再構築(装備変更・ロード時など)でも親子関係とマテリアルを維持する。
	const preservedChildren = targetGroup.children.filter((child) => child.userData && child.userData.isFishingRod === true);
	[...targetGroup.children].forEach((child) => {
		if (preservedChildren.includes(child)) return;
		targetGroup.remove(child);
		child.traverse((o) => {
			if (o.geometry) o.geometry.dispose();
			if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
		});
	});
	// 2026/11/12 追加: 3Dモデル(models-blocky-hero.ts)が使えるときは、主人公をそれで作り直す。無ければ従来のモデル
	// 2026/12/05 変更: 生成は buildHeroModel(形態の生成入口)に一本化した。
	// スライム型などの新形態もここを通る。人間型の生成結果は従来と変わらない。
	const fresh = buildHeroModel(fighter);
	const blockyFresh = fresh && fresh.userData && fresh.userData.isBlockyHero ? fresh : null;
	// 2026/11/18 修正: fresh は等倍(1.0)の状態で enhance と attachEquipmentVisuals を行う。
	// ここで fresh.scale を savedBaseScale に変えてしまうと、attachEquipmentVisuals 内部で頭の位置(findEquipHeadAnchor)や
	// 帽子の大きさが二重に縮小され、targetGroup(既に savedBaseScale)に移された時に体内に埋もれてしまうバグを防止。
	if (polishOptions && typeof enhanceCharacterModel === "function") enhanceCharacterModel(fresh, polishOptions);
	if (typeof attachEquipmentVisuals === "function" && fighter) attachEquipmentVisuals(fresh, fighter);
	while (fresh.children.length) {
		targetGroup.add(fresh.children[0]);
	}
	const mergedUserData = Object.assign({}, targetGroup.userData, fresh.userData);
	// 作り直す前の種類のモデルにしか無い項目(消えた部品を指したままになる)を落とす。
	// 2026/12/05 変更: 形態が増えたため、落とす候補は全形態のキーの和集合にした
	// (fresh 側に在るキーは残るので、人間型同士の作り直しでは従来と同じ結果になる)。
	// 部品キー(head/arm/leg)も、スライム型のように部品が無い形態へ切り替えたときに
	// 古い参照が残らないよう候補に含める。
	const staleKeys = [
		"blinkEyes",
		"openEyes",
		"headGroup",
		"head",
		"armL",
		"armR",
		"legL",
		"legR",
		"mouth",
		"setBlink",
		"shadow",
		"walkPhase",
		"blockyMixer",
		"blockyActions",
		"blockyCurrent",
		"blockyLastMs",
		"isBlockyHero",
		"cineUseHeadNode",
		"equipScarfFrac",
		"torso",
		"blockyParts",
		"blockySkin",
		"heroForm",
		"heroFormColorIndex",
		"slimeBody",
		"slimeBodyGroup",
		"golemBody",
		"golemBodyGroup",
		"ghostBody",
		"ghostBodyGroup",
		"ghostFloatBase"
	];
	staleKeys.forEach((k) => {
		if (!(k in fresh.userData)) delete mergedUserData[k];
	});
	targetGroup.userData = mergedUserData;
	// 釣り竿(外部機能が参照する専用の子)は、モデルごとに右手の位置が違うので、つなぎ直す
	const rodChild = targetGroup.children.find((c) => c.userData && c.userData.isFishingRod);
	if (rodChild) {
		if (!rodChild.userData.defaultRodPos) rodChild.userData.defaultRodPos = rodChild.position.clone();
		if (blockyFresh && window.BLOCKY_HERO_ROD_POS) rodChild.position.set(window.BLOCKY_HERO_ROD_POS.x, window.BLOCKY_HERO_ROD_POS.y, window.BLOCKY_HERO_ROD_POS.z);
		else if (fresh && fresh.userData && fresh.userData.heroForm === "slime") rodChild.position.set(SLIME_HERO_ROD_POS.x, SLIME_HERO_ROD_POS.y, SLIME_HERO_ROD_POS.z);
		else if (fresh && fresh.userData && fresh.userData.heroForm === "golem") rodChild.position.set(GOLEM_HERO_ROD_POS.x, GOLEM_HERO_ROD_POS.y, GOLEM_HERO_ROD_POS.z);
		else if (fresh && fresh.userData && fresh.userData.heroForm === "ghost") rodChild.position.set(GHOST_HERO_ROD_POS.x, GHOST_HERO_ROD_POS.y, GHOST_HERO_ROD_POS.z);
		else rodChild.position.copy(rodChild.userData.defaultRodPos);
	}
	// 見た目(絵)の差し替えは、部品を移す前の fresh に対して始まっているため、部品を受け取った targetGroup にもう一度かける
	if (blockyFresh && typeof window.applyBlockyParts === "function") window.applyBlockyParts(targetGroup, fresh.userData.blockyParts || {});
	if (savedBaseScale && Number.isFinite(savedBaseScale) && savedBaseScale > 0) {
		targetGroup.userData.baseScale = savedBaseScale;
		if (targetGroup.userData.characterPresentation) {
			if (!targetGroup.userData.characterPresentation.baseScale) {
				targetGroup.userData.characterPresentation.baseScale = new THREE.Vector3();
			}
			targetGroup.userData.characterPresentation.baseScale.set(savedBaseScale, savedBaseScale, savedBaseScale);
			if (prevPresentation && typeof prevPresentation.phase === "number") {
				targetGroup.userData.characterPresentation.phase = prevPresentation.phase;
			}
		}
		targetGroup.scale.set(savedBaseScale, savedBaseScale, savedBaseScale);
	}
	if (polishOptions) {
		targetGroup.userData.polishOptions = polishOptions;
	}
}
/* ---------------------------------------------------------
トレーナーNPCの服・帽子の色バリエーション (2026/12/03 追加 df: 迷宮のトレーナー)
blue が従来の主人公の見た目(青ジャケット＋赤キャップ)。指定なしなら従来通り。
--------------------------------------------------------- */
const TRAINER_PALETTES = {
	blue: {
		jacket: 3108816,
		jacketAlt: 1986460,
		cap: 0xd03030,
		capBrim: 0x9c1f1f
	},
	red: {
		jacket: 0xd03030,
		jacketAlt: 0x9c1f1f,
		cap: 3108816,
		capBrim: 1986460
	},
	green: {
		jacket: 3050327,
		jacketAlt: 1993537,
		cap: 0xffcd3c,
		capBrim: 0xe0a83a
	},
	purple: {
		jacket: 8146862,
		jacketAlt: 5911941,
		cap: 0xffcd3c,
		capBrim: 0xe0a83a
	}
};
// ブラウザ以外(window が無い環境)から読み込んでも落ちないようガードする。
// このファイルは test_appearance_chooser.js が vm で直接評価する。
if (typeof window !== "undefined") window.TRAINER_PALETTES = TRAINER_PALETTES;
/**
* @param {{ clothed?: boolean, hatless?: boolean, bootless?: boolean, appearance?: 'short'|'cap'|'ribbon', gender?: 'boy'|'girl', palette?: { jacket: number, jacketAlt: number, cap: number, capBrim: number } }} [opts] 主人公の初期外見
*        gender='girl' で、ボブヘア・長めのもみあげ・スカート・まつげ強めの女の子の見た目になる
*        (2026/10/19 追加。省略時は従来どおりの男の子=NPCなどの呼び出し元の見た目は変わらない)
*        (2026/08/06 追加: プレイヤーは服スロットが空のときは裸で表示する)
*        hatless=true で、本体標準の帽子を省略する(2026/09/03 追加: 頭スロットに
*        装備品がある場合、attachEquipmentVisualsが被せる帽子と二重に見えるバグの対策)
*        bootless=true で、本体標準の靴を省略する(2026/09/03 追加: 足スロットの
*        装備品と同様に二重表示になるバグの対策)
*        palette で服・帽子の色を変える(2026/12/03 追加 df: 迷宮のトレーナーの見分け用。省略時は従来の青＋赤)
*/
function buildTrainerModel(opts) {
	const clothed = !opts || opts.clothed !== false;
	// Keep the historic cap look for generic/NPC callers. The protagonist
	// explicitly passes TRAINER.appearance, so only the protagonist's new-game
	// choice changes the default visual.
	const appearance = opts?.appearance || "cap";
	const girl = opts?.gender === "girl";
	const pal = opts?.palette || null;
	const g = new THREE.Group();
	// 主人公専用のプレミアム・マテリアル (滑らかシェーディング + 上品な質感)
	const skin = new THREE.MeshStandardMaterial({
		color: 0xffd9b0,
		flatShading: false,
		roughness: .65,
		metalness: .02
	});
	const jacket = clothed ? new THREE.MeshStandardMaterial({
		color: pal ? pal.jacket : 3108816,
		flatShading: false,
		roughness: .6,
		metalness: .02
	}) : skin;
	const jacketAlt = clothed ? new THREE.MeshStandardMaterial({
		color: pal ? pal.jacketAlt : 1986460,
		flatShading: false,
		roughness: .65
	}) : skin;
	const cuffMat = clothed ? new THREE.MeshStandardMaterial({
		color: 0xfff6e0,
		flatShading: false,
		roughness: .6
	}) : skin;
	const pants = new THREE.MeshStandardMaterial({
		color: 3816010,
		flatShading: false,
		roughness: .75
	});
	const shoeMat = new THREE.MeshStandardMaterial({
		color: 0xe8622c,
		flatShading: false,
		roughness: .55
	});
	const soleMat = new THREE.MeshStandardMaterial({
		color: 2236962,
		flatShading: false,
		roughness: .9
	});
	const capMat = new THREE.MeshStandardMaterial({
		color: pal ? pal.cap : 0xd03030,
		flatShading: false,
		roughness: .55
	});
	const capBrimMat = new THREE.MeshStandardMaterial({
		color: pal ? pal.capBrim : 0x9c1f1f,
		flatShading: false,
		roughness: .6
	});
	const hairColors = {
		short: 5913126,
		cap: 5913126,
		ribbon: 3876682
	};
	const hairMat = new THREE.MeshStandardMaterial({
		color: hairColors[appearance],
		flatShading: false,
		roughness: .65
	});
	const beltMat = new THREE.MeshStandardMaterial({
		color: 2763306,
		flatShading: false,
		roughness: .7
	});
	const buckleMat = new THREE.MeshStandardMaterial({
		color: 0xe0b23a,
		flatShading: false,
		metalness: .4,
		roughness: .35
	});
	const blush = new THREE.MeshBasicMaterial({
		color: 0xff9ab0,
		transparent: true,
		opacity: .8
	});
	const shadowMat = new THREE.MeshBasicMaterial({
		color: 1709344,
		transparent: true,
		opacity: .22,
		depthWrite: false
	});
	// 1. 足元ソフトシャドウ
	const shadowMesh = new THREE.Mesh(new THREE.CircleGeometry(.35, 20), shadowMat);
	shadowMesh.rotation.x = -Math.PI / 2;
	shadowMesh.position.set(0, .015, .02);
	g.add(shadowMesh);
	// 2. 短い脚 (ちび体型)
	const legL = new THREE.Mesh(new THREE.CylinderGeometry(.12, .11, .3, 14), pants);
	legL.position.set(-.15, .2, 0);
	legL.castShadow = true;
	g.add(legL);
	const legR = new THREE.Mesh(new THREE.CylinderGeometry(.12, .11, .3, 14), pants);
	legR.position.set(.15, .2, 0);
	legR.castShadow = true;
	g.add(legR);
	// 靴 (標準スニーカー)
	if (!opts?.bootless) {
		[legL, legR].forEach((leg) => {
			const shoe = new THREE.Mesh(new THREE.BoxGeometry(.16, .13, .22), shoeMat);
			shoe.position.set(0, -.18, .04);
			shoe.castShadow = true;
			leg.add(shoe);
			const sole = new THREE.Mesh(new THREE.BoxGeometry(.165, .035, .23), soleMat);
			sole.position.set(0, -.24, .04);
			leg.add(sole);
		});
	}
	// 3. 胴体
	const torso = new THREE.Mesh(new THREE.CylinderGeometry(.36, .42, .5, 16), clothed ? jacket : skin);
	torso.position.y = .62;
	torso.castShadow = true;
	g.add(torso);
	if (clothed) {
		// 肩まわりの切り替え(濃色ヨーク)
		const yoke = new THREE.Mesh(new THREE.CylinderGeometry(.375, .365, .08, 16), jacketAlt);
		yoke.position.y = .84;
		yoke.castShadow = true;
		g.add(yoke);
		// 裾の切り替え(濃色バンド)
		const hem = new THREE.Mesh(new THREE.CylinderGeometry(.425, .44, .09, 16), jacketAlt);
		hem.position.y = .4;
		hem.castShadow = true;
		g.add(hem);
		// ジッパー
		const zipper = new THREE.Mesh(new THREE.BoxGeometry(.025, .42, .02), jacketAlt);
		zipper.position.set(0, .62, .395);
		g.add(zipper);
		// 襟
		const collar = new THREE.Mesh(new THREE.TorusGeometry(.23, .032, 8, 20), cuffMat);
		collar.position.set(0, .87, 0);
		collar.rotation.x = Math.PI / 2;
		g.add(collar);
	}
	// ベルト
	const belt = new THREE.Mesh(new THREE.CylinderGeometry(.43, .43, .05, 16), beltMat);
	belt.position.y = .37;
	g.add(belt);
	if (clothed) {
		const buckle = new THREE.Mesh(new THREE.BoxGeometry(.07, .05, .03), buckleMat);
		buckle.position.set(0, .37, .43);
		g.add(buckle);
	}
	// 女の子: ズボンの上にスカートをかぶせる(脚はスカートの下から見える)。裾に白い縁取りを付ける
	if (girl) {
		const skirtMat = new THREE.MeshStandardMaterial({
			color: 3422571,
			flatShading: false,
			roughness: .7
		});
		const skirt = new THREE.Mesh(new THREE.CylinderGeometry(.43, .6, .24, 24), skirtMat);
		skirt.position.y = .27;
		skirt.castShadow = true;
		g.add(skirt);
		const hemMat = new THREE.MeshStandardMaterial({
			color: 0xfff6e0,
			flatShading: false,
			roughness: .6
		});
		const skirtHem = new THREE.Mesh(new THREE.TorusGeometry(.595, .02, 6, 28), hemMat);
		skirtHem.position.y = .155;
		skirtHem.rotation.x = Math.PI / 2;
		g.add(skirtHem);
	}
	// 4. 腕と手
	const armL = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .42, 12), clothed ? jacket : skin);
	armL.position.set(-.42, .66, 0);
	armL.rotation.z = .18;
	armL.castShadow = true;
	g.add(armL);
	if (clothed) {
		const cuffL = new THREE.Mesh(new THREE.TorusGeometry(.1, .022, 6, 12), cuffMat);
		cuffL.position.set(0, -.19, 0);
		cuffL.rotation.x = Math.PI / 2;
		armL.add(cuffL);
	}
	const handL = new THREE.Mesh(new THREE.SphereGeometry(.11, 10, 10), skin);
	handL.position.set(0, -.24, 0);
	armL.add(handL);
	const thumbL = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 8), skin);
	thumbL.position.set(.09, .02, .05);
	handL.add(thumbL);
	const armR = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .42, 12), clothed ? jacket : skin);
	armR.position.set(.42, .66, 0);
	armR.rotation.z = -.18;
	armR.castShadow = true;
	g.add(armR);
	if (clothed) {
		const cuffR = new THREE.Mesh(new THREE.TorusGeometry(.1, .022, 6, 12), cuffMat);
		cuffR.position.set(0, -.19, 0);
		cuffR.rotation.x = Math.PI / 2;
		armR.add(cuffR);
	}
	const handR = new THREE.Mesh(new THREE.SphereGeometry(.11, 10, 10), skin);
	handR.position.set(0, -.24, 0);
	armR.add(handR);
	const thumbR = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 8), skin);
	thumbR.position.set(-.09, .02, .05);
	handR.add(thumbR);
	// 5. リュック
	const pack = new THREE.Mesh(new THREE.BoxGeometry(.34, .36, .2), new THREE.MeshStandardMaterial({
		color: 0xffcd3c,
		flatShading: false,
		roughness: .6
	}));
	pack.position.set(0, .64, -.46);
	pack.castShadow = true;
	g.add(pack);
	const packPocket = new THREE.Mesh(new THREE.BoxGeometry(.2, .14, .04), new THREE.MeshStandardMaterial({
		color: 0xe0a83a,
		flatShading: false,
		roughness: .65
	}));
	packPocket.position.set(0, .56, -.58);
	g.add(packPocket);
	[-.11, .11].forEach((sx) => {
		const strap = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .34, 8), jacketAlt);
		strap.position.set(sx, .72, .39);
		strap.rotation.x = -.15;
		g.add(strap);
	});
	// 6. 頭部グループ (首元 y=0.85 を起点にして、首かしげ・頷きアニメに対応)
	const headGroup = new THREE.Group();
	headGroup.position.set(0, .85, 0);
	g.add(headGroup);
	// 頭本体 (滑らかな球体)
	const head = new THREE.Mesh(new THREE.SphereGeometry(.44, 24, 20), skin);
	head.position.y = .29;
	head.castShadow = true;
	headGroup.add(head);
	// 後頭部〜サイドのふんわり髪
	const hairShell = new THREE.Mesh(new THREE.SphereGeometry(.448, 24, 16, Math.PI / 2 + .6, Math.PI * 2 - 1.2, .65, 1.45), hairMat);
	hairShell.position.y = .29;
	hairShell.castShadow = true;
	headGroup.add(hairShell);
	// 2026/10/08 追加: 頭に装備(ぼうし等)を付けて標準の帽子を省いた時は、帽子に隠れていた頭頂部が
	// 地肌の丸(白っぽいハゲた丸)のまま見えてしまい、小さなぼうしがその上にちょこんと載って変だった。
	// 髪のドームで頭頂〜おでこの上までを覆う(標準の帽子を被っている時は帽子が隠すので不要)。
	// 半径は後頭部の髪(0.448)よりわずかに大きくして、重なり部分のちらつきを避ける。
	if (opts?.hatless) {
		const hairTop = new THREE.Mesh(new THREE.SphereGeometry(.4485, 24, 14, 0, Math.PI * 2, 0, 1.05), hairMat);
		hairTop.position.y = .29;
		hairTop.castShadow = true;
		headGroup.add(hairTop);
	}
	// 2026/10/19 修正: キャップ以外の見た目(ショート/リボン)も、頭頂部に髪が無く肌色が丸見えだった
	// (見た目選択に3Dプレビューを付けて発覚)。キャップをかぶる時は帽子が隠すので不要。
	if (!opts?.hatless && appearance !== "cap") {
		// 前髪の生え際(約1.27rad)の手前まで広げる。1.05radだと前髪との間に肌が見え、強い光で白く飛ぶ
		const hairCrown = new THREE.Mesh(new THREE.SphereGeometry(.4485, 24, 14, 0, Math.PI * 2, 0, 1.22), hairMat);
		hairCrown.position.y = .29;
		hairCrown.castShadow = true;
		headGroup.add(hairCrown);
	}
	// サイドの髪房 (左右の自然なもみあげ・サイドヘア)
	// 女の子は、あご先まで届く長めの髪房にして、毛先を内側へ少し巻く(ボブ)
	[-.38, .38].forEach((sx) => {
		const sideHair = new THREE.Mesh(new THREE.SphereGeometry(girl ? .15 : .12, 12, 12), hairMat);
		sideHair.scale.set(girl ? .75 : .6, girl ? 2.3 : 1.4, girl ? 1 : .8);
		sideHair.position.set(sx, girl ? .08 : .22, girl ? .08 : .12);
		sideHair.rotation.z = (sx < 0 ? 1 : -1) * (girl ? .08 : .15);
		headGroup.add(sideHair);
		if (girl) {
			const curl = new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 10), hairMat);
			curl.scale.set(1, .7, .9);
			curl.position.set(sx * .86, -.09, .02);
			headGroup.add(curl);
		}
	});
	// 襟足のふんわり丸み髪 (トゲトゲを廃止し、自然なボリューム感に)
	[
		-.2,
		0,
		.2
	].forEach((sx, i) => {
		const napeHair = new THREE.Mesh(new THREE.SphereGeometry(girl ? .17 : .14, 12, 12), hairMat);
		napeHair.scale.set(1.1, girl ? 1.25 : .8, .9);
		napeHair.position.set(sx, girl ? .02 : .08, -.36 + Math.abs(sx) * .05);
		headGroup.add(napeHair);
	});
	// 初期外見をすっきり見せるため、アホ毛はショート/リボンだけにする。
	if (appearance !== "cap") {
		const ahoge = new THREE.Mesh(new THREE.ConeGeometry(.025, .16, 8), hairMat);
		ahoge.position.set(0, .7, -.05);
		ahoge.rotation.x = -.35;
		headGroup.add(ahoge);
	}
	// 前髪 (額に沿ったやわらかな毛束)
	for (let i = -2; i <= 2; i++) {
		const bang = new THREE.Mesh(new THREE.SphereGeometry(.085, 10, 10), hairMat);
		bang.scale.set(.7, 1.2, .45);
		bang.position.set(i * .072, .44 - Math.abs(i) * .02, .38 + (2 - Math.abs(i)) * .015);
		bang.rotation.x = .25;
		bang.rotation.z = i * -.08;
		headGroup.add(bang);
	}
	// ほっぺのふんわりチーク (顔の側面に綺麗に密着)
	[-.25, .25].forEach((ex) => {
		const cheek = new THREE.Mesh(new THREE.CircleGeometry(.072, 16), blush);
		cheek.position.set(ex, .21, .36);
		cheek.rotation.y = ex < 0 ? -.6 : .6;
		headGroup.add(cheek);
	});
	// 目パーツ (通常キラキラ目 + まばたき/にっこり笑顔目)
	const openEyesGroup = new THREE.Group();
	const blinkEyesGroup = new THREE.Group();
	blinkEyesGroup.visible = false;
	headGroup.add(openEyesGroup);
	headGroup.add(blinkEyesGroup);
	const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xdce5ed });
	const irisMat = new THREE.MeshBasicMaterial({ color: 3900150 });
	const eyeMat = new THREE.MeshBasicMaterial({ color: 1581107 });
	const highlightMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 });
	const blinkEyeMat = new THREE.MeshBasicMaterial({ color: 2234914 });
	// 左右の目 (顔の球面に沿わせて配置し、横顔でも絶対に空中に飛び出さないようにする)
	[-.135, .135].forEach((ex) => {
		const eyeSocket = new THREE.Group();
		// 頭の球面の法線にぴったり合わせる
		const rotY = ex < 0 ? -.32 : .32;
		eyeSocket.position.set(ex, .27, .416);
		eyeSocket.rotation.y = rotY;
		// 白目
		const eyeWhite = new THREE.Mesh(new THREE.CircleGeometry(.062, 16), eyeWhiteMat);
		eyeWhite.scale.set(1, 1.15, 1);
		eyeSocket.add(eyeWhite);
		// 上まつげ・アイライン
		const lash = new THREE.Mesh(new THREE.TorusGeometry(.06, girl ? .017 : .011, 6, 12, Math.PI * .75), eyeMat);
		lash.position.set(0, .015, .001);
		lash.rotation.z = Math.PI * .125;
		eyeSocket.add(lash);
		if (girl) {
			// 目じりのまつげのはね
			const flick = new THREE.Mesh(new THREE.BoxGeometry(.03, .012, .004), eyeMat);
			flick.position.set(ex < 0 ? -.062 : .062, .03, .002);
			flick.rotation.z = ex < 0 ? .55 : -.55;
			eyeSocket.add(flick);
		}
		// 虹彩 (青い瞳)
		const iris = new THREE.Mesh(new THREE.CircleGeometry(.046, 16), irisMat);
		iris.position.set(ex < 0 ? .006 : -.006, -.004, .001);
		eyeSocket.add(iris);
		// 瞳孔 (濃色コア)
		const pupil = new THREE.Mesh(new THREE.CircleGeometry(.03, 14), eyeMat);
		pupil.position.set(ex < 0 ? .006 : -.006, -.002, .002);
		eyeSocket.add(pupil);
		// キラキラハイライト
		const hl1 = new THREE.Mesh(new THREE.CircleGeometry(.015, 10), highlightMat);
		hl1.position.set(ex < 0 ? .02 : .008, .018, .003);
		eyeSocket.add(hl1);
		const hl2 = new THREE.Mesh(new THREE.CircleGeometry(.008, 8), highlightMat);
		hl2.position.set(ex < 0 ? -.008 : -.02, -.016, .003);
		eyeSocket.add(hl2);
		openEyesGroup.add(eyeSocket);
		// まばたき・にっこり目
		const blinkSocket = new THREE.Group();
		blinkSocket.position.set(ex, .26, .416);
		blinkSocket.rotation.y = rotY;
		const blinkArc = new THREE.Mesh(new THREE.TorusGeometry(.054, .012, 6, 12, Math.PI * .75), blinkEyeMat);
		blinkArc.rotation.z = Math.PI * 1.125;
		blinkSocket.add(blinkArc);
		blinkEyesGroup.add(blinkSocket);
		// まゆげ
		const brow = new THREE.Mesh(new THREE.TorusGeometry(.052, .008, 6, 10, Math.PI * .5), blinkEyeMat);
		brow.position.set(ex, .375, .415);
		brow.rotation.y = rotY;
		brow.rotation.z = Math.PI * 1.25;
		headGroup.add(brow);
	});
	// 口 (ちいさなにっこりマウス)
	const mouthMat = new THREE.MeshBasicMaterial({ color: 0x9a483c });
	const mouth = new THREE.Mesh(new THREE.TorusGeometry(.042, .01, 6, 12, Math.PI * .6), mouthMat);
	mouth.position.set(0, .165, .422);
	mouth.rotation.x = Math.PI * .95;
	mouth.rotation.z = Math.PI;
	headGroup.add(mouth);
	// 標準の帽子 (スポーティなキャップ)。装備品との二重表示も避ける。
	if (!opts?.hatless && appearance === "cap") {
		// クラウン (頭頂ドーム)
		const capTop = new THREE.Mesh(new THREE.SphereGeometry(.448, 24, 16, 0, Math.PI * 2, 0, Math.PI * .48), capMat);
		capTop.position.y = .32;
		capTop.castShadow = true;
		headGroup.add(capTop);
		// トップボタン
		const capButton = new THREE.Mesh(new THREE.SphereGeometry(.038, 10, 10), capBrimMat);
		capButton.position.set(0, .77, 0);
		headGroup.add(capButton);
		// 前方にせり出すバイザー(つば)
		const brim = new THREE.Mesh(new THREE.BoxGeometry(.36, .032, .22), capBrimMat);
		brim.position.set(0, .48, .36);
		brim.rotation.x = .26;
		brim.castShadow = true;
		headGroup.add(brim);
	}
	// リボン外見は帽子の代わりに、左右の耳元へ小さなリボンを置く。
	if (!opts?.hatless && appearance === "ribbon") {
		const ribbonMat = new THREE.MeshStandardMaterial({
			color: 0xd94b86,
			roughness: .55
		});
		[-1, 1].forEach((side) => {
			const knot = new THREE.Mesh(new THREE.SphereGeometry(.055, 10, 8), ribbonMat);
			knot.position.set(side * .37, .53, .07);
			headGroup.add(knot);
			const bow = new THREE.Mesh(new THREE.SphereGeometry(.115, 10, 8), ribbonMat);
			bow.scale.set(1.15, .58, .42);
			bow.position.set(side * .43, .57, .08);
			bow.rotation.z = side * .2;
			headGroup.add(bow);
		});
	}
	// ウォークアニメ・表情用に参照を保存
	g.userData.headGroup = headGroup;
	g.userData.head = head;
	g.userData.legL = legL;
	g.userData.legR = legR;
	g.userData.armL = armL;
	g.userData.armR = armR;
	g.userData.openEyes = openEyesGroup;
	g.userData.blinkEyes = blinkEyesGroup;
	g.userData.shadow = shadowMesh;
	g.userData.walkPhase = 0;
	g.userData.setBlink = (blink) => {
		openEyesGroup.visible = !blink;
		blinkEyesGroup.visible = blink;
	};
	// 装備レベルによる色変え用
	if (clothed) {
		g.userData.equipTintMaterials = {
			main: jacket,
			alt: jacketAlt,
			trim: cuffMat
		};
	}
	return g;
}
/**
* タケオさん (島の案内役NPC。2026/07/26 追加)
* 将来ボスになる予定なので、釣り竿と細めの目でさりげなく伏線を仕込んでいる。
*/
// 村人NPC(buildVillagerNPC)は 2026/11/04 に js/models-villagers.ts へ移設(人ごとに見た目を変えるため)。
/**
* @param {{ hatless?: boolean; muscular?: boolean }} [opts]
*        hatless=true で麦わら帽子を省略する
*        (2026/09/03 追加: 仲間加入後に頭スロットへ装備すると、attachEquipmentVisuals側の
*        帽子と二重表示になるバグの対策)
*        muscular=true でムキムキ版にする (2026/12/03 追加: ログインボーナスの
*        ポートレート用。腕・胴体を太くし、はっぴを白いタンクトップ風に変える)
*/
function buildTakeoNPC(opts) {
	const g = new THREE.Group();
	const muscular = !!opts?.muscular;
	// タケオ専用のプレミアム・マテリアル (滑らかシェーディング + 頼れる漁師の質感)
	const skin = new THREE.MeshStandardMaterial({
		color: 0xc9895a,
		flatShading: false,
		roughness: .6,
		metalness: .02
	});
	const vest = new THREE.MeshStandardMaterial({
		color: muscular ? 0xfffcf5 : 0xd9722c,
		flatShading: false,
		roughness: .7,
		metalness: 0
	});
	const vestCollar = new THREE.MeshStandardMaterial({
		color: 0xfffcf5,
		flatShading: false,
		roughness: .7
	});
	const beltMat = new THREE.MeshStandardMaterial({
		color: 2826778,
		flatShading: false,
		roughness: .75
	});
	const pants = new THREE.MeshStandardMaterial({
		color: 4010536,
		flatShading: false,
		roughness: .8
	});
	const hatMat = new THREE.MeshStandardMaterial({
		color: 0xe8d29a,
		flatShading: false,
		roughness: .7,
		metalness: 0
	});
	const hatBandMat = new THREE.MeshStandardMaterial({
		color: 0x9e2a2b,
		flatShading: false,
		roughness: .5,
		metalness: .05
	});
	const browMat = new THREE.MeshStandardMaterial({
		color: 3811866,
		flatShading: false,
		roughness: .8
	});
	const rodMat = new THREE.MeshStandardMaterial({
		color: 6044960,
		flatShading: false,
		roughness: .4,
		metalness: .05
	});
	const reelMat = new THREE.MeshStandardMaterial({
		color: 0xc8b080,
		flatShading: false,
		roughness: .35,
		metalness: .35
	});
	const shadowMat = new THREE.MeshBasicMaterial({
		color: 1708560,
		transparent: true,
		opacity: .22,
		depthWrite: false
	});
	// 1. 足元ソフトシャドウ
	const shadowMesh = new THREE.Mesh(new THREE.CircleGeometry(.38, 20), shadowMat);
	shadowMesh.rotation.x = -Math.PI / 2;
	shadowMesh.position.set(0, .015, .02);
	g.add(shadowMesh);
	// 2. 下半身 (ズボン・足)
	const legL = new THREE.Mesh(new THREE.CylinderGeometry(.14, .13, .5, 14), pants);
	legL.position.set(-.17, .25, 0);
	legL.castShadow = true;
	g.add(legL);
	const legR = new THREE.Mesh(new THREE.CylinderGeometry(.14, .13, .5, 14), pants);
	legR.position.set(.17, .25, 0);
	legR.castShadow = true;
	g.add(legR);
	// 3. 胴体 & はっぴ (ムキムキ版は一回り太くする)
	const torso = new THREE.Mesh(new THREE.CylinderGeometry(muscular ? .6 : .44, muscular ? .64 : .48, .7, 16), skin);
	torso.position.y = .88;
	torso.castShadow = true;
	g.add(torso);
	// はっぴ風のベスト (ムキムキ版は白いタンクトップ風)
	const vestMesh = new THREE.Mesh(new THREE.CylinderGeometry(muscular ? .62 : .46, muscular ? .66 : .5, .72, 16, 1, true, -Math.PI * .35, Math.PI * 1.7), vest);
	vestMesh.position.y = .88;
	g.add(vestMesh);
	// はっぴの白い襟ライン
	const collarL = new THREE.Mesh(new THREE.BoxGeometry(.04, .65, .04), vestCollar);
	collarL.position.set(-.24, .9, .38);
	collarL.rotation.z = -.15;
	g.add(collarL);
	const collarR = new THREE.Mesh(new THREE.BoxGeometry(.04, .65, .04), vestCollar);
	collarR.position.set(.24, .9, .38);
	collarR.rotation.z = .15;
	g.add(collarR);
	// 腰の黒帯 (力強い締め感)
	const belt = new THREE.Mesh(new THREE.TorusGeometry(muscular ? .64 : .48, .025, 8, 20), beltMat);
	belt.rotation.x = Math.PI / 2;
	belt.position.y = .62;
	g.add(belt);
	// ムキムキ版の肩 (盛り上がった肩の筋肉)
	if (muscular) {
		[-.62, .62].forEach((ex) => {
			const shoulder = new THREE.Mesh(new THREE.SphereGeometry(.17, 12, 10), skin);
			shoulder.position.set(ex, 1.12, 0);
			shoulder.castShadow = true;
			g.add(shoulder);
		});
	}
	// 4. 腕と手 (ムキムキ版は太くする)
	const armL = new THREE.Mesh(new THREE.CylinderGeometry(muscular ? .19 : .115, muscular ? .18 : .11, muscular ? .62 : .58, 12), skin);
	armL.position.set(muscular ? -.68 : -.52, .88, 0);
	armL.rotation.z = .2;
	armL.castShadow = true;
	g.add(armL);
	const handL = new THREE.Mesh(new THREE.SphereGeometry(muscular ? .16 : .12, 12, 10), skin);
	handL.position.set(0, -.33, 0);
	armL.add(handL);
	const armR = new THREE.Mesh(new THREE.CylinderGeometry(muscular ? .19 : .115, muscular ? .18 : .11, muscular ? .62 : .58, 12), skin);
	armR.position.set(muscular ? .68 : .52, .88, 0);
	armR.rotation.z = -.2;
	armR.castShadow = true;
	g.add(armR);
	const handR = new THREE.Mesh(new THREE.SphereGeometry(muscular ? .16 : .12, 12, 10), skin);
	handR.position.set(0, -.33, 0);
	armR.add(handR);
	// 5. 頭部グループ (首元 y=1.2 を起点にして頷き・首かしげ対応)
	const headGroup = new THREE.Group();
	headGroup.position.set(0, 1.2, 0);
	g.add(headGroup);
	// 頭本体
	const head = new THREE.Mesh(new THREE.SphereGeometry(.37, 20, 16), skin);
	head.position.y = .3;
	head.castShadow = true;
	headGroup.add(head);
	// 太い眉 (意志の強そうなベテランの表情)
	[-.14, .14].forEach((ex, i) => {
		const brow = new THREE.Mesh(new THREE.BoxGeometry(.15, .038, .05), browMat);
		brow.position.set(ex, .4, .32);
		brow.rotation.z = i === 0 ? .14 : -.14;
		headGroup.add(brow);
	});
	// 目パーツ (通常キリッとした細目 + まばたき/にっこり笑顔目)
	const openEyesGroup = new THREE.Group();
	const blinkEyesGroup = new THREE.Group();
	blinkEyesGroup.visible = false;
	headGroup.add(openEyesGroup);
	headGroup.add(blinkEyesGroup);
	const eyeMat = new THREE.MeshBasicMaterial({ color: 2234906 });
	const blinkEyeMat = new THREE.MeshBasicMaterial({ color: 2234906 });
	[-.13, .13].forEach((ex) => {
		// 通常の細めキリッとした目
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.042, 12, 10), eyeMat);
		eye.scale.set(1, .65, 1);
		eye.position.set(ex, .33, .34);
		openEyesGroup.add(eye);
		// まばたき・笑顔の目 (穏やかな弧)
		const blinkArc = new THREE.Mesh(new THREE.TorusGeometry(.038, .009, 6, 10, Math.PI), blinkEyeMat);
		blinkArc.position.set(ex, .325, .355);
		blinkArc.rotation.z = Math.PI;
		blinkEyesGroup.add(blinkArc);
	});
	// 口ひげ (貫禄のある髭)
	const mustache = new THREE.Mesh(new THREE.BoxGeometry(.22, .048, .06), browMat);
	mustache.position.set(0, .22, .35);
	headGroup.add(mustache);
	// 口 (豪快なにっこり)
	const mouth = new THREE.Mesh(new THREE.TorusGeometry(.055, .013, 8, 12, Math.PI), new THREE.MeshBasicMaterial({ color: 9062970 }));
	mouth.position.set(0, .17, .34);
	mouth.rotation.x = Math.PI;
	headGroup.add(mouth);
	// 麦わら帽子 (2026/09/03 修正: hatless指定時は頭装備との二重表示を避けるためスキップ)
	if (!opts?.hatless) {
		// つば (24分割で美しく滑らかに)
		const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(.52, .52, .045, 24), hatMat);
		hatBrim.position.y = .58;
		headGroup.add(hatBrim);
		// 頭頂部 (少し丸みを帯びた円筒)
		const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(.28, .34, .24, 20), hatMat);
		hatTop.position.y = .72;
		headGroup.add(hatTop);
		// 濃赤のリボンバンド
		const hatBand = new THREE.Mesh(new THREE.TorusGeometry(.33, .024, 8, 24), hatBandMat);
		hatBand.rotation.x = Math.PI / 2;
		hatBand.position.y = .61;
		headGroup.add(hatBand);
	}
	// 6. 愛用の釣り竿 (リール金具付きで本格的に)
	const rodGroup = new THREE.Group();
	rodGroup.position.set(-.3, 1.3, -.35);
	rodGroup.rotation.set(-.15, 0, .5);
	g.add(rodGroup);
	const rod = new THREE.Mesh(new THREE.CylinderGeometry(.018, .032, 1.65, 12), rodMat);
	rodGroup.add(rod);
	// リール (糸巻き金具)
	const reel = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, .06, 12), reelMat);
	reel.position.set(.05, -.25, .02);
	reel.rotation.z = Math.PI / 2;
	rodGroup.add(reel);
	// 釣り糸
	const rodLine = new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, .95, 6), new THREE.MeshBasicMaterial({ color: 0xe8e8e8 }));
	rodLine.position.set(-.4, -.4, -.2);
	rodGroup.add(rodLine);
	// userDataへの参照保存
	g.userData.headGroup = headGroup;
	g.userData.head = head;
	g.userData.legL = legL;
	g.userData.legR = legR;
	g.userData.armL = armL;
	g.userData.armR = armR;
	g.userData.openEyes = openEyesGroup;
	g.userData.blinkEyes = blinkEyesGroup;
	g.userData.shadow = shadowMesh;
	g.userData.walkPhase = 0;
	g.userData.isMuscularTakeo = muscular;
	// まばたきヘルパー
	g.userData.setBlink = (blink) => {
		openEyesGroup.visible = !blink;
		blinkEyesGroup.visible = blink;
	};
	// 装備レベルによる色変え対象
	g.userData.equipTintMaterials = { main: vest };
	return g;
}
/**
* ムキムキマン (船の整備士NPC。2026/12/03 追加)
* 見た目はユーザーが送った画像の赤肌色版: 赤い筋肉質の肌、口ひげ、白いタンクトップ、
* 赤い前掛け・ポーチ。画像そのものは使わず、buildTakeoNPC と同じ組み立て方で
* コードの3Dモデルとして再現する。目は黒にすること(ボスの目は赤にしない、という決まり)。
* 帽子はかぶらず、右手には整備士のレンチを持つ。
*/
function buildMukimukiManNPC() {
	const g = new THREE.Group();
	const skin = new THREE.MeshStandardMaterial({
		color: 0xc0392b,
		flatShading: false,
		roughness: .6,
		metalness: .02
	});
	const tank = new THREE.MeshStandardMaterial({
		color: 0xfffcf5,
		flatShading: false,
		roughness: .7,
		metalness: 0
	});
	const apronMat = new THREE.MeshStandardMaterial({
		color: 0xd43d2a,
		flatShading: false,
		roughness: .7,
		metalness: 0
	});
	const pouchMat = new THREE.MeshStandardMaterial({
		color: 0xa93226,
		flatShading: false,
		roughness: .7,
		metalness: 0
	});
	const beltMat = new THREE.MeshStandardMaterial({
		color: 2826778,
		flatShading: false,
		roughness: .75
	});
	const pants = new THREE.MeshStandardMaterial({
		color: 4010536,
		flatShading: false,
		roughness: .8
	});
	const darkMat = new THREE.MeshStandardMaterial({
		color: 2759186,
		flatShading: false,
		roughness: .8
	});
	const wrenchMat = new THREE.MeshStandardMaterial({
		color: 0xc8c8d0,
		flatShading: false,
		roughness: .3,
		metalness: .6
	});
	const shadowMat = new THREE.MeshBasicMaterial({
		color: 1708560,
		transparent: true,
		opacity: .22,
		depthWrite: false
	});
	// 1. 足元ソフトシャドウ
	const shadowMesh = new THREE.Mesh(new THREE.CircleGeometry(.42, 20), shadowMat);
	shadowMesh.rotation.x = -Math.PI / 2;
	shadowMesh.position.set(0, .015, .02);
	g.add(shadowMesh);
	// 2. 下半身 (ズボン・足)
	const legL = new THREE.Mesh(new THREE.CylinderGeometry(.16, .15, .5, 14), pants);
	legL.position.set(-.19, .25, 0);
	legL.castShadow = true;
	g.add(legL);
	const legR = new THREE.Mesh(new THREE.CylinderGeometry(.16, .15, .5, 14), pants);
	legR.position.set(.19, .25, 0);
	legR.castShadow = true;
	g.add(legR);
	// 3. 胴体 & 白いタンクトップ
	const torso = new THREE.Mesh(new THREE.CylinderGeometry(.6, .64, .75, 16), tank);
	torso.position.y = .88;
	torso.castShadow = true;
	g.add(torso);
	// 赤い前掛け (胴体前面)
	const apron = new THREE.Mesh(new THREE.BoxGeometry(.55, .5, .06), apronMat);
	apron.position.set(0, .85, .6);
	g.add(apron);
	// 前掛けのポーチ (ボタン2つ付き)
	const pouch = new THREE.Mesh(new THREE.BoxGeometry(.3, .2, .1), pouchMat);
	pouch.position.set(0, .62, .64);
	g.add(pouch);
	[-.08, .08].forEach((ex) => {
		const button = new THREE.Mesh(new THREE.SphereGeometry(.02, 8, 6), darkMat);
		button.position.set(ex, .62, .7);
		g.add(button);
	});
	// 腰の黒帯
	const belt = new THREE.Mesh(new THREE.TorusGeometry(.64, .025, 8, 20), beltMat);
	belt.rotation.x = Math.PI / 2;
	belt.position.y = .6;
	g.add(belt);
	// 盛り上がった肩の筋肉
	[-.66, .66].forEach((ex) => {
		const shoulder = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 10), skin);
		shoulder.position.set(ex, 1.14, 0);
		shoulder.castShadow = true;
		g.add(shoulder);
	});
	// 4. 腕と手 (太い筋肉質の腕)
	const armL = new THREE.Mesh(new THREE.CylinderGeometry(.19, .18, .62, 12), skin);
	armL.position.set(-.72, .88, 0);
	armL.rotation.z = .2;
	armL.castShadow = true;
	g.add(armL);
	const handL = new THREE.Mesh(new THREE.SphereGeometry(.16, 12, 10), skin);
	handL.position.set(0, -.33, 0);
	armL.add(handL);
	const armR = new THREE.Mesh(new THREE.CylinderGeometry(.19, .18, .62, 12), skin);
	armR.position.set(.72, .88, 0);
	armR.rotation.z = -.2;
	armR.castShadow = true;
	g.add(armR);
	const handR = new THREE.Mesh(new THREE.SphereGeometry(.16, 12, 10), skin);
	handR.position.set(0, -.33, 0);
	armR.add(handR);
	// 整備士のレンチ (右手に持たせる)
	const wrenchGroup = new THREE.Group();
	wrenchGroup.position.set(0, -.33, .06);
	wrenchGroup.rotation.x = .4;
	armR.add(wrenchGroup);
	const wrenchHandle = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .42, 10), wrenchMat);
	wrenchGroup.add(wrenchHandle);
	const wrenchJawL = new THREE.Mesh(new THREE.BoxGeometry(.05, .12, .04), wrenchMat);
	wrenchJawL.position.set(-.055, .26, 0);
	wrenchGroup.add(wrenchJawL);
	const wrenchJawR = new THREE.Mesh(new THREE.BoxGeometry(.05, .12, .04), wrenchMat);
	wrenchJawR.position.set(.055, .26, 0);
	wrenchGroup.add(wrenchJawR);
	// 5. 頭部グループ (首元 y=1.2 を起点にして頷き・首かしげ対応)
	const headGroup = new THREE.Group();
	headGroup.position.set(0, 1.2, 0);
	g.add(headGroup);
	// 頭本体
	const head = new THREE.Mesh(new THREE.SphereGeometry(.37, 20, 16), skin);
	head.position.y = .3;
	head.castShadow = true;
	headGroup.add(head);
	// 太い眉
	[-.14, .14].forEach((ex, i) => {
		const brow = new THREE.Mesh(new THREE.BoxGeometry(.15, .038, .05), darkMat);
		brow.position.set(ex, .4, .32);
		brow.rotation.z = i === 0 ? .14 : -.14;
		headGroup.add(brow);
	});
	// 目パーツ (通常の目 + まばたき/にっこり笑顔目。目は黒にすること)
	const openEyesGroup = new THREE.Group();
	const blinkEyesGroup = new THREE.Group();
	blinkEyesGroup.visible = false;
	headGroup.add(openEyesGroup);
	headGroup.add(blinkEyesGroup);
	const eyeMat = new THREE.MeshBasicMaterial({ color: 2234906 });
	const blinkEyeMat = new THREE.MeshBasicMaterial({ color: 2234906 });
	[-.13, .13].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.042, 12, 10), eyeMat);
		eye.scale.set(1, .65, 1);
		eye.position.set(ex, .33, .34);
		openEyesGroup.add(eye);
		const blinkArc = new THREE.Mesh(new THREE.TorusGeometry(.038, .009, 6, 10, Math.PI), blinkEyeMat);
		blinkArc.position.set(ex, .325, .355);
		blinkArc.rotation.z = Math.PI;
		blinkEyesGroup.add(blinkArc);
	});
	// 口ひげ (横に長い立派な髭)
	const mustache = new THREE.Mesh(new THREE.BoxGeometry(.34, .05, .06), darkMat);
	mustache.position.set(0, .22, .35);
	headGroup.add(mustache);
	// 口 (豪快なにっこり)
	const mouth = new THREE.Mesh(new THREE.TorusGeometry(.055, .013, 8, 12, Math.PI), new THREE.MeshBasicMaterial({ color: 9062970 }));
	mouth.position.set(0, .17, .34);
	mouth.rotation.x = Math.PI;
	headGroup.add(mouth);
	// userDataへの参照保存 (タケオと同じ形で、待機アニメ・会話の顔アイコンで使い回せる)
	g.userData.headGroup = headGroup;
	g.userData.head = head;
	g.userData.legL = legL;
	g.userData.legR = legR;
	g.userData.armL = armL;
	g.userData.armR = armR;
	g.userData.openEyes = openEyesGroup;
	g.userData.blinkEyes = blinkEyesGroup;
	g.userData.shadow = shadowMesh;
	g.userData.walkPhase = 0;
	g.userData.isMukimukiMan = true;
	// まばたきヘルパー
	g.userData.setBlink = (blink) => {
		openEyesGroup.visible = !blink;
		blinkEyesGroup.visible = blink;
	};
	return g;
}
/**
* スイートポテト (どうぐやの売り子NPC。2026/07/27 追加。今後の重要人物候補なので
* 最上級にかわいいデザインにしている: 頭でっかちのちび体型・大きなキラキラ目・
* 赤いほっぺ・リボン付き)
* さつまいもモチーフ: 紫の丸っこい胴体+葉っぱの髪+前掛け。
* どうぐや画面遷移でカウンターの奥に立たせて使う。
*/
function buildSweetPotatoNPC() {
	const g = new THREE.Group();
	// スイートポテト専用のプレミアム・マテリアル (滑らかシェーディング + 上品なしっとり質感)
	const skin = new THREE.MeshStandardMaterial({
		color: 0x9a5cae,
		flatShading: false,
		roughness: .65,
		metalness: .02
	});
	const belly = new THREE.MeshStandardMaterial({
		color: 0xffe3ae,
		flatShading: false,
		roughness: .6,
		metalness: 0
	});
	const blush = new THREE.MeshBasicMaterial({
		color: 0xff9ab0,
		transparent: true,
		opacity: .85
	});
	const leaf = new THREE.MeshStandardMaterial({
		color: 7326042,
		flatShading: false,
		roughness: .5,
		metalness: .02
	});
	const stem = new THREE.MeshStandardMaterial({
		color: 5084728,
		flatShading: false,
		roughness: .6
	});
	const apron = new THREE.MeshStandardMaterial({
		color: 0xfff6e6,
		flatShading: false,
		roughness: .7,
		metalness: 0
	});
	const apronPocket = new THREE.MeshStandardMaterial({
		color: 0xf3ebd7,
		flatShading: false,
		roughness: .7
	});
	const apronString = new THREE.MeshStandardMaterial({
		color: 0xe0d4be,
		flatShading: false,
		roughness: .7
	});
	const ribbon = new THREE.MeshStandardMaterial({
		color: 0xe8506a,
		flatShading: false,
		roughness: .45,
		metalness: .05
	});
	const shadowMat = new THREE.MeshBasicMaterial({
		color: 2232610,
		transparent: true,
		opacity: .22,
		depthWrite: false
	});
	// 1. 接地感を高める足元のソフトシャドウ (ちびキャラの存在感UP)
	const shadowMesh = new THREE.Mesh(new THREE.CircleGeometry(.32, 20), shadowMat);
	shadowMesh.rotation.x = -Math.PI / 2;
	shadowMesh.position.set(0, .015, .02);
	g.add(shadowMesh);
	// 2. 胴体 (ちび体型: 頭でっかちにするため小さめの丸い胴体にする)
	const torso = new THREE.Mesh(new THREE.SphereGeometry(.3, 20, 16), skin);
	torso.scale.set(1, .92, .95);
	torso.position.y = .42;
	torso.castShadow = true;
	g.add(torso);
	// 3. 前掛け (売り子らしさ + 紐・ポケットで上品な仕立てに)
	const apronMesh = new THREE.Mesh(new THREE.CylinderGeometry(.22, .27, .4, 16, 1, true, -Math.PI * .4, Math.PI * .8), apron);
	apronMesh.position.set(0, .36, .03);
	g.add(apronMesh);
	// 前掛けの小さなポケット
	const pocket = new THREE.Mesh(new THREE.CylinderGeometry(.11, .13, .11, 12, 1, true, -Math.PI * .32, Math.PI * .64), apronPocket);
	pocket.position.set(0, .34, .17);
	g.add(pocket);
	// 前掛けの首紐
	const neckString = new THREE.Mesh(new THREE.TorusGeometry(.22, .01, 6, 16, Math.PI * .9), apronString);
	neckString.rotation.x = Math.PI * .42;
	neckString.position.set(0, .53, .04);
	g.add(neckString);
	// お腹の黄色いのぞき (さつまいもを切った断面のイメージ)
	const bellyPatch = new THREE.Mesh(new THREE.CircleGeometry(.1, 16), belly);
	bellyPatch.position.set(0, .5, .29);
	g.add(bellyPatch);
	// 4. 短い手足 (ちびキャラなのでごく短く)
	const legL = new THREE.Mesh(new THREE.SphereGeometry(.1, 12, 10), skin);
	legL.position.set(-.15, .1, .04);
	g.add(legL);
	const legR = new THREE.Mesh(new THREE.SphereGeometry(.1, 12, 10), skin);
	legR.position.set(.15, .1, .04);
	g.add(legR);
	const armL = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .3, 12), skin);
	armL.position.set(-.33, .46, 0);
	armL.rotation.z = .4;
	armL.castShadow = true;
	g.add(armL);
	const handL = new THREE.Mesh(new THREE.SphereGeometry(.1, 12, 10), skin);
	handL.position.set(0, -.17, 0);
	armL.add(handL);
	const armR = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .3, 12), skin);
	armR.position.set(.33, .46, 0);
	armR.rotation.z = -.4;
	armR.castShadow = true;
	g.add(armR);
	const handR = new THREE.Mesh(new THREE.SphereGeometry(.1, 12, 10), skin);
	handR.position.set(0, -.17, 0);
	armR.add(handR);
	// 5. 頭部グループ (首元 y=0.65 を起点にして、首かしげ・うなずきアニメに対応)
	const headGroup = new THREE.Group();
	headGroup.position.set(0, .65, 0);
	g.add(headGroup);
	// 頭本体
	const head = new THREE.Mesh(new THREE.SphereGeometry(.46, 24, 20), skin);
	head.position.y = .37;
	head.castShadow = true;
	headGroup.add(head);
	// ほっぺの赤み (半透明ピンク)
	[-.3, .3].forEach((ex) => {
		const cheek = new THREE.Mesh(new THREE.CircleGeometry(.09, 16), blush);
		cheek.position.set(ex, .3, .375);
		cheek.rotation.y = ex < 0 ? -.55 : .55;
		headGroup.add(cheek);
	});
	// 目パーツ (通常キラキラ目グループ + まばたき/にっこり閉じ目グループ)
	const openEyesGroup = new THREE.Group();
	const blinkEyesGroup = new THREE.Group();
	blinkEyesGroup.visible = false;
	headGroup.add(openEyesGroup);
	headGroup.add(blinkEyesGroup);
	const eyeMat = new THREE.MeshBasicMaterial({ color: 2759210 });
	const highlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
	const blinkEyeMat = new THREE.MeshBasicMaterial({ color: 2759210 });
	[-.17, .17].forEach((ex) => {
		// 開いた目 (キラキラ球 + ハイライト2点)
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.085, 12, 12), eyeMat);
		eye.position.set(ex, .35, .4);
		openEyesGroup.add(eye);
		const hl1 = new THREE.Mesh(new THREE.SphereGeometry(.03, 8, 8), highlightMat);
		hl1.position.set(ex + .025, .38, .46);
		openEyesGroup.add(hl1);
		const hl2 = new THREE.Mesh(new THREE.SphereGeometry(.015, 8, 8), highlightMat);
		hl2.position.set(ex - .02, .32, .46);
		openEyesGroup.add(hl2);
		// まばたき・にっこり目 (三日月アーチ)
		const blinkArc = new THREE.Mesh(new THREE.TorusGeometry(.055, .012, 8, 12, Math.PI), blinkEyeMat);
		blinkArc.position.set(ex, .33, .445);
		blinkArc.rotation.z = Math.PI;
		blinkEyesGroup.add(blinkArc);
	});
	// 口 (小さくにっこり)
	const mouth = new THREE.Mesh(new THREE.TorusGeometry(.04, .011, 8, 12, Math.PI), new THREE.MeshBasicMaterial({ color: 9062970 }));
	mouth.position.set(0, .24, .42);
	mouth.rotation.x = Math.PI;
	headGroup.add(mouth);
	// 葉っぱの茎 (自然なディテール)
	const stemMesh = new THREE.Mesh(new THREE.CylinderGeometry(.025, .035, .1, 8), stem);
	stemMesh.position.set(0, .67, .05);
	headGroup.add(stemMesh);
	// 葉っぱの髪 (3枚。中央が少し大きく)
	[
		-.16,
		0,
		.16
	].forEach((ex, i) => {
		const isMid = i === 1;
		const leafMesh = new THREE.Mesh(new THREE.ConeGeometry(isMid ? .09 : .075, isMid ? .25 : .21, 12), leaf);
		leafMesh.position.set(ex, .71 + (isMid ? .04 : 0), .05);
		leafMesh.rotation.z = ex * -1;
		leafMesh.rotation.x = -.2;
		headGroup.add(leafMesh);
	});
	// 6. リボン (中央結び目 + ふんわり羽根 + 垂れ下がる2本の足)
	const ribbonCenter = new THREE.Mesh(new THREE.SphereGeometry(.045, 10, 10), ribbon);
	ribbonCenter.position.set(-.22, .63, .16);
	headGroup.add(ribbonCenter);
	[-1, 1].forEach((side) => {
		const wing = new THREE.Mesh(new THREE.ConeGeometry(.07, .11, 12), ribbon);
		wing.position.set(-.22 + side * .08, .63, .16);
		wing.rotation.z = side * 1;
		headGroup.add(wing);
	});
	// リボンの垂れ足 (2本)
	const ribbonTailL = new THREE.Mesh(new THREE.CylinderGeometry(.02, .028, .11, 8), ribbon);
	ribbonTailL.position.set(-.25, .55, .17);
	ribbonTailL.rotation.z = .35;
	ribbonTailL.rotation.x = .15;
	headGroup.add(ribbonTailL);
	const ribbonTailR = new THREE.Mesh(new THREE.CylinderGeometry(.02, .028, .11, 8), ribbon);
	ribbonTailR.position.set(-.19, .55, .17);
	ribbonTailR.rotation.z = -.3;
	ribbonTailR.rotation.x = .15;
	headGroup.add(ribbonTailR);
	// userDataへの参照セット (外部からアニメーション・表情制御可能)
	g.userData.headGroup = headGroup;
	g.userData.head = head;
	g.userData.legL = legL;
	g.userData.legR = legR;
	g.userData.armL = armL;
	g.userData.armR = armR;
	g.userData.openEyes = openEyesGroup;
	g.userData.blinkEyes = blinkEyesGroup;
	g.userData.mouth = mouth;
	g.userData.shadow = shadowMesh;
	g.userData.walkPhase = 0;
	// まばたきヘルパー
	g.userData.setBlink = (blink) => {
		openEyesGroup.visible = !blink;
		blinkEyesGroup.visible = blink;
	};
	return g;
}
/**
* イカ商人 (2026/08/02 追加。ダイヤショップの売り子NPC)
* 2026/08/16 全面リデザイン: 「見た目をもっと奇抜に」の要望を受けて、ネオンカラー2トーン+
* 蛍光斑点+虹色バンダナ+モノクル+金歯+くるんとしたアンテナ触腕を追加した、
* 押しの強い露天商らしい派手な見た目に変更。
* buildSweetPotatoNPC()と同じ「ちび体型」の作り方を踏襲しつつ、イカらしい縦長の外套膜(マント)と
* ヒレ・触腕で構成する。island.jsのupdateSquidMerchantIdle()がuserData.legL/legRを揺らして使う。
*/
function buildSquidMerchantNPC() {
	const g = new THREE.Group();
	const skin = new THREE.MeshStandardMaterial({
		color: 0xff2fb0,
		flatShading: true,
		emissive: 0xff2fb0,
		emissiveIntensity: .12
	});
	const skinDk = new THREE.MeshStandardMaterial({
		color: 0x9a1a80,
		flatShading: true
	});
	const bellyMat = new THREE.MeshStandardMaterial({
		color: 3141856,
		flatShading: true,
		emissive: 3141856,
		emissiveIntensity: .12
	});
	const spotMat = new THREE.MeshStandardMaterial({
		color: 0xfff23a,
		flatShading: true,
		emissive: 0xfff23a,
		emissiveIntensity: .3
	});
	const blush = new THREE.MeshBasicMaterial({
		color: 0xff9ab0,
		transparent: true,
		opacity: .85
	});
	const bandanaColors = [
		0xff4040,
		0xffa640,
		0xfff240,
		4259722
	];
	const goldMat = new THREE.MeshStandardMaterial({
		color: 0xffd23a,
		flatShading: true,
		metalness: .4,
		roughness: .3
	});
	const eyeMat = new THREE.MeshBasicMaterial({ color: 2759210 });
	const highlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
	// 外套膜(イカの胴体+頭を兼ねる、縦長の卵型)
	const mantle = new THREE.Mesh(new THREE.SphereGeometry(.42, 16, 14), skin);
	mantle.scale.set(1, 1.25, .95);
	mantle.position.y = .95;
	mantle.castShadow = true;
	g.add(mantle);
	// 腹側パッチ(ネオンシアンの差し色。奇抜さの土台)
	const belly = new THREE.Mesh(new THREE.SphereGeometry(.3, 12, 10), bellyMat);
	belly.scale.set(.75, 1, .4);
	belly.position.set(0, .85, .28);
	g.add(belly);
	// 蛍光斑点(発光ドットをランダム風に散らす)
	[
		[
			.22,
			1.15,
			.28
		],
		[
			-.25,
			1.05,
			.3
		],
		[
			.05,
			1.28,
			.22
		],
		[
			-.1,
			.75,
			.34
		],
		[
			.3,
			.85,
			.2
		]
	].forEach(([x, y, z]) => {
		const spot = new THREE.Mesh(new THREE.SphereGeometry(.035, 6, 6), spotMat);
		spot.position.set(x, y, z);
		g.add(spot);
	});
	// 三角のヒレ(左右、片方をやや大きく非対称に)
	[-1, 1].forEach((side) => {
		const fin = new THREE.Mesh(new THREE.ConeGeometry(side === 1 ? .19 : .16, .34, 4), skin);
		fin.position.set(side * .4, 1.15, 0);
		fin.rotation.z = side * 1.1;
		fin.rotation.y = Math.PI / 4;
		g.add(fin);
	});
	// バンダナ(虹色の重ね縞。奇抜さの主役)
	bandanaColors.forEach((hex, i) => {
		const band = new THREE.Mesh(new THREE.CylinderGeometry(.435, .435, .045, 14, 1, true, -Math.PI * .15, Math.PI * 1.3), new THREE.MeshStandardMaterial({
			color: hex,
			flatShading: true
		}));
		band.position.set(0, 1.36 - i * .05, 0);
		g.add(band);
	});
	// モノクル(片目だけ、金の輪+チェーン)
	const monocleRing = new THREE.Mesh(new THREE.TorusGeometry(.13, .014, 8, 16), goldMat);
	monocleRing.position.set(.16, 1, .4);
	g.add(monocleRing);
	const monocleChain = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .22, 4), goldMat);
	monocleChain.position.set(.28, .9, .36);
	monocleChain.rotation.z = .9;
	g.add(monocleChain);
	// 目 (非対称: モノクル側は小さめ、反対はぱっちり大きく)
	const eyeL = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 10), eyeMat);
	eyeL.position.set(-.17, 1, .37);
	g.add(eyeL);
	const hlL = new THREE.Mesh(new THREE.SphereGeometry(.04, 6, 6), highlightMat);
	hlL.position.set(-.14, 1.03, .45);
	g.add(hlL);
	const eyeR = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 10), eyeMat);
	eyeR.position.set(.16, 1, .39);
	g.add(eyeR);
	const hlR = new THREE.Mesh(new THREE.SphereGeometry(.03, 6, 6), highlightMat);
	hlR.position.set(.18, 1.02, .45);
	g.add(hlR);
	// ほっぺの赤み
	[-.28, .28].forEach((ex) => {
		const cheek = new THREE.Mesh(new THREE.CircleGeometry(.08, 12), blush);
		cheek.position.set(ex, .9, .36);
		cheek.rotation.y = ex < 0 ? -.5 : .5;
		g.add(cheek);
	});
	// 口 (ニヤッと大きく、端に金歯を1本)
	const mouth = new THREE.Mesh(new THREE.TorusGeometry(.07, .014, 6, 10, Math.PI), new THREE.MeshBasicMaterial({ color: 6961754 }));
	mouth.position.set(0, .82, .4);
	mouth.rotation.x = Math.PI;
	mouth.rotation.z = .15;
	g.add(mouth);
	const goldTooth = new THREE.Mesh(new THREE.BoxGeometry(.025, .03, .02), goldMat);
	goldTooth.position.set(.05, .79, .44);
	g.add(goldTooth);
	// おしゃれアンテナ触腕(頭上でくるんと丸まった、奇抜さのアクセント)
	const antenna = new THREE.Mesh(new THREE.TorusGeometry(.09, .02, 8, 12, Math.PI * 1.5), goldMat);
	antenna.position.set(.1, 1.45, -.05);
	antenna.rotation.set(.3, .4, .5);
	g.add(antenna);
	// 触腕(8本のうち代表6本。正面2本(legL/legR)はアイドルアニメで揺らす用に少し太めに)
	const legL2 = new THREE.Mesh(new THREE.CylinderGeometry(.05, .03, .5, 6), skinDk);
	legL2.position.set(-.18, .35, .08);
	legL2.rotation.z = .15;
	g.add(legL2);
	const legR2 = new THREE.Mesh(new THREE.CylinderGeometry(.05, .03, .5, 6), skinDk);
	legR2.position.set(.18, .35, .08);
	legR2.rotation.z = -.15;
	g.add(legR2);
	// 残りの触腕はネオンカラーを交互にして、さらに奇抜さを強調
	const tentacleColors = [
		skinDk,
		bellyMat,
		skinDk,
		spotMat
	];
	[
		[-.3, .06],
		[.3, .06],
		[-.08, -.15],
		[.08, -.15]
	].forEach(([x, z], i) => {
		const tentacle = new THREE.Mesh(new THREE.CylinderGeometry(.04, .02, .42, 6), tentacleColors[i]);
		tentacle.position.set(x, .32, z);
		tentacle.rotation.z = x * .4;
		g.add(tentacle);
	});
	g.userData.legL = legL2;
	g.userData.legR = legR2;
	g.userData.isSquidMerchant = true;
	g.userData.walkPhase = 0;
	return g;
}
/**
* シャッフルさん (2026/08/13 追加。食材合成屋の売り子NPC)
* 2026/08/16 全面リデザイン: 「見た目をもっと奇抜に」の要望を受けて、鍋の胴をキャンディ縞に、
* 前掛けを水玉模様に、コック帽を傾けて虹色ポンポンを乗せ、片目ウインクの愛嬌を追加した。
* buildSweetPotatoNPC()/buildSquidMerchantNPC()と同じ「ちび体型」の作り方を踏襲しつつ、
* 胴体をずんどう鍋(合成釜)に見立てた円柱にし、大きな木べらを右手に持たせている。
* 鍋のふちに浮かせた5色の小球は「食材を合成中」のイメージ演出。
* island.jsのupdateFusionMerchantIdle()がuserData.armR/potLidを揺らして使う。
*/
function buildFusionMerchantNPC() {
	const g = new THREE.Group();
	const potA = new THREE.MeshStandardMaterial({
		color: 0xff5fa8,
		flatShading: true,
		metalness: .2,
		roughness: .5
	});
	const potB = new THREE.MeshStandardMaterial({
		color: 0xfff4e0,
		flatShading: true,
		metalness: .1,
		roughness: .6
	});
	const potRim = new THREE.MeshStandardMaterial({
		color: 9082016,
		flatShading: true
	});
	const skin = new THREE.MeshStandardMaterial({
		color: 0xf5c98a,
		flatShading: true
	});
	const blush = new THREE.MeshBasicMaterial({
		color: 0xff9ab0,
		transparent: true,
		opacity: .85
	});
	const apron = new THREE.MeshStandardMaterial({
		color: 2806473,
		flatShading: true
	});
	const dotMat = new THREE.MeshStandardMaterial({
		color: 0xfff23a,
		flatShading: true
	});
	const spoon = new THREE.MeshStandardMaterial({
		color: 0xc9924e,
		flatShading: true
	});
	const eyeMat = new THREE.MeshBasicMaterial({ color: 2759210 });
	const highlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
	// 胴体 (ずんどう鍋。薄い輪切りを重ねてキャンディ縞にする)
	const torsoGroup = new THREE.Group();
	for (let i = 0; i < 6; i++) {
		const seg = new THREE.Mesh(new THREE.CylinderGeometry(.305 - i * .001, .315 - i * .001, .08, 14), i % 2 === 0 ? potA : potB);
		seg.position.y = .14 + i * .08;
		seg.castShadow = true;
		torsoGroup.add(seg);
	}
	g.add(torsoGroup);
	// 鍋のふち(上部の帯)
	const rim = new THREE.Mesh(new THREE.TorusGeometry(.3, .035, 8, 16), potRim);
	rim.position.y = .57;
	rim.rotation.x = Math.PI / 2;
	g.add(rim);
	// 前掛け(水玉模様。奇抜さのアクセント)
	const apronMesh = new THREE.Mesh(new THREE.CylinderGeometry(.24, .29, .4, 10, 1, true, -Math.PI * .4, Math.PI * .8), apron);
	apronMesh.position.set(0, .32, .04);
	g.add(apronMesh);
	[
		[
			-.16,
			.42,
			.24
		],
		[
			.14,
			.36,
			.25
		],
		[
			0,
			.22,
			.27
		],
		[
			-.1,
			.14,
			.25
		]
	].forEach(([x, y, z]) => {
		const dot = new THREE.Mesh(new THREE.CircleGeometry(.035, 10), dotMat);
		dot.position.set(x, y, z);
		g.add(dot);
	});
	// 合成中の食材イメージ(鍋のふちに浮かせた5色の発光する小球。奇抜さを出すため数を増やした)
	[
		[.4, 0xff6f6f],
		[1.6, 0xffd35a],
		[2.8, 8376575],
		[4, 0xa66fff],
		[5.2, 7339930]
	].forEach(([angle, hex]) => {
		const bit = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 8), new THREE.MeshStandardMaterial({
			color: hex,
			flatShading: true,
			emissive: hex,
			emissiveIntensity: .25
		}));
		bit.position.set(Math.cos(angle) * .32, .6, Math.sin(angle) * .32);
		g.add(bit);
	});
	// 短い手足
	const legL = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 8), skin);
	legL.position.set(-.14, .06, .04);
	g.add(legL);
	const legR = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 8), skin);
	legR.position.set(.14, .06, .04);
	g.add(legR);
	const armL = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .28, 8), skin);
	armL.position.set(-.33, .4, 0);
	armL.rotation.z = .35;
	armL.castShadow = true;
	g.add(armL);
	const handL = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 8), skin);
	handL.position.set(0, -.16, 0);
	armL.add(handL);
	// 右手に木べら(合成屋らしい持ち物)
	const armR = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .28, 8), skin);
	armR.position.set(.33, .4, 0);
	armR.rotation.z = -.5;
	armR.castShadow = true;
	g.add(armR);
	const handR = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 8), skin);
	handR.position.set(0, -.16, 0);
	armR.add(handR);
	const spoonHandle = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .32, 6), spoon);
	spoonHandle.position.set(0, -.32, .02);
	spoonHandle.rotation.x = -.25;
	armR.add(spoonHandle);
	const spoonHead = new THREE.Mesh(new THREE.SphereGeometry(.08, 8, 6), spoon);
	spoonHead.scale.set(1, .55, .7);
	spoonHead.position.set(0, -.47, .09);
	armR.add(spoonHead);
	// 頭 (ちび体型の主役)
	const head = new THREE.Mesh(new THREE.SphereGeometry(.44, 16, 14), skin);
	head.position.y = .94;
	head.castShadow = true;
	g.add(head);
	// コック帽風のふた(奇抜に傾けて、虹色ポンポンを乗せる)
	const lid = new THREE.Mesh(new THREE.SphereGeometry(.28, 14, 10, 0, Math.PI * 2, 0, Math.PI * .55), potRim);
	lid.position.set(.03, 1.27, 0);
	lid.rotation.z = .28;
	g.add(lid);
	const pompomColors = [
		0xff5fa8,
		0xfff23a,
		2806473,
		0xa66fff
	];
	pompomColors.forEach((hex, i) => {
		const angle = i / pompomColors.length * Math.PI * 2;
		const pom = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 8), new THREE.MeshStandardMaterial({
			color: hex,
			flatShading: true
		}));
		pom.position.set(.03 + Math.cos(angle) * .09, 1.48, Math.sin(angle) * .09);
		g.add(pom);
	});
	// ほっぺの赤み
	[-.28, .28].forEach((ex) => {
		const cheek = new THREE.Mesh(new THREE.CircleGeometry(.085, 12), blush);
		cheek.position.set(ex, .87, .36);
		cheek.rotation.y = ex < 0 ? -.55 : .55;
		g.add(cheek);
	});
	// 目 (片方はぱっちり、もう片方はウインクで愛嬌をプラス)
	const eyeOpen = new THREE.Mesh(new THREE.SphereGeometry(.08, 10, 10), eyeMat);
	eyeOpen.position.set(-.16, .92, .38);
	g.add(eyeOpen);
	const hlOpen = new THREE.Mesh(new THREE.SphereGeometry(.028, 6, 6), highlightMat);
	hlOpen.position.set(-.136, .95, .44);
	g.add(hlOpen);
	const eyeWink = new THREE.Mesh(new THREE.TorusGeometry(.06, .012, 6, 10, Math.PI), eyeMat);
	eyeWink.position.set(.16, .9, .4);
	eyeWink.rotation.z = Math.PI;
	g.add(eyeWink);
	// 口 (元気ににっこり)
	const mouth = new THREE.Mesh(new THREE.TorusGeometry(.045, .011, 6, 10, Math.PI), new THREE.MeshBasicMaterial({ color: 9062970 }));
	mouth.position.set(0, .81, .4);
	mouth.rotation.x = Math.PI;
	g.add(mouth);
	g.userData.legL = legL;
	g.userData.legR = legR;
	g.userData.armL = armL;
	g.userData.armR = armR;
	g.userData.potLid = lid;
	g.userData.isFusionMerchant = true;
	g.userData.walkPhase = 0;
	return g;
}
/**
* 歩行アニメーション更新 (毎フレーム呼び出す)
* @param {THREE.Group} group
* @param {number} dt - デルタ秒
* @param {boolean} moving - 移動中かどうか
*/
/**
* スライム型の歩行 (2026/12/05 追加): 手足が無いので、体全体の上下動+
* スカッシュ(ぷにぷに)で歩きを表す。上下動は顔も含めた bodyGroup ごと、
* スカッシュは体メッシュだけに掛ける(共通基盤の呼吸は group.scale 側を
* 触るため、子メッシュへの変形とは競合しない)。
*/
function updateSlimeHeroWalk(group, dt, moving) {
	const u = group.userData;
	const body = u.slimeBody;
	const bodyGroup = u.slimeBodyGroup;
	if (!body || !bodyGroup) return;
	const BASE_SCALE_Y = .85;
	const exhausted = u.dashExhaustionUntil > performance.now();
	if (moving) {
		u.walkPhase = (u.walkPhase || 0) + dt * 10;
		const bounce = Math.abs(Math.sin(u.walkPhase));
		const squashAmt = exhausted ? .17 : .12;
		body.scale.y = BASE_SCALE_Y * (1 - bounce * squashAmt);
		body.scale.x = 1 + bounce * squashAmt * .7;
		body.scale.z = 1 + bounce * squashAmt * .7;
		bodyGroup.position.y = bounce * .07;
	} else {
		const k = Math.min(1, dt * 10);
		body.scale.y += (BASE_SCALE_Y - body.scale.y) * k;
		body.scale.x += (1 - body.scale.x) * k;
		body.scale.z += (1 - body.scale.z) * k;
		bodyGroup.position.y += (0 - bodyGroup.position.y) * k;
	}
	if (exhausted) {
		group.rotation.z = Math.sin(performance.now() * .009) * .025;
	}
}
/**
* ゴーレム型の歩行 (2026/12/06 追加: Phase 2): 脚が無いので、重い上下動
* (踏みしめるたびに体が沈む)+わずかな前傾と、太い腕のゆっくりした振りで
* 重さを表す。腕は肩支点のグループなので rotation.x で振れる。
*/
function updateGolemHeroWalk(group, dt, moving) {
	const u = group.userData;
	const bodyGroup = u.golemBodyGroup;
	if (!bodyGroup) return;
	const exhausted = u.dashExhaustionUntil > performance.now();
	const k = Math.min(1, dt * 8);
	if (moving) {
		u.walkPhase = (u.walkPhase || 0) + dt * 6.2;
		const stomp = Math.abs(Math.sin(u.walkPhase));
		bodyGroup.position.y = -stomp * .04;
		bodyGroup.rotation.x = .055 + stomp * .015;
		if (u.armL) u.armL.rotation.x = Math.sin(u.walkPhase) * .3;
		if (u.armR) u.armR.rotation.x = -Math.sin(u.walkPhase) * .3;
	} else {
		bodyGroup.position.y += (0 - bodyGroup.position.y) * k;
		bodyGroup.rotation.x += (0 - bodyGroup.rotation.x) * k;
		if (u.armL) u.armL.rotation.x += (0 - u.armL.rotation.x) * k;
		if (u.armR) u.armR.rotation.x += (0 - u.armR.rotation.x) * k;
	}
	if (exhausted) {
		group.rotation.z = Math.sin(performance.now() * .009) * .02;
		if (u.armL) u.armL.rotation.x = .28;
		if (u.armR) u.armR.rotation.x = .28;
	}
}
/**
* おばけ型の歩行 (2026/12/06 追加: Phase 3): 脚が無く浮いているので、
* 常時ふわりと浮き沈みし、移動中は上下動が少し大きくなって体がわずかに
* 傾く。腕は元モデルの「ゆらゆら揺れる腕」の作法で、rotation.z を
* 基準角度(∓0.5)のまわりに小さく揺らす。
*/
function updateGhostHeroWalk(group, dt, moving) {
	const u = group.userData;
	const bodyGroup = u.ghostBodyGroup;
	if (!bodyGroup) return;
	const base = typeof u.ghostFloatBase === "number" ? u.ghostFloatBase : .14;
	const t = performance.now() * .0016;
	const floatY = Math.sin(t * 1.7) * .04;
	if (moving) {
		u.walkPhase = (u.walkPhase || 0) + dt * 7;
		bodyGroup.position.y = base + floatY + Math.abs(Math.sin(u.walkPhase)) * .035;
		bodyGroup.rotation.z = Math.sin(u.walkPhase * .5) * .035;
	} else {
		bodyGroup.position.y = base + floatY;
		bodyGroup.rotation.z = Math.sin(t * 1.3) * .02;
	}
	const sway = Math.sin(t * 2.2) * .13;
	if (u.armL) u.armL.rotation.z = .5 + sway;
	if (u.armR) u.armR.rotation.z = -.5 + sway;
	if (u.dashExhaustionUntil > performance.now()) {
		bodyGroup.position.y = base - .05 + Math.sin(t * 1.7) * .02;
	}
}
function updateWalkAnimation(group, dt, moving) {
	if (group?.userData?.fieldHealMotionUntil > performance.now()) return;
	// 2026/12/05 追加: スライム型は手足が無いので、専用の上下動+スカッシュで歩く
	if (group && group.userData && group.userData.heroForm === "slime") {
		updateSlimeHeroWalk(group, dt, moving);
		return;
	}
	// 2026/12/06 追加: ゴーレム型は重い上下動+腕の振り、おばけ型は浮遊の上下動で歩く
	if (group && group.userData && group.userData.heroForm === "golem") {
		updateGolemHeroWalk(group, dt, moving);
		return;
	}
	if (group && group.userData && group.userData.heroForm === "ghost") {
		updateGhostHeroWalk(group, dt, moving);
		return;
	}
	// 2026/11/12 追加: 3Dモデルの主人公は、歩く/待機の動きを切り替えるだけ(手足は動きのデータが動かす)
	if (group && group.userData && group.userData.isBlockyHero) {
		if (typeof window.playBlockyHeroClip === "function") window.playBlockyHeroClip(group, moving ? "walk" : "idle", { loop: true });
		if (group.userData.dashExhaustionUntil > performance.now()) {
			const t = performance.now() * .012;
			group.rotation.z = Math.sin(t) * .035;
			group.scale.y = 1 + Math.sin(t * 1.35) * .025;
		} else {
			group.rotation.z *= .85;
			group.scale.y = 1;
		}
		return;
	}
	if (!group || !group.userData.legL) return;
	const u = group.userData;
	const exhausted = u.dashExhaustionUntil > performance.now();
	if (moving) {
		u.walkPhase += dt * 9;
		const swing = Math.sin(u.walkPhase) * .55;
		u.legL.rotation.x = swing;
		u.legR.rotation.x = -swing;
		u.armL.rotation.x = -swing * .8;
		u.armR.rotation.x = swing * .8;
	} else {
		u.legL.rotation.x *= .8;
		u.legR.rotation.x *= .8;
		u.armL.rotation.x *= .8;
		u.armR.rotation.x *= .8;
	}
	if (exhausted) {
		const breath = Math.sin(performance.now() * .012) * .18;
		u.armL.rotation.x = -.15 + breath;
		u.armR.rotation.x = -.15 - breath;
		if (u.headGroup) u.headGroup.rotation.x = .12 + Math.abs(breath) * .18;
		group.rotation.z = Math.sin(performance.now() * .009) * .025;
	}
}
function triggerDashExhaustion(group) {
	const target = group || window.player || window.islandPlayer;
	if (!target?.userData) return;
	target.userData.dashExhaustionUntil = performance.now() + 1400;
}
if (typeof window !== "undefined") window.triggerDashExhaustion = triggerDashExhaustion;
/** 宝箱操作用: 右手を伸ばす短い演出。金箱/証箱ではカメラを向いて大きくジャンプして喜ぶ。 */
function playChestOpenAnimation(chest, special) {
	const player = window.player;
	if (!player?.userData) return;
	if (!special && !player.userData.armR) return;
	// 2026/11/12 追加: 3Dモデルの主人公は、手を伸ばす動き(interact-right)も流す
	if (player.userData.isBlockyHero && typeof window.playBlockyHeroClip === "function") window.playBlockyHeroClip(player, "interact-right");
	const u = player.userData;
	if (u.chestOpenAnim?.rewardMesh?.parent) u.chestOpenAnim.rewardMesh.parent.remove(u.chestOpenAnim.rewardMesh);
	const currentY = player.rotation.y || 0;
	const targetY = special ? currentY + Math.PI : Math.atan2(chest.mesh.position.x - player.position.x, chest.mesh.position.z - player.position.z);
	// お宝は宝箱の上に浮かぶショーケース側で見せるため、手元には二重に出さない
	const rewardMesh = null;
	u.chestOpenAnim = {
		start: performance.now(),
		duration: special ? 1850 : 720,
		special,
		baseY: currentY,
		targetY,
		baseArmX: u.armR ? u.armR.rotation.x : 0,
		baseArmZ: u.armR ? u.armR.rotation.z : 0,
		rewardMesh,
		// 2026/12/06 追加: 金の宝箱・ボス報酬箱では「喜びモーション」にする。
		// ためてから1回大きくジャンプし、頂点で両腕を上げる (電波人間の動画が手本)。
		// 実際の動きは models-common.ts の chestOpenAnim 更新側で付ける。
		joy: special,
		basePosY: player.position.y,
		baseArmLX: u.armL ? u.armL.rotation.x : 0,
		baseArmLZ: u.armL ? u.armL.rotation.z : 0,
		baseLegLX: u.legL ? u.legL.rotation.x : 0,
		baseLegRX: u.legR ? u.legR.rotation.x : 0,
		baseHeadX: u.headGroup ? u.headGroup.rotation.x : 0,
		// 3Dモデルの主人公は、動きのデータが腕を上書きしないよう一時停止する (勝利ポーズと同じ作法)
		prevBlockyMixerPaused: u.blockyMixerPaused
	};
	if (special) {
		if (u.isBlockyHero) u.blockyMixerPaused = true;
		if (typeof window.setCharacterEmotion === "function") window.setCharacterEmotion(player, "happy", 1900);
	}
}
if (typeof window !== "undefined") window.playChestOpenAnimation = playChestOpenAnimation;
/** 報酬名は宝箱の上に浮かぶお宝のラベルへ出す (手元には二重に出さない)。 */
function setChestRewardShowcase(icon, name) {
	if (!name) return;
	if (typeof window.attachChestShowcaseLabel === "function") {
		window.attachChestShowcaseLabel(icon, name);
	}
}
if (typeof window !== "undefined") window.setChestRewardShowcase = setChestRewardShowcase;
