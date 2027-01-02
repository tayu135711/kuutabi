/** 現在アニメーション中の登場演出。同時に1件のみ(会話自体が同時に1つしか開けないため) */
let dialogueEntranceActive = null;
/** 話者名 → モデルのbuild関数、の対応表。載っていない話者はENEMY_TYPESから探す */
const DIALOGUE_ENTRANCE_BUILDERS = {
	// 2026/12/29監査修正: 登場タケオも常駐個体として登録する。登録しないと
	// GLB到着前に登場した場合、手組み姿のまま会話・退場まで進んでいた。
	"タケオ": () => typeof window.buildTakeoNPC === "function" ? window.buildTakeoNPC({ resident: true }) : null,
	"桜餅": () => typeof window.buildSweetPotatoNPC === "function" ? window.buildSweetPotatoNPC() : null,
	"ドスン・ヌカタ": () => typeof window.buildDosunNukataNPC === "function" ? window.buildDosunNukataNPC() : null
};
/** 話者名からモデルのbuild関数を探す。無ければnull(呼び出し側は通常のshowDialogueにフォールバックする) */
function getEntranceBuilder(speaker) {
	if (DIALOGUE_ENTRANCE_BUILDERS[speaker]) return DIALOGUE_ENTRANCE_BUILDERS[speaker];
	if (typeof window.ENEMY_TYPES !== "undefined") {
		const type = window.ENEMY_TYPES.find((t) => t.name === speaker);
		if (type && typeof type.build === "function") return () => type.build({ ally: true });
	}
	return null;
}
/**
* 話者を歩いて登場させてから会話を表示する。
* @param speaker - STORYの話者名(例: '桜餅')
* @param lines - showDialogue()と同じ形式の会話データ
* @param onComplete - 会話が閉じて、退場アニメーションも終わったら呼ばれる
* @param opts - 任意設定
*/
function showDialogueWithEntrance(speaker, lines, onComplete, opts = {}) {
	const builder = getEntranceBuilder(speaker);
	if (!builder || typeof scene === "undefined" || typeof player === "undefined" || dialogueEntranceActive) {
		// モデルが用意できない/既に演出中なら、今まで通り会話だけ表示する
		if (typeof showDialogue === "function") showDialogue(lines, onComplete);
		return;
	}
	const mesh = builder();
	if (!mesh) {
		if (typeof showDialogue === "function") showDialogue(lines, onComplete);
		return;
	}
	const fromOffset = opts.fromOffset || {
		x: 3.2,
		z: -.5
	};
	const toOffset = opts.toOffset || {
		x: 1.4,
		z: -.3
	};
	const facing = player.rotation.y;
	const sin = Math.sin(facing), cos = Math.cos(facing);
	const toWorld = (o) => ({
		x: player.position.x + o.x * cos - o.z * sin,
		z: player.position.z + o.x * sin + o.z * cos
	});
	const from = toWorld(fromOffset);
	const to = toWorld(toOffset);
	mesh.position.set(from.x, 0, from.z);
	mesh.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
	if (opts.scale) {
		mesh.scale.setScalar(opts.scale);
		// 到着後の共通表示が呼吸の基準倍率へ戻してしまわないよう同期する
		if (mesh.userData) mesh.userData.baseScale = opts.scale;
	}
	scene.add(mesh);
	window.fieldEventLock = true;
	dialogueEntranceActive = {
		mesh,
		fromX: from.x,
		fromZ: from.z,
		toX: to.x,
		toZ: to.z,
		elapsed: 0,
		duration: opts.duration || .9,
		phase: "in",
		onArrive: () => {
			if (typeof showDialogue === "function") {
				showDialogue(lines, () => {
					const state = dialogueEntranceActive;
					if (!state) {
						window.fieldEventLock = false;
						if (onComplete) onComplete();
						return;
					}
					state.phase = "out";
					state.elapsed = 0;
					state.onLeaveComplete = onComplete;
				});
			}
		}
	};
	// 2026/12/08 修正(夜間監査): 上書き前の resolver(島タケオ用)を退場時に復元できるよう控える
	const previousSpeakerResolver = window.getDialogueSpeakerModel;
	window.getDialogueSpeakerModel = (name) => name === speaker ? mesh : null;
	dialogueEntranceActive.previousSpeakerResolver = previousSpeakerResolver;
	startDialogueEntranceLoop();
}
/** 進行方向へなめらかに振り向く。退場時は来た道へ向き直してから歩く。 */
function turnEntranceMeshToward(mesh, dx, dz, dt) {
	if (Math.abs(dx) + Math.abs(dz) < 1e-4) return;
	const target = Math.atan2(dx, dz);
	let diff = target - mesh.rotation.y;
	while (diff > Math.PI) diff -= Math.PI * 2;
	while (diff < -Math.PI) diff += Math.PI * 2;
	mesh.rotation.y += diff * (1 - Math.exp(-10 * Math.max(0, dt)));
}
/** 両端で速度が落ちる ease(登場・退場共通)。ease-out/in の片側だけだと
*  出発・消失の瞬間に最大速度で跳んで見えていた。 */
function entranceEase(t) {
	const c = Math.max(0, Math.min(1, t));
	return c * c * (3 - 2 * c);
}
/** 歩行の弾み・傾きと、既存の腕・脚だけの振り。手足は付け足さない。
*  位相は時間でなく移動距離で進める(速度が変わる区間で足が滑らない)。
*  1ユニットあたり約4radは、従来の標準距離・標準時間での歩数とほぼ同じ。 */
function applyEntranceWalkPose(mesh, travelledDistance, amp = 1) {
	// 2026/12/29監査修正: タケオGLBはwalkクリップで歩く。外側から骨を書くと
	// idleクリップと競合し、脚(foot骨)だけ振れる不自然な歩行になっていた。
	// ミキサーは共通表示(updateCharacterPresentation)が進める。
	if (mesh.userData?.takeoMixer && typeof window.playTakeoClip === "function") {
		window.playTakeoClip(mesh, "walk");
		mesh.position.y = 0;
		mesh.rotation.z = 0;
		return;
	}
	const phase = travelledDistance * 4;
	mesh.position.y = Math.abs(Math.sin(phase)) * .08 * amp;
	mesh.rotation.z = Math.sin(phase) * .04 * amp;
	const ud = mesh.userData || {};
	if (!ud.entranceLimbBase) {
		ud.entranceLimbBase = {
			armL: ud.armL ? ud.armL.rotation.x : 0,
			armR: ud.armR ? ud.armR.rotation.x : 0,
			legL: ud.legL ? ud.legL.rotation.x : 0,
			legR: ud.legR ? ud.legR.rotation.x : 0
		};
	}
	const swing = Math.sin(phase) * .45 * amp;
	if (ud.armL) ud.armL.rotation.x = ud.entranceLimbBase.armL + swing;
	if (ud.armR) ud.armR.rotation.x = ud.entranceLimbBase.armR - swing;
	if (ud.legL) ud.legL.rotation.x = ud.entranceLimbBase.legL - swing;
	if (ud.legR) ud.legR.rotation.x = ud.entranceLimbBase.legR + swing;
}
/**
* 退場完了時に登場モデルを破棄する。モデルは build のたびに新規生成されるため
* 形状・素材はこの個体の所有物だが、以下は共有物なので破棄しない:
*  - 接地影のテクスチャ(models-common の全体キャッシュ)
*  - skipCharacterPolish 部品のテクスチャ(GLB複製は素材だけ複製され、
*    map は素材テンプレートと共有。形状は戦闘側 disposeModel と同じく
*    破棄しても次回使用時に再アップロードされる)
* 輪郭メッシュ等で同一形状・素材を共有する部品は二重破棄しない。
*/
function disposeEntranceModel(mesh) {
	if (!mesh || typeof mesh.traverse !== "function") return;
	const ud = mesh.userData || {};
	if (typeof ud.clearSakuramochiExpressionReturn === "function") ud.clearSakuramochiExpressionReturn();
	const geometries = new Set();
	const materials = new Set();
	const textures = new Set();
	const skeletons = new Set();
	mesh.traverse((child) => {
		if (!child) return;
		if (child.geometry) geometries.add(child.geometry);
		if (child.skeleton) skeletons.add(child.skeleton);
		if (!child.material) return;
		const sharedTexture = !!(child.userData && (child.userData.isGroundShadow || child.userData.skipCharacterPolish));
		(Array.isArray(child.material) ? child.material : [child.material]).forEach((material) => {
			if (!material) return;
			materials.add(material);
			if (sharedTexture) return;
			Object.values(material).forEach((value) => {
				if (value && value.isTexture) textures.add(value);
			});
		});
	});
	geometries.forEach((geometry) => geometry.dispose?.());
	textures.forEach((texture) => texture.dispose?.());
	materials.forEach((material) => material.dispose?.());
	skeletons.forEach((skeleton) => skeleton.dispose?.());
}
function resetEntranceWalkPose(mesh) {
	mesh.position.y = 0;
	mesh.rotation.z = 0;
	// 2026/12/29監査修正: 到着したらwalkを止めて待機へ戻す(会話中はtalk/idle側が決める)
	if (mesh.userData?.takeoMixer && mesh.userData.takeoCurrent === "walk" && typeof window.playTakeoClip === "function") {
		window.playTakeoClip(mesh, "idle");
	}
	const ud = mesh.userData || {};
	const base = ud.entranceLimbBase;
	if (!base) return;
	if (ud.armL) ud.armL.rotation.x = base.armL;
	if (ud.armR) ud.armR.rotation.x = base.armR;
	if (ud.legL) ud.legL.rotation.x = base.legL;
	if (ud.legR) ud.legR.rotation.x = base.legR;
}
/**
* 到着後(会話中)の表示を進める。主人公の方を向き続け、呼吸・まばたき等の
* 共通表示(updateCharacterPresentation)も止めない。
* 会話中は main のフィールド分岐が止まり updateDialogueEntrance が呼ばれないため、
* 下の専用ループからも呼ぶ。二重に進めないよう直近の更新時刻で間引く。
*/
function updateEntranceArrived(state, dt) {
	const now = performance.now();
	if (state.lastArrivedAt && now - state.lastArrivedAt < 4) return;
	state.lastArrivedAt = now;
	// 共通表示の時刻は実時間でなくdt積算の仮想時計。縦持ち中はdt=0で止まる
	state.arrivedVirtualMs = (state.arrivedVirtualMs ?? 0) + Math.min(.05, Math.max(0, dt)) * 1e3;
	if (typeof player !== "undefined" && player) {
		turnEntranceMeshToward(state.mesh, player.position.x - state.mesh.position.x, player.position.z - state.mesh.position.z, dt);
	}
	if (typeof window.updateCharacterPresentation === "function") {
		window.updateCharacterPresentation(state.mesh, state.arrivedVirtualMs ?? 0);
	}
}
let dialogueEntranceLoopRunning = false;
/** 会話中だけ到着後の表示を進める専用ループ。歩み寄り/退場は main 側が進める。 */
function startDialogueEntranceLoop() {
	if (dialogueEntranceLoopRunning || typeof requestAnimationFrame !== "function") return;
	dialogueEntranceLoopRunning = true;
	let lastAt = performance.now();
	const tick = () => {
		const state = dialogueEntranceActive;
		if (!state) {
			dialogueEntranceLoopRunning = false;
			return;
		}
		const now = performance.now();
		// 縦持ち中は到着後の表示も進めない(横に戻した瞬間に位相が跳ばない)
		const dt = window.isPortraitOrientationBlocked?.() ? 0 : Math.min(.05, Math.max(0, (now - lastAt) / 1e3));
		lastAt = now;
		if (state.phase === "arrived") updateEntranceArrived(state, dt);
		requestAnimationFrame(tick);
	};
	requestAnimationFrame(tick);
}
/** 毎フレーム呼び出す。歩み寄り/退場のアニメーションを進める(main.jsのanimateループから呼ぶ) */
function updateDialogueEntrance(dt) {
	const state = dialogueEntranceActive;
	if (!state) return;
	// 縦持ち中は歩み寄り・退場も進めない(main側停止の二重ガード)
	if (window.isPortraitOrientationBlocked?.()) dt = 0;
	// 2026/12/29監査修正: 登場・退場中もタケオGLBのミキサー(walk)を進める。
	// 会話中(arrived)は専用ループの共通表示が進めるため二重に進めない。
	if (state.phase !== "arrived" && state.mesh.userData?.takeoMixer && typeof window.updateTakeoMixer === "function") {
		window.updateTakeoMixer(state.mesh, performance.now());
	}
	const totalDistance = Math.hypot(state.toX - state.fromX, state.toZ - state.fromZ);
	// 歩行振幅は出発・到着の両端で落とす
	const walkAmp = (t) => entranceEase(Math.min(state.elapsed / .15, (1 - t) * state.duration / .2));
	if (state.phase === "in") {
		state.elapsed += dt;
		const t = Math.min(1, state.elapsed / state.duration);
		const eased = entranceEase(t);
		state.mesh.position.x = state.fromX + (state.toX - state.fromX) * eased;
		state.mesh.position.z = state.fromZ + (state.toZ - state.fromZ) * eased;
		// 到着直前から主人公の方へ向きを寄せる(到着しても進行方向を向いたまま
		// 会話が始まっていた)。前半は進行方向、後半40%で主人公方向へ滑らかに移す。
		const travelYaw = Math.atan2(state.toX - state.fromX, state.toZ - state.fromZ);
		let targetYaw = travelYaw;
		if (typeof player !== "undefined" && player) {
			const playerYaw = Math.atan2(player.position.x - state.mesh.position.x, player.position.z - state.mesh.position.z);
			let yawDiff = playerYaw - travelYaw;
			while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
			while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
			targetYaw = travelYaw + yawDiff * entranceEase((t - .6) / .4);
		}
		turnEntranceMeshToward(state.mesh, Math.sin(targetYaw), Math.cos(targetYaw), dt);
		applyEntranceWalkPose(state.mesh, totalDistance * eased, walkAmp(t));
		if (t >= 1) {
			resetEntranceWalkPose(state.mesh);
			state.phase = "arrived";
			const cb = state.onArrive;
			state.onArrive = null;
			if (cb) cb();
		}
		return;
	}
	if (state.phase === "arrived") {
		updateEntranceArrived(state, dt);
		return;
	}
	if (state.phase === "out") {
		state.elapsed += dt;
		const t = Math.min(1, state.elapsed / state.duration);
		const eased = entranceEase(t);
		state.mesh.position.x = state.toX + (state.fromX - state.toX) * eased;
		state.mesh.position.z = state.toZ + (state.fromZ - state.toZ) * eased;
		// 2026/12/15 修正(モーション点検): 以前は登場時の向きのまま後ろ向きに退場していた。
		// 来た道へ向き直してから歩く。
		turnEntranceMeshToward(state.mesh, state.fromX - state.toX, state.fromZ - state.toZ, dt);
		applyEntranceWalkPose(state.mesh, totalDistance * eased, walkAmp(t));
		if (t >= 1) {
			if (typeof window.scene !== "undefined") window.scene.remove(state.mesh);
			disposeEntranceModel(state.mesh);
			const cb = state.onLeaveComplete;
			const previousResolver = state.previousSpeakerResolver;
			dialogueEntranceActive = null;
			window.fieldEventLock = false;
			// 2026/12/08 修正(夜間監査): null に戻すと島タケオの会話トークアニメーションが
			// 効かなくなるため、上書き前の resolver を復元する
			window.getDialogueSpeakerModel = typeof previousResolver === "function" ? previousResolver : null;
			if (cb) cb();
		}
	}
}
/**
* 2026/12/25修正(周AM): 場面切替(clearStageObjects)で登場演出を片付ける。
* 以前はモデル・入力ロック・話者解決が次の場面へ残り、以後の登場演出も
* 「演出中」扱いで素通りしていた。登場・会話の途中なら完了処理は通さず
* (フラグや贈呈は次に訪れたときにやり直せる)、会話が終わって退場中なら
* 完了処理を1回だけ通す(読んだ会話の報酬を失わない)。
*/
function cancelDialogueEntrance() {
	const state = dialogueEntranceActive;
	if (!state) return;
	const cb = state.phase === "out" ? state.onLeaveComplete : null;
	const previousResolver = state.previousSpeakerResolver;
	dialogueEntranceActive = null;
	window.fieldEventLock = false;
	if (typeof window !== "undefined" && window.scene) window.scene.remove(state.mesh);
	else if (typeof scene !== "undefined" && scene) scene.remove(state.mesh);
	disposeEntranceModel(state.mesh);
	window.getDialogueSpeakerModel = typeof previousResolver === "function" ? previousResolver : null;
	if (cb) cb();
}
window.cancelDialogueEntrance = cancelDialogueEntrance;
window.showDialogueWithEntrance = showDialogueWithEntrance;
window.updateDialogueEntrance = updateDialogueEntrance;
