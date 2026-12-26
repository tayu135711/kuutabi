/* =========================================================
models-stage9.js — ステージ9(カニロードの城)専用モンスター
2026/08/11: models.js(4499行)から分割
========================================================= */
/* ===========================================================
ステージ9(カニロードの城)専用モンスター (2026/08/06 追加)
食べ物テーマから離れ、城・玉座の重々しい雰囲気に合わせて
甲冑をまとった衛兵風のデザインにしている。ゲート連続の
ボスラッシュ構成(カニ衛兵隊長×3→タケオ→カニロード)。
=========================================================== */
/** カニ衛兵隊長・壱 (闇属性、盾のような大きなハサミを構える) */
function buildCrabGuardOne(opts = {}) {
	const g = new THREE.Group();
	const shellMat = new THREE.MeshStandardMaterial({
		color: 3811400,
		flatShading: true,
		roughness: .6
	});
	const shell = new THREE.Mesh(new THREE.SphereGeometry(.5, 14, 10, 0, Math.PI * 2, 0, Math.PI * .6), shellMat);
	shell.rotation.x = Math.PI;
	shell.position.y = .68;
	shell.castShadow = true;
	g.add(shell);
	// 甲冑の縁取り
	const trimMat = new THREE.MeshStandardMaterial({
		color: 9071146,
		flatShading: true,
		metalness: .3,
		roughness: .4
	});
	const trim = new THREE.Mesh(new THREE.TorusGeometry(.5, .035, 6, 16), trimMat);
	trim.rotation.x = Math.PI / 2;
	trim.position.y = .42;
	g.add(trim);
	// 盾のようなハサミ(左)
	const shieldClawMat = new THREE.MeshStandardMaterial({
		color: 5912680,
		flatShading: true,
		roughness: .5
	});
	const shieldClaw = new THREE.Mesh(new THREE.CylinderGeometry(.28, .32, .1, 8, 1, false, 0, Math.PI * 1.4), shieldClawMat);
	shieldClaw.rotation.x = Math.PI / 2;
	shieldClaw.position.set(-.55, .55, .15);
	shieldClaw.rotation.z = .3;
	g.add(shieldClaw);
	// 槍のようなハサミ(右)
	const spearClaw = new THREE.Mesh(new THREE.ConeGeometry(.12, .55, 6), shieldClawMat);
	spearClaw.position.set(.5, .6, .25);
	spearClaw.rotation.z = -.6;
	g.add(spearClaw);
	// 脚
	const legMat = new THREE.MeshStandardMaterial({
		color: 2759736,
		flatShading: true
	});
	const builtInLegs = [];
	for (let i = 0; i < 4; i++) {
		const side = i < 2 ? -1 : 1;
		const leg = new THREE.Mesh(new THREE.CylinderGeometry(.04, .03, .4, 5), legMat);
		leg.position.set(side * .4, .28, i % 2 === 0 ? -.15 : .15);
		leg.rotation.z = side * .6;
		g.add(leg);
		builtInLegs.push(leg);
	}
	// 2026/12/03 追加(dg): この脚はモデル内蔵のもの。ensureModelArmNodes が同じ場所に
	// もう1組の脚を付けないよう、userData に登録する(トレーナーモデルと同じ決まり)。
	g.userData.legL = builtInLegs[0];
	g.userData.legR = builtInLegs[2];
	// 目(2026/12/16 委任判断: 敵ボスの目は金色。味方は落ち着いた色)
	const eyeMat = new THREE.MeshBasicMaterial({ color: opts.ally ? 2763306 : 0xffc94d });
	eyeMat.userData = { preserveBossEyeColor: !opts.ally };
	[-.12, .12].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.065, 8, 8), eyeMat);
		eye.position.set(ex, .76, .48);
		g.add(eye);
	});
	return g;
}
function buildCrabGuardOneEvolved(opts = {}) {
	const g = buildCrabGuardOne(opts);
	addAuraRing(g, 9060320, .02, .5);
	return g;
}
/** カニ衛兵隊長・弐 (水属性、双子の槍ハサミ) */
function buildCrabGuardTwo() {
	const g = new THREE.Group();
	const shellMat = new THREE.MeshStandardMaterial({
		color: 1981018,
		flatShading: true,
		roughness: .55
	});
	const shell = new THREE.Mesh(new THREE.SphereGeometry(.5, 14, 10, 0, Math.PI * 2, 0, Math.PI * .6), shellMat);
	shell.rotation.x = Math.PI;
	shell.position.y = .68;
	shell.castShadow = true;
	g.add(shell);
	const trimMat = new THREE.MeshStandardMaterial({
		color: 9071146,
		flatShading: true,
		metalness: .3,
		roughness: .4
	});
	const trim = new THREE.Mesh(new THREE.TorusGeometry(.5, .035, 6, 16), trimMat);
	trim.rotation.x = Math.PI / 2;
	trim.position.y = .42;
	g.add(trim);
	// 双子の槍ハサミ
	const clawMat = new THREE.MeshStandardMaterial({
		color: 2775688,
		flatShading: true,
		roughness: .5
	});
	[-.55, .55].forEach((x) => {
		const spear = new THREE.Mesh(new THREE.ConeGeometry(.1, .6, 6), clawMat);
		spear.position.set(x, .62, .28);
		spear.rotation.z = x < 0 ? .5 : -.5;
		g.add(spear);
	});
	const legMat = new THREE.MeshStandardMaterial({
		color: 1321540,
		flatShading: true
	});
	const builtInLegs = [];
	for (let i = 0; i < 4; i++) {
		const side = i < 2 ? -1 : 1;
		const leg = new THREE.Mesh(new THREE.CylinderGeometry(.04, .03, .4, 5), legMat);
		leg.position.set(side * .4, .28, i % 2 === 0 ? -.15 : .15);
		leg.rotation.z = side * .6;
		g.add(leg);
		builtInLegs.push(leg);
	}
	// 2026/12/03 追加(dg): この脚はモデル内蔵のもの。ensureModelArmNodes が同じ場所に
	// もう1組の脚を付けないよう、userData に登録する(トレーナーモデルと同じ決まり)。
	g.userData.legL = builtInLegs[0];
	g.userData.legR = builtInLegs[2];
	// 目(水属性らしく、静かな青)
	const eyeMat = new THREE.MeshBasicMaterial({ color: 5294335 });
	[-.12, .12].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.065, 8, 8), eyeMat);
		eye.position.set(ex, .76, .48);
		g.add(eye);
	});
	return g;
}
function buildCrabGuardTwoEvolved() {
	const g = buildCrabGuardTwo();
	addAuraRing(g, 4172031, .02, .5);
	return g;
}
/** カニ衛兵隊長・参 (自然属性、背中に旗指物を掲げる伝令兼衛兵) */
function buildCrabGuardThree() {
	const g = new THREE.Group();
	const shellMat = new THREE.MeshStandardMaterial({
		color: 1985068,
		flatShading: true,
		roughness: .6
	});
	const shell = new THREE.Mesh(new THREE.SphereGeometry(.5, 14, 10, 0, Math.PI * 2, 0, Math.PI * .6), shellMat);
	shell.rotation.x = Math.PI;
	shell.position.y = .68;
	shell.castShadow = true;
	g.add(shell);
	const trimMat = new THREE.MeshStandardMaterial({
		color: 9071146,
		flatShading: true,
		metalness: .3,
		roughness: .4
	});
	const trim = new THREE.Mesh(new THREE.TorusGeometry(.5, .035, 6, 16), trimMat);
	trim.rotation.x = Math.PI / 2;
	trim.position.y = .42;
	g.add(trim);
	// 旗指物(背中の柱+旗布)
	const poleMat = new THREE.MeshStandardMaterial({
		color: 4861976,
		flatShading: true
	});
	const pole = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .7, 6), poleMat);
	pole.position.set(0, 1, -.2);
	g.add(pole);
	const flagMat = new THREE.MeshStandardMaterial({
		color: 2783802,
		flatShading: true,
		side: THREE.DoubleSide
	});
	const flag = new THREE.Mesh(new THREE.PlaneGeometry(.32, .4), flagMat);
	flag.position.set(.16, 1.12, -.2);
	g.add(flag);
	// 通常のハサミ
	const clawMat = new THREE.MeshStandardMaterial({
		color: 2775610,
		flatShading: true,
		roughness: .5
	});
	[-.5, .5].forEach((x) => {
		const claw = new THREE.Mesh(new THREE.SphereGeometry(.16, 8, 8), clawMat);
		claw.position.set(x, .55, .3);
		g.add(claw);
	});
	const legMat = new THREE.MeshStandardMaterial({
		color: 1325600,
		flatShading: true
	});
	const builtInLegs = [];
	for (let i = 0; i < 4; i++) {
		const side = i < 2 ? -1 : 1;
		const leg = new THREE.Mesh(new THREE.CylinderGeometry(.04, .03, .4, 5), legMat);
		leg.position.set(side * .4, .28, i % 2 === 0 ? -.15 : .15);
		leg.rotation.z = side * .6;
		g.add(leg);
		builtInLegs.push(leg);
	}
	// 2026/12/03 追加(dg): この脚はモデル内蔵のもの。ensureModelArmNodes が同じ場所に
	// もう1組の脚を付けないよう、userData に登録する(トレーナーモデルと同じ決まり)。
	g.userData.legL = builtInLegs[0];
	g.userData.legR = builtInLegs[2];
	// 目(自然属性らしく、穏やかな黄緑)
	const eyeMat = new THREE.MeshBasicMaterial({ color: 0xa0e050 });
	[-.12, .12].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.065, 8, 8), eyeMat);
		eye.position.set(ex, .76, .48);
		g.add(eye);
	});
	return g;
}
function buildCrabGuardThreeEvolved() {
	const g = buildCrabGuardThree();
	addAuraRing(g, 4889674, .02, .5);
	return g;
}
/** カニロード (ステージ9ボス。闇属性。城の玉座に君臨する王) */
function buildCrabLord(opts = {}) {
	const g = new THREE.Group();
	const shellMat = new THREE.MeshStandardMaterial({
		color: 4853808,
		flatShading: true,
		roughness: .55
	});
	const shell = new THREE.Mesh(new THREE.SphereGeometry(.82, 16, 12, 0, Math.PI * 2, 0, Math.PI * .62), shellMat);
	shell.rotation.x = Math.PI;
	shell.position.y = .98;
	shell.castShadow = true;
	g.add(shell);
	// 甲羅の金の縁取り(王らしい豪華さ)
	const goldMat = new THREE.MeshStandardMaterial({
		color: 0xe0b23a,
		flatShading: true,
		metalness: .4,
		roughness: .3
	});
	const trim = new THREE.Mesh(new THREE.TorusGeometry(.82, .05, 8, 20), goldMat);
	trim.rotation.x = Math.PI / 2;
	trim.position.y = .58;
	g.add(trim);
	// マント(背後に垂れる布)
	const capeMat = new THREE.MeshStandardMaterial({
		color: 2755098,
		flatShading: true,
		side: THREE.DoubleSide
	});
	const cape = new THREE.Mesh(new THREE.PlaneGeometry(.9, 1.1), capeMat);
	cape.position.set(0, .5, -.5);
	cape.rotation.x = .25;
	g.add(cape);
	// 王冠
	const crownMat = new THREE.MeshStandardMaterial({
		color: 0xe0b23a,
		flatShading: true,
		metalness: .4,
		roughness: .3
	});
	const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(.34, .38, .16, 10), crownMat);
	crownBase.position.y = 1.5;
	g.add(crownBase);
	for (let i = 0; i < 5; i++) {
		const angle = i / 5 * Math.PI * 2;
		const spike = new THREE.Mesh(new THREE.ConeGeometry(.06, .22, 5), crownMat);
		spike.position.set(Math.cos(angle) * .3, 1.68, Math.sin(angle) * .3);
		g.add(spike);
	}
	// 巨大な両ハサミ
	const clawMat = new THREE.MeshStandardMaterial({
		color: 6953016,
		flatShading: true,
		roughness: .5
	});
	[-.9, .9].forEach((x) => {
		const claw = new THREE.Mesh(new THREE.SphereGeometry(.32, 10, 10), clawMat);
		claw.position.set(x, .85, .3);
		claw.scale.set(1.2, .8, 1);
		g.add(claw);
		const pincer = new THREE.Mesh(new THREE.ConeGeometry(.12, .4, 6), clawMat);
		pincer.position.set(x * 1.15, .85, .65);
		pincer.rotation.x = Math.PI / 2;
		g.add(pincer);
	});
	// 脚(太く重厚に)
	const legMat = new THREE.MeshStandardMaterial({
		color: 3804194,
		flatShading: true
	});
	const builtInLegs = [];
	for (let i = 0; i < 6; i++) {
		const side = i < 3 ? -1 : 1;
		const leg = new THREE.Mesh(new THREE.CylinderGeometry(.07, .05, .6, 6), legMat);
		leg.position.set(side * .62, .35, (i % 3 - 1) * .28);
		leg.rotation.z = side * .55;
		leg.castShadow = true;
		g.add(leg);
		builtInLegs.push(leg);
	}
	// 2026/12/03 追加(dg): この脚はモデル内蔵のもの。ensureModelArmNodes が同じ場所に
	// もう1組の脚を付けないよう、userData に登録する(トレーナーモデルと同じ決まり)。
	g.userData.legL = builtInLegs[0];
	g.userData.legR = builtInLegs[3];
	// 目 (2026/08/04パターン踏襲: なかまになったら落ち着いた色にする)
	const eyeMat = new THREE.MeshBasicMaterial({ color: opts.ally ? 4855856 : 0xffc94d });
	eyeMat.userData = { preserveBossEyeColor: !opts.ally };
	[-.2, .2].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 10), eyeMat);
		eye.position.set(ex, 1.05, .8);
		g.add(eye);
		const hl = new THREE.Mesh(new THREE.SphereGeometry(.028, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
		hl.position.set(ex + .035, 1.09, .85);
		g.add(hl);
	});
	return g;
}
function buildCrabLordEvolved(opts = {}) {
	const g = buildCrabLord(opts);
	addAuraRing(g, 0xff2040, .02, 1.3);
	return g;
}
/* ---------------------------------------------------------
ステージ9 マップ装飾: 玉座の間の石柱・垂れ幕 (2026/08/13 追加)
「各ステージの風景をもっと生かしてほしい」との要望を受け、これまで
壁と松明だけで何も装飾がなかったカニロードの城アリーナに、重厚な
玉座の間らしい柱と旗を追加。当たり判定なしの純粋な見た目オブジェクト
--------------------------------------------------------- */
function buildThroneRoomPillar() {
	const g = new THREE.Group();
	const stoneMat = new THREE.MeshStandardMaterial({
		color: 4735570,
		flatShading: true,
		roughness: .85
	});
	const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.3, .36, 3.2, 8), stoneMat);
	shaft.position.y = 1.6;
	shaft.castShadow = true;
	g.add(shaft);
	const capMat = new THREE.MeshStandardMaterial({
		color: 5919848,
		flatShading: true,
		roughness: .8
	});
	const base = new THREE.Mesh(new THREE.BoxGeometry(.8, .3, .8), capMat);
	base.position.y = .15;
	g.add(base);
	const cap = new THREE.Mesh(new THREE.BoxGeometry(.7, .25, .7), capMat);
	cap.position.y = 3.3;
	g.add(cap);
	// 深紅の垂れ幕(カニロードの色)
	const bannerMat = new THREE.MeshStandardMaterial({
		color: 9113118,
		flatShading: true,
		roughness: .7,
		side: THREE.DoubleSide
	});
	const banner = new THREE.Mesh(new THREE.PlaneGeometry(.5, 1.6), bannerMat);
	banner.position.set(0, 2, .38);
	g.add(banner);
	// 垂れ幕の縁の金の房飾り
	const goldMat = new THREE.MeshStandardMaterial({
		color: 0xc9962b,
		flatShading: true
	});
	const trim = new THREE.Mesh(new THREE.BoxGeometry(.5, .06, .02), goldMat);
	trim.position.set(0, 1.22, .39);
	g.add(trim);
	return g;
}
/** アリーナの四隅寄りに石柱+垂れ幕を配置する(壁際、通路の中心は空けたまま) */
function scatterThroneRoomPillars(half) {
	const inset = half * .72;
	const positions = [
		[inset, inset],
		[-inset, inset],
		[inset, -inset],
		[-inset, -inset]
	];
	positions.forEach(([x, z]) => {
		const pillar = buildThroneRoomPillar();
		pillar.position.set(x, 0, z);
		pillar.lookAt(0, 0, 0);
		// 2026/12/11 修正(実機報告): 石柱に当たり判定が無く通り抜けられていた。
		// 迷路の飾りと同じ安全な障害物候補として登録する(到達可能性は機構側で守る)。
		pillar.userData = pillar.userData || {};
		pillar.userData.mazePropObstacleCandidate = true;
		scene.add(pillar);
		stageDecorations.push(pillar);
	});
}
