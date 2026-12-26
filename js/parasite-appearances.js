const parasiteAppearances = [];
function parasiteEaseInOut(p) {
	const c = Math.max(0, Math.min(1, p));
	return c < .5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}
/** 寄生虫のモデルを作る(ebの buildParasiteVibrio を流用。無ければ ENEMY_TYPES から探す) */
function buildParasiteAppearanceMesh() {
	const w = window;
	try {
		if (typeof w.buildParasiteVibrio === "function") return w.buildParasiteVibrio();
		const types = w.ENEMY_TYPES;
		if (Array.isArray(types)) {
			const t = types.find((x) => x && x.name === "寄生虫ビブリオ");
			if (t && typeof t.build === "function") return t.build({});
		}
	} catch (e) {}
	return null;
}
function disposeParasiteAppearanceMesh(mesh) {
	if (!mesh) return;
	if (mesh.parent && typeof mesh.parent.remove === "function") mesh.parent.remove(mesh);
	if (typeof mesh.traverse === "function") {
		mesh.traverse((o) => {
			if (o.geometry && typeof o.geometry.dispose === "function") o.geometry.dispose();
			const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
			mats.forEach((m) => {
				if (m && typeof m.dispose === "function") m.dispose();
			});
		});
	}
}
function removeParasiteAppearance(app) {
	const idx = parasiteAppearances.indexOf(app);
	if (idx >= 0) parasiteAppearances.splice(idx, 1);
	// 自分が付けた行フックがまだ生きていたら、前のフックへ戻す
	if (app.hook && window.onDialogueLineShown === app.hook) {
		window.onDialogueLineShown = app.prevHook;
	}
	app.hook = null;
	app.prevHook = null;
	disposeParasiteAppearanceMesh(app.mesh);
}
function findParasiteAppearance(id) {
	return parasiteAppearances.find((a) => a.id === id) || null;
}
function startParasitePosAnim(app, to, now, dur) {
	app.posAnim = {
		from: {
			x: app.mesh.position.x,
			y: app.mesh.position.y,
			z: app.mesh.position.z
		},
		to: {
			x: to.x,
			y: to.y,
			z: to.z
		},
		t0: now,
		dur: Math.max(1, dur)
	};
}
function startParasiteScaleAnim(app, to, now, dur) {
	app.scaleAnim = {
		from: app.scaleK,
		to,
		t0: now,
		dur: Math.max(1, dur)
	};
}
/** 行フックを差し替える(前のフックは呼び継ぎ、終わったら戻す) */
function installParasiteLineHook(app, handler) {
	const w = window;
	app.prevHook = typeof w.onDialogueLineShown === "function" ? w.onDialogueLineShown : null;
	app.hook = (speaker, text) => {
		if (typeof app.prevHook === "function") {
			try {
				app.prevHook(speaker, text);
			} catch (e) {}
		}
		handler(speaker, text);
	};
	w.onDialogueLineShown = app.hook;
}
/* ---------------------------------------------------------
ステージ4: 黒いしぶき → 寄生虫の姿 → タケオに取りつく
--------------------------------------------------------- */
function findTakeoBattleModel() {
	const w = window;
	let fighter = null;
	if (typeof w.getAllFighters === "function") {
		const all = w.getAllFighters();
		if (Array.isArray(all)) fighter = all.find((f) => f && f.name === "タケオ") || null;
	}
	if (fighter && typeof w.findModelFor === "function") {
		const m = w.findModelFor(fighter);
		if (m) return m;
	}
	const allies = Array.isArray(w.allyModels) ? w.allyModels : [];
	for (const m of allies) {
		if (m && m.userData && m.userData.fighter && m.userData.fighter.name === "タケオ") return m;
	}
	return null;
}
function beginStage4ParasiteScene() {
	const w = window;
	if (findParasiteAppearance("stage4")) return;
	if (!w.battleScene || typeof w.battleScene.add !== "function") return;
	const takeoModel = findTakeoBattleModel();
	if (!takeoModel) return;
	const mesh = buildParasiteAppearanceMesh();
	if (!mesh) return;
	const enemyModel = Array.isArray(w.enemyBattleModels) ? w.enemyBattleModels[0] : null;
	const enemyPos = enemyModel && enemyModel.position ? {
		x: enemyModel.position.x,
		y: 0,
		z: enemyModel.position.z
	} : {
		x: .6,
		y: 0,
		z: -2.4
	};
	const now = performance.now();
	const app = {
		id: "stage4",
		mesh,
		kind: "battle",
		phase: "hidden",
		startedAt: now,
		seed: .7,
		basePos: {
			x: enemyPos.x,
			y: 0,
			z: enemyPos.z
		},
		baseRot: {
			x: 0,
			y: 0,
			z: 0
		},
		baseScale: 1.1,
		scaleK: .01,
		posAnim: null,
		scaleAnim: null,
		sceneRef: null,
		hostModel: null,
		takeoModel,
		enemyPos,
		prevHook: null,
		hook: null
	};
	mesh.position.set(enemyPos.x, 0, enemyPos.z);
	mesh.rotation.set(0, 0, 0);
	mesh.scale.setScalar(.01);
	mesh.visible = false;
	w.battleScene.add(mesh);
	parasiteAppearances.push(app);
	installParasiteLineHook(app, (_speaker, text) => {
		const t = String(text || "");
		const at = performance.now();
		if (app.phase === "hidden" && t.includes("黒いしぶきとなって")) {
			// ケガ二マンの体が崩れる行: しぶきの中から姿が現れる
			app.phase = "form";
			mesh.visible = true;
			startParasiteScaleAnim(app, 1, at, 800);
		} else if ((app.phase === "form" || app.phase === "drift") && t.includes("足もとから")) {
			// 「近づく」行を飛ばして会話が進んだ場合の保険も兼ねる
			stage4ParasiteClimb(app, at);
		} else if ((app.phase === "form" || app.phase === "drift") && t.includes("こっちへ 来るぞ")) {
			app.phase = "approach";
			const tp = app.takeoModel.position;
			startParasitePosAnim(app, {
				x: tp.x + .55,
				y: 0,
				z: tp.z - .3
			}, at, 1400);
		} else if (app.phase === "approach" && t.includes("足もとから")) {
			stage4ParasiteClimb(app, at);
		} else if (t.includes("タケオの体へ消えていった")) {
			if (app.phase !== "sink" && app.phase !== "gone") {
				app.phase = "sink";
				const p = mesh.position;
				startParasitePosAnim(app, {
					x: p.x,
					y: .02,
					z: p.z
				}, at, 800);
				startParasiteScaleAnim(app, .01, at, 800);
			}
		}
	});
}
function stage4ParasiteClimb(app, now) {
	app.phase = "climb";
	const m = app.takeoModel;
	const topLocal = m && m.userData && typeof m.userData.modelTopY === "number" ? m.userData.modelTopY : 1;
	const worldTop = topLocal * (m && m.scale ? Math.abs(m.scale.y) || 1 : 1);
	const tp = m.position;
	startParasitePosAnim(app, {
		x: tp.x + .42,
		y: Math.max(.4, worldTop * .5),
		z: tp.z - .18
	}, now, 2800);
}
function endStage4ParasiteScene() {
	const app = findParasiteAppearance("stage4");
	if (app) removeParasiteAppearance(app);
}
/* ---------------------------------------------------------
ステージ9: カニロードの甲羅の上の寄生虫
--------------------------------------------------------- */
function beginStage9ParasiteScene() {
	const w = window;
	if (findParasiteAppearance("stage9")) return;
	const bossModel = Array.isArray(w.enemyBattleModels) ? w.enemyBattleModels[0] : null;
	if (!bossModel || typeof bossModel.add !== "function") return;
	const mesh = buildParasiteAppearanceMesh();
	if (!mesh) return;
	const now = performance.now();
	const app = {
		id: "stage9",
		mesh,
		kind: "battle",
		phase: "ride",
		startedAt: now,
		seed: 2.1,
		// 甲羅(中心 y≈0.98・半径0.82 のドーム)の、王冠の後ろ側の斜面に載せる
		basePos: {
			x: .34,
			y: 1.3,
			z: -.36
		},
		baseRot: {
			x: .3,
			y: 0,
			z: -.15
		},
		baseScale: .5,
		scaleK: 1,
		posAnim: null,
		scaleAnim: null,
		sceneRef: null,
		hostModel: bossModel,
		takeoModel: null,
		enemyPos: null,
		prevHook: null,
		hook: null
	};
	mesh.position.set(app.basePos.x, app.basePos.y, app.basePos.z);
	mesh.rotation.set(app.baseRot.x, app.baseRot.y, app.baseRot.z);
	mesh.scale.setScalar(app.baseScale);
	bossModel.add(mesh);
	parasiteAppearances.push(app);
}
function endStage9ParasiteScene() {
	const app = findParasiteAppearance("stage9");
	if (app) removeParasiteAppearance(app);
}
/* ---------------------------------------------------------
ステージ12: 木々のすきまで のぞく寄生虫
--------------------------------------------------------- */
function beginStage12ParasiteScene() {
	const w = window;
	if (findParasiteAppearance("stage12")) return;
	// 既に見た会話では出さない(showDialogueOnce が即座に終わるため)
	const flags = w.storyFlags;
	if (flags && flags["stage12-intro"]) return;
	if (!w.scene || typeof w.scene.add !== "function") return;
	const player = w.player;
	if (!player || !player.position) return;
	const mesh = buildParasiteAppearanceMesh();
	if (!mesh) return;
	const now = performance.now();
	// 主人公の前方(北)の木々のあたり。プレイヤーは村の入口で北を向いて始まる
	const basePos = {
		x: player.position.x + 1.8,
		y: 0,
		z: player.position.z - 4.6
	};
	const app = {
		id: "stage12",
		mesh,
		kind: "field",
		phase: "peek",
		startedAt: now,
		seed: 4.2,
		basePos,
		baseRot: {
			x: 0,
			y: 0,
			z: 0
		},
		baseScale: 1,
		scaleK: 1,
		posAnim: null,
		scaleAnim: null,
		sceneRef: w.scene,
		hostModel: null,
		takeoModel: null,
		enemyPos: null,
		prevHook: null,
		hook: null
	};
	mesh.position.set(basePos.x, basePos.y, basePos.z);
	mesh.rotation.set(0, 0, 0);
	mesh.scale.setScalar(1);
	w.scene.add(mesh);
	parasiteAppearances.push(app);
	installParasiteLineHook(app, (_speaker, text) => {
		const t = String(text || "");
		if (app.phase === "peek" && t.includes("木々のすきまから")) {
			// 最後の地の文: 視線の正体は寄生虫だった、とばかりに奥へ逃げる
			app.phase = "retreat";
			startParasitePosAnim(app, {
				x: app.basePos.x - 1.2,
				y: -.55,
				z: app.basePos.z - 3.6
			}, performance.now(), 1500);
		}
	});
}
function endStage12ParasiteScene() {
	const app = findParasiteAppearance("stage12");
	if (app) removeParasiteAppearance(app);
}
/* ---------------------------------------------------------
毎フレーム更新(main.ts の animate から呼ぶ)
--------------------------------------------------------- */
function parasiteAppearanceStillValid(app) {
	const w = window;
	if (app.kind === "field") {
		return !!w.scene && w.scene === app.sceneRef && !!app.mesh.parent;
	}
	if (app.id === "stage9") {
		// ボスモデルごと戦闘シーンから外れたら終わり
		return !!app.hostModel && app.hostModel.parent === w.battleScene && app.mesh.parent === app.hostModel;
	}
	return !!w.battleScene && app.mesh.parent === w.battleScene;
}
function updateParasiteAppearances(now) {
	if (!parasiteAppearances.length) return;
	const snapshot = parasiteAppearances.slice();
	for (const app of snapshot) {
		if (!parasiteAppearanceStillValid(app)) {
			removeParasiteAppearance(app);
			continue;
		}
		const mesh = app.mesh;
		const t = (now - app.startedAt) / 1e3;
		// 位置アニメ(近づく・登る・沈む・逃げる)
		if (app.posAnim) {
			const a = app.posAnim;
			const p = parasiteEaseInOut((now - a.t0) / a.dur);
			mesh.position.set(a.from.x + (a.to.x - a.from.x) * p, a.from.y + (a.to.y - a.from.y) * p, a.from.z + (a.to.z - a.from.z) * p);
			if (p >= 1) {
				app.basePos = {
					x: a.to.x,
					y: a.to.y,
					z: a.to.z
				};
				app.posAnim = null;
				if (app.phase === "sink") {
					app.phase = "gone";
					mesh.visible = false;
				} else if (app.phase === "retreat") {
					app.phase = "gone";
					mesh.visible = false;
				}
			}
		} else if (app.phase === "drift") {
			mesh.position.y = app.basePos.y + Math.abs(Math.sin(t * 3 + app.seed)) * .05;
		} else if (app.phase === "peek") {
			// 頭を持ち上げたり引っ込めたりする、のぞき見の動き
			mesh.position.y = app.basePos.y + (Math.sin(t * .9 + app.seed) * .5 + .5) * .14;
		} else if (app.phase === "ride") {
			mesh.position.y = app.basePos.y + Math.sin(t * 2.6 + app.seed) * .03;
		}
		// 大きさアニメ(出現・消滅)
		if (app.scaleAnim) {
			const a = app.scaleAnim;
			const p = Math.max(0, Math.min(1, (now - a.t0) / a.dur));
			// 2026/12/16 修正(モーション点検ループ21): 大きさだけ線形で
			// 出だし・止まり際の速度が跳んでいた。位置と同じ緩急へ寄せる
			// (長さ・始点・終点は不変)。
			app.scaleK = a.from + (a.to - a.from) * parasiteEaseInOut(p);
			if (p >= 1) {
				app.scaleAnim = null;
				if (app.phase === "form") app.phase = "drift";
			}
			mesh.scale.setScalar(Math.max(.01, app.baseScale * app.scaleK));
		}
		// うごめき: 体全体の小さなうねり(既存の待機モーションと同じ正弦波の流儀)
		mesh.rotation.z = app.baseRot.z + Math.sin(t * 2.2 + app.seed) * .08;
		mesh.rotation.x = app.baseRot.x + Math.sin(t * 1.7 + app.seed * 1.3) * .05;
		mesh.rotation.y = app.baseRot.y + Math.sin(t * .9 + app.seed) * .12;
	}
}
/** 戦闘終了時の保険: 戦闘側の登場が残っていたら片付ける(endBattle から呼ぶ) */
function clearBattleParasiteAppearances() {
	const snapshot = parasiteAppearances.slice();
	for (const app of snapshot) {
		if (app.kind === "battle") removeParasiteAppearance(app);
	}
}
window.beginStage4ParasiteScene = beginStage4ParasiteScene;
window.endStage4ParasiteScene = endStage4ParasiteScene;
window.beginStage9ParasiteScene = beginStage9ParasiteScene;
window.endStage9ParasiteScene = endStage9ParasiteScene;
window.beginStage12ParasiteScene = beginStage12ParasiteScene;
window.endStage12ParasiteScene = endStage12ParasiteScene;
/** フィールド側の登場が残っているか (main.ts の影マップ更新判定用。
*  登場中の寄生虫は会話中も揺れ・出没を続けるため、影を止めない判定に使う) */
function hasFieldParasiteAppearance() {
	return parasiteAppearances.some((app) => app.kind === "field");
}
/** 縦持ちで止まっていた分だけ登場の時刻を繰り延べる。
* 2026/12/16 修正(モーション点検ループ21): 登場は会話と同期するため
* 実時間で進めるが、縦持ち中は更新自体が止まる。繰り延べないと横に
* 戻した瞬間に位置・大きさ・うごめきの位相が跳んでいた。 */
function parasiteNotePortraitFrozenMs(ms) {
	const shift = Math.max(0, ms || 0);
	if (!shift) return;
	for (const app of parasiteAppearances) {
		app.startedAt += shift;
		if (app.posAnim) app.posAnim.t0 += shift;
		if (app.scaleAnim) app.scaleAnim.t0 += shift;
	}
}
window.parasiteNotePortraitFrozenMs = parasiteNotePortraitFrozenMs;
window.updateParasiteAppearances = updateParasiteAppearances;
window.hasFieldParasiteAppearance = hasFieldParasiteAppearance;
window.clearBattleParasiteAppearances = clearBattleParasiteAppearances;
