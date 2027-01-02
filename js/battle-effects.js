/* ==================================================   battle-effects.js — バトル: 属性エフェクト・入場演出・攻撃モーション
(旧 battle.js を分割 / 2026/08/03 リファクタ)
内容: 属性ごとの攻撃エフェクト, 入場ズームイン演出, 各キャラの攻撃モーション定義
依存: battle-scene.js, battle-camera.js
読み込み順: battle-scene.js → battle-camera.js → battle-effects.js → ...
========================================================= */
/* ---------------------------------------------------------
属性エフェクト (2026/07/25 追加)
--------------------------------------------------------- */
const ELEMENT_EFFECT_COLORS = {
	fire: 0xff5522,
	water: 4172031,
	nature: 5221967,
	dark: 9060320,
	light: 0xffe066
};
/** 粒子演出の1フレーム分の経過秒(仮想時計基準)。
*  毎フレーム固定加算だと30/120Hzで移動距離・回転量が変わるため、
*  前フレームとの差分で進める。60fpsでは従来の0.016秒とほぼ同じ。 */
function battleFxStepSeconds(prevMs, nowMs) {
	if (!(prevMs > 0)) return 1 / 60;
	// 2026/12/16 モーション点検loop10: 仮想時計が止まっている間(ヒットストップの
	// 完全停止・戦闘終了後)に1/60を返すと粒子だけが進んでいた。止まっていたら0。
	if (!(nowMs > prevMs)) return 0;
	return Math.min(.05, (nowMs - prevMs) / 1e3);
}
if (typeof window !== "undefined") window.battleFxStepSeconds = battleFxStepSeconds;
/**
* loop54: 常駐表示(強調拡大・対象拡大・コマンド前進・ボス溜め拡大・震え)の
* 入り切りを、仮想時計の経過時間で目標へ寄せる。従来はフラグの切り替えで
* 大きさ・位置・振幅が1フレームで跳んでいた(強調1.12倍/対象1.06倍/
* コマンド前進0.14/溜め1.14〜1.20倍の戻り)。倍速・ヒットストップ・
* 縦持ち保留では仮想時計が止まるため寄せも止まり、着弾時刻までには
* 従来値へ寄せ切る速さ(rate 10〜18/秒)にしてある。
*/
function residentBlend(mesh, key, target, rate = 12, initial = 0) {
	if (!mesh || !mesh.userData) return target;
	const nowMs = battleNow();
	const prevKey = `${key}PrevMs`;
	const prevMs = typeof mesh.userData[prevKey] === "number" ? mesh.userData[prevKey] : nowMs;
	mesh.userData[prevKey] = nowMs;
	const cur = typeof mesh.userData[key] === "number" ? mesh.userData[key] : initial;
	// 2026/12/16 軽量化: 目標へ寄せ切ったあとは毎フレーム指数計算をしない
	// (cur===target なら結果は目標そのもので、時刻の記録だけ続ける)
	if (cur === target) return target;
	const dt = battleFxStepSeconds(prevMs, nowMs);
	let next = cur + (target - cur) * (1 - Math.exp(-rate * dt));
	if (Math.abs(target - next) < .001) next = target;
	mesh.userData[key] = next;
	return next;
}
/** 常駐拡大の現在の倍率(支援・勝利等の重ね演出が基準大きさへ掛ける) */
function residentScaleFactor(mesh) {
	const v = mesh && mesh.userData ? mesh.userData._residentScaleFactor : null;
	if (typeof v === "number" && v > 0) return v;
	return mesh && mesh.userData && mesh.userData.highlighted && typeof mesh.userData.highlightFactor === "number" ? mesh.userData.highlightFactor : 1;
}
/**
* loop7: 待機復帰ブレンド。待機姿勢は絶対時刻の位相で書かれるため、
* モーション終了直後に向き(turn最大57°)・高さ(float 0.08〜0.28)が
* 1フレームで跳んでいた。非待機→待機に入った最初のフレームに現在姿勢を
* 控え、420ms smoothstep で控え→そのフレームの待機姿勢へ補間する。
* 初回待機(非待機を経ていない)は従来どおり即時。時刻は battleNow() 基準で、
* 攻撃時間・着弾時刻・数値は変えない。
*/
function captureIdleReturnPose(mesh) {
	const rotOf = (node) => node && node.rotation ? {
		x: node.rotation.x,
		y: node.rotation.y,
		z: node.rotation.z
	} : null;
	const parts = Array.isArray(mesh.userData.motionParts) ? mesh.userData.motionParts : [];
	return {
		position: {
			x: mesh.position.x,
			y: mesh.position.y,
			z: mesh.position.z
		},
		rotation: rotOf(mesh),
		scale: {
			x: mesh.scale.x,
			y: mesh.scale.y,
			z: mesh.scale.z
		},
		armL: rotOf(mesh.userData.armL),
		armR: rotOf(mesh.userData.armR),
		legL: rotOf(mesh.userData.legL),
		legR: rotOf(mesh.userData.legR),
		parts: parts.map((part) => part && part.node ? {
			node: part.node,
			rotation: rotOf(part.node),
			positionY: part.node.position.y,
			position: {
				x: part.node.position.x,
				y: part.node.position.y,
				z: part.node.position.z
			}
		} : null)
	};
}
function beginIdleReturnBlend(mesh) {
	if (!mesh || !mesh.userData) return;
	// loop18: 加算式モーションだけが動いている間は復帰ブレンドを始めない
	// (前フレーム姿勢を控え直して加算が複利で積み上がっていた)
	if (mesh.userData._additiveOnlyThisFrame) return;
	if (mesh.userData._idleReturnWasIdle === false && !mesh.userData._idleReturnBlend) {
		mesh.userData._idleReturnBlend = {
			start: battleNow(),
			from: captureIdleReturnPose(mesh)
		};
	}
	mesh.userData._idleReturnWasIdle = true;
}
function markNonIdleForReturnBlend(mesh) {
	if (!mesh || !mesh.userData) return;
	mesh.userData._idleReturnWasIdle = false;
	delete mesh.userData._idleReturnBlend;
}
function applyIdleReturnBlend(mesh) {
	if (mesh && mesh.userData && mesh.userData._additiveOnlyThisFrame) return;
	const blend = mesh && mesh.userData ? mesh.userData._idleReturnBlend : null;
	if (!blend) return;
	if (applyPoseBlendFrom(mesh, blend, 420)) delete mesh.userData._idleReturnBlend;
}
/** loop9: 控えた姿勢(from)から、このフレームに決まった姿勢へ補間する。
* 待機復帰(420ms)と攻撃上書き(200ms)で共用。終わったら true。
* 本体・腕脚・パーツの回転(x/y/z)と位置(x/y/z)・大きさを含む。
* 着弾時刻・攻撃時間は変えない(姿勢の見え方だけ)。 */
function applyPoseBlendFrom(mesh, blend, durationMs) {
	if (!mesh || !blend || !blend.from) return true;
	const t = Math.min(1, Math.max(0, (battleNow() - blend.start) / Math.max(1, durationMs)));
	if (t >= 1) return true;
	const e = t * t * (3 - 2 * t);
	const from = blend.from;
	const lerp = (a, b) => a + (b - a) * e;
	const lerpAngleY = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * e;
	const blendRotation = (node, saved) => {
		if (!node || !node.rotation || !saved) return;
		node.rotation.x = lerp(saved.x, node.rotation.x);
		node.rotation.y = lerpAngleY(saved.y, node.rotation.y);
		node.rotation.z = lerp(saved.z, node.rotation.z);
	};
	mesh.position.x = lerp(from.position.x, mesh.position.x);
	mesh.position.y = lerp(from.position.y, mesh.position.y);
	mesh.position.z = lerp(from.position.z, mesh.position.z);
	blendRotation(mesh, from.rotation);
	mesh.scale.set(lerp(from.scale.x, mesh.scale.x), lerp(from.scale.y, mesh.scale.y), lerp(from.scale.z, mesh.scale.z));
	blendRotation(mesh.userData.armL, from.armL);
	blendRotation(mesh.userData.armR, from.armR);
	blendRotation(mesh.userData.legL, from.legL);
	blendRotation(mesh.userData.legR, from.legR);
	(from.parts || []).forEach((saved) => {
		if (!saved || !saved.node) return;
		blendRotation(saved.node, saved.rotation);
		if (saved.position) {
			saved.node.position.x = lerp(saved.position.x, saved.node.position.x);
			saved.node.position.y = lerp(saved.position.y, saved.node.position.y);
			saved.node.position.z = lerp(saved.position.z, saved.node.position.z);
		} else {
			saved.node.position.y = lerp(saved.positionY, saved.node.position.y);
		}
	});
	return false;
}
/** loop9: パーツ・腕脚の開始角度を控える。被弾・防御・反撃の受け止め・
* かばう構え・ため開始・まねるはパーツを基準角度からの絶対値で書くため、
* 待機や前のモーションで振れていた角度から開始1フレームで跳んでいた。 */
function capturePartPoseStart(mesh) {
	const ud = mesh && mesh.userData || {};
	const parts = Array.isArray(ud.motionParts) ? ud.motionParts : [];
	const limb = (node) => node && node.rotation ? {
		x: node.rotation.x,
		z: node.rotation.z
	} : null;
	return {
		parts: parts.map((part) => part && part.node && part.node.rotation ? {
			x: part.node.rotation.x,
			y: part.node.rotation.y,
			z: part.node.rotation.z,
			posY: part.node.position.y
		} : null),
		armL: limb(ud.armL),
		armR: limb(ud.armR),
		legL: limb(ud.legL),
		legR: limb(ud.legR)
	};
}
/** 開始角度から、このフレームに書かれた目標角度へ k(0〜1) で寄せる。
* writeX/writeZ/writeY はその姿勢が実際に書く軸だけを指定する
* (書かない軸を寄せると前フレームの値へ引き戻してしまうため)。 */
function blendPartPoseStart(mesh, start, k, writeX, writeZ, writeY) {
	if (!mesh || !mesh.userData || !start || k >= 1) return;
	const e = Math.max(0, Math.min(1, k));
	const parts = Array.isArray(mesh.userData.motionParts) ? mesh.userData.motionParts : [];
	parts.forEach((part, i) => {
		const saved = start.parts && start.parts[i];
		if (!part || !part.node || !saved) return;
		if (writeX(part.role)) part.node.rotation.x = saved.x + (part.node.rotation.x - saved.x) * e;
		if (writeZ && writeZ(part.role)) part.node.rotation.z = saved.z + (part.node.rotation.z - saved.z) * e;
		if (writeY && writeY(part.role)) part.node.position.y = saved.posY + (part.node.position.y - saved.posY) * e;
	});
}
/** loop9: ひんし・撃破の遷移でパーツ・腕脚を基準姿勢へ補間する。
* 振り切った武器・腕が倒れた体に凍結して残らないようにする。 */
function applyPartPoseReturn(mesh, start, ease) {
	if (!mesh || !mesh.userData || !start) return;
	const e = Math.max(0, Math.min(1, ease));
	const lerp = (a, b) => a + (b - a) * e;
	const parts = Array.isArray(mesh.userData.motionParts) ? mesh.userData.motionParts : [];
	const partNodes = new Set();
	parts.forEach((part, i) => {
		const saved = start.parts && start.parts[i];
		if (!part || !part.node) return;
		partNodes.add(part.node);
		if (!saved) return;
		part.node.rotation.x = lerp(saved.x, part.baseX);
		part.node.rotation.y = lerp(saved.y, part.baseY);
		part.node.rotation.z = lerp(saved.z, part.baseZ);
		part.node.position.y = lerp(saved.posY, part.basePosY);
	});
	const sakuraBases = mesh.userData.sakuramochiPartBases;
	const heroBase = mesh.userData.heroArmBase;
	const limbReturn = (node, saved, targetX, targetZ) => {
		if (!node || !node.rotation || !saved || partNodes.has(node)) return;
		node.rotation.x = lerp(saved.x, targetX);
		node.rotation.z = lerp(saved.z, targetZ);
	};
	limbReturn(mesh.userData.armL, start.armL, sakuraBases && sakuraBases.armL && typeof sakuraBases.armL.rx === "number" ? sakuraBases.armL.rx : heroBase && typeof heroBase.lx === "number" ? heroBase.lx : 0, heroBase && typeof heroBase.lz === "number" ? heroBase.lz : -.18);
	limbReturn(mesh.userData.armR, start.armR, sakuraBases && sakuraBases.armR && typeof sakuraBases.armR.rx === "number" ? sakuraBases.armR.rx : heroBase && typeof heroBase.rx === "number" ? heroBase.rx : 0, heroBase && typeof heroBase.rz === "number" ? heroBase.rz : .18);
	limbReturn(mesh.userData.legL, start.legL, 0, start.legL ? start.legL.z : 0);
	limbReturn(mesh.userData.legR, start.legR, 0, start.legR ? start.legR.z : 0);
}
/** loop9: ひんし・撃破の開始時に競合する進行中モーションを消す。
* 残すと期限切れの終了処理(着地・連携終了等)が倒れた体へ後から走る。 */
function clearCompetingAnimsForDown(mesh) {
	if (!mesh || !mesh.userData) return;
	for (const k of [
		"atkAnim",
		"hitAnim",
		"settleAnim",
		"defendAnim",
		"counterAnim",
		"coverAnim",
		"coverGatherAnim",
		"mimicAnim",
		"chargeStartAnim",
		"landAnim",
		"bossSkillChargeAnim",
		"victoryAnim",
		"coopAnim",
		"enterAnim"
	]) {
		delete mesh.userData[k];
	}
	delete mesh.userData._supportMotionResume;
	delete mesh.userData._supportReactionResume;
	delete mesh.userData._itemUseResume;
	// 周KY: かばう反撃の合体判定時刻も残さない(倒れた後の反撃で古い着弾へ合体しない)
	delete mesh.userData.coverCounterStrikeAt;
	delete mesh.userData.coverCounterEndAt;
	delete mesh.userData.coverCounterAtkAnim;
	// 周LN: 反撃の着弾時刻印も残さない(復活後の反撃が古い着弾へ合体しない)
	delete mesh.userData.counterStrikeMs;
	delete mesh.userData.counterMotionType;
	// 周QF: 待機復帰ブレンドの控えも残さない(復活直後の待機が倒れる前の
	// 姿勢から寄せ直していた)
	delete mesh.userData._idleReturnBlend;
	// 周LN: 強調・コマンド・対象・顔向き・ための常駐表示も中立へ戻す。
	// 残すと倒れた体が拡大・前進・斜め向きのまま残り、待機復帰の寄せも
	// 倒れた姿勢へ拡大を付け直し続ける。ため状態(chargingSkill)自体は
	// 判定側の持ち物なので変えず、表示だけ消す(復活すれば付け直る)。
	mesh.userData.highlighted = false;
	mesh.userData.highlightFactor = 1;
	mesh.userData.highlightZOffset = 0;
	mesh.userData.isCommandActive = false;
	mesh.userData.isTargeted = false;
	mesh.userData.faceCameraYaw = undefined;
	mesh.userData.chargeScale = 1;
	mesh.userData.chargeTremble = 0;
	mesh.userData.chargeStart = 0;
}
window.clearCompetingAnimsForDown = clearCompetingAnimsForDown;
/* 総攻撃は同じ形の粒子を短時間に大量生成するため、形状だけは属性ごとに共有する。
* Materialは演出ごとに透明度を変えるので共有せず、演出終了時に破棄する。
* これで1演出あたりのGeometry生成数を「粒子数個」から「属性ごとに1個」へ抑える。 */
const elementParticleGeometryCache = {};
function getElementParticleGeometry(element) {
	if (elementParticleGeometryCache[element]) return elementParticleGeometryCache[element];
	let geo;
	if (element === "fire") geo = new THREE.ConeGeometry(.08, .26, 6);
	else if (element === "water") geo = new THREE.SphereGeometry(.07, 6, 6);
	else if (element === "nature") geo = new THREE.BoxGeometry(.15, .15, .025);
	else if (element === "dark") geo = new THREE.OctahedronGeometry(.1);
	else geo = new THREE.SphereGeometry(.07, 6, 6);
	elementParticleGeometryCache[element] = geo;
	return geo;
}
function disposeElementParticleGroup(group, material) {
	const bScene = window.battleScene;
	try {
		if (bScene) bScene.remove(group);
	} catch (e) {}
	// GeometryはキャッシュしているためdisposeModel(group)を呼ばない。
	try {
		if (material && typeof material.dispose === "function") material.dispose();
	} catch (e) {}
}
/** 戦闘途中終了(リタイア・全滅・次の戦闘への遷移)でも残さないための一時演出印。 */
function markBattleTransient(node, keepGeometry = false) {
	node.userData = node.userData || {};
	node.userData.battleTransient = true;
	node.userData.keepTransientGeometry = keepGeometry;
	return node;
}
function disposeBattleTransientNode(node) {
	const keepGeometry = !!node.userData?.keepTransientGeometry;
	try {
		window.battleScene?.remove(node);
	} catch (e) {}
	try {
		node.traverse((o) => {
			if (o.geometry && !keepGeometry && typeof o.geometry.dispose === "function") o.geometry.dispose();
			if (o.material) {
				(Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
					if (m.map && typeof m.map.dispose === "function") m.map.dispose();
					if (typeof m.dispose === "function") m.dispose();
				});
			}
		});
	} catch (e) {}
}
function clearBattleTransientEffects() {
	// 2026/12/16 モーション点検loop12: 戦闘終了・開始の片付けで、支援・登場等の
	// overlay rAF を止めて終了処理を一度だけ実行する(次の戦闘へ姿勢を持ち越さない)。
	if (typeof cancelAllOverlayMotions === "function") cancelAllOverlayMotions();
	const scene = window.battleScene;
	if (scene) {
		scene.children.slice().filter((node) => node.userData?.battleTransient).forEach((node) => disposeBattleTransientNode(node));
	}
	[
		"coop-banner",
		"coop-anime-fx",
		"balanced-nutrition-burst",
		"battle-resource-callout"
	].forEach((id) => document.getElementById(id)?.remove());
	[
		"skill-banner",
		"skill-burst",
		"skill-cutin",
		"boss-entrance-cinematic",
		"boss-speech"
	].forEach((id) => {
		document.getElementById(id)?.classList.remove("show", "active");
	});
	// 会心演出も前の戦闘から持ち越さない。スタンプとキャンバスのパン状態を同時に戻す。
	document.getElementById("crit-stamp")?.classList.remove("show");
	document.getElementById("battle-canvas")?.classList.remove("crit-punch");
	window.battleCinematic = null;
	// 2026/12/14 夜間点検: バフオーラrAFと表情タイマーを戦闘終了で止める。
	[...window.allyModels || [], ...window.enemyBattleModels || []].forEach((m) => {
		if (!m || !m.userData) return;
		if (m.userData.sakuramochiBuffAura) {
			try {
				m.remove(m.userData.sakuramochiBuffAura);
			} catch (e) {}
			m.userData.sakuramochiBuffAura = null;
		}
		if (typeof m.userData.clearSakuramochiExpressionReturn === "function") {
			m.userData.clearSakuramochiExpressionReturn();
		}
		m.userData.sakuramochiExpressionHoldUntil = 0;
	});
}
window.clearBattleTransientEffects = clearBattleTransientEffects;
/** 2026/12/13 ユーザー指示: ロックゴーレムとおこげ龍は素材の攻撃モーションが
*  あるので、剣などの武器を持たせない・召喚しない・斬撃の軌跡も出さない。
*  素材モデルでも手組みモデルでも同じ扱いにするため、モデル側の目印
*  (noHeldWeapon / bossSkillChargeKind)と名前の両方で判定する。 */
function bossSkillChargeKindForMesh(mesh) {
	const ud = mesh && mesh.userData;
	if (!ud) return null;
	if (ud.bossSkillChargeKind === "golem" || ud.bossSkillChargeKind === "dragon") return ud.bossSkillChargeKind;
	if (ud.isStoneGolem || ud.isStoneGolemFallback) return "golem";
	if (ud.isDragonKing) return "dragon";
	const name = ud.bossName || ud.motionCharacterName || "";
	if (name === "ロックゴーレム") return "golem";
	if (name === "おこげ龍") return "dragon";
	return null;
}
function isNoWeaponBossMesh(mesh) {
	return !!(mesh && mesh.userData && (mesh.userData.noHeldWeapon || bossSkillChargeKindForMesh(mesh)));
}
window.bossSkillChargeKindForMesh = bossSkillChargeKindForMesh;
window.isNoWeaponBossMesh = isNoWeaponBossMesh;
/* ---------------------------------------------------------
Kenney Food Kit の通常総攻撃用ツール
攻撃の瞬間だけ調理器具を持たせ、装備や次の戦闘へ残さない。
--------------------------------------------------------- */
const KENNEY_ALL_OUT_PROPS = [
	"cooking-fork.glb",
	"cooking-knife.glb",
	"cooking-spatula.glb"
];
const kenneyAllOutPropCache = {};
const kenneyAllOutPropLoads = {};
function loadKenneyAllOutProp(file) {
	if (Object.prototype.hasOwnProperty.call(kenneyAllOutPropCache, file)) return Promise.resolve(kenneyAllOutPropCache[file]);
	if (kenneyAllOutPropLoads[file]) return kenneyAllOutPropLoads[file];
	// 2026/12/18 修正(GLB読み込み失敗点検): 装飾なので、生成・開始の同期例外でも
	// 例外にせず「道具なし」で続ける(onError と同じ受け皿)。
	let loader = null;
	try {
		loader = typeof THREE !== "undefined" && typeof THREE.GLTFLoader === "function" ? new THREE.GLTFLoader() : null;
	} catch (_e) {
		loader = null;
	}
	if (!loader) {
		kenneyAllOutPropCache[file] = null;
		return Promise.resolve(null);
	}
	kenneyAllOutPropLoads[file] = new Promise((resolve) => {
		// 読み込み後の処理に失敗しても、未処理の例外で固まらず小物なしで続ける
		try {
			loader.load(`images/models/battle/${file}`, (result) => {
				try {
					const source = result?.scene || result?.scenes?.[0] || null;
					kenneyAllOutPropCache[file] = source;
					resolve(source);
				} catch (_e) {
					kenneyAllOutPropCache[file] = null;
					resolve(null);
				}
			}, undefined, () => {
				kenneyAllOutPropCache[file] = null;
				resolve(null);
			});
		} catch (_e) {
			kenneyAllOutPropCache[file] = null;
			resolve(null);
		}
	});
	return kenneyAllOutPropLoads[file];
}
function preloadKenneyAllOutProps() {
	return Promise.all(KENNEY_ALL_OUT_PROPS.map((file) => loadKenneyAllOutProp(file))).then(() => undefined, () => undefined);
}
function attachKenneyAllOutProp(model, fighterIndex) {
	if (typeof isNoWeaponBossMesh === "function" && isNoWeaponBossMesh(model)) return null;
	const file = KENNEY_ALL_OUT_PROPS[fighterIndex % KENNEY_ALL_OUT_PROPS.length] ?? "cooking-fork.glb";
	const source = kenneyAllOutPropCache[file];
	if (!model || !source || typeof source.clone !== "function") return null;
	const prop = source.clone(true);
	prop.userData = prop.userData || {};
	prop.userData.battleTransient = true;
	prop.scale?.set?.(.32, .32, .32);
	prop.position?.set?.(.28, .72, -.28);
	if (prop.rotation) {
		prop.rotation.x = -.35;
		prop.rotation.y = .15;
		prop.rotation.z = -.55;
	}
	model.add?.(prop);
	return prop;
}
function removeKenneyAllOutProp(model, prop) {
	if (!model || !prop) return;
	try {
		model.remove?.(prop);
	} catch (e) {}
}
window.preloadKenneyAllOutProps = preloadKenneyAllOutProps;
window.attachKenneyAllOutProp = attachKenneyAllOutProp;
window.removeKenneyAllOutProp = removeKenneyAllOutProp;
/* ---------------------------------------------------------
イージング関数 (2026/09/11 追加)
これまで各演出が「t/duration」の生の線形補間(リニア)をそのまま座標・回転に
使っていたため、動きの緩急(タメ・スナップ感)が無く「のっぺり」と見える一因に
なっていた。作画原則(アニメーションの12原則)でいう「Slow In / Slow Out」を
安価に足すための共有ヘルパー。spawnUltimateWeaponFX から使用を開始し、今後の
新規演出もここに乗せていく想定。
--------------------------------------------------------- */
/** ゆっくり始まり、後半一気に加速する(振りかぶり・タメに向く) */
function easeInCubic(t) {
	return t * t * t;
}
/** 一気に加速し、後半でゆっくり止まる(打撃の減速・着地に向く) */
function easeOutCubic(t) {
	return 1 - Math.pow(1 - t, 3);
}
/** 目標値を少しだけ通り越してから戻る、跳ね返るような着地(オーバーシュート) */
function easeOutBack(t) {
	const c1 = 1.70158, c3 = c1 + 1;
	return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}
/** キャラごとの粒の形。属性ごとの形(getElementParticleGeometry)より優先する */
const characterParticleGeometryCache = {};
function getCharacterParticleGeometry(shape, element) {
	const key = shape || "sphere";
	if (characterParticleGeometryCache[key]) return characterParticleGeometryCache[key];
	let geo;
	if (key === "cone") geo = new THREE.ConeGeometry(.08, .26, 6);
	else if (key === "box") geo = new THREE.BoxGeometry(.15, .15, .025);
	else if (key === "octa") geo = new THREE.OctahedronGeometry(.1);
	else if (key === "tetra") geo = new THREE.TetrahedronGeometry(.11);
	else if (key === "torus") geo = new THREE.TorusGeometry(.09, .03, 6, 12);
	else if (key === "cylinder") geo = new THREE.CylinderGeometry(.05, .05, .2, 6);
	else geo = new THREE.SphereGeometry(.07, 6, 6);
	characterParticleGeometryCache[key] = geo;
	void element;
	return geo;
}
/** 演出のプロファイルを取り出す。opts の指定が無ければ null(従来どおり属性だけの演出) */
function effectProfileFromOpts(opts) {
	if (opts && opts.fxProfile) return opts.fxProfile;
	const src = opts && opts.sourceMesh;
	if (src && src.userData && src.userData.characterMotionProfile) return src.userData.characterMotionProfile;
	if (src && typeof characterMotionProfileForMesh === "function") {
		try {
			return characterMotionProfileForMesh(src);
		} catch (e) {
			return null;
		}
	}
	return null;
}
/**
* 回復した対象の足元に白いリングを表示する共通演出。
* 対象自身の子にすることで、戦闘・フィールドのどちらでも座標系を
* 個別に意識せず、移動中のキャラクターにも追従できるようにする。
*/
/** 2026/12/16 変更: 敵の足元の赤い危険予兆リングは削除した
* (ユーザーの「足元のわっか全部削除」)。敵のモーション・ログで分かる。
* 呼び出し側を壊さないため入口だけ残す。 */
function spawnEnemyWarningRingFX(enemyMesh) {
	void enemyMesh;
}
window.spawnEnemyWarningRingFX = spawnEnemyWarningRingFX;
/** 2026/12/16 変更: 選択中味方の足元のターンリングは削除した
* (ユーザーの「足元のわっか全部削除」)。選択中であることは味方カードの
* 強調・「○○の番です」表示・操作キャラの位置で分かる。入口だけ残す。 */
let commandTurnRing = null;
function updateCommandTurnRing(activeAllyMesh) {
	void activeAllyMesh;
	if (commandTurnRing) {
		commandTurnRing.visible = false;
		if (commandTurnRing.parent) commandTurnRing.parent.remove(commandTurnRing);
		commandTurnRing = null;
	}
}
/** 特技フィニッシュ時の光の柱バースト */
// 2026/12/20 夜点検: 対戦再生は battleState が無いため、開始時にあった戦闘が
// 消えたときだけ終了する(属性エフェクトの battleAtFx と同じ判定)。
function battleFxStillAlive(startState) {
	return !startState || window.battleState === startState;
}
function spawnFinishPillarFX(targetMesh, element = "light", opts = {}) {
	const bScene = window.battleScene;
	if (!targetMesh || !bScene || typeof THREE === "undefined") return;
	const elementColor = ELEMENT_EFFECT_COLORS[element] || 0xffffff;
	// 2026/12/09 追加: 決め手の柱の色と太さを攻撃したキャラごとに変える
	const pillarProfile = effectProfileFromOpts(opts);
	let color = elementColor;
	if (pillarProfile && typeof pillarProfile.fxColor === "number") {
		const mixed = new THREE.Color(pillarProfile.fxColor);
		mixed.lerp(new THREE.Color(elementColor), .3);
		color = mixed.getHex();
	}
	const pillarWidth = pillarProfile && typeof pillarProfile.fxCountMult === "number" ? .8 + pillarProfile.fxCountMult * .25 : 1;
	const group = markBattleTransient(new THREE.Group());
	const cylGeo = new THREE.CylinderGeometry(.35 * pillarWidth, .62 * pillarWidth, 4.8, 16, 1, true);
	const cylMat = new THREE.MeshBasicMaterial({
		color,
		transparent: true,
		opacity: .45,
		side: THREE.DoubleSide,
		depthWrite: false
	});
	const cyl = new THREE.Mesh(cylGeo, cylMat);
	cyl.position.y = 2.4;
	group.add(cyl);
	const coreGeo = new THREE.CylinderGeometry(.14, .24, 5.2, 12, 1, true);
	const coreMat = new THREE.MeshBasicMaterial({
		color: 0xffffff,
		transparent: true,
		opacity: .65,
		side: THREE.DoubleSide,
		depthWrite: false
	});
	const core = new THREE.Mesh(coreGeo, coreMat);
	core.position.y = 2.6;
	group.add(core);
	group.position.set(targetMesh.position.x, 0, targetMesh.position.z);
	bScene.add(group);
	const start = battleNow();
	const startState = window.battleState;
	const dur = 320;
	function tickPillar() {
		const t = Math.min(1, (battleNow() - start) / dur);
		const ease = 1 - Math.pow(1 - t, 3);
		group.scale.set(.75 + ease * .65, .6 + ease * .6, .75 + ease * .65);
		cylMat.opacity = .45 * (1 - t);
		coreMat.opacity = .65 * (1 - t);
		if (t < 1 && battleFxStillAlive(startState)) {
			requestAnimationFrame(tickPillar);
		} else {
			bScene.remove(group);
			cylGeo.dispose();
			cylMat.dispose();
			coreGeo.dispose();
			coreMat.dispose();
		}
	}
	requestAnimationFrame(tickPillar);
}
window.spawnFinishPillarFX = spawnFinishPillarFX;
/** ダッシュ踏み込み時のスピード粒子トレイル */
function spawnDashTrailFX(mesh) {
	const bScene = window.battleScene;
	if (!mesh || !bScene || typeof THREE === "undefined") return;
	const density = typeof window.getEffectDensity === "function" ? window.getEffectDensity() : 1;
	// 2026/12/09 変更: 軌跡の色・形・量をキャラごとに変え、敵の踏み込みでも
	// 進行方向と逆に流れるようにする(敵は +z へ進むので軌跡は -z へ)。
	const trailProfile = mesh.userData && mesh.userData.characterMotionProfile || (typeof characterMotionProfileForMesh === "function" ? characterMotionProfileForMesh(mesh) : null);
	const enemyModelsForTrail = window.enemyBattleModels || [];
	const isEnemyTrail = enemyModelsForTrail.includes(mesh);
	const trailDirZ = isEnemyTrail ? -1 : 1;
	const trailColor = trailProfile && typeof trailProfile.fxColor === "number" ? trailProfile.fxColor : 0xffffff;
	const trailSpeed = trailProfile && typeof trailProfile.fxSpeed === "number" ? trailProfile.fxSpeed : 1;
	const count = Math.max(3, Math.round(6 * density * (trailProfile && typeof trailProfile.fxCountMult === "number" ? trailProfile.fxCountMult : 1)));
	const group = markBattleTransient(new THREE.Group());
	const geo = trailProfile ? getCharacterParticleGeometry(trailProfile.fxShape, "light") : new THREE.SphereGeometry(.06, 6, 6);
	const particles = [];
	for (let i = 0; i < count; i++) {
		const mat = new THREE.MeshBasicMaterial({
			color: trailColor,
			transparent: true,
			opacity: .85,
			depthWrite: false
		});
		const p = new THREE.Mesh(geo, mat);
		const sx = mesh.position.x + (Math.random() - .5) * .45;
		const sy = .22 + Math.random() * .65;
		const sz = mesh.position.z - trailDirZ * .15;
		p.position.set(sx, sy, sz);
		p.scale.set(.6, .6, 2.2);
		group.add(p);
		particles.push({
			m: p,
			mat,
			vx: (Math.random() - .5) * .6,
			vy: .15 + Math.random() * .35,
			vz: trailDirZ * (1.4 + Math.random() * 1.1) * trailSpeed,
			sx,
			sy,
			sz
		});
	}
	bScene.add(group);
	const start = battleNow();
	const startState = window.battleState;
	const dur = 240;
	function tickDash() {
		const t = Math.min(1, (battleNow() - start) / dur);
		const ease = 1 - Math.pow(1 - t, 2);
		particles.forEach((pt) => {
			pt.m.position.set(pt.sx + pt.vx * ease, pt.sy + pt.vy * ease, pt.sz + pt.vz * ease);
			pt.mat.opacity = .85 * (1 - t);
		});
		if (t < 1 && battleFxStillAlive(startState)) {
			requestAnimationFrame(tickDash);
		} else {
			bScene.remove(group);
			particles.forEach((pt) => pt.mat.dispose());
			// キャラごとの粒の形は使い回すので、共有ジオメトリは破棄しない
			if (!trailProfile) geo.dispose();
		}
	}
	requestAnimationFrame(tickDash);
}
/** 被弾時にモデルのマテリアルを一瞬だけ白く発光させるヒットフラッシュ */
function triggerHitEmissiveFlash(mesh, big = false) {
	if (!mesh || typeof mesh.traverse !== "function" || typeof THREE === "undefined") return;
	const targets = [];
	mesh.traverse((child) => {
		if (!child || !child.isMesh || !child.material) return;
		const mats = Array.isArray(child.material) ? child.material : [child.material];
		mats.forEach((mat) => {
			if (!mat || !mat.emissive || typeof mat.emissive.getHex !== "function") return;
			if (mat.userData && typeof mat.userData._origEmissiveHex !== "number") {
				mat.userData._origEmissiveHex = mat.emissive.getHex();
			} else if (!mat.userData) {
				mat.userData = { _origEmissiveHex: mat.emissive.getHex() };
			}
			targets.push({
				mat,
				origHex: mat.userData._origEmissiveHex
			});
		});
	});
	if (targets.length === 0) return;
	const flashHex = big ? 0xffe89e : 0xffffff;
	const start = battleNow();
	const startState = window.battleState;
	const dur = big ? 110 : 75;
	function tickFlash() {
		const t = Math.min(1, (battleNow() - start) / dur);
		if (t < 1 && battleFxStillAlive(startState)) {
			const blend = 1 - t;
			targets.forEach(({ mat, origHex }) => {
				mat.emissive.setHex(origHex).lerp(new THREE.Color(flashHex), blend * .72);
			});
			requestAnimationFrame(tickFlash);
		} else {
			targets.forEach(({ mat, origHex }) => {
				mat.emissive.setHex(origHex);
			});
		}
	}
	requestAnimationFrame(tickFlash);
}
/** 3D斬撃・打撃アーク軌跡 */
function spawnSlashArcFX(targetMesh, element = "light", opts = {}) {
	const bScene = window.battleScene;
	if (!targetMesh || !bScene || typeof THREE === "undefined") return;
	if (opts.sourceMesh && typeof isNoWeaponBossMesh === "function" && isNoWeaponBossMesh(opts.sourceMesh)) return;
	const elementColor = ELEMENT_EFFECT_COLORS[element] || 0xffffff;
	// 2026/12/09 追加: 斬撃の色・角度・回る向きを攻撃したキャラごとに変える
	const slashProfile = effectProfileFromOpts(opts);
	let color = elementColor;
	if (slashProfile && typeof slashProfile.fxColor === "number") {
		const mixed = new THREE.Color(slashProfile.fxColor);
		mixed.lerp(new THREE.Color(elementColor), .35);
		color = mixed.getHex();
	}
	const slashSpin = slashProfile && typeof slashProfile.fxSpin === "number" ? slashProfile.fxSpin : 1;
	const slashSpeed = slashProfile && typeof slashProfile.fxSpeed === "number" ? slashProfile.fxSpeed : 1;
	const group = markBattleTransient(new THREE.Group());
	// 2026/12/20 夜点検: 素材ボスはbind箱だと実寸より小さく弧が低く小さい。
	// 実測寸法×現在倍率を優先する(computeSizePullbackFromEnemyBoundsと同じ)。
	const measured = targetMesh.userData && targetMesh.userData.measuredSize;
	const box = measured ? null : new THREE.Box3().setFromObject(targetMesh);
	const effH = measured ? measured.height * Math.abs(targetMesh.scale.y || 1) : box && !box.isEmpty() ? box.max.y - box.min.y : 0;
	const cy = effH > 0 ? effH * .52 : .9;
	const radius = effH > 0 ? Math.max(.7, effH * .58) * (opts.scale || 1) : .85;
	const mat = new THREE.MeshBasicMaterial({
		color,
		transparent: true,
		opacity: .92,
		side: THREE.DoubleSide,
		depthWrite: false
	});
	const arcGeo = new THREE.RingGeometry(radius * .68, radius * 1.05, 24, 1, 0, Math.PI * .85);
	const arcMesh = new THREE.Mesh(arcGeo, mat);
	group.add(arcMesh);
	const coreMat = new THREE.MeshBasicMaterial({
		color: 0xffffff,
		transparent: true,
		opacity: .95,
		side: THREE.DoubleSide,
		depthWrite: false
	});
	const coreGeo = new THREE.RingGeometry(radius * .82, radius * .96, 24, 1, .08, Math.PI * .72);
	const coreMesh = new THREE.Mesh(coreGeo, coreMat);
	group.add(coreMesh);
	group.position.set(targetMesh.position.x, cy, targetMesh.position.z + .35);
	const baseTilt = opts.angle !== undefined ? opts.angle : slashProfile && typeof slashProfile.slashAngle === "number" ? slashProfile.slashAngle : (Math.random() - .5) * 1.3;
	group.rotation.set(.18, 0, baseTilt);
	bScene.add(group);
	const start = battleNow();
	const startState = window.battleState;
	const dur = Math.max(150, Math.round(240 / slashSpeed));
	function tickSlash() {
		const t = Math.min(1, (battleNow() - start) / dur);
		const eased = 1 - Math.pow(1 - t, 3);
		group.rotation.z = baseTilt + eased * 1.15 * (slashSpin < 0 ? -1 : 1);
		const sc = .72 + eased * .58;
		group.scale.set(sc, sc, sc);
		const alpha = Math.max(0, 1 - Math.pow(t, 1.6));
		mat.opacity = .92 * alpha;
		coreMat.opacity = .95 * alpha;
		if (t < 1 && battleFxStillAlive(startState)) {
			requestAnimationFrame(tickSlash);
		} else {
			bScene.remove(group);
			arcGeo.dispose();
			coreGeo.dispose();
			mat.dispose();
			coreMat.dispose();
		}
	}
	requestAnimationFrame(tickSlash);
}
window.spawnSlashArcFX = spawnSlashArcFX;
/** 2026/12/16 修正(モーション点検loop15): 回復リングの寸法をモデル実寸から
* 決める。輪はモデルの子なので、ワールド外径を一定にするには
* battleModelWorldMetrics の baseScale で割ってローカル倍率にする。
* 標準体格(高さ約0.95)では従来の外径0.38前後にほぼ一致する。 */
function whiteHealRingLayout(mesh) {
	const m = battleModelWorldMetrics(mesh);
	const outerWorld = Math.min(1.8, Math.max(m.frontRadius + .08, m.height * .38));
	return {
		outerWorld,
		localScale: outerWorld / .38 / m.baseScale,
		localY: .04 / m.baseScale,
		height: m.height,
		frontRadius: m.frontRadius,
		baseScale: m.baseScale
	};
}
window.whiteHealRingLayout = whiteHealRingLayout;
function spawnWhiteHealRing(targetMesh) {
	if (!targetMesh) return;
	const healRingLayout = whiteHealRingLayout(targetMesh);
	const ring = new THREE.Mesh(new THREE.RingGeometry(.28, .38, 32), new THREE.MeshBasicMaterial({
		color: 0xffffff,
		transparent: true,
		opacity: .9,
		side: THREE.DoubleSide,
		depthWrite: false
	}));
	ring.rotation.x = -Math.PI / 2;
	ring.position.set(0, healRingLayout.localY, 0);
	ring.scale.setScalar(healRingLayout.localScale);
	targetMesh.add(ring);
	// 戦闘中は仮想時計で進める(実時間だと倍速・ヒットストップで粒子とずれる)。
	// 通常速度での見た目が従来の850msと合うよう、戦闘中は640仮想msにする。
	const battleAtRing = window.battleState;
	const inBattle = !!battleAtRing;
	const ringNow = () => inBattle ? battleNow() : performance.now();
	const start = ringNow();
	const duration = inBattle ? 640 : 850;
	(function animateWhiteHealRing() {
		const t = (ringNow() - start) / duration;
		// 戦闘が終わる/次の戦闘へ移ると仮想時計が止まり・跳ぶため、輪を残して
		// rAFだけ回り続けないよう、同じ戦闘でなくなったら片付けて止める。
		if (t >= 1 || battleAtRing && window.battleState !== battleAtRing) {
			try {
				targetMesh.remove(ring);
				ring.geometry?.dispose?.();
				ring.material?.dispose?.();
			} catch (e) {}
			return;
		}
		const eased = 1 - Math.pow(1 - t, 2);
		ring.scale.setScalar(healRingLayout.localScale * (1 + eased * 1.9));
		ring.material.opacity = .9 * (1 - t);
		requestAnimationFrame(animateWhiteHealRing);
	})();
}
function spawnElementEffect(targetMesh, element, opts = {}) {
	if (!targetMesh || !element) return;
	// 戦闘終了・次の戦闘では仮想時計が止まる/跳ぶため、rAFを残さない世代印
	const battleAtFx = window.battleState;
	const fxBattleEnded = () => !!battleAtFx && window.battleState !== battleAtFx;
	// 2026/10/20 追加: 技の属性ごとの音(連携攻撃・フォーク中は専用の音を鳴らすので重ねない)
	if (opts.skill && typeof SFX !== "undefined" && typeof SFX.elementCast === "function" && !(window.battleCinematic && window.battleCinematic.active)) SFX.elementCast(element);
	const elementColor = ELEMENT_EFFECT_COLORS[element] || 0xffffff;
	// 2026/12/09 追加: 誰の演出か(fxProfile/sourceMesh)が渡されると、粒の色は
	// キャラの色と属性の色の混色、形と飛び方はキャラのものになる。
	const fxProfile = effectProfileFromOpts(opts);
	let color = elementColor;
	if (fxProfile && typeof fxProfile.fxColor === "number") {
		const mixed = new THREE.Color(fxProfile.fxColor);
		mixed.lerp(new THREE.Color(elementColor), .3);
		color = mixed.getHex();
	}
	const fxPattern = fxProfile && typeof fxProfile.fxPattern === "string" ? fxProfile.fxPattern : "rise";
	const fxSpeed = fxProfile && typeof fxProfile.fxSpeed === "number" ? fxProfile.fxSpeed : 1;
	const fxSpin = fxProfile && typeof fxProfile.fxSpin === "number" ? fxProfile.fxSpin : 1;
	const group = markBattleTransient(new THREE.Group(), true);
	const skillBoost = opts.skill ? 1.8 : 1;
	const baseCount = opts.skill ? element === "nature" ? 18 : element === "water" ? 22 : 18 : element === "nature" ? 9 : element === "water" ? 12 : 10;
	// 2026/12/09 変更(迫力): 画質設定の密度を反映し、スマホ横持ちでも重くならないよう上限を付ける
	const fxDensity = typeof window.getEffectDensity === "function" ? window.getEffectDensity() : 1;
	const count = Math.min(32, Math.max(4, Math.round(baseCount * fxDensity * (fxProfile && typeof fxProfile.fxCountMult === "number" ? fxProfile.fxCountMult : 1))));
	const particleGeo = fxProfile ? getCharacterParticleGeometry(fxProfile.fxShape, element) : getElementParticleGeometry(element);
	const particleMat = new THREE.MeshBasicMaterial({
		color,
		transparent: true,
		opacity: .95
	});
	for (let i = 0; i < count; i++) {
		// THREE本体がany宣言のため、各Geometryコンストラクタの戻り値には型が無く、
		// ここだけは@types/three無しでは実型を与えられない(意図的に残しているany)。
		const p = new THREE.Mesh(particleGeo, particleMat);
		const randomScale = (.62 + Math.random() * .48) * skillBoost;
		p.scale.setScalar(randomScale);
		const angle = Math.random() * Math.PI * 2;
		const radius = Math.random() * (.45 * skillBoost);
		const spread = .9 + .4 * skillBoost;
		// 飛び方(fxPattern)ごとに、初期位置と速度の付け方を変える
		if (fxPattern === "rain") {
			p.position.set(Math.cos(angle) * radius * 1.6, 1.2 + Math.random() * .8, Math.sin(angle) * radius * .7);
			p.userData.vel = {
				x: Math.cos(angle) * .08 * fxSpeed,
				y: -(1.4 + Math.random() * .8) * fxSpeed,
				z: Math.sin(angle) * .05
			};
		} else if (fxPattern === "scatter") {
			p.position.set(Math.cos(angle) * radius * .4, .15 + Math.random() * .25, Math.sin(angle) * radius * .25);
			p.userData.vel = {
				x: Math.cos(angle) * (.9 + Math.random() * .6) * spread * fxSpeed,
				y: (.35 + Math.random() * .4) * fxSpeed,
				z: Math.sin(angle) * (.6 + Math.random() * .4) * spread * fxSpeed
			};
		} else if (fxPattern === "fountain") {
			p.position.set(Math.cos(angle) * radius * .25, 0, Math.sin(angle) * radius * .15);
			p.userData.vel = {
				x: Math.cos(angle) * (.15 + Math.random() * .15) * fxSpeed,
				y: (2 + Math.random() * 1.1) * spread * fxSpeed,
				z: Math.sin(angle) * (.1 + Math.random() * .1) * fxSpeed
			};
		} else if (fxPattern === "converge") {
			p.position.set(Math.cos(angle) * (.9 + Math.random() * .4) * skillBoost, .3 + Math.random() * .5, Math.sin(angle) * (.5 + Math.random() * .3));
			p.userData.vel = {
				x: -Math.cos(angle) * (.7 + Math.random() * .4) * fxSpeed,
				y: (.5 + Math.random() * .4) * fxSpeed,
				z: -Math.sin(angle) * (.4 + Math.random() * .3) * fxSpeed
			};
		} else if (fxPattern === "orbit" || fxPattern === "spiral") {
			const orbitRadius = (.3 + Math.random() * .35) * skillBoost;
			p.position.set(Math.cos(angle) * orbitRadius, Math.random() * .5 * skillBoost, Math.sin(angle) * orbitRadius * .6);
			p.userData.orbit = {
				angle,
				radius: orbitRadius,
				y: p.position.y,
				rise: (fxPattern === "spiral" ? .9 : .35) * fxSpeed
			};
			p.userData.vel = {
				x: 0,
				y: 0,
				z: 0
			};
		} else if (fxPattern === "wave") {
			p.position.set(Math.cos(angle) * radius, Math.random() * (.4 * skillBoost), Math.sin(angle) * radius * .4);
			p.userData.vel = {
				x: Math.cos(angle) * (.3 + Math.random() * .3) * spread * fxSpeed,
				y: (.8 + Math.random() * .7) * fxSpeed,
				z: Math.sin(angle) * (.2 + Math.random() * .2) * spread
			};
			p.userData.wavePhase = Math.random() * Math.PI * 2;
		} else {
			p.position.set(Math.cos(angle) * radius, Math.random() * (.4 * skillBoost), Math.sin(angle) * radius * .4);
			p.userData.vel = {
				x: Math.cos(angle) * (.3 + Math.random() * .3) * spread * fxSpeed,
				y: (1.1 + Math.random() * .9) * spread * fxSpeed,
				z: Math.sin(angle) * (.2 + Math.random() * .2) * spread * fxSpeed
			};
		}
		group.add(p);
	}
	group.position.copy(targetMesh.position);
	group.position.y += opts.offsetY || .15;
	const bScene = window.battleScene;
	if (bScene) bScene.add(group);
	// スキル演出用の追加エフェクト: 火なら火球の余韻、海なら波のリング
	if (opts.skill && bScene) {
		const disposeFn = window.disposeModel;
		if (element === "fire") {
			const ringGeo = new THREE.RingGeometry(.2, .4, 32);
			const ringMat = new THREE.MeshBasicMaterial({
				color,
				transparent: true,
				opacity: .45,
				side: THREE.DoubleSide
			});
			const ring = markBattleTransient(new THREE.Mesh(ringGeo, ringMat));
			ring.rotation.x = -Math.PI / 2;
			ring.position.copy(targetMesh.position);
			ring.position.y += .06;
			bScene.add(ring);
			const ringStart = battleNow();
			(function animateRing() {
				const rt = (battleNow() - ringStart) / 420;
				if (rt >= 1 || fxBattleEnded()) {
					try {
						bScene.remove(ring);
						if (disposeFn) disposeFn(ring);
					} catch (e) {}
					;
					return;
				}
				ring.scale.set(1 + rt * 1.6, 1 + rt * 1.6, 1);
				ring.material.opacity = .45 * (1 - rt);
				requestAnimationFrame(animateRing);
			})();
		} else if (element === "water") {
			const rippleGeo = new THREE.RingGeometry(.08, .2, 32);
			const rippleMat = new THREE.MeshBasicMaterial({
				color,
				transparent: true,
				opacity: .42,
				side: THREE.DoubleSide
			});
			const ripple = markBattleTransient(new THREE.Mesh(rippleGeo, rippleMat));
			ripple.rotation.x = -Math.PI / 2;
			ripple.position.copy(targetMesh.position);
			ripple.position.y += .02;
			bScene.add(ripple);
			const rStart = battleNow();
			(function animateRipple() {
				const rt = (battleNow() - rStart) / 520;
				if (rt >= 1 || fxBattleEnded()) {
					try {
						bScene.remove(ripple);
						if (disposeFn) disposeFn(ripple);
					} catch (e) {}
					;
					return;
				}
				ripple.scale.set(1 + rt * 2.4, 1 + rt * 2.4, 1);
				ripple.material.opacity = .42 * (1 - rt);
				requestAnimationFrame(animateRipple);
			})();
		} else if (element === "nature") {
			const vineGroup = markBattleTransient(new THREE.Group());
			for (let i = 0; i < 2; i++) {
				const ringGeo = new THREE.TorusGeometry(.28, .018, 6, 24);
				const ringMat = new THREE.MeshBasicMaterial({
					color,
					transparent: true,
					opacity: .75
				});
				const ring = new THREE.Mesh(ringGeo, ringMat);
				ring.rotation.x = Math.PI / 2 + (i === 0 ? .35 : -.35);
				vineGroup.add(ring);
			}
			vineGroup.position.copy(targetMesh.position);
			vineGroup.position.y += .35;
			bScene.add(vineGroup);
			const vStart = battleNow();
			let vPrev = vStart;
			(function animateVine() {
				const vNow = battleNow();
				const vStep = battleFxStepSeconds(vPrev, vNow) * 60;
				vPrev = vNow;
				const vt = (vNow - vStart) / 620;
				if (vt >= 1 || fxBattleEnded()) {
					try {
						bScene.remove(vineGroup);
						if (disposeFn) disposeFn(vineGroup);
					} catch (e) {}
					;
					return;
				}
				vineGroup.children[0].rotation.z += .22 * fxSpin * fxSpeed * vStep;
				vineGroup.children[1].rotation.z -= .22 * fxSpin * fxSpeed * vStep;
				vineGroup.scale.setScalar(1 + vt * .5);
				vineGroup.children.forEach((r) => {
					r.material.opacity = .75 * (1 - vt);
				});
				requestAnimationFrame(animateVine);
			})();
		} else if (element === "dark") {
			// ワイヤーフレームだけでは線の網に見えて、闇の塊としての存在感が弱い。
			// 半透明の核と、角度の違う輪郭リングを重ねて「中身のある球」にする。
			const voidOrb = markBattleTransient(new THREE.Group());
			const coreMat = new THREE.MeshBasicMaterial({
				color: 590611,
				transparent: true,
				opacity: .78
			});
			const core = new THREE.Mesh(new THREE.SphereGeometry(.36, 16, 12), coreMat);
			const rimMats = [];
			voidOrb.add(core);
			for (let i = 0; i < 3; i++) {
				const rimMat = new THREE.MeshBasicMaterial({
					color,
					transparent: true,
					opacity: .62,
					side: THREE.DoubleSide
				});
				rimMats.push(rimMat);
				const rim = new THREE.Mesh(new THREE.TorusGeometry(.43 + i * .035, .026, 6, 24), rimMat);
				rim.rotation.set(i * .72, i * 1.05, i * .38);
				voidOrb.add(rim);
			}
			voidOrb.position.copy(targetMesh.position);
			voidOrb.position.y += .3;
			bScene.add(voidOrb);
			const dStart = battleNow();
			let dPrev = dStart;
			(function animateVoid() {
				const dNow = battleNow();
				const dStep = battleFxStepSeconds(dPrev, dNow) * 60;
				dPrev = dNow;
				const dt = (dNow - dStart) / 560;
				if (dt >= 1 || fxBattleEnded()) {
					try {
						bScene.remove(voidOrb);
						if (disposeFn) disposeFn(voidOrb);
					} catch (e) {}
					;
					return;
				}
				const s = 1.4 - dt * 1.1;
				voidOrb.scale.setScalar(Math.max(.05, s));
				voidOrb.rotation.y += .25 * fxSpin * fxSpeed * dStep;
				coreMat.opacity = .78 * (1 - dt);
				rimMats.forEach((rimMat, i) => {
					rimMat.opacity = (.62 - i * .08) * (1 - dt);
				});
				requestAnimationFrame(animateVoid);
			})();
		} else if (element === "light") {
			const rayGroup = markBattleTransient(new THREE.Group());
			// 2026/12/09 追加: 光の筋の本数と開始角度をキャラごとに変える
			const rayCount = fxProfile ? 3 + Math.round(Math.abs(fxSpin * 10) % 3) : 4;
			const rayBaseAngle = fxProfile && typeof fxProfile.slashAngle === "number" ? fxProfile.slashAngle : 0;
			for (let i = 0; i < rayCount; i++) {
				const rayGeo = new THREE.PlaneGeometry(.06, .9);
				const rayMat = new THREE.MeshBasicMaterial({
					color,
					transparent: true,
					opacity: .55,
					side: THREE.DoubleSide
				});
				const ray = new THREE.Mesh(rayGeo, rayMat);
				ray.rotation.z = rayBaseAngle + Math.PI / rayCount * i;
				rayGroup.add(ray);
			}
			rayGroup.position.copy(targetMesh.position);
			rayGroup.position.y += .3;
			bScene.add(rayGroup);
			const lStart = battleNow();
			let lPrev = lStart;
			(function animateRay() {
				const lNow = battleNow();
				const lStep = battleFxStepSeconds(lPrev, lNow) * 60;
				lPrev = lNow;
				const lt = (lNow - lStart) / 460;
				if (lt >= 1 || fxBattleEnded()) {
					try {
						bScene.remove(rayGroup);
						if (disposeFn) disposeFn(rayGroup);
					} catch (e) {}
					;
					return;
				}
				rayGroup.rotation.z += .05 * fxSpin * fxSpeed * lStep;
				rayGroup.scale.setScalar(1 + lt * .8);
				rayGroup.children.forEach((r) => {
					r.material.opacity = .55 * (1 - lt);
				});
				requestAnimationFrame(animateRay);
			})();
		}
	}
	const start = battleNow();
	const duration = opts.skill ? 720 : 550;
	let prevFxAt = start;
	(function animateEffect() {
		const fxNow = battleNow();
		const stepSec = battleFxStepSeconds(prevFxAt, fxNow);
		prevFxAt = fxNow;
		const frameScale = stepSec * 60;
		const t = (fxNow - start) / duration;
		if (t >= 1 || fxBattleEnded()) {
			disposeElementParticleGroup(group, particleMat);
			return;
		}
		particleMat.opacity = .95 * (1 - t);
		group.children.forEach((p) => {
			if (p.userData.orbit) {
				// 2026/12/09 追加: orbit/spiral の粒は中心の周りを回りながら上がる
				const ob = p.userData.orbit;
				ob.angle += .16 * fxSpin * fxSpeed * frameScale;
				p.position.x = Math.cos(ob.angle) * ob.radius;
				p.position.z = Math.sin(ob.angle) * ob.radius * .6;
				ob.y += ob.rise * stepSec;
				p.position.y = ob.y;
			} else {
				p.position.x += p.userData.vel.x * stepSec;
				p.position.y += p.userData.vel.y * stepSec;
				p.position.z += p.userData.vel.z * stepSec;
				if (fxPattern === "wave") {
					p.position.y += Math.sin(t * 18 + (p.userData.wavePhase || 0)) * .012 * frameScale;
				}
				// rain は下向きに落ち続けるので重力は弱め、fountain は強めに落ちて噴水らしくする
				const gravity = fxPattern === "rain" ? .01 : fxPattern === "fountain" ? .11 : fxPattern === "converge" ? .015 : .05;
				p.userData.vel.y -= gravity * frameScale;
			}
			p.rotation.x += .2 * fxSpin * frameScale;
			p.rotation.y += .15 * fxSpin * frameScale;
		});
		requestAnimationFrame(animateEffect);
	})();
}
function spawnHealEffect(mesh, opts = {}) {
	const bScene = window.battleScene;
	if (!mesh || !bScene) return;
	const color = typeof opts.color === "number" ? opts.color : 6021242;
	spawnWhiteHealRing(mesh);
	const group = markBattleTransient(new THREE.Group());
	// 2026/12/16 モーション点検loop10: 固定16個が粒子密度設定(軽量0.5)を無視していた
	const healDensity = typeof window.getEffectDensity === "function" ? window.getEffectDensity() : 1;
	const count = Math.min(16, Math.max(1, Math.round(16 * healDensity)));
	for (let i = 0; i < count; i++) {
		const p = new THREE.Mesh(new THREE.SphereGeometry(.035 + Math.random() * .02, 6, 6), new THREE.MeshBasicMaterial({
			color,
			transparent: true,
			opacity: .9
		}));
		const angle = i / count * Math.PI * 2 + Math.random() * .3;
		const radius = .25 + Math.random() * .25;
		p.position.set(Math.cos(angle) * radius, Math.random() * .2, Math.sin(angle) * radius * .6);
		p.userData.angle = angle;
		p.userData.radius = radius;
		p.userData.riseSpeed = .9 + Math.random() * .6;
		group.add(p);
	}
	group.position.copy(mesh.position);
	bScene.add(group);
	const start = battleNow();
	const duration = 750;
	const battleAtHeal = window.battleState;
	let prevHealAt = start;
	(function animateHeal() {
		const healNow = battleNow();
		const stepSec = battleFxStepSeconds(prevHealAt, healNow);
		prevHealAt = healNow;
		const t = (healNow - start) / duration;
		const disposeFn = window.disposeModel;
		if (t >= 1 || battleAtHeal && window.battleState !== battleAtHeal) {
			try {
				bScene.remove(group);
				if (disposeFn) disposeFn(group);
			} catch (e) {}
			return;
		}
		group.children.forEach((p) => {
			p.userData.angle += .06 * stepSec * 60;
			p.position.x = Math.cos(p.userData.angle) * p.userData.radius * (1 - t * .3);
			p.position.z = Math.sin(p.userData.angle) * p.userData.radius * .6 * (1 - t * .3);
			p.position.y += p.userData.riseSpeed * stepSec;
			p.material.opacity = .9 * (1 - t);
		});
		requestAnimationFrame(animateHeal);
	})();
}
function showBattleResourceCallout(title, detail, theme) {
	let el = document.getElementById("battle-resource-callout");
	if (!el) {
		el = document.createElement("div");
		el.id = "battle-resource-callout";
		document.body.appendChild(el);
	}
	el.className = `battle-resource-callout ${theme}`;
	// 2026/12/04 B-1: detail には仲間の名前が入るのでエスケープする (呼び出し側は平文しか渡さない)
	el.innerHTML = `<strong>${escapeHtml(title)}</strong><span>${escapeHtml(detail)}</span>`;
	el.classList.remove("show");
	void el.offsetWidth;
	el.classList.add("show");
	// 2026/11/26 修正: 生 setTimeout から setBattleTimeout に変更。
	// 戦闘終了時に clearAllBattleTimeouts() で確実に消えるようにする。
	// これにより、戦闘が素早く切り替わっても前の戦闘のポップアップが次の画面で消えることがなくなる。
	const withTimer = showBattleResourceCallout;
	clearTimeout(withTimer.timer);
	const setBT = typeof window.setBattleTimeout === "function" ? window.setBattleTimeout : setTimeout;
	// loop30: 資源コールアウトだけ倍速・縦持ちに追随せず次の行動へ残っていた
	const calloutScale = typeof window.battleTimeScale === "number" && window.battleTimeScale > 0 ? window.battleTimeScale : 1;
	el.style.animationDuration = `${.32 / calloutScale}s`;
	const calloutHeld = window.portraitHeldTimeout;
	// 縦持ち保留タイマーは戦闘スコープ外のため、世代が古い消去で新しい表示を消さない
	const calloutSeq = withTimer.seq = (withTimer.seq || 0) + 1;
	const hideCalloutIfCurrent = () => {
		if (withTimer.seq === calloutSeq) el?.classList.remove("show");
	};
	withTimer.timer = typeof calloutHeld === "function" ? calloutHeld(hideCalloutIfCurrent, 1500 / calloutScale) : setBT(hideCalloutIfCurrent, 1500 / calloutScale);
}
/**
* ふっかつのくすり使用時の専用モーション (2026/08/03 追加)
* きずぐすりより派手に: 金色の光の柱が上から降りてきて、粒子も多め・長め。
*/
function spawnReviveEffect(mesh, opts = {}) {
	const bScene = window.battleScene;
	if (!mesh || !bScene) return;
	spawnHealEffect(mesh, opts);
	const color = 0xffd24a;
	const beam = markBattleTransient(new THREE.Mesh(new THREE.CylinderGeometry(.18, .35, 1.8, 16, 1, true), new THREE.MeshBasicMaterial({
		color,
		transparent: true,
		opacity: .5,
		side: THREE.DoubleSide
	})));
	beam.position.copy(mesh.position);
	beam.position.y += .9;
	bScene.add(beam);
	const start = battleNow();
	const duration = 800;
	const battleAtBeam = window.battleState;
	let prevBeamAt = start;
	(function animateBeam() {
		const beamNow = battleNow();
		const beamStep = battleFxStepSeconds(prevBeamAt, beamNow) * 60;
		prevBeamAt = beamNow;
		const t = (beamNow - start) / duration;
		if (t >= 1 || battleAtBeam && window.battleState !== battleAtBeam) {
			try {
				bScene.remove(beam);
				const disposeFn = window.disposeModel;
				if (disposeFn) disposeFn(beam);
			} catch (e) {}
			;
			return;
		}
		beam.rotation.y += .1 * beamStep;
		beam.material.opacity = .5 * (1 - t);
		beam.scale.x = beam.scale.z = 1 + t * .4;
		requestAnimationFrame(animateBeam);
	})();
}
function spawnSkillChargeEffect(model, element) {
	const bScene = window.battleScene;
	if (!model || !bScene) return;
	const elementColor = ELEMENT_EFFECT_COLORS[element] || 0xffe066;
	// 2026/12/09 追加: 溜めの粒の色・形・回る向き・集まり方をキャラごとに変える
	const chargeProfile = model.userData && model.userData.characterMotionProfile || (typeof characterMotionProfileForMesh === "function" ? characterMotionProfileForMesh(model) : null);
	let color = elementColor;
	if (chargeProfile && typeof chargeProfile.fxColor === "number") {
		const mixed = new THREE.Color(chargeProfile.fxColor);
		mixed.lerp(new THREE.Color(elementColor), .3);
		color = mixed.getHex();
	}
	const chargeSpin = chargeProfile && typeof chargeProfile.fxSpin === "number" ? chargeProfile.fxSpin : 1;
	const chargeSpeed = chargeProfile && typeof chargeProfile.fxSpeed === "number" ? chargeProfile.fxSpeed : 1;
	const chargePattern = chargeProfile && typeof chargeProfile.fxPattern === "string" ? chargeProfile.fxPattern : "converge";
	const chargeBaseCount = chargeProfile && typeof chargeProfile.fxCountMult === "number" ? Math.min(24, Math.max(8, Math.round(16 * chargeProfile.fxCountMult))) : 16;
	// 2026/12/16 モーション点検loop10: ため粒子の固定数にも密度設定を掛ける(上限24は維持)
	const chargeDensity = typeof window.getEffectDensity === "function" ? window.getEffectDensity() : 1;
	const count = Math.min(24, Math.max(1, Math.round(chargeBaseCount * chargeDensity)));
	const group = markBattleTransient(new THREE.Group());
	for (let i = 0; i < count; i++) {
		const geo = chargeProfile ? getCharacterParticleGeometry(chargeProfile.fxShape, element) : new THREE.SphereGeometry(.035 + Math.random() * .025, 6, 6);
		const mat = new THREE.MeshBasicMaterial({
			color,
			transparent: true,
			opacity: .9
		});
		const p = new THREE.Mesh(geo, mat);
		if (chargeProfile) p.scale.setScalar(.5);
		const angle = i / count * Math.PI * 2 + Math.random() * .4;
		const radius = .35 + Math.random() * .15;
		p.userData.angle = angle;
		p.userData.radius = radius;
		p.userData.speed = (4.2 + Math.random() * 2.2) * chargeSpin * chargeSpeed;
		p.userData.riseY = (.02 + Math.random() * .02) * (chargePattern === "fountain" || chargePattern === "rise" ? 2.2 : 1);
		p.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
		group.add(p);
	}
	group.position.copy(model.position);
	bScene.add(group);
	const start = battleNow();
	const duration = 560;
	const battleAtCharge = window.battleState;
	let prevChargeAt = start;
	(function animateCharge() {
		const chargeNow = battleNow();
		const chargeStepSec = battleFxStepSeconds(prevChargeAt, chargeNow);
		prevChargeAt = chargeNow;
		const chargeFrame = chargeStepSec * 60;
		const t = (chargeNow - start) / duration;
		const disposeFn = window.disposeModel;
		if (t >= 1 || !bScene.children.includes(group) || battleAtCharge && window.battleState !== battleAtCharge) {
			try {
				bScene.remove(group);
				if (disposeFn) disposeFn(group);
			} catch (e) {}
			return;
		}
		group.children.forEach((p) => {
			p.userData.angle += p.userData.speed * chargeStepSec;
			// converge のキャラは中心へ集まり、orbit/spiral のキャラは半径を保って回る
			p.userData.radius *= Math.pow(chargePattern === "orbit" || chargePattern === "spiral" ? .995 : .965, chargeFrame);
			p.position.x = Math.cos(p.userData.angle) * p.userData.radius;
			p.position.z = Math.sin(p.userData.angle) * p.userData.radius;
			p.position.y += p.userData.riseY * chargeFrame;
			p.material.opacity = .9 * (1 - t);
		});
		requestAnimationFrame(animateCharge);
	})();
}
/** ボスの必殺技の「ため」の光(2026/12/03 第14弾 di): 足元に属性色の光の輪が脈打つ。
*  1050ms のためが終わったら消える。spawnSkillChargeEffect(集まる粒子)と一緒に使う。 */
/** 2026/12/16 修正(モーション点検loop15): ボスため輪の寸法をモデル実寸から
* 決める。輪はシーン直下(ワールド座標)なので、battleModelWorldMetrics の
* 前面半径・高さから外径を決め、従来の外径0.60に対する倍率で出す。
* 味方サイズ(高さ約0.95)では従来寸法にほぼ一致する。 */
function bossChargeGlowLayout(mesh) {
	const m = battleModelWorldMetrics(mesh);
	const outerWorld = Math.min(2.6, Math.max(m.frontRadius + .25, m.height * .42));
	return {
		outerWorld,
		groupScale: outerWorld / .6,
		height: m.height,
		frontRadius: m.frontRadius,
		baseScale: m.baseScale
	};
}
window.bossChargeGlowLayout = bossChargeGlowLayout;
function spawnBossChargeGlow(mesh, element) {
	void element;
	if (!mesh) return;
	// GLBボス(ロックゴーレム等)がため予告モーションを出すための目印。
	// 2026/12/16 変更: 足元の輪の表示は削除した(ユーザーの「足元のわっか
	// 全部削除」)。咆哮モーション判定に使う記録だけ残す。集まる粒子・
	// バッジ・予告表示は別経路で従来どおり出る。
	if (mesh.userData) mesh.userData.bossChargeGlowAt = battleNow();
}
/** 支援技専用モーション。攻撃モーションを流用せず、役割ごとに姿勢を変える。
*  2026/12/03(第14弾 di): 役割ごとの見た目をはっきり分けた。
*  バフ=両腕を上げて大きく跳ぶ / 回復=両手を前に出して1回転 / 復活=いちばん大きく跳んで両腕を天へ /
*  デバフ=後ろに下がって右腕を突き出す / 挑発=腕を広げて踏み込む。終わったら元の姿勢に戻す。
*  腕はブロックヒーロー(ミキサーが腕を動かす)以外だけ手で上げる。
*  役割ごとの大きさの表は関数の中に置く(actual_logic_loader が関数だけを抜き出すため)。 */
/** 桜餅の味方全体バフ必殺モーション設定 (2026/12/13)。
*  蒸したての桜餅がぷるんと跳ね、巾着から甘い粒をまく。
*  2026/12/18 変更: 25%表示の影でも技が読めるよう、A案の腕も
*  姿勢の一部として使い、バフ/回復/複合で体の形を分ける。
*  既存「ほくほく」はこの形へ置き換え、二重には動かさない。
*  数値・持続ターン(現行3ターン)は不変で、ここは見た目だけ。
*  2026/12/16 変更(ユーザー要望「バフ・デバフ系をもっと時間を作って」):
*  総尺1600→1950ms。内部境界は旧 effectAt 0.325 が支援共通の発動点
*  0.42 に来るよう前後を比例配分した(構え区間は伸ばし、拡散〜余韻も
*  順序と相対間隔を保ったまま残り58%へ収める)。 */
const SAKURAMOCHI_BUFF_MOTION = {
	durationMs: 1950,
	timeline: {
		crouchEnd: .226,
		stretchEnd: .42,
		peakEnd: .549,
		scatterEnd: .742,
		// 表情: 溜め(しゃがみ)は通常の閉じ目、二段目の頂点では喜、
		// 着地の瞬間は閉じ目、揺れが収まったら通常へ戻す
		expressionStart: .433,
		expressionEnd: .674,
		crouchBlinkEnd: .226,
		landingBlinkFrom: .742,
		landingBlinkTo: .863,
		effectAt: .42
	},
	body: {
		crouchY: .07,
		crouchScaleX: .1,
		crouchScaleY: .14,
		hopHeight: .34,
		stretchScaleX: .055,
		stretchScaleY: .085,
		forward: .22,
		sway: .11,
		wobbleCycles: 3
	},
	pouch: {
		lag: .1,
		swing: .42,
		lift: .055,
		openScale: 1.16,
		foldSpread: .75,
		cordLoosen: 1.35,
		knotLift: .035
	},
	// 塩漬けの花は蕾ではないので「咲く」のではなく、縮れた花びらが
	// ふわりと開いて少し大きくなる動きで山を作る
	flower: {
		lag: .14,
		sway: .12,
		openScale: 1.22,
		openTilt: .14,
		petalSpread: .38
	},
	leaf: {
		steamScale: .045,
		flutter: .035,
		lag: .08
	},
	particles: {
		steamCount: 6,
		grainCount: 10,
		steamColor: 0xfff4e0,
		grainColors: [
			0xffd36e,
			0xff9fca,
			0xfff3d6
		],
		effectDurationMs: 1100,
		steamSize: .075,
		grainSize: .055,
		arcHeight: .85
	},
	aura: {
		petalCount: 2,
		ringRadius: .6,
		petalColor: 0xffb7cd,
		ringColor: 0xffd36e,
		opacity: .72,
		spinSpeed: .9,
		bob: .035
	}
};
if (typeof window !== "undefined") window.SAKURAMOCHI_BUFF_MOTION = SAKURAMOCHI_BUFF_MOTION;
/** 支援技モーションの長さ(戦闘仮想時計のms)。
*  2026/12/16 変更(ユーザー要望「バフ・デバフ系をもっと時間を作って
*  モーションしてほしい」): バフ/回復1400→1750、デバフ/挑発1300→1650、
*  復活1650→2050、桜餅全体バフ1600→1950、受け側反応900→1100。
*  効果・数字・ログ・輪・受け側反応の開始は、構えの山である42%地点へ
*  寄せ、残り58%で効果が広がって余韻から戻る配分にする。攻撃モーション
*  長・当たる瞬間・ダメージ・効果量・持続ターン・成功率・MPは不変。 */
const SUPPORT_EFFECT_AT_RATIO = .42;
const SUPPORT_AFTERGLOW_MS = 120;
function getSupportSkillMotionDuration(role = "buff") {
	const durations = {
		buff: 1750,
		taunt: 1650,
		heal: 1750,
		revive: 2050,
		debuff: 1650
	};
	return durations[role] || 1650;
}
/** 支援モーション開始から効果発生(42%地点)までの仮想ms。durationMs は桜餅等の上書き用。 */
function getSupportSkillEffectDelayMs(role = "buff", durationMs) {
	const duration = typeof durationMs === "number" && durationMs > 0 ? durationMs : getSupportSkillMotionDuration(role);
	return Math.round(duration * SUPPORT_EFFECT_AT_RATIO);
}
/** 2026/12/16 変更ぶんの延長量(仮想ms)。協力・対戦は対象ごとの効果
*  イベント待ちを延ばさず、技宣言側だけをこの分だけ延ばすために使う。 */
function getSupportSkillMotionExtensionMs(role = "buff") {
	const before = {
		buff: 1400,
		taunt: 1300,
		heal: 1400,
		revive: 1650,
		debuff: 1300
	};
	return getSupportSkillMotionDuration(role) - (before[role] || 1300);
}
/** 2026/12/18 変更(ユーザー依頼): 動きを減らす設定で止めるのは画面全体の
* ゆれと大きなフラッシュだけ(graphics-settings.ts の倍率が0になる)。
* 支援技の構え・受け側の反応などキャラ単体の手応えになる動きは、
* reduced-motion でも振幅を落とさず残す。長さ・効果発生時点も不変。 */
function supportReducedMotionAmp() {
	return 1;
}
// 2026/12/14 リリース前点検: 支援技・受け側反応・アイテム使用は rAF で体を動かすが、
// 待機ループ(updateAttackMotions)と共通表示処理が毎フレーム位置・大きさ・傾き・
// 表情を上書きしていたため、桜餅の必殺バフ等が実画面でほぼ消えていた。
// 実行中は数えて待機側を止める(数値・長さ・当たる瞬間は不変)。
function beginOverlayMotion(mesh) {
	if (!mesh) return;
	mesh.userData = mesh.userData || {};
	mesh.userData.overlayMotionCount = (mesh.userData.overlayMotionCount || 0) + 1;
}
function endOverlayMotion(mesh) {
	if (!mesh || !mesh.userData) return;
	mesh.userData.overlayMotionCount = Math.max(0, (mesh.userData.overlayMotionCount || 0) - 1);
}
const activeOverlayMotions = new Set();
function startOverlayMotion(mesh, onCancel) {
	beginOverlayMotion(mesh);
	let rafId = null;
	const handle = {
		mesh,
		done: false,
		schedule(fn) {
			if (handle.done) return;
			rafId = requestAnimationFrame(() => {
				rafId = null;
				if (!handle.done) fn();
			});
		},
		complete() {
			if (handle.done) return;
			handle.done = true;
			if (rafId !== null) {
				cancelAnimationFrame(rafId);
				rafId = null;
			}
			activeOverlayMotions.delete(handle);
			endOverlayMotion(mesh);
		},
		cancel() {
			if (handle.done) return;
			handle.done = true;
			if (rafId !== null) {
				cancelAnimationFrame(rafId);
				rafId = null;
			}
			activeOverlayMotions.delete(handle);
			try {
				if (onCancel) onCancel();
			} finally {
				endOverlayMotion(mesh);
			}
		}
	};
	activeOverlayMotions.add(handle);
	return handle;
}
function cancelOverlayMotionsForMesh(mesh) {
	if (!mesh) return;
	[...activeOverlayMotions].filter((h) => h.mesh === mesh).forEach((h) => h.cancel());
}
function cancelOverlayMotionsForModels(models) {
	if (!Array.isArray(models)) return;
	const targets = new Set(models.filter(Boolean));
	[...activeOverlayMotions].filter((h) => targets.has(h.mesh)).forEach((h) => h.cancel());
}
function cancelAllOverlayMotions() {
	[...activeOverlayMotions].forEach((h) => h.cancel());
}
window.startOverlayMotion = startOverlayMotion;
window.cancelOverlayMotionsForMesh = cancelOverlayMotionsForMesh;
window.cancelOverlayMotionsForModels = cancelOverlayMotionsForModels;
window.cancelAllOverlayMotions = cancelAllOverlayMotions;
function triggerSupportSkillMotion(mesh, role = "buff", skillName, opts) {
	if (!mesh) return;
	mesh.userData = mesh.userData || {};
	mesh.userData.supportMotionCount = (mesh.userData.supportMotionCount || 0) + 1;
	// 役割ごとのモーションの大きさ(2026/12/03 第14弾 di: 攻撃と同じくらい分かりやすく大きくした)。
	// forward: 前に出る距離(+は敵側へ。デバフだけ後ろに下がるのでマイナス)。
	// hop: 跳ぶ高さ(デバフはマイナスで身を引くように沈む)。spin: 回る角度(回復は1回転、復活は半回転)。
	// armRaise: 両腕を前に上げる角度。armSpread: 腕を横に開く角度。
	// 2026/12/16 変更(ユーザー要望): 構え→発動(42%)→効果が広がる→余韻が
	// 読めるよう長くした(buff/heal 1750ms、taunt/debuff 1650ms、
	// revive 2050ms)。数値・効果量は不変で、効果の発生時点は呼び出し側が
	// getSupportSkillEffectDelayMs の42%地点へ寄せる。
	const profiles = {
		buff: {
			duration: 1750,
			forward: .42,
			hop: .34,
			spin: 0,
			armRaise: 1.25,
			armSpread: .35
		},
		taunt: {
			duration: 1650,
			forward: .38,
			hop: .3,
			spin: 0,
			armRaise: .9,
			armSpread: .65
		},
		heal: {
			duration: 1750,
			forward: .2,
			hop: .26,
			spin: Math.PI * 2,
			armRaise: 1,
			armSpread: .15
		},
		revive: {
			duration: 2050,
			forward: .3,
			hop: .46,
			spin: Math.PI,
			armRaise: 1.45,
			armSpread: .45
		},
		debuff: {
			duration: 1650,
			forward: -.26,
			hop: -.06,
			spin: 0,
			armRaise: 1.2,
			armSpread: .1
		}
	};
	const profile = profiles[role] || {
		duration: 1650,
		forward: .16,
		hop: .06,
		spin: 0,
		armRaise: 0,
		armSpread: 0
	};
	// キャラ単体の動きは reduced-motion でも残す(止めるのは画面全体のゆれ/フラッシュだけ)
	const supportMotionAmp = typeof supportReducedMotionAmp === "function" ? supportReducedMotionAmp() : 1;
	profile.forward *= supportMotionAmp;
	profile.hop *= supportMotionAmp;
	profile.spin *= supportMotionAmp;
	profile.armRaise *= supportMotionAmp;
	profile.armSpread *= supportMotionAmp;
	// 2026/12/09 追加: 役割の動きはそのままに、キャラごとの味付けを重ねる。
	// mesh に付いたプロファイルだけを見る(関数だけ抜き出すテストでも動くように)。
	let charProfile = mesh.userData && mesh.userData.characterMotionProfile || null;
	if (!charProfile && typeof characterMotionProfileForMesh === "function") {
		try {
			charProfile = characterMotionProfileForMesh(mesh);
		} catch (e) {
			charProfile = null;
		}
	}
	const supportStyle = charProfile && typeof charProfile.supportStyle === "string" ? charProfile.supportStyle : "";
	// 2026/12/13 変更(ユーザー要望): 桜餅専用「ほくほく」は、巾着から甘い粒をまく
	// 全体バフ必殺モーションへ置き換える。二重には動かさない。
	// 関数だけ抜き出すテストでは設定値が無い場合があるため、そのときは従来尺だけ使う。
	const sakuraBuff = typeof SAKURAMOCHI_BUFF_MOTION !== "undefined" ? SAKURAMOCHI_BUFF_MOTION : { durationMs: 1950 };
	const isHokuhoku = supportStyle === "hokuhoku" || charProfile && charProfile.name === "桜餅" || !!(mesh.userData && mesh.userData.isSakuramochi && !mesh.userData.isDrawnAllyModel);
	if (isHokuhoku) profile.duration = Math.max(profile.duration, sakuraBuff.durationMs || 1950);
	// 2026/12/18 変更(ユーザー要望「画面を25%に縮めた影でも技の違いが読めるか」):
	// 従来は桜餅の支援技が役割によらず全部同じ「ほくほく」姿勢で、回復
	// 「やさしいお茶会」も複合「ほくほくガード」もバフ「みんな応援！」と
	// 体の形が区別できなかった。粒・蒸気より先に体の姿勢で分ける。
	// バフ=低く潰れて高く跳ね両腕を大きく開くY字 / 回復=跳ねず前へ
	// お辞儀して両腕を低く差し出し左右へ揺れる / 複合=低く横に広がって
	// 腕を体の前で構える台形。総尺1950ms・発動点42%・数値は不変。
	const sakuraVariant = !isHokuhoku ? null : skillName === "ほくほくガード" ? "guard" : role === "heal" ? "heal" : "buff";
	// 2026/11/12 追加: 主人公の3Dモデルは、回復・補助のとくぎで「うなずく」動きを流す
	// 2026/12/16 修正(loop13): クリップ(0.67秒)が支援モーション(1650〜2050ms)より
	// 先に終わって待機へ戻っていたため、確定したモーション長を渡す。
	if (mesh.userData && mesh.userData.isBlockyHero && typeof window.playBlockyHeroClip === "function" && !(opts && typeof opts.resumeElapsedMs === "number" && opts.resumeElapsedMs > 0)) {
		window.playBlockyHeroClip(mesh, "emote-yes", { durationMs: profile.duration });
	}
	const supportAmp = charProfile && typeof charProfile.flavorAmp === "number" ? charProfile.flavorAmp : 1;
	const supportSpinDir = charProfile && charProfile.spinDir === -1 ? -1 : 1;
	// loop9: 再配置で新モデルへ移すときは経過時間を保って再開する。
	// 発動の山(42%)を二度出さず、終了時刻も元のままにする。
	const resumeElapsedMs = opts && typeof opts.resumeElapsedMs === "number" && opts.resumeElapsedMs > 0 ? Math.min(opts.resumeElapsedMs, Math.max(0, profile.duration - 1)) : 0;
	const start = battleNow() - resumeElapsedMs;
	mesh.userData._supportMotionResume = {
		role,
		skillName: skillName || null,
		start,
		duration: profile.duration
	};
	// 2026/12/15 夜間点検: 開始時点の跳ね・強調表示を基準として捕捉すると、
	// 終了時に浮いたまま残ったり膨らんだまま戻ったりした。基準は定位置から取り、
	// 開始時点のずれは最初の2割で吸収する。
	const startPos = {
		x: mesh.position.x,
		y: mesh.position.y,
		z: mesh.position.z
	};
	const baseY = 0;
	const baseX = typeof mesh.userData.baseX === "number" ? mesh.userData.baseX : mesh.position.x;
	// loop54: 強調中の前進・拡大を支援モーションの基準へ含める(開始・終了で跳ばない)
	const baseZ = (typeof mesh.userData.baseZ === "number" ? mesh.userData.baseZ : mesh.position.z) + (typeof mesh.userData._residentZOffset === "number" ? mesh.userData._residentZOffset : 0);
	const baseRotY = typeof mesh.userData.baseRotationY === "number" ? mesh.userData.baseRotationY : mesh.rotation.y;
	const baseRot = 0;
	const baseRotX = 0;
	const ud = mesh.userData;
	// 2026/12/13 ユーザー指示: ゴーレム/龍の技は素材アニメーションで溜める。
	// 支援技でも前半を溜め(咆哮/構え)にして、効果の瞬間と長さは変えない。
	if (typeof bossSkillChargeKindForMesh === "function" && bossSkillChargeKindForMesh(mesh)) {
		ud.bossSkillChargeAnim = {
			start,
			duration: profile.duration,
			role
		};
	}
	const useArms = !!(ud && ud.armL && ud.armR && !ud.isBlockyHero);
	const armLBase = useArms ? {
		x: ud.armL.rotation.x,
		y: ud.armL.rotation.y,
		z: ud.armL.rotation.z
	} : null;
	const armRBase = useArms ? {
		x: ud.armR.rotation.x,
		y: ud.armR.rotation.y,
		z: ud.armR.rotation.z
	} : null;
	const residentFactor = typeof residentScaleFactor === "function" ? residentScaleFactor(mesh) : 1;
	const baseScale = typeof mesh.userData.baseScale === "number" && mesh.userData.baseScale > 0 ? {
		x: mesh.userData.baseScale * residentFactor,
		y: mesh.userData.baseScale * residentFactor,
		z: mesh.userData.baseScale * residentFactor
	} : mesh.scale && typeof mesh.scale.x === "number" ? {
		x: mesh.scale.x,
		y: mesh.scale.y,
		z: mesh.scale.z
	} : null;
	const headGroup = ud && (ud.sakuramochiParts && ud.sakuramochiParts.headGroup || ud.headGroup) ? ud.sakuramochiParts && ud.sakuramochiParts.headGroup || ud.headGroup : null;
	const headBase = headGroup ? {
		x: headGroup.rotation.x,
		z: headGroup.rotation.z
	} : null;
	let steamFired = resumeElapsedMs >= profile.duration * .42;
	let blinkSet = false;
	let joySet = false;
	if (isHokuhoku && ud) ud.sakuramochiBuffMotionActive = true;
	const baseExpression = ud && typeof ud.expression === "string" ? ud.expression : "normal";
	// 桜餅のパーツ基準姿勢。巾着・塩漬けの花・葉だけを動かし、終わったら必ず戻す。
	const snapshotPart = (part) => !part || !part.position || !part.rotation || !part.scale ? null : {
		part,
		position: {
			x: part.position.x,
			y: part.position.y,
			z: part.position.z
		},
		rotation: {
			x: part.rotation.x || 0,
			y: part.rotation.y || 0,
			z: part.rotation.z || 0
		},
		scale: {
			x: part.scale.x,
			y: part.scale.y,
			z: part.scale.z
		},
		visible: part.visible
	};
	const restorePart = (snap) => {
		if (!snap) return;
		snap.part.position.set(snap.position.x, snap.position.y, snap.position.z);
		if (typeof snap.part.rotation.set === "function") snap.part.rotation.set(snap.rotation.x, snap.rotation.y, snap.rotation.z);
		else {
			snap.part.rotation.x = snap.rotation.x;
			snap.part.rotation.y = snap.rotation.y;
			snap.part.rotation.z = snap.rotation.z;
		}
		snap.part.scale.set(snap.scale.x, snap.scale.y, snap.scale.z);
		snap.part.visible = snap.visible;
	};
	const sakuraParts = isHokuhoku && ud ? {
		pochette: snapshotPart(ud.pochette),
		flower: snapshotPart(ud.flowerGroup),
		leaf: snapshotPart(ud.sakuraLeafMesh),
		leafOutline: snapshotPart(ud.sakuraLeafOutline),
		leafVeins: snapshotPart(ud.leafVeinGroup),
		folds: (ud.pochetteParts && ud.pochetteParts.folds || []).map(snapshotPart),
		cordRing: snapshotPart(ud.pochetteParts && ud.pochetteParts.cordRing),
		cordKnot: snapshotPart(ud.pochetteParts && ud.pochetteParts.cordKnot),
		cordEnds: (ud.pochetteParts && ud.pochetteParts.cordEnds || []).map(snapshotPart)
	} : null;
	let supportCleaned = false;
	const cleanupSupport = (cancelled) => {
		if (supportCleaned) return;
		supportCleaned = true;
		// キャンセル時(ひんし・戦闘終了・再配置)は体を定位置へ戻さない。
		// 倒れた姿勢や新しいモデルの配置を上書きしないため。腕・パーツ・
		// 表情などの後始末だけは通常終了と同じく必ず行う。
		// 周LN: 決着(settle)後に終わった場合も、勝利ポーズ・逃走・
		// リザルト側の姿勢・表情を開始時点へ戻し直さない。
		const settledAfterSupport = !!(ud && ud.battleEndSettled);
		if (!cancelled && !settledAfterSupport) {
			mesh.position.x = baseX;
			mesh.position.z = baseZ;
			mesh.position.y = baseY;
			mesh.rotation.y = baseRotY;
			mesh.rotation.z = baseRot;
			mesh.rotation.x = baseRotX;
		}
		if (useArms && armLBase && armRBase) {
			ud.armL.rotation.set(armLBase.x, armLBase.y, armLBase.z);
			ud.armR.rotation.set(armRBase.x, armRBase.y, armRBase.z);
		}
		if (!cancelled && !settledAfterSupport && baseScale && mesh.scale && typeof mesh.scale.set === "function") {
			mesh.scale.set(baseScale.x, baseScale.y, baseScale.z);
		}
		if (headGroup && headBase) {
			if (ud && typeof ud.setSakuramochiHeadTilt === "function") {
				ud.setSakuramochiHeadTilt(headBase.x, headBase.z);
			} else {
				headGroup.rotation.x = headBase.x;
				headGroup.rotation.z = headBase.z;
			}
		}
		if (sakuraParts) {
			[
				sakuraParts.pochette,
				sakuraParts.flower,
				sakuraParts.leaf,
				sakuraParts.leafOutline,
				sakuraParts.leafVeins,
				sakuraParts.cordRing,
				sakuraParts.cordKnot,
				...sakuraParts.folds,
				...sakuraParts.cordEnds
			].forEach(restorePart);
			(ud && ud.flowerPetals || []).forEach((pivot) => {
				if (pivot && pivot.rotation && typeof pivot.userData.baseRotationX === "number") {
					pivot.rotation.x = pivot.userData.baseRotationX;
				}
			});
		}
		// 表情・閉じ目は、途中で切り替えが止まっても必ず戻す
		// (技のあと顔が消えたままにならないための守り。2026/12/14)
		// 周LN: 決着後は勝利のにっこり顔など決着側の表情を上書きしない。
		if (!settledAfterSupport && ud && typeof ud.setExpression === "function") {
			try {
				ud.setExpression(baseExpression);
			} catch (e) {}
		}
		if (ud && typeof ud.setBlink === "function") {
			try {
				ud.setBlink(false);
			} catch (e) {}
		}
		if (ud) ud.sakuramochiBuffMotionActive = false;
		// 支援の溜め予約を残すとゴーレムのため咆哮が以後ずっと出なくなる
		if (ud && ud.bossSkillChargeAnim && ud.bossSkillChargeAnim.start === start) delete ud.bossSkillChargeAnim;
		if (ud) ud.supportMotionCount = Math.max(0, (ud.supportMotionCount || 1) - 1);
		if (ud && ud._supportMotionResume && ud._supportMotionResume.start === start) delete ud._supportMotionResume;
		overlayHandle.complete();
		// バフが続いている間は待機でも塩漬けの花を開いたままにする
		if (!cancelled && isHokuhoku && ud && ud.fighter && typeof syncSakuramochiBuffAura === "function") {
			try {
				syncSakuramochiBuffAura(ud.fighter);
			} catch (e) {}
		}
	};
	const overlayHandle = startOverlayMotion(mesh, () => cleanupSupport(true));
	(function animateSupport() {
		const t = Math.min(1, (battleNow() - start) / profile.duration);
		// 桜餅の腕量は技ごとの姿勢ブロックで決め、腕ブロックで反映する
		let sakuraArmRaise = 0;
		let sakuraArmSpread = 0;
		// 構え(0〜0.42で溜めて盛り上がる)→発動(0.42付近が山)→余韻(ゆっくり戻る)の包絡
		const smooth = (x) => {
			const c = Math.max(0, Math.min(1, x));
			return c * c * (3 - 2 * c);
		};
		const wave = t < .42 ? smooth(t / .42) : 1 - smooth((t - .42) / .58);
		const startDecay = 1 - smooth(t / .2);
		mesh.position.x = baseX + (startPos.x - baseX) * startDecay;
		mesh.position.z = baseZ + (startPos.z - baseZ) * startDecay + wave * profile.forward * supportAmp * (Math.cos(baseRotY) >= 0 ? 1 : -1);
		// hop のキャラは二段跳び、twirl のキャラは余分に1回転する
		mesh.position.y = baseY + (startPos.y - baseY) * startDecay + (supportStyle === "hop" ? Math.abs(Math.sin(t * Math.PI * 2)) * profile.hop * supportAmp : wave * profile.hop * supportAmp);
		// loop50: 復活の半回転(spin=π)は終わりに後ろ向きのまま残り、
		// cleanup で正面へ180°跳んでいた。1回転ぶん(heal/twirl)は同姿勢で
		// 終わるのでそのまま、半回転だけ山(wave)で回して戻す。
		const spinP = Math.abs(profile.spin % (Math.PI * 2)) < 1e-9 ? t : wave;
		mesh.rotation.y = baseRotY + spinP * profile.spin * supportSpinDir + (supportStyle === "twirl" ? t * Math.PI * 2 * supportSpinDir : 0);
		mesh.rotation.z = baseRot + Math.sin(t * Math.PI * 4) * .1 * wave * (supportStyle === "sway" ? 2.2 : 1) * supportMotionAmp;
		if (supportStyle === "bow") mesh.rotation.x = wave * .32 * supportAmp * supportMotionAmp;
		// 溜めで少し縮み、発動で伸びる(全キャラ共通の構え→発動の読み取り)
		if (baseScale && mesh.scale && typeof mesh.scale.set === "function") {
			const gather = t < .3 ? smooth(t / .3) : 1 - smooth((t - .3) / .7);
			const stretch = (wave * .05 - gather * .04) * supportMotionAmp;
			mesh.scale.set(baseScale.x * (1 - stretch * .7), baseScale.y * (1 + stretch), baseScale.z * (1 - stretch * .7));
		}
		if (isHokuhoku && sakuraBuff.timeline) {
			const B = sakuraBuff;
			const tl = B.timeline;
			const seg = (a, b) => smooth((t - a) / Math.max(.001, b - a));
			const crouch = seg(0, tl.crouchEnd) * (1 - seg(tl.crouchEnd, tl.stretchEnd));
			const stretch = seg(tl.crouchEnd, tl.stretchEnd) * (1 - seg(tl.peakEnd, tl.scatterEnd));
			const hopPhase = Math.max(0, Math.min(1, (t - tl.crouchEnd) / Math.max(.001, tl.scatterEnd - tl.crouchEnd)));
			const hop = Math.pow(Math.sin(hopPhase * Math.PI), 1.25);
			const landing = seg(tl.scatterEnd, .82) * (1 - seg(.82, 1));
			const rebound = Math.sin(Math.max(0, t - tl.scatterEnd) * Math.PI * 2.2) * .035 * (1 - seg(tl.scatterEnd, 1));
			const wobble = Math.sin(Math.max(0, t - tl.peakEnd) * Math.PI * 2 * B.body.wobbleCycles) * .045 * seg(tl.peakEnd, tl.scatterEnd) * (1 - seg(tl.scatterEnd, 1));
			const open = seg(tl.stretchEnd, tl.peakEnd) * (1 - seg(tl.scatterEnd, .88));
			const steamPulse = Math.max(crouch * .45, seg(tl.stretchEnd, tl.peakEnd) * (1 - seg(tl.scatterEnd, 1)));
			// 技ごとの影の形(2026/12/18)。山(open)の姿勢を大きく分ける。
			// buff: 高く跳ねて縦に伸びる / heal: 跳ねず前へ倒れて左右へ揺れる /
			// guard: 低く沈んで横へ広がる。腕の量は下の腕ブロックで使う。
			const peak = Math.max(stretch, open);
			if (sakuraVariant === "buff") {
				sakuraArmRaise = -.55 * crouch + 2.25 * peak;
				sakuraArmSpread = -.3 * crouch + .9 * peak;
			} else if (sakuraVariant === "heal") {
				sakuraArmRaise = .35 * crouch + 1.2 * peak + Math.sin(t * Math.PI * 3) * .1 * peak;
				sakuraArmSpread = .3 * peak;
			} else if (sakuraVariant === "guard") {
				sakuraArmRaise = .55 * crouch + 1.4 * peak;
				sakuraArmSpread = -.55 * peak;
			}
			sakuraArmRaise *= supportMotionAmp;
			sakuraArmSpread *= supportMotionAmp;
			// 体の振幅は reduced-motion でも残す(境界・粒の発射時点も不変)
			const hopScale = sakuraVariant === "heal" ? .1 : sakuraVariant === "guard" ? .22 : 1.45;
			const crouchScale = sakuraVariant === "buff" ? 1.55 : 1;
			const sinkExtra = sakuraVariant === "guard" ? -.1 * peak : sakuraVariant === "heal" ? -.045 * peak : 0;
			mesh.position.y = baseY + (startPos.y - baseY) * startDecay + (-crouch * B.body.crouchY * crouchScale + hop * B.body.hopHeight * hopScale + rebound + sinkExtra) * supportMotionAmp;
			mesh.position.z = baseZ + (startPos.z - baseZ) * startDecay + stretch * B.body.forward * (sakuraVariant === "buff" ? .55 : .35) * (Math.cos(baseRotY) >= 0 ? 1 : -1) * supportMotionAmp;
			mesh.rotation.y = baseRotY + (sakuraVariant === "heal" ? Math.sin(t * Math.PI * 2) * .1 * peak : Math.sin(t * Math.PI * 2) * .16 * peak) * supportMotionAmp;
			mesh.rotation.z = baseRot + (sakuraVariant === "heal" ? Math.sin(t * Math.PI * 3) * .16 * peak + wobble * .5 : Math.sin(t * Math.PI * 2 - .5) * B.body.sway * Math.max(crouch, stretch) + wobble) * supportMotionAmp;
			mesh.rotation.x = baseRotX + (sakuraVariant === "heal" ? -crouch * .05 + peak * .3 : sakuraVariant === "guard" ? crouch * .1 + peak * .2 : -crouch * .12 + stretch * .1) * supportMotionAmp;
			if (baseScale && mesh.scale && typeof mesh.scale.set === "function") {
				let sxz = 1 + (crouch * B.body.crouchScaleX * crouchScale - stretch * B.body.stretchScaleX + landing * .055 + wobble * .5) * supportMotionAmp;
				let sy = 1 + (-crouch * B.body.crouchScaleY * crouchScale + stretch * B.body.stretchScaleY - landing * .075 - wobble * .35) * supportMotionAmp;
				if (sakuraVariant === "buff") {
					sxz += -.06 * peak * supportMotionAmp;
					sy += .1 * peak * supportMotionAmp;
				} else if (sakuraVariant === "heal") {
					sxz += .07 * peak * supportMotionAmp;
					sy += -.07 * peak * supportMotionAmp;
				} else if (sakuraVariant === "guard") {
					sxz += .24 * peak * supportMotionAmp;
					sy += -.17 * peak * supportMotionAmp;
				}
				mesh.scale.set(baseScale.x * sxz, baseScale.y * sy, baseScale.z * sxz);
			}
			if (headGroup && headBase) {
				// 溜めで後ろへ傾けても目が体へ食い込まないよう補正つき入口を通す
				const headRx = headBase.x - crouch * .1 + stretch * .07;
				const headRz = headBase.z + Math.sin((t - B.flower.lag) * Math.PI * 2) * .1 * Math.max(stretch, open);
				if (ud && typeof ud.setSakuramochiHeadTilt === "function") {
					ud.setSakuramochiHeadTilt(headRx, headRz);
				} else {
					headGroup.rotation.x = headRx;
					headGroup.rotation.z = headRz;
				}
			}
			if (sakuraParts) {
				const delayed = (lag) => Math.max(0, Math.min(1, t - lag));
				// 巾着が主役: 体より少し遅れて揺れ、山で口が開く
				if (sakuraParts.pochette) {
					const snap = sakuraParts.pochette;
					const swing = Math.sin(delayed(B.pouch.lag) * Math.PI * 2.4) * B.pouch.swing * Math.max(stretch, open);
					snap.part.position.set(snap.position.x + open * .025, snap.position.y - crouch * .025 + open * B.pouch.lift, snap.position.z + open * .02);
					snap.part.rotation.set(snap.rotation.x - open * .18, snap.rotation.y + swing * .35, snap.rotation.z - swing);
					const ps = 1 + (B.pouch.openScale - 1) * open;
					snap.part.scale.set(snap.scale.x * ps, snap.scale.y * ps, snap.scale.z * ps);
				}
				sakuraParts.folds.forEach((snap) => {
					if (!snap) return;
					snap.part.position.set(snap.position.x * (1 + B.pouch.foldSpread * open), snap.position.y + open * .028, snap.position.z * (1 + B.pouch.foldSpread * open));
					snap.part.rotation.set(snap.rotation.x + Math.sign(snap.position.z || 1) * open * .38, snap.rotation.y, snap.rotation.z - Math.sign(snap.position.x || 1) * open * .38);
				});
				if (sakuraParts.cordRing) {
					const snap = sakuraParts.cordRing;
					const cs = 1 + (B.pouch.cordLoosen - 1) * open;
					snap.part.scale.set(snap.scale.x * cs, snap.scale.y * cs, snap.scale.z);
					snap.part.position.y = snap.position.y + open * .018;
				}
				if (sakuraParts.cordKnot) {
					const snap = sakuraParts.cordKnot;
					snap.part.position.y = snap.position.y + open * B.pouch.knotLift;
					snap.part.rotation.z = snap.rotation.z + Math.sin(delayed(B.pouch.lag) * Math.PI * 3) * .25 * open;
				}
				sakuraParts.cordEnds.forEach((snap, i) => {
					if (!snap) return;
					snap.part.rotation.z = snap.rotation.z + Math.sin(delayed(B.pouch.lag) * Math.PI * 3 + i) * .22 * open;
				});
				// 塩漬けの花がふわりと開く。終われば元の縮れた形へ戻る
				if (sakuraParts.flower) {
					const snap = sakuraParts.flower;
					const fs = 1 + (B.flower.openScale - 1) * open;
					snap.part.scale.set(snap.scale.x * fs, snap.scale.y * fs, snap.scale.z * fs);
					snap.part.rotation.set(snap.rotation.x - open * .12, snap.rotation.y, snap.rotation.z + Math.sin(delayed(B.flower.lag) * Math.PI * 2) * B.flower.sway * Math.max(stretch, open) + open * B.flower.openTilt);
					(ud && ud.flowerPetals || []).forEach((pivot) => {
						if (pivot && pivot.rotation) {
							pivot.rotation.x = (pivot.userData.baseRotationX ?? pivot.rotation.x) + open * B.flower.petalSpread;
						}
					});
				}
				// 葉スカートが蒸気に反応してふわりと広がる。葉脈と輪郭も同じだけ動かす。
				// 2026/12/18: 影で読めるよう広がりを技ごとに変える
				// (バフ=跳ねて大きく、回復=控えめ、複合=盾のように最大)。
				const leafFlare = (sakuraVariant === "guard" ? .26 : sakuraVariant === "buff" ? .17 : .1) * steamPulse * supportMotionAmp;
				[
					sakuraParts.leaf,
					sakuraParts.leafOutline,
					sakuraParts.leafVeins
				].forEach((snap) => {
					if (!snap) return;
					const ls = 1 + leafFlare;
					snap.part.scale.set(snap.scale.x * ls, snap.scale.y * (1 + leafFlare * .55), snap.scale.z * ls);
					snap.part.rotation.y = snap.rotation.y + Math.sin(delayed(B.leaf.lag) * Math.PI * 2) * B.leaf.flutter * steamPulse;
				});
			}
			if (!steamFired && t >= tl.effectAt) {
				steamFired = true;
				if (typeof triggerSakuramochiBuffEffect === "function") triggerSakuramochiBuffEffect(mesh);
				else if (typeof triggerSweetPotatoCheerEffect === "function") triggerSweetPotatoCheerEffect(mesh);
			}
			// 表情の切り替え: 溜め(しゃがみ)は通常の閉じ目、二段目の頂点では
			// 喜(開口とにっこり目)、着地の瞬間は閉じ目、収まったら通常へ戻す
			const wantJoy = t >= tl.expressionStart && t < tl.expressionEnd;
			const wantBlink = t < (tl.crouchBlinkEnd ?? tl.crouchEnd) || t >= (tl.landingBlinkFrom ?? .7) && t < (tl.landingBlinkTo ?? .84);
			if (ud && typeof ud.setExpression === "function") {
				if (wantJoy !== joySet) {
					joySet = wantJoy;
					try {
						ud.setExpression(wantJoy ? "joy" : baseExpression);
					} catch (e) {}
				}
			}
			if (ud && typeof ud.setBlink === "function") {
				const blinkNow = wantBlink && !wantJoy;
				if (blinkNow !== blinkSet) {
					blinkSet = blinkNow;
					try {
						ud.setBlink(blinkNow);
					} catch (e) {}
				}
			}
		}
		if (useArms && armLBase && armRBase) {
			if (isHokuhoku) {
				// 2026/12/18: 影で技が読めるよう、A案の腕も姿勢の一部として使う。
				// 基準の垂れ角度から動かし、終われば cleanup で必ず戻る。
				ud.armL.rotation.set(armLBase.x - sakuraArmRaise, armLBase.y, armLBase.z - sakuraArmSpread);
				ud.armR.rotation.set(armRBase.x - sakuraArmRaise * .92, armRBase.y, armRBase.z + sakuraArmSpread * .92);
			} else if (role === "debuff") {
				// 呪いを投げる: 右腕だけ前に突き出し、左腕は後ろに引く
				const debuffSignL = typeof window.armOutwardSign === "function" ? window.armOutwardSign(ud.armL) : -1;
				const debuffSignR = typeof window.armOutwardSign === "function" ? window.armOutwardSign(ud.armR) : 1;
				ud.armR.rotation.x = armRBase.x - 1.2 * wave;
				ud.armR.rotation.z = armRBase.z + debuffSignR * .1 * wave;
				ud.armL.rotation.x = armLBase.x + .3 * wave;
				ud.armL.rotation.z = armLBase.z + debuffSignL * .1 * wave;
			} else {
				// 2026/12/06 修正(癒しの泉の手の向きと同件): 「腕を横に開く」符号は腕のある側で決まる。
				// 固定符号(左+・右-)では armL が -x 側の手続きモデルで腕が内側へ寄っていた。
				const spreadSignL = typeof window.armOutwardSign === "function" ? window.armOutwardSign(ud.armL) : -1;
				const spreadSignR = typeof window.armOutwardSign === "function" ? window.armOutwardSign(ud.armR) : 1;
				const armWave = supportStyle === "pump" ? Math.abs(Math.sin(t * Math.PI * 3)) : wave;
				const raiseMult = supportStyle === "raise" ? 1.2 : 1;
				ud.armL.rotation.x = armLBase.x - profile.armRaise * armWave * raiseMult;
				ud.armL.rotation.z = armLBase.z + spreadSignL * profile.armSpread * wave;
				ud.armR.rotation.x = armRBase.x - profile.armRaise * armWave * raiseMult;
				ud.armR.rotation.z = armRBase.z + spreadSignR * profile.armSpread * wave;
			}
		}
		if (t >= 1) {
			cleanupSupport(false);
			return;
		}
		overlayHandle.schedule(animateSupport);
	})();
}
/** 支援を受けた側の反応(2026/12/03 第14弾 di): 跳ねて体を揺らす。
*  技の使い手のモーションとは別に、受ける側にも動きを付ける。
*  位置・回転は戦闘の待機ループが毎フレーム決め直すため、rAF の最後の書き込みで
*  上書きする形(既存の triggerSupportSkillMotion と同じ)で動かす。終わったら元に戻す。 */
function triggerSupportTargetReaction(mesh, role = "buff", opts) {
	if (!mesh) return;
	// loop16: 入場中は反応を重ねず入場終了後に始める(高さ・向き・大きさの二重書き防止)
	const enter = mesh.userData.enterAnim;
	if (enter && !(opts && opts.resumeElapsedMs)) {
		const remain = Math.max(0, enter.start + (enter.duration || 520) - battleNow());
		if (remain > 0) {
			const retry = () => triggerSupportTargetReaction(mesh, role, opts);
			if (typeof window.scheduleHeldTimeout === "function") window.scheduleHeldTimeout(retry, remain);
			else setTimeout(retry, remain);
			return;
		}
	}
	// 自分対象の支援モーション実行中は、同じ体へ反応を重ねない(基準捕捉のずれ防止)
	if ((mesh.userData.supportMotionCount || 0) > 0) return;
	// loop13: 同じ対象へ反応が重なると2つのrAFが姿勢を二重に書き、
	// 先発の片付けでちらついていた。後発で前発を畳んでから始める
	// (キャンセル時は姿勢を定位置へ戻さない)。
	if (typeof mesh.userData._supportReactionCancel === "function") {
		try {
			mesh.userData._supportReactionCancel();
		} catch (e) {}
	}
	// loop10: 全モデル再配置で反応の尾が切れていたため、支援技本体と同じく
	// 経過時間を保って残りだけ再開できるようにする(音は二度鳴らさない)。
	const resumeElapsedMs = opts && typeof opts.resumeElapsedMs === "number" && opts.resumeElapsedMs > 0 ? Math.min(opts.resumeElapsedMs, 1099) : 0;
	// 2026/12/16 追加(効果音補完): バフ/デバフ/挑発は専用音が無かったため、
	// 効果が届く受け側の反応開始に上昇/下降音を付ける。回復・復活は既存音がある。
	// 全体対象でも同じ実音源の奪い合いで1回だけ鳴る。数値・判定・時間は不変。
	if (resumeElapsedMs === 0 && typeof window !== "undefined" && window.SFX) {
		if (role === "buff" || role === "taunt") window.SFX.buffUp?.();
		else if (role === "debuff") window.SFX.debuffDown?.();
	}
	const start = battleNow() - resumeElapsedMs;
	const startY = mesh.position.y;
	const baseY = 0;
	const baseRotZ = 0;
	const startRotZ = mesh.rotation.z;
	const baseRotY = typeof mesh.userData.baseRotationY === "number" ? mesh.userData.baseRotationY : mesh.rotation.y;
	const startRotY = mesh.rotation.y;
	// 2026/12/09 追加: 受ける側の反応もキャラごとに変える(浮く子はふわり、回る子はくるり)
	const reactProfile = mesh.userData && mesh.userData.characterMotionProfile || null;
	const reactStyle = reactProfile && typeof reactProfile.idleStyle === "string" ? reactProfile.idleStyle : "bounce";
	const reactAmp = reactProfile && typeof reactProfile.idleAmp === "number" ? reactProfile.idleAmp : 1;
	// 受け側の反応も reduced-motion で残す(長さも不変)
	const reactMotionAmp = typeof supportReducedMotionAmp === "function" ? supportReducedMotionAmp() : 1;
	const hop = (role === "revive" ? .22 : role === "heal" ? .18 : .14) * reactAmp * reactMotionAmp;
	const duration = 1100;
	mesh.userData._supportReactionResume = {
		role,
		start,
		duration
	};
	// 2026/12/16 モーション点検loop12: 反応中にひんしになると、終了時の
	// 定位置戻しで起き上がって見えた。キャンセル時は姿勢を戻さない。
	let reactionCleaned = false;
	const cleanupReaction = (cancelled) => {
		if (reactionCleaned) return;
		reactionCleaned = true;
		// 周LN: 決着後に終わった反応は、勝利ポーズ・逃走側の姿勢へ
		// 基準向き・高さを戻し直さない。
		if (!cancelled && !(mesh.userData && mesh.userData.battleEndSettled)) {
			mesh.position.y = baseY;
			mesh.rotation.z = baseRotZ;
			mesh.rotation.y = baseRotY;
			if (reactStyle === "squashPulse" || reactStyle === "stretchIdle") {
				const bs = (typeof mesh.userData.baseScale === "number" ? mesh.userData.baseScale : 1) * (typeof residentScaleFactor === "function" ? residentScaleFactor(mesh) : 1);
				mesh.scale.set(bs, bs, bs);
			}
		}
		if (mesh.userData._supportReactionResume && mesh.userData._supportReactionResume.start === start) {
			delete mesh.userData._supportReactionResume;
			delete mesh.userData._supportReactionCancel;
		}
		overlayHandle.complete();
	};
	const overlayHandle = startOverlayMotion(mesh, () => cleanupReaction(true));
	mesh.userData._supportReactionCancel = () => overlayHandle.cancel();
	(function animateReaction() {
		const t = Math.min(1, (battleNow() - start) / duration);
		const wave = Math.sin(t * Math.PI);
		const decay = 1 - Math.min(1, t / .2);
		mesh.position.y = baseY + (startY - baseY) * decay + wave * hop * (reactStyle === "float" || reactStyle === "glideCircle" ? 1.5 : 1);
		mesh.rotation.z = baseRotZ + (startRotZ - baseRotZ) * decay + Math.sin(t * Math.PI * 2) * .06 * wave * reactAmp * reactMotionAmp;
		if (reactStyle === "spinSlow") mesh.rotation.y = startRotY + t * Math.PI * 2 * reactMotionAmp * (reactProfile && reactProfile.spinDir === -1 ? -1 : 1);
		else mesh.rotation.y = baseRotY + (startRotY - baseRotY) * decay;
		if (reactStyle === "squashPulse" || reactStyle === "stretchIdle") {
			const bs = (typeof mesh.userData.baseScale === "number" ? mesh.userData.baseScale : 1) * (typeof residentScaleFactor === "function" ? residentScaleFactor(mesh) : 1);
			const sq = 1 + wave * .1 * reactAmp * reactMotionAmp;
			mesh.scale.set(bs * sq, bs / sq, bs * sq);
		}
		if (t >= 1) {
			cleanupReaction(false);
			return;
		}
		overlayHandle.schedule(animateReaction);
	})();
}
/** アイテム使用モーションの長さ(戦闘内時間)。呼び出し側(battle-commands.ts)が
*  終わりまで待つために参照する(2026/12/16 モーション点検)。 */
const ITEM_USE_MOTION_MS = 1050;
/** アイテム使用モーション。主人公は右手を上げ、仲間は2回ジャンプする。 */
function triggerItemUseMotion(mesh, isTrainer = false, opts) {
	if (!mesh) return;
	if (isTrainer && mesh.userData?.isBlockyHero && typeof window.playBlockyHeroClip === "function") {
		// Kenneyモデルの右手を前に上げる「使う」動き。
		// 2026/12/16 修正(loop13): クリップ(0.67秒)をアイテムモーション長へ合わせる。
		window.playBlockyHeroClip(mesh, "interact-right", { durationMs: ITEM_USE_MOTION_MS });
		return;
	}
	// 従来モデルや仲間は、アイテムを掲げる代わりに2段ジャンプで使用を明示する。
	// 周LN: 支援・受け側反応と同じく再配置で経過時間を保って再開できるよう
	// 再開情報を残す。再開時は跳ね途中の高さ・傾きを基準にしない
	// (終了後に浮いたまま・傾いたまま残るため)。
	const resumeElapsedMs = opts && typeof opts.resumeElapsedMs === "number" && opts.resumeElapsedMs > 0 ? Math.min(opts.resumeElapsedMs, Math.max(0, ITEM_USE_MOTION_MS - 1)) : 0;
	const baseY = resumeElapsedMs > 0 ? 0 : mesh.position.y;
	const baseRot = resumeElapsedMs > 0 ? 0 : mesh.rotation.z;
	const start = battleNow() - resumeElapsedMs;
	const duration = ITEM_USE_MOTION_MS;
	mesh.userData = mesh.userData || {};
	mesh.userData._itemUseResume = {
		start,
		duration,
		isTrainer: !!isTrainer
	};
	let itemCleaned = false;
	const cleanupItemUse = (cancelled) => {
		if (itemCleaned) return;
		itemCleaned = true;
		// 周LN: 決着後に終わった場合は勝利ポーズ・逃走側の姿勢を戻し直さない。
		if (!cancelled && mesh && mesh.position && !(mesh.userData && mesh.userData.battleEndSettled)) {
			mesh.position.y = baseY;
			mesh.rotation.z = baseRot;
		}
		if (mesh.userData && mesh.userData._itemUseResume && mesh.userData._itemUseResume.start === start) {
			delete mesh.userData._itemUseResume;
		}
		overlayHandle.complete();
	};
	const overlayHandle = startOverlayMotion(mesh, () => cleanupItemUse(true));
	(function animateItemUse() {
		if (!mesh || !mesh.position) {
			cleanupItemUse(true);
			return;
		}
		const t = Math.min(1, (battleNow() - start) / duration);
		const jump = Math.max(0, Math.sin(t * Math.PI * 4));
		mesh.position.y = baseY + jump * .22;
		mesh.rotation.z = baseRot + Math.sin(t * Math.PI * 4) * .035;
		if (t >= 1) {
			cleanupItemUse(false);
			return;
		}
		overlayHandle.schedule(animateItemUse);
	})();
}
/** 支援技の役割を視覚的に分けるリング演出。
*  2026/12/03(第14弾 di): リングを2重にして広がりを大きくし、回復・復活は光の粒も舞うようにした。
*  役割ごとの色は従来どおり(バフ金・回復水色・復活淡黄・デバフ紫・挑発青)。 */
function spawnSupportSkillEffect(mesh, element, role = "buff", opts) {
	const bScene = window.battleScene;
	if (!mesh || !bScene) return;
	const colors = {
		buff: 0xffd24a,
		heal: 6021375,
		revive: 0xfff0a0,
		debuff: 0x9a55df,
		taunt: 3832024
	};
	const roleColor = colors[role] || ELEMENT_EFFECT_COLORS[element] || 0xffffff;
	// 2026/12/09 追加: 役割の色を主役にしつつ、使い手のキャラの色も少し混ぜる。
	// リングの回る向き・速さと光の粒の形もキャラごとに変える。
	const supportProfile = mesh.userData && mesh.userData.characterMotionProfile || (typeof characterMotionProfileForMesh === "function" ? characterMotionProfileForMesh(mesh) : null);
	let color = roleColor;
	if (supportProfile && typeof supportProfile.fxColor === "number") {
		const mixed = new THREE.Color(roleColor);
		mixed.lerp(new THREE.Color(supportProfile.fxColor), .3);
		color = mixed.getHex();
	}
	const supportSpin = supportProfile && typeof supportProfile.fxSpin === "number" ? supportProfile.fxSpin : 1;
	const supportSpeed = supportProfile && typeof supportProfile.fxSpeed === "number" ? supportProfile.fxSpeed : 1;
	const group = markBattleTransient(new THREE.Group());
	const ring = new THREE.Mesh(new THREE.TorusGeometry(role === "revive" ? .42 : .34, .035, 8, 28), new THREE.MeshBasicMaterial({
		color,
		transparent: true,
		opacity: .8
	}));
	ring.rotation.x = Math.PI / 2;
	group.add(ring);
	// 2つ目のリング。少し遅れて広がるので、1つの輪より「広がる」感じが出る
	const ring2 = new THREE.Mesh(new THREE.TorusGeometry(.22, .025, 8, 28), new THREE.MeshBasicMaterial({
		color,
		transparent: true,
		opacity: .7
	}));
	ring2.rotation.x = Math.PI / 2;
	group.add(ring2);
	// 回復・復活・バフは光の粒が上に舞う(バフも効果が届くのが見えるように)
	const sparkles = [];
	// 桜餅バフは専用演出(蒸気6+粒10=16)があるため汎用の光粒を重ねない(総数上限)
	if ((role === "heal" || role === "revive" || role === "buff") && !(opts && opts.sparkles === false)) {
		const sparkleBase = supportProfile && typeof supportProfile.fxCountMult === "number" ? Math.min(16, Math.max(4, Math.round(8 * supportProfile.fxCountMult))) : 8;
		// 2026/12/16 モーション点検loop10: 支援粒子の固定数にも密度設定を掛ける(上限16は維持)
		const supportDensity = typeof window.getEffectDensity === "function" ? window.getEffectDensity() : 1;
		const sparkleCount = Math.min(16, Math.max(1, Math.round(sparkleBase * supportDensity)));
		for (let i = 0; i < sparkleCount; i++) {
			const p = new THREE.Mesh(supportProfile ? getCharacterParticleGeometry(supportProfile.fxShape, element) : new THREE.SphereGeometry(.03, 6, 6), new THREE.MeshBasicMaterial({
				color,
				transparent: true,
				opacity: .95
			}));
			p.scale.setScalar(.45);
			const angle = i / sparkleCount * Math.PI * 2;
			const radius = .25 + i % 3 * .12;
			p.position.set(Math.cos(angle) * radius, .1 + i % 2 * .15, Math.sin(angle) * radius);
			p.userData.rise = .6 + i % 3 * .25;
			group.add(p);
			sparkles.push(p);
		}
	}
	group.position.copy(mesh.position);
	group.position.y += .2;
	bScene.add(group);
	const start = battleNow();
	// 支援技の発動点(42%)から出す輪は残り58%+余韻で収まる長さを呼び出し側が渡す。
	// 渡されない経路(攻撃技の追加デバフ・必殺・協力/対戦の効果イベント等)は従来どおり役割の総尺。
	const effectDuration = opts && typeof opts.durationMs === "number" && opts.durationMs > 0 ? opts.durationMs : getSupportSkillMotionDuration(role);
	const battleAtSupport = window.battleState;
	let prevSupportAt = start;
	(function animateSupportEffect() {
		const supportNow = battleNow();
		const supportStepSec = battleFxStepSeconds(prevSupportAt, supportNow);
		prevSupportAt = supportNow;
		const supportFrame = supportStepSec * 60;
		const t = Math.min(1, (supportNow - start) / effectDuration);
		const t2 = Math.min(1, Math.max(0, (supportNow - start - 300) / Math.max(1, effectDuration - 300)));
		ring.rotation.z += (role === "debuff" ? -.08 : .08) * supportSpin * supportSpeed * supportFrame;
		ring2.rotation.z += (role === "debuff" ? .06 : -.06) * supportSpin * supportSpeed * supportFrame;
		group.scale.setScalar(.7 + t * 1.7);
		ring.material.opacity = .8 * (1 - t);
		ring2.scale.setScalar(.6 + t2 * 1.4);
		ring2.material.opacity = .7 * (1 - t2);
		sparkles.forEach((p) => {
			p.position.y += p.userData.rise * supportStepSec;
			p.material.opacity = .95 * (1 - t);
		});
		if (t >= 1 || battleAtSupport && window.battleState !== battleAtSupport) {
			try {
				bScene.remove(group);
				const disposeFn = window.disposeModel;
				if (disposeFn) disposeFn(group);
			} catch (e) {}
			;
			return;
		}
		requestAnimationFrame(animateSupportEffect);
	})();
}
/**
* 龍デバフ咆哮の赤い気配の波(2026/12/16 追加)。
* 口元から各味方へ赤橙の粒子を弧で飛ばし、到着時刻を効果適用
* (battle-ui.ts の wait(850) 後 = battleNow上977.5ms)と一致させる。
* 「飴の沈黙」でも咆哮は全員へ届く表現にし、デバフ輪は対象者だけに
* 既存経路で付く。目や体全体は赤く染めない。粒子は支援上限16個内。
* 時間は battleNow() で進めるため、速度倍率・ヒットストップ・
* 縦持ち保留(battleNowが止まる)に追随する。戦闘が変われば消える。
*/
function dragonDebuffWaveProgressAt(elapsedMs, delayMs = 0) {
	const M = window.DRAGON_DEBUFF_MOTION || {
		waveLaunchMs: 300,
		arrivalMs: 977.5,
		endMs: 1250
	};
	const from = M.waveLaunchMs + delayMs;
	const span = Math.max(1, M.arrivalMs - from);
	const t = Math.max(0, Math.min(1, (elapsedMs - from) / span));
	return t * t * (3 - 2 * t);
}
function spawnDragonDebuffWave(mesh, kind, targetMeshes) {
	const bScene = window.battleScene;
	if (!mesh || !bScene || !Array.isArray(targetMeshes) || targetMeshes.length === 0) return;
	const M = window.DRAGON_DEBUFF_MOTION || {
		waveLaunchMs: 300,
		arrivalMs: 977.5,
		endMs: 1250,
		particleCap: 16,
		particlesPerAlly: 4,
		reducedParticlesPerAlly: 2
	};
	const reduced = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	const density = typeof window.getEffectDensity === "function" ? window.getEffectDensity() : 1;
	const perAlly = reduced ? M.reducedParticlesPerAlly : M.particlesPerAlly;
	// 全員へ最低1個は届けつつ、総数は支援上限16個を超えない
	const total = Math.min(M.particleCap, Math.max(targetMeshes.length, Math.round(targetMeshes.length * perAlly * density)));
	// 発射口は口元(頭骨があればその位置、無ければ体の正面やや上)
	const casterPos = mesh.position.clone ? mesh.position.clone() : new THREE.Vector3(mesh.position.x, mesh.position.y, mesh.position.z);
	let mouthPos = casterPos.clone().add(new THREE.Vector3(0, 1.7, .9));
	const headBone = mesh.userData && mesh.userData.dragonHeadBone;
	if (headBone && typeof headBone.getWorldPosition === "function") {
		try {
			mouthPos = headBone.getWorldPosition(new THREE.Vector3());
		} catch (e) {}
		// 頭骨は首の付け根寄りのため、味方方向へ少し寄せて口元にする
		const avgTarget = targetMeshes.reduce((acc, t) => acc.add(new THREE.Vector3(t.position.x, 0, t.position.z)), new THREE.Vector3()).multiplyScalar(1 / targetMeshes.length);
		const toward = avgTarget.sub(new THREE.Vector3(mouthPos.x, 0, mouthPos.z));
		if (toward.lengthSq() > .001) mouthPos.add(toward.normalize().multiplyScalar(.4));
		mouthPos.y += .12;
	}
	const group = markBattleTransient(new THREE.Group());
	group.userData.isDragonDebuffWave = true;
	group.userData.dragonDebuffKind = kind;
	// B案「焦げ黒×炎」の翼膜・腹の色。体は染めず粒子だけ赤橙にする
	const colors = [
		0xff462a,
		0xff8034,
		0xffb03a
	];
	const particles = [];
	for (let i = 0; i < total; i++) {
		const target = targetMeshes[i % targetMeshes.length];
		const slot = Math.floor(i / targetMeshes.length);
		const angle = i / Math.max(1, total) * Math.PI * 2;
		const p = new THREE.Mesh(new THREE.SphereGeometry(slot === 0 ? .09 : .065, 10, 8), new THREE.MeshBasicMaterial({
			color: colors[i % colors.length],
			transparent: true,
			opacity: .95,
			depthWrite: false
		}));
		p.scale.set(.85, 1.25, .85);
		p.userData.isDragonDebuffParticle = true;
		const to = (target.position.clone ? target.position.clone() : new THREE.Vector3(target.position.x, target.position.y, target.position.z)).add(new THREE.Vector3(Math.cos(angle) * .18, .85 + slot % 2 * .22, Math.sin(angle) * .14));
		// 口元で少し散らして集まる(構えの間に気配が溜まる見せ方)
		const from = mouthPos.clone().add(new THREE.Vector3(Math.cos(angle) * .16, Math.sin(angle * 2) * .08, .12));
		p.position.copy(from);
		group.add(p);
		// ずらして飛ばしても到着は全粒子そろって効果適用時刻
		particles.push({
			p,
			from,
			to,
			delay: slot * 45,
			angle
		});
	}
	bScene.add(group);
	const start = battleNow();
	const battleAtWave = window.battleState;
	(function animateDragonDebuffWave() {
		const elapsed = battleNow() - start;
		const linger = Math.max(0, Math.min(1, (elapsed - M.arrivalMs) / Math.max(1, M.endMs - M.arrivalMs)));
		particles.forEach(({ p, from, to, delay, angle }) => {
			const gt = dragonDebuffWaveProgressAt(elapsed, delay);
			p.position.lerpVectors(from, to, gt);
			p.position.y += Math.sin(gt * Math.PI) * .55;
			p.position.x += Math.sin(gt * Math.PI * 2 + angle) * .06 * (1 - gt);
			const gather = Math.max(0, Math.min(1, elapsed / Math.max(1, M.waveLaunchMs)));
			const baseScale = .55 + .45 * gather;
			const s = baseScale * (1 - linger * .7);
			p.scale.set(.85 * s, 1.25 * s, .85 * s);
			p.material.opacity = .95 * (.35 + .65 * gather) * (1 - linger);
		});
		if (elapsed >= M.endMs || battleAtWave && window.battleState !== battleAtWave) {
			try {
				bScene.remove(group);
				const disposeFn = window.disposeModel;
				if (disposeFn) disposeFn(group);
			} catch (e) {}
			return;
		}
		requestAnimationFrame(animateDragonDebuffWave);
	})();
}
/** 桜餅専用・味方全体バフ必殺エフェクト。
*  葉スカートから蒸気が上がり、巾着の口から甘い粒が味方全員へ弧を描いて届く。
*  蒸気6個+粒10個=16個で、支援演出のパーティクル上限内。 */
function triggerSakuramochiBuffEffect(mesh) {
	const bScene = window.battleScene;
	if (!mesh || !bScene) return;
	const B = SAKURAMOCHI_BUFF_MOTION;
	const group = markBattleTransient(new THREE.Group());
	group.userData.isSakuramochiBuffEffect = true;
	const casterPos = mesh.position.clone ? mesh.position.clone() : new THREE.Vector3(mesh.position.x, mesh.position.y, mesh.position.z);
	let pouchPos = casterPos.clone().add(new THREE.Vector3(.42, .55, .3));
	const pochette = mesh.userData && mesh.userData.pochette;
	if (pochette && typeof pochette.getWorldPosition === "function") {
		try {
			pouchPos = pochette.getWorldPosition(new THREE.Vector3());
		} catch (e) {}
	}
	const allyMeshes = (Array.isArray(window.allyModels) ? window.allyModels : []).filter((m) => m && m.visible !== false && (!m.userData || !m.userData.fighter || m.userData.fighter.hp > 0));
	const targets = allyMeshes.length ? allyMeshes : [mesh];
	const steams = [];
	for (let i = 0; i < B.particles.steamCount; i++) {
		const puff = new THREE.Mesh(new THREE.SphereGeometry(.105, 12, 9), new THREE.MeshBasicMaterial({
			color: B.particles.steamColor,
			transparent: true,
			opacity: .72,
			depthWrite: false
		}));
		const angle = i / B.particles.steamCount * Math.PI * 2;
		puff.position.copy(casterPos).add(new THREE.Vector3(Math.cos(angle) * .34, .34, Math.sin(angle) * .3));
		puff.userData.isSakuramochiSteam = true;
		group.add(puff);
		steams.push({
			puff,
			angle,
			phase: i * .9
		});
	}
	const grains = [];
	for (let i = 0; i < B.particles.grainCount; i++) {
		const grain = new THREE.Mesh(new THREE.SphereGeometry(i % 3 === 0 ? .052 : .042, 10, 8), new THREE.MeshBasicMaterial({
			color: B.particles.grainColors[i % B.particles.grainColors.length],
			transparent: true,
			opacity: .96,
			depthWrite: false
		}));
		grain.scale.set(.82, 1.18, .82);
		const target = targets[i % targets.length];
		const angle = i / B.particles.grainCount * Math.PI * 2;
		const to = (target.position.clone ? target.position.clone() : new THREE.Vector3(target.position.x, target.position.y, target.position.z)).add(new THREE.Vector3(Math.cos(angle) * .22, .82 + i % 2 * .16, Math.sin(angle) * .18));
		grain.position.copy(pouchPos);
		grain.userData.isSakuramochiGrain = true;
		group.add(grain);
		grains.push({
			grain,
			from: pouchPos.clone(),
			to,
			delay: i % 5 * .045,
			angle
		});
	}
	bScene.add(group);
	const start = battleNow();
	const battleAtBuffFx = window.battleState;
	(function animateSakuramochiBuff() {
		const t = Math.min(1, (battleNow() - start) / B.particles.effectDurationMs);
		steams.forEach(({ puff, angle, phase }) => {
			const r = .34 + t * .34;
			puff.position.set(casterPos.x + Math.cos(angle + t * 1.5) * r + Math.sin(t * Math.PI * 3 + phase) * .045, casterPos.y + .3 + t * .52 + Math.sin(t * Math.PI * 2 + phase) * .04, casterPos.z + Math.sin(angle + t * 1.5) * r * .88);
			const grow = .72 + t * 1.05;
			puff.scale.set(grow, grow * .8, grow);
			puff.material.opacity = .72 * Math.sin(Math.min(1, t * 1.12) * Math.PI);
		});
		grains.forEach(({ grain, from, to, delay, angle }) => {
			const gt = Math.max(0, Math.min(1, (t - delay) / Math.max(.001, 1 - delay)));
			const ease = gt * gt * (3 - 2 * gt);
			grain.position.lerpVectors(from, to, ease);
			grain.position.y += Math.sin(gt * Math.PI) * B.particles.arcHeight;
			grain.position.x += Math.sin(gt * Math.PI * 2 + angle) * .05 * (1 - gt);
			grain.rotation.z = angle + gt * Math.PI * 2;
			grain.material.opacity = .96 * (gt <= 0 ? 0 : 1 - Math.max(0, gt - .82) / .18);
		});
		if (t >= 1 || battleAtBuffFx && window.battleState !== battleAtBuffFx) {
			try {
				bScene.remove(group);
				const disposeFn = window.disposeModel;
				if (disposeFn) disposeFn(group);
			} catch (e) {}
			return;
		}
		requestAnimationFrame(animateSakuramochiBuff);
	})();
}
/** 旧名の互換。既存の呼び出しが残っていても新しい巾着演出へ寄せる。 */
function triggerSweetPotatoCheerEffect(mesh) {
	triggerSakuramochiBuffEffect(mesh);
}
/** 桜餅バフ持続中の見せ方。
*  既存の残りターンバッジ・頭上アイコンはそのままに、各味方の足元へ
*  小さな桜粒2つと金の輪を出し、ゆっくり回す。解除・期限切れ・戦闘終了後の
*  同期で消える。1体あたり3オブジェクトで、4体でも12個に収まる。 */
function syncSakuramochiBuffAura(entity) {
	if (!entity || typeof THREE === "undefined") return;
	const models = Array.isArray(window.allyModels) ? window.allyModels : [];
	const model = models.find((m) => m && m.userData && m.userData.fighter === entity);
	if (!model || !model.userData) return;
	const active = entity.hp > 0 && !model.userData.battleEndSettled && (entity.sakuramochiBuffTurns || 0) > 0 && (entity.atkBuffTurns || 0) > 0 && (entity.critBuffTurns || 0) > 0;
	// バフ中の待機は、桜餅本人の塩漬けの花が開いたままで通常の表情にする。
	// 必殺モーション中はモーション側が花を動かすので触らない
	if (model.userData.isSakuramochi) {
		model.userData.sakuramochiBuffFlowerOpen = active;
	}
	if (model.userData.isSakuramochi && model.userData.flowerGroup && !model.userData.sakuramochiBuffMotionActive) {
		// loop53: 花の大きさ1↔1.22・花びら+0.38がバフ開始/終了で二値切替だった。
		// 目標へ経過時間で寄せる(必殺モーション中は従来どおり触らない)。
		const flower = model.userData.flowerGroup;
		const B = SAKURAMOCHI_BUFF_MOTION;
		const target = active ? 1 : 0;
		if (typeof model.userData.sakuramochiFlowerBlend !== "number") {
			const flowerSeed = model.userData._residentSeed && model.userData._residentSeed.flowerBlend;
			model.userData.sakuramochiFlowerBlend = typeof flowerSeed === "number" ? flowerSeed : target;
			if (model.userData._residentSeed) delete model.userData._residentSeed.flowerBlend;
		}
		const token = (model.userData.sakuramochiFlowerToken || 0) + 1;
		model.userData.sakuramochiFlowerToken = token;
		// loop56: 戦闘終了で仮想時計が止まると dt=0 のまま目標へ届かず、
		// この rAF が残り続けていた(他の演出と同じ戦闘同一性ガード)。
		const battleAtFlower = window.battleState;
		let prevFlowerMs = battleNow();
		const stepFlower = () => {
			if (model.userData.sakuramochiFlowerToken !== token) return;
			if (battleAtFlower && window.battleState !== battleAtFlower) return;
			if (model.userData.sakuramochiBuffMotionActive) return;
			const nowMs = battleNow();
			const dt = battleFxStepSeconds(prevFlowerMs, nowMs);
			prevFlowerMs = nowMs;
			const cur = model.userData.sakuramochiFlowerBlend;
			const next = cur + (target - cur) * (1 - Math.exp(-8 * dt));
			model.userData.sakuramochiFlowerBlend = Math.abs(target - next) < .001 ? target : next;
			const blend = model.userData.sakuramochiFlowerBlend;
			const fs = 1 + (B.flower.openScale - 1) * blend;
			flower.scale.set(fs, fs, fs);
			(model.userData.flowerPetals || []).forEach((pivot) => {
				if (pivot && pivot.rotation && typeof pivot.userData.baseRotationX === "number") {
					pivot.rotation.x = pivot.userData.baseRotationX + B.flower.petalSpread * blend;
				}
			});
			if (model.userData.sakuramochiFlowerBlend !== target) requestAnimationFrame(stepFlower);
		};
		stepFlower();
	}
	const existing = model.userData.sakuramochiBuffAura || null;
	if (!active) {
		// loop53: オーラ(輪0.56・花びら0.9)が終了で二値消滅していた。
		// 既存の回転ループ側で薄れてから片付ける。
		if (existing && !existing.userData.fadeOutStart) existing.userData.fadeOutStart = battleNow();
		return;
	}
	if (existing) {
		delete existing.userData.fadeOutStart;
		return;
	}
	const B = SAKURAMOCHI_BUFF_MOTION;
	const aura = new THREE.Group();
	aura.userData.isSakuramochiBuffAura = true;
	const base = typeof model.userData.baseScale === "number" && model.userData.baseScale > 0 ? model.userData.baseScale : 1;
	aura.position.y = .04 / base;
	aura.scale.setScalar(1 / base);
	// 2026/12/16 変更: 足元の金の輪は削除し、桜粒だけ残す
	// (ユーザーの「足元のわっか全部削除」。バッジ・頭上アイコンも従来どおり)。
	const petals = [];
	for (let i = 0; i < B.aura.petalCount; i++) {
		const petal = new THREE.Mesh(new THREE.SphereGeometry(.055, 12, 9), new THREE.MeshBasicMaterial({
			color: B.aura.petalColor,
			transparent: true,
			opacity: .9,
			depthWrite: false
		}));
		petal.scale.set(.72, 1.2, .32);
		petal.userData.isSakuramochiAuraPetal = true;
		aura.add(petal);
		petals.push(petal);
	}
	model.add(aura);
	model.userData.sakuramochiBuffAura = aura;
	// loop12: 再配置前の開始時刻を引き継ぎ、濃さ・回転を跳ばせない
	const auraSeed = model.userData._residentSeed;
	const start = auraSeed && typeof auraSeed.auraStart === "number" ? auraSeed.auraStart : battleNow();
	if (auraSeed) delete auraSeed.auraStart;
	aura.userData.start = start;
	(function animateAura() {
		// 2026/12/14 夜間点検: 戦闘終了でモデルが破棄されてもrAFが残っていた。
		if (model.userData.sakuramochiBuffAura !== aura) return;
		const current = Array.isArray(window.allyModels) ? window.allyModels : [];
		if (!current.includes(model)) {
			model.userData.sakuramochiBuffAura = null;
			return;
		}
		const elapsed = Math.max(0, battleNow() - start) / 1e3;
		// loop53: 出現・消去の包絡(中盤の濃さは従来どおり)
		let auraEnv = Math.min(1, elapsed / .2);
		auraEnv = auraEnv * auraEnv * (3 - 2 * auraEnv);
		if (aura.userData.fadeOutStart) {
			const fadeT = Math.min(1, (battleNow() - aura.userData.fadeOutStart) / 220);
			auraEnv *= Math.pow(1 - fadeT, 2);
			if (fadeT >= 1) {
				try {
					model.remove(aura);
				} catch (e) {}
				const disposeFn = window.disposeModel;
				if (disposeFn) {
					try {
						disposeFn(aura);
					} catch (e) {}
				}
				if (model.userData.sakuramochiBuffAura === aura) model.userData.sakuramochiBuffAura = null;
				return;
			}
		}
		// 2026/12/16 修正(loop13 横展開): オーラも作った時点の 1/baseScale 固定
		// だったため、現在の baseScale に合わせて当て直す。
		const curBase = typeof model.userData.baseScale === "number" && model.userData.baseScale > 0 ? model.userData.baseScale : 1;
		aura.position.y = .04 / curBase;
		aura.scale.setScalar(1 / curBase);
		aura.rotation.y = elapsed * B.aura.spinSpeed;
		petals.forEach((petal, i) => {
			const a = elapsed * B.aura.spinSpeed * 1.35 + i * Math.PI;
			petal.position.set(Math.cos(a) * B.aura.ringRadius, .1 + Math.sin(elapsed * Math.PI * 2 + i * Math.PI) * B.aura.bob, Math.sin(a) * B.aura.ringRadius * .88);
			petal.rotation.z = a;
			petal.material.opacity = .9 * auraEnv;
		});
		requestAnimationFrame(animateAura);
	})();
}
/** 味方が倒れたとき、桜餅は悲の表情になる (性格: 仲間を置いていけない)。
*  HP表示の更新(refreshAllStatusOverheadIcons)から呼ばれる同期で、
*  倒れた味方がいる間は一度だけ悲を保持し、起き上がったら通常へ戻す。
*  保持中は待機ポーズ側で巾着を握る小さな動きが付く。 */
function syncSakuramochiAllyDownExpression() {
	const models = Array.isArray(window.allyModels) ? window.allyModels : [];
	const model = models.find((m) => m && m.userData && m.userData.isSakuramochi);
	if (!model || typeof model.userData.setExpressionFor !== "function") return;
	// 2026/12/25 修正(周W): 決着後は悲を付け直さない(結果画面・勝利ポーズの裏)。
	// 保持の解除は settleBattleEndPoses 側。ここでは再適用だけ止める。
	if (model.userData.battleEndSettled) {
		model.userData.sakuramochiAllyDownSeen = false;
		return;
	}
	const fighters = typeof window.getAllFighters === "function" ? window.getAllFighters() : [];
	const self = model.userData.fighter;
	const allyDown = fighters.some((f) => f && f !== self && f.hp <= 0);
	const selfAlive = !self || self.hp > 0;
	if (allyDown && selfAlive) {
		// 倒れた味方がいる間ずっと悲を保持する(2600msで通常へ戻らないよう
		// 長い保持にし、行動で表情が切り替わっても同期のたびに悲へ戻す。
		// 専用モーション中はそちらの表情を優先し、終わってから戻す)
		model.userData.sakuramochiAllyDownSeen = true;
		const busyMotion = model.userData.atkAnim || model.userData.hitAnim || model.userData.defendAnim || model.userData.victoryAnim || model.userData.sakuramochiBuffMotionActive || (model.userData.overlayMotionCount || 0) > 0;
		if (!busyMotion && model.userData.expression !== "sad") {
			model.userData.setExpressionFor("sad", 4e3);
		} else if (!busyMotion) {
			// 保持期限を延ばし続ける
			model.userData.sakuramochiExpressionHoldUntil = (typeof performance !== "undefined" ? performance.now() : Date.now()) + 4e3;
		}
	} else if (!allyDown && model.userData.sakuramochiAllyDownSeen) {
		model.userData.sakuramochiAllyDownSeen = false;
		if (model.userData.expression === "sad" && typeof model.userData.setExpression === "function") {
			model.userData.setExpression("normal");
		}
	}
}
/* ---------------------------------------------------------
演出: 入場ズームイン (バトル開始時に敵が飛び込んでくる演出)
--------------------------------------------------------- */
function triggerEnemyEnterAnimation() {
	const enemyModels = window.enemyBattleModels || [];
	enemyModels.forEach((m) => {
		if (!m) return;
		const startScale = m.userData.baseScale || 1;
		m.scale.set(startScale * 3.5, startScale * 3.5, startScale * 3.5);
		m.userData.enterAnim = {
			start: battleNow(),
			duration: 650,
			from: startScale * 3.5,
			to: startScale
		};
	});
}
/**
* 2026/12/16 モーション点検loop12: 召喚・分身・復活・形態変化で途中から
* 現れる個体だけに入場姿勢を付ける。再配置(placeBattleModels)は全モデルを
* 作り直すため、既存個体まで動かすと全員が跳ねてしまう。ここでは呼び出し側が
* 新規個体のモデルだけを渡し、小さい状態から定位置の大きさへ戻す
* (enterAnim の処理は updateAttackMotions 側の既存経路。キャラごとの
* 回転・跳躍・浮遊の味付けもそのまま効く)。長さ520msは召喚後の
* 待ち(500〜780ms)の中に収まる。
*/
function triggerBattleEntranceForModels(models) {
	if (!Array.isArray(models)) return;
	models.forEach((m) => {
		if (!m || !m.userData || m.userData.fainted) return;
		const baseScale = typeof m.userData.baseScale === "number" && m.userData.baseScale > 0 ? m.userData.baseScale : 1;
		m.userData.enterAnim = {
			start: battleNow(),
			duration: 520,
			from: baseScale * .15,
			to: baseScale
		};
		// 次のフレームまで等倍で見えないよう、開始の大きさを即時反映する
		if (m.scale && typeof m.scale.setScalar === "function") m.scale.setScalar(baseScale * .15);
		if (m.position) m.position.y = 0;
	});
}
window.triggerBattleEntranceForModels = triggerBattleEntranceForModels;
/**
* モデルの実寸(ワールド単位)。頭の高さは modelTopY(ローカル)×baseScale、
* 前面半径は測量値(ローカル)×baseScale。構え盾・ため光・ダメージ数字など
* 「体の大きさに合わせる」演出の共通基準にする。測量は初回だけ行い、
* userData に覚える(毎フレーム Box3 を測らない)。
*/
function battleModelWorldMetrics(mesh) {
	const ud = mesh && mesh.userData || {};
	const baseScale = typeof ud.baseScale === "number" && ud.baseScale > 0 ? ud.baseScale : 1;
	let topY = typeof ud.modelTopY === "number" && ud.modelTopY > 0 ? ud.modelTopY : NaN;
	if (!Number.isFinite(topY) && typeof window.measureModelTopY === "function") {
		topY = window.measureModelTopY(mesh);
		if (Number.isFinite(topY) && topY > 0) ud.modelTopY = topY;
	}
	if (!Number.isFinite(topY) || topY <= 0) topY = 1.2;
	let frontLocal = typeof ud.modelFrontRadius === "number" && ud.modelFrontRadius > 0 ? ud.modelFrontRadius : typeof ud.defendShieldFrontR === "number" && ud.defendShieldFrontR > 0 ? ud.defendShieldFrontR : NaN;
	if (!Number.isFinite(frontLocal) && typeof window.measureModelFrontRadius === "function") {
		frontLocal = window.measureModelFrontRadius(mesh);
		if (Number.isFinite(frontLocal) && frontLocal > 0) ud.modelFrontRadius = frontLocal;
	}
	const height = Math.max(.3, topY * baseScale);
	const frontRadius = Number.isFinite(frontLocal) && frontLocal > 0 ? frontLocal * baseScale : height * .35;
	return {
		height,
		frontRadius: Math.max(.12, frontRadius),
		baseScale
	};
}
window.battleModelWorldMetrics = battleModelWorldMetrics;
/** 舞台の空気に合わせ、登場方向・動き・衝撃色をボスごとに変える。
*  2026/12/03: ステージ11のおにぎりロードは巨大化(高さ4.3)に合わせて
*  cameraDistance/cameraHeight を大きくし、登場の最後に頭まで画面へ収まるようにした。 */
const BOSS_ENTRANCE_PROFILES = {
	// 2026/12/03 追加: ステージ1〜3の専用プロフィール(新式の導入に載せるため)。
	// 1のケーキ王だけ motion 'jump'(動画のケーキボスのように大きく跳ねて登場。ろうそくの炎に合わせて element は 'fire')。
	// 2・3の将軍は威厳のある立ち姿なので 'wake' のまま跳ばせない。
	1: {
		caption: "ろうそくの炎が燃え上がり、バースデーケーキ王が目覚める",
		element: "fire",
		duration: 2e3,
		cameraDistance: 5,
		cameraHeight: 1.2,
		startScale: .1,
		startX: 0,
		startY: .2,
		startZ: .5,
		turn: .2,
		motion: "jump",
		flash: "#e8a34c",
		flashPeak: .25,
		shake: .08
	},
	2: {
		caption: "焼きたての香りとともに、ジンジャーブレッド将軍が姿を現す",
		element: "dark",
		duration: 1900,
		cameraDistance: 4.9,
		cameraHeight: 1.2,
		startScale: .12,
		startX: 0,
		startY: -.2,
		startZ: .6,
		turn: .3,
		motion: "wake",
		flash: "#5a4632",
		flashPeak: .22,
		shake: .06
	},
	3: {
		caption: "フルーツの山の頂で、ココナッツ大将軍が姿を現す",
		element: "nature",
		duration: 1900,
		cameraDistance: 4.9,
		cameraHeight: 1.2,
		startScale: .1,
		startX: 0,
		startY: -.3,
		startZ: .5,
		turn: -.3,
		motion: "wake",
		flash: "#8a5a2a",
		flashPeak: .24,
		shake: .06
	},
	4: {
		caption: "荒波を割り、ケガ二マンが現れる",
		element: "water",
		duration: 1750,
		cameraDistance: 4.8,
		cameraHeight: 1.1,
		startScale: .16,
		startX: -.8,
		startY: -.25,
		startZ: .85,
		turn: .3,
		motion: "sweep",
		flash: "#1d6d86",
		flashPeak: .22,
		shake: .07
	},
	5: {
		caption: "幻の水面から、ぷかぷかいかが姿を現す",
		element: "light",
		duration: 2050,
		cameraDistance: 5.1,
		cameraHeight: 1.2,
		startScale: .06,
		startX: 0,
		startY: 1.15,
		startZ: .2,
		turn: -.18,
		motion: "float",
		flash: "#3c8da8",
		flashPeak: .24,
		shake: .045
	},
	6: {
		caption: "深い潮の底から、クラーケン大王が迫る",
		element: "water",
		duration: 1700,
		cameraDistance: 4.8,
		cameraHeight: 1.1,
		startScale: .12,
		startX: 0,
		startY: -.2,
		startZ: 1.05,
		turn: .25,
		motion: "surge",
		flash: "#267d99",
		flashPeak: .24,
		shake: .08
	},
	7: {
		caption: "灼熱の海に、ブリトーファイターが現れる",
		element: "fire",
		duration: 1650,
		cameraDistance: 4.7,
		cameraHeight: 1.1,
		startScale: .04,
		startX: 0,
		startY: -1,
		startZ: .15,
		turn: -.08,
		motion: "burst",
		flash: "#b33b1f",
		flashPeak: .42,
		shake: .16
	},
	8: {
		caption: "静寂を破り、まるパンファイターが目覚める",
		element: "fire",
		duration: 2e3,
		cameraDistance: 4.9,
		cameraHeight: 1.15,
		startScale: .16,
		startX: 0,
		startY: -.1,
		startZ: .3,
		turn: 1.1,
		motion: "wake",
		flash: "#a2773d",
		flashPeak: .2,
		shake: .045
	},
	9: {
		caption: "深海の玉座から、カニロードが立ち上がる",
		element: "water",
		duration: 2600,
		cameraDistance: 6.8,
		cameraHeight: 1.5,
		startScale: .035,
		startX: 0,
		startY: -1.7,
		startZ: 1.25,
		turn: .42,
		motion: "deep",
		flash: "#153e59",
		flashPeak: .32,
		shake: .12
	},
	11: {
		caption: "闇の奥で、バーガーファイターが目を覚ます",
		element: "dark",
		duration: 2300,
		cameraDistance: 10.4,
		cameraHeight: 1.9,
		startScale: .015,
		startX: 0,
		startY: -.35,
		startZ: .6,
		turn: -.5,
		motion: "shadow",
		flash: "#271943",
		flashPeak: .38,
		shake: .08
	},
	12: {
		caption: "森の奥から、マロンライダーが現れる",
		element: "nature",
		duration: 1900,
		cameraDistance: 4.9,
		cameraHeight: 1.2,
		startScale: .08,
		startX: -1.1,
		startY: .2,
		startZ: .65,
		turn: -.8,
		motion: "forest",
		flash: "#203d25",
		flashPeak: .23,
		shake: .07
	},
	13: {
		caption: "記憶の夕焼けに、ダークモンブランが立つ",
		element: "dark",
		duration: 2100,
		cameraDistance: 5.2,
		cameraHeight: 1.3,
		startScale: .025,
		startX: 0,
		startY: .55,
		startZ: .35,
		turn: .72,
		motion: "memory",
		flash: "#70394e",
		flashPeak: .3,
		shake: .07
	},
	// 2026/12/02 追加: 終盤・イベントステージ(14〜16・101・102・104)。今まで汎用だったのを専用にする。
	// 14・15は光のボス、16は最後のボス(ブレス持ち)。101・102・104はイベントステージのボス。
	14: {
		caption: "冷たい光の中、キーンとひめが現れる",
		element: "light",
		duration: 1900,
		cameraDistance: 4.9,
		cameraHeight: 1.2,
		startScale: .08,
		startX: 0,
		startY: 1.1,
		startZ: .2,
		turn: -.2,
		motion: "float",
		flash: "#e6d9a8",
		flashPeak: .24,
		shake: .06
	},
	15: {
		caption: "乾いた風の中、パンプキンナイトが立つ",
		element: "light",
		duration: 2e3,
		cameraDistance: 5,
		cameraHeight: 1.2,
		startScale: .1,
		startX: 0,
		startY: -.3,
		startZ: .5,
		turn: .3,
		motion: "wake",
		flash: "#d9c48a",
		flashPeak: .26,
		shake: .08
	},
	16: {
		caption: "龍の谷の熱に、わたあめおばけが現れる",
		element: "fire",
		duration: 2600,
		cameraDistance: 6.8,
		cameraHeight: 1.5,
		startScale: .03,
		startX: 0,
		startY: -1.2,
		startZ: 1,
		turn: .4,
		motion: "burst",
		flash: "#b33b1f",
		flashPeak: .42,
		shake: .16
	},
	17: {
		caption: "船乗りの体に巣くった寄生虫、寄生虫ビブリオが姿を現す",
		element: "dark",
		duration: 2300,
		cameraDistance: 5.4,
		cameraHeight: 1.35,
		startScale: .05,
		startX: 0,
		startY: -.6,
		startZ: .8,
		turn: .35,
		motion: "deep",
		flash: "#2a1438",
		flashPeak: .36,
		shake: .1
	},
	101: {
		caption: "カビた難破船に、カビカビ船長が現れる",
		element: "fire",
		duration: 1900,
		cameraDistance: 4.9,
		cameraHeight: 1.2,
		startScale: .1,
		startX: -.9,
		startY: -.2,
		startZ: .7,
		turn: .35,
		motion: "surge",
		flash: "#8a5a3a",
		flashPeak: .28,
		shake: .08
	},
	102: {
		caption: "忘れられた倉庫で、たな卸し大佐が現れる",
		element: "light",
		duration: 2e3,
		cameraDistance: 5,
		cameraHeight: 1.2,
		startScale: .1,
		startX: 0,
		startY: -.9,
		startZ: .4,
		turn: -.3,
		motion: "deep",
		flash: "#c8b890",
		flashPeak: .24,
		shake: .06
	},
	103: {
		caption: "焼きたての香りを守る元帥、ねむたげフランスパン元帥が姿を現す",
		element: "light",
		duration: 2e3,
		cameraDistance: 5,
		cameraHeight: 1.2,
		startScale: .1,
		startX: 0,
		startY: -.2,
		startZ: .5,
		turn: -.25,
		motion: "wake",
		flash: "#c89a5a",
		flashPeak: .24,
		shake: .06
	},
	104: {
		caption: "星くずの宇宙に、冷凍庫の番人が現れる",
		element: "water",
		duration: 1900,
		cameraDistance: 4.9,
		cameraHeight: 1.2,
		startScale: .08,
		startX: 1,
		startY: .4,
		startZ: .5,
		turn: -.5,
		motion: "sweep",
		flash: "#3a6d99",
		flashPeak: .3,
		shake: .08
	},
	105: {
		caption: "うらみの海溝から、あおカニ大王が迫る",
		element: "water",
		duration: 1900,
		cameraDistance: 4.9,
		cameraHeight: 1.2,
		startScale: .1,
		startX: 0,
		startY: -.3,
		startZ: 1,
		turn: .3,
		motion: "surge",
		flash: "#2c637c",
		flashPeak: .28,
		shake: .09
	}
};
/** loop11: 出身ステージと実ボスが違う場合(ボスラッシュ衛兵隊長/ドスン・ヌカタ、
*  裏ボス龍/ゴーレム)は、captionだけでなく動き・カメラ・属性も実ボス側を使う。
*  従来はcaptionだけ実名で、衛兵隊長がカニロードの深海登場・遠いカメラ等だった。 */
const BOSS_ENTRANCE_PROFILES_BY_NAME = {
	"カニ衛兵隊長・壱": {
		caption: "玉座を守る衛兵隊長・壱が、はさみを構える",
		element: "dark",
		duration: 1750,
		cameraDistance: 5,
		cameraHeight: 1.2,
		startScale: .12,
		startX: -.7,
		startY: -.25,
		startZ: .7,
		turn: .35,
		motion: "sweep",
		flash: "#3a2848",
		flashPeak: .26,
		shake: .08
	},
	"カニ衛兵隊長・弐": {
		caption: "玉座を守る衛兵隊長・弐が、はさみを構える",
		element: "water",
		duration: 1750,
		cameraDistance: 5,
		cameraHeight: 1.2,
		startScale: .12,
		startX: .7,
		startY: -.25,
		startZ: .7,
		turn: -.35,
		motion: "sweep",
		flash: "#1e4a6a",
		flashPeak: .26,
		shake: .08
	},
	"カニ衛兵隊長・参": {
		caption: "玉座を守る衛兵隊長・参が、はさみを構える",
		element: "nature",
		duration: 1750,
		cameraDistance: 5,
		cameraHeight: 1.2,
		startScale: .12,
		startX: 0,
		startY: -.35,
		startZ: .8,
		turn: .2,
		motion: "surge",
		flash: "#1e4a2c",
		flashPeak: .26,
		shake: .08
	},
	"ドスン・ヌカタ": {
		caption: "漬物ゴーレム、ドスン・ヌカタがドスンと立つ",
		element: "fire",
		duration: 1800,
		cameraDistance: 4.9,
		cameraHeight: 1.2,
		startScale: .1,
		startX: 0,
		startY: -.2,
		startZ: .5,
		turn: -.25,
		motion: "wake",
		flash: "#8a5a34",
		flashPeak: .28,
		shake: .09
	},
	"おこげ龍": {
		caption: "焦げた翼を広げ、おこげ龍が舞い降りる",
		element: "fire",
		duration: 2400,
		cameraDistance: 6.8,
		cameraHeight: 1.5,
		startScale: .05,
		startX: 0,
		startY: .7,
		startZ: .9,
		turn: .35,
		motion: "burst",
		flash: "#7a2410",
		flashPeak: .4,
		shake: .15
	},
	"ロックゴーレム": {
		caption: "岩の巨体、ロックゴーレムがゆっくり立ち上がる",
		element: "nature",
		duration: 2200,
		cameraDistance: 6.2,
		cameraHeight: 1.4,
		startScale: .06,
		startX: 0,
		startY: -.8,
		startZ: .7,
		turn: .15,
		motion: "deep",
		flash: "#4a4a42",
		flashPeak: .3,
		shake: .14
	}
};
window.BOSS_ENTRANCE_PROFILES_BY_NAME = BOSS_ENTRANCE_PROFILES_BY_NAME;
/** ステージ4以降のボス登場カット。登場方向・動き・着地エフェクトを舞台別にする。 */
function playBossEntranceCinematic(mesh, stageNo, onDone) {
	const overlay = document.getElementById("boss-entrance-cinematic");
	const caption = document.getElementById("boss-entrance-caption");
	const allies = window.allyModels || [];
	const allyVisibility = allies.map((ally) => ally.visible);
	let entranceDone = false;
	let overlayHandle = null;
	let restoreEntranceBase = null;
	const complete = (cancelled = false) => {
		if (entranceDone) return;
		entranceDone = true;
		if (overlayHandle) overlayHandle.complete();
		// キャンセル時も縮小・移動・回転した姿勢を基準へ戻す(onDoneは通常終了時のみ)
		if (cancelled && restoreEntranceBase) restoreEntranceBase();
		if (overlay) overlay.classList.remove("active");
		allies.forEach((ally, i) => {
			ally.visible = allyVisibility[i] ?? true;
		});
		if (typeof window.endBattleCameraCinematic === "function") window.endBattleCameraCinematic();
		// キャンセル時(戦闘終了・再配置)は導入の続きを進めない。
		if (!cancelled) onDone();
	};
	if (!mesh) {
		complete();
		return;
	}
	// 2026/12/15 夜間点検: rAF演出を待機モーションが毎フレーム上書きして描画されなかった
	overlayHandle = startOverlayMotion(mesh, () => complete(true));
	// 2026/12/24 修正(リリース前チェック): キャプションはステージ番号で引くため、
	// 裏ボス(龍/ゴーレム)・ボスラッシュ(衛兵隊長/ドスン・ヌカタ)では別ボス名が出ていた。
	// 実際の敵名と合わない場合は実名の汎用文面へ、EXは「怒りの〜」名へ差し替える。
	const entranceBossName = String(mesh.userData.bossName || mesh.userData.fighter?.name || "");
	const stageProfile = (typeof BOSS_ENTRANCE_PROFILES_BY_NAME !== "undefined" ? BOSS_ENTRANCE_PROFILES_BY_NAME[entranceBossName] : undefined) || BOSS_ENTRANCE_PROFILES[stageNo];
	const profile = stageProfile ? {
		...stageProfile,
		caption: !entranceBossName || stageProfile.caption.includes(entranceBossName) ? stageProfile.caption : entranceBossName.startsWith("怒りの") && stageProfile.caption.includes(entranceBossName.slice("怒りの".length)) ? stageProfile.caption.replace(entranceBossName.slice("怒りの".length), entranceBossName) : `${entranceBossName}が現れる`
	} : {
		caption: `${entranceBossName || "ボス"}が現れる`,
		element: "light",
		duration: 1650,
		cameraDistance: 4.8,
		cameraHeight: 1.1,
		startScale: .18,
		startX: 0,
		startY: -.45,
		startZ: .65,
		turn: .18,
		motion: "surge",
		flash: "#24485a",
		flashPeak: .2,
		shake: .06
	};
	const baseScale = mesh.userData.baseScale || 1;
	const baseX = mesh.userData.baseX ?? mesh.position.x;
	const baseY = mesh.position.y;
	const baseZ = mesh.userData.baseZ ?? mesh.position.z;
	const baseRotY = mesh.rotation.y;
	const baseRotZ = mesh.rotation.z;
	const baseRotX = mesh.rotation.x;
	restoreEntranceBase = () => {
		mesh.scale.setScalar(baseScale);
		mesh.position.set(baseX, baseY, baseZ);
		mesh.rotation.x = baseRotX;
		mesh.rotation.y = baseRotY;
		mesh.rotation.z = baseRotZ;
	};
	const startX = baseX + profile.startX;
	const startY = baseY + profile.startY;
	const startZ = baseZ + profile.startZ;
	if (caption) caption.textContent = profile.caption;
	if (overlay) overlay.classList.add("active");
	// 2026/12/08 変更(音): 「ヒッヒッヒ、死ぬがよい！」は菌王専用に移したので、船長の登場は声なし
	allies.forEach((ally) => {
		ally.visible = false;
	});
	mesh.visible = true;
	// 2026/12/15 修正(残り点検): 小さくした状態でカメラを決めると、登場終了時に
	// 大きくなった龍の頭頂が画面外になった。等倍・定位置で測ってから縮める。
	mesh.scale.setScalar(baseScale);
	mesh.position.set(baseX, baseY, baseZ);
	if (typeof window.beginBattleCameraCinematic === "function") {
		window.beginBattleCameraCinematic(mesh, profile.cameraDistance, profile.cameraHeight);
	}
	mesh.scale.setScalar(baseScale * profile.startScale);
	mesh.position.set(startX, startY, startZ);
	// 2026/12/16 修正(モーション点検): 登場だけ実時間で、速度設定・着地FX
	// (battleNow基準)とずれていた。仮想時計へ移し、1.0倍(基準0.75)で
	// 実時間が伸びないよう duration に0.75を掛けて現在の実時間を保つ。
	const start = battleNow();
	const entranceDuration = profile.duration * .75;
	let impactTriggered = false;
	(function animateEntrance() {
		const t = Math.min(1, (battleNow() - start) / entranceDuration);
		const eased = profile.motion === "float" ? 1 - Math.pow(1 - t, 2) : 1 - Math.pow(1 - t, 3);
		const hover = profile.motion === "float" || profile.motion === "memory" ? Math.sin(t * Math.PI * 1.5) * (1 - t) * .28 : 0;
		const rebound = profile.motion === "burst" ? Math.sin(t * Math.PI) * .14 : 0;
		// 2026/12/03 追加: motion 'jump' は大きく跳ねて登場する(動画のケーキボスの型)。
		// 小さい状態で現れて高く跳ね、t=0.7 で着地する。着地の衝撃は下の impact(0.68)とほぼ同時。
		const hopArc = profile.motion === "jump" ? t < .7 ? Math.sin(t / .7 * Math.PI) * .9 : 0 : 0;
		mesh.scale.setScalar(baseScale * (profile.startScale + (1 - profile.startScale) * eased + rebound));
		const lateralMotion = profile.motion === "sweep" ? Math.sin(t * Math.PI) * .38 : profile.motion === "forest" ? Math.sin(t * Math.PI * 2) * .16 : 0;
		mesh.position.set(baseX + profile.startX * (1 - eased) + lateralMotion, baseY + profile.startY * (1 - eased) + hover + hopArc + Math.sin(t * Math.PI) * (profile.motion === "deep" ? .12 : .05), baseZ + profile.startZ * (1 - eased));
		const turnWobble = profile.motion === "wake" || profile.motion === "forest" ? Math.sin(t * Math.PI) * .12 : 0;
		mesh.rotation.y = baseRotY + profile.turn * (1 - eased) + turnWobble;
		mesh.rotation.z = baseRotZ + (profile.motion === "sweep" ? Math.sin(t * Math.PI) * .16 : 0);
		if (!impactTriggered && t >= .68) {
			impactTriggered = true;
			if (typeof window.triggerBattleFlash === "function") window.triggerBattleFlash(profile.flash, profile.flashPeak);
			if (typeof window.triggerCameraShake === "function") window.triggerCameraShake(profile.shake);
			if (typeof window.spawnElementEffect === "function") window.spawnElementEffect(mesh, profile.element, {
				skill: true,
				offsetY: .45
			});
		}
		if (t < 1) {
			overlayHandle.schedule(animateEntrance);
			return;
		}
		mesh.position.set(baseX, baseY, baseZ);
		mesh.scale.setScalar(baseScale);
		mesh.rotation.y = baseRotY;
		mesh.rotation.z = baseRotZ;
		complete();
	})();
}
/* ---------------------------------------------------------
アタックモーション
--------------------------------------------------------- */
/**
* 遠距離の弾の攻撃「bolt」のタイミング (2026/11/19 追加)。
* 全体の長さ / 弾を撃つ瞬間(全体の割合) / 弾が相手に当たる瞬間(=ダメージが入る瞬間・全体の割合)。
* モーション(updateAttackMotions)と弾の演出(spawnBoltProjectileFX)が、同じ値を見て動く。
*/
const BOLT_MOTION = {
	duration: 1700,
	launch: .46,
	strike: .74
};
const WEAPON_MOTION_DURATIONS = {
	slash: 1500,
	thrust: 1300,
	clamp: 1400,
	smash: 1600,
	slap: 1450,
	claw: 1500,
	headbutt: 1450,
	doubleSlap: 1750,
	fishing: 1500
};
const ENEMY_NORMAL_MOTION_DURATION = 1650;
// 2026/12/16 追加(loop13): 逃走専用モーションの長さ(仮想時計ms)。
// 呼び出し側(battle-commands.ts)は wait(FLEE_MOTION_MS / 1.15) で
// 仮想時計の終わりに合わせて戦闘を終える(実時間固定1200msだった)。
const FLEE_MOTION_MS = 1100;
/**
* 逃走モーションの包絡線(2026/12/16 loop13)。t は 0..1。
* 従来は通常攻撃モーションを手前方向へ流していたため、敵を向いたまま
* 跳んで元の位置へ戻っていた。ここでは最初に手前(カメラ側)へ振り向き、
* 加速しながら走り去って戻らない。dist は dir 方向への移動量。
*/
function fleeMotionPose(t) {
	const x = Math.max(0, Math.min(1, t));
	const smooth = (p) => {
		const c = Math.max(0, Math.min(1, p));
		return c * c * (3 - 2 * c);
	};
	const turn = smooth(x / .18);
	const runP = Math.max(0, Math.min(1, (x - .08) / .92));
	const dist = 2.8 * Math.pow(runP, 1.55);
	const stepPhase = runP * Math.PI * 5;
	const bob = Math.abs(Math.sin(stepPhase)) * .12 * Math.min(1, runP * 4);
	const lean = .14 * smooth(runP / .25);
	return {
		turn,
		dist,
		bob,
		lean,
		step: Math.sin(stepPhase)
	};
}
/* ---------------------------------------------------------
ラスボス攻撃の豪華化ポーズ (2027/01/02 kani指摘)
第二形態中心(第一形態は弱め)に、外側モーションの上に
ため(後ろへ引いて沈む)→振り上げ間(高く伸びて一瞬止まる)→
突進(着弾へ加速して踏み込む)→着弾の大きさ(横へ広がり潰れる)→
反動(跳ね返って伸びる)→戻り(行き過ぎて収まる) を重ねる。
前後・上下・伸縮・前傾だけを使い、横ずれ・横傾き・ひねりは
一切足さない(横揺れなし)。攻撃時間・当たる瞬間(strikeT)・
数値は変えず、山は必ず strikeT に来る。t=0 と t=1 は全て0。
--------------------------------------------------------- */
function finalBossGrandPose(t, strikeT, amp) {
	const x = Math.max(0, Math.min(1, t));
	const s = Math.max(.35, Math.min(.85, strikeT));
	const a = Math.max(0, amp);
	const holdEnd = s - .07;
	const windupEnd = Math.max(.08, s - .2);
	const recoilEnd = Math.min(.94, s + .16);
	// キーフレーム: [時刻, 前進, 高さ, 横の広がり, 縦の伸び, 前傾]
	const keys = [
		[
			0,
			0,
			0,
			0,
			0,
			0
		],
		[
			windupEnd,
			-.3,
			-.09,
			.07,
			-.1,
			-.13
		],
		[
			holdEnd,
			-.34,
			.15,
			.02,
			.09,
			-.19
		],
		[
			s,
			.3,
			-.05,
			.11,
			-.12,
			.24
		],
		[
			recoilEnd,
			.08,
			.11,
			-.03,
			.1,
			-.05
		],
		[
			1,
			0,
			0,
			0,
			0,
			0
		]
	];
	const phases = [
		"charge",
		"hold",
		"rush",
		"recoil",
		"return"
	];
	let seg = keys.length - 2;
	for (let i = 0; i < keys.length - 1; i++) {
		if (x <= keys[i + 1][0]) {
			seg = i;
			break;
		}
	}
	const k0 = keys[seg], k1 = keys[seg + 1];
	const tp = Math.max(0, Math.min(1, (x - k0[0]) / Math.max(.01, k1[0] - k0[0])));
	// 緩急: ため・戻りは滑らか、間はゆっくり creep、突進は加速、反動は跳ね返り
	const e = seg === 1 ? tp * tp * (3 - 2 * tp) * .85 + tp * .15 : seg === 2 ? Math.pow(tp, 1.7) : seg === 3 ? 1 - Math.pow(1 - tp, 3) : tp * tp * (3 - 2 * tp);
	const mix = (i) => (k0[i] + (k1[i] - k0[i]) * e) * a;
	let fwd = mix(1), y = mix(2), sxz = mix(3), sy = mix(4);
	const lean = mix(5);
	if (seg === 4) {
		// 戻り: 定位置を少し行き過ぎてから収まる(終わりはぴったり0)
		const settle = Math.sin(tp * Math.PI) * (1 - tp);
		fwd -= .04 * settle * a;
		y += .03 * settle * a;
		sy += .03 * Math.sin(tp * Math.PI * 2) * (1 - tp) * a;
		sxz -= .02 * Math.sin(tp * Math.PI * 2) * (1 - tp) * a;
	}
	return {
		fwd,
		y,
		sxz,
		sy,
		lean,
		phase: phases[seg]
	};
}
window.finalBossGrandPose = finalBossGrandPose;
function getAttackMotionDuration(type, isEnemyAttacker) {
	if (type === "flee") return FLEE_MOTION_MS;
	if (type === "bodyslam") return 1800;
	// 2026/12/16 追加: おこげ龍の爪(dragonClaw)は旧spinと同じ1450ms(攻撃時間不変)
	if (type === "spin" || type === "dragonClaw") return 1450;
	// dragonRoar は旧jumpと同じ1350ms(水・自然属性の攻撃時間を変えない)
	if (type === "jump" || type === "dragonRoar") return 1350;
	if (type === "breath") return 1900;
	if (type === "bolt") return BOLT_MOTION.duration;
	if (type && WEAPON_MOTION_DURATIONS[type]) return WEAPON_MOTION_DURATIONS[type];
	if ((type === "normal" || type === undefined) && isEnemyAttacker) return ENEMY_NORMAL_MOTION_DURATION;
	return 1150;
}
window.getAttackMotionDuration = getAttackMotionDuration;
const ATTACK_MOTION_STRIKE_RATIOS = {
	normal_enemy: .72,
	normal_ally: .55,
	thrust: .5,
	slash: .5,
	smash: .56,
	clamp: .55,
	fishing: .5,
	bodyslam: .65,
	slap: .68,
	claw: .64,
	headbutt: .72,
	doubleSlap: .645,
	spin: .6,
	dragonClaw: .6,
	wobble: .625,
	roll: .6,
	jump: .85,
	dragonRoar: .85,
	breath: .42,
	bolt: BOLT_MOTION.strike
};
const ATTACK_MOTION_MULTI_STRIKE_RATIOS = { doubleSlap: [.415, .645] };
// 2026/12/09 修正(音の重なり): 振り音の素材を短く切り詰め、音の山が着弾の瞬間に
// 来るよう開始を早めた(以前は着弾後まで刀音が残って打撃音と重なっていた)。
const ATTACK_MOTION_SOUND_RATIOS = {
	normal_enemy: .51,
	normal_ally: .34,
	slash: .3,
	thrust: .3,
	smash: .36,
	clamp: .35,
	fishing: .3,
	bodyslam: .47,
	slap: .48,
	claw: .44,
	headbutt: .52,
	doubleSlap: .22,
	spin: .42,
	dragonClaw: .42,
	wobble: .43,
	roll: .41,
	jump: .66,
	dragonRoar: .66,
	breath: .3,
	bolt: BOLT_MOTION.launch
};
function getAttackMotionKey(type, isEnemyAttacker) {
	return type === "normal" || type === undefined ? isEnemyAttacker ? "normal_enemy" : "normal_ally" : type;
}
function getAttackMotionStrikeDelays(type, isEnemyAttacker) {
	const duration = getAttackMotionDuration(type, isEnemyAttacker);
	const key = getAttackMotionKey(type, isEnemyAttacker);
	const ratios = ATTACK_MOTION_MULTI_STRIKE_RATIOS[key] || [ATTACK_MOTION_STRIKE_RATIOS[key] ?? .5];
	return ratios.map((ratio) => Math.round(duration * ratio));
}
function getAttackMotionStrikeDelay(type, isEnemyAttacker) {
	const delays = getAttackMotionStrikeDelays(type, isEnemyAttacker);
	return delays[delays.length - 1] ?? Math.round(getAttackMotionDuration(type, isEnemyAttacker) * .5);
}
window.getAttackMotionStrikeDelay = getAttackMotionStrikeDelay;
window.getAttackMotionStrikeDelays = getAttackMotionStrikeDelays;
function getAttackMotionSoundRatio(type, isEnemyAttacker) {
	const key = getAttackMotionKey(type, isEnemyAttacker);
	return ATTACK_MOTION_SOUND_RATIOS[key] ?? Math.max(.05, (ATTACK_MOTION_STRIKE_RATIOS[key] ?? .5) - .19);
}
window.getAttackMotionSoundRatio = getAttackMotionSoundRatio;
/* ---------------------------------------------------------
タケオ「一本釣りスラッシュ／大物一本釣り」専用モーション (2026/12/13 追加)
旧 slash と同じ 1500ms・当たる瞬間 0.5 のまま、見た目だけを
構え(0〜0.28)→投げる(0.28〜0.5)→引く(0.5〜0.78)→
釣り上げる(0.78〜1) の4拍子にする。数値・ダメージ時刻・カメラは不変。
--------------------------------------------------------- */
const FISHING_MOTION = {
	duration: 1500,
	castStart: .28,
	strike: .5,
	pullEnd: .78
};
function fishingMotionPose(t) {
	const x = Math.max(0, Math.min(1, t));
	const seg = (a, b) => {
		const p = Math.max(0, Math.min(1, (x - a) / (b - a)));
		return p * p * (3 - 2 * p);
	};
	const stance = seg(0, FISHING_MOTION.castStart);
	const cast = seg(FISHING_MOTION.castStart, FISHING_MOTION.strike);
	const pull = seg(FISHING_MOTION.strike, FISHING_MOTION.pullEnd);
	const lift = seg(FISHING_MOTION.pullEnd, 1);
	const phase = x < FISHING_MOTION.castStart ? "stance" : x < FISHING_MOTION.strike ? "cast" : x < FISHING_MOTION.pullEnd ? "pull" : "lift";
	// 竿: 後ろへ大きく振りかぶる→前へ投げる→引いてしなる→高く釣り上げて戻る
	let rodPitch;
	if (phase === "stance") rodPitch = -1.18 * stance;
	else if (phase === "cast") rodPitch = -1.18 + 1.78 * (cast * cast);
	else if (phase === "pull") rodPitch = .6 - 1.02 * pull;
	else rodPitch = -.42 - .55 * Math.sin(lift * Math.PI) + .42 * lift;
	const rodBend = phase === "pull" ? Math.sin(pull * Math.PI) : phase === "lift" ? Math.sin(lift * Math.PI) * .7 : 0;
	// 体: 構えで沈んで引き、投げで前へ、引く拍子で踏ん張って後ろへ、最後に伸び上がる
	let lean;
	if (phase === "stance") lean = -.2 * stance;
	else if (phase === "cast") lean = -.2 + .42 * cast;
	else if (phase === "pull") lean = .22 - .52 * pull;
	else lean = -.3 + .3 * lift;
	// 両腕で竿を持つ: 掲げる→振り下ろす→引く→掲げ直す
	let armPitch;
	if (phase === "stance") armPitch = -1.22 * stance;
	else if (phase === "cast") armPitch = -1.22 + 1.55 * (cast * cast);
	else if (phase === "pull") armPitch = .33 - 1.08 * pull;
	else armPitch = -.75 - .35 * Math.sin(lift * Math.PI) + .75 * lift;
	return {
		phase,
		stance,
		cast,
		pull,
		lift,
		rodPitch,
		rodBend,
		lean,
		armPitch
	};
}
window.fishingMotionPose = fishingMotionPose;
window.FISHING_MOTION = FISHING_MOTION;
/** 狙った相手の方向へ斜めに踏み込む動き(武器・体当たり・ブレス・bolt は、それぞれ専用の向きがあるので含めない) */
// 既存の外部テスト・互換コード向けに、従来5種の一覧は維持する。
const ENEMY_AIMABLE_MOTIONS = [
	"normal",
	"spin",
	"jump",
	"wobble",
	"roll"
];
const ENEMY_SPECIAL_AIMABLE_MOTIONS = [
	"slap",
	"claw",
	"dragonClaw",
	"dragonRoar",
	"headbutt",
	"doubleSlap",
	"slash",
	"thrust",
	"clamp",
	"smash"
];
/* ---------------------------------------------------------
近接攻撃の「相手の前まで近づいて攻撃する」動き (2026/12/03 追加)
要望: 電波人間の動画のように、攻撃する側が相手の前まで行って叩いて戻る。
いままでは、その場〜少し前へ踏み込むだけだったので、狙った相手が横にいると
空を切る方向へ出てしまい、「誰を攻撃しているか」も分かりにくかった。
方式: モーション自体の動き(updateAttackMotions の各分岐)は一切変えず、
着弾の瞬間に「相手の手前」に着くような移動量(travel)を別に計算して、
モーションの位置へ上乗せする。行動時間と着弾のタイミングは従来どおり。
対象外: ブレス・弾(bolt)・のしかかり(もともと大きく移動する)・全体攻撃
(対象が1つに決まらない)・必殺技(専用の見せ方がある)・巨大ボス
(おにぎりロード。専用の叩きつけが既に前に出る)。
--------------------------------------------------------- */
// 近づく動きを付ける近接系モーションの一覧
const MELEE_APPROACH_TYPES = [
	"normal",
	"spin",
	"jump",
	"wobble",
	"roll",
	"slap",
	"claw",
	"dragonClaw",
	"dragonRoar",
	"headbutt",
	"doubleSlap",
	"slash",
	"thrust",
	"clamp",
	"smash"
];
// 着弾の瞬間に、モーション自体の踏み込みで進んでいる量(dir に掛ける係数)。
// 各分岐の式から、着弾の比率の時点で実際に進んでいる距離を読み取った値。
const MELEE_APPROACH_DIR_LUNGE = {
	spin: .85,
	wobble: .85,
	roll: .85,
	jump: .37,
	dragonRoar: .37,
	slap: .74,
	claw: .83,
	dragonClaw: .92,
	headbutt: .94,
	doubleSlap: .8
};
// 武器系(slash/thrust/clamp/smash)は dir ではなく z の固定量で踏み込む(着弾時点)
const MELEE_APPROACH_WEAPON_LUNGE_Z = {
	slash: .23,
	thrust: .28,
	clamp: .03,
	smash: .23
};
/**
* 近接攻撃で「相手の前まで近づく」ための追加の移動量を計算する(純粋な計算のみ)。
* 戻り値の x/z は、着弾の瞬間にモーションの位置へ上乗せすべき移動量。
* 近づく必要が無い・対象外のときは null。
*/
function computeAttackApproachTravel(opts) {
	if (MELEE_APPROACH_TYPES.indexOf(opts.type) === -1) return null;
	// モーション自体が着弾時点で進んでいる量(ワールド単位)
	let ownX = 0, ownZ = 0;
	if (opts.type === "normal") {
		const k = opts.isEnemy ? 1.18 : 1.32;
		ownX = opts.dirX * k;
		ownZ = opts.dirZ * k;
	} else if (typeof MELEE_APPROACH_DIR_LUNGE[opts.type] === "number") {
		const k = MELEE_APPROACH_DIR_LUNGE[opts.type];
		ownX = opts.dirX * k;
		ownZ = opts.dirZ * k;
	} else {
		// 武器系の踏み込みは攻撃方向に合わせる(味方は -z へ進む)
		ownZ = (opts.dirZ < 0 ? -1 : 1) * (MELEE_APPROACH_WEAPON_LUNGE_Z[opts.type] ?? 0);
	}
	// 止まる位置: 対象の中心から「対象の半径+自分の半径+少しの隙間」だけ手前。
	// 半径は実寸の高さから推定する。巨大ボス(高さ4.3)は上限で頭打ちにして、
	// 槌の横幅までは数えない(体の前に止まればよい)。
	const atkR = Math.max(.28, Math.min(.9, opts.attackerHeight * .3));
	const tgtR = Math.max(.28, Math.min(1.35, opts.targetHeight * .3));
	const stopDist = tgtR + atkR + .12;
	const dx = opts.baseX - opts.targetX;
	const dz = opts.baseZ - opts.targetZ;
	const dist = Math.hypot(dx, dz);
	if (dist < .01) return null;
	const stopX = opts.targetX + dx / dist * stopDist;
	const stopZ = opts.targetZ + dz / dist * stopDist;
	let travelX = stopX - (opts.baseX + ownX);
	let travelZ = stopZ - (opts.baseZ + ownZ);
	const travelLen = Math.hypot(travelX, travelZ);
	if (travelLen < .05) return null;
	const MAX_TRAVEL = 3.4;
	if (travelLen > MAX_TRAVEL) {
		travelX *= MAX_TRAVEL / travelLen;
		travelZ *= MAX_TRAVEL / travelLen;
	}
	return {
		x: travelX,
		z: travelZ,
		strikeRatio: Math.max(.05, Math.min(.95, opts.strikeRatio))
	};
}
window.computeAttackApproachTravel = computeAttackApproachTravel;
/** 近づく移動の進み具合(0→1→0)。着弾の瞬間に 1 になり、モーションの終わりに 0 に戻る。 */
function attackApproachEnvelope(t, strikeRatio) {
	const strike = Math.max(.05, Math.min(.95, strikeRatio));
	if (t <= 0) return 0;
	if (t < strike) {
		const p = t / strike;
		return p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
	}
	if (t >= 1) return 0;
	const p = (t - strike) / (1 - strike);
	const s = p * p * (3 - 2 * p);
	return 1 - s;
}
window.attackApproachEnvelope = attackApproachEnvelope;
const CHARACTER_MOTION_FAMILIES = [
	{
		label: "emberking",
		match: /のこりび菌王/,
		signatures: [
			"jump",
			"normal",
			"spin"
		],
		flavors: [
			"tremble",
			"stompSteps",
			"squash"
		],
		idles: [
			"tremble",
			"squashPulse",
			"nod"
		],
		fxShapes: [
			"octa",
			"cone",
			"tetra"
		],
		fxPatterns: [
			"fountain",
			"scatter",
			"rise"
		]
	},
	{
		label: "kinking",
		match: /菌王|ビブリオ|寄生虫/,
		signatures: [
			"wobble",
			"roll",
			"spin",
			"bolt"
		],
		flavors: [
			"squash",
			"stretch",
			"zigzag",
			"wave"
		],
		idles: [
			"squashPulse",
			"sway",
			"tremble",
			"hopSteps"
		],
		fxShapes: [
			"sphere",
			"octa",
			"box",
			"tetra"
		],
		fxPatterns: [
			"scatter",
			"rise",
			"spiral",
			"converge"
		]
	},
	{
		label: "crab",
		match: /カニ|ケガ/,
		signatures: [
			"claw",
			"doubleSlap",
			"wobble",
			"claw",
			"normal"
		],
		flavors: [
			"sideSway",
			"zigzag",
			"tremble",
			"stompSteps"
		],
		idles: [
			"sway",
			"hopSteps",
			"armWave",
			"tremble"
		],
		fxShapes: [
			"cone",
			"tetra",
			"box",
			"octa"
		],
		fxPatterns: [
			"scatter",
			"wave",
			"rise",
			"spiral"
		]
	},
	{
		label: "ninja",
		match: /忍者|一太刀/,
		signatures: [
			"jump",
			"spin",
			"jump",
			"spin"
		],
		flavors: [
			"zigzag",
			"corkscrew",
			"doubleHop",
			"dashPause"
		],
		idles: [
			"hopSteps",
			"nod",
			"glideCircle",
			"bounce"
		],
		fxShapes: [
			"tetra",
			"cone",
			"box",
			"octa"
		],
		fxPatterns: [
			"scatter",
			"spiral",
			"wave",
			"rise"
		]
	},
	{
		label: "slime",
		match: /スライム|ぷくぷく|ベタベタ/,
		signatures: [
			"wobble",
			"roll",
			"jump",
			"wobble"
		],
		flavors: [
			"squash",
			"stretch",
			"wave",
			"doubleHop"
		],
		idles: [
			"squashPulse",
			"bounce",
			"sway",
			"hopSteps"
		],
		fxShapes: [
			"sphere",
			"box",
			"torus",
			"octa"
		],
		fxPatterns: [
			"rise",
			"fountain",
			"wave",
			"scatter"
		]
	},
	(
	// 氷の子は「精」「ひめ」より先に氷として扱う(雨のように降る演出を持たせるため)
	{
		label: "ice",
		match: /かき氷|ソフトクリーム|シャーベット|冷凍庫|キーン/,
		signatures: [
			"bolt",
			"jump",
			"spin",
			"wobble"
		],
		flavors: [
			"glide",
			"spinTwirl",
			"zigzag",
			"riseTwist"
		],
		idles: [
			"float",
			"spinSlow",
			"tremble",
			"sway"
		],
		fxShapes: [
			"tetra",
			"octa",
			"cone",
			"sphere"
		],
		fxPatterns: [
			"rain",
			"spiral",
			"orbit",
			"rise"
		]
	}),
	{
		label: "caster",
		match: /おばけ|妖精|精霊|姫|ひめ|分身|ゆらり|モンブラン|ドロップ|の精|飴の精|豆腐の精/,
		signatures: [
			"bolt",
			"wobble",
			"bolt",
			"jump",
			"normal",
			"bolt"
		],
		flavors: [
			"glide",
			"orbit",
			"riseTwist",
			"wave",
			"spinTwirl"
		],
		idles: [
			"float",
			"sway",
			"spinSlow",
			"glideCircle",
			"nod"
		],
		fxShapes: [
			"sphere",
			"octa",
			"torus",
			"cone",
			"tetra"
		],
		fxPatterns: [
			"orbit",
			"spiral",
			"converge",
			"rise",
			"wave"
		]
	},
	{
		label: "spiky",
		match: /うに|パイナップル|マロン|いがいが/,
		signatures: [
			"spin",
			"roll",
			"jump",
			"spin"
		],
		flavors: [
			"spinTwirl",
			"corkscrew",
			"zigzag",
			"tremble"
		],
		idles: [
			"spinSlow",
			"tremble",
			"hopSteps",
			"bounce"
		],
		fxShapes: [
			"cone",
			"tetra",
			"octa",
			"box"
		],
		fxPatterns: [
			"scatter",
			"spiral",
			"rise",
			"fountain"
		]
	},
	{
		label: "roller",
		match: /ドーナツ|団子|ゆでたまご|いくら|ボンバー|ハンバーグ|メロンパン|ロール|坊や|ぼうや|ぼうず|小僧|ぐるぐる|くるくる|ボム|シュークリーム|キャンディ|マカロン/,
		signatures: [
			"roll",
			"spin",
			"wobble",
			"jump",
			"roll"
		],
		flavors: [
			"corkscrew",
			"spinTwirl",
			"doubleHop",
			"orbit"
		],
		idles: [
			"bounce",
			"spinSlow",
			"hopSteps",
			"squashPulse"
		],
		fxShapes: [
			"sphere",
			"torus",
			"box",
			"cone"
		],
		fxPatterns: [
			"spiral",
			"scatter",
			"rise",
			"orbit"
		]
	},
	{
		label: "sea",
		match: /さけ|まぐろ|えび|たこ|するめ|にぎり|水しぶき/,
		signatures: [
			"wobble",
			"jump",
			"roll",
			"normal",
			"spin"
		],
		flavors: [
			"wave",
			"glide",
			"zigzag",
			"doubleHop"
		],
		idles: [
			"sway",
			"float",
			"hopSteps",
			"glideCircle"
		],
		fxShapes: [
			"sphere",
			"cone",
			"box",
			"tetra"
		],
		fxPatterns: [
			"wave",
			"fountain",
			"rise",
			"spiral"
		]
	},
	{
		label: "mold",
		match: /カビ|くされ|くさり|期限切れ|缶づめ|たな卸し/,
		signatures: [
			"wobble",
			"bolt",
			"roll",
			"normal",
			"spin"
		],
		flavors: [
			"tremble",
			"wave",
			"squash",
			"orbit"
		],
		idles: [
			"tremble",
			"wobbleIdle",
			"sway",
			"squashPulse"
		],
		fxShapes: [
			"box",
			"octa",
			"sphere",
			"tetra"
		],
		fxPatterns: [
			"converge",
			"rise",
			"scatter",
			"wave"
		]
	},
	{
		label: "heavy",
		match: /ロード|ゴーレム|地蔵|毒きのこ|大王|ステーキ王|ケーキ王/,
		signatures: [
			"bodyslam",
			"normal",
			"headbutt",
			"slap"
		],
		flavors: [
			"stompSteps",
			"squash",
			"bowDip",
			"tremble"
		],
		idles: [
			"stomp",
			"nod",
			"squashPulse",
			"sway"
		],
		fxShapes: [
			"box",
			"octa",
			"cone",
			"sphere"
		],
		fxPatterns: [
			"scatter",
			"fountain",
			"rise",
			"wave"
		]
	},
	{
		label: "warrior",
		match: /将軍|鎧武者|騎士|兵士|衛兵|番長|バゲット|ライダー|大佐|元帥|船長|海賊|砲手|見張り|甲板員|航海士|調理長|番人|ドスン・ヌカタ/,
		signatures: [
			"normal",
			"headbutt",
			"slap",
			"normal",
			"jump"
		],
		flavors: [
			"stompSteps",
			"dashPause",
			"bowDip",
			"backflipTilt"
		],
		idles: [
			"stomp",
			"armWave",
			"nod",
			"hopSteps"
		],
		fxShapes: [
			"box",
			"cone",
			"tetra",
			"octa"
		],
		fxPatterns: [
			"scatter",
			"rise",
			"wave",
			"fountain"
		]
	},
	{
		label: "plant",
		match: /メロン|いちご|ぶどう|抹茶|もり|梅干し|干し柿|杏仁|麹|ブルーチーズ/,
		signatures: [
			"wobble",
			"spin",
			"jump",
			"normal"
		],
		flavors: [
			"wave",
			"sideSway",
			"stretch",
			"riseTwist"
		],
		idles: [
			"sway",
			"stretchIdle",
			"nod",
			"float"
		],
		fxShapes: [
			"box",
			"sphere",
			"cone",
			"torus"
		],
		fxPatterns: [
			"rise",
			"wave",
			"spiral",
			"orbit"
		]
	},
	{
		label: "sweet",
		match: /パン|ケーキ|タルト|クロワッサン|プレッツェル|フランスパン|チョコ|飴|豆腐|小籠包|ぎょうざ|からあげ|ソーセージ|しゃぶしゃぶ/,
		signatures: [
			"roll",
			"jump",
			"wobble",
			"spin",
			"normal"
		],
		flavors: [
			"doubleHop",
			"spinTwirl",
			"squash",
			"orbit"
		],
		idles: [
			"bounce",
			"hopSteps",
			"sway",
			"spinSlow"
		],
		fxShapes: [
			"sphere",
			"box",
			"torus",
			"cone"
		],
		fxPatterns: [
			"rise",
			"spiral",
			"scatter",
			"fountain"
		]
	}
];
const CHARACTER_MOTION_DEFAULT_FAMILY = {
	label: "default",
	match: /$^/,
	signatures: [
		"normal",
		"spin",
		"jump",
		"wobble",
		"roll",
		"bolt",
		"slap"
	],
	flavors: [
		"zigzag",
		"doubleHop",
		"corkscrew",
		"sideSway",
		"stretch",
		"squash",
		"backflipTilt",
		"orbit",
		"tremble",
		"wave",
		"stompSteps",
		"glide",
		"dashPause",
		"spinTwirl",
		"bowDip",
		"riseTwist"
	],
	idles: [
		"bounce",
		"sway",
		"float",
		"tremble",
		"spinSlow",
		"squashPulse",
		"hopSteps",
		"nod",
		"glideCircle",
		"stomp",
		"armWave",
		"stretchIdle"
	],
	fxShapes: [
		"sphere",
		"cone",
		"box",
		"octa",
		"tetra",
		"torus",
		"cylinder"
	],
	fxPatterns: [
		"rise",
		"spiral",
		"scatter",
		"fountain",
		"orbit",
		"rain",
		"wave",
		"converge"
	]
};
const CHARACTER_MOTION_ARM_STYLES = [
	"both",
	"alternate",
	"right",
	"left",
	"spread",
	"pump"
];
const CHARACTER_MOTION_HIT_STYLES = [
	"recoil",
	"spin",
	"hop",
	"squash",
	"shake",
	"lean",
	"slide",
	"tremble"
];
const CHARACTER_MOTION_DEFEND_STYLES = [
	"crouch",
	"brace",
	"hopBack",
	"spinGuard",
	"tremble",
	"dip"
];
const CHARACTER_MOTION_SUPPORT_STYLES = [
	"raise",
	"bow",
	"hop",
	"twirl",
	"pump",
	"sway"
];
const CHARACTER_MOTION_BOLT_SHAPES = [
	"sphere",
	"octa",
	"cone",
	"tetra",
	"torus"
];
/** 名前で固定する上書き。系統の回転だけでは意図が伝わりにくいキャラだけに使う */
const CHARACTER_MOTION_OVERRIDES = {
	"主人公": {
		signatureMotion: "normal",
		flavor: "dashPause",
		idleStyle: "bounce",
		armStyle: "right",
		hitStyle: "recoil",
		defendStyle: "brace",
		supportStyle: "raise",
		fxShape: "sphere",
		fxPattern: "rise",
		fxColor: 3108816
	},
	"タケオ": {
		signatureMotion: "normal",
		flavor: "bowDip",
		idleStyle: "sway",
		armStyle: "both",
		hitStyle: "lean",
		defendStyle: "crouch",
		supportStyle: "raise",
		fxShape: "box",
		fxPattern: "wave",
		fxColor: 0xffd36b
	},
	// 2026/12/13 作り直し: 浮遊する glide・跳ねる hop・橙の orbit 粒は
	// 蒸したての桜餅に合わないため、ぷるんと潰れる専用味付け(purun)と
	// 桜色の粒へ変更。supportStyle は味方全体バフ側の作業のため不変。
	"桜餅": {
		signatureMotion: "wobble",
		flavor: "purun",
		idleStyle: "squashPulse",
		armStyle: "spread",
		hitStyle: "squash",
		defendStyle: "dip",
		supportStyle: "hokuhoku",
		fxShape: "sphere",
		fxPattern: "rise",
		fxColor: 0xff8fab
	},
	"トレーナー": {
		signatureMotion: "normal",
		flavor: "dashPause",
		idleStyle: "hopSteps",
		armStyle: "right",
		hitStyle: "recoil",
		defendStyle: "brace",
		supportStyle: "pump",
		fxShape: "box",
		fxPattern: "scatter",
		fxColor: 8833535
	},
	// swingSharp: 2026/12/11 追加。槌の振りが読めない実機指摘への対応(溜め・振り・余韻を鋭く)
	"おにぎりロード": {
		skillMotion: "roll",
		signatureMotion: "smash",
		swingSharp: true,
		flavor: "stompSteps",
		flavorAmp: .55,
		idleStyle: "stomp",
		armStyle: "both",
		hitStyle: "recoil",
		hitAmp: .6,
		defendStyle: "brace",
		supportStyle: "raise",
		fxShape: "box",
		fxPattern: "scatter"
	},
	"黄金おにぎりロード": {
		skillMotion: "bodyslam",
		signatureMotion: "smash",
		swingSharp: true
	},
	"あおカニ大王": {
		signatureMotion: "spin",
		flavor: "zigzag",
		idleStyle: "sway",
		armStyle: "spread",
		hitStyle: "lean",
		defendStyle: "brace",
		supportStyle: "raise",
		fxShape: "sphere",
		fxPattern: "wave",
		fxColor: 7327976
	},
	// 2026/12/13追加: 裏ボスおこげ龍。外側はうねるような glide/float、
	// 内側の骨は Flying_loop/Attack(models-dragon-glb.ts)が動かす
	// 2026/12/16 修正(実機感想「回る感じ」): 通常攻撃は外側spinの2回転が
	// GLB Attackクリップの前脚の爪振りを覆っていたため、専用dragonClaw
	// (構え→踏み込んで爪を振り下ろす→余韻)へ替えた。長さ1450ms・
	// 着弾0.6・数値は旧spinと同一。回転は大技「飴の大渦」側に残る。
	// 2026/12/16: 外側の待機も大きくゆっくり(周期約5.4秒)
	"おこげ龍": {
		skillMotion: "dragonRoar",
		signatureMotion: "dragonClaw",
		flavor: "glide",
		flavorAmp: 1.2,
		idleStyle: "float",
		idleSpeed: .45,
		idleAmp: .35,
		armStyle: "spread",
		hitStyle: "lean",
		hitAmp: .6,
		defendStyle: "brace",
		supportStyle: "raise",
		fxShape: "cone",
		fxPattern: "fountain",
		fxColor: 0xff7a4a
	},
	// 2026/12/16: ロックゴーレムも外側の待機を重くゆっくり(周期約5.7秒、stomp)
	"ロックゴーレム": {
		idleStyle: "stomp",
		idleSpeed: .42,
		idleAmp: 1.15
	},
	"のこりび菌王": {
		skillMotion: "smash",
		signatureMotion: "normal",
		flavor: "stompSteps",
		idleStyle: "squashPulse",
		armStyle: "spread",
		hitStyle: "recoil",
		defendStyle: "brace",
		supportStyle: "raise",
		fxShape: "octa",
		fxPattern: "fountain"
	},
	"ベタベタ菌王": {
		signatureMotion: "wobble",
		flavor: "squash",
		idleStyle: "squashPulse",
		hitStyle: "squash",
		fxShape: "sphere",
		fxPattern: "rise"
	},
	"ぷくぷく菌王": {
		signatureMotion: "roll",
		flavor: "stretch",
		idleStyle: "stretchIdle",
		hitStyle: "hop",
		fxShape: "sphere",
		fxPattern: "fountain"
	},
	"寄生虫ビブリオ": {
		signatureMotion: "spin",
		flavor: "zigzag",
		idleStyle: "tremble",
		hitStyle: "spin",
		fxShape: "tetra",
		fxPattern: "spiral"
	},
	"カニ衛兵隊長・壱": {
		signatureMotion: "claw",
		flavor: "sideSway",
		idleStyle: "sway",
		armStyle: "alternate",
		hitStyle: "lean",
		fxShape: "cone",
		fxPattern: "scatter"
	},
	"カニ衛兵隊長・弐": {
		signatureMotion: "thrust",
		flavor: "zigzag",
		idleStyle: "hopSteps",
		armStyle: "alternate",
		hitStyle: "spin",
		fxShape: "tetra",
		fxPattern: "wave"
	},
	"精鋭カニ衛兵隊長・弐": { signatureMotion: "thrust" },
	"カニ衛兵隊長・参": {
		signatureMotion: "slash",
		flavor: "tremble",
		idleStyle: "tremble",
		armStyle: "spread",
		hitStyle: "shake",
		fxShape: "box",
		fxPattern: "rise"
	},
	"精鋭カニ衛兵隊長・参": { signatureMotion: "slash" },
	"ダークモンブラン": {
		skillMotion: "spin",
		signatureMotion: "bolt",
		flavor: "riseTwist",
		idleStyle: "float",
		armStyle: "spread",
		hitStyle: "spin",
		defendStyle: "spinGuard",
		supportStyle: "twirl",
		fxShape: "torus",
		fxPattern: "orbit",
		boltShape: "torus"
	},
	"いくらの大群": {
		signatureMotion: "roll",
		flavor: "orbit",
		idleStyle: "glideCircle",
		armStyle: "none",
		hitStyle: "hop",
		fxShape: "sphere",
		fxPattern: "scatter"
	},
	// ドーナツリング: 輪が転がって進む動き。左右に少し揺れる味付けで車輪らしくする
	"ドーナツリング": {
		signatureMotion: "roll",
		flavor: "sideSway",
		idleStyle: "spinSlow",
		hitStyle: "spin",
		fxShape: "torus",
		fxPattern: "spiral"
	},
	"はなみ団子三兄弟": {
		signatureMotion: "spin",
		swingSharp: true,
		flavor: "orbit",
		flavorAmp: 1.2,
		idleStyle: "spinSlow",
		idleSpeed: .9,
		idleAmp: 1.1,
		armStyle: "spread",
		hitStyle: "spin",
		hitAmp: 1.1,
		defendStyle: "spinGuard",
		supportStyle: "twirl",
		fxShape: "sphere",
		fxPattern: "orbit",
		fxColor: 0xf2a65a,
		fxCountMult: 1.3,
		fxSpeed: 1.1,
		fxSpin: 1.5,
		boltShape: "sphere"
	},
	"ぶどう妖精トリオ": {
		signatureMotion: "bolt",
		flavor: "orbit",
		idleStyle: "float",
		hitStyle: "spin",
		fxShape: "sphere",
		fxPattern: "orbit",
		boltShape: "octa"
	},
	"ドスン・ヌカタ": {
		signatureMotion: "smash",
		flavor: "stompSteps",
		idleStyle: "nod",
		armStyle: "pump",
		hitStyle: "recoil",
		defendStyle: "brace",
		supportStyle: "pump",
		fxShape: "box",
		fxPattern: "scatter"
	},
	"バースデーケーキ王": {
		signatureMotion: "bodyslam",
		flavor: "doubleHop",
		idleStyle: "stomp",
		armStyle: "both",
		hitStyle: "squash",
		fxShape: "cone",
		fxPattern: "fountain"
	},
	"海の精霊": {
		skillMotion: "wobble",
		signatureMotion: "bolt",
		flavor: "glide",
		idleStyle: "float",
		armStyle: "spread",
		hitStyle: "spin",
		fxShape: "torus",
		fxPattern: "wave",
		boltShape: "torus"
	},
	"特上たい焼き忍者": {
		signatureMotion: "jump",
		swingSharp: true,
		flavor: "corkscrew",
		flavorAmp: 1.3,
		idleStyle: "glideCircle",
		idleSpeed: 1.1,
		hitStyle: "spin",
		defendStyle: "hopBack",
		supportStyle: "twirl",
		fxShape: "octa",
		fxPattern: "spiral",
		fxColor: 0xffb03a,
		fxCountMult: 1.4,
		fxSpeed: 1.35,
		fxSpin: 1.8,
		boltShape: "octa"
	},
	"たい焼き忍者": {
		signatureMotion: "jump",
		swingSharp: true,
		flavor: "zigzag",
		flavorAmp: 1.3,
		idleStyle: "hopSteps",
		idleSpeed: 1.3,
		idleAmp: 1.1,
		armStyle: "right",
		hitStyle: "spin",
		hitAmp: 1.15,
		defendStyle: "hopBack",
		supportStyle: "hop",
		fxShape: "tetra",
		fxPattern: "scatter",
		fxColor: 0xe8842e,
		fxCountMult: 1.25,
		fxSpeed: 1.3,
		fxSpin: 1.6,
		boltShape: "tetra"
	},
	"ぎょうざ忍者": {
		signatureMotion: "spin",
		flavor: "corkscrew",
		idleStyle: "nod",
		armStyle: "alternate",
		hitStyle: "spin",
		fxShape: "cone",
		fxPattern: "spiral"
	},
	// 武器を持つキャラは、通常攻撃で武器を振る(2026/12/09: 剣を持つのに使わない指摘への対応)
	"羊羹将軍": {
		skillMotion: "spin",
		signatureMotion: "slash"
	},
	"ココナッツ大将軍": {
		skillMotion: "wobble",
		signatureMotion: "headbutt",
		swingSharp: true,
		flavor: "wave",
		idleStyle: "sway",
		armStyle: "none",
		hitStyle: "recoil",
		defendStyle: "brace",
		fxShape: "sphere",
		fxPattern: "scatter",
		fxColor: 0xd88a4a
	},
	"溶岩ステーキ王": { signatureMotion: "slash" },
	"プレッツェルの騎士": { signatureMotion: "slash" },
	"岩塩の聖騎士プレッツェル": { signatureMotion: "slash" },
	"カビパン海賊": { signatureMotion: "slash" },
	"まぐろ一太刀": {
		signatureMotion: "slash",
		swingSharp: true
	},
	"本まぐろ一太刀": {
		signatureMotion: "slash",
		swingSharp: true
	},
	// 2026/12/10 試作の代表: 槍(期限切れ缶づめ兵)と丸い球状(毒きのこ)
	"期限切れ缶づめ兵": {
		signatureMotion: "thrust",
		swingSharp: true
	},
	"毒きのこ": { swingSharp: true },
	"大あくびフランスパン将軍": { signatureMotion: "smash" },
	"目覚めのフランスパン将軍": { signatureMotion: "smash" },
	"キーンとひめ": { signatureMotion: "smash" },
	"ケガ二マン": { signatureMotion: "clamp" },
	"大将軍ケガ二マン": { signatureMotion: "clamp" },
	"カニロード": {
		skillMotion: "doubleSlap",
		signatureMotion: "clamp"
	},
	"真紅のカニロード": {
		skillMotion: "spin",
		signatureMotion: "clamp",
		flavor: "sideSway",
		idleStyle: "armWave",
		fxShape: "cone",
		fxPattern: "scatter"
	},
	// 2026/12/13 点検: 自動割り当てでも核(攻撃の味付け・待機・粒)が重なった
	// 進化形と、別キャラで1項目しか違わなかった組み合わせだけ、見た目に合う
	// 既存の型へ寄せて差を作る。攻撃の長さ・当たる瞬間・数値は変えない。
	"大将軍羊羹": {
		skillMotion: "thrust",
		signatureMotion: "slash",
		flavor: "bowDip",
		idleStyle: "nod",
		fxShape: "octa",
		fxPattern: "fountain"
	},
	"大将軍ココナッツ": {
		skillMotion: "wobble",
		signatureMotion: "headbutt",
		swingSharp: true,
		flavor: "wave",
		idleStyle: "sway",
		armStyle: "none",
		fxShape: "sphere",
		fxPattern: "fountain",
		fxColor: 0xffb03a
	},
	"ビッグクロー・カニマン": {
		flavor: "sideSway",
		idleStyle: "sway",
		fxShape: "cone",
		fxPattern: "wave"
	},
	"骨付きニワトリ番長": {
		flavor: "stompSteps",
		idleStyle: "stomp",
		fxShape: "cone",
		fxPattern: "fountain"
	},
	"灼熱の溶岩ステーキ王": {
		signatureMotion: "slash",
		flavor: "tremble",
		idleStyle: "tremble",
		fxShape: "cone",
		fxPattern: "scatter"
	},
	"極上しゃぶしゃぶゆらり": {
		flavor: "orbit",
		idleStyle: "float",
		fxShape: "sphere",
		fxPattern: "converge"
	},
	"大あんぱん地蔵": {
		flavor: "tremble",
		idleStyle: "sway",
		supportStyle: "bow",
		fxShape: "cone",
		fxPattern: "rise"
	},
	"黄金マロンライダー": {
		flavor: "zigzag",
		idleStyle: "tremble",
		fxShape: "cone",
		fxPattern: "fountain"
	},
	"干し柿ゴーレム": {
		flavor: "stompSteps",
		idleStyle: "stomp",
		fxShape: "box",
		fxPattern: "scatter"
	},
	"梅干しの精": {
		flavor: "wave",
		idleStyle: "sway",
		fxShape: "sphere",
		fxPattern: "orbit"
	},
	"板チョコ": {
		flavor: "squash",
		idleStyle: "squashPulse",
		fxShape: "box",
		fxPattern: "rise"
	},
	"三色はなみ団子三兄弟": {
		signatureMotion: "spin",
		swingSharp: true,
		flavor: "corkscrew",
		flavorAmp: 1.3,
		idleStyle: "spinSlow",
		idleSpeed: 1,
		idleAmp: 1.15,
		hitStyle: "spin",
		defendStyle: "spinGuard",
		supportStyle: "twirl",
		fxShape: "sphere",
		fxPattern: "orbit",
		fxColor: 9071178,
		fxCountMult: 1.4,
		fxSpeed: 1.2,
		fxSpin: 1.7,
		boltShape: "sphere"
	},
	"発酵バターくるくるクロワッサン": {
		flavor: "spinTwirl",
		idleStyle: "spinSlow",
		fxShape: "sphere",
		fxPattern: "scatter"
	},
	"ねむたげフランスパン元帥": {
		flavor: "bowDip",
		idleStyle: "nod",
		fxShape: "box",
		fxPattern: "wave"
	},
	"カビカビ船長": {
		flavor: "orbit",
		idleStyle: "squashPulse",
		fxShape: "sphere",
		fxPattern: "scatter"
	},
	"高野豆腐将軍": {
		signatureMotion: "slash",
		flavor: "dashPause",
		idleStyle: "stomp",
		fxShape: "tetra",
		fxPattern: "scatter"
	},
	"深海のあおカニ大王": {
		signatureMotion: "spin",
		flavor: "wave",
		idleStyle: "float",
		fxShape: "sphere",
		fxPattern: "fountain"
	},
	// 2026/12/18 載せ替え点検: 新規追加のバタークロワッサンぼうやが小籠包ボムと核が重なったため、バターで滑る味付けへ寄せる。
	"バタークロワッサンぼうや": {
		flavor: "glide",
		idleStyle: "sway",
		fxShape: "cone",
		fxPattern: "rise"
	},
	// 2026/12/19 追加: Sketchfab素材の新種4体+見た目置き換え2体。
	// 素材にアニメーションは無いため外側モーションで作り込む
	// (ユーザー指示「技モーション等も凝って欲しい」)。待機・通常攻撃・
	// とくぎ(支援/攻撃の粒)・ぼうぎょ・被弾・倒れ方まで素材の食べ物らしさに
	// 寄せる。攻撃時間・当たる瞬間・数値は不変。
	// スイカバー: しゃりしゃり二段跳びで割りに行く。待機は小刻みに跳ね、
	//   とくぎは跳ね上げ、被弾は潰れて弾む。粒は赤い種の噴水。
	"しゃりしゃりスイカバー": {
		signatureMotion: "jump",
		swingSharp: true,
		flavor: "doubleHop",
		flavorAmp: 1.25,
		idleStyle: "hopSteps",
		idleSpeed: 1.25,
		idleAmp: 1.15,
		armStyle: "spread",
		hitStyle: "squash",
		hitAmp: 1.15,
		defendStyle: "dip",
		supportStyle: "hop",
		fxShape: "tetra",
		fxPattern: "fountain",
		fxColor: 0xff5a6e,
		fxCountMult: 1.3,
		fxSpeed: 1.15,
		fxSpin: 1.4,
		boltShape: "tetra"
	},
	// 抹茶アイス: とろけるようにゆらゆら。待機はゆっくり sway、回復とくぎは
	//   おじぎして波打つ、被弾は潰れて溶けかける。粒は抹茶色が集まる。
	"抹茶アイス侍": {
		signatureMotion: "wobble",
		flavor: "wave",
		flavorAmp: 1.2,
		idleStyle: "sway",
		idleSpeed: .7,
		idleAmp: 1.2,
		armStyle: "spread",
		hitStyle: "squash",
		hitAmp: 1.2,
		defendStyle: "dip",
		supportStyle: "bow",
		fxShape: "cone",
		fxPattern: "converge",
		fxColor: 9420634,
		fxCountMult: 1.2,
		fxSpeed: .8,
		fxSpin: .7,
		boltShape: "cone"
	},
	// どら焼き: 皿ごと重く跳んであんこプレス。待機はうなずき、バフとくぎは
	//   ぴょんと跳ねて応援、被弾は潰れる。粒は焼き色の球が散る。
	"どら焼き職人": {
		signatureMotion: "bodyslam",
		swingSharp: true,
		flavor: "bowDip",
		flavorAmp: 1.15,
		idleStyle: "nod",
		idleSpeed: .9,
		idleAmp: 1.1,
		armStyle: "both",
		hitStyle: "squash",
		hitAmp: 1.1,
		defendStyle: "brace",
		supportStyle: "hop",
		fxShape: "sphere",
		fxPattern: "scatter",
		fxColor: 0xe8a34e,
		fxCountMult: 1.25,
		fxSpeed: 1,
		fxSpin: 1.1,
		boltShape: "sphere"
	},
	// カステラ: ふわふわ転がって伸びる。待機は縦に伸び縮み、回復とくぎは
	//   揺れて香りを送る、被弾はしなって戻る。粒は四角い欠片が波打つ。
	"ふわふわカステラ": {
		signatureMotion: "roll",
		flavor: "stretch",
		flavorAmp: 1.2,
		idleStyle: "stretchIdle",
		idleSpeed: .85,
		idleAmp: 1.2,
		armStyle: "spread",
		hitStyle: "lean",
		hitAmp: 1.1,
		defendStyle: "crouch",
		supportStyle: "sway",
		fxShape: "box",
		fxPattern: "wave",
		fxColor: 0xf2d492,
		fxCountMult: 1.15,
		fxSpeed: .9,
		fxSpin: .9,
		boltShape: "box"
	},
	// 2026/12/19 新種4体: 内蔵クリップ1本の素材は外側モーションで差を付ける。
	// とうもろこし: 粒がはじけるように小刻みに跳ねて突っ込む。粒は黄色い噴水。
	"ぷちぷちとうもろこし": {
		signatureMotion: "jump",
		swingSharp: true,
		flavor: "doubleHop",
		flavorAmp: 1.35,
		idleStyle: "hopSteps",
		idleSpeed: 1.4,
		idleAmp: 1.05,
		armStyle: "both",
		hitStyle: "squash",
		hitAmp: 1.25,
		defendStyle: "crouch",
		supportStyle: "hop",
		fxShape: "sphere",
		fxPattern: "fountain",
		fxColor: 0xf7c948,
		fxCountMult: 1.4,
		fxSpeed: 1.25,
		fxSpin: 1.6,
		boltShape: "sphere"
	},
	// ブロッコリー: Swagのノリで左右に揺れながら頭からぶつかる。粒は緑が渦巻く。
	"もりもりブロッコリー": {
		signatureMotion: "headbutt",
		flavor: "wave",
		flavorAmp: 1.3,
		idleStyle: "sway",
		idleSpeed: 1.15,
		idleAmp: 1.3,
		armStyle: "spread",
		hitStyle: "lean",
		hitAmp: 1.2,
		defendStyle: "brace",
		supportStyle: "sway",
		fxShape: "octa",
		fxPattern: "spiral",
		fxColor: 4169293,
		fxCountMult: 1.25,
		fxSpeed: .95,
		fxSpin: 1.2,
		boltShape: "octa"
	},
	// ねこバナナ: ねこのように軽く跳んで回る。粒はバナナ色が輪を描く。
	"ねこバナナ": {
		signatureMotion: "spin",
		swingSharp: true,
		flavor: "doubleHop",
		flavorAmp: 1.15,
		idleStyle: "hopSteps",
		idleSpeed: .95,
		idleAmp: 1.25,
		armStyle: "spread",
		hitStyle: "lean",
		hitAmp: 1.3,
		defendStyle: "dip",
		supportStyle: "bow",
		fxShape: "torus",
		fxPattern: "orbit",
		fxColor: 0xf2b544,
		fxCountMult: 1.2,
		fxSpeed: 1.1,
		fxSpin: 1.8,
		boltShape: "torus"
	},
	// にんじんナイト: 槍を構えてまっすぐ突く。粒はオレンジの円錐が散る。
	"にんじんナイト": {
		signatureMotion: "thrust",
		swingSharp: true,
		flavor: "bowDip",
		flavorAmp: 1.25,
		idleStyle: "nod",
		idleSpeed: .75,
		idleAmp: .9,
		armStyle: "both",
		hitStyle: "recoil",
		hitAmp: 1,
		defendStyle: "brace",
		supportStyle: "hop",
		fxShape: "cone",
		fxPattern: "scatter",
		fxColor: 0xe87a2a,
		fxCountMult: 1.3,
		fxSpeed: 1.2,
		fxSpin: .8,
		boltShape: "cone"
	},
	// 2026/12/19 ライブラリ素材ボス8体: 内蔵クリップだけでは単一クリップ素材
	// (ブリトー/まるパン/バーガー/イカ)が同じに見えるため、外側モーションを
	// キャラごとに固定して差を作る(ユーザー指示「キャラごとそれぞれちがうように」)。
	// 攻撃の長さ・当たる瞬間は各 signatureMotion の既定値のまま、数値は不変。
	// クッキー: 内蔵 JumpUp に合わせ跳躍斬り。被弾はクッキーが砕ける squash。
	"ジンジャーブレッド将軍": {
		skillMotion: "spin",
		signatureMotion: "jump",
		flavor: "dashPause",
		idleStyle: "hopSteps",
		armStyle: "right",
		hitStyle: "squash",
		defendStyle: "brace",
		supportStyle: "raise",
		fxShape: "box",
		fxPattern: "scatter",
		fxColor: 0xb06a2c
	},
	"大将軍ジンジャーブレッド": {
		skillMotion: "doubleSlap",
		signatureMotion: "jump",
		flavor: "backflipTilt",
		idleStyle: "armWave",
		armStyle: "both",
		hitStyle: "shake",
		fxShape: "octa",
		fxPattern: "fountain",
		fxColor: 0xd98a3a
	},
	// イカ: 触手を波打たせて回る。待機は水中を漂う float、被弾はのけぞる lean。
	// 2026/12/20: 1クリップ素材4体の差を広げる。イカは「遅く・大きく漂う」方向。
	// flavorFreq: 2 に固定すると wave の上下は sin(tπ) で常に上向きになり、
	// 振幅を上げても地面へ沈まない。待機 float も idleAmp 1.3 で最下点が
	// 0.16-0.08*1.3=0.056 と地面より上に残る(味方のコマンド選択中でも 0.02)。
	"ぷかぷかいか": {
		skillMotion: "wobble",
		signatureMotion: "spin",
		flavor: "wave",
		flavorAmp: 1.35,
		flavorFreq: 2,
		idleStyle: "float",
		idleSpeed: .6,
		idleAmp: 1.3,
		armStyle: "spread",
		hitStyle: "lean",
		hitAmp: 1.25,
		defendStyle: "dip",
		supportStyle: "sway",
		fxShape: "sphere",
		fxPattern: "wave",
		fxColor: 0xf2a8c0
	},
	"よるのぷかぷかいか": {
		skillMotion: "roll",
		signatureMotion: "spin",
		flavor: "orbit",
		flavorAmp: 1.3,
		idleStyle: "glideCircle",
		idleSpeed: .65,
		idleAmp: 1.3,
		hitStyle: "slide",
		hitAmp: 1.2,
		fxShape: "torus",
		fxPattern: "spiral",
		fxColor: 9072592
	},
	// クラーケン: 内蔵 Spin は必殺側の見せ場に残し、通常は触手の重い bodyslam。
	"クラーケン大王": {
		skillMotion: "spin",
		signatureMotion: "bodyslam",
		flavor: "stompSteps",
		flavorAmp: .6,
		idleStyle: "sway",
		idleSpeed: .55,
		idleAmp: 1.15,
		armStyle: "spread",
		hitStyle: "recoil",
		hitAmp: .55,
		defendStyle: "brace",
		supportStyle: "raise",
		fxShape: "cone",
		fxPattern: "fountain",
		fxColor: 0xe04a4a
	},
	"深海のクラーケン大王": {
		skillMotion: "roll",
		signatureMotion: "bodyslam",
		flavor: "tremble",
		idleStyle: "float",
		hitStyle: "shake",
		fxShape: "octa",
		fxPattern: "wave",
		fxColor: 8014560
	},
	// ブリトー: 格闘家のフットワーク zigzag + 左右交互のパンチ(alternate)。
	// 2026/12/20: ブリトーは「軽快な速さ」方向。flavorFreq: 4 で zigzag を
	// 2往復のフットワークにし、横ずれは最大 0.20*1.35=0.27、上下は動かない
	// ので接地は崩れない。待機も速く(idleSpeed 1.45/進化形 1.5)。
	"ブリトーファイター": {
		skillMotion: "doubleSlap",
		signatureMotion: "slap",
		swingSharp: true,
		flavor: "zigzag",
		flavorAmp: 1.35,
		flavorFreq: 4,
		idleStyle: "bounce",
		idleSpeed: 1.45,
		idleAmp: 1.15,
		armStyle: "alternate",
		hitStyle: "recoil",
		hitAmp: 1.15,
		defendStyle: "hopBack",
		supportStyle: "pump",
		fxShape: "tetra",
		fxPattern: "scatter",
		fxColor: 0xff7a3a
	},
	"炎のブリトーファイター": {
		skillMotion: "doubleSlap",
		signatureMotion: "slap",
		swingSharp: true,
		flavor: "corkscrew",
		flavorAmp: 1.3,
		idleStyle: "hopSteps",
		idleSpeed: 1.5,
		idleAmp: 1.2,
		hitStyle: "spin",
		hitAmp: 1.25,
		fxShape: "cone",
		fxPattern: "spiral",
		fxColor: 0xff4a2a
	},
	// まるパン: 丸い体を潰して跳ねる smash + squash。ブリトーの軽快さと逆の重さ。
	// 2026/12/20: まるパンは「遅く・大きく潰れる」方向。flavorAmp 1.3 で
	// 縦は最大 1-0.22*1.3=0.714 倍まで潰れ、横は +20.8% 膨らむ。上下の
	// 味付けは上向きだけなので沈まない。待機 squashPulse も遅く大きく。
	"まるパンファイター": {
		skillMotion: "doubleSlap",
		signatureMotion: "smash",
		flavor: "squash",
		flavorAmp: 1.3,
		flavorFreq: 2,
		idleStyle: "squashPulse",
		idleSpeed: .75,
		idleAmp: 1.25,
		armStyle: "both",
		hitStyle: "shake",
		hitAmp: 1.3,
		defendStyle: "crouch",
		supportStyle: "hop",
		fxShape: "sphere",
		fxPattern: "fountain",
		fxColor: 0xf2c86a
	},
	"目覚めのまるパンファイター": {
		skillMotion: "slap",
		signatureMotion: "smash",
		flavor: "doubleHop",
		flavorAmp: 1.25,
		idleStyle: "bounce",
		idleSpeed: 1.1,
		idleAmp: 1.2,
		hitStyle: "hop",
		hitAmp: 1.2,
		fxShape: "box",
		fxPattern: "rise",
		fxColor: 0xffe08a
	},
	// バーガー: 層を転がして行進する roll + doubleHop。防御は回転ガード。
	// 2026/12/20: バーガーは4体で一番差が小さかったため flavorAmp を
	// 目安(1.2〜1.35)より大きい 1.55 にする。理由: roll 本体の回転が
	// シルエットを支配し、doubleHop の跳ねは包絡線 env との積で実効最大が
	// 0.24*1.55*0.77≒0.29 に留まる(amp 1.35 の他キャラの跳ねと同程度)。
	// 潰れも最大 1-0.08*1.55=0.876 倍で、転がりの余韻だけが読める。
	// 進化形 spinTwirl は roll と軸が重なるため回転味付けが 0.3 倍に
	// 弱められており、amp は上下(最大 0.12*1.45=0.17)にしか効かないので
	// こちらも 1.45 と大きめにする。待機は遅い行進 stomp/spinSlow。
	"バーガーファイター": {
		skillMotion: "doubleSlap",
		signatureMotion: "roll",
		flavor: "doubleHop",
		flavorAmp: 1.55,
		idleStyle: "stomp",
		idleSpeed: .7,
		idleAmp: 1.2,
		armStyle: "pump",
		hitStyle: "hop",
		hitAmp: 1.3,
		defendStyle: "spinGuard",
		supportStyle: "twirl",
		fxShape: "torus",
		fxPattern: "orbit",
		fxColor: 0xe0a85a
	},
	"黄金バーガーファイター": {
		skillMotion: "slap",
		signatureMotion: "roll",
		flavor: "spinTwirl",
		flavorAmp: 1.45,
		idleStyle: "spinSlow",
		idleSpeed: .85,
		idleAmp: 1.25,
		hitStyle: "spin",
		hitAmp: 1.25,
		fxShape: "octa",
		fxPattern: "spiral",
		fxColor: 0xffd36b
	},
	// パンプキン: 騎士の礼 bowDip + 剣の slash。号令バフは raise。
	"パンプキンナイト": {
		skillMotion: "thrust",
		signatureMotion: "slash",
		swingSharp: true,
		flavor: "bowDip",
		idleStyle: "nod",
		armStyle: "right",
		hitStyle: "recoil",
		hitAmp: .7,
		defendStyle: "brace",
		supportStyle: "raise",
		fxShape: "cone",
		fxPattern: "rise",
		fxColor: 0xff9a3a
	},
	"黄金パンプキンナイト": {
		skillMotion: "spin",
		signatureMotion: "slash",
		swingSharp: true,
		flavor: "dashPause",
		idleStyle: "armWave",
		hitStyle: "lean",
		fxShape: "tetra",
		fxPattern: "fountain",
		fxColor: 0xffc14e
	},
	// わたあめおばけ: 内蔵 Wave/Scared に合わせ、漂う glide + 怖がる tremble。
	"わたあめおばけ": {
		skillMotion: "spin",
		signatureMotion: "wobble",
		flavor: "glide",
		idleStyle: "float",
		idleSpeed: .7,
		armStyle: "spread",
		hitStyle: "tremble",
		defendStyle: "hopBack",
		supportStyle: "sway",
		fxShape: "sphere",
		fxPattern: "orbit",
		fxColor: 0xffc2d4
	},
	// 2026/12/19 改名で名前ハッシュが変わり、核の組み合わせが他キャラと被ったため固定
	"ねぎとろ巻き坊や": {
		signatureMotion: "roll",
		flavor: "corkscrew",
		idleStyle: "spinSlow",
		hitStyle: "spin",
		fxShape: "torus",
		fxPattern: "spiral"
	},
	"冷凍庫の番人": {
		signatureMotion: "bolt",
		flavor: "spinTwirl",
		idleStyle: "tremble",
		hitStyle: "shake",
		fxShape: "octa",
		fxPattern: "rain"
	},
	"虹色わたあめおばけ": {
		skillMotion: "jump",
		signatureMotion: "wobble",
		flavor: "riseTwist",
		idleStyle: "spinSlow",
		hitStyle: "spin",
		fxShape: "torus",
		fxPattern: "spiral",
		fxColor: 0xc39bff
	}
};
/* ---------------------------------------------------------
桜餅専用モーション (2026/12/13 作り直し)
味方全体バフ「みんな応援！」の専用演出は別作業のため、ここでは
通常攻撃・攻撃技・待機・被弾・防御・勝利だけを扱う。
蒸したての桜餅らしく「ぷるん」と潰れて伸び、葉スカート・塩漬けの花・
巾着が少し遅れて追いかける。腕はA案の涙型を基準姿勢
から動かし、汎用モーションの固定角度で上書きしない。
攻撃の長さ・当たる瞬間・数値は変えない。数値はすべてここに置く。
--------------------------------------------------------- */
const SAKURAMOCHI_MOTION = {
	// 通常攻撃・攻撃技: 溜めで潰れる→当たる瞬間に伸びて押し出す→
	// 余韻でぷるんと2回揺れて収まる。strike は wobble の 0.625 と一致させる
	attack: {
		strike: .625,
		windupEnd: .34,
		settleWobbles: 2.2,
		crouchSquashY: .12,
		crouchSpreadXZ: .07,
		crouchSink: .05,
		// 2026/12/18: 25%表示でも支援技と混ざらないよう、前傾と腕の押し出しを強める
		stretchY: .17,
		stretchXZ: .07,
		lean: .22,
		hop: .13,
		armWindup: .55,
		armStrike: 1.7,
		armSpread: .5,
		armAsymmetry: .16,
		headLag: .1,
		flowerLag: .2,
		pouchSwing: .3,
		skirtFlare: .045,
		flowerOpen: .12,
		expression: "angry",
		expressionFrom: .3,
		expressionTo: .86
	},
	// 待機: 店の待機と同じ「もちっと弾む」周期に寄せ、塩漬けの花と
	// 巾着は位相をずらして遅らせる。腕は垂れた基準姿勢のまま小さく揺れる
	idle: {
		speed: 2.2,
		squashY: .055,
		squashXZ: .034,
		hop: .035,
		tilt: .045,
		tiltPeriodSec: 8,
		tiltFromSec: 5.4,
		tiltLengthSec: 2,
		armSwing: .09,
		armForward: .05,
		flowerLagPhase: .9,
		flowerSwing: .085,
		pouchLagPhase: .55,
		pouchSwing: .06,
		skirtFlare: .012
	},
	// 被弾: 跳ねて逃げるのではなく、ぷるんと潰れて後ろへ押され、
	// 腕は顔の前へすぼめ、塩漬けの花が遅れて揺れる
	hit: {
		squashY: .15,
		spreadXZ: .08,
		recoil: .16,
		leanBack: .14,
		wobbles: 2.6,
		armCover: 1.25,
		armInward: .3,
		flowerLag: .24,
		pouchSwing: .34,
		skirtFlare: .05,
		// 採点91点: 潰れると開き目が点になって読めないため、山では
		// 閉じ線にして悲の眉・口と合わせ、収まってから悲の開き目に戻す
		expression: "sad",
		closedFrom: .08,
		closedTo: .72
	},
	// 防御: 葉スカートを広げて低く構え、腕を体の前でそろえ、
	// 塩漬けの花は少し閉じる向きに沈む
	defend: {
		sink: .07,
		squashY: .1,
		spreadXZ: .07,
		lean: .1,
		armGuard: 1.35,
		armInward: .34,
		skirtFlare: .07,
		flowerDip: .08,
		pouchTuck: .1,
		expression: "angry"
	},
	// 勝利: 汎用の2回ジャンプに、着地の潰れと花びら・蒸気を重ねる
	victory: {
		squashY: .13,
		spreadXZ: .08,
		armRaise: 2.55,
		armSpread: .42,
		flowerLag: .22,
		pouchSwing: .3,
		skirtFlare: .05,
		expression: "joy"
	},
	// 演出: 花びら(平たい楕円)と蒸気(柔らかい玉)だけ。粒の上限は合計16
	fx: {
		petalCount: 9,
		steamCount: 5,
		durationMs: 780,
		petalColors: [
			0xff8fab,
			0xff6f9c,
			0xffc2d4
		],
		steamColor: 0xfff6ea,
		petalRadius: .08,
		steamRadius: .08,
		spread: 1.15,
		rise: .34,
		// 採点91点: 花びらが顔に重ならないよう、外側の低い軌道だけを通す。
		// 顔(目 y約0.94)より下で広がり、正面側へは寄せない
		petalStartRadius: .58,
		petalBaseY: .26,
		petalStepY: .07,
		petalFrontOffset: .05,
		steamStartRadius: .5,
		steamBaseY: .3,
		steamRise: .4
	}
};
/** 桜餅かどうか。モデル側の印を優先し、プロファイル名でも拾う */
function isSakuramochiMesh(mesh, profile) {
	if (!mesh) return false;
	if (mesh.userData && mesh.userData.isDrawnAllyModel) return false;
	if (mesh.userData && mesh.userData.isSakuramochi) return true;
	const p = profile || mesh.userData && mesh.userData.characterMotionProfile;
	return !!(p && p.name === "桜餅");
}
/** 0〜1 のなめらかな山。両端で0になるので元の姿勢へぴったり戻る */
function sakuramochiEnvelope(t) {
	const x = Math.max(0, Math.min(1, t));
	return Math.sin(x * Math.PI);
}
/**
* 桜餅のポーズ量を時刻だけで決める純粋関数。
* kind: attack / hit / defend / victory。t は 0〜1。
* 返り値はすべて「基準姿勢からの差分」で、t=0 と t=1 では0に戻る
* (victory の armRaise だけは汎用勝利ポーズの arm 量に掛けて使う)。
*/
function sakuramochiMotionPose(kind, t, strikeOverride) {
	const x = Math.max(0, Math.min(1, t));
	const env = sakuramochiEnvelope(x);
	const pose = {
		squashY: 0,
		spreadXZ: 0,
		sink: 0,
		hop: 0,
		lean: 0,
		tilt: 0,
		armRaise: 0,
		armSpread: 0,
		armPump: 0,
		headLag: 0,
		flowerLag: 0,
		pouchSwing: 0,
		skirtFlare: 0,
		flowerOpen: 0,
		expression: "normal",
		closedEyes: false
	};
	if (kind === "attack") {
		const A = {
			...SAKURAMOCHI_MOTION.attack,
			strike: typeof strikeOverride === "number" && strikeOverride > .1 && strikeOverride < .95 ? strikeOverride : SAKURAMOCHI_MOTION.attack.strike
		};
		// 溜め: 当たる瞬間の少し前まで潰れていく
		const crouch = x < A.strike ? Math.sin(Math.min(1, x / A.windupEnd) * Math.PI * .5) * (1 - Math.max(0, (x - A.windupEnd) / Math.max(.01, A.strike - A.windupEnd)) * .55) : Math.max(0, .45 * (1 - (x - A.strike) / .16));
		// 伸び: 当たる瞬間に山が来る
		const stretch = Math.exp(-Math.pow((x - A.strike) / .11, 2));
		// 余韻: 当たったあと減衰しながらぷるんと揺れる
		const settle = x > A.strike ? Math.sin((x - A.strike) / Math.max(.01, 1 - A.strike) * Math.PI * A.settleWobbles) * Math.pow(1 - (x - A.strike) / Math.max(.01, 1 - A.strike), 1.4) : 0;
		pose.squashY = -A.crouchSquashY * crouch + A.stretchY * stretch + settle * .055;
		pose.spreadXZ = A.crouchSpreadXZ * crouch - A.stretchXZ * stretch - settle * .035;
		pose.sink = A.crouchSink * crouch;
		pose.hop = A.hop * stretch;
		pose.lean = A.lean * stretch - A.lean * .45 * crouch;
		pose.tilt = settle * .05;
		// 腕: 溜めで後ろへ引き、当たる瞬間に両腕を前へ押し出す。
		// 右腕(巾着側)は少し遅らせて左右対称にしない
		pose.armRaise = -A.armWindup * crouch + A.armStrike * stretch + settle * .18;
		pose.armSpread = A.armSpread * stretch - A.armSpread * .4 * crouch;
		pose.armPump = settle;
		pose.headLag = -A.headLag * crouch + A.headLag * stretch;
		pose.flowerLag = Math.sin(x * Math.PI * 2.2 - .9) * A.flowerLag * env;
		pose.pouchSwing = Math.sin(x * Math.PI * 2.6 - .6) * A.pouchSwing * env;
		pose.skirtFlare = A.skirtFlare * (crouch * .7 + stretch);
		pose.flowerOpen = A.flowerOpen * stretch;
		pose.expression = x >= A.expressionFrom && x <= A.expressionTo ? A.expression : "normal";
	} else if (kind === "hit") {
		const H = SAKURAMOCHI_MOTION.hit;
		const wobble = Math.sin(x * Math.PI * H.wobbles) * Math.pow(1 - x, 1.3);
		pose.squashY = -H.squashY * env + wobble * .05;
		pose.spreadXZ = H.spreadXZ * env - wobble * .03;
		pose.sink = .035 * env;
		pose.lean = -H.leanBack * env;
		pose.tilt = wobble * .07;
		pose.armRaise = H.armCover * env;
		pose.armSpread = -H.armInward * env;
		pose.headLag = -.12 * env;
		pose.flowerLag = Math.sin(x * Math.PI * 3 - 1) * H.flowerLag * env;
		pose.pouchSwing = Math.sin(x * Math.PI * 3.4 - .7) * H.pouchSwing * env;
		pose.skirtFlare = H.skirtFlare * env;
		pose.expression = H.expression;
		pose.closedEyes = x >= H.closedFrom && x <= H.closedTo;
	} else if (kind === "defend") {
		const D = SAKURAMOCHI_MOTION.defend;
		pose.squashY = -D.squashY * env;
		pose.spreadXZ = D.spreadXZ * env;
		pose.sink = D.sink * env;
		pose.lean = D.lean * env;
		pose.armRaise = D.armGuard * env;
		pose.armSpread = -D.armInward * env;
		pose.headLag = .08 * env;
		pose.flowerLag = D.flowerDip * env;
		pose.pouchSwing = -D.pouchTuck * env;
		pose.skirtFlare = D.skirtFlare * env;
		pose.expression = env > .25 ? D.expression : "normal";
	} else if (kind === "victory") {
		const V = SAKURAMOCHI_MOTION.victory;
		const wobble = Math.sin(x * Math.PI * 4) * env;
		pose.squashY = wobble * V.squashY * .6;
		pose.spreadXZ = -wobble * V.spreadXZ * .6;
		pose.armRaise = V.armRaise;
		pose.armSpread = V.armSpread;
		pose.flowerLag = Math.sin(x * Math.PI * 4 - .9) * V.flowerLag * env;
		pose.pouchSwing = Math.sin(x * Math.PI * 4.6 - .6) * V.pouchSwing * env;
		pose.skirtFlare = V.skirtFlare * env;
		pose.flowerOpen = .08 * env;
		pose.expression = V.expression;
	}
	return pose;
}
/** 待機ポーズ(連続時間)。店の待機と同じ周期で、パーツは位相をずらす */
function sakuramochiIdlePose(timeSec, amp = 1) {
	const I = SAKURAMOCHI_MOTION.idle;
	const phase = timeSec * I.speed;
	const bounce = Math.sin(phase);
	const tiltCycle = (timeSec % I.tiltPeriodSec + I.tiltPeriodSec) % I.tiltPeriodSec;
	const tiltDir = Math.floor(timeSec / I.tiltPeriodSec) % 2 === 0 ? 1 : -1;
	const tiltEnv = tiltCycle > I.tiltFromSec && tiltCycle < I.tiltFromSec + I.tiltLengthSec ? Math.sin((tiltCycle - I.tiltFromSec) / I.tiltLengthSec * Math.PI) : 0;
	return {
		squashY: bounce * I.squashY * amp,
		spreadXZ: -bounce * I.squashXZ * amp,
		hop: (.5 + .5 * bounce) * I.hop * amp,
		sink: 0,
		lean: 0,
		tilt: tiltDir * I.tilt * tiltEnv * amp,
		armRaise: I.armForward * amp + Math.sin(phase - .45) * I.armSwing * amp,
		armSpread: Math.sin(phase - .45) * I.armSwing * .7 * amp,
		armPump: 0,
		headLag: tiltDir * .05 * tiltEnv * amp,
		flowerLag: Math.sin(phase - I.flowerLagPhase) * I.flowerSwing * amp,
		pouchSwing: Math.sin(phase - I.pouchLagPhase) * I.pouchSwing * amp,
		skirtFlare: (.5 + .5 * bounce) * I.skirtFlare * amp,
		flowerOpen: 0,
		expression: "normal"
	};
}
window.sakuramochiIdlePose = sakuramochiIdlePose;
window.SAKURAMOCHI_MOTION = SAKURAMOCHI_MOTION;
window.sakuramochiMotionPose = sakuramochiMotionPose;
window.isSakuramochiMesh = isSakuramochiMesh;
/** 桜餅パーツの基準変換を初回だけ控える(積み上がり防止) */
function sakuramochiPartBases(mesh) {
	const ud = mesh.userData || (mesh.userData = {});
	if (ud.sakuramochiPartBases) return ud.sakuramochiPartBases;
	const parts = ud.sakuramochiParts || {
		headGroup: ud.headGroup,
		flowerGroup: ud.flowerGroup,
		pochette: ud.pochette,
		skirt: ud.skirtMesh,
		skirtOutline: null,
		skirtVeins: ud.leafVeinGroup,
		armL: ud.armL,
		armR: ud.armR
	};
	const bases = {};
	Object.keys(parts).forEach((key) => {
		const node = parts[key];
		if (!node || !node.position || !node.rotation || !node.scale) return;
		bases[key] = {
			node,
			px: node.position.x,
			py: node.position.y,
			pz: node.position.z,
			rx: node.rotation.x,
			ry: node.rotation.y,
			rz: node.rotation.z,
			sx: node.scale.x,
			sy: node.scale.y,
			sz: node.scale.z
		};
	});
	ud.sakuramochiPartBases = bases;
	return bases;
}
/** 桜餅パーツを基準姿勢へ戻す */
function resetSakuramochiParts(mesh) {
	if (!mesh || !mesh.userData || !mesh.userData.sakuramochiPartBases) return;
	const bases = mesh.userData.sakuramochiPartBases;
	Object.keys(bases).forEach((key) => {
		const b = bases[key];
		b.node.position.set(b.px, b.py, b.pz);
		b.node.rotation.set(b.rx, b.ry, b.rz);
		b.node.scale.set(b.sx, b.sy, b.sz);
	});
	if (mesh.userData.sakuramochiExpressionActive && typeof mesh.userData.setExpression === "function") {
		mesh.userData.setExpression("normal");
	}
	mesh.userData.sakuramochiExpressionActive = false;
	if (mesh.userData.sakuramochiClosedEyesActive && typeof mesh.userData.setBlink === "function") {
		mesh.userData.setBlink(false);
	}
	mesh.userData.sakuramochiClosedEyesActive = false;
	// loop56: バフで花が開いたままのリセット(攻撃終わり等)で、花だけ
	// 基準へ二値で閉じて次の待機で開き直していた。開き具合(blend)を保つ。
	const flowerBlend = mesh.userData.sakuramochiFlowerBlend;
	const flowerBase = bases.flowerGroup;
	if (typeof flowerBlend === "number" && flowerBase) {
		const fs = 1 + (SAKURAMOCHI_BUFF_MOTION.flower.openScale - 1) * flowerBlend;
		flowerBase.node.scale.set(flowerBase.sx * fs, flowerBase.sy * fs, flowerBase.sz * fs);
		(mesh.userData.flowerPetals || []).forEach((pivot) => {
			if (pivot && pivot.rotation && typeof pivot.userData.baseRotationX === "number") {
				pivot.rotation.x = pivot.userData.baseRotationX + SAKURAMOCHI_BUFF_MOTION.flower.petalSpread * flowerBlend;
			}
		});
	}
}
/**
* ポーズ量を桜餅のパーツへ反映する。毎回基準姿勢から計算するので
* フレームごとに積み上がらない。腕は基準の垂れ角度を保ったまま動かす。
* armScale は勝利ポーズのように外側で量を決める場合の倍率。
*/
function applySakuramochiPartPose(mesh, pose, armScale = 1) {
	if (!mesh || !pose) return;
	const bases = sakuramochiPartBases(mesh);
	const set = (key, fn) => {
		const b = bases[key];
		if (!b) return;
		b.node.position.set(b.px, b.py, b.pz);
		b.node.rotation.set(b.rx, b.ry, b.rz);
		b.node.scale.set(b.sx, b.sy, b.sz);
		fn(b);
	};
	// 腕: 前へ出す量(armRaise)と開く量(armSpread)。右腕は少し遅らせる
	const asym = SAKURAMOCHI_MOTION.attack.armAsymmetry;
	set("armL", (b) => {
		b.node.rotation.x = b.rx - pose.armRaise * armScale;
		b.node.rotation.z = b.rz - pose.armSpread * armScale;
	});
	set("armR", (b) => {
		b.node.rotation.x = b.rx - pose.armRaise * armScale * (1 - asym) + (pose.armPump || 0) * .12;
		b.node.rotation.z = b.rz + pose.armSpread * armScale * (1 - asym * .5);
	});
	set("headGroup", (b) => {
		// 顔だけのグループを直接回すと、後ろへ傾けたときに目・口・頬・眉が
		// 体の中へ食い込む。奥行き補正つきの入口を通す
		const rx = b.rx + (pose.headLag || 0);
		const rz = b.rz + (pose.tilt || 0) * .6;
		if (typeof mesh.userData.setSakuramochiHeadTilt === "function") {
			mesh.userData.setSakuramochiHeadTilt(rx, rz);
		} else {
			b.node.rotation.x = rx;
			b.node.rotation.z = rz;
		}
	});
	set("flowerGroup", (b) => {
		// バフ中は塩漬けの花を開いたままにする(待機ポーズの flowerOpen:0 で閉じない)
		// loop56: loop53 の寄せ(blend)を待機ポーズが二値で上書きし、
		// 花の大きさ1↔1.22・花びら+0.38が開始/終了で跳んでいた。
		const flowerBlend = mesh.userData && typeof mesh.userData.sakuramochiFlowerBlend === "number" ? mesh.userData.sakuramochiFlowerBlend : mesh.userData && mesh.userData.sakuramochiBuffFlowerOpen ? 1 : 0;
		const buffOpen = (SAKURAMOCHI_BUFF_MOTION.flower.openScale - 1) * flowerBlend;
		const open = 1 + Math.max(pose.flowerOpen || 0, buffOpen);
		b.node.scale.set(b.sx * open, b.sy * open, b.sz * open);
		b.node.rotation.z = b.rz + (pose.flowerLag || 0);
		b.node.rotation.x = b.rx + (pose.flowerLag || 0) * .35 - (pose.flowerOpen || 0) * .6;
		// 花びらも少し開く。基準の丸まりから外へ倒す
		(mesh.userData && mesh.userData.flowerPetals || []).forEach((pivot) => {
			if (pivot && pivot.rotation && typeof pivot.userData.baseRotationX === "number") {
				const buffSpread = SAKURAMOCHI_BUFF_MOTION.flower.petalSpread * flowerBlend;
				pivot.rotation.x = pivot.userData.baseRotationX + Math.max((pose.flowerOpen || 0) * 2.2, buffSpread);
			}
		});
	});
	set("pochette", (b) => {
		b.node.rotation.z = b.rz + (pose.pouchSwing || 0) * .55;
		b.node.rotation.x = b.rx + (pose.pouchSwing || 0) * .3;
		b.node.position.y = b.py + Math.abs(pose.pouchSwing || 0) * .03;
	});
	// 葉スカート: 蒸気に反応して裾がふわりと広がる(輪郭も一緒に)
	const flare = 1 + (pose.skirtFlare || 0);
	set("skirt", (b) => {
		b.node.scale.set(b.sx * flare, b.sy, b.sz * flare);
	});
	set("skirtOutline", (b) => {
		b.node.scale.set(b.sx * flare, b.sy, b.sz * flare);
	});
	// 葉脈もスカートと一緒に広げる。置いていくと広がった表面に埋まって
	// 「ツルッとした緑の浮き輪」になる (採点91点の最大減点)
	set("skirtVeins", (b) => {
		b.node.scale.set(b.sx * flare, b.sy, b.sz * flare);
	});
	// 表情: 専用モーション中だけ切り替え、終わったら通常へ戻す。
	// 待機ポーズ(通常)では、場面側が setExpressionFor で保持している
	// 表情(味方が倒れたときの悲など)を上書きしない
	// 味方が倒れている間は、行動で表情が切り替わっても待機で悲へ戻す
	if (pose.expression === "normal" && !mesh.userData.battleEndSettled && mesh.userData.sakuramochiAllyDownSeen && mesh.userData.expression !== "sad" && typeof mesh.userData.setExpressionFor === "function") {
		mesh.userData.setExpressionFor("sad", 60 * 60 * 1e3);
	}
	const expressionHeld = (mesh.userData.sakuramochiExpressionHoldUntil || 0) > (typeof performance !== "undefined" ? performance.now() : Date.now());
	if (pose.expression && typeof mesh.userData.setExpression === "function") {
		if (pose.expression === "normal" && expressionHeld) {
			mesh.userData.sakuramochiExpressionActive = false;
		} else {
			if (mesh.userData.expression !== pose.expression) {
				mesh.userData.setExpression(pose.expression);
			}
			mesh.userData.sakuramochiExpressionActive = pose.expression !== "normal";
		}
	}
	// 悲しい場面では巾着を握るように右腕を巾着へ寄せる
	// (待機で悲を保持しているときだけ。被弾のすぼめとは重ねない)
	// loop56: 寄せ(-0.55/-0.3)が悲の入り切りで二値に跳んでいた。
	// 常駐表示として経過時間で寄せ、保持中の姿勢は従来どおり。
	const sadGrip = residentBlend(mesh, "_sakuramochiSadGripBlend", pose.expression === "normal" && expressionHeld && mesh.userData.expression === "sad" ? 1 : 0, 8);
	if (sadGrip > 0 && bases.armR) {
		const b = bases.armR;
		// 待機ポーズの腕角度から握る姿勢へ混ぜる(寄せ始めで跳ばない)
		b.node.rotation.x += (b.rx - .55 - b.node.rotation.x) * sadGrip;
		b.node.rotation.z += (b.rz - .3 - b.node.rotation.z) * sadGrip;
	}
	if (typeof pose.closedEyes === "boolean" && typeof mesh.userData.setBlink === "function") {
		// 共通まばたきが閉じ目を残していても、ポーズ側の指定へ毎回そろえる
		mesh.userData.setBlink(pose.closedEyes);
		mesh.userData.sakuramochiClosedEyesActive = pose.closedEyes;
	}
}
window.applySakuramochiPartPose = applySakuramochiPartPose;
window.resetSakuramochiParts = resetSakuramochiParts;
/**
* 桜餅の攻撃演出: 花びらと蒸気が当たる瞬間にふわりと広がる。
* 粒は合計16個以内。失敗してもダメージ処理には影響しない。
*/
function spawnSakuramochiPetalFX(mesh, targetMesh, countScale = 1) {
	const bScene = typeof window !== "undefined" ? window.battleScene : null;
	if (!mesh || !bScene || typeof THREE === "undefined") return;
	const F = SAKURAMOCHI_MOTION.fx;
	const origin = targetMesh && targetMesh.position ? targetMesh.position : mesh.position;
	const group = markBattleTransient(new THREE.Group());
	const items = [];
	const petalN = Math.max(1, Math.round(F.petalCount * countScale));
	for (let i = 0; i < petalN; i++) {
		const petal = new THREE.Mesh(new THREE.SphereGeometry(F.petalRadius, 12, 8), new THREE.MeshBasicMaterial({
			color: F.petalColors[i % F.petalColors.length],
			transparent: true,
			opacity: .95,
			depthWrite: false
		}));
		petal.scale.set(1, .45, .7);
		const angle = i / petalN * Math.PI * 2;
		petal.position.set(Math.cos(angle) * F.petalStartRadius, F.petalBaseY + i % 3 * F.petalStepY, Math.sin(angle) * F.petalStartRadius + F.petalFrontOffset);
		group.add(petal);
		items.push({
			node: petal,
			angle,
			kind: "petal",
			phase: i * .8
		});
	}
	const steamN = Math.max(1, Math.round(F.steamCount * countScale));
	for (let i = 0; i < steamN; i++) {
		const puff = new THREE.Mesh(new THREE.SphereGeometry(F.steamRadius, 10, 8), new THREE.MeshBasicMaterial({
			color: F.steamColor,
			transparent: true,
			opacity: .35,
			depthWrite: false
		}));
		const angle = i / steamN * Math.PI * 2 + .4;
		puff.position.set(Math.cos(angle) * F.steamStartRadius, F.steamBaseY + i % 2 * .08, Math.sin(angle) * F.steamStartRadius - .1);
		group.add(puff);
		items.push({
			node: puff,
			angle,
			kind: "steam",
			phase: i * 1.1
		});
	}
	group.position.copy(origin);
	bScene.add(group);
	const start = battleNow();
	const battleAtPetal = window.battleState;
	(function animateSakuramochiFX() {
		const t = Math.min(1, (battleNow() - start) / F.durationMs);
		items.forEach((it) => {
			if (it.kind === "petal") {
				const r = F.petalStartRadius + t * F.spread;
				it.node.position.x = Math.cos(it.angle + t * 1.8) * r;
				it.node.position.z = Math.sin(it.angle + t * 1.8) * r * .8 + F.petalFrontOffset;
				it.node.position.y = F.petalBaseY + Math.round(it.phase / .8) % 3 * F.petalStepY + Math.sin(t * Math.PI) * F.rise + Math.sin(t * Math.PI * 3 + it.phase) * .04;
				it.node.rotation.z = t * 4 + it.phase;
				it.node.rotation.x = Math.sin(t * Math.PI * 2 + it.phase) * .8;
				it.node.material.opacity = .95 * (1 - t * t);
			} else {
				const r = F.steamStartRadius + t * .35;
				it.node.position.x = Math.cos(it.angle + t * 1.2) * r;
				it.node.position.z = Math.sin(it.angle + t * 1.2) * r * .8 - .1;
				it.node.position.y = F.steamBaseY + t * F.steamRise;
				const grow = .7 + t * 1.1;
				it.node.scale.set(grow, grow * .8, grow);
				it.node.material.opacity = .35 * Math.sin(Math.min(1, t * 1.15) * Math.PI);
			}
		});
		// loop55: 戦闘終了で仮想時計が止まると t が1へ届かず rAF が残り続けていた
		if (t >= 1 || battleAtPetal && window.battleState !== battleAtPetal) {
			try {
				bScene.remove(group);
				const disposeFn = window.disposeModel;
				if (disposeFn) disposeFn(group);
			} catch (e) {}
			return;
		}
		requestAnimationFrame(animateSakuramochiFX);
	})();
}
window.spawnSakuramochiPetalFX = spawnSakuramochiPetalFX;
function hashCharacterMotionKey(key) {
	let h = 0x811c9dc5;
	for (let i = 0; i < key.length; i++) {
		h ^= key.charCodeAt(i);
		h = Math.imul(h, 16777619);
	}
	return (h >>> 0) % 1e5;
}
function classifyCharacterMotionFamily(name) {
	for (const fam of CHARACTER_MOTION_FAMILIES) {
		if (fam.match.test(name)) return fam;
	}
	return CHARACTER_MOTION_DEFAULT_FAMILY;
}
/** ENEMY_TYPES の並びで、同じ系統の中で何番目か。系統内の回転に使う */
function characterMotionFamilyIndex(name, typeIndex) {
	const fam = classifyCharacterMotionFamily(name);
	const types = typeof window !== "undefined" && Array.isArray(window.ENEMY_TYPES) ? window.ENEMY_TYPES : [];
	if (typeIndex >= 0 && types.length > 0) {
		let count = 0;
		for (let i = 0; i < typeIndex && i < types.length; i++) {
			if (types[i] && classifyCharacterMotionFamily(String(types[i].name || "")).label === fam.label) count++;
		}
		return count;
	}
	return hashCharacterMotionKey(name) % 24;
}
/** mesh / fighter / 敵オブジェクト / 種族定義 / 名前文字列のどれからでも、キャラの同一性を取り出す */
function resolveCharacterMotionIdentity(input) {
	let name = "";
	let element = "";
	let color = null;
	let typeIndex = -1;
	let evolved = false;
	let drawn = false;
	if (typeof input === "string") {
		name = input;
	} else if (input && typeof input === "object") {
		const ud = input.userData;
		let f = null;
		if (ud && typeof ud === "object") {
			if (typeof ud.motionCharacterName === "string" && ud.motionCharacterName) name = ud.motionCharacterName;
			if (typeof ud.enemyTypeIdx === "number") typeIndex = ud.enemyTypeIdx;
			if (ud.isDrawnAllyModel) drawn = true;
			if (ud.fighter) f = ud.fighter;
			if (!name && typeof ud.bossName === "string" && ud.bossName) name = ud.bossName;
		}
		if (!f) f = input;
		if (f && typeof f === "object") {
			if (f.isTrainer) {
				const form = typeof f.form === "string" ? f.form : "human";
				name = form === "slime" ? "いちごスライム" : form === "golem" ? "干し柿ゴーレム" : form === "ghost" ? "大福おばけ" : "主人公";
				element = "light";
			}
			const tr = f.typeRef;
			if (tr && typeof tr.name === "string" && tr.name && !f.isTrainer) {
				evolved = !!f.evolved;
				name = evolved && typeof tr.evolvedName === "string" && tr.evolvedName ? tr.evolvedName : tr.name;
				if (typeof tr.element === "string") element = tr.element;
				if (typeof tr.color === "number") color = tr.color;
				const dv = tr.drawnVisual;
				if (dv && typeof dv === "object") {
					drawn = true;
					if (typeof dv.primaryColor === "number") color = dv.primaryColor;
					if (typeof dv.primaryElement === "string") element = dv.primaryElement;
				}
			} else if (f.type && typeof f.type.name === "string" && f.type.name) {
				if (!name) name = f.type.name;
				if (typeof f.type.element === "string") element = f.type.element;
				if (typeof f.type.color === "number") color = f.type.color;
			} else if (!name && typeof f.name === "string" && f.name) {
				name = f.name;
			}
			if (f.isDrawnAlly) drawn = true;
			if (!element && typeof f.element === "string") element = f.element;
			if (color === null && typeof f.color === "number") color = f.color;
			if (typeof f.enemyTypeIdx === "number") typeIndex = f.enemyTypeIdx;
			if (typeof f.typeName === "string" && f.typeName && (!tr || !tr.name)) name = f.typeName;
			if (f.model && typeof f.model.typeName === "string" && f.model.typeName) name = f.model.typeName;
		}
	}
	const types = typeof window !== "undefined" && Array.isArray(window.ENEMY_TYPES) ? window.ENEMY_TYPES : [];
	if (!drawn && types.length > 0) {
		if (typeIndex < 0 && name) {
			const byName = types.findIndex((t) => t && t.name === name);
			if (byName >= 0) typeIndex = byName;
			else {
				const byEvolved = types.findIndex((t) => t && t.evolvedName === name);
				if (byEvolved >= 0) {
					typeIndex = byEvolved;
					evolved = true;
				}
			}
		}
		if (typeIndex >= 0 && types[typeIndex]) {
			const t = types[typeIndex];
			if (!name) name = String(t.name || "");
			if (!element && typeof t.element === "string") element = t.element;
			if (color === null && typeof t.color === "number") color = t.color;
		}
	}
	// 2026/12/23 最終点検: EXボス「怒りの〜」は素の種族と同じ待機・
	// 被弾・防御プロファイルにする(表示名・記録名は変えない)。
	if (!drawn && name.startsWith("怒りの")) {
		const baseName = name.replace(/^怒りの/, "");
		const baseIdx = types.findIndex((t) => t && t.name === baseName);
		if (baseIdx >= 0) {
			name = baseName;
			if (typeIndex < 0) typeIndex = baseIdx;
		}
	}
	if (!name) name = "なかま";
	// 同名でも色・属性が違えば別プロファイルにする
	const key = drawn ? `drawn:${name}:${element || "light"}:${color ?? "none"}` : name;
	return {
		key,
		name,
		element: element || "light",
		color,
		typeIndex: drawn ? -1 : typeIndex,
		evolved,
		drawn
	};
}
const characterMotionProfileCache = new Map();
function getCharacterMotionProfile(input) {
	const id = resolveCharacterMotionIdentity(input);
	const cached = characterMotionProfileCache.get(id.key);
	if (cached) return cached;
	const fam = classifyCharacterMotionFamily(id.name);
	const famIdx = characterMotionFamilyIndex(id.name, id.typeIndex);
	const seed = id.typeIndex >= 0 ? id.typeIndex * 3 + (id.evolved ? 7 : 0) : hashCharacterMotionKey(id.key);
	const pick = (arr, stride, offset) => arr[Math.abs(famIdx * stride + offset) % arr.length];
	// 2026/12/13 点検: 系統内の順番だけで選ぶと、進化前後が同じ組み合わせになり、
	// 腕・被弾・防御・支援も一部の型しか使われなかった。得意な動きは系統の
	// 並びで固定し、それ以外は名前・種族番号・進化の有無から決める。
	// これで同じキャラは敵でも味方でも同じで、別キャラ・進化形とは差が付く。
	const variantSeed = hashCharacterMotionKey(id.key) + (id.typeIndex >= 0 ? id.typeIndex * 131 : 0) + (id.evolved ? 7919 : 0);
	const pickVariant = (arr, multiplier, offset) => arr[Math.abs(variantSeed * multiplier + offset) % arr.length];
	const elementColor = ELEMENT_EFFECT_COLORS[id.element] || 0xffe066;
	let fxColor = elementColor;
	if (typeof id.color === "number") {
		// キャラの色を主役にしつつ、属性の色も少し混ぜて属性が読めるようにする
		const c = new THREE.Color(id.color);
		c.lerp(new THREE.Color(elementColor), .35);
		fxColor = c.getHex();
	} else {
		const palette = [
			0xff8f6a,
			7327976,
			0xffd36e,
			0x9be15d,
			0xc39bff,
			0xff9fca,
			8052931,
			0xffb03a
		];
		fxColor = palette[seed % palette.length];
	}
	const profile = {
		key: id.key,
		name: id.name,
		family: fam.label,
		signatureMotion: pick(fam.signatures, 1, 0),
		skillMotion: pick(fam.signatures, 1, 2),
		flavor: pickVariant(fam.flavors, 17, famIdx),
		flavorAmp: .78 + seed * 29 % 45 / 100,
		flavorFreq: 1 + seed * 17 % 5,
		spinDir: seed % 2 === 0 ? 1 : -1,
		armStyle: pickVariant(CHARACTER_MOTION_ARM_STYLES, 37, 1),
		idleStyle: pickVariant(fam.idles, 29, famIdx * 2 + 1),
		idleSpeed: .75 + seed * 23 % 70 / 100,
		idleAmp: .7 + seed * 31 % 60 / 100,
		idlePhase: seed * 37 % 628 / 100,
		hitStyle: pickVariant(CHARACTER_MOTION_HIT_STYLES, 43, 2),
		hitAmp: .7 + seed * 41 % 60 / 100,
		defendStyle: pickVariant(CHARACTER_MOTION_DEFEND_STYLES, 47, 0),
		supportStyle: pickVariant(CHARACTER_MOTION_SUPPORT_STYLES, 53, 1),
		fxShape: pickVariant(fam.fxShapes, 59, 0),
		fxPattern: pickVariant(fam.fxPatterns, 61, 1),
		fxColor,
		fxCountMult: .75 + seed * 13 % 60 / 100,
		fxSpeed: .8 + seed * 19 % 50 / 100,
		fxSpin: (seed % 2 === 0 ? 1 : -1) * (.6 + seed * 7 % 40 / 100),
		boltShape: pickVariant(CHARACTER_MOTION_BOLT_SHAPES, 67, 1),
		boltArc: .12 + seed * 11 % 35 / 100,
		slashAngle: seed * 43 % 180 / 180 * Math.PI - Math.PI / 2,
		swingSharp: false
	};
	const override = id.drawn ? undefined : CHARACTER_MOTION_OVERRIDES[id.name];
	if (override) Object.assign(profile, override);
	characterMotionProfileCache.set(id.key, profile);
	return profile;
}
/** 通常攻撃でそのキャラが使う動き。敵でも味方でも同じになる */
function resolveCharacterNormalMotion(input) {
	return getCharacterMotionProfile(input).signatureMotion;
}
/**
* ボスの行動ごとの動き (2026/12/21 ユーザー要望「戦闘モーションいっぱい
* あって本当にボスと戦ってるのがいい」)。
* 従来は ultimateMotion を持つボスは通常攻撃もとくぎも必殺と同じ
* style+武器召喚で、signatureMotion が使われていなかった。
* ここで通常=得意な動き / とくぎ=skillMotion / 必殺=ultimate の style
* と分け、キャラごとに違う動きにする。ファイター系は拳のみ
* (slash/thrust/bolt へは寄せない)。攻撃時間・当たる瞬間は呼び出し側が
* meta.timingMotion で従来の style の値を保持するので変えない。
*/
const BOSS_SKILL_MOTION_POOL = [
	"spin",
	"jump",
	"wobble",
	"roll",
	"headbutt",
	"doubleSlap",
	"claw",
	"slap",
	"bodyslam",
	"normal"
];
function resolveBossActionMotion(enemyType, action) {
	const ultKey = enemyType && typeof enemyType.ultimateMotion === "string" ? enemyType.ultimateMotion : "";
	const ultStyle = ultKey === "breath" ? "breath" : ultKey && ULTIMATE_WEAPON_CONFIGS[ultKey] ? ULTIMATE_WEAPON_CONFIGS[ultKey].style : "bodyslam";
	if (action === "ultimate") return ultStyle;
	const rawName = enemyType && typeof enemyType.name === "string" ? enemyType.name : "";
	const baseName = rawName.replace(/^怒りの/, "");
	const profile = getCharacterMotionProfile(baseName !== rawName ? {
		...enemyType,
		name: baseName
	} : enemyType);
	const isFighter = /ブリトーファイター|まるパンファイター|バーガーファイター/.test(baseName);
	if (action === "normal") {
		const sig = profile.signatureMotion;
		// bolt は弾の着弾時刻が固定のため、時間保持の対象外にして揺れへ寄せる
		if (sig === "bolt" && ultStyle !== "breath") return "wobble";
		// 得意な動きが必殺のstyleと同じボス(羊羹=slash等)は、通常を別の
		// 動きへ寄せて通常/とくぎ/必殺を3種類に分ける(必殺は武器召喚+ため)。
		if (sig === ultStyle) {
			const bannedN = isFighter ? [
				"slash",
				"thrust",
				"bolt"
			] : ["bolt"];
			const seedN = hashCharacterMotionKey(baseName || profile.name);
			for (let i = 0; i < BOSS_SKILL_MOTION_POOL.length; i++) {
				const cand = BOSS_SKILL_MOTION_POOL[(seedN + i * 3) % BOSS_SKILL_MOTION_POOL.length];
				if (cand !== ultStyle && cand !== profile.skillMotion && !bannedN.includes(cand)) return cand;
			}
		}
		return sig;
	}
	let motion = profile.skillMotion || "spin";
	const banned = isFighter ? [
		"slash",
		"thrust",
		"bolt"
	] : ["bolt"];
	// 2026/12/24 修正(リリース前チェック6周目): 通常が代替プールへ回るボス
	// (キーンとひめ等)は、とくぎの代替選択が通常と同じ動きを選ぶことがあった。
	// 確定した通常の動きも避けて、通常/とくぎ/必殺を3種類に分ける。
	const normalMotion = resolveBossActionMotion(enemyType, "normal");
	if (motion === profile.signatureMotion || motion === ultStyle || motion === normalMotion || banned.includes(motion)) {
		const seed = hashCharacterMotionKey(baseName || profile.name);
		for (let i = 0; i < BOSS_SKILL_MOTION_POOL.length; i++) {
			const cand = BOSS_SKILL_MOTION_POOL[(seed + i) % BOSS_SKILL_MOTION_POOL.length];
			if (cand !== profile.signatureMotion && cand !== ultStyle && cand !== normalMotion && !banned.includes(cand)) {
				motion = cand;
				break;
			}
		}
	}
	if (isFighter && banned.includes(motion)) motion = "doubleSlap";
	return motion;
}
const ELEMENT_ATTACK_MOTIONS = {
	fire: "spin",
	water: "jump",
	nature: "jump",
	dark: "spin",
	light: "spin"
};
/**
* 属性攻撃・技指定モーションをキャラに合わせて解決する。
* 2026/12/16 委任判断: おこげ龍は属性攻撃でも回転させない。
* 火・闇・光の旧spinは爪(dragonClaw、1450ms・着弾0.6)、
* 水・自然の旧jumpは咆哮(dragonRoar、1350ms・着弾0.85)へ寄せる。
* どちらも置き換え前と長さ・当たる瞬間・音の比率が同一なので、
* 呼び出し側のダメージ時刻とカメラの寄り方は変えない。
* ブレス・斬撃など技に合う指定モーションはそのまま使う。
*/
function resolveCharacterElementMotion(input, element, fallbackMotion) {
	const generic = fallbackMotion || ELEMENT_ATTACK_MOTIONS[String(element || "")] || "normal";
	const id = resolveCharacterMotionIdentity(input);
	if (!id.drawn && (id.name === "おこげ龍" || id.name === "飴の大龍")) {
		if (generic === "spin") return "dragonClaw";
		if (generic === "jump") return "dragonRoar";
	}
	return generic;
}
/** mesh に付いているプロファイルを返す。無ければ同一性から作って mesh に覚えさせる */
function characterMotionProfileForMesh(mesh) {
	if (mesh && mesh.userData && mesh.userData.characterMotionProfile) return mesh.userData.characterMotionProfile;
	const profile = getCharacterMotionProfile(mesh);
	if (mesh && mesh.userData) mesh.userData.characterMotionProfile = profile;
	return profile;
}
window.getCharacterMotionProfile = getCharacterMotionProfile;
window.resolveCharacterNormalMotion = resolveCharacterNormalMotion;
window.resolveBossActionMotion = resolveBossActionMotion;
window.resolveCharacterElementMotion = resolveCharacterElementMotion;
window.characterMotionProfileForMesh = characterMotionProfileForMesh;
window.resolveCharacterMotionIdentity = resolveCharacterMotionIdentity;
/** 常時武器(右手の剣・槍など)をパーツとして登録する。腕の登録より後に武器が付くことがあるため、後からでも拾えるようにする */
function claimWeaponPart(mesh, parts) {
	const ud = mesh.userData || {};
	const add = (node, role) => {
		if (!node || !node.isObject3D) return;
		if (parts.some((p) => p.node === node)) return;
		parts.push({
			node,
			role,
			baseX: node.rotation.x,
			baseY: node.rotation.y,
			baseZ: node.rotation.z,
			basePosX: node.position.x,
			basePosY: node.position.y,
			basePosZ: node.position.z
		});
	};
	if (ud.armR) add(ud.armR, "armR");
	if (ud.armL) add(ud.armL, "armL");
	if (ud.weaponMesh) add(ud.weaponMesh, "weapon");
}
function registerMotionParts(mesh) {
	// 2026/12/14 実機指摘「桜餅の顔が技を使うとなくなる」: 桜餅は専用ポーズ
	// (applySakuramochiPartPose)が体・腕・葉・花・巾着・表情を基準姿勢から
	// 動かす。汎用パーツ振りを重ねると、顔の飾りが top 部品へ付け替えられて
	// 頭と別々に振れ、顔が体へ沈んで消えて見えるため、汎用登録をしない。
	if (mesh && mesh.userData && mesh.userData.isSakuramochi) {
		mesh.userData.motionParts = [];
		return [];
	}
	if (!mesh || typeof THREE === "undefined" || typeof mesh.traverse !== "function") return [];
	if (mesh.userData && Array.isArray(mesh.userData.motionParts)) {
		claimWeaponPart(mesh, mesh.userData.motionParts);
		return mesh.userData.motionParts;
	}
	const parts = [];
	try {
		mesh.updateMatrixWorld(true);
		const modelBox = new THREE.Box3().setFromObject(mesh);
		if (modelBox.isEmpty()) return [];
		const size = modelBox.getSize(new THREE.Vector3());
		const center = modelBox.getCenter(new THREE.Vector3());
		const modelVol = Math.max(1e-6, size.x * size.y * size.z);
		const claimed = new Set();
		const addPart = (node, role) => {
			if (!node || claimed.has(node)) return;
			claimed.add(node);
			parts.push({
				node,
				role,
				baseX: node.rotation.x,
				baseY: node.rotation.y,
				baseZ: node.rotation.z,
				basePosX: node.position.x,
				basePosY: node.position.y,
				basePosZ: node.position.z
			});
		};
		// 既に軸のある部品(主人公モデルなど)はそのまま使う
		const ud = mesh.userData || {};
		if (ud.head && ud.head.isObject3D) addPart(ud.head, "head");
		else if (ud.headGroup && ud.headGroup.isObject3D) addPart(ud.headGroup, "head");
		if (ud.armL && ud.armL.isObject3D) addPart(ud.armL, "armL");
		if (ud.armR && ud.armR.isObject3D) addPart(ud.armR, "armR");
		if (ud.legL && ud.legL.isObject3D) addPart(ud.legL, "legL");
		if (ud.legR && ud.legR.isObject3D) addPart(ud.legR, "legR");
		// 常時武器(右手の剣・槍・ハンマー・杖・ハサミ)は振る対象として登録する
		if (ud.weaponMesh && ud.weaponMesh.isObject3D) addPart(ud.weaponMesh, "weapon");
		const underClaimed = (o) => {
			let p = o;
			while (p) {
				if (claimed.has(p)) return true;
				p = p.parent;
			}
			return false;
		};
		const cands = [];
		// 顔の飾り(目・頬・王冠など)。単独では動かさず、頭(top部品)と一緒に動かす。
		// 2026/12/13 修正: キーンとひめのように頭が高い位置にあるモデルでは、目の
		// relY が 0.9 を超え relZ も小さいため除外条件をすり抜け、目だけが top 部品
		// として頭と別々に振れて「目と体がずれる」見た目になっていた。
		const faceDecor = [];
		let largest = null;
		let largestVol = 0;
		mesh.traverse((o) => {
			if (!o || !o.isMesh || !o.geometry) return;
			if (underClaimed(o)) return;
			const nm = String(o.name || "");
			if (/icon|shield|shadow/i.test(nm)) return;
			// loop14: 輪郭・接地影・足元輪を動かす部品として拾わない
			// (輪郭だけ体から離れて振れる見え方になっていた)
			const ou = o.userData || {};
			if (ou.characterOutline || ou.isGroundShadow || ou.isFootAuraRing) return;
			let underDecor = false;
			for (let cur = o.parent; cur; cur = cur.parent) {
				const cu = cur.userData || {};
				if (cu.characterOutline || cu.isGroundShadow || cu.isFootAuraRing) {
					underDecor = true;
					break;
				}
				if (cur === mesh) break;
			}
			if (underDecor) return;
			if (ud.defendFrontShield && (o === ud.defendFrontShield || underClaimed(o))) return;
			let b;
			try {
				b = new THREE.Box3().setFromObject(o);
			} catch (e) {
				return;
			}
			if (b.isEmpty()) return;
			const s = b.getSize(new THREE.Vector3());
			const vol = s.x * s.y * s.z;
			if (vol > largestVol) {
				largestVol = vol;
				largest = o;
			}
			const c = b.getCenter(new THREE.Vector3());
			const relY = size.y > 0 ? (c.y - modelBox.min.y) / size.y : .5;
			const relX = size.x > 0 ? (c.x - center.x) / size.x : 0;
			const relZ = size.z > 0 ? (c.z - center.z) / size.z : 0;
			// 顔の飾り(目・頬など): 前面の上部にある小さな部品は単独では動かさない
			// (頭の部品へ付け替えて一緒に動かす。付け先が無ければそのまま置く)
			if (vol / modelVol < .04 && relY > .5 && relZ > .08) {
				faceDecor.push({
					node: o,
					c
				});
				return;
			}
			// 腕のような細長い部品は体積が小さいので、長さでも拾う
			const longest = Math.max(s.x, s.y, s.z);
			if (vol / modelVol > .45) return;
			if (vol / modelVol < .004 && longest < size.y * .22) return;
			let role = "";
			if (relY > .78) role = "top";
			else if (Math.abs(relX) > .3 && relY > .2 && relY < .82) role = relX < 0 ? "sideL" : "sideR";
			else if (relZ < -.28 && relY < .78) role = "back";
			else if (relZ > .3 && relY < .52) role = "front";
			if (!role) return;
			cands.push({
				node: o,
				vol,
				role,
				c
			});
		});
		cands.sort((a, b) => b.vol - a.vol);
		let faceDecorAttached = false;
		for (const cand of cands) {
			if (parts.length >= 8) break;
			if (cand.node === largest) continue;
			// 体に近い側に回転の軸(ピボット)を置いて、部品が根元から振れるようにする
			const parent = cand.node.parent;
			if (!parent || typeof parent.worldToLocal !== "function") {
				addPart(cand.node, cand.role);
				continue;
			}
			const pivot = new THREE.Group();
			const attachWorld = center.clone().lerp(cand.c, .4);
			pivot.position.copy(parent.worldToLocal(attachWorld.clone()));
			parent.add(pivot);
			pivot.attach(cand.node);
			// 頭(top)部品には、頭の範囲内にある顔の飾りを付け替えて一緒に動かす。
			// 範囲は頭の外接箱を少し広げたもの(王冠など頭の少し上の飾りも含める)。
			if (cand.role === "top" && !faceDecorAttached && faceDecor.length) {
				faceDecorAttached = true;
				try {
					const headBox = new THREE.Box3().setFromObject(cand.node);
					// 横と上(王冠・帽子)は広げるが、下はほとんど広げない(胸の宝石などを巻き込まない)
					headBox.min.x -= size.x * .12;
					headBox.max.x += size.x * .12;
					headBox.min.z -= size.z * .12;
					headBox.max.z += size.z * .12;
					headBox.min.y -= size.y * .04;
					headBox.max.y += size.y * .14;
					for (const decor of faceDecor) {
						if (decor.node !== cand.node && headBox.containsPoint(decor.c)) pivot.attach(decor.node);
					}
				} catch (e) {}
			}
			addPart(pivot, cand.role);
		}
	} catch (e) {}
	if (mesh.userData) mesh.userData.motionParts = parts;
	return parts;
}
window.registerMotionParts = registerMotionParts;
/** 3拍子の振り: 構え(-1)→発動(+1)→余韻(0へ収まる)。t=0とt=1で0
*  sharp(2026/12/10 試作): 構えで少し行き過ぎて溜め、振りは加速し、余韻は長く残す。
*  拍の区切り(構え終わり・振り抜き・全体の長さ)は変えないので当たる瞬間は同じ。 */
function motionPartSwing(t, strikeT, sharp = false) {
	const sr = Math.max(.1, Math.min(.9, strikeT));
	const windupEnd = Math.max(.05, sr - .16);
	const strikeEnd = Math.min(.97, sr + .1);
	if (t <= 0 || t >= 1) return 0;
	if (t < windupEnd) {
		const p = t / windupEnd;
		const base = 1 - Math.pow(1 - p, 3);
		// sharp: 途中で少し行き過ぎ(-1.07付近)てから構えに収まる=溜めの張り
		return sharp ? -(base + .07 * Math.sin(p * Math.PI)) : -base;
	}
	if (t < strikeEnd) {
		const p = (t - windupEnd) / (strikeEnd - windupEnd);
		// sharp: 3乗で加速し、振り抜き直前が最速になる
		return sharp ? -1 + 2 * p * p * p : -1 + 2 * p * p;
	}
	const p = (t - strikeEnd) / (1 - strikeEnd);
	// sharp: 減衰を緩めて1往復の余韻を長く残す
	return sharp ? Math.pow(1 - p, .75) * Math.cos(p * Math.PI * 2) : (1 - p) * Math.cos(p * Math.PI * 2.5);
}
/** sharp代表キャラの体の伸び縮み: 構えで沈み、命中で伸び、戻りで弾む。t=1で等倍に戻る */
function sharpBodyPulse(t, strikeT) {
	const sr = Math.max(.1, Math.min(.9, strikeT));
	const windupEnd = Math.max(.05, sr - .16);
	const strikeEnd = Math.min(.97, sr + .06);
	if (t <= 0 || t >= 1) return {
		sy: 1,
		sxz: 1
	};
	if (t < windupEnd) {
		const p = t / windupEnd;
		const e = 1 - Math.pow(1 - p, 3);
		return {
			sy: 1 - .07 * e,
			sxz: 1 + .04 * e
		};
	}
	if (t < strikeEnd) {
		const p = (t - windupEnd) / (strikeEnd - windupEnd);
		const e = p * p * p;
		return {
			sy: .93 + .2 * e,
			sxz: 1.04 - .07 * e
		};
	}
	const q = (t - strikeEnd) / (1 - strikeEnd);
	const d = Math.pow(1 - q, 1.5) * Math.cos(q * Math.PI * 2);
	return {
		sy: 1 + .13 * d,
		sxz: 1 - .03 * d
	};
}
window.sharpBodyPulse = sharpBodyPulse;
/**
* 爆発系の技の体の動き(2026/12/11 追加)。
* 溜め: 圧がたまるように横へ膨らみ、少し沈む。
* 爆発: 当たる瞬間に一気に膨らんで弾ける。
* 反動: 爆発のあと後ろへ押され、潰れてから戻る(自分もダメージを受ける
* 仕様が入っても、被弾のひるみは攻撃モーション中は表示されないため、
* 使用者側の被弾感はこの反動で見せる)。
* recoil は攻撃方向と逆向きの押し戻し量(0〜1)。t=0とt=1では等倍・0に戻る。
* 攻撃時間と当たる瞬間(strikeT)は元のモーションのまま変えない。
*/
function explosionBodyPulse(t, strikeT) {
	const sr = Math.max(.15, Math.min(.9, strikeT));
	if (t <= 0 || t >= 1) return {
		sy: 1,
		sxz: 1,
		recoil: 0,
		charge: 0
	};
	if (t < sr) {
		const p = t / sr;
		const e = p * p;
		// loop50: 震えの charge が着弾瞬間に1→0へ切れ、震えの位置が
		// 最大0.012跳んでいた。着弾へ向けて震えだけ消してつなぐ
		// (膨らみの sy/sxz は従来どおり着弾で連続)。
		const dt = (t - sr) / .055;
		return {
			sy: 1 - .06 * e,
			sxz: 1 + .17 * e,
			recoil: 0,
			charge: p * (1 - Math.exp(-dt * dt))
		};
	}
	const q = (t - sr) / (1 - sr);
	// 溜めの膨らみは爆発の瞬間からなだらかに引く(区切りで跳ばない)
	const swell = Math.exp(-q * 6);
	// 爆発の膨らみ: 直後に最大、すぐ収まる
	const burst = Math.exp(-q * 9) * (1 - Math.exp(-q * 40));
	// 反動: 爆発直後に後ろへ押され、ゆっくり戻る
	const recoil = Math.pow(1 - q, 1.4) * Math.min(1, q * 6);
	// 潰れ: 反動に合わせて沈み、最後に小さく弾む(爆発の瞬間は0から始まる)
	const squash = Math.pow(1 - q, 1.6) * Math.sin(q * Math.PI * 1.2);
	return {
		sy: 1 - .06 * swell + .26 * burst - .13 * squash,
		sxz: 1 + .17 * swell + .3 * burst + .05 * squash,
		recoil,
		charge: 0
	};
}
window.explosionBodyPulse = explosionBodyPulse;
/** 爆発の瞬間の演出: 衝撃波の輪・閃光・火の粉・煙(2026/12/11 追加) */
function spawnExplosionBurstFX(mesh) {
	const bScene = window.battleScene;
	if (!mesh || !bScene) return;
	const fxDensity = typeof window.getEffectDensity === "function" ? window.getEffectDensity() : 1;
	const origin = {
		x: mesh.position.x,
		y: mesh.position.y,
		z: mesh.position.z
	};
	const disposables = [];
	const group = markBattleTransient(new THREE.Group(), true);
	// 衝撃波: 地面を広がる輪
	const ringGeo = new THREE.RingGeometry(.42, .55, 36);
	const ringMat = new THREE.MeshBasicMaterial({
		color: 0xffb03a,
		transparent: true,
		opacity: .9,
		side: THREE.DoubleSide,
		depthWrite: false
	});
	const ring = new THREE.Mesh(ringGeo, ringMat);
	ring.rotation.x = -Math.PI / 2;
	ring.position.set(0, .06, 0);
	group.add(ring);
	disposables.push(ringGeo, ringMat);
	// 閃光: 一瞬だけ膨らむ球
	const flashGeo = new THREE.SphereGeometry(.5, 14, 10);
	const flashMat = new THREE.MeshBasicMaterial({
		color: 0xffe9a8,
		transparent: true,
		opacity: .85,
		depthWrite: false
	});
	const flash = new THREE.Mesh(flashGeo, flashMat);
	flash.position.set(0, .45, 0);
	group.add(flash);
	disposables.push(flashGeo, flashMat);
	// 火の粉: 外へ弾ける粒(上限つき)
	const sparkGeo = new THREE.SphereGeometry(.045, 6, 5);
	const sparkMat = new THREE.MeshBasicMaterial({
		color: 0xff7a2a,
		transparent: true,
		opacity: .95
	});
	disposables.push(sparkGeo, sparkMat);
	const sparks = [];
	const sparkCount = Math.min(18, Math.max(6, Math.round(16 * fxDensity)));
	for (let i = 0; i < sparkCount; i++) {
		const s = new THREE.Mesh(sparkGeo, sparkMat);
		const ang = Math.random() * Math.PI * 2;
		const sp = 1.6 + Math.random() * 1.6;
		s.position.set(0, .4, 0);
		s.userData.vel = {
			x: Math.cos(ang) * sp,
			y: 1.2 + Math.random() * 1.4,
			z: Math.sin(ang) * sp * .7
		};
		s.scale.setScalar(.7 + Math.random() * .7);
		group.add(s);
		sparks.push(s);
	}
	// 煙: 爆発のあとに立ちのぼる灰色の粒(使用者が煤けた感じ)
	const smokeGeo = new THREE.SphereGeometry(.09, 7, 6);
	const smokeMat = new THREE.MeshBasicMaterial({
		color: 9077624,
		transparent: true,
		opacity: .5,
		depthWrite: false
	});
	disposables.push(smokeGeo, smokeMat);
	const smokes = [];
	const smokeCount = Math.min(10, Math.max(4, Math.round(9 * fxDensity)));
	for (let i = 0; i < smokeCount; i++) {
		const s = new THREE.Mesh(smokeGeo, smokeMat);
		s.position.set((Math.random() - .5) * .3, .35 + Math.random() * .2, (Math.random() - .5) * .2);
		s.userData.vel = {
			x: (Math.random() - .5) * .25,
			y: .55 + Math.random() * .35,
			z: (Math.random() - .5) * .15
		};
		s.userData.delay = .08 + Math.random() * .15;
		s.scale.setScalar(.6);
		group.add(s);
		smokes.push(s);
	}
	group.position.set(origin.x, origin.y, origin.z);
	bScene.add(group);
	const startedAt = battleNow();
	const battleAtExplosion = window.battleState;
	let prevExplosionAt = startedAt;
	const DURATION_MS = 620;
	const animate = () => {
		if (!window.battleScene) return;
		const explosionNow = battleNow();
		// loop55: 粒だけ毎フレーム固定1/60秒で進んでいた。仮想時計が止まる
		// ヒットストップ・縦持ち保留でも火の粉と煙が飛び続け、120Hzでは倍速・
		// 30Hzでは半速、倍速設定にも追随しなかった。他の粒子と同じ経過時間基準へ。
		const dt = battleFxStepSeconds(prevExplosionAt, explosionNow);
		prevExplosionAt = explosionNow;
		const t = Math.min(1, (explosionNow - startedAt) / DURATION_MS);
		// 衝撃波は前半で一気に広がって消える
		const ringP = Math.min(1, t / .55);
		const ringScale = .5 + ringP * ringP * 4.6;
		ring.scale.set(ringScale, ringScale, 1);
		ringMat.opacity = .9 * (1 - ringP);
		// 閃光は最初の一瞬だけ
		const flashP = Math.min(1, t / .3);
		flash.scale.setScalar(.4 + flashP * 1.9);
		flashMat.opacity = .85 * (1 - flashP);
		for (const s of sparks) {
			const v = s.userData.vel;
			v.y -= 3.4 * dt;
			s.position.x += v.x * dt;
			s.position.y += v.y * dt;
			s.position.z += v.z * dt;
			if (s.position.y < .03) s.position.y = .03;
		}
		sparkMat.opacity = .95 * (1 - Math.max(0, (t - .45) / .55));
		for (const s of smokes) {
			const local = Math.max(0, t - (s.userData.delay || 0));
			if (local <= 0) continue;
			const v = s.userData.vel;
			s.position.x += v.x * dt;
			s.position.y += v.y * dt;
			s.position.z += v.z * dt;
			s.scale.setScalar(.6 + local * 1.6);
		}
		smokeMat.opacity = .5 * (1 - Math.max(0, (t - .5) / .5));
		// loop55: 戦闘が終わると仮想時計が止まり t が1へ届かず rAF が残り続けていた
		if (t < 1 && !(battleAtExplosion && window.battleState !== battleAtExplosion)) {
			requestAnimationFrame(animate);
			return;
		}
		const parent = group.parent;
		if (parent) parent.remove(group);
		for (const d of disposables) {
			if (d && typeof d.dispose === "function") d.dispose();
		}
	};
	requestAnimationFrame(animate);
}
window.spawnExplosionBurstFX = spawnExplosionBurstFX;
/* ---------------------------------------------------------
ため攻撃・反撃の演出 (2026/12/11 追加)
ため攻撃: ため開始の構え(playChargeStartMotion)→ため中の持続表示
(setChargeGlow: 武器を掲げた構え+光の集まり+脈打つ輪+小さな音)→
解放の一撃(chargeRelease: 当たる瞬間の閃光と伸び)。
反撃: 受け止めて返す短い動き(playCounterMotion)。
どれも攻撃時間・当たる瞬間・数値・カメラは変えない。
--------------------------------------------------------- */
function chargeReleasePulse(t, strikeT) {
	const sr = Math.max(.1, Math.min(.9, strikeT));
	if (t < sr) {
		const p = t / sr;
		// loop50: 溜めの膨らみ(sy0.96/sxz1.06)が着弾瞬間に解放の伸び
		// (sy1.14/sxz0.95)へ1フレームで跳んでいた。解放の山(burst)を
		// 着弾前から同じ幅で立ち上げ、溜め分はその分だけ引いてつなぐ
		// (着弾の姿勢・時刻は従来どおり。震えの swell も着弾で0へ)。
		const dt = (t - sr) / .06;
		const burst = Math.exp(-dt * dt);
		return {
			sy: 1 - .04 * p * p * (1 - burst) + .14 * burst,
			sxz: 1 + .06 * p * p * (1 - burst) - .05 * burst,
			swell: p * (1 - burst)
		};
	}
	const dt = (t - sr) / .06;
	const burst = Math.exp(-dt * dt);
	const settle = Math.max(0, 1 - (t - sr) / Math.max(.05, 1 - sr));
	const bounce = Math.sin(Math.min(1, (t - sr) / Math.max(.05, 1 - sr)) * Math.PI) * .03 * settle;
	return {
		sy: 1 + .14 * burst - bounce,
		sxz: 1 - .05 * burst + bounce * .6,
		swell: 0
	};
}
window.chargeReleasePulse = chargeReleasePulse;
function spawnChargeReleaseFX(mesh, element) {
	const bScene = window.battleScene;
	if (!mesh || !bScene) return;
	const color = element && ELEMENT_EFFECT_COLORS[element] || 0xffe066;
	const group = markBattleTransient(new THREE.Group());
	group.position.copy(mesh.position);
	group.position.y += .55;
	const ring = new THREE.Mesh(new THREE.RingGeometry(.4, .55, 28), new THREE.MeshBasicMaterial({
		color,
		transparent: true,
		opacity: .85,
		side: THREE.DoubleSide,
		depthWrite: false
	}));
	ring.rotation.x = -Math.PI / 2;
	ring.position.y = -.5;
	group.add(ring);
	const flash = new THREE.Mesh(new THREE.SphereGeometry(.34, 14, 10), new THREE.MeshBasicMaterial({
		color: 0xfff6d8,
		transparent: true,
		opacity: .9,
		depthWrite: false
	}));
	group.add(flash);
	const sparks = [];
	for (let i = 0; i < 12; i++) {
		const sp = new THREE.Mesh(new THREE.SphereGeometry(.035, 6, 6), new THREE.MeshBasicMaterial({
			color,
			transparent: true,
			opacity: .95,
			depthWrite: false
		}));
		const a = i / 12 * Math.PI * 2 + Math.random() * .4;
		sp.userData.vx = Math.cos(a) * (1.6 + Math.random());
		sp.userData.vz = Math.sin(a) * (1.6 + Math.random());
		sp.userData.vy = 1.2 + Math.random() * 1.4;
		group.add(sp);
		sparks.push(sp);
	}
	bScene.add(group);
	if (typeof window.SFX !== "undefined" && typeof window.SFX.chargeRelease === "function") window.SFX.chargeRelease();
	const start = battleNow();
	const duration = 480;
	let prevReleaseAt = start;
	(function animateRelease() {
		const releaseNow = battleNow();
		const releaseStepSec = battleFxStepSeconds(prevReleaseAt, releaseNow);
		prevReleaseAt = releaseNow;
		const releaseFrame = releaseStepSec * 60;
		const t = (releaseNow - start) / duration;
		if (t >= 1 || !bScene.children.includes(group)) {
			try {
				bScene.remove(group);
				if (window.disposeModel) window.disposeModel(group);
			} catch (e) {}
			return;
		}
		ring.scale.setScalar(1 + t * 3.2);
		ring.material.opacity = .85 * (1 - t);
		flash.scale.setScalar(1 + t * 1.8);
		flash.material.opacity = .9 * (1 - t * t);
		for (const sp of sparks) {
			sp.position.x += sp.userData.vx * releaseStepSec;
			sp.position.z += sp.userData.vz * releaseStepSec;
			sp.position.y += sp.userData.vy * releaseStepSec;
			sp.userData.vy -= .05 * releaseFrame;
			sp.material.opacity = .95 * (1 - t);
		}
		requestAnimationFrame(animateRelease);
	})();
}
window.spawnChargeReleaseFX = spawnChargeReleaseFX;
function chargeGlowEntityFor(mesh) {
	const bs = window.battleState;
	if (bs && Array.isArray(bs.enemies)) {
		const e = bs.enemies.find((x) => x && (x.mesh === mesh || typeof window.enemyMeshFor === "function" && window.enemyMeshFor(x) === mesh));
		if (e) return e;
	}
	if (typeof window.getPlayerFighters === "function" && typeof window.findModelFor === "function") {
		const f = window.getPlayerFighters().find((x) => x && window.findModelFor(x) === mesh);
		if (f) return f;
	}
	return null;
}
/**
* 2026/12/16 モーション点検loop12: ため光の寸法をモデル実寸から決める。
* 従来は輪の外径0.82・殻の半径0.72固定で、大きなボスでは体の中に埋まり、
* 小さな味方では体より大きく浮いていた。味方の標準高さ約0.95で従来寸法に
* ほぼ一致させ、そこから高さ・前面半径に比例させる(上限で画面を覆わない)。
*/
function chargeGlowLayout(mesh) {
	const m = battleModelWorldMetrics(mesh);
	const ringOuter = Math.min(2.4, Math.max(m.height * .88, m.frontRadius + .3));
	const shellRadius = Math.min(1.9, Math.max(m.height * .66, m.frontRadius + .2));
	return {
		ringScale: ringOuter / .82,
		shellScale: shellRadius / .72,
		shellY: m.height * .52,
		ringOuter,
		height: m.height,
		frontRadius: m.frontRadius
	};
}
window.chargeGlowLayout = chargeGlowLayout;
function setChargeGlow(mesh, on, element) {
	if (!mesh || !mesh.userData) return;
	const bScene = window.battleScene;
	if (!on) {
		const g = mesh.userData.chargeGlow;
		// loop19: 解放時に構え姿勢を控え、待機復帰ブレンドで腕・武器を寄せる
		if (g && (g.poseBlend || 0) > .05 && !mesh.userData.fainted && !mesh.userData.defeatAnim && typeof captureIdleReturnPose === "function") {
			mesh.userData._idleReturnBlend = {
				start: battleNow(),
				from: captureIdleReturnPose(mesh)
			};
			mesh.userData._idleReturnWasIdle = true;
		}
		if (g) {
			if (g.group && bScene) {
				try {
					bScene.remove(g.group);
					if (window.disposeModel) window.disposeModel(g.group);
				} catch (e) {}
			}
			delete mesh.userData.chargeGlow;
		}
		return;
	}
	if (mesh.userData.chargeGlow) {
		// loop7: 中断フェード中に再びため始めたらフェードを解除し、入り直す
		const existingGlow = mesh.userData.chargeGlow;
		if (existingGlow.fadeOutStart) {
			delete existingGlow.fadeOutStart;
			delete existingGlow.fadeFrom;
			existingGlow.start = battleNow();
		}
		return;
	}
	const color = element && ELEMENT_EFFECT_COLORS[element] || 0xffe066;
	const group = markBattleTransient(new THREE.Group());
	// 2026/12/16 変更: 足元の輪2つは削除(ユーザーの「足元のわっか全部削除」)。
	// 体の周りの殻・集まる光の粒・音・構え姿勢・バッジは従来どおり残す。
	const shell = new THREE.Mesh(new THREE.SphereGeometry(.72, 14, 10), new THREE.MeshBasicMaterial({
		color,
		transparent: true,
		opacity: .16,
		depthWrite: false
	}));
	const layout = chargeGlowLayout(mesh);
	shell.scale.setScalar(layout.shellScale);
	shell.position.y = layout.shellY;
	group.add(shell);
	if (bScene) bScene.add(group);
	mesh.userData.chargeGlow = {
		group,
		shell,
		color,
		start: battleNow(),
		lastSpawn: 0,
		lastPulseSound: 0,
		pulseStep: 0,
		particles: [],
		entity: chargeGlowEntityFor(mesh)
	};
	// loop12: 再配置前の濃さ・構え・音の段階を引き継ぐ(一瞬消えない)
	const chargeSeed = mesh.userData._residentSeed && mesh.userData._residentSeed.charge;
	if (chargeSeed) {
		const g = mesh.userData.chargeGlow;
		if (typeof chargeSeed.start === "number") g.start = chargeSeed.start;
		if (typeof chargeSeed.lastSpawn === "number") g.lastSpawn = chargeSeed.lastSpawn;
		if (typeof chargeSeed.lastPulseSound === "number") g.lastPulseSound = chargeSeed.lastPulseSound;
		if (typeof chargeSeed.pulseStep === "number") g.pulseStep = chargeSeed.pulseStep;
		if (typeof chargeSeed.poseBlend === "number") g.poseBlend = chargeSeed.poseBlend;
		if (typeof chargeSeed.lastPoseArmL === "number") g.lastPoseArmL = chargeSeed.lastPoseArmL;
		if (typeof chargeSeed.lastPoseArmR === "number") g.lastPoseArmR = chargeSeed.lastPoseArmR;
		if (chargeSeed.lastPoseParts) g.lastPoseParts = chargeSeed.lastPoseParts;
		delete mesh.userData._residentSeed.charge;
	}
}
window.setChargeGlow = setChargeGlow;
function updateChargeGlowForMesh(mesh) {
	// 2026/12/25 修正(周V): 決着済みモデルではため光を付け直さない。
	// chargingSkill 自体は戦闘終了(endBattle)の状態リセットまで残るため、
	// ここで止めないと決着戻しの直後に光・構え・ため音が戻ってきていた。
	if (mesh.userData && mesh.userData.battleEndSettled) {
		if (mesh.userData.chargeGlow) setChargeGlow(mesh, false);
		return;
	}
	let g = mesh.userData ? mesh.userData.chargeGlow : null;
	if (!g) {
		// 2026/12/15 夜間点検: モデル再配置でため光が消され、ため中なのに戻らなかった。
		// 構え盾と同じく、状態から付け直す。
		const entity = chargeGlowEntityFor(mesh);
		const skill = entity && (entity.chargingSkill || entity.chargingSkillId);
		const bScene0 = window.battleScene;
		if (skill && mesh.visible !== false && !(entity.coconutTaken || entity.coopRetired) && bScene0 && bScene0.children.includes(mesh) && !(mesh.userData && mesh.userData.fainted)) {
			setChargeGlow(mesh, true, entity.chargingSkill && entity.chargingSkill.element || null);
			g = mesh.userData.chargeGlow;
		}
		if (!g) return;
	}
	const bScene = window.battleScene;
	if (!bScene || !bScene.children.includes(mesh)) {
		setChargeGlow(mesh, false);
		return;
	}
	// loop11: 離脱/リタイアで体が隠れたら、ため光だけ残さない(ため状態は不変)
	if (mesh.visible === false || g.entity && (g.entity.coconutTaken || g.entity.coopRetired)) {
		setChargeGlow(mesh, false);
		return;
	}
	const now = battleNow();
	// loop7: ため中断フェード。場に残る(hp>0)個体の中断だけ220msで消し、
	// ひんし・撃破・戦闘終了・モデル除去は従来どおり即時削除する。
	// 発動経路の明示削除(setChargeGlow(mesh,false))は触らない。
	const chargingNow = !!(g.entity && (g.entity.chargingSkill || g.entity.chargingSkillId));
	if (chargingNow && g.fadeOutStart) {
		// 再ため開始でフェード解除(入り直しのフェードインから)
		delete g.fadeOutStart;
		delete g.fadeFrom;
		g.start = now;
	}
	if (g.entity && !chargingNow) {
		const entityHp = typeof g.entity.hp === "number" ? g.entity.hp : 1;
		const remainsOnField = entityHp > 0 && !mesh.userData.fainted && !mesh.userData.defeatAnim && !!window.battleState;
		if (!remainsOnField) {
			setChargeGlow(mesh, false);
			return;
		}
		if (!g.fadeOutStart) {
			g.fadeOutStart = now;
			const fadeParts = mesh.userData.motionParts;
			// 待機が今フレーム既に腕・武器を書き換えているため、控えは
			// 前フレームに適用した構え(lastPose)から取る
			g.fadeFrom = {
				armL: typeof g.lastPoseArmL === "number" ? g.lastPoseArmL : mesh.userData.armL ? mesh.userData.armL.rotation.x : null,
				armR: typeof g.lastPoseArmR === "number" ? g.lastPoseArmR : mesh.userData.armR ? mesh.userData.armR.rotation.x : null,
				parts: (fadeParts || []).map((part, partIdx) => Array.isArray(g.lastPoseParts) && typeof g.lastPoseParts[partIdx] === "number" ? g.lastPoseParts[partIdx] : part && part.node ? part.node.rotation.x : null)
			};
		}
	}
	const fadeT = g.fadeOutStart ? Math.min(1, Math.max(0, (now - g.fadeOutStart) / 220)) : 0;
	if (g.fadeOutStart && fadeT >= 1) {
		setChargeGlow(mesh, false);
		return;
	}
	const fadeSmooth = fadeT * fadeT * (3 - 2 * fadeT);
	const fadeEnv = g.fadeOutStart ? 1 - fadeSmooth : 1;
	const glowStepSec = battleFxStepSeconds(g.lastUpdateAt || now, now);
	g.lastUpdateAt = now;
	const glowFrame = glowStepSec * 60;
	const elapsed = (now - g.start) / 1e3;
	const pulse = .5 + .5 * Math.sin(elapsed * 6.2);
	// loop53: ため光の出現が輪0.785・殻0.18の二値だった。入りだけ寄せる
	// (発動時の消去は解放演出に重なるため従来どおり)。
	const glowFadeIn = Math.min(1, elapsed / .18);
	const glowEnv = glowFadeIn * glowFadeIn * (3 - 2 * glowFadeIn);
	g.group.position.copy(mesh.position);
	// 実寸は毎フレーム取り直す(第2形態の拡大など baseScale の変化へ追随する)
	const layout = chargeGlowLayout(mesh);
	g.shell.scale.setScalar(layout.shellScale * (1 + pulse * .12 * fadeEnv));
	g.shell.position.y = layout.shellY;
	g.shell.material.opacity = (.12 + pulse * .12) * glowEnv * fadeEnv;
	// 光の粒が外から中心へ集まる
	if (!g.fadeOutStart && now - g.lastSpawn > 90 && g.particles.length <= 24) {
		g.lastSpawn = now;
		for (let i = 0; i < 2; i++) {
			const particleScale = Math.max(.8, Math.min(1.8, layout.height / .95));
			const p = new THREE.Mesh(new THREE.SphereGeometry(.046 * particleScale, 6, 6), new THREE.MeshBasicMaterial({
				color: g.color,
				transparent: true,
				opacity: .95,
				depthWrite: false
			}));
			const a = Math.random() * Math.PI * 2;
			p.userData.angle = a;
			p.userData.radius = layout.ringOuter + .23 + Math.random() * .25 * layout.ringScale;
			p.userData.y = .15 + Math.random() * Math.max(.3, layout.height * .8);
			p.userData.speed = (2.6 + Math.random() * 1.6) * Math.max(.8, layout.ringScale);
			p.userData.bornAt = now;
			g.group.add(p);
			g.particles.push(p);
		}
	}
	for (let i = g.particles.length - 1; i >= 0; i--) {
		const p = g.particles[i];
		p.userData.radius -= glowStepSec * p.userData.speed;
		p.userData.angle += .05 * glowFrame;
		p.position.set(Math.cos(p.userData.angle) * p.userData.radius, p.userData.y, Math.sin(p.userData.angle) * p.userData.radius);
		p.material.opacity = Math.min(.95, p.userData.radius) * Math.min(1, Math.max(0, (now - (p.userData.bornAt || now)) / 120)) * fadeEnv;
		if (p.userData.radius <= Math.max(.12, layout.frontRadius * .4)) {
			g.group.remove(p);
			if (window.disposeModel) window.disposeModel(p);
			g.particles.splice(i, 1);
		}
	}
	// ため中の小さな音: 少しずつ上がる脈動音で「ためている」ことを耳でも分かるようにする
	if (!g.fadeOutStart && now - g.lastPulseSound > 820) {
		g.lastPulseSound = now;
		if (typeof window.SFX !== "undefined" && typeof window.SFX.chargePulse === "function") window.SFX.chargePulse(g.pulseStep);
		g.pulseStep = Math.min(6, g.pulseStep + 1);
	}
	// 構え: 武器を掲げて小刻みに震え、体は脈打つ
	// (rAF演出・連携・勝利中は追従だけにし、加算式の震え・伸縮を積み上げない)
	// 2026/12/16 モーション点検loop10: 被弾・防御・着地・反撃・かばう・まねる・
	// ため開始の腕姿勢をため光が上書きしていたため、その間は追従だけにする。
	const chargePoseOpen = !mesh.userData.atkAnim && !mesh.userData.coopAnim && !mesh.userData.victoryAnim && !(mesh.userData.overlayMotionCount > 0) && !mesh.userData.hitAnim && !mesh.userData.defendAnim && !mesh.userData.settleAnim && !mesh.userData.counterAnim && !mesh.userData.coverAnim && !mesh.userData.mimicAnim && !mesh.userData.chargeStartAnim;
	// loop52: ため構え(武器-0.85・腕-0.55)が出現の瞬間に二値で入っていた。
	// 経過時間で寄せる。ため開始中は先に寄せ切っておき、構えの引き継ぎ
	// (武器-0.95・腕-0.6→-0.85・-0.55)は従来どおりほぼ連続にする。
	{
		const poseDt = battleFxStepSeconds(g.posePrevMs || now, now);
		g.posePrevMs = now;
		const poseTarget = chargePoseOpen || mesh.userData.chargeStartAnim ? 1 : 0;
		const poseCur = typeof g.poseBlend === "number" ? g.poseBlend : 0;
		g.poseBlend = poseCur + (poseTarget - poseCur) * (1 - Math.exp(-10 * poseDt));
	}
	if (chargePoseOpen) {
		const poseBlend = g.poseBlend;
		// loop7: 中断フェード中は脈動・震えを fadeEnv で落とし、腕・武器は
		// 中断時点の構えから、このフレームの待機角度(上書き前の現在値)へ補間する
		const tremble = Math.sin(elapsed * 42) * .012 * poseBlend * fadeEnv;
		mesh.scale.set(mesh.scale.x * (1 + pulse * .02 * poseBlend * fadeEnv), mesh.scale.y * (1 - pulse * .015 * poseBlend * fadeEnv), mesh.scale.z * (1 + pulse * .02 * poseBlend * fadeEnv));
		mesh.position.x += tremble;
		const parts = mesh.userData.motionParts;
		if (parts) {
			parts.forEach((p, partIdx) => {
				if (!p.node) return;
				if (g.fadeOutStart && g.fadeFrom && typeof g.fadeFrom.parts[partIdx] === "number" && (p.role === "weapon" || p.role === "armR" || p.role === "armL" || p.role === "sideR" || p.role === "sideL" || p.role === "front")) {
					const idleAngle = p.node.rotation.x;
					p.node.rotation.x = g.fadeFrom.parts[partIdx] + (idleAngle - g.fadeFrom.parts[partIdx]) * fadeSmooth;
				} else if (p.role === "weapon" || p.role === "armR" || p.role === "armL" || p.role === "sideR" || p.role === "sideL" || p.role === "front") {
					// loop9: 待機角(上書き前の現在値)から構え角へ poseBlend で混合する。
					// 基準角からの絶対値だと待機の振れから開始時に跳んでいた。
					const idleAngle = p.node.rotation.x;
					const target = p.baseX + (p.role === "weapon" ? -.85 + Math.sin(elapsed * 30) * .03 : -.55 + Math.sin(elapsed * 30) * .02);
					p.node.rotation.x = idleAngle + (target - idleAngle) * poseBlend;
				}
			});
		}
		if (g.fadeOutStart && g.fadeFrom && mesh.userData.armL && mesh.userData.armR && typeof g.fadeFrom.armL === "number" && typeof g.fadeFrom.armR === "number") {
			const idleArmL = mesh.userData.armL.rotation.x;
			const idleArmR = mesh.userData.armR.rotation.x;
			mesh.userData.armL.rotation.x = g.fadeFrom.armL + (idleArmL - g.fadeFrom.armL) * fadeSmooth;
			mesh.userData.armR.rotation.x = g.fadeFrom.armR + (idleArmR - g.fadeFrom.armR) * fadeSmooth;
		} else if (mesh.userData.armL && mesh.userData.armR) {
			// 桜餅の腕は基準の垂れ角度(b.rx)を保ったまま構える(絶対値で上書きしない)
			const sakuraBases = mesh.userData.sakuramochiPartBases;
			const armBaseL = sakuraBases && sakuraBases.armL && typeof sakuraBases.armL.rx === "number" ? sakuraBases.armL.rx : 0;
			const armBaseR = sakuraBases && sakuraBases.armR && typeof sakuraBases.armR.rx === "number" ? sakuraBases.armR.rx : 0;
			// loop9: 腕も待機角から混合する
			const idleArmL = mesh.userData.armL.rotation.x;
			const idleArmR = mesh.userData.armR.rotation.x;
			mesh.userData.armL.rotation.x = idleArmL + (armBaseL + (-.55 + Math.sin(elapsed * 30) * .02) - idleArmL) * poseBlend;
			mesh.userData.armR.rotation.x = idleArmR + (armBaseR + (-.55 - Math.sin(elapsed * 30) * .02) - idleArmR) * poseBlend;
		}
		// loop7: 中断フェードの控え用に、適用した構えを記録する
		if (!g.fadeOutStart) {
			g.lastPoseArmL = mesh.userData.armL ? mesh.userData.armL.rotation.x : null;
			g.lastPoseArmR = mesh.userData.armR ? mesh.userData.armR.rotation.x : null;
			g.lastPoseParts = (parts || []).map((part) => part && part.node ? part.node.rotation.x : null);
		}
	} else {
		// 構えを適用していない間は古い控えを使わない(被弾等の姿勢が正)
		g.lastPoseArmL = null;
		g.lastPoseArmR = null;
		g.lastPoseParts = null;
	}
}
function playChargeStartMotion(mesh, element) {
	if (!mesh || !mesh.userData) return;
	// loop57: 腕を絶対値(-raise*0.6)で上書きしていたため、待機の腕角度
	// (spread -0.7 / 汎用 -0.35・0.22 等)から開始1フレームでほぼ0へ跳んでいた。
	// 開始時点の腕角度を控え、従来の構え(-0.6)へ包絡で寄せる(ピーク・長さ不変)。
	mesh.userData.chargeStartAnim = {
		start: battleNow(),
		duration: 700,
		startPartPose: capturePartPoseStart(mesh),
		armLBaseX: mesh.userData.armL ? mesh.userData.armL.rotation.x : 0,
		armRBaseX: mesh.userData.armR ? mesh.userData.armR.rotation.x : 0
	};
	if (typeof window.SFX !== "undefined" && typeof window.SFX.chargeGather === "function") window.SFX.chargeGather();
	if (typeof spawnSkillChargeEffect === "function") spawnSkillChargeEffect(mesh, element || "light");
}
window.playChargeStartMotion = playChargeStartMotion;
function updateChargeStartMotionForMesh(mesh) {
	const a = mesh.userData ? mesh.userData.chargeStartAnim : null;
	if (!a) return;
	const t = Math.min(1, (battleNow() - a.start) / a.duration);
	if (t >= 1) {
		delete mesh.userData.chargeStartAnim;
		return;
	}
	// loop50: crouch が終わり(t=1)で0.77残り、ため光の構えへ移る瞬間に
	// 大きさ(sx1.054/sy0.907)が等倍へ跳んでいた。後半で0まで戻してつなぐ
	// (腕の構え -0.6 はため光の -0.55 へほぼ連続。長さは不変)。
	const crouch = t < .35 ? Math.sin(t / .35 * Math.PI * .5) : Math.max(0, 1 - (t - .35) / .65);
	const raise = t < .35 ? 1 - Math.pow(1 - t / .35, 2) : 1;
	mesh.scale.set(mesh.scale.x * (1 + crouch * .07), mesh.scale.y * (1 - crouch * .12), mesh.scale.z * (1 + crouch * .07));
	mesh.position.y -= crouch * .04;
	if (t >= .35) mesh.position.x += Math.sin(t * 160) * .0065 * Math.sin((t - .35) / .65 * Math.PI);
	const parts = mesh.userData.motionParts;
	if (parts) {
		for (const p of parts) {
			if (!p.node) continue;
			if (p.role === "weapon") p.node.rotation.x = p.baseX - raise * .95;
			else if (p.role === "armR" || p.role === "armL" || p.role === "sideR" || p.role === "sideL" || p.role === "front") p.node.rotation.x = p.baseX - raise * .6;
		}
	}
	if (mesh.userData.armL && mesh.userData.armR) {
		const baseL = typeof a.armLBaseX === "number" ? a.armLBaseX : 0;
		const baseR = typeof a.armRBaseX === "number" ? a.armRBaseX : 0;
		mesh.userData.armL.rotation.x = baseL + (-.6 - baseL) * raise;
		mesh.userData.armR.rotation.x = baseR + (-.6 - baseR) * raise;
	}
	blendPartPoseStart(mesh, a.startPartPose, raise, (role) => role === "weapon" || role === "armR" || role === "armL" || role === "sideR" || role === "sideL" || role === "front");
}
// 2026/12/15 変更(かばう反撃の見せ場): 反撃は460msの短い重ね演出で、
// 受け止めた重さも反撃の瞬間も読み取りにくかった。反撃専用の演出時間を
// 1250msに延ばし、構え→受け止め→ため→反撃→余韻の5拍で見せる。
// かばう中(coverTurns>0)に反撃する場合は heavy として、後ろへ下がる量・
// 潰れ・踏み込み・粒を増やし、全体攻撃を全部受け止めた重さが伝わる形にする。
// 数値・威力・確率・発生条件・ダメージ計算・カメラは変えない。
// ダメージの適用時点も従来どおり(反撃判定の直後)で、演出だけを長くする。
const COVER_COUNTER_MOTION = {
	durationMs: 1250,
	strikeT: .62,
	braceEndT: .24,
	chargeEndT: .44,
	followEndT: .78,
	backStep: .16,
	heavyBackStep: .23,
	lunge: .52,
	heavyLunge: .63,
	braceSquash: .11,
	heavyBraceSquash: .16,
	chargeSquash: .07,
	strikeStretch: .1,
	lift: .07,
	leanBrace: .1,
	leanStrike: .14,
	weaponWindup: -1.05,
	weaponStrike: .85,
	armRatio: .8,
	tremble: .012,
	fxDurationMs: 520,
	braceFxDurationMs: 420,
	sparkCount: 10,
	heavySparkCount: 16,
	braceColor: 5088255,
	counterColor: 0xffc94d
};
window.COVER_COUNTER_MOTION = COVER_COUNTER_MOTION;
// 反撃の姿勢を時刻t(0〜1)から決める純粋関数。両端(t=0/1)は基準姿勢に戻る。
function coverCounterPose(t, heavy) {
	const c = COVER_COUNTER_MOTION;
	const tt = Math.max(0, Math.min(1, t));
	const back = heavy ? c.heavyBackStep : c.backStep;
	const lunge = heavy ? c.heavyLunge : c.lunge;
	const squash = heavy ? c.heavyBraceSquash : c.braceSquash;
	const easeOut = (x) => 1 - Math.pow(1 - x, 3);
	const easeIn = (x) => x * x * x;
	const easeInOut = (x) => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
	if (tt < c.braceEndT) {
		// 受け止め: 後ろへ下がりながら潰れ、武器を引き始める
		const p = easeOut(tt / c.braceEndT);
		return {
			phase: "brace",
			offset: -back * p,
			lift: 0,
			sy: 1 - squash * p,
			sxz: 1 + squash * .7 * p,
			lean: -c.leanBrace * p,
			swing: c.weaponWindup * .65 * p,
			tremble: 0
		};
	}
	if (tt < c.chargeEndT) {
		// ため: 下がった位置で沈み込み、武器をいっぱいに引いて震える
		const p = easeInOut((tt - c.braceEndT) / (c.chargeEndT - c.braceEndT));
		const sink = squash + c.chargeSquash * p;
		return {
			phase: "charge",
			offset: -back * (1 - .15 * p),
			lift: 0,
			sy: 1 - sink,
			sxz: 1 + sink * .7,
			lean: -c.leanBrace * (1 - .4 * p),
			swing: c.weaponWindup * (.65 + .35 * p),
			tremble: p
		};
	}
	if (tt < c.strikeT) {
		// 反撃: ためた位置から一気に踏み込み、伸びながら振り抜く
		const p = easeIn((tt - c.chargeEndT) / (c.strikeT - c.chargeEndT));
		const sink = squash + c.chargeSquash;
		return {
			phase: "strike",
			offset: -back * .85 + (lunge + back * .85) * p,
			lift: c.lift * Math.sin(p * Math.PI),
			sy: 1 - sink * (1 - p) + c.strikeStretch * p,
			sxz: 1 + sink * .7 * (1 - p) - c.strikeStretch * .5 * p,
			lean: -c.leanBrace * .6 * (1 - p) + c.leanStrike * p,
			swing: c.weaponWindup + (c.weaponStrike - c.weaponWindup) * p,
			tremble: 1 - p
		};
	}
	if (tt < c.followEndT) {
		// 余韻の前半: 振り抜いた姿勢を少し保持してから緩める
		const p = (tt - c.strikeT) / (c.followEndT - c.strikeT);
		const hold = 1 - .35 * easeInOut(p);
		return {
			phase: "follow",
			offset: lunge * (1 - .18 * p),
			lift: 0,
			sy: 1 + c.strikeStretch * hold,
			sxz: 1 - c.strikeStretch * .5 * hold,
			lean: c.leanStrike * hold,
			swing: c.weaponStrike * hold,
			tremble: 0
		};
	}
	// 余韻の後半: 定位置と基準姿勢へ戻る
	const p = easeInOut((tt - c.followEndT) / (1 - c.followEndT));
	const hold = .65 * (1 - p);
	return {
		phase: "return",
		offset: lunge * .82 * (1 - p),
		lift: 0,
		sy: 1 + c.strikeStretch * hold,
		sxz: 1 - c.strikeStretch * .5 * hold,
		lean: c.leanStrike * hold,
		swing: c.weaponStrike * hold,
		tremble: 0
	};
}
window.coverCounterPose = coverCounterPose;
// 反撃の演出が終わる時刻(仮想時計)。通常戦闘では行動の区切りで
// ここまで待ってから次の行動へ進むため、反撃が次の行動に潰されない。
let counterMotionUntil = 0;
function counterMotionRemainingMs() {
	return Math.max(0, counterMotionUntil - battleNow());
}
window.counterMotionRemainingMs = counterMotionRemainingMs;
// 直近の反撃が当たって見えるまでの仮想ms。数字表示・協力/対戦再生が
// 反撃モーションの当たる瞬間に合わせるために使う(かばう反撃は通常攻撃
// モーションの着弾、それ以外は専用モーションの strikeT)。
let lastCounterStrikeMs = COVER_COUNTER_MOTION.durationMs * COVER_COUNTER_MOTION.strikeT;
function getCounterStrikeDelayMs() {
	return Math.round(lastCounterStrikeMs);
}
window.getCounterStrikeDelayMs = getCounterStrikeDelayMs;
function playCounterMotion(mesh, targetMesh, opts) {
	if (!mesh || !mesh.userData) return 0;
	const isEnemy = (window.enemyBattleModels || []).includes(mesh);
	let dx = 0;
	let dz = isEnemy ? 1 : -1;
	if (targetMesh && targetMesh.position) {
		const vx = targetMesh.position.x - mesh.position.x;
		const vz = targetMesh.position.z - mesh.position.z;
		const len = Math.hypot(vx, vz);
		if (len > .05) {
			dx = vx / len;
			dz = vz / len;
		}
	}
	// かばう中に受け止めて反撃する場合は重い受け止めとして見せる。
	// 呼び出し側が明示した場合も優先する(協力・対戦の再生など)。
	const entity = chargeGlowEntityFor(mesh) || mesh.userData.fighter || mesh.userData.enemy || null;
	// loop58: 装備反撃は coverCounter:false で専用モーションを指定するのに、
	// かばう中だと || で通常攻撃モーションへ上書きされていた。明示指定を優先する。
	const coverCounter = opts && typeof opts.coverCounter === "boolean" ? opts.coverCounter : !!(entity && (entity.coverTurns || 0) > 0);
	const heavy = !!(opts && opts.heavy) || coverCounter;
	flashStanceShield(mesh);
	spawnCounterBraceFX(mesh, heavy);
	if (coverCounter) {
		// 2026/12/16 変更(ユーザー最新指示): かばう反撃のモーションは、その
		// キャラの通常攻撃モーション(signatureMotion)そのものにする。
		// 真ん中で受け止めた位置から通常攻撃の踏み込みで返し、終わったら
		// 真ん中へ戻ってから元の位置へ戻る(coverAnim の保持を延ばす)。
		// カメラ基本構図は変えない(keepCameraVariant)。ダメージ・威力・
		// 発生条件は呼び出し側の従来どおりで、ここは見た目だけ。
		// loop17: 総攻撃の撃間隔(約728ms)より着弾が遅い反撃は、着弾前の
		// 再開始で構えへ跳んでいた。判定・ダメージは撃ごとのまま、モーション
		// と数字表示だけ元の着弾へ合体させる。
		const prevStrikeAt = mesh.userData.coverCounterStrikeAt;
		if (typeof prevStrikeAt === "number" && battleNow() < prevStrikeAt && mesh.userData.atkAnim && mesh.userData.atkAnim === mesh.userData.coverCounterAtkAnim) {
			lastCounterStrikeMs = Math.max(0, prevStrikeAt - battleNow());
			mesh.userData.counterStrikeMs = lastCounterStrikeMs;
			if (mesh.userData.hitAnim) delete mesh.userData.hitAnim;
			return Math.max(0, (mesh.userData.coverCounterEndAt || prevStrikeAt) - battleNow());
		}
		const motionType = typeof resolveCharacterNormalMotion === "function" ? resolveCharacterNormalMotion(entity || mesh) : "normal";
		const duration = getAttackMotionDuration(motionType, isEnemy);
		lastCounterStrikeMs = getAttackMotionStrikeDelay(motionType, isEnemy);
		mesh.userData.counterStrikeMs = lastCounterStrikeMs;
		mesh.userData.counterMotionType = motionType;
		if (mesh.userData.counterAnim) delete mesh.userData.counterAnim;
		// loop8: かばう反撃は受け止めた被弾への返しなので、その被弾反応は
		// 消費済みにする。残すと反撃終了後にのけぞりが遅れて再生されていた。
		if (mesh.userData.hitAnim) delete mesh.userData.hitAnim;
		counterMotionUntil = Math.max(counterMotionUntil, battleNow() + duration);
		if (typeof extendCoverFormationForCounter === "function") extendCoverFormationForCounter(mesh, duration);
		const coverAnim = mesh.userData.coverAnim;
		triggerAttackMotion(mesh, {
			x: 0,
			z: isEnemy ? 1 : -1
		}, motionType, {
			element: null,
			targetMesh: targetMesh || null,
			keepCameraVariant: true,
			// 踏み込み量は真ん中(受け止めた位置)から計算する。本体位置は
			// 定位置基準の攻撃モーションへ coverAnim のずれが重なるため、
			// 着弾位置は相手の前でちょうど合う。
			approachBaseX: coverAnim && typeof coverAnim.toX === "number" ? coverAnim.toX : undefined,
			approachBaseZ: coverAnim && typeof coverAnim.toZ === "number" ? coverAnim.toZ : undefined
		});
		mesh.userData.coverCounterStrikeAt = battleNow() + lastCounterStrikeMs;
		mesh.userData.coverCounterEndAt = battleNow() + duration;
		mesh.userData.coverCounterAtkAnim = mesh.userData.atkAnim;
		return duration;
	}
	const duration = COVER_COUNTER_MOTION.durationMs;
	lastCounterStrikeMs = duration * COVER_COUNTER_MOTION.strikeT;
	mesh.userData.counterStrikeMs = lastCounterStrikeMs;
	mesh.userData.counterAnim = {
		start: battleNow(),
		duration,
		dirX: dx,
		dirZ: dz,
		fired: false,
		heavy,
		startPartPose: capturePartPoseStart(mesh),
		// 腕の基準は開始時点の姿勢から取る(桜餅・タケオなど基準が0でない形でも崩れない)
		armLBaseX: mesh.userData.armL ? mesh.userData.armL.rotation.x : 0,
		armRBaseX: mesh.userData.armR ? mesh.userData.armR.rotation.x : 0
	};
	counterMotionUntil = Math.max(counterMotionUntil, battleNow() + duration);
	if (typeof extendCoverFormationForCounter === "function") extendCoverFormationForCounter(mesh, duration);
	return duration;
}
window.playCounterMotion = playCounterMotion;
// 反撃のダメージ数字は、反撃が当たって見える瞬間(strikeT)に出す。
// HP・ログの反映時点は従来どおりで、数字の表示だけを合わせる。
// とどめの数字は消えないよう即時表示する(保持表示の約束を守る)。
function showCounterDamagePopup(dmg, side, mesh, killing) {
	if (typeof window === "undefined" || typeof window.showDamagePopup !== "function") return;
	const show = () => window.showDamagePopup(dmg, false, false, side, false, mesh, false, "", "", killing);
	if (killing || typeof window.setBattleTimeout !== "function") {
		show();
		return;
	}
	const strikeMs = getCounterStrikeDelayMs();
	// 2026/12/16 モーション点検loop10: 数字は反撃モーション(仮想時計)の
	// 当たる瞬間に出す。wait()換算の1.15(行動の間)を掛けると約15%遅れていた。
	// 仮想→実時間は基準倍率0.75×倍速設定だけで換算する(HP・ログ・進行待ちは不変)。
	// loop47: 換算した実時間タイマーのままでは、縦持ち・タブ非表示で
	// モーション(仮想時計)が止まっている間に数字だけ先に出ていた
	// (勝利ポーズのきらめきloop46と同じ横展開漏れ)。保留タイマーで
	// 横向き・表示中の時間で数え、予約時と同じ戦闘の間だけ出す。
	const counterState = typeof battleState !== "undefined" ? battleState : null;
	const showIfSameBattle = () => {
		if (counterState && (typeof battleState === "undefined" || battleState !== counterState)) return;
		show();
	};
	const counterHeld = window.portraitHeldTimeout;
	if (typeof counterHeld === "function") {
		counterHeld(showIfSameBattle, strikeMs / (.75 * (window.battleTimeScale || 1)));
	} else {
		window.setBattleTimeout(showIfSameBattle, strikeMs / (.75 * (window.battleTimeScale || 1)));
	}
}
window.showCounterDamagePopup = showCounterDamagePopup;
// 受け止めの合図: 足元から広がる輪。かばう中は盾と同じ青、それ以外は金。
function spawnCounterBraceFX(mesh, heavy) {
	const bScene = window.battleScene;
	if (!mesh || !bScene) return;
	const c = COVER_COUNTER_MOTION;
	const group = markBattleTransient(new THREE.Group());
	group.position.set(mesh.position.x, mesh.position.y + .04, mesh.position.z);
	const ring = new THREE.Mesh(new THREE.RingGeometry(.42, .56, 28), new THREE.MeshBasicMaterial({
		color: heavy ? c.braceColor : c.counterColor,
		transparent: true,
		opacity: .8,
		side: THREE.DoubleSide,
		depthWrite: false
	}));
	ring.rotation.x = -Math.PI / 2;
	group.add(ring);
	bScene.add(group);
	const start = battleNow();
	(function animateBraceFx() {
		const t = (battleNow() - start) / c.braceFxDurationMs;
		if (t >= 1 || !bScene.children.includes(group)) {
			try {
				bScene.remove(group);
				if (window.disposeModel) window.disposeModel(group);
			} catch (e) {}
			return;
		}
		ring.scale.setScalar(1 + t * (heavy ? 1.5 : 1.1));
		ring.material.opacity = .8 * (1 - t);
		requestAnimationFrame(animateBraceFx);
	})();
}
window.spawnCounterBraceFX = spawnCounterBraceFX;
function spawnCounterSlashFX(mesh, dirX, dirZ, heavy) {
	const bScene = window.battleScene;
	if (!mesh || !bScene) return;
	const c = COVER_COUNTER_MOTION;
	// 武器なしボス(龍・石ゴーレム)は斬撃の弧と音を出さず、体の動きと輪・粒で見せる
	const noWeapon = typeof isNoWeaponBossMesh === "function" && isNoWeaponBossMesh(mesh);
	const group = markBattleTransient(new THREE.Group());
	group.position.set(mesh.position.x + dirX * .75, mesh.position.y + .7, mesh.position.z + dirZ * .75);
	const arc = noWeapon ? null : new THREE.Mesh(new THREE.RingGeometry(.3, heavy ? .62 : .52, 20, 1, -.4, 2.2), new THREE.MeshBasicMaterial({
		color: 0xffe066,
		transparent: true,
		opacity: .9,
		side: THREE.DoubleSide,
		depthWrite: false
	}));
	if (arc) {
		arc.rotation.y = Math.atan2(dirX, dirZ);
		group.add(arc);
	}
	const flash = new THREE.Mesh(new THREE.SphereGeometry(heavy ? .26 : .2, 12, 8), new THREE.MeshBasicMaterial({
		color: 0xfff6d8,
		transparent: true,
		opacity: .9,
		depthWrite: false
	}));
	group.add(flash);
	const ring = new THREE.Mesh(new THREE.RingGeometry(.4, .54, 28), new THREE.MeshBasicMaterial({
		color: heavy ? c.braceColor : c.counterColor,
		transparent: true,
		opacity: .75,
		side: THREE.DoubleSide,
		depthWrite: false
	}));
	ring.rotation.x = -Math.PI / 2;
	ring.position.set(-dirX * .75, -.66, -dirZ * .75);
	group.add(ring);
	const sparks = [];
	const sparkCount = heavy ? c.heavySparkCount : c.sparkCount;
	for (let i = 0; i < sparkCount; i++) {
		const sp = new THREE.Mesh(new THREE.SphereGeometry(.035, 6, 6), new THREE.MeshBasicMaterial({
			color: 0xffc94d,
			transparent: true,
			opacity: .95,
			depthWrite: false
		}));
		const a = i / sparkCount * Math.PI * 2;
		sp.userData.vx = Math.cos(a) * 1.4 + dirX * 1.2;
		sp.userData.vz = Math.sin(a) * 1.4 + dirZ * 1.2;
		sp.userData.vy = 1 + i % 4 * .35;
		group.add(sp);
		sparks.push(sp);
	}
	bScene.add(group);
	if (!noWeapon && typeof window.SFX !== "undefined" && typeof window.SFX.counterSlash === "function") window.SFX.counterSlash();
	const start = battleNow();
	let prevCounterFxAt = start;
	(function animateCounterFx() {
		const counterNow = battleNow();
		const counterStepSec = battleFxStepSeconds(prevCounterFxAt, counterNow);
		prevCounterFxAt = counterNow;
		const counterFrame = counterStepSec * 60;
		const t = (counterNow - start) / c.fxDurationMs;
		if (t >= 1 || !bScene.children.includes(group)) {
			try {
				bScene.remove(group);
				if (window.disposeModel) window.disposeModel(group);
			} catch (e) {}
			return;
		}
		if (arc) {
			arc.scale.setScalar(1 + t * .9);
			arc.material.opacity = .9 * (1 - t);
			arc.rotation.z = -t * 1.6;
		}
		flash.scale.setScalar(1 + t * 1.4);
		flash.material.opacity = .9 * (1 - t);
		ring.scale.setScalar(1 + t * 2.2);
		ring.material.opacity = .75 * (1 - t);
		for (const sp of sparks) {
			sp.position.x += sp.userData.vx * counterStepSec;
			sp.position.z += sp.userData.vz * counterStepSec;
			sp.position.y += sp.userData.vy * counterStepSec;
			sp.userData.vy -= .045 * counterFrame;
			sp.material.opacity = .95 * (1 - t);
		}
		requestAnimationFrame(animateCounterFx);
	})();
}
function updateCounterMotionForMesh(mesh) {
	const a = mesh.userData ? mesh.userData.counterAnim : null;
	if (!a) return;
	const t = Math.min(1, (battleNow() - a.start) / a.duration);
	if (t >= 1) {
		delete mesh.userData.counterAnim;
		return;
	}
	const pose = coverCounterPose(t, !!a.heavy);
	const tremble = pose.tremble > 0 ? Math.sin(t * Math.PI * 60) * COVER_COUNTER_MOTION.tremble * pose.tremble : 0;
	mesh.position.x += a.dirX * pose.offset - a.dirZ * tremble;
	mesh.position.z += a.dirZ * pose.offset + a.dirX * tremble;
	mesh.position.y += pose.lift;
	mesh.scale.set(mesh.scale.x * pose.sxz, mesh.scale.y * pose.sy, mesh.scale.z * pose.sxz);
	// 相手方向への傾き。味方は-dirZ、敵は+dirZが前になるよう符号を合わせる
	mesh.rotation.x += pose.lean * (a.dirZ < 0 ? -1 : 1);
	const parts = mesh.userData.motionParts;
	if (parts) {
		for (const p of parts) {
			if (!p.node) continue;
			if (p.role === "weapon") p.node.rotation.x = p.baseX + pose.swing;
			else if (p.role === "armR" || p.role === "armL" || p.role === "sideR" || p.role === "sideL" || p.role === "front") p.node.rotation.x = p.baseX + pose.swing * COVER_COUNTER_MOTION.armRatio;
			else if (p.role === "head") p.node.rotation.x = p.baseX - pose.lean * .5;
			else if (p.role === "top" || p.role === "back") p.node.rotation.x = p.baseX - pose.swing * .18;
		}
	}
	if (mesh.userData.armL && mesh.userData.armR) {
		mesh.userData.armL.rotation.x = (a.armLBaseX || 0) + pose.swing * COVER_COUNTER_MOTION.armRatio;
		mesh.userData.armR.rotation.x = (a.armRBaseX || 0) + pose.swing * COVER_COUNTER_MOTION.armRatio;
	}
	// loop9: 受け止め(brace)区間でパーツを開始角から目標へ寄せる
	{
		const bk = Math.min(1, t / COVER_COUNTER_MOTION.braceEndT);
		blendPartPoseStart(mesh, a.startPartPose, bk * bk * (3 - 2 * bk), (role) => role !== "legL" && role !== "legR");
	}
	if (!a.fired && t >= COVER_COUNTER_MOTION.strikeT) {
		a.fired = true;
		spawnCounterSlashFX(mesh, a.dirX, a.dirZ, !!a.heavy);
	}
}
function stanceGlowDesiredKind(entity) {
	if (!entity) return null;
	// loop11: ココナッツ離脱/協力リタイア中は体が消えているのに、シーン直下の
	// 構え盾だけ浮いていた。残りターンは消さず、戻れば盾も戻る。
	if (entity.coconutTaken || entity.coopRetired) return null;
	// loop20: 気絶中は構えの盾を出さない(頭上アイコン・ぼうぎょ盾は
	// hp で消えるのに、かばう/反撃の盾だけ倒れた体に残っていた)。
	// 構えの残りターン自体は消さないので、復活すれば盾も戻る。
	if (typeof entity.hp === "number" && entity.hp <= 0) return null;
	if ((entity.coverTurns || 0) > 0) return "cover";
	if ((entity.counterStanceTurns || 0) > 0) return "counter";
	return null;
}
function stanceGlowFacingFor(mesh, entity) {
	const bs = window.battleState;
	if (entity && bs && Array.isArray(bs.enemies) && bs.enemies.includes(entity)) return 1;
	if ((window.enemyBattleModels || []).includes(mesh)) return 1;
	return -1;
}
/**
* 2026/12/16 モーション点検loop12: 構え盾の寸法・距離をモデル実寸から決める。
* 従来は高さ1.3・前面0.5固定で、大きなボスでは盾が体の中に埋まり、
* 小さな味方では体から離れて浮いていた。盾の高さは体の高さ、幅は高さと
* 前面の張り出し、距離は前面半径+余白で決める。
*/
function stanceGlowLayout(mesh, kind) {
	const m = battleModelWorldMetrics(mesh);
	const shieldH = m.height * (kind === "cover" ? 1.04 : .86);
	const shieldW = kind === "cover" ? Math.max(m.height * .98, m.frontRadius * 2 + .24) : Math.max(m.height * .78, m.frontRadius * 1.7 + .2);
	return {
		shieldW,
		shieldH,
		centerY: shieldH * .5,
		frontZ: m.frontRadius + .18,
		ringScale: Math.max(m.height * .62, m.frontRadius + .24) / .56
	};
}
window.stanceGlowLayout = stanceGlowLayout;
function setStanceGlow(mesh, kind, entity, facing) {
	if (!mesh || !mesh.userData) return;
	const bScene = window.battleScene;
	const existing = mesh.userData.stanceGlow;
	if (!kind) {
		if (existing) {
			if (existing.group && bScene) {
				try {
					bScene.remove(existing.group);
					if (window.disposeModel) window.disposeModel(existing.group);
				} catch (e) {}
			}
			delete mesh.userData.stanceGlow;
		}
		return;
	}
	if (existing && existing.kind === kind) {
		if (entity) existing.entity = entity;
		if (typeof facing === "number") existing.facing = facing;
		return;
	}
	// loop52: 種別切替(かばう→反撃)で構え姿勢の寄せ具合を引き継ぐ
	const prevPoseBlend = existing && typeof existing.poseBlend === "number" ? existing.poseBlend : 0;
	const prevStanceStart = existing && typeof existing.start === "number" ? existing.start : null;
	const prevWeaponPose = existing && typeof existing.weaponPoseCur === "number" ? existing.weaponPoseCur : undefined;
	if (existing) setStanceGlow(mesh, null);
	const color = kind === "cover" ? 5088255 : 0xffc94d;
	const group = markBattleTransient(new THREE.Group());
	const shield = new THREE.Mesh(new THREE.SphereGeometry(.5, 14, 10), new THREE.MeshBasicMaterial({
		color,
		transparent: true,
		opacity: .3,
		side: THREE.DoubleSide,
		depthWrite: false
	}));
	const layout = stanceGlowLayout(mesh, kind);
	shield.scale.set(layout.shieldW, layout.shieldH, .18 * Math.max(.8, layout.shieldH / 1.3));
	shield.position.y = layout.centerY;
	group.add(shield);
	const rim = new THREE.Mesh(new THREE.RingGeometry(.44, .52, 28), new THREE.MeshBasicMaterial({
		color,
		transparent: true,
		opacity: .75,
		side: THREE.DoubleSide,
		depthWrite: false
	}));
	rim.scale.set(layout.shieldW / 1.04, layout.shieldH / 1.04, 1);
	rim.position.y = layout.centerY;
	group.add(rim);
	// 2026/12/16 変更: 足元の輪は削除し、正面の盾とその縁だけ残す
	// (ユーザーの「足元のわっか全部削除」)。
	if (bScene) bScene.add(group);
	mesh.userData.stanceGlow = {
		group,
		shield,
		rim,
		kind,
		entity: entity || chargeGlowEntityFor(mesh),
		facing: typeof facing === "number" ? facing : stanceGlowFacingFor(mesh, entity),
		start: prevStanceStart !== null ? prevStanceStart : battleNow(),
		flashStart: 0,
		poseBlend: prevPoseBlend,
		weaponPoseCur: prevWeaponPose
	};
	// loop12: 再配置前の濃さ・構え・受け止め閃光を引き継ぐ
	const stanceSeed = mesh.userData._residentSeed && mesh.userData._residentSeed.stance;
	if (stanceSeed && stanceSeed.kind === kind) {
		const g = mesh.userData.stanceGlow;
		if (typeof stanceSeed.start === "number") g.start = stanceSeed.start;
		if (typeof stanceSeed.poseBlend === "number") g.poseBlend = stanceSeed.poseBlend;
		if (typeof stanceSeed.weaponPoseCur === "number") g.weaponPoseCur = stanceSeed.weaponPoseCur;
		if (typeof stanceSeed.flashStart === "number") g.flashStart = stanceSeed.flashStart;
		delete mesh.userData._residentSeed.stance;
	}
}
window.setStanceGlow = setStanceGlow;
function flashStanceShield(mesh) {
	const g = mesh && mesh.userData ? mesh.userData.stanceGlow : null;
	if (g) g.flashStart = battleNow();
}
window.flashStanceShield = flashStanceShield;
/**
* 構え盾・防御盾を置く基準点。待機モーションのずれ(_shieldIdleDeviation)を
* 差し引くので、待機の上下動・揺れでは盾が動かず、かばうの飛び出し・反撃・
* 被弾などの意図した移動には付いていく(2026/12/16、盾が見にくい指摘への修正)。
*/
function shieldAnchorPosition(mesh) {
	const d = mesh && mesh.userData ? mesh.userData._shieldIdleDeviation : null;
	return {
		x: mesh.position.x - (d && typeof d.x === "number" ? d.x : 0),
		y: mesh.position.y - (d && typeof d.y === "number" ? d.y : 0),
		z: mesh.position.z - (d && typeof d.z === "number" ? d.z : 0)
	};
}
window.shieldAnchorPosition = shieldAnchorPosition;
function updateStanceGlowForMesh(mesh) {
	if (!mesh || !mesh.userData) return;
	// 2026/12/25 修正(周V): 決着済みモデルでは構え盾を付け直さない
	// (coverTurns/counterStanceTurns は endBattle まで残るため)。
	if (mesh.userData.battleEndSettled) {
		if (mesh.userData.stanceGlow) setStanceGlow(mesh, null);
		return;
	}
	const bScene = window.battleScene;
	const existing = mesh.userData.stanceGlow;
	if (!bScene || !bScene.children.includes(mesh)) {
		if (existing) setStanceGlow(mesh, null);
		return;
	}
	const entity = chargeGlowEntityFor(mesh) || (existing ? existing.entity : null);
	const desired = mesh.visible === false ? null : stanceGlowDesiredKind(entity);
	// loop53: 構え終了で盾(縁0.6〜0.8)が二値で消えていた。希望が無くなったら
	// 180msだけ薄れて消える(ひんし・撃破側の即時消去は従来どおり)。
	if (!desired) {
		if (!existing) return;
		if (!existing.fadeOutStart) existing.fadeOutStart = battleNow();
		const fadeT = Math.min(1, (battleNow() - existing.fadeOutStart) / 180);
		const fadeEnv = Math.pow(1 - fadeT, 2);
		{
			const anchor = shieldAnchorPosition(mesh);
			existing.group.position.set(anchor.x, anchor.y, anchor.z);
		}
		if (existing.shield) existing.shield.material.opacity = .3 * fadeEnv;
		if (existing.rim) existing.rim.material.opacity = .7 * fadeEnv;
		// 構え姿勢も盾と一緒に下ろす(腕だけ一瞬で基準へ戻らないように)
		if (!mesh.userData.atkAnim && !mesh.userData.counterAnim && !mesh.userData.coverAnim && !mesh.userData.hitAnim && !mesh.userData.defendAnim && !mesh.userData.chargeGlow) {
			// loop9: フェード終わりが基準角で待機角と一致せず次フレームで跳んで
			// いた。構え角から、このフレームの待機角(上書き前の現在値)へ補間し、
			// 終わりは待機角に一致させる。
			const fadeSmooth = fadeT * fadeT * (3 - 2 * fadeT);
			const poseBlend = typeof existing.poseBlend === "number" ? existing.poseBlend : 1;
			const weaponPose = (typeof existing.weaponPoseCur === "number" ? existing.weaponPoseCur : -.45) * poseBlend;
			const parts = mesh.userData.motionParts;
			if (parts) {
				for (const part of parts) {
					if (!part.node) continue;
					if (part.role === "weapon" || part.role === "armR" || part.role === "armL" || part.role === "sideR" || part.role === "sideL" || part.role === "front") {
						const idleAngle = part.node.rotation.x;
						const stanceAngle = part.baseX + (part.role === "weapon" ? weaponPose : -.4 * poseBlend);
						part.node.rotation.x = stanceAngle + (idleAngle - stanceAngle) * fadeSmooth;
					}
				}
			}
			if (mesh.userData.armL && mesh.userData.armR) {
				const sakuraBases = mesh.userData.sakuramochiPartBases;
				const armBaseL = sakuraBases && sakuraBases.armL && typeof sakuraBases.armL.rx === "number" ? sakuraBases.armL.rx : 0;
				const armBaseR = sakuraBases && sakuraBases.armR && typeof sakuraBases.armR.rx === "number" ? sakuraBases.armR.rx : 0;
				const idleArmL = mesh.userData.armL.rotation.x;
				const idleArmR = mesh.userData.armR.rotation.x;
				mesh.userData.armL.rotation.x = armBaseL - .4 * poseBlend + (idleArmL - (armBaseL - .4 * poseBlend)) * fadeSmooth;
				mesh.userData.armR.rotation.x = armBaseR - .4 * poseBlend + (idleArmR - (armBaseR - .4 * poseBlend)) * fadeSmooth;
			}
		}
		if (fadeT >= 1) setStanceGlow(mesh, null);
		return;
	}
	if (existing && existing.fadeOutStart) delete existing.fadeOutStart;
	if (!existing || existing.kind !== desired) {
		setStanceGlow(mesh, desired, entity, existing ? existing.facing : stanceGlowFacingFor(mesh, entity));
	}
	const g = mesh.userData.stanceGlow;
	if (!g) return;
	if (entity) g.entity = entity;
	const now = battleNow();
	const elapsed = (now - g.start) / 1e3;
	const pulse = .5 + .5 * Math.sin(elapsed * 3.4);
	const flashT = g.flashStart ? Math.min(1, (now - g.flashStart) / 260) : 1;
	const flash = flashT < 1 ? 1 - flashT : 0;
	{
		const anchor = shieldAnchorPosition(mesh);
		g.group.position.set(anchor.x, anchor.y, anchor.z);
	}
	const layout = stanceGlowLayout(mesh, g.kind);
	const shieldZ = g.facing * layout.frontZ;
	g.shield.position.z = shieldZ;
	g.shield.position.y = layout.centerY;
	g.rim.position.z = shieldZ;
	g.rim.position.y = layout.centerY;
	const shieldScale = 1 + pulse * .05 + flash * .18;
	g.shield.scale.set(layout.shieldW * shieldScale, layout.shieldH * shieldScale, .18 * Math.max(.8, layout.shieldH / 1.3));
	g.rim.scale.set(layout.shieldW / 1.04 * shieldScale, layout.shieldH / 1.04 * shieldScale, 1);
	// loop53: 出現が縁0.7等の二値だった。入りだけ寄せる(閃光は従来どおり即時)。
	const stanceFadeIn = Math.min(1, elapsed / .18);
	const stanceEnv = stanceFadeIn * stanceFadeIn * (3 - 2 * stanceFadeIn);
	g.shield.material.opacity = (.24 + pulse * .12) * stanceEnv + flash * .45;
	g.rim.material.opacity = (.6 + pulse * .2) * stanceEnv + flash * .3;
	// 構えの姿勢: 武器と腕を盾の後ろに構える(ため中はため側の構えを優先)
	// 2026/12/16 モーション点検loop10: 被弾・防御・着地・まねる・ため開始の
	// 腕姿勢も構え盾が上書きしていたため、その間は盾の追従だけにする。
	const stancePoseOpen = !mesh.userData.atkAnim && !mesh.userData.counterAnim && !mesh.userData.chargeGlow && !mesh.userData.coverAnim && !mesh.userData.coopAnim && !mesh.userData.victoryAnim && !(mesh.userData.overlayMotionCount > 0) && !mesh.userData.hitAnim && !mesh.userData.defendAnim && !mesh.userData.settleAnim && !mesh.userData.mimicAnim && !mesh.userData.chargeStartAnim;
	// loop52: 構え姿勢(武器-0.45/-0.7・腕-0.4)が出現・種別切替の瞬間に
	// 二値で入っていた。経過時間で寄せる。かばう飛び出し中は先に寄せ切り、
	// 構えの引き継ぎ(腕-0.4→-0.4)は従来どおり連続にする。
	{
		const poseDt = battleFxStepSeconds(g.posePrevMs || now, now);
		g.posePrevMs = now;
		const poseK = 1 - Math.exp(-10 * poseDt);
		const poseTarget = stancePoseOpen || mesh.userData.coverAnim ? 1 : 0;
		const poseCur = typeof g.poseBlend === "number" ? g.poseBlend : 0;
		g.poseBlend = poseCur + (poseTarget - poseCur) * poseK;
		const weaponTarget = g.kind === "counter" ? -.7 : -.45;
		const weaponCur = typeof g.weaponPoseCur === "number" ? g.weaponPoseCur : weaponTarget;
		g.weaponPoseCur = weaponCur + (weaponTarget - weaponCur) * poseK;
	}
	if (stancePoseOpen) {
		const parts = mesh.userData.motionParts;
		if (parts) {
			for (const p of parts) {
				if (!p.node) continue;
				if (p.role === "weapon" || p.role === "armR" || p.role === "armL" || p.role === "sideR" || p.role === "sideL" || p.role === "front") {
					// loop9: 待機角から構え角へ poseBlend で混合する
					const idleAngle = p.node.rotation.x;
					const target = p.baseX + (p.role === "weapon" ? g.weaponPoseCur : -.4);
					p.node.rotation.x = idleAngle + (target - idleAngle) * g.poseBlend;
				}
			}
		}
		if (mesh.userData.armL && mesh.userData.armR) {
			// 桜餅の腕は基準の垂れ角度(b.rx)を保ったまま構える(絶対値で上書きしない)
			const sakuraBases = mesh.userData.sakuramochiPartBases;
			const armBaseL = sakuraBases && sakuraBases.armL && typeof sakuraBases.armL.rx === "number" ? sakuraBases.armL.rx : 0;
			const armBaseR = sakuraBases && sakuraBases.armR && typeof sakuraBases.armR.rx === "number" ? sakuraBases.armR.rx : 0;
			// loop9: 腕も待機角から混合する
			const idleArmL = mesh.userData.armL.rotation.x;
			const idleArmR = mesh.userData.armR.rotation.x;
			mesh.userData.armL.rotation.x = idleArmL + (armBaseL - .4 - idleArmL) * g.poseBlend;
			mesh.userData.armR.rotation.x = idleArmR + (armBaseR - .4 - idleArmR) * g.poseBlend;
		}
	}
}
// 2026/12/11 追加(新とくぎ3案): 背水の一撃の光の粒と閃光。
// HPが低いほど(intensityが大きいほど)粒が増えて閃光が強くなる。
function spawnDesperateAuraParticle(mesh, intensity) {
	const bScene = window.battleScene;
	if (!bScene || !mesh) return;
	const color = intensity > .66 ? 0xff5a3c : intensity > .33 ? 0xff8a3c : 0xffb03c;
	const p = new THREE.Mesh(new THREE.SphereGeometry(.04 + intensity * .03, 6, 5), new THREE.MeshBasicMaterial({
		color,
		transparent: true,
		opacity: .9,
		depthWrite: false
	}));
	const ang = Math.random() * Math.PI * 2;
	const rad = .35 + Math.random() * .25;
	p.position.set(mesh.position.x + Math.cos(ang) * rad, mesh.position.y + .15 + Math.random() * .3, mesh.position.z + Math.sin(ang) * rad);
	markBattleTransient(p);
	bScene.add(p);
	const start = battleNow();
	const battleAtDesperate = window.battleState;
	let prevDesperateAt = start;
	(function animateDesperateParticle() {
		const desperateNow = battleNow();
		const desperateFrame = battleFxStepSeconds(prevDesperateAt, desperateNow) * 60;
		prevDesperateAt = desperateNow;
		const t = Math.min(1, (desperateNow - start) / 420);
		p.position.y += (.012 + intensity * .01) * desperateFrame;
		p.material.opacity = .9 * (1 - t);
		p.scale.setScalar(1 + t * .8);
		if (t >= 1 || battleAtDesperate && window.battleState !== battleAtDesperate) {
			try {
				bScene.remove(p);
				if (window.disposeModel) window.disposeModel(p);
			} catch (e) {}
			return;
		}
		requestAnimationFrame(animateDesperateParticle);
	})();
}
function spawnDesperateBurstFX(mesh, intensity) {
	const bScene = window.battleScene;
	if (!bScene || !mesh) return;
	if (typeof window.SFX !== "undefined" && typeof window.SFX.desperateStrike === "function") window.SFX.desperateStrike(intensity);
	const group = markBattleTransient(new THREE.Group());
	group.position.set(mesh.position.x, mesh.position.y + .55, mesh.position.z);
	const flash = new THREE.Mesh(new THREE.SphereGeometry(.4 + intensity * .35, 12, 8), new THREE.MeshBasicMaterial({
		color: 0xff7a3c,
		transparent: true,
		opacity: .55 + intensity * .3,
		depthWrite: false
	}));
	group.add(flash);
	const ring = new THREE.Mesh(new THREE.RingGeometry(.3, .44, 24), new THREE.MeshBasicMaterial({
		color: 0xffa03c,
		transparent: true,
		opacity: .8,
		side: THREE.DoubleSide,
		depthWrite: false
	}));
	ring.rotation.x = -Math.PI / 2;
	ring.position.y = -.5;
	group.add(ring);
	const sparks = [];
	const sparkCount = Math.round(6 + intensity * 12);
	for (let i = 0; i < sparkCount; i++) {
		const s = new THREE.Mesh(new THREE.SphereGeometry(.035, 5, 4), new THREE.MeshBasicMaterial({
			color: 0xffc46b,
			transparent: true,
			opacity: .95,
			depthWrite: false
		}));
		const ang = i / sparkCount * Math.PI * 2;
		s.userData.vx = Math.cos(ang) * (.5 + intensity * .5);
		s.userData.vz = Math.sin(ang) * (.5 + intensity * .5);
		s.userData.vy = .6 + Math.random() * .7;
		group.add(s);
		sparks.push(s);
	}
	bScene.add(group);
	const start = battleNow();
	const battleAtBurst = window.battleState;
	let prevBurstAt = start;
	(function animateDesperateBurst() {
		const burstNow = battleNow();
		const burstStepSec = battleFxStepSeconds(prevBurstAt, burstNow);
		prevBurstAt = burstNow;
		const burstFrame = burstStepSec * 60;
		const t = Math.min(1, (burstNow - start) / 380);
		flash.scale.setScalar(1 + t * (1.2 + intensity));
		flash.material.opacity = (.55 + intensity * .3) * (1 - t);
		ring.scale.setScalar(1 + t * (1.6 + intensity * 1.4));
		ring.material.opacity = .8 * (1 - t);
		for (const s of sparks) {
			s.position.x += s.userData.vx * burstStepSec;
			s.position.z += s.userData.vz * burstStepSec;
			s.position.y += s.userData.vy * burstStepSec;
			s.userData.vy -= .03 * burstFrame;
			s.material.opacity = .95 * (1 - t);
		}
		if (t >= 1 || battleAtBurst && window.battleState !== battleAtBurst) {
			try {
				bScene.remove(group);
				if (window.disposeModel) window.disposeModel(group);
			} catch (e) {}
			return;
		}
		requestAnimationFrame(animateDesperateBurst);
	})();
}
window.spawnDesperateBurstFX = spawnDesperateBurstFX;
// 2026/12/11 追加(新とくぎ3案): まねるの合図。まねた技の実行前に短い構えを重ねる。
// 顔カットの時間に重なるので、全体のテンポはほぼ増えない。
function playMimicPose(mesh) {
	if (!mesh || !mesh.userData) return;
	// loop57: ため開始と同じく腕の絶対値上書きで待機角度から0へ跳んでいた。
	// 開始角度を控えて従来の構え(-0.65)へ寄せる(ピーク・長さ不変)。
	mesh.userData.mimicAnim = {
		start: battleNow(),
		duration: 460,
		startPartPose: capturePartPoseStart(mesh),
		armLBaseX: mesh.userData.armL ? mesh.userData.armL.rotation.x : 0,
		armRBaseX: mesh.userData.armR ? mesh.userData.armR.rotation.x : 0
	};
	if (typeof window.SFX !== "undefined" && typeof window.SFX.mimicCopy === "function") window.SFX.mimicCopy();
	const bScene = window.battleScene;
	if (!bScene) return;
	for (let i = 0; i < 8; i++) {
		const p = new THREE.Mesh(new THREE.SphereGeometry(.035, 5, 4), new THREE.MeshBasicMaterial({
			color: 0xffe9a8,
			transparent: true,
			opacity: .95,
			depthWrite: false
		}));
		const ang = i / 8 * Math.PI * 2;
		p.position.set(mesh.position.x + Math.cos(ang) * .4, mesh.position.y + .25, mesh.position.z + Math.sin(ang) * .4);
		markBattleTransient(p);
		bScene.add(p);
		const start = battleNow();
		const battleAtMimic = window.battleState;
		let prevMimicAt = start;
		(function animateMimicSparkle() {
			const mimicNow = battleNow();
			const mimicFrame = battleFxStepSeconds(prevMimicAt, mimicNow) * 60;
			prevMimicAt = mimicNow;
			const t = Math.min(1, (mimicNow - start) / 440);
			p.position.y += .014 * mimicFrame;
			p.material.opacity = .95 * (1 - t);
			if (t >= 1 || battleAtMimic && window.battleState !== battleAtMimic) {
				try {
					bScene.remove(p);
					if (window.disposeModel) window.disposeModel(p);
				} catch (e) {}
				return;
			}
			requestAnimationFrame(animateMimicSparkle);
		})();
	}
}
window.playMimicPose = playMimicPose;
function updateMimicPoseForMesh(mesh) {
	const a = mesh.userData ? mesh.userData.mimicAnim : null;
	if (!a) return;
	const t = Math.min(1, (battleNow() - a.start) / a.duration);
	if (t >= 1) {
		delete mesh.userData.mimicAnim;
		return;
	}
	const hop = Math.sin(t * Math.PI);
	mesh.position.y += hop * .13;
	mesh.rotation.y += Math.sin(t * Math.PI * 2) * .35;
	const pulse = 1 + hop * .05;
	mesh.scale.set(mesh.scale.x * pulse, mesh.scale.y * (1 + hop * .04), mesh.scale.z * pulse);
	const parts = mesh.userData.motionParts;
	if (parts) {
		for (const p of parts) {
			if (!p.node) continue;
			if (p.role === "weapon") p.node.rotation.x = p.baseX - .8 * hop;
			else if (p.role === "armR" || p.role === "armL" || p.role === "sideR" || p.role === "sideL" || p.role === "front") p.node.rotation.x = p.baseX - .65 * hop;
		}
	}
	if (mesh.userData.armL && mesh.userData.armR) {
		const baseL = typeof a.armLBaseX === "number" ? a.armLBaseX : 0;
		const baseR = typeof a.armRBaseX === "number" ? a.armRBaseX : 0;
		mesh.userData.armL.rotation.x = baseL + (-.65 - baseL) * hop;
		mesh.userData.armR.rotation.x = baseR + (-.65 - baseR) * hop;
	}
	blendPartPoseStart(mesh, a.startPartPose, hop, (role) => role === "weapon" || role === "armR" || role === "armL" || role === "sideR" || role === "sideL" || role === "front");
}
// 2026/12/11 追加(新とくぎ3案): かばうの飛び出し。攻撃の予兆に重ねて短く前へ出て、
// 着弾まで構え、終わったら戻る。追加の待ち時間は入れない。
// 2026/12/16 変更(ユーザー最新指示): コマンド入力中と通常時は通常の立ち位置。
// 敵(味方)が攻撃してきた瞬間に、かばう役だけが急いで列の真ん中・最前列へ
// 来て受け止め、終わったら元の位置へ戻る。守られる側は集まらず、味方側・
// 敵側どちらも他の隊形は壊さない。受け止める位置で反撃まで保持し、反撃が
// 終わってから戻る。ダメージ・反撃威力/条件(頻度は party.ts 側)・攻撃時間・
// 当たる瞬間・カメラ基本構図は不変。
const COVER_CENTER_MOTION = {
	gatherMs: 320,
	holdMs: 1505,
	returnMs: 245,
	counterReturnMs: 350,
	frontStep: .5,
	hop: .05
};
window.COVER_CENTER_MOTION = COVER_CENTER_MOTION;
/**
* かばう役の行き先を決める純関数。members は定位置(baseX/baseZ)、
* covererIndex がかばう役、facing は相手方向(味方=-1、敵=+1)。
* かばう役だけが列の真ん中・最前列の少し前へ出て、守られる側を含む
* 他の全員は定位置のまま(stay)。coveredIndex は呼び出し側の互換用で、
* 行き先には使わない(守られる側を集めないため)。
* 真ん中は生存・表示中の列の平均、最前列はその中で相手に最も近い列。
*/
function coverCenterFormation(members, covererIndex, coveredIndex, facing) {
	void coveredIndex;
	const c = COVER_CENTER_MOTION;
	const targets = members.map((m) => ({
		x: m.x,
		z: m.z,
		role: "stay"
	}));
	const coverer = members[covererIndex];
	if (!coverer) return targets;
	const activeIdx = members.map((m, i) => m.active === false ? -1 : i).filter((i) => i >= 0);
	const pool = activeIdx.includes(covererIndex) ? activeIdx : [...activeIdx, covererIndex];
	const centerX = pool.reduce((sum, i) => sum + members[i].x, 0) / pool.length;
	const frontZ = facing < 0 ? Math.min(...pool.map((i) => members[i].z)) : Math.max(...pool.map((i) => members[i].z));
	targets[covererIndex] = {
		x: centerX,
		z: frontZ + facing * c.frontStep,
		role: "cover"
	};
	return targets;
}
window.coverCenterFormation = coverCenterFormation;
/** 急ぐ→保持→戻る の進み具合(0=定位置、1=真ん中)。両端で速度0。 */
function coverFormationStep(nowMs, anim) {
	const c = COVER_CENTER_MOTION;
	const fromStep = typeof anim.fromStep === "number" ? anim.fromStep : 0;
	const gatherEnd = anim.start + c.gatherMs;
	if (nowMs < gatherEnd) {
		const p = Math.min(1, Math.max(0, (nowMs - anim.start) / c.gatherMs));
		const eased = p * p * (3 - 2 * p);
		return fromStep + (1 - fromStep) * eased;
	}
	if (nowMs < anim.holdUntil) return 1;
	const returnMs = typeof anim.returnMs === "number" ? anim.returnMs : c.returnMs;
	const p = Math.min(1, Math.max(0, (nowMs - anim.holdUntil) / Math.max(1, returnMs)));
	const eased = p * p * (3 - 2 * p);
	return 1 - eased;
}
window.coverFormationStep = coverFormationStep;
/**
* かばう隊形の跳ね量。急ぐ・戻る間だけ hop、保持中は0(両端で0)。
* loop58: 戻り側に跳ねが無かった分と、連続攻撃で急ぎ直すときに
* 跳ねが0へ落ちる分をここでそろえる(fromHop は急ぎ直し前の跳ね量で、
* 新しい急ぎの間に消える。位置の fromStep と同じ考え方)。
*/
function coverFormationHop(nowMs, anim) {
	const c = COVER_CENTER_MOTION;
	const gatherP = Math.min(1, Math.max(0, (nowMs - anim.start) / c.gatherMs));
	if (gatherP < 1) {
		const hop = Math.sin(gatherP * Math.PI) * c.hop;
		const fromHop = typeof anim.fromHop === "number" ? anim.fromHop : 0;
		return Math.max(hop, fromHop * (1 - gatherP));
	}
	if (nowMs >= anim.holdUntil) {
		const returnMs = typeof anim.returnMs === "number" ? anim.returnMs : c.returnMs;
		const returnP = Math.min(1, Math.max(0, (nowMs - anim.holdUntil) / Math.max(1, returnMs)));
		return Math.sin(returnP * Math.PI) * c.hop;
	}
	return 0;
}
window.coverFormationHop = coverFormationHop;
function coverFormationAnimFor(mesh) {
	if (!mesh || !mesh.userData) return null;
	return mesh.userData.coverAnim || mesh.userData.coverGatherAnim || null;
}
/** 反撃の間も真ん中を保ち、反撃が終わってから戻る(受け止め→反撃→戻るを連続に)。 */
function extendCoverFormationForCounter(mesh, counterDurationMs) {
	const a = mesh && mesh.userData ? mesh.userData.coverAnim : null;
	if (!a) return;
	const holdUntil = battleNow() + counterDurationMs;
	if (a.holdUntil < holdUntil) a.holdUntil = holdUntil;
	a.returnMs = COVER_CENTER_MOTION.counterReturnMs;
}
function playCoverStepMotion(mesh, coveredMesh) {
	if (!mesh || !mesh.userData) return;
	const now = battleNow();
	// 連続攻撃: まだ真ん中にいる間は保持だけ延ばす。戻りかけていたら、
	// いまの位置(fromStep)から跳ばずに真ん中へ急ぎ直す。
	if (mesh.userData.coverAnim) {
		const anim = mesh.userData.coverAnim;
		const step = coverFormationStep(now, anim);
		if (step < 1) {
			anim.fromHop = coverFormationHop(now, anim);
			anim.start = now;
			anim.fromStep = step;
		}
		if (anim.holdUntil < now + COVER_CENTER_MOTION.holdMs) {
			anim.holdUntil = now + COVER_CENTER_MOTION.holdMs;
		}
		anim.returnMs = COVER_CENTER_MOTION.returnMs;
		return;
	}
	const enemyModels = window.enemyBattleModels || [];
	const allyModelsPool = window.allyModels || [];
	const isEnemy = enemyModels.includes(mesh);
	const facing = isEnemy ? 1 : -1;
	const pool = (isEnemy ? enemyModels : allyModelsPool).filter(Boolean);
	const members = pool.map((m) => {
		const entity = m.userData ? m.userData.fighter || m.userData.enemy : null;
		const alive = !entity || typeof entity.hp !== "number" || entity.hp > 0;
		return {
			x: typeof m.userData?.baseX === "number" ? m.userData.baseX : m.position.x,
			z: typeof m.userData?.baseZ === "number" ? m.userData.baseZ : m.position.z,
			active: m.visible !== false && alive && !m.userData?.fainted && !m.userData?.defeatAnim
		};
	});
	const covererIndex = pool.indexOf(mesh);
	if (covererIndex < 0) {
		// 列にいないモデル(単体表示等)は従来どおり少し前へ出るだけにする
		mesh.userData.coverAnim = {
			start: now,
			holdUntil: now + COVER_CENTER_MOTION.holdMs,
			returnMs: COVER_CENTER_MOTION.returnMs,
			fromStep: 0,
			fromX: mesh.position.x,
			fromZ: mesh.position.z,
			armLBaseX: mesh.userData.armL ? mesh.userData.armL.rotation.x : 0,
			armRBaseX: mesh.userData.armR ? mesh.userData.armR.rotation.x : 0,
			toX: mesh.position.x,
			toZ: mesh.position.z + facing * .35,
			leader: mesh,
			group: [mesh],
			startPartPose: capturePartPoseStart(mesh)
		};
		return;
	}
	const coveredIndex = coveredMesh ? pool.indexOf(coveredMesh) : -1;
	const targets = coverCenterFormation(members, covererIndex, coveredIndex, facing);
	const target = targets[covererIndex];
	// 動くのはかばう役だけ。守られる側には寄せアニメを作らない。
	mesh.userData.coverAnim = {
		start: now,
		holdUntil: now + COVER_CENTER_MOTION.holdMs,
		returnMs: COVER_CENTER_MOTION.returnMs,
		fromStep: 0,
		fromX: members[covererIndex].x,
		fromZ: members[covererIndex].z,
		armLBaseX: mesh.userData.armL ? mesh.userData.armL.rotation.x : 0,
		armRBaseX: mesh.userData.armR ? mesh.userData.armR.rotation.x : 0,
		toX: target.x,
		toZ: target.z,
		leader: mesh,
		group: [mesh],
		startPartPose: capturePartPoseStart(mesh)
	};
}
window.playCoverStepMotion = playCoverStepMotion;
function updateCoverStepForMesh(mesh) {
	const a = coverFormationAnimFor(mesh);
	if (!a) return;
	const now = battleNow();
	// 旧版の寄せアニメが残っていた場合も、かばう役が倒れたら解く
	const leader = a.leader;
	if (leader && leader !== mesh && (leader.userData?.fainted || leader.userData?.defeatAnim) && a.holdUntil > now) {
		a.holdUntil = now;
		a.returnMs = COVER_CENTER_MOTION.returnMs;
	}
	const step = coverFormationStep(now, a);
	if (now >= a.holdUntil + (typeof a.returnMs === "number" ? a.returnMs : COVER_CENTER_MOTION.returnMs)) {
		if (mesh.userData.coverAnim === a) delete mesh.userData.coverAnim;
		if (mesh.userData.coverGatherAnim === a) delete mesh.userData.coverGatherAnim;
		return;
	}
	mesh.position.x += (a.toX - a.fromX) * step;
	mesh.position.z += (a.toZ - a.fromZ) * step;
	// 急ぐ・戻る間だけ小さく跳ねる(保持中は接地。両端で0)
	mesh.position.y += coverFormationHop(now, a);
	// 旧版の寄せアニメ(守られる側)は腕を構えない
	if (!mesh.userData.coverAnim) return;
	const brace = Math.min(1, step * 1.4);
	// 反撃中は腕・武器を反撃モーション(かばう反撃は通常攻撃モーション)に
	// 任せる(飛び出しの構えで上書きしない)
	if (mesh.userData.counterAnim || mesh.userData.atkAnim) return;
	const parts = mesh.userData.motionParts;
	if (parts) {
		for (const p of parts) {
			if (!p.node) continue;
			if (p.role === "weapon") p.node.rotation.x = p.baseX - .45 * brace;
			else if (p.role === "armR" || p.role === "armL" || p.role === "sideR" || p.role === "sideL" || p.role === "front") p.node.rotation.x = p.baseX - .4 * brace;
		}
	}
	if (mesh.userData.armL && mesh.userData.armR) {
		const baseL = typeof a.armLBaseX === "number" ? a.armLBaseX : 0;
		const baseR = typeof a.armRBaseX === "number" ? a.armRBaseX : 0;
		mesh.userData.armL.rotation.x = baseL + (-.4 - baseL) * brace;
		mesh.userData.armR.rotation.x = baseR + (-.4 - baseR) * brace;
	}
	// loop9: かばう構え(brace)のパーツを開始角から寄せる(戻りも同じ包絡)
	blendPartPoseStart(mesh, a.startPartPose, brace, (role) => role === "weapon" || role === "armR" || role === "armL" || role === "sideR" || role === "sideL" || role === "front");
}
/** パーツを3拍子で動かす。技の種類で発動の形を変える */
function applyMotionParts(mesh, t, strikeT, motionType, profile) {
	const parts = mesh.userData ? mesh.userData.motionParts : undefined;
	if (!parts) return;
	// 腕と武器は登録のあとに付くことがあるので、振る直前に拾い直す
	claimWeaponPart(mesh, parts);
	if (!parts.length) return;
	const hasWeapon = parts.some((p) => p.role === "weapon");
	const weaponKind = mesh.userData ? String(mesh.userData.weaponKind || "sword") : "sword";
	const amp = profile && typeof profile.flavorAmp === "number" ? profile.flavorAmp : 1;
	const spinDir = profile && profile.spinDir === -1 ? -1 : 1;
	const armStyle = profile ? profile.armStyle : "";
	// 転がる・回る本体ではパーツの振りも弱める(軸の重なりで崩れないように)
	const swingScale = motionType === "roll" || motionType === "spin" ? .5 : 1;
	const sr = Math.max(.1, Math.min(.9, strikeT));
	const sharp = !!(profile && profile.swingSharp);
	// sharp: 構えの保持を少し早く完成させ、溜めたまま振りに入る
	// loop52: windupHold は着弾(sr)で1→0へ切れ、boltの腕が1.1・武器が0.95、
	// 杖が0.7rad1フレームで跳んでいた。振り始め(sr-0.16)から着弾までに
	// 二乗で消してつなぐ(着弾の姿勢は従来どおり hold=0、構え保持も不変)。
	const windupReleaseStart = Math.max(.05, sr - .16);
	const windupHold = t >= sr ? 0 : t <= windupReleaseStart ? Math.min(1, t / Math.max(.05, sr - (sharp ? .2 : .16))) : Math.pow(1 - (t - windupReleaseStart) / Math.max(.01, sr - windupReleaseStart), 2);
	// 平手打ち・爪・頭突きは本体に専用の腕の動きがあるので、腕系パーツはそちらに任せる
	const dedicatedArms = motionType === "slap" || motionType === "claw" || motionType === "dragonClaw" || motionType === "doubleSlap" || motionType === "headbutt" || motionType === "fishing";
	// 自然な動きにするため、パーツごとに少し遅れて追いかける(腕が先、帽子やしっぽは後)
	const lagFor = (role) => role === "head" ? .02 : role === "top" ? .05 : role === "back" ? .06 : role === "legL" || role === "legR" ? .03 : 0;
	for (const p of parts) {
		const n = p.node;
		if (!n) continue;
		if (dedicatedArms && (p.role === "armR" || p.role === "armL" || p.role === "sideR" || p.role === "sideL" || p.role === "front")) continue;
		const swing = motionPartSwing(Math.max(0, t - lagFor(p.role)), strikeT, sharp) * swingScale;
		if (p.role === "weapon") {
			// 武器を振る: 構えで後ろへ引いて、当たる瞬間に振り抜く。種類で振り方を変える
			if (motionType === "fishing") {
				// 一本釣り系: 竿そのものを構え→投げる→引く→釣り上げるで振る。
				// 引く拍子では竿先がしなるよう横へも少し倒す。
				const fp = fishingMotionPose(t);
				// 2026/12/14 実機指摘「タケオの技が少し変」: 竿が背中の後ろで斜めに
				// 固定され、手が竿に触れていなかった。技の間だけ竿の握りを体の前へ
				// 出し、斜めの倒れも弱めて、両手で持つ形に寄せる(終われば戻る)。
				// loop52: 竿の握り位置が開始・終了で基準位置と二値で切り替わっていた。
				// 構えで寄せ、釣り上げで戻す(当たる瞬間は従来の握り位置のまま)。
				const grip = fp.stance * (1 - fp.lift);
				// 2026/12/29監査修正: 握り座標(-0.16,1.04,0.44)は手組み版のモデル空間。
				// GLB版の竿は胸ボーンの子(propRod)で空間が違うため、そのまま入れると
				// 竿が頭上に浮いて手が届かなかった(実測 rodWorld y0.66→1.95)。
				// GLB版はモデル空間の握り位置を親ボーン空間へ変換してから寄せる。
				if (mesh.userData && mesh.userData.isTakeoGlb && n.parent && typeof mesh.localToWorld === "function" && typeof n.parent.worldToLocal === "function") {
					// 2026/12/29両手握り: 竿を体の前で斜め(竿先は左上)に構える専用姿勢。
					// 握り中心を軸に回し、両手IK(applyTakeoRodGrip)が竿軸を掴む。
					// 構えで竿先を後ろへ、投げで前へ、引く拍子で戻す(時刻・数値は不変)。
					const pitch = fp.rodPitch * .45;
					const roll = 1.274 - fp.rodBend * .15 * spinDir;
					const qModel = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, 0, roll, "XYZ"));
					const gripCenter = new THREE.Vector3(.03 - .04 * fp.cast + .06 * fp.pull, .9 + .06 * fp.cast - .06 * fp.pull, .37 + .07 * fp.cast - .04 * fp.pull);
					const gripLocal = new THREE.Vector3(-.686, .117, -.193);
					const pivotModel = gripCenter.sub(gripLocal.clone().applyQuaternion(qModel));
					mesh.updateMatrixWorld(true);
					const pivotLocal = n.parent.worldToLocal(mesh.localToWorld(pivotModel));
					n.position.set(p.basePosX + (pivotLocal.x - p.basePosX) * grip, p.basePosY + (pivotLocal.y - p.basePosY) * grip, p.basePosZ + (pivotLocal.z - p.basePosZ) * grip);
					const meshQuat = new THREE.Quaternion();
					mesh.getWorldQuaternion(meshQuat);
					const parentQuat = new THREE.Quaternion();
					n.parent.getWorldQuaternion(parentQuat);
					const qLocal = parentQuat.invert().multiply(meshQuat).multiply(qModel);
					const qBase = new THREE.Quaternion().setFromEuler(new THREE.Euler(p.baseX, p.baseY, p.baseZ));
					n.quaternion.copy(qBase.slerp(qLocal, grip));
				} else {
					const gripX = -.16;
					const gripY = 1.04;
					const gripZ = .44;
					n.position.set(p.basePosX + (gripX - p.basePosX) * grip, p.basePosY + (gripY - p.basePosY) * grip, p.basePosZ + (gripZ - p.basePosZ) * grip);
					n.rotation.x = p.baseX + fp.rodPitch;
					n.rotation.z = p.baseZ * .35 + fp.rodBend * .38 * spinDir + Math.sin(t * Math.PI * 10) * .03 * fp.rodBend;
				}
			} else if (weaponKind === "fishingRod") {
				// タケオの通常攻撃など: 竿は剣のように振らず、控えめに追従させる
				n.rotation.x = p.baseX + swing * .55 * amp;
				n.rotation.z = p.baseZ + swing * .22 * spinDir * amp;
			} else if (motionType === "bolt") {
				// 撃つ技: 武器を掲げてから前に出す
				n.rotation.x = p.baseX - windupHold * .95 + swing * .55;
			} else if (weaponKind === "spear") {
				// 槍: 引いてから突き出す
				n.rotation.x = p.baseX + swing * .5 * amp;
				n.position.z = p.basePosZ + swing * .24;
			} else if (weaponKind === "hammer") {
				// ハンマー: 大きく振りかぶって叩き下ろす
				n.rotation.x = p.baseX + swing * 1.4 * amp;
			} else if (weaponKind === "staff") {
				// 杖: 掲げてから振り下ろす
				n.rotation.x = p.baseX - windupHold * .7 + swing * .95 * amp;
			} else if (weaponKind === "scissors") {
				// ハサミ: 振りながら開閉する
				n.rotation.x = p.baseX + swing * .95 * amp;
				n.rotation.z = p.baseZ + Math.sin(t * Math.PI * 4) * .16 * Math.abs(swing);
			} else {
				// 剣: 斜めに振り抜く。画面で軌跡が読めるよう、横方向の振りも大きくする
				n.rotation.x = p.baseX + swing * 1.25 * amp;
				n.rotation.y = p.baseY + swing * .35 * spinDir * amp;
				n.rotation.z = p.baseZ + swing * .85 * spinDir * amp;
			}
		} else if (p.role === "armR" || p.role === "sideR" || p.role === "front") {
			// 武器を持つ右腕は肩から大きく振る
			let v = swing * (hasWeapon && p.role === "armR" ? 1.05 : .85) * amp;
			if (motionType === "bolt") v = -windupHold * 1.1 + swing * .5;
			if (motionType === "slash" && p.role !== "front") n.rotation.z = p.baseZ + swing * .9 * spinDir;
			n.rotation.x = p.baseX + v;
		} else if (p.role === "armL" || p.role === "sideL") {
			// 武器を持つときは反対の腕が反動で引く
			let v = (hasWeapon && p.role === "armL" ? -swing * .4 : armStyle === "alternate" ? -swing * .6 : swing * .85) * amp;
			if (motionType === "bolt") v = -windupHold * 1.1 + swing * .5;
			n.rotation.x = p.baseX + v;
		} else if (p.role === "head") {
			n.rotation.x = p.baseX - swing * (motionType === "breath" ? .34 : .18);
		} else if (p.role === "top") {
			n.rotation.z = p.baseZ + swing * .25 * spinDir;
			n.position.y = p.basePosY + Math.abs(swing) * .03;
		} else if (p.role === "back") {
			n.rotation.x = p.baseX - swing * .5;
		} else if (p.role === "legL" || p.role === "legR") {
			n.rotation.x = p.baseX - swing * .3;
		}
	}
}
function resetMotionParts(mesh) {
	const parts = mesh.userData ? mesh.userData.motionParts : undefined;
	if (!parts) return;
	for (const p of parts) {
		if (!p.node) continue;
		p.node.rotation.set(p.baseX, p.baseY, p.baseZ);
		if (typeof p.basePosX === "number") p.node.position.x = p.basePosX;
		p.node.position.y = p.basePosY;
		p.node.position.z = p.basePosZ;
	}
}
window.applyMotionParts = applyMotionParts;
window.resetMotionParts = resetMotionParts;
window.motionPartSwing = motionPartSwing;
function triggerAttackMotion(mesh, dir, type = "normal", meta = {}) {
	if (!mesh) return;
	// 2026/12/16 委任判断の最終防衛: 協力・対戦・まねる等の再生経路から
	// spin/jump がそのまま届いても、おこげ龍だけは爪/咆哮へ替える。
	// 必殺技の専用見せ方(bossUltimate)は対象外。置き換え先は長さ・着弾・
	// 音・カメラ寄りが同一なので、呼び出し側の時刻計算はそのまま合う。
	if (!meta.bossUltimate && (type === "spin" || type === "jump")) {
		type = resolveCharacterElementMotion(mesh, meta.element, type);
	}
	// loop14: 支援・反応・アイテム等のoverlay尾に攻撃が重なると、2つの
	// 書き込みが競合し、overlay終了時の定位置戻しが踏み込みを潰していた。
	// 攻撃開始でoverlayを見た目だけ畳む(効果の発生時刻・数値は不変)。
	// 2027/01/02 kani指摘「第二形態の攻撃モーションが合っていない」:
	// 第二形態GLBのクリップ(振る/爪/叩きつけ/ブレス/咆哮/技)に外側の
	// 全身回転・転がり・横揺れを重ねない。召喚・分身・腐敗はその場で
	// 構える動きへ、汎用の回転・転がり・揺れは爪振りへ寄せる。
	// 攻撃時間・当たる瞬間は timingMotion 側で従来値を保持する。
	const isFinalBossForm2 = mesh.userData && mesh.userData.finalBossForm === "form2";
	if (isFinalBossForm2 && !meta.bossUltimate) {
		if (meta.actionKind === "summon" || meta.actionKind === "clone" || meta.actionKind === "corruption") type = "normal";
		else if (type === "spin" || type === "roll") type = "claw";
		else if (type === "wobble" || type === "jump") type = "bodyslam";
	}
	if (typeof cancelOverlayMotionsForMesh === "function") cancelOverlayMotionsForMesh(mesh);
	const enemyModels = window.enemyBattleModels || [];
	const isEnemyAttacker = enemyModels.includes(mesh);
	// 2026/12/21: 見た目の動き(type)と攻撃時間・当たる瞬間(timingMotion)を分ける。
	// ボスの通常/とくぎを見た目だけ変え、従来の必殺styleの時間・着弾を保持する。
	const timingType = meta && typeof meta.timingMotion === "string" && meta.timingMotion ? meta.timingMotion : type;
	const duration = getAttackMotionDuration(timingType, isEnemyAttacker);
	// 2026/11/12 追加: 主人公の3Dモデルは、技の種類に合わせて殴る/蹴るの動きも流す(体ごとの前進などは従来どおり下の処理)
	// 2026/12/16 修正(loop13): クリップ(0.42/0.58秒)がモーションより先に終わり
	// 着弾前に待機へ戻っていたため、モーション長を渡して終端を合わせる。
	// 逃走('flee')は攻撃クリップではなく歩行クリップを繰り返す。
	if (mesh.userData && mesh.userData.isBlockyHero && !mesh.userData.fainted && typeof window.playBlockyHeroClip === "function") {
		if (type === "flee") window.playBlockyHeroClip(mesh, "walk", { loop: true });
		else window.playBlockyHeroClip(mesh, type === "jump" || type === "spin" ? "attack-kick-right" : "attack-melee-right", { durationMs: duration });
	}
	const bx = mesh.userData.baseX !== undefined ? mesh.userData.baseX : mesh.position.x;
	const bz = mesh.userData.baseZ !== undefined ? mesh.userData.baseZ : mesh.position.z;
	let atkDir = isEnemyAttacker ? {
		x: dir.x * 1.45,
		z: dir.z * 1.45
	} : dir;
	// 2026/11/19 追加: 敵の近接系の動き(ふつう/回る/跳ぶ/ゆれる/転がる)は、狙った相手の方向へ少し斜めに踏み込む。
	// 以前は、誰を狙っていてもまっすぐ前(+z)へ突っ込むだけで、「誰を攻撃しているか」が分かりにくかった。
	// 横へのずれは控えめ(最大でも前進の半分)にして、隣の味方に突き抜けたり、見た目が大きく崩れないようにする。
	if (isEnemyAttacker && meta && meta.targetMesh && meta.targetMesh.position && (ENEMY_AIMABLE_MOTIONS.indexOf(type) !== -1 || ENEMY_SPECIAL_AIMABLE_MOTIONS.indexOf(type) !== -1)) {
		const toZ = meta.targetMesh.position.z - bz;
		if (toZ > .5) {
			const ratio = Math.max(-.5, Math.min(.5, (meta.targetMesh.position.x - bx) / toZ));
			atkDir = {
				x: atkDir.z * ratio,
				z: atkDir.z
			};
		}
	}
	// 2026/12/09 追加: キャラごとのモーション・演出プロファイル。updateAttackMotions が
	// 本体の動きにキャラごとの味付けを重ねるために、ここで atkAnim に持たせる。
	const characterProfile = characterMotionProfileForMesh(mesh);
	// loop9: 進行中の本体モーションを上書きするときは、現在姿勢から
	// 200msで新しい攻撃姿勢へ寄せる(着弾時刻・攻撃時間は不変)。
	// かばう・反撃・まねる・ため開始の加算式が重なっている間は、その
	// 加算が連続性を担うので二重に寄せない。
	const overwriteBlend = (() => {
		const ud = mesh.userData;
		const additive = ud.coverAnim || ud.coverGatherAnim || ud.counterAnim || ud.mimicAnim || ud.chargeStartAnim;
		const main = ud.atkAnim || ud.hitAnim || ud.settleAnim || ud.defendAnim || ud.enterAnim || ud.coopAnim || ud.victoryAnim;
		if (additive || !main) return null;
		return {
			start: battleNow(),
			from: captureIdleReturnPose(mesh)
		};
	})();
	mesh.userData.atkAnim = {
		overwriteBlend,
		start: battleNow(),
		duration,
		dir: atkDir,
		type,
		baseX: bx,
		baseZ: bz,
		baseY: mesh.position.y,
		meta: meta || {},
		isEnemy: isEnemyAttacker,
		bossUltimate: !!meta?.bossUltimate,
		// 2026/12/11 追加: 爆発系の技は「溜め→爆発→反動」の見せ方を重ねる
		explosion: !!meta?.explosion,
		explosionFired: false,
		// 2026/12/11 追加: ため攻撃の解放は、当たる瞬間に閃光と伸びを重ねる
		chargeRelease: !!meta?.chargeRelease,
		chargeReleaseFired: false,
		// 2026/12/11 追加: 背水の一撃は、HPが低いほど光と震えを強くする(0=満タン〜1=瀕死)
		desperateIntensity: Math.max(0, Math.min(1, Number(meta?.desperateIntensity) || 0)),
		desperateFired: false,
		desperateLastSpawn: 0,
		bossMotion: meta?.bossMotion || null,
		actionKind: meta?.actionKind || null,
		timingType,
		// 拳オーバーレイ(models-food-monsters)が本体と同じ式で進行度を寄せ替え、
		// 見た目の山を着弾時刻へ合わせるための比率(攻撃時間・着弾時刻は不変)
		visualStrikeRatio: (() => {
			const key = type === "normal" || type === undefined ? isEnemyAttacker ? "normal_enemy" : "normal_ally" : type;
			const multi = typeof ATTACK_MOTION_MULTI_STRIKE_RATIOS !== "undefined" ? ATTACK_MOTION_MULTI_STRIKE_RATIOS[key] : null;
			return Array.isArray(multi) && multi.length ? multi[multi.length - 1] : (typeof ATTACK_MOTION_STRIKE_RATIOS !== "undefined" ? ATTACK_MOTION_STRIKE_RATIOS[key] : undefined) ?? .5;
		})(),
		timingStrikeRatio: (() => {
			const key = timingType === "normal" || timingType === undefined ? isEnemyAttacker ? "normal_enemy" : "normal_ally" : timingType;
			const multi = typeof ATTACK_MOTION_MULTI_STRIKE_RATIOS !== "undefined" ? ATTACK_MOTION_MULTI_STRIKE_RATIOS[key] : null;
			return Array.isArray(multi) && multi.length ? multi[multi.length - 1] : (typeof ATTACK_MOTION_STRIKE_RATIOS !== "undefined" ? ATTACK_MOTION_STRIKE_RATIOS[key] : undefined) ?? .5;
		})(),
		characterProfile,
		// 2026/12/13 ユーザー指示: ゴーレム/龍の技モーションに溜めを作る。
		// 必殺・とくぎ・ブレスだけを対象にし、通常攻撃と全体の長さ・着弾は変えない。
		bossSkillChargeKind: typeof bossSkillChargeKindForMesh === "function" ? bossSkillChargeKindForMesh(mesh) : null,
		bossSkillCharge: typeof bossSkillChargeKindForMesh === "function" && !!bossSkillChargeKindForMesh(mesh) && (!!meta?.bossUltimate || !!meta?.skillCharge || type === "breath")
	};
	// 2026/12/03 追加: おにぎりロード(巨大ボス)の 'smash'(槌系)の動きだけは、
	// 金の槌を大きく振りかぶって叩きつける専用モーションにする(updateAttackMotions 側で分岐)。
	// 時間(1600ms)と着弾の比率(0.56)は 'smash' のままなので、呼び出し側の
	// ダメージのタイミング計算(getAttackMotionStrikeDelay)は今まで通り合う。
	if (mesh.userData.isGiantBoss && type === "smash") {
		mesh.userData.atkAnim.lordSmash = true;
	}
	// 2026/12/04 追加: のこりび菌王(最終形態)専用の合図。攻撃中も王冠の炎が燃え上がり、
	// 必殺技は専用の誇張したブレス+噴火演出になる(updateAttackMotions 側で分岐)。
	// 時間と着弾の比率は元の type のままなので、呼び出し側のダメージのタイミングは
	// 今まで通り合う。bossName は battle-scene.ts が敵モデルに付けた名前で判定する。
	if (mesh.userData.isBoss && mesh.userData.bossName === "のこりび菌王") {
		mesh.userData.atkAnim.emberKing = true;
		if (meta && meta.bossUltimate) {
			mesh.userData.atkAnim.emberUltimate = true;
			mesh.userData.atkAnim.emberAwakened = !!mesh.userData.phase2;
		}
	}
	// 2027/01/02 kani指摘: ラスボス(菌王第一形態ベタベタ・第二形態のこりび)は
	// 攻撃時に横へ揺れない。外側モーションの横sin成分(wobbleの横傾き・
	// jumpの横ずれ・tremble味付けの横傾き)だけを止める。前進・上下・回転・
	// 攻撃時間・当たる瞬間と、GLB内側クリップの振りは素材どおり不変。
	const atkProfileName = characterProfile && characterProfile.name;
	if (!mesh.userData.isDrawnAllyModel && (atkProfileName === "ベタベタ菌王" || atkProfileName === "のこりび菌王" || mesh.userData.finalBossForm === "form1" || mesh.userData.finalBossForm === "form2")) {
		mesh.userData.atkAnim.noLateralSway = true;
	}
	// 2027/01/02 kani指摘: ラスボス攻撃の豪華化。第二形態を主役に
	// ため・振り上げ間・突進・着弾の大きさ・反動・戻りを外側へ重ねる
	// (updateAttackMotions の finalBossGrandPose)。第一形態は弱め。
	// 技の重さで振幅を変える: 叩きつけ系は大きく、召喚・分身・腐敗は
	// その場の構え中心に控えめ、ブレスは本体が既に誇張済みなので中くらい。
	// 描いた味方・逃走は対象外。攻撃時間・当たる瞬間・数値は不変。
	if (!mesh.userData.isDrawnAllyModel && type !== "flee") {
		const grandForm = mesh.userData.finalBossForm === "form2" || atkProfileName === "のこりび菌王" ? 2 : mesh.userData.finalBossForm === "form1" || atkProfileName === "ベタベタ菌王" ? 1 : 0;
		if (grandForm > 0) {
			const kindAmp = meta.actionKind === "summon" || meta.actionKind === "clone" || meta.actionKind === "corruption" ? .65 : type === "smash" ? 1.25 : type === "claw" ? 1.15 : type === "bodyslam" ? .7 : type === "breath" ? meta.bossUltimate ? .85 : .6 : type === "bolt" ? .8 : 1;
			mesh.userData.atkAnim.finalBossGrand = kindAmp * (grandForm === 2 ? 1 : .55);
		}
	}
	// 2026/12/03 追加: 単体の近接攻撃は、狙った相手の前まで近づいてから当てる。
	// 移動量だけをここで計算して atkAnim に持たせ、実際の移動は updateAttackMotions が
	// モーションの位置へ上乗せする(行動時間・着弾のタイミングは今まで通り)。
	const approachTarget = meta && meta.targetMesh ? meta.targetMesh : null;
	if (approachTarget && approachTarget !== mesh && !(meta && meta.bossUltimate) && !mesh.userData.isGiantBoss) {
		// かばう隊形で真ん中へ出ている相手には、その位置へ踏み込む
		// (定位置へ踏み込むと、受け止めるかばう役と攻撃がずれて見える)
		const coverTargetAnim = approachTarget.userData ? approachTarget.userData.coverAnim || approachTarget.userData.coverGatherAnim : null;
		const tBaseX = coverTargetAnim && typeof coverTargetAnim.toX === "number" ? coverTargetAnim.toX : approachTarget.userData && approachTarget.userData.baseX !== undefined ? approachTarget.userData.baseX : approachTarget.position.x;
		const tBaseZ = coverTargetAnim && typeof coverTargetAnim.toZ === "number" ? coverTargetAnim.toZ : approachTarget.userData && approachTarget.userData.baseZ !== undefined ? approachTarget.userData.baseZ : approachTarget.position.z;
		const worldHeightOf = (m) => {
			const top = m.userData && typeof m.userData.modelTopY === "number" ? m.userData.modelTopY : 1;
			const sc = m.userData && typeof m.userData.baseScale === "number" ? m.userData.baseScale : 1;
			return Math.max(.4, top * sc);
		};
		const strikeDelaysFn = typeof getAttackMotionStrikeDelays === "function" ? getAttackMotionStrikeDelays : window.getAttackMotionStrikeDelays;
		const strikeDelays = typeof strikeDelaysFn === "function" ? strikeDelaysFn(timingType, isEnemyAttacker) : [];
		const lastStrike = strikeDelays[strikeDelays.length - 1];
		const travel = computeAttackApproachTravel({
			type,
			isEnemy: isEnemyAttacker,
			dirX: atkDir.x,
			dirZ: atkDir.z,
			// かばう反撃は真ん中から踏み込む分だけ移動量を減らす(着弾位置を合わせる)
			baseX: typeof meta.approachBaseX === "number" ? meta.approachBaseX : bx,
			baseZ: typeof meta.approachBaseZ === "number" ? meta.approachBaseZ : bz,
			targetX: tBaseX,
			targetZ: tBaseZ,
			attackerHeight: worldHeightOf(mesh),
			targetHeight: worldHeightOf(approachTarget),
			strikeRatio: duration > 0 && typeof lastStrike === "number" ? lastStrike / duration : .5
		});
		if (travel) {
			mesh.userData.atkAnim.travelX = travel.x;
			mesh.userData.atkAnim.travelZ = travel.z;
			mesh.userData.atkAnim.travelStrike = travel.strikeRatio;
		}
	}
	// 2026/11/19 追加: 遠距離の弾の攻撃は、弾の演出(光を溜める→相手へ飛ぶ)を一緒に始める
	// 2026/12/09 変更: 踏み込みの軌跡は敵にも出す(キャラの色・形で出るので、敵の攻撃でも
	// 誰の動きか分かる)。軌跡の向きは spawnDashTrailFX 側で陣営に合わせて逆にする。
	if (type === "bolt") {
		try {
			spawnBoltProjectileFX(mesh, meta && meta.targetMesh || null, meta && meta.element || "light");
		} catch (e) {}
	} else if (type === "fishing") {
		try {
			spawnFishingCastFX(mesh, meta && meta.targetMesh || null);
		} catch (e) {}
	} else if (type !== "breath") {
		try {
			spawnDashTrailFX(mesh);
		} catch (e) {}
	}
	const variantFn = window.variantForMotion;
	if (typeof variantFn === "function" && !(meta && meta.keepCameraVariant)) {
		battleActionVariant = variantFn(type);
	}
}
/* ---------------------------------------------------------
一本釣り系の糸・針・水しぶき・跳ねる魚 (2026/12/13 追加)
針は投げる拍子で相手へ飛び、当たる瞬間(0.5)に届く。
引く拍子は糸が張って震え、釣り上げる拍子で魚が跳ねて針が戻る。
粒は水しぶき12個まで。失敗してもダメージ処理には影響しない。
--------------------------------------------------------- */
function spawnFishingCastFX(mesh, targetMesh) {
	const bScene = window.battleScene;
	if (!mesh || !bScene) return;
	const enemyModels = window.enemyBattleModels || [];
	const forwardZ = enemyModels.includes(mesh) ? 1 : -1;
	const baseX = mesh.userData.baseX !== undefined ? mesh.userData.baseX : mesh.position.x;
	const baseZ = mesh.userData.baseZ !== undefined ? mesh.userData.baseZ : mesh.position.z;
	const goal = targetMesh && targetMesh.position ? new THREE.Vector3(targetMesh.position.x, .85, targetMesh.position.z) : new THREE.Vector3(baseX, .85, baseZ + forwardZ * 3.2);
	const group = markBattleTransient(new THREE.Group());
	const hook = new THREE.Group();
	const hookRing = new THREE.Mesh(new THREE.TorusGeometry(.09, .022, 8, 16, Math.PI * 1.45), new THREE.MeshBasicMaterial({ color: 0xf2f2f2 }));
	hookRing.rotation.z = Math.PI * .78;
	const lure = new THREE.Mesh(new THREE.SphereGeometry(.075, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd36b }));
	lure.position.y = .1;
	hook.add(hookRing);
	hook.add(lure);
	group.add(hook);
	const lineMat = new THREE.MeshBasicMaterial({
		color: 0xdff4ff,
		transparent: true,
		opacity: .95
	});
	const line = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 1, 6), lineMat);
	group.add(line);
	// 跳ねる魚(釣り上げる拍子だけ見える)
	const fish = new THREE.Group();
	const fishBody = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 10), new THREE.MeshBasicMaterial({
		color: 8377576,
		transparent: true,
		opacity: .95
	}));
	fishBody.scale.set(1.7, .72, .55);
	const fishTail = new THREE.Mesh(new THREE.ConeGeometry(.16, .3, 8), new THREE.MeshBasicMaterial({
		color: 5220552,
		transparent: true,
		opacity: .95
	}));
	fishTail.position.x = -.42;
	fishTail.rotation.z = Math.PI / 2;
	fish.add(fishBody);
	fish.add(fishTail);
	fish.visible = false;
	group.add(fish);
	const splash = [];
	const splashGeo = new THREE.SphereGeometry(.055, 8, 6);
	for (let i = 0; i < 12; i++) {
		const m = new THREE.Mesh(splashGeo, new THREE.MeshBasicMaterial({
			color: 0xbfeaff,
			transparent: true,
			opacity: 0
		}));
		m.visible = false;
		group.add(m);
		const ang = i / 12 * Math.PI * 2;
		splash.push({
			m,
			vx: Math.cos(ang) * .9,
			vy: 1.6 + i % 3 * .45,
			vz: Math.sin(ang) * .9
		});
	}
	bScene.add(group);
	const rodTipWorld = () => {
		const tip = mesh.userData && mesh.userData.fishingRodTip;
		if (tip && typeof tip.getWorldPosition === "function") {
			try {
				mesh.updateMatrixWorld(true);
				return tip.getWorldPosition(new THREE.Vector3());
			} catch (e) {}
		}
		return new THREE.Vector3(mesh.position.x, 1.9, mesh.position.z + forwardZ * .4);
	};
	const up = new THREE.Vector3(0, 1, 0);
	const start = battleNow();
	let splashed = false;
	const cleanup = () => {
		try {
			bScene.remove(group);
		} catch (e) {}
		group.traverse((o) => {
			try {
				if (o.geometry && o.geometry !== splashGeo) o.geometry.dispose();
			} catch (e) {}
			try {
				if (o.material) o.material.dispose();
			} catch (e) {}
		});
		try {
			splashGeo.dispose();
		} catch (e) {}
	};
	(function tick() {
		const el = battleNow() - start;
		const t = el / FISHING_MOTION.duration;
		if (!bScene.children.includes(group) || t >= 1.03) {
			cleanup();
			return;
		}
		const tip = rodTipWorld();
		const pose = fishingMotionPose(Math.min(1, t));
		let hookPos;
		if (pose.phase === "stance") {
			// 構え: 針は竿先から垂れて揺れる
			hookPos = tip.clone();
			hookPos.y -= .42 - pose.stance * .12;
			// loop53: 揺れが投げる拍子の開始で最大0.06二値で消えていた
			hookPos.x += Math.sin(el * .012) * .06 * Math.max(0, Math.min(1, (FISHING_MOTION.castStart - t) / .04));
		} else if (pose.phase === "cast") {
			// 投げる: 竿先から相手へ山なりに飛び、当たる瞬間に届く
			const p = pose.cast;
			const from = tip.clone();
			from.y -= .3;
			hookPos = from.lerp(goal.clone(), p);
			hookPos.y += Math.sin(p * Math.PI) * .85;
		} else if (pose.phase === "pull") {
			// 引く: 針は相手に掛かったまま、糸の張りで細かく震える
			hookPos = goal.clone();
			hookPos.x += Math.sin(el * .09) * .035 * pose.pull;
			hookPos.y += Math.sin(el * .11) * .03 * pose.pull;
			if (!splashed) {
				splashed = true;
				splash.forEach((sp) => {
					sp.m.visible = true;
					sp.m.position.copy(goal);
					sp.m.material.opacity = .9;
				});
			}
		} else {
			// 釣り上げる: 針が竿先へ戻り、魚が相手の前で跳ねる
			const p = pose.lift;
			hookPos = goal.clone().lerp(tip.clone(), p * p);
			hookPos.y += Math.sin(p * Math.PI) * .9;
			fish.visible = p > .05 && p < .92;
			// loop53: 魚が不透明度0.95で二値出現/消滅していた。拍子の端で寄せる
			const fishEnv = Math.max(0, Math.min(1, (p - .05) / .13)) * Math.max(0, Math.min(1, (.92 - p) / .14));
			fishBody.material.opacity = .95 * fishEnv;
			fishTail.material.opacity = .95 * fishEnv;
			fish.position.copy(goal);
			fish.position.y = .55 + Math.sin(Math.min(1, p * 1.15) * Math.PI) * 1.15;
			fish.position.z += forwardZ * -.35 * p;
			fish.rotation.z = -.7 + p * 1.5;
			fish.rotation.y = forwardZ < 0 ? Math.PI : 0;
		}
		hook.position.copy(hookPos);
		hook.rotation.z = Math.sin(el * .02) * .25;
		// 糸: 竿先と針を結ぶ。引く拍子は太く見せて張りを出す
		const mid = tip.clone().add(hookPos).multiplyScalar(.5);
		const delta = hookPos.clone().sub(tip);
		const len = Math.max(.01, delta.length());
		line.position.copy(mid);
		// loop53: 糸の太さ1↔1.8・濃さ0.55↔0.95が拍子境界で二値切替だった
		const ramp = (a, b) => {
			const q = Math.max(0, Math.min(1, (t - a) / (b - a)));
			return q * q * (3 - 2 * q);
		};
		const lineThick = 1 + .8 * ramp(.48, .54) * (1 - ramp(.76, .82));
		line.scale.set(lineThick, len, lineThick);
		line.quaternion.setFromUnitVectors(up, delta.normalize());
		lineMat.opacity = .55 + .4 * ramp(.26, .32);
		if (splashed) {
			const st = (el - FISHING_MOTION.duration * FISHING_MOTION.strike) / 1e3;
			splash.forEach((sp) => {
				if (st > .65) {
					sp.m.visible = false;
					return;
				}
				sp.m.position.set(goal.x + sp.vx * st, goal.y + sp.vy * st - 3.2 * st * st, goal.z + sp.vz * st);
				sp.m.material.opacity = .9 * (1 - st / .65);
			});
		}
		requestAnimationFrame(tick);
	})();
}
window.spawnFishingCastFX = spawnFishingCastFX;
/* ---------------------------------------------------------
遠距離の弾の攻撃「bolt」の弾の演出 (2026/11/19 追加)
敵が光を溜める → 弾を撃つ → 弾が「実際に狙った相手」へ飛んで当たる(当たる瞬間にダメージが入る)。
以前の敵の攻撃は、どの敵もまっすぐ前へ突っ込むだけで、狙った相手が誰なのか分かりにくかった。
・弾=白い芯 + 属性色の光の玉。飛ぶあいだ、小さな光の粒の尾を引く
・使い捨てのTHREE.Group(markBattleTransient)なので、戦闘が途中で終わっても残らない
・失敗してもダメージ処理には影響しない(タイミングは getAttackMotionStrikeDelay が決める)
--------------------------------------------------------- */
function spawnBoltProjectileFX(mesh, targetMesh, element) {
	const bScene = window.battleScene;
	if (!mesh || !bScene) return;
	const elementColor = ELEMENT_EFFECT_COLORS[element] || 0xffe066;
	// 2026/12/09 追加: 弾の形・色・弧の高さ・回転を撃つキャラごとに変える。
	// 味方の魔法使い系が撃つ場合も、発射口は味方の前(-z)になるよう向きを合わせる。
	const boltProfile = mesh.userData && mesh.userData.characterMotionProfile || (typeof characterMotionProfileForMesh === "function" ? characterMotionProfileForMesh(mesh) : null);
	let color = elementColor;
	if (boltProfile && typeof boltProfile.fxColor === "number") {
		const mixed = new THREE.Color(boltProfile.fxColor);
		mixed.lerp(new THREE.Color(elementColor), .3);
		color = mixed.getHex();
	}
	const boltSpin = boltProfile && typeof boltProfile.fxSpin === "number" ? boltProfile.fxSpin : 1;
	const boltArcHeight = boltProfile && typeof boltProfile.boltArc === "number" ? .1 + boltProfile.boltArc : .28;
	const launchAt = BOLT_MOTION.duration * BOLT_MOTION.launch;
	const hitAt = BOLT_MOTION.duration * BOLT_MOTION.strike;
	// 発射口: 攻撃者の胸のあたり・少し前。狙う先: 相手の胸の高さ(相手が分からないときは、まっすぐ前)
	const baseX = mesh.userData.baseX !== undefined ? mesh.userData.baseX : mesh.position.x;
	const baseZ = mesh.userData.baseZ !== undefined ? mesh.userData.baseZ : mesh.position.z;
	const boltEnemyModels = window.enemyBattleModels || [];
	const forwardZ = boltEnemyModels.includes(mesh) ? 1 : -1;
	const box = new THREE.Box3().setFromObject(mesh);
	const height = box.isEmpty() ? 1.2 : Math.max(.6, box.max.y - box.min.y);
	const muzzle = new THREE.Vector3(baseX, Math.min(1.7, Math.max(.5, height * .62)), baseZ + forwardZ * .55);
	const goal = targetMesh && targetMesh.position ? new THREE.Vector3(targetMesh.position.x, .8, targetMesh.position.z) : new THREE.Vector3(baseX, .8, baseZ + forwardZ * 3.2);
	const orb = markBattleTransient(new THREE.Group());
	const boltShape = boltProfile && typeof boltProfile.boltShape === "string" ? boltProfile.boltShape : "sphere";
	const coreGeo = boltShape === "octa" ? new THREE.OctahedronGeometry(.15) : boltShape === "cone" ? new THREE.ConeGeometry(.13, .3, 8) : boltShape === "tetra" ? new THREE.TetrahedronGeometry(.16) : boltShape === "torus" ? new THREE.TorusGeometry(.12, .05, 8, 16) : new THREE.SphereGeometry(.13, 12, 12);
	const core = new THREE.Mesh(coreGeo, new THREE.MeshBasicMaterial({
		color: 0xffffff,
		transparent: true,
		opacity: .95
	}));
	const halo = new THREE.Mesh(new THREE.SphereGeometry(.27, 12, 12), new THREE.MeshBasicMaterial({
		color,
		transparent: true,
		opacity: .55,
		depthWrite: false
	}));
	orb.add(halo);
	orb.add(core);
	orb.position.copy(muzzle);
	orb.scale.setScalar(.05);
	bScene.add(orb);
	const trailGroup = markBattleTransient(new THREE.Group());
	bScene.add(trailGroup);
	const TRAIL_LIFE_MS = 280;
	const trail = [];
	const trailGeo = boltProfile ? getCharacterParticleGeometry(boltProfile.fxShape, element) : new THREE.SphereGeometry(.09, 6, 6);
	const launchPos = new THREE.Vector3();
	let launched = false;
	let lastTrailAt = 0;
	const start = battleNow();
	let prevBoltAt = start;
	const cleanup = () => {
		try {
			bScene.remove(orb);
			bScene.remove(trailGroup);
		} catch (e) {}
		try {
			core.geometry.dispose();
			halo.geometry.dispose();
			core.material.dispose();
			halo.material.dispose();
			if (!boltProfile) trailGeo.dispose();
		} catch (e) {}
		trail.forEach((tr) => {
			try {
				tr.m.material.dispose();
			} catch (e) {}
		});
	};
	(function tick() {
		const boltNow = battleNow();
		const boltFrame = battleFxStepSeconds(prevBoltAt, boltNow) * 60;
		prevBoltAt = boltNow;
		const el = boltNow - start;
		// 戦闘が終わって、一時演出として片付けられていたら止める
		if (!bScene.children.includes(orb) || el >= hitAt + 40) {
			cleanup();
			return;
		}
		if (el < launchAt) {
			// 溜め: 小さい光が、脈打ちながら大きくなる
			const p = el / launchAt;
			const pulse = 1 + Math.sin(el * .03) * .09;
			orb.scale.setScalar((.15 + .85 * (1 - Math.pow(1 - p, 2))) * pulse);
			orb.position.set(muzzle.x, muzzle.y + Math.sin(p * Math.PI) * .05, muzzle.z);
		} else {
			if (!launched) {
				launched = true;
				launchPos.copy(orb.position);
				try {
					if (typeof SFX !== "undefined" && typeof SFX.elementCast === "function") SFX.elementCast(element);
				} catch (e) {}
			}
			// 飛ぶ: 相手へ向かって加速しながら、少し山なりに
			const p = Math.min(1, (el - launchAt) / (hitAt - launchAt));
			const e = p * p * (.55 + .45 * p);
			orb.position.x = launchPos.x + (goal.x - launchPos.x) * e;
			orb.position.z = launchPos.z + (goal.z - launchPos.z) * e;
			orb.position.y = launchPos.y + (goal.y - launchPos.y) * e + Math.sin(p * Math.PI) * boltArcHeight;
			orb.scale.setScalar(1 - .15 * p);
			orb.rotation.y += .3 * boltSpin * boltFrame;
			orb.rotation.x += .12 * boltSpin * boltFrame;
			if (el - lastTrailAt > 34) {
				lastTrailAt = el;
				const m = new THREE.Mesh(trailGeo, new THREE.MeshBasicMaterial({
					color,
					transparent: true,
					opacity: .6,
					depthWrite: false
				}));
				m.position.copy(orb.position);
				trailGroup.add(m);
				trail.push({
					m,
					born: el
				});
			}
		}
		// 尾の粒は、だんだん小さく・薄くなって消える
		for (let i = trail.length - 1; i >= 0; i--) {
			const tr = trail[i];
			const life = (el - tr.born) / TRAIL_LIFE_MS;
			if (life >= 1) {
				trailGroup.remove(tr.m);
				try {
					tr.m.material.dispose();
				} catch (e) {}
				trail.splice(i, 1);
				continue;
			}
			tr.m.material.opacity = .6 * (1 - life);
			tr.m.scale.setScalar(1 - .7 * life);
		}
		requestAnimationFrame(tick);
	})();
}
window.spawnBoltProjectileFX = spawnBoltProjectileFX;
const ENEMY_MOTION_RULES = [
	(
	// 最終ボス第二形態は踏み込んで振る/爪/叩きつけだけにする(跳ぶ・回る・転がるなし)
	// (火属性の汎用プールは転がる寄りで、最終形態の重さに合わないため専用にする)
	{
		label: "emberking",
		match: /のこりび菌王/,
		pool: [
			["normal", 4],
			["claw", 2],
			["smash", 1]
		]
	}),
	(
	// おばけ・妖精・精霊・姫・分身など、ふわふわした魔法使い: 光の弾を撃つのが得意
	// (2026/12/04: 改名したチョコドロップ(旧チョコおばけ)も同じ傾向にするため ドロップ を追加)
	{
		label: "caster",
		match: /おばけ|妖精|精霊|姫|分身|ゆらり|モンブラン|ドロップ/,
		pool: [
			["bolt", 5],
			["wobble", 2],
			["jump", 1],
			["normal", 1]
		]
	}),
	(
	// 忍者・剣客: 跳ぶ・回る素早い動き
	{
		label: "ninja",
		match: /忍者|一太刀/,
		pool: [
			["jump", 4],
			["spin", 4],
			["normal", 1],
			["roll", 1]
		]
	}),
	(
	// スライム: ぷるぷる
	{
		label: "slime",
		match: /スライム/,
		pool: [
			["wobble", 5],
			["roll", 2],
			["jump", 2]
		]
	}),
	(
	// 丸いもの・くるくるしたもの: 転がる
	{
		label: "roller",
		match: /ぐるぐる|くるくる|ドーナツ|団子|いくら|ボンバー|ハンバーグ|メロンパン|ロール|坊や|ぼうや|小僧/,
		pool: [
			["roll", 5],
			["wobble", 2],
			["spin", 2],
			["jump", 1]
		]
	}),
	(
	// カニ: 横ゆれ
	{
		label: "crab",
		match: /カニ|ケガ/,
		pool: [
			["wobble", 4],
			["normal", 3],
			["roll", 1],
			["jump", 1]
		]
	}),
	(
	// 将軍・騎士・兵士など: どっしり踏み込む
	{
		label: "warrior",
		match: /将軍|鎧武者|騎士|兵士|衛兵|番長|地蔵|バゲット|ライダー/,
		pool: [
			["normal", 5],
			["jump", 2],
			["spin", 1]
		]
	})
];
/** 名前が表のどれにも当てはまらない敵は、属性で傾向を決める(それも無ければ、これまでと同じ均等なランダム) */
const ENEMY_MOTION_BY_ELEMENT = {
	dark: [
		["bolt", 3],
		["wobble", 2],
		["jump", 2],
		["normal", 2]
	],
	light: [
		["bolt", 3],
		["spin", 2],
		["jump", 2],
		["normal", 2]
	],
	fire: [
		["roll", 3],
		["spin", 2],
		["jump", 2],
		["normal", 2]
	],
	water: [
		["wobble", 3],
		["bolt", 2],
		["roll", 2],
		["jump", 2]
	]
};
const ENEMY_MOTION_DEFAULT = [
	["spin", 2],
	["jump", 2],
	["wobble", 2],
	["roll", 2],
	["normal", 2]
];
const ENEMY_ATTACK_VARIANT_RULES = [
	(
	// カニ・ハサミ系は左右の爪を交互に使う。通常の動き選択とは別のレイヤー。
	{
		label: "claw",
		match: /カニ|ケガ|うに|爪|ハサミ/,
		pool: [
			["claw", 5],
			["doubleSlap", 2],
			["normal", 3]
		]
	}),
	(
	// 将軍・兵士系は片手の平手打ちと頭突きを混ぜる。
	{
		label: "warrior",
		match: /将軍|兵士|騎士|衛兵|番長|武者|ライダー|大佐/,
		pool: [
			["slap", 4],
			["headbutt", 2],
			["normal", 4]
		]
	}),
	(
	// 丸い食べ物は手を広げた体当たり寄りの平手打ち。
	{
		label: "round",
		match: /団子|おばけ|スライム|ボンバー|坊や|ぼうや|パン|ドロップ/,
		pool: [["slap", 3], ["normal", 7]]
	})
];
function pickEnemyAttackVariant(enemyType, baseMotion, rand = Math.random()) {
	if (baseMotion !== "normal") return baseMotion;
	const name = enemyType && enemyType.name || "";
	const rule = ENEMY_ATTACK_VARIANT_RULES.find((r) => r.match.test(name));
	if (!rule) return baseMotion;
	// 2026/12/09 変更: 毎回のランダムではなく、キャラごとに固定する
	// (同じキャラはいつも同じ打ち方になる。rand は互換のため受け取るだけ)。
	void rand;
	const idx = hashCharacterMotionKey(name) % rule.pool.length;
	return rule.pool[idx][0];
}
function getEnemyMotionPool(enemyType) {
	const name = enemyType && enemyType.name || "";
	for (const rule of ENEMY_MOTION_RULES) {
		if (rule.match.test(name)) return rule.pool;
	}
	const byElement = enemyType && enemyType.element ? ENEMY_MOTION_BY_ELEMENT[enemyType.element] : undefined;
	return byElement || ENEMY_MOTION_DEFAULT;
}
/** 敵の通常攻撃の動きを選ぶ (2026/12/09 変更: キャラごとの得意な動きに固定)。
* 以前は系統ごとの表から毎回ランダムに選んでいたため、同じ系統の敵同士で
* 動きが使い回しになっていた。今はキャラごとのプロファイルの signatureMotion を
* 返す(味方になったときも同じ動きになる)。rand は互換のため受け取るだけで使わない。
* getEnemyMotionPool の表は、系統の傾向を示す資料として残す。 */
function pickEnemyNormalMotion(enemyType, rand = Math.random()) {
	void rand;
	if (!enemyType) return "normal";
	return resolveCharacterNormalMotion(enemyType);
}
window.getEnemyMotionPool = getEnemyMotionPool;
window.pickEnemyNormalMotion = pickEnemyNormalMotion;
window.pickEnemyAttackVariant = pickEnemyAttackVariant;
window.ENEMY_MOTION_RULES = ENEMY_MOTION_RULES;
/* ---------------------------------------------------------
ボス必殺技: 専用武器の召喚モーション (2026/08/14 追加)
「ボスごとに違う武器(刀・ハサミ・つち等)を実際に呼び出して振るう演出に
したい」との要望を受けて追加。既存のspawnElementEffectと同じ「使い捨て
THREE.Groupを自前のrAFループでアニメして最後に破棄する」方式で、ボス本体
のモーション(triggerAttackMotion側の slash/thrust/clamp/smash)とは独立
して並行再生する。
対応キーはmodels-enemy-types.jsの各ボスのultimateMotionで指定する。
--------------------------------------------------------- */
const ULTIMATE_WEAPON_CONFIGS = {
	fist: {
		style: "smash",
		color: 6965802
	},
	sword: {
		style: "slash",
		color: 1710634
	},
	dualblade: {
		style: "slash",
		color: 0xc8e0a0
	},
	pincer: {
		style: "clamp",
		color: 0xc98a5a
	},
	spikes: {
		style: "thrust",
		color: 2758704
	},
	lavasword: {
		style: "slash",
		color: 0xff5a1a
	},
	breadclub: {
		style: "smash",
		color: 0xd8a860
	},
	// 2026/12/21 実機指摘: ファイター系の必殺は浮いた武器ではなく拳で殴る。
	// style は従来と同じ(salsafist=slash / panfist・burgerfist=smash)で
	// 攻撃時間・当たる瞬間は不変。
	salsafist: {
		style: "slash",
		color: 0xff5a1a
	},
	panfist: {
		style: "smash",
		color: 0xf2c46a
	},
	burgerfist: {
		style: "smash",
		color: 0xe0a85a
	},
	goldscissors: {
		style: "clamp",
		color: 0xe8c840
	},
	paddle: {
		style: "smash",
		color: 0xf0ead8
	},
	scepter: {
		style: "smash",
		color: 0xffe680
	},
	towershield: {
		style: "thrust",
		color: 4864104
	},
	dualspear: {
		style: "thrust",
		color: 9093352
	},
	naginata: {
		style: "slash",
		color: 7319103
	},
	// 2026/12/04 追加(海賊ステージ作り替え): カビカビ船長の必殺技「カビの大砲」用。
	// style は 'smash'(撃ち出す衝撃)に寄せ、武器メッシュは下の buildUltimateWeaponMesh で組む。
	cannon: {
		style: "smash",
		color: 3816004
	},
	// 2026/12/24 ユーザー決定: ココナッツ大将軍の必殺は大きなココナッツを落とす。
	// style smash の「振りかぶって落とす」包絡線をそのまま落下に使う。
	coconutdrop: {
		style: "smash",
		color: 0x9a5a2e
	}
};
/** style:'slash'/'thrust'/'smash' 用の一体型武器メッシュを組み立てる */
function buildUltimateWeaponMesh(weaponKey, color, phase2 = false) {
	const g = new THREE.Group();
	const mat = (c, opts = {}) => new THREE.MeshStandardMaterial({
		color: c,
		flatShading: true,
		metalness: opts.metalness ?? .35,
		roughness: opts.roughness ?? .5
	});
	const glowMat = (c) => new THREE.MeshBasicMaterial({ color: c });
	if (weaponKey === "salsafist" || weaponKey === "panfist" || weaponKey === "burgerfist") {
		// 拳: 大きな拳(球+指の節+袖口)を振りの向きへ出す。剣・棍棒・へらは出さない。
		const fist = new THREE.Mesh(new THREE.SphereGeometry(.34, 14, 12), glowMat(color));
		fist.scale.set(1, 1.12, .92);
		fist.position.y = .55;
		g.add(fist);
		const aura = new THREE.Mesh(new THREE.SphereGeometry(.46, 14, 12), new THREE.MeshBasicMaterial({
			color,
			transparent: true,
			opacity: .32
		}));
		aura.scale.copy(fist.scale);
		aura.position.y = .55;
		g.add(aura);
		[
			-.18,
			-.06,
			.06,
			.18
		].forEach((fx) => {
			const knuckle = new THREE.Mesh(new THREE.SphereGeometry(.11, 10, 8), glowMat(0xfff2d8));
			knuckle.position.set(fx, .88, .1);
			g.add(knuckle);
		});
		const cuff = new THREE.Mesh(new THREE.CylinderGeometry(.2, .24, .3, 10), mat(8013094, {
			roughness: .7,
			metalness: .05
		}));
		cuff.position.y = .12;
		g.add(cuff);
	} else if (weaponKey === "sword" || weaponKey === "lavasword") {
		const glow = weaponKey === "lavasword";
		const hilt = new THREE.Mesh(new THREE.CylinderGeometry(.045, .05, .32, 8), mat(3811354, {
			roughness: .7,
			metalness: .05
		}));
		hilt.position.y = .16;
		g.add(hilt);
		const guard = new THREE.Mesh(new THREE.BoxGeometry(.26, .05, .07), mat(0xd4a838, {
			metalness: .6,
			roughness: .35
		}));
		guard.position.y = .33;
		g.add(guard);
		const bladeLen = glow ? 1 : .85;
		const bladeMat = glow ? glowMat(color) : mat(color, {
			metalness: .75,
			roughness: .2
		});
		const blade = new THREE.Mesh(new THREE.BoxGeometry(glow ? .16 : .09, bladeLen, .025), bladeMat);
		blade.position.y = .33 + bladeLen / 2;
		g.add(blade);
		const tip = new THREE.Mesh(new THREE.ConeGeometry(glow ? .08 : .05, .16, 4), bladeMat);
		tip.position.y = .33 + bladeLen + .08;
		tip.rotation.y = Math.PI / 4;
		g.add(tip);
		if (glow) {
			const aura = new THREE.Mesh(new THREE.BoxGeometry(.24, bladeLen + .2, .06), new THREE.MeshBasicMaterial({
				color,
				transparent: true,
				opacity: .35
			}));
			aura.position.y = blade.position.y;
			g.add(aura);
		}
	} else if (weaponKey === "dualblade") {
		[-1, 1].forEach((side) => {
			const sub = new THREE.Group();
			const hilt = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .2, 6), mat(3811354, {
				roughness: .7,
				metalness: .05
			}));
			hilt.position.y = .1;
			sub.add(hilt);
			const blade = new THREE.Mesh(new THREE.BoxGeometry(.09, .82, .03), mat(color, {
				metalness: .55,
				roughness: .3
			}));
			blade.position.y = .1 + .41;
			sub.add(blade);
			const edge = new THREE.Mesh(new THREE.BoxGeometry(.03, .78, .036), glowMat(0xffffff));
			edge.position.y = blade.position.y;
			sub.add(edge);
			sub.position.x = side * .09;
			sub.rotation.z = side * .42;
			g.add(sub);
		});
	} else if (weaponKey === "coconutdrop") {
		// 大きなココナッツ: 承認姿の実そのもの。第1形態は黒丸目、第2形態は
		// くぼみ付き濃い赤の斜め睨み目。口・眉・手は付けない。
		const nut = typeof window.makeCoconutNutModel === "function" ? window.makeCoconutNutModel(.42, 0xcd8038, phase2) : new THREE.Mesh(new THREE.SphereGeometry(.42, 18, 14), mat(color, {
			roughness: .85,
			metalness: 0
		}));
		nut.position.y = .55;
		g.add(nut);
	} else if (weaponKey === "cannon") {
		// 2026/12/04 追加(海賊ステージ作り替え): カビカビ船長の「カビの大砲」。
		// 黒い砲身+金の砲口リング+台車。style:'smash' の振りかぶりモーションに合わせ、
		// 縦向き(砲口が上)に構える形にする(他の武器と同じ作法)。
		const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.13, .17, .72, 10), mat(color, {
			metalness: .6,
			roughness: .4
		}));
		barrel.position.y = .48;
		g.add(barrel);
		const muzzle = new THREE.Mesh(new THREE.TorusGeometry(.145, .035, 6, 12), mat(0xd4a838, {
			metalness: .7,
			roughness: .3
		}));
		muzzle.rotation.x = Math.PI / 2;
		muzzle.position.y = .84;
		g.add(muzzle);
		const breech = new THREE.Mesh(new THREE.SphereGeometry(.15, 8, 8), mat(2763315, {
			metalness: .5,
			roughness: .45
		}));
		breech.position.y = .14;
		g.add(breech);
		[-1, 1].forEach((side) => {
			const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .05, 10), mat(7031339, {
				roughness: .75,
				metalness: .05
			}));
			wheel.rotation.z = Math.PI / 2;
			wheel.position.set(side * .17, .1, 0);
			g.add(wheel);
		});
		// カビ弾(砲口の上に浮く、青緑のカビのかたまり)
		const shot = new THREE.Mesh(new THREE.SphereGeometry(.11, 8, 8), glowMat(7332024));
		shot.position.y = 1;
		g.add(shot);
	} else if (weaponKey === "fist") {
		const arm = new THREE.Mesh(new THREE.CylinderGeometry(.09, .11, .4, 8), mat(5913120, {
			roughness: .75,
			metalness: .05
		}));
		arm.position.y = .2;
		g.add(arm);
		const knuckle = new THREE.Mesh(new THREE.DodecahedronGeometry(.22, 0), mat(color, {
			roughness: .8,
			metalness: .05
		}));
		knuckle.position.y = .5;
		g.add(knuckle);
		[
			[
				-.13,
				.6,
				.1
			],
			[
				.13,
				.6,
				.1
			],
			[
				0,
				.66,
				-.05
			]
		].forEach(([x, y, z]) => {
			const bump = new THREE.Mesh(new THREE.SphereGeometry(.07, 6, 6), mat(color, {
				roughness: .8,
				metalness: .05
			}));
			bump.position.set(x, y, z);
			g.add(bump);
		});
	} else if (weaponKey === "spikes") {
		const core = new THREE.Mesh(new THREE.SphereGeometry(.16, 8, 8), mat(color, {
			roughness: .6,
			metalness: .15
		}));
		core.position.y = .3;
		g.add(core);
		const spikeMat = mat(color, {
			roughness: .5,
			metalness: .2
		});
		const spikeCount = 7;
		for (let i = 0; i < spikeCount; i++) {
			const ang = i / spikeCount * Math.PI * 2;
			const spike = new THREE.Mesh(new THREE.ConeGeometry(.045, .34, 5), spikeMat);
			spike.position.set(Math.cos(ang) * .14, .3 + Math.sin(ang) * .1, Math.sin(ang) * .14);
			spike.rotation.x = Math.PI / 2 + Math.sin(ang) * .4;
			spike.rotation.z = Math.cos(ang);
			g.add(spike);
		}
		const mainSpike = new THREE.Mesh(new THREE.ConeGeometry(.09, .5, 6), spikeMat);
		mainSpike.position.set(0, .3, .2);
		mainSpike.rotation.x = Math.PI / 2;
		g.add(mainSpike);
	} else if (weaponKey === "breadclub") {
		const club = new THREE.Mesh(new THREE.CylinderGeometry(.09, .15, .75, 10), mat(color, {
			roughness: .85,
			metalness: 0
		}));
		club.position.y = .5;
		g.add(club);
		const tip = new THREE.Mesh(new THREE.SphereGeometry(.16, 8, 8), mat(0xe8c890, {
			roughness: .85,
			metalness: 0
		}));
		tip.position.y = .88;
		g.add(tip);
		for (let i = 0; i < 4; i++) {
			const slit = new THREE.Mesh(new THREE.BoxGeometry(.16, .02, .01), mat(9067056, {
				roughness: .9,
				metalness: 0
			}));
			slit.position.set(0, .28 + i * .14, .13);
			slit.rotation.z = .5;
			g.add(slit);
		}
	} else if (weaponKey === "paddle") {
		// おにぎりロード専用: 本体の金格子槌に合わせた大きな金槌
		// (2026/12/11 変更: 小さなしゃもじでは巨大な体に埋もれて振りが読めなかった)。
		const handle = new THREE.Mesh(new THREE.CylinderGeometry(.06, .07, 1.05, 8), mat(0xb3843a, {
			roughness: .6,
			metalness: .15
		}));
		handle.position.y = .5;
		g.add(handle);
		const head = new THREE.Mesh(new THREE.BoxGeometry(.8, .8, .42), mat(0xd4a838, {
			roughness: .35,
			metalness: .55
		}));
		head.position.y = 1.18;
		g.add(head);
		[
			-.2,
			0,
			.2
		].forEach((off) => {
			const barV = new THREE.Mesh(new THREE.BoxGeometry(.06, .82, .44), mat(0xb3843a, {
				roughness: .55,
				metalness: .2
			}));
			barV.position.set(off, 1.18, 0);
			g.add(barV);
			const barH = new THREE.Mesh(new THREE.BoxGeometry(.82, .06, .44), mat(0xb3843a, {
				roughness: .55,
				metalness: .2
			}));
			barH.position.set(0, 1.18 + off, 0);
			g.add(barH);
		});
		const rim = new THREE.Mesh(new THREE.BoxGeometry(.86, .86, .36), glowMat(0xffe066));
		rim.position.y = 1.18;
		rim.scale.set(1.05, 1.05, .3);
		g.add(rim);
	} else if (weaponKey === "scepter") {
		// バースデーケーキ王(ステージ1ボス)専用: 王冠ろうそく型の王笏。
		// 金色の柄+クリーム色の球体クッションの上に、光る「ろうそくの炎」を模した
		// クリスタルを立てる。styleは'smash'(振りかぶって叩きつける)なので
		// triggerAttackMotion側のsmashモーションに合わせて縦向きに構える形状にする。
		const handle = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, .5, 8), mat(0xd8a838, {
			metalness: .75,
			roughness: .25
		}));
		handle.position.y = .25;
		g.add(handle);
		for (let i = 0; i < 3; i++) {
			const ring = new THREE.Mesh(new THREE.TorusGeometry(.09, .02, 6, 12), mat(0xffe066, {
				metalness: .8,
				roughness: .2
			}));
			ring.rotation.x = Math.PI / 2;
			ring.position.y = .12 + i * .14;
			g.add(ring);
		}
		const cushion = new THREE.Mesh(new THREE.SphereGeometry(.2, 10, 8), mat(0xfff2cc, {
			roughness: .65,
			metalness: 0
		}));
		cushion.scale.set(1, .7, 1);
		cushion.position.y = .54;
		g.add(cushion);
		const flame = new THREE.Mesh(new THREE.ConeGeometry(.1, .26, 6), glowMat(color));
		flame.position.y = .78;
		g.add(flame);
		const aura = new THREE.Mesh(new THREE.SphereGeometry(.16, 8, 8), new THREE.MeshBasicMaterial({
			color,
			transparent: true,
			opacity: .4
		}));
		aura.position.y = .76;
		g.add(aura);
	} else if (weaponKey === "towershield") {
		// カニ衛兵隊長・壱専用: 大盾を構えたまま突進する「シールドプレス」。
		const body = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .02, 6), mat(color, {
			roughness: .5,
			metalness: .3
		}));
		body.rotation.x = Math.PI / 2;
		body.position.y = .4;
		g.add(body);
		const rim = new THREE.Mesh(new THREE.TorusGeometry(.24, .025, 6, 6), mat(9075258, {
			metalness: .6,
			roughness: .3
		}));
		rim.position.y = .4;
		g.add(rim);
		const boss = new THREE.Mesh(new THREE.ConeGeometry(.09, .12, 6), mat(0xc8b858, {
			metalness: .65,
			roughness: .25
		}));
		boss.rotation.x = -Math.PI / 2;
		boss.position.set(0, .4, .05);
		g.add(boss);
	} else if (weaponKey === "dualspear") {
		// カニ衛兵隊長・弐専用: 二本の槍をそろえて突き出す「ダブルスピア」。
		[-1, 1].forEach((side) => {
			const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.025, .03, .6, 6), mat(9067056, {
				roughness: .7,
				metalness: .05
			}));
			shaft.rotation.x = Math.PI / 2;
			shaft.position.set(side * .12, .4, .1);
			g.add(shaft);
			const tip = new THREE.Mesh(new THREE.ConeGeometry(.045, .24, 6), mat(color, {
				metalness: .6,
				roughness: .25
			}));
			tip.rotation.x = -Math.PI / 2;
			tip.position.set(side * .12, .4, .42);
			g.add(tip);
		});
	} else if (weaponKey === "naginata") {
		// カニ衛兵隊長・参専用: 大薙刀を振りかぶる「ぐんきしんげき」。
		const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.035, .045, .7, 8), mat(4863264, {
			roughness: .7,
			metalness: .05
		}));
		shaft.position.y = .35;
		g.add(shaft);
		const blade = new THREE.Mesh(new THREE.BoxGeometry(.1, .5, .03), mat(color, {
			metalness: .5,
			roughness: .3
		}));
		blade.position.set(0, .7, .06);
		blade.rotation.z = -.25;
		blade.rotation.x = .35;
		g.add(blade);
		const tip = new THREE.Mesh(new THREE.ConeGeometry(.06, .2, 5), mat(color, {
			metalness: .5,
			roughness: .3
		}));
		tip.position.set(0, .98, .16);
		tip.rotation.x = .35;
		g.add(tip);
	} else {
		const box = new THREE.Mesh(new THREE.BoxGeometry(.3, .6, .1), mat(color));
		box.position.y = .3;
		g.add(box);
	}
	return g;
}
/** style:'clamp' 用の左右2パーツ武器(ハサミ・ツメ)を組み立てる */
function buildUltimateClampParts(weaponKey, color) {
	const gold = weaponKey === "goldscissors";
	const group = new THREE.Group();
	const arm = new THREE.Mesh(new THREE.CylinderGeometry(.07, .08, .28, 8), new THREE.MeshStandardMaterial({
		color: gold ? 9071128 : 6963232,
		flatShading: true,
		roughness: gold ? .3 : .7,
		metalness: gold ? .6 : .05
	}));
	arm.position.y = .14;
	group.add(arm);
	const bladeMat = new THREE.MeshStandardMaterial({
		color,
		flatShading: true,
		roughness: gold ? .3 : .55,
		metalness: gold ? .7 : .15
	});
	function buildHalf(sign) {
		const pivot = new THREE.Group();
		pivot.position.y = .26;
		const blade = new THREE.Mesh(new THREE.BoxGeometry(.08, .4, .04), bladeMat);
		blade.position.y = .2;
		pivot.add(blade);
		const tip = new THREE.Mesh(new THREE.ConeGeometry(.05, .14, 4), bladeMat);
		tip.position.y = .42;
		pivot.add(tip);
		pivot.rotation.z = sign * .55;
		return pivot;
	}
	const left = buildHalf(1);
	const right = buildHalf(-1);
	group.add(left, right);
	return {
		group,
		left,
		right
	};
}
/**
* 2026/12/03 追加(dg): 常駐の武器を必殺技の間だけ隠す・戻す。
* ボスは右手に常駐のミニ武器を持っている(ensureModelArmNodes)が、必殺技の演出は
* 別に大きな武器を召喚して振るため、そのままだと剣が2本に見えてしまう。
* 演出の間だけ常駐の武器を隠し、終わったら戻す。「武器を召喚して振るう」という
* 見た目になるので、持っている剣を振るより自然。重なった分だけ数える。
*/
function hideHeldWeaponForUltimate(mesh) {
	const w = mesh?.userData?.weaponMesh;
	if (!w) return;
	mesh.userData._ultimateFxHeldWeaponCount = (mesh.userData._ultimateFxHeldWeaponCount || 0) + 1;
	w.visible = false;
}
function restoreHeldWeaponAfterUltimate(mesh) {
	const w = mesh?.userData?.weaponMesh;
	if (!w) return;
	const left = Math.max(0, (mesh.userData._ultimateFxHeldWeaponCount || 1) - 1);
	mesh.userData._ultimateFxHeldWeaponCount = left;
	if (left === 0) w.visible = true;
}
/**
* ボスの必殺技演出: 専用武器を召喚して振るう。
* mesh側のボディモーション(triggerAttackMotionのslash/thrust/clamp/smash)と
* 同時に呼び出し、同じ命中フレームで衝撃を出す。
* @param {THREE.Object3D} mesh - 武器を振るうボスの3Dモデル
* @param {string} weaponKey - ULTIMATE_WEAPON_CONFIGSのキー(ボスのtype.ultimateMotion)
* @param {object} dir - 攻撃方向 { x, z }(triggerAttackMotionと同じもの)
*/
function spawnUltimateWeaponFX(mesh, weaponKey, dir) {
	const cfg = ULTIMATE_WEAPON_CONFIGS[weaponKey];
	if (!mesh || !cfg) return;
	// 2026/12/13 ユーザー指示: ゴーレム/龍は武器を召喚しない(軌跡の弧も出さない)。
	// 本体の素材モーションと溜めだけで見せる。
	if (typeof isNoWeaponBossMesh === "function" && isNoWeaponBossMesh(mesh)) return;
	// 2026/12/03 追加(dg): 常駐の武器を隠す(2本に見えないように)。終わったら戻す。
	hideHeldWeaponForUltimate(mesh);
	const battleAtUltimate = window.battleState;
	const style = cfg.style;
	const color = cfg.color;
	// 2026/12/13 点検: 同じ必殺武器(fist/sword等)でも、軌跡の色・召喚の粒・
	// 振りの角度はキャラのプロファイルで変える。武器そのものの色と命中時刻は不変。
	const ultProfile = (() => {
		try {
			return typeof characterMotionProfileForMesh === "function" ? characterMotionProfileForMesh(mesh) : null;
		} catch (e) {
			return null;
		}
	})();
	const arcColor = (() => {
		if (!ultProfile || typeof ultProfile.fxColor !== "number") return color;
		const mixed = new THREE.Color(color);
		mixed.lerp(new THREE.Color(ultProfile.fxColor), .45);
		return mixed.getHex();
	})();
	const ultAngleOffset = ultProfile && typeof ultProfile.slashAngle === "number" ? ultProfile.slashAngle * .12 : 0;
	const isEnemyAttacker = (window.enemyBattleModels || []).includes(mesh);
	const attackerWasListed = isEnemyAttacker || (window.allyModels || []).includes(mesh);
	const forwardZ = (dir.z || 0) < 0 ? -1 : 1;
	const sideSign = isEnemyAttacker ? 1 : -1;
	let bodyW = 1.1, bodyH = 1.4, bodyD = 1.1;
	try {
		const box = new THREE.Box3().setFromObject(mesh);
		if (!box.isEmpty()) {
			const size = box.getSize(new THREE.Vector3());
			bodyW = Math.max(.5, size.x);
			bodyH = Math.max(.6, size.y);
			bodyD = Math.max(.5, size.z);
		}
	} catch (e) {}
	// 2026/12/10 変更(必殺の刃の読み取り改善): 斬撃系の武器を少し大きくし、
	// 回転・追撃の場面でも刃そのものが画面で読めるようにする。数値・時間は不変。
	const weaponScale = style === "slash" ? Math.max(1.28, Math.min(1.85, bodyH * .85)) : style === "smash" ? Math.max(1.28, Math.min(1.95, bodyH * .8)) : Math.max(1, Math.min(1.45, bodyH * .62));
	// 武器は攻撃者の現在の位置に追従し、体の前(相手側)に出す。
	// 丸い体で剣が隠れたり、踏み込みに置いていかれたりしないようにする。
	const anchorFor = () => ({
		x: mesh.position.x + sideSign * Math.max(.42, bodyW * .34),
		y: mesh.position.y + Math.max(.72, bodyH * .58),
		z: mesh.position.z + forwardZ * Math.max(.55, bodyD * .42)
	});
	let group, left, right;
	if (style === "clamp") {
		const parts = buildUltimateClampParts(weaponKey, color);
		group = parts.group;
		left = parts.left;
		right = parts.right;
	} else {
		const coconutPhase2 = weaponKey === "coconutdrop" && !!(mesh.userData?.coconutPhase2 || mesh.userData?.enemy?.isPhase2);
		group = buildUltimateWeaponMesh(weaponKey, color, coconutPhase2);
	}
	markBattleTransient(group);
	const a0 = anchorFor();
	group.position.set(a0.x, a0.y, a0.z);
	group.scale.set(.001, .001, .001);
	// 2026/12/24: ココナッツ落としの落下予告。着弾点へ影と赤い輪を先に出し、
	// 着弾後は消す。攻撃時間・着弾時刻・ダメージは smash のまま変えない。
	let coconutWarning = null;
	if (weaponKey === "coconutdrop") {
		coconutWarning = new THREE.Group();
		const shadow = new THREE.Mesh(new THREE.CircleGeometry(.78, 40), new THREE.MeshBasicMaterial({
			color: 4863007,
			transparent: true,
			opacity: .42,
			depthWrite: false,
			depthTest: false
		}));
		shadow.rotation.x = -Math.PI / 2;
		shadow.position.y = .02;
		coconutWarning.add(shadow);
		const ring = new THREE.Mesh(new THREE.RingGeometry(.78, .92, 40), new THREE.MeshBasicMaterial({
			color: 0xe04a3a,
			transparent: true,
			opacity: .95,
			side: THREE.DoubleSide,
			depthWrite: false,
			depthTest: false
		}));
		ring.rotation.x = -Math.PI / 2;
		ring.position.y = .03;
		coconutWarning.add(ring);
		coconutWarning.position.set(a0.x, mesh.position.y, a0.z);
		coconutWarning.scale.setScalar(Math.max(.8, weaponScale * .72));
		coconutWarning.renderOrder = 20;
		shadow.renderOrder = 20;
		ring.renderOrder = 21;
		markBattleTransient(coconutWarning);
		battleScene.add(coconutWarning);
	}
	if (style === "slash") {
		group.rotation.z = sideSign * .95;
		group.rotation.y = -sideSign * .22;
		group.rotation.x = -.12;
	}
	battleScene.add(group);
	// 斬撃の軌跡: 剣そのものが体に重なっても、振りの弧が画面で読めるようにする
	// 2026/12/10 試作(sharp代表): 振り抜いた後の弧を少し長く残し、余韻として読めるようにする
	const arcSharp = (() => {
		try {
			return !!characterMotionProfileForMesh(mesh).swingSharp;
		} catch (e) {
			return false;
		}
	})();
	let slashArc = null;
	let slashArcTrail = null;
	let smashArc = null;
	let smashArcTrail = null;
	if (style === "smash") {
		// 2026/12/11 追加: 叩きつけの軌跡。縦の弧を振りの後ろに残し、槌の振りが読めるようにする。
		// 弧の面は正面カメラから帯として読めるよう少し傾ける(真横向きだと線になって見えない)。
		const arcGeo = new THREE.RingGeometry(.4, 1.05, 24, 1, -.4, 2.4);
		const arcMat = new THREE.MeshBasicMaterial({
			color: arcColor,
			transparent: true,
			opacity: 0,
			side: THREE.DoubleSide,
			depthWrite: false
		});
		smashArc = new THREE.Mesh(arcGeo, arcMat);
		smashArc.rotation.y = Math.PI / 2 - .55;
		smashArc.scale.setScalar(weaponScale);
		markBattleTransient(smashArc);
		battleScene.add(smashArc);
		const trailMat = new THREE.MeshBasicMaterial({
			color: arcColor,
			transparent: true,
			opacity: 0,
			side: THREE.DoubleSide,
			depthWrite: false
		});
		smashArcTrail = new THREE.Mesh(arcGeo, trailMat);
		smashArcTrail.rotation.y = Math.PI / 2 - .55;
		smashArcTrail.scale.setScalar(weaponScale);
		markBattleTransient(smashArcTrail);
		battleScene.add(smashArcTrail);
	}
	if (style === "slash") {
		// 2026/12/10 変更(必殺の刃の読み取り改善): 弧を太く・広くし、後ろに薄い残像の弧を重ねて
		// 振りの軌跡そのものが読めるようにする。必殺の回転中でも軌跡が残って刃の動きが伝わる。
		const arcGeo = new THREE.RingGeometry(.46, .9, 24, 1, -.5, 2.6);
		const arcMat = new THREE.MeshBasicMaterial({
			color: arcColor,
			transparent: true,
			opacity: 0,
			side: THREE.DoubleSide,
			depthWrite: false
		});
		slashArc = new THREE.Mesh(arcGeo, arcMat);
		slashArc.scale.setScalar(weaponScale);
		markBattleTransient(slashArc);
		battleScene.add(slashArc);
		const trailMat = new THREE.MeshBasicMaterial({
			color: arcColor,
			transparent: true,
			opacity: 0,
			side: THREE.DoubleSide,
			depthWrite: false
		});
		slashArcTrail = new THREE.Mesh(arcGeo, trailMat);
		slashArcTrail.scale.setScalar(weaponScale);
		markBattleTransient(slashArcTrail);
		battleScene.add(slashArcTrail);
	}
	// 召喚のきらめき
	spawnElementEffect(mesh, "light", {
		offsetY: .5,
		sourceMesh: mesh,
		fxProfile: ultProfile
	});
	const duration = getAttackMotionDuration(style, isEnemyAttacker);
	const strikeAt = getAttackMotionStrikeDelay(style, isEnemyAttacker) / duration;
	const start = battleNow();
	(function animate() {
		const t = Math.min(1, (battleNow() - start) / duration);
		// 2026/09/11 追加: 着弾の瞬間だけ一瞬だけ膨らませる「衝撃パルス」。
		// スクワッシュ&ストレッチの簡易版で、カメラシェイク・フラッシュに視覚的な「重み」を足す。
		const hitAt = group.userData.hitAt;
		const impactPulse = hitAt !== undefined && t - hitAt < .09 ? (1 - (t - hitAt) / .09) * (style === "slash" ? .3 : .22) : 0;
		const anchor = anchorFor();
		if (t < .28) {
			// 予備動作: 素の線形ではなくeaseOutBack(少し行き過ぎてから収まる)にして、
			// 武器が「ポン」と勢いよく現れるポップ感を出す。
			const tp = easeOutBack(t / .28);
			group.scale.setScalar(tp * weaponScale);
			group.position.set(anchor.x, anchor.y + (1 - Math.min(1, tp)) * .4, anchor.z);
		} else if (style === "slash") {
			if (t < strikeAt) {
				const rawTp = (t - .28) / (strikeAt - .28);
				const tp = easeInCubic(rawTp);
				group.scale.setScalar(weaponScale * (1 + impactPulse));
				group.rotation.z = sideSign * (.95 - tp * 2.2) + ultAngleOffset;
				group.rotation.y = -sideSign * .22;
				group.rotation.x = -.12;
				group.position.set(anchor.x - sideSign * tp * .28, anchor.y + Math.sin(tp * Math.PI) * .12, anchor.z + forwardZ * tp * .35);
			} else {
				const rawTp = (t - strikeAt) / (1 - strikeAt);
				const tp = easeOutCubic(rawTp);
				group.rotation.z = sideSign * (-1.25 + tp * .35) + ultAngleOffset;
				group.rotation.y = -sideSign * .22;
				group.rotation.x = -.12;
				// loop53: 着弾で高さが0→+0.05跳んでいた。山で寄せて終わりは従来どおり0
				group.position.set(anchor.x - sideSign * (.28 - tp * .18), anchor.y + tp * (1 - tp) * .2, anchor.z + forwardZ * .35 * (1 - tp));
				const fade = 1 - tp * .4;
				group.scale.setScalar(weaponScale * (fade + impactPulse));
			}
		} else if (style === "thrust") {
			if (t < strikeAt) {
				const rawTp = (t - .28) / (strikeAt - .28);
				const tp = easeInCubic(rawTp);
				group.scale.setScalar(weaponScale * (1 + impactPulse));
				group.position.set(anchor.x, anchor.y, anchor.z + forwardZ * tp * .7);
			} else {
				const rawTp = (t - strikeAt) / (1 - strikeAt);
				const tp = easeOutCubic(rawTp);
				group.position.set(anchor.x, anchor.y, anchor.z + forwardZ * (.7 - tp * .7));
				const fade = 1 - tp * .4;
				group.scale.setScalar(weaponScale * (fade + impactPulse));
			}
		} else if (style === "smash" && weaponKey === "coconutdrop") {
			// 実は回転させず、目が見える向きのまま頭上から落とす。
			group.rotation.set(-.06, 0, -.06);
			if (t < .28) {
				group.position.set(anchor.x, anchor.y + 1.25, anchor.z);
			} else if (t < strikeAt) {
				const rawTp = (t - .28) / Math.max(.01, strikeAt - .28);
				const drop = Math.pow(rawTp, 2.2);
				group.scale.setScalar(weaponScale * (1 + impactPulse));
				group.position.set(anchor.x, anchor.y + 1.25 - drop * 1.9, anchor.z);
			} else {
				const tp = easeOutCubic((t - strikeAt) / Math.max(.01, 1 - strikeAt));
				group.position.set(anchor.x, anchor.y - .65 + tp * .25, anchor.z);
				group.scale.setScalar(weaponScale * (1 - tp * .4 + impactPulse));
			}
			if (coconutWarning) {
				coconutWarning.position.set(anchor.x, mesh.position.y, anchor.z);
				const warnFade = t < strikeAt ? Math.min(1, t / .28) : Math.max(0, 1 - (t - strikeAt) / .18);
				coconutWarning.visible = warnFade > .01;
				coconutWarning.children.forEach((child) => {
					if (child.material) child.material.opacity = (child.geometry?.type === "RingGeometry" ? .95 : .42) * warnFade;
				});
				const pulse = 1 + Math.sin(t * Math.PI * 8) * .035;
				coconutWarning.scale.setScalar(Math.max(.8, weaponScale * .72) * pulse);
			}
		} else if (style === "smash") {
			const windupEnd = .4;
			if (t < strikeAt) {
				group.scale.setScalar(weaponScale * (1 + impactPulse));
				if (t < windupEnd) {
					const tp = easeOutCubic((t - .28) / (windupEnd - .28));
					group.position.set(anchor.x, anchor.y + tp * .55, anchor.z);
					group.rotation.x = -tp * 1.15;
				} else {
					const rawTp = (t - windupEnd) / (strikeAt - windupEnd);
					const drop = Math.pow(rawTp, 2.2);
					group.position.set(anchor.x, anchor.y + .55 - drop * 1.2, anchor.z);
					group.rotation.x = -1.15 + drop * 1.5;
				}
			} else {
				const tp = easeOutCubic((t - strikeAt) / (1 - strikeAt));
				group.position.set(anchor.x, anchor.y - .65 * (1 - tp), anchor.z);
				group.rotation.x = .35 * (1 - tp);
				group.scale.setScalar(weaponScale * (1 - tp * .4 + impactPulse));
			}
		} else if (style === "clamp") {
			const openAngle = .55;
			group.position.set(anchor.x, anchor.y, anchor.z);
			if (t < strikeAt) {
				const rawTp = (t - .28) / (strikeAt - .28);
				const tp = easeInCubic(rawTp);
				left.rotation.z = openAngle * (1 - tp) + .05 * tp;
				right.rotation.z = -openAngle * (1 - tp) - .05 * tp;
				group.scale.setScalar(weaponScale * (1 + impactPulse));
			} else {
				const rawTp = (t - strikeAt) / (1 - strikeAt);
				const tp = easeOutCubic(rawTp);
				left.rotation.z = .05 + tp * .3;
				right.rotation.z = -.05 - tp * .3;
				const fade = 1 - tp * .4;
				group.scale.setScalar(weaponScale * (fade + impactPulse));
			}
		}
		// loop53: 終わりで大きさ0.6倍のまま二値消滅していた。最後の1割で収める
		// (着弾・振りの大きさは従来どおり)。
		if (t > .9) {
			const shrinkQ = (t - .9) / .1;
			const shrinkF = Math.pow(1 - shrinkQ, 2);
			group.scale.set(group.scale.x * shrinkF, group.scale.y * shrinkF, group.scale.z * shrinkF);
		}
		if (smashArc) {
			const arcP = t < .28 ? 0 : t < strikeAt ? (t - .28) / Math.max(.01, strikeAt - .28) : 1;
			const arcFade = t < strikeAt ? arcP : Math.pow(Math.max(0, 1 - (t - strikeAt) / Math.max(.01, 1 - strikeAt)), arcSharp ? .4 : .75);
			smashArc.position.set(group.position.x, group.position.y + .55 * weaponScale, group.position.z + forwardZ * .06);
			smashArc.rotation.x = group.rotation.x - .3;
			smashArc.scale.setScalar(weaponScale * (.95 + .55 * arcP));
			smashArc.material.opacity = .7 * arcFade;
			smashArc.visible = arcFade > .01;
			if (smashArcTrail) {
				smashArcTrail.position.copy(smashArc.position);
				smashArcTrail.rotation.x = smashArc.rotation.x + .35;
				smashArcTrail.scale.setScalar(weaponScale * (.9 + .5 * arcP));
				smashArcTrail.material.opacity = .4 * arcFade;
				smashArcTrail.visible = arcFade > .01;
			}
		}
		if (slashArc) {
			const arcP = t < .28 ? 0 : t < strikeAt ? (t - .28) / Math.max(.01, strikeAt - .28) : 1;
			// 2026/12/10 変更: 振り抜き後の弧を長く残す(sharp代表は指数0.4、それ以外も0.75で少し長めに)。
			const arcFade = t < strikeAt ? arcP : Math.pow(Math.max(0, 1 - (t - strikeAt) / Math.max(.01, 1 - strikeAt)), arcSharp ? .4 : .75);
			slashArc.position.set(group.position.x, group.position.y, group.position.z + forwardZ * .06);
			slashArc.rotation.z = group.rotation.z - sideSign * .4;
			slashArc.scale.setScalar(weaponScale * (.85 + .55 * arcP));
			slashArc.material.opacity = .72 * arcFade;
			slashArc.visible = arcFade > .01;
			if (slashArcTrail) {
				// 残像の弧: 本体の少し後ろの角度に薄く重ね、振りの方向が読めるようにする。
				slashArcTrail.position.copy(slashArc.position);
				slashArcTrail.rotation.z = slashArc.rotation.z + sideSign * .38;
				slashArcTrail.scale.setScalar(weaponScale * (.8 + .5 * arcP));
				slashArcTrail.material.opacity = .34 * arcFade;
				slashArcTrail.visible = arcFade > .01;
			}
		}
		if (!group.userData.hit && t >= strikeAt) {
			group.userData.hit = true;
			group.userData.hitAt = strikeAt;
			if (style === "smash") triggerShockwave();
			triggerCameraShake(style === "smash" ? .3 : style === "clamp" ? .22 : .2);
			triggerBattleFlash("#ffffff", .4);
		}
		// loop55: 戦闘が途中で終わると仮想時計が止まって終了処理へ届かず、
		// 隠した常駐武器が次の戦闘まで消えたまま残っていた
		// 2026/12/24 修正(リリース前チェック3周目): 第2形態化などでモデルが
		// 作り直されると、破棄された旧モデルの凍結位置で武器だけ振り続け、
		// 新モデルの常駐武器と合わせて2本に見えていた。攻撃者が現在の
		// 味方/敵モデル一覧に居なくなったら終了処理へ入る。
		const attackerGone = attackerWasListed && !((window.allyModels || []).includes(mesh) || (window.enemyBattleModels || []).includes(mesh));
		// 2026/12/25 修正(周W): 決着で本体モーションを止めたら召喚武器も畳む
		// (とどめモーション保持の決着では印が付かないので最後まで見せる)
		// loop13: 反撃等で攻撃者が倒れたら召喚武器だけ振り続けない
		const attackerDown = !!(mesh.userData && (mesh.userData.fainted || mesh.userData.defeatAnim));
		const battleChanged = !!(battleAtUltimate && window.battleState !== battleAtUltimate);
		const motionStopped = !!(mesh.userData && mesh.userData.battleEndMotionStopped);
		if (t >= 1 || attackerGone || motionStopped || attackerDown || battleChanged) {
			try {
				// 2026/12/03 追加(dg): 隠した常駐の武器を戻す。
				restoreHeldWeaponAfterUltimate(mesh);
				battleScene.remove(group);
				disposeModel(group);
				if (coconutWarning) {
					battleScene.remove(coconutWarning);
					disposeModel(coconutWarning);
				}
				if (slashArc) {
					battleScene.remove(slashArc);
					slashArc.geometry.dispose();
					slashArc.material.dispose();
				}
				if (slashArcTrail) {
					battleScene.remove(slashArcTrail);
					slashArcTrail.material.dispose();
				}
				if (smashArc) {
					battleScene.remove(smashArc);
					smashArc.geometry.dispose();
					smashArc.material.dispose();
				}
				if (smashArcTrail) {
					battleScene.remove(smashArcTrail);
					smashArcTrail.material.dispose();
				}
			} catch (e) {}
			return;
		}
		requestAnimationFrame(animate);
	})();
}
/* ---------------------------------------------------------
魔法のフォーク (2026/10/20 作り直し)
以前は、小さなフォークが0.7秒でふわっと飛んで当たるだけで、カメラも動かず「技」に見えなかった。
今は、カメラワークで4つの場面をつなぐ「必殺技」にした:
① ため(0.72秒)  : 味方を横から寄りで映し、フォークが頭上に現れて回りながら光る。足元に輪。技名バナー。
② 投てき(0.52秒): 飛んでいくフォークを後ろから追いかけるカメラ。光の尾を引き、スピード線が走る。
③ 命中          : 一瞬止まり(ヒットストップ)、敵へ寄ったカメラが衝撃で揺れる。放射状の光とフラッシュ。
④ 余韻(0.62秒)  : カメラがゆっくり元の位置へ戻る。
カメラは battleCinematic の compute(経過ms)で毎フレーム決める(総攻撃と同じ仕組み)。
ダメージ表示は「命中の瞬間」に出るよう、この関数は命中の少しあとで解決し、余韻はそのまま続ける。
--------------------------------------------------------- */
let forkGlowTexture = null;
function getForkGlowTexture() {
	if (forkGlowTexture) return forkGlowTexture;
	const canvas = document.createElement("canvas");
	canvas.width = 64;
	canvas.height = 64;
	const ctx = canvas.getContext("2d");
	if (ctx && typeof ctx.createRadialGradient === "function") {
		const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
		g.addColorStop(0, "rgba(255,255,255,1)");
		g.addColorStop(.35, "rgba(255,255,255,0.55)");
		g.addColorStop(1, "rgba(255,255,255,0)");
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, 64, 64);
	}
	forkGlowTexture = new THREE.CanvasTexture(canvas);
	return forkGlowTexture;
}
const FORK_CHARGE_MS = 720;
const FORK_THROW_MS = 520;
const FORK_OUTRO_MS = 620;
/** 魔法のフォーク専用攻撃: ため → 追いかけるカメラで投てき → 命中。戻り値は「命中の少しあと」に解決する。 */
/**
* 2026/12/15 修正(夜間バグ探し第2周): 魔法のフォークの着弾y=0.95・命中カメラ
* 固定では、巨大ボスの足元へ刺さり頭頂が切れた。対象boundsから着弾高さ・
* 前面・カメラ距離/注視を決める(通常対象は従来値)。
*/
function magicForkTargetGeometry(halfWidth, halfDepth, topY) {
	const impactY = Math.max(.95, topY * .55);
	const frontOffset = Math.max(0, halfDepth - .8);
	return {
		impactY,
		frontOffset,
		camDist: 3 + Math.max(0, topY - 1.8) * .9 + frontOffset,
		lookY: Math.max(1, impactY)
	};
}
if (typeof window !== "undefined") window.magicForkTargetGeometry = magicForkTargetGeometry;
function playMagicForkAttackEffect(attacker, target, stageNo, quality) {
	return new Promise((resolve) => {
		const scene = window.battleScene;
		if (!attacker || !target || !scene) {
			resolve();
			return;
		}
		const strong = quality >= 1.4;
		const profile = BOSS_ENTRANCE_PROFILES[stageNo] || {
			element: "light",
			motion: "surge",
			flash: "#fff0a8",
			flashPeak: .36,
			shake: .14
		};
		const elementColor = ELEMENT_EFFECT_COLORS[profile.element] || 0xffe066;
		const colorHex = "#" + elementColor.toString(16).padStart(6, "0");
		const shaftMaterial = new THREE.MeshStandardMaterial({
			color: 9987615,
			metalness: .55,
			roughness: .35
		});
		const tineMaterial = new THREE.MeshStandardMaterial({
			color: elementColor,
			metalness: .58,
			roughness: .28,
			emissive: elementColor,
			emissiveIntensity: strong ? .5 : .32
		});
		// --- フォーク本体 (outer=位置と向き / spinner=軸まわりの回転) ---
		const outer = markBattleTransient(new THREE.Group());
		outer.rotation.order = "YXZ";
		const spinner = new THREE.Group();
		outer.add(spinner);
		const handle = new THREE.Mesh(new THREE.CylinderGeometry(.025, .04, .62, 8), shaftMaterial);
		handle.position.y = -.16;
		spinner.add(handle);
		const crossbar = new THREE.Mesh(new THREE.BoxGeometry(.26, .055, .065), tineMaterial);
		crossbar.position.y = .22;
		spinner.add(crossbar);
		for (let i = 0; i < 4; i++) {
			const x = (i - 1.5) * .065;
			const tine = new THREE.Mesh(new THREE.CylinderGeometry(.012, .021, .24, 6), tineMaterial);
			tine.position.set(x, .36, 0);
			spinner.add(tine);
			const tip = new THREE.Mesh(new THREE.ConeGeometry(.021, .1, 6), tineMaterial);
			tip.position.set(x, .52, 0);
			spinner.add(tip);
		}
		// 後光(フォークの後ろでふくらむ光)
		const haloMat = new THREE.SpriteMaterial({
			map: getForkGlowTexture(),
			color: elementColor,
			transparent: true,
			depthWrite: false,
			blending: THREE.AdditiveBlending,
			opacity: 0
		});
		const halo = new THREE.Sprite(haloMat);
		halo.position.y = .2;
		halo.scale.set(1.4, 1.4, 1);
		outer.add(halo);
		outer.traverse((obj) => {
			if (obj.isMesh) {
				obj.castShadow = false;
				obj.receiveShadow = false;
			}
		});
		outer.scale.setScalar(.001);
		scene.add(outer);
		// --- 光の尾(使い回す小さな光の玉) ---
		const trail = [];
		const TRAIL_N = 14;
		for (let i = 0; i < TRAIL_N; i++) {
			const m = new THREE.SpriteMaterial({
				map: getForkGlowTexture(),
				color: elementColor,
				transparent: true,
				depthWrite: false,
				blending: THREE.AdditiveBlending,
				opacity: 0
			});
			const sp = markBattleTransient(new THREE.Sprite(m));
			sp.scale.set(.5, .5, 1);
			sp.visible = false;
			scene.add(sp);
			trail.push({
				sp,
				life: 0
			});
		}
		let trailHead = 0;
		// --- 足元の輪(ため) ---
		const ringMat = new THREE.MeshBasicMaterial({
			color: elementColor,
			transparent: true,
			opacity: 0,
			depthWrite: false,
			side: THREE.DoubleSide,
			blending: THREE.AdditiveBlending
		});
		const ring = markBattleTransient(new THREE.Mesh(new THREE.RingGeometry(.82, 1, 40), ringMat));
		ring.rotation.x = -Math.PI / 2;
		scene.add(ring);
		// --- 位置関係 ---
		const ax = attacker.position.x, az = attacker.position.z;
		const side = ax >= 0 ? -1 : 1;
		const from = {
			x: ax,
			y: Math.max(.85, attacker.position.y + 1.05),
			z: az + .1
		};
		const hover = {
			x: ax,
			y: from.y + .5,
			z: az + .05
		};
		let forkBox = null;
		try {
			forkBox = new THREE.Box3().setFromObject(target);
		} catch (err) {
			forkBox = null;
		}
		const forkGeo = !forkBox || forkBox.isEmpty() ? magicForkTargetGeometry(0, 0, 0) : magicForkTargetGeometry((forkBox.max.x - forkBox.min.x) / 2, (forkBox.max.z - forkBox.min.z) / 2, forkBox.max.y);
		const to = {
			x: target.position.x,
			y: forkGeo.impactY,
			z: target.position.z + forkGeo.frontOffset
		};
		const tx = to.x - from.x, tz = to.z - from.z;
		const hLen = Math.hypot(tx, tz) || 1;
		const dirH = {
			x: tx / hLen,
			z: tz / hLen
		};
		const heading = Math.atan2(-tx, -tz);
		const flightPos = (u) => {
			const e = easeInCubic(u);
			const arc = Math.sin(u * Math.PI) * .55;
			return {
				x: hover.x + (to.x - hover.x) * e,
				y: hover.y + (to.y - hover.y) * e + arc,
				z: hover.z + (to.z - hover.z) * e
			};
		};
		const T_THROW = FORK_CHARGE_MS;
		const T_IMPACT = FORK_CHARGE_MS + FORK_THROW_MS;
		const T_END = T_IMPACT + FORK_OUTRO_MS;
		const start = battleNow();
		// --- カメラ(battleCinematic: 毎フレーム battle-camera.ts が参照する) ---
		const camPose = (t) => {
			if (t < T_THROW) {
				// ① 味方を横から寄りで。ゆっくり近づく
				const p = easeOutCubic(Math.min(1, t / T_THROW));
				const d = 2.7 - .7 * p;
				return {
					px: ax + side * d,
					py: 1 + .2 * p,
					pz: az + .35,
					lx: ax,
					ly: .85 + .35 * p,
					lz: az - .15
				};
			}
			if (t < T_IMPACT) {
				// ② 飛んでいくフォークを、少し後ろ上から追いかける
				const u = (t - T_THROW) / FORK_THROW_MS;
				const f = flightPos(u);
				return {
					px: f.x - dirH.x * 2.1 + side * .9,
					py: f.y + .8,
					pz: f.z - dirH.z * 2.1,
					lx: f.x + dirH.x * 1.6,
					ly: f.y - .05,
					lz: f.z + dirH.z * 1.6
				};
			}
			// ③④ 命中: 敵へ寄る(衝撃でぐっと近づき、そのあとゆっくり引く)
			const k = t - T_IMPACT;
			const push = easeOutCubic(Math.min(1, k / 240));
			const pull = k > 380 ? easeOutCubic(Math.min(1, (k - 380) / 240)) : 0;
			const dist = forkGeo.camDist - .9 * push + .7 * pull;
			return {
				px: to.x - side * 1.3,
				py: forkGeo.lookY + .2 * pull,
				pz: to.z + dist,
				lx: to.x,
				ly: forkGeo.lookY,
				lz: to.z
			};
		};
		// 2026/12/24 修正(リリース前チェック3周目): 自分が設定したシネマティックを
		// 控える。余韻終了時に次行動(連携総攻撃等)が設定済みのカメラ・バナー・FXを
		// 無条件に消していたため、自分のものの場合だけ片付ける。
		const forkCinematic = {
			active: true,
			start,
			compute: camPose,
			pos: new THREE.Vector3(),
			look: new THREE.Vector3()
		};
		window.battleCinematic = forkCinematic;
		if (typeof window.setBattleCameraMode === "function") window.setBattleCameraMode("action");
		const sfx = (name) => {
			const f = window.SFX && window.SFX[name];
			if (typeof f === "function") f();
		};
		const flash = (color, peak) => {
			if (typeof window.triggerBattleFlash === "function") window.triggerBattleFlash(color, peak);
		};
		const cleanupFns = [];
		let finished = false;
		let resolved = false;
		const settle = () => {
			if (!resolved) {
				resolved = true;
				resolve();
			}
		};
		const finish = () => {
			if (finished) return;
			finished = true;
			const forkOwnsCinematic = window.battleCinematic === forkCinematic;
			if (forkOwnsCinematic) {
				forkCinematic.active = false;
				window.battleCinematic = null;
				if (typeof removeCoopBanner === "function") removeCoopBanner();
				if (typeof removeCoopAnimeFx === "function") removeCoopAnimeFx();
			}
			[
				outer,
				ring,
				...trail.map((t) => t.sp)
			].forEach((o) => {
				try {
					scene.remove(o);
					if (typeof window.disposeModel === "function") window.disposeModel(o);
				} catch (e) {}
			});
			cleanupFns.forEach((fn) => {
				try {
					fn();
				} catch (e) {}
			});
			settle();
		};
		// ① の始まり: 技名・光・音
		if (typeof showCoopBanner === "function") showCoopBanner("魔法のフォーク！", "うみの精霊の力が、フォークに宿る", colorHex);
		if (typeof ensureCoopAnimeFx === "function") ensureCoopAnimeFx(colorHex, profile.element);
		sfx("forkCharge");
		flash(colorHex, .18);
		let threwSound = false;
		let impacted = false;
		let bannerRemoved = false;
		let prevForkAt = start;
		// 2026/12/16 モーション点検loop10: 命中後の遅延演出は実時間setTimeoutだと
		// ヒットストップ・倍速で本体の仮想時計とずれ、戦闘終了後にも発火していた。
		// 仮想時計の相対時刻で予約し、フレーム内で同じ戦闘のときだけ発火する。
		const battleAtFork = window.battleState;
		const forkTimers = [];
		const forkDelay = (atMs, fn) => {
			forkTimers.push({
				at: atMs,
				fn
			});
		};
		(function frame() {
			if (finished) return;
			if (!window.battleState || battleAtFork && window.battleState !== battleAtFork) {
				finish();
				return;
			}
			const forkNow = battleNow();
			const forkStep = battleFxStepSeconds(prevForkAt, forkNow) * 60;
			prevForkAt = forkNow;
			const t = forkNow - start;
			for (let i = forkTimers.length - 1; i >= 0; i--) {
				if (t >= forkTimers[i].at) {
					const due = forkTimers.splice(i, 1)[0];
					due.fn();
				}
			}
			if (t < T_THROW) {
				// ①: 頭上に現れ、回りながら大きくなって光る。足元に輪が広がる
				const p = Math.min(1, t / T_THROW);
				const grow = easeOutBack(Math.min(1, p * 1.25));
				outer.position.set(hover.x, hover.y + .08 * Math.sin(p * Math.PI), hover.z);
				const aim = Math.max(0, (p - .78) / .22);
				const elev = Math.atan2(to.y - hover.y, hLen);
				outer.rotation.set((-Math.PI / 2 + elev) * aim, heading * aim, 0);
				spinner.rotation.y = p * p * 14;
				outer.scale.setScalar(Math.max(.001, .5 + (strong ? .75 : .6) * grow));
				haloMat.opacity = .55 * Math.min(1, p * 1.6);
				halo.scale.setScalar(.8 + .8 * p);
				ring.position.set(ax, attacker.position.y + .06, az);
				const rp = p * 1.4 % 1;
				ring.scale.setScalar(.5 + 1.8 * rp);
				ringMat.opacity = .85 * (1 - rp) * Math.min(1, p * 3);
				if (typeof window.spawnElementEffect === "function" && !(Math.floor(p * 10) % 4) && Math.random() < .18) window.spawnElementEffect(attacker, profile.element, { offsetY: .4 });
			} else if (t < T_IMPACT) {
				if (!bannerRemoved) {
					bannerRemoved = true;
					if (typeof removeCoopBanner === "function") removeCoopBanner();
				}
				if (!threwSound) {
					threwSound = true;
					sfx("forkThrow");
					flash("#ffffff", .22);
					if (typeof window.triggerCameraShake === "function") window.triggerCameraShake(.1);
				}
				// ②: 加速しながら飛ぶ。軸まわりに高速回転し、光の尾を引く
				const u = (t - T_THROW) / FORK_THROW_MS;
				const f = flightPos(u);
				const nx = flightPos(Math.min(1, u + .02));
				const elev = Math.atan2(nx.y - f.y, Math.hypot(nx.x - f.x, nx.z - f.z));
				outer.position.set(f.x, f.y, f.z);
				outer.rotation.set(-Math.PI / 2 + elev, heading, 0);
				spinner.rotation.y += .9 * forkStep;
				// loop53: ため終わり(大きさ1.1/1.25・光輪1.6・濃さ0.55)から
				// 飛行(1.2/1.35・1.3・0.5)へ二値で跳んでいた。飛び始めで寄せる。
				const forkBlend = Math.min(1, u * 4);
				const forkEase = forkBlend * forkBlend * (3 - 2 * forkBlend);
				outer.scale.setScalar((strong ? 1.25 : 1.1) + ((strong ? 1.35 : 1.2) - (strong ? 1.25 : 1.1)) * forkEase);
				haloMat.opacity = .55 - .05 * forkEase;
				halo.scale.setScalar(1.6 - .3 * forkEase);
				ringMat.opacity = Math.max(0, ringMat.opacity - .1 * forkStep);
				const tr = trail[trailHead];
				trailHead = (trailHead + 1) % TRAIL_N;
				tr.sp.position.set(f.x, f.y, f.z);
				tr.sp.visible = true;
				tr.life = 1;
				trail.forEach((it) => {
					if (it.life <= 0) {
						it.sp.visible = false;
						return;
					}
					it.life -= .085 * forkStep;
					it.sp.material.opacity = Math.max(0, it.life) * .9;
					const sc = .25 + it.life * .7;
					it.sp.scale.set(sc, sc, 1);
				});
			} else {
				if (!impacted) {
					impacted = true;
					// ③ 命中: 一瞬止まり、光が弾ける
					if (typeof triggerHitStop === "function") triggerHitStop(strong ? 150 : 110);
					if (typeof window.triggerCameraShake === "function") window.triggerCameraShake(strong ? .5 : .36);
					flash("#ffffff", .5);
					forkDelay(T_IMPACT + 90, () => flash(colorHex, strong ? .6 : .42));
					if (typeof pulseCoopAnimeFx === "function") pulseCoopAnimeFx(colorHex, true);
					if (typeof window.triggerShockwave === "function") window.triggerShockwave();
					sfx("forkHit");
					if (typeof window.spawnElementEffect === "function") {
						window.spawnElementEffect(target, profile.element, {
							skill: true,
							offsetY: .35
						});
						forkDelay(T_IMPACT + 100, () => window.spawnElementEffect && window.spawnElementEffect(target, profile.element, {
							skill: true,
							offsetY: .6
						}));
						forkDelay(T_IMPACT + 200, () => window.spawnElementEffect && window.spawnElementEffect(target, profile.element, {
							skill: true,
							offsetY: .15
						}));
					}
					outer.visible = false;
					trail.forEach((it) => {
						it.sp.visible = false;
					});
					// 地面に広がる衝撃の輪
					ring.position.set(to.x, .06, to.z);
					ring.scale.setScalar(.4);
					ringMat.opacity = .95;
					// ダメージ表示は命中の瞬間に出す(仮想時計で遅らせるとヒットストップ分だけ
					// 数字が命中より遅れて見える)。余韻のカメラはこのまま続ける。
					settle();
				}
				const k = t - T_IMPACT;
				ring.scale.setScalar(.4 + (strong ? 4.2 : 3.2) * easeOutCubic(Math.min(1, k / 420)));
				ringMat.opacity = .95 * Math.max(0, 1 - k / 420);
				if (t >= T_END) {
					finish();
					return;
				}
			}
			requestAnimationFrame(frame);
		})();
		// 万一 battleNow が止まったままでも、実時間で最大6秒で片付ける
		setTimeout(() => {
			if (!finished) finish();
		}, typeof window.FORK_REAL_CAP_MS === "number" ? window.FORK_REAL_CAP_MS : 6e3);
	});
}
/**
* ボスのブレス：口元に光がたまる演出(2026/12/02 追加)。
* のけぞりの間(発射前)に口元で光の球がだんだん大きくなる。発射(strike)と同時に消し、
* あとは spawnBreathSweepFX の先端の光球が引き継ぐ。光の色はブレスの属性色。
* 光は戦闘中の一時的な演出(markBattleTransient)として作るので、戦闘が途中で
* 終わっても残らない。終わったら必ず removeBreathMuzzleGlow で片付ける。
*/
/**
* ブレスの発射口(口元)のワールド座標。
* 2026/12/15 修正(実機感想「龍のビームは口から出る形に」): 従来は全キャラ
* 共通で「体の中心・高さ1.05」固定だったため、大きなおこげ龍ではビームが
* 胴体の下から出ていた。龍だけ頭の骨(dragonHeadBone)の現在位置を口元とし、
* 向いている方向へ少し前に出す。GLB未読み込みの手組み龍はモデルの箱の
* 上部・正面側を口元とみなす。他のキャラは従来どおり。
* 数値・攻撃時間・当たる瞬間は変えない(発射位置だけ)。
*/
function breathMuzzlePosition(mesh, dir = {
	x: 0,
	z: 1
}, useBase = false) {
	const len = Math.hypot(dir.x || 0, dir.z || 0) || 1;
	const ux = (dir.x || 0) / len;
	const uz = (dir.z || 0) / len;
	const ud = mesh && mesh.userData || {};
	if (ud.isDragonKing) {
		const head = ud.dragonHeadBone;
		if (head && typeof head.getWorldPosition === "function" && typeof THREE !== "undefined") {
			try {
				if (typeof mesh.updateMatrixWorld === "function") mesh.updateMatrixWorld(true);
				const p = new THREE.Vector3();
				head.getWorldPosition(p);
				const s = mesh.scale && mesh.scale.x || 1;
				// 頭の骨は頭と首の付け根。口先は向いている方向へ少し前。
				return {
					x: p.x + ux * .38 * s,
					y: p.y - .02 * s,
					z: p.z + uz * .38 * s
				};
			} catch (e) {}
		}
		if (typeof THREE !== "undefined") {
			try {
				if (typeof mesh.updateMatrixWorld === "function") mesh.updateMatrixWorld(true);
				const box = new THREE.Box3().setFromObject(mesh);
				if (!box.isEmpty()) {
					const h = box.max.y - box.min.y;
					const depth = box.max.z - box.min.z;
					return {
						x: (box.min.x + box.max.x) / 2 + ux * .3,
						y: box.min.y + h * .72,
						z: (uz >= 0 ? box.max.z - depth * .12 : box.min.z + depth * .12) + uz * .2
					};
				}
			} catch (e) {}
		}
	}
	const baseX = useBase && ud.baseX !== undefined ? ud.baseX : mesh.position.x;
	const baseZ = useBase && ud.baseZ !== undefined ? ud.baseZ : mesh.position.z;
	// 従来値: 薙ぎ払い版(useBase)は絶対高さ1.05、口元光は mesh.position.y+1.05
	return {
		x: baseX + ux * .5,
		y: useBase ? 1.05 : mesh.position.y + 1.05,
		z: baseZ + uz * .7
	};
}
window.breathMuzzlePosition = breathMuzzlePosition;
function updateBreathMuzzleGlow(a, mesh, progress, element) {
	if (!mesh || typeof THREE === "undefined") return;
	if (progress <= 0) {
		removeBreathMuzzleGlow(a);
		return;
	}
	if (!a.muzzleGlow) {
		const color = element && ELEMENT_EFFECT_COLORS[element] || 9060320;
		const group = markBattleTransient(new THREE.Group());
		const coreMat = new THREE.MeshBasicMaterial({
			color: 0xffffff,
			transparent: true,
			opacity: .95
		});
		const core = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 10), coreMat);
		group.add(core);
		const glowMat = new THREE.MeshBasicMaterial({
			color,
			transparent: true,
			opacity: .5
		});
		const glow = new THREE.Mesh(new THREE.SphereGeometry(.34, 12, 10), glowMat);
		group.add(glow);
		group.userData.coreMat = coreMat;
		group.userData.glowMat = glowMat;
		try {
			battleScene.add(group);
		} catch (e) {
			return;
		}
		a.muzzleGlow = group;
	}
	const g = a.muzzleGlow;
	// 発射口は spawnBreathSweepFX と同じ位置(正面に少し出す)。
	// 体が立ち上がるのに合わせて、光も口元を追いかける。
	const dir = a.dir || {
		x: 0,
		z: 1
	};
	const muzzle = breathMuzzlePosition(mesh, dir, false);
	g.position.set(muzzle.x, muzzle.y, muzzle.z);
	const s = .15 + Math.min(1, progress) * .85;
	g.scale.set(s, s, s);
	if (g.userData.coreMat) g.userData.coreMat.opacity = .5 + Math.min(1, progress) * .45;
	if (g.userData.glowMat) g.userData.glowMat.opacity = .25 + Math.min(1, progress) * .3;
}
function removeBreathMuzzleGlow(a) {
	if (!a || !a.muzzleGlow) return;
	try {
		battleScene.remove(a.muzzleGlow);
		disposeModel(a.muzzleGlow);
	} catch (e) {}
	a.muzzleGlow = null;
}
function spawnBreathSweepFX(mesh, element, targetModels, perTargetMs = 280, dir = {
	x: 0,
	z: 1
}) {
	if (!mesh || !targetModels || targetModels.length === 0) return;
	const elementColor = ELEMENT_EFFECT_COLORS[element] || 9060320;
	// 2026/12/13 点検: breath を使うボスが複数いるため、色・太さ・揺れ・先端の形は
	// キャラのプロファイルで変える。薙ぎ払いの速さと当たる順番は変えない。
	const breathProfile = (() => {
		try {
			return typeof characterMotionProfileForMesh === "function" ? characterMotionProfileForMesh(mesh) : null;
		} catch (e) {
			return null;
		}
	})();
	const color = (() => {
		if (!breathProfile || typeof breathProfile.fxColor !== "number") return elementColor;
		const mixed = new THREE.Color(elementColor);
		mixed.lerp(new THREE.Color(breathProfile.fxColor), .42);
		return mixed.getHex();
	})();
	const beamWidth = breathProfile && typeof breathProfile.fxCountMult === "number" ? Math.max(.82, Math.min(1.22, breathProfile.fxCountMult)) : 1;
	const wobbleFreq = breathProfile && typeof breathProfile.flavorFreq === "number" ? .03 + breathProfile.flavorFreq * .006 : .045;
	const wobbleDir = breathProfile && breathProfile.spinDir === -1 ? -1 : 1;
	// 発射口(口元。龍は頭の骨の位置、他は従来どおり体の中心・高さ1.05)
	const muzzle = breathMuzzlePosition(mesh, dir, true);
	const muzzleX = muzzle.x;
	const muzzleZ = muzzle.z;
	const muzzleY = muzzle.y;
	// 薙ぎ払う先端の通り道: 列を左から右へ並べる(パーティも敵も並び順がそのまま左から右)
	// 敵の列は少し高めの位置をなぞる。
	const targetY = (dir.z || 0) > 0 ? .65 : .75;
	const points = targetModels.filter((m) => m).map((m) => ({
		x: m.position.x,
		y: targetY,
		z: m.position.z
	})).sort((a, b) => a.x - b.x);
	if (points.length === 0) return;
	const n = points.length;
	// 先端が1人目から最後の1人まで進む時間 + 最後に少し残して消える時間
	const sweepMs = Math.max(300, (n - 1) * perTargetMs);
	const tailMs = 200;
	const duration = sweepMs + tailMs;
	const group = markBattleTransient(new THREE.Group());
	group.position.set(muzzleX, muzzleY, muzzleZ);
	battleScene.add(group);
	// ビーム本体(芯の白 + 属性色の外側)。向きと長さを毎フレーム変える。
	const coreMat = new THREE.MeshBasicMaterial({
		color: 0xffffff,
		transparent: true,
		opacity: .95
	});
	const core = new THREE.Mesh(new THREE.CylinderGeometry(.09 * beamWidth, .16 * beamWidth, 1, 10, 1, true), coreMat);
	core.position.y = .5;
	core.scale.y = 1e-4;
	group.add(core);
	// 2026/12/28 刷新: 芯(白)+中層(属性色)+外層(薄い属性色)の滑らかな3層。
	const midMat = new THREE.MeshBasicMaterial({
		color,
		transparent: true,
		opacity: .62,
		side: THREE.DoubleSide
	});
	const mid = new THREE.Mesh(new THREE.CylinderGeometry(.15 * beamWidth, .3 * beamWidth, 1, 14, 1, true), midMat);
	mid.position.y = .5;
	mid.scale.y = 1e-4;
	group.add(mid);
	const outerMat = new THREE.MeshBasicMaterial({
		color,
		transparent: true,
		opacity: .2,
		side: THREE.DoubleSide
	});
	const beamSheath = new THREE.Mesh(new THREE.CylinderGeometry(.3 * beamWidth, .68 * beamWidth, 1, 16, 1, true), outerMat);
	beamSheath.position.y = .5;
	beamSheath.scale.y = 1e-4;
	group.add(beamSheath);
	const outer = beamSheath;
	// 発射口の閃光(発射の瞬間だけ大きく、すぐ細る)
	const flashScale = typeof window.getFlashScale === "function" ? window.getFlashScale() : 1;
	const muzzleFlashMat = new THREE.MeshBasicMaterial({
		color: 0xffffff,
		transparent: true,
		opacity: .9 * flashScale
	});
	const muzzleFlash = new THREE.Mesh(new THREE.SphereGeometry(.42 * beamWidth, 14, 10), muzzleFlashMat);
	muzzleFlash.position.y = .05;
	group.add(muzzleFlash);
	// 発射口→先端へ流れる螺旋粒子(均一なねじれで方向と勢いを見せる)
	const fxDensity = typeof window.getEffectDensity === "function" ? window.getEffectDensity() : 1;
	const flowCount = Math.max(0, Math.min(36, Math.round(28 * fxDensity * beamWidth)));
	const flowMat = new THREE.MeshBasicMaterial({
		color: 0xffffff,
		transparent: true,
		opacity: .85
	});
	const flowGeo = new THREE.SphereGeometry(.055 * beamWidth, 8, 6);
	const flowParticles = [];
	for (let i = 0; i < flowCount; i++) {
		const fp = new THREE.Mesh(flowGeo, flowMat);
		group.add(fp);
		flowParticles.push(fp);
	}
	// 着弾の同心円リング2重(各対象の到達時刻に出す。ダメージ確定時刻は変えない)
	const impactRings = [];
	points.forEach((pt, idx) => {
		for (let r = 0; r < 2; r++) {
			const mat = new THREE.MeshBasicMaterial({
				color,
				transparent: true,
				opacity: 0,
				side: THREE.DoubleSide
			});
			const ring = new THREE.Mesh(new THREE.RingGeometry(.32 + r * .22, .42 + r * .22, 40), mat);
			ring.position.set(pt.x, pt.y, pt.z);
			ring.rotation.x = -Math.PI / 2;
			ring.visible = false;
			const holder = markBattleTransient(new THREE.Group());
			holder.add(ring);
			battleScene.add(holder);
			impactRings.push({
				mesh: ring,
				mat,
				atMs: idx * perTargetMs + r * 90
			});
			ring.userData.holder = holder;
		}
	});
	// 先端の光球(ビームの先っぽ)。グループの先端に付けて一緒に動く。
	const headMat = new THREE.MeshBasicMaterial({
		color: 0xffffff,
		transparent: true,
		opacity: .95
	});
	const headShape = breathProfile && typeof breathProfile.fxShape === "string" ? breathProfile.fxShape : "sphere";
	const headGeo = headShape === "octa" ? new THREE.OctahedronGeometry(.28) : headShape === "tetra" ? new THREE.TetrahedronGeometry(.3) : headShape === "cone" ? new THREE.ConeGeometry(.24, .48, 8) : headShape === "torus" ? new THREE.TorusGeometry(.22, .09, 8, 16) : headShape === "box" ? new THREE.BoxGeometry(.36, .36, .36) : headShape === "cylinder" ? new THREE.CylinderGeometry(.18, .18, .42, 10) : new THREE.SphereGeometry(.22, 12, 10);
	const head = new THREE.Mesh(headGeo, headMat);
	head.name = "breathHead";
	head.position.y = 1e-4;
	group.add(head);
	const headGlowMat = new THREE.MeshBasicMaterial({
		color,
		transparent: true,
		opacity: .5
	});
	const headGlow = new THREE.Mesh(new THREE.SphereGeometry(.38, 12, 10), headGlowMat);
	headGlow.position.y = 1e-4;
	group.add(headGlow);
	const upAxis = new THREE.Vector3(0, 1, 0);
	const start = battleNow();
	const battleAtBreathSweep = window.battleState;
	if (typeof window.triggerCameraShake === "function") window.triggerCameraShake(.15);
	(function animate() {
		const elapsed = battleNow() - start;
		const t = Math.min(1, elapsed / duration);
		// 先端の位置: 1人目→最後の1人へ、1人ずつ perTargetMs 間隔で進む
		const prog = Math.min(1, elapsed / Math.max(1, sweepMs));
		let px, py, pz;
		const first = points[0];
		if (!first) return;
		if (n <= 1) {
			px = first.x;
			py = first.y;
			pz = first.z;
		} else {
			const seg = Math.min(n - 2, Math.floor(prog * (n - 1)));
			const segT = Math.min(1, prog * (n - 1) - seg);
			const a = points[seg] ?? first;
			const b = points[seg + 1] ?? a;
			px = a.x + (b.x - a.x) * segT;
			py = a.y + (b.y - a.y) * segT;
			pz = a.z + (b.z - a.z) * segT;
		}
		const dx = px - muzzleX, dy = py - muzzleY, dz = pz - muzzleZ;
		const len = Math.max(.5, Math.hypot(dx, dy, dz));
		const dirVec = new THREE.Vector3(dx / len, dy / len, dz / len);
		group.quaternion.setFromUnitVectors(upAxis, dirVec);
		// 太さ: 発射直後に最大→持続→消滅で細る滑らかなイージング(荒い拡縮を置換)
		const grow = Math.min(1, elapsed / 140);
		const growEased = 1 - Math.pow(1 - grow, 3);
		const wobble = (.55 + .45 * growEased) * (1 + Math.sin(battleNow() * wobbleFreq * wobbleDir) * .05);
		core.scale.set(wobble, len, wobble);
		mid.scale.set(wobble * (1 + Math.sin(battleNow() * .02) * .04), len, wobble * (1 + Math.sin(battleNow() * .02) * .04));
		outer.scale.set(wobble, len, wobble);
		head.position.y = len;
		headGlow.position.y = len;
		const flashT = Math.min(1, elapsed / 260);
		const flashS = (1 - flashT) * 1.6 + .55;
		muzzleFlash.scale.set(flashS, flashS, flashS);
		muzzleFlashMat.opacity = Math.max(0, .9 - flashT * .55) * flashScale;
		// 螺旋粒子を発射口→先端へ流す(reduced-motion/フラッシュ0では止める)
		flowParticles.forEach((fp, i) => {
			if (flashScale <= 0) {
				fp.visible = false;
				return;
			}
			const phase = (elapsed / 420 + i / Math.max(1, flowCount)) % 1;
			const ang = phase * Math.PI * 6 + i * .7;
			const rad = (.1 + phase * .22) * beamWidth;
			fp.position.set(Math.cos(ang) * rad, phase * len, Math.sin(ang) * rad);
			const ps = .7 + phase * .7;
			fp.scale.set(ps, ps, ps);
		});
		impactRings.forEach(({ mesh: ring, mat, atMs }) => {
			const rt = (elapsed - atMs) / 480;
			if (rt < 0 || rt > 1) {
				ring.visible = false;
				return;
			}
			ring.visible = true;
			const rs = .5 + (1 - Math.pow(1 - rt, 2)) * 2.4;
			ring.scale.set(rs, rs, rs);
			mat.opacity = .75 * (1 - rt);
		});
		if (elapsed > sweepMs) {
			// 最後の1人に当たってから少し残して、すっと消える
			const fade = 1 - (elapsed - sweepMs) / tailMs;
			coreMat.opacity = Math.max(0, .95 * fade);
			midMat.opacity = Math.max(0, .62 * fade);
			outerMat.opacity = Math.max(0, .2 * fade);
			flowMat.opacity = Math.max(0, .85 * fade);
			headMat.opacity = Math.max(0, .95 * fade);
			headGlowMat.opacity = Math.max(0, .5 * fade);
		}
		// loop55: 戦闘終了で仮想時計が止まると rAF が残り続けていた
		if (t >= 1 || battleAtBreathSweep && window.battleState !== battleAtBreathSweep) {
			try {
				battleScene.remove(group);
				disposeModel(group);
			} catch (e) {}
			impactRings.forEach(({ mesh: ring }) => {
				const holder = ring.userData.holder;
				try {
					if (holder) {
						battleScene.remove(holder);
						disposeModel(holder);
					}
				} catch (e) {}
			});
			return;
		}
		requestAnimationFrame(animate);
	})();
}
window.spawnBreathSweepFX = spawnBreathSweepFX;
/**
* ボス・味方必殺技の演出(2026/12/02 追加): 武器の斬撃・衝撃波の薙ぎ払い。
* ブレスの薙ぎ払い(spawnBreathSweepFX)の武器版。武器の必殺技は武器そのものが
* 振るわれる演出(spawnUltimateWeaponFX)だけで、ダメージの数字はほぼ同時に出ていた。
* ここでは武器が振り抜かれたあと、光の斬撃・衝撃波が列を左から右へなぞっていき、
* 通った順にダメージが入る(参考動画の光のブレスと同じ流れ)。
* style で見た目を変える: slash=斜めの斬撃、thrust=細い突き、smash=太い衝撃波、clamp=斬撃。
* 対象は武器持ちのボス(剣・ハサミ・金箸など19体)と、仲間になったときの同じ必殺技。
* ブレスと違い、波は列の前をなぞる(モデルの中に隠れないように少し手前に出す)。
*/
function spawnWeaponSweepFX(element, targetModels, perTargetMs = 220, style = "slash", dir = {
	x: 0,
	z: 1
}) {
	if (!targetModels || targetModels.length === 0) return;
	const color = ELEMENT_EFFECT_COLORS[element] || 9060320;
	const points = targetModels.filter((m) => m).map((m) => ({
		x: m.position.x,
		y: (dir.z || 0) > 0 ? .65 : .75,
		z: m.position.z
	})).sort((a, b) => a.x - b.x);
	if (points.length === 0) return;
	const n = points.length;
	const sweepMs = Math.max(300, (n - 1) * perTargetMs);
	const tailMs = 200;
	const duration = sweepMs + tailMs;
	// 斬撃・衝撃波の見た目: 芯の白い光 + 属性色の外側。style で形を変える。
	const group = markBattleTransient(new THREE.Group());
	battleScene.add(group);
	const isThrust = style === "thrust";
	const isSmash = style === "smash";
	// 帯の大きさ: slash=斜めの刃、thrust=細い矢、smash=太い波
	const bandW = isSmash ? .55 : isThrust ? .9 : .85;
	const bandH = isSmash ? 1.1 : isThrust ? .1 : .5;
	const tilt = isSmash ? 0 : isThrust ? 0 : -.55;
	const coreMat = new THREE.MeshBasicMaterial({
		color: 0xffffff,
		transparent: true,
		opacity: .95
	});
	const core = new THREE.Mesh(new THREE.BoxGeometry(bandW, bandH, .06), coreMat);
	core.rotation.z = tilt;
	group.add(core);
	const outerMat = new THREE.MeshBasicMaterial({
		color,
		transparent: true,
		opacity: .5,
		side: THREE.DoubleSide
	});
	const outer = new THREE.Mesh(new THREE.BoxGeometry(bandW * 1.6, bandH * 1.6, .05), outerMat);
	outer.rotation.z = tilt;
	group.add(outer);
	const start = battleNow();
	const battleAtWeaponSweep = window.battleState;
	if (typeof window.triggerCameraShake === "function") window.triggerCameraShake(.1);
	(function animate() {
		const elapsed = battleNow() - start;
		const t = Math.min(1, elapsed / duration);
		// 先端の位置: 1人目→最後の1人へ、1人ずつ perTargetMs 間隔で進む
		const prog = Math.min(1, elapsed / Math.max(1, sweepMs));
		let px, py, pz;
		const first = points[0];
		if (!first) return;
		if (n <= 1) {
			px = first.x;
			py = first.y;
			pz = first.z;
		} else {
			const seg = Math.min(n - 2, Math.floor(prog * (n - 1)));
			const segT = Math.min(1, prog * (n - 1) - seg);
			const a = points[seg] ?? first;
			const b = points[seg + 1] ?? a;
			px = a.x + (b.x - a.x) * segT;
			py = a.y + (b.y - a.y) * segT;
			pz = a.z + (b.z - a.z) * segT;
		}
		// 列の少し手前をなぞる(モデルの中に隠れないようにする)
		group.position.set(px, py, pz + .3);
		// 進むにつれて少し揺らす(斬撃の勢い)
		group.rotation.z = Math.sin(elapsed * .02) * .05;
		if (elapsed > sweepMs) {
			// 最後の1人に当たってから少し残して、すっと消える
			const fade = 1 - (elapsed - sweepMs) / tailMs;
			coreMat.opacity = Math.max(0, .95 * fade);
			outerMat.opacity = Math.max(0, .5 * fade);
		}
		// loop55: 戦闘終了で仮想時計が止まると rAF が残り続けていた
		if (t >= 1 || battleAtWeaponSweep && window.battleState !== battleAtWeaponSweep) {
			try {
				battleScene.remove(group);
				disposeModel(group);
			} catch (e) {}
			return;
		}
		requestAnimationFrame(animate);
	})();
}
window.spawnWeaponSweepFX = spawnWeaponSweepFX;
// 2026-12-02 追加: お弁当箱の捕獲演出。ボールではなく、食べ物のゲームらしく
// お弁当箱で捕まえる。流れは「投げる → フタが開く → 敵が入る → フタが閉まる →
// 3回ゆれる(音付き) → 成功(はねる+属性色のきらめき) / 失敗(フタが開いて敵が飛び出す)」。
// 敵モデルの縮小は userData.baseScale を直接いじる(待機モーションが毎フレーム
// baseScale を読むため。animateBossPhase2Scale と同じ考え方)。位置の y は
// 待機モーションが毎フレーム上書きするので、x/z だけを箱へ寄せる。
// 成功時は敵を visible=false にして箱の中にいることにし、失敗時は元の大きさ・
// 位置へ easeOutBack で戻す。戦闘が途中で終わったら箱を片付けて敵を元に戻す。
function buildBentoBoxMesh() {
	const g = new THREE.Group();
	// 本体 (漆塗りの弁当箱)
	const base = new THREE.Mesh(new THREE.BoxGeometry(.55, .26, .4), new THREE.MeshStandardMaterial({
		color: 3811874,
		roughness: .5
	}));
	base.position.y = .13;
	g.add(base);
	// 内側 (ごはんの白。フタが開いたときに見える)
	const inner = new THREE.Mesh(new THREE.BoxGeometry(.47, .05, .32), new THREE.MeshStandardMaterial({
		color: 0xfff6e0,
		roughness: .8
	}));
	inner.position.y = .26;
	g.add(inner);
	// フタ (朱色。後ろ側を蝶番にして開く)
	const lidGroup = new THREE.Group();
	lidGroup.position.set(0, .27, -.2);
	const lid = new THREE.Mesh(new THREE.BoxGeometry(.58, .09, .43), new THREE.MeshStandardMaterial({
		color: 0xc0392b,
		roughness: .45
	}));
	lid.position.set(0, .045, .215);
	lidGroup.add(lid);
	const knob = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 8), new THREE.MeshStandardMaterial({
		color: 0xd4a838,
		roughness: .3,
		metalness: .4
	}));
	knob.position.set(0, .1, .215);
	lidGroup.add(knob);
	g.add(lidGroup);
	g.userData.lidGroup = lidGroup;
	return markBattleTransient(g);
}
/** 放物線の位置。t=0で from、t=1で to、途中で peak だけ高く上がる。 */
function bentoArcPosition(from, to, t, peak) {
	return {
		x: from.x + (to.x - from.x) * t,
		y: from.y + (to.y - from.y) * t + Math.sin(t * Math.PI) * peak,
		z: from.z + (to.z - from.z) * t
	};
}
function playBentoCaptureCinematic(enemy, caught) {
	return new Promise((resolve) => {
		const bScene = window.battleScene;
		const model = typeof window.enemyMeshFor === "function" ? window.enemyMeshFor(enemy) : enemy.mesh || null;
		if (!bScene || !model) {
			resolve();
			return;
		}
		const origScale = typeof model.userData.baseScale === "number" ? model.userData.baseScale : 1;
		const origX = model.position.x;
		const origY = model.position.y;
		const origZ = model.position.z;
		const box = buildBentoBoxMesh();
		const lidGroup = box.userData.lidGroup;
		// 投げる起点: 生きている先頭の味方。いなければ味方側の定位置。
		const allyModels = window.allyModels || [];
		const aliveAlly = allyModels.find((m) => m && m.userData && m.userData.fighter && m.userData.fighter.hp > 0) || allyModels[0] || null;
		const from = aliveAlly ? {
			x: aliveAlly.position.x,
			y: .7,
			z: aliveAlly.position.z
		} : {
			x: 0,
			y: .7,
			z: 2.2
		};
		const to = {
			x: model.position.x,
			y: 0,
			z: model.position.z + .35
		};
		box.position.set(from.x, from.y, from.z);
		bScene.add(box);
		if (typeof window.SFX !== "undefined" && typeof window.SFX.captureThrow === "function") window.SFX.captureThrow();
		const THROW_MS = 420, LID_OPEN_MS = 200, HOP_IN_MS = 280, LID_CLOSE_MS = 180;
		const SHAKE_MS = 240, SHAKE_GAP = 60, SHAKE_COUNT = 3;
		const LID_OPEN_END = THROW_MS + LID_OPEN_MS;
		const HOP_IN_END = LID_OPEN_END + HOP_IN_MS;
		const LID_CLOSE_END = HOP_IN_END + LID_CLOSE_MS;
		const SHAKE_START = LID_CLOSE_END;
		const SHAKE_END = SHAKE_START + SHAKE_COUNT * SHAKE_MS + (SHAKE_COUNT - 1) * SHAKE_GAP;
		const SUCCESS_MS = 260;
		const FAIL_POP_MS = 140, FAIL_OUT_MS = 300, FAIL_BOX_MS = 200;
		const SUCCESS_TOTAL = SHAKE_END + SUCCESS_MS;
		const FAIL_TOTAL = SHAKE_END + FAIL_POP_MS + FAIL_BOX_MS;
		const easeOut = (u) => 1 - Math.pow(1 - u, 3);
		const easeOutBack = (u) => {
			const c1 = 1.70158, c3 = c1 + 1;
			return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
		};
		// 2026/12/08 修正(夜間監査): window.ELEMENT_COLORS は未割当で常時黄色になっていたため、
		// 実体の const ELEMENT_COLORS を typeof ガードで読む形に寄せる
		const elementColorHex = typeof ELEMENT_COLORS !== "undefined" && enemy.type && enemy.type.element ? ELEMENT_COLORS[enemy.type.element] : undefined;
		const elementHex = elementColorHex ? parseInt(String(elementColorHex).replace("#", ""), 16) : 0xffe066;
		const start = battleNow();
		let hidden = false;
		let burstDone = false;
		let popDone = false;
		const ticked = [
			false,
			false,
			false
		];
		let done = false;
		const cleanup = (restore) => {
			if (done) return;
			done = true;
			overlayHandle.complete();
			if (restore) {
				try {
					model.visible = true;
					model.userData.baseScale = origScale;
					model.scale.set(origScale, origScale, origScale);
					model.position.x = origX;
					model.position.y = origY;
					model.position.z = origZ;
				} catch (e) {}
			}
			try {
				bScene.remove(box);
				if (typeof disposeModel === "function") disposeModel(box);
			} catch (e) {}
			resolve();
		};
		// 待機上書きで箱へ入る動きが消えていたため overlay として数える。
		// キャンセル時(戦闘終了・再配置・ひんし)はモデルを戻して箱を片付け、
		// Promise も必ず解決する(捕獲処理が待ち続けない)。
		const overlayHandle = startOverlayMotion(model, () => cleanup(true));
		(function animate() {
			if (!window.battleState) {
				cleanup(true);
				return;
			}
			const elapsed = battleNow() - start;
			if (elapsed < THROW_MS) {
				// 投げる: 放物線で飛び、少し回転しながら敵の前へ
				const u = elapsed / THROW_MS;
				const p = bentoArcPosition(from, to, u, 1.25);
				box.position.set(p.x, p.y, p.z);
				box.rotation.y = u * 2.2;
				box.rotation.z = .15 * (1 - u);
			} else {
				box.position.set(to.x, 0, to.z);
				box.rotation.y = 0;
				box.rotation.z = 0;
				if (elapsed < LID_OPEN_END) {
					// フタが開く
					lidGroup.rotation.x = -1.9 * easeOut((elapsed - THROW_MS) / LID_OPEN_MS);
				} else if (elapsed < HOP_IN_END) {
					// 敵が小さくなって箱へ入る
					lidGroup.rotation.x = -1.9;
					const u = (elapsed - LID_OPEN_END) / HOP_IN_MS;
					const e = easeOut(u);
					const s = origScale * (1 - .75 * e);
					model.userData.baseScale = s;
					model.scale.set(s, s, s);
					model.position.x = origX + (to.x - origX) * e;
					// 2026/12/24 修正(リリース前チェック6周目): 浮遊待機の高さのまま
					// 箱へ入っていた。箱の高さ(y=0)へ寄せ、失敗時は元の高さへ戻す。
					model.position.y = origY * (1 - e);
					model.position.z = origZ + (to.z - origZ) * e;
				} else {
					if (!hidden) {
						hidden = true;
						model.visible = false;
					}
					if (elapsed < LID_CLOSE_END) {
						// フタが閉まる
						lidGroup.rotation.x = -1.9 * (1 - easeOut((elapsed - HOP_IN_END) / LID_CLOSE_MS));
					} else {
						lidGroup.rotation.x = 0;
						if (elapsed < SHAKE_END) {
							// 3回ゆれる (音付き)
							for (let k = 0; k < SHAKE_COUNT; k++) {
								const ks = SHAKE_START + k * (SHAKE_MS + SHAKE_GAP);
								if (elapsed >= ks && elapsed < ks + SHAKE_MS) {
									const u = (elapsed - ks) / SHAKE_MS;
									box.rotation.z = Math.sin(u * Math.PI) * .13 * (k % 2 === 0 ? 1 : -1);
									if (!ticked[k]) {
										ticked[k] = true;
										if (typeof window.SFX !== "undefined" && typeof window.SFX.captureTick === "function") window.SFX.captureTick();
									}
									break;
								}
							}
						} else if (caught) {
							// 成功: 箱がはねて、属性色のきらめき
							if (!burstDone) {
								burstDone = true;
								if (typeof spawnHealEffect === "function") spawnHealEffect(box, { color: elementHex });
								if (typeof window.SFX !== "undefined" && typeof window.SFX.captureSuccess === "function") window.SFX.captureSuccess();
							}
							const u = Math.min(1, (elapsed - SHAKE_END) / SUCCESS_MS);
							box.position.y = Math.sin(u * Math.PI) * .3;
						} else {
							// 失敗: フタが開いて敵が飛び出す
							if (!popDone) {
								popDone = true;
								model.visible = true;
								if (typeof window.SFX !== "undefined" && typeof window.SFX.captureFail === "function") window.SFX.captureFail();
							}
							const up = Math.min(1, (elapsed - SHAKE_END) / FAIL_POP_MS);
							lidGroup.rotation.x = -1.9 * easeOut(up);
							const uo = Math.min(1, (elapsed - SHAKE_END) / FAIL_OUT_MS);
							const s = origScale * (.25 + .75 * easeOutBack(uo));
							model.userData.baseScale = s;
							model.scale.set(s, s, s);
							model.position.x = to.x + (origX - to.x) * uo;
							model.position.y = origY * uo;
							model.position.z = to.z + (origZ - to.z) * uo;
							const ub = (elapsed - (SHAKE_END + FAIL_POP_MS)) / FAIL_BOX_MS;
							if (ub > 0) {
								const bs = Math.max(.01, 1 - easeOut(Math.min(1, ub)));
								box.scale.set(bs, bs, bs);
							}
						}
					}
				}
			}
			const total = caught ? SUCCESS_TOTAL : FAIL_TOTAL;
			if (elapsed >= total) {
				cleanup(false);
				return;
			}
			overlayHandle.schedule(animate);
		})();
	});
}
window.playBentoCaptureCinematic = playBentoCaptureCinematic;
// 2026/09/16 追加: 攻撃モーション終了時に共通で差し込む「着地の弾み(バネの収束)」。
// strengthは技の勢いに応じて呼び出し側で加減する(通常攻撃は控えめ、bodyslam等の
// 大技は強め、など)。updateAttackMotions側のsettleAnim分岐が実際の見た目を担当する。
function triggerSettleBounce(mesh, strength = 1) {
	if (!mesh) return;
	// 2026/12/16 モーション点検loop10: 攻撃中に受けた被弾は、攻撃→着地バウンドの
	// 優先順位に埋もれて期限切れになっていた。被弾が残っている間は着地バウンドを
	// 生成せず、攻撃中に来た被弾は開始時刻を今へ繰り延べて攻撃後に見せる。
	const pendingHit = mesh.userData.hitAnim;
	// loop15: 既に描画済みの被弾は古い残留として消し、着地バウンドを出す。
	// 未描画(攻撃・連携中に受けた)ものだけ繰り延べて見せる。
	if (pendingHit && pendingHit.displayed) delete mesh.userData.hitAnim;
	else if (pendingHit) {
		// ここは攻撃・連携の終了時だけ呼ばれる。残っている被弾は攻撃中に表示
		// できなかったものなので、開始時刻を今へ繰り延べて攻撃後に見せ、
		// 着地バウンドは生成しない(被弾の方が情報として大事)。
		pendingHit.start = battleNow();
		return;
	}
	mesh.userData.settleAnim = {
		start: battleNow(),
		duration: 320,
		strength
	};
}
window.triggerSettleBounce = triggerSettleBounce;
/* ---------------------------------------------------------
演出: 着弾の土ぼこり (2026/10/16 追加)
攻撃が当たった足元から、ふわっと舞い上がって広がり、消えていく小さなほこり。
「キャラが地面に立っていて、そこに衝撃が伝わった」という接地感を出す(フラッシュやゆれは画面全体の演出で、
地面への衝撃は今まで表現が無かった)。色はステージの地面の色を明るくしたもの(白っぽい光の粒にならないよう、
不透明度は最大0.6に抑える)。battleNow()の仮想時計に乗せているので、ヒットストップ中はほこりも一緒に止まる。
--------------------------------------------------------- */
let battleDustTexture = null;
function getBattleDustTexture() {
	if (battleDustTexture) return battleDustTexture;
	const canvas = document.createElement("canvas");
	canvas.width = 64;
	canvas.height = 64;
	const ctx = canvas.getContext("2d");
	if (!ctx || typeof ctx.createRadialGradient !== "function") return null;
	const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
	grad.addColorStop(0, "rgba(255,255,255,0.9)");
	grad.addColorStop(.5, "rgba(255,255,255,0.4)");
	grad.addColorStop(1, "rgba(255,255,255,0)");
	ctx.fillStyle = grad;
	ctx.fillRect(0, 0, 64, 64);
	battleDustTexture = new THREE.CanvasTexture(canvas);
	return battleDustTexture;
}
/**
* ほこりの色: 必ず地面と見分けがつくように、地面の明るさで向きを変える。
* 地面が明るいステージ(ステージ1のピンクなど)は、地面の色を少し暗く土っぽくした色。
* 地面が暗いステージは、地面の色に白を半分まぜた明るい色。(「地面の色を明るくしただけ」だと、明るい地面では背景に溶けて見えなかった)
*/
function getBattleDustColor() {
	const stageNo = typeof currentStageNo === "number" && currentStageNo >= 1 ? currentStageNo : 1;
	const theme = typeof window.getStageSkyTheme === "function" ? window.getStageSkyTheme(stageNo) : null;
	const ground = new THREE.Color(theme ? theme.groundInner : "#d8d0c8");
	const luminance = .2126 * ground.r + .7152 * ground.g + .0722 * ground.b;
	if (luminance > .5) return ground.clone().multiplyScalar(.55).lerp(new THREE.Color(0xa88a78), .35);
	return ground.clone().lerp(new THREE.Color(0xffffff), .5);
}
function spawnImpactDust(mesh, strength = 1) {
	const bScene = window.battleScene;
	const tex = getBattleDustTexture();
	if (!bScene || !mesh || !tex) return;
	const density = typeof window.getEffectDensity === "function" ? window.getEffectDensity() : 1;
	const count = Math.max(3, Math.round((5 + 4 * strength) * density));
	// 足元の外周から出す: 体の中心から出すと、不透明な体の中に隠れて見えない(2026/10/16に撮影で発見)。
	// モデルの大きさ(足元の広がり)を測って、その外周に沿って並べる。
	const box = new THREE.Box3().setFromObject(mesh);
	const footprint = Math.max(.35, Math.min(2.6, Math.max(box.max.x - box.min.x, box.max.z - box.min.z) * .5));
	const tint = getBattleDustColor();
	const group = markBattleTransient(new THREE.Group(), true);
	for (let i = 0; i < count; i++) {
		const material = new THREE.SpriteMaterial({
			map: tex,
			color: tint,
			transparent: true,
			opacity: 0,
			depthWrite: false
		});
		const puff = new THREE.Sprite(material);
		// 戦闘の地面は transparent なので、半透明どうしは「カメラから遠い順」に描かれる。ほこりは地面の中心より奥にあると
		// 地面に上書きされて見えなくなる(2026/10/16に撮影で発見)。描画順を明示して、必ず地面の後に描く。
		puff.renderOrder = 12;
		const angle = i / count * Math.PI * 2 + Math.random() * .6;
		puff.userData.x0 = Math.cos(angle) * footprint * .9;
		puff.userData.z0 = Math.sin(angle) * footprint * .75;
		puff.position.set(puff.userData.x0, .06, puff.userData.z0);
		puff.userData.vx = Math.cos(angle) * (.5 + Math.random() * .7) * strength;
		puff.userData.vz = Math.sin(angle) * (.5 + Math.random() * .7) * strength * .7 + .35;
		puff.userData.vy = .35 + Math.random() * .45;
		puff.userData.size0 = .16 + Math.random() * .1;
		puff.userData.size1 = (.65 + Math.random() * .45) * (.8 + .3 * strength);
		puff.scale.setScalar(puff.userData.size0);
		group.add(puff);
	}
	group.position.set(mesh.position.x, 0, mesh.position.z);
	bScene.add(group);
	const start = battleNow();
	const duration = 520;
	(function animateDust() {
		const t = (battleNow() - start) / duration;
		if (t >= 1 || !group.parent) {
			try {
				bScene.remove(group);
				group.children.forEach((p) => p.material.dispose());
			} catch (e) {}
			return;
		}
		const ease = 1 - (1 - t) * (1 - t);
		const sec = duration / 1e3;
		group.children.forEach((p) => {
			const u = p.userData;
			// フレームレートに左右されないよう、開始位置+速度×(減速しながら進む距離)の式で毎回求める
			p.position.x = u.x0 + u.vx * sec * ease * .6;
			p.position.z = u.z0 + u.vz * sec * ease * .6;
			p.position.y = .06 + u.vy * sec * ease * .6;
			p.scale.setScalar(u.size0 + (u.size1 - u.size0) * ease);
			p.material.opacity = .6 * Math.pow(1 - t, 1.5) * Math.min(1, t * 8);
		});
		requestAnimationFrame(animateDust);
	})();
}
/**
* 2026/12/09 追加(迫力): 着弾の瞬間に、相手の周りへ広がる輪と放射状の光条を出す。
* 色は攻撃したキャラの色(プロファイル)を混ぜるので、誰の攻撃かでも見分けがつく。
* 会心・大ダメージでは大きく強く出る。片付けは battleTransient と同じ作法。
*/
function spawnImpactBurstFX(targetMesh, opts = {}) {
	const bScene = window.battleScene;
	if (!bScene || !targetMesh) return;
	const density = typeof window.getEffectDensity === "function" ? window.getEffectDensity() : 1;
	if (density <= 0) return;
	const profile = effectProfileFromOpts({
		fxProfile: opts.fxProfile || null,
		sourceMesh: opts.sourceMesh || null
	});
	const elementColor = new THREE.Color(ELEMENT_EFFECT_COLORS[opts.element || "light"] || 0xffe066);
	const color = profile ? new THREE.Color(profile.fxColor).lerp(elementColor, .4) : elementColor;
	const power = opts.critical ? 1.6 : opts.big ? 1.3 : 1;
	const centerY = targetMesh.userData && typeof targetMesh.userData.modelTopY === "number" ? targetMesh.userData.modelTopY * .55 : .7;
	const group = markBattleTransient(new THREE.Group(), true);
	group.position.set(targetMesh.position.x, centerY, targetMesh.position.z);
	// 広がる輪
	const ringMat = new THREE.MeshBasicMaterial({
		color,
		transparent: true,
		opacity: .9,
		depthWrite: false
	});
	const ring = new THREE.Mesh(new THREE.TorusGeometry(.42, .045, 8, 28), ringMat);
	ring.rotation.x = Math.PI / 2.4;
	ring.renderOrder = 14;
	group.add(ring);
	// 放射状の光条(キャラの粒の形を使う)
	const streakCount = Math.max(5, Math.round((opts.critical ? 14 : 9) * density));
	const streakGeo = profile ? getCharacterParticleGeometry(profile.fxShape, opts.element || "light") : getElementParticleGeometry(opts.element || "light");
	const streaks = [];
	for (let i = 0; i < streakCount; i++) {
		const mat = new THREE.MeshBasicMaterial({
			color,
			transparent: true,
			opacity: .95,
			depthWrite: false
		});
		const s = new THREE.Mesh(streakGeo, mat);
		const ang = i / streakCount * Math.PI * 2 + Math.random() * .35;
		const tilt = (Math.random() - .5) * .9;
		s.userData.ang = ang;
		s.userData.tilt = tilt;
		s.userData.speed = (1.6 + Math.random() * 1.1) * power;
		s.scale.set(.5, 1.6, .5);
		s.rotation.z = -ang + Math.PI / 2;
		s.renderOrder = 14;
		streaks.push(s);
		group.add(s);
	}
	bScene.add(group);
	const start = battleNow();
	const duration = opts.critical ? 460 : 360;
	(function animateBurst() {
		const t = (battleNow() - start) / duration;
		if (t >= 1 || !group.parent) {
			try {
				bScene.remove(group);
				ringMat.dispose();
				ring.geometry.dispose();
				streaks.forEach((s) => s.material.dispose());
			} catch (e) {}
			return;
		}
		const ease = 1 - Math.pow(1 - t, 2.2);
		const ringScale = (.5 + ease * 2.4) * power;
		ring.scale.set(ringScale, ringScale, ringScale);
		ringMat.opacity = .9 * (1 - t);
		streaks.forEach((s) => {
			const u = s.userData;
			const dist = ease * u.speed;
			s.position.set(Math.cos(u.ang) * dist, Math.sin(u.tilt) * dist * .6, Math.sin(u.ang) * dist * .7);
			s.scale.set(.5 * (1 - t * .5), 1.6 * (1 - t * .6), .5 * (1 - t * .5));
			s.material.opacity = .95 * (1 - t);
		});
		requestAnimationFrame(animateBurst);
	})();
}
window.spawnImpactBurstFX = spawnImpactBurstFX;
// 2026/12/03 追加: おにぎりロード(巨大ボス)のダメージ反応の判定値。
// 最大HPの5%(=6000なら300)以上のダメージでのけぞり、それ未満では びくともしない。
const ONIGIRI_LORD_FLINCH_RATIO = .05;
const ONIGIRI_LORD_STOIC_FLINCH = .12;
const ONIGIRI_LORD_RECOIL_FLINCH = 1.25;
function triggerHitReaction(mesh, opts) {
	if (!mesh) return;
	// 2026/12/03 追加: おにぎりロード(巨大ボス)だけ、ダメージの大きさで ひるみ方を変える。
	// ダメージ量が渡されている経路では「最大HPの何%か」で判定し、渡されていない経路
	// (通常攻撃など)では big/会心の印で代わりに判定する。他の敵・味方は今まで通り。
	const isGiantBossMesh = !!(mesh.userData && mesh.userData.isGiantBoss);
	const giantMaxHp = isGiantBossMesh ? mesh.userData.maxHp || 0 : 0;
	let giantFlinch = 1;
	let giantStoic = false;
	if (isGiantBossMesh) {
		let heavyHit = !!(opts && (opts.big || opts.critical));
		if (opts && typeof opts.damage === "number" && giantMaxHp > 0) {
			heavyHit = opts.damage / giantMaxHp >= ONIGIRI_LORD_FLINCH_RATIO;
		}
		giantFlinch = heavyHit ? ONIGIRI_LORD_RECOIL_FLINCH : ONIGIRI_LORD_STOIC_FLINCH;
		giantStoic = !heavyHit;
	}
	if (typeof window.setCharacterEmotion === "function") window.setCharacterEmotion(mesh, "hurt", giantStoic ? 240 : opts?.big || opts?.critical ? 680 : 450);
	// settleAnim(自分の攻撃モーション後の着地バウンド)が残っている状態で被弾した場合、
	// 優先度の都合でhitAnimの表示が遅延しないよう先に消しておく。
	delete mesh.userData.settleAnim;
	const big = opts && opts.big;
	const crit = opts && opts.critical;
	// 2026/12/09 追加(迫力): 弱点をついた一撃は、大きな一撃と会心の間の手応えにする
	const weak = !!(opts && opts.weakness);
	const source = opts?.sourceMesh;
	const dx = source && source.position ? mesh.position.x - source.position.x : 0;
	const dz = source && source.position ? mesh.position.z - source.position.z : 0;
	const distance = Math.hypot(dx, dz);
	const directionX = distance > .001 ? dx / distance : 0;
	const directionZ = distance > .001 ? dz / distance : (mesh.userData.baseZ ?? mesh.position.z) < 0 ? -1 : 1;
	// 2026/12/09 追加: 被弾の反応の種類をキャラごとに決める
	const hitProfile = typeof characterMotionProfileForMesh === "function" ? characterMotionProfileForMesh(mesh) : mesh.userData.characterMotionProfile || {
		hitStyle: "recoil",
		hitAmp: 1,
		spinDir: 1
	};
	mesh.userData.hitAnim = {
		displayed: false,
		start: battleNow(),
		duration: crit ? 460 : weak ? 440 : 400,
		startPartPose: capturePartPoseStart(mesh),
		/* loop9: 被弾パーツ開始角 */ big,
		critical: crit,
		weak,
		directionX,
		directionZ,
		flinchScale: giantFlinch,
		hitStyle: hitProfile.hitStyle,
		hitAmp: hitProfile.hitAmp,
		spinDir: hitProfile.spinDir
	};
	try {
		triggerHitEmissiveFlash(mesh, !!(big || crit));
	} catch (e) {}
	// 2026/09/11 追加: ヒットストップ(着弾の瞬間だけ全体を一瞬だけ止める演出技法)。
	// アクションゲームで「重み」を出す定番テクで、ボス撃破演出用に用意されていた
	// スローモーション基盤(setBattleSlowMotion)をそのまま流用できたため追加した。
	// battleNow()を使う演出(atkAnim/hitAnim等)は全部この仮想時計に乗っているので、
	// ここで一言呼ぶだけで攻撃モーション全体が一瞬止まる/粘るような効果になる。
	// 2026/12/03 追加: びくともしない小さい一撃では、全体を止めるほどの手応えは出さない。
	// 2026/12/09 変更(迫力): 会心と、相手の体力を大きく削る一撃ほど長く止める。
	let hitStopMs = crit ? 150 : weak ? 110 : big ? 90 : 55;
	const targetMaxHp = mesh.userData && typeof mesh.userData.maxHp === "number" && mesh.userData.maxHp > 0 ? mesh.userData.maxHp : mesh.userData && mesh.userData.fighter && typeof mesh.userData.fighter.maxHp === "number" ? mesh.userData.fighter.maxHp : 0;
	if (opts && typeof opts.damage === "number" && targetMaxHp > 0 && opts.damage / targetMaxHp >= .25) hitStopMs = Math.max(hitStopMs, 115);
	if (!giantStoic && typeof setBattleSlowMotion === "function") triggerHitStop(hitStopMs);
	// カメラの揺れは従来の強さのまま(弱点でも強めない。方向修正2026/12/09)
	triggerCameraShake(giantStoic ? .05 : crit ? .36 : big ? .28 : .16);
	// 2026/12/09 追加(迫力): 着弾の輪と光条(カメラは今の構図のまま。寄り・ズームは足さない)
	try {
		spawnImpactBurstFX(mesh, {
			element: opts?.element || null,
			big: !!(big || weak),
			critical: !!crit,
			sourceMesh: source || null
		});
	} catch (e) {}
	if (typeof window.HAPTICS !== "undefined") (big || crit ? window.HAPTICS.bigHit : window.HAPTICS.hit)();
	const flashColor = opts && opts.element ? {
		fire: "#ff6b30",
		water: "#30a8ff",
		nature: "#50d050",
		dark: "#a050ff",
		light: "#ffe050"
	}[opts.element] || "#ffffff" : big || crit ? "#ffe36b" : "#ffffff";
	triggerBattleFlash(flashColor, giantStoic ? .18 : crit ? .8 : weak ? .75 : big ? .7 : .45);
	spawnImpactDust(mesh, big ? 1.5 : 1);
	// 2026/12/08 変更(音): 声素材は菌王とトレーナーにだけ付ける(ユーザーの指定)。菌王がHP半分を切ったら「こいつは厄介そうじゃな」
	try {
		const f = mesh && mesh.userData ? mesh.userData.fighter : null;
		if (f && f.enemyTypeIdx === 54 && f.hp > 0 && f.maxHp > 0 && f.hp <= f.maxHp / 2 && !f.kinKingHalfVoiceDone) {
			f.kinKingHalfVoiceDone = true;
			if (typeof SFX !== "undefined" && typeof SFX.voice === "function") SFX.voice("vTroublesome");
			if (typeof window.log === "function") window.log("<span style=\"color:var(--dark);\">のこりび菌王「こいつは 厄介そうじゃな……！」</span>");
		}
		// 2026/12/08 変更(音): 菌王がHP4分の1を切ったら一度だけ「まだまだ！」
		if (f && f.enemyTypeIdx === 54 && f.hp > 0 && f.maxHp > 0 && f.hp <= f.maxHp / 4 && !f.kinKingNotYetVoiceDone) {
			f.kinKingNotYetVoiceDone = true;
			if (typeof SFX !== "undefined" && typeof SFX.voice === "function") SFX.voice("vNotYet");
			if (typeof window.log === "function") window.log("<span style=\"color:var(--dark);\">のこりび菌王「まだまだ……おわらんよ……！」</span>");
		}
	} catch (err) {}
	// 2026/12/09 修正(音の重なり): 会心時は呼び出し側の critHit() だけを鳴らし、
	// ここでは重ねない。全体攻撃の2体目以降(muteSe)も鳴らさず、打撃音は1回だけにする。
	if (typeof SFX !== "undefined" && !opts?.critical && !opts?.muteSe) {
		// 2026/12/08 追加(音の点検): 金属っぽい敵(缶づめ兵など)はロボットパンチ音
		const hitFighter = mesh && mesh.userData ? mesh.userData.fighter : null;
		const hitTypeName = hitFighter && typeof hitFighter.enemyTypeIdx === "number" && Array.isArray(window.ENEMY_TYPES) ? String((window.ENEMY_TYPES[hitFighter.enemyTypeIdx] || {}).name || "") : "";
		if (!big && /缶|ロボ|メタル|鉄/.test(hitTypeName) && typeof SFX.hitMetal === "function") SFX.hitMetal();
		else if (big && typeof SFX.hitBig === "function") SFX.hitBig();
		else if (!big) {
			if (typeof SFX.hitByDamage === "function") SFX.hitByDamage(opts?.damage ?? 0, opts?.critical ?? false);
			else if (typeof SFX.hit === "function") SFX.hit();
		}
	}
}
function triggerDefendMotion(mesh) {
	if (!mesh) return;
	const defendProfile = typeof characterMotionProfileForMesh === "function" ? characterMotionProfileForMesh(mesh) : mesh.userData.characterMotionProfile || {
		defendStyle: "crouch",
		spinDir: 1
	};
	mesh.userData.defendAnim = {
		start: battleNow(),
		duration: 700,
		defendStyle: defendProfile.defendStyle,
		spinDir: defendProfile.spinDir,
		startPartPose: capturePartPoseStart(mesh)
	};
}
/** 2026/09/03 追加: 敵が倒れた瞬間の消滅演出(縮小しながら少し浮き上がって消える)。
* ロジック上(battleState.enemies/enemyBattleModels)からは既に外れたモデルを受け取り、
* アニメが終わったらonCompleteでシーンから片付ける。defeatingModelsに積んでおくことで
* updateAttackMotions()のループに引き続き含める。 */
/** 2026/12/03 追加: おにぎりロード専用の撃破モーションの長さ(戦闘内時間)。
* 通常の消滅(480ms)と違い、巨体がゆっくり崩れ落ちる時間を取る。 */
const ONIGIRI_LORD_DEFEAT_MS = 2e3;
/** 2026/12/16 追加(ユーザー指定): ボスの撃破演出。
* 回って小さくなっていく消滅はボスには使わず、最後のセリフの間は
* その場でよろけながら立たせ(hold)、会話が終わってから倒れるモーション
* (よろける→前へ倒れる→姿が薄れて消える→黒い靄が出て終わる)へ移る。
* 会話の受け皿がないボス(衛兵・EX・ボスラッシュ等)は holdAutoMs だけ
* 立ってから自動で倒れる。数値・判定・報酬・解放条件は変えない。
* 大きさ(scale)と向き(rotation.y)は全区間で基準のまま(回転縮小にしない)。 */
const BOSS_DEFEAT_FALL_MOTION = {
	holdAutoMs: 700,
	fallMs: 1600,
	staggerMs: 300,
	impactMs: 900,
	fadeEndMs: 1250,
	mistEndMs: 1600
};
window.BOSS_DEFEAT_FALL_MOTION = BOSS_DEFEAT_FALL_MOTION;
/** 倒れる区間の姿勢(純関数)。elapsedMs は倒れ始めからの戦闘内時間。
* scale は常に1(基準倍率)、rotation.y は呼び出し側が基準のまま保つ。 */
function bossDefeatFallPoseAt(elapsedMs, reducedMotion) {
	const M = BOSS_DEFEAT_FALL_MOTION;
	const t = Math.max(0, elapsedMs);
	const amp = reducedMotion ? .35 : 1;
	const maxRotX = reducedMotion ? .55 : 1.32;
	const pose = {
		phase: "stagger",
		rotX: 0,
		rotZ: 0,
		y: 0,
		scale: 1,
		opacity: 1,
		mistOpacity: 0,
		mistScale: .7,
		mistRise: 0
	};
	if (t < M.staggerMs) {
		const u = t / M.staggerMs;
		pose.rotZ = Math.sin(u * Math.PI * 3) * .07 * (1 - u * .5) * amp;
		pose.rotX = .08 * u * amp;
		pose.y = -.03 * u;
		return pose;
	}
	if (t < M.impactMs) {
		pose.phase = "fall";
		const u = (t - M.staggerMs) / (M.impactMs - M.staggerMs);
		const ease = u * u;
		pose.rotX = .08 * amp + (maxRotX - .08 * amp) * ease;
		pose.rotZ = .16 * ease * amp;
		pose.y = -.03 - .12 * ease;
		return pose;
	}
	pose.rotX = maxRotX;
	pose.rotZ = .16 * amp;
	pose.y = -.15;
	if (t < M.fadeEndMs) {
		pose.phase = "lie";
		const u = (t - M.impactMs) / (M.fadeEndMs - M.impactMs);
		pose.opacity = 1 - u;
		return pose;
	}
	// 姿がなくなってから黒い靄が出る
	pose.phase = t < M.mistEndMs ? "mist" : "done";
	pose.opacity = 0;
	const u = Math.min(1, (t - M.fadeEndMs) / (M.mistEndMs - M.fadeEndMs));
	const mistMax = reducedMotion ? .3 : .55;
	pose.mistOpacity = u >= 1 ? 0 : Math.sin(u * Math.PI) * mistMax;
	pose.mistScale = .7 + (reducedMotion ? .3 : .9) * u;
	pose.mistRise = (reducedMotion ? .12 : .35) * u;
	return pose;
}
window.bossDefeatFallPoseAt = bossDefeatFallPoseAt;
/** 会話中の「よろけながら立つ」姿勢(純関数)。大きさ・向きは基準のまま。 */
function bossDefeatHoldPoseAt(elapsedMs, reducedMotion) {
	const amp = reducedMotion ? .35 : 1;
	const t = Math.max(0, elapsedMs);
	return {
		rotX: .06 * amp + Math.sin(t / 260) * .02 * amp,
		rotZ: Math.sin(t / 210) * .05 * amp,
		y: -.04 - Math.min(.03, t / 2e4),
		scale: 1,
		opacity: 1
	};
}
window.bossDefeatHoldPoseAt = bossDefeatHoldPoseAt;
/** 黒い靄(姿が消えたあとに出る)。戦闘transientとして片付け対象にする。 */
function spawnBossDefeatMist(mesh) {
	try {
		if (typeof THREE === "undefined" || !window.battleScene) return null;
		const group = markBattleTransient(new THREE.Group());
		const baseScale = mesh.userData && typeof mesh.userData.baseScale === "number" && mesh.userData.baseScale > 0 ? mesh.userData.baseScale : 1;
		const radius = Math.max(.8, Math.min(1.8, baseScale * 1.15));
		// 決定的な配置(乱数で見た目が毎回大きく変わらないようにする)
		for (let i = 0; i < 14; i++) {
			const ang = i / 14 * Math.PI * 2;
			const r = radius * (.25 + .65 * (i * 37 % 10) / 10);
			const size = .34 + .3 * (i * 53 % 10 / 10);
			const mat = new THREE.MeshBasicMaterial({
				color: 1511967,
				transparent: true,
				opacity: 0,
				depthWrite: false
			});
			const puff = new THREE.Mesh(new THREE.SphereGeometry(size, 10, 8), mat);
			puff.position.set(Math.cos(ang) * r, .22 + .3 * (i * 29 % 10 / 10), Math.sin(ang) * r * .7);
			puff.scale.y = .62;
			puff.userData.mistOpacityFactor = .65 + .35 * (i * 41 % 10 / 10);
			group.add(puff);
		}
		group.position.set(mesh.position.x, 0, mesh.position.z);
		group.visible = false;
		window.battleScene.add(group);
		return group;
	} catch (e) {
		return null;
	}
}
function disposeBossDefeatMist(da) {
	const group = da && da.mistGroup;
	if (!group) return;
	da.mistGroup = null;
	try {
		if (group.parent) group.parent.remove(group);
	} catch (e) {}
	try {
		if (typeof window.disposeModel === "function") window.disposeModel(group);
	} catch (e) {}
}
/** 最後のセリフを喋る間、ボスを立たせたままにする受け皿。
* 撃破直後に勝利会話側が呼ぶ。戻り値はボス名(再戦時の短いセリフ用)。 */
function claimBossDefeatDialogue() {
	const models = Array.isArray(window.defeatingModels) ? window.defeatingModels : [];
	for (let i = models.length - 1; i >= 0; i--) {
		const da = models[i] && models[i].userData && models[i].userData.defeatAnim;
		if (da && da.bossFall && da.phase === "hold" && !da.claimed) {
			da.claimed = true;
			return models[i].userData.bossName || "";
		}
	}
	return null;
}
/** 会話が終わったら倒れるモーションへ移す。黒い靄まで終わったら onDone。
* 受け皿が無い/既に倒れているときは即座に onDone を呼ぶ(流れを止めない)。 */
function releaseBossDefeatFall(onDone) {
	const models = Array.isArray(window.defeatingModels) ? window.defeatingModels : [];
	for (let i = models.length - 1; i >= 0; i--) {
		const da = models[i] && models[i].userData && models[i].userData.defeatAnim;
		if (da && da.bossFall && da.phase === "hold") {
			da.phase = "fall";
			da.start = battleNow();
			da.duration = BOSS_DEFEAT_FALL_MOTION.fallMs;
			if (typeof onDone === "function") {
				let called = false;
				da.fallDone = () => {
					if (!called) {
						called = true;
						onDone();
					}
				};
				// 戦闘終了などで更新が止まっても勝利の流れ(宝箱等)を止めない保険
				const held = window.portraitHeldTimeout;
				const schedule = typeof held === "function" ? held : setTimeout;
				schedule(() => {
					if (da.fallDone) da.fallDone();
				}, 5e3);
			}
			return;
		}
	}
	if (typeof onDone === "function") onDone();
}
window.claimBossDefeatDialogue = claimBossDefeatDialogue;
window.releaseBossDefeatFall = releaseBossDefeatFall;
function triggerEnemyDefeatEffect(mesh, onComplete) {
	if (!mesh) {
		onComplete();
		return;
	}
	// 支援反応などの overlay が残ると、撃破フェードのあとに定位置へ戻してしまう
	cancelOverlayMotionsForMesh(mesh);
	// loop9: 競合モーションを消し、パーツ・腕脚は遷移で基準へ戻す
	const defeatPartStart = capturePartPoseStart(mesh);
	clearCompetingAnimsForDown(mesh);
	const mats = [];
	mesh.traverse((o) => {
		if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => mats.push(m));
	});
	// alphaTest付き(描いた味方の絵等)はフェード途中でポップ消滅するため外す
	// 2026/12/16 修正(モーション点検): 元の不透明度を控える。控えないと
	// 半透明パーツ(頬・翼・オーラ等)がフェード開始で一度不透明に戻っていた
	// (ひんし側の faintMatState と同じ方式で、比例で落とす)。
	const matState = mats.map((m) => ({
		m,
		opacity: typeof m.opacity === "number" ? m.opacity : 1
	}));
	mats.forEach((m) => {
		m.transparent = true;
		if (typeof m.alphaTest === "number") m.alphaTest = 0;
	});
	// 2026/12/03 追加: おにぎりロード(巨大ボス)だけ、縮小+フェードではなく
	// 「ゆっくり傾いて崩れ、地面に沈みながら消える」専用の撃破モーションにする。
	const giantCollapse = !!(mesh.userData && mesh.userData.isGiantBoss);
	// 2026/12/16 追加(ユーザー指定): ボス(ステージ/衛兵/EX/巨大)は回って
	// 小さくなる消滅にせず、最後のセリフの間立たせてから倒れ、黒い靄で終わる。
	// 捕獲成功時は弁当に入って姿が消えている(visible=false)ので対象外。
	const bossFall = !!(mesh.userData && mesh.userData.isBoss && mesh.visible !== false);
	// loop9: battleStateRef は再配置(placeBattleModels)で撃破演出中モデルを
	// 残す判定に使う。別の戦闘の残りは残さない。
	mesh.userData.defeatAnim = bossFall ? {
		start: battleNow(),
		holdStart: battleNow(),
		duration: BOSS_DEFEAT_FALL_MOTION.fallMs,
		mats,
		matState,
		onComplete,
		giantCollapse,
		bossFall: true,
		phase: "hold",
		claimed: false,
		mistGroup: null,
		fallDone: null,
		impactDone: false,
		startX: mesh.position.x,
		startZ: mesh.position.z,
		startRotY: mesh.rotation.y || 0,
		partStart: defeatPartStart,
		battleStateRef: window.battleState || null
	} : {
		start: battleNow(),
		duration: giantCollapse ? ONIGIRI_LORD_DEFEAT_MS : 480,
		mats,
		matState,
		onComplete,
		giantCollapse,
		partStart: defeatPartStart,
		battleStateRef: window.battleState || null
	};
	if (Array.isArray(window.defeatingModels)) window.defeatingModels.push(mesh);
	// 2026/10/16 追加: とどめの一撃は、通常の着弾(55ms)より少し長く止めて「倒した」手応えを出す
	triggerHitStop(110);
	// 2026/12/09 追加(迫力): 止まったあと一瞬だけスローにして、弾ける瞬間を見せる
	// 2026/12/16 修正(モーション点検): 予約が無条件に発火し、ボス撃破などの
	// 長いスローを上書きしたり、戦闘が終わったあと(次の戦闘含む)へ漏れたり
	// していた。発火時に「同じ戦闘か」を確認し、より長いスローが動いて
	// いる間は上書きしない(triggerHitStop と同じ考え方)。
	try {
		const battleAtDefeat = window.battleState;
		// loop33: 縦持ちゲート裏で予約とスローが消費され、横復帰時に
		// 撃破の見せ場だけ終わっていた(保留タイマーで続きから出す)
		const defeatHeld = window.portraitHeldTimeout;
		const defeatSchedule = typeof defeatHeld === "function" ? defeatHeld : setTimeout;
		defeatSchedule(() => {
			try {
				if (window.battleState !== battleAtDefeat || !battleAtDefeat) return;
				if (typeof window.setBattleSlowMotionUnlessLonger === "function") {
					window.setBattleSlowMotionUnlessLonger(.35, 220);
				}
			} catch (e) {}
		}, 115);
	} catch (e) {}
	// 2026/12/09 追加(迫力): 倒れた瞬間に、そのキャラの色で弾ける演出を出す
	try {
		spawnImpactBurstFX(mesh, {
			big: true,
			sourceMesh: mesh
		});
		const defeatTypeIdx = mesh.userData.enemyTypeIdx;
		const defeatType = typeof defeatTypeIdx === "number" && Array.isArray(window.ENEMY_TYPES) ? window.ENEMY_TYPES[defeatTypeIdx] : null;
		const defeatElement = defeatType && typeof defeatType.element === "string" ? defeatType.element : "light";
		spawnElementEffect(mesh, defeatElement, {
			skill: true,
			sourceMesh: mesh
		});
	} catch (e) {}
	if (typeof SFX !== "undefined" && typeof SFX.enemyDefeat === "function") SFX.enemyDefeat();
}
/** 2026/09/03 追加: 味方がひんしになった瞬間の演出(その場に少し沈み、色が薄くなる)。
* 撃破と違って盤面には残り続ける(ふっかつの可能性があるため)ので、状態はmesh.userData.fainted
* に持たせ、ふっかつ時はtriggerReviveVisualで元に戻す。 */
function triggerFaintEffect(mesh) {
	if (!mesh || mesh.userData.fainted) return;
	// 2026/12/16 モーション点検loop12: 支援反応中にひんしになると、反応の
	// 終了処理が体を定位置へ戻して起き上がって見えた。先に overlay を止める
	// (キャンセル側は姿勢を戻さないので、倒れる動きは今の姿勢から始まる)。
	cancelOverlayMotionsForMesh(mesh);
	// loop9: 競合モーションを消し、パーツ・腕脚は500msで基準へ戻す
	const faintPartStart = capturePartPoseStart(mesh);
	clearCompetingAnimsForDown(mesh);
	mesh.userData.fainted = true;
	const mats = [];
	mesh.traverse((o) => {
		if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => mats.push(m));
	});
	// 元の不透明度も控える(頬・翼・オーラ等の半透明パーツが復活後に不透明化していた)
	// loop53: 復活の薄れ戻し途中で再び倒れたら、途中の濃さを「元の濃さ」と
	// 控えてしまい次の復活でも半透明のままになる。復活側の控えを優先する。
	const reviveFadeState = Array.isArray(mesh.userData.reviveFadeMatState) ? mesh.userData.reviveFadeMatState : [];
	mesh.userData.faintMatState = mats.map((m) => {
		const orig = reviveFadeState.find((st) => st.m === m);
		return orig ? {
			m,
			transparent: orig.transparent,
			alphaTest: orig.alphaTest,
			opacity: orig.opacity
		} : {
			m,
			transparent: !!m.transparent,
			alphaTest: m.alphaTest || 0,
			opacity: typeof m.opacity === "number" ? m.opacity : 1
		};
	});
	delete mesh.userData.reviveFadeMatState;
	mats.forEach((m) => {
		m.transparent = true;
		if (typeof m.alphaTest === "number") m.alphaTest = 0;
	});
	mesh.userData.faintMats = mats;
	// loop53: 復活の戻し途中で再び倒れたら今の濃さから薄める(一度濃く戻さない)
	const faintFirstState = (mesh.userData.faintMatState || [])[0];
	const faintStartFactor = faintFirstState && faintFirstState.opacity > 0 ? Math.max(.15, Math.min(1, (typeof faintFirstState.m.opacity === "number" ? faintFirstState.m.opacity : faintFirstState.opacity) / faintFirstState.opacity)) : 1;
	mesh.userData.faintAnim = {
		start: battleNow(),
		duration: 500,
		startY: mesh.position.y,
		startFactor: faintStartFactor,
		partStart: faintPartStart,
		startX: mesh.position.x,
		startZ: mesh.position.z,
		startScale: mesh.scale && typeof mesh.scale.x === "number" ? mesh.scale.x : null,
		startRotY: mesh.rotation.y || 0
	};
	// 3Dモデルの主人公は、素材の「倒れる動き」(後ろへ倒れて寝る)を流して、最後の姿勢のまま止める
	if (mesh.userData.isBlockyHero && typeof window.playBlockyHeroClip === "function") window.playBlockyHeroClip(mesh, "die", { hold: true });
	if (typeof SFX !== "undefined" && typeof SFX.allyFaint === "function") SFX.allyFaint();
}
// 2026/12/15 夜間点検: モデル再配置・全味方リセットでひんし姿勢が失われ、
// HP0の味方が直立して待機を再開していた。再配置直後に最終姿勢を即時再適用する。
// 2026/12/16 修正(モーション点検loop11): 新規ひんし(triggerFaintEffectでの
// die再生)と、ここでの最終姿勢の再適用を分ける。再適用では die を最初から
// 再生せず、既にひんし済みなら最終姿勢を維持し、再配置直後の新モデルは
// クリップ終端へシークして clamp する(applyBlockyHeroDieFinalPose)。
function applyFaintFinalPose(mesh) {
	if (!mesh) return;
	if (!mesh.userData.fainted) triggerFaintEffect(mesh);
	delete mesh.userData.faintAnim;
	// loop9: 最終姿勢ではパーツ・腕脚も基準へそろえる(振り切ったまま残さない)
	// 2026/12/29横展開修正: タケオGLBは down クリップが最終姿勢を持つため外側傾きを足さない
	const clipDownFinal = !!(mesh.userData.isBlockyHero || mesh.userData.isTakeoGlb);
	if (!clipDownFinal) {
		if (typeof resetMotionParts === "function") resetMotionParts(mesh);
		applyPartPoseReturn(mesh, capturePartPoseStart(mesh), 1);
	}
	if (!clipDownFinal) {
		const faintProfile = mesh.userData.characterMotionProfile || null;
		const faintSpin = faintProfile && faintProfile.spinDir === -1 ? -1 : 1;
		mesh.position.y = -.16 * (faintProfile && typeof faintProfile.hitAmp === "number" ? faintProfile.hitAmp : 1);
		mesh.rotation.x = .3;
		mesh.rotation.z = .22 * faintSpin;
		if (faintProfile && (faintProfile.flavor === "spinTwirl" || faintProfile.flavor === "corkscrew")) {
			mesh.rotation.y = (mesh.userData.baseRotationY ?? Math.PI) + Math.PI * faintSpin;
		}
	} else if (typeof window.applyBlockyHeroDieFinalPose === "function") {
		window.applyBlockyHeroDieFinalPose(mesh);
	}
	// 踏み込み位置・大きさ・向きも最終姿勢では基準へ即時吸収する
	// (回転系フレーバーの最終向きは上の例外どおり base+π を維持)
	if (typeof mesh.userData.baseX === "number") mesh.position.x = mesh.userData.baseX;
	if (typeof mesh.userData.baseZ === "number") mesh.position.z = mesh.userData.baseZ;
	if (typeof mesh.userData.baseScale === "number" && mesh.userData.baseScale > 0 && mesh.scale && typeof mesh.scale.setScalar === "function") {
		mesh.scale.setScalar(mesh.userData.baseScale * (typeof residentScaleFactor === "function" ? residentScaleFactor(mesh) : 1));
	}
	{
		const finalProfile = mesh.userData.characterMotionProfile || null;
		const finalSpin = finalProfile && finalProfile.spinDir === -1 ? -1 : 1;
		mesh.rotation.y = !mesh.userData.isBlockyHero && finalProfile && (finalProfile.flavor === "spinTwirl" || finalProfile.flavor === "corkscrew") ? (mesh.userData.baseRotationY ?? Math.PI) + Math.PI * finalSpin : mesh.userData.baseRotationY ?? Math.PI;
	}
	// 最終姿勢専用入口が無い環境では die を再生し直さない(再適用で倒れ直す方が不具合)
	(mesh.userData.faintMatState || []).forEach((s) => {
		s.m.opacity = s.opacity * .15;
	});
}
window.applyFaintFinalPose = applyFaintFinalPose;
/** ふっかつ時、faint演出を元に戻す */
function triggerReviveVisual(mesh) {
	if (!mesh) return;
	cancelOverlayMotionsForMesh(mesh);
	mesh.userData.fainted = false;
	delete mesh.userData.faintAnim;
	// 反撃で倒れた場合など、古い攻撃・被弾・防御状態が残ると復活直後に
	// 期限切れの終了処理が走り着地の弾みと競合する。まとめて消す
	for (const k of [
		"atkAnim",
		"hitAnim",
		"defendAnim",
		"counterAnim",
		"coverAnim",
		"coverGatherAnim",
		"mimicAnim",
		"chargeStartAnim",
		"landAnim",
		"bossSkillChargeAnim",
		"settleAnim",
		"victoryAnim",
		"coopAnim",
		"enterAnim"
	]) {
		delete mesh.userData[k];
	}
	// 周KY: かばう反撃の合体判定時刻も復活で消す(古い着弾へ合体しない)
	delete mesh.userData.coverCounterStrikeAt;
	delete mesh.userData.coverCounterEndAt;
	delete mesh.userData.coverCounterAtkAnim;
	// 周QF: 反撃の着弾時刻印と待機復帰ブレンドの控えも復活で消す
	// (復活直後の待機が倒れる前の姿勢から寄せ直していた)
	delete mesh.userData.counterStrikeMs;
	delete mesh.userData.counterMotionType;
	delete mesh.userData._idleReturnBlend;
	// 2026/12/16 モーション点検loop10: 倒れる直前の攻撃で振り切った武器・前部
	// パーツの姿勢が復活後も残っていた。パーツと桜餅パーツを基準姿勢へ戻す
	// (桜餅の顔補正入口は resetSakuramochiParts の既存経路のまま)。
	if (typeof resetMotionParts === "function") resetMotionParts(mesh);
	if (typeof resetSakuramochiParts === "function") resetSakuramochiParts(mesh);
	// 2026/12/16 モーション点検loop12: 倒れる直前の踏み込み・伸縮が残らないよう、
	// 定位置と基準の大きさへ即時戻す(支援反応のキャンセルで姿勢を戻さない分)。
	if (typeof mesh.userData.baseX === "number") mesh.position.x = mesh.userData.baseX;
	if (typeof mesh.userData.baseZ === "number") mesh.position.z = mesh.userData.baseZ;
	if (typeof mesh.userData.baseScale === "number" && mesh.userData.baseScale > 0 && mesh.scale && typeof mesh.scale.setScalar === "function") {
		mesh.scale.setScalar(mesh.userData.baseScale * (typeof residentScaleFactor === "function" ? residentScaleFactor(mesh) : 1));
	}
	// loop53: ひんしは500msかけて沈むのに、復活は濃さ0.15→1・傾き0.3/0.22・
	// 沈み-0.16が一瞬で戻る二値だった。高さ・横傾き・向きは直後の受け側反応
	// (triggerSupportTargetReaction)が開始値から寄せる作りなので残し、
	// 前傾と濃さはここで450msかけて戻す。
	const reviveStartRotX = mesh.rotation.x || 0;
	const reviveStartY = mesh.position.y || 0;
	const reviveStartRotZ = mesh.rotation.z || 0;
	const reviveStartRotY = mesh.rotation.y || 0;
	const reviveBaseRotY = mesh.userData.baseRotationY ?? Math.PI;
	if (mesh.userData.isBlockyHero && typeof window.resetBlockyHeroPose === "function") window.resetBlockyHeroPose(mesh);
	// 素材キャラはひんし中にクリップが凍結するため、攻撃途中の続きが復活時に再生されないよう待機へ戻す。
	// 期限切れの予約(ゴーレムの攻撃解放・龍のキュー)も破棄する。
	if (mesh.userData.foodMixer && typeof window.playFoodMonsterClip === "function") window.playFoodMonsterClip(mesh, "idle");
	if (mesh.userData.golemMixer && typeof window.playStoneGolemClip === "function") window.playStoneGolemClip(mesh, "idle");
	if (mesh.userData.dosunMixer && typeof window.playDosunNukataClip === "function") window.playDosunNukataClip(mesh, "idle");
	if (mesh.userData.dragonMixer && typeof window.playDragonClip === "function") window.playDragonClip(mesh, "Flying_loop", true);
	if (mesh.userData.behemothMixer && typeof window.playBehemothClip === "function") window.playBehemothClip(mesh, "idle");
	mesh.userData.golemSkillReleaseAt = null;
	mesh.userData.dragonQueue = null;
	mesh.userData.dragonCharging = false;
	// 撃破で沈んだ龍が復活後も沈んだままにならないよう、撃破状態と内側の姿勢を戻す
	mesh.userData.dragonDefeated = false;
	delete mesh.userData.dragonDefeatSeen;
	if (mesh.userData.dragonInner) {
		mesh.userData.dragonInner.position.y = typeof mesh.userData.dragonBaseY === "number" ? mesh.userData.dragonBaseY : .35;
		mesh.userData.dragonInner.rotation.z = 0;
	}
	const reviveMatState = Array.isArray(mesh.userData.faintMatState) ? mesh.userData.faintMatState : [];
	delete mesh.userData.faintMats;
	delete mesh.userData.faintMatState;
	if (reviveMatState.length || reviveStartRotX || reviveStartY || reviveStartRotZ) {
		mesh.userData.reviveFadeMatState = reviveMatState;
		// ひんし遷移の途中で復活した場合も今の濃さから戻す(0.15へ落とさない)
		const firstState = reviveMatState[0];
		const reviveStartFactor = firstState && firstState.opacity > 0 ? Math.max(0, Math.min(1, (typeof firstState.m.opacity === "number" ? firstState.m.opacity : firstState.opacity) / firstState.opacity)) : 1;
		const reviveStart = battleNow();
		const battleAtRevive = window.battleState;
		let reviveFadeCancelled = false;
		const reviveHandle = startOverlayMotion(mesh, () => {
			reviveFadeCancelled = true;
			// loop14: 攻撃開始等で畳まれたら濃さを完了値へ確定する(半透明で凍らない)
			reviveMatState.forEach((st) => {
				st.m.opacity = st.opacity;
			});
		});
		const stepReviveFade = () => {
			if (reviveFadeCancelled) return;
			if (mesh.userData.fainted || battleAtRevive && window.battleState !== battleAtRevive) {
				reviveHandle.complete();
				return;
			}
			const t = Math.min(1, (battleNow() - reviveStart) / 450);
			const ease = 1 - Math.pow(1 - t, 2);
			reviveMatState.forEach((st) => {
				st.m.opacity = st.opacity * (reviveStartFactor + (1 - reviveStartFactor) * ease);
			});
			// 被弾・攻撃が始まったら姿勢はそちらへ譲る(濃さだけ続ける)
			// 2026/12/29横展開修正: タケオGLBの復帰は getup クリップが担うため、
			// 450msの外側戻し(傾き・高さ・向き)は書かず濃さだけ戻す(getupとずれない)
			if (!mesh.userData.isTakeoGlb && !mesh.userData.hitAnim && !mesh.userData.atkAnim && !mesh.userData.defendAnim) {
				mesh.rotation.x = reviveStartRotX * (1 - ease);
				// 受け側反応が重なっている間は高さ・横傾き・向きを反応側へ譲る。
				// 反応が無い経路ではここで寄せ切り、ひんし姿勢のまま残さない。
				if (!((mesh.userData.overlayMotionCount || 0) > 1)) {
					mesh.position.y = reviveStartY * (1 - ease);
					mesh.rotation.z = reviveStartRotZ * (1 - ease);
					mesh.rotation.y = reviveStartRotY + (reviveBaseRotY - reviveStartRotY) * ease;
				}
			}
			if (t < 1) {
				reviveHandle.schedule(stepReviveFade);
				return;
			}
			reviveMatState.forEach((st) => {
				st.m.opacity = st.opacity;
				st.m.transparent = st.transparent;
				st.m.alphaTest = st.alphaTest;
			});
			if (mesh.userData.reviveFadeMatState === reviveMatState) delete mesh.userData.reviveFadeMatState;
			reviveHandle.complete();
		};
		stepReviveFade();
	} else {
		mesh.position.y = 0;
		mesh.rotation.z = 0;
		mesh.rotation.y = reviveBaseRotY;
	}
	if (typeof spawnReviveEffect === "function") spawnReviveEffect(mesh);
}
/**
* 2026/12/24 修正(周R): 戦闘の決着時にだけ呼ぶ、味方・敵両方の姿勢戻し。
* 従来の resetAllAllyPoses は味方の横位置と向きだけを戻し、途中モーション
* (atkAnim/hitAnim/defendAnim/victoryAnim/coopAnim 等)・縦位置・奥行き・
* 大きさ・腕脚角度が残り、敵側は戻し自体が無かった。PvP決着・協力敗北・
* アリーナ敗北・リタイア確定のように、演出の途中で戦闘が終わる経路では
* 結果画面の裏に踏み込み・跳躍・拡大したままの姿が残っていた。
* 通常の行動後リセットには混ぜない(行動の余韻を途中で切らないため)。
* ひんしは倒れた姿勢を維持し、撃破演出中(defeatAnim)の敵は常駐表示だけ消す。
* 協力で離脱済みの味方は表示へ戻さない。数値・判定は変えない。
*/
function settleBattleEndPoses(keepCurrentMotion) {
	// 周LN: 撃破演出中モデルは enemyBattleModels から外れて defeatingModels
	// へ移っているため、対象に含めないと決着印も常駐表示の掃除も届かず、
	// 防御盾・頭上アイコン・状態文法・対象拡大がボスの倒れる演出・勝利
	// 会話・リザルトの裏に残っていた。倒れる動き自体は止めない。
	const models = Array.from(new Set([
		...window.allyModels || [],
		...window.enemyBattleModels || [],
		...window.defeatingModels || []
	]));
	models.forEach((mesh) => {
		if (!mesh || !mesh.userData) return;
		const ud = mesh.userData;
		// 2026/12/25 修正(周V): 決着済みの印を付け、エンティティ状態から
		// 毎フレーム再適用される常駐表示(ため光・構え盾・状態文法・頭上
		// アイコン・防御盾・桜餅オーラ)が結果画面の裏へ戻らないようにする。
		// ため/かばう/バフの実状態(判定側)は endBattle のリセットまで変えない。
		ud.battleEndSettled = true;
		if (ud.chargeGlow && typeof setChargeGlow === "function") setChargeGlow(mesh, false);
		if (ud.stanceGlow && typeof setStanceGlow === "function") setStanceGlow(mesh, null);
		if (typeof window.clearBattleEndResidentDisplays === "function") {
			window.clearBattleEndResidentDisplays(mesh);
		}
		if (ud.sakuramochiBuffAura && ud.sakuramochiBuffAura.userData && !ud.sakuramochiBuffAura.userData.fadeOutStart) {
			ud.sakuramochiBuffAura.userData.fadeOutStart = battleNow();
		}
		// 周QF: 反撃・かばう反撃の着弾時刻印と待機復帰ブレンドの控えは
		// 決着の全分岐(撃破演出中・本体モーション保持・停止)で消す。
		// 残すと決着後の再配置で新モデルへ引き継がれ、古い着弾へ合体したり
		// 古い姿勢から寄せ直したりした。ため光の解放(setChargeGlow)が
		// 控えを作るため、その後に消す。とどめ・倒れる動き自体は止めない。
		// 常駐ブレンド値そのものは跳び防止のためここでは中立化しない。
		delete ud.counterStrikeMs;
		delete ud.counterMotionType;
		delete ud.coverCounterStrikeAt;
		delete ud.coverCounterEndAt;
		delete ud.coverCounterAtkAnim;
		delete ud._idleReturnBlend;
		// 周LN: 撃破演出中は常駐表示だけ消して、倒れる動き・姿勢・表情は
		// そのまま見せる(最後の一言の顔や倒れる手応えを消さない)。
		if (ud.defeatAnim) {
			ud.highlighted = false;
			ud.highlightFactor = 1;
			ud.highlightZOffset = 0;
			ud.isCommandActive = false;
			ud.isTargeted = false;
			ud.faceCameraYaw = undefined;
			ud.chargeScale = 1;
			ud.chargeTremble = 0;
			ud.chargeStart = 0;
			delete ud.bossChargeGlowAt;
			return;
		}
		ud.sakuramochiBuffFlowerOpen = false;
		// 2026/12/25 修正(周W): 表情の常駐保持(味方が倒れたときの悲)も決着で解く。
		// 解かないと updateHpBar 経由の同期が結果画面・勝利ポーズの裏へ悲を
		// 付け直し続け、勝利のにっこり顔(happy)も保持に負けて出なかった。
		// ひんし本人の悲は倒れた姿勢の一部なので残す。
		ud.sakuramochiAllyDownSeen = false;
		ud.sakuramochiExpressionHoldUntil = 0;
		if (typeof ud.clearSakuramochiExpressionReturn === "function") {
			try {
				ud.clearSakuramochiExpressionReturn();
			} catch (e) {}
		}
		if (!ud.fainted && ud.expression && ud.expression !== "normal" && typeof ud.setExpression === "function") {
			try {
				ud.setExpression("normal");
			} catch (e) {}
		}
		ud.sakuramochiExpressionActive = false;
		// ボス技ため予告の記録も決着で消す(咆哮クリップの再適用防止。周Vの
		// battleEndSettled ガードと二重に止める)
		delete ud.bossChargeGlowAt;
		// 2026/12/25 修正(周V): 通常勝利・全滅のように決着の瞬間が行動の
		// 途中(とどめの一撃の戻り等)では、常駐表示だけ消して本体モーションは
		// 最後まで見せる(定位置へ瞬間移動させない)。モーションが終われば
		// 待機へ自然に戻り、勝利ポーズ側の戻しも従来どおり効く。
		if (keepCurrentMotion) {
			ud.highlighted = false;
			ud.highlightFactor = 1;
			ud.highlightZOffset = 0;
			ud.isCommandActive = false;
			ud.isTargeted = false;
			ud.chargeScale = 1;
			ud.chargeTremble = 0;
			ud.chargeStart = 0;
			// 周KY: コマンド選択の顔向きも決着で解く(逃走・全滅の待機が
			// 斜め向きへ引かれていた。勝利の顔向きは結果側で付け直す)
			ud.faceCameraYaw = undefined;
			return;
		}
		// 2026/12/25 修正(周W): 本体モーションを止める決着(切断・リタイア・敗北等)
		// では、召喚武器の演出rAFにも終了を伝え、結果画面の裏で武器だけ
		// 振り続けないようにする。隠した常駐武器もここで戻す(演出側の
		// 復帰処理と二重に走っても数え直しで安全)。
		ud.battleEndMotionStopped = true;
		if (ud.weaponMesh) {
			ud._ultimateFxHeldWeaponCount = 0;
			ud.weaponMesh.visible = true;
		}
		if (typeof cancelOverlayMotionsForMesh === "function") cancelOverlayMotionsForMesh(mesh);
		for (const k of [
			"atkAnim",
			"hitAnim",
			"defendAnim",
			"counterAnim",
			"coverAnim",
			"coverGatherAnim",
			"mimicAnim",
			"chargeStartAnim",
			"landAnim",
			"bossSkillChargeAnim",
			"settleAnim",
			"victoryAnim",
			"coopAnim",
			"enterAnim"
		]) {
			delete ud[k];
		}
		// 周KY: かばう反撃の合体判定時刻も決着で消す
		delete ud.coverCounterStrikeAt;
		delete ud.coverCounterEndAt;
		delete ud.coverCounterAtkAnim;
		// 強調・コマンド・対象・ための常駐表示も中立へ戻す(次フレームの待機が
		// 拡大・前進した大きさ/奥行きを付け直さないように)
		ud.highlighted = false;
		ud.highlightFactor = 1;
		ud.highlightZOffset = 0;
		ud.isCommandActive = false;
		ud.isTargeted = false;
		ud.faceCameraYaw = undefined;
		ud.chargeScale = 1;
		ud.chargeTremble = 0;
		ud.chargeStart = 0;
		ud._highlightFactorValue = 1;
		ud._highlightZValue = 0;
		ud._targetBlend = 0;
		ud._commandBlend = 0;
		ud._chargeFactor = 1;
		ud._chargeTrembleBlend = 0;
		ud._residentScaleFactor = 1;
		ud._residentZOffset = 0;
		if (ud.fighter && ud.fighter.coopRetired) mesh.visible = false;
		if (typeof resetMotionParts === "function") resetMotionParts(mesh);
		if (typeof resetSakuramochiParts === "function") resetSakuramochiParts(mesh);
		// 勝利ポーズで上げた腕は、控えた基準角度へ戻す
		if (ud.victoryArmBase && ud.armL && ud.armR) {
			ud.armL.rotation.x = ud.victoryArmBase.lx;
			ud.armL.rotation.z = ud.victoryArmBase.lz;
			ud.armR.rotation.x = ud.victoryArmBase.rx;
			ud.armR.rotation.z = ud.victoryArmBase.rz;
		}
		delete ud.victoryArmBase;
		if (ud.fainted) {
			// ひんしは直立へ戻さず、定位置の倒れた姿勢で残す。
			// 2026/12/25 修正(周V): 倒れる演出(faintAnim)の途中なら最終姿勢へ
			// 即時飛ばさず、演出の続きに任せる(全滅・食中毒の決着直後)。
			if (!ud.faintAnim && typeof applyFaintFinalPose === "function") applyFaintFinalPose(mesh);
			return;
		}
		if (typeof ud.baseX === "number") mesh.position.x = ud.baseX;
		mesh.position.y = typeof ud.baseY === "number" ? ud.baseY : 0;
		if (typeof ud.baseZ === "number") mesh.position.z = ud.baseZ;
		const baseRotationY = typeof ud.baseRotationY === "number" ? ud.baseRotationY : mesh.rotation.y;
		if (mesh.rotation && typeof mesh.rotation.set === "function") {
			mesh.rotation.set(0, baseRotationY, 0);
		} else if (mesh.rotation) {
			mesh.rotation.x = 0;
			mesh.rotation.y = baseRotationY;
			mesh.rotation.z = 0;
		}
		if (typeof ud.baseScale === "number" && ud.baseScale > 0 && mesh.scale) {
			if (typeof mesh.scale.setScalar === "function") mesh.scale.setScalar(ud.baseScale);
			else if (typeof mesh.scale.set === "function") mesh.scale.set(ud.baseScale, ud.baseScale, ud.baseScale);
		}
		// 素材クリップが攻撃・被弾の途中で止まらないよう待機へ戻す(復活時と同じ作法)
		if (ud.isBlockyHero) {
			ud.blockyMixerPaused = false;
			if (typeof window.resetBlockyHeroPose === "function") window.resetBlockyHeroPose(mesh);
		}
		if (ud.foodMixer && typeof window.playFoodMonsterClip === "function") window.playFoodMonsterClip(mesh, "idle");
		if (ud.golemMixer && typeof window.playStoneGolemClip === "function") window.playStoneGolemClip(mesh, "idle");
		if (ud.dosunMixer && typeof window.playDosunNukataClip === "function") window.playDosunNukataClip(mesh, "idle");
		if (ud.dragonMixer && typeof window.playDragonClip === "function") window.playDragonClip(mesh, "Flying_loop", true);
		if (ud.behemothMixer && typeof window.playBehemothClip === "function") window.playBehemothClip(mesh, "idle");
		// loop11: 決着後に龍キュー/ゴーレム解放予約が発火して攻撃クリップが
		// 結果画面の裏で再生されていた。復活側と同じ破棄を決着側にも入れる。
		ud.golemSkillReleaseAt = null;
		ud.dragonQueue = null;
		ud.dragonCharging = false;
		delete ud.dragonRoarUntil;
	});
}
window.settleBattleEndPoses = settleBattleEndPoses;
/** 毎フレーム呼び出してバトルモデルのアニメを更新 */
/* ---------------------------------------------------------
勝利ポーズ (2026/10/20 作り直し)
以前は、1人ずつ順番に前へ出して、体をわずかに傾けるだけだった。しかも味方は敵のほう(=カメラに背中)を
向いたままなので、背中が小さく揺れるだけに見え、「変な感じ」だった。
今は、全員がカメラへ振り返り、そろって2回ジャンプしながら両腕を上げる。
動きは「ポーズの進み具合」だけで決まる純粋関数(computeVictoryPose)。
--------------------------------------------------------- */
const VICTORY_POSE_MS = 1500;
const VICTORY_POSE_STAGGER_MS = 90;
/** t: ポーズが始まってからの時間 ms / i: 何番目の味方か(回る向きを交互にする) */
function computeVictoryPose(t, i) {
	const dir = i % 2 === 0 ? 1 : -1;
	const TURN = 280, HOP_FROM = 280, HOP_LEN = 500, HOPS = 2;
	const hopEnd = HOP_FROM + HOP_LEN * HOPS;
	if (t <= 0) return {
		rotY: Math.PI,
		y: 0,
		arm: 0,
		spread: 0
	};
	// ① カメラのほうへ振り返る(半回転。最後は静止)
	const turnP = 1 - Math.pow(1 - Math.min(1, t / TURN), 3);
	const rotY = Math.PI + dir * Math.PI * turnP;
	// ② 両腕を上げる(振り返りながら上がり、ジャンプ中は上げたまま。最後にゆっくり下ろす)
	const raise = Math.min(1, Math.max(0, (t - 120) / 220));
	const lower = t > hopEnd ? Math.min(1, (t - hopEnd) / (VICTORY_POSE_MS - hopEnd)) : 0;
	const arm = raise * (1 - lower);
	// ③ 2回ジャンプ(着地ではy=0に戻る)
	let y = 0;
	if (t > HOP_FROM && t < hopEnd) y = .5 * Math.abs(Math.sin(Math.PI * (t - HOP_FROM) / HOP_LEN));
	// 腕を左右へ開く量(ジャンプのたびにゆっくり1回開閉。細かく震えない)
	const spread = arm * (.2 + .18 * Math.abs(Math.sin(Math.PI * Math.max(0, t - HOP_FROM) / HOP_LEN)));
	return {
		rotY,
		y,
		arm,
		spread
	};
}
/** 勝利ポーズ中の味方1体に、姿勢を反映する */
function applyVictoryPose(mesh) {
	const v = mesh.userData.victoryAnim;
	if (!v) return;
	const t = battleNow() - v.start - v.delay;
	const pose = computeVictoryPose(t, v.i);
	// 3Dモデルの主人公: 腕を手で動かすので、動きのデータ(AnimationMixer)が腕を上書きしないよう止める
	if (mesh.userData.isBlockyHero) mesh.userData.blockyMixerPaused = true;
	mesh.rotation.y = pose.rotY;
	mesh.position.y = pose.y;
	// loop16: 振り返り280msの間に定位置へ寄せる(真ん中寄り固定・終了時跳び防止)
	if (typeof v.fromX === "number") {
		const k = Math.min(1, Math.max(0, t / 280));
		const bx = typeof mesh.userData.baseX === "number" ? mesh.userData.baseX : v.fromX;
		const bz = typeof mesh.userData.baseZ === "number" ? mesh.userData.baseZ : v.fromZ;
		mesh.position.x = v.fromX + (bx - v.fromX) * k;
		mesh.position.z = v.fromZ + (bz - v.fromZ) * k;
	}
	// 2026/12/09 追加: 勝利ポーズにもキャラごとの味付けを重ねる
	// (回る子は跳びながら回り、ぷるぷるの子は跳ぶたびに伸び縮みする)。
	const victoryProfile = mesh.userData.characterMotionProfile || null;
	if (victoryProfile && t > 280 && t < 1280) {
		const hopT = (t - 280) / 1e3;
		const hopEnv = Math.sin(Math.PI * Math.min(1, hopT));
		if (victoryProfile.flavor === "spinTwirl" || victoryProfile.flavor === "corkscrew" || victoryProfile.flavor === "orbit") {
			mesh.rotation.y += (victoryProfile.spinDir === -1 ? -1 : 1) * hopT * Math.PI * 2;
		} else if (victoryProfile.flavor === "squash" || victoryProfile.flavor === "stretch") {
			const bs = (typeof mesh.userData.baseScale === "number" ? mesh.userData.baseScale : 1) * (typeof residentScaleFactor === "function" ? residentScaleFactor(mesh) : 1);
			const sq = 1 + Math.sin(hopT * Math.PI * 2) * .12 * hopEnv;
			mesh.scale.set(bs * sq, bs / sq, bs * sq);
		} else if (victoryProfile.flavor === "glide" || victoryProfile.flavor === "riseTwist") {
			mesh.position.y += hopEnv * .18;
			mesh.rotation.z = Math.sin(hopT * Math.PI * 2) * .08;
		} else if (victoryProfile.flavor === "doubleHop" || victoryProfile.flavor === "stompSteps") {
			mesh.position.y += Math.abs(Math.sin(hopT * Math.PI * 4)) * .1;
		}
	}
	if (mesh.userData.armL && mesh.userData.armR) {
		// 2026/12/12 修正(主人公モーション点検): 腕の基準姿勢を保ったまま上げる。
		// 大福おばけ姿など基準で腕を開いている形態は、基準を上書きすると腕が体に埋まる。
		if (!mesh.userData.victoryArmBase) {
			mesh.userData.victoryArmBase = {
				lx: mesh.userData.armL.rotation.x,
				lz: mesh.userData.armL.rotation.z,
				rx: mesh.userData.armR.rotation.x,
				rz: mesh.userData.armR.rotation.z
			};
		}
		const armBase = mesh.userData.victoryArmBase;
		// 主人公は両腕そろえて上げる(片腕だけの形はガッツポーズとして変に見えた実機指摘)
		const isHero = !!(mesh.userData.isBlockyHero || mesh.userData.heroForm);
		if (!isHero && victoryProfile && victoryProfile.armStyle === "alternate") {
			// loop52: alt が腕の下ろしに追随せず、終了時に約0.49残って跳んでいた
			const alt = Math.sin(Math.max(0, t - 280) / 1e3 * Math.PI * 2) * .5 * pose.arm;
			mesh.userData.armL.rotation.x = armBase.lx - 2.9 * pose.arm + alt;
			mesh.userData.armR.rotation.x = armBase.rx - 2.9 * pose.arm - alt;
		} else if (!isHero && victoryProfile && victoryProfile.armStyle === "right") {
			mesh.userData.armL.rotation.x = armBase.lx - 1.2 * pose.arm;
			mesh.userData.armR.rotation.x = armBase.rx - 2.9 * pose.arm;
		} else if (!isHero && victoryProfile && victoryProfile.armStyle === "left") {
			mesh.userData.armL.rotation.x = armBase.lx - 2.9 * pose.arm;
			mesh.userData.armR.rotation.x = armBase.rx - 1.2 * pose.arm;
		} else {
			mesh.userData.armL.rotation.x = armBase.lx - 2.7 * pose.arm;
			mesh.userData.armR.rotation.x = armBase.rx - 2.7 * pose.arm;
		}
		const spreadSignL = typeof window.armOutwardSign === "function" ? window.armOutwardSign(mesh.userData.armL) : -1;
		const spreadSignR = typeof window.armOutwardSign === "function" ? window.armOutwardSign(mesh.userData.armR) : 1;
		mesh.userData.armL.rotation.z = armBase.lz + spreadSignL * pose.spread;
		mesh.userData.armR.rotation.z = armBase.rz + spreadSignR * pose.spread;
	}
	// 2026/12/13 作り直し: 桜餅の勝利は、跳ぶたびにぷるんと潰れ、
	// 塩漬けの花・巾着が遅れて揺れ、喜びの表情で花びらを散らす。
	// 腕は基準の垂れ角度から上げる(汎用の固定角度で上書きしない)。
	if (typeof isSakuramochiMesh === "function" && isSakuramochiMesh(mesh, victoryProfile)) {
		if (t >= VICTORY_POSE_MS) {
			resetSakuramochiParts(mesh);
		} else if (t > 0) {
			const sakuraPose = sakuramochiMotionPose("victory", t / VICTORY_POSE_MS);
			const bs = (typeof mesh.userData.baseScale === "number" ? mesh.userData.baseScale : 1) * (typeof residentScaleFactor === "function" ? residentScaleFactor(mesh) : 1);
			mesh.scale.set(bs * (1 + sakuraPose.spreadXZ), bs * (1 + sakuraPose.squashY), bs * (1 + sakuraPose.spreadXZ));
			applySakuramochiPartPose(mesh, sakuraPose, pose.arm);
			const vv = v;
			if (!vv.sakuramochiFxFired && t >= 530) {
				vv.sakuramochiFxFired = true;
				try {
					spawnSakuramochiPetalFX(mesh, mesh);
				} catch (e) {}
			}
		}
	}
}
window.computeVictoryPose = computeVictoryPose;
window.applyVictoryPose = applyVictoryPose;
window.VICTORY_POSE_MS = VICTORY_POSE_MS;
window.VICTORY_POSE_STAGGER_MS = VICTORY_POSE_STAGGER_MS;
// 2026/12/02 追加: ボスだけの待機モーション。雑魚と同じ動きだと誰がボスか分かりにくいので、
// ボスごとに動きの種類を変える。名前で決めるので、EXボス(怒りの〜)も元の名前で同じ動きになる。
//   stomp … ゆっくり重くドスンと跳ねる / float … 地面につかずふわふわ浮く
//   flare … メラメラと細かく震える / snap … ハサミ・腕をパキパキ動かす
//   sway  … ゆっくり大きく左右に揺れる / gallop … パカパカと2拍子で跳ねる
//   wobble… ふらふらとよろける / turn … ゆっくり向きを変えてとげを見せる
//   lord  … おにぎりロード専用。巨体の重い呼吸+金の槌のゆらめき+ときどき槌がきらめく
//   ember … のこりび菌王専用。深い呼吸+炎の不規則な明滅+ときどきの燃え上がり。
//           王冠の炎・ひびの光・火の粉は updateEmberKingFx が合わせて動かす
// 2026/12/03(第14弾 di): 待機の動きを全体的に大きくした(上下・傾き・腕の振りを約1.5倍)。
// ボスごとの個性が遠目でも分かるようにする。数値は見た目だけのもので、戦闘の数値は変えていない。
const BOSS_IDLE_STYLES = {
	"バースデーケーキ王": "stomp",
	"羊羹将軍": "stomp",
	"高野豆腐将軍": "stomp",
	"カニロード": "snap",
	"ケガ二マン": "snap",
	"海の精霊": "float",
	"龍のひげ飴の精": "float",
	"ダークモンブラン": "float",
	"溶岩ステーキ王": "flare",
	"ココナッツ大将軍": "sway",
	"大あくびフランスパン将軍": "sway",
	"キーンとひめ": "sway",
	"マロンライダー": "gallop",
	"カビカビ船長": "wobble",
	"たな卸し大佐": "wobble",
	"ベタベタ菌王": "wobble",
	"寄生虫ビブリオ": "wobble",
	"うに大王": "turn",
	"おにぎりロード": "lord",
	// 2026/12/04 追加(eb): 菌王の残り2形態。ぷくぷくは泡のゆらぎ。
	// 2026/12/04 変更: のこりび菌王は最終形態らしく、汎用の flare から専用の ember へ格上げ。
	"ぷくぷく菌王": "sway",
	"のこりび菌王": "ember",
	// 2026/12/19: ライブラリ素材ボス8体
	"ジンジャーブレッド将軍": "stomp",
	"ぷかぷかいか": "float",
	"クラーケン大王": "turn",
	"ブリトーファイター": "flare",
	"まるパンファイター": "sway",
	"バーガーファイター": "lord",
	"パンプキンナイト": "stomp",
	"わたあめおばけ": "float",
	// 2026/12/24: 未登録で通常待機になっていたボスへ既存スタイルを割り当てる
	"あおカニ大王": "snap",
	"おこげ龍": "float",
	"ロックゴーレム": "stomp",
	"ドスン・ヌカタ": "flare",
	// 2026/12/24 追加(リリース前チェック6周目): 同条件で未登録だった衛兵隊長・
	// イベント/協力ボス・無限の島30Fへ既存スタイルを割り当てる。
	"カニ衛兵隊長・壱": "snap",
	"カニ衛兵隊長・弐": "snap",
	"カニ衛兵隊長・参": "snap",
	"ねむたげフランスパン元帥": "sway",
	"冷凍庫の番人": "flare",
	"でかプリン": "wobble",
	"カビ寿司職人": "stomp",
	"れいぞうこの魔神": "flare",
	"カビの皇帝": "lord",
	"海苔塩ポセイドン": "turn"
};
// 2026/12/25 修正(リリース前チェック10周目): 接頭辞除去では素名へ戻らない
// アリーナ進化形4体(大将軍ジンジャーブレッド等)がボス待機表を引けず、
// 大きさはボス級なのに待機だけ通常キャラになっていた。高さ表
// (battle-scene.ts libraryBossBaseName)と同じ対応で素名へ戻す。
const BOSS_IDLE_EVOLVED_ALIASES = {
	"大将軍ジンジャーブレッド": "ジンジャーブレッド将軍",
	"炎のブリトーファイター": "ブリトーファイター",
	"目覚めのまるパンファイター": "まるパンファイター",
	"大将軍ココナッツ": "ココナッツ大将軍"
};
function applyBossIdleMotion(mesh, baseScale, breathPhase, kind) {
	const cycle = breathPhase * (kind === "flare" ? 13 : kind === "snap" ? 6 : kind === "gallop" ? 5 : kind === "stomp" ? 1.8 : kind === "float" ? 1.6 : kind === "lord" ? .85 : 2.4) + mesh.id;
	const s = Math.sin(cycle);
	const c = Math.cos(cycle);
	// 種類ごとの上下の動き・体の伸び縮み・傾き
	if (kind === "float") {
		mesh.position.y = .18 + s * .1;
		const pulse = 1 + s * .025;
		mesh.scale.set(baseScale * pulse, baseScale / pulse, baseScale * pulse);
		mesh.rotation.z = s * .12;
		mesh.rotation.x = 0;
	} else if (kind === "flare") {
		mesh.position.y = Math.abs(s) * .035;
		const pulse = 1 + s * .06;
		mesh.scale.set(baseScale * pulse, baseScale / pulse, baseScale * pulse);
		mesh.rotation.z = s * .04;
		mesh.rotation.x = c * .03;
	} else if (kind === "turn") {
		mesh.position.y = Math.abs(s) * .05;
		const pulse = 1 + s * .03;
		mesh.scale.set(baseScale * pulse, baseScale / pulse, baseScale * pulse);
		// 2026/12/27 kani指摘: クラーケン大王は横を向きすぎて貫禄が逃げる。正面を保ち重く揺れる振幅へ。
		mesh.rotation.y = s * .35;
		mesh.rotation.z = s * .03;
		mesh.rotation.x = Math.abs(c) * .02;
	} else if (kind === "gallop") {
		mesh.position.y = (Math.abs(s) + Math.abs(Math.sin(cycle * 2)) * .5) * .11;
		const pulse = 1 + s * .04;
		mesh.scale.set(baseScale * pulse, baseScale / pulse, baseScale * pulse);
		mesh.rotation.z = s * .05;
		mesh.rotation.x = Math.abs(c) * .1;
	} else if (kind === "sway") {
		mesh.position.y = Math.abs(s) * .05;
		const pulse = 1 + s * .03;
		mesh.scale.set(baseScale * pulse, baseScale / pulse, baseScale * pulse);
		mesh.rotation.z = s * .2;
		mesh.rotation.x = c * .05;
	} else if (kind === "wobble") {
		mesh.position.y = Math.abs(Math.sin(cycle * .7)) * .06;
		const pulse = 1 + Math.sin(cycle * .7) * .035;
		mesh.scale.set(baseScale * pulse, baseScale / pulse, baseScale * pulse);
		mesh.rotation.z = s * .12 + Math.sin(cycle * 2.3) * .06;
		mesh.rotation.x = c * .09;
	} else if (kind === "lord") {
		// 2026/12/03 追加: おにぎりロード専用の待機。巨体(高さ4.3)に合わせた重い呼吸。
		// 周期は約7.4秒(cycle係数0.85)。息を吸うと胸がゆっくり大きくふくらみ、
		// 体全体がわずかに沈み込む。上下動は小さく(0.07)、重さを優先する。
		mesh.position.y = Math.abs(s) * .07;
		mesh.scale.set(baseScale * (1 - s * .018), baseScale * (1 + s * .045), baseScale * (1 - s * .018));
		mesh.rotation.z = s * .03;
		mesh.rotation.x = .02 + c * .018;
		// 金の槌のゆらめき: 呼吸より遅い周期(約14.8秒)で、拳を支点にゆらゆら揺らす
		const hammer = mesh.userData.hammerPivot;
		if (hammer) {
			hammer.rotation.z = Math.sin(cycle * .5 + 1.2) * .1;
			hammer.rotation.x = Math.sin(cycle * .34 + .4) * .06;
		}
		// ときどき槌がきらめく: 約9秒周期のうち一瞬(約0.7秒)だけ、槌の縁の金が光る。
		// 専用マテリアル(槌の縁)の emissive だけを上げるので、体の他の金色は光らない。
		const glintMat = mesh.userData.hammerGlintMat;
		if (glintMat && glintMat.emissive) {
			const glint = Math.pow(Math.max(0, Math.sin(breathPhase * .7 + mesh.id * 1.7)), 24);
			glintMat.emissive.setHex(0xffdf80);
			glintMat.emissiveIntensity = glint * .9;
		}
	} else if (kind === "ember") {
		// 2026/12/04 追加: のこりび菌王専用の待機「のこりびの明滅」。
		// ゆっくり深い呼吸(約4秒周期)の上に、炎らしい不規則な明滅(周波数の違う
		// 正弦波の重ね合わせ)と、約10秒に一度の燃え上がり(サージ)を重ねる。
		// 単調な sin の繰り返しにしないのが、他のボスとの一番の違い。
		// 王冠の炎・ひびの光・火の粉は、この下で呼ぶ updateEmberKingFx が担当する。
		const slow = breathPhase * 1.6 + mesh.id;
		const breath = Math.sin(slow);
		const flick = emberFlicker(breathPhase, mesh.id);
		const surge = emberSurge(breathPhase, mesh.id);
		const awakenedBlend = typeof mesh.userData._emberAwakenedBlend === "number" ? mesh.userData._emberAwakenedBlend : mesh.userData.phase2 ? 1 : 0;
		mesh.position.y = Math.abs(Math.sin(slow * .5)) * .045 + surge * .06;
		const wide = 1 + breath * .02 + flick * .04 + surge * .05 + awakenedBlend * flick * .012;
		const tall = 1 - breath * .04 + flick * .03 + surge * .09 + awakenedBlend * surge * .03;
		mesh.scale.set(baseScale * wide, baseScale * tall, baseScale * wide);
		mesh.rotation.z = Math.sin(slow * .7) * .05 + (flick - .5) * .035;
		mesh.rotation.x = Math.cos(slow * .6) * .045 + surge * .05;
	} else {
		mesh.position.y = Math.abs(s) * .14;
		const pulse = 1 + s * .07;
		mesh.scale.set(baseScale * pulse, baseScale / pulse, baseScale * pulse);
		mesh.rotation.z = s * .03;
		mesh.rotation.x = Math.abs(c) * .07;
	}
	if (kind !== "turn") mesh.rotation.y = 0;
	// 種類ごとの腕・足の動き
	if (mesh.userData.armL && mesh.userData.armR) {
		if (kind === "snap") {
			const snap = s * 1.25;
			mesh.userData.armL.rotation.x = snap;
			mesh.userData.armR.rotation.x = -snap;
			mesh.userData.armL.rotation.z = -.45;
			mesh.userData.armR.rotation.z = .45;
		} else if (kind === "float") {
			mesh.userData.armL.rotation.x = -.8 + s * .18;
			mesh.userData.armR.rotation.x = -.8 - s * .18;
			mesh.userData.armL.rotation.z = .4;
			mesh.userData.armR.rotation.z = -.4;
		} else if (kind === "flare") {
			mesh.userData.armL.rotation.x = s * .45;
			mesh.userData.armR.rotation.x = -s * .45;
			mesh.userData.armL.rotation.z = -.3;
			mesh.userData.armR.rotation.z = .3;
		} else if (kind === "lord") {
			// 巨体の腕は重く垂らし、呼吸に合わせてわずかに揺らすだけにする
			mesh.userData.armL.rotation.x = -.15 + s * .12;
			mesh.userData.armR.rotation.x = -.15 - s * .12;
			mesh.userData.armL.rotation.z = -.3;
			mesh.userData.armR.rotation.z = .3;
		} else if (kind === "ember") {
			// のこりび: 普段は重く垂らし、燃え上がりの瞬間だけ両腕を持ち上げる
			const surge = emberSurge(breathPhase, mesh.id);
			const breath = Math.sin(breathPhase * 1.6 + mesh.id);
			mesh.userData.armL.rotation.x = -.2 + breath * .14 - surge * .55;
			mesh.userData.armR.rotation.x = -.2 - breath * .14 - surge * .55;
			mesh.userData.armL.rotation.z = -.32 - surge * .22;
			mesh.userData.armR.rotation.z = .32 + surge * .22;
		} else {
			const swing = s * (kind === "stomp" ? .35 : .45);
			mesh.userData.armL.rotation.x = swing;
			mesh.userData.armR.rotation.x = -swing;
			mesh.userData.armL.rotation.z = -.22 + c * .08;
			mesh.userData.armR.rotation.z = .22 - c * .08;
		}
	}
	if (mesh.userData.legL && mesh.userData.legR) {
		if (kind === "float" || kind === "turn" || kind === "lord" || kind === "ember") {
			mesh.userData.legL.rotation.x = 0;
			mesh.userData.legR.rotation.x = 0;
		} else if (kind === "gallop") {
			const step = Math.sin(cycle * 2) * .4;
			mesh.userData.legL.rotation.x = -step;
			mesh.userData.legR.rotation.x = step;
		} else {
			const step = s * (kind === "stomp" ? .4 : .2);
			mesh.userData.legL.rotation.x = -step;
			mesh.userData.legR.rotation.x = step;
		}
	}
	// 2026/12/03(第14弾 di): 必殺技の「ため」中は体が細かく震える。chargeTremble は
	// performBossUltimateCore がためている間だけ立てる。待機の動きの上に重ねる。
	// 2026/12/29 kani決定: ぶるぶる震えはチープ感が出るため使わない(構え・拡大・光だけ)。
	// のこりび菌王は、王冠の炎・ひびの光・火の粉も待機モーションの一部として更新する。
	if (kind === "ember") updateEmberKingFx(mesh, 0);
}
/* ---------------------------------------------------------
のこりび菌王(最終形態)専用の炎まわり (2026/12/04 追加)
王冠の炎のゆらめき・体のひびの明滅・体のまわりを舞う火の粉を、
待機中も攻撃中も止まらないよう毎フレーム更新する。
モデル側(models-stage14-16.ts の buildKinKingBase)が userData.emberFlames /
userData.emberGlowMats に参照を持たせてあり、ここはそれを揺らすだけ。
見た目だけの仕組みで、戦闘の数値には一切触らない。
--------------------------------------------------------- */
/** 炎の明滅: 周波数の違う正弦波を重ねて、単調にならない 0..1 のゆらぎを作る */
function emberFlicker(t, seed) {
	const v = .55 + .25 * Math.sin(t * 7.3 + seed * 1.7) + .13 * Math.sin(t * 13.7 + seed * .6 + 1.3) + .07 * Math.sin(t * 23.9 + seed * 2.3 + 4.1);
	return Math.max(0, Math.min(1, v));
}
/** 燃え上がり(サージ): 約10秒周期で、1〜2秒だけ大きく燃え上がる 0..1 の山 */
function emberSurge(t, seed) {
	return Math.pow(Math.max(0, Math.sin(t * .62 + seed * 1.31)), 10);
}
const EMBER_SPARK_MAX = 22;
const EMBER_SPARK_BASE_ACTIVE = 14;
/** 火の粉1個を、体のまわりのランダムな位置へ生まれ変わらせる */
function respawnEmberSpark(s, randomizeLife) {
	const a = Math.random() * Math.PI * 2;
	const r = .18 + Math.random() * .5;
	s.m.position.set(Math.cos(a) * r, .2 + Math.random() * .55, Math.sin(a) * r * .8);
	s.vx = Math.cos(a) * .05;
	s.vz = Math.sin(a) * .04;
	s.vy = .45 + Math.random() * .45;
	s.maxLife = 1.1 + Math.random() * 1.2;
	s.life = randomizeLife ? Math.random() * s.maxLife : 0;
}
/** 火の粉プールの更新。プールはモデルの子として作るので、モデルと一緒に破棄される */
function updateEmberSparks(mesh, dt, awakenedBlend, chargeBoost, boost) {
	if (typeof THREE === "undefined" || !mesh || typeof mesh.add !== "function") return;
	let sparks = mesh.userData.emberSparks;
	if (!sparks) {
		const group = new THREE.Group();
		// 2026/12/05 性能対策: 火の粉は全て同じ形・同じ大きさなので、ジオメトリを
		// プール内で1個だけ作って共有する (従来は22個ぶん別々に生成していた)。
		// 破棄はモデルごとの disposeModel の traverse で行われ、共有ジオメトリへの
		// dispose の重複呼び出しは THREE 側で安全に処理される。
		const sparkGeo = new THREE.OctahedronGeometry(.05);
		sparks = [];
		for (let i = 0; i < EMBER_SPARK_MAX; i++) {
			const mat = new THREE.MeshBasicMaterial({
				color: 0xffa030,
				transparent: true,
				opacity: 0
			});
			const m = new THREE.Mesh(sparkGeo, mat);
			const s = {
				m,
				life: 0,
				maxLife: 1,
				vx: 0,
				vy: 0,
				vz: 0,
				seed: Math.random() * Math.PI * 2
			};
			respawnEmberSpark(s, true);
			group.add(m);
			sparks.push(s);
		}
		mesh.add(group);
		mesh.userData.emberSparks = sparks;
		mesh.userData.emberSparkGroup = group;
	}
	const active = awakenedBlend > .3 || chargeBoost > .3 || boost > .3 ? EMBER_SPARK_MAX : EMBER_SPARK_BASE_ACTIVE;
	// loop54: 増減する8個が濃さ0.95で二値出現/消失していた。個ごとに寄せる
	const speed = (1 + .25 * awakenedBlend) * (1 + chargeBoost * .5 + boost * .3);
	const now = battleNow() / 1e3;
	sparks.forEach((s, i) => {
		const mat = s.m.material;
		const sparkTarget = i < active ? 1 : 0;
		const sparkCur = typeof s.fade === "number" ? s.fade : sparkTarget;
		s.fade = sparkCur + (sparkTarget - sparkCur) * (1 - Math.exp(-8 * dt));
		if (Math.abs(sparkTarget - s.fade) < .01) s.fade = sparkTarget;
		s.life += dt * speed;
		if (s.life >= s.maxLife) respawnEmberSpark(s, false);
		const p = Math.min(1, s.life / s.maxLife);
		s.m.position.y += s.vy * dt * speed;
		s.m.position.x += (s.vx + Math.sin(now * 3.1 + s.seed) * .12) * dt;
		s.m.position.z += s.vz * dt;
		const fadeIn = Math.min(1, p / .12);
		const fadeOut = p > .65 ? Math.max(0, 1 - (p - .65) / .35) : 1;
		if (mat) {
			mat.opacity = .95 * fadeIn * fadeOut * s.fade;
			// loop55: 覚醒の瞬間に火の粉の色が二値で切り替わっていた。寄せ具合で混ぜる
			mat.color.setRGB(1, (160 + 16 * awakenedBlend) / 255, (48 + 10 * awakenedBlend) / 255);
		}
		const sc = (1 - p * .5) * (.75 + .35 * Math.sin(s.seed + p * 5));
		s.m.scale.setScalar(Math.max(.15, sc));
		s.m.rotation.y += dt * 2;
	});
}
/**
* のこりび菌王の炎・光・火の粉を1フレームぶん進める。
* boost は攻撃側からの追加の燃え上がり(通常攻撃 0.35 / 必殺技 0.8)。
* 「ため」(chargeTremble+chargeScale)と覚醒(userData.phase2)も見て強さを変える。
*/
function updateEmberKingFx(mesh, boost = 0) {
	if (!mesh || !mesh.userData) return;
	const flames = mesh.userData.emberFlames;
	const glowMats = mesh.userData.emberGlowMats;
	if (!flames && !glowMats) return;
	const now = battleNow() / 1e3;
	const last = typeof mesh.userData.emberFxLast === "number" ? mesh.userData.emberFxLast : now - .016;
	// loop55: 下限0.001秒があると仮想時計が止まっている間も毎フレーム
	// 1msぶん熱量の寄せと火の粉が進んでいた(60フレーム保留で熱量が45%移動)。
	const dt = Math.max(0, Math.min(.05, now - last));
	mesh.userData.emberFxLast = now;
	const awakened = !!mesh.userData.phase2;
	// loop55: 覚醒で熱量1.22倍・火の粉の速さ1.25倍・色が二値で切り替わっていた。
	// 熱量そのものは寄せ済みだったが、目標と火の粉側は即時だったため寄せる
	// (最初から覚醒した個体は従来どおり最初から覚醒の見た目)。
	const awakenedBlend = residentBlend(mesh, "_emberAwakenedBlend", awakened ? 1 : 0, 10, awakened ? 1 : 0);
	const chargeBoost = mesh.userData.chargeTremble ? Math.min(1, Math.max(0, ((mesh.userData.chargeScale || 1) - 1) / .2)) : 0;
	const flick = emberFlicker(now, mesh.id);
	const surge = emberSurge(now, mesh.id);
	// loop54: 攻撃・被弾・ため終了で boost/chargeBoost が二値に切り替わり、
	// 炎の大きさ・光が最大32%跳んでいた。熱量そのものを経過時間で寄せる
	const heatTarget = (1 + .22 * awakenedBlend) * (1 + chargeBoost * .45 + boost * .4);
	const heatCur = typeof mesh.userData._emberHeat === "number" ? mesh.userData._emberHeat : heatTarget;
	const heat = heatCur + (heatTarget - heatCur) * (1 - Math.exp(-10 * dt));
	mesh.userData._emberHeat = Math.abs(heatTarget - heat) < .001 ? heatTarget : heat;
	if (flames) {
		flames.forEach((f, i) => {
			if (!f || !f.scale) return;
			const local = emberFlicker(now * 1.35 + i * 1.93, mesh.id + i * .77);
			const sy = (.72 + local * .55 + surge * .4) * heat;
			f.scale.set(1 + local * .15, sy, 1 + local * .15);
		});
	}
	if (glowMats) {
		const g = (.7 + flick * .5 + surge * .5) * heat;
		glowMats.forEach((entry) => {
			if (entry && entry.mat && typeof entry.mat.emissiveIntensity === "number") {
				entry.mat.emissiveIntensity = entry.base * g;
			}
		});
	}
	updateEmberSparks(mesh, dt, awakenedBlend, chargeBoost, boost);
}
window.updateEmberKingFx = updateEmberKingFx;
/**
* のこりび菌王専用「噴火」の演出: 足元から火柱が吹き上がり、火の粉が飛び散って、
* 地面に焦げた光の輪が残る。必殺技の発射の瞬間と、覚醒・最終形態への変化で使う。
* ダメージとは無関係の見た目だけの演出(使い捨て。戦闘終了時は一括で片付く)。
*/
function spawnEmberEruptionFX(mesh, opts = {}) {
	const bScene = window.battleScene;
	if (!mesh || !bScene || typeof THREE === "undefined") return;
	const awakened = !!opts.awakened;
	const duration = awakened ? 950 : 780;
	const group = markBattleTransient(new THREE.Group());
	group.position.copy(mesh.position);
	group.position.y = 0;
	// 火柱(外側と内側の2重)。下が太く上が細い円錐台
	const pillarMat = new THREE.MeshBasicMaterial({
		color: 0xff6a1a,
		transparent: true,
		opacity: .8
	});
	const pillar = new THREE.Mesh(new THREE.CylinderGeometry(.22, .95, 2.9, 10, 1, true), pillarMat);
	pillar.position.y = 1.45;
	group.add(pillar);
	const coreMat = new THREE.MeshBasicMaterial({
		color: 0xffc04a,
		transparent: true,
		opacity: .9
	});
	const core = new THREE.Mesh(new THREE.CylinderGeometry(.1, .5, 2.5, 8, 1, true), coreMat);
	core.position.y = 1.25;
	group.add(core);
	// 足元の焦げた光の輪
	const ringMat = new THREE.MeshBasicMaterial({
		color: 0xff7a22,
		transparent: true,
		opacity: .55,
		side: THREE.DoubleSide
	});
	const ring = markBattleTransient(new THREE.Mesh(new THREE.RingGeometry(.3, .62, 28), ringMat));
	ring.rotation.x = -Math.PI / 2;
	ring.position.y = .05;
	group.add(ring);
	// 飛び散る火の粉
	const burstMat = new THREE.MeshBasicMaterial({
		color: 0xffa030,
		transparent: true,
		opacity: .95
	});
	const burstCount = awakened ? 40 : 26;
	const burst = [];
	for (let i = 0; i < burstCount; i++) {
		const p = new THREE.Mesh(new THREE.OctahedronGeometry(.05 + Math.random() * .04), burstMat);
		const a = Math.random() * Math.PI * 2;
		const r = Math.random() * .4;
		p.position.set(Math.cos(a) * r, .3 + Math.random() * .8, Math.sin(a) * r);
		p.userData.vel = {
			x: Math.cos(a) * (.6 + Math.random() * 1.1),
			y: 2.2 + Math.random() * 1.8,
			z: Math.sin(a) * (.6 + Math.random() * 1.1)
		};
		group.add(p);
		burst.push(p);
	}
	bScene.add(group);
	if (typeof SFX !== "undefined" && typeof SFX.elementCast === "function" && !(window.battleCinematic && window.battleCinematic.active)) {
		try {
			SFX.elementCast("fire");
		} catch (e) {}
	}
	const start = battleNow();
	const battleAtEruption = window.battleState;
	let prevEruptionAt = start;
	(function animateEruption() {
		const eruptionNow = battleNow();
		const stepSec = battleFxStepSeconds(prevEruptionAt, eruptionNow);
		prevEruptionAt = eruptionNow;
		const t = (eruptionNow - start) / duration;
		if (t >= 1 || battleAtEruption && window.battleState !== battleAtEruption) {
			disposeBattleTransientNode(group);
			return;
		}
		// 火柱: 最初に一気に伸びて、後半は細りながら消える
		const grow = Math.min(1, t / .22);
		const fade = t > .45 ? Math.max(0, 1 - (t - .45) / .55) : 1;
		const flick = .9 + .18 * Math.sin(t * 40);
		pillar.scale.set(flick * (.7 + grow * .5), grow, flick * (.7 + grow * .5));
		core.scale.set(flick, grow, flick);
		pillarMat.opacity = .8 * fade;
		coreMat.opacity = .9 * fade;
		const ringScale = 1 + t * (awakened ? 3.6 : 2.8);
		ring.scale.set(ringScale, ringScale, 1);
		ringMat.opacity = .55 * (1 - t);
		burstMat.opacity = .95 * (1 - t * t);
		burst.forEach((p) => {
			p.position.x += p.userData.vel.x * stepSec;
			p.position.y += p.userData.vel.y * stepSec;
			p.position.z += p.userData.vel.z * stepSec;
			p.userData.vel.y -= .09 * stepSec * 60;
			p.rotation.x += .25 * stepSec * 60;
			p.rotation.y += .2 * stepSec * 60;
		});
		requestAnimationFrame(animateEruption);
	})();
}
window.spawnEmberEruptionFX = spawnEmberEruptionFX;
/** 2026/12/29 kani決定「第二形態アニメーションは組み込んでいい」:
*  苦しみながら周りの食べ物がカビて集まってくる表現をゲーム内演出で出す。
*  動画v3(5.8MB/16.5秒)は会話・雄叫び・BGMが二重化し、snapshot pushも
*  UTF-8のみで載せられないため不採用。既存の食べ物GLBをその場で読み込み、
*  カビ色に染めながら螺旋で菌王へ吸い込ませる。読み込み失敗時は
*  何も出さず現行の胞子演出だけで続ける(フォールバック)。数値不変。 */
function spawnMoldFoodGatherFX(mesh, durationMs) {
	const bScene = window.battleScene;
	if (!mesh || !bScene || typeof THREE === "undefined" || typeof THREE.GLTFLoader !== "function") return;
	const foods = [
		"bread",
		"sushi-nigiri",
		"dorayaki",
		"taiyaki",
		"dango",
		"corn",
		"takoyaki",
		"castella"
	];
	const group = markBattleTransient(new THREE.Group());
	group.position.copy(mesh.position);
	bScene.add(group);
	const items = [];
	const loader = new THREE.GLTFLoader();
	foods.forEach((name, i) => {
		try {
			loader.load(`images/models/food-glb/${name}.glb`, (gltf) => {
				try {
					if (!gltf || !gltf.scene || !group.parent) return;
					const obj = gltf.scene;
					const box = new THREE.Box3().setFromObject(obj);
					const size = new THREE.Vector3();
					box.getSize(size);
					const center = new THREE.Vector3();
					box.getCenter(center);
					const sc = .72 / Math.max(.001, size.y);
					obj.scale.setScalar(sc);
					obj.position.set(-center.x * sc, -center.y * sc, -center.z * sc);
					const holder = new THREE.Group();
					holder.add(obj);
					const mats = [];
					obj.traverse((n) => {
						if (n.isMesh && n.material) {
							n.material = n.material.clone();
							if (n.material.color) n.material.userData.baseColor = n.material.color.clone();
							if (n.material.emissive) mats.push(n.material);
						}
					});
					group.add(holder);
					items.push({
						holder,
						mats,
						angle: i / foods.length * Math.PI * 2,
						delay: i * .06
					});
				} catch (err) {}
			}, undefined, () => {/* 読み込み失敗はフォールバック(胞子演出のみ) */});
		} catch (err) {}
	});
	const start = battleNow();
	const battleAtStart = window.battleState;
	(function animateGather() {
		const t = (battleNow() - start) / Math.max(1, durationMs);
		if (t >= 1 || battleAtStart && window.battleState !== battleAtStart) {
			disposeBattleTransientNode(group);
			return;
		}
		items.forEach((it) => {
			const k = Math.max(0, Math.min(1, (t - it.delay) / Math.max(.01, 1 - it.delay)));
			const ease = k * k * (3 - 2 * k);
			const radius = 2.6 * (1 - ease) + .25;
			const ang = it.angle + ease * 4.2;
			it.holder.position.set(Math.cos(ang) * radius, .7 + Math.sin(ease * Math.PI) * 1.1, Math.sin(ang) * radius * .55);
			it.holder.rotation.y += .03;
			const shrink = k > .85 ? Math.max(.01, 1 - (k - .85) / .15) : 1;
			it.holder.scale.setScalar(shrink);
			// カビ色に染まる(緑の発光を強める)
			it.mats.forEach((m) => {
				try {
					m.emissive.setRGB(.01 * k, .22 * k, .01 * k);
					if (m.color && m.userData.baseColor) m.color.copy(m.userData.baseColor).lerp(new THREE.Color(4876846), .65 * k);
				} catch (err) {}
			});
		});
		requestAnimationFrame(animateGather);
	})();
}
window.spawnMoldFoodGatherFX = spawnMoldFoodGatherFX;
function updateAttackMotions() {
	// 2026/12/20 夜点検: 表を a.type で直接引くと normal が未定義になり、敵の
	// 通常攻撃でも味方側0.55で伸縮・パーツが出ていた。陣営込みキーで引く。
	const attackStrikeRatioFor = (a) => {
		if (typeof a.travelStrike === "number") return a.travelStrike;
		const key = a.type === "normal" || a.type === undefined ? a.isEnemy ? "normal_enemy" : "normal_ally" : a.type;
		return (typeof ATTACK_MOTION_STRIKE_RATIOS !== "undefined" ? ATTACK_MOTION_STRIKE_RATIOS[key] : undefined) ?? .55;
	};
	// 2026/12/16 軽量化: 更新対象の一覧は使い回しの作業用配列へ詰める。
	// 撃破完了で defeatingModels から外れる等、更新中に元の配列が変わっても
	// そのフレームの対象が飛ばないよう、従来どおり開始時点の一覧で回す。
	// 万一再入した場合は作業用配列を壊さないよう、その回だけ新規に作る。
	const self = updateAttackMotions;
	const all = self._updating ? [] : self._scratch || (self._scratch = []);
	all.length = 0;
	for (const m of allyModels) all.push(m);
	for (const m of enemyBattleModels) if (m) all.push(m);
	for (const m of defeatingModels) if (m) all.push(m);
	const reentered = !!self._updating;
	// 2026/12/29追加(kani承認・判断待ち案A最小版): 手元演出のある技
	// (一本釣り・平手・爪など専用腕モーション)の間だけ、敵名札・HPバーを
	// 薄くして手元が読めるようにする(css/style.css .hand-motion-dimming)。
	// 通常攻撃・他の技・コマンド選択中は現行どおり。数値・判定は不変。
	if (!reentered && typeof document !== "undefined") {
		const handMotionActive = all.some((m) => m && m.userData && m.userData.atkAnim && [
			"fishing",
			"slap",
			"claw",
			"dragonClaw",
			"doubleSlap"
		].includes(m.userData.atkAnim.type));
		const battleOverlayEl = document.getElementById("battle-overlay");
		if (battleOverlayEl) battleOverlayEl.classList.toggle("hand-motion-dimming", handMotionActive);
	}
	self._updating = true;
	try {
		all.forEach((mesh) => {
			if (!mesh) return;
			// 行動中の強調表示(拡大・前進)は待機・攻撃の基準へ織り込む(次フレームで消えていた)
			// loop54: 強調・対象・コマンド・溜め拡大・震えの入り切りが二値で、
			// 大きさ/位置/振幅が1フレームで跳んでいた。常駐表示として寄せる。
			// 対象拡大は待機中だけを目標にし、攻撃・被弾へ移ると着弾までに消える
			// (着弾姿勢は従来どおり)。強調は行動中も従来値へ寄せ切る。
			// 強調の倍率・前進量そのものを寄せる(1.12↔1.18倍・-0.22↔0.55の
			// 切替でも跳ばないよう、入り切りだけでなく値の変化も寄せる)
			const highlightFactor = residentBlend(mesh, "_highlightFactorValue", mesh.userData.highlighted && typeof mesh.userData.highlightFactor === "number" ? mesh.userData.highlightFactor : 1, 12, 1);
			const highlightZ = residentBlend(mesh, "_highlightZValue", mesh.userData.highlighted && typeof mesh.userData.highlightZOffset === "number" ? mesh.userData.highlightZOffset : 0, 12, 0);
			// loop8: 加算式モーション(反撃・かばう・ため開始・まねる・ボス技溜め)も
			// 非待機として扱う。含めないと待機復帰ブレンドが加算演出の開始時点で
			// 始まってしまい、終了時に腕が待機角度へ跳んでいた。
			const idleOnly = !mesh.userData.atkAnim && !mesh.userData.hitAnim && !mesh.userData.defendAnim && !mesh.userData.settleAnim && !mesh.userData.defeatAnim && !mesh.userData.fainted && !mesh.userData.enterAnim && !mesh.userData.coopAnim && !mesh.userData.victoryAnim && !mesh.userData.counterAnim && !mesh.userData.coverAnim && !mesh.userData.coverGatherAnim && !mesh.userData.chargeStartAnim && !mesh.userData.mimicAnim && !mesh.userData.bossSkillChargeAnim && !(mesh.userData.overlayMotionCount > 0) && !mesh.userData.sakuramochiBuffMotionActive;
			// loop18: 本体モーション無しで加算式だけの間は待機の絶対値書きを成立させる
			mesh.userData._additiveOnlyThisFrame = !idleOnly && !mesh.userData.atkAnim && !mesh.userData.hitAnim && !mesh.userData.defendAnim && !mesh.userData.settleAnim && !mesh.userData.defeatAnim && !mesh.userData.fainted && !mesh.userData.enterAnim && !mesh.userData.coopAnim && !mesh.userData.victoryAnim && !(mesh.userData.overlayMotionCount > 0) && !mesh.userData.sakuramochiBuffMotionActive;
			if (!idleOnly && typeof markNonIdleForReturnBlend === "function") markNonIdleForReturnBlend(mesh);
			const targetBlend = residentBlend(mesh, "_targetBlend", mesh.userData.isTargeted && idleOnly ? 1 : 0, 12);
			const commandBlend = residentBlend(mesh, "_commandBlend", mesh.userData.isCommandActive ? 1 : 0, 12);
			const chargeFactor = residentBlend(mesh, "_chargeFactor", typeof mesh.userData.chargeScale === "number" && mesh.userData.chargeScale > 0 ? mesh.userData.chargeScale : 1, 18, 1);
			residentBlend(mesh, "_chargeTrembleBlend", mesh.userData.chargeTremble ? 1 : 0, 10);
			const residentFactor = highlightFactor * (1 + .06 * targetBlend) * chargeFactor;
			mesh.userData._residentScaleFactor = residentFactor;
			const residentZOffset = highlightZ - .14 * commandBlend;
			mesh.userData._residentZOffset = residentZOffset;
			const baseScale = (mesh.userData.baseScale || 1) * residentFactor;
			const bx = mesh.userData.baseX !== undefined ? mesh.userData.baseX : mesh.position.x;
			const bz = (mesh.userData.baseZ !== undefined ? mesh.userData.baseZ : mesh.position.z) + residentZOffset;
			// 待機のずれは毎フレーム記録し直す(待機以外では null = 盾は本体に付いていく)
			mesh.userData._shieldIdleDeviation = null;
			// 2026/12/14 夜間点検: 撃破・ひんし中は早期returnでため光・構え盾の終了判定が
			// 走らず残っていた。倒れたら重ね演出を消し、桜餅のパーツも戻す。
			if (mesh.userData.defeatAnim || mesh.userData.fainted) {
				// 連携中に倒れたら突撃位置・高さで固まらず、定位置のひんし姿勢へ移す
				if (mesh.userData.coopAnim && typeof finishCoopAllyMesh === "function") finishCoopAllyMesh(mesh);
				if (mesh.userData.chargeGlow) setChargeGlow(mesh, false);
				if (mesh.userData.stanceGlow) setStanceGlow(mesh, null);
				if (mesh.userData.coverAnim) delete mesh.userData.coverAnim;
				if (mesh.userData.coverGatherAnim) delete mesh.userData.coverGatherAnim;
				if (mesh.userData.isSakuramochi && !mesh.userData.sakuramochiDownResetDone) {
					mesh.userData.sakuramochiDownResetDone = true;
					resetSakuramochiParts(mesh);
					if (typeof mesh.userData.setExpression === "function") mesh.userData.setExpression("sad");
				}
			} else if (mesh.userData.sakuramochiDownResetDone) {
				mesh.userData.sakuramochiDownResetDone = false;
			}
			// 2026/09/03 追加: 撃破の消滅演出(縮小+フェード)。終わったらonCompleteで片付ける。
			if (mesh.userData.defeatAnim) {
				const da = mesh.userData.defeatAnim;
				const t = Math.min(1, (battleNow() - da.start) / da.duration);
				if (da.bossFall) {
					// 2026/12/16 追加(ユーザー指定): ボスは回転縮小にしない。
					// hold=最後のセリフの間よろけながら立つ / fall=倒れる→姿が消える→黒い靄。
					// 大きさは基準倍率のまま、向き(rotation.y)も基準のまま保つ。
					// 倒れる動きは手応えとして残す。着地の画面ゆれだけが
					// getScreenShakeScale 経由で reduced-motion / ゆれ設定に連動する。
					const reduced = false;
					const baseY = typeof mesh.userData.baseY === "number" ? mesh.userData.baseY : 0;
					// loop8: 踏み込み中に倒れたボスが定位置・基準向きへ瞬間移動していた。
					// 開始位置・向きを420msで定位置・基準向きへ吸収する(演出時間は不変)。
					const absorbT = Math.min(1, (battleNow() - (da.holdStart || da.start)) / 420);
					const absorbE = 1 - Math.pow(1 - absorbT, 2);
					const baseRotY = mesh.userData.baseRotationY ?? 0;
					const startRotY = typeof da.startRotY === "number" ? da.startRotY : baseRotY;
					let rotDelta = baseRotY - startRotY;
					while (rotDelta > Math.PI) rotDelta -= Math.PI * 2;
					while (rotDelta < -Math.PI) rotDelta += Math.PI * 2;
					mesh.rotation.y = startRotY + rotDelta * absorbE;
					mesh.position.x = (typeof da.startX === "number" ? da.startX : bx) + (bx - (typeof da.startX === "number" ? da.startX : bx)) * absorbE;
					mesh.position.z = (typeof da.startZ === "number" ? da.startZ : bz) + (bz - (typeof da.startZ === "number" ? da.startZ : bz)) * absorbE;
					applyPartPoseReturn(mesh, da.partStart, absorbE);
					if (da.phase === "hold") {
						const holdElapsed = battleNow() - (da.holdStart || da.start);
						if (!da.claimed && holdElapsed >= BOSS_DEFEAT_FALL_MOTION.holdAutoMs) {
							// 会話の受け皿がないボス(衛兵・EX等)は自動で倒れ始める
							da.phase = "fall";
							da.start = battleNow();
						} else {
							const hp = bossDefeatHoldPoseAt(holdElapsed, reduced);
							mesh.rotation.x = hp.rotX;
							mesh.rotation.z = hp.rotZ;
							mesh.position.y = baseY + hp.y;
							mesh.scale.set(baseScale, baseScale, baseScale);
							(da.matState || []).forEach((s) => {
								s.m.opacity = s.opacity;
							});
							return;
						}
					}
					const elapsed = battleNow() - da.start;
					const pose = bossDefeatFallPoseAt(elapsed, reduced);
					const groundBlend = Math.min(1, elapsed / BOSS_DEFEAT_FALL_MOTION.impactMs);
					mesh.rotation.x = pose.rotX;
					mesh.rotation.z = pose.rotZ;
					mesh.position.y = baseY * (1 - groundBlend) + pose.y;
					mesh.scale.set(baseScale * pose.scale, baseScale * pose.scale, baseScale * pose.scale);
					(da.matState || []).forEach((s) => {
						s.m.opacity = s.opacity * pose.opacity;
					});
					if (pose.phase === "lie" && !da.impactDone) {
						da.impactDone = true;
						triggerCameraShake(da.giantCollapse ? .22 : .12);
						try {
							spawnImpactDust(mesh, da.giantCollapse ? 2.4 : 1.2);
						} catch (err) {}
					}
					if (pose.mistOpacity > 0) {
						if (!da.mistGroup) da.mistGroup = spawnBossDefeatMist(mesh);
						const mist = da.mistGroup;
						if (mist) {
							mist.visible = true;
							mist.scale.set(pose.mistScale, pose.mistScale, pose.mistScale);
							mist.position.y = pose.mistRise;
							mist.traverse((o) => {
								if (o.material && typeof o.material.opacity === "number") {
									o.material.opacity = pose.mistOpacity * (o.userData.mistOpacityFactor || 1);
								}
							});
						}
					}
					if (elapsed >= BOSS_DEFEAT_FALL_MOTION.fallMs) {
						disposeBossDefeatMist(da);
						delete mesh.userData.defeatAnim;
						const idx = defeatingModels.indexOf(mesh);
						if (idx !== -1) defeatingModels.splice(idx, 1);
						if (typeof da.onComplete === "function") da.onComplete();
						if (typeof da.fallDone === "function") da.fallDone();
					}
					return;
				}
				if (da.giantCollapse) {
					// 2026/12/03 追加: おにぎりロード専用の撃破モーション(2000ms)。
					// 前半(〜0.45)で横へゆっくり傾きながら沈み始め、地面に崩れた瞬間(0.45)に
					// 小さい揺れ+土煙。後半はさらに沈み(合計-2.4 = 身長4.3の約56%)ながら薄れて消える。
					// 回転(y)はしない(巨体が回ると間抜けに見えるため)。
					applyPartPoseReturn(mesh, da.partStart, 1 - Math.pow(1 - Math.min(1, t * da.duration / 420), 2));
					const tiltT = Math.min(1, t / .45);
					const tiltE = 1 - Math.pow(1 - tiltT, 2);
					const sink = t < .45 ? t / .45 * .5 : .5 + (t - .45) / .55 * 1.9;
					mesh.rotation.z = .42 * tiltE;
					mesh.rotation.x = .1 * tiltE;
					mesh.position.y = -sink;
					const gs = baseScale * (1 - .18 * t);
					mesh.scale.set(gs, gs, gs);
					// 元の不透明度から比例で落とす(半透明パーツを一度不透明に戻さない)
					(da.matState || (da.mats || []).map((m) => ({
						m,
						opacity: 1
					}))).forEach((s) => {
						s.m.opacity = s.opacity * (1 - Math.max(0, (t - .35) / .65));
					});
					if (t >= .45 && !da.impactDone) {
						da.impactDone = true;
						triggerCameraShake(.22);
						try {
							spawnImpactDust(mesh, 2.4);
						} catch (err) {}
					}
					if (t >= 1) {
						delete mesh.userData.defeatAnim;
						const idx = defeatingModels.indexOf(mesh);
						if (idx !== -1) defeatingModels.splice(idx, 1);
						if (typeof da.onComplete === "function") da.onComplete();
					}
					return;
				}
				const s = baseScale * (1 - t);
				applyPartPoseReturn(mesh, da.partStart, 1 - Math.pow(1 - t, 2));
				// 2026/12/19 追加: Sketchfab素材6体は倒れ方もそれぞれ変える
				// (480msの長さは不変。スイカバー=後ろへ倒れて潰れる/抹茶アイス=
				// 溶けて広がる/どら焼き=皿ごと横へ滑って回る/カステラ=横へ転がる/
				// たい焼き=きりもみ/団子=串ごと回る)。
				const defeatName = mesh.userData.characterMotionProfile && mesh.userData.characterMotionProfile.name;
				if (defeatName === "しゃりしゃりスイカバー" || defeatName === "抹茶アイス侍" || defeatName === "どら焼き職人" || defeatName === "ふわふわカステラ" || defeatName === "たい焼き忍者" || defeatName === "特上たい焼き忍者" || defeatName === "はなみ団子三兄弟" || defeatName === "三色はなみ団子三兄弟" || defeatName === "ぷちぷちとうもろこし" || defeatName === "もりもりブロッコリー" || defeatName === "ねこバナナ" || defeatName === "にんじんナイト") {
					const e = 1 - Math.pow(1 - t, 2);
					if (defeatName === "しゃりしゃりスイカバー") {
						mesh.rotation.x = -1.25 * e;
						mesh.position.y = .45 * Math.sin(t * Math.PI);
						mesh.scale.set(s * (1 + t * .35), s * (1 - t * .45), s * (1 + t * .35));
					} else if (defeatName === "抹茶アイス侍") {
						mesh.rotation.z = Math.sin(t * Math.PI * 3) * .18 * (1 - t);
						mesh.scale.set(s * (1 + t * .9), s * (1 - t * .85), s * (1 + t * .9));
					} else if (defeatName === "どら焼き職人") {
						mesh.rotation.y = (mesh.userData.baseRotationY ?? 0) + t * Math.PI * 2;
						mesh.position.x = bx + Math.sin(t * Math.PI) * .5;
						mesh.position.y = .18 * Math.sin(t * Math.PI);
						mesh.scale.set(s, s * (1 - t * .5), s);
					} else if (defeatName === "ふわふわカステラ") {
						mesh.rotation.z = 1.35 * e;
						mesh.position.x = bx + e * .55;
						mesh.scale.set(s * (1 - t * .2), s, s);
					} else if (defeatName === "ぷちぷちとうもろこし") {
						// 粒がはじけて跳ねながら横倒しになる
						mesh.rotation.z = 1.5 * e;
						mesh.position.y = .5 * Math.abs(Math.sin(t * Math.PI * 3)) * (1 - t);
						mesh.scale.set(s, s, s);
					} else if (defeatName === "もりもりブロッコリー") {
						// 揺れながら後ろへ倒れる
						mesh.rotation.x = -1.3 * e;
						mesh.rotation.z = Math.sin(t * Math.PI * 4) * .15 * (1 - t);
						mesh.scale.set(s, s, s);
					} else if (defeatName === "ねこバナナ") {
						// ねこのように回って着地し、丸くなる
						mesh.rotation.y = (mesh.userData.baseRotationY ?? 0) + t * Math.PI * 3;
						mesh.position.y = .55 * Math.sin(t * Math.PI);
						mesh.scale.set(s * (1 + t * .2), s * (1 - t * .35), s * (1 + t * .2));
					} else if (defeatName === "にんじんナイト") {
						// 槍を落とすように前へ倒れる
						mesh.rotation.x = 1.35 * e;
						mesh.position.z = bz + Math.sin(t * Math.PI) * .3;
						mesh.scale.set(s, s, s);
					} else if (defeatName === "たい焼き忍者" || defeatName === "特上たい焼き忍者") {
						mesh.rotation.y = (mesh.userData.baseRotationY ?? 0) + t * Math.PI * 5;
						mesh.rotation.z = Math.sin(t * Math.PI * 4) * .5 * (1 - t);
						mesh.position.y = .65 * Math.sin(t * Math.PI);
						mesh.scale.set(s, s, s);
					} else {
						mesh.rotation.y = (mesh.userData.baseRotationY ?? 0) + t * Math.PI * 4;
						mesh.rotation.x = Math.sin(t * Math.PI * 2) * .4 * (1 - t);
						mesh.position.y = .4 * Math.sin(t * Math.PI);
						mesh.scale.set(s, s, s);
					}
					(da.matState || (da.mats || []).map((m) => ({
						m,
						opacity: 1
					}))).forEach((st) => {
						st.m.opacity = st.opacity * (1 - t);
					});
					if (t >= 1) {
						delete mesh.userData.defeatAnim;
						const idx = defeatingModels.indexOf(mesh);
						if (idx !== -1) defeatingModels.splice(idx, 1);
						if (typeof da.onComplete === "function") da.onComplete();
					}
					return;
				}
				// 2026/12/09 追加: 倒れ方もキャラごとに変える(回る向き・跳ね・潰れ)
				const defeatProfile = mesh.userData.characterMotionProfile || null;
				const defeatSpin = defeatProfile && defeatProfile.spinDir === -1 ? -1 : 1;
				if (defeatProfile && (defeatProfile.flavor === "squash" || defeatProfile.flavor === "stretch")) {
					mesh.scale.set(s * (1 + t * .5), s * (1 - t * .6), s * (1 + t * .5));
				} else if (defeatProfile && defeatProfile.flavor === "glide") {
					mesh.scale.set(s, s, s);
					mesh.position.y = .6 * Math.sin(t * Math.PI);
				} else {
					mesh.scale.set(s, s, s);
					mesh.position.y = .35 * Math.sin(t * Math.PI);
				}
				// 回転は時間で決める(フレームごとに足すとフレームレートで速さが変わる)
				mesh.rotation.y = (mesh.userData.baseRotationY ?? (allyModels.includes(mesh) ? Math.PI : 0)) + t * Math.PI * 3 * defeatSpin * (defeatProfile && typeof defeatProfile.fxSpeed === "number" ? defeatProfile.fxSpeed : 1);
				if (defeatProfile && defeatProfile.flavor === "tremble") mesh.rotation.z = Math.sin(t * Math.PI * 10) * .08 * (1 - t);
				// 元の不透明度から比例で落とす(半透明パーツを一度不透明に戻さない)
				(da.matState || (da.mats || []).map((m) => ({
					m,
					opacity: 1
				}))).forEach((s) => {
					s.m.opacity = s.opacity * (1 - t);
				});
				if (t >= 1) {
					delete mesh.userData.defeatAnim;
					const idx = defeatingModels.indexOf(mesh);
					if (idx !== -1) defeatingModels.splice(idx, 1);
					if (typeof da.onComplete === "function") da.onComplete();
				}
				return;
			}
			// 2026/09/03 追加: ひんし状態。faintAnim(遷移中)以外は静止させ、通常のブレス等は行わない。
			// 2026/09/16 修正: 不透明度の着地点が0.45(中途半端に見える状態)だったため、
			// 沈み込み+傾きと合わさって「半透明の幽霊が戦場に居座り続ける」ように見えてしまい、
			// 「気持ち悪い」との指摘を受けた。0.15まで下げ、ほぼ見えない状態に寄せる
			// (仲間が誰か分かる最低限の輪郭だけは残す)。
			if (mesh.userData.fainted) {
				if (mesh.userData.faintAnim) {
					const fa = mesh.userData.faintAnim;
					const t = Math.min(1, (battleNow() - fa.start) / fa.duration);
					const ease = 1 - Math.pow(1 - t, 2);
					// loop9: 500ms遷移でパーツ・腕脚を基準へ(主人公は素材クリップが動かす)
					// 2026/12/29横展開修正: タケオGLBも down クリップが倒れる動きを持つため、
					// 主人公GLBと同じく外側の沈み・傾き・パーツ戻しを足さない(二重傾き防止。透明化は残す)
					const clipDownPose = !!(mesh.userData.isBlockyHero || mesh.userData.isTakeoGlb);
					if (!clipDownPose) applyPartPoseReturn(mesh, fa.partStart, ease);
					// 3Dモデルの主人公は、倒れる動き(素材)が体を寝かせるので、沈み込みと傾きは足さない(透明化だけ)
					// 2026/12/09 追加: それ以外のキャラは、倒れる向き・沈み方をキャラごとに変える
					if (!clipDownPose) {
						const faintProfile = mesh.userData.characterMotionProfile || null;
						const faintSpin = faintProfile && faintProfile.spinDir === -1 ? -1 : 1;
						const faintEndY = -.16 * (faintProfile && typeof faintProfile.hitAmp === "number" ? faintProfile.hitAmp : 1);
						mesh.position.y = (fa.startY || 0) + (faintEndY - (fa.startY || 0)) * ease;
						mesh.rotation.x = .3 * ease;
						mesh.rotation.z = .22 * ease * faintSpin;
						if (faintProfile && (faintProfile.flavor === "spinTwirl" || faintProfile.flavor === "corkscrew")) {
							mesh.rotation.y = (mesh.userData.baseRotationY ?? Math.PI) + ease * Math.PI * faintSpin;
						} else if (typeof fa.startRotY === "number") {
							mesh.rotation.y = fa.startRotY + ((mesh.userData.baseRotationY ?? Math.PI) - fa.startRotY) * ease;
						}
					} else if (typeof fa.startRotY === "number") {
						mesh.rotation.y = fa.startRotY + ((mesh.userData.baseRotationY ?? Math.PI) - fa.startRotY) * ease;
					}
					// 踏み込み位置・伸縮した大きさを500msで定位置・基準大きさへ吸収する
					if (typeof fa.startX === "number") mesh.position.x = fa.startX + (bx - fa.startX) * ease;
					if (typeof fa.startZ === "number") mesh.position.z = fa.startZ + (bz - fa.startZ) * ease;
					if (typeof fa.startScale === "number" && fa.startScale > 0) {
						const faintScale = fa.startScale + (baseScale - fa.startScale) * ease;
						mesh.scale.set(faintScale, faintScale, faintScale);
					}
					const faintFrom = typeof fa.startFactor === "number" ? fa.startFactor : 1;
					(mesh.userData.faintMatState || []).forEach((s) => {
						s.m.opacity = s.opacity * (faintFrom - (faintFrom - .15) * ease);
					});
					if (t >= 1) delete mesh.userData.faintAnim;
				}
				return;
			}
			// Entrance animation
			if (mesh.userData.enterAnim) {
				const ea = mesh.userData.enterAnim;
				const t = Math.min(1, (battleNow() - ea.start) / ea.duration);
				const ease = 1 - Math.pow(1 - t, 3);
				const s = (ea.from + (ea.to - ea.from) * ease) * residentFactor;
				mesh.scale.set(s, s, s);
				// 2026/12/09 追加: 入場の仕方もキャラごとに変える(回りながら・跳びながら・浮きながら)
				const enterProfile = mesh.userData.characterMotionProfile || null;
				if (enterProfile && t < 1) {
					const enterEnv = Math.sin(t * Math.PI);
					const enterSpin = enterProfile.spinDir === -1 ? -1 : 1;
					if (enterProfile.flavor === "spinTwirl" || enterProfile.flavor === "corkscrew" || enterProfile.flavor === "orbit") {
						mesh.rotation.y = (mesh.userData.baseRotationY ?? 0) + (1 - t) * Math.PI * 2 * enterSpin;
					} else if (enterProfile.flavor === "doubleHop" || enterProfile.flavor === "stompSteps") {
						mesh.position.y = Math.abs(Math.sin(t * Math.PI * 2)) * .3 * enterEnv;
					} else if (enterProfile.flavor === "glide" || enterProfile.flavor === "riseTwist") {
						mesh.position.y = enterEnv * .35;
						mesh.rotation.z = Math.sin(t * Math.PI * 2) * .08 * enterSpin;
					} else if (enterProfile.flavor === "squash" || enterProfile.flavor === "stretch") {
						mesh.scale.set(s * (1 + enterEnv * .12), s * (1 - enterEnv * .1), s * (1 + enterEnv * .12));
					}
				}
				if (t >= 1) {
					mesh.scale.set(ea.to * residentFactor, ea.to * residentFactor, ea.to * residentFactor);
					mesh.position.y = 0;
					mesh.rotation.y = mesh.userData.baseRotationY ?? 0;
					mesh.rotation.z = 0;
					delete mesh.userData.enterAnim;
				}
				return;
			}
			// 2026/10/14 追加: 栄養つき総攻撃の連携攻撃(battle-coop.ts)。位置・向き・大きさを演出の計算どおりに
			// 動かすので、他の動き(通常の攻撃モーションなど)は止めて、この味方はここで終わりにする。
			if (mesh.userData.coopAnim) {
				if (typeof window.applyCoopAllyPose === "function") window.applyCoopAllyPose(mesh);
				// 2026/12/15 夜間点検: 連携中も構え盾・ため光だけは本人へ追従させる
				if (typeof updateChargeGlowForMesh === "function") updateChargeGlowForMesh(mesh);
				if (typeof updateStanceGlowForMesh === "function") updateStanceGlowForMesh(mesh);
				return;
			}
			// 2026/10/20 追加: 勝利ポーズ(全員がカメラへ振り返り、ジャンプして腕を上げる)
			if (mesh.userData.victoryAnim) {
				applyVictoryPose(mesh);
				if (typeof updateChargeGlowForMesh === "function") updateChargeGlowForMesh(mesh);
				if (typeof updateStanceGlowForMesh === "function") updateStanceGlowForMesh(mesh);
				return;
			}
			if (mesh.userData.atkAnim) {
				const a = mesh.userData.atkAnim;
				const rawT = Math.min(1, (battleNow() - a.start) / a.duration);
				// 2026/12/21: timingType(攻撃時間・着弾を決める従来の動き)と見た目の
				// 動き(a.type)が違うとき、見た目の当たる瞬間がダメージ時刻へ合うよう
				// 姿勢の時間を寄せる。全体の長さと着弾時刻は従来どおり。
				let t = rawT;
				if (a.timingType && a.timingType !== a.type) {
					const ratioOf = (m) => {
						const key = m === "normal" || m === undefined ? a.isEnemy ? "normal_enemy" : "normal_ally" : m;
						const multi = ATTACK_MOTION_MULTI_STRIKE_RATIOS[key];
						if (Array.isArray(multi) && multi.length) return multi[multi.length - 1];
						return ATTACK_MOTION_STRIKE_RATIOS[key] ?? .5;
					};
					const timingStrike = Math.min(.95, Math.max(.05, ratioOf(a.timingType)));
					const visualStrike = Math.min(.95, Math.max(.05, ratioOf(a.type)));
					t = rawT < timingStrike ? rawT / timingStrike * visualStrike : visualStrike + (rawT - timingStrike) / Math.max(.01, 1 - timingStrike) * (1 - visualStrike);
				}
				// 2026/12/09 修正: 大きさ・高さ・傾きは毎フレーム基準へ戻してから各モーションが決める。
				// 戻さないと、基準を決め直さないモーション(転がり等)で味付けの伸縮が毎フレーム積み上がり、
				// フレームレートで見え方が変わってしまう(全キャラ数値点検で発見)
				mesh.scale.set(baseScale, baseScale, baseScale);
				mesh.position.y = 0;
				mesh.rotation.x = 0;
				mesh.rotation.z = 0;
				// 向きも基準へ戻す(味付けのひねりが終わりに少し残るのを防ぐ。各モーションは絶対値で決め直す)
				mesh.rotation.y = mesh.userData.baseRotationY ?? (enemyBattleModels.includes(mesh) ? 0 : Math.PI);
				// loop51: 本体モーションの場面境界(溜め→繰り出し等)で大きさ・位置・
				// 傾きが1フレームで跳んでいた分を、境界の姿勢から着弾までに消える
				// 包絡でつなぐ。境界時刻t0で1、t0+width(原則=着弾)で0になるため
				// 着弾の姿勢・時刻・数値は従来どおり。
				const phaseBlend = (t0, width) => {
					const bp = Math.min(1, Math.max(0, (t - t0) / Math.max(.01, width)));
					return (1 - bp) * (1 - bp);
				};
				// ラスボスだけ横sin成分を0にする(triggerAttackMotion の noLateralSway)
				const lateralSway = a.noLateralSway ? 0 : 1;
				// 2026/12/16 追加(loop13): 逃走専用。手前へ振り向いて走り去り、戻らない。
				// 攻撃の腕振り・属性FX・味付け・パーツ振りは重ねない。終わっても
				// atkAnim を残して最終位置を保持する(消すと待機が定位置へ跳ね戻す。
				// 戦闘終了の片付けで atkAnim ごと消える)。
				if (a.type === "flee") {
					const pose = fleeMotionPose(t);
					const fleeBaseY = mesh.userData.baseRotationY ?? Math.PI;
					mesh.rotation.y = fleeBaseY + Math.PI * pose.turn;
					mesh.position.x = a.baseX + a.dir.x * pose.dist;
					mesh.position.z = a.baseZ + a.dir.z * pose.dist;
					mesh.position.y = pose.bob;
					mesh.rotation.x = pose.lean;
					// 主人公は歩行クリップが手足を動かすので手動スイングは重ねない
					if (!mesh.userData.isBlockyHero) {
						if (mesh.userData.armL && mesh.userData.armR) {
							mesh.userData.armL.rotation.x = pose.step * .7;
							mesh.userData.armR.rotation.x = -pose.step * .7;
						}
						if (mesh.userData.legL && mesh.userData.legR) {
							mesh.userData.legL.rotation.x = -pose.step * .8;
							mesh.userData.legR.rotation.x = pose.step * .8;
						}
					}
					if (t >= 1 && !a.fleeDone) {
						a.fleeDone = true;
						if (mesh.userData.armL) mesh.userData.armL.rotation.x = 0;
						if (mesh.userData.armR) mesh.userData.armR.rotation.x = 0;
						if (mesh.userData.legL) mesh.userData.legL.rotation.x = 0;
						if (mesh.userData.legR) mesh.userData.legR.rotation.x = 0;
						if (mesh.userData.isBlockyHero && typeof window.playBlockyHeroClip === "function") {
							window.playBlockyHeroClip(mesh, "idle", { loop: true });
						}
					}
					// loop9: 上書きブレンド(逃走でも現在姿勢から寄せる)
					if (a.overwriteBlend && applyPoseBlendFrom(mesh, a.overwriteBlend, 200)) delete a.overwriteBlend;
					if (typeof updateChargeGlowForMesh === "function") updateChargeGlowForMesh(mesh);
					if (typeof updateStanceGlowForMesh === "function") updateStanceGlowForMesh(mesh);
					return;
				}
				if (!a.attackSfxPlayed && rawT >= getAttackMotionSoundRatio(a.timingType || a.type, a.isEnemy)) {
					a.attackSfxPlayed = true;
					if (typeof SFX !== "undefined" && typeof SFX.attack === "function" && (!(window.battleCinematic && window.battleCinematic.active) || a.bossUltimate)) {
						SFX.attack(a.type);
					}
				}
				// 手足があるモデルなら腕の演出も少し入れる（振りかぶる・振り下ろすなど）
				if (mesh.userData.armL) {
					try {
						// 基本的なスイング量
						const swing = Math.sin(t * Math.PI);
						if (a.type === "spin") {
							mesh.userData.armL.rotation.x = -swing * 1.1;
							mesh.userData.armR.rotation.x = swing * 1.1;
						} else if (a.type === "jump" || a.type === "dragonRoar") {
							mesh.userData.armR.rotation.x = -swing * 1;
							mesh.userData.armL.rotation.x = -swing * .5;
						} else if (a.type === "bodyslam") {
							// のしかかりは両腕を突き出すように
							// loop52: 腕の突き出し(x-0.6・z±0.25)が終わりまで残り、基準へ跳んでいた。
							// 着弾(0.65)までは従来どおり保持し、戻り(0.70〜1)で消す。
							const phase = t < .35 ? t / .35 : t < .7 ? 1 : Math.max(0, 1 - (t - .7) / .3);
							mesh.userData.armL.rotation.x = -.6 * phase;
							mesh.userData.armR.rotation.x = -.6 * phase;
							// 少し外側にも広げる
							mesh.userData.armL.rotation.z = -.25 * phase;
							mesh.userData.armR.rotation.z = .25 * phase;
						} else if (a.type === "bolt") {
							// 2026/11/19 追加: 弾を撃つ前に両腕を上げて光を抱え、撃つ瞬間に前へ突き出す
							const launch = BOLT_MOTION.launch;
							const up = t < launch ? 1 - Math.pow(1 - t / launch, 2) : Math.max(0, 1 - (t - launch) / .22);
							const thrust = t >= launch && t < launch + .12 ? Math.sin((t - launch) / .12 * Math.PI) * .6 : 0;
							mesh.userData.armL.rotation.x = -(1.25 * up) + thrust;
							mesh.userData.armR.rotation.x = -(1.25 * up) + thrust;
							mesh.userData.armL.rotation.z = -.35 * up;
							mesh.userData.armR.rotation.z = .35 * up;
						} else {
							// normal / default: 新しい「溜め→リリース」のタイミングに合わせて
							// 振りかぶってから一気に力強く振り下ろす動きにする
							const windupEnd = .28;
							const releaseEnd = .55;
							let armSwing;
							if (t < windupEnd) {
								armSwing = -(t / windupEnd) * .65;
							} else if (t < releaseEnd) {
								const tp = (t - windupEnd) / (releaseEnd - windupEnd);
								armSwing = -.65 + (1 - Math.pow(1 - tp, 3)) * 1.75;
							} else {
								const tp = (t - releaseEnd) / (1 - releaseEnd);
								armSwing = 1.1 * (1 - tp);
							}
							mesh.userData.armR.rotation.x = -armSwing * 1.1;
							mesh.userData.armL.rotation.x = -armSwing * .55;
						}
						// 属性ごとの追加ポーズ (例: 火はより大きく振りかぶる、水はためて跳ぶ)
						if (a.meta && a.meta.element) {
							const el = a.meta.element;
							if (el === "fire") {
								// 火属性は腕をより大きく振りかぶらせる
								mesh.userData.armR.rotation.x *= 1.25;
								mesh.userData.armL.rotation.x *= 1.15;
							} else if (el === "water") {
								// 水属性は両腕を抱えるようにためてから跳ぶ
								mesh.userData.armL.rotation.x -= Math.sin(t * Math.PI) * .12;
								mesh.userData.armR.rotation.x -= Math.sin(t * Math.PI) * .12;
							} else if (el === "nature") {
								// 腕zは毎フレーム加算すると蓄積するため、差分だけ控えて後段で重ねる
								const natureArmZ = Math.sin(t * Math.PI) * .06;
								a._armFlavorDelta = {
									...a._armFlavorDelta || {},
									lz: (a._armFlavorDelta && a._armFlavorDelta.lz || 0) + natureArmZ,
									rz: (a._armFlavorDelta && a._armFlavorDelta.rz || 0) - natureArmZ
								};
							}
						}
						// 2026/11/26: ボス必殺技は武器FXだけでなく、本人の構えも技ごとに変える。
						// 「ためる→発動→余韻」の比率を共通にしつつ、剣/拳/はさみ/槍/ブレスで
						// 腕の形を変えるため、遠目でもどのボス技か読み取りやすくする。
						if (a.bossUltimate) {
							const motion = a.bossMotion || a.type;
							const charge = Math.min(1, t / .38);
							const strikeAt = ATTACK_MOTION_STRIKE_RATIOS[a.type] ?? .5;
							const releaseStart = Math.max(.38, strikeAt - .16);
							const release = t < releaseStart ? 0 : Math.min(1, (t - releaseStart) / Math.max(.01, strikeAt - releaseStart));
							const settleStart = Math.min(.92, strikeAt + .08);
							const settle = Math.max(0, 1 - Math.max(0, t - settleStart) / (1 - settleStart));
							if (motion === "sword" || motion === "dualblade" || motion === "lavasword" || motion === "naginata" || motion === "goldscissors") {
								// 2026/12/10 変更(必殺の刃の読み取り改善): 腕の振り下ろしに加速を付け、
								// 構えで止めてから着弾の瞬間に一気に振り抜く緩急にする。着弾時刻は不変。
								const releaseEased = Math.pow(release, 1.8);
								mesh.userData.armR.rotation.x = -1.05 * charge + 1.35 * releaseEased;
								mesh.userData.armL.rotation.x = -.28 * charge + .35 * releaseEased;
								mesh.userData.armR.rotation.z = -.42 * charge;
								mesh.userData.armL.rotation.z = .22 * charge;
							} else if (motion === "pincer") {
								mesh.userData.armL.rotation.x = -.72 * charge + .55 * release;
								mesh.userData.armR.rotation.x = -.72 * charge + .55 * release;
								mesh.userData.armL.rotation.z = -.58 * charge;
								mesh.userData.armR.rotation.z = .58 * charge;
							} else if (motion === "spikes" || motion === "dualspear" || motion === "towershield") {
								mesh.userData.armL.rotation.x = -.92 * charge + .72 * release;
								mesh.userData.armR.rotation.x = -.92 * charge + .72 * release;
								mesh.userData.armL.rotation.z = .16 * charge;
								mesh.userData.armR.rotation.z = -.16 * charge;
							} else if (motion === "breath") {
								const open = Math.sin(Math.min(1, t / strikeAt) * Math.PI * .5);
								// 2026/12/02 変更: ボスのブレスは両腕を大きく広げる(口を大きく開ける動きの代わり)。
								// 味方側のブレスは今のまま。
								const armOpen = a.isEnemy ? .68 : .48;
								const armSpread = a.isEnemy ? .65 : .5;
								mesh.userData.armL.rotation.x = -armOpen * open;
								mesh.userData.armR.rotation.x = -armOpen * open;
								mesh.userData.armL.rotation.z = -armSpread * open;
								mesh.userData.armR.rotation.z = armSpread * open;
							} else {
								// fist / breadclub / paddle / scepter: 両腕を高く掲げて叩きつける。
								mesh.userData.armL.rotation.x = -1 * charge + 1.1 * release;
								mesh.userData.armR.rotation.x = -1 * charge + 1.1 * release;
								mesh.userData.armL.rotation.z = -.28 * charge;
								mesh.userData.armR.rotation.z = .28 * charge;
							}
							// 発動後は一気に戻さず、最後の16%でゆっくり余韻を残す。
							mesh.userData.armL.rotation.x *= settle;
							mesh.userData.armR.rotation.x *= settle;
							mesh.userData.armL.rotation.z *= settle;
							mesh.userData.armR.rotation.z *= settle;
						}
					} catch (e) {}
				}
				// 攻撃の演出エフェクトを攻撃者の身体で発生させる(一度だけ)。
				// (2026/07/27 修正: 今まで属性つきの技にしか出ていなかったが、
				//  無属性の通常攻撃も「技を出してる感」が薄かったので、控えめな白い衝撃波を追加した)
				try {
					if (typeof isSakuramochiMesh === "function" && isSakuramochiMesh(mesh, a.characterProfile)) {
						// 桜餅は汎用の属性粒ではなく、当たる瞬間に花びらと蒸気を出す
						a.elementFxTriggered = true;
					} else if (a.meta && a.meta.element && !a.elementFxTriggered && t > .32) {
						a.elementFxTriggered = true;
						spawnElementEffect(mesh, a.meta.element, {
							skill: true,
							offsetY: .25,
							fxProfile: a.characterProfile || null,
							sourceMesh: mesh
						});
					} else if ((!a.meta || !a.meta.element) && !a.elementFxTriggered && t > .32) {
						a.elementFxTriggered = true;
						spawnElementEffect(mesh, "light", {
							offsetY: .25,
							fxProfile: a.characterProfile || null,
							sourceMesh: mesh
						});
					}
				} catch (e) {}
				if (a.lordSmash) {
					// 2026/12/03 追加: おにぎりロード専用モーション「金の槌の叩きつけ」。
					// 振りかぶり(0〜0.44) → 叩きつけ(0.44〜0.68) → 余韻(0.68〜1) の3段。
					// 着弾は 'smash' の strike 比率 0.56(呼び出し側のダメージ時刻と一致)。
					// 体は実寸(高さ4.3)に見合う大きさで動き、槌は拳の支点(hammerPivot)を回す。
					// 着弾の瞬間に画面シェイク+足元の土煙(武器FX側の衝撃波・シェイクと重ねる)。
					const strikeAt = ATTACK_MOTION_STRIKE_RATIOS["smash"] ?? .56;
					const windupEnd = .44;
					const settleEnd = .68;
					const hammer = mesh.userData.hammerPivot;
					if (t < windupEnd) {
						const tp = t / windupEnd;
						const e = 1 - Math.pow(1 - tp, 2);
						// 体を後ろへ引いて踏ん張り、槌を頭上へ大きく振りかぶる
						mesh.position.x = a.baseX - a.dir.x * .22 * e;
						mesh.position.z = a.baseZ - a.dir.z * .22 * e;
						mesh.position.y = 0;
						mesh.rotation.x = -.16 * e;
						const s = baseScale * (1 - e * .03);
						mesh.scale.set(s * 1.04, s * .95, s * 1.04);
						if (hammer) {
							hammer.rotation.z = -1.05 * e;
							hammer.rotation.x = -.15 * e;
						}
					} else if (t < settleEnd) {
						const tp = (t - windupEnd) / (settleEnd - windupEnd);
						const e = 1 - Math.pow(1 - tp, 3);
						// loop51: 振りかぶり終わり(後退-0.22・sx1.0088/sy0.9215)から
						// 着弾(0.56)までに消える包絡でつなぐ(旧は位置+0.22・sx-0.039・sy+0.049跳んでいた)
						const pb = phaseBlend(windupEnd, strikeAt - windupEnd);
						// 前へ踏み込みながら、槌を一気に振り下ろす
						mesh.position.x = a.baseX + a.dir.x * (.55 * e - .22 * pb);
						mesh.position.z = a.baseZ + a.dir.z * (.55 * e - .22 * pb);
						mesh.position.y = 0;
						mesh.rotation.x = -.16 + .4 * e;
						const s = baseScale * (.97 + e * .09);
						mesh.scale.set(s * (1 + e * .05) + baseScale * .0388 * pb, s * (1 - e * .04) - baseScale * .0485 * pb, s * (1 + e * .05) + baseScale * .0388 * pb);
						if (hammer) {
							hammer.rotation.z = -1.05 + 1.75 * e;
							hammer.rotation.x = -.15 + .35 * e;
						}
						if (t >= strikeAt && !a.lordImpactDone) {
							a.lordImpactDone = true;
							triggerCameraShake(.3);
							try {
								spawnImpactDust(mesh, 2.2);
							} catch (err) {}
						}
					} else {
						const tp = (t - settleEnd) / (1 - settleEnd);
						const e = 1 - Math.pow(1 - tp, 3);
						// 重い体をゆっくり戻す
						mesh.position.x = a.baseX + a.dir.x * .55 * (1 - e);
						mesh.position.z = a.baseZ + a.dir.z * .55 * (1 - e);
						mesh.position.y = 0;
						mesh.rotation.x = .24 * (1 - e);
						// loop51: 叩きつけ終わり(sx1.113/sy1.0176)から等倍へ跳ばず戻す
						const pb = phaseBlend(settleEnd, .16);
						mesh.scale.set(baseScale * (1 + .113 * pb), baseScale * (1 + .0176 * pb), baseScale * (1 + .113 * pb));
						if (hammer) {
							hammer.rotation.z = .7 * (1 - e);
							hammer.rotation.x = .2 * (1 - e);
						}
					}
					if (t >= 1) {
						mesh.position.set(a.baseX, 0, a.baseZ);
						mesh.scale.set(baseScale, baseScale, baseScale);
						mesh.rotation.x = 0;
						if (hammer) {
							hammer.rotation.z = 0;
							hammer.rotation.x = 0;
						}
						delete mesh.userData.atkAnim;
						if (typeof triggerSettleBounce === "function") triggerSettleBounce(mesh, 1.1);
					}
				} else if (a.type === "slash" || a.type === "thrust" || a.type === "clamp" || a.type === "smash") {
					// 2026/08/14 追加: 武器モーション(剣・つち等)。2026/12/09 から武器を持つキャラの通常攻撃にも使う。
					// 武器そのものの振りはパーツ側(weapon)が担当し、ここでは本体の「構え→踏み込み→戻り」を付ける。
					// 前進の向きは攻撃方向に合わせる(敵は +z、味方は -z へ踏み込む)。
					const wpnFwd = a.dir && a.dir.z < 0 ? -1 : 1;
					const wpnBaseRotY = mesh.userData.baseRotationY ?? (enemyBattleModels.includes(mesh) ? 0 : Math.PI);
					const windupEnd = .28;
					const strikeEnd = a.type === "clamp" ? .55 : a.type === "smash" ? .56 : .5;
					// 2026/12/10 試作(sharp): 構えは深く沈んで引き、踏み込みは加速し、命中で体が伸び、戻りは少し行き過ぎて収まる
					const sharp = !!(a.characterProfile && a.characterProfile.swingSharp);
					const pull = sharp ? a.type === "thrust" ? .24 : .17 : a.type === "thrust" ? .18 : .12;
					const travel = sharp ? a.type === "clamp" ? .3 : a.type === "thrust" ? .85 : .68 : a.type === "clamp" ? .24 : a.type === "thrust" ? .68 : .58;
					const twist = sharp ? .38 : .3;
					if (t < windupEnd) {
						const tp = t / windupEnd;
						const side = a.type === "slash" ? Math.sin(tp * Math.PI) * .12 : 0;
						mesh.position.x = a.baseX + side;
						mesh.position.z = a.baseZ - wpnFwd * tp * pull;
						if (sharp) {
							mesh.scale.set(baseScale * (1 + tp * .05), baseScale * (1 - tp * .07), baseScale * (1 + tp * .05));
						} else {
							const s = baseScale * (1 - tp * .05);
							mesh.scale.set(s, s, s);
						}
						if (a.type === "smash") mesh.rotation.x = -tp * .2;
						if (a.type === "thrust") mesh.rotation.x = -tp * .08;
						if (a.type === "slash") mesh.rotation.y = wpnBaseRotY - tp * twist;
					} else if (t < strikeEnd) {
						const tp = (t - windupEnd) / (strikeEnd - windupEnd);
						const eased = sharp ? Math.pow(tp, 2.2) : 1 - Math.pow(1 - tp, 2);
						const side = a.type === "slash" ? Math.sin(tp * Math.PI) * .24 : 0;
						mesh.position.x = a.baseX + side;
						mesh.position.z = a.baseZ + wpnFwd * (-pull + eased * travel);
						// loop51: 構え終わり(sharp sx1.05/sy0.93、通常0.95)から着弾までに
						// 消える包絡でつなぐ(旧はsx∓0.05・sy+0.07/+0.05跳んでいた)
						const pb = phaseBlend(windupEnd, strikeEnd - windupEnd);
						if (sharp) {
							mesh.scale.set(baseScale * (1 + eased * .03 + .05 * pb), baseScale * (1 + eased * (a.type === "clamp" ? .1 : .18) - .07 * pb), baseScale * (1 + eased * .03 + .05 * pb));
						} else {
							const s = baseScale * (1 + eased * (a.type === "clamp" ? .06 : .12) - .05 * pb);
							mesh.scale.set(s, s, s);
						}
						if (a.type === "smash") mesh.rotation.x = -.15 + eased * .35 - .05 * pb;
						if (a.type === "smash") mesh.position.y = Math.sin(tp * Math.PI) * .12;
						if (a.type === "thrust") mesh.rotation.x = -.08 + eased * .12;
						if (a.type === "slash") mesh.rotation.y = wpnBaseRotY - twist + eased * (sharp ? .95 : .8);
					} else {
						const tp = (t - strikeEnd) / (1 - strikeEnd);
						const easedBack = sharp ? 1 - Math.pow(1 - tp, 3) + .07 * Math.sin(tp * Math.PI) * (1 - tp) : 1 - Math.pow(1 - tp, 3);
						mesh.position.x = a.baseX + (a.type === "slash" ? .12 * (1 - easedBack) : 0);
						const peak = sharp ? travel - pull : a.type === "clamp" ? .03 : a.type === "thrust" ? .34 : .23;
						mesh.position.z = a.baseZ + wpnFwd * peak * (1 - easedBack);
						if (sharp) {
							const land = Math.sin(tp * Math.PI) * (1 - tp);
							mesh.scale.set(baseScale * (1 + .03 * (1 - easedBack) + .03 * land), baseScale * (1 + (a.type === "clamp" ? .1 : .18) * (1 - easedBack) - .05 * land), baseScale * (1 + .03 * (1 - easedBack) + .03 * land));
						} else {
							const s = baseScale * (1 + (a.type === "clamp" ? .06 : .12) * (1 - easedBack));
							mesh.scale.set(s, s, s);
						}
						// 前のめり(smash 0.2 / thrust 0.04)を戻す。前フレームの値に頼ると基準リセットで跳ぶ
						mesh.rotation.x = (a.type === "smash" ? .2 : a.type === "thrust" ? .04 : 0) * (1 - easedBack);
						mesh.rotation.y = wpnBaseRotY + (a.type === "slash" ? sharp ? .57 : .5 : 0) * (1 - easedBack);
					}
					if (t >= 1) {
						mesh.position.set(a.baseX, 0, a.baseZ);
						mesh.scale.set(baseScale, baseScale, baseScale);
						mesh.rotation.x = 0;
						mesh.rotation.y = mesh.userData.baseRotationY ?? (enemyBattleModels.includes(mesh) ? 0 : Math.PI);
						delete mesh.userData.atkAnim;
						if (typeof triggerSettleBounce === "function") triggerSettleBounce(mesh, 1.1);
					}
				} else if (a.type === "bodyslam") {
					// 2026/12/09 修正: 味方の得意な動きにも使うため、前進の向きを攻撃方向に合わせる
					// (敵は +z、味方は -z へ突っ込む。以前は敵専用で +z 固定だった)
					const slamFwd = a.dir && a.dir.z < 0 ? -1 : 1;
					const phase1End = .35;
					const phase2End = .7;
					if (t < phase1End) {
						const tp = t / phase1End;
						const s = baseScale * (1 + tp * .3);
						mesh.scale.set(s, s * (1 + tp * .18), s);
						mesh.position.z = a.baseZ - slamFwd * tp * .8;
						mesh.rotation.x = slamFwd * tp * .3;
						mesh.position.x = a.baseX;
					} else if (t < phase2End) {
						const tp = (t - phase1End) / (phase2End - phase1End);
						const squash = 1 - tp * .55;
						const s = baseScale * 1.22;
						// loop51: 膨らみ終わり(sx1.30/sy1.534)から着弾(0.65)までに消える
						// 包絡でつなぐ(旧はsx-0.08・sy-0.314跳んでいた)
						const pb = phaseBlend(phase1End, .65 - phase1End);
						mesh.scale.set(s * (1 + tp * .22) + baseScale * .08 * pb, s * squash + baseScale * .314 * pb, s * (1 + tp * .22) + baseScale * .08 * pb);
						mesh.position.z = a.baseZ - slamFwd * .8 + slamFwd * tp * 3.5;
						mesh.position.y = -tp * .25;
						mesh.rotation.x = slamFwd * (.3 - tp * .6);
						mesh.position.x = a.baseX;
						if (tp > .85 && !a.shockwaveTriggered) {
							a.shockwaveTriggered = true;
							triggerShockwave();
							triggerCameraShake(.35);
							triggerBattleFlash("#ff8830", .7);
						}
					} else {
						const tp = (t - phase2End) / (1 - phase2End);
						const bounce = Math.sin(tp * Math.PI) * .15;
						// loop51: 潰れ終わり(sx1.488/sy0.549)から等倍へ跳ばず戻す
						// (旧はsx-0.488・sy+0.451跳んでいた。着弾0.65の姿勢は不変)
						const pb = phaseBlend(phase2End, .15);
						mesh.scale.set(baseScale * (1 + bounce * .1 + .4884 * pb), baseScale * (1 - bounce * .05 - .451 * pb), baseScale * (1 + bounce * .1 + .4884 * pb));
						mesh.position.z = a.baseZ + slamFwd * (1 - tp) * 2.7;
						mesh.position.y = -.25 * (1 - tp) + Math.sin(tp * Math.PI) * .08;
						mesh.rotation.x = -slamFwd * (1 - tp) * .3;
						mesh.position.x = a.baseX;
					}
					if (t >= 1) {
						mesh.position.set(a.baseX, 0, a.baseZ);
						mesh.scale.set(baseScale, baseScale, baseScale);
						mesh.rotation.x = 0;
						delete mesh.userData.atkAnim;
						if (typeof triggerSettleBounce === "function") triggerSettleBounce(mesh, 1.6);
					}
				} else if (a.type === "spin") {
					// 2026/07/28 修正: 溜め→加速する回転→着地、の3段階にしてメリハリを出す。
					// ピーク(回転が最速になる瞬間)で軽いカメラシェイク+フラッシュを追加し、
					// 「技が当たった」感を出す(今までは単調なsinカーブの往復回転だけだった)
					const windupEnd = .2;
					// 2026/12/09 修正: 回転は元の向きを基準にする(味方の向きから急に飛ばない)
					const spinBaseY = mesh.userData.baseRotationY ?? (enemyBattleModels.includes(mesh) ? 0 : Math.PI);
					if (t < windupEnd) {
						const tp = t / windupEnd;
						const s = baseScale * (1 - tp * .08);
						mesh.scale.set(s, s, s);
						mesh.rotation.y = spinBaseY - tp * .5;
						mesh.position.x = a.baseX;
						mesh.position.z = a.baseZ;
					} else {
						const tp = (t - windupEnd) / (1 - windupEnd);
						const lunge = Math.sin(tp * Math.PI) * .85;
						mesh.position.z = a.baseZ + a.dir.z * lunge + Math.sin(tp * Math.PI) * .12;
						mesh.position.x = a.baseX + a.dir.x * lunge;
						mesh.rotation.y = spinBaseY - .5 + tp * (Math.PI * 4 + .5);
						// loop51: 溜め終わり(0.92)から着弾(0.6)までに消える包絡でつなぐ
						const s = baseScale * (1 + Math.sin(tp * Math.PI) * .2 - .08 * phaseBlend(windupEnd, .6 - windupEnd));
						mesh.scale.set(s, s, s);
						if (tp > .45 && tp < .6 && !a.shockwaveTriggered) {
							a.shockwaveTriggered = true;
							triggerCameraShake(.16);
							triggerBattleFlash("#ffffff", .35);
						}
					}
					if (t >= 1) {
						mesh.position.set(a.baseX, 0, a.baseZ);
						mesh.scale.set(baseScale, baseScale, baseScale);
						mesh.rotation.y = mesh.userData.baseRotationY ?? (enemyBattleModels.includes(mesh) ? 0 : Math.PI);
						delete mesh.userData.atkAnim;
						if (typeof triggerSettleBounce === "function") triggerSettleBounce(mesh, 1);
					}
				} else if (a.type === "jump" || a.type === "dragonRoar") {
					// dragonRoar(おこげ龍の水・自然属性): 旧jumpの軌道・長さ・着弾0.85を
					// そのまま使い、のけぞって咆哮してから前へ突き出す姿勢を重ねる。
					// 2026/07/28 修正: ジャンプ前にしゃがむ溜めと、着地の瞬間の軽い衝撃を追加。
					// 今までは滑らかなsinカーブの放物線だけで「跳んで戻る」だけに見えがちだった。
					const crouchEnd = .16;
					if (t < crouchEnd) {
						const tp = t / crouchEnd;
						const s = baseScale * (1 - tp * .12);
						mesh.scale.set(s * 1.08, s * .85, s * 1.08);
						mesh.position.x = a.baseX;
						mesh.position.z = a.baseZ;
						mesh.position.y = 0;
						if (a.type === "dragonRoar") {
							const roarEnv = Math.sin(Math.min(1, t / .85) * Math.PI);
							mesh.rotation.x = -.42 * roarEnv + .32 * Math.pow(t / .85, 3);
							mesh.position.y += .3 * roarEnv;
						}
					} else {
						const tp = (t - crouchEnd) / (1 - crouchEnd);
						const lunge = Math.sin(tp * Math.PI) * .95;
						const height = Math.sin(tp * Math.PI) * .28;
						mesh.position.x = a.baseX + a.dir.x * lunge + Math.sin(tp * Math.PI) * .08 * lateralSway;
						mesh.position.z = a.baseZ + a.dir.z * lunge;
						mesh.position.y = height;
						// 空中では少し縦に伸びる、着地直前は潰れる
						// loop51: 高さ0.15の境目で伸びが1→1.018へ跳んでいたため、
						// 高さに比例させる形へ(山・着弾の高さでは従来と同じ値)。
						// 着地の潰れは最小0.82のまま終わりに等倍へ戻す(旧は0.82→等倍へ跳んでいた)
						const airStretch = 1 + height * .12;
						const landSquash = tp > .85 ? 1 - Math.sin((tp - .85) / .15 * Math.PI) * .18 : 1;
						const s = baseScale * airStretch * landSquash;
						// loop51: しゃがみ終わり(sx0.950/sy0.748)から着弾(0.85)までに消える包絡
						const pb = phaseBlend(crouchEnd, .85 - crouchEnd);
						mesh.scale.set(s * (2 - airStretch) - baseScale * .0496 * pb, s * airStretch - baseScale * .252 * pb, s * (2 - airStretch) - baseScale * .0496 * pb);
						if (a.type === "dragonRoar") {
							// 構えで頭と体を後ろへそらし、着弾0.85へ向けて前へ突き出す。
							// 回転yは一切足さない(回転モーションに見せない)。
							const roarEnv = Math.sin(Math.min(1, t / .85) * Math.PI);
							const thrustEnv = t < .85 ? Math.pow(t / .85, 3) : Math.max(0, 1 - (t - .85) / .15);
							mesh.rotation.x = -.42 * roarEnv + .32 * thrustEnv;
							mesh.position.y += .3 * roarEnv;
						}
						if (tp > .82 && !a.shockwaveTriggered) {
							a.shockwaveTriggered = true;
							triggerCameraShake(.14);
						}
					}
					if (t >= 1) {
						mesh.position.set(a.baseX, 0, a.baseZ);
						mesh.scale.set(baseScale, baseScale, baseScale);
						if (a.type === "dragonRoar") mesh.rotation.x = 0;
						delete mesh.userData.atkAnim;
						if (typeof triggerSettleBounce === "function") triggerSettleBounce(mesh, 1.2);
					}
				} else if (a.type === "breath") {
					// 2026/08/16 追加: マロンライダー(ステージ12ボス)の必殺技「いがいがスパーク」。
					// 「しゃがんで溜める→頭をもたげて 吐息(ビーム)を放つ→ゆっくり収まる」の3段階。
					// 実際のビームFXは呼び出し側(battle-ui.js)が別途、
					// このモーションのstrike比率(ATTACK_MOTION_STRIKE_RATIOS.breath)に合わせて発火させる。
					// 2026/12/02 変更: ボスのブレスは、電波人間のライオン(エンゼルライダー)のように
					// 体全体で大きくのけぞる。しゃがんで溜める→ぐっと立ち上がって頭を後ろにそらす→
					// 発射の瞬間に前に突き出す→ゆっくり収まる。ダークモンブランを目玉に、数値は
					// 彼女の丸くて小さい体(身長2.35・口は低め)と渦巻きヘアに合うように決めてある。
					// 立ち上がり 0.7 は身長の約3割。のけぞり -0.38 で渦巻きヘアが後ろに大きく流れる。
					// 味方側のブレスは今のまま(小さい動きのまま)。タイミング(crouchEnd・rearEnd・
					// strike比率)とダメージのタイミングは変えていない。
					const crouchEnd = .3;
					const rearEnd = .78;
					const strikeAt = ATTACK_MOTION_STRIKE_RATIOS["breath"] ?? .42;
					if (a.isEnemy) {
						// ===== ボスのブレス：大きくのけぞる =====
						// 2026/12/04 追加: のこりび菌王の必殺技だけは、最終ボスらしく動きをさらに誇張する。
						// より深く沈み込み、より高く伸び上がってのけぞり、発射の瞬間に足元で噴火する。
						// 覚醒後(完全体)はもう一段大きい。タイミング(crouchEnd・rearEnd・strike比率)は
						// 変えていないので、ダメージの入る時刻は今まで通り。
						const ultBoost = a.emberUltimate ? 1 : 0;
						const awkBoost = a.emberAwakened ? 1 : 0;
						const rearHeight = .7 + ultBoost * .28 + awkBoost * .12;
						const leanBack = .23 + ultBoost * .13 + awkBoost * .07;
						if (t < crouchEnd) {
							const tp = t / crouchEnd;
							const s = baseScale * (1 - tp * (.11 + ultBoost * .09));
							mesh.scale.set(s * 1.08, s * (.8 - ultBoost * .1), s * 1.08);
							mesh.rotation.x = -tp * .15;
							mesh.position.x = a.baseX;
							mesh.position.z = a.baseZ;
							mesh.position.y = 0;
						} else if (t < rearEnd) {
							const tp = (t - crouchEnd) / (rearEnd - crouchEnd);
							const rear = Math.sin(Math.min(1, tp * 1.6) * Math.PI * .5);
							mesh.position.y = rear * rearHeight;
							mesh.position.z = a.baseZ + a.dir.z * rear * .55;
							mesh.position.x = a.baseX + a.dir.x * rear * .55;
							// のけぞり：発射(strike)までは頭を後ろにそらし、発射の瞬間から前に突き出す
							if (t < strikeAt) {
								const rp = (t - crouchEnd) / Math.max(.01, strikeAt - crouchEnd);
								const rb = Math.sin(Math.min(1, rp) * Math.PI * .5);
								mesh.rotation.x = -.15 - rb * leanBack;
								// 口元に光がたまる(発射と同時に消し、薙ぎ払いの先端の光球へ引き継ぐ)
								updateBreathMuzzleGlow(a, mesh, rb, a.meta && a.meta.element);
							} else {
								const tp2 = (t - strikeAt) / Math.max(.01, rearEnd - strikeAt);
								const te = 1 - Math.pow(1 - Math.min(1, tp2), 2);
								mesh.rotation.x = -(.15 + leanBack) + te * (leanBack + .37 + ultBoost * .08);
								removeBreathMuzzleGlow(a);
								// 2026/12/04 追加: のこりび菌王の必殺技は、発射の瞬間に足元で噴火する。
								// ブレスの薙ぎ払い(対象側の演出)は呼び出し側が従来通り出す。ここは
								// 本人の足元の見せ場だけを足す(ダメージには無関係)。
								if (a.emberUltimate && !a.emberEruptionDone) {
									a.emberEruptionDone = true;
									try {
										spawnEmberEruptionFX(mesh, { awakened: !!a.emberAwakened });
									} catch (err) {}
									triggerCameraShake(a.emberAwakened ? .42 : .3);
									if (typeof window.triggerBattleFlash === "function") window.triggerBattleFlash("#ff6a1a", a.emberAwakened ? .5 : .38);
								}
							}
							const s = baseScale * (.9 + rear * .16);
							// loop51: しゃがみ終わり(sx0.961/sy0.712、ultは0.864/0.56)から
							// 発射(0.42)までに消える包絡でつなぐ(旧はsy+0.224/ult+0.376跳んでいた)
							const pb = phaseBlend(crouchEnd, strikeAt - crouchEnd);
							mesh.scale.set(s * 1.12 - baseScale * (.0468 + ultBoost * .0972) * pb, s * (1.04 + rear * .1) - baseScale * (.224 + ultBoost * .152) * pb, s * 1.12 - baseScale * (.0468 + ultBoost * .0972) * pb);
							if (tp > .05 && !a.shockwaveTriggered) {
								a.shockwaveTriggered = true;
								triggerCameraShake(.06);
							}
						} else {
							const tp = (t - rearEnd) / (1 - rearEnd);
							mesh.position.y = (1 - tp) * rearHeight;
							mesh.position.z = a.baseZ + a.dir.z * (1 - tp) * .55;
							mesh.position.x = a.baseX + a.dir.x * (1 - tp) * .55;
							mesh.rotation.x = (1 - tp) * (.22 + ultBoost * .08);
							const s = baseScale * (.9 + (1 - tp) * .16 + tp * .1);
							mesh.scale.set(s * (1.12 - tp * .12), s * (1 + (1 - tp) * .14), s * (1.12 - tp * .12));
							removeBreathMuzzleGlow(a);
						}
					} else {
						// ===== 味方側のブレス：今のまま =====
						if (t < crouchEnd) {
							const tp = t / crouchEnd;
							const s = baseScale * (1 - tp * .1);
							mesh.scale.set(s * 1.06, s * .82, s * 1.06);
							mesh.rotation.x = -tp * .12;
							mesh.position.x = a.baseX;
							mesh.position.z = a.baseZ;
							mesh.position.y = 0;
						} else if (t < rearEnd) {
							const tp = (t - crouchEnd) / (rearEnd - crouchEnd);
							const rise = Math.sin(Math.min(1, tp * 1.6) * Math.PI * .5);
							mesh.position.y = rise * .32;
							mesh.position.z = a.baseZ + a.dir.z * rise * .35;
							mesh.position.x = a.baseX + a.dir.x * rise * .35;
							mesh.rotation.x = -.12 + rise * .22;
							const s = baseScale * (.9 + rise * .14);
							// loop51: しゃがみ終わり(sx0.954/sy0.738)から発射までに消える包絡
							const pb = phaseBlend(crouchEnd, strikeAt - crouchEnd);
							mesh.scale.set(s * 1.1 - baseScale * .036 * pb, s * (1.02 + rise * .08) - baseScale * .18 * pb, s * 1.1 - baseScale * .036 * pb);
							if (tp > .05 && !a.shockwaveTriggered) {
								a.shockwaveTriggered = true;
								triggerCameraShake(.06);
							}
						} else {
							const tp = (t - rearEnd) / (1 - rearEnd);
							mesh.position.y = (1 - tp) * .32;
							mesh.position.z = a.baseZ + a.dir.z * (1 - tp) * .35;
							mesh.position.x = a.baseX + a.dir.x * (1 - tp) * .35;
							// 2026/12/24 修正: 収まる側は開始0.10(=-0.12+0.22)から0へ連続に戻す。
							// 旧式は終わりで-0.12になり、終了時の0へ0.12rad跳んでいた。
							mesh.rotation.x = (1 - tp) * .1;
							const s = baseScale * (.9 + (1 - tp) * .14 + tp * .1);
							mesh.scale.set(s * (1.1 - tp * .1), s * (1.02 + (1 - tp) * .08), s * (1.1 - tp * .1));
						}
					}
					if (t >= 1) {
						mesh.position.set(a.baseX, 0, a.baseZ);
						mesh.scale.set(baseScale, baseScale, baseScale);
						mesh.rotation.x = 0;
						delete mesh.userData.atkAnim;
						removeBreathMuzzleGlow(a);
						if (typeof triggerSettleBounce === "function") triggerSettleBounce(mesh, .9);
					}
				} else if (a.type === "fishing") {
					// 一本釣り系: その場で構え→投げる→引く→釣り上げる。
					// 相手の前へは近づかない(糸が届く)。当たる瞬間は 0.5 のまま。
					const fp = fishingMotionPose(t);
					const fwd = a.dir && a.dir.z < 0 ? -1 : 1;
					mesh.position.x = a.baseX;
					if (fp.phase === "stance") {
						mesh.position.z = a.baseZ - fwd * .2 * fp.stance;
						mesh.position.y = -.05 * fp.stance;
						mesh.scale.set(baseScale * (1 + fp.stance * .04), baseScale * (1 - fp.stance * .07), baseScale * (1 + fp.stance * .04));
					} else if (fp.phase === "cast") {
						// loop51: 構え終わり(sx1.04/sy0.93・y-0.05)から当たる瞬間(0.5)までに消える包絡
						const pb = phaseBlend(FISHING_MOTION.castStart, FISHING_MOTION.strike - FISHING_MOTION.castStart);
						mesh.position.z = a.baseZ + fwd * (-.2 + .42 * fp.cast);
						mesh.position.y = Math.sin(fp.cast * Math.PI) * .07 - .05 * pb;
						mesh.scale.set(baseScale * (1 + .04 * pb), baseScale * (1 + Math.sin(fp.cast * Math.PI) * .08 - .07 * pb), baseScale * (1 + .04 * pb));
					} else if (fp.phase === "pull") {
						// 踏ん張って引く: 後ろへ下がりながら小刻みに震える
						mesh.position.z = a.baseZ + fwd * (.22 - .48 * fp.pull) + Math.sin(t * Math.PI * 22) * .012 * fp.pull;
						mesh.position.y = -.04 * Math.sin(fp.pull * Math.PI);
						mesh.scale.set(baseScale * (1 + fp.pull * .05), baseScale * (1 - fp.pull * .06), baseScale * (1 + fp.pull * .05));
					} else {
						// loop51: 引く終わり(sx1.05/sy0.94)から等倍へ跳ばず戻す
						const pb = phaseBlend(FISHING_MOTION.pullEnd, .11);
						mesh.position.z = a.baseZ - fwd * .26 * (1 - fp.lift);
						mesh.position.y = Math.sin(fp.lift * Math.PI) * .16;
						mesh.scale.set(baseScale * (1 + .05 * pb), baseScale * (1 + Math.sin(fp.lift * Math.PI) * .1 - .06 * pb), baseScale * (1 + .05 * pb));
					}
					mesh.rotation.x = fp.lean;
					mesh.rotation.y = (mesh.userData.baseRotationY ?? (enemyBattleModels.includes(mesh) ? 0 : Math.PI)) + fp.rodBend * .1;
					// 両腕で竿を持つ・両足で踏ん張る・頭は針を追う
					// 腕は中心が回転軸のため、そのまま回すと肩側が逆へ振れて変に見える。
					// 肩を軸に回るよう腕の中心位置も一緒に動かす(2026/12/14 実機指摘)。
					if (mesh.userData.isTakeoGlb) {} else if (mesh.userData.armL && mesh.userData.armR) {
						const armBase = mesh.userData._fishingArmBase || (mesh.userData._fishingArmBase = {
							lx: mesh.userData.armL.position.x,
							rx: mesh.userData.armR.position.x,
							y: mesh.userData.armL.position.y,
							z: mesh.userData.armL.position.z
						});
						const shoulderY = armBase.y + .29;
						const placeArm = (arm, baseX, pitch) => {
							arm.rotation.x = pitch;
							arm.position.set(baseX, shoulderY - Math.cos(pitch) * .29, armBase.z - Math.sin(pitch) * .29);
						};
						placeArm(mesh.userData.armL, armBase.lx, fp.armPitch);
						placeArm(mesh.userData.armR, armBase.rx, fp.armPitch * .92);
						// loop52: 腕zが開始で±0.28へ跳び、終了の基準±0.2へ跳び戻っていた。
						// 構えで開き、釣り上げで基準へ戻す(当たる瞬間は±0.28のまま)。
						// 2026/12/29監査: GLB版は肩幅が広く±0.28では手が竿の握りに届かないため内側へ寄せる
						const gripZ = (mesh.userData.isTakeoGlb ? .42 : .2) + .08 * fp.stance * (1 - fp.lift);
						mesh.userData.armL.rotation.z = gripZ + fp.rodBend * .12;
						mesh.userData.armR.rotation.z = -gripZ - fp.rodBend * .12;
					}
					if (mesh.userData.legL && mesh.userData.legR) {
						// loop51: 踏ん張りが引く開始で0.5→0、釣り上げ開始で0→0.5へ跳んでいたため両端をつなぐ
						const brace = fp.phase === "pull" ? Math.sin(fp.pull * Math.PI) + .5 * (1 - fp.pull) * (1 - fp.pull) : fp.phase === "lift" ? .5 * Math.sin(fp.lift * Math.PI) : fp.stance * .5;
						mesh.userData.legL.rotation.x = .38 * brace;
						mesh.userData.legR.rotation.x = -.38 * brace;
					}
					if (mesh.userData.headGroup) mesh.userData.headGroup.rotation.x = -fp.lean * .55;
					if (t >= 1) {
						mesh.position.set(a.baseX, 0, a.baseZ);
						mesh.scale.set(baseScale, baseScale, baseScale);
						mesh.rotation.x = 0;
						mesh.rotation.y = mesh.userData.baseRotationY ?? (enemyBattleModels.includes(mesh) ? 0 : Math.PI);
						if (mesh.userData.headGroup) mesh.userData.headGroup.rotation.x = 0;
						if (mesh.userData.isTakeoGlb && typeof window.resetTakeoRodGrip === "function") {
							window.resetTakeoRodGrip(mesh);
						}
						if (mesh.userData._fishingArmBase && mesh.userData.armL && mesh.userData.armR) {
							const b = mesh.userData._fishingArmBase;
							mesh.userData.armL.position.set(b.lx, b.y, b.z);
							mesh.userData.armR.position.set(b.rx, b.y, b.z);
							mesh.userData.armL.rotation.set(0, 0, .2);
							mesh.userData.armR.rotation.set(0, 0, -.2);
							delete mesh.userData._fishingArmBase;
						}
						delete mesh.userData.atkAnim;
						if (typeof triggerSettleBounce === "function") triggerSettleBounce(mesh, 1);
					}
				} else if (a.type === "bolt") {
					// 2026/11/19 追加: 遠距離の弾の攻撃。溜め(のけぞって震える・大きくなる) → 撃つ(反動で前のめり) → 余韻。
					// 弾そのものは spawnBoltProjectileFX が飛ばす。ここは敵の体の動きだけ。前に出ないので、その場から撃つ。
					const launch = BOLT_MOTION.launch;
					const shotEnd = launch + .12;
					mesh.position.x = a.baseX;
					if (t < launch) {
						const tp = t / launch;
						const e = 1 - Math.pow(1 - tp, 2);
						mesh.rotation.x = -.28 * e;
						mesh.position.y = .1 * e + Math.sin(tp * Math.PI * 14) * .012 * tp;
						mesh.position.z = a.baseZ - a.dir.z * .1 * e;
						const s = baseScale * (1 + .12 * e);
						mesh.scale.set(s, s, s);
					} else if (t < shotEnd) {
						const tp = (t - launch) / (shotEnd - launch);
						const e = 1 - Math.pow(1 - tp, 3);
						mesh.rotation.x = -.28 + .52 * e;
						mesh.position.y = .1 * (1 - e);
						mesh.position.z = a.baseZ - a.dir.z * .1 + a.dir.z * .3 * e;
						const s = baseScale * (1.12 - .12 * e);
						mesh.scale.set(s, s, s);
						if (!a.boltKickDone) {
							a.boltKickDone = true;
							triggerCameraShake(.06);
						}
					} else {
						const tp = (t - shotEnd) / (1 - shotEnd);
						const e = 1 - Math.pow(1 - tp, 2);
						mesh.rotation.x = .24 * (1 - e);
						mesh.position.y = 0;
						mesh.position.z = a.baseZ + a.dir.z * .2 * (1 - e);
						mesh.scale.set(baseScale, baseScale, baseScale);
					}
					if (t >= 1) {
						mesh.position.set(a.baseX, 0, a.baseZ);
						mesh.rotation.x = 0;
						mesh.scale.set(baseScale, baseScale, baseScale);
						delete mesh.userData.atkAnim;
						if (typeof triggerSettleBounce === "function") triggerSettleBounce(mesh, .9);
					}
				} else if (a.type === "wobble") {
					const windupEnd = .25;
					if (t < windupEnd) {
						const tp = t / windupEnd;
						mesh.rotation.z = Math.sin(tp * Math.PI * 8) * .15 * lateralSway;
						mesh.scale.set(baseScale * (1 + tp * .1), baseScale * (1 - tp * .2), baseScale * (1 + tp * .1));
						// 2026/12/24 修正(リリース前チェック6周目): 溜め開始1フレーム目で
						// 後退全量へ跳んでいた。溜めの進みに比例して引く(着弾位置・時刻不変)。
						mesh.position.z = a.baseZ - a.dir.z * .1 * tp;
						mesh.position.x = a.baseX;
					} else {
						const tp = (t - windupEnd) / (1 - windupEnd);
						const lunge = Math.sin(tp * Math.PI) * .85;
						// loop51: 溜め終わり(sx1.1/sy0.8・後退0.1)から着弾(0.625)までに消える包絡
						const pb = phaseBlend(windupEnd, .625 - windupEnd);
						mesh.position.z = a.baseZ + a.dir.z * (lunge - .1 * pb);
						mesh.position.x = a.baseX + a.dir.x * lunge;
						mesh.rotation.z = Math.sin(tp * Math.PI * 12) * .2 * lateralSway;
						mesh.position.y = Math.max(0, Math.sin(tp * Math.PI * 4) * .15);
						mesh.scale.set(baseScale * (1 + .1 * pb), baseScale * (1 - .2 * pb), baseScale * (1 + .1 * pb));
					}
					if (t >= 1) {
						mesh.position.set(a.baseX, 0, a.baseZ);
						mesh.position.y = 0;
						mesh.rotation.z = 0;
						delete mesh.userData.atkAnim;
						if (typeof triggerSettleBounce === "function") triggerSettleBounce(mesh, .8);
					}
				} else if (a.type === "roll") {
					const windupEnd = .2;
					if (t < windupEnd) {
						const tp = t / windupEnd;
						mesh.rotation.x = -tp * .3;
						// 2026/12/24 修正(リリース前チェック6周目): wobbleと同じく開始時の跳びをなくす
						mesh.position.z = a.baseZ - a.dir.z * .2 * tp;
						mesh.position.x = a.baseX;
					} else {
						const tp = (t - windupEnd) / (1 - windupEnd);
						const lunge = Math.sin(tp * Math.PI) * .85;
						// 溜めで引いた分をなだらかに戻しながら転がる(境目で跳ばない)
						mesh.position.z = a.baseZ + a.dir.z * (lunge - .2 * (1 - tp));
						mesh.position.x = a.baseX + a.dir.x * lunge;
						mesh.rotation.x = tp * Math.PI * 4 - .3 * phaseBlend(windupEnd, .6 - windupEnd);
						mesh.position.y = -.05 * Math.sin(tp * Math.PI);
					}
					if (t >= 1) {
						mesh.position.set(a.baseX, 0, a.baseZ);
						mesh.position.y = 0;
						mesh.rotation.x = 0;
						delete mesh.userData.atkAnim;
						if (typeof triggerSettleBounce === "function") triggerSettleBounce(mesh, 1);
					}
				} else if (a.type === "slap" || a.type === "claw" || a.type === "dragonClaw" || a.type === "headbutt" || a.type === "doubleSlap") {
					// 2026/11/26: 敵固有の近接攻撃。共通の振り下ろしだけにせず、
					// 腕を「引く→手を出す→余韻で戻す」順に動かして、平手打ち・爪・頭突きを読み取れるようにする。
					// dragonClaw(飴の大龍): 構え0.28→着弾0.6で爪が届き、0.62から余韻で戻る。
					// 内側のGLB Attackクリップの山も着弾0.6に合わせてある(models-dragon-glb.ts)。
					const isClawLike = a.type === "claw" || a.type === "dragonClaw";
					const windupEnd = a.type === "headbutt" || a.type === "dragonClaw" ? .28 : .3;
					const strikeEnd = a.type === "doubleSlap" ? .76 : a.type === "dragonClaw" ? .62 : .66;
					if (t < windupEnd) {
						const tp = t / windupEnd;
						const eased = 1 - Math.pow(1 - tp, 2);
						mesh.position.x = a.baseX - a.dir.x * eased * .18;
						mesh.position.z = a.baseZ - a.dir.z * eased * .16;
						mesh.position.y = a.type === "headbutt" ? 0 : Math.sin(tp * Math.PI) * .035;
						if (a.type === "headbutt") {
							mesh.rotation.x = -.18 * eased;
							mesh.scale.set(baseScale * (1 - eased * .06), baseScale * (1 - eased * .12), baseScale * (1 - eased * .06));
						} else {
							mesh.rotation.y = (mesh.userData.baseRotationY ?? (enemyBattleModels.includes(mesh) ? 0 : Math.PI)) + (isClawLike ? .16 : -.12) * eased;
							mesh.scale.set(baseScale * (1 - eased * .04), baseScale * (1 + eased * .035), baseScale * (1 - eased * .04));
						}
					} else if (t < strikeEnd) {
						const tp = (t - windupEnd) / (strikeEnd - windupEnd);
						const eased = 1 - Math.pow(1 - tp, 3);
						const first = a.type !== "doubleSlap" || tp < .5;
						const beat = a.type === "doubleSlap" ? tp < .5 ? tp * 2 : (tp - .5) * 2 : tp;
						const impact = Math.sin(Math.min(1, beat) * Math.PI);
						const reach = a.type === "headbutt" ? 1.04 : isClawLike ? .92 : .82;
						// 溜めで引いた分(0.18/0.16)をなだらかに戻しながら踏み込む(境目で跳ばない)
						mesh.position.x = a.baseX + a.dir.x * (reach * eased - .18 * (1 - eased));
						mesh.position.z = a.baseZ + a.dir.z * (reach * eased - .16 * (1 - eased));
						if (a.type !== "headbutt") mesh.rotation.y = (mesh.userData.baseRotationY ?? (enemyBattleModels.includes(mesh) ? 0 : Math.PI)) + (isClawLike ? .16 : -.12);
						mesh.position.y = a.type === "headbutt" ? Math.sin(beat * Math.PI) * .14 : impact * .045;
						// loop51: 溜め終わりの大きさ(頭突きsx0.94/sy0.88、他sx0.96/sy1.035)から
						// 着弾までに消える包絡でつなぐ(旧は等倍へ跳んでいた)
						const pb = phaseBlend(windupEnd, (a.type === "doubleSlap" ? .415 : a.type === "dragonClaw" ? .6 : a.type === "claw" ? .64 : a.type === "headbutt" ? .72 : .68) - windupEnd);
						if (a.type === "headbutt") {
							mesh.rotation.x = -.18 + eased * .42;
							mesh.scale.set(baseScale * (1 + impact * .18 - .06 * pb), baseScale * (1 - impact * .08 - .12 * pb), baseScale * (1 + impact * .18 - .06 * pb));
						} else {
							mesh.scale.set(baseScale * (1 - .04 * pb), baseScale * (1 + .035 * pb), baseScale * (1 - .04 * pb));
							if (mesh.userData.armL && mesh.userData.armR) {
								// loop52: 溜め中は汎用腕振り(境界t=0.30で右0.318/左0.159、
								// 火は×1.25/×1.15、水は-0.097)が効き、専用腕の開始0へ跳んでいた。
								// 境界の汎用値から当たる瞬間までに消える包絡でつなぐ
								// (当たる瞬間の専用腕の姿勢は従来どおり)。
								const el52 = a.meta && a.meta.element;
								// dragonClawは構え終わり0.28で汎用腕振りが右0.715/左0.3575のため、その値からつなぐ
								const genR = (a.type === "dragonClaw" ? .715 : .31812706396382734) * (el52 === "fire" ? 1.25 : 1) - (el52 === "water" ? .0970820393249937 : 0);
								const genL = (a.type === "dragonClaw" ? .3575 : .15906353198191367) * (el52 === "fire" ? 1.15 : 1) - (el52 === "water" ? .0970820393249937 : 0);
								const pbArm = phaseBlend(windupEnd, (a.type === "doubleSlap" ? .415 : a.type === "dragonClaw" ? .6 : a.type === "claw" ? .64 : .68) - windupEnd);
								if (isClawLike) {
									const claw = first ? impact : -impact;
									mesh.userData.armL.rotation.x = -.75 * eased + claw * 1.25 + genL * pbArm;
									mesh.userData.armR.rotation.x = -.75 * eased - claw * 1.25 + genR * pbArm;
									mesh.userData.armL.rotation.z = .58 * eased;
									mesh.userData.armR.rotation.z = -.58 * eased;
								} else {
									const hand = first ? impact : -impact;
									mesh.userData.armR.rotation.x = -.45 * eased + hand * 1.55 + genR * pbArm;
									mesh.userData.armL.rotation.x = -.2 * eased - hand * .35 + genL * pbArm;
									mesh.userData.armR.rotation.z = -.38 * eased + hand * .34;
									mesh.userData.armL.rotation.z = .18 * eased;
								}
							}
						}
						if (a.type === "doubleSlap" && tp >= .25 && !a.firstStrikeFx) {
							a.firstStrikeFx = true;
							triggerCameraShake(.08);
						}
						if (a.type === "doubleSlap" && tp >= .75 && !a.secondStrikeFx) {
							a.secondStrikeFx = true;
							triggerCameraShake(.11);
						}
					} else {
						const tp = (t - strikeEnd) / (1 - strikeEnd);
						const easedBack = 1 - Math.pow(1 - tp, 3);
						// 打撃の終わりの位置(reach)から戻る。0.18から戻すと一瞬で跳んでしまう
						const reachBack = a.type === "headbutt" ? 1.04 : isClawLike ? .92 : .82;
						mesh.position.x = a.baseX + a.dir.x * reachBack * (1 - easedBack);
						mesh.position.z = a.baseZ + a.dir.z * reachBack * (1 - easedBack);
						mesh.position.y = Math.sin(tp * Math.PI) * .035;
						mesh.rotation.x = (a.type === "headbutt" ? .24 : 0) * (1 - easedBack);
						// 打撃の終わりのひねり(claw 0.16 / それ以外 -0.12)から戻す。前フレームの値に頼ると基準リセットで跳ぶ
						// loop51: 頭突きは打撃中ひねっていないため、戻りで-0.12へ跳ばせない
						mesh.rotation.y = (mesh.userData.baseRotationY ?? (enemyBattleModels.includes(mesh) ? 0 : Math.PI)) + (a.type === "headbutt" ? 0 : isClawLike ? .16 : -.12) * (1 - easedBack);
						// loop52: 戻りで専用腕が汎用腕振りへ跳び戻り(爪-0.75→-0.914等)、
						// 腕z(爪±0.58・平手-0.38/0.18)は終わりまで残って跳んでいた。
						// 打撃終わりの専用腕の値から基準へなだらかに戻す。
						if (a.type !== "headbutt" && mesh.userData.armL && mesh.userData.armR) {
							const armBack = 1 - easedBack;
							if (isClawLike) {
								mesh.userData.armL.rotation.x = -.75 * armBack;
								mesh.userData.armR.rotation.x = -.75 * armBack;
								mesh.userData.armL.rotation.z = .58 * armBack;
								mesh.userData.armR.rotation.z = -.58 * armBack;
							} else {
								mesh.userData.armR.rotation.x = -.45 * armBack;
								mesh.userData.armL.rotation.x = -.2 * armBack;
								mesh.userData.armR.rotation.z = -.38 * armBack;
								mesh.userData.armL.rotation.z = .18 * armBack;
							}
						}
					}
					if (t >= 1) {
						mesh.position.set(a.baseX, 0, a.baseZ);
						mesh.scale.set(baseScale, baseScale, baseScale);
						mesh.rotation.x = 0;
						mesh.rotation.y = mesh.userData.baseRotationY ?? (enemyBattleModels.includes(mesh) ? 0 : Math.PI);
						mesh.rotation.z = 0;
						delete mesh.userData.atkAnim;
						if (typeof triggerSettleBounce === "function") triggerSettleBounce(mesh, a.type === "headbutt" ? 1 : .8);
					}
				} else {
					// 通常攻撃: 溜め(振りかぶり)→ 一気に繰り出す → 戻る、の3段階モーションに変更
					// (2026/07/27 修正: 以前は単調な往復の突進(sinカーブ1本)だけで、
					//  「前に出て突進してるだけ」に見えがちだったため、技を繰り出している
					//  感じが出るよう、溜めと加速感のあるリリースを追加した)
					// 2026/08/16 修正: 「敵の近接攻撃が、もっと味方まで歩いてきてから
					// 繰り出すようにしてほしい」との要望を受け、敵が攻撃するときだけ
					// 「溜め」だった最初の区間を「歩いて近づく」区間に置き換えた
					// (durationもtriggerAttackMotion側でenemyNormalDuration=1650msに延長済み)。
					// 味方の通常攻撃(isEnemy:false)は従来どおりの「軽く後ろに溜める」動き。
					const windupEnd = a.isEnemy ? .5 : .28;
					const releaseEnd = a.isEnemy ? .72 : .55;
					if (t < windupEnd) {
						const tp = t / windupEnd;
						if (a.isEnemy) {
							// 歩いて近づく: 距離の大半(0→0.62)をここで詰める。
							// sin波の上下動+左右のわずかな揺れで、一歩ずつ踏み出しているように見せる。
							const eased = 1 - Math.pow(1 - tp, 2);
							const approach = eased * .62;
							mesh.position.x = a.baseX + a.dir.x * approach;
							mesh.position.z = a.baseZ + a.dir.z * approach;
							const stepBob = Math.abs(Math.sin(tp * Math.PI * 3.5)) * .05;
							mesh.position.y = stepBob;
							const s = baseScale * (1 + Math.sin(tp * Math.PI * 3.5) * .02);
							mesh.scale.set(s, s, s);
							mesh.rotation.x = 0;
							// 歩み寄りに合わせて足も交互に動かす
							if (mesh.userData.legL && mesh.userData.legR) {
								const step = Math.sin(tp * Math.PI * 5) * .55;
								mesh.userData.legL.rotation.x = step;
								mesh.userData.legR.rotation.x = -step;
							}
							// 腕の振りかぶりは、歩み寄りの終盤(直前)にまとめて行う
							if (mesh.userData.armL && tp > .7) {
								const swingTp = (tp - .7) / .3;
								mesh.userData.armR.rotation.x = -swingTp * .85;
								// loop52: 敵だけ腕zが未設定で、繰り出し開始に0.35へ跳んでいた
								// (味方は溜めで0.35まで開く)。歩み寄り終盤で同じだけ開く。
								mesh.userData.armR.rotation.z = swingTp * .35;
								mesh.userData.armL.rotation.x = -swingTp * .45;
							}
						} else {
							// 味方は軽く身を沈め、右腕を大きく後ろへ振りかぶる
							const pull = Math.sin(tp * Math.PI * .5) * .22;
							mesh.position.x = a.baseX - a.dir.x * pull;
							mesh.position.z = a.baseZ - a.dir.z * pull;
							mesh.position.y = -Math.sin(tp * Math.PI * .5) * .04;
							const s = baseScale * (1 - tp * .05);
							mesh.scale.set(s * 1.03, s * .94, s * 1.03);
							mesh.rotation.x = -tp * .08;
							if (mesh.userData.armR) {
								mesh.userData.armR.rotation.x = -tp * 1.45;
								mesh.userData.armR.rotation.z = tp * .35;
							}
							if (mesh.userData.armL) {
								mesh.userData.armL.rotation.x = tp * .45;
							}
							if (mesh.userData.legL && mesh.userData.legR) {
								mesh.userData.legL.rotation.x = -tp * .35;
								mesh.userData.legR.rotation.x = tp * .45;
							}
						}
					} else if (t < releaseEnd) {
						const tp = (t - windupEnd) / (releaseEnd - windupEnd);
						const eased = 1 - Math.pow(1 - tp, 3);
						const lungeFrom = a.isEnemy ? .62 : -.22;
						const lungeTo = a.isEnemy ? 1.18 : 1.32;
						const lunge = lungeFrom + eased * (lungeTo - lungeFrom);
						mesh.position.x = a.baseX + a.dir.x * lunge;
						mesh.position.z = a.baseZ + a.dir.z * lunge;
						// loop51: 溜め/歩み寄り終わりの姿勢(味方sx0.979/sy0.893・y-0.04・傾き-0.08、
						// 敵0.98・y0.05・傾き0・腕-0.85/-0.45)から着弾までに消える包絡でつなぐ
						const pb = phaseBlend(windupEnd, releaseEnd - windupEnd);
						mesh.position.y = a.isEnemy ? Math.max(0, 1 - eased) * .02 + .03 * pb : Math.sin(tp * Math.PI) * .08 - .04 * pb;
						const s = baseScale * (.95 + eased * .18);
						mesh.scale.set(s + baseScale * (a.isEnemy ? .03 : .0285) * pb, s + baseScale * (a.isEnemy ? .03 : -.057) * pb, s + baseScale * (a.isEnemy ? .03 : .0285) * pb);
						mesh.rotation.x = -.06 + eased * .14 + (a.isEnemy ? .06 : -.02) * pb;
						if (mesh.userData.armR) {
							mesh.userData.armR.rotation.x = -1.45 + eased * 2.85 + (a.isEnemy ? .6 * pb : 0);
							mesh.userData.armR.rotation.z = .35 - eased * .55;
						}
						if (mesh.userData.armL) {
							mesh.userData.armL.rotation.x = .45 - eased * .95 - (a.isEnemy ? .9 * pb : 0);
						}
						if (mesh.userData.legL && mesh.userData.legR) {
							mesh.userData.legL.rotation.x = -.35 + eased * .85 + (a.isEnemy ? .35 * pb : 0);
							mesh.userData.legR.rotation.x = .45 - eased * .85 - (a.isEnemy ? .45 * pb : 0);
						}
					} else {
						const tp = (t - releaseEnd) / (1 - releaseEnd);
						const easedBack = 1 - Math.pow(1 - tp, 3);
						const peak = a.isEnemy ? 1.18 : 1.32;
						const lunge = peak * (1 - easedBack);
						mesh.position.x = a.baseX + a.dir.x * lunge;
						mesh.position.z = a.baseZ + a.dir.z * lunge;
						// 味方は軽やかなバックステップの跳ね戻りで着地する
						mesh.position.y = a.isEnemy ? 0 : Math.sin(tp * Math.PI) * .14;
						const s = baseScale * (1.13 - easedBack * .13);
						mesh.scale.set(s, s, s);
						mesh.rotation.x = .08 * (1 - easedBack);
						if (mesh.userData.armR) {
							mesh.userData.armR.rotation.x = 1.4 * (1 - easedBack);
							mesh.userData.armR.rotation.z = -.2 * (1 - easedBack);
						}
						if (mesh.userData.armL) {
							mesh.userData.armL.rotation.x = -.5 * (1 - easedBack);
						}
						if (mesh.userData.legL && mesh.userData.legR) {
							mesh.userData.legL.rotation.x = .5 * (1 - easedBack);
							mesh.userData.legR.rotation.x = -.4 * (1 - easedBack);
						}
					}
					if (t >= 1) {
						mesh.position.set(a.baseX, 0, a.baseZ);
						mesh.scale.set(baseScale, baseScale, baseScale);
						mesh.rotation.x = 0;
						if (mesh.userData.armR) {
							mesh.userData.armR.rotation.x = 0;
							mesh.userData.armR.rotation.z = 0;
						}
						if (mesh.userData.armL) {
							mesh.userData.armL.rotation.x = 0;
							mesh.userData.armL.rotation.z = 0;
						}
						if (mesh.userData.legL) mesh.userData.legL.rotation.x = 0;
						if (mesh.userData.legR) mesh.userData.legR.rotation.x = 0;
						delete mesh.userData.atkAnim;
						if (typeof triggerSettleBounce === "function") triggerSettleBounce(mesh, .7);
					}
				}
				// 2026/12/09 追加: キャラごとの動きの味付け(flavor)を、本体のモーションの上に重ねる。
				// 本体の長さ・当たる瞬間は変えず、途中の姿勢・軌道・伸び縮みだけをキャラごとに変える。
				// 包絡線 env は t=0 と t=1 で 0 になるので、終わりには元の姿勢にぴったり戻る。
				// 専用モーションが既にあるもの(おにぎりロードの槌・ボス必殺技)は重ねない。
				const cp = a.characterProfile;
				if (cp && t > 0 && t < 1 && !a.lordSmash && !a.bossUltimate) {
					const env = Math.sin(t * Math.PI);
					const amp = typeof cp.flavorAmp === "number" ? cp.flavorAmp : 1;
					const freq = typeof cp.flavorFreq === "number" ? cp.flavorFreq : 2;
					const spinDir = cp.spinDir === -1 ? -1 : 1;
					const dirLen = Math.hypot(a.dir.x, a.dir.z) || 1;
					const ndx = a.dir.x / dirLen;
					const ndz = a.dir.z / dirLen;
					const perpX = -ndz;
					const perpZ = ndx;
					const wave = Math.sin(t * Math.PI * freq);
					// 2026/12/09 修正: 転がる・回る本体モーションに回転の味付けを重ねると、軸が重なって
					// めちゃくちゃに転がって見える(ドーナツリングで指摘)。回転系の味付けは弱める
					const rotScale = a.type === "roll" || a.type === "spin" ? .3 : 1;
					// 全キャラ点検(2026/12/09): 本体と味付けが重なって崩れる組み合わせを弱める
					// ・撃つ技(bolt)の溜め中は位置の味付けを弱める(溜め中にふらふら動かない)
					// ・跳ぶ・体当たりの最中は上下の味付けを弱める(二重に跳ねない)
					// ・ゆれる本体(wobble)に伸縮の味付けを重ねるときは弱める(二重に潰れない)
					// boltの溜め中は弱めるが、発射の瞬間に急に強くなると跳んで見えるので、なだらかに戻す
					const moveScale = a.type !== "bolt" ? 1 : t < .4 ? .3 : t < .52 ? .3 + .7 * ((t - .4) / .12) : 1;
					const yScale = a.type === "jump" || a.type === "bodyslam" ? .4 : 1;
					const sqScale = a.type === "wobble" ? .5 : 1;
					// rotation.y の味付けは「本体が決めた向き+ひねり」で計算する。
					// 毎フレーム足すと積み上がって回り続ける(フレームレートでも変わる)ため、
					// 本体が向きを決め直したフレームではその値を基準にし、そうでないフレームでは前回の基準を使う
					let flavorTwist = 0;
					switch (cp.flavor) {
						case "zigzag": {
							const off = wave * .2 * amp * env * moveScale;
							mesh.position.x += perpX * off;
							mesh.position.z += perpZ * off;
							mesh.rotation.z += wave * .1 * amp * env;
							break;
						}
						case "doubleHop": {
							mesh.position.y += Math.abs(Math.sin(t * Math.PI * 2)) * .24 * amp * env * yScale * moveScale;
							const sq = 1 - Math.abs(Math.cos(t * Math.PI * 2)) * .08 * amp * env * sqScale;
							mesh.scale.set(mesh.scale.x / Math.max(.6, sq), mesh.scale.y * sq, mesh.scale.z / Math.max(.6, sq));
							break;
						}
						case "corkscrew": {
							// ひねりは終わりに元の向きへ戻る形にする(途中で切れると向きが跳ぶ)
							flavorTwist = rotScale >= 1 ? spinDir * (t * t * (3 - 2 * t)) * Math.PI * 2 : spinDir * env * Math.PI * .6 * amp * rotScale;
							mesh.position.y += env * .16 * amp * yScale * moveScale;
							mesh.rotation.z += Math.sin(t * Math.PI * 2) * .08 * amp;
							break;
						}
						case "sideSway": {
							mesh.rotation.z += wave * .24 * amp * env;
							mesh.position.x += perpX * wave * .1 * amp * env;
							mesh.position.z += perpZ * wave * .1 * amp * env;
							break;
						}
						case "stretch": {
							const st = 1 + env * .26 * amp * sqScale;
							mesh.scale.set(mesh.scale.x * (1 - env * .1 * amp * sqScale), mesh.scale.y * st, mesh.scale.z * (1 - env * .1 * amp * sqScale));
							mesh.position.y += env * .1 * amp * yScale * moveScale;
							break;
						}
						case "squash": {
							const st = 1 - env * .22 * amp * sqScale;
							mesh.scale.set(mesh.scale.x * (1 + env * .16 * amp * sqScale), mesh.scale.y * st, mesh.scale.z * (1 + env * .16 * amp * sqScale));
							mesh.position.y += Math.abs(Math.sin(t * Math.PI * 2)) * .1 * amp * env * yScale * moveScale;
							break;
						}
						case "backflipTilt": {
							mesh.rotation.x += spinDir * env * .45 * amp;
							mesh.position.y += env * .2 * amp;
							break;
						}
						case "orbit": {
							const ang = t * Math.PI * 2 * spinDir;
							mesh.position.x += Math.sin(ang) * .22 * amp * rotScale * moveScale;
							mesh.position.z += (1 - Math.cos(ang)) * .12 * amp * (a.isEnemy ? -1 : 1) * rotScale * moveScale;
							mesh.position.y += env * .14 * amp * yScale * moveScale;
							flavorTwist = spinDir * env * Math.PI * .8 * rotScale;
							break;
						}
						case "tremble": {
							mesh.rotation.z += Math.sin(t * Math.PI * 24) * .055 * amp * env * lateralSway;
							mesh.rotation.x += Math.cos(t * Math.PI * 19) * .04 * amp * env;
							mesh.position.y += Math.abs(Math.sin(t * Math.PI * 12)) * .03 * amp * env;
							break;
						}
						case "wave": {
							mesh.rotation.x += wave * .2 * amp * env;
							mesh.position.y += Math.sin(t * Math.PI * freq * .5) * .1 * amp * env;
							mesh.rotation.z += Math.cos(t * Math.PI * freq) * .08 * amp * env;
							break;
						}
						case "stompSteps": {
							mesh.position.y += Math.abs(Math.sin(t * Math.PI * 3)) * .13 * amp * env * yScale * moveScale;
							mesh.rotation.x += Math.abs(Math.sin(t * Math.PI * 3)) * .07 * amp * env;
							const st = 1 + Math.sin(t * Math.PI * 6) * .04 * amp * env;
							mesh.scale.set(mesh.scale.x * st, mesh.scale.y / st, mesh.scale.z * st);
							break;
						}
						case "glide": {
							mesh.position.y += env * .32 * amp * yScale * moveScale;
							mesh.rotation.z += Math.sin(t * Math.PI) * .1 * amp * spinDir;
							mesh.rotation.x += env * .1 * amp;
							break;
						}
						case "dashPause": {
							const surge = Math.sin(t * Math.PI * 2) * .14 * amp * env * moveScale;
							mesh.position.x += ndx * surge;
							mesh.position.z += ndz * surge;
							mesh.rotation.x += env * .08 * amp;
							break;
						}
						case "spinTwirl": {
							flavorTwist = rotScale >= 1 ? spinDir * (t * t * (3 - 2 * t)) * Math.PI * 2 : spinDir * env * Math.PI * .5 * rotScale;
							mesh.position.y += env * .12 * amp;
							break;
						}
						case "bowDip": {
							mesh.rotation.x += env * .34 * amp;
							mesh.position.y -= env * .07 * amp;
							mesh.scale.set(mesh.scale.x * (1 + env * .06 * amp), mesh.scale.y * (1 - env * .1 * amp), mesh.scale.z * (1 + env * .06 * amp));
							break;
						}
						case "riseTwist": {
							mesh.position.y += env * .26 * amp;
							flavorTwist = spinDir * env * Math.PI * .7 * amp * rotScale;
							mesh.rotation.z += Math.sin(t * Math.PI * 2) * .06 * amp;
							break;
						}
						default: {
							mesh.position.y += env * .08 * amp;
							mesh.rotation.z += wave * .06 * amp * env;
							break;
						}
					}
					if (flavorTwist !== 0) {
						const baseYNow = mesh.rotation.y;
						const baseContribution = typeof a._flavorLastY === "number" && Math.abs(baseYNow - a._flavorLastY) < 1e-9 && typeof a._flavorBaseY === "number" ? a._flavorBaseY : baseYNow;
						a._flavorBaseY = baseContribution;
						mesh.rotation.y = baseContribution + flavorTwist;
						a._flavorLastY = mesh.rotation.y;
					}
					// 腕の使い方もキャラごとに変える(腕があるモデルだけ。手足を新しく作ることはしない)
					// 差分だけ控え、applyMotionParts の後で重ねる(上書きで消えたり、zが蓄積したりしないため)
					if (a.type !== "fishing" && mesh.userData.armL && mesh.userData.armR && cp.armStyle && cp.armStyle !== "none") {
						const armWave = Math.sin(t * Math.PI * freq) * .35 * amp * env;
						const d = a._armFlavorDelta || (a._armFlavorDelta = {});
						if (cp.armStyle === "alternate") {
							d.lx = (d.lx || 0) + armWave;
							d.rx = (d.rx || 0) - armWave;
						} else if (cp.armStyle === "right") {
							d.rx = (d.rx || 0) + armWave * 1.4;
							d.lx = (d.lx || 0) + mesh.userData.armL.rotation.x * -.45;
						} else if (cp.armStyle === "left") {
							d.lx = (d.lx || 0) + armWave * 1.4;
							d.rx = (d.rx || 0) + mesh.userData.armR.rotation.x * -.45;
						} else if (cp.armStyle === "spread") {
							const signL = typeof window.armOutwardSign === "function" ? window.armOutwardSign(mesh.userData.armL) : -1;
							const signR = typeof window.armOutwardSign === "function" ? window.armOutwardSign(mesh.userData.armR) : 1;
							d.lz = (d.lz || 0) + signL * env * .3 * amp;
							d.rz = (d.rz || 0) + signR * env * .3 * amp;
						} else if (cp.armStyle === "pump") {
							const pump = Math.abs(Math.sin(t * Math.PI * 3)) * .5 * amp * env;
							d.lx = (d.lx || 0) - pump;
							d.rx = (d.rx || 0) - pump;
						} else {
							d.lx = (d.lx || 0) + armWave * .6;
							d.rx = (d.rx || 0) + armWave * .6;
						}
					}
				}
				// 2026/12/10 試作(sharp代表): 本体と味付けの上に、命中で伸びて戻りで弾む体の伸び縮みを重ねる。
				// 丸い球状のキャラは手足を作らず、この伸び縮みだけで表現する。当たる瞬間は変えない
				if (cp && cp.swingSharp && t > 0 && t < 1 && !a.lordSmash) {
					const pulseStrikeT = a.type === "bolt" ? .46 : a.type === "doubleSlap" ? .415 : attackStrikeRatioFor(a);
					const pulse = sharpBodyPulse(t, pulseStrikeT);
					mesh.scale.set(mesh.scale.x * pulse.sxz, mesh.scale.y * pulse.sy, mesh.scale.z * pulse.sxz);
				}
				// 2026/12/11 追加: 爆発系の技は、溜めで膨らんで震え、当たる瞬間に爆発し、
				// 反動で後ろへ押されて潰れる。爆発の演出は当たる瞬間に1回だけ出す。
				// 攻撃時間と当たる瞬間は元のモーションのまま変えない
				if (a.explosion && t > 0 && t < 1 && !a.lordSmash && !a.bossUltimate) {
					const exStrikeT = a.type === "bolt" ? .46 : a.type === "doubleSlap" ? .415 : attackStrikeRatioFor(a);
					const ex = explosionBodyPulse(t, exStrikeT);
					mesh.scale.set(mesh.scale.x * ex.sxz, mesh.scale.y * ex.sy, mesh.scale.z * ex.sxz);
					const exDirLen = Math.hypot(a.dir.x, a.dir.z) || 1;
					const edx = a.dir.x / exDirLen;
					const edz = a.dir.z / exDirLen;
					if (ex.recoil > 0) {
						mesh.position.x -= edx * .42 * ex.recoil;
						mesh.position.z -= edz * .42 * ex.recoil;
						mesh.rotation.x -= .16 * ex.recoil * (a.isEnemy ? -1 : 1);
					}
					if (ex.charge > 0) {
						// 溜めの震え: 爆発が近づくほど細かく震える
						const tremble = Math.sin(t * 140) * .012 * ex.charge;
						mesh.position.x += tremble;
						mesh.position.y += Math.abs(Math.sin(t * 110)) * .008 * ex.charge;
					}
					if (!a.explosionFired && t >= exStrikeT) {
						a.explosionFired = true;
						spawnExplosionBurstFX(mesh);
					}
				}
				// 2026/12/11 追加: ため攻撃の解放は、ためた力を一気に放つ見せ方にする。
				// 当たる瞬間までは膨らみ、当たる瞬間に閃光と伸び、戻りでひと弾みする。
				// 攻撃時間と当たる瞬間は元のモーションのまま変えない
				if (a.chargeRelease && t > 0 && t < 1 && !a.lordSmash && !a.bossUltimate) {
					const crStrikeT = a.type === "bolt" ? .46 : a.type === "doubleSlap" ? .415 : attackStrikeRatioFor(a);
					const cr = chargeReleasePulse(t, crStrikeT);
					mesh.scale.set(mesh.scale.x * cr.sxz, mesh.scale.y * cr.sy, mesh.scale.z * cr.sxz);
					if (cr.swell > 0) mesh.position.x += Math.sin(t * 120) * .008 * cr.swell;
					if (!a.chargeReleaseFired && t >= crStrikeT) {
						a.chargeReleaseFired = true;
						spawnChargeReleaseFX(mesh, a.meta ? a.meta.element : null);
					}
				}
				// 2026/12/11 追加: 背水の一撃は、HPが低いほど「背水」感を強くする。
				// 当たる前は赤〜橙の光の粒と震え、当たる瞬間は強さに応じた閃光と火花。
				// 倍率の式(1.2+(1-HP割合)×1.8)と見た目の強さが連動する。攻撃時間と当たる瞬間は不変。
				if (a.desperateIntensity > 0 && t > 0 && t < 1 && !a.lordSmash && !a.bossUltimate) {
					const dStrikeT = a.type === "bolt" ? .46 : a.type === "doubleSlap" ? .415 : attackStrikeRatioFor(a);
					const inten = a.desperateIntensity;
					if (t < dStrikeT) {
						// loop50: 膨らみ(sx最大1.05・sy1.03)と震えが着弾瞬間に
						// まとめて切れ、大きさが1フレームで跳んでいた。打撃の山と
						// 同じ幅で着弾へ向けて消してつなぐ(閃光の時刻は不変)。
						const dDt = (t - dStrikeT) / .055;
						const rise = Math.min(1, t / Math.max(.05, dStrikeT)) * (1 - Math.exp(-dDt * dDt));
						mesh.position.x += Math.sin(t * 150) * .014 * inten * rise;
						const swell = 1 + .05 * inten * rise;
						mesh.scale.set(mesh.scale.x * swell, mesh.scale.y * (1 + .03 * inten * rise), mesh.scale.z * swell);
						const nowMs = battleNow();
						if (nowMs - (a.desperateLastSpawn || 0) >= 70) {
							a.desperateLastSpawn = nowMs;
							spawnDesperateAuraParticle(mesh, inten);
						}
					} else if (!a.desperateFired) {
						a.desperateFired = true;
						spawnDesperateBurstFX(mesh, inten);
					}
				}
				// 2026/12/09 追加: パーツ(腕・爪・帽子・しっぽなど)を構え→発動→余韻の3拍子で振らせる。
				// 当たる瞬間は本体と同じ比率を使う。終わりには元の角度に戻る
				if (!a.lordSmash && !a.bossUltimate && typeof applyMotionParts === "function") {
					if (t >= 1) {
						resetMotionParts(mesh);
					} else if (t > 0) {
						const partStrikeT = a.type === "bolt" ? .46 : a.type === "doubleSlap" ? .415 : attackStrikeRatioFor(a);
						applyMotionParts(mesh, t, partStrikeT, a.type, cp);
						// 2026/12/29監査続き: 竿を置いた後で両手を握りへ寄せ指を握り込む(GLB版のみ)
						if (a.type === "fishing" && mesh.userData && mesh.userData.isTakeoGlb && typeof window.applyTakeoRodGrip === "function") {
							const fpGrip = fishingMotionPose(t);
							window.applyTakeoRodGrip(mesh, fpGrip.stance * (1 - fpGrip.lift));
						}
					}
				}
				// 腕味付けの差分を最後に重ねる。zは前フレーム分を引いてから足し、蓄積させない
				if (a._armFlavorDelta && mesh.userData.armL && mesh.userData.armR) {
					const d = a._armFlavorDelta;
					mesh.userData.armL.rotation.x += d.lx || 0;
					mesh.userData.armR.rotation.x += d.rx || 0;
					mesh.userData.armL.rotation.z += (d.lz || 0) - (a._armZAppliedL || 0);
					mesh.userData.armR.rotation.z += (d.rz || 0) - (a._armZAppliedR || 0);
					a._armZAppliedL = d.lz || 0;
					a._armZAppliedR = d.rz || 0;
					a._armFlavorDelta = null;
				}
				// 2026/12/09 追加(迫力): 当たる瞬間の前後で「溜め→打撃」のメリハリを強める。
				// 当たる直前に少し引いて縮み、当たる瞬間に前へ伸びて潰れる(オーバーシュート)。
				// 本体の長さ・当たる瞬間は変えない。包絡線は両端で0なので終わりには元に戻る。
				if (t > 0 && t < 1 && !a.lordSmash && !a.bossUltimate && a.type !== "breath" && a.type !== "fishing") {
					// 体当たりは本体が大きく膨らむので、打撃の伸縮は弱める(重なって膨らみすぎない)
					const punchAmp = (cp && typeof cp.flavorAmp === "number" ? .75 + cp.flavorAmp * .45 : 1) * (a.type === "bodyslam" ? .45 : 1);
					const dirLenP = Math.hypot(a.dir.x, a.dir.z) || 1;
					const pdx = a.dir.x / dirLenP;
					const pdz = a.dir.z / dirLenP;
					const strikeRatios = a.type === "bolt" ? [.46] : a.type === "doubleSlap" ? [.415, .645] : [attackStrikeRatioFor(a)];
					for (const strikeT of strikeRatios) {
						// 打撃: 当たる瞬間に前へ伸びて潰れる
						const dt = (t - strikeT) / .055;
						const punch = Math.exp(-dt * dt);
						// 溜め: 当たる直前に少し引く
						// loop50: 溜めの引き(位置-0.10・sx1.05・sy0.93)が着弾瞬間に
						// まとめて切れ、打撃の山と合わせて位置+0.10・大きさが
						// 1フレームで跳んでいた。打撃の山が立ち上がる分だけ溜めを
						// 引いてつなぐ(着弾の姿勢・時刻は従来どおり)。
						if (t > strikeT - .22 && t < strikeT) {
							const anti = (t - (strikeT - .22)) / .22;
							const antiE = anti * anti * (1 - punch);
							mesh.position.x -= pdx * .1 * antiE * punchAmp;
							mesh.position.z -= pdz * .1 * antiE * punchAmp;
							mesh.scale.set(mesh.scale.x * (1 + antiE * .05), mesh.scale.y * (1 - antiE * .07), mesh.scale.z * (1 + antiE * .05));
						}
						if (punch > .01) {
							mesh.position.x += pdx * .16 * punch * punchAmp;
							mesh.position.z += pdz * .16 * punch * punchAmp;
							mesh.scale.set(mesh.scale.x * (1 + punch * .17 * punchAmp), mesh.scale.y * (1 - punch * .14 * punchAmp), mesh.scale.z * (1 + punch * .17 * punchAmp));
						}
					}
				}
				// 2027/01/02 kani指摘: ラスボス攻撃の豪華化(ため→振り上げ間→
				// 突進→着弾の大きさ→反動→戻り)。前後・上下・伸縮・前傾だけを
				// 重ね、横ずれ・横傾き・ひねりは足さない。山は当たる瞬間に合わせ、
				// 攻撃時間・ダメージ時刻・数値は変えない。ブレス必殺は噴火と
				// シェイクが既にあるため、着弾の土煙・シェイクは重ねない。
				if (a.finalBossGrand > 0 && t > 0 && t < 1 && !a.lordSmash && a.type !== "flee") {
					const grandStrikeT = typeof a.timingStrikeRatio === "number" ? a.timingStrikeRatio : attackStrikeRatioFor(a);
					const grand = finalBossGrandPose(t, grandStrikeT, a.finalBossGrand);
					a.grandPhase = grand.phase;
					const grandDirLen = Math.hypot(a.dir.x, a.dir.z) || 1;
					mesh.position.x += a.dir.x / grandDirLen * grand.fwd;
					mesh.position.z += a.dir.z / grandDirLen * grand.fwd;
					mesh.position.y += grand.y;
					mesh.scale.set(mesh.scale.x * (1 + grand.sxz), mesh.scale.y * (1 + grand.sy), mesh.scale.z * (1 + grand.sxz));
					mesh.rotation.x += grand.lean * (a.dir && a.dir.z < 0 ? -1 : 1);
					if (!a.grandImpactDone && t >= grandStrikeT) {
						a.grandImpactDone = true;
						if (a.type !== "breath") {
							triggerCameraShake(Math.min(.3, .15 * a.finalBossGrand));
							try {
								spawnImpactDust(mesh, 1.7 * a.finalBossGrand);
							} catch (err) {}
						}
					}
				}
				// 2026/12/13 ユーザー指示: ゴーレム/龍の技の溜め(外側の体)。
				// 前半は後ろへ引いて沈み、細かく震えながら力をため、着弾へ向けて戻る。
				// 素材モデルでは内側の咆哮/構えと重なり、手組みモデルでも溜めが読める。
				// 技全体の長さと当たる瞬間は変えない(包絡線は両端で0)。
				if (a.bossSkillCharge && t > 0 && t < 1) {
					const chargeEnd = .34;
					const gather = t < chargeEnd ? Math.sin(t / chargeEnd * Math.PI * .5) : Math.max(0, 1 - (t - chargeEnd) / .22);
					if (gather > .01) {
						const dirLenC = Math.hypot(a.dir.x, a.dir.z) || 1;
						mesh.position.x -= a.dir.x / dirLenC * .16 * gather;
						mesh.position.z -= a.dir.z / dirLenC * .16 * gather;
						mesh.position.x += Math.sin(t * Math.PI * 36) * .012 * gather;
						mesh.scale.set(mesh.scale.x * (1 + gather * .06), mesh.scale.y * (1 - gather * .09), mesh.scale.z * (1 + gather * .06));
						mesh.rotation.x -= gather * .1;
						if (mesh.userData.armL && mesh.userData.armR) {
							mesh.userData.armL.rotation.x -= gather * .55;
							mesh.userData.armR.rotation.x -= gather * .55;
						}
					}
				}
				// 2026/12/13 作り直し: 桜餅の通常攻撃・攻撃技は、汎用 wobble の
				// 震えと浮遊ではなく「潰れて溜める→伸びて押し出す→ぷるんと収まる」
				// 専用ポーズを重ねる。長さと当たる瞬間は元のモーションのまま。
				if (typeof isSakuramochiMesh === "function" && isSakuramochiMesh(mesh, a.characterProfile) && !a.bossUltimate && !a.lordSmash) {
					// 総攻撃は全員 normal(味方0.55)としてダメージが入るため、
					// 桜餅ポーズも normal の比率に合わせる(既定0.625だと86ms遅れる)
					const sakuraStrikeT = a.type === "bolt" ? .46 : a.type === "doubleSlap" ? .645 : typeof a.travelStrike === "number" ? a.travelStrike : a.type === "normal" ? a.isEnemy ? ATTACK_MOTION_STRIKE_RATIOS.normal_enemy : ATTACK_MOTION_STRIKE_RATIOS.normal_ally : ATTACK_MOTION_STRIKE_RATIOS[a.type] ?? SAKURAMOCHI_MOTION.attack.strike;
					if (t >= 1) {
						resetSakuramochiParts(mesh);
					} else if (t > 0) {
						const pose = sakuramochiMotionPose("attack", t, sakuraStrikeT);
						mesh.scale.set(mesh.scale.x * (1 + pose.spreadXZ), mesh.scale.y * (1 + pose.squashY), mesh.scale.z * (1 + pose.spreadXZ));
						mesh.position.y += pose.hop - pose.sink;
						mesh.rotation.x += pose.lean * (a.isEnemy ? -1 : 1);
						mesh.rotation.z += pose.tilt;
						applySakuramochiPartPose(mesh, pose);
						// 花びらFXはポーズの山ではなく実際の着弾時刻に出す。
						// boltは発射0.46・着弾0.74、doubleSlapは1発目0.415・2発目0.645に分け、
						// 粒子総数は通常と同じ14個に収める。
						const fxTimes = a.type === "doubleSlap" ? [.415, .645] : a.type === "bolt" ? [BOLT_MOTION.strike] : [sakuraStrikeT];
						a.sakuramochiFxCount = a.sakuramochiFxCount || 0;
						while (a.sakuramochiFxCount < fxTimes.length && t >= fxTimes[a.sakuramochiFxCount]) {
							a.sakuramochiFxCount++;
							try {
								spawnSakuramochiPetalFX(mesh, a.meta && a.meta.targetMesh || null, fxTimes.length > 1 ? .5 : 1);
							} catch (e) {}
						}
					}
				}
				// 2026/12/03 追加: 近接攻撃の「相手の前まで近づく」移動を、上のモーションが
				// 決めた位置へ上乗せする。着弾の瞬間(t = travelStrike)に相手の手前に着き、
				// モーションの終わりには元の位置に戻る。上の各分岐は位置を毎フレーム
				// 定位置から計算し直すので、ここで足すだけで全モーションに効く。
				if (typeof a.travelX === "number" && typeof a.travelZ === "number") {
					const travelEnv = attackApproachEnvelope(t, typeof a.travelStrike === "number" ? a.travelStrike : .5);
					if (travelEnv > 0) {
						mesh.position.x += a.travelX * travelEnv;
						mesh.position.z += a.travelZ * travelEnv;
					}
				}
				// loop9: 上書きブレンド200ms。本体・腕脚・パーツ(x/z含む)を
				// 上書き前の姿勢から新しい攻撃姿勢へ寄せる。着弾時刻は不変。
				if (a.overwriteBlend && applyPoseBlendFrom(mesh, a.overwriteBlend, 200)) delete a.overwriteBlend;
			} else if (mesh.userData.settleAnim) {
				// 2026/09/16 追加: 「着地オーバーシュート(動きの最後に少し行き過ぎて戻る、
				// バネっぽい動き)がほしい」との要望を受けて追加。既存のatkAnim各分岐は
				// どれも最後にt>=1でピッタリ基準位置/スケールへ戻すだけ(オーバーシュート無し)
				// だったので、各分岐を書き換える代わりに、攻撃モーション終了時に共通で
				// 差し込める「着地後のひと弾み」を1つだけ用意する方式にした。
				// 減衰する正弦波(バネの動き)でスケールを基準値より一瞬だけ行き過ぎさせてから収束させる。
				const sa = mesh.userData.settleAnim;
				const t = Math.min(1, (battleNow() - sa.start) / sa.duration);
				const decay = 1 - t;
				const wobble = Math.sin(t * Math.PI * 2.4) * .07 * sa.strength * decay * decay;
				const s = baseScale * (1 + wobble);
				mesh.scale.set(s, s * (1 - wobble * .6), s);
				mesh.position.x = bx;
				mesh.position.z = bz;
				mesh.position.y = Math.max(0, -wobble) * .5;
				if (t >= 1) {
					mesh.scale.set(baseScale, baseScale, baseScale);
					mesh.position.set(bx, 0, bz);
					delete mesh.userData.settleAnim;
				}
			} else if (mesh.userData.hitAnim) {
				const h = mesh.userData.hitAnim;
				h.displayed = true;
				const t = Math.min(1, (battleNow() - h.start) / h.duration);
				// 2026/12/03 追加: ひるみの倍率(おにぎりロードだけ triggerHitReaction で入る。
				// 小さいダメージ=0.12でほぼ動かず、大きいダメージ=1.25で大きくのけぞる。他は1=今まで通り)
				const flinch = h.flinchScale ?? 1;
				// 被弾時の衝撃スケール(潰れ・跳ね返り)
				const squash = Math.sin(t * Math.PI);
				const s = baseScale * (1 - squash * (h.critical ? .22 : h.weak ? .2 : h.big ? .18 : .14) * flinch);
				mesh.scale.set(s * (1 + squash * .12), s * (1 - squash * .15), s * (1 + squash * .12));
				// 左右の衝撃ブレ
				const shake = Math.sin(t * Math.PI * 6) * (h.critical ? .12 : h.big ? .09 : .06) * flinch * (1 - t);
				const dirX = h.directionX ?? 0;
				const dirZ = h.directionZ ?? (bz < 0 ? -1 : 1);
				const knockPower = (h.critical ? .36 : h.weak ? .32 : h.big ? .26 : .18) * flinch;
				const knockEased = t < .22 ? t / .22 : 1 - Math.pow((t - .22) / .78, 2);
				mesh.position.x = bx + knockEased * knockPower * dirX - shake * dirZ;
				mesh.position.z = bz + knockEased * knockPower * dirZ + shake * dirX;
				// 押し出される弧: 地面を滑るのではなく、少し浮いて後ろへ下がる
				// 高さと傾きは毎フレーム基準から決める(足すと積み上がって上に飛んでしまう)
				mesh.position.y = knockEased * (1 - knockEased) * 4 * .05 * flinch;
				mesh.rotation.z = 0;
				// 衝撃でのけぞる角度
				mesh.rotation.x = -knockEased * (h.critical ? .26 : h.weak ? .24 : h.big ? .18 : .12) * flinch * (dirZ < 0 ? -1 : 1);
				// 2026/12/09 追加: 被弾の反応もキャラごとに変える(hitStyle)。
				// triggerHitReaction がプロファイルから入れる。無いときは今まで通り。
				const hitStyle = typeof h.hitStyle === "string" ? h.hitStyle : "recoil";
				const hitAmp = (typeof h.hitAmp === "number" ? h.hitAmp : 1) * flinch;
				const hitEnv = Math.sin(t * Math.PI);
				if (hitStyle === "spin") {
					// 2026/12/09 修正: 一回転は不自然だったので、よろけの回転+傾き+後ろへのずれにする
					mesh.rotation.y = (mesh.userData.baseRotationY ?? (allyModels.includes(mesh) ? Math.PI : 0)) + hitEnv * .45 * hitAmp * (h.spinDir === -1 ? -1 : 1);
					mesh.rotation.z += hitEnv * .14 * hitAmp * (h.spinDir === -1 ? 1 : -1);
					mesh.position.x += hitEnv * .1 * hitAmp * dirX;
					mesh.position.z += hitEnv * .1 * hitAmp * dirZ;
				} else if (hitStyle === "hop") {
					// 2026/12/09 修正: まっすぐ上へ飛ぶだけだと不自然なので、後ろへ跳ねる弧にする
					mesh.position.y += hitEnv * .12 * hitAmp;
					mesh.position.x += hitEnv * .24 * hitAmp * dirX;
					mesh.position.z += hitEnv * .24 * hitAmp * dirZ;
				} else if (hitStyle === "squash") {
					const sq2 = 1 - hitEnv * .2 * hitAmp;
					mesh.scale.set(mesh.scale.x * (1 + hitEnv * .16 * hitAmp), mesh.scale.y * sq2, mesh.scale.z * (1 + hitEnv * .16 * hitAmp));
				} else if (hitStyle === "shake") {
					mesh.position.x += Math.sin(t * Math.PI * 14) * .07 * hitAmp * (1 - t);
					mesh.rotation.z = Math.sin(t * Math.PI * 10) * .1 * hitAmp * (1 - t);
				} else if (hitStyle === "lean") {
					mesh.rotation.z = hitEnv * .3 * hitAmp * (dirX >= 0 ? -1 : 1);
					mesh.position.x += hitEnv * .08 * hitAmp * dirX;
					mesh.position.z += hitEnv * .08 * hitAmp * dirZ;
				} else if (hitStyle === "slide") {
					mesh.position.x += knockEased * .22 * hitAmp * dirX;
					mesh.position.z += knockEased * .22 * hitAmp * dirZ;
					mesh.rotation.x *= .5;
				} else if (hitStyle === "tremble") {
					mesh.rotation.z = Math.sin(t * Math.PI * 26) * .06 * hitAmp * (1 - t);
					mesh.position.y += Math.abs(Math.sin(t * Math.PI * 10)) * .04 * hitAmp * (1 - t);
				}
				// 2026/12/09 追加(迫力): 弱点をつかれたときは、のけぞったあと少しふらつく(よろけ)
				if (h.weak) mesh.rotation.z += Math.sin(t * Math.PI * 3) * .13 * flinch * (1 - t);
				// 2026/12/09 追加: パーツも一緒にのけぞる(腕は後ろへ、帽子は傾く)
				const hitParts = mesh.userData.motionParts;
				if (hitParts && hitParts.length) {
					for (const p of hitParts) {
						if (!p.node) continue;
						if (p.role === "armR" || p.role === "armL" || p.role === "sideR" || p.role === "sideL" || p.role === "front" || p.role === "weapon") p.node.rotation.x = p.baseX - hitEnv * .45 * hitAmp;
						else if (p.role === "head") p.node.rotation.x = p.baseX + hitEnv * .22 * hitAmp;
						else if (p.role === "top") p.node.rotation.z = p.baseZ + hitEnv * .18 * hitAmp;
						else if (p.role === "back") p.node.rotation.x = p.baseX + hitEnv * .3 * hitAmp;
					}
				}
				// loop9: 被弾開始のパーツ角から約120msで被弾姿勢へ寄せる
				{
					const hk = Math.min(1, t / .3);
					blendPartPoseStart(mesh, h.startPartPose, hk * hk * (3 - 2 * hk), (role) => role !== "top" && role !== "legL" && role !== "legR", (role) => role === "top");
				}
				// 2026/12/13 作り直し: 桜餅の被弾は跳ねず、ぷるんと潰れて
				// 腕を顔の前へすぼめる。汎用パーツのけぞりのあとに上書きする。
				if (typeof isSakuramochiMesh === "function" && isSakuramochiMesh(mesh)) {
					if (t >= 1) resetSakuramochiParts(mesh);
					else {
						const pose = sakuramochiMotionPose("hit", t);
						mesh.scale.set(mesh.scale.x * (1 + pose.spreadXZ * .6), mesh.scale.y * (1 + pose.squashY * .6), mesh.scale.z * (1 + pose.spreadXZ * .6));
						mesh.rotation.z += pose.tilt;
						applySakuramochiPartPose(mesh, pose);
					}
				}
				if (t >= 1) {
					mesh.scale.set(baseScale, baseScale, baseScale);
					mesh.position.set(bx, 0, bz);
					mesh.rotation.x = 0;
					mesh.rotation.z = 0;
					mesh.rotation.y = mesh.userData.baseRotationY ?? (allyModels.includes(mesh) ? Math.PI : 0);
					if (typeof resetMotionParts === "function") resetMotionParts(mesh);
					delete mesh.userData.hitAnim;
				}
			} else if (mesh.userData.defendAnim) {
				const d = mesh.userData.defendAnim;
				const t = Math.min(1, (battleNow() - d.start) / d.duration);
				const dip = Math.sin(t * Math.PI) * .14;
				const s = baseScale * (1 + dip * .4);
				mesh.scale.set(s, s * (1 - dip * .5), s);
				mesh.position.y = 0;
				mesh.position.x = bx;
				mesh.position.z = bz;
				// 2026/12/09 追加: ぼうぎょの構えもキャラごとに変える(defendStyle)
				const defendEnv = Math.sin(t * Math.PI);
				const baseRotYDef = mesh.userData.baseRotationY ?? (allyModels.includes(mesh) ? Math.PI : 0);
				if (d.defendStyle === "brace") {
					mesh.rotation.x = defendEnv * .18;
					mesh.scale.set(s * (1 + defendEnv * .1), s * (1 - defendEnv * .08), s * (1 + defendEnv * .1));
					if (mesh.userData.armL && mesh.userData.armR) {
						mesh.userData.armL.rotation.x = -.7 * defendEnv;
						mesh.userData.armR.rotation.x = -.7 * defendEnv;
					}
				} else if (d.defendStyle === "hopBack") {
					mesh.position.y += defendEnv * .2;
					mesh.position.z = bz + defendEnv * .22 * (bz < 0 ? -1 : 1);
				} else if (d.defendStyle === "spinGuard") {
					// 敵に背を向けてしまう半回転ではなく、身をかわす程度の回転にする
					mesh.rotation.y = baseRotYDef + defendEnv * Math.PI * .35 * (d.spinDir === -1 ? -1 : 1);
				} else if (d.defendStyle === "tremble") {
					mesh.rotation.z = Math.sin(t * Math.PI * 18) * .05 * defendEnv;
				} else if (d.defendStyle === "dip") {
					mesh.position.y = 0;
					mesh.rotation.x = defendEnv * .22;
				}
				// 2026/12/09 追加: パーツも構える(腕・横の部品を前へ、頭は少し下げる)
				const defendParts = mesh.userData.motionParts;
				if (defendParts && defendParts.length) {
					for (const p of defendParts) {
						if (!p.node) continue;
						if (p.role === "armR" || p.role === "armL" || p.role === "sideR" || p.role === "sideL" || p.role === "front" || p.role === "weapon") p.node.rotation.x = p.baseX - defendEnv * .5;
						else if (p.role === "head") p.node.rotation.x = p.baseX + defendEnv * .12;
						else if (p.role === "top") p.node.position.y = p.basePosY - defendEnv * .02;
					}
				}
				// loop9: 防御開始のパーツ角から約175msで構えへ寄せる。
				// brace の腕も開始角から寄せる(パーツと同一ノードなら二重にしない)。
				{
					const dk = Math.min(1, t / .25);
					const de = dk * dk * (3 - 2 * dk);
					blendPartPoseStart(mesh, d.startPartPose, de, (role) => role === "armR" || role === "armL" || role === "sideR" || role === "sideL" || role === "front" || role === "weapon" || role === "head", undefined, (role) => role === "top");
					if (d.defendStyle === "brace" && d.startPartPose) {
						const partNodes = new Set((mesh.userData.motionParts || []).map((pp) => pp && pp.node));
						for (const [node, saved] of [[mesh.userData.armL, d.startPartPose.armL], [mesh.userData.armR, d.startPartPose.armR]]) {
							if (node && saved && !partNodes.has(node)) {
								node.rotation.x = saved.x + (node.rotation.x - saved.x) * de;
							}
						}
					}
				}
				// 2026/12/13 作り直し: 桜餅の防御は葉スカートを広げて低く構え、
				// 腕を体の前でそろえる。
				if (typeof isSakuramochiMesh === "function" && isSakuramochiMesh(mesh)) {
					if (t >= 1) resetSakuramochiParts(mesh);
					else {
						const pose = sakuramochiMotionPose("defend", t);
						mesh.scale.set(mesh.scale.x * (1 + pose.spreadXZ * .5), mesh.scale.y * (1 + pose.squashY * .5), mesh.scale.z * (1 + pose.spreadXZ * .5));
						applySakuramochiPartPose(mesh, pose);
					}
				}
				if (t >= 1) {
					mesh.scale.set(baseScale, baseScale, baseScale);
					mesh.position.set(bx, 0, bz);
					mesh.rotation.x = 0;
					mesh.rotation.z = 0;
					mesh.rotation.y = baseRotYDef;
					if (typeof resetMotionParts === "function") resetMotionParts(mesh);
					delete mesh.userData.defendAnim;
				}
			} else if (mesh.userData.overlayMotionCount > 0 || mesh.userData.sakuramochiBuffMotionActive) {
				// 支援技等の rAF モーション中は待機で上書きしない。
				// ただし、かばう盾・ため光等の追従だけは本体へ合わせる。
				// 2026/12/15 夜間点検: 反撃・かばう等の加算式演出は、基準へ戻す待機が
				// 止まっている間は毎フレーム積み上がって飛んでいくため、ここでは出さない
				// (rAF演出を優先し、加算式は期限で消える)。
				if (typeof updateChargeGlowForMesh === "function") updateChargeGlowForMesh(mesh);
				if (typeof updateStanceGlowForMesh === "function") updateStanceGlowForMesh(mesh);
				return;
			} else {
				// 待機中のブレス・戦闘構えアニメーション
				// 2026/12/09 変更: 待機の動きもキャラごとに変える(idleStyle)。
				// 敵でも味方でも同じキャラは同じ待機になる。ボスの専用待機は今まで通りで、
				// その上にキャラごとの小さな揺れだけ重ねる。
				if (typeof beginIdleReturnBlend === "function") beginIdleReturnBlend(mesh);
				const breathPhase = (typeof window.battleIdleNow === "function" ? window.battleIdleNow() : battleNow()) / 1e3;
				const isAllyIdle = allyModels.includes(mesh);
				// 2026/12/16 修正(モーション点検loop14): 敵チップ選択時の拡大強調
				// (1.06倍、battle-ui.ts)が待機更新の scale.set で即上書きされていた。
				// 待機の全分岐で倍率に含める(呼吸・ため等の倍率とは掛け合わせ)。
				// loop54: 対象拡大・溜め拡大は基準大きさ(baseScale)へ寄せて織り込み済み
				const idleProfile = mesh.userData.characterMotionProfile || (typeof characterMotionProfileForMesh === "function" ? characterMotionProfileForMesh(mesh) : null);
				const bossIdleName = String(mesh.userData.bossName || "").replace(/^怒りの/, "");
				const bossKind = !isAllyIdle && mesh.userData.isBoss ? BOSS_IDLE_STYLES[bossIdleName] || BOSS_IDLE_STYLES[bossIdleName.replace(/^(真紅の|黄金|虹色|深海の|よるの|大将軍|怒り)/, "")] || BOSS_IDLE_STYLES[BOSS_IDLE_EVOLVED_ALIASES[bossIdleName] || ""] || null : null;
				if (bossKind) {
					if (typeof beginIdleReturnBlend === "function") beginIdleReturnBlend(mesh);
					// 2026/12/24 修正(リリース前チェック): ボス待機は position.y・scale・回転だけを
					// 絶対値で決め、x/z を戻していなかった。状態文法(攻撃バフ/デバフの前後ずれ)や
					// かばう・反撃の加算式演出が毎フレーム積み上がり、ボスが手前/奥へずれ続けた。
					// 通常待機と同じく、重ね演出の前に定位置へ戻す。
					mesh.position.x = bx;
					mesh.position.z = bz;
					// 2026/12/02 追加(戦闘の刷新E): ボスの必殺技の溜めのポーズ。userData.chargeScale は
					// performBossUltimateCore が 1050ms の待ちの間だけ 1 → 1.20 にする倍率。
					// chargeTremble が立っている間は applyBossIdleMotion が細かい震えも重ねる。
					applyBossIdleMotion(mesh, baseScale, breathPhase, bossKind);
					if (idleProfile) {
						const modCycle = breathPhase * 2.2 * idleProfile.idleSpeed + idleProfile.idlePhase + mesh.id * .37;
						mesh.rotation.z += Math.sin(modCycle) * .035 * idleProfile.idleAmp;
						mesh.position.y += Math.abs(Math.sin(modCycle * .6)) * .02 * idleProfile.idleAmp;
						// ボスのパーツも待機で小さく揺れ、必殺技の溜めでは構える
						const bossParts = mesh.userData.motionParts;
						if (bossParts && bossParts.length) {
							// loop52: 必殺技の溜め構え(武器-0.8・腕-0.55)が chargeTremble の
							// 入り切りで二値に切り替わっていた。経過時間で待機の揺れと混ぜる
							// (溜め1050msの間に寄せ切り、発動直前の姿勢は従来どおり)。
							const chargeNowMs = battleNow();
							const chargeDt = battleFxStepSeconds(mesh.userData._chargePartPrevMs || chargeNowMs, chargeNowMs);
							mesh.userData._chargePartPrevMs = chargeNowMs;
							const chargeTarget = mesh.userData.chargeTremble ? 1 : 0;
							const chargeCur = typeof mesh.userData._chargePartBlend === "number" ? mesh.userData._chargePartBlend : 0;
							const chargeBlend = chargeCur + (chargeTarget - chargeCur) * (1 - Math.exp(-10 * chargeDt));
							mesh.userData._chargePartBlend = chargeBlend;
							for (const p of bossParts) {
								if (!p.node) continue;
								if (p.role === "top") {
									p.node.rotation.x = p.baseX;
									p.node.rotation.z = p.baseZ + Math.sin(modCycle - .5) * .08 * idleProfile.idleAmp;
								} else if (p.role === "back") p.node.rotation.x = p.baseX + Math.sin(modCycle * 1.7 - .6) * .1 * idleProfile.idleAmp;
								else if (p.role === "weapon") p.node.rotation.x = p.baseX + Math.sin(modCycle - .3) * .07 * idleProfile.idleAmp * (1 - chargeBlend) - .8 * chargeBlend;
								else if (p.role === "armR" || p.role === "armL" || p.role === "sideR" || p.role === "sideL" || p.role === "front") {
									p.node.rotation.x = p.baseX + Math.sin(modCycle - .25) * .1 * idleProfile.idleAmp * (1 - chargeBlend) - .55 * chargeBlend;
								}
							}
						}
					}
					// 2026/12/18 追加: 状態文法(体の姿勢)を待機の上に重ねる
					if (typeof window.applyStatusGrammarPose === "function") window.applyStatusGrammarPose(mesh, breathPhase);
					if (typeof applyIdleReturnBlend === "function") applyIdleReturnBlend(mesh);
					// 盾の基準点用に、重ね演出の前の待機のずれを記録する
					mesh.userData._shieldIdleDeviation = {
						x: mesh.position.x - bx,
						y: mesh.position.y,
						z: mesh.position.z - bz
					};
					// ボス待機でも、ため光・構え・反撃等の重ね演出は更新する
					// 2026/12/15 夜間点検: 位置を決める重ね演出を先に、盾・ため光の追従を後に回す
					// (先に追従させると、かばう飛び出し中だけ盾と光が定位置に取り残されていた)
					if (typeof updateChargeStartMotionForMesh === "function") updateChargeStartMotionForMesh(mesh);
					if (typeof updateCounterMotionForMesh === "function") updateCounterMotionForMesh(mesh);
					if (typeof updateMimicPoseForMesh === "function") updateMimicPoseForMesh(mesh);
					if (typeof updateCoverStepForMesh === "function") updateCoverStepForMesh(mesh);
					if (typeof updateChargeGlowForMesh === "function") updateChargeGlowForMesh(mesh);
					if (typeof updateStanceGlowForMesh === "function") updateStanceGlowForMesh(mesh);
					return;
				}
				if (idleProfile) {
					const activeBoost = isAllyIdle ? 1 + .35 * commandBlend : 1;
					const amp = idleProfile.idleAmp * activeBoost;
					const grammarTempo = typeof window.getStatusGrammarState === "function" && (mesh.userData.fighter || mesh.userData.enemy) ? window.getStatusGrammarState(mesh.userData.fighter || mesh.userData.enemy).tempo : 1;
					const cycle = breathPhase * 2.6 * idleProfile.idleSpeed * grammarTempo + idleProfile.idlePhase + mesh.id * .37;
					const s = Math.sin(cycle);
					const c = Math.cos(cycle);
					const baseRotY = mesh.userData.baseRotationY ?? (isAllyIdle ? Math.PI : 0);
					const chargeScale = 1;
					let px = bx;
					// コマンド選択中の「少し前へ」は bz へ寄せて織り込み済み(loop54)
					let pz = bz;
					let py = 0;
					let rotX = isAllyIdle ? .02 + .04 * commandBlend : s * .03;
					let rotY = baseRotY;
					let rotZ = 0;
					let scaleX = 1 + s * .02;
					let scaleY = 1 / scaleX;
					let legStep = 0;
					switch (idleProfile.idleStyle) {
						case "float":
							py = .16 + s * .08 * amp;
							rotZ = s * .09 * amp;
							scaleX = 1 + s * .025 * amp;
							scaleY = 1 / scaleX;
							break;
						case "sway":
							py = Math.abs(Math.sin(cycle * .5)) * .05 * amp;
							rotZ = s * .16 * amp;
							px = bx + s * .06 * amp;
							break;
						case "tremble":
							py = Math.abs(Math.sin(cycle * 3)) * .03 * amp;
							rotZ = Math.sin(cycle * 7) * .045 * amp;
							rotX = Math.cos(cycle * 6) * .03 * amp;
							break;
						case "spinSlow":
							py = Math.abs(s) * .04 * amp;
							rotY = baseRotY + Math.sin(cycle * .6) * .7 * amp * (idleProfile.spinDir === -1 ? -1 : 1);
							break;
						case "squashPulse":
							py = Math.abs(s) * .05 * amp;
							scaleY = 1 + s * .09 * amp;
							scaleX = 1 - s * .06 * amp;
							break;
						case "hopSteps":
							py = Math.abs(Math.sin(cycle * 1.4)) * .1 * amp;
							rotX = Math.abs(Math.sin(cycle * 1.4)) * .06 * amp;
							legStep = Math.sin(cycle * 1.4) * .3 * amp;
							break;
						case "nod":
							py = Math.abs(s) * .03 * amp;
							rotX = s * .13 * amp;
							break;
						case "glideCircle":
							px = bx + Math.sin(cycle * .7) * .13 * amp;
							pz = bz + Math.cos(cycle * .7) * .09 * amp;
							py = .09 + s * .05 * amp;
							rotZ = c * .06 * amp;
							break;
						case "stomp":
							py = Math.abs(Math.sin(cycle * .8)) * .12 * amp;
							scaleX = 1 + s * .05 * amp;
							scaleY = 1 / scaleX;
							legStep = Math.sin(cycle * .8) * .35 * amp;
							break;
						case "armWave":
							py = Math.abs(s) * .05 * amp;
							rotZ = s * .05 * amp;
							break;
						case "stretchIdle":
							py = Math.abs(s) * .04 * amp;
							scaleY = 1 + s * .08 * amp;
							scaleX = 1 - s * .04 * amp;
							break;
						case "wobbleIdle":
							py = Math.abs(Math.sin(cycle * .7)) * .06 * amp;
							rotZ = s * .13 * amp + Math.sin(cycle * 2.3) * .05 * amp;
							rotX = c * .08 * amp;
							break;
						default:
							// bounce
							py = Math.abs(s) * .07 * amp;
							legStep = s * .15 * amp;
							break;
					}
					// 2026/12/15 夜間点検: コマンド選択中・勝利リザルトの顔向き目標を待機が
					// 毎フレーム背向きへ戻し、共通表示の16%寄せと釣り合って顔が見えなかった
					if (typeof mesh.userData.faceCameraYaw === "number") {
						const desiredYaw = mesh.userData.faceCameraYaw + (rotY - baseRotY);
						let yawDiff = desiredYaw - mesh.rotation.y;
						yawDiff = Math.atan2(Math.sin(yawDiff), Math.cos(yawDiff));
						// 毎フレーム固定割合だとフレームレートで速さが変わる。経過時間で寄せる(60fpsで従来の0.16倍)
						const yawNowMs = battleNow();
						const yawPrevMs = typeof mesh.userData._faceYawPrevMs === "number" ? mesh.userData._faceYawPrevMs : 0;
						mesh.userData._faceYawPrevMs = yawNowMs;
						// loop55: 仮想時計が止まっている間も1/60秒ぶん寄せ続け、保留中に
						// 向きが目標へ届いてしまっていた(初回だけ従来どおり1フレーム分)
						const yawDt = yawPrevMs > 0 ? Math.min(.05, Math.max(0, (yawNowMs - yawPrevMs) / 1e3)) : 1 / 60;
						rotY = mesh.rotation.y + yawDiff * (1 - Math.exp(-10.5 * yawDt));
					}
					mesh.position.x = px;
					mesh.position.z = pz;
					mesh.position.y = py;
					mesh.scale.set(baseScale * scaleX * chargeScale, baseScale * scaleY * chargeScale, baseScale * scaleX * chargeScale);
					mesh.rotation.x = rotX;
					mesh.rotation.y = rotY;
					mesh.rotation.z = rotZ;
					// 腕の待機もキャラごとに変える(腕があるモデルだけ)
					if (mesh.userData.armL && mesh.userData.armR && idleProfile.armStyle !== "none") {
						const armAmp = (idleProfile.idleStyle === "armWave" ? .55 : .3) * amp;
						const swing = Math.sin(cycle) * armAmp;
						if (idleProfile.armStyle === "alternate") {
							mesh.userData.armL.rotation.x = swing;
							mesh.userData.armR.rotation.x = -swing;
						} else if (idleProfile.armStyle === "right") {
							mesh.userData.armR.rotation.x = -.35 + swing * 1.4;
							mesh.userData.armL.rotation.x = .15;
						} else if (idleProfile.armStyle === "left") {
							mesh.userData.armL.rotation.x = -.35 - swing * 1.4;
							mesh.userData.armR.rotation.x = .15;
						} else if (idleProfile.armStyle === "spread") {
							mesh.userData.armL.rotation.x = -.7 + s * .15 * amp;
							mesh.userData.armR.rotation.x = -.7 - s * .15 * amp;
							mesh.userData.armL.rotation.z = -.4;
							mesh.userData.armR.rotation.z = .4;
						} else if (idleProfile.armStyle === "pump") {
							const pump = Math.abs(Math.sin(cycle * 1.5)) * .45 * amp;
							mesh.userData.armL.rotation.x = -pump;
							mesh.userData.armR.rotation.x = -pump;
						} else {
							mesh.userData.armL.rotation.x = swing;
							mesh.userData.armR.rotation.x = swing;
						}
						if (idleProfile.armStyle !== "spread") {
							mesh.userData.armL.rotation.z = -.18 + c * .08 * amp;
							mesh.userData.armR.rotation.z = .18 - c * .08 * amp;
						}
					}
					if (mesh.userData.legL && mesh.userData.legR) {
						mesh.userData.legL.rotation.x = -legStep;
						mesh.userData.legR.rotation.x = legStep;
					}
					// 2026/12/09 追加: パーツ(帽子・しっぽ・横の部品)も待機で小さく揺れる
					const idleParts = mesh.userData.motionParts;
					if (idleParts && idleParts.length) {
						for (const p of idleParts) {
							if (!p.node) continue;
							// 体の揺れに少し遅れて追いかける(全部が同時に動くと人形らしくなるため)
							if (p.role === "top") {
								p.node.rotation.x = p.baseX;
								p.node.rotation.z = p.baseZ + Math.sin(cycle - .5) * .1 * amp;
								p.node.position.y = p.basePosY + Math.abs(Math.sin(cycle - .5)) * .02 * amp;
							} else if (p.role === "back") {
								p.node.rotation.x = p.baseX + Math.sin(cycle * 1.7 - .6) * .12 * amp;
							} else if (p.role === "sideL" || p.role === "sideR") {
								p.node.rotation.x = p.baseX + Math.sin(cycle - .25) * .12 * amp;
							} else if (p.role === "weapon") {
								p.node.rotation.x = p.baseX + Math.sin(cycle - .3) * .07 * amp;
							} else if (p.role === "head") {
								p.node.rotation.x = p.baseX + Math.sin(cycle - .15) * .05 * amp;
							} else if (p.role === "front") {
								p.node.rotation.x = p.baseX;
							} else if ((p.role === "armL" || p.role === "armR") && idleProfile.armStyle === "none") {
								// 腕を振らないキャラは、攻撃で振り切った腕部品を基準へ戻す
								p.node.rotation.set(p.baseX, p.baseY, p.baseZ);
							}
						}
					}
					// 2026/12/13 作り直し: 桜餅の待機は店と同じ「もちっと弾む」周期。
					// 汎用 spread の「両腕を前に上げっぱなし」を、垂れた基準姿勢からの
					// 小さな揺れへ上書きし、塩漬けの花・巾着は遅れて追いかける。
					if (typeof isSakuramochiMesh === "function" && isSakuramochiMesh(mesh, idleProfile)) {
						const pose = sakuramochiIdlePose(breathPhase + idleProfile.idlePhase, amp);
						mesh.position.y = pose.hop;
						mesh.scale.set(baseScale * (1 + pose.spreadXZ) * chargeScale, baseScale * (1 + pose.squashY) * chargeScale, baseScale * (1 + pose.spreadXZ) * chargeScale);
						mesh.rotation.z = pose.tilt;
						applySakuramochiPartPose(mesh, pose);
					}
				} else if (isAllyIdle) {
					const activeBoost = 1 + .35 * commandBlend;
					const bounce = Math.abs(Math.sin(breathPhase * 2.8 + mesh.id)) * .045 * activeBoost;
					mesh.position.x = bx;
					mesh.position.z = bz;
					mesh.position.y = bounce;
					const breathScale = 1 + Math.sin(breathPhase * 2.8 + mesh.id) * .018;
					mesh.scale.set(baseScale * breathScale, baseScale / breathScale, baseScale * breathScale);
					mesh.rotation.x = .02 + .04 * commandBlend;
					mesh.rotation.z = 0;
					if (mesh.userData.armL && mesh.userData.armR) {
						const sway = Math.sin(breathPhase * 2.8 + mesh.id) * .16;
						if (mesh.userData.isBlockyHero || mesh.userData.heroForm) {
							// 2026/12/12 修正(主人公モーション点検): 主人公の待機は両腕そろえて小さく揺らす。
							// 片腕だけ前に曲がった形は不自然に見えた。基準の開き(大福おばけ姿など)も保つ。
							const heroArmBase = mesh.userData.heroArmBase || (mesh.userData.heroArmBase = {
								lx: mesh.userData.armL.rotation.x,
								lz: mesh.userData.armL.rotation.z,
								rx: mesh.userData.armR.rotation.x,
								rz: mesh.userData.armR.rotation.z
							});
							mesh.userData.armR.rotation.x = heroArmBase.rx + sway * .6;
							mesh.userData.armL.rotation.x = heroArmBase.lx - sway * .6;
							mesh.userData.armR.rotation.z = heroArmBase.rz;
							mesh.userData.armL.rotation.z = heroArmBase.lz;
						} else {
							mesh.userData.armR.rotation.x = -.35 + sway;
							mesh.userData.armL.rotation.x = .22 - sway;
							mesh.userData.armR.rotation.z = -.14;
							mesh.userData.armL.rotation.z = .14;
						}
					}
					if (mesh.userData.legL && mesh.userData.legR) {
						// 脚の戻りは経過時間基準(毎フレーム定数倍だとFPSで速さが変わる。60fpsで従来の0.8倍)
						const idleNowMs = battleNow();
						const idlePrevMs = typeof mesh.userData._allyIdlePrevMs === "number" ? mesh.userData._allyIdlePrevMs : 0;
						mesh.userData._allyIdlePrevMs = idleNowMs;
						const legDecay = Math.exp(-13.4 * battleFxStepSeconds(idlePrevMs, idleNowMs));
						mesh.userData.legL.rotation.x *= legDecay;
						mesh.userData.legR.rotation.x *= legDecay;
					}
					// 2026/12/12 修正(モーション点検): 味方の待機でもパーツを基準へ戻す。
					// 構え・ための構えが終わったあと武器が上がったまま残るのを防ぐ。
					const allyIdleParts = mesh.userData.motionParts;
					if (allyIdleParts && allyIdleParts.length) {
						const allyCycle = breathPhase * 2.8 + mesh.id;
						for (const p of allyIdleParts) {
							if (!p.node) continue;
							if (p.role === "top") {
								p.node.rotation.x = p.baseX;
								p.node.rotation.z = p.baseZ + Math.sin(allyCycle - .5) * .08;
								p.node.position.y = p.basePosY + Math.abs(Math.sin(allyCycle - .5)) * .015;
							} else if (p.role === "back") {
								p.node.rotation.x = p.baseX + Math.sin(allyCycle * 1.7 - .6) * .1;
							} else if (p.role === "sideL" || p.role === "sideR") {
								p.node.rotation.x = p.baseX + Math.sin(allyCycle - .25) * .1;
							} else if (p.role === "weapon") {
								p.node.rotation.x = p.baseX + Math.sin(allyCycle - .3) * .06;
							} else if (p.role === "head") {
								p.node.rotation.x = p.baseX + Math.sin(allyCycle - .15) * .04;
							} else if (p.role === "front") {
								p.node.rotation.x = p.baseX;
							}
						}
					}
				} else {
					const enemyCycle = breathPhase * 4.2 + mesh.id;
					mesh.position.x = bx;
					mesh.position.z = bz;
					mesh.position.y = Math.abs(Math.sin(enemyCycle * .7)) * .055;
					const breathScale = 1 + Math.sin(enemyCycle) * .022;
					mesh.scale.set(baseScale * breathScale, baseScale / breathScale, baseScale * breathScale);
					mesh.rotation.z = Math.sin(enemyCycle * .5) * .045;
					mesh.rotation.x = Math.sin(enemyCycle) * .03;
					if (mesh.userData.armL && mesh.userData.armR) {
						const swing = Math.sin(enemyCycle) * .42;
						mesh.userData.armL.rotation.x = swing;
						mesh.userData.armR.rotation.x = -swing;
						mesh.userData.armL.rotation.z = -.22 + Math.cos(enemyCycle) * .12;
						mesh.userData.armR.rotation.z = .22 - Math.cos(enemyCycle) * .12;
					}
					if (mesh.userData.legL && mesh.userData.legR) {
						const step = Math.sin(enemyCycle) * .26;
						mesh.userData.legL.rotation.x = -step;
						mesh.userData.legR.rotation.x = step;
					}
				}
				// 2026/12/18 追加: 状態文法(体の姿勢)を待機の上に重ねる
				if (typeof window.applyStatusGrammarPose === "function") window.applyStatusGrammarPose(mesh, breathPhase);
				if (typeof applyIdleReturnBlend === "function") applyIdleReturnBlend(mesh);
				// 盾の基準点用に、重ね演出の前の待機のずれを記録する
				mesh.userData._shieldIdleDeviation = {
					x: mesh.position.x - bx,
					y: mesh.position.y,
					z: mesh.position.z - bz
				};
			}
			// 2026/12/04 追加: のこりび菌王の炎・ひびの光・火の粉は、攻撃中・被弾中も止めない。
			// 待機中は applyBossIdleMotion 側で更新して return 済みなので、ここでは
			// 攻撃アニメ中と、被弾・着地の反応中だけ進める(分身は対象外にしない:
			// 炎の参照を持つモデルなら、控えめな boost でそのまま揺らす)。
			if (mesh.userData.emberFlames || mesh.userData.emberGlowMats) {
				const ea = mesh.userData.atkAnim;
				if (ea) updateEmberKingFx(mesh, ea.emberUltimate ? .8 : ea.finalBossGrand && (ea.grandPhase === "charge" || ea.grandPhase === "hold") ? .65 : .35);
				else if (mesh.userData.hitAnim || mesh.userData.settleAnim) updateEmberKingFx(mesh, .15);
			}
			// 2026/12/11 追加: ため中・ため開始・反撃の重ね演出。本体の更新のあとに足す
			// 2026/12/15 夜間点検: 位置を決める重ね演出を先に、盾・ため光の追従を後に回す
			// (先に追従させると、かばう飛び出し中だけ盾と光が定位置に取り残されていた)
			if (typeof updateChargeStartMotionForMesh === "function") updateChargeStartMotionForMesh(mesh);
			if (typeof updateCounterMotionForMesh === "function") updateCounterMotionForMesh(mesh);
			if (typeof updateMimicPoseForMesh === "function") updateMimicPoseForMesh(mesh);
			if (typeof updateCoverStepForMesh === "function") updateCoverStepForMesh(mesh);
			if (typeof updateChargeGlowForMesh === "function") updateChargeGlowForMesh(mesh);
			if (typeof updateStanceGlowForMesh === "function") updateStanceGlowForMesh(mesh);
		});
	} finally {
		if (!reentered) {
			self._updating = false;
			self._scratch.length = 0;
		}
	}
	// 防御盾(シーン直下)の位置を合わせる。待機のずれを差し引いた基準点に置くので
	// 待機モーションでは動かず、意図した移動にだけ付いていく。
	if (typeof window.syncDefendFrontShields === "function") window.syncDefendFrontShields();
	// 全メッシュの更新が終わったあと、コマンド選択中の足元リングと攻撃アニメ状態を更新する
	const activeCmdAlly = allyModels.find((m) => m && m.visible && m.userData && m.userData.isCommandActive && !m.userData.atkAnim) || null;
	if (typeof updateCommandTurnRing === "function") updateCommandTurnRing(activeCmdAlly);
	// 2026/12/16 軽量化: 結合配列を作らずに攻撃アニメの有無だけ見る
	const hasAtkAnim = (m) => !!(m && m.userData && m.userData.atkAnim);
	const anyAtkLeft = allyModels.some(hasAtkAnim) || enemyBattleModels.some(hasAtkAnim);
	if (!anyAtkLeft && !battleCameraActionLocked) {
		// すべての攻撃アニメが終わったらカメラのアクションバリアントをリセット
		// (演出シーケンス中はbattleCameraActionLockedが立っているのでここでは戻さない)
		battleActionVariant = "default";
	}
	updateCameraShake();
}
/* ---------------------------------------------------------
ボスの第2形態(フォームチェンジ) (2026/08/11 追加)
初回の撃破ダメージを受けた瞬間に一度だけ発動し、いったん倒れた後に
見た目(色・大きさ)・攻撃力を変化させて復帰する。対象ボスの設定は
config.js の BOSS_PHASE2_CONFIGS を参照。
--------------------------------------------------------- */
/**
* ボスの第2形態の変身演出(2026/12/02 追加): 大きさの変化をアニメーションにする。
* いったん少し縮んで(ため)、跳ねるように大きくなる。頂点でフラッシュ+揺れ+
* 属性のバースト+叫びが入る。待機モーションが baseScale を毎フレーム読むので、
* baseScale 自体を変える(待機とぶつからない)。戦闘が終わったら止める。
*/
function animateBossPhase2Scale(mesh, fromScale, toScale, enemy) {
	const duration = 750;
	const start = battleNow();
	let peakDone = false;
	(function animate() {
		// 戦闘が終わっていたら止める(次の戦闘のモデルに触らない)
		if (!window.battleState || enemy.alive === false || !enemy.isPhase2) {
			// 2026/12/24 修正: 中断時点でモデルがまだ場に残っているなら、拡大途中の
			// 中途半端な大きさで止めず第2形態の基準へ確定する。破棄済み(parent無し)は触らない。
			if (mesh.parent) {
				mesh.userData.baseScale = toScale;
				if (typeof window.relayoutStatusOverheadForModel === "function") {
					window.relayoutStatusOverheadForModel(mesh);
				}
			}
			return;
		}
		const t = Math.min(1, (battleNow() - start) / duration);
		// ため(0〜0.3: 少し縮む) → 成長(0.3〜1: 跳ねて大きくなる)
		let s;
		if (t < .3) {
			const u = t / .3;
			s = fromScale * (1 - .12 * u);
		} else {
			const u = (t - .3) / .7;
			// easeOutBack: 少し行き過ぎてから収まる
			const c1 = 1.70158, c3 = c1 + 1;
			const eased = 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
			s = fromScale * .88 + (toScale - fromScale * .88) * eased;
		}
		// mesh.scale へ直接書くと被弾の潰れを上書きしてちらつくため、基準だけ進める
		mesh.userData.baseScale = s;
		// 2026/12/16 修正(loop13): 頭上アイコン・防御盾はモデルの子でローカル寸法が
		// 固定だったため、拡大中もワールド寸法が保たれるよう当て直す。
		if (typeof window.relayoutStatusOverheadForModel === "function") {
			window.relayoutStatusOverheadForModel(mesh);
		}
		if (t >= .7 && !peakDone) {
			peakDone = true;
			// 頂点の瞬間: フラッシュ + 揺れ + 属性のバースト + 叫び
			if (typeof window.triggerBattleFlash === "function") window.triggerBattleFlash("#ffffff", .5);
			if (typeof window.triggerCameraShake === "function") window.triggerCameraShake(.3);
			const el = enemy.type && enemy.type.element || "fire";
			if (typeof window.spawnElementEffect === "function") window.spawnElementEffect(mesh, el, {
				skill: true,
				offsetY: .45
			});
			if (typeof window.SFX !== "undefined" && typeof window.SFX.bossRoar === "function") window.SFX.bossRoar();
		}
		if (t < 1) {
			requestAnimationFrame(animate);
			return;
		}
		mesh.userData.baseScale = toScale;
		// mesh.scale へ直接書かない(被弾の潰れ上書き防止)。実寸は倍率換算で測る。
		// 2026/12/15 修正(夜間バグ探し第2周): 第2形態で大きくなっても巨大ボス用
		// カメラ引きが戦闘開始時のままだった。拡大完了時に実寸から再計算する。
		try {
			if (mesh.userData.isGiantBoss) {
				const box = new THREE.Box3().setFromObject(mesh);
				if (!box.isEmpty()) window.battleGiantBossHeight = (box.max.y - box.min.y) * (toScale / (mesh.scale.x || toScale));
			}
			const bs = window.battleState;
			if (bs && Array.isArray(bs.enemies) && bs.enemies.length > 0 && typeof window.computeSizePullbackFromEnemyBounds === "function" && typeof window.updateIdleCameraForEnemyCount === "function") {
				const pullback = window.computeSizePullbackFromEnemyBounds();
				const fightersNow = typeof window.getAllFighters === "function" ? window.getAllFighters() : [];
				window.updateIdleCameraForEnemyCount(bs.enemies.length, fightersNow.length || 1, pullback);
				if (typeof window.updateActionCameraForEnemyScale === "function") window.updateActionCameraForEnemyScale(pullback);
			}
		} catch (err) {}
		if (typeof window.relayoutStatusOverheadForModel === "function") {
			window.relayoutStatusOverheadForModel(mesh);
		}
	})();
}
function maybeTriggerBossPhase2(e) {
	if (!e || !e.isBoss || e.isPhase2 || e.hp > 0) return;
	// 2026/12/03 追加(dw): EXボスでは第2形態を出さない(EXラッシュは1形態で戦う)。
	if (e.isExBoss) return;
	// 2026/11/26 追加: 「いま進行中の戦闘」に属していて、まだ戦闘から取り除かれていない敵だけを対象にする。
	// 前の戦闘の敵オブジェクトや、すでに倒れて取り除かれた敵で、第2形態が誤発動しないようにする。
	const currentBattle = window.battleState;
	if (!currentBattle || !Array.isArray(currentBattle.enemies) || !currentBattle.enemies.includes(e)) return;
	if (e.alive === false) return;
	const phase2Configs = window.BOSS_PHASE2_CONFIGS;
	if (typeof phase2Configs === "undefined") return;
	const cfg = phase2Configs[e.enemyTypeIdx];
	if (!cfg) return;
	// 2026/12/10 追加: 本戦限定の第2形態(マロンライダー)は、そのステージの本戦でだけ出す。
	// ボスラッシュは currentStageNo が元のステージ番号になるため、isBossRush で明示的に外す。
	// EXボスは上の isExBoss チェックで既に外れている。
	if (typeof cfg.mainStageOnly === "number") {
		if (typeof currentStageNo === "undefined" || currentStageNo !== cfg.mainStageOnly) return;
		if (e.isBossRush) return;
	}
	e.isPhase2 = true;
	e.alive = true;
	// 2026/12/24: ココナッツ大将軍は第2形態直後の最初の行動でココナッツ化する。
	if (e.enemyTypeIdx === 13) e.coconutTakeoverPending = true;
	// 2026/12/13 追加: 第2形態で防御が上がるボス(ロックゴーレム)は、
	// 防御バフ枠に永続(99ターン)で入れる。バッジは「ぼうぎょりょく↑」で表示。
	if (typeof cfg.defMult === "number") {
		e.defBuffMult = cfg.defMult;
		e.defBuffTurns = 99;
	}
	// 2026/12/04 追加(eb): 菌王の覚醒も形態変化の一種なので、腐敗はここで解ける。
	// (他のボスでは rotTarget が無いので何も起きない。window 経由で呼ぶのは、
	// 関数を抜き出して使うテスト環境でも壊れないようにするため)
	if (typeof window !== "undefined" && typeof window.releaseKinKingRot === "function") window.releaseKinKingRot(e);
	// 第1形態は「倒された」ことを明確にしてから、第2形態のHPで復帰させる。
	// reviveHpPct が未設定の既存ボスは50%復帰に統一する。
	// 2026/12/10 変更: 復活率の上限を0.9→1.0に上げた(菌王・マロンライダーの100%復活のため)。
	const reviveHpPct = typeof cfg.reviveHpPct === "number" ? cfg.reviveHpPct : .5;
	e.hp = Math.max(1, Math.round(e.maxHp * Math.max(.1, Math.min(1, reviveHpPct))));
	// 2026/12/02 追加(技ログ): 第2形態への変身を数える。OFFなら何もしない。
	if (typeof window !== "undefined" && typeof window.skillLogPhase2 === "function") window.skillLogPhase2(e.type.name, cfg.atkMult || 1, reviveHpPct);
	e.defeatHandled = false;
	e.type = Object.assign({}, e.type, {
		atk: Math.round((e.type.atk || 0) * (cfg.atkMult || 1)),
		phase2MoveName: cfg.phase2MoveName || e.type.phase2MoveName,
		phase2UltimateDesc: cfg.phase2UltimateDesc || e.type.phase2UltimateDesc,
		phase2Dialogue: cfg.phase2Dialogue || e.type.phase2Dialogue
	});
	// 2026/12/10 追加(最終ボスの報酬調整): 菌王の覚醒で復活したHPぶんも報酬の基準
	// (rewardBaseHp)に足す。最終形態への変化時に4形態合計を入れてあり、ここで実際の
	// 復活HPを加えることで「戦ったHPの合計」と一致する。
	// 2026/12/24 変更(ステージ17を少しやさしく): HP-10%・覚醒回復70%にしても
	// 報酬は下げない。覚醒ぶんは実際の復活HPではなく、最終形態の最大HPを
	// bossHp倍率適用前に戻した量(=変更前の覚醒ぶん3927)で足し、報酬基準は
	// 変更前の13367のままにする。ボスラッシュはbossHp倍率の対象外で最大HPに
	// ブーストが乗っているため、従来の割り方(最大HP÷変更前bossHp1.05)を保ち、
	// ラッシュ側の報酬も変更前と同額にする。
	if (e.kinKingRewardRevivePending && typeof e.type.rewardBaseHp === "number") {
		e.kinKingRewardRevivePending = false;
		// 2026/12/12 追加(敵バランス調整): 報酬の基準は倍率適用前のHPでそろえる(報酬仕様は不変)
		const rewardScale = e.isBossRush ? 1.05 : typeof window.getEnemyStageScale === "function" && typeof currentStageNo === "number" ? window.getEnemyStageScale(typeof currentStageNo === "number" ? currentStageNo : null).bossHp : 1;
		e.type = Object.assign({}, e.type, { rewardBaseHp: e.type.rewardBaseHp + Math.round(e.maxHp / rewardScale) });
	}
	// 2026/12/27 変更(kani要望・第2形態演出) / 2026/12/28 現行仕様へ当て直し:
	// 数値の復帰は上のとおり同期で確定させ、見た目だけを
	// 「セリフ → 斜めからボス単体 → ピカッと光る → 第2形態」の順にする。
	// 第一形態が死ぬ前に「まだおわらん」系のセリフを聞かせ、光で姿の差し替えを隠す。
	// 対象は BOSS_PHASE2_CONFIGS の全件(ココナッツ大将軍・マロンライダー・
	// ロックゴーレム・おこげ龍)で共通。のこりび菌王の覚醒は2026/12/28に廃止済みで
	// 対象外(第二形態HP0でそのまま倒れる)。HP復帰量・報酬・解放・セーブ・捕獲は不変。
	// 光とゆれは既存の倍率経由なので、動きを減らす設定では大きなフラッシュと
	// 画面のゆれが止まる。
	// window未定義・setTimeout未定義の抜き出しテスト環境でも落ちないよう、
	// タイマーが無い環境では演出を即時に進める(実画面では setBattleTimeout が必ずある)。
	const setPhase2BT = typeof window.setBattleTimeout === "function" ? window.setBattleTimeout : typeof setTimeout === "function" ? setTimeout : (fn) => {
		fn();
		return 0;
	};
	// 2026/12/03 追加: 変身の瞬間に「まだ終わっていない」という負けん気のセリフを出す。
	// 画面中央の大きな表示(戦闘の刷新Bの仕組み)に乗せ、ログにも残す。ターンは止めない。
	// 2026/12/27: セリフは光・バナーより前に第一形態の姿で出す(下の演出順序)。
	const phase2Line = typeof cfg.phase2Line === "string" ? cfg.phase2Line : "";
	if (phase2Line) {
		const lineText = `${e.type.name}「${phase2Line}」`;
		if (typeof window.showBattleResultCentered === "function") window.showBattleResultCentered(lineText, "bossline");
		if (typeof window.log === "function") window.log(`<span style="color:var(--red);">${lineText}</span>`);
		if (typeof window.SFX !== "undefined" && typeof window.SFX.dialogueBlip === "function") window.SFX.dialogueBlip(.05);
	}
	// この演出の間だけ斜め・ボス単体。終了タイマーと戦闘リセットの両方で通常へ戻す。
	if (typeof window.focusBossPhase2Camera === "function") window.focusBossPhase2Camera(e);
	const applyPhase2Visual = () => {
		// 2026/12/10 追加: 専用モデルを持つ第2形態(マロンライダーの剥けた姿)は、
		// ビルダーを差し替えてモデルを作り直す(菌王の形態変化と同じ placeBattleModels 経路)。
		// 作り直したあとの再着色・拡大は下の共通処理が新しいメッシュへ行う。
		if (typeof cfg.phase2BuildName === "string" && typeof window !== "undefined" && typeof window[cfg.phase2BuildName] === "function") {
			e.type = Object.assign({}, e.type, { build: window[cfg.phase2BuildName] });
			if (typeof window.placeBattleModels === "function") window.placeBattleModels();
		}
		// 見た目の変化: バトル用モデルを再着色 + 一回り大きくする
		const getEnemyMeshFn = window.enemyMeshFor;
		const mesh = typeof getEnemyMeshFn === "function" ? getEnemyMeshFn(e) : null;
		if (mesh) {
			// 2026/12/24: 専用モデル差し替え(マロンライダー)は placeBattleModels が
			// 第2形態の拡大・再着色を付け直すため、ここで二重に掛けない。
			const phase2VisualApplied = !!mesh.userData.phase2;
			// 2026/12/04 追加: 覚醒したことをモデル側にも残す(見た目だけの印)。
			// のこりび菌王の待機モーションが「覚醒後は炎が強くなる」ために読む。
			mesh.userData.phase2 = true;
			// colorIntensity:0 は「第1形態と同色」(龍・石ゴーレム)。0 を 0.5 に
			// 化けさせず、再着色自体をしない(emissive 上書きも避ける)
			if (!phase2VisualApplied && typeof window.applyColorVariantToMesh === "function" && cfg.colorIntensity !== 0) {
				window.applyColorVariantToMesh(mesh, cfg.colorHex, cfg.emissiveHex, cfg.colorIntensity ?? .5);
			}
			// 2026/12/02 追加(第2形態の変身演出): 大きさが一気に変わるのではなく、
			// いったん少し縮んでから跳ねるように大きくなる。詳しくは animateBossPhase2Scale。
			// 再配置で拡大済みの場合は、跳ねる演出だけを今の大きさ基準で出す。
			const oldScale = mesh.userData.baseScale || 1;
			const newScale = phase2VisualApplied ? oldScale : oldScale * (cfg.scaleMult || 1);
			animateBossPhase2Scale(mesh, oldScale, newScale, e);
		}
		// バナー + ログ(光の直後に出す。セリフは光の前に表示済み)
		if (typeof window.showSkillBanner === "function") window.showSkillBanner(cfg.bannerText || `${e.type.name} 形態変化！`, "fire");
		if (typeof window.SFX !== "undefined" && window.SFX.bossAppear) window.SFX.bossAppear();
		if (typeof window.log === "function") window.log(cfg.logText || `<b>${e.type.name}の 様子が おかしい…！</b>`);
		// 第2形態への移行時に専用台詞を一度だけ流す。主人公以外の会話と同じ
		// 「ほにゃほにゃ」系の発声チップも、台詞ごとに鳴らす。
		const phase2Dialogue = Array.isArray(cfg.phase2Dialogue) ? cfg.phase2Dialogue : [];
		if (phase2Dialogue.length > 0) {
			e.phase2DialogueShown = true;
			// 2026/11/26 修正: 生 setTimeout から setBattleTimeout に変更。
			// 戦闘終了/切り替え時に clearAllBattleTimeouts() で確実にキャンセルされるようにする。
			// 以前は battleState チェックがあったものの、次の戦闘が始まると battleState が復活するため
			// 「前の戦闘の第2形態セリフが次の戦闘に流れる」バグがあった。
			const setBT = setPhase2BT;
			phase2Dialogue.forEach((line, index) => {
				setBT(() => {
					if (!window.battleState || e.alive === false || !e.isPhase2) return;
					if (typeof window.log === "function") window.log(`<span style="color:var(--red);">${line}</span>`);
					if (typeof window.SFX !== "undefined" && typeof window.SFX.dialogueBlip === "function") {
						window.SFX.dialogueBlip(index % 2 === 0 ? .05 : -.04);
					}
				}, 360 + index * 620);
			});
		}
		if (typeof window.updateHpBar === "function") window.updateHpBar();
	};
	setPhase2BT(() => {
		if (!window.battleState || e.alive === false || !e.isPhase2) {
			if (typeof window.endBossPhase2Camera === "function") window.endBossPhase2Camera();
			return;
		}
		// ピカッと光って、その光の中で第2形態の姿へ差し替える
		if (typeof window.triggerBattleFlash === "function") window.triggerBattleFlash("#ffffff", .65);
		if (typeof window.triggerCameraShake === "function") window.triggerCameraShake(.24);
		applyPhase2Visual();
		// 専用モデル差し替えで全モデルが作り直されると隠していた味方・他の敵が
		// 戻ってしまうため、新しいボスモデルで斜め・単体の画を取り直す
		if (typeof window.focusBossPhase2Camera === "function") window.focusBossPhase2Camera(e);
	}, 900);
	setPhase2BT(() => {
		if (typeof window.endBossPhase2Camera === "function") window.endBossPhase2Camera();
	}, 2100);
}
/* ---------------------------------------------------------
2026/12/04 追加(eb): 菌王の固有技「腐敗」(kaniの案)。
・腐敗した仲間は仮死状態: 行動できない。死んではいないので、敵から狙われず、
ダメージも受けない(通常攻撃・全体必殺技・継続ダメージすべて対象外)。
・腐敗が解けるのは、菌王の形態が変わったとき(覚醒も含む)、または菌王を倒したとき。
・能力を奪う: 腐敗している間、菌王の攻撃力が上がる(×1.3。既存の自己バフの
仕組みに atkBuffTurns=999 で乗せ、解けるときに戻す)。
・安全策: 同時に腐敗させられるのは1体まで。形態ごとに1回まで。
行動できる仲間が0体になる使い方はしない(対象は「行動できる仲間が2体以上」
いるときだけ。1人パーティでは使わない)。さらに、残りの仲間が全員倒れて
行動できる者がいなくなった場合は、ラウンド開始時に腐敗を解く(startRound)。
使う形態: 仮の姿〜第3形態の全形態(のこりび菌王も使う)。
--------------------------------------------------------- */
/* ---------------------------------------------------------
2026/12/28 kani決定: 菌王第二形態「消費期限カウントダウン」。
・第二形態(のこりび菌王 idx54)になった時点(ボスラッシュ等の単独出現も同じ)で
味方全員(主人公・ゲスト含む)に消費期限が付く。初期値は
config.ts の CONSUME_DEADLINE_TURNS(8)。
・ラウンド終了ごとに1減る。まもった味方はそのラウンド減らない。
・0になった味方は腐って戦闘不能になる。回復・復活では戻らない
(consumeDeadlineExpired。装備復活 party.ts も対象外にする)。
・炎属性の攻撃・とくぎが菌王に当たるか、回復とくぎ・回復道具で実際に
HPが回復すると、味方全員の消費期限が1延びる(初期値が上限、延長は
1ラウンドに1回まで)。炎だけでは炎持ち編成以外に対処が無かったため
回復も対処に加えた(2026/12/29 sim: 通常編成0%→6%)。
・説明トーストは置かない。味方カードの表示と期限切れ・延長のログだけ。
--------------------------------------------------------- */
function consumeDeadlineInitialTurns() {
	return typeof window !== "undefined" && typeof window.CONSUME_DEADLINE_TURNS === "number" ? window.CONSUME_DEADLINE_TURNS : 8;
}
/** 消費期限を付ける敵か(菌王第二形態のボス。EX・分身・召喚は対象外) */
function isConsumeDeadlineBoss(e) {
	return !!(e && e.isBoss && !e.isExBoss && e.enemyTypeIdx === 54 && !e.isClone && !e.isSummoned);
}
window.isConsumeDeadlineBoss = isConsumeDeadlineBoss;
/** 第二形態になった/単独出現した時点で味方全員へ消費期限を付ける(二重付与しない) */
function startConsumeDeadline(e, opts) {
	if (!isConsumeDeadlineBoss(e)) return false;
	const bs = typeof window !== "undefined" ? window.battleState : null;
	if (!bs || bs.consumeDeadlineActive) return false;
	bs.consumeDeadlineActive = true;
	bs.consumeDeadlineExtendedThisRound = false;
	// 2026/12/29修正: 形態変化はラウンドの途中で起きる。付与直後の
	// ラウンド終了で減らすと、残り行動が続くスキップ経路だけ期限7で
	// コマンド復帰し実質1ターン短くなっていた。変化したラウンドの
	// 終了では数えず、次ラウンド終了から減らす(初期8・上限8は不変)。
	// 単独出現(戦闘開始時付与)はgraceなしで初回ラウンド終了から減る。
	bs.consumeDeadlineGraceFirstTick = !!(opts && opts.graceFirstTick);
	const turns = consumeDeadlineInitialTurns();
	const fighters = typeof window.getAllFighters === "function" ? window.getAllFighters() : [];
	fighters.forEach((f) => {
		f.consumeDeadlineTurns = turns;
		f.consumeDeadlineExpired = false;
	});
	if (typeof window.updateAllyHpList === "function") window.updateAllyHpList();
	return true;
}
window.startConsumeDeadline = startConsumeDeadline;
/** 消費期限の延長(1ラウンド1回まで・初期値が上限)。reasonでログ文言を変える */
function extendConsumeDeadline(reason) {
	const bs = typeof window !== "undefined" ? window.battleState : null;
	if (!bs || !bs.consumeDeadlineActive || bs.consumeDeadlineExtendedThisRound) return false;
	const cap = consumeDeadlineInitialTurns();
	const fighters = typeof window.getAllFighters === "function" ? window.getAllFighters() : [];
	const extendable = fighters.filter((f) => typeof f.consumeDeadlineTurns === "number" && f.consumeDeadlineTurns < cap && !f.consumeDeadlineExpired);
	if (!extendable.length) return false;
	bs.consumeDeadlineExtendedThisRound = true;
	extendable.forEach((f) => {
		f.consumeDeadlineTurns = Math.min(cap, f.consumeDeadlineTurns + 1);
	});
	if (typeof window.log === "function") {
		window.log(reason === "fire" ? "<span style=\"color:var(--gold);\">胞子が 焼けて、みんなの 消費期限が 1ターン 延びた！</span>" : "<span style=\"color:var(--gold);\">手当てで 鮮度が 保たれた！ みんなの 消費期限が 1ターン 延びた！</span>");
	}
	if (typeof window.updateAllyHpList === "function") window.updateAllyHpList();
	return true;
}
window.extendConsumeDeadline = extendConsumeDeadline;
/** 炎が菌王に当たったときの延長 */
function maybeExtendConsumeDeadlineByFire(target, element) {
	if (element !== "fire" || !isConsumeDeadlineBoss(target) || target.hp <= 0) return false;
	return extendConsumeDeadline("fire");
}
window.maybeExtendConsumeDeadlineByFire = maybeExtendConsumeDeadlineByFire;
/** 回復とくぎ・回復道具で実際にHPが回復したときの延長 */
function maybeExtendConsumeDeadlineByHeal() {
	return extendConsumeDeadline("heal");
}
window.maybeExtendConsumeDeadlineByHeal = maybeExtendConsumeDeadlineByHeal;
/**
* ラウンド終了の消費期限経過(finishRoundBookkeeping の先頭から呼ぶ)。
* 菌王が倒れているラウンドは数えない(勝利が先)。まもった味方は減らない。
* 期限切れはHP0+consumeDeadlineExpiredで、回復・復活では戻らない。
*/
function tickConsumeDeadline() {
	const bs = typeof window !== "undefined" ? window.battleState : null;
	if (!bs || !bs.consumeDeadlineActive) return;
	bs.consumeDeadlineExtendedThisRound = false;
	if (bs.consumeDeadlineGraceFirstTick) {
		bs.consumeDeadlineGraceFirstTick = false;
		return;
	}
	const bossAlive = Array.isArray(bs.enemies) && bs.enemies.some((en) => isConsumeDeadlineBoss(en) && en.hp > 0);
	if (!bossAlive) return;
	const fighters = typeof window.getAllFighters === "function" ? window.getAllFighters() : [];
	let changed = false;
	fighters.forEach((f) => {
		if (f.hp <= 0 || typeof f.consumeDeadlineTurns !== "number") return;
		if (f.defending) return;
		if (f.coconutTaken) return;
		// 2026/12/29修正(境界ケース点検): 腐敗(仮死状態)中も止める。継続ダメージ・
		// 装備回復と同じ凍結で、第二形態では腐敗が解けるまで行動もまもるもできず、
		// 進めると安全策で腐敗が解ける前に期限切れで戻れなくなっていた。
		if (f.rotting) return;
		f.consumeDeadlineTurns -= 1;
		changed = true;
		if (f.consumeDeadlineTurns <= 0) {
			f.consumeDeadlineTurns = 0;
			f.consumeDeadlineExpired = true;
			f.hp = 0;
			if (f.chargingSkill) {
				f.chargingSkill = null;
				f.chargeTargetRef = null;
			}
			if (typeof window.log === "function") {
				window.log(`<span style="color:var(--red); font-weight:bold;">${escapeHtml(f.name)} は 消費期限が 切れて 腐ってしまった！</span>`);
			}
			const mesh = typeof window.findModelFor === "function" ? window.findModelFor(f) : null;
			if (mesh && typeof window.triggerFaintEffect === "function") window.triggerFaintEffect(mesh);
		}
	});
	if (changed && typeof window.updateAllyHpList === "function") window.updateAllyHpList();
}
window.tickConsumeDeadline = tickConsumeDeadline;
const KIN_KING_ROT_ATK_BUFF = 1.3;
window.KIN_KING_ROT_ATK_BUFF = KIN_KING_ROT_ATK_BUFF;
/** 菌王(仮の姿〜第3形態)かどうか。腐敗を使える敵の判定 */
function isKinKingRotUser(e) {
	if (!e || !e.isBoss || e.isExBoss) return false;
	const forms = typeof window !== "undefined" && Array.isArray(window.KIN_KING_FORM_TYPE_IDX) ? window.KIN_KING_FORM_TYPE_IDX : [
		68,
		52,
		54
	];
	return forms.includes(e.enemyTypeIdx);
}
window.isKinKingRotUser = isKinKingRotUser;
/** 今この菌王が腐敗を使えるか(安全策の判定。テスト用に公開) */
function canKinKingUseRot(e, fighters) {
	if (!isKinKingRotUser(e)) return false;
	if (e.rotTarget) return false;
	if (e.rotUsedThisForm) return false;
	if (!Array.isArray(fighters)) return false;
	const actionable = fighters.filter((f) => f && f.hp > 0 && !f.rotting);
	return actionable.length >= 2;
}
window.canKinKingUseRot = canKinKingUseRot;
/** 腐敗を解く。形態変化・覚醒・撃破・安全策の各経路から呼ばれる(二重に呼んでも安全) */
function releaseKinKingRot(e) {
	if (!e) return;
	const target = e.rotTarget;
	if (!target) return;
	target.rotting = false;
	e.rotTarget = null;
	if (e.rotStolenBuff) {
		e.rotStolenBuff = false;
		e.atkBuffMult = 1;
		e.atkBuffTurns = 0;
	}
	if (typeof window.log === "function") window.log(`${escapeHtml(target.name)} の 腐敗が 解けた！`);
	if (typeof window.updateAllyHpList === "function") window.updateAllyHpList();
}
window.releaseKinKingRot = releaseKinKingRot;
/* ---------------------------------------------------------
2026/12/04 追加(eb): 菌王ビブリオ大王の形態変化(ステージ17の最終戦)。
ステージ17の最終戦は「菌王との連戦」ではなく、1体の菌王が倒されるたびに
次の形態へ変化する1回の戦闘。
寄生虫ビブリオ(仮の姿 idx68) → ベタベタ菌王(第1形態 idx52)
→ のこりび菌王(第2形態 idx54)
第2形態には覚醒(BOSS_PHASE2_CONFIGS の第2形態システム)も付く。
2026/12/28 kani決定で第二形態までにし、ぷくぷくは第1形態へ畳んだ。
handleEnemyDefeated の先頭(第2形態チェックより前)から呼ばれ、変化したら true を返す
(その間は報酬・勝利処理は走らない。「倒した」ことにはならない)。
HP配分は config.ts の KIN_KING_FORM_HP_MULT(出現倍率に掛ける割合)。
--------------------------------------------------------- */
function isKinKingFormBattle(e) {
	if (!e || !e.isBoss) return false;
	if (e.isExBoss) return false;
	if (typeof currentStageNo === "undefined" || currentStageNo !== 17) return false;
	if (typeof currentMapMode === "undefined" || currentMapMode !== "bossArena") return false;
	const forms = typeof window !== "undefined" && Array.isArray(window.KIN_KING_FORM_TYPE_IDX) ? window.KIN_KING_FORM_TYPE_IDX : [
		68,
		52,
		54
	];
	return forms.includes(e.enemyTypeIdx);
}
function maybeTransformKinKingForm(e) {
	if (!isKinKingFormBattle(e)) return false;
	if (e.hp > 0) return false;
	const forms = typeof window !== "undefined" && Array.isArray(window.KIN_KING_FORM_TYPE_IDX) ? window.KIN_KING_FORM_TYPE_IDX : [
		68,
		52,
		54
	];
	const formIdx = forms.indexOf(e.enemyTypeIdx);
	if (formIdx < 0 || formIdx >= forms.length - 1) return false;
	const nextIdx = forms[formIdx + 1];
	const types = typeof window !== "undefined" && Array.isArray(window.ENEMY_TYPES) ? window.ENEMY_TYPES : [];
	const nextType = types[nextIdx];
	if (!nextType) return false;
	// 2026/12/28 kani指示: 第一形態を倒す→会話パート→アニメーション。
	// 会話でセリフを読み切ってから、苦しみながら震えて膨らみ、胞子が噴き出し、
	// 暗転して第二形態へ。動作はゆっくり。数値・HP・報酬・セーブは不変。
	if (nextIdx === 54 && e.kinKingTransformPending) return true;
	if (nextIdx === 54 && typeof window !== "undefined" && (typeof window.portraitHeldTimeout === "function" || typeof window.setBattleTimeout === "function")) {
		e.kinKingTransformPending = true;
		e.alive = true;
		const mesh = typeof window.enemyMeshFor === "function" ? window.enemyMeshFor(e) : null;
		const stillInBattle = () => !!window.battleState && !(Array.isArray(window.battleState.enemies) && !window.battleState.enemies.includes(e));
		const setSwell = (scale) => {
			if (!mesh) return;
			mesh.userData.chargeTremble = scale > 1 ? 1 : 0;
			mesh.userData.chargeScale = scale;
		};
		// 周LK: 演出の待ちは縦持ち/非表示の裏で消費しない(会話の文字送りと
		// 同じ保留タイマー)。戦闘終了でタイマーは消えないため、各段の
		// stillInBattle ガードで置き換え後の戦闘へ漏らさない。
		const scheduleTransform = typeof window.portraitHeldTimeout === "function" ? window.portraitHeldTimeout : window.setBattleTimeout;
		// 2026/12/29: 確定処理(第二形態差し替え・雄叫び・次ラウンド再開)は
		// finishTransform 1か所に集約し、通常終了・スキップ・保険タイムアウトの
		// 全経路で1回だけ実行する(消費期限付与は差し替え側で終了後に付く)。
		let transformFinished = false;
		let skipCleanup = null;
		const finishTransform = () => {
			if (transformFinished) return;
			transformFinished = true;
			if (skipCleanup) {
				skipCleanup();
				skipCleanup = null;
			}
			e.kinKingTransformPending = false;
			setSwell(1);
			if (!stillInBattle()) return;
			applyKinKingFormTransform(e, forms, formIdx, nextIdx, nextType, types);
			if (typeof window.resumeRoundAfterKinKingTransform === "function") {
				window.resumeRoundAfterKinKingTransform();
			}
			// 菌王(第二形態)になった瞬間に雄叫びを上げる
			if (typeof window.SFX !== "undefined" && typeof window.SFX.voice === "function") window.SFX.voice("vRoar");
			if (typeof window.triggerCameraShake === "function") window.triggerCameraShake(.4);
			if (typeof window.log === "function") window.log(`<span style="color:var(--red);">${e.type.name}「グオオオオオッ！！」</span>`);
			const newMesh = typeof window.enemyMeshFor === "function" ? window.enemyMeshFor(e) : null;
			if (newMesh && typeof window.cineCut === "function") {
				window.cineCut("impact", {
					name: e.type.name,
					motion: "bodyslam",
					element: "nature",
					caster: newMesh,
					targets: [newMesh],
					power: 1.6,
					dur: 1800
				});
			}
			scheduleTransform(() => {
				if (!stillInBattle()) return;
				if (typeof window.cineEnd === "function") window.cineEnd();
			}, 2e3);
		};
		const startAnimation = () => {
			if (!stillInBattle()) {
				e.kinKingTransformPending = false;
				return;
			}
			// スキップ: アニメーション開始600ms以降のタップ/キーで確定処理へ飛ぶ。
			// 会話送りの誤タップで即飛ばない最小ガード。2倍速でも同じ扱い。
			const animStartAt = Date.now();
			const onSkip = () => {
				if (Date.now() - animStartAt >= 600) finishTransform();
			};
			if (typeof document !== "undefined" && document.addEventListener) {
				document.addEventListener("pointerdown", onSkip);
				document.addEventListener("keydown", onSkip);
				skipCleanup = () => {
					document.removeEventListener("pointerdown", onSkip);
					document.removeEventListener("keydown", onSkip);
				};
			}
			// 苦しみながら食べ物がカビて集まってくる(読み込み失敗時は胞子のみ)
			if (mesh) {
				try {
					spawnMoldFoodGatherFX(mesh, 4400);
				} catch (err) {}
			}
			// アニメーション: 斜めのボス単体カットで、苦しむ姿と食べ物の
			// 螺旋集結が両方見える画にする(顔アップだと集結が画角外だった)
			if (mesh && typeof window.cineCut === "function") {
				window.cineCut("bossSolo", {
					name: e.type.name,
					motion: "bodyslam",
					element: "nature",
					caster: mesh,
					facing: 1,
					dur: 3100
				});
			} else if (typeof window.focusCameraOnSkill === "function") {
				window.focusCameraOnSkill(e);
			}
			if (typeof window.triggerCameraShake === "function") window.triggerCameraShake(.14);
			if (typeof window.SFX !== "undefined" && typeof window.SFX.voice === "function") window.SFX.voice("vNotYet");
			// ゆっくり震えて膨らむ(食べ物を菌にして集める間)
			scheduleTransform(() => {
				if (!transformFinished && stillInBattle()) setSwell(1.08);
			}, 900);
			scheduleTransform(() => {
				if (!transformFinished && stillInBattle()) setSwell(1.18);
			}, 2e3);
			scheduleTransform(() => {
				if (transformFinished || !stillInBattle()) return;
				setSwell(1.3);
				if (mesh && typeof window.cineCut === "function") {
					window.cineCut("impact", {
						name: e.type.name,
						motion: "bodyslam",
						element: "nature",
						caster: mesh,
						targets: [mesh],
						power: 1.05,
						dur: 1500
					});
				}
				if (mesh) {
					try {
						spawnEmberEruptionFX(mesh, { awakened: false });
					} catch (err) {}
				}
				if (typeof window.triggerBattleFlash === "function") window.triggerBattleFlash("#243d12", .26);
				if (typeof window.triggerCameraShake === "function") window.triggerCameraShake(.3);
				if (typeof window.SFX !== "undefined" && window.SFX.bossAppear) window.SFX.bossAppear();
			}, 3100);
			// 暗転(味方の進化のような白い閃光にしない)
			scheduleTransform(() => {
				if (transformFinished || !stillInBattle()) return;
				if (typeof window.triggerBattleFlash === "function") window.triggerBattleFlash("#000000", .92);
				if (typeof window.triggerCameraShake === "function") window.triggerCameraShake(.36);
			}, 4400);
			// 第二形態へ差し替え(確定処理はfinishTransformに集約)
			scheduleTransform(finishTransform, 5e3);
			// 保険: 何があっても確定処理が1回は走る
			scheduleTransform(finishTransform, 9e3);
		};
		const lines = [{
			name: e.type.name,
			text: "ぐっ……！ わしの体が、崩れていく……！"
		}, {
			name: e.type.name,
			text: "わしはここで終わらん！ 島を…いや、世界の食べ物をカビに染めてやるわい！"
		}];
		// セリフは会話ウィンドウだけに出す(戦闘ログにも出すと2重になる)
		if (typeof window.showDialogue === "function") {
			window.showDialogue(lines, startAnimation, undefined, true);
		} else {
			startAnimation();
		}
		return true;
	}
	return applyKinKingFormTransform(e, forms, formIdx, nextIdx, nextType, types);
}
function applyKinKingFormTransform(e, forms, formIdx, nextIdx, nextType, types) {
	// 2026/12/04 追加(eb・腐敗): 形態が変わると、腐敗させていた仲間は元に戻る。
	releaseKinKingRot(e);
	// 出現倍率は spawnBoss(maze-generate.ts)と同じ決め方(ステージ1〜3だけ専用倍率、それ以外は BOSS_HP_MULT / ATK×1.6)
	const hpMult = currentStageNo === 1 ? typeof window.BOSS_HP_MULT_STAGE1 === "number" ? window.BOSS_HP_MULT_STAGE1 : 3 : currentStageNo === 2 ? typeof window.BOSS_HP_MULT_STAGE2 === "number" ? window.BOSS_HP_MULT_STAGE2 : 4.5 : currentStageNo === 3 ? typeof window.BOSS_HP_MULT_STAGE3 === "number" ? window.BOSS_HP_MULT_STAGE3 : 5 : typeof window.BOSS_HP_MULT === "number" ? window.BOSS_HP_MULT : 8.5;
	const atkMult = currentStageNo === 1 ? typeof window.BOSS_ATK_MULT_STAGE1 === "number" ? window.BOSS_ATK_MULT_STAGE1 : 1 : 1.6;
	const formHpMult = typeof window !== "undefined" && window.KIN_KING_FORM_HP_MULT && typeof window.KIN_KING_FORM_HP_MULT[nextIdx] === "number" ? window.KIN_KING_FORM_HP_MULT[nextIdx] : 1;
	const newMaxHp = Math.max(1, Math.round((nextType.baseHp || 100) * hpMult * formHpMult * (typeof e.bossRushHpBoost === "number" ? e.bossRushHpBoost : 1) * (typeof e.bossRushHpBoost === "number" || typeof window.getEnemyStageScale !== "function" ? 1 : window.getEnemyStageScale(typeof currentStageNo === "number" ? currentStageNo : null).bossHp)));
	const prevBattleScale = e.type?.battleScale;
	e.enemyTypeIdx = nextIdx;
	e.type = Object.assign({}, nextType, {
		baseHp: newMaxHp,
		atk: Math.round((nextType.atk || 5) * atkMult * (typeof e.bossRushAtkBoost === "number" ? e.bossRushAtkBoost : 1)),
		battleScale: prevBattleScale
	});
	e.maxHp = newMaxHp;
	e.hp = newMaxHp;
	e.alive = true;
	e.kinKingForm = formIdx + 1;
	// 2026/12/10 追加(最終ボスの報酬調整): 菌王の報酬(EXP・コイン)は最終形態のHPだけでなく
	// 4形態+覚醒の合計HPを基準にする。最終形態への変化時に rewardBaseHp へ4形態ぶんの
	// 合計HPを入れ、覚醒の復活HPは maybeTriggerBossPhase2 で実値ぶん足す。
	// 形態ごとのHPは実際の出現・変化と同じ式で計算する(仮の姿は spawnBoss の出現HPに
	// 配分率を掛ける scaleKinKingForm1Hp と同じ丸め、ボスラッシュのブーストも含む)。
	// 調整前は最終形態の baseHp(3927)連動で EXP1964 しかなく、実HP合計11404に対して
	// 少なすぎた(ステージ16ボスの EXP2079 より下)。合計基準では EXP5702 になる。
	if (formIdx === forms.length - 2) {
		const boost = typeof e.bossRushHpBoost === "number" ? e.bossRushHpBoost : 1;
		const mults = typeof window !== "undefined" && window.KIN_KING_FORM_HP_MULT || {};
		let totalHp = 0;
		forms.forEach((idx, i) => {
			const t = types[idx];
			if (!t) return;
			const m = typeof mults[idx] === "number" ? mults[idx] : 1;
			totalHp += i === 0 ? Math.max(1, Math.round(Math.round((t.baseHp || 100) * hpMult * boost) * m)) : Math.max(1, Math.round((t.baseHp || 100) * hpMult * m * boost));
		});
		if (totalHp > 0) {
			// 2026/12/28: 覚醒復活は廃止し、覚醒ぶんは第二形態HPへ移した。
			// ただし報酬は下げない(2026/12/24決定)。旧・最終形態(配分0.85)+
			// 覚醒100%ぶんを下限とし、第二形態へ移した分との差を足して
			// 報酬基準を変更前と同水準に保つ。
			const finalType = types[forms[forms.length - 1]];
			const finalFormHp = finalType ? Math.max(1, Math.round((finalType.baseHp || 100) * hpMult * (typeof mults[forms[forms.length - 1]] === "number" ? mults[forms[forms.length - 1]] : 1) * boost)) : 0;
			const legacyFinalPlusAwakening = finalType ? Math.max(1, Math.round((finalType.baseHp || 100) * hpMult * .85 * boost)) * 2 : 0;
			// 2026/12/28: HP配分変更で報酬基準が下がらないよう下限を固定するため、
			// そのまま引くと報酬だけ増えてしまう。下限計算の第二形態HPは
			// 配分1.445時点の値を下限にして、報酬基準を変更前と同水準に保つ。
			const rewardFinalFormHp = finalType ? Math.max(finalFormHp, Math.round((finalType.baseHp || 100) * hpMult * 1.445 * boost)) : finalFormHp;
			const rewardBaseHp = totalHp + Math.max(0, legacyFinalPlusAwakening - rewardFinalFormHp);
			e.type = Object.assign({}, e.type, { rewardBaseHp });
			e.kinKingRewardRevivePending = false;
		}
	}
	// 状態異常・バフ・必殺技まわりはリセットする(新しい形態はまっさらな状態で出る)。
	// 2026/12/04 変更(段階4 C-2): 戦闘開始時と共通の resetEnemyBattleStatus(battle-ui.ts)に集約した。
	// 以前の手写しでは angerAtkMult が漏れていたが、常に 1.3 しか代入されないため実挙動は不変。
	// (window 経由で呼ぶのは、関数を抜き出して使うテスト環境でも壊れないようにするため)
	if (typeof window !== "undefined" && typeof window.resetEnemyBattleStatus === "function") window.resetEnemyBattleStatus(e);
	// 形態ごとの追加リセット(集約関数の対象外: 召喚を使ったか・腐敗をこの形態で使ったか)
	e.summonUsed = false;
	e.rotUsedThisForm = false;
	if (typeof window.markMonsterDiscovered === "function") window.markMonsterDiscovered(nextType.name);
	// モデルは新しい形態のものへ作り直す(placeBattleModels は全モデルを再構築する。召喚・分身と同じ経路)
	if (typeof window.placeBattleModels === "function") window.placeBattleModels();
	if (typeof window.updateBossRushIndicator === "function") window.updateBossRushIndicator();
	// 形態変化した個体だけに入場姿勢(既存個体は動かさない)
	triggerBattleEntranceForModels([typeof window.enemyMeshFor === "function" ? window.enemyMeshFor(e) : null]);
	// 2026/12/04 追加(BGM監査): 形態変化で種族が変わったら、その種族のボス曲へ切り替える。
	// のこりび菌王(idx54)には専用曲(finalBattle)が BOSS_BGM_BY_TYPE_IDX に登録されているが、
	// それを引く getBossBgmForBattle は戦闘開始時(導入演出)にしか呼ばれていなかったため、
	// 最終形態になっても戦闘開始時の曲(dragon_stage)が流れ続け、専用曲が一度も鳴らなかった。
	// 途中の形態(52/53)は解決される曲が今と同じなので、playBgm 側の同曲判定で再開されず連続する。
	if (typeof window !== "undefined" && typeof window.playBgm === "function" && typeof window.getBossBgmForBattle === "function") {
		window.playBgm(window.getBossBgmForBattle(currentStageNo, nextIdx));
	}
	// 演出: フラッシュ+シェイク+バナー+中央のセリフ+ログの会話(第2形態の見せ方にそろえる)
	const newFormNo = formIdx + 1;
	const flashColor = nextIdx === 54 ? "#3f6a24" : nextIdx === 53 ? "#2f8f86" : "#5a2f6e";
	if (typeof window.triggerBattleFlash === "function") window.triggerBattleFlash(flashColor, nextIdx === 54 ? .32 : .6);
	if (typeof window.triggerCameraShake === "function") window.triggerCameraShake(.3);
	if (typeof window.showSkillBanner === "function") {
		window.showSkillBanner(newFormNo === 1 ? "菌王ビブリオ大王、本性をあらわす！" : "菌王ビブリオ大王 第2形態！", nextType.element);
	}
	// 2026/12/10 変更(音): 菌王の形態変化の声をセリフと一致させる。
	// 第2形態「どう料理してやろうかのう」/ 最終形態「年寄りだと甘く見たな？」は
	// 結果テキストのセリフと同時に出るため即座に鳴らす。第1形態は結果テキストのセリフが無いため、
	// セリフ行「ようやく……封印が、とけた……。」が流れるタイミングで下のループ内から鳴らす。
	if (typeof SFX !== "undefined" && typeof SFX.voice === "function") {
		if (newFormNo === 2) SFX.voice("vOldmanTaunt");
	}
	if (typeof window.SFX !== "undefined" && window.SFX.bossAppear) window.SFX.bossAppear();
	// 2026/12/04 追加: 最終形態(のこりび菌王)への変化だけは、登場の瞬間に噴火の演出を
	// 重ねて「最後の姿」らしくする(見た目のみ。形態変化の仕組み自体は変えていない)。
	if (nextIdx === 54 && typeof window.enemyMeshFor === "function") {
		const formMesh = window.enemyMeshFor(e);
		if (formMesh) {
			try {
				spawnEmberEruptionFX(formMesh, { awakened: false });
			} catch (err) {}
		}
	}
	if (typeof window.log === "function") window.log(`<b>${e.type.name}に すがたを かえた！</b>`);
	const storyLines = typeof window !== "undefined" && window.STORY ? window.STORY[`stage17FormChange${newFormNo}`] : null;
	if (Array.isArray(storyLines) && storyLines.length) {
		// 2026/12/29 kani指摘: 形態変化の会話も戦闘ログの赤文字ではなく、
		// いつもの会話形式(ポートレート+感情+小サイズ窓)で出す。
		if (newFormNo === 1 && typeof window.SFX !== "undefined" && typeof window.SFX.voice === "function") {
			const setBT = typeof window.setBattleTimeout === "function" ? window.setBattleTimeout : setTimeout;
			setBT(() => {
				if (window.battleState) window.SFX.voice("vVillain");
			}, 900);
		}
		if (typeof window.showDialogue === "function") {
			window.showDialogue(storyLines);
		} else if (typeof window.log === "function") {
			storyLines.forEach((line) => {
				if (typeof line === "string") window.log(line);
				else if (line && typeof line.text === "string") window.log(`${escapeHtml(line.name)}「${line.text}」`);
			});
		}
	}
	if (typeof window.updateHpBar === "function") window.updateHpBar();
	// 2026/12/28 kani決定: 第二形態になった時点で消費期限カウントダウン開始
	if (nextIdx === 54 && typeof startConsumeDeadline === "function") {
		// 継続ダメージ等でラウンド終了処理を変化完了後へ送っていた場合は
		// そのラウンドの経過は済んでいるためgraceを付けない(1ターン余分にしない)
		const bsNow = typeof window !== "undefined" ? window.battleState : null;
		startConsumeDeadline(e, { graceFirstTick: !(bsNow && bsNow.__kinKingTransformBookkeepingPending) });
	}
	return true;
}
/* ---------------------------------------------------------
おにぎりロード専用必殺技「おにぎりシャイニングバード」演出 (2026/08/15 追加)
2026/12/03 強化: 巨大化したおにぎりロードの必殺技らしく、opts.giant のときだけ
・空が暗くなる(下の spawnOnigiriRainDarkness)
・降るおにぎりが大きい(2.1倍)・多い(10〜12個)・高い所から降る
・着地ごとにつぶれる動き(squash)と小さい画面シェイク
を足す。giant でない呼び出し(将来の流用含む)は今まで通りの見た目。
ダメージ計算(×1.7・全体・平均表示)は呼び出し側(battle-ui.ts)で変えていない。
--------------------------------------------------------- */
const ONIGIRI_RAIN_GIANT_SCALE = 2.1;
let onigiriRainDarkEl = null;
let onigiriRainDarkTimer = null;
/** おにぎり雨の暗転: 戦闘画面の上に薄暗い幕をかけ、雨が止む頃に戻す。
* 幕は #battle-stage-wrap 内の #battle-flash の直後に入れるので、
* ダメージ数字やバナーは幕より上に表示される。対象ごとに呼ばれるので、
* 呼ばれるたびに「戻る時刻」を延ばす(最後の対象の雨まで暗いままにする)。 */
function spawnOnigiriRainDarkness() {
	try {
		if (typeof document === "undefined" || !document.body) return;
		const wrap = document.getElementById("battle-stage-wrap");
		const host = wrap || document.body;
		if (!onigiriRainDarkEl) {
			onigiriRainDarkEl = document.createElement("div");
			onigiriRainDarkEl.id = "onigiri-rain-darkness";
			onigiriRainDarkEl.style.position = "absolute";
			onigiriRainDarkEl.style.top = "0";
			onigiriRainDarkEl.style.left = "0";
			onigiriRainDarkEl.style.right = "0";
			onigiriRainDarkEl.style.bottom = "0";
			onigiriRainDarkEl.style.background = "#07040f";
			onigiriRainDarkEl.style.opacity = "0";
			onigiriRainDarkEl.style.pointerEvents = "none";
		}
		// loop42: 暗転の遷移だけ実時間0.5秒で、倍速でも入り・消えが
		// 遅れていた(解除時刻は戦闘時計で追随済み。要素は使い回すため
		// 呼ぶたびに今の倍速で付け直す。1倍速では従来どおり0.5秒)。
		const darkScale = typeof window.battleTimeScale === "number" && window.battleTimeScale > 0 ? window.battleTimeScale : 1;
		onigiriRainDarkEl.style.transition = `opacity ${.5 / darkScale}s ease`;
		if (onigiriRainDarkEl.parentElement !== host) {
			const flash = document.getElementById("battle-flash");
			if (wrap && flash && flash.parentElement === wrap) wrap.insertBefore(onigiriRainDarkEl, flash.nextSibling);
			else host.appendChild(onigiriRainDarkEl);
		}
		requestAnimationFrame(() => {
			if (onigiriRainDarkEl) onigiriRainDarkEl.style.opacity = "0.55";
		});
		// 雨は仮想時計で進むため、暗転解除も戦闘時計に合わせる(実時間だと倍速で暗転だけ残る)。
		// 通常速度で従来の2300msと合う1750仮想ms後に解除する。
		if (onigiriRainDarkTimer) cancelAnimationFrame(onigiriRainDarkTimer);
		const darkDeadline = battleNow() + 1750;
		const darkTick = () => {
			if (!window.battleState || battleNow() >= darkDeadline) {
				onigiriRainDarkTimer = null;
				if (onigiriRainDarkEl) onigiriRainDarkEl.style.opacity = "0";
				return;
			}
			onigiriRainDarkTimer = requestAnimationFrame(darkTick);
		};
		onigiriRainDarkTimer = requestAnimationFrame(darkTick);
	} catch (e) {}
}
function spawnOnigiriRainFX(targetMesh, opts) {
	const bScene = window.battleScene;
	if (!targetMesh || !bScene) return;
	const giant = !!(opts && opts.giant);
	if (giant) spawnOnigiriRainDarkness();
	const group = markBattleTransient(new THREE.Group());
	const riceMat = new THREE.MeshStandardMaterial({
		color: 0xf5efe0,
		flatShading: true,
		roughness: .8
	});
	const noriMat = new THREE.MeshStandardMaterial({
		color: 1317135,
		flatShading: true,
		roughness: .9
	});
	const count = giant ? 10 + Math.floor(Math.random() * 3) : 6 + Math.floor(Math.random() * 3);
	const landY = giant ? .21 : .1;
	const items = [];
	for (let i = 0; i < count; i++) {
		const onigiri = new THREE.Group();
		const body = new THREE.Mesh(new THREE.CylinderGeometry(.15, .13, .2, 3, 1), riceMat);
		body.rotation.y = Math.random() * Math.PI;
		onigiri.add(body);
		const band = new THREE.Mesh(new THREE.CylinderGeometry(.155, .165, .08, 3, 1), noriMat);
		band.position.y = -.02;
		band.rotation.y = body.rotation.y;
		onigiri.add(band);
		if (giant) onigiri.scale.setScalar(ONIGIRI_RAIN_GIANT_SCALE);
		onigiri.position.set((Math.random() - .5) * (giant ? 1.7 : 1), (giant ? 3.6 : 2.6) + Math.random() * .9 + i * .12, (Math.random() - .5) * (giant ? 1.1 : .5));
		onigiri.userData.fallSpeed = 5.5 + Math.random() * 1.8;
		onigiri.userData.spin = (Math.random() - .5) * 9;
		onigiri.userData.landed = false;
		group.add(onigiri);
		items.push(onigiri);
	}
	group.position.set(targetMesh.position.x, 0, targetMesh.position.z);
	bScene.add(group);
	const start = battleNow();
	// loop57: 戦闘終了ガードがなく、仮想時計が止まると elapsed が凍って
	// rAF が残り続け、次の戦闘で着地のカメラ揺れまで発火していた。
	const battleAtRain = window.battleState;
	const animCap = giant ? 1600 : 1400;
	let shookOnce = false;
	let lastLandAt = -1e4;
	let prevRainAt = start;
	(function animateOnigiriRain() {
		if (battleAtRain && window.battleState !== battleAtRain) {
			try {
				bScene.remove(group);
				const disposeFn = window.disposeModel;
				if (disposeFn) disposeFn(group);
			} catch (err) {}
			return;
		}
		const rainNow = battleNow();
		const stepSec = battleFxStepSeconds(prevRainAt, rainNow);
		prevRainAt = rainNow;
		const elapsed = rainNow - start;
		let allLanded = true;
		items.forEach((it) => {
			if (!it.userData.landed) {
				it.position.y -= it.userData.fallSpeed * stepSec;
				it.rotation.z += it.userData.spin * stepSec;
				if (it.position.y <= landY) {
					it.position.y = landY;
					it.userData.landed = true;
					it.userData.landedAt = elapsed;
					lastLandAt = elapsed;
					// 2026/12/03 追加: 大きいおにぎりは、着地のたびに小さい揺れで重さを出す
					if (giant && typeof window.triggerCameraShake === "function") window.triggerCameraShake(.05);
				} else {
					allLanded = false;
				}
			} else if (giant && it.userData.landedAt !== undefined) {
				// 2026/12/03 追加: 着地の squash(つぶれて戻る)。180msで1往復。
				const lt = Math.min(1, (elapsed - it.userData.landedAt) / 180);
				const sq = 1 - .45 * Math.sin(lt * Math.PI);
				it.scale.set(ONIGIRI_RAIN_GIANT_SCALE, ONIGIRI_RAIN_GIANT_SCALE * sq, ONIGIRI_RAIN_GIANT_SCALE);
			}
		});
		if (!shookOnce && elapsed > 250) {
			if (typeof window.triggerCameraShake === "function") window.triggerCameraShake(.16);
			shookOnce = true;
		}
		// 巨大時は、最後の着地の squash が終わるまで少しだけ長く回す
		const squashPlaying = giant && elapsed - lastLandAt < 220;
		if ((!allLanded || squashPlaying) && elapsed < animCap) {
			requestAnimationFrame(animateOnigiriRain);
		} else {
			// loop33: 着地後の余韻260msも縦持ちゲート裏で消費しない
			const rainHeld = window.portraitHeldTimeout;
			const rainSchedule = typeof rainHeld === "function" ? rainHeld : setTimeout;
			rainSchedule(() => {
				try {
					bScene.remove(group);
					const disposeFn = window.disposeModel;
					if (disposeFn) disposeFn(group);
				} catch (err) {}
			}, 260);
		}
	})();
}
window.ELEMENT_EFFECT_COLORS = ELEMENT_EFFECT_COLORS;
window.spawnElementEffect = spawnElementEffect;
window.spawnHealEffect = spawnHealEffect;
window.spawnWhiteHealRing = spawnWhiteHealRing;
window.showBattleResourceCallout = showBattleResourceCallout;
window.spawnReviveEffect = spawnReviveEffect;
window.spawnSkillChargeEffect = spawnSkillChargeEffect;
window.spawnBossChargeGlow = spawnBossChargeGlow;
window.triggerSupportSkillMotion = triggerSupportSkillMotion;
window.getSupportSkillMotionDuration = getSupportSkillMotionDuration;
window.getSupportSkillEffectDelayMs = getSupportSkillEffectDelayMs;
window.getSupportSkillMotionExtensionMs = getSupportSkillMotionExtensionMs;
window.SUPPORT_EFFECT_AT_RATIO = SUPPORT_EFFECT_AT_RATIO;
window.SUPPORT_AFTERGLOW_MS = SUPPORT_AFTERGLOW_MS;
window.triggerSupportTargetReaction = triggerSupportTargetReaction;
window.triggerItemUseMotion = triggerItemUseMotion;
window.ITEM_USE_MOTION_MS = ITEM_USE_MOTION_MS;
window.FLEE_MOTION_MS = FLEE_MOTION_MS;
window.spawnSupportSkillEffect = spawnSupportSkillEffect;
window.spawnDragonDebuffWave = spawnDragonDebuffWave;
window.dragonDebuffWaveProgressAt = dragonDebuffWaveProgressAt;
window.triggerSweetPotatoCheerEffect = triggerSweetPotatoCheerEffect;
window.triggerSakuramochiBuffEffect = triggerSakuramochiBuffEffect;
window.syncSakuramochiBuffAura = syncSakuramochiBuffAura;
window.syncSakuramochiAllyDownExpression = syncSakuramochiAllyDownExpression;
window.triggerEnemyEnterAnimation = triggerEnemyEnterAnimation;
window.playBossEntranceCinematic = playBossEntranceCinematic;
/**
* ボス戦の会話演出(2026/12/02 追加): ボスの短い叫びだけの独立した場面。
* 登場演出のあと、ボスがのけぞって叫ぶ。登場演出の着地とは別のタイミングにする。
* 対象はステージ4〜16・101・102・104(呼び出し側で絞る)。ボスがいなければ音だけ鳴らして終わる。
*/
function playBossRoarCinematic(mesh, onDone) {
	if (typeof window.SFX !== "undefined" && typeof window.SFX.bossRoar === "function") window.SFX.bossRoar();
	if (!mesh) {
		onDone();
		return;
	}
	const baseY = mesh.position.y;
	const baseScale = mesh.userData.baseScale || 1;
	const baseRotZ = mesh.rotation.z;
	let roarDone = false;
	const finishRoar = (cancelled) => {
		if (roarDone) return;
		roarDone = true;
		overlayHandle.complete();
		// キャンセル時も大きさ・高さ・傾きを基準へ戻す(onDoneは通常終了時のみ)
		mesh.scale.setScalar(baseScale);
		mesh.position.y = baseY;
		mesh.rotation.z = baseRotZ;
		if (!cancelled) onDone();
	};
	const overlayHandle = startOverlayMotion(mesh, () => finishRoar(true));
	if (typeof window.triggerCameraShake === "function") window.triggerCameraShake(.1);
	// 2026/12/16 修正(モーション点検): 実時間→battleNow基準(登場演出と同じ)。
	// 800msは実時間の長さなので、1.0倍で伸びないよう0.75を掛ける。
	const duration = 800 * .75;
	const start = battleNow();
	(function animateRoar() {
		const t = Math.min(1, (battleNow() - start) / duration);
		// のけぞり: 少し大きくなって上に跳ね、元に戻る
		const rear = Math.sin(t * Math.PI);
		mesh.scale.setScalar(baseScale * (1 + rear * .1));
		mesh.position.y = baseY + rear * .22;
		mesh.rotation.z = baseRotZ + Math.sin(t * Math.PI * 2) * .05 * (1 - t);
		if (t < 1) {
			overlayHandle.schedule(animateRoar);
			return;
		}
		finishRoar(false);
	})();
}
window.playBossRoarCinematic = playBossRoarCinematic;
/**
* 2026/12/03 追加(dc): 戦闘開始直前の短い合図。会話が終わったあと、敵がほえる
* (のけぞってため、前へ踏み出して跳ねる)600msの演出。ボス導入の叫び
* (playBossRoarCinematic・会話の前)とは別物で、こちらは戦闘開始の合図として
* 会話のあとに1回だけ使う。剣を持つボスも、腕ではなく体全体の動きで
* 「剣を振り上げる」感じを出す(腕の操作はしない)。
*/
function playBattleStartRoar(mesh, isBoss, onDone) {
	if (isBoss && typeof window.SFX !== "undefined" && typeof window.SFX.bossRoar === "function") window.SFX.bossRoar();
	if (!mesh) {
		onDone();
		return;
	}
	const baseY = mesh.position.y;
	const baseScale = mesh.userData.baseScale || 1;
	const baseRotX = mesh.rotation.x;
	let roarDone = false;
	const finishRoar = (cancelled) => {
		if (roarDone) return;
		roarDone = true;
		overlayHandle.complete();
		// キャンセル時も大きさ・高さ・傾きを基準へ戻す(onDoneは通常終了時のみ)
		mesh.scale.setScalar(baseScale);
		mesh.position.y = baseY;
		mesh.rotation.x = baseRotX;
		if (!cancelled) onDone();
	};
	const overlayHandle = startOverlayMotion(mesh, () => finishRoar(true));
	if (typeof window.triggerCameraShake === "function") window.triggerCameraShake(.06);
	// 2026/12/16 修正(モーション点検): 実時間→battleNow基準(登場演出と同じ)。
	// 600msは実時間の長さなので、1.0倍で伸びないよう0.75を掛ける。
	const duration = 600 * .75;
	const start = battleNow();
	(function animateBattleStartRoar() {
		const t = Math.min(1, (battleNow() - start) / duration);
		// 前半(40%): のけぞってためる(少し大きくなり、後ろへ傾く)。
		// 後半(60%): 前へ踏み出してほえる(跳ねて、少し前へ傾く)。
		const windup = t < .4 ? t / .4 : 1;
		const lunge = t < .4 ? 0 : (t - .4) / .6;
		const rear = Math.sin(Math.min(1, windup) * Math.PI * .5);
		const hop = Math.sin(lunge * Math.PI);
		mesh.scale.setScalar(baseScale * (1 + rear * .06 + hop * .08));
		mesh.position.y = baseY + hop * .28;
		mesh.rotation.x = baseRotX - rear * .12 + hop * .06;
		if (t < 1) {
			overlayHandle.schedule(animateBattleStartRoar);
			return;
		}
		finishRoar(false);
	})();
}
window.playBattleStartRoar = playBattleStartRoar;
window.BOSS_ENTRANCE_PROFILES = BOSS_ENTRANCE_PROFILES;
window.playMagicForkAttackEffect = playMagicForkAttackEffect;
window.WEAPON_MOTION_DURATIONS = WEAPON_MOTION_DURATIONS;
window.ENEMY_NORMAL_MOTION_DURATION = ENEMY_NORMAL_MOTION_DURATION;
window.ATTACK_MOTION_STRIKE_RATIOS = ATTACK_MOTION_STRIKE_RATIOS;
window.triggerAttackMotion = triggerAttackMotion;
window.triggerHitReaction = triggerHitReaction;
window.triggerDefendMotion = triggerDefendMotion;
window.triggerEnemyDefeatEffect = triggerEnemyDefeatEffect;
window.triggerFaintEffect = triggerFaintEffect;
window.triggerReviveVisual = triggerReviveVisual;
window.updateAttackMotions = updateAttackMotions;
// battle-ui.ts のHP更新から呼ばれるフォームチェンジ判定を、実行時にも公開する。
// これが無いと静的には第2形態の処理が存在していても、実戦では判定が常にスキップされる。
window.maybeTriggerBossPhase2 = maybeTriggerBossPhase2;
window.maybeTransformKinKingForm = maybeTransformKinKingForm;
window.spawnOnigiriRainFX = spawnOnigiriRainFX;
window.spawnUltimateWeaponFX = spawnUltimateWeaponFX;
// 2026/08/28 追加: const宣言がwindowに自動で乗らないバグの一括修正(詳細はconfig.ts参照)
window.ULTIMATE_WEAPON_CONFIGS = ULTIMATE_WEAPON_CONFIGS;
// 2026/09/16 追加: 「コイン/経験値の獲得数字が一瞬で確定表示されるのは味気ない」との
// 指摘を受けて追加した汎用カウントアップ演出。battleNow()(バトル中のスローモーション
// 仮想時計)ではなく、実時間のperformance.now()で動かす — 戦闘終了後のリザルト画面で
// 使う想定のため、バトル側のスロー状態に影響されたくない。
// イージングは減速カーブ(ease-out)で、数字が「シャリシャリ」っと減速しながら止まる感じにする。
function animateNumberCountUp(el, target, opts = {}) {
	if (!el) return;
	const duration = opts.duration ?? 600;
	const delay = opts.delay ?? 0;
	const prefix = opts.prefix ?? "";
	const suffix = opts.suffix ?? "";
	// loop44: 勝利モーダル・EXPバーのCSSはreducedで止まるのに、コイン/経験値の
	// カウントアップだけJSのrAFで700ms動き続けていた。確定値をその場で出し、
	// 開始遅延も含めて動かさない(表示時間・数値は不変)。
	const countupReduced = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	if (countupReduced) {
		el.textContent = `${prefix}${target}${suffix}`;
		return;
	}
	const run = () => {
		// loop26: 縦持ちゲート裏ではカウントを進めない(勝利リザルトの数字が
		// ゲート裏で確定してしまっていた)。止まっていた時間だけ開始時刻を
		// ずらすため、横復帰後は続きから数え、総時間は従来どおり。
		let startTime = performance.now();
		let lastNow = startTime;
		const step = (now) => {
			const blocked = typeof window.isPortraitOrientationBlocked === "function" && window.isPortraitOrientationBlocked();
			// loop38: タブ非表示中はrAFが止まり、復帰時に間隔ぶん一気に
			// 確定値へ跳んでいた。大きな間隔(250ms超)は保留として除く。
			if (blocked || now - lastNow > 250) startTime += Math.max(0, now - lastNow);
			lastNow = now;
			const t = Math.min(1, (now - startTime) / duration);
			const eased = 1 - Math.pow(1 - t, 3);
			const value = Math.round(target * eased);
			el.textContent = `${prefix}${value}${suffix}`;
			if (t < 1) {
				requestAnimationFrame(step);
			} else {
				el.textContent = `${prefix}${target}${suffix}`;
			}
		};
		requestAnimationFrame(step);
	};
	// loop28: 開始遅延も縦持ちゲート裏で消費しない(カウント本体はloop26で保留済み)
	if (delay > 0) {
		const heldCountup = window.portraitHeldTimeout;
		if (typeof heldCountup === "function") heldCountup(run, delay);
		else setTimeout(run, delay);
	} else run();
}
window.animateNumberCountUp = animateNumberCountUp;
