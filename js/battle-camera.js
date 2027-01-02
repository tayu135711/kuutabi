/* =========================================================
battle-camera.js — バトル: カメラワーク
(旧 battle.js を分割 / 2026/08/03 リファクタ)
内容: 「敵に注目」モードと「行動を映す」モードを行き来するバトルカメラ制御
依存: battle-scene.js (battleCamera, battleState等)
読み込み順: battle-scene.js → battle-camera.js → battle-effects.js → ...
========================================================= */
/* ---------------------------------------------------------
バトルカメラ: 「敵に注目」モードと「行動を映す」モードを行き来する
コマンド選択中は敵だけがアップで映り、誰かが行動する瞬間だけ
カメラが引いて味方も画面に入ってくる。
--------------------------------------------------------- */
const BATTLE_CAM_IDLE_POS = new THREE.Vector3(0, 1.75, .6);
const BATTLE_CAM_IDLE_LOOK = new THREE.Vector3(0, 1.05, -1.6);
const BATTLE_CAM_ACTION_POS = window.battleCameraBase ? window.battleCameraBase.clone() : new THREE.Vector3(0, 2.5, 4.6);
const BATTLE_CAM_ACTION_LOOK = window.battleCameraLookAt ? window.battleCameraLookAt.clone() : new THREE.Vector3(0, 1, -1.2);
// 追加: 技ごとに異なる行動用カメラポジション（wide/close/medium）
const BATTLE_CAM_ACTION_POS_WIDE = BATTLE_CAM_ACTION_POS.clone().add(new THREE.Vector3(0, 0, 2.4));
const BATTLE_CAM_ACTION_LOOK_WIDE = BATTLE_CAM_ACTION_LOOK.clone().add(new THREE.Vector3(0, 0, .2));
const BATTLE_CAM_ACTION_POS_CLOSE = BATTLE_CAM_ACTION_POS.clone().add(new THREE.Vector3(0, -.2, -1.6));
const BATTLE_CAM_ACTION_LOOK_CLOSE = BATTLE_CAM_ACTION_LOOK.clone().add(new THREE.Vector3(0, 0, .9));
const BATTLE_CAM_ACTION_POS_MED = BATTLE_CAM_ACTION_POS.clone().add(new THREE.Vector3(0, .1, .6));
const BATTLE_CAM_ACTION_LOOK_MED = BATTLE_CAM_ACTION_LOOK.clone().add(new THREE.Vector3(0, 0, .1));
// 追加: 全体攻撃の着弾用。味方の後ろ・上から敵の列を見る広い画(動画の後ろからの広い画)。
const BATTLE_CAM_ACTION_POS_BACKWIDE = BATTLE_CAM_ACTION_POS.clone().add(new THREE.Vector3(0, .5, 1.2));
const BATTLE_CAM_ACTION_LOOK_BACKWIDE = BATTLE_CAM_ACTION_LOOK.clone().add(new THREE.Vector3(0, .1, -1.2));
const BATTLE_CAM_ROOM_POS = new THREE.Vector3(0, 2.2, 5.8);
const BATTLE_CAM_ROOM_LOOK = new THREE.Vector3(0, .2, 0);
let battleActionVariant = "default";
let battleCameraActionLocked = false;
let skillFocusCasterModel = null;
let skillFocusCasterEntity = null;
let skillCameraFocusStyle = "close";
let lastCameraInterpolationAt = null;
let lastCameraRealAt = null;
const BATTLE_CAM_SKILLFOCUS_POS = new THREE.Vector3();
const BATTLE_CAM_SKILLFOCUS_LOOK = new THREE.Vector3();
const BATTLE_CAM_SKILL_BEAT_POS = new THREE.Vector3();
const BATTLE_CAM_SKILL_BEAT_LOOK = new THREE.Vector3();
let skillCameraBeatUntil = 0;
let skillCameraBeatPower = 0;
const BATTLE_CAMERA_COMMAND_TIME_CONSTANT_MS = 96;
const BATTLE_CAMERA_DEFAULT_TIME_CONSTANT_MS = 84;
function cameraInterpolationAlpha(deltaMs, timeConstantMs) {
	return 1 - Math.exp(-Math.max(0, deltaMs) / Math.max(1, timeConstantMs));
}
/** 特技の命中・発動瞬間に、カメラを一拍だけ寄せて攻撃感を出す。 */
function triggerSkillCameraBeat(power = .18) {
	skillCameraBeatUntil = battleNow() + 260;
	skillCameraBeatPower = Math.max(skillCameraBeatPower, power);
	triggerCameraShake(Math.max(.07, power * .55));
}
window.triggerSkillCameraBeat = triggerSkillCameraBeat;
/** skillFocusCasterModel の現在位置から、単独クローズアップ用のカメラ目標を計算する */
function updateSkillFocusCameraTarget() {
	if (!skillFocusCasterModel) return;
	const p = skillFocusCasterModel.position;
	const style = skillCameraFocusStyle;
	const distance = style === "wide" ? 1.85 : style === "medium" ? 1.45 : style === "low" ? 1.05 : 1.2;
	const height = style === "wide" ? 1.62 : style === "low" ? 1.08 : 1.35;
	BATTLE_CAM_SKILLFOCUS_POS.set(p.x, height, p.z + distance);
	BATTLE_CAM_SKILLFOCUS_LOOK.set(p.x, style === "low" ? .88 : 1.05, p.z);
}
function setSkillCameraStyle(style = "close") {
	skillCameraFocusStyle = style;
	updateSkillFocusCameraTarget();
}
window.setSkillCameraStyle = setSkillCameraStyle;
/** 技の発動者をカメラの注目対象にする。現在のカメラ位置は補間で追従させる。 */
function focusCameraOnSkill(fighter) {
	const findModelFn = window.findModelFor;
	let model = typeof findModelFn === "function" ? findModelFn(fighter) : null;
	if (!model && fighter && typeof window.enemyMeshFor === "function") {
		// 敵の場合は enemyMeshFor でモデルを取る(findModelFor は味方だけしか探さない)
		model = window.enemyMeshFor(fighter);
	}
	if (!model) return;
	skillFocusCasterModel = model;
	skillFocusCasterEntity = fighter;
	skillCameraFocusStyle = "close";
	battleActionVariant = "skillFocus";
	updateSkillFocusCameraTarget();
}
window.focusCameraOnSkill = focusCameraOnSkill;
/**
* モーションタイプからカメラバリアントを決めるユーティリティ
*/
function variantForMotion(motionType) {
	switch (motionType) {
		case "spin":
		case "dragonClaw": return "wide";
		case "bodyslam": return "close";
		case "jump":
		case "dragonRoar": return "medium";
		case "breath": return "wide";
		case "bolt": return "wide";
		case "slash":
		case "thrust":
		case "clamp":
		case "smash": return "close";
		default: return "default";
	}
}
const NORMAL_ENEMY_HEIGHT_BASELINE = 1.6;
const NORMAL_ENEMY_SPAN_BASELINE = 2.2;
const SIZE_PULLBACK_PER_HEIGHT = 1;
function computeSizePullbackFromEnemyBounds() {
	let maxPullback = 0;
	const enemyModels = window.enemyBattleModels || [];
	enemyModels.forEach((m) => {
		if (!m) return;
		// 2026/12/20 修正(全体バグ点検): 素材モデルは bind pose 箱が実体より
		// はるかに大きく、ジンジャーブレッド将軍で引きが約8.26まで膨らんで
		// いた。実測寸法(measuredSize)×現在の倍率で計算する。
		const measured = m.userData && m.userData.measuredSize;
		let h;
		let span;
		if (measured) {
			const sy = Math.abs(m.scale && m.scale.y) || 1;
			const sx = Math.abs(m.scale && m.scale.x) || 1;
			h = measured.height * sy;
			span = Math.max(measured.width, measured.depth) * sx;
		} else {
			const box = new THREE.Box3().setFromObject(m);
			if (box.isEmpty()) return;
			h = box.max.y - box.min.y;
			span = Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
		}
		maxPullback = Math.max(maxPullback, Math.max(0, h - NORMAL_ENEMY_HEIGHT_BASELINE) * SIZE_PULLBACK_PER_HEIGHT, Math.max(0, span - NORMAL_ENEMY_SPAN_BASELINE) * .65);
	});
	return maxPullback;
}
function updateActionCameraForEnemyScale(sizePullback = 0, allyCountOverride = null) {
	const basePos = window.battleCameraBase || new THREE.Vector3(0, 2.5, 4.6);
	const baseLook = window.battleCameraLookAt || new THREE.Vector3(0, 1, -1.2);
	// 2026/12/07 追加: 味方の列が広い・画面比が狭いときは、行動カメラも列が収まる分だけ引く。
	// 味方が少ない通常の画では 0 になり、従来どおり。
	const getFightersFn = window.getAllFighters;
	const allyCount = allyCountOverride !== null ? allyCountOverride : typeof getFightersFn === "function" ? getFightersFn().length : 1;
	const camAspect = window.battleCamera && typeof window.battleCamera.aspect === "number" ? window.battleCamera.aspect : 1.78;
	const allyZ = typeof window.ALLY_BATTLE_Z === "number" ? window.ALLY_BATTLE_Z : -.1;
	const rowZ = allyZ + battleRequiredAllyPlaneDistance(battleAllyRowExtent(allyCount), 0, camAspect);
	const rowPullback = Math.max(0, rowZ - basePos.z);
	sizePullback += rowPullback;
	const lift = sizePullback * .85;
	const lookLift = sizePullback * .15;
	// 2026/12/03 追加: 敵の列が奥へ下がった(z=-2.9〜-3.8)ので、行動カメラの注視点を
	// 敵側へ 0.5 寄せる。カメラ位置は変えず、画の中心が敵の列に来るようにする
	// (「距離を空ける代わり、注目は敵に」の要望)。
	const lookShift = .5;
	BATTLE_CAM_ACTION_POS.copy(basePos).add(new THREE.Vector3(0, lift, sizePullback));
	BATTLE_CAM_ACTION_LOOK.copy(baseLook).add(new THREE.Vector3(0, lookLift, -sizePullback * .3 - lookShift));
	BATTLE_CAM_ACTION_POS_WIDE.copy(basePos).add(new THREE.Vector3(0, lift, 2.4 + sizePullback));
	BATTLE_CAM_ACTION_LOOK_WIDE.copy(baseLook).add(new THREE.Vector3(0, lookLift, .2 - sizePullback * .3 - lookShift));
	BATTLE_CAM_ACTION_POS_CLOSE.copy(basePos).add(new THREE.Vector3(0, -.2 + lift, -1.6 + sizePullback));
	BATTLE_CAM_ACTION_LOOK_CLOSE.copy(baseLook).add(new THREE.Vector3(0, lookLift, .9 - sizePullback * .3 - lookShift));
	BATTLE_CAM_ACTION_POS_MED.copy(basePos).add(new THREE.Vector3(0, .1 + lift, .6 + sizePullback));
	BATTLE_CAM_ACTION_LOOK_MED.copy(baseLook).add(new THREE.Vector3(0, lookLift, .1 - sizePullback * .3 - lookShift));
	BATTLE_CAM_ACTION_POS_BACKWIDE.copy(basePos).add(new THREE.Vector3(0, .5 + lift, 1.2 + sizePullback));
	BATTLE_CAM_ACTION_LOOK_BACKWIDE.copy(baseLook).add(new THREE.Vector3(0, .1 + lookLift, -1.2 - sizePullback * .3 - lookShift));
}
function updateRoomBattleCamera(allyCount, enemyCount) {
	const totalSpread = Math.max(1, allyCount) + Math.max(1, enemyCount);
	const distance = totalSpread >= 7 ? 8.2 : totalSpread >= 5 ? 7.4 : totalSpread >= 3 ? 6.6 : 5.8;
	BATTLE_CAM_ROOM_POS.set(0, 2.2 + Math.max(0, totalSpread - 4) * .08, distance);
	BATTLE_CAM_ROOM_LOOK.set(0, .2, 0);
}
window.updateRoomBattleCamera = updateRoomBattleCamera;
function updateIdleCameraForEnemyCount(enemyCount, allyCountArg = null, sizePullback = 0) {
	let allyCount;
	if (allyCountArg === null) {
		const getFightersFn = window.getAllFighters;
		allyCount = typeof getFightersFn === "function" ? getFightersFn().length : 1;
	} else {
		allyCount = allyCountArg;
	}
	// 敵側と味方側の人数を合算して、画面内に収めるべき総人数で画角を決める。
	// 以前はMath.maxだったため「味方3人＋敵3体」でも3人分の画角になり、
	// 横に広がる隊形や複数敵の登場時に端のキャラが見切れやすかった。
	const totalSpread = Math.max(1, enemyCount) + Math.max(1, allyCount);
	// 2026/12/03 変更: 敵の列が奥へ下がった分、待機カメラの注視点も敵側へ 0.3 寄せる
	// (位置はそのまま。画の中心が敵の列に来るようにする)。
	if (totalSpread >= 7) {
		// 2026/12/10 追加(協力16体): 味方が2列になる人数では、少し高く・引いて
		// 奥の列とボスが手前の列に隠れにくい画にする(カメラの流れ自体は従来どおり)。
		const crowdPull = allyCount >= 13 ? 1.6 : allyCount >= 9 ? .9 : 0;
		BATTLE_CAM_IDLE_POS.set(0, 3.05 + sizePullback * .62 + crowdPull * .5, 5 + sizePullback + crowdPull);
		BATTLE_CAM_IDLE_LOOK.set(0, 1.2, -3.3);
	} else if (totalSpread >= 5) {
		BATTLE_CAM_IDLE_POS.set(0, 2.75 + sizePullback * .58, 4.15 + sizePullback);
		BATTLE_CAM_IDLE_LOOK.set(0, 1.18, -3.15);
	} else if (totalSpread >= 3) {
		BATTLE_CAM_IDLE_POS.set(0, 2.35 + sizePullback * .55, 3 + sizePullback);
		BATTLE_CAM_IDLE_LOOK.set(0, 1.12, -2.75);
	} else {
		BATTLE_CAM_IDLE_POS.set(0, 1.75 + sizePullback * .6, .6 + sizePullback);
		BATTLE_CAM_IDLE_LOOK.set(0, 1.05 + sizePullback * .15, -1.9 - sizePullback * .3);
	}
	// 2026/12/07 追加: 画面比が狭い(横に余裕が無い)ときは、味方の列が横に収まる距離まで引く。
	// 広い画面では従来の位置のままになる。
	const camAspect = window.battleCamera && typeof window.battleCamera.aspect === "number" ? window.battleCamera.aspect : 1.78;
	const allyZ = typeof window.ALLY_BATTLE_Z === "number" ? window.ALLY_BATTLE_Z : -.1;
	const rowZ = allyZ + battleRequiredAllyPlaneDistance(battleAllyRowExtent(allyCount), 0, camAspect);
	if (rowZ > BATTLE_CAM_IDLE_POS.z) {
		BATTLE_CAM_IDLE_POS.y += (rowZ - BATTLE_CAM_IDLE_POS.z) * .15;
		BATTLE_CAM_IDLE_POS.z = rowZ;
	}
}
let battleCameraMode = "idle";
const battleCameraCurrentPos = BATTLE_CAM_IDLE_POS.clone();
const battleCameraCurrentLook = BATTLE_CAM_IDLE_LOOK.clone();
const battleCameraCinematicPos = new THREE.Vector3();
const battleCameraCinematicLook = new THREE.Vector3();
const BATTLE_CAM_COMMAND_POS = new THREE.Vector3(1.1, 1.55, 1.75);
const BATTLE_CAM_COMMAND_LOOK = new THREE.Vector3(0, 1.05, -2.1);
let commandCameraCasterModel = null;
let commandCameraCasterEntity = null;
function updateCommandShoulderCameraTarget() {
	const m = commandCameraCasterModel;
	if (!m) {
		BATTLE_CAM_COMMAND_POS.copy(BATTLE_CAM_IDLE_POS);
		BATTLE_CAM_COMMAND_LOOK.copy(BATTLE_CAM_IDLE_LOOK);
		return;
	}
	const mx = m.userData && typeof m.userData.baseX === "number" ? m.userData.baseX : m.position.x;
	const mz = m.userData && typeof m.userData.baseZ === "number" ? m.userData.baseZ : m.position.z;
	const currentEnemyFn = window.currentEnemy;
	const enemyMeshFn = window.enemyMeshFor;
	const targetEnemy = typeof currentEnemyFn === "function" ? currentEnemyFn() : null;
	const targetMesh = targetEnemy && typeof enemyMeshFn === "function" ? enemyMeshFn(targetEnemy) : null;
	if (targetMesh && targetMesh.position) {
		// 2026/12/20 夜点検: 素材ボスはbind箱だと引き不足・注視ずれ。実測優先。
		const measuredT = targetMesh.userData && targetMesh.userData.measuredSize;
		const bounds = measuredT ? null : new THREE.Box3().setFromObject(targetMesh);
		const size = measuredT ? new THREE.Vector3(measuredT.width * Math.abs(targetMesh.scale.x || 1), measuredT.height * Math.abs(targetMesh.scale.y || 1), measuredT.depth * Math.abs(targetMesh.scale.z || 1)) : bounds.isEmpty() ? new THREE.Vector3(1.6, 1.6, 1.6) : bounds.getSize(new THREE.Vector3());
		const center = measuredT ? new THREE.Vector3(targetMesh.position.x, targetMesh.position.y + size.y / 2, targetMesh.position.z) : bounds.isEmpty() ? targetMesh.position : bounds.getCenter(new THREE.Vector3());
		const allyCount = Array.isArray(window.allyModels) ? window.allyModels.length : 1;
		const camAspect = window.battleCamera && typeof window.battleCamera.aspect === "number" ? window.battleCamera.aspect : 1.78;
		const frame = calculateBattleCommandCameraTargets(mx, mz, center.x, center.y, center.z, size.y, Math.max(size.x, size.z), battleAllyRowExtent(allyCount), camAspect);
		BATTLE_CAM_COMMAND_POS.set(frame.position.x, frame.position.y, frame.position.z);
		BATTLE_CAM_COMMAND_LOOK.set(frame.look.x, frame.look.y, frame.look.z);
	} else {
		const allyCount = Array.isArray(window.allyModels) ? window.allyModels.length : 1;
		const camAspect = window.battleCamera && typeof window.battleCamera.aspect === "number" ? window.battleCamera.aspect : 1.78;
		const frame = calculateBattleCommandCameraTargets(mx, mz, 0, 1.02, -2.1, NORMAL_ENEMY_HEIGHT_BASELINE, NORMAL_ENEMY_SPAN_BASELINE, battleAllyRowExtent(allyCount), camAspect);
		BATTLE_CAM_COMMAND_POS.set(frame.position.x, frame.position.y, frame.position.z);
		BATTLE_CAM_COMMAND_LOOK.set(frame.look.x, frame.look.y, frame.look.z);
	}
}
/**
* 味方の列が画面の横にどれだけ広がるか(中心0から端のキャラの外側まで、ワールド単位)。
* 配置側(battle-scene.ts)の間隔 spacing = min(1.05, 4.6/n) と同じ式で求め、
* 端のキャラの半分の幅として 1.0 を足す。体の半幅は約0.5だが、タケオの釣り竿のように
* 横へ大きく張り出すパーツがあるため、その分まで収まる余裕を持たせる
* (2026/12/07 実測: 5人編成でタケオの竿先が NDC 1.19 まで出ていた)。
*/
function battleAllyRowExtent(allyCount) {
	const n = Math.max(1, Math.floor(allyCount) || 1);
	// 2026/12/10 追加(協力16体): 配置側(battle-scene.ts)の2列配置と同じ式にする。
	// 奥の列の半間隔ずらし分も端の広がりに含める。
	if (n >= 7) {
		const rowCount = Math.ceil(n / 2);
		const spacing = Math.min(1.05, 6.4 / rowCount);
		return (rowCount - 1) / 2 * spacing + spacing / 2 + 1;
	}
	const spacing = Math.min(1.05, 4.6 / n);
	return (n - 1) / 2 * spacing + 1;
}
/** 横方向の画角の tan(半角)。縦FOV42度を前提に、画面比から求める */
function battleHorizontalTan(aspect) {
	const a = typeof aspect === "number" && aspect > .5 ? aspect : 1.78;
	return Math.tan(42 / 2 * Math.PI / 180) * a;
}
/**
* 味方の列全体が横に収まるために必要な、味方の列(z=allyZ)からカメラまでの距離。
* カメラの傾きぶんの余裕として 0.92 を掛ける。
*/
function battleRequiredAllyPlaneDistance(rowExtent, centerOffsetX, aspect) {
	return (rowExtent + Math.abs(centerOffsetX)) / (battleHorizontalTan(aspect) * .92);
}
function calculateBattleCommandCameraTargets(allyX, allyZ, enemyX, enemyY, enemyZ, enemyHeight, enemySpan, allyRowExtent = 1, aspect = 1.78) {
	const side = allyX >= 0 ? 1 : -1;
	const heightPullback = Math.max(0, enemyHeight - NORMAL_ENEMY_HEIGHT_BASELINE) * 1.2;
	const spanPullback = Math.max(0, enemySpan - NORMAL_ENEMY_SPAN_BASELINE) * .65;
	const pullback = Math.min(4.5, Math.max(heightPullback, spanPullback));
	// 2026/12/07 修正: 味方が多いと、肩越しカメラが端の味方を画面の外へ押し出していた。
	// 列が広いほどカメラの横位置を列の中心寄りにし、列全体が収まるまで後ろへ引く。
	// 味方が1〜2人のときは従来の肩越しの画のままになる(blend が 1 に近い)。
	const blend = Math.min(1, Math.max(.3, 1.15 - allyRowExtent * .32));
	const camX = allyX * blend + side * (.35 + .6 * blend + pullback * .3);
	const lookX = enemyX * .65 + allyX * .35 * blend;
	let camZ = allyZ + 1.85 + pullback * 1.65;
	for (let i = 0; i < 2; i++) {
		const t = (camZ - allyZ) / Math.max(.5, camZ - enemyZ);
		const centerAtAllyPlane = camX + (lookX - camX) * t;
		const needed = allyZ + battleRequiredAllyPlaneDistance(allyRowExtent, centerAtAllyPlane, aspect);
		if (needed <= camZ) break;
		camZ = needed;
	}
	// 斜めから見るぶん、上の近似だけでは端がわずかに出ることがある(実測 NDC 1.19)。
	// 列の両端を透視投影で直接確かめ、収まるまで少しずつ引く。
	{
		const camY = 1.52 + pullback * .3;
		const lookY = Math.min(2.4, Math.max(1.02, enemyY));
		const tanH = battleHorizontalTan(aspect);
		const edgeNdcX = (z, px) => {
			const fx = lookX - camX, fy = lookY - camY, fz = enemyZ - z;
			const fl = Math.hypot(fx, fy, fz) || 1;
			// right = normalize(cross(forward, up))。up=(0,1,0) なので right.y = 0
			let rx = -fz / fl, rz = fx / fl;
			const rl = Math.hypot(rx, rz) || 1;
			rx /= rl;
			rz /= rl;
			const vx = px - camX, vy = 1.3 - camY, vz = allyZ - z;
			const dotR = vx * rx + vz * rz;
			const dotF = (vx * fx + vy * fy + vz * fz) / fl;
			return dotF > 0 ? dotR / (dotF * tanH) : Infinity;
		};
		for (let i = 0; i < 12; i++) {
			if (Math.abs(edgeNdcX(camZ, -allyRowExtent)) <= .98 && Math.abs(edgeNdcX(camZ, allyRowExtent)) <= .98) break;
			camZ += Math.max(.15, (camZ - allyZ) * .06);
		}
	}
	const spreadLift = Math.max(0, camZ - (allyZ + 3.4)) * .12;
	return {
		position: {
			x: camX,
			y: 1.52 + pullback * .3 + spreadLift,
			z: camZ
		},
		look: {
			x: lookX,
			y: Math.min(2.4, Math.max(1.02, enemyY)),
			z: enemyZ
		}
	};
}
function beginBattleCameraCinematic(mesh, distance = 3.8, heightOffset = 1.1) {
	if (!mesh) return;
	const bounds = new THREE.Box3().setFromObject(mesh);
	const targetY = bounds.isEmpty() ? 1.1 : Math.min(3.2, Math.max(.9, bounds.max.y * .58));
	const size = bounds.isEmpty() ? new THREE.Vector3() : bounds.getSize(new THREE.Vector3());
	// 2026/12/15 修正(残り点検): 龍(高さ約3.4)では係数1.25だと登場・導入会話で
	// 頭頂がわずかに切れた。大きい対象が収まる係数にする。
	const framingDistance = Math.max(distance, size.y * 1.45, Math.max(size.x, size.z) * 1.2);
	battleCameraCinematicPos.set(mesh.position.x, targetY + heightOffset, mesh.position.z + framingDistance);
	battleCameraCinematicLook.set(mesh.position.x, targetY, mesh.position.z);
	battleCameraMode = "cinematic";
}
// 2026/12/03 追加: 巨大ボス(ステージ11のおにぎりロード)戦専用のカメラの引き。
// 待機・行動カメラは固定位置なので、そのままだと高さ4.3のボスの頭が画面から切れてしまう。
// battle-scene.ts が window.battleGiantBossHeight に実寸(ワールド高さ)を入れておくので、
// 基準(2.6)を超えた分だけカメラを後ろ・上へ、視点を上へずらす。
// コマンドカメラは敵の実寸から自動で引くので対象外。技フォーカスの寄りも対象外。
const GIANT_BOSS_CAMERA_HEIGHT_BASE = 2.6;
const BATTLE_CAM_GIANT_POS = new THREE.Vector3();
const BATTLE_CAM_GIANT_LOOK = new THREE.Vector3();
function giantBossCameraExcess() {
	const h = window.battleGiantBossHeight;
	return typeof h === "number" && h > GIANT_BOSS_CAMERA_HEIGHT_BASE ? h - GIANT_BOSS_CAMERA_HEIGHT_BASE : 0;
}
function endBattleCameraCinematic() {
	battleCameraMode = "action";
}
/* ---------------------------------------------------------
第2形態演出専用カメラ (2026/12/27 kani要望)
第一形態の姿のままセリフを聞かせ、斜め前上からボスだけを見せ、
光ったあと第2形態へ変わる。演出の間だけ味方・他の敵モデルを隠し、
終了時(戦闘リセット含む)に元の表示とカメラモードへ必ず戻す。
数値・判定には触らない見た目だけの仕組み。
--------------------------------------------------------- */
let bossPhase2CameraPrevMode = null;
let bossPhase2HiddenModels = [];
function restoreBossPhase2HiddenModels() {
	bossPhase2HiddenModels.forEach((entry) => {
		if (entry.model) entry.model.visible = entry.visible;
	});
	bossPhase2HiddenModels = [];
}
function focusBossPhase2Camera(fighter) {
	const model = resolveCurrentBattleModel(fighter);
	if (!model || !model.position) return false;
	// 前の演出が残っていたら先に表示を戻してから取り直す(二重に隠さない)
	restoreBossPhase2HiddenModels();
	// 姿の差し替え(placeBattleModels)後の再フォーカスでは、元のモードを保持する
	if (bossPhase2CameraPrevMode === null) {
		bossPhase2CameraPrevMode = battleCameraMode === "cinematic" ? "action" : battleCameraMode;
	}
	const pools = [...window.allyModels || [], ...window.enemyBattleModels || []];
	const seen = new Set();
	pools.forEach((m) => {
		if (!m || m === model || seen.has(m)) return;
		seen.add(m);
		bossPhase2HiddenModels.push({
			model: m,
			visible: m.visible !== false
		});
		m.visible = false;
	});
	let targetY = 1.1;
	let framing = 3.4;
	try {
		const bounds = new THREE.Box3().setFromObject(model);
		if (!bounds.isEmpty()) {
			const size = bounds.getSize(new THREE.Vector3());
			targetY = Math.min(3.2, Math.max(.9, bounds.max.y * .58));
			framing = Math.min(7.5, Math.max(3.4, size.y * 1.5, Math.max(size.x, size.z) * 1.25));
		}
	} catch (err) {}
	// 正面ではなく斜め前上(右手前・少し上)からボス単体を捉える
	battleCameraCinematicPos.set(model.position.x + framing * .55, targetY + framing * .3, model.position.z + framing * .83);
	battleCameraCinematicLook.set(model.position.x, targetY, model.position.z);
	// 技のカット割りが残っているとそちらが優先されて斜め画にならないため畳む
	if (typeof cineEnd === "function") cineEnd();
	battleCameraMode = "cinematic";
	return true;
}
window.focusBossPhase2Camera = focusBossPhase2Camera;
function endBossPhase2Camera() {
	restoreBossPhase2HiddenModels();
	// 演出中に通常フローが別モードへ進めていたら、その遷移を上書きしない
	if (bossPhase2CameraPrevMode !== null && battleCameraMode === "cinematic") {
		battleCameraMode = bossPhase2CameraPrevMode;
	}
	bossPhase2CameraPrevMode = null;
}
window.endBossPhase2Camera = endBossPhase2Camera;
function setBattleCameraMode(mode) {
	battleCameraMode = mode;
}
/**
* 戦闘を途中終了した場合にも、次の戦闘へカメラ演出を持ち越さない。
* 通常の攻撃終了時は各演出側が個別に戻すが、リタイアや強制遷移では
* その後処理を通らないことがあるため、戦闘ライフサイクル用に一括で戻す。
*/
function resetBattleCameraState() {
	// 第2形態演出の途中で戦闘が終わっても、隠したモデルと演出状態を持ち越さない
	restoreBossPhase2HiddenModels();
	bossPhase2CameraPrevMode = null;
	battleCameraMode = "idle";
	battleActionVariant = "default";
	battleCameraActionLocked = false;
	skillFocusCasterModel = null;
	skillFocusCasterEntity = null;
	commandCameraCasterModel = null;
	commandCameraCasterEntity = null;
	skillCameraBeatUntil = 0;
	skillCameraBeatPower = 0;
	lastCameraInterpolationAt = null;
	lastCameraRealAt = null;
	camShakeUntil = 0;
	camShakeMag = 0;
	camFovPunchUntil = 0;
	camFovPunchMag = 0;
	camFovPunchApplied = 0;
	// 2026/12/14 修正(朝までのバグ見つけ): NaNが現在位置に入ると補間がNaNのまま
	// 戻らなかった。リセットで現在位置・注視点も初期値へ戻す。
	battleCameraCurrentPos.copy(BATTLE_CAM_IDLE_POS);
	battleCameraCurrentLook.copy(BATTLE_CAM_IDLE_LOOK);
	cinePos.copy(BATTLE_CAM_IDLE_POS);
	cineLook.copy(BATTLE_CAM_IDLE_LOOK);
	cineEnd(true);
}
/**
* 指定した味方を、行動中の主役として強調表示する。
* 他の味方も3D空間上に常時表示したまま、行動中のキャラだけ少し前に踏み出す。
*/
function showAllyModel(fighter, show = true, keepOthers = false) {
	// 2026/12/16 修正(loop18): 全体攻撃で対象全員を強調しようと連続で呼ぶと、
	// 冒頭の resetAllAllyPoses が前の対象の強調とかばう飛び出しを消し、
	// 最後の1人だけが前に出ていた。keepOthers のときは既存の強調を残す。
	if (!keepOthers) resetAllAllyPoses();
	if (!show || !fighter) return;
	const findModelFn = window.findModelFor;
	const m = typeof findModelFn === "function" ? findModelFn(fighter) : null;
	if (!m) return;
	// loop54: 大きさ・前進は常駐表示の寄せ(updateAttackMotions)で入れる。
	// ここで直接書くと1.12倍・0.22が1フレームで跳んでいた
	m.visible = true;
	m.userData.highlighted = true;
	m.userData.highlightFactor = 1.12;
	m.userData.highlightZOffset = -.22;
}
/**
* そうこうげき専用: 参加する味方全員を同時に強調表示する。
*/
function highlightAllyModelsForAllOut(fighters) {
	resetAllAllyPoses();
	const allyList = window.allyModels || [];
	allyList.forEach((ally) => {
		if (ally) ally.visible = false;
	});
	const findModelFn = window.findModelFor;
	fighters.forEach((f) => {
		const m = typeof findModelFn === "function" ? findModelFn(f) : null;
		if (!m) return;
		// loop54: 大きさ・前進は常駐表示の寄せで入れる(直接書くと跳ぶ)
		m.visible = true;
		m.userData.highlighted = true;
		m.userData.highlightFactor = 1.18;
		m.userData.highlightZOffset = .55;
	});
}
/** 全員を待機ポーズ(等身大・定位置)に戻す。 */
function resetAllAllyPoses() {
	const allyList = window.allyModels || [];
	allyList.forEach((m) => {
		if (!m) return;
		// loop54: 大きさ・奥行きは強調/コマンドの寄せが戻す(直接戻すと跳ぶ)。
		// 横位置だけはかばう飛び出しの残りを消すため従来どおり即時戻す
		// loop8: ただし進行中モーション(かばう保持・反撃・被弾等)がある味方は
		// 横位置・向きを即時戻さない。戻すと1フレームだけ定位置へ跳んでから
		// 加算演出が再び書き、flickerになっていた。姿勢は各モーション終了と
		// 待機復帰ブレンドに任せる。
		const poseMotionActive = !!(m.userData.atkAnim || m.userData.hitAnim || m.userData.defendAnim || m.userData.settleAnim || m.userData.coverAnim || m.userData.coverGatherAnim || m.userData.counterAnim || m.userData.mimicAnim || m.userData.chargeStartAnim || m.userData.coopAnim || m.userData.victoryAnim || m.userData.enterAnim || m.userData.overlayMotionCount > 0);
		if (!poseMotionActive && m.userData.baseX !== undefined) m.position.x = m.userData.baseX;
		const baseRotationY = m.userData.baseRotationY ?? Math.PI;
		if (!poseMotionActive && m.rotation && typeof m.rotation.set === "function") {
			m.rotation.set(0, baseRotationY, 0);
		} else if (!poseMotionActive && m.rotation) {
			// 軽量なテスト用モックや簡易モデルにも対応する。
			m.rotation.x = 0;
			m.rotation.y = baseRotationY;
			m.rotation.z = 0;
		}
		m.visible = !(m.userData.fighter && m.userData.fighter.coopRetired);
		if (m.userData.fainted && typeof window.applyFaintFinalPose === "function") {
			window.applyFaintFinalPose(m);
		}
		m.userData.highlighted = false;
		m.userData.highlightFactor = 1;
		m.userData.highlightZOffset = 0;
		m.userData.isCommandActive = false;
		m.userData.faceCameraYaw = undefined;
	});
}
/**
* 2026/11/11 追加: いま行動を選んでいる味方を、カメラの方へ斜めに向けて顔を見せる。
* 戦闘カメラは味方の背中側にあるため、これまでは主人公もタケオも後ろ姿しか見えなかった。
* 向きは models-common.ts の updateCharacterPresentation が待機中にゆっくり寄せる。
* 行動が始まると resetAllAllyPoses が向きを元に戻す(カメラも切り替わる瞬間なので不自然にならない)。
*/
function setAllyCommandTurn(fighter) {
	const findModelFn = window.findModelFor;
	const m = fighter && typeof findModelFn === "function" ? findModelFn(fighter) : null;
	commandCameraCasterModel = m || null;
	commandCameraCasterEntity = fighter || null;
	if (!m || !m.userData) return;
	const x = m.userData.baseX ?? m.position.x;
	// 左の味方は右寄り・右の味方は左寄りに向けて、2人が向き合うような配置にする
	m.userData.faceCameraYaw = x <= 0 ? .42 : -.42;
	// 選択中の味方をほんの少しだけ前へ出し、主役感を強める
	// loop54: 前進0.14は常駐表示の寄せで入れる(直接書くと跳ぶ)
	m.userData.isCommandActive = true;
}
window.setAllyCommandTurn = setAllyCommandTurn;
function hideAllAllyModels() {
	// パーティ全員を常に3D空間へ表示し続けるため、待機ポーズに戻すのみにする
	resetAllAllyPoses();
}
const CINE_ELEMENT_COLOR = {
	fire: "var(--red)",
	water: "var(--blue)",
	nature: "var(--c-green-300)",
	dark: "var(--c-purple-700)",
	light: "var(--c-amber-100b)"
};
// 名前ごとの専用の見せ方(ここに書いたキャラは、自動で決まる値より優先される)
const CINE_PROFILE_OVERRIDES = {
	"あなた": {
		faceHeight: .06,
		faceSide: .2,
		tilt: .03,
		sideDir: 1,
		impactLow: true,
		fovFace: 34
	},
	"タケオ": {
		faceHeight: -.02,
		faceSide: -.22,
		tilt: -.05,
		sideDir: -1,
		impactLow: false,
		fovFace: 36
	},
	// 仲間モンスター: 役割や性格に合わせた見せ方(名前が一致するものだけ有効。ほかは自動で決まる)
	"プレッツェルの騎士": {
		faceHeight: -.1,
		faceSide: .1,
		tilt: 0,
		impactLow: true,
		fovFace: 33
	},
	"岩塩の聖騎士プレッツェル": {
		faceHeight: -.12,
		faceSide: .08,
		tilt: 0,
		impactLow: true,
		fovFace: 32
	},
	"くるくるクロワッサン": {
		faceHeight: .12,
		faceSide: .12,
		tilt: .04,
		fovFace: 36
	},
	"いちごスライム": {
		faceDist: .85,
		faceHeight: .05,
		tilt: .07,
		fovFace: 37
	},
	"たい焼き忍者": {
		tilt: -.1,
		sideDir: -1,
		orbit: .7,
		faceSide: -.15
	},
	"ハンバーグ小僧": {
		faceDist: .9,
		impactLow: true,
		faceHeight: 0
	},
	"大福おばけ": {
		faceHeight: .1,
		faceSide: 0,
		tilt: .02,
		fovFace: 38
	},
	"桜餅": {
		faceHeight: .08,
		tilt: .08,
		faceSide: .18,
		fovFace: 36
	}
};
function cineHash(text) {
	let h = 0x811c9dc5;
	for (let i = 0; i < text.length; i++) {
		h ^= text.charCodeAt(i);
		h = Math.imul(h, 16777619);
	}
	return h >>> 0;
}
function cineProfileFor(name, motion) {
	const h = cineHash(name || "?");
	const pick = (n, shift) => (h >>> shift) % n;
	const p = {
		faceDist: 1 + pick(3, 0) * .08,
		faceHeight: (pick(3, 3) - 1) * .05,
		faceSide: (pick(5, 5) - 2) * .11,
		tilt: (pick(5, 8) - 2) * .025,
		sideDir: pick(2, 11) === 0 ? 1 : -1,
		sideDist: 2.3 + pick(3, 13) * .2,
		orbit: .25,
		impactLow: pick(2, 15) === 0,
		impactSide: (pick(3, 17) - 1) * .22,
		fovFace: 33 + pick(3, 19) * 2
	};
	// 技の種類による違い: 重い技は下からあおり・大きく寄る、回転技は回り込む、ブレスは遠くから撮る
	if (motion === "smash" || motion === "bodyslam") {
		p.impactLow = true;
		p.faceDist *= .9;
	} else if (motion === "spin") {
		p.orbit = 1.05;
		p.sideDist += .2;
	} else if (motion === "breath") {
		p.sideDist += .8;
		p.orbit = .15;
	} else if (motion === "jump") {
		p.impactLow = false;
	}
	return Object.assign(p, CINE_PROFILE_OVERRIDES[name] || {});
}
const cine = {
	active: false,
	shot: null,
	baseFov: 0,
	expireAt: 0,
	fx: false
};
const cinePos = new THREE.Vector3();
const cineLook = new THREE.Vector3();
let cineTiltNow = 0;
// ---- 2026/11/17 追加: カットの「緩急」と、敵の体でカメラが隠れるのを避ける仕組み ----
// ・顔のアップ/横から追う/味方の列は、いまのカメラ位置からなめらかに移る(急にパッと切り替わらない)。
//   着弾のアップだけは、命中の瞬間を見せたいので今までどおり一瞬で切り替える(急)。
// ・カットが終わるときも、画角・傾きを一気に戻さず、ゆっくり元に戻す(緩)。
// ・カメラと映したいもののあいだに別のモデル(特に大きな敵の背中)が入るときは、
//   回り込む・少し寄る・少し上げるを試して、隠れない位置に置き直す。
const CINE_BLEND_MS = {
	face: 420,
	bossSolo: 420,
	side: 360,
	row: 440,
	impact: 0
};
// 2026/12/28 追加(ボスの技カメラ刷新): bossSolo/row soloTargets で隠したモデルの控え。
// 開始時の visible を控えて cineEnd・次のカットで必ず戻す(倒れた味方等の状態を壊さない)。
let cineHiddenModels = [];
function cineRestoreHiddenModels() {
	cineHiddenModels.forEach(({ model, visible }) => {
		if (model) model.visible = visible;
	});
	cineHiddenModels = [];
}
function cineHideNonTargets(keep) {
	cineRestoreHiddenModels();
	const keepSet = new Set((keep || []).filter(Boolean));
	const pools = [...window.allyModels || [], ...window.enemyBattleModels || []];
	// 2026/12/29 kani指摘「カメラがボスの後ろで隠れたりしています」: keepが
	// 現在のモデル一覧に無い(モデル置き直し等)と主体まで全部隠れてしまう。
	// 一致が1つも無いときは隠さない(見える側へ倒す)。持ち主が同じモデルも残す。
	const keepOwners = new Set([...keepSet].map((m) => m && m.userData && (m.userData.fighter || m.userData.enemy)).filter(Boolean));
	pools.forEach((m) => {
		const owner = m && m.userData && (m.userData.fighter || m.userData.enemy);
		if (owner && keepOwners.has(owner)) keepSet.add(m);
	});
	if (!pools.some((m) => keepSet.has(m))) return;
	pools.forEach((m) => {
		if (!m || keepSet.has(m)) return;
		cineHiddenModels.push({
			model: m,
			visible: m.visible !== false
		});
		m.visible = false;
	});
}
const CINE_RELEASE_FOV_MS = 480;
const CINE_RETURN_SLOW_MS = 800;
let cineFovBack = null;
let cineReturnUntil = 0;
// FOVパンチで加算済みの量。カット/余韻が画角を絶対値で上書きしたときに
// 二重に引かないよう、ここで持って上書き側から消せるようにする。
let camFovPunchApplied = 0;
/**
* 2026/12/15 修正(夜間バグ探し第3周): リサイズで基準FOVが変わっても
* (アスペクトが1を跨いで縦画面補正が入る/外れる)、カット中は
* cine.baseFov が開始時の古い基準のまま残り、カット終了時に古い画角へ
* 戻っていた(battle-scene.ts のコメントどおりになっていなかった)。
* リサイズ側から新しい基準を伝え、戻り先を差し替える。
* 余韻(cineFovBack)中も戻り先を差し替える。パンチ適用中なら、
* パンチ分を保ったまま土台だけ新しい基準へ移す。
*/
function cineNoteBaseFov(nextBaseFov, prevBaseFov) {
	if (!(nextBaseFov > 0)) return;
	if (cine.active) cine.baseFov = nextBaseFov;
	if (cineFovBack) {
		cineFovBack.to = nextBaseFov;
		return;
	}
	if (!cine.active && camFovPunchApplied !== 0) {
		const cam = window.battleCamera;
		if (cam && Math.abs(cam.fov - (prevBaseFov + camFovPunchApplied)) < .01) {
			cam.fov = nextBaseFov + camFovPunchApplied;
			cam.updateProjectionMatrix();
		}
	}
}
window.cineNoteBaseFov = cineNoteBaseFov;
const cineRay = new THREE.Ray();
const cineHit = new THREE.Vector3();
const cineDir = new THREE.Vector3();
/**
* 中景プロップ(岩・鳥居・柱など)の箱を集める。
* 2026/12/14 追加(実機指摘対応): 列カットのカメラが敵の列より奥(中景の帯)へ
* 入り、岩が画面いっぱいに映ることがあった。背の高い中景だけを遮蔽物として
* 扱い、カメラがその中・手前すれすれに入らないようにする。
*/
function cineCollectMidgroundBoxes() {
	const boxes = [];
	const group = window.battleBgGroup;
	if (!group || !Array.isArray(group.children)) return boxes;
	group.children.forEach((child) => {
		if (!child || child.visible === false) return;
		// 2026/12/14 修正(リリース前点検): 半透明の光の筋(opacity 0.07〜0.15・
		// depthWrite無効の平面)まで遮蔽物として数え、不要な回り込み・押し出しで
		// カメラが跳ねていた。実体のある(不透明な)部品を持つものだけを数える。
		let hasSolid = false;
		const visit = (o) => {
			if (!o || hasSolid) return;
			const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
			for (const m of mats) {
				if (!m) continue;
				const translucent = m.transparent === true && typeof m.opacity === "number" && m.opacity < .35;
				if (!translucent && m.depthWrite !== false) {
					hasSolid = true;
					return;
				}
			}
			(o.children || []).forEach(visit);
		};
		visit(child);
		if (!hasSolid) return;
		if (typeof child.updateMatrixWorld === "function") child.updateMatrixWorld(true);
		const b = new THREE.Box3().setFromObject(child);
		if (b.isEmpty()) return;
		const h = b.max.y - b.min.y;
		const cz = (b.min.z + b.max.z) / 2;
		if (h < .8 || cz > -3.9) return;
		boxes.push(b);
	});
	return boxes;
}
/** カメラの邪魔になりうるモデルの箱(味方・敵のうち、映したいもの以外) */
function cineCollectOccluders(exclude, lookAt, enemyAndPropsOnly = false) {
	const boxes = [];
	const push = (arr) => {
		if (!Array.isArray(arr)) return;
		arr.forEach((m) => {
			if (!m || m.visible === false || exclude.includes(m)) return;
			if (typeof m.updateMatrixWorld === "function") m.updateMatrixWorld(true);
			const b = new THREE.Box3().setFromObject(m);
			if (b.isEmpty()) return;
			b.expandByScalar(-.05);
			if (b.containsPoint(lookAt)) return;
			boxes.push(b);
		});
	};
	if (!enemyAndPropsOnly) push(window.allyModels);
	push(window.enemyBattleModels);
	cineCollectMidgroundBoxes().forEach((b) => {
		const shrunk = b.clone();
		shrunk.expandByScalar(-.05);
		if (!shrunk.containsPoint(lookAt)) boxes.push(shrunk);
	});
	return boxes;
}
/**
* 2026/12/09 追加(実機動画の指摘対応): カメラが中に入ってはいけないモデルの箱を集める。
* カットの始点・終点は cineAvoidOcclusion で置き直せるが、いまのカメラ位置から
* ショットへ移る途中(blend)の直線経路は誰も見ていなかったため、前のカットの位置に
* よっては主人公の体の中を通り抜け、青い体が画面いっぱいに映る一瞬があった。
* 映す本人も含めて全モデルの箱(少し広げたもの)を控え、移行中は箱の外へ押し出す。
*/
function cineCollectAvoidBoxes(excludeModels) {
	const boxes = [];
	const push = (arr) => {
		if (!Array.isArray(arr)) return;
		arr.forEach((m) => {
			if (!m || m.visible === false || excludeModels.includes(m)) return;
			if (typeof m.updateMatrixWorld === "function") m.updateMatrixWorld(true);
			const b = new THREE.Box3().setFromObject(m);
			if (b.isEmpty()) return;
			// 箱そのままを控え、広げる量は使うときに決める(移行中は広く、終わったらほぼ箱そのもの)
			boxes.push(b);
		});
	};
	push(window.allyModels);
	push(window.enemyBattleModels);
	// 中景プロップ(岩など)の中も通らない
	cineCollectMidgroundBoxes().forEach((b) => boxes.push(b));
	return boxes;
}
/** entity(味方/敵/対戦fighter)から現在のモデルを引き直す */
function resolveCurrentBattleModel(entity) {
	if (!entity) return null;
	const findModelFn = window.findModelFor;
	let model = typeof findModelFn === "function" ? findModelFn(entity) : null;
	if (!model && typeof window.enemyMeshFor === "function") model = window.enemyMeshFor(entity);
	if (!model) {
		const pools = [...window.allyModels || [], ...window.enemyBattleModels || []];
		model = pools.find((m) => m && m.userData && (m.userData.fighter === entity || m.userData.enemy === entity)) || null;
	}
	return model;
}
/**
* 2026/12/15 修正(夜間バグ探し第2周): 召喚・分身・復活でモデルを置き直すと、
* カメラが破棄済みの旧モデルを参照し続けていた。持ち主entityから新モデルへ
* 再解決する。進行中カットも追従・回避対象を付け替え、解決できなければ安全に終了する。
*/
function rebindBattleCameraModels() {
	if (skillFocusCasterEntity) {
		skillFocusCasterModel = resolveCurrentBattleModel(skillFocusCasterEntity);
		if (skillFocusCasterModel) updateSkillFocusCameraTarget();
		else if (battleActionVariant === "skillFocus") battleActionVariant = "default";
	}
	if (commandCameraCasterEntity) {
		commandCameraCasterModel = resolveCurrentBattleModel(commandCameraCasterEntity);
		updateCommandShoulderCameraTarget();
	}
	const shot = cine.shot;
	if (cine.active && shot) {
		const rebind = (m) => {
			if (!m) return null;
			const pools = [...window.allyModels || [], ...window.enemyBattleModels || []];
			if (pools.includes(m)) return m;
			const entity = m.userData && (m.userData.fighter || m.userData.enemy);
			return entity ? resolveCurrentBattleModel(entity) : null;
		};
		if (shot.followModel) {
			const next = rebind(shot.followModel);
			if (!next) {
				cineEnd();
				return;
			}
			shot.followModel = next;
			shot.followBase = next.position && typeof next.position.clone === "function" ? next.position.clone() : null;
		}
		if (Array.isArray(shot.avoidModels)) {
			shot.avoidModels = shot.avoidModels.map(rebind).filter(Boolean);
			shot.avoidBoxes = cineCollectAvoidBoxes(shot.avoidModels);
		}
	}
}
window.rebindBattleCameraModels = rebindBattleCameraModels;
/** 1モデルの箱(margin だけ広げたもの)。動く対象は毎フレーム測り直すために使う */
function cineAvoidBoxFor(model, margin) {
	if (!model || model.visible === false) return null;
	if (typeof model.updateMatrixWorld === "function") model.updateMatrixWorld(true);
	const b = new THREE.Box3().setFromObject(model);
	if (b.isEmpty()) return null;
	b.expandByScalar(margin);
	return b;
}
/**
* カメラ位置が箱の中にあったら、いちばん近い面の外へ押し出す。
* 2026/12/11 修正(おにぎりロード戦の実機動画対応): 底面(dy1)へは押し出さない。
* 箱の低い位置に入ったカメラが底面へ出され、地面より下からボスの顎下を
* 見上げる画(モデル内部のように見えるコマ)になっていたため。底が最も近くても
* 次に近い面(上面・側面・前後面)へ出す。
*/
function cinePushCameraOutOfBoxes(pos, boxes) {
	for (let pass = 0; pass < 2; pass++) {
		let moved = false;
		boxes.forEach((b) => {
			if (!b || !b.containsPoint(pos)) return;
			const dx1 = pos.x - b.min.x, dx2 = b.max.x - pos.x;
			const dy2 = b.max.y - pos.y;
			const dz1 = pos.z - b.min.z, dz2 = b.max.z - pos.z;
			const minPen = Math.min(dx1, dx2, dy2, dz1, dz2);
			if (minPen === dy2) pos.y = b.max.y + .02;
			else if (minPen === dx1) pos.x = b.min.x - .02;
			else if (minPen === dx2) pos.x = b.max.x + .02;
			else if (minPen === dz1) pos.z = b.min.z - .02;
			else pos.z = b.max.z + .02;
			moved = true;
		});
		if (!moved) break;
	}
}
/**
* 2026/12/10 追加(モーション証拠の指摘対応): カットの種類ごとに、注視点までの
* 最小距離を決める。味方の通常攻撃でカメラが敵に寄りすぎ、敵の体で画面が
* 埋まって攻撃が読めないコマがあったため。寄る→命中→引くの流れと構図の
* 始点・終点は変えず、下限を割ったときだけ視線方向へ押し戻す。
* 顔アップは寄りが演出そのものなので下限は低めにし、モデル内部への
* 入り込みだけを防ぐ。
*/
function cineMinLookDistance(kind, targetH, targetW, baseDist) {
	const h = Math.max(.5, targetH || 0);
	const w = Math.max(.5, targetW || 0);
	const base = Math.max(0, baseDist || 0);
	if (kind === "face") return Math.max(.95, base * .72);
	if (kind === "side") return Math.max(2.2, base * .85);
	if (kind === "row") return Math.max(2.6, base * .85);
	return Math.max(2, h * 1.7, w * 1.45);
}
/** カメラが注視点へ minDist より近づいたら、視線方向へ押し戻して距離を保つ */
function cineEnforceMinLookDistance(pos, look, minDist) {
	if (!(minDist > 0)) return;
	const dx = pos.x - look.x, dy = pos.y - look.y, dz = pos.z - look.z;
	const d = Math.hypot(dx, dy, dz);
	if (d >= minDist) return;
	if (d < 1e-4) {
		pos.z = look.z + minDist;
		return;
	}
	const k = minDist / d;
	pos.x = look.x + dx * k;
	pos.y = look.y + dy * k;
	pos.z = look.z + dz * k;
}
/**
* 箱の中心がカメラの前方にあるか。
* 2026/12/15 修正(夜間バグ探し第3周): 全体攻撃の着弾で横ずらしを縮めると
* カメラが術者のすぐ前(拡張した回避箱の中)に入り、背後の術者に押し出されて
* 端が再び切れていた。背後のモデルは画を塞がないので、押し出し対象にしない。
*/
function cineBoxBlocksView(pos, look, box) {
	const cx = (box.min.x + box.max.x) / 2 - pos.x;
	const cy = (box.min.y + box.max.y) / 2 - pos.y;
	const cz = (box.min.z + box.max.z) / 2 - pos.z;
	return cx * (look.x - pos.x) + cy * (look.y - pos.y) + cz * (look.z - pos.z) > 0;
}
/** カメラ→注目点の線が、何個のモデルを横切るか(カメラがモデルの中にあるときは重く数える) */
function cineCountBlockers(pos, look, boxes) {
	cineDir.subVectors(look, pos);
	const len = cineDir.length();
	if (len < .01) return 0;
	cineDir.divideScalar(len);
	cineRay.set(pos, cineDir);
	let n = 0;
	boxes.forEach((b) => {
		if (b.containsPoint(pos)) {
			n += 2;
			return;
		}
		if (cineRay.intersectBox(b, cineHit) && pos.distanceTo(cineHit) < len - .6) n += 1;
	});
	return n;
}
/**
* ショットの始点・終点が隠れるなら、回り込み・寄り・上げを試して隠れにくい位置に置き直す。
* 隠れないなら何も変えない。見つからなければ元のまま。
*/
function cineAvoidOcclusion(fromPos, toPos, look, exclude, extraLooks = []) {
	const boxes = cineCollectOccluders(exclude, look);
	// 各人の体の見え方は、敵と中景プロップでだけ判定する。味方同士は列に並んで
	// いるため、横カットで味方を避けようと回り込むと敵の背中側へ回ってしまう。
	const enemyBoxes = cineCollectOccluders(exclude, look, true);
	if (!boxes.length && !enemyBoxes.length) return {
		from: fromPos,
		to: toPos,
		moved: false
	};
	// 2026/12/14 修正(実機指摘対応): 注視点(列の中央)だけを見ていたため、中央が
	// 敵と敵のすき間から見えていれば「隠れていない」と判定し、端の味方が敵の
	// 背中に隠れたままになっていた。映したい各人の位置もあわせて見る。
	const looks = [{
		pos: look,
		weight: 1,
		boxes
	}, ...extraLooks.filter(Boolean).map((l) => l && l.pos ? {
		...l,
		boxes: enemyBoxes
	} : {
		pos: l,
		weight: .8,
		boxes: enemyBoxes
	})];
	const score = (f, t) => looks.reduce((sum, l) => {
		return sum + l.weight * (cineCountBlockers(f, l.pos, l.boxes) + cineCountBlockers(t, l.pos, l.boxes));
	}, 0);
	const base = score(fromPos, toPos);
	if (base === 0) return {
		from: fromPos,
		to: toPos,
		moved: false
	};
	let bestTotal = base;
	let best = null;
	const angles = [
		.3,
		-.3,
		.6,
		-.6,
		.9,
		-.9,
		1.25,
		-1.25
	];
	[
		1,
		.75,
		.55
	].forEach((pull) => {
		[
			0,
			.7,
			1.3
		].forEach((lift) => {
			(pull === 1 && lift === 0 ? angles : [0, ...angles]).forEach((a) => {
				const c = Math.cos(a), s = Math.sin(a);
				const xf = (p) => {
					const dx = (p.x - look.x) * pull, dz = (p.z - look.z) * pull;
					// 回り込み先も中景(岩など)の帯へは入らない
					return new THREE.Vector3(look.x + dx * c - dz * s, p.y + lift, Math.max(-3.95, look.z + dx * s + dz * c));
				};
				const f = xf(fromPos), t = xf(toPos);
				if (Math.hypot(f.x - look.x, f.z - look.z) < 1) return;
				const total = score(f, t) + Math.abs(a) * .2 + lift * .3 + (1 - pull) * .6;
				if (total < bestTotal - 1e-6) {
					bestTotal = total;
					best = {
						from: f,
						to: t
					};
				}
			});
		});
	});
	return best ? {
		from: best.from,
		to: best.to,
		moved: true
	} : {
		from: fromPos,
		to: toPos,
		moved: false
	};
}
/** カット終了後の「余韻」: 画角と傾きを、一気にではなくゆっくり元へ戻す(毎フレーム呼ぶ)
*  2026/12/16 修正(モーション点検): 傾きの戻しが「1フレームごとに0.86倍」で
*  フレームレート依存だった(高fpsほど速く戻る)。実時間のフレーム間隔で
*  換算し、60fpsでは従来どおり1フレーム0.86倍の見え方を保つ。構図は不変。 */
function cineUpdateRelease(now, dtMs = 1e3 / 60) {
	const cam = window.battleCamera;
	if (!cam || cine.active) return;
	if (cineFovBack) {
		const p = Math.min(1, Math.max(0, (now - cineFovBack.t0) / cineFovBack.dur));
		const k = p * p * (3 - 2 * p);
		cam.fov = cineFovBack.from + (cineFovBack.to - cineFovBack.from) * k;
		cam.updateProjectionMatrix();
		// 絶対値で上書きしたので、前フレームのパンチ分はもう含まれていない
		camFovPunchApplied = 0;
		if (p >= 1) cineFovBack = null;
	}
	if (Math.abs(cineTiltNow) > 5e-4) {
		cineTiltNow *= Math.pow(.86, Math.max(0, dtMs) / (1e3 / 60));
		cam.up.set(Math.sin(cineTiltNow), Math.cos(cineTiltNow), 0);
	} else if (cineTiltNow !== 0) {
		cineTiltNow = 0;
		cam.up.set(0, 1, 0);
	}
}
function cineBounds(objects) {
	const box = new THREE.Box3();
	// 2026/12/09 修正: ぼうぎょ中の盾マークは体の前に出るため、構図の基準に含めると
	// カメラが盾に近づきすぎて味方が隠れる。測るときだけ盾を隠す
	const hiddenShields = [];
	objects.forEach((o) => {
		const shield = o && o.userData ? o.userData.defendFrontShield : null;
		if (shield && shield.visible !== false) {
			shield.visible = false;
			hiddenShields.push(shield);
		}
	});
	// loop15: 構図は本体箱で測る(bind箱・武器・影・粒で距離がずれていた)
	objects.forEach((o) => {
		if (!o) return;
		if (typeof window.modelBodyWorldBox === "function") {
			try {
				box.union(window.modelBodyWorldBox(o));
				return;
			} catch (e) {}
		}
		box.expandByObject(o);
	});
	hiddenShields.forEach((shield) => {
		shield.visible = true;
	});
	return box;
}
/**
* 2026/12/15 追加(夜間バグ探し第3周): カットの収まりを、映したいモデルの
* 箱の頂点を実際に透視投影して確かめる仕組み。
* 以前は種類ごとの近似式(幅/高さ/距離)だけで画角を決めていたため、
*  ・全体攻撃の着弾: 距離が味方列手前で潰れ、横ずらしで視線が斜めになる分と
*    手前端までの距離を過大評価し、敵4体の端が切れた(協力の前列では
*    反対側の端がカメラ平面の後ろに入った)
*  ・横カット: 横方向の広がりと対象の大きさ(巨大ボス)を見ておらず切れた
*  ・列カット: 縦の収まりを計算しておらず、協力の後列や遮蔽回避後の
*    足元が画面外だった
* 初期構図はそのままに、収まらないときだけ
* 「画角を広げる → 着弾は横ずらしを縮める → カメラを引く」の順で直す。
* 通常対象で収まっている画は一切変えない。
*/
function cineFitPoints(models) {
	const points = [];
	(models || []).filter(Boolean).forEach((m) => {
		const b = cineBounds([m]);
		if (b.isEmpty()) return;
		const xs = [b.min.x - .05, b.max.x + .05];
		const ys = [b.min.y - .02, b.max.y + .04];
		const zs = [b.min.z - .05, b.max.z + .05];
		xs.forEach((x) => ys.forEach((y) => zs.forEach((z) => points.push({
			x,
			y,
			z
		}))));
	});
	return points;
}
/** 全頂点が |NDC| <= limit に収まる最小の縦FOV(度)。カメラ平面の後ろがあれば Infinity */
function cineRequiredFov(pos, look, tilt, points, aspect, limit) {
	const a = aspect > 0 ? aspect : 16 / 9;
	let fx = look.x - pos.x, fy = look.y - pos.y, fz = look.z - pos.z;
	const fl = Math.hypot(fx, fy, fz);
	if (!(fl > .01) || !points.length) return 0;
	fx /= fl;
	fy /= fl;
	fz /= fl;
	// right = normalize(cross(forward, up))、up は傾きぶん回したもの
	const ux0 = Math.sin(tilt), uy0 = Math.cos(tilt);
	let rx = fy * 0 - fz * uy0, ry = fz * ux0 - fx * 0, rz = fx * uy0 - fy * ux0;
	const rl = Math.hypot(rx, ry, rz);
	if (!(rl > 1e-4)) return Infinity;
	rx /= rl;
	ry /= rl;
	rz /= rl;
	// trueUp = cross(right, forward)
	const ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx;
	let needTan = 0;
	for (const p of points) {
		const vx = p.x - pos.x, vy = p.y - pos.y, vz = p.z - pos.z;
		const zf = vx * fx + vy * fy + vz * fz;
		if (zf <= .2) return Infinity;
		const dotR = Math.abs(vx * rx + vy * ry + vz * rz);
		const dotU = Math.abs(vx * ux + vy * uy + vz * uz);
		needTan = Math.max(needTan, dotR / (zf * a * limit), dotU / (zf * limit));
	}
	return 2 * Math.atan(needTan) * 180 / Math.PI;
}
/**
* 始点・終点の両方で頂点が収まるよう、画角・横ずらし・距離を調整する。
* 戻り値 relaxed は、着弾で「味方の列より前」の制約を外して引いたかどうか。
*/
function cineEnsureFraming(kind, framing, tilt, points, aspect, limit, maxFov, canCenterX, canRelaxImpact, impactHomeZ = Infinity) {
	let relaxed = false;
	let adjusted = false;
	if (!points.length) return {
		framing,
		relaxed
	};
	const required = () => Math.max(cineRequiredFov(framing.fromPos, framing.fromLook, tilt, points, aspect, limit), cineRequiredFov(framing.toPos, framing.toLook, tilt, points, aspect, limit));
	let req = required();
	if (req > maxFov && canCenterX) {
		// 横ずらしが大きいと反対側の端が遠くへ逃げる。画角の上限で収まらない
		// ときだけ、ずらしを1/4に縮めて正面寄りにする(斜めの画は少し残す)
		framing.fromPos.x = framing.fromLook.x + (framing.fromPos.x - framing.fromLook.x) * .25;
		framing.toPos.x = framing.toLook.x + (framing.toPos.x - framing.toLook.x) * .25;
		adjusted = true;
		req = required();
	}
	if (req > maxFov) {
		// 引く。着弾で味方列手前に潰れている場合は、巨大対象と同じく制約を
		// 外して列の後ろ上から見る(そのままでは端がカメラ平面の後ろに入る)。
		// 始点・終点は別々に引く(着弾の寄りが強い終点だけ引けば済む場合に、
		// 始点まで後ろへ下げて画を変えないため)。
		if (kind === "impact" && canRelaxImpact) relaxed = true;
		adjusted = true;
		const pullUntilFits = (pos, look) => {
			for (let i = 0; i < 80; i++) {
				if (cineRequiredFov(pos, look, tilt, points, aspect, limit) <= maxFov) break;
				pos.x = look.x + (pos.x - look.x) * 1.05;
				pos.y = look.y + (pos.y - look.y) * 1.05;
				pos.z = look.z + (pos.z - look.z) * 1.05;
				if (kind === "row") pos.z = Math.max(-3.85, pos.z);
				if (kind === "side") pos.z = Math.max(-3.9, pos.z);
				pos.y = Math.max(.35, pos.y);
				// 味方の列より後ろへ出たときだけ、頭越しに見える高さへ上げる
				if (kind === "impact" && relaxed && pos.z > impactHomeZ) pos.y = Math.max(pos.y, look.y + .85);
			}
		};
		pullUntilFits(framing.fromPos, framing.fromLook);
		pullUntilFits(framing.toPos, framing.toLook);
	}
	const reqFrom = cineRequiredFov(framing.fromPos, framing.fromLook, tilt, points, aspect, limit);
	const reqTo = cineRequiredFov(framing.toPos, framing.toLook, tilt, points, aspect, limit);
	if (adjusted) {
		// 位置を直した場合は、元の(切れていた)画角に引きずられず必要値に寄せる
		framing.fromFov = Math.min(maxFov, Math.max(34, reqFrom));
		framing.toFov = Math.min(maxFov, Math.max(34, reqTo));
	} else {
		// 画角は、元の値と「収まるのに必要な値」の大きい方(元の画は狭めない)
		framing.fromFov = Math.min(maxFov, Math.max(framing.fromFov, reqFrom));
		framing.toFov = Math.min(maxFov, Math.max(framing.toFov, reqTo));
	}
	return {
		framing,
		relaxed
	};
}
function calculateCinematicSideCameraDistance(midpointX, midpointZ, casterX, casterZ, sideDistance, reach, casterWidth, casterHeight, casterDepth) {
	const centerOffset = Math.hypot(casterX - midpointX, casterZ - midpointZ);
	const casterRadius = Math.hypot(casterWidth, casterHeight, casterDepth) * .5;
	return Math.max(sideDistance + reach * .55, centerOffset + casterRadius + 1);
}
/**
* 技や攻撃のカメラワークに劇的な「緩急」をもたらすイージングカーブ。
* ショットの種類(着弾・顔アップ・横追従・全体列)に応じて、
* 急速な加速(スナップイン)・タメ(静止)・余韻(スムースアウト)のメリハリをつける。
*/
function cineEase(t, kind = "default") {
	const s = Math.min(1, Math.max(0, t));
	if (kind === "impact") {
		// 着弾の緩急: 最初の約2割で一気に寄る(急) → ヒットストップ中はほぼ止まる(静) → ゆっくり余韻(緩)
		if (s < .2) {
			const p = s / .2;
			return (1 - Math.pow(1 - p, 3)) * .82;
		}
		if (s < .5) {
			const p = (s - .2) / .3;
			return .82 + p * .06;
		}
		const p = (s - .5) / .5;
		return .88 + (1 - Math.pow(1 - p, 2)) * .12;
	}
	// 顔のアップ・横から追う: ゆっくり動き出して、ゆっくり止まる(2026/11/17: 動き出しの急加速をやめた)
	if (kind === "face" || kind === "bossSolo" || kind === "side") return s * s * (3 - 2 * s);
	// 味方の列: 静かに寄っていき、最後はやわらかく止まる
	if (kind === "row") return Math.sin(s * Math.PI / 2);
	return 1 - Math.pow(1 - s, 3);
}
/** 味方を敵の方向(基本の向き)へ戻す。操作待ちの「カメラへ向く」向きが残っていても、顔のカットで後頭部が映らないようにする */
function cineFaceForward(model) {
	if (!model || !model.userData) return;
	model.userData.faceCameraYaw = undefined;
	model.rotation.y = typeof model.userData.baseRotationY === "number" ? model.userData.baseRotationY : Math.PI;
}
function cineEnsureFx() {
	let fx = document.getElementById("cine-fx");
	if (fx) return fx;
	const wrap = document.getElementById("battle-stage-wrap");
	if (!wrap) return null;
	fx = document.createElement("div");
	fx.id = "cine-fx";
	fx.setAttribute("aria-hidden", "true");
	fx.innerHTML = "<div class=\"cine-bar top\"></div><div class=\"cine-bar bottom\"></div><div class=\"cine-lines\"></div>";
	wrap.appendChild(fx);
	return fx;
}
/**
* 2026/12/04 追加: 顔アップの「追従」量。カット開始時の本人の位置から、いまどれだけ動いたか。
* 敵のとくぎは顔アップ(900ms)と同時に近接モーションが始まり、着弾までに敵が
* 約2.1〜3.0も前進する。カメラはカット開始位置で固定されていたため、敵がカメラを
* 通り過ぎて背後に回り、着弾カットまでの間「背景だけが映る」状態になっていた。
* 本人の移動量をカメラ位置と注視点へそのまま加えれば、カット開始時点の
* 相対フレーミングが保たれ、突進しても本人が画角から外れない。
* 本人が動かないカット(味方のとくぎ・ボスのため・補助・アイテム)では常に0で、従来と同じ画になる。
*/
function cineFollowOffset(shot) {
	if (!shot || !shot.followModel || !shot.followBase || !shot.followModel.position) return null;
	const p = shot.followModel.position;
	const b = shot.followBase;
	return {
		x: p.x - b.x,
		y: p.y - b.y,
		z: p.z - b.z
	};
}
/** 画面の傾き・画角も含めて、いまのショットの姿勢を計算する */
function cineComputePose(now) {
	const s = cine.shot;
	if (!s) return;
	const elapsed = (now - s.t0) / s.dur;
	const e = cineEase(elapsed, s.kind || "default");
	cinePos.copy(s.fromPos).lerp(s.toPos, e);
	cineLook.copy(s.fromLook).lerp(s.toLook, e);
	// いまのカメラ位置からなめらかに移る(blendMs が 0 のカットは一瞬で切り替え)
	let b = 1;
	if ((s.blendMs || 0) > 0 && s.blendPos && s.blendLook) {
		const p = Math.min(1, Math.max(0, (now - s.t0) / s.blendMs));
		b = p * p * (3 - 2 * p);
		cinePos.set(s.blendPos.x + (cinePos.x - s.blendPos.x) * b, s.blendPos.y + (cinePos.y - s.blendPos.y) * b, s.blendPos.z + (cinePos.z - s.blendPos.z) * b);
		cineLook.set(s.blendLook.x + (cineLook.x - s.blendLook.x) * b, s.blendLook.y + (cineLook.y - s.blendLook.y) * b, s.blendLook.z + (cineLook.z - s.blendLook.z) * b);
	}
	// 顔アップ中に本人が動いたら、カメラも同じだけ動いて追いかける(上の cineFollowOffset の説明参照)
	const follow = cineFollowOffset(s);
	if (follow) {
		cinePos.x += follow.x;
		cinePos.y += follow.y;
		cinePos.z += follow.z;
		cineLook.x += follow.x;
		cineLook.y += follow.y;
		cineLook.z += follow.z;
	}
	// 2026/12/09 追加(実機動画の指摘対応): 移行中(blend)はモデルの上を通るように
	// 少し持ち上げ、カメラがモデルの中に入ったら箱の外へ押し出す。
	// 前のカットの位置によっては移行の直線が主人公の体を通り抜け、体が画面いっぱいに
	// 映る一瞬があったため。移行が終わったあとも、本人が踏み込んでカメラに近づく
	// 場合に備えて押し出しだけは続ける(構図の始点・終点は従来どおり)。
	if (b < 1 && s.blendPos) {
		const travel = Math.hypot(cinePos.x - s.blendPos.x, cinePos.z - s.blendPos.z);
		cinePos.y += Math.sin(Math.PI * b) * Math.min(.9, travel * .22);
	}
	if (s.avoidBoxes && s.avoidBoxes.length || s.avoidModels && s.avoidModels.length) {
		// 広げる量は移行中だけ大きくする。映す相手・本人(avoidModels)は移行後も
		// 下限0.30を残す: 箱の表面すれすれ(0.02)だと近クリップ面より手前に体が
		// 来て画面が埋まるため(2026/12/10、モーション証拠の指摘対応)。
		// それ以外のモデル(avoidBoxes)は移行中の通過防止だけが目的で、移行後は
		// 従来どおり0.02に戻す(置き直しで避けた構図を後から動かさないため)。
		const blendMargin = .02 + .33 * (1 - b);
		const modelMargin = .3 + .25 * (1 - b);
		const boxes = (s.avoidBoxes || []).map((bx) => bx.clone().expandByScalar(blendMargin));
		(s.avoidModels || []).forEach((m) => {
			const mb = cineAvoidBoxFor(m, modelMargin);
			if (mb && cineBoxBlocksView(cinePos, cineLook, mb)) boxes.push(mb);
		});
		if (boxes.length) cinePushCameraOutOfBoxes(cinePos, boxes);
	}
	// 注視点への近づきすぎを防ぐ(押し出しのあとに判定し、最後に距離を保証する)
	cineEnforceMinLookDistance(cinePos, cineLook, s.minLookDist || 0);
	// 2026/12/11 追加(おにぎりロード戦の実機動画対応): 地面より下へは出さない。
	// 押し戻し方向が下向きのとき距離保証で地面を割ることがあったため、最後に止める。
	if (cinePos.y < .25) cinePos.y = .25;
	// 着弾では味方の列より前という制約を最後に保証する(押し戻しで列を越えたら列の位置で止める。
	// 距離で稼げない分は画角の広さで補う設計のため、列の制約を優先する)
	if (typeof s.maxCamZ === "number" && cinePos.z > s.maxCamZ) cinePos.z = s.maxCamZ;
	// 2026/12/14 修正(朝までのバグ見つけ): 最小距離・maxCamZ の押し戻しで再び
	// モデルの箱(龍の体など)の中へ戻ることがあった。最後にもう一度押し出す
	// (maxCamZ は着弾の列制約なので、押し出し後に列を越えたら列で止める)。
	if (s.avoidBoxes && s.avoidBoxes.length || s.avoidModels && s.avoidModels.length) {
		const boxes2 = (s.avoidBoxes || []).map((bx) => bx.clone().expandByScalar(.02));
		(s.avoidModels || []).forEach((m) => {
			const mb = cineAvoidBoxFor(m, .3);
			if (mb && cineBoxBlocksView(cinePos, cineLook, mb)) boxes2.push(mb);
		});
		if (boxes2.length) cinePushCameraOutOfBoxes(cinePos, boxes2);
		if (cinePos.y < .25) cinePos.y = .25;
		if (typeof s.maxCamZ === "number" && cinePos.z > s.maxCamZ) cinePos.z = s.maxCamZ;
	}
	// 着弾の瞬間的なズームキック (ヒット時に一瞬画角をキュッと絞り、反動で余韻を残す)
	let fovKick = 0;
	if (s.kind === "impact" && elapsed < .5) {
		const p = elapsed / .5;
		const power = s.power || 1;
		fovKick = -Math.sin(p * Math.PI) * (1.8 * Math.min(1.5, power));
	}
	const cam = window.battleCamera;
	if (cam) {
		const fovTarget = s.fromFov + (s.toFov - s.fromFov) * e + fovKick;
		const fov = b < 1 && typeof s.blendFov === "number" ? s.blendFov + (fovTarget - s.blendFov) * b : fovTarget;
		if (Math.abs(cam.fov - fov) > .01) {
			cam.fov = fov;
			cam.updateProjectionMatrix();
		}
		// 2026/12/15 修正(残り点検): cine は絶対値で FOV を上書きするため、
		// 前フレームのパンチ分はもう含まれていない。updateCameraShake が
		// もう一度引くと二重に狭くなるので、ここで適用済みを消す。
		camFovPunchApplied = 0;
	}
	cineTiltNow = s.tilt * b;
}
/**
* カメラを切り替える。kind:
*  'face'   … 技を出す人の顔のアップ(正面から)。opts.caster=モデル, opts.facing=-1(味方・既定)/+1(敵)
*  'bossSolo' … 斜め前下からボス単体(対象外は非表示)。opts.caster=モデル
*  'row' の opts.soloTargets=true … 味方だけ映す(ボス・他敵は非表示)
*  'side'   … 技を出す人と相手を横から映す。opts.caster, opts.target
*  'impact' … 着弾。opts.targets=相手のモデル(複数なら列全体を映す)。会心などで opts.power を上げると強く
*  'row'    … 味方の列を斜め上から映す(敵の全体攻撃・回復・補助用)。opts.targets=味方のモデル。opts.soft=true で回復・補助用(衝撃なし)
* opts.name=キャラ名(見せ方を決める), opts.motion=技の種類, opts.element=属性, opts.dur=ショットの長さ(ms)
*/
/**
* 設定「技のカメラ演出」(なし / かんたん / ふつう)で、このカットを出すか決める。
*   なし    … 出さない(従来のカメラのまま)
*   かんたん … 着弾のアップと味方の列だけ(顔のアップ・横から追うカットと、通常こうげきの短いアップは出さない)
*   ふつう  … すべて
* opts.basic = 通常こうげき(毎ターン出る)の短いカット。「ふつう」のときだけ出す
*/
function cineLevelAllows(kind, opts) {
	const level = typeof window.getCinemaLevel === "function" ? window.getCinemaLevel() : "normal";
	if (level === "off") return false;
	if (level === "weak") return !opts.basic && (kind === "impact" || kind === "row");
	return true;
}
function cineCut(kind, opts = {}) {
	const cam = window.battleCamera;
	if (!cam || typeof THREE === "undefined") return;
	if (!cineLevelAllows(kind, opts)) {
		cineRestoreHiddenModels();
		return;
	}
	// 前カットで隠したモデルは、構図の箱を測る前に戻す(非表示のまま測ると箱が空になり、
	// row/bossSolo が早期returnして隠れたままになる実画面バグの修正)。隠し直しは後段で同フレーム内に行う。
	cineRestoreHiddenModels();
	const now = battleNow();
	const profile = cineProfileFor(String(opts.name || ""), String(opts.motion || ""));
	const facing = opts.facing === 1 ? 1 : -1;
	let fromPos, toPos, fromLook, toLook;
	let fromFov = cam.fov, toFov = cam.fov, dur = opts.dur || 600, lines = false, impact = false;
	let minLookDist = 0;
	let impactMaxZ;
	// 収まり確認の対象(2026/12/15 第3周)。顔アップは寄りが演出そのものなので対象外
	let fitModels = [];
	let fitLimit = .96;
	let fitMaxFov = 72;
	let impactHomeZ = Infinity;
	let bossFrontZ;
	if (kind === "face" && opts.caster) {
		if (facing === -1) cineFaceForward(opts.caster);
		opts.caster.updateMatrixWorld(true);
		const box = cineBounds([opts.caster]);
		if (box.isEmpty()) {
			cineRestoreHiddenModels();
			return;
		}
		const h = Math.max(.5, box.max.y - box.min.y);
		const cx = (box.min.x + box.max.x) / 2, cz = opts.caster.position.z;
		let headY = box.min.y + h * .74;
		let dist = Math.max(1, h * 1.35) * profile.faceDist;
		// 頭の部品を持つモデル(主人公の3Dモデルなど)は、頭の位置と大きさを基準にする(頭が全身の上の方に小さくあるため)
		const headNode = opts.caster.userData && opts.caster.userData.cineUseHeadNode ? opts.caster.userData.head : null;
		if (headNode && headNode.isObject3D) {
			const hb = cineBounds([headNode]);
			if (!hb.isEmpty()) {
				headY = (hb.min.y + hb.max.y) / 2;
				dist = Math.max(.8, (hb.max.y - hb.min.y) * 5) * profile.faceDist;
			}
		}
		// 2026/12/11 修正(おにぎりロード戦の実機動画対応): 顔アップの距離は高さだけで
		// 決めていたため、常時武器で奥行きの大きい巨大ボスでは終点(toPos)が武器の
		// 箱の中に入り、押し出しで武器先端の0.3手前に張り付いて画面が埋まった。
		// カメラ側の箱の面までの距離(frontOffset)を測り、終点がその面より
		// clearance だけ手前で止まる距離まで下限を上げる(溜めの拡大1.2倍で
		// 面が迫る分も clearance に含める)。寄る流れと構図の向きは変えない。
		const frontOffset = facing === 1 ? box.max.z - cz : cz - box.min.z;
		if (frontOffset > 0) {
			const clearance = Math.max(.6, frontOffset * .25);
			dist = Math.max(dist, (frontOffset + clearance) / .78);
		}
		// 2026/12/14 修正(実機指摘対応): 大きな味方の顔アップでカメラが敵の列の
		// 中まで入り、敵に隠れることがあった。敵の列の手前で止まる距離に抑える。
		if (facing === -1) dist = Math.min(dist, Math.max(.9, cz + 2.55));
		const y = headY + profile.faceHeight * h;
		const x = cx + profile.faceSide * h * (facing === -1 ? 1 : -1);
		fromPos = new THREE.Vector3(x, y, cz + facing * dist);
		toPos = new THREE.Vector3(x * .78 + cx * .22, y, cz + facing * dist * .78);
		fromLook = new THREE.Vector3(cx, headY - .02 * h, cz);
		toLook = fromLook.clone();
		minLookDist = cineMinLookDistance("face", h, h, dist);
		fromFov = profile.fovFace + 6;
		toFov = profile.fovFace - 1;
		dur = opts.dur || 620;
	} else if (kind === "bossSolo" && opts.caster) {
		// 2026/12/28 追加: 斜め前下(あおり)からボス単体。水平角約35度で寄りながら回り込む。
		// 対象外モデルは後段で非表示にする。数値・タイミングは変えない。
		opts.caster.updateMatrixWorld(true);
		const box = cineBounds([opts.caster]);
		if (box.isEmpty()) {
			cineRestoreHiddenModels();
			return;
		}
		const h = Math.max(.5, box.max.y - box.min.y);
		const w = Math.max(.5, box.max.x - box.min.x);
		const cx = (box.min.x + box.max.x) / 2, cz = opts.caster.position.z;
		const lookY = box.min.y + h * .55;
		const frontOffset = Math.max(0, box.max.z - cz);
		let dist = Math.max(2.2, h * 2.1, w * 1.7) * profile.faceDist;
		dist = Math.max(dist, frontOffset + Math.max(1.4, h * 1.1));
		bossFrontZ = cz + frontOffset + .7;
		const sideSign = profile.sideDir || 1;
		const reduced = typeof window.getScreenShakeScale === "function" && window.getScreenShakeScale() <= 0;
		const a0 = (reduced ? 35 : 27) * Math.PI / 180;
		const a1 = 38 * Math.PI / 180;
		const camY = Math.max(.3, lookY - h * .22);
		fromPos = new THREE.Vector3(cx + Math.sin(a0) * dist * sideSign, camY, cz + Math.cos(a0) * dist);
		toPos = new THREE.Vector3(cx + Math.sin(a1) * dist * .86 * sideSign, camY + h * .04, cz + Math.cos(a1) * dist * .86);
		fromLook = new THREE.Vector3(cx, lookY, cz);
		toLook = new THREE.Vector3(cx, lookY + h * .03, cz);
		minLookDist = cineMinLookDistance("face", h, w, dist * .86);
		fromFov = profile.fovFace + 8;
		toFov = profile.fovFace + 2;
		fitModels = [opts.caster];
		dur = opts.dur || 900;
		lines = true;
	} else if (kind === "side" && opts.caster) {
		const c = opts.caster.position, t = opts.target && opts.target.position ? opts.target.position : {
			x: c.x,
			z: c.z - 2.5
		};
		const mx = (c.x + t.x) / 2, mz = (c.z + t.z) / 2;
		const reach = Math.abs(c.z - t.z);
		const casterBounds = cineBounds([opts.caster]);
		const casterSize = casterBounds.isEmpty() ? new THREE.Vector3(1.6, 1.6, 1.6) : casterBounds.getSize(new THREE.Vector3());
		const off = calculateCinematicSideCameraDistance(mx, mz, c.x, c.z, profile.sideDist, reach, casterSize.x, casterSize.y, casterSize.z);
		// 2026/12/14 修正(リリース前点検): 回り込み角に sideDir を掛けていたため
		// 右側は手前(+z)、左側だけ敵の背後(-z)へ回る非対称になっていた
		// (spin では z 下限に張り付き中景前面の帯そのものになる)。
		// 左右とも手前向きに回り込むよう符号を統一する。
		const a0 = 0, a1 = profile.orbit;
		// 2026/12/14 修正(実機指摘対応): 回り込みでカメラが中景(岩など)の帯へ
		// 入らないよう、奥行きに下限を設ける。回る向きと寄る流れは変えない。
		const at = (a, y) => new THREE.Vector3(mx + Math.cos(a) * off * profile.sideDir, y, Math.max(-3.9, mz + Math.sin(a) * off));
		// 2026/12/15 修正(夜間バグ探し第2周): 巨大ボスへの横カットで注視点が
		// 低いまま(0.75)だと頭頂が切れた。対象の頭頂に合わせて注視・カメラを上げる
		// (通常対象では従来値のまま)。
		const sideTargetTop = (() => {
			const tb = opts.target ? cineBounds([opts.target]) : null;
			const targetTop = tb && !tb.isEmpty() ? tb.max.y : 0;
			const casterTop = casterBounds.isEmpty() ? 0 : casterBounds.max.y;
			return Math.max(targetTop, casterTop);
		})();
		const sideLookY = Math.max(.75, Math.min(2.3, sideTargetTop * .45));
		fromPos = at(a0, 1.4 + (sideLookY - .75));
		toPos = at(a1, 1.55 + (sideLookY - .75));
		minLookDist = cineMinLookDistance("side", casterSize.y, casterSize.x, off);
		fromLook = new THREE.Vector3(mx, sideLookY, mz);
		toLook = new THREE.Vector3(mx, sideLookY + .05, mz - reach * .1);
		// 2026/12/14 修正(朝までのバグ見つけ): 横カットの画角が固定で、大きな対象や
		// 端同士の組み合わせで溢れていた。対象の寸法と画面比から画角を決める。
		const sideTargetBounds = opts.target ? cineBounds([opts.target]) : null;
		const sideTargetH = sideTargetBounds && !sideTargetBounds.isEmpty() ? sideTargetBounds.max.y - sideTargetBounds.min.y : casterSize.y;
		const sideSpan = Math.max(casterSize.y, sideTargetH, reach * .9);
		const sideAspect = cam.aspect > 0 ? cam.aspect : 16 / 9;
		const sideDistEff = Math.max(1.2, off);
		const sideVFov = 2 * Math.atan(sideSpan * .72 / sideDistEff) * 180 / Math.PI;
		const sideHFov = 2 * Math.atan((reach / 2 + .8) / sideDistEff / sideAspect) * 180 / Math.PI;
		fromFov = Math.min(84, Math.max(48, sideVFov, sideHFov));
		toFov = Math.max(40, fromFov - 6);
		fitModels = [opts.caster, opts.target].filter(Boolean);
		dur = opts.dur || 520;
		lines = true;
	} else if (kind === "impact" && opts.targets && opts.targets.length) {
		const box = cineBounds(opts.targets);
		if (box.isEmpty()) {
			cineRestoreHiddenModels();
			return;
		}
		const h = Math.max(.6, box.max.y - box.min.y), w = Math.max(.6, box.max.x - box.min.x);
		const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
		const cy = box.min.y + h * .55;
		let dist = Math.max(2.3, h * 1.8, w * 1.6);
		// 2026/12/14 修正(実機指摘対応): おこげ龍のような巨大な対象(高さ3以上/幅4以上)は、
		// 「味方の列より前」という制約で距離が0.9まで潰れ、カメラが龍の体の中・岩の前に
		// 張り付いて何が起きているか見えなかった。巨大な対象だけは制約を外し、
		// 味方の列の後ろ上から全体が入る距離まで引く(味方は画面下の前景になる)。
		// 2026/12/14 修正(最後の全点検): 対象全体の箱で判定すると、敵3〜4体の
		// 全体技でも巨大扱いになりカメラが味方の列の後ろまで下がって味方の頭が
		// 画面中央に並んでいた。巨大かどうかは1体ごとの大きさで判定する
		const hugeTarget = opts.targets.some((t) => {
			if (!t) return false;
			const tb = cineBounds([t]);
			return !tb.isEmpty() && (tb.max.y - tb.min.y >= 2.6 || tb.max.x - tb.min.x >= 3.4);
		});
		if (hugeTarget) dist = Math.min(dist, Math.max(5.5, w * 1.15));
		// 味方の列より前(敵側)にカメラを置く。列の中に入ると、手前の味方の体が敵を隠してしまう。
		// 技を出した本人が踏み込んでいても列の位置は変わらないので、本人の「元の位置(baseZ)」を基準にする
		let limitZ;
		if (opts.caster && !hugeTarget) {
			const homeZ = opts.caster.userData && typeof opts.caster.userData.baseZ === "number" ? opts.caster.userData.baseZ : opts.caster.position.z;
			impactHomeZ = homeZ;
			limitZ = homeZ - .55;
			dist = Math.max(.9, Math.min(dist, limitZ - box.max.z));
		}
		minLookDist = cineMinLookDistance("impact", h, w, dist);
		const lowY = hugeTarget ? cy + h * .18 : cy - (profile.impactLow ? .28 : -.2) * h;
		fromPos = new THREE.Vector3(cx + profile.impactSide * w, lowY, box.max.z + dist);
		toPos = new THREE.Vector3(cx + profile.impactSide * w * .45, lowY + (profile.impactLow ? .06 : -.06) * h, box.max.z + dist * .82);
		fromLook = new THREE.Vector3(cx, cy, cz);
		toLook = fromLook.clone();
		// 2026/12/10 修正(近接ガード): 味方の列より前という制約があるときは、
		// 列を越えない範囲で注視点までの距離の下限を決める。列を越えて押し戻すと
		// 手前の味方の体で敵が隠れてしまうため。距離で稼げない分は画角を広げて、
		// 敵の体で画面が埋まらないようにする(寄る→命中→引くの流れは変えない)。
		// 始点・終点の両方で頭打ちを計算し、小さい方を採る(途中の姿勢でも列を越えないため)。
		let effDist = toPos.distanceTo(fromLook);
		if (limitZ !== undefined) {
			impactMaxZ = limitZ;
			const capFor = (p) => {
				const dz = p.z - fromLook.z;
				if (dz <= .01) return Infinity;
				return p.distanceTo(fromLook) * Math.max(0, (limitZ - fromLook.z) / dz);
			};
			const cap = Math.min(capFor(fromPos), capFor(toPos)) * .97;
			if (cap > 0 && isFinite(cap)) minLookDist = Math.min(minLookDist, cap);
		}
		// 2026/12/14 修正(朝までのバグ見つけ): 画角が高さだけで決まり、全体技で
		// 端の敵が画面外になっていた。幅と画面比からも計算して大きい方を採る。
		// 終点は近づく分を織り込み、effDist は終点の実距離で評価する
		// (minLookDist を実距離とみなすと画角が狭めに出て頭と足が切れていた)。
		const impactAspect = cam.aspect > 0 ? cam.aspect : 16 / 9;
		// 2026/12/15 修正(残り点検): 横ずらし(impactSide)と、手前の敵が中心より
		// カメラに近い分を織り込んでいなかったため、全体技で端の敵が画面外だった。
		const impactDepth = Math.max(0, box.max.z - cz);
		const fovFor = (d, sideOffset) => {
			const dd = Math.max(.4, d - impactDepth * .7);
			const vFov = 2 * Math.atan(h * .84 / dd) * 180 / Math.PI;
			const hFov = 2 * Math.atan((w / 2 + .35 + Math.abs(sideOffset)) / dd / impactAspect) * 180 / Math.PI;
			return Math.min(92, Math.max(36, vFov, hFov));
		};
		fromFov = fovFor(fromPos.distanceTo(fromLook), profile.impactSide * w);
		toFov = Math.max(34, fovFor(toPos.distanceTo(fromLook), profile.impactSide * w * .45) - 2);
		fitModels = [...opts.targets || []];
		fitLimit = .92;
		fitMaxFov = 92;
		dur = opts.dur || 700;
		lines = !opts.basic;
		impact = true;
	} else if (kind === "row" && opts.targets && opts.targets.length) {
		const box = cineBounds(opts.targets);
		if (box.isEmpty()) {
			cineRestoreHiddenModels();
			return;
		}
		const w = Math.max(.8, box.max.x - box.min.x), h = Math.max(.6, box.max.y - box.min.y);
		const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
		opts.targets.forEach((m) => cineFaceForward(m));
		opts.targets.forEach((m) => m && m.updateMatrixWorld(true));
		// 2026/12/09 修正: 列全体が画面に収まる距離にする(以前は近すぎて端の味方と盾で画面が埋まった)
		const dist = 2.4 + w * .78;
		// 2026/12/14 修正(実機指摘対応): 正面から dist だけ引くと、4人列ではカメラが
		// 敵の列より奥(中景の岩の帯)へ入り、味方が敵の背中に隠れて岩が映っていた
		// (桜餅が3番目の編成で補助技を使うと敵に隠れる、という指摘)。斜め上から
		// 見下ろす位置にし、奥行きは中景の手前で止める。列全体が収まるよう、
		// 距離で稼げない分は画角を広げる(寄る流れと長さは変えない)。
		const rowSide = profile.sideDir || 1;
		const zDist = Math.min(3.35, dist * .62);
		const xOff = rowSide * Math.min(2.4, Math.max(.9, dist * .42));
		minLookDist = cineMinLookDistance("row", h, w, Math.hypot(xOff, zDist));
		const y = box.min.y + h * .66 + 1.15;
		// 2026/12/14 修正(リリース前点検): 奥行きに絶対値の下限が無く、協力16体の
		// 奥列(z=-1.0)ではカメラが中景プロップの帯(z≈-4.5)へ入っていた。
		// z は中景の手前(-3.85)で止め、距離で稼げない分は画角で補う。
		const fromZ = Math.max(-3.85, box.min.z - zDist);
		const toZ = Math.max(-3.85, box.min.z - zDist * .94);
		fromPos = new THREE.Vector3(cx + xOff, y + .08, fromZ);
		toPos = new THREE.Vector3(cx + xOff * .92, y + .01, toZ);
		fromLook = new THREE.Vector3(cx, box.min.y + h * .55, cz);
		toLook = fromLook.clone();
		const aspect = cam.aspect > 0 ? cam.aspect : 16 / 9;
		const effZDist = Math.max(1.2, Math.min(zDist, cz - fromZ));
		const fitFov = Math.min(76, Math.max(36, 2 * Math.atan((w / 2 + .35) / effZDist * 1.12 / aspect) * 180 / Math.PI));
		fromFov = fitFov + 4;
		toFov = fitFov;
		fitModels = [...opts.targets || []];
		fitMaxFov = 76;
		dur = opts.dur || 900;
		lines = !opts.soft && !opts.basic;
		impact = !opts.soft;
	} else {
		cineRestoreHiddenModels();
		return;
	}
	// 敵の背中などでカメラが隠れるときは、見える位置へ置き直す
	const excludes = kind === "face" || kind === "bossSolo" ? [opts.caster] : kind === "side" ? [opts.caster, opts.target] : kind === "impact" ? [...opts.targets || [], opts.caster] : [...opts.targets || []];
	// 体の上下2点で見る(中心だけ見えていて体が半分隠れる画を避ける)
	const bodyLooks = (m, weight) => [.35, 1].map((y) => ({
		pos: new THREE.Vector3(m.position.x, y, m.position.z),
		weight
	}));
	const extraLooks = kind === "row" ? (opts.targets || []).filter(Boolean).flatMap((m) => bodyLooks(m, .8)) : kind === "side" && opts.caster ? [...bodyLooks(opts.caster, 1), ...opts.target ? bodyLooks(opts.target, .8) : []] : (kind === "face" || kind === "bossSolo") && opts.caster ? bodyLooks(opts.caster, 1) : [];
	if (kind === "bossSolo") cineHideNonTargets([opts.caster]);
	else if (kind === "row" && opts.soloTargets) cineHideNonTargets(opts.targets || []);
	else cineRestoreHiddenModels();
	const avoided = cineAvoidOcclusion(fromPos, toPos, fromLook, excludes.filter(Boolean), extraLooks);
	fromPos = avoided.from;
	toPos = avoided.to;
	// 2026/12/29 kani指摘: 遮蔽回避の回り込み(最大約72度)でカメラがボスの
	// 背後へ回って主体が隠れることがあった。bossSoloは前面より手前を下限にする。
	if (bossFrontZ !== undefined) {
		if (fromPos.z < bossFrontZ) fromPos.z = bossFrontZ;
		if (toPos.z < bossFrontZ) toPos.z = bossFrontZ;
	}
	// 2026/12/14 修正(最後の全点検): 協力16体の列カットで遮蔽回避の置き直しが
	// 構図を壊し端の味方の足元が画面下へ切れていた。置き直したときは画角を
	// 広げて列全体が収まる余地を作る(通常4人では置き直し自体が稀で影響小)
	if (kind === "row" && avoided.moved && (opts.targets || []).length > 4) {
		fromFov = Math.min(84, fromFov + 8);
		toFov = Math.min(80, toFov + 8);
	}
	// 遮蔽回避の置き直しでも味方の列より後ろへ出ないようにする(着弾のみ)
	if (impactMaxZ !== undefined) {
		if (fromPos.z > impactMaxZ) fromPos.z = impactMaxZ;
		if (toPos.z > impactMaxZ) toPos.z = impactMaxZ;
	}
	// 2026/12/15 修正(夜間バグ探し第3周): 遮蔽回避で置き直したあとの位置で、
	// 映したい全員の箱が画面に収まるか投影で確かめ、切れる場合だけ直す
	// (列カットは遮蔽回避後に足元が切れていたため、回避のあとに見る)。
	const shotTilt = kind === "face" || kind === "bossSolo" ? profile.tilt : kind === "side" ? -profile.tilt * 1.4 : 0;
	if (fitModels.length) {
		const fitted = cineEnsureFraming(kind, {
			fromPos,
			toPos,
			fromLook,
			toLook,
			fromFov,
			toFov
		}, shotTilt, cineFitPoints(fitModels), cam.aspect > 0 ? cam.aspect : 16 / 9, fitLimit, fitMaxFov, kind === "impact", impactMaxZ !== undefined, impactHomeZ);
		fromPos = fitted.framing.fromPos;
		toPos = fitted.framing.toPos;
		fromFov = fitted.framing.fromFov;
		toFov = fitted.framing.toFov;
		if (fitted.relaxed) impactMaxZ = undefined;
		// 収まる位置まで引いた/寄せたあとに、最小距離の押し戻しで構図を
		// 動かさないよう、始点・終点の実距離で頭打ちにする
		minLookDist = Math.min(minLookDist, fromPos.distanceTo(fromLook), toPos.distanceTo(toLook));
	}
	if (!cine.active) cine.baseFov = cineFovBack ? cineFovBack.to : cam.fov;
	cineFovBack = null;
	cine.active = true;
	cine.expireAt = now + 9e3;
	cine.shot = {
		t0: now,
		dur,
		fromPos,
		toPos,
		fromLook,
		toLook,
		fromFov,
		toFov,
		tilt: shotTilt,
		kind,
		power: Number(opts.power ?? 1),
		blendMs: CINE_BLEND_MS[kind] ?? 0,
		blendPos: battleCameraCurrentPos.clone(),
		blendLook: battleCameraCurrentLook.clone(),
		blendFov: cam.fov,
		// 顔アップだけ、本人の動きにカメラを追従させる(敵のとくぎの突進で本人が画角から外れないように)
		followModel: kind === "face" || kind === "bossSolo" ? opts.caster || null : null,
		followBase: (kind === "face" || kind === "bossSolo") && opts.caster && opts.caster.position && typeof opts.caster.position.clone === "function" ? opts.caster.position.clone() : null,
		// 2026/12/09 追加(実機動画の指摘対応): 移行中にモデルの中を通らないよう、
		// 動かないモデルの箱は開始時に控え、動く本人・相手は毎フレーム測り直す。
		avoidBoxes: cineCollectAvoidBoxes(excludes.filter(Boolean)),
		avoidModels: excludes.filter(Boolean),
		minLookDist,
		maxCamZ: impactMaxZ
	};
	cineComputePose(now);
	// 着弾(blendMs=0)は一瞬で切り替える。着弾の数値ポップアップはこの位置を基準に出るため、すぐ反映する。
	// 顔・横・列は、いまのカメラ位置から始めてなめらかに移る
	battleCameraCurrentPos.copy(cinePos);
	battleCameraCurrentLook.copy(cineLook);
	cam.position.copy(cinePos);
	cam.up.set(Math.sin(cineTiltNow), Math.cos(cineTiltNow), 0);
	cam.lookAt(cineLook);
	cam.updateMatrixWorld(true);
	// 画面の演出(黒帯・集中線・衝撃フレーム)。「画面のフラッシュ」設定が0なら集中線/衝撃フレームは出さない
	const flash = typeof window.getFlashScale === "function" ? window.getFlashScale() : 1;
	const fx = cineEnsureFx();
	if (fx) {
		const color = CINE_ELEMENT_COLOR[String(opts.element || "")] || "var(--white)";
		fx.style.setProperty("--cine-color", color);
		fx.classList.toggle("on", !opts.basic);
		fx.classList.toggle("lines", lines && flash > 0);
	}
	if (impact) {
		const power = Math.max(.3, Math.min(1.6, Number(opts.power ?? 1)));
		if (typeof triggerHitStop === "function") triggerHitStop(70 + 60 * power);
		triggerCameraShake(.12 * power);
		if (flash > 0 && !opts.basic) {
			const canvasEl = document.getElementById("battle-canvas");
			if (canvasEl) {
				canvasEl.classList.add("cine-impact");
				// loop32: 同じ着弾のcrit-punch(loop31で倍速追随)に対し、色反転だけ
				// 実時間85ms固定で2倍速では相対的に倍長く残っていた
				const cineImpactScale = typeof window.battleTimeScale === "number" && window.battleTimeScale > 0 ? window.battleTimeScale : 1;
				// loop35: 色反転の削除だけ実時間で、縦持ちゲート裏で外れていた
				// (crit-punchはCSS停止で残るのに反転だけ消える)。保留+世代で
				// 次の着弾の反転を古い削除が消さないようにする。
				const cineSeq = String(Number(canvasEl.dataset.cineImpactSeq || 0) + 1);
				canvasEl.dataset.cineImpactSeq = cineSeq;
				const cineHeld = window.portraitHeldTimeout;
				const removeCineImpact = () => {
					if (canvasEl.dataset.cineImpactSeq === cineSeq) canvasEl.classList.remove("cine-impact");
				};
				if (typeof cineHeld === "function") cineHeld(removeCineImpact, 85 / cineImpactScale);
				else setTimeout(removeCineImpact, 85 / cineImpactScale);
				// loop32: カットイン着弾のcrit-punchも会心側のinline duration任せで、
				// 速度変更後は古い長さのままだった。ここでも倍速に合わせる
				canvasEl.style.animationDuration = `${320 / cineImpactScale}ms`;
				canvasEl.classList.remove("crit-punch");
				void canvasEl.offsetWidth;
				canvasEl.classList.add("crit-punch");
			}
		}
	}
}
/**
* カット割りを終える。カメラはそのまま、通常の戦闘カメラへなめらかに戻る。
* 画角・傾きもゆっくり元に戻す(immediate=true のときだけ一瞬で戻す。戦闘の終了・リセット用)。
*/
function cineEnd(immediate = false) {
	cineRestoreHiddenModels();
	const wasActive = cine.active;
	cine.active = false;
	cine.shot = null;
	const cam = window.battleCamera;
	if (cam && wasActive) {
		const needFov = cine.baseFov > 0 && Math.abs(cam.fov - cine.baseFov) > .01;
		if (immediate) {
			if (needFov) {
				cam.fov = cine.baseFov;
				cam.updateProjectionMatrix();
			}
			camFovPunchApplied = 0;
			cineFovBack = null;
			cineTiltNow = 0;
			cineReturnUntil = 0;
			cam.up.set(0, 1, 0);
		} else {
			const now = battleNow();
			cineFovBack = needFov ? {
				from: cam.fov,
				to: cine.baseFov,
				t0: now,
				dur: CINE_RELEASE_FOV_MS
			} : null;
			cineReturnUntil = now + CINE_RETURN_SLOW_MS;
		}
	} else if (immediate) {
		// 余韻の途中でも画角と傾きを必ず戻す(次の戦闘へ持ち越さない)
		if (cam) {
			const targetFov = cineFovBack ? cineFovBack.to : cine.baseFov > 0 ? cine.baseFov : 0;
			if (targetFov > 0 && Math.abs(cam.fov - targetFov) > .01) {
				cam.fov = targetFov;
				cam.updateProjectionMatrix();
			}
			cam.up.set(0, 1, 0);
		}
		camFovPunchApplied = 0;
		cineFovBack = null;
		cineTiltNow = 0;
		cineReturnUntil = 0;
	}
	const fx = document.getElementById("cine-fx");
	if (fx) {
		fx.classList.remove("on");
		fx.classList.remove("lines");
	}
	document.getElementById("battle-canvas")?.classList.remove("cine-impact");
}
window.cineEnd = cineEnd;
window.cineIsActive = () => cine.active;
window.cineProfileFor = cineProfileFor;
let camShakeUntil = 0;
let camShakeMag = 0;
const CAM_SHAKE_DURATION = 220;
let camFovPunchUntil = 0;
let camFovPunchMag = 0;
const CAM_FOV_PUNCH_DURATION = 190;
/** 着弾の瞬間に画角(FOV)を一瞬だけ広げて元に戻す「FOVパンチ」演出 */
function triggerCameraFovPunch(power = 1) {
	const shakeScale = typeof window.getScreenShakeScale === "function" ? window.getScreenShakeScale() : 1;
	if (shakeScale <= 0) return;
	camFovPunchMag = Math.max(1.5, Math.min(7.5, 4.2 * power)) * shakeScale;
	camFovPunchUntil = battleNow() + CAM_FOV_PUNCH_DURATION;
}
window.triggerCameraFovPunch = triggerCameraFovPunch;
function triggerCameraShake(mag = .1) {
	// 2026/10/16 追加: 設定の「画面のゆれ」(なし=0 / よわい=0.5 / ふつう=1)を掛ける。画面酔いしやすい人向け
	const shakeScale = typeof window.getScreenShakeScale === "function" ? window.getScreenShakeScale() : 1;
	camShakeMag = mag * shakeScale;
	camShakeUntil = battleNow() + CAM_SHAKE_DURATION;
}
function updateCameraShake() {
	let targetPos, targetLook;
	// 栄養つき総攻撃の専用カメラ。battle-coop.ts が登録する battleCinematic を
	// ここで毎フレーム実際のカメラ座標へ反映する(以前は登録だけされていて死んでいた)。
	const coopCinematic = window.battleCinematic;
	// 2026/12/14 修正(朝までのバグ見つけ): 総攻撃カメラに失効が無く、例外時に
	// その戦闘中ずっと固定されることがあった。開始+12秒で自動終了する。
	if (coopCinematic && coopCinematic.active && typeof coopCinematic.start === "number" && battleNow() - coopCinematic.start > 12e3) {
		coopCinematic.active = false;
		window.battleCinematic = null;
	}
	// 2026/10/20 追加: compute(経過ms)を持つ演出(魔法のフォークなど)は、それで直接カメラ位置を決める
	if (coopCinematic && coopCinematic.active && typeof coopCinematic.compute === "function") {
		const pose = coopCinematic.compute(battleNow() - coopCinematic.start);
		coopCinematic.pos.set(pose.px, pose.py, pose.pz);
		coopCinematic.look.set(pose.lx, pose.ly, pose.lz);
		targetPos = coopCinematic.pos;
		targetLook = coopCinematic.look;
	} else if (coopCinematic && coopCinematic.active && typeof window.computeCoopCamera === "function") {
		const pose = window.computeCoopCamera(coopCinematic.ctx, battleNow() - coopCinematic.start);
		coopCinematic.pos.set(pose.px, pose.py, pose.pz);
		coopCinematic.look.set(pose.lx, pose.ly, pose.lz);
		targetPos = coopCinematic.pos;
		targetLook = coopCinematic.look;
	} else if (cine.active && cine.shot) {
		// 技のカット割り(cineCut)中: ショットの姿勢をそのままカメラにする(補間しない)
		if (battleNow() > cine.expireAt) cineEnd();
		cineComputePose(battleNow());
		targetPos = cinePos;
		targetLook = cineLook;
	} else if (battleCameraMode === "cinematic") {
		targetPos = battleCameraCinematicPos;
		targetLook = battleCameraCinematicLook;
	} else if (battleCameraMode === "command") {
		updateCommandShoulderCameraTarget();
		// コマンド選択中に画面が完全に静止しないよう、ごくわずかなシネマティック呼吸揺らぎを加える
		const driftT = battleNow() * .0014;
		BATTLE_CAM_COMMAND_POS.x += Math.sin(driftT) * .035;
		BATTLE_CAM_COMMAND_POS.y += Math.cos(driftT * 1.35) * .022;
		targetPos = BATTLE_CAM_COMMAND_POS;
		targetLook = BATTLE_CAM_COMMAND_LOOK;
	} else if (battleCameraMode === "action") {
		if (battleActionVariant === "skillFocus") {
			updateSkillFocusCameraTarget();
			targetPos = BATTLE_CAM_SKILLFOCUS_POS;
			targetLook = BATTLE_CAM_SKILLFOCUS_LOOK;
		} else if (battleActionVariant === "wide") {
			targetPos = BATTLE_CAM_ACTION_POS_WIDE;
			targetLook = BATTLE_CAM_ACTION_LOOK_WIDE;
		} else if (battleActionVariant === "close") {
			targetPos = BATTLE_CAM_ACTION_POS_CLOSE;
			targetLook = BATTLE_CAM_ACTION_LOOK_CLOSE;
		} else if (battleActionVariant === "medium") {
			targetPos = BATTLE_CAM_ACTION_POS_MED;
			targetLook = BATTLE_CAM_ACTION_LOOK_MED;
		} else if (battleActionVariant === "backWide") {
			targetPos = BATTLE_CAM_ACTION_POS_BACKWIDE;
			targetLook = BATTLE_CAM_ACTION_LOOK_BACKWIDE;
		} else {
			targetPos = BATTLE_CAM_ACTION_POS;
			targetLook = BATTLE_CAM_ACTION_LOOK;
		}
	} else if (battleCameraMode === "room") {
		targetPos = BATTLE_CAM_ROOM_POS;
		targetLook = BATTLE_CAM_ROOM_LOOK;
	} else {
		targetPos = BATTLE_CAM_IDLE_POS;
		targetLook = BATTLE_CAM_IDLE_LOOK;
	}
	// 2026/12/03 追加: 巨大ボス戦では、待機・行動(技フォーカス以外)のカメラを少し引いて
	// ボスの頭が画面に収まるようにする。他の戦闘では excess=0 で何も起きない。
	const giantExcess = giantBossCameraExcess();
	// 2026/12/14 修正(朝までのバグ見つけ): cine/総攻撃カメラにも巨大引きが二重に
	// 掛かり構図が崩れていた。通常カメラのときだけ適用する。
	if (giantExcess > 0 && !cine.active && !(coopCinematic && coopCinematic.active) && (battleCameraMode === "idle" || battleCameraMode === "action" && battleActionVariant !== "skillFocus")) {
		BATTLE_CAM_GIANT_POS.copy(targetPos);
		BATTLE_CAM_GIANT_POS.y += giantExcess * .32;
		BATTLE_CAM_GIANT_POS.z += giantExcess * 2.1;
		BATTLE_CAM_GIANT_LOOK.copy(targetLook);
		BATTLE_CAM_GIANT_LOOK.y += giantExcess * .56;
		targetPos = BATTLE_CAM_GIANT_POS;
		targetLook = BATTLE_CAM_GIANT_LOOK;
	}
	// 2026/12/14 修正(朝までのバグ見つけ): 目標・現在位置にNaNが入ったら初期値へ戻す
	const finiteVec = (v) => v && isFinite(v.x) && isFinite(v.y) && isFinite(v.z);
	if (!finiteVec(targetPos) || !finiteVec(targetLook)) {
		targetPos = BATTLE_CAM_IDLE_POS;
		targetLook = BATTLE_CAM_IDLE_LOOK;
		if (cine.active) cineEnd(true);
	}
	if (!finiteVec(battleCameraCurrentPos)) battleCameraCurrentPos.copy(BATTLE_CAM_IDLE_POS);
	if (!finiteVec(battleCameraCurrentLook)) battleCameraCurrentLook.copy(BATTLE_CAM_IDLE_LOOK);
	const now = battleNow();
	const frameDeltaMs = lastCameraInterpolationAt === null ? 1e3 / 60 : Math.max(0, Math.min(100, now - lastCameraInterpolationAt));
	lastCameraInterpolationAt = now;
	// 傾き戻しは従来どおり実時間基準(速度設定で戻りが変わらないよう仮想時計とは分ける)
	const realNow = performance.now();
	const frameRealDeltaMs = lastCameraRealAt === null ? 1e3 / 60 : Math.max(0, Math.min(100, realNow - lastCameraRealAt));
	lastCameraRealAt = realNow;
	if (now < skillCameraBeatUntil) {
		const p = (skillCameraBeatUntil - now) / 260;
		const kick = Math.sin((1 - p) * Math.PI) * skillCameraBeatPower;
		if (cine.active && cine.shot) {
			BATTLE_CAM_SKILL_BEAT_POS.copy(targetPos);
			BATTLE_CAM_SKILL_BEAT_POS.z -= kick * .7;
			targetPos = BATTLE_CAM_SKILL_BEAT_POS;
		} else {
			BATTLE_CAM_SKILL_BEAT_POS.copy(targetPos);
			BATTLE_CAM_SKILL_BEAT_POS.z -= kick;
			BATTLE_CAM_SKILL_BEAT_LOOK.copy(targetLook);
			BATTLE_CAM_SKILL_BEAT_LOOK.z -= kick * .55;
			targetPos = BATTLE_CAM_SKILL_BEAT_POS;
			targetLook = BATTLE_CAM_SKILL_BEAT_LOOK;
		}
		if (p < .05) skillCameraBeatPower = 0;
	}
	if (cine.active && cine.shot) {
		battleCameraCurrentPos.copy(targetPos);
		battleCameraCurrentLook.copy(targetLook);
	} else {
		// 経過時間ベースで補間し、フレームレートが違っても同じ速度で追従させる。
		const timeConstant = battleCameraMode === "command" ? BATTLE_CAMERA_COMMAND_TIME_CONSTANT_MS : BATTLE_CAMERA_DEFAULT_TIME_CONSTANT_MS;
		const camLerp = cameraInterpolationAlpha(frameDeltaMs, timeConstant);
		battleCameraCurrentPos.lerp(targetPos, camLerp);
		battleCameraCurrentLook.lerp(targetLook, camLerp);
	}
	const cam = window.battleCamera;
	if (cam) {
		if (now < camShakeUntil) {
			const t = (camShakeUntil - now) / CAM_SHAKE_DURATION;
			const mag = camShakeMag * t;
			cam.position.set(battleCameraCurrentPos.x + (Math.random() - .5) * mag, battleCameraCurrentPos.y + (Math.random() - .5) * mag, battleCameraCurrentPos.z + (Math.random() - .5) * mag * .5);
		} else {
			cam.position.copy(battleCameraCurrentPos);
		}
		// 2026/12/09 修正: カットから通常カメラへ戻るあいだは少し高く弧を描く。
		// 味方の正面(列カット)から後方へ戻るとき、直線だと味方や盾の中を通って画面が暗くなるため
		if (!cine.active && now < cineReturnUntil) {
			const rp = 1 - (cineReturnUntil - now) / CINE_RETURN_SLOW_MS;
			if (rp > 0 && rp < 1) cam.position.y += Math.sin(rp * Math.PI) * 1.5;
		}
		if (cine.active) cam.up.set(Math.sin(cineTiltNow), Math.cos(cineTiltNow), 0);
		else cineUpdateRelease(now, frameRealDeltaMs);
		// FOVパンチ（ベース画角からの一時オフセットとして安全に加算・減衰する）
		if (camFovPunchApplied !== 0) {
			cam.fov -= camFovPunchApplied;
			camFovPunchApplied = 0;
			cam.updateProjectionMatrix();
		}
		if (now < camFovPunchUntil) {
			const fp = (camFovPunchUntil - now) / CAM_FOV_PUNCH_DURATION;
			const offset = camFovPunchMag * Math.pow(fp, 2);
			if (offset > .02) {
				cam.fov += offset;
				camFovPunchApplied = offset;
				cam.updateProjectionMatrix();
			}
		}
		cam.lookAt(battleCameraCurrentLook);
	}
}
/** 被弾フラッシュ (白=通常ヒット、金=こうかばつぐん) */
function triggerBattleFlash(color = "#ffffff", peak = .45) {
	const flashEl = document.getElementById("battle-flash");
	if (!flashEl) return;
	// 2026/10/16 追加: 設定の「画面のフラッシュ」(なし=0 / よわい=0.5 / ふつう=1)
	peak *= typeof window.getFlashScale === "function" ? window.getFlashScale() : 1;
	if (peak <= .005) return;
	flashEl.style.transition = "none";
	flashEl.style.background = color;
	flashEl.style.opacity = String(peak);
	// loop42: 減衰だけ実時間0.32秒で、倍速でも光が残っていた
	// (バナー・暗転と同じ横展開。1倍速では従来どおり0.32秒)。
	const flashScale = typeof window.battleTimeScale === "number" && window.battleTimeScale > 0 ? window.battleTimeScale : 1;
	requestAnimationFrame(() => {
		flashEl.style.transition = `opacity ${.32 / flashScale}s ease-out`;
		flashEl.style.opacity = "0";
	});
}
// 2026/09/16 追加: 「画面切り替えがハードカットで、フェードを挟むだけで演出された感が
// 出るのでは」との要望を受けて追加。triggerBattleFlashと似ているが目的が違う:
// battleFlashは「ある瞬間のインパクト」を伝える一瞬の光(peakから0へ即減衰)なのに対し、
// こちらは「画面の切り替わり自体を隠す」ための黒つぶし→復帰。
// 呼び出し側は「これを呼ぶ→(同じ関数内で)DOM表示切り替え→処理を続ける」という順で使う。
// 実際の切り替えはJSが同期的に一瞬で終わるため、非同期化(async/await)はせず、
// 「一瞬で真っ黒にする(transition:none)→次のフレームでゆっくり透明に戻す」という
// 片道フェードだけで、体感上は自然な「暗転からの復帰」に見える。
function triggerSceneFadeReveal(durationMs = 260) {
	const el = document.getElementById("scene-fade-overlay");
	if (!el) return;
	el.style.transition = "none";
	el.style.opacity = "1";
	void el.offsetWidth;
	requestAnimationFrame(() => {
		el.style.transition = `opacity ${durationMs}ms ease-out`;
		el.style.opacity = "0";
	});
}
window.triggerSceneFadeReveal = triggerSceneFadeReveal;
/* ---------------------------------------------------------
演出: 会心の一撃 (クリティカル) 専用エフェクト (2026/09 追加)
これまでは赤文字ポップアップとログの「会心の一撃！」だけだったので、
フラッシュ・カメラの一瞬のズームパンチ・「会心の一撃」カットインスタンプを
まとめて発火する。showDamagePopup(battle-scene.js)からcrit=trueの時だけ呼ばれる。
--------------------------------------------------------- */
function triggerCriticalHitEffect() {
	triggerBattleFlash("#ff4a30", .55);
	triggerCameraShake(.2);
	// 2026/10/16 追加: 会心の一撃は、通常の着弾(55ms)・強い攻撃(90ms)より長く止めて、重さを出す
	triggerHitStop(150);
	// loop31: 会心スタンプ・キャンバスのパンチだけCSS時間が実時間固定で、
	// 2倍速では次の行動へ残っていた(技名バナー・ダメージ数字と同じく
	// 表示時間だけ倍速に合わせる。1倍速では従来どおり)。
	const critFxScale = typeof window.battleTimeScale === "number" && window.battleTimeScale > 0 ? window.battleTimeScale : 1;
	const canvasEl = document.getElementById("battle-canvas");
	if (canvasEl) {
		canvasEl.classList.remove("crit-punch");
		void canvasEl.offsetWidth;
		canvasEl.style.animationDuration = `${320 / critFxScale}ms`;
		canvasEl.classList.add("crit-punch");
	}
	const stampEl = document.getElementById("crit-stamp");
	if (stampEl) {
		stampEl.classList.remove("show");
		void stampEl.offsetWidth;
		stampEl.style.animationDuration = `${550 / critFxScale}ms`;
		stampEl.classList.add("show");
		// loop37: 消去はCSSの forwards(透明化)任せで .show が残っていた。
		// reduced-motionで静止表示にすると居座るため、表示時間(550ms/倍速・
		// 縦持ち保留)でクラスを外す。世代で次のスタンプを消さない。
		const stampSeq = String(Number(stampEl.dataset.critStampSeq || 0) + 1);
		stampEl.dataset.critStampSeq = stampSeq;
		const stampHeld = window.portraitHeldTimeout;
		const hideStampIfCurrent = () => {
			if (stampEl.dataset.critStampSeq === stampSeq) stampEl.classList.remove("show");
		};
		if (typeof stampHeld === "function") stampHeld(hideStampIfCurrent, 550 / critFxScale);
		else setTimeout(hideStampIfCurrent, 550 / critFxScale);
	}
	if (typeof window.SFX !== "undefined" && typeof window.SFX.critHit === "function") window.SFX.critHit();
}
window.triggerCriticalHitEffect = triggerCriticalHitEffect;
window.BATTLE_CAM_IDLE_POS = BATTLE_CAM_IDLE_POS;
window.BATTLE_CAM_IDLE_LOOK = BATTLE_CAM_IDLE_LOOK;
window.BATTLE_CAM_ACTION_POS = BATTLE_CAM_ACTION_POS;
window.BATTLE_CAM_ACTION_LOOK = BATTLE_CAM_ACTION_LOOK;
window.battleActionVariant = battleActionVariant;
window.battleCameraActionLocked = battleCameraActionLocked;
window.battleCameraMode = battleCameraMode;
window.battleCameraCurrentPos = battleCameraCurrentPos;
window.battleCameraCurrentLook = battleCameraCurrentLook;
window.focusCameraOnSkill = focusCameraOnSkill;
window.variantForMotion = variantForMotion;
window.computeSizePullbackFromEnemyBounds = computeSizePullbackFromEnemyBounds;
window.updateActionCameraForEnemyScale = updateActionCameraForEnemyScale;
window.updateIdleCameraForEnemyCount = updateIdleCameraForEnemyCount;
window.setBattleCameraMode = setBattleCameraMode;
window.resetBattleCameraState = resetBattleCameraState;
window.beginBattleCameraCinematic = beginBattleCameraCinematic;
window.endBattleCameraCinematic = endBattleCameraCinematic;
window.showAllyModel = showAllyModel;
window.highlightAllyModelsForAllOut = highlightAllyModelsForAllOut;
window.resetAllAllyPoses = resetAllAllyPoses;
window.hideAllAllyModels = hideAllAllyModels;
window.triggerCameraShake = triggerCameraShake;
window.updateCameraShake = updateCameraShake;
window.triggerBattleFlash = triggerBattleFlash;
// 2026/08/28 追加: const宣言がwindowに自動で乗らないバグの一括修正(詳細はconfig.ts参照)
window.BATTLE_CAM_ACTION_POS_WIDE = BATTLE_CAM_ACTION_POS_WIDE;
window.BATTLE_CAM_ACTION_LOOK_WIDE = BATTLE_CAM_ACTION_LOOK_WIDE;
window.BATTLE_CAM_ACTION_POS_CLOSE = BATTLE_CAM_ACTION_POS_CLOSE;
window.BATTLE_CAM_ACTION_LOOK_CLOSE = BATTLE_CAM_ACTION_LOOK_CLOSE;
window.BATTLE_CAM_ACTION_POS_MED = BATTLE_CAM_ACTION_POS_MED;
window.BATTLE_CAM_ACTION_LOOK_MED = BATTLE_CAM_ACTION_LOOK_MED;
window.BATTLE_CAM_ACTION_POS_BACKWIDE = BATTLE_CAM_ACTION_POS_BACKWIDE;
window.BATTLE_CAM_ACTION_LOOK_BACKWIDE = BATTLE_CAM_ACTION_LOOK_BACKWIDE;
