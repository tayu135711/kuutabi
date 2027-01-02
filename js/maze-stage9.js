/* =========================================================
maze-stage9.js — ステージ9: カニロードの城
(2026/08/06 新規追加)
依存: maze-render.js, maze-generate.js
これまでの通常の迷路+ボスとは違い、迷路生成をせず「ゲートの連続で
ボスラッシュ」という構成にしている(本人の要望による)。
カニ衛兵隊長・壱→弐→参→タケオ(敵として)→カニロード(本当のボス)の
5連戦。タケオを倒すと短い会話をはさみ、以後カニロード戦にゲスト参戦する
(ステージ4のカニ軍団戦と同じ仕組みを流用。battle-ui.js側で分岐)。
食べ物テーマから離れ、石造りの重厚な玉座の間のイメージにしている。
========================================================= */
const STAGE9_ARENA_HALF = 9;
const STAGE9_ROUTE_MARKER_MATERIAL = new THREE.MeshBasicMaterial({
	color: 0xe7bd65,
	transparent: true,
	opacity: .78
});
const STAGE9_CREST_ORDER = [
	0,
	1,
	2
];
// 玉座前は入口と逆順 (カニ爪→盾→王冠)。垂れ幕の並びも合わせ、
// 覚えた順番の再演ではなく垂れ幕を見て回る形にする。
const STAGE9_THRONE_CREST_ORDER = [
	2,
	1,
	0
];
// 2026/12/29 大刷新A: 入口「紋章の間」を必須化し、紋章を四隅寄りへ広げた。
// 王冠(南西)→盾(北東)→カニ爪(北西)の順に回るとS字仕切りを2回横切る。
// 順番はゲート上部の垂れ幕(左→右)だけで示し、言葉では説明しない。
const STAGE9_CREST_POSITIONS = [
	{
		x: -7.8,
		z: 5.4,
		label: "王冠",
		color: 0xf0c767
	},
	{
		x: 7.8,
		z: -7.8,
		label: "盾",
		color: 7518696
	},
	{
		x: -7.8,
		z: -7.8,
		label: "カニ爪",
		color: 0xe98272
	}
];
// 2026/12/29 大刷新C: 玉座前回廊の紋章台座。入口と逆順で玉座扉が開く。
const STAGE9_THRONE_CREST_POSITIONS = [
	{
		x: -6.8,
		z: 6,
		label: "王冠",
		color: 0xf0c767
	},
	{
		x: 6.8,
		z: -1,
		label: "盾",
		color: 7518696
	},
	{
		x: -6.8,
		z: -1,
		label: "カニ爪",
		color: 0xe98272
	}
];
// ギミックの完了記録は pressedSwitchIds への追加のみ(SAVE_VERSION不変)。
const STAGE9_ENTRY_CRESTS_ID = "stage9-entry-crests";
// 東西回廊の衛兵像。IDは床スイッチ時代のものを維持し、旧セーブの
// 押下記録がそのまま「調べ済み」として通るようにする。
const STAGE9_CORRIDOR_STATUE_E_ID = "stage9-corridor-switch-e";
const STAGE9_CORRIDOR_STATUE_W_ID = "stage9-corridor-switch-w";
const STAGE9_THRONE_CRESTS_ID = "stage9-throne-crests";
const STAGE9_SHORTCUT_ID = "stage9-throne-shortcut";
const STAGE9_CREST_OFF_COLOR = new THREE.Color(4933203);
const STAGE9_CREST_ON_COLOR = new THREE.Color(4815716);
let stage9Crests = [];
let stage9CrestPositions = STAGE9_CREST_POSITIONS;
let stage9CrestScene = null;
let stage9ThroneDoorHandle = null;
let stage9CorridorDoorHandle = null;
let stage9ShortcutActive = false;
let stage9ShortcutHintUntil = 0;
const STAGE9_SHORTCUT_POS = {
	x: 6.5,
	z: 6
};
let stage9CrestProgress = 0;
let stage9CrestChestSpawned = false;
let stage9CrestHintUntil = 0;
let stage9CrestInteractUntil = 0;
// 2026/12/27修正(周FK): 調べる判定は押下エッジで見る。クールダウンだけだと
// 決定キー長押しで約0.9秒ごとに再発動し、会話・メニューを長押しで閉じた
// 瞬間にも新しい押下なしで発動していた(宝箱・スイッチと同系統)。
let stage9CrestInteractKeyWasDown = false;
function calculateStage9CrestProgress(progress, pressed, order = STAGE9_CREST_ORDER) {
	if (pressed !== order[progress]) {
		return {
			progress: 0,
			correct: false,
			complete: false
		};
	}
	const nextProgress = progress + 1;
	return {
		progress: nextProgress,
		correct: true,
		complete: nextProgress === order.length
	};
}
/** ステージ9クリア済みか(再訪時はギミックを済んだ状態にして周回を長くしない) */
function stage9Cleared() {
	return typeof storyFlags !== "undefined" && !!storyFlags.seenBossVictory_stage9;
}
function stage9SwitchPressed(id) {
	return typeof pressedSwitchIds !== "undefined" && pressedSwitchIds.has(id);
}
/**
* 東西回廊の衛兵像を調べ済みか。完了記録は pressedSwitchIds の旧IDが正で、
* 調べ物基盤が付ける storyFlags 側だけ残っていても調べ済みとして扱う
* (どちらか片方だけの旧セーブでも扉が開かず詰まることがないように)。
*/
function stage9CorridorStatueDone(id) {
	return stage9SwitchPressed(id) || typeof storyFlags !== "undefined" && !!storyFlags[id];
}
/** クリア済み再訪では全ギミックを完了記録済みにそろえる(pressedSwitchIds追加のみ) */
function stage9MarkClearedGimmicks() {
	if (!stage9Cleared() || typeof pressedSwitchIds === "undefined") return;
	[
		STAGE9_ENTRY_CRESTS_ID,
		STAGE9_CORRIDOR_STATUE_E_ID,
		STAGE9_CORRIDOR_STATUE_W_ID,
		STAGE9_THRONE_CRESTS_ID,
		STAGE9_SHORTCUT_ID
	].forEach((id) => pressedSwitchIds.add(id));
}
function stage9CrestLit(sceneKind) {
	return stage9Cleared() || stage9SwitchPressed(sceneKind === "entry" ? STAGE9_ENTRY_CRESTS_ID : STAGE9_THRONE_CRESTS_ID);
}
/** 石造りの玉座の間をイメージした、重々しく薄暗い雰囲気に切り替える */
function setCastleAtmosphere() {
	scene.fog.color.setHex(2365488);
	scene.fog.near = 7;
	scene.fog.far = 26;
	scene.background.setHex(1576736);
	hemi.intensity = .69;
	sun.intensity = .35;
}
function addStage9RouteStripe(x, z, width, depth) {
	const stripe = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), STAGE9_ROUTE_MARKER_MATERIAL);
	stripe.rotation.x = -Math.PI / 2;
	stripe.position.set(x, .035, z);
	stripe.receiveShadow = false;
	scene.add(stripe);
	stageDecorations.push(stripe);
}
function makeStage9Emblem(index, colorHex, emissiveIntensity = .08) {
	const color = new THREE.Color(colorHex);
	const emblemGeometry = index === 0 ? new THREE.ConeGeometry(.34, .55, 5) : index === 1 ? new THREE.OctahedronGeometry(.34) : new THREE.TorusGeometry(.24, .11, 5, 8, Math.PI * 1.5);
	const emblem = new THREE.Mesh(emblemGeometry, new THREE.MeshStandardMaterial({
		color,
		emissive: color,
		emissiveIntensity,
		roughness: .55
	}));
	if (index === 0) emblem.rotation.y = Math.PI;
	if (index === 2) emblem.rotation.x = Math.PI / 2;
	return emblem;
}
/**
* ゲート上部の垂れ幕3枚。王冠・盾・カニ爪を左→右に並べ、順番は
* 見た目だけで示す(言葉の説明はしない)。
*/
function buildStage9CrestBanners(gateX, gateZ, order = STAGE9_CREST_ORDER) {
	order.forEach((crestIndex, index) => {
		const position = STAGE9_CREST_POSITIONS[crestIndex];
		const banner = new THREE.Group();
		const cloth = new THREE.Mesh(new THREE.PlaneGeometry(.95, 1.5), new THREE.MeshStandardMaterial({
			color: 2892856,
			roughness: .9,
			side: THREE.DoubleSide
		}));
		cloth.position.y = 3.1;
		const emblem = makeStage9Emblem(crestIndex, position?.color ?? 0xffffff, .35);
		emblem.position.set(0, 3.1, .08);
		banner.add(cloth, emblem);
		banner.position.set(gateX + (index - 1) * 1.6, 0, gateZ - .35);
		if (scene) scene.add(banner);
		stageDecorations.push(banner);
	});
}
function buildStage9Crests(positions = STAGE9_CREST_POSITIONS, sceneKind = "entry") {
	stage9Crests = [];
	stage9CrestPositions = positions;
	stage9CrestScene = sceneKind;
	const lit = stage9CrestLit(sceneKind);
	stage9CrestProgress = lit ? STAGE9_CREST_ORDER.length : 0;
	// 完了済みなら判定を再発動させない(入口の隠し宝箱は setupStage9 側で置き直す)
	stage9CrestChestSpawned = lit;
	stage9CrestHintUntil = 0;
	stage9CrestInteractUntil = 0;
	positions.forEach((position, index) => {
		if (!position) return;
		const mesh = new THREE.Group();
		const plate = new THREE.Mesh(new THREE.CylinderGeometry(.72, .84, .18, 6), new THREE.MeshStandardMaterial({
			color: 4933203,
			roughness: .8,
			metalness: .25
		}));
		plate.position.y = .12;
		const emblem = makeStage9Emblem(index, position.color);
		emblem.position.y = .48;
		mesh.add(plate, emblem);
		mesh.position.set(position.x, 0, position.z);
		if (scene) scene.add(mesh);
		stageDecorations.push(mesh);
		stage9Crests.push({
			mesh,
			plate,
			emblem,
			activated: lit,
			glowBlend: lit ? 1 : 0
		});
	});
}
function updateStage9CrestPuzzle(dt = .016) {
	if (currentStageNo !== 9 || currentMapMode !== "stage" || !stage9Crests.length) return;
	const stage9Keys = typeof keys !== "undefined" && keys || {};
	const stage9JustPressed = !!(stage9Keys["z"] || stage9Keys["enter"] || stage9Keys[" "]) && !stage9CrestInteractKeyWasDown;
	stage9CrestInteractKeyWasDown = !!(stage9Keys["z"] || stage9Keys["enter"] || stage9Keys[" "]);
	// 2026/12/16 修正(モーション点検ループ14): 紋章の色・発光が二値で跳んで
	// いた。順番判定・宝箱出現は即時のまま、表示だけ約0.3秒で寄せる。
	// 完成後・会話中も表示の寄せだけは進める(判定は下で止める)。
	{
		// 軽量化: 色オブジェクトは毎フレーム作らず、寄せ終わった紋章は触らない
		const step = Math.max(0, dt) / .3;
		for (const crest of stage9Crests) {
			const target = crest.activated ? 1 : 0;
			if (crest.glowBlend === target) continue;
			crest.glowBlend = target > crest.glowBlend ? Math.min(target, crest.glowBlend + step) : Math.max(target, crest.glowBlend - step);
			const k = crest.glowBlend * crest.glowBlend * (3 - 2 * crest.glowBlend);
			crest.plate.material.color.copy(STAGE9_CREST_OFF_COLOR).lerp(STAGE9_CREST_ON_COLOR, k);
			crest.emblem.material.emissiveIntensity = .08 + .72 * k;
		}
	}
	if (dialogueOpen || battleState) return;
	const now = performance.now();
	// 玉座前回廊の近道(一方通行で入口へ)。bossGateは場面に1つだけのため、
	// タケオへのゲートと競合しないよう近道は調べる判定で遷移する。
	if (stage9ShortcutActive) {
		const shortcutDist = Math.hypot(player.position.x - STAGE9_SHORTCUT_POS.x, player.position.z - STAGE9_SHORTCUT_POS.z);
		if (shortcutDist <= 2.2) {
			if (stage9JustPressed) {
				if (typeof window.consumeChestInteractPress === "function") window.consumeChestInteractPress();
				if (typeof pressedSwitchIds !== "undefined") pressedSwitchIds.add(STAGE9_SHORTCUT_ID);
				setupStage9();
				return;
			}
			if (now > stage9ShortcutHintUntil) {
				stage9ShortcutHintUntil = now + 2200;
				showToast(`近道。${interactPressLabel()} 入口へもどる`);
			}
		}
	}
	if (stage9CrestChestSpawned) return;
	for (let i = 0; i < stage9Crests.length; i++) {
		const crest = stage9Crests[i];
		const position = stage9CrestPositions[i];
		if (!crest || !position || crest.activated) continue;
		const distance = Math.hypot(player.position.x - position.x, player.position.z - position.z);
		if (distance > 2.2) continue;
		// 2026/12/14 修正(ステージ9・10最終点検): 宝箱・鳥居と同じく Space でも調べられるようにする
		if (stage9JustPressed && now > stage9CrestInteractUntil) {
			stage9CrestInteractUntil = now + 800;
			if (typeof window.consumeChestInteractPress === "function") window.consumeChestInteractPress();
			const result = calculateStage9CrestProgress(stage9CrestProgress, i, stage9CrestScene === "throne" ? STAGE9_THRONE_CREST_ORDER : STAGE9_CREST_ORDER);
			if (!result.correct) {
				stage9CrestProgress = 0;
				stage9Crests.forEach((item) => {
					item.activated = false;
				});
				showToast("紋章の光が消えた");
				return;
			}
			stage9CrestProgress = result.progress;
			crest.activated = true;
			if (result.complete) {
				stage9CrestChestSpawned = true;
				if (stage9CrestScene === "throne") {
					if (typeof pressedSwitchIds !== "undefined") pressedSwitchIds.add(STAGE9_THRONE_CRESTS_ID);
					if (stage9ThroneDoorHandle && typeof removeRemovableWallSegment === "function") {
						removeRemovableWallSegment(stage9ThroneDoorHandle);
						stage9ThroneDoorHandle = null;
					}
					showToast("玉座の扉が開いた");
				} else {
					if (typeof pressedSwitchIds !== "undefined") pressedSwitchIds.add(STAGE9_ENTRY_CRESTS_ID);
					spawnChest(-5.4, 7.2, false, "stage9-crest-cache", false, true);
					showToast("三つの紋章が共鳴した！ 入口に隠し宝箱が現れた");
					// 2026/12/11 追加(ユーザー決定): 紋章の由来を1行だけ添える
					if (typeof showDialogueOnce === "function") {
						showDialogueOnce("stage9-crest-done", [{
							name: "",
							text: "王冠・盾・カニ爪の紋章は、王と城と民を表す城のしるしだという。"
						}]);
					}
				}
			} else {
				showToast(`${position.label}の紋章が光った`);
			}
			return;
		}
		if (stage9JustPressed && typeof window.consumeChestInteractPress === "function") {
			window.consumeChestInteractPress();
		}
		if (now > stage9CrestHintUntil) {
			stage9CrestHintUntil = now + 2200;
			showToast(`${position.label}の紋章。${interactPressLabel()} 調べる`);
		}
		return;
	}
}
/**
* ステージ9の床をアリーナの大きさに合わせる (2026/12/11 追加、実機報告)。
* 汎用の setupMazeFloor は迷路グリッド(9x9)基準で47x47の市松床を敷くため、
* 20x20のアリーナでは床が壁の外へ大きくはみ出し、タイルの境目と壁の位置も
* 合っていなかった。タイルは2.0単位で刻み、壁の中心線(±10・±9・仕切り±2)が
* タイルの境目に来るよう床の範囲と繰り返しをそろえる。
*/
function fitStage9Floor(centerX, width, depth) {
	if (!mazeFloorMesh) return;
	mazeFloorMesh.geometry.dispose();
	mazeFloorMesh.geometry = new THREE.PlaneGeometry(width, depth);
	mazeFloorMesh.position.set(centerX, .01, 0);
	if (mazeFloorTexture) mazeFloorTexture.repeat.set(width / 2, depth / 2);
}
/** 決戦アリーナの壁・松明を組み立てる。入口だけはS字の城壁通路にする。 */
function buildStage9Arena(half, approach = false) {
	addWallSegment(0, -half, half * 2, WALL_THICKNESS);
	addWallSegment(0, half, half * 2, WALL_THICKNESS);
	addWallSegment(-half, 0, WALL_THICKNESS, half * 2);
	addWallSegment(half, 0, WALL_THICKNESS, half * 2);
	if (approach) {
		const openingWidth = half * .65;
		const partitionWidth = half * 2 - openingWidth;
		const turnX = half * .55;
		const firstGapWallCenter = -openingWidth / 2;
		const secondGapWallCenter = openingWidth / 2;
		// 2026/12/11 修正(実機報告): 仕切り壁は床タイルの境目(z=±2)に合わせ、
		// 高さは胸壁程度(1.7)に下げる。3.2のままだと、壁の北側に立つプレイヤーが
		// カメラから見て壁の上に立っているように見えていた。当たり判定は不変。
		const partitionZ = 2;
		const partitionHeight = 1.7;
		addWallSegment(firstGapWallCenter, partitionZ, partitionWidth, WALL_THICKNESS, partitionHeight);
		addWallSegment(secondGapWallCenter, -partitionZ, partitionWidth, WALL_THICKNESS, partitionHeight);
		addStage9RouteStripe(turnX / 2, half * .72, turnX, .18);
		addStage9RouteStripe(turnX, half * .36, .18, half * .72);
		addStage9RouteStripe(0, 0, turnX * 2, .18);
		addStage9RouteStripe(-turnX, -half * .36, .18, half * .72);
		addStage9RouteStripe(-turnX / 2, -half * .66, turnX, .18);
	}
	for (let i = 0; i < 6; i++) {
		const angle = i / 6 * Math.PI * 2;
		// 軽量化: 点光源は2本に1本だけ(ステージ13と同じ扱い)
		spawnTorch(Math.cos(angle) * half * .75, Math.sin(angle) * half * .75, undefined, i % 2 === 0);
	}
	// 装飾: 石柱・垂れ幕 (2026/08/13 追加。玉座の間らしい重厚さを出す)
	if (!approach && typeof scatterThroneRoomPillars === "function") scatterThroneRoomPillars(half);
}
/** ステージ9の入り口 (島から選ぶと必ずここから始まる) */
function setupStage9() {
	captureUsesLeft = MAX_CAPTURE_USES;
	setRaftVisual(false);
	currentStageNo = 9;
	currentMapMode = "stage";
	// 2026/12/14 修正(ステージ9・10最終点検): 手作りマップでグリッドが無いため、
	// 前の迷宮のミニマップが残らないよう明示的に隠す(ステージ10・12と同じ扱い)。
	if (typeof minimapWrapEl !== "undefined" && minimapWrapEl) minimapWrapEl.style.display = "none";
	if (typeof playBgm === "function") playBgm(getStageBgm(9));
	stage9MarkClearedGimmicks();
	withSeededRandom(890401, () => {
		clearStageObjects();
		window.onArenaEnemyCleared = null;
		stage9ShortcutActive = false;
		stage9ThroneDoorHandle = null;
		stage9CorridorDoorHandle = null;
		setupMazeFloor();
		setCastleAtmosphere();
		wallMat.color.setHex(5788264);
		mazeFloorMat.color.setHex(3808812);
		// 床はアリーナ+隠し部屋(x=16.25まで)を覆う範囲に合わせる
		fitStage9Floor(4, 28, 24);
		buildStage9Arena(10, true);
		buildStage9Crests(STAGE9_CREST_POSITIONS, "entry");
		buildStage9CrestBanners(0, -6);
		// 紋章完了済みで戻ってきた場合、未開封の隠し宝箱を置き直す(開封済みは出ない)
		if (stage9CrestLit("entry")) spawnChest(-5.4, 7.2, false, "stage9-crest-cache");
		// 2026/12/03 追加(dm): 隠し部屋。東の壁(10, 7)の1マス分をひび割れた壁に置き換える。
		// 部屋は壁の東側（中心 (14, 7)）。置き換える壁全体は中心 (10, 0)・長さ20（アリーナ half=10 の2倍）。
		if (typeof spawnHiddenRoomAtWall === "function") spawnHiddenRoomAtWall(9, 0, 10, 7, "z", "E", 14, 7, {
			cx: 10,
			cz: 0,
			length: 20
		});
		player.position.set(0, 0, 7);
		player.rotation.y = Math.PI;
		// 2026/12/14 修正(全ステージ点検): 3体目が南壁(z=10)の外(z=10.9)に出ていた。
		// 決戦アリーナ側と同じく壁の内側0.9で止め、重ならないよう横にもずらす。
		fieldPartyModels.forEach((m, i) => {
			m.position.set((i - 1) * .7, 0, Math.min(7 + 1.3 * (i + 1), 10 - .9));
		});
		spawnBossGate(0, -6, {
			kind: "stairs",
			bossAhead: true,
			label: "カニ衛兵隊長・壱が 立ちふさがる……！ すすみますか？",
			desc: "ここから先は、たおすまで もどれません",
			// 2027-01-01 kani指示「必須門は絶対廃止」: 紋章は任意。点灯しなくても進める。
			nextAction: () => setupStage9Arena(1)
		});
		if (typeof showDialogueOnce === "function") {
			showDialogueOnce("stage9-intro", [{
				name: "",
				text: "重々しい とびらの奥、玉座のまつ しろ。"
			}, {
				name: "",
				text: "ここは もう、食べ物のしまではない……"
			}]);
		}
	});
}
/**
* ステージ9の決戦アリーナ (n=1,2,3: カニ衛兵隊長 壱/弐/参、n=4: タケオ)。
* 敵を1体倒すと、onArenaEnemyClearedフック(battle-ui.js参照)経由で
* 次のゲートがこのアリーナの奥に出現する。
*/
function setupStage9Arena(n) {
	currentStageNo = 9;
	currentMapMode = "stage";
	if (typeof minimapWrapEl !== "undefined" && minimapWrapEl) minimapWrapEl.style.display = "none";
	if (typeof playBgm === "function") playBgm(getStageBgm(9));
	withSeededRandom(890401 + n, () => {
		clearStageObjects();
		stage9ShortcutActive = false;
		stage9ThroneDoorHandle = null;
		stage9CrestScene = null;
		setupMazeFloor();
		setCastleAtmosphere();
		wallMat.color.setHex(5788264);
		mazeFloorMat.color.setHex(3808812);
		fitStage9Floor(0, 22, 22);
		buildStage9Arena(STAGE9_ARENA_HALF);
		const startZ = STAGE9_ARENA_HALF - 2;
		player.position.set(0, 0, startZ);
		player.rotation.y = Math.PI;
		// 2026/12/03 修正(第1周QA): 追従2体目が南の壁の外(z=9.6/壁9)に出ていた。
		// 壁の内側 0.9 で止める(ステージ12の stage12PlaceFollowers と同じ考え方)。
		fieldPartyModels.forEach((m, i) => {
			m.position.set(0, 0, Math.min(startZ + 1.3 * (i + 1), STAGE9_ARENA_HALF - .9));
		});
		// 2026/12/03 追加(de): 仲良し2人組(えびフライ兵士＋ぎょうざ忍者)を1つ目のアリーナの脇に置く
		if (n === 1 && typeof spawnFriendlyPairAt === "function") spawnFriendlyPairAt(9, 0, -6, 4);
		// すべての衛兵隊長の前に、前の戦いの傷を癒やせるよう入り口にいやしのいずみを置く
		if (n >= 1) spawnHealSpot(0, startZ - 2);
		const enemyZ = -(STAGE9_ARENA_HALF - 2);
		let guardEnemy = null;
		if (n === 1) guardEnemy = spawnEnemy(0, enemyZ, [36], { standGuard: true });
		else if (n === 2) guardEnemy = spawnEnemy(0, enemyZ, [37], { standGuard: true });
		else if (n === 3) guardEnemy = spawnEnemy(0, enemyZ, [38], { standGuard: true });
		// 2026/12/11 追加(ユーザー決定): 衛兵3戦に短い会話を足す。壱は制止、
		// 弐は焦り、参は忠誠と不安、と段階を付け、「カニロードが操られている」
		// 伏線を少しずつ進める。戦闘の扱い(強さ・報酬・捕獲・逃走不可)は不変。
		if (n >= 1 && n <= 3 && typeof showDialogueOnce === "function") {
			const guardIntroLines = {
				1: [{
					name: "カニ衛兵隊長・壱",
					text: "止まれ。ここから先は 王の間だ。王の命により、誰も通さない。"
				}],
				2: [{
					name: "カニ衛兵隊長・弐",
					text: "壱が 倒れた……！？ ま、まさか。ここは 俺が 止める！"
				}],
				3: [{
					name: "カニ衛兵隊長・参",
					text: "王は 変わってしまった……それでも 俺は 王を守る。来い！"
				}]
			};
			// 2026/12/15 追加(同系統点検): アリーナの奥にいる衛兵の声だけが
			// 聞こえる形にならないよう、初回会話の間は主人公と衛兵が向かい合う
			// 構図で映す(誰も動かさない。戦闘・配置は不変)。
			const guardFlag = `stage9-guard${n}-intro`;
			if (guardEnemy && guardEnemy.mesh && !(typeof storyFlags !== "undefined" && storyFlags[guardFlag]) && typeof window.startBossDialogueStaging === "function") {
				window.startBossDialogueStaging({
					mesh: guardEnemy.mesh,
					name: guardIntroLines[n][0].name,
					height: typeof guardEnemy.labelHeight === "number" ? Math.max(1.5, guardEnemy.labelHeight - .5) : 3.1,
					span: 3.5,
					owned: false,
					bossX: guardEnemy.mesh.position.x,
					bossZ: guardEnemy.mesh.position.z,
					speakerNames: [guardIntroLines[n][0].name]
				});
			}
			showDialogueOnce(guardFlag, guardIntroLines[n].map((l) => ({ ...l })));
		}
		if (n === 4) {
			spawnTakeoEnemy(0, enemyZ);
			if (typeof showDialogueOnce === "function") {
				// 2026/12/15 追加(同系統点検): タケオの制止の会話も、本人が見える構図で映す
				const takeoEnemy = typeof enemies !== "undefined" && Array.isArray(enemies) ? enemies[enemies.length - 1] : null;
				if (takeoEnemy && takeoEnemy.mesh && !(typeof storyFlags !== "undefined" && storyFlags["stage9-takeo-warn"]) && typeof window.startBossDialogueStaging === "function") {
					window.startBossDialogueStaging({
						mesh: takeoEnemy.mesh,
						name: "タケオ",
						height: 1.8,
						span: 1.2,
						owned: false,
						bossX: takeoEnemy.mesh.position.x,
						bossZ: takeoEnemy.mesh.position.z,
						speakerNames: ["タケオ"]
					});
				}
				showDialogueOnce("stage9-takeo-warn", [{
					name: "タケオ",
					voice: "takeo_112",
					text: "……すまない。ここから先には 行かせられない。"
				}, {
					name: "タケオ",
					voice: "takeo_113",
					text: "力ずくでも、通してもらう……！"
				}]);
			}
		}
		// このアリーナの敵を倒したら、次のゲートを出す (2026/08/06 追加のフック機構)
		window.onArenaEnemyCleared = () => {
			if (n < 4) {
				// 2026/12/11 追加(ユーザー決定): 衛兵を倒した直後の一言をはさんでから
				// 次のゲートを出す。2回目以降は showDialogueOnce が即 onComplete を呼ぶ。
				const openNextGate = () => spawnStage9NextGate(n + 1);
				if (typeof showDialogueOnce === "function") {
					const guardWinLines = {
						1: [{
							name: "カニ衛兵隊長・壱",
							text: "ぐっ……王の命に、背くわけには……いかなかったんだ……"
						}],
						2: [{
							name: "カニ衛兵隊長・弐",
							text: "王は……前は こんな命令、しなかったのに……"
						}],
						3: [{
							name: "カニ衛兵隊長・参",
							text: "王を……止めてくれ。あの方は、もう 自分じゃない……"
						}]
					};
					showDialogueOnce(`stage9-guard${n}-win`, guardWinLines[n].map((l) => ({ ...l })), openNextGate);
				} else {
					openNextGate();
				}
			} else {
				// タケオを撃破 → 短い会話をはさんでから、本物のボスゲート(カニロード)を出す
				const openFinalGate = () => {
					spawnBossGate(0, -(STAGE9_ARENA_HALF - 3), {
						label: "カニロードが 待ちうけている……！ すすみますか？",
						desc: "この先に入ると、たおすまで もどれません"
					});
				};
				if (typeof showDialogueOnce === "function") {
					showDialogueOnce("stage9-takeo-join", [{
						name: "タケオ",
						voice: "takeo_114",
						text: "……ぐっ。頭が、すこし はっきりした気がする。"
					}, {
						name: "タケオ",
						voice: "takeo_115",
						text: "おれも 連れて行ってくれ。カニロードは、おれが 止める。"
					}], openFinalGate);
				} else {
					openFinalGate();
				}
			}
		};
	});
}
/** 回廊シーン共通の下ごしらえ(外壁・床・雰囲気・開始位置) */
function setupStage9CorridorBase(seed, halfX, halfZ, startZ) {
	stage9MarkClearedGimmicks();
	withSeededRandom(seed, () => {
		clearStageObjects();
		// 回廊遷移はゲートのnextAction経由。アリーナ用フックはここでは無効にする
		window.onArenaEnemyCleared = null;
		stage9ShortcutActive = false;
		stage9ThroneDoorHandle = null;
		stage9CorridorDoorHandle = null;
		stage9CrestScene = null;
		setupMazeFloor();
		setCastleAtmosphere();
		wallMat.color.setHex(5788264);
		mazeFloorMat.color.setHex(3808812);
		fitStage9Floor(0, (halfX + 1) * 2, (halfZ + 1) * 2);
		addWallSegment(0, -halfZ, halfX * 2, WALL_THICKNESS);
		addWallSegment(0, halfZ, halfX * 2, WALL_THICKNESS);
		addWallSegment(-halfX, 0, WALL_THICKNESS, halfZ * 2);
		addWallSegment(halfX, 0, WALL_THICKNESS, halfZ * 2);
		player.position.set(0, 0, startZ);
		player.rotation.y = Math.PI;
		fieldPartyModels.forEach((m, i) => {
			m.position.set(0, 0, Math.min(startZ + 1.3 * (i + 1), halfZ - .9));
		});
	});
}
/**
* 大刷新B: 壱→弐「東西回廊」。中央の扉は東西の小部屋の奥にある
* 衛兵像2体を調べると開く(2026/12/29 kani指摘「スイッチ多すぎない？」
* で床スイッチから城らしい調べ物へ変更。完了記録のIDは旧スイッチの
* ものを維持し、旧セーブの押下記録がそのまま調べ済みとして通る)。
* 説明は出さず、像の色と脇の松明の色をそろえるだけにする。
* 西翼に宝箱1つ、東翼に回復。雑魚戦は足さない。
*/
function setupStage9Corridor() {
	currentStageNo = 9;
	currentMapMode = "stage";
	if (typeof minimapWrapEl !== "undefined" && minimapWrapEl) minimapWrapEl.style.display = "none";
	if (typeof playBgm === "function") playBgm(getStageBgm(9));
	setupStage9CorridorBase(890411, 13, 8, 6);
	withSeededRandom(890412, () => {
		// 東西の仕切り(x=±3)。南寄り(z=3〜5)だけ開けて小部屋へ入れる
		[-3, 3].forEach((x) => {
			addWallSegment(x, -2.5, WALL_THICKNESS, 11);
			addWallSegment(x, 6.5, WALL_THICKNESS, 3);
		});
		// 中央の扉(z=-3)。真ん中だけ取り外し壁で、衛兵像2体を調べると開く。
		// 両方調べ済み(旧セーブの押下記録・クリア済み再訪含む)なら扉自体を置かない
		addWallSegment(-2, -3, 2, WALL_THICKNESS);
		addWallSegment(2, -3, 2, WALL_THICKNESS);
		// 2027-01-01 kani指示「必須門は絶対廃止」: 中央扉の壁は置かない。衛兵像は任意。
		spawnTorch(-1.7, -2.1, undefined, false);
		spawnTorch(1.7, -2.1, undefined, false);
		spawnTorch(-10.5, 6.5, undefined, false);
		spawnTorch(10.5, 6.5, undefined, false);
		// 両翼の奥の衛兵像。像の色と脇の松明の色をそろえて目印にする
		const spawnStatue = (x, id, colorHex) => {
			const secret = spawnCrackedSecret(x, -5.5, {
				id,
				kind: "stone",
				soundText: "……石像のほうで かすかに軋む音がした",
				nearText: "衛兵像を調べる",
				onOpen: () => {
					if (typeof pressedSwitchIds !== "undefined") pressedSwitchIds.add(id);
					if (stage9CorridorStatueDone(STAGE9_CORRIDOR_STATUE_W_ID) && stage9CorridorStatueDone(STAGE9_CORRIDOR_STATUE_E_ID) && stage9CorridorDoorHandle && typeof removeRemovableWallSegment === "function") {
						removeRemovableWallSegment(stage9CorridorDoorHandle);
						stage9CorridorDoorHandle = null;
						showToast("どこかで 重い扉が開く音がした");
					} else {
						showToast("衛兵像が ゆっくり沈んだ");
					}
				}
			});
			secret.mesh.traverse((o) => {
				if (o.isMesh && o.material && o.material.color) o.material.color.setHex(colorHex);
				o.castShadow = false;
			});
			// 旧セーブ互換: pressedSwitchIds側だけ記録がある像は調べ済みの姿にし、
			// storyFlags側だけある像は完了記録へ寄せて、どちらでも詰まらないようにする
			if (secret.opened) {
				if (typeof pressedSwitchIds !== "undefined") pressedSwitchIds.add(id);
			} else if (stage9SwitchPressed(id)) {
				secret.opened = true;
				if (typeof storyFlags !== "undefined") storyFlags[id] = true;
				if (typeof applyCrackedSecretOpenedVisual === "function") {
					applyCrackedSecretOpenedVisual(secret);
				}
			}
			spawnTorch(x + (x < 0 ? 1.3 : -1.3), -5.5, colorHex, false);
		};
		spawnStatue(-10.5, STAGE9_CORRIDOR_STATUE_W_ID, 0xe98272);
		spawnStatue(10.5, STAGE9_CORRIDOR_STATUE_E_ID, 7518696);
		spawnChest(-10.5, 0, false, "stage9-corridor-cache");
		spawnHealSpot(10.5, 0);
		spawnBossGate(0, -6, {
			kind: "stairs",
			bossAhead: true,
			label: "カニ衛兵隊長・弐が 立ちふさがる……！ すすみますか？",
			desc: "ここから先は、たおすまで もどれません",
			nextAction: () => setupStage9Arena(2)
		});
	});
}
/**
* 大刷新C: 参→タケオ「玉座前回廊」。入口と同じ順番の紋章台座3つで
* 玉座扉が開く。脇には入口へ一方通行の近道を置く。
*/
function setupStage9ThroneCorridor() {
	currentStageNo = 9;
	currentMapMode = "stage";
	if (typeof minimapWrapEl !== "undefined" && minimapWrapEl) minimapWrapEl.style.display = "none";
	if (typeof playBgm === "function") playBgm(getStageBgm(9));
	setupStage9CorridorBase(890421, 8, 8, 6.5);
	withSeededRandom(890422, () => {
		// 玉座扉(z=-3)。真ん中だけ取り外し壁で、紋章3点灯で開く
		addWallSegment(-4.5, -3, 7, WALL_THICKNESS);
		addWallSegment(4.5, -3, 7, WALL_THICKNESS);
		// 2027-01-01 kani指示「必須門は絶対廃止」: 玉座扉の壁は置かない。紋章は任意。
		buildStage9Crests(STAGE9_THRONE_CREST_POSITIONS, "throne");
		buildStage9CrestBanners(0, -3, STAGE9_THRONE_CREST_ORDER);
		spawnTorch(-1.7, -2.1, undefined, false);
		spawnTorch(1.7, -2.1, undefined, false);
		spawnHealSpot(0, 5.5);
		// 近道(入口へ一方通行)。見た目は階段ゲート、判定は調べる操作
		if (typeof buildBossGate === "function") {
			const shortcutMesh = buildBossGate("stairs");
			shortcutMesh.position.set(STAGE9_SHORTCUT_POS.x, 0, STAGE9_SHORTCUT_POS.z);
			if (scene) scene.add(shortcutMesh);
			stageDecorations.push(shortcutMesh);
		}
		stage9ShortcutActive = true;
		stage9ShortcutHintUntil = 0;
		spawnBossGate(0, -6, {
			kind: "stairs",
			bossAhead: true,
			label: "タケオが 立ちふさがる……！ すすみますか？",
			desc: "ここから先は、たおすまで もどれません",
			nextAction: () => setupStage9Arena(4)
		});
	});
}
/**
* 2026/12/30 計測監査対応: 弐→参「衛兵詰所回廊」。仕切り壁の開口が
* 左右交互になる蛇行回廊で、途中の帯に城の騎士(通常敵)2体と
* 回復・宝箱を置く。スイッチは使わず、点光源なし松明のみ。
* クリア済み再訪では敵を置かず、蛇行だけが残る(近道は玉座前にある)。
*/
function setupStage9GuardCorridor() {
	currentStageNo = 9;
	currentMapMode = "stage";
	if (typeof minimapWrapEl !== "undefined" && minimapWrapEl) minimapWrapEl.style.display = "none";
	if (typeof playBgm === "function") playBgm(getStageBgm(9));
	setupStage9CorridorBase(890431, 12, 10, 8);
	withSeededRandom(890432, () => {
		// 仕切り壁(z=7は東端、z=4は西端、z=0は東端、z=-4は西端だけ開ける)。
		// 2026/12/30 回避下振れ対策: 開口を幅4→2へ狭め、開口中央に
		// 見張りの騎士を置く。通り抜けるには接触距離(1.6)内へ必ず入る。
		// 北帯は高さ6あり引き付けて北側を回る安い回避ができたため、
		// z=7にも仕切りを足し、西開口への接近を高さ3の狭い帯経由にした
		// (東開口と同じ形。壁1枚のみで粒子・点光源・毎フレーム処理は不変)。
		addWallSegment(-1, 7, 22, WALL_THICKNESS);
		addWallSegment(1, 4, 22, WALL_THICKNESS);
		addWallSegment(-1, 0, 22, WALL_THICKNESS);
		addWallSegment(1, -4, 22, WALL_THICKNESS);
		spawnTorch(-10.5, 6, undefined, false);
		spawnTorch(10.5, 2, undefined, false);
		spawnTorch(-10.5, -2, undefined, false);
		spawnTorch(10.5, -6, undefined, false);
		spawnHealSpot(-10.5, 8);
		spawnChest(10.5, -8, false, "stage9-guard-corridor-cache");
		if (!stage9Cleared()) {
			// 城の騎士(くいしんぼうバゲット/プレッツェルの騎士)。通常戦2回。
			// 帯の中央ではなく開口中央の見張り配置にし、来る方向を向かせる。
			// 徘徊で開口を離れないよう、到着までの間は持ち場に留まる
			// (wanderTarget=持ち場・wanderTimer長め。毎フレーム処理は増えない)。
			const guards = [[
				-11,
				4,
				Math.PI / 2
			], [
				11,
				0,
				-Math.PI / 2
			]];
			for (const [gx, gz, rotY] of guards) {
				const guard = spawnEnemy(gx, gz, [33, 34]);
				if (guard) {
					guard.mesh.rotation.y = rotY;
					guard.visionRange = 11;
					guard.chaseSpeedMult = Math.max(guard.chaseSpeedMult || 1, 1.3);
					guard.wanderTimer = 60;
					if (guard.wanderTarget) guard.wanderTarget.set(gx, 0, gz);
				}
			}
		}
		spawnBossGate(0, -8, {
			kind: "stairs",
			bossAhead: true,
			label: "カニ衛兵隊長・参が 立ちふさがる……！ すすみますか？",
			desc: "ここから先は、たおすまで もどれません",
			nextAction: () => setupStage9Arena(3)
		});
	});
}
/** アリーナの敵を倒した後、次の相手へのゲートをこの部屋の奥に出す */
function spawnStage9NextGate(next) {
	// 大刷新B/C/D: 壱の後は東西回廊、弐の後は衛兵詰所回廊、参の後は玉座前回廊
	const corridors = {
		2: {
			label: "東西回廊へ すすみますか？",
			action: () => setupStage9Corridor()
		},
		3: {
			label: "衛兵詰所回廊へ すすみますか？",
			action: () => setupStage9GuardCorridor()
		},
		4: {
			label: "玉座前回廊へ すすみますか？",
			action: () => setupStage9ThroneCorridor()
		}
	};
	const corridor = corridors[next];
	spawnBossGate(0, -(STAGE9_ARENA_HALF - 3), {
		kind: "stairs",
		label: corridor.label,
		desc: "ここから先は、たおすまで もどれません",
		nextAction: corridor.action
	});
}
// 2026/09/24 修正(バグ): island-stage.ts が window['setupStage'+no] で動的に関数を引くため、
// const宣言ではwindowに自動で乗らない。Stage1〜8と同様にここで明示的に公開する。
window.setupStage9 = setupStage9;
window.updateStage9CrestPuzzle = updateStage9CrestPuzzle;
