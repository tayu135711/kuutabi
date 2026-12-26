/* =========================================================
models-stage1.js — ステージ1(ケーキのしま)専用モンスター + ボス(きのこの大魔王)
2026/08/11: models.js(4499行)から分割
========================================================= */
/* ---------------------------------------------------------
敵キャラクター (食べ物モチーフ)
--------------------------------------------------------- */
/** チョコドロップ */
function buildChocoGhost() {
	const g = new THREE.Group();
	// 高級感のあるつやつやチョコレートマテリアル
	const bodyMat = new THREE.MeshStandardMaterial({
		color: 4334350,
		roughness: .25,
		metalness: .08,
		flatShading: true
	});
	const body = new THREE.Mesh(new THREE.SphereGeometry(.6, 16, 12), bodyMat);
	body.scale.set(1, 1.15, 1);
	body.position.y = .6;
	body.castShadow = true;
	g.add(body);
	// とろ〜り垂れるチョコドリップ
	const dripMat = new THREE.MeshStandardMaterial({
		color: 3020295,
		roughness: .2,
		metalness: .1,
		flatShading: true
	});
	const dripCount = 7;
	for (let i = 0; i < dripCount; i++) {
		const angle = i / dripCount * Math.PI * 2;
		const dripLen = .22 + i % 3 * .06;
		const drip = new THREE.Mesh(new THREE.ConeGeometry(.09, dripLen, 6), dripMat);
		drip.position.set(Math.cos(angle) * .52, .12, Math.sin(angle) * .52);
		drip.rotation.x = Math.PI;
		drip.castShadow = true;
		g.add(drip);
	}
	// 表情: つぶらな瞳とキラキラハイライト
	const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
	const pupilMat = new THREE.MeshBasicMaterial({ color: 1710618 });
	const hlMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
	[-.18, .18].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.CircleGeometry(.11, 12), eyeMat);
		eye.position.set(ex, .66, .57);
		g.add(eye);
		const pupil = new THREE.Mesh(new THREE.CircleGeometry(.055, 10), pupilMat);
		pupil.position.set(ex, .64, .585);
		g.add(pupil);
		const hl = new THREE.Mesh(new THREE.CircleGeometry(.02, 8), hlMat);
		hl.position.set(ex + .025, .665, .588);
		g.add(hl);
	});
	// ほっぺのチーク
	const blush = new THREE.MeshBasicMaterial({
		color: 0xff9ab0,
		transparent: true,
		opacity: .6
	});
	[-.34, .34].forEach((ex) => {
		const cheek = new THREE.Mesh(new THREE.CircleGeometry(.09, 12), blush);
		cheek.position.set(ex, .55, .55);
		cheek.rotation.y = ex < 0 ? -.55 : .55;
		g.add(cheek);
	});
	// 頭のチェリー (つややかな実とヘタ)
	const cherryMat = new THREE.MeshStandardMaterial({
		color: 0xd61e38,
		roughness: .15,
		metalness: .1
	});
	const cherry = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 10), cherryMat);
	cherry.position.set(0, 1.28, 0);
	cherry.castShadow = true;
	g.add(cherry);
	const stemMat = new THREE.MeshStandardMaterial({
		color: 4026400,
		roughness: .6
	});
	const stem = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .14, 4), stemMat);
	stem.position.set(.03, 1.4, 0);
	stem.rotation.z = -.3;
	g.add(stem);
	// 2026/12/09 変更: 丸い球状のキャラは手足なし(ユーザー指示)。内蔵の腕を外した。
	// チョコのつやハイライト
	const shine = new THREE.Mesh(new THREE.SphereGeometry(.12, 8, 8), new THREE.MeshBasicMaterial({
		color: 0xffffff,
		transparent: true,
		opacity: .4
	}));
	shine.position.set(-.24, .86, .48);
	g.add(shine);
	return g;
}
/** バースデーケーキ王 */
function buildCakeKing() {
	const g = new THREE.Group();
	const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(.75, .8, .45, 14), new THREE.MeshStandardMaterial({
		color: 0xf6dfc4,
		flatShading: true
	}));
	tier1.position.y = .225;
	tier1.castShadow = true;
	const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(.55, .6, .4, 14), new THREE.MeshStandardMaterial({
		color: 0xf4c6d0,
		flatShading: true
	}));
	tier2.position.y = .65;
	tier2.castShadow = true;
	const tier3 = new THREE.Mesh(new THREE.CylinderGeometry(.38, .42, .35, 14), new THREE.MeshStandardMaterial({
		color: 0xffffff,
		flatShading: true
	}));
	tier3.position.y = 1.02;
	tier3.castShadow = true;
	g.add(tier1, tier2, tier3);
	const crown = new THREE.Mesh(new THREE.TorusGeometry(.3, .06, 8, 16), new THREE.MeshStandardMaterial({
		color: 0xe0b83a,
		metalness: .3,
		roughness: .4
	}));
	crown.rotation.x = Math.PI / 2;
	crown.position.y = 1.28;
	crown.castShadow = true;
	g.add(crown);
	const cherry = new THREE.Mesh(new THREE.SphereGeometry(.13, 8, 8), new THREE.MeshStandardMaterial({ color: 0xc42840 }));
	cherry.position.y = 1.44;
	g.add(cherry);
	for (let i = 0; i < 3; i++) {
		const angle = i / 3 * Math.PI * 2;
		const candle = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .22, 6), new THREE.MeshStandardMaterial({ color: 0xffffff }));
		candle.position.set(Math.cos(angle) * .2, 1.2, Math.sin(angle) * .2);
		g.add(candle);
		const flame = new THREE.Mesh(new THREE.ConeGeometry(.03, .08, 6), new THREE.MeshBasicMaterial({ color: 0xffb020 }));
		flame.position.set(Math.cos(angle) * .2, 1.35, Math.sin(angle) * .2);
		g.add(flame);
	}
	// 目 (2026/07/28 修正: 大きなキラキラ目+ハイライトに変更してかわいさアップ。
	// 「への字口」の威厳のある表情はそのまま残した)
	const eyeMat = new THREE.MeshBasicMaterial({ color: 2763306 });
	const highlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
	[-.19, .19].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.085, 10, 10), eyeMat);
		eye.position.set(ex, .7, .62);
		g.add(eye);
		const hl1 = new THREE.Mesh(new THREE.SphereGeometry(.028, 6, 6), highlightMat);
		hl1.position.set(ex + .025, .73, .68);
		g.add(hl1);
		const hl2 = new THREE.Mesh(new THREE.SphereGeometry(.014, 6, 6), highlightMat);
		hl2.position.set(ex - .02, .67, .68);
		g.add(hl2);
	});
	// ほっぺの赤み (2026/07/28 追加)
	const blush = new THREE.MeshBasicMaterial({
		color: 0xff9ab0,
		transparent: true,
		opacity: .55
	});
	[-.36, .36].forEach((ex) => {
		const cheek = new THREE.Mesh(new THREE.CircleGeometry(.09, 12), blush);
		cheek.position.set(ex, .6, .58);
		cheek.rotation.y = ex < 0 ? -.55 : .55;
		g.add(cheek);
	});
	// 口 (王らしい威厳のある「への字口」, 2026/07/25 デザイン強化)
	const mouth = new THREE.Mesh(new THREE.BoxGeometry(.16, .03, .02), new THREE.MeshStandardMaterial({ color: 8010282 }));
	mouth.position.set(0, .56, .6);
	g.add(mouth);
	// アイシングの垂れ (層と層の間からとろけるクリーム, 2026/07/25 追加)
	const icingMat = new THREE.MeshStandardMaterial({
		color: 0xfff6e8,
		flatShading: true
	});
	for (let i = 0; i < 6; i++) {
		const angle = i / 6 * Math.PI * 2;
		const drip = new THREE.Mesh(new THREE.ConeGeometry(.06, .16, 6), icingMat);
		drip.position.set(Math.cos(angle) * .56, .4, Math.sin(angle) * .56);
		drip.rotation.x = Math.PI;
		g.add(drip);
	}
	return g;
}
/** ドーナツリング */
function buildDonutRing() {
	const g = new THREE.Group();
	const donut = new THREE.Mesh(new THREE.TorusGeometry(.42, .22, 10, 20), new THREE.MeshStandardMaterial({
		color: 0xe8a0c0,
		flatShading: true
	}));
	donut.rotation.x = Math.PI / 2;
	donut.position.y = .45;
	donut.castShadow = true;
	g.add(donut);
	const sprinkleColors = [
		0xffe45e,
		6215423,
		8115834,
		0xff6f91,
		0xffffff
	];
	for (let i = 0; i < 14; i++) {
		const angle = Math.random() * Math.PI * 2;
		const radius = .24 + Math.random() * .36;
		const spr = new THREE.Mesh(new THREE.CylinderGeometry(.024, .024, .09, 5), new THREE.MeshStandardMaterial({ color: sprinkleColors[i % sprinkleColors.length] }));
		spr.position.set(Math.cos(angle) * radius, .58 + Math.random() * .06, Math.sin(angle) * radius);
		spr.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
		g.add(spr);
	}
	// 目 (2026/07/28 修正: 大きなキラキラ目+ハイライトに変更)
	const eyeMat = new THREE.MeshBasicMaterial({ color: 2763306 });
	const highlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
	[-.13, .13].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.062, 10, 10), eyeMat);
		eye.position.set(ex, .46, .61);
		g.add(eye);
		const hl1 = new THREE.Mesh(new THREE.SphereGeometry(.02, 6, 6), highlightMat);
		hl1.position.set(ex + .016, .48, .66);
		g.add(hl1);
		const hl2 = new THREE.Mesh(new THREE.SphereGeometry(.01, 6, 6), highlightMat);
		hl2.position.set(ex - .014, .43, .66);
		g.add(hl2);
	});
	// ほっぺの赤み (2026/07/28 追加)
	const blush = new THREE.MeshBasicMaterial({
		color: 0xff9ab0,
		transparent: true,
		opacity: .55
	});
	[-.26, .26].forEach((ex) => {
		const cheek = new THREE.Mesh(new THREE.CircleGeometry(.065, 12), blush);
		cheek.position.set(ex, .38, .56);
		cheek.rotation.y = ex < 0 ? -.55 : .55;
		g.add(cheek);
	});
	// 口 (ぱくっと開けた元気な口, 2026/07/25 デザイン強化)
	const mouth = new THREE.Mesh(new THREE.CircleGeometry(.058, 12), new THREE.MeshStandardMaterial({ color: 8003632 }));
	mouth.position.set(0, .32, .6);
	g.add(mouth);
	// 焼き目のグラデーション風の焦げ目 (ドーナツらしい質感の強化)
	const glazeSpotMat = new THREE.MeshStandardMaterial({
		color: 0xb8557a,
		flatShading: true
	});
	for (let i = 0; i < 5; i++) {
		const angle = Math.random() * Math.PI * 2;
		const radius = .26 + Math.random() * .28;
		const spot = new THREE.Mesh(new THREE.CircleGeometry(.04 + Math.random() * .025, 8), glazeSpotMat);
		spot.position.set(Math.cos(angle) * radius, .61 + Math.random() * .05, Math.sin(angle) * radius);
		spot.lookAt(spot.position.x * 2, 3, spot.position.z * 2);
		g.add(spot);
	}
	return g;
}
/** いちごタルト姫 */
/**
* いちごタルト姫
* (2026/07/28 修正: 「もっとかわいく」との要望を受けて、目を大きなキラキラ目+
*  ハイライトに変更し、ほっぺの赤みを追加。クラウンベリーは変えず、
*  お姫様らしいシルエットは維持した)
*/
function buildTartPrincess() {
	const g = new THREE.Group();
	const crust = new THREE.Mesh(new THREE.CylinderGeometry(.65, .7, .22, 14), new THREE.MeshStandardMaterial({
		color: 0xd9a066,
		flatShading: true
	}));
	crust.position.y = .11;
	crust.castShadow = true;
	g.add(crust);
	const cream = new THREE.Mesh(new THREE.SphereGeometry(.5, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({
		color: 0xfff6e8,
		flatShading: true
	}));
	cream.position.y = .22;
	cream.castShadow = true;
	g.add(cream);
	const berryMat = new THREE.MeshStandardMaterial({
		color: 0xd6304a,
		flatShading: true
	});
	for (let i = 0; i < 6; i++) {
		const angle = i / 6 * Math.PI * 2;
		const berry = new THREE.Mesh(new THREE.ConeGeometry(.11, .22, 8), berryMat);
		berry.position.set(Math.cos(angle) * .28, .55, Math.sin(angle) * .28);
		berry.rotation.x = Math.PI;
		berry.castShadow = true;
		g.add(berry);
	}
	const crownBerry = new THREE.Mesh(new THREE.ConeGeometry(.1, .2, 8), berryMat);
	crownBerry.position.y = .72;
	crownBerry.rotation.x = Math.PI;
	g.add(crownBerry);
	// ほっぺの赤み (2026/07/28 追加)
	const blush = new THREE.MeshBasicMaterial({
		color: 0xff8aa0,
		transparent: true,
		opacity: .8
	});
	[-.34, .34].forEach((ex) => {
		const cheek = new THREE.Mesh(new THREE.CircleGeometry(.075, 12), blush);
		cheek.position.set(ex, .28, .37);
		cheek.rotation.y = ex < 0 ? -.55 : .55;
		g.add(cheek);
	});
	// 目 (2026/07/28 修正: 大きなキラキラ目+ハイライト2つに変更)
	const eyeMat = new THREE.MeshBasicMaterial({ color: 2763306 });
	const highlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
	[-.17, .17].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.075, 10, 10), eyeMat);
		eye.position.set(ex, .33, .44);
		g.add(eye);
		const hl1 = new THREE.Mesh(new THREE.SphereGeometry(.026, 6, 6), highlightMat);
		hl1.position.set(ex + .022, .36, .49);
		g.add(hl1);
		const hl2 = new THREE.Mesh(new THREE.SphereGeometry(.013, 6, 6), highlightMat);
		hl2.position.set(ex - .018, .3, .5);
		g.add(hl2);
	});
	// 口 (お姫様らしい小さな笑顔, 2026/07/25 デザイン強化)
	const mouth = new THREE.Mesh(new THREE.TorusGeometry(.055, .018, 6, 10, Math.PI), new THREE.MeshStandardMaterial({ color: 0xa8384a }));
	mouth.position.set(0, .24, .5);
	mouth.rotation.z = Math.PI;
	g.add(mouth);
	// クリームのツヤ (瑞々しさを出すハイライト)
	const shine = new THREE.Mesh(new THREE.SphereGeometry(.1, 8, 8), new THREE.MeshBasicMaterial({
		color: 0xffffff,
		transparent: true,
		opacity: .5
	}));
	shine.position.set(-.18, .42, .34);
	g.add(shine);
	return g;
}
/* ---------------------------------------------------------
ENEMY_TYPES — 全敵キャラクターのマスタデータ
(build関数を参照するため models.js 末尾に定義)
--------------------------------------------------------- */
/** 抹茶ロール (自然属性) */
function buildMatchaRoll() {
	const g = new THREE.Group();
	const rollMat = new THREE.MeshStandardMaterial({
		color: 4881471,
		flatShading: true
	});
	const roll = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, .4, 16), rollMat);
	roll.rotation.x = Math.PI / 2;
	roll.position.y = .6;
	roll.castShadow = true;
	g.add(roll);
	const creamMat = new THREE.MeshStandardMaterial({
		color: 0xfffcf0,
		flatShading: true
	});
	const innerRoll = new THREE.Mesh(new THREE.CylinderGeometry(.48, .48, .41, 16), creamMat);
	innerRoll.rotation.x = Math.PI / 2;
	innerRoll.position.y = .6;
	g.add(innerRoll);
	const spiralMat = new THREE.MeshStandardMaterial({
		color: 4881471,
		flatShading: true
	});
	// 2026/12/17 修正(全キャラ顔点検): 渦の四角(中心x=0.1・一辺0.15)が
	// 右目の中心(x=0.16)と重なり、目が四角に食い込んで半分隠れて見えた。
	// 四角を小さくして中央(x=0)へ寄せ、目・口と重ならないようにする。
	const spiral = new THREE.Mesh(new THREE.BoxGeometry(.12, .12, .42), spiralMat);
	spiral.position.set(0, .62, 0);
	g.add(spiral);
	// 目 (2026/07/28 修正: 大きなキラキラ目+ハイライトに変更)
	const eyeMat = new THREE.MeshBasicMaterial({ color: 2763306 });
	const highlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
	[-.16, .16].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 10), eyeMat);
		eye.position.set(ex, .61, .24);
		g.add(eye);
		const hl1 = new THREE.Mesh(new THREE.SphereGeometry(.022, 6, 6), highlightMat);
		hl1.position.set(ex + .02, .64, .29);
		g.add(hl1);
		const hl2 = new THREE.Mesh(new THREE.SphereGeometry(.011, 6, 6), highlightMat);
		hl2.position.set(ex - .016, .58, .29);
		g.add(hl2);
	});
	// 口 (2026/07/28 追加: 今まで無かったのでにっこり口を追加)
	const mouth = new THREE.Mesh(new THREE.TorusGeometry(.045, .012, 6, 10, Math.PI), new THREE.MeshBasicMaterial({ color: 3103272 }));
	mouth.position.set(0, .5, .21);
	mouth.rotation.x = Math.PI;
	g.add(mouth);
	// ほっぺの赤み (2026/07/28 追加)
	const blush = new THREE.MeshBasicMaterial({
		color: 0xff9ab0,
		transparent: true,
		opacity: .55
	});
	[-.32, .32].forEach((ex) => {
		const cheek = new THREE.Mesh(new THREE.CircleGeometry(.075, 12), blush);
		cheek.position.set(ex, .55, .2);
		cheek.rotation.y = ex < 0 ? -.6 : .6;
		g.add(cheek);
	});
	return g;
}
/** チョコドロップ 進化形態: ビターチョコドロップ (闇) */
function buildChocoGhostEvolved() {
	const g = buildChocoGhost();
	g.scale.set(1.25, 1.25, 1.25);
	// ビターチョコ特有の深いダークカラーと金箔・カカオニブのトッピング
	const goldMat = new THREE.MeshStandardMaterial({
		color: 0xffd700,
		metalness: .8,
		roughness: .2
	});
	const crown = new THREE.Mesh(new THREE.CylinderGeometry(.18, .12, .12, 5), goldMat);
	crown.position.set(0, 1.35, 0);
	g.add(crown);
	// カカオニブのキューブ装飾
	const nibMat = new THREE.MeshStandardMaterial({
		color: 1706499,
		roughness: .9,
		flatShading: true
	});
	for (let i = 0; i < 6; i++) {
		const nib = new THREE.Mesh(new THREE.BoxGeometry(.06, .06, .06), nibMat);
		const angle = i / 6 * Math.PI * 2;
		nib.position.set(Math.cos(angle) * .42, .6 + Math.sin(i * 2) * .15, Math.sin(angle) * .42);
		nib.rotation.set(i * .5, i * .3, i * .8);
		g.add(nib);
	}
	addAuraRing(g, 6953888, .025, .9);
	return wrapModelRootScale(g);
}
/** バースデーケーキ王 進化形態: バースデーケーキ大王 (光) */
function buildCakeKingEvolved() {
	const g = buildCakeKing();
	g.scale.set(1.2, 1.25, 1.2);
	const halo = new THREE.Mesh(new THREE.TorusGeometry(.42, .04, 8, 24), new THREE.MeshBasicMaterial({ color: 0xfff3b0 }));
	halo.position.y = 1.75;
	g.add(halo);
	addAuraRing(g, 0xb07800, .02, .95);
	return wrapModelRootScale(g);
}
/** ドーナツリング 進化形態: アツアツドーナツリング (炎) */
function buildDonutRingEvolved() {
	const g = buildDonutRing();
	g.scale.set(1.2, 1.2, 1.2);
	const flameMat = new THREE.MeshBasicMaterial({ color: 0xff7a30 });
	for (let i = 0; i < 8; i++) {
		const angle = i / 8 * Math.PI * 2;
		const flame = new THREE.Mesh(new THREE.ConeGeometry(.08, .22, 6), flameMat);
		flame.position.set(Math.cos(angle) * .55, .5 + Math.sin(i) * .05, Math.sin(angle) * .55);
		flame.rotation.x = Math.PI;
		g.add(flame);
	}
	addAuraRing(g, 0xc8361a, .02, .85);
	return wrapModelRootScale(g);
}
/** いちごタルト姫 進化形態: ダブルいちごタルト姫 (光) */
function buildTartPrincessEvolved() {
	const g = buildTartPrincess();
	g.scale.set(1.2, 1.2, 1.2);
	// ダブルイチゴ盛り (上段にもう1つの大粒イチゴ)
	const topBerryMat = new THREE.MeshStandardMaterial({
		color: 0xe61c3c,
		roughness: .2,
		metalness: .05
	});
	const topBerry = new THREE.Mesh(new THREE.ConeGeometry(.16, .32, 8), topBerryMat);
	topBerry.position.set(0, .95, 0);
	g.add(topBerry);
	// ロイヤルティアラ
	const tiaraMat = new THREE.MeshStandardMaterial({
		color: 0xffe680,
		metalness: .7,
		roughness: .2
	});
	const tiara = new THREE.Mesh(new THREE.TorusGeometry(.22, .03, 8, 16, Math.PI), tiaraMat);
	tiara.rotation.x = Math.PI / 2;
	tiara.position.y = .82;
	g.add(tiara);
	addAuraRing(g, 0xe0a020, .025, .85);
	return wrapModelRootScale(g);
}
/** 抹茶ロール 進化形態: 抹茶ロール大樹 (自然) */
function buildMatchaRollEvolved() {
	const g = buildMatchaRoll();
	g.scale.set(1.15, 1.3, 1.15);
	const leafMat = new THREE.MeshStandardMaterial({
		color: 3117378,
		flatShading: true
	});
	for (let i = 0; i < 5; i++) {
		const angle = i / 5 * Math.PI * 2;
		const leaf = new THREE.Mesh(new THREE.ConeGeometry(.1, .28, 5), leafMat);
		leaf.position.set(Math.cos(angle) * .25, .95, Math.sin(angle) * .25);
		leaf.rotation.x = Math.PI;
		g.add(leaf);
	}
	addAuraRing(g, 2387502, .02, .8);
	return wrapModelRootScale(g);
}
/** 毒きのこ (自然属性) — 画像のようなずっしり丸い体に赤いキノコが生えているモンスター */
function buildMushroomBoss(opts = {}) {
	const g = new THREE.Group();
	// ボディ — ずっしりした丸い角张り
	const bodyMat = new THREE.MeshStandardMaterial({
		color: 13945e3,
		flatShading: true,
		roughness: .8
	});
	const body = new THREE.Mesh(new THREE.SphereGeometry(.75, 14, 10), bodyMat);
	body.scale.set(1.15, 1.05, 1.1);
	body.position.y = .72;
	body.castShadow = true;
	g.add(body);
	// 腐葉層 — 下半を少し木色に
	const baseMat = new THREE.MeshStandardMaterial({
		color: 0xa89878,
		flatShading: true,
		roughness: 1
	});
	const baseBody = new THREE.Mesh(new THREE.CylinderGeometry(.72, .55, .5, 12), baseMat);
	baseBody.position.y = .25;
	baseBody.castShadow = true;
	g.add(baseBody);
	// なまこ髪 (ボディ横幅に旀) — 大型キノコを何本か繋りまとめたような形
	const capMat = new THREE.MeshStandardMaterial({
		color: 0xc23030,
		flatShading: true,
		roughness: .7
	});
	const capSpotMat = new THREE.MeshBasicMaterial({ color: 0xfff5e0 });
	// メインキノコ (真正面上)
	const mainCap = new THREE.Mesh(new THREE.SphereGeometry(.55, 12, 8, 0, Math.PI * 2, 0, Math.PI * .6), capMat);
	mainCap.position.set(0, 1.42, 0);
	mainCap.castShadow = true;
	g.add(mainCap);
	const mainStem = new THREE.Mesh(new THREE.CylinderGeometry(.12, .18, .28, 8), bodyMat);
	mainStem.position.set(0, 1.2, 0);
	g.add(mainStem);
	// 山の点
	for (let si = 0; si < 4; si++) {
		const sAngle = si / 4 * Math.PI * 2 + .3;
		const r = .47;
		const sx = Math.cos(sAngle) * r;
		const sz = Math.sin(sAngle) * r;
		const spot = new THREE.Mesh(new THREE.CircleGeometry(.06 + Math.random() * .04, 8), capSpotMat);
		spot.position.set(sx, 1.7, sz);
		spot.lookAt(sx * 3, 3.5, sz * 3);
		g.add(spot);
	}
	// サイドキノコ (左)
	const sideCapL = new THREE.Mesh(new THREE.SphereGeometry(.32, 10, 7, 0, Math.PI * 2, 0, Math.PI * .6), capMat);
	sideCapL.position.set(-.5, 1.18, .1);
	sideCapL.rotation.z = -.3;
	sideCapL.castShadow = true;
	g.add(sideCapL);
	const sideStemL = new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, .18, 6), bodyMat);
	sideStemL.position.set(-.46, 1.06, .1);
	sideStemL.rotation.z = -.3;
	g.add(sideStemL);
	// サイドキノコ (右)
	const sideCapR = new THREE.Mesh(new THREE.SphereGeometry(.28, 10, 7, 0, Math.PI * 2, 0, Math.PI * .6), capMat);
	sideCapR.position.set(.52, 1.22, .05);
	sideCapR.rotation.z = .35;
	sideCapR.castShadow = true;
	g.add(sideCapR);
	const sideStemR = new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, .15, 6), bodyMat);
	sideStemR.position.set(.48, 1.1, .05);
	sideStemR.rotation.z = .35;
	g.add(sideStemR);
	// 小さなキノコ (左耂部)
	const tinyCap1 = new THREE.Mesh(new THREE.SphereGeometry(.14, 8, 6, 0, Math.PI * 2, 0, Math.PI * .55), capMat);
	tinyCap1.position.set(-.62, .75, .57);
	g.add(tinyCap1);
	const tinyCap2 = new THREE.Mesh(new THREE.SphereGeometry(.12, 8, 6, 0, Math.PI * 2, 0, Math.PI * .55), capMat);
	tinyCap2.position.set(.6, .72, .58);
	g.add(tinyCap2);
	// 目 (2026/12/16 委任判断: 敵ボスの目は赤でなく金。味方は落ち着いた色のまま)
	const eyeMat = new THREE.MeshStandardMaterial({
		color: opts.ally ? 2759184 : 9067024,
		flatShading: true
	});
	const eyeGlowMat = new THREE.MeshBasicMaterial({ color: opts.ally ? 2759184 : 0xffc94d });
	eyeMat.userData = { preserveBossEyeColor: !opts.ally };
	eyeGlowMat.userData = { preserveBossEyeColor: !opts.ally };
	[-.22, .22].forEach((ex, idx) => {
		// 外側の目
		const eyeOuter = new THREE.Mesh(new THREE.SphereGeometry(.1, 8, 8), eyeMat);
		eyeOuter.position.set(ex, .84, .73);
		eyeOuter.scale.set(1, .6, .7);
		g.add(eyeOuter);
		// 光る瞳子
		const eyeGlow = new THREE.Mesh(new THREE.SphereGeometry(.055, 7, 7), eyeGlowMat);
		eyeGlow.position.set(ex, .84, .77);
		g.add(eyeGlow);
		// 山屡たまゆ
		const browMat = new THREE.MeshStandardMaterial({
			color: 4857888,
			flatShading: true
		});
		const brow = new THREE.Mesh(new THREE.BoxGeometry(.22, .04, .06), browMat);
		brow.position.set(ex, .94, .77);
		brow.rotation.z = idx === 0 ? .3 : -.3;
		g.add(brow);
	});
	// 小さなバビ (脂肪たっぷり感)
	const blobMat = new THREE.MeshStandardMaterial({
		color: 0xccc0a0,
		flatShading: true,
		roughness: .9
	});
	[
		[
			-.58,
			.5,
			.5,
			.15
		],
		[
			.55,
			.48,
			.55,
			.13
		],
		[
			-.2,
			.28,
			.68,
			.11
		],
		[
			.22,
			.3,
			.66,
			.1
		]
	].forEach(([bx, by, bz, br]) => {
		const blob = new THREE.Mesh(new THREE.SphereGeometry(br, 8, 6), blobMat);
		blob.position.set(bx, by, bz);
		g.add(blob);
	});
	// 自然属性の「かび」演出用オーラリング
	addAuraRing(g, 2387502, .04, .9);
	return g;
}
/** 毒きのこ 進化 (大樹キノコ王) */
function buildMushroomBossEvolved(opts = {}) {
	const g = buildMushroomBoss(opts);
	g.scale.set(1.2, 1.2, 1.2);
	// 追加の巨大キノコ
	const capMat = new THREE.MeshStandardMaterial({
		color: 0xa01818,
		flatShading: true
	});
	const megaCap = new THREE.Mesh(new THREE.SphereGeometry(.4, 12, 8, 0, Math.PI * 2, 0, Math.PI * .55), capMat);
	megaCap.position.set(.15, 1.85, 0);
	megaCap.rotation.z = .2;
	g.add(megaCap);
	// 木の根のようなもの
	const rootMat = new THREE.MeshStandardMaterial({
		color: 6965800,
		flatShading: true
	});
	[-.4, .4].forEach((rx) => {
		const root = new THREE.Mesh(new THREE.BoxGeometry(.08, .35, .1), rootMat);
		root.position.set(rx, -.05, .3);
		root.rotation.z = rx > 0 ? .4 : -.4;
		g.add(root);
	});
	addAuraRing(g, 1728034, .04, 1.1);
	return wrapModelRootScale(g);
}
