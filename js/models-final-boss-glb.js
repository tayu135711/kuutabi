/* =========================================================
models-final-boss-glb.ts — ラスボス菌王 第一形態/第二形態GLB
(2026/12/28 kani依頼「組み込むお願い。第一形態はhp0になったら
第二形態になって第二形態でhp0になったらそのまま倒れる。
第三形態とかはなくていい」)

素材: きなこ作42モーション+顔・手改良版GLBをbase64埋め込みgltf化(2027/01/02)。danceはLoopRepeatだが自動再生せず明示指定時のみ。
第一形態 images/models/final-boss/final-boss-form1.gltf
第二形態 images/models/final-boss/final-boss-form2.gltf
(意思・予備動作intent10（足ない版）から戦闘用13本だけ残した版。
idle/idle_2/attack/attack_2/claw_swipe/heavy_slam/skill/breath/
roar/enrage/hit/stagger/death。視線保持・頭先行・顔の顎/目・
傘と菌糸の位相分散・遷移平滑化・コンボ入りランプ入り)
元はGLB。snapshot pushがUTF-8テキストのみのため、タケオ同様
バッファbase64埋め込みの .gltf へ変換して置く(中身は同一)。

作法は models-dragon-glb.ts / models-takeo-glb.ts と同じ:
・起動直後から先読み。読み込み済みならGLB、まだ/失敗なら
手組みモデル(buildLastBossForm1 / buildMoldKing)。
・戦闘中に常駐モデルを差し替えない(間に合わなければその戦闘は
手組みのまま。形態変化で作り直すモデルはGLBになる)。
・外側Groupは既存の戦闘モーション(atkAnim等)が動かし、内側の
部品はAnimationMixerが動かす。攻撃/とくぎ・必殺/被弾/倒れる
を素材クリップへ割り当て、終わったら待機(idle)へ戻す。
・マテリアルは個体ごとにクローン(被弾フラッシュ・色替え対策)。
名前・idx・数値・報酬・解放・セーブは変えない。
========================================================= */
const FINAL_BOSS_GLB_URLS = {
	form1: "images/models/final-boss/final-boss-form1.gltf",
	form2: "images/models/final-boss/final-boss-form2.gltf"
};
// 生成時の正規化高さ。戦闘側は目標高さ2.35・幅上限2.15で倍率を決めるため、
// 第一形態は地味で小さめ、第二形態は横に大きく重い姿になるよう分ける。
const FINAL_BOSS_MODEL_HEIGHT = {
	form1: 1.75,
	form2: 2.3
};
const finalBossGlbSlots = {
	form1: {
		scene: null,
		clips: [],
		loading: false,
		failed: false,
		promise: null,
		pending: new Set()
	},
	form2: {
		scene: null,
		clips: [],
		loading: false,
		failed: false,
		promise: null,
		pending: new Set()
	}
};
function loadFinalBossGlbAsset(form) {
	const slot = finalBossGlbSlots[form];
	if (!slot) return Promise.resolve(false);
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
			loader.load(FINAL_BOSS_GLB_URLS[form], (gltf) => {
				try {
					if (!gltf || !gltf.scene) {
						slot.failed = true;
						slot.loading = false;
						slot.pending.clear();
						resolve(false);
						return;
					}
					slot.scene = gltf.scene;
					slot.clips = gltf.animations || [];
					slot.loading = false;
					try {
						flushFinalBossPendingModelsForForm(form);
					} catch (_e) {
						slot.pending.clear();
					}
					resolve(true);
				} catch (_e) {
					slot.scene = null;
					slot.failed = true;
					slot.loading = false;
					slot.pending.clear();
					resolve(false);
				}
			}, undefined, () => {
				slot.failed = true;
				slot.loading = false;
				slot.pending.clear();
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
/** 読み込み待ちモデルへGLBを取り付ける。戦闘中は差し替えない(龍と同じ)。 */
function flushFinalBossPendingModelsForForm(form) {
	const slot = finalBossGlbSlots[form];
	if (!slot || !slot.scene || slot.pending.size === 0) return;
	const inBattle = typeof window !== "undefined" && typeof window.battleState !== "undefined" && !!window.battleState;
	if (inBattle) return;
	slot.pending.forEach((model) => {
		try {
			if (!model.userData.battleIdleLife) attachFinalBossGlb(model, form, true);
		} catch (_e) {}
	});
	slot.pending.clear();
}
if (typeof window !== "undefined") {
	window.flushFinalBossPendingModels = () => {
		flushFinalBossPendingModelsForForm("form1");
		flushFinalBossPendingModelsForForm("form2");
	};
}
/** 読み込み済みGLBを外側Groupへ取り付け、Mixerを用意する。 */
function attachFinalBossGlb(model, form, swappedAfterFallback = false) {
	const slot = finalBossGlbSlots[form];
	if (!slot || !slot.scene || !model) return false;
	// 複製が成功してから手組みフォールバックを外す(龍と同じ順序)
	const inner = slot.scene.clone(true);
	inner.traverse((node) => {
		if (node && node.isMesh && node.material) {
			node.material = Array.isArray(node.material) ? node.material.map((m) => m.clone()) : node.material.clone();
			node.castShadow = true;
			node.receiveShadow = true;
			// 部品アニメーションで実位置が外接球からずれるためカリングしない
			node.frustumCulled = false;
			// 輪郭線の仕上げは部品アニメーションに追随しない複製を作るため付けない
			node.userData.skipCharacterPolish = true;
			node.userData.equipAnchorIgnore = true;
		}
	});
	// 正規化: 目標高さへそろえ、中心を原点・足元をy=0へ合わせる
	const rawBox = new THREE.Box3().setFromObject(inner);
	const rawSize = new THREE.Vector3();
	rawBox.getSize(rawSize);
	let measured = null;
	if (Number.isFinite(rawSize.y) && rawSize.y > .1) {
		const s = FINAL_BOSS_MODEL_HEIGHT[form] / rawSize.y;
		inner.scale.multiplyScalar(s);
		inner.position.set(-((rawBox.min.x + rawBox.max.x) / 2) * s, -rawBox.min.y * s, -((rawBox.min.z + rawBox.max.z) / 2) * s);
		measured = {
			width: rawSize.x * s,
			height: rawSize.y * s,
			depth: rawSize.z * s,
			bottom: 0,
			centerX: 0
		};
	}
	while (model.children.length) model.remove(model.children[0]);
	model.add(inner);
	// 足元ソフトシャドウ(手組み版と同じ考え方)
	const shadowMesh = new THREE.Mesh(new THREE.CircleGeometry(form === "form2" ? .95 : .62, 28), new THREE.MeshBasicMaterial({
		color: 1182232,
		transparent: true,
		opacity: .3,
		depthWrite: false
	}));
	shadowMesh.rotation.x = -Math.PI / 2;
	shadowMesh.position.set(0, .015, .02);
	shadowMesh.name = "ground-shadow";
	shadowMesh.userData.isGroundShadow = true;
	shadowMesh.userData.skipCharacterPolish = true;
	model.add(shadowMesh);
	const mixer = new THREE.AnimationMixer(inner);
	const actions = {};
	slot.clips.forEach((clip) => {
		actions[clip.name] = mixer.clipAction(clip);
	});
	const ud = model.userData;
	ud.finalBossForm = form;
	ud.finalBossInner = inner;
	ud.finalBossMixer = mixer;
	ud.finalBossActions = actions;
	ud.finalBossCurrent = null;
	ud.finalBossQueue = null;
	ud.finalBossDefeated = false;
	ud.finalBossFallback = false;
	ud.finalBossDimensionsStale = !!swappedAfterFallback;
	ud.isFinalBossGlb = true;
	ud.noHeldWeapon = true;
	ud.equipmentVisualsDisabled = true;
	if (measured) ud.measuredSize = measured;
	ud.shadow = shadowMesh;
	// userData契約の互換(自動手足追加を止めるダミー。素材自体の腕と二重にしない)
	const dummy = () => {
		const o = new THREE.Object3D();
		model.add(o);
		return o;
	};
	if (!ud.armL) ud.armL = dummy();
	if (!ud.armR) ud.armR = dummy();
	if (!ud.legL) ud.legL = dummy();
	if (!ud.legR) ud.legR = dummy();
	if (!ud.head) {
		ud.head = dummy();
		ud.headGroup = ud.head;
	}
	playFinalBossClip(model, "idle", true);
	mixer.update(0);
	if (ud.characterPresentation && typeof window.enhanceCharacterModel === "function") {
		try {
			ud.characterPolishApplied = false;
			window.enhanceCharacterModel(model, { outlineColor: 2957360 });
		} catch (_e) {}
	}
	return true;
}
function playFinalBossClip(model, name, loop, timeScale = 1) {
	const actions = model?.userData?.finalBossActions;
	if (!actions || !actions[name]) return;
	const next = actions[name];
	const prevName = model.userData.finalBossCurrent;
	if (prevName === name && loop && next.isRunning()) {
		next.timeScale = timeScale;
		return;
	}
	next.reset();
	next.timeScale = timeScale;
	next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
	next.clampWhenFinished = !loop;
	next.fadeIn(.16);
	next.play();
	if (prevName && actions[prevName] && prevName !== name) actions[prevName].fadeOut(.16);
	model.userData.finalBossCurrent = name;
	model.userData.finalBossClipLoop = loop;
}
/**
* ラスボス形態モデルを作る。GLB未読み込みの間は手組みモデルを入れ、
* 読み込めたら(戦闘外で)中身を差し替える。失敗時は手組みのまま。
*/
function buildFinalBossGlbModel(form, fallbackFn, opts = {}) {
	const group = new THREE.Group();
	group.userData.finalBossForm = form;
	group.userData.finalBossFallback = true;
	group.userData.noHeldWeapon = true;
	const slot = finalBossGlbSlots[form];
	if (slot && slot.scene) {
		attachFinalBossGlb(group, form);
		return group;
	}
	try {
		const fallback = typeof fallbackFn === "function" ? fallbackFn(opts) : new THREE.Group();
		group.add(fallback);
		// 手組み側の参照(emberFlames等)はフォールバック中だけ引き継ぐ
		if (fallback.userData) {
			if (fallback.userData.emberFlames) group.userData.emberFlames = fallback.userData.emberFlames;
			if (fallback.userData.emberGlowMats) group.userData.emberGlowMats = fallback.userData.emberGlowMats;
		}
	} catch (_e) {}
	if (slot && !slot.failed) {
		slot.pending.add(group);
		loadFinalBossGlbAsset(form);
	}
	return group;
}
/**
* Mixerを進める。updateCharacterPresentation(models-common.ts)から呼ばれる。
* 戦闘中は battleNow() の差分で進め、ヒットストップ・倍速に同期する。
* 攻撃/とくぎ・必殺/被弾/倒れるの開始を見て素材クリップを再生し、
* 終わったら待機(idle)へ戻す。倒れる(death)だけは待機へ戻らない。
*/
function updateFinalBossMixer(model, elapsedMs) {
	const mixer = model?.userData?.finalBossMixer;
	if (!mixer) return;
	const ud = model.userData;
	const inBattle = typeof window !== "undefined" && typeof window.battleNow === "function" && (!!window.battleState || !!window.isRoomBattlePresentationActive);
	const nowMs = inBattle ? window.battleNow() : elapsedMs;
	const last = ud.finalBossLastMs;
	ud.finalBossLastMs = nowMs;
	let dtSec = 0;
	if (typeof last === "number") dtSec = Math.max(0, Math.min(.25, (nowMs - last) / 1e3));
	const queueIdle = (delayMs) => {
		// 待機はidle/idle_2を交互に使い、視線パターンの周期を読み取りにくくする
		ud.finalBossIdleFlip = !ud.finalBossIdleFlip;
		const idleClip = ud.finalBossIdleFlip && ud.finalBossActions?.hover ? "hover" : "idle";
		ud.finalBossQueue = [{
			clip: idleClip,
			loop: true,
			ts: 1,
			at: nowMs + delayMs
		}];
	};
	// 倒れる: deathを1回再生してそのまま。待機へ戻らない
	if (ud.defeatAnim && ud.finalBossDefeatSeen !== ud.defeatAnim) {
		ud.finalBossDefeatSeen = ud.defeatAnim;
		ud.finalBossDefeated = true;
		ud.finalBossQueue = null;
		playFinalBossClip(model, "death", false, 1);
	}
	if (!ud.finalBossDefeated) {
		// 登場: 第二形態はroar(咆哮)で見せ、第一形態は待機のまま
		if (ud.enterAnim && ud.finalBossEnterSeen !== ud.enterAnim) {
			ud.finalBossEnterSeen = ud.enterAnim;
			if (ud.finalBossForm === "form2") {
				playFinalBossClip(model, "roar", false, 1);
				queueIdle(1750);
			}
		}
		// ため予告: skillをゆっくり再生して溜める姿を見せる
		if (ud.bossSkillChargeAnim && ud.finalBossChargeSeen !== ud.bossSkillChargeAnim) {
			ud.finalBossChargeSeen = ud.bossSkillChargeAnim;
			playFinalBossClip(model, "enrage", false, .55);
		}
		// 攻撃・とくぎ・必殺の開始検知。クリップ尺を攻撃時間へ合わせる
		const atk = ud.atkAnim;
		if (atk && ud.finalBossAtkSeen !== atk) {
			ud.finalBossAtkSeen = atk;
			const durationMs = typeof atk.duration === "number" && atk.duration > 0 ? atk.duration : 1300;
			// 技の種類で素材クリップを選ぶ。数値・着弾時刻・攻撃時間は変えず、
			// クリップ尺を攻撃時間へ合わせる倍率だけを実尺から決める。
			// 2027/01/02 kani指摘で第二形態の全攻撃を棚卸しして再割り当て。
			// 技の意味とクリップを1対1にし、意味の違う振りを混ぜない:
			//   通常=attack/attack_2交互、爪・回転系=claw_swipe、
			//   とくぎ(smash)・のしかかり(bodyslam)=heavy_slam、
			//   必殺ブレス=breath、召喚=roar、分身・腐敗=skill、
			//   ため解放・その他とくぎ=skill。
			let clip = "attack";
			if (atk.actionKind === "summon") clip = "summon";
			else if (atk.actionKind === "clone" || atk.actionKind === "corruption") clip = "skill";
			else if (atk.type === "breath") clip = "breath";
			else if (atk.type === "claw" || atk.type === "slash" || atk.type === "spin" || atk.type === "doubleSlap" || atk.type === "slap") clip = "claw_swipe";
			else if (atk.type === "smash" || atk.type === "bodyslam" || atk.type === "jump" || atk.type === "headbutt") clip = "heavy_slam";
			else if (!!atk.bossUltimate || !!atk.bossSkillCharge || atk.type === "bolt" || atk.type === "wobble" || atk.type === "roll") clip = "skill";
			else if (atk.type === "normal" || !atk.type) {
				const rotation = ["attack", "double_punch"];
				ud.finalBossAtkCount = (ud.finalBossAtkCount || 0) + 1;
				clip = rotation[(ud.finalBossAtkCount - 1) % rotation.length];
			}
			if (!ud.finalBossActions?.[clip]) clip = "attack";
			const clipDurSec = ud.finalBossActions?.[clip]?.getClip?.().duration || 1.2;
			// クリップの山(約55%地点)を外側モーションの着弾比率へ合わせる。
			// 従来は即再生+全体を攻撃時間へ伸縮していたため、振りの山と
			// ダメージ・着弾音がずれていた。尺は着弾後に戻りが残るよう決め、
			// 開始を遅らせて山を合わせる(攻撃時間・着弾時刻そのものは不変)。
			const strikeRatio = typeof atk.timingStrikeRatio === "number" ? atk.timingStrikeRatio : typeof atk.visualStrikeRatio === "number" ? atk.visualStrikeRatio : .55;
			// 2027/01/02 kani指摘: ラスボス攻撃の豪華化(内側クリップ側)。
			// 第二形態は再生尺を攻撃時間の80%へ詰めて振り自体を速くし、
			// 空いた前半を「ため+振り上げ間」にする。第一形態は88%で弱め。
			// 着弾が早い技(ブレス0.42等)は、クリップの山が着弾より後へ
			// ずれないよう尺へ上限をかける(山=着弾時刻は不変)。
			const isForm2 = ud.finalBossForm === "form2";
			const playFactor = isForm2 ? .8 : .88;
			const peakCapMs = Math.round(durationMs * strikeRatio / .55);
			const playMs = Math.max(500, Math.min(durationMs, Math.round(durationMs * playFactor), peakCapMs));
			const ts = Math.max(.6, Math.min(2.6, clipDurSec / Math.max(.4, playMs / 1e3)));
			const clipPeakMs = playMs * .55;
			const startDelayMs = Math.max(0, Math.round(durationMs * strikeRatio - clipPeakMs));
			if (startDelayMs > 40) {
				// ため姿: 第二形態で間が十分あるときは、待機のまま待たず
				// enrageをゆっくり再生して力を溜める姿を見せてから振る。
				// ため予告で既にenrage中なら再スタートしない。
				if (isForm2 && startDelayMs >= 220 && ud.finalBossActions?.enrage && ud.finalBossCurrent !== "enrage") {
					playFinalBossClip(model, "enrage", false, .55);
				}
				ud.finalBossQueue = [{
					clip,
					loop: false,
					ts,
					at: nowMs + startDelayMs
				}];
			} else {
				playFinalBossClip(model, clip, false, ts);
			}
			// 反動・戻りの余韻: 第二形態は振り終わりの姿を少し保ってから
			// 待機へ戻す(攻撃終了+160msとクリップ終了+420msの早い方まで、
			// ただしクリップ終了+120msは下回らない)。
			const idleAt = isForm2 ? Math.max(Math.min(durationMs + 160, startDelayMs + playMs + 420), startDelayMs + playMs + 120) : Math.max(durationMs + 120, startDelayMs + playMs + 60);
			const prevQueue = Array.isArray(ud.finalBossQueue) ? ud.finalBossQueue : [];
			ud.finalBossQueue = [...prevQueue, {
				clip: (ud.finalBossIdleFlip = !ud.finalBossIdleFlip) && ud.finalBossActions?.idle_2 ? "idle_2" : "idle",
				loop: true,
				ts: 1,
				at: nowMs + idleAt
			}];
		}
		// 被弾: 攻撃中は割り込まず、それ以外はhit→待機
		if (ud.hitAnim && ud.finalBossHitSeen !== ud.hitAnim) {
			ud.finalBossHitSeen = ud.hitAnim;
			if (!ud.atkAnim) {
				// 被弾はhitを基本に、3回に1回stagger(大きくのけぞる)で変化を付ける
				ud.finalBossHitCount = (ud.finalBossHitCount || 0) + 1;
				const hitClip = ud.finalBossHitCount % 3 === 0 && ud.finalBossActions?.stagger ? "stagger" : "hit";
				playFinalBossClip(model, hitClip, false, hitClip === "stagger" ? 1.6 : 1);
				queueIdle(560);
			}
		}
		// キュー再生(待機への復帰)
		if (Array.isArray(ud.finalBossQueue) && ud.finalBossQueue.length) {
			while (ud.finalBossQueue.length && nowMs >= ud.finalBossQueue[0].at) {
				const q = ud.finalBossQueue.shift();
				playFinalBossClip(model, q.clip, q.loop, q.ts);
			}
		}
		// 1回再生が終わったら待機へ(キュー待ち・ため中は除く)
		const current = ud.finalBossActions?.[ud.finalBossCurrent];
		if (current && !ud.finalBossClipLoop && !current.isRunning() && !(Array.isArray(ud.finalBossQueue) && ud.finalBossQueue.length) && !ud.bossSkillChargeAnim) {
			playFinalBossClip(model, "idle", true);
		}
	}
	if (dtSec > 0) mixer.update(dtSec);
}
if (typeof window !== "undefined") {
	window.loadFinalBossGlbAsset = loadFinalBossGlbAsset;
	window.buildFinalBossGlbModel = buildFinalBossGlbModel;
	window.playFinalBossClip = playFinalBossClip;
	window.updateFinalBossMixer = updateFinalBossMixer;
	// 起動直後から読み込んでおく(最終戦・図鑑・プレビューで間に合わせる)
	loadFinalBossGlbAsset("form1");
	loadFinalBossGlbAsset("form2");
}
