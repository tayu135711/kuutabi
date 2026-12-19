const FOOD_MONSTER_DEFS = {
	mushnub: {
		url: "images/models/food-monsters/mushnub.glb",
		height: 1.5,
		idle: "Idle",
		attack: "Bite_Front",
		hit: "HitRecieve",
		death: "Death",
		joy: "Dance"
	},
	mushroomKing: {
		url: "images/models/food-monsters/mushroom-king.glb",
		height: 1.7,
		idle: "Idle",
		attack: "Punch",
		hit: "HitReact",
		death: "Death",
		joy: "Wave"
	},
	mushnubEvolved: {
		url: "images/models/food-monsters/mushnub-evolved.glb",
		height: 1.3,
		idle: "Idle",
		attack: "Bite_Front",
		hit: "HitRecieve",
		death: "Death",
		joy: "Dance"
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
			-.1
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
			-.06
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
			-.38,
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
			-.06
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
			-.05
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
			-.12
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
		visualSize: [
			3.13,
			2.31,
			1.54,
			-.08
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
		joy: "Swag"
	},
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
				-.15,
				3.3,
				-.6
			],
			size: [
				1.15,
				2.2,
				1.2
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
		joy: "ArmatureAction.001"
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
	// 2026/12/19 ライブラリ素材ボス8体(進化形は同じ素材+オーラ輪)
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
			// 2026/12/19: にんじんナイトは鎧が黒く沈んで見えないため明るく戻す
			if (key === "carrotKnight") {
				(Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
					if (m.color && typeof m.color.setRGB === "function") m.color.setRGB(3.2, 2.9, 2.5);
					if (m.emissive && typeof m.emissive.setRGB === "function") m.emissive.setRGB(.38, .2, .07);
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
/** 骨付きニワトリ番長(進化形)の骨。頭の横に斜めに添える。 */
function addChickenBone(g) {
	const boneMat = new THREE.MeshStandardMaterial({
		color: 0xf7f1de,
		flatShading: true,
		roughness: .6
	});
	const bone = new THREE.Group();
	const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .34, 8), boneMat);
	shaft.userData.skipCharacterPolish = true;
	bone.add(shaft);
	[-.17, .17].forEach((ey) => {
		[-.045, .045].forEach((ex) => {
			const knob = new THREE.Mesh(new THREE.SphereGeometry(.055, 10, 8), boneMat);
			knob.position.set(ex, ey, 0);
			knob.userData.skipCharacterPolish = true;
			bone.add(knob);
		});
	});
	bone.position.set(.42, .82, .12);
	bone.rotation.z = -.7;
	bone.userData.banchoProp = "bone";
	g.add(bone);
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
			depth: def.visualSize[2],
			bottom: def.visualSize[3],
			centerX: def.visualSize[4] || 0
		};
	}
	// 手足の自動追加(ensureModelArmNodes)を防ぐ。素材の骨があればそれを指す。
	const bone = (name) => root.getObjectByName(name) || null;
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
	const mixer = new THREE.AnimationMixer(root);
	const actions = {};
	slot.clips.forEach((clip) => {
		actions[clip.name] = mixer.clipAction(clip);
	});
	g.userData.foodMixer = mixer;
	g.userData.foodActions = actions;
	g.userData.foodCurrent = null;
	g.userData.foodPlayedFor = {};
	playFoodMonsterClip(g, "idle");
	return g;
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
		const idle = ud.foodActions[def.idle];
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
}
/**
* ENEMY_TYPES の生成関数を素材モデルへ差し替える。
* 読み込みが間に合わない・失敗したときは元の手組み生成関数へ戻る。
* ニワトリ番長の進化形は同じ素材にオーラを足して差別化する。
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
				if (typeof addAuraRing === "function") addAuraRing(model, 0xffd9a0, .02, .85);
				if (key === "chickenBlob") addChickenBone(model);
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
window.installFoodMonsterModels = installFoodMonsterModels;
installFoodMonsterModels();
