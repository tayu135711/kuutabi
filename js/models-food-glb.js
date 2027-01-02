const FOOD_GLB_DEFS = {
	kagamiMochi: {
		url: "images/models/food-glb/kagami-mochi.glb",
		height: 1.6,
		maxWidth: 1.7,
		rotY: Math.PI / 2
	},
	takoyaki: {
		url: "images/models/food-glb/takoyaki.glb",
		height: 1.15,
		maxWidth: 1.7,
		rotY: Math.PI
	},
	ebiNigiri: {
		url: "images/models/food-glb/ebi-nigiri.glb",
		height: .95,
		maxWidth: 1.6,
		rotY: Math.PI / 2
	},
	sushiNigiri: {
		url: "images/models/food-glb/sushi-nigiri.glb",
		height: .95,
		maxWidth: 1.5,
		srgb: true
	},
	bread: {
		url: "images/models/food-glb/bread.glb",
		height: 1.25,
		maxWidth: 1.3,
		srgb: true
	},
	sushiEgg: {
		url: "images/models/food-glb/sushi-egg.glb",
		height: 1,
		maxWidth: 1.4,
		rotY: Math.PI / 2
	},
	// 2026/12/19 追加: Sketchfab CC BY 4.0 素材6点(詳細は LICENSES.md)。
	// たい焼き(約26.9MB)・どら焼き(約4.2MB)等はテクスチャを512pxへ縮小して軽量化済み(modified)。
	// 全6点ともアニメーション無しのため、ボス枠ではなく通常キャラ/見た目置き換えに配置。
	watermelin: {
		url: "images/models/food-glb/watermelin.glb",
		height: 1.6,
		maxWidth: 1.3,
		rotX: Math.PI / 2
	},
	matchaIce: {
		url: "images/models/food-glb/matcha-ice.glb",
		height: 1.35,
		maxWidth: 1.2
	},
	taiyaki: {
		url: "images/models/food-glb/taiyaki.glb",
		height: 1.05,
		maxWidth: 1.8
	},
	dango: {
		url: "images/models/food-glb/dango.glb",
		height: .95,
		maxWidth: 1.9
	},
	dorayaki: {
		url: "images/models/food-glb/dorayaki.glb",
		height: 1,
		maxWidth: 1.7
	},
	castella: {
		url: "images/models/food-glb/castella.glb",
		height: .95,
		maxWidth: 1.8
	},
	// 2026/12/19 追加: とうもろこし(顔付け)とニワトリ番長の見た目置き換え。
	// とうもろこし約23MB→約0.54MB、ニワトリ約0.26MBへ軽量化済み(modified)。
	corn: {
		url: "images/models/food-glb/corn.glb",
		height: 1.45,
		maxWidth: 1,
		rotZ: Math.PI / 2
	},
	chickenEgg: {
		url: "images/models/food-glb/chicken-egg.glb",
		height: 1.15,
		maxWidth: 1.5
	},
	// 2026/12/24 ユーザー決定: ココナッツ大将軍はヤシの木原型。
	// Polyfork "Palm Tree"(CC BY 4.0)。大きな実3個と目は承認姿に合わせて追加(modified)。
	coconutPalm: {
		url: "images/models/boss-library/palm-tree.glb",
		height: 2.6,
		maxWidth: 2.2
	}
};
/** 置き換え表: キャラ名 → 素材キー。進化形も同じ素材の姿のまま使う(2026/12/21) */
const FOOD_GLB_BY_NAME = {
	"かがみもちさま": { build: "kagamiMochi" },
	"たこやき一舟ボンバー": {
		build: "takoyaki",
		evolvedBuild: "takoyaki"
	},
	"えびにぎり坊や": { build: "ebiNigiri" },
	"さけにぎり坊や": { build: "sushiNigiri" },
	"カビパン海賊": { build: "bread" },
	"たまごにぎり坊や": { build: "sushiEgg" },
	// 2026/12/19 追加: 新規4種+既存2種の見た目置き換え(進化形も素材のまま)
	"しゃりしゃりスイカバー": { build: "watermelin" },
	"抹茶アイス侍": { build: "matchaIce" },
	"どら焼き職人": { build: "dorayaki" },
	"ふわふわカステラ": { build: "castella" },
	"たい焼き忍者": {
		build: "taiyaki",
		evolvedBuild: "taiyaki"
	},
	"はなみ団子三兄弟": {
		build: "dango",
		evolvedBuild: "dango"
	},
	// 2026/12/19 追加: とうもろこし新規+ニワトリ番長の見た目置き換え(進化形も素材のまま)
	"ぷちぷちとうもろこし": { build: "corn" },
	"ニワトリ番長": {
		build: "chickenEgg",
		evolvedBuild: "chickenEgg"
	},
	// 2026/12/24: ステージ3ボス。進化形も素材の姿のまま(オーラ輪・記号は足さない)
	"ココナッツ大将軍": {
		build: "coconutPalm",
		evolvedBuild: "coconutPalm"
	}
};
const foodGlbAssets = {};
function loadFoodGlbAsset(key) {
	const def = FOOD_GLB_DEFS[key];
	if (!def) return Promise.resolve(false);
	let slot = foodGlbAssets[key];
	if (!slot) slot = foodGlbAssets[key] = {
		scene: null,
		loading: false,
		failed: false,
		promise: null
	};
	if (slot.scene) return Promise.resolve(true);
	if (slot.promise) return slot.promise;
	if (slot.failed) return Promise.resolve(false);
	if (typeof THREE === "undefined" || typeof THREE.GLTFLoader !== "function") {
		slot.failed = true;
		return Promise.resolve(false);
	}
	slot.loading = true;
	slot.promise = new Promise((resolve) => {
		try {
			const loader = new THREE.GLTFLoader();
			loader.load(def.url, (gltf) => {
				// 2026/12/18 修正(GLB読み込み失敗点検): scene の無い壊れた成功応答は
				// 成功扱いにせず、手組み姿のまま続ける。読み込み後の処理に失敗しても、
				// 未処理の例外で固まらず手組み姿で続ける。
				try {
					if (!gltf || !gltf.scene) {
						slot.failed = true;
						slot.loading = false;
						resolve(false);
						return;
					}
					slot.scene = gltf.scene;
					slot.loading = false;
					resolve(true);
				} catch (_e) {
					slot.scene = null;
					slot.failed = true;
					slot.loading = false;
					resolve(false);
				}
			}, undefined, () => {
				slot.failed = true;
				slot.loading = false;
				resolve(false);
			});
		} catch (_e) {
			slot.failed = true;
			slot.loading = false;
			resolve(false);
		}
	});
	return slot.promise;
}
function isFoodGlbAssetReady(key) {
	const slot = foodGlbAssets[key];
	return !!(slot && slot.scene);
}
function makeFoodGlbEye(r) {
	const eye = new THREE.Group();
	const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), new THREE.MeshBasicMaterial({ color: 2365984 }));
	ball.scale.set(.82, 1.15, .45);
	ball.userData.skipCharacterPolish = true;
	eye.add(ball);
	const hi = new THREE.Mesh(new THREE.SphereGeometry(r * .34, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
	hi.position.set(r * .3, r * .42, r * .42);
	hi.userData.skipCharacterPolish = true;
	eye.add(hi);
	eye.userData.foodGlbEye = true;
	return eye;
}
function makeFoodGlbMouth(r, color) {
	const mouth = new THREE.Mesh(new THREE.TorusGeometry(r, r * .22, 10, 24, Math.PI), new THREE.MeshBasicMaterial({ color }));
	mouth.rotation.z = Math.PI;
	mouth.userData.skipCharacterPolish = true;
	return mouth;
}
function makeFoodGlbCheek(r) {
	const cheek = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({
		color: 0xff9db4,
		transparent: true,
		opacity: .85
	}));
	cheek.scale.set(1.25, .7, .3);
	cheek.userData.skipCharacterPolish = true;
	return cheek;
}
let coconutSocketTexture = null;
let coconutGlowTexture = null;
function makeCoconutSocketTexture() {
	if (coconutSocketTexture) return coconutSocketTexture;
	const cv = document.createElement("canvas");
	cv.width = 320;
	cv.height = 192;
	const ctx = cv.getContext("2d");
	if (ctx) {
		ctx.translate(160, 96);
		ctx.scale(1, .58);
		let gr = ctx.createRadialGradient(0, -14, 8, 0, 0, 152);
		gr.addColorStop(0, "rgba(96,50,20,0.92)");
		gr.addColorStop(.45, "rgba(120,68,32,0.78)");
		gr.addColorStop(.72, "rgba(132,78,38,0.45)");
		gr.addColorStop(.92, "rgba(140,86,42,0.18)");
		gr.addColorStop(1, "rgba(140,86,42,0)");
		ctx.fillStyle = gr;
		ctx.beginPath();
		ctx.arc(0, 0, 152, 0, Math.PI * 2);
		ctx.fill();
		gr = ctx.createRadialGradient(0, -58, 4, 0, -30, 120);
		gr.addColorStop(0, "rgba(68,34,13,0.82)");
		gr.addColorStop(.6, "rgba(76,40,17,0.42)");
		gr.addColorStop(1, "rgba(76,40,17,0)");
		ctx.fillStyle = gr;
		ctx.beginPath();
		ctx.arc(0, -26, 118, 0, Math.PI * 2);
		ctx.fill();
		ctx.strokeStyle = "rgba(240,176,102,0.45)";
		ctx.lineWidth = 8;
		ctx.lineCap = "round";
		ctx.beginPath();
		ctx.arc(0, -6, 128, Math.PI * .18, Math.PI * .82);
		ctx.stroke();
		ctx.strokeStyle = "rgba(255,214,150,0.5)";
		ctx.lineWidth = 5;
		ctx.beginPath();
		ctx.arc(0, -2, 134, Math.PI * .24, Math.PI * .76);
		ctx.stroke();
	}
	coconutSocketTexture = new THREE.CanvasTexture(cv);
	return coconutSocketTexture;
}
function makeCoconutGlowTexture() {
	if (coconutGlowTexture) return coconutGlowTexture;
	const cv = document.createElement("canvas");
	cv.width = 256;
	cv.height = 128;
	const ctx = cv.getContext("2d");
	if (ctx) {
		ctx.translate(128, 64);
		ctx.scale(1, .5);
		const gr = ctx.createRadialGradient(0, 0, 4, 0, 0, 124);
		gr.addColorStop(0, "rgba(198,0,18,0.62)");
		gr.addColorStop(.55, "rgba(178,0,16,0.26)");
		gr.addColorStop(1, "rgba(178,0,16,0)");
		ctx.fillStyle = gr;
		ctx.beginPath();
		ctx.arc(0, 0, 124, 0, Math.PI * 2);
		ctx.fill();
	}
	coconutGlowTexture = new THREE.CanvasTexture(cv);
	return coconutGlowTexture;
}
function coconutEllipsoid(rx, ry, rz, color, basic = false) {
	const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), basic ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshStandardMaterial({
		color,
		flatShading: true,
		roughness: .85
	}));
	m.scale.set(rx, ry, rz);
	m.userData.skipCharacterPolish = true;
	return m;
}
function coconutAlmond(length, thickness, color) {
	const shape = new THREE.Shape();
	shape.moveTo(-length / 2, 0);
	shape.quadraticCurveTo(-length * .12, thickness / 2, length / 2, 0);
	shape.quadraticCurveTo(length * .12, -thickness / 2, -length / 2, 0);
	const m = new THREE.Mesh(new THREE.ShapeGeometry(shape, 24), new THREE.MeshBasicMaterial({
		color,
		transparent: true,
		side: THREE.DoubleSide,
		depthWrite: false
	}));
	m.userData.skipCharacterPolish = true;
	return m;
}
/**
* 承認済みココナッツの実。第1形態は黒丸の目だけ、第2形態は茶色い
* くぼみの中に濃い赤の斜め睨み目だけを置く。口・眉・頬・手は付けない。
* 斑点と小さな芽は実そのものの特徴としてプレビューどおり残す。
*/
function makeCoconutNutModel(radius, color, phase2 = false) {
	const g = new THREE.Group();
	const body = coconutEllipsoid(radius, radius * .9, radius * .92, color);
	body.castShadow = true;
	body.receiveShadow = true;
	g.add(body);
	[
		[-.2, .62],
		[.02, .7],
		[.22, .6]
	].forEach(([dx, dy]) => {
		const zz = radius * .92 * Math.sqrt(Math.max(.05, 1 - dx * dx - dy / .9 * (dy / .9)));
		const spot = coconutEllipsoid(radius * .075, radius * .075, radius * .04, 7027996);
		spot.position.set(dx * radius, dy * radius, zz);
		g.add(spot);
	});
	[-1, 1].forEach((side) => {
		const leaf = coconutEllipsoid(radius * .34, radius * .13, radius * .06, 3519832);
		leaf.position.set(side * radius * .3, radius * 1.02, 0);
		leaf.rotation.z = side * .55;
		g.add(leaf);
	});
	const eyes = [];
	const ey = radius * .02;
	[-1, 1].forEach((side) => {
		const ex = side * radius * .37;
		const surfZ = radius * .92 * Math.sqrt(Math.max(.05, 1 - .37 * .37 - (ey / (radius * .9)) ** 2));
		if (!phase2) {
			const eye = new THREE.Group();
			const ball = coconutEllipsoid(radius * .105, radius * .125, radius * .06, 2102286, true);
			eye.add(ball);
			const hi = coconutEllipsoid(radius * .032, radius * .04, radius * .03, 0xffffff, true);
			hi.position.set(-radius * .035, radius * .045, radius * .045);
			eye.add(hi);
			eye.position.set(ex, ey, surfZ);
			eye.userData.foodGlbEye = true;
			g.add(eye);
			eyes.push(eye);
		} else {
			const length = radius * .62, thickness = radius * .17, angle = side * .5;
			const socket = new THREE.Mesh(new THREE.PlaneGeometry(length * 1.48, thickness * 2.75), new THREE.MeshBasicMaterial({
				map: makeCoconutSocketTexture(),
				transparent: true,
				depthWrite: false
			}));
			socket.position.set(ex, ey + radius * .01, surfZ + radius * .055);
			socket.rotation.z = angle;
			socket.renderOrder = 2;
			socket.userData.skipCharacterPolish = true;
			g.add(socket);
			const glow = new THREE.Mesh(new THREE.PlaneGeometry(length * 1.55, thickness * 3), new THREE.MeshBasicMaterial({
				map: makeCoconutGlowTexture(),
				transparent: true,
				depthWrite: false
			}));
			glow.position.set(ex, ey, surfZ + radius * .07);
			glow.rotation.z = angle;
			glow.renderOrder = 3;
			glow.userData.skipCharacterPolish = true;
			g.add(glow);
			const eye = coconutAlmond(length, thickness, 12714e3);
			eye.position.set(ex, ey, surfZ + radius * .085);
			eye.rotation.z = angle;
			eye.renderOrder = 4;
			g.add(eye);
			const core = coconutAlmond(length * .58, thickness * .5, 0xe81c0c);
			core.position.set(ex, ey, surfZ + radius * .095);
			core.rotation.z = angle;
			core.renderOrder = 5;
			g.add(core);
		}
	});
	g.userData.coconutEyes = eyes;
	g.userData.coconutPhase2 = !!phase2;
	return g;
}
/**
* 素材ごとに目・口・頬(と目印の飾り)を付ける。座標は正規化後
* (足元 y=0、正面 +z、中心 x/z=0)のモデル座標。手足は付けない。
*/
function addFoodGlbFace(g, key, w, h, d, phase2 = false) {
	const eyes = [];
	const put = (obj, x, y, z) => {
		obj.position.set(x, y, z);
		g.add(obj);
		return obj;
	};
	const face = (eyeR, ex, ey, ez, my, mz, mouthColor, cheekFactor = 1.55) => {
		[-1, 1].forEach((side) => {
			eyes.push(put(makeFoodGlbEye(eyeR), side * ex, ey, ez));
			put(makeFoodGlbCheek(eyeR * .65), side * ex * cheekFactor, ey - eyeR * 1.5, ez - .01);
		});
		put(makeFoodGlbMouth(eyeR * .85, mouthColor), 0, my, mz);
	};
	if (key === "kagamiMochi") {
		// 2026/12/21 ユーザー決定: 元のライブラリ素材に目だけ付ける。
		// 頬・口・他の後付け記号・色寄せ・決意顔は付けない。
		[-1, 1].forEach((side) => {
			eyes.push(put(makeFoodGlbEye(.062), side * w * .1, h * .3, d * .42));
		});
	} else if (key === "takoyaki") {
		// 箱の前面に顔。たこ焼きの山は蓋の手前に見える
		face(.068, w * .16, h * .2, d * .52, h * .11, d * .54, 8010542);
	} else if (key === "ebiNigiri") {
		// シャリの側面に顔。えびの縞は上に見せる
		// 2026/12/17 修正(夜間点検): 左頬が輪郭下端からはみ出していたため頬を内側へ
		face(.07, w * .16, h * .38, d * .48, h * .26, d * .5, 9067038, 1.28);
	} else if (key === "sushiNigiri") {
		face(.07, w * .15, h * .36, d * .48, h * .24, d * .5, 9067038);
	} else if (key === "sushiEgg") {
		// 海苔の帯を避けて玉子の左右に目、口は帯の下のシャリに
		// 2026/12/17 微調整(夜間点検): 目間隔を少し狭める
		[-1, 1].forEach((side) => {
			eyes.push(put(makeFoodGlbEye(.075), side * w * .24, h * .68, d * .48));
			put(makeFoodGlbCheek(.05), side * w * .42, h * .55, d * .46);
		});
		put(makeFoodGlbMouth(.065, 9067038), 0, h * .3, d * .5);
	} else if (key === "bread") {
		// 食パンの切り口に顔。カビパン海賊の目印にカビ斑点と海賊バンダナ
		face(.09, w * .2, h * .58, d * .5, h * .44, d * .52, 5911576);
		const moldMat = new THREE.MeshStandardMaterial({
			color: 6262602,
			roughness: .9,
			flatShading: true
		});
		[
			[-.3, .82],
			[.26, .3],
			[-.18, .18]
		].forEach(([fx, fy]) => {
			const spot = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), moldMat);
			spot.scale.set(1.2, .8, .35);
			spot.position.set(w * fx, h * fy, d * .5);
			spot.userData.skipCharacterPolish = true;
			spot.userData.foodGlbProp = "moldSpot";
			g.add(spot);
		});
		const bandana = new THREE.Mesh(new THREE.TorusGeometry(w * .52, .07, 10, 24), new THREE.MeshStandardMaterial({
			color: 2771578,
			roughness: .7,
			flatShading: true
		}));
		bandana.rotation.x = Math.PI / 2 - .45;
		bandana.position.set(0, h * .8, d * .1);
		bandana.scale.set(1, d / Math.max(w, .01) * .62, 1);
		bandana.userData.skipCharacterPolish = true;
		bandana.userData.foodGlbProp = "bandana";
		g.add(bandana);
	} else if (key === "dango") {
		// 三色団子の3玉それぞれに顔(桜・白・緑)。串は横向き前提
		[
			-.3,
			0,
			.3
		].forEach((fx) => {
			[-1, 1].forEach((side) => {
				eyes.push(put(makeFoodGlbEye(.05), w * fx + side * w * .045, h * .56, d * .46));
			});
			put(makeFoodGlbMouth(.04, 8010542), w * fx, h * .42, d * .48);
		});
	} else if (key === "dorayaki") {
		// 手前のどら焼きの側面(あんこ側)に顔。皿と奥の1個はそのまま見せる
		face(.07, w * .12, h * .42, d * .42, h * .28, d * .44, 5911576);
	} else if (key === "corn") {
		// とうもろこしの粒の面に顔。皮は下に残す
		face(.07, w * .2, h * .62, d * .5, h * .48, d * .52, 8014366);
	} else if (key === "coconutPalm") {
		// 承認姿: ヤシ原型の冠に大きな実3個。幹・葉には顔を付けず、手も付けない。
		// プレビュー座標(原型高さ約5.969)を正規化後の高さへ比例させる。
		const scale = h / 5.969;
		const colors = [
			0xc4742e,
			0xcd8038,
			0xbc6c2c
		];
		[
			[
				-.54,
				4.04,
				.34
			],
			[
				0,
				4.26,
				.42
			],
			[
				.56,
				4.02,
				.34
			]
		].forEach((pos, i) => {
			const nut = makeCoconutNutModel(.36 * scale, colors[i], phase2);
			nut.position.set(pos[0] * scale, pos[1] * scale, pos[2] * scale);
			g.add(nut);
			(nut.userData.coconutEyes || []).forEach((eye) => eyes.push(eye));
		});
	} else if (key === "castella") {
		// 大きいカステラの長辺側面に顔。切り分けた小さい方と台はそのまま見せる
		face(.075, w * .11, h * .55, d * .48, h * .36, d * .5, 8014366);
	}
	// watermelin / matchaIce / chickenEgg は素材自体に顔があり、taiyaki は目・模様ありのため顔を足さない
	return eyes;
}
function buildFoodGlbModel(key, opts = {}) {
	const def = FOOD_GLB_DEFS[key];
	if (!def) return null;
	const slot = foodGlbAssets[key];
	if (!slot || !slot.scene) {
		loadFoodGlbAsset(key);
		return null;
	}
	const root = slot.scene.clone(true);
	root.traverse((o) => {
		if (o && o.isMesh && o.material) {
			o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
			const mats = Array.isArray(o.material) ? o.material : [o.material];
			mats.forEach((m) => {
				// Quaternius素材の材質色はリニア値で、そのままだと暗く沈むため戻す
				if (def.srgb && m.color && typeof m.color.convertLinearToSRGB === "function") m.color.convertLinearToSRGB();
				// 2026/12/17 修正(夜間点検・見た目): さけにぎり坊やは戻してもシャリが
				// 灰色(#a2a2a2)・鮭が茶色(#a26336)で沈むため、材質名で色を補正する
				if (key === "sushiNigiri" && m.color && typeof m.color.setHex === "function") {
					if (m.name === "White") m.color.setHex(0xf7f3e8);
					else if (m.name === "Orange") m.color.setHex(0xf28c5a);
				}
				// 2026/12/17 修正(夜間点検・見た目): えびにぎり坊やはテクスチャの
				// シャリが灰紫色に沈むため、材質色の倍率で明度を上げて暖色へ寄せる
				if (key === "ebiNigiri" && m.color && typeof m.color.setRGB === "function") {
					m.color.setRGB(1.32, 1.27, 1.16);
				}
				// 2026/12/21 全キャラ点検: かがみもちの黄色い背景板(mat12)は素材の
				// 撮影用背景で、キャラの姿ではないため透明にする(素材正規化)。
				// 2026/12/24: 透明でも影深度に描かれて板の矩形影が落ちていたため、
				// 下でメッシュ/グループ自体を外す。ここでは念のため透明化も残す。
				if (key === "kagamiMochi" && m.name === "mat12") {
					m.transparent = true;
					m.opacity = 0;
					m.depthWrite = false;
					m.visible = false;
				}
			});
			o.castShadow = true;
			o.receiveShadow = true;
			o.userData.skipCharacterPolish = true;
			// 2026/12/24: かがみもちさまの背景板は影も落とさないよう実体を外す。
			// 単一材質メッシュは非表示、複数材質は該当グループだけ落とす
			// (Box3 の寸法計算は非表示でも変わらないため大きさ・目の位置は不変)。
			if (key === "kagamiMochi") {
				if (!Array.isArray(o.material) && o.material && o.material.name === "mat12") {
					o.visible = false;
					o.castShadow = false;
				} else if (Array.isArray(o.material) && o.geometry && Array.isArray(o.geometry.groups)) {
					const drop = new Set(o.material.map((m, i) => m && m.name === "mat12" ? i : -1).filter((i) => i >= 0));
					if (drop.size) {
						o.geometry = o.geometry.clone();
						o.geometry.groups = o.geometry.groups.filter((g) => !drop.has(g.materialIndex));
					}
				}
			}
		}
	});
	const inner = new THREE.Group();
	if (def.rotX) root.rotation.x = def.rotX;
	if (def.rotY) root.rotation.y = def.rotY;
	if (def.rotZ) root.rotation.z = def.rotZ;
	inner.add(root);
	// loop7: 非表示の背景板(mat12)を除いた頂点で寸法を測る。板を含めると
	// かがみもち本体が小さく潰れ、目の位置もずれていた。
	const rawBox = (() => {
		inner.updateMatrixWorld(true);
		const box = new THREE.Box3();
		const vertex = new THREE.Vector3();
		let hasVertex = false;
		inner.traverse((o) => {
			if (!o || !o.isMesh || !o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) return;
			const mats = Array.isArray(o.material) ? o.material : [o.material];
			const isMat12 = (matIdx) => !!(mats[matIdx] && mats[matIdx].name === "mat12");
			if (!Array.isArray(o.material) && isMat12(0)) return;
			if (mats.some((_m, matIdx) => isMat12(matIdx))) {
				// 複数材質は mat12 のグループを除いた頂点だけを数える
				const pos = o.geometry.attributes.position;
				const index = o.geometry.index;
				const groups = Array.isArray(o.geometry.groups) && o.geometry.groups.length ? o.geometry.groups.filter((g) => !isMat12(g.materialIndex)) : [{
					start: 0,
					count: index ? index.count : pos.count
				}];
				groups.forEach((g) => {
					for (let i = g.start; i < g.start + g.count; i++) {
						const vertIdx = index ? index.getX(i) : i;
						vertex.fromBufferAttribute(pos, vertIdx).applyMatrix4(o.matrixWorld);
						box.expandByPoint(vertex);
						hasVertex = true;
					}
				});
				return;
			}
			if (typeof o.geometry.computeBoundingBox === "function") o.geometry.computeBoundingBox();
			if (o.geometry.boundingBox) {
				box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
				hasVertex = true;
			}
		});
		return hasVertex ? box : new THREE.Box3().setFromObject(inner);
	})();
	const rawHeight = rawBox.max.y - rawBox.min.y;
	const rawWidth = rawBox.max.x - rawBox.min.x;
	const rawDepth = rawBox.max.z - rawBox.min.z;
	let w = 1, h = def.height, d = 1;
	if (Number.isFinite(rawHeight) && rawHeight > .001 && rawWidth > .001) {
		const s = Math.min(def.height / rawHeight, def.maxWidth / rawWidth);
		inner.scale.setScalar(s);
		inner.position.y = -rawBox.min.y * s;
		inner.position.x = -(rawBox.min.x + rawBox.max.x) / 2 * s;
		inner.position.z = -(rawBox.min.z + rawBox.max.z) / 2 * s;
		w = rawWidth * s;
		h = rawHeight * s;
		d = rawDepth * s;
	}
	const g = new THREE.Group();
	g.add(inner);
	g.userData.isFoodGlb = true;
	g.userData.foodGlbKey = key;
	const eyes = addFoodGlbFace(g, key, w, h, d, !!opts.phase2);
	g.userData.foodGlbEyes = eyes;
	g.userData.coconutPhase2 = key === "coconutPalm" && !!opts.phase2;
	// loop7: 全food GLBに実測寸法を付ける(coconutPalm限定を一般化)。
	// 正規化で足元=0・中心=0へ寄せ済みのため bottom/centerX は0。
	g.userData.measuredSize = {
		width: w,
		height: h,
		depth: d,
		bottom: 0,
		centerX: 0
	};
	g.userData.setBlink = (blink) => {
		const squash = typeof blink === "number" ? blink : blink ? .12 : 1;
		eyes.forEach((eye) => {
			eye.scale.y = squash;
		});
	};
	// 手足の自動追加を防ぐ。素材に手足は付けない。
	const dummy = () => {
		const o = new THREE.Object3D();
		g.add(o);
		return o;
	};
	g.userData.armL = dummy();
	g.userData.armR = dummy();
	g.userData.legL = dummy();
	g.userData.legR = dummy();
	const head = new THREE.Object3D();
	head.position.set(0, h * .85, 0);
	g.add(head);
	g.userData.head = head;
	g.userData.headGroup = head;
	return g;
}
function installFoodGlbModels() {
	const types = typeof ENEMY_TYPES !== "undefined" && Array.isArray(ENEMY_TYPES) ? ENEMY_TYPES : [];
	types.forEach((t) => {
		const swap = t && FOOD_GLB_BY_NAME[t.name];
		if (!swap) return;
		if (swap.build && typeof t.build === "function" && !t.build.__foodGlb) {
			const original = t.build;
			const key = swap.build;
			const wrapped = function(...args) {
				const model = buildFoodGlbModel(key);
				if (model) return model;
				const fallback = original.apply(this, args);
				if (fallback && fallback.userData) fallback.userData.assetFallbackPending = "foodGlb:" + key;
				return fallback;
			};
			wrapped.__foodGlb = key;
			t.build = wrapped;
		}
		if (swap.evolvedBuild && typeof t.evolvedBuild === "function" && !t.evolvedBuild.__foodGlb) {
			const original = t.evolvedBuild;
			const key = swap.evolvedBuild;
			const wrapped = function(...args) {
				const model = buildFoodGlbModel(key);
				if (!model) {
					const fallback = original.apply(this, args);
					if (fallback && fallback.userData) fallback.userData.assetFallbackPending = "foodGlb:" + key;
					return fallback;
				}
				// 2026/12/21: ライブラリ素材の進化形にもオーラ輪を足さず、素材の姿のまま使う。
				return model;
			};
			wrapped.__foodGlb = key;
			t.evolvedBuild = wrapped;
		}
	});
}
window.FOOD_GLB_DEFS = FOOD_GLB_DEFS;
window.FOOD_GLB_BY_NAME = FOOD_GLB_BY_NAME;
window.loadFoodGlbAsset = loadFoodGlbAsset;
window.isFoodGlbAssetReady = isFoodGlbAssetReady;
window.buildFoodGlbModel = buildFoodGlbModel;
window.makeCoconutNutModel = makeCoconutNutModel;
window.buildCoconutGeneralPhase2 = () => {
	const model = buildFoodGlbModel("coconutPalm", { phase2: true });
	if (model) return model;
	const fallback = typeof buildCoconutGeneral === "function" ? buildCoconutGeneral({ phase2: true }) : null;
	if (fallback && fallback.userData) fallback.userData.assetFallbackPending = "foodGlb:coconutPalm";
	return fallback;
};
window.installFoodGlbModels = installFoodGlbModels;
installFoodGlbModels();
