/* =========================================================
models-scenery.js — しま広場のシーナリー(看板/噴水/どうぐや建物/ダイヤショップ建物/港/家/街灯/釣り桟橋/ベンチ)
2026/08/11: models.js(4499行)から分割
========================================================= */
/* ---------------------------------------------------------
静的プロップの描画結合 (2026/12/05 追加・性能対策)
島シーンは小さなメッシュの寄せ集めが多く、実測で1フレーム
約460回のドローコールに達していた。見た目を一切変えずに
描画回数だけを減らすため、「同じマテリアル＋同じ影フラグ＋
同じ描画順」の静的メッシュ同士を1つのジオメトリに結合する。
- 変換(位置・回転・スケール)はジオメトリ側へ焼き込む。
- マテリアルは元のインスタンスをそのまま使うので、後から
色を変える処理があってもそのまま効く。
- 対象はグループ直下の Mesh だけ。ライト等の非メッシュ、
配列マテリアル、結合相手が1つしかないものは触らない。
- 動く物・個別に透明度を変える物(遮蔽フェード対象の街灯や
ヤシの木など)には使わないこと。静的プロップのビルダーの
中でのみ呼ぶ。
--------------------------------------------------------- */
function mergeStaticPropMeshes(root) {
	const buckets = new Map();
	[...root.children].forEach((child) => {
		if (!child || !child.isMesh || Array.isArray(child.material) || !child.geometry) return;
		const geo = child.geometry;
		const attrKey = Object.keys(geo.attributes).sort().join(",");
		const key = [
			child.material.uuid,
			child.castShadow ? 1 : 0,
			child.receiveShadow ? 1 : 0,
			child.renderOrder,
			attrKey
		].join("|");
		let bucket = buckets.get(key);
		if (!bucket) {
			bucket = {
				mat: child.material,
				castShadow: !!child.castShadow,
				receiveShadow: !!child.receiveShadow,
				renderOrder: child.renderOrder,
				parts: []
			};
			buckets.set(key, bucket);
		}
		child.updateMatrix();
		const baked = geo.index ? geo.toNonIndexed() : geo.clone();
		baked.applyMatrix4(child.matrix);
		bucket.parts.push({
			baked,
			original: child
		});
	});
	buckets.forEach((bucket) => {
		if (bucket.parts.length < 2) {
			bucket.parts.forEach((p) => p.baked.dispose());
			return;
		}
		const attrNames = Object.keys(bucket.parts[0]?.baked.attributes ?? {});
		let totalVerts = 0;
		bucket.parts.forEach((p) => {
			totalVerts += p.baked.attributes.position.count;
		});
		const merged = new THREE.BufferGeometry();
		attrNames.forEach((name) => {
			const first = bucket.parts[0]?.baked.attributes[name];
			if (!first) return;
			const itemSize = first.itemSize;
			const arr = new first.array.constructor(totalVerts * itemSize);
			let offset = 0;
			bucket.parts.forEach((p) => {
				const attr = p.baked.attributes[name];
				arr.set(attr.array, offset);
				offset += attr.array.length;
			});
			merged.setAttribute(name, new THREE.BufferAttribute(arr, itemSize));
		});
		const mesh = new THREE.Mesh(merged, bucket.mat);
		mesh.castShadow = bucket.castShadow;
		mesh.receiveShadow = bucket.receiveShadow;
		mesh.renderOrder = bucket.renderOrder;
		root.add(mesh);
		bucket.parts.forEach((p) => {
			root.remove(p.original);
			p.original.geometry.dispose();
			p.baked.dispose();
		});
	});
}
/* =========================================================
汎用ネイチャー装飾 (2026/08/15 追加)
迷路の壁際に散らして「ただの単色壁」から一歩進んだ雰囲気を出すための、
当たり判定なしの軽量プロップ群。ステージごとに色だけ変えて使い回す。
========================================================= */
/** 針葉樹(円錐を重ねたシルエット)。深い森・不気味な森など向け */
function buildPineTreeProp(leafHex = 2243108, trunkHex = 2760728) {
	const g = new THREE.Group();
	const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.16, .22, 1.4, 6), new THREE.MeshStandardMaterial({
		color: trunkHex,
		flatShading: true,
		roughness: 1
	}));
	trunk.position.y = .7;
	trunk.castShadow = true;
	g.add(trunk);
	const leafMat = new THREE.MeshStandardMaterial({
		color: leafHex,
		flatShading: true,
		roughness: 1
	});
	for (let i = 0; i < 3; i++) {
		const cone = new THREE.Mesh(new THREE.ConeGeometry(.9 - i * .2, 1.1, 7), leafMat);
		cone.position.y = 1.5 + i * .75;
		cone.castShadow = true;
		g.add(cone);
	}
	mergeStaticPropMeshes(g);
	return g;
}
/** 広葉樹(丸い樹冠1〜2玉)。里山・果樹園っぽい雰囲気向け */
function buildLeafyTreeProp(leafHex = 4885050, trunkHex = 5914664) {
	const g = new THREE.Group();
	const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.15, .2, 1.1, 6), new THREE.MeshStandardMaterial({
		color: trunkHex,
		flatShading: true,
		roughness: 1
	}));
	trunk.position.y = .55;
	trunk.castShadow = true;
	g.add(trunk);
	const leafMat = new THREE.MeshStandardMaterial({
		color: leafHex,
		flatShading: true,
		roughness: .9
	});
	const top = new THREE.Mesh(new THREE.IcosahedronGeometry(.75, 0), leafMat);
	top.position.y = 1.5;
	top.castShadow = true;
	g.add(top);
	const sub = new THREE.Mesh(new THREE.IcosahedronGeometry(.5, 0), leafMat);
	sub.position.set(.45, 1.25, .15);
	sub.castShadow = true;
	g.add(sub);
	mergeStaticPropMeshes(g);
	return g;
}
/** ごろっとした岩のかたまり。港・洞窟・グリル台っぽい無機質な雰囲気向け */
function buildRockClusterProp(colorHex = 9079430, random = Math.random) {
	const g = new THREE.Group();
	const mat = new THREE.MeshStandardMaterial({
		color: colorHex,
		flatShading: true,
		roughness: 1
	});
	const sizes = [
		[
			.5,
			0,
			0,
			0
		],
		[
			.32,
			.35,
			.1,
			.5
		],
		[
			.26,
			-.3,
			.08,
			-.4
		]
	];
	sizes.forEach(([r, dx, dy, dz]) => {
		const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), mat);
		rock.position.set(dx, r * .6 + dy, dz);
		rock.rotation.set(random() * Math.PI, random() * Math.PI, 0);
		rock.castShadow = true;
		g.add(rock);
	});
	mergeStaticPropMeshes(g);
	return g;
}
/** 貝殻 (2026/12/03 追加・島の拡張E・F): 浜辺に置く小さな二枚貝。半球を平たくし、筋を3本付けただけの小物。 */
function buildShellProp(shellHex = 0xffe8d8) {
	const g = new THREE.Group();
	const shell = new THREE.Mesh(new THREE.SphereGeometry(.16, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({
		color: shellHex,
		roughness: .7,
		flatShading: true
	}));
	shell.scale.y = .55;
	shell.position.y = .02;
	shell.castShadow = true;
	g.add(shell);
	const ridgeMat = new THREE.MeshStandardMaterial({
		color: 0xf2c9a0,
		roughness: .8
	});
	for (let i = -1; i <= 1; i++) {
		const ridge = new THREE.Mesh(new THREE.BoxGeometry(.02, .05, .26), ridgeMat);
		ridge.position.set(i * .07, .05, 0);
		ridge.rotation.x = -.3;
		g.add(ridge);
	}
	mergeStaticPropMeshes(g);
	return g;
}
/** ヒトデ (2026/12/03 追加・島の拡張E・F): 砂浜に置く星形のヒトデ。ShapeGeometryで平たく作る。 */
function buildStarfishProp(starHex = 0xff8c42) {
	const shape = new THREE.Shape();
	for (let i = 0; i < 10; i++) {
		const r = i % 2 === 0 ? .22 : .09;
		const a = i / 10 * Math.PI * 2 - Math.PI / 2;
		const x = Math.cos(a) * r, y = Math.sin(a) * r;
		if (i === 0) shape.moveTo(x, y);
		else shape.lineTo(x, y);
	}
	shape.closePath();
	const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({
		color: starHex,
		roughness: .9,
		side: THREE.DoubleSide
	}));
	mesh.rotation.x = -Math.PI / 2;
	mesh.position.y = .02;
	return mesh;
}
/** 潮だまり (2026/12/03 追加・島の拡張E・F): 砂浜の水たまり。2枚の円盤+縁の小石3つ。 */
function buildTidePoolProp() {
	const g = new THREE.Group();
	const water = new THREE.Mesh(new THREE.CircleGeometry(.7, 20), new THREE.MeshStandardMaterial({
		color: 4886722,
		roughness: .2,
		transparent: true,
		opacity: .85
	}));
	water.rotation.x = -Math.PI / 2;
	water.position.y = .015;
	g.add(water);
	const inner = new THREE.Mesh(new THREE.CircleGeometry(.42, 16), new THREE.MeshStandardMaterial({
		color: 8373480,
		roughness: .2,
		transparent: true,
		opacity: .7
	}));
	inner.rotation.x = -Math.PI / 2;
	inner.position.y = .02;
	g.add(inner);
	const pebbleMat = new THREE.MeshStandardMaterial({
		color: 9079430,
		roughness: 1
	});
	[
		[.62, .2],
		[-.55, .35],
		[.1, -.65]
	].forEach(([px, pz]) => {
		const pebble = new THREE.Mesh(new THREE.SphereGeometry(.09, 6, 6), pebbleMat);
		pebble.scale.y = .6;
		pebble.position.set(px, .03, pz);
		g.add(pebble);
	});
	mergeStaticPropMeshes(g);
	return g;
}
/** 実のなる茂み。果樹園・お菓子っぽい甘い雰囲気向け(実の色を変えて使い回す) */
function buildBerryBushProp(leafHex = 3832372, berryHex = 0xe85a5a) {
	const g = new THREE.Group();
	const leafMat = new THREE.MeshStandardMaterial({
		color: leafHex,
		flatShading: true,
		roughness: .9
	});
	const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(.42, 0), leafMat);
	bush.position.y = .4;
	bush.castShadow = true;
	g.add(bush);
	const berryMat = new THREE.MeshStandardMaterial({
		color: berryHex,
		flatShading: true,
		roughness: .5
	});
	for (let i = 0; i < 5; i++) {
		const berry = new THREE.Mesh(new THREE.SphereGeometry(.07, 6, 5), berryMat);
		const angle = i / 5 * Math.PI * 2;
		berry.position.set(Math.cos(angle) * .32, .4 + Math.sin(i) * .15, Math.sin(angle) * .32);
		g.add(berry);
	}
	mergeStaticPropMeshes(g);
	return g;
}
/**
* カップケーキ(フリル紙カップ+3段フロスティング+チェリー)。2026/08/31 追加。
* ステージ1「ケーキのしま」向け。buildBerryBushPropと同じ縦シルエットの
* 差し替え用プロップで、迷路の壁際にスイーツらしい彩りを出す。
*/
function buildCupcakeProp(wrapperHex = 0xf2a6c6, frostingHex = 0xfff3e0, cherryHex = 0xd6304a) {
	const g = new THREE.Group();
	const wrapperMat = new THREE.MeshStandardMaterial({
		color: wrapperHex,
		flatShading: true,
		roughness: .8
	});
	const wrapper = new THREE.Mesh(new THREE.CylinderGeometry(.32, .22, .4, 10), wrapperMat);
	wrapper.position.y = .2;
	wrapper.castShadow = true;
	g.add(wrapper);
	const frostingMat = new THREE.MeshStandardMaterial({
		color: frostingHex,
		flatShading: true,
		roughness: .55
	});
	let y = .42;
	[
		.3,
		.22,
		.15
	].forEach((r) => {
		const swirl = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), frostingMat);
		swirl.position.y = y + r * .6;
		swirl.castShadow = true;
		g.add(swirl);
		y += r * .85;
	});
	const cherryMat = new THREE.MeshStandardMaterial({
		color: cherryHex,
		flatShading: true,
		roughness: .4
	});
	const cherry = new THREE.Mesh(new THREE.SphereGeometry(.075, 8, 6), cherryMat);
	cherry.position.y = y + .02;
	cherry.castShadow = true;
	g.add(cherry);
	mergeStaticPropMeshes(g);
	return g;
}
/**
* トロフィー(木の台座+金のカップ+取っ手2つ+星)。2026/12/03 追加。
* 宝箱から出る家具。金のカップは少し光沢のある金色で、
* 島のデコレとして置いたときに目立つようにした。
*/
function buildTrophyProp() {
	const g = new THREE.Group();
	const goldMat = new THREE.MeshStandardMaterial({
		color: 0xf2c14e,
		flatShading: true,
		metalness: .6,
		roughness: .3
	});
	const woodMat = new THREE.MeshStandardMaterial({
		color: 7029286,
		flatShading: true,
		roughness: .9
	});
	const base = new THREE.Mesh(new THREE.BoxGeometry(.5, .15, .5), woodMat);
	base.position.y = .075;
	base.castShadow = true;
	g.add(base);
	const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(.16, .2, .12, 10), goldMat);
	pedestal.position.y = .21;
	pedestal.castShadow = true;
	g.add(pedestal);
	const stem = new THREE.Mesh(new THREE.CylinderGeometry(.06, .09, .3, 8), goldMat);
	stem.position.y = .42;
	stem.castShadow = true;
	g.add(stem);
	const cup = new THREE.Mesh(new THREE.CylinderGeometry(.28, .12, .35, 12), goldMat);
	cup.position.y = .75;
	cup.castShadow = true;
	g.add(cup);
	const rim = new THREE.Mesh(new THREE.TorusGeometry(.28, .03, 8, 16), goldMat);
	rim.rotation.x = Math.PI / 2;
	rim.position.y = .92;
	rim.castShadow = true;
	g.add(rim);
	[-1, 1].forEach((side) => {
		const handle = new THREE.Mesh(new THREE.TorusGeometry(.14, .03, 8, 12, Math.PI), goldMat);
		handle.position.set(side * .28, .72, 0);
		handle.rotation.z = side > 0 ? -Math.PI / 2 : Math.PI / 2;
		handle.castShadow = true;
		g.add(handle);
	});
	const star = new THREE.Mesh(new THREE.OctahedronGeometry(.1), goldMat);
	star.position.y = 1.08;
	star.castShadow = true;
	g.add(star);
	return g;
}
/**
* 黄金の図鑑台 (2026/12/08 追加・全図鑑達成報酬)。
* 金の台座の上に開いた図鑑(赤い表紙・白いページ)を載せ、星の飾りを添えた記念家具。
* 島に飾って調べると、BGMジュークボックスと達成日の表示が開く(island-decoration.ts)。
*/
function buildDexStand() {
	const g = new THREE.Group();
	const goldMat = new THREE.MeshStandardMaterial({
		color: 0xf2c14e,
		flatShading: true,
		metalness: .6,
		roughness: .3
	});
	const woodMat = new THREE.MeshStandardMaterial({
		color: 7029286,
		flatShading: true,
		roughness: .9
	});
	const coverMat = new THREE.MeshStandardMaterial({
		color: 0xb03a48,
		flatShading: true,
		roughness: .6
	});
	const pageMat = new THREE.MeshStandardMaterial({
		color: 0xfff6e0,
		flatShading: true,
		roughness: .8
	});
	const base = new THREE.Mesh(new THREE.BoxGeometry(.72, .14, .72), woodMat);
	base.position.y = .07;
	base.castShadow = true;
	g.add(base);
	const pillar = new THREE.Mesh(new THREE.CylinderGeometry(.13, .2, .62, 10), goldMat);
	pillar.position.y = .45;
	pillar.castShadow = true;
	g.add(pillar);
	const tray = new THREE.Mesh(new THREE.BoxGeometry(.86, .07, .62), goldMat);
	tray.position.y = .79;
	tray.castShadow = true;
	g.add(tray);
	// 開いた本: 表紙を少し傾け、左右のページを山形に開く
	const book = new THREE.Group();
	book.position.y = .84;
	book.rotation.x = -.18;
	const cover = new THREE.Mesh(new THREE.BoxGeometry(.8, .045, .56), coverMat);
	cover.castShadow = true;
	book.add(cover);
	[-1, 1].forEach((side) => {
		const page = new THREE.Mesh(new THREE.BoxGeometry(.36, .03, .5), pageMat);
		page.position.set(side * .185, .035, 0);
		page.rotation.z = side * -.1;
		page.castShadow = true;
		book.add(page);
	});
	g.add(book);
	const star = new THREE.Mesh(new THREE.OctahedronGeometry(.11), goldMat);
	star.position.y = 1.22;
	star.castShadow = true;
	g.add(star);
	return g;
}
/**
* 竹の行灯 (2026/12/09 追加・迷宮再設計 Phase 2)。
* ステージ2の深い隠しの報酬家具。竹の枠と温かい光の紙面。
*/
function buildBambooLanternProp() {
	const g = new THREE.Group();
	const bambooMat = new THREE.MeshStandardMaterial({
		color: 6986298,
		flatShading: true,
		roughness: .7
	});
	const paperMat = new THREE.MeshStandardMaterial({
		color: 0xffe8b0,
		emissive: 0xffb84a,
		emissiveIntensity: .55,
		flatShading: true,
		roughness: .9
	});
	const base = new THREE.Mesh(new THREE.CylinderGeometry(.34, .4, .1, 8), bambooMat);
	base.position.y = .05;
	base.castShadow = true;
	g.add(base);
	const shade = new THREE.Mesh(new THREE.CylinderGeometry(.26, .26, .55, 8), paperMat);
	shade.position.y = .42;
	shade.castShadow = true;
	g.add(shade);
	for (let i = 0; i < 4; i++) {
		const rib = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .62, 5), bambooMat);
		rib.position.set(Math.cos(i * Math.PI / 2) * .27, .42, Math.sin(i * Math.PI / 2) * .27);
		g.add(rib);
	}
	const top = new THREE.Mesh(new THREE.CylinderGeometry(.3, .34, .08, 8), bambooMat);
	top.position.y = .74;
	top.castShadow = true;
	g.add(top);
	const light = new THREE.PointLight(0xffc060, .7, 3, 2);
	light.position.y = .45;
	g.add(light);
	return g;
}
/**
* フルーツの棚 (2026/12/09 追加・迷宮再設計 Phase 2)。
* ステージ3の深い隠しの報酬家具。果物を並べた小さな棚。
*/
function buildFruitShelfProp() {
	const g = new THREE.Group();
	const woodMat = new THREE.MeshStandardMaterial({
		color: 9067054,
		flatShading: true,
		roughness: .85
	});
	for (const dx of [-.55, .55]) {
		const leg = new THREE.Mesh(new THREE.BoxGeometry(.09, 1.1, .4), woodMat);
		leg.position.set(dx, .55, 0);
		leg.castShadow = true;
		g.add(leg);
	}
	const fruitColors = [
		0xe84f5b,
		0xf6bd3d,
		6473578,
		0xffa83a,
		0x9fd06a,
		0xc76ad0
	];
	[
		.35,
		.75,
		1.12
	].forEach((y, row) => {
		const board = new THREE.Mesh(new THREE.BoxGeometry(1.25, .07, .45), woodMat);
		board.position.y = y;
		board.castShadow = true;
		g.add(board);
		for (let i = 0; i < 3; i++) {
			const fruit = new THREE.Mesh(new THREE.SphereGeometry(.13, 8, 8), new THREE.MeshStandardMaterial({
				color: fruitColors[(row * 3 + i) % fruitColors.length],
				flatShading: true,
				roughness: .55
			}));
			fruit.position.set(-.38 + i * .38, y + .16, 0);
			fruit.castShadow = true;
			g.add(fruit);
		}
	});
	return g;
}
/**
* 精霊のランプ (2026/12/09 追加・迷宮再設計 Phase 3)。
* ステージ5の深い隠しの報酬家具。石の台座と青く光る精霊の玉。
*/
function buildSpiritLampProp() {
	const g = new THREE.Group();
	const stoneMat = new THREE.MeshStandardMaterial({
		color: 9418952,
		flatShading: true,
		roughness: .8
	});
	const base = new THREE.Mesh(new THREE.CylinderGeometry(.34, .42, .12, 8), stoneMat);
	base.position.y = .06;
	base.castShadow = true;
	g.add(base);
	const pillar = new THREE.Mesh(new THREE.CylinderGeometry(.14, .2, .5, 8), stoneMat);
	pillar.position.y = .35;
	pillar.castShadow = true;
	g.add(pillar);
	const orb = new THREE.Mesh(new THREE.SphereGeometry(.24, 12, 12), new THREE.MeshStandardMaterial({
		color: 0xd8f6ff,
		emissive: 8050928,
		emissiveIntensity: 1.1,
		flatShading: true,
		roughness: .3
	}));
	orb.position.y = .82;
	orb.castShadow = true;
	g.add(orb);
	const ring = new THREE.Mesh(new THREE.TorusGeometry(.3, .04, 6, 14), stoneMat);
	ring.position.y = .82;
	ring.rotation.x = Math.PI / 2.6;
	g.add(ring);
	const light = new THREE.PointLight(9300223, .8, 3.5, 2);
	light.position.y = .85;
	g.add(light);
	return g;
}
/**
* 窯の置物 (2026/12/09 追加・迷宮再設計 Phase 3)。
* ステージ8の深い隠し(窯の裏の壁を食べる)の報酬家具。小さな窯と焼きたてパン。
*/
function buildKilnOrnamentProp() {
	const g = new THREE.Group();
	const brickMat = new THREE.MeshStandardMaterial({
		color: 0x9a5a34,
		flatShading: true,
		roughness: .9
	});
	const darkMat = new THREE.MeshStandardMaterial({
		color: 3810322,
		flatShading: true,
		roughness: .95
	});
	const breadMat = new THREE.MeshStandardMaterial({
		color: 0xe8b96a,
		flatShading: true,
		roughness: .6
	});
	const base = new THREE.Mesh(new THREE.BoxGeometry(.9, .14, .7), brickMat);
	base.position.y = .07;
	base.castShadow = true;
	g.add(base);
	const dome = new THREE.Mesh(new THREE.SphereGeometry(.42, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), brickMat);
	dome.position.y = .14;
	dome.scale.set(1, .85, .85);
	dome.castShadow = true;
	g.add(dome);
	const mouth = new THREE.Mesh(new THREE.BoxGeometry(.34, .26, .06), darkMat);
	mouth.position.set(0, .26, .34);
	g.add(mouth);
	const chimney = new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, .3, 6), brickMat);
	chimney.position.set(.2, .55, -.1);
	chimney.castShadow = true;
	g.add(chimney);
	const bread = new THREE.Mesh(new THREE.SphereGeometry(.14, 8, 8), breadMat);
	bread.position.set(-.22, .2, .38);
	bread.scale.set(1.2, .75, .9);
	bread.castShadow = true;
	g.add(bread);
	const light = new THREE.PointLight(0xffa040, .6, 2.6, 2);
	light.position.set(0, .3, .3);
	g.add(light);
	return g;
}
/**
* 船の舵輪 (2026/12/09 追加・迷宮再設計 Phase 3)。
* ステージ6の深い隠し(滝の裏)の報酬家具。木の輪とスポーク、台座つき。
*/
function buildShipWheelProp() {
	const g = new THREE.Group();
	const woodMat = new THREE.MeshStandardMaterial({
		color: 9067054,
		flatShading: true,
		roughness: .8
	});
	const darkMat = new THREE.MeshStandardMaterial({
		color: 5914664,
		flatShading: true,
		roughness: .85
	});
	const base = new THREE.Mesh(new THREE.BoxGeometry(.7, .12, .4), darkMat);
	base.position.y = .06;
	base.castShadow = true;
	g.add(base);
	const post = new THREE.Mesh(new THREE.BoxGeometry(.14, .55, .14), darkMat);
	post.position.y = .35;
	post.castShadow = true;
	g.add(post);
	const wheel = new THREE.Group();
	const rim = new THREE.Mesh(new THREE.TorusGeometry(.42, .055, 7, 18), woodMat);
	rim.castShadow = true;
	wheel.add(rim);
	for (let i = 0; i < 8; i++) {
		const a = i / 8 * Math.PI * 2;
		const spoke = new THREE.Mesh(new THREE.CylinderGeometry(.028, .028, .98, 5), woodMat);
		spoke.position.set(Math.cos(a) * .24, Math.sin(a) * .24, 0);
		spoke.rotation.z = a + Math.PI / 2;
		wheel.add(spoke);
		const grip = new THREE.Mesh(new THREE.SphereGeometry(.05, 6, 5), darkMat);
		grip.position.set(Math.cos(a) * .5, Math.sin(a) * .5, 0);
		wheel.add(grip);
	}
	const hub = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .12, 8), darkMat);
	hub.rotation.x = Math.PI / 2;
	wheel.add(hub);
	wheel.position.y = .85;
	g.add(wheel);
	return g;
}
/**
* 深海の記念碑 (2026/12/10 追加・無限の島)。
* 30階層制覇の記念家具。深海の石でできた石碑と、青く光る結晶。
*/
function buildAbyssMonumentProp() {
	const g = new THREE.Group();
	const stoneMat = new THREE.MeshStandardMaterial({
		color: 3033702,
		flatShading: true,
		roughness: .9
	});
	const darkMat = new THREE.MeshStandardMaterial({
		color: 1847106,
		flatShading: true,
		roughness: .95
	});
	const crystalMat = new THREE.MeshStandardMaterial({
		color: 5884136,
		emissive: 2785192,
		emissiveIntensity: .9,
		flatShading: true,
		roughness: .3
	});
	const base = new THREE.Mesh(new THREE.BoxGeometry(.95, .16, .7), darkMat);
	base.position.y = .08;
	base.castShadow = true;
	g.add(base);
	const slab = new THREE.Mesh(new THREE.BoxGeometry(.62, .95, .22), stoneMat);
	slab.position.y = .63;
	slab.castShadow = true;
	g.add(slab);
	const slabTop = new THREE.Mesh(new THREE.CylinderGeometry(.31, .31, .22, 10, 1, false, 0, Math.PI), stoneMat);
	slabTop.rotation.x = Math.PI / 2;
	slabTop.rotation.z = Math.PI / 2;
	slabTop.position.y = 1.1;
	g.add(slabTop);
	const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(.17), crystalMat);
	crystal.position.set(0, .78, .17);
	crystal.scale.set(.75, 1.5, .5);
	g.add(crystal);
	const crystalSmall = new THREE.Mesh(new THREE.OctahedronGeometry(.09), crystalMat);
	crystalSmall.position.set(.28, .3, .2);
	crystalSmall.scale.set(.7, 1.4, .6);
	g.add(crystalSmall);
	const light = new THREE.PointLight(5884136, .7, 2.8, 2);
	light.position.set(0, .8, .3);
	g.add(light);
	return g;
}
/**
* 焼きいも屋台 (2026/12/14 追加・隠し家具)。
* ステージ13「焼きいもの香りの回廊」の記憶の扉の金箱の報酬家具。
* 小さな屋台と石焼きの釜、焼きいも3本。点光源は付けず自己発光で温かく見せる。
*/
function buildYakiimoStallProp() {
	const g = new THREE.Group();
	const woodMat = new THREE.MeshStandardMaterial({
		color: 9067054,
		flatShading: true,
		roughness: .85
	});
	const clothMat = new THREE.MeshStandardMaterial({
		color: 0xb84a3a,
		flatShading: true,
		roughness: .9
	});
	const stoneMat = new THREE.MeshStandardMaterial({
		color: 6974054,
		flatShading: true,
		roughness: .95
	});
	const imoMat = new THREE.MeshStandardMaterial({
		color: 0x9a4a6a,
		flatShading: true,
		roughness: .6
	});
	const imoInsideMat = new THREE.MeshStandardMaterial({
		color: 0xf6c94a,
		emissive: 0xcc8a2a,
		emissiveIntensity: .35,
		flatShading: true,
		roughness: .6
	});
	const counter = new THREE.Mesh(new THREE.BoxGeometry(1.3, .5, .6), woodMat);
	counter.position.y = .25;
	counter.castShadow = true;
	g.add(counter);
	for (const dx of [-.58, .58]) {
		const post = new THREE.Mesh(new THREE.BoxGeometry(.08, .85, .08), woodMat);
		post.position.set(dx, .9, -.22);
		post.castShadow = true;
		g.add(post);
	}
	const roof = new THREE.Mesh(new THREE.BoxGeometry(1.45, .08, .85), clothMat);
	roof.position.set(0, 1.36, 0);
	roof.rotation.x = -.18;
	roof.castShadow = true;
	g.add(roof);
	const curtain = new THREE.Mesh(new THREE.BoxGeometry(1.3, .28, .04), clothMat);
	curtain.position.set(0, 1.14, .36);
	g.add(curtain);
	const pot = new THREE.Mesh(new THREE.CylinderGeometry(.3, .24, .3, 10), stoneMat);
	pot.position.set(-.32, .65, .05);
	pot.castShadow = true;
	g.add(pot);
	for (let i = 0; i < 3; i++) {
		const imo = new THREE.Mesh(new THREE.SphereGeometry(.11, 8, 8), i === 1 ? imoInsideMat : imoMat);
		imo.position.set(.18 + i * .2, .58, .12 - i % 2 * .18);
		imo.scale.set(1.5, .8, .8);
		imo.rotation.y = i * .5;
		imo.castShadow = true;
		g.add(imo);
	}
	return g;
}
/**
* かき氷機 (2026/12/14 追加・隠し家具)。
* ステージ14「迷宮全体が冷蔵庫」の隠し部屋(クイズ)の報酬家具。
* 青い機械と氷の山、シロップのかかったかき氷。
*/
function buildKakigoriMachineProp() {
	const g = new THREE.Group();
	const bodyMat = new THREE.MeshStandardMaterial({
		color: 3832520,
		flatShading: true,
		roughness: .5
	});
	const iceMat = new THREE.MeshStandardMaterial({
		color: 0xeaf6ff,
		emissive: 0x9fd4f0,
		emissiveIntensity: .35,
		flatShading: true,
		roughness: .3
	});
	const syrupMat = new THREE.MeshStandardMaterial({
		color: 0xf26a9a,
		flatShading: true,
		roughness: .45
	});
	const metalMat = new THREE.MeshStandardMaterial({
		color: 0xb8c4cc,
		flatShading: true,
		roughness: .4
	});
	const base = new THREE.Mesh(new THREE.BoxGeometry(.85, .12, .6), bodyMat);
	base.position.y = .06;
	base.castShadow = true;
	g.add(base);
	const column = new THREE.Mesh(new THREE.BoxGeometry(.24, .75, .4), bodyMat);
	column.position.set(-.26, .5, 0);
	column.castShadow = true;
	g.add(column);
	const head = new THREE.Mesh(new THREE.BoxGeometry(.7, .28, .5), bodyMat);
	head.position.set(.05, .98, 0);
	head.castShadow = true;
	g.add(head);
	const iceBlock = new THREE.Mesh(new THREE.BoxGeometry(.34, .3, .34), iceMat);
	iceBlock.position.set(.18, .72, 0);
	iceBlock.castShadow = true;
	g.add(iceBlock);
	const wheel = new THREE.Mesh(new THREE.TorusGeometry(.17, .035, 6, 14), metalMat);
	wheel.position.set(-.26, 1.28, 0);
	wheel.castShadow = true;
	g.add(wheel);
	const bowl = new THREE.Mesh(new THREE.CylinderGeometry(.24, .13, .12, 10), metalMat);
	bowl.position.set(.2, .18, .05);
	bowl.castShadow = true;
	g.add(bowl);
	const shaved = new THREE.Mesh(new THREE.ConeGeometry(.2, .3, 10), iceMat);
	shaved.position.set(.2, .38, .05);
	shaved.castShadow = true;
	g.add(shaved);
	const syrup = new THREE.Mesh(new THREE.ConeGeometry(.13, .2, 10), syrupMat);
	syrup.position.set(.2, .46, .05);
	g.add(syrup);
	return g;
}
/**
* 干し柿のれん (2026/12/14 追加・隠し家具)。
* ステージ15「干し場の迷宮」の隠し部屋の金箱の報酬家具。
* 竹の物干し竿に干し柿が3連で下がる。
*/
function buildHoshigakiNorenProp() {
	const g = new THREE.Group();
	const bambooMat = new THREE.MeshStandardMaterial({
		color: 0xc8a86a,
		flatShading: true,
		roughness: .8
	});
	const kakiMat = new THREE.MeshStandardMaterial({
		color: 0xe07a2a,
		flatShading: true,
		roughness: .55
	});
	const kakiDarkMat = new THREE.MeshStandardMaterial({
		color: 0xb85a1e,
		flatShading: true,
		roughness: .6
	});
	const stringMat = new THREE.MeshStandardMaterial({
		color: 9075290,
		flatShading: true,
		roughness: .9
	});
	for (const dx of [-.62, .62]) {
		const post = new THREE.Mesh(new THREE.CylinderGeometry(.045, .055, 1.35, 6), bambooMat);
		post.position.set(dx, .675, 0);
		post.castShadow = true;
		g.add(post);
		const foot = new THREE.Mesh(new THREE.BoxGeometry(.3, .07, .3), bambooMat);
		foot.position.set(dx, .035, 0);
		foot.castShadow = true;
		g.add(foot);
	}
	const rod = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 1.45, 6), bambooMat);
	rod.position.y = 1.32;
	rod.rotation.z = Math.PI / 2;
	rod.castShadow = true;
	g.add(rod);
	for (let col = 0; col < 4; col++) {
		const x = -.45 + col * .3;
		const str = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .85, 4), stringMat);
		str.position.set(x, .9, 0);
		g.add(str);
		for (let row = 0; row < 3; row++) {
			const kaki = new THREE.Mesh(new THREE.SphereGeometry(.1, 8, 8), (col + row) % 2 ? kakiDarkMat : kakiMat);
			kaki.position.set(x, 1.18 - row * .27, 0);
			kaki.scale.set(.9, 1.1, .9);
			kaki.castShadow = true;
			g.add(kaki);
		}
	}
	return g;
}
/**
* 飴の糸のトロッコ (2026/12/14 追加・隠し家具)。
* ステージ16「龍のひげ飴の糸の谷」の隠し部屋(レア敵)の報酬家具。
* 飴細工の荷車に水飴ときな粉の山、短い飴の線路つき。
*/
function buildAmeitoTrolleyProp() {
	const g = new THREE.Group();
	const candyMat = new THREE.MeshStandardMaterial({
		color: 0xd84a3a,
		flatShading: true,
		roughness: .4
	});
	const threadMat = new THREE.MeshStandardMaterial({
		color: 0xfff3e0,
		emissive: 0xf0d8a8,
		emissiveIntensity: .25,
		flatShading: true,
		roughness: .7
	});
	const kinakoMat = new THREE.MeshStandardMaterial({
		color: 0xe8c88a,
		flatShading: true,
		roughness: .9
	});
	const woodMat = new THREE.MeshStandardMaterial({
		color: 9067054,
		flatShading: true,
		roughness: .85
	});
	for (const dz of [-.22, .22]) {
		const rail = new THREE.Mesh(new THREE.BoxGeometry(1.5, .06, .07), candyMat);
		rail.position.set(0, .1, dz);
		rail.castShadow = true;
		g.add(rail);
	}
	for (let i = 0; i < 5; i++) {
		const tie = new THREE.Mesh(new THREE.BoxGeometry(.12, .05, .62), woodMat);
		tie.position.set(-.6 + i * .3, .045, 0);
		g.add(tie);
	}
	const cart = new THREE.Mesh(new THREE.BoxGeometry(.85, .42, .58), candyMat);
	cart.position.y = .48;
	cart.castShadow = true;
	g.add(cart);
	const rim = new THREE.Mesh(new THREE.BoxGeometry(.95, .09, .68), threadMat);
	rim.position.y = .72;
	rim.castShadow = true;
	g.add(rim);
	const mound = new THREE.Mesh(new THREE.SphereGeometry(.32, 10, 8), kinakoMat);
	mound.position.y = .78;
	mound.scale.set(1.25, .55, .85);
	mound.castShadow = true;
	g.add(mound);
	for (const dx of [-.3, .3]) {
		for (const dz of [-.24, .24]) {
			const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .07, 10), woodMat);
			wheel.position.set(dx, .16, dz);
			wheel.rotation.x = Math.PI / 2;
			wheel.castShadow = true;
			g.add(wheel);
		}
	}
	return g;
}
/**
* 発酵の甕 (2026/12/14 追加・隠し家具)。
* ステージ17「発酵の参道」の隠し部屋の金箱の報酬家具。
* 大きな甕と木の蓋、泡立つ発酵の表面。
*/
function buildHakkouKameProp() {
	const g = new THREE.Group();
	const clayMat = new THREE.MeshStandardMaterial({
		color: 8014382,
		flatShading: true,
		roughness: .75
	});
	const clayDarkMat = new THREE.MeshStandardMaterial({
		color: 5912096,
		flatShading: true,
		roughness: .8
	});
	const woodMat = new THREE.MeshStandardMaterial({
		color: 0xc8a86a,
		flatShading: true,
		roughness: .85
	});
	const bubbleMat = new THREE.MeshStandardMaterial({
		color: 0xf6e3b0,
		emissive: 0xd8a83a,
		emissiveIntensity: .4,
		flatShading: true,
		roughness: .4
	});
	const body = new THREE.Mesh(new THREE.SphereGeometry(.48, 12, 10), clayMat);
	body.position.y = .45;
	body.scale.set(1, .92, 1);
	body.castShadow = true;
	g.add(body);
	const neck = new THREE.Mesh(new THREE.CylinderGeometry(.3, .36, .22, 12), clayDarkMat);
	neck.position.y = .88;
	neck.castShadow = true;
	g.add(neck);
	const surface = new THREE.Mesh(new THREE.CylinderGeometry(.27, .27, .05, 12), bubbleMat);
	surface.position.y = .97;
	g.add(surface);
	for (let i = 0; i < 5; i++) {
		const bubble = new THREE.Mesh(new THREE.SphereGeometry(.05 + i % 3 * .02, 7, 7), bubbleMat);
		const a = i * 1.7;
		bubble.position.set(Math.cos(a) * .15, 1.02, Math.sin(a) * .15);
		g.add(bubble);
	}
	const lid = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .07, 12), woodMat);
	lid.position.set(.42, .1, .3);
	lid.rotation.z = .5;
	lid.castShadow = true;
	g.add(lid);
	const band = new THREE.Mesh(new THREE.TorusGeometry(.47, .035, 6, 18), clayDarkMat);
	band.position.y = .5;
	band.rotation.x = Math.PI / 2;
	g.add(band);
	return g;
}
/**
* キャンディケイン(縞模様の杖形あめ)。2026/08/31 追加。
* ステージ1「ケーキのしま」向け。buildRockClusterPropの差し替え用プロップ。
*/
function buildCandyCaneProp(stripeHexA = 0xffffff, stripeHexB = 0xd6304a) {
	const g = new THREE.Group();
	const whiteMat = new THREE.MeshStandardMaterial({
		color: stripeHexA,
		flatShading: true,
		roughness: .35
	});
	const redMat = new THREE.MeshStandardMaterial({
		color: stripeHexB,
		flatShading: true,
		roughness: .35
	});
	const segCount = 6;
	const segHeight = .16;
	for (let i = 0; i < segCount; i++) {
		const seg = new THREE.Mesh(new THREE.CylinderGeometry(.085, .085, segHeight, 8), i % 2 === 0 ? whiteMat : redMat);
		seg.position.y = .08 + i * segHeight;
		seg.castShadow = true;
		g.add(seg);
	}
	const hook = new THREE.Mesh(new THREE.TorusGeometry(.15, .085, 8, 12, Math.PI), whiteMat);
	hook.rotation.z = Math.PI / 2;
	hook.position.y = .08 + segCount * segHeight;
	hook.castShadow = true;
	g.add(hook);
	mergeStaticPropMeshes(g);
	return g;
}
/**
* 倒木(横倒しの丸太+苔のパッチ)。2026/08/16 追加。
* 「森に生きてきた時間の長さ」を感じさせる低い横方向のシルエットで、
* 縦に伸びる木だけだと単調になりがちな地面付近を埋めるための小道具。
* 当たり判定なし・低ポリで、不気味な森(ステージ12)向けに苔色を初期値にしている。
*/
function buildFallenLogProp(barkHex = 3812382, mossHex = 3824180) {
	const g = new THREE.Group();
	const barkMat = new THREE.MeshStandardMaterial({
		color: barkHex,
		flatShading: true,
		roughness: 1
	});
	const log = new THREE.Mesh(new THREE.CylinderGeometry(.22, .26, 1.8, 7), barkMat);
	log.rotation.z = Math.PI / 2;
	log.position.y = .22;
	log.castShadow = true;
	g.add(log);
	// 木口(切り株の断面のような年輪の色)
	const endMat = new THREE.MeshStandardMaterial({
		color: 5915952,
		flatShading: true,
		roughness: .9
	});
	const end = new THREE.Mesh(new THREE.CircleGeometry(.22, 7), endMat);
	end.rotation.y = Math.PI / 2;
	end.position.set(-.9, .22, 0);
	g.add(end);
	// 苔のパッチ(上面にいくつか貼り付けて、朽ちた古さを出す)
	const mossMat = new THREE.MeshStandardMaterial({
		color: mossHex,
		flatShading: true,
		roughness: 1
	});
	for (let i = 0; i < 3; i++) {
		const moss = new THREE.Mesh(new THREE.IcosahedronGeometry(.14 + Math.random() * .06, 0), mossMat);
		moss.scale.y = .4;
		moss.position.set(-.5 + i * .55, .34, i % 2 === 0 ? .1 : -.08);
		g.add(moss);
	}
	mergeStaticPropMeshes(g);
	return g;
}
/**
* 発光きのこの群生。2026/08/16 追加。
* 「不気味だけど幻想的」な森の足元を演出する小道具。傘の裏に自己発光の
* MeshStandardMaterial(emissive)を使い、暗い森でもぼんやり自ら光って見える。
*/
function buildGlowMushroomClusterProp(capHex = 7332776, stemHex = 0xd8e8c8, opts) {
	const g = new THREE.Group();
	const stemMat = new THREE.MeshStandardMaterial({
		color: stemHex,
		flatShading: true,
		roughness: .8
	});
	const capMat = new THREE.MeshStandardMaterial({
		color: capHex,
		flatShading: true,
		roughness: .6,
		emissive: new THREE.Color(capHex),
		emissiveIntensity: .9
	});
	const count = 3 + Math.floor(Math.random() * 3);
	for (let i = 0; i < count; i++) {
		const s = .5 + Math.random() * .6;
		// 2026/12/05 変更(描画削減): 以前はキノコごとに中間グループを作っていたが、
		// グループ側の変換は平行移動だけなので、茎と傘を直接 g の子として
		// 絶対位置で置く形に変えた(見た目は完全に同じ)。これにより下の
		// mergeStaticPropMeshes で茎同士・傘同士を各1メッシュに結合できる。
		const angle = Math.random() * Math.PI * 2, dist = Math.random() * .18;
		const mx = Math.cos(angle) * dist, mz = Math.sin(angle) * dist;
		const stem = new THREE.Mesh(new THREE.CylinderGeometry(.03 * s, .045 * s, .22 * s, 6), stemMat);
		stem.position.set(mx, .11 * s, mz);
		g.add(stem);
		const cap = new THREE.Mesh(new THREE.SphereGeometry(.1 * s, 7, 5, 0, Math.PI * 2, 0, Math.PI / 2), capMat);
		cap.position.set(mx, .22 * s, mz);
		g.add(cap);
	}
	mergeStaticPropMeshes(g);
	// ほんのり地面を照らす、控えめな点光源(密集させすぎるとFPS負荷になるため呼び出し側で間引くこと)
	// 2026/12/13 変更(ステージ13〜16の重さ対策): 点光源の数は前方描画では全ピクセルの
	// 計算量に直結する。散布飾りのように数が多い場所では opts.withLight=false で
	// 点光源を付けず、傘の自己発光(emissive)だけで光って見せる。
	// 2026/12/29軽量化: 場面内の点光源が上限(8灯)なら自己発光だけで見せる
	let sceneLights = 0;
	const sc17 = typeof window !== "undefined" ? window.scene : null;
	if (sc17 && typeof sc17.traverse === "function") {
		sc17.traverse((o) => {
			if (o && o.isPointLight) sceneLights++;
		});
	}
	if ((!opts || opts.withLight !== false) && sceneLights < 8) {
		const glow = new THREE.PointLight(capHex, .5, 2.2);
		glow.position.y = .2;
		g.add(glow);
	}
	return g;
}
/**
* 氷の結晶の群生。2026/12/13 追加(実機指摘: ステージ14「こおりの回廊」)。
* 発光きのこの代わりに置く氷の飾り。点光源は持たせず、自己発光とつやだけで
* 青白く見せる(きのこ1群生=点光源1つだった分、描画負荷も下がる)。
*/
function buildIceCrystalClusterProp(glowHex = 0x9fe3ff) {
	const g = new THREE.Group();
	const iceMat = new THREE.MeshStandardMaterial({
		color: 0xcfeaf8,
		flatShading: true,
		roughness: .25,
		metalness: .05,
		emissive: new THREE.Color(glowHex),
		emissiveIntensity: .35,
		transparent: true,
		opacity: .92
	});
	const count = 3 + Math.floor(Math.random() * 3);
	for (let i = 0; i < count; i++) {
		const s = .5 + Math.random() * .7;
		const angle = Math.random() * Math.PI * 2, dist = Math.random() * .22;
		const crystal = new THREE.Mesh(new THREE.ConeGeometry(.14 * s, .85 * s, 6), iceMat);
		crystal.position.set(Math.cos(angle) * dist, .4 * s, Math.sin(angle) * dist);
		crystal.rotation.set((Math.random() - .5) * .45, Math.random() * Math.PI, (Math.random() - .5) * .45);
		crystal.castShadow = true;
		g.add(crystal);
	}
	mergeStaticPropMeshes(g);
	return g;
}
/** 雪だまり。2026/12/13 追加(ステージ14)。平たい雪の山2〜3個。点光源なし。 */
function buildSnowMoundProp(snowHex = 0xeef6fc) {
	const g = new THREE.Group();
	const snowMat = new THREE.MeshStandardMaterial({
		color: snowHex,
		flatShading: true,
		roughness: .65
	});
	const count = 2 + Math.floor(Math.random() * 2);
	for (let i = 0; i < count; i++) {
		const r = .34 + Math.random() * .22;
		const mound = new THREE.Mesh(new THREE.SphereGeometry(r, 9, 6), snowMat);
		mound.scale.y = .42;
		mound.position.set((Math.random() - .5) * .55, r * .3, (Math.random() - .5) * .55);
		mound.castShadow = true;
		mound.receiveShadow = true;
		g.add(mound);
	}
	mergeStaticPropMeshes(g);
	return g;
}
/**
* 人魂・鬼火(ふわふわ浮遊する小さな光の玉)。2026/08/16 追加。
* updateWillOWisps()で毎フレーム呼び出すことで、上下にゆっくり漂う+明滅させる。
* 「木々のすきまから、なにかの視線を感じる」という導入セリフの視覚的な裏付けとして使う。
*/
function buildWillOWispProp(colorHex = 0x9fe8c8) {
	const g = new THREE.Group();
	const canvas = document.createElement("canvas");
	canvas.width = 64;
	canvas.height = 64;
	const ctx = canvas.getContext("2d");
	if (!ctx || typeof ctx.createRadialGradient !== "function") return g;
	const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
	const c = new THREE.Color(colorHex);
	const rgb = `${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)}`;
	grad.addColorStop(0, `rgba(${rgb},0.95)`);
	grad.addColorStop(.4, `rgba(${rgb},0.5)`);
	grad.addColorStop(1, `rgba(${rgb},0)`);
	ctx.fillStyle = grad;
	ctx.fillRect(0, 0, 64, 64);
	const tex = new THREE.CanvasTexture(canvas);
	const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
		map: tex,
		transparent: true,
		depthWrite: false
	}));
	sprite.scale.set(.55, .55, 1);
	g.add(sprite);
	const light = new THREE.PointLight(colorHex, .7, 3.2);
	g.add(light);
	g.userData.wispBaseY = 0;
	// 基準位置は初回更新時に捕捉する(配置側が position を決めてから)。
	// undefined の間は未捕捉。島家具の内側モデルは基準(0,0,0)で捕捉される。
	g.userData.wispBaseX = undefined;
	g.userData.wispBaseZ = undefined;
	g.userData.wispPhase = Math.random() * Math.PI * 2;
	g.userData.wispSpeed = .6 + Math.random() * .4;
	return g;
}
/** 毎フレーム呼び出し、buildWillOWispProp()で作った人魂を上下にふわふわ漂わせる。
* 2026/12/16 修正(モーション点検ループ13): 位相は実時間ではなく環境時計
* (fieldEnvTimeSec)で見る。会話・メニュー・戦闘・縦持ちで止まっている間に
* 位相だけ進んで復帰時に跳ぶのを防ぐ。横移動も「毎フレーム加算」(FPSで
* 振幅が変わる)から基準位置からの絶対配置へ変えた。振幅は旧実装の
* 60fps換算(0.002/frame = 0.12/秒、角速度 sp*0.5 の積分振幅 0.24/sp)。
* timeSec を渡すとその時計で進める(島家具は島側の dt 積算時計を渡す。
* 環境時計はフィールド探索中しか進まないため)。周期・振幅は従来どおり。 */
function updateWillOWisps(wisps, dt, timeSec) {
	const t = typeof timeSec === "number" ? timeSec : typeof window.fieldEnvTimeSec === "function" ? window.fieldEnvTimeSec() : performance.now() * .001;
	void dt;
	wisps.forEach((w) => {
		const ph = w.userData.wispPhase, sp = w.userData.wispSpeed;
		if (typeof w.userData.wispBaseX !== "number") {
			w.userData.wispBaseX = w.position.x;
			w.userData.wispBaseZ = w.position.z;
		}
		w.position.y = w.userData.wispBaseY + .9 + Math.sin(t * sp + ph) * .25;
		w.position.x = w.userData.wispBaseX + Math.sin(t * sp * .5 + ph) * (.24 / sp);
		w.position.z = w.userData.wispBaseZ;
		if (w.children[1]) w.children[1].intensity = .5 + Math.sin(t * sp * 2 + ph) * .25;
	});
}
/* =========================================================
しま広場 用シーナリー (2026/07/25 追加)
ガチャ/パーティ機能の建物・噴水・街灯・ベンチなど、
参考画像のような「広場に建物が並ぶ」構図を再現するためのモデル群
========================================================= */
/** 看板 (canvasテクスチャで文字を描画したプレート) */
function buildSignboard(text, plateColor = "#fff8ec") {
	const canvas = document.createElement("canvas");
	// 2026/12/10 修正(実機指摘): 航行中の距離から島名の看板が読めなかった。
	// テクスチャを 256x96 → 512x192 に高解像度化し、文字に縁取りを足して
	// 遠くでも潰れにくくした (板の大きさと配置は呼び出し側のまま)
	canvas.width = 512;
	canvas.height = 192;
	const ctx = canvas.getContext("2d");
	ctx.fillStyle = plateColor;
	ctx.fillRect(0, 0, 512, 192);
	ctx.strokeStyle = "#2b1810";
	ctx.lineWidth = 16;
	ctx.strokeRect(8, 8, 496, 176);
	ctx.fillStyle = "#3a2a1a";
	// 2026/08/05 修正: 文字数が多い看板(例:「ダイヤショップ」)がはみ出していたため、
	// 横幅に収まるようフォントサイズを自動的に縮小する
	let fontSize = 88;
	ctx.font = `bold ${fontSize}px "M PLUS Rounded 1c", sans-serif`;
	while (ctx.measureText(text).width > 472 && fontSize > 40) {
		fontSize -= 4;
		ctx.font = `bold ${fontSize}px "M PLUS Rounded 1c", sans-serif`;
	}
	ctx.textAlign = "center";
	ctx.textBaseline = "middle";
	// 縁取りで字画を太らせ、遠距離でも読めるようにする
	if (typeof ctx.strokeText === "function") {
		ctx.strokeStyle = "#3a2a1a";
		ctx.lineWidth = Math.max(4, fontSize * .12);
		ctx.lineJoin = "round";
		ctx.strokeText(text, 256, 100);
	}
	ctx.fillText(text, 256, 100);
	const texture = new THREE.CanvasTexture(canvas);
	texture.needsUpdate = true;
	const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.15, .43), new THREE.MeshBasicMaterial({
		map: texture,
		transparent: true
	}));
	return mesh;
}
/** 広場中央の噴水 */
function buildIslandFountain() {
	const g = new THREE.Group();
	const stoneMat = new THREE.MeshStandardMaterial({
		color: 0xe8d9b8,
		flatShading: true,
		roughness: 1
	});
	const trimMat = new THREE.MeshStandardMaterial({
		color: 0xc9a568,
		flatShading: true,
		roughness: .9
	});
	const waterMat = new THREE.MeshStandardMaterial({
		color: 7325920,
		transparent: true,
		opacity: .88,
		roughness: .15
	});
	const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.85, .35, 20), stoneMat);
	baseRing.position.y = .17;
	baseRing.castShadow = true;
	g.add(baseRing);
	const water1 = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, .12, 20), waterMat);
	water1.position.y = .38;
	g.add(water1);
	const midPillar = new THREE.Mesh(new THREE.CylinderGeometry(.28, .36, .55, 12), trimMat);
	midPillar.position.y = .7;
	g.add(midPillar);
	const midRing = new THREE.Mesh(new THREE.CylinderGeometry(.85, .9, .22, 16), stoneMat);
	midRing.position.y = 1.05;
	g.add(midRing);
	const water2 = new THREE.Mesh(new THREE.CylinderGeometry(.75, .75, .08, 16), waterMat);
	water2.position.y = 1.17;
	g.add(water2);
	const topPillar = new THREE.Mesh(new THREE.CylinderGeometry(.14, .2, .5, 10), trimMat);
	topPillar.position.y = 1.42;
	g.add(topPillar);
	const spout = new THREE.Mesh(new THREE.SphereGeometry(.14, 10, 10), new THREE.MeshBasicMaterial({ color: 0xdff5ff }));
	spout.position.y = 1.7;
	g.add(spout);
	// 水しぶき粒子(装飾)
	const dropMat = new THREE.MeshBasicMaterial({
		color: 0xeafcff,
		transparent: true,
		opacity: .85
	});
	for (let i = 0; i < 6; i++) {
		const drop = new THREE.Mesh(new THREE.SphereGeometry(.035, 5, 5), dropMat);
		const a = i / 6 * Math.PI * 2;
		drop.position.set(Math.cos(a) * .25, 1.55 + Math.random() * .1, Math.sin(a) * .25);
		g.add(drop);
	}
	mergeStaticPropMeshes(g);
	return g;
}
/** 食材合成屋の建物 (青い屋根。旧ガチャの建物を転用) */
function buildShopBuilding() {
	const g = new THREE.Group();
	const wallMat = new THREE.MeshStandardMaterial({
		color: 4157360,
		flatShading: true,
		roughness: .9
	});
	const roofMat = new THREE.MeshStandardMaterial({
		color: 2772869,
		flatShading: true,
		roughness: .9
	});
	const trimMat = new THREE.MeshStandardMaterial({
		color: 0xf0d89a,
		flatShading: true
	});
	const doorMat = new THREE.MeshStandardMaterial({
		color: 2832978,
		flatShading: true
	});
	const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.7, 2), wallMat);
	body.position.y = .85;
	body.castShadow = true;
	g.add(body);
	const roof = new THREE.Mesh(new THREE.ConeGeometry(2.05, 1.15, 4), roofMat);
	roof.position.y = 2.25;
	roof.rotation.y = Math.PI / 4;
	roof.castShadow = true;
	g.add(roof);
	const door = new THREE.Mesh(new THREE.BoxGeometry(.6, .95, .08), doorMat);
	door.position.set(0, .48, 1.02);
	g.add(door);
	const awning = new THREE.Mesh(new THREE.BoxGeometry(1.5, .08, .5), trimMat);
	awning.position.set(0, 1.05, 1.15);
	awning.rotation.x = -.15;
	g.add(awning);
	const diamondMat = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
	const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(.24, 0), diamondMat);
	diamond.position.set(0, 1.35, 1.05);
	g.add(diamond);
	const sign = buildSignboard("合成", "#eaf3ff");
	sign.position.set(0, 1.85, 1.02);
	g.add(sign);
	return g;
}
/**
* ダイヤショップの建物 (2026/08/05 追加)
* buildShopBuilding()と同じ構造を踏襲しつつ、紫・銀を基調にした「プレミアム感」のある配色にして
* ガチャの建物(青)・どうぐや(buildHouseBuilding)と見分けがつくようにした。
* ダイヤのテーマカラー(桃紫)とも合わせている。
*/
function buildDiamondShopBuilding() {
	const g = new THREE.Group();
	const wallMat = new THREE.MeshStandardMaterial({
		color: 7027340,
		flatShading: true,
		roughness: .85
	});
	const roofMat = new THREE.MeshStandardMaterial({
		color: 3810656,
		flatShading: true,
		roughness: .85
	});
	const trimMat = new THREE.MeshStandardMaterial({
		color: 0xd8c8f0,
		flatShading: true
	});
	const doorMat = new THREE.MeshStandardMaterial({
		color: 2758720,
		flatShading: true
	});
	const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.7, 2), wallMat);
	body.position.y = .85;
	body.castShadow = true;
	g.add(body);
	const roof = new THREE.Mesh(new THREE.ConeGeometry(2.05, 1.15, 4), roofMat);
	roof.position.y = 2.25;
	roof.rotation.y = Math.PI / 4;
	roof.castShadow = true;
	g.add(roof);
	const door = new THREE.Mesh(new THREE.BoxGeometry(.6, .95, .08), doorMat);
	door.position.set(0, .48, 1.02);
	g.add(door);
	const awning = new THREE.Mesh(new THREE.BoxGeometry(1.5, .08, .5), trimMat);
	awning.position.set(0, 1.05, 1.15);
	awning.rotation.x = -.15;
	g.add(awning);
	// ガチャ建物より一回り大きい宝石飾り(プレミアム感を強調)
	const diamondMat = new THREE.MeshStandardMaterial({
		color: 8378608,
		flatShading: true,
		metalness: .2,
		roughness: .25
	});
	const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(.32, 0), diamondMat);
	diamond.position.set(0, 1.4, 1.05);
	g.add(diamond);
	// 小さい飾りダイヤを左右にも
	[-.55, .55].forEach((sx) => {
		const small = new THREE.Mesh(new THREE.OctahedronGeometry(.14, 0), diamondMat);
		small.position.set(sx, 1.1, 1.05);
		g.add(small);
	});
	const sign = buildSignboard("ダイヤショップ", "#f3e8ff");
	sign.position.set(0, 1.85, 1.02);
	g.add(sign);
	return g;
}
/**
* 船体の形 (2026/12/08 作り直し)。
* 旧: 六角柱(CylinderGeometry)を横倒しにしたもので、甲板より上に船体の頂点が
* 突き出て「船体が2つ重なって見える」と実機で指摘された。
* 新: 横から見た船体の輪郭を押し出して、両端を細く絞った形にする。
* 船首は -z、船尾は +z。甲板(y=0.34)より上には出ない(上縁 y=0.40 は甲板の縁)。
* 戻り値の hull は船パーツの色替え対象、keel は喫水線下の濃い帯。
*/
function buildBoatHullMeshes(hullMat, keelMat) {
	const taperHull = (geo, halfWidth) => {
		const pos = geo.attributes.position;
		for (let i = 0; i < pos.count; i++) {
			const lon = pos.getX(i);
			const t = Math.min(1, Math.abs(lon) / 1.05);
			// 船首は細く尖らせ、船尾は少し残して平らな後ろ姿にする
			const factor = 1 - (lon < 0 ? .82 : .36) * Math.pow(t, 2.2);
			pos.setZ(i, (pos.getZ(i) - halfWidth) * factor + halfWidth);
		}
		pos.needsUpdate = true;
		geo.computeVertexNormals();
	};
	const hullShape = new THREE.Shape();
	hullShape.moveTo(-1.02, .46);
	hullShape.lineTo(-1.07, .16);
	hullShape.lineTo(-.8, -.2);
	hullShape.lineTo(.55, -.28);
	hullShape.lineTo(.78, -.2);
	hullShape.lineTo(.97, .08);
	hullShape.lineTo(.92, .46);
	hullShape.closePath();
	const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
		depth: .88,
		bevelEnabled: true,
		bevelThickness: .02,
		bevelSize: .02,
		bevelSegments: 1
	});
	taperHull(hullGeo, .46);
	const hull = new THREE.Mesh(hullGeo, hullMat);
	hull.rotation.y = -Math.PI / 2;
	hull.position.x = .46;
	hull.castShadow = true;
	const keelShape = new THREE.Shape();
	keelShape.moveTo(-.96, .04);
	keelShape.lineTo(-.74, -.28);
	keelShape.lineTo(.58, -.35);
	keelShape.lineTo(.86, -.24);
	keelShape.lineTo(.93, .04);
	keelShape.closePath();
	const keelGeo = new THREE.ExtrudeGeometry(keelShape, {
		depth: .86,
		bevelEnabled: false
	});
	taperHull(keelGeo, .43);
	const keel = new THREE.Mesh(keelGeo, keelMat);
	keel.rotation.y = -Math.PI / 2;
	keel.position.x = .43;
	return {
		hull,
		keel
	};
}
/**
* 甲板 (2026/12/08 作り直し)。船体の絞りに合わせた上から見た輪郭で作る。
* 旧: 長方形の板で、船首・船尾で船体からはみ出して見えた。
* 船首は -z。上面 y=0.39。
*/
function buildBoatDeckMesh(deckMat) {
	// 2026/12/08 修正: 船体(半幅0.44)より甲板が広く、横からはみ出して重なって見えたため少し狭めた
	const s = new THREE.Shape();
	s.moveTo(0, -.98);
	s.quadraticCurveTo(.31, -.85, .4, -.35);
	s.lineTo(.415, .35);
	s.quadraticCurveTo(.38, .85, .22, .95);
	s.lineTo(-.22, .95);
	s.quadraticCurveTo(-.38, .85, -.415, .35);
	s.lineTo(-.4, -.35);
	s.quadraticCurveTo(-.31, -.85, 0, -.98);
	const geo = new THREE.ExtrudeGeometry(s, {
		depth: .08,
		bevelEnabled: false
	});
	const deck = new THREE.Mesh(geo, deckMat);
	deck.rotation.x = Math.PI / 2;
	deck.position.y = .39;
	return deck;
}
/**
* 港 (桟橋+船)。2026/07/30 追加。
* ここに近づいて話しかけると、ステージ選択画面(専用フルスクリーン)に移動する。
*/
function buildPortDock() {
	const g = new THREE.Group();
	const woodMat = new THREE.MeshStandardMaterial({
		color: 0x9a6a3a,
		flatShading: true,
		roughness: .85
	});
	const postMat = new THREE.MeshStandardMaterial({
		color: 6965800,
		flatShading: true,
		roughness: .9
	});
	const hullMat = new THREE.MeshStandardMaterial({
		color: 0xc85a3a,
		flatShading: true,
		roughness: .8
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
		flatShading: true,
		roughness: .95,
		side: THREE.DoubleSide
	});
	const flagMat = new THREE.MeshStandardMaterial({
		color: 0xc8362a,
		flatShading: true,
		side: THREE.DoubleSide
	});
	// 桟橋 (板を並べて水上に伸ばす)
	const pier = new THREE.Group();
	for (let i = 0; i < 6; i++) {
		const plank = new THREE.Mesh(new THREE.BoxGeometry(1.5, .08, .42), woodMat);
		plank.position.set(0, .02, -.9 - i * .42);
		plank.castShadow = true;
		pier.add(plank);
	}
	// 支柱
	[
		[-.6, -1.1],
		[.6, -1.1],
		[-.6, -3],
		[.6, -3]
	].forEach(([x, z]) => {
		const post = new THREE.Mesh(new THREE.CylinderGeometry(.08, .09, .6, 6), postMat);
		post.position.set(x, -.28, z);
		pier.add(post);
	});
	mergeStaticPropMeshes(pier);
	g.add(pier);
	// 船本体 (桟橋の先に浮かぶ)
	// 2026/08/11 修正: 桟橋の中央に船が置かれていて出港サインと重なって見えていたため、
	// 桟橋の左側(-x方向)へ寄せて設置した。
	const boat = new THREE.Group();
	boat.position.set(-.45, 0, -3.7);
	const keelMat = new THREE.MeshStandardMaterial({
		color: 6965800,
		flatShading: true,
		roughness: .9
	});
	const { hull, keel } = buildBoatHullMeshes(hullMat, keelMat);
	boat.add(hull);
	const deck = buildBoatDeckMesh(deckMat);
	boat.add(deck);
	const mast = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, 1.7, 6), mastMat);
	mast.position.set(0, 1.2, .1);
	boat.add(mast);
	const sailShape = new THREE.Shape();
	sailShape.moveTo(0, .7);
	sailShape.lineTo(0, -.7);
	sailShape.lineTo(.62, -.5);
	sailShape.closePath();
	const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape), sailMat);
	sail.position.set(.03, 1.55, .1);
	sail.rotation.y = Math.PI / 2;
	boat.add(sail);
	const flag = new THREE.Mesh(new THREE.PlaneGeometry(.28, .18), flagMat);
	flag.position.set(0, 2.15, .1);
	boat.add(flag);
	// 2026/12/06 追加(船移動 Phase 4): 土台の船そのものの見栄え引き上げ。
	// 成長部品 (growthGroup) とも船パーツ (partsGroup) とも別レイヤーの常時装備で、
	// 「低ポリでかわいい」流儀のまま、船らしい重みと豪華さを足す。
	// 船首は -z、船尾は +z。主人公の立ち位置 (甲板中央) の頭上は空ける。
	// 船底の濃い帯 (喫水線の下に重みを出す)。形は buildBoatHullMeshes で船体と一緒に作る
	boat.add(keel);
	// 甲板の縁取り (両舷の細いレール)
	[-.46, .46].forEach((rx) => {
		const rail = new THREE.Mesh(new THREE.BoxGeometry(.06, .06, 1.3), keelMat);
		rail.position.set(rx, .47, .05);
		boat.add(rail);
	});
	// 船尾楼 (小さな一段高い甲板) と屋根
	const sternDeck = new THREE.Mesh(new THREE.BoxGeometry(.62, .18, .32), deckMat);
	sternDeck.position.set(0, .48, .72);
	sternDeck.castShadow = true;
	boat.add(sternDeck);
	const sternRoof = new THREE.Mesh(new THREE.BoxGeometry(.68, .05, .38), hullMat);
	sternRoof.position.set(0, .6, .72);
	boat.add(sternRoof);
	// 舵輪 (船尾楼の手前)
	const wheelPost = new THREE.Mesh(new THREE.CylinderGeometry(.03, .035, .3, 6), mastMat);
	wheelPost.position.set(0, .54, .5);
	boat.add(wheelPost);
	const wheel = new THREE.Mesh(new THREE.TorusGeometry(.11, .018, 6, 12), mastMat);
	wheel.position.set(0, .72, .5);
	boat.add(wheel);
	[Math.PI / 4, -Math.PI / 4].forEach((rz) => {
		const spoke = new THREE.Mesh(new THREE.BoxGeometry(.02, .27, .02), mastMat);
		spoke.position.set(0, .72, .5);
		spoke.rotation.z = rz;
		boat.add(spoke);
	});
	// バウスプリット (船首から斜め前に伸びる棒。船首像の土台にもなる)
	const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(.022, .03, .85, 6), mastMat);
	bowsprit.position.set(0, .52, -1.12);
	bowsprit.rotation.x = -.62;
	boat.add(bowsprit);
	// 帆の下端のブーム (帆の裾の横棒)
	const boom = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .68, 6), mastMat);
	boom.position.set(.03, .95, -.21);
	boom.rotation.x = -1.25;
	boat.add(boom);
	// 2026/12/06 追加: 両舷のオール (3本ずつ)。大砲パーツ (z=-0.38/0.34) と
	// 重ならない位置に置く。漕ぐ動きは sailing.ts が速度に連動して付ける。
	// 停泊中は刃が水面すれすれの休止姿勢 (dip 0.30) で止まる。
	const oars = [];
	[-1, 1].forEach((side) => {
		[
			-.72,
			-.02,
			.68
		].forEach((oz) => {
			const pivot = new THREE.Group();
			pivot.position.set(side * .48, .4, oz);
			const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.022, .03, 1.15, 6), keelMat);
			shaft.rotation.z = Math.PI / 2;
			shaft.position.x = side * .5;
			shaft.castShadow = true;
			pivot.add(shaft);
			const blade = new THREE.Mesh(new THREE.BoxGeometry(.36, .02, .12), deckMat);
			blade.position.x = side * 1.02;
			blade.castShadow = true;
			pivot.add(blade);
			const collar = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .07, 6), mastMat);
			collar.rotation.z = Math.PI / 2;
			collar.position.x = side * .05;
			pivot.add(collar);
			pivot.rotation.z = -side * .3;
			boat.add(pivot);
			oars.push({
				pivot,
				side
			});
		});
	});
	boat.userData.oars = oars;
	// 2026/12/04 追加(段階5): 船の成長(applyBoatGrowthTier)で調整する部品への参照を控える。
	// 成長部品のグループと現在の段階もここに持つ(セーブには保存しない。拡張レベルから導く)。
	// 2026/12/06 変更(Phase 4): 船パーツ (ship-parts.ts) が色を付け替える船体と甲板も参照に加え、
	// 素の色と帆の素のマテリアルを控える (パーツを外したときに正確に戻すため)。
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
	boat.userData.bobPhase = Math.random() * Math.PI * 2;
	g.userData.boat = boat;
	g.add(boat);
	const sign = buildSignboard("しゅっぱつ", "#eaf6ff");
	sign.position.set(0, 1.05, -.6);
	sign.rotation.x = -.25;
	g.add(sign);
	return g;
}
/**
* 2026/12/04 追加(段階5): 島の拡張レベルに合わせて船を育てる(案A)。
* 船体と甲板は変えず、マスト・帆・旗の調整と追加部品で成長を表現する。
* レベル0は購入前の姿そのまま(最初の出発は今の船)。
* 追加部品は船首側(-z)と両舷に寄せ、主人公の立ち位置(マストの手前=桟橋寄り、
* ローカル+z側の甲板中央付近)とその頭上は空ける。
* 追加部品は boat.userData.growthGroup にまとめ、各部品グループには
* userData.growthPart の目印を付ける(段階の付け直しで残らないようにするためと、テスト用)。
* @param boat buildPortDock が作った船のグループ
* @param level 拡張レベル 0〜3(getIslandExpansionLevel の値)
*/
function applyBoatGrowthTier(boat, level) {
	if (!boat || !boat.userData || !boat.userData.boatParts) return;
	const lv = Math.max(0, Math.min(3, Math.floor(level) || 0));
	const parts = boat.userData.boatParts;
	const mast = parts.mast;
	const sail = parts.sail;
	const flag = parts.flag;
	if (!mast || !sail || !flag) return;
	// 前回の成長部品を外す(段階を付け直したときに二重に付かないように)
	if (boat.userData.growthGroup) {
		boat.remove(boat.userData.growthGroup);
		// 2026/12/16 修正(モーション点検ループ13・横展開): 外した成長部品の
		// 形状・素材を破棄する(付け直しのたびに漏れていた)。部品専用の
		// 素材だけを持つグループなので、まとめて破棄してよい。
		boat.userData.growthGroup.traverse((o) => {
			if (o.geometry) o.geometry.dispose();
			const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
			mats.forEach((m) => {
				if (m && m.dispose) m.dispose();
			});
		});
		boat.userData.growthGroup = null;
	}
	// マスト: 付け根(甲板の上 y=0.35)は変えず、レベル1で少し・レベル3でさらに伸ばす
	const mastScaleY = lv >= 3 ? 1.35 : lv >= 1 ? 1.18 : 1;
	const mastHeight = 1.7 * mastScaleY;
	mast.scale.y = mastScaleY;
	mast.position.y = .35 + mastHeight / 2;
	const mastTop = .35 + mastHeight;
	// 帆: レベル1から大きくする
	if (lv >= 1) {
		sail.scale.set(1.2, 1.2, 1);
		sail.position.y = 1.6;
	} else {
		sail.scale.set(1, 1, 1);
		sail.position.y = 1.55;
	}
	// 旗: レベル1から大きくし、マストのてっぺんに追従させる
	const flagScale = lv >= 1 ? 1.5 : 1;
	flag.scale.set(flagScale, flagScale, 1);
	flag.position.y = lv >= 1 ? mastTop + .14 : 2.15;
	boat.userData.growthLevel = lv;
	if (lv === 0) return;
	const woodMat = new THREE.MeshStandardMaterial({
		color: 0x9a6a3a,
		flatShading: true,
		roughness: .85
	});
	const darkWoodMat = new THREE.MeshStandardMaterial({
		color: 6965800,
		flatShading: true,
		roughness: .9
	});
	const goldMat = new THREE.MeshStandardMaterial({
		color: 0xd9a441,
		flatShading: true,
		roughness: .6
	});
	const glowMat = new THREE.MeshStandardMaterial({
		color: 0xffc46b,
		emissive: 0xff9a2a,
		emissiveIntensity: .9,
		flatShading: true
	});
	const cabinMat = new THREE.MeshStandardMaterial({
		color: 0xf3e2c7,
		flatShading: true,
		roughness: .85
	});
	const roofMat = new THREE.MeshStandardMaterial({
		color: 0xc85a3a,
		flatShading: true,
		roughness: .8
	});
	const topsailMat = new THREE.MeshStandardMaterial({
		color: 0xfffaf0,
		flatShading: true,
		roughness: .95,
		side: THREE.DoubleSide
	});
	const g = new THREE.Group();
	g.name = "boatGrowth";
	// レベル1: 旗の金色の縁取りと紋章(旗のすぐ後ろ・前に重ねる)
	if (lv >= 1) {
		const trimGroup = new THREE.Group();
		trimGroup.userData.growthPart = "flagTrim";
		const trim = new THREE.Mesh(new THREE.PlaneGeometry(.5, .35), goldMat);
		trim.position.set(0, flag.position.y, .094);
		const emblem = new THREE.Mesh(new THREE.CircleGeometry(.055, 12), goldMat);
		emblem.position.set(0, flag.position.y, .107);
		trimGroup.add(trim);
		trimGroup.add(emblem);
		g.add(trimGroup);
	}
	// レベル2: 船首のランタン、両舷の樽、船首寄りの木箱
	if (lv >= 2) {
		const lanternGroup = new THREE.Group();
		lanternGroup.userData.growthPart = "lantern";
		const pole = new THREE.Mesh(new THREE.CylinderGeometry(.03, .035, .8, 6), darkWoodMat);
		pole.position.set(.3, .79, -.88);
		pole.castShadow = true;
		const lampBody = new THREE.Mesh(new THREE.BoxGeometry(.15, .2, .15), glowMat);
		lampBody.position.set(.3, 1.27, -.88);
		const lampCap = new THREE.Mesh(new THREE.ConeGeometry(.13, .1, 4), darkWoodMat);
		lampCap.position.set(.3, 1.42, -.88);
		lanternGroup.add(pole);
		lanternGroup.add(lampBody);
		lanternGroup.add(lampCap);
		g.add(lanternGroup);
		[-.36, .36].forEach((bx) => {
			const barrelGroup = new THREE.Group();
			barrelGroup.userData.growthPart = "barrel";
			const body = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .3, 8), woodMat);
			body.position.set(bx, .54, -.05);
			body.castShadow = true;
			const band = new THREE.Mesh(new THREE.CylinderGeometry(.125, .125, .05, 8), darkWoodMat);
			band.position.set(bx, .54, -.05);
			barrelGroup.add(body);
			barrelGroup.add(band);
			g.add(barrelGroup);
		});
		const crateGroup = new THREE.Group();
		crateGroup.userData.growthPart = "crate";
		const crate = new THREE.Mesh(new THREE.BoxGeometry(.26, .26, .26), woodMat);
		crate.position.set(-.38, .52, -.55);
		crate.castShadow = true;
		const crateLid = new THREE.Mesh(new THREE.BoxGeometry(.29, .05, .29), darkWoodMat);
		crateLid.position.set(-.38, .67, -.55);
		crateGroup.add(crate);
		crateGroup.add(crateLid);
		g.add(crateGroup);
	}
	// レベル3: 船首の小さな船室と、マスト上部の小さい第2の帆
	if (lv >= 3) {
		const cabinGroup = new THREE.Group();
		cabinGroup.userData.growthPart = "cabin";
		const cabinBody = new THREE.Mesh(new THREE.BoxGeometry(.5, .5, .5), cabinMat);
		cabinBody.position.set(0, .64, -.58);
		cabinBody.castShadow = true;
		const cabinRoof = new THREE.Mesh(new THREE.BoxGeometry(.62, .09, .62), roofMat);
		cabinRoof.position.set(0, .94, -.58);
		const cabinWindow = new THREE.Mesh(new THREE.PlaneGeometry(.16, .16), glowMat);
		cabinWindow.position.set(0, .68, -.84);
		cabinWindow.rotation.y = Math.PI;
		const cabinDoor = new THREE.Mesh(new THREE.PlaneGeometry(.2, .34), darkWoodMat);
		cabinDoor.position.set(0, .56, -.32);
		cabinGroup.add(cabinBody);
		cabinGroup.add(cabinRoof);
		cabinGroup.add(cabinWindow);
		cabinGroup.add(cabinDoor);
		g.add(cabinGroup);
		const topsailGroup = new THREE.Group();
		topsailGroup.userData.growthPart = "topsail";
		const topShape = new THREE.Shape();
		topShape.moveTo(0, .3);
		topShape.lineTo(0, -.3);
		topShape.lineTo(.38, -.22);
		topShape.closePath();
		const topsail = new THREE.Mesh(new THREE.ShapeGeometry(topShape), topsailMat);
		topsail.position.set(-.03, 2.42, .1);
		topsail.rotation.y = Math.PI / 2;
		topsailGroup.add(topsail);
		g.add(topsailGroup);
	}
	boat.add(g);
	boat.userData.growthGroup = g;
}
/** パーティ編成の建物 (赤い屋根、丸窓) */
function buildHouseBuilding() {
	const g = new THREE.Group();
	const wallMat = new THREE.MeshStandardMaterial({
		color: 0xd6714a,
		flatShading: true,
		roughness: .9
	});
	const roofMat = new THREE.MeshStandardMaterial({
		color: 0x9c3a2e,
		flatShading: true,
		roughness: .9
	});
	const trimMat = new THREE.MeshStandardMaterial({
		color: 0xf0d89a,
		flatShading: true
	});
	const doorMat = new THREE.MeshStandardMaterial({
		color: 5911328,
		flatShading: true
	});
	const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.7, 2), wallMat);
	body.position.y = .85;
	body.castShadow = true;
	g.add(body);
	const roof = new THREE.Mesh(new THREE.ConeGeometry(2.05, 1.15, 4), roofMat);
	roof.position.y = 2.25;
	roof.rotation.y = Math.PI / 4;
	roof.castShadow = true;
	g.add(roof);
	const door = new THREE.Mesh(new THREE.BoxGeometry(.6, .95, .08), doorMat);
	door.position.set(0, .48, 1.02);
	g.add(door);
	[-.75, .75].forEach((x) => {
		const windowPane = new THREE.Mesh(new THREE.CircleGeometry(.24, 16), trimMat);
		windowPane.position.set(x, 1.1, 1.01);
		g.add(windowPane);
	});
	const sign = buildSignboard("どうぐや", "#fff1ea");
	sign.position.set(0, 1.85, 1.02);
	g.add(sign);
	return g;
}
/** 街灯 */
function buildLamppost() {
	const g = new THREE.Group();
	const poleMat = new THREE.MeshStandardMaterial({
		color: 3813926,
		flatShading: true
	});
	const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, 1.8, 8), poleMat);
	pole.position.y = .9;
	g.add(pole);
	const armMat = new THREE.MeshStandardMaterial({
		color: 3813926,
		flatShading: true
	});
	const arm = new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 10), armMat);
	arm.position.y = 1.82;
	g.add(arm);
	const glow = new THREE.Mesh(new THREE.SphereGeometry(.15, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfff2c0 }));
	glow.position.y = 1.82;
	g.add(glow);
	const light = new THREE.PointLight(0xfff0c0, .5, 3.5, 2);
	light.position.y = 1.82;
	g.add(light);
	return g;
}
/** ベンチ */
/**
* 釣り桟橋 (2026/08/05 追加)。
* これまで釣り場は砂浜の上にマーカーが1つ浮いているだけだったのを、
* 「しっかり釣れる場所」として、水面へ張り出す木製の桟橋+柵+木箱に作り替えた。
* ローカル座標で+Z方向へlengthぶん伸びる形で作り、呼び出し側でposition/rotation.yを設定して使う。
*/
function buildFishingDock(length = 3.6) {
	const g = new THREE.Group();
	const woodMat = new THREE.MeshStandardMaterial({
		color: 0x9c6a3e,
		flatShading: true,
		roughness: .9
	});
	const darkMat = new THREE.MeshStandardMaterial({
		color: 7029798,
		flatShading: true,
		roughness: .9
	});
	const postMat = new THREE.MeshStandardMaterial({
		color: 5913120,
		flatShading: true,
		roughness: .9
	});
	// 板張りの通路 (何枚かの板をすこしずつ色違いで並べて、木の板感を出す)
	const plankCount = Math.max(4, Math.round(length / .42));
	for (let i = 0; i < plankCount; i++) {
		const plank = new THREE.Mesh(new THREE.BoxGeometry(1.1, .1, .4), i % 2 === 0 ? woodMat : darkMat);
		plank.position.set(0, .02, .25 + i * .42);
		plank.castShadow = true;
		plank.receiveShadow = true;
		g.add(plank);
	}
	// 支柱 (水中に立つ杭)
	for (let i = 0; i < plankCount; i += 2) {
		[-.5, .5].forEach((sx) => {
			const post = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, .55, 6), postMat);
			post.position.set(sx, -.25, .25 + i * .42);
			g.add(post);
		});
	}
	// 手すり (両側、桟橋の途中から先だけ)
	[-.52, .52].forEach((sx) => {
		const rail = new THREE.Mesh(new THREE.BoxGeometry(.05, .05, length * .7), woodMat);
		rail.position.set(sx, .42, length * .5 + length * .1);
		g.add(rail);
		for (let i = 0; i < 4; i++) {
			const post = new THREE.Mesh(new THREE.BoxGeometry(.05, .4, .05), woodMat);
			post.position.set(sx, .22, length * .25 + i * (length * .5 / 3));
			g.add(post);
		}
	});
	// 先端の木箱 (釣った魚を入れるイメージ)
	const crate = new THREE.Mesh(new THREE.BoxGeometry(.3, .26, .3), darkMat);
	crate.position.set(.35, .15, length - .35);
	crate.rotation.y = .3;
	crate.castShadow = true;
	g.add(crate);
	const crateBandMat = new THREE.MeshStandardMaterial({
		color: 3811864,
		flatShading: true
	});
	[-.08, .08].forEach((oy) => {
		const band = new THREE.Mesh(new THREE.BoxGeometry(.31, .03, .31), crateBandMat);
		band.position.set(.35, .06 + oy + .1, length - .35);
		band.rotation.y = .3;
		g.add(band);
	});
	// 先端のランタン(棒+灯り)
	const lanternPole = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .7, 6), postMat);
	lanternPole.position.set(-.4, .35, length - .3);
	g.add(lanternPole);
	const lanternGlow = new THREE.Mesh(new THREE.SphereGeometry(.08, 8, 8), new THREE.MeshStandardMaterial({
		color: 0xffd88a,
		emissive: 0xffb84a,
		emissiveIntensity: .6,
		flatShading: true
	}));
	lanternGlow.position.set(-.4, .68, length - .3);
	g.add(lanternGlow);
	// ロープでまとめた小さな網(装飾)
	const netMat = new THREE.MeshStandardMaterial({
		color: 0xd8c8a0,
		flatShading: true,
		wireframe: true
	});
	const net = new THREE.Mesh(new THREE.SphereGeometry(.18, 8, 6), netMat);
	net.position.set(.42, .5, length * .4);
	g.add(net);
	mergeStaticPropMeshes(g);
	return g;
}
function buildBench() {
	const g = new THREE.Group();
	const woodMat = new THREE.MeshStandardMaterial({
		color: 0x9c6a3e,
		flatShading: true
	});
	const seat = new THREE.Mesh(new THREE.BoxGeometry(.9, .08, .35), woodMat);
	seat.position.y = .35;
	g.add(seat);
	const back = new THREE.Mesh(new THREE.BoxGeometry(.9, .35, .06), woodMat);
	back.position.set(0, .55, -.15);
	g.add(back);
	[-.35, .35].forEach((x) => {
		const leg = new THREE.Mesh(new THREE.BoxGeometry(.08, .35, .3), woodMat);
		leg.position.set(x, .17, 0);
		g.add(leg);
	});
	mergeStaticPropMeshes(g);
	return g;
}
/**
* クリームのソファ (2026/12/09 追加: 迷宮再設計 Phase 1)
* ステージ1の深い隠しで手に入る家具。スポンジ色の座面にクリームの背もたれと
* いちごのクッションを載せた、ケーキみたいなソファ。
*/
function buildCreamSofa() {
	const g = new THREE.Group();
	const spongeMat = new THREE.MeshStandardMaterial({
		color: 0xf2c078,
		flatShading: true
	});
	const creamMat = new THREE.MeshStandardMaterial({
		color: 0xfff6e8,
		flatShading: true
	});
	const berryMat = new THREE.MeshStandardMaterial({
		color: 0xe8455a,
		flatShading: true
	});
	const leafMat = new THREE.MeshStandardMaterial({
		color: 5941344,
		flatShading: true
	});
	// 座面(スポンジ)
	const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, .32, .7), spongeMat);
	seat.position.y = .28;
	seat.castShadow = true;
	g.add(seat);
	// 座面のクリーム(少しはみ出す)
	const seatCream = new THREE.Mesh(new THREE.BoxGeometry(1.56, .1, .76), creamMat);
	seatCream.position.y = .47;
	seatCream.castShadow = true;
	g.add(seatCream);
	// 背もたれ(クリーム)
	const back = new THREE.Mesh(new THREE.BoxGeometry(1.5, .55, .18), creamMat);
	back.position.set(0, .72, -.28);
	back.castShadow = true;
	g.add(back);
	// 肘掛け(クリームの渦のイメージで丸みのある箱)
	[-.72, .72].forEach((x) => {
		const arm = new THREE.Mesh(new THREE.BoxGeometry(.2, .42, .7), creamMat);
		arm.position.set(x, .55, 0);
		arm.castShadow = true;
		g.add(arm);
		const swirl = new THREE.Mesh(new THREE.ConeGeometry(.11, .16, 8), creamMat);
		swirl.position.set(x, .84, .18);
		g.add(swirl);
	});
	// 脚(スポンジ)
	[-.62, .62].forEach((x) => {
		[-.24, .24].forEach((z) => {
			const leg = new THREE.Mesh(new THREE.BoxGeometry(.12, .14, .12), spongeMat);
			leg.position.set(x, .07, z);
			g.add(leg);
		});
	});
	// いちごのクッション
	const cushion = new THREE.Mesh(new THREE.SphereGeometry(.17, 10, 8), berryMat);
	cushion.scale.set(1, .85, .7);
	cushion.position.set(-.32, .62, -.12);
	cushion.castShadow = true;
	g.add(cushion);
	const leaf = new THREE.Mesh(new THREE.ConeGeometry(.07, .09, 6), leafMat);
	leaf.position.set(-.32, .78, -.12);
	g.add(leaf);
	mergeStaticPropMeshes(g);
	return g;
}
/**
* プリンの床 (2026/12/09 追加・迷宮再設計 Phase 1)
* 乗ると跳ねる床。プルプルの揺れは updatePuddingFloors 側で group の
* scale を揺らすため、ここでは静的マージしない。
*/
function buildPuddingFloor() {
	const g = new THREE.Group();
	const custardMat = new THREE.MeshStandardMaterial({
		color: 0xf6cf6b,
		flatShading: true
	});
	const caramelMat = new THREE.MeshStandardMaterial({
		color: 0xc47b33,
		flatShading: true
	});
	const cherryMat = new THREE.MeshStandardMaterial({
		color: 0xd92b3a,
		flatShading: true
	});
	const plateMat = new THREE.MeshStandardMaterial({
		color: 0xfff6e8,
		flatShading: true
	});
	// お皿
	const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.2, .1, 18), plateMat);
	plate.position.y = .05;
	plate.receiveShadow = true;
	g.add(plate);
	// プリン本体(上が少し狭い台形)
	const body = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.24, .52, 18), custardMat);
	body.position.y = .36;
	body.castShadow = true;
	g.add(body);
	// カラメルの天面(少し垂れるイメージで薄い円盤+縁)
	const top = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1, .1, 18), caramelMat);
	top.position.y = .65;
	top.castShadow = true;
	g.add(top);
	// さくらんぼ
	const cherry = new THREE.Mesh(new THREE.SphereGeometry(.17, 10, 8), cherryMat);
	cherry.position.y = .84;
	cherry.castShadow = true;
	g.add(cherry);
	return g;
}
/**
* 焼き網の床 (2026/12/09 追加・迷宮再設計 Phase 3 ステージ7)
* 1セル分の焼き網。鉄の格子の下で炭が赤く光る。乗ってもダメージは無く、
* 踏むとジューッと焼けて敵が寄ってくる「火加減」ギミックの床。炭の光は
* userData.embers に入れ、呼び出し側が明滅させる。
*/
function buildGrillCellProp() {
	const g = new THREE.Group();
	const frameMat = new THREE.MeshStandardMaterial({
		color: 3025448,
		flatShading: true,
		roughness: .7,
		metalness: .4
	});
	const barMat = new THREE.MeshStandardMaterial({
		color: 4867136,
		flatShading: true,
		roughness: .5,
		metalness: .6
	});
	// 2026/12/10 変更: 焚き火に見えないよう炭の光を強め、熱い鉄板だと分かる形にした
	const emberMat = new THREE.MeshStandardMaterial({
		color: 0xff5a1e,
		emissive: 0xff3c00,
		emissiveIntensity: 1.25,
		flatShading: true
	});
	const rimMat = new THREE.MeshStandardMaterial({
		color: 0xff7a1e,
		emissive: 0xff4d00,
		emissiveIntensity: .9,
		flatShading: true,
		roughness: .5
	});
	// 炭火の面
	const embers = new THREE.Mesh(new THREE.BoxGeometry(3.4, .12, 3.4), emberMat);
	embers.position.y = .06;
	embers.receiveShadow = true;
	g.add(embers);
	g.userData.embers = embers;
	// 枠
	const frame = new THREE.Mesh(new THREE.BoxGeometry(3.7, .16, 3.7), frameMat);
	frame.position.y = .02;
	g.add(frame);
	// 枠の縁のオレンジの縁取り (熱い鉄板の目印)
	for (const [rx, rz, rw, rd] of [
		[
			0,
			-1.8,
			3.7,
			.12
		],
		[
			0,
			1.8,
			3.7,
			.12
		],
		[
			-1.8,
			0,
			.12,
			3.7
		],
		[
			1.8,
			0,
			.12,
			3.7
		]
	]) {
		const rim = new THREE.Mesh(new THREE.BoxGeometry(rw, .2, rd), rimMat);
		rim.position.set(rx, .12, rz);
		g.add(rim);
	}
	// 格子 (縦横の鉄棒)
	for (let i = -2; i <= 2; i++) {
		const barV = new THREE.Mesh(new THREE.BoxGeometry(.09, .07, 3.5), barMat);
		barV.position.set(i * .7, .16, 0);
		g.add(barV);
		const barH = new THREE.Mesh(new THREE.BoxGeometry(3.5, .07, .09), barMat);
		barH.position.set(0, .16, i * .7);
		g.add(barH);
	}
	// 湯気 (白い粒が上がる。呼び出し側が userData.steamPuffs を動かす)
	const steamPuffs = [];
	for (let i = 0; i < 6; i++) {
		const puff = new THREE.Mesh(new THREE.SphereGeometry(.2 + i % 3 * .06, 8, 6), new THREE.MeshStandardMaterial({
			color: 0xffffff,
			flatShading: true,
			transparent: true,
			opacity: .4,
			roughness: 1
		}));
		const sx = Math.sin(i * 2.4) * .9;
		const sz = Math.cos(i * 1.9) * .9;
		puff.position.set(sx, .4, sz);
		g.add(puff);
		steamPuffs.push({
			mesh: puff,
			phase: i / 6,
			x: sx,
			z: sz
		});
	}
	g.userData.steamPuffs = steamPuffs;
	return g;
}
/**
* ポップコーンの鉄板 (2026/12/09 追加・迷宮再設計 Phase 3 ステージ7)
* 鉄板の上でコーンが弾ける足場。userData.kernel (弾ける前の粒) と
* userData.puff (弾けたあとの白いふくらみ) を呼び出し側が周期で切り替える。
*/
function buildPopcornLauncherProp() {
	const g = new THREE.Group();
	const plateMat = new THREE.MeshStandardMaterial({
		color: 3815998,
		flatShading: true,
		roughness: .45,
		metalness: .65
	});
	const kernelMat = new THREE.MeshStandardMaterial({
		color: 0xf6cf6b,
		flatShading: true,
		roughness: .6
	});
	const puffMat = new THREE.MeshStandardMaterial({
		color: 0xfff6e8,
		flatShading: true,
		roughness: .9
	});
	const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.6, .14, 18), plateMat);
	plate.position.y = .07;
	plate.receiveShadow = true;
	plate.castShadow = true;
	g.add(plate);
	// 2026/12/10 追加: 網と同じオレンジの縁取りと湯気で「熱い鉄板」の見た目をそろえる
	const rim = new THREE.Mesh(new THREE.TorusGeometry(1.52, .07, 8, 24), new THREE.MeshStandardMaterial({
		color: 0xff7a1e,
		emissive: 0xff4d00,
		emissiveIntensity: .9,
		flatShading: true,
		roughness: .5
	}));
	rim.rotation.x = -Math.PI / 2;
	rim.position.y = .15;
	g.add(rim);
	const steamPuffs = [];
	for (let i = 0; i < 4; i++) {
		const puff = new THREE.Mesh(new THREE.SphereGeometry(.15 + i % 2 * .05, 8, 6), new THREE.MeshStandardMaterial({
			color: 0xffffff,
			flatShading: true,
			transparent: true,
			opacity: .35,
			roughness: 1
		}));
		const sx = Math.sin(i * 2.1 + .7) * .7;
		const sz = Math.cos(i * 1.7 + .4) * .7;
		puff.position.set(sx, .35, sz);
		g.add(puff);
		steamPuffs.push({
			mesh: puff,
			phase: i / 4,
			x: sx,
			z: sz
		});
	}
	g.userData.steamPuffs = steamPuffs;
	// 弾ける前のコーンの粒
	const kernel = new THREE.Mesh(new THREE.SphereGeometry(.3, 8, 6), kernelMat);
	kernel.position.y = .34;
	kernel.scale.set(1, 1.25, 1);
	kernel.castShadow = true;
	g.add(kernel);
	g.userData.kernel = kernel;
	// 弾けたあとの白いふくらみ (球の集まり)
	const puff = new THREE.Group();
	const puffSpots = [
		[
			0,
			.42,
			0,
			.34
		],
		[
			.3,
			.3,
			.12,
			.24
		],
		[
			-.28,
			.3,
			-.1,
			.22
		],
		[
			.1,
			.3,
			-.3,
			.2
		],
		[
			-.12,
			.32,
			.28,
			.2
		]
	];
	for (const [px, py, pz, pr] of puffSpots) {
		const s = new THREE.Mesh(new THREE.SphereGeometry(pr, 8, 6), puffMat);
		s.position.set(px, py, pz);
		s.castShadow = true;
		puff.add(s);
	}
	puff.visible = false;
	g.add(puff);
	g.userData.puff = puff;
	return g;
}
/**
* 火柱 (2026/12/09 追加・迷宮再設計 Phase 3 ステージ7)
* 周期で噴き上がる炎の柱。userData.flame の scale.y を呼び出し側が
* 周期に合わせて伸縮させる。ダメージは無く、噴いている間だけ通れない。
*/
function buildFlamePillarProp() {
	const g = new THREE.Group();
	const baseMat = new THREE.MeshStandardMaterial({
		color: 2757648,
		flatShading: true,
		roughness: .9
	});
	const flameMat = new THREE.MeshStandardMaterial({
		color: 0xff7a1e,
		emissive: 0xff4d00,
		emissiveIntensity: 1.1,
		flatShading: true,
		transparent: true,
		opacity: .92
	});
	const coreMat = new THREE.MeshStandardMaterial({
		color: 0xffd23e,
		emissive: 0xffb300,
		emissiveIntensity: 1.2,
		flatShading: true,
		transparent: true,
		opacity: .95
	});
	const base = new THREE.Mesh(new THREE.CylinderGeometry(.95, 1.1, .22, 12), baseMat);
	base.position.y = .11;
	base.receiveShadow = true;
	g.add(base);
	const flame = new THREE.Group();
	const outer = new THREE.Mesh(new THREE.ConeGeometry(.85, 3.2, 10), flameMat);
	outer.position.y = 1.7;
	flame.add(outer);
	const core = new THREE.Mesh(new THREE.ConeGeometry(.48, 2.3, 8), coreMat);
	core.position.y = 1.25;
	flame.add(core);
	flame.scale.set(1, .04, 1);
	g.add(flame);
	g.userData.flame = flame;
	return g;
}
/**
* 鉄板テーブル (2026/12/09 追加・迷宮再設計 Phase 3 ステージ7の隠し家具)
* 黒い鉄板の天板に脚が付いたテーブル。焼けた食材の小物をのせてある。
*/
function buildIronTableProp() {
	const g = new THREE.Group();
	const plateMat = new THREE.MeshStandardMaterial({
		color: 3026482,
		flatShading: true,
		roughness: .4,
		metalness: .6
	});
	const legMat = new THREE.MeshStandardMaterial({
		color: 4862496,
		flatShading: true,
		roughness: .85
	});
	const top = new THREE.Mesh(new THREE.BoxGeometry(1.7, .1, 1.1), plateMat);
	top.position.y = .62;
	top.castShadow = true;
	top.receiveShadow = true;
	g.add(top);
	for (const [lx, lz] of [
		[-.72, -.42],
		[.72, -.42],
		[-.72, .42],
		[.72, .42]
	]) {
		const leg = new THREE.Mesh(new THREE.BoxGeometry(.1, .6, .1), legMat);
		leg.position.set(lx, .3, lz);
		leg.castShadow = true;
		g.add(leg);
	}
	// 鉄板の上の食材 (肉と野菜の小物)
	const meatMat = new THREE.MeshStandardMaterial({
		color: 0xb5503c,
		flatShading: true,
		roughness: .7
	});
	const vegMat = new THREE.MeshStandardMaterial({
		color: 6473578,
		flatShading: true,
		roughness: .7
	});
	const meat = new THREE.Mesh(new THREE.BoxGeometry(.5, .1, .34), meatMat);
	meat.position.set(-.35, .72, .05);
	meat.castShadow = true;
	g.add(meat);
	const veg = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .08, 8), vegMat);
	veg.position.set(.38, .71, -.15);
	veg.castShadow = true;
	g.add(veg);
	const veg2 = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .08, 8), vegMat);
	veg2.position.set(.55, .71, .22);
	g.add(veg2);
	return g;
}
/**
* 冷蔵庫 (2026/12/09 追加・迷宮再設計 Phase 3 ステージ7の冷蔵室)
* 白い箱型の冷蔵庫。扉の線と取っ手だけのシンプルな見た目。
*/
function buildFridgeProp() {
	const g = new THREE.Group();
	const bodyMat = new THREE.MeshStandardMaterial({
		color: 0xeef4f8,
		flatShading: true,
		roughness: .35,
		metalness: .15
	});
	const lineMat = new THREE.MeshStandardMaterial({
		color: 0xb9c8d2,
		flatShading: true,
		roughness: .5
	});
	const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2, .8), bodyMat);
	body.position.y = 1;
	body.castShadow = true;
	body.receiveShadow = true;
	g.add(body);
	const doorLine = new THREE.Mesh(new THREE.BoxGeometry(1.12, .05, .82), lineMat);
	doorLine.position.y = 1.35;
	g.add(doorLine);
	const handle = new THREE.Mesh(new THREE.BoxGeometry(.07, .5, .07), lineMat);
	handle.position.set(.42, 1.55, .44);
	g.add(handle);
	return g;
}
/**
* ピエロのポップコーン (2026/12/09 追加: ダブルアップイベント大刷新)
* 謎の老人に代わる運試しのピエロ。体は箱型(手足なし)、頭の上にポップコーンの
* 帽子、赤い鼻。お手玉のボール3つは userData.balls に入れ、呼び出し側が
* 毎フレーム回す。スポットライトの輪は半透明の円錐で表す。
*/
function buildPopcornClown() {
	const g = new THREE.Group();
	const bodyMatA = new THREE.MeshStandardMaterial({
		color: 0xd92b3a,
		flatShading: true
	});
	const bodyMatB = new THREE.MeshStandardMaterial({
		color: 0xfff6e8,
		flatShading: true
	});
	const skinMat = new THREE.MeshStandardMaterial({
		color: 0xffe3c2,
		flatShading: true
	});
	const noseMat = new THREE.MeshStandardMaterial({
		color: 0xe33b3b,
		flatShading: true
	});
	const popMat = new THREE.MeshStandardMaterial({
		color: 0xfff3d6,
		flatShading: true
	});
	const popMatB = new THREE.MeshStandardMaterial({
		color: 0xf6cf6b,
		flatShading: true
	});
	// 箱型の体(赤と白の縦じま: 細い箱を並べる)
	for (let i = 0; i < 5; i++) {
		const stripe = new THREE.Mesh(new THREE.BoxGeometry(.16, .85, .5), i % 2 === 0 ? bodyMatA : bodyMatB);
		stripe.position.set(-.32 + i * .16, .55, 0);
		stripe.castShadow = true;
		g.add(stripe);
	}
	// 丸い頭と赤い鼻
	const head = new THREE.Mesh(new THREE.SphereGeometry(.3, 12, 10), skinMat);
	head.position.y = 1.25;
	head.castShadow = true;
	g.add(head);
	const nose = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 8), noseMat);
	nose.position.set(0, 1.22, .3);
	g.add(nose);
	// ポップコーンの帽子(小さな球の集まり)
	const hat = new THREE.Group();
	const hatSpots = [
		[
			0,
			.16,
			0
		],
		[
			.16,
			.1,
			.06
		],
		[
			-.16,
			.1,
			-.04
		],
		[
			.05,
			.12,
			.16
		],
		[
			-.06,
			.13,
			-.15
		],
		[
			.1,
			.22,
			-.08
		]
	];
	hatSpots.forEach(([hx, hy, hz], i) => {
		const pop = new THREE.Mesh(new THREE.SphereGeometry(.11, 7, 6), i % 2 === 0 ? popMat : popMatB);
		pop.position.set(hx, hy, hz);
		hat.add(pop);
	});
	hat.position.y = 1.48;
	g.add(hat);
	// お手玉のボール3つ(呼び出し側が回す)
	const ballColors = [
		0xd92b3a,
		3898851,
		0xf6cf6b
	];
	const balls = ballColors.map((color) => {
		const ball = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 8), new THREE.MeshStandardMaterial({
			color,
			flatShading: true
		}));
		g.add(ball);
		return ball;
	});
	g.userData.balls = balls;
	// スポットライトの輪(半透明の円錐)
	const cone = new THREE.Mesh(new THREE.ConeGeometry(.85, 2.6, 20, 1, true), new THREE.MeshBasicMaterial({
		color: 0xffe9a8,
		transparent: true,
		opacity: .13,
		side: THREE.DoubleSide,
		depthWrite: false
	}));
	cone.position.y = 1.3;
	g.add(cone);
	g.userData.spotlight = cone;
	return g;
}
window.buildPopcornClown = buildPopcornClown;
/**
* 悪夢のポップコーンピエロ (2026/12/10 追加: ユーザー決定「かなり強い、見たことない敵」)
* 2026/12/29 候補C「コーン帽+ポップコーン襟」で刷新(kani決定「ポップコーンピエロはCで」)。
* とうもろこしの粒の三角帽子、首まわりを一周するはじけた粒の襟、粒の鼻と手。
* 容器のふちからも粒があふれる。外部素材は使わず手組みのまま。
* 捕獲不可・図鑑には載らない。
*/
function buildNightmareClown() {
	const g = new THREE.Group();
	const stripeA = new THREE.MeshStandardMaterial({
		color: 9376800,
		flatShading: true
	});
	const stripeB = new THREE.MeshStandardMaterial({
		color: 0xe8ddc8,
		flatShading: true
	});
	const faceMat = new THREE.MeshStandardMaterial({
		color: 0xf7f1e3,
		flatShading: true
	});
	const noseMat = new THREE.MeshStandardMaterial({
		color: 0xc40f2e,
		flatShading: true,
		emissive: 5571856
	});
	const eyeMat = new THREE.MeshStandardMaterial({
		color: 1575460,
		flatShading: true,
		emissive: 3803742,
		emissiveIntensity: .7
	});
	const darkMat = new THREE.MeshStandardMaterial({
		color: 2365218,
		flatShading: true
	});
	const popMat = new THREE.MeshStandardMaterial({
		color: 0xfff3d6,
		flatShading: true
	});
	const popMatB = new THREE.MeshStandardMaterial({
		color: 0xf6cf6b,
		flatShading: true
	});
	const popMatC = new THREE.MeshStandardMaterial({
		color: 0xe8a83e,
		flatShading: true
	});
	// はじけた粒1つ分(大小の球3つを寄せた塊)。頭・手・あふれ全部これで作る
	const kernel = (r, seed) => {
		const k = new THREE.Group();
		const mats = [
			popMat,
			popMatB,
			popMat,
			popMatC
		];
		const lobes = [
			[
				0,
				0,
				0,
				1
			],
			[
				.55,
				.35,
				.15,
				.72
			],
			[
				-.5,
				.4,
				-.1,
				.66
			],
			[
				.05,
				-.45,
				.3,
				.6
			]
		];
		lobes.forEach(([lx, ly, lz, lr], i) => {
			const lobe = new THREE.Mesh(new THREE.SphereGeometry(r * lr, 7, 6), mats[(seed + i) % mats.length]);
			lobe.position.set(lx * r, ly * r, lz * r);
			lobe.castShadow = true;
			k.add(lobe);
		});
		// 粒の芯(茶色い小さな点)で「はじけたとうもろこし」に見せる
		const core = new THREE.Mesh(new THREE.SphereGeometry(r * .28, 6, 5), popMatC);
		core.position.set(0, -r * .55, r * .55);
		k.add(core);
		return k;
	};
	// 逆台形のポップコーン容器の体(赤と骨色の縦じま、通常より大きく背が高い)
	for (let i = 0; i < 7; i++) {
		const stripe = new THREE.Mesh(new THREE.BoxGeometry(.18, 1.2, .66), i % 2 === 0 ? stripeA : stripeB);
		stripe.position.set(-.54 + i * .18, .74, 0);
		stripe.rotation.z = (i - 3) * .05;
		stripe.castShadow = true;
		g.add(stripe);
	}
	// 容器のふち
	const rim = new THREE.Mesh(new THREE.BoxGeometry(1.42, .1, .76), darkMat);
	rim.position.y = 1.36;
	g.add(rim);
	// ふちからあふれる粒(容器いっぱいのポップコーン)
	const spillSpots = [
		[
			-.55,
			1.44,
			.18,
			.13
		],
		[
			-.3,
			1.5,
			-.15,
			.15
		],
		[
			.32,
			1.5,
			.16,
			.14
		],
		[
			.58,
			1.43,
			-.12,
			.12
		],
		[
			-.08,
			1.46,
			.3,
			.12
		],
		[
			.12,
			1.47,
			-.3,
			.13
		]
	];
	spillSpots.forEach(([sx, sy, sz, r], i) => {
		const pop = kernel(r, i);
		pop.position.set(sx, sy, sz);
		pop.rotation.set(i * .7, i * 1.3, i * .4);
		g.add(pop);
	});
	// 候補C: 丸い顔+とうもろこしの粒の三角帽子+ポップコーンの襟
	const headCenterY = 1.95;
	const head = new THREE.Mesh(new THREE.SphereGeometry(.42, 14, 12), faceMat);
	head.position.y = headCenterY;
	head.scale.set(1, 1.08, .92);
	head.castShadow = true;
	g.add(head);
	// 三角帽子(とうもろこしの粒: 金色の円錐に粒の段々)
	const hat = new THREE.Mesh(new THREE.ConeGeometry(.34, .85, 12), popMatC);
	hat.position.y = headCenterY + .68;
	hat.rotation.z = .06;
	hat.castShadow = true;
	g.add(hat);
	for (let row = 0; row < 4; row++) {
		const ringR = .3 - row * .07;
		const count = 8 - row;
		for (let i = 0; i < count; i++) {
			const ang = i / count * Math.PI * 2 + row * .4;
			const grain = new THREE.Mesh(new THREE.SphereGeometry(.055, 6, 5), row % 2 === 0 ? popMatB : popMatC);
			grain.position.set(Math.cos(ang) * ringR, headCenterY + .34 + row * .19, Math.sin(ang) * ringR);
			g.add(grain);
		}
	}
	const hatTip = kernel(.11, 5);
	hatTip.position.set(.03, headCenterY + 1.14, 0);
	g.add(hatTip);
	// 首まわりを一周するポップコーンの襟(候補Cの目印)
	for (let i = 0; i < 10; i++) {
		const ang = i / 10 * Math.PI * 2;
		const pop = kernel(.14, i + 1);
		pop.position.set(Math.cos(ang) * .46, headCenterY - .42, Math.sin(ang) * .4);
		pop.rotation.set(i * .8, i * 1.4, i * .6);
		g.add(pop);
	}
	g.userData.popcornCollar = true;
	// 大きな赤い鼻(粒の上)
	const nose = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 8), noseMat);
	nose.position.set(0, headCenterY - .02, .42);
	g.add(nose);
	// 光る左右非対称の目(左は大きく、右は細い)
	const eyeL = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 8), eyeMat);
	eyeL.position.set(-.17, headCenterY + .16, .38);
	g.add(eyeL);
	const eyeR = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 8), eyeMat);
	eyeR.position.set(.18, headCenterY + .14, .38);
	eyeR.scale.set(1, 1.7, .6);
	g.add(eyeR);
	// 大きく裂けた笑い口(暗い弧と牙)
	const mouth = new THREE.Mesh(new THREE.TorusGeometry(.24, .035, 6, 14, Math.PI), darkMat);
	mouth.position.set(0, headCenterY - .16, .38);
	mouth.rotation.z = Math.PI;
	g.add(mouth);
	for (let i = 0; i < 5; i++) {
		const tooth = new THREE.Mesh(new THREE.ConeGeometry(.03, .09, 5), faceMat);
		tooth.position.set(-.16 + i * .08, headCenterY - .2 - Math.abs(i - 2) * .012, .4);
		tooth.rotation.x = Math.PI;
		g.add(tooth);
	}
	// 長く細い腕とポップコーンの手
	// 2026/12/14 夜間点検: 内蔵腕を登録していなかったため、戦闘で自動追加の
	// かわいい手足が長い腕に重なっていた。内蔵腕を登録し、足はダミーで防ぐ。
	for (const side of [-1, 1]) {
		const arm = new THREE.Mesh(new THREE.CylinderGeometry(.045, .06, .85, 6), darkMat);
		arm.position.set(side * .82, 1.08, .05);
		arm.rotation.z = side * .55;
		arm.castShadow = true;
		g.add(arm);
		if (side < 0) g.userData.armL = arm;
		else g.userData.armR = arm;
		// 手は粒の塊(候補Cの手元ポップコーン)+爪
		const hand = kernel(.16, side < 0 ? 1 : 3);
		hand.position.set(side * 1.08, .72, .08);
		g.add(hand);
		for (let f = 0; f < 3; f++) {
			const claw = new THREE.Mesh(new THREE.ConeGeometry(.025, .16, 5), faceMat);
			claw.position.set(side * (1.14 + f * .03), .58 - f * .02, .05 + (f - 1) * .07);
			claw.rotation.z = side * 2.4;
			g.add(claw);
		}
	}
	// 周りを漂うお手玉ボール(静止配置。戦闘の揺れで動いて見える)
	const ballColors = [
		0xc40f2e,
		3039193,
		0xd9a83e,
		4173418
	];
	ballColors.forEach((color, i) => {
		const ball = new THREE.Mesh(new THREE.SphereGeometry(.1, 8, 8), new THREE.MeshStandardMaterial({
			color,
			flatShading: true,
			emissive: color,
			emissiveIntensity: .25
		}));
		const ang = i / ballColors.length * Math.PI * 2;
		ball.position.set(Math.cos(ang) * 1.3, 1.6 + Math.sin(ang * 2) * .2, -.65);
		g.add(ball);
	});
	// 足元の暗い輪(舞台の影)
	const ring = new THREE.Mesh(new THREE.RingGeometry(.7, .95, 24), new THREE.MeshBasicMaterial({
		color: 2755090,
		transparent: true,
		opacity: .55,
		side: THREE.DoubleSide,
		depthWrite: false
	}));
	ring.rotation.x = -Math.PI / 2;
	ring.position.y = .02;
	g.add(ring);
	const dummyLeg = () => {
		const o = new THREE.Group();
		g.add(o);
		return o;
	};
	g.userData.legL = dummyLeg();
	g.userData.legR = dummyLeg();
	return g;
}
window.buildNightmareClown = buildNightmareClown;
/**
* ビーチパラソル付きの丸テーブル+スツール (2026/08/13 追加)
* ステージ3(フルーツパーラーのしま)の村エリア用。南国リゾートのカフェをイメージし、
* 丸テーブル+パラソル+スツール2脚をひとまとめにしたグループとして返す。
* @param {number} [parasolHex] - パラソルの色(省略時はいちご寄りの赤)
*/
function buildParasolTable(parasolHex = 0xe85a5a) {
	const g = new THREE.Group();
	const poleMat = new THREE.MeshStandardMaterial({
		color: 0xd8d0c0,
		flatShading: true
	});
	const topMat = new THREE.MeshStandardMaterial({
		color: 0xfff6e8,
		flatShading: true
	});
	const stoolMat = new THREE.MeshStandardMaterial({
		color: 0xc98a3e,
		flatShading: true
	});
	const parasolMat = new THREE.MeshStandardMaterial({
		color: parasolHex,
		flatShading: true
	});
	const parasolMatB = new THREE.MeshStandardMaterial({
		color: 0xfff6e8,
		flatShading: true
	});
	// テーブル脚+天板
	const leg = new THREE.Mesh(new THREE.CylinderGeometry(.045, .06, .62, 8), poleMat);
	leg.position.y = .31;
	g.add(leg);
	const top = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .05, 16), topMat);
	top.position.y = .63;
	top.castShadow = true;
	g.add(top);
	// パラソル(天板の穴を貫通するイメージで、8枚の傘布を三角錐で表現)
	const canopy = new THREE.Group();
	for (let i = 0; i < 8; i++) {
		const panel = new THREE.Mesh(new THREE.ConeGeometry(.5, .32, 3, 1, true), i % 2 === 0 ? parasolMat : parasolMatB);
		panel.rotation.y = Math.PI * 2 / 8 * i;
		canopy.add(panel);
	}
	canopy.position.y = 1.55;
	canopy.castShadow = true;
	g.add(canopy);
	const parasolPole = new THREE.Mesh(new THREE.CylinderGeometry(.025, .03, 1.35, 8), poleMat);
	parasolPole.position.y = 1;
	g.add(parasolPole);
	const parasolKnob = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 8), parasolMat);
	parasolKnob.position.y = 1.72;
	g.add(parasolKnob);
	// スツール2脚(テーブルを挟むように配置)
	[-.75, .75].forEach((sx) => {
		const stool = new THREE.Group();
		const seat = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, .06, 12), stoolMat);
		seat.position.y = .4;
		seat.castShadow = true;
		stool.add(seat);
		for (let i = 0; i < 3; i++) {
			const a = Math.PI * 2 / 3 * i;
			const stoolLeg = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .4, 6), stoolMat);
			stoolLeg.position.set(Math.cos(a) * .13, .2, Math.sin(a) * .13);
			stool.add(stoolLeg);
		}
		stool.position.set(sx, 0, 0);
		g.add(stool);
	});
	return g;
}
/**
* デコ部屋 (2026/09/01 追加): デコレーションモード専用の小さな飾り小屋。
* どうぐや(buildHouseBuilding)の意匠を流用しつつ、置物として1スロットに収まるサイズ・
* パステル配色にしてある(実際に入れる部屋があるわけではなく、島を彩る置物としての建物)。
*/
function buildDecoCottage() {
	const g = new THREE.Group();
	const wallMat = new THREE.MeshStandardMaterial({
		color: 0xf6c9d8,
		flatShading: true,
		roughness: .9
	});
	const roofMat = new THREE.MeshStandardMaterial({
		color: 9067164,
		flatShading: true,
		roughness: .9
	});
	const trimMat = new THREE.MeshStandardMaterial({
		color: 0xfff3e0,
		flatShading: true
	});
	const doorMat = new THREE.MeshStandardMaterial({
		color: 0xb8875a,
		flatShading: true
	});
	const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1, 1.1), wallMat);
	body.position.y = .5;
	body.castShadow = true;
	g.add(body);
	const roof = new THREE.Mesh(new THREE.ConeGeometry(1.05, .7, 4), roofMat);
	roof.position.y = 1.35;
	roof.rotation.y = Math.PI / 4;
	roof.castShadow = true;
	g.add(roof);
	const door = new THREE.Mesh(new THREE.BoxGeometry(.34, .55, .06), doorMat);
	door.position.set(0, .28, .56);
	g.add(door);
	const windowPane = new THREE.Mesh(new THREE.CircleGeometry(.14, 16), trimMat);
	windowPane.position.set(0, .72, .56);
	g.add(windowPane);
	const chimney = new THREE.Mesh(new THREE.BoxGeometry(.16, .4, .16), wallMat);
	chimney.position.set(.42, 1.5, -.15);
	chimney.castShadow = true;
	g.add(chimney);
	return g;
}
/**
* 花壇 (2026/08/13 追加)。円形の縁石+土+丸い花の集合体。
* ステージ3の村エリアで、いちご/みかん/レモン寄りの色をpetalHexに渡して使い分ける。
* @param {number} [petalHex] - 花びらの色
*/
function buildFlowerBed(petalHex = 0xe85a5a) {
	const g = new THREE.Group();
	const stoneMat = new THREE.MeshStandardMaterial({
		color: 0xcfc6b0,
		flatShading: true
	});
	const soilMat = new THREE.MeshStandardMaterial({
		color: 5914664,
		flatShading: true
	});
	const leafMat = new THREE.MeshStandardMaterial({
		color: 5937726,
		flatShading: true
	});
	const petalMat = new THREE.MeshStandardMaterial({
		color: petalHex,
		flatShading: true
	});
	const centerMat = new THREE.MeshStandardMaterial({
		color: 0xfff2a0,
		flatShading: true
	});
	const rim = new THREE.Mesh(new THREE.CylinderGeometry(.65, .7, .22, 14), stoneMat);
	rim.position.y = .11;
	rim.castShadow = true;
	g.add(rim);
	const soil = new THREE.Mesh(new THREE.CylinderGeometry(.56, .56, .06, 14), soilMat);
	soil.position.y = .23;
	g.add(soil);
	// 花7〜8輪をランダムに散らす(この関数はwithSeededRandom内で呼ばれる想定なのでMath.randomでOK)
	const flowerCount = 7;
	for (let i = 0; i < flowerCount; i++) {
		const a = Math.random() * Math.PI * 2;
		const r = Math.random() * .42;
		const fx = Math.cos(a) * r, fz = Math.sin(a) * r;
		const stem = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .14, 5), leafMat);
		stem.position.set(fx, .32, fz);
		g.add(stem);
		const flower = new THREE.Group();
		for (let p = 0; p < 5; p++) {
			const petal = new THREE.Mesh(new THREE.SphereGeometry(.05, 6, 6), petalMat);
			const pa = Math.PI * 2 / 5 * p;
			petal.position.set(Math.cos(pa) * .045, 0, Math.sin(pa) * .045);
			petal.scale.set(1, .6, 1);
			flower.add(petal);
		}
		const center = new THREE.Mesh(new THREE.SphereGeometry(.03, 6, 6), centerMat);
		flower.add(center);
		flower.position.set(fx, .4, fz);
		g.add(flower);
	}
	return g;
}
/**
* 石灯籠 (2026/08/13 追加)。ステージ6(漁村)の村エリア四隅に置く和風の灯籠。
* 台座+竿+火袋(あたたかい灯り入り)+笠、の4段構成。
*/
function buildStoneLantern() {
	const g = new THREE.Group();
	const stoneMat = new THREE.MeshStandardMaterial({
		color: 9079426,
		flatShading: true,
		roughness: .95
	});
	const mossMat = new THREE.MeshStandardMaterial({
		color: 6982234,
		flatShading: true,
		roughness: .95
	});
	const base = new THREE.Mesh(new THREE.CylinderGeometry(.26, .3, .14, 8), stoneMat);
	base.position.y = .07;
	base.castShadow = true;
	g.add(base);
	const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.09, .11, .7, 8), stoneMat);
	shaft.position.y = .49;
	shaft.castShadow = true;
	g.add(shaft);
	const firebox = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .32, 8), stoneMat);
	firebox.position.y = 1;
	firebox.castShadow = true;
	g.add(firebox);
	const glow = new THREE.Mesh(new THREE.SphereGeometry(.11, 8, 8), new THREE.MeshStandardMaterial({
		color: 0xffd88a,
		emissive: 0xffb84a,
		emissiveIntensity: .7,
		flatShading: true
	}));
	glow.position.y = 1;
	g.add(glow);
	const light = new THREE.PointLight(0xffd08a, .6, 4, 2);
	light.position.y = 1;
	g.add(light);
	const roof = new THREE.Mesh(new THREE.ConeGeometry(.34, .24, 8), mossMat);
	roof.position.y = 1.28;
	roof.castShadow = true;
	g.add(roof);
	const knob = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 8), stoneMat);
	knob.position.y = 1.44;
	g.add(knob);
	return g;
}
function buildCrateBuoyStack() {
	const g = new THREE.Group();
	const crateMat = new THREE.MeshStandardMaterial({
		color: 9067060,
		flatShading: true,
		roughness: .9
	});
	const bandMat = new THREE.MeshStandardMaterial({
		color: 4862496,
		flatShading: true
	});
	const buoyMats = [new THREE.MeshStandardMaterial({
		color: 4889210,
		flatShading: true,
		roughness: .3
	}), new THREE.MeshStandardMaterial({
		color: 4164272,
		flatShading: true,
		roughness: .3
	})];
	// 木箱を積む(下段2つ+上段1つ、少しずらして乱雑な積み方に)
	const cratePositions = [
		[
			-.22,
			.19,
			0
		],
		[
			.2,
			.19,
			.05
		],
		[
			0,
			.55,
			.02
		]
	];
	cratePositions.forEach(([x, y, z], i) => {
		const crate = new THREE.Mesh(new THREE.BoxGeometry(.36, .36, .36), crateMat);
		crate.position.set(x, y, z);
		crate.rotation.y = i * .35 - .2;
		crate.castShadow = true;
		g.add(crate);
		[-.1, .1].forEach((oy) => {
			const band = new THREE.Mesh(new THREE.BoxGeometry(.37, .03, .37), bandMat);
			band.position.set(x, y + oy, z);
			band.rotation.y = crate.rotation.y;
			g.add(band);
		});
	});
	// ガラス浮き球を根元にまとめて配置
	[
		[
			-.45,
			.42,
			0
		],
		[
			-.55,
			.4,
			1
		],
		[
			.5,
			.42,
			1
		],
		[
			.42,
			.5,
			0
		]
	].forEach(([x, z, matIdx]) => {
		const buoy = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 10), buoyMats[matIdx]);
		buoy.position.set(x, .13, z);
		buoy.castShadow = true;
		g.add(buoy);
		// 浮き球を包む網目(縄目模様、ワイヤーフレームで簡易表現)
		const netWrap = new THREE.Mesh(new THREE.SphereGeometry(.145, 8, 6), new THREE.MeshStandardMaterial({
			color: 0xd8c8a0,
			flatShading: true,
			wireframe: true
		}));
		netWrap.position.copy(buoy.position);
		g.add(netWrap);
	});
	return g;
}
/**
* 干した漁網 (2026/08/13 追加)。ステージ6(漁村)の村エリア用。
* 2本の支柱の間にロープを渡し、そこへワイヤーフレームの網をたるませてかけたイメージ。
* ローカル座標で+X方向に渡る形で作り、呼び出し側でrotation.yを設定して使う。
*/
function buildDryingNet(width = 2.4) {
	const g = new THREE.Group();
	const postMat = new THREE.MeshStandardMaterial({
		color: 5913120,
		flatShading: true,
		roughness: .9
	});
	const netMat = new THREE.MeshStandardMaterial({
		color: 0xcfc09a,
		flatShading: true,
		wireframe: true
	});
	const ropeMat = new THREE.MeshStandardMaterial({
		color: 9073746,
		flatShading: true
	});
	[-width / 2, width / 2].forEach((x) => {
		const post = new THREE.Mesh(new THREE.CylinderGeometry(.045, .06, 1.5, 6), postMat);
		post.position.set(x, .75, 0);
		post.castShadow = true;
		g.add(post);
	});
	const rope = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, width, 6), ropeMat);
	rope.rotation.z = Math.PI / 2;
	rope.position.y = 1.42;
	g.add(rope);
	// 網本体(たるみを出すため、少し下にたわませた大きめの平面をワイヤーフレームで)
	const net = new THREE.Mesh(new THREE.PlaneGeometry(width * .94, 1, 8, 5), netMat);
	net.position.set(0, .95, 0);
	// 中央だけ少し垂らして「干してかけてある」感を出す
	const posAttr = net.geometry.attributes.position;
	for (let i = 0; i < posAttr.count; i++) {
		const px = posAttr.getX(i);
		const sag = (1 - Math.pow(px / (width * .47), 2)) * .12;
		posAttr.setZ(i, posAttr.getZ(i) - sag);
	}
	posAttr.needsUpdate = true;
	net.castShadow = true;
	g.add(net);
	// 上端の吊り具(数か所、ロープに引っかけたイメージの小さな輪)
	for (let i = 0; i < 5; i++) {
		const hook = new THREE.Mesh(new THREE.TorusGeometry(.04, .008, 6, 8), ropeMat);
		hook.position.set(-width * .4 + width * .8 / 4 * i, 1.42, 0);
		hook.rotation.y = Math.PI / 2;
		g.add(hook);
	}
	return g;
}
