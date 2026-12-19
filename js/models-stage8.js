/* =========================================================
models-stage8.js — ステージ8(パン屋さんの島)専用モンスター
2026/08/11: models.js(4499行)から分割
========================================================= */
/* ===========================================================
ステージ8(パン屋さんの島)専用モンスター (2026/08/06 追加)
雑魚5種+ボス1種。テーマは「パン」。きつね色〜黄金色主体の、
これまでにない柔らかい配色でシリーズにアクセントをつける。
=========================================================== */
/** くるくるクロワッサン (火属性) */
function buildCroissantSwirl() {
	const g = new THREE.Group();
	const doughMat = new THREE.MeshStandardMaterial({
		color: 0xe0a850,
		flatShading: true,
		roughness: .75
	});
	// 三日月型(トーラスの一部)を少しひねって重ね、層になったクロワッサンを表現
	const layers = [
		0,
		.08,
		.16
	];
	layers.forEach((yOff, i) => {
		const layer = new THREE.Mesh(new THREE.TorusGeometry(.3 - i * .03, .13 - i * .01, 8, 14, Math.PI * 1.5), doughMat);
		layer.rotation.x = Math.PI / 2;
		layer.rotation.z = i * .4;
		layer.position.y = .32 + yOff;
		layer.castShadow = true;
		g.add(layer);
	});
	// 焼き色の筋(層の切れ目)
	const lineMat = new THREE.MeshStandardMaterial({
		color: 9064992,
		flatShading: true,
		roughness: .5
	});
	for (let i = 0; i < 5; i++) {
		const t = i / 4;
		const angle = t * Math.PI * 1.5;
		const line = new THREE.Mesh(new THREE.BoxGeometry(.05, .02, .16), lineMat);
		line.position.set(Math.cos(angle) * .3, .5, Math.sin(angle) * .3);
		line.rotation.y = angle;
		g.add(line);
	}
	// 目・ほっぺ
	const eyeMat = new THREE.MeshBasicMaterial({ color: 3809296 });
	[-.1, .14].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.04, 8, 8), eyeMat);
		eye.position.set(ex, .42, .4);
		g.add(eye);
	});
	const blush = new THREE.MeshBasicMaterial({
		color: 0xff9070,
		transparent: true,
		opacity: .5
	});
	const cheek = new THREE.Mesh(new THREE.CircleGeometry(.045, 10), blush);
	cheek.position.set(.02, .36, .43);
	g.add(cheek);
	return g;
}
function buildCroissantSwirlEvolved() {
	const g = buildCroissantSwirl();
	addAuraRing(g, 0xff8a2a, .02, .5);
	return g;
}
/** メロンパンぼうや (光属性) */
function buildMelonPanBoy() {
	const g = new THREE.Group();
	const doughMat = new THREE.MeshStandardMaterial({
		color: 0xf0d888,
		flatShading: true,
		roughness: .8
	});
	const body = new THREE.Mesh(new THREE.SphereGeometry(.36, 14, 12), doughMat);
	body.position.y = .38;
	body.castShadow = true;
	g.add(body);
	// クッキー生地の網目模様
	const gridMat = new THREE.MeshStandardMaterial({
		color: 0xc89a50,
		flatShading: true,
		roughness: .6
	});
	for (let i = -2; i <= 2; i++) {
		const line1 = new THREE.Mesh(new THREE.TorusGeometry(.37, .012, 4, 12, Math.PI * .7), gridMat);
		line1.rotation.set(Math.PI / 2, 0, i * .35);
		line1.position.y = .38;
		g.add(line1);
	}
	// 目・ほっぺ(かわいい坊やの顔)
	const eyeMat = new THREE.MeshBasicMaterial({ color: 3811856 });
	[-.13, .13].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 8), eyeMat);
		eye.position.set(ex, .42, .32);
		g.add(eye);
	});
	const blush = new THREE.MeshBasicMaterial({
		color: 0xff9ab0,
		transparent: true,
		opacity: .6
	});
	[-.22, .22].forEach((ex) => {
		const cheek = new THREE.Mesh(new THREE.CircleGeometry(.05, 10), blush);
		cheek.position.set(ex, .35, .3);
		cheek.rotation.y = ex < 0 ? -.6 : .6;
		g.add(cheek);
	});
	return g;
}
function buildMelonPanBoyEvolved() {
	const g = buildMelonPanBoy();
	addAuraRing(g, 0xffe060, .02, .45);
	return g;
}
/** あんぱん地蔵 (闇属性) */
function buildAnpanJizo() {
	const g = new THREE.Group();
	const doughMat = new THREE.MeshStandardMaterial({
		color: 9067054,
		flatShading: true,
		roughness: .75
	});
	// どっしり構えた丸型(お地蔵さんの座り姿をイメージし、少し縦につぶれた球)
	const body = new THREE.Mesh(new THREE.SphereGeometry(.4, 14, 12), doughMat);
	body.scale.set(1, .85, 1);
	body.position.y = .34;
	body.castShadow = true;
	g.add(body);
	// へそのごま(黒ごま)
	const sesameMat = new THREE.MeshBasicMaterial({ color: 1708552 });
	const sesame = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 8), sesameMat);
	sesame.position.set(0, .58, .32);
	g.add(sesame);
	// 手を合わせているような小さな前脚(地蔵らしい静かな佇まい)
	const armMat = new THREE.MeshStandardMaterial({
		color: 9067054,
		flatShading: true,
		roughness: .75
	});
	const arms = new THREE.Mesh(new THREE.SphereGeometry(.1, 8, 8), armMat);
	arms.position.set(0, .22, .3);
	g.add(arms);
	// 目(伏し目がちで穏やかな表情。2026/12/17 修正・夜間点検:
	// 薄箱で見えなかったため、伏し目の形のまま大きくする)
	const eyeMat = new THREE.MeshBasicMaterial({ color: 1707525 });
	[-.13, .13].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.BoxGeometry(.1, .032, .02), eyeMat);
		// 法衣の帯(sculpt側のトーラス、y=0.35前後)に隠れないよう帯より上へ出す
		eye.position.set(ex, .47, .355);
		eye.rotation.z = ex < 0 ? -.18 : .18;
		g.add(eye);
	});
	return g;
}
function buildAnpanJizoEvolved() {
	const g = buildAnpanJizo();
	addAuraRing(g, 9060320, .02, .5);
	return g;
}
/** くいしんぼうバゲット (自然属性) */
function buildGluttonBaguette() {
	const g = new THREE.Group();
	const doughMat = new THREE.MeshStandardMaterial({
		color: 0xd8a858,
		flatShading: true,
		roughness: .8
	});
	const body = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, .85, 10), doughMat);
	body.rotation.z = Math.PI / 2;
	body.position.y = .4;
	body.castShadow = true;
	g.add(body);
	// 丸めた先端
	[-.42, .42].forEach((x) => {
		const cap = new THREE.Mesh(new THREE.SphereGeometry(.14, 8, 8), doughMat);
		cap.position.set(x, .4, 0);
		g.add(cap);
	});
	// クープ(斜めの切れ込み)
	const cutMat = new THREE.MeshStandardMaterial({
		color: 6961688,
		flatShading: true,
		roughness: .5
	});
	// 2026/12/03 修正(du): 長い切れ込みは真ん中が体の中に埋まるので、短くして上面に載せる。
	for (let i = -1; i <= 1; i++) {
		const cut = new THREE.Mesh(new THREE.BoxGeometry(.05, .02, .12), cutMat);
		cut.position.set(i * .24, .53, .02);
		cut.rotation.y = .5;
		cut.rotation.x = -.15;
		g.add(cut);
	}
	// 大きく開けた口(食いしんぼう感)
	const mouthMat = new THREE.MeshBasicMaterial({ color: 4856336 });
	const mouth = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 8), mouthMat);
	mouth.scale.set(1, .8, .6);
	mouth.position.set(.35, .32, .1);
	g.add(mouth);
	// 目(ぎらぎら食い意地の張った目)
	const eyeMat = new THREE.MeshBasicMaterial({ color: 1707525 });
	[.28, .42].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.04, 8, 8), eyeMat);
		eye.position.set(ex, .5, .1);
		g.add(eye);
	});
	return g;
}
function buildGluttonBaguetteEvolved() {
	const g = buildGluttonBaguette();
	addAuraRing(g, 4889674, .02, .55);
	return g;
}
/** プレッツェルの騎士 (水属性) */
function buildPretzelKnight() {
	const g = new THREE.Group();
	const doughMat = new THREE.MeshStandardMaterial({
		color: 9065e3,
		flatShading: true,
		roughness: .7
	});
	// プレッツェルの結び目を、2つの輪が交差する形で表現(鎧の胴体として使う)
	const loopL = new THREE.Mesh(new THREE.TorusGeometry(.2, .075, 8, 14), doughMat);
	loopL.position.set(-.13, .42, 0);
	loopL.rotation.y = .5;
	loopL.castShadow = true;
	g.add(loopL);
	const loopR = new THREE.Mesh(new THREE.TorusGeometry(.2, .075, 8, 14), doughMat);
	loopR.position.set(.13, .42, 0);
	loopR.rotation.y = -.5;
	loopR.castShadow = true;
	g.add(loopR);
	// 交差部分の結び目
	const knot = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 10), doughMat);
	knot.position.set(0, .6, .05);
	g.add(knot);
	// 岩塩の粒(鎧の装飾のように散らす)
	const saltMat = new THREE.MeshStandardMaterial({
		color: 0xf5f5f0,
		flatShading: true,
		roughness: .3
	});
	for (let i = 0; i < 10; i++) {
		const salt = new THREE.Mesh(new THREE.BoxGeometry(.025, .025, .025), saltMat);
		const angle = Math.random() * Math.PI * 2;
		const r = .15 + Math.random() * .15;
		salt.position.set(Math.cos(angle) * r, .35 + Math.random() * .3, Math.sin(angle) * r * .6 + .1);
		salt.rotation.set(Math.random(), Math.random(), Math.random());
		g.add(salt);
	}
	// 目(結び目の上、騎士らしく凛々しい)
	const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
	[-.06, .06].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.ConeGeometry(.035, .02, 3), eyeMat);
		eye.position.set(ex, .62, .15);
		eye.rotation.x = Math.PI / 2;
		g.add(eye);
	});
	return g;
}
function buildPretzelKnightEvolved() {
	const g = buildPretzelKnight();
	addAuraRing(g, 4172031, .02, .55);
	return g;
}
/** 大あくびフランスパン将軍 (ステージ8ボス。火属性) */
function buildYawningBaguetteGeneral(opts = {}) {
	const g = new THREE.Group();
	const doughMat = new THREE.MeshStandardMaterial({
		color: 0xc8944a,
		flatShading: true,
		roughness: .78
	});
	const body = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, 1.5, 12), doughMat);
	body.rotation.z = Math.PI / 2;
	body.position.y = .65;
	body.castShadow = true;
	g.add(body);
	[-.75, .75].forEach((x) => {
		const cap = new THREE.Mesh(new THREE.SphereGeometry(.32, 10, 10), doughMat);
		cap.position.set(x, .65, 0);
		g.add(cap);
	});
	// 編み込みのクープ模様
	const cutMat = new THREE.MeshStandardMaterial({
		color: 8014368,
		flatShading: true,
		roughness: .5
	});
	// 2026/12/03 修正(du): 長い切れ込みは真ん中が体の中に埋まるので、短くして上面に載せる。
	for (let i = -3; i <= 3; i++) {
		const cut = new THREE.Mesh(new THREE.BoxGeometry(.08, .03, .16), cutMat);
		cut.position.set(i * .18, .95, .03);
		cut.rotation.y = .5;
		cut.rotation.x = -.15;
		g.add(cut);
	}
	// 肩章(将軍の格。クープ模様の房飾りをイメージ)
	const epauletMat = new THREE.MeshStandardMaterial({
		color: 0xffd85a,
		flatShading: true,
		roughness: .4
	});
	[-.7, .7].forEach((x) => {
		const epaulet = new THREE.Mesh(new THREE.SphereGeometry(.14, 8, 8), epauletMat);
		epaulet.position.set(x, .94, 0);
		g.add(epaulet);
	});
	// 大あくびの口(名前の通り、大きく開いた口)
	const mouthMat = new THREE.MeshBasicMaterial({ color: 3806216 });
	const mouth = new THREE.Mesh(new THREE.SphereGeometry(.22, 10, 10), mouthMat);
	mouth.scale.set(1, 1.3, .7);
	mouth.position.set(.6, .55, .25);
	g.add(mouth);
	const tongueMat = new THREE.MeshStandardMaterial({
		color: 0xd85a6a,
		flatShading: true
	});
	const tongue = new THREE.Mesh(new THREE.SphereGeometry(.12, 8, 8), tongueMat);
	tongue.scale.set(1, .5, .8);
	tongue.position.set(.6, .42, .3);
	g.add(tongue);
	// 湯気
	const steamMat = new THREE.MeshBasicMaterial({
		color: 0xffffff,
		transparent: true,
		opacity: .3
	});
	for (let i = 0; i < 3; i++) {
		const steam = new THREE.Mesh(new THREE.SphereGeometry(.08, 6, 6), steamMat);
		steam.position.set(.55 + i * .05, .85 + i * .08, .2);
		g.add(steam);
	}
	// 目 (2026/08/04パターン踏襲: なかまになったら落ち着いた色にする。あくび中でうっすら閉じ気味)
	const eyeMat = new THREE.MeshBasicMaterial({ color: opts.ally ? 5913112 : 0xffe030 });
	eyeMat.userData = { preserveBossEyeColor: !opts.ally };
	[.35, .5].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.BoxGeometry(.09, .02, .02), eyeMat);
		eye.position.set(ex, .85, .28);
		g.add(eye);
	});
	return g;
}
function buildYawningBaguetteGeneralEvolved(opts = {}) {
	const g = buildYawningBaguetteGeneral(opts);
	addAuraRing(g, 0xffa030, .02, 1.2);
	return g;
}
/* ---------------------------------------------------------
ステージ8 マップ装飾: 焼きたてパンのかご (2026/08/13 追加)
「各ステージの風景をもっと生かしてほしい」との要望を受け、これまで
松明以外に何も装飾がなかったパン屋さんの島の迷路に、テーマに合わせた
小道具を追加。当たり判定なしの純粋な見た目オブジェクト
(装飾岩/装飾木/岩礁と同じ「非衝突の飾り」という扱い)
--------------------------------------------------------- */
function buildBreadBasketDecor(x, z) {
	const g = new THREE.Group();
	const basketMat = new THREE.MeshStandardMaterial({
		color: 9067048,
		flatShading: true,
		roughness: .9
	});
	const basket = new THREE.Mesh(new THREE.CylinderGeometry(.32, .24, .28, 10), basketMat);
	basket.position.y = .14;
	basket.castShadow = true;
	g.add(basket);
	// かごの中のパン(丸パン数個+バゲット1本を無作為に盛る)
	const doughMat = new THREE.MeshStandardMaterial({
		color: 0xe0a850,
		flatShading: true,
		roughness: .7
	});
	const rollCount = 3 + Math.floor(Math.random() * 3);
	for (let i = 0; i < rollCount; i++) {
		const roll = new THREE.Mesh(new THREE.SphereGeometry(.12, 8, 8), doughMat);
		const angle = i / rollCount * Math.PI * 2 + Math.random() * .4;
		roll.position.set(Math.cos(angle) * .14, .32, Math.sin(angle) * .14);
		roll.scale.y = .8;
		roll.castShadow = true;
		g.add(roll);
	}
	if (Math.random() < .6) {
		const baguetteMat = new THREE.MeshStandardMaterial({
			color: 0xc88838,
			flatShading: true,
			roughness: .7
		});
		const baguette = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .5, 8), baguetteMat);
		baguette.rotation.z = Math.PI / 2;
		baguette.rotation.y = Math.random() * Math.PI;
		baguette.position.y = .34;
		baguette.castShadow = true;
		g.add(baguette);
	}
	g.position.set(x, 0, z);
	g.rotation.y = Math.random() * Math.PI * 2;
	return g;
}
/** 積まれた小麦粉の袋(かごとは別配置で使う、地面に置いた雰囲気を出す) */
function buildFlourSackDecor(x, z) {
	const g = new THREE.Group();
	const sackMat = new THREE.MeshStandardMaterial({
		color: 0xf0e4c8,
		flatShading: true,
		roughness: .95
	});
	const sizes = [.34, .28];
	let y = 0;
	sizes.forEach((s) => {
		const sack = new THREE.Mesh(new THREE.SphereGeometry(s, 8, 6), sackMat);
		sack.scale.set(1, .7, 1);
		y += s * .6;
		sack.position.y = y;
		sack.castShadow = true;
		g.add(sack);
		y += s * .5;
	});
	// 袋の口を結んだ紐
	const ropeMat = new THREE.MeshStandardMaterial({
		color: 9067048,
		flatShading: true
	});
	const rope = new THREE.Mesh(new THREE.TorusGeometry(.1, .02, 6, 10), ropeMat);
	rope.position.y = y - sizes[sizes.length - 1] * .3;
	rope.rotation.x = Math.PI / 2;
	g.add(rope);
	g.position.set(x, 0, z);
	g.rotation.y = Math.random() * Math.PI * 2;
	return g;
}
