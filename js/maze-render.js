const MAZE_VISUAL_THEMES = {
	1: {
		name: "おかしのしま",
		wall: "#efb9a2",
		floor: "#d99a61",
		mortar: "#8b5146",
		shade: "#c98270",
		light: "#ffe1bc",
		accent: "#fff0d4",
		pattern: "pastry",
		wallShape: "frosting"
	},
	2: {
		name: "わがしのしま",
		wall: "#73b866",
		floor: "#4d8c57",
		mortar: "#315b3c",
		shade: "#548d50",
		light: "#a9db7c",
		accent: "#e5c27b",
		pattern: "moss",
		wallShape: "bamboo"
	},
	3: {
		name: "フルーツパーラー",
		wall: "#f0c35c",
		floor: "#e58a4d",
		mortar: "#9e533d",
		shade: "#d89347",
		light: "#ffe28a",
		accent: "#ee6d73",
		pattern: "sand",
		wallShape: "dune"
	},
	4: {
		name: "カニ軍団のしま",
		wall: "#55b8cb",
		floor: "#287f9e",
		mortar: "#20566e",
		shade: "#398ba4",
		light: "#a6e5df",
		accent: "#ff8b67",
		pattern: "wave",
		wallShape: "coral"
	},
	5: {
		name: "海の精霊のしま",
		wall: "#a5e3eb",
		floor: "#648ac4",
		mortar: "#405b96",
		shade: "#80bdd7",
		light: "#e0ffff",
		accent: "#c4aaff",
		pattern: "ice",
		wallShape: "ice-spire"
	},
	6: {
		name: "魚介のしま",
		wall: "#d9a968",
		floor: "#4b9b9d",
		mortar: "#37686c",
		shade: "#b67c4d",
		light: "#f5d795",
		accent: "#d7f0c2",
		pattern: "shell",
		wallShape: "shell-ridge"
	},
	7: {
		name: "やきもののしま",
		wall: "#d76b42",
		floor: "#873e32",
		mortar: "#542d2b",
		shade: "#a84a37",
		light: "#ffb35d",
		accent: "#ffe084",
		pattern: "ember",
		wallShape: "flame"
	},
	8: {
		name: "パンのしま",
		wall: "#efc77a",
		floor: "#cf9050",
		mortar: "#96603e",
		shade: "#d5a35b",
		light: "#fff0b2",
		accent: "#e88e9c",
		pattern: "pastry",
		wallShape: "bread"
	},
	9: {
		name: "カニのおしろ",
		wall: "#9b91bd",
		floor: "#685a86",
		mortar: "#433d67",
		shade: "#756997",
		light: "#d7c9f0",
		accent: "#e9a1a2",
		pattern: "royal",
		wallShape: "battlement"
	},
	10: {
		name: "祭壇のま",
		wall: "#8d72af",
		floor: "#51467d",
		mortar: "#332c58",
		shade: "#69558e",
		light: "#c4a4e8",
		accent: "#f2b5d5",
		pattern: "shrine",
		wallShape: "shrine-roof"
	},
	11: {
		name: "深淵のしま",
		wall: "#7656a0",
		floor: "#334f82",
		mortar: "#282a58",
		shade: "#493b7b",
		light: "#9f8be0",
		accent: "#66d5d1",
		pattern: "crystal",
		wallShape: "crystal"
	},
	12: {
		name: "森のしま",
		wall: "#79ad5b",
		floor: "#527b43",
		mortar: "#344d36",
		shade: "#5e8c48",
		light: "#c2d979",
		accent: "#edc66b",
		pattern: "moss",
		wallShape: "canopy"
	},
	13: {
		name: "ベリーのしま",
		wall: "#c27691",
		floor: "#785171",
		mortar: "#51394f",
		shade: "#995b78",
		light: "#f2b1ad",
		accent: "#f4d18c",
		pattern: "berry",
		wallShape: "berry-arch"
	},
	101: {
		name: "カビた難破船",
		wall: "#55736a",
		floor: "#183b3c",
		mortar: "#172c30",
		shade: "#35544e",
		light: "#87a79a",
		accent: "#5be0b8",
		pattern: "wreck",
		wallShape: "ship-hull"
	},
	102: {
		name: "忘れられた倉庫",
		wall: "#a18a62",
		floor: "#584a36",
		mortar: "#382f26",
		shade: "#776243",
		light: "#cbb27b",
		accent: "#ec513e",
		pattern: "warehouse",
		wallShape: "storage-rack"
	},
	103: {
		name: "おかし工房の市場",
		wall: "#f0a74e",
		floor: "#8a492e",
		mortar: "#532d26",
		shade: "#c56c3a",
		light: "#ffd47c",
		accent: "#76bc65",
		pattern: "market",
		wallShape: "oven-arch"
	},
	104: {
		name: "星くず宇宙ステーション",
		wall: "#42658d",
		floor: "#111d3b",
		mortar: "#10152e",
		shade: "#263d6e",
		light: "#80b9df",
		accent: "#f4dc77",
		pattern: "space",
		wallShape: "orbit"
	},
	105: {
		name: "魚のうらみ",
		wall: "#3f7f9e",
		floor: "#1e4a5e",
		mortar: "#17384a",
		shade: "#2c637c",
		light: "#9fd8e8",
		accent: "#ffb35d",
		pattern: "wave",
		wallShape: "bone-ridge"
	}
};
const wallMat = new THREE.MeshStandardMaterial({
	color: 0xffffff,
	flatShading: true,
	roughness: 1
});
/* ---------------------------------------------------------
苔むした石だたみ風テクスチャ (プロシージャル生成・外部画像なし)
--------------------------------------------------------- */
function createStoneTexture(theme, wall) {
	const size = 256;
	const cvs = document.createElement("canvas");
	cvs.width = size;
	cvs.height = size;
	const ctx = cvs.getContext("2d");
	if (!ctx) return null;
	const base = wall ? theme.wall : theme.floor;
	const tileW = wall ? 48 : 40;
	const tileH = wall ? 32 : 40;
	ctx.fillStyle = theme.mortar;
	ctx.fillRect(0, 0, size, size);
	const hash = (x, y) => {
		const n = Math.sin((x + 1) * 127.1 + (y + 3) * 311.7) * 43758.5453;
		return n - Math.floor(n);
	};
	for (let y = 0; y < size; y += tileH) {
		const row = Math.floor(y / tileH);
		const offset = wall && row % 2 ? tileW / 2 : 0;
		for (let x = -tileW; x < size + tileW; x += tileW) {
			const col = Math.floor((x + offset) / tileW);
			const left = x + offset + 2;
			const top = y + 2;
			const width = tileW - 4;
			const height = tileH - 4;
			const variation = hash(col, row);
			ctx.fillStyle = variation > .72 ? theme.light : variation < .22 ? theme.shade : base;
			ctx.fillRect(left, top, width, height);
			ctx.fillStyle = "rgba(255,255,255,0.16)";
			ctx.fillRect(left, top, width, Math.max(2, tileH * .08));
			ctx.fillStyle = "rgba(0,0,0,0.13)";
			ctx.fillRect(left, top + height - 3, width, 3);
			if (hash(col + 11, row + 7) > .83) {
				ctx.fillStyle = theme.accent;
				if (theme.pattern === "wave") {
					ctx.globalAlpha = .48;
					ctx.beginPath();
					ctx.arc(left + width / 2, top + height / 2, Math.min(width, height) * .24, .15, Math.PI - .15);
					ctx.lineWidth = 3;
					ctx.stroke();
					ctx.globalAlpha = 1;
				} else if (theme.pattern === "ice" || theme.pattern === "crystal") {
					ctx.globalAlpha = .5;
					ctx.beginPath();
					ctx.moveTo(left + width * .5, top + height * .24);
					ctx.lineTo(left + width * .7, top + height * .5);
					ctx.lineTo(left + width * .5, top + height * .76);
					ctx.lineTo(left + width * .3, top + height * .5);
					ctx.closePath();
					ctx.fill();
					ctx.globalAlpha = 1;
				} else if (theme.pattern === "moss" || theme.pattern === "berry") {
					ctx.globalAlpha = .5;
					ctx.beginPath();
					ctx.arc(left + width * (.25 + hash(col, row + 19) * .5), top + height * .58, Math.min(width, height) * .12, 0, Math.PI * 2);
					ctx.fill();
					ctx.globalAlpha = 1;
				} else if (theme.pattern === "wreck") {
					ctx.globalAlpha = .62;
					ctx.fillRect(left + width * .08, top + height * .42, width * .84, 2);
					ctx.fillRect(left + width * .2, top + height * .64, width * .6, 1);
					ctx.globalAlpha = 1;
				} else if (theme.pattern === "warehouse") {
					ctx.globalAlpha = .8;
					ctx.fillRect(left + width * .58, top + height * .18, width * .3, height * .32);
					ctx.globalAlpha = 1;
				} else if (theme.pattern === "market") {
					ctx.globalAlpha = .58;
					ctx.beginPath();
					ctx.arc(left + width * .5, top + height * .5, Math.min(width, height) * .2, 0, Math.PI * 2);
					ctx.fill();
					ctx.globalAlpha = 1;
				} else if (theme.pattern === "space") {
					ctx.globalAlpha = .8;
					ctx.fillRect(left + width * .47, top + height * .28, 2, 2);
					ctx.fillRect(left + width * .26, top + height * .55, 1, 1);
					ctx.fillRect(left + width * .72, top + height * .7, 1, 1);
					ctx.globalAlpha = 1;
				} else {
					ctx.globalAlpha = .45;
					ctx.fillRect(left + width * .3, top + height * .35, width * .4, Math.max(2, height * .12));
					ctx.globalAlpha = 1;
				}
			}
		}
	}
	const tex = new THREE.CanvasTexture(cvs);
	tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
	return tex;
}
let activeMazeThemeStage = 1;
let wallStoneTexture = createStoneTexture(MAZE_VISUAL_THEMES[1], true);
if (wallStoneTexture) {
	wallStoneTexture.repeat.set(1.4, 1);
	wallMat.map = wallStoneTexture;
	wallMat.needsUpdate = true;
}
const mazeColsConst = typeof window.MAZE_COLS === "number" ? window.MAZE_COLS : 15;
const mazeRowsConst = typeof window.MAZE_ROWS === "number" ? window.MAZE_ROWS : 15;
const mazeCellConst = typeof window.CELL === "number" ? window.CELL : 4;
let mazeFloorTexture = createStoneTexture(MAZE_VISUAL_THEMES[1], false);
if (mazeFloorTexture) {
	mazeFloorTexture.repeat.set(mazeColsConst * .9, mazeRowsConst * .9);
}
const mazeFloorMat = new THREE.MeshStandardMaterial({
	color: 0xffffff,
	map: mazeFloorTexture || undefined,
	roughness: 1
});
let mazeFloorMesh = null;
let mazeThemeNeedsColorRefresh = false;
function applyMazeVisualTheme(stageNo) {
	const theme = MAZE_VISUAL_THEMES[stageNo] || MAZE_VISUAL_THEMES[1];
	if (activeMazeThemeStage !== stageNo) {
		activeMazeThemeStage = stageNo;
		const wallTexture = createStoneTexture(theme, true);
		const floorTexture = createStoneTexture(theme, false);
		if (wallTexture) {
			wallTexture.repeat.set(1.4, 1);
			wallStoneTexture?.dispose();
			wallStoneTexture = wallTexture;
			wallMat.map = wallTexture;
		}
		if (floorTexture) {
			floorTexture.repeat.set(mazeFloorTexture?.repeat.x || mazeColsConst * .9, mazeFloorTexture?.repeat.y || mazeRowsConst * .9);
			mazeFloorTexture?.dispose();
			mazeFloorTexture = floorTexture;
			mazeFloorMat.map = floorTexture;
		}
		wallMat.needsUpdate = true;
		mazeFloorMat.needsUpdate = true;
	}
	wallMat.color.set(0xffffff);
	mazeFloorMat.color.set(0xffffff);
}
window.applyMazeVisualTheme = applyMazeVisualTheme;
window.MAZE_VISUAL_THEMES = MAZE_VISUAL_THEMES;
function createMazeWallGeometry(width, height, depth, worldOffset = 0) {
	/* 2026/12/05 追加(性能対策): 壁セグメントのジオメトリ共有キャッシュ。
	迷路の壁は1ステージで100〜200個のセグメントを並べるが、寸法は
	「1マス×壁厚」の2〜3種類しかなく、テーマ(壁の形)もステージ内で共通。
	それなのに従来はセグメントごとに ExtrudeGeometry を新規生成していた
	(実測: ステージ102で壁193個=ジオメトリ193種)。同一寸法・同一テーマの
	ジオメトリは1つを使い回し、生成コストとGPUメモリを削る。
	共有ジオメトリがステージ片付けで dispose されても、three.js が
	次回使用時に再アップロードするので見た目・仕様は変わらない
	(disposeStageGeometry の共有テクスチャと同じ考え方)。
	キャッシュは関数自身に持たせる (テストが関数単体を取り出して
	実行する作りなので、モジュール変数だと参照できないため)。 */
	const cache = createMazeWallGeometry.__geoCache ||= new Map();
	const horizontal = Math.max(width, depth);
	const thickness = Math.min(width, depth);
	const theme = MAZE_VISUAL_THEMES[activeMazeThemeStage] || MAZE_VISUAL_THEMES[1];
	// 2026/12/11 修正(実機報告): 胸壁(battlement)と棚(storage-rack)の凹凸は
	// セグメント内の相対位置ではなく世界座標の周期で決める。長さの違う壁が
	// つながっても凹凸の位相がずれない。周期の境目を正確に刻むため、
	// 刻み幅は周期の約数(0.25)で固定する。キャッシュは周期内の位相で分ける。
	const stepPattern = theme.wallShape === "battlement" ? {
		period: 2.5,
		high: 1,
		low: .78
	} : theme.wallShape === "storage-rack" ? {
		period: 2,
		high: 1,
		low: .72
	} : null;
	const phaseKey = stepPattern ? Math.round((worldOffset % stepPattern.period + stepPattern.period) % stepPattern.period / .25) : 0;
	const cacheKey = [
		width,
		height,
		depth,
		activeMazeThemeStage,
		phaseKey
	].join("|");
	const cached = cache.get(cacheKey);
	if (cached) return cached;
	const shape = new THREE.Shape();
	const steps = stepPattern ? Math.max(40, Math.ceil(horizontal / .25)) : 40;
	const edgeFactor = (t) => Math.min(1, t * 5, (1 - t) * 5);
	const topFactor = (t) => {
		if (stepPattern) {
			const worldX = worldOffset + t * horizontal;
			const phase = (worldX % stepPattern.period + stepPattern.period) % stepPattern.period;
			return phase < stepPattern.period / 2 ? stepPattern.high : stepPattern.low;
		}
		const wave = (cycles, phase = 0) => Math.sin((t * cycles + phase) * Math.PI * 2);
		switch (theme.wallShape) {
			case "frosting": return .78 + .14 * (.5 + .5 * wave(3)) - .06 * Math.max(0, wave(3) - .6);
			case "bamboo": return .78 + .2 * Math.pow(Math.max(0, wave(3, .25)), .55);
			case "dune": return .82 + .12 * (.5 + .5 * wave(2, .15));
			case "coral": return .76 + .21 * Math.pow(Math.max(0, wave(3, .12)), .7);
			case "ice-spire": return .74 + .25 * (1 - Math.abs(2 * (t * 3 % 1) - 1));
			case "shell-ridge": return .8 + .16 * Math.pow(Math.max(0, wave(2, .25)), .6);
			case "flame": return .76 + .24 * Math.pow(Math.max(0, wave(4, .18)), .45);
			case "bread": return .84 + .12 * Math.pow(Math.max(0, wave(2, .25)), .55);
			case "battlement": return Math.floor(t * 8 % 2) === 0 ? 1 : .78;
			case "shrine-roof": return .82 + .16 * Math.pow(Math.max(0, wave(3, .25)), .75);
			case "crystal": return .72 + .28 * (1 - Math.abs(2 * (t * 4 % 1) - 1));
			case "canopy": return .8 + .17 * (.5 + .5 * wave(2, .1));
			case "berry-arch": return .8 + .17 * Math.pow(Math.max(0, wave(3, .25)), .8);
			case "ship-hull": return .73 + .2 * (.5 + .5 * wave(2, .12)) - .08 * Math.max(0, wave(5, .4));
			case "storage-rack": return Math.floor(t * 10 % 2) === 0 ? .92 : .72;
			case "oven-arch": return .78 + .18 * Math.pow(Math.max(0, wave(2, .2)), .6);
			case "orbit": return .7 + .3 * (.5 + .5 * wave(6, .08));
			case "bone-ridge": return .72 + .26 * Math.pow(Math.max(0, wave(5, .3)), 1.6);
		}
	};
	shape.moveTo(-horizontal / 2, 0);
	shape.lineTo(-horizontal / 2, stepPattern ? height * topFactor(0) : height);
	for (let i = 1; i <= steps; i++) {
		const t = i / steps;
		const x = (t - .5) * horizontal;
		// 周期模様(胸壁・棚)は継ぎ目で凹凸が続くよう、端のなじませをしない
		const factor = stepPattern ? topFactor(t) : 1 - edgeFactor(t) * (1 - topFactor(t));
		shape.lineTo(x, height * factor);
	}
	shape.lineTo(horizontal / 2, 0);
	shape.closePath();
	const geometry = new THREE.ExtrudeGeometry(shape, {
		depth: thickness,
		bevelEnabled: false
	});
	geometry.translate(0, 0, -thickness / 2);
	cache.set(cacheKey, geometry);
	return geometry;
}
window.createMazeWallGeometry = createMazeWallGeometry;
/** 迷路の広さに合わせた苔石だたみの床を敷く (ステージ開始時に呼ぶ)
* 2026/09/09 修正(ダンジョン探索刷新 Phase2): 以前はスクリプト読み込み時に一度だけ
* 計算したmazeColsConst/mazeRowsConst(常に9x9基準)を使っていたため、
* ステージごとに迷路サイズを変えても床の広さが9x9のまま変わらなかった。
* 呼び出し時点のwindow.MAZE_COLS/MAZE_ROWSを毎回読み直し、床のテクスチャ繰り返し数・
* ジオメトリの両方をそのステージのサイズに合わせる。 */
function setupMazeFloor() {
	const cols = typeof window.MAZE_COLS === "number" ? window.MAZE_COLS : mazeColsConst;
	const rows = typeof window.MAZE_ROWS === "number" ? window.MAZE_ROWS : mazeRowsConst;
	const stageNo = typeof currentStageNo === "number" ? currentStageNo : 1;
	applyMazeVisualTheme(stageNo);
	mazeThemeNeedsColorRefresh = true;
	if (mazeFloorTexture) {
		mazeFloorTexture.repeat.set(cols * .9, rows * .9);
	}
	const geo = new THREE.PlaneGeometry(cols * mazeCellConst + 2, rows * mazeCellConst + 2);
	mazeFloorMesh = new THREE.Mesh(geo, mazeFloorMat);
	mazeFloorMesh.rotation.x = -Math.PI / 2;
	mazeFloorMesh.position.y = .01;
	mazeFloorMesh.receiveShadow = true;
	if (window.scene) window.scene.add(mazeFloorMesh);
	stageDecorations.push(mazeFloorMesh);
	// 2026/12/09 追加(実機報告): 迷宮の端では床の外側に何も無く、背景色の空白が
	// 大きく映っていた。床の下に暗い下地を広く敷き、空白にならないようにする
	// (見た目だけ。当たり判定・配置には関与しない)。
	const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({
		color: 3023898,
		roughness: 1
	}));
	backdrop.rotation.x = -Math.PI / 2;
	backdrop.position.y = -.02;
	backdrop.receiveShadow = true;
	if (window.scene) window.scene.add(backdrop);
	stageDecorations.push(backdrop);
	const landmarkFn = window.spawnStageThemeLandmark;
	if (typeof landmarkFn === "function") landmarkFn(cols, rows);
	if (typeof window.scheduleSafeStagePropObstacles === "function") {
		window.scheduleSafeStagePropObstacles();
	}
}
/* ---------------------------------------------------------
水面 (2026/12/03 追加: ステージ2の池・ステージ6の川用)
歩けない水のセルの上に敷く、見た目だけの半透明の面。
当たり判定・配置・セーブには一切関与しない(メッシュを置くだけで、
片付けは stageDecorations 経由で clearStageObjects() が行う)。
橋のセル(歩ける)では、水面を池・川の水面より低く、床(0.01)の
すぐ上に敷く。橋の下にも水が続いて見えるようにするためで、
歩く面を水が覆わないようにするのが目的。
色は昼の光で自然に見える水色を基準にし、明るさはマテリアルが
シーンの光(時間帯ライティング含む)を受ける形にしてある。
--------------------------------------------------------- */
const MAZE_WATER_COLOR = 4171734;
const MAZE_WATER_OPACITY = .72;
const MAZE_WATER_Y = .09;
const MAZE_WATER_BRIDGE_Y = .03;
const MAZE_WATER_BOB = .015;
let mazeWaterSurfaces = [];
/**
* 水面を1枚置く。(x, z) はセルの中心、size は1セルの一辺。
* underBridge=true のときは橋の下用の低い水面にする。
* phase は揺れの位相(セルごとにずらす。乱数は使わない)。
*/
function spawnMazeWaterSurface(x, z, size, underBridge, phase) {
	const scene = window.scene;
	if (!scene) return;
	const mat = new THREE.MeshStandardMaterial({
		color: MAZE_WATER_COLOR,
		transparent: true,
		opacity: MAZE_WATER_OPACITY,
		roughness: .3,
		metalness: 0,
		depthWrite: false
	});
	// 隣のセルとわずかに重ねて、つなぎ目のすき間が見えないようにする
	const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size + .06, size + .06), mat);
	mesh.rotation.x = -Math.PI / 2;
	const baseY = underBridge ? MAZE_WATER_BRIDGE_Y : MAZE_WATER_Y;
	mesh.position.set(x, baseY, z);
	mesh.renderOrder = 1;
	mesh.receiveShadow = true;
	mesh.userData.waterBaseY = baseY;
	mesh.userData.waterBaseOpacity = MAZE_WATER_OPACITY;
	mesh.userData.waterPhase = phase;
	scene.add(mesh);
	stageDecorations.push(mesh);
	mazeWaterSurfaces.push(mesh);
}
window.spawnMazeWaterSurface = spawnMazeWaterSurface;
/** 水面の揺れを進める (main.js のアニメーションループから毎フレーム呼ぶ) */
function updateMazeWaterSurfaces() {
	if (!mazeWaterSurfaces.length) return;
	// ステージ切り替えで片付けられた水面は参照を落とす
	mazeWaterSurfaces = mazeWaterSurfaces.filter((m) => m && m.parent);
	if (!mazeWaterSurfaces.length) return;
	const t = performance.now() * .001;
	for (const m of mazeWaterSurfaces) {
		const phase = typeof m.userData.waterPhase === "number" ? m.userData.waterPhase : 0;
		m.position.y = m.userData.waterBaseY + Math.sin(t * 1.3 + phase) * MAZE_WATER_BOB;
		if (m.material) {
			m.material.opacity = m.userData.waterBaseOpacity + Math.sin(t * .8 + phase * 1.7) * .05;
		}
	}
}
window.updateMazeWaterSurfaces = updateMazeWaterSurfaces;
/* ---- シーン上のオブジェクトリスト (scene は main.js で定義) ---- */
const obstacles = [];
let mazeWallMeshes = [];
let mazeWallColliders = [];
let stageDecorations = [];
let torches = [];
let chests = [];
let chestInteractKeyWasDown = false;
let chestHintUntil = 0;
let healSpots = [];
let bossGate = null;
let stageSecrets = [];
let corridorEntrances = [];
let villagerNPCs = [];
let currentMapMode = "stage";
const enemies = [];
// 2026/08/17 追加(バグ対策): ステージ/フロアが切り替わるたびに増える世代カウンター。
let mazeSceneGeneration = 0;
/**
* ステージ切り替え時に3Dバッファを解放する。
* 2026/12/05 修正(ソークテストで判明したテクスチャリーク対策): 以前はジオメトリしか
* 解放しておらず、ステージを出るたびにマテリアルとそのテクスチャ(敵モデルや看板などの
* CanvasTexture)がGPU側に残り続けていた(実測: ダンジョン訪問で約+5枚/回、村で約+8枚/回。
* ジオメトリ・マテリアル数・ヒープは頭打ちだったのにテクスチャだけ単調増加)。
* 戦闘側の disposeModel と同様に、マテリアルとそのテクスチャスロットも解放する。
* 共有テクスチャを解放しても three.js が次回使用時に再アップロードするため、
* 見た目・仕様は変わらない(二重解放も無害)。
*/
function disposeStageGeometry(mesh) {
	if (!mesh || typeof mesh.traverse !== "function") return;
	mesh.traverse((obj) => {
		if (obj.geometry && typeof obj.geometry.dispose === "function") obj.geometry.dispose();
		if (obj.material) {
			(Array.isArray(obj.material) ? obj.material : [obj.material]).forEach((mat) => {
				if (!mat) return;
				for (const key in mat) {
					const v = mat[key];
					if (v && v.isTexture && typeof v.dispose === "function") v.dispose();
				}
				if (mat.uniforms) {
					for (const name in mat.uniforms) {
						const uv = mat.uniforms[name];
						const v = uv && uv.value;
						if (v && v.isTexture && typeof v.dispose === "function") v.dispose();
						if (Array.isArray(v)) v.forEach((t) => {
							if (t && t.isTexture && typeof t.dispose === "function") t.dispose();
						});
					}
				}
				if (typeof mat.dispose === "function") mat.dispose();
			});
		}
	});
}
/**
* 開封済みの宝箱ID一覧 (2026/07/25 追加)
*/
let openedChestIds = new Set();
/**
* 押下済みのスイッチボタンID一覧 (2026/09/11 追加)
* openedChestIdsと同じ考え方: clearStageObjects()では消えないため、学びの回廊(鳥居)から
* 戻ってステージが再セットアップされても、既に押したボタンは押されたまま復元できる。
*/
let pressedSwitchIds = new Set();
// ものがたりアイテム (2026/07/27 追加。金の宝箱から手に入る、ステージクリアの証)
let storyItems = new Set();
/**
* ものがたりアイテムを1つ手に入れる。既に持っていれば何も起きない(2重取得防止)。
*/
function collectStoryItem(stageNo) {
	const item = typeof window.STORY_ITEMS !== "undefined" ? window.STORY_ITEMS[stageNo] : null;
	if (!item || storyItems.has(item.id)) return null;
	storyItems.add(item.id);
	return item;
}
/**
* シード付き疑似乱数生成器 (mulberry32)。同じseedなら毎回同じ数列を返す。
*/
function mulberry32(seed) {
	return function() {
		seed |= 0;
		seed = seed + 0x6d2b79f5 | 0;
		let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
		t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
		return ((t ^ t >>> 14) >>> 0) / 4294967296;
	};
}
/**
* fn()の実行中だけ Math.random を指定seedの疑似乱数に差し替える。
*/
function withSeededRandom(seed, fn) {
	const original = Math.random;
	Math.random = mulberry32(seed);
	try {
		return fn();
	} finally {
		Math.random = original;
	}
}
/* ---------------------------------------------------------
松明 (迷路の暗がりを照らす明かり)
--------------------------------------------------------- */
/** 松明1本分のモデル+点光源をまとめて生成する */
function buildTorch() {
	const g = new THREE.Group();
	const poleMat = new THREE.MeshStandardMaterial({
		color: 3811866,
		flatShading: true
	});
	const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .07, 1.1, 6), poleMat);
	pole.position.y = .55;
	// 2026/12/11 追加(実機指摘): 影が無いと松明が床から浮いて見えた。柱に影を落とさせる
	// (影キャスター間引きは半径0.2未満を外すが、柱は高さ1.1で残る)。
	pole.castShadow = true;
	g.add(pole);
	const bowlMat = new THREE.MeshStandardMaterial({
		color: 2761760,
		flatShading: true
	});
	const bowl = new THREE.Mesh(new THREE.CylinderGeometry(.14, .08, .14, 8), bowlMat);
	bowl.position.y = 1.12;
	g.add(bowl);
	// 炎 (内側は明るい黄・外側はオレンジの2層 — ブルーム(発光)がかかる明るさにしてある)
	const flameOuter = new THREE.Mesh(new THREE.ConeGeometry(.13, .34, 8), new THREE.MeshBasicMaterial({ color: 0xff8a30 }));
	flameOuter.position.y = 1.34;
	g.add(flameOuter);
	const flameInner = new THREE.Mesh(new THREE.ConeGeometry(.07, .22, 8), new THREE.MeshBasicMaterial({ color: 0xffe45e }));
	flameInner.position.y = 1.32;
	g.add(flameInner);
	// 2026/09/08 修正: 「マップが暗すぎる」との指摘で、松明の明るさ・届く距離を拡張
	// (intensity 1.1→1.35, distance 6.5→8.5, decay 2→1.7でなめらかな減衰に)
	const light = new THREE.PointLight(0xffaa55, 1.35, 8.5, 1.7);
	light.position.y = 1.3;
	g.add(light);
	g.userData.flameOuter = flameOuter;
	g.userData.flameInner = flameInner;
	g.userData.light = light;
	g.userData.phase = Math.random() * Math.PI * 2;
	return g;
}
/** 松明をワールド座標(x, z)に設置する */
function spawnTorch(x, z) {
	const t = buildTorch();
	t.position.set(x, 0, z);
	// 2026/12/11 修正(実機報告): 松明の柱に当たり判定が無く通り抜けられていた。
	// 飾りと同じ安全な障害物候補として登録する(到達可能性は機構側で守る)。
	t.userData = t.userData || {};
	t.userData.mazePropObstacleCandidate = true;
	if (window.scene) window.scene.add(t);
	torches.push(t);
}
/** 松明の炎のゆらぎアニメーション(毎フレーム呼び出す) */
function updateTorches() {
	if (torches.length === 0) return;
	const t0 = performance.now() / 1e3;
	for (const torch of torches) {
		const phase = torch.userData.phase;
		const flick = Math.sin(t0 * 9 + phase) * .5 + Math.sin(t0 * 17 + phase) * .3;
		const s = 1 + flick * .12;
		torch.userData.flameOuter.scale.set(s, 1 + flick * .18, s);
		torch.userData.flameInner.scale.set(s, 1 + flick * .18, s);
		torch.userData.light.intensity = 1 + flick * .35;
	}
}
/* ---------------------------------------------------------
座標変換ヘルパー
--------------------------------------------------------- */
function cellToWorldX(c) {
	const cols = typeof window.MAZE_COLS === "number" ? window.MAZE_COLS : 15;
	const cell = typeof window.CELL === "number" ? window.CELL : 4;
	return (c - (cols - 1) / 2) * cell;
}
function cellToWorldZ(r) {
	const rows = typeof window.MAZE_ROWS === "number" ? window.MAZE_ROWS : 15;
	const cell = typeof window.CELL === "number" ? window.CELL : 4;
	return (r - (rows - 1) / 2) * cell;
}
/**
* 迷宮グリッド上のセル間視線判定 (2026/12/09 追加: 敵Lvラベルの壁越し表示対策)。
* from セル中心から to セル中心への線分が、壁のある辺を横切るかどうかを
* DDA(格子走査)で判定する。斜めに角をかすめる場合は、角の両辺のどちらかに
* 壁があれば遮られたものとして扱う(角の隙間から見えてしまうのを防ぐ)。
* 外部ヘルパーに依存しない自己完結関数(test/test_traps_labels.js が抽出して検証する)。
*/
function mazeGridLineOfSightClear(grid, cols, rows, fromR, fromC, toR, toC) {
	const inBounds = (r, c) => r >= 0 && r < rows && c >= 0 && c < cols;
	if (!grid || !inBounds(fromR, fromC) || !inBounds(toR, toC)) return false;
	if (fromR === toR && fromC === toC) return true;
	const cellAt = (r, c) => {
		const row = grid[r];
		return row && row[c] ? row[c] : null;
	};
	// セル中心を始点・終点とする(セル座標系: x=列, z=行)
	const x0 = fromC + .5, z0 = fromR + .5;
	const x1 = toC + .5, z1 = toR + .5;
	const dx = x1 - x0, dz = z1 - z0;
	const stepX = dx > 0 ? 1 : -1;
	const stepZ = dz > 0 ? 1 : -1;
	// 次の格子線までの距離(パラメータ t: 0〜1)
	const tDeltaX = dx !== 0 ? Math.abs(1 / dx) : Infinity;
	const tDeltaZ = dz !== 0 ? Math.abs(1 / dz) : Infinity;
	let tMaxX = dx !== 0 ? (stepX > 0 ? fromC + 1 - x0 : x0 - fromC) / Math.abs(dx) : Infinity;
	let tMaxZ = dz !== 0 ? (stepZ > 0 ? fromR + 1 - z0 : z0 - fromR) / Math.abs(dz) : Infinity;
	let r = fromR, c = fromC;
	const EPS = 1e-9;
	// 辺を横切る回数は最大でも (cols+rows) 回程度。念のため上限を付ける。
	for (let guard = 0; guard < (cols + rows) * 2 + 4; guard++) {
		if (r === toR && c === toC) return true;
		const cell = cellAt(r, c);
		if (!cell || !cell.walls) return false;
		if (tMaxX < tMaxZ - EPS) {
			// 縦の辺(東/西)を横切る
			if (stepX > 0 ? cell.walls.E : cell.walls.W) return false;
			c += stepX;
			tMaxX += tDeltaX;
		} else if (tMaxZ < tMaxX - EPS) {
			// 横の辺(南/北)を横切る
			if (stepZ > 0 ? cell.walls.S : cell.walls.N) return false;
			r += stepZ;
			tMaxZ += tDeltaZ;
		} else {
			// 角をかすめる: 両辺のどちらかに壁があれば遮られる
			if (stepX > 0 ? cell.walls.E : cell.walls.W) return false;
			if (stepZ > 0 ? cell.walls.S : cell.walls.N) return false;
			c += stepX;
			r += stepZ;
			tMaxX += tDeltaX;
			tMaxZ += tDeltaZ;
		}
		if (!inBounds(r, c)) return false;
	}
	return r === toR && c === toC;
}
if (typeof window !== "undefined") window.mazeGridLineOfSightClear = mazeGridLineOfSightClear;
/**
* 敵のLvラベル/「！」マーカーを出してよいか (2026/12/09 追加)。
* 壁で視線が遮られている敵と、正体がばれていないミミックには出さない。
* 外部ヘルパーに依存しない自己完結関数(test/test_traps_labels.js が抽出して検証する)。
*/
function shouldShowEnemyFieldLabel(enemy, losClear) {
	if (!enemy) return false;
	if (!losClear) return false;
	if (enemy.isMimic && !enemy.mimicRevealed) return false;
	return true;
}
if (typeof window !== "undefined") window.shouldShowEnemyFieldLabel = shouldShowEnemyFieldLabel;
/** ワールド座標→迷路のマス目(行・列)に変換する (ミニマップ探索判定用) */
function worldToCell(x, z) {
	const cols = typeof window.MAZE_COLS === "number" ? window.MAZE_COLS : 15;
	const rows = typeof window.MAZE_ROWS === "number" ? window.MAZE_ROWS : 15;
	const cell = typeof window.CELL === "number" ? window.CELL : 4;
	return {
		c: Math.round(x / cell + (cols - 1) / 2),
		r: Math.round(z / cell + (rows - 1) / 2)
	};
}
/* ---------------------------------------------------------
ミニマップ (じわじわ開放方式)
--------------------------------------------------------- */
const minimapWrapEl = document.getElementById("minimap-wrap");
const minimapFloorLabelEl = document.getElementById("minimap-floor-label");
const minimapCanvas = document.getElementById("minimap-canvas");
const minimapCtx = minimapCanvas ? minimapCanvas.getContext("2d") : null;
const minimapZoomOverlay = document.getElementById("minimap-zoom-overlay");
const minimapZoomCanvas = document.getElementById("minimap-zoom-canvas");
const minimapZoomCtx = minimapZoomCanvas ? minimapZoomCanvas.getContext("2d") : null;
let currentMazeGrid = null;
let currentMazeFloorIdx = 0;
let exploredCells = [];
let minimapZoomOpen = false;
/** 現在挑戦中のステージ番号 */
let currentStageNo = null;
/** つかまえるの残り回数 */
let captureUsesLeft = typeof window.MAX_CAPTURE_USES === "number" ? window.MAX_CAPTURE_USES : 3;
const btnMinimapZoom = document.getElementById("btn-minimap-zoom");
if (btnMinimapZoom) {
	btnMinimapZoom.addEventListener("click", () => {
		minimapZoomOpen = true;
		if (minimapZoomOverlay) minimapZoomOverlay.style.display = "flex";
		renderMinimap();
	});
}
const btnMinimapZoomClose = document.getElementById("btn-minimap-zoom-close");
if (btnMinimapZoomClose) {
	btnMinimapZoomClose.addEventListener("click", () => {
		minimapZoomOpen = false;
		if (minimapZoomOverlay) minimapZoomOverlay.style.display = "none";
	});
}
/** ステージ開始時に呼び出す。探索状況をリセットしてミニマップを表示する */
function resetExploration(grid, stageLabel, startR = 0, startC = 0, hotspots = []) {
	currentMazeGrid = grid;
	// 2026/12/09 追加: わな配置が階数を使うため、ラベルから階数を記録する
	currentMazeFloorIdx = stageLabel && stageLabel.indexOf("2かい") >= 0 ? 1 : 0;
	exploredCells = [];
	const rows = typeof window.MAZE_ROWS === "number" ? window.MAZE_ROWS : 15;
	const cols = typeof window.MAZE_COLS === "number" ? window.MAZE_COLS : 15;
	for (let r = 0; r < rows; r++) exploredCells.push(new Array(cols).fill(false));
	// スタート地点はあらかじめ見えている(101の船内は船尾スタートなので(0,0)決め打ちにしない)
	if (startR >= 0 && startR < rows && startC >= 0 && startC < cols && exploredCells[startR]) exploredCells[startR][startC] = true;
	if (minimapFloorLabelEl) minimapFloorLabelEl.textContent = stageLabel;
	if (minimapWrapEl) minimapWrapEl.style.display = "flex";
	renderMinimap();
	// 2026/12/03 追加(dh): 動くチョコ壁を置く(対象ステージのみ。グリッドから通路の狭所を探す)
	// 2026/12/11 修正(配置重なり): 実ゴール/固定宝箱セル(hotspots)を渡し、
	// 驚き要素・夜の宝箱・動くチョコ壁が門や固定宝箱へ重ならないようにする
	if (typeof spawnMovingChocolateWallsForStage === "function") spawnMovingChocolateWallsForStage(grid, startR, startC, hotspots);
	// 2026/12/03 追加(dj): 驚き要素5つを置く(対象ステージのみ。ラベルで階数を判定する)
	if (typeof spawnSurpriseElementsForStage === "function") spawnSurpriseElementsForStage(grid, startR, startC, stageLabel, hotspots);
	// 2026/12/03 追加(dk): 夜だけの宝箱を置く(夜の時間帯だけ。対象ステージのみ)
	if (typeof spawnNightChestForStage === "function") spawnNightChestForStage(grid, startR, startC, stageLabel, hotspots);
	// わな4種は beginMazePlacement の最後で台帳を使って置く(ここでは置かない)
}
/** プレイヤーの現在位置に応じて探索マスを更新する(毎フレーム呼び出す) */
function updateExploration() {
	if (!currentMazeGrid || !window.player) return;
	const { r, c } = worldToCell(window.player.position.x, window.player.position.z);
	const rows = typeof window.MAZE_ROWS === "number" ? window.MAZE_ROWS : 15;
	const cols = typeof window.MAZE_COLS === "number" ? window.MAZE_COLS : 15;
	if (r < 0 || r >= rows || c < 0 || c >= cols) return;
	if (exploredCells[r] && !exploredCells[r][c]) {
		exploredCells[r][c] = true;
	}
	renderMinimap();
}
/**
* ミニマップに描く川のマス集合 (2026/12/09 追加: 実機報告「マップと実際にフィールドが違う」)。
* チョコの川のマスはグリッド上は通路なので、通常の床色のままだと「普通に歩ける道」に
* 見えてしまう。川のマスだけ色を変えて、フィールドの見た目と対応させる。
*/
function minimapRiverCellKeys() {
	const keys = new Set();
	if (typeof chocoRivers !== "undefined" && Array.isArray(chocoRivers)) {
		for (const river of chocoRivers) {
			for (const cell of river.cells ?? []) keys.add(`${cell.r},${cell.c}`);
		}
	}
	return keys;
}
window.minimapRiverCellKeys = minimapRiverCellKeys;
/**
* ミニマップに描くスイッチゲートの壁矩形 (2026/12/09 追加: 同上の実機報告)。
* ステージ1の橋ゲートはグリッドの辺が開いているため、グリッドの壁だけ描くと
* 「通れる」表示になるのに実際はゲートの壁で塞がれていた。開いていないゲートの
* 当たり判定矩形を壁として描き、フィールドと一致させる(開いたら描かない)。
*/
function minimapGateWallRects() {
	const rects = [];
	if (typeof switchGates !== "undefined" && Array.isArray(switchGates)) {
		for (const gate of switchGates) {
			if (gate.opened || !gate.handle || !gate.handle.collider) continue;
			rects.push(gate.handle.collider);
		}
	}
	return rects;
}
window.minimapGateWallRects = minimapGateWallRects;
/**
* ミニマップに出さない「隠し」宝箱の判定 (2026/12/09 追加: ユーザー要望で
* 宝箱・出口の印を未探索でも出すことになったが、隠しは隠しのままにする)。
* 対象: 秘密/記憶/隠し部屋の宝箱・夜の宝箱・深い隠しの固定宝箱・
* 果物屋の隠し部屋・潮の窪みの宝箱・紋章の隠し箱。
* スイッチの宝物庫・精霊の聖域・2階奥の固定宝箱・イベントの宝箱・
* ボス報酬・ミミック(見た目は宝箱)は通常の宝箱として出す。
*/
const MINIMAP_HIDDEN_CHEST_IDS = {
	"stage1-f1-cream-sofa": true,
	"stage3-f1-fruit-parlor": true,
	"stage6-tide-niche-chest": true,
	"stage9-crest-cache": true
};
function isMinimapHiddenChest(id) {
	if (!id) return false;
	if (MINIMAP_HIDDEN_CHEST_IDS[id]) return true;
	if (/secret|memory|hidden/.test(id)) return true;
	if (/^night-chest-/.test(id)) return true;
	return false;
}
window.isMinimapHiddenChest = isMinimapHiddenChest;
/**
* ミニマップに出す宝箱マーカーの一覧 (2026/12/09 追加)。
* 未探索のマスでも出す。開封済みと隠し宝箱は出さない。
* 空っぽ宝箱(チュートリアル)も宝箱の見た目なので含める。
*/
function minimapChestMarkers() {
	const markers = [];
	if (typeof chests !== "undefined" && Array.isArray(chests)) {
		for (const ch of chests) {
			if (ch.opened || !ch.mesh) continue;
			if (isMinimapHiddenChest(ch.id)) continue;
			const { r, c } = worldToCell(ch.mesh.position.x, ch.mesh.position.z);
			markers.push({
				r,
				c,
				id: ch.id ?? null
			});
		}
	}
	if (typeof stageSecrets !== "undefined" && Array.isArray(stageSecrets)) {
		for (const secret of stageSecrets) {
			if (secret.resolved || secret.kind !== "emptyChest") continue;
			const { r, c } = worldToCell(secret.x, secret.z);
			markers.push({
				r,
				c,
				id: secret.id ?? null
			});
		}
	}
	return markers;
}
window.minimapChestMarkers = minimapChestMarkers;
/**
* ミニマップに出す出口(階段・ボスの間)マーカー (2026/12/09 追加)。
* 未探索でも出す。偽の出口は本物と区別がつかなくなるため出さない(従来どおり)。
*/
function minimapExitMarker() {
	if (typeof bossGate === "undefined" || !bossGate || bossGate.x === null || bossGate.z === null || bossGate.triggered) return null;
	const { r, c } = worldToCell(bossGate.x, bossGate.z);
	return {
		r,
		c,
		kind: bossGate.kind
	};
}
window.minimapExitMarker = minimapExitMarker;
/** 1つのcanvasにミニマップを描画する共通処理 */
function drawMinimapOn(ctx, size) {
	if (!ctx || !currentMazeGrid) return;
	const cols = typeof window.MAZE_COLS === "number" ? window.MAZE_COLS : 15;
	const rows = typeof window.MAZE_ROWS === "number" ? window.MAZE_ROWS : 15;
	// 2026/09/09 修正(ダンジョン探索刷新 Phase2): cols===rows前提でcell = size / cols を
	// 縦横共通に使っていたため、縦横比の違うステージ(例: 15x5の渓谷型)だとマス目が
	// 正方形からつぶれた長方形になり見づらかった。Math.max(cols, rows)基準の正方形マス目
	// で描画し、余白はoffsetX/offsetYで中央寄せする。
	const cell = size / Math.max(cols, rows);
	const offsetX = (size - cols * cell) / 2;
	const offsetY = (size - rows * cell) / 2;
	ctx.clearRect(0, 0, size, size);
	ctx.fillStyle = "#0c0a10";
	ctx.fillRect(0, 0, size, size);
	const riverCells = minimapRiverCellKeys();
	for (let r = 0; r < rows; r++) {
		for (let c = 0; c < cols; c++) {
			if (!exploredCells[r] || !exploredCells[r][c]) continue;
			const x = offsetX + c * cell, y = offsetY + r * cell;
			// 川のマスはチョコ色にして、流れのある場所だと分かるようにする
			ctx.fillStyle = riverCells.has(`${r},${c}`) ? "#8a5a33" : "#5a4c3e";
			ctx.fillRect(x, y, cell, cell);
			const wcell = currentMazeGrid?.[r]?.[c];
			if (wcell && wcell.walls) {
				ctx.strokeStyle = "#f0e6cc";
				ctx.lineWidth = Math.max(1, cell * .1);
				ctx.beginPath();
				if (wcell.walls.N) {
					ctx.moveTo(x, y);
					ctx.lineTo(x + cell, y);
				}
				if (wcell.walls.S) {
					ctx.moveTo(x, y + cell);
					ctx.lineTo(x + cell, y + cell);
				}
				if (wcell.walls.E) {
					ctx.moveTo(x + cell, y);
					ctx.lineTo(x + cell, y + cell);
				}
				if (wcell.walls.W) {
					ctx.moveTo(x, y);
					ctx.lineTo(x, y + cell);
				}
				ctx.stroke();
			}
		}
	}
	// スイッチゲートの壁 (開いていないものだけ。グリッドに無い壁をフィールドと一致させる)
	{
		const cellConst = typeof window.CELL === "number" ? window.CELL : 4;
		const wx = (x) => offsetX + (x / cellConst + (cols - 1) / 2 + .5) * cell;
		const wz = (z) => offsetY + (z / cellConst + (rows - 1) / 2 + .5) * cell;
		const seen = (p) => p.r >= 0 && p.r < rows && p.c >= 0 && p.c < cols && !!exploredCells[p.r] && !!exploredCells[p.r][p.c];
		ctx.fillStyle = "#f0e6cc";
		for (const rect of minimapGateWallRects()) {
			const cx = (rect.minX + rect.maxX) / 2, cz = (rect.minZ + rect.maxZ) / 2;
			const horiz = rect.maxX - rect.minX > rect.maxZ - rect.minZ;
			const a = worldToCell(horiz ? cx : cx - .6, horiz ? cz - .6 : cz);
			const b = worldToCell(horiz ? cx : cx + .6, horiz ? cz + .6 : cz);
			if (!seen(a) && !seen(b)) continue;
			ctx.fillRect(wx(rect.minX), wz(rect.minZ), wx(rect.maxX) - wx(rect.minX), wz(rect.maxZ) - wz(rect.minZ));
		}
	}
	// 宝箱アイコン (2026/12/09 変更: ユーザー要望で未探索のマスでも出す。
	// 開封済みと隠し宝箱は minimapChestMarkers 側で除く)
	minimapChestMarkers().forEach((m) => {
		if (m.r < 0 || m.r >= rows || m.c < 0 || m.c >= cols) return;
		const x = offsetX + m.c * cell + cell / 2, y = offsetY + m.r * cell + cell / 2;
		ctx.fillStyle = "#ffd24a";
		ctx.strokeStyle = "#2b1810";
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.arc(x, y, cell * .16, 0, Math.PI * 2);
		ctx.fill();
		ctx.stroke();
	});
	// 回復地点アイコン (見つけたマスのみ)
	healSpots.forEach((spot) => {
		if (!spot.mesh) return;
		const { r, c } = worldToCell(spot.mesh.position.x, spot.mesh.position.z);
		if (r < 0 || r >= rows || c < 0 || c >= cols || !exploredCells[r] || !exploredCells[r][c]) return;
		const x = offsetX + c * cell + cell / 2, y = offsetY + r * cell + cell / 2;
		ctx.fillStyle = "#6fe0d0";
		ctx.strokeStyle = "#0e5a50";
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(x, y - cell * .18);
		ctx.lineTo(x + cell * .14, y);
		ctx.lineTo(x, y + cell * .18);
		ctx.lineTo(x - cell * .14, y);
		ctx.closePath();
		ctx.fill();
		ctx.stroke();
	});
	// ボスアイコン (見つけたマスのみ)
	enemies.forEach((e) => {
		if (!e.isBoss || !e.alive || !e.mesh) return;
		const { r, c } = worldToCell(e.mesh.position.x, e.mesh.position.z);
		if (r < 0 || r >= rows || c < 0 || c >= cols || !exploredCells[r] || !exploredCells[r][c]) return;
		const x = offsetX + c * cell + cell / 2, y = offsetY + r * cell + cell / 2;
		ctx.fillStyle = "#ff4444";
		ctx.beginPath();
		ctx.moveTo(x, y - cell * .22);
		ctx.lineTo(x + cell * .2, y + cell * .16);
		ctx.lineTo(x - cell * .2, y + cell * .16);
		ctx.closePath();
		ctx.fill();
	});
	// ゲート(階段・ボスの間)アイコン
	// 2026/12/05 追加(実機報告): 宝箱・回復・ボスは「見つけたマス」だけアイコンが
	// 出るのに、階段/ボスの間のゲートだけミニマップに一切出ず、探索済みのマスに
	// あっても分からなかった。
	// 2026/12/09 変更(ユーザー要望): 出口の印は未探索のマスでも出す。
	// 偽の出口は対象外: 見つけても本物と区別がつかなくなるため出さない。
	{
		const exit = minimapExitMarker();
		if (exit && exit.r >= 0 && exit.r < rows && exit.c >= 0 && exit.c < cols) {
			const r = exit.r, c = exit.c;
			const x = offsetX + c * cell + cell / 2, y = offsetY + r * cell + cell / 2;
			if (exit.kind === "stairs") {
				// 階段: 青い上向き三角(のぼる目印)
				ctx.fillStyle = "#57b6e8";
				ctx.strokeStyle = "#0d3a52";
				ctx.lineWidth = 1;
				ctx.beginPath();
				ctx.moveTo(x, y - cell * .22);
				ctx.lineTo(x + cell * .2, y + cell * .16);
				ctx.lineTo(x - cell * .2, y + cell * .16);
				ctx.closePath();
				ctx.fill();
				ctx.stroke();
			} else {
				// ボスの間: 金色の下向き三角(ボスの赤三角と色・向きで区別する)
				ctx.fillStyle = "#ffd24a";
				ctx.strokeStyle = "#5a3a08";
				ctx.lineWidth = 1;
				ctx.beginPath();
				ctx.moveTo(x, y + cell * .22);
				ctx.lineTo(x + cell * .2, y - cell * .16);
				ctx.lineTo(x - cell * .2, y - cell * .16);
				ctx.closePath();
				ctx.fill();
				ctx.stroke();
			}
		}
	}
	// 通常の敵も赤い点で表示する
	enemies.forEach((e) => {
		if (e.isBoss || !e.alive || !e.mesh) return;
		const { r, c } = worldToCell(e.mesh.position.x, e.mesh.position.z);
		if (r < 0 || r >= rows || c < 0 || c >= cols || !exploredCells[r] || !exploredCells[r][c]) return;
		const x = offsetX + c * cell + cell / 2, y = offsetY + r * cell + cell / 2;
		ctx.fillStyle = "#ff5050";
		ctx.beginPath();
		ctx.arc(x, y, cell * .12, 0, Math.PI * 2);
		ctx.fill();
	});
	// プレイヤー(現在地は常に表示)
	if (window.player) {
		const { r: pr, c: pc } = worldToCell(window.player.position.x, window.player.position.z);
		const px = offsetX + pc * cell + cell / 2, py = offsetY + pr * cell + cell / 2;
		const angle = typeof playerAngle === "number" ? playerAngle : 0;
		ctx.save();
		ctx.translate(px, py);
		// 2026/12/09 修正(実機報告): playerAngle は atan2(dx, dz) で 0=南(+z)・π=北(-z)。
		// 上向きに描いた矢印へそのまま rotate すると南北が反転する(北向きで下を向く)ため、
		// π - angle で回す。東(+x)は従来どおり右を向く。
		ctx.rotate(minimapArrowRotation(angle));
		ctx.fillStyle = "#4a90d9";
		ctx.strokeStyle = "#fff";
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(0, -cell * .28);
		ctx.lineTo(cell * .18, cell * .2);
		ctx.lineTo(-cell * .18, cell * .2);
		ctx.closePath();
		ctx.fill();
		ctx.stroke();
		ctx.restore();
	}
}
/** プレイヤー矢印の回転量。上向きに描いた矢印を、playerAngle(atan2(dx,dz), 0=南)へ合わせる */
function minimapArrowRotation(playerAngleRad) {
	return Math.PI - playerAngleRad;
}
window.minimapArrowRotation = minimapArrowRotation;
/** ミニマップ(小)と、開いていれば拡大表示も更新する */
function renderMinimap() {
	if (minimapCanvas) drawMinimapOn(minimapCtx, minimapCanvas.width);
	if (minimapZoomOpen && minimapZoomCanvas) drawMinimapOn(minimapZoomCtx, minimapZoomCanvas.width);
}
// 2026/08/28 追加: let宣言がwindowに自動で乗らないバグの一括修正(詳細はconfig.ts参照)
window.mazeSceneGeneration = mazeSceneGeneration;
