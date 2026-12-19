/* =========================================================
models-stage6.js — ステージ6(魚介のしま)専用モンスター
2026/08/11: models.js(4499行)から分割
========================================================= */
/* ===========================================================
ステージ6(魚介のしま)専用モンスター (2026/08/04 追加)
雑魚5種+ボス1種。テーマは「お寿司・海の幸」。
=========================================================== */
/** さけにぎり坊や (水属性) */
function buildSakeNigiriKid() {
	const g = new THREE.Group();
	// しゃり(ごはん)
	const riceMat = new THREE.MeshStandardMaterial({
		color: 0xfff6e0,
		flatShading: true,
		roughness: .9
	});
	const rice = new THREE.Mesh(new THREE.BoxGeometry(.62, .36, .4), riceMat);
	rice.position.y = .3;
	rice.castShadow = true;
	g.add(rice);
	// 米つぶ感(小さい球を散らす)
	const grainMat = new THREE.MeshStandardMaterial({
		color: 0xffffff,
		flatShading: true
	});
	for (let i = 0; i < 8; i++) {
		const grain = new THREE.Mesh(new THREE.SphereGeometry(.035, 5, 5), grainMat);
		grain.position.set((Math.random() - .5) * .5, .14 + Math.random() * .3, (Math.random() - .5) * .32);
		g.add(grain);
	}
	// サーモン(切り身)
	const salmonMat = new THREE.MeshStandardMaterial({
		color: 0xff8f6a,
		flatShading: true,
		roughness: .6
	});
	const salmon = new THREE.Mesh(new THREE.BoxGeometry(.6, .22, .42), salmonMat);
	salmon.position.y = .55;
	salmon.castShadow = true;
	g.add(salmon);
	// 脂のすじ
	const fatMat = new THREE.MeshBasicMaterial({ color: 0xffe0d0 });
	for (let i = 0; i < 3; i++) {
		const stripe = new THREE.Mesh(new THREE.BoxGeometry(.5, .02, .03), fatMat);
		stripe.position.set(0, .6, -.14 + i * .13);
		stripe.rotation.y = .3;
		g.add(stripe);
	}
	// のり(帯)
	const noriMat = new THREE.MeshStandardMaterial({
		color: 1714714,
		flatShading: true
	});
	const nori = new THREE.Mesh(new THREE.BoxGeometry(.66, .14, .46), noriMat);
	nori.position.y = .42;
	g.add(nori);
	// 目
	const eyeMat = new THREE.MeshBasicMaterial({ color: 1710618 });
	[-.15, .15].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 8), eyeMat);
		eye.position.set(ex, .58, .22);
		g.add(eye);
	});
	// ほっぺ
	const blush = new THREE.MeshBasicMaterial({
		color: 0xff9090,
		transparent: true,
		opacity: .6
	});
	[-.26, .26].forEach((ex) => {
		const cheek = new THREE.Mesh(new THREE.CircleGeometry(.05, 10), blush);
		cheek.position.set(ex, .52, .21);
		cheek.rotation.y = ex < 0 ? -.6 : .6;
		g.add(cheek);
	});
	return g;
}
function buildSakeNigiriKidEvolved() {
	const g = buildSakeNigiriKid();
	// 2026/12/17 修正: サーモンの橙のままだった切り身を淡いピンクへ寄せる。
	// 2026/12/19 改名: 進化名はねぎとろ巻き坊や(形・数値・手足なしは不変)。
	g.traverse((o) => {
		if (!o || !o.isMesh || !o.material || !o.material.color) return;
		const hex = o.material.color.getHex();
		if (hex === 0xff8f6a || hex === 0xf27e62) {
			o.material = o.material.clone();
			o.material.color.setHex(0xf7b8c4);
		}
	});
	addAuraRing(g, 4172031, .02, .45);
	const crown = new THREE.Mesh(new THREE.ConeGeometry(.08, .14, 5), new THREE.MeshStandardMaterial({
		color: 0xffcf5a,
		flatShading: true
	}));
	crown.position.set(0, .74, 0);
	g.add(crown);
	return g;
}
/** たこやき一舟ボンバー (火属性) */
function buildTakoyakiBomber() {
	const g = new THREE.Group();
	const bodyMat = new THREE.MeshStandardMaterial({
		color: 0xc98a3e,
		flatShading: true,
		roughness: .6
	});
	const body = new THREE.Mesh(new THREE.SphereGeometry(.42, 14, 12), bodyMat);
	body.position.y = .42;
	body.castShadow = true;
	g.add(body);
	// ソースのつや
	const sauceMat = new THREE.MeshStandardMaterial({
		color: 5909008,
		flatShading: true,
		roughness: .3
	});
	const sauceCap = new THREE.Mesh(new THREE.SphereGeometry(.43, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2.2), sauceMat);
	sauceCap.position.y = .5;
	g.add(sauceCap);
	// マヨのジグザグ
	const mayoMat = new THREE.MeshBasicMaterial({ color: 0xfff2d8 });
	for (let i = 0; i < 4; i++) {
		const drip = new THREE.Mesh(new THREE.BoxGeometry(.06, .02, .28), mayoMat);
		drip.position.set(-.24 + i * .16, .68, 0);
		drip.rotation.y = Math.PI / 2;
		g.add(drip);
	}
	// かつおぶし(ゆらゆら揺れる小片)
	const flakeMat = new THREE.MeshStandardMaterial({
		color: 0xe8c890,
		flatShading: true,
		side: THREE.DoubleSide
	});
	const flakes = [];
	for (let i = 0; i < 5; i++) {
		const flake = new THREE.Mesh(new THREE.PlaneGeometry(.09, .14), flakeMat);
		const angle = i / 5 * Math.PI * 2;
		flake.position.set(Math.cos(angle) * .12, .78, Math.sin(angle) * .12);
		flake.rotation.x = -.3;
		flakes.push(flake);
		g.add(flake);
	}
	g.userData.flakes = flakes;
	// 導火線(ボンバーらしさ)
	const fuseMat = new THREE.MeshStandardMaterial({
		color: 3811866,
		flatShading: true
	});
	const fuse = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .16, 6), fuseMat);
	fuse.position.set(0, .88, 0);
	g.add(fuse);
	const spark = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffd040 }));
	spark.position.set(0, .97, 0);
	g.add(spark);
	// 目
	const eyeMat = new THREE.MeshBasicMaterial({ color: 1708040 });
	[-.13, .13].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 8), eyeMat);
		eye.position.set(ex, .44, .38);
		g.add(eye);
	});
	return g;
}
function buildTakoyakiBomberEvolved() {
	const g = buildTakoyakiBomber();
	addAuraRing(g, 0xff8020, .02, .5);
	return g;
}
/** まぐろ一太刀 (闇属性) */
function buildMaguroIttachi() {
	const g = new THREE.Group();
	const bodyMat = new THREE.MeshStandardMaterial({
		color: 0xd6304a,
		flatShading: true,
		roughness: .55
	});
	const body = new THREE.Mesh(new THREE.BoxGeometry(.52, .68, .34), bodyMat);
	body.position.y = .5;
	body.castShadow = true;
	g.add(body);
	// 大トロの霜降り模様
	const fatMat = new THREE.MeshBasicMaterial({ color: 0xffb0b8 });
	for (let i = 0; i < 5; i++) {
		const marble = new THREE.Mesh(new THREE.BoxGeometry(.4, .02, .02), fatMat);
		marble.position.set(0, .28 + i * .11, .175);
		marble.rotation.z = (Math.random() - .5) * .5;
		g.add(marble);
	}
	// はちまき
	const bandMat = new THREE.MeshStandardMaterial({
		color: 0xf0f0f0,
		flatShading: true
	});
	const band = new THREE.Mesh(new THREE.BoxGeometry(.56, .1, .36), bandMat);
	band.position.y = .86;
	g.add(band);
	const bandDot = new THREE.Mesh(new THREE.CircleGeometry(.05, 10), new THREE.MeshBasicMaterial({ color: 0xc8362a }));
	bandDot.position.set(0, .86, .185);
	g.add(bandDot);
	// 刀(一太刀の名の通り、小さな刃を構える)
	// 2026/12/09 修正(夜間監査): 刀を柄の軸で回るグループにし、武器パーツとして明示登録する。
	// 以前は個別メッシュのためパーツ登録で拾われず、刀だけ体に固定されていた。
	const bladeMat = new THREE.MeshStandardMaterial({
		color: 0xd8e0e8,
		flatShading: true,
		metalness: .3,
		roughness: .3
	});
	const katana = new THREE.Group();
	katana.position.set(.24, .32, .1);
	katana.rotation.z = -.9;
	const blade = new THREE.Mesh(new THREE.ConeGeometry(.045, .55, 4), bladeMat);
	blade.position.set(0, .32, 0);
	katana.add(blade);
	const hilt = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .16, 6), new THREE.MeshStandardMaterial({
		color: 3810328,
		flatShading: true
	}));
	katana.add(hilt);
	g.add(katana);
	g.userData.weaponMesh = katana;
	g.userData.weaponKind = "sword";
	// 目(鋭い三角)
	const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
	[-.14, .14].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.ConeGeometry(.05, .03, 3), eyeMat);
		eye.position.set(ex, .62, .175);
		eye.rotation.x = Math.PI / 2;
		eye.rotation.z = ex < 0 ? .4 : -.4;
		g.add(eye);
	});
	return g;
}
function buildMaguroIttachiEvolved() {
	const g = buildMaguroIttachi();
	addAuraRing(g, 9060320, .02, .6);
	return g;
}
/** えびフライ兵士 (火属性) */
function buildEbiFrySoldier() {
	const g = new THREE.Group();
	const bodyMat = new THREE.MeshStandardMaterial({
		color: 0xe8b860,
		flatShading: true,
		roughness: .85
	});
	// えびの丸まった体をトーラスの一部で表現
	const body = new THREE.Mesh(new THREE.TorusGeometry(.34, .19, 10, 16, Math.PI * 1.3), bodyMat);
	body.rotation.x = Math.PI / 2;
	body.rotation.z = .3;
	body.position.y = .5;
	body.castShadow = true;
	g.add(body);
	// 衣のツブツブ
	const crumbMat = new THREE.MeshStandardMaterial({
		color: 0xf0d090,
		flatShading: true
	});
	for (let i = 0; i < 10; i++) {
		const crumb = new THREE.Mesh(new THREE.SphereGeometry(.03, 5, 5), crumbMat);
		const t = Math.random() * Math.PI * 1.3;
		crumb.position.set(Math.cos(t) * .34, .5 + Math.sin(t) * .34, (Math.random() - .5) * .3);
		g.add(crumb);
	}
	// しっぽ(尾びれ)
	const tailMat = new THREE.MeshStandardMaterial({
		color: 0xd8443a,
		flatShading: true
	});
	const tail = new THREE.Mesh(new THREE.ConeGeometry(.14, .2, 4), tailMat);
	tail.position.set(.36, .18, 0);
	tail.rotation.z = 1.6;
	g.add(tail);
	// 兵士のかぶと
	const helmMat = new THREE.MeshStandardMaterial({
		color: 9079440,
		flatShading: true,
		metalness: .4,
		roughness: .4
	});
	const helm = new THREE.Mesh(new THREE.SphereGeometry(.18, 10, 8, 0, Math.PI * 2, 0, Math.PI / 1.8), helmMat);
	helm.position.set(-.3, .78, 0);
	g.add(helm);
	const spike = new THREE.Mesh(new THREE.ConeGeometry(.04, .14, 5), helmMat);
	spike.position.set(-.3, .95, 0);
	g.add(spike);
	// 目と口(2026/12/17 修正・夜間点検: 目が小さく兜下の左端で顔が読めなかった。
	// 目を大きくして前面へ並べ、小さな口を足す)
	const eyeMat = new THREE.MeshBasicMaterial({ color: 1708040 });
	[-.37, -.23].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.055, 10, 10), eyeMat);
		eye.position.set(ex, .715, .19);
		g.add(eye);
		const hi = new THREE.Mesh(new THREE.SphereGeometry(.018, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
		hi.position.set(ex + .018, .735, .235);
		g.add(hi);
	});
	const mouth = new THREE.Mesh(new THREE.TorusGeometry(.055, .016, 8, 16, Math.PI), eyeMat);
	// 体は寝かせたトーラスで前面が z=0.35 前後まで出るため、口はその前に置く
	mouth.position.set(-.3, .63, .42);
	mouth.rotation.z = Math.PI;
	g.add(mouth);
	return g;
}
function buildEbiFrySoldierEvolved() {
	const g = buildEbiFrySoldier();
	addAuraRing(g, 0xff8020, .02, .5);
	return g;
}
/** いくらの大群 (自然属性、複数の粒が群れているタイプ) */
function buildIkuraSwarm() {
	const g = new THREE.Group();
	const eggMat = new THREE.MeshStandardMaterial({
		color: 0xff7a2a,
		flatShading: true,
		roughness: .25,
		transparent: true,
		opacity: .92
	});
	const positions = [
		[
			0,
			.32,
			0,
			.22
		],
		[
			-.26,
			.42,
			.1,
			.16
		],
		[
			.26,
			.4,
			-.08,
			.17
		],
		[
			-.15,
			.6,
			-.15,
			.14
		],
		[
			.18,
			.62,
			.12,
			.15
		],
		[
			0,
			.78,
			0,
			.12
		]
	];
	positions.forEach(([x, y, z, r]) => {
		const egg = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 10), eggMat);
		egg.position.set(x, y, z);
		egg.castShadow = true;
		g.add(egg);
		// ハイライト(つや)
		const hl = new THREE.Mesh(new THREE.SphereGeometry(r * .28, 6, 6), new THREE.MeshBasicMaterial({
			color: 0xffe0b0,
			transparent: true,
			opacity: .8
		}));
		hl.position.set(x - r * .35, y + r * .35, z + r * .6);
		g.add(hl);
	});
	// リーダー格の一番大きな粒に顔をつける
	const eyeMat = new THREE.MeshBasicMaterial({ color: 6957584 });
	[-.07, .07].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.028, 8, 8), eyeMat);
		eye.position.set(ex, .35, .2);
		g.add(eye);
	});
	return g;
}
function buildIkuraSwarmEvolved() {
	const g = buildIkuraSwarm();
	// 2026/12/17 修正(見た目と名前の点検): 進化名は金いくらなのに通常の橙のままだった。
	// 粒の色を金色へ寄せる(形・数値・手足なしは不変)。
	g.traverse((o) => {
		if (!o || !o.isMesh || !o.material || !o.material.color) return;
		if (o.material.color.getHex() === 0xff7a2a) {
			o.material = o.material.clone();
			o.material.color.setHex(0xffc93a);
		}
	});
	addAuraRing(g, 0xffc93a, .02, .55);
	return g;
}
/** うに大王 (ステージ6ボス。水属性) */
function buildUniKing(opts = {}) {
	const g = new THREE.Group();
	const bodyMat = new THREE.MeshStandardMaterial({
		color: 2365488,
		flatShading: true,
		roughness: .6
	});
	const body = new THREE.Mesh(new THREE.SphereGeometry(.62, 16, 14), bodyMat);
	body.position.y = .72;
	body.castShadow = true;
	g.add(body);
	// とげ(スパイク)を全方位に生やす
	// 2026/08/16 修正(たくあんたく報告): 「ふぐみたいに全身からもっと出して」との要望で、
	// 本数を26→52本に倍増。さらに完全ランダム配置だと偏り・すき間ができやすいため、
	// フィボナッチ球面分布(黄金角で均等に点を散らす手法)に変更し、密度ムラなく
	// ぎっしり生えているように見せる。
	const spikeMat = new THREE.MeshStandardMaterial({
		color: 1182232,
		flatShading: true
	});
	const SPIKE_COUNT = 52;
	const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
	for (let i = 0; i < SPIKE_COUNT; i++) {
		const t = (i + .5) / SPIKE_COUNT;
		const yFrac = 1 - 2 * t;
		const radiusAtY = Math.sqrt(1 - yFrac * yFrac);
		const theta = GOLDEN_ANGLE * i;
		const dir = new THREE.Vector3(Math.cos(theta) * radiusAtY, yFrac, Math.sin(theta) * radiusAtY);
		const len = .24 + Math.random() * .16;
		const spike = new THREE.Mesh(new THREE.ConeGeometry(.04, len, 5), spikeMat);
		spike.position.copy(dir.clone().multiplyScalar(.6));
		spike.position.y += .72;
		spike.lookAt(dir.clone().multiplyScalar(2).add(new THREE.Vector3(0, .72, 0)));
		spike.rotateX(Math.PI / 2);
		g.add(spike);
	}
	// 王冠のとげ(頭頂に大きめ5本)
	const crownMat = new THREE.MeshStandardMaterial({
		color: 0xffcf3a,
		flatShading: true
	});
	for (let i = 0; i < 5; i++) {
		const angle = i / 5 * Math.PI * 2;
		const cSpike = new THREE.Mesh(new THREE.ConeGeometry(.05, .3, 5), crownMat);
		cSpike.position.set(Math.cos(angle) * .18, 1.28, Math.sin(angle) * .18);
		g.add(cSpike);
	}
	// 目 (2026/08/04: なかまになった後は落ち着いた色にする)
	const eyeMat = new THREE.MeshBasicMaterial({ color: opts.ally ? 2759226 : 0xffc94d });
	eyeMat.userData = { preserveBossEyeColor: !opts.ally };
	[-.2, .2].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.08, 10, 10), eyeMat);
		eye.position.set(ex, .78, .56);
		g.add(eye);
		const hl = new THREE.Mesh(new THREE.SphereGeometry(.025, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
		hl.position.set(ex + .025, .81, .6);
		g.add(hl);
	});
	// 口
	const mouth = new THREE.Mesh(new THREE.TorusGeometry(.09, .02, 6, 12, Math.PI), new THREE.MeshBasicMaterial({ color: 5902384 }));
	mouth.position.set(0, .58, .61);
	mouth.rotation.x = Math.PI;
	g.add(mouth);
	return g;
}
function buildUniKingEvolved(opts = {}) {
	const g = buildUniKing(opts);
	addAuraRing(g, 0xff2050, .02, 1.1);
	return g;
}
/** あおカニ大王 (イベント105「魚のうらみ」ボス。水属性) 2026/12/09 追加:
*  食べられた魚たちのうらみが集まって生まれた、大きな目玉の魚の王。
*  丸い魚体・尾びれ・背びれの王冠・怒り眉の大きな目で「魚の王」を表す。 */
function buildGyoroKing(opts = {}) {
	const g = new THREE.Group();
	const bodyMat = new THREE.MeshStandardMaterial({
		color: 4161438,
		flatShading: true,
		roughness: .5
	});
	const bellyMat = new THREE.MeshStandardMaterial({
		color: 0xd8ecf4,
		flatShading: true,
		roughness: .6
	});
	const finMat = new THREE.MeshStandardMaterial({
		color: 2909052,
		flatShading: true,
		roughness: .55
	});
	const crownMat = new THREE.MeshStandardMaterial({
		color: 0xf2c94c,
		flatShading: true,
		metalness: .35,
		roughness: .35
	});
	// 魚体(横に長い楕円)
	const body = new THREE.Mesh(new THREE.SphereGeometry(.55, 10, 8), bodyMat);
	body.scale.set(1.25, .85, .7);
	body.position.y = .62;
	body.castShadow = true;
	g.add(body);
	// 腹(白い楕円を少し前に)
	const belly = new THREE.Mesh(new THREE.SphereGeometry(.46, 10, 8), bellyMat);
	belly.scale.set(1.05, .62, .55);
	belly.position.set(0, .46, .14);
	g.add(belly);
	// 尾びれ
	const tail = new THREE.Mesh(new THREE.ConeGeometry(.3, .55, 4), finMat);
	tail.scale.set(1, 1, .25);
	tail.position.set(-.78, .66, 0);
	tail.rotation.z = Math.PI / 2;
	tail.castShadow = true;
	g.add(tail);
	// 背びれの王冠(3つの金色のとげ)
	[
		-.18,
		0,
		.18
	].forEach((fx, i) => {
		const spike = new THREE.Mesh(new THREE.ConeGeometry(.07, i === 1 ? .3 : .22, 5), crownMat);
		spike.position.set(fx, 1.12, 0);
		spike.castShadow = true;
		g.add(spike);
	});
	// 胸びれ
	[-1, 1].forEach((side) => {
		const fin = new THREE.Mesh(new THREE.ConeGeometry(.14, .34, 4), finMat);
		fin.scale.set(1, 1, .3);
		fin.position.set(side * .52, .42, .18);
		fin.rotation.z = side * .9;
		g.add(fin);
	});
	// 大きな目(白目+黒目+怒り眉)
	const eyeWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
	const eyeBlack = new THREE.MeshBasicMaterial({ color: 1318954 });
	const browMat = new THREE.MeshStandardMaterial({
		color: 1521738,
		flatShading: true
	});
	[-.2, .2].forEach((ex, i) => {
		const white = new THREE.Mesh(new THREE.SphereGeometry(.11, 8, 6), eyeWhite);
		white.position.set(ex, .78, .36);
		g.add(white);
		const pupil = new THREE.Mesh(new THREE.SphereGeometry(.055, 8, 6), eyeBlack);
		pupil.position.set(ex, .78, .45);
		g.add(pupil);
		const brow = new THREE.Mesh(new THREE.BoxGeometry(.2, .045, .04), browMat);
		brow.position.set(ex, .93, .4);
		brow.rotation.z = i === 0 ? -.45 : .45;
		g.add(brow);
	});
	// 口(への字)
	const mouth = new THREE.Mesh(new THREE.BoxGeometry(.22, .035, .03), browMat);
	mouth.position.set(0, .5, .42);
	g.add(mouth);
	// 泡
	const bubbleMat = new THREE.MeshBasicMaterial({
		color: 0xbfe8f8,
		transparent: true,
		opacity: .75
	});
	[
		[
			.34,
			.98,
			.3,
			.05
		],
		[
			.44,
			1.1,
			.24,
			.035
		],
		[
			-.4,
			1.04,
			.26,
			.04
		]
	].forEach((b) => {
		const bubble = new THREE.Mesh(new THREE.SphereGeometry(b[3], 8, 6), bubbleMat);
		bubble.position.set(b[0], b[1], b[2]);
		g.add(bubble);
	});
	return g;
}
/** 深海のあおカニ大王(進化形): 深い色と光る目 */
function buildGyoroKingEvolved(opts = {}) {
	const g = buildGyoroKing(opts);
	g.traverse((o) => {
		if (o && o.material && o.material.color && o.material.color.getHex && o.material.color.getHex() === 4161438) {
			o.material = o.material.clone();
			o.material.color.setHex(1985118);
		}
	});
	addAuraRing(g, 0x9fd8e8, .02, 1.1);
	return g;
}
