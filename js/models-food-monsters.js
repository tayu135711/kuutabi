const FOOD_MONSTER_DEFS = {
	mushnub: {
		url: "images/models/food-monsters/mushnub.glb",
		height: 1.5,
		idle: "Idle",
		attack: "Bite_Front",
		hit: "HitRecieve",
		death: "Death",
		joy: "Dance",
		visualSize: [
			1.26,
			1.53,
			1.25,
			0
		]
	},
	mushroomKing: {
		url: "images/models/food-monsters/mushroom-king.glb",
		height: 1.7,
		idle: "Idle",
		attack: "Punch",
		hit: "HitReact",
		death: "Death",
		joy: "Wave",
		visualSize: [
			1.58,
			1.65,
			1,
			0,
			.03
		]
	},
	mushnubEvolved: {
		url: "images/models/food-monsters/mushnub-evolved.glb",
		height: 1.3,
		idle: "Idle",
		attack: "Bite_Front",
		hit: "HitRecieve",
		death: "Death",
		joy: "Dance",
		visualSize: [
			1.01,
			1.32,
			1.04,
			0
		]
	},
	chickenBlob: {
		url: "images/models/food-monsters/chicken-blob.glb",
		height: 1,
		idle: "Idle",
		attack: "Bite_Front",
		hit: "HitRecieve",
		death: "Death",
		joy: "Dance"
	},
	fishBlob: {
		url: "images/models/food-monsters/fish-blob.glb",
		height: 1.2,
		idle: "Idle",
		attack: "Bite_Front",
		hit: "HitRecieve",
		death: "Death",
		joy: "Dance"
	},
	fishBig: {
		url: "images/models/food-monsters/fish-big.glb",
		height: 1.6,
		idle: "Idle",
		attack: "Punch",
		hit: "HitReact",
		death: "Death",
		joy: "Wave"
	},
	squidle: {
		url: "images/models/food-monsters/squidle.glb",
		height: 1.3,
		idle: "Flying_Idle",
		attack: "Headbutt",
		hit: "HitReact",
		death: "Death",
		joy: "Yes"
	},
	// --- 2026/12/19 ライブラリ素材ボス8体(CC BY 4.0、クレジットは LICENSES.md) ---
	// モーション付き素材をステージ本線ボスへ置き、旧ボスは中ボスへ回す方針。
	// 軽量化済み(テクスチャ512px・JPEG化、不要アニメ削除、キーフレーム間引き)。
	gingerbreadMan: {
		url: "images/models/boss-library/gingerbread-man.glb",
		height: 1.7,
		idle: "Armature|Idle",
		attack: "Armature|JumpUp",
		hit: "Armature|KO",
		death: "Armature|FallingKO",
		joy: "Armature|Victory",
		walk: "Armature|Run",
		fitBox: {
			min: [
				-.7,
				.82,
				-.67
			],
			size: [
				1.44,
				1.86,
				1.35
			]
		},
		visualSize: [
			1.25,
			1.79,
			.8,
			0
		]
	},
	squidBoss: {
		url: "images/models/boss-library/squid.glb",
		height: 1.6,
		idle: "Take 001",
		attack: "Take 001",
		hit: "Take 001",
		death: "Take 001",
		joy: "Take 001",
		visualSize: [
			1.03,
			1.69,
			.9,
			-.09
		]
	},
	kraken: {
		url: "images/models/boss-library/kraken.glb",
		height: 1.9,
		idle: "Idle",
		attack: "Spin",
		hit: "Splash",
		death: "Submerge",
		joy: "Splash",
		walk: "Movement",
		fitBox: {
			min: [
				-3280,
				-124,
				-1099
			],
			size: [
				4376,
				2660,
				3348
			]
		},
		visualSize: [
			3.92,
			2.33,
			3.13,
			-.02,
			.27
		]
	},
	tacoFighter: {
		url: "images/models/boss-library/taco-fighter.glb",
		height: 1.7,
		idle: "Take 001",
		attack: "Take 001",
		hit: "Take 001",
		death: "Take 001",
		joy: "Take 001",
		visualSize: [
			2.07,
			1.75,
			1,
			.01
		]
	},
	arepaFighter: {
		url: "images/models/boss-library/arepa-fighter.glb",
		height: 1.6,
		idle: "Take 001",
		attack: "Take 001",
		hit: "Take 001",
		death: "Take 001",
		joy: "Take 001",
		visualSize: [
			2.96,
			1.69,
			1.05,
			0
		]
	},
	hamburguerFighter: {
		url: "images/models/boss-library/hamburguer-fighter.glb",
		height: 1.6,
		idle: "HamburguerFigther_Idle_01",
		attack: "HamburguerFigther_Idle_01",
		hit: "HamburguerFigther_Idle_01",
		death: "HamburguerFigther_Idle_01",
		joy: "HamburguerFigther_Idle_01",
		visualSize: [
			3.66,
			1.68,
			1.72,
			-.01
		]
	},
	pumpkinKnight: {
		url: "images/models/boss-library/pumpkin-knight.glb",
		height: 1.7,
		idle: "pumpkin pose1",
		attack: "Forward",
		hit: "Take Hit",
		death: "Death",
		joy: "Victory Pose",
		walk: "Forward",
		idleRange: [0, .83],
		visualSize: [
			3.13,
			2.31,
			1.54,
			-.16
		]
	},
	// わたあめおばけ: 実測(Idle 2秒の和集合)で実体が中心 z+1.10・足元 y+0.94
	// 浮いて手前にずれていたため、ルート骨を戻して中心・足元に合わせる。
	// visualSize は中心ずれ修正後の実測(幅2.01・高さ1.67・奥行き1.62・足元0)。
	cuteGhost: {
		url: "images/models/boss-library/cute-ghost.glb",
		height: 1.5,
		idle: "Idle",
		attack: "Wave",
		hit: "Scared",
		death: "Scared",
		joy: "Wave",
		skinOffset: [
			0,
			-.94,
			-1.1
		],
		visualSize: [
			2.01,
			1.67,
			1.62,
			0
		]
	},
	// 2026/12/21 ユーザー決定: カニロードを Animated Crab(dercruz926、CC BY 4.0)へ置き換え。
	// 素材そのまま(記号・色寄せなし)。歩行クリップを待機/歩行、攻撃クリップを通常攻撃等へ割り当てる。
	// 実クリップ名は Derecha(右歩行)/Izquierda(左歩行)/Ataque(攻撃)。
	// 実測(2026/12/21): スキニング後の実体は bind 箱より下へ0.51沈み、手前へ0.24ずれていた。
	// skinOffset で足元・中心へ戻し、visualSize は修正後の実測(幅3.09・高さ1.14・奥行き1.72)。
	animatedCrab: {
		url: "images/models/boss-library/animated-crab.glb",
		height: 1.4,
		idle: "Derecha",
		attack: "Ataque",
		hit: "Izquierda",
		death: "Izquierda",
		joy: "Derecha",
		walk: "Derecha",
		skinOffset: [
			0,
			.51,
			.24
		],
		visualSize: [
			3.09,
			1.14,
			1.72,
			0
		]
	},
	// --- 2026/12/19 Sketchfab素材の新種3体(CC BY 4.0、クレジットは LICENSES.md) ---
	// 内蔵モーションは1本だけのため、待機・攻撃・被弾・倒れるは同じクリップを
	// 速度調整して使い、外側モーションでキャラごとに違う動きにする。
	// 軽量化済み(テクスチャ256〜512px・JPEG化、法線/UV/スキン重みの量子化)。
	broccoli: {
		url: "images/models/food-glb/broccoli.glb",
		height: 1.5,
		idle: "Swag",
		attack: "Swag",
		hit: "Swag",
		death: "Swag",
		joy: "Swag",
		visualSize: [
			1.6,
			1.52,
			1.33,
			.07
		]
	},
	// 2026/12/21 全キャラ見た目点検: 待機姿勢の実頂点で測り直した外接箱。
	// 旧fitBoxは足元が約0.28浮き、measuredSizeも無いため、bind箱基準の
	// アイコン・図鑑・戦闘正規化で消える/浮く経路があった。
	catBanana: {
		url: "images/models/food-glb/cat-banana.glb",
		height: 1.35,
		idle: "metarigAction.001",
		attack: "metarigAction.001",
		hit: "metarigAction.001",
		death: "metarigAction.001",
		joy: "metarigAction.001",
		fitBox: {
			min: [
				-.359,
				3.751,
				-.662
			],
			size: [
				1.236,
				2.147,
				1.177
			]
		}
	},
	carrotKnight: {
		url: "images/models/food-glb/carrot-knight.glb",
		height: 1.55,
		idle: "ArmatureAction.001",
		attack: "ArmatureAction.001",
		hit: "ArmatureAction.001",
		death: "ArmatureAction.001",
		joy: "ArmatureAction.001",
		visualSize: [
			1.26,
			1.55,
			1.4,
			-.16,
			.06
		]
	}
};
/** 置き換え表: キャラ名 → 素材キー。進化形は evolved 側に書く */
const FOOD_MONSTER_BY_NAME = {
	"毒きのこ": {
		build: "mushnub",
		evolvedBuild: "mushroomKing"
	},
	"カビきのこ航海士": { build: "mushnubEvolved" },
	// 2026/12/19: ニワトリ番長は ChickenAndEgg 素材へ置き換えたため対応付けを外した
	// (models-food-glb.ts の chickenEgg が差し替える。chicken-blob.glb 自体は残す)。
	"もりもりブロッコリー": { build: "broccoli" },
	"ねこバナナ": { build: "catBanana" },
	"にんじんナイト": { build: "carrotKnight" },
	// 2026/12/19 ライブラリ素材ボス8体(進化形も同じ素材のまま)
	"ジンジャーブレッド将軍": {
		build: "gingerbreadMan",
		evolvedBuild: "gingerbreadMan"
	},
	"ぷかぷかいか": {
		build: "squidBoss",
		evolvedBuild: "squidBoss"
	},
	"クラーケン大王": {
		build: "kraken",
		evolvedBuild: "kraken"
	},
	"ブリトーファイター": {
		build: "tacoFighter",
		evolvedBuild: "tacoFighter"
	},
	"まるパンファイター": {
		build: "arepaFighter",
		evolvedBuild: "arepaFighter"
	},
	"バーガーファイター": {
		build: "hamburguerFighter",
		evolvedBuild: "hamburguerFighter"
	},
	"パンプキンナイト": {
		build: "pumpkinKnight",
		evolvedBuild: "pumpkinKnight"
	},
	"わたあめおばけ": {
		build: "cuteGhost",
		evolvedBuild: "cuteGhost"
	},
	// 2026/12/21: カニロード/真紅のカニロードも同じ素材のまま(真紅の色寄せは素材姿には付けない)
	"カニロード": {
		build: "animatedCrab",
		evolvedBuild: "animatedCrab"
	}
};
const foodMonsterAssets = {};
/** 素材を読み込む(1体につき1回だけ)。終わるまでは buildFoodMonsterModel が null を返す */
function loadFoodMonsterAsset(key) {
	const def = FOOD_MONSTER_DEFS[key];
	if (!def) return Promise.resolve(false);
	let slot = foodMonsterAssets[key];
	if (!slot) slot = foodMonsterAssets[key] = {
		scene: null,
		clips: [],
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
					slot.clips = gltf.animations || [];
					slot.loading = false;
					resolve(true);
				} catch (_e) {
					slot.scene = null;
					slot.clips = [];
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
function isFoodMonsterAssetReady(key) {
	const slot = foodMonsterAssets[key];
	return !!(slot && slot.scene);
}
/**
* 骨つきモデルを骨ごと複製する(THREE r128 には SkeletonUtils が無いため自前)。
* 普通の clone(true) だと骨が元の体を指したままになり、複数体が同じ動きで
* 重なってしまう。複製した骨へ付け替えて、個体ごとに動けるようにする。
*/
function cloneFoodMonsterScene(scene, key) {
	const clone = scene.clone(true);
	const boneMap = new Map();
	const srcBones = [];
	const dstBones = [];
	scene.traverse((o) => {
		if (o && o.isBone) srcBones.push(o);
	});
	clone.traverse((o) => {
		if (o && o.isBone) dstBones.push(o);
	});
	srcBones.forEach((bone, i) => {
		if (dstBones[i]) boneMap.set(bone, dstBones[i]);
	});
	clone.traverse((o) => {
		if (o && o.isSkinnedMesh && o.skeleton) {
			const bones = o.skeleton.bones.map((b) => boneMap.get(b) || b);
			o.bind(new THREE.Skeleton(bones, o.skeleton.boneInverses), o.matrixWorld);
		}
		// 色の変更(鮮度の色づけなど)が他の個体へ移らないよう、材質は1体ごとに複製する
		if (o && o.isMesh && o.material) {
			o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
			// 2026/12/21 ユーザー決定「ライブラリはそのまま」: 複製時の明るさ倍率・
			// 発光上書き(にんじんナイト/クラーケン/ジンジャーブレッド/ぷかぷかいか)は
			// テクスチャが飛んで単色化するため外し、素材の色のまま使う。
			// ジンジャーの霧の影響だけは色を変えない背景分離として残す。
			if (key === "gingerbreadMan") {
				(Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
					m.fog = false;
				});
			}
			o.castShadow = true;
			o.receiveShadow = true;
			// 2026/12/19: スキニングで実位置がジオメトリの外接球から大きくずれる素材
			// (ねこバナナ等)が画面外判定で消えるため、素材モデルはカリングしない
			o.frustumCulled = false;
			// 輪郭線(enhanceCharacterModel)は骨なし複製で bind pose の塊になるため付けない
			o.userData.skipCharacterPolish = true;
		}
	});
	return clone;
}
/**
* ニワトリ番長の「番長」らしさ(学ラン風の襟+金ボタン)。
* 2026/12/17 追加: 素材姿はニワトリそのもので番長要素が無く、名前と見た目が
* 合わないという指摘への対応。手組み代替姿の襟と同じ意匠を素材姿にも付ける。
* 座標は正規化後(高さ1.0、足元y=0、正面+z)。手足は付けない。
*/
function addChickenBanchoCollar(g) {
	const collarMat = new THREE.MeshStandardMaterial({
		color: 2767450,
		flatShading: true,
		roughness: .7
	});
	const collar = new THREE.Mesh(new THREE.BoxGeometry(.46, .13, .14), collarMat);
	collar.position.set(0, .17, .3);
	collar.rotation.x = -.25;
	collar.userData.skipCharacterPolish = true;
	collar.userData.banchoProp = "collar";
	g.add(collar);
	const buttonMat = new THREE.MeshStandardMaterial({
		color: 0xf2c14e,
		flatShading: true,
		metalness: .4,
		roughness: .35
	});
	[-.13, .13].forEach((bx) => {
		const button = new THREE.Mesh(new THREE.SphereGeometry(.035, 10, 8), buttonMat);
		button.position.set(bx, .17, .38);
		button.userData.skipCharacterPolish = true;
		button.userData.banchoProp = "collarButton";
		g.add(button);
	});
}
/**
* 素材モデルを作る。使えないときは null(= 従来の手組みモデルを使う)。
* 高さは素材ごとの目標値にそろえ、足元を y=0 に置く。正面は +z(手組みと同じ)。
*/
function buildFoodMonsterModel(key) {
	const def = FOOD_MONSTER_DEFS[key];
	if (!def) return null;
	const slot = foodMonsterAssets[key];
	if (!slot || !slot.scene) {
		loadFoodMonsterAsset(key);
		return null;
	}
	const root = cloneFoodMonsterScene(slot.scene, key);
	if (def.fitBox) {
		// スキニング後の実測外接箱で正規化する(Box3 は骨変形前の寸法を返すため)
		const s = def.height / def.fitBox.size[1];
		root.scale.multiplyScalar(s);
		root.position.x = -(def.fitBox.min[0] + def.fitBox.size[0] / 2) * s;
		root.position.y = -def.fitBox.min[1] * s;
		root.position.z = -(def.fitBox.min[2] + def.fitBox.size[2] / 2) * s;
	} else {
		const rawBox = new THREE.Box3().setFromObject(root);
		const rawHeight = rawBox.max.y - rawBox.min.y;
		if (Number.isFinite(rawHeight) && rawHeight > .1) {
			const s = def.height / rawHeight;
			root.scale.multiplyScalar(s);
			root.position.y = -rawBox.min.y * s;
			root.position.x = -(rawBox.min.x + rawBox.max.x) / 2 * s;
			root.position.z = -(rawBox.min.z + rawBox.max.z) / 2 * s;
		}
	}
	if (def.skinOffset) {
		// ルート骨だけを動かす。bind pose の箱(Box3)は変わらないので、
		// 大きさ決めや飾り配置の基準はそのままに、実体だけ中心へ戻る。
		root.updateMatrixWorld(true);
		let rootBone = root.getObjectByName("_rootJoint");
		if (!rootBone) root.traverse((o) => {
			if (!rootBone && o && o.isBone) rootBone = o;
		});
		if (rootBone && rootBone.parent) {
			const parentQuat = new THREE.Quaternion();
			const parentScale = new THREE.Vector3();
			rootBone.parent.getWorldQuaternion(parentQuat);
			rootBone.parent.getWorldScale(parentScale);
			const delta = new THREE.Vector3(def.skinOffset[0], def.skinOffset[1], def.skinOffset[2]).applyQuaternion(parentQuat.invert());
			rootBone.position.x += delta.x / (parentScale.x || 1);
			rootBone.position.y += delta.y / (parentScale.y || 1);
			rootBone.position.z += delta.z / (parentScale.z || 1);
			root.updateMatrixWorld(true);
		}
	}
	// 2026/12/20 監視係判断: 待機中の沈み(bottom<0)と中心ずれ(centerX)を
	// build時に内側へ寄せて補正する。クラーケンは底が-0.38沈み中心が0.27
	// ずれていた。補正後は measuredSize.bottom/centerX=0 として扱い、
	// 戦闘・フィールド・図鑑・冷蔵庫・影・追従の全経路で足元=0・中心=0になる。
	if (def.visualSize) {
		root.position.y -= def.visualSize[3];
		root.position.x -= def.visualSize[4] || 0;
	}
	const g = new THREE.Group();
	g.add(root);
	if (key === "chickenBlob") addChickenBanchoCollar(g);
	g.userData.isFoodMonster = true;
	g.userData.foodMonsterKey = key;
	// 2026/12/19 サイズ感点検: 正規化側が bind pose 箱ではなく実測寸法を使えるよう持たせる
	if (def.visualSize) {
		g.userData.measuredSize = {
			width: def.visualSize[0],
			height: def.visualSize[1],
			// 沈み・中心ずれは上で補正済みなので bottom/centerX は0
			depth: def.visualSize[2],
			bottom: 0,
			centerX: 0
		};
	} else if (def.fitBox) {
		// 2026/12/21: fitBoxだけの素材(ねこバナナ)も、正規化後の実寸を
		// measuredSizeとして渡す。fitBoxで足元=0・中心=0へ寄せ済み。
		const s = def.height / def.fitBox.size[1];
		g.userData.measuredSize = {
			width: def.fitBox.size[0] * s,
			height: def.height,
			depth: def.fitBox.size[2] * s,
			bottom: 0,
			centerX: 0
		};
	}
	// 手足の自動追加(ensureModelArmNodes)を防ぐ。素材の骨があればそれを指す。
	// GLTFLoader は骨名の '.' を落とす(UpperArm.L→UpperArmL)ため除去名でも引く
	const bone = (name) => {
		const direct = root.getObjectByName(name) || root.getObjectByName(name.replace(/[.\s]/g, ""));
		if (direct) return direct;
		let found = null;
		root.traverse((o) => {
			if (!found && o && o.isBone && o.name.replace(/[.\s]/g, "") === name.replace(/[.\s]/g, "")) found = o;
		});
		return found;
	};
	const dummy = () => {
		const o = new THREE.Object3D();
		g.add(o);
		return o;
	};
	g.userData.armL = bone("UpperArm.L") || dummy();
	g.userData.armR = bone("UpperArm.R") || dummy();
	g.userData.legL = bone("Foot.L") || dummy();
	g.userData.legR = bone("Foot.R") || dummy();
	g.userData.head = bone("Head") || bone("Head3") || dummy();
	g.userData.headGroup = g.userData.head;
	// 2026/12/29 実機指摘「ジンジャーブレッド多分モーションおかしい」:
	// 待機クリップ(4.33秒)は頭と体の根が大きく横を向く見回しで、頭の
	// 世界回転が正面から最大約67度ずれ、待機の半分以上で顔が見えない
	// (実測: t=0.6秒で約43度、t=1.2/2.2/3.2秒で約67度)。素材そのまま
	// 原則のため装飾は足さず、待機中だけ頭骨(Bone020_04)と体の根
	// (Bone_00)の回転偏差を正面姿勢から25%に弱める
	// (applyGingerHeadDamp)。通常・とくぎ・必殺・歩行は素材のまま。
	// 骨名は GLTFLoader がドットを落とすため Bone020_04 で引く。
	if (key === "gingerbreadMan") {
		const findBone = (name) => {
			let found = null;
			root.traverse((o) => {
				if (!found && o && o.name === name) found = o;
			});
			return found;
		};
		g.userData.gingerHeadBones = {
			root: findBone("Bone_00"),
			head: findBone("Bone020_04") || findBone("Bone.020_04")
		};
	}
	// 2026/12/21 実機指摘「ブリトーファイターは全然拳で殴ってこない」
	// 「まるパンファイターもパンチがいい」: ファイター系3体は内蔵クリップが
	// 1本だけで殴るクリップが無く、腕骨名も UpperArm.L/R ではないため
	// armL/armR がダミーになり、外側の腕振りが画面に出ていなかった。
	// 拳の骨を保持し、ミキサー更新後に構え→引き→突きを重ねる
	// (applyFighterPunchOverlay)。進化形・EX・味方化も同じ素材キーで効く。
	if (key === "tacoFighter" || key === "arepaFighter" || key === "hamburguerFighter") {
		const findBone = (re) => {
			let found = null;
			root.traverse((o) => {
				if (!found && o && typeof o.name === "string" && re.test(o.name)) found = o;
			});
			return found;
		};
		g.userData.fighterPunchBones = {
			spine: findBone(/(^|_)Spine(_|$)/),
			leftArm: findBone(/LeftArm(_\d+)?$/),
			leftForeArm: findBone(/LeftForeArm(_\d+)?$/),
			leftHand: findBone(/LeftHand(_\d+)?$/),
			rightArm: findBone(/RightArm(_\d+)?$/),
			rightForeArm: findBone(/RightForeArm(_\d+)?$/),
			rightHand: findBone(/RightHand(_\d+)?$/)
		};
		// 実骨を armL/armR にも指す(外側の腕振り・かばう等が効くように)
		if (g.userData.fighterPunchBones.leftArm) g.userData.armL = g.userData.fighterPunchBones.leftArm;
		if (g.userData.fighterPunchBones.rightArm) g.userData.armR = g.userData.fighterPunchBones.rightArm;
	}
	const mixer = new THREE.AnimationMixer(root);
	const actions = {};
	const foodDef = FOOD_MONSTER_DEFS[key];
	slot.clips.forEach((clip) => {
		// 2026/12/24: 待機クリップの後半が崩れる素材(パンプキンナイト)は前半だけ切り取る
		if (foodDef && foodDef.idleRange && clip.name === foodDef.idle && THREE.AnimationUtils && typeof THREE.AnimationUtils.subclip === "function") {
			const fps = 60;
			const sub = THREE.AnimationUtils.subclip(clip, clip.name, Math.round(foodDef.idleRange[0] * fps), Math.round(foodDef.idleRange[1] * fps), fps);
			actions[clip.name] = mixer.clipAction(sub);
		} else {
			actions[clip.name] = mixer.clipAction(clip);
		}
	});
	g.userData.foodMixer = mixer;
	g.userData.foodActions = actions;
	g.userData.foodCurrent = null;
	g.userData.foodPlayedFor = {};
	playFoodMonsterClip(g, "idle");
	// 2026/12/21: 生成直後の1回撮影(アイコン等)でも待機姿勢を反映する。
	// ねこバナナは骨変形前ジオメトリが原点から大きくずれ、更新前だと消えた。
	mixer.update(0);
	// 2026/12/24 実機指摘「まるパンファイター殴った後がおかしい」:
	// 拳オーバーレイが付けた背骨のひねり・腕の向きは、内蔵クリップの
	// 該当トラックがほぼ静止しているためミキサー更新だけでは戻らない。
	// 攻撃終了・中断後に待機姿勢へ戻せるよう、待機の骨向きを控えておく。
	if (g.userData.fighterPunchBones) {
		const rest = {};
		for (const k of Object.keys(g.userData.fighterPunchBones)) {
			const b = g.userData.fighterPunchBones[k];
			if (b && b.quaternion) rest[k] = b.quaternion.clone();
		}
		g.userData.fighterPunchRest = rest;
	}
	// 2026/12/29: ジンジャーの正面姿勢(待機クリップ開始時点の骨向き)を
	// 控えておく。mixer.update(0) 直後なので待機t=0の姿勢になっている。
	if (g.userData.gingerHeadBones) {
		const rest = {};
		for (const k of Object.keys(g.userData.gingerHeadBones)) {
			const b = g.userData.gingerHeadBones[k];
			if (b && b.quaternion) rest[k] = b.quaternion.clone();
		}
		g.userData.gingerHeadRest = rest;
	}
	return g;
}
/**
* ファイター系3体の拳モーション(2026/12/21 実機指摘)。
* 内蔵クリップは各1本だけで殴る動きが無いため、ミキサーの後で腕骨を
* 「ガード→引く→当たる瞬間に前へ突き出す→戻る」へ向け直す。向きは
* モデル正面(+z)基準の希望方向へ骨を寄せる方式で骨のローカル軸に
* 依存しない。キャラごとに拳を変える:
*   ブリトー=右ストレート(とくぎ・必殺は両拳)
*   まるパン=左リードの重い一発(とくぎ・必殺は両拳)
*   バーガー=右アッパー気味(とくぎ・必殺は両拳)
* 当たる瞬間は各モーション既定の比率に合わせ、攻撃時間・数値は変えない。
*/
function fighterPunchPose(key, t, type, bossUltimate, isEnemy) {
	const x = Math.max(0, Math.min(1, t));
	const strike = type === "slap" ? .68 : type === "smash" ? .56 : type === "slash" ? .5 : type === "roll" ? .6 : type === "doubleSlap" ? .645 : type === "normal" ? isEnemy ? .72 : .55 : .6;
	const seg = (a, b) => {
		const q = Math.max(0, Math.min(1, (x - a) / Math.max(.01, b - a)));
		return q * q * (3 - 2 * q);
	};
	const thrustStart = Math.max(.1, strike - .17);
	const thrustIn = seg(thrustStart, strike);
	const thrustOut = seg(strike + .07, 1);
	const thrust = thrustIn * (1 - thrustOut);
	const windup = seg(.05, thrustStart) * (1 - thrustIn) * (1 - thrustOut);
	const guard = seg(0, .16) * (1 - seg(.84, 1));
	return {
		guard,
		windup,
		thrust,
		doublePunch: bossUltimate || type === "smash" || type === "slash",
		lead: key === "arepaFighter" ? "left" : "right",
		uppercut: key === "hamburguerFighter"
	};
}
function aimFighterBone(model, bone, child, dir, amount) {
	if (!bone || !child || amount <= .001) return;
	model.updateMatrixWorld(true);
	const from = new THREE.Vector3();
	const to = new THREE.Vector3();
	bone.getWorldPosition(from);
	child.getWorldPosition(to);
	const current = to.sub(from);
	if (current.lengthSq() < 1e-8) return;
	current.normalize();
	const modelQuat = new THREE.Quaternion();
	model.getWorldQuaternion(modelQuat);
	const desired = new THREE.Vector3(dir[0], dir[1], dir[2]).normalize().applyQuaternion(modelQuat);
	const turn = new THREE.Quaternion().setFromUnitVectors(current, desired);
	const partial = new THREE.Quaternion().slerp(turn, Math.min(1, amount));
	const boneWorldQuat = new THREE.Quaternion();
	bone.getWorldQuaternion(boneWorldQuat);
	const parentWorldQuat = new THREE.Quaternion();
	if (bone.parent) bone.parent.getWorldQuaternion(parentWorldQuat);
	bone.quaternion.copy(parentWorldQuat.invert().multiply(partial.multiply(boneWorldQuat))).normalize();
	bone.updateMatrixWorld(true);
}
/**
* 2026/12/24 実機指摘「まるパンファイター殴った後がおかしい」:
* 攻撃が通常終了したときだけでなく、atkAnim / counterAnim が途中で
* 消えた・置き換わったとき(総攻撃への移行、反撃終了など)も、背骨の
* ひねりと両腕を待機姿勢へ戻す。従来は atkAnim が無いと即 return し、
* 突いた姿勢のまま止まっていた。戻りは300msでなめらかに収める
* (攻撃時間・当たる瞬間は変えない)。
*/
function returnFighterPunchPose(model, elapsedMs) {
	const ud = model && model.userData;
	const bones = ud && ud.fighterPunchBones;
	const rest = ud && ud.fighterPunchRest;
	if (!bones || !rest) return;
	const twistLeft = typeof ud.fighterSpineTwist === "number" && Math.abs(ud.fighterSpineTwist) > .001;
	if (!ud.fighterPunchActive && !ud.fighterPunchReturn && !twistLeft) return;
	if (!ud.fighterPunchReturn) {
		const from = {};
		for (const k of Object.keys(rest)) {
			if (bones[k] && bones[k].quaternion) from[k] = bones[k].quaternion.clone();
		}
		ud.fighterPunchReturn = {
			start: elapsedMs,
			from,
			twist: typeof ud.fighterSpineTwist === "number" ? ud.fighterSpineTwist : 0
		};
		ud.fighterPunchActive = false;
	}
	const ret = ud.fighterPunchReturn;
	const p = Math.max(0, Math.min(1, (elapsedMs - ret.start) / 300));
	const e = p * p * (3 - 2 * p);
	for (const k of Object.keys(rest)) {
		if (bones[k] && ret.from[k]) {
			bones[k].quaternion.copy(ret.from[k]).slerp(rest[k], e).normalize();
		}
	}
	ud.fighterSpineTwist = ret.twist * (1 - e);
	if (p >= 1) {
		ud.fighterSpineTwist = 0;
		delete ud.fighterPunchReturn;
	}
	model.updateMatrixWorld(true);
}
/**
* 2026/12/29: ジンジャーブレッド将軍の待機で頭が横を向き続ける問題の
* 修正。待機クリップ中だけ、頭骨と体の根の回転を正面姿勢(rest)から
* の偏差25%に弱める。顔が正面寄り(最大約17度)に収まり、小さな
* 見回しの揺れは残る。通常・とくぎ・必殺・歩行・被弾・倒れる・
* 勝利クリップには触らない(攻撃終了後は待機へ戻るので正面へ復帰)。
* 数値・報酬・解放・セーブは不変。
*/
function applyGingerHeadDamp(model) {
	const ud = model && model.userData;
	const bones = ud && ud.gingerHeadBones;
	const rest = ud && ud.gingerHeadRest;
	if (!bones || !rest || !ud.foodActions) return;
	const def = FOOD_MONSTER_DEFS[ud.foodMonsterKey];
	if (!def || ud.foodCurrent !== ud.foodActions[def.idle]) return;
	for (const k of Object.keys(rest)) {
		const b = bones[k];
		if (b && b.quaternion && rest[k]) {
			const cur = b.quaternion.clone();
			b.quaternion.copy(rest[k]).slerp(cur, .25).normalize();
		}
	}
	model.updateMatrixWorld(true);
}
function applyFighterPunchOverlay(model, elapsedMs) {
	const ud = model && model.userData;
	const bones = ud && ud.fighterPunchBones;
	if (!bones) return;
	// 通常・とくぎ・必殺は atkAnim、かばう反撃は counterAnim(当たる瞬間0.62)
	let atk = ud.atkAnim;
	let type = atk ? String(atk.type || "normal") : "normal";
	let strikeOverride = null;
	const atkActive = atk && typeof atk.start === "number" && typeof atk.duration === "number" && elapsedMs >= atk.start && elapsedMs <= atk.start + atk.duration;
	if (!atkActive && ud.counterAnim && typeof ud.counterAnim.start === "number") {
		atk = ud.counterAnim;
		type = "normal";
		strikeOverride = .62;
	}
	if (!atk || typeof atk.start !== "number" || typeof atk.duration !== "number" || atk.duration <= 0) {
		// atkAnim が途中で消えた場合も突いた姿勢で止めない
		returnFighterPunchPose(model, elapsedMs);
		return;
	}
	const rawT = (elapsedMs - atk.start) / atk.duration;
	if (rawT < 0 || rawT > 1) {
		// 攻撃終了後・開始前に背骨のひねりと腕が残らないよう待機へ戻す
		returnFighterPunchPose(model, elapsedMs);
		return;
	}
	ud.fighterPunchActive = true;
	if (ud.fighterPunchReturn) delete ud.fighterPunchReturn;
	// 見た目の動きと時間保持側の着弾が違うとき、本体(updateAttackMotions)と
	// 同じ式で拳の進行度を寄せ替え、突きの山を着弾時刻へ合わせる。
	// かばう反撃(strikeOverride 0.62)は従来どおり寄せ替えない。
	let t = rawT;
	if (strikeOverride === null && typeof atk.visualStrikeRatio === "number" && typeof atk.timingStrikeRatio === "number" && atk.visualStrikeRatio !== atk.timingStrikeRatio) {
		const timingStrike = Math.min(.95, Math.max(.05, atk.timingStrikeRatio));
		const visualStrike = Math.min(.95, Math.max(.05, atk.visualStrikeRatio));
		t = rawT < timingStrike ? rawT / timingStrike * visualStrike : visualStrike + (rawT - timingStrike) / Math.max(.01, 1 - timingStrike) * (1 - visualStrike);
	}
	const pose = fighterPunchPose(String(ud.foodMonsterKey || ""), t, type, !!atk.bossUltimate, atk.isEnemy !== false);
	if (strikeOverride !== null) {
		const seg = (a, b) => {
			const q = Math.max(0, Math.min(1, (t - a) / Math.max(.01, b - a)));
			return q * q * (3 - 2 * q);
		};
		const thrustIn = seg(strikeOverride - .17, strikeOverride);
		pose.thrust = thrustIn * (1 - seg(strikeOverride + .07, 1));
		pose.windup = seg(.05, strikeOverride - .17) * (1 - thrustIn);
	}
	const punchSide = (side, active) => {
		const arm = side === "left" ? bones.leftArm : bones.rightArm;
		const fore = side === "left" ? bones.leftForeArm : bones.rightForeArm;
		const hand = side === "left" ? bones.leftHand : bones.rightHand;
		const sx = side === "left" ? 1 : -1;
		if (!active) {
			// 反対の拳は顔の前でガードしたまま(格闘家の構え)
			aimFighterBone(model, arm, fore, [
				sx * .52,
				-.6,
				.45
			], Math.max(pose.guard, pose.thrust) * .9);
			aimFighterBone(model, fore, hand, [
				-sx * .3,
				.85,
				.48
			], Math.max(pose.guard, pose.thrust) * .95);
			return;
		}
		aimFighterBone(model, arm, fore, [
			sx * .5,
			-.62,
			.42
		], pose.guard * .85);
		aimFighterBone(model, fore, hand, [
			-sx * .28,
			.82,
			.5
		], pose.guard * .9);
		// 引く: 肘を後ろへ、拳は顔の横に残す(アッパーは低く構える)
		aimFighterBone(model, arm, fore, [
			sx * .72,
			pose.uppercut ? -.72 : -.38,
			-.5
		], pose.windup);
		aimFighterBone(model, fore, hand, [
			-sx * .35,
			pose.uppercut ? .45 : .85,
			-.25
		], pose.windup);
		// 突く: 拳がまっすぐ相手を向く(アッパーは下から上へ)
		aimFighterBone(model, arm, fore, [
			-sx * .16,
			pose.uppercut ? .18 : -.05,
			1
		], pose.thrust);
		aimFighterBone(model, fore, hand, [
			-sx * .04,
			pose.uppercut ? .3 : .03,
			1
		], pose.thrust);
	};
	punchSide(pose.lead, true);
	punchSide(pose.lead === "left" ? "right" : "left", pose.doublePunch);
	// 体のひねり: 引くとき肩を落として溜め、突くとき肩を入れる。
	// 背骨が内蔵クリップで動かない素材ではミキサーが姿勢を戻さないため、
	// 前フレームのひねりを先に戻してから掛ける(積み重なって回り続ける防止)。
	if (bones.spine) {
		const dirSign = pose.lead === "left" ? 1 : -1;
		const twist = dirSign * (.34 * pose.windup - .42 * pose.thrust);
		const prevTwist = typeof ud.fighterSpineTwist === "number" ? ud.fighterSpineTwist : 0;
		const delta = twist - prevTwist;
		ud.fighterSpineTwist = twist;
		if (Math.abs(delta) > .001) {
			const modelQuat = new THREE.Quaternion();
			model.getWorldQuaternion(modelQuat);
			const up = new THREE.Vector3(0, 1, 0).applyQuaternion(modelQuat);
			const turn = new THREE.Quaternion().setFromAxisAngle(up, delta);
			const spineWorldQuat = new THREE.Quaternion();
			bones.spine.getWorldQuaternion(spineWorldQuat);
			const parentWorldQuat = new THREE.Quaternion();
			if (bones.spine.parent) bones.spine.parent.getWorldQuaternion(parentWorldQuat);
			bones.spine.quaternion.copy(parentWorldQuat.invert().multiply(turn.multiply(spineWorldQuat))).normalize();
			bones.spine.updateMatrixWorld(true);
		}
	}
}
/**
* 素材のアニメーションを切り替える。
* kind: 'idle' | 'attack' | 'hit' | 'death' | 'joy'
* durationMs を渡すと、その長さに合うよう再生速度を調整する(攻撃・被弾・撃破)。
* death は最後の姿勢で止め、それ以外は終わったら待機へ戻る。
*/
function playFoodMonsterClip(model, kind, durationMs) {
	const ud = model && model.userData;
	if (!ud || !ud.foodMixer || !ud.foodActions) return;
	const def = FOOD_MONSTER_DEFS[ud.foodMonsterKey];
	if (!def) return;
	// 2026/12/15 追加(味方の歩行): 歩行クリップがある素材はそれを使う。
	// 無い素材は待機クリップのまま、体の弾みで歩行を表す(呼び出し側)
	let clipName = def[kind];
	if (kind === "walk" && !clipName) {
		clipName = Object.keys(ud.foodActions).find((name) => /walk|run/i.test(name)) || def.idle;
	}
	// 2026/12/21: 素材のクリップ名が定義とずれた場合の名前パターン解決
	// (Animated Crab 等、歩行/攻撃クリップの実名が素材ごとに違うもの)。
	// 正確な名前があればそれを優先し、無いときだけ意味の近いクリップへ寄せる。
	const resolveClip = (name, forKind) => {
		if (name && ud.foodActions[name]) return name;
		const names = Object.keys(ud.foodActions);
		const patterns = {
			idle: /idle|walk|derecha|izquierda/i,
			walk: /walk|run|idle|derecha|izquierda/i,
			attack: /attack|strike|claw|snap|ataque/i,
			hit: /hit|hurt|damage/i,
			death: /death|die|ko|fall/i,
			joy: /victory|joy|dance|wave|walk/i
		};
		const hitName = names.find((n) => (patterns[forKind] || /idle|walk/i).test(n));
		if (hitName) return hitName;
		return names.find((n) => /idle|walk/i.test(n)) || names[0] || name;
	};
	clipName = resolveClip(clipName, kind);
	const next = ud.foodActions[clipName];
	if (!next) return;
	const prev = ud.foodCurrent;
	if ((kind === "idle" || kind === "walk") && prev === next) return;
	// 2026/12/19: クリップ1本だけの素材は待機=攻撃=被弾が同じ Action になる。
	// 自分自身へ crossFade すると位相が跳ぶため、再生速度だけ一時的に変えて
	// 外側モーションの長さに合わせ、終わったら update 側で速度を戻す。
	if (prev === next && kind !== "death") {
		const clipDur0 = next.getClip ? next.getClip().duration : 0;
		if (durationMs && durationMs > 0 && clipDur0 > 0) {
			next.timeScale = Math.max(.35, Math.min(2.5, clipDur0 / (durationMs / 1e3)));
			ud.foodSpeedRestoreMs = (typeof ud.foodLastMs === "number" ? ud.foodLastMs : 0) + durationMs;
		}
		return;
	}
	next.reset();
	next.enabled = true;
	const clipDur = next.getClip ? next.getClip().duration : 0;
	next.timeScale = durationMs && durationMs > 0 && clipDur > 0 ? Math.max(.35, Math.min(2.5, clipDur / (durationMs / 1e3))) : 1;
	if (kind === "idle" || kind === "walk") {
		next.setLoop(THREE.LoopRepeat, Infinity);
	} else {
		next.setLoop(THREE.LoopOnce, 1);
		next.clampWhenFinished = true;
	}
	if (prev && prev !== next) next.crossFadeFrom(prev, .08, false);
	next.play();
	ud.foodCurrent = next;
	if (kind !== "idle" && kind !== "death" && kind !== "walk") {
		const idle = ud.foodActions[resolveClip(def.idle, "idle")];
		const mixer = ud.foodMixer;
		const onFinished = (e) => {
			if (e.action !== next) return;
			mixer.removeEventListener("finished", onFinished);
			if (idle && ud.foodCurrent === next) {
				idle.reset();
				idle.enabled = true;
				idle.timeScale = 1;
				idle.setLoop(THREE.LoopRepeat, Infinity);
				idle.crossFadeFrom(next, .12, false);
				idle.play();
				ud.foodCurrent = idle;
			}
		};
		mixer.addEventListener("finished", onFinished);
	}
}
/**
* 毎フレーム呼ぶ(updateCharacterPresentation から)。
* 既存の戦闘モーション(atkAnim / hitAnim / defeatAnim / victoryAnim)の
* 開始を検知して、素材のアニメーションを重ねる。数値・タイミングは変えない。
*/
function updateFoodMonsterMixer(model, elapsedMs) {
	const ud = model && model.userData;
	if (!ud || !ud.foodMixer) return;
	if (ud.fainted) {
		ud.foodLastMs = elapsedMs;
		// 2026/12/24 修正: ひんし中もクリップは止めたまま、ファイターの拳の
		// 復帰だけは進める(突いた姿勢のまま固まらないように)。
		if (ud.fighterPunchBones) returnFighterPunchPose(model, elapsedMs);
		return;
	}
	const played = ud.foodPlayedFor || (ud.foodPlayedFor = {});
	const trigger = (anim, kind) => {
		if (!anim || typeof anim.start !== "number") return;
		if (played[kind] === anim.start) return;
		played[kind] = anim.start;
		playFoodMonsterClip(model, kind, typeof anim.duration === "number" ? anim.duration : undefined);
	};
	// 2026/12/16: ボスの最後のセリフ中(hold)は死亡クリップを始めない。倒れ始めてから流す
	if (!(ud.defeatAnim && ud.defeatAnim.phase === "hold")) trigger(ud.defeatAnim, "death");
	if (!ud.defeatAnim) {
		trigger(ud.atkAnim, "attack");
		// 2026/12/16 モーション点検loop12: 攻撃中に被弾クリップへ置き換えると、
		// 被弾が終わっても攻撃クリップへ戻らず待機になって攻撃の山が消えていた。
		// 攻撃の残り時間がある間は被弾クリップを出さない(体の被弾反応は外側で出る)。
		const atk = ud.atkAnim;
		const atkActive = !!(atk && typeof atk.start === "number" && elapsedMs < atk.start + (typeof atk.duration === "number" && atk.duration > 0 ? atk.duration : 1150));
		if (atkActive && ud.hitAnim && typeof ud.hitAnim.start === "number") {
			played.hit = ud.hitAnim.start;
		} else {
			trigger(ud.hitAnim, "hit");
		}
		if (ud.victoryAnim && played.joy !== ud.victoryAnim.start) {
			played.joy = ud.victoryAnim.start;
			playFoodMonsterClip(model, "joy");
		}
	}
	// クリップ1本素材の再生速度を外側モーション終了後に戻す
	if (typeof ud.foodSpeedRestoreMs === "number" && elapsedMs >= ud.foodSpeedRestoreMs) {
		if (ud.foodCurrent) ud.foodCurrent.timeScale = 1;
		ud.foodSpeedRestoreMs = undefined;
	}
	const last = typeof ud.foodLastMs === "number" ? ud.foodLastMs : elapsedMs;
	ud.foodLastMs = elapsedMs;
	const dt = Math.min(.1, Math.max(0, (elapsedMs - last) / 1e3));
	ud.foodMixer.update(dt);
	// ファイター系の拳はミキサーの後で重ねる(先だと内蔵クリップに上書きされる)
	if (ud.fighterPunchBones) applyFighterPunchOverlay(model, elapsedMs);
	// ジンジャーの頭向きもミキサーの後で弱める(待機クリップ中だけ)
	if (ud.gingerHeadBones) applyGingerHeadDamp(model);
}
/**
* ENEMY_TYPES の生成関数を素材モデルへ差し替える。
* 読み込みが間に合わない・失敗したときは元の手組み生成関数へ戻る。
* 進化形も同じ素材の姿のまま使う(2026/12/21)。
*/
function installFoodMonsterModels() {
	const types = typeof ENEMY_TYPES !== "undefined" && Array.isArray(ENEMY_TYPES) ? ENEMY_TYPES : [];
	types.forEach((t) => {
		const swap = t && FOOD_MONSTER_BY_NAME[t.name];
		if (!swap) return;
		if (swap.build && typeof t.build === "function" && !t.build.__foodMonster) {
			const original = t.build;
			const key = swap.build;
			const wrapped = function(...args) {
				const model = buildFoodMonsterModel(key);
				if (model) return model;
				const fallback = original.apply(this, args);
				// 2026/12/16 追加: 素材読み込み前の手組み姿で撮ったカード画像を
				// キャッシュに固定しないための目印(party.ts が見る)。
				if (fallback && fallback.userData) fallback.userData.assetFallbackPending = "food:" + key;
				return fallback;
			};
			wrapped.__foodMonster = key;
			t.build = wrapped;
		}
		if (swap.evolvedBuild && typeof t.evolvedBuild === "function" && !t.evolvedBuild.__foodMonster) {
			const original = t.evolvedBuild;
			const key = swap.evolvedBuild;
			const wrapped = function(...args) {
				const model = buildFoodMonsterModel(key);
				if (!model) {
					const fallback = original.apply(this, args);
					if (fallback && fallback.userData) fallback.userData.assetFallbackPending = "food:" + key;
					return fallback;
				}
				// 2026/12/21: ライブラリ素材の進化形にもオーラ輪を足さず、素材の姿のまま使う。
				return model;
			};
			wrapped.__foodMonster = key;
			t.evolvedBuild = wrapped;
		}
	});
}
window.FOOD_MONSTER_DEFS = FOOD_MONSTER_DEFS;
window.FOOD_MONSTER_BY_NAME = FOOD_MONSTER_BY_NAME;
window.loadFoodMonsterAsset = loadFoodMonsterAsset;
window.isFoodMonsterAssetReady = isFoodMonsterAssetReady;
window.buildFoodMonsterModel = buildFoodMonsterModel;
window.playFoodMonsterClip = playFoodMonsterClip;
window.updateFoodMonsterMixer = updateFoodMonsterMixer;
window.applyGingerHeadDamp = applyGingerHeadDamp;
window.fighterPunchPose = fighterPunchPose;
window.installFoodMonsterModels = installFoodMonsterModels;
installFoodMonsterModels();
