/* =========================================================
maze-stage13.js — ステージ13: スイートポテトの記憶
2026/08/17 新規追加

スイートポテトが自分の過去と向き合う、夕焼け色の記憶の島。
村→一本道に近い迷宮→記憶喰らいの祭壇という、物語を追いやすい構成にする。
========================================================= */
const STAGE13_VILLAGE_SEED = 1300100;
const STAGE13_F1_SEED = 1300200;
const STAGE13_BOSS_SEED = 1300300;
const STAGE13_BOSS_TYPE_IDX = 42;
function setSweetPotatoStageGuide(text) {
	const el = document.getElementById("stage-guide-hint");
	if (!el) return;
	el.textContent = text;
	el.style.display = "block";
}
function setSweetPotatoMemoryAtmosphere() {
	scene.fog.color.setHex(3284010);
	scene.fog.near = 7;
	scene.fog.far = 26;
	scene.background.setHex(1970208);
	// 2026/12/05 底上げ: 床色が暗く光の合計も 1.04 と低く、フィールドの実効の暗さが
	// 最暗級だった。夕焼けの記憶という色味はそのままに、光だけ引き上げた(合計 1.04→1.20)。
	hemi.intensity = .78;
	sun.intensity = .42;
}
function stage13EnemyIndices(names) {
	return names.map((name) => ENEMY_TYPES.findIndex((t) => t.name === name)).filter((i) => i >= 0);
}
function decorateStage13Village(startX, startZ, half) {
	// 店では見せないスイートポテトの「故郷」らしく、焼きいも屋台と夕焼け色の灯りを置く。
	[
		[-3.8, -1.8],
		[3.8, -1.6],
		[-4.4, 2.3],
		[4.3, 2.1]
	].forEach(([x, z], i) => {
		const lamp = buildLamppost();
		lamp.position.set(x, 0, z);
		lamp.scale.setScalar(.85 + i % 2 * .08);
		scene.add(lamp);
		stageDecorations.push(lamp);
	});
	const sign = buildFallenLogProp(5908508, 0xb86d42);
	sign.position.set(-2.4, 0, -2.6);
	sign.rotation.y = Math.PI * .5;
	scene.add(sign);
	stageDecorations.push(sign);
	const mush = buildGlowMushroomClusterProp(0xf08a63);
	mush.position.set(2.5, 0, -2.4);
	scene.add(mush);
	stageDecorations.push(mush);
}
function setupStage13() {
	captureUsesLeft = MAX_CAPTURE_USES;
	setRaftVisual(false);
	setSweetPotatoStageGuide("スイートポテトの記憶：奥の門を目指そう");
	setupStageVillage(13, {
		atmosphereFn: setSweetPotatoMemoryAtmosphere,
		wallColor: 5908528,
		floorColor: 2955296,
		// 2026/08/17 修正: 村エリアはダンジョン探索と同じ曲だと無機質なので、村専用BGMに変更
		bgm: BGM_PATHS.village,
		seed: STAGE13_VILLAGE_SEED,
		decorateFn: decorateStage13Village,
		enterDungeon: setupStage13Floor1
	});
	if (typeof showDialogueOnce === "function" && typeof STORY !== "undefined" && STORY.stage13Intro) {
		showDialogueOnce("stage13Intro", STORY.stage13Intro);
	}
}
function setupStage13Floor1() {
	currentStageNo = 13;
	currentMapMode = "stage";
	setSweetPotatoStageGuide("記憶の回廊：光る道をたどって祭壇へ");
	if (typeof playBgm === "function") playBgm(getStageBgm(13));
	withSeededRandom(STAGE13_F1_SEED, () => {
		clearStageObjects();
		const stageMazeSize = applyStageMazeSize(13);
		setupMazeFloor();
		setSweetPotatoMemoryAtmosphere();
		wallMat.color.setHex(4859701);
		mazeFloorMat.color.setHex(2167581);
		// 2026/09/09 修正(ダンジョン探索刷新 Phase2): 以前は生のMAZE_COLS/MAZE_ROWS
		// (config.tsのconst、常に9)を直接参照していたため、applyStageMazeSize(13)で
		// window.MAZE_COLS/MAZE_ROWSを7に変えても実際には反映されていなかった。
		// 他ステージと同じくwindow経由で読み直す方式に統一する。
		const cols = typeof window.MAZE_COLS === "number" ? window.MAZE_COLS : MAZE_COLS;
		const rows = typeof window.MAZE_ROWS === "number" ? window.MAZE_ROWS : MAZE_ROWS;
		const grid = generateMaze(cols, rows, { roomCount: stageMazeSize.roomCount });
		braidMaze(grid, cols, rows);
		const bossCell = findFarthestCell(grid, cols, rows);
		resetExploration(grid, "ステージ13 （記憶の回廊）", 0, 0, [bossCell]);
		for (let r = 0; r < rows; r++) {
			for (let c = 0; c < cols; c++) {
				const cell = grid[r][c];
				const x = cellToWorldX(c), z = cellToWorldZ(r);
				if (cell.walls.N) addWallSegment(x, z - CELL / 2, CELL, WALL_THICKNESS);
				if (cell.walls.S) addWallSegment(x, z + CELL / 2, CELL, WALL_THICKNESS);
				if (cell.walls.E) addWallSegment(x + CELL / 2, z, WALL_THICKNESS, CELL);
				if (cell.walls.W) addWallSegment(x - CELL / 2, z, WALL_THICKNESS, CELL);
			}
		}
		const startX = cellToWorldX(0), startZ = cellToWorldZ(0);
		player.position.set(startX, 0, startZ);
		player.rotation.y = 0;
		// 2026/12/04 修正(全面点検): 開始セルは北端の行で、北へ並べると2体目以降が壁の外に出ていた。壁の内側で止め、横にずらして重なりも避ける(ステージ12の前例と同じ考え方)。
		fieldPartyModels.forEach((m, i) => m.position.set(startX + (i - 1) * .7, 0, Math.max(startZ - 1.3 * (i + 1), startZ - 1.1)));
		// 2026/12/05 変更(敵カーブ監査): 序盤組(大福おばけ・いちごタルト姫)を外し、
		// ステージ8帯のパン種族にそろえた(config.ts の STAGE_MOB_TYPE_IDX[13] と一致させること)。
		const pool = stage13EnemyIndices([
			"メロンパンぼうや",
			"あんぱん地蔵",
			"くいしんぼうバゲット",
			"プレッツェルの騎士"
		]);
		const used = new Set([`0,0`, `${bossCell.r},${bossCell.c}`]);
		let spawned = 0, guard = 0;
		while (spawned < 8 && guard++ < 500) {
			const r = Math.floor(Math.random() * rows);
			const c = Math.floor(Math.random() * cols);
			const key = `${r},${c}`;
			if (used.has(key) || !pool.length) continue;
			used.add(key);
			spawnEnemy(cellToWorldX(c), cellToWorldZ(r), pool);
			spawned++;
		}
		// 2026/12/03 追加(de): 仲良し2人組(いちごタルト姫＋プレッツェルの騎士)を行き止まりに置く
		if (typeof spawnStageMonsterDialogues === "function") {
			spawnStageMonsterDialogues(13, grid, cols, rows, used);
		}
		spawnBossGate(cellToWorldX(bossCell.c), cellToWorldZ(bossCell.r), {
			label: "記憶の祭壇へ すすみますか？",
			desc: "スイートポテトの過去と向き合う場所だ",
			nextAction: setupStage13BossArena
		});
		const healCell = findNearbyFreeCell(bossCell.r, bossCell.c, used);
		if (healCell) spawnHealSpot(cellToWorldX(healCell.c), cellToWorldZ(healCell.r));
		// 記憶の回廊の脇道に、スイートポテトの思い出をしまった隠し箱を1つ置く。
		// ボス直行の最短ルートには置かず、通常の寄り道探索で見つかる位置にする。
		let memoryGuard = 0;
		while (memoryGuard++ < 500) {
			const r = Math.floor(Math.random() * rows);
			const c = Math.floor(Math.random() * cols);
			const key = `${r},${c}`;
			if (used.has(key) || r === 0 && c === 0 || r === bossCell.r && c === bossCell.c) continue;
			used.add(key);
			placeHiddenStageSecret(cellToWorldX(c), cellToWorldZ(r), {
				kind: "chest",
				id: `stage13-memory-${r}-${c}`,
				message: "焼きいもの香りがする 思い出の箱をみつけた！"
			});
			break;
		}
		scatterMazeDecorations(grid, cols, rows, () => Math.random() < .6 ? buildGlowMushroomClusterProp(0xd86a80) : buildRockClusterProp(5718098), {
			density: .25,
			excludeCells: [{
				r: 0,
				c: 0
			}, bossCell]
		});
		for (let i = 0; i < 12; i++) {
			const r = Math.floor(Math.random() * rows);
			const c = Math.floor(Math.random() * cols);
			spawnTorch(cellToWorldX(c) + decorJitterAxis(grid, r, c, "x", 1, .2), cellToWorldZ(r) + decorJitterAxis(grid, r, c, "z", 1, .2));
		}
		// 2026/12/03 追加(dm): 隠し部屋（ひび割れた壁の後ろの小さな部屋）
		if (typeof spawnHiddenRoomForGridStage === "function") spawnHiddenRoomForGridStage(13, 0);
	});
	if (typeof showDialogueOnce === "function" && typeof STORY !== "undefined" && STORY.stage13FloorIntro) {
		scopedStoryTimeout(() => showDialogueOnce("stage13FloorIntro", STORY.stage13FloorIntro, () => {
			if (typeof STORY.stage13Midpoint === "undefined") return;
			scopedStoryTimeout(() => showDialogueOnce("stage13Midpoint", STORY.stage13Midpoint), 350);
		}), 400);
	}
}
function setupStage13BossArena() {
	currentStageNo = 13;
	currentMapMode = "bossArena";
	if (typeof playBgm === "function") playBgm(getBossBgm(13));
	withSeededRandom(STAGE13_BOSS_SEED, () => {
		clearStageObjects();
		applyStageMazeSize(13);
		setupMazeFloor();
		setSweetPotatoMemoryAtmosphere();
		scene.fog.far = 26;
		wallMat.color.setHex(3480106);
		mazeFloorMat.color.setHex(1576216);
		if (minimapWrapEl) minimapWrapEl.style.display = "none";
		const half = 12;
		addWallSegment(0, -half, half * 2, WALL_THICKNESS);
		addWallSegment(0, half, half * 2, WALL_THICKNESS);
		addWallSegment(-half, 0, WALL_THICKNESS, half * 2);
		addWallSegment(half, 0, WALL_THICKNESS, half * 2);
		for (let i = 0; i < 8; i++) {
			const a = i / 8 * Math.PI * 2;
			spawnTorch(Math.cos(a) * 8.5, Math.sin(a) * 8.5);
			const mush = buildGlowMushroomClusterProp(0xe16b91);
			mush.position.set(Math.cos(a) * 6.5, 0, Math.sin(a) * 6.5);
			scene.add(mush);
			stageDecorations.push(mush);
		}
		player.position.set(0, 0, 7);
		player.rotation.y = Math.PI;
		fieldPartyModels.forEach((m, i) => m.position.set(0, 0, 7 + 1.3 * (i + 1)));
		spawnHealSpot(0, 4);
		spawnBoss(0, -5, STAGE13_BOSS_TYPE_IDX);
		setSweetPotatoStageGuide("記憶の祭壇：スイートポテトと力を合わせよう");
	});
}
// 2026/09/24 修正(バグ): island-stage.ts が window['setupStage'+no] で動的に関数を引くため、
// Stage1〜8と同様にここで明示的に公開する。
// setupStage13Floor1 も maze-generate.ts の reloadCurrentStage が
// window['setupStage13Floor1'] として探すため、あわせて公開する。
window.setupStage13 = setupStage13;
window.setupStage13Floor1 = setupStage13Floor1;
