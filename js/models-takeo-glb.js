/* =========================================================
models-takeo-glb.ts — 旧タケオ高品質化GLB（自作素材、2026/12/28）
配置: images/models/takeo/takeo.gltf
（39,849三角形・約1.35MB・34骨・モーション10本。2026/12/29両手握り再生成）
方針は models-food-glb.ts / models-food-monsters.ts と同じ:
・読み込み済みならGLBモデル、まだ/失敗なら手組みモデル(buildTakeoNPC)。
戦闘中に差し替えない。読み込み失敗時も手組みのまま。
・骨つき複製は SkeletonUtils が無いため骨の張り替えを自前で行う。
・ミキサー更新は updateCharacterPresentation から呼ぶ。
数値・報酬・解放・セーブは変えない。
========================================================= */
const TAKEO_GLB_URL = "images/models/takeo/takeo.gltf";
const takeoGlbSlot = {
	scene: null,
	clips: [],
	loading: false,
	failed: false,
	promise: null
};
const takeoPendingGroups = [];
/** 読み込み失敗が確定したら常駐差し替え予約を空にする(手組み姿で続ける) */
function failTakeoGlbLoad() {
	takeoGlbSlot.failed = true;
	takeoGlbSlot.loading = false;
	// 2026/12/29監査修正: 失敗前に作られた常駐の pending フラグも消す
	// (残ると常駐再構築チェックが毎回空振りし続ける。見た目は手組みで正しい)。
	for (const g of takeoPendingGroups) {
		if (g && g.userData) delete g.userData.assetFallbackPending;
	}
	takeoPendingGroups.length = 0;
}
function loadTakeoGlbAsset() {
	const slot = takeoGlbSlot;
	if (slot.scene) return Promise.resolve(true);
	if (slot.promise) return slot.promise;
	if (slot.failed) return Promise.resolve(false);
	if (typeof THREE === "undefined" || typeof THREE.GLTFLoader !== "function") {
		failTakeoGlbLoad();
		return Promise.resolve(false);
	}
	slot.loading = true;
	slot.promise = new Promise((resolve) => {
		try {
			const loader = new THREE.GLTFLoader();
			loader.load(TAKEO_GLB_URL, (gltf) => {
				try {
					if (!gltf || !gltf.scene) {
						failTakeoGlbLoad();
						resolve(false);
						return;
					}
					slot.scene = gltf.scene;
					slot.clips = gltf.animations || [];
					slot.loading = false;
					// 常駐個体（島NPC等）の手組み姿をGLBへ差し替える。
					// 2026/12/28監査修正: 戦闘中は差し替えない(龍・素材系と同じ)。
					// 戦闘が終わった後のフレームで flushTakeoPendingGroups が替える。
					flushTakeoPendingGroups();
					// 2026/12/29横展開修正: 到着前に開いた画面(図鑑・仲間・ログイン)の
					// 手組み姿画像を開きっぱなしでもGLB姿へ替えるため通知する。
					try {
						window.dispatchEvent(new CustomEvent("takeoGlbReady"));
					} catch (_e) {}
					resolve(true);
				} catch (err) {
					// 読み込み後の処理に失敗しても、未処理の例外で固まらず手組み姿のまま続ける
					console.warn("[takeo-glb] 読み込み後の処理に失敗：", TAKEO_GLB_URL, err);
					slot.scene = null;
					failTakeoGlbLoad();
					resolve(false);
				}
			}, undefined, () => {
				failTakeoGlbLoad();
				resolve(false);
			});
		} catch (_e) {
			failTakeoGlbLoad();
			resolve(false);
		}
	});
	return slot.promise;
}
function isTakeoGlbReady() {
	return !!takeoGlbSlot.scene;
}
function isTakeoGlbFailed() {
	return !!takeoGlbSlot.failed;
}
/** 読み込み済みで戦闘外のときだけ、常駐予約の手組み姿をGLBへ替える */
function flushTakeoPendingGroups() {
	if (!isTakeoGlbReady()) return;
	if (typeof window !== "undefined" && (window.battleState || window.isRoomBattlePresentationActive)) return;
	while (takeoPendingGroups.length) {
		const g = takeoPendingGroups.pop();
		try {
			swapTakeoGroupToGlb(g);
		} catch (_e) {}
	}
}
/** 骨つきモデルを骨ごと複製する（cloneFoodMonsterScene と同じ方式） */
function cloneTakeoGlbScene(scene) {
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
			// スキニングで実位置がジオメトリの外接球からずれるためカリングしない
			o.frustumCulled = false;
			o.userData.skipCharacterPolish = true;
			o.userData.equipAnchorIgnore = true;
		}
	});
	return clone;
}
/** 読み込み済みのときだけGLBモデルを返す。未読み込みならnull（手組みへ）。
*  apron=true はログインボーナス用前掛け版（2026/12/29 kani決定:
*  タンパク質・筋肉文脈を発酵・ぬか床へ読み替え）。
*  はっぴのオレンジをドスンの紺前掛け色へ替える。体型は通常版と同じ。 */
function buildTakeoGlbModel(opts) {
	if (!isTakeoGlbReady()) return null;
	const apron = !!opts?.apron;
	const root = cloneTakeoGlbScene(takeoGlbSlot.scene);
	// GLBは高さ約2.08・接地y≈0・正面+z。手組み版（高さ約2.0）とほぼ同じ寸法。
	if (apron) {
		root.scale.setScalar(.97);
		root.traverse((o) => {
			if (!o || !o.isMesh) return;
			// はっぴの陰影マテリアル(orangeDk)は紺前掛けの陰影色へ
			const mats = Array.isArray(o.material) ? o.material : [o.material];
			mats.forEach((mt) => {
				if (mt && mt.name === "orangeDk" && mt.color) mt.color.setHex(1911111);
			});
			// 本体は頂点カラー(Uint8 0-255)。はっぴのオレンジ
			// (r≈133,g≈69,b≈31。肌 r≈131,g≈90,b≈57 と g/r 比で分ける)だけ紺前掛け色へ。
			// ジオメトリは複製間で共有されるため、書き換える前に複製する。
			const colorAttr = o.geometry?.attributes?.color;
			if (!colorAttr) return;
			o.geometry = o.geometry.clone();
			const c = o.geometry.attributes.color;
			for (let i = 0; i < c.count; i++) {
				const r = c.getX(i);
				const g = c.getY(i);
				const b = c.getZ(i);
				if (r > 100 && g < r * .58 && b < r * .35) c.setXYZ(i, 39, 53, 94);
			}
			c.needsUpdate = true;
		});
	} else {
		root.scale.setScalar(.97);
	}
	const g = new THREE.Group();
	g.add(root);
	// 足元ソフトシャドウ（手組み版と同じ）
	const shadowMesh = new THREE.Mesh(new THREE.CircleGeometry(.38, 20), new THREE.MeshBasicMaterial({
		color: 1708560,
		transparent: true,
		opacity: .22,
		depthWrite: false
	}));
	shadowMesh.rotation.x = -Math.PI / 2;
	shadowMesh.position.set(0, .015, .02);
	shadowMesh.name = "ground-shadow";
	shadowMesh.userData.isGroundShadow = true;
	shadowMesh.userData.skipCharacterPolish = true;
	g.add(shadowMesh);
	// userData契約の互換（外側の腕振り・装備・戦闘モーション用）
	// 2026/12/28監査修正: GLTFLoader は骨名の '.' を落とす(upperArm.L→upperArmL)ため、
	// そのまま引くと armL/armR/legL/legR が全部ダミーになり外側モーションが効かなかった。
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
	g.userData.armL = bone("upperArm.L") || dummy();
	g.userData.armR = bone("upperArm.R") || dummy();
	g.userData.legL = bone("foot.L") || dummy();
	g.userData.legR = bone("foot.R") || dummy();
	g.userData.head = bone("head") || dummy();
	g.userData.headGroup = g.userData.head;
	g.userData.shadow = shadowMesh;
	g.userData.walkPhase = 0;
	g.userData.fishingRod = bone("propRod") || dummy();
	// 2026/12/29監査修正: 竿先は握り(propRod原点)ではなく竿の先端。
	// そのままだと一本釣りの糸が握りから出ていた。先端はbind頂点実測
	// (0.29,1.79,-0.42)から骨原点(0.50,0.68,-0.18)を引いた局所オフセット。
	const rodTip = new THREE.Object3D();
	rodTip.position.set(-.21, 1.11, -.24);
	g.userData.fishingRod.add(rodTip);
	g.userData.fishingRodTip = rodTip;
	g.userData.weaponMesh = g.userData.fishingRod;
	g.userData.weaponKind = "fishingRod";
	// 2026/12/29監査続き: 一本釣りの手の握り込み用に腕・手・指ボーンと基準姿勢を控える
	const armBones = (side) => {
		const upper = bone(`upperArm.${side}`);
		const fore = bone(`forearm.${side}`);
		const hand = bone(`hand.${side}`);
		const fingers = [
			"thumb",
			"index",
			"middle",
			"ring",
			"pinky"
		].map((f) => bone(`${f}.${side}`)).filter(Boolean);
		const base = (o) => o ? {
			pos: o.position.clone(),
			quat: o.quaternion.clone()
		} : null;
		return {
			upper,
			fore,
			hand,
			fingers,
			baseUpper: base(upper),
			baseFore: base(fore),
			baseHand: base(hand),
			baseFingers: fingers.map(base)
		};
	};
	g.userData.takeoArmBones = {
		L: armBones("L"),
		R: armBones("R")
	};
	g.userData.isApronTakeo = apron;
	g.userData.equipmentVisualsDisabled = true;
	g.userData.isTakeoGlb = true;
	// 2026/12/29横展開修正: 宣言値を実測bboxへ(幅・奥行き約3%過大とcenterZ欠落)
	g.userData.measuredSize = {
		width: 1.25,
		height: 2.02,
		depth: 1.1,
		bottom: 0,
		centerX: .03,
		centerZ: -.04
	};
	g.userData.setBlink = (_blink) => {/* 瞬きはidleクリップ内蔵 */};
	const mixer = new THREE.AnimationMixer(root);
	const actions = {};
	takeoGlbSlot.clips.forEach((clip) => {
		actions[clip.name] = mixer.clipAction(clip);
	});
	g.userData.takeoMixer = mixer;
	g.userData.takeoActions = actions;
	g.userData.takeoCurrent = null;
	playTakeoClip(g, "idle");
	mixer.update(0);
	return g;
}
function playTakeoClip(model, name) {
	const actions = model?.userData?.takeoActions;
	if (!actions || !actions[name]) return;
	const next = actions[name];
	const prevName = model.userData.takeoCurrent;
	if (prevName === name && next.isRunning()) return;
	const loop = name === "idle" || name === "walk" || name === "talk";
	next.reset();
	next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
	next.clampWhenFinished = !loop;
	next.fadeIn(.18);
	next.play();
	if (prevName && actions[prevName] && prevName !== name) actions[prevName].fadeOut(.18);
	model.userData.takeoCurrent = name;
}
/** 島・会話で使う一回きりジェスチャ（2026/12/29続き監査で配線）。
*  point=指さし / fishing=竿振り / wave=手振り。終わったら idle へ戻す。 */
const TAKEO_GESTURE_CLIPS = [
	"point",
	"fishing",
	"wave",
	"fishingGrip"
];
function isTakeoGesturePlaying(model) {
	const ud = model?.userData;
	if (!ud || !TAKEO_GESTURE_CLIPS.includes(ud.takeoCurrent)) return false;
	const action = ud.takeoActions?.[ud.takeoCurrent];
	if (!action) return false;
	const duration = action.getClip?.()?.duration ?? 0;
	return action.isRunning() || action.time < duration;
}
function updateTakeoMixer(model, elapsedMs) {
	const mixer = model?.userData?.takeoMixer;
	if (!mixer) return;
	const ud = model.userData;
	const last = ud.takeoMixerLastMs;
	ud.takeoMixerLastMs = elapsedMs;
	if (typeof last !== "number") return;
	// 2026/12/28監査修正: 戦闘の外側モーション(攻撃の腕・竿、被弾、防御等)は
	// 攻撃更新→共通表示の順で書かれるため、ミキサーを進めると idle クリップが
	// 骨を上書きして外側ポーズが消えていた。外側モーション中はミキサーを止め、
	// 終わったら idle へ戻す。攻撃時間・当たる瞬間・数値は変えない。
	// 2026/12/29横展開修正: overlay反応・かばう集合中も外側が腕ポーズを書くため止める。
	// ただし down/getup の遷移だけは overlay(復帰の濃さ戻し等)中でも進める
	// (止めると復帰450msと getup がずれる)。
	const outerBusy = ud.atkAnim || ud.hitAnim || ud.defendAnim || ud.victoryAnim || ud.counterAnim || ud.coverAnim || ud.coverGatherAnim || ud.settleAnim || ud.mimicAnim || ud.chargeStartAnim || ud.coopAnim || ud.enterAnim || ud.defeatAnim || (ud.overlayMotionCount || 0) > 0;
	const faintClipTransition = ud.fainted && ud.takeoCurrent !== "down" || !ud.fainted && (ud.takeoCurrent === "down" || ud.takeoCurrent === "getup");
	// 2026/12/29監査修正: getup中に攻撃・被弾が始まるとミキサーが進み続け
	// 外側の腕ポーズを消していた。遷移を進めてよいのは overlay のみ。
	const hardOuterBusy = ud.atkAnim || ud.hitAnim || ud.defendAnim || ud.victoryAnim || ud.counterAnim || ud.coverAnim || ud.coverGatherAnim || ud.settleAnim || ud.mimicAnim || ud.chargeStartAnim || ud.coopAnim || ud.enterAnim || ud.defeatAnim;
	if (hardOuterBusy) return;
	if (outerBusy && !faintClipTransition) return;
	// 戦闘不能は down、復帰は getup→idle(外側の倒れ姿勢と二重にしない)
	if (ud.fainted && ud.takeoCurrent !== "down") playTakeoClip(model, "down");
	else if (!ud.fainted && ud.takeoCurrent === "down") playTakeoClip(model, "getup");
	else if (!ud.fainted && ud.takeoCurrent === "getup") {
		const a = ud.takeoActions?.getup;
		if (a && a.time >= (a.getClip?.()?.duration ?? 0)) playTakeoClip(model, "idle");
	} else if (!ud.fainted && TAKEO_GESTURE_CLIPS.includes(ud.takeoCurrent) && !isTakeoGesturePlaying(model)) {
		// ジェスチャが終わったら待機へ戻す（決めポーズで固まらない）
		playTakeoClip(model, "idle");
	}
	const dt = Math.min(.1, Math.max(0, (elapsedMs - last) / 1e3));
	if (dt > 0) mixer.update(dt);
}
/** 常駐グループの中身を手組み姿からGLB姿へ差し替える（位置・回転・スケール維持） */
function swapTakeoGroupToGlb(group) {
	const glbModel = buildTakeoGlbModel();
	if (!glbModel || !group) return false;
	// 2026/12/29横展開修正: 後付けの子要素(追跡マーカー・頭上アイコン・盾・
	// オーラ・装備表示)は手組み姿の一部ではないため退避して再装着する。
	const ud = group.userData || {};
	const keepRefs = [
		ud.chaseMarker,
		ud.statusOverheadIcon,
		ud.defendFrontShield,
		ud.sakuramochiBuffAura,
		ud.emberSparkGroup,
		ud.characterPresentation && ud.characterPresentation.aura
	];
	const preserved = group.children.filter((c) => keepRefs.includes(c) || c.userData?.equipmentSlot || c.userData?.equipmentAura || c.userData?.isFootAuraRing || c.userData?.statusOverheadIcon);
	preserved.forEach((c) => group.remove(c));
	while (group.children.length) group.remove(group.children[0]);
	while (glbModel.children.length) group.add(glbModel.children[0]);
	preserved.forEach((c) => group.add(c));
	Object.assign(group.userData, glbModel.userData);
	delete group.userData.assetFallbackPending;
	// 手組み姿の手足を基準にした控えはGLB骨には合わないため消す
	// (残すと追従・住民・フィールド歩行が古い基準で骨を上書きする)。
	for (const key of Object.keys(group.userData)) {
		if (/^_follow.*Base/.test(key)) delete group.userData[key];
	}
	delete group.userData.islandLifeLimbBase;
	delete group.userData.fieldWalkLimbBase;
	delete group.userData._followClipState;
	delete group.userData._fieldClipState;
	delete group.userData.dialogueTalkAnim;
	delete group.userData.entranceLimbBase;
	if (typeof window.enhanceCharacterModel === "function") {
		try {
			window.enhanceCharacterModel(group, { outlineColor: 2957360 });
		} catch (_e) {}
	}
	return true;
}
/** buildTakeoNPC から呼ぶ: 未読み込みなら常駐差し替えを予約して読み込み開始 */
function registerTakeoPendingGroup(group) {
	if (isTakeoGlbReady()) {
		swapTakeoGroupToGlb(group);
		return;
	}
	// 2026/12/29監査修正: 失敗確定後は予約を積み続けない(手組み姿で確定)。
	if (takeoGlbSlot.failed) {
		if (group && group.userData) delete group.userData.assetFallbackPending;
		return;
	}
	takeoPendingGroups.push(group);
	loadTakeoGlbAsset();
}
/** 一本釣りの手の握り込み(2026/12/29監査続き)。
*  外側モーションの腕ポーズだけでは手が竿の握りから0.44〜0.85離れていた(実測)。
*  両手を竿軸上の握り位置へ二骨IKで寄せ、指を握り込む。amountは構え包絡
*  stance*(1-lift)。数値・報酬・解放・セーブには触れない見た目だけの処理。 */
function resetTakeoRodGrip(model) {
	const arms = model?.userData?.takeoArmBones;
	if (!arms) return;
	for (const side of ["L", "R"]) {
		const a = arms[side];
		if (!a) continue;
		if (a.upper && a.baseUpper) {
			a.upper.position.copy(a.baseUpper.pos);
			a.upper.quaternion.copy(a.baseUpper.quat);
		}
		if (a.fore && a.baseFore) a.fore.quaternion.copy(a.baseFore.quat);
		if (a.hand && a.baseHand) a.hand.quaternion.copy(a.baseHand.quat);
		a.fingers.forEach((f, i) => {
			if (a.baseFingers[i]) f.quaternion.copy(a.baseFingers[i].quat);
		});
	}
}
function applyTakeoRodGrip(model, amount) {
	const ud = model?.userData;
	const arms = ud?.takeoArmBones;
	if (!arms || !ud.fishingRod || !ud.fishingRodTip) return;
	const amt = Math.max(0, Math.min(1, amount));
	// 前腕・手・指は毎回基準へ戻してから解く(前フレームのIKが蓄積しないように)。
	// 上腕も基準姿勢からIK姿勢へ amount で寄せる(釣り上げで amount が下がれば戻る)。
	const startQuat = {};
	for (const side of ["L", "R"]) {
		const a = arms[side];
		if (!a || !a.upper) continue;
		startQuat[side] = a.baseUpper ? a.baseUpper.quat.clone() : a.upper.quaternion.clone();
		a.upper.quaternion.copy(startQuat[side]);
		if (a.baseUpper) a.upper.position.copy(a.baseUpper.pos);
		if (a.fore && a.baseFore) a.fore.quaternion.copy(a.baseFore.quat);
		if (a.hand && a.baseHand) a.hand.quaternion.copy(a.baseHand.quat);
		a.fingers.forEach((f, i) => {
			if (a.baseFingers[i]) f.quaternion.copy(a.baseFingers[i].quat);
		});
	}
	if (amt <= 0) return;
	// 2026/12/29両手握り: GLB再生成で腕を長く(届く範囲0.44→0.51)・袖を細くし、
	// 竿を体の前で斜めに構える専用fishingGripクリップを追加した。戦闘でも
	// 両手を竿軸上の握り位置へIKで寄せる。軸はbind頂点実測の竿尻
	// (骨局所-0.82,-0.16,-0.18)から竿先(-0.21,1.10,-0.24)への線。
	const rodButt = ud.fishingRod.localToWorld(new THREE.Vector3(-.82, -.16, -.18));
	const rodTip = new THREE.Vector3();
	ud.fishingRodTip.getWorldPosition(rodTip);
	const axis = rodTip.clone().sub(rodButt);
	if (axis.lengthSq() < 1e-6) return;
	const axisLen = axis.length();
	axis.normalize();
	const modelQuat = new THREE.Quaternion();
	model.getWorldQuaternion(modelQuat);
	const modelScale = new THREE.Vector3();
	model.getWorldScale(modelScale);
	// 肩を内側・前へ出す(肩甲骨の前方突出)。これがないと左手が中心の
	// 握りまで届かず、袖と胴に埋もれる。resetTakeoRodGripで基準へ戻る。
	for (const side of ["L", "R"]) {
		const a = arms[side];
		if (!a || !a.upper || !a.baseUpper) continue;
		const protModel = new THREE.Vector3(side === "L" ? .07 : -.07, 0, .09);
		const protWorld = protModel.applyQuaternion(modelQuat).multiplyScalar(modelScale.x);
		const parentQuat = new THREE.Quaternion();
		if (a.upper.parent) a.upper.parent.getWorldQuaternion(parentQuat);
		const parentScale = new THREE.Vector3();
		if (a.upper.parent) a.upper.parent.getWorldScale(parentScale);
		const protLocal = protWorld.applyQuaternion(parentQuat.invert()).divideScalar(Math.max(1e-6, parentScale.x));
		a.upper.position.copy(a.baseUpper.pos).add(protLocal.multiplyScalar(amt));
	}
	model.updateMatrixWorld(true);
	// 右手は握りの下側、左手は上側。間隔はモデル単位で0.28。
	const targets = {
		R: rodButt.clone().add(axis.clone().multiplyScalar(axisLen * .12)),
		L: rodButt.clone().add(axis.clone().multiplyScalar(axisLen * .32))
	};
	const aimBone = (boneObj, fromDir, toDir, blend) => {
		if (fromDir.lengthSq() < 1e-8 || toDir.lengthSq() < 1e-8) return;
		const delta = new THREE.Quaternion().setFromUnitVectors(fromDir.clone().normalize(), toDir.clone().normalize());
		const worldQuat = new THREE.Quaternion();
		boneObj.getWorldQuaternion(worldQuat);
		const parentQuat = new THREE.Quaternion();
		if (boneObj.parent) boneObj.parent.getWorldQuaternion(parentQuat);
		const ikLocal = parentQuat.clone().invert().multiply(delta).multiply(worldQuat);
		boneObj.quaternion.slerp(ikLocal, blend);
		model.updateMatrixWorld(true);
	};
	for (const side of ["L", "R"]) {
		const a = arms[side];
		if (!a || !a.upper || !a.fore || !a.hand) continue;
		const S = new THREE.Vector3();
		a.upper.getWorldPosition(S);
		const E = new THREE.Vector3();
		a.fore.getWorldPosition(E);
		const W = new THREE.Vector3();
		a.hand.getWorldPosition(W);
		const l1 = S.distanceTo(E);
		const l2 = E.distanceTo(W);
		if (l1 < 1e-4 || l2 < 1e-4) continue;
		let target = targets[side].clone();
		const toTarget = target.clone().sub(S);
		const maxReach = (l1 + l2) * .96;
		if (toTarget.length() > maxReach) target = S.clone().add(toTarget.normalize().multiplyScalar(maxReach));
		const d = Math.max(.05, S.distanceTo(target));
		const dir = target.clone().sub(S).normalize();
		const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
		const h = Math.sqrt(Math.max(0, l1 * l1 - along * along));
		// 肘は下・外側へ逃がす(モデル空間の下と外向きをワールドへ)
		const pole = new THREE.Vector3(side === "L" ? -.55 : .55, -1, -.25).applyQuaternion(modelQuat).normalize();
		const perp = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir)));
		if (perp.lengthSq() < 1e-6) perp.set(0, -1, 0);
		else perp.normalize();
		const elbow = S.clone().add(dir.clone().multiplyScalar(along)).add(perp.multiplyScalar(h));
		a.upper.quaternion.copy(startQuat[side]);
		model.updateMatrixWorld(true);
		const eNow = new THREE.Vector3();
		a.fore.getWorldPosition(eNow);
		aimBone(a.upper, eNow.clone().sub(S), elbow.clone().sub(S), amt);
		const e2 = new THREE.Vector3();
		a.fore.getWorldPosition(e2);
		const w2 = new THREE.Vector3();
		a.hand.getWorldPosition(w2);
		aimBone(a.fore, w2.clone().sub(e2), target.clone().sub(e2), amt);
		// 両手とも掌を竿へ向ける(手ボーン局所: z=指の並び=竿軸、x=掌の法線)
		if (a.hand) {
			const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(modelQuat).normalize();
			const zAxis = axis.clone();
			let xAxis = fwd.clone().sub(zAxis.clone().multiplyScalar(fwd.dot(zAxis)));
			if (xAxis.lengthSq() < 1e-6) xAxis.set(1, 0, 0);
			else xAxis.normalize();
			if (side === "L") xAxis.multiplyScalar(-1);
			const yAxis = new THREE.Vector3().crossVectors(zAxis, xAxis).normalize();
			const basis = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
			const worldQuat = new THREE.Quaternion().setFromRotationMatrix(basis);
			const parentQuat = new THREE.Quaternion();
			if (a.hand.parent) a.hand.parent.getWorldQuaternion(parentQuat);
			const ikLocal = parentQuat.invert().multiply(worldQuat);
			a.hand.quaternion.slerp(ikLocal, amt);
			model.updateMatrixWorld(true);
		}
		// 指の握り込み: 人差し〜小指は掌側へ丸め、親指は反対側から回す
		a.fingers.forEach((f, i) => {
			if (i === 0) {
				f.rotation.x = .55 * amt;
				f.rotation.z = (side === "L" ? .55 : -.55) * amt;
			} else f.rotation.x = 1.15 * amt;
		});
	}
}
window.applyTakeoRodGrip = applyTakeoRodGrip;
window.resetTakeoRodGrip = resetTakeoRodGrip;
window.loadTakeoGlbAsset = loadTakeoGlbAsset;
window.isTakeoGlbReady = isTakeoGlbReady;
window.isTakeoGlbFailed = isTakeoGlbFailed;
window.flushTakeoPendingGroups = flushTakeoPendingGroups;
window.buildTakeoGlbModel = buildTakeoGlbModel;
window.playTakeoClip = playTakeoClip;
window.isTakeoGesturePlaying = isTakeoGesturePlaying;
window.updateTakeoMixer = updateTakeoMixer;
window.registerTakeoPendingGroup = registerTakeoPendingGroup;
// 起動直後から読み込んでおく（島NPC・ポートレートで間に合わせる）
loadTakeoGlbAsset();
