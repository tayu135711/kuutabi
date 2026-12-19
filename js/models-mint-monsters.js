const MINT_MONSTER_DEFS = {
	egg: {
		url: "images/models/mint/egg.glb",
		height: 1.2,
		squashX: .85,
		squashZ: 1.8
	},
	cheesecake: {
		url: "images/models/mint/cheesecake.glb",
		height: 1.35,
		squashX: .78,
		squashZ: .62,
		rotY: -Math.PI / 2
	},
	croissant: {
		url: "images/models/mint/croissant.glb",
		height: 1.15,
		squashX: .85,
		squashZ: .9
	},
	avocado: {
		url: "images/models/mint/avocado.glb",
		height: 1.55,
		squashX: 1,
		squashZ: .9
	}
};
/** 置き換え表: キャラ名 → 素材キー。進化形は同じ素材にオーラを足して差別化する */
const MINT_MONSTER_BY_NAME = {
	"期限切れ卵兵": { build: "egg" },
	"バースデーケーキ王": {
		build: "cheesecake",
		evolvedBuild: "cheesecake"
	},
	"くるくるクロワッサン": {
		build: "croissant",
		evolvedBuild: "croissant"
	},
	// 2026/12/17: マスクメロン将軍はアボカド素材姿が名前と合わないため対応付けを外し、
	// 手組みの網目メロンへ戻した(ユーザー指示)。アボカド素材はアボカドの精だけに使う。
	// 2026/12/14 追加: Mint素材4点の新種。variant:'new' で飾りを変えて差別化する
	"ゆでたまご兄弟": {
		build: "egg",
		variant: "new"
	},
	"チーズケーキの精": {
		build: "cheesecake",
		variant: "new"
	},
	"バタークロワッサンぼうや": {
		build: "croissant",
		variant: "new"
	},
	"アボカドの精": {
		build: "avocado",
		variant: "new"
	}
};
const mintMonsterAssets = {};
/** 素材を読み込む(1体につき1回だけ)。終わるまでは buildMintMonsterModel が null を返す */
function loadMintMonsterAsset(key) {
	const def = MINT_MONSTER_DEFS[key];
	if (!def) return Promise.resolve(false);
	let slot = mintMonsterAssets[key];
	if (!slot) slot = mintMonsterAssets[key] = {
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
/** 素材が読み込み済みか(島住民・追従など常駐モデルの作り直し判定用) */
function isMintMonsterAssetReady(key) {
	const slot = mintMonsterAssets[key];
	return !!(slot && slot.scene);
}
const MINT_EYE_MAT = () => new THREE.MeshBasicMaterial({ color: 2365984 });
const MINT_HIGHLIGHT_MAT = () => new THREE.MeshBasicMaterial({ color: 0xffffff });
const MINT_CHEEK_MAT = () => new THREE.MeshBasicMaterial({
	color: 0xff9db4,
	transparent: true,
	opacity: .85
});
const MINT_MOUTH_MAT = (color) => new THREE.MeshBasicMaterial({ color });
/** 黒目+ハイライトの目を1つ作る。まばたき用に userData.mintEye を付ける */
function makeMintEye(r) {
	const eye = new THREE.Group();
	const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), MINT_EYE_MAT());
	ball.scale.set(.82, 1.15, .45);
	ball.userData.skipCharacterPolish = true;
	eye.add(ball);
	const hi = new THREE.Mesh(new THREE.SphereGeometry(r * .34, 12, 10), MINT_HIGHLIGHT_MAT());
	hi.position.set(r * .3, r * .42, r * .42);
	hi.userData.skipCharacterPolish = true;
	eye.add(hi);
	eye.userData.mintEye = true;
	return eye;
}
/** 笑い口(下半分の弧)を作る */
function makeMintMouth(r, color) {
	const mouth = new THREE.Mesh(new THREE.TorusGeometry(r, r * .22, 10, 24, Math.PI), MINT_MOUTH_MAT(color));
	mouth.rotation.z = Math.PI;
	mouth.userData.skipCharacterPolish = true;
	mouth.userData.mintMouth = true;
	return mouth;
}
/** 小さいω口(∪の弧2つ)。2026/12/19 ユーザー依頼の決意顔 */
function makeMintOmegaMouth(r, color) {
	const mouth = new THREE.Group();
	[-1, 1].forEach((side) => {
		const arc = new THREE.Mesh(new THREE.TorusGeometry(r, r * .34, 8, 16, Math.PI), MINT_MOUTH_MAT(color));
		arc.rotation.z = Math.PI;
		arc.position.x = side * r * .95;
		arc.userData.skipCharacterPolish = true;
		arc.userData.mintMouth = true;
		mouth.add(arc);
	});
	mouth.userData.mintMouth = true;
	return mouth;
}
function makeMintCheek(r) {
	const cheek = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), MINT_CHEEK_MAT());
	cheek.scale.set(1.25, .7, .3);
	cheek.userData.skipCharacterPolish = true;
	return cheek;
}
/**
* 素材ごとに目・口・頬を付ける。座標は正規化後
* (高さ=def.height、足元 y=0、正面 +z、中心 x/z=0)のモデル座標。
* 手足は付けない。
*/
function addMintMonsterFace(g, key, w, h, d, variant) {
	const eyes = [];
	const put = (obj, x, y, z) => {
		obj.position.set(x, y, z);
		g.add(obj);
		return obj;
	};
	if (key === "egg") {
		// ゆで卵2つ並び。半分ごとに顔を付ける(目は白身、黄身に口)
		// 2026/12/16 修正(実機指摘「見た目と違う可能性」): 顔のzが体の表面より
		// 前にあり、横から見ると目・口・頬が体から浮いて見えていた。
		// 卵の上部は細るため、目・頬・口をそれぞれ表面近くへ寄せる。
		[-1, 1].forEach((side) => {
			const cx = side * w * .25;
			[-1, 1].forEach((es) => {
				eyes.push(put(makeMintEye(.062), cx + es * w * .085, h * .7, d * .38));
			});
			put(makeMintMouth(.075, 9067038), cx, h * .36, d * .54);
			put(makeMintCheek(.05), cx + side * w * .13, h * .54, d * .42);
		});
		if (variant !== "new") {
			// 期限切れ卵兵: ゆでたまご兄弟と見分けが付くよう、手組み版にあった
			// 期限切れスタンプとりりしい眉を付ける(手足・盾は付けない)。
			const browMat = new THREE.MeshStandardMaterial({
				color: 3811866,
				flatShading: true
			});
			[-1, 1].forEach((side) => {
				const cx = side * w * .25;
				[-1, 1].forEach((es) => {
					const brow = new THREE.Mesh(new THREE.BoxGeometry(.11, .028, .028), browMat);
					brow.position.set(cx + es * w * .085, h * .79, d * .34);
					brow.rotation.z = -es * .45;
					brow.userData.skipCharacterPolish = true;
					brow.userData.mintProp = "eggGuardBrow";
					g.add(brow);
				});
			});
			if (typeof addExpiredStamps === "function") {
				const before = g.children.length;
				addExpiredStamps(g, [[
					-w * .25,
					h * .9,
					d * .26,
					.085
				]]);
				g.children.slice(before).forEach((o) => {
					o.userData.skipCharacterPolish = true;
					o.userData.mintProp = "expiredStamp";
				});
			}
		}
	} else if (key === "cheesecake") {
		// 前面のクリーム面に顔。王冠はバースデーケーキ王の目印
		// 2026/12/17 修正(実機指摘「目が離れていませんかね」): 横に広い前面に対して
		// 目が±0.2w・頬が±0.33wと離れすぎ、頬は体の外へはみ出して浮いて見えた。
		// 目を±0.14w、頬を±0.26wへ寄せる(大きさ・高さ・口は不変)。
		[-1, 1].forEach((side) => {
			eyes.push(put(makeMintEye(.105), side * w * .14, h * .58, d * .54));
			put(makeMintCheek(.07), side * w * .26, h * .42, d * .52);
		});
		put(makeMintMouth(.09, 8010542), 0, h * .44, d * .56);
		if (variant === "new") {
			// チーズケーキの精: 王冠ではなくいちごを頭にのせる(ケーキ王と差別化)
			const berry = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 10), new THREE.MeshStandardMaterial({
				color: 0xe84a5f,
				roughness: .45
			}));
			berry.scale.set(1, 1.15, 1);
			berry.position.set(0, h * 1.04, -d * .05);
			berry.userData.skipCharacterPolish = true;
			berry.userData.mintProp = "strawberry";
			g.add(berry);
			return eyes;
		}
		const crown = new THREE.Group();
		const gold = new THREE.MeshStandardMaterial({
			color: 0xf2c14e,
			roughness: .35,
			metalness: .55
		});
		const band = new THREE.Mesh(new THREE.CylinderGeometry(.21, .23, .13, 20, 1, true), gold);
		band.userData.skipCharacterPolish = true;
		crown.add(band);
		for (let i = 0; i < 5; i++) {
			const a = i / 5 * Math.PI * 2;
			const spike = new THREE.Mesh(new THREE.ConeGeometry(.055, .16, 8), gold);
			spike.position.set(Math.sin(a) * .2, .13, Math.cos(a) * .2);
			spike.userData.skipCharacterPolish = true;
			crown.add(spike);
		}
		crown.position.set(0, h * 1.02, -d * .08);
		crown.rotation.z = .1;
		crown.userData.mintProp = "crown";
		g.add(crown);
	} else if (key === "croissant") {
		[-1, 1].forEach((side) => {
			eyes.push(put(makeMintEye(.1), side * w * .17, h * .6, d * .42));
			put(makeMintCheek(.065), side * w * .3, h * .44, d * .38);
		});
		put(makeMintMouth(.085, 8012578), 0, h * .46, d * .47);
	} else if (key === "avocado") {
		// 種の上に目、目の下・種の上に小さいω口
		// 2026/12/17 修正(全キャラ顔点検): 目が±0.22wと離れて種の端に乗り、
		// 頬が±0.32wで体の輪郭の外へはみ出して浮いて見えた(ケーキ王と同系統)。
		// 目を±0.17w、頬を±0.25wへ寄せる。
		// 2026/12/19 ユーザー依頼: 参考のアボカドのように、種の下側の
		// 笑い口をやめ、目の下に小さいω口を置く(怒り眉は共通仕上げが足す)。
		[-1, 1].forEach((side) => {
			eyes.push(put(makeMintEye(.09), side * w * .17, h * .7, d * .36));
			put(makeMintCheek(.06), side * w * .25, h * .56, d * .36);
		});
		put(makeMintOmegaMouth(.032, 3811866), 0, h * .575, d * .42);
	}
	if (variant === "new" && key !== "cheesecake") {
		// 新種の目印: 頭の飾り(ゆでたまご=星、クロワッサン=バター、アボカド=葉っぱ)
		const prop = key === "egg" ? new THREE.Mesh(new THREE.OctahedronGeometry(.11), new THREE.MeshStandardMaterial({
			color: 0xffd85a,
			roughness: .3,
			metalness: .4,
			flatShading: true
		})) : key === "croissant" ? new THREE.Mesh(new THREE.BoxGeometry(.22, .12, .22), new THREE.MeshStandardMaterial({
			color: 0xffe28a,
			roughness: .5,
			flatShading: true
		})) : new THREE.Mesh(new THREE.SphereGeometry(.14, 10, 8), new THREE.MeshStandardMaterial({
			color: 4165434,
			roughness: .6,
			flatShading: true
		}));
		if (key === "avocado") prop.scale.set(1.4, .45, .8);
		prop.position.set(0, h * 1.03, 0);
		prop.rotation.z = .25;
		prop.userData.skipCharacterPolish = true;
		prop.userData.mintProp = key === "egg" ? "star" : key === "croissant" ? "butter" : "leaf";
		g.add(prop);
	}
	return eyes;
}
/**
* 素材モデルを作る。使えないときは null(= 従来の手組みモデルを使う)。
* 高さは素材ごとの目標値にそろえ、足元を y=0 に置く。正面は +z(手組みと同じ)。
*/
function buildMintMonsterModel(key, variant) {
	const def = MINT_MONSTER_DEFS[key];
	if (!def) return null;
	const slot = mintMonsterAssets[key];
	if (!slot || !slot.scene) {
		loadMintMonsterAsset(key);
		return null;
	}
	const root = slot.scene.clone(true);
	root.traverse((o) => {
		// 色の変更(鮮度の色づけなど)が他の個体へ移らないよう、材質は1体ごとに複製する
		if (o && o.isMesh && o.material) {
			o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
			o.castShadow = true;
			o.receiveShadow = true;
			// 輪郭線(enhanceCharacterModel)は素材の細部を潰すため付けない
			o.userData.skipCharacterPolish = true;
		}
	});
	const inner = new THREE.Group();
	if (def.rotY) root.rotation.y = def.rotY;
	inner.add(root);
	const rawBox = new THREE.Box3().setFromObject(inner);
	const rawHeight = rawBox.max.y - rawBox.min.y;
	const rawWidth = rawBox.max.x - rawBox.min.x;
	const rawDepth = rawBox.max.z - rawBox.min.z;
	let w = 1, h = def.height, d = 1;
	if (Number.isFinite(rawHeight) && rawHeight > .1) {
		const s = def.height / rawHeight;
		inner.scale.set(s * def.squashX, s, s * def.squashZ);
		inner.position.y = -rawBox.min.y * s;
		inner.position.x = -(rawBox.min.x + rawBox.max.x) / 2 * s * def.squashX;
		inner.position.z = -(rawBox.min.z + rawBox.max.z) / 2 * s * def.squashZ;
		w = rawWidth * s * def.squashX;
		d = rawDepth * s * def.squashZ;
	}
	const g = new THREE.Group();
	g.add(inner);
	g.userData.isMintMonster = true;
	g.userData.mintMonsterKey = key;
	const eyes = addMintMonsterFace(g, key, w, h, d, variant);
	g.userData.mintEyes = eyes;
	// まばたき・表情の潰れ率を受け取る。true=まばたき(0.12)、数値=その倍率で
	// 目全体(黒目+白ハイライト)を潰す。共通表示(models-common.ts)が呼ぶ。
	g.userData.setBlink = (blink) => {
		const squash = typeof blink === "number" ? blink : blink ? .12 : 1;
		eyes.forEach((eye) => {
			eye.scale.y = squash;
		});
	};
	// 手足の自動追加(ensureModelArmNodes)を防ぐ。素材に手足は付けない。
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
/**
* ENEMY_TYPES の生成関数を素材モデルへ差し替える。
* 読み込みが間に合わない・失敗したときは元の手組み生成関数へ戻る。
* 進化形は同じ素材にオーラを足して差別化する。
*/
function installMintMonsterModels() {
	const types = typeof ENEMY_TYPES !== "undefined" && Array.isArray(ENEMY_TYPES) ? ENEMY_TYPES : [];
	types.forEach((t) => {
		const swap = t && MINT_MONSTER_BY_NAME[t.name];
		if (!swap) return;
		if (swap.build && typeof t.build === "function" && !t.build.__mintMonster) {
			const original = t.build;
			const key = swap.build;
			const variant = swap.variant;
			const wrapped = function(...args) {
				const model = buildMintMonsterModel(key, variant);
				if (model) return model;
				const fallback = original.apply(this, args);
				// 2026/12/16 追加: 素材読み込み前の手組み姿で撮ったカード画像を
				// キャッシュに固定しないための目印(party.ts が見る)。
				if (fallback && fallback.userData) fallback.userData.assetFallbackPending = "mint:" + key;
				return fallback;
			};
			wrapped.__mintMonster = key;
			t.build = wrapped;
		}
		if (swap.evolvedBuild && typeof t.evolvedBuild === "function" && !t.evolvedBuild.__mintMonster) {
			const original = t.evolvedBuild;
			const key = swap.evolvedBuild;
			const wrapped = function(...args) {
				const model = buildMintMonsterModel(key);
				if (!model) {
					const fallback = original.apply(this, args);
					if (fallback && fallback.userData) fallback.userData.assetFallbackPending = "mint:" + key;
					return fallback;
				}
				if (typeof addAuraRing === "function") addAuraRing(model, 0xffd9a0, .02, .85);
				return model;
			};
			wrapped.__mintMonster = key;
			t.evolvedBuild = wrapped;
		}
	});
}
window.MINT_MONSTER_DEFS = MINT_MONSTER_DEFS;
window.MINT_MONSTER_BY_NAME = MINT_MONSTER_BY_NAME;
window.loadMintMonsterAsset = loadMintMonsterAsset;
window.isMintMonsterAssetReady = isMintMonsterAssetReady;
window.buildMintMonsterModel = buildMintMonsterModel;
window.installMintMonsterModels = installMintMonsterModels;
installMintMonsterModels();
