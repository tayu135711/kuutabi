/**
* 主人公の3Dモデル — 自作GLB「ちびおぼっちゃま / ちび女子高生」(2026/12/28 kani指示で組み込み)
*
* Kenney「Blocky Characters」主人公を、表情モーフ8種・モーション20本付きの
* 自作男女GLBへ置き換える。ファイル名・公開API(buildBlockyHeroModel 等)は
* 既存呼び出し側との互換のためそのまま残す。
*
* ・見た目選択6種とセーブ skin 値 a〜r は壊さない。読み替え:
*     e = ちび女子高生 / それ以外 = ちびおぼっちゃま(服の色違い)
*   選択画面の6種は d(黄・既定) e(女子高生) a(茶) m(緑) n(赤) b(青)。
* ・装備レア度1〜5の服替えは、絵の差し替えから服の色替えへ読み替える。
*   数値・報酬・解放・セーブ形式は変えない。
* ・村人NPCは従来どおり Kenney 素材を使う(opts.villager)。素材は消さない。
* ・読み込み失敗時は buildBlockyHeroModel が null を返し、従来モデルで続く。
*
* 配置: images/models/hero/hero-a.glb.b64 / hero-b.glb.b64 (軽量化版 約25k/31k三角形、base64)
*/
const HERO_GLB_URLS = {
	a: "images/models/hero/hero-a.glb.b64",
	b: "images/models/hero/hero-b.glb.b64"
};
const VILLAGER_GLB_URL = "images/models/blocky/character-e.glb";
const BLOCKY_HERO_HEIGHT = 1.715;
const USE_BLOCKY_HERO_DEFAULT = true;
const BLOCKY_DEFAULT_SKIN = "d";
const BLOCKY_SKINS = [
	{
		id: "a",
		label: "おぼっちゃま・茶"
	},
	{
		id: "b",
		label: "おぼっちゃま・青"
	},
	{
		id: "c",
		label: "緑Tシャツの人"
	},
	{
		id: "d",
		label: "ちびおぼっちゃま"
	},
	{
		id: "e",
		label: "ちび女子高生"
	},
	{
		id: "f",
		label: "緑シャツの青年"
	},
	{
		id: "g",
		label: "赤いロボ"
	},
	{
		id: "h",
		label: "紫のロボ"
	},
	{
		id: "i",
		label: "はかせ"
	},
	{
		id: "j",
		label: "おまわりさん"
	},
	{
		id: "k",
		label: "赤いシャツの人"
	},
	{
		id: "l",
		label: "緑のゾンビ"
	},
	{
		id: "m",
		label: "おぼっちゃま・緑"
	},
	{
		id: "n",
		label: "おぼっちゃま・赤"
	},
	{
		id: "o",
		label: "緑の怪物"
	},
	{
		id: "p",
		label: "青いベストの人"
	},
	{
		id: "q",
		label: "スーツの人"
	},
	{
		id: "r",
		label: "黒い忍者"
	}
];
const BLOCKY_PLAYER_SKIN_IDS = [
	"d",
	"e",
	"a",
	"m",
	"n",
	"b"
];
const BLOCKY_PLAYER_SKINS = BLOCKY_SKINS.filter((s) => BLOCKY_PLAYER_SKIN_IDS.indexOf(s.id) !== -1);
function sanitizeBlockySkin(v) {
	return typeof v === "string" && /^[a-r]$/.test(v) ? v : BLOCKY_DEFAULT_SKIN;
}
/** skin → 自作GLBの男女と服の色。e だけ女子高生、それ以外はおぼっちゃま */
const HERO_SKIN_STYLE = {
	d: {
		model: "a",
		cloth: null
	},
	e: {
		model: "b",
		cloth: null
	},
	a: {
		model: "a",
		cloth: 0xb08968
	},
	m: {
		model: "a",
		cloth: 8368233
	},
	n: {
		model: "a",
		cloth: 0xd96c5f
	},
	b: {
		model: "a",
		cloth: 7114431
	}
};
function heroStyleForSkin(skin) {
	return HERO_SKIN_STYLE[skin] || {
		model: skin === "e" ? "b" : "a",
		cloth: null
	};
}
/** 装備レア度→服の色(旧: 絵の差し替え c/p/j/q/d) */
const HERO_OUTFIT_TINT = {
	1: 9420655,
	2: 7114431,
	3: 4872842,
	4: 3817290,
	5: 0xf2c94c
};
const BLOCKY_OUTFIT_BY_RARITY = {
	body: {
		1: "c",
		2: "p",
		3: "j",
		4: "q",
		5: "d"
	},
	legs: {
		1: "f",
		2: "p",
		3: "j",
		4: "q",
		5: "d"
	}
};
function blockyOutfitParts(fighter) {
	const base = sanitizeBlockySkin(fighter && fighter.skin);
	const eq = fighter && fighter.equips || {};
	const pick = (slot, table) => {
		const item = eq[slot];
		const rarity = item ? Number(item.rarity) : 0;
		return rarity >= 1 && rarity <= 5 && table[Math.round(rarity)] ? table[Math.round(rarity)] : base;
	};
	return {
		head: base,
		body: pick("服", BLOCKY_OUTFIT_BY_RARITY.body),
		legs: pick("足", BLOCKY_OUTFIT_BY_RARITY.legs)
	};
}
function getBlockyEquipLookLabel(part, rarity) {
	if (!isBlockyHeroEnabled()) return "";
	const names = {
		1: "若葉いろ",
		2: "青いベストいろ",
		3: "制服いろ",
		4: "スーツいろ",
		5: "かがやく金いろ"
	};
	return part === "服" || part === "足" ? names[Math.round(rarity)] || "" : "";
}
/**
* 歩き/走りの前のめり補正(2027/01/02 撮影比較で確定)。
* GLBクリップの胴ピッチ累積が歩き平均約18°・走り約35°と常時ほぼ一定で、
* 首・頭の相殺を入れても頭が歩き約10°・走り約17°前へ倒れていた。
* spineボーンへ逆ピッチを焼き込むと、歩き-9°で胸約8°/頭約1°、
* 走り-14°で胸約19°/頭約3°になり、走りの前傾(急いでいる感じ)は残る。
* -16°では頭約1°まで起きて走りの勢いが薄れるため-14°止まりにした。
* hipsやモデル全体へ当てると脚・足裏まで傾くためspine一括。
* 待機(最大約3.6°)と攻撃(最大約7.7°)は補正しない。
* 証拠: kuutabi-impl/hero-lean-evidence/ のシート0〜4。
* 毎フレーム骨を回す方式は、spineトラックの無い攻撃クリップで
* 補正が積み上がるため使わない。読み込み時にトラックへ一度だけ焼く。
*/
const HERO_LEAN_CORRECTION_DEG = {
	walk: -9,
	run: -14
};
function applyHeroLeanCorrection(clips) {
	(clips || []).forEach((clip) => {
		const deg = HERO_LEAN_CORRECTION_DEG[clip.name];
		if (!deg || clip.__leanCorrected) return;
		const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), deg * Math.PI / 180);
		(clip.tracks || []).forEach((track) => {
			if (track.name !== "spine.quaternion" || !track.values) return;
			const v = track.values;
			const tmp = new THREE.Quaternion();
			for (let i = 0; i + 3 < v.length; i += 4) {
				tmp.fromArray(v, i);
				tmp.premultiply(q);
				tmp.toArray(v, i);
			}
		});
		clip.__leanCorrected = true;
	});
}
const heroSlots = {
	a: {
		scene: null,
		clips: [],
		loading: false,
		failed: false,
		promise: null
	},
	b: {
		scene: null,
		clips: [],
		loading: false,
		failed: false,
		promise: null
	},
	villager: {
		scene: null,
		clips: [],
		loading: false,
		failed: false,
		promise: null
	}
};
function loadGlbSlot(key, url) {
	const slot = heroSlots[key];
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
			const onLoad = (gltf) => {
				try {
					if (!gltf || !gltf.scene) {
						slot.failed = true;
						slot.loading = false;
						resolve(false);
						return;
					}
					slot.scene = gltf.scene;
					slot.clips = gltf.animations || [];
					if (key !== "villager") {
						try {
							applyHeroLeanCorrection(slot.clips);
						} catch (_e) {}
					}
					slot.loading = false;
					resolve(true);
					if (key !== "villager") {
						try {
							applyBlockyHeroToPlayers();
						} catch (_e) {}
					}
				} catch (_e) {
					slot.scene = null;
					slot.failed = true;
					slot.loading = false;
					resolve(false);
				}
			};
			const onError = () => {
				slot.failed = true;
				slot.loading = false;
				resolve(false);
			};
			const loader = new THREE.GLTFLoader();
			if (url.endsWith(".b64")) {
				fetch(url).then((r) => {
					if (!r.ok) throw new Error(String(r.status));
					return r.text();
				}).then((text) => {
					const bin = atob(text.replace(/\s/g, ""));
					const buf = new Uint8Array(bin.length);
					for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
					loader.parse(buf.buffer, "", onLoad, onError);
				}).catch(onError);
			} else {
				loader.load(url, onLoad, undefined, onError);
			}
		} catch (_e) {
			slot.failed = true;
			slot.loading = false;
			resolve(false);
		}
	});
	return slot.promise;
}
function loadBlockyHeroAssets() {
	return Promise.all([
		loadGlbSlot("a", HERO_GLB_URLS.a),
		loadGlbSlot("b", HERO_GLB_URLS.b),
		loadGlbSlot("villager", VILLAGER_GLB_URL)
	]).then((r) => r[0] || r[1]);
}
function isBlockyHeroAssetReady() {
	return !!(heroSlots.a.scene || heroSlots.b.scene);
}
function isBlockyHeroAssetPending() {
	const flag = window.USE_BLOCKY_HERO;
	const enabled = flag === undefined ? USE_BLOCKY_HERO_DEFAULT : !!flag;
	return enabled && !isBlockyHeroAssetReady() && !(heroSlots.a.failed && heroSlots.b.failed);
}
if (typeof window !== "undefined") window.isBlockyHeroAssetPending = isBlockyHeroAssetPending;
function isBlockyHeroEnabled() {
	const flag = window.USE_BLOCKY_HERO;
	return (flag === undefined ? USE_BLOCKY_HERO_DEFAULT : !!flag) && isBlockyHeroAssetReady();
}
function applyBlockyHeroToPlayers() {
	if (!isBlockyHeroEnabled()) return;
	const trainer = window.TRAINER;
	if (trainer) {
		trainer._iconUrl = undefined;
		trainer._portraitUrl = null;
		trainer._statusPreviewUrl = null;
	}
	if (typeof window.refreshPlayerFieldModel === "function") window.refreshPlayerFieldModel();
}
/** 骨つきモデルを骨ごと複製する(models-takeo-glb.ts と同じ方式) */
function cloneHeroScene(scene) {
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
		if (o && o.isMesh && o.material) {
			o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
			o.castShadow = true;
			o.receiveShadow = true;
			o.frustumCulled = false;
			// 輪郭線(enhanceCharacterModel)は骨なし複製で bind pose の塊になり、
			// 白い球のような余分な手足に見えるため付けない(2026/12/29 kani実機指摘)
			o.userData.skipCharacterPolish = true;
		}
	});
	return clone;
}
/**
* 服の色替え。ジャケット/ブレザー本体は body 材質の頂点色塗りなので、
* cloth / clothDk 材質の掛け替えだけでは本体の色が変わらない(QA確定バグ)。
* body 頂点色のうち「元の服色」に近い頂点だけを目標色へ寄せて再塗装する。
* 肌・髪・エプロン・シャツ・靴・ズボンは色条件と高さ条件で巻き込まない。
* 元色は生成器の cloth 値(男性 0xd8b45e 黄 / 女性 0x36426e 紺)の線形値。
*/
const HERO_CLOTH_BASE = {
	a: {
		r: .7,
		g: .47,
		b: .11
	},
	b: {
		r: .036,
		g: .056,
		b: .16
	}
};
function isHeroClothVertex(model, r, g, b, y) {
	if (y > 1.24) return false;
	if (model === "b") {
		// 紺ブレザー: 青が赤・緑より明確に強く、全体に暗い。肌・髪・靴は除外される
		return b > r + .035 && b > g + .025 && r < .16 && b < .34;
	}
	// 黄ジャケット: 赤と緑が高く青が低い。肌(青が高い)・ズボン(暗い紺)は除外される
	return r > .38 && g > .24 && b < .2 && r > b + .3;
}
function tintHeroCloth(root, hex, model) {
	if (hex === null || hex === undefined) return;
	const target = new THREE.Color(hex);
	const base = HERO_CLOTH_BASE[model] || HERO_CLOTH_BASE.a;
	const baseLum = Math.max(.05, .2126 * base.r + .7152 * base.g + .0722 * base.b);
	root.traverse((o) => {
		if (!o.isMesh || !o.material) return;
		const mats = Array.isArray(o.material) ? o.material : [o.material];
		mats.forEach((m) => {
			if (m.name === "cloth") m.color.setHex(hex);
			else if (m.name === "clothDk") m.color.setHex(hex).multiplyScalar(.72);
		});
		// body 材質の服頂点を再塗装する。顔(モーフ付き)は対象外
		const isBody = mats.some((m) => m.name === "body");
		const geo = o.geometry;
		if (!isBody || !geo || !geo.attributes || !geo.attributes.color || !geo.attributes.position) return;
		if (geo.morphAttributes && geo.morphAttributes.position && geo.morphAttributes.position.length) return;
		o.geometry = geo.clone();
		const pos = o.geometry.attributes.position;
		const col = o.geometry.attributes.color;
		// COLOR_0 は normalized ubyte の場合があり、その場合 getX は 0..255 を返す
		const cs = col.normalized && col.array && col.array.BYTES_PER_ELEMENT === 1 ? 255 : 1;
		for (let i = 0; i < col.count; i++) {
			const r = col.getX(i) / cs, g = col.getY(i) / cs, b = col.getZ(i) / cs;
			if (!isHeroClothVertex(model, r, g, b, pos.getY(i))) continue;
			// 元の陰影(明暗)を保ったまま色相だけ目標色へ寄せる
			const lum = .2126 * r + .7152 * g + .0722 * b;
			const k = Math.max(.25, Math.min(1.6, lum / baseLum));
			col.setXYZ(i, Math.min(1, target.r * k) * cs, Math.min(1, target.g * k) * cs, Math.min(1, target.b * k) * cs);
		}
		col.needsUpdate = true;
	});
}
function buildBlockyHeroModel(opts) {
	const flag = window.USE_BLOCKY_HERO;
	if (!(flag === undefined ? USE_BLOCKY_HERO_DEFAULT : !!flag)) return null;
	const skin = sanitizeBlockySkin(opts && opts.fighter && opts.fighter.skin || opts && opts.skin);
	const isVillager = !!(opts && opts.villager);
	const style = heroStyleForSkin(skin);
	const slot = isVillager ? heroSlots.villager : heroSlots[style.model].scene ? heroSlots[style.model] : heroSlots.a.scene ? heroSlots.a : heroSlots.b;
	if (!slot.scene) return null;
	const root = cloneHeroScene(slot.scene);
	const rawBox = new THREE.Box3().setFromObject(root);
	const rawHeight = rawBox.max.y - rawBox.min.y;
	if (Number.isFinite(rawHeight) && rawHeight > .1) root.scale.multiplyScalar(BLOCKY_HERO_HEIGHT / rawHeight);
	const g = new THREE.Group();
	g.add(root);
	// GLTFLoader は骨名の '.' を落とす(upperArm.L→upperArmL)ため、
	// そのまま引くと armL/armR/legL/legR が null になり外側モーションが効かない
	// (models-takeo-glb.ts と同じ引き方)。
	const bone = (name) => {
		const direct = root.getObjectByName(name) || root.getObjectByName(name.replace(/[.\s]/g, ""));
		if (direct) return direct;
		let found = null;
		root.traverse((o) => {
			if (!found && o && o.isBone && o.name.replace(/[.\s]/g, "") === name.replace(/[.\s]/g, "")) found = o;
		});
		return found;
	};
	if (isVillager) {
		g.userData.head = bone("head");
		g.userData.armL = bone("arm-left");
		g.userData.armR = bone("arm-right");
		g.userData.legL = bone("leg-left");
		g.userData.legR = bone("leg-right");
		g.userData.torso = bone("torso");
	} else {
		g.userData.head = bone("head");
		g.userData.armL = bone("upperArm.L");
		g.userData.armR = bone("upperArm.R");
		g.userData.legL = bone("thigh.L");
		g.userData.legR = bone("thigh.R");
		g.userData.torso = bone("chest");
		// 装備レア度の服色 > 見た目の服色
		const eq = opts && opts.fighter && opts.fighter.equips || {};
		const rarity = eq["服"] ? Math.round(Number(eq["服"].rarity)) : 0;
		tintHeroCloth(root, rarity >= 1 && rarity <= 5 ? HERO_OUTFIT_TINT[rarity] : style.cloth, style.model);
	}
	g.userData.headGroup = g.userData.head;
	if (!isVillager) {
		// 2026/12/29 kani実機指摘「装備の見た目もおかしい」: 頭ボーン配下には
		// ジオメトリが無く(スキンメッシュは兄弟)、Box3.setFromObject(head)が
		// 空箱になるため、帽子が頭頂の上・後ろへ浮いて置かれていた。
		// 頭+髪プリミティブ(body材質・モーフなし・下端が首より上)の実寸箱を
		// モデル座標で渡し、装備配置はこれを基準にする。
		const s = root.scale.x;
		const headBoxes = [];
		root.traverse((o) => {
			if (!o.isMesh || !o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) return;
			const mats = Array.isArray(o.material) ? o.material : [o.material];
			if (!mats.some((m) => m.name === "body")) return;
			if (o.geometry.morphAttributes && o.geometry.morphAttributes.position && o.geometry.morphAttributes.position.length) return;
			o.geometry.computeBoundingBox();
			const bb = o.geometry.boundingBox;
			// 体(上端1.25)・手(上端0.65)を除き、頭と髪(上端1.66以上)だけ残す。
			// 女子高生のロングヘアは下端0.79まで伸びるため下端では切らない。
			if (!bb || bb.max.y < 1.55 || bb.min.y < .7) return;
			const scaled = bb.clone();
			scaled.min.multiplyScalar(s);
			scaled.max.multiplyScalar(s);
			headBoxes.push(scaled);
		});
		if (headBoxes.length) {
			// 横幅と中心は頭そのもの(いちばん細い箱)、上端は髪のてっぺんを使う。
			// ロングヘアの背中パネルで幅と中心が後ろへ引っ張られないようにする。
			const hb = headBoxes.reduce((a, b) => b.max.x - b.min.x < a.max.x - a.min.x ? b : a).clone();
			hb.max.y = Math.max(...headBoxes.map((b) => b.max.y));
			g.userData.equipHeadBox = hb;
		}
	}
	g.userData.isBlockyHero = true;
	g.userData.isCustomHero = !isVillager;
	g.userData.equipScarfFrac = .6;
	g.userData.cineUseHeadNode = true;
	const mixer = new THREE.AnimationMixer(root);
	const actions = {};
	slot.clips.forEach((clip) => {
		actions[clip.name] = mixer.clipAction(clip);
	});
	g.userData.blockyMixer = mixer;
	g.userData.blockyActions = actions;
	const rootNode = g.getObjectByName("root");
	if (rootNode) g.userData.blockyRootRest = {
		pos: rootNode.position.clone(),
		quat: rootNode.quaternion.clone()
	};
	g.userData.blockyCurrent = null;
	playBlockyHeroClip(g, "idle", { loop: true });
	g.userData.blockySkin = skin;
	g.userData.blockyParts = blockyOutfitParts({
		skin,
		equips: opts && opts.fighter ? opts.fighter.equips : undefined
	});
	return g;
}
function playBlockyHeroClip(model, name, opts = {}) {
	const ud = model && model.userData;
	if (!ud || !ud.blockyMixer || !ud.blockyActions) return;
	const next = ud.blockyActions[name];
	if (!next) return;
	if (ud.blockyFinishedListener) {
		ud.blockyMixer.removeEventListener("finished", ud.blockyFinishedListener);
		ud.blockyFinishedListener = null;
	}
	const prev = ud.blockyCurrent;
	if (prev === next && (opts.loop || opts.hold)) return;
	next.reset();
	next.enabled = true;
	const clipDur = next.getClip ? next.getClip().duration : 0;
	next.timeScale = opts.durationMs && opts.durationMs > 0 && clipDur > 0 ? Math.max(.2, Math.min(2.5, clipDur / (opts.durationMs / 1e3))) : 1;
	if (opts.loop) next.setLoop(THREE.LoopRepeat, Infinity);
	else {
		next.setLoop(THREE.LoopOnce, 1);
		next.clampWhenFinished = true;
	}
	if (prev && prev !== next) next.crossFadeFrom(prev, .08, false);
	next.play();
	ud.blockyCurrent = next;
	if (!opts.loop && !opts.hold) {
		const idle = ud.blockyActions["idle"];
		const mixer = ud.blockyMixer;
		const onFinished = (e) => {
			if (e.action !== next) return;
			mixer.removeEventListener("finished", onFinished);
			if (ud.blockyFinishedListener === onFinished) ud.blockyFinishedListener = null;
			if (idle && ud.blockyCurrent === next) {
				idle.reset();
				idle.enabled = true;
				idle.timeScale = 1;
				idle.setLoop(THREE.LoopRepeat, Infinity);
				idle.crossFadeFrom(next, .12, false);
				idle.play();
				ud.blockyCurrent = idle;
			}
		};
		ud.blockyFinishedListener = onFinished;
		mixer.addEventListener("finished", onFinished);
	}
}
function applyBlockyHeroDieFinalPose(model) {
	const ud = model && model.userData;
	if (!ud || !ud.blockyMixer || !ud.blockyActions) return;
	const die = ud.blockyActions["die"];
	if (!die || ud.blockyCurrent === die) return;
	if (ud.blockyFinishedListener) {
		ud.blockyMixer.removeEventListener("finished", ud.blockyFinishedListener);
		ud.blockyFinishedListener = null;
	}
	Object.keys(ud.blockyActions).forEach((k) => {
		const action = ud.blockyActions[k];
		if (action !== die && typeof action.stop === "function") action.stop();
	});
	die.reset();
	die.enabled = true;
	die.timeScale = 1;
	die.setLoop(THREE.LoopOnce, 1);
	die.clampWhenFinished = true;
	const clip = typeof die.getClip === "function" ? die.getClip() : null;
	const duration = clip && typeof clip.duration === "number" ? clip.duration : 0;
	if (duration > 0) die.time = duration;
	die.play();
	ud.blockyCurrent = die;
	ud.blockyMixer.update(0);
}
const BLOCKY_HERO_ROD_POS = {
	x: .38,
	y: .22,
	z: .1
};
function resetBlockyHeroPose(model) {
	const ud = model && model.userData;
	if (!ud || !ud.blockyMixer) return;
	const rootNode = model.getObjectByName("root");
	const rest = ud.blockyRootRest;
	Object.keys(ud.blockyActions || {}).forEach((k) => {
		if (k !== "idle" && ud.blockyActions[k].isRunning()) ud.blockyActions[k].stop();
	});
	if (rootNode && rest) {
		rootNode.position.copy(rest.pos);
		rootNode.quaternion.copy(rest.quat);
	}
	ud.blockyCurrent = null;
	playBlockyHeroClip(model, "idle", { loop: true });
}
function updateBlockyHeroMixer(model, elapsedMs) {
	const ud = model && model.userData;
	if (!ud || !ud.blockyMixer) return;
	if (ud.blockyMixerPaused) {
		ud.blockyLastMs = elapsedMs;
		return;
	}
	const last = typeof ud.blockyLastMs === "number" ? ud.blockyLastMs : elapsedMs;
	ud.blockyLastMs = elapsedMs;
	const dt = Math.min(.1, Math.max(0, (elapsedMs - last) / 1e3));
	ud.blockyMixer.update(dt);
}
/* 旧API互換: 絵の読み込み・部品貼り替え・小物は自作GLBでは不要 */
function loadBlockySkinTexture(_skin) {
	return loadBlockyHeroAssets().then(() => null);
}
function applyBlockyParts(model, parts) {
	if (!model || !model.userData) return;
	model.userData.blockyParts = {
		head: sanitizeBlockySkin(parts.head ?? model.userData.blockySkin),
		body: sanitizeBlockySkin(parts.body ?? model.userData.blockySkin),
		legs: sanitizeBlockySkin(parts.legs ?? model.userData.blockySkin)
	};
}
function syncFoodHeroAccessories(_model, _fighter) {/* 衣装はGLBに内蔵 */}
function blockyStripHeadSway(clips) {
	return clips;
}
function isBlockySkinTone(r, g, b) {
	const max = Math.max(r, g, b), min = Math.min(r, g, b);
	if (max < 70) return false;
	const sat = (max - min) / max;
	return r >= g && g >= b && sat >= .18 && sat <= .62;
}
function blockyRecolorSkin(_pixels, _width, _rects, _from, _to, _distance) {
	return 0;
}
window.loadBlockyHeroAssets = loadBlockyHeroAssets;
window.buildBlockyHeroModel = buildBlockyHeroModel;
window.playBlockyHeroClip = playBlockyHeroClip;
window.applyBlockyHeroDieFinalPose = applyBlockyHeroDieFinalPose;
window.resetBlockyHeroPose = resetBlockyHeroPose;
window.updateBlockyHeroMixer = updateBlockyHeroMixer;
window.isBlockyHeroEnabled = isBlockyHeroEnabled;
window.isBlockyHeroAssetReady = isBlockyHeroAssetReady;
window.applyBlockyHeroToPlayers = applyBlockyHeroToPlayers;
window.BLOCKY_SKINS = BLOCKY_SKINS;
window.BLOCKY_PLAYER_SKINS = BLOCKY_PLAYER_SKINS;
window.sanitizeBlockySkin = sanitizeBlockySkin;
window.loadBlockySkinTexture = loadBlockySkinTexture;
window.applyBlockyParts = applyBlockyParts;
window.blockyRecolorSkin = blockyRecolorSkin;
window.blockyStripHeadSway = blockyStripHeadSway;
window.isBlockySkinTone = isBlockySkinTone;
window.blockyOutfitParts = blockyOutfitParts;
window.syncFoodHeroAccessories = syncFoodHeroAccessories;
window.getBlockyEquipLookLabel = getBlockyEquipLookLabel;
window.BLOCKY_OUTFIT_BY_RARITY = BLOCKY_OUTFIT_BY_RARITY;
window.BLOCKY_HERO_ROD_POS = BLOCKY_HERO_ROD_POS;
loadBlockyHeroAssets();
