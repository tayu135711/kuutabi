/** 現在アニメーション中の登場演出。同時に1件のみ(会話自体が同時に1つしか開けないため) */
let dialogueEntranceActive = null;
/** 話者名 → モデルのbuild関数、の対応表。載っていない話者はENEMY_TYPESから探す */
const DIALOGUE_ENTRANCE_BUILDERS = {
	"タケオ": () => typeof window.buildTakeoNPC === "function" ? window.buildTakeoNPC() : null,
	"スイートポテト": () => typeof window.buildSweetPotatoNPC === "function" ? window.buildSweetPotatoNPC() : null,
	"イカ商人": () => typeof window.buildSquidMerchantNPC === "function" ? window.buildSquidMerchantNPC() : null,
	"シャッフルさん": () => typeof window.buildFusionMerchantNPC === "function" ? window.buildFusionMerchantNPC() : null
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
* @param speaker - STORYの話者名(例: 'スイートポテト')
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
	if (opts.scale) mesh.scale.setScalar(opts.scale);
	scene.add(mesh);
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
}
/** 毎フレーム呼び出す。歩み寄り/退場のアニメーションを進める(main.jsのanimateループから呼ぶ) */
function updateDialogueEntrance(dt) {
	const state = dialogueEntranceActive;
	if (!state) return;
	if (state.phase === "in") {
		state.elapsed += dt;
		const t = Math.min(1, state.elapsed / state.duration);
		const eased = 1 - Math.pow(1 - t, 3);
		state.mesh.position.x = state.fromX + (state.toX - state.fromX) * eased;
		state.mesh.position.z = state.fromZ + (state.toZ - state.fromZ) * eased;
		state.mesh.position.y = Math.abs(Math.sin(state.elapsed * 8)) * .08;
		if (t >= 1) {
			state.mesh.position.y = 0;
			state.phase = "arrived";
			const cb = state.onArrive;
			state.onArrive = null;
			if (cb) cb();
		}
		return;
	}
	if (state.phase === "out") {
		state.elapsed += dt;
		const t = Math.min(1, state.elapsed / state.duration);
		const eased = t * t * t;
		state.mesh.position.x = state.toX + (state.fromX - state.toX) * eased;
		state.mesh.position.z = state.toZ + (state.fromZ - state.toZ) * eased;
		state.mesh.position.y = Math.abs(Math.sin(state.elapsed * 8)) * .08;
		if (t >= 1) {
			if (typeof window.scene !== "undefined") window.scene.remove(state.mesh);
			const cb = state.onLeaveComplete;
			const previousResolver = state.previousSpeakerResolver;
			dialogueEntranceActive = null;
			// 2026/12/08 修正(夜間監査): null に戻すと島タケオの会話トークアニメーションが
			// 効かなくなるため、上書き前の resolver を復元する
			window.getDialogueSpeakerModel = typeof previousResolver === "function" ? previousResolver : null;
			if (cb) cb();
		}
	}
}
window.showDialogueWithEntrance = showDialogueWithEntrance;
window.updateDialogueEntrance = updateDialogueEntrance;
