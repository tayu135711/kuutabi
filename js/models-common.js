/* =========================================================
models-common.js — 共通ヘルパー(石/木/椰子/岩礁/イカダ/宝箱/回復スポット等の環境プリミティブ + そうび見た目反映まわり: 帽子/マフラー/オーラ/アウトライン)。他のmodels-*.jsより必ず先に読み込むこと
2026/08/11: models.js(4499行)から分割
========================================================= */
/* =========================================================
models.js — Three.js プリミティブによる3Dモデル生成
依存: THREE (three.min.js)
読み込み順: config.js → models.js
========================================================= */
/* ---------------------------------------------------------
ユーティリティ: 岩・宝箱
--------------------------------------------------------- */
/** 装飾用の岩を生成して返す */
function makeRock(x, z) {
	const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(.6 + Math.random() * .4, 0), new THREE.MeshStandardMaterial({
		color: 9077624,
		flatShading: true
	}));
	rock.position.set(x, .4, z);
	rock.castShadow = true;
	return rock;
}
/** 装飾用の木を生成して返す (2026/07/25 追加: ステージ2「森」テーマ用) */
function makeTree(x, z) {
	const g = new THREE.Group();
	const trunkMat = new THREE.MeshStandardMaterial({
		color: 4863008,
		flatShading: true,
		roughness: .9
	});
	const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.14, .2, 1.1, 7), trunkMat);
	trunk.position.y = .55;
	trunk.castShadow = true;
	g.add(trunk);
	const leafColors = [
		3107631,
		3701304,
		2579495
	];
	for (let i = 0; i < 3; i++) {
		const leaf = new THREE.Mesh(new THREE.ConeGeometry(.55 - i * .12, .7, 8), new THREE.MeshStandardMaterial({
			color: leafColors[i % leafColors.length],
			flatShading: true,
			roughness: .85
		}));
		leaf.position.y = 1.15 + i * .45;
		leaf.castShadow = true;
		g.add(leaf);
	}
	g.position.set(x, 0, z);
	const scale = .9 + Math.random() * .4;
	g.scale.set(scale, scale, scale);
	g.rotation.y = Math.random() * Math.PI * 2;
	return g;
}
/** 装飾用のヤシの木を生成して返す (2026/07/28 追加: ステージ3「フルーツパーラーのしま」用) */
function makePalmTree(x, z) {
	const g = new THREE.Group();
	const trunkMat = new THREE.MeshStandardMaterial({
		color: 0xa88450,
		flatShading: true,
		roughness: .85
	});
	const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.1, .18, 1.7, 6), trunkMat);
	trunk.position.y = .85;
	trunk.rotation.z = .08;
	trunk.castShadow = true;
	g.add(trunk);
	const leafMat = new THREE.MeshStandardMaterial({
		color: 3115594,
		flatShading: true,
		roughness: .8,
		side: THREE.DoubleSide
	});
	for (let i = 0; i < 6; i++) {
		const angle = i / 6 * Math.PI * 2;
		const leaf = new THREE.Mesh(new THREE.ConeGeometry(.18, .95, 4), leafMat);
		leaf.position.set(Math.cos(angle) * .15, 1.75, Math.sin(angle) * .15);
		leaf.rotation.x = Math.PI / 2 - .5;
		leaf.rotation.z = -angle;
		g.add(leaf);
	}
	// ココナッツの実
	const coconutMat = new THREE.MeshStandardMaterial({
		color: 5913630,
		flatShading: true
	});
	for (let i = 0; i < 3; i++) {
		const nut = new THREE.Mesh(new THREE.SphereGeometry(.09, 6, 6), coconutMat);
		const angle = i / 3 * Math.PI * 2;
		nut.position.set(Math.cos(angle) * .16, 1.6, Math.sin(angle) * .16);
		g.add(nut);
	}
	g.position.set(x, 0, z);
	const scale = .9 + Math.random() * .4;
	g.scale.set(scale, scale, scale);
	g.rotation.y = Math.random() * Math.PI * 2;
	return g;
}
/**
* 海面に浮かぶ岩礁を生成して返す (2026/07/28 追加: ステージ4「カニ軍団のしま」用)
* 当たり判定つきの障害物として obstacles 配列に登録して使うことを想定。
*/
function makeReefRock(x, z) {
	const g = new THREE.Group();
	const rockMat = new THREE.MeshStandardMaterial({
		color: 5925480,
		flatShading: true,
		roughness: .9
	});
	const rockCount = 2 + Math.floor(Math.random() * 3);
	for (let i = 0; i < rockCount; i++) {
		const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(.35 + Math.random() * .35, 0), rockMat);
		rock.position.set((Math.random() - .5) * .6, .15 + Math.random() * .15, (Math.random() - .5) * .6);
		rock.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
		rock.castShadow = true;
		g.add(rock);
	}
	// 海藻(緑のとげとげ)を少し生やす
	const seaweedMat = new THREE.MeshStandardMaterial({
		color: 4164186,
		flatShading: true
	});
	for (let i = 0; i < 3; i++) {
		const weed = new THREE.Mesh(new THREE.ConeGeometry(.05, .3, 4), seaweedMat);
		const angle = Math.random() * Math.PI * 2;
		weed.position.set(Math.cos(angle) * .4, .1, Math.sin(angle) * .4);
		weed.rotation.z = (Math.random() - .5) * .6;
		g.add(weed);
	}
	g.position.set(x, 0, z);
	return g;
}
/**
* イカダの見た目モデルを生成して返す (2026/07/28 追加: ステージ4「カニ軍団のしま」用)
* プレイヤー/パーティの足元に重ねて表示し、海の上を移動している見た目にする。
*/
function buildRaft() {
	const g = new THREE.Group();
	const woodMat = new THREE.MeshStandardMaterial({
		color: 0x9a6a3a,
		flatShading: true,
		roughness: .8
	});
	for (let i = 0; i < 5; i++) {
		const log = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, 1.3, 8), woodMat);
		log.rotation.z = Math.PI / 2;
		log.position.set(0, .02, -.5 + i * .25);
		log.castShadow = true;
		g.add(log);
	}
	// 縛っているロープ(前後2本)
	const ropeMat = new THREE.MeshStandardMaterial({
		color: 6965800,
		flatShading: true
	});
	[-.5, .5].forEach((zOff) => {
		const rope = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.35, 6), ropeMat);
		rope.rotation.x = Math.PI / 2;
		rope.position.set(0, .09, zOff);
		g.add(rope);
	});
	return g;
}
function buildChest() {
	const g = new THREE.Group();
	const woodMat = new THREE.MeshStandardMaterial({
		color: 9067050,
		flatShading: true
	});
	const trimMat = new THREE.MeshStandardMaterial({
		color: 0xd9a13c,
		flatShading: true
	});
	const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, .8, .92), woodMat);
	base.position.y = .4;
	base.castShadow = true;
	g.add(base);
	const band1 = new THREE.Mesh(new THREE.BoxGeometry(1.48, .12, 1), trimMat);
	band1.position.y = .4;
	g.add(band1);
	// ふた: 奥側(-z)のちょうつがいを軸に開閉できるよう、専用のヒンジグループでラップする
	// (2026/07/26 追加: 開封モーション用。g.userData.lidHingeを回転させると蓋が開く)
	const lidHinge = new THREE.Group();
	lidHinge.position.set(0, .8, -.48);
	g.add(lidHinge);
	const lid = new THREE.Mesh(new THREE.BoxGeometry(1.44, .44, .96), woodMat);
	lid.position.set(0, .22, .48);
	lid.castShadow = true;
	lidHinge.add(lid);
	const band2 = new THREE.Mesh(new THREE.BoxGeometry(1.48, .12, 1), trimMat);
	band2.position.set(0, .22, .48);
	lidHinge.add(band2);
	const lock = new THREE.Mesh(new THREE.BoxGeometry(.2, .28, .12), trimMat);
	lock.position.set(0, -.1, .98);
	lidHinge.add(lock);
	// 宝石飾り
	const gemMat = new THREE.MeshBasicMaterial({ color: 4907007 });
	const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.08, 0), gemMat);
	gem.position.set(0, -.1, 1);
	lidHinge.add(gem);
	// 金色の角鉄 (本体側)
	[
		[-.68, -.45],
		[.68, -.45],
		[-.68, .45],
		[.68, .45]
	].forEach(([bx, bz]) => {
		const corner = new THREE.Mesh(new THREE.BoxGeometry(.14, .88, .14), trimMat);
		corner.position.set(bx, .44, bz);
		g.add(corner);
	});
	// 2026/12/05 追加(描画削減): 本体側の金具(帯1本+角鉄4つ)は同一マテリアル・
	// 同一影設定なので1メッシュに結合する(見た目不変)。蓋側はヒンジで開閉する
	// ため対象外。金箱化の色替えはマテリアル単位で効くので影響しない。
	if (typeof mergeStaticPropMeshes === "function") mergeStaticPropMeshes(g);
	g.userData.lidHinge = lidHinge;
	return g;
}
/** 回復地点(いやしのいずみ)メッシュを生成して返す。中央の水晶+浮遊する光の粒で回復スポットとわかるようにする */
function buildHealSpring() {
	const g = new THREE.Group();
	const basinMat = new THREE.MeshStandardMaterial({
		color: 0x9a8a6a,
		flatShading: true,
		roughness: 1
	});
	const basin = new THREE.Mesh(new THREE.CylinderGeometry(.62, .7, .16, 12), basinMat);
	basin.position.y = .08;
	// 2026/12/11 追加(実機指摘): 影が無いと水盤が浮いて見えた。受け皿に影を落とさせ、床にも受ける。
	basin.castShadow = true;
	basin.receiveShadow = true;
	g.add(basin);
	const waterMat = new THREE.MeshStandardMaterial({
		color: 7332048,
		transparent: true,
		opacity: .85,
		roughness: .2
	});
	const water = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .06, 12), waterMat);
	water.position.y = .17;
	g.add(water);
	const crystalMat = new THREE.MeshBasicMaterial({ color: 0xb0fff0 });
	const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(.22, 0), crystalMat);
	crystal.position.y = .5;
	g.add(crystal);
	const glowLight = new THREE.PointLight(8388576, 1, 4.5, 2);
	glowLight.position.y = .55;
	g.add(glowLight);
	// 周囲を漂う光の粒(回復スポットの目印。ふわふわアニメーションさせる)
	const motes = [];
	for (let i = 0; i < 5; i++) {
		const mote = new THREE.Mesh(new THREE.SphereGeometry(.045, 6, 6), new THREE.MeshBasicMaterial({ color: 0xe0fff8 }));
		const angle = i / 5 * Math.PI * 2;
		mote.position.set(Math.cos(angle) * .55, .35 + Math.random() * .3, Math.sin(angle) * .55);
		g.add(mote);
		motes.push(mote);
	}
	g.userData.crystal = crystal;
	g.userData.motes = motes;
	g.userData.light = glowLight;
	g.userData.phase = Math.random() * Math.PI * 2;
	return g;
}
/* ---------------------------------------------------------
ヤシの木 (島マップ用)
--------------------------------------------------------- */
function buildPalmTree(x, z, scale) {
	const g = new THREE.Group();
	const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.08, .14, 1.8, 6), new THREE.MeshStandardMaterial({ color: 0x9a7a4a }));
	trunk.position.y = .9;
	trunk.rotation.z = .12;
	g.add(trunk);
	const leafMat = new THREE.MeshStandardMaterial({
		color: 4173391,
		flatShading: true
	});
	for (let i = 0; i < 6; i++) {
		const angle = i / 6 * Math.PI * 2;
		const leaf = new THREE.Mesh(new THREE.ConeGeometry(.16, 1, 4), leafMat);
		leaf.position.set(Math.cos(angle) * .32, 1.85, Math.sin(angle) * .32);
		leaf.rotation.x = Math.PI / 2.2;
		leaf.rotation.y = angle;
		g.add(leaf);
	}
	const coconut = new THREE.Mesh(new THREE.SphereGeometry(.09, 6, 6), new THREE.MeshStandardMaterial({ color: 5913120 }));
	coconut.position.y = 1.72;
	g.add(coconut);
	g.position.set(x, 0, z);
	g.scale.set(scale, scale, scale);
	return g;
}
/* ---------------------------------------------------------
進化後モデル (Lv.30到達で見た目が強化される)
--------------------------------------------------------- */
/** 進化演出共通パーツ: 足元に属性カラーの光る輪をつける */
/**
* 装備の見た目反映: 頭(帽子)・服(マフラー) (2026/08/04 追加、7シートNo.10)
* 全モンスターモデルに個別で「頭アンカー」を追加するのは大工事になるため、
* 代わりに「モデル全体のバウンディングボックスの上端」を頭の位置とみなす汎用方式にした。
* どの低ポリちびキャラも頭部が体の比率の大部分を占めるため、この近似で十分に見栄えする。
*/
/** レア度が高いほど付与するきらめきパーティクル(小さな八面体を数個ちりばめる) */
function addSparkles(g, count, color, radius, yBase) {
	const mat = new THREE.MeshBasicMaterial({
		color,
		transparent: true,
		opacity: .9
	});
	for (let i = 0; i < count; i++) {
		const ang = i / count * Math.PI * 2 + i * .7;
		const s = new THREE.Mesh(new THREE.OctahedronGeometry(.018 + i % 2 * .008), mat);
		s.position.set(Math.cos(ang) * radius, yBase + Math.sin(i * 1.7) * .04, Math.sin(ang) * radius);
		g.add(s);
	}
}
/**
* 2026/09/29 追加: 装備アイテムは同じ★(レア度)でも「ボロい/ふつうの/みならいの」のように
* 3種類の接頭語(EQUIP_PREFIXES、island-shop.ts)からランダムに名付けられるが、見た目は
* ★(レア度)だけで決まっており、同じ★なら接頭語が違っても全く同じ見た目だった。
* ここでは接頭語を「見た目のバリエーション」(variantKey)に対応づけ、create*Mesh()が
* 組んだ後のメッシュの色味だけを変える。形(どの★でどんなデザインか)は変えない
* (=既存の「★ごとの劇的な見た目変化」という方針はそのまま守る)。
*/
const EQUIP_PREFIX_VARIANT = {
	// ★1
	"ボロい": "worn",
	"ふつうの": "base",
	"みならいの": "novice",
	// ★2
	"がんじょうな": "base",
	"てつの": "iron",
	"ブロンズ": "bronze",
	// ★3 (「ぎんの」「シルバー」は同じ意味なので、どちらも★3本来の銀色のまま)
	"かがやく": "shine",
	"ぎんの": "base",
	"シルバー": "base",
	// ★4 (「きんの」「ゴールド」も同じ意味なので同じバリエーションにまとめる)
	"まほうの": "base",
	"きんの": "gold",
	"ゴールド": "gold",
	// ★5
	"でんせつの": "base",
	"しんぴの": "mystic",
	"プラチナ": "platinum"
};
/** アイテム名(例:「ボロいヘッドギア」)の先頭から接頭語を取り出し、variantKeyに変換する */
function getEquipVariantKey(itemName) {
	if (!itemName) return "base";
	for (const prefix of Object.keys(EQUIP_PREFIX_VARIANT)) {
		if (itemName.startsWith(prefix)) return EQUIP_PREFIX_VARIANT[prefix];
	}
	return "base";
}
/**
* slot(頭/服/足) × rarity(1〜5) × variantKey(worn/novice/iron/bronze/shine/gold/mystic/platinum)
* ごとの色の差し替え表。create*Mesh側でg.userData.equipVariantMats = { primary, secondary, tertiary? }
* として渡された材質だけを塗り替える。表に無い組み合わせ(=variantKeyが'base')は無加工。
*/
const EQUIP_VARIANT_PALETTE = {
	// --- ★1: ボロい(使い古した感じ)/みならいの(染めていない素朴な生地) ---
	"hat1:worn": {
		primary: 9075304,
		secondary: 0xd8cfc0
	},
	"hat1:novice": {
		primary: 0xc9a86a,
		secondary: 0xfff6e0
	},
	"scarf1:worn": {
		primary: 9075304,
		secondary: 7035978
	},
	"scarf1:novice": {
		primary: 0xc9a86a,
		secondary: 0xa88a5a
	},
	"boots1:worn": {
		primary: 7035978,
		secondary: 0xd8cfc0
	},
	"boots1:novice": {
		primary: 0xc9a86a,
		secondary: 0xfff6e0
	},
	// --- ★2: てつの(鉄=グレーの金属)/ブロンズ(青銅色) ---
	"hat2:iron": {
		primary: 7041664,
		secondary: 0x9aa3ad,
		metalness: .55
	},
	"hat2:bronze": {
		primary: 9067054,
		secondary: 0xc98a4b,
		metalness: .5
	},
	"scarf2:iron": {
		primary: 5593953,
		secondary: 0x9aa3ad,
		metalness: .5
	},
	"scarf2:bronze": {
		primary: 5913118,
		secondary: 0xc98a4b,
		metalness: .45
	},
	"boots2:iron": {
		primary: 7041664,
		secondary: 0x9aa3ad,
		metalness: .55
	},
	"boots2:bronze": {
		primary: 9067054,
		secondary: 0xc98a4b,
		metalness: .5
	},
	// --- ★3: かがやく(既定の銀を、より明るく輝かせる) ---
	"hat3:shine": {
		primary: 0xdfe6ea,
		secondary: 0xffd76a,
		metalness: .75
	},
	"scarf3:shine": {
		primary: 0xdfe6ea,
		secondary: 0xffd76a,
		metalness: .75
	},
	"boots3:shine": {
		primary: 0xdfe6ea,
		secondary: 0xffd76a,
		metalness: .75
	},
	// --- ★4: きんの/ゴールド(金色) ---
	"hat4:gold": {
		primary: 0xd4a017,
		secondary: 0xf0c04a,
		metalness: .6
	},
	"scarf4:gold": {
		primary: 0xd4a017,
		secondary: 0xf0c04a,
		metalness: .55
	},
	"boots4:gold": {
		primary: 0xd4a017,
		secondary: 0xf0c04a,
		metalness: .6
	},
	// --- ★5: しんぴの(紫の神秘)/プラチナ(白銀) ---
	"hat5:mystic": {
		primary: 9060288,
		secondary: 0xc79dff,
		tertiary: 0xc79dff
	},
	"hat5:platinum": {
		primary: 0xd8dee2,
		secondary: 0xf0f4f6,
		tertiary: 0xeaf3f6,
		metalness: .7
	},
	"scarf5:mystic": {
		primary: 6963104,
		secondary: 0xc79dff
	},
	"scarf5:platinum": {
		primary: 0xf0f4f6,
		secondary: 0xd8dee2,
		metalness: .5
	},
	"boots5:mystic": {
		primary: 9060288,
		secondary: 0xc79dff
	},
	"boots5:platinum": {
		primary: 0xd8dee2,
		secondary: 0xf0f4f6,
		metalness: .7
	}
};
/** 装備メッシュ共通の仕上げ。低ポリでも輪郭と陰影がぼやけないよう、実モデルと同じ品質設定に揃える。 */
function finishEquipmentMesh(g, slot, rarity) {
	g.userData.equipmentSlot = slot;
	g.userData.equipmentRarity = rarity;
	g.traverse((obj) => {
		if (!obj || !obj.isMesh) return;
		obj.castShadow = true;
		obj.receiveShadow = true;
		const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
		materials.forEach((material) => {
			if (!material) return;
			if ("flatShading" in material) material.flatShading = false;
			if ("envMapIntensity" in material) material.envMapIntensity = .9;
			material.needsUpdate = true;
		});
	});
	return g;
}
/** 装備の主役になる宝石。小さくても正面の視線を拾うよう、金属台座とセットで作る。 */
function addEquipmentGem(g, position, color, size = .035) {
	const mountMat = new THREE.MeshStandardMaterial({
		color: 5978655,
		metalness: .65,
		roughness: .28
	});
	const gemMat = new THREE.MeshStandardMaterial({
		color,
		metalness: .25,
		roughness: .16,
		emissive: color,
		emissiveIntensity: .08
	});
	const mount = new THREE.Mesh(new THREE.TorusGeometry(size * 1.25, size * .18, 6, 12), mountMat);
	mount.rotation.x = Math.PI / 2;
	mount.position.set(position.x, position.y, position.z - size * .12);
	g.add(mount);
	const gem = new THREE.Mesh(new THREE.OctahedronGeometry(size, 1), gemMat);
	gem.position.set(position.x, position.y, position.z);
	g.add(gem);
}
/** create*Mesh()が返したグループに対し、接頭語バリエーションぶんの色差し替えを適用する */
function applyEquipVariant(g, slot, rarity, variantKey) {
	if (!variantKey || variantKey === "base") return;
	const tagged = g && g.userData && g.userData.equipVariantMats;
	if (!tagged) return;
	const palette = EQUIP_VARIANT_PALETTE[`${slot}${rarity}:${variantKey}`];
	if (!palette) return;
	[
		"primary",
		"secondary",
		"tertiary"
	].forEach((key) => {
		const mat = tagged[key];
		const hex = palette[key];
		if (mat && mat.color && typeof hex === "number") mat.color.setHex(hex);
	});
	if (typeof palette.metalness === "number") {
		["primary", "secondary"].forEach((key) => {
			const mat = tagged[key];
			if (mat && "metalness" in mat) mat.metalness = palette.metalness;
		});
	}
}
/** 星1〜5の頭装備メッシュを生成 (劇的な見た目変化)。variantKeyは同じ★内の接頭語違いの色差し替え用 */
function createHatMesh(rarity, variantKey = "base") {
	const g = new THREE.Group();
	switch (rarity) {
		case 1: {
			const bandMat = new THREE.MeshStandardMaterial({
				color: 3310264,
				flatShading: false,
				roughness: .65
			});
			const lineMat = new THREE.MeshStandardMaterial({
				color: 0xfffcf5,
				flatShading: false,
				roughness: .6
			});
			const knotMat = new THREE.MeshStandardMaterial({
				color: 1788261,
				flatShading: false,
				roughness: .7
			});
			// 2026/10/13 修正: 高さ0.08の細い輪だけで、装備した実感がない(頭の上の細い線にしか見えない)との指摘。
			// バンドを太く(0.08→0.15)・両面描画にし、白線を上下に2本、正面に目印のプレートを足した。
			bandMat.side = THREE.DoubleSide;
			const band = new THREE.Mesh(new THREE.CylinderGeometry(.18, .19, .15, 20, 1, true), bandMat);
			band.position.y = .04;
			g.add(band);
			[.105, -.025].forEach((ly) => {
				const line = new THREE.Mesh(new THREE.TorusGeometry(ly > 0 ? .181 : .189, .012, 6, 20), lineMat);
				line.rotation.x = Math.PI / 2;
				line.position.y = ly;
				g.add(line);
			});
			const plate = new THREE.Mesh(new THREE.BoxGeometry(.1, .075, .02), lineMat);
			plate.position.set(0, .04, .188);
			g.add(plate);
			const plateMark = new THREE.Mesh(new THREE.OctahedronGeometry(.022), knotMat);
			plateMark.position.set(0, .04, .202);
			g.add(plateMark);
			// 後ろの結び目＆垂れ
			const knot = new THREE.Mesh(new THREE.SphereGeometry(.035, 10, 10), knotMat);
			knot.position.set(0, .04, -.19);
			g.add(knot);
			[-.03, .03].forEach((sx, i) => {
				const tail = new THREE.Mesh(new THREE.BoxGeometry(.035, .12, .015), bandMat);
				tail.position.set(sx, -.03, -.21);
				tail.rotation.z = i === 0 ? .2 : -.2;
				tail.rotation.x = .2;
				g.add(tail);
			});
			// 2026/09/29 追加: 同じ★1でも「ボロい/ふつうの/みならいの」で見た目を変えるための
			// 差し替え対象タグ付け(見た目の呼び名は変えず、色だけ変わる)
			g.userData.equipVariantMats = {
				primary: bandMat,
				secondary: lineMat
			};
			break;
		}
		case 2: {
			const hatMat = new THREE.MeshStandardMaterial({
				color: 2840588,
				flatShading: false,
				roughness: .6
			});
			const bandMat = new THREE.MeshStandardMaterial({
				color: 0xd4a373,
				flatShading: false,
				roughness: .5
			});
			const featherMat1 = new THREE.MeshStandardMaterial({
				color: 0xe63946,
				flatShading: false,
				roughness: .45
			});
			const featherMat2 = new THREE.MeshStandardMaterial({
				color: 0xffb703,
				flatShading: false,
				roughness: .45
			});
			const broochMat = new THREE.MeshStandardMaterial({
				color: 0xe0a83a,
				flatShading: false,
				metalness: .5,
				roughness: .3
			});
			const brim = new THREE.Mesh(new THREE.CylinderGeometry(.24, .26, .03, 20), hatMat);
			brim.position.y = .01;
			g.add(brim);
			const crown = new THREE.Mesh(new THREE.CylinderGeometry(.13, .17, .14, 18), hatMat);
			crown.position.y = .08;
			g.add(crown);
			const band = new THREE.Mesh(new THREE.TorusGeometry(.16, .018, 8, 20), bandMat);
			band.rotation.x = Math.PI / 2;
			band.position.y = .03;
			g.add(band);
			// 大きな羽根飾り (2本)
			const f1 = new THREE.Mesh(new THREE.ConeGeometry(.045, .26, 12), featherMat1);
			f1.position.set(.12, .2, .02);
			f1.rotation.z = -.45;
			f1.rotation.x = -.15;
			g.add(f1);
			const f2 = new THREE.Mesh(new THREE.ConeGeometry(.03, .18, 12), featherMat2);
			f2.position.set(.15, .15, .04);
			f2.rotation.z = -.65;
			g.add(f2);
			const brooch = new THREE.Mesh(new THREE.OctahedronGeometry(.03), broochMat);
			brooch.position.set(.13, .05, .06);
			g.add(brooch);
			addEquipmentGem(g, {
				x: .13,
				y: .05,
				z: .085
			}, 0xffd166, .022);
			g.userData.equipVariantMats = {
				primary: hatMat,
				secondary: broochMat
			};
			break;
		}
		case 3: {
			const steelMat = new THREE.MeshStandardMaterial({
				color: 0xc4cdd5,
				flatShading: false,
				metalness: .6,
				roughness: .25
			});
			const goldTrim = new THREE.MeshStandardMaterial({
				color: 0xe0a83a,
				flatShading: false,
				metalness: .5,
				roughness: .3
			});
			const plumeMat = new THREE.MeshStandardMaterial({
				color: 0x9e2a2b,
				flatShading: false,
				roughness: .55
			});
			// 兜ドーム
			const dome = new THREE.Mesh(new THREE.SphereGeometry(.185, 20, 14, 0, Math.PI * 2, 0, Math.PI * .6), steelMat);
			dome.position.y = .05;
			dome.castShadow = true;
			g.add(dome);
			// 兜バイザー
			const visor = new THREE.Mesh(new THREE.CylinderGeometry(.19, .195, .08, 18, 1, true, -Math.PI * .4, Math.PI * .8), steelMat);
			visor.position.set(0, .04, .02);
			g.add(visor);
			// 金トリムライン
			const trim = new THREE.Mesh(new THREE.TorusGeometry(.188, .015, 6, 20), goldTrim);
			trim.rotation.x = Math.PI / 2;
			trim.position.y = .07;
			g.add(trim);
			// 頬当てと額の宝石で、単なる銀色の輪ではなく兜として読める輪郭にする。
			[-1, 1].forEach((side) => {
				const cheek = new THREE.Mesh(new THREE.BoxGeometry(.055, .09, .045), steelMat);
				cheek.position.set(side * .16, -.015, .035);
				cheek.rotation.z = side * -.18;
				g.add(cheek);
			});
			addEquipmentGem(g, {
				x: 0,
				y: .09,
				z: .19
			}, 5625599, .028);
			// 兜のトサカプルーム(クレスト)
			for (let i = 0; i < 6; i++) {
				const zPos = -.12 + i * .05;
				const p = new THREE.Mesh(new THREE.ConeGeometry(.025, .12, 8), plumeMat);
				p.position.set(0, .18 + Math.sin(i / 5 * Math.PI) * .03, zPos);
				p.rotation.x = -.2 + i * .08;
				g.add(p);
			}
			g.userData.equipVariantMats = {
				primary: steelMat,
				secondary: goldTrim
			};
			break;
		}
		case 4: {
			const hatMat = new THREE.MeshStandardMaterial({
				color: 4004472,
				flatShading: false,
				roughness: .55
			});
			const bandMat = new THREE.MeshStandardMaterial({
				color: 9055202,
				flatShading: false,
				roughness: .5
			});
			const goldMat = new THREE.MeshStandardMaterial({
				color: 0xffd700,
				flatShading: false,
				metalness: .55,
				roughness: .25
			});
			// つば広ブリム
			const brim = new THREE.Mesh(new THREE.CylinderGeometry(.32, .33, .03, 24), hatMat);
			brim.position.y = .01;
			brim.rotation.x = -.05;
			g.add(brim);
			// とんがりコーン(先端が少し曲がった魔女・魔法使い帽)
			const cone1 = new THREE.Mesh(new THREE.ConeGeometry(.18, .28, 20), hatMat);
			cone1.position.set(0, .15, -.02);
			cone1.rotation.x = -.15;
			g.add(cone1);
			const cone2 = new THREE.Mesh(new THREE.ConeGeometry(.09, .22, 16), hatMat);
			cone2.position.set(0, .32, -.1);
			cone2.rotation.x = -.55;
			g.add(cone2);
			// 金の三日月チャーム
			const moon = new THREE.Mesh(new THREE.TorusGeometry(.045, .014, 8, 16, Math.PI * 1.4), goldMat);
			moon.position.set(0, .08, .18);
			moon.rotation.z = .3;
			g.add(moon);
			const band = new THREE.Mesh(new THREE.TorusGeometry(.185, .02, 8, 24), bandMat);
			band.rotation.x = Math.PI / 2 - .05;
			band.position.y = .03;
			g.add(band);
			const starCharm = new THREE.Mesh(new THREE.OctahedronGeometry(.035, 1), goldMat);
			starCharm.position.set(-.19, .16, .12);
			g.add(starCharm);
			addEquipmentGem(g, {
				x: .12,
				y: .12,
				z: .18
			}, 0xdca8ff, .022);
			addSparkles(g, 4, 0xdfa0ff, .24, .15);
			g.userData.equipVariantMats = {
				primary: hatMat,
				secondary: bandMat
			};
			break;
		}
		default: {
			const goldMat = new THREE.MeshStandardMaterial({
				color: 0xf5b700,
				flatShading: false,
				metalness: .6,
				roughness: .2
			});
			const goldGleam = new THREE.MeshStandardMaterial({
				color: 0xfff3b0,
				flatShading: false,
				metalness: .7,
				roughness: .15
			});
			const rubyMat = new THREE.MeshStandardMaterial({
				color: 0xe63946,
				flatShading: false,
				metalness: .3,
				roughness: .2
			});
			const sapphireMat = new THREE.MeshStandardMaterial({
				color: 46296,
				flatShading: false,
				metalness: .3,
				roughness: .2
			});
			// 王冠ベース
			const base = new THREE.Mesh(new THREE.CylinderGeometry(.18, .19, .09, 20), goldMat);
			base.position.y = .04;
			g.add(base);
			// 王冠のトゲ (5本)
			for (let i = 0; i < 5; i++) {
				const ang = i / 5 * Math.PI * 2;
				const spike = new THREE.Mesh(new THREE.ConeGeometry(.04, .13, 10), i % 2 === 0 ? goldMat : goldGleam);
				spike.position.set(Math.cos(ang) * .17, .13, Math.sin(ang) * .17);
				g.add(spike);
				const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.025), i % 2 === 0 ? rubyMat : sapphireMat);
				gem.position.set(Math.cos(ang) * .17, .2, Math.sin(ang) * .17);
				g.add(gem);
			}
			// 中央の巨大ダイヤモンドジュエル
			const bigGem = new THREE.Mesh(new THREE.OctahedronGeometry(.05), rubyMat);
			bigGem.position.set(0, .06, .19);
			g.add(bigGem);
			addEquipmentGem(g, {
				x: 0,
				y: .06,
				z: .225
			}, 0xff667d, .036);
			// 頭上に浮かぶ聖王の光輪 (Halo Ring)
			const haloMat = new THREE.MeshBasicMaterial({
				color: 0xfff07c,
				transparent: true,
				opacity: .85
			});
			const halo = new THREE.Mesh(new THREE.TorusGeometry(.25, .016, 8, 24), haloMat);
			halo.rotation.x = Math.PI / 2;
			halo.position.set(0, .35, 0);
			g.add(halo);
			addSparkles(g, 6, 0xfff6a0, .26, .25);
			// 2026/09/29 追加: 「しんぴの」→紫、「プラチナ」→白銀 に差し替えられるよう、
			// 光輪の色もtertiaryとしてタグ付けしておく
			g.userData.equipVariantMats = {
				primary: goldMat,
				secondary: goldGleam,
				tertiary: haloMat
			};
			break;
		}
	}
	applyEquipVariant(g, "hat", rarity, variantKey);
	return finishEquipmentMesh(g, "hat", rarity);
}
/** 星1〜5の服・マントメッシュを生成 (劇的な見た目変化)。variantKeyは同じ★内の接頭語違いの色差し替え用 */
function createScarfMesh(rarity, variantKey = "base") {
	const g = new THREE.Group();
	switch (rarity) {
		case 1: {
			const mat = new THREE.MeshStandardMaterial({
				color: 0xd88a38,
				flatShading: false,
				roughness: .65
			});
			const matTail = new THREE.MeshStandardMaterial({
				color: 0xb56820,
				flatShading: false,
				roughness: .7
			});
			const claspMat = new THREE.MeshStandardMaterial({
				color: 0xf3c969,
				flatShading: false,
				metalness: .35,
				roughness: .3
			});
			const ring = new THREE.Mesh(new THREE.TorusGeometry(.18, .035, 8, 20), mat);
			ring.rotation.x = Math.PI / 2;
			g.add(ring);
			// 首輪だけに見えないよう、胸元へ落ちる布と革留めを追加する。
			const bib = new THREE.Mesh(new THREE.BoxGeometry(.22, .18, .035), matTail);
			bib.position.set(0, -.09, .16);
			bib.rotation.x = -.08;
			g.add(bib);
			const clasp = new THREE.Mesh(new THREE.OctahedronGeometry(.035, 1), claspMat);
			clasp.position.set(0, -.015, .19);
			g.add(clasp);
			// なびくスカーフのテール (2枚)
			const tail1 = new THREE.Mesh(new THREE.BoxGeometry(.06, .18, .018), matTail);
			tail1.position.set(.06, -.12, .15);
			tail1.rotation.z = .2;
			tail1.rotation.x = -.15;
			g.add(tail1);
			const tail2 = new THREE.Mesh(new THREE.BoxGeometry(.05, .14, .018), matTail);
			tail2.position.set(-.02, -.1, .16);
			tail2.rotation.z = -.15;
			tail2.rotation.x = -.2;
			g.add(tail2);
			g.userData.equipVariantMats = {
				primary: mat,
				secondary: matTail
			};
			break;
		}
		case 2: {
			const capeMat = new THREE.MeshStandardMaterial({
				color: 1914199,
				flatShading: false,
				roughness: .65
			});
			const trimMat = new THREE.MeshStandardMaterial({
				color: 0xe63946,
				flatShading: false,
				roughness: .6
			});
			const broochMat = new THREE.MeshStandardMaterial({
				color: 0xe0a83a,
				flatShading: false,
				metalness: .5,
				roughness: .3
			});
			const neck = new THREE.Mesh(new THREE.TorusGeometry(.19, .03, 8, 20), trimMat);
			neck.rotation.x = Math.PI / 2;
			g.add(neck);
			// 背中を覆うショートケープ
			const cape = new THREE.Mesh(new THREE.CylinderGeometry(.2, .32, .36, 16, 1, true, Math.PI * .4, Math.PI * 1.2), capeMat);
			cape.position.set(0, -.16, -.04);
			g.add(cape);
			// 前の留め具ブローチ
			const brooch = new THREE.Mesh(new THREE.OctahedronGeometry(.035), broochMat);
			brooch.position.set(0, -.02, .18);
			g.add(brooch);
			const hem = new THREE.Mesh(new THREE.TorusGeometry(.27, .012, 6, 18, Math.PI * 1.15), trimMat);
			hem.rotation.x = Math.PI / 2;
			hem.position.set(0, -.32, -.04);
			g.add(hem);
			[-1, 1].forEach((side) => {
				const tab = new THREE.Mesh(new THREE.BoxGeometry(.07, .08, .035), trimMat);
				tab.position.set(side * .15, -.02, .16);
				tab.rotation.z = side * .2;
				g.add(tab);
			});
			g.userData.equipVariantMats = {
				primary: capeMat,
				secondary: trimMat
			};
			break;
		}
		case 3: {
			const steelMat = new THREE.MeshStandardMaterial({
				color: 0xc4cdd5,
				flatShading: false,
				metalness: .6,
				roughness: .25
			});
			const goldTrim = new THREE.MeshStandardMaterial({
				color: 0xe0a83a,
				flatShading: false,
				metalness: .5,
				roughness: .3
			});
			const capeMat = new THREE.MeshStandardMaterial({
				color: 2837630,
				flatShading: false,
				roughness: .65
			});
			// 両肩のショルダープレート(肩当て)
			[-.28, .28].forEach((sx, i) => {
				const pauldron = new THREE.Mesh(new THREE.SphereGeometry(.11, 14, 10, 0, Math.PI * 2, 0, Math.PI * .55), steelMat);
				pauldron.position.set(sx, -.02, 0);
				pauldron.rotation.z = i === 0 ? .35 : -.35;
				g.add(pauldron);
				const pTrim = new THREE.Mesh(new THREE.TorusGeometry(.105, .015, 6, 16), goldTrim);
				pTrim.rotation.x = Math.PI / 2;
				pTrim.position.set(sx, -.02, 0);
				pTrim.rotation.z = i === 0 ? .35 : -.35;
				g.add(pTrim);
			});
			// 背中の長マント
			const longCape = new THREE.Mesh(new THREE.CylinderGeometry(.24, .38, .62, 16, 1, true, Math.PI * .45, Math.PI * 1.1), capeMat);
			longCape.position.set(0, -.28, -.08);
			g.add(longCape);
			const collar = new THREE.Mesh(new THREE.TorusGeometry(.2, .025, 8, 20), goldTrim);
			collar.rotation.x = Math.PI / 2;
			g.add(collar);
			const crest = new THREE.Mesh(new THREE.OctahedronGeometry(.045, 1), goldTrim);
			crest.position.set(0, -.08, .22);
			g.add(crest);
			addEquipmentGem(g, {
				x: 0,
				y: -.08,
				z: .25
			}, 6478335, .024);
			g.userData.equipVariantMats = {
				primary: steelMat,
				secondary: goldTrim
			};
			break;
		}
		case 4: {
			const furMat = new THREE.MeshStandardMaterial({
				color: 0xfffaf0,
				flatShading: false,
				roughness: .85
			});
			const redCapeMat = new THREE.MeshStandardMaterial({
				color: 8392211,
				flatShading: false,
				roughness: .55
			});
			const goldMat = new THREE.MeshStandardMaterial({
				color: 0xe0a83a,
				flatShading: false,
				metalness: .55,
				roughness: .25
			});
			// 首周りのボリュームある毛皮(ファー)
			const furRing = new THREE.Mesh(new THREE.TorusGeometry(.22, .06, 10, 20), furMat);
			furRing.rotation.x = Math.PI / 2;
			furRing.position.y = .01;
			g.add(furRing);
			// 真紅の長マント
			const royalCape = new THREE.Mesh(new THREE.CylinderGeometry(.26, .44, .72, 18, 1, true, Math.PI * .38, Math.PI * 1.24), redCapeMat);
			royalCape.position.set(0, -.32, -.08);
			g.add(royalCape);
			// 金の飾り鎖
			const chain = new THREE.Mesh(new THREE.TorusGeometry(.14, .012, 6, 16, Math.PI), goldMat);
			chain.position.set(0, -.04, .18);
			chain.rotation.x = Math.PI * .35;
			g.add(chain);
			const clasp = new THREE.Mesh(new THREE.OctahedronGeometry(.05, 1), goldMat);
			clasp.position.set(0, -.04, .21);
			g.add(clasp);
			[-1, 1].forEach((side) => {
				const chainDrop = new THREE.Mesh(new THREE.SphereGeometry(.025, 10, 8), goldMat);
				chainDrop.position.set(side * .12, -.13, .17);
				g.add(chainDrop);
			});
			addSparkles(g, 4, 0xffd97d, .28, -.15);
			g.userData.equipVariantMats = {
				primary: redCapeMat,
				secondary: goldMat
			};
			break;
		}
		default: {
			const whiteCapeMat = new THREE.MeshStandardMaterial({
				color: 0xf8f9fa,
				flatShading: false,
				roughness: .5
			});
			const goldMat = new THREE.MeshStandardMaterial({
				color: 0xffd700,
				flatShading: false,
				metalness: .6,
				roughness: .2
			});
			const wingMat = new THREE.MeshStandardMaterial({
				color: 0xffffff,
				flatShading: false,
				roughness: .35,
				emissive: 0xffffff,
				emissiveIntensity: .2
			});
			// 純白の聖マント
			const holyCape = new THREE.Mesh(new THREE.CylinderGeometry(.26, .46, .75, 18, 1, true, Math.PI * .35, Math.PI * 1.3), whiteCapeMat);
			holyCape.position.set(0, -.34, -.08);
			g.add(holyCape);
			// 黄金の襟飾り
			const holyCollar = new THREE.Mesh(new THREE.TorusGeometry(.22, .03, 8, 20), goldMat);
			holyCollar.rotation.x = Math.PI / 2;
			g.add(holyCollar);
			// 背中に広がる光の翼 (エンジェルウィング 左右)
			[-1, 1].forEach((side) => {
				const wingGroup = new THREE.Group();
				wingGroup.position.set(side * .15, -.02, -.18);
				wingGroup.rotation.y = side * .35;
				wingGroup.rotation.z = side * -.25;
				for (let f = 0; f < 3; f++) {
					const feather = new THREE.Mesh(new THREE.ConeGeometry(.06 - f * .01, .45 - f * .08, 12), wingMat);
					feather.position.set(side * (.16 + f * .08), .15 - f * .12, 0);
					feather.rotation.z = side * (-.8 - f * .25);
					wingGroup.add(feather);
				}
				g.add(wingGroup);
			});
			// 胸元の聖十字ジュエル
			const crossJewel = new THREE.Mesh(new THREE.OctahedronGeometry(.045), goldMat);
			crossJewel.position.set(0, -.03, .21);
			g.add(crossJewel);
			addEquipmentGem(g, {
				x: 0,
				y: -.03,
				z: .255
			}, 8120319, .032);
			addSparkles(g, 6, 0xffffff, .32, .05);
			g.userData.equipVariantMats = {
				primary: whiteCapeMat,
				secondary: goldMat
			};
			break;
		}
	}
	applyEquipVariant(g, "scarf", rarity, variantKey);
	return finishEquipmentMesh(g, "scarf", rarity);
}
/** 星1〜5の足装備メッシュを生成 (劇的な見た目変化)。variantKeyは同じ★内の接頭語違いの色差し替え用 */
function createBootsMesh(rarity, variantKey = "base") {
	const g = new THREE.Group();
	const addPair = (build) => {
		[-1, 1].forEach((side) => build(side));
	};
	switch (rarity) {
		case 1: {
			const mat = new THREE.MeshStandardMaterial({
				color: 9132587,
				flatShading: false,
				roughness: .7
			});
			const soleMat = new THREE.MeshStandardMaterial({
				color: 0xffffff,
				flatShading: false,
				roughness: .8
			});
			const laceMat = new THREE.MeshStandardMaterial({
				color: 0xffffff,
				flatShading: false,
				roughness: .6
			});
			addPair((side) => {
				const shoe = new THREE.Mesh(new THREE.BoxGeometry(.17, .14, .26), mat);
				shoe.position.set(side * .15, .07, .04);
				g.add(shoe);
				const sole = new THREE.Mesh(new THREE.BoxGeometry(.18, .04, .28), soleMat);
				sole.position.set(side * .15, .02, .04);
				g.add(sole);
				const lace = new THREE.Mesh(new THREE.BoxGeometry(.1, .02, .08), laceMat);
				lace.position.set(side * .15, .14, .08);
				g.add(lace);
				const toeCap = new THREE.Mesh(new THREE.SphereGeometry(.08, 12, 8), mat);
				toeCap.scale.set(1, .62, 1.2);
				toeCap.position.set(side * .15, .08, .17);
				g.add(toeCap);
			});
			g.userData.equipVariantMats = {
				primary: mat,
				secondary: soleMat
			};
			break;
		}
		case 2: {
			const mat = new THREE.MeshStandardMaterial({
				color: 2837630,
				flatShading: false,
				roughness: .6
			});
			const buckleMat = new THREE.MeshStandardMaterial({
				color: 0xe0a83a,
				flatShading: false,
				metalness: .5,
				roughness: .3
			});
			const cuffMat = new THREE.MeshStandardMaterial({
				color: 1779259,
				flatShading: false,
				roughness: .7
			});
			addPair((side) => {
				const boot = new THREE.Mesh(new THREE.BoxGeometry(.18, .2, .28), mat);
				boot.position.set(side * .15, .1, .04);
				g.add(boot);
				const cuff = new THREE.Mesh(new THREE.TorusGeometry(.1, .02, 8, 16), cuffMat);
				cuff.rotation.x = Math.PI / 2;
				cuff.position.set(side * .15, .2, .04);
				g.add(cuff);
				const buckle = new THREE.Mesh(new THREE.BoxGeometry(.04, .04, .02), buckleMat);
				buckle.position.set(side * .15, .12, .18);
				g.add(buckle);
				const strap = new THREE.Mesh(new THREE.TorusGeometry(.105, .012, 6, 16), buckleMat);
				strap.rotation.x = Math.PI / 2;
				strap.position.set(side * .15, .13, .04);
				g.add(strap);
			});
			g.userData.equipVariantMats = {
				primary: mat,
				secondary: buckleMat
			};
			break;
		}
		case 3: {
			const steelMat = new THREE.MeshStandardMaterial({
				color: 0xc4cdd5,
				flatShading: false,
				metalness: .6,
				roughness: .25
			});
			const goldTrim = new THREE.MeshStandardMaterial({
				color: 0xe0a83a,
				flatShading: false,
				metalness: .5,
				roughness: .3
			});
			addPair((side) => {
				const greave = new THREE.Mesh(new THREE.BoxGeometry(.19, .28, .28), steelMat);
				greave.position.set(side * .15, .14, .04);
				g.add(greave);
				// 膝当てガード (ニーガード)
				const knee = new THREE.Mesh(new THREE.OctahedronGeometry(.05), goldTrim);
				knee.position.set(side * .15, .28, .13);
				g.add(knee);
				// 甲当てプレート
				const toePlate = new THREE.Mesh(new THREE.CylinderGeometry(.09, .1, .04, 12), steelMat);
				toePlate.position.set(side * .15, .04, .14);
				g.add(toePlate);
				const shinStripe = new THREE.Mesh(new THREE.TorusGeometry(.105, .012, 6, 12), goldTrim);
				shinStripe.rotation.x = Math.PI / 2;
				shinStripe.position.set(side * .15, .19, .04);
				g.add(shinStripe);
			});
			g.userData.equipVariantMats = {
				primary: steelMat,
				secondary: goldTrim
			};
			break;
		}
		case 4: {
			const leatherMat = new THREE.MeshStandardMaterial({
				color: 4855115,
				flatShading: false,
				roughness: .55
			});
			const goldTrim = new THREE.MeshStandardMaterial({
				color: 0xf5b700,
				flatShading: false,
				metalness: .6,
				roughness: .25
			});
			const furCuff = new THREE.MeshStandardMaterial({
				color: 0xfffaf0,
				flatShading: false,
				roughness: .8
			});
			addPair((side) => {
				const boot = new THREE.Mesh(new THREE.BoxGeometry(.19, .3, .29), leatherMat);
				boot.position.set(side * .15, .15, .04);
				g.add(boot);
				const cuff = new THREE.Mesh(new THREE.CylinderGeometry(.12, .11, .08, 16), furCuff);
				cuff.position.set(side * .15, .28, .04);
				g.add(cuff);
				const trim = new THREE.Mesh(new THREE.TorusGeometry(.11, .015, 6, 16), goldTrim);
				trim.rotation.x = Math.PI / 2;
				trim.position.set(side * .15, .24, .04);
				g.add(trim);
				const crest = new THREE.Mesh(new THREE.OctahedronGeometry(.028, 1), goldTrim);
				crest.position.set(side * .15, .16, .19);
				g.add(crest);
			});
			g.userData.equipVariantMats = {
				primary: leatherMat,
				secondary: goldTrim
			};
			break;
		}
		default: {
			const goldMat = new THREE.MeshStandardMaterial({
				color: 0xf5b700,
				flatShading: false,
				metalness: .65,
				roughness: .2
			});
			const wingMat = new THREE.MeshStandardMaterial({
				color: 0xffffff,
				flatShading: false,
				roughness: .35,
				emissive: 0xffffff,
				emissiveIntensity: .25
			});
			const rubyMat = new THREE.MeshStandardMaterial({
				color: 0xe63946,
				flatShading: false,
				metalness: .3,
				roughness: .2
			});
			addPair((side) => {
				const boot = new THREE.Mesh(new THREE.BoxGeometry(.19, .3, .29), goldMat);
				boot.position.set(side * .15, .15, .04);
				g.add(boot);
				// 両サイドに生える神速の翼
				const wing = new THREE.Mesh(new THREE.ConeGeometry(.06, .28, 12), wingMat);
				wing.position.set(side * (.15 + .12), .22, .02);
				wing.rotation.z = side * -.85;
				wing.rotation.x = .3;
				g.add(wing);
				const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.035), rubyMat);
				gem.position.set(side * .15, .18, .17);
				g.add(gem);
				const ankleRing = new THREE.Mesh(new THREE.TorusGeometry(.105, .012, 6, 16), rubyMat);
				ankleRing.rotation.x = Math.PI / 2;
				ankleRing.position.set(side * .15, .08, .04);
				g.add(ankleRing);
			});
			addSparkles(g, 4, 0xfff6a0, .28, .1);
			g.userData.equipVariantMats = {
				primary: goldMat,
				secondary: rubyMat
			};
			break;
		}
	}
	applyEquipVariant(g, "boots", rarity, variantKey);
	return finishEquipmentMesh(g, "boots", rarity);
}
/**
* 装備配置の基準にする「本体だけ」のモデル座標バウンディングボックス。
* 接地影・輪郭・装備自身・武器・強調リングを含めると、影の直径で
* オーラが巨大化したり、旗や武器の先で帽子・靴の中心がずれたりする。
* モデルが拡大・移動済みでも、ワールド座標をモデル座標へ戻して返す。
*/
function equipmentBodyLocalBox(model) {
	model.updateMatrixWorld?.(true);
	const box = new THREE.Box3();
	const tmp = new THREE.Box3();
	let found = false;
	const weaponRoot = model.userData?.weaponMesh;
	model.traverse((obj) => {
		if (!obj || !obj.isMesh || !obj.geometry) return;
		for (let cur = obj; cur; cur = cur.parent) {
			if (weaponRoot && cur === weaponRoot) return;
			const u = cur.userData || {};
			if (u.equipmentSlot || u.equipmentAura || u.isGroundShadow || u.characterOutline) return;
			if (cur.name === "character-contact-shadow" || cur.name === "character-accent-ring") return;
			if (cur === model) break;
		}
		tmp.setFromObject(obj);
		if (!Number.isFinite(tmp.min.x) || !Number.isFinite(tmp.max.x)) return;
		if (!found) {
			box.copy(tmp);
			found = true;
		} else box.union(tmp);
	});
	if (!found) box.setFromObject(model);
	const inverse = new THREE.Matrix4().copy(model.matrixWorld).invert();
	box.applyMatrix4(inverse);
	return box;
}
/**
* モデルの中から「頭(帽子を乗せるべき場所)」の実際のてっぺんを推定する。
* 2026/09/29 追加: 以前は単純にモデル全体のバウンディングボックス上端(box.max.y)を
* 頭の高さとして使っていたが、これだと目のツノ・触角・アホ毛のような「細くて背の高い
* 飾り」がそのまま頭の高さだと誤認識されてしまう。カニ系モンスター(にょきっと伸びた
* 目)に帽子を装備すると、目の高さに帽子が来て目が飛び出て見えるバグの原因はこれだった。
* ここではモデルを構成する各パーツの横幅(X-Z方向の広がり)も見て、モデル全体の最大幅の
* 一定割合(細い飾りとみなす閾値)より細いパーツは無視し、ある程度まとまった横幅を持つ
* パーツの中でいちばん高いものを「頭(本体)」とみなす。見つからない場合だけ、従来通り
* モデル全体のバウンディングボックス上端にフォールバックする。
*/
function findEquipHeadAnchor(model) {
	model.updateMatrixWorld?.(true);
	const toModelLocal = (point) => model.worldToLocal ? model.worldToLocal(point.clone()) : point;
	// ブロック型主人公は頭が独立ノードなので、装飾品や髪を含む全体の上端ではなく
	// 頭ノードそのものを基準にする。これで帽子が浮いたり、頭の上にめり込んだりしない。
	const headNode = model?.userData?.isBlockyHero ? model.userData.head : null;
	if (headNode) {
		const headBox = new THREE.Box3().setFromObject(headNode);
		if (Number.isFinite(headBox.max.y)) {
			return toModelLocal(new THREE.Vector3((headBox.min.x + headBox.max.x) / 2, headBox.max.y, (headBox.min.z + headBox.max.z) / 2));
		}
	}
	const box = equipmentBodyLocalBox(model);
	const bodyCenterX = (box.min.x + box.max.x) / 2;
	const bodyCenterZ = (box.min.z + box.max.z) / 2;
	const overallWidth = Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
	const minSpan = overallWidth * .16;
	let best = null;
	let bestScore = -Infinity;
	const tmpBox = new THREE.Box3();
	const weaponRoot = model.userData?.weaponMesh;
	model.traverse((obj) => {
		if (weaponRoot) {
			for (let cur = obj; cur; cur = cur.parent) {
				if (cur === weaponRoot) return;
				if (cur === model) break;
			}
		}
		// 主人公の料理人小物(コック帽など)は、頭装備を乗せる基準の「本体の頭頂部」には含めない。
		// 含めると、頭装備がコック帽のさらに上へずれて二重帽子のように見える。
		if (obj.userData && obj.userData.isFoodHeroAccessory) return;
		// 2026/12/13 追加: 特徴パーツ(タケオの麦わら帽子・桜餅の葉っぱ/リボン)と
		// 釣り竿のような小物は頭アンカーの基準に含めない(装備位置・マフラー高さがずれるため)
		if (obj.userData && (obj.userData.isSignatureHeadwear || obj.userData.equipAnchorIgnore)) return;
		if (!obj || !obj.isMesh || !obj.geometry) return;
		tmpBox.setFromObject(obj);
		if (!isFinite(tmpBox.max.y)) return;
		const span = Math.max(tmpBox.max.x - tmpBox.min.x, tmpBox.max.z - tmpBox.min.z);
		if (span < minSpan) return;
		const local = toModelLocal(new THREE.Vector3((tmpBox.min.x + tmpBox.max.x) / 2, tmpBox.max.y, (tmpBox.min.z + tmpBox.max.z) / 2));
		// 旗・横向きの体の端など、本体中心から大きく外れた高いパーツを頭と誤認しない。
		// 高さだけでなく中心からの距離も引いて、本体に近い頭頂部を選ぶ。
		const score = local.y - Math.hypot(local.x - bodyCenterX, local.z - bodyCenterZ) * .55;
		if (!best || score > bestScore) {
			best = {
				y: local.y,
				x: local.x,
				z: local.z
			};
			bestScore = score;
		}
	});
	if (best) return best;
	return {
		x: (box.min.x + box.max.x) / 2,
		y: box.max.y,
		z: (box.min.z + box.max.z) / 2
	};
}
/**
* fighterの装備(頭・服・足)をmodelに反映する。findEquipHeadAnchor()で求めた「本体の頭頂部」を
* 基準に配置する(2026/09/29修正: 以前はモデル全体のバウンディングボックス上端を使っており、
* 目のツノ等が本体より高いモンスターで装備の位置がずれるバグがあった)。
* party.js / battle-scene.js から、モデル生成直後に呼ぶ想定。
* @param {THREE.Object3D} model
* @param {object} fighter - equips.頭 / equips.服 を参照する
*/
/**
* ゴーレム型の足装備の代替表現 (2026/12/06 追加: Phase 2): ブーツは出さず、
* 体の下端に金属の足輪バンドを付ける。色はブーツの接頭語バリエーション
* (てつの→鉄色、きんの→金色…)をそのまま流用する。
*/
function createGolemFootBandMesh(rarity, variantKey = "base") {
	const g = new THREE.Group();
	const bandMat = new THREE.MeshStandardMaterial({
		color: 8022613,
		flatShading: true,
		roughness: .42,
		metalness: .55
	});
	const band = new THREE.Mesh(new THREE.TorusGeometry(.37, .05, 8, 22), bandMat);
	band.rotation.x = Math.PI / 2;
	g.add(band);
	// 正面の留め具 (小さな岩型の飾り)
	const studMat = new THREE.MeshStandardMaterial({
		color: 5982773,
		flatShading: true,
		roughness: .35,
		metalness: .6
	});
	const stud = new THREE.Mesh(new THREE.OctahedronGeometry(.055, 0), studMat);
	stud.position.set(0, 0, .4);
	g.add(stud);
	g.userData.equipVariantMats = {
		primary: bandMat,
		secondary: studMat
	};
	applyEquipVariant(g, "boots", rarity, variantKey);
	return finishEquipmentMesh(g, "boots", rarity);
}
/**
* 装備しても見た目を変えないキャラかどうか (2026/12/16 ユーザー決定)。
* 装備の見た目反映は人間型の主人公だけ。主人公の他の姿(スライム/ゴーレム/おばけ)、
* 仲間(お絵かき味方を含む)、タケオ、桜餅では、帽子・マフラー・靴の装備メッシュだけでなく、
* 本体の色替えと★5オーラも付けない。数値と効果とUI表示は従来どおり効く。
* fighter側(isTrainerとform)とモデル側(heroForm・equipmentVisualsDisabled)の両方で判定し、
* モデル生成経路が変わっても漏れないようにする。
*/
function shouldHideEquipmentVisuals(model, fighter) {
	if (model && model.userData && model.userData.equipmentVisualsDisabled) return true;
	const heroForm = model && model.userData && model.userData.heroForm;
	if (heroForm && heroForm !== "human") return true;
	if (!fighter || !fighter.isTrainer) return true;
	const form = fighter.form;
	return form === "slime" || form === "golem" || form === "ghost";
}
function attachEquipmentVisuals(model, fighter) {
	if (!fighter || !fighter.equips) return;
	const headItem = fighter.equips["頭"];
	const scarfItem = fighter.equips["服"];
	const bootsItem = fighter.equips["足"];
	// 2026/10/15 追加: 既存の装備メッシュを削除してから新しい装備を付ける。
	// 同一モデルに対して複数回呼ばれても二重表示にならないようにする。
	// traverse中の削除を避けるため、先に対象を集めてから削除する。
	const oldEquips = [];
	model.traverse((child) => {
		if (child.userData && (child.userData.equipmentSlot || child.userData.equipmentAura)) {
			oldEquips.push(child);
		}
	});
	oldEquips.forEach((old) => {
		if (old.parent) old.parent.remove(old);
		old.traverse((o) => {
			if (o.geometry) o.geometry.dispose();
			if (o.material) {
				if (Array.isArray(o.material)) {
					o.material.forEach((m) => m && m.dispose());
				} else {
					o.material.dispose();
				}
			}
		});
	});
	// オーラリングの重複追加を防ぐためフラグもリセット
	model.userData.equipTierAuraAdded = false;
	if (shouldHideEquipmentVisuals(model, fighter)) {
		// 同じモデルを使い回していて以前に本体色が変わっていた場合も、元の色へ戻す。
		const tagged = model.userData.equipTintMaterials;
		const originals = model.userData.equipTintOriginalColors;
		if (tagged && originals) {
			[
				"main",
				"alt",
				"trim"
			].forEach((key) => {
				if (tagged[key] && tagged[key].color && typeof originals[key] === "number") {
					tagged[key].color.setHex(originals[key]);
				}
			});
		}
		// 同じモデルを使い回していて以前につやが変わっていた場合も、元の粗さへ戻す。
		const bodyMat = tagged && tagged.main;
		if (bodyMat && typeof bodyMat.roughness === "number") {
			const heroForm = model.userData && model.userData.heroForm;
			if (heroForm === "ghost") bodyMat.roughness = .9;
			else if (heroForm === "slime") bodyMat.roughness = .38;
		}
		return;
	}
	const isSlimeHero = model.userData.heroForm === "slime";
	const isGhostHero = model.userData.heroForm === "ghost";
	const isGolemHero = model.userData.heroForm === "golem";
	const noClothMesh = isSlimeHero || isGhostHero;
	if (noClothMesh) {
		const bodyMat = model.userData.equipTintMaterials && model.userData.equipTintMaterials.main;
		if (bodyMat && typeof bodyMat.roughness === "number") {
			// 服を外したときに前のつやが残らないよう、服なしでは元の粗さへ戻す。
			if (!scarfItem) bodyMat.roughness = isGhostHero ? .9 : .38;
			else if (isGhostHero) bodyMat.roughness = Math.max(.5, .9 - ((scarfItem.rarity || 1) - 1) * .09);
			else bodyMat.roughness = Math.max(.16, .38 - ((scarfItem.rarity || 1) - 1) * .05);
		}
	}
	if (!headItem && !scarfItem && !bootsItem) {
		applyEquipTierTint(model, fighter);
		return;
	}
	model.updateMatrixWorld?.(true);
	// 接地影・武器・装備自身を除いた本体の箱を、モデル座標で使う。
	// 拡大・移動済みモデルでも帽子・服・靴が二重に変換されない。
	const box = equipmentBodyLocalBox(model);
	const anchor = findEquipHeadAnchor(model);
	const topY = anchor.y;
	const centerX = anchor.x;
	const centerZ = anchor.z;
	// 服と靴は頭の真下ではなく、本体の中心に合わせる(旗や横向きの頭に引っ張られない)。
	const bodyCenterX = (box.min.x + box.max.x) / 2;
	const bodyCenterZ = (box.min.z + box.max.z) / 2;
	const headHeight = topY - box.min.y;
	// 帽子/マフラーはトレーナー(身長約1.85)基準で作ってあるため、
	// モンスターなど体格が違うモデルに着けても違和感が出ないようスケールを合わせる。
	// 高さだけだと横に広い・低い体では装備が極小になるので、本体の横幅も混ぜる。
	const REF_HEIGHT = 1.85;
	const heightScale = THREE.MathUtils.clamp(headHeight / REF_HEIGHT, .45, 1.6);
	const bodyWidth = Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
	const widthScale = THREE.MathUtils.clamp(bodyWidth / 1.15, .45, 1.6);
	const fitScale = THREE.MathUtils.clamp(Math.sqrt(heightScale * widthScale), .45, 1.6);
	if (headItem) {
		// 2026/09/29 追加: 同じ★でも「ボロい/てつの/きんの」等の接頭語で色を変える
		const hat = createHatMesh(headItem.rarity || 1, getEquipVariantKey(headItem.name));
		// 装備したことが一目で分かるよう、頭装備は少し大きめにする。
		// ブロック主人公は頭部のテクスチャ面が大きく、従来の汎用倍率だと
		// 装備が顔の前へ沈み込んで「オレンジの箱」のように見えることがあった。
		// 主人公だけ少し小さく、頭頂部より上へ置いて顔と装備の境界を残す。
		const heroHatScale = model.userData.isBlockyHero ? THREE.MathUtils.clamp(fitScale * .82, .52, .9) : fitScale;
		// 2026/12/13 追加: 特徴パーツを持つキャラ(タケオの麦わら帽子・桜餅の葉っぱ/リボン)は
		// 特徴を消さず、装備の帽子をその上/脇に少し傾けて重ねる。位置はモデル側の指定を使う
		const signatureHead = model.userData.equipSignatureHead;
		if (signatureHead) {
			hat.scale.setScalar(signatureHead.scale * (1.12 + (headItem.rarity || 1) * .035));
			hat.position.set(signatureHead.x, signatureHead.y, signatureHead.z);
			hat.rotation.z = signatureHead.tiltZ || 0;
		} else if (model.userData.isBlockyHero && model.userData.head) {
			// 2026/12/16 修正: ブロック型主人公の四角い頭に対して、丸い頭基準の帽子が
			// ★1〜3・5で小さく頭頂へ載るだけになっていた(帽子幅/頭幅 0.62〜0.95)。
			// 頭ノード実寸から横幅と下端を決め、縦だけは従来倍率に寄せて高くしすぎない。
			// width=帽子全体の幅/頭幅、bottom=(帽子下端-頭頂)/頭高。
			// ★5は光輪を含む全体幅で測るため、王冠本体が頭幅程度になるよう大きめに取る。
			const rarity = Math.max(1, Math.min(5, Math.round(headItem.rarity || 1)));
			const fit = [
				null,
				{
					width: 1.1,
					heightScale: 1.28,
					bottom: -.16
				},
				{
					width: 1.2,
					heightScale: 1.28,
					bottom: -.05
				},
				{
					width: 1.1,
					heightScale: 1.38,
					bottom: -.15
				},
				{
					width: 1.12,
					heightScale: 1,
					bottom: .01
				},
				{
					width: 1.34,
					heightScale: 1.28,
					bottom: -.05
				}
			][rarity];
			model.updateMatrixWorld?.(true);
			const headBox = new THREE.Box3().setFromObject(model.userData.head);
			headBox.applyMatrix4(new THREE.Matrix4().copy(model.matrixWorld).invert());
			const hatBox = new THREE.Box3().setFromObject(hat);
			const headWidth = Math.max(headBox.max.x - headBox.min.x, headBox.max.z - headBox.min.z);
			const headBoxHeight = headBox.max.y - headBox.min.y;
			const hatWidth = Math.max(hatBox.max.x - hatBox.min.x, hatBox.max.z - hatBox.min.z);
			if (headWidth > 0 && headBoxHeight > 0 && hatWidth > 0) {
				const scaleXZ = headWidth * fit.width / hatWidth;
				const scaleY = heroHatScale * (1.12 + rarity * .035) * fit.heightScale;
				hat.scale.set(scaleXZ, scaleY, scaleXZ);
				hat.position.set(centerX - (hatBox.min.x + hatBox.max.x) / 2 * scaleXZ, topY + headBoxHeight * fit.bottom - hatBox.min.y * scaleY, centerZ - (hatBox.min.z + hatBox.max.z) / 2 * scaleXZ);
			} else {
				hat.scale.setScalar(heroHatScale * (1.12 + rarity * .035));
				hat.position.set(centerX, topY + headHeight * .015, centerZ);
			}
		} else {
			hat.scale.setScalar(heroHatScale * (1.12 + (headItem.rarity || 1) * .035));
			hat.position.set(centerX, topY - headHeight * .06, centerZ);
		}
		model.add(hat);
		// loop58: ブロック型主人公の頭はクリップで動く独立ノードなのに、帽子は
		// モデル根元に付いていて攻撃・支援・倒れる動きで頭だけ離れていた。
		// 配置した見た目を保ったまま頭ノードへ付け替え、頭に追従させる
		// (コック帽が頭の子なのと同じ作法。寸法・位置の計算は従来どおり)。
		if (model.userData.isBlockyHero && model.userData.head && typeof model.userData.head.attach === "function") {
			model.updateMatrixWorld?.(true);
			model.userData.head.attach(hat);
		}
	}
	// 3Dモデルの主人公は、服・足の装備を「服の絵」で表す(blockyOutfitParts)ので、マント・ブーツの小物は出さない
	// (出すと、円すい形のマントが脚にかぶさってスカートのように見えた)。帽子とオーラは従来どおり
	// 2026/12/05 追加: スライム型の主人公も、服・足のメッシュは出さない(脚が無く、体の形に合わない)。
	// 服は代わりに「体の色・つやの変化」で表す(色は applyEquipTierTint が equipTintMaterials 経由で変える)。
	// 2026/12/06 追加: おばけ型(Phase 3)もスライム型と同じ扱い(脚が無く浮いているため)。
	// ゴーレム型(Phase 2)は服のメッシュはそのまま出し、足だけブーツの代わりに金属バンドを付ける。
	if (scarfItem && !model.userData.isBlockyHero && !noClothMesh) {
		const scarf = createScarfMesh(scarfItem.rarity || 1, getEquipVariantKey(scarfItem.name));
		scarf.scale.setScalar(fitScale * (1.05 + (scarfItem.rarity || 1) * .03));
		// 首の高さはモデルごとに違う(主人公の3Dモデルは首が低い)。モデルが equipScarfFrac を持っていればそれを使う
		const scarfFrac = typeof model.userData.equipScarfFrac === "number" ? model.userData.equipScarfFrac : .78;
		scarf.position.set(bodyCenterX, box.min.y + headHeight * scarfFrac, bodyCenterZ);
		model.add(scarf);
	}
	if (bootsItem && !model.userData.isBlockyHero && !noClothMesh) {
		if (isGolemHero) {
			const band = createGolemFootBandMesh(bootsItem.rarity || 1, getEquipVariantKey(bootsItem.name));
			band.scale.setScalar(fitScale * (1.05 + (bootsItem.rarity || 1) * .04));
			band.position.set(bodyCenterX, box.min.y + .1, bodyCenterZ);
			model.add(band);
		} else {
			const boots = createBootsMesh(bootsItem.rarity || 1, getEquipVariantKey(bootsItem.name));
			boots.scale.setScalar(fitScale * (1.05 + (bootsItem.rarity || 1) * .04));
			boots.position.set(bodyCenterX, box.min.y, bodyCenterZ + headHeight * .035);
			model.add(boots);
		}
	}
	// 2026/08/17 追加: 帽子・マフラー・ブーツだけでなく、本体の上着(プレイヤーのジャケット等)の
	// 配色そのものも装備レベルに応じて変える。「もっと大胆に見た目の変化を」との要望を受け、
	// 遠くからでも分かる大きな色面を動かす演出。対象のモデルが
	// g.userData.equipTintMaterialsにタグ付けしている場合だけ働く。
	// タケオと桜餅は上の除外でここまで来ない。
	applyEquipTierTint(model, fighter);
}
/**
* 装備している頭・服・足のレア度平均から「見た目の変化レベル」(1〜5)を算出する。
* 装備していない部位は平均の対象から除外する(何も装備していなければ0)。
*/
function getEquipVisualTier(fighter, model) {
	if (!fighter || !fighter.equips) return 0;
	// スライム/おばけ主人公は服の代替表現として体色が変わる約束なので、
	// 頭や足だけ★5でも全身が黄金色にならないよう、服のレア度だけを見る。
	if (model?.userData?.heroForm === "slime" || model?.userData?.heroForm === "ghost") {
		return fighter.equips["服"]?.rarity || 0;
	}
	const rarities = [
		"頭",
		"服",
		"足"
	].map((part) => fighter.equips[part] && fighter.equips[part].rarity).filter((r) => !!r);
	if (rarities.length === 0) return 0;
	const avg = rarities.reduce((a, b) => a + b, 0) / rarities.length;
	return Math.max(1, Math.min(5, Math.round(avg)));
}
/** 装備レベル(1〜5)ごとの上着配色パレット。レベル1は既定色と同じにしてあり、
*  レベルが上がるごとに青→緑→紫→紅蓮→黄金と大胆に変わる。 */
const EQUIP_TIER_PALETTE = {
	1: {
		main: 3108816,
		alt: 1986460,
		trim: 0xfff6e0
	},
	2: {
		main: 4169298,
		alt: 2583348,
		trim: 0xeaffd8
	},
	3: {
		main: 9060288,
		alt: 6039942,
		trim: 0xf0dcff
	},
	4: {
		main: 0xe0662c,
		alt: 0xa8431a,
		trim: 0xfff0dc
	},
	5: {
		main: 0xe8c23a,
		alt: 0xb8901e,
		trim: 0xfffbe0
	}
};
/**
* fighterの装備レベルに応じて、モデル本体の上着(ジャケット等)の色を塗り替える。
* モデル側は自分の主要な配色に使っているmaterialインスタンスを
* g.userData.equipTintMaterials = { main, alt, trim } (alt/trimは無くても可) にタグ付けしておくだけでよい
* (2026/08/17 追加)。
* レベル5(頭・服・足すべて★5)では足元に黄金のオーラも追加する。
* タケオと桜餅は装備で見た目を変えないため、ここでも除外する。
*/
/** ★5オーラを本体中心・足元へ、モデル座標で付ける。 */
function addEquipmentAura(model, color) {
	if (typeof addAuraRing !== "function" || model.userData.equipTierAuraAdded) return null;
	const box = equipmentBodyLocalBox(model);
	const width = Math.max(.1, box.max.x - box.min.x);
	const depth = Math.max(.1, box.max.z - box.min.z);
	// 接地影や装備自身の直径を基準にせず、本体の足元を少し囲む大きさにする。
	const radius = Math.max(.4, Math.max(width, depth) * .58);
	const ring = addAuraRing(model, color, box.min.y + .02, radius);
	if (ring) {
		ring.position.x = (box.min.x + box.max.x) / 2;
		ring.position.z = (box.min.z + box.max.z) / 2;
		if (ring.userData) ring.userData.equipmentAura = true;
	}
	model.userData.equipTierAuraAdded = true;
	return ring;
}
function applyEquipTierTint(model, fighter) {
	if (shouldHideEquipmentVisuals(model, fighter)) return;
	const tagged = model && model.userData && model.userData.equipTintMaterials;
	const tier = getEquipVisualTier(fighter, model);
	// 黄金オーラは頭・服・足すべて★5のときだけ(平均で★5に見える場合には出さない)
	const allStar5 = !!fighter && !!fighter.equips && [
		"頭",
		"服",
		"足"
	].every((part) => fighter.equips[part]?.rarity === 5);
	// ★5オーラは色替えタグの無い仲間モンスターにも出す(タケオ・桜餅は上で除外済み)
	if (!tagged) {
		if (allStar5) addEquipmentAura(model, EQUIP_TIER_PALETTE[5].trim);
		return;
	}
	if (tier <= 1) {
		// 同一モデル再利用で格下げ・全外ししたときは元の色へ戻す
		const orig = model.userData.equipTintOriginalColors;
		if (orig) [
			"main",
			"alt",
			"trim"
		].forEach((key) => {
			if (tagged[key] && tagged[key].color && typeof orig[key] === "number") tagged[key].color.setHex(orig[key]);
		});
		return;
	}
	const palette = EQUIP_TIER_PALETTE[tier];
	if (!palette) return;
	if (!model.userData.equipTintOriginalColors) {
		model.userData.equipTintOriginalColors = {};
		[
			"main",
			"alt",
			"trim"
		].forEach((key) => {
			if (tagged[key] && tagged[key].color) {
				model.userData.equipTintOriginalColors[key] = tagged[key].color.getHex();
			}
		});
	}
	if (model.userData.isBlockyHero) {} else {
		if (tagged.main && tagged.main.color) tagged.main.color.setHex(palette.main);
		if (tagged.alt && tagged.alt.color) tagged.alt.color.setHex(palette.alt);
		if (tagged.trim && tagged.trim.color) tagged.trim.color.setHex(palette.trim);
	}
	if (allStar5) addEquipmentAura(model, palette.trim);
}
function addAuraRing(g, color, y, radius) {
	const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, .04, 8, 24), new THREE.MeshBasicMaterial({
		color,
		transparent: true,
		opacity: .8
	}));
	ring.rotation.x = Math.PI / 2;
	ring.position.y = y;
	// 2026/12/16 追加: 戦闘では足元の輪を出さないため、戦闘配置側で
	// 取り除けるよう印を付ける(フィールド・図鑑等の見た目は従来どおり)。
	ring.name = "foot-aura-ring";
	ring.userData.isFootAuraRing = true;
	g.add(ring);
	return ring;
}
/**
* 白っぽいキャラ用の縁取り(アウトライン) (2026/08/03 追加)
* 大福おばけが背景に溶け込んで見えづらいという指摘への対応。
* 対象メッシュを少しだけ拡大した「裏面だけ表示する」ダークな複製を重ねることで、
* トゥーンアウトライン風に輪郭を強調する。色を暗くしすぎず視認性だけ上げたい場合に使う。
* 白系キャラを今後追加する際(例: バースデーケーキ王)も同様の手法で視認性を確保すること。
*/
function addOutline(mesh, color = 3812890, scale = 1.06) {
	const outlineMat = new THREE.MeshBasicMaterial({
		color,
		side: THREE.BackSide
	});
	const outline = new THREE.Mesh(mesh.geometry, outlineMat);
	outline.scale.copy(mesh.scale).multiplyScalar(scale);
	outline.position.copy(mesh.position);
	outline.rotation.copy(mesh.rotation);
	return outline;
}
/**
* 2026/11/11 追加: 円板(CircleGeometry)で作られた目(白目+黒目+ハイライト)を、左右ペアで探す。
* 多くのモンスターは目を球ではなく円板で作っているため、従来のまばたき・ハイライト検出(球だけ)では
* 拾えず、顔が「ずっと同じ絵」のままだった。ここで見つけた目は、大きさ調整・まばたき・表情の対象にする。
* 位置はすべて model の座標系(modelInverse で変換した値)で扱う。
*/
function findDiscEyeSets(model, modelInverse) {
	const discs = [];
	const modelScale = new THREE.Vector3();
	model.getWorldScale(modelScale);
	const modelScaleMax = Math.max(modelScale.x, modelScale.y, modelScale.z, 1e-6);
	model.traverse((object) => {
		if (!object?.isMesh || object.userData?.characterOutline || object.userData?.skipCharacterPolish) return;
		if (object.geometry?.type !== "CircleGeometry") return;
		const material = Array.isArray(object.material) ? object.material[0] : object.material;
		const hex = material?.color?.getHex?.();
		const radius = object.geometry.parameters?.radius;
		if (typeof hex !== "number" || typeof radius !== "number" || material.transparent) return;
		const worldScale = new THREE.Vector3();
		object.getWorldScale(worldScale);
		const position = object.getWorldPosition(new THREE.Vector3()).applyMatrix4(modelInverse);
		const r = radius * Math.max(worldScale.x, worldScale.y) / modelScaleMax;
		const red = hex >> 16 & 255, green = hex >> 8 & 255, blue = hex & 255;
		const lum = red * .299 + green * .587 + blue * .114;
		discs.push({
			mesh: object,
			position,
			r,
			white: lum >= 215 && Math.min(red, green, blue) >= 195,
			dark: lum <= 90
		});
	});
	// 大きい白い円板を「白目」の候補にして、その上に重なる小さな黒/白の円板を黒目・ハイライトとして束ねる
	const whites = discs.filter((d) => d.white && d.r >= .04 && d.r <= .35).sort((a, b) => b.r - a.r);
	const used = new Set();
	const eyes = [];
	whites.forEach((white) => {
		if (used.has(white)) return;
		const parts = [white];
		let hasPupil = false;
		discs.forEach((d) => {
			if (d === white || used.has(d) || d.r > white.r * .9) return;
			const inside = Math.hypot(d.position.x - white.position.x, d.position.y - white.position.y) <= white.r * 1.05 && Math.abs(d.position.z - white.position.z) <= Math.max(.12, white.r);
			if (!inside) return;
			if (d.dark) {
				parts.push(d);
				hasPupil = true;
			} else if (d.white && d.r <= white.r * .5) parts.push(d);
		});
		if (!hasPupil) return;
		parts.forEach((part) => used.add(part));
		eyes.push({
			white,
			parts,
			center: white.position.clone(),
			r: white.r
		});
	});
	// 左右対称の組だけを採用(体の模様などを誤って動かさない)。中央にある一つ目は単独で採用。
	const result = [];
	const taken = new Set();
	eyes.forEach((eye, index) => {
		if (taken.has(eye)) return;
		if (Math.abs(eye.center.x) < .02) {
			taken.add(eye);
			result.push(eye);
			return;
		}
		const mate = eyes.slice(index + 1).find((other) => !taken.has(other) && eye.center.x * other.center.x < 0 && Math.abs(eye.center.x + other.center.x) <= Math.max(.03, Math.abs(eye.center.x) * .25) && Math.abs(eye.center.y - other.center.y) <= Math.max(.04, eye.r * .6) && Math.abs(eye.center.z - other.center.z) <= .12 && Math.min(eye.r, other.r) / Math.max(eye.r, other.r) >= .8);
		if (!mate) return;
		taken.add(eye);
		taken.add(mate);
		result.push(eye, mate);
	});
	return result;
}
/** 顔のバランス調整(2026/11/11): 目を大きく・少し下げて・左右の間隔を広げる。幼く見える配置にする。 */
const FACE_EYE_SCALE = 1.25;
const FACE_EYE_LOWER = .3;
const FACE_EYE_SPREAD = 1.06;
function tuneDiscEyes(model, eyes) {
	const tmp = new THREE.Vector3();
	eyes.forEach((eye) => {
		const center = new THREE.Vector3(eye.center.x * (Math.abs(eye.center.x) < .02 ? 1 : FACE_EYE_SPREAD), eye.center.y - eye.r * FACE_EYE_LOWER, eye.center.z);
		eye.parts.forEach((part) => {
			tmp.copy(part.position).sub(eye.center).multiplyScalar(FACE_EYE_SCALE).add(center);
			const world = tmp.clone().applyMatrix4(model.matrixWorld);
			if (part.mesh.parent) part.mesh.position.copy(part.mesh.parent.worldToLocal(world));
			part.mesh.scale.multiplyScalar(FACE_EYE_SCALE);
		});
	});
	model.updateMatrixWorld(true);
}
/* ==========================================================
接地影 (ぼかし楕円)。全キャラ共通部品 (2026/12/13 桜餅の品質改善で追加)
・足元の幅の約1.1〜1.3倍の楕円を、放射グラデーションでぼかす
・setLift(lift, spread) で上下動に連動する: 浮くほど小さく薄くなり、
影自体は地面の高さに残る (lift はモデルローカル単位)
・数値は GROUND_SHADOW_DEFAULTS / options で調整する
========================================================== */
const GROUND_SHADOW_DEFAULTS = {
	color: 2759214,
	opacity: .42,
	radiusX: .72,
	radiusZ: .5,
	y: .015,
	z: .02,
	stretch: 1,
	offset: 0,
	// 中心をずらさないと体の陰に隠れた分だけ反対側に出て見える
	shrinkPerLift: .55,
	fadePerLift: .75,
	minScaleRatio: .45,
	minOpacityRatio: .25
};
let groundShadowTextureCache = null;
function getGroundShadowTexture() {
	if (groundShadowTextureCache) return groundShadowTextureCache;
	if (typeof document === "undefined" || !document.createElement) return null;
	const size = 256;
	const canvas = document.createElement("canvas");
	canvas.width = size;
	canvas.height = size;
	const ctx2d = canvas.getContext("2d");
	// テスト環境や読み込み環境の canvas スタブは createRadialGradient を
	// 持たないことがある。その場合は影テクスチャなし(単色の円板)で進み、
	// 読み込み時に落とさない
	if (!ctx2d || typeof ctx2d.createRadialGradient !== "function") return null;
	// 境界が角ばって見えないよう、なめらかな多段グラデーションにする
	const grad = ctx2d.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
	grad.addColorStop(0, "rgba(255,255,255,1)");
	grad.addColorStop(.35, "rgba(255,255,255,0.88)");
	grad.addColorStop(.58, "rgba(255,255,255,0.62)");
	grad.addColorStop(.76, "rgba(255,255,255,0.36)");
	grad.addColorStop(.9, "rgba(255,255,255,0.14)");
	grad.addColorStop(.97, "rgba(255,255,255,0.04)");
	grad.addColorStop(1, "rgba(255,255,255,0)");
	ctx2d.fillStyle = grad;
	ctx2d.fillRect(0, 0, size, size);
	groundShadowTextureCache = new THREE.CanvasTexture(canvas);
	return groundShadowTextureCache;
}
function createGroundShadow(options) {
	const cfg = {
		...GROUND_SHADOW_DEFAULTS,
		...options || {}
	};
	const tex = getGroundShadowTexture();
	const material = new THREE.MeshBasicMaterial({
		color: cfg.color,
		transparent: true,
		opacity: cfg.opacity,
		depthWrite: false,
		// 地面との深度競合でちらつかないよう、わずかに手前へ寄せる
		polygonOffset: true,
		polygonOffsetFactor: -1,
		polygonOffsetUnits: -1,
		...tex ? { map: tex } : {}
	});
	// 円板に放射グラデーションを貼る (四角い板だと縁が角ばって見える)
	const geometry = new THREE.CircleGeometry(1, 64);
	const mesh = new THREE.Mesh(geometry, material);
	mesh.name = "ground-shadow";
	mesh.rotation.x = -Math.PI / 2;
	// 影の向きは光源ベクトルから決める: 影は光源と反対側へ伸び、中心もそちらへずれる
	// (光が左上前方なら影は右後ろ。符号を逆にすると光沢と矛盾する: 第3弾1)
	let shadowDirX = 0, shadowDirZ = 0;
	if (Array.isArray(cfg.lightDirection)) {
		const dirX = -cfg.lightDirection[0];
		const dirZ = -(cfg.lightDirection[2] || 0);
		const len = Math.hypot(dirX, dirZ) || 1;
		shadowDirX = dirX / len;
		shadowDirZ = dirZ / len;
		mesh.rotation.z = Math.atan2(-dirZ, dirX);
	}
	mesh.position.set((cfg.x || 0) + shadowDirX * (cfg.offset || 0), cfg.y, cfg.z + shadowDirZ * (cfg.offset || 0));
	mesh.scale.set(cfg.radiusX * (cfg.stretch || 1), cfg.radiusZ, 1);
	mesh.renderOrder = -2;
	mesh.userData.isGroundShadow = true;
	mesh.userData.shadowDirection = [shadowDirX, shadowDirZ];
	mesh.userData.skipCharacterPolish = true;
	mesh.userData.groundShadowConfig = cfg;
	mesh.userData.setLift = (lift, spread = 1) => {
		const t = Math.max(0, Math.min(1.2, lift || 0));
		const s = Math.max(cfg.minScaleRatio, 1 - t * cfg.shrinkPerLift) * spread;
		mesh.scale.set(cfg.radiusX * (cfg.stretch || 1) * s, cfg.radiusZ * s, 1);
		material.opacity = cfg.opacity * Math.max(cfg.minOpacityRatio, 1 - t * cfg.fadePerLift);
		// 本体が浮いても影は地面に残す
		mesh.position.y = cfg.y - t;
	};
	return mesh;
}
if (typeof window !== "undefined") window.createGroundShadow = createGroundShadow;
/* ==========================================================
決意顔(2026/12/19 ユーザー依頼): 参考のアボカドのように
「丸い目 + 内側へ下がる怒り眉 + 小さいω口」の顔を増やす。
・目の左右ペアが検出できたキャラへ、眉を共通で足す
・口らしいパーツが既にあるキャラ(牙・くちばし・笑い口等)は
口を二重にしない。口が無いキャラにだけ小さいω口を足す
・既に眉があるキャラ(期限切れ卵兵等)は眉を二重にしない
・桜餅(表情差分あり)・主人公/タケオ(openEyes)・村人は対象外
・手足は付けない。目の色は変えない(ダークモンブランの
ピンクの目もそのまま)。数値・判定・セーブ形式は不変
========================================================== */
const DETERMINED_FACE = {
	browAngle: .58,
	browLenRatio: .95,
	browThickRatio: .17,
	browLiftRatio: .8,
	mouthArcRatio: .17,
	mouthDropRatio: .88,
	color: 2759714
};
function addDeterminedFaceParts(model, pairs, modelInverse) {
	if (!pairs.length) return 0;
	if (model.userData?.isSakuramochi || model.userData?.openEyes || model.userData?.villagerKind || model.userData?.noDeterminedFace) return 0;
	// 既存の眉・口らしいパーツを集める(二重付け防止)
	const modelScale = new THREE.Vector3();
	model.getWorldScale(modelScale);
	const scaleMax = Math.max(modelScale.x, modelScale.y, modelScale.z, 1e-6);
	const existing = [];
	model.traverse((object) => {
		if (!object?.isMesh || object.userData?.characterOutline || object.userData?.determinedFacePart || object.userData?.characterEyeHighlight) return;
		const material = Array.isArray(object.material) ? object.material[0] : object.material;
		const hex = material?.color?.getHex?.();
		if (typeof hex !== "number") return;
		const box = new THREE.Box3().setFromObject(object);
		if (!Number.isFinite(box.min.x)) return;
		const size = box.getSize(new THREE.Vector3()).multiplyScalar(1 / scaleMax);
		const center = box.getCenter(new THREE.Vector3()).applyMatrix4(modelInverse);
		const lum = (hex >> 16 & 255) * .299 + (hex >> 8 & 255) * .587 + (hex & 255) * .114;
		existing.push({
			center,
			size,
			lum,
			type: object.geometry?.type || "",
			namedMouth: !!(object.userData?.mintMouth || object.userData?.isSakuramochiMouth || /mouth/i.test(object.name || "")),
			namedBrow: !!(object.userData?.mintProp === "eggGuardBrow" || object.userData?.isSakuramochiBrow || /brow/i.test(object.name || ""))
		});
	});
	const mat = new THREE.MeshBasicMaterial({
		color: DETERMINED_FACE.color,
		toneMapped: false
	});
	let added = 0;
	pairs.forEach((pair) => {
		const eyes = [pair.left, pair.right];
		const eyeY = (pair.left.y + pair.right.y) / 2;
		const eyeZ = (pair.left.z + pair.right.z) / 2;
		const centerX = (pair.left.x + pair.right.x) / 2;
		const diameter = Math.max(.05, pair.left.r + pair.right.r);
		const hasBrow = existing.some((p) => p.namedBrow || p.type === "BoxGeometry" && p.lum <= 110 && p.size.x >= diameter * .45 && p.size.x <= diameter * 2.2 && p.size.y <= p.size.x * .45 && p.center.y > eyeY + diameter * .25 && p.center.y < eyeY + diameter * 1.5 && Math.abs(Math.abs(p.center.x - centerX) - Math.abs(pair.left.x - centerX)) <= diameter * .8 && p.center.z > eyeZ - diameter * .6);
		if (!hasBrow) {
			eyes.forEach((eye) => {
				const side = eye.x >= centerX ? 1 : -1;
				const brow = new THREE.Mesh(new THREE.BoxGeometry(diameter * DETERMINED_FACE.browLenRatio, diameter * DETERMINED_FACE.browThickRatio, diameter * DETERMINED_FACE.browThickRatio * .7), mat);
				brow.name = "determined-brow";
				brow.userData.determinedFacePart = "brow";
				brow.userData.skipCharacterPolish = true;
				brow.position.set(eye.x, eye.y + diameter * DETERMINED_FACE.browLiftRatio, eye.z + eye.r * .55);
				brow.rotation.z = side * DETERMINED_FACE.browAngle;
				model.add(brow);
				added++;
			});
		}
		const hasMouth = existing.some((p) => {
			if (Math.abs(p.center.x - centerX) > diameter * .75) return false;
			if (p.center.z < eyeZ - diameter * .7) return false;
			if (p.namedMouth || p.type === "TorusGeometry") {
				return p.center.y < eyeY - diameter * .2 && p.center.y > eyeY - diameter * 4.2 && p.size.x <= diameter * 2.6;
			}
			return p.lum <= 110 && p.size.x >= diameter * .18 && p.size.x <= diameter * 1.7 && p.size.y <= diameter * .9 && p.center.y < eyeY - diameter * .35 && p.center.y > eyeY - diameter * 2.1;
		});
		if (!hasMouth) {
			const arcR = diameter * DETERMINED_FACE.mouthArcRatio;
			[-1, 1].forEach((side) => {
				const arc = new THREE.Mesh(new THREE.TorusGeometry(arcR, arcR * .34, 8, 16, Math.PI), mat);
				arc.name = "determined-mouth";
				arc.userData.determinedFacePart = "mouth";
				arc.userData.skipCharacterPolish = true;
				arc.rotation.z = Math.PI;
				arc.position.set(centerX + side * arcR * .95, eyeY - diameter * DETERMINED_FACE.mouthDropRatio, eyeZ + diameter * .3);
				model.add(arc);
				added++;
			});
		}
	});
	if (added) model.userData.determinedFaceParts = added;
	return added;
}
/** キャラクター共通の仕上げ。低ポリのかわいさを保ったまま輪郭と質感を統一する。 */
function enhanceCharacterModel(model, options) {
	if (!model || !model.traverse || model.userData?.characterPolishApplied) return model;
	// 2026/10/08 追加: 仕上げの設定を覚えておく(装備の付け替えでモデルを作り直す rebuildTrainerVisual が、
	// 作り直し後にも同じ輪郭・アクセントを付け直せるように。以前は作り直すと輪郭が全部消えていた)
	model.userData = model.userData || {};
	model.userData.polishOptions = options || {};
	const outlineColor = options?.outlineColor ?? 2497837;
	const meshes = [];
	model.traverse((object) => {
		if (!object || !object.isMesh || !object.geometry || object.userData?.characterOutline) return;
		// 2026/09/28 追加: 描いた絵をそのまま貼ったメッシュ(character-draw.ts)は、絵自体に
		// 縁取りを焼き込み済みで、常にカメラの方を向くよう自前で回転を制御しているため、
		// ここで複製した輪郭メッシュ(向きが追従しない)を重ねると二重輪郭・ズレの原因になる。
		if (object.userData?.skipCharacterPolish) return;
		// 2026/12/14 夜間点検: 桜餅は専用輪郭・ハイライトを持つため共通輪郭を重ねない
		// (顔パーツに余分な暗い縁が付き、距離補正にも追従しなかった)。
		if (model.userData?.isSakuramochi) return;
		const type = object.geometry.type || "";
		if (/Circle|Torus|Plane|Ring/i.test(type)) return;
		meshes.push(object);
		const materials = Array.isArray(object.material) ? object.material : [object.material];
		materials.forEach((material) => {
			if (material && material.isMeshStandardMaterial) {
				material.roughness = Math.min(.88, Math.max(.42, material.roughness ?? .65));
			}
		});
	});
	// 2026/11/11 改善: 輪郭の太さと色を作り直した。
	//  ・以前は「パーツの大きさの3.5%」だったため、小さいパーツ(手・耳・飾り)ほど線が細く消えていた。
	//    キャラ全体の高さを基準に太さをそろえる(小さいパーツは太くなりすぎないよう上限あり)
	//  ・色は全パーツ同じ濃い紫ではなく、パーツ自身の色を暗くして混ぜる(イラストの色つき線画の見え方)
	//    これで「暗い体+暗い線」でも体との境目が出て、積み木のような単色の塊に見えにくくなる
	const modelBounds = new THREE.Box3().setFromObject(model);
	const modelHeight = Math.max(.6, modelBounds.max.y - modelBounds.min.y);
	const thicknessMult = options?.outlineScale ? Math.max(.4, (options.outlineScale - 1) / .035) : 1;
	const inkThickness = modelHeight * .03 * thicknessMult;
	const inkMaterialCache = new Map();
	const getInkMaterial = (mesh) => {
		const own = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
		const ownHex = own && own.color && typeof own.color.getHex === "function" ? own.color.getHex() : -1;
		const cached = inkMaterialCache.get(ownHex);
		if (cached) return cached;
		const ink = new THREE.Color(outlineColor);
		if (ownHex >= 0) ink.lerp(own.color.clone().multiplyScalar(.3), .45);
		const material = new THREE.MeshBasicMaterial({
			color: ink,
			side: THREE.BackSide,
			depthWrite: false,
			toneMapped: false
		});
		inkMaterialCache.set(ownHex, material);
		return material;
	};
	meshes.forEach((mesh) => {
		if (!mesh.parent) return;
		if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
		const partRadius = (mesh.geometry.boundingSphere?.radius ?? .3) * Math.max(Math.abs(mesh.scale.x), Math.abs(mesh.scale.y), Math.abs(mesh.scale.z));
		// 極小パーツ(ハイライト・粒)は輪郭なし。それ以外は太さを一定に保ちつつ、拡大率は 2%〜16% に収める
		if (partRadius < .02) return;
		const inkScale = 1 + Math.min(.16, Math.max(.02, inkThickness / partRadius));
		const outline = new THREE.Mesh(
			// 元メッシュと頂点データを共有する。輪郭専用に複製すると敵の多いフロアで
			// GPUメモリを余分に消費するため、見た目を変えずに負荷を抑える。
			mesh.geometry,
			getInkMaterial(mesh)
		);
		outline.name = `${mesh.name || "character-part"}-ink`;
		outline.userData.characterOutline = true;
		outline.renderOrder = -1;
		outline.position.copy(mesh.position);
		outline.quaternion.copy(mesh.quaternion);
		outline.scale.copy(mesh.scale).multiplyScalar(inkScale);
		mesh.parent.add(outline);
	});
	model.traverse((object) => {
		// 2026/09/28 追加: 描いた絵のメッシュは影の投影パス(=別カメラ)でも自前の向き制御が
		// 働いてしまい、実際の見た目と向きが食い違った影ができるため、影の投影自体をさせない
		// (代わりにattachDrawnAllyArt()で足元の丸影を個別に用意してある)。
		if (object?.isMesh && !object.userData?.skipCharacterPolish) {
			object.castShadow = true;
			object.receiveShadow = true;
		}
	});
	// 足元の実影だけでは、半透明の地面や明るいステージで浮いて見えることがある。
	// 主人公は固有の影を持つため除外し、モンスター/NPCへ柔らかい接地影を補う。
	const box = new THREE.Box3().setFromObject(model);
	const center = box.getCenter(new THREE.Vector3());
	const width = Math.max(.45, box.max.x - box.min.x);
	const depth = Math.max(.35, box.max.z - box.min.z);
	if (!model.userData.shadow) {
		// 共通のぼかし接地影 (足元幅の約1.15倍。硬い円板より浮いて見えない)
		const contactShadow = createGroundShadow({
			color: 1445914,
			opacity: .34,
			radiusX: width * .575,
			radiusZ: Math.max(.2, depth * .42),
			x: center.x,
			y: box.min.y + .012,
			z: center.z
		});
		contactShadow.name = "character-contact-shadow";
		model.add(contactShadow);
		model.userData.contactShadow = contactShadow;
	}
	// 強敵/主人公だけに小さな光輪を添える。ステータスUIと競合しないよう、通常敵には付けない。
	if (options?.accentColor !== undefined) {
		const radius = Math.max(width, depth) * .46;
		const intensity = options.accentIntensity ?? .65;
		const aura = new THREE.Mesh(new THREE.TorusGeometry(radius, Math.max(.018, radius * .035), 6, 28), new THREE.MeshBasicMaterial({
			color: options.accentColor,
			transparent: true,
			opacity: intensity,
			depthWrite: false
		}));
		aura.name = "character-accent-ring";
		aura.userData.isFootAuraRing = true;
		aura.rotation.x = Math.PI / 2;
		aura.position.set(center.x, box.min.y + .025, center.z);
		aura.renderOrder = -1;
		model.add(aura);
		model.userData.characterPresentation = {
			aura,
			intensity,
			phase: Math.random() * Math.PI * 2,
			radius
		};
	}
	// 表情が固定でも、目の光とまばたきがあるだけで「置物感」が大きく減る。
	// 目らしい左右対称の組だけを選び、体の模様などを誤って動かさない。
	const presentation = model.userData.characterPresentation || {};
	const faceParts = [];
	const eyeCandidates = [];
	const pinkEyeCandidates = [];
	model.updateMatrixWorld(true);
	const modelInverse = new THREE.Matrix4().copy(model.matrixWorld).invert();
	model.traverse((object) => {
		if (!object?.isMesh || !object.geometry || object.userData?.characterOutline) return;
		// 桜餅の目には専用ハイライトがあるため、共通の目検出・ハイライト追加をしない
		if (model.userData?.isSakuramochi) return;
		// 2026/12/16 修正(モーション点検loop11): Mint素材の目は専用setBlinkで
		// 黒目+白ハイライトごと潰す。共通検出(faceParts)にも入れると黒目だけが
		// 二重に潰れて白ハイライトだけ残るため、skipCharacterPolish付きと
		// mintEye配下は共通の目検出から外す(余分なハイライト追加もしない)。
		if (object.userData?.skipCharacterPolish) return;
		for (let ancestor = object.parent; ancestor; ancestor = ancestor.parent) {
			if (ancestor.userData?.mintEye) return;
		}
		const type = object.geometry.type || "";
		if (!/Sphere/i.test(type)) return;
		const material = Array.isArray(object.material) ? object.material[0] : object.material;
		const hex = material?.color?.getHex?.();
		const radius = object.geometry.parameters?.radius;
		if (typeof hex !== "number" || typeof radius !== "number" || radius < .025 || radius > .13) return;
		const position = object.getWorldPosition(new THREE.Vector3()).applyMatrix4(modelInverse);
		// ダークモンブランのピンクの目(0xff5c8a)は色を変えず、決意顔の眉・口の
		// 位置決めだけに使う(共通の目検出・ハイライト・まばたきには入れない)。
		if (hex === 0xff5c8a) {
			pinkEyeCandidates.push({
				mesh: object,
				position,
				radius
			});
			return;
		}
		if (hex > 5592405) return;
		eyeCandidates.push({
			mesh: object,
			position,
			radius
		});
	});
	const matchedEyes = new Set();
	const determinedEyePairs = [];
	eyeCandidates.forEach((eye, index) => {
		if (matchedEyes.has(eye.mesh) || Math.abs(eye.position.x) < .005) return;
		const match = eyeCandidates.slice(index + 1).filter((other) => !matchedEyes.has(other.mesh) && eye.position.x * other.position.x < 0 && Math.abs(eye.position.x + other.position.x) <= Math.max(.025, eye.radius * .65) && Math.abs(eye.position.y - other.position.y) <= Math.max(.035, eye.radius * .75) && Math.abs(eye.position.z - other.position.z) <= Math.max(.04, eye.radius * .9) && Math.min(eye.radius, other.radius) / Math.max(eye.radius, other.radius) >= .65).sort((a, b) => Math.abs(eye.position.y - a.position.y) + Math.abs(eye.position.z - a.position.z) - Math.abs(eye.position.y - b.position.y) - Math.abs(eye.position.z - b.position.z))[0];
		if (!match) return;
		determinedEyePairs.push({
			left: {
				x: Math.min(eye.position.x, match.position.x),
				y: eye.position.x < match.position.x ? eye.position.y : match.position.y,
				z: eye.position.x < match.position.x ? eye.position.z : match.position.z,
				r: eye.position.x < match.position.x ? eye.radius : match.radius
			},
			right: {
				x: Math.max(eye.position.x, match.position.x),
				y: eye.position.x < match.position.x ? match.position.y : eye.position.y,
				z: eye.position.x < match.position.x ? match.position.z : eye.position.z,
				r: eye.position.x < match.position.x ? match.radius : eye.radius
			}
		});
		[eye, match].forEach((candidate) => {
			matchedEyes.add(candidate.mesh);
			faceParts.push({
				mesh: candidate.mesh,
				baseY: candidate.mesh.scale.y
			});
			if (candidate.mesh.userData.characterEyeHighlight) return;
			const highlight = new THREE.Mesh(new THREE.SphereGeometry(candidate.radius * .22, 6, 6), new THREE.MeshBasicMaterial({
				color: 0xffffff,
				toneMapped: false
			}));
			highlight.name = "character-eye-highlight";
			highlight.userData.characterEyeHighlight = true;
			highlight.position.set(-candidate.radius * .25, candidate.radius * .3, candidate.radius * .84);
			candidate.mesh.add(highlight);
		});
	});
	// ピンクの目ペア(ダークモンブラン): 左右対称の組だけ決意顔の対象に加える。
	if (pinkEyeCandidates.length >= 2 && !determinedEyePairs.length) {
		// ドレスの真珠など同じピンクの飾りも混ざるため、一番大きい左右対称ペアを目とする。
		const sorted = [...pinkEyeCandidates].sort((a, b) => b.radius - a.radius);
		const usedPink = new Set();
		sorted.forEach((eye) => {
			// 目は1組だけ。飾りのピンク玉へ眉を付けない。
			if (determinedEyePairs.length) return;
			if (usedPink.has(eye.mesh) || Math.abs(eye.position.x) < .005) return;
			const match = sorted.find((other) => other !== eye && !usedPink.has(other.mesh) && eye.position.x * other.position.x < 0 && Math.abs(eye.position.x + other.position.x) <= Math.max(.025, eye.radius * .65) && Math.abs(eye.position.y - other.position.y) <= Math.max(.035, eye.radius * .75) && Math.abs(eye.position.z - other.position.z) <= Math.max(.04, eye.radius * .9) && Math.min(eye.radius, other.radius) / Math.max(eye.radius, other.radius) >= .65);
			if (!match) return;
			usedPink.add(eye.mesh);
			usedPink.add(match.mesh);
			const toEye = (e) => ({
				x: e.position.x,
				y: e.position.y,
				z: e.position.z,
				r: e.radius
			});
			const left = eye.position.x < match.position.x ? toEye(eye) : toEye(match);
			const right = eye.position.x < match.position.x ? toEye(match) : toEye(eye);
			determinedEyePairs.push({
				left,
				right
			});
		});
	}
	// 円板の目: 見つかったら大きさ調整をして、まばたき・表情の対象に加える。
	// 主人公(userData.openEyes を持つ)は専用の目パーツ切り替えがあるので対象外。
	if (!model.userData?.openEyes && !model.userData?.faceTuned) {
		const discEyes = findDiscEyeSets(model, modelInverse);
		if (discEyes.length) {
			tuneDiscEyes(model, discEyes);
			discEyes.forEach((eye) => eye.parts.forEach((part) => faceParts.push({
				mesh: part.mesh,
				baseY: part.mesh.scale.y
			})));
			model.userData.faceTuned = true;
			// 調整後の目の中心で決意顔の眉・口を置く(白目の半径基準)
			for (let i = 0; i + 1 < discEyes.length; i += 2) {
				const a = discEyes[i], b = discEyes[i + 1];
				if (a.center.x * b.center.x >= 0) continue;
				const toEye = (eye) => ({
					x: eye.center.x * FACE_EYE_SPREAD,
					y: eye.center.y - eye.r * FACE_EYE_LOWER,
					z: eye.center.z,
					r: eye.r * FACE_EYE_SCALE * .72
				});
				const left = a.center.x < b.center.x ? toEye(a) : toEye(b);
				const right = a.center.x < b.center.x ? toEye(b) : toEye(a);
				determinedEyePairs.push({
					left,
					right
				});
			}
		}
	}
	// 素材の目(Mint/食品GLB): 目グループの位置から決意顔の眉・口を置く。
	// ゆで卵のように顔が2つある素材は、横位置の近い順にペアにする。
	const assetEyes = model.userData?.mintEyes || model.userData?.foodGlbEyes;
	if (Array.isArray(assetEyes) && assetEyes.length >= 2 && !determinedEyePairs.length) {
		const eyes = assetEyes.map((group) => {
			const position = group.getWorldPosition(new THREE.Vector3()).applyMatrix4(modelInverse);
			let r = .07;
			group.traverse((o) => {
				const radius = o?.geometry?.parameters?.radius;
				if (o?.isMesh && typeof radius === "number") r = Math.max(r === .07 ? 0 : r, radius);
			});
			return {
				x: position.x,
				y: position.y,
				z: position.z,
				r: r || .07
			};
		}).sort((a, b) => a.x - b.x);
		for (let i = 0; i + 1 < eyes.length; i += 2) {
			const left = eyes[i], right = eyes[i + 1];
			if (left && right && Math.abs(left.y - right.y) <= .12) {
				determinedEyePairs.push({
					left,
					right
				});
			}
		}
	}
	addDeterminedFaceParts(model, determinedEyePairs, modelInverse);
	const initialBaseScale = typeof model.userData?.baseScale === "number" && Number.isFinite(model.userData.baseScale) ? new THREE.Vector3(model.userData.baseScale, model.userData.baseScale, model.userData.baseScale) : model.scale.clone();
	model.userData.characterPresentation = {
		...presentation,
		phase: presentation.phase ?? model.id % 97 * .17,
		baseRotationZ: model.rotation.z,
		baseScale: initialBaseScale,
		faceParts,
		nextBlinkAt: performance.now() + 1800 + model.id % 1600,
		blinkUntil: 0,
		emotion: "normal",
		emotionUntil: 0
	};
	model.userData.characterPolishApplied = true;
	if (options) model.userData.polishOptions = options;
	return model;
}
/** 表情・呼吸・足元アクセントを更新し、静止画のような硬さを和らげる。 */
function updateCharacterPresentation(model, elapsedMs) {
	// 戦闘中は素材クリップも仮想時計(battleNow)で進める。実時間だと通常速度で
	// クリップが先に終わり、倍速では遅れて体のモーションとずれる(龍は同期済みだった)。
	const inBattlePresentation = typeof window !== "undefined" && !!window.battleState && typeof window.battleNow === "function";
	const mixerMs = inBattlePresentation ? window.battleNow() : elapsedMs;
	// 2026/11/12 追加: 主人公の3Dモデル(models-blocky-hero.ts)の動き(AnimationMixer)を進める
	if (model?.userData?.blockyMixer && typeof window.updateBlockyHeroMixer === "function") window.updateBlockyHeroMixer(model, mixerMs);
	// 2026/12/13追加: 裏ボスおこげ龍の骨アニメーション(models-dragon-glb.ts)
	if (model?.userData?.dragonMixer && typeof window.updateDragonMixer === "function") window.updateDragonMixer(model, elapsedMs);
	// 戦闘中に読み込みが終わった龍は、戦闘後にフィールド側だけ差し替える
	if (typeof window.flushDragonPendingModels === "function") window.flushDragonPendingModels();
	// 2026/12/13 追加: Food_Monsters素材(models-food-monsters.ts)の動き(AnimationMixer)を進める
	if (model?.userData?.foodMixer && typeof window.updateFoodMonsterMixer === "function") window.updateFoodMonsterMixer(model, mixerMs);
	// 2026/12/13 追加: 裏ボス ロックゴーレム(models-stone-golem.ts)の動きを進める
	if (model?.userData?.golemMixer && typeof window.updateStoneGolemMixer === "function") window.updateStoneGolemMixer(model, mixerMs);
	// 2026/12/16 追加: 海の生物ボス 海苔塩ポセイドン(models-drowned-behemoth.ts)の動きを進める
	// 代替モデル(手組み)でも必殺技の重ね動きを出すため、ミキサーの有無ではなく目印で呼ぶ
	if ((model?.userData?.behemothMixer || model?.userData?.isBehemothFallback) && typeof window.updateBehemothMixer === "function") window.updateBehemothMixer(model, mixerMs);
	// 輪郭線の距離補正 (桜餅など updateOutlineForDistance を持つモデルだけ)
	const distanceUpdater = model?.userData?.updatePresentationForDistance || model?.userData?.updateOutlineForDistance;
	if (distanceUpdater && typeof window !== "undefined" && window.battleCamera) {
		try {
			distanceUpdater(window.battleCamera.position.distanceTo(model.position));
		} catch (e) {}
	}
	const presentation = model?.userData?.characterPresentation;
	if (!presentation) return;
	// loop55: 素材クリップは仮想時計なのに、呼吸・上下ゆれ・オーラの位相だけ
	// 実時間で進んでいた。ヒットストップ・縦持ち保留でも揺れ続け、倍速でも
	// 待機モーション(battleNow基準)と位相がずれていた。戦闘中は仮想時計の
	// 差分だけ位相を進める(戦闘に入った瞬間の位相は従来どおり実時間から。
	// まばたき・感情の期限は実時間で付けられているため従来どおり)。
	let phaseMs = elapsedMs;
	if (inBattlePresentation) {
		if (typeof presentation._battlePhaseMs !== "number" || typeof presentation._battlePhaseLastMs !== "number") {
			presentation._battlePhaseMs = elapsedMs;
		} else {
			presentation._battlePhaseMs += Math.min(50, Math.max(0, mixerMs - presentation._battlePhaseLastMs));
		}
		presentation._battlePhaseLastMs = mixerMs;
		phaseMs = presentation._battlePhaseMs;
	} else {
		presentation._battlePhaseMs = undefined;
		presentation._battlePhaseLastMs = undefined;
	}
	const t = phaseMs * .001 + presentation.phase;
	if (presentation.aura) {
		presentation.aura.rotation.z = t * .65;
		presentation.aura.material.opacity = presentation.intensity * (.78 + Math.sin(t * 2.2) * .16);
	}
	// 攻撃・被弾・防御・入場モーション中はそちらを優先して邪魔をしない。
	const busy = model.userData.fainted || model.userData.faintAnim || model.userData.chargeTremble || (model.userData.dashExhaustionUntil || 0) > elapsedMs || model.userData.atkAnim || model.userData.hitAnim || model.userData.defendAnim || model.userData.defeatAnim || model.userData.enterAnim || model.userData.coopAnim || model.userData.victoryAnim || model.userData.counterAnim || model.userData.coverAnim || model.userData.settleAnim || model.userData.mimicAnim || model.userData.chargeStartAnim || model.userData.sakuramochiBuffMotionActive || (model.userData.overlayMotionCount || 0) > 0;
	// 2026/12/14 夜間点検: 戦闘でも接地影を地面に残す(跳ね・勝利・ひんしで影が浮いていた)
	if (model.userData.isSakuramochi && typeof model.userData.setGroundShadowLift === "function" && model.userData.battleIdleLife) {
		const bs = typeof model.userData.baseScale === "number" && model.userData.baseScale > 0 ? model.userData.baseScale : 1;
		model.userData.setGroundShadowLift(Math.max(0, model.position.y) / bs);
	}
	if (!busy) {
		// 2026/11/11 改善: 戦闘中のモデル(userData.battleIdleLife)は、待機の呼吸が0.8%と小さすぎて
		// ほぼ静止画に見えていた。伸び縮み(スカッシュ&ストレッチ)と上下のゆれを大きくして「生きてる」感を出す。
		//  敵は大きめ(軽くはずむ)、味方は控えめ(落ち着いて立つ)。体積が保たれるよう縦に伸びたら横は縮める。
		const lively = model.userData.battleIdleLife;
		// 2026/12/14 夜間点検: 桜餅の待機は専用ポーズ(潰れ・傾き)が決めるため、
		// 共通の呼吸で scale / rotation.z / 上下ゆれを上書きしない。
		const sakuraDedicatedIdle = !!model.userData.isSakuramochi;
		const breathAmp = lively === "enemy" ? .03 : lively ? .018 : .008;
		const breath = Math.sin(t * (lively === "enemy" ? 2.3 : 1.8)) * breathAmp;
		if (lively && !sakuraDedicatedIdle) {
			const bobAmp = lively === "enemy" ? .03 : .012;
			const bob = (Math.sin(t * (lively === "enemy" ? 2.3 : 1.8) - .6) * .5 + .5) * bobAmp;
			model.position.y += bob - (presentation.lastBob || 0);
			presentation.lastBob = bob;
		}
		// 戦闘待機の傾き・伸縮は待機側が決める。共通表示で上書きすると消える
		if (!sakuraDedicatedIdle && !lively) model.rotation.z = presentation.baseRotationZ + Math.sin(t * 1.15) * .006;
		// 2026/10/30 改善: フィールド・島・戦闘の各モデルで保持している基準倍率(baseScale)を
		// 待機・呼吸演出の基準にも確実に同期する。モデル生成直後(1倍)のまま呼吸アニメが
		// 1倍へ戻してしまう問題を防ぐ。
		const explicitBaseScale = model.userData.baseScale;
		if (typeof explicitBaseScale === "number" && Number.isFinite(explicitBaseScale) && explicitBaseScale > 0) {
			if (!presentation.baseScale || presentation.baseScale.x !== explicitBaseScale || presentation.baseScale.y !== explicitBaseScale || presentation.baseScale.z !== explicitBaseScale) {
				presentation.baseScale = presentation.baseScale || new THREE.Vector3();
				presentation.baseScale.set(explicitBaseScale, explicitBaseScale, explicitBaseScale);
			}
		}
		if (presentation.baseScale && !sakuraDedicatedIdle && !lively) {
			model.scale.copy(presentation.baseScale);
			if (model.userData.highlighted && typeof model.userData.highlightFactor === "number") {
				model.scale.multiplyScalar(model.userData.highlightFactor);
			}
			model.scale.y *= 1 + breath;
			model.scale.x *= 1 - breath * (lively ? .6 : .35);
			if (lively) model.scale.z *= 1 - breath * .6;
		}
		// 2026/11/11 追加: 「いま行動を選んでいる味方」は、カメラの方へ体を向けて顔を見せる(battle-camera.ts の setAllyCommandTurn)。
		// 行動が始まると resetAllAllyPoses が向きを元(敵の方向)に戻すので、ここは待機中の向き変更だけを担当する。
		if (typeof model.userData.faceCameraYaw === "number" && !lively) {
			let diff = model.userData.faceCameraYaw - model.rotation.y;
			diff = Math.atan2(Math.sin(diff), Math.cos(diff));
			// 毎フレーム固定割合だと高リフレッシュレートで速く向き終わる。経過時間で寄せる(60fpsで従来の0.16倍)。
			const prevMs = typeof presentation.faceYawPrevMs === "number" ? presentation.faceYawPrevMs : 0;
			presentation.faceYawPrevMs = elapsedMs;
			const dtSec = prevMs > 0 && elapsedMs > prevMs ? Math.min(.05, (elapsedMs - prevMs) / 1e3) : 1 / 60;
			model.rotation.y += diff * (1 - Math.exp(-10.5 * dtSec));
		}
	} else if (model.userData.battleIdleLife) {
		// 動作中は上下ゆれを一旦ゼロ扱いにする(動作側が position.y を直接決めるため、差分がずれて残らないように)
		presentation.lastBob = 0;
	}
	const now = elapsedMs;
	if (now >= presentation.nextBlinkAt && presentation.blinkUntil <= now) {
		presentation.blinkUntil = now + 120;
		// まばたき開始時に次のまばたき予定を未来へ進め、目が閉じっぱなしになるのを防ぐ
		presentation.nextBlinkAt = now + 2800 + model.id * 37 % 2400;
	}
	const blinking = presentation.blinkUntil > now;
	if (presentation.blinkUntil > 0 && presentation.blinkUntil <= now) {
		presentation.blinkUntil = 0;
	}
	// 2026/11/11 追加: これまで emotion('hurt'等)は保存されるだけで顔に反映されていなかった。
	//   hurt  … 目をぎゅっと細める(ダメージを受けた顔)
	//   happy … にっこり目(勝利・回復)。円板の目は半分閉じて笑った目に見せる
	const emotion = presentation.emotionUntil > now ? presentation.emotion : "normal";
	// 2026/12/13 追加: 桜餅は表情差分(通常・喜・怒・悲・驚・照れ・困り笑い)を持つので、
	// 汎用の目潰し・開閉切り替えで上書きしない。感情は表情へ写し、
	// 専用モーションが表情を出している間(sakuramochiExpressionActive)と、
	// 場面側が setExpressionFor で保持している間は触らない。
	if (model.userData.isSakuramochi && typeof model.userData.setExpression === "function") {
		const expressionHeld = (model.userData.sakuramochiExpressionHoldUntil || 0) > now;
		if (expressionHeld && !busy && !model.userData.sakuramochiClosedEyesActive && typeof model.userData.setBlink === "function") {
			model.userData.setBlink(blinking);
		}
		// アイテム使用・支援反応・総攻撃・入場中もまばたきだけは進める(閉じ目固定防止)
		if (busy && !model.userData.sakuramochiExpressionActive && !model.userData.sakuramochiClosedEyesActive && typeof model.userData.setBlink === "function") {
			model.userData.setBlink(blinking);
		}
		if (!busy && !model.userData.sakuramochiExpressionActive && !expressionHeld) {
			const mapped = emotion === "happy" ? "joy" : "normal";
			if (model.userData.expression !== mapped) model.userData.setExpression(mapped);
			if (typeof model.userData.setBlink === "function") {
				model.userData.setBlink(blinking && mapped === "normal");
			}
		}
	} else {
		const eyeSquash = blinking ? .16 : emotion === "hurt" ? .35 : emotion === "happy" ? .5 : 1;
		presentation.faceParts?.forEach((part) => {
			if (part.mesh) part.mesh.scale.y = part.baseY * eyeSquash;
		});
		// 2026/12/16 修正(モーション点検loop11): Mint素材は共通検出から外した
		// 代わりに専用setBlinkへ同じ潰れ率を渡し、黒目と白ハイライトを一緒に潰す。
		// (桜餅は上の専用分岐で処理済みなのでここへ来ない)
		if (model.userData.isMintMonster && typeof model.userData.setBlink === "function") {
			model.userData.setBlink(eyeSquash);
		}
		// 主人公・タケオ: 専用の「開いた目/にっこり目」の切り替え(blinking や happy でにっこり目、hurt は開いた目を細める)
		if (model.userData.openEyes && model.userData.blinkEyes) {
			const smile = blinking || emotion === "happy";
			model.userData.openEyes.visible = !smile;
			model.userData.blinkEyes.visible = smile;
			model.userData.openEyes.scale.y = emotion === "hurt" ? .4 : 1;
		}
	}
	const chestAnim = model.userData.chestOpenAnim;
	if (chestAnim) {
		const p = Math.min(1, Math.max(0, (elapsedMs - chestAnim.start) / chestAnim.duration));
		const eased = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
		const ss = (a, b, x) => {
			const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
			return t * t * (3 - 2 * t);
		};
		const arm = model.userData.armR;
		let angleDelta = chestAnim.targetY - chestAnim.baseY;
		while (angleDelta > Math.PI) angleDelta -= Math.PI * 2;
		while (angleDelta < -Math.PI) angleDelta += Math.PI * 2;
		if (chestAnim.joy) {
			// 2026/12/06 追加: 金の宝箱の喜びモーション。すばやくカメラを向き、
			// ためてから1回大きくジャンプする。頂点で両腕を上げ、着地で収まる
			// (playChestOpenAnimation が joy を立てたときだけ)。
			model.rotation.y = chestAnim.baseY + angleDelta * ss(0, .34, p) * (1 - ss(.8, 1, p));
			const crouch = ss(.3, .42, p) * (1 - ss(.42, .52, p));
			const jumpU = Math.min(1, Math.max(0, (p - .42) / .34));
			const jumpAir = p > .42 && p < .76 ? 4 * jumpU * (1 - jumpU) : 0;
			const settle = p >= .76 ? Math.max(0, .05 * Math.sin((p - .76) * Math.PI * 6) * (1 - (p - .76) / .24)) : 0;
			model.position.y = (chestAnim.basePosY || 0) + .62 * jumpAir - .07 * crouch + settle;
			const armRaise = ss(.34, .59, p) * (1 - ss(.78, .96, p)) - .22 * crouch;
			if (arm) {
				arm.rotation.x = chestAnim.baseArmX - armRaise * 1.55;
				arm.rotation.z = chestAnim.baseArmZ + armRaise * .28;
			}
			const armL = model.userData.armL;
			if (armL) {
				armL.rotation.x = chestAnim.baseArmLX - armRaise * 1.55;
				armL.rotation.z = chestAnim.baseArmLZ - armRaise * .28;
			}
			const legL = model.userData.legL;
			const legR = model.userData.legR;
			if (legL) legL.rotation.x = (chestAnim.baseLegLX || 0) + jumpAir * .5 - crouch * .15;
			if (legR) legR.rotation.x = (chestAnim.baseLegRX || 0) - jumpAir * .35 - crouch * .15;
			const head = model.userData.headGroup;
			if (head) head.rotation.x = (chestAnim.baseHeadX || 0) - jumpAir * .16 + crouch * .08;
		} else {
			if (arm) {
				arm.rotation.x = chestAnim.baseArmX - Math.sin(Math.min(1, p * 1.35) * Math.PI) * .72;
				arm.rotation.z = chestAnim.baseArmZ + Math.sin(p * Math.PI) * -.08;
			}
			model.rotation.y = chestAnim.baseY + angleDelta * eased * (1 - ss(.8, 1, p));
		}
		if (chestAnim.rewardMesh) {
			// 2026/12/16 修正(モーション点検loop11): フレーム固定加算(+0.09/frame)は
			// リフレッシュレートで回転速度が変わっていた。開始角を控え、開始からの
			// 経過時間で絶対角を決める(0.09*60=5.4rad/秒で従来の60fps相当を維持)。
			if (typeof chestAnim.rewardBaseY !== "number") chestAnim.rewardBaseY = chestAnim.rewardMesh.rotation.y;
			chestAnim.rewardMesh.rotation.y = chestAnim.rewardBaseY + Math.max(0, (elapsedMs - chestAnim.start) / 1e3) * 5.4;
		}
		if (p >= 1) {
			if (arm) {
				arm.rotation.x = chestAnim.baseArmX;
				arm.rotation.z = chestAnim.baseArmZ;
			}
			if (chestAnim.joy) {
				const armL = model.userData.armL;
				if (armL) {
					armL.rotation.x = chestAnim.baseArmLX;
					armL.rotation.z = chestAnim.baseArmLZ;
				}
				const legL = model.userData.legL;
				const legR = model.userData.legR;
				if (legL) legL.rotation.x = chestAnim.baseLegLX || 0;
				if (legR) legR.rotation.x = chestAnim.baseLegRX || 0;
				const head = model.userData.headGroup;
				if (head) head.rotation.x = chestAnim.baseHeadX || 0;
				model.position.y = chestAnim.basePosY || 0;
				model.userData.blockyMixerPaused = chestAnim.prevBlockyMixerPaused;
			}
			model.rotation.y = chestAnim.baseY;
			if (chestAnim.rewardMesh) {
				if (chestAnim.rewardMesh.parent) chestAnim.rewardMesh.parent.remove(chestAnim.rewardMesh);
				if (typeof chestAnim.rewardMesh.geometry?.dispose === "function") chestAnim.rewardMesh.geometry.dispose();
				if (typeof chestAnim.rewardMesh.material?.dispose === "function") chestAnim.rewardMesh.material.dispose();
			}
			delete model.userData.chestOpenAnim;
		}
	}
}
/** 戦闘演出から短い感情状態を渡すための共通入口。 */
function setCharacterEmotion(model, emotion, durationMs = 500) {
	const presentation = model?.userData?.characterPresentation;
	if (!presentation) return;
	presentation.emotion = emotion;
	presentation.emotionUntil = performance.now() + durationMs;
}
window.setCharacterEmotion = setCharacterEmotion;
/** 属性のエフェクト色を、キャラクターの控えめな足元アクセントにも流用する。 */
function getCharacterAccentColor(element, fallback) {
	const palette = typeof window !== "undefined" ? window.ELEMENT_EFFECT_COLORS : null;
	const color = element && palette ? palette[element] : undefined;
	return typeof color === "number" ? color : fallback;
}
